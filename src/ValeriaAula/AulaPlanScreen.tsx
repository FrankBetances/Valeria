// ============================================================================
// Valeria+ · Modo aula · Plan de sesión y rutinas (P6.3)
//
// El docente arma una sesión de 3 a 6 pasos con el catálogo que ya existe
// (`buildAulaCatalog`), la asigna a uno, varios o todos los alumnos, elige el
// modo y la guarda como rutina, con día de la semana opcional.
//
// Los apoyos de los alumnos elegidos se aplican aquí sin tocar los ejercicios:
// `sin_ruido` oculta del buscador las actividades con ruido de fondo.
// Dos vistas en la misma pantalla: el editor y el buscador de actividades
// (una sola lista que desplaza, sin listas anidadas).
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { ArrowDown, ArrowUp, CalendarDays, Check, Copy, FileDown, Play, Plus, QrCode, Search, Trash2, X } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { ListRow } from '../ui/ListRow';
import { enterAt } from '../ui/motion';
import { BlockIcon } from '../ValeriaBlockIcons';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { ValeriaQrScanModal } from '../ValeriaQrScanModal';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import type { PortableSupports } from '../valeriaApoyosCodec';
import type { Actividad, Alumno, DiaSemana, ModoSesion, Rutina } from './aulaTypes';
import { buildAulaCatalog, filtrarPorApoyos, type ActividadAula, type AulaArea } from './aulaCatalog';
import { AULA_TEMPLATES, buildTemplateSteps, importPaseCodeToAulaSteps, type AulaTemplateId } from './aulaTemplates';
import { aplicarApoyosAlumno, eliminarRutina, guardarRutina, newPid, readAlumnos, readRutinas } from './aulaStore';
import { ActIcon, Avatar, Chip, SectionTitle } from './aulaUi';

const MIN_PASOS = 3;
const MAX_PASOS = 6;
const MODOS: ModoSesion[] = ['turnos', 'pizarra', 'autonomo'];
const DIAS_LUNES_PRIMERO: DiaSemana[] = [1, 2, 3, 4, 5, 6, 0];
const AREAS: AulaArea[] = ['audicion', 'lenguaje', 'tea', 'dislexia', 'pares', 'vocabulario', 'sensorial', 'escritura', 'aventuras', 'steam'];

const norm = (x: string): string => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Params = { rutinaId?: string; ver?: 'rutinas' };

