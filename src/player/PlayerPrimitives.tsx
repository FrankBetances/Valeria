// ============================================================================
// Valeria+ · Primitivas visuales del Reproductor de Terapia (P9 / B9)
// EmojiTile, AnswerTileGrid, ZoomModal, AdultOnlyPrompt, ConfettiBurst.
// ============================================================================
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { V } from '../valeriaTheme';
import { BlockIcon } from '../ValeriaBlockIcons';
import { ReactiveTile } from '../ui/ReactiveTile';
import { useT } from '../i18n';
import { Tile } from '../valeriaExerciseBank';
import { playerStyles as s } from './playerStyles';

export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
export const TILE_BGS = ['#fef3e2', '#e8f4fd', '#f3e8fd', '#e8fdf0', '#fdeef2', '#fdf8e2'];

export const FITZ: Record<'subject' | 'action' | 'object', { solid: string; soft: string; ink: string }> = {
  subject: { solid: '#D9A400', soft: '#FEF7DC', ink: '#7A5A00' },
  action: { solid: '#16A34A', soft: '#E4FBEC', ink: '#12532C' },
  object: { solid: '#E0670C', soft: '#FFF0E1', ink: '#7C3A08' },
};

export const EmojiTile: React.FC<{
  emoji: string; cap?: string; size?: number; bgIndex?: number;
  onZoom?: (emoji: string, cap: string) => void;
}> = ({ emoji, cap, size = 78, bgIndex = 0, onZoom }) => {
  const t = useT();
  const box = { width: size, height: size * 0.84, backgroundColor: TILE_BGS[bgIndex % TILE_BGS.length] };
  if (!onZoom) {
    return (
      <View style={[s.emojiTile, box]}>
        <Text style={{ fontSize: size * 0.46 }}>{emoji}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => onZoom(emoji, cap ?? '')}
      accessibilityRole="imagebutton"
      accessibilityLabel={t.player.zoomTileA11y(cap)}
      style={({ pressed }) => [s.emojiTile, box, pressed && { transform: [{ scale: 0.92 }] }]}
    >
      <Text style={{ fontSize: size * 0.46 }}>{emoji}</Text>
      <View style={s.zoomHintDot}><BlockIcon name="zoom" color={V.color.primaryDark} size={12} /></View>
    </Pressable>
  );
};

export const AnswerTileGrid: React.FC<{
  tiles: Tile[];
  answer: number;
  picked: number;
  onPick: (i: number, isAnswer: boolean) => void;
  onZoom: (emoji: string, cap: string) => void;
  size?: number;
  tileStyle?: object;
  center?: boolean;
  revealAnswer?: boolean;
}> = ({ tiles, answer, picked, onPick, onZoom, size = 96, tileStyle, center = false, revealAnswer = false }) => {
  const t = useT();
  return (
    <View style={[s.grid2, center && { justifyContent: 'center' }]}>
      {tiles.map((tile, i) => {
        const tapped = picked === i;
        const isAns = i === answer;
        const ok = (tapped && isAns) || (revealAnswer && picked >= 0 && isAns);
        const bad = tapped && !isAns;
        const hint = revealAnswer && picked >= 0 && !tapped && isAns;
        return (
          <ReactiveTile key={i} index={i} ok={ok} bad={bad} hint={hint} style={tileStyle ?? { width: '47%' }}>
            <Pressable
              onPress={() => { if (picked !== i) onPick(i, isAns); }}
              onLongPress={() => onZoom(tile.emoji, tile.cap)}
              accessibilityRole="button"
              accessibilityLabel={t.player.answerTileA11y(tile.cap)}
              style={[s.gridTile, { width: '100%' }, ok && s.gridTileOk, bad && s.gridTileBad]}
            >
              <View style={{ alignItems: 'center' }}>
                <EmojiTile emoji={tile.emoji} cap={tile.cap} size={size} bgIndex={i} />
              </View>
              <View style={s.gridCapRow}>
                <Text style={s.gridCap}>{tile.cap}</Text>
              </View>
            </Pressable>
          </ReactiveTile>
        );
      })}
    </View>
  );
};

export const ZoomModal: React.FC<{ emoji: string; cap: string; visible: boolean; onClose: () => void }> = ({ emoji, cap, visible, onClose }) => {
  const t = useT();
  const scale = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    if (visible) {
      scale.setValue(0.3);
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
    }
  }, [visible, scale]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.zoomOverlay} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.player.zoomCloseA11y}>
        <Animated.View style={[s.zoomCard, { transform: [{ scale }] }]}>
          <Text style={s.zoomEmoji}>{emoji}</Text>
          {!!cap && <Text style={s.zoomCap}>{cap}</Text>}
          <Text style={s.zoomClose}>{t.player.zoomClose}</Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

export const AdultOnlyPrompt: React.FC<{ word: string }> = ({ word }) => {
  const t = useT();
  const [shown, setShown] = useState(false);
  useEffect(() => { setShown(false); }, [word]);
  return (
    <View style={s.adultOnlyCard}>
      <Pressable
        onPress={() => setShown((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={shown ? t.player.adultOnlyHideA11y : t.player.adultOnlyShowA11y}
        style={s.adultOnlyHead}
      >
        <BlockIcon name={shown ? 'eye' : 'eyeOff'} color={V.color.textSecondary} size={16} />
        <View style={{ flex: 1 }}>
          <Text style={s.adultOnlyKicker}>{t.player.adultOnlyKicker}</Text>
          <Text style={s.adultOnlySub}>
            {shown ? t.player.adultOnlyHide : t.player.adultOnlyShow}
          </Text>
        </View>
      </Pressable>
      {shown && <Text style={s.adultOnlyWord}>{word}</Text>}
    </View>
  );
};

const CONFETTI = ['#00c4be', '#d9a520', '#7c4fd0', '#ef6c2e', '#00a39e', '#f4a9b6'];

export const ConfettiBurst: React.FC = () => {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const pieces = useRef(
    Array.from({ length: 14 }).map((_, i) => ({
      anim: new Animated.Value(0),
      xFrac: Math.random(),
      delay: i * 130,
      color: CONFETTI[i % CONFETTI.length],
      size: 9 + (i % 3) * 3,
      spin: Math.random() > 0.5 ? '360deg' : '-360deg',
    })),
  ).current;

  useEffect(() => {
    const anims = pieces.map((p) =>
      Animated.timing(p.anim, {
        toValue: 1, duration: 2400, delay: p.delay,
        easing: Easing.in(Easing.quad), useNativeDriver: true,
      }),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [pieces]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: p.xFrac * Math.max(200, screenW - 40), top: -40,
            width: p.size, height: p.size, backgroundColor: p.color, borderRadius: 2,
            opacity: p.anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.anim.interpolate({ inputRange: [0, 1], outputRange: [0, screenH * 0.85] }) },
              { rotate: p.anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.spin] }) },
            ],
          }}
        />
      ))}
    </View>
  );
};
