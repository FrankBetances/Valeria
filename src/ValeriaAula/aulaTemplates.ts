// ============================================================================
// Valeria+ · Modo aula · Plantillas de 1 toque (P4 / D2)
//
// Arman sesiones de 3–4 pasos a partir de los IDs reales del catálogo actual
// (`buildAulaCatalog`), respetando el filtro `sin_ruido` cuando hay alumnos
// que lo necesitan. Módulo puro: sin JSX ni almacenamiento.
// ============================================================================
import type { Actividad, ModoSesion } from './aulaTypes';
import type { ActividadAula, AulaArea } from './aulaCatalog';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { b64UrlToBytes, bytesToUtf8, getSecureItem } from '../valeriaCrypto';
import {
  FOLLOW_AREAS, FollowArea, openPase, parseEnvelope, PASE_PREFIX, verifyEnvelope, verifyPayload,
} from '../valeriaCarteraCodec';
import { LINK_SK_PREFIX, PAUTA2_PREFIX } from '../valeriaFollowUp';

export type AulaTemplateId = 'lenguaje' | 'lectura' | 'calma_tea' | 'pizarra_steam';

export interface AulaTemplateSpec {
  readonly id: AulaTemplateId;
  readonly modo: ModoSesion;
  readonly slots: readonly { readonly area: AulaArea; readonly preferredId?: string }[];
}

export const AULA_TEMPLATES: readonly AulaTemplateSpec[] = [
  {
    id: 'lenguaje',
    modo: 'turnos',
    slots: [
      { area: 'audicion', preferredId: 'bloque:au1' },
      { area: 'vocabulario', preferredId: 'expansion' },
      { area: 'pares', preferredId: 'pares' },
      { area: 'lenguaje', preferredId: 'bloque:lg1' },
    ],
  },
  {
    id: 'lectura',
    modo: 'turnos',
    slots: [
      { area: 'dislexia', preferredId: 'bloque:dx1' },
      { area: 'escritura', preferredId: 'escritura' },
      { area: 'vocabulario', preferredId: 'expansion' },
      { area: 'aventuras', preferredId: 'aventura' },
    ],
  },
  {
    id: 'calma_tea',
    modo: 'turnos',
    slots: [
      { area: 'tea', preferredId: 'bloque:te1' },
      { area: 'sensorial', preferredId: 'sensorial:ISA-01' },
      { area: 'escritura', preferredId: 'escritura' },
      { area: 'aventuras', preferredId: 'aventura' },
    ],
  },
  {
    id: 'pizarra_steam',
    modo: 'pizarra',
    slots: [
      { area: 'steam', preferredId: 'steam:S0' },
      { area: 'aventuras', preferredId: 'aventura' },
      { area: 'pares', preferredId: 'pares' },
      { area: 'vocabulario', preferredId: 'expansion' },
    ],
  },
];

const toActividad = (x: ActividadAula): Actividad => ({
  id: x.id, tipo: x.tipo, ref: x.ref, titulo: x.titulo, icono: x.icono,
});

/**
 * Construye los pasos reales de una plantilla usando `catalog`. Si `hideNoise`
 * está activo excluye actividades con ruido de fondo y cae al primer elemento
 * compatible del área correspondiente.
 */
export function buildTemplateSteps(
  templateId: AulaTemplateId,
  catalog: readonly ActividadAula[],
  hideNoise = false,
): Actividad[] {
  const spec = AULA_TEMPLATES.find((t) => t.id === templateId);
  if (!spec || catalog.length === 0) return [];
  const pool = hideNoise ? catalog.filter((x) => !x.ruido) : catalog;
  const used = new Set<string>();
  const picked: Actividad[] = [];

  for (const slot of spec.slots) {
    const exact = slot.preferredId ? pool.find((x) => x.id === slot.preferredId && !used.has(x.id)) : undefined;
    const byArea = exact ?? pool.find((x) => x.area === slot.area && !used.has(x.id));
    if (byArea) {
      used.add(byArea.id);
      picked.push(toActividad(byArea));
    }
  }

  for (const item of pool) {
    if (picked.length >= 3) break;
    if (!used.has(item.id)) {
      used.add(item.id);
      picked.push(toActividad(item));
    }
  }

  return picked;
}

const FOLLOW_TO_AULA_AREA: Partial<Record<FollowArea, AulaArea>> = {
  audicion: 'audicion',
  lenguaje: 'lenguaje',
  tea: 'tea',
  dislexia: 'dislexia',
  pares: 'pares',
  expansion: 'vocabulario',
  sensorial: 'sensorial',
  escritura: 'escritura',
  aventuras: 'aventuras',
  steam: 'steam',
  tpr: 'aventuras',
};

/**
 * Convierte un mapa `{ area: veces/semana }` del logopeda en 3–6 pasos de aula
 * ordenados por prioridad, respetando `hideNoise` y sin ningún dato personal.
 */
