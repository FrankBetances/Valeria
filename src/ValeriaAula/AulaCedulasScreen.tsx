// ============================================================================
// Valeria+ · Cédulas visuales de anticipación e historias sociales (P6 / E3)
//
// Secuencias «Primero → Después → Final» para aula y casa, con lectura en voz
// alta y creador cifrado libre de datos personales (`@valeria_aula_cedulas`).
// Usa `ScreenHeader` para cumplir `check-aula.js (2)`.
// ============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  Check, CheckCircle2, Clock, Ear, Hand, Heart, Home, Music, Plus, RotateCcw, Sparkles, Trash2, Volume2,
} from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { ListRow, SectionLabel } from '../ui/ListRow';
import { enterAt } from '../ui/motion';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { useT } from '../i18n';
import { useUiLang } from '../i18n';
import { speakToChild, stopSpeaking } from '../valeriaVoice';
import { useCalmMode } from '../valeriaCalmMode';
import {
  builtInCedulas, CEDULA_CATEGORIAS, CEDULA_ICONS, deleteCustomCedula, readCustomCedulas, saveCustomCedula,
  type CedulaCategoria, type CedulaIcono, type CedulaVisual,
} from './aulaCedulas';
import { Chip, DataNotice, SectionTitle } from './aulaUi';

type IconCmp = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

const ICON_MAP: Record<CedulaIcono, IconCmp> = {
  clock: Clock,
  ear: Ear,
  hand: Hand,
  heart: Heart,
  home: Home,
  sparkles: Sparkles,
  check: Check,
  music: Music,
};

const CAT_ACCENT: Record<CedulaCategoria, { accent: string; tint: string }> = {
  transicion: { accent: '#00756f', tint: '#e6f9f8' },
  aula: { accent: '#6d4ae0', tint: '#f0ebff' },
  casa: { accent: '#b4400a', tint: '#fff1e6' },
  sensorial: { accent: '#0f766e', tint: '#ccfbf1' },
};

