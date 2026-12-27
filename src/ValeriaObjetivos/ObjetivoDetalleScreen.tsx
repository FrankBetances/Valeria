// Valeria+ · Objetivos compartidos · Ajustar.
//
// Tres decisiones como mucho —dónde está, cuántas veces y qué ejercicios— y
// todas llegan con una respuesta puesta. Nada queda en marcha hasta que el
// adulto toca un botón de abajo.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Blocks, Check, Home, Pencil, PencilLine, Play, QrCode, School, Send, Trash2 } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { SectionLabel } from '../ui/ListRow';
import { notify } from '../ui/notify';
import { useT, useUiLang } from '../i18n';
import { getLocale } from '../valeriaLocale';
import { Avatar, Chip } from '../ValeriaAula/aulaUi';
import { getAulaMicroRetos } from '../ValeriaAula/aulaMicroRetos';
import { MAX_EJERCICIOS_CODIGO } from '../valeriaObjetivosCodec';
import {
  MAX_PASOS_OBJETIVO, actividadesDeObjetivo, asignar, nombreFamilia, objetivoPorId, opcionesDe, sesionDeObjetivos, textoObjetivo,
  type Escalon, type ObjetivoActivo, type OpcionObjetivo,
} from './index';
import { cambiarFicha, ponerObjetivo, quitarObjetivo } from './objetivosStore';
import { Boton, Caja, Gestos, IconoEjercicio, PUERTA, TINTA, duenyoDe, s, sinCodigo, useQuien, type ParamsObjetivo } from './objetivosUi';

const VECES: readonly [number, number][] = [[2, 3], [3, 4], [4, 5]];
const MAX_PALABRAS = 120;
type Ejercicio = Pick<OpcionObjetivo, 'id' | 'titulo' | 'donde' | 'momento'>;

