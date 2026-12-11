// ============================================================================
// Valeria+ · Codec puro de retorno de aula sin emparejamiento (VALERIA-AULA1)
//
// Cero PII: nunca serializa ni acepta nombre real, apellidos, fecha de
// nacimiento, correo, teléfono ni diagnóstico. Solo fecha de corte, periodo,
// recuentos agregados, ayuda predominante, tendencia prudente, máscara de
// apoyos y etiqueta no identificativa de entorno.
// ============================================================================
import { sha256 } from '@noble/hashes/sha2.js';
import {
  b64UrlToBytes,
  bytesToB64Url,
  bytesToUtf8,
  sha256Hex,
  utf8ToBytes,
} from './valeriaCrypto';
import { APOYOS_BITS } from './valeriaApoyosCodec';

export const AULA_RETURN_PREFIX = 'VALERIA-AULA1:';

export const AULA_RETURN_PERIODS = ['4w', '8w'] as const;
export type AulaReturnPeriod = (typeof AULA_RETURN_PERIODS)[number];

export const AULA_RETURN_AYUDAS = [
  'visual',
  'modelado',
  'gestual',
  'verbal',
  'fisica',
  'none',
] as const;
export type AulaReturnAyuda = (typeof AULA_RETURN_AYUDAS)[number];

export const AULA_RETURN_TENDENCIAS = [
  'menos_ayuda',
  'estable',
  'mas_ayuda',
  'insuficiente',
] as const;
export type AulaReturnTendencia = (typeof AULA_RETURN_TENDENCIAS)[number];

export const AULA_ENTORNOS = [
  'aula_pt_al',
  'aula_tea',
  'escuela_infantil',
  'otro',
] as const;
export type AulaEntorno = (typeof AULA_ENTORNOS)[number];

export interface AulaReturnPayload {
  version: 1;
  cutoff: string;
  period: AulaReturnPeriod;
  sesiones: number;
  actividades: number;
  logrado: number;
  conAyuda: number;
  noLogrado: number;
  ayuda: AulaReturnAyuda;
  tendencia: AulaReturnTendencia;
  apoyosMask: number;
  entorno?: AulaEntorno;
}

export type DecodedAulaReturn = AulaReturnPayload & { id: string };

const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_MASK = (1 << APOYOS_BITS.length) - 1;
const WIRE_ALLOWED_KEYS = new Set(['v', 'f', 'p', 's', 'a', 'r', 'h', 't', 'm', 'e']);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

const isValidYmd = (ymd: unknown): ymd is string => {
  if (typeof ymd !== 'string' || !DATE_RE.test(ymd)) return false;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === ymd;
};

const dateToDaysUtc = (ymd: string): number => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

const daysToDateUtc = (days: number): string =>
  new Date(days * 86_400_000).toISOString().slice(0, 10);

const clampInt = (v: unknown, lo: number, hi: number): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
};

const checksumFor = (payloadB64: string): string =>
  bytesToB64Url(sha256(utf8ToBytes(`VALERIA-AULA1|${payloadB64}`)).slice(0, 8));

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

export function mapTendenciaToWire(
  t: 'menos' | 'igual' | 'mas' | 'pocos',
): AulaReturnTendencia {
  if (t === 'menos') return 'menos_ayuda';
  if (t === 'igual') return 'estable';
  if (t === 'mas') return 'mas_ayuda';
  return 'insuficiente';
}

export function encodeAulaReturnCode(
  input: Omit<AulaReturnPayload, 'version'>,
  opts?: { maxChars?: number },
): { code: string; id: string; qrOk: boolean } {
  const cutoff = isValidYmd(input.cutoff)
    ? input.cutoff
    : new Date().toISOString().slice(0, 10);
  const period: AulaReturnPeriod = (AULA_RETURN_PERIODS as readonly unknown[]).includes(input.period)
    ? input.period
    : '4w';
  const logrado = clampInt(input.logrado, 0, 9999);
  const conAyuda = clampInt(input.conAyuda, 0, 9999);
  const noLogrado = clampInt(input.noLogrado, 0, 9999);
  const actividades = logrado + conAyuda + noLogrado;
  const sesiones = clampInt(input.sesiones, 0, 999);
  const ayuda: AulaReturnAyuda = (AULA_RETURN_AYUDAS as readonly unknown[]).includes(input.ayuda)
    ? input.ayuda
    : 'none';
  const tendencia: AulaReturnTendencia = (AULA_RETURN_TENDENCIAS as readonly unknown[]).includes(input.tendencia)
    ? input.tendencia
    : 'insuficiente';
  const apoyosMask = clampInt(input.apoyosMask, 0, MAX_MASK);
  const entorno = (AULA_ENTORNOS as readonly unknown[]).includes(input.entorno)
    ? input.entorno
    : undefined;

  const wire = {
    v: 1,
    f: cutoff,
    p: period,
    s: sesiones,
    a: actividades,
    r: [logrado, conAyuda, noLogrado],
    h: ayuda,
    t: tendencia,
    m: apoyosMask,
    ...(entorno ? { e: entorno } : {}),
  };

  const payloadB64 = bytesToB64Url(utf8ToBytes(JSON.stringify(wire)));
  const chk = checksumFor(payloadB64);
  const code = `${AULA_RETURN_PREFIX}${payloadB64}.${chk}`;
  const id = sha256Hex(`VALERIA-AULA1|${payloadB64}`).slice(0, 16);
  const maxChars = opts?.maxChars ?? 950;
  return { code, id, qrOk: code.length <= maxChars };
}