export const AulaCedulasScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const a = t.aula;
  const uiLang = useUiLang();
  const calm = useCalmMode();

  const [vista, setVista] = useState<'lista' | 'jugador' | 'editor'>('lista');
  const [catFiltro, setCatFiltro] = useState<CedulaCategoria | 'todas'>('todas');
  const [customs, setCustoms] = useState<CedulaVisual[]>([]);
  const [activa, setActiva] = useState<CedulaVisual | null>(null);
  const [hechos, setHechos] = useState<number[]>([]);

  // Editor state
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<CedulaCategoria>('transicion');
  const [pasosEdit, setPasosEdit] = useState<{ icono: CedulaIcono; texto: string }[]>([
    { icono: 'clock', texto: '' },
    { icono: 'hand', texto: '' },
    { icono: 'sparkles', texto: '' },
  ]);
  const [editError, setEditError] = useState('');

  const cargar = useCallback(async () => {
    setCustoms(await readCustomCedulas());
  }, []);

  useEffect(() => {
    void cargar();
    return () => { stopSpeaking(); };
  }, [cargar]);

  const todas = useMemo(() => [...customs, ...builtInCedulas(uiLang)], [customs, uiLang]);
  const visibles = useMemo(
    () => (catFiltro === 'todas' ? todas : todas.filter((c) => c.categoria === catFiltro)),
    [todas, catFiltro],
  );

  const abrirCedula = (c: CedulaVisual) => {
    stopSpeaking();
    setActiva(c);
    setHechos([]);
    setVista('jugador');
  };

  const abrirEditor = () => {
    stopSpeaking();
    setTitulo('');
    setCategoria('transicion');
    setPasosEdit([
      { icono: 'clock', texto: '' },
      { icono: 'hand', texto: '' },
      { icono: 'sparkles', texto: '' },
    ]);
    setEditError('');
    setVista('editor');
  };

  const togglePaso = (idx: number, texto: string) => {
    if (!calm) void Haptics.selectionAsync();
    stopSpeaking();
    speakToChild(texto);
    setHechos((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const guardar = async () => {
    setEditError('');
    const saved = await saveCustomCedula({ titulo, categoria, pasos: pasosEdit });
    if (!saved) {
      setEditError(a.cedulasSaveErr);
      return;
    }
    await cargar();
    abrirCedula(saved);
  };

  const eliminar = async (id: string) => {
    stopSpeaking();
    await deleteCustomCedula(id);
    await cargar();
    setActiva(null);
    setVista('lista');
  };

  const stepTag = (idx: number, total: number): string => {
    if (idx === 0) return a.cedulasOrderLabels[0];
    if (idx === total - 1) return a.cedulasOrderLabels[4];
    return a.cedulasOrderLabels[Math.min(idx, 3)];
  };

  if (vista === 'editor') {
    return (
      <View style={s.flex}>
        <ScreenHeader
          onBack={() => setVista('lista')} backLabel={t.common.back}
          kicker={a.kicker} title={a.cedulasEditorTitle} subtitle={a.cedulasSub}
        />
        <ScrollView style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.card}>
            <Text style={s.label}>{a.cedulasNameLabel}</Text>
            <TextInput
              value={titulo}
              onChangeText={(v) => { setTitulo(v); if (editError) setEditError(''); }}
              placeholder={a.cedulasNamePh} placeholderTextColor="#6b7280"
              maxLength={48} accessibilityLabel={a.cedulasNameLabel} style={s.input}
            />
          </View>

          <SectionTitle>{a.cedulasCatLabel}</SectionTitle>
          <View style={s.wrap}>
            {CEDULA_CATEGORIAS.map((cat) => (
              <Chip key={cat} role="radio" label={a.cedulasCats[cat]} on={categoria === cat} onPress={() => setCategoria(cat)} />
            ))}
          </View>

          <SectionTitle>{a.cedulasStepsTitle}</SectionTitle>
          {pasosEdit.map((p, idx) => (
            <View key={idx} style={s.editStep}>
              <Text style={s.editKicker}>{a.cedulasStepPh(idx + 1)}</Text>
              <TextInput
                value={p.texto}
                onChangeText={(txt) => {
                  setEditError('');
                  setPasosEdit((prev) => prev.map((it, k) => (k === idx ? { ...it, texto: txt } : it)));
                }}
                placeholder={a.cedulasStepPh(idx + 1)} placeholderTextColor="#6b7280"
                maxLength={80} accessibilityLabel={a.cedulasStepPh(idx + 1)} style={[s.input, s.inputSmall]}
              />
              <View style={s.iconPickRow}>
                {CEDULA_ICONS.map((ic) => {
                  const Icon = ICON_MAP[ic];
                  const on = p.icono === ic;
                  return (
                    <Pressable
                      key={ic}
                      onPress={() => setPasosEdit((prev) => prev.map((it, k) => (k === idx ? { ...it, icono: ic } : it)))}
                      accessibilityRole="radio" accessibilityState={{ selected: on }}
                      style={[s.icBtn, on && s.icBtnOn]}
                    >
                      <Icon size={18} color={on ? '#005f5b' : '#4b5563'} strokeWidth={2.2} />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

          {!!editError && <Text style={s.err} role="alert">{editError}</Text>}
          <View style={s.gap}><DataNotice text={a.dataNotice} /></View>
          <View style={s.gap}>
            <Button onPress={() => void guardar()} accessibilityLabel={a.cedulasSaveBtn} className="h-14 rounded-2xl bg-[#00c4bd]">
              <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.cedulasSaveBtn}</UiText>
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (vista === 'jugador' && activa) {
    const doneAll = hechos.length === activa.pasos.length;
    return (
      <View style={s.flex}>
        <ScreenHeader
          onBack={() => { stopSpeaking(); setVista('lista'); }} backLabel={t.common.back}
          kicker={a.cedulasCats[activa.categoria]} title={activa.titulo}
          subtitle={`${hechos.length} / ${activa.pasos.length}`}
        />
        <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Text style={s.hintTop}>{a.cedulasSpeakHint}</Text>

          {activa.pasos.map((p, idx) => {
            const Icon = ICON_MAP[p.icono] ?? Check;
            const done = hechos.includes(idx);
            return (
              <Animated.View key={p.id} entering={calm ? undefined : enterAt(idx)}>
                <Pressable
                  onPress={() => togglePaso(idx, p.texto)}
                  accessibilityRole="button"
                  accessibilityState={{ checked: done }}
                  accessibilityLabel={`${stepTag(idx, activa.pasos.length)}: ${p.texto}`}
                  style={[s.playCard, done && s.playCardDone]}
                >
                  <View style={[s.playIcon, done && s.playIconDone]}>
                    <Icon size={28} color={done ? '#ffffff' : '#005f5b'} strokeWidth={2.3} />
                  </View>
                  <View style={s.playBody}>
                    <Text style={s.playTag}>{stepTag(idx, activa.pasos.length)}</Text>
                    <Text style={[s.playText, done && s.playTextDone]}>{p.texto}</Text>
                  </View>
                  <View style={s.playRight}>
                    {done
                      ? <CheckCircle2 size={26} color="#0a7d54" strokeWidth={2.6} />
                      : <Volume2 size={22} color="#00756f" strokeWidth={2.2} />}
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}

          {doneAll && (
            <View style={s.doneBox}>
              <CheckCircle2 size={28} color="#0a7d54" strokeWidth={2.5} />
              <Text style={s.doneTxt}>{a.cedulasDoneTitle}</Text>
            </View>
          )}

          <View style={s.gap}>
            <Button
              variant="outline"
              onPress={() => { stopSpeaking(); setHechos([]); }}
              accessibilityLabel={a.cedulasDoneReset}
              className="h-12 rounded-2xl border-[#00756f] bg-white"
            >
              <RotateCcw size={18} color="#005f5b" strokeWidth={2.4} />
              <UiText className="text-base text-[#005f5b]" style={{ fontFamily: FONT.bodyBlack }}>{a.cedulasDoneReset}</UiText>
            </Button>
          </View>

          {activa.custom && (
            <View style={s.gap}>
              <Button
                variant="outline"
                onPress={() => void eliminar(activa.id)}
                accessibilityLabel={a.cedulasDeleteBtn}
                className="h-12 rounded-2xl border-[#e5b4b4] bg-white"
              >
                <Trash2 size={18} color="#b91c1c" strokeWidth={2.2} />
                <UiText className="text-base text-[#b91c1c]" style={{ fontFamily: FONT.bodyBlack }}>{a.cedulasDeleteBtn}</UiText>
              </Button>
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={a.cedulasTitle} subtitle={a.cedulasSub}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.catRow}>
          <Chip role="radio" label={a.cedulasAll} on={catFiltro === 'todas'} onPress={() => setCatFiltro('todas')} />
          {CEDULA_CATEGORIAS.map((cat) => (
            <Chip key={cat} role="radio" label={a.cedulasCats[cat]} on={catFiltro === cat} onPress={() => setCatFiltro(cat)} />
          ))}
        </ScrollView>

        <View style={s.gap}>
          <Button onPress={abrirEditor} accessibilityLabel={a.cedulasNew} className="h-12 rounded-2xl bg-[#00c4bd]">
            <Plus size={20} color="#0b1220" strokeWidth={2.8} />
            <UiText className="text-base text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.cedulasNew}</UiText>
          </Button>
        </View>

        <SectionLabel>{a.cedulasTitle}</SectionLabel>
        {visibles.map((item, idx) => {
          const ic = item.pasos[0]?.icono ?? 'clock';
          const palette = CAT_ACCENT[item.categoria];
          const sub = `${a.cedulasCats[item.categoria]} · ${a.cedulasStepsBadge(item.pasos.length)}${item.custom ? ` · ${a.cedulasCustomTag}` : ''}`;
          return (
            <ListRow
              key={item.id}
              index={idx}
              iconNode={ICON_MAP[ic]}
              accent={palette.accent}
              tint={palette.tint}
              title={item.titulo}
              subtitle={sub}
              onPress={() => abrirCedula(item)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 36 },
  catRow: { gap: 8, paddingRight: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap: { marginTop: 14 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8', padding: 16 },
  label: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: V.color.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 50,
    fontFamily: FONT.display, fontSize: 18, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  inputSmall: { fontFamily: FONT.bodyBold, fontSize: 15, minHeight: 46 },
  editStep: { backgroundColor: '#ffffff', borderRadius: 18, borderWidth: 1, borderColor: '#ece5d8', padding: 14, marginBottom: 10, gap: 8 },
  editKicker: { fontFamily: FONT.bodyBlack, fontSize: 12, color: '#005f5b', letterSpacing: 0.6, textTransform: 'uppercase' },
  iconPickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  icBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: '#e3dccf', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafaf9' },
  icBtnOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  err: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#b91c1c', marginTop: 10 },
  hintTop: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 20, color: V.color.textSecondary, marginBottom: 14 },
  playCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#ffffff', borderRadius: 22,
    borderWidth: 1.5, borderColor: '#e3dccf', borderBottomWidth: 5, padding: 16, marginBottom: 12, minHeight: 78,
  },
  playCardDone: { borderColor: '#0a7d54', backgroundColor: '#ecfdf5' },
  playIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  playIconDone: { backgroundColor: '#0a7d54' },
  playBody: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  playTag: { fontFamily: FONT.bodyBlack, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: '#005f5b', marginBottom: 2 },
  playText: { fontFamily: FONT.display, fontSize: 17, lineHeight: 23, color: V.color.textPrimary },
  playTextDone: { color: '#065f46' },
  playRight: { paddingLeft: 4 },
  doneBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ecfdf5', borderWidth: 1.5, borderColor: '#9fd8b9', borderRadius: 18, padding: 14, marginTop: 4 },
  doneTxt: { flexShrink: 1, fontFamily: FONT.display, fontSize: 17, color: '#065f46' },
});

export default AulaCedulasScreen;
