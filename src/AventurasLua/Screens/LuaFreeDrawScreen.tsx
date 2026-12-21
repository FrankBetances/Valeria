// ============================================================================
// Valeria+ · Aventuras con Lúa · Lienzo de Dibujo Libre
//
// Se abre desde Cuentos y Canciones al pulsar «Abrir lienzo de dibujo»,
// reemplazando la redirección errónea a grafomotricidad («Pizarra Mágica»).
// 100% offline y efímero: ningún dibujo se sube ni se guarda en disco.
// ============================================================================
import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader } from "../../ui/ScreenHeader";
import { useT } from "../../i18n";
import { BlockIcon } from "../../ValeriaBlockIcons";
import { CatPixel } from "../../ValeriaCatPixel";
import { FichaVisual } from "../../ValeriaPictograms";
import type { PictoKey } from "../../ValeriaPixelArt";
import { ValeriaWritingCanvas, ValeriaWritingCanvasRef } from "../../ValeriaWritingCanvas";
import { speakLuaToChild, speakLuaPraise } from "../luaSpeech";
import { LUA_COLORS, LUA_RADII } from "../Theme/luaTheme";
import { useVisualA11y } from "../../valeriaCalmMode";
import { FONT } from "../../ui/fonts";

const PALETTE = [
  "#00C4BE",
  "#181A20",
  "#E53935",
  "#FB8C00",
  "#FDD835",
  "#43A047",
  "#1E88E5",
  "#8E24AA",
] as const;

const BRUSHES = [
  { id: "thin", width: 4 },
  { id: "med", width: 9 },
  { id: "thick", width: 16 },
] as const;

interface Props {
  navigation: any;
  route: {
    params?: {
      title?: string;
      prompt?: string;
      pics?: PictoKey[];
    };
  };
}

