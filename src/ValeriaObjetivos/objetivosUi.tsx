// Valeria+ · Objetivos compartidos · Piezas comunes de las pantallas.
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  ArrowRightLeft, Bath, Blocks, BookHeart, BookOpen, Camera, Cookie, Dices, DoorOpen, Ear, Footprints, Gamepad2,
  Leaf, Lightbulb, MessageCircle, MessagesSquare, Music, ScanLine, Shapes, TreePine, Users,
} from 'lucide-react-native';
import { V } from '../valeriaTheme';
import { FONT } from '../ui/fonts';
import { ListRow } from '../ui/ListRow';
import { enterAt } from '../ui/motion';
import { notify } from '../ui/notify';
import { CatPixel } from '../ValeriaCatPixel';
import { ValeriaQrScanModal } from '../ValeriaQrScanModal';
import { useT, useUiLang } from '../i18n';
import { actividadPorId } from '../ValeriaAula/aulaCatalog';
import { readAlumnos } from '../ValeriaAula/aulaStore';
import { ActIcon } from '../ValeriaAula/aulaUi';
import type { Alumno, Registro } from '../ValeriaAula/aulaTypes';
import { getCarteraEntry } from '../valeriaCartera';
import { readActivePatient } from '../valeriaPatients';
import { OBJETIVO_PREFIX, leerCodigoObjetivo, type CodigoObjetivo } from '../valeriaObjetivosCodec';
import {
  franjaDeAnyos, franjaDeFecha, objetivoPorId, propuesta, puertaColor, textoObjetivo,
  type FamiliaObjetivo, type ObjetivoActivo, type OpcionObjetivo, type Propuesta,
} from './index';
import { ICONO_OBJETIVO } from './objetivosIconos';
import {
  leerFicha, pidDe, ponerObjetivo, quitarObjetivo, recibirPlan, recibirVuelta, registrosDe,
  type Duenyo, type FichaObjetivos,
} from './objetivosStore';

type Icono = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
export const TINTA = '#0b1220';

/** Color e icono de cada puerta: los de la muestra que aprobó Frank. */
export const PUERTA: Record<FamiliaObjetivo, { color: string; Icono: Icono }> = {
  comunicar: { color: puertaColor('comunicar'), Icono: MessageCircle },
  convivir: { color: puertaColor('convivir'), Icono: Users },
  entender: { color: puertaColor('entender'), Icono: Lightbulb },
  palabras: { color: puertaColor('palabras'), Icono: Shapes },
  frases: { color: puertaColor('frases'), Icono: MessagesSquare },
  escuchar: { color: puertaColor('escuchar'), Icono: Ear },
  leer: { color: puertaColor('leer'), Icono: BookOpen },
  calma: { color: puertaColor('calma'), Icono: Leaf },
};
/** Color de su puerta e icono propio del objetivo. */
export const puertaDe = (objetivoId: string): { color: string; Icono: Icono } => {
  const p = PUERTA[objetivoPorId(objetivoId)?.familia ?? 'comunicar'];
  return { color: p.color, Icono: ICONO_OBJETIVO[objetivoId] ?? p.Icono };
};
/** «TEA-2 · Cuando algo falla» → «Cuando algo falla»: el código no le dice nada a quien lo lee. */
export const sinCodigo = (titulo: string): string => titulo.replace(/^[A-ZÁÉÍÓÚ]+-?\d+\s*·\s*/, '');

const MOMENTO: Record<string, Icono> = {
  bano: Bath, merienda: Cookie, paseo: Footprints, cuento: BookHeart, juego: Dices,
  llegada: DoorOpen, patio: TreePine, transicion: ArrowRightLeft,
};

export const IconoEjercicio: React.FC<{ id: string; momento?: OpcionObjetivo['momento']; color?: string; size?: number }> = ({
  id, momento, color = '#005f5b', size = 22,
}) => {
  const p = { size, color, strokeWidth: 2.2 };
  if (momento) return React.createElement(MOMENTO[momento] ?? Dices, p);
  if (id.startsWith('cuento:')) return <BookOpen {...p} />;
  if (id.startsWith('cancion:')) return <Music {...p} />;
  if (id.startsWith('juego:')) return <Gamepad2 {...p} />;
  const a = actividadPorId(id);
  return a ? <ActIcon tipo={a.tipo} ref_={a.ref} icono={a.icono} color={color} size={size} /> : <Blocks {...p} />;
};

// ── Quién ───────────────────────────────────────────────────────────────────
export type ParamsObjetivo = { ambito: 'aula' | 'casa' | 'centro'; id?: string; objetivoId?: string; familia?: FamiliaObjetivo };

