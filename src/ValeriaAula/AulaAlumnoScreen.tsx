// ============================================================================
// Valeria+ · Modo aula · Alta y edición de alumno (P6.1)
//
// Alta en menos de 10 s: el alias lleva el foco, el avatar ya viene elegido al
// azar entre los 12 × 6 y «Guardar» queda siempre visible abajo. Solo alias,
// avatar, idioma y apoyos pedagógicos opcionales: ni nombre real, ni datos de
// salud (lo vigila `scripts/check-aula.js`).
// ============================================================================
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Check, Trash2 } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { Button } from '../components/ui/button';
import { Text as UiText } from '../components/ui/text';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { useT } from '../i18n';
import { getUiLang } from '../valeriaUiLang';
import type { Locale } from '../valeriaLocale';
import { APOYOS, type Alumno, type Apoyo } from './aulaTypes';
import { crearAlumno, eliminarAlumno, guardarAlumno, readAlumnos } from './aulaStore';
import {
  AVATAR_COLORS, AVATAR_ICONS, AVATAR_ICON_KEYS, AVATAR_INK, Avatar, Chip, DataNotice, SectionTitle, randomAvatar,
} from './aulaUi';

const LINGUAS: Locale[] = ['es', 'gl', 'ca', 'en-US', 'es-DO', 'eu'];
const linguaPorDefecto = (): Locale => {
  const u = getUiLang();
  return u === 'en' ? 'en-US' : u;
};

