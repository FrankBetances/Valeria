// ============================================================================
// Valeria+ · Modo aula · Hub (P5.3)
//
// Orden fijo, de arriba abajo: «Sesión de hoy» (la primera acción y la más
// grande), alumnos, accesos a Rutinas / Seguimiento / Formación y la salida,
// que pide el PIN. Sin alumnos ni rutinas, el Hub explica en una frase qué es
// el modo aula y lleva a «Añadir el primer alumno».
// ============================================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import { PressableScale } from 'pressto';
import * as Haptics from 'expo-haptics';
import { CalendarDays, ChartLine, GraduationCap, ListChecks, Pencil, Plus, Lock, Play, Sparkles, Target, Users } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { ListRow, SectionLabel } from '../ui/ListRow';
import { ReactiveTile } from '../ui/ReactiveTile';
import { enterAt } from '../ui/motion';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { useT } from '../i18n';
import type { Alumno, Registro, Rutina } from './aulaTypes';
import {
  MAX_NOMBRE_AULA, readAlumnos, readAulaNombre, readRegistros, readRutinas, writeAulaNombre,
} from './aulaStore';
import { recoverAulaSession } from './aulaSession';
import { Avatar, hoy, sinRegistroReciente } from './aulaUi';

const INK = '#0b1220';
const ALERTA = '#e8603c';

