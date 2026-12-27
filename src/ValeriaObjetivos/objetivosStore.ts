// Valeria+ · Objetivos compartidos · Almacén cifrado.
//
// Tres sitios con la misma ficha: el alumno del aula, el perfil activo en casa y
// el niño de la cartera. Solo ids, números y, si el adulto quiere, la conducta
// escrita con sus palabras, que nunca sale del aparato.
import { STORAGE_KEYS } from '../valeriaTheme';
import { readEncryptedJSON, writeEncryptedJSON } from '../valeriaCrypto';
import { withLock } from '../valeriaFollowUp';
import { followKeyPrefixForPid, readActivePatient } from '../valeriaPatients';
import { appendRegistro, readRegistros } from '../ValeriaAula/aulaStore';
import type { Registro, Resultado } from '../ValeriaAula/aulaTypes';
import type { AgeBand } from '../steam/types';
import { MAX_OBJETIVOS, type CodigoObjetivo, type ItemPlan, type ItemVuelta } from '../valeriaObjetivosCodec';
import { PREFIJO_REGISTRO, asignar, objetivoPorId, type ObjetivoActivo } from './index';

export type Duenyo = { ambito: 'aula' | 'centro'; id: string } | { ambito: 'casa'; id?: undefined };

export interface FichaObjetivos {
  activos: ObjetivoActivo[];
  /** Lo apuntado en casa o en la consulta. En el aula va a los registros del aula. */
  registros: Registro[];
  /** Orientación para ordenar lo que se ofrece; la elige el adulto. */
  edad?: AgeBand;
  /** Con las piezas de los sets a mano se ofrecen también sus retos. */
  piezas?: boolean;
  /** Objetivos que el adulto dio por conseguidos. */
  logrados: string[];
}

const MAX_REGISTROS_CASA = 400;
const vacia = (): FichaObjetivos => ({ activos: [], registros: [], logrados: [] });
const sana = (v: unknown): FichaObjetivos => {
  const f = (v && typeof v === 'object' ? v : {}) as Partial<FichaObjetivos>;
  return {
    ...f,
    activos: Array.isArray(f.activos) ? f.activos.filter((a) => a && objetivoPorId(a.objetivoId)) : [],
    registros: Array.isArray(f.registros) ? f.registros : [],
    logrados: Array.isArray(f.logrados) ? f.logrados : [],
  };
};

async function claveCasa(): Promise<string | null> {
  const p = await readActivePatient();
  return p?.pid && p.kind !== 'alumno' ? `${STORAGE_KEYS.objetivosCasa}_${followKeyPrefixForPid(p.pid)}` : null;
}

type Mapa = Record<string, FichaObjetivos>;
const leerMapa = async (clave: string): Promise<Mapa> => {
  const v = await readEncryptedJSON<Mapa>(clave).catch(() => null);
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
};
const claveDe = (d: Duenyo): string => (d.ambito === 'aula' ? STORAGE_KEYS.objetivosAula : STORAGE_KEYS.objetivosCartera);

/** Todas las fichas del aula, para el paso rápido de un alumno a otro. */
export async function leerObjetivosAula(): Promise<Record<string, FichaObjetivos>> {
  const m = await leerMapa(STORAGE_KEYS.objetivosAula);
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, sana(v)]));
}

export async function leerFicha(d: Duenyo): Promise<FichaObjetivos> {
  if (d.ambito === 'casa') {
    const clave = await claveCasa();
    return clave ? sana(await readEncryptedJSON(clave).catch(() => null)) : vacia();
  }
  return sana((await leerMapa(claveDe(d)))[d.id]);
}

/** Lee, cambia y guarda en la misma cola: dos toques seguidos no se pisan. */
export async function cambiarFicha(d: Duenyo, fn: (f: FichaObjetivos) => FichaObjetivos): Promise<FichaObjetivos | null> {
  if (d.ambito === 'casa') {
    const clave = await claveCasa();
    if (!clave) return null;
    return withLock(clave, async () => {
      const nueva = fn(sana(await readEncryptedJSON(clave).catch(() => null)));
      return (await writeEncryptedJSON(clave, nueva)) ? nueva : null;
    });
  }
  const clave = claveDe(d);
  return withLock(clave, async () => {
    const mapa = await leerMapa(clave);
    const nueva = fn(sana(mapa[d.id]));
    return (await writeEncryptedJSON(clave, { ...mapa, [d.id]: nueva })) ? nueva : null;
  });
}

// ── Objetivos ───────────────────────────────────────────────────────────────
export type Puesto = 'ok' | 'lleno' | 'error';

/** Pone o cambia un objetivo. Con dos en marcha no entra un tercero: decide el adulto cuál sale. */
export async function ponerObjetivo(d: Duenyo, objetivoId: string, cambios: Partial<ObjetivoActivo> = {}): Promise<Puesto> {
  let lleno = false;
  const r = await cambiarFicha(d, (f) => {
    const i = f.activos.findIndex((a) => a.objetivoId === objetivoId);
    if (i < 0 && f.activos.length >= MAX_OBJETIVOS) { lleno = true; return f; }
    const base = i >= 0 ? f.activos[i] : asignar(objetivoId);
    const nuevo: ObjetivoActivo = { ...base, ...cambios, objetivoId };
    // Al cambiar de escalón la cuenta empieza de nuevo.
    if (i >= 0 && cambios.escalon && cambios.escalon !== base.escalon) nuevo.desde = new Date().toISOString();
    const activos = [...f.activos];
    if (i >= 0) activos[i] = nuevo; else activos.push(nuevo);
    return { ...f, activos };
  });
  return lleno ? 'lleno' : r ? 'ok' : 'error';
}

