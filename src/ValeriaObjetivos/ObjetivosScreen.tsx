// Valeria+ · Objetivos compartidos · Elegir.
//
// Tres vistas de la misma pantalla: en el aula y sin alumno, con quién; con
// alguien elegido, lo que ya está en marcha y las ocho puertas; y con una
// puerta abierta, sus objetivos. Vale para el aula, la cartera y la casa.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PressableScale } from 'pressto';
import * as Haptics from 'expo-haptics';
import { Check, PencilLine, SlidersHorizontal, UserPlus } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { ListRow, SectionLabel } from '../ui/ListRow';
import { useT, useUiLang } from '../i18n';
import { readAlumnos } from '../ValeriaAula/aulaStore';
import type { Alumno } from '../ValeriaAula/aulaTypes';
import { Avatar, Chip, DataNotice } from '../ValeriaAula/aulaUi';
import {
  EDADES_OBJETIVO, FAMILIAS_OBJETIVO, nombreFamilia, objetivosPara, textoObjetivo, ultimosDe,
} from './index';
import { cambiarFicha, leerObjetivosAula, pidDe, type FichaObjetivos } from './objetivosStore';
import { Boton, Caja, LeerCodigo, PUERTA, PropuestaCaja, TINTA, duenyoDe, puertaDe, s, useQuien, type ParamsObjetivo } from './objetivosUi';

const CUANTOS_SUGERIDOS = 4;

