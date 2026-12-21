// ============================================================================
// Valeria+ · Renderizador modular de etapas del Reproductor de Terapia (P9 / B9)
// Agrupa las etapas por familia (Audición, Lenguaje, TEA, Dislexia) conservando
// exactamente cada flujo clínico, ReactiveTile, Voz de casa y accesibilidad.
// ============================================================================
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { V } from '../valeriaTheme';
import { useVisualA11y } from '../valeriaCalmMode';
import { BlockIcon } from '../ValeriaBlockIcons';
import { ReactiveTile } from '../ui/ReactiveTile';
import { FichaVisual } from '../ValeriaPictograms';
import { MicPracticeCard, SpeakButton } from '../ValeriaVoiceUI';
import { playHomeOrFallback } from '../valeriaCaregiverVoice';
import {
  almostPhrase, praisePhrase, speakToChild, speakToChildSeq, speakWordSlow, speakWordSlowSeq,
} from '../valeriaVoice';
import {
  Exercise, emotionPromptFor, pluralHintFor, pluralManyLabelFor, pluralOneLabelFor,
} from '../valeriaExerciseBank';
import type { Locale } from '../valeriaLocale';
import { useT } from '../i18n';
import { AdultOnlyPrompt, AnswerTileGrid, EmojiTile, FITZ, VOWELS } from './PlayerPrimitives';
import { playerStyles as s } from './playerStyles';

export interface PlayerStageViewProps {
  ex: Exercise;
  curLevel: NonNullable<Exercise['levels']>[number] | undefined;
  loc: Locale;
  emo: Array<{ face: string; label: string }>;
  emoQuestion: string;
  openZoom: (emoji: string, cap: string) => void;
  speakVerdict: (ok: boolean) => void;
  initialVowel: (cap: string) => string;
  judgeButtons: (disabled: boolean, onJudge: (ok: boolean) => void) => React.ReactNode;
  matchSel: number;
  matchOk: boolean[];
  wrongVowel: string;
  tapMatchTile: (i: number) => void;
  tapMatchVowel: (v: string) => void;
  fillPick: string;
  setFillPick: (v: string) => void;
  intruderPick: number;
  setIntruderPick: (i: number) => void;
  emotionPick: string;
  setEmotionPick: (v: string) => void;
  choicePick: number;
  setChoicePick: (i: number) => void;
  pluralPick: '' | 'one' | 'many';
  setPluralPick: (v: '' | 'one' | 'many') => void;
  orderPicks: number[];
  setOrderPicks: (v: number[]) => void;
  tapOrderTile: (i: number) => void;
  composePicks: (number | null)[];
  setComposePicks: (v: (number | null)[]) => void;
  tapComposeOption: (slotIdx: number, optIdx: number, cap: string) => void;
  rotFound: boolean[];
  setRotFound: (v: boolean[]) => void;
  rotWrongIdx: number;
  setRotWrongIdx: (v: number) => void;
  tapRotation: (i: number) => void;
  tapRan: (i: number) => void;
  playPhonemes: () => void;
  judgePick: '' | 'ok' | 'almost';
  setJudgePick: (v: '' | 'ok' | 'almost') => void;
  trials: number;
  judgeTrial: (ok: boolean) => void;
  selloCount: number;
  setSelloCount: React.Dispatch<React.SetStateAction<number>>;
  selloCooldown: number;
  setSelloCooldown: React.Dispatch<React.SetStateAction<number>>;
  launchManualBreak: () => void;
}