export const LuaFreeDrawScreen: React.FC<Props> = ({ navigation, route }) => {
  const t = useT();
  const a11y = useVisualA11y();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const canvasRef = useRef<ValeriaWritingCanvasRef>(null);

  const title = route.params?.title || t.luaHub.freeDrawTitle;
  const prompt = route.params?.prompt || t.luaHub.storyDrawingPrompt;
  const pics = (route.params?.pics ?? []).filter(Boolean) as PictoKey[];

  const [color, setColor] = useState<string>(PALETTE[0]);
  const [brushWidth, setBrushWidth] = useState<number>(BRUSHES[1].width);
  const [strokeCount, setStrokeCount] = useState<number>(0);
  const [done, setDone] = useState<boolean>(false);

  const canvasW = Math.max(260, width - 32);
  const canvasH = 340;

  const brushLabel = (id: "thin" | "med" | "thick"): string =>
    id === "thin"
      ? t.luaHub.freeDrawBrushThin
      : id === "med"
        ? t.luaHub.freeDrawBrushMed
        : t.luaHub.freeDrawBrushThick;

  const handleDone = () => {
    setDone(true);
    speakLuaPraise();
  };

  return (
    <View style={[s.container, { backgroundColor: a11y.bg }]}>
      <ScreenHeader
        onBack={() => navigation.goBack()}
        backLabel={t.common.back}
        kicker={t.luaHub.freeDrawTitle}
        icon="story"
        title={title}
      />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={true}
      >
        <View style={[s.promptCard, { borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.accentBg }]}>
          <CatPixel size={44} />
          <Text style={[s.promptTxt, { fontSize: Math.round(14 * a11y.fontScale), color: a11y.textPrimary }]}>{prompt}</Text>
          <Pressable
            onPress={() => speakLuaToChild(prompt)}
            style={s.speakBtn}
            accessibilityRole="button"
            accessibilityLabel={t.luaHub.evalPlayAudio}
            accessibilityHint={t.luaHub.a11yDescribeImage}
          >
            <BlockIcon name="speaker" color={LUA_COLORS.primary} size={20} />
          </Pressable>
        </View>

        {pics.length > 0 && (
          <View style={s.picsRow}>
            {pics.map((pic, i) => (
              <View key={`${pic}-${i}`} style={s.picChip}>
                <FichaVisual word="" emoji="" pic={pic} size={46} />
              </View>
            ))}
          </View>
        )}

        <View style={s.canvasWrap}>
          <ValeriaWritingCanvas
            ref={canvasRef}
            guide={undefined}
            showMontessoriLines={false}
            strokeColor={color}
            strokeWidth={brushWidth}
            width={canvasW}
            height={canvasH}
            onStrokeChange={(n) => {
              setStrokeCount(n);
              if (n > 0 && done) setDone(false);
            }}
          />
        </View>

        <View style={s.toolsCard}>
          <Text style={s.toolLabel}>{t.luaHub.freeDrawColor}</Text>
          <View style={s.colorRow}>
            {PALETTE.map((hex) => {
              const active = color === hex;
              return (
                <Pressable
                  key={hex}
                  onPress={() => setColor(hex)}
                  style={[
                    s.swatch,
                    { backgroundColor: hex },
                    active && s.swatchActive,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={hex}
                />
              );
            })}
          </View>

          <Text style={[s.toolLabel, { marginTop: 12 }]}>{t.luaHub.freeDrawBrush}</Text>
          <View style={s.brushRow}>
            {BRUSHES.map((b) => {
              const active = brushWidth === b.width;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setBrushWidth(b.width)}
                  style={[s.brushBtn, active && s.brushBtnActive]}
                  accessibilityRole="button"
                  accessibilityLabel={brushLabel(b.id)}
                >
                  <View
                    style={{
                      width: b.width,
                      height: b.width,
                      borderRadius: b.width / 2,
                      backgroundColor: active ? "#FFFFFF" : LUA_COLORS.textPrimary,
                    }}
                  />
                  <Text style={[s.brushTxt, active && s.brushTxtActive]}>
                    {brushLabel(b.id)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={s.actionRow}>
            <Pressable
              onPress={() => canvasRef.current?.undo()}
              style={s.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.freeDrawUndo}
            >
              <Text style={s.secondaryBtnTxt}>{t.luaHub.freeDrawUndo}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                canvasRef.current?.clear();
                setDone(false);
              }}
              style={s.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.freeDrawClear}
            >
              <Text style={s.secondaryBtnTxt}>{t.luaHub.freeDrawClear}</Text>
            </Pressable>
          </View>
        </View>

        <View style={s.doneArea}>
          {done ? (
            <View style={s.doneBanner}>
              <CatPixel size={56} />
              <Text style={s.doneTxt}>{t.luaHub.freeDrawDoneMsg}</Text>
            </View>
          ) : (
            <Pressable
              onPress={handleDone}
              style={[s.doneBtn, strokeCount === 0 && s.doneBtnSoft]}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.freeDrawDone}
            >
              <Text style={s.doneBtnTxt}>{t.luaHub.freeDrawDone}</Text>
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
  promptCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: LUA_RADII.lg,
    backgroundColor: LUA_COLORS.primaryLight,
    marginBottom: 12,
  },
  promptTxt: {
    flex: 1,
    fontFamily: FONT.bodyBold,
    fontSize: 14,
    lineHeight: 20,
    color: LUA_COLORS.textPrimary,
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUA_COLORS.surface,
  },
  picsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginBottom: 12,
  },
  picChip: {
    padding: 6,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surface,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.border,
  },
  canvasWrap: {
    alignItems: "center",
    borderRadius: LUA_RADII.lg,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: LUA_COLORS.primaryMid,
    backgroundColor: "#FFFFFF",
    marginBottom: 14,
  },
  toolsCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 14,
  },
  toolLabel: {
    fontFamily: FONT.bodyBold,
    fontSize: 13,
    color: LUA_COLORS.textSecondary,
    marginBottom: 8,
  },
  colorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#CBD5E1",
  },
  swatchActive: {
    borderWidth: 4,
    borderColor: LUA_COLORS.primaryDark,
    transform: [{ scale: 1.08 }],
  },
  brushRow: {
    flexDirection: "row",
    gap: 10,
  },
  brushBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.border,
  },
  brushBtnActive: {
    backgroundColor: LUA_COLORS.primary,
    borderColor: LUA_COLORS.primaryDark,
  },
  brushTxt: { fontFamily: FONT.bodyBold, fontSize: 13, color: LUA_COLORS.textPrimary },
  brushTxtActive: { color: "#FFFFFF" },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: LUA_COLORS.textPrimary },
  doneArea: { alignItems: "center", paddingVertical: 8 },
  doneBtn: {
    minHeight: 56,
    paddingHorizontal: 32,
    borderRadius: LUA_RADII.lg,
    backgroundColor: LUA_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  doneBtnSoft: { opacity: 0.9 },
  doneBtnTxt: { fontFamily: FONT.bodyBold, fontSize: 17, color: "#FFFFFF" },
  doneBanner: {
    alignItems: "center",
    backgroundColor: LUA_COLORS.mintLight,
    borderRadius: LUA_RADII.lg,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.mintDark,
    padding: 16,
    width: "100%",
  },
  doneTxt: {
    marginTop: 8,
    fontFamily: FONT.bodyBold,
    fontSize: 15,
    color: LUA_COLORS.mintDark,
    textAlign: "center",
  },
});

export default LuaFreeDrawScreen;
