// ============================================================================
// Valeria+ · Pacientes, identidad estable (pid) y migración cifrada (P3.1-P3.2)
//
// · Cada paciente tiene un identificador aleatorio `pid` de 128 bits (32 hex)
//   creado una sola vez y guardado dentro de su ficha cifrada (v2: AEAD).
// · Las claves de seguimiento y de RA salen del `pid` (`valeria-follow:<pid>`
//   y `valeria-ar:<pid>`), NUNCA de datos de la ficha ni de `'anon'`.
// · Al leer una ficha antigua sin `pid` (o en JSON en claro / v1:), se le
//   asigna un `pid`, se cifra la ficha en `v2:` y se migran una sola vez sus
//   datos de seguimiento y consentimiento de RA desde la semilla anterior.
// ============================================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocale, setLocale, isLocale, type Locale } from './valeriaLocale';
import { STORAGE_KEYS } from './valeriaTheme';
import {
  readEncryptedJSON,
  writeEncryptedJSON,
  decryptJSON,
  deleteSecureItem,
  randomHex,
  sha256Hex,
  hkdfSha256,
  utf8ToBytes,
  bytesToB64Url,
} from './valeriaCrypto';

export interface PatientRecord {
  pid?: string;
  nombre?: string;
  fecha?: string;
  genero?: string;
  tutor?: string;
  vinculo?: string;
  email?: string;
  tel?: string;
  patologia?: string;
  medico?: string;
  logopeda?: string;
  lingua?: string;
  /** Lengua de escolarización / aula (opcional, distinto de lingua en casa). No modifica locución. */
  lenguaAula?: Locale;
  seseo?: boolean;
  /** Modo aula: perfil temporal de un alumno durante su turno (P4.3). Las familias nunca lo llevan. */
  kind?: 'alumno';
  [k: string]: any;
}

const FOLLOW_KEY_BASES = [
  STORAGE_KEYS.pautaFrecuencia,
  STORAGE_KEYS.estimulacion,
  STORAGE_KEYS.notasSeguimiento,
  STORAGE_KEYS.compartirConsentimiento,
  STORAGE_KEYS.paseSeguimiento,
  STORAGE_KEYS.apoyosPerfil,
  STORAGE_KEYS.aulaRetorno,
  STORAGE_KEYS.objetivosCasa,
] as const;

export function followKeyPrefixForPid(pid: string): string {
  return sha256Hex(`valeria-follow:${pid}`).slice(0, 16);
}

export function arKeyForPid(pid: string): string {
  return sha256Hex(`valeria-ar:${pid}`).slice(0, 16);
}

/**
 * Hash opaco de 16 bytes derivado del `pid` con HKDF-SHA256 para vínculos QR
 * y códigos `VALERIA-NOTA2:` / `VALERIA-LEIDO2:` (P3.5).
 */
export function pidHashForLink(pid: string): string {
  const bytes = hkdfSha256(utf8ToBytes(pid), undefined, 'valeria-link-pid-v1', 16);
  return bytesToB64Url(bytes);
}

// La ficha no pide número de historia clínica desde el 29/11/2026 y la app no lo
// guarda en ningún sitio. Los perfiles antiguos que aún lo traigan lo pierden al
// leerse: solo sirve de semilla para mover sus claves antiguas y no se muestra,
// no se exporta ni se vuelve a escribir.
const LEGACY_RECORD_FIELD = 'nhc';

/** Quita del registro cualquier campo retirado (hoy, el número de historia clínica). */
export function stripRetiredPatientFields<T extends object>(ficha: T): { record: T; legacySeed: string; stripped: boolean } {
  const raw = ficha as T & Record<string, unknown>;
  if (!(LEGACY_RECORD_FIELD in raw)) return { record: ficha, legacySeed: '', stripped: false };
  const { [LEGACY_RECORD_FIELD]: legacy, ...rest } = raw;
  return {
    record: rest as unknown as T,
    legacySeed: typeof legacy === 'string' ? legacy.trim() : '',
    stripped: true,
  };
}

