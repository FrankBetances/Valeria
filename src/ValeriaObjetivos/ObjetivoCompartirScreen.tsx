// Valeria+ · Objetivos compartidos · Llevar a casa: código, papel o mensaje. Sin nombres.
import React, { useMemo, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Print from 'expo-print';
import { Printer, Share2 } from 'lucide-react-native';
import { ScreenHeader } from '../ui/ScreenHeader';
import { SectionLabel } from '../ui/ListRow';
import { useT, useUiLang } from '../i18n';
import { CATALOGUES } from '../i18n/catalog';
import type { UiLang } from '../valeriaUiLang';
import { getLocale } from '../valeriaLocale';
import { ValeriaQRCode } from '../ValeriaQRCode';
import { NOTE_URL_PREFIX } from '../valeriaFollowUp';
import { Avatar, Chip, DataNotice } from '../ValeriaAula/aulaUi';
import { MAX_EJERCICIOS_CODIGO, codificarPlan, ejerciciosValidos } from '../valeriaObjetivosCodec';
import { objetivoPorId, opcionesDe, textoObjetivo } from './index';
import { hojaObjetivoHtml } from './objetivosHoja';
import { Boton, Caja, duenyoDe, s, useQuien, type ParamsObjetivo } from './objetivosUi';

const IDIOMAS: readonly UiLang[] = ['es', 'gl', 'ca', 'en'];

export const ObjetivoCompartirScreen: React.FC<{ navigation: any; route: { params: ParamsObjetivo } }> = ({ navigation, route }) => {
  const t = useT();
  const o = t.objetivos;
  const propio = useUiLang();
  const params = route.params;
  const q = useQuien(params, navigation);
  const [elegido, setElegido] = useState<UiLang | null>(null);
  const objetivoId = params.objetivoId ?? '';
  const a = q.ficha.activos.find((x) => x.objetivoId === objetivoId);
  const lingua = q.alumno?.lingua ?? '';
  const idioma: UiLang = elegido ?? (lingua === 'gl' || lingua === 'ca' ? lingua : lingua.startsWith('en') ? 'en' : lingua.startsWith('es') ? 'es' : propio);
  const x = textoObjetivo(objetivoId, idioma);

  const url = useMemo(() => {
    const spec = objetivoPorId(objetivoId);
    if (!a || !spec) return '';
    // Lo que marcó el adulto. Si marcó actividades del aula, en casa van las de casa y una de la app.
    let ejercicios = ejerciciosValidos(spec, a.ejercicios ?? []).filter((id) => !spec.aula.includes(id));
    if (params.ambito === 'aula' && !ejercicios.some((id) => spec.casa.includes(id))) {
      const deCasa = opcionesDe(objetivoId, { variedad: getLocale(), sinSets: !q.ficha.piezas }).filter((e) => e.donde === 'casa').map((e) => e.id);
      ejercicios = [...ejercicios.slice(0, 2), ...deCasa].slice(0, MAX_EJERCICIOS_CODIGO);
    }
    const codigo = codificarPlan({
      de: params.ambito === 'centro' ? 'centro' : 'aula', saludo: !!a.casa,
      items: [{ objetivoId, escalon: a.escalon, logros: a.logros, intentos: a.intentos, ejercicios }],
    });
    return codigo ? `${NOTE_URL_PREFIX}${encodeURIComponent(codigo)}` : '';
  }, [a, objetivoId, params.ambito, q.ficha.piezas]);

  const imprimir = async () => {
    if (!a) return;
    try { await Print.printAsync({ html: hojaObjetivoHtml(a, url, idioma) }); } catch (err) { /* cancelado por el adulto */ }
  };
  const mensaje = async () => {
    if (!x) return;
    const c = CATALOGUES[idioma].objetivos;
    try { await Share.share({ title: x.titulo, message: c.mensaje(x.titulo, x.enCasa, x.muestro, x.espero, x.amplio, url) }); } catch (err) { /* cancelado */ }
  };

  return (
    <View style={s.flex}>
      <ScreenHeader
        onBack={() => navigation.goBack()} backLabel={t.common.back} kicker={q.alias || o.kicker} title={o.codigoTitle} subtitle={textoObjetivo(objetivoId, propio)?.titulo}
        trailing={q.alumno ? <Avatar avatar={q.alumno.avatar} size={60} /> : undefined}
      />
      <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {!!url && x && (
          <>
            <Caja>
              <ValeriaQRCode value={url} size={220} />
              <Text style={[s.texto, e.centro]}>{o.codigoSub}</Text>
            </Caja>
            <SectionLabel>{o.codigoIdioma}</SectionLabel>
            <View style={e.chips}>
              {IDIOMAS.map((l) => (
                <Chip key={l} role="radio" on={idioma === l} onPress={() => setElegido(l)}
                  label={{ es: t.settings.uiLangEs, gl: t.settings.uiLangGl, ca: t.settings.uiLangCa, en: t.settings.uiLangEn }[l]} />
              ))}
            </View>
            <Caja index={1} color="#fff3c4">
              <Text style={s.titulo}>{x.titulo}</Text>
              <Text style={s.texto}>{x.enCasa}</Text>
            </Caja>
            <View style={e.botones}>
              <Boton label={o.codigoPapel} Icono={Printer} onPress={() => void imprimir()} />
              <Boton tono="claro" label={o.codigoMensaje} Icono={Share2} onPress={() => void mensaje()} />
            </View>
            <DataNotice text={o.codigoSinNombres} />
          </>
        )}
      </ScrollView>
    </View>
  );
};

const e = StyleSheet.create({
  centro: { textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  botones: { gap: 10, marginBottom: 16 },
});

export default ObjetivoCompartirScreen;
