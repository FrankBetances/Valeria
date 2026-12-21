// ============================================================================
// Valeria+ · Codec puro de los códigos de la cartera (PASE1 e INFORME1)
//
// Sin almacenamiento ni pantallas: recibe las claves y devuelve texto (o lo
// abre). Así se prueba en Node con claves de prueba (scripts/check-cartera.js).
//
//   VALERIA-PASE1:<pidHash>.<nonce>.<ct>.<sig>      firma el profesional
//   VALERIA-INFORME1:<pidHash>.<nonce>.<ct>.<sig>   firma la familia
//
// Todo en base64url separado por puntos, sin el doble base64 del formato
// anterior, para que quepa en un QR. `ct` es XChaCha20-Poly1305 con la
// `linkKey` del vínculo; `sig` es Ed25519 sobre `PASE1|pidHash|nonce|ct`
// (o `INFORME1|…`).
//
// El interior viaja con claves cortas y las áreas por posición en
// `FOLLOW_AREAS`. ESA LISTA ES APPEND-ONLY: reordenarla haría que un pase ya
// entregado asignara las veces por semana al módulo equivocado.
// ============================================================================
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import {
  bytesToB64Url, b64UrlToBytes, utf8ToBytes, bytesToUtf8, randomBytes, randomHex, ed25519,
} from './valeriaCrypto';
import {
  AmbitoPractica, packPortableSupports, PortableSupports, unpackPortableSupports,
} from './valeriaApoyosCodec';
import {
  AulaReturnPayload, packAulaForInforme, unpackAulaFromInforme,
} from './valeriaAulaReturnCodec';

export const FOLLOW_AREAS = ['audicion', 'lenguaje', 'tea', 'dislexia', 'pares', 'expansion', 'sensorial', 'escritura', 'aventuras', 'ra', 'tpr', 'steam', 'atencion'] as const;
export type FollowArea = typeof FOLLOW_AREAS[number];

export const PASE_PREFIX = 'VALERIA-PASE1:';
export const INFORME_PREFIX = 'VALERIA-INFORME1:';
export type CodeKind = 'PASE1' | 'INFORME1';

export const PASE_NOTE_MAX = 300;
export const INFORME_NOTE_MAX = 200;
export const MAX_WEEKS_PER_REPORT = 6;
const NAME_MAX = 40;
const READ_IDS_MAX = 4;

// ---- Firma Ed25519 (única definición; valeriaFollowUp la importa) ----------

export function signPayload(skB64: string, canonical: string): string {
  const sig = ed25519.sign(utf8ToBytes(canonical), b64UrlToBytes(skB64));
  return bytesToB64Url(sig);
}

export function verifyPayload(pubB64: string, canonical: string, sigB64: string): boolean {
  try {
    const pub = b64UrlToBytes(pubB64);
    const sig = b64UrlToBytes(sigB64);
    if (pub.length !== 32 || sig.length !== 64) return false;
    return ed25519.verify(sig, utf8ToBytes(canonical), pub);
  } catch (e) {
    return false;
  }
}

// ---- Tipos ------------------------------------------------------------------

export interface Envelope {
  pidHash: string;
  nonce: string;
  ct: string;
  sig: string;
}

export interface PaseData {
  id: string;
  counts: Partial<Record<FollowArea, number>>;
  /** Ámbito opcional por área ('C' Casa, 'A' Aula, 'CA' Ambos por defecto). */
  ambitos?: Partial<Record<FollowArea, AmbitoPractica>>;
  /** Bloque compacto opcional de apoyos portables (sin PII). */
  apoyos?: PortableSupports;
  /** Fecha de revisión AAAA-MM-DD, o '' si no hay. */
  review: string;
  note: string;
  name: string;
  role: string;
  centre: string;
  /** ISO. */
  at: string;
  /** Clave pública Ed25519 del profesional (base64url). */
  pubKey: string;
}

export interface InformeWeek {
  /** Lunes de la semana, AAAA-MM-DD. */
  monday: string;
  /** Solo áreas pautadas: [hechas, pautadas]. */
  areas: Partial<Record<FollowArea, [number, number]>>;
}

export interface InformeData {
  id: string;
  /** Desde cuándo cuenta el informe (último pase o 4 semanas), AAAA-MM-DD. */
  since: string;
  weeks: InformeWeek[];
  note: string;
  /** Ids (12 primeros caracteres) de las notas del profesional que la familia tiene. */
  read: string[];
  /** Hasta 3 bloques o contrastes con más intentos de apoyo (sin PII, ≤24 chars c/u). */
  top?: string[];
  /** Resumen compacto del último Test de Ling (ej. "Ling 6/6", ≤24 chars). */
  ling?: string;
  /** Resumen de aula opcional autorizado por la familia (sin PII). */
  aula?: Omit<AulaReturnPayload, 'version'>;
  at: string;
  pubKey: string;
}