export const ObjetivoDetalleScreen: React.FC<{ navigation: any; route: { params: ParamsObjetivo } }> = ({ navigation, route }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const params = route.params;
  const { ambito, id, objetivoId = '' } = params;
  const d = duenyoDe(params);
  const q = useQuien(params, navigation);
  const spec = objetivoPorId(objetivoId);
  // En un teléfono estrecho el para qué baja a la tarjeta: la cabecera no puede comerse la pantalla (R29).
  const estrecho = useWindowDimensions().width < 360;
  const x = textoObjetivo(objetivoId, lang);
  const guardado = q.ficha.activos.find((a) => a.objetivoId === objetivoId);
  const [borrador, setBorrador] = useState<ObjetivoActivo>(() => asignar(objetivoId));
  const [escribe, setEscribe] = useState(false);
  const a = borrador;
  useEffect(() => { if (guardado) setBorrador(guardado); }, [guardado]);

  const piezas = !!q.ficha.piezas;
  const enAula = ambito === 'aula';
  const tope = enAula ? MAX_PASOS_OBJETIVO : MAX_EJERCICIOS_CODIGO;
  const lista = useMemo<Ejercicio[]>(() => (enAula
    ? actividadesDeObjetivo(objetivoId, { lang, apoyos: q.alumno?.apoyos, sinSets: !piezas })
      .map((e) => ({ id: e.id, titulo: e.titulo, donde: e.tipo === 'steam' ? 'set' as const : 'pantalla' as const }))
    : opcionesDe(objetivoId, { lang, variedad: getLocale(), edad: q.ficha.edad, sinSets: !piezas }).filter((e) => e.donde !== 'aula')
  ), [enAula, objetivoId, lang, q.alumno?.apoyos, q.ficha.edad, piezas]);
  const marcados = useMemo(() => {
    const suyos = lista.filter((e) => a.ejercicios?.includes(e.id));
    return (suyos.length ? suyos : lista).slice(0, tope).map((e) => e.id);
  }, [lista, a.ejercicios, tope]);
  const deClase = useMemo(() => getAulaMicroRetos(lang).filter((m) => spec?.aula.includes(m.id)), [lang, spec]);

  if (!spec || !x) return null;

  /** Si ya está en marcha, cada cambio se guarda solo; si no, espera al botón. */
  const cambiar = (c: Partial<ObjetivoActivo>) => {
    void Haptics.selectionAsync();
    setBorrador((v) => ({ ...v, ...c }));
    if (guardado) void ponerObjetivo(d, objetivoId, c).then((r) => { if (r !== 'ok') notify(o.errorGuardar); return q.recargar(); });
  };
  const alternar = (e: string) => {
    const nuevos = marcados.includes(e) ? marcados.filter((y) => y !== e) : [...marcados, e].slice(-tope);
    if (nuevos.length) cambiar({ ejercicios: nuevos });
  };
  const guardar = async (): Promise<boolean> => {
    if (guardado) return true;
    const { escalon, logros, intentos, ejercicios, conSusPalabras } = a;
    const r = await ponerObjetivo(d, objetivoId, { escalon, logros, intentos, ejercicios, conSusPalabras });
    if (r !== 'ok') { notify(r === 'lleno' ? o.lleno : o.errorGuardar); return false; }
    await q.recargar();
    return true;
  };

  const preparar = async () => {
    if (!id || !(await guardar())) return;
    const sesion = sesionDeObjetivos([objetivoId], {
      id: `obj_${objetivoId}_${id}`, alumnos: [id], lang, apoyos: q.alumno?.apoyos, ejercicios: marcados,
    });
    if (!sesion) { notify(o.sinSesion); return; }
    navigation.navigate('AulaSesion', { sesion });
  };
  const llevar = async () => { if (await guardar()) navigation.navigate('ObjetivoCompartir', params); };
  const soloGuardar = async () => {
    if (!(await guardar())) return;
    notify(o.guardado);
    navigation.goBack();
  };
  const quitar = async () => {
    if (await quitarObjetivo(d, objetivoId)) { notify(o.quitado); navigation.goBack(); } else notify(o.errorGuardar);
  };
  const apuntar = () => navigation.navigate('ObjetivoApuntar', params);
  const empezarCasa = async () => { if (await guardar()) navigation.popTo('ObjetivosCasa'); };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back} color={PUERTA[spec.familia].color}
        kicker={nombreFamilia(spec.familia, lang)} title={x.titulo} subtitle={estrecho ? undefined : x.paraQue}
        trailing={q.alumno ? <Avatar avatar={q.alumno.avatar} size={60} /> : undefined}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {q.listo && (
          <>
            <Caja index={0}>
              {estrecho && <Text style={s.texto}>{x.paraQue}</Text>}
              <Text style={s.rotulo}>{o.seNota}</Text>
              <Text style={s.fuerte}>{a.conSusPalabras || x.seNota}</Text>
              {escribe ? (
                <>
                  <TextInput
                    defaultValue={a.conSusPalabras} placeholder={o.conSusPalabrasPh} placeholderTextColor="#6b7280" maxLength={MAX_PALABRAS}
                    style={e.campo} accessibilityLabel={o.conSusPalabras} autoFocus returnKeyType="done"
                    onEndEditing={(ev) => { cambiar({ conSusPalabras: ev.nativeEvent.text.trim() || undefined }); setEscribe(false); }}
                  />
                  <Text style={s.nota}>{o.conSusPalabrasNota}</Text>
                </>
              ) : (
                <Pressable onPress={() => setEscribe(true)} accessibilityRole="button" style={e.lapiz}>
                  <Pencil size={17} color="#005f5b" strokeWidth={2.4} />
                  <Text style={e.lapizTxt}>{o.conSusPalabras}</Text>
                </Pressable>
              )}
            </Caja>

            <SectionLabel>{o.dondeEsta}</SectionLabel>
            <Caja index={1}>
              <View style={e.chips}>
                {([1, 2, 3] as Escalon[]).map((n) => (
                  <Chip key={n} role="radio" label={o.escalones[n - 1]} on={a.escalon === n} onPress={() => cambiar({ escalon: n })} />
                ))}
              </View>
              <Text style={s.texto}>{x.escalones[a.escalon - 1]}</Text>
              <Text style={[s.rotulo, e.raya]}>{o.lePedimos}</Text>
              <View style={e.chips}>
                {VECES.map(([l, n]) => (
                  <Chip key={n} role="radio" label={o.deTantas(l, n)} accessibilityLabel={o.veces(l, n)} on={a.logros === l && a.intentos === n} onPress={() => cambiar({ logros: l, intentos: n })} />
                ))}
              </View>
              <Text style={s.texto}>{o.veces(a.logros, a.intentos)}</Text>
            </Caja>

            <SectionLabel>{enAula ? o.ejerciciosTitle : o.ejerciciosCasaTitle}</SectionLabel>
            <Caja index={2}>
              <Text style={s.nota}>{lista.length ? (enAula ? o.ejerciciosSub : ambito === 'casa' ? o.ejerciciosNuestrosSub : o.ejerciciosCasaSub) : o.sinSesion}</Text>
              {lista.map((it) => {
                const on = marcados.includes(it.id);
                return (
                  <Pressable key={it.id} onPress={() => alternar(it.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                    accessibilityLabel={`${sinCodigo(it.titulo)}. ${o.donde[it.donde]}`} style={[e.ejercicio, on && e.ejercicioOn]}>
                    <IconoEjercicio id={it.id} momento={it.momento} />
                    <View style={s.col}>
                      <Text style={e.ejTitulo}>{sinCodigo(it.titulo)}</Text>
                      <Text style={s.nota}>{o.donde[it.donde]}</Text>
                    </View>
                    <View style={[e.casilla, on && e.casillaOn]}>{on && <Check size={18} color="#ffffff" strokeWidth={3.2} />}</View>
                  </Pressable>
                );
              })}
              <Chip label={o.piezas} on={piezas} leading={<Blocks size={18} color="#005f5b" strokeWidth={2.4} />}
                onPress={() => { void cambiarFicha(d, (f) => ({ ...f, piezas: !piezas })).then(() => q.recargar()); }} />
            </Caja>

            <SectionLabel>{o.comoLoHago}</SectionLabel>
            <Gestos objetivoId={objetivoId} index={3} />
            {ambito !== 'casa' && (
              <Caja index={4} color="#e6f9f8">
                <View style={e.lugar}><School size={20} color="#005f5b" strokeWidth={2.3} /><Text style={s.rotulo}>{o.enClase}</Text></View>
                <Text style={s.texto}>{x.enClase}</Text>
                {enAula && deClase.map((m) => (
                  <View key={m.id} style={e.idea}>
                    <Text style={s.fuerte}>{m.titulo}</Text>
                    <Text style={s.texto}>{m.queHacer}</Text>
                  </View>
                ))}
              </Caja>
            )}
            <Caja index={5} color="#fff3c4">
              <View style={e.lugar}><Home size={20} color="#6b4e00" strokeWidth={2.3} /><Text style={[s.rotulo, e.casa]}>{o.enCasa}</Text></View>
              <Text style={s.texto}>{x.enCasa}</Text>
            </Caja>
            {!!guardado && <Boton tono="rojo" label={o.quitar} Icono={Trash2} onPress={() => void quitar()} />}
          </>
        )}
      </ScrollView>
      {q.listo && (
        <View style={s.pie}>
          {ambito === 'aula' && <Boton label={o.prepararSesion} Icono={Play} onPress={() => void preparar()} />}
          {ambito === 'centro' && <Boton label={o.darCodigo} Icono={Send} onPress={() => void llevar()} />}
          {ambito === 'casa' && (guardado
            ? <Boton label={o.jugadoHoy} Icono={PencilLine} onPress={apuntar} />
            : <Boton label={o.empezarCasa} Icono={Play} onPress={() => void empezarCasa()} />)}
          {ambito !== 'casa' && (
            <View style={s.fila}>
              {enAula && <Boton medio tono="claro" label={o.llevarCasa} Icono={QrCode} onPress={() => void llevar()} />}
              {guardado
                ? <Boton medio tono="claro" label={o.apuntarBtn} Icono={PencilLine} onPress={apuntar} />
                : <Boton medio tono="claro" label={t.common.save} Icono={Check} onPress={() => void soloGuardar()} />}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const e = StyleSheet.create({
  campo: {
    minHeight: 52, borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10,
    fontFamily: FONT.bodyBold, fontSize: 16, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  lapiz: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' },
  lapizTxt: { flexShrink: 1, fontFamily: FONT.bodyBlack, fontSize: 15, color: '#005f5b' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  raya: { borderTopWidth: 1, borderTopColor: '#ece5d8', paddingTop: 12 },
  ejercicio: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 16, borderWidth: 1.5,
    borderColor: '#e3dccf', backgroundColor: '#ffffff', paddingHorizontal: 12, paddingVertical: 10,
  },
  ejercicioOn: { borderColor: '#00756f', backgroundColor: '#e6f9f8' },
  ejTitulo: { fontFamily: FONT.bodyBlack, fontSize: 16, lineHeight: 21, color: TINTA },
  casilla: { width: 30, height: 30, borderRadius: 10, borderWidth: 2, borderColor: '#9aa8a6', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  casillaOn: { backgroundColor: '#00756f', borderColor: '#00756f' },
  lugar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  casa: { color: '#6b4e00' },
  idea: { borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.12)', paddingTop: 10 },
});

export default ObjetivoDetalleScreen;
