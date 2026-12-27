// ============================================================================
// Valeria+ · Modo aula · Tipos de datos (P3)
//
// El alumno es un alias con avatar y apoyos pedagógicos opcionales. NO existen
// campos de nombre real, fecha, sexo, contacto, patología, número de historia clínica ni foto: lo
// vigila `scripts/check-aula.js`. El centro es el responsable de estos datos.
// ============================================================================
import type { Locale } from '../valeriaLocale';

export type Apoyo =
  | 'pictogramas'
  | 'espera_larga'
  | 'sin_ruido'
  | 'respuesta_senalar'
  | 'pantalla_simple'
  | 'modo_calma'
  | 'acceso_motor';

export const APOYOS: readonly Apoyo[] = [
  'pictogramas', 'espera_larga', 'sin_ruido', 'respuesta_senalar', 'pantalla_simple', 'modo_calma', 'acceso_motor',
];

export interface Alumno {
  /** Identificador aleatorio de 128 bits (`randomHex(16)`); lo usa el perfil activo del turno. */
  pid: string;
  alias: string;
  /** `icon`: nombre de icono Lucide; `color`: hex del avatar. */
  avatar: { icon: string; color: string };
  lingua: Locale;
  apoyos: Apoyo[];
  /** Hasta 2 ayudas prioritarias sugeridas para la sesión (sin PII). */
  andamiaje?: Ayuda[];
  /** Estrategia de calma sensorial sugerida (id del catálogo sensorial, sin PII). */
  calmaId?: string;
  /** Hasta 2 IDs de cédulas estándar «Primero → Después» (sin PII). */
  cedulasIds?: string[];
  /** Etiqueta opcional de grupo/clase (sin datos personales). */
  etiquetaGrupo?: string;
  /** ISO 8601 de creación. */
  creado: string;
  /** Solo el perfil de grupo de la pizarra (`readAulaGrupo`): nunca sale en la rejilla de alumnos. */
  grupo?: true;
}

export type ActividadTipo =
  | 'bloque' | 'pares' | 'expansion' | 'sensorial' | 'escritura' | 'aventura' | 'steam';

export interface Actividad {
  /** Único en el catálogo, p. ej. `bloque:tea4`. */
  id: string;
  tipo: ActividadTipo;
  /** Id propio de la pantalla destino: id del ejercicio, id sensorial o mundo STEAM. */
  ref: string;
  titulo: string;
  /** Nombre de un icono de `ValeriaBlockIcons` (`BlockIconName`). */
  icono: string;
}

export type ModoSesion = 'turnos' | 'pizarra' | 'autonomo';

export interface Sesion {
  id: string;
  titulo: string;
  pasos: Actividad[];
  /** `pid` de los alumnos asignados. */
  alumnos: string[];
  modo: ModoSesion;
  /** Objetivos compartidos que se trabajan: al acabar, se apuntan en un toque. */
  objetivos?: string[];
}

export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Rutina = Sesion & { dia?: DiaSemana };

export type Resultado = 'logrado' | 'con_ayuda' | 'no_logrado';
export type Ayuda = 'fisica' | 'modelado' | 'gestual' | 'verbal' | 'visual';

export interface Registro {
  pid: string;
  actividadId: string;
  /** ISO 8601. */
  fecha: string;
  resultado: Resultado;
  ayuda?: Ayuda;
  nota?: string;
}