async function migrateLegacyPerPatientData(ficha: PatientRecord, newPid: string, legacyRecordSeed = ''): Promise<void> {
  const legacySeed = String(legacyRecordSeed || ficha.nombre || '').trim();
  if (!legacySeed) return;

  const legacyFollowPrefix = sha256Hex(`valeria-follow:${legacySeed}`).slice(0, 16);
  const nextFollowPrefix = followKeyPrefixForPid(newPid);

  for (const base of FOLLOW_KEY_BASES) {
    const oldKey = `${base}_${legacyFollowPrefix}`;
    const newKey = `${base}_${nextFollowPrefix}`;
    try {
      const existingNew = await AsyncStorage.getItem(newKey);
      const rawOld = await AsyncStorage.getItem(oldKey);
      if (rawOld && !existingNew) {
        let val: unknown = await decryptJSON(rawOld);
        if (val === null && !rawOld.startsWith('v1:') && !rawOld.startsWith('v2:')) {
          try { val = JSON.parse(rawOld); } catch (e) { val = null; }
        }
        if (val !== null) {
          const ok = await writeEncryptedJSON(newKey, val);
          if (ok) await AsyncStorage.removeItem(oldKey);
        }
      }
    } catch (e) { /* noop */ }
  }

  // RA: migra el consentimiento de cámara por paciente si existía con la semilla antigua.
  const legacyArKey = `${STORAGE_KEYS.arConsentimiento}_${sha256Hex(`valeria-ar:${legacySeed}`).slice(0, 16)}`;
  const nextArKey = `${STORAGE_KEYS.arConsentimiento}_${arKeyForPid(newPid)}`;
  try {
    const oldAr = await AsyncStorage.getItem(legacyArKey);
    const hasNewAr = await AsyncStorage.getItem(nextArKey);
    if (oldAr && !hasNewAr) {
      await AsyncStorage.setItem(nextArKey, oldAr);
      await AsyncStorage.removeItem(legacyArKey);
    }
  } catch (e) { /* noop */ }
}

async function ensurePidOnPatient(input: PatientRecord): Promise<{ record: PatientRecord; changed: boolean }> {
  const { record: ficha, legacySeed, stripped } = stripRetiredPatientFields(input);
  if (ficha.pid && typeof ficha.pid === 'string' && ficha.pid.length >= 16) {
    return { record: ficha, changed: stripped };
  }
  const pid = randomHex(16); // 128 bits aleatorios (CSPRNG)
  await migrateLegacyPerPatientData(ficha, pid, legacySeed);
  return { record: { ...ficha, pid }, changed: true };
}

// ── Modo aula: turno de un alumno (P4.3) ────────────────────────────────────
// Durante el turno el perfil activo es `{ kind: 'alumno' }` y el de la familia
// (si lo había) espera en `STORAGE_KEYS.aulaPerfilPrevio`. El indicador vive
// SOLO en memoria: si la app se cierra a mitad de turno, al volver a arrancar
// vale `false` y el perfil de alumno que siga activo es huérfano; se sustituye
// por el previo. Lo llaman `readActivePatient`, `activeStudentPid` y el
// arranque del aula (`recoverAulaSession`).
let studentTurnLive = false;

export function setStudentTurnLive(live: boolean): void { studentTurnLive = live; }
export function isStudentTurnLive(): boolean { return studentTurnLive; }

/** Contenedor cifrado del perfil previo. `prev: null` = no había perfil activo. */
export interface PreviousProfileBox {
  prev: PatientRecord | null;
  /** Variedad de la app antes del primer turno: el turno pone la del alumno y al salir se devuelve. */
  prevLocale?: Locale;
}

/** Devuelve la variedad que había antes del aula (si se guardó). */
export async function restoreAulaLocale(box: PreviousProfileBox | null): Promise<void> {
  if (box && isLocale(box.prevLocale) && box.prevLocale !== getLocale()) {
    try { await setLocale(box.prevLocale); } catch (e) { /* noop */ }
  }
}

