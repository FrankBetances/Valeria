// Valeria+ · Objetivos compartidos · Fila de la familia en el inicio y en Práctica en casa.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Target } from 'lucide-react-native';
import { ListRow } from '../ui/ListRow';
import { useT, useUiLang } from '../i18n';
import { textoObjetivo } from './index';
import { TINTA, puertaDe, useQuien } from './objetivosUi';

export const ObjetivoCasaCard: React.FC<{ navigation: any }> = ({ navigation }) => {
  const o = useT().objetivos;
  const lang = useUiLang();
  const q = useQuien({ ambito: 'casa' }, navigation);
  if (!q.listo) return null;
  const [a] = q.ficha.activos;
  const titulos = q.ficha.activos.map((x) => textoObjetivo(x.objetivoId, lang)?.titulo).filter(Boolean).join(' · ');
  const P = a ? puertaDe(a.objetivoId) : null;
  return (
    <View style={s.hueco}>
      <ListRow
        iconNode={P?.Icono ?? Target} accent={P ? TINTA : '#8a5a00'} tint={P?.color ?? '#fff3c4'}
        title={titulos || o.rutinaTitle} subtitle={a ? o.casaKicker : o.rutinaSub}
        onPress={() => navigation.navigate('ObjetivosCasa')}
      />
    </View>
  );
};

const s = StyleSheet.create({ hueco: { marginTop: 12 } });
