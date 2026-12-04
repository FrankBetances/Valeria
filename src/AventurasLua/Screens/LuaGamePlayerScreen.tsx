// ============================================================================
// Valeria+ · Aventuras con Lúa · Juegos
//
// La cuarta sección de las 50 hojas, que faltaba. Cada juego se toca: no es una
// descripción de un juego, es el juego. El memorama voltea de verdad, el
// cazador de sonidos marca los aciertos y la secuencia se ordena.
//
// Al niño se le habla siempre con `speakToChild` sobre texto que está en el
// corpus; las consignas de los diez juegos entran por `luaVoiceLines`.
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
import { luaCompleteActivity, useLuaActivityCleanup } from "../luaActivityReward";
import {
  clearMemoryMismatch,
  initialMemoryState,
  MemoryGameState,
  pairDeck,
  sequenceDeck,
  stepMemoryTap,
} from "../luaGameLogic";
import { FONT } from "../../ui/fonts";

interface Props {
  navigation: any;
  route: { params: { gameId: string } };
}

export const LuaGamePlayerScreen: React.FC<Props> = ({ navigation, route }) => {
  // Corta el desfile del premio si el niño sale a mitad (ver luaActivityReward).
  useLuaActivityCleanup();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { gameId } = route.params || {};
  const catalogo = useRef(luaGamesFor(getLocale())).current;
  const { width } = useWindowDimensions();
  const game: LuaGame | undefined =
    catalogo.find((g) => g.id === gameId) || catalogo[0];

  const [memoryState, setMemoryState] = useState<MemoryGameState>(initialMemoryState);
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [ordered, setOrdered] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [cluesShown, setCluesShown] = useState(0);
  const [feedbackCue, setFeedbackCue] = useState<string | null>(null);

  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    setMemoryState(initialMemoryState());
    setMarked({});
    setOrdered([]);
    setFinished(false);
    finishedRef.current = false;
    setCluesShown(0);
    setFeedbackCue(null);
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, [game?.id]);

  useEffect(() => () => {
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
  }, []);

  const deck = useMemo(() => (game?.kind === "memory" ? pairDeck(game.items) : []), [game]);
  const seqDeck = useMemo(() => (game?.kind === "sequence" ? sequenceDeck(game.items) : []), [game]);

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

  const hasTargets = game.kind !== "memory" && game.kind !== "sequence"
    && game.items.some((x) => typeof x.isTarget === "boolean");

  const tap = (idx: number, item: LuaGameItem) => {
    if (game.kind === "memory") {
      if (memoryState.locked || memoryState.matchedIds[idx] || memoryState.flippedIds.includes(idx)) return;
      say(item.label);
      const next = stepMemoryTap(memoryState, idx, deck);
      setMemoryState(next);
      if (next.justMatched) {
        setFeedbackCue(t.luaHub.gameMatchedPair);
        if (next.completed) void handleFinish();
      } else if (next.mismatchPair) {
        setFeedbackCue(t.luaHub.gameTryAgain);
        if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
        flipTimerRef.current = setTimeout(() => {
          setMemoryState((cur) => clearMemoryMismatch(cur));
          flipTimerRef.current = null;
        }, 850);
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
        const totalTargets = game.items.filter((x) => x.isTarget).length;
        const hitTargets = game.items.filter((x, i) => x.isTarget && nextMarked[i]).length;
        if (hitTargets === totalTargets && totalTargets > 0) void handleFinish();
      } else {
        setFeedbackCue(t.luaHub.gameTryAgain);
      }
      return;
    }

    setMarked((p) => ({ ...p, [idx]: !p[idx] }));
    setFeedbackCue(null);
  };

  const cells = game.kind === "memory"
    ? deck
    : game.kind === "sequence"
      ? seqDeck.map((c) => c.item)
      : game.items;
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
        style={[s.card, { width: cardW, minHeight: cardW }, isMarked && s.cardMarked, seqPos >= 0 && s.cardOrdered]}
        accessibilityRole="button"
        accessibilityLabel={item.label || t.luaHub.gameBlankSlot} // i18n-exempt: catálogo clínico dinámico
      >
        {hidden ? (
          <View style={[s.cardBack, { width: picSize, height: picSize }]}><CatPixel size={picSize} /></View>
        ) : (
          <Animated.View key={`face-${idx}`} entering={game.kind === "memory" ? FlipInEasyY.duration(380).reduceMotion(ReduceMotion.System) : undefined} style={{ alignItems: "center" }}>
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
          <Animated.View key={`seq-${seqPos}`} entering={ZoomIn.springify().damping(9).reduceMotion(ReduceMotion.System)} style={s.seqBadge}><Text style={s.seqBadgeTxt}>{seqPos + 1}</Text></Animated.View>
        )}
      </Pressable>
      </ReactiveTile>
    );
  };

  return (
    <View style={s.container}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={t.hub.luaTitle} icon="game" title={game.title} />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.instructionCard}>
          <CatPixel size={48} />
          <Text style={s.instructionTxt}>{game.instructions}</Text>
          <Pressable
            onPress={() => say(game.instructions)}
            style={s.speakBtn}
            accessibilityRole="button"
            accessibilityLabel={t.luaHub.evalPlayAudio}
          >
            <BlockIcon name="speaker" color={LUA_COLORS.primary} size={22} />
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

        {rowGroups ? (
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
  topBar: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: LUA_COLORS.divider,
    backgroundColor: LUA_COLORS.surface,
  },
  backBtn: {
    minHeight: 44, paddingHorizontal: 12, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    backgroundColor: LUA_COLORS.surfaceSubtle, marginRight: 12,
  },
  backTxt: { fontFamily: FONT.bodyBold,fontSize: 15, color: LUA_COLORS.textPrimary },
  topTitle: { fontFamily: FONT.bodyBold,flex: 1, fontSize: 17, color: LUA_COLORS.textPrimary },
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
  // 116 dp de lado: muy por encima del objetivo táctil mínimo, porque quien
  // juega puede tener dos años.
  card: {
    alignItems: "center", justifyContent: "center",
    paddingVertical: 10, paddingHorizontal: 6,
    borderRadius: LUA_RADII.lg, borderWidth: 2,
    borderColor: LUA_COLORS.border, backgroundColor: LUA_COLORS.surface,
  },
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
  seqBadgeTxt: { fontFamily: FONT.bodyBold,color: "#FFFFFF", fontSize: 12 },
  markBadge: { position: "absolute", top: 6, right: 6 },
  finishCard: { marginTop: 16, alignItems: "center", paddingVertical: 18 },
  finishBtn: {
    minHeight: 56, paddingHorizontal: 28, borderRadius: LUA_RADII.lg,
    alignItems: "center", justifyContent: "center",
    backgroundColor: LUA_COLORS.primary,
  },
  finishBtnTxt: { fontFamily: FONT.bodyBold,color: LUA_COLORS.textOnPrimary, fontSize: 17 },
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
