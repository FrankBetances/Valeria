// ============================================================================
// Valeria+ · Tarjeta «Esta semana te toca» del Hub de la familia
//
// Solo existe si el profesional ha mandado una pauta (un pase). Cada módulo
// pautado con lo hecho frente a lo pautado, la nota del profesional (dos
// líneas) y la fecha de revisión. Un toque abre Seguimiento. Va como una pieza
// más del encabezado de la lista: no desplaza ni esconde ningún bloque.
// ============================================================================
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated from 'react-native-reanimated';
import { CalendarCheck, CalendarDays, Check, ChevronRight } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { enterAt } from '../ui/motion';
import { useT } from '../i18n';
import type { ThisWeek } from '../valeriaFollowUp';
import { INK, TEAL, fmtYmd } from './carteraUi';

const MAX_ROWS = 5;

export const EstaSemanaCard: React.FC<{ data: ThisWeek; onPress: () => void }> = ({ data, onPress }) => {
  const t = useT();
  const c = t.cartera;
  const rows = data.rows.slice(0, MAX_ROWS);
  const more = data.rows.length - rows.length;
  return (
    <Reanimated.View entering={enterAt(0)} style={s.wrap}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${c.thisWeekTitle}. ${c.thisWeekA11y}`} style={s.card}>
        <View style={s.head}>
          <View style={s.icon}><CalendarCheck size={22} color={INK} strokeWidth={2.4} /></View>
          <Text style={s.title} numberOfLines={2}>{c.thisWeekTitle}</Text>
          <ChevronRight size={22} color="#6b7280" strokeWidth={2.4} />
        </View>

        {rows.map((r) => {
          const full = r.done >= r.planned;
          const pct = Math.min(100, Math.round((100 * r.done) / Math.max(1, r.planned)));
          return (
            <View key={r.area} style={s.row} accessible accessibilityLabel={`${t.followUp.areas[r.area]}: ${c.doneOf(r.done, r.planned)}`}>
              <Text style={s.area} numberOfLines={1}>{t.followUp.areas[r.area]}</Text>
              <View style={s.track}><View style={[s.fill, { width: `${pct}%` }, full && s.fillFull]} /></View>
              <View style={s.numWrap}>
                {full && <Check size={14} color="#0a7d54" strokeWidth={3} />}
                <Text style={[s.num, full && s.numFull]}>{c.doneOf(r.done, r.planned)}</Text>
              </View>
            </View>
          );
        })}
        {more > 0 && <Text style={s.more}>{c.thisWeekMore(more)}</Text>}

        {!!data.note && (
          <View style={s.note}>
            <Text style={s.noteWho} numberOfLines={1}>{data.note.author}</Text>
            <Text style={s.noteTxt} numberOfLines={2}>{data.note.text}</Text>
          </View>
        )}
        {!!data.review && (
          <View style={s.review}>
            <CalendarDays size={16} color={TEAL} strokeWidth={2.4} />
            <Text style={s.reviewTxt}>{c.thisWeekReview(fmtYmd(data.review))}</Text>
          </View>
        )}
      </Pressable>
    </Reanimated.View>
  );
};

const s = StyleSheet.create({
  wrap: { marginBottom: 0 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1.5, borderColor: '#9ed9d5', padding: 16, gap: 10, ...V.shadow.card,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#00c4bd', alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 1, flexGrow: 1, flexBasis: 0, fontFamily: FONT.display, fontSize: 19, lineHeight: 24, color: V.color.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  area: { flexShrink: 1, flexGrow: 1, flexBasis: 0, fontFamily: FONT.bodyBlack, fontSize: 14.5, color: V.color.textPrimary },
  track: { width: 64, height: 8, borderRadius: 4, backgroundColor: '#e8eeed', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: TEAL },
  fillFull: { backgroundColor: '#0a7d54' },
  numWrap: { flexDirection: 'row', alignItems: 'center', gap: 3, minWidth: 54, justifyContent: 'flex-end' },
  num: { fontFamily: FONT.bodyBlack, fontSize: 13.5, color: V.color.textSecondary },
  numFull: { color: '#0a7d54' },
  more: { fontFamily: FONT.bodyBold, fontSize: 13.5, color: V.color.textSecondary },
  note: { backgroundColor: '#fff8ec', borderRadius: 14, borderWidth: 1, borderColor: '#f0e2c4', padding: 10, gap: 2 },
  noteWho: { fontFamily: FONT.bodyBlack, fontSize: 12.5, color: '#8a4b00' },
  noteTxt: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textPrimary },
  review: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reviewTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#005f5b' },
});

export default EstaSemanaCard;
