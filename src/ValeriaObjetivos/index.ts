// Valeria+ · Objetivos compartidos entre el centro, el aula y la casa.
//
// Módulo PURO: sin pantallas ni almacenamiento. Da cuatro cosas:
//   1. `objetivosPara`     → los objetivos que tocan por edad y familia, cortos.
//   2. `opcionesDe`        → los ejercicios reales de un objetivo, con su ruta.
//   3. `sesionDeObjetivos` → la sesión del aula preparada, para abrir en un toque.
//   4. `propuesta`         → con lo que apuntó el adulto, propone subir, seguir o
//                            bajar un escalón. Solo propone: decide el adulto.
import type { UiLang } from '../valeriaUiLang';
import { luaGamesFor, luaSongsFor, luaStoriesFor } from '../AventurasLua/Catalog/luaCatalogsFor';
import { steamChallenge } from '../steam/worlds';
import type { AgeBand, SteamWorldId } from '../steam/types';
import { buildAulaCatalog, filtrarPorApoyos, type AulaDestino } from '../ValeriaAula/aulaCatalog';
import type { Actividad, Apoyo, ModoSesion, Registro, Sesion } from '../ValeriaAula/aulaTypes';
import { getAulaMicroRetos, type AulaMicroRutina } from '../ValeriaAula/aulaMicroRetos';
import { getMicroRetos, type MicroRetoMomento } from '../valeriaHomeMicroChallenges';
import { OBJETIVOS } from './objetivosCatalogo';
import { OBJETIVOS_CA } from './objetivosTextos.ca';
import { OBJETIVOS_EN } from './objetivosTextos.en';
import { OBJETIVOS_ES } from './objetivosTextos.es';
import { OBJETIVOS_GL } from './objetivosTextos.gl';
import type {
  Escalon, FamiliaObjetivo, ObjetivoAsignado, ObjetivoSpec, ObjetivoTexto, ObjetivosIdioma,
} from './objetivosTipos';

export { OBJETIVOS };
export * from './objetivosTipos';

const TEXTOS: Record<UiLang, ObjetivosIdioma> = {
  es: OBJETIVOS_ES, en: OBJETIVOS_EN, ca: OBJETIVOS_CA, gl: OBJETIVOS_GL,
};
const EDADES: readonly AgeBand[] = ['0-2', '2-3', '3-4', '4-5', '5-6'];
export const FAMILIAS_OBJETIVO: readonly FamiliaObjetivo[] = [
  'comunicar', 'convivir', 'entender', 'palabras', 'frases', 'escuchar', 'leer', 'calma',
];

export const objetivoPorId = (id: string): ObjetivoSpec | undefined => OBJETIVOS.find((o) => o.id === id);
export const textoObjetivo = (id: string, lang: UiLang = 'es'): ObjetivoTexto | undefined => TEXTOS[lang].textos[id];
export const nombreFamilia = (f: FamiliaObjetivo, lang: UiLang = 'es'): string => TEXTOS[lang].familias[f];

export const EDADES_OBJETIVO = EDADES;

const COLOR_PUERTA: Record<FamiliaObjetivo, string> = {
  comunicar: '#7fe3dd', convivir: '#ffd23f', entender: '#ffc58a', palabras: '#a8e6a1',
  frases: '#c7b8ff', escuchar: '#ffb3c8', leer: '#7fe3dd', calma: '#a8e6a1',
};
/** Color de cada puerta: el mismo en las pantallas y en la hoja de papel. */
export const puertaColor = (f: FamiliaObjetivo): string => COLOR_PUERTA[f];

/** Franja a partir de los años cumplidos. Sirve para ordenar lo que se ofrece, no para medir. */
export const franjaDeAnyos = (anyos: number): AgeBand => EDADES[Math.max(0, Math.min(4, Math.floor(anyos) - 1))];