export const AulaAlumnoScreen: React.FC<{ navigation: any; route?: { params?: { pid?: string } } }> = ({ navigation, route }) => {
  const t = useT();
  const a = t.aula;
  const pid = route?.params?.pid;
  const editando = !!pid;

  const [alias, setAlias] = useState('');
  const [avatar, setAvatar] = useState(randomAvatar);
  const [lingua, setLingua] = useState<Locale>(linguaPorDefecto);
  const [apoyos, setApoyos] = useState<Apoyo[]>([]);
  const [etiquetaGrupo, setEtiquetaGrupo] = useState('');
  const [original, setOriginal] = useState<Alumno | null>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [borrar, setBorrar] = useState(false);

  useEffect(() => {
    if (!pid) return;
    void readAlumnos().then((lista) => {
      const al = lista.find((x) => x.pid === pid);
      if (!al) { navigation.goBack(); return; }
      setOriginal(al); setAlias(al.alias); setAvatar(al.avatar); setLingua(al.lingua); setApoyos(al.apoyos);
      setEtiquetaGrupo(al.etiquetaGrupo ?? '');
    });
  }, [pid, navigation]);

  const etiquetaLingua = useMemo<Record<string, string>>(() => ({
    es: t.voice.localeEs, gl: t.voice.localeGl, ca: t.voice.localeCa,
    'en-US': t.voice.localeEnUS, 'es-DO': t.voice.localeEsDO, eu: t.voice.localeEu,
  }), [t]);

  const alternar = (ap: Apoyo) => {
    void Haptics.selectionAsync();
    setApoyos((prev) => (prev.includes(ap) ? prev.filter((x) => x !== ap) : [...prev, ap]));
  };

  const guardar = async () => {
    if (guardando) return;
    if (!alias.trim()) { setError(a.aliasRequired); return; }
    setGuardando(true);
    setError('');
    const ordenados = APOYOS.filter((x) => apoyos.includes(x));
    const grupoLimpio = etiquetaGrupo.trim().slice(0, 24);
    let ok = false;
    try {
      if (original) {
        const { etiquetaGrupo: _prev, ...rest } = original;
        ok = await guardarAlumno({
          ...rest,
          alias: alias.trim(), avatar, lingua, apoyos: ordenados,
          ...(grupoLimpio ? { etiquetaGrupo: grupoLimpio } : {}),
        });
      } else {
        ok = !!(await crearAlumno({ alias, avatar, lingua, apoyos: ordenados, etiquetaGrupo: grupoLimpio }));
      }
    } catch (e) { ok = false; }
    setGuardando(false);
    if (ok) navigation.goBack(); else setError(a.saveFail);
  };

  const eliminar = async () => {
    if (!pid) return;
    setBorrar(false);
    await eliminarAlumno(pid);
    navigation.goBack();
  };

  const nombreIcono = a.avatarIcons[avatar.icon as keyof typeof a.avatarIcons] ?? avatar.icon;
  const nombreColor = a.avatarColors[Math.max(0, AVATAR_COLORS.indexOf(avatar.color))];

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back}
        kicker={a.kicker} title={editando ? a.alumnoEditTitle : a.alumnoNewTitle}
      />

      <ScrollView style={s.flex} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Alias + avatar elegido */}
        <Animated.View entering={enterAt(0)} style={s.card}>
          <View style={s.aliasRow}>
            <View accessible accessibilityRole="image" accessibilityLabel={a.avatarA11y(String(nombreIcono), nombreColor, true)}>
              <Avatar avatar={avatar} size={84} />
            </View>
            <View style={s.aliasCol}>
              <Text style={s.label}>{a.aliasLabel}</Text>
              <TextInput
                value={alias}
                onChangeText={(v) => { setAlias(v); if (error) setError(''); }}
                placeholder={a.aliasPh} placeholderTextColor="#6b7280"
                maxLength={24} autoFocus={!editando} autoCapitalize="words" autoCorrect={false}
                returnKeyType="done" onSubmitEditing={() => void guardar()}
                accessibilityLabel={a.aliasLabel}
                style={[s.input, !!error && s.inputErr]}
              />
            </View>
          </View>
          {error ? <Text style={s.err} role="alert">{error}</Text> : <Text style={s.hint}>{a.aliasHint}</Text>}
        </Animated.View>

        {/* Grupo o clase (opcional, sin datos personales) */}
        <View style={[s.card, { marginTop: 12 }]}>
          <Text style={s.label}>{a.groupLabel}</Text>
          <TextInput
            value={etiquetaGrupo}
            onChangeText={setEtiquetaGrupo}
            placeholder={a.groupPh} placeholderTextColor="#6b7280"
            maxLength={24} autoCapitalize="words" autoCorrect={false}
            accessibilityLabel={a.groupLabel}
            style={[s.input, { fontSize: 17, minHeight: 48 }]}
          />
        </View>

        {/* Avatar: 12 iconos × 6 colores */}
        <SectionTitle>{a.avatarLabel}</SectionTitle>
        <Animated.View entering={enterAt(1)} style={s.card}>
          <View style={s.wrap}>
            {AVATAR_ICON_KEYS.map((k) => {
              const Icon = AVATAR_ICONS[k];
              const on = avatar.icon === k;
              return (
                <Pressable
                  key={k} onPress={() => { void Haptics.selectionAsync(); setAvatar({ ...avatar, icon: k }); }}
                  accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
                  accessibilityLabel={a.avatarIcons[k as keyof typeof a.avatarIcons]}
                  style={[s.iconBtn, on && { backgroundColor: avatar.color, borderColor: AVATAR_INK }]}
                >
                  <Icon size={26} color={AVATAR_INK} strokeWidth={2.2} />
                </Pressable>
              );
            })}
          </View>
          <View style={[s.wrap, s.colorRow]}>
            {AVATAR_COLORS.map((c, i) => {
              const on = avatar.color === c;
              return (
                <Pressable
                  key={c} onPress={() => { void Haptics.selectionAsync(); setAvatar({ ...avatar, color: c }); }}
                  accessibilityRole="radio" accessibilityState={{ selected: on, checked: on }}
                  accessibilityLabel={a.avatarColors[i]}
                  style={[s.colorBtn, { backgroundColor: c }, on && s.colorOn]}
                >
                  {on && <Check size={22} color={AVATAR_INK} strokeWidth={3.2} />}
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        {/* Idioma de trabajo */}
        <SectionTitle>{a.linguaLabel}</SectionTitle>
        <View style={s.wrap}>
          {LINGUAS.map((l) => (
            <Chip key={l} role="radio" label={etiquetaLingua[l]} on={lingua === l} onPress={() => setLingua(l)} />
          ))}
        </View>

        {/* Cómo le ayuda trabajar (opcional) */}
        <SectionTitle hint={a.apoyosSub}>{a.apoyosTitle}</SectionTitle>
        <View style={s.apoyos}>
          {APOYOS.map((ap) => {
            const on = apoyos.includes(ap);
            return (
              <Pressable
                key={ap} onPress={() => alternar(ap)}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                accessibilityLabel={`${a.apoyos[ap].label}. ${a.apoyos[ap].desc}`}
                style={[s.apoyo, on && s.apoyoOn]}
              >
                <View style={s.apoyoTxt}>
                  <Text style={[s.apoyoLabel, on && s.apoyoLabelOn]}>{a.apoyos[ap].label}</Text>
                  <Text style={s.apoyoDesc}>{a.apoyos[ap].desc}</Text>
                </View>
                <View style={[s.check, on && s.checkOn]}>{on && <Check size={18} color="#ffffff" strokeWidth={3.4} />}</View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.notice}><DataNotice text={a.dataNotice} /></View>

        {editando && (
          <View style={s.delete}>
            <Button variant="outline" onPress={() => setBorrar(true)} accessibilityLabel={a.deleteAlumno} className="h-12 rounded-2xl border-[#e5b4b4] bg-white">
              <Trash2 size={18} color="#b91c1c" strokeWidth={2.2} />
              <UiText className="text-base text-[#b91c1c]" style={{ fontFamily: FONT.bodyBlack }}>{a.deleteAlumno}</UiText>
            </Button>
          </View>
        )}
      </ScrollView>

      {/* Guardar siempre visible */}
      <View style={s.footer}>
        <Button onPress={() => void guardar()} disabled={guardando} accessibilityLabel={a.saveAlumno} className="h-14 rounded-2xl bg-[#00c4bd]">
          <UiText className="text-lg text-[#0b1220]" style={{ fontFamily: FONT.display }}>{a.saveAlumno}</UiText>
        </Button>
      </View>

      <Dialog open={borrar} onOpenChange={setBorrar}>
        <DialogContent closeLabel={t.common.close}>
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">{a.deleteTitle(alias || original?.alias || '')}</DialogTitle>
            <DialogDescription className="text-sm font-semibold leading-5">{a.deleteBody}</DialogDescription>
          </DialogHeader>
          <Button onPress={() => void eliminar()} accessibilityLabel={a.deleteConfirm} className="h-12 rounded-2xl bg-[#b91c1c]">
            <UiText className="text-base text-white" style={{ fontFamily: FONT.display }}>{a.deleteConfirm}</UiText>
          </Button>
          <Button variant="outline" onPress={() => setBorrar(false)} accessibilityLabel={t.common.cancel} className="h-12 rounded-2xl bg-white">
            <UiText className="text-base text-[#1f2937]" style={{ fontFamily: FONT.bodyBlack }}>{t.common.cancel}</UiText>
          </Button>
        </DialogContent>
      </Dialog>
    </View>
  );
};

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 28 },
  card: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16 },
  aliasRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  aliasCol: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  label: { fontFamily: FONT.bodyBlack, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: V.color.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 52,
    fontFamily: FONT.display, fontSize: 22, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  inputErr: { borderColor: '#b91c1c' },
  hint: { fontFamily: FONT.bodyBold, fontSize: 13.5, color: V.color.textSecondary, marginTop: 10 },
  err: { fontFamily: FONT.bodyBlack, fontSize: 14, color: '#b91c1c', marginTop: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorRow: { marginTop: 14, gap: 10 },
  iconBtn: {
    width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f5f1e8', borderWidth: 2, borderColor: 'transparent',
  },
  colorBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(0,0,0,0.12)' },
  colorOn: { borderColor: AVATAR_INK, borderWidth: 3 },
  apoyos: { gap: 10 },
  apoyo: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 14, borderRadius: 18,
    backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: '#e3dccf',
  },
  apoyoOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  apoyoTxt: { flexShrink: 1, flexGrow: 1, minWidth: 0 },
  apoyoLabel: { fontFamily: FONT.display, fontSize: 17, lineHeight: 21, color: V.color.textPrimary },
  apoyoLabelOn: { color: '#005f5b' },
  apoyoDesc: { fontFamily: FONT.body, fontSize: 14, lineHeight: 19, color: V.color.textSecondary, marginTop: 2 },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#9aa8a6', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  checkOn: { backgroundColor: '#00756f', borderColor: '#00756f' },
  notice: { marginTop: 18 },
  delete: { marginTop: 22 },
  footer: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14, backgroundColor: V.color.pageBg, borderTopWidth: 1, borderTopColor: '#ece5d8' },
});

export default AulaAlumnoScreen;
