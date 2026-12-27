// ============================================================================
// Valeria+ · Modo aula · Seguimiento (P8)
//
// Dos pestañas:
//   · Por alumno: sesiones, actividades y la curva de ayudas (barras apiladas
//     por semana, últimas 8 semanas), la ayuda que más se usa y, en una frase
//     prudente, si va a menos frente al mes anterior. Más una nota para casa.
//   · Por grupo: actividades con más «Logrado» y alumnos sin registro en 7 días.
// Todo sale de los registros del docente (`aulaStore`) y del juego de cada
// alumno (`loadStudentGame`). Sin registros, un estado vacío que explica de
// dónde nacen y lleva a preparar una sesión.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { BarChart } from 'react-native-gifted-charts';
import { FileText, Plus, QrCode, Send, Share2 } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { CatPixel } from '../ValeriaCatPixel';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { ValeriaQRCode } from '../ValeriaQRCode';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import { tituloDeRegistro } from '../ValeriaObjetivos';
import { levelFor, loadStudentGame } from '../valeriaGamification';
import { apoyosToBitmask } from '../valeriaApoyosCodec';
import {
  AULA_ENTORNOS,
  type AulaEntorno,
  type AulaReturnPeriod,
  encodeAulaReturnCode,
  mapTendenciaToWire,
} from '../valeriaAulaReturnCodec';
import type { Alumno, Registro } from './aulaTypes';
import { buildAulaCatalog } from './aulaCatalog';
import { readAlumnos, readRegistros } from './aulaStore';
import { ActIcon, Avatar, Chip, SectionTitle, sinRegistroReciente } from './aulaUi';
import {
  actividadesTop, actividadesTrabajadas, ayudaPrincipal, curvaAyudas, desdeCurva, diasSinRegistro, fechaCorta,
  inicioSemana, masSemanas, porcentaje, resumen, tendenciaAyuda,
} from './aulaSeguimiento';

/** Colores de la curva: ≥ 5:1 sobre blanco (AA para gráficos es 3:1) y de tono distinto. */
export const COLOR_LOGRADO = '#00756f';
export const COLOR_AYUDA = '#b45309';
export const COLOR_NO = '#6d28d9';
const INK = '#0b1220';

type Params = { pid?: string; tab?: 'alumno' | 'grupo' };

