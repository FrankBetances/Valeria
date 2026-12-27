// Valeria+ · Objetivos compartidos · Esta semana en casa.
// La misma meta que en clase, con una cosa que hacer y el ejemplo ya escrito.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Home, MessageCircleHeart, PencilLine, Repeat, Share2, SlidersHorizontal, Smile, UserPlus } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ScreenHeader } from '../ui/ScreenHeader';
import { ListRow, SectionLabel } from '../ui/ListRow';
import { useT, useUiLang } from '../i18n';
import { getLocale } from '../valeriaLocale';
import { CatPixel } from '../ValeriaCatPixel';
import { ValeriaQRCode } from '../ValeriaQRCode';
import { NOTE_URL_PREFIX } from '../valeriaFollowUp';
import { getMicroRetos } from '../valeriaHomeMicroChallenges';
import { Chip } from '../ValeriaAula/aulaUi';
import { codificarVuelta } from '../valeriaObjetivosCodec';
import { PREFIJO_REGISTRO, opcionesDe, textoObjetivo } from './index';
import { ponerObjetivo, vueltaDe } from './objetivosStore';
import { Boton, Caja, Gestos, IconoEjercicio, LeerCodigo, PropuestaCaja, TINTA, duenyoDe, puertaDe, s, sinCodigo, useQuien } from './objetivosUi';

const CASA = { ambito: 'casa' as const };
const lunes = (): number => {
  const h = new Date(); h.setHours(0, 0, 0, 0); h.setDate(h.getDate() - ((h.getDay() + 6) % 7));
  return h.getTime();
};