export const duenyoDe = (p?: ParamsObjetivo): Duenyo =>
  (p && p.ambito !== 'casa' && p.id ? { ambito: p.ambito, id: p.id } : { ambito: 'casa' });

export interface Quien {
  listo: boolean;
  ficha: FichaObjetivos;
  registros: Registro[];
  alias: string;
  alumno?: Alumno;
  /** En casa, si hay un perfil activo donde guardar. */
  hayPerfil: boolean;
  recargar: () => Promise<void>;
}

/** Ficha, registros y nombre de quien toca. La edad sale del perfil o de la cartera si el adulto no eligió otra. */
export function useQuien(params: ParamsObjetivo | undefined, navigation: any): Quien {
  const ambito = params?.ambito ?? 'casa';
  const id = params?.id;
  const [e, setE] = useState<Omit<Quien, 'recargar'>>({
    listo: false, ficha: { activos: [], registros: [], logrados: [] }, registros: [], alias: '', hayPerfil: true,
  });
  const recargar = useCallback(async () => {
    const d = duenyoDe({ ambito, id });
    const ficha = await leerFicha(d);
    const registros = await registrosDe(d, ficha);
    let alias = ''; let alumno: Alumno | undefined; let hayPerfil = true;
    if (d.ambito === 'aula') {
      alumno = (await readAlumnos()).find((x) => x.pid === d.id);
      alias = alumno?.alias ?? '';
    } else if (d.ambito === 'centro') {
      const c = await getCarteraEntry(d.id);
      alias = c?.alias ?? '';
      const n = /\d+/.exec(c?.edad ?? '');
      if (!ficha.edad && n && !/mes/i.test(c?.edad ?? '')) ficha.edad = franjaDeAnyos(Number(n[0]));
    } else {
      const p = await readActivePatient();
      hayPerfil = !!p?.pid && p.kind !== 'alumno';
      if (!ficha.edad) ficha.edad = franjaDeFecha(p?.fecha);
    }
    setE({ listo: true, ficha, registros, alias, alumno, hayPerfil });
  }, [ambito, id]);
  useEffect(() => {
    void recargar();
    return navigation.addListener('focus', () => { void recargar(); });
  }, [navigation, recargar]);
  return { ...e, recargar };
}

