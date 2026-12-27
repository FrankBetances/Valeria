// Contratos del motor STEAM (T0-B).
// AdultText: lo que lee el adulto (UiLang: es, en, ca, gl).
// ChildSpeechMap: lo que oye el niño (Locale: es, gl, eu, es-DO, en-US, ca).
// Mundos S0–S14: los quince sets v2.0 de Construye con Lúa.
import type { Locale } from '../valeriaLocale';
import type { UiLang } from '../valeriaUiLang';

export type AdultText = Record<UiLang, string>;
export type ChildSpeechMap = Record<Locale, string>;

/** Orden del contrato: es, gl, eu, es-DO, en-US, ca. El conjunto es `Locale`. */
export const CHILD_SPEECH_LOCALES = ['es', 'gl', 'eu', 'es-DO', 'en-US', 'ca'] as const satisfies readonly Locale[];
type ChildSpeechLocalesExact = Exclude<Locale, (typeof CHILD_SPEECH_LOCALES)[number]> extends never ? true : never;
export const childSpeechLocalesExact: ChildSpeechLocalesExact = true;

export const ADULT_UI_LANGS = ['es', 'en', 'ca', 'gl'] as const satisfies readonly UiLang[];
type AdultUiLangsExact = Exclude<UiLang, (typeof ADULT_UI_LANGS)[number]> extends never ? true : never;
export const adultUiLangsExact: AdultUiLangsExact = true;

export type NeuroStage = 'I1' | 'I2' | 'I3' | 'I4' | 'I5';

export type DetectionMethod =
  | 'marker'
  | 'occlusion'
  | 'hand'
  | 'face'
  | 'tracked_object'
  | 'adult_tap';

export type SpatialCategory =
  | 'dimensions'
  | 'shapes'
  | 'position'
  | 'orientation'
  | 'quantity'
  | 'deictics'
  | 'properties'
  | 'pattern';

export type SkillAxis =
  | 'auditory_perception'
  | 'phonology_speech'
  | 'lexicon_semantics'
  | 'morphosyntax_narrative'
  | 'interaction_pragmatics'
  | 'sensory_regulation'
  | 'graphomotor';

export type AdaptationProfileId =
  | 'hearing_ic'
  | 'autism_tea'
  | 'dyslexia'
  | 'speech_motricity';

export type LuaSemanticExpression =
  | 'neutra'
  | 'atenta'
  | 'escucha'
  | 'animo'
  | 'espera_serena'
  | 'impulso'
  | 'calma'
  | 'alegre'
  | 'ternura'
  | 'gratitud'
  | 'alivio'
  | 'esperanza'
  | 'orgullo'
  | 'expectante'
  | 'curiosa'
  | 'diversion'
  | 'sorpresa_inclinada'
  | 'celebra_corta'
  | 'celebra_nivel'
  | 'celebra_exito'
  | 'descanso_lejos';

export type LightPattern =
  | 'APAGADO'
  | 'DIR_DELANTE'
  | 'DIR_IZQ'
  | 'DIR_DCHA'
  | 'TENUE_CUATRO'
  | 'LADO_RAMPA'
  | 'LADO_SOL';

export type HapticPattern =
  | 'APAGADO'
  | 'CELEBRA_CORTO'
  | 'METRONOMO_LENTO'
  | 'RONRONEO';

/**
 * Modalidad de RA (PLAN-INTEGRACION-AR-LUA-CONSTRUYE v3.0 §2.1). En los retos
 * de los mundos no se elige: SET_WITH_LUA es SET_SOLO con Lúa enlazada. LUA_SOLO son
 * las actividades sin set.
 */
export type SteamArMode = 'LUA_SOLO' | 'SET_SOLO' | 'SET_WITH_LUA';

/** Los quince sets v2.0 de Construye con Lúa, en su orden. */
export const STEAM_WORLD_ORDER = ['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14'] as const;
export type SteamWorldId = (typeof STEAM_WORLD_ORDER)[number];

