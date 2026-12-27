// ============================================================================
// Valeria+ · Modo aula · Almacén cifrado (P3)
//
// Todo en `@valeria_aula_*` con `writeEncryptedJSON`/`readEncryptedJSON`
// (XChaCha20-Poly1305). Solo hay alias y apoyos pedagógicos: ningún dato
// personal ni de salud. Las escrituras leer-modificar-escribir pasan por
// `withLock` (la misma cola por clave que `valeriaFollowUp.ts`).
// ============================================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../valeriaTheme';
import {
  readEncryptedJSON, writeEncryptedJSON, randomHex, randomBytes, pbkdf2Sha256Async, createPinMemo,
  bytesToHex, bytesToB64Url, b64UrlToBytes,
} from '../valeriaCrypto';
import { withLock } from '../valeriaFollowUp';
import { pidHashForLink, readAulaSessionHistory } from '../valeriaPatients';
import { PortableSupports, sanitizePortableSupports } from '../valeriaApoyosCodec';
import type { Alumno, Registro, Rutina } from './aulaTypes';

export { withLock };

/** Tope de registros guardados: al pasarlo se descartan los más antiguos. */
export const MAX_REGISTROS = 2000;

async function readList<T>(key: string): Promise<T[]> {
  try {
    const v = await readEncryptedJSON<T[]>(key);
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}

/** Identificador de alumno o rutina: 128 bits del CSPRNG. */
export const newPid = (): string => randomHex(16);

// ── Alumnos ─────────────────────────────────────────────────────────────────
export const readAlumnos = (): Promise<Alumno[]> => readList<Alumno>(STORAGE_KEYS.aulaAlumnos);

export interface NuevoAlumno {
  alias: string;
  avatar: Alumno['avatar'];
  lingua: Alumno['lingua'];
  apoyos?: Alumno['apoyos'];
  etiquetaGrupo?: string;
}

/** Alta de un alumno nuevo: `pid` aleatorio y fecha de creación. */
export function crearAlumno(d: NuevoAlumno): Promise<Alumno> {
  return withLock(STORAGE_KEYS.aulaAlumnos, async () => {
    const lista = await readAlumnos();
    const grupo = typeof d.etiquetaGrupo === 'string' ? d.etiquetaGrupo.trim().slice(0, 24) : '';
    const alumno: Alumno = {
      pid: newPid(),
      alias: d.alias.trim(),
      avatar: d.avatar,
      lingua: d.lingua,
      apoyos: d.apoyos ? [...d.apoyos] : [],
      ...(grupo ? { etiquetaGrupo: grupo } : {}),
      creado: new Date().toISOString(),
    };
    lista.push(alumno);
    await writeEncryptedJSON(STORAGE_KEYS.aulaAlumnos, lista);
    return alumno;
  });
}

/** Edición: sustituye al alumno con el mismo `pid`. `false` si no existe o no se pudo guardar. */
export function guardarAlumno(alumno: Alumno): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaAlumnos, async () => {
    const lista = await readAlumnos();
    const i = lista.findIndex((a) => a.pid === alumno.pid);
    if (i < 0) return false;
    lista[i] = alumno;
    return writeEncryptedJSON(STORAGE_KEYS.aulaAlumnos, lista);
  });
}

/** Aplica apoyos portables al alumno indicado sin alterar alias, lengua ni registros previos. */
export function aplicarApoyosAlumno(
  pid: string,
  supports: PortableSupports,
): Promise<Alumno | null> {
  const clean = sanitizePortableSupports(supports) ?? { apoyos: [] };
  return withLock(STORAGE_KEYS.aulaAlumnos, async () => {
    const lista = await readAlumnos();
    const idx = lista.findIndex((a) => a.pid === pid);
    if (idx < 0) return null;
    const prev = lista[idx];
    const next: Alumno = {
      pid: prev.pid,
      alias: prev.alias,
      avatar: prev.avatar,
      lingua: prev.lingua,
      apoyos: [...clean.apoyos],
      ...(clean.andamiajePrioritario?.length ? { andamiaje: [...clean.andamiajePrioritario] } : {}),
      ...(clean.calmaId ? { calmaId: clean.calmaId } : {}),
      ...(clean.cedulasIds?.length ? { cedulasIds: [...clean.cedulasIds] } : {}),
      ...(prev.etiquetaGrupo ? { etiquetaGrupo: prev.etiquetaGrupo } : {}),
      creado: prev.creado,
    };
    lista[idx] = next;
    const ok = await writeEncryptedJSON(STORAGE_KEYS.aulaAlumnos, lista);
    return ok ? next : null;
  });
}

/**
 * Elimina al alumno y TODO lo suyo: registros, XP e insignias y las entradas
 * de historial con su `pid`. Lo sacan también de las sesiones y rutinas.
 */