export const AulaPlanScreen: React.FC<{ navigation: any; route?: { params?: Params } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const params = route?.params;
  const { width } = useWindowDimensions();
  // Por debajo de 360 px no caben título y tres toques de 44 px en una fila: los controles bajan (§1c).
  const estrecho = width < 360;

  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [rutinas, setRutinas] = useState<Rutina[]>([]);
  const [tab, setTab] = useState<'nueva' | 'rutinas'>(params?.ver === 'rutinas' ? 'rutinas' : 'nueva');
  const [vista, setVista] = useState<'editor' | 'catalogo'>('editor');

  const [rutinaId, setRutinaId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [pasos, setPasos] = useState<Actividad[]>([]);
  const [sel, setSel] = useState<string[]>([]);
  const [modo, setModo] = useState<ModoSesion>('turnos');
  const [avisoAuto, setAvisoAuto] = useState('');
  const [dia, setDia] = useState<DiaSemana | undefined>(undefined);
  const [intento, setIntento] = useState(false);
  const [guardada, setGuardada] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importErr, setImportErr] = useState('');
  const [pendingApoyos, setPendingApoyos] = useState<PortableSupports | null>(null);
  const [apoyosTargetPid, setApoyosTargetPid] = useState('');

  const [busca, setBusca] = useState('');
  const [area, setArea] = useState<AulaArea | 'todas'>('todas');
  const [grupoFiltro, setGrupoFiltro] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const catalogo = useMemo(() => buildAulaCatalog(getUiLang()), [t]);
  const porId = useMemo(() => new Map(catalogo.map((x) => [x.id, x])), [catalogo]);

  const cargarRutina = useCallback((r: Rutina) => {
    setRutinaId(r.id); setTitulo(r.titulo); setPasos(r.pasos);
    setSel(r.modo === 'autonomo' ? r.alumnos.slice(0, 1) : r.alumnos);
    setModo(r.modo); setDia(r.dia); setAvisoAuto(''); setIntento(false); setGuardada(false); setTab('nueva'); setVista('editor');
  }, []);

  const cargar = useCallback(async () => {
    const [al, ru] = await Promise.all([readAlumnos(), readRutinas()]);
    setAlumnos(al); setRutinas(ru);
    return ru;
  }, []);

  useEffect(() => {
    void cargar().then((ru) => {
      const r = params?.rutinaId ? ru.find((x) => x.id === params.rutinaId) : undefined;
      if (r) cargarRutina(r);
    });
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation, cargar, cargarRutina, params?.rutinaId]);

  const gruposDisponibles = useMemo(() => {
    const set = new Set<string>();
    for (const al of alumnos) if (al.etiquetaGrupo?.trim()) set.add(al.etiquetaGrupo.trim());
    return [...set].sort((x, y) => x.localeCompare(y));
  }, [alumnos]);

  const alumnosVisibles = useMemo(
    () => (grupoFiltro ? alumnos.filter((al) => al.etiquetaGrupo?.trim() === grupoFiltro) : alumnos),
    [alumnos, grupoFiltro],
  );

  const alumnosSel = useMemo(() => alumnos.filter((al) => sel.includes(al.pid)), [alumnos, sel]);
  const sinRuido = useMemo(() => alumnosSel.filter((al) => al.apoyos.includes('sin_ruido')), [alumnosSel]);
  const nombresSinRuido = sinRuido.map((al) => al.alias).join(', ');
  const visibles = useMemo(() => (sinRuido.length ? filtrarPorApoyos(catalogo, ['sin_ruido']) : catalogo), [catalogo, sinRuido.length]);
  const ocultas = catalogo.length - visibles.length;

  const titulos = (p: Actividad): string => porId.get(p.id)?.titulo ?? p.titulo;
  const areaDe = (p: Actividad): string => {
    const x = porId.get(p.id);
    return x ? a.areas[x.area] : '';
  };

  const lista = useMemo(() => {
    const q = norm(busca.trim());
    return visibles.filter((x) => {
      if (area !== 'todas' && x.area !== area) return false;
      if (!q) return true;
      return norm(x.titulo).includes(q) || norm(a.areas[x.area]).includes(q);
    });
  }, [visibles, busca, area, a]);

  const errores: string[] = [];
  if (pasos.length < MIN_PASOS || pasos.length > MAX_PASOS) errores.push(a.errSteps(pasos.length));
  if (sel.length === 0) errores.push(a.errAlumnos);

  // Rincón autónomo: un solo alumno. Al elegirlo con varios marcados se queda el primero y se avisa.
  const elegirModo = (m: ModoSesion) => {
    void Haptics.selectionAsync();
    if (m === 'autonomo' && sel.length > 1) {
      const primero = alumnos.find((al) => al.pid === sel[0]);
      setSel(sel.slice(0, 1));
      setAvisoAuto(a.autoKept(primero ? primero.alias : ''));
    } else setAvisoAuto('');
    setModo(m);
  };
  const alternarAlumno = (pid: string) => {
    void Haptics.selectionAsync();
    setAvisoAuto('');
    if (modo === 'autonomo') { setSel((prev) => (prev.includes(pid) ? [] : [pid])); return; }
    setSel((prev) => (prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]));
  };
  const visiblesPids = useMemo(() => alumnosVisibles.map((al) => al.pid), [alumnosVisibles]);
  const todos = alumnosVisibles.length > 0 && visiblesPids.every((id) => sel.includes(id));
  const alternarTodos = () => {
    void Haptics.selectionAsync();
    setAvisoAuto('');
    if (todos) {
      setSel((prev) => prev.filter((id) => !visiblesPids.includes(id)));
    } else {
      setSel((prev) => [...new Set([...prev, ...visiblesPids])]);
    }
  };
  const marcarPresentesHoy = () => {
    void Haptics.selectionAsync();
    if (modo === 'autonomo') {
      const first = visiblesPids[0];
      if (first) setSel([first]);
      return;
    }
    setSel((prev) => [...new Set([...prev, ...visiblesPids])]);
  };
  const limpiarSeleccion = () => {
    void Haptics.selectionAsync();
    setSel([]);
    setAvisoAuto('');
  };

  const aplicarPlantilla = (tplId: AulaTemplateId) => {
    const spec = AULA_TEMPLATES.find((x) => x.id === tplId);
    if (!spec) return;
    void Haptics.selectionAsync();
    const steps = buildTemplateSteps(tplId, catalogo, sinRuido.length > 0);
    setPasos(steps);
    elegirModo(spec.modo);
    if (!titulo.trim()) setTitulo(a.templateTitles[tplId]);
  };

  const procesarCodigoImportado = async (raw: string) => {
    setImportErr('');
    const res = await importPaseCodeToAulaSteps(raw, catalogo, sinRuido.length > 0);
    if (!res.ok) {
      setImportErr(
        res.reason === 'no_link' ? a.importPlanErrNoLink
          : res.reason === 'unverified' ? a.importPlanErrUnverified
            : res.reason === 'empty' ? a.importPlanErrEmpty
              : a.importPlanErrBad,
      );
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (res.pasos.length > 0) {
      setPasos(res.pasos);
      setAvisoAuto(a.importPlanOk(res.pasos.length));
    }
    setImportOpen(false);
    setImportCode('');
    if (res.apoyos && alumnos.length > 0) {
      const target = sel.length === 1 ? sel[0] : alumnos[0].pid;
      setApoyosTargetPid(target);
      setPendingApoyos(res.apoyos);
    }
  };

  const confirmarAplicarApoyos = async () => {
    if (!pendingApoyos || !apoyosTargetPid) { setPendingApoyos(null); return; }
    const updated = await aplicarApoyosAlumno(apoyosTargetPid, pendingApoyos);
    setPendingApoyos(null);
    if (updated) {
      await cargar();
      if (!sel.includes(updated.pid)) setSel((prev) => [...prev, updated.pid]);
      setAvisoAuto(a.apoyosApplied(updated.alias));
    }
  };

  const anadir = (x: ActividadAula) => {
    if (pasos.length >= MAX_PASOS || pasos.some((p) => p.id === x.id)) return;
    void Haptics.selectionAsync();
    setPasos((prev) => [...prev, { id: x.id, tipo: x.tipo, ref: x.ref, titulo: x.titulo, icono: x.icono }]);
  };
  const mover = (i: number, d: -1 | 1) => {
    void Haptics.selectionAsync();
    setPasos((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const c = [...prev];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  };
  const quitar = (i: number) => { void Haptics.selectionAsync(); setPasos((prev) => prev.filter((_, k) => k !== i)); };

  const nueva = () => {
    setRutinaId(null); setTitulo(''); setPasos([]); setSel([]); setModo('turnos'); setDia(undefined);
    setIntento(false); setGuardada(false); setAvisoAuto(''); setTab('nueva'); setVista('editor');
  };

  const duplicar = () => {
    void Haptics.selectionAsync();
    setRutinaId(null);
    setDia(undefined);
    setGuardada(false);
    setAvisoAuto(a.duplicatedHint);
  };

  const guardar = async () => {
    setIntento(true);
    if (errores.length) return;
    const r: Rutina = {
      id: rutinaId ?? newPid(), titulo: titulo.trim() || a.nameDefault, pasos, alumnos: sel, modo,
      ...(dia === undefined ? {} : { dia }),
    };
    if (!(await guardarRutina(r))) return;
    setRutinaId(r.id);
    setGuardada(true);
    await cargar();
    timer.current = setTimeout(() => navigation.goBack(), 800);
  };

  /** Abre la sesión tal como está en el editor, sin guardarla como rutina. */
  const empezarAhora = () => {
    setIntento(true);
    if (errores.length) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('AulaSesion', {
      sesion: { id: rutinaId ?? newPid(), titulo: titulo.trim() || a.nameDefault, pasos, alumnos: sel, modo },
    });
  };

  const eliminar = async () => {
    setBorrar(false);
    if (rutinaId) await eliminarRutina(rutinaId);
    await cargar();
    nueva();
    setTab('rutinas');
  };

  const nombreDia = (d: DiaSemana | undefined): string => (d === undefined ? a.rutinaSinDia : a.dayLong[d]);

  // ── Vista: buscador de actividades ────────────────────────────────────────
  if (vista === 'catalogo') {
    const lleno = pasos.length >= MAX_PASOS;
    return (
      <View style={s.flex}>
        <ScreenHeader
          onBack={() => setVista('editor')} backLabel={t.common.back}
          kicker={a.kicker} title={a.pickTitle} subtitle={a.stepsCount(pasos.length)}
        />
        <FlatList
          style={s.flex} contentContainerStyle={s.scroll} data={lista} keyExtractor={(x) => x.id}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          ListHeaderComponent={(
            <View style={s.pickHead}>
              <View style={s.search}>
                <Search size={20} color={V.color.textSecondary} strokeWidth={2.4} />
                <TextInput
                  value={busca} onChangeText={setBusca} placeholder={a.pickSearch} placeholderTextColor="#6b7280"
                  accessibilityLabel={a.pickSearch} style={s.searchInput} autoCorrect={false}
                />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.areaRow}>
                <Chip role="radio" label={a.pickAll} on={area === 'todas'} onPress={() => setArea('todas')} />
                {AREAS.map((k) => (
                  <Chip key={k} role="radio" label={a.areas[k]} on={area === k} onPress={() => setArea(k)} />
                ))}
              </ScrollView>
              {ocultas > 0 && (
                <View style={s.hidden}>
                  <BlockIcon name="speakerOff" color="#8a4b00" size={20} />
                  <Text style={s.hiddenTxt}>{a.pickHidden(ocultas, nombresSinRuido)}</Text>
                </View>
              )}
              {lleno && <Text style={s.fullTxt}>{a.stepsFull}</Text>}
            </View>
          )}
          ListEmptyComponent={<Text style={s.empty}>{a.pickEmpty}</Text>}
          renderItem={({ item, index }) => {
            const ya = pasos.some((p) => p.id === item.id);
            return (
              <Animated.View entering={enterAt(index)}>
                <Pressable
                  onPress={() => anadir(item)} disabled={ya || lleno}
                  accessibilityRole="button" accessibilityLabel={ya ? `${item.titulo}. ${a.pickAdded}` : a.pickAdd(item.titulo)}
                  accessibilityState={{ disabled: ya || lleno }}
                  style={[s.act, ya && s.actOn]}
                >
                  <View style={s.actIcon}><ActIcon tipo={item.tipo} ref_={item.ref} icono={item.icono} color="#00756f" /></View>
                  <View style={s.actTxt}>
                    <Text style={s.actTitle} numberOfLines={2}>{item.titulo}</Text>
                    <Text style={s.actArea} numberOfLines={1}>{a.areas[item.area]}</Text>
                  </View>
                  {ya
                    ? <View style={s.actDone}><Check size={18} color="#ffffff" strokeWidth={3.4} /></View>
                    : <View style={[s.actAdd, lleno && s.actAddOff]}><Plus size={22} color="#0b1220" strokeWidth={3} /></View>}
                </Pressable>
              </Animated.View>
            );
          }}
        />
        <View style={s.footer}>
          <Button onPress={() => setVista('editor')} accessibilityLabel={a.pickDone} className="h-14 rounded-2xl bg-[#00c4bd]">
            <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{`${a.pickDone} · ${a.stepsCount(pasos.length)}`}</UiText>
          </Button>
        </View>
      </View>
    );
  }

  // ── Vista: editor ─────────────────────────────────────────────────────────
  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={a.planTitle} subtitle={a.planSub}
      />
      <View style={s.tabs} accessibilityRole="tablist">
        <Pressable onPress={() => setTab('nueva')} accessibilityRole="tab" accessibilityState={{ selected: tab === 'nueva' }} style={[s.tab, tab === 'nueva' && s.tabOn]}>
          <Text style={[s.tabTxt, tab === 'nueva' && s.tabTxtOn]} numberOfLines={1}>{rutinaId ? titulo.trim() || a.nameDefault : a.tabNueva}</Text>
        </Pressable>
        <Pressable onPress={() => setTab('rutinas')} accessibilityRole="tab" accessibilityState={{ selected: tab === 'rutinas' }} style={[s.tab, tab === 'rutinas' && s.tabOn]}>
          <Text style={[s.tabTxt, tab === 'rutinas' && s.tabTxtOn]} numberOfLines={1}>{a.tabRutinas(rutinas.length)}</Text>
        </Pressable>
      </View>

      {tab === 'rutinas' ? (
        <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {rutinas.length === 0 && <Text style={s.empty}>{a.rutinasEmpty}</Text>}
          {rutinas.map((r, i) => (
            <ListRow
              key={r.id} index={i} iconNode={CalendarDays}
              title={r.titulo} subtitle={a.rutinaMeta(nombreDia(r.dia), r.pasos.length, r.alumnos.length)}
              accent="#00756f" tint="#e6f9f8" onPress={() => cargarRutina(r)} accessibilityLabel={a.editRutina(r.titulo)}
            />
          ))}
          <View style={s.gap}>
            <Button onPress={nueva} accessibilityLabel={a.newSession} className="h-12 rounded-2xl bg-[#00c4bd]">
              <Plus size={20} color="#0b1220" strokeWidth={3} />
              <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.newSession}</UiText>
            </Button>
          </View>
        </ScrollView>
      ) : (
        <>
          <ScrollView style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* Plantillas de 1 toque (D2) y puente Logopeda -> Aula (L4) */}
            <SectionTitle hint={a.templatesSub}>{a.templatesTitle}</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tplRow}>
              {AULA_TEMPLATES.map((tpl) => (
                <Chip
                  key={tpl.id}
                  role="button"
                  label={a.templateTitles[tpl.id]}
                  on={false}
                  onPress={() => aplicarPlantilla(tpl.id)}
                />
              ))}
            </ScrollView>
            <Pressable
              onPress={() => { setImportErr(''); setImportOpen(true); }}
              accessibilityRole="button"
              style={s.importBtn}
            >
              <FileDown size={17} color="#005f5b" strokeWidth={2.4} />
              <Text style={s.importBtnTxt}>{a.importPlanBtn}</Text>
            </Pressable>

            {/* Título */}
            <Animated.View entering={enterAt(0)} style={[s.card, { marginTop: 14 }]}>
              <Text style={s.label}>{a.nameLabel}</Text>
              <TextInput
                value={titulo} onChangeText={setTitulo} placeholder={a.namePh} placeholderTextColor="#6b7280"
                maxLength={40} accessibilityLabel={a.nameLabel} style={s.input}
              />
            </Animated.View>

            {/* Alumnos · filtro por grupo y «Presentes hoy» */}
            <SectionTitle>{a.alumnosLabel}</SectionTitle>
            {alumnos.length === 0 ? (
              <View style={s.card}>
                <Text style={s.cardTxt}>{a.alumnosNone}</Text>
                <View style={s.gap}>
                  <Button onPress={() => navigation.navigate('AulaAlumno')} accessibilityLabel={a.alumnosAdd} className="h-12 rounded-2xl bg-[#00c4bd]">
                    <Plus size={20} color="#0b1220" strokeWidth={3} />
                    <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.alumnosAdd}</UiText>
                  </Button>
                </View>
              </View>
            ) : (
              <>
                {gruposDisponibles.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.groupRow}>
                    <Chip role="radio" label={a.groupFilterAll} on={!grupoFiltro} onPress={() => setGrupoFiltro(null)} />
                    {gruposDisponibles.map((g) => (
                      <Chip key={g} role="radio" label={g} on={grupoFiltro === g} onPress={() => setGrupoFiltro(g)} />
                    ))}
                  </ScrollView>
                )}
                <View style={s.attendRow}>
                  <Chip role="button" label={a.presentTodayBtn} on={todos} onPress={marcarPresentesHoy} />
                  {sel.length > 0 && (
                    <Chip role="button" label={a.presentClearBtn} on={false} onPress={limpiarSeleccion} />
                  )}
                </View>
                <View style={s.wrap}>
                  {modo !== 'autonomo' && <Chip label={a.alumnosAll} on={todos} onPress={alternarTodos} />}
                  {alumnosVisibles.map((al) => (
                    <Chip
                      key={al.pid} label={al.alias} on={sel.includes(al.pid)} onPress={() => alternarAlumno(al.pid)}
                      leading={<Avatar avatar={al.avatar} size={26} />}
                    />
                  ))}
                </View>
              </>
            )}
            {(modo === 'autonomo' && alumnos.length > 0) ? (
              <Text style={s.autoLine} role="status">{avisoAuto || a.autoOneHint}</Text>
            ) : !!avisoAuto && (
              <Text style={s.autoLine} role="status">{avisoAuto}</Text>
            )}
            {alumnosSel.some((al) => al.apoyos.length > 0) && (
              <View style={[s.card, s.apoyosBox]}>
                <Text style={s.label}>{a.apoyosGrupo}</Text>
                {alumnosSel.filter((al) => al.apoyos.length > 0).map((al) => (
                  <Text key={al.pid} style={s.apoyoLine}>
                    <Text style={s.apoyoWho}>{al.alias}: </Text>
                    {al.apoyos.map((ap) => a.apoyos[ap].label).join(' · ')}
                  </Text>
                ))}
              </View>
            )}

            {/* Pasos */}
            <SectionTitle>{`${a.stepsLabel} · ${a.stepsCount(pasos.length)}`}</SectionTitle>
            {pasos.length === 0 && <Text style={s.emptyLeft}>{a.stepsEmpty}</Text>}
            {pasos.map((p, i) => {
              const ruido = !!porId.get(p.id)?.ruido && sinRuido.length > 0;
              const ctrls = (
                <View style={s.ctrls}>
                  <IconBtn label={a.stepUp(titulos(p))} off={i === 0} onPress={() => mover(i, -1)}><ArrowUp size={22} color="#1f2937" strokeWidth={2.4} /></IconBtn>
                  <IconBtn label={a.stepDown(titulos(p))} off={i === pasos.length - 1} onPress={() => mover(i, 1)}><ArrowDown size={22} color="#1f2937" strokeWidth={2.4} /></IconBtn>
                  <IconBtn label={a.stepRemove(titulos(p))} onPress={() => quitar(i)}><X size={22} color="#b91c1c" strokeWidth={2.6} /></IconBtn>
                </View>
              );
              return (
                <Animated.View key={p.id} entering={enterAt(i)} style={s.paso}>
                  <View style={s.pasoRow}>
                    <View style={s.actIcon}>
                      <ActIcon tipo={p.tipo} ref_={p.ref} icono={p.icono} color="#00756f" />
                      <View style={s.num}><Text style={s.numTxt}>{i + 1}</Text></View>
                    </View>
                    <View style={s.actTxt}>
                      <Text style={s.actTitle} numberOfLines={2}>{titulos(p)}</Text>
                      <Text style={s.actArea} numberOfLines={1}>{areaDe(p)}</Text>
                    </View>
                    {!estrecho && ctrls}
                  </View>
                  {ruido && <Text style={s.noise}>{a.stepNoise(nombresSinRuido)}</Text>}
                  {estrecho && <View style={s.ctrlsBelow}>{ctrls}</View>}
                </Animated.View>
              );
            })}
            <View style={s.gap}>
              <Button
                variant="outline" onPress={() => { setBusca(''); setArea('todas'); setVista('catalogo'); }}
                disabled={pasos.length >= MAX_PASOS} accessibilityLabel={a.stepsAdd} className="h-12 rounded-2xl border-[#00756f] bg-white"
              >
                <Plus size={20} color="#00756f" strokeWidth={3} />
                <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{pasos.length >= MAX_PASOS ? a.stepsFull : a.stepsAdd}</UiText>
              </Button>
            </View>

            {/* Modo */}
            <SectionTitle>{a.modoLabel}</SectionTitle>
            <View style={s.modos}>
              {MODOS.map((m) => {
                const on = modo === m;
                return (
                  <Pressable
                    key={m} onPress={() => elegirModo(m)}
                    accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
                    accessibilityLabel={`${a.modos[m].label}. ${a.modos[m].desc}`}
                    style={[s.modo, on && s.modoOn]}
                  >
                    <View style={s.apoyoTxt}>
                      <Text style={[s.modoLabel, on && s.modoLabelOn]}>{a.modos[m].label}</Text>
                      <Text style={s.modoDesc}>{a.modos[m].desc}</Text>
                    </View>
                    <View style={[s.radio, on && s.radioOn]}>{on && <View style={s.radioDot} />}</View>
                  </Pressable>
                );
              })}
            </View>

            {/* Rutina semanal */}
            <SectionTitle hint={a.rutinaSub}>{a.rutinaLabel}</SectionTitle>
            <View style={s.wrap}>
              <Chip role="radio" label={a.dayNone} on={dia === undefined} onPress={() => setDia(undefined)} />
              {DIAS_LUNES_PRIMERO.map((d) => (
                <Chip key={d} role="radio" label={a.dayShort[d]} accessibilityLabel={a.dayLong[d]} on={dia === d} onPress={() => setDia(d)} />
              ))}
            </View>

            {rutinaId && (
              <View style={s.gapBig}>
                <Button variant="outline" onPress={duplicar} accessibilityLabel={a.duplicateBtn} className="mb-3 h-12 rounded-2xl border-[#00756f] bg-white">
                  <Copy size={18} color="#005f5b" strokeWidth={2.2} />
                  <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.duplicateBtn}</UiText>
                </Button>
                <Button variant="outline" onPress={() => setBorrar(true)} accessibilityLabel={a.deleteRutina} className="h-12 rounded-2xl border-[#e5b4b4] bg-white">
                  <Trash2 size={18} color="#b91c1c" strokeWidth={2.2} />
                  <UiText className="text-base text-[#b91c1c]" style={{ fontFamily: FONT.bodyBlack }}>{a.deleteRutina}</UiText>
                </Button>
              </View>
            )}
          </ScrollView>

          <View style={s.footer}>
            {intento && errores.length > 0 && (
              <View style={s.errBox} role="alert">
                {errores.map((e) => <Text key={e} style={s.errTxt}>{e}</Text>)}
              </View>
            )}
            <Button onPress={empezarAhora} accessibilityLabel={a.startNowA11y} className="h-14 rounded-2xl bg-[#00c4bd]">
              <Play size={20} color="#0b1220" fill="#0b1220" strokeWidth={2} />
              <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.startNow}</UiText>
            </Button>
            <Button variant="outline" onPress={() => void guardar()} accessibilityLabel={a.saveRutina} className="mt-2 h-12 rounded-2xl border-[#00756f] bg-white">
              {guardada ? <Check size={20} color="#005f5b" strokeWidth={3.2} /> : null}
              <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{guardada ? a.savedRutina : a.saveRutina}</UiText>
            </Button>
          </View>
        </>
      )}

      <Dialog open={borrar} onOpenChange={setBorrar}>
        <DialogContent closeLabel={t.common.close}>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">{a.deleteRutinaTitle(titulo.trim() || a.nameDefault)}</DialogTitle>
            <DialogDescription className="text-sm font-semibold leading-5">{a.deleteRutinaBody}</DialogDescription>
          </DialogHeader>
          <Button onPress={() => void eliminar()} accessibilityLabel={a.deleteConfirm} className="h-12 rounded-2xl bg-[#b91c1c]">
            <UiText className="text-base text-white" style={{ fontFamily: FONT.display }}>{a.deleteConfirm}</UiText>
          </Button>
          <Button variant="outline" onPress={() => setBorrar(false)} accessibilityLabel={t.common.cancel} className="h-12 rounded-2xl bg-white">
            <UiText className="text-base text-[#1f2937]" style={{ fontFamily: FONT.bodyBlack }}>{t.common.cancel}</UiText>
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent closeLabel={t.common.close}>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">{a.importPlanTitle}</DialogTitle>
            <DialogDescription className="text-sm font-semibold leading-5">
              {`${a.importPlanBody} ${a.planImportHintWithApoyos}`}
            </DialogDescription>
          </DialogHeader>
          <TextInput
            value={importCode}
            onChangeText={setImportCode}
            placeholder={a.importPlanPh}
            placeholderTextColor="#6b7280"
            multiline
            autoCapitalize="none"
            style={s.importInput}
            accessibilityLabel={a.importPlanTitle}
          />
          {!!importErr && <Text style={s.errTxt} role="alert">{importErr}</Text>}
          <Button onPress={() => void procesarCodigoImportado(importCode)} disabled={!importCode.trim()} accessibilityLabel={a.importPlanConfirm} className="h-12 rounded-2xl bg-[#00c4bd]">
            <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.importPlanConfirm}</UiText>
          </Button>
          <Button variant="outline" onPress={() => setScanOpen(true)} accessibilityLabel={a.planImportScanBtn} className="h-12 rounded-2xl border-[#00756f] bg-white">
            <QrCode size={18} color="#005f5b" strokeWidth={2.4} />
            <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.planImportScanBtn}</UiText>
          </Button>
          <Button variant="outline" onPress={() => setImportOpen(false)} accessibilityLabel={t.common.cancel} className="h-12 rounded-2xl bg-white">
            <UiText className="text-base text-[#1f2937]" style={{ fontFamily: FONT.bodyBlack }}>{t.common.cancel}</UiText>
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pendingApoyos} onOpenChange={(o) => { if (!o) setPendingApoyos(null); }}>
        <DialogContent closeLabel={t.common.close}>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">
              {a.apoyosConfirmTitle(alumnos.find((x) => x.pid === apoyosTargetPid)?.alias || a.alumnosLabel)}
            </DialogTitle>
            <DialogDescription className="text-sm font-semibold leading-5">{a.apoyosConfirmBody}</DialogDescription>
          </DialogHeader>
          {pendingApoyos && (
            <>
              <View style={s.wrap}>
                {pendingApoyos.apoyos.map((ap) => (
                  <Chip key={ap} role="button" label={a.apoyos[ap].label} on onPress={() => {}} />
                ))}
              </View>
              {alumnos.length > 1 && (
                <>
                  <Text style={s.apoyoWho}>{a.apoyosChooseStudent}</Text>
                  <View style={s.wrap}>
                    {alumnos.map((al) => (
                      <Chip
                        key={al.pid}
                        role="radio"
                        label={al.alias}
                        on={apoyosTargetPid === al.pid}
                        onPress={() => setApoyosTargetPid(al.pid)}
                      />
                    ))}
                  </View>
                </>
              )}
              <Button onPress={() => void confirmarAplicarApoyos()} accessibilityLabel={a.apoyosConfirmApply} className="h-12 rounded-2xl bg-[#00c4bd]">
                <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.apoyosConfirmApply}</UiText>
              </Button>
              <Button variant="outline" onPress={() => setPendingApoyos(null)} accessibilityLabel={t.common.cancel} className="h-12 rounded-2xl bg-white">
                <UiText className="text-base text-[#1f2937]" style={{ fontFamily: FONT.bodyBlack }}>{t.common.cancel}</UiText>
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ValeriaQrScanModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScanned={(code) => {
          setScanOpen(false);
          setImportCode(code);
          void procesarCodigoImportado(code);
        }}
      />
    </View>
  );
};

