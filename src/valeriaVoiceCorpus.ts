// ============================================================================
// Valeria+ · Corpus de voz enumerable — Fase 1 del plan ILENIA/Nós
// Enumera TODO lo que la app puede locutar como pares (estilo, texto) con un
// id estable. Es el contrato entre la app y la tubería de build-time:
//
//   buildVoiceCorpus() ──(scripts/export-voice-corpus.js)──▶ voice-corpus.json
//        ──(Fase 2: síntesis ILENIA/Nós)──▶ assets/voice/*.m4a
//        ──(mapa generado)──▶ valeriaVoiceAssets.ts ──▶ valeriaVoice (runtime)
//
// El id es hash(estilo + texto normalizado): si un texto cambia en el código,
// su id cambia, el mapa deja de resolver y la locución cae limpiamente al
// motor del sistema (expo-speech). La deriva degrada calidad, nunca rompe.
//
// Módulo PURO: solo importa otros módulos puros de datos. Un script Node debe
// poder compilarlo y ejecutarlo sin react-native ni expo.
// ============================================================================
import { MINIMAL_PAIRS } from './valeriaMinimalPairs';
import { ES as UI_ES } from './i18n/strings.es';
import { GL as UI_GL } from './i18n/strings.gl';
import { EN as UI_EN } from './i18n/strings.en';
import { CA as UI_CA } from './i18n/strings.ca';
import { enumerateLuaAdventureSpeech } from './AventurasLua/Catalog/luaVoiceLines';
import { MINIMAL_PAIRS_GL } from './valeriaMinimalPairsGl';
import { MINIMAL_PAIRS_EU } from './valeriaMinimalPairsEu';
import { TPR_CAPSULES } from './valeriaTprBank';
import { ROUTINE_ROUTES } from './valeriaRoutineRoutes';
import { enumerateSemanticSpeech, enumerateSemanticSpeechFor } from './valeriaSemanticExpansion';
import {
  DAILY_SCENARIOS_EU, LEXICAL_CATEGORIES_EU, PROGRESSION_SEQUENCES_EU,
  CONTRAST_CAPSULES_EU, SEM_RETRY_EU, SEM_SESSION_DONE_EU, SEM_ORDER_EU,
} from './valeriaSemanticExpansionEu';
import {
  enumerateExerciseSpeech, enumerateExerciseSpeechFor,
  dbForLocale, variantsForLocale, pluralOneLabelFor, pluralManyLabelFor,
  EMO, SESSION_DONE_LEAD, PLURAL_HINT, TOUCH_IMAGE_HINT, MIC_VERDICT_SAY, emotionPromptFor, VoiceLine,
} from './valeriaExerciseBank';
import { MINIMAL_PAIRS_ESDO } from './valeriaMinimalPairsEsDO';
import {
  DAILY_SCENARIOS_ESDO, LEXICAL_CATEGORIES_ESDO, PROGRESSION_SEQUENCES_ESDO,
  CONTRAST_CAPSULES_ESDO, SEM_ORDER_ESDO,
} from './valeriaSemanticExpansionEsDO';
import { EXERCISE_FIXED_LINES_EU } from './valeriaExerciseEu';
import { EXERCISE_FIXED_LINES_GL } from './valeriaExerciseGl';
import {
  DAILY_SCENARIOS_GL, LEXICAL_CATEGORIES_GL, PROGRESSION_SEQUENCES_GL,
  CONTRAST_CAPSULES_GL, SEM_RETRY_GL, SEM_SESSION_DONE_GL, SEM_ORDER_GL,
} from './valeriaSemanticExpansionGl';
import {
  PRAISE_BANK, ALMOST_BANK, NO_HEAR_BANK, TOGETHER_BANK,
  SESSION_CONTINUE_PHRASE, ROUTE_DONE_PHRASE, VOICE_SAMPLE_PHRASE,
  ROLESWAP_INTRO, ROLESWAP_NOT_HEARD, ROLESWAP_HIT, ROLESWAP_MISS_OTHER, roleswapParentSaid,
} from './valeriaPhraseBank';
import {
  TPR_CAPSULES_GL, ROUTINE_ROUTES_GL,
  PRAISE_BANK_GL, ALMOST_BANK_GL, NO_HEAR_BANK_GL, TOGETHER_BANK_GL,
  SESSION_CONTINUE_PHRASE_GL, ROUTE_DONE_PHRASE_GL, VOICE_SAMPLE_PHRASE_GL,
  PAIRS_DONE_PHRASE_GL, pairIntroGl, pairRetryGl,
  ROLESWAP_INTRO_GL, ROLESWAP_NOT_HEARD_GL, ROLESWAP_HIT_GL, ROLESWAP_MISS_OTHER_GL, roleswapParentSaidGl,
} from './valeriaContentGl';
import {
  TPR_CAPSULES_EU, ROUTINE_ROUTES_EU,
  PRAISE_BANK_EU, ALMOST_BANK_EU, NO_HEAR_BANK_EU, TOGETHER_BANK_EU,
  SESSION_CONTINUE_PHRASE_EU, ROUTE_DONE_PHRASE_EU, VOICE_SAMPLE_PHRASE_EU,
  PAIRS_DONE_PHRASE_EU, pairIntroEu, pairRetryEu,
  ROLESWAP_INTRO_EU, ROLESWAP_NOT_HEARD_EU, ROLESWAP_HIT_EU, ROLESWAP_MISS_OTHER_EU, roleswapParentSaidEu,
} from './valeriaContentEu';
import {
  TPR_CAPSULES_EN, ROUTINE_ROUTES_EN,
  PRAISE_BANK_EN, ALMOST_BANK_EN, NO_HEAR_BANK_EN, TOGETHER_BANK_EN, MIC_VERDICT_SAY_EN,
  SESSION_CONTINUE_PHRASE_EN, ROUTE_DONE_PHRASE_EN, VOICE_SAMPLE_PHRASE_EN, PAIRS_DONE_PHRASE_EN,
  ROLESWAP_INTRO_EN, ROLESWAP_NOT_HEARD_EN, ROLESWAP_HIT_EN, ROLESWAP_MISS_OTHER_EN,
  pairIntroEn, pairRetryEn, roleswapParentSaidEn,
} from './valeriaContentEn';
import { MINIMAL_PAIRS_EN } from './valeriaMinimalPairsEn';
import {
  DAILY_SCENARIOS_EN, LEXICAL_CATEGORIES_EN, PROGRESSION_SEQUENCES_EN,
  CONTRAST_CAPSULES_EN, SEM_RETRY_EN, SEM_SESSION_DONE_EN, SEM_ORDER_EN,
} from './valeriaSemanticExpansionEn';
import { EXERCISE_FIXED_LINES_EN } from './valeriaExerciseEn';
import {
  WRITING_PRAISE, WRITING_PRAISE_GL, WRITING_PRAISE_EU, WRITING_PRAISE_EN, WRITING_PRAISE_CA,
  WRITING_EXERCISES,
} from './valeriaWritingBank';
import { MINIMAL_PAIRS_CA } from './valeriaMinimalPairsCa';
import {
  TPR_CAPSULES_CA, ROUTINE_ROUTES_CA,
  PRAISE_BANK_CA, ALMOST_BANK_CA, NO_HEAR_BANK_CA, TOGETHER_BANK_CA,
  SESSION_CONTINUE_PHRASE_CA, ROUTE_DONE_PHRASE_CA, VOICE_SAMPLE_PHRASE_CA,
  PAIRS_DONE_PHRASE_CA, MIC_VERDICT_SAY_CA,
  ROLESWAP_INTRO_CA, ROLESWAP_NOT_HEARD_CA, ROLESWAP_HIT_CA, ROLESWAP_MISS_OTHER_CA,
  roleswapParentSaidCa, pairIntroCa, pairRetryCa,
} from './valeriaContentCa';
import {
  DAILY_SCENARIOS_CA, LEXICAL_CATEGORIES_CA, PROGRESSION_SEQUENCES_CA,
  CONTRAST_CAPSULES_CA, SEM_RETRY_CA, SEM_SESSION_DONE_CA, SEM_ORDER_CA,
} from './valeriaSemanticExpansionCa';
import { EXERCISE_FIXED_LINES_CA } from './valeriaExerciseCa';
import { AR_STICKERS, arStickerWord } from './steam/arStickers';

