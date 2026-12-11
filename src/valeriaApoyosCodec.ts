// ============================================================================
// Valeria+ · Codec puro de apoyos portables (VALERIA-APOYOS1 y bloque en PASE1)
//
// Cero PII: solo banderas booleanas (bitmask de los 7 apoyos del aula),
// jerarquía de andamiaje (máx. 2), id de calma sensorial y hasta 2 cédulas
// estándar «Primero → Después». Validación estricta por lista blanca.
// ============================================================================
import { sha256 } from '@noble/hashes/sha2.js';
import {
  b64UrlToBytes,
  bytesToB64Url,
  bytesToUtf8,
  sha256Hex,
  utf8ToBytes,
} from './valeriaCrypto';

export const APOYOS_PREFIX = 'VALERIA-APOYOS1:';

/** Orden APPEND-ONLY para el bitmask de 7 bits (bits 0..6). */
export const APOYOS_BITS = [
  'pictogramas',
  'espera_larga',
  'sin_ruido',
  'respuesta_senalar',
  'pantalla_simple',
  'modo_calma',
  'acceso_motor',
] as const;

export type ApoyoFlag = (typeof APOYOS_BITS)[number];

/** Orden APPEND-ONLY de los tipos de andamiaje (0..4). */
export const ANDAMIAJE_ORDER = [
  'visual',
  'modelado',
  'gestual',
  'verbal',
  'fisica',
] as const;

export type AndamiajeTipo = (typeof ANDAMIAJE_ORDER)[number];

/** Orden APPEND-ONLY de las estrategias de calma sensorial (0..10). */
export const CALMA_IDS = [
  'vacuum',
  'blender',
  'hairdryer',
  'hand_dryer',
  'thunder',
  'siren',
  'fireworks',
  'school_bell',
  'classroom_ambience',
  'mall_ambience',
  'street_ambience',
] as const;

export type CalmaStrategyId = (typeof CALMA_IDS)[number];

/** Orden APPEND-ONLY de las cédulas estándar «Primero → Después» (0..5). */
export const STANDARD_CEDULA_IDS = [
  'cambio_actividad',
  'esperar_turno',
  'mucho_ruido',
  'practica_casa',
  'pedir_ayuda',
  'terminar_recoger',
] as const;

export type StandardCedulaId = (typeof STANDARD_CEDULA_IDS)[number];

export type AmbitoPractica = 'C' | 'A' | 'CA';
export type ApoyosOrigin = 'familia' | 'profesional' | 'aula';

export interface PortableSupports {
  apoyos: ApoyoFlag[];
  andamiajePrioritario?: AndamiajeTipo[];
  calmaId?: CalmaStrategyId;
  cedulasIds?: StandardCedulaId[];
}

export interface CompactSupports {
  m: number;
  h?: number[];
  s?: number;
  d?: number[];
}

export interface DecodedApoyosCode {
  id: string;
  supports: PortableSupports;
  origin?: ApoyosOrigin;
}

const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const MAX_MASK = (1 << APOYOS_BITS.length) - 1;
const COMPACT_ALLOWED_KEYS = new Set(['m', 'h', 's', 'd']);
const WIRE_ALLOWED_KEYS = new Set(['v', 'm', 'h', 's', 'd', 'o']);

const ORIGIN_TO_WIRE: Record<ApoyosOrigin, 'f' | 'p' | 'a'> = {
  familia: 'f',
  profesional: 'p',
  aula: 'a',
};

const WIRE_TO_ORIGIN: Record<string, ApoyosOrigin> = {
  f: 'familia',
  p: 'profesional',
  a: 'aula',
};

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function apoyosToBitmask(apoyos: readonly string[]): number {
  let mask = 0;
  for (let i = 0; i < APOYOS_BITS.length; i++) {
    if (apoyos.includes(APOYOS_BITS[i])) mask |= 1 << i;
  }
  return mask;
}

export function bitmaskToApoyos(mask: number): ApoyoFlag[] {
  if (!Number.isInteger(mask) || mask < 0 || mask > MAX_MASK) return [];
  const out: ApoyoFlag[] = [];
  for (let i = 0; i < APOYOS_BITS.length; i++) {
    if ((mask & (1 << i)) !== 0) out.push(APOYOS_BITS[i]);
  }
  return out;
}