// ── Botones y cajas ─────────────────────────────────────────────────────────
export const Boton: React.FC<{
  label: string; onPress: () => void; Icono?: Icono; tono?: 'sol' | 'claro' | 'verde' | 'suave' | 'rojo'; medio?: boolean; disabled?: boolean;
}> = ({ label, onPress, Icono, tono = 'sol', medio, disabled }) => {
  const t = TONO[tono];
  return (
    <Pressable
      onPress={() => { void Haptics.selectionAsync(); onPress(); }} disabled={disabled}
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={[s.boton, medio && s.medio, { backgroundColor: t.fondo, borderColor: t.borde }, disabled && s.apagado]}
    >
      {Icono && <View style={s.botonIcono}><Icono size={20} color={t.letra} strokeWidth={2.4} /></View>}
      <Text style={[s.botonTxt, { color: t.letra }]} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
};
const TONO = {
  sol: { fondo: '#ffd23f', borde: '#e0a800', letra: '#3b2a00' },
  verde: { fondo: '#a8e6a1', borde: '#4caf50', letra: TINTA },
  claro: { fondo: '#ffffff', borde: '#00756f', letra: '#005f5b' },
  suave: { fondo: '#eef3f2', borde: '#cfd8d6', letra: V.color.textPrimary },
  rojo: { fondo: '#ffffff', borde: '#d9b3b3', letra: '#9f1239' },
} as const;

export const Caja: React.FC<{ children: React.ReactNode; index?: number; color?: string }> = ({ children, index = 0, color }) => (
  <Animated.View entering={enterAt(index)} style={[s.caja, !!color && { backgroundColor: color, borderColor: 'rgba(0,0,0,0.12)' }]}>{children}</Animated.View>
);

/** Los tres gestos del adulto, iguales en clase y en casa. */
export const Gestos: React.FC<{ objetivoId: string; index?: number }> = ({ objetivoId, index = 0 }) => {
  const o = useT().objetivos;
  const x = textoObjetivo(objetivoId, useUiLang());
  if (!x) return null;
  return (
    <Caja index={index}>
      {([[o.muestro, x.muestro], [o.espero, x.espero], [o.amplio, x.amplio]] as const).map(([rotulo, texto], i) => (
        <View key={rotulo} style={[s.gesto, i > 0 && s.gestoRaya]}>
          <View style={s.gestoN}><Text style={s.gestoNTxt}>{String(i + 1)}</Text></View>
          <View style={s.col}>
            <Text style={s.rotulo}>{rotulo}</Text>
            <Text style={s.texto}>{texto}</Text>
          </View>
        </View>
      ))}
    </Caja>
  );
};

/** Lo que propone la app con lo apuntado. Solo propone: los botones los toca el adulto. */
export const PropuestaCaja: React.FC<{
  d: Duenyo; activo: ObjetivoActivo; registros: Registro[]; onCambio: () => void; siempre?: boolean;
}> = ({ d, activo, registros, onCambio, siempre }) => {
  const o = useT().objetivos;
  const [visto, setVisto] = useState(false);
  const p: Propuesta = propuesta(activo, registros, pidDe(d));
  const decide = p === 'sube' || p === 'baja' || p === 'otro_lugar';
  // En casa, cuando el objetivo lo mandó un profesional, el siguiente paso se habla con él.
  const soloCuenta = d.ambito === 'casa' && !!activo.origen;
  if (visto || (!siempre && !decide)) return null;
  const paso = async () => {
    if (p === 'otro_lugar') {
      if (await quitarObjetivo(d, activo.objetivoId, true)) notify(o.celebrar); else notify(o.errorGuardar);
    } else {
      const escalon = (activo.escalon + (p === 'sube' ? 1 : -1)) as ObjetivoActivo['escalon'];
      if ((await ponerObjetivo(d, activo.objetivoId, { escalon })) !== 'ok') notify(o.errorGuardar);
    }
    onCambio();
  };
  return (
    <Caja color="#fff3c4" index={1}>
      <View style={s.lua}>
        <CatPixel size={48} pose="head" />
        <View style={s.col}>
          <Text style={s.fuerte}>{o.propuestas[p]}</Text>
          {decide && !soloCuenta && <Text style={s.nota}>{o.decides}</Text>}
        </View>
      </View>
      {decide && !soloCuenta && (
        <View style={s.fila}>
          <Boton medio tono="verde" label={p === 'otro_lugar' ? o.darPorConseguido : p === 'sube' ? o.probar : o.volver} onPress={() => void paso()} />
          <Boton medio tono="claro" label={o.seguirIgual} onPress={() => setVisto(true)} />
        </View>
      )}
    </Caja>
  );
};

// ── Leer un código ──────────────────────────────────────────────────────────
/**
 * Lee el plan que manda otro adulto o lo que devuelve la familia. Un plan se
 * enseña antes de guardarlo; una vuelta solo se junta a un objetivo en marcha.
 */
export const LeerCodigo: React.FC<{ d: Duenyo; onCambio: () => void; codigo?: string; abierto?: boolean; onHecho?: () => void }> = ({ d, onCambio, codigo, abierto, onHecho }) => {
  const t = useT();
  const o = t.objetivos;
  const lang = useUiLang();
  const [abre, setAbre] = useState(!!abierto || !!codigo);
  const [texto, setTexto] = useState('');
  const [camara, setCamara] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<Extract<CodigoObjetivo, { tipo: 'plan' }> | null>(null);

  const leer = async (raw: string) => {
    setError(''); setPlan(null);
    const c = leerCodigoObjetivo(raw);
    if (!c) { setError(o.leerMal); return; }
    if (c.tipo === 'plan') { setPlan(c); return; }
    if (d.ambito === 'casa') { setError(o.leerParaCole); return; }
    if (!(await recibirVuelta(d, c))) { setError(o.leerNinguno); return; }
    setTexto(''); setAbre(false); notify(o.leerVueltaHecho); onCambio();
  };
  useEffect(() => { if (codigo?.includes(OBJETIVO_PREFIX) || codigo?.includes('valeria://nota')) { setAbre(true); void leer(codigo); } }, [codigo]);

  const aceptar = async () => {
    if (!plan) return;
    const r = await recibirPlan(d, plan);
    if (!r.ok) { setError(o.errorGuardar); return; }
    if (r.puestos.length) notify(o.leerPlanHecho);
    if (r.sinSitio.length) { setError(o.lleno); onCambio(); return; }
    setPlan(null); setTexto(''); setAbre(false); onHecho?.(); onCambio();
  };

  const sub = d.ambito === 'aula' ? o.leerSubAula : d.ambito === 'centro' ? o.leerSubCentro : o.leerSubCasa;
  return (
    <>
      <ListRow iconNode={ScanLine} title={o.leerTitle} subtitle={sub} accent="#6d4ae0" tint="#f0ebff" onPress={() => { setAbre(!abre); setError(''); }}>
        {null}
      </ListRow>
      {abre && (
        <Caja>
          {plan ? (
            <>
              <Text style={s.titulo}>{o.leerPlanTitle}</Text>
              <Text style={s.nota}>{`${plan.de === 'centro' ? o.deCentro : o.deAula}. ${o.leerPlanBody}`}</Text>
              {plan.items.map((it) => {
                const x = textoObjetivo(it.objetivoId, lang);
                const P = puertaDe(it.objetivoId);
                return (
                  <View key={it.objetivoId} style={s.llega}>
                    <View style={[s.punto, { backgroundColor: P.color }]}><P.Icono size={24} color={TINTA} strokeWidth={2.2} /></View>
                    <View style={s.col}>
                      <Text style={s.fuerte}>{x?.titulo}</Text>
                      <Text style={s.nota}>{`${o.escalon(it.escalon)}. ${x?.escalones[it.escalon - 1] ?? ''}`}</Text>
                    </View>
                  </View>
                );
              })}
              <Boton label={o.leerPlanOk} onPress={() => void aceptar()} />
              <Boton tono="claro" label={t.common.cancel} onPress={() => { setPlan(null); setError(''); onHecho?.(); }} />
            </>
          ) : (
            <>
              <Boton label={o.escanear} Icono={Camera} onPress={() => setCamara(true)} />
              <TextInput
                value={texto} onChangeText={setTexto} placeholder={o.leerPh} placeholderTextColor="#6b7280" multiline
                autoCapitalize="none" autoCorrect={false} style={s.codigo} accessibilityLabel={o.leerPh}
              />
              {!!texto.trim() && <Boton tono="claro" label={o.leerBtn} onPress={() => void leer(texto)} />}
            </>
          )}
          {!!error && <Text style={s.error} role="alert">{error}</Text>}
        </Caja>
      )}
      <ValeriaQrScanModal open={camara} subtitle={sub} onClose={() => setCamara(false)} onScanned={(x) => { setCamara(false); void leer(x); }} />
    </>
  );
};

export const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: V.color.pageBg },
  scroll: { padding: 20, paddingBottom: 40 },
  col: { flex: 1, minWidth: 0 },
  fila: { flexDirection: 'row', gap: 10 },
  caja: { backgroundColor: '#ffffff', borderRadius: 22, borderWidth: 1, borderColor: '#ece5d8', padding: 16, gap: 12, marginBottom: 12 },
  boton: {
    minHeight: 54, borderRadius: 18, borderWidth: 1.5, borderBottomWidth: 4, paddingHorizontal: 14, paddingVertical: 8,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  medio: { flex: 1, minWidth: 0 },
  apagado: { opacity: 0.55 },
  botonIcono: { width: 20, height: 20 },
  botonTxt: { flexShrink: 1, textAlign: 'center', fontFamily: FONT.display, fontSize: 17, lineHeight: 21 },
  titulo: { fontFamily: FONT.display, fontSize: 20, lineHeight: 25, color: V.color.textPrimary },
  fuerte: { fontFamily: FONT.bodyBlack, fontSize: 16, lineHeight: 22, color: V.color.textPrimary },
  texto: { fontFamily: FONT.body, fontSize: 16, lineHeight: 22, color: V.color.textPrimary },
  nota: { fontFamily: FONT.bodyBold, fontSize: 14, lineHeight: 19, color: V.color.textSecondary },
  rotulo: { fontFamily: FONT.display, fontSize: 16, lineHeight: 20, color: '#005f5b' },
  gesto: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  gestoRaya: { borderTopWidth: 1, borderTopColor: '#ece5d8', paddingTop: 12 },
  gestoN: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e6f9f8', alignItems: 'center', justifyContent: 'center' },
  gestoNTxt: { fontFamily: FONT.display, fontSize: 16, color: '#005f5b' },
  lua: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  llega: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  punto: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  codigo: {
    minHeight: 64, borderWidth: 1.5, borderColor: '#cfd8d6', borderRadius: 14, padding: 12, textAlignVertical: 'top',
    fontFamily: FONT.bodyBold, fontSize: 14, color: V.color.textPrimary, backgroundColor: '#ffffff',
  },
  error: { fontFamily: FONT.bodyBlack, fontSize: 15, lineHeight: 20, color: '#b91c1c' },
  pie: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14, gap: 8, backgroundColor: V.color.pageBg, borderTopWidth: 1, borderTopColor: '#ece5d8' },
});
