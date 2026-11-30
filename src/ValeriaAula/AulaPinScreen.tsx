// ============================================================================
// Valeria+ · Modo aula · PIN de docente (P5.2)
//
// Tres usos con el mismo teclado (patrón de ProPinModal):
//   · crear   — la primera vez: PIN de 4 a 6 cifras y repetirlo;
//   · entrar  — desde la Bienvenida, cuando ya hay PIN;
//   · salir   — «Salir del modo aula» del Hub: restaura el perfil familiar.
// 5 fallos seguidos bloquean 5 minutos (lo aplica `verifyAulaPin`).
// ============================================================================
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Delete } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { useT } from '../i18n';
import {
  aulaPinBloqueo, hasAulaPin, isValidAulaPin, setAulaPin, verifyAulaPin,
} from './aulaStore';
import { emitAulaUnlock, endAulaSession, recoverAulaSession } from './aulaSession';

type Para = 'entrar' | 'salir' | 'desbloquear';
type Fase = 'cargando' | 'crear' | 'confirmar' | 'pedir';

const MAX = 6;
const KEYS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']];

const mmss = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const AulaPinScreen: React.FC<{ navigation: any; route?: { params?: { para?: Para } } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const p0 = route?.params?.para;
  const para: Para = p0 === 'salir' || p0 === 'desbloquear' ? p0 : 'entrar';
  const [fase, setFase] = useState<Fase>('cargando');
  const [pin, setPin] = useState('');
  const [primero, setPrimero] = useState('');
  const [msg, setMsg] = useState('');
  const [bloqueo, setBloqueo] = useState(0);
  const [ahora, setAhora] = useState(Date.now());
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void (async () => {
      try { await recoverAulaSession(); } catch (e) { /* noop */ }
      const hay = await hasAulaPin();
      setFase(hay ? 'pedir' : 'crear');
      setBloqueo(await aulaPinBloqueo());
      setAhora(Date.now());
    })();
  }, []);

  useEffect(() => {
    if (bloqueo <= Date.now()) return;
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [bloqueo]);

  const restante = Math.max(0, bloqueo - ahora);
  const bloqueado = restante > 0;

  const digito = useCallback((d: string) => {
    if (ocupado || bloqueado) return;
    void Haptics.selectionAsync();
    setMsg('');
    setPin((p) => (p.length >= MAX ? p : p + d));
  }, [ocupado, bloqueado]);

  const borrar = () => { setMsg(''); setPin((p) => p.slice(0, -1)); };

  const alEntrar = async () => {
    // Entrar: vuelve a la raíz del aula. Salir: restaura el perfil familiar y vuelve al inicio.
    // Desbloquear: el rincón autónomo se abre y la sesión (debajo en la pila) sigue donde estaba.
    if (para === 'desbloquear') {
      emitAulaUnlock();
      navigation.goBack();
    } else if (para === 'salir') {
      await endAulaSession();
      navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    } else {
      navigation.replace('AulaHub');
    }
  };

  const confirmar = async () => {
    if (ocupado || !isValidAulaPin(pin)) return;
    setOcupado(true);
    try {
      if (fase === 'crear') {
        setPrimero(pin); setPin(''); setMsg(''); setFase('confirmar');
      } else if (fase === 'confirmar') {
        if (pin !== primero) {
          setPin(''); setPrimero(''); setFase('crear'); setMsg(a.pinMismatch);
        } else if (await setAulaPin(pin)) {
          await alEntrar();
        } else {
          setPin(''); setMsg(a.pinSaveFail);
        }
      } else {
        const r = await verifyAulaPin(pin);
        if (r.ok) { await alEntrar(); return; }
        setPin('');
        setBloqueo(r.bloqueadoHasta);
        setAhora(Date.now());
        setMsg(r.bloqueadoHasta > Date.now() ? '' : a.pinWrong(r.fallosRestantes));
      }
    } finally { setOcupado(false); }
  };

  const titulo = fase === 'confirmar' ? a.pinConfirmTitle
    : fase === 'crear' ? a.pinCreateTitle
    : para === 'desbloquear' ? a.pinUnlockTitle : para === 'salir' ? a.pinExitTitle : a.pinEnterTitle;
  const subtitulo = fase === 'confirmar' ? a.pinConfirmSub
    : fase === 'crear' ? a.pinCreateSub
    : para === 'desbloquear' ? a.pinUnlockSub : para === 'salir' ? a.pinExitSub : a.pinEnterSub;
  const boton = fase === 'crear' ? t.common.continue
    : fase === 'confirmar' ? a.pinSetBtn
    : para === 'desbloquear' ? a.pinUnlockBtn : para === 'salir' ? a.pinExitBtn : a.pinEnterBtn;
  const aviso = bloqueado ? a.pinLocked(mmss(restante)) : msg;
  const listo = isValidAulaPin(pin) && !bloqueado && !ocupado && fase !== 'cargando';

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={titulo} subtitle={subtitulo}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={enterAt(0)} style={s.panel}>
          <View style={s.dots} accessible accessibilityLabel={a.pinDigits(pin.length)} accessibilityRole="text">
            {Array.from({ length: MAX }, (_, i) => (
              <View key={i} style={[s.dot, i < pin.length ? s.dotOn : i < 4 ? s.dotReq : s.dotOpt]} />
            ))}
          </View>
          <Text style={[s.msg, bloqueado || !!msg ? s.msgErr : null]} accessibilityLiveRegion="polite" role="alert">{aviso}</Text>

          <View style={s.keypad}>
            {KEYS.map((row) => (
              <View key={row[0]} style={s.keyRow}>
                {row.map((d) => <Key key={d} label={d} onPress={() => digito(d)} off={bloqueado} />)}
              </View>
            ))}
            <View style={s.keyRow}>
              <View style={s.keyGap} />
              <Key label="0" onPress={() => digito('0')} off={bloqueado} />
              <Pressable onPress={borrar} style={[s.key, s.keyDel]} accessibilityRole="button" accessibilityLabel={a.pinDelete}>
                <Delete size={26} color={V.color.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>

          <Button
            onPress={() => void confirmar()}
            disabled={!listo}
            accessibilityLabel={boton}
            className="mt-5 h-14 rounded-2xl bg-[#00c4bd]"
          >
            <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{boton}</UiText>
          </Button>
          {fase === 'crear' && <Text style={s.note}>{a.pinCreateNote}</Text>}
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const Key: React.FC<{ label: string; onPress: () => void; off?: boolean }> = ({ label, onPress, off }) => (
  <Pressable onPress={onPress} disabled={off} style={[s.key, off && s.keyOff]} accessibilityRole="button" accessibilityLabel={label}>
    <Text style={s.keyTxt}>{label}</Text>
  </Pressable>
);

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 32, alignItems: 'center' },
  panel: { width: '100%', maxWidth: 340 },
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
  keyGap: { flex: 1, height: 60 },
  keyDel: { backgroundColor: '#f3efe6' },
  keyOff: { opacity: 0.45 },
  keyTxt: { fontFamily: FONT.display, fontSize: 28, color: V.color.textPrimary },
  note: { marginTop: 16, fontFamily: FONT.body, fontSize: 13.5, lineHeight: 19, color: V.color.textSecondary, textAlign: 'center' },
});

export default AulaPinScreen;
