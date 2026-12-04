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
import { CalendarCheck, CalendarDays, Check, ChevronRight, Play } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { enterAt } from '../ui/motion';
import { useT } from '../i18n';
import type { ThisWeek } from '../valeriaFollowUp';
import { INK, TEAL, fmtYmd } from './carteraUi';

const MAX_ROWS = 8;

export const EstaSemanaCard: React.FC<{ data: ThisWeek; onPress: () => void; onStartToday?: () => void }> = ({
  data, onPress, onStartToday,
}) => {
  const t = useT();
  const c = t.cartera;
  const rows = data.rows.slice(0, MAX_ROWS);
  const more = data.rows.length - rows.length;
  return (
    <Reanimated.View entering={enterAt(0)} style={s.wrap}>
      <View style={s.card}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${c.thisWeekTitle}. ${c.thisWeekA11y}`} style={s.innerPress}>
          <View style={s.head}>
            <View style={s.icon}><CalendarCheck size={20} color={INK} strokeWidth={2.4} /></View>
            <Text style={s.title} numberOfLines={2}>{c.thisWeekTitle}</Text>
            <ChevronRight size={22} color="#6b7280" strokeWidth={2.4} />
          </View>

          {/* Un módulo por pastilla: hechas de pautadas. Compacto a propósito: los bloques de siempre siguen a la vista. */}
          <View style={s.chips}>
            {rows.map((r) => {
              const full = r.done >= r.planned;
              return (
                <View
                  key={r.area} style={[s.chip, full ? s.chipFull : r.done > 0 ? s.chipPart : null]}
                  accessible accessibilityLabel={`${t.followUp.areas[r.area]}: ${c.doneOf(r.done, r.planned)}`}
                >
                  {full && <Check size={14} color="#0a7d54" strokeWidth={3} />}
                  <Text style={s.chipArea} numberOfLines={2}>{t.followUp.areas[r.area]}</Text>
                  <Text style={[s.chipNum, full && s.chipNumFull]}>{`${r.done}/${r.planned}`}</Text>
                </View>
              );
            })}
            {more > 0 && <Text style={s.more}>{c.thisWeekMore(more)}</Text>}
          </View>

          {!!data.note && (
            <Text style={s.noteTxt} numberOfLines={2}>
              <Text style={s.noteWho}>{`${data.note.author}: `}</Text>
              {data.note.text}
            </Text>
          )}
          {!!data.review && (
            <View style={s.review}>
              <CalendarDays size={16} color={TEAL} strokeWidth={2.4} />
              <Text style={s.reviewTxt}>{c.thisWeekReview(fmtYmd(data.review))}</Text>
            </View>
          )}
        </Pressable>

        {!!onStartToday && (
          <Pressable
            onPress={onStartToday}
            accessibilityRole="button"
            accessibilityLabel={t.homeRoutine.title}
            style={s.todayBtn}
          >
            <Play size={16} color={INK} fill={INK} strokeWidth={2} />
            <Text style={s.todayBtnTxt}>{`${t.homeRoutine.title} (${t.homeRoutine.tabs.today})`}</Text>
          </Pressable>
        )}
      </View>
    </Reanimated.View>
  );
};

const s = StyleSheet.create({
  wrap: { marginBottom: 0 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1.5, borderColor: '#9ed9d5', padding: 14, gap: 10, ...V.shadow.card,
  },
  innerPress: { gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#00c4bd', alignItems: 'center', justifyContent: 'center' },
  title: { flexShrink: 1, flexGrow: 1, flexBasis: 0, fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%', borderRadius: 16, borderWidth: 1.5,
    borderColor: '#cfd8d6', backgroundColor: '#ffffff', paddingHorizontal: 10, paddingVertical: 5,
  },
  chipPart: { borderColor: '#9ed9d5', backgroundColor: '#e6f9f8' },
  chipFull: { borderColor: '#9fd8b9', backgroundColor: '#e7f7ee' },
  chipArea: { flexShrink: 1, fontFamily: FONT.bodyBlack, fontSize: 13.5, lineHeight: 18, color: V.color.textPrimary },
  chipNum: { fontFamily: FONT.display, fontSize: 14, color: '#4b5563' },
  chipNumFull: { color: '#0a7d54' },
  more: { fontFamily: FONT.bodyBold, fontSize: 13.5, color: V.color.textSecondary },
  noteWho: { fontFamily: FONT.bodyBlack, color: '#8a4b00' },
  noteTxt: { fontFamily: FONT.bodyBold, fontSize: 13.5, lineHeight: 18, color: V.color.textPrimary },
  review: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reviewTxt: { fontFamily: FONT.bodyBlack, fontSize: 13.5, color: '#005f5b' },
  todayBtn: {
    minHeight: 46, borderRadius: 16, backgroundColor: '#00c4bd', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8, paddingHorizontal: 14,
  },
  todayBtnTxt: { fontFamily: FONT.display, fontSize: 15.5, color: INK, flexShrink: 1, textAlign: 'center' },
});

export default EstaSemanaCard;
