// ============================================================================
// Valeria+ · Accesibilidad global: Calma, Motor y Discapacidad Visual
//
// Combina preferencias locales persistentes (`@valeria_calm_mode`,
// `@valeria_motor_access`, `@valeria_high_contrast`, `@valeria_large_text`,
// `@valeria_audio_desc`) con los apoyos del turno activo del Modo Aula:
//   - Calma: reduce movimiento, confeti, haptics intensos y distractores.
//   - Acceso Motor: antirrebote de 500 ms y desbloqueo con un solo dedo.
//   - Alto Contraste: fondo/figura de máximo contraste y bordes reforzados.
//   - Tipografía Ampliada: escala tipográfica legible (1.22x) sin romper layouts.
//   - Audiodescripción: locución TTS offline de estímulos y escenas visuales.
// ============================================================================
import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './valeriaTheme';
import { getActiveAulaSupports, subscribeActiveAulaSupports } from './ValeriaAula/aulaSession';

export const MOTOR_DEBOUNCE_MS = 500;

let calmPref = false;
let motorPref = false;
let highContrastPref = false;
let largeTextPref = false;
let audioDescPref = false;
const listeners = new Set<() => void>();
const emit = (): void => { listeners.forEach((fn) => fn()); };

/** Hidrata desde AsyncStorage (llamar una vez al arrancar, nunca en ámbito de módulo). */
export async function hydrateAccessibilityPrefs(): Promise<void> {
  try {
    const [c, m, hc, lt, ad] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.calmMode),
      AsyncStorage.getItem(STORAGE_KEYS.motorAccess),
      AsyncStorage.getItem(STORAGE_KEYS.highContrast),
      AsyncStorage.getItem(STORAGE_KEYS.largeText),
      AsyncStorage.getItem(STORAGE_KEYS.audioDesc),
    ]);
    const nextCalm = c === '1';
    const nextMotor = m === '1';
    const nextHc = hc === '1';
    const nextLt = lt === '1';
    const nextAd = ad === '1';
    if (
      nextCalm !== calmPref
      || nextMotor !== motorPref
      || nextHc !== highContrastPref
      || nextLt !== largeTextPref
      || nextAd !== audioDescPref
    ) {
      calmPref = nextCalm;
      motorPref = nextMotor;
      highContrastPref = nextHc;
      largeTextPref = nextLt;
      audioDescPref = nextAd;
      emit();
    }
  } catch (e) { /* noop */ }
}

export async function setCalmMode(on: boolean): Promise<void> {
  calmPref = !!on;
  emit();
  try { await AsyncStorage.setItem(STORAGE_KEYS.calmMode, calmPref ? '1' : '0'); } catch (e) { /* noop */ }
}
export const getCalmMode = (): boolean => calmPref;

export async function setMotorAccess(on: boolean): Promise<void> {
  motorPref = !!on;
  emit();
  try { await AsyncStorage.setItem(STORAGE_KEYS.motorAccess, motorPref ? '1' : '0'); } catch (e) { /* noop */ }
}
export const getMotorAccess = (): boolean => motorPref;

export async function setHighContrast(on: boolean): Promise<void> {
  highContrastPref = !!on;
  emit();
  try { await AsyncStorage.setItem(STORAGE_KEYS.highContrast, highContrastPref ? '1' : '0'); } catch (e) { /* noop */ }
}
export const getHighContrast = (): boolean => highContrastPref;

export async function setLargeText(on: boolean): Promise<void> {
  largeTextPref = !!on;
  emit();
  try { await AsyncStorage.setItem(STORAGE_KEYS.largeText, largeTextPref ? '1' : '0'); } catch (e) { /* noop */ }
}
export const getLargeText = (): boolean => largeTextPref;

export async function setAudioDesc(on: boolean): Promise<void> {
  audioDescPref = !!on;
  emit();
  try { await AsyncStorage.setItem(STORAGE_KEYS.audioDesc, audioDescPref ? '1' : '0'); } catch (e) { /* noop */ }
}
export const getAudioDesc = (): boolean => audioDescPref;

export const isCalmModeActive = (): boolean => {
  const aula = getActiveAulaSupports();
  return calmPref || aula.includes('pantalla_simple') || aula.includes('sin_ruido') || aula.includes('modo_calma');
};

export const isMotorAccessActive = (): boolean => {
  const aula = getActiveAulaSupports();
  return motorPref || aula.includes('acceso_motor');
};

export const isHighContrastActive = (): boolean => highContrastPref;
export const isLargeTextActive = (): boolean => largeTextPref;
export const isAudioDescActive = (): boolean => audioDescPref;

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

export function useHighContrast(): boolean {
  return useSyncExternalStore(subscribeAccessibility, isHighContrastActive, isHighContrastActive);
}

export function useLargeText(): boolean {
  return useSyncExternalStore(subscribeAccessibility, isLargeTextActive, isLargeTextActive);
}

export function useAudioDesc(): boolean {
  return useSyncExternalStore(subscribeAccessibility, isAudioDescActive, isAudioDescActive);
}

export interface VisualA11yTokens {
  highContrast: boolean;
  largeText: boolean;
  audioDesc: boolean;
  fontScale: number;
  borderWidth: number;
  bg: string;
  surface: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accentBg: string;
}

export function useVisualA11y(): VisualA11yTokens {
  const highContrast = useHighContrast();
  const largeText = useLargeText();
  const audioDesc = useAudioDesc();
  return useMemo(() => ({
    highContrast,
    largeText,
    audioDesc,
    fontScale: largeText ? 1.22 : 1,
    borderWidth: highContrast ? 3 : 1.5,
    bg: highContrast ? '#FFFFFF' : '#F6FAFA',
    surface: '#FFFFFF',
    border: highContrast ? '#0F172A' : '#D4E4E3',
    textPrimary: highContrast ? '#000000' : '#0F172A',
    textSecondary: highContrast ? '#1E293B' : '#475569',
    accentBg: highContrast ? '#FFF9C4' : '#E6F9F8',
  }), [highContrast, largeText, audioDesc]);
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
