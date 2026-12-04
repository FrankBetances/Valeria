// ============================================================================
// Valeria+ · Pantalla de Expansión Semántica / Progresión Léxica (V2.0)
// Convierte los datos de valeriaSemanticExpansion.ts en un juego de voz con
// anclaje físico. El trabajo semántico no es memorizar palabras: es unir el
// símbolo (imagen + audio) con el mundo real del niño a través del cuerpo.
//
// Tres modos de práctica sobre un reproductor común de "pasos":
//   · ESCENARIOS  → 5 rutinas diarias (mañana, comida, parque, baño, dormir).
//   · PROGRESIÓN  → 7 secuencias que suben Onomatopeya → Sustantivo → Verbo → Adjetivo.
//   · CONTRASTES  → 6 cápsulas TPR de pares con DOS vueltas evaluadas
//                   (grande/pequeño, abrir/cerrar, frío/caliente…).
//
// Flujo por paso:
//   CONSIGNA (TTS) → ESCUCHA (STT, si hay micro) → VEREDICTO → ACCIÓN FÍSICA
//                  del adulto (parent_tpr_action) → continuar.
// Evaluación con matchExpected(): la palabra objetivo y sus aproximaciones
// fonéticas de la edad valen por igual. Sin micrófono (Expo Go/web) el adulto
// hace de juez con botones. Cada paso premia con estrellas (3 al primer intento,
// 2 tras repetir, 1 en imitación asistida) y la sesión se registra en el
// historial + gamificación, igual que los demás ejercicios.
// Protocolo completo: docs/protocolo-expansion-semantica.md
// ============================================================================
import { Celebration } from './ui/Celebration';
import { ReactiveTile } from './ui/ReactiveTile';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Animated, Easing, Switch, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { V, STORAGE_KEYS } from './valeriaTheme';
import { readEncryptedJSON, writeEncryptedJSON } from './valeriaCrypto';
import { useActiveTimeMonitor } from './valeriaActiveTimeMonitor';
import { appendSessionHistory } from './valeriaPatients';
import { useT, UiStrings } from './i18n';
import { ProUnlockPill, ProPinModal } from './ValeriaProPin';
import { registerSession, SessionReward } from './valeriaGamification';
import { logStimulation } from './valeriaFollowUp';
import { ValeriaCaregiverVoiceCard } from './ValeriaCaregiverVoiceCard';
import { playHomeOrFallback, stopCaregiverPlayback } from './valeriaCaregiverVoice';
import { luaSessionReward, cancelSessionReward } from './valeriaLuaSession';
import { markBlockCompleted, trackListenStart, trackListenNoMatch } from './valeriaTelemetry';
import {
  speakToChild, speakPhraseSlow, stopSpeaking,
  asrSupported, startListening, stopListening, releaseListening, matchExpected,
  praisePhrase, almostPhrase, noHearPhrase, togetherPhrase,
} from './valeriaVoice';
import { SpeakButton, TurnPhaseStrip } from './ValeriaVoiceUI';
import { FichaVisual } from './ValeriaPictograms';
import {
  DifficultyLevel,
} from './valeriaSemanticExpansion';
import { semanticFor, SemanticBank } from './valeriaSemanticBanks';
import { getUiLang } from './valeriaUiLang';
import { getLocale } from './valeriaLocale';
import { getAutoRecordPref, setAutoRecordPref } from './valeriaRecordingPref';
import { BlockIcon } from './ValeriaBlockIcons';
import { CatPixel } from './ValeriaCatPixel';
import { PixelAward, streakTier } from './ValeriaPixelAwards';
import { ValeriaGameStrip } from './ValeriaGameStrip';
import { ScreenHeader } from './ui/ScreenHeader';
import { PlayButton } from './ui/PlayButton';
import { ValeriaAwardsSheet } from './ValeriaAwardsSheet';
import { loadGame, GameState } from './valeriaGamification';
import { FONT } from './ui/fonts';
import { notify } from './ui/notify';
import { useActiveAulaSupports } from './ValeriaAula/aulaSession';

// Un "paso" genérico: la unidad que el reproductor sabe locutar y evaluar.
// Escenarios, progresiones y contrastes se aplanan a esta forma común.
interface PracticeStep {
  kicker: string;        // etiqueta superior (SUSTANTIVO, FASE 1 · ONOMATOPEYA, CONTRASTE…)
  emoji: string;
  pictogram?: string;    // clave del pictograma propio (ES-09); ausente → emoji
  label: string;         // palabra objetivo mostrada
  visualPrompt: string;  // descripción del asset (guía para el adulto/diseñador)
  tts: string;           // consigna a locutar
  expected: string[];    // strings válidos para el STT
  actionKicker: string;  // encabezado de la tarjeta de acción física
  action: string;        // parent_tpr_action del paso
  // ES-12 (DC-3): las cápsulas de contraste hacen DOS vueltas de distinta
  // naturaleza — la primera evalúa COMPRENSIÓN (el niño toca la imagen correcta
  // entre las dos, que ya estaban en el dato) y la segunda PRODUCCIÓN (la dice).
  // El resto de bloques solo produce, así que 'produccion' es el valor por defecto.
  mode?: 'comprension' | 'produccion' | 'ordenar';
  // ES-07 · solo en el paso de ordenar: los pasos de la rutina EN SU ORDEN
  // correcto. La pantalla los baraja; el orden de este array es la respuesta.
  routine?: { label: string; emoji: string; pictogram?: string }[];
  choices?: { label: string; emoji: string; pictogram?: string }[]; // solo en comprensión: las dos opciones
  answerLabel?: string;                          // cuál de las dos es la correcta
}

interface Session {
  kind: 'scenario' | 'category' | 'sequence' | 'contrast';
  title: string;
  code: string;
  steps: PracticeStep[];
  // ES-11 · Material que el adulto tiene que preparar ANTES de empezar. Solo
  // las cápsulas de contraste lo declaran: son las que piden objetos concretos
  // («dos cucharas iguales, una limpia y otra sucia»). En escenarios y
  // progresiones la antesala explica la dinámica con las acciones ya escritas
  // de cada paso, sin inventar prosa nueva.
  setup?: string;
}

// ---- Constructores: datos → sesión de pasos --------------------------------
// Reciben el banco de la variedad activa (es/gl base, es-DO dominicano) para no
// acoplarse a un contenido concreto: la pantalla es la misma, cambian los datos.
// ES-07 (ACOPROS, 3.ª ronda) · Una rutina se trabaja en dos tiempos con un
// único objetivo: primero ORDENAR sus cuatro pasos (comprensión de la
// secuencia) y después DECIR cada paso en ese orden (producción).
const scenarioSession = (bank: SemanticBank, id: string, t: UiStrings): Session => {
  const sc = bank.scenarios.find((s) => s.id === id)!;
  const ordenar: PracticeStep = {
    kicker: t.semantic.orderKicker,
    emoji: sc.icon, label: sc.title,
    visualPrompt: sc.subtitle,
    tts: bank.order.prompt, expected: [],
    actionKicker: t.semantic.actionKickerAdult, action: bank.order.action,
    mode: 'ordenar',
    routine: sc.items.map((it) => ({ label: it.label, emoji: it.emoji, pictogram: it.pictogram })),
  };
  return {
    kind: 'scenario', title: sc.title, code: sc.title,
    steps: [ordenar, ...sc.items.map((it, i) => ({
      kicker: t.semantic.routineStep(i + 1, sc.items.length),
      // La clave del pictograma viaja SIEMPRE con el paso. Olvidarla aquí no
      // dejaba la ficha vacía —caía al emoji— pero convertía el fallback en la
      // norma: fuera del castellano no hay red de rescate por palabra
      // («eskuila», «xaboia» no están en el registro), así que en euskera y
      // galego la ficha acababa mostrando emoji de Unicode 13/14 que muchos
      // Android pintan como cuadro vacío, y algún emoji que contradecía al
      // dato (el escenario de mañana ilustraba «garbi» con una cuchara 🥄).
      emoji: it.emoji, label: it.label, pictogram: it.pictogram,
      visualPrompt: it.visual_prompt,
      tts: it.tts_string, expected: it.stt_expected_array,
      actionKicker: t.semantic.actionKickerAdult, action: it.parent_tpr_action,
    }))],
  };
};

// Baraja que nunca devuelve el orden correcto: una rutina que ya aparece
// ordenada no se ordena, se toca de izquierda a derecha.
const shuffledOrder = (n: number): number[] => {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let tries = 0; tries < 20; tries++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    if (idx.some((v, i) => v !== i)) return idx;
  }
  return idx.reverse();
};

// DC-1 opción C · ES-08: los ítems se practican de menos a más difícil, y el
// logopeda puede recortar el nivel máximo desde el PIN profesional. Con el tope
// en 1, la primera sesión de una categoría solo presenta lo más familiar, que
// es el criterio de aceptación literal de ES-08.
const categorySession = (bank: SemanticBank, id: string, maxLevel: DifficultyLevel, t: UiStrings): Session => {
  const ct = bank.categories.find((c) => c.id === id)!;
  const items = ct.items.filter((it) => (it.difficulty ?? 1) <= maxLevel);
  return {
    kind: 'category', title: ct.title, code: ct.id,
    steps: items.map((it) => ({
      kicker: t.semantic.difficultyLabel(it.difficulty ?? 1).toUpperCase(),
      emoji: it.emoji, label: it.label, pictogram: it.pictogram,
      visualPrompt: it.visual_prompt,
      tts: it.tts_string, expected: it.stt_expected_array,
      actionKicker: t.semantic.actionKickerAdult, action: it.parent_tpr_action,
    })),
  };
};

