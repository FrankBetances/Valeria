// ============================================================================
// Valeria+ · Modo aula · Informe del periodo (P8)
//
// El docente elige de quién (un alumno o todo el grupo) y el periodo (4 u 8
// semanas). La pantalla enseña el texto —alias, actividades y resumen de
// ayudas, sin datos clínicos—, lo comparte con la hoja del sistema
// (`Share.share`) y ofrece un QR corto (≤ `MAX_QR_CHARS`) con `ValeriaQRCode`.
// Sin PDF ni servidor: el informe sale solo por donde el docente decida.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { FileText, Home, Send } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { ValeriaQRCode } from '../ValeriaQRCode';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import { tituloDeRegistro } from '../ValeriaObjetivos';
import type { Alumno, Registro } from './aulaTypes';
import { buildAulaCatalog } from './aulaCatalog';
import { readAlumnos, readAulaNombre, readRegistros } from './aulaStore';
import { Avatar, Chip, SectionTitle } from './aulaUi';
import {
  actividadesTrabajadas, ayudaPrincipal, htmlInformeAula, inicioSemana, masSemanas, resumen,
  textoInforme, textoPropuestaCasa, textoQr, type InformeAlumno, type InformeDatos,
} from './aulaSeguimiento';

type Params = { pid?: string };

export const AulaInformeScreen: React.FC<{ navigation: any; route?: { params?: Params } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const { width } = useWindowDimensions();

  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [regs, setRegs] = useState<Registro[]>([]);
  const [aula, setAula] = useState('');
  const [pid, setPid] = useState<string | undefined>(route?.params?.pid);
  const [semanas, setSemanas] = useState<4 | 8>(4);
  const [aviso, setAviso] = useState('');
  const [ahora, setAhora] = useState(() => Date.now());

  const catalogo = useMemo(() => buildAulaCatalog(getUiLang()), [t]);
  const porId = useMemo(() => new Map(catalogo.map((x) => [x.id, x.titulo])), [catalogo]);

  const cargar = useCallback(async () => {
    const [al, re, no] = await Promise.all([readAlumnos(), readRegistros(), readAulaNombre()]);
    setAlumnos(al); setRegs(re); setAula(no); setAhora(Date.now());
    setPid((p) => (p && al.some((x) => x.pid === p) ? p : undefined));
  }, []);
  useEffect(() => {
    void cargar();
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation, cargar]);

  const hasta = masSemanas(inicioSemana(ahora), 1);
  const desde = masSemanas(inicioSemana(ahora), -(semanas - 1));
  const elegidos = pid ? alumnos.filter((x) => x.pid === pid) : alumnos;

  const datos: InformeDatos = useMemo(() => ({
    aula: aula || a.hubTitleDefault,
    desde, hasta: ahora,
    alumnos: elegidos.map((al): InformeAlumno => {
      const ay = ayudaPrincipal(regs, al.pid, desde, hasta);
      return {
        alias: al.alias,
        resumen: resumen(regs, al.pid, desde, hasta),
        ayuda: ay ? { nombre: a.ayudas[ay.ayuda], n: ay.n } : null,
        actividades: actividadesTrabajadas(regs, al.pid, desde, hasta).map((x) => porId.get(x.actividadId) ?? tituloDeRegistro(x.actividadId, getUiLang()) ?? x.actividadId),
      };
    }),
  }), [aula, desde, hasta, ahora, elegidos, regs, a, porId]);

  const hayRegistros = datos.alumnos.some((x) => x.resumen.actividades > 0);
  const texto = textoInforme(a, datos);
  const qr = textoQr(a, datos);
  const html = useMemo(() => htmlInformeAula(a, datos), [a, datos]);
  const propuestaCasa = useMemo(() => textoPropuestaCasa(a, datos), [a, datos]);
  const tamQr = Math.min(260, width - 40 - 32 - 8);

  const compartirTexto = async (title: string, message: string) => {
    setAviso('');
    try { await Share.share({ title, message }); } catch (e) { setAviso(a.reportShareFail); }
  };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={a.reportTitle} subtitle={a.reportSub}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <SectionTitle>{a.reportScopeLabel}</SectionTitle>
        <View style={s.wrap}>
          <Chip role="radio" label={a.reportScopeAll} on={!pid} onPress={() => { void Haptics.selectionAsync(); setPid(undefined); }} />
          {alumnos.map((al) => (
            <Chip
              key={al.pid} role="radio" label={al.alias} on={al.pid === pid}
              onPress={() => { void Haptics.selectionAsync(); setPid(al.pid); }} leading={<Avatar avatar={al.avatar} size={26} />}
            />
          ))}
        </View>

        <SectionTitle>{a.reportPeriodLabel}</SectionTitle>
        <View style={s.wrap}>
          {([4, 8] as const).map((n) => (
            <Chip key={n} role="radio" label={a.reportPeriod(n)} on={semanas === n} onPress={() => { void Haptics.selectionAsync(); setSemanas(n); }} />
          ))}
        </View>

        {!hayRegistros && <Text style={s.empty}>{a.reportEmpty}</Text>}

        <Animated.View entering={enterAt(0)} style={s.card}>
          <Text style={s.cardTitle}>{a.reportPreviewTitle}</Text>
          <Text style={s.preview} selectable>{texto}</Text>
          <View style={s.gap}>
            <Button onPress={() => void compartirTexto(a.reportShareTitle, texto)} accessibilityLabel={a.reportShare} className="h-12 rounded-2xl bg-[#00c4bd]">
              <Send size={20} color="#0b1220" strokeWidth={2.6} />
              <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.reportShare}</UiText>
            </Button>
          </View>
          <View style={s.gapSmall}>
            <Button variant="outline" onPress={() => void compartirTexto(a.reportHtmlTitle, html)} accessibilityLabel={a.reportHtmlBtn} className="h-12 rounded-2xl border-[#00756f] bg-white">
              <FileText size={19} color="#005f5b" strokeWidth={2.4} />
              <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.reportHtmlBtn}</UiText>
            </Button>
          </View>
          <View style={s.gapSmall}>
            <Button variant="outline" onPress={() => void compartirTexto(a.homeProposalTitle, propuestaCasa)} accessibilityLabel={a.homeProposalBtn} className="h-12 rounded-2xl border-[#cfd8d6] bg-white">
              <Home size={19} color="#0b1220" strokeWidth={2.2} />
              <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.bodyBlack }}>{a.homeProposalBtn}</UiText>
            </Button>
          </View>
          {!!aviso && <Text style={s.aviso} role="alert">{aviso}</Text>}
        </Animated.View>

        <Animated.View entering={enterAt(1)} style={s.card}>
          <Text style={s.cardTitle}>{a.reportQrTitle}</Text>
          <Text style={s.cardSub}>{a.reportQrHint}</Text>
          <View style={s.qr} accessible accessibilityRole="image" accessibilityLabel={a.reportQrTitle}>
            <ValeriaQRCode value={qr} size={tamQr} />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 36 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap: { marginTop: 14 },
  gapSmall: { marginTop: 8 },
  empty: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary, marginTop: 18, marginLeft: 4 },
  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16, marginTop: 18 },
  cardTitle: { fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  cardSub: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary, marginTop: 4 },
  preview: {
    fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: V.color.textPrimary, marginTop: 12,
    backgroundColor: '#f6f9f8', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#dbe4e2',
  },
  aviso: { fontFamily: FONT.bodyBold, fontSize: 14, color: '#b91c1c', marginTop: 10 },
  qr: { alignItems: 'center', marginTop: 14 },
});

export default AulaInformeScreen;
