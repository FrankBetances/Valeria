// Valeria+ · Objetivos compartidos · Tipos.
// Un objetivo es una meta EDUCATIVA que comparten el centro, el aula y la casa.
// No mide ni clasifica al niño: el adulto la elige, la cambia y decide.
import type { AgeBand } from '../steam/types';
import type { FollowArea } from '../valeriaFollowUp';
import type { Ayuda } from '../ValeriaAula/aulaTypes';

export type FamiliaObjetivo =
  | 'comunicar' | 'convivir' | 'entender' | 'palabras' | 'frases' | 'escuchar' | 'leer' | 'calma';

export type Escalon = 1 | 2 | 3;

export interface ObjetivoSpec {
  id: string;
  familia: FamiliaObjetivo;
  /** Edad desde la que se ofrece. Es una orientación, no un requisito. */
  desde: AgeBand;
  /** Área del plan de seguimiento en la que se apunta. */
  area: FollowArea;
  /** Ejercicios de la app: ids del catálogo del aula, o `cuento:`, `cancion:` y `juego:`. */
  app: readonly string[];
  /** Retos de Construye con Lúa (`S0-C1`). */
  retos: readonly string[];
  /** Micro retos del aula y de casa, cédulas y cápsulas de Academy. */
  aula: readonly string[];
  casa: readonly string[];
  cedulas: readonly string[];
  capsulas: readonly string[];
}

export interface ObjetivoTexto {
  titulo: string;
  /** Por qué importa, en una línea. */
  paraQue: string;
  /** La única conducta que se mira. */
  seNota: string;
  escalones: readonly [string, string, string];
  /** Muestro, espero y amplío: lo que hace el adulto. */
  muestro: string;
  espero: string;
  amplio: string;
  enClase: string;
  enCasa: string;
}

export interface ObjetivosIdioma {
  familias: Record<FamiliaObjetivo, string>;
  textos: Record<string, ObjetivoTexto>;
}

/** Objetivo ya elegido para un niño. Sin datos personales: solo ids y números. */
export interface ObjetivoAsignado {
  objetivoId: string;
  escalon: Escalon;
  /** «Le sale `logros` de `intentos` veces». El adulto puede cambiarlo. */
  logros: number;
  intentos: number;
  ayuda?: Ayuda;
  /** ISO 8601. Al cambiar de escalón se renueva y la cuenta empieza de nuevo. */
  desde: string;
  /** El adulto puede escribir la conducta con sus palabras (máximo 120 caracteres). */
  conSusPalabras?: string;
}

/** Lo que la familia devuelve de un objetivo: solo recuentos. */
export interface VueltaCasa {
  dias: number;
  solo: number;
  ayuda: number;
  todavia: number;
  /** La familia dice que no les encaja y pide otro. */
  noEncaja?: boolean;
  /** AAAA-MM-DD en que se hizo el código. */
  fecha: string;
}

/** Objetivo en marcha en un aparato: en el aula, en casa o en la cartera del profesional. */
export interface ObjetivoActivo extends ObjetivoAsignado {
  /** Ejercicios que marcó el adulto. Ausente = los que propone la app. */
  ejercicios?: string[];
  /** Quién lo mandó, si llegó por código. */
  origen?: 'centro' | 'aula';
  casa?: VueltaCasa;
  noEncaja?: boolean;
  /** El docente ya leyó la vuelta de casa y saluda. */
  saludo?: boolean;
}
