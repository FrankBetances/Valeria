// Valeria+ · Objetivos compartidos · Al acabar una sesión del aula, apuntar el objetivo de cada alumno.
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, Clock, HandHelping } from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { notify } from '../ui/notify';
import { useT, useUiLang } from '../i18n';
import type { Alumno, Registro, Resultado } from '../ValeriaAula/aulaTypes';
import { textoObjetivo } from './index';
import { apuntar, desapuntar } from './objetivosStore';

const BOTONES: readonly { r: Resultado; color: string; Icono: typeof Check; clave: 'siSolo' | 'siAyuda' | 'todavia' }[] = [
  { r: 'logrado', color: '#a8e6a1', Icono: Check, clave: 'siSolo' },
  { r: 'con_ayuda', color: '#ffd23f', Icono: HandHelping, clave: 'siAyuda' },
  { r: 'no_logrado', color: '#dfe6e5', Icono: Clock, clave: 'todavia' },
];

export const ApuntarObjetivos: React.FC<{ alumnos: Alumno[]; objetivos: string[] }> = ({ alumnos, objetivos }) => {
  const o = useT().objetivos;
  const lang = useUiLang();
  const [hechos, setHechos] = useState<Record<string, Registro>>({});
  const ocupado = useRef(false);
  /** Un solo registro por alumno y objetivo: tocar otro botón cambia el anterior. */
  const tocar = async (pid: string, objetivoId: string, r: Resultado) => {
    if (ocupado.current) return;
    ocupado.current = true;
    const k = `${pid}|${objetivoId}`;
    const d = { ambito: 'aula', id: pid } as const;
    const previo = hechos[k];
    if (previo) await desapuntar(d, previo);
    const nuevo = previo?.resultado === r ? null : await apuntar(d, objetivoId, r);
    if (!nuevo && previo?.resultado !== r) notify(o.errorGuardar);
    void Haptics.selectionAsync();
    setHechos((h) => { const n = { ...h }; if (nuevo) n[k] = nuevo; else delete n[k]; return n; });
    ocupado.current = false;
  };
  return (
    <View style={s.caja}>
      <Text style={s.titulo}>{o.sesionPregunta}</Text>
      {alumnos.flatMap((al) => objetivos.map((id) => {
        const titulo = textoObjetivo(id, lang)?.titulo ?? '';
        const hecho = hechos[`${al.pid}|${id}`]?.resultado;
        return (
          <View key={`${al.pid}|${id}`} style={s.bloque}>
            <Text style={s.quien}>{`${al.alias}. ${titulo}`}</Text>
            <View style={s.fila}>
              {BOTONES.map(({ r, color, Icono, clave }) => (
                <Pressable
                  key={r} onPress={() => void tocar(al.pid, id, r)} accessibilityRole="radio" accessibilityState={{ checked: hecho === r, selected: hecho === r }}
                  accessibilityLabel={`${al.alias}. ${titulo}. ${o[clave]}`}
                  style={[s.boton, { backgroundColor: hecho === r ? color : '#ffffff' }, hecho === r && s.on]}
                >
                  <Icono size={22} color="#0b1220" strokeWidth={2.4} />
                  <Text style={s.txt}>{o[clave]}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        );
      }))}
    </View>
  );
};

const s = StyleSheet.create({
  caja: { marginTop: 18, borderTopWidth: 1, borderTopColor: '#ece5d8', paddingTop: 14, gap: 12 },
  titulo: { fontFamily: FONT.display, fontSize: 20, lineHeight: 25, color: V.color.textPrimary },
  bloque: { gap: 8 },
  quien: { fontFamily: FONT.bodyBlack, fontSize: 15, lineHeight: 20, color: V.color.textPrimary },
  fila: { flexDirection: 'row', gap: 8 },
  boton: { flex: 1, minWidth: 0, minHeight: 74, borderRadius: 18, borderWidth: 1.5, borderColor: '#cfd8d6', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6 },
  on: { borderColor: '#0b1220', borderBottomWidth: 4 },
  txt: { fontFamily: FONT.bodyBlack, fontSize: 13, lineHeight: 17, color: '#0b1220', textAlign: 'center' },
});