/** Franja a partir de la fecha de nacimiento del perfil familiar (AAAA-MM-DD). */
export function franjaDeFecha(fecha: string | undefined, ahora = new Date()): AgeBand | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha ?? '');
  if (!m) return undefined;
  const cumplido = ahora.getMonth() + 1 > Number(m[2]) || (ahora.getMonth() + 1 === Number(m[2]) && ahora.getDate() >= Number(m[3]));
  const anyos = ahora.getFullYear() - Number(m[1]) - (cumplido ? 0 : 1);
  return anyos >= 0 && anyos < 120 ? franjaDeAnyos(anyos) : undefined;
}

/** Nombre legible de un registro de objetivo (`objetivo:pide_ayuda`); `undefined` si no lo es. */
export const tituloDeRegistro = (actividadId: string, lang: UiLang = 'es'): string | undefined =>
  (actividadId.startsWith('objetivo:') ? textoObjetivo(actividadId.slice(9), lang)?.titulo : undefined);

/** Objetivos que se ofrecen hasta esa edad, los más cercanos a ella primero. */
export function objetivosPara(filtro: { edad?: AgeBand; familia?: FamiliaObjetivo } = {}): ObjetivoSpec[] {
  const tope = filtro.edad ? EDADES.indexOf(filtro.edad) : EDADES.length - 1;
  return OBJETIVOS
    .filter((o) => EDADES.indexOf(o.desde) <= tope && (!filtro.familia || o.familia === filtro.familia))
    .sort((a, b) => (filtro.edad ? EDADES.indexOf(b.desde) - EDADES.indexOf(a.desde) : 0));
}

// ── Ejercicios de un objetivo ───────────────────────────────────────────────
export type DestinoObjetivo =
  | AulaDestino
  | { name: 'LuaStoryViewer'; params: { storyId: string } }
  | { name: 'LuaSongPlayer'; params: { songId: string } }
  | { name: 'LuaGamePlayer'; params: { gameId: string } }
  | { name: 'SteamChallenge'; params: { worldId: SteamWorldId; challengeId: string } }
  | { name: 'AulaMicroRetos'; params?: undefined }
  | { name: 'HomeRoutine'; params: { tab: 'micro' } };

export interface OpcionObjetivo {
  id: string;
  titulo: string;
  /** `pantalla`: en la app · `set`: con las piezas · `aula` y `casa`: sin pantalla. */
  donde: 'pantalla' | 'set' | 'aula' | 'casa';
  /** Momento del día, para los micro retos. */
  momento?: AulaMicroRutina | MicroRetoMomento;
  destino: DestinoObjetivo;
}

export interface FiltroOpciones {
  lang?: UiLang;
  /** Variedad en la que trabaja el niño: decide el título de cuentos, canciones y juegos. */
  variedad?: string;
  apoyos?: readonly Apoyo[];
  /** Con edad, solo se ofrecen los retos de los sets hasta esa franja. */
  edad?: AgeBand;
  /** Sin sets en el aula o en casa, se ocultan sus retos: siempre queda otra vía. */
  sinSets?: boolean;
}

