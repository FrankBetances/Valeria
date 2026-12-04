// ============================================================================
// Valeria+ · Modo aula · Turno de un alumno (P4.3)
//
// El reproductor, el historial y los premios de Lúa trabajan con el PERFIL
// ACTIVO. Para que funcionen por alumno sin tocar sus pantallas, durante un
// turno el perfil activo es `{ pid, nombre: alias, kind: 'alumno', lingua }`
// y el de la familia (si lo había) espera en `@valeria_aula_perfil_previo`.
//
// Recuperación: el indicador de turno vivo está solo en memoria. Si la app se
// cierra a mitad de turno, al volver a arrancar el perfil de alumno sigue
// activo pero ya no hay turno vivo: `recoverAulaSession` (al entrar al aula) y
// `readActivePatient`/`activeStudentPid` (flujo familiar) lo sustituyen por el
// previo guardado. La lógica vive en `valeriaPatients.ts` para no crear ciclos.
// ============================================================================
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../valeriaTheme';
import { readEncryptedJSON, writeEncryptedJSON } from '../valeriaCrypto';
import {
  type PatientRecord, type PreviousProfileBox,
  saveActivePatient, setStudentTurnLive, restoreOrphanStudentProfile, restoreAulaLocale,
} from '../valeriaPatients';
import { withLock } from '../valeriaFollowUp';
import type { Alumno, Apoyo } from './aulaTypes';
import { getLocale, setLocale, isLocale } from '../valeriaLocale';

// ── Apoyos activos del turno en curso ───────────────────────────────────────
// Solo en memoria mientras el docente lanza una actividad desde el aula; se
// limpian al volver al hub de sesión o al salir con `endAulaSession()`. Fuera
// del aula el array está siempre vacío (efecto cero para familias).
let activeSupports: readonly Apoyo[] = [];
const supportListeners = new Set<() => void>();
const emitSupports = (): void => { supportListeners.forEach((fn) => fn()); };

export function setActiveAulaSupports(apoyos: readonly Apoyo[] | null): void {
  const next: readonly Apoyo[] = apoyos && apoyos.length ? [...new Set(apoyos)] : [];
  if (next.length === activeSupports.length && next.every((v, i) => v === activeSupports[i])) return;
  activeSupports = next;
  emitSupports();
}

export const getActiveAulaSupports = (): readonly Apoyo[] => activeSupports;

export const subscribeActiveAulaSupports = (fn: () => void): (() => void) => {
  supportListeners.add(fn);
  return () => { supportListeners.delete(fn); };
};

export function useActiveAulaSupports(): readonly Apoyo[] {
  return useSyncExternalStore(subscribeActiveAulaSupports, getActiveAulaSupports, getActiveAulaSupports);
}

/**
 * Empieza el turno de `alumno`: guarda el perfil activo de la familia (solo la
 * primera vez, no entre turnos seguidos) y pone al alumno como perfil activo.
 */
export function beginStudentTurn(alumno: Alumno): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaPerfilPrevio, async () => {
    const yaGuardado = await readEncryptedJSON<PreviousProfileBox>(STORAGE_KEYS.aulaPerfilPrevio);
    if (!yaGuardado) {
      const actual = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
      // Un perfil de alumno huérfano nunca es «el previo» de la familia.
      const prev = actual && typeof actual === 'object' && actual.kind !== 'alumno' ? actual : null;
      const box: PreviousProfileBox = { prev, prevLocale: getLocale() };
      if (!(await writeEncryptedJSON(STORAGE_KEYS.aulaPerfilPrevio, box))) return false;
    }
    const perfil: PatientRecord = { pid: alumno.pid, nombre: alumno.alias, kind: 'alumno', lingua: alumno.lingua, ...(alumno.grupo ? { grupo: true } : {}) };
    const { ok } = await saveActivePatient(perfil);
    if (ok) {
      setStudentTurnLive(true);
      setActiveAulaSupports(alumno.apoyos);
      // El idioma de trabajo del alumno manda en sus ejercicios (como al elegir
      // un perfil familiar en ValeriaPatientSelectScreen). Se devuelve al salir.
      if (isLocale(alumno.lingua) && alumno.lingua !== getLocale()) {
        try { await setLocale(alumno.lingua); } catch (e) { /* noop */ }
      }
    }
    return ok;
  });
}

/** Termina el aula: restaura el perfil familiar previo (o ninguno) y borra la copia. */
export function endAulaSession(): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaPerfilPrevio, async () => {
    setStudentTurnLive(false);
    setActiveAulaSupports(null);
    const box = await readEncryptedJSON<PreviousProfileBox>(STORAGE_KEYS.aulaPerfilPrevio);
    await restoreAulaLocale(box);
    if (box && box.prev && typeof box.prev === 'object') {
      if (!(await writeEncryptedJSON(STORAGE_KEYS.registro, box.prev))) return false;
    } else {
      // Sin previo: solo se retira el perfil activo si es el del alumno.
      const actual = await readEncryptedJSON<PatientRecord>(STORAGE_KEYS.registro);
      if (actual && actual.kind === 'alumno') {
        try { await AsyncStorage.removeItem(STORAGE_KEYS.registro); } catch (e) { return false; }
      }
    }
    try { await AsyncStorage.removeItem(STORAGE_KEYS.aulaPerfilPrevio); } catch (e) { return false; }
    return true;
  });
}

/**
 * Llamar al arrancar el aula (AulaHub/AulaPin al montar): si un turno quedó a
 * medias porque la app se cerró, devuelve el perfil familiar. `true` si restauró.
 */
export async function recoverAulaSession(): Promise<boolean> {
  return restoreOrphanStudentProfile();
}

// ── Desbloqueo del rincón autónomo ──────────────────────────────────────────
// `AulaPin` con `para: 'desbloquear'` avisa aquí cuando el PIN es correcto y
// `AulaSesion` (que sigue debajo en la pila) se desbloquea. Sin parámetros de
// ruta: volver con `goBack()` no reinicia la sesión.
const unlockListeners = new Set<() => void>();
export const emitAulaUnlock = (): void => { unlockListeners.forEach((fn) => fn()); };
export const onAulaUnlock = (fn: () => void): (() => void) => {
  unlockListeners.add(fn);
  return () => { unlockListeners.delete(fn); };
};