const ConQuien: React.FC<{ navigation: any }> = ({ navigation }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const [alumnos, setAlumnos] = useState<Alumno[] | null>(null);
  const [fichas, setFichas] = useState<Record<string, FichaObjetivos>>({});
  useEffect(() => {
    const cargar = async () => {
      const [al, fi] = await Promise.all([readAlumnos(), leerObjetivosAula()]);
      setFichas(fi); setAlumnos(al);
    };
    void cargar();
    return navigation.addListener('focus', () => { void cargar(); });
  }, [navigation]);
  return (
    <View style={s.flex}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={t.aula.kicker} title={o.quienTitle} subtitle={o.quienSub} />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {alumnos?.length === 0 && (
          <Caja>
            <Text style={s.fuerte}>{o.sinAlumnos}</Text>
            <Boton label={t.aula.firstBtn} Icono={UserPlus} onPress={() => navigation.navigate('AulaAlumno')} />
          </Caja>
        )}
        {alumnos?.map((al, i) => {
          const suyos = (fichas[al.pid]?.activos ?? []).map((a) => textoObjetivo(a.objetivoId, lang)?.titulo).filter(Boolean);
          return (
            <PressableScale
              key={al.pid} style={e.alumno}
              onPress={() => { void Haptics.selectionAsync(); navigation.navigate('Objetivos', { ambito: 'aula', id: al.pid }); }}
              accessibilityRole="button" accessibilityLabel={`${al.alias}. ${suyos.join('. ') || o.sinObjetivo}`}
            >
              <Avatar avatar={al.avatar} size={56} />
              <View style={s.col}>
                <Text style={s.titulo} numberOfLines={1}>{al.alias}</Text>
                {suyos.length === 0 && <Text style={s.nota}>{o.sinObjetivo}</Text>}
                {suyos.map((x) => <Text key={x} style={e.suyo}>{x}</Text>)}
              </View>
              <Text style={e.flecha}>›</Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
};

const Elegir: React.FC<{ navigation: any; params: ParamsObjetivo }> = ({ navigation, params }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const q = useQuien(params, navigation);
  const d = duenyoDe(params);
  const { ficha } = q;
  const esActivo = (id: string) => ficha.activos.some((a) => a.objetivoId === id);
  const abrir = (objetivoId: string) => navigation.navigate('ObjetivoDetalle', { ambito: params.ambito, id: params.id, objetivoId });
  const estado = (id: string) => (esActivo(id) ? o.enMarcha : ficha.logrados.includes(id) ? o.conseguido : null);

  const fila = (id: string, i: number) => {
    const x = textoObjetivo(id, lang);
    const P = puertaDe(id);
    const marca = estado(id);
    if (!x) return null;
    return (
      <ListRow
        key={id} index={i} iconNode={P.Icono} accent={TINTA} tint={P.color} title={x.titulo} subtitle={x.paraQue} onPress={() => abrir(id)}
        accessibilityLabel={`${x.titulo}. ${x.paraQue}${marca ? ` ${marca}.` : ''}`}
      >
        {marca ? <View style={e.marca}><Check size={15} color="#005f5b" strokeWidth={3} /><Text style={e.marcaTxt}>{marca}</Text></View> : null}
      </ListRow>
    );
  };

  if (params.familia) {
    const P = PUERTA[params.familia];
    const todos = objetivosPara({ familia: params.familia });
    const cerca = new Set(objetivosPara({ familia: params.familia, edad: ficha.edad }).map((x) => x.id));
    const orden = [...todos.filter((x) => cerca.has(x.id)), ...todos.filter((x) => !cerca.has(x.id))];
    return (
      <View style={s.flex}>
        <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back} color={P.color} kicker={q.alias || o.kicker} title={nombreFamilia(params.familia, lang)} subtitle={o.elegirSub} />
        <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {q.listo && orden.map((x, i) => fila(x.id, i))}
        </ScrollView>
      </View>
    );
  }

  // Sugerencias: las más cercanas a su edad y cada una de una puerta distinta.
  const libres = objetivosPara({ edad: ficha.edad ?? '0-2' }).filter((x) => !estado(x.id));
  const sugeridos = libres.filter((x, i) => libres.findIndex((y) => y.familia === x.familia) === i).slice(0, CUANTOS_SUGERIDOS);

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={q.alias || o.kicker} title={o.elegirTitle} subtitle={o.elegirSub}
        trailing={q.alumno ? <Avatar avatar={q.alumno.avatar} size={60} /> : undefined}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {q.listo && (
          <>
            {ficha.activos.length > 0 && <SectionLabel>{o.ahora}</SectionLabel>}
            {ficha.activos.map((a, i) => {
              const x = textoObjetivo(a.objetivoId, lang);
              const P = puertaDe(a.objetivoId);
              const n = ultimosDe(a, q.registros, pidDe(d)).length;
              return (
                <React.Fragment key={a.objetivoId}>
                  <Caja index={i}>
                    <View style={s.llega}>
                      <View style={[s.punto, { backgroundColor: P.color }]}><P.Icono size={26} color={TINTA} strokeWidth={2.2} /></View>
                      <View style={s.col}>
                        <Text style={s.titulo}>{x?.titulo}</Text>
                        <Text style={s.nota}>{`${o.escalon(a.escalon)}. ${o.cuenta(n, a.intentos)}`}</Text>
                      </View>
                    </View>
                    <Text style={s.texto}>{a.conSusPalabras || x?.escalones[a.escalon - 1]}</Text>
                    {a.casa && <Text style={s.nota}>{o.casaDice(a.casa.dias, a.casa.solo, a.casa.ayuda, a.casa.todavia)}</Text>}
                    {(a.casa?.noEncaja || a.noEncaja) && <Text style={e.aviso}>{params.ambito === 'casa' ? o.noEncajaOn : o.casaNoEncaja}</Text>}
                    <View style={s.fila}>
                      <Boton medio label={o.apuntarBtn} Icono={PencilLine} onPress={() => navigation.navigate('ObjetivoApuntar', { ambito: params.ambito, id: params.id, objetivoId: a.objetivoId })} />
                      <Boton medio tono="claro" label={o.verBtn} Icono={SlidersHorizontal} onPress={() => abrir(a.objetivoId)} />
                    </View>
                  </Caja>
                  <PropuestaCaja d={d} activo={a} registros={q.registros} onCambio={() => void q.recargar()} />
                </React.Fragment>
              );
            })}

            <SectionLabel>{o.puertas}</SectionLabel>
            <View style={e.puertas}>
              {FAMILIAS_OBJETIVO.map((f) => {
                const P = PUERTA[f];
                return (
                  <PressableScale
                    key={f} style={[e.puerta, { backgroundColor: P.color }]}
                    onPress={() => { void Haptics.selectionAsync(); navigation.push('Objetivos', { ...params, familia: f }); }}
                    accessibilityRole="button" accessibilityLabel={nombreFamilia(f, lang)}
                  >
                    <P.Icono size={26} color={TINTA} strokeWidth={2.2} />
                    <Text style={e.puertaTxt} numberOfLines={2}>{nombreFamilia(f, lang)}</Text>
                  </PressableScale>
                );
              })}
            </View>

            <SectionLabel>{ficha.edad ? o.sugeridos : o.sugeridosTodos}</SectionLabel>
            {sugeridos.map((x, i) => fila(x.id, i))}

            <SectionLabel>{o.edadTitle}</SectionLabel>
            <View style={e.chips}>
              {EDADES_OBJETIVO.map((x) => (
                <Chip key={x} role="radio" label={o.edades[x as keyof typeof o.edades]} on={ficha.edad === x}
                  onPress={() => { void cambiarFicha(d, (f) => ({ ...f, edad: x })).then(() => q.recargar()); }} />
              ))}
            </View>

            <View style={e.hueco} />
            {params.ambito !== 'casa' && <LeerCodigo d={d} onCambio={() => void q.recargar()} />}
            <DataNotice text={o.aviso} />
          </>
        )}
      </ScrollView>
    </View>
  );
};

export const ObjetivosScreen: React.FC<{ navigation: any; route?: { params?: ParamsObjetivo } }> = ({ navigation, route }) => {
  const p = route?.params ?? { ambito: 'casa' as const };
  return p.ambito === 'aula' && !p.id ? <ConQuien navigation={navigation} /> : <Elegir navigation={navigation} params={p} />;
};

const e = StyleSheet.create({
  alumno: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1,
    borderColor: '#ece5d8', padding: 14, marginBottom: 10,
  },
  suyo: { fontFamily: FONT.bodyBold, fontSize: 15, lineHeight: 20, color: '#005f5b' },
  flecha: { fontFamily: FONT.display, fontSize: 28, color: V.color.primaryDark },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8, borderRadius: 999, backgroundColor: '#e6f9f8', paddingHorizontal: 12, paddingVertical: 5 },
  marcaTxt: { fontFamily: FONT.bodyBlack, fontSize: 13, color: '#005f5b' },
  aviso: { fontFamily: FONT.bodyBlack, fontSize: 15, lineHeight: 20, color: '#8a4b00' },
  puertas: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  puerta: {
    width: '48.5%', minHeight: 88, borderRadius: 22, padding: 14, gap: 6, justifyContent: 'center',
    borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.16)',
  },
  puertaTxt: { fontFamily: FONT.display, fontSize: 17, lineHeight: 21, color: TINTA },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hueco: { height: 20 },
});

export default ObjetivosScreen;
