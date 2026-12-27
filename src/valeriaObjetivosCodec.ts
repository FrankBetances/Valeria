// ============================================================================
// Valeria+ · Código de los objetivos compartidos (VALERIA-OBJETIVO1)
//
// Dos sobres con el mismo prefijo:
//   · `plan`   → del centro o del aula a casa (o del centro al aula): qué
//                objetivo, en qué escalón y con qué ejercicios.
//   · `vuelta` → de casa al aula o al centro: cuántos días se jugó y cómo fue.
//
// Cero datos personales: solo posiciones del catálogo, números e ids de
// ejercicios que ya existen en la app. Lo que el adulto escribe con sus palabras
// NO viaja. Lleva suma de comprobación; no va cifrado ni firmado.
// ============================================================================
import { sha256 } from '@noble/hashes/sha2.js';
import { b64UrlToBytes, bytesToB64Url, bytesToUtf8, utf8ToBytes } from './valeriaCrypto';
import { OBJETIVOS } from './ValeriaObjetivos/objetivosCatalogo';
import type { Escalon, ObjetivoSpec, VueltaCasa } from './ValeriaObjetivos/objetivosTipos';

export const OBJETIVO_PREFIX = 'VALERIA-OBJETIVO1:';
export const MAX_OBJETIVOS = 2;
export const MAX_EJERCICIOS_CODIGO = 4;

export interface ItemPlan {
  objetivoId: string;
  escalon: Escalon;
  logros: number;
  intentos: number;
  ejercicios?: string[];
}
export interface ItemVuelta extends VueltaCasa { objetivoId: string; escalon: Escalon }

export type CodigoObjetivo =
  | { tipo: 'plan'; de: 'centro' | 'aula'; fecha: string; saludo: boolean; items: ItemPlan[] }
  | { tipo: 'vuelta'; fecha: string; items: ItemVuelta[] };

const B64URL_RE = /^[A-Za-z0-9_-]+$/;
const DIA = 86_400_000;
const aDias = (ymd: string): number => Math.round(Date.parse(`${ymd}T00:00:00Z`) / DIA);
const deDias = (d: number): string => new Date(d * DIA).toISOString().slice(0, 10);
const entero = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const tope = (v: number, hi: number): number => Math.max(0, Math.min(hi, Math.round(v) || 0));
const suma = (b64: string): string => bytesToB64Url(sha256(utf8ToBytes(`VALERIA-OBJETIVO1|${b64}`)).slice(0, 8));

/** Los ejercicios de un código solo valen si son de ese objetivo. */
export const ejerciciosValidos = (spec: ObjetivoSpec, ids: readonly unknown[]): string[] => {
  const todos: readonly string[] = [...spec.app, ...spec.retos, ...spec.aula, ...spec.casa];
  return [...new Set(ids.filter((x): x is string => typeof x === 'string' && todos.includes(x)))].slice(0, MAX_EJERCICIOS_CODIGO);
};

const cerrar = (wire: object): string => {
  const b64 = bytesToB64Url(utf8ToBytes(JSON.stringify(wire)));
  return `${OBJETIVO_PREFIX}${b64}.${suma(b64)}`;
};

export function codificarPlan(d: { de: 'centro' | 'aula'; items: readonly ItemPlan[]; saludo?: boolean; ahora?: Date }): string | null {
  const o: unknown[] = [];
  for (const it of d.items.slice(0, MAX_OBJETIVOS)) {
    const i = OBJETIVOS.findIndex((x) => x.id === it.objetivoId);
    if (i < 0) continue;
    o.push([i, it.escalon, it.logros, it.intentos, ...ejerciciosValidos(OBJETIVOS[i], it.ejercicios ?? [])]);
  }
  if (!o.length) return null;
  const f = aDias((d.ahora ?? new Date()).toISOString().slice(0, 10));
  return cerrar({ v: 1, k: 'p', f, q: d.de === 'centro' ? 'c' : 'a', ...(d.saludo ? { g: 1 } : {}), o });
}