export async function eliminarAlumno(pid: string): Promise<boolean> {
  const ok = await withLock(STORAGE_KEYS.aulaAlumnos, async () => {
    const lista = (await readAlumnos()).filter((a) => a.pid !== pid);
    return writeEncryptedJSON(STORAGE_KEYS.aulaAlumnos, lista);
  });
  await withLock(STORAGE_KEYS.aulaRegistros, async () => {
    const regs = (await readRegistros()).filter((r) => r.pid !== pid);
    await writeEncryptedJSON(STORAGE_KEYS.aulaRegistros, regs);
  });
  await withLock(STORAGE_KEYS.aulaRutinas, async () => {
    const rutinas = (await readRutinas()).map((r) => ({ ...r, alumnos: r.alumnos.filter((x) => x !== pid) }));
    await writeEncryptedJSON(STORAGE_KEYS.aulaRutinas, rutinas);
  });
  await withLock(STORAGE_KEYS.objetivosAula, async () => {
    const mapa = await readEncryptedJSON<Record<string, unknown>>(STORAGE_KEYS.objetivosAula).catch(() => null);
    if (!mapa || !(pid in mapa)) return;
    const { [pid]: _fuera, ...resto } = mapa;
    await writeEncryptedJSON(STORAGE_KEYS.objetivosAula, resto);
  });
  try { await AsyncStorage.removeItem(`${STORAGE_KEYS.aulaJuego}_${pidHashForLink(pid)}`); } catch (e) { /* noop */ }
  await withLock(STORAGE_KEYS.aulaHistorial, async () => {
    const hist = await readAulaSessionHistory<{ pid?: string }>();
    const resto = hist.filter((h) => !(h && h.pid === pid));
    if (resto.length !== hist.length) await writeEncryptedJSON(STORAGE_KEYS.aulaHistorial, resto);
  });
  return ok;
}

// ── Perfil de grupo (pizarra) ───────────────────────────────────────────────
/**
 * En la pizarra juega el grupo, no un alumno: el XP y el historial de esa
 * actividad van a un único perfil de grupo por aula (`pid` aleatorio, alias =
 * nombre del aula, `kind: 'alumno'` en el perfil activo y `grupo: true`). Vive
 * aparte de `aulaAlumnos`, así que nunca sale en la rejilla ni en el plan.
 */
export async function readAulaGrupo(lingua: Alumno['lingua'] = 'es'): Promise<Alumno> {
  const nombre = (await readAulaNombre()) || 'Aula';
  const guardado = await withLock(STORAGE_KEYS.aulaGrupo, async () => {
    const v = await readEncryptedJSON<{ pid?: string; creado?: string }>(STORAGE_KEYS.aulaGrupo);
    if (v && typeof v.pid === 'string' && /^[0-9a-f]{32}$/.test(v.pid)) return { pid: v.pid, creado: v.creado || new Date().toISOString() };
    const nuevo = { pid: newPid(), creado: new Date().toISOString() };
    await writeEncryptedJSON(STORAGE_KEYS.aulaGrupo, nuevo);
    return nuevo;
  });
  return {
    pid: guardado.pid, alias: nombre, avatar: { icon: 'star', color: '#ffd23f' }, lingua, apoyos: [],
    creado: guardado.creado, grupo: true,
  };
}

// ── Rutinas y sesiones guardadas ────────────────────────────────────────────
export const readRutinas = (): Promise<Rutina[]> => readList<Rutina>(STORAGE_KEYS.aulaRutinas);

/** Alta o edición por `id`. */
export function guardarRutina(r: Rutina): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaRutinas, async () => {
    const lista = await readRutinas();
    const i = lista.findIndex((x) => x.id === r.id);
    if (i >= 0) lista[i] = r; else lista.push(r);
    return writeEncryptedJSON(STORAGE_KEYS.aulaRutinas, lista);
  });
}

export function eliminarRutina(id: string): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaRutinas, async () => {
    const lista = (await readRutinas()).filter((x) => x.id !== id);
    return writeEncryptedJSON(STORAGE_KEYS.aulaRutinas, lista);
  });
}

/** Rutina del día de la semana (0 domingo … 6 sábado), si existe. */
export async function rutinaDelDia(dia: number): Promise<Rutina | undefined> {
  return (await readRutinas()).find((r) => r.dia === dia);
}

// ── Registros ───────────────────────────────────────────────────────────────
export const readRegistros = (): Promise<Registro[]> => readList<Registro>(STORAGE_KEYS.aulaRegistros);

/** Añade un registro; pasados `MAX_REGISTROS` se descartan los más antiguos. */
export function appendRegistro(r: Registro): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaRegistros, async () => {
    const lista = await readRegistros();
    lista.push(r);
    const recorte = lista.length > MAX_REGISTROS ? lista.slice(lista.length - MAX_REGISTROS) : lista;
    return writeEncryptedJSON(STORAGE_KEYS.aulaRegistros, recorte);
  });
}