// ---- Utilidades -------------------------------------------------------------

const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const clampText = (v: unknown, max: number): string => {
  const s = typeof v === 'string' ? v : '';
  const cps = Array.from(s.trim());
  return cps.length > max ? cps.slice(0, max).join('') : cps.join('');
};

/** Días desde 1970 de una fecha AAAA-MM-DD (UTC, sin zonas horarias). */
export function dateToDays(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function daysToDate(days: number): string {
  return new Date(days * 86_400_000).toISOString().slice(0, 10);
}

const clampInt = (v: unknown, lo: number, hi: number): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
};

const validPub = (k: unknown): k is string => {
  if (typeof k !== 'string' || !B64URL_RE.test(k)) return false;
  try { return b64UrlToBytes(k).length === 32; } catch (e) { return false; }
};

const isoOfSeconds = (t: unknown): string => {
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : new Date(0).toISOString();
};

const secondsOfIso = (iso: string): number => {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : Math.floor(Date.now() / 1000);
};

// ---- Sobre ------------------------------------------------------------------

const PREFIX_OF: Record<CodeKind, string> = { PASE1: PASE_PREFIX, INFORME1: INFORME_PREFIX };

const canonicalOf = (kind: CodeKind, e: Envelope) => `${kind}|${e.pidHash}|${e.nonce}|${e.ct}`;

function seal(kind: CodeKind, pidHash: string, linkKey: Uint8Array, skB64: string, inner: unknown): string {
  const nonce = randomBytes(24);
  const ct = xchacha20poly1305(linkKey, nonce).encrypt(utf8ToBytes(JSON.stringify(inner)));
  const env: Envelope = { pidHash, nonce: bytesToB64Url(nonce), ct: bytesToB64Url(ct), sig: '' };
  env.sig = signPayload(skB64, canonicalOf(kind, env));
  return `${PREFIX_OF[kind]}${env.pidHash}.${env.nonce}.${env.ct}.${env.sig}`;
}

/** Lee el sobre de un código sin descifrar nada. `null` si el formato no es el de `kind`. */
export function parseEnvelope(kind: CodeKind, raw: string): Envelope | null {
  const clean = raw.replace(/\s+/g, '');
  const prefix = PREFIX_OF[kind];
  if (!clean.startsWith(prefix)) return null;
  const parts = clean.slice(prefix.length).split('.');
  if (parts.length !== 4 || parts.some((p) => !p || !B64URL_RE.test(p))) return null;
  const [pidHash, nonce, ct, sig] = parts;
  try {
    if (b64UrlToBytes(pidHash).length !== 16) return null;
    if (b64UrlToBytes(nonce).length !== 24) return null;
    if (b64UrlToBytes(ct).length < 17) return null;
    if (b64UrlToBytes(sig).length !== 64) return null;
  } catch (e) {
    return null;
  }
  return { pidHash, nonce, ct, sig };
}

/** ¿La firma del sobre es válida con esa clave pública? */
export function verifyEnvelope(kind: CodeKind, env: Envelope, pubKey: string): boolean {
  return verifyPayload(pubKey, canonicalOf(kind, env), env.sig);
}

function openJson(env: Envelope, linkKey: Uint8Array): any | null {
  try {
    if (linkKey.length !== 32) return null;
    const plain = xchacha20poly1305(linkKey, b64UrlToBytes(env.nonce)).decrypt(b64UrlToBytes(env.ct));
    const v = JSON.parse(bytesToUtf8(plain));
    return v && typeof v === 'object' ? v : null;
  } catch (e) {
    return null;
  }
}

// ---- PASE1 ------------------------------------------------------------------

function packAmbitos(
  counts: Partial<Record<FollowArea, number>>,
  ambitos?: Partial<Record<FollowArea, AmbitoPractica>>,
): string {
  if (!ambitos) return '';
  const chars = FOLLOW_AREAS.map((a) => {
    const n = clampInt(counts[a] ?? 0, 0, 14);
    if (n <= 0) return '0';
    const sc = ambitos[a];
    return sc === 'C' || sc === 'A' ? sc : '0';
  });
  while (chars.length && chars[chars.length - 1] === '0') chars.pop();
  return chars.join('');
}

