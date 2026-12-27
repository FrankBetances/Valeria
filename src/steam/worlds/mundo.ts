// Monta el mundo de un set de Construye con Lúa v2.0 a partir de su ficha.
// El título, la historia y los momentos (nombre y cara de Lúa) son los de las
// escenas de RA, arSetActivities.ts: un set tiene una sola versión de cada cosa.
// El reto n va a la franja de edad n (CHALLENGE_LADDER).
import type { PICTO_KEYS } from '../../ValeriaPixelArt';
import { AR_SET_ACTIVITIES } from '../arSetActivities';
import {
  CHALLENGE_LADDER,
  type ChallengeNumber,
  type HapticPattern,
  type LightPattern,
  type SkillAxis,
  type SpatialCategory,
  type SteamWorldId,
  type WorldEventId,
  type WorldEventSpec,
  type WorldManifest,
} from '../types';
import { a, type Line } from './retos';

export interface Momento {
  readonly category: SpatialCategory;
  readonly picto?: (typeof PICTO_KEYS)[number];
  readonly light?: LightPattern;
  readonly haptic?: HapticPattern;
  /** Se escucha o se contesta: Lúa se queda sin luz ni vibración. */
  readonly turn?: 'verbal';
  /** Lo que oye y hace el niño, en inglés. */
  readonly tpr: string;
  readonly childAction: Line;
  /** Las palabras que sirven en ese momento, para el adulto. */
  readonly adultHint: Line;
}

export interface Reto {
  readonly title: Line;
  readonly minutes: number;
  readonly axes: SkillAxis[];
  readonly events: WorldEventId[];
  /** Lo que hace el adulto antes de hablar. */
  readonly mira: Line;
  readonly pregunta: Line;
  /** Reto 1 de la ficha para esta edad. */
  readonly hacer: Line;
  readonly como: Line;
  readonly pista1: Line;
  readonly pista2: Line;
  /** Reto 2 de la ficha para esta edad. */
  readonly montar: Line;
  readonly yEnCasa: Line;
  readonly logro: Line;
}

export interface Mundo {
  readonly id: SteamWorldId;
  readonly phenomenon: Line;
  readonly closing: Line;
  readonly stand?: WorldManifest['tabletStandSpec'];
  readonly storyId: string;
  readonly songIds: string[];
  readonly gameIds: string[];
  readonly links: readonly {
    readonly route: WorldManifest['tabletopPracticeLinks'][number]['route'];
    readonly blockParam?: WorldManifest['tabletopPracticeLinks'][number]['blockParam'];
    readonly connectionReason: Line;
  }[];
  readonly events: Readonly<Record<WorldEventId, Momento>>;
  readonly retos: readonly [Reto, Reto, Reto, Reto, Reto];
}

// Qué anotar, según lo que más se mueve en el reto. En los dos primeros peldaños
// todavía no se espera que hable: se mira cómo se comunica.
const ANOTA: Record<SkillAxis, readonly [hasta3: Line, desde3: Line]> = {
  interaction_pragmatics: [
    ['Anota cómo te pide que siga: con la mirada, con la mano, con un sonido o con una palabra.', 'Note how they ask you to go on: with a look, a hand, a sound or a word.', 'Anota com et demana que continuïs: amb la mirada, amb la mà, amb un so o amb una paraula.', 'Anota como che pide que sigas: coa mirada, coa man, cun son ou cunha palabra.'],
    ['Anota quién empieza cada turno y si espera tu respuesta.', 'Note who starts each turn and whether they wait for your answer.', 'Anota qui comença cada torn i si espera la teva resposta.', 'Anota quen comeza cada quenda e se agarda a túa resposta.'],
  ],
  auditory_perception: [
    ['Anota si se para o se gira cuando algo suena, y desde qué lado.', 'Note whether they stop or turn when something sounds, and from which side.', 'Anota si s’atura o es gira quan alguna cosa sona, i des de quin costat.', 'Anota se para ou se vira cando algo soa, e desde que lado.'],
    ['Anota qué sonidos distingue sin mirar y cuáles pide otra vez.', 'Note which sounds they tell apart without looking and which they ask for again.', 'Anota quins sons distingeix sense mirar i quins demana una altra vegada.', 'Anota que sons distingue sen mirar e cales pide outra vez.'],
  ],
  phonology_speech: [
    ['Anota los sonidos que copia o se inventa mientras juega.', 'Note the sounds they copy or make up while playing.', 'Anota els sons que copia o s’inventa mentre juga.', 'Anota os sons que copia ou inventa mentres xoga.'],
    ['Anota si distingue largo y corto, y en cuántos trozos parte las palabras.', 'Note whether they tell long from short, and how many parts they split words into.', 'Anota si distingeix llarg i curt, i en quants trossos parteix les paraules.', 'Anota se distingue longo e curto, e en cantos anacos parte as palabras.'],
  ],
  lexicon_semantics: [
    ['Anota las palabras que dice, tal como las dice, y las que entiende sin decirlas.', 'Note the words they say, just as they say them, and those they understand without saying.', 'Anota les paraules que diu, tal com les diu, i les que entén sense dir-les.', 'Anota as palabras que di, tal como as di, e as que entende sen dicilas.'],
    ['Anota qué palabras nuevas usa y si las vuelve a usar en otro momento.', 'Note which new words they use and whether they use them again later.', 'Anota quines paraules noves fa servir i si les torna a fer servir en un altre moment.', 'Anota que palabras novas usa e se as volve usar noutro momento.'],
  ],
  morphosyntax_narrative: [
    ['Anota si junta un gesto con una palabra, o dos palabras.', 'Note whether they join a gesture with a word, or two words.', 'Anota si ajunta un gest amb una paraula, o dues paraules.', 'Anota se xunta un xesto cunha palabra, ou dúas palabras.'],
    ['Anota una frase suya, entera y sin corregir, y con qué palabra une un paso con otro.', 'Note one of their sentences, whole and uncorrected, and which word links one step to the next.', 'Anota una frase seva, sencera i sense corregir, i amb quina paraula uneix un pas amb l’altre.', 'Anota unha frase súa, enteira e sen corrixir, e con que palabra une un paso co outro.'],
  ],
  sensory_regulation: [
    ['Anota qué le gusta tocar, qué aparta y cuándo pide parar.', 'Note what they like to touch, what they push away and when they ask to stop.', 'Anota què li agrada tocar, què aparta i quan demana parar.', 'Anota que lle gusta tocar, que aparta e cando pide parar.'],
    ['Anota cómo cambia la fuerza o la velocidad, y qué hace cuando algo le molesta.', 'Note how they change strength or speed, and what they do when something bothers them.', 'Anota com canvia la força o la velocitat, i què fa quan alguna cosa el molesta.', 'Anota como cambia a forza ou a velocidade, e que fai cando algo lle molesta.'],
  ],
  graphomotor: [
    ['Anota con qué mano empieza y si sigue el camino con el dedo.', 'Note which hand they start with and whether they follow the path with a finger.', 'Anota amb quina mà comença i si segueix el camí amb el dit.', 'Anota con que man comeza e se segue o camiño co dedo.'],
    ['Anota si lo dibujado se parece a lo que monta, y cómo lo explica.', 'Note whether the drawing matches what they build, and how they explain it.', 'Anota si el que dibuixa s’assembla al que munta, i com ho explica.', 'Anota se o debuxado se parece ao que monta, e como o explica.'],
  ],
};

