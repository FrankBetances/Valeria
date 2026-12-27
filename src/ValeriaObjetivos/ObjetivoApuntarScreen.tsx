// Valeria+ · Objetivos compartidos · Apuntar.
// Una pregunta, tres botones grandes y deshacer. La propuesta espera a que decida el adulto.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PressableScale } from 'pressto';
import * as Haptics from 'expo-haptics';
import { ArrowRight, Check, Clock, HandHelping, Plus, Undo2 } from 'lucide-react-native';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { enterAt } from '../ui/motion';
import { notify } from '../ui/notify';
import { useT, useUiLang } from '../i18n';
import { CatPixel } from '../ValeriaCatPixel';
import { readAlumnos } from '../ValeriaAula/aulaStore';
import type { Alumno, Registro, Resultado } from '../ValeriaAula/aulaTypes';
import { Avatar, Chip } from '../ValeriaAula/aulaUi';
import { textoObjetivo, ultimosDe } from './index';
import { apuntar, desapuntar, leerObjetivosAula, pidDe } from './objetivosStore';
import { Boton, Caja, PropuestaCaja, TINTA, duenyoDe, s, useQuien, type ParamsObjetivo } from './objetivosUi';

const OPCIONES: readonly { r: Resultado; color: string; Icono: typeof Check; clave: 'siSolo' | 'siAyuda' | 'todavia' }[] = [
  { r: 'logrado', color: '#a8e6a1', Icono: Check, clave: 'siSolo' },
  { r: 'con_ayuda', color: '#ffd23f', Icono: HandHelping, clave: 'siAyuda' },
  { r: 'no_logrado', color: '#e8eded', Icono: Clock, clave: 'todavia' },
];

/** El siguiente alumno de la lista que tiene un objetivo en marcha. */
async function siguienteDe(id: string): Promise<{ alumno: Alumno; objetivoId: string } | null> {
  const [al, fi] = await Promise.all([readAlumnos(), leerObjetivosAula()]);
  const i = al.findIndex((x) => x.pid === id);
  for (const alumno of [...al.slice(i + 1), ...al.slice(0, Math.max(0, i))]) {
    const a = fi[alumno.pid]?.activos[0];
    if (a) return { alumno, objetivoId: a.objetivoId };
  }
  return null;
}

export const ObjetivoApuntarScreen: React.FC<{ navigation: any; route: { params: ParamsObjetivo } }> = ({ navigation, route }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const params = route.params;
  const d = duenyoDe(params);
  const q = useQuien(params, navigation);
  const [hecho, setHecho] = useState<Registro | null>(null);
  const [siguiente, setSiguiente] = useState<{ alumno: Alumno; objetivoId: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const activo = q.ficha.activos.find((a) => a.objetivoId === params.objetivoId) ?? q.ficha.activos[0];
  const x = activo && textoObjetivo(activo.objetivoId, lang);

  const tocar = async (r: Resultado) => {
    if (!activo || guardando) return;
    setGuardando(true);
    const reg = await apuntar(d, activo.objetivoId, r);
    setGuardando(false);
    if (!reg) { notify(o.errorGuardar); return; }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setHecho(reg);
    if (d.ambito === 'aula') setSiguiente(await siguienteDe(d.id));
    await q.recargar();
  };
  const deshacer = async () => {
    if (hecho && await desapuntar(d, hecho)) { setHecho(null); notify(o.deshecho); await q.recargar(); }
  };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={q.alias || o.casaKicker}
        title={x?.titulo ?? o.apuntarTitle}
        trailing={q.alumno ? <Avatar avatar={q.alumno.avatar} size={60} /> : undefined}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {q.listo && !activo && <Caja><Text style={s.fuerte}>{o.sinObjetivo}</Text></Caja>}
        {q.listo && activo && x && (
          <>
            {q.ficha.activos.length > 1 && !hecho && (
              <View style={e.chips}>
                {q.ficha.activos.map((a) => (
                  <Chip key={a.objetivoId} role="radio" label={textoObjetivo(a.objetivoId, lang)?.titulo ?? ''} on={a === activo}
                    onPress={() => navigation.setParams({ objetivoId: a.objetivoId })} />
                ))}
              </View>
            )}
            {!hecho ? (
              <>
                <Text style={e.pregunta} role="heading">{o.apuntarTitle}</Text>
                <Text style={[s.texto, e.sub]}>{activo.conSusPalabras || x.escalones[activo.escalon - 1]}</Text>
                {OPCIONES.map(({ r, color, Icono, clave }, i) => (
                  <Animated.View key={r} entering={enterAt(i)}>
                    <PressableScale onPress={() => void tocar(r)} style={[e.grande, { backgroundColor: color }]}
                      accessibilityRole="button" accessibilityLabel={o[clave]}>
                      <Icono size={38} color={TINTA} strokeWidth={2.4} />
                      <Text style={e.grandeTxt}>{o[clave]}</Text>
                    </PressableScale>
                  </Animated.View>
                ))}
              </>
            ) : (
              <>
                <Caja>
                  <View style={s.lua}>
                    <CatPixel size={76} pose="head" />
                    <View style={s.col}>
                      <Text style={s.titulo}>{hecho.resultado === 'no_logrado' ? o.apuntadoNo : o.apuntadoOk}</Text>
                      <Text style={s.nota}>{o.cuenta(ultimosDe(activo, q.registros, pidDe(d)).length, activo.intentos)}</Text>
                    </View>
                  </View>
                  <Boton tono="suave" label={o.deshacer} Icono={Undo2} onPress={() => void deshacer()} />
                </Caja>
                <PropuestaCaja siempre d={d} activo={activo} registros={q.registros} onCambio={() => navigation.goBack()} />
                {siguiente && (
                  <Boton label={o.siguiente(siguiente.alumno.alias)} Icono={ArrowRight}
                    onPress={() => navigation.replace('ObjetivoApuntar', { ambito: 'aula', id: siguiente.alumno.pid, objetivoId: siguiente.objetivoId })} />
                )}
                <View style={e.hueco} />
                <Boton tono="claro" label={o.otraVez} Icono={Plus} onPress={() => setHecho(null)} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const e = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  pregunta: { fontFamily: FONT.display, fontSize: 26, lineHeight: 31, color: TINTA },
  sub: { marginTop: 6, marginBottom: 18 },
  grande: {
    minHeight: 104, borderRadius: 26, paddingHorizontal: 24, paddingVertical: 16, marginBottom: 14, flexDirection: 'row',
    alignItems: 'center', gap: 18, borderBottomWidth: 6, borderBottomColor: 'rgba(0,0,0,0.18)',
  },
  grandeTxt: { flexShrink: 1, fontFamily: FONT.display, fontSize: 25, lineHeight: 30, color: TINTA },
  hueco: { height: 10 },
});

export default ObjetivoApuntarScreen;
