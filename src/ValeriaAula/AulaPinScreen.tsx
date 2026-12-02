// ============================================================================
// Valeria+ · Modo aula · PIN de docente (P5.2)
//
// Mismo modelo que el modo profesional (2/12/2026, Frank):
//   · registro — la primera vez: nombre, centro, nombre del aula y PIN de 4
//                cifras (dos veces). Crea un profesional con rol «docente».
//   · entrar / salir / desbloquear — teclado de 4 cifras que entra solo al
//                completar el PIN, con el bloqueo progresivo del PIN profesional.
// Un PIN de aula antiguo (4-6 cifras) sigue valiendo; al entrar con él se pide
// el registro y el antiguo se borra (`aulaDocente.ts`).
// ============================================================================
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
import { isValidAulaPin, readAulaNombre } from './aulaStore';
import { aulaAcceso, bloqueoPinAula, registrarDocente, verificarPinAula, AulaAcceso } from './aulaDocente';
import { emitAulaUnlock, endAulaSession, recoverAulaSession } from './aulaSession';

type Para = 'entrar' | 'salir' | 'desbloquear';
type Fase = 'cargando' | 'registro' | 'pedir';

const MAX_LEGACY = 6;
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
  const [acceso, setAcceso] = useState<AulaAcceso>('ninguno');
  const [migrar, setMigrar] = useState(false);
  const [reg, setReg] = useState({ nombre: '', centro: '', aula: '', pin: '', pin2: '' });
  const [msg, setMsg] = useState('');
  const [bloqueo, setBloqueo] = useState(0);
  const [ahora, setAhora] = useState(Date.now());
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void (async () => {
      try { await recoverAulaSession(); } catch (e) { /* noop */ }
      const ac = await aulaAcceso();
      setAcceso(ac);
      const aula = await readAulaNombre().catch(() => '');
      setReg((r) => ({ ...r, aula }));
      setFase(ac === 'ninguno' ? 'registro' : 'pedir');
      setBloqueo(await bloqueoPinAula());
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

  // PIN de docente: 4 cifras y entra solo, como el profesional. El antiguo: hasta 6 y botón.
  const max = acceso === 'legacy' ? MAX_LEGACY : 4;

  const digito = (d: string) => {
    if (ocupado || bloqueado || pin.length >= max) return;
    void Haptics.selectionAsync();
    setMsg('');
    const next = pin + d;
    setPin(next);
    if (acceso !== 'legacy' && next.length === 4) void comprobar(next);
  };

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

  const comprobar = async (valor: string) => {
    if (ocupado || !isValidAulaPin(valor)) return;
    setOcupado(true);
    try {
      const r = await verificarPinAula(valor);
      if (r.ok) {
        // Entrar con el PIN antiguo: antes, el registro de docente (el antiguo se borra al registrarse).
        if (acceso === 'legacy' && para === 'entrar') {
          setPin(''); setMsg(''); setMigrar(true); setFase('registro');
          return;
        }
        await alEntrar();
        return;
      }
      setPin('');
      setBloqueo(r.bloqueadoHasta);
      setAhora(Date.now());
      setMsg(r.bloqueadoHasta > Date.now() ? '' : a.pinWrong(r.fallosRestantes));
    } finally { setOcupado(false); }
  };

  const registrar = async () => {
    if (ocupado) return;
    setOcupado(true);
    try {
      const err = await registrarDocente(reg);
      if (!err) { await alEntrar(); return; }
      setMsg(err === 'name' ? a.regErrName : err === 'pinFormat' ? a.regErrPin
        : err === 'pinMismatch' ? a.pinMismatch : err === 'pinTaken' ? a.regErrPinTaken : a.pinSaveFail);
      if (err === 'pinMismatch' || err === 'pinTaken') setReg((r) => ({ ...r, pin: '', pin2: '' }));
    } finally { setOcupado(false); }
  };

  const titulo = fase === 'registro' ? a.regTitle
    : para === 'desbloquear' ? a.pinUnlockTitle : para === 'salir' ? a.pinExitTitle : a.pinEnterTitle;
  // En el registro la explicación va en el cuerpo: en la cabecera se cortaba a 320 px.
  const subtitulo = fase === 'registro' ? undefined
    : para === 'desbloquear' ? a.pinUnlockSub : para === 'salir' ? a.pinExitSub : a.pinEnterSub;
  const boton = para === 'desbloquear' ? a.pinUnlockBtn : para === 'salir' ? a.pinExitBtn : a.pinEnterBtn;
  const aviso = bloqueado ? a.pinLocked(mmss(restante)) : msg;
  const listo = isValidAulaPin(pin) && !bloqueado && !ocupado && fase === 'pedir';
  const pinDigits = (v: string) => v.replace(/\D/g, '').slice(0, 4);

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={titulo} subtitle={subtitulo}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {fase === 'registro' ? (
          <Animated.View entering={enterAt(0)} style={s.panel}>
            <Text style={s.intro}>{migrar ? a.regMigrateSub : a.regSub}</Text>
            <TextInput
              value={reg.nombre} onChangeText={(v) => setReg((r) => ({ ...r, nombre: v }))}
              placeholder={a.regNamePh} placeholderTextColor="#6b7280" style={s.input}
              accessibilityLabel={a.regNamePh} maxLength={60} autoCapitalize="words"
            />
            <TextInput
              value={reg.centro} onChangeText={(v) => setReg((r) => ({ ...r, centro: v }))}
              placeholder={a.regCentrePh} placeholderTextColor="#6b7280" style={s.input}
              accessibilityLabel={a.regCentrePh} maxLength={80}
            />
            <TextInput
              value={reg.aula} onChangeText={(v) => setReg((r) => ({ ...r, aula: v }))}
              placeholder={a.regAulaPh} placeholderTextColor="#6b7280" style={s.input}
              accessibilityLabel={a.regAulaPh} maxLength={40}
            />
            <TextInput
              value={reg.pin} onChangeText={(v) => setReg((r) => ({ ...r, pin: pinDigits(v) }))}
              placeholder={a.regPinPh} placeholderTextColor="#6b7280" style={s.input}
              keyboardType="number-pad" secureTextEntry maxLength={4} accessibilityLabel={a.regPinPh}
            />
            <TextInput
              value={reg.pin2} onChangeText={(v) => setReg((r) => ({ ...r, pin2: pinDigits(v) }))}
              placeholder={a.regPin2Ph} placeholderTextColor="#6b7280" style={s.input}
              keyboardType="number-pad" secureTextEntry maxLength={4} accessibilityLabel={a.regPin2Ph}
            />
            {!!msg && <Text style={[s.msg, s.msgErr]} accessibilityLiveRegion="polite" role="alert">{msg}</Text>}
            <Pressable
              onPress={() => void registrar()} disabled={ocupado}
              style={[s.regBtn, ocupado && s.keyOff]} accessibilityRole="button" accessibilityLabel={a.regBtn}
            >
              <Text style={s.regBtnTxt}>{a.regBtn}</Text>
            </Pressable>
            <Text style={s.note}>{a.regNote}</Text>
          </Animated.View>
        ) : (
        <Animated.View entering={enterAt(0)} style={s.panel}>
          <View style={s.dots} accessible accessibilityLabel={a.pinDigits(pin.length, max)} accessibilityRole="text">
            {Array.from({ length: max }, (_, i) => (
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

          {acceso === 'legacy' && (
            <Button
              onPress={() => void comprobar(pin)}
              disabled={!listo}
              accessibilityLabel={boton}
              className="mt-5 h-14 rounded-2xl bg-[#00c4bd]"
            >
              <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{boton}</UiText>
            </Button>
          )}
        </Animated.View>
        )}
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
  input: {
    borderWidth: 1, borderColor: '#cfd8d6', borderRadius: 12, padding: 12, fontFamily: FONT.bodyBold, fontSize: 16,
    color: V.color.textPrimary, backgroundColor: '#ffffff', minHeight: 50, marginBottom: 10,
  },
  intro: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 21, color: V.color.textSecondary, marginBottom: 14 },
  regBtn: { backgroundColor: '#00756f', borderRadius: 16, minHeight: 54, alignItems: 'center', justifyContent: 'center', marginTop: 6, paddingHorizontal: 16 },
  regBtnTxt: { fontFamily: FONT.display, fontSize: 18, color: '#ffffff', textAlign: 'center' },
  note: { marginTop: 16, fontFamily: FONT.body, fontSize: 13.5, lineHeight: 19, color: V.color.textSecondary, textAlign: 'center' },
});

export default AulaPinScreen;