const sequenceSession = (bank: SemanticBank, id: string, t: UiStrings): Session => {
  const sq = bank.sequences.find((s) => s.id === id)!;
  return {
    kind: 'sequence', title: sq.theme, code: sq.theme,
    steps: sq.phases.map((ph) => ({
      kicker: t.semantic.phaseLabel(ph.kind).toUpperCase(),
      // Misma regla que en los escenarios: la clave la declara el dato, la
      // pantalla solo la transporta.
      emoji: ph.emoji, label: ph.label, pictogram: ph.pictogram,
      visualPrompt: ph.visual_prompt,
      tts: ph.tts_string, expected: ph.stt_expected_array,
      actionKicker: t.semantic.actionKickerTpr, action: ph.parent_tpr_action,
    })),
  };
};

const contrastSession = (bank: SemanticBank, id: string, t: UiStrings): Session => {
  const cp = bank.capsules.find((c) => c.id === id)!;
  return {
    kind: 'contrast', title: `${cp.pair[0]} / ${cp.pair[1]}`, code: cp.code,
    setup: cp.physical_setup,
    steps: cp.rounds.map((r, i) => ({
      kicker: `${cp.kind === 'adjetivos' ? t.semantic.capsuleKickerAdj : t.semantic.capsuleKickerVerb}`
        + ` · ${i === 0 ? t.semantic.capsuleRound1 : t.semantic.capsuleRound2}`,
      emoji: r.emoji, label: r.label, pictogram: r.pictogram,
      visualPrompt: t.semantic.capsuleVisualPrompt(cp.pair[0], cp.pair[1]),
      tts: r.tts_trigger, expected: r.stt_expected_array,
      actionKicker: i === 0 ? t.semantic.actionKickerPair : t.semantic.actionKickerSecond,
      action: r.parent_action,
      // Vuelta 1: el niño elige entre las DOS imágenes de la cápsula. Las dos
      // vueltas comparten objeto (regla de congruencia ES-13) y solo difieren
      // en el atributo, así que lo que distingue las tarjetas es el pictograma
      // de cada vuelta, no el emoji —que en 16 de las 20 cápsulas es el mismo.
      mode: i === 0 ? 'comprension' as const : 'produccion' as const,
      choices: i === 0
        ? cp.rounds.map((x) => ({ label: x.label, emoji: x.emoji, pictogram: x.pictogram }))
        : undefined,
      answerLabel: i === 0 ? r.label : undefined,
    })),
  };
};

// ES-11 · 'setup' es una antesala OBLIGATORIA entre la lista y el reproductor:
// las logopedas señalaron que la app pide hacer la tarea sin haber explicado
// antes el material ni la dinámica, y que en los apartados con material físico
// las indicaciones aparecían con la tarea ya empezada. Ahora nada suena hasta
// que el adulto confirma que lo tiene todo.
type Phase = 'pick' | 'setup' | 'play' | 'done';
// 'idle': tarjeta del paso mostrada sin sonido, esperando el botón ▶ (ES-03).
// 'ready': la consigna ya sonó y el micro espera al botón del adulto (PM-04),
// salvo que la preferencia de grabación automática esté activada.
type StepState = 'idle' | 'say' | 'ready' | 'seleccion' | 'ordenar' | 'listen' | 'judge' | 'success' | 'retry' | 'assist';

interface StepRecord { stars: 1 | 2 | 3; heard: string; mode: 'comprension' | 'produccion'; }

// Consigna viva (PM-03): la tarjeta "LA APP DICE" debe reflejar la ÚLTIMA
// locución real, no solo la consigna inicial (celebración, corrección,
// reintento y modelo lento también deben verse reflejados).
interface LivePrompt { text: string; mode: 'child' | 'slowPhrase'; }

// Combina onDone/onError del TTS en un único "continuar" con rescate temporal
// y pausa opcional encadenada, ambos cancelables al desmontar.
const createSpeakChainer = (timers: Set<ReturnType<typeof setTimeout>>, isMounted: () => boolean) =>
  (fn: () => void, maxWaitMs = 15000, pauseMs = 0) => {
    let fired = false;
    const clear = (id: ReturnType<typeof setTimeout>) => { clearTimeout(id); timers.delete(id); };
    const run = () => {
      if (!isMounted()) return;
      if (pauseMs > 0) {
        const p = setTimeout(() => { timers.delete(p); if (isMounted()) fn(); }, pauseMs);
        timers.add(p);
      } else {
        fn();
      }
    };
    const timer = setTimeout(() => {
      if (!fired) { fired = true; timers.delete(timer); if (isMounted()) fn(); }
    }, maxWaitMs);
    timers.add(timer);
    const once = () => { if (!fired) { fired = true; clear(timer); run(); } };
    return { onDone: once, onError: once };
  };

export const ValeriaSemanticExpansionScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  useActiveTimeMonitor(true);
  const t = useT();
  // Banco de la variedad activa (fijado al montar, como en Pares Mínimos):
  // es/gl usan el base; es-DO el dominicano (léxico local + registro caribeño).
  // El contenido sale de la variedad; los rótulos con los que el adulto elige
  // actividad, del idioma de la interfaz. Solo se separan si él ha desacoplado
  // los ejes a mano: el botón de idioma mueve los dos.
  const bank = useRef<SemanticBank>(semanticFor(getLocale(), getUiLang())).current;
  const [phase, setPhase] = useState<Phase>('pick');
  const [tab, setTab] = useState<'scenario' | 'category' | 'sequence' | 'contrast'>('scenario');
  const [session, setSession] = useState<Session | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [state, setState] = useState<StepState>('idle');
  const [heard, setHeard] = useState('');
  const [pendingStars, setPendingStars] = useState<1 | 2 | 3>(3);
  // ES-07 · estado del paso de ordenar: en qué orden se muestran las fichas,
  // cuáles se han colocado ya y cuál se tocó fuera de turno (para marcarla).
  const [orderDeck, setOrderDeck] = useState<number[]>([]);
  const [orderPlaced, setOrderPlaced] = useState<number[]>([]);
  const [orderWrong, setOrderWrong] = useState<number | null>(null);
  const orderErrorsRef = useRef(0);
  const [log, setLog] = useState<StepRecord[]>([]);
  const [reward, setReward] = useState<SessionReward | null>(null);
  // Salir de la pantalla corta el desfile del premio en el aparato y deja a la
  // gata neutra. Sin esto, cerrar a los dos segundos deja una insignia puesta
  // en el cristal hasta que caduque la concesión.
  useEffect(() => () => cancelSessionReward(), []);

  const [listening, setListening] = useState(false);
  const [livePrompt, setLivePrompt] = useState<LivePrompt | null>(null);
  // Posición aleatoria de las dos tarjetas en la vuelta de comprensión, para
  // que el niño no aprenda «siempre la de la izquierda».
  const [pickLeftFirst, setPickLeftFirst] = useState(true);
  // ES-04: el último intento no se captó (fallo del motor, no del niño). No
  // consume intento ni estrella, y la tarjeta de reintento lo dice así.
  const [notHeard, setNotHeard] = useState(false);
  // ES-11: la antesala se abrió para releerla desde dentro de la sesión, no
  // para empezarla. Cambia el botón de salida y evita reiniciar el paso.
  const [setupRevisit, setSetupRevisit] = useState(false);
  // PM-04/ES-03: por defecto MANUAL — nada suena ni escucha solo.
  const [autoRecord, setAutoRecord] = useState(false);
  const aulaSupports = useActiveAulaSupports();
  const aulaPoint = aulaSupports.includes('respuesta_senalar');
  const aulaPicto = aulaSupports.includes('pictogramas');
  const [howOpen, setHowOpen] = useState(false);
  const [game, setGame] = useState<GameState | null>(null);
  const [awardsOpen, setAwardsOpen] = useState(false);
  // Prescripción del logopeda: { [id]: boolean } sobre escenarios, progresiones
  // y contrastes (id ausente = activo). El PIN profesional desbloquea la edición.
  const [prescribed, setPrescribed] = useState<Record<string, boolean>>({});
  // ES-08 · Nivel máximo de dificultad que el logopeda deja practicar. Por
  // defecto los tres; se ajusta con el PIN profesional y se persiste.
  const [maxLevel, setMaxLevel] = useState<DifficultyLevel>(3);
  const [unlocked, setUnlocked] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);

  const attemptsRef = useRef(0);
  const listeningRef = useRef(false);
  // ES-04: mejor parcial de la escucha en curso. Si el resultado final llega
  // vacío, se evalúa esto en vez de dar el intento por perdido.
  const bestPartialRef = useRef('');
  const mounted = useRef(true);
  const speakTimers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set()).current;
  const laterTimer = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      speakTimers.delete(id);
      if (mounted.current) fn();
    }, ms);
    speakTimers.add(id);
  };
  const afterSpeak = useRef(createSpeakChainer(speakTimers, () => mounted.current)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  // Vuelve arriba al cambiar de paso: sin esto el nuevo paso aparecía con el
  // scroll del anterior, a mitad de página, como si la sesión no avanzara.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (phase === 'play') scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [phase, stepIdx]);

  useEffect(() => {
    mounted.current = true;
    (async () => {
      try {
        const nivel = await AsyncStorage.getItem(STORAGE_KEYS.expansionNivelMax);
        if (nivel === '1' || nivel === '2' || nivel === '3') setMaxLevel(Number(nivel) as DifficultyLevel);
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.expansionPrescripcion);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object' && !Array.isArray(p) && mounted.current) setPrescribed(p);
        }
      } catch (e) { /* noop */ }
      const auto = await getAutoRecordPref();
      if (mounted.current) setAutoRecord(auto);
      try { const g = await loadGame(); if (mounted.current) setGame(g); } catch (e) { /* noop */ }
    })();
    return () => {
      mounted.current = false;
      for (const id of speakTimers) clearTimeout(id);
      speakTimers.clear();
      stopSpeaking();
      stopCaregiverPlayback();
      stopListening();
      releaseListening();
    };
  }, []);

  // ES-02: el botón atrás físico de Android se comporta igual que el botón
  // Volver de la cabecera — dentro de una sesión regresa a la lista del tab
  // activo, no cierra la pantalla entera.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Releyendo la antesala en mitad de la sesión, atrás vuelve al paso.
      if (phase === 'setup' && setupRevisit) { leaveSetup(); return true; }
      if (phase === 'setup' || phase === 'play' || phase === 'done') {
        stopSpeaking(); stopCaregiverPlayback(); stopListening();
        setPhase('pick');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [phase, setupRevisit]);

  useEffect(() => {
    if (!listening) { pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 620, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  // ---------------------------------------------------- prescripción (PIN) --
  const TOTAL_ACTIVITIES = bank.scenarios.length + bank.categories.length + bank.sequences.length + bank.capsules.length;
  const isPrescribed = (id: string) => prescribed[id] !== false;
  const activeCount =
    bank.scenarios.filter((x) => isPrescribed(x.id)).length +
    bank.categories.filter((x) => isPrescribed(x.id)).length +
    bank.sequences.filter((x) => isPrescribed(x.id)).length +
    bank.capsules.filter((x) => isPrescribed(x.id)).length;

  const togglePrescribed = (id: string) => {
    if (!unlocked) return;
    setPrescribed((prev) => ({ ...prev, [id]: !(prev[id] !== false) }));
  };

  const savePrescription = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.expansionPrescripcion, JSON.stringify(prescribed));
      await AsyncStorage.setItem(STORAGE_KEYS.expansionNivelMax, String(maxLevel));
    } catch (e) { /* noop */ }
    setUnlocked(false);
    notify(t.semantic.savedConfig(activeCount, TOTAL_ACTIVITIES, maxLevel));
  };

  // ---------------------------------------------------------------- sesión --
  // ES-03: nada suena al entrar en un paso — la tarjeta espera el botón ▶.
  // ES-11: y antes del primer paso se pasa por la antesala de preparación.
  const start = (sess: Session) => {
    setSession(sess); setLog([]); setReward(null);
    setStepIdx(0); attemptsRef.current = 0; setHeard(''); setLivePrompt(null);
    setState('idle');
    setSetupRevisit(false);
    setPhase('setup');
  };

  // Salida de la antesala. Si se abrió para releerla en mitad de la sesión,
  // devuelve al paso donde estaba sin reiniciar nada.
  const leaveSetup = () => {
    setPhase('play');
    setSetupRevisit(false);
  };

  const sayStep = (sess: Session, idx: number) => {
    setState('say'); setHeard(''); setListening(false); setNotHeard(false);
    const st = sess.steps[idx];
    setLivePrompt({ text: st.tts, mode: 'child' });
    const cbs = afterSpeak(() => {
      if (!mounted.current) return;
      // ES-07: ordenar la rutina se hace tocando, sin micrófono.
      if (st.mode === 'ordenar') {
        setOrderDeck(shuffledOrder(st.routine?.length ?? 0));
        setOrderPlaced([]); setOrderWrong(null); orderErrorsRef.current = 0;
        setState('ordenar');
        return;
      }
      // Comprensión: no hay micrófono, el niño responde tocando una imagen.
      if (st.mode === 'comprension') { setPickLeftFirst(Math.random() < 0.5); setState('seleccion'); return; }
      if (aulaPoint || !asrSupported()) { setState('judge'); return; }
      if (autoRecord) laterTimer(() => listenNow(sess, idx), 400);
      else setState('ready');
    });
    void playHomeOrFallback(st.label, () => speakToChild(st.tts, cbs), cbs);
  };

  // ES-12 · veredicto de la vuelta de comprensión: acierta a la primera → 3★;
  // tras una pista → 2★. Un fallo no cierra el paso: se vuelve a preguntar una
  // vez, igual que la producción da una segunda oportunidad antes de asistir.
  const resolveSelection = (elegido: string) => {
    if (!session) return;
    const st = session.steps[stepIdx];
    if (elegido === st.answerLabel) {
      setPendingStars(attemptsRef.current === 0 ? 3 : 2);
      setState('success');
      const praise = praisePhrase();
      setLivePrompt({ text: praise, mode: 'child' });
      speakToChild(praise);
      return;
    }
    attemptsRef.current += 1;
    if (attemptsRef.current >= 2) {
      // Anti-frustración: se muestra cuál era y se cuenta como asistida (1★).
      setState('assist');
      const together = togetherPhrase();
      setLivePrompt({ text: together, mode: 'child' });
      speakToChild(together);
      return;
    }
    const otra = almostPhrase();
    setLivePrompt({ text: otra, mode: 'child' });
    speakToChild(otra, afterSpeak(() => {
      if (!mounted.current) return;
      setLivePrompt({ text: st.tts, mode: 'child' });
      speakToChild(st.tts);
      setPickLeftFirst(Math.random() < 0.5);
      setState('seleccion');
    }));
  };

  // ES-07 · Toque en una ficha de la rutina. Solo vale la que toca ahora; un
  // toque fuera de turno se marca y se anima a seguir, sin deshacer lo hecho.
  // Estrellas: sin errores 3 · uno o dos 2 · más, 1 (nunca 0: lo ha ordenado).
  const tapOrder = (idx: number) => {
    if (!session) return;
    const st = session.steps[stepIdx];
    const n = st.routine?.length ?? 0;
    if (orderPlaced.includes(idx)) return;
    if (idx !== orderPlaced.length) {
      orderErrorsRef.current += 1;
      setOrderWrong(idx);
      const otra = almostPhrase();
      setLivePrompt({ text: otra, mode: 'child' });
      speakToChild(otra);
      laterTimer(() => setOrderWrong(null), 900);
      return;
    }
    const placed = [...orderPlaced, idx];
    setOrderPlaced(placed);
    setOrderWrong(null);
    if (placed.length < n) return;
    const e = orderErrorsRef.current;
    setPendingStars(e === 0 ? 3 : e <= 2 ? 2 : 1);
    setState('success');
    const praise = praisePhrase();
    setLivePrompt({ text: praise, mode: 'child' });
    speakToChild(praise);
  };

  // --------------------------------------------------------------- escucha --
  // ES-04 · Las logopedas informaron de hasta tres repeticiones para que se
  // aceptase un ensayo. Tres correcciones, todas del lado de la CAPTURA:
  //   1. La ventana de escucha se amplía en valeriaVoice (extras de Android).
  //   2. El mejor parcial se guarda y se evalúa si el resultado final llega
  //      vacío: el motor llegó a oír algo antes de rendirse.
  //   3. Un fallo del motor NO consume intento ni estrella. Pares Mínimos ya
  //      distinguía ese caso ('none'); aquí un onError resolvía resolve(0) y
  //      se lo cobraba al niño.
  const listenNow = async (sess: Session, idx: number) => {
    if (!mounted.current) return;
    const st = sess.steps[idx];
    setState('listen'); setListening(true); setHeard(''); setNotHeard(false);
    listeningRef.current = true;
    bestPartialRef.current = '';
    trackListenStart();

    // Cierre común: evalúa con lo que haya, cayendo al mejor parcial.
    const cerrar = (alts: string[]) => {
      listeningRef.current = false; setListening(false);
      const partial = bestPartialRef.current.trim();
      const candidatos = alts.filter(Boolean);
      if (!candidatos.length && partial) candidatos.push(partial);
      setHeard(candidatos[0] ?? '');
      if (!candidatos.length) { noCaptado(); return; }
      resolve(matchExpected(candidatos, st.expected));
    };

    const ok = await startListening({
      onPartial: (t) => {
        if (!mounted.current || !listeningRef.current) return;
        // El parcial más largo es el que más información trae; guardarlo evita
        // perder un acierto cuando el resultado final llega vacío.
        if (t.trim().length > bestPartialRef.current.length) bestPartialRef.current = t;
        setHeard(t);
      },
      onResult: (alts) => {
        if (!mounted.current || !listeningRef.current) return;
        cerrar(alts);
      },
      onError: (_msg, noMatch) => {
        if (!mounted.current || !listeningRef.current) return;
        // Con un parcial rescatable se evalúa igualmente; si el motor no captó
        // nada, no se penaliza: se vuelve a modelar sin gastar intento.
        if (bestPartialRef.current.trim()) { cerrar([]); return; }
        listeningRef.current = false; setListening(false);
        if (noMatch) { noCaptado(); return; }
        setState('judge');
      },
    });
    if (!ok && mounted.current) { listeningRef.current = false; setListening(false); setState('judge'); }
  };

  // ES-04 · «No te he oído»: se re-modela sin consumir intento ni estrella,
  // igual que la rama 'none' de Pares Mínimos. Es la diferencia entre que el
  // niño falle y que falle el micrófono.
  const noCaptado = () => {
    trackListenNoMatch();
    setNotHeard(true);
    setState('retry');
    const notHeard = noHearPhrase();
    setLivePrompt({ text: notHeard, mode: 'child' });
    speakToChild(notHeard);
  };

  // ------------------------------------------------------------ evaluación --
  // level 2 = dijo la palabra (o una aproximación válida) · 1 = casi · 0 = nada.
  // Cada rama actualiza livePrompt ANTES de hablar (PM-03): la tarjeta "LA APP
  // DICE" debe ser siempre un espejo de la última locución real, incluido el
  // modelo lento diferido de la frase completa (no solo la palabra, ES-05).
  const resolve = (level: 0 | 1 | 2) => {
    if (!session) return;
    const st = session.steps[stepIdx];
    if (level === 2) {
      setPendingStars(attemptsRef.current === 0 ? 3 : 2);
      setState('success');
      const praise = praisePhrase();
      setLivePrompt({ text: praise, mode: 'child' });
      speakToChild(praise);
      return;
    }
    attemptsRef.current += 1;
    if (attemptsRef.current >= 2) {
      setState('assist');
      const together = togetherPhrase();
      setLivePrompt({ text: together, mode: 'child' });
      speakToChild(together, afterSpeak(() => {
        if (!mounted.current) return;
        setLivePrompt({ text: st.tts, mode: 'slowPhrase' });
        speakPhraseSlow(st.tts);
      }, 15000, 250));
    } else {
      setState('retry');
      const msg = level === 1 ? almostPhrase() : noHearPhrase();
      setLivePrompt({ text: msg, mode: 'child' });
      speakToChild(msg, afterSpeak(() => {
        if (!mounted.current) return;
        setLivePrompt({ text: st.tts, mode: 'slowPhrase' });
        speakPhraseSlow(st.tts);
      }, 15000, 250));
    }
  };

  const retry = () => {
    if (!session) return;
    const st = session.steps[stepIdx];
    setHeard('');
    const text = bank.retry(st.label);
    setLivePrompt({ text, mode: 'child' });
    speakToChild(text, afterSpeak(() => {
      if (!mounted.current) return;
      if (aulaPoint || !asrSupported()) { setState('judge'); return; }
      if (autoRecord) laterTimer(() => listenNow(session, stepIdx), 400);
      else setState('ready');
    }));
    setState('say');
  };

  // ------------------------------------------------------- avance de paso --
  // ES-03: el siguiente paso también espera el botón ▶, no arranca solo.
  const next = (rec: StepRecord) => {
    if (!session) return;
    const nextLog = [...log, rec];
    setLog(nextLog);
    const n = stepIdx + 1;
    if (n >= session.steps.length) { finish(session, nextLog); return; }
    setStepIdx(n); attemptsRef.current = 0; setHeard(''); setLivePrompt(null);
    setState('idle');
  };

  const finish = async (sess: Session, res: StepRecord[]) => {
    const avg = res.reduce((a, r) => a + r.stars, 0) / (res.length || 1);
    try {
      const d = new Date();
      const kindLbl = sess.kind === 'scenario'
        ? t.semantic.kindScenario
        : sess.kind === 'category'
          ? t.semantic.kindCategory
          : sess.kind === 'sequence'
            ? t.semantic.kindSequence
            : t.semantic.kindContrast;
      // ES-12: en los contrastes la nota separa lo que el niño COMPRENDE de lo
      // que PRODUCE. Son dos habilidades distintas y mezclarlas en una sola
      // media oculta el caso típico: entiende el par pero aún no lo dice.
      const comp = res.filter((r) => r.mode === 'comprension');
      const prod = res.filter((r) => r.mode === 'produccion');
      const mediaNum = (xs: StepRecord[]) => (xs.length ? +(xs.reduce((a, r) => a + r.stars, 0) / xs.length).toFixed(1) : null);
      const media = (xs: StepRecord[]) => (xs.length ? mediaNum(xs)!.toFixed(1) : '–');
      await appendSessionHistory({
        date: `${d.getDate()} ${t.ling.months.split(' ')[d.getMonth()]}`,
        name: `${t.semantic.title} · ${sess.title}`,
        avg: +avg.toFixed(1),
        note: comp.length
          ? t.semantic.histNoteContrast(kindLbl, media(comp), comp.length, media(prod), prod.length)
          : t.semantic.histNoteWords(kindLbl, res.length),
        completed: true,
        // El desglose va también como dato, no solo dentro del texto de la
        // nota: el panel de resultados y la exportación lo leen de aquí en vez
        // de tener que interpretar una frase.
        ...(comp.length ? { split: { comprension: mediaNum(comp), produccion: mediaNum(prod) } } : {}),
      });
      const seRaw = await readEncryptedJSON<any[]>(STORAGE_KEYS.expansionSemantica);
      const se = Array.isArray(seRaw) ? seRaw : [];
      se.push({ date: d.toISOString(), kind: sess.kind, title: sess.title, steps: res });
      await writeEncryptedJSON(STORAGE_KEYS.expansionSemantica, se.slice(-500));
    } catch (e) { /* almacenamiento no disponible */ }
    try {
      const premio = await registerSession(avg, res.length);
      void logStimulation('expansion');
      setReward(premio);
      luaSessionReward(premio); // el mismo premio, en el cristal
    } catch (e) { /* noop */ }
    markBlockCompleted('expansion'); // hito de bloque para el SUS (rate-limited)
    setPhase('done');
    speakToChild(bank.sessionDone);
  };

  // ------------------------------------------------------------------- UI --
  const micScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });

  const actionCard = (kicker: string, text: string) => (
    <View style={s.actionCard}>
      <View style={s.actionHead}>
        <View style={s.actionIcon}><BlockIcon name="autism" color={V.color.primaryDark} size={19} /></View>
        <Text style={s.actionKicker}>{kicker}</Text>
        <View style={{ marginLeft: 'auto' }}><SpeakButton text={text} voice="tutor" compact /></View>
      </View>
      <Text style={s.actionTxt}>{text}</Text>
    </View>
  );

  // Fila prescribible del listado: en Modo Familia lanza la sesión (si está
  // prescrita); con el PIN profesional activo alterna la prescripción.
  const prescribableRow = (id: string, name: string, onStart: () => void, inner: React.ReactNode) => {
    const on = isPrescribed(id);
    return (
      <Pressable
        key={id}
        onPress={() => (unlocked ? togglePrescribed(id) : on && onStart())}
        style={[s.pickRow, !on && s.pickRowOff]}
        accessibilityRole="button"
        accessibilityLabel={unlocked ? t.semantic.togglePrescribedA11y(name, on) : t.semantic.pickRowA11y(name, on)}
      >
        {inner}
        {unlocked ? (
          <Switch value={on} onValueChange={() => togglePrescribed(id)}
            trackColor={{ false: '#d1d5db', true: V.color.primary }} thumbColor="#ffffff" />
        ) : on ? (
          <PlayButton color={V.color.primaryDark} tint={V.color.primaryLight} />
        ) : (
          <PlayButton locked />
        )}
      </Pressable>
    );
  };

  // =================================================================== PICK ==
  if (phase === 'pick') {
    return (
      <View style={s.flex}>
        <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back}
          kicker={t.hub.kickerPractice} icon="semantic" title={t.semantic.title}
          subtitle={unlocked ? t.semantic.editingOn : t.semantic.subtitlePick}>
          <View style={s.tabs}>
            {([['scenario', t.semantic.tabScenarios], ['category', t.semantic.tabCategories], ['sequence', t.semantic.tabSequences], ['contrast', t.semantic.tabContrasts]] as const).map(([tabKey, lbl]) => {
              const on = tab === tabKey;
              return (
                <Pressable key={tabKey} onPress={() => setTab(tabKey)} style={[s.tab, on && s.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                  <Text style={[s.tabTxt, { color: on ? V.color.primaryDark : 'rgba(255,255,255,.9)' }]}>{lbl}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScreenHeader>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <ValeriaGameStrip game={game} onPress={() => setAwardsOpen(true)} />

          {/* Ficha del método, PLEGADA: eran ocho líneas de prosa para el
              adulto por delante del primer escenario. */}
          <Pressable
            onPress={() => setHowOpen((v) => !v)}
            style={s.howToggle}
            accessibilityRole="button"
            accessibilityLabel={howOpen ? t.hub.protocolCardClose : t.hub.protocolCardOpen}
          >
            <BlockIcon name="info" color={V.color.primaryDark} size={18} />
            <Text style={s.howKicker}>{t.semantic.howKicker}</Text>
            <Text style={s.howChev}>{howOpen ? '⌃' : '⌄'}</Text>
          </Pressable>
          {howOpen && (
            <View style={s.howCard}>
              <Text style={s.howTxt}>{t.semantic.howBody}</Text>
            </View>
          )}

          {/* PM-04/ES-03: por defecto nada suena ni escucha solo; aquí se
              puede volver al arranque automático para quien ya tenía el ritmo. */}
          <View style={s.autoRecordRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.autoRecordTxt}>{t.semantic.autoRecord}</Text>
              <Text style={s.autoRecordSub}>{t.semantic.autoRecordSub}</Text>
            </View>
            <Switch
              value={autoRecord}
              onValueChange={(v) => { setAutoRecord(v); setAutoRecordPref(v); }}
              trackColor={{ false: '#d1d5db', true: V.color.primary }} thumbColor="#ffffff"
            />
          </View>

          {/* ES-08 · Tope de dificultad. Solo aparece en Categorías, que es el
              único bloque con progresión por frecuencia, y solo con el PIN: es
              una decisión del logopeda, no del acompañante. */}
          {tab === 'category' && unlocked && (
            <View style={s.levelCard}>
              <Text style={s.levelKicker}>{t.semantic.levelKicker}</Text>
              <Text style={s.levelHint}>{t.semantic.levelHint}</Text>
              <View style={s.levelRow}>
                {([1, 2, 3] as const).map((n) => {
                  const on = maxLevel === n;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => setMaxLevel(n)}
                      style={[s.levelBtn, on && s.levelBtnOn]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={t.semantic.difficultyLabel(n)}
                    >
                      <Text style={[s.levelBtnTxt, on && s.levelBtnTxtOn]}>{t.semantic.difficultyLabel(n)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
          <View style={s.listHead}>
            <Text style={s.listLabel}>
              {tab === 'scenario' ? t.semantic.sectionScenarios
                : tab === 'category' ? t.semantic.sectionCategories
                  : tab === 'sequence' ? t.semantic.sectionSequences : t.semantic.sectionCapsules}
            </Text>
            <View style={s.countBadge}><Text style={s.countBadgeTxt}>{t.semantic.prescribedCount(activeCount)}</Text></View>
          </View>

          {/* ES-07: cada apartado declara su objetivo terapéutico en una línea,
              para que el adulto sepa qué se trabaja antes de elegir actividad. */}
          <View style={s.goalCard}>
            <Text style={s.goalKicker}>{t.semantic.goalKicker}</Text>
            <Text style={s.goalTxt}>{t.semantic.sectionGoal(tab)}</Text>
          </View>

          {tab === 'scenario' && bank.scenarios.map((sc) => prescribableRow(
            sc.id, t.semantic.rowScenarioA11y(sc.title), () => start(scenarioSession(bank, sc.id, t)),
            <>
              <FichaVisual word="" emoji={sc.icon} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={s.pickName}>{sc.title}</Text>
                <Text style={s.pickCat}>{`${sc.subtitle} · ${t.semantic.routineStepCount(sc.items.length)}`}</Text>
              </View>
            </>,
          ))}

          {tab === 'category' && bank.categories.map((ct) => {
            const disponibles = ct.items.filter((it) => (it.difficulty ?? 1) <= maxLevel);
            return prescribableRow(
              ct.id, t.semantic.rowCategoryA11y(ct.title), () => start(categorySession(bank, ct.id, maxLevel, t)),
              <>
                <FichaVisual word="" emoji={ct.icon} size={30} />
                <View style={{ flex: 1 }}>
                  <Text style={s.pickName}>{ct.title}</Text>
                  <Text style={s.pickCat}>
                    {ct.subtitle} · {t.semantic.wordsOf(disponibles.length, ct.items.length)}
                  </Text>
                  <Text style={s.pickCat}>{disponibles.map((it) => it.label).join(', ')}</Text>
                </View>
              </>,
            );
          })}

          {tab === 'sequence' && bank.sequences.map((sq) => prescribableRow(
            sq.id, t.semantic.rowSequenceA11y(sq.theme), () => start(sequenceSession(bank, sq.id, t)),
            <>
              <FichaVisual word="" emoji={sq.icon} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={s.pickName}>{sq.theme}</Text>
                <Text style={s.pickCat}>{sq.phases.map((p) => p.label).join(' → ')}</Text>
              </View>
            </>,
          ))}

          {tab === 'contrast' && bank.capsules.map((cp) => prescribableRow(
            cp.id, t.semantic.rowCapsuleA11y(cp.pair[0], cp.pair[1]), () => start(contrastSession(bank, cp.id, t)),
            <>
              {/* Motor: el código interno no se enseña al niño. */}
              <Text style={{ fontSize: 26 }}>{cp.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.pickName}>{cp.pair[0]} / {cp.pair[1]}</Text>
                <Text style={s.pickCat}>{`${cp.kind === 'adjetivos' ? t.semantic.capsuleKindAdj : t.semantic.capsuleKindVerb} · ${t.semantic.capsuleMeta}`}</Text>
              </View>
            </>,
          ))}

          {/* La puerta del PIN va al final, como en los bloques: en Modo Familia
              no hay nada que editar por delante de la lista. */}
          <View style={{ marginTop: 18 }}>
            <ProUnlockPill unlocked={unlocked} onPress={() => setPinOpen(true)} />
          </View>
          {unlocked ? (
            <>
              <Pressable onPress={savePrescription} style={s.primaryBtn}><Text style={s.primaryBtnTxt}>{t.semantic.savePrescription}</Text></Pressable>
              <Text style={s.helper}>{t.semantic.saveHelper}</Text>
            </>
          ) : (
            <View style={s.lockedHint}>
              <BlockIcon name="lock" color={V.color.textSecondary} size={16} />
              <Text style={s.lockedHintTxt}>{t.semantic.lockedHint}</Text>
            </View>
          )}
        </ScrollView>

        <ValeriaAwardsSheet open={awardsOpen} game={game} onClose={() => setAwardsOpen(false)} />

        <ProPinModal
          open={pinOpen}
          onClose={() => setPinOpen(false)}
          onUnlock={() => { setPinOpen(false); setUnlocked(true); notify(t.pro.unlockedNotify); }}
          subtitle={t.semantic.pinSubtitle}
        />
      </View>
    );
  }

  const sess = session!;

  // ================================================================== SETUP ==
  // ES-11 · Antesala: qué material hace falta y qué vais a hacer, ANTES de que
  // suene nada. Es una pantalla para el ADULTO —se lee mientras reúne los
  // objetos—, así que no locuta: por eso este item no arrastra la regeneración
  // del corpus de voz. Las acciones de cada paso sí conservan su botón de
  // escucha dentro del reproductor, donde van dirigidas a la pareja.
  if (phase === 'setup') {
    const conMaterial = !!sess.setup;
    return (
      <View style={s.flex}>
        <ScreenHeader onBack={() => { if (setupRevisit) leaveSetup(); else setPhase('pick'); }}
          backLabel={setupRevisit ? t.semantic.backPillContinue : t.semantic.backPillBack}
          kicker={t.semantic.title} icon="semantic" title={t.semantic.setupTitle} subtitle={sess.title} />

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {conMaterial && (
            <View style={s.setupCard}>
              <Text style={s.setupKicker}>{t.semantic.setupKicker}</Text>
              <Text style={s.setupTxt}>{sess.setup}</Text>
            </View>
          )}

          <View style={s.setupCard}>
            <Text style={s.setupKicker}>{t.semantic.stepsKicker(sess.steps.length)}</Text>
            {sess.steps.map((st, i) => (
              <View key={`${st.label}-${i}`} style={s.setupStep}>
                <View style={s.setupStepNum}><Text style={s.setupStepNumTxt}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.setupStepLabel}>
                    {st.label}
                    {st.mode === 'comprension' ? t.semantic.stepPoints : ''}
                  </Text>
                  <Text style={s.setupStepAction}>{st.action}</Text>
                </View>
              </View>
            ))}
          </View>

          {!conMaterial && (
            <Text style={s.setupHint}>{t.semantic.noMaterialHint}</Text>
          )}

          <Pressable
            onPress={leaveSetup}
            style={s.setupGoBtn}
            accessibilityRole="button"
            accessibilityLabel={setupRevisit ? t.semantic.setupBack : t.semantic.setupReadyA11y}
          >
            <BlockIcon name={setupRevisit ? 'repeat' : 'check'} color={V.color.primaryDark} size={22} />
            <Text style={s.setupGoBtnTxt}>{setupRevisit ? t.semantic.setupBack : t.semantic.setupReady}</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  // =================================================================== DONE ==
  if (phase === 'done') {
    const avg = log.reduce((a, r) => a + r.stars, 0) / (log.length || 1);
    return (
      <View style={s.flex}>
        {/* ES-02: dentro de una sesión, Volver regresa a la lista del tab
            activo, no al hub — solo desde 'pick' Volver sale de la pantalla. */}
        <ScreenHeader onBack={() => { stopSpeaking(); setPhase('pick'); }} backLabel={t.common.back}
          kicker={t.semantic.title} icon="semantic" title={t.semantic.doneTitle} subtitle={sess.title} />
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Celebration>
          <View style={s.doneCard}>
            <CatPixel size={62} />
            <Text style={s.doneTitle}>{t.semantic.doneSessionTitle}</Text>
            <Text style={s.doneBig}>{avg.toFixed(1)}<Text style={s.doneSlash}> / 3 ★</Text></Text>
            <Text style={s.doneSub}>{t.semantic.doneSessionSub(sess.steps.length)}</Text>
            <View style={s.doneStarsRow}>
              {log.map((r, i) => (
                <View key={i} style={s.doneStarCell}>
                  <Text style={s.doneStarIdx}>{sess.steps[i]?.label ?? i + 1}</Text>
                  <Text style={{ color: V.color.star, fontSize: 12 }}>{'★'.repeat(r.stars)}</Text>
                </View>
              ))}
            </View>
            {reward && (
              <View style={s.rewardRow}>
                <View style={s.rewardChip}><Text style={s.rewardBig}>+{reward.xpGained}</Text><Text style={s.rewardLbl}>XP</Text></View>
                <View style={[s.rewardChip, { backgroundColor: '#fff4e5' }]}><View style={s.rewardFlame}><PixelAward glyph="flame" tier={streakTier(reward.streak)} size={20} /><Text style={s.rewardBig}>{reward.streak}</Text></View><Text style={s.rewardLbl}>{t.semantic.streakChip(reward.streak)}</Text></View>
              </View>
            )}
            <Pressable onPress={() => navigation.navigate('Results')} style={s.primaryBtn}><Text style={s.primaryBtnTxt}>{t.semantic.seeResults}</Text></Pressable>
            <Pressable onPress={() => start(sess)}><Text style={s.linkBtn}>{t.semantic.repeatBlock}</Text></Pressable>
            <Pressable onPress={() => setPhase('pick')}><Text style={s.linkBtn}>{t.semantic.otherBlock}</Text></Pressable>
          </View>
          </Celebration>
        </ScrollView>
      </View>
    );
  }

  // =================================================================== PLAY ==
  const st = sess.steps[stepIdx];
  const total = sess.steps.length;
  // Fase activa del turno para el mapa superior (quita la sensación de "¿y
  // ahora qué toca?" que reportaban los testers).
  const phaseIdx = state === 'idle' || state === 'say' || state === 'ready' ? 0 : state === 'listen' || state === 'seleccion' || state === 'ordenar' ? 1 : state === 'judge' || state === 'retry' ? 2 : 3;

  return (
    <View style={s.flex}>
      {/* ES-02: dentro de una sesión, Volver regresa a la lista del tab activo, no al hub. */}
      <ScreenHeader onBack={() => { stopSpeaking(); stopListening(); setPhase('pick'); }} backLabel={t.common.back}
        kicker={t.hub.kickerPractice} icon="semantic" title={t.hub.semanticTitle} subtitle={sess.title}
        badge={`${stepIdx + 1} / ${total}`} dots={{ total, index: stepIdx }} />

      <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Mapa del turno: en qué fase del paso estamos */}
        <TurnPhaseStrip
          active={phaseIdx}
          phases={st.mode === 'ordenar' ? [
            { icon: 'speaker', label: t.voice.phaseListen },
            { icon: 'gesture', label: t.semantic.orderPhase },
            { icon: 'level', label: t.voice.phaseVerdict },
            { icon: 'move', label: t.voice.phaseMission },
          ] : undefined}
        />

        {/* Ficha visual: pictograma SVG si existe; emoji como fallback */}
        <View style={s.bigTile}>
          <Text style={s.tileKicker}>{st.kicker}</Text>
          <View style={{ marginTop: 6 }}>
            <FichaVisual word={st.label} emoji={st.emoji} pic={st.pictogram} size={64} />
          </View>
          <Text style={s.tileCap}>{st.label}</Text>
        </View>

        {/* Consigna que dice la app: espejo de la ÚLTIMA locución real (PM-03),
            no solo de la consigna inicial del paso. */}
        <View style={s.promptCard}>
          <View style={s.promptHead}>
            <View style={s.promptIcon}><BlockIcon name="speaker" color="#ffffff" size={20} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.promptKicker}>{livePrompt?.mode === 'slowPhrase' ? t.semantic.appSpeaksSlow : t.semantic.appSpeaks}</Text>
              <Text style={s.promptTxt}>“{livePrompt?.text ?? st.tts}”</Text>
            </View>
            <SpeakButton
              text={livePrompt?.text ?? st.tts}
              voice={livePrompt?.mode === 'slowPhrase' ? 'slowPhrase' : 'child'}
              compact
            />
          </View>
        </View>

        {/* Setup físico previo (primera vuelta de las cápsulas de contraste) */}
        {/* ES-11 · La preparación ya no se pinta dentro del paso: era la queja
            exacta de las logopedas —«prepara dos peluches» apareciendo con la
            consigna ya locutándose—. Vive en la antesala, y desde aquí se
            puede releer sin perder el paso. */}
        <Pressable
          onPress={() => { stopSpeaking(); stopListening(); setSetupRevisit(true); setPhase('setup'); }}
          style={s.reviewSetupPill}
          accessibilityRole="button"
          accessibilityLabel={t.semantic.reviewSetupA11y}
        >
          <BlockIcon name="material" color={V.color.textSecondary} size={15} />
          <Text style={s.reviewSetupTxt}>{t.semantic.reviewSetup}</Text>
        </Pressable>

        {(aulaPicto || aulaPoint) && (
          <View style={s.autoRecordRow}>
            <Text style={s.autoRecordSub}>
              {[aulaPicto ? t.aula.remindPicto : '', aulaPoint ? t.aula.remindPoint : ''].filter(Boolean).join(' · ')}
            </Text>
          </View>
        )}

        {/* ===== Estado del paso ===== */}
        {state === 'idle' && (
          <View style={s.stateCard}>
            <Pressable
              onPress={() => sayStep(sess, stepIdx)}
              style={s.playBigBtn}
              accessibilityRole="button"
              accessibilityLabel={t.semantic.listenA11y}
            >
              <Text style={{ fontSize: 24 }}>▶</Text>
              <Text style={s.playBigBtnTxt}>{t.semantic.listen}</Text>
            </Pressable>
          </View>
        )}

        {state === 'say' && (
          <View style={s.stateCard}>
            <BlockIcon name="speaker" color={V.color.primaryDark} size={30} />
            <Text style={s.stateTxt}>{t.semantic.stepSay}</Text>
          </View>
        )}

        <ValeriaCaregiverVoiceCard word={st.label} />

        {state === 'ready' && (
          <View style={s.stateCard}>
            <BlockIcon name="moodGood" color={V.color.primaryDark} size={30} />
            <Text style={s.stateTxt}>{t.semantic.stepReady}</Text>
            <Pressable
              onPress={() => listenNow(sess, stepIdx)}
              style={s.readyMicBtn}
              accessibilityRole="button"
              accessibilityLabel={t.semantic.readyBtnA11y}
            >
              <BlockIcon name="mic" color="#ffffff" size={24} />
              <Text style={s.readyMicBtnTxt}>{t.semantic.readyBtn}</Text>
            </Pressable>
          </View>
        )}

        {state === 'seleccion' && !!st.choices && (
          <View style={s.stateCard}>
            <BlockIcon name="gesture" color={V.color.primaryDark} size={26} />
            <Text style={s.stateTxt}>{t.semantic.tapImage}</Text>
            <View style={s.pickRowCards}>
              {(pickLeftFirst ? st.choices : [...st.choices].reverse()).map((c, ci) => (
                <ReactiveTile key={c.label} index={ci} ok={false} bad={false} style={{ flex: 1 }}>
                <Pressable
                  onPress={() => resolveSelection(c.label)}
                  style={s.pickCard}
                  accessibilityRole="button"
                  accessibilityLabel={c.label}
                >
                  {/* Mismo objeto en ambas tarjetas (regla de congruencia
                      ES-13): lo que las distingue es el ATRIBUTO, y eso lo
                      dibuja el pictograma de cada vuelta. Las dos se pintan al
                      mismo tamaño a propósito — hasta ahora grande/pequeño se
                      sostenía escalando la ficha, un apaño que solo funcionaba
                      con ese par y dejaba irresolubles los otros siete. */}
                  <FichaVisual word={c.label} emoji={c.emoji} pic={c.pictogram} size={60} />
                  <Text style={s.pickCardCap}>{c.label}</Text>
                </Pressable>
                </ReactiveTile>
              ))}
            </View>
            <Pressable onPress={() => { setLivePrompt({ text: st.tts, mode: 'child' }); void playHomeOrFallback(st.label, () => speakToChild(st.tts)); }}>
              <Text style={s.linkBtn}>{t.semantic.repeatQuestion}</Text>
            </Pressable>
          </View>
        )}

        {/* ES-07 · Ordenar la rutina: cuatro fichas barajadas en rejilla de
            2×2. Anchos fijos en porcentaje y SIN flex en la ficha (CLAUDE.md
            §1c): una ficha que hereda flex:1 colapsa en Android. */}
        {state === 'ordenar' && !!st.routine && (
          <View style={s.stateCard}>
            <BlockIcon name="gesture" color={V.color.primaryDark} size={26} />
            <Text style={s.stateTxt}>{t.semantic.orderInstruction}</Text>
            <View style={s.orderGrid}>
              {orderDeck.map((idx) => {
                const r = st.routine![idx];
                const pos = orderPlaced.indexOf(idx);
                const done = pos >= 0;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => tapOrder(idx)}
                    disabled={done}
                    style={[s.orderCard, done && s.orderCardDone, orderWrong === idx && s.orderCardWrong]}
                    accessibilityRole="button"
                    accessibilityLabel={done ? t.semantic.orderPlacedA11y(r.label, pos + 1) : t.semantic.orderTileA11y(r.label)}
                  >
                    <View style={[s.orderBadge, done && s.orderBadgeDone]}>
                      <Text style={[s.orderBadgeTxt, done && s.orderBadgeTxtDone]}>{done ? pos + 1 : '?'}</Text>
                    </View>
                    <FichaVisual word={r.label} emoji={r.emoji} pic={r.pictogram} size={52} />
                    <Text style={s.pickCardCap} numberOfLines={1}>{r.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={() => { setLivePrompt({ text: st.tts, mode: 'child' }); void playHomeOrFallback(st.label, () => speakToChild(st.tts)); }}>
              <Text style={s.linkBtn}>{t.semantic.repeatQuestion}</Text>
            </Pressable>
          </View>
        )}

        {state === 'listen' && (
          <View style={s.stateCard}>
            <Animated.View style={{ transform: [{ scale: micScale }] }}>
              <View style={s.micRing}><BlockIcon name="mic" color="#ffffff" size={30} /></View>
            </Animated.View>
            <Text style={s.stateTxt}>{t.semantic.stepListen}</Text>
            {!!heard && <Text style={s.partialTxt}>{heard}</Text>}
            {/* ES-04 · El veredicto del adulto está disponible DURANTE la
                escucha, no solo cuando el reconocedor se rinde: quien está
                delante del niño oye antes y mejor que el micrófono. */}
            <View style={s.judgeRow}>
              <Pressable
                onPress={() => { listeningRef.current = false; setListening(false); stopListening(); resolve(2); }}
                style={[s.judgeBtn, { backgroundColor: V.color.successBg, borderColor: '#bfe9d4' }]}
                accessibilityRole="button"
                accessibilityLabel={t.semantic.saidItA11y}
              >
                <BlockIcon name="check" color={V.color.success} size={22} /><Text style={s.judgeTxt}>{t.semantic.saidIt}</Text>
              </Pressable>
              <Pressable
                onPress={() => { listeningRef.current = false; setListening(false); stopListening(); resolve(1); }}
                style={[s.judgeBtn, { backgroundColor: '#fffbeb', borderColor: '#f4e6b8' }]}
                accessibilityRole="button"
                accessibilityLabel={t.semantic.almostA11y}
              >
                <BlockIcon name="moodOk" color={V.color.primaryDark} size={22} /><Text style={s.judgeTxt}>{t.semantic.almost}</Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => { listeningRef.current = false; setListening(false); stopListening(); setState('judge'); }}
              style={s.stopPill}
            >
              <Text style={s.stopPillTxt}>{t.semantic.stopWithoutDeciding}</Text>
            </Pressable>
          </View>
        )}

        {state === 'judge' && (
          <View style={s.stateCard}>
            <BlockIcon name="hearing" color={V.color.primaryDark} size={26} />
            <Text style={s.stateTxt}>{t.semantic.stepJudge}</Text>
            <View style={s.judgeRow}>
              <Pressable onPress={() => resolve(2)} style={[s.judgeBtn, { backgroundColor: V.color.successBg, borderColor: '#bfe9d4' }]}>
                <BlockIcon name="check" color={V.color.success} size={22} /><Text style={s.judgeTxt}>{t.semantic.saidIt}</Text>
              </Pressable>
              <Pressable onPress={() => resolve(1)} style={[s.judgeBtn, { backgroundColor: '#fffbeb', borderColor: '#f4e6b8' }]}>
                <BlockIcon name="moodOk" color={V.color.primaryDark} size={22} /><Text style={s.judgeTxt}>{t.semantic.almost}</Text>
              </Pressable>
            </View>
            <Pressable onPress={retry}><Text style={s.linkBtn}>{t.semantic.notUnderstood}</Text></Pressable>
          </View>
        )}

        {state === 'success' && (
          <>
            <View style={[s.verdictCard, s.verdictOk]}>
              <CatPixel size={44} />
              <View style={{ flex: 1 }}>
                <Text style={s.verdictTitle}>{st.mode === 'ordenar' ? t.semantic.orderSuccessTitle : t.semantic.successTitle}</Text>
                <Text style={s.verdictSub}>{heard ? t.semantic.heardBy(heard) : t.semantic.adultVerdict} · {pendingStars}★</Text>
              </View>
              <Text style={s.verdictStars}>{'★'.repeat(pendingStars)}</Text>
            </View>
            {actionCard(st.actionKicker, st.action)}
            <Pressable onPress={() => next({ stars: pendingStars, heard, mode: st.mode === 'ordenar' ? 'comprension' : st.mode ?? 'produccion' })} style={s.primaryBtn}>
              <Text style={s.primaryBtnTxt}>{stepIdx + 1 >= total ? t.semantic.finish : t.semantic.nextStep}</Text>
            </Pressable>
          </>
        )}

        {state === 'retry' && (
          <>
            {/* ES-04 · No es lo mismo que el niño se quede corto que que el
                micrófono no captase nada. Decirle «casi casi» cuando el fallo
                fue del motor le atribuye un error que no cometió. */}
            <View style={[s.verdictCard, s.verdictWarn]}>
              <BlockIcon name={notHeard ? 'mic' : 'moodOk'} color={V.color.primaryDark} size={26} />
              <View style={{ flex: 1 }}>
                <Text style={s.verdictTitle}>{notHeard ? t.semantic.notHeardTitle : t.semantic.almostTitle}</Text>
                <Text style={s.verdictSub}>
                  {notHeard ? t.semantic.notHeardSub : t.semantic.almostSub}
                </Text>
              </View>
            </View>
            <View style={s.retryRow}>
              <SpeakButton text={st.tts} label={t.semantic.hearSlowModel} voice="slowPhrase" />
              <Pressable onPress={retry} style={s.retryBtn}><Text style={s.retryBtnTxt}>{t.semantic.retryBtn}</Text></Pressable>
            </View>
          </>
        )}

        {state === 'assist' && (
          <>
            <View style={[s.verdictCard, s.verdictNeutral]}>
              <BlockIcon name="autism" color={V.color.primaryDark} size={26} />
              <View style={{ flex: 1 }}>
                <Text style={s.verdictTitle}>{t.semantic.assistTitle}</Text>
                <Text style={s.verdictSub}>{t.semantic.assistSub(st.label)}</Text>
              </View>
            </View>
            {actionCard(st.actionKicker, st.action)}
            <View style={s.retryRow}>
              {st.mode !== 'comprension' && <SpeakButton text={st.tts} label={t.semantic.hearSlowModel} voice="slowPhrase" />}
              <Pressable onPress={() => next({ stars: 1, heard, mode: st.mode === 'ordenar' ? 'comprension' : st.mode ?? 'produccion' })} style={s.retryBtn}>
                <Text style={s.retryBtnTxt}>{stepIdx + 1 >= total ? t.semantic.finishShort : t.semantic.saidTogether}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
};

// ----------------------------------------------------------------------------
const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  header: { backgroundColor: V.color.primary, paddingTop: 18, paddingHorizontal: 22, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  logoFallback: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 13, letterSpacing: 1, marginBottom: 6 },
  backPill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.32)', borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5, marginBottom: 10 },
  backPillTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 12 },
  headerTitle: { fontFamily: FONT.display,color: '#fff', fontSize: 24, letterSpacing: -0.4 },
  headerSub: { fontFamily: FONT.bodyBold,color: 'rgba(255,255,255,.9)', fontSize: 13, marginTop: 4 },
  counter: { backgroundColor: 'rgba(255,255,255,.18)', borderColor: 'rgba(255,255,255,.35)', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  counterTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 13 },
  tabs: { flexDirection: 'row', gap: 4, backgroundColor: 'rgba(255,255,255,.16)', borderRadius: 13, padding: 4, marginTop: 14 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 10 },
  tabOn: { backgroundColor: '#fff' },
  tabTxt: { fontFamily: FONT.bodyBlack,fontSize: 13 },
  dots: { flexDirection: 'row', gap: 6, marginTop: 14 },
  dot: { flex: 1, height: 7, borderRadius: 4 },
  scroll: { padding: 16, paddingBottom: 32 },

  // Tope de dificultad (ES-08)
  levelCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 14, padding: 13, marginTop: 12, marginBottom: 12 },
  levelKicker: { fontFamily: FONT.bodyBlack,fontSize: 11, color: V.color.textSecondary, letterSpacing: 0.5 },
  levelHint: { fontFamily: FONT.bodyBold,fontSize: 12, color: V.color.textSecondary, marginTop: 5, lineHeight: 17 },
  levelRow: { flexDirection: 'row', gap: 7, marginTop: 10 },
  levelBtn: { flex: 1, borderWidth: 1, borderColor: V.color.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 6, backgroundColor: '#fbfbfb' },
  levelBtnOn: { borderColor: V.color.primary, backgroundColor: '#effcfb' },
  levelBtnTxt: { fontFamily: FONT.bodyBlack,fontSize: 10.5, color: V.color.textSecondary, textAlign: 'center' },
  levelBtnTxtOn: { color: V.color.primary },

  // Antesala de preparación (ES-11)
  setupCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 16, padding: 15, marginBottom: 12, ...V.shadow.card },
  setupKicker: { fontFamily: FONT.bodyBlack,fontSize: 11, color: V.color.textSecondary, letterSpacing: 0.5, marginBottom: 9 },
  setupTxt: { fontFamily: FONT.bodyBold,fontSize: 14.5, color: V.color.textPrimary, lineHeight: 21 },
  setupStep: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f1f5f4' },
  setupStepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: V.color.primaryLight, alignItems: 'center', justifyContent: 'center' },
  setupStepNumTxt: { fontFamily: FONT.bodyBlack,fontSize: 12, color: V.color.primaryDark },
  setupStepLabel: { fontFamily: FONT.bodyBlack,fontSize: 13.5, color: V.color.textPrimary },
  setupStepAction: { fontFamily: FONT.bodyBold,fontSize: 12.5, color: V.color.textSecondary, marginTop: 2, lineHeight: 18 },
  setupHint: { fontFamily: FONT.bodyBold,fontSize: 12.5, color: V.color.textSecondary, textAlign: 'center', marginBottom: 12, lineHeight: 18 },
  setupGoBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: V.color.primary, borderRadius: 16, paddingVertical: 15, ...V.shadow.button },
  setupGoBtnTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 15.5 },
  reviewSetupPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: V.color.border, backgroundColor: '#fff', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13, marginBottom: 12 },
  reviewSetupTxt: { fontFamily: FONT.bodyBlack,fontSize: 12.5, color: V.color.textSecondary },

  // pick
  howToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: V.color.primaryTint,
    borderWidth: 1.5, borderColor: '#b8eee9', borderRadius: 16, paddingHorizontal: 13,
    paddingVertical: 12, marginTop: 14,
  },
  howChev: { fontFamily: FONT.bodyBlack,fontSize: 15, color: V.color.primaryDark },
  howCard: { backgroundColor: '#f2fcfa', borderWidth: 1.5, borderTopWidth: 0, borderColor: '#b8eee9', borderBottomLeftRadius: 16, borderBottomRightRadius: 16, padding: 14, marginTop: -6, marginBottom: 12 },
  howKicker: { fontFamily: FONT.bodyBlack,flex: 1, fontSize: 12, letterSpacing: 0.4, color: V.color.primaryDark },
  howTxt: { fontFamily: FONT.bodyBold,fontSize: 13, color: V.color.textSecondary, lineHeight: 19 },
  autoRecordRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 14, padding: 12 },
  autoRecordTxt: { fontFamily: FONT.bodyBlack,fontSize: 13, color: V.color.textPrimary },
  autoRecordSub: { fontFamily: FONT.bodyBold,fontSize: 11, color: V.color.textSecondary, marginTop: 2, lineHeight: 15 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: V.color.primaryTint, borderWidth: 1, borderColor: V.color.primary, borderRadius: 13, padding: 13, marginBottom: 14 },
  toastCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: V.color.primary, alignItems: 'center', justifyContent: 'center' },
  toastTxt: { fontFamily: FONT.bodyBlack,color: V.color.textPrimary, fontSize: 13.5, flex: 1 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 12, marginHorizontal: 4 },
  listLabel: { fontFamily: FONT.bodyBlack,fontSize: 12, color: V.color.textSecondary, letterSpacing: 0.4 },
  goalCard: { backgroundColor: '#f5f0ff', borderWidth: 1.5, borderColor: '#ddccfa', borderRadius: 14, padding: 12, marginBottom: 12 },
  goalKicker: { fontFamily: FONT.bodyBlack,fontSize: 10.5, letterSpacing: 0.6, color: '#6d3fc4' },
  goalTxt: { fontFamily: FONT.bodyBlack,fontSize: 12.5, color: '#4a3878', marginTop: 5, lineHeight: 17 },
  countBadge: { backgroundColor: V.color.primaryLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
  countBadgeTxt: { fontFamily: FONT.bodyBlack,fontSize: 12, color: V.color.primaryDark },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 15, padding: 13, marginBottom: 9, ...V.shadow.card },
  pickRowOff: { opacity: 0.55 },
  helper: { fontFamily: FONT.bodyBold,textAlign: 'center', color: V.color.textSecondary, fontSize: 11.5, marginTop: 11, paddingHorizontal: 14 },
  lockedHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 18, paddingHorizontal: 18 },
  lockedHintTxt: { fontFamily: FONT.bodyBlack,color: V.color.textSecondary, fontSize: 12, textAlign: 'center' },
  codeChip: { backgroundColor: V.color.primaryLight, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5 },
  codeChipTxt: { fontFamily: FONT.bodyBlack,color: V.color.primaryDark, fontSize: 11, letterSpacing: 0.3 },
  pickName: { fontFamily: FONT.bodyBlack,fontSize: 15, color: V.color.textPrimary, textTransform: 'capitalize' },
  pickCat: { fontFamily: FONT.bodyBlack,fontSize: 11.5, color: V.color.textSecondary, marginTop: 2 },
  playBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: V.color.primaryLight, alignItems: 'center', justifyContent: 'center' },

  // ficha
  bigTile: { backgroundColor: '#fff', borderWidth: 2, borderColor: V.color.border, borderRadius: 22, paddingVertical: 22, alignItems: 'center', ...V.shadow.card },
  tileKicker: { fontFamily: FONT.bodyBlack,fontSize: 11, letterSpacing: 0.8, color: V.color.primaryDark },
  tileCap: { fontFamily: FONT.display,fontSize: 24, color: V.color.textPrimary, marginTop: 10, textTransform: 'capitalize' },

  promptCard: { backgroundColor: V.color.primaryTint, borderWidth: 1.5, borderColor: '#b8eee9', borderRadius: 16, padding: 13, marginTop: 12 },
  promptHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promptIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: V.color.primary, alignItems: 'center', justifyContent: 'center' },
  promptKicker: { fontFamily: FONT.bodyBlack,fontSize: 10.5, letterSpacing: 0.6, color: V.color.primaryDark },
  promptTxt: { fontFamily: FONT.bodyBlack,fontSize: 13.5, color: V.color.textPrimary, marginTop: 2, lineHeight: 18 },

  stateCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 18, padding: 18, marginTop: 12, alignItems: 'center', gap: 10, ...V.shadow.card },
  stateTxt: { fontFamily: FONT.bodyBlack,fontSize: 13.5, color: V.color.textSecondary, textAlign: 'center', lineHeight: 19 },
  micRing: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#7c4fd0', alignItems: 'center', justifyContent: 'center', ...V.shadow.button },
  partialTxt: { fontFamily: FONT.bodyBlack,fontSize: 15, color: V.color.textPrimary },
  stopPill: { backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 6 },
  stopPillTxt: { fontFamily: FONT.bodyBlack,color: V.color.error, fontSize: 12 },
  // ES-03: botón ▶ explícito por paso — nada suena hasta pulsarlo.
  playBigBtn: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, backgroundColor: V.color.primary, borderRadius: 16, paddingHorizontal: 26, paddingVertical: 14, ...V.shadow.button },
  playBigBtnTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 15 },
  // PM-04: botón de "ya estoy listo" — área mínima de 48dp de alto.
  readyMicBtn: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, backgroundColor: '#7c4fd0', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 13, ...V.shadow.button },
  readyMicBtnTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 15 },

  pickRowCards: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  pickCard: { flex: 1, minHeight: 130, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: V.color.border, borderRadius: 18, paddingVertical: 16, ...V.shadow.card },
  orderGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignSelf: 'stretch', rowGap: 12, marginTop: 12 },
  orderCard: { width: '48%', minHeight: 132, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: V.color.border, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 6, ...V.shadow.card },
  orderCardDone: { borderColor: V.color.success, backgroundColor: V.color.successBg },
  orderCardWrong: { borderColor: '#f4b740', backgroundColor: '#fffbeb' },
  orderBadge: { position: 'absolute', top: 8, left: 8, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: V.color.pageBg, borderWidth: 1.5, borderColor: V.color.border },
  orderBadgeDone: { backgroundColor: V.color.success, borderColor: V.color.success },
  orderBadgeTxt: { fontFamily: FONT.bodyBlack,fontSize: 13, color: V.color.textMuted },
  orderBadgeTxtDone: { color: '#ffffff' },
  pickCardCap: { fontFamily: FONT.bodyBlack,fontSize: 15, color: V.color.textPrimary, marginTop: 8, textTransform: 'capitalize' },
  judgeRow: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  judgeBtn: { flex: 1, alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: 14, paddingVertical: 12 },
  judgeTxt: { fontFamily: FONT.bodyBlack,fontSize: 13, color: V.color.textPrimary },

  verdictCard: { flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 16, borderWidth: 1.5, padding: 13, marginTop: 12 },
  verdictOk: { backgroundColor: V.color.successBg, borderColor: '#bfe9d4' },
  verdictWarn: { backgroundColor: '#fffbeb', borderColor: '#f4e6b8' },
  verdictNeutral: { backgroundColor: '#fff', borderColor: V.color.border },
  verdictTitle: { fontFamily: FONT.bodyBlack,fontSize: 14.5, color: V.color.textPrimary },
  verdictSub: { fontFamily: FONT.bodyBold,fontSize: 12, color: V.color.textSecondary, marginTop: 2, lineHeight: 17 },
  verdictStars: { fontSize: 16, color: V.color.star, letterSpacing: 1 },

  actionCard: { backgroundColor: '#f5f0ff', borderColor: '#ddccfa', borderWidth: 1.5, borderRadius: 16, padding: 14, marginTop: 12 },
  actionHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  actionIcon: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#7c4fd0', alignItems: 'center', justifyContent: 'center' },
  actionKicker: { fontFamily: FONT.bodyBlack,fontSize: 11, letterSpacing: 0.5, color: '#6d3fc4', flex: 1 },
  actionTxt: { fontFamily: FONT.bodyBlack,marginTop: 9, fontSize: 13.5, color: '#4a3878', lineHeight: 19 },

  retryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  retryBtn: { flex: 1, backgroundColor: V.color.primary, borderRadius: 13, paddingVertical: 12, alignItems: 'center', ...V.shadow.button },
  retryBtnTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 14 },

  // done
  doneCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, borderRadius: 22, padding: 24, alignItems: 'center', ...V.shadow.card },
  doneTitle: { fontFamily: FONT.display,fontSize: 21, color: V.color.textPrimary, marginTop: 10 },
  doneBig: { fontFamily: FONT.display,fontSize: 40, color: V.color.textPrimary, marginTop: 10 },
  doneSlash: { fontFamily: FONT.display,fontSize: 18, color: V.color.textMuted },
  doneSub: { fontFamily: FONT.bodyBold,fontSize: 13, color: V.color.textSecondary, marginTop: 8, textAlign: 'center', lineHeight: 19 },
  doneStarsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 16, justifyContent: 'center' },
  doneStarCell: { alignItems: 'center', backgroundColor: V.color.pageBg, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 8 },
  doneStarIdx: { fontFamily: FONT.bodyBlack,fontSize: 9, color: V.color.textMuted, textTransform: 'capitalize' },
  rewardRow: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 16 },
  rewardChip: { flex: 1, backgroundColor: '#e6f9f8', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  rewardFlame: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  rewardBig: { fontFamily: FONT.display,fontSize: 20, color: V.color.textPrimary },
  rewardLbl: { fontFamily: FONT.bodyBlack,fontSize: 11, color: V.color.textMuted, marginTop: 2 },
  primaryBtn: { alignSelf: 'stretch', marginTop: 18, backgroundColor: V.color.primary, borderRadius: 15, paddingVertical: 15, alignItems: 'center', ...V.shadow.button },
  primaryBtnTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 15 },
  linkBtn: { fontFamily: FONT.bodyBlack,marginTop: 12, color: V.color.primaryDark, fontSize: 13, textAlign: 'center' },
});

export default ValeriaSemanticExpansionScreen;