export function decodeAulaReturnCode(raw: string): DecodedAulaReturn | null {
  const clean = unwrapIncomingCode(raw);
  if (!clean.startsWith(AULA_RETURN_PREFIX)) return null;
  const rest = clean.slice(AULA_RETURN_PREFIX.length);
  const parts = rest.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, chk] = parts;
  if (!payloadB64 || !chk || !B64URL_RE.test(payloadB64) || !B64URL_RE.test(chk)) return null;
  if (chk !== checksumFor(payloadB64)) return null;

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
  if (!isValidYmd(parsed.f)) return null;
  if (!(AULA_RETURN_PERIODS as readonly unknown[]).includes(parsed.p)) return null;
  if (!Number.isInteger(parsed.s) || (parsed.s as number) < 0 || (parsed.s as number) > 999) return null;
  if (!Number.isInteger(parsed.a) || (parsed.a as number) < 0 || (parsed.a as number) > 30000) return null;
  if (!Array.isArray(parsed.r) || parsed.r.length !== 3) return null;
  const [logrado, conAyuda, noLogrado] = parsed.r;
  if (
    !Number.isInteger(logrado) || logrado < 0 || logrado > 9999
    || !Number.isInteger(conAyuda) || conAyuda < 0 || conAyuda > 9999
    || !Number.isInteger(noLogrado) || noLogrado < 0 || noLogrado > 9999
  ) {
    return null;
  }
  if (logrado + conAyuda + noLogrado !== parsed.a) return null;
  if (!(AULA_RETURN_AYUDAS as readonly unknown[]).includes(parsed.h)) return null;
  if (!(AULA_RETURN_TENDENCIAS as readonly unknown[]).includes(parsed.t)) return null;
  if (!Number.isInteger(parsed.m) || (parsed.m as number) < 0 || (parsed.m as number) > MAX_MASK) return null;
  if (parsed.e !== undefined && !(AULA_ENTORNOS as readonly unknown[]).includes(parsed.e)) return null;

  return {
    id: sha256Hex(`VALERIA-AULA1|${payloadB64}`).slice(0, 16),
    version: 1,
    cutoff: parsed.f,
    period: parsed.p as AulaReturnPeriod,
    sesiones: parsed.s as number,
    actividades: parsed.a as number,
    logrado,
    conAyuda,
    noLogrado,
    ayuda: parsed.h as AulaReturnAyuda,
    tendencia: parsed.t as AulaReturnTendencia,
    apoyosMask: parsed.m as number,
    ...(parsed.e ? { entorno: parsed.e as AulaEntorno } : {}),
  };
}

/** Tupla compacta de 10 enteros para incrustar en `VALERIA-INFORME1` sin superar el QR. */
export function packAulaForInforme(rec: Omit<AulaReturnPayload, 'version'>): number[] {
  const cutoff = isValidYmd(rec.cutoff) ? rec.cutoff : new Date().toISOString().slice(0, 10);
  const pIdx = Math.max(0, AULA_RETURN_PERIODS.indexOf(rec.period));
  const hIdx = Math.max(0, AULA_RETURN_AYUDAS.indexOf(rec.ayuda));
  const tIdx = Math.max(0, AULA_RETURN_TENDENCIAS.indexOf(rec.tendencia));
  const eIdx = rec.entorno ? AULA_ENTORNOS.indexOf(rec.entorno) : -1;
  return [
    dateToDaysUtc(cutoff),
    pIdx,
    clampInt(rec.sesiones, 0, 999),
    clampInt(rec.logrado, 0, 9999),
    clampInt(rec.conAyuda, 0, 9999),
    clampInt(rec.noLogrado, 0, 9999),
    hIdx,
    tIdx,
    clampInt(rec.apoyosMask, 0, MAX_MASK),
    eIdx,
  ];
}

export function unpackAulaFromInforme(raw: unknown): Omit<AulaReturnPayload, 'version'> | null {
  if (!Array.isArray(raw) || raw.length !== 10) return null;
  if (raw.some((x) => !Number.isInteger(x))) return null;
  const [days, pIdx, ses, log, conA, noL, hIdx, tIdx, mask, eIdx] = raw as number[];
  if (days < 0 || days > 100_000) return null;
  if (pIdx < 0 || pIdx >= AULA_RETURN_PERIODS.length) return null;
  if (ses < 0 || ses > 999 || log < 0 || log > 9999 || conA < 0 || conA > 9999 || noL < 0 || noL > 9999) return null;
  if (hIdx < 0 || hIdx >= AULA_RETURN_AYUDAS.length) return null;
  if (tIdx < 0 || tIdx >= AULA_RETURN_TENDENCIAS.length) return null;
  if (mask < 0 || mask > MAX_MASK) return null;
  if (eIdx < -1 || eIdx >= AULA_ENTORNOS.length) return null;

  return {
    cutoff: daysToDateUtc(days),
    period: AULA_RETURN_PERIODS[pIdx],
    sesiones: ses,
    actividades: log + conA + noL,
    logrado: log,
    conAyuda: conA,
    noLogrado: noL,
    ayuda: AULA_RETURN_AYUDAS[hIdx],
    tendencia: AULA_RETURN_TENDENCIAS[tIdx],
    apoyosMask: mask,
    ...(eIdx >= 0 ? { entorno: AULA_ENTORNOS[eIdx] } : {}),
  };
}
