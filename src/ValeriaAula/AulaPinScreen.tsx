// ============================================================================
// Valeria+ · Modo aula · PIN de docente (P5.2)
//
// Mismo modelo que el modo profesional (2/12/2026, Frank):
//   · registro — la primera vez: nombre, centro, nombre del aula y PIN de 4
//                cifras (dos veces). Crea un profesional con rol «docente».
//   · entrar / salir / desbloquear — el teclado único de la app (ui/PinPad, R48):
//                4 cifras, se confirma con Enter o con el botón, con el bloqueo
//                progresivo del PIN profesional.
// Un PIN de aula antiguo (4-6 cifras) sigue valiendo; al entrar con él se pide
// el registro y el antiguo se borra (`aulaDocente.ts`).
// ============================================================================
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { PinPad } from '../ui/PinPad';
import { useT } from '../i18n';
import { isValidAulaPin, readAulaNombre } from './aulaStore';
import { aulaAcceso, bloqueoPinAula, registrarDocente, verificarPinAula, AulaAcceso } from './aulaDocente';
import { emitAulaUnlock, endAulaSession, recoverAulaSession } from './aulaSession';

type Para = 'entrar' | 'salir' | 'desbloquear';
type Fase = 'cargando' | 'registro' | 'pedir';

const MAX_LEGACY = 6;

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

  // PIN de docente: 4 cifras. El antiguo: hasta 6. En los dos se confirma con Enter (R47).
  const max = acceso === 'legacy' ? MAX_LEGACY : 4;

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
              returnKeyType="done" onSubmitEditing={() => void registrar()}
            />
            {!!msg && <Text style={[s.msg, s.msgErr]} accessibilityLiveRegion="polite" role="alert">{msg}</Text>}
            <Pressable
              onPress={() => void registrar()} disabled={ocupado}
              style={[s.regBtn, ocupado && s.keyOff]} accessibilityRole="button" accessibilityLabel={a.regBtn}
            >
              {ocupado ? <ActivityIndicator color="#ffffff" /> : <Text style={s.regBtnTxt}>{a.regBtn}</Text>}
            </Pressable>
            <Text style={s.note}>{a.regNote}</Text>
          </Animated.View>
        ) : (
        <Animated.View entering={enterAt(0)} style={s.panel}>
          <PinPad
            value={pin} onChange={(v) => { setMsg(''); setPin(v); }} onSubmit={(v) => void comprobar(v)}
            submitLabel={boton} message={aviso} locked={bloqueado} busy={ocupado} maxLen={max}
            deleteLabel={a.pinDelete} digitsLabel={a.pinDigits}
          />
        </Animated.View>
        )}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 32, alignItems: 'center' },
  panel: { width: '100%', maxWidth: 340 },
  msg: { minHeight: 40, textAlign: 'center', fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 8 },
  msgErr: { color: '#b91c1c' },
  keyOff: { opacity: 0.45 },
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
