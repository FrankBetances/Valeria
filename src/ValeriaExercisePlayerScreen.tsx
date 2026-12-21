// ============================================================================
// Valeria+ · Player de Sesión de Terapia (V5.0)
// Flujo guiado tutor + niño: consigna real, mini-juego visual por tipo de
// ejercicio y evaluación con la escala clínica EPT-3 (1★ / 2★ / 3★).
//
// Novedades V4:
//   · Fichas ilustradas con emojis grandes (adiós placeholders) y zoom al tocar.
//   · "Versión en movimiento" por ejercicio + Pausas Activas entre ejercicios.
//   · Confeti y recompensas estilo Duolingo al terminar (XP, racha, logros).
//
// Novedades V5 (voz):
//   · Síntesis de voz: la app lee consignas, palabras objetivo y frases (🔊).
//   · Juego de micrófono: el niño repite la palabra y la app valora el intento.
//   · Cápsulas TPR (Total Physical Response) entre ejercicios: la app dicta
//     órdenes en voz alta y el niño responde con el cuerpo.
//
// Novedades V6 (UX):
//   · Rondas con contenido variado por mini-juego (VARIANTS): repetir un
//     ejercicio ya no muestra siempre la misma palabra/ficha/respuesta.
//   · Flujo numerado PASO 1→4 (consigna → juego → movimiento → evaluación)
//     para que el tutor sepa siempre qué toca.
//   · La app celebra o anima con voz variada los aciertos/fallos del niño
//     en los mini-juegos táctiles (intruso, emociones, vocal faltante).
//   · Cabecera con el nombre real del paciente activo.
//
// Novedades V7 (feedback de los evaluadores del bloque de Audición):
//   · Consignas reescritas en lenguaje llano y con los pasos concretos.
//   · Tarjeta "Necesitarás" al inicio cuando la actividad usa material real.
//   · Edad orientativa visible en cada ejercicio.
//   · FF-1 ahora es un juego real de unir imagen ↔ vocal en la pantalla.
//   · FF-3 y SE-1 con apoyo auditivo (oír la palabra completa / las fichas).
//   · SE-2 con opciones de respuesta visuales (ya no es solo oral).
//   · MS-1 y MS-2 con mini-juego visual + audio (uno/muchos y niño/niña).
//   · MS-3 ordena las fichas en pantalla mientras escucha la frase (sin dados).
//   · PR-1 y PR-2 registran la respuesta del niño por voz o por escrito.
//   · PR-3 con audio en las opciones y refuerzo inmediato; PR-4 clarificado
//     con práctica de micrófono de la fórmula "¿cómo?".
//   · Explicación en lenguaje sencillo de la escala EPT-3 en la evaluación.
//
// Navegación: navigation.navigate('ExercisePlayer', { id?: string; ids?: string[] })
//   · Con `ids` -> sesión con esa lista de ejercicios (p. ej. todos los prescritos).
//   · Con `id`  -> sesión de un solo ejercicio.
//   · Sin nada  -> sesión por defecto (plan prescrito de ejemplo).
// ============================================================================
import { ScreenHeader } from './ui/ScreenHeader';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, Pressable, ScrollView,
} from 'react-native';
import { V } from './valeriaTheme';
import { readActivePatient, appendSessionHistory } from './valeriaPatients';
import { useT } from './i18n';
import { registerSession, SessionReward } from './valeriaGamification';
import { logStimulation, FollowArea } from './valeriaFollowUp';
import { getExercisesForBlock } from './valeriaExerciseMeta';
// Área del ejercicio para el registro de seguimiento: la del bloque que lo contiene (null si es desconocido).
const areaForExercise = (id: string): FollowArea | null =>
  (['audicion', 'lenguaje', 'tea', 'dislexia', 'atencion'] as const).find((b) => getExercisesForBlock(b).some((e) => e.id === id)) ?? null;
import { luaSessionReward, cancelSessionReward } from './valeriaLuaSession';
import { BlockIcon } from './ValeriaBlockIcons';
import { speakToChild, speakToChildSeq, speakWordSlow, stopSpeaking, praisePhrase, almostPhrase, normalizeSpeech } from './valeriaVoice';
import { SpeakButton, MicPracticeCard, ResponseCaptureCard } from './ValeriaVoiceUI';
import { ValeriaSessionBreakOverlay, pickSessionBreak, SessionBreak } from './ValeriaSessionBreakOverlay';
import { useActiveTimeMonitor } from './valeriaActiveTimeMonitor';
import { ValeriaAdultChaosPanel } from './ValeriaAdultChaosPanel';
import { ValeriaDistractorCat } from './ValeriaDistractorCat';
import { ValeriaPragmaticBreakOverlay } from './ValeriaPragmaticBreak';
import { releaseNoise } from './valeriaNoise';
import { AUDICION_META, LENGUAJE_META, TEA_META, DISLEXIA_META, ATENCION_META } from './valeriaExerciseMeta';
import { markBlockCompleted, trackUnknownExercise } from './valeriaTelemetry';
import { getUiLang } from './valeriaUiLang';
import { Exercise, DEFAULT_SESSION, dbFor, variantsFor, emoForLocale, sessionDoneLeadFor, touchImageHintFor, emotionQuestionFor } from './valeriaExerciseBank';
import { getLocale } from './valeriaLocale';
import { useActiveAulaSupports } from './ValeriaAula/aulaSession';
import { MessageSquare } from 'lucide-react-native';
import { QuickCaaSheet } from './ui/QuickCaaSheet';
import { ValeriaCaregiverVoiceCard } from './ValeriaCaregiverVoiceCard';
import { stopCaregiverPlayback } from './valeriaCaregiverVoice';
import { playerStyles as s } from './player/playerStyles';
import { ConfettiBurst, ZoomModal } from './player/PlayerPrimitives';
import { PlayerStageView } from './player/PlayerStageView';
import { PlayerDoneCard } from './player/PlayerDoneCard';

