// ============================================================================
// Valeria+ · Modo aula · 12 Micro-retos cotidianos sin pantalla (0–6)
//
// Tarjetas de 2–3 minutos para 6 rutinas escolares reales, con registro local
// cifrado «Hecho hoy» (`STORAGE_KEYS.aulaMicroRetos`). Sin pantalla para el niño.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Check, Sparkles } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import {
  AULA_MICRO_RUTINAS,
  AulaMicroRetoLogEntry,
  AulaMicroRutina,
  countAulaMicroRetosThisWeek,
  getAulaMicroRetos,
  isAulaMicroRetoDoneToday,
  markAulaMicroRetoDone,
  readAulaMicroRetosLog,
} from './aulaMicroRetos';
import { Chip, DataNotice } from './aulaUi';

export const AulaMicroRetosScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const a = t.aula;
  const [rutina, setRutina] = useState<AulaMicroRutina | 'todas'>('todas');
  const [log, setLog] = useState<AulaMicroRetoLogEntry[]>([]);

  const cargar = useCallback(async () => {
    setLog(await readAulaMicroRetosLog());
  }, []);

  useEffect(() => {
    void cargar();
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation, cargar]);

  const uiLang = getUiLang();
  const cards = useMemo(() => getAulaMicroRetos(uiLang), [uiLang]);
  const visibles = useMemo(
    () => (rutina === 'todas' ? cards : cards.filter((c) => c.rutina === rutina)),
    [cards, rutina],
  );
  const semanaN = useMemo(() => countAulaMicroRetosThisWeek(log), [log]);

  const marcar = async (id: string) => {
    void Haptics.selectionAsync();
    const res = await markAulaMicroRetoDone(id);
    setLog(res.log);
  };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()}
        backLabel={t.common.back}
        kicker={a.kicker}
        title={a.microTitle}
        subtitle={a.microSub}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.weekPill}>
          <Sparkles size={17} color="#005f5b" strokeWidth={2.4} />
          <Text style={s.weekTxt}>{a.microWeekCount(semanaN)}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
          <Chip role="radio" label={a.microAll} on={rutina === 'todas'} onPress={() => setRutina('todas')} />
          {AULA_MICRO_RUTINAS.map((r) => (
            <Chip
              key={r}
              role="radio"
              label={a.microRutinas[r]}
              on={rutina === r}
              onPress={() => setRutina(r)}
            />
          ))}
        </ScrollView>

        {visibles.map((card, i) => {
          const done = isAulaMicroRetoDoneToday(log, card.id);
          return (
            <Animated.View key={card.id} entering={enterAt(i)} style={s.card}>
              <Text style={s.tag}>{a.microRutinas[card.rutina]}</Text>
              <Text style={s.title}>{card.titulo}</Text>
              <Text style={s.line}>
                <Text style={s.lbl}>{`${a.microGoal} `}</Text>
                {card.objetivo}
              </Text>
              <Text style={s.line}>
                <Text style={s.lbl}>{`${a.microDo} `}</Text>
                {card.queHacer}
              </Text>
              <Text style={s.line}>
                <Text style={s.lbl}>{`${a.microAvoid} `}</Text>
                {card.queEvitar}
              </Text>
              <Pressable
                onPress={() => void marcar(card.id)}
                disabled={done}
                accessibilityRole="button"
                accessibilityState={{ disabled: done }}
                style={[s.btn, done && s.btnDone]}
              >
                {done ? <Check size={17} color="#065f46" strokeWidth={3} /> : null}
                <Text style={[s.btnTxt, done && s.btnTxtDone]}>
                  {done ? a.microDoneToday : a.microMarkDone}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}

        <View style={s.noticeWrap}>
          <DataNotice text={a.microDisclaimer} />
        </View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 36, gap: 12 },
  weekPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start',
    backgroundColor: '#e6f9f8', borderColor: '#9ed9d5', borderWidth: 1, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  weekTxt: { fontFamily: FONT.bodyBlack, fontSize: 13.5, color: '#005f5b' },
  filters: { gap: 8, paddingVertical: 4 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8',
    padding: 16, gap: 6,
  },
  tag: {
    alignSelf: 'flex-start', fontFamily: FONT.bodyBlack, fontSize: 11.5, letterSpacing: 0.6,
    textTransform: 'uppercase', color: '#00756f', backgroundColor: '#e6f9f8',
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3,
  },
  title: { fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary, marginTop: 2 },
  line: { fontFamily: FONT.body, fontSize: 14.5, lineHeight: 20, color: V.color.textPrimary },
  lbl: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  btn: {
    marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    minHeight: 44, borderRadius: 14, borderWidth: 1.5, borderColor: '#00756f', backgroundColor: '#ffffff',
    paddingHorizontal: 14,
  },
  btnDone: { borderColor: '#10b981', backgroundColor: '#ecfdf5' },
  btnTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, color: '#005f5b' },
  btnTxtDone: { color: '#065f46' },
  noticeWrap: { marginTop: 8 },
});

export default AulaMicroRetosScreen;
