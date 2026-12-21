// ============================================================================
// Valeria+ · Aventuras con Lúa · Juegos
//
// Cada juego es interactivo:
//   · Memorama: todas las cartas boca abajo, volteo animado (flip), bloqueo
//     temporal al evaluar pareja y refuerzo neutro de Lúa.
//   · Emparejar imagen-palabra (matchWord): oculta el texto en el dibujo hasta
//     completar la unión con su nombre.
//   · Completar palabra: selector táctil pediátrico de letras/grafemas en
//     pantalla con locución de cada letra y validación de palabra completa.
//   · Cazadores de sonidos: objetivos y distractores mezclados aleatoriamente.
//   · Secuencias: barajado garantizando que nunca empiece ya resuelto.
//
// Toda locución pasa por `speakLuaToChild` / `speakLuaPraise`.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Animated, { FlipInEasyY, ReduceMotion, ZoomIn } from "react-native-reanimated";
import { ReactiveTile } from "../../ui/ReactiveTile";
import { ScreenHeader } from "../../ui/ScreenHeader";
import { View, Text, StyleSheet, ScrollView, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useT } from "../../i18n";
import { BlockIcon } from "../../ValeriaBlockIcons";
import { CatPixel } from "../../ValeriaCatPixel";
import { FichaVisual } from "../../ValeriaPictograms";
import { speakLuaToChild, speakLuaPraise } from "../luaSpeech";
import { LUA_COLORS, LUA_RADII } from "../Theme/luaTheme";
import { LuaGame, LuaGameItem, luaGamesFor } from "../index";
import { getLocale } from "../../valeriaLocale";
import { useVisualA11y } from "../../valeriaCalmMode";
import { luaCompleteActivity, useLuaActivityCleanup } from "../luaActivityReward";
import {
  buildLetterChoices,
  clearMemoryMismatch,
  extractMissingLetter,
  initialMemoryState,
  MemoryGameState,
  pairDeck,
  sequenceDeck,
  shuffleDeterministic,
  shuffleSoundHunt,
  stepMemoryTap,
} from "../luaGameLogic";
import { FONT } from "../../ui/fonts";

interface Props {
  navigation: any;
  route: { params: { gameId: string } };
}

const makeSeed = (): number =>
  Math.max(1, Math.floor((Date.now() % 1000000) + Math.random() * 100000));

