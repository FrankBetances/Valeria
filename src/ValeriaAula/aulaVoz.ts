// ============================================================================
// Valeria+ · Modo aula · Lo que dice Lúa (P7)
//
// Las frases de Lúa en la sesión («Le toca a…», «Cambio de plan», «¡Bien hecho,
// aula!») viven en `t.aula.*` y se locutan con la voz de la app EN LA LENGUA DE
// TRABAJO DEL ALUMNO, no en la de la interfaz del docente: el texto sale del
// catálogo de esa lengua y la voz es la de esa lengua.
//
// Las tres frases fijas («¡Ahora te toca!», «Cambio de plan», «¡Bien hecho,
// aula!») están en el corpus de voz (fuente `aula/lua`) y su audio neuronal se
// genera en GitHub con «Generate Voice Assets» (R34). El alias del alumno no se
// locuta: un nombre elegido por el docente nunca tendría audio pregenerado y
// mezclaría dos voces; se ve en el rótulo del turno.
// ============================================================================
import { CATALOGUES } from '../i18n/catalog';
import type { UiStrings } from '../i18n';
import type { UiLang } from '../valeriaUiLang';
import type { Locale } from '../valeriaLocale';
import type { VoiceLang } from '../valeriaVoiceCorpus';
import { speakToChildIn } from '../valeriaVoice';

/** Idioma del texto de Lúa para una lengua de trabajo. El euskera y el dominicano usan el castellano. */
export const uiLangDeAlumno = (l: Locale): UiLang =>
  l === 'gl' ? 'gl' : l === 'en-US' ? 'en' : l === 'ca' ? 'ca' : 'es';

const VOZ: Record<UiLang, { lang: VoiceLang; tts: string }> = {
  es: { lang: 'es', tts: 'es-ES' },
  gl: { lang: 'gl', tts: 'gl-ES' },
  en: { lang: 'en', tts: 'en-US' },
  ca: { lang: 'ca', tts: 'ca-ES' },
};

export type AulaTextos = UiStrings['aula'];

/** El texto de una frase de Lúa en la lengua del alumno. */
export const fraseDeLua = (lingua: Locale, pick: (a: AulaTextos) => string): string =>
  pick(CATALOGUES[uiLangDeAlumno(lingua)].aula);

/** Locuta la frase con la voz de la app en la lengua del alumno y devuelve el texto. */
export function luaDice(lingua: Locale, pick: (a: AulaTextos) => string, hablar = true): string {
  const texto = fraseDeLua(lingua, pick);
  if (hablar) {
    const v = VOZ[uiLangDeAlumno(lingua)];
    try { speakToChildIn(v.lang, v.tts, texto); } catch (e) { /* la voz nunca tumba la sesión */ }
  }
  return texto;
}