// Conjuntos de ids por bloque para marcar el hito de "bloque completado" (SUS).
const AUD_IDS = new Set(AUDICION_META.map((m) => m.id));
const LEN_IDS = new Set(LENGUAJE_META.map((m) => m.id));
const TEA_IDS = new Set(TEA_META.map((m) => m.id));
const DIX_IDS = new Set(DISLEXIA_META.map((m) => m.id));
const AT_IDS = new Set(ATENCION_META.map((m) => m.id));


// ----------------------------------------------------------------------------
// Componente principal
// ----------------------------------------------------------------------------
export const ValeriaExercisePlayerScreen: React.FC<{ navigation: any; route?: any }> = ({ navigation, route }) => {
  const t = useT();
  // Reloj de las 20-20-20. Corre mientras esta pantalla esté montada, que es lo
  // que cuenta como terapia activa: el hub y los ajustes no. Solo acumula; la
  // sugerencia la pinta la pausa activa y la ejecuta el adulto.
  useActiveTimeMonitor(true);
  // Banco de la variedad activa (fijado al montar): en es-DO aplica los overrides
  // dominicanos (léxico, consignas y plural por determinante · QH-2.3).
  const loc = useRef(getLocale()).current;
  // Idioma de la interfaz, fijado igual que la variedad: dentro de una sesión
  // ya empezada no se cambia ninguno de los dos ejes. Lo que se le dice al niño
  // sigue saliendo de `loc`; lo que lee el adulto —nombre, categoría, edad,
  // rótulo de etapa, material y el criterio EPT-3 con el que puntúa— sale de
  // `uiLang`, porque es interfaz y no terapia (§5.1 del plan en-US).
  const uiLang = useRef(getUiLang()).current;
  const db = useRef(dbFor(loc, uiLang)).current;
  const variantsMap = useRef(variantsFor(loc, uiLang)).current;
  // Constantes de pantalla localizadas por variedad (emociones, cierre de
  // sesión, pista y etiquetas de plural): en eu son vascas (HiTZ).
  const emo = useRef(emoForLocale(loc)).current;
  const emoQuestion = emotionQuestionFor(loc);
  const startId: string | undefined = route?.params?.id;
  const startIds: string[] | undefined = route?.params?.ids;
  const sessionIds = useMemo(() => {
    if (Array.isArray(startIds)) {
      const valid = startIds.filter((i) => typeof i === 'string' && db[i]);
      if (valid.length) return valid;
    }
    return startId && db[startId] ? [startId] : DEFAULT_SESSION;
  }, [startId, startIds, db]);

  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<number[]>([]);
  const [picked, setPicked] = useState(0);
  const [locking, setLocking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [reward, setReward] = useState<SessionReward | null>(null);
  // Salir de la pantalla corta el desfile del premio en el aparato y deja a la
  // gata neutra. Sin esto, cerrar a los dos segundos deja una insignia puesta
  // en el cristal hasta que caduque la concesión.
  useEffect(() => () => { cancelSessionReward(); stopCaregiverPlayback(); }, []);

  // Progresión Inicial → Intermedio → Avanzado dentro del ejercicio actual.
  const [subIdx, setSubIdx] = useState(0);
  const [levelScores, setLevelScores] = useState<number[]>([]);
  // estado efímero de mini-juego
  const [fillPick, setFillPick] = useState('');
  const [intruderPick, setIntruderPick] = useState(-1);
  const [emotionPick, setEmotionPick] = useState('');
  // FF-1: unir imagen ↔ vocal (imagen seleccionada, imágenes ya unidas y vocal errónea que parpadea)
  const [matchSel, setMatchSel] = useState(-1);
  const [matchOk, setMatchOk] = useState<boolean[]>([]);
  const [wrongVowel, setWrongVowel] = useState('');
  // SE-2 / MS-2: elegir la imagen correcta tras el audio
  const [choicePick, setChoicePick] = useState(-1);
  // MS-1: tarjeta con uno / tarjeta con muchos
  const [pluralPick, setPluralPick] = useState<'' | 'one' | 'many'>('');
  // MS-3: fichas tocadas en orden para construir la frase
  const [orderPicks, setOrderPicks] = useState<number[]>([]);
  // MS-4: ficha elegida en cada ranura de la cuadrícula sintáctica (null = vacía).
  // Una por ranura y en el orden que declara el banco, que NO es el mismo en
  // todas las lenguas (el euskera pone el verbo al final).
  const [composePicks, setComposePicks] = useState<(number | null)[]>([]);
  // DX-5: letras objetivo encontradas en la rejilla de rotaciones (+ fallo que parpadea)
  const [rotFound, setRotFound] = useState<boolean[]>([]);
  const [rotWrongIdx, setRotWrongIdx] = useState(-1);
  // Botonera de Juez (DX-3/DX-4): veredicto MANUAL del adulto cuando el STT
  // falla o va lento en hardware de gama baja ("Lo dijo" / "Casi").
  const [judgePick, setJudgePick] = useState<'' | 'ok' | 'almost'>('');
  // DX-4: contador de ensayos con límite rígido (fatiga cognitiva) + cápsula
  // TPR de descarga lanzada UNA sola vez al alcanzar el límite.
  const [trials, setTrials] = useState(0);
  const [capsuleLaunched, setCapsuleLaunched] = useState(false);
  // TEA-1: Sello Doble con instigación retardada (Time Delay): el botón queda
  // bloqueado N segundos entre sellos; el adulto lo retiene hasta contacto visual.
  const [selloCount, setSelloCount] = useState(0);
  const [selloCooldown, setSelloCooldown] = useState(0);
  // Explicación en lenguaje llano de la escala EPT-3
  const [eptInfoOpen, setEptInfoOpen] = useState(false);
  // Respuestas libres registradas (voz o escrito) por código de ejercicio;
  // al terminar, se guardan con la sesión en el historial de Resultados.
  const capturesRef = useRef<Record<string, { name: string; text: string }>>({});
  // zoom de imagen
  const [zoom, setZoom] = useState<{ emoji: string; cap: string } | null>(null);
  // cápsula TPR entre ejercicios
  const [activeBreak, setActiveBreak] = useState<SessionBreak | null>(null);
  // Panel del adulto (Fase 2): controles SIEMPRE manuales del caos comunicativo.
  const [distractorOn, setDistractorOn] = useState(false);
  const [pragmaticOpen, setPragmaticOpen] = useState(false);
  // ronda de contenido dentro del ejercicio (banco VARIANTS)
  const [round, setRound] = useState(0);
  // nombre real del paciente activo para la cabecera
  const [patientName, setPatientName] = useState('');
  const [caaOpen, setCaaOpen] = useState(false);
  const aulaSupports = useActiveAulaSupports();
  const aulaHideChaos = aulaSupports.includes('pantalla_simple') || aulaSupports.includes('sin_ruido') || aulaSupports.includes('modo_calma');
  const aulaPicto = aulaSupports.includes('pictogramas');
  const aulaPoint = aulaSupports.includes('respuesta_senalar');

  const baseEx = db[sessionIds[idx]] ?? db.ff1;
  // Siguiente ejercicio de la sesión (undefined en el último): lo consume la
  // tarjeta de anticipación de la transición.
  const nextEx = idx + 1 < sessionIds.length ? db[sessionIds[idx + 1]] : undefined;
  const variants = variantsMap[sessionIds[idx]] ?? [];
  const totalRounds = variants.length;
  // Ejercicio efectivo de la ronda actual: los campos de la variante pisan a los base.
  const ex: Exercise = totalRounds ? { ...baseEx, ...variants[round % totalRounds] } : baseEx;
  const total = sessionIds.length;
  const curLevel = ex.levels?.[subIdx];

  useEffect(() => {
    (async () => {
      try {
        const p = await readActivePatient();
        const nombre = p?.nombre ?? '';
        if (typeof nombre === 'string' && nombre.trim()) setPatientName(nombre.trim());
      } catch (e) { /* sin ficha activa */ }
    })();
  }, []);

  const mounted = useRef(true);
  // Silencia la voz de la app al cambiar de ejercicio y al salir de la pantalla.
  useEffect(() => { stopSpeaking(); }, [idx, subIdx]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; clearGameTimers(); stopSpeaking(); releaseNoise(); };
  }, []);

  // Vuelve arriba al cambiar de ejercicio o nivel: la evaluación se toca al
  // final de la página, y sin este reset el siguiente ejercicio aparecía ya
  // desplazado al fondo — parecía que la sesión no avanzaba.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [adultOpen, setAdultOpen] = useState(false);
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [idx, subIdx, finished]);

  const resetEphemeral = () => {
    clearGameTimers();
    setFillPick(''); setIntruderPick(-1); setEmotionPick('');
    setMatchSel(-1); setMatchOk([]); setWrongVowel('');
    setChoicePick(-1); setPluralPick(''); setOrderPicks([]); setComposePicks([]);
    setRotFound([]); setRotWrongIdx(-1); setJudgePick('');
    setTrials(0); setCapsuleLaunched(false);
  };

  const nextRound = () => {
    stopSpeaking();
    setRound((r) => r + 1);
    resetEphemeral();
  };

  const openZoom = (emoji: string, cap: string) => setZoom({ emoji, cap });

  // Feedback hablado de los mini-juegos táctiles: celebrar el acierto y animar
  // en el fallo, con frases rotativas para que no suene enlatado.
  const speakVerdict = (ok: boolean) => speakToChild(ok ? praisePhrase() : almostPhrase());

  // Vocal inicial de una palabra sin tildes: águila → A (para FF-1).
  // Reutiliza la normalización de acentos del motor de voz.
  const initialVowel = (cap: string) => normalizeSpeech(cap).charAt(0).toUpperCase();

  // Timers efimeros de los mini-juegos: se guardan para poder cancelarlos al
  // cambiar de ejercicio/ronda o al salir de la pantalla.
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const orderTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rotTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const synTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pickTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clearGameTimers = () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (orderTimer.current) clearTimeout(orderTimer.current);
    if (rotTimer.current) clearTimeout(rotTimer.current);
    if (synTimer.current) clearTimeout(synTimer.current);
    if (pickTimer.current) clearTimeout(pickTimer.current);
  };
  useEffect(() => () => clearGameTimers(), []);

  // TEA-1 · Sello Doble: al entrar en el ejercicio (o cambiar de ronda) el
  // botón arranca bloqueado el Time Delay completo; cada sello lo re-bloquea.
  useEffect(() => {
    setSelloCount(0);
    setSelloCooldown(ex.timeDelaySec ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, round]);
  useEffect(() => {
    if (selloCooldown <= 0) return;
    const t = setTimeout(() => setSelloCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [selloCooldown]);

  // DX-3 · Síntesis fonémica rítmica: emite cada fonema AISLADO con la latencia
  // forzada del protocolo (phonemeGapMs, 500 ms) tras acabar el audio anterior.
  const playPhonemes = () => {
    const phs = ex.phonemes ?? [];
    if (!phs.length) return;
    stopSpeaking();
    clearTimeout(synTimer.current);
    const gap = ex.phonemeGapMs ?? 500;
    const step = (i: number) => {
      if (!mounted.current || i >= phs.length) return;
      let advanced = false;
      const advance = () => {
        if (advanced || !mounted.current) return;
        advanced = true;
        clearTimeout(synTimer.current);
        synTimer.current = setTimeout(() => step(i + 1), gap);
      };
      synTimer.current = setTimeout(advance, 5000);
      speakWordSlow(phs[i], { onDone: advance, onError: advance });
    };
    step(0);
  };

  // DX-5 · Rastreo de rotaciones: tocar la grafía objetivo la fija en verde;
  // tocar una gemela girada (b/d, p/q) parpadea en rojo y anima a seguir. Los
  // toques FUERA de las fichas los captura ValeriaMisclickBoundary (mapa X,Y).
  const tapRotation = (i: number) => {
    const rt = ex.rotationTargets!;
    if (rotFound[i]) return;
    if (rt.grid[i] === rt.target) {
      const next = [...rotFound]; next[i] = true;
      setRotFound(next);
      const remaining = rt.grid.filter((g, k) => g === rt.target && !next[k]).length;
      if (remaining === 0) speakVerdict(true);
    } else {
      setRotWrongIdx(i);
      speakVerdict(false);
      clearTimeout(rotTimer.current);
      rotTimer.current = setTimeout(() => setRotWrongIdx(-1), 900);
    }
  };

  // DX-6 · Denominación Rápida (RAN): la matriz se nombra y toca en ORDEN de
  // lectura (izquierda→derecha). La app solo marca el avance; no nombra los
  // dibujos (lo hace el niño) ni cronometra (el estresor es la persecución
  // dactilar ANALÓGICA del adulto). Reutiliza rotFound/rotWrongIdx.
  const tapRan = (i: number) => {
    const nextExpected = rotFound.filter(Boolean).length;
    if (rotFound[i]) return;
    if (i === nextExpected) {
      // Solo se avanza en orden estricto, así que lo marcado es siempre el
      // prefijo [0..i-1] y basta con fijar la posición actual.
      const next = [...rotFound];
      next[i] = true;
      setRotFound(next);
      if (i + 1 === ex.tiles!.length) speakVerdict(true);
    } else {
      setRotWrongIdx(i);
      clearTimeout(rotTimer.current);
      rotTimer.current = setTimeout(() => setRotWrongIdx(-1), 900);
    }
  };

  // DX-4 · Criba de pseudopalabras: cada veredicto del Juez consume un ensayo.
  // Al llegar al límite rígido se intercala UNA cápsula TPR de descarga.
  const judgeTrial = (ok: boolean) => {
    if (!ex.maxTrials || trials >= ex.maxTrials) return;
    const next = trials + 1;
    setTrials(next);
    setJudgePick(ok ? 'ok' : 'almost');
    speakVerdict(ok);
    if (next >= ex.maxTrials && !capsuleLaunched) {
      setCapsuleLaunched(true);
      setActiveBreak(pickSessionBreak());
    }
  };

  // Botonera de Juez compartida (DX-3/DX-4): veredicto manual del adulto
  // cuando el reconocimiento de voz falla o el hardware va lento.
  const judgeButtons = (disabled: boolean, onJudge: (ok: boolean) => void) => (
    <View style={s.judgeRow}>
      <Pressable
        disabled={disabled}
        onPress={() => onJudge(true)}
        accessibilityRole="button" accessibilityLabel={t.player.judgeSaidItA11y}
        style={[s.judgeBtn, s.judgeBtnOk, disabled && { opacity: 0.4 }]}
      >
        <BlockIcon name="check" color={V.color.textPrimary} size={22} />
        <Text style={s.judgeBtnTxt}>{t.player.judgeSaidIt}</Text>
      </Pressable>
      <Pressable
        disabled={disabled}
        onPress={() => onJudge(false)}
        accessibilityRole="button" accessibilityLabel={t.player.judgeAlmostA11y}
        style={[s.judgeBtn, s.judgeBtnAlmost, disabled && { opacity: 0.4 }]}
      >
        <BlockIcon name="repeat" color={V.color.textPrimary} size={22} />
        <Text style={s.judgeBtnTxt}>{t.player.judgeAlmost}</Text>
      </Pressable>
    </View>
  );

  // FF-1 · unir imagen ↔ vocal: tocar la imagen la nombra en voz alta y la
  // selecciona; tocar después una vocal comprueba la unión en la tablet.
  const tapMatchTile = (i: number) => {
    if (matchOk[i]) return;
    setMatchSel(i);
    speakWordSlow(ex.tiles![i].cap);
  };
  const tapMatchVowel = (v: string) => {
    if (matchSel < 0) { speakToChild(touchImageHintFor(loc)); return; }
    if (initialVowel(ex.tiles![matchSel].cap) === v) {
      setMatchOk((prev) => { const n = [...prev]; n[matchSel] = true; return n; });
      setMatchSel(-1);
      speakVerdict(true);
    } else {
      setWrongVowel(v);
      speakVerdict(false);
      clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setWrongVowel(''), 900);
    }
  };

  // MS-3 · construir la frase tocando las fichas en orden (quién → qué hace →
  // qué cosa). Si el orden final no es correcto, se anima y se reinicia.
  const tapOrderTile = (i: number) => {
    if (orderPicks.includes(i)) return;
    const next = [...orderPicks, i];
    setOrderPicks(next);
    if (next.length === ex.parts!.length) {
      const okOrder = next.every((p, k) => p === k);
      if (okOrder) speakToChildSeq([praisePhrase(), ex.sentence!]);
      else {
        speakToChild(almostPhrase());
        clearTimeout(orderTimer.current);
        orderTimer.current = setTimeout(() => setOrderPicks([]), 1400);
      }
    } else {
      speakWordSlow(ex.parts![i].cap);
    }
  };

  // MS-4 · colocar o retirar una ficha en su ranura. No hay respuesta correcta
  // que comprobar: el niño compone la frase que quiere, y por eso no se felicita
  // ni se corrige aquí. Cada toque locuta la pieza, que es el modelo que va a
  // repetir; volver a tocar la ficha ya puesta vacía la ranura.
  const tapComposeOption = (slotIdx: number, optIdx: number, cap: string) => {
    const total = ex.composeSlots!.length;
    setComposePicks((prev) => {
      const next = Array.from({ length: total }, (_, k) => prev[k] ?? null);
      next[slotIdx] = next[slotIdx] === optIdx ? null : optIdx;
      return next;
    });
    speakWordSlow(cap);
  };

  const pick = (val: number) => {
    if (locking || finished) return;
    setPicked(val);
    setLocking(true);
    if (pickTimer.current) clearTimeout(pickTimer.current);
    pickTimer.current = setTimeout(() => {
      pickTimer.current = undefined;
      // Si el ejercicio tiene niveles de dificultad, primero se recorren
      // Inicial → Intermedio → Avanzado antes de cerrar el ejercicio.
      if (ex.levels && subIdx + 1 < ex.levels.length) {
        setLevelScores((prev) => [...prev, val]);
        setSubIdx(subIdx + 1);
        setPicked(0); setLocking(false); resetEphemeral();
        return;
      }
      const exerciseScore = ex.levels
        ? Math.round([...levelScores, val].reduce((a, b) => a + b, 0) / (levelScores.length + 1))
        : val;
      const nextResults = [...results, exerciseScore];
      setResults(nextResults);
      if (idx + 1 >= total) {
        finish(nextResults);
      } else {
        setIdx(idx + 1); setSubIdx(0); setLevelScores([]); setRound(0);
        setPicked(0); setLocking(false); resetEphemeral();
        // Pausa activa sorpresa antes del siguiente ejercicio: cápsula TPR
        // clásica o Ruta de Rutina (TPR 2.0). La telemetría de inicio/fin/salto
        // vive dentro del propio overlay unificado.
        setActiveBreak(pickSessionBreak());
      }
    }, 620);
  };

  const finish = async (res: number[]) => {
    const avg = res.reduce((a, b) => a + b, 0) / res.length;
    const sessionName = total === 1 ? ex.name : t.player.sessionName;
    try {
      const d = new Date();
      // Respuestas libres registradas durante la sesión (PR-1, PR-2…): viajan
      // con la entrada del historial para que Resultados las muestre.
      const responses = Object.entries(capturesRef.current)
        .map(([code, r]) => ({ code, name: r.name, text: r.text }));
      await appendSessionHistory({
        date: `${d.getDate()} ${t.ling.months.split(' ')[d.getMonth()]}`,
        name: sessionName,
        avg: +avg.toFixed(1),
        note: avg >= 2.5 ? t.player.noteGreat
          : avg >= 1.8 ? t.player.noteGood
            : t.player.noteHard,
        completed: true,
        ...(responses.length ? { responses } : {}),
      });
    } catch (e) { /* almacenamiento no disponible */ }
    try {
      // Recompensas estilo Duolingo: XP, racha y logros.
      const premio = await registerSession(avg, res.length);
      const seenAreas = new Set<FollowArea>();
      for (const eid of sessionIds) {
        const area = areaForExercise(eid);
        if (area) seenAreas.add(area);
        else trackUnknownExercise(eid);
      }
      for (const area of seenAreas) void logStimulation(area);
      setReward(premio);
      // Y lo mismo en el cristal: la gata del aparato enseña la insignia y el
      // nivel a la vez que la tableta. Sin aparato emparejado no hace nada.
      luaSessionReward(premio);
    } catch (e) { /* gamificación no disponible */ }
    setResults(res);
    releaseNoise(); // fin de sesión: la Pista B no sobrevive a la pantalla de logros
    setFinished(true);
    // Telemetría: hito de bloque completado (Audición/Lenguaje según los ids de
    // la sesión) → puede disparar el SUS (rate-limited) al cerrar ≥4 bloques distintos.
    if (sessionIds.some((id) => AUD_IDS.has(id))) markBlockCompleted('audicion');
    if (sessionIds.some((id) => LEN_IDS.has(id))) markBlockCompleted('lenguaje');
    if (sessionIds.some((id) => TEA_IDS.has(id))) markBlockCompleted('tea');
    if (sessionIds.some((id) => DIX_IDS.has(id))) markBlockCompleted('dislexia');
    // Celebración hablada para el niño al cerrar la sesión (frase rotativa).
    speakToChildSeq([sessionDoneLeadFor(loc), praisePhrase()]);
  };

  // Cuenta atrás hacia Resultados. El updater solo decrementa; la navegación
  // vive en su propio efecto: hacer navigate() DENTRO del updater de estado
  // hacía que en algunos dispositivos la redirección automática se perdiera
  // (bug reportado: al terminar el ejercicio no avanzaba a resultados).
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => {
    if (!finished) return;
    timerRef.current = setInterval(() => setCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [finished]);
  useEffect(() => {
    if (finished && countdown === 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      navigation.navigate('Results');
    }
  }, [finished, countdown]);

  const restart = () => {
    clearInterval(timerRef.current);
    capturesRef.current = {};
    setIdx(0); setSubIdx(0); setLevelScores([]); setResults([]); setPicked(0); setLocking(false);
    setFinished(false); setCountdown(10); setReward(null); setActiveBreak(null); setRound(0); resetEphemeral();
  };

  const sumAvg = results.length ? results.reduce((a, b) => a + b, 0) / results.length : 0;
  const fullStars = Math.round(sumAvg);
  const starStr = (n: number) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  // --------------------------------------------------------------------------
  return (
    <View style={s.flex}>
      {/* ===== Cabecera turquesa unificada ===== */}
      <ScreenHeader onBack={() => { clearInterval(timerRef.current); navigation.goBack(); }} backLabel={t.common.back}
        kicker={t.hub.kickerPractice} title={finished ? t.player.headerDone : t.player.headerPlaying}
        subtitle={`${patientName ? `${patientName} · ` : ''}${total === 1 ? ex.name : t.player.prescribedPlan(total)}`}
        badge={finished ? `${total} / ${total}` : `${idx + 1} / ${total}`}
        dots={{ total: sessionIds.length, index: idx, finished }} />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!finished ? (
          <>
            {/* Meta del ejercicio */}
            <View style={s.metaRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.metaName}>{ex.name}</Text>
                <Text style={s.metaCat}>{ex.category}</Text>
              </View>
              {!!ex.age && !curLevel && (
                <View style={s.levelBadge}>
                  <BlockIcon name="age" color={V.color.primaryDark} size={14} />
                  <Text style={s.levelBadgeTxt}>{ex.age}</Text>
                </View>
              )}
              {curLevel && (
                <View style={s.levelBadge}>
                  <Text style={s.levelBadgeTxt}>{curLevel.label} · {subIdx + 1}/{ex.levels!.length}</Text>
                </View>
              )}
            </View>

            {/* Lo del adulto (material, variantes y consigna) va PLEGADO en una
                sola pastilla: el niño ve primero la actividad. La consigna se
                sigue pudiendo oír con el botón grande, sin abrir nada. */}
            <View style={s.adultRow}>
              <SpeakButton text={curLevel ? curLevel.read : ex.read} label={t.player.listenPrompt} />
              <Pressable onPress={() => setCaaOpen(true)} style={s.adultToggle}
                accessibilityRole="button" accessibilityLabel={t.caa.openA11y}>
                <MessageSquare size={18} color={V.color.primaryDark} strokeWidth={2.4} />
                <Text style={s.adultToggleTxt}>{t.caa.openBtn}</Text>
              </Pressable>
              <Pressable onPress={() => setAdultOpen((v) => !v)} style={s.adultToggle}
                accessibilityRole="button" accessibilityState={{ expanded: adultOpen }} accessibilityLabel={t.player.step1Kicker}>
                <BlockIcon name="info" color={V.color.textPrimary} size={18} />
                <Text style={s.adultToggleTxt}>{adultOpen ? '⌃' : '⌄'}</Text>
              </Pressable>
            </View>
            {adultOpen && (
              <View style={{ gap: 12 }}>
            {/* Material real necesario: se anuncia ANTES de empezar la actividad */}
            {!!ex.materials && (
              <View style={s.materialsCard}>
                <BlockIcon name="material" color={V.color.primaryDark} size={20} />
                <View style={{ flex: 1 }}>
                  <Text style={s.materialsKicker}>{t.player.materialsKicker}</Text>
                  <Text style={s.materialsTxt}>{ex.materials}</Text>
                </View>
              </View>
            )}

            {/* Otras formas de hacer la MISMA actividad. Repetida siempre igual,
                el niño anticipa la respuesta y la ejecuta de forma mecánica
                (ACOPROS): con esto el adulto puede alternar entre sesiones sin
                cambiar de ejercicio ni de objetivo. */}
            {!!ex.proposals?.length && (
              <View style={s.proposalsCard}>
                <Text style={s.proposalsKicker}>{t.player.proposalsKicker}</Text>
                {ex.proposals.map((p) => (
                  <View key={p} style={s.proposalRow}>
                    <Text style={s.proposalDot}>·</Text>
                    <Text style={s.proposalTxt}>{p}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={s.instructionCard}>
              <View style={s.instructionHead}>
                <View style={s.instructionIcon}><BlockIcon name="speaker" color="#ffffff" size={20} /></View>
                {/* flex:1: sin él, el subtítulo largo se salía de la tarjeta */}
                <View style={{ flex: 1 }}>
                  <Text style={s.instructionKicker}>{t.player.step1Kicker}</Text>
                  <Text style={s.instructionSmall}>{t.player.step1Small}</Text>
                </View>
              </View>
              <Text style={s.instructionText}>{curLevel ? curLevel.read : ex.read}</Text>
            </View>

            {!curLevel && (() => {
              const homeWord = (
                ex.phrase?.trim()
                || ex.micTarget?.trim()
                || (ex.options && typeof ex.optionAnswer === 'number' ? ex.options[ex.optionAnswer]?.cap : '')
                || ex.tiles?.[0]?.cap
                || ex.plural?.capPlural
                || ''
              ).trim();
              return homeWord ? <ValeriaCaregiverVoiceCard word={homeWord} /> : null;
            })()}

              </View>
            )}

            {/* ===== Stage / mini-juego ===== */}
            <View style={s.stageCard}>
              <Text style={s.stageLabel}>{t.player.step2(curLevel ? t.player.levelLabel(curLevel.label) : (ex.stageLabel ?? t.player.guidedActivity).toUpperCase())}</Text>
              {(aulaPicto || aulaPoint) && (
                <View style={s.roundRow}>
                  <Text style={s.roundLbl}>{[aulaPicto ? t.aula.remindPicto : '', aulaPoint ? t.aula.remindPoint : ''].filter(Boolean).join(' · ')}</Text>
                </View>
              )}

              {/* Selector de ronda: contenido nuevo sin salir del ejercicio */}
              {!curLevel && totalRounds > 1 && (
                <View style={s.roundRow}>
                  <Text style={s.roundLbl}>{t.player.roundOf((round % totalRounds) + 1, totalRounds)}</Text>
                  <Pressable onPress={nextRound} style={s.roundBtn} accessibilityRole="button" accessibilityLabel={t.player.newRoundA11y}>
                    <BlockIcon name="repeat" color={V.color.primaryDark} size={15} />
                    <Text style={s.roundBtnTxt}>{t.player.newRound}</Text>
                  </Pressable>
                </View>
              )}

              <PlayerStageView
                ex={ex}
                curLevel={curLevel}
                loc={loc}
                emo={emo}
                emoQuestion={emoQuestion}
                openZoom={openZoom}
                speakVerdict={speakVerdict}
                initialVowel={initialVowel}
                judgeButtons={judgeButtons}
                matchSel={matchSel}
                matchOk={matchOk}
                wrongVowel={wrongVowel}
                tapMatchTile={tapMatchTile}
                tapMatchVowel={tapMatchVowel}
                fillPick={fillPick}
                setFillPick={setFillPick}
                intruderPick={intruderPick}
                setIntruderPick={setIntruderPick}
                emotionPick={emotionPick}
                setEmotionPick={setEmotionPick}
                choicePick={choicePick}
                setChoicePick={setChoicePick}
                pluralPick={pluralPick}
                setPluralPick={setPluralPick}
                orderPicks={orderPicks}
                setOrderPicks={setOrderPicks}
                tapOrderTile={tapOrderTile}
                composePicks={composePicks}
                setComposePicks={setComposePicks}
                tapComposeOption={tapComposeOption}
                rotFound={rotFound}
                setRotFound={setRotFound}
                rotWrongIdx={rotWrongIdx}
                setRotWrongIdx={setRotWrongIdx}
                tapRotation={tapRotation}
                tapRan={tapRan}
                playPhonemes={playPhonemes}
                judgePick={judgePick}
                setJudgePick={setJudgePick}
                trials={trials}
                judgeTrial={judgeTrial}
                selloCount={selloCount}
                setSelloCount={setSelloCount}
                selloCooldown={selloCooldown}
                setSelloCooldown={setSelloCooldown}
                launchManualBreak={() => setActiveBreak(pickSessionBreak())}
              />

              {/* Registro de respuesta libre (voz o escrito) y práctica de micro
                  dirigida: pedidos por los evaluadores en pragmática. */}
              {!curLevel && !!ex.capture && (
                <ResponseCaptureCard
                  // key por ejercicio: sin ella React reutiliza la misma tarjeta
                  // entre PR-1 y PR-2 y la respuesta anterior quedaba a la vista.
                  key={ex.code}
                  prompt={ex.capture}
                  onCapture={(t) => {
                    const clean = t.trim();
                    if (clean) capturesRef.current[ex.code] = { name: ex.name, text: clean };
                    else delete capturesRef.current[ex.code];
                  }}
                />
              )}
              {!curLevel && !!ex.micTarget && <MicPracticeCard target={ex.micTarget} prompt={ex.micPrompt} altTargets={ex.micAlt} />}

              <View style={s.zoomTipRow}>
                <BlockIcon name="zoom" color={V.color.textSecondary} size={13} />
                <Text style={s.zoomTip}>{t.player.zoomTip}</Text>
              </View>
            </View>

            {/* Versión en movimiento */}
            <View style={s.moveCard}>
              <View style={s.moveHead}>
                <View style={s.moveIcon}><BlockIcon name="move" color={V.color.primaryDark} size={19} /></View>
                <Text style={s.moveKicker}>{t.player.step3Kicker}</Text>
                <View style={{ marginLeft: 'auto' }}>
                  <SpeakButton text={ex.move} voice="child" compact />
                </View>
              </View>
              <Text style={s.moveTxt}>{ex.move}</Text>
            </View>

            {/* Espera */}
            <View style={s.waitRow}>
              <BlockIcon name="hearing" color={V.color.primaryDark} size={16} />
              <Text style={s.waitTxt}>{t.player.waitTxt}</Text>
            </View>

            {/* ===== Evaluación EPT-3 ===== */}
            <View style={s.scoreCard}>
              <Text style={s.scoreKicker}>{t.player.step4Kicker}</Text>
              <Text style={s.scoreTitle}>{t.player.scoreTitle}</Text>
              <Text style={s.scoreSub}>
                {totalRounds > 1 && !curLevel ? t.player.scoreSubRounds : t.player.scoreSub}
              </Text>
              {/* Explicación en lenguaje llano de la escala (los evaluadores
                  señalaron que "EPT-3" no se explica fuera del manual). */}
              <Pressable
                onPress={() => setEptInfoOpen((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={t.player.eptToggleA11y}
                style={s.eptInfoBtn}
              >
                <BlockIcon name="info" color={V.color.primaryDark} size={15} />
                <Text style={s.eptInfoBtnTxt}>{t.player.eptToggle}</Text>
              </Pressable>
              {eptInfoOpen && (
                <View style={s.eptInfoBox}>
                  <Text style={s.eptInfoTxt}>{t.player.eptExplain}</Text>
                </View>
              )}
              {[1, 2, 3].map((val) => {
                const on = picked === val;
                return (
                  <Pressable key={val} onPress={() => pick(val)} style={[s.scoreRow, on && s.scoreRowOn]}>
                    <View style={s.scoreStarsCol}>
                      <Text style={[s.scoreStars, { color: on ? V.color.star : '#dfe5e4' }]}>{starStr(val)}</Text>
                      <Text style={[s.scoreNum, { color: on ? '#92711a' : '#c2cbca' }]}>{val}★</Text>
                    </View>
                    <Text style={[s.scoreText, { color: on ? V.color.textPrimary : V.color.textSecondary }]}>{ex.ept[val - 1]}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Anticipación de la transición (ACOPROS, sobre M-6): al puntuar se
                pasa al ejercicio siguiente de golpe, y el cambio sin avisar es
                justo lo que descoloca a los niños que peor llevan las
                transiciones. Se enseña qué viene ANTES de tocar la puntuación,
                para que el adulto pueda anunciarlo. Vale para toda la sesión, no
                solo para M-6: es el mismo problema en cualquier bloque. */}
            {!!nextEx && (
              <View style={s.nextUpCard}>
                <BlockIcon name="next" color={V.color.primaryDark} size={18} />
                <View style={{ flex: 1 }}>
                  <Text style={s.nextUpKicker}>{t.player.nextUpKicker}</Text>
                  <Text style={s.nextUpTxt}>{nextEx.name}</Text>
                </View>
              </View>
            )}

            {/* ===== Panel del adulto · caos comunicativo (Fase 2) ===== */}
            {!aulaHideChaos && (
              <ValeriaAdultChaosPanel
                distractorOn={distractorOn}
                onDistractorChange={setDistractorOn}
                onLaunchPragmatic={() => setPragmaticOpen(true)}
              />
            )}
          </>
        ) : (
          /* ===== Completado ===== */
          <PlayerDoneCard
            total={total}
            reward={reward}
            sumAvg={sumAvg}
            fullStars={fullStars}
            starStr={starStr}
            results={results}
            sessionIds={sessionIds}
            db={db}
            countdown={countdown}
            onSeeResults={() => { clearInterval(timerRef.current); navigation.navigate('Results'); }}
            onRestart={restart}
          />
        )}
      </ScrollView>

      {/* Confeti al completar */}
      {finished && <ConfettiBurst />}

      {/* ===== Zoom de imagen ===== */}
      <ZoomModal emoji={zoom?.emoji ?? ''} cap={zoom?.cap ?? ''} visible={!!zoom} onClose={() => setZoom(null)} />

      {/* ===== Distractor periférico (doble tarea): solo si el adulto lo activó ===== */}
      {!aulaHideChaos && distractorOn && !finished && <ValeriaDistractorCat />}

      {/* ===== Pausa activa entre ejercicios: cápsula TPR o Ruta de Rutina ===== */}
      {activeBreak && !finished && (
        <ValeriaSessionBreakOverlay
          brk={activeBreak}
          onDone={() => setActiveBreak(null)}
          onSkip={() => setActiveBreak(null)}
        />
      )}

      {/* ===== Quiebre pragmático lanzado desde el panel del adulto ===== */}
      {pragmaticOpen && <ValeriaPragmaticBreakOverlay onClose={() => setPragmaticOpen(false)} />}

      <QuickCaaSheet visible={caaOpen} onClose={() => setCaaOpen(false)} />
    </View>
  );
};

export default ValeriaExercisePlayerScreen;
