// ============================================================================
// Valeria+ · Tarjeta de cierre y recompensa del Reproductor (P9 / B9)
// ============================================================================
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Celebration } from '../ui/Celebration';
import { CatPixel } from '../ValeriaCatPixel';
import { PixelAward, streakTier, tierBg } from '../ValeriaPixelAwards';
import { SessionReward, levelProgress, xpToNext } from '../valeriaGamification';
import { Exercise } from '../valeriaExerciseBank';
import { useT } from '../i18n';
import { V } from '../valeriaTheme';
import { playerStyles as s } from './playerStyles';

export const PlayerDoneCard: React.FC<{
  total: number;
  reward: SessionReward | null;
  sumAvg: number;
  fullStars: number;
  starStr: (n: number) => string;
  results: number[];
  sessionIds: string[];
  db: Record<string, Exercise>;
  countdown: number;
  onSeeResults: () => void;
  onRestart: () => void;
}> = ({
  total, reward, sumAvg, fullStars, starStr, results, sessionIds, db, countdown, onSeeResults, onRestart,
}) => {
  const t = useT();
  return (
    <Celebration>
      <View style={s.doneCard}>
        <View style={s.doneIcon}><CatPixel size={62} /></View>
        <Text style={s.doneTitle}>{t.player.doneTitle}</Text>
        <Text style={s.doneSub}>{t.player.doneSub(total)}</Text>

        {reward && (
          <View style={s.rewardBox}>
            <View style={s.rewardRow}>
              <View style={s.rewardChip}>
                <Text style={s.rewardChipBig}>+{reward.xpGained}</Text>
                <Text style={s.rewardChipLbl}>XP</Text>
              </View>
              <View style={[s.rewardChip, { backgroundColor: '#fff4e5' }]}>
                <View style={s.streakRow}>
                  <PixelAward glyph="flame" tier={streakTier(reward.streak)} size={22} />
                  <Text style={s.rewardChipBig}>{reward.streak}</Text>
                </View>
                <Text style={s.rewardChipLbl}>{t.player.streakChip(reward.streak)}</Text>
              </View>
            </View>
            {reward.streakExtended && reward.streak > 1 && (
              <Text style={s.rewardNote}>{t.player.streakExtended}</Text>
            )}
            <View style={s.levelRow}>
              <Text style={s.levelLbl}>{t.player.levelChip(reward.level, t.hub.levelNameByIndex(reward.level - 1), reward.levelUp)}</Text>
              <View style={s.levelTrack}>
                <View style={[s.levelFill, { width: `${Math.round(levelProgress(reward.xpTotal) * 100)}%` }]} />
              </View>
              <Text style={s.levelToGo}>{t.player.xpToNext(xpToNext(reward.xpTotal))}</Text>
            </View>
            {reward.newBadges.length > 0 && (
              <View style={s.badgeWrap}>
                <Text style={s.badgeTitle}>{t.player.badgesTitle}</Text>
                {reward.newBadges.map((b) => (
                  <View key={b.id} style={s.badgeRow}>
                    <View style={[s.badgePlate, { backgroundColor: tierBg(b.tier) }]}>
                      <PixelAward glyph={b.glyph} tier={b.tier} size={26} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.badgeName}>{t.awards.badgeName(b.id)}</Text>
                      <Text style={s.badgeDesc}>{t.awards.badgeDesc(b.id)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={s.doneStatBox}>
          <Text style={s.doneStatKicker}>{t.player.doneStatKicker}</Text>
          <Text style={s.doneStatBig}>{sumAvg.toFixed(1)}<Text style={s.doneStatSlash}> / 3</Text></Text>
          <Text style={s.doneStatStars}>{starStr(fullStars)}</Text>
          <View style={s.recapRow}>
            {results.map((v, i) => (
              <View key={i} style={s.recapCell}>
                <Text style={s.recapCode}>{db[sessionIds[i]].code}</Text>
                <Text style={s.recapStars}>{'★'.repeat(v)}</Text>
              </View>
            ))}
          </View>
        </View>
        <Pressable onPress={onSeeResults} style={s.primaryBtn}>
          <Text style={s.primaryBtnTxt}>{t.player.seeResults}</Text>
        </Pressable>
        <Pressable onPress={onRestart}><Text style={s.linkBtn}>{t.player.repeatSession}</Text></Pressable>
        <Text style={s.redirect}>{t.player.redirecting(countdown)}</Text>
      </View>
    </Celebration>
  );
};
