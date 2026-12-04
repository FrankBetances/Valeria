// ============================================================================
// Valeria+ · Tablero rápido de CAA con clave Fitzgerald (P5 / E2)
//
// 8 pictogramas nucleares (Personas amarillo, Acciones verde, Descriptores
// azul, Espacios/Pausa naranja) para que el niño pueda comunicar una necesidad
// o pausa sin salir de la actividad ni modificar el corpus pregenerado.
// ============================================================================
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BatteryLow, CircleStop, Coffee, HandHelping, PlusCircle, RotateCcw, Smile, User, X,
} from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from './fonts';
import { useT } from '../i18n';
import { speakToChild, stopSpeaking } from '../valeriaVoice';
import { useDebouncedPress, useMotorAccess } from '../valeriaCalmMode';

type CaaKey = 'yo' | 'ayuda' | 'mas' | 'parar' | 'repetir' | 'bien' | 'cansado' | 'descanso';
type IconCmp = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

interface CaaItemSpec {
  readonly key: CaaKey;
  readonly bg: string;
  readonly border: string;
  readonly fg: string;
  readonly Icon: IconCmp;
}

// Clave de color Fitzgerald con contraste AA/AAA sobre tinta oscura.
const ITEMS: readonly CaaItemSpec[] = [
  { key: 'yo',       bg: '#fff3c4', border: '#d97706', fg: '#78350f', Icon: User },
  { key: 'ayuda',    bg: '#fff3c4', border: '#d97706', fg: '#78350f', Icon: HandHelping },
  { key: 'mas',      bg: '#dcfce7', border: '#15803d', fg: '#14532d', Icon: PlusCircle },
  { key: 'parar',    bg: '#dcfce7', border: '#15803d', fg: '#14532d', Icon: CircleStop },
  { key: 'repetir',  bg: '#dcfce7', border: '#15803d', fg: '#14532d', Icon: RotateCcw },
  { key: 'bien',     bg: '#dbeafe', border: '#1d4ed8', fg: '#1e3a8a', Icon: Smile },
  { key: 'cansado',  bg: '#dbeafe', border: '#1d4ed8', fg: '#1e3a8a', Icon: BatteryLow },
  { key: 'descanso', bg: '#ffedd5', border: '#c2410c', fg: '#7c2d12', Icon: Coffee },
];

export const QuickCaaSheet: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const t = useT();
  const caa = t.caa;
  const motor = useMotorAccess();
  const [selected, setSelected] = useState<CaaKey | null>(null);

  const speakTile = useDebouncedPress((key: CaaKey, label: string) => {
    setSelected(key);
    stopSpeaking();
    speakToChild(label);
  });

  const handleClose = () => {
    stopSpeaking();
    setSelected(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={s.backdrop}>
        <View style={s.card}>
          <View style={s.head}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{caa.title}</Text>
              <Text style={s.sub}>{caa.sub}</Text>
            </View>
            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel={t.common.close}
              style={s.closeBtn}
            >
              <X size={22} color="#0b1220" strokeWidth={2.6} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
            {ITEMS.map((item) => {
              const label = caa.words[item.key];
              const isSelected = selected === item.key;
              const Icon = item.Icon;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => speakTile(item.key, label)}
                  accessibilityRole="button"
                  accessibilityLabel={caa.tileA11y(label)}
                  style={[
                    s.tile,
                    motor && s.tileMotor,
                    { backgroundColor: item.bg, borderColor: isSelected ? '#0b1220' : item.border },
                    isSelected && s.tileOn,
                  ]}
                >
                  <Icon size={motor ? 34 : 28} color={item.fg} strokeWidth={2.4} />
                  <Text style={[s.tileTxt, { color: item.fg }]} numberOfLines={2}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 32, 0.56)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#e3dccf',
    padding: 18,
    maxHeight: '82%',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  title: { fontFamily: FONT.display, fontSize: 20, lineHeight: 25, color: V.color.textPrimary },
  sub: { fontFamily: FONT.bodyBold, fontSize: 13, lineHeight: 18, color: V.color.textSecondary, marginTop: 2 },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 6,
  },
  tile: {
    width: '47%',
    minHeight: 74,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tileMotor: {
    minHeight: 88,
    padding: 14,
  },
  tileOn: {
    borderBottomWidth: 2,
    transform: [{ translateY: 2 }],
  },
  tileTxt: { fontFamily: FONT.display, fontSize: 17, textAlign: 'center' },
});

export default QuickCaaSheet;