/**
 * Si el perfil activo es de alumno y NO hay un turno vivo en este proceso, lo
 * sustituye por el previo guardado (o lo retira si no había previo). Devuelve
 * `true` si restauró algo. Para una familia (sin `kind`) no lee nada más.
 */
export async function restoreOrphanStudentProfile(): Promise<boolean> {
  if (studentTurnLive) return false;
  const active = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
  if (!active || typeof active !== 'object' || active.kind !== 'alumno') return false;
  const box = await readEncryptedJSON<PreviousProfileBox>(STORAGE_KEYS.aulaPerfilPrevio);
  await restoreAulaLocale(box);
  if (box && box.prev && typeof box.prev === 'object') {
    await writeEncryptedJSON(STORAGE_KEYS.registro, box.prev);
  } else {
    try { await AsyncStorage.removeItem(STORAGE_KEYS.registro); } catch (e) { /* noop */ }
  }
  try { await AsyncStorage.removeItem(STORAGE_KEYS.aulaPerfilPrevio); } catch (e) { /* noop */ }
  return true;
}

/**
 * `pid` del alumno cuyo turno está en curso, o `null` si el perfil activo es de
 * una familia (o no hay ninguno). Es lo que decide qué clave de juego se usa.
 */
export async function activeStudentPid(): Promise<string | null> {
  const active = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
  if (!active || typeof active !== 'object' || active.kind !== 'alumno') return null;
  if (!studentTurnLive) {
    await restoreOrphanStudentProfile();
    return null;
  }
  return typeof active.pid === 'string' && active.pid.length >= 16 ? active.pid : null;
}

/**
 * Lee el paciente activo (`STORAGE_KEYS.registro`). Migra JSON antiguo o `v1:`
 * a `v2:` y asigna `pid` si faltaba. Devuelve `null` si no hay paciente activo.
 */
export async function readActivePatient(): Promise<PatientRecord | null> {
  let rawObj = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
  if (!rawObj || typeof rawObj !== 'object') return null;
  if (rawObj.kind === 'alumno' && !studentTurnLive) {
    // Turno de aula interrumpido (la app se cerró): vuelve el perfil previo.
    await restoreOrphanStudentProfile();
    rawObj = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
    if (!rawObj || typeof rawObj !== 'object') return null;
  }
  const { record, changed } = await ensurePidOnPatient(rawObj);
  if (changed) {
    await writeEncryptedJSON(STORAGE_KEYS.registro, record);
    // Sincroniza el nuevo pid en la lista multi-paciente si ya figuraba allí.
    const list = await readEncryptedJSON<PatientRecord[]>(STORAGE_KEYS.pacientes);
    if (Array.isArray(list)) {
      let touched = false;
      const updated = list.map((p) => {
        if (!p.pid && p.nombre && p.nombre === record.nombre) {
          touched = true;
          return { ...p, pid: record.pid };
        }
        return p;
      });
      if (touched) await writeEncryptedJSON(STORAGE_KEYS.pacientes, updated);
    }
  }
  return record;
}

/** Guarda el paciente activo cifrado en `v2:`, asignando `pid` si es nuevo. */
export async function saveActivePatient(input: PatientRecord): Promise<{ ok: boolean; record: PatientRecord }> {
  const ficha = stripRetiredPatientFields(input).record;
  const record: PatientRecord = (ficha.pid && ficha.pid.length >= 16)
    ? ficha
    : { ...ficha, pid: randomHex(16) };
  const ok = await writeEncryptedJSON(STORAGE_KEYS.registro, record);
  return { ok, record };
}

/**
 * Lee la lista de pacientes (`STORAGE_KEYS.pacientes`) cifrada en `v2:`.
 * Migra una ficha única antigua y asigna `pid` a quien no lo tenga.
 */