export function sanitizePortableSupports(raw: unknown): PortableSupports | null {
  if (!isPlainObject(raw)) return null;
  const rawApoyos = Array.isArray(raw.apoyos) ? raw.apoyos : [];
  const apoyosSet = new Set<ApoyoFlag>();
  for (const item of rawApoyos) {
    if ((APOYOS_BITS as readonly unknown[]).includes(item)) {
      apoyosSet.add(item as ApoyoFlag);
    }
  }
  const apoyos = APOYOS_BITS.filter((a) => apoyosSet.has(a));

  const andamiajeList: AndamiajeTipo[] = [];
  if (Array.isArray(raw.andamiajePrioritario)) {
    for (const item of raw.andamiajePrioritario) {
      if ((ANDAMIAJE_ORDER as readonly unknown[]).includes(item) && !andamiajeList.includes(item as AndamiajeTipo)) {
        andamiajeList.push(item as AndamiajeTipo);
        if (andamiajeList.length >= 2) break;
      }
    }
  }

  const calmaId = (CALMA_IDS as readonly unknown[]).includes(raw.calmaId)
    ? (raw.calmaId as CalmaStrategyId)
    : undefined;

  const cedulasList: StandardCedulaId[] = [];
  if (Array.isArray(raw.cedulasIds)) {
    for (const item of raw.cedulasIds) {
      if ((STANDARD_CEDULA_IDS as readonly unknown[]).includes(item) && !cedulasList.includes(item as StandardCedulaId)) {
        cedulasList.push(item as StandardCedulaId);
        if (cedulasList.length >= 2) break;
      }
    }
  }

  if (!apoyos.length && !andamiajeList.length && !calmaId && !cedulasList.length) {
    return null;
  }

  return {
    apoyos,
    ...(andamiajeList.length ? { andamiajePrioritario: andamiajeList } : {}),
    ...(calmaId ? { calmaId } : {}),
    ...(cedulasList.length ? { cedulasIds: cedulasList } : {}),
  };
}

export function hasPortableSupports(s?: PortableSupports | null): boolean {
  return sanitizePortableSupports(s) !== null;
}

export function packPortableSupports(s?: PortableSupports | null): CompactSupports | null {
  const clean = sanitizePortableSupports(s);
  if (!clean) return null;
  const m = apoyosToBitmask(clean.apoyos);
  const h = clean.andamiajePrioritario?.map((x) => ANDAMIAJE_ORDER.indexOf(x)).filter((i) => i >= 0);
  const sIdx = clean.calmaId ? CALMA_IDS.indexOf(clean.calmaId) : -1;
  const d = clean.cedulasIds?.map((x) => STANDARD_CEDULA_IDS.indexOf(x)).filter((i) => i >= 0);

  return {
    m,
    ...(h && h.length ? { h } : {}),
    ...(sIdx >= 0 ? { s: sIdx } : {}),
    ...(d && d.length ? { d } : {}),
  };
}

export function unpackPortableSupports(raw: unknown): PortableSupports | null {
  if (!isPlainObject(raw)) return null;
  for (const key of Object.keys(raw)) {
    if (!COMPACT_ALLOWED_KEYS.has(key)) return null;
  }
  const m = raw.m;
  if (!Number.isInteger(m) || (m as number) < 0 || (m as number) > MAX_MASK) return null;
  const apoyos = bitmaskToApoyos(m as number);

  let andamiajePrioritario: AndamiajeTipo[] | undefined;
  if (raw.h !== undefined) {
    if (!Array.isArray(raw.h) || raw.h.length > 2) return null;
    const list: AndamiajeTipo[] = [];
    for (const idx of raw.h) {
      if (!Number.isInteger(idx) || (idx as number) < 0 || (idx as number) >= ANDAMIAJE_ORDER.length) return null;
      const item = ANDAMIAJE_ORDER[idx as number];
      if (!list.includes(item)) list.push(item);
    }
    if (list.length) andamiajePrioritario = list;
  }

  let calmaId: CalmaStrategyId | undefined;
  if (raw.s !== undefined) {
    if (!Number.isInteger(raw.s) || (raw.s as number) < 0 || (raw.s as number) >= CALMA_IDS.length) return null;
    calmaId = CALMA_IDS[raw.s as number];
  }

  let cedulasIds: StandardCedulaId[] | undefined;
  if (raw.d !== undefined) {
    if (!Array.isArray(raw.d) || raw.d.length > 2) return null;
    const list: StandardCedulaId[] = [];
    for (const idx of raw.d) {
      if (!Number.isInteger(idx) || (idx as number) < 0 || (idx as number) >= STANDARD_CEDULA_IDS.length) return null;
      const item = STANDARD_CEDULA_IDS[idx as number];
      if (!list.includes(item)) list.push(item);
    }
    if (list.length) cedulasIds = list;
  }

  if (!apoyos.length && !andamiajePrioritario?.length && !calmaId && !cedulasIds?.length) {
    return null;
  }

  return {
    apoyos,
    ...(andamiajePrioritario ? { andamiajePrioritario } : {}),
    ...(calmaId ? { calmaId } : {}),
    ...(cedulasIds ? { cedulasIds } : {}),
  };
}