export const AulaHubScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const a = t.aula;
  const { width } = useWindowDimensions();
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [nombre, setNombre] = useState('');
  const [cargado, setCargado] = useState(false);
  const [renombrar, setRenombrar] = useState(false);
  const [borrador, setBorrador] = useState('');
  const loadingRef = useRef(false);
  const recoveredRef = useRef(false);

  const cargar = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      if (!recoveredRef.current) {
        recoveredRef.current = true;
        await recoverAulaSession().catch(() => false);
      }
      const [al, ru, re, no] = await Promise.all([readAlumnos(), readRutinas(), readRegistros(), readAulaNombre()]);
      setAlumnos(al); setRutinas(ru); setRegistros(re); setNombre(no); setCargado(true);
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void cargar();
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation, cargar]);

  // El botón físico atrás (Android) no sale a la Bienvenida sin PIN: pide el PIN, igual que «Salir del modo aula».
  // Solo mientras el Hub tiene el foco: encima (alumno, plan, PIN) cada pantalla decide su atrás.
  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    const on = () => {
      sub?.remove();
      sub = BackHandler.addEventListener('hardwareBackPress', () => { navigation.navigate('AulaPin', { para: 'salir' }); return true; });
    };
    const off = () => { sub?.remove(); sub = null; };
    on();
    const f = navigation.addListener('focus', on);
    const b = navigation.addListener('blur', off);
    return () => { off(); f(); b(); };
  }, [navigation]);

  const rutinaHoy = rutinas.find((r) => r.dia === hoy());
  const vacio = cargado && alumnos.length === 0 && rutinas.length === 0;

  const abrirHoy = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (alumnos.length === 0) { navigation.navigate('AulaAlumno'); return; }
    if (rutinaHoy) {
      navigation.navigate('AulaSesion', { rutinaId: rutinaHoy.id });
    } else {
      navigation.navigate('AulaPlan');
    }
  };

  const guardarNombre = async () => {
    await writeAulaNombre(borrador);
    setNombre(await readAulaNombre());
    setRenombrar(false);
  };

  // Rejilla de 3 columnas que se adapta al ancho (320 px incluido).
  const hueco = 12;
  const celda = Math.floor((width - 40 - hueco * 2) / 3);
  const tam = Math.max(56, Math.min(76, celda - 14));
  const hayParados = alumnos.some((al) => sinRegistroReciente(al, registros));

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.navigate('AulaPin', { para: 'salir' })}
        backLabel={a.exitBtn}
        kicker={a.kicker}
        title={nombre || a.hubTitleDefault}
        subtitle={a.studentsCount(alumnos.length)}
      >
        <Pressable
          onPress={() => { setBorrador(nombre); setRenombrar(true); }}
          style={s.renamePill} accessibilityRole="button" accessibilityLabel={a.renameBtnA11y}
        >
          <Pencil size={16} color={INK} strokeWidth={2.4} />
          <Text style={s.renameTxt} numberOfLines={1}>{a.renameBtn}</Text>
        </Pressable>
      </ScreenHeader>

      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {!cargado && (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={V.color.primaryDark} />
          </View>
        )}
        {/* Nada se pinta hasta tener los datos (R49): antes se pintaba la sesión de hoy vacía y, al
            cargar, la tarjeta cambiaba de altura mientras las filas de abajo aún entraban animadas;
            en Android esas filas se quedaban desplazadas y «Formación» tapaba «Salir». */}
        {cargado && (<>
        {/* 1 · Sesión de hoy, o el estado vacío que lleva al primer alumno */}
        {vacio ? (
          <Animated.View entering={enterAt(0)}>
            <PressableScale onPress={abrirHoy} accessibilityRole="button" accessibilityLabel={a.firstBtn}>
              <View style={s.today}>
                <View style={s.todayHead}>
                  <View style={s.todayIcon}><Users size={22} color={INK} strokeWidth={2.4} /></View>
                  <Text style={s.todayKicker} numberOfLines={1}>{a.firstKicker}</Text>
                </View>
                <Text style={s.todayTitle}>{a.firstTitle}</Text>
                <Text style={s.todaySub}>{a.firstBody}</Text>
                <View style={s.todayGo}>
                  <Plus size={22} color={INK} strokeWidth={3} />
                  <Text style={s.todayGoTxt} numberOfLines={2}>{a.firstBtn}</Text>
                </View>
              </View>
            </PressableScale>
          </Animated.View>
        ) : (
          <Animated.View entering={enterAt(0)}>
            <PressableScale
              onPress={abrirHoy} accessibilityRole="button"
              accessibilityLabel={`${a.todayKicker}. ${rutinaHoy ? rutinaHoy.titulo : a.todayEmptyTitle}`}
            >
              <View style={s.today}>
                <View style={s.todayHead}>
                  <View style={s.todayIcon}><Play size={20} color={INK} fill={INK} strokeWidth={2} /></View>
                  <Text style={s.todayKicker} numberOfLines={1}>{a.todayKicker}</Text>
                </View>
                <Text style={s.todayTitle} numberOfLines={2}>{rutinaHoy ? rutinaHoy.titulo : a.todayEmptyTitle}</Text>
                <Text style={s.todaySub} numberOfLines={3}>
                  {rutinaHoy
                    ? a.todayMeta(rutinaHoy.pasos.length, rutinaHoy.alumnos.length, a.modos[rutinaHoy.modo].label)
                    : a.todayEmptySub}
                </Text>
                <View style={s.todayGo}>
                  <Play size={20} color={INK} fill={INK} strokeWidth={2} />
                  <Text style={s.todayGoTxt} numberOfLines={1}>{rutinaHoy ? a.todayStart : a.todayPrepare}</Text>
                </View>
              </View>
            </PressableScale>
          </Animated.View>
        )}

        {/* 2 · Alumnos */}
        {!vacio && (
          <>
            <SectionLabel>{a.alumnosTitle}</SectionLabel>
            <View style={s.grid}>
              {alumnos.map((al, i) => {
                const parado = sinRegistroReciente(al, registros);
                return (
                  <ReactiveTile key={al.pid} index={i} ok={false} bad={false} style={{ width: celda }}>
                    <PressableScale
                      style={s.cell}
                      onPress={() => { void Haptics.selectionAsync(); navigation.navigate('AulaAlumno', { pid: al.pid }); }}
                      accessibilityRole="button" accessibilityLabel={a.alumnoA11y(al.alias, parado)}
                    >
                      <View>
                        <Avatar avatar={al.avatar} size={tam} />
                        {parado && <View style={s.stale} />}
                      </View>
                      <Text style={s.alias} numberOfLines={1}>{al.alias}</Text>
                    </PressableScale>
                  </ReactiveTile>
                );
              })}
              <ReactiveTile index={alumnos.length} ok={false} bad={false} style={{ width: celda }}>
                <PressableScale
                  style={s.cell}
                  onPress={() => { void Haptics.selectionAsync(); navigation.navigate('AulaAlumno'); }}
                  accessibilityRole="button" accessibilityLabel={a.addAlumnoA11y}
                >
                  <View style={[s.addCircle, { width: tam, height: tam, borderRadius: tam / 2 }]}>
                    <Plus size={Math.round(tam * 0.46)} color={V.color.primaryDark} strokeWidth={2.6} />
                  </View>
                  <Text style={[s.alias, s.aliasAdd]} numberOfLines={1}>{a.addAlumno}</Text>
                </PressableScale>
              </ReactiveTile>
            </View>
            {hayParados && (
              <View style={s.legend}>
                <View style={s.legendDot} />
                <Text style={s.legendTxt}>{a.staleLegend}</Text>
              </View>
            )}
          </>
        )}

        {/* 3 · Accesos */}
        <SectionLabel>{a.accesosTitle}</SectionLabel>
        <ListRow
          index={1} iconNode={Target} accent="#8a5a00" tint="#fff3c4"
          title={t.objetivos.hubTitle} subtitle={t.objetivos.hubSub}
          onPress={() => navigation.navigate('Objetivos', { ambito: 'aula' })}
        />
        <ListRow
          index={2} iconNode={CalendarDays} accent="#00756f" tint="#e6f9f8"
          title={a.rutinasTitle} subtitle={a.rutinasSub(rutinas.length)}
          onPress={() => navigation.navigate('AulaPlan', { ver: 'rutinas' })}
        />
        <ListRow
          index={3} iconNode={ChartLine} accent="#6d4ae0" tint="#f0ebff"
          title={a.seguimientoTitle} subtitle={a.seguimientoSub}
          onPress={() => navigation.navigate('AulaSeguimiento')}
        />
        <ListRow
          index={4} iconNode={ListChecks} accent="#0f766e" tint="#ccfbf1"
          title={a.cedulasHubTitle} subtitle={a.cedulasHubSub}
          onPress={() => navigation.navigate('AulaCedulas')}
        />
        <ListRow
          index={5} iconNode={Sparkles} accent="#00756f" tint="#e6f9f8"
          title={a.microHubTitle} subtitle={a.microHubSub}
          onPress={() => navigation.navigate('AulaMicroRetos')}
        />
        <ListRow
          index={6} iconNode={GraduationCap} accent="#b4400a" tint="#fff1e6"
          title={a.formacionTitle} subtitle={a.formacionSub}
          onPress={() => navigation.navigate('Academy', { dominio: 'aula' })}
        />

        {/* 4 · Salida: pide el PIN. Es una fila más de la misma lista (R49): las filas entran con
            FadeInDown y en Android esa animación puede quedarse a mitad, desplazada hacia abajo;
            un botón suelto debajo (Button en R46, Pressable después) quedaba tapado por «Formación».
            Como fila de la lista se mueve igual que las demás y no puede solaparse. */}
        <ListRow
          index={7} iconNode={Lock} accent="#4b5563" tint="#eef1e0"
          title={a.exitBtn}
          onPress={() => navigation.navigate('AulaPin', { para: 'salir' })}
        />
        </>)}
      </ScrollView>

      <Dialog open={renombrar} onOpenChange={setRenombrar}>
        <DialogContent closeLabel={t.common.close}>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">{a.renameTitle}</DialogTitle>
            <DialogDescription className="text-sm font-semibold leading-5">{a.renameHint}</DialogDescription>
          </DialogHeader>
          <TextInput
            value={borrador} onChangeText={setBorrador} placeholder={a.renamePh} placeholderTextColor="#6b7280"
            maxLength={MAX_NOMBRE_AULA} style={s.input} accessibilityLabel={a.renameTitle} autoFocus
            returnKeyType="done" onSubmitEditing={() => void guardarNombre()}
          />
          <Button onPress={() => void guardarNombre()} accessibilityLabel={t.common.save} className="h-12 rounded-2xl bg-[#00c4bd]">
            <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{t.common.save}</UiText>
          </Button>
        </DialogContent>
      </Dialog>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 40 },
  renamePill: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 10,
    paddingHorizontal: 16, borderRadius: 22, backgroundColor: '#ffffff', maxWidth: '100%',
  },
  renameTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, color: INK, flexShrink: 1 },

  today: { backgroundColor: INK, borderRadius: 28, padding: 20, minHeight: 190, borderBottomWidth: 6, borderBottomColor: '#000000' },
  todayHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  todayIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ffd23f', alignItems: 'center', justifyContent: 'center' },
  todayKicker: { flexShrink: 1, fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1.3, textTransform: 'uppercase', color: '#7fe3dd' },
  todayTitle: { fontFamily: FONT.display, fontSize: 30, lineHeight: 35, color: '#ffffff', marginTop: 14 },
  todaySub: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: '#d8e2e0', marginTop: 6 },
  todayGo: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, marginTop: 18,
    paddingHorizontal: 22, borderRadius: 28, backgroundColor: '#ffd23f', maxWidth: '100%',
    borderBottomWidth: 5, borderBottomColor: '#e0a800',
  },
  todayGoTxt: { fontFamily: FONT.display, fontSize: 20, color: INK, flexShrink: 1 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 14 },
  cell: { alignItems: 'center', minHeight: 44 },
  stale: {
    position: 'absolute', top: 0, right: -2, width: 18, height: 18, borderRadius: 9,
    backgroundColor: ALERTA, borderWidth: 3, borderColor: V.color.pageBg,
  },
  alias: { fontFamily: FONT.display, fontSize: 16, color: V.color.textPrimary, marginTop: 8, textAlign: 'center', maxWidth: '100%' },
  aliasAdd: { color: V.color.primaryDark },
  addCircle: { borderWidth: 2.5, borderStyle: 'dashed', borderColor: V.color.primaryDark, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, marginLeft: 4 },
  legendDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: ALERTA },
  legendTxt: { flexShrink: 1, fontFamily: FONT.bodyBold, fontSize: 13, color: V.color.textSecondary },

  input: {
    borderWidth: 1, borderColor: '#cfd8d6', borderRadius: 12, padding: 12, fontFamily: FONT.bodyBold, fontSize: 16,
    color: V.color.textPrimary, backgroundColor: '#ffffff', minHeight: 48,
  },
});

export default AulaHubScreen;