export const LuaGamePlayerScreen: React.FC<Props> = ({ navigation, route }) => {
  // Corta el desfile del premio si el niño sale a mitad (ver luaActivityReward).
  useLuaActivityCleanup();
  const t = useT();
  const a11y = useVisualA11y();
  const insets = useSafeAreaInsets();
  const { gameId } = route.params || {};
  const catalogo = useRef(luaGamesFor(getLocale())).current;
  const { width } = useWindowDimensions();
  const game: LuaGame | undefined =
    catalogo.find((g) => g.id === gameId) || catalogo[0];

  const [sessionSeed, setSessionSeed] = useState<number>(makeSeed);
  const [memoryState, setMemoryState] = useState<MemoryGameState>(initialMemoryState);
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [ordered, setOrdered] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [cluesShown, setCluesShown] = useState(0);
  const [feedbackCue, setFeedbackCue] = useState<string | null>(null);

  // Estado para image_word en modo matchWord (ej. Las frutas / Frutas de mi isla)
  const [selectedPicIdx, setSelectedPicIdx] = useState<number | null>(null);
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<number, boolean>>({});

  // Estado para word_completion con teclado táctil de letras
  const [wordIdx, setWordIdx] = useState(0);
  const [solvedWords, setSolvedWords] = useState<Record<number, boolean>>({});
  const [filledLetter, setFilledLetter] = useState<string | null>(null);

  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    setSessionSeed(makeSeed());
    setMemoryState(initialMemoryState());
    setMarked({});
    setOrdered([]);
    setFinished(false);
    finishedRef.current = false;
    setCluesShown(0);
    setFeedbackCue(null);
    setSelectedPicIdx(null);
    setSelectedWordIdx(null);
    setMatchedPairs({});
    setWordIdx(0);
    setSolvedWords({});
    setFilledLetter(null);
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (advanceWordTimerRef.current) {
      clearTimeout(advanceWordTimerRef.current);
      advanceWordTimerRef.current = null;
    }
  }, [game?.id]);

  useEffect(() => () => {
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    if (advanceWordTimerRef.current) clearTimeout(advanceWordTimerRef.current);
  }, []);

  const deck = useMemo(
    () => (game?.kind === "memory" ? pairDeck(game.items, sessionSeed) : []),
    [game, sessionSeed],
  );
  const seqDeck = useMemo(
    () => (game?.kind === "sequence" ? sequenceDeck(game.items, sessionSeed) : []),
    [game, sessionSeed],
  );
  const soundHuntItems = useMemo(
    () => (game?.kind === "sound_hunt" ? shuffleSoundHunt(game.items, sessionSeed) : []),
    [game, sessionSeed],
  );
  const matchWordsOrder = useMemo(() => {
    if (!game?.matchWord) return [] as Array<{ item: LuaGameItem; origIdx: number }>;
    const indexed = game.items.map((item, origIdx) => ({ item, origIdx }));
    const shuffled = shuffleDeterministic(indexed, sessionSeed + 7);
    if (shuffled.length > 1 && shuffled.every((x, i) => x.origIdx === i)) {
      return [...shuffled.slice(1), shuffled[0]];
    }
    return shuffled;
  }, [game, sessionSeed]);

  const GAP = 8;
  const PAD = 16;
  const cols = game?.kind === "memory" ? 4 : 3;
  const cardW = Math.floor((width - PAD * 2 - GAP * (cols - 1)) / cols);
  const picSize = Math.max(34, Math.min(58, cardW - 26));
  const labelSize = cols >= 4 ? 12 : 14;

  const handleFinish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
    speakLuaPraise();
    await luaCompleteActivity(game?.items.length ?? 1);
  }, [game]);

  const say = (text: string) => { if (text) speakLuaToChild(text); };

  if (!game) return <View style={s.container} />;

  const cells = game.kind === "memory"
    ? deck
    : game.kind === "sequence"
      ? seqDeck.map((c) => c.item)
      : game.kind === "sound_hunt"
        ? soundHuntItems
        : game.items;

  const hasTargets = game.kind !== "memory" && game.kind !== "sequence"
    && cells.some((x) => typeof x.isTarget === "boolean");

  const tap = (idx: number, item: LuaGameItem) => {
    if (game.kind === "memory") {
      if (memoryState.locked || memoryState.matchedIds[idx] || memoryState.flippedIds.includes(idx)) return;
      say(item.label);
      const next = stepMemoryTap(memoryState, idx, deck);
      setMemoryState(next);
      if (next.justMatched) {
        setFeedbackCue(t.luaHub.gameMatchedPair);
        if (next.completed) {
          void handleFinish();
        } else {
          speakLuaPraise();
        }
      } else if (next.mismatchPair) {
        setFeedbackCue(t.luaHub.gameTryAgain);
        if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
        flipTimerRef.current = setTimeout(() => {
          setMemoryState((cur) => clearMemoryMismatch(cur));
          flipTimerRef.current = null;
        }, 900);
      } else {
        setFeedbackCue(null);
      }
      return;
    }

    if (game.kind === "sequence") {
      say(item.label);
      const expected = seqDeck[idx]?.expectedPos ?? idx;
      if (ordered.includes(idx)) return;
      if (expected === ordered.length) {
        const nextOrd = [...ordered, idx];
        setOrdered(nextOrd);
        setFeedbackCue(t.luaHub.gameSeqGood);
        if (nextOrd.length === seqDeck.length) void handleFinish();
      } else {
        setFeedbackCue(t.luaHub.gameTryAgain);
      }
      return;
    }

    say(item.label);
    if (hasTargets) {
      if (item.isTarget) {
        const nextMarked = { ...marked, [idx]: true };
        setMarked(nextMarked);
        setFeedbackCue(t.luaHub.evalTargetReinforcement);
        const totalTargets = cells.filter((x) => x.isTarget).length;
        const hitTargets = cells.filter((x, i) => x.isTarget && nextMarked[i]).length;
        if (hitTargets === totalTargets && totalTargets > 0) void handleFinish();
      } else {
        setFeedbackCue(t.luaHub.gameTryAgain);
      }
      return;
    }

    setMarked((p) => ({ ...p, [idx]: !p[idx] }));
    setFeedbackCue(null);
  };

  // --- Match image-word (Frutas) -------------------------------------------
  const evaluateMatchPair = (picIdx: number, wordOrigIdx: number) => {
    if (picIdx === wordOrigIdx) {
      const next = { ...matchedPairs, [picIdx]: true };
      setMatchedPairs(next);
      setSelectedPicIdx(null);
      setSelectedWordIdx(null);
      setFeedbackCue(t.luaHub.gameMatchedPair);
      say(game.items[picIdx].label);
      if (Object.keys(next).length >= game.items.length) {
        void handleFinish();
      }
    } else {
      setSelectedPicIdx(null);
      setSelectedWordIdx(null);
      setFeedbackCue(t.luaHub.gameTryAgain);
    }
  };

  const handlePickPic = (origIdx: number) => {
    if (matchedPairs[origIdx]) return;
    setSelectedPicIdx(origIdx);
    setFeedbackCue(null);
    if (selectedWordIdx !== null) {
      evaluateMatchPair(origIdx, selectedWordIdx);
    }
  };

  const handlePickWord = (origIdx: number, label: string) => {
    if (matchedPairs[origIdx]) return;
    say(label);
    setSelectedWordIdx(origIdx);
    setFeedbackCue(null);
    if (selectedPicIdx !== null) {
      evaluateMatchPair(selectedPicIdx, origIdx);
    }
  };

  // --- Word completion (Completa la palabra) -------------------------------
  const activeWordItem = game.kind === "word_completion" ? game.items[wordIdx] : undefined;
  const activeWordSpec = activeWordItem
    ? extractMissingLetter(activeWordItem.label, activeWordItem.template)
    : null;
  const letterChoices = activeWordSpec
    ? buildLetterChoices(activeWordSpec.targetLetter, sessionSeed + wordIdx * 31)
    : [];

  const handlePickLetter = (letter: string) => {
    if (!activeWordItem || !activeWordSpec) return;
    say(letter);
    if (solvedWords[wordIdx]) return;
    if (letter === activeWordSpec.targetLetter) {
      setFilledLetter(letter);
      const nextSolved = { ...solvedWords, [wordIdx]: true };
      setSolvedWords(nextSolved);
      setFeedbackCue(t.luaHub.gameWordComplete);
      if (advanceWordTimerRef.current) clearTimeout(advanceWordTimerRef.current);
      const allDone = Object.keys(nextSolved).length >= game.items.length;
      if (allDone) {
        say(activeWordItem.label);
        void handleFinish();
      } else {
        say(activeWordItem.label);
        advanceWordTimerRef.current = setTimeout(() => {
          const nextIdx = game.items.findIndex((_, i) => !nextSolved[i]);
          if (nextIdx >= 0) {
            setWordIdx(nextIdx);
            setFilledLetter(null);
          }
          advanceWordTimerRef.current = null;
        }, 1100);
      }
    } else {
      setFeedbackCue(t.luaHub.gameTryLetter);
    }
  };

  const rowGroups = game.groups && (game.kind === "odd_one_out" || game.kind === "sorting")
    ? game.groups
    : null;

  const renderCell = (item: LuaGameItem, idx: number) => {
    const isMatched = game.kind === "memory" && !!memoryState.matchedIds[idx];
    const isOpen = game.kind === "memory" && (isMatched || memoryState.flippedIds.includes(idx));
    const hidden = game.kind === "memory" && !isOpen;
    const isMarked = game.kind === "memory" ? isMatched : !!marked[idx];
    const seqPos = game.kind === "sequence" ? ordered.indexOf(idx) : -1;
    return (
      <ReactiveTile key={`${item.label}-${idx}`} index={idx} ok={isMarked} bad={false}>
      <Pressable
        onPress={() => tap(idx, item)}
        disabled={game.kind === "memory" && memoryState.locked}
        style={[s.card, { width: cardW, minHeight: cardW }, isMarked && s.cardMarked, seqPos >= 0 && s.cardOrdered]}
        accessibilityRole="button"
        accessibilityLabel={hidden ? t.luaHub.gameBlankSlot : (item.label || t.luaHub.gameBlankSlot)} // i18n-exempt: catálogo clínico dinámico
      >
        {hidden ? (
          <View style={[s.cardBack, { width: picSize, height: picSize }]}><CatPixel size={picSize} /></View>
        ) : (
          <Animated.View
            key={`face-${idx}`}
            entering={game.kind === "memory" ? FlipInEasyY.duration(380).reduceMotion(ReduceMotion.System) : undefined}
            style={{ alignItems: "center" }}
          >
            {item.pic ? (
              <FichaVisual word={item.label} emoji="" pic={item.pic} size={picSize} />
            ) : (
              <View style={[s.blankSlot, { width: picSize, height: picSize }]} />
            )}
            <Text style={[s.cardLabel, { fontSize: labelSize }]} numberOfLines={2}>
              {item.template ?? item.label}
            </Text>
          </Animated.View>
        )}
        {seqPos >= 0 && (
          <Animated.View
            key={`seq-${seqPos}`}
            entering={ZoomIn.springify().damping(9).reduceMotion(ReduceMotion.System)}
            style={s.seqBadge}
          >
            <Text style={s.seqBadgeTxt}>{seqPos + 1}</Text>
          </Animated.View>
        )}
      </Pressable>
      </ReactiveTile>
    );
  };

  return (
    <View style={[s.container, { backgroundColor: a11y.bg }]}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={t.hub.luaTitle} icon="game" title={game.title} />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[s.instructionCard, { borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.accentBg }]}>
          <CatPixel size={48} />
          <Text style={[s.instructionTxt, { fontSize: Math.round(15 * a11y.fontScale), lineHeight: Math.round(21 * a11y.fontScale), color: a11y.textPrimary }]}>{game.instructions}</Text>
          <Pressable
            onPress={() => say(game.instructions)}
            style={[s.speakBtn, { width: 48, height: 48, borderRadius: 24, borderWidth: a11y.borderWidth, borderColor: a11y.border }]}
            accessibilityRole="button"
            accessibilityLabel={t.luaHub.evalPlayAudio}
            accessibilityHint={t.luaHub.a11yDescribeImage}
          >
            <BlockIcon name="speaker" color={a11y.textPrimary} size={22} />
          </Pressable>
        </View>

        {feedbackCue ? (
          <View style={s.cueBanner}>
            <Text style={s.cueBannerTxt}>{feedbackCue}</Text>
          </View>
        ) : null}

        {/* Pistas progresivas */}
        {game.kind === "clue_reveal" && (
          <View style={s.clueBlock}>
            {(game.clues ?? []).map((clue, i) => (
              <Pressable
                key={i}
                onPress={() => { setCluesShown((n) => Math.max(n, i + 1)); say(clue); }}
                style={[s.clue, i < cluesShown && s.clueOpen]}
                accessibilityRole="button"
                accessibilityLabel={t.luaHub.gameClue(i + 1)}
              >
                <Text style={s.clueTxt}>
                  {i < cluesShown ? clue : t.luaHub.gameClue(i + 1)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Modo especial: image_word con matchWord (oculta nombre hasta acertar) */}
        {game.matchWord ? (
          <View style={s.matchWrap}>
            <View style={s.matchProgressRow}>
              <Text style={s.matchStepTxt}>{t.luaHub.gameMatchPickPic}</Text>
              <Text style={s.matchProgressTxt}>
                {t.luaHub.gameMatchProgress(Object.keys(matchedPairs).length, game.items.length)}
              </Text>
            </View>
            <View style={s.grid}>
              {game.items.map((item, idx) => {
                const isMatched = !!matchedPairs[idx];
                const isSel = selectedPicIdx === idx;
                return (
                  <Pressable
                    key={`pic-${idx}`}
                    onPress={() => handlePickPic(idx)}
                    style={[
                      s.card,
                      { width: cardW, minHeight: cardW },
                      isSel && s.cardSelected,
                      isMatched && s.cardMarked,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={isMatched ? item.label : t.luaHub.gameMatchPickPic} // i18n-exempt: catálogo clínico dinámico
                  >
                    {item.pic ? (
                      <FichaVisual word="" emoji="" pic={item.pic} size={picSize + 6} />
                    ) : (
                      <View style={[s.blankSlot, { width: picSize, height: picSize }]} />
                    )}
                    {isMatched ? (
                      <Text style={[s.cardLabel, { fontSize: labelSize, color: LUA_COLORS.mintDark }]}>
                        {item.label}
                      </Text>
                    ) : (
                      <Text style={[s.cardLabel, { fontSize: 18, color: LUA_COLORS.textMuted }]}>?</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <Text style={[s.matchStepTxt, { marginTop: 16, marginBottom: 8 }]}>
              {t.luaHub.gameMatchPickWord}
            </Text>
            <View style={s.wordPillGrid}>
              {matchWordsOrder.map(({ item, origIdx }) => {
                const isMatched = !!matchedPairs[origIdx];
                const isSel = selectedWordIdx === origIdx;
                return (
                  <Pressable
                    key={`word-${origIdx}`}
                    onPress={() => handlePickWord(origIdx, item.label)}
                    disabled={isMatched}
                    style={[
                      s.wordOptionPill,
                      isSel && s.wordOptionPillSel,
                      isMatched && s.wordOptionPillDone,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={item.label} // i18n-exempt: catálogo clínico dinámico
                  >
                    <Text
                      style={[
                        s.wordOptionTxt,
                        isSel && s.wordOptionTxtSel,
                        isMatched && s.wordOptionTxtDone,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : game.kind === "word_completion" && activeWordItem && activeWordSpec ? (
          /* Modo especial: completar la palabra con teclado táctil de letras */
          <View style={s.wordGameCard}>
            <View style={s.wordTabsRow}>
              {game.items.map((it, i) => {
                const done = !!solvedWords[i];
                const active = i === wordIdx;
                return (
                  <Pressable
                    key={`wt-${i}`}
                    onPress={() => {
                      setWordIdx(i);
                      setFilledLetter(done ? extractMissingLetter(it.label, it.template).targetLetter : null);
                      setFeedbackCue(null);
                    }}
                    style={[
                      s.wordTabPill,
                      active && s.wordTabPillActive,
                      done && s.wordTabPillDone,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={String(i + 1)}
                  >
                    <Text style={[s.wordTabTxt, (active || done) && s.wordTabTxtActive]}>
                      {done ? `${i + 1} ✓` : String(i + 1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={s.wordCenter}>
              {activeWordItem.pic ? (
                <FichaVisual word={activeWordItem.label} emoji="" pic={activeWordItem.pic} size={96} />
              ) : null}
              <Pressable
                onPress={() => say(activeWordItem.label)}
                style={s.wordAudioBtn}
                accessibilityRole="button"
                accessibilityLabel={t.luaHub.evalPlayAudio}
              >
                <BlockIcon name="speaker" color={LUA_COLORS.primary} size={22} />
                <Text style={s.wordAudioBtnTxt}>{t.luaHub.evalPlayAudio}</Text>
              </Pressable>
            </View>

            <View style={s.letterSlotsRow}>
              {activeWordSpec.chars.map((ch, i) => {
                const isBlank = i === activeWordSpec.blankIndex;
                const isSolvedHere = !!solvedWords[wordIdx];
                const shown = isBlank
                  ? (isSolvedHere ? activeWordSpec.targetLetter : (filledLetter ?? "_"))
                  : ch;
                return (
                  <View
                    key={`slot-${i}`}
                    style={[
                      s.letterSlot,
                      isBlank && s.letterSlotBlank,
                      isBlank && isSolvedHere && s.letterSlotSolved,
                    ]}
                  >
                    <Text
                      style={[
                        s.letterSlotTxt,
                        isBlank && !isSolvedHere && s.letterSlotBlankTxt,
                        isBlank && isSolvedHere && s.letterSlotSolvedTxt,
                      ]}
                    >
                      {shown}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text style={s.letterPromptTxt}>{t.luaHub.gameWordPrompt}</Text>
            <View style={s.letterKeyboard}>
              {letterChoices.map((letter) => {
                const isChosenSolved = !!solvedWords[wordIdx] && letter === activeWordSpec.targetLetter;
                return (
                  <Pressable
                    key={letter}
                    onPress={() => handlePickLetter(letter)}
                    style={[s.letterKey, isChosenSolved && s.letterKeyCorrect]}
                    accessibilityRole="button"
                    accessibilityLabel={letter}
                  >
                    <Text style={[s.letterKeyTxt, isChosenSolved && s.letterKeyCorrectTxt]}>
                      {letter}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : rowGroups ? (
          rowGroups.map((grp) => (
            <View key={grp} style={s.groupBlock}>
              <Text style={s.groupHeading}>{grp}</Text>
              <View style={s.grid}>
                {cells.map((it, i) => (it.group === grp ? renderCell(it, i) : null))}
              </View>
            </View>
          ))
        ) : (
          <View style={s.grid}>{cells.map(renderCell)}</View>
        )}

        <View style={s.finishCard}>
          {finished ? (
            <>
              <CatPixel size={64} />
              <Text style={s.finishDoneTxt}>{t.luaHub.activityDone}</Text>
            </>
          ) : (
            <Pressable
              style={s.finishBtn}
              onPress={handleFinish}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.activityFinish}
            >
              <Text style={s.finishBtnTxt}>{t.luaHub.activityFinish}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: LUA_COLORS.background },
  scroll: { padding: 16 },
  instructionCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: LUA_RADII.lg,
    backgroundColor: LUA_COLORS.primaryLight, marginBottom: 16,
  },
  instructionTxt: { flex: 1, fontSize: 15, lineHeight: 21, color: LUA_COLORS.textPrimary },
  speakBtn: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    backgroundColor: LUA_COLORS.surface,
  },
  groupBlock: { marginBottom: 18 },
  clueBlock: { marginBottom: 16, gap: 8 },
  clue: {
    minHeight: 52, justifyContent: "center",
    paddingHorizontal: 14, borderRadius: LUA_RADII.lg,
    borderWidth: 1, borderStyle: "dashed", borderColor: LUA_COLORS.borderStrong,
    backgroundColor: LUA_COLORS.surfaceSubtle,
  },
  clueOpen: {
    borderStyle: "solid", borderColor: LUA_COLORS.amberDark,
    backgroundColor: LUA_COLORS.amberLight,
  },
  clueTxt: { fontSize: 15, lineHeight: 21, color: LUA_COLORS.textPrimary },
  groupHeading: {
    fontSize: 14, fontWeight: "800", marginBottom: 8,
    color: LUA_COLORS.textSecondary,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: {
    alignItems: "center", justifyContent: "center",
    paddingVertical: 10, paddingHorizontal: 6,
    borderRadius: LUA_RADII.lg, borderWidth: 2,
    borderColor: LUA_COLORS.border, backgroundColor: LUA_COLORS.surface,
  },
  cardSelected: { borderColor: LUA_COLORS.primary, backgroundColor: LUA_COLORS.primaryLight },
  cardMarked: { borderColor: LUA_COLORS.mintDark, backgroundColor: LUA_COLORS.mintLight },
  cardOrdered: { borderColor: LUA_COLORS.primary, backgroundColor: LUA_COLORS.primaryLight },
  cardBack: { alignItems: "center", justifyContent: "center" },
  cardLabel: {
    marginTop: 6, fontSize: 14, fontWeight: "700",
    color: LUA_COLORS.textPrimary, textAlign: "center", letterSpacing: 0.5,
  },
  blankSlot: {
    borderRadius: 10,
    borderWidth: 1, borderStyle: "dashed", borderColor: LUA_COLORS.borderStrong,
  },
  seqBadge: {
    position: "absolute", top: 6, left: 6,
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
    backgroundColor: LUA_COLORS.primary,
  },
  seqBadgeTxt: { fontFamily: FONT.bodyBold, color: "#FFFFFF", fontSize: 12 },
  matchWrap: { marginBottom: 12 },
  matchProgressRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 8,
  },
  matchStepTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: LUA_COLORS.textSecondary },
  matchProgressTxt: {
    fontFamily: FONT.bodyBold, fontSize: 12.5, color: LUA_COLORS.primary,
    backgroundColor: LUA_COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: LUA_RADII.full,
  },
  wordPillGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  wordOptionPill: {
    minHeight: 52, paddingHorizontal: 18, borderRadius: LUA_RADII.full,
    backgroundColor: LUA_COLORS.surface, borderWidth: 2, borderColor: LUA_COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  wordOptionPillSel: { borderColor: LUA_COLORS.primary, backgroundColor: LUA_COLORS.primaryLight },
  wordOptionPillDone: { borderColor: LUA_COLORS.mintDark, backgroundColor: LUA_COLORS.mintLight },
  wordOptionTxt: { fontFamily: FONT.bodyBold, fontSize: 16, color: LUA_COLORS.textPrimary },
  wordOptionTxtSel: { color: LUA_COLORS.primaryDark },
  wordOptionTxtDone: { color: LUA_COLORS.mintDark },
  wordGameCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.border,
    padding: 18,
    marginBottom: 12,
    alignItems: "center",
  },
  wordTabsRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  wordTabPill: {
    minWidth: 44, height: 36, paddingHorizontal: 10, borderRadius: LUA_RADII.full,
    backgroundColor: LUA_COLORS.surfaceSubtle, borderWidth: 1.5, borderColor: LUA_COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  wordTabPillActive: { borderColor: LUA_COLORS.primary, backgroundColor: LUA_COLORS.primary },
  wordTabPillDone: { borderColor: LUA_COLORS.mintDark, backgroundColor: LUA_COLORS.mintDark },
  wordTabTxt: { fontFamily: FONT.bodyBold, fontSize: 13, color: LUA_COLORS.textSecondary },
  wordTabTxtActive: { color: "#FFFFFF" },
  wordCenter: { alignItems: "center", gap: 10, marginBottom: 18 },
  wordAudioBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: LUA_RADII.full,
    backgroundColor: LUA_COLORS.primaryLight,
  },
  wordAudioBtnTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: LUA_COLORS.primaryDark },
  letterSlotsRow: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8,
    marginBottom: 18,
  },
  letterSlot: {
    minWidth: 42, height: 54, borderRadius: LUA_RADII.sm,
    backgroundColor: LUA_COLORS.surfaceSubtle, borderWidth: 2, borderColor: LUA_COLORS.border,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 6,
  },
  letterSlotBlank: {
    borderColor: LUA_COLORS.primary, borderStyle: "dashed",
    backgroundColor: LUA_COLORS.primaryLight,
  },
  letterSlotSolved: {
    borderStyle: "solid", borderColor: LUA_COLORS.mintDark,
    backgroundColor: LUA_COLORS.mintLight,
  },
  letterSlotTxt: { fontFamily: FONT.bodyBold, fontSize: 26, color: LUA_COLORS.textPrimary },
  letterSlotBlankTxt: { color: LUA_COLORS.primary },
  letterSlotSolvedTxt: { color: LUA_COLORS.mintDark },
  letterPromptTxt: {
    fontFamily: FONT.bodyBold, fontSize: 14, color: LUA_COLORS.textSecondary,
    marginBottom: 12, textAlign: "center",
  },
  letterKeyboard: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10,
    width: "100%",
  },
  letterKey: {
    minWidth: 64, height: 60, borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surfaceSubtle, borderWidth: 2, borderColor: LUA_COLORS.primaryMid,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 14,
  },
  letterKeyCorrect: {
    borderColor: LUA_COLORS.mintDark, backgroundColor: LUA_COLORS.mintLight,
  },
  letterKeyTxt: { fontFamily: FONT.bodyBold, fontSize: 24, color: LUA_COLORS.primaryDark },
  letterKeyCorrectTxt: { color: LUA_COLORS.mintDark },
  finishCard: { marginTop: 16, alignItems: "center", paddingVertical: 18 },
  finishBtn: {
    minHeight: 56, paddingHorizontal: 28, borderRadius: LUA_RADII.lg,
    alignItems: "center", justifyContent: "center",
    backgroundColor: LUA_COLORS.primary,
  },
  finishBtnTxt: { fontFamily: FONT.bodyBold, color: LUA_COLORS.textOnPrimary, fontSize: 17 },
  finishDoneTxt: {
    marginTop: 8, fontSize: 17, fontWeight: "800",
    color: LUA_COLORS.mintDark, textAlign: "center",
  },
  cueBanner: {
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: LUA_RADII.lg,
    backgroundColor: LUA_COLORS.mintLight,
    borderWidth: 1,
    borderColor: LUA_COLORS.mintDark,
    alignItems: "center",
  },
  cueBannerTxt: {
    fontFamily: FONT.bodyBold,
    fontSize: 13.5,
    color: LUA_COLORS.mintDark,
    textAlign: "center",
  },
});

export default LuaGamePlayerScreen;
