// ============================================================================
// Valeria+ · Rutina en casa v2: Práctica de hoy, Micro-retos y Fichas A4 (P8)
//
// Combina en tres pestañas sin ruido ni presión:
//   1. Hoy (5–10 min): 2–3 actividades tomadas de la pauta semanal pendiente
//      (o propuesta suave según edad) con pausa TPR breve en medio.
//   2. Sin pantalla (3 min): 24 micro-retos cotidianos con registro cifrado.
//   3. Fichas A4: HTML autocontenidos listos para imprimir o compartir.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Check, Printer, Play, Sparkles, SunMedium } from 'lucide-react-native';
import { V } from './valeriaTheme';
import { FONT } from './ui/fonts';
import { ScreenHeader } from './ui/ScreenHeader';
import { enterAt } from './ui/motion';
import { Button } from './components/ui/button';
import { Text as UiText } from './components/ui/text';
import { useT, useUiLang } from './i18n';
import { FollowArea, loadThisWeek, ThisWeek } from './valeriaFollowUp';
import { readActivePatient } from './valeriaPatients';
import {
  countMicroRetosThisWeek, getMicroRetos, isMicroRetoDoneToday, markMicroRetoDone,
  MICRO_RETO_MOMENTOS, MicroRetoLogEntry, MicroRetoMomento, readMicroRetosLog,
} from './valeriaHomeMicroChallenges';
import {
  buildMemoramaPrintHtml, buildMontessoriLettersPrintHtml, buildSequencesPrintHtml,
} from './valeriaPrintSheets';

import { ObjetivoCasaCard } from './ValeriaObjetivos/ObjetivoCasaCard';

type TabKey = 'today' | 'micro' | 'print';
type MomentFilter = 'all' | MicroRetoMomento;

interface LaunchTarget {
  area: FollowArea;
  route: string;
  params?: Record<string, any>;
}

const TARGET_FOR_AREA: Record<FollowArea, LaunchTarget> = {
  audicion: { area: 'audicion', route: 'BlockList', params: { block: 'audicion' } },
  lenguaje: { area: 'lenguaje', route: 'BlockList', params: { block: 'lenguaje' } },
  tea: { area: 'tea', route: 'BlockList', params: { block: 'tea' } },
  dislexia: { area: 'dislexia', route: 'BlockList', params: { block: 'dislexia' } },
  pares: { area: 'pares', route: 'MinimalPairs' },
  expansion: { area: 'expansion', route: 'SemanticExpansion' },
  sensorial: { area: 'sensorial', route: 'SensoryBlockList' },
  escritura: { area: 'escritura', route: 'Writing' },
  aventuras: { area: 'aventuras', route: 'AventurasLuaHub' },
  ra: { area: 'ra', route: 'ArCatalog' },
  tpr: { area: 'tpr', route: 'AventurasLuaHub' },
  steam: { area: 'steam', route: 'SteamWorlds' },
  atencion: { area: 'atencion', route: 'BlockList', params: { block: 'atencion' } },
};

function defaultStarterAreas(fecha?: string): FollowArea[] {
  if (!fecha) return ['sensorial', 'aventuras', 'pares'];
  const year = Number(fecha.slice(0, 4));
  const age = Number.isFinite(year) && year > 1990 ? new Date().getFullYear() - year : 5;
  if (age <= 3) return ['sensorial', 'aventuras', 'audicion'];
  if (age >= 6) return ['dislexia', 'escritura', 'pares'];
  return ['aventuras', 'pares', 'expansion'];
}

