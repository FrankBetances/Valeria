#!/usr/bin/env node
'use strict';

/**
 * Checks the latest builds in App Store Connect and automatically releases
 * the newest valid build to internal TestFlight groups (setting
 * usesNonExemptEncryption: false if unset and attaching internal groups that
 * do not have hasAccessToAllBuilds enabled).
 *
 * Uses Node 20 built-ins only. Never prints keys, secrets, or JWTs.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');

const DEFAULT_APP_ID = '6844595958';
const ASC_ORIGIN = 'https://api.appstoreconnect.apple.com';
const POLL_INTERVAL_MS = 20_000;
const MAX_WAIT_MS = 15 * 60_000;

function base64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function readPrivateKey() {
  const keyPath = process.env.EXPO_ASC_API_KEY_PATH;
  if (keyPath && fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, 'utf8');
  }
  const inlineKey = process.env.EXPO_ASC_API_KEY_P8;
  if (inlineKey && inlineKey.trim()) {
    return inlineKey;
  }
  throw new Error('Missing EXPO_ASC_API_KEY_PATH (existing file) or EXPO_ASC_API_KEY_P8');
}

function createJwt(keyId, issuerId, privateKeyPem) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'ES256', kid: keyId, typ: 'JWT' };
  const payload = {
    iss: issuerId,
    iat: now,
    exp: now + 900,
    aud: 'appstoreconnect-v1',
  };
  const signingInput = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(payload))}`;
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: privateKeyPem,
    dsaEncoding: 'ieee-p1363',
  });
  return `${signingInput}.${signature.toString('base64url')}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatBuild(build, includedByKey) {
  const attr = build.attributes || {};
  const betaRel = build.relationships?.buildBetaDetail?.data;
  const beta = betaRel ? includedByKey.get(`${betaRel.type}:${betaRel.id}`)?.attributes || {} : {};
  const preRel = build.relationships?.preReleaseVersion?.data;
  const pre = preRel ? includedByKey.get(`${preRel.type}:${preRel.id}`)?.attributes || {} : {};
  return {
    id: build.id,
    version: attr.version,
    preReleaseVersion: pre.version || null,
    uploadedDate: attr.uploadedDate,
    processingState: attr.processingState,
    usesNonExemptEncryption: attr.usesNonExemptEncryption,
    internalBuildState: beta.internalBuildState || null,
    externalBuildState: beta.externalBuildState || null,
    autoNotifyEnabled: beta.autoNotifyEnabled ?? null,
  };
}

function indexIncluded(included) {
  const map = new Map();
  if (!Array.isArray(included)) return map;
  for (const item of included) {
    if (item && item.type && item.id) {
      map.set(`${item.type}:${item.id}`, item);
    }
  }
  return map;
}

async function main() {
  const waitMode = process.argv.includes('--wait');
  const keyId = process.env.EXPO_ASC_KEY_ID;
  const issuerId = process.env.EXPO_ASC_ISSUER_ID;
  const appId = process.env.ASC_APP_ID || DEFAULT_APP_ID;

  if (!keyId || !issuerId) {
    throw new Error('Missing EXPO_ASC_KEY_ID or EXPO_ASC_ISSUER_ID');
  }

  const privateKeyPem = readPrivateKey();
  let token = createJwt(keyId, issuerId, privateKeyPem);
  let tokenCreatedAt = Date.now();

  async function ascFetch(method, apiPath, body) {
    if (Date.now() - tokenCreatedAt > 10 * 60_000) {
      token = createJwt(keyId, issuerId, privateKeyPem);
      tokenCreatedAt = Date.now();
    }
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const res = await fetch(`${ASC_ORIGIN}${apiPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }
    }
    return { ok: res.ok, status: res.status, json };
  }

  async function fetchRecentBuilds() {
    const res = await ascFetch(
      'GET',
      `/v1/builds?filter[app]=${encodeURIComponent(appId)}&sort=-uploadedDate&limit=5&include=buildBetaDetail,preReleaseVersion`,
    );
    if (!res.ok) {
      throw new Error(`GET /v1/builds failed (HTTP ${res.status}): ${JSON.stringify(res.json)}`);
    }
    const data = Array.isArray(res.json?.data) ? res.json.data : [];
    const included = indexIncluded(res.json?.included);
    return { data, included };
  }

  let { data: builds, included } = await fetchRecentBuilds();
  console.log(`=== Últimos ${builds.length} builds en App Store Connect (app ${appId}) ===`);
  for (const b of builds) {
    console.log(JSON.stringify(formatBuild(b, included)));
  }

  if (builds.length === 0) {
    console.log('No hay builds registrados en App Store Connect para esta app.');
    process.exit(1);
  }

  let latest = builds[0];
  let latestInfo = formatBuild(latest, included);

  if (waitMode && latestInfo.processingState === 'PROCESSING') {
    const deadline = Date.now() + MAX_WAIT_MS;
    while (latestInfo.processingState === 'PROCESSING' && Date.now() < deadline) {
      console.log(`Build ${latestInfo.version} sigue en PROCESSING; esperando 20s...`);
      await sleep(POLL_INTERVAL_MS);
      const res = await ascFetch('GET', `/v1/builds/${encodeURIComponent(latest.id)}?include=buildBetaDetail,preReleaseVersion`);
      if (!res.ok) {
        throw new Error(`GET /v1/builds/${latest.id} failed (HTTP ${res.status}): ${JSON.stringify(res.json)}`);
      }
      latest = res.json.data;
      included = indexIncluded(res.json.included);
      latestInfo = formatBuild(latest, included);
    }
  }

  if (latestInfo.processingState === 'FAILED' || latestInfo.processingState === 'INVALID') {
    console.error(`ERROR: build ${latestInfo.version} (${latest.id}) en estado ${latestInfo.processingState}`);
    console.error(JSON.stringify(latest.attributes || {}, null, 2));
    process.exit(1);
  }

  if (latestInfo.processingState === 'VALID' && latestInfo.usesNonExemptEncryption === null) {
    console.log(`Build ${latestInfo.version} (${latest.id}) tiene usesNonExemptEncryption=null; actualizando a false...`);
    const patchRes = await ascFetch('PATCH', `/v1/builds/${encodeURIComponent(latest.id)}`, {
      data: {
        id: latest.id,
        type: 'builds',
        attributes: { usesNonExemptEncryption: false },
      },
    });
    if (!patchRes.ok) {
      throw new Error(`PATCH /v1/builds/${latest.id} failed (HTTP ${patchRes.status}): ${JSON.stringify(patchRes.json)}`);
    }
    console.log(`OK: usesNonExemptEncryption actualizado a false en build ${latestInfo.version}.`);
  }

  const groupsRes = await ascFetch('GET', `/v1/apps/${encodeURIComponent(appId)}/betaGroups`);
  if (!groupsRes.ok) {
    throw new Error(`GET /v1/apps/${appId}/betaGroups failed (HTTP ${groupsRes.status}): ${JSON.stringify(groupsRes.json)}`);
  }
  const groups = Array.isArray(groupsRes.json?.data) ? groupsRes.json.data : [];
  console.log(`=== Grupos beta (${groups.length}) ===`);
  for (const g of groups) {
    const attr = g.attributes || {};
    const summary = {
      id: g.id,
      name: attr.name,
      isInternalGroup: attr.isInternalGroup,
      hasAccessToAllBuilds: attr.hasAccessToAllBuilds,
    };
    console.log(JSON.stringify(summary));
    if (attr.isInternalGroup === true && attr.hasAccessToAllBuilds === false && latestInfo.processingState === 'VALID') {
      const linkRes = await ascFetch('POST', `/v1/betaGroups/${encodeURIComponent(g.id)}/relationships/builds`, {
        data: [{ type: 'builds', id: latest.id }],
      });
      if (linkRes.ok || linkRes.status === 204 || linkRes.status === 409) {
        console.log(`OK: build ${latestInfo.version} asociado al grupo interno "${attr.name}" (HTTP ${linkRes.status}).`);
      } else {
        console.error(`AVISO: fallo al asociar grupo interno "${attr.name}" (HTTP ${linkRes.status}): ${JSON.stringify(linkRes.json)}`);
      }
    }
  }

  const finalRes = await ascFetch('GET', `/v1/builds/${encodeURIComponent(latest.id)}?include=buildBetaDetail,preReleaseVersion`);
  if (!finalRes.ok) {
    throw new Error(`Final GET /v1/builds/${latest.id} failed (HTTP ${finalRes.status}): ${JSON.stringify(finalRes.json)}`);
  }
  const finalInfo = formatBuild(finalRes.json.data, indexIncluded(finalRes.json.included));
  console.log('=== Estado final del último build ===');
  console.log(JSON.stringify(finalInfo, null, 2));
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