export type WorldEventId = `S${number}.${string}`;
export type WorldChallengeId = `${SteamWorldId}-C${1 | 2 | 3 | 4 | 5}`;
export type ChallengeNumber = 1 | 2 | 3 | 4 | 5;
export type AgeBand = '0-2' | '2-3' | '3-4' | '4-5' | '5-6';

/**
 * Calibración madurativa (plan §0.2 G6, concretada en v2.1): el reto n va a la
 * franja n y al estadio In. Una sola escala, sin solapes.
 */
export const CHALLENGE_LADDER: Record<ChallengeNumber, { ageBand: AgeBand; neuroStage: NeuroStage }> = {
  1: { ageBand: '0-2', neuroStage: 'I1' },
  2: { ageBand: '2-3', neuroStage: 'I2' },
  3: { ageBand: '3-4', neuroStage: 'I3' },
  4: { ageBand: '4-5', neuroStage: 'I4' },
  5: { ageBand: '5-6', neuroStage: 'I5' },
};

export interface Observation {
  method: DetectionMethod;
  markerId?: number;
  pieceCode?: string;
  positionSlot?: number;
  angleDeg?: number;
  velocity?: number;
  durationMs?: number;
  ratio?: number;
  tMs: number;
}

export interface WorldEventSpec {
  id: WorldEventId;
  title: AdultText;
  childAction: AdultText;
  /** El validador exige que `adult_tap` esté en esta lista. */
  methods: DetectionMethod[];
  /** En `verbal`, light y haptic tienen que ser `APAGADO`. */
  turn: 'motor' | 'verbal';
  /** Si es true, light y haptic tienen que ser `APAGADO`. */
  isErrorOrBlockedState?: boolean;
  pauseBeforeReactionMs?: number;
  reaction: {
    expression: LuaSemanticExpression;
    /** Si está, la cara de Lúa es la de este ánimo (MOOD) y no la de `expression`. */
    mood?: 0 | 1 | 2 | 3 | 4;
    pictoKey?: string;
    awardFamily?: number;
    light: LightPattern;
    haptic: HapticPattern;
    screenOverlay?: 'NONE' | 'PROGRESS_RING' | 'VISUAL_METRONOME';
  };
  word: {
    englishTpr?: string;
    adultHint: AdultText;
    spatialCategory: SpatialCategory;
  };
}

export interface TripartiteCycle {
  observa: {
    phenomenonTrigger: AdultText;
    socraticQuestion: AdultText;
    mandatorySilenceSec: 5;
  };
  experimenta: {
    adultStepByStep: AdultText;
    hints: {
      level1Socratic: AdultText;
      level2PhysicalModel: AdultText;
    };
  };
  construye: {
    tangibleMakeChallenge: AdultText;
    transferQuestion: AdultText;
  };
}

export interface WorldChallengeSpec {
  id: WorldChallengeId;
  number: ChallengeNumber;
  title: AdultText;
  ageBand: AgeBand;
  neuroStage: NeuroStage;
  estimatedMinutes: number;
  skillAxes: SkillAxis[];
  targetEvents: WorldEventId[];
  cycle: TripartiteCycle;
  achievementCriterion: AdultText;
  qualitativeObservation: AdultText;
}

export interface WorldManifest {
  id: SteamWorldId;
  title: AdultText;
  phenomenon: AdultText;
  tabletStandSpec: {
    heightCm: number;
    tiltDeg: number;
    cameraMode: 'rear_tabletop' | 'front_praxias_only' | 'none_adult_tap';
  };
  events: WorldEventSpec[];
  challenges: WorldChallengeSpec[];
  warmupLinks: {
    songIds: string[];
    gameIds: string[];
  };
  story: {
    storyId?: string;
    anticipationMicroStory: AdultText;
    closingMicroStory: AdultText;
  };
  tabletopPracticeLinks: {
    route: 'SensoryBlockList' | 'MinimalPairs' | 'SemanticExpansion' | 'Writing' | 'BlockList';
    blockParam?: 'audicion' | 'lenguaje' | 'tea' | 'dislexia';
    connectionReason: AdultText;
  }[];
  academyCapsuleId: string;
}
