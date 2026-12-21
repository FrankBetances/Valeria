// ============================================================================
// Valeria+ · Aventuras con Lúa · Visualizador de Cuentos Terapéuticos
// Lectura guiada con comprensión, vocabulario y consigna de dibujo libre.
// ============================================================================
import React, { useRef, useState, useCallback, useEffect } from "react";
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
import { speakLuaToChild, speakLuaPraise } from "../luaSpeech";
import { LUA_COLORS, LUA_RADII } from "../Theme/luaTheme";
import { LuaStory, luaStoriesFor } from "../index";
import { getLocale } from "../../valeriaLocale";
import { useVisualA11y } from "../../valeriaCalmMode";
import { luaCompleteActivity, useLuaActivityCleanup } from "../luaActivityReward";
import { areAllQuestionsCorrect } from "../luaGameLogic";
import { FONT } from '../../ui/fonts';
import { ValeriaCaregiverVoiceCard } from '../../ValeriaCaregiverVoiceCard';
import { playHomeOrFallback, stopCaregiverPlayback } from '../../valeriaCaregiverVoice';

interface Props {
  navigation: any;
  route: {
    params: {
      storyId: string;
    };
  };
}

export const LuaStoryViewerScreen: React.FC<Props> = ({ navigation, route }) => {
  // Corta el desfile del premio si el niño sale a mitad (ver luaActivityReward).
  useLuaActivityCleanup();
  const t = useT();
  const a11y = useVisualA11y();
  const insets = useSafeAreaInsets();
  const { storyId } = route.params || {};
  const catalogo = useRef(luaStoriesFor(getLocale())).current;

  const story: LuaStory | undefined =
    catalogo.find((s) => s.id === storyId) || catalogo[0];

  const [paragraphIndex, setParagraphIndex] = useState(0);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [finished, setFinished] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [questionFeedback, setQuestionFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});
  const [activeVocabWord, setActiveVocabWord] = useState<string>(story?.newWords?.[0]?.word ?? '');

  useEffect(() => () => { stopCaregiverPlayback(); }, []);

  useEffect(() => {
    if (story && paragraphIndex >= story.paragraphs.length - 1) {
      setReachedEnd(true);
    }
  }, [story, paragraphIndex]);

  const correctCount = story
    ? story.comprehensionQuestions.filter((q) =>
        q.options.some((opt) => opt.id === selectedAnswers[q.id] && opt.isCorrect),
      ).length
    : 0;
  const totalQuestions = story?.comprehensionQuestions.length ?? 0;
  const allCorrect = story
    ? areAllQuestionsCorrect(story.comprehensionQuestions, selectedAnswers)
    : false;

  const handleFinish = useCallback(async () => {
    if (!story || !allCorrect || finished) return;
    setFinished(true);
    speakLuaPraise();
    await luaCompleteActivity(story.paragraphs.length);
  }, [story, allCorrect, finished]);

  const handleSpeakParagraph = useCallback(() => {
    if (story && story.paragraphs[paragraphIndex]) {
      speakLuaToChild(story.paragraphs[paragraphIndex]);
    }
  }, [story, paragraphIndex]);

  const handleAnswerQuestion = (qId: string, optId: string, isCorrect: boolean, hint: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optId }));
    if (isCorrect) {
      setQuestionFeedback((prev) => ({
        ...prev,
        [qId]: { ok: true, msg: t.luaHub.storyCorrectAnswer },
      }));
      speakLuaPraise();
    } else {
      setQuestionFeedback((prev) => ({
        ...prev,
        [qId]: { ok: false, msg: `${t.luaHub.storyRetryHint} ${hint}` },
      }));
      speakLuaToChild(hint);
    }
  };

  if (!story) {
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

  const currentParagraph = story.paragraphs[paragraphIndex];
  const storyPics = story.newWords.map((w) => w.pic).filter(Boolean);

  return (
    <View style={[s.container, { backgroundColor: a11y.bg }]}>
      {/* Barra superior */}
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={t.hub.luaTitle} icon="story" title={story.title} subtitle={story.suggestedAgeText} />

      <ScrollView
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Tarjeta de lectura guiada */}
        <View style={[s.readingCard, { borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.surface }]}>
          <View style={s.readingCardHeader}>
            <Text style={[s.pageIndicator, { fontSize: Math.round(13 * a11y.fontScale), color: a11y.highContrast ? '#000000' : LUA_COLORS.primary }]}>
              {t.luaHub.storyPages(paragraphIndex + 1, story.paragraphs.length)}
            </Text>
            <Pressable
              onPress={handleSpeakParagraph}
              style={[s.listenBtn, { width: 48, height: 48, borderRadius: 24, borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.accentBg }]}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.storyReadAloud}
              accessibilityHint={t.luaHub.a11yDescribeImage}
            >
              <BlockIcon name="speaker" color={a11y.textPrimary} size={22} />
            </Pressable>
          </View>

          <Text style={[s.paragraphText, { fontSize: Math.round(20 * a11y.fontScale), lineHeight: Math.round(32 * a11y.fontScale), color: a11y.textPrimary }]}>
            {currentParagraph}
          </Text>

          {/* Navegación entre párrafos */}
          <View style={s.pageNavRow}>
            {paragraphIndex > 0 ? (
              <Pressable
                onPress={() => setParagraphIndex((p) => p - 1)}
                style={s.pageNavBtn}
                accessibilityRole="button"
                accessibilityLabel={t.luaHub.evalPrevQuestion}
              >
                <Text style={s.pageNavBtnTxt}>{t.luaHub.evalPrevQuestion}</Text>
              </Pressable>
            ) : <View style={s.pageNavSpacer} />}

            {paragraphIndex < story.paragraphs.length - 1 ? (
              <Pressable
                onPress={() => setParagraphIndex((p) => p + 1)}
                style={[s.pageNavBtn, s.pageNavBtnNext]}
                accessibilityRole="button"
                accessibilityLabel={t.luaHub.evalNextQuestion}
              >
                <Text style={s.pageNavBtnTxtNext}>{t.luaHub.evalNextQuestion}</Text>
              </Pressable>
            ) : <View style={s.pageNavSpacer} />}
          </View>
        </View>

        {/* Vocabulario clave */}
        {story.newWords.length > 0 && (
          <View style={s.sectionWrap}>
            <Text style={s.sectionHeaderTitle}>{t.luaHub.storyVocabTitle}</Text>
            <View style={s.vocabList}>
              {story.newWords.map((card) => {
                const selected = (activeVocabWord || story.newWords[0].word) === card.word;
                return (
                  <Pressable
                    key={card.word}
                    onPress={() => {
                      setActiveVocabWord(card.word);
                      void playHomeOrFallback(card.word, () => speakLuaToChild(card.word));
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={card.word} // i18n-exempt: palabra dinámica del cuento
                    style={[s.vocabCard, selected && s.vocabCardOn]}
                  >
                    {card.pic ? (
                      <View style={s.vocabPic}>
                        <FichaVisual word={card.word} emoji="" pic={card.pic} size={56} />
                      </View>
                    ) : null}
                    <View style={s.vocabHead}>
                      <Text style={s.vocabWord}>{card.word}</Text>
                      <BlockIcon name="speaker" color={LUA_COLORS.primary} size={18} />
                    </View>
                    <Text style={s.vocabDef}>{card.definition}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ marginTop: 10 }}>
              <ValeriaCaregiverVoiceCard word={activeVocabWord || story.newWords[0].word} />
            </View>
          </View>
        )}

        {/* Preguntas de comprensión al final del cuento */}
        {story.comprehensionQuestions.length > 0 && (
          <View style={s.sectionWrap}>
            <Text style={s.sectionHeaderTitle}>{t.luaHub.storyQuestionsTitle}</Text>
            {!reachedEnd ? (
              <View style={s.questionBox}>
                <Text style={s.questionTitle}>{t.luaHub.storyReadAllFirst}</Text>
              </View>
            ) : (
              story.comprehensionQuestions.map((q, idx) => {
                const fb = questionFeedback[q.id];
                return (
                  <View key={q.id} style={s.questionBox}>
                    <View style={s.questionHeadRow}>
                      <Text style={[s.questionTitle, { flex: 1, marginBottom: 0 }]}>
                        {`${idx + 1}. ${q.question}`}
                      </Text>
                      <Pressable
                        onPress={() => speakLuaToChild(q.question)}
                        style={s.qSpeakBtn}
                        accessibilityRole="button"
                        accessibilityLabel={t.luaHub.storyReadAloud}
                      >
                        <BlockIcon name="speaker" color={LUA_COLORS.primary} size={18} />
                      </Pressable>
                    </View>
                    <View style={s.optionsCol}>
                      {q.options.map((opt) => {
                        const isSelected = selectedAnswers[q.id] === opt.id;
                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => handleAnswerQuestion(q.id, opt.id, opt.isCorrect, q.hint)}
                            style={[
                              s.optionItem,
                              isSelected && (opt.isCorrect ? s.optionItemCorrect : s.optionItemChosen),
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel={opt.text} // i18n-exempt: catálogo clínico dinámico
                          >
                            {opt.pic ? (
                              <FichaVisual word={opt.text} emoji="" pic={opt.pic} size={44} />
                            ) : null}
                            <Text
                              style={[
                                s.optionItemTxt,
                                { flex: 1 },
                                isSelected && (opt.isCorrect ? s.optionCorrectTxt : s.optionChosenTxt),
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
              })
            )}
          </View>
        )}

        {/* Consigna de dibujo libre con Lúa */}
        {story.drawingPrompt ? (
          <View style={s.drawingBox}>
            <View style={s.drawingHeader}>
              <CatPixel size={44} />
              <View style={s.drawingHeaderText}>
                <Text style={s.drawingTitle}>{t.luaHub.storyDrawingPrompt}</Text>
                <Text style={s.drawingDesc}>{story.drawingPrompt}</Text>
              </View>
            </View>
            <Pressable
              style={s.drawingActionBtn}
              onPress={() => navigation.navigate("LuaFreeDraw", {
                title: story.title,
                prompt: story.drawingPrompt,
                pics: storyPics,
              })}
              accessibilityRole="button"
              accessibilityLabel={t.luaHub.storyOpenDrawing}
            >
              <Text style={s.drawingActionTxt}>{t.luaHub.storyOpenDrawing}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Cierre de la actividad: bloqueado hasta responder bien todas las preguntas */}
        <View style={s.finishCard}>
          {finished ? (
            <>
              <CatPixel size={64} />
              <Text style={s.finishDoneTxt}>{t.luaHub.activityDone}</Text>
            </>
          ) : (
            <Pressable
              style={[s.finishBtn, !allCorrect && s.finishBtnLocked]}
              onPress={handleFinish}
              disabled={!allCorrect}
              accessibilityRole="button"
              accessibilityState={{ disabled: !allCorrect }}
              accessibilityLabel={allCorrect
                ? t.luaHub.activityFinish
                : t.luaHub.storyFinishLocked(correctCount, totalQuestions)}
            >
              <Text style={s.finishBtnTxt}>
                {allCorrect
                  ? t.luaHub.activityFinish
                  : t.luaHub.storyFinishLocked(correctCount, totalQuestions)}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  vocabPic: { alignItems: "center", marginBottom: 6 },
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
  finishBtnLocked: {
    backgroundColor: LUA_COLORS.borderStrong,
  },
  finishBtnTxt: { fontFamily: FONT.bodyBold,color: LUA_COLORS.textOnPrimary, fontSize: 17, textAlign: "center" },
  finishDoneTxt: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: "800",
    color: LUA_COLORS.mintDark,
    textAlign: "center",
  },
  container: {
    flex: 1,
    backgroundColor: LUA_COLORS.background,
  },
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
  backTxt: {
    fontSize: 15,
    color: LUA_COLORS.textPrimary,
    fontWeight: "700",
  },
  titleWrap: {
    flex: 1,
  },
  storyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: LUA_COLORS.primary,
  },
  storyAge: {
    fontSize: 12,
    color: LUA_COLORS.textSecondary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  readingCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 20,
  },
  readingCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  pageIndicator: {
    fontSize: 13,
    fontWeight: "700",
    color: LUA_COLORS.primary,
  },
  listenBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: LUA_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  paragraphText: {
    fontSize: 20,
    fontWeight: "600",
    color: LUA_COLORS.textPrimary,
    lineHeight: 32,
    marginBottom: 24,
  },
  pageNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pageNavBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pageNavBtnNext: {
    backgroundColor: LUA_COLORS.primary,
  },
  pageNavBtnTxt: {
    fontSize: 14,
    fontWeight: "700",
    color: LUA_COLORS.textSecondary,
  },
  pageNavBtnTxtNext: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  pageNavSpacer: {
    width: 80,
  },
  sectionWrap: {
    marginBottom: 20,
  },
  sectionHeaderTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: LUA_COLORS.textPrimary,
    marginBottom: 10,
  },
  vocabList: {
    gap: 8,
  },
  vocabCard: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.md,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: LUA_COLORS.amber,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
  },
  vocabCardOn: {
    borderColor: LUA_COLORS.primary,
    backgroundColor: '#f0fdf9',
  },
  vocabHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  vocabWord: {
    fontSize: 15,
    fontWeight: "800",
    color: LUA_COLORS.textPrimary,
    marginBottom: 2,
  },
  vocabDef: {
    fontSize: 13,
    color: LUA_COLORS.textSecondary,
    lineHeight: 18,
  },
  questionBox: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.md,
    padding: 16,
    borderWidth: 1,
    borderColor: LUA_COLORS.border,
    marginBottom: 12,
  },
  questionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: LUA_COLORS.textPrimary,
    marginBottom: 12,
    lineHeight: 22,
  },
  optionsCol: {
    gap: 8,
  },
  optionItem: {
    minHeight: 56,
    borderRadius: LUA_RADII.sm,
    backgroundColor: LUA_COLORS.surfaceSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    // Fila: la ficha a la izquierda y el texto al lado. En 0-2 y 2-3 el niño
    // responde por el dibujo; el texto lo lee el adulto en voz alta.
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionItemCorrect: {
    borderColor: LUA_COLORS.mint,
    backgroundColor: LUA_COLORS.mintLight,
  },
  optionItemChosen: {
    borderColor: LUA_COLORS.borderStrong,
    backgroundColor: LUA_COLORS.surfaceSubtle,
  },
  optionItemTxt: {
    fontSize: 14,
    fontWeight: "600",
    color: LUA_COLORS.textPrimary,
  },
  optionCorrectTxt: {
    color: LUA_COLORS.mintDark,
    fontWeight: "700",
  },
  optionChosenTxt: {
    color: LUA_COLORS.textSecondary,
  },
  questionHeadRow: {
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
  fbBox: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: LUA_RADII.sm,
    borderWidth: 1,
  },
  fbBoxOk: {
    backgroundColor: LUA_COLORS.mintLight,
    borderColor: LUA_COLORS.mintDark,
  },
  fbBoxNeutral: {
    backgroundColor: LUA_COLORS.amberLight,
    borderColor: LUA_COLORS.amberDark,
  },
  fbTxt: {
    fontSize: 13.5,
    fontWeight: "700",
    lineHeight: 19,
  },
  fbTxtOk: {
    color: LUA_COLORS.mintDark,
  },
  fbTxtNeutral: {
    color: LUA_COLORS.amberDark,
  },
  drawingBox: {
    backgroundColor: LUA_COLORS.surface,
    borderRadius: LUA_RADII.lg,
    padding: 18,
    borderWidth: 1.5,
    borderColor: LUA_COLORS.primaryMid,
    marginBottom: 20,
  },
  drawingHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  drawingHeaderText: {
    flex: 1,
    marginLeft: 14,
  },
  drawingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: LUA_COLORS.primary,
    marginBottom: 4,
  },
  drawingDesc: {
    fontSize: 13,
    color: LUA_COLORS.textSecondary,
    lineHeight: 18,
  },
  drawingActionBtn: {
    minHeight: 48,
    borderRadius: LUA_RADII.md,
    backgroundColor: LUA_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  drawingActionTxt: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
