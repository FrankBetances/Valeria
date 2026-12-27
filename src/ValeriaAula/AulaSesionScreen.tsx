// ============================================================================
// Valeria+ · Modo aula · Sesión en el aula (P7)
//
// La pantalla que se usa con los alumnos delante: predecible, sin sorpresas
// sonoras y con el control siempre en manos del docente.
//
//   · Agenda «primero → después» siempre visible arriba (con `pantalla_simple`,
//     solo el paso actual y el siguiente).
//   · Transición con temporizador visual (10 s; 20 s con `espera_larga`).
//   · Tres modos: por turnos (banner de Lúa y registro tras cada turno),
//     pizarra (letra ×1,4, controles plegados en «Docente», estrellas del aula)
//     y rincón autónomo (sin salida: pulsación larga de 2 s y PIN).
//   · Hoja de registro rápido tras cada actividad: Logrado / Con ayuda / No
//     logrado y, con ayuda, de qué tipo.
//
// El turno de un alumno pone su perfil como activo (`beginStudentTurn`); al
// salir —también al desmontar— `endAulaSession()` devuelve el de la familia.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { ArrowDown, ArrowUp, Play, Settings2, SkipForward, Volume2, VolumeX, LogOut, Info, MessageSquare } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { QuickCaaSheet } from '../ui/QuickCaaSheet';
import { enterAt } from '../ui/motion';
import { CatPixel } from '../ValeriaCatPixel';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import { emitLuaCheer } from '../luaCheerBus';
import { stopSpeaking } from '../valeriaVoice';
import { cancelSessionReward } from '../valeriaLuaSession';
import { SENSORY_TRIGGERS } from '../ValeriaSensory/sensoryCatalog';
import type { Actividad, Alumno, ModoSesion, Registro, Sesion } from './aulaTypes';
import { actividadPorId, buildAulaCatalog, destinoDe } from './aulaCatalog';
import { appendRegistro, readAlumnos, readAulaGrupo, readRutinas } from './aulaStore';
import { beginStudentTurn, endAulaSession, onAulaUnlock, setActiveAulaSupports } from './aulaSession';
import { ActIcon, Avatar } from './aulaUi';
import { luaDice } from './aulaVoz';
import { ApuntarObjetivos } from '../ValeriaObjetivos/ApuntarObjetivos';
import {
  Agenda, HoldToExit, RegistroSheet, Sheet, StarBurst, StarsPill, TransitionArc, type EstadoPaso, type PasoAgenda,
} from './aulaSesionParts';

const INK = '#0b1220';

type Params = { rutinaId?: string; sesion?: Sesion };
interface Pendiente { alumno: Alumno; actividad: Actividad }

