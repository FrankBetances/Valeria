// ============================================================================
// Valeria+ · Modo aula · Catálogo de actividades (P3)
//
// NADA se inventa aquí: cada entrada sale de lo que ya existe en la app y
// sabe navegar a su pantalla con los parámetros que esa pantalla ya usa:
//
//   bloque     BLOCKS + sus `meta` (Audición, Lenguaje, TEA, Dislexia)  → ExercisePlayer {id}
//   pares      Pares de sonidos                                        → MinimalPairs
//   expansion  Vocabulario (Expansión semántica)                       → SemanticExpansion
//   sensorial  AUDITORY_INTEGRATION_ACTIVITIES (ISA-01…06)             → SensoryExercise {exerciseId}
//   escritura  Grafomotricidad                                         → Writing
//   aventura   Aventuras con Lúa                                       → AventurasLuaHub
//   steam      STEAM_WORLD_ORDER (S0…S6)                               → SteamWorld {worldId}
//
// Quedan fuera AR-1…AR-6 (cámara y escena nativa, otro flujo). Las actividades
// «lo lanza el adulto» sí entran: en el aula el docente es quien las lanza.
// ============================================================================
import { BLOCKS, BLOCK_ORDER, type BlockKey } from '../valeriaBlocks';
import {
  getAudicionMeta, getLenguajeMeta, getTeaMeta, getDislexiaMeta, getAtencionMeta, type ExerciseMeta,
} from '../valeriaExerciseMeta';
import { AUDITORY_INTEGRATION_ACTIVITIES } from '../ValeriaSensory/sensoryCatalog';
import { STEAM_WORLD_ORDER, type SteamWorldId } from '../steam/types';
import { steamWorld } from '../steam/worlds';
import { CATALOGUES } from '../i18n/catalog';
import type { UiLang } from '../valeriaUiLang';
import type { Actividad, Apoyo } from './aulaTypes';

/** Destino de navegación, con los nombres de ruta y parámetros reales de `ValeriaStackParamList`. */
export type AulaDestino =
  | { name: 'ExercisePlayer'; params: { id: string } }
  | { name: 'MinimalPairs'; params?: undefined }
  | { name: 'SemanticExpansion'; params?: undefined }
  | { name: 'SensoryExercise'; params: { exerciseId: string } }
  | { name: 'Writing'; params?: undefined }
  | { name: 'AventurasLuaHub'; params?: undefined }
  | { name: 'SteamWorld'; params: { worldId: SteamWorldId } };

/** Área para el buscador del plan (P6): se filtra por esta etiqueta. */
export type AulaArea =
  | 'audicion' | 'lenguaje' | 'tea' | 'dislexia' | 'atencion'
  | 'pares' | 'vocabulario' | 'sensorial' | 'escritura' | 'aventuras' | 'steam';

export interface ActividadAula extends Actividad {
  area: AulaArea;
  /** Actividad con ruido de fondo o estímulo sonoro ambiental: la oculta el apoyo `sin_ruido`. */
  ruido: boolean;
  destino: AulaDestino;
}

const metaFor = (key: BlockKey, lang: UiLang): ExerciseMeta[] => {
  switch (key) {
    case 'audicion': return getAudicionMeta(lang);
    case 'lenguaje': return getLenguajeMeta(lang);
    case 'tea': return getTeaMeta(lang);
    case 'dislexia': return getDislexiaMeta(lang);
    case 'atencion': return getAtencionMeta(lang);
  }
};

/**
 * Ejercicios con ruido de fondo (lo declaran sus propios metadatos): la
 * categoría «Escucha en ruido» de Audición (RA-1…RA-5), TEA-5 «Ordenar con
 * ruido» y los ambientes vivos sensoriales ISA-05 y ISA-06.
 */
const RUIDO_BLOQUE = new Set(['ra1', 'ra2', 'ra3', 'ra4', 'ra5', 'tea5']);
const RUIDO_SENSORIAL = new Set(['ISA-05', 'ISA-06']);

const WORLD_ICON: Record<SteamWorldId, string> = {
  S0: 'world_kit', S1: 'world_path', S2: 'world_sound', S3: 'world_ramp',
  S4: 'world_wind', S5: 'world_bridge', S6: 'world_garden',
};

/** Catálogo completo en el idioma de interfaz pedido. Los ids no dependen del idioma. */
export function buildAulaCatalog(lang: UiLang = 'es'): ActividadAula[] {
  const t = CATALOGUES[lang];
  const out: ActividadAula[] = [];

  for (const key of BLOCK_ORDER) {
    for (const m of metaFor(key, lang)) {
      out.push({
        id: `bloque:${m.id}`, tipo: 'bloque', ref: m.id,
        titulo: `${m.code} · ${m.name}`, icono: BLOCKS[key].icon,
        area: key, ruido: RUIDO_BLOQUE.has(m.id),
        destino: { name: 'ExercisePlayer', params: { id: m.id } },
      });
    }
  }

  out.push({
    id: 'pares', tipo: 'pares', ref: 'pares', titulo: t.hub.pairsTitle, icono: 'pairs',
    area: 'pares', ruido: false, destino: { name: 'MinimalPairs' },
  });
  out.push({
    id: 'expansion', tipo: 'expansion', ref: 'expansion', titulo: t.hub.semanticTitle, icono: 'semantic',
    area: 'vocabulario', ruido: false, destino: { name: 'SemanticExpansion' },
  });

  for (const a of AUDITORY_INTEGRATION_ACTIVITIES) {
    if (!a.isAvailable) continue;
    out.push({
      id: `sensorial:${a.id}`, tipo: 'sensorial', ref: a.id,
      titulo: String((t.sensory as Record<string, unknown>)[a.titleKey] ?? a.id),
      icono: a.iconName, area: 'sensorial', ruido: RUIDO_SENSORIAL.has(a.id),
      destino: { name: 'SensoryExercise', params: { exerciseId: a.id } },
    });
  }

  out.push({
    id: 'escritura', tipo: 'escritura', ref: 'escritura', titulo: t.hub.writingTitle, icono: 'pencil',
    area: 'escritura', ruido: false, destino: { name: 'Writing' },
  });
  out.push({
    id: 'aventura', tipo: 'aventura', ref: 'aventura', titulo: t.hub.luaTitle, icono: 'lua',
    area: 'aventuras', ruido: false, destino: { name: 'AventurasLuaHub' },
  });

  for (const id of STEAM_WORLD_ORDER) {
    out.push({
      id: `steam:${id}`, tipo: 'steam', ref: id, titulo: steamWorld(id).title[lang], icono: WORLD_ICON[id],
      area: 'steam', ruido: false, destino: { name: 'SteamWorld', params: { worldId: id } },
    });
  }
  return out;
}

export const actividadPorId = (id: string, lang: UiLang = 'es'): ActividadAula | undefined =>
  buildAulaCatalog(lang).find((a) => a.id === id);

/** `sin_ruido`: el catálogo oculta las actividades con ruido de fondo. */
export function filtrarPorApoyos(cat: ActividadAula[], apoyos: readonly Apoyo[]): ActividadAula[] {
  return apoyos.includes('sin_ruido') ? cat.filter((a) => !a.ruido) : cat;
}

/** Destino de una actividad guardada en una sesión (puede venir de un plan de otra versión). */
export const destinoDe = (a: Pick<Actividad, 'id'>): AulaDestino | undefined =>
  actividadPorId(a.id)?.destino;