export function codificarVuelta(d: { items: readonly Omit<ItemVuelta, 'fecha'>[]; ahora?: Date }): string | null {
  const o: unknown[] = [];
  for (const it of d.items.slice(0, MAX_OBJETIVOS)) {
    const i = OBJETIVOS.findIndex((x) => x.id === it.objetivoId);
    if (i < 0) continue;
    o.push([i, it.escalon, tope(it.dias, 366), tope(it.solo, 999), tope(it.ayuda, 999), tope(it.todavia, 999), it.noEncaja ? 1 : 0]);
  }
  if (!o.length) return null;
  return cerrar({ v: 1, k: 'r', f: aDias((d.ahora ?? new Date()).toISOString().slice(0, 10)), o });
}

const limpiar = (raw: string): string => {
  let t = raw.trim();
  const i = t.indexOf('valeria://nota');
  const m = i >= 0 ? /[?&]c=([^&\s]+)/i.exec(t.slice(i)) : null;
  if (m) { try { t = decodeURIComponent(m[1]); } catch (e) { /* se usa tal cual */ } }
  // En un mensaje entero de la familia, el código es la única parte que empieza por el prefijo.
  const j = t.indexOf(OBJETIVO_PREFIX);
  return j >= 0 ? t.slice(j).split(/\s/)[0] : t.replace(/\s+/g, '');
};

/** `null` si no es un código de objetivos, si llegó alterado o si trae algo que no se espera. */
export function leerCodigoObjetivo(raw: string): CodigoObjetivo | null {
  const t = limpiar(raw);
  if (!t.startsWith(OBJETIVO_PREFIX) || t.length > 2000) return null;
  const partes = t.slice(OBJETIVO_PREFIX.length).split('.');
  if (partes.length !== 2 || !partes.every((p) => B64URL_RE.test(p)) || suma(partes[0]) !== partes[1]) return null;
  let w: Record<string, unknown>;
  try { w = JSON.parse(bytesToUtf8(b64UrlToBytes(partes[0]))); } catch (e) { return null; }
  if (!w || typeof w !== 'object' || Array.isArray(w) || w.v !== 1 || !entero(w.f, 0, 100_000)) return null;
  if (!Array.isArray(w.o) || !w.o.length || w.o.length > MAX_OBJETIVOS) return null;
  const permitidas = w.k === 'p' ? ['v', 'k', 'f', 'q', 'g', 'o'] : ['v', 'k', 'f', 'o'];
  if (Object.keys(w).some((x) => !permitidas.includes(x))) return null;
  const fecha = deDias(w.f);

  if (w.k === 'p') {
    if (w.q !== 'c' && w.q !== 'a') return null;
    const items: ItemPlan[] = [];
    for (const x of w.o) {
      if (!Array.isArray(x) || x.length < 4 || x.length > 4 + MAX_EJERCICIOS_CODIGO) return null;
      const [i, esc, lo, int, ...ej] = x as unknown[];
      if (!entero(i, 0, 9999) || !entero(esc, 1, 3) || !entero(int, 2, 10) || !entero(lo, 1, int)) return null;
      const spec = OBJETIVOS[i];
      if (!spec) continue; // objetivo de una versión más nueva de la app
      const ejercicios = ejerciciosValidos(spec, ej);
      items.push({ objetivoId: spec.id, escalon: esc as Escalon, logros: lo, intentos: int, ...(ejercicios.length ? { ejercicios } : {}) });
    }
    return items.length ? { tipo: 'plan', de: w.q === 'c' ? 'centro' : 'aula', fecha, saludo: w.g === 1, items } : null;
  }
  if (w.k === 'r') {
    const items: ItemVuelta[] = [];
    for (const x of w.o) {
      if (!Array.isArray(x) || x.length !== 7) return null;
      const [i, esc, dias, solo, ayuda, todavia, no] = x as unknown[];
      if (!entero(i, 0, 9999) || !entero(esc, 1, 3) || !entero(dias, 0, 366) || !entero(solo, 0, 999)
        || !entero(ayuda, 0, 999) || !entero(todavia, 0, 999) || !entero(no, 0, 1)) return null;
      const spec = OBJETIVOS[i];
      if (!spec) continue;
      items.push({ objetivoId: spec.id, escalon: esc as Escalon, dias, solo, ayuda, todavia, fecha, ...(no ? { noEncaja: true } : {}) });
    }
    return items.length ? { tipo: 'vuelta', fecha, items } : null;
  }
  return null;
}
