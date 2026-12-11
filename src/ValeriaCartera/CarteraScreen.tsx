// ============================================================================
// Valeria+ · Cartera del profesional (1/12/2026)
//
// Todos los pacientes de un profesional en un solo aparato, sin límite. Se
// entra con el PIN profesional de siempre. De cada paciente la lista enseña
// la inicial, el alias, la edad, cuántos días hace del último informe, el
// porcentaje de la última semana completa (verde ≥ 80 %, ámbar 50-79 %, rojo
// < 50 %, gris sin datos) y la próxima revisión. Primero quien necesita
// atención. Lista virtualizada: no hay tope de pacientes.
//
// Dos altas: escanear el QR de la familia (no hace falta ficha ni paciente
// activo en este aparato) o añadir sin vincular y vincular después. Los
// informes de las familias se escanean aquí mismo; se reconoce al paciente por
// el propio código.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Reanimated from 'react-native-reanimated';
import { ChevronRight, ClipboardList, Lock, Plus, ScanLine, Search } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { notify } from '../ui/notify';
import { useT } from '../i18n';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { ProPinModal } from '../ValeriaProPin';
import { ValeriaQrScanModal } from '../ValeriaQrScanModal';
import {
  LINK_PREFIX, clearCurrentPro, currentPro, extractNoteCodeFromInput, isUnlocked,
} from '../valeriaFollowUp';
import { INFORME_PREFIX } from '../valeriaCarteraCodec';
import {
  CarteraEntry, ALIAS_MAX, EDAD_MAX, addPatientFromLinkCode, addPatientUnlinked, daysSinceLastReport, importInformeCode,
  lastCompleteWeek, listCartera, pctTone, sortCartera,
} from '../valeriaCartera';
import { INK, Initial, PctBar, TEAL, TONE_COLOR, fmtYmd } from './carteraUi';

type Banner = { kind: 'ok' | 'err'; text: string } | null;