export const PlayerStageView: React.FC<PlayerStageViewProps> = ({
  ex, curLevel, loc, emo, emoQuestion, openZoom, speakVerdict, initialVowel, judgeButtons,
  matchSel, matchOk, wrongVowel, tapMatchTile, tapMatchVowel,
  fillPick, setFillPick, intruderPick, setIntruderPick, emotionPick, setEmotionPick,
  choicePick, setChoicePick, pluralPick, setPluralPick, orderPicks, setOrderPicks, tapOrderTile,
  composePicks, setComposePicks, tapComposeOption, rotFound, setRotFound, rotWrongIdx, setRotWrongIdx,
  tapRotation, tapRan, playPhonemes, judgePick, setJudgePick, trials, judgeTrial,
  selloCount, setSelloCount, selloCooldown, setSelloCooldown, launchManualBreak,
}) => {
  const t = useT();
  const a11y = useVisualA11y();
  const [tomStep, setTomStep] = useState(0);
  const [waitLeft, setWaitLeft] = useState(0);

  useEffect(() => {
    setTomStep(0);
    setWaitLeft(ex.waitSec && ex.waitSec > 0 ? ex.waitSec : 0);
  }, [ex, ex.choicePrompt, ex.waitSec, ex.tomSteps?.length]);

  useEffect(() => {
    if (waitLeft <= 0) return;
    const id = setTimeout(() => setWaitLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(id);
  }, [waitLeft]);

  useEffect(() => {
    if (ex.stage === 'tom' && a11y.audioDesc && ex.tomSteps?.[tomStep]?.audioDesc) {
      speakToChild(ex.tomSteps[tomStep].audioDesc);
    }
  }, [ex.stage, ex.tomSteps, tomStep, a11y.audioDesc]);

  return (
    <>
      {curLevel && (
        <View style={{ alignItems: 'center', paddingVertical: 6 }}>
          <Pressable onPress={() => openZoom(curLevel.instrIcon, ex.name)} accessibilityRole="imagebutton" accessibilityLabel={t.player.zoomIconA11y}>
            <View style={s.instrHero}><Text style={{ fontSize: 54 }}>{curLevel.instrIcon}</Text></View>
          </Pressable>
          <Text style={s.instrHint}>{curLevel.instrHint}</Text>
        </View>
      )}

      {!curLevel && ex.stage === 'phrase' && (
        <>
          <View style={s.phraseBox}>
            {!!ex.phraseEmoji && (
              <EmojiTile emoji={ex.phraseEmoji} cap={ex.phrase?.toLowerCase()} size={92} bgIndex={1} onZoom={openZoom} />
            )}
            <Text style={s.phraseTxt}>“{ex.phrase}”</Text>
            <SpeakButton text={ex.phrase!} label={t.player.hearWordSlow} voice="slow" />
            <Pressable
              onPress={() => { void playHomeOrFallback(ex.phrase!, () => speakWordSlow(ex.phrase!)); }}
              style={s.roundBtn}
              accessibilityRole="button"
              accessibilityLabel={`${t.caregiverVoice.cardTitle}: ${ex.phrase}`}
            >
              <BlockIcon name="speaker" color={V.color.primaryDark} size={15} />
              <Text style={s.roundBtnTxt}>{t.caregiverVoice.cardTitle}</Text>
            </Pressable>
          </View>
          <View style={s.modelNoteRow}>
            <BlockIcon name="tip" color={V.color.textSecondary} size={16} />
            <Text style={[s.modelNote, { flex: 1, marginTop: 0 }]}>{t.player.modelNote}</Text>
          </View>
          <MicPracticeCard target={ex.phrase!} />
          {!!ex.maxTrials && (
            <View style={s.trialCard}>
              <Text style={s.trialKicker}>{t.player.trialKicker(Math.min(trials + 1, ex.maxTrials), ex.maxTrials)}</Text>
              <Text style={s.trialHint}>{t.player.trialHint}</Text>
              <View style={s.trialDots}>
                {Array.from({ length: ex.maxTrials }).map((_, i) => (
                  <View key={i} style={[s.trialDot, i < trials && s.trialDotOn]} />
                ))}
              </View>
              {judgeButtons(trials >= ex.maxTrials, judgeTrial)}
              {trials >= ex.maxTrials && (
                <Text style={s.trialLimit}>{t.player.trialLimit(ex.maxTrials)}</Text>
              )}
            </View>
          )}
        </>
      )}

      {ex.stage === 'vowels' && (
        <>
          <Text style={s.stageHint}>{t.player.vowelHint}</Text>
          <View style={s.tilesRow}>
            {ex.tiles!.map((tile, i) => {
              const done = !!matchOk[i];
              const sel = matchSel === i;
              return (
                <ReactiveTile key={i} index={i} ok={done} bad={false}>
                  <Pressable
                    onPress={() => tapMatchTile(i)}
                    onLongPress={() => openZoom(tile.emoji, tile.cap)}
                    accessibilityRole="button"
                    accessibilityLabel={done ? t.player.matchedTileA11y(tile.cap) : t.player.pickTileA11y(tile.cap)}
                    style={[s.matchTile, sel && s.matchTileSel, done && s.matchTileOk]}
                  >
                    <EmojiTile emoji={tile.emoji} cap={tile.cap} size={78} bgIndex={i} />
                    <Text style={s.tileCap}>{tile.cap}</Text>
                    <View style={s.matchTileMarkRow}>
                      {done ? <BlockIcon name="check" color={V.color.success} size={14} />
                        : sel ? <BlockIcon name="gesture" color={V.color.primaryDark} size={14} /> : null}
                      <Text style={s.matchTileMark}>{done ? initialVowel(tile.cap) : sel ? t.player.tileChosen : ' '}</Text>
                    </View>
                  </Pressable>
                </ReactiveTile>
              );
            })}
          </View>
          <View style={s.vowelRow}>
            {VOWELS.map((v, vi) => {
              const used = ex.tiles!.some((tile, i) => matchOk[i] && initialVowel(tile.cap) === v);
              const wrong = wrongVowel === v;
              return (
                <ReactiveTile key={v} index={vi} ok={false} bad={wrong}>
                  <Pressable
                    onPress={() => tapMatchVowel(v)}
                    accessibilityRole="button"
                    accessibilityLabel={t.player.vowelA11y(v)}
                    style={[s.vowel, used && s.vowelRight, wrong && s.vowelWrong]}
                  >
                    <Text style={[s.vowelTxt, used && { color: '#fff' }, wrong && { color: V.color.error }]}>{v}</Text>
                  </Pressable>
                </ReactiveTile>
              );
            })}
          </View>
          {matchOk.filter(Boolean).length === ex.tiles!.length && (
            <Text style={s.matchDone}>{t.player.allMatched}</Text>
          )}
          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <SpeakButton text={ex.tiles!.map((tile) => tile.cap).join(', ')} label={t.player.hearAllNames} voice="slow" />
          </View>
        </>
      )}

      {ex.stage === 'fill' && (
        <>
          {!!ex.fillEmoji && (
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <EmojiTile emoji={ex.fillEmoji} cap={ex.fillCap} size={86} bgIndex={5} onZoom={openZoom} />
            </View>
          )}
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <SpeakButton text={ex.fillCap!} label={t.player.hearFullWord} voice="slow" />
          </View>
          <View style={s.fillRow}>
            <Text style={s.fillBig}>{ex.fillBefore}</Text>
            <View style={[s.fillSlot, fillPick ? (fillPick === ex.fillAnswer ? s.fillSlotOk : s.fillSlotBad) : s.fillSlotEmpty]}>
              <Text style={[s.fillSlotTxt, { color: fillPick ? (fillPick === ex.fillAnswer ? '#fff' : V.color.error) : '#c2cbca' }]}>{fillPick || '?'}</Text>
            </View>
            <Text style={s.fillBig}>{ex.fillAfter}</Text>
          </View>
          <View style={s.vowelRow}>
            {VOWELS.map((v, vi) => (
              <ReactiveTile key={v} index={vi} ok={fillPick === v && v === ex.fillAnswer} bad={fillPick === v && v !== ex.fillAnswer}>
                <Pressable
                  onPress={() => { if (fillPick !== v) { setFillPick(v); speakVerdict(v === ex.fillAnswer); } }}
                  style={[s.vowel, fillPick === v && (v === ex.fillAnswer ? s.vowelRight : s.vowelOn)]}
                >
                  <Text style={[s.vowelTxt, fillPick === v && s.vowelTxtOn]}>{v}</Text>
                </Pressable>
              </ReactiveTile>
            ))}
          </View>
          {!!ex.fillCap && (
            <MicPracticeCard target={ex.fillCap} prompt={t.player.fillMicPrompt(ex.fillCap)} />
          )}
        </>
      )}

      {ex.stage === 'intruder' && !ex.auditoryOnly && (
        <>
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <SpeakButton text={ex.intruder!.map((tile) => tile.cap).join(', ')} label={t.player.hearWords} voice="slow" />
          </View>
          <AnswerTileGrid
            tiles={ex.intruder!}
            answer={ex.intruderAnswer!}
            picked={intruderPick}
            revealAnswer
            onZoom={openZoom}
            onPick={(i, isAns) => {
              setIntruderPick(i);
              speakToChildSeq([ex.intruder![i].cap, isAns ? praisePhrase() : almostPhrase()]);
            }}
          />
        </>
      )}

      {ex.stage === 'intruder' && ex.auditoryOnly && (
        <>
          <Text style={s.stageHint}>{t.player.intruderHint}</Text>
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <SpeakButton text={ex.intruder!.map((tile) => tile.cap).join(', ')} label={t.player.hearFullSeries} voice="slow" />
          </View>
          <Text style={s.audLegend}>
            {intruderPick >= 0 ? t.player.seriesSolved : t.player.seriesHint}
          </Text>
          <View style={s.grid2}>
            {ex.intruder!.map((tile, i) => {
              const tapped = intruderPick === i;
              const isAns = i === ex.intruderAnswer;
              const ok = intruderPick >= 0 && isAns;
              const bad = tapped && !isAns;
              const revealed = intruderPick >= 0;
              return (
                <Pressable
                  key={i}
                  onPress={() => {
                    if (intruderPick === i) return;
                    setIntruderPick(i);
                    speakToChildSeq([tile.cap, isAns ? praisePhrase() : almostPhrase()]);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={revealed
                    ? t.player.seriesWordRevealedA11y(i + 1, tile.cap)
                    : t.player.seriesWordA11y(i + 1)}
                  style={[s.gridTile, s.audTile, ok && s.gridTileOk, bad && s.gridTileBad]}
                >
                  <View style={s.audNumBadge}><Text style={s.audNumTxt}>{i + 1}</Text></View>
                  <BlockIcon name="speaker" color={V.color.primaryDark} size={34} />
                  <View style={s.gridCapRow}>
                    <Text style={[s.gridCap, revealed && s.gridCapRevealed]}>
                      {revealed ? tile.cap : t.player.seriesWordMasked(i + 1)}
                    </Text>
                    {ok ? <BlockIcon name="check" color={V.color.success} size={15} />
                      : bad ? <BlockIcon name="cross" color={V.color.error} size={15} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      {ex.stage === 'syn' && (
        <>
          {!!ex.phraseEmoji && (
            <View style={{ alignItems: 'center', marginBottom: 12 }}>
              <EmojiTile emoji={ex.phraseEmoji} cap={ex.phrase?.toLowerCase()} size={92} bgIndex={2} onZoom={openZoom} />
            </View>
          )}
          <Text style={s.stageHint}>{t.player.synthesisHint}</Text>
          <View style={{ alignItems: 'center', marginBottom: 10 }}>
            <Pressable onPress={playPhonemes} style={s.synBtn} accessibilityRole="button" accessibilityLabel={t.player.synthesisA11y}>
              <BlockIcon name="speaker" color={V.color.primaryDark} size={16} />
              <Text style={s.synBtnTxt}>{t.player.hearPhonemes(ex.phonemes!.join(' … '))}</Text>
            </Pressable>
          </View>
          <MicPracticeCard target={ex.phrase!} prompt={t.player.synthesisMicPrompt(ex.phrase!.toLowerCase())} />
          <Text style={s.judgeHint}>{t.player.judgeHint}</Text>
          {judgeButtons(false, (ok) => { setJudgePick(ok ? 'ok' : 'almost'); speakVerdict(ok); })}
          {judgePick !== '' && (
            <Text style={s.matchDone}>{t.player.synthesisSolved(ex.phrase!.toLowerCase())}</Text>
          )}
        </>
      )}

      {ex.stage === 'rotation' && (() => {
        const rt = ex.rotationTargets!;
        const totalTargets = rt.grid.filter((g) => g === rt.target).length;
        const foundCount = rt.grid.reduce((n, g, i) => n + (g === rt.target && rotFound[i] ? 1 : 0), 0);
        const complete = foundCount === totalTargets;
        return (
          <>
            <View style={s.rotHead}>
              <Text style={s.rotHeadLbl}>{t.player.findAllOf}</Text>
              <View style={s.rotTargetBox}><Text style={s.rotTargetTxt}>{rt.target}</Text></View>
              <Text style={s.rotHeadCount}>{foundCount} / {totalTargets}</Text>
            </View>
            <View style={s.rotGrid}>
              {rt.grid.map((g, i) => {
                const found = !!rotFound[i] && g === rt.target;
                const wrong = rotWrongIdx === i;
                return (
                  <ReactiveTile key={i} index={i} ok={found} bad={wrong}>
                    <Pressable
                      onPress={() => tapRotation(i)}
                      disabled={found}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: found }}
                      accessibilityLabel={t.player.letterOfA11y(i + 1, rt.grid.length)}
                      style={[s.rotTile, found && s.rotTileOk, wrong && s.rotTileBad]}
                    >
                      <Text style={[s.rotTileTxt, found && { color: '#fff' }]}>{g}</Text>
                    </Pressable>
                  </ReactiveTile>
                );
              })}
            </View>
            {complete && <Text style={s.matchDone}>{t.player.allFound}</Text>}
          </>
        );
      })()}

      {ex.stage === 'ran' && (() => {
        const named = rotFound.filter(Boolean).length;
        const complete = named === ex.tiles!.length;
        return (
          <>
            <Text style={s.stageHint}>{t.player.orderHint}</Text>
            <View style={s.rotHead}>
              <Text style={s.rotHeadLbl}>{t.player.namedLabel}</Text>
              <Text style={s.rotHeadCount}>{named} / {ex.tiles!.length}</Text>
            </View>
            <View style={s.rotGrid}>
              {ex.tiles!.map((tile, i) => {
                const done = !!rotFound[i];
                const isNext = i === named;
                const wrong = rotWrongIdx === i;
                return (
                  <ReactiveTile key={i} index={i} ok={done} bad={wrong}>
                    <Pressable
                      onPress={() => tapRan(i)}
                      disabled={done}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: done }}
                      accessibilityLabel={t.player.pictureOfA11y(i + 1, ex.tiles!.length)}
                      style={[s.rotTile, done && s.rotTileOk, wrong && s.rotTileBad, isNext && !done && s.ranTileNext]}
                    >
                      <Text style={{ fontSize: 30, opacity: done ? 0.45 : 1 }}>{tile.emoji}</Text>
                    </Pressable>
                  </ReactiveTile>
                );
              })}
            </View>
            {complete && <Text style={s.matchDone}>{t.player.matrixDone}</Text>}
            {named > 0 && !complete && (
              <Pressable onPress={() => { setRotFound([]); setRotWrongIdx(-1); }} accessibilityRole="button">
                <Text style={s.orderReset}>{t.player.restart}</Text>
              </Pressable>
            )}
          </>
        );
      })()}

      {ex.stage === 'emotions' && (
        <>
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <Pressable onPress={() => openZoom(ex.emotionFace!, emoQuestion)} accessibilityRole="imagebutton" accessibilityLabel={t.player.zoomFaceA11y}>
              <Text style={{ fontSize: 62 }}>{ex.emotionFace}</Text>
            </Pressable>
            <Text style={s.emoQ}>{emoQuestion}</Text>
            <View style={{ marginTop: 10 }}>
              <SpeakButton text={emotionPromptFor(loc, emo)} label={t.player.hearOptions} />
            </View>
          </View>
          <View style={s.grid2}>
            {emo.map((e, ei) => {
              const pickedEmo = emotionPick === e.label;
              const isAns = e.label === ex.emotionAnswer;
              const ok = pickedEmo && isAns;
              const bad = pickedEmo && !isAns;
              return (
                <ReactiveTile key={e.label} index={ei} ok={ok} bad={bad} style={{ width: '47%' }}>
                  <Pressable
                    onPress={() => {
                      if (emotionPick !== e.label) {
                        setEmotionPick(e.label);
                        speakToChildSeq([e.label, isAns ? praisePhrase() : almostPhrase()]);
                      }
                    }}
                    style={[s.emoOpt, ok && s.gridTileOk, bad && s.gridTileBad]}
                  >
                    <Text style={{ fontSize: 24 }}>{e.face}</Text>
                    <Text style={s.emoLabel}>{e.label}</Text>
                  </Pressable>
                </ReactiveTile>
              );
            })}
          </View>
        </>
      )}

      {ex.stage === 'choice' && (
        <>
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <SpeakButton
              text={ex.choicePrompt!}
              label={ex.choiceLabel ?? t.player.hearQuestion}
              voice={ex.choiceVoice === 'slow' ? 'slow' : 'tutor'}
            />
          </View>
          {ex.promptDisplay === 'visible' && (
            <View style={[s.promptTextCard, { borderWidth: a11y.borderWidth, borderColor: a11y.border, backgroundColor: a11y.surface }]}>
              <Text style={[s.promptTextKicker, { color: a11y.textSecondary }]}>{t.player.promptTextKicker}</Text>
              <Text style={[s.promptTextTxt, { fontSize: Math.round(18 * a11y.fontScale), color: a11y.textPrimary }]}>«{ex.choicePrompt}»</Text>
            </View>
          )}
          {ex.promptDisplay === 'adulto' && <AdultOnlyPrompt word={ex.choicePrompt!} />}

          {ex.syllableChips && ex.syllableChips.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 14 }}>
              {ex.syllableChips.map((chip, ci) => (
                <View
                  key={`${chip}-${ci}`}
                  accessible
                  accessibilityRole="text"
                  accessibilityLabel={chip}
                  style={{
                    minWidth: 56,
                    minHeight: 56,
                    paddingHorizontal: 14,
                    borderRadius: 14,
                    borderWidth: a11y.borderWidth,
                    borderColor: a11y.highContrast ? '#000000' : V.color.primary,
                    backgroundColor: a11y.accentBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: Math.round(22 * a11y.fontScale), fontWeight: '800', color: a11y.textPrimary }}>
                    {chip}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {!!ex.waitSec && ex.waitSec > 0 && (
            <View
              accessible
              accessibilityRole="text"
              accessibilityLiveRegion="polite"
              accessibilityLabel={waitLeft > 0 ? t.player.stopWaitCountdown(waitLeft) : t.player.stopGoTitle}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                borderRadius: 14,
                marginBottom: 14,
                borderWidth: a11y.borderWidth,
                borderColor: waitLeft > 0 ? (waitLeft > 2 ? '#dc2626' : '#d97706') : '#15803d',
                backgroundColor: waitLeft > 0 ? (waitLeft > 2 ? '#fee2e2' : '#fef3c7') : '#dcfce7',
              }}
            >
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#0f172a', backgroundColor: waitLeft > 2 ? '#dc2626' : '#fca5a5' }} />
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#0f172a', backgroundColor: waitLeft > 0 && waitLeft <= 2 ? '#f59e0b' : '#fde68a' }} />
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#0f172a', backgroundColor: waitLeft === 0 ? '#16a34a' : '#bbf7d0' }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(15 * a11y.fontScale), fontWeight: '800', color: '#0f172a' }}>
                  {waitLeft > 0 ? t.player.stopWaitTitle : t.player.stopGoTitle}
                </Text>
                {waitLeft > 0 && (
                  <Text style={{ fontSize: Math.round(13 * a11y.fontScale), fontWeight: '600', color: '#1e293b' }}>
                    {t.player.stopWaitCountdown(waitLeft)}
                  </Text>
                )}
              </View>
            </View>
          )}

          <View
            pointerEvents={waitLeft > 0 ? 'none' : 'auto'}
            style={{ opacity: waitLeft > 0 ? 0.45 : 1 }}
            accessibilityState={{ disabled: waitLeft > 0 }}
          >
            <AnswerTileGrid
              tiles={ex.options!}
              answer={ex.optionAnswer!}
              picked={choicePick}
              size={78}
              center
              tileStyle={{ width: '30%', minWidth: 96, minHeight: 96 }}
              onZoom={openZoom}
              onPick={(i, isAns) => {
                if (waitLeft > 0) return;
                setChoicePick(i);
                speakToChildSeq([ex.options![i].cap, isAns ? praisePhrase() : almostPhrase()]);
              }}
            />
          </View>
        </>
      )}

      {ex.stage === 'tom' && ex.tomSteps && ex.tomSteps.length > 0 && (() => {
        const steps = ex.tomSteps;
        const idx = Math.min(tomStep, steps.length - 1);
        const cur = steps[idx];
        const isLast = idx >= steps.length - 1;
        return (
          <View style={{ gap: 12 }}>
            <View
              style={{
                borderRadius: 18,
                padding: 16,
                borderWidth: a11y.borderWidth,
                borderColor: a11y.border,
                backgroundColor: a11y.surface,
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Text style={{ fontSize: Math.round(13 * a11y.fontScale), fontWeight: '800', color: a11y.textSecondary }}>
                {t.player.tomStepProgress(idx + 1, steps.length)}
              </Text>
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={cur.audioDesc}
                style={{ width: 96, height: 96, borderRadius: 24, backgroundColor: a11y.accentBg, borderWidth: a11y.borderWidth, borderColor: a11y.border, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text allowFontScaling={false} style={{ fontSize: 56 }}>{cur.emoji}</Text>
              </View>
              <Text style={{ fontSize: Math.round(18 * a11y.fontScale), lineHeight: Math.round(25 * a11y.fontScale), fontWeight: '700', color: a11y.textPrimary, textAlign: 'center' }}>
                {cur.text}
              </Text>
              <Pressable
                onPress={() => speakToChild(cur.audioDesc)}
                accessibilityRole="button"
                accessibilityLabel={t.player.tomAudioDescBtn}
                accessibilityHint={cur.audioDesc}
                style={{
                  minHeight: 48,
                  paddingHorizontal: 16,
                  borderRadius: 24,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  borderWidth: a11y.borderWidth,
                  borderColor: V.color.primaryDark,
                  backgroundColor: a11y.accentBg,
                }}
              >
                <BlockIcon name="speaker" color={a11y.textPrimary} size={18} />
                <Text style={{ fontSize: Math.round(14 * a11y.fontScale), fontWeight: '700', color: a11y.textPrimary }}>
                  {t.player.tomAudioDescBtn}
                </Text>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 }}>
                <Pressable
                  onPress={() => setTomStep((n) => Math.max(0, n - 1))}
                  disabled={idx === 0}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: idx === 0 }}
                  accessibilityLabel={t.player.tomPrevStep}
                  style={{
                    flex: 1,
                    minHeight: 50,
                    borderRadius: 12,
                    borderWidth: a11y.borderWidth,
                    borderColor: a11y.border,
                    backgroundColor: '#f1f5f9',
                    opacity: idx === 0 ? 0.45 : 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: Math.round(14 * a11y.fontScale), fontWeight: '700', color: a11y.textPrimary, textAlign: 'center' }}>
                    {t.player.tomPrevStep}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setTomStep((n) => Math.min(steps.length - 1, n + 1))}
                  disabled={isLast}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLast }}
                  accessibilityLabel={t.player.tomNextStep}
                  style={{
                    flex: 1,
                    minHeight: 50,
                    borderRadius: 12,
                    borderWidth: a11y.borderWidth,
                    borderColor: V.color.primaryDark,
                    backgroundColor: V.color.primary,
                    opacity: isLast ? 0.45 : 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: Math.round(14 * a11y.fontScale), fontWeight: '800', color: '#FFFFFF', textAlign: 'center' }}>
                    {t.player.tomNextStep}
                  </Text>
                </Pressable>
              </View>
            </View>

            {isLast && ex.choicePrompt && ex.options && (
              <View style={{ gap: 10 }}>
                <Text style={{ fontSize: Math.round(15 * a11y.fontScale), fontWeight: '800', color: a11y.textPrimary, textAlign: 'center' }}>
                  {t.player.tomQuestionReady}
                </Text>
                <View style={{ alignItems: 'center' }}>
                  <SpeakButton text={ex.choicePrompt} label={ex.choiceLabel ?? t.player.hearQuestion} voice="tutor" />
                </View>
                <Text style={{ fontSize: Math.round(17 * a11y.fontScale), fontWeight: '700', color: a11y.textPrimary, textAlign: 'center' }}>
                  {ex.choicePrompt}
                </Text>
                <AnswerTileGrid
                  tiles={ex.options}
                  answer={ex.optionAnswer ?? 0}
                  picked={choicePick}
                  size={74}
                  center
                  tileStyle={{ width: '30%', minWidth: 96, minHeight: 96 }}
                  onZoom={openZoom}
                  onPick={(i, isAns) => {
                    setChoicePick(i);
                    speakToChildSeq([ex.options![i].cap, isAns ? praisePhrase() : almostPhrase()]);
                  }}
                />
              </View>
            )}

            {!!ex.adultMediation && (
              <View
                style={{
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: a11y.borderWidth,
                  borderColor: a11y.highContrast ? '#0f172a' : '#d97706',
                  backgroundColor: a11y.highContrast ? '#fff9c4' : '#fef3c7',
                }}
              >
                <Text style={{ fontSize: Math.round(13 * a11y.fontScale), fontWeight: '800', color: '#0f172a', marginBottom: 4 }}>
                  {t.player.tomAdultGuideTitle}
                </Text>
                <Text style={{ fontSize: Math.round(13.5 * a11y.fontScale), lineHeight: Math.round(19 * a11y.fontScale), color: '#1e293b' }}>
                  {ex.adultMediation}
                </Text>
              </View>
            )}
          </View>
        );
      })()}

      {ex.stage === 'plural' && (
        <>
          <View style={{ flexDirection: 'row', gap: 11 }}>
            {([['one', 1], ['many', 3]] as const).map(([kind, n]) => {
              const tapped = pluralPick === kind;
              const isAns = kind === 'many';
              const label = kind === 'one' ? pluralOneLabelFor(loc, ex.plural!) : pluralManyLabelFor(loc, ex.plural!);
              return (
                <ReactiveTile key={kind} index={kind === 'one' ? 0 : 1} ok={tapped && isAns} bad={tapped && !isAns} style={{ flex: 1 }}>
                  <Pressable
                    onPress={() => {
                      if (pluralPick !== kind) {
                        setPluralPick(kind);
                        speakToChildSeq([label, isAns ? praisePhrase() : pluralHintFor(loc)]);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t.player.pluralCardA11y(label)}
                    style={[s.pluralCard, tapped && isAns && s.gridTileOk, tapped && !isAns && s.gridTileBad]}
                  >
                    <Text style={{ fontSize: kind === 'one' ? 52 : 30, textAlign: 'center' }}>
                      {Array.from({ length: n }).map(() => ex.plural!.emoji).join(' ')}
                    </Text>
                    <Text style={s.pluralCap}>{label}</Text>
                  </Pressable>
                </ReactiveTile>
              );
            })}
          </View>
          <MicPracticeCard
            target={ex.evalPluralByDeterminer && ex.pluralDeterminer
              ? `${ex.pluralDeterminer} ${ex.plural!.capPlural}`
              : ex.plural!.capPlural}
            prompt={ex.evalPluralByDeterminer && ex.pluralDeterminer
              ? t.player.pluralHowManyPrompt(`${ex.pluralDeterminer} ${ex.plural!.capPlural}`)
              : t.player.pluralWhatArePrompt(ex.plural!.capPlural)}
          />
        </>
      )}

      {ex.stage === 'order' && (() => {
        const parts = ex.parts!;
        const display = parts.map((_, k) => (k + 1) % parts.length);
        const complete = orderPicks.length === parts.length;
        const correct = complete && orderPicks.every((p, k) => p === k);
        const question = (role: string) => t.player.roleQuestion(role);
        return (
          <>
            <View style={{ alignItems: 'center', marginBottom: 14 }}>
              <SpeakButton text={ex.sentence!} label={t.player.hearSentence} voice="child" />
            </View>
            <View style={s.orderSlots}>
              {parts.map((p, i) => {
                const pickedHere = orderPicks[i] != null ? parts[orderPicks[i]] : null;
                return (
                  <View key={i} style={[s.orderSlot, pickedHere && s.orderSlotFilled]}>
                    <Text style={s.diceRole}>{question(p.role)}</Text>
                    <Text style={{ fontSize: 26 }}>{pickedHere ? pickedHere.emoji : '·'}</Text>
                    <Text style={s.tileCap}>{pickedHere ? pickedHere.cap : ' '}</Text>
                  </View>
                );
              })}
            </View>
            <View style={s.diceRow}>
              {display.map((i) => {
                const used = orderPicks.includes(i);
                return (
                  <Pressable
                    key={i}
                    onPress={() => tapOrderTile(i)}
                    onLongPress={() => openZoom(parts[i].emoji, parts[i].cap)}
                    disabled={used}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: used }}
                    accessibilityLabel={used ? t.player.orderTilePlacedA11y(parts[i].cap) : t.player.orderTileA11y(parts[i].cap)}
                    style={[{ flex: 1, alignItems: 'center' }, used && { opacity: 0.25 }]}
                  >
                    <EmojiTile emoji={parts[i].emoji} cap={parts[i].cap} size={82} bgIndex={i + 2} />
                    <Text style={s.tileCap}>{parts[i].cap}</Text>
                  </Pressable>
                );
              })}
            </View>
            {correct && <View style={s.sentenceBox}><Text style={s.sentenceTxt}>{`“${ex.sentence}”`}</Text></View>}
            {complete && !correct && <Text style={s.matchDone}>{t.player.sentenceRetry}</Text>}
            {orderPicks.length > 0 && !complete && (
              <Pressable onPress={() => setOrderPicks([])} accessibilityRole="button">
                <Text style={s.orderReset}>{t.player.restart}</Text>
              </Pressable>
            )}
          </>
        );
      })()}

      {ex.stage === 'compose' && (() => {
        const slots = ex.composeSlots!;
        const picks = slots.map((_, i) => composePicks[i] ?? null);
        const chosen = slots.map((sl, i) => (picks[i] == null ? null : sl.options[picks[i]!]));
        const complete = chosen.every((o) => o != null);
        const sentence = complete
          ? chosen.map((o) => [o!.det, o!.cap].filter(Boolean).join(' ')).join(' ')
          : '';
        return (
          <>
            <View style={s.composeRow}>
              {slots.map((sl, i) => {
                const fz = FITZ[sl.fitz];
                const picked = chosen[i];
                return (
                  <View key={sl.role} style={s.composeCol}>
                    <View style={[s.composeRoleBadge, { backgroundColor: fz.solid }]}>
                      <Text style={s.composeRoleTxt}>{t.player.roleQuestion(sl.role)}</Text>
                    </View>
                    <Pressable
                      onPress={() => { if (picked) tapComposeOption(i, picks[i]!, picked.cap); }}
                      disabled={!picked}
                      accessibilityRole="button"
                      accessibilityLabel={t.player.composeSlotA11y(sl.role, picked ? picked.cap : null)}
                      style={[s.composeSlot, { borderColor: fz.solid, backgroundColor: picked ? fz.soft : '#fff' }]}
                    >
                      {picked ? (
                        <>
                          <FichaVisual pic={picked.pic} word={picked.cap} emoji={picked.emoji} size={44} />
                          <Text style={[s.composeSlotCap, { color: fz.ink }]}>{picked.cap}</Text>
                        </>
                      ) : (
                        <Text style={s.composeSlotEmpty}>{t.player.composeEmpty}</Text>
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>
            {complete && (
              <View style={s.composeSentenceBox}>
                <Text style={s.composeSentenceTxt}>{`“${sentence}”`}</Text>
                <Pressable onPress={() => speakWordSlowSeq(chosen.map((o) => o!.cap))} accessibilityRole="button" style={s.composeHearBtn}>
                  <Text style={s.composeHearTxt}>{t.player.composeHear}</Text>
                </Pressable>
                <Text style={s.composeActNow}>{t.player.composeActNow}</Text>
              </View>
            )}
            {slots.map((sl, i) => {
              const fz = FITZ[sl.fitz];
              return (
                <View key={`bank-${sl.role}`} style={s.composeBank}>
                  <View style={[s.composeBankBar, { backgroundColor: fz.solid }]} />
                  <View style={s.composeBankRow}>
                    {sl.options.map((o, k) => {
                      const on = picks[i] === k;
                      return (
                        <Pressable
                          key={o.cap}
                          onPress={() => tapComposeOption(i, k, o.cap)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={t.player.composeOptionA11y(o.cap, sl.role)}
                          style={[s.composeOption, { borderColor: fz.solid, backgroundColor: on ? fz.soft : '#fff' }]}
                        >
                          <FichaVisual pic={o.pic} word={o.cap} emoji={o.emoji} size={38} />
                          <Text style={[s.composeOptionCap, { color: fz.ink }]} numberOfLines={1}>{o.cap}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
            {picks.some((p) => p != null) && (
              <Pressable onPress={() => setComposePicks([])} accessibilityRole="button">
                <Text style={s.orderReset}>{t.player.composeClear}</Text>
              </Pressable>
            )}
          </>
        );
      })()}

      {!curLevel && ex.stage === 'instruction' && (
        <View style={{ alignItems: 'center', paddingVertical: 6 }}>
          <Pressable onPress={() => openZoom(ex.instrIcon!, ex.name)} accessibilityRole="imagebutton" accessibilityLabel={t.player.zoomIconA11y}>
            <View style={s.instrHero}><Text style={{ fontSize: 54 }}>{ex.instrIcon}</Text></View>
          </Pressable>
          <Text style={s.instrHint}>{ex.instrHint}</Text>
          {!!ex.scenes && (
            <View style={s.sceneRow}>
              {ex.scenes.map((sc) => (
                <Pressable
                  key={sc.label}
                  onPress={() => speakToChild(sc.say)}
                  accessibilityRole="button"
                  accessibilityLabel={t.player.sceneA11y(sc.label)}
                  style={s.sceneCard}
                >
                  <Text style={{ fontSize: 34 }}>{sc.emoji}</Text>
                  <Text style={s.sceneLabel}>{sc.label}</Text>
                  <Text style={s.sceneHear}>{t.player.hearExample}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {!!ex.timeDelaySec && (
            <View style={s.selloCard}>
              <View style={s.selloIcon}><BlockIcon name="eyeContact" color={V.color.primaryDark} size={26} /></View>
              <Text style={s.selloKicker}>{t.player.selloKicker}</Text>
              <Text style={s.selloHint}>{t.player.selloHint(ex.timeDelaySec)}</Text>
              <Pressable
                disabled={selloCooldown > 0}
                onPress={() => { setSelloCount((c) => c + 1); setSelloCooldown(ex.timeDelaySec!); speakToChild(praisePhrase()); }}
                accessibilityRole="button"
                accessibilityLabel={t.player.selloGiveA11y}
                style={[s.selloBtn, selloCooldown > 0 && s.selloBtnLocked]}
              >
                <Text style={s.selloBtnTxt}>{selloCooldown > 0 ? t.player.selloWait(selloCooldown) : t.player.selloGive}</Text>
              </Pressable>
              {selloCount > 0 && (
                <Text style={s.selloCountTxt}>{t.player.selloCount('⭐'.repeat(Math.min(selloCount, 10)), selloCount)}</Text>
              )}
            </View>
          )}
          {!!ex.manualBreak && (
            <Pressable
              onPress={launchManualBreak}
              accessibilityRole="button"
              accessibilityLabel={t.player.breakNowA11y}
              style={s.breakBtn}
            >
              <Text style={s.breakBtnTxt}>{t.player.breakNow}</Text>
            </Pressable>
          )}
        </View>
      )}
    </>
  );
};
