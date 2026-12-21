// ============================================================================
// Valeria+ · Aventuras con Lúa · Reproductor de Canciones
//
// · Acompañamiento musical instrumental 100% offline (síntesis local WAV con
//   controles reproducir / pausar / reiniciar y pulso visual). La app NO
//   recita la letra con TTS: la canta el adulto acompañando la melodía.
// · Botón de dibujo abre LuaFreeDrawScreen (lienzo libre contextualizado).
// · 3 ejercicios por canción:
//     1/3 Actividad interactiva (colores con muestra real, secuencia Pimpón
//         siempre barajada, frutas naranja y limón con ilustración, etc.)
//     2/3 Comprensión de la letra (distractores plausibles fuera de la letra)
//     3/3 Vocabulario clave / discriminación auditiva
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScreenHeader } from "../../ui/ScreenHeader";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useT } from "../../i18n";
import { BlockIcon } from "../../ValeriaBlockIcons";
import { CatPixel } from "../../ValeriaCatPixel";
import { FichaVisual } from "../../ValeriaPictograms";
import type { PictoKey } from "../../ValeriaPixelArt";
import { speakLuaToChild, speakLuaPraise } from "../luaSpeech";
import { LUA_COLORS, LUA_RADII } from "../Theme/luaTheme";
import { luaCompleteActivity, useLuaActivityCleanup } from "../luaActivityReward";
import { LuaSong, luaSongsFor } from "../index";
import { getLocale } from "../../valeriaLocale";
import { useVisualA11y } from "../../valeriaCalmMode";
import { areAllQuestionsCorrect, shuffleNotSolved } from "../luaGameLogic";
import {
  getMelodyDurationSec,
  pauseSongAccompaniment,
  playSongAccompaniment,
  SONG_MELODIES,
  stopSongAccompaniment,
} from "../luaSongAccompaniment";
import { FONT } from '../../ui/fonts';

interface Props {
  navigation: any;
  route: {
    params: {
      songId: string;
    };
  };
}

const COLOR_SWATCH_MAP: Record<string, string> = {
  rojo: '#E53935',
  vermello: '#E53935',
  naranja: '#FB8C00',
  laranxa: '#FB8C00',
  amarillo: '#FDD835',
  amarelo: '#FDD835',
  verde: '#43A047',
  azul: '#1E88E5',
  morado: '#8E24AA',
};

const getElementPic = (song: LuaSong, element: string, idx: number): PictoKey | undefined => {
  if (song.elementPics?.[element]) return song.elementPics[element];
  if (song.id === 'lua_song_08') return idx === 0 ? 'naranja' : 'limon';
  if (song.id === 'lua_song_05') return idx === 0 ? 'pollito' : 'gallina';
  return undefined;
};

const makeSeed = (): number =>
  Math.max(1, Math.floor((Date.now() % 1000000) + Math.random() * 100000));

