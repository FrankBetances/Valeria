// ============================================================================
// Valeria+ · Modo aula · Piezas de la sesión (P7)
//
// Agenda «primero → después», temporizador de transición (arco SVG con
// Reanimated), hoja inferior, hoja de registro rápido, pulsación larga para
// salir del rincón autónomo y estrellas del aula. Sin estilos de pantalla.
//
// Reglas de la sesión: predecible, sin sorpresas sonoras (aquí no suena nada)
// y con el control siempre en manos del docente.
// ============================================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSequence,
  withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Check, ChevronRight, HandHelping, Lock, SkipForward, Star, CircleX } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import type { Actividad, Alumno, Ayuda, Resultado } from './aulaTypes';
import { ActIcon, Avatar, Chip } from './aulaUi';
import type { AulaTextos } from './aulaVoz';

const INK = '#0b1220';
const VERDE = '#00756f';

// ── Agenda «primero → después» ──────────────────────────────────────────────
export type EstadoPaso = 'hecho' | 'saltado' | 'ahora' | 'despues' | 'mas_tarde';
export interface PasoAgenda { act: Actividad; titulo: string; estado: EstadoPaso; n: number }

export const Agenda: React.FC<{ pasos: PasoAgenda[]; a: AulaTextos; k?: number; grande?: boolean }> = ({ pasos, a, k = 1, grande = false }) => {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const xs = useRef<Record<number, number>>({});
  const actual = pasos.find((p) => p.estado === 'ahora')?.n;
  useEffect(() => {
    if (actual === undefined) return;
    const x = xs.current[actual];
    if (x !== undefined) scroll.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
  }, [actual]);

  const ancho = Math.round((grande ? 140 : 100) * (k > 1 ? 1.15 : 1));
  const etiqueta: Record<EstadoPaso, string> = {
    hecho: a.agendaDone, saltado: a.agendaSkipped, ahora: a.agendaNow, despues: a.agendaNext, mas_tarde: a.agendaLater,
  };
  return (
    <View accessible={false} accessibilityLabel={a.agendaA11y}>
      <ScrollView
        ref={scroll} horizontal showsHorizontalScrollIndicator={false}
        contentContainerStyle={ag.row} accessibilityLabel={a.agendaA11y}
      >
        {pasos.map((p, i) => {
          const hecho = p.estado === 'hecho';
          const saltado = p.estado === 'saltado';
          const ahora = p.estado === 'ahora';
          return (
            <React.Fragment key={p.act.id}>
              {i > 0 && <ChevronRight size={18} color="#8a96a3" strokeWidth={2.6} style={ag.arrow} />}
              <View
                onLayout={(e) => { xs.current[p.n] = e.nativeEvent.layout.x; }}
                accessible accessibilityLabel={a.agendaItemA11y(p.n, p.titulo, etiqueta[p.estado])}
                style={[ag.card, { width: ancho }, ahora && ag.cardNow, hecho && ag.cardDone, saltado && ag.cardSkip]}
              >
                <View style={[ag.cap, ahora && ag.capNow, hecho && ag.capDone]}>
                  {hecho && <Check size={13} color="#ffffff" strokeWidth={3.6} />}
                  {saltado && <SkipForward size={13} color="#6b7280" strokeWidth={2.6} />}
                  <Text style={[ag.capTxt, ahora && ag.capTxtNow, hecho && ag.capTxtDone]} numberOfLines={1}>{etiqueta[p.estado]}</Text>
                </View>
                <View style={[ag.plate, ahora && ag.plateNow, (hecho || saltado) && ag.plateOff, { width: 44 * (grande ? 1.2 : 1), height: 44 * (grande ? 1.2 : 1) }]}>
                  <ActIcon tipo={p.act.tipo} ref_={p.act.ref} icono={p.act.icono} color={ahora ? INK : '#00756f'} size={Math.round(24 * (grande ? 1.2 : 1))} />
                </View>
                <Text
                  style={[ag.title, { fontSize: Math.round(13 * (k > 1 ? 1.2 : 1)), lineHeight: Math.round(16 * (k > 1 ? 1.2 : 1)) }, hecho && ag.titleDone]}
                  numberOfLines={3}
                >
                  {p.titulo}
                </Text>
              </View>
            </React.Fragment>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ── Temporizador de transición ─────────────────────────────────────────────
const ACircle = Animated.createAnimatedComponent(Circle);

/**
 * Arco que se vacía en `seconds` segundos. Es información, no adorno: no se
 * detiene con «reducir movimiento» (`ReduceMotion.Never`), pero no suena ni vibra.
 * Llama a `onDone` una sola vez por `runKey`.
 */
export const TransitionArc: React.FC<{
  seconds: number; runKey: number; size: number; color: string; track: string; ink: string;
  label: (s: number) => string; onDone: () => void;
}> = ({ seconds, runKey, size, color, track, ink, label, onDone }) => {
  const stroke = Math.round(size * 0.08);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  const [left, setLeft] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    p.value = 0;
    p.value = withTiming(1, { duration: seconds * 1000, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    const fin = Date.now() + seconds * 1000;
    setLeft(seconds);
    let hecho = false;
    const id = setInterval(() => {
      const resto = Math.ceil((fin - Date.now()) / 1000);
      setLeft(Math.max(0, resto));
      if (resto <= 0 && !hecho) { hecho = true; clearInterval(id); doneRef.current(); }
    }, 200);
    return () => clearInterval(id);
  }, [runKey, seconds, p]);

  const props = useAnimatedProps(() => ({ strokeDashoffset: c * p.value }));
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessible accessibilityRole="timer" accessibilityLabel={label(left)}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={`${c} ${c}`} animatedProps={props}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: FONT.display, fontSize: Math.round(size * 0.34), color: ink }} importantForAccessibility="no">{left}</Text>
    </View>
  );
};

// ── Hoja inferior ──────────────────────────────────────────────────────────
/**
 * Hoja que sube desde abajo. Sin `onClose` no se puede cerrar tocando fuera ni
 * con el botón atrás: la hoja de registro solo se cierra guardando u omitiendo.
 */
export const Sheet: React.FC<{ visible: boolean; label: string; onClose?: () => void; overlay?: React.ReactNode; children: React.ReactNode }> = ({ visible, label, onClose, overlay, children }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose ?? (() => {})} statusBarTranslucent>
    <View style={sh.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} importantForAccessibility="no" />
      <View style={sh.panel} accessibilityViewIsModal accessibilityLabel={label}>
        <View style={sh.handle} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={sh.body}>
          {children}
        </ScrollView>
      </View>
      {overlay}
    </View>
  </Modal>
);

// ── Hoja de registro rápido ────────────────────────────────────────────────
const AYUDAS: Ayuda[] = ['fisica', 'modelado', 'gestual', 'verbal', 'visual'];

export interface RegistroSheetProps {
  a: AulaTextos; alumno: Alumno; actividadTitulo: string; siguiente: string; error?: string;
  onSave: (r: { resultado: Resultado; ayuda?: Ayuda; nota?: string }) => void; onOmit: () => void;
}

export const RegistroSheet: React.FC<RegistroSheetProps> = ({ a, alumno, actividadTitulo, siguiente, error, onSave, onOmit }) => {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [ayuda, setAyuda] = useState<Ayuda | undefined>(undefined);
  const [notaAbierta, setNotaAbierta] = useState(false);
  const [nota, setNota] = useState('');

  const elegir = (r: Resultado) => {
    void Haptics.selectionAsync();
    setResultado(r);
    if (r !== 'con_ayuda') setAyuda(undefined);
  };
  const botones: { r: Resultado; label: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; on: string; ink: string }[] = [
    { r: 'logrado', label: a.resLogrado, Icon: Check, on: '#047857', ink: '#065f46' },
    { r: 'con_ayuda', label: a.resConAyuda, Icon: HandHelping, on: '#b45309', ink: '#7c3a05' },
    { r: 'no_logrado', label: a.resNoLogrado, Icon: CircleX, on: '#475569', ink: '#334155' },
  ];
  return (
    <View>
      <View style={rg.who}>
        <Avatar avatar={alumno.avatar} size={44} />
        <View style={rg.whoTxt}>
          <Text style={rg.title} numberOfLines={2}>{a.sheetTitle(alumno.alias)}</Text>
          <Text style={rg.act} numberOfLines={2}>{a.sheetActivity(actividadTitulo)}</Text>
        </View>
      </View>

      <View style={rg.big} accessibilityRole="radiogroup">
        {botones.map(({ r, label, Icon, on, ink }) => {
          const sel = resultado === r;
          return (
            <Pressable
              key={r} onPress={() => elegir(r)} accessibilityRole="radio" accessibilityLabel={label}
              accessibilityState={{ selected: sel, checked: sel }}
              style={[rg.bigBtn, sel && { backgroundColor: on, borderColor: on }]}
            >
              <Icon size={28} color={sel ? '#ffffff' : ink} strokeWidth={2.6} />
              <Text style={[rg.bigTxt, { color: sel ? '#ffffff' : ink }]} numberOfLines={2}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {resultado === 'con_ayuda' && (
        <View style={rg.helpBox}>
          <Text style={rg.label}>{a.sheetHelpTitle}</Text>
          <View style={rg.chips}>
            {AYUDAS.map((k) => (
              <Chip key={k} role="radio" label={a.ayudas[k]} on={ayuda === k} onPress={() => setAyuda(ayuda === k ? undefined : k)} />
            ))}
          </View>
        </View>
      )}

      {notaAbierta ? (
        <View style={rg.noteBox}>
          <Text style={rg.label}>{a.sheetNoteLabel}</Text>
          <TextInput
            value={nota} onChangeText={setNota} placeholder={a.sheetNotePh} placeholderTextColor="#6b7280"
            multiline maxLength={140} accessibilityLabel={a.sheetNoteLabel} style={rg.input}
          />
          <Text style={rg.hint}>{a.sheetNoteHint}</Text>
        </View>
      ) : (
        <Pressable onPress={() => setNotaAbierta(true)} accessibilityRole="button" accessibilityLabel={a.sheetNoteBtn} style={rg.noteBtn}>
          <Text style={rg.noteBtnTxt}>{a.sheetNoteBtn}</Text>
        </Pressable>
      )}

      {!!error && <Text style={rg.err} role="alert">{error}</Text>}

      <Pressable
        onPress={() => resultado && onSave({ resultado, ...(ayuda ? { ayuda } : {}), ...(nota.trim() ? { nota: nota.trim() } : {}) })}
        disabled={!resultado} accessibilityRole="button" accessibilityLabel={siguiente}
        accessibilityState={{ disabled: !resultado }} style={[rg.next, !resultado && rg.nextOff]}
      >
        <Text style={rg.nextTxt} numberOfLines={1}>{resultado ? siguiente : a.sheetPick}</Text>
      </Pressable>
      <Pressable onPress={onOmit} accessibilityRole="button" accessibilityLabel={a.sheetOmit} style={rg.omit}>
        <Text style={rg.omitTxt}>{a.sheetOmit}</Text>
      </Pressable>
    </View>
  );
};

// ── Pulsación larga para salir del rincón autónomo ─────────────────────────
export const HoldToExit: React.FC<{ a: AulaTextos; ms?: number; onComplete: () => void }> = ({ a, ms = 2000, onComplete }) => {
  const fill = useSharedValue(0);
  const cancelar = useCallback(() => {
    fill.value = withTiming(0, { duration: 160, reduceMotion: ReduceMotion.Never });
  }, [fill]);
  const barra = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` as `${number}%` }));
  return (
    <Pressable
      onPressIn={() => { fill.value = withTiming(1, { duration: ms, easing: Easing.linear, reduceMotion: ReduceMotion.Never }); }}
      onPressOut={cancelar}
      onLongPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); cancelar(); onComplete(); }}
      delayLongPress={ms}
      accessibilityRole="button" accessibilityLabel={a.autoHoldA11y} accessibilityHint={a.autoHoldHint}
      style={ho.btn}
    >
      <Animated.View style={[ho.fill, barra]} />
      <View style={ho.row}>
        <Lock size={18} color="#334155" strokeWidth={2.4} />
        <Text style={ho.txt} numberOfLines={2}>{a.autoHold}</Text>
      </View>
    </Pressable>
  );
};

// ── Estrellas del aula ─────────────────────────────────────────────────────
/** Estrella que aparece arriba, crece un poco y se va. Arriba y pequeña: no tapa la hoja ni el ejercicio (R18). Cambia `disparo` para repetirla. */
export const StarBurst: React.FC<{ disparo: number }> = ({ disparo }) => {
  const sc = useSharedValue(0.2);
  const op = useSharedValue(0);
  useEffect(() => {
    if (!disparo) return;
    sc.value = 0.2; op.value = 1;
    sc.value = withSpring(1.25, { damping: 7, stiffness: 140 });
    op.value = withDelay(700, withTiming(0, { duration: 420 }));
  }, [disparo, sc, op]);
  const st = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ scale: sc.value }] }));
  if (!disparo) return null;
  return (
    <View style={sb.layer} pointerEvents="none">
      <Animated.View style={st}>
        <Star size={64} color="#e0a800" fill="#ffd23f" strokeWidth={2} />
      </Animated.View>
    </View>
  );
};

export const StarsPill: React.FC<{ n: number; label: string }> = ({ n, label }) => {
  const sc = useSharedValue(1);
  useEffect(() => {
    if (n > 0) sc.value = withSequence(withTiming(1.25, { duration: 140 }), withSpring(1, { damping: 8 }));
  }, [n, sc]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Animated.View style={[sp.pill, st]} accessible accessibilityRole="text" accessibilityLabel={label} accessibilityLiveRegion="polite">
      <Star size={22} color="#e0a800" fill="#ffd23f" strokeWidth={2} />
      <Text style={sp.txt} numberOfLines={1}>{n}</Text>
    </Animated.View>
  );
};

// ── Estilos ────────────────────────────────────────────────────────────────
const ag = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 12, alignItems: 'stretch' },
  arrow: { alignSelf: 'center', marginHorizontal: 2 },
  card: {
    alignItems: 'center', gap: 6, padding: 8, borderRadius: 18, backgroundColor: '#ffffff',
    borderWidth: 1.5, borderColor: '#e3dccf',
  },
  cardNow: { backgroundColor: '#e6f9f8', borderColor: VERDE, borderWidth: 3, padding: 7 },
  cardDone: { backgroundColor: '#f1f5f4', borderColor: '#d3dedc' },
  cardSkip: { backgroundColor: '#f5f5f4', borderStyle: 'dashed', borderColor: '#b9c0c4' },
  cap: {
    flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 22, paddingHorizontal: 8, borderRadius: 11,
    backgroundColor: '#f1ede3', maxWidth: '100%',
  },
  capNow: { backgroundColor: INK },
  capDone: { backgroundColor: VERDE },
  capTxt: { fontFamily: FONT.bodyBlack, fontSize: 12.5, color: '#4b5563', flexShrink: 1 },
  capTxtNow: { color: '#ffffff' },
  capTxtDone: { color: '#ffffff' },
  plate: { borderRadius: 14, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  plateNow: { backgroundColor: '#ffd23f' },
  plateOff: { backgroundColor: '#e7eceb' },
  title: { fontFamily: FONT.bodyBlack, color: V.color.textPrimary, textAlign: 'center' },
  titleDone: { textDecorationLine: 'line-through', color: '#5f6b6b' },
});

const sh = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(11,18,32,0.5)', justifyContent: 'flex-end' },
  panel: {
    width: '100%', maxWidth: 560, alignSelf: 'center', maxHeight: '90%', backgroundColor: '#fff8ec',
    borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 8,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#cfd8d6', marginBottom: 6 },
  body: { paddingHorizontal: 18, paddingBottom: 22, paddingTop: 6 },
});

const rg = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  whoTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  title: { fontFamily: FONT.display, fontSize: 21, lineHeight: 25, color: V.color.textPrimary },
  act: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 18, color: V.color.textSecondary, marginTop: 2 },
  big: { flexDirection: 'row', gap: 8 },
  bigBtn: {
    flex: 1, minHeight: 92, borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4,
    backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#cfd8d6', borderBottomWidth: 4,
  },
  bigTxt: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, textAlign: 'center' },
  helpBox: { marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: '#fff3e0', borderWidth: 1, borderColor: '#f3d3a4' },
  label: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: '#6b3a00', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  noteBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 6, marginTop: 8 },
  noteBtnTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b', textDecorationLine: 'underline' },
  noteBox: { marginTop: 12 },
  input: {
    minHeight: 70, textAlignVertical: 'top', borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, padding: 12,
    fontFamily: FONT.bodyBold, fontSize: 16, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  hint: { fontFamily: FONT.body, fontSize: 13, color: V.color.textSecondary, marginTop: 4 },
  err: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#9f1239', marginTop: 10 },
  next: {
    minHeight: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 16,
    backgroundColor: '#00c4bd', borderBottomWidth: 5, borderBottomColor: '#00918c',
  },
  nextOff: { backgroundColor: '#e3e8e7', borderBottomColor: '#cfd8d6' },
  nextTxt: { fontFamily: FONT.display, fontSize: 19, color: INK },
  omit: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  omitTxt: { fontFamily: FONT.bodyBlack, fontSize: 14.5, color: V.color.textSecondary, textDecorationLine: 'underline' },
});

const ho = StyleSheet.create({
  btn: {
    minHeight: 54, borderRadius: 27, overflow: 'hidden', justifyContent: 'center', paddingHorizontal: 18,
    backgroundColor: '#e8eeed', borderWidth: 1.5, borderColor: '#b9c6c4',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#9fd9d5' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  txt: { flexShrink: 1, fontFamily: FONT.bodyBlack, fontSize: 15, lineHeight: 19, color: '#334155', textAlign: 'center' },
});

const sb = StyleSheet.create({
  layer: { position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center' },
});

const sp = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 14,
    borderRadius: 20, backgroundColor: '#ffffff',
  },
  txt: { fontFamily: FONT.display, fontSize: 22, color: INK },
});
