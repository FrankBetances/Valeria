// ============================================================================
// Valeria+ · Modo Calma y Acceso Motor globales (P5 / E1, E4)
//
// Combina preferencias locales persistentes (`@valeria_calm_mode`,
// `@valeria_motor_access`) con los apoyos del turno activo del Modo Aula:
//   - Calma: activa cuando `calmMode` está encendido O el turno en Aula tiene
//     `pantalla_simple` o `sin_ruido`. Reduce movimiento, confeti, haptics
//     intensos y oculta estímulos extras del Panel del Adulto.
//   - Acceso Motor: activo cuando `motorAccess` está encendido O el turno en
//     Aula tiene `acceso_motor`. Activa antirrebote de 500 ms en pulsaciones y
//     desbloqueo con un solo dedo sin gestos simultáneos.
// ============================================================================
import { useCallback, useRef, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './valeriaTheme';
import { getActiveAulaSupports, subscribeActiveAulaSupports } from './ValeriaAula/aulaSession';

export const MOTOR_DEBOUNCE_MS = 500;

let calmPref = false;
let motorPref = false;
const listeners = new Set<() => void>();
const emit = (): void => { listeners.forEach((fn) => fn()); };

/** Hidrata desde AsyncStorage (llamar una vez al arrancar, nunca en ámbito de módulo). */
export async function hydrateAccessibilityPrefs(): Promise<void> {
  try {
    const [c, m] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.calmMode),
      AsyncStorage.getItem(STORAGE_KEYS.motorAccess),
    ]);
    const nextCalm = c === '1';
    const nextMotor = m === '1';
    if (nextCalm !== calmPref || nextMotor !== motorPref) {
      calmPref = nextCalm;
      motorPref = nextMotor;
      emit();
    }
  } catch (e) { /* noop */ }
}

export async function setCalmMode(on: boolean): Promise<void> {
  calmPref = !!on;
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.calmMode, calmPref ? '1' : '0');
  } catch (e) { /* noop */ }
}

export const getCalmMode = (): boolean => calmPref;

export async function setMotorAccess(on: boolean): Promise<void> {
  motorPref = !!on;
  emit();
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.motorAccess, motorPref ? '1' : '0');
  } catch (e) { /* noop */ }
}

export const getMotorAccess = (): boolean => motorPref;

export const isCalmModeActive = (): boolean => {
  const aula = getActiveAulaSupports();
  return calmPref || aula.includes('pantalla_simple') || aula.includes('sin_ruido') || aula.includes('modo_calma');
};

export const isMotorAccessActive = (): boolean => {
  const aula = getActiveAulaSupports();
  return motorPref || aula.includes('acceso_motor');
};

export const getMotorDebounceMs = (): number => (isMotorAccessActive() ? MOTOR_DEBOUNCE_MS : 0);

export const subscribeAccessibility = (fn: () => void): (() => void) => {
  listeners.add(fn);
  const unsubAula = subscribeActiveAulaSupports(fn);
  return () => {
    listeners.delete(fn);
    unsubAula();
  };
};

export function useCalmMode(): boolean {
  return useSyncExternalStore(subscribeAccessibility, isCalmModeActive, isCalmModeActive);
}

export function useMotorAccess(): boolean {
  return useSyncExternalStore(subscribeAccessibility, isMotorAccessActive, isMotorAccessActive);
}

/** Envuelve un handler táctil aplicando el antirrebote cuando Acceso Motor está activo. */
export function useDebouncedPress<A extends unknown[]>(
  fn: ((...args: A) => void) | undefined,
): (...args: A) => void {
  const lastAt = useRef(0);
  return useCallback((...args: A) => {
    if (!fn) return;
    const ms = getMotorDebounceMs();
    if (ms > 0) {
      const now = Date.now();
      if (now - lastAt.current < ms) return;
      lastAt.current = now;
    }
    fn(...args);
  }, [fn]);
}