export const ValeriaHomeRoutineScreen: React.FC<{
  navigation: any;
  route?: { params?: { tab?: TabKey } };
}> = ({ navigation, route }) => {
  const t = useT();
  const h = t.homeRoutine;
  const lang = useUiLang();

  const [tab, setTab] = useState<TabKey>(route?.params?.tab ?? 'today');
  const [thisWeek, setThisWeek] = useState<ThisWeek | null>(null);
  const [patientFecha, setPatientFecha] = useState<string | undefined>(undefined);
  const [microLog, setMicroLog] = useState<MicroRetoLogEntry[]>([]);
  const [moment, setMoment] = useState<MomentFilter>('all');

  useEffect(() => {
    if (route?.params?.tab) setTab(route.params.tab);
  }, [route?.params?.tab]);

  const loadData = useCallback(async () => {
    const [wk, pat, log] = await Promise.all([
      loadThisWeek().catch(() => null),
      readActivePatient().catch(() => null),
      readMicroRetosLog().catch(() => [] as MicroRetoLogEntry[]),
    ]);
    setThisWeek(wk);
    setPatientFecha(pat?.fecha);
    setMicroLog(log);
  }, []);

  useEffect(() => {
    void loadData();
    return navigation.addListener('focus', () => { void loadData(); });
  }, [navigation, loadData]);

  const todaySteps = useMemo(() => {
    if (thisWeek && thisWeek.rows.length > 0) {
      const pending = [...thisWeek.rows]
        .sort((a, b) => (a.done / Math.max(1, a.planned)) - (b.done / Math.max(1, b.planned)));
      const picks = pending.filter((r) => r.done < r.planned).slice(0, 3);
      const chosen = picks.length > 0 ? picks : pending.slice(0, 3);
      return chosen.map((r) => ({ ...TARGET_FOR_AREA[r.area], done: r.done, planned: r.planned }));
    }
    return defaultStarterAreas(patientFecha).map((area) => ({
      ...TARGET_FOR_AREA[area],
      done: undefined as number | undefined,
      planned: undefined as number | undefined,
    }));
  }, [thisWeek, patientFecha]);

  const allMicro = useMemo(() => getMicroRetos(lang), [lang]);
  const visibleMicro = useMemo(
    () => (moment === 'all' ? allMicro : allMicro.filter((m) => m.momento === moment)),
    [allMicro, moment],
  );
  const weekMicroCount = useMemo(() => countMicroRetosThisWeek(microLog), [microLog]);

  const onMarkDone = async (id: string) => {
    const res = await markMicroRetoDone(id);
    if (res.ok) setMicroLog(res.log);
  };

  const onShareSheet = async (title: string, html: string) => {
    await Share.share({ title, message: html });
  };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()}
        backLabel={t.common.back}
        kicker={h.kicker}
        title={h.title}
        subtitle={h.subtitle}
      />

      <View style={s.tabs}>
        {(['today', 'micro', 'print'] as const).map((k) => {
          const on = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[s.tab, on && s.tabOn]}
            >
              <Text style={[s.tabTxt, on && s.tabTxtOn]} numberOfLines={2}>{h.tabs[k]}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'today' && (
          <>
            <ObjetivoCasaCard navigation={navigation} />
            <Animated.View entering={enterAt(0)} style={s.card}>
              <View style={s.rowHead}>
                <View style={s.iconBadge}><SunMedium size={20} color="#0b1220" strokeWidth={2.4} /></View>
                <View style={s.flex1}>
                  <Text style={s.cardTitle}>{thisWeek ? h.todayPlanTitle : h.todayNoPlanTitle}</Text>
                  <Text style={s.muted}>{thisWeek ? h.todayStepsLead : h.todayNoPlanSub}</Text>
                </View>
              </View>
            </Animated.View>

            {todaySteps.map((step, i) => (
              <React.Fragment key={step.area}>
                {i === 1 && (
                  <Animated.View entering={enterAt(i)} style={s.pauseCard}>
                    <Sparkles size={18} color="#005f5b" strokeWidth={2.4} />
                    <View style={s.flex1}>
                      <Text style={s.pauseTitle}>{h.tprPauseTitle}</Text>
                      <Text style={s.muted}>{h.tprPauseBody}</Text>
                    </View>
                  </Animated.View>
                )}
                <Animated.View entering={enterAt(i + 1)} style={s.stepCard}>
                  <View style={s.stepInfo}>
                    <Text style={s.stepNum}>{`${i + 1}.`}</Text>
                    <View style={s.flex1}>
                      <Text style={s.cardTitle}>{t.followUp.areas[step.area]}</Text>
                      {typeof step.planned === 'number' && (
                        <Text style={s.muted}>{t.cartera.doneOf(step.done ?? 0, step.planned)}</Text>
                      )}
                    </View>
                  </View>
                  <Button
                    onPress={() => navigation.navigate(step.route, step.params)}
                    accessibilityLabel={`${h.startStepBtn} ${t.followUp.areas[step.area]}`}
                    className="h-11 rounded-2xl bg-[#00c4bd] px-4"
                  >
                    <Play size={16} color="#0b1220" fill="#0b1220" strokeWidth={2} />
                    <UiText className="text-sm text-[#0b1220]" style={{ fontFamily: FONT.display }}>{h.startStepBtn}</UiText>
                  </Button>
                </Animated.View>
              </React.Fragment>
            ))}

            <Pressable onPress={() => setTab('micro')} accessibilityRole="button" style={s.ghost}>
              <Text style={s.ghostTxt}>{h.openMicroBtn}</Text>
            </Pressable>
          </>
        )}

        {tab === 'micro' && (
          <>
            <View style={s.card}>
              <Text style={s.muted}>{h.microLead}</Text>
              <Text style={s.weekBadge}>{h.microWeekCount(weekMicroCount)}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipsRow}>
              <Pressable
                onPress={() => setMoment('all')}
                accessibilityRole="radio"
                accessibilityState={{ selected: moment === 'all' }}
                style={[s.chip, moment === 'all' && s.chipOn]}
              >
                <Text style={[s.chipTxt, moment === 'all' && s.chipTxtOn]}>{h.microAll}</Text>
              </Pressable>
              {MICRO_RETO_MOMENTOS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMoment(m)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: moment === m }}
                  style={[s.chip, moment === m && s.chipOn]}
                >
                  <Text style={[s.chipTxt, moment === m && s.chipTxtOn]}>{h.microMoments[m]}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {visibleMicro.map((card, i) => {
              const doneToday = isMicroRetoDoneToday(microLog, card.id);
              return (
                <Animated.View key={card.id} entering={enterAt(Math.min(i, 6))} style={s.card}>
                  <View style={s.rowHead}>
                    <Text style={s.momentTag}>{h.microMoments[card.momento]}</Text>
                  </View>
                  <Text style={s.cardTitle}>{card.titulo}</Text>
                  <Text style={s.bodyLine}><Text style={s.boldLbl}>{`${h.microGoalLbl} `}</Text>{card.objetivo}</Text>
                  <Text style={s.bodyLine}><Text style={s.boldLbl}>{`${h.microSayLbl} `}</Text>{card.queDecir}</Text>
                  <Text style={s.avoidLine}><Text style={s.boldLbl}>{`${h.microAvoidLbl} `}</Text>{card.queEvitar}</Text>
                  <Pressable
                    onPress={() => void onMarkDone(card.id)}
                    accessibilityRole="button"
                    accessibilityState={{ checked: doneToday }}
                    style={[s.doneBtn, doneToday && s.doneBtnOn]}
                  >
                    {doneToday && <Check size={17} color="#065f46" strokeWidth={2.8} />}
                    <Text style={[s.doneBtnTxt, doneToday && s.doneBtnTxtOn]}>
                      {doneToday ? h.microDoneBtn : h.microMarkBtn}
                    </Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </>
        )}

        {tab === 'print' && (
          <>
            <View style={s.card}>
              <Text style={s.muted}>{h.printLead}</Text>
            </View>
            {[
              { key: 'mem', title: h.printMemTitle, sub: h.printMemSub, build: () => buildMemoramaPrintHtml(lang) },
              { key: 'seq', title: h.printSeqTitle, sub: h.printSeqSub, build: () => buildSequencesPrintHtml(lang) },
              { key: 'mon', title: h.printMonTitle, sub: h.printMonSub, build: () => buildMontessoriLettersPrintHtml(lang) },
            ].map((item, i) => (
              <Animated.View key={item.key} entering={enterAt(i)} style={s.card}>
                <Text style={s.cardTitle}>{item.title}</Text>
                <Text style={s.muted}>{item.sub}</Text>
                <Pressable
                  onPress={() => void onShareSheet(item.title, item.build())}
                  accessibilityRole="button"
                  style={s.ghost}
                >
                  <Printer size={18} color="#005f5b" strokeWidth={2.4} />
                  <Text style={s.ghostTxt}>{h.printShareBtn}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  flex1: { flex: 1, minWidth: 0, gap: 3 },
  scroll: { padding: 20, paddingBottom: 48, gap: 12 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  tab: {
    flexShrink: 1, flexGrow: 1, flexBasis: 0, minHeight: 46, borderRadius: 23, borderWidth: 1.5,
    borderColor: '#e3dccf', backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
  },
  tabOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  tabTxt: { fontFamily: FONT.bodyBold, fontSize: 13.5, color: V.color.textSecondary, textAlign: 'center' },
  tabTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  card: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8', padding: 16, gap: 8 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBadge: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#00c4bd', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: FONT.display, fontSize: 17.5, lineHeight: 22, color: V.color.textPrimary },
  muted: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary },
  pauseCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#f0fdf9', borderRadius: 18,
    borderWidth: 1.5, borderColor: '#9ed9d5', padding: 14,
  },
  pauseTitle: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  stepCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8', padding: 14,
  },
  stepInfo: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  stepNum: { fontFamily: FONT.display, fontSize: 20, color: '#00756f' },
  ghost: {
    minHeight: 48, borderRadius: 16, borderWidth: 1.5, borderColor: '#00756f', backgroundColor: '#ffffff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14,
  },
  ghostTxt: { flexShrink: 1, textAlign: 'center', fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  weekBadge: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#005f5b' },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#cfd8d6', backgroundColor: '#ffffff',
    paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center',
  },
  chipOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  chipTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textSecondary },
  chipTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  momentTag: {
    alignSelf: 'flex-start', fontFamily: FONT.bodyBlack, fontSize: 12, color: '#005f5b',
    backgroundColor: '#e6f9f8', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3,
  },
  bodyLine: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textPrimary },
  avoidLine: { fontFamily: FONT.bodyBold, fontSize: 13.5, lineHeight: 19, color: '#8a4b00' },
  boldLbl: { fontFamily: FONT.bodyBlack },
  doneBtn: {
    minHeight: 46, borderRadius: 14, borderWidth: 1.5, borderColor: '#cfd8d6', backgroundColor: '#f8fafc',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4,
  },
  doneBtnOn: { borderColor: '#86efac', backgroundColor: '#e7f7ee' },
  doneBtnTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, color: V.color.textPrimary },
  doneBtnTxtOn: { color: '#065f46' },
});

export default ValeriaHomeRoutineScreen;
