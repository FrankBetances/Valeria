// ============================================================================
// Valeria+ · PIN Profesional compartido (V1.0)
// Píldora "Desbloquear Edición Profesional" + modal de PIN con el teclado único (ui/PinPad, R48).
// Un único lugar para la validación (hash SHA-256, sin texto plano) que usan
// Prescripción de Terapias, Pares Mínimos y Expansión Semántica.
// ============================================================================
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, View, Text, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { V } from './valeriaTheme';
import { BlockIcon } from './ValeriaBlockIcons';
import { useT } from './i18n';
import { FONT } from './ui/fonts';
import { BottomSheet } from 'heroui-native';
import { PinPad } from './ui/PinPad';
import { verifyPin, listPros, addPro, getPinLockStatus, ProRole, PRO_ROLES } from './valeriaFollowUp';
import { sha256Hex } from './valeriaCrypto';

export const sha256 = async (str: string): Promise<string> => sha256Hex(str);

// ----------------------------------------------------------------------------
// Píldora de estado: bloqueado (abre el modal) / modo profesional activo.
// ----------------------------------------------------------------------------
export const ProUnlockPill: React.FC<{ unlocked: boolean; onPress: () => void }> = ({ unlocked, onPress }) => {
  const t = useT();
  return (
  <Pressable onPress={() => !unlocked && onPress()} style={[s.pill, unlocked ? s.pillUnlocked : s.pillLocked]} accessibilityRole="button">
    {/* Icono propio, no 🔒/🔓 del sistema (regla 5). El estado abierto se
        distingue por el COLOR de la píldora, que ya cambia a verde. */}
    <BlockIcon name={unlocked ? 'check' : 'lock'} color={unlocked ? '#0a7d54' : V.color.textSecondary} size={17} />
    <Text style={[s.pillTxt, { color: unlocked ? '#0a7d54' : V.color.textPrimary }]}>{unlocked ? t.pro.unlockedPill : t.pro.unlockPill}</Text>
    {!unlocked && <Text style={s.pillChev}>›</Text>}
  </Pressable>
  );
};

const ROLES: readonly ProRole[] = PRO_ROLES;

