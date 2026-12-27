// ============================================================================
// Valeria+ · Modo aula · Piezas compartidas de las pantallas (P5–P6)
//
// Avatares (12 iconos Lucide × 6 colores), chip de selección, aviso de datos
// y utilidades de fecha. Sin estilos de pantalla: eso vive en cada pantalla.
// ============================================================================
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Cat, Dog, Bird, Fish, Rabbit, Turtle, Squirrel, Panda, Snail, Rocket, Star, Flower2, Info, Check,
} from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { TASK_ICON } from '../ui/taskIcons';
import { BlockIcon, type BlockIconName } from '../ValeriaBlockIcons';
import type { Alumno, DiaSemana, Registro } from './aulaTypes';

type LucideIcon = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** 12 iconos Lucide de avatar. La clave es lo que se guarda en `Alumno.avatar.icon`. */
export const AVATAR_ICONS: Record<string, LucideIcon> = {
  cat: Cat, dog: Dog, bird: Bird, fish: Fish, rabbit: Rabbit, turtle: Turtle,
  squirrel: Squirrel, panda: Panda, snail: Snail, rocket: Rocket, star: Star, flower: Flower2,
};
export const AVATAR_ICON_KEYS = Object.keys(AVATAR_ICONS);

/** 6 colores pastel (los mismos que la selección de perfil); la tinta oscura da más de 10:1 sobre todos. */
export const AVATAR_COLORS = ['#ffd23f', '#7fe3dd', '#ffb3c8', '#c7b8ff', '#a8e6a1', '#ffc58a'];
const AVATAR_DEPTH: Record<string, string> = {
  '#ffd23f': '#e0a800', '#7fe3dd': '#00a39e', '#ffb3c8': '#e26b8f',
  '#c7b8ff': '#7c5cff', '#a8e6a1': '#4caf50', '#ffc58a': '#e8892f',
};
export const AVATAR_INK = '#0b1220';

/** Un avatar al azar entre los 12 × 6. */
export const randomAvatar = (): Alumno['avatar'] => ({
  icon: AVATAR_ICON_KEYS[Math.floor(Math.random() * AVATAR_ICON_KEYS.length)],
  color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
});

export const Avatar: React.FC<{ avatar: Alumno['avatar']; size?: number; ring?: boolean }> = ({ avatar, size = 64, ring = false }) => {
  const Icon = AVATAR_ICONS[avatar.icon] ?? Star;
  return (
    <View
      accessible={false}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: avatar.color, alignItems: 'center', justifyContent: 'center' },
        { borderWidth: 2, borderBottomWidth: Math.max(4, Math.round(size / 11)), borderColor: AVATAR_DEPTH[avatar.color] ?? '#00a39e' },
        ring && { borderColor: AVATAR_INK },
      ]}
    >
      <Icon size={Math.round(size * 0.5)} color={AVATAR_INK} strokeWidth={2.2} />
    </View>
  );
};

/**
 * Icono de una actividad: los ejercicios de bloque llevan su icono propio por
 * tarea (`TASK_ICON`, R20); el resto, el del set de la app. Nunca el mismo
 * icono en todas las filas de una lista.
 */
export const ActIcon: React.FC<{ tipo: string; ref_: string; icono: string; color: string; size?: number }> = ({ tipo, ref_, icono, color, size = 24 }) => {
  const L = tipo === 'bloque' ? TASK_ICON[ref_] : undefined;
  if (L) return <L size={size} color={color} strokeWidth={2.1} />;
  return <BlockIcon name={icono as BlockIconName} color={color} size={size} />;
};

/** Chip de selección (≥ 44 px de alto). Sin `flex` ni `flexGrow`: se dimensiona a su texto (§1c). */
export const Chip: React.FC<{
  label: string; on: boolean; onPress: () => void; accessibilityLabel?: string; leading?: React.ReactNode;
  role?: 'checkbox' | 'radio' | 'button';
}> = ({ label, on, onPress, accessibilityLabel, leading, role = 'checkbox' }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole={role}
    accessibilityState={{ checked: on, selected: on }}
    accessibilityLabel={accessibilityLabel ?? label}
    style={[s.chip, on && s.chipOn]}
  >
    {leading}
    <Text style={[s.chipTxt, on && s.chipTxtOn]} numberOfLines={1}>{label}</Text>
    {on && <Check size={16} color="#005f5b" strokeWidth={3} />}
  </Pressable>
);

/** Aviso de datos: visible pero sobrio (una línea de icono y texto sobre fondo suave). */
export const DataNotice: React.FC<{ text: string }> = ({ text }) => (
  <View style={s.notice} accessibilityRole="text">
    <View style={s.noticeIcon}><Info size={18} color={V.color.textSecondary} strokeWidth={2.2} /></View>
    <Text style={s.noticeTxt}>{text}</Text>
  </View>
);

export const SectionTitle: React.FC<{ children: string; hint?: string }> = ({ children, hint }) => (
  <View style={s.secWrap}>
    <Text style={s.sec} role="heading">{children}</Text>
    {!!hint && <Text style={s.secHint}>{hint}</Text>}
  </View>
);

// ── Fechas ──────────────────────────────────────────────────────────────────
export const DIA_MS = 24 * 60 * 60 * 1000;
export const hoy = (): DiaSemana => new Date().getDay() as DiaSemana;

/** Última actividad de un alumno: su último registro o, si no tiene, su alta. */
export function ultimaActividad(alumno: Alumno, registros: Registro[]): number {
  let t = Date.parse(alumno.creado) || 0;
  for (const r of registros) {
    if (r.pid !== alumno.pid) continue;
    const f = Date.parse(r.fecha);
    if (f > t) t = f;
  }
  return t;
}

/** Más de 7 días sin registro. Un alumno recién creado no cuenta como parado. */
export const sinRegistroReciente = (alumno: Alumno, registros: Registro[], ahora = Date.now()): boolean =>
  ahora - ultimaActividad(alumno, registros) > 7 * DIA_MS;

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 22, borderWidth: 1.5, borderColor: '#cfd8d6', backgroundColor: '#ffffff', maxWidth: '100%',
  },
  chipOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  chipTxt: { fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textPrimary, flexShrink: 1 },
  chipTxtOn: { fontFamily: FONT.bodyBlack, color: '#005f5b' },
  notice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 14,
    backgroundColor: '#eef3f2', borderWidth: 1, borderColor: '#dbe4e2',
  },
  noticeIcon: { width: 18, height: 18 },
  noticeTxt: { flexShrink: 1, fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textSecondary },
  secWrap: { marginTop: 22, marginBottom: 10, marginLeft: 4 },
  sec: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: V.color.textSecondary },
  secHint: { fontFamily: FONT.body, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 3 },
});