export const AulaSesionScreen: React.FC<{ navigation: any; route?: { params?: Params } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const params = route?.params;

  // ── Carga de la sesión ────────────────────────────────────────────────────
  const [carga, setCarga] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [titulo, setTitulo] = useState('');
  const [modo, setModo] = useState<ModoSesion>('turnos');
  const [pasos, setPasos] = useState<Actividad[]>([]);
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [objetivos, setObjetivos] = useState<string[]>([]);

  const catalogo = useMemo(() => buildAulaCatalog(getUiLang()), [t]);
  const porId = useMemo(() => new Map(catalogo.map((x) => [x.id, x])), [catalogo]);
  const tituloDe = useCallback((p: Actividad): string => porId.get(p.id)?.titulo ?? p.titulo, [porId]);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const [al, ru] = await Promise.all([readAlumnos(), readRutinas()]);
      const ses = params?.sesion ?? ru.find((r) => r.id === params?.rutinaId);
      if (!vivo) return;
      if (!ses || ses.pasos.length === 0) { setCarga('error'); return; }
      setTitulo(ses.titulo); setModo(ses.modo); setPasos(ses.pasos); setObjetivos(ses.objetivos ?? []);
      setAlumnos(ses.alumnos.map((pid) => al.find((x) => x.pid === pid)).filter((x): x is Alumno => !!x));
      setCarga('listo');
    })();
    return () => { vivo = false; };
  }, [params?.rutinaId, params?.sesion]);

  // ── Estado de la sesión ───────────────────────────────────────────────────
  const [hechos, setHechos] = useState<string[]>([]);
  const [saltados, setSaltados] = useState<string[]>([]);
  const [fase, setFase] = useState<'transicion' | 'turno'>('transicion');
  const [turnoIdx, setTurnoIdx] = useState(0);
  const [transKey, setTransKey] = useState(0);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [resultados, setResultados] = useState<Registro[]>([]);
  const [estrellas, setEstrellas] = useState(0);
  const [disparo, setDisparo] = useState(0);
  const [voz, setVoz] = useState(true);
  const [docente, setDocente] = useState(false);
  const [caaOpen, setCaaOpen] = useState(false);
  const [desbloqueado, setDesbloqueado] = useState(false);
  const [enfocada, setEnfocada] = useState(true);
  const [aviso, setAviso] = useState('');
  const [errorReg, setErrorReg] = useState('');

  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const lanzada = useRef<{ actividad: Actividad; quienes: Alumno[] } | null>(null);
  const ocupado = useRef(false);
  const cambio = useRef(false);
  const modoRef = useRef<ModoSesion>('turnos');
  modoRef.current = modo;

  const pendiente = (p: Actividad): boolean => !hechos.includes(p.id) && !saltados.includes(p.id);
  const porHacer = pasos.filter(pendiente);
  const actual = porHacer[0];
  const fin = carga === 'listo' && !actual;
  const bloqueado = modo === 'autonomo' && !desbloqueado;
  const k = modo === 'pizarra' ? 1.4 : 1;

  // Apoyos del grupo de la sesión (los de cada alumno se aplican sin tocar los ejercicios).
  const apoyos = useMemo(() => new Set(alumnos.flatMap((al) => al.apoyos)), [alumnos]);
  const simple = apoyos.has('pantalla_simple');
  const segundos = apoyos.has('espera_larga') ? 20 : 10;
  const alumnosTurno: Alumno[] = modo === 'turnos' ? alumnos.slice(turnoIdx, turnoIdx + 1)
    : modo === 'pizarra' ? alumnos : alumnos.slice(0, 1);
  const lingua0 = alumnos[0]?.lingua ?? 'es';

  // ── Salida y limpieza ─────────────────────────────────────────────────────
  // endAulaSession() se llama SIEMPRE al salir: también al desmontar.
  useEffect(() => () => {
    stopSpeaking();
    cancelSessionReward();
    void endAulaSession();
  }, []);

  useEffect(() => {
    const f = navigation.addListener('focus', () => {
      setActiveAulaSupports(null);
      setEnfocada(true);
      const l = lanzada.current;
      if (!l) return; // el foco inicial al montar NO abre la hoja
      lanzada.current = null;
      setPendientes((prev) => [...prev, ...l.quienes.map((alumno) => ({ alumno, actividad: l.actividad }))]);
      if (modoRef.current === 'autonomo') completarPaso(l.actividad.id); // el niño sigue; el docente registra luego
    });
    const b = navigation.addListener('blur', () => setEnfocada(false));
    return () => { f(); b(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  useEffect(() => onAulaUnlock(() => setDesbloqueado(true)), []);

  // Rincón autónomo: sin gesto ni botón atrás mientras esté bloqueado.
  useEffect(() => { navigation.setOptions({ gestureEnabled: !bloqueado }); }, [navigation, bloqueado]);
  useEffect(() => {
    if (!bloqueado || !enfocada) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [bloqueado, enfocada]);

  const salir = () => { navigation.goBack(); };

  // ── Avance ────────────────────────────────────────────────────────────────
  const reiniciarPaso = () => { setFase('transicion'); setTurnoIdx(0); setTransKey((x) => x + 1); };
  const completarPaso = (id: string) => {
    setHechos((h) => (h.includes(id) ? h : [...h, id]));
    reiniciarPaso();
  };
  const avanzar = (id: string) => {
    if (modo === 'turnos' && turnoIdx + 1 < alumnos.length) { setTurnoIdx(turnoIdx + 1); return; }
    completarPaso(id);
  };

  // ── Lo que dice Lúa ───────────────────────────────────────────────────────
  const turnoKey = !fin && carga === 'listo' && fase === 'turno' && modo === 'turnos' ? `${actual?.id}:${turnoIdx}` : '';
  useEffect(() => {
    if (!turnoKey || !voz) return;
    const al = alumnos[turnoIdx];
    if (al) luaDice(al.lingua, (x) => x.sayTurn);
    // Solo cuando cambia el turno: activar o silenciar la voz no repite la frase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnoKey]);

  useEffect(() => {
    if (!fin || alumnos.length === 0) return;
    emitLuaCheer(true, luaDice(lingua0, (x) => x.sayAula, voz));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fin]);

  // Cada fase empieza arriba: un panel más corto no hereda el desplazamiento del anterior.
  const faseKey = `${fase}:${actual?.id ?? 'fin'}:${turnoIdx}`;
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [faseKey]);

  const anunciarCambio = () => { emitLuaCheer(true, luaDice(lingua0, (x) => x.sayChange, voz)); };

  // ── Empezar la actividad ──────────────────────────────────────────────────
  const empezar = async () => {
    if (!actual || ocupado.current || alumnosTurno.length === 0) return;
    const dest = destinoDe(actual);
    if (!dest) { setAviso(a.launchFail); return; }
    ocupado.current = true;
    setAviso('');
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Pizarra: juega el grupo. El perfil activo es el del aula, no el del primer alumno.
      const quien = modo === 'pizarra' ? await readAulaGrupo(alumnosTurno[0].lingua) : alumnosTurno[0];
      if (!(await beginStudentTurn(quien))) { setAviso(a.launchFail); return; }
      setActiveAulaSupports(alumnosTurno.flatMap((x) => x.apoyos));
      lanzada.current = { actividad: actual, quienes: alumnosTurno };
      navigation.navigate(dest.name, dest.params);
    } finally { ocupado.current = false; }
  };

  // ── Hoja de registro ──────────────────────────────────────────────────────
  const hoja = pendientes.length > 0 && !bloqueado;
  const cabeza = pendientes[0];
  const restantes = cabeza ? porHacer.filter((p) => p.id !== cabeza.actividad.id).length : 0;
  const etiquetaSiguiente = (): string => {
    if (!cabeza) return a.sheetNextStep;
    if (modo === 'pizarra' && pendientes.length > 1) return a.sheetNextAlumno;
    if (modo === 'turnos' && turnoIdx + 1 < alumnos.length) return a.sheetNextAlumno;
    if (modo === 'autonomo') return pendientes.length > 1 ? a.sheetNextStep : a.sheetFinish;
    return restantes > 0 ? a.sheetNextStep : a.sheetFinish;
  };
  const cerrarRegistro = () => {
    const resto = pendientes.slice(1);
    setPendientes(resto);
    setErrorReg('');
    if (modo !== 'autonomo' && resto.length === 0 && cabeza) avanzar(cabeza.actividad.id);
  };
  const guardarRegistro = async (r: { resultado: Registro['resultado']; ayuda?: Registro['ayuda']; nota?: string }) => {
    if (!cabeza) return;
    const reg: Registro = {
      pid: cabeza.alumno.pid, actividadId: cabeza.actividad.id, fecha: new Date().toISOString(), ...r,
    };
    if (!(await appendRegistro(reg))) { setErrorReg(a.sheetSaveFail); return; }
    setResultados((prev) => [...prev, reg]);
    if (r.resultado === 'logrado' && modo === 'pizarra') { setEstrellas((n) => n + 1); setDisparo((n) => n + 1); }
    cerrarRegistro();
  };

  // ── Controles del docente ─────────────────────────────────────────────────
  const moverPaso = (id: string, d: -1 | 1) => {
    void Haptics.selectionAsync();
    const lista = pasos.filter(pendiente);
    const j = lista.findIndex((p) => p.id === id);
    const vecino = lista[j + d];
    if (j < 0 || !vecino) return;
    const i1 = pasos.findIndex((p) => p.id === id);
    const i2 = pasos.findIndex((p) => p.id === vecino.id);
    const c = [...pasos];
    [c[i1], c[i2]] = [c[i2], c[i1]];
    setPasos(c);
    cambio.current = true;
    if (j === 0 || j + d === 0) reiniciarPaso();
  };
  const saltarPaso = (id: string) => {
    void Haptics.selectionAsync();
    const eraActual = actual?.id === id;
    setSaltados((s) => (s.includes(id) ? s : [...s, id]));
    cambio.current = true;
    if (eraActual) reiniciarPaso();
  };
  const cerrarDocente = () => {
    setDocente(false);
    if (cambio.current) { cambio.current = false; anunciarCambio(); }
  };

  // ── Agenda ────────────────────────────────────────────────────────────────
  const agenda: PasoAgenda[] = pasos.map((p, i) => {
    const pos = porHacer.findIndex((x) => x.id === p.id);
    const estado: EstadoPaso = hechos.includes(p.id) ? 'hecho' : saltados.includes(p.id) ? 'saltado'
      : pos === 0 ? 'ahora' : pos === 1 ? 'despues' : 'mas_tarde';
    return { act: p, titulo: tituloDe(p), estado, n: i + 1 };
  });
  const agendaVista = simple && !fin ? agenda.filter((p) => p.estado === 'ahora' || p.estado === 'despues') : agenda;
  const hechasN = pasos.length - porHacer.length;

  // ── Estados vacíos ────────────────────────────────────────────────────────
  if (carga !== 'listo' || alumnos.length === 0) {
    const sinAlumnos = carga === 'listo';
    return (
      <View style={s.flex}>
        <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={a.kicker} title={a.planTitle} />
        <View style={s.center}>
          {carga === 'cargando' ? null : (
            <>
              <Text style={s.empty}>{sinAlumnos ? a.sesNoStudents : a.sesMissing}</Text>
              <Button onPress={() => navigation.goBack()} accessibilityLabel={a.sesBackPlan} className="mt-4 h-12 rounded-2xl bg-[#00c4bd]">
                <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.sesBackPlan}</UiText>
              </Button>
            </>
          )}
        </View>
      </View>
    );
  }

  // ── Paneles ───────────────────────────────────────────────────────────────
  const uiLang = getUiLang();
  const actInfo = actual ? actividadPorId(actual.id, uiLang) : undefined;
  const alTurno = alumnos[turnoIdx];
  const recordatorios: string[] = [];
  if (alumnosTurno.some((al) => al.apoyos.includes('pictogramas'))) recordatorios.push(a.remindPicto);
  if (alumnosTurno.some((al) => al.apoyos.includes('respuesta_senalar'))) recordatorios.push(a.remindPoint);
  const calmIdActivo = alTurno?.calmaId ?? alumnosTurno.find((al) => al.calmaId)?.calmaId;
  if (calmIdActivo) {
    const tr = SENSORY_TRIGGERS[calmIdActivo as keyof typeof SENSORY_TRIGGERS];
    if (tr) {
      const lbl = uiLang === 'en' ? tr.label['en-US'] : uiLang === 'ca' ? tr.label.ca : uiLang === 'gl' ? tr.label.gl : tr.label.es;
      recordatorios.push(a.calmaReminder(lbl));
    }
  }

  const panelTransicion = actual && (
    <Animated.View key={`t${transKey}`} entering={enterAt(0)} style={[s.card, s.cardCenter]}>
      <Text style={[s.kicker, { fontSize: 13 * k }]}>{a.transKicker}</Text>
      <View style={s.nextRow}>
        <View style={[s.bigPlate, { width: 64 * k, height: 64 * k, borderRadius: 20 * k }]}>
          <ActIcon tipo={actual.tipo} ref_={actual.ref} icono={actual.icono} color={INK} size={Math.round(34 * k)} />
        </View>
        <Text style={[s.nextTitle, { fontSize: 26 * k, lineHeight: 31 * k }]} numberOfLines={3}>{tituloDe(actual)}</Text>
      </View>
      <TransitionArc
        seconds={segundos} runKey={transKey} size={Math.round(150 * Math.min(k, 1.2))} color={VERDE} track="#d8ece9" ink={INK}
        label={a.transTimerA11y} onDone={() => setFase('turno')}
      />
      <Text style={[s.hint, { fontSize: 15 * k, lineHeight: 21 * k }]}>{segundos > 10 ? `${a.transHint} ${a.transLong}` : a.transHint}</Text>
      <Pressable onPress={() => setFase('turno')} accessibilityRole="button" accessibilityLabel={a.transSkip} style={s.skipBtn}>
        <SkipForward size={20} color={INK} strokeWidth={2.6} />
        <Text style={s.skipTxt}>{a.transSkip}</Text>
      </Pressable>
    </Animated.View>
  );

  const banner = (
    <Animated.View entering={enterAt(0)} style={s.banner}>
      <View style={s.bannerRow}>
        <View style={s.luaBubble}><CatPixel size={52} pose="head" /></View>
        <View style={s.bannerTxt}>
          <Text style={[s.bannerKicker, { fontSize: 12.5 * Math.min(k, 1.15) }]} numberOfLines={1}>
            {modo === 'turnos' ? a.turnProgress(turnoIdx + 1, alumnos.length) : modo === 'pizarra' ? a.boardKicker : a.autoKicker}
          </Text>
          <Text style={[s.bannerTitle, { fontSize: 26 * k, lineHeight: 30 * k }]} numberOfLines={2}>
            {modo === 'turnos' && alTurno ? a.turnTitle(alTurno.alias) : modo === 'pizarra' ? a.boardTitle : alumnos[0].alias}
          </Text>
        </View>
        {modo !== 'pizarra' && <Avatar avatar={(modo === 'turnos' && alTurno ? alTurno : alumnos[0]).avatar} size={64} ring />}
      </View>
      {modo === 'pizarra' && (
        <View style={s.stack} accessible={false}>
          {alumnos.slice(0, 6).map((al, i) => (
            <View key={al.pid} style={{ marginLeft: i === 0 ? 0 : -10 }}><Avatar avatar={al.avatar} size={48} ring /></View>
          ))}
        </View>
      )}
    </Animated.View>
  );

  const panelTurno = actual && (
    <View>
      {banner}
      {modo === 'turnos' && alTurno && (
        <Pressable
          onPress={() => luaDice(alTurno.lingua, (x) => x.sayTurn)}
          accessibilityRole="button" accessibilityLabel={a.turnRepeat} style={s.repeat}
        >
          <Volume2 size={18} color="#005f5b" strokeWidth={2.6} />
          <Text style={s.repeatTxt}>{a.turnRepeat}</Text>
        </Pressable>
      )}
      <Animated.View entering={enterAt(1)} style={[s.card, { marginTop: 12 }]}>
        <Text style={[s.kicker, { fontSize: 13 * k }]}>{a.turnActivity}</Text>
        <View style={s.nextRow}>
          <View style={[s.bigPlate, { width: 56 * k, height: 56 * k, borderRadius: 18 * k }]}>
            <ActIcon tipo={actual.tipo} ref_={actual.ref} icono={actual.icono} color={INK} size={Math.round(30 * k)} />
          </View>
          <View style={s.actCol}>
            <Text style={[s.nextTitle, { fontSize: 22 * k, lineHeight: 27 * k }]} numberOfLines={3}>{tituloDe(actual)}</Text>
            {!!actInfo && <Text style={[s.area, { fontSize: 14 * k }]} numberOfLines={1}>{a.areas[actInfo.area]}</Text>}
          </View>
        </View>
        {recordatorios.length > 0 && (
          <View style={s.remind} accessible accessibilityLabel={`${a.remindLabel}. ${recordatorios.join(' ')}`}>
            <Info size={18} color="#6b3a00" strokeWidth={2.4} />
            <View style={s.remindTxtWrap}>
              <Text style={s.remindLabel}>{a.remindLabel}</Text>
              {recordatorios.map((r) => <Text key={r} style={s.remindTxt}>{r}</Text>)}
            </View>
          </View>
        )}
      </Animated.View>
      {!!aviso && (
        <View style={s.avisoBox} role="alert">
          <Text style={s.avisoTxt}>{aviso}</Text>
          <Pressable onPress={() => { setAviso(''); saltarPaso(actual.id); }} accessibilityRole="button" accessibilityLabel={a.planSkip(tituloDe(actual))} style={s.avisoBtn}>
            <Text style={s.avisoBtnTxt}>{a.planSkipBtn}</Text>
          </Pressable>
        </View>
      )}
      <Pressable
        onPress={() => void empezar()} accessibilityRole="button" accessibilityLabel={modo === 'turnos' && alTurno ? a.turnStartA11y(alTurno.alias) : a.turnStart}
        style={[s.go, { minHeight: 64 * (k > 1 ? 1.15 : 1) }]}
      >
        <Play size={Math.round(24 * k)} color={INK} fill={INK} strokeWidth={2} />
        <Text style={[s.goTxt, { fontSize: 22 * k }]} numberOfLines={1}>{a.turnStart}</Text>
      </Pressable>
      <Pressable
        onPress={() => setCaaOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t.caa.openA11y}
        style={s.caaBtn}
      >
        <MessageSquare size={18} color="#005f5b" strokeWidth={2.4} />
        <Text style={s.caaTxt}>{t.caa.openBtn}</Text>
      </Pressable>
    </View>
  );

  const participantes = modo === 'autonomo' ? alumnos.slice(0, 1) : alumnos;
  const resumen = participantes.map((al) => {
    const rs = resultados.filter((r) => r.pid === al.pid);
    return {
      al, n: rs.length,
      logrados: rs.filter((r) => r.resultado === 'logrado').length,
      ayuda: rs.filter((r) => r.resultado === 'con_ayuda').length,
      no: rs.filter((r) => r.resultado === 'no_logrado').length,
    };
  });
  const guardarYVolver = async () => {
    await endAulaSession();
    try { navigation.popTo('AulaHub'); } catch (e) { navigation.goBack(); }
  };

  const panelFin = (
    <Animated.View entering={enterAt(0)} style={s.card}>
      <View style={s.finHead}>
        <View style={s.luaBubble}><CatPixel size={52} pose="head" /></View>
        <View style={s.bannerTxt}>
          <Text style={[s.finTitle, { fontSize: 26 * k, lineHeight: 30 * k }]}>{a.finalTitle}</Text>
          {!bloqueado && <Text style={s.finSub}>{a.finalSub}</Text>}
        </View>
      </View>
      {bloqueado ? (
        <Text style={s.hint}>{a.finalLockedHint}</Text>
      ) : (
        <>
          {estrellas > 0 && modo === 'pizarra' && <Text style={s.finStars}>{a.finalStars(estrellas)}</Text>}
          {resultados.length === 0 && <Text style={s.hint}>{a.finalNone}</Text>}
          {resumen.map(({ al, n, logrados, ayuda, no }) => (
            <View key={al.pid} style={s.sumRow} accessible accessibilityLabel={`${al.alias}. ${a.finalStat(logrados, ayuda, no)}`}>
              <Avatar avatar={al.avatar} size={44} />
              <View style={s.actCol}>
                <Text style={s.sumAlias} numberOfLines={1}>{al.alias}</Text>
                <Text style={s.sumStat}>{n === 0 ? a.finalNone : a.finalStat(logrados, ayuda, no)}</Text>
              </View>
            </View>
          ))}
          {objetivos.length > 0 && <ApuntarObjetivos alumnos={participantes} objetivos={objetivos} />}
          <Pressable onPress={() => void guardarYVolver()} accessibilityRole="button" accessibilityLabel={a.finalSave} style={[s.go, { marginTop: 18 }]}>
            <Text style={s.goTxt} numberOfLines={2}>{a.finalSave}</Text>
          </Pressable>
        </>
      )}
    </Animated.View>
  );

  const pasoN = Math.min(hechasN + 1, pasos.length);
  const subtitulo = fin ? (bloqueado ? a.modos[modo].label : a.finalSub) : `${a.sesStepOf(pasoN, pasos.length)} · ${a.modos[modo].label}`;
  const andamiajeActivo = (alTurno?.andamiaje?.length ? alTurno.andamiaje : alumnosTurno.find((x) => x.andamiaje?.length)?.andamiaje) ?? [];

  return (
    <View style={s.flex}>
      <View>
        <ScreenHeader
          onBack={bloqueado ? undefined : salir} backLabel={t.common.back}
          kicker={a.kicker} title={titulo} subtitle={subtitulo}
          dots={{ total: pasos.length, index: hechasN, finished: fin }}
        >
          {modo === 'pizarra' && <View style={s.starsRow}><StarsPill n={estrellas} label={a.boardStars(estrellas)} /></View>}
          {andamiajeActivo.length > 0 && (
            <View style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
              <Text style={{ fontFamily: FONT.bodyBlack, fontSize: 12.5, color: '#005f5b' }}>
                {a.andamiajeHeader(andamiajeActivo.map((x) => a.ayudas[x]).join(' → '))}
              </Text>
            </View>
          )}
        </ScreenHeader>
        {!bloqueado && (
          <Pressable
            onPress={() => { void Haptics.selectionAsync(); setDocente(true); }}
            accessibilityRole="button" accessibilityLabel={a.teacherBtnA11y} style={s.teacher}
          >
            <Settings2 size={18} color={INK} strokeWidth={2.4} />
            <Text style={s.teacherTxt} numberOfLines={1}>{a.teacherBtn}</Text>
          </Pressable>
        )}
      </View>

      <Agenda pasos={agendaVista} a={a} k={k} grande={simple} />

      <ScrollView ref={scroll} style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {fin ? panelFin : fase === 'transicion' ? panelTransicion : panelTurno}
      </ScrollView>

      {bloqueado && (
        <View style={s.holdBar}>
          <HoldToExit a={a} onComplete={() => navigation.navigate('AulaPin', { para: 'desbloquear' })} />
        </View>
      )}

      <StarBurst disparo={disparo} />

      {/* Hoja de registro: solo se cierra guardando u omitiendo */}
      <Sheet visible={hoja} label={a.sheetTitle(cabeza?.alumno.alias ?? '')} overlay={<StarBurst disparo={disparo} />}>
        {cabeza && (
          <RegistroSheet
            key={`${cabeza.alumno.pid}:${cabeza.actividad.id}:${resultados.length}:${pendientes.length}`}
            a={a} alumno={cabeza.alumno} actividadTitulo={tituloDe(cabeza.actividad)}
            siguiente={etiquetaSiguiente()} error={errorReg}
            onSave={(r) => void guardarRegistro(r)} onOmit={cerrarRegistro}
          />
        )}
      </Sheet>

      {/* Controles del docente (plegados) */}
      <Sheet visible={docente} label={a.teacherTitle} onClose={cerrarDocente}>
        <Text style={s.dTitle}>{a.teacherTitle}</Text>
        <Text style={s.dSec}>{a.planChangeTitle}</Text>
        <Text style={s.dHint}>{a.planChangeHint}</Text>
        {porHacer.length === 0 && <Text style={s.dHint}>{a.planNoSteps}</Text>}
        {porHacer.map((p, j) => (
          <View key={p.id} style={s.dRow}>
            <View style={s.dTxt}>
              {j === 0 && <Text style={s.dNow}>{a.agendaNow}</Text>}
              <Text style={s.dName} numberOfLines={3}>{tituloDe(p)}</Text>
            </View>
            <View style={s.dCtrls}>
              <Ib label={a.stepUp(tituloDe(p))} off={j === 0} onPress={() => moverPaso(p.id, -1)}><ArrowUp size={22} color="#1f2937" strokeWidth={2.4} /></Ib>
              <Ib label={a.stepDown(tituloDe(p))} off={j === porHacer.length - 1} onPress={() => moverPaso(p.id, 1)}><ArrowDown size={22} color="#1f2937" strokeWidth={2.4} /></Ib>
              <Ib label={a.planSkip(tituloDe(p))} onPress={() => saltarPaso(p.id)}><SkipForward size={22} color="#b45309" strokeWidth={2.4} /></Ib>
            </View>
          </View>
        ))}

        <Pressable
          onPress={() => { setVoz((v) => { if (v) stopSpeaking(); return !v; }); }}
          accessibilityRole="switch" accessibilityState={{ checked: voz }} accessibilityLabel={`${a.teacherVoice}: ${voz ? a.teacherVoiceOn : a.teacherVoiceOff}`}
          style={s.dLine}
        >
          {voz ? <Volume2 size={22} color={INK} strokeWidth={2.4} /> : <VolumeX size={22} color={INK} strokeWidth={2.4} />}
          <Text style={s.dLineTxt}>{a.teacherVoice}</Text>
          <Text style={s.dLineVal}>{voz ? a.teacherVoiceOn : a.teacherVoiceOff}</Text>
        </Pressable>
        {modo === 'turnos' && !fin && fase === 'turno' && actual && (
          <Pressable
            onPress={() => { setDocente(false); avanzar(actual.id); }}
            accessibilityRole="button" accessibilityLabel={a.teacherSkipTurn} style={s.dLine}
          >
            <SkipForward size={22} color={INK} strokeWidth={2.4} />
            <Text style={s.dLineTxt}>{a.teacherSkipTurn}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => { setDocente(false); salir(); }} accessibilityRole="button" accessibilityLabel={a.teacherLeave} style={s.dLine}>
          <LogOut size={22} color="#9f1239" strokeWidth={2.4} />
          <Text style={[s.dLineTxt, { color: '#9f1239' }]}>{a.teacherLeave}</Text>
        </Pressable>
        <Pressable onPress={cerrarDocente} accessibilityRole="button" accessibilityLabel={a.teacherClose} style={s.dClose}>
          <Text style={s.dCloseTxt}>{a.teacherClose}</Text>
        </Pressable>
      </Sheet>
      <QuickCaaSheet visible={caaOpen} onClose={() => setCaaOpen(false)} />
    </View>
  );
};

const VERDE = '#00756f';

const Ib: React.FC<{ label: string; onPress: () => void; off?: boolean; children: React.ReactNode }> = ({ label, onPress, off, children }) => (
  <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!off }} style={[s.ib, off && s.ibOff]}>
    {children}
  </Pressable>
);

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  empty: { fontFamily: FONT.bodyBold, fontSize: 16, lineHeight: 22, color: V.color.textSecondary, textAlign: 'center' },
  scroll: { padding: 16, paddingBottom: 28 },
  teacher: {
    position: 'absolute', top: 14, right: 16, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44,
    paddingHorizontal: 14, borderRadius: 22, backgroundColor: '#ffffff', borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.15)',
  },
  teacherTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, color: INK },
  starsRow: { marginTop: 10 },

  card: { backgroundColor: '#ffffff', borderRadius: 24, borderWidth: 1, borderColor: '#ece5d8', padding: 16 },
  cardCenter: { alignItems: 'center' },
  kicker: { fontFamily: FONT.bodyBlack, letterSpacing: 1.2, textTransform: 'uppercase', color: V.color.textSecondary, marginBottom: 10 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14, maxWidth: '100%' },
  bigPlate: { backgroundColor: '#ffd23f', alignItems: 'center', justifyContent: 'center' },
  nextTitle: { flexShrink: 1, fontFamily: FONT.display, color: V.color.textPrimary },
  actCol: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  area: { fontFamily: FONT.bodyBold, color: V.color.textSecondary, marginTop: 2 },
  hint: { fontFamily: FONT.bodyBold, color: V.color.textSecondary, textAlign: 'center', marginTop: 12 },
  skipBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 22, borderRadius: 26, marginTop: 14,
    backgroundColor: '#ffd23f', borderBottomWidth: 4, borderBottomColor: '#e0a800',
  },
  skipTxt: { fontFamily: FONT.display, fontSize: 18, color: INK },

  banner: { padding: 12, borderRadius: 26, backgroundColor: INK, borderBottomWidth: 5, borderBottomColor: '#000000' },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  luaBubble: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  bannerTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  bannerKicker: { fontFamily: FONT.bodyBlack, letterSpacing: 1.1, textTransform: 'uppercase', color: '#7fe3dd' },
  bannerTitle: { fontFamily: FONT.display, color: '#ffffff', marginTop: 2 },
  stack: { flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingLeft: 4 },
  repeat: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 6, marginTop: 4 },
  repeatTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, color: '#005f5b', textDecorationLine: 'underline' },
  remind: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 14, padding: 12, borderRadius: 14, backgroundColor: '#fff3e0', borderWidth: 1, borderColor: '#f3d3a4' },
  remindTxtWrap: { flexShrink: 1, gap: 2 },
  remindLabel: { fontFamily: FONT.bodyBlack, fontSize: 12.5, letterSpacing: 0.9, textTransform: 'uppercase', color: '#6b3a00' },
  remindTxt: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 20, color: '#4a2800' },
  avisoBox: { marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: '#fff1f2', gap: 8 },
  avisoTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, lineHeight: 20, color: '#9f1239' },
  avisoBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: '#ffffff' },
  avisoBtnTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#9f1239' },
  go: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 64, marginTop: 14, paddingHorizontal: 22,
    borderRadius: 32, backgroundColor: '#ffd23f', borderBottomWidth: 6, borderBottomColor: '#e0a800',
  },
  goTxt: { flexShrink: 1, fontFamily: FONT.display, fontSize: 22, color: INK, textAlign: 'center' },
  caaBtn: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, marginTop: 10, paddingHorizontal: 18,
    borderRadius: 24, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#00756f',
  },
  caaTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  holdBar: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, backgroundColor: V.color.pageBg, borderTopWidth: 1, borderTopColor: '#ece5d8' },

  finHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  finTitle: { fontFamily: FONT.display, color: V.color.textPrimary },
  finSub: { fontFamily: FONT.bodyBold, fontSize: 14.5, color: V.color.textSecondary, marginTop: 2 },
  finStars: { fontFamily: FONT.bodyBlack, fontSize: 16, color: '#7c5a00', marginTop: 8 },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f0eadd', marginTop: 8 },
  sumAlias: { fontFamily: FONT.display, fontSize: 18, color: V.color.textPrimary },
  sumStat: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 1 },

  dTitle: { fontFamily: FONT.display, fontSize: 24, color: V.color.textPrimary, marginBottom: 6 },
  dSec: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1.1, textTransform: 'uppercase', color: V.color.textSecondary, marginTop: 8 },
  dHint: { fontFamily: FONT.body, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 3, marginBottom: 6 },
  dRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, paddingLeft: 12, borderRadius: 16, backgroundColor: '#ffffff',
    borderWidth: 1, borderColor: '#ece5d8', marginTop: 8,
  },
  dTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  dNow: { fontFamily: FONT.bodyBlack, fontSize: 12.5, letterSpacing: 0.8, textTransform: 'uppercase', color: VERDE },
  dName: { fontFamily: FONT.display, fontSize: 15.5, lineHeight: 19, color: V.color.textPrimary },
  dCtrls: { flexDirection: 'row', gap: 2 },
  ib: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f1e8' },
  ibOff: { opacity: 0.35 },
  dLine: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#ffffff',
    borderWidth: 1, borderColor: '#ece5d8', marginTop: 10,
  },
  dLineTxt: { flexShrink: 1, flexGrow: 1, fontFamily: FONT.bodyBlack, fontSize: 16, color: INK },
  dLineVal: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textSecondary },
  dClose: { minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderRadius: 18, backgroundColor: '#00c4bd' },
  dCloseTxt: { fontFamily: FONT.display, fontSize: 18, color: INK },
});

export default AulaSesionScreen;