/** Ejercicios reales del objetivo. Un id que ya no exista en la app se salta. */
export function opcionesDe(objetivoId: string, filtro: FiltroOpciones = {}): OpcionObjetivo[] {
  const spec = objetivoPorId(objetivoId);
  if (!spec) return [];
  const { lang = 'es', variedad = 'es', apoyos = [], edad, sinSets = false } = filtro;
  const catalogo = filtrarPorApoyos(buildAulaCatalog(lang), apoyos);
  const out: OpcionObjetivo[] = [];

  for (const id of spec.app) {
    const [tipo, ref] = id.split(':');
    if (tipo === 'cuento') {
      const c = luaStoriesFor(variedad).find((x) => x.id === ref);
      if (c) out.push({ id, titulo: c.title, donde: 'pantalla', destino: { name: 'LuaStoryViewer', params: { storyId: c.id } } });
    } else if (tipo === 'cancion') {
      const c = luaSongsFor(variedad).find((x) => x.id === ref);
      if (c) out.push({ id, titulo: c.title, donde: 'pantalla', destino: { name: 'LuaSongPlayer', params: { songId: c.id } } });
    } else if (tipo === 'juego') {
      const c = luaGamesFor(variedad).find((x) => x.id === ref);
      if (c) out.push({ id, titulo: c.title, donde: 'pantalla', destino: { name: 'LuaGamePlayer', params: { gameId: c.id } } });
    } else {
      const a = catalogo.find((x) => x.id === id);
      if (a) out.push({ id, titulo: a.titulo, donde: tipo === 'steam' ? 'set' : 'pantalla', destino: a.destino });
    }
  }
  if (sinSets) {
    for (let i = out.length - 1; i >= 0; i -= 1) if (out[i].donde === 'set') out.splice(i, 1);
  } else {
    const tope = edad ? EDADES.indexOf(edad) : EDADES.length - 1;
    for (const id of spec.retos) {
      const worldId = id.split('-')[0] as SteamWorldId;
      const r = steamChallenge(worldId, id);
      if (r && EDADES.indexOf(r.ageBand) <= tope) {
        out.push({ id, titulo: r.title[lang], donde: 'set', destino: { name: 'SteamChallenge', params: { worldId, challengeId: id } } });
      }
    }
  }
  const microAula = getAulaMicroRetos(lang);
  for (const id of spec.aula) {
    const m = microAula.find((x) => x.id === id);
    if (m) out.push({ id, titulo: m.titulo, donde: 'aula', momento: m.rutina, destino: { name: 'AulaMicroRetos' } });
  }
  const deCasa = getMicroRetos(lang);
  for (const id of spec.casa) {
    const m = deCasa.find((x) => x.id === id);
    if (m) out.push({ id, titulo: m.titulo, donde: 'casa', momento: m.momento, destino: { name: 'HomeRoutine', params: { tab: 'micro' } } });
  }
  return out;
}

// ── Sesión del aula en un toque ─────────────────────────────────────────────
export const MAX_PASOS_OBJETIVO = 3;

/** Id del catálogo del aula que abre ese ejercicio: un cuento va a Aventuras y un reto, a su set. */
const deAula = (id: string): string =>
  (/^(cuento|cancion|juego):/.test(id) ? 'aventura' : /^S\d+-C\d+$/.test(id) ? `steam:${id.split('-')[0]}` : id);

const actividadesDe = (spec: ObjetivoSpec, catalogo: readonly Actividad[], elegidas?: readonly string[]): Actividad[] => {
  const ids = [...new Set([...spec.app, ...spec.retos].map(deAula))];
  // Lo que marcó el adulto; si nada de eso se abre en la sesión, lo de siempre.
  const suyas = ids.filter((id) => elegidas?.some((x) => deAula(x) === id));
  return (suyas.length ? suyas : ids)
    .map((id) => catalogo.find((a) => a.id === id))
    .filter((a): a is Actividad => !!a)
    .map(({ id, tipo, ref, titulo, icono }) => ({ id, tipo, ref, titulo, icono }));
};

/** Actividades del aula de un objetivo, para que el docente marque las que quiere. */
export function actividadesDeObjetivo(
  objetivoId: string, filtro: { apoyos?: readonly Apoyo[]; lang?: UiLang; sinSets?: boolean } = {},
): Actividad[] {
  const spec = objetivoPorId(objetivoId);
  if (!spec) return [];
  return actividadesDe(spec, filtrarPorApoyos(buildAulaCatalog(filtro.lang ?? 'es'), filtro.apoyos ?? []))
    .filter((a) => !filtro.sinSets || a.tipo !== 'steam');
}