// Estilos de locución de valeriaVoice. El audio pre-generado "hornea" el
// estilo (prosodia, velocidad) en el propio WAV, así que un mismo texto en dos
// estilos son DOS entradas del corpus con ids distintos.
export type VoiceStyle = 'tutor' | 'child' | 'clinical' | 'slow';

// Idiomas del corpus (planes Nós y ILENIA/NEL-GAITU): un MISMO texto puede
// existir en varias lenguas ("boca", "casa") con audios distintos → el idioma
// forma parte del id. es conserva su forma histórica; el resto lleva prefijo.
export type VoiceLang = 'es' | 'gl' | 'eu' | 'en' | 'ca' | 'es-DO';

export interface VoiceCorpusEntry {
  id: string;         // clave del mapa y nombre de asset (incluye idioma si ≠ es)
  lang: VoiceLang;
  style: VoiceStyle;
  text: string;
  source: string;     // de qué banco sale (trazabilidad en la tubería)
}

// Normalización: los espacios no cambian la locución; todo lo demás sí.
const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();

// FNV-1a de 32 bits en hex + longitud: estable entre plataformas (opera sobre
// unidades UTF-16), suficiente para ~10k entradas sin colisiones prácticas.
function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// Retro-compatibilidad: los ids castellanos conservan su forma original
// (los 392 assets es ya sintetizados no se renombran); el resto de idiomas
// añade su prefijo para desambiguar textos idénticos entre lenguas.
export const voiceCorpusId = (style: VoiceStyle, text: string, lang: VoiceLang = 'es'): string => {
  const n = normalize(text);
  const base = `${style}_${fnv1a(n)}_${n.length}`;
  return lang === 'es' ? base : `${lang}_${base}`;
};