const juntas = (x: Line, y: Line): Line => [`${x[0]} ${y[0]}`, `${x[1]} ${y[1]}`, `${x[2]} ${y[2]}`, `${x[3]} ${y[3]}`];

export function mundo(d: Mundo): WorldManifest {
  const set = AR_SET_ACTIVITIES.find((s) => s.id === d.id);
  if (!set) throw new Error(`${d.id}: no está en arSetActivities.`);
  const events = Object.entries(d.events).map(([id, m]): WorldEventSpec => {
    const scene = set.events.find((e) => e.id === id);
    if (!scene) throw new Error(`${id}: no está en la escena de ${d.id}.`);
    return {
      id: id as WorldEventId,
      title: scene.title,
      childAction: a(m.childAction),
      methods: scene.auto ? ['marker', 'adult_tap'] : ['adult_tap'],
      turn: m.turn ?? 'motor',
      reaction: {
        expression: scene.expression,
        mood: scene.mood,
        pictoKey: m.picto,
        light: m.light ?? 'APAGADO',
        haptic: m.haptic ?? 'APAGADO',
      },
      word: { englishTpr: m.tpr, adultHint: a(m.adultHint), spatialCategory: m.category },
    };
  });
  return {
    id: d.id,
    title: set.title,
    phenomenon: a(d.phenomenon),
    tabletStandSpec: d.stand ?? { heightCm: 22, tiltDeg: 55, cameraMode: 'rear_tabletop' },
    events,
    challenges: d.retos.map((r, i) => {
      const n = (i + 1) as ChallengeNumber;
      return {
        id: `${d.id}-C${n}`,
        number: n,
        title: a(r.title),
        ...CHALLENGE_LADDER[n],
        estimatedMinutes: r.minutes,
        skillAxes: r.axes,
        targetEvents: r.events,
        cycle: {
          observa: { phenomenonTrigger: a(r.mira), socraticQuestion: a(r.pregunta), mandatorySilenceSec: 5 },
          experimenta: { adultStepByStep: a(juntas(r.hacer, r.como)), hints: { level1Socratic: a(r.pista1), level2PhysicalModel: a(r.pista2) } },
          construye: { tangibleMakeChallenge: a(r.montar), transferQuestion: a(r.yEnCasa) },
        },
        achievementCriterion: a(r.logro),
        qualitativeObservation: a(ANOTA[r.axes[0]][n < 3 ? 0 : 1]),
      };
    }),
    warmupLinks: { songIds: d.songIds, gameIds: d.gameIds },
    story: { storyId: d.storyId, anticipationMicroStory: set.summary, closingMicroStory: a(d.closing) },
    tabletopPracticeLinks: d.links.map((l) => ({ ...l, connectionReason: a(l.connectionReason) })),
    academyCapsuleId: `STEAM-${d.id}`,
  };
}