export const AulaSeguimientoScreen: React.FC<{ navigation: any; route?: { params?: Params } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const params = route?.params;
  const { width } = useWindowDimensions();

  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [regs, setRegs] = useState<Registro[]>([]);
  const [cargado, setCargado] = useState(false);
  const [tab, setTab] = useState<'alumno' | 'grupo'>(params?.tab ?? 'alumno');
  const [pid, setPid] = useState<string | undefined>(params?.pid);
  const [juego, setJuego] = useState<{ nivel: number; xp: number } | null>(null);
  const [aviso, setAviso] = useState('');
  const [ahora, setAhora] = useState(() => Date.now());
  const [retPeriod, setRetPeriod] = useState<AulaReturnPeriod>('4w');
  const [retEntorno, setRetEntorno] = useState<AulaEntorno | undefined>(undefined);
  const [retBox, setRetBox] = useState<{ code: string; qrOk: boolean } | null>(null);
  const [retErr, setRetErr] = useState('');
  // El código de retorno es de UN alumno: al cambiar de alumno (chip, lista o recarga) se retira.
  useEffect(() => { setRetBox(null); setRetErr(''); }, [pid]);

  const catalogo = useMemo(() => buildAulaCatalog(getUiLang()), [t]);
  const porId = useMemo(() => new Map(catalogo.map((x) => [x.id, x])), [catalogo]);

  const cargar = useCallback(async () => {
    const [al, re] = await Promise.all([readAlumnos(), readRegistros()]);
    setAlumnos(al); setRegs(re); setAhora(Date.now()); setCargado(true);
    setPid((p) => (p && al.some((x) => x.pid === p) ? p : al[0]?.pid));
  }, []);

  useEffect(() => {
    void cargar();
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation, cargar]);

  const alumno = alumnos.find((x) => x.pid === pid);

  useEffect(() => {
    let vivo = true;
    setJuego(null);
    if (!alumno) return;
    void loadStudentGame(alumno.pid).then((g) => { if (vivo) setJuego({ nivel: levelFor(g.xp), xp: g.xp }); }).catch(() => {});
    return () => { vivo = false; };
  }, [alumno?.pid]);

  const tituloDe = (id: string): string => porId.get(id)?.titulo ?? tituloDeRegistro(id, getUiLang()) ?? id;

  // ── Cabecera y pestañas ───────────────────────────────────────────────────
  const cabecera = (
    <>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={a.segTitle} subtitle={a.segSub}
      />
      <View style={s.tabs} accessibilityRole="tablist">
        {(['alumno', 'grupo'] as const).map((k) => (
          <Pressable
            key={k} onPress={() => { void Haptics.selectionAsync(); setTab(k); }}
            accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
            style={[s.tab, tab === k && s.tabOn]}
          >
            <Text style={[s.tabTxt, tab === k && s.tabTxtOn]} numberOfLines={1}>{k === 'alumno' ? a.segTabAlumno : a.segTabGrupo}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  if (cargado && alumnos.length === 0) {
    return (
      <View style={s.flex}>
        {cabecera}
        <View style={s.scroll}>
          <View style={s.card}>
            <Text style={s.cardTxt}>{a.segNoStudents}</Text>
            <View style={s.gap}>
              <Button onPress={() => navigation.navigate('AulaAlumno')} accessibilityLabel={a.alumnosAdd} className="h-12 rounded-2xl bg-[#00c4bd]">
                <Plus size={20} color={INK} strokeWidth={3} />
                <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.alumnosAdd}</UiText>
              </Button>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // ── Datos de la pestaña «Por alumno» ──────────────────────────────────────
  const desde8 = desdeCurva(ahora);
  const desde4 = masSemanas(inicioSemana(ahora), -3);
  const hasta = masSemanas(inicioSemana(ahora), 1);
  const propios = regs.filter((r) => r.pid === pid);
  const curva = curvaAyudas(regs, pid, ahora);
  const res8 = resumen(regs, pid, desde8, hasta);
  const res4 = resumen(regs, pid, desde4, hasta);
  const ayuda = ayudaPrincipal(regs, pid, desde8, hasta);
  const tend = tendenciaAyuda(regs, pid, ahora);
  const estaSemana = actividadesTrabajadas(regs, pid, inicioSemana(ahora), hasta);

  // ── Gráfica ───────────────────────────────────────────────────────────────
  const interior = width - 40 - 32; // margen de la pantalla y relleno de la tarjeta
  const ejeY = 30;
  const hueco = (interior - ejeY - 16) / curva.length;
  const barWidth = Math.max(16, Math.min(28, Math.floor(hueco * 0.62)));
  const spacing = Math.max(4, hueco - barWidth);
  const maxTotal = Math.max(0, ...curva.map((w) => w.total));
  const maxValue = Math.max(4, Math.ceil(maxTotal / 4) * 4);
  const cadaDos = hueco < 38;
  const stackData = curva.map((w, i) => ({
    label: cadaDos && (curva.length - 1 - i) % 2 === 1 ? '' : fechaCorta(w.inicio),
    labelWidth: hueco,
    stacks: w.total === 0
      ? [{ value: 0, color: 'transparent' }]
      : [
        { value: w.logrado, color: COLOR_LOGRADO, marginBottom: 2 },
        { value: w.conAyuda, color: COLOR_AYUDA, marginBottom: 2 },
        { value: w.noLogrado, color: COLOR_NO, marginBottom: 2 },
      ].filter((x) => x.value > 0),
  }));
  const chartA11y = `${a.segCurveTitle}. ${curva.filter((w) => w.total > 0).map((w) => a.segWeekA11y(fechaCorta(w.inicio), w.logrado, w.conAyuda, w.noLogrado)).join(' ')}`;

  const leyenda: { label: string; color: string; n: number }[] = [
    { label: a.resLogrado, color: COLOR_LOGRADO, n: res8.logrado },
    { label: a.resConAyuda, color: COLOR_AYUDA, n: res8.conAyuda },
    { label: a.resNoLogrado, color: COLOR_NO, n: res8.noLogrado },
  ];

  const frase = tend.tendencia === 'menos' ? a.trendLess : tend.tendencia === 'mas' ? a.trendMore
    : tend.tendencia === 'igual' ? a.trendSame : a.trendFew;

  const generarCodigoAula = () => {
    setRetErr('');
    if (!alumno) return;
    const inicio = retPeriod === '8w' ? desde8 : desde4;
    const resSel = retPeriod === '8w' ? res8 : res4;
    if (resSel.actividades === 0) {
      setRetBox(null);
      setRetErr(a.returnNoData);
      return;
    }
    const aySel = ayudaPrincipal(regs, pid, inicio, hasta);
    const hoyStr = new Date(ahora).toISOString().slice(0, 10);
    const enc = encodeAulaReturnCode({
      cutoff: hoyStr,
      period: retPeriod,
      sesiones: resSel.sesiones,
      actividades: resSel.actividades,
      logrado: resSel.logrado,
      conAyuda: resSel.conAyuda,
      noLogrado: resSel.noLogrado,
      ayuda: aySel?.ayuda ?? 'none',
      tendencia: mapTendenciaToWire(tend.tendencia),
      apoyosMask: apoyosToBitmask(alumno.apoyos),
      ...(retEntorno ? { entorno: retEntorno } : {}),
    });
    setRetBox({ code: enc.code, qrOk: enc.qrOk });
  };

  const compartirNota = async () => {
    if (!alumno || estaSemana.length === 0) return;
    setAviso('');
    try {
      await Share.share({
        title: a.reportShareTitle,
        message: a.homeText(alumno.alias, estaSemana.map((x) => tituloDe(x.actividadId)).join(', ')),
      });
    } catch (e) { setAviso(a.reportShareFail); }
  };

  const abrirInforme = (p?: string) => navigation.navigate('AulaInforme', { pid: p });

  // ── Vistas ────────────────────────────────────────────────────────────────
  const vacioAlumno = (
    <Animated.View entering={enterAt(1)} style={s.card}>
      <View style={s.emptyHead}>
        <View style={s.luaBubble}><CatPixel size={48} pose="head" /></View>
        <Text style={s.emptyTitle}>{a.segEmptyTitle}</Text>
      </View>
      <Text style={s.cardTxt}>{a.segEmptyBody}</Text>
      <View style={s.gap}>
        <Button onPress={() => navigation.navigate('AulaPlan')} accessibilityLabel={a.segEmptyBtn} className="h-12 rounded-2xl bg-[#00c4bd]">
          <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.segEmptyBtn}</UiText>
        </Button>
      </View>
    </Animated.View>
  );

  const panelAlumno = (
    <>
      <SectionTitle>{a.segPickAlumno}</SectionTitle>
      <View style={s.wrap}>
        {alumnos.map((al) => (
          <Chip
            key={al.pid} role="radio" label={al.alias} on={al.pid === pid} onPress={() => { void Haptics.selectionAsync(); setPid(al.pid); setAviso(''); }}
            leading={<Avatar avatar={al.avatar} size={26} />}
          />
        ))}
      </View>

      {propios.length === 0 ? vacioAlumno : (
        <>
          <Animated.View entering={enterAt(0)} style={s.stats}>
            {[
              { k: a.segStatSesiones, v: res8.sesiones },
              { k: a.segStatActividades, v: res8.actividades },
              { k: a.segStatLogrados, v: res8.logrado },
            ].map((x) => (
              <View key={x.k} style={s.stat} accessible accessibilityLabel={`${x.k}: ${x.v}`}>
                <Text style={s.statV}>{x.v}</Text>
                <Text style={s.statK} numberOfLines={2}>{x.k}</Text>
              </View>
            ))}
          </Animated.View>
          {!!juego && <Text style={s.game}>{a.segGameLine(juego.nivel, juego.xp)}</Text>}

          <Animated.View entering={enterAt(1)} style={[s.card, s.gapCard]}>
            <Text style={s.cardTitle}>{a.segCurveTitle}</Text>
            <Text style={s.cardSub}>{a.segCurveSub}</Text>
            <View style={s.chart} accessible accessibilityRole="image" accessibilityLabel={chartA11y}>
              <BarChart
                stackData={stackData}
                barWidth={barWidth} spacing={spacing} initialSpacing={6} endSpacing={0}
                maxValue={maxValue} noOfSections={4} height={150} width={Math.floor(interior - ejeY - 4)} yAxisLabelWidth={ejeY}
                yAxisThickness={0} xAxisThickness={1} xAxisColor={V.color.border} rulesColor={V.color.border}
                yAxisTextStyle={{ color: V.color.textSecondary, fontSize: 11 }}
                xAxisLabelTextStyle={{ color: V.color.textSecondary, fontSize: 11 }}
                disableScroll isAnimated={false} disablePress
              />
            </View>
            <View style={s.legend}>
              {leyenda.map((l) => (
                <View key={l.label} style={s.legendItem}>
                  <View style={[s.swatch, { backgroundColor: l.color }]} />
                  <Text style={s.legendTxt}>{`${l.label} · ${l.n}`}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View entering={enterAt(2)} style={[s.card, s.gapCard]}>
            <Text style={s.cardTitle}>{a.segHelpTitle}</Text>
            <Text style={s.big}>{ayuda ? a.segHelpTop(a.ayudas[ayuda.ayuda], ayuda.n) : a.segHelpNone}</Text>
            <View style={s.rule} />
            <Text style={s.cardTitle}>{a.segTrendTitle}</Text>
            <Text style={[s.big, tend.tendencia === 'pocos' && s.bigMuted]}>{frase}</Text>
            {tend.tendencia !== 'pocos' && <Text style={s.cardSub}>{a.trendDetail(porcentaje(tend.reciente), porcentaje(tend.previa))}</Text>}
            <Text style={s.cardSub}>{a.trendNote}</Text>
          </Animated.View>

          <Animated.View entering={enterAt(3)} style={[s.card, s.gapCard]}>
            <View style={s.rowHead}>
              <Send size={20} color={COLOR_LOGRADO} strokeWidth={2.4} />
              <Text style={s.cardTitle}>{a.homeTitle}</Text>
            </View>
            <Text style={s.cardSub}>{a.homeSub}</Text>
            {estaSemana.length === 0 ? <Text style={s.cardTxt}>{a.homeNone}</Text> : (
              <>
                <Text style={s.preview}>{alumno ? a.homeText(alumno.alias, estaSemana.map((x) => tituloDe(x.actividadId)).join(', ')) : ''}</Text>
                <View style={s.gap}>
                  <Button variant="outline" onPress={() => void compartirNota()} accessibilityLabel={a.homeBtn} className="h-12 rounded-2xl border-[#00756f] bg-white">
                    <Send size={18} color="#00756f" strokeWidth={2.4} />
                    <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.homeBtn}</UiText>
                  </Button>
                </View>
              </>
            )}
            {!!aviso && <Text style={s.aviso} role="alert">{aviso}</Text>}
          </Animated.View>

          <Animated.View entering={enterAt(4)} style={[s.card, s.gapCard]}>
            <View style={s.rowHead}>
              <QrCode size={20} color={COLOR_LOGRADO} strokeWidth={2.4} />
              <Text style={s.cardTitle}>{a.returnCardTitle}</Text>
            </View>
            <Text style={s.cardSub}>{a.returnCardSub}</Text>
            <View style={[s.wrap, s.gap]}>
              <Chip role="radio" label={a.returnPeriod4w} on={retPeriod === '4w'} onPress={() => { setRetPeriod('4w'); setRetBox(null); }} />
              <Chip role="radio" label={a.returnPeriod8w} on={retPeriod === '8w'} onPress={() => { setRetPeriod('8w'); setRetBox(null); }} />
            </View>
            <Text style={[s.cardSub, { marginTop: 10 }]}>{a.returnEnvLabel}</Text>
            <View style={[s.wrap, { marginTop: 6 }]}>
              <Chip role="radio" label={a.returnEnvNone} on={!retEntorno} onPress={() => { setRetEntorno(undefined); setRetBox(null); }} />
              {AULA_ENTORNOS.map((env) => (
                <Chip key={env} role="radio" label={a.returnEnvs[env]} on={retEntorno === env} onPress={() => { setRetEntorno(env); setRetBox(null); }} />
              ))}
            </View>
            <View style={s.gap}>
              <Button variant="outline" onPress={generarCodigoAula} accessibilityLabel={a.returnGenBtn} className="h-12 rounded-2xl border-[#00756f] bg-white">
                <QrCode size={18} color="#00756f" strokeWidth={2.4} />
                <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.returnGenBtn}</UiText>
              </Button>
            </View>
            {!!retErr && <Text style={s.aviso} role="alert">{retErr}</Text>}
            {retBox && (
              <View style={s.retBox}>
                {retBox.qrOk && <View style={s.retQr}><ValeriaQRCode value={retBox.code} size={210} /></View>}
                {!retBox.qrOk && <Text style={s.aviso}>{a.returnTooLong}</Text>}
                <Button onPress={() => void Share.share({ title: a.returnCardTitle, message: retBox.code })} accessibilityLabel={a.returnShareBtn} className="h-12 rounded-2xl bg-[#00c4bd]">
                  <Share2 size={18} color={INK} strokeWidth={2.4} />
                  <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.returnShareBtn}</UiText>
                </Button>
              </View>
            )}
            <Text style={s.zeroPii}>{a.returnZeroPiiNote}</Text>
          </Animated.View>
        </>
      )}

      <View style={s.gapBig}>
        <Button onPress={() => abrirInforme(pid)} accessibilityLabel={a.segReportBtnA11y} className="h-12 rounded-2xl bg-[#00c4bd]">
          <FileText size={20} color={INK} strokeWidth={2.4} />
          <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.segReportBtn}</UiText>
        </Button>
      </View>
    </>
  );

  // ── Datos de la pestaña «Por grupo» ───────────────────────────────────────
  const top = actividadesTop(regs, desde8, hasta, 5);
  const maxTop = Math.max(1, ...top.map((x) => x.logrados));
  const parados = alumnos.filter((al) => sinRegistroReciente(al, regs, ahora));

  const panelGrupo = (
    <>
      <Animated.View entering={enterAt(0)} style={[s.card, s.gapCard]}>
        <Text style={s.cardTitle}>{a.segTopTitle}</Text>
        <Text style={s.cardSub}>{a.segTopSub}</Text>
        {top.length === 0 ? <Text style={s.cardTxt}>{a.segTopNone}</Text> : top.map((x) => {
          const info = porId.get(x.actividadId);
          return (
            <View key={x.actividadId} style={s.topRow} accessible accessibilityLabel={`${tituloDe(x.actividadId)}: ${a.segTopCount(x.logrados)}`}>
              <View style={s.topIcon}>
                <ActIcon tipo={info?.tipo ?? 'aventura'} ref_={info?.ref ?? x.actividadId} icono={info?.icono ?? 'tip'} color="#00756f" size={22} />
              </View>
              <View style={s.topBody}>
                <Text style={s.topTitle} numberOfLines={2}>{tituloDe(x.actividadId)}</Text>
                <View style={s.track}><View style={[s.fill, { width: `${Math.round((x.logrados / maxTop) * 100)}%` }]} /></View>
              </View>
              <Text style={s.topN}>{x.logrados}</Text>
            </View>
          );
        })}
      </Animated.View>

      <Animated.View entering={enterAt(1)} style={[s.card, s.gapCard]}>
        <Text style={s.cardTitle}>{a.segStaleTitle}</Text>
        {parados.length === 0 ? <Text style={s.cardTxt}>{a.segStaleNone}</Text> : parados.map((al) => {
          const dias = diasSinRegistro(regs, al.pid, ahora);
          return (
            <Pressable
              key={al.pid} onPress={() => { setPid(al.pid); setTab('alumno'); }} accessibilityRole="button"
              accessibilityLabel={`${al.alias}. ${dias === null ? a.segStaleNever : a.segStaleDays(dias)}`} style={s.staleRow}
            >
              <Avatar avatar={al.avatar} size={40} />
              <View style={s.topBody}>
                <Text style={s.topTitle} numberOfLines={1}>{al.alias}</Text>
                <Text style={s.staleTxt}>{dias === null ? a.segStaleNever : a.segStaleDays(dias)}</Text>
              </View>
            </Pressable>
          );
        })}
      </Animated.View>

      <View style={s.gapBig}>
        <Button onPress={() => abrirInforme(undefined)} accessibilityLabel={a.segReportBtnA11y} className="h-12 rounded-2xl bg-[#00c4bd]">
          <FileText size={20} color={INK} strokeWidth={2.4} />
          <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.segReportBtn}</UiText>
        </Button>
      </View>
    </>
  );

  return (
    <View style={s.flex}>
      {cabecera}
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {tab === 'alumno' ? panelAlumno : panelGrupo}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 36 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 14 },
  tab: {
    flexShrink: 1, flexGrow: 1, flexBasis: 0, minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 12, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e3dccf',
  },
  tabOn: { backgroundColor: '#e6f9f8', borderColor: '#00756f' },
  tabTxt: { fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textSecondary },
  tabTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap: { marginTop: 12 },
  gapBig: { marginTop: 22 },
  gapCard: { marginTop: 14 },

  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16, marginTop: 14 },
  cardTitle: { fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  cardSub: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary, marginTop: 4 },
  cardTxt: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary },
  big: { fontFamily: FONT.display, fontSize: 21, lineHeight: 27, color: V.color.textPrimary, marginTop: 6 },
  bigMuted: { fontFamily: FONT.bodyBold, fontSize: 16, lineHeight: 22, color: V.color.textSecondary },
  rule: { height: 1, backgroundColor: '#ece5d8', marginVertical: 14 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  emptyTitle: { flexShrink: 1, fontFamily: FONT.display, fontSize: 22, lineHeight: 27, color: V.color.textPrimary },
  luaBubble: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  aviso: { fontFamily: FONT.bodyBold, fontSize: 14, color: '#b91c1c', marginTop: 10 },
  preview: {
    fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: V.color.textPrimary, marginTop: 10,
    backgroundColor: '#f6f9f8', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#dbe4e2',
  },
  retBox: { marginTop: 12, backgroundColor: '#f6f9f8', borderRadius: 16, borderWidth: 1, borderColor: '#dbe4e2', padding: 12, gap: 10 },
  retQr: { alignItems: 'center' },
  zeroPii: { fontFamily: FONT.bodyBold, fontSize: 12.5, lineHeight: 17, color: '#5b7574', marginTop: 10 },

  stats: { flexDirection: 'row', gap: 10, marginTop: 16 },
  stat: {
    flexShrink: 1, flexGrow: 1, flexBasis: 0, backgroundColor: '#ffffff', borderRadius: 18, borderWidth: 1, borderColor: '#ece5d8',
    paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center',
  },
  statV: { fontFamily: FONT.display, fontSize: 30, lineHeight: 34, color: V.color.textPrimary },
  statK: { fontFamily: FONT.bodyBold, fontSize: 13, lineHeight: 17, color: V.color.textSecondary, marginTop: 2, maxWidth: '100%', textAlign: 'center' },
  game: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textSecondary, marginTop: 10, marginLeft: 4 },

  chart: { marginTop: 14, marginLeft: -4, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  legendTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textPrimary },

  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  topIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  topBody: { flexShrink: 1, flexGrow: 1, flexBasis: 0 },
  topTitle: { fontFamily: FONT.bodyBlack, fontSize: 15, lineHeight: 20, color: V.color.textPrimary },
  track: { height: 8, borderRadius: 4, backgroundColor: '#e8eeed', marginTop: 6, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: COLOR_LOGRADO },
  topN: { fontFamily: FONT.display, fontSize: 22, color: V.color.textPrimary, minWidth: 28, textAlign: 'right' },
  staleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 10 },
  staleTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: '#9a3412', marginTop: 2 },
});

export default AulaSeguimientoScreen;
