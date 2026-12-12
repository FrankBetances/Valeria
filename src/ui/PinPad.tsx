// ============================================================================
// Valeria+ · Teclado de PIN único (3/12/2026, Frank: «en todos los módulos donde
// vaya PIN tiene que ser uniforme y reglado», R48).
//
// Lo usan TODAS las pantallas que piden un PIN: el modo profesional
// (`ProPinModal`, con sus nueve módulos y la cartera) y el modo aula
// (`AulaPinScreen`). Reglas fijas:
//   · 4 cifras (solo el PIN de aula antiguo admite hasta 6, de transición);
//   · nunca entra solo: se confirma con la tecla Enter del teclado o con el
//     botón de debajo, los dos activos solo con el PIN completo (R47);
//   · el mensaje de error o de bloqueo va siempre en el mismo sitio.
// No se escribe otro teclado de PIN en la app: lo vigila check-frank-errors (R48).
// ============================================================================
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CornerDownLeft, Delete } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from './fonts';

export const PIN_LEN = 4;
const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']];

export const PinPad: React.FC<{
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  /** Texto del botón de confirmar (Entrar, Desbloquear, Salir…). */
  submitLabel: string;
  /** Error o cuenta atrás; vacío si no hay nada que decir. */
  message?: string;
  /** Bloqueo por intentos: teclas y confirmar desactivados. */
  locked?: boolean;
  busy?: boolean;
  /** Máximo de cifras (4; 6 solo para el PIN de aula antiguo). */
  maxLen?: number;
  deleteLabel: string;
  /** Texto accesible de los puntos («2 de 4 cifras escritas»). */
  digitsLabel: (n: number, max: number) => string;
}> = ({ value, onChange, onSubmit, submitLabel, message, locked, busy, maxLen = PIN_LEN, deleteLabel, digitsLabel }) => {
  const ready = value.length >= PIN_LEN && !locked && !busy;
  const press = (d: string) => {
    if (locked || busy || value.length >= maxLen) return;
    void Haptics.selectionAsync();
    onChange(value + d);
  };
  const submit = () => { if (ready) onSubmit(value); };

  return (
    <View style={s.wrap}>
      <View style={s.dots} accessible accessibilityLabel={digitsLabel(value.length, maxLen)} accessibilityRole="text">
        {Array.from({ length: maxLen }, (_, i) => (
          <View key={i} style={[s.dot, i < value.length ? s.dotOn : i < PIN_LEN ? s.dotReq : s.dotOpt]} />
        ))}
      </View>
      <Text style={[s.msg, !!message && s.msgErr]} accessibilityLiveRegion="polite" role="alert">{message || ''}</Text>

      <View style={s.keypad}>
        {KEYS.map((row) => (
          <View key={row[0]} style={s.keyRow}>
            {row.map((d) => <Key key={d} label={d} onPress={() => press(d)} off={locked || busy} />)}
          </View>
        ))}
        <View style={s.keyRow}>
          <Pressable
            onPress={submit} disabled={!ready}
            style={[s.key, s.keyEnter, !ready && s.off]}
            accessibilityRole="button" accessibilityLabel={submitLabel} accessibilityState={{ disabled: !ready }}
          >
            {busy ? <ActivityIndicator color="#ffffff" /> : <CornerDownLeft size={28} color="#ffffff" strokeWidth={2.4} />}
          </Pressable>
          <Key label="0" onPress={() => press('0')} off={locked || busy} />
          <Pressable
            onPress={() => onChange(value.slice(0, -1))} disabled={busy}
            style={[s.key, s.keyDel]} accessibilityRole="button" accessibilityLabel={deleteLabel}
          >
            <Delete size={26} color={V.color.textSecondary} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={submit} disabled={!ready}
        style={[s.btn, !ready && s.off]}
        accessibilityRole="button" accessibilityLabel={submitLabel} accessibilityState={{ disabled: !ready, busy: !!busy }}
      >
        {busy ? <ActivityIndicator color="#0b1220" /> : <Text style={s.btnTxt}>{submitLabel}</Text>}
      </Pressable>
    </View>
  );
};

const Key: React.FC<{ label: string; onPress: () => void; off?: boolean }> = ({ label, onPress, off }) => (
  <Pressable onPress={onPress} disabled={off} style={[s.key, off && s.off]} accessibilityRole="button" accessibilityLabel={label}>
    <Text style={s.keyTxt}>{label}</Text>
  </Pressable>
);

const s = StyleSheet.create({
  wrap: { width: '100%' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8, minHeight: 28, alignItems: 'center' },
  dot: { width: 18, height: 18, borderRadius: 9 },
  dotOn: { backgroundColor: V.color.primaryDark },
  dotReq: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#9aa8a6' },
  dotOpt: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#d8dedd' },
  msg: { minHeight: 40, textAlign: 'center', fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 8 },
  msgErr: { color: '#b91c1c' },
  keypad: { marginTop: 6, gap: 10 },
  keyRow: { flexDirection: 'row', gap: 10 },
  key: {
    flex: 1, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e3dccf', borderBottomWidth: 4,
  },
  keyDel: { backgroundColor: '#f3efe6' },
  keyEnter: { backgroundColor: '#00756f', borderColor: '#00756f', borderBottomColor: '#005550' },
  keyTxt: { fontFamily: FONT.display, fontSize: 28, color: V.color.textPrimary },
  off: { opacity: 0.45 },
  btn: { backgroundColor: '#00c4bd', borderRadius: 16, minHeight: 56, alignItems: 'center', justifyContent: 'center', marginTop: 20, paddingHorizontal: 16 },
  btnTxt: { fontFamily: FONT.display, fontSize: 19, color: '#0b1220', textAlign: 'center' },
});
