// ============================================================================
// Valeria+ · Cartera del profesional · piezas compartidas de las pantallas
//
// Colores de los porcentajes: todos ≥ 4,5:1 sobre blanco (texto) y ≥ 3:1 como
// barra. Sin estilos de pantalla: cada pantalla trae los suyos.
// ============================================================================
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONT } from '../ui/fonts';
import { V } from '../valeriaTheme';
import type { PctTone } from '../valeriaCartera';

export const INK = '#0b1220';
export const TEAL = '#00756f';
export const TURQUOISE = '#00c4bd';
export const TONE_COLOR: Record<PctTone, string> = {
  good: '#0a7d54',
  mid: '#b45309',
  low: '#b91c1c',
  none: '#6b7280',
};
/** Barras del gráfico: pautado (gris azulado, 3,4:1 sobre blanco) y hecho (turquesa oscuro, 5,9:1). */
export const CHART_PLANNED = '#7b8f8c';
export const CHART_DONE = TEAL;

/** AAAA-MM-DD → d/m/aaaa. */
export const fmtYmd = (ymd: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  return m ? `${Number(m[3])}/${Number(m[2])}/${m[1]}` : '';
};
/** ISO → d/m/aaaa en hora local. */
export const fmtIso = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};
/** d/m del lunes de una semana AAAA-MM-DD. */
export const fmtShortYmd = (ymd: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  return m ? `${Number(m[3])}/${Number(m[2])}` : '';
};
export const ymdOf = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const plusDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const PASTEL = ['#ffd23f', '#7fe3dd', '#ffb3c8', '#c7b8ff', '#a8e6a1', '#ffc58a'];

/** Círculo con la inicial del alias; el color sale del propio alias, así que no cambia entre sesiones. */
export const Initial: React.FC<{ alias: string; size?: number }> = ({ alias, size = 46 }) => {
  let h = 0;
  for (const ch of alias) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const letter = (Array.from(alias.trim())[0] ?? '?').toLocaleUpperCase();
  return (
    <View
      accessible={false}
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: PASTEL[h % PASTEL.length],
        alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(11,18,32,0.12)',
      }}
    >
      <Text style={{ fontFamily: FONT.display, fontSize: Math.round(size * 0.46), color: INK }}>{letter}</Text>
    </View>
  );
};

/** Barra de porcentaje con su cifra; gris y vacía sin datos. */
export const PctBar: React.FC<{ pct: number | null; tone: PctTone; label: string }> = ({ pct, tone, label }) => (
  <View style={s.pctRow} accessible accessibilityLabel={label}>
    <Text style={[s.pctTxt, { color: TONE_COLOR[tone] }]}>{label}</Text>
    <View style={s.track}>
      <View style={[s.fill, { width: `${Math.max(0, Math.min(100, pct ?? 0))}%`, backgroundColor: TONE_COLOR[tone] }]} />
    </View>
  </View>
);

const s = StyleSheet.create({
  // Texto encima y barra a todo el ancho debajo: «100 % la última semana» no se parte a 320 px.
  pctRow: { marginTop: 6, gap: 4 },
  track: { alignSelf: 'stretch', height: 8, borderRadius: 4, backgroundColor: '#e8eeed', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  pctTxt: { fontFamily: FONT.bodyBlack, fontSize: 13, color: V.color.textSecondary },
});