// ----------------------------------------------------------------------------
// Construcción del corpus completo.
// ----------------------------------------------------------------------------
export function buildVoiceCorpus(): VoiceCorpusEntry[] {
  const entries = new Map<string, VoiceCorpusEntry>();
  const mkAdd = (lang: VoiceLang) => (style: VoiceStyle, text: string, source: string): void => {
    const t = normalize(text);
    if (!t) return;
    const id = voiceCorpusId(style, t, lang);
    if (!entries.has(id)) entries.set(id, { id, lang, style, text: t, source });
  };

  // ========================== CASTELLANO (es) ==========================
  const add = mkAdd('es');

  // 1) Frases portadoras procedurales: RETIRADAS del corpus (PM-02 · DC-5).
  //    ACOPROS fijó como consigna estándar la presentación del par seguida de
  //    la petición del objetivo, así que la app ya no locuta frases portadoras.
  //    El corpus solo debe contener lo que la app pronuncia de verdad: dejarlas
  //    aquí sintetizaría ~700 locuciones que nadie oye y las empaquetaría en el
  //    APK. El módulo valeriaCarrierPhrases se conserva por si se recupera como
  //    modo avanzado; para reactivarlo basta con volver a enumerarlo aquí (sus
  //    assets siguen en assets/voice, así que resolverían de inmediato).

  // 2) Pares mínimos: consignas, celebraciones, correcciones y modelado lento.
  //    Las plantillas espejo replican las cadenas de ValeriaMinimalPairsScreen;
  //    si esa pantalla cambia un literal, la entrada deja de resolver y cae a
  //    expo-speech (la Fase 3 añadirá el check de cobertura en CI).
  for (const p of MINIMAL_PAIRS) {
    add('child', `Esta es ${p.target}. Y esta es ${p.foil}. ${p.prompt}`, 'pares/intro');
    add('child', p.prompt, 'pares/prompt');
    add('child', p.onTarget.say, 'pares/celebracion');
    add('child', p.onFoil.say, 'pares/correccion');
    add('child', `¡Otra vez! Di: ${p.target}.`, 'pares/retry');
    add('slow', p.target.toLowerCase(), 'pares/modelado');
    // Rotación de roles: "Papá dijo <palabra>" con la palabra del par (target/foil).
    add('child', roleswapParentSaid(p.target), 'pares/roleswap');
    add('child', roleswapParentSaid(p.foil), 'pares/roleswap');
  }
  add('child', '¡Sesión de pares completada! ¡Choca esos cinco con papá!', 'pares/fin');
  // Frases fijas del overlay de rotación de roles (Pares Mínimos).
  add('child', ROLESWAP_INTRO, 'pares/roleswap');
  add('child', ROLESWAP_NOT_HEARD, 'pares/roleswap');
  add('child', ROLESWAP_HIT, 'pares/roleswap');
  add('child', ROLESWAP_MISS_OTHER, 'pares/roleswap');

  // 3) Cápsulas TPR y Rutas de Rutina.
  for (const c of TPR_CAPSULES) for (const cmd of c.commands) add('child', cmd.text, 'tpr');
  add('child', SESSION_CONTINUE_PHRASE, 'tpr/fin');
  for (const r of ROUTINE_ROUTES) for (const cmd of r.commands) add('clinical', cmd.text, 'rutas');
  add('clinical', ROUTE_DONE_PHRASE, 'rutas/fin');

  // 4) Bancos de refuerzo y utilidades.
  for (const t of PRAISE_BANK) add('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK) add('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK) add('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK) add('child', t, 'banco/juntos');
  add('child', VOICE_SAMPLE_PHRASE, 'util/muestra');

  // 5) Expansión Semántica (es): consignas, modelos, reintentos y acciones
  //    físicas de escenarios, progresiones y contrastes. Hasta ahora esta
  //    pantalla caía a la voz del sistema; ahora la enumera su módulo de datos.
  for (const l of enumerateSemanticSpeech()) add(l.style, l.text, 'expansion');

  // 6) Audición y Lenguaje (es): consignas, modelos de palabra, ejemplos y
  //    veredictos de los mini-juegos (banco valeriaExerciseBank), igual que
  //    los locuta ValeriaExercisePlayerScreen y los apoyos de ValeriaVoiceUI.
  for (const l of enumerateExerciseSpeech()) add(l.style, l.text, 'ejercicios');

  // 7) Aventuras con Lúa (es): las 60 consignas del banco por edad, su refuerzo
  //    y su devolución al niño, los párrafos y preguntas de los 10 cuentos y
  //    los versos de las 10 canciones. Entró como módulo con todo esto fuera del
  //    corpus: sonaba, pero con la voz del sistema.
  for (const l of enumerateLuaAdventureSpeech()) add(l.style, l.text, l.source);

  // ============================ GALEGO (gl) ============================
  // Contido do plan Proxecto Nós (GL-2.x), aprobado para produción;
  // sintetízase con Celtia e emítese nas sesións en galego.
  const addGl = mkAdd('gl');

  for (const p of MINIMAL_PAIRS_GL) {
    // Intro/retry con los mismos builders que la pantalla (valeriaPairSpeech
    // → valeriaContentGl): así el texto coincide y el asset de Celtia resuelve.
    addGl('child', pairIntroGl(p.target, p.foil, p.prompt), 'pares/intro');
    addGl('child', p.prompt, 'pares/prompt');
    addGl('child', p.onTarget.say, 'pares/celebracion');
    addGl('child', p.onFoil.say, 'pares/correccion');
    addGl('child', pairRetryGl(p.target), 'pares/retry');
    addGl('slow', p.target.toLowerCase(), 'pares/modelado');
    // Rotación de roles: "Papá dixo <palabra>" con target/foil del par gl.
    addGl('child', roleswapParentSaidGl(p.target), 'pares/roleswap');
    addGl('child', roleswapParentSaidGl(p.foil), 'pares/roleswap');
  }
  addGl('child', PAIRS_DONE_PHRASE_GL, 'pares/fin');
  // Frases fijas del overlay de rotación de roles en galego.
  addGl('child', ROLESWAP_INTRO_GL, 'pares/roleswap');
  addGl('child', ROLESWAP_NOT_HEARD_GL, 'pares/roleswap');
  addGl('child', ROLESWAP_HIT_GL, 'pares/roleswap');
  addGl('child', ROLESWAP_MISS_OTHER_GL, 'pares/roleswap');

  for (const c of TPR_CAPSULES_GL) for (const cmd of c.commands) addGl('child', cmd.text, 'tpr');
  addGl('child', SESSION_CONTINUE_PHRASE_GL, 'tpr/fin');
  for (const r of ROUTINE_ROUTES_GL) for (const cmd of r.commands) addGl('clinical', cmd.text, 'rutas');
  addGl('clinical', ROUTE_DONE_PHRASE_GL, 'rutas/fin');

  // Aventuras con Lúa en galego (set/2026). O módulo entrou só en castelán e
  // `luaSpeech` forzaba a voz castelá para non pedirlle a Celtia que lera
  // castelán. Con banco propio, as 553 locucións entran aquí e sintetízanse
  // con Celtia coma o resto do galego.
  for (const l of enumerateLuaAdventureSpeech('gl')) addGl(l.style, l.text, l.source);

  for (const t of PRAISE_BANK_GL) addGl('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK_GL) addGl('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK_GL) addGl('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK_GL) addGl('child', t, 'banco/juntos');
  addGl('child', VOICE_SAMPLE_PHRASE_GL, 'util/muestra');

  // Expansión Semántica en galego: hasta ahora esta pantalla compartía el banco
  // castellano, así que en gallego no había NADA que sintetizar con Celtia y la
  // sesión se locutaba en castellano. Con banco propio, cada locución tiene su
  // asset gallego.
  for (const l of enumerateSemanticSpeechFor({
    scenarios: DAILY_SCENARIOS_GL,
    categories: LEXICAL_CATEGORIES_GL,
    sequences: PROGRESSION_SEQUENCES_GL,
    capsules: CONTRAST_CAPSULES_GL,
    retry: SEM_RETRY_GL,
    sessionDone: SEM_SESSION_DONE_GL,
    order: SEM_ORDER_GL,
  })) addGl(l.style, l.text, 'expansion');

  // Audición y Lenguaje (+ TEA/Dislexia) en galego: mismo espejo que en
  // euskera, locutado con Celtia en vez de caer a la voz del sistema.
  for (const l of enumerateExerciseSpeechFor({
    db: dbForLocale('gl'),
    variants: variantsForLocale('gl'),
    fixed: EXERCISE_FIXED_LINES_GL,
    pluralOne: (p) => pluralOneLabelFor('gl', p),
    pluralMany: (p) => pluralManyLabelFor('gl', p),
  })) addGl(l.style, l.text, 'ejercicios');

  // ============================ EUSKERA (eu) ============================
  // Contenido del plan ILENIA/NEL-GAITU (EU-2.x), validado por hablantes de
  // euskera (julio 2026); se sintetiza con la voz HiTZ-TTS y se emite en las
  // sesiones en euskera. Espejo estructural del bloque galego.
  const addEu = mkAdd('eu');

  for (const p of MINIMAL_PAIRS_EU) {
    // Intro/retry con los mismos builders que la pantalla (valeriaPairSpeech
    // → valeriaContentEu): así el texto coincide y el asset de HiTZ resuelve.
    addEu('child', pairIntroEu(p.target, p.foil, p.prompt), 'pares/intro');
    addEu('child', p.prompt, 'pares/prompt');
    addEu('child', p.onTarget.say, 'pares/celebracion');
    addEu('child', p.onFoil.say, 'pares/correccion');
    addEu('child', pairRetryEu(p.target), 'pares/retry');
    addEu('slow', p.target.toLowerCase(), 'pares/modelado');
    // Rotación de roles: "Aitak <palabra> esan du" con target/foil del par eu.
    addEu('child', roleswapParentSaidEu(p.target), 'pares/roleswap');
    addEu('child', roleswapParentSaidEu(p.foil), 'pares/roleswap');
  }
  addEu('child', PAIRS_DONE_PHRASE_EU, 'pares/fin');
  // Frases fijas del overlay de rotación de roles en euskera.
  addEu('child', ROLESWAP_INTRO_EU, 'pares/roleswap');
  addEu('child', ROLESWAP_NOT_HEARD_EU, 'pares/roleswap');
  addEu('child', ROLESWAP_HIT_EU, 'pares/roleswap');
  addEu('child', ROLESWAP_MISS_OTHER_EU, 'pares/roleswap');

  for (const c of TPR_CAPSULES_EU) for (const cmd of c.commands) addEu('child', cmd.text, 'tpr');
  addEu('child', SESSION_CONTINUE_PHRASE_EU, 'tpr/fin');
  for (const r of ROUTINE_ROUTES_EU) for (const cmd of r.commands) addEu('clinical', cmd.text, 'rutas');
  addEu('clinical', ROUTE_DONE_PHRASE_EU, 'rutas/fin');

  for (const t of PRAISE_BANK_EU) addEu('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK_EU) addEu('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK_EU) addEu('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK_EU) addEu('child', t, 'banco/juntos');
  addEu('child', VOICE_SAMPLE_PHRASE_EU, 'util/muestra');

  // Expansión Semántica en euskera (escenarios, progresiones y contrastes):
  // se locuta con HiTZ igual que la base es con Sharvard.
  for (const l of enumerateSemanticSpeechFor({
    scenarios: DAILY_SCENARIOS_EU,
    categories: LEXICAL_CATEGORIES_EU,
    sequences: PROGRESSION_SEQUENCES_EU,
    capsules: CONTRAST_CAPSULES_EU,
    retry: SEM_RETRY_EU,
    sessionDone: SEM_SESSION_DONE_EU,
    order: SEM_ORDER_EU,
  })) addEu(l.style, l.text, 'expansion');

  // Audición y Lenguaje (+ TEA/Dislexia) en euskera: se locuta con HiTZ igual
  // que la base es con Sharvard.
  for (const l of enumerateExerciseSpeechFor({
    db: dbForLocale('eu'),
    variants: variantsForLocale('eu'),
    fixed: EXERCISE_FIXED_LINES_EU,
    pluralOne: (p) => pluralOneLabelFor('eu', p),
    pluralMany: (p) => pluralManyLabelFor('eu', p),
  })) addEu(l.style, l.text, 'ejercicios');

  // ========================= INGLÉS DE EE. UU. (en) =========================
  // Plan en-US, Fase 4: se sintetiza con la voz neuronal Piper `en_US`
  // (scripts/generate-voice-assets.py, VOICES['en']).
  //
  // Espejo exacto del bloque vasco (EN-3.8): el corpus enumera el 100 % de lo
  // que la app dice en `en-US`, que es la condición para que la variedad hable
  // con voz neuronal de principio a fin y no salte a la voz del sistema a
  // media sesión.
  const addEn = mkAdd('en');

  for (const p of MINIMAL_PAIRS_EN) {
    addEn('child', pairIntroEn(p.target, p.foil, p.prompt), 'pares/intro');
    addEn('child', p.prompt, 'pares/prompt');
    addEn('child', p.onTarget.say, 'pares/celebracion');
    addEn('child', p.onFoil.say, 'pares/correccion');
    addEn('child', pairRetryEn(p.target), 'pares/retry');
    addEn('slow', p.target.toLowerCase(), 'pares/modelado');
    addEn('child', roleswapParentSaidEn(p.target), 'pares/roleswap');
    addEn('child', roleswapParentSaidEn(p.foil), 'pares/roleswap');
  }

  for (const c of TPR_CAPSULES_EN) for (const cmd of c.commands) addEn('child', cmd.text, 'tpr');
  for (const r of ROUTINE_ROUTES_EN) for (const cmd of r.commands) addEn('clinical', cmd.text, 'rutas');

  for (const l of enumerateSemanticSpeechFor({
    scenarios: DAILY_SCENARIOS_EN,
    categories: LEXICAL_CATEGORIES_EN,
    sequences: PROGRESSION_SEQUENCES_EN,
    capsules: CONTRAST_CAPSULES_EN,
    retry: SEM_RETRY_EN,
    sessionDone: SEM_SESSION_DONE_EN,
    order: SEM_ORDER_EN,
  })) addEn(l.style, l.text, 'expansion');

  for (const l of enumerateExerciseSpeechFor({
    db: dbForLocale('en-US'),
    variants: variantsForLocale('en-US'),
    fixed: EXERCISE_FIXED_LINES_EN,
    pluralOne: (p) => pluralOneLabelFor('en-US', p),
    pluralMany: (p) => pluralManyLabelFor('en-US', p),
  })) addEn(l.style, l.text, 'ejercicios');

  for (const t of PRAISE_BANK_EN) addEn('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK_EN) addEn('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK_EN) addEn('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK_EN) addEn('child', t, 'banco/juntos');
  for (const t of MIC_VERDICT_SAY_EN) addEn('child', t, 'ejercicios/veredicto');
  addEn('child', SESSION_CONTINUE_PHRASE_EN, 'tpr/fin');
  addEn('clinical', ROUTE_DONE_PHRASE_EN, 'rutas/fin');
  addEn('child', PAIRS_DONE_PHRASE_EN, 'pares/fin');
  addEn('child', ROLESWAP_INTRO_EN, 'pares/roleswap');
  addEn('child', ROLESWAP_NOT_HEARD_EN, 'pares/roleswap');
  addEn('child', ROLESWAP_HIT_EN, 'pares/roleswap');
  addEn('child', ROLESWAP_MISS_OTHER_EN, 'pares/roleswap');
  // La muestra de voz es la ÚNICA locución inglesa que suena hoy en la app: es
  // lo que reproduce «Test the voice» al elegir English (US) en el selector,
  // con la sesión todavía en contenido castellano (build de evaluación EN-0.9).
  addEn('child', VOICE_SAMPLE_PHRASE_EN, 'util/muestra');

  // ============================== CATALÀ (ca) ==============================
  // Pla ca-ES, fase 4: se sintetiza con la voz neuronal Piper `ca_ES`
  // (scripts/generate-voice-assets.py, VOICES['ca']).
  //
  // Espejo exacto del bloque inglés: el corpus enumera el 100 % de lo que la
  // app dice en `ca`, que es la condición para que la variedad hable con voz
  // neuronal de principio a fin y no salte a la voz del sistema a media sesión.
  const addCa = mkAdd('ca');

  for (const p of MINIMAL_PAIRS_CA) {
    addCa('child', pairIntroCa(p.target, p.foil, p.prompt), 'pares/intro');
    addCa('child', p.prompt, 'pares/prompt');
    addCa('child', p.onTarget.say, 'pares/celebracion');
    addCa('child', p.onFoil.say, 'pares/correccion');
    addCa('child', pairRetryCa(p.target), 'pares/retry');
    addCa('slow', p.target.toLowerCase(), 'pares/modelado');
    addCa('child', roleswapParentSaidCa(p.target), 'pares/roleswap');
    addCa('child', roleswapParentSaidCa(p.foil), 'pares/roleswap');
  }

  for (const c of TPR_CAPSULES_CA) for (const cmd of c.commands) addCa('child', cmd.text, 'tpr');
  for (const r of ROUTINE_ROUTES_CA) for (const cmd of r.commands) addCa('clinical', cmd.text, 'rutas');

  for (const l of enumerateSemanticSpeechFor({
    scenarios: DAILY_SCENARIOS_CA,
    categories: LEXICAL_CATEGORIES_CA,
    sequences: PROGRESSION_SEQUENCES_CA,
    capsules: CONTRAST_CAPSULES_CA,
    retry: SEM_RETRY_CA,
    sessionDone: SEM_SESSION_DONE_CA,
    order: SEM_ORDER_CA,
  })) addCa(l.style, l.text, 'expansion');

  for (const l of enumerateExerciseSpeechFor({
    db: dbForLocale('ca'),
    variants: variantsForLocale('ca'),
    fixed: EXERCISE_FIXED_LINES_CA,
    pluralOne: (p) => pluralOneLabelFor('ca', p),
    pluralMany: (p) => pluralManyLabelFor('ca', p),
  })) addCa(l.style, l.text, 'ejercicios');

  for (const t of PRAISE_BANK_CA) addCa('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK_CA) addCa('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK_CA) addCa('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK_CA) addCa('child', t, 'banco/juntos');
  for (const t of MIC_VERDICT_SAY_CA) addCa('child', t, 'ejercicios/veredicto');
  addCa('child', SESSION_CONTINUE_PHRASE_CA, 'tpr/fin');
  addCa('clinical', ROUTE_DONE_PHRASE_CA, 'rutas/fin');
  addCa('child', PAIRS_DONE_PHRASE_CA, 'pares/fin');
  addCa('child', ROLESWAP_INTRO_CA, 'pares/roleswap');
  addCa('child', ROLESWAP_NOT_HEARD_CA, 'pares/roleswap');
  addCa('child', ROLESWAP_HIT_CA, 'pares/roleswap');
  addCa('child', ROLESWAP_MISS_OTHER_CA, 'pares/roleswap');
  addCa('child', VOICE_SAMPLE_PHRASE_CA, 'util/muestra');

  // ===================== PIZARRA MÁGICA (escritura) =====================
  // Los tres elogios que locuta la pizarra, en las cinco variedades. Los
  // títulos y las consignas de cada trazo se LEEN en pantalla, no se pronuncian;
  // si algún día se locutan, entran aquí y se resintetizan.
  for (const t of WRITING_PRAISE) add('child', t, 'escritura/elogio');
  for (const t of WRITING_PRAISE_GL) addGl('child', t, 'escritura/elogio');
  for (const t of WRITING_PRAISE_EU) addEu('child', t, 'escritura/elogio');
  for (const t of WRITING_PRAISE_EN) addEn('child', t, 'escritura/elogio');
  for (const t of WRITING_PRAISE_CA) addCa('child', t, 'escritura/elogio');

  // El modelo sonoro de la letra: lo que suena al pulsar «Oír la letra», que es
  // `speakWordSlow(phoneme)` → estilo 'slow', el mismo con que se modela la
  // palabra objetivo en Pares Mínimos.
  //
  // No estaba enumerado. Con cuatro letras la grieta pasaba desapercibida —b, d,
  // p y m se oían con la voz del sistema—; con doce, el botón que sostiene el
  // ejercicio anti-inversión sonaba a robot en más de la mitad de la pizarra, y
  // en galego y euskera perdía Celtia e ILENIA en silencio.
  //
  // El texto es la letra TAL CUAL la manda la pantalla, no su nombre escrito
  // («b», no «be»): así el id resuelve, y cada variedad sintetiza el nombre de
  // esa letra con su propia voz y su propia fonética, que es justo lo que un
  // niño de esa variedad tiene que oír. Se recorre el banco en vez de listar las
  // letras, para que una letra nueva entre en el corpus sin acordarse de nada.
  // Los lazos no entran: un lazo no tiene letra y su botón ya no se ofrece.
  // ===================== ESPAÑOL DOMINICANO (es-DO) =====================
  // Bancos dominicanos (Quisqueya Habla · guía QH-0.2): pares mínimos,
  // expansión semántica y ejercicios con overrides es-DO.
  const addDo = mkAdd('es-DO');

  for (const p of MINIMAL_PAIRS_ESDO) {
    addDo('child', `Esta es ${p.target}. Y esta es ${p.foil}. ${p.prompt}`, 'pares/intro');
    addDo('child', p.prompt, 'pares/prompt');
    addDo('child', p.onTarget.say, 'pares/celebracion');
    addDo('child', p.onFoil.say, 'pares/correccion');
    addDo('child', `¡Otra vez! Di: ${p.target}.`, 'pares/retry');
    addDo('slow', p.target.toLowerCase(), 'pares/modelado');
    addDo('child', roleswapParentSaid(p.target), 'pares/roleswap');
    addDo('child', roleswapParentSaid(p.foil), 'pares/roleswap');
  }
  addDo('child', '¡Sesión de pares completada! ¡Choca esos cinco con papá!', 'pares/fin');
  addDo('child', ROLESWAP_INTRO, 'pares/roleswap');
  addDo('child', ROLESWAP_NOT_HEARD, 'pares/roleswap');
  addDo('child', ROLESWAP_HIT, 'pares/roleswap');
  addDo('child', ROLESWAP_MISS_OTHER, 'pares/roleswap');

  for (const c of TPR_CAPSULES) for (const cmd of c.commands) addDo('child', cmd.text, 'tpr');
  addDo('child', SESSION_CONTINUE_PHRASE, 'tpr/fin');
  for (const r of ROUTINE_ROUTES) for (const cmd of r.commands) addDo('clinical', cmd.text, 'rutas');
  addDo('clinical', ROUTE_DONE_PHRASE, 'rutas/fin');

  for (const t of PRAISE_BANK) addDo('child', t, 'banco/elogio');
  for (const t of ALMOST_BANK) addDo('child', t, 'banco/casi');
  for (const t of NO_HEAR_BANK) addDo('child', t, 'banco/no-oido');
  for (const t of TOGETHER_BANK) addDo('child', t, 'banco/juntos');
  addDo('child', VOICE_SAMPLE_PHRASE, 'util/muestra');

  for (const l of enumerateSemanticSpeechFor({
    scenarios: DAILY_SCENARIOS_ESDO,
    categories: LEXICAL_CATEGORIES_ESDO,
    sequences: PROGRESSION_SEQUENCES_ESDO,
    capsules: CONTRAST_CAPSULES_ESDO,
    retry: (label: string) => `¡Otra vez! Di: ${label}.`,
    sessionDone: '¡Sesión completada! ¡Choca esos cinco!',
    order: SEM_ORDER_ESDO,
  })) addDo(l.style, l.text, 'expansion');

  const fixedEsDo: VoiceLine[] = [
    ...MIC_VERDICT_SAY.map((t): VoiceLine => ({ style: 'child', text: t })),
    { style: 'child', text: TOUCH_IMAGE_HINT },
    ...EMO.map((e): VoiceLine => ({ style: 'child', text: e.label })),
    { style: 'child', text: SESSION_DONE_LEAD },
    { style: 'child', text: PLURAL_HINT },
    { style: 'tutor', text: emotionPromptFor('es', EMO) },
  ];
  for (const l of enumerateExerciseSpeechFor({
    db: dbForLocale('es-DO'),
    variants: variantsForLocale('es-DO'),
    fixed: fixedEsDo,
    pluralOne: (p) => pluralOneLabelFor('es-DO', p),
    pluralMany: (p) => pluralManyLabelFor('es-DO', p),
  })) addDo(l.style, l.text, 'ejercicios');

  for (const t of WRITING_PRAISE) addDo('child', t, 'escritura/elogio');

  for (const it of WRITING_EXERCISES) {
    if (it.category !== 'critical') continue;
    const cue = it.phoneme.toLowerCase();
    add('slow', cue, 'escritura/letra');
    addGl('slow', cue, 'escritura/letra');
    addEu('slow', cue, 'escritura/letra');
    addEn('slow', cue, 'escritura/letra');
    addCa('slow', cue, 'escritura/letra');
    addDo('slow', cue, 'escritura/letra');
  }

  // Modo aula: las tres frases fijas de Lúa en la sesión (src/ValeriaAula/aulaVoz.ts),
  // en la lengua de trabajo del alumno. El alias del alumno NO se locuta: ningún
  // nombre elegido por el docente puede tener audio pregenerado.
  const AULA_UI: Array<[VoiceLang, typeof UI_ES]> = [['es', UI_ES], ['gl', UI_GL], ['en', UI_EN], ['ca', UI_CA]];
  for (const [lang, ui] of AULA_UI) {
    const addL = mkAdd(lang);
    addL('child', ui.aula.sayTurn, 'aula/lua');
    addL('child', ui.aula.sayChange, 'aula/lua');
    addL('child', ui.aula.sayAula, 'aula/lua');
  }

  // ============== RA · pegatinas vivas: la palabra de cada dibujo ==============
  // Si la locución ya existe (mismo texto, estilo e idioma) se reutiliza su id.
  for (const lang of ['es', 'en', 'ca', 'gl'] as const) {
    const addS = mkAdd(lang);
    for (const s of AR_STICKERS) addS('child', arStickerWord(s.picto, lang), 'ar/pegatina');
  }

  return Array.from(entries.values());
}