export const LuaSongPlayerScreen: React.FC<Props> = ({ navigation, route }) => {
  useLuaActivityCleanup();
  const t = useT();
  const a11y = useVisualA11y();
  const insets = useSafeAreaInsets();
  const { songId } = route.params || {};
  const catalogo = useRef(luaSongsFor(getLocale())).current;

  const song: LuaSong | undefined =
    catalogo.find((s) => s.id === songId) || catalogo[0];

  const [sessionSeed, setSessionSeed] = useState<number>(makeSeed);
  const [finished, setFinished] = useState(false);
  const [tappedElements, setTappedElements] = useState<Record<string, boolean>>({});
  const [seqOrdered, setSeqOrdered] = useState<number[]>([]);
  const [seqCue, setSeqCue] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [exFeedback, setExFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});

  // Estado de acompañamiento musical offline
  const [isPlaying, setIsPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [activeLine, setActiveLine] = useState<number>(-1);
  const pulseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearPulse = useCallback(() => {
    if (pulseTimerRef.current) {
      clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setSessionSeed(makeSeed());
    setSeqOrdered([]);
    setSeqCue(null);
    setTappedElements({});
    setSelectedAnswers({});
    setExFeedback({});
    setFinished(false);
    setIsPlaying(false);
    setBeat(0);
    setActiveLine(-1);
    stopSongAccompaniment();
    clearPulse();
  }, [song?.id, clearPulse]);

  useEffect(() => () => {
    clearPulse();
    stopSongAccompaniment();
  }, [clearPulse]);

  const melody = song ? SONG_MELODIES[song.id] : undefined;
  const bpm = melody?.bpm ?? 96;
  const beatsPerMeasure = melody?.beatsPerMeasure ?? 4;

  const startVisualPulse = useCallback((restartLine = false) => {
    clearPulse();
    if (!song) return;
    if (restartLine) {
      setBeat(0);
      setActiveLine(0);
    } else if (activeLine < 0) {
      setActiveLine(0);
    }
    const msPerBeat = Math.round(60000 / Math.max(40, bpm));
    const totalBeats = melody ? Math.max(beatsPerMeasure, Math.round(getMelodyDurationSec(melody) / (msPerBeat / 1000))) : song.lyrics.length * beatsPerMeasure;
    pulseTimerRef.current = setInterval(() => {
      setBeat((prev) => {
        const next = (prev + 1) % totalBeats;
        const line = Math.floor((next / totalBeats) * song.lyrics.length) % song.lyrics.length;
        setActiveLine(line);
        return next;
      });
    }, msPerBeat);
  }, [clearPulse, song, bpm, melody, beatsPerMeasure, activeLine]);

  const handleTogglePlay = () => {
    if (!song) return;
    if (isPlaying) {
      pauseSongAccompaniment();
      clearPulse();
      setIsPlaying(false);
    } else {
      playSongAccompaniment(song.id, false);
      setIsPlaying(true);
      startVisualPulse(activeLine < 0);
    }
  };

  const handleRestartMusic = () => {
    if (!song) return;
    playSongAccompaniment(song.id, true);
    setIsPlaying(true);
    startVisualPulse(true);
  };

  const seqCards = useMemo(() => {
    if (!song || song.interactiveTask.actionType !== "sequence_ordering") return [];
    const elems = song.interactiveTask.elements ?? [];
    return shuffleNotSolved(elems, sessionSeed);
  }, [song, sessionSeed]);

  const quizExercises = song?.exercises ?? [];
  const correctCount = quizExercises.filter((ex) =>
    ex.options.some((opt) => opt.id === selectedAnswers[ex.id] && opt.isCorrect),
  ).length;
  const allQuizCorrect = areAllQuestionsCorrect(quizExercises, selectedAnswers);

  const handleFinish = useCallback(async () => {
    if (!song || !allQuizCorrect || finished) return;
    setFinished(true);
    speakLuaPraise();
    await luaCompleteActivity(song.lyrics.length + quizExercises.length);
  }, [song, allQuizCorrect, finished, quizExercises.length]);

  const handleTapElement = (element: string) => {
    setTappedElements((prev) => ({ ...prev, [element]: true }));
    speakLuaToChild(element);
  };

  const handleTapSeqCard = (idx: number, label: string, expectedPos: number) => {
    speakLuaToChild(label);
    if (seqOrdered.includes(idx)) return;
    if (expectedPos === seqOrdered.length) {
      const next = [...seqOrdered, idx];
      setSeqOrdered(next);
      setSeqCue(next.length === seqCards.length ? t.luaHub.evalTargetReinforcement : t.luaHub.gameSeqGood);
      if (next.length === seqCards.length) speakLuaPraise();
    } else {
      setSeqCue(t.luaHub.gameTryAgain);
    }
  };

  const handleAnswerExercise = (exId: string, optId: string, isCorrect: boolean, hint: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [exId]: optId }));
    if (isCorrect) {
      setExFeedback((prev) => ({
        ...prev,
        [exId]: { ok: true, msg: t.luaHub.storyCorrectAnswer },
      }));
      speakLuaPraise();
    } else {
      setExFeedback((prev) => ({
        ...prev,
        [exId]: { ok: false, msg: `${t.luaHub.storyRetryHint} ${hint}` },
      }));
      speakLuaToChild(hint);
    }
  };

  if (!song) {
    return (
      <View style={s.container}>
        <View style={s.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={s.backBtn}
            accessibilityRole="button"
            accessibilityLabel={t.common.back}
          >
            <Text style={s.backTxt}>{`‹ ${t.common.back}`}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const totalExercises = 1 + quizExercises.length;
  const visualPics = song.visualPics ?? [];

  return (
    <View style={[s.container, { backgroundColor: a11y.bg }]}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={t.hub.luaTitle} icon="song" title={song.title} subtitle={song.subtitle} />

      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner de consigna + ilustraciones destacadas (ej. Naranja y Limón) */}
        <View style={[s.audioControlCard, { borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.surface }]}>
          <CatPixel size={56} />
          <View style={s.audioControlText}>
            <Text style={[s.audioSongName, { fontSize: Math.round(16 * a11y.fontScale), color: a11y.textPrimary }]}>{song.title}</Text>
            <Text style={[s.audioSongDesc, { fontSize: Math.round(12.5 * a11y.fontScale), lineHeight: Math.round(17 * a11y.fontScale), color: a11y.textSecondary }]}>{song.consigna}</Text>
          </View>
        </View>

        {visualPics.length > 0 && (
          <View style={s.visualPicsRow}>
            {visualPics.map((pic, i) => (
              <View key={`${pic}-${i}`} style={s.visualPicCard}>
                <FichaVisual word="" emoji="" pic={pic} size={74} />
              </View>
            ))}
          </View>
        )}

        {/* Acompañamiento musical instrumental offline (sin recitar la letra) */}
        <View style={s.rhythmCard}>
          <View style={s.accompHeadRow}>
            <Text style={s.rhythmHeading}>{t.luaHub.songAccompTitle}</Text>
            <View style={s.dotsRow}>
              {Array.from({ length: beatsPerMeasure }).map((_, d) => {
                const on = isPlaying && (beat % beatsPerMeasure) === d;
                return <View key={d} style={[s.pulseDot, on && s.pulseDotOn]} />;
              })}
            </View>
          </View>
          <Text style={s.rhythmHint}>{t.luaHub.songSingNote}</Text>
          <View style={s.musicControlsRow}>
            <Pressable
              onPress={handleTogglePlay}
              style={[s.rhythmBtn, isPlaying && s.rhythmBtnOn]}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? t.luaHub.songPauseMusic : t.luaHub.songPlayMusic}
            >
              <Text style={s.rhythmBtnTxt}>
                {isPlaying ? t.luaHub.songPauseMusic : t.luaHub.songPlayMusic}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleRestartMusic}
              style={s.restartBtn}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.songRestartMusic}
            >
              <Text style={s.restartBtnTxt}>{t.luaHub.songRestartMusic}</Text>
            </Pressable>
          </View>
        </View>

        {/* Tarjeta de letra con resaltado visual del verso */}
        <View style={s.lyricsCard}>
          <View style={s.lyricsHeader}>
            <BlockIcon name="song" color={LUA_COLORS.coralDark} size={20} />
            <Text style={s.lyricsHeading}>{song.title}</Text>
          </View>
          {song.lyrics.map((line, idx) => (
            <Text
              key={idx}
              style={[s.lyricLine, isPlaying && activeLine === idx && s.lyricLineOn]}
            >
              {line}
            </Text>
          ))}
        </View>

        {/* Ejercicio 1/3: Tarea interactiva */}
        <View style={s.taskCard}>
          <Text style={s.exerciseKicker}>
            {`${t.luaHub.songExerciseStep(1, totalExercises)} · ${t.luaHub.songExerciseTask}`}
          </Text>
          <Text style={s.taskTitle}>{song.interactiveTask.title}</Text>
          <Text style={s.taskDesc}>{song.interactiveTask.description}</Text>

          {song.interactiveTask.actionType === "drawing" && (
            <Pressable
              style={s.taskActionBtn}
              onPress={() => navigation.navigate("LuaFreeDraw", {
                title: song.title,
                prompt: song.interactiveTask.description,
                pics: visualPics,
              })}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.storyOpenDrawing}
            >
              <Text style={s.taskActionTxt}>{t.luaHub.storyOpenDrawing}</Text>
            </Pressable>
          )}

          {/* Secuencia barajada (Pimpón): nunca empieza ya ordenada */}
          {song.interactiveTask.actionType === "sequence_ordering" && (
            <View>
              <Text style={s.seqHintTxt}>{t.luaHub.songSeqOrderHint}</Text>
              {seqCue ? (
                <View style={s.seqCueBox}>
                  <Text style={s.seqCueTxt}>{seqCue}</Text>
                </View>
              ) : null}
              <View style={s.seqGrid}>
                {seqCards.map((card, idx) => {
                  const pos = seqOrdered.indexOf(idx);
                  const elPic = song.elementPics?.[card.item];
                  return (
                    <Pressable
                      key={`${card.item}-${idx}`}
                      onPress={() => handleTapSeqCard(idx, card.item, card.expectedPos)}
                      style={[s.seqCard, pos >= 0 && s.seqCardDone]}
                      accessibilityRole="button"
                      accessibilityLabel={card.item} // i18n-exempt: elemento del catálogo clínico
                    >
                      {elPic ? (
                        <FichaVisual word="" emoji="" pic={elPic} size={46} />
                      ) : null}
                      <Text style={[s.seqCardTxt, pos >= 0 && s.elementPillTxtTapped]}>
                        {card.item}
                      </Text>
                      {pos >= 0 && (
                        <View style={s.seqBadge}>
                          <Text style={s.seqBadgeTxt}>{pos + 1}</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Resto de tareas interactivas (colores con muestra real, frutas con dibujo, etc.) */}
          {song.interactiveTask.actionType !== "sequence_ordering"
            && song.interactiveTask.elements
            && song.interactiveTask.elements.length > 0 && (
              <View style={s.elementsGrid}>
                {song.interactiveTask.elements.map((el, idx) => {
                  const isTapped = tappedElements[el];
                  const swatch = song.interactiveTask.actionType === "color_picker"
                    ? COLOR_SWATCH_MAP[el.trim().toLowerCase()]
                    : undefined;
                  const elPic = getElementPic(song, el, idx);
                  return (
                    <Pressable
                      key={el}
                      onPress={() => handleTapElement(el)}
                      style={[
                        s.elementPill,
                        (swatch || elPic) && s.elementPillRich,
                        isTapped && s.elementPillTapped,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={el} // i18n-exempt: elemento del catálogo clínico
                    >
                      {swatch ? (
                        <View style={[s.colorSwatch, { backgroundColor: swatch }]} />
                      ) : null}
                      {elPic ? (
                        <FichaVisual word="" emoji="" pic={elPic} size={38} />
                      ) : null}
                      <Text style={[s.elementPillTxt, isTapped && s.elementPillTxtTapped]}>
                        {el}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
          )}
        </View>

        {/* Ejercicios 2/3 y 3/3: comprensión y vocabulario con distractores reales */}
        {quizExercises.map((ex, i) => {
          const fb = exFeedback[ex.id];
          const labelKind = ex.kind === "comprehension"
            ? t.luaHub.songExerciseComprehension
            : t.luaHub.songExerciseVocab;
          return (
            <View key={ex.id} style={s.taskCard}>
              <Text style={s.exerciseKicker}>
                {`${t.luaHub.songExerciseStep(i + 2, totalExercises)} · ${labelKind}`}
              </Text>
              <View style={s.exPromptRow}>
                <Text style={[s.taskTitle, { flex: 1, marginBottom: 0 }]}>{ex.prompt}</Text>
                <Pressable
                  onPress={() => speakLuaToChild(ex.prompt)}
                  style={s.qSpeakBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t.luaHub.evalPlayAudio}
                >
                  <BlockIcon name="speaker" color={LUA_COLORS.primary} size={18} />
                </Pressable>
              </View>
              <View style={s.optionsCol}>
                {ex.options.map((opt) => {
                  const isSel = selectedAnswers[ex.id] === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => handleAnswerExercise(ex.id, opt.id, opt.isCorrect, ex.hint)}
                      style={[
                        s.optionItem,
                        isSel && (opt.isCorrect ? s.optionItemCorrect : s.optionItemChosen),
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={opt.text} // i18n-exempt: catálogo clínico dinámico
                    >
                      {opt.pic ? (
                        <FichaVisual word="" emoji="" pic={opt.pic} size={42} />
                      ) : null}
                      <Text
                        style={[
                          s.optionItemTxt,
                          { flex: 1 },
                          isSel && (opt.isCorrect ? s.optionCorrectTxt : s.optionChosenTxt),
                        ]}
                      >
                        {opt.text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {fb ? (
                <View style={[s.fbBox, fb.ok ? s.fbBoxOk : s.fbBoxNeutral]}>
                  <Text style={[s.fbTxt, fb.ok ? s.fbTxtOk : s.fbTxtNeutral]}>{fb.msg}</Text>
                </View>
              ) : null}
            </View>
          );
        })}

        {/* Cierre de la actividad */}
        <View style={s.finishCard}>
          {finished ? (
            <>
              <CatPixel size={64} />
              <Text style={s.finishDoneTxt}>{t.luaHub.activityDone}</Text>
            </>
          ) : (
            <Pressable
              style={[s.finishBtn, !allQuizCorrect && s.finishBtnLocked]}
              onPress={handleFinish}
              disabled={!allQuizCorrect}
              accessibilityRole="button"
              accessibilityState={{ disabled: !allQuizCorrect }}
              accessibilityLabel={allQuizCorrect
                ? t.luaHub.activityFinish
                : t.luaHub.songFinishLocked(correctCount, quizExercises.length)}
            >
              <Text style={s.finishBtnTxt}>
                {allQuizCorrect
                  ? t.luaHub.activityFinish
                  : t.luaHub.songFinishLocked(correctCount, quizExercises.length)}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  finishCard: {
    marginTop: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
  },
  finishBtn: {
    minHeight: 56,
    paddingHorizontal: 28,
    borderRadius: LUA_RADII.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUA_COLORS.primary,
  },
  finishBtnLocked: { backgroundColor: LUA_COLORS.borderStrong },
  finishBtnTxt: { fontFamily: FONT.bodyBold, color: LUA_COLORS.textOnPrimary, fontSize: 17, textAlign: "center" },
  finishDoneTxt: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: "800",
    color: LUA_COLORS.mintDark,
    textAlign: "center",
  },
  container: { flex: 1, backgroundColor: LUA_COLORS.background },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: LUA_COLORS.divider,
    backgroundColor: LUA_COLORS.surface,
  },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUA_COLORS.surfaceSubtle,
    marginRight: 12,
  },
  backTxt: { fontSize: 15, color: LUA_COLORS.textPrimary, fontWeight: "700" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
  audioControlCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 14,
  },
  audioControlText: { flex: 1, marginLeft: 12, marginRight: 10 },
  audioSongName: { fontSize: 16, fontWeight: "800", color: LUA_COLORS.textPrimary, marginBottom: 2 },
  audioSongDesc: { fontSize: 12.5, color: LUA_COLORS.textSecondary, lineHeight: 17 },
  visualPicsRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 14,
    marginBottom: 14,
  },
  visualPicCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.border,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rhythmCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.coralLight,
    gap: 10,
  },
  accompHeadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rhythmHeading: { fontSize: 15, fontWeight: "800", color: LUA_COLORS.coralDark },
  dotsRow: { flexDirection: "row", gap: 6 },
  pulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: LUA_COLORS.border,
  },
  pulseDotOn: {
    backgroundColor: LUA_COLORS.coralDark,
    transform: [{ scale: 1.2 }],
  },
  rhythmHint: { fontSize: 12.5, fontWeight: "600", color: LUA_COLORS.textSecondary, lineHeight: 18 },
  musicControlsRow: { flexDirection: "row", gap: 10 },
  rhythmBtn: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.coralDark,
  },
  rhythmBtnOn: { backgroundColor: LUA_COLORS.primaryDark },
  rhythmBtnTxt: { fontFamily: FONT.bodyBold, fontSize: 14.5, color: "#FFFFFF" },
  restartBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.borderStrong,
  },
  restartBtnTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: LUA_COLORS.textPrimary },
  lyricsCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 16,
  },
  lyricsHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  lyricsHeading: { fontSize: 15, fontWeight: "800", color: LUA_COLORS.coralDark },
  lyricLine: { fontSize: 16, fontWeight: "600", color: LUA_COLORS.textPrimary, lineHeight: 26, marginBottom: 4 },
  lyricLineOn: {
    backgroundColor: LUA_COLORS.coralLight,
    color: LUA_COLORS.coralDark,
    fontWeight: "800",
    borderRadius: 8,
    paddingHorizontal: 8,
    marginHorizontal: -8,
  },
  taskCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 14,
  },
  exerciseKicker: {
    fontFamily: FONT.bodyBold,
    fontSize: 12,
    color: LUA_COLORS.primary,
    marginBottom: 6,
  },
  taskTitle: { fontSize: 16, fontWeight: "800", color: LUA_COLORS.primaryDark, marginBottom: 6 },
  taskDesc: { fontSize: 13, color: LUA_COLORS.textSecondary, lineHeight: 19, marginBottom: 14 },
  taskActionBtn: {
    minHeight: 48,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  taskActionTxt: { fontSize: 15, fontWeight: "800", color: "#FFFFFF" },
  elementsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  elementPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: LUA_RADII.full,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  elementPillRich: {
    borderRadius: LUA_RADII.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 54,
  },
  elementPillTapped: { backgroundColor: LUA_COLORS.mintLight, borderColor: LUA_COLORS.mintDark },
  elementPillTxt: { fontSize: 14.5, fontWeight: "700", color: LUA_COLORS.textPrimary },
  elementPillTxtTapped: { color: LUA_COLORS.mintDark },
  colorSwatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: "#1E293B",
  },
  seqHintTxt: { fontSize: 13, fontWeight: "700", color: LUA_COLORS.textSecondary, marginBottom: 8 },
  seqCueBox: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: LUA_RADII.sm,
    backgroundColor: LUA_COLORS.primaryLight,
    marginBottom: 10,
  },
  seqCueTxt: { fontFamily: FONT.bodyBold, fontSize: 13, color: LUA_COLORS.primaryDark, textAlign: "center" },
  seqGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  seqCard: {
    width: "47%",
    minHeight: 88,
    borderRadius: LUA_RADII.lg,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    borderWidth: 2,
    borderColor: LUA_COLORS.border,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  seqCardDone: {
    backgroundColor: LUA_COLORS.mintLight,
    borderColor: LUA_COLORS.mintDark,
  },
  seqCardTxt: { fontSize: 13.5, fontWeight: "700", color: LUA_COLORS.textPrimary, textAlign: "center" },
  seqBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: LUA_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  seqBadgeTxt: { fontFamily: FONT.bodyBold, color: "#FFFFFF", fontSize: 12 },
  exPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  qSpeakBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: LUA_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsCol: { gap: 8 },
  optionItem: {
    minHeight: 54,
    borderRadius: LUA_RADII.sm,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionItemCorrect: { borderColor: LUA_COLORS.mint, backgroundColor: LUA_COLORS.mintLight },
  optionItemChosen: { borderColor: LUA_COLORS.borderStrong, backgroundColor: LUA_COLORS.surfaceSubtle },
  optionItemTxt: { fontSize: 14, fontWeight: "600", color: LUA_COLORS.textPrimary },
  optionCorrectTxt: { color: LUA_COLORS.mintDark, fontWeight: "700" },
  optionChosenTxt: { color: LUA_COLORS.textSecondary },
  fbBox: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: LUA_RADII.sm,
    borderWidth: 1,
  },
  fbBoxOk: { backgroundColor: LUA_COLORS.mintLight, borderColor: LUA_COLORS.mintDark },
  fbBoxNeutral: { backgroundColor: LUA_COLORS.amberLight, borderColor: LUA_COLORS.amberDark },
  fbTxt: { fontSize: 13.5, fontWeight: "700", lineHeight: 19 },
  fbTxtOk: { color: LUA_COLORS.mintDark },
  fbTxtNeutral: { color: LUA_COLORS.amberDark },
});