/**
 * Sesión preparada con uno o varios objetivos: reparte los pasos por turnos
 * entre ellos, sin repetir y con pocos pasos. Se abre tal cual en `AulaSesion`.
 */
export function sesionDeObjetivos(
  objetivoIds: readonly string[],
  opciones: { id: string; alumnos: string[]; modo?: ModoSesion; apoyos?: readonly Apoyo[]; lang?: UiLang; ejercicios?: readonly string[] },
): Sesion | undefined {
  const { id, alumnos, modo = 'turnos', apoyos = [], lang = 'es', ejercicios } = opciones;
  const specs = objetivoIds.map(objetivoPorId).filter((o): o is ObjetivoSpec => !!o);
  const catalogo = filtrarPorApoyos(buildAulaCatalog(lang), apoyos);
  const colas = specs.map((o) => actividadesDe(o, catalogo, ejercicios));
  const pasos: Actividad[] = [];
  const largo = Math.max(0, ...colas.map((c) => c.length));
  for (let i = 0; i < largo && pasos.length < MAX_PASOS_OBJETIVO; i += 1) {
    for (const cola of colas) {
      const a = cola[i];
      if (a && pasos.length < MAX_PASOS_OBJETIVO && !pasos.some((p) => p.id === a.id)) pasos.push(a);
    }
  }
  if (!pasos.length) return undefined;
  const titulo = specs.map((o) => textoObjetivo(o.id, lang)?.titulo).filter(Boolean).join(' · ');
  return { id, titulo, pasos, alumnos, modo, objetivos: specs.map((o) => o.id) };
}

// ── Asignar y seguir ────────────────────────────────────────────────────────
/** Prefijo de `Registro.actividadId` cuando el adulto apunta el objetivo y no un ejercicio. */
export const PREFIJO_REGISTRO = 'objetivo:';

/** Asignación en un toque: el primer escalón y «tres de cuatro veces». Todo se puede cambiar. */
export const asignar = (objetivoId: string, ahora = new Date(), escalon: Escalon = 1): ObjetivoAsignado => ({
  objetivoId, escalon, logros: 3, intentos: 4, desde: ahora.toISOString(),
});

export const cambiarEscalon = (a: ObjetivoAsignado, escalon: Escalon, ahora = new Date()): ObjetivoAsignado => ({
  ...a, escalon, desde: ahora.toISOString(),
});

export type Propuesta = 'sin_datos' | 'sigue' | 'sube' | 'baja' | 'otro_lugar';

/** Los últimos registros de este escalón, del más nuevo al más antiguo (tantos como `intentos`). */
export function ultimosDe(a: ObjetivoAsignado, registros: readonly Registro[], pid: string): Registro[] {
  const desde = Date.parse(a.desde);
  return registros
    .filter((r) => r.pid === pid && r.actividadId === PREFIJO_REGISTRO + a.objetivoId && Date.parse(r.fecha) >= desde)
    .sort((x, y) => Date.parse(y.fecha) - Date.parse(x.fecha))
    .slice(0, a.intentos);
}

/**
 * Lo que la app PROPONE con los últimos registros de este escalón. Pide
 * registros de dos días distintos, para no decidir por un buen o un mal rato.
 * La regla es de diseño, no una medida validada: nunca cambia nada sola.
 */
export function propuesta(a: ObjetivoAsignado, registros: readonly Registro[], pid: string): Propuesta {
  const ultimos = ultimosDe(a, registros, pid);
  const dias = new Set(ultimos.map((r) => new Date(r.fecha).toDateString())).size;
  if (ultimos.length < a.intentos || dias < 2) return 'sin_datos';
  if (ultimos.filter((r) => r.resultado === 'logrado').length >= a.logros) return a.escalon < 3 ? 'sube' : 'otro_lugar';
  if (ultimos.filter((r) => r.resultado === 'no_logrado').length > a.intentos / 2) return a.escalon > 1 ? 'baja' : 'sigue';
  return 'sigue';
}
