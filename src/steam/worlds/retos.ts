// Lo que lee el adulto, en sus cuatro lenguas. Ninguna de estas cadenas se locuta.
import type { AdultText } from '../types';

export type Line = readonly [es: string, en: string, ca: string, gl: string];

export function a(line: Line): AdultText {
  return { es: line[0], en: line[1], ca: line[2], gl: line[3] };
}
