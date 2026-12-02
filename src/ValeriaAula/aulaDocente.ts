// ============================================================================
// Valeria+ · Modo aula · Registro y PIN del docente (2/12/2026)
//
// El aula usa el MISMO modelo que el modo profesional: un registro previo
// (nombre y centro, rol «docente») y un PIN personal de 4 cifras con PBKDF2 y
// bloqueo progresivo (`addPro` / `verifyPin` de valeriaFollowUp). Así el mismo
// docente entra al aula y a su cartera con un solo PIN.
//
// Compatibilidad: quien creó un PIN de aula de 4 a 6 cifras antes de esto sigue
// entrando con él; al entrar se le pide el registro y el PIN viejo se borra.
// ============================================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../valeriaTheme';
import { addPro, clearCurrentPro, getPinLockStatus, listPros, verifyPin } from '../valeriaFollowUp';
import { aulaPinBloqueo, hasAulaPin, PinCheck, verifyAulaPin, writeAulaNombre } from './aulaStore';

export type AulaAcceso = 'docente' | 'legacy' | 'ninguno';

/** `docente`: hay un profesional registrado en el aparato. `legacy`: solo el PIN de aula antiguo. */
export async function aulaAcceso(): Promise<AulaAcceso> {
  if ((await listPros()).length > 0) return 'docente';
  return (await hasAulaPin()) ? 'legacy' : 'ninguno';
}

export const isDocentePin = (pin: string): boolean => /^\d{4}$/.test(pin);

export type RegistroError = 'name' | 'pinFormat' | 'pinMismatch' | 'pinTaken' | 'save';

/** Registro previo del docente. Si había PIN de aula antiguo, se borra: a partir de aquí manda el de 4 cifras. */
export async function registrarDocente(d: {
  nombre: string; centro: string; aula: string; pin: string; pin2: string;
}): Promise<RegistroError | null> {
  if (!d.nombre.trim()) return 'name';
  if (!isDocentePin(d.pin)) return 'pinFormat';
  if (d.pin !== d.pin2) return 'pinMismatch';
  const err = await addPro({ name: d.nombre, role: 'docente', centre: d.centro, pin: d.pin });
  if (err === 'name' || err === 'pinFormat' || err === 'pinTaken') return err;
  // `addPro` abre la sesión profesional del primer registro: el aula no la necesita.
  clearCurrentPro();
  if (d.aula.trim()) await writeAulaNombre(d.aula);
  try { await AsyncStorage.removeItem(STORAGE_KEYS.aulaPin); } catch (e) { return 'save'; }
  return null;
}

/** Comprueba el PIN para entrar, salir o desbloquear el rincón autónomo. */
export async function verificarPinAula(pin: string): Promise<PinCheck> {
  if ((await aulaAcceso()) === 'legacy') return verifyAulaPin(pin);
  const pro = await verifyPin(pin);
  // El aula no deja abierta la sesión profesional (cartera, seguimiento).
  clearCurrentPro();
  if (pro) return { ok: true, bloqueadoHasta: 0, fallosRestantes: 5 };
  const lock = await getPinLockStatus();
  const bloqueadoHasta = lock.lockedUntil > Date.now() ? lock.lockedUntil : 0;
  // Bloqueos de `verifyPin` a los 5, 10 y 15 fallos (después, cada fallo).
  const fallosRestantes = lock.fails >= 15 ? 1 : 5 - (lock.fails % 5);
  return { ok: false, bloqueadoHasta, fallosRestantes };
}

/** Hasta cuándo dura el bloqueo (ms epoch), o 0. */
export async function bloqueoPinAula(): Promise<number> {
  if ((await aulaAcceso()) === 'legacy') return aulaPinBloqueo();
  const lock = await getPinLockStatus();
  return lock.lockedUntil > Date.now() ? lock.lockedUntil : 0;
}
