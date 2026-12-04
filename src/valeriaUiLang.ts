// ============================================================================
// Valeria+ · Idioma de la INTERFAZ — segundo eje de idioma (plan en-US, EN-2.1)
//
// Hasta aquí el proyecto tenía UN solo eje de idioma: `valeriaLocale.ts`, la
// VARIEDAD DE TERAPIA (es · gl · es-DO · eu · en-US), que decide qué se locuta,
// se muestra y se evalúa. La interfaz era siempre castellana, así que no hacía
// falta más.
//
// El inglés rompe eso: una familia de Ohio no navega una app cuyos botones
// dicen «Continuar». Pero acoplar las dos cosas —que elegir terapia en inglés
// forzara la UI en inglés y viceversa— dejaría fuera el caso de uso más valioso
// del mercado estadounidense: el logopeda con caseload BILINGÜE, y la familia
// hispanohablante que quiere la app en español mientras el niño trabaja
// objetivos en inglés (o al revés, cuando el objetivo es mantener el español).
//
// Por eso son DOS ejes independientes:
//
//   Locale (valeriaLocale)  → qué se dice, se muestra y se evalúa al NIÑO.
//   UiLang (este módulo)    → en qué idioma leen los ADULTOS la app.
//
// El GALEGO entra como cuarto idioma de interfaz en sept/2026 (ver la
// cabecera de i18n/strings.gl.ts). Era la única lengua cooficial con banco
// clínico completo y voz propia y SIN interfaz: en el hospital donde se
// pilota, Celtia le hablaba al niño en galego y la logopeda leía castellano.
//
// Relación por defecto, no imposición: elegir la variedad `en-US` pone la UI en
// inglés (defaultUiLangFor), pero en cuanto el adulto toca el selector de
// idioma de interfaz, su elección MANDA y persiste. La bandera `explicit`
// distingue «lo eligió una persona» de «lo dedujimos de la variedad».
//
// Diferencia técnica con valeriaLocale: la variedad se lee en el momento de
// hablar, así que un módulo con una variable suelta basta. El idioma de la UI
// tiene que REPINTAR la pantalla al cambiar, así que aquí sí hay suscripción
// (useSyncExternalStore la consume desde i18n/index.ts).
// ============================================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Locale, getLocale, setLocale } from './valeriaLocale';

export type UiLang = 'es' | 'en' | 'ca' | 'gl';
export const ALL_UI_LANGS: UiLang[] = ['es', 'en', 'ca', 'gl'];
export const DEFAULT_UI_LANG: UiLang = 'es';
export const isUiLang = (v: unknown): v is UiLang =>
  v === 'es' || v === 'en' || v === 'ca' || v === 'gl';

export function resolveInitialUiLang(value: unknown): UiLang {
  if (isUiLang(value)) {
    return value;
  }
  return DEFAULT_UI_LANG;
}

const KEY = '@valeria_ui_lang';
const KEY_EXPLICIT = '@valeria_ui_lang_explicit';

// Defecto seguro: castellano. Es lo que ven hoy todos los usuarios, así que
// mientras el disco responde nadie percibe un cambio.
let active: UiLang = DEFAULT_UI_LANG;
let explicit = false;

// ---------------------------------------------------------------- suscripción
const listeners = new Set<() => void>();

export function subscribeUiLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

const emit = (): void => { listeners.forEach((fn) => { fn(); }); };

// ------------------------------------------------------------------- lectura
export const getUiLang = (): UiLang => active;
export const isUiLangExplicit = (): boolean => explicit;

// Idioma de interfaz que CORRESPONDE a una variedad de terapia, cuando el
// adulto no ha elegido uno a mano. Única regla del acoplamiento por defecto.
export const defaultUiLangFor = (loc: Locale): UiLang =>
  (loc === 'en-US' ? 'en' : loc === 'ca' ? 'ca' : loc === 'gl' ? 'gl' : 'es');

// ------------------------------------------------------------------ escritura
// Elección DELIBERADA del adulto: manda sobre la variedad para siempre.
export async function setUiLang(lang: UiLang): Promise<void> {
  const changed = active !== lang;
  active = lang;
  explicit = true;
  try {
    await AsyncStorage.multiSet([[KEY, lang], [KEY_EXPLICIT, '1']]);
  } catch (e) { /* almacenamiento no disponible: vale para esta sesión */ }
  if (changed) emit();
}