const IconBtn: React.FC<{ label: string; onPress: () => void; off?: boolean; children: React.ReactNode }> = ({ label, onPress, off, children }) => (
  <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!off }} style={[s.iconBtn, off && s.iconBtnOff]}>
    {children}
  </Pressable>
);

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 28 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 14 },
  tab: {
    flexShrink: 1, flexGrow: 1, flexBasis: 0, minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 12, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e3dccf',
  },
  tabOn: { backgroundColor: '#e6f9f8', borderColor: '#00756f' },
  tabTxt: { fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textSecondary },
  tabTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16 },
  cardTxt: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary },
  label: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: V.color.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 50,
    fontFamily: FONT.display, fontSize: 20, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tplRow: { gap: 8, paddingRight: 8, paddingBottom: 2 },
  groupRow: { gap: 8, paddingRight: 8, marginBottom: 8 },
  attendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  gap: { marginTop: 12 },
  gapBig: { marginTop: 26 },
  apoyosBox: { marginTop: 12, backgroundColor: '#f6f9f8' },
  autoLine: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: '#6b3a00', marginTop: 10, marginLeft: 4 },
  apoyoLine: { fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: V.color.textSecondary, marginTop: 2 },
  apoyoWho: { fontFamily: FONT.bodyBlack, color: V.color.textPrimary },
  empty: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary, textAlign: 'center', paddingVertical: 28, paddingHorizontal: 12 },
  emptyLeft: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary, marginBottom: 6, marginLeft: 4 },

  paso: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8', borderLeftWidth: 6, borderLeftColor: '#00756f', padding: 12, marginBottom: 10 },
  pasoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  num: { position: 'absolute', top: -6, left: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#0b1220', alignItems: 'center', justifyContent: 'center' },
  numTxt: { fontFamily: FONT.display, fontSize: 13, color: '#ffffff' },
  actIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  actTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  actTitle: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: V.color.textPrimary },
  actArea: { fontFamily: FONT.bodyBold, fontSize: 13, color: V.color.textSecondary, marginTop: 1 },
  noise: { fontFamily: FONT.bodyBlack, fontSize: 13.5, lineHeight: 18, color: '#8a4b00', backgroundColor: '#fff3e0', borderRadius: 10, padding: 8, marginTop: 8 },
  ctrls: { flexDirection: 'row', justifyContent: 'flex-end', gap: 2 },
  ctrlsBelow: { marginTop: 6, alignItems: 'flex-end' },
  iconBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f1e8' },
  iconBtnOff: { opacity: 0.35 },

  modos: { gap: 10 },
  modo: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 14, borderRadius: 18, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e3dccf' },
  modoOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  apoyoTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  modoLabel: { fontFamily: FONT.display, fontSize: 17, lineHeight: 21, color: V.color.textPrimary },
  modoLabelOn: { color: '#005f5b' },
  modoDesc: { fontFamily: FONT.body, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 2 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#9aa8a6', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  radioOn: { borderColor: '#00756f' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#00756f' },

  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14, backgroundColor: V.color.pageBg, borderTopWidth: 1, borderTopColor: '#ece5d8' },
  errBox: { backgroundColor: '#fff1f2', borderRadius: 12, padding: 10, marginBottom: 10, gap: 2 },
  errTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, lineHeight: 19, color: '#9f1239' },

  // Buscador de actividades
  pickHead: { gap: 10, marginBottom: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#cfd8d6' },
  searchInput: { flexShrink: 1, flexGrow: 1, minWidth: 0, minHeight: 48, fontFamily: FONT.bodyBold, fontSize: 16, color: V.color.textPrimary },
  areaRow: { gap: 8, paddingRight: 8 },
  hidden: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 14, backgroundColor: '#fff3e0', borderWidth: 1, borderColor: '#f3d3a4' },
  hiddenTxt: { flexShrink: 1, fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: '#6b3a00' },
  fullTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#6b3a00' },
  act: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, padding: 12, borderRadius: 18, backgroundColor: '#ffffff',
    borderWidth: 1.5, borderColor: '#e3dccf', marginBottom: 8,
  },
  actOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  actAdd: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#ffd23f', alignItems: 'center', justifyContent: 'center' },
  actAddOff: { opacity: 0.4 },
  actDone: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#00756f', alignItems: 'center', justifyContent: 'center' },
  importBtn: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, marginTop: 8,
    paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#9ed9d5', backgroundColor: '#f6f9f8',
  },
  importBtnTxt: { fontFamily: FONT.bodyBlack, fontSize: 13.5, color: '#005f5b' },
  importInput: {
    borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10,
    minHeight: 88, textAlignVertical: 'top', fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
});

export default AulaPlanScreen;