export const ObjetivosCasaScreen: React.FC<{ navigation: any; route?: { params?: { incomingCode?: string } } }> = ({ navigation, route }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const q = useQuien(CASA, navigation);
  const d = duenyoDe(CASA);
  const [cual, setCual] = useState(0);
  const [cuenta, setCuenta] = useState(false);
  const [idea, setIdea] = useState<string | null>(null);
  const { activos } = q.ficha;
  const a = activos[Math.min(cual, Math.max(0, activos.length - 1))];
  const x = a && textoObjetivo(a.objetivoId, lang);

  const micro = useMemo(() => new Map(getMicroRetos(lang).map((m) => [m.id, m])), [lang]);
  const jugar = useMemo(() => {
    if (!a) return [];
    const todas = opcionesDe(a.objetivoId, { lang, variedad: getLocale(), edad: q.ficha.edad, sinSets: !q.ficha.piezas && !a.ejercicios?.length }).filter((e) => e.donde !== 'aula');
    const suyas = todas.filter((e) => a.ejercicios?.includes(e.id));
    return suyas.length ? suyas : [...todas.filter((e) => e.donde === 'casa'), ...todas.filter((e) => e.donde === 'pantalla').slice(0, 2)];
  }, [a, lang, q.ficha.edad, q.ficha.piezas]);
  const dias = a ? new Set(q.registros
    .filter((r) => r.actividadId === PREFIJO_REGISTRO + a.objetivoId && Date.parse(r.fecha) >= lunes())
    .map((r) => new Date(r.fecha).toDateString())).size : 0;

  const url = useMemo(() => {
    const c = cuenta ? codificarVuelta({ items: vueltaDe(q.ficha) }) : null;
    return c ? `${NOTE_URL_PREFIX}${encodeURIComponent(c)}` : '';
  }, [cuenta, q.ficha]);
  const noEncaja = async () => {
    if (!a) return;
    await ponerObjetivo(d, a.objetivoId, { noEncaja: !a.noEncaja });
    await q.recargar();
  };
  const elegir = () => navigation.navigate('Objetivos', CASA);
  const leer = <LeerCodigo key="leer" d={d} codigo={route?.params?.incomingCode} abierto={!a} onCambio={() => void q.recargar()} onHecho={() => navigation.setParams({ incomingCode: undefined })} />;

  return (
    <View style={s.flex}>
      <ScreenHeader onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={o.casaKicker} title={x?.titulo ?? o.casaTitle} subtitle={x?.paraQue ?? o.casaSub} />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {q.listo && !q.hayPerfil && (
          <Caja>
            <Text style={s.fuerte}>{o.casaSinPerfil}</Text>
            <Boton label={o.casaCrearPerfil} Icono={UserPlus} onPress={() => navigation.navigate('PatientSelect')} />
          </Caja>
        )}
        {q.listo && q.hayPerfil && !a && (
          <>
            <Caja>
              <View style={s.lua}>
                <CatPixel size={76} pose="head" />
                <View style={s.col}><Text style={s.titulo}>{o.casaVacioTitle}</Text></View>
              </View>
              <Text style={s.texto}>{o.casaVacioBody}</Text>
            </Caja>
            {leer}
            <ListRow index={1} iconNode={Smile} title={o.casaElegir} accent="#00756f" tint="#e6f9f8" onPress={elegir} />
          </>
        )}
        {q.listo && q.hayPerfil && a && x && (
          <>
            {!!route?.params?.incomingCode && leer}
            {activos.length > 1 && (
              <View style={e.chips}>
                {activos.map((y, i) => <Chip key={y.objetivoId} role="radio" on={y === a} onPress={() => { setCual(i); setIdea(null); }} label={textoObjetivo(y.objetivoId, lang)?.titulo ?? ''} />)}
              </View>
            )}
            {a.saludo && (
              <Caja color="#e6f9f8">
                <View style={s.lua}><MessageCircleHeart size={28} color="#005f5b" strokeWidth={2.2} /><View style={s.col}><Text style={s.fuerte}>{o.saludo}</Text></View></View>
              </Caja>
            )}
            <Caja color="#fff3c4">
              <View style={s.llega}>
                <View style={[s.punto, { backgroundColor: puertaDe(a.objetivoId).color }]}><Home size={25} color={TINTA} strokeWidth={2.2} /></View>
                <View style={s.col}><Text style={e.idea}>{x.enCasa}</Text></View>
              </View>
              {!!a.origen && <Text style={s.nota}>{a.origen === 'centro' ? o.deCentro : o.deAula}</Text>}
            </Caja>
            <Gestos objetivoId={a.objetivoId} index={1} />
            <PropuestaCaja d={d} activo={a} registros={q.registros} onCambio={() => void q.recargar()} />

            <SectionLabel>{o.ejerciciosJugar}</SectionLabel>
            {jugar.map((it) => {
              const m = it.donde === 'casa' ? micro.get(it.id) : undefined;
              const abierta = idea === it.id;
              return (
                <Pressable
                  key={it.id} style={e.jugar} accessibilityRole="button" accessibilityState={m ? { expanded: abierta } : undefined}
                  onPress={() => (m ? setIdea(abierta ? null : it.id) : navigation.navigate(it.destino.name, it.destino.params))}
                >
                  <View style={e.jugarFila}>
                    <View style={e.jugarIcono}><IconoEjercicio id={it.id} momento={it.momento} /></View>
                    <View style={s.col}>
                      <Text style={s.fuerte}>{sinCodigo(it.titulo)}</Text>
                      <Text style={s.nota}>{o.donde[it.donde]}</Text>
                    </View>
                    {m ? (abierta ? <ChevronUp size={22} color="#005f5b" /> : <ChevronDown size={22} color="#005f5b" />) : <Text style={e.flecha}>›</Text>}
                  </View>
                  {m && abierta && <Text style={s.texto}>{m.queDecir}</Text>}
                </Pressable>
              );
            })}

            <SectionLabel>{o.contar}</SectionLabel>
            {a.noEncaja && <Caja color="#fff3c4"><Text style={s.fuerte}>{o.noEncajaOn}</Text></Caja>}
            {cuenta && !!url ? (
              <Caja>
                <Text style={s.texto}>{o.contarSub}</Text>
                <ValeriaQRCode value={url} size={210} />
                <Boton tono="claro" label={o.codigoMensaje} Icono={Share2}
                  onPress={() => { void Share.share({ message: o.mensajeVuelta(url) }).catch(() => {}); }} />
              </Caja>
            ) : null}
            <View style={e.botones}>
              {!cuenta && <Boton tono="claro" label={o.contar} Icono={Share2} onPress={() => setCuenta(true)} />}
              <View style={s.fila}>
                <Boton medio tono="suave" label={o.noEncaja} Icono={Repeat} onPress={() => void noEncaja()} />
                <Boton medio tono="suave" label={o.verBtn} Icono={SlidersHorizontal} onPress={() => navigation.navigate('ObjetivoDetalle', { ...CASA, objetivoId: a.objetivoId })} />
              </View>
            </View>
            {!route?.params?.incomingCode && leer}
            <ListRow index={1} iconNode={Smile} title={o.casaElegir} accent="#00756f" tint="#e6f9f8" onPress={elegir} />
          </>
        )}
      </ScrollView>
      {q.listo && q.hayPerfil && a && (
        <View style={s.pie}>
          <Text style={e.dias}>{o.jugadoDias(dias)}</Text>
          <Boton label={o.jugadoHoy} Icono={PencilLine} onPress={() => navigation.navigate('ObjetivoApuntar', { ...CASA, objetivoId: a.objetivoId })} />
        </View>
      )}
    </View>
  );
};

const e = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  idea: { fontFamily: FONT.display, fontSize: 20, lineHeight: 26, color: TINTA },
  jugar: { backgroundColor: '#ffffff', borderRadius: 20, borderWidth: 1, borderColor: '#ece5d8', padding: 14, gap: 10, marginBottom: 10 },
  jugarFila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  jugarIcono: { width: 46, height: 46, borderRadius: 15, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  flecha: { fontFamily: FONT.display, fontSize: 26, color: V.color.primaryDark },
  botones: { gap: 10, marginBottom: 18 },
  dias: { fontFamily: FONT.bodyBlack, fontSize: 14, color: V.color.textSecondary, textAlign: 'center' },
});

export default ObjetivosCasaScreen;