// Cambio de variedad de terapia: arrastra la UI SOLO si nadie la fijó a mano.
// Lo llama el selector de «Voz de la app» al cambiar de variedad.
export async function syncUiLangToLocale(loc: Locale): Promise<void> {
  if (explicit) return;
  const next = defaultUiLangFor(loc);
  if (next === active) return;
  active = next;
  try { await AsyncStorage.setItem(KEY, next); } catch (e) { /* noop */ }
  emit();
}

// ---- El botón de idioma cambia la APP ENTERA (decisión de Frank, ago 2026) --
//
// La separación de ejes de §5.1 sigue existiendo —un logopeda con caseload
// bilingüe puede desacoplarlos tocando después «Voz de la app»—, pero deja de
// ser lo que hace el botón. Poner la app en inglés la pone en inglés del todo:
// textos y locuciones. Frank lo pidió con estas palabras: «si estamos
// trabajando en una versión en inglés, es en inglés para toda la app».
//
// Lo que había antes no era medio inglés, era peor: la variedad se quedaba en
// castellano y la voz seguía leyendo castellano bajo una interfaz inglesa, y en
// las pantallas donde faltaba la rama inglesa se leía castellano CON VOZ
// INGLESA. La queja que llegó.
//
// El catalán entra por la MISMA puerta (ago 2026), y por eso esto pasó de dos
// casos escritos a mano a una tabla: mientras solo hubo `en`, un `if` bastaba;
// con la tercera lengua, un `if` más habría vuelto a dejar una lengua con la
// interfaz cambiada y la voz en castellano — exactamente el fallo que este
// bloque existe para no repetir. Un idioma de interfaz que NO tiene variedad
// propia (no lo hay hoy) no aparece en la tabla y no mueve la variedad.
const KEY_PREV_LOCALE = '@valeria_locale_before_en';

const LOCALE_OF_UI_LANG: Partial<Record<UiLang, Locale>> = { en: 'en-US', ca: 'ca', gl: 'gl' };

// Variedades "propiedad" de un idioma de interfaz temporal (inglés/catalán): al volver al
// idioma neutro ('es') se devuelve la variedad de origen (p. ej. 'gl'), sin pisar al gallego.
const OWNED_LOCALES = new Set<Locale>(['en-US', 'ca']);

export async function setAppLanguage(lang: UiLang): Promise<void> {
  const before = getLocale();
  const target = LOCALE_OF_UI_LANG[lang];
  if (target) {
    // Se recuerda la variedad de la que se viene para poder devolverla: un
    // usuario gallego que curiosea el inglés no puede acabar en castellano.
    if (before !== target) {
      if (!OWNED_LOCALES.has(before)) {
        try { await AsyncStorage.setItem(KEY_PREV_LOCALE, before); } catch (e) { /* noop */ }
      }
      await setLocale(target);
    }
  } else if (OWNED_LOCALES.has(before)) {
    let prev: Locale = 'es';
    try {
      const stored = await AsyncStorage.getItem(KEY_PREV_LOCALE);
      if (stored && !OWNED_LOCALES.has(stored as Locale)) prev = stored as Locale;
    } catch (e) { /* noop */ }
    await setLocale(prev);
  }
  await setUiLang(lang);
}

// Vuelve al comportamiento automático (la UI sigue a la variedad de terapia).
export async function clearUiLangOverride(loc: Locale): Promise<void> {
  explicit = false;
  try { await AsyncStorage.removeItem(KEY_EXPLICIT); } catch (e) { /* noop */ }
  const next = defaultUiLangFor(loc);
  if (next === active) return;
  active = next;
  try { await AsyncStorage.setItem(KEY, next); } catch (e) { /* noop */ }
  emit();
}

// ---------------------------------------------------------------- hidratación
// Perezosa al importar, como valeriaLocale: si el disco tarda, las primeras
// pantallas salen en castellano (defecto seguro) y se repintan al resolver.
export const hydrateUiLang = async (): Promise<void> => {
  try {
    const [[, stored], [, flag]] = await AsyncStorage.multiGet([KEY, KEY_EXPLICIT]);
    explicit = flag === '1';
    const resolved = resolveInitialUiLang(stored);
    if (resolved !== active) {
      active = resolved;
      emit();
    }
  } catch (e) {
    active = DEFAULT_UI_LANG;
  }
};

void hydrateUiLang();