export function paseAreasToAulaSteps(
  counts: Partial<Record<FollowArea, number>>,
  catalog: readonly ActividadAula[],
  hideNoise = false,
): Actividad[] {
  if (catalog.length === 0) return [];
  const pool = hideNoise ? catalog.filter((x) => !x.ruido) : catalog;
  if (pool.length === 0) return [];

  const rankedAreas = FOLLOW_AREAS
    .filter((a) => (counts[a] ?? 0) > 0 && FOLLOW_TO_AULA_AREA[a])
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));

  if (rankedAreas.length === 0) return [];

  const used = new Set<string>();
  const picked: Actividad[] = [];

  for (const fArea of rankedAreas) {
    if (picked.length >= 6) break;
    const aulaArea = FOLLOW_TO_AULA_AREA[fArea]!;
    const match = pool.find((x) => x.area === aulaArea && !used.has(x.id));
    if (match) {
      used.add(match.id);
      picked.push(toActividad(match));
    }
  }

  for (const item of pool) {
    if (picked.length >= 3) break;
    if (!used.has(item.id)) {
      used.add(item.id);
      picked.push(toActividad(item));
    }
  }

  return picked;
}

export async function importPaseCodeToAulaSteps(
  rawInput: string,
  catalog: readonly ActividadAula[],
  hideNoise = false,
): Promise<
  | { ok: true; pasos: Actividad[]; areas: FollowArea[] }
  | { ok: false; reason: 'bad_format' | 'no_link' | 'unverified' | 'empty' }
> {
  let clean = rawInput.trim();
  const cIdx = clean.indexOf('?c=');
  if (clean.startsWith('valeria://') && cIdx >= 0) {
    try { clean = decodeURIComponent(clean.slice(cIdx + 3)); } catch (e) { /* use raw */ }
  }
  clean = clean.replace(/\s+/g, '');

  let counts: Partial<Record<FollowArea, number>> | null = null;

  if (clean.startsWith(PASE_PREFIX)) {
    const env = parseEnvelope('PASE1', clean);
    if (!env) return { ok: false, reason: 'bad_format' };
    const rawKey = await getSecureItem(`${LINK_SK_PREFIX}${env.pidHash}`);
    if (!rawKey) return { ok: false, reason: 'no_link' };
    let keyBytes: Uint8Array;
    try { keyBytes = b64UrlToBytes(rawKey); } catch (e) { return { ok: false, reason: 'no_link' }; }
    const inner = openPase(env, keyBytes);
    if (!inner || !verifyEnvelope('PASE1', env, inner.pubKey)) {
      return { ok: false, reason: 'unverified' };
    }
    // Se descartan nombre, centro, notas y pidHash: el aula solo hereda las áreas.
    counts = { ...inner.counts };
  } else if (clean.startsWith(PAUTA2_PREFIX)) {
    let env: any;
    try {
      env = JSON.parse(bytesToUtf8(b64UrlToBytes(clean.slice(PAUTA2_PREFIX.length))));
    } catch (e) {
      return { ok: false, reason: 'bad_format' };
    }
    if (!env || env.ver !== 2 || typeof env.pidHash !== 'string' || typeof env.nonce !== 'string' || typeof env.ct !== 'string' || typeof env.sig !== 'string') {
      return { ok: false, reason: 'bad_format' };
    }
    const rawKey = await getSecureItem(`${LINK_SK_PREFIX}${env.pidHash}`);
    if (!rawKey) return { ok: false, reason: 'no_link' };
    let inner: any;
    try {
      const nonce = b64UrlToBytes(env.nonce);
      const ct = b64UrlToBytes(env.ct);
      const linkKey = b64UrlToBytes(rawKey);
      if (nonce.length !== 24 || ct.length < 16 || linkKey.length !== 32) return { ok: false, reason: 'unverified' };
      inner = JSON.parse(bytesToUtf8(xchacha20poly1305(linkKey, nonce).decrypt(ct)));
    } catch (e) {
      return { ok: false, reason: 'unverified' };
    }
    if (!inner || typeof inner.counts !== 'object' || !inner.pubKey || !verifyPayload(inner.pubKey, `2|${env.pidHash}|${env.nonce}|${env.ct}`, env.sig)) {
      return { ok: false, reason: 'unverified' };
    }
    const next: Partial<Record<FollowArea, number>> = {};
    for (const a of FOLLOW_AREAS) {
      const n = Math.round(Number(inner.counts[a] ?? 0));
      if (Number.isFinite(n) && n > 0) next[a] = Math.min(14, n);
    }
    counts = next;
  } else {
    return { ok: false, reason: 'bad_format' };
  }

  const areas = FOLLOW_AREAS.filter((a) => (counts?.[a] ?? 0) > 0);
  const pasos = paseAreasToAulaSteps(counts ?? {}, catalog, hideNoise);
  if (pasos.length === 0) return { ok: false, reason: 'empty' };
  return { ok: true, pasos, areas };
}