export const quitarObjetivo = (d: Duenyo, objetivoId: string, conseguido = false): Promise<FichaObjetivos | null> =>
  cambiarFicha(d, (f) => ({
    ...f,
    activos: f.activos.filter((a) => a.objetivoId !== objetivoId),
    logrados: conseguido && !f.logrados.includes(objetivoId) ? [...f.logrados, objetivoId] : f.logrados,
  }));

// ── Apuntar ─────────────────────────────────────────────────────────────────
export const registrosDe = async (d: Duenyo, ficha: FichaObjetivos): Promise<Registro[]> =>
  (d.ambito === 'aula' ? (await readRegistros()).filter((r) => r.pid === d.id) : ficha.registros);

export const pidDe = (d: Duenyo): string => (d.ambito === 'casa' ? 'casa' : d.id);

export async function apuntar(d: Duenyo, objetivoId: string, resultado: Resultado): Promise<Registro | null> {
  const r: Registro = { pid: pidDe(d), actividadId: PREFIJO_REGISTRO + objetivoId, fecha: new Date().toISOString(), resultado };
  if (d.ambito === 'aula') return (await appendRegistro(r)) ? r : null;
  return (await cambiarFicha(d, (f) => ({ ...f, registros: [...f.registros, r].slice(-MAX_REGISTROS_CASA) }))) ? r : null;
}

/** Deshacer: retira justo el registro que se acaba de apuntar. */
export async function desapuntar(d: Duenyo, r: Registro): Promise<boolean> {
  // Solo uno, el último igual: dos apuntes del mismo instante no se van juntos.
  const sinEl = (rs: Registro[]): Registro[] => {
    const i = rs.findLastIndex((x) => x.pid === r.pid && x.actividadId === r.actividadId && x.fecha === r.fecha && x.resultado === r.resultado);
    return rs.filter((_x, j) => j !== i);
  };
  if (d.ambito === 'aula') {
    return withLock(STORAGE_KEYS.aulaRegistros, async () =>
      writeEncryptedJSON(STORAGE_KEYS.aulaRegistros, sinEl(await readRegistros())));
  }
  return !!(await cambiarFicha(d, (f) => ({ ...f, registros: sinEl(f.registros) })));
}

/** Lo jugado en casa en las últimas cuatro semanas, listo para contar en clase. */
export function vueltaDe(f: FichaObjetivos, ahora = new Date()): Omit<ItemVuelta, 'fecha'>[] {
  const desde = ahora.getTime() - 28 * 86_400_000;
  return f.activos.map((a) => {
    const rs = f.registros.filter((r) => r.actividadId === PREFIJO_REGISTRO + a.objetivoId && Date.parse(r.fecha) >= desde);
    const n = (x: Resultado) => rs.filter((r) => r.resultado === x).length;
    return {
      objetivoId: a.objetivoId, escalon: a.escalon, dias: new Set(rs.map((r) => new Date(r.fecha).toDateString())).size,
      solo: n('logrado'), ayuda: n('con_ayuda'), todavia: n('no_logrado'), ...(a.noEncaja ? { noEncaja: true } : {}),
    };
  });
}

// ── Códigos que llegan ──────────────────────────────────────────────────────
/** Pone los objetivos de un plan. Los que no caben (ya hay dos) se devuelven sin tocar nada. */
export async function recibirPlan(
  d: Duenyo, c: Extract<CodigoObjetivo, { tipo: 'plan' }>,
): Promise<{ puestos: ItemPlan[]; sinSitio: ItemPlan[]; ok: boolean }> {
  const puestos: ItemPlan[] = []; const sinSitio: ItemPlan[] = [];
  const r = await cambiarFicha(d, (f) => {
    const activos = [...f.activos];
    for (const it of c.items) {
      const i = activos.findIndex((a) => a.objetivoId === it.objetivoId);
      if (i < 0 && activos.length >= MAX_OBJETIVOS) { sinSitio.push(it); continue; }
      const previo = i >= 0 ? activos[i] : asignar(it.objetivoId);
      const nuevo: ObjetivoActivo = {
        ...previo, ...it, origen: c.de, saludo: c.saludo, noEncaja: false,
        desde: i >= 0 && previo.escalon === it.escalon ? previo.desde : new Date().toISOString(),
      };
      if (!it.ejercicios) delete nuevo.ejercicios;
      if (i >= 0) activos[i] = nuevo; else activos.push(nuevo);
      puestos.push(it);
    }
    return { ...f, activos };
  });
  return { puestos, sinSitio, ok: !!r };
}

/** Guarda cómo fue en casa junto al objetivo del alumno. `0` si ninguno coincide. */
export async function recibirVuelta(d: Duenyo, c: Extract<CodigoObjetivo, { tipo: 'vuelta' }>): Promise<number> {
  let n = 0;
  await cambiarFicha(d, (f) => ({
    ...f,
    activos: f.activos.map((a) => {
      const it = c.items.find((x) => x.objetivoId === a.objetivoId);
      if (!it) return a;
      n += 1;
      const { objetivoId: _o, escalon: _e, ...casa } = it;
      return { ...a, casa };
    }),
  }));
  return n;
}
