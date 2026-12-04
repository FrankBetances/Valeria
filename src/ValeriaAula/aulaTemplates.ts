// ============================================================================
// Valeria+ · Modo aula · Plantillas de 1 toque (P4 / D2)
//
// Arman sesiones de 3–4 pasos a partir de los IDs reales del catálogo actual
// (`buildAulaCatalog`), respetando el filtro `sin_ruido` cuando hay alumnos
// que lo necesitan. Módulo puro: sin JSX ni almacenamiento.
// ============================================================================
import type { Actividad, ModoSesion } from './aulaTypes';
import type { ActividadAula, AulaArea } from './aulaCatalog';

export type AulaTemplateId = 'lenguaje' | 'lectura' | 'calma_tea' | 'pizarra_steam';

export interface AulaTemplateSpec {
  readonly id: AulaTemplateId;
  readonly modo: ModoSesion;
  readonly slots: readonly { readonly area: AulaArea; readonly preferredId?: string }[];
}

export const AULA_TEMPLATES: readonly AulaTemplateSpec[] = [
  {
    id: 'lenguaje',
    modo: 'turnos',
    slots: [
      { area: 'audicion', preferredId: 'bloque:au1' },
      { area: 'vocabulario', preferredId: 'expansion' },
      { area: 'pares', preferredId: 'pares' },
      { area: 'lenguaje', preferredId: 'bloque:lg1' },
    ],
  },
  {
    id: 'lectura',
    modo: 'turnos',
    slots: [
      { area: 'dislexia', preferredId: 'bloque:dx1' },
      { area: 'escritura', preferredId: 'escritura' },
      { area: 'vocabulario', preferredId: 'expansion' },
      { area: 'aventuras', preferredId: 'aventura' },
    ],
  },
  {
    id: 'calma_tea',
    modo: 'turnos',
    slots: [
      { area: 'tea', preferredId: 'bloque:te1' },
      { area: 'sensorial', preferredId: 'sensorial:ISA-01' },
      { area: 'escritura', preferredId: 'escritura' },
      { area: 'aventuras', preferredId: 'aventura' },
    ],
  },
  {
    id: 'pizarra_steam',
    modo: 'pizarra',
    slots: [
      { area: 'steam', preferredId: 'steam:S0' },
      { area: 'aventuras', preferredId: 'aventura' },
      { area: 'pares', preferredId: 'pares' },
      { area: 'vocabulario', preferredId: 'expansion' },
    ],
  },
];

const toActividad = (x: ActividadAula): Actividad => ({
  id: x.id, tipo: x.tipo, ref: x.ref, titulo: x.titulo, icono: x.icono,
});

/**
 * Construye los pasos reales de una plantilla usando `catalog`. Si `hideNoise`
 * está activo excluye actividades con ruido de fondo y cae al primer elemento
 * compatible del área correspondiente.
 */
export function buildTemplateSteps(
  templateId: AulaTemplateId,
  catalog: readonly ActividadAula[],
  hideNoise = false,
): Actividad[] {
  const spec = AULA_TEMPLATES.find((t) => t.id === templateId);
  if (!spec || catalog.length === 0) return [];
  const pool = hideNoise ? catalog.filter((x) => !x.ruido) : catalog;
  const used = new Set<string>();
  const picked: Actividad[] = [];

  for (const slot of spec.slots) {
    const exact = slot.preferredId ? pool.find((x) => x.id === slot.preferredId && !used.has(x.id)) : undefined;
    const byArea = exact ?? pool.find((x) => x.area === slot.area && !used.has(x.id));
    if (byArea) {
      used.add(byArea.id);
      picked.push(toActividad(byArea));
    }
  }

  for (const item of pool) {
    if (picked.length >= 3) break;
    if (!used.has(item.id)) {
      used.add(item.id);
      picked.push(toActividad(item));
    }
  }

  return picked;
}