// ── PIN de docente ──────────────────────────────────────────────────────────
// PBKDF2-SHA256 con sal de 16 B y 100 000 iteraciones, como el PIN profesional.
export const AULA_PIN_ITERS = 100_000;
export const AULA_PIN_MAX_FALLOS = 5;
export const AULA_PIN_BLOQUEO_MS = 5 * 60 * 1000;

interface PinRecord { salt: string; iter: number; hash: string; fallos: number; bloqueadoHasta: number }

const readPin = async (): Promise<PinRecord | null> => {
  try { return await readEncryptedJSON<PinRecord>(STORAGE_KEYS.aulaPin); } catch (e) { return null; }
};

export const hasAulaPin = async (): Promise<boolean> => Boolean(await readPin());

const PIN_RE = /^\d{4,6}$/;
// PIN de aula ya comprobado en esta apertura (solo en memoria; ver createPinMemo).
const aulaPinMemo = createPinMemo();
export const isValidAulaPin = (pin: string): boolean => PIN_RE.test(pin);

/** Crea o cambia el PIN (4 a 6 cifras). */
export function setAulaPin(pin: string): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaPin, async () => {
    if (!isValidAulaPin(pin)) return false;
    const salt = randomBytes(16);
    const rec: PinRecord = {
      salt: bytesToB64Url(salt), iter: AULA_PIN_ITERS,
      hash: bytesToHex(await pbkdf2Sha256Async(pin, salt, AULA_PIN_ITERS, 32)),
      fallos: 0, bloqueadoHasta: 0,
    };
    const ok = await writeEncryptedJSON(STORAGE_KEYS.aulaPin, rec);
    aulaPinMemo.clear();
    if (ok) aulaPinMemo.remember(rec.hash, pin);
    return ok;
  });
}

export interface PinCheck { ok: boolean; bloqueadoHasta: number; fallosRestantes: number }

/** 5 fallos seguidos bloquean 5 minutos. Con el PIN correcto se limpia el contador. */
export function verifyAulaPin(pin: string): Promise<PinCheck> {
  return withLock(STORAGE_KEYS.aulaPin, async () => {
    const rec = await readPin();
    if (!rec) return { ok: false, bloqueadoHasta: 0, fallosRestantes: AULA_PIN_MAX_FALLOS };
    const ahora = Date.now();
    if (ahora < rec.bloqueadoHasta) return { ok: false, bloqueadoHasta: rec.bloqueadoHasta, fallosRestantes: 0 };
    const acierto = aulaPinMemo.matches(rec.hash, pin)
      || bytesToHex(await pbkdf2Sha256Async(pin, b64UrlToBytes(rec.salt), rec.iter, 32)) === rec.hash;
    if (acierto) {
      aulaPinMemo.remember(rec.hash, pin);
      if (rec.fallos || rec.bloqueadoHasta) await writeEncryptedJSON(STORAGE_KEYS.aulaPin, { ...rec, fallos: 0, bloqueadoHasta: 0 });
      return { ok: true, bloqueadoHasta: 0, fallosRestantes: AULA_PIN_MAX_FALLOS };
    }
    const fallos = rec.fallos + 1;
    const bloqueadoHasta = fallos >= AULA_PIN_MAX_FALLOS ? ahora + AULA_PIN_BLOQUEO_MS : 0;
    await writeEncryptedJSON(STORAGE_KEYS.aulaPin, { ...rec, fallos: bloqueadoHasta ? 0 : fallos, bloqueadoHasta });
    return { ok: false, bloqueadoHasta, fallosRestantes: Math.max(0, AULA_PIN_MAX_FALLOS - fallos) };
  });
}

/** Segundos de bloqueo que quedan (0 si no hay). Sirve para pintar la espera sin gastar un intento. */
export async function aulaPinBloqueo(): Promise<number> {
  const rec = await readPin();
  return rec && rec.bloqueadoHasta > Date.now() ? rec.bloqueadoHasta : 0;
}

// ── Nombre del aula ─────────────────────────────────────────────────────────
export const MAX_NOMBRE_AULA = 40;

export async function readAulaNombre(): Promise<string> {
  try {
    const v = await readEncryptedJSON<{ nombre?: string }>(STORAGE_KEYS.aulaNombre);
    return v && typeof v.nombre === 'string' ? v.nombre : '';
  } catch (e) { return ''; }
}

export function writeAulaNombre(nombre: string): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaNombre, () =>
    writeEncryptedJSON(STORAGE_KEYS.aulaNombre, { nombre: nombre.trim().slice(0, MAX_NOMBRE_AULA) }));
}