function checksumFor(prefixTag: string, payloadB64: string): string {
  return bytesToB64Url(sha256(utf8ToBytes(`${prefixTag}|${payloadB64}`)).slice(0, 8));
}

function unwrapIncomingCode(raw: string): string {
  let clean = raw.trim();
  const idx = clean.indexOf('valeria://nota');
  if (idx >= 0) {
    const qMatch = clean.slice(idx).match(/[?&]c=([^&\s]+)/i);
    if (qMatch && qMatch[1]) {
      try {
        clean = decodeURIComponent(qMatch[1]);
      } catch (e) {
        /* use raw */
      }
    }
  }
  return clean.replace(/\s+/g, '');
}

export function encodeApoyosCode(
  supports: PortableSupports,
  opts?: { origin?: ApoyosOrigin; maxChars?: number },
): { ok: true; code: string; id: string; qrOk: boolean } | { ok: false; reason: 'empty' } {
  const compact = packPortableSupports(supports);
  if (!compact) return { ok: false, reason: 'empty' };

  const wireOrigin = opts?.origin ? ORIGIN_TO_WIRE[opts.origin] : undefined;
  const payload = {
    v: 1,
    m: compact.m,
    ...(compact.h ? { h: compact.h } : {}),
    ...(compact.s !== undefined ? { s: compact.s } : {}),
    ...(compact.d ? { d: compact.d } : {}),
    ...(wireOrigin ? { o: wireOrigin } : {}),
  };
  const payloadB64 = bytesToB64Url(utf8ToBytes(JSON.stringify(payload)));
  const chk = checksumFor('VALERIA-APOYOS1', payloadB64);
  const code = `${APOYOS_PREFIX}${payloadB64}.${chk}`;
  const id = sha256Hex(`VALERIA-APOYOS1|${payloadB64}`).slice(0, 16);
  const maxChars = opts?.maxChars ?? 950;
  return { ok: true, code, id, qrOk: code.length <= maxChars };
}

export function decodeApoyosCode(raw: string): DecodedApoyosCode | null {
  const clean = unwrapIncomingCode(raw);
  if (!clean.startsWith(APOYOS_PREFIX)) return null;
  const rest = clean.slice(APOYOS_PREFIX.length);
  const parts = rest.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, chk] = parts;
  if (!payloadB64 || !chk || !B64URL_RE.test(payloadB64) || !B64URL_RE.test(chk)) return null;

  if (chk !== checksumFor('VALERIA-APOYOS1', payloadB64)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(bytesToUtf8(b64UrlToBytes(payloadB64)));
  } catch (e) {
    return null;
  }
  if (!isPlainObject(parsed)) return null;
  for (const key of Object.keys(parsed)) {
    if (!WIRE_ALLOWED_KEYS.has(key)) return null;
  }
  if (parsed.v !== 1) return null;

  let origin: ApoyosOrigin | undefined;
  if (parsed.o !== undefined) {
    if (typeof parsed.o !== 'string' || !(parsed.o in WIRE_TO_ORIGIN)) return null;
    origin = WIRE_TO_ORIGIN[parsed.o];
  }

  const compactInput: Record<string, unknown> = { m: parsed.m };
  if (parsed.h !== undefined) compactInput.h = parsed.h;
  if (parsed.s !== undefined) compactInput.s = parsed.s;
  if (parsed.d !== undefined) compactInput.d = parsed.d;

  const supports = unpackPortableSupports(compactInput);
  if (!supports) return null;

  return {
    id: sha256Hex(`VALERIA-APOYOS1|${payloadB64}`).slice(0, 16),
    supports,
    ...(origin ? { origin } : {}),
  };
}