export function buildPase(p: {
  pidHash: string;
  linkKey: Uint8Array;
  skB64: string;
  pubKey: string;
  counts: Partial<Record<FollowArea, number>>;
  ambitos?: Partial<Record<FollowArea, AmbitoPractica>>;
  apoyos?: PortableSupports;
  review?: string;
  note?: string;
  name: string;
  role: string;
  centre?: string;
  maxChars?: number;
  at?: string;
  id?: string;
}): { code: string; id: string; qrOk: boolean } {
  const id = p.id ?? randomHex(6);
  // Veces por semana por POSICIÓN en FOLLOW_AREAS, sin ceros al final: `[3,2,0,0,5]`.
  const c = FOLLOW_AREAS.map((a) => clampInt(p.counts[a] ?? 0, 0, 14));
  while (c.length && c[c.length - 1] === 0) c.pop();
  const packedApoyos = packPortableSupports(p.apoyos);
  const packedScopes = packAmbitos(p.counts, p.ambitos);
  const inner = {
    i: id,
    c,
    ...(p.review && DATE_RE.test(p.review) ? { r: p.review } : {}),
    ...(p.note?.trim() ? { n: clampText(p.note, PASE_NOTE_MAX) } : {}),
    b: clampText(p.name, NAME_MAX),
    o: clampText(p.role, 12),
    ...(p.centre?.trim() ? { e: clampText(p.centre, NAME_MAX) } : {}),
    t: secondsOfIso(p.at ?? new Date().toISOString()),
    k: p.pubKey,
    ...(packedApoyos ? { p: packedApoyos } : {}),
    ...(packedScopes ? { z: packedScopes } : {}),
  };
  const code = seal('PASE1', p.pidHash, p.linkKey, p.skB64, inner);
  return { code, id, qrOk: code.length <= (p.maxChars ?? 950) };
}

/** Descifra y valida el interior de un pase. `null` si la clave no es la del vínculo o el contenido no es un pase. */
export function openPase(env: Envelope, linkKey: Uint8Array): PaseData | null {
  const v = openJson(env, linkKey);
  if (!v || typeof v.i !== 'string' || !v.i || v.i.length > 40 || !Array.isArray(v.c) || !validPub(v.k)) return null;
  const counts: Partial<Record<FollowArea, number>> = {};
  (v.c as unknown[]).forEach((val, idx) => {
    const area = FOLLOW_AREAS[idx];
    const n = clampInt(val, 0, 14);
    if (area && n > 0) counts[area] = n;
  });

  let ambitos: Partial<Record<FollowArea, AmbitoPractica>> | undefined;
  if (typeof v.z === 'string' && /^[0CA]+$/.test(v.z)) {
    const map: Partial<Record<FollowArea, AmbitoPractica>> = {};
    for (let idx = 0; idx < Math.min(v.z.length, FOLLOW_AREAS.length); idx++) {
      const area = FOLLOW_AREAS[idx];
      const ch = v.z[idx];
      if (area && counts[area] && (ch === 'C' || ch === 'A')) {
        map[area] = ch;
      }
    }
    if (Object.keys(map).length > 0) ambitos = map;
  }

  const apoyos = v.p !== undefined ? unpackPortableSupports(v.p) ?? undefined : undefined;

  return {
    id: v.i,
    counts,
    ...(ambitos ? { ambitos } : {}),
    ...(apoyos ? { apoyos } : {}),
    review: typeof v.r === 'string' && DATE_RE.test(v.r) ? v.r : '',
    note: clampText(v.n, PASE_NOTE_MAX),
    name: clampText(v.b, NAME_MAX),
    role: clampText(v.o, 12),
    centre: clampText(v.e, NAME_MAX),
    at: isoOfSeconds(v.t),
    pubKey: v.k,
  };
}

// ---- INFORME1 ---------------------------------------------------------------