export const CarteraScreen: React.FC<{ navigation: any; route?: { params?: { incomingCode?: string } } }> = ({ navigation, route }) => {
  const t = useT();
  const c = t.cartera;
  const [unlocked, setUnlocked] = useState(isUnlocked());
  // La hoja del PIN se abre DESPUÉS de montar (montada ya abierta no hace la transición y queda fuera de
  // pantalla) y se desmonta tras cerrarse (en web su capa seguía capturando los toques de la cartera).
  const [pinOpen, setPinOpen] = useState(false);
  const [pinMounted, setPinMounted] = useState(true);
  const [list, setList] = useState<CarteraEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [alias, setAlias] = useState('');
  const [edad, setEdad] = useState('');
  const [scan, setScan] = useState<null | 'add' | 'report'>(null);
  const [paste, setPaste] = useState('');
  const [banner, setBanner] = useState<Banner>(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    setList(await listCartera());
    setNow(new Date());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    void load();
    return navigation.addListener('focus', () => { void load(); });
  }, [navigation, load, unlocked]);

  const showPin = useCallback(() => {
    setPinMounted(true);
    setTimeout(() => setPinOpen(true), 60);
  }, []);
  const hidePin = useCallback(() => {
    setPinOpen(false);
    setTimeout(() => setPinMounted(false), 350);
  }, []);

  useEffect(() => {
    if (isUnlocked()) { setPinMounted(false); return; }
    showPin();
  }, [showPin]);

  // Al perder el foco (p. ej. deep link o cambio de ruta), desmonta la hoja de PIN para que no tape la nueva pantalla.
  useEffect(() => navigation.addListener('blur', () => {
    setPinOpen(false);
    setPinMounted(false);
  }), [navigation]);

  // La sesión profesional se cierra al salir de la cartera (igual que en Seguimiento).
  useEffect(() => () => clearCurrentPro(), []);

  const say = (b: NonNullable<Banner>) => { setBanner(b); notify(b.text); };

  const handleCode = useCallback(async (raw: string) => {
    const clean = extractNoteCodeFromInput(raw);
    if (clean.startsWith(LINK_PREFIX)) {
      const current = await listCartera();
      const res = await addPatientFromLinkCode(clean, { alias: alias.trim() || c.noAlias(current.length + 1), edad });
      if (!res.ok) {
        say({ kind: 'err', text: res.reason === 'not_family' ? c.notFamily : res.reason === 'save_error' ? c.saveError : c.linkBad });
        return;
      }
      say({ kind: 'ok', text: res.duplicate ? c.patientDup(res.entry.alias) : c.patientAdded(res.entry.alias) });
      setAlias(''); setEdad(''); setAdding(false); setPaste('');
      await load();
      navigation.navigate('CarteraPaciente', { id: res.entry.id });
      return;
    }
    if (clean.startsWith(INFORME_PREFIX)) {
      const res = await importInformeCode(clean);
      if (!res.ok) {
        say({
          kind: 'err',
          text: res.reason === 'wrong_patient' ? c.reportWrongPatient
            : res.reason === 'unverified' ? c.reportUnverified
              : res.reason === 'save_error' ? c.saveError : c.badCode,
        });
        return;
      }
      say({ kind: 'ok', text: res.duplicate ? c.reportDup(res.entry.alias) : c.reportOk(res.entry.alias) });
      setPaste('');
      await load();
      return;
    }
    say({ kind: 'err', text: c.badCode });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alias, edad, c, load, navigation]);

  // Un informe que llega por enlace (valeria://nota?c=…) se procesa en cuanto hay sesión.
  const incoming = route?.params?.incomingCode;
  useEffect(() => {
    if (unlocked && incoming) void handleCode(incoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, incoming]);

  const addUnlinked = async () => {
    const res = await addPatientUnlinked({ alias: alias.trim() || c.noAlias(list.length + 1), edad });
    if (!res.ok || !res.entry) { say({ kind: 'err', text: c.saveError }); return; }
    say({ kind: 'ok', text: c.patientAdded(res.entry.alias) });
    setAlias(''); setEdad(''); setAdding(false);
    await load();
    navigation.navigate('CarteraPaciente', { id: res.entry.id });
  };

  const rows = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const filtered = q ? list.filter((e) => e.alias.toLocaleLowerCase().includes(q)) : list;
    return sortCartera(filtered, now);
  }, [list, query, now]);

  const subtitle = list.length === 0 ? c.countNone : c.count(list.length);
  const pro = unlocked ? currentPro() : null;

  const header = (
    <View>
      {!!banner && (
        <View style={[s.banner, banner.kind === 'ok' ? s.bannerOk : s.bannerErr]} role="alert">
          <Text style={banner.kind === 'ok' ? s.bannerOkTxt : s.bannerErrTxt}>{banner.text}</Text>
        </View>
      )}

      <View style={s.actions}>
        <Button
          onPress={() => setAdding((v) => !v)} accessibilityLabel={c.addTitle}
          className="h-12 rounded-2xl bg-[#00c4bd]"
        >
          <Plus size={20} color={INK} strokeWidth={3} />
          <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }} numberOfLines={1}>{c.addTitle}</UiText>
        </Button>
        <Button
          variant="outline" onPress={() => setScan('report')} accessibilityLabel={c.scanReportBtn}
          className="h-12 rounded-2xl border-[#00756f] bg-white"
        >
          <ScanLine size={19} color={TEAL} strokeWidth={2.4} />
          <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }} numberOfLines={1}>{c.scanReportBtn}</UiText>
        </Button>
      </View>

      {adding && (
        <Reanimated.View entering={enterAt(0)} style={s.card}>
          <Text style={s.cardTitle}>{c.addTitle}</Text>
          <Text style={s.fieldLbl}>{c.aliasLabel}</Text>
          <TextInput
            value={alias} onChangeText={setAlias} placeholder={c.addAliasPh} placeholderTextColor="#6b7280"
            maxLength={ALIAS_MAX} style={s.input} accessibilityLabel={c.addAliasPh}
          />
          <Text style={s.fieldLbl}>{c.edadLabel}</Text>
          <TextInput
            value={edad} onChangeText={setEdad} placeholder={c.addEdadPh} placeholderTextColor="#6b7280"
            maxLength={EDAD_MAX} style={s.input} accessibilityLabel={c.addEdadPh}
          />
          <Text style={s.muted}>{c.addHint}</Text>
          <View style={s.btnCol}>
            <Button onPress={() => setScan('add')} accessibilityLabel={c.addScanBtn} className="h-12 rounded-2xl bg-[#00c4bd]">
              <ScanLine size={20} color={INK} strokeWidth={2.6} />
              <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }} numberOfLines={1}>{c.addScanBtn}</UiText>
            </Button>
            <Button variant="outline" onPress={() => void addUnlinked()} accessibilityLabel={c.addNoLinkBtn} className="h-12 rounded-2xl border-[#00756f] bg-white">
              <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }} numberOfLines={1}>{c.addNoLinkBtn}</UiText>
            </Button>
          </View>
          <Text style={s.fieldLbl}>{c.pasteLabel}</Text>
          <TextInput
            value={paste} onChangeText={setPaste} placeholder={c.pastePh} placeholderTextColor="#6b7280"
            style={s.input} autoCapitalize="none" autoCorrect={false} accessibilityLabel={c.pasteLabel}
          />
          <Pressable
            onPress={() => void handleCode(paste)} disabled={!paste.trim()} accessibilityRole="button"
            style={[s.ghost, !paste.trim() && s.off]}
          >
            <Text style={s.ghostTxt}>{c.pasteBtn}</Text>
          </Pressable>
        </Reanimated.View>
      )}

      <View style={s.search}>
        <Search size={18} color="#6b7280" strokeWidth={2.4} />
        <TextInput
          value={query} onChangeText={setQuery} placeholder={c.searchPh} placeholderTextColor="#6b7280"
          style={s.searchInput} accessibilityLabel={c.searchPh} autoCorrect={false}
        />
      </View>
    </View>
  );

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={c.kicker} title={c.title}
        subtitle={pro ? `${pro.name} · ${subtitle}` : unlocked ? subtitle : undefined}
      />

      {unlocked && (
        <FlatList
          data={rows}
          keyExtractor={(e) => e.id}
          contentContainerStyle={s.listPad}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={header}
          ListEmptyComponent={(
            !loaded ? undefined : (
            <View style={s.empty}>
              <ClipboardList size={34} color={TEAL} strokeWidth={2} />
              <Text style={s.emptyTitle}>{list.length === 0 ? c.empty : c.noMatch}</Text>
              {list.length === 0 && <Text style={s.muted}>{c.emptyHint}</Text>}
            </View>
            )
          )}
          ListFooterComponent={(
            <Pressable
              onPress={() => { clearCurrentPro(); setUnlocked(false); showPin(); }}
              accessibilityRole="button" style={s.lock}
            >
              <Lock size={16} color="#4b5563" strokeWidth={2.4} />
              <Text style={s.lockTxt}>{c.lockBtn}</Text>
            </Pressable>
          )}
          renderItem={({ item, index }) => {
            const week = lastCompleteWeek(item, now);
            const days = daysSinceLastReport(item, now);
            const tone = pctTone(week ? week.pct : null);
            const state = !item.pidHash ? c.unlinked : !item.familyPubKey ? c.pendingLink : null;
            const pctLabel = week ? c.weekPct(week.pct) : c.noWeek;
            const reviewDue = !!item.pauta?.r && item.pauta.r < new Date().toISOString().slice(0, 10);
            return (
              <Reanimated.View entering={enterAt(index)}>
                <Pressable
                  onPress={() => navigation.navigate('CarteraPaciente', { id: item.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.alias}. ${item.edad}. ${days === null ? c.noReport : c.lastReport(days)}. ${pctLabel}`}
                  style={s.row}
                >
                  <Initial alias={item.alias} />
                  <View style={s.rowBody}>
                    <Text style={s.alias} numberOfLines={1}>
                      {item.alias}
                      {!!item.edad && <Text style={s.edad}>{`  ·  ${item.edad}`}</Text>}
                    </Text>
                    <Text style={[s.sub, days === null && { color: TONE_COLOR.low }]} numberOfLines={1}>
                      {days === null ? c.noReport : c.lastReport(days)}
                    </Text>
                    {state ? (
                      <Text style={s.subWarn} numberOfLines={2}>{state}</Text>
                    ) : (
                      <PctBar pct={week ? week.pct : null} tone={tone} label={pctLabel} />
                    )}
                    {!!item.pauta?.r && (
                      <Text style={[s.sub, reviewDue && { color: TONE_COLOR.low, fontFamily: FONT.bodyBlack }]} numberOfLines={1}>
                        {c.review(fmtYmd(item.pauta.r))}
                      </Text>
                    )}
                  </View>
                  <ChevronRight size={22} color="#6b7280" strokeWidth={2.4} />
                </Pressable>
              </Reanimated.View>
            );
          }}
        />
      )}

      {pinMounted && (
        <ProPinModal
          open={pinOpen}
          onClose={() => { hidePin(); if (!isUnlocked()) navigation.goBack(); }}
          subtitle={c.pinSubtitle}
          onUnlock={() => { hidePin(); setUnlocked(true); }}
        />
      )}

      {scan !== null && (
        <ValeriaQrScanModal
          open
          onClose={() => setScan(null)}
          subtitle={c.scanSub}
          onScanned={(code) => { setScan(null); void handleCode(code); }}
        />
      )}
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  listPad: { padding: 20, paddingBottom: 40 },
  actions: { gap: 10 },
  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16, marginTop: 14, gap: 10 },
  cardTitle: { fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  input: {
    borderWidth: 1, borderColor: '#cfd8d6', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textPrimary, backgroundColor: '#fff', minHeight: 48,
  },
  muted: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary },
  fieldLbl: { fontFamily: FONT.bodyBlack, fontSize: 14, color: V.color.textPrimary, marginTop: 6 },
  btnCol: { gap: 10, marginTop: 4 },
  ghost: { minHeight: 48, borderRadius: 16, borderWidth: 1.5, borderColor: TEAL, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  ghostTxt: { fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  off: { opacity: 0.45 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 6, backgroundColor: '#fff',
    borderRadius: 16, borderWidth: 1, borderColor: '#cfd8d6', paddingHorizontal: 14, minHeight: 50,
  },
  searchInput: { flex: 1, fontFamily: FONT.bodyBold, fontSize: 15, color: V.color.textPrimary, paddingVertical: 10 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1,
    borderColor: '#ece5d8', padding: 14, marginTop: 10, minHeight: 84,
  },
  rowBody: { flexShrink: 1, flexGrow: 1, flexBasis: 0 },
  alias: { fontFamily: FONT.display, fontSize: 18, lineHeight: 23, color: V.color.textPrimary },
  edad: { fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textSecondary },
  sub: { fontFamily: FONT.bodyBold, fontSize: 13.5, lineHeight: 19, color: V.color.textSecondary, marginTop: 2 },
  subWarn: { fontFamily: FONT.bodyBlack, fontSize: 13.5, lineHeight: 19, color: '#9a3412', marginTop: 2 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 36, paddingHorizontal: 10 },
  emptyTitle: { fontFamily: FONT.display, fontSize: 19, lineHeight: 24, color: V.color.textPrimary, textAlign: 'center' },
  banner: { borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1 },
  bannerOk: { backgroundColor: '#e7f7ee', borderColor: '#b8e3cb' },
  bannerErr: { backgroundColor: '#fdecec', borderColor: '#f3c1c1' },
  bannerOkTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, lineHeight: 19, color: '#065f46' },
  bannerErrTxt: { fontFamily: FONT.bodyBlack, fontSize: 14, lineHeight: 19, color: '#991b1b' },
  lock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, marginTop: 20 },
  lockTxt: { fontFamily: FONT.bodyBold, fontSize: 14, color: '#4b5563' },
});

export default CarteraScreen;