export async function readPatientsList(): Promise<PatientRecord[]> {
  let list = await readEncryptedJSON<PatientRecord[]>(STORAGE_KEYS.pacientes);
  if (!Array.isArray(list)) list = [];

  let changed = false;
  if (list.length === 0) {
    const single = await readActivePatient();
    // El alumno del aula es un perfil temporal: nunca entra en la lista de familias.
    if (single && single.kind !== 'alumno' && single.nombre) {
      list = [single];
      changed = true;
    }
  }

  const normalized: PatientRecord[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const res = await ensurePidOnPatient(item);
    if (res.changed) changed = true;
    normalized.push(res.record);
  }

  if (changed && normalized.length > 0) {
    await writeEncryptedJSON(STORAGE_KEYS.pacientes, normalized);
  }
  return normalized;
}

export async function savePatientsList(list: PatientRecord[]): Promise<boolean> {
  return writeEncryptedJSON(STORAGE_KEYS.pacientes, list.map((p) => stripRetiredPatientFields(p).record));
}

const patientQueues = new Map<string, Promise<unknown>>();
function withPatientLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const prev = patientQueues.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const tail = next.catch(() => undefined);
  patientQueues.set(key, tail);
  void tail.finally(() => {
    if (patientQueues.get(key) === tail) patientQueues.delete(key);
  });
  return next;
}

/**
 * Inserta o actualiza una ficha familiar en `STORAGE_KEYS.pacientes` sin perder
 * perfiles previos cuando se registra un segundo niño desde FichaRegistro.
 */
export async function upsertFamilyPatient(record: PatientRecord): Promise<boolean> {
  if (!record || typeof record !== 'object' || record.kind === 'alumno') return false;
  return withPatientLock(STORAGE_KEYS.pacientes, async () => {
    const ensured = await ensurePidOnPatient(record);
    const list = await readPatientsList();
    const idx = list.findIndex((p) => p.pid && p.pid === ensured.record.pid);
    const next = idx >= 0
      ? list.map((p, i) => (i === idx ? ensured.record : p))
      : [...list, ensured.record];
    return savePatientsList(next);
  });
}

/**
 * Actualiza únicamente `lenguaAula` del perfil familiar activo (migración perezosa:
 * perfiles antiguos sin el campo quedan en `undefined`). No modifica el idioma de
 * locución (`setLocale`).
 */
export async function updateActivePatientSchoolLanguage(lenguaAula?: Locale): Promise<boolean> {
  const active = await readActivePatient();
  if (!active || active.kind === 'alumno') return false;
  const next: PatientRecord = { ...active };
  if (lenguaAula && isLocale(lenguaAula)) {
    next.lenguaAula = lenguaAula;
  } else {
    delete next.lenguaAula;
  }
  const saved = await saveActivePatient(next);
  if (!saved.ok) return false;
  return upsertFamilyPatient(saved.record);
}

/**
 * Elimina un perfil familiar y TODOS sus datos locales asociados en este aparato:
 * lista de pacientes, ficha activa si coincide, seguimiento (pauta, sesiones,
 * notas, consentimiento, pase, `apoyosPerfil`, `aulaRetorno`, vínculos y RA),
 * historial/Ling etiquetados con su `pid` y la clave `linkKey` en SecureStore.
 */
