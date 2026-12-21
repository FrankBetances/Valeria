// ============================================================================
// Valeria+ · Ajustes (v11) — Sprint 3.3
//
// Recoge lo que en la v10.2 vivía al FONDO del hub, después de siete tarjetas
// de bloques y ~1.200 px de scroll: recordatorios, calidad de voz y acceso
// profesional. Ahí abajo eran, en la práctica, invisibles. Ahora están a un
// toque desde cualquier punto de la app, en su propia pestaña.
//
// La lógica se ha MOVIDO, no reescrito: los recordatorios hablan con
// valeriaNotifications con las mismas llamadas y en el mismo orden, y la
// tarjeta de voz y el modal de exportación son los mismos componentes.
//
// Se suma el selector de idioma de interfaz (ValeriaUiLangPicker), que hasta
// ahora no tenía un sitio natural donde vivir.
// ============================================================================
import { ScreenHeader } from './ui/ScreenHeader';
import React, { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { View, Text, Pressable, ScrollView, Switch, StyleSheet } from 'react-native';
import { Contrast, Hand, Sparkles, Type, Volume2 } from 'lucide-react-native';
import { V } from './valeriaTheme';
import { BlockIcon } from './ValeriaBlockIcons';
import {
  enableDailyReminders, disableReminders, remindersEnabled,
  loadReminderSlots, setReminderSlots as persistReminderSlots,
  REMINDER_SLOTS, ALL_REMINDER_SLOTS, ReminderSlot,
} from './valeriaNotifications';
import { ProPinModal } from './ValeriaProPin';
import { ValeriaProExportModal } from './ValeriaProExport';
import { ValeriaVoiceAuditModal } from './ValeriaVoiceAuditModal';
import { VoiceQualityCard } from './ValeriaVoiceUI';
import { ValeriaUiLangPicker } from './ValeriaUiLangPicker';
import { ListRow } from './ui/ListRow';
import { useT, UiStrings } from './i18n';
import { FONT } from './ui/fonts';
import { notify } from './ui/notify';
import {
  getAudioDesc, getCalmMode, getHighContrast, getLargeText, getMotorAccess,
  hydrateAccessibilityPrefs, setAudioDesc, setCalmMode, setHighContrast, setLargeText, setMotorAccess,
} from './valeriaCalmMode';

export const ValeriaSettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const t = useT();
  const [reminders, setReminders] = useState(false);
  // Se carga siempre, aunque los avisos estén apagados, para que al
  // reactivarlos se respete la última elección del adulto (GEN-01).
  const [slots, setSlots] = useState<ReminderSlot[]>(ALL_REMINDER_SLOTS);
  const [calmOn, setCalmOn] = useState(getCalmMode);
  const [motorOn, setMotorOn] = useState(getMotorAccess);
  const [hcOn, setHcOn] = useState(getHighContrast);
  const [ltOn, setLtOn] = useState(getLargeText);
  const [adOn, setAdOn] = useState(getAudioDesc);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinTarget, setPinTarget] = useState<'export' | 'audit'>('export');
  const [exportOpen, setExportOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await hydrateAccessibilityPrefs();
        setCalmOn(getCalmMode());
        setMotorOn(getMotorAccess());
        setHcOn(getHighContrast());
        setLtOn(getLargeText());
        setAdOn(getAudioDesc());
        setReminders(await remindersEnabled());
        setSlots(await loadReminderSlots());
      } catch (e) { /* noop */ }
    })();
  }, []);

  // Describe lo CONFIGURADO, no el límite del sistema (GEN-01).
  const summary = (list: ReminderSlot[], strings: UiStrings): string => {
    if (!list.length) return strings.hub.remindersNone;
    const horas = REMINDER_SLOTS.filter((d) => list.includes(d.slot))
      .map((d) => strings.hub.slotLabel(d.slot, d.hour).split('· ')[1] ?? `${d.hour}:00`).join(', ');
    return strings.hub.remindersSummary(list.length, horas);
  };

  const toggleReminders = async (next: boolean) => {
    if (next) {
      // Venir de cero franjas y encender el interruptor sin recibir nada sería
      // el mismo desconcierto que GEN-01 vino a corregir: se reactivan las cuatro.
      const wanted = slots.length ? slots : ALL_REMINDER_SLOTS;
      const ok = await enableDailyReminders(wanted);
      setReminders(ok);
      if (ok) setSlots(wanted);
      notify(ok ? t.hub.remindersOn(summary(wanted, t)) : t.hub.remindersNoPermission);
    } else {
      await disableReminders();
      setReminders(false);
      notify(t.hub.remindersDisabled);
    }
  };

  const toggleSlot = async (slot: ReminderSlot) => {
    const next = slots.includes(slot)
      ? slots.filter((sl) => sl !== slot)
      : ALL_REMINDER_SLOTS.filter((sl) => sl === slot || slots.includes(sl));
    setSlots(next);
    const ok = await persistReminderSlots(next);
    setReminders(ok);
    notify(next.length
      ? (ok ? summary(next, t) : t.hub.remindersNoSchedule)
      : t.hub.remindersNoSlots);
  };

  const toggleCalm = async (next: boolean) => {
    setCalmOn(next);
    await setCalmMode(next);
    notify(next ? t.settings.calmModeOnMsg : t.settings.calmModeOffMsg);
  };

  const toggleMotor = async (next: boolean) => {
    setMotorOn(next);
    await setMotorAccess(next);
    notify(next ? t.settings.motorAccessOnMsg : t.settings.motorAccessOffMsg);
  };

  const toggleHighContrast = async (next: boolean) => {
    setHcOn(next);
    await setHighContrast(next);
    notify(next ? t.settings.highContrastOnMsg : t.settings.highContrastOffMsg);
  };

  const toggleLargeText = async (next: boolean) => {
    setLtOn(next);
    await setLargeText(next);
    notify(next ? t.settings.largeTextOnMsg : t.settings.largeTextOffMsg);
  };

  const toggleAudioDesc = async (next: boolean) => {
    setAdOn(next);
    await setAudioDesc(next);
    notify(next ? t.settings.audioDescOnMsg : t.settings.audioDescOffMsg);
  };

  return (
    <View style={s.flex}>
      <ScreenHeader backLabel={t.common.back} kicker="valeria+" icon="tabSettings" title={t.tabs.settings} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ---- Recordatorios de sesión (GEN-01) ---- */}
        <ListRow
          icon="bell" accent="#b07400" tint="#fff4d6"
          title={t.hub.remindersTitle}
          subtitle={reminders ? `${summary(slots, t)} ${t.hub.remindersPickHint}` : t.hub.remindersOff}
          trailing={<Switch value={reminders} onValueChange={toggleReminders}
            trackColor={{ false: '#d1d5db', true: V.color.primary }} thumbColor="#ffffff" />}
        >
          {/* El selector aparece cuando los avisos están activos, que es cuando
              la elección tiene efecto. */}
          {reminders && (
            <View style={s.slotList}>
              {REMINDER_SLOTS.map((d) => {
                const on = slots.includes(d.slot);
                return (
                  <Pressable
                    key={d.slot}
                    onPress={() => toggleSlot(d.slot)}
                    style={[s.slotRow, on && s.slotRowOn]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${t.hub.slotLabel(d.slot, d.hour)}. ${t.hub.slotHint(d.slot)}`}
                  >
                    <View style={[s.slotCheck, on && s.slotCheckOn]}>
                      {on ? <BlockIcon name="check" color="#ffffff" size={14} /> : null}
                    </View>
                    <View style={{ flexShrink: 1, flexGrow: 1 }}>
                      <Text style={[s.slotLabel, on && s.slotLabelOn]}>{t.hub.slotLabel(d.slot, d.hour)}</Text>
                      <Text style={s.slotHint}>{t.hub.slotHint(d.slot)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ListRow>

        {/* ---- Calidad de la voz ---- */}
        <VoiceQualityCard />

        {/* ---- Idioma de la interfaz ---- */}
        {/* `onLight`: el selector está estilado para la cabecera turquesa de
            Créditos (texto blanco sobre translúcido). Aquí el fondo es claro. */}
        <View style={s.pickerWrap}><ValeriaUiLangPicker onLight /></View>

        {/* ---- Accesibilidad sensorial, motora y visual ---- */}
        <View style={{ height: V.space.md }} />
        <ListRow
          iconNode={Sparkles} accent="#6d4ae0" tint="#f0ebff"
          title={t.settings.calmModeTitle}
          subtitle={t.settings.calmModeSub}
          trailing={<Switch value={calmOn} onValueChange={toggleCalm}
            accessibilityRole="switch"
            accessibilityLabel={t.settings.calmModeTitle}
            accessibilityHint={t.settings.calmModeSub}
            trackColor={{ false: '#d1d5db', true: V.color.primary }} thumbColor="#ffffff" />}
        />
        <View style={{ height: V.space.md }} />
        <ListRow
          iconNode={Hand} accent="#00756f" tint="#e6f9f8"
          title={t.settings.motorAccessTitle}
          subtitle={t.settings.motorAccessSub}
          trailing={<Switch value={motorOn} onValueChange={toggleMotor}
            accessibilityRole="switch"
            accessibilityLabel={t.settings.motorAccessTitle}
            accessibilityHint={t.settings.motorAccessSub}
            trackColor={{ false: '#d1d5db', true: V.color.primary }} thumbColor="#ffffff" />}
        />
        <View style={{ height: V.space.md }} />
        <ListRow
          iconNode={Contrast} accent="#0f172a" tint="#e2e8f0"
          title={t.settings.highContrastTitle}
          subtitle={t.settings.highContrastSub}
          trailing={<Switch value={hcOn} onValueChange={toggleHighContrast}
            accessibilityRole="switch"
            accessibilityLabel={t.settings.highContrastTitle}
            accessibilityHint={t.settings.highContrastSub}
            trackColor={{ false: '#cbd5e1', true: '#0f172a' }} thumbColor="#ffffff" />}
        />
        <View style={{ height: V.space.md }} />
        <ListRow
          iconNode={Type} accent="#1d4ed8" tint="#dbeafe"
          title={t.settings.largeTextTitle}
          subtitle={t.settings.largeTextSub}
          trailing={<Switch value={ltOn} onValueChange={toggleLargeText}
            accessibilityRole="switch"
            accessibilityLabel={t.settings.largeTextTitle}
            accessibilityHint={t.settings.largeTextSub}
            trackColor={{ false: '#cbd5e1', true: '#1d4ed8' }} thumbColor="#ffffff" />}
        />
        <View style={{ height: V.space.md }} />
        <ListRow
          iconNode={Volume2} accent="#15803d" tint="#dcfce7"
          title={t.settings.audioDescTitle}
          subtitle={t.settings.audioDescSub}
          trailing={<Switch value={adOn} onValueChange={toggleAudioDesc}
            accessibilityRole="switch"
            accessibilityLabel={t.settings.audioDescTitle}
            accessibilityHint={t.settings.audioDescSub}
            trackColor={{ false: '#cbd5e1', true: '#15803d' }} thumbColor="#ffffff" />}
        />

        {/* ---- Seguimiento entre consultas: pauta, notas, otros centros, PIN ---- */}
        <View style={{ height: V.space.md }} />
        <ListRow
          icon="chart" accent="#00756f" tint="#e6f9f8"
          title={t.followUp.entryTitle}
          subtitle={t.followUp.entrySub}
          trailing="chevron"
          onPress={() => navigation.navigate('FollowUp')}
        />

        {/* ---- Acceso Profesional: PIN → exportación dual de evidencia ---- */}
        <View style={{ height: V.space.md }} />
        <ListRow
          icon="lock"
          title={t.hub.proAccessTitle}
          subtitle={t.hub.proAccessSub}
          onPress={() => { setPinTarget('export'); setPinOpen(true); }}
          accessibilityLabel={t.hub.proAccessA11y}
        />

        {/* ---- Auditoría del banco de voz (detrás del PIN profesional) ---- */}
        <View style={{ height: V.space.md }} />
        <ListRow
          icon="speaker"
          accent="#00756f"
          tint="#e6f9f8"
          title={t.voiceAudit.entryTitle}
          subtitle={t.voiceAudit.entrySub}
          onPress={() => { setPinTarget('audit'); setPinOpen(true); }}
          accessibilityLabel={t.voiceAudit.entryTitle}
        />
      </ScrollView>

      <ProPinModal
        open={pinOpen}
        onClose={() => setPinOpen(false)}
        subtitle={t.hub.proPinSubtitle}
        onUnlock={() => {
          setPinOpen(false);
          if (pinTarget === 'audit') setAuditOpen(true);
          else setExportOpen(true);
        }}
      />
      <ValeriaProExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
      <ValeriaVoiceAuditModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  header: {
    backgroundColor: V.color.primary, paddingTop: V.space.lg, paddingHorizontal: V.space.xl,
    paddingBottom: V.space.lg, borderBottomLeftRadius: 26, borderBottomRightRadius: 26,
  },
  logo: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 13, letterSpacing: 1, marginBottom: V.space.xs },
  headerTitle: { fontFamily: FONT.bodyBlack,...V.type.display, color: '#fff', letterSpacing: -0.4 },

  scroll: { padding: V.space.lg, paddingBottom: 88 }, // 58 px de barra + aire

  toast: {
    flexDirection: 'row', alignItems: 'center', gap: V.space.sm, backgroundColor: V.color.primaryTint,
    borderWidth: 1, borderColor: V.color.primary, borderRadius: 13, padding: 13, marginBottom: V.space.md,
  },
  toastCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: V.color.primary, alignItems: 'center', justifyContent: 'center' },
  toastCheckTxt: { fontFamily: FONT.bodyBlack,color: '#fff', fontSize: 13 },
  toastTxt: { fontFamily: FONT.bodyBlack,color: V.color.textPrimary, ...V.type.body, flex: 1 },

  // Tarjeta de HeroUI Native con el borde 3D del resto de la app.
  card: { backgroundColor: '#fff', borderWidth: 2, borderBottomWidth: 6, borderColor: '#e3dccf', borderRadius: 24, padding: 16, marginBottom: V.space.md },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  cardIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { fontSize: 17 },
  cardTitle: { fontFamily: FONT.bodyBlack,...V.type.body, fontSize: 14, color: V.color.textPrimary },
  cardSub: { fontFamily: FONT.bodyBlack,...V.type.caption, fontSize: 11.5, lineHeight: 15, color: V.color.textSecondary, marginTop: 2 },

  slotList: { marginTop: 12, gap: 8 },
  slotRow: {
    flexDirection: 'row', alignItems: 'center', gap: V.space.sm, borderWidth: 1, borderColor: V.color.border,
    borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#fbfaf7', minHeight: 52,
  },
  slotRowOn: { borderColor: V.color.primary, backgroundColor: '#effcfb' },
  slotCheck: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: '#d1d5db', backgroundColor: '#fff',
    textAlign: 'center', lineHeight: 18, fontSize: 12, fontWeight: V.font.extrabold, color: 'transparent', overflow: 'hidden',
  },
  slotCheckOn: { borderColor: V.color.primary, backgroundColor: V.color.primary, color: '#fff' },
  slotLabel: { fontFamily: FONT.bodyBlack, fontSize: 15, color: V.color.textPrimary },
  slotLabelOn: { color: V.color.primary },
  slotHint: { fontFamily: FONT.body, fontSize: 13, lineHeight: 17, color: V.color.textSecondary, marginTop: 1 },

  pickerWrap: { marginTop: 0 },

  proAccess: {
    flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#fff', borderWidth: 1,
    borderColor: V.color.border, borderRadius: 14, padding: 13, marginTop: V.space.md,
    minHeight: V.touchMin, ...V.shadow.card,
  },
  chev: { fontFamily: FONT.display,fontSize: 18, color: V.color.textSecondary },
});

export default ValeriaSettingsScreen;