export function buildInforme(p: {
  pidHash: string;
  linkKey: Uint8Array;
  skB64: string;
  pubKey: string;
  since: string;
  /** Todas las semanas llevan los mismos módulos y las mismas veces recomendadas: los de la ÚLTIMA semana. */
  weeks: InformeWeek[];
  note?: string;
  read?: string[];
  top?: string[];
  ling?: string;
  aula?: Omit<AulaReturnPayload, 'version'>;
  maxChars?: number;
  at?: string;
  id?: string;
}): { code: string; id: string; qrOk: boolean; aulaOmitted?: boolean } {
  const id = p.id ?? randomHex(6);
  const weeks = p.weeks.slice(-MAX_WEEKS_PER_REPORT);
  const last = weeks[weeks.length - 1];
  // Cabecera común [posición, recomendadas] y, por semana, solo [lunes, hechas…] en el mismo orden.
  const head: Array<[number, number]> = [];
  FOLLOW_AREAS.forEach((a, i) => {
    const x = last?.areas[a];
    if (x) head.push([i, clampInt(x[1], 0, 14)]);
  });
  const w = weeks.map((wk) => [
    dateToDays(wk.monday),
    head.map(([i]) => clampInt(wk.areas[FOLLOW_AREAS[i]]?.[0] ?? 0, 0, 999)),
  ]);
  const baseInner = {
    i: id,
    d: dateToDays(DATE_RE.test(p.since) ? p.since : new Date().toISOString().slice(0, 10)),
    a: head,
    w,
    ...(p.note?.trim() ? { n: clampText(p.note, INFORME_NOTE_MAX) } : {}),
    ...(p.read?.length ? { l: p.read.slice(0, READ_IDS_MAX).map((x) => x.slice(0, 12)) } : {}),
    t: secondsOfIso(p.at ?? new Date().toISOString()),
    k: p.pubKey,
  };
  const cleanTop = Array.isArray(p.top)
    ? p.top.map((item) => clampText(item, 24)).filter(Boolean).slice(0, 3)
    : [];
  const cleanLing = p.ling ? clampText(p.ling, 24) : '';
  const packedAula = p.aula ? packAulaForInforme(p.aula) : null;
  const maxChars = p.maxChars ?? 950;
  let aulaOmitted = false;

  let code = seal('INFORME1', p.pidHash, p.linkKey, p.skB64, {
    ...baseInner,
    ...(cleanTop.length ? { x: cleanTop } : {}),
    ...(cleanLing ? { g: cleanLing } : {}),
    ...(packedAula ? { u: packedAula } : {}),
  });
  if (code.length > maxChars && packedAula) {
    aulaOmitted = true;
    code = seal('INFORME1', p.pidHash, p.linkKey, p.skB64, {
      ...baseInner,
      ...(cleanTop.length ? { x: cleanTop } : {}),
      ...(cleanLing ? { g: cleanLing } : {}),
    });
  }
  if (code.length > maxChars && cleanLing) {
    code = seal('INFORME1', p.pidHash, p.linkKey, p.skB64, {
      ...baseInner,
      ...(cleanTop.length ? { x: cleanTop } : {}),
    });
  }
  if (code.length > maxChars && (cleanTop.length || cleanLing)) {
    code = seal('INFORME1', p.pidHash, p.linkKey, p.skB64, baseInner);
  }
  return { code, id, qrOk: code.length <= maxChars, ...(aulaOmitted ? { aulaOmitted: true } : {}) };
}

export function openInforme(env: Envelope, linkKey: Uint8Array): InformeData | null {
  const v = openJson(env, linkKey);
  if (!v || typeof v.i !== 'string' || !v.i || v.i.length > 40 || !Array.isArray(v.a) || !Array.isArray(v.w) || !validPub(v.k)) return null;
  const head: Array<[FollowArea, number]> = [];
  for (const row of v.a) {
    if (!Array.isArray(row)) return null;
    const area = FOLLOW_AREAS[Number(row[0])];
    if (area) head.push([area, clampInt(row[1], 0, 14)]);
  }
  const weeks: InformeWeek[] = [];
  for (const wk of v.w.slice(0, MAX_WEEKS_PER_REPORT)) {
    if (!Array.isArray(wk) || !Number.isFinite(Number(wk[0])) || !Array.isArray(wk[1])) return null;
    const areas: InformeWeek['areas'] = {};
    head.forEach(([area, planned], j) => { areas[area] = [clampInt(wk[1][j] ?? 0, 0, 999), planned]; });
    weeks.push({ monday: daysToDate(Number(wk[0])), areas });
  }
  const top = Array.isArray(v.x)
    ? (v.x as unknown[]).map((item) => clampText(item, 24)).filter(Boolean).slice(0, 3)
    : [];
  const ling = typeof v.g === 'string' ? clampText(v.g, 24) : '';
  const aula = v.u !== undefined ? unpackAulaFromInforme(v.u) ?? undefined : undefined;
  return {
    id: v.i,
    since: daysToDate(Number(v.d) || 0),
    weeks,
    note: clampText(v.n, INFORME_NOTE_MAX),
    read: Array.isArray(v.l) ? v.l.filter((x: unknown) => typeof x === 'string').slice(0, READ_IDS_MAX).map((x: string) => x.slice(0, 12)) : [],
    ...(top.length ? { top } : {}),
    ...(ling ? { ling } : {}),
    ...(aula ? { aula } : {}),
    at: isoOfSeconds(v.t),
    pubKey: v.k,
  };
}

/** Porcentaje (0-100) de lo hecho frente a lo pautado de una semana, o `null` sin pauta. Lo hecho de más no pasa del tope de cada área. */
export function weekPercent(areas: InformeWeek['areas']): number | null {
  let done = 0;
  let planned = 0;
  for (const x of Object.values(areas)) {
    if (!x || !x[1]) continue;
    planned += x[1];
    done += Math.min(x[0], x[1]);
  }
  return planned > 0 ? Math.round((100 * done) / planned) : null;
}