export async function deleteFamilyPatient(pid: string): Promise<boolean> {
  if (!pid || typeof pid !== 'string') return false;
  return withPatientLock(STORAGE_KEYS.pacientes, async () => {
    const list = await readPatientsList();
    const nextList = list.filter((p) => p.pid !== pid);
    const active = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
    const wasActive = active && typeof active === 'object' && active.pid === pid;

    const okList = nextList.length !== list.length ? await savePatientsList(nextList) : true;
    if (wasActive) {
      try { await AsyncStorage.removeItem(STORAGE_KEYS.registro); } catch (e) { /* noop */ }
    }

    const prevBox = await readEncryptedJSON<PreviousProfileBox>(STORAGE_KEYS.aulaPerfilPrevio);
    if (prevBox?.prev?.pid === pid) {
      await writeEncryptedJSON(STORAGE_KEYS.aulaPerfilPrevio, { ...prevBox, prev: null });
    }

    if (pid.length >= 16) {
      const prefix = followKeyPrefixForPid(pid);
      const keysToRemove = [
        ...FOLLOW_KEY_BASES.map((base) => `${base}_${prefix}`),
        `@valeria_patient_links_${prefix}`,
        `${STORAGE_KEYS.arConsentimiento}_${arKeyForPid(pid)}`,
      ];
      for (const storageKey of keysToRemove) {
        try { await AsyncStorage.removeItem(storageKey); } catch (e) { /* noop */ }
      }
      try { await deleteSecureItem(`valeria_link_key_${pidHashForLink(pid)}`); } catch (e) { /* noop */ }
    }

    const hist = await readSessionHistory<{ pid?: string }>();
    const keptHist = hist.filter((entry) => !(entry && entry.pid === pid));
    if (keptHist.length !== hist.length) {
      await writeEncryptedJSON(STORAGE_KEYS.historial, keptHist);
    }

    const ling = await readLingHistory<{ pid?: string }>();
    const keptLing = ling.filter((entry) => !(entry && entry.pid === pid));
    if (keptLing.length !== ling.length) {
      await writeEncryptedJSON(STORAGE_KEYS.ling, keptLing);
    }

    return okList;
  });
}

/**
 * Lee el historial de sesiones (`STORAGE_KEYS.historial`), migrando JSON en claro
 * o `v1:` a `v2:`.
 */
export async function readSessionHistory<T = any>(): Promise<T[]> {
  const data = await readEncryptedJSON<T[]>(STORAGE_KEYS.historial);
  return Array.isArray(data) ? data : [];
}

/** Historial del aula (sesiones de alumnos), separado del de las familias. */
export async function readAulaSessionHistory<T = any>(): Promise<T[]> {
  const data = await readEncryptedJSON<T[]>(STORAGE_KEYS.aulaHistorial);
  return Array.isArray(data) ? data : [];
}

export async function appendSessionHistory<T = any>(entry: T): Promise<boolean> {
  // Cada entrada lleva el `pid` del perfil activo; las antiguas sin `pid` se
  // leen igual. Las sesiones de un alumno del aula van a SU historial
  // (`aulaHistorial`): si fueran al de la familia, en un aparato compartido
  // saldrían en Resultados de la familia. `readActivePatient` ya ha devuelto el
  // perfil previo si el turno quedó huérfano, así que un `kind: 'alumno'` aquí
  // es un turno vivo.
  const active = await readActivePatient();
  const pid = active && typeof active.pid === 'string' ? active.pid : undefined;
  const isObj = entry !== null && typeof entry === 'object' && !Array.isArray(entry);
  const tagged = pid && isObj && !('pid' in (entry as object)) ? ({ ...entry, pid } as T) : entry;
  if (active && active.kind === 'alumno') {
    const aulaHist = await readAulaSessionHistory<T>();
    aulaHist.push(tagged);
    return writeEncryptedJSON(STORAGE_KEYS.aulaHistorial, aulaHist.slice(-2000));
  }
  const hist = await readSessionHistory<T>();
  hist.push(tagged);
  return writeEncryptedJSON(STORAGE_KEYS.historial, hist);
}

export async function readLingHistory<T = any>(): Promise<T[]> {
  const data = await readEncryptedJSON<T[]>(STORAGE_KEYS.ling);
  return Array.isArray(data) ? data : [];
}

export async function appendLingHistory<T = any>(entry: T): Promise<boolean> {
  const active = await readActivePatient();
  const pid = active && typeof active.pid === 'string' ? active.pid : undefined;
  const isObj = entry !== null && typeof entry === 'object' && !Array.isArray(entry);
  const tagged = pid && isObj && !('pid' in (entry as object)) ? ({ ...entry, pid } as T) : entry;
  const hist = await readLingHistory<T>();
  hist.push(tagged);
  return writeEncryptedJSON(STORAGE_KEYS.ling, hist);
}