// ----------------------------------------------------------------------------
// Modal de PIN de 4 dígitos (PBKDF2-SHA256 + bloqueo progresivo persistido).
// Sin profesionales dados de alta, el primer desbloqueo crea al primer
// profesional y su PIN personal (sin PIN maestro).
// ----------------------------------------------------------------------------
export const ProPinModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onUnlock: () => void;
  subtitle?: string;
}> = ({ open, onClose, onUnlock, subtitle }) => {
  const t = useT();
  const f = t.followUp;
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState(false);
  const [hasPros, setHasPros] = useState<boolean | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [checking, setChecking] = useState(false);

  // Formulario inicial cuando no existe ningún profesional registrado aún
  const [setupName, setSetupName] = useState('');
  const [setupRole, setSetupRole] = useState<ProRole>('logopeda');
  const [setupCentre, setSetupCentre] = useState('');
  const [setupPin, setSetupPin] = useState('');
  const [setupPin2, setSetupPin2] = useState('');
  const [setupErr, setSetupErr] = useState('');

  React.useEffect(() => {
    if (!open) return;
    setPin('');
    setPinErr(false);
    setSetupErr('');
    void Promise.all([listPros(), getPinLockStatus()]).then(([ps, lock]) => {
      setHasPros(ps.length > 0);
      setLockedUntil(lock.lockedUntil);
      setNowMs(Date.now());
    });
  }, [open]);

  React.useEffect(() => {
    if (!open || lockedUntil <= Date.now()) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [open, lockedUntil]);

  const remainSec = Math.max(0, Math.ceil((lockedUntil - nowMs) / 1000));
  const locked = remainSec > 0;

  const close = () => { setPin(''); setPinErr(false); setSetupErr(''); onClose(); };

  // Teclado único (R48): nunca entra solo, se confirma con Enter o con el botón.
  const verify = async (value: string) => {
    if (checking || value.length !== 4) return;
    if (Date.now() < lockedUntil) { setPinErr(true); return; }
    setChecking(true);
    let ok = false;
    try { ok = !!(await verifyPin(value)); } catch (e) { ok = false; }
    const lock = await getPinLockStatus();
    setLockedUntil(lock.lockedUntil);
    setNowMs(Date.now());
    setChecking(false);
    setPin('');
    if (ok) { setPinErr(false); onUnlock(); } else setPinErr(true);
  };

  const submitSetup = async () => {
    if (checking) return;
    if (/^\d{4}$/.test(setupPin) && setupPin !== setupPin2) {
      setSetupErr(f.errPinMismatch); setSetupPin(''); setSetupPin2(''); return;
    }
    setChecking(true);
    const err = await addPro({ name: setupName, role: setupRole, centre: setupCentre, pin: setupPin });
    setChecking(false);
    if (err) {
      setSetupErr(err === 'name' ? f.errName : err === 'pinFormat' ? f.errPinFormat : f.errPinTaken);
      if (err === 'pinTaken') { setSetupPin(''); setSetupPin2(''); }
      return;
    }
    setSetupName('');
    setSetupCentre('');
    setSetupPin('');
    setSetupPin2('');
    setSetupErr('');
    setHasPros(true);
    onUnlock();
  };

  return (
    <BottomSheet isOpen={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <BottomSheet.Portal>
        <BottomSheet.Overlay />
        <BottomSheet.Content>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={24}
        style={s.modal}
      >
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 20 }}>
        <View style={s.modalHead}>
          <View style={s.modalIcon}><BlockIcon name="lock" color={V.color.primaryDark} size={22} /></View>
          <Pressable onPress={close} style={s.modalClose}
            accessibilityRole="button" accessibilityLabel={t.common.close}>
            <BlockIcon name="cross" color="#6b7280" size={15} />
          </Pressable>
        </View>
        {hasPros === false ? (
          <View style={s.setupWrap}>
            <Text style={s.modalTitle}>{t.pro.setupTitle}</Text>
            <Text style={s.modalSub}>{t.pro.setupSub}</Text>
            <TextInput
              value={setupName}
              onChangeText={setSetupName}
              placeholder={f.namePh}
              placeholderTextColor="#6b7280"
              style={s.input}
              accessibilityLabel={f.namePh}
            />
            <View style={s.roleRow}>
              {ROLES.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setSetupRole(r)}
                  style={[s.roleChip, setupRole === r && s.roleChipOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: setupRole === r }}
                >
                  <Text style={[s.roleTxt, setupRole === r && s.roleTxtOn]}>{f.roles[r]}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={setupCentre}
              onChangeText={setSetupCentre}
              placeholder={f.centrePh}
              placeholderTextColor="#6b7280"
              style={s.input}
              accessibilityLabel={f.centrePh}
            />
            <TextInput
              value={setupPin}
              onChangeText={(v) => setSetupPin(v.replace(/\D/g, '').slice(0, 4))}
              placeholder={f.pinPh}
              placeholderTextColor="#6b7280"
              style={s.input}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              accessibilityLabel={f.pinPh}
            />
            <TextInput
              value={setupPin2}
              onChangeText={(v) => setSetupPin2(v.replace(/\D/g, '').slice(0, 4))}
              placeholder={f.pin2Ph}
              placeholderTextColor="#6b7280"
              style={s.input}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              accessibilityLabel={f.pin2Ph}
              returnKeyType="done"
              onSubmitEditing={() => void submitSetup()}
            />
            {!!setupErr && <Text style={s.setupErr}>{setupErr}</Text>}
            <Pressable
              onPress={() => void submitSetup()} disabled={checking} style={[s.setupBtn, checking && s.setupBtnBusy]}
              accessibilityRole="button" accessibilityLabel={t.pro.setupBtn} accessibilityState={{ disabled: checking, busy: checking }}
            >
              {checking ? <ActivityIndicator color="#ffffff" /> : <Text style={s.setupBtnTxt}>{t.pro.setupBtn}</Text>}
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={s.modalTitle}>{t.pro.modalTitle}</Text>
            <Text style={s.modalSub}>{subtitle ?? t.pro.pinSubtitleDefault}</Text>
            <PinPad
              value={pin}
              onChange={(v) => { setPinErr(false); setPin(v); }}
              onSubmit={(v) => void verify(v)}
              submitLabel={t.pro.pinEnterBtn}
              message={locked ? t.pro.pinLockedWait(remainSec) : pinErr ? t.pro.pinError : ''}
              locked={locked}
              busy={checking}
              deleteLabel={t.pro.pinDelete}
              digitsLabel={t.pro.pinDigits}
            />
          </>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
        </BottomSheet.Content>
      </BottomSheet.Portal>
    </BottomSheet>
  );
};

const s = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 13, borderRadius: 14 },
  pillLocked: { backgroundColor: '#fff', borderWidth: 1, borderColor: V.color.border, ...V.shadow.card },
  pillUnlocked: { backgroundColor: V.color.successBg, borderWidth: 1, borderColor: '#bfe9d4' },
  pillTxt: { fontFamily: FONT.bodyBlack, flex: 1, fontSize: 14 },
  pillChev: { fontSize: 16, color: V.color.textMuted },

  modal: { width: '100%', backgroundColor: '#fff', padding: 22 },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: V.color.primaryLight, alignItems: 'center', justifyContent: 'center' },
  modalClose: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#f1f5f4', alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontFamily: FONT.display, fontSize: 20, color: V.color.textPrimary, marginTop: 12 },
  modalSub: { fontFamily: FONT.bodyBold, fontSize: 13.5, color: V.color.textSecondary, marginTop: 4, lineHeight: 19 },
  setupWrap: { gap: 8, marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#cfd8d6', borderRadius: 12, padding: 11, fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textPrimary, backgroundColor: '#fff', minHeight: 44 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleChip: { borderRadius: 12, borderWidth: 1.5, borderColor: '#cfd8d6', paddingHorizontal: 10, paddingVertical: 6 },
  roleChipOn: { borderColor: '#00756f', backgroundColor: '#ecfbf9' },
  roleTxt: { fontFamily: FONT.bodyBold, fontSize: 13, color: V.color.textSecondary },
  roleTxtOn: { fontFamily: FONT.bodyBlack, color: '#00756f' },
  setupErr: { fontFamily: FONT.bodyBlack, fontSize: 12.5, color: '#b91c1c' },
  setupBtn: { backgroundColor: '#00756f', borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  setupBtnTxt: { fontFamily: FONT.bodyBlack, color: '#fff', fontSize: 14.5 },
  setupBtnBusy: { opacity: 0.7 },
});

