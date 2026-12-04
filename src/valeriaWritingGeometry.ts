// ============================================================================
// Valeria+ · Validación direccional pura de trazos (Pizarra Mágica)
// Módulo puro (sin React Native) para compartir entre ValeriaWritingCanvas y
// las pruebas unitarias en Node (`node --test`).
// ============================================================================
import type { Point, Waypoint } from './valeriaWritingTypes';

export interface DirectionalEvalResult {
  hitIds: number[];
  firstHitOrders: number[];
  score: number;
  success: boolean;
  reversed: boolean;
}

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Orden máximo permitido para el PRIMER punto tocado:
 * permite tolerar 1 salto inicial (orden 2), pero bloquea empezar por la mitad/final.
 */
export const maxStartOrderFor = (totalWaypoints: number): number =>
  totalWaypoints >= 6 ? Math.floor(totalWaypoints * 0.35) : 2;

/**
 * Evalúa secuencialmente una serie de trazos respecto a los waypoints ordenados
 * del modelo. Evita falsos positivos al trazar letras espejo en sentido inverso
 * (p. ej. `b` vs `d`, `p` vs `q`) manteniendo tolerancia de 1 waypoint saltado.
 */
export function evaluateDirectionalStroke(
  strokes: Point[][],
  waypoints: Waypoint[],
  hitRadius = 32,
): DirectionalEvalResult {
  const total = waypoints.length;
  if (total === 0) {
    return { hitIds: [], firstHitOrders: [], score: 100, success: true, reversed: false };
  }

  const orderedWaypoints = [...waypoints].sort((a, b) => a.order - b.order);
  const hitSet = new Set<number>();
  const firstHitOrders: number[] = [];

  for (const stroke of strokes) {
    for (const pt of stroke) {
      for (const wp of orderedWaypoints) {
        if (!hitSet.has(wp.id) && dist(pt, wp) <= hitRadius) {
          hitSet.add(wp.id);
          firstHitOrders.push(wp.order);
        }
      }
    }
  }

  const hitIds = Array.from(hitSet);
  const hits = hitIds.length;
  const score = Math.round((hits / total) * 100);
  const hasCoverage = hits >= Math.ceil(total * 0.75);

  if (total < 4 || firstHitOrders.length === 0) {
    return { hitIds, firstHitOrders, score, success: hasCoverage, reversed: false };
  }

  let forwardSteps = 0;
  let backwardSteps = 0;
  for (let i = 1; i < firstHitOrders.length; i++) {
    const delta = firstHitOrders[i] - firstHitOrders[i - 1];
    if (delta > 0) forwardSteps += 1;
    else if (delta < 0) backwardSteps += 1;
  }

  const firstOrder = firstHitOrders[0];
  const lastOrder = firstHitOrders[firstHitOrders.length - 1];
  const maxOrderHit = Math.max(...firstHitOrders);
  const maxStart = maxStartOrderFor(total);
  const minEnd = Math.floor(total * 0.7);
  const maxAllowedBack = Math.floor(total * 0.25);

  const badStart = firstOrder > maxStart;
  const badEnd = maxOrderHit < minEnd || lastOrder < minEnd - 1;
  const mostlyBackwards =
    backwardSteps > forwardSteps || backwardSteps > maxAllowedBack;

  const reversed = badStart || badEnd || mostlyBackwards;
  return {
    hitIds,
    firstHitOrders,
    score: reversed ? Math.min(score, 60) : score,
    success: hasCoverage && !reversed,
    reversed,
  };
}

/**
 * Devuelve un nuevo Set de IDs tocados al recibir un punto, aceptando solo
 * waypoints coherentes con el avance direccional actual (o todos si total < 4).
 */
export function collectOrderedHitsForPoint(
  point: Point,
  waypoints: Waypoint[],
  prevHits: ReadonlySet<number>,
  hitRadius = 32,
): { nextHits: Set<number>; added: boolean } {
  if (waypoints.length === 0) return { nextHits: new Set(prevHits), added: false };
  const ordered = [...waypoints].sort((a, b) => a.order - b.order);
  let maxOrderSoFar = 0;
  for (const wp of ordered) {
    if (prevHits.has(wp.id) && wp.order > maxOrderSoFar) {
      maxOrderSoFar = wp.order;
    }
  }
  const maxAllowed = maxOrderSoFar === 0
    ? maxStartOrderFor(ordered.length)
    : maxOrderSoFar + 2;

  const nextHits = new Set(prevHits);
  let added = false;
  for (const wp of ordered) {
    if (nextHits.has(wp.id)) continue;
    if (dist(point, wp) > hitRadius) continue;
    if (ordered.length >= 4 && wp.order > maxAllowed) continue;
    nextHits.add(wp.id);
    if (wp.order > maxOrderSoFar) maxOrderSoFar = wp.order;
    added = true;
  }
  return { nextHits, added };
}
