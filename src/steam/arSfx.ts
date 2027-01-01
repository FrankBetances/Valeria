// Efectos de las pegatinas vivas: notas que sintetiza SfxSynth (Kotlin).
// Do mayor pentatónica para que combinen entre sí. Nada sostenido por encima de
// 3000 Hz y nada de más de 1800 ms (lo vigila scripts/check-ar-stickers.js).

export type ArSfxWave = 'sine' | 'tri' | 'square' | 'saw' | 'noise' | 'bell' | 'pluck';
/** [onda, f0, f1, inicio ms, duración ms, volumen 0..1, vibrato Hz, caída 0=sostenida 1=percutida] */
export type ArSfxNote = readonly [ArSfxWave, number, number, number, number, number, number, number];

const C3 = 130.81, G3 = 196, A3 = 220;
const C4 = 261.63, D4 = 293.66, E4 = 329.63, G4 = 392, A4 = 440;
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880;
const C6 = 1046.5, D6 = 1174.66, E6 = 1318.51, G6 = 1567.98, A6 = 1760, C7 = 2093;

const n = (w: ArSfxWave, f0: number, f1: number, at: number, ms: number, vol: number, vib = 0, decay = 0): ArSfxNote =>
  [w, f0, f1, at, ms, vol, vib, decay];

/** Una melodía de notas iguales, una cada `step` ms. */
const run = (w: ArSfxWave, fs: readonly number[], step: number, ms: number, vol: number, decay = 1, at = 0): ArSfxNote[] =>
  fs.map((f, i) => n(w, f, f, at + i * step, ms, vol, 0, decay));

export const AR_SFX: Readonly<Record<string, readonly ArSfxNote[]>> = {
  burbuja: [n('sine', C4, C6, 0, 110, 0.8, 0, 1), n('sine', E4, E6, 140, 110, 0.7, 0, 1), n('sine', G4, G6, 260, 130, 0.8, 0, 1)],
  pompa: [n('sine', C5, C6, 0, 90, 0.9, 0, 1), n('noise', 1800, 900, 85, 60, 0.35, 0, 1), n('sine', G5, G6, 220, 150, 0.6, 0, 1)],
  chapuzon: [n('noise', 2200, 300, 0, 420, 0.7, 0, 1), n('sine', E5, C4, 0, 240, 0.6, 0, 1), n('sine', C5, C6, 330, 90, 0.4, 0, 1), n('sine', E5, E6, 450, 100, 0.35, 0, 1)],
  ola: [n('noise', 300, 1400, 0, 700, 0.5), n('noise', 1400, 250, 650, 800, 0.5, 0, 1), n('sine', C4, G4, 0, 700, 0.2, 4)],
  lluvia: [...run('sine', [C6, A5, E6, G5, D6, C6, A6, E5, G6, D5], 110, 90, 0.4), n('noise', 2400, 2400, 0, 1200, 0.18)],
  viento: [n('noise', 400, 1100, 0, 800, 0.55), n('noise', 1100, 500, 750, 700, 0.5), n('sine', G4, D5, 100, 900, 0.18, 5)],
  soplo: [n('noise', 900, 1500, 0, 320, 0.6), n('noise', 1500, 700, 300, 350, 0.45, 0, 1), n('sine', E5, A5, 320, 260, 0.25, 6)],
  trueno: [n('noise', 250, 60, 0, 1000, 0.8, 0, 1), n('sine', C3, C3, 40, 700, 0.5, 3, 1), n('tri', C4, G3, 500, 500, 0.35, 0, 1)],
  caja_musica: [...run('bell', [E6, G6, C7, A6, G6, E6, D6, C6], 180, 380, 0.5)],
  campana: [n('bell', C5, C5, 0, 1200, 0.9, 0, 1), n('bell', G5, G5, 10, 900, 0.4, 0, 1), n('bell', C5, C5, 450, 1000, 0.6, 0, 1)],
  campanilla: [...run('bell', [G6, C7, A6, C7], 120, 420, 0.5)],
  xilofono: [...run('tri', [C5, E5, G5, A5, C6, A5], 110, 220, 0.8)],
  risa_marimba: [...run('pluck', [A5, G5, E5, A5, G5, E5, C6], 100, 180, 0.8)],
  arpa_sube: [...run('pluck', [C4, E4, G4, A4, C5, E5, G5, C6], 90, 500, 0.65)],
  arpa_baja: [...run('pluck', [C6, A5, G5, E5, D5, C5, A4, C4], 95, 500, 0.65)],
  trompetilla: [n('square', C5, C5, 0, 140, 0.35), n('square', E5, E5, 160, 140, 0.35), n('square', G5, G5, 320, 380, 0.4, 7)],
  fanfarria: [...run('square', [G4, G4, G4], 110, 90, 0.35, 0), n('square', C5, C5, 340, 300, 0.4, 5), n('square', G4, G4, 660, 140, 0.35), n('square', C5, C5, 820, 700, 0.4, 6), n('tri', E5, E5, 820, 700, 0.35, 6), n('tri', G5, G5, 820, 700, 0.3, 6)],
  tachan: [n('tri', G4, G4, 0, 160, 0.7), n('square', C5, C5, 190, 620, 0.25, 6), n('tri', E5, E5, 190, 620, 0.5, 6), n('tri', G5, G5, 190, 620, 0.45, 6), n('bell', C6, C6, 190, 700, 0.3, 0, 1)],
  bocina_tren: [n('square', A4, A4, 0, 380, 0.25, 5), n('tri', E4, E4, 0, 380, 0.5, 5), n('square', A4, A4, 480, 650, 0.25, 5), n('tri', E4, E4, 480, 650, 0.5, 5), n('noise', 1200, 600, 1100, 250, 0.3, 0, 1)],
  motor: [n('saw', C3, G3, 0, 450, 0.35, 22), n('saw', G3, E4, 440, 450, 0.35, 28), n('saw', E4, C3, 880, 380, 0.3, 18, 1)],
  sirena: [n('sine', A4, A4, 0, 330, 0.6), n('sine', E5, E5, 330, 330, 0.6), n('sine', A4, A4, 660, 330, 0.6), n('sine', E5, E5, 990, 330, 0.5)],
  silbato: [n('sine', C7, C7, 0, 180, 0.45, 30), n('sine', C7, C7, 260, 420, 0.5, 30)],
  cohete: [n('noise', 200, 2600, 0, 850, 0.45), n('sine', C4, C7, 0, 850, 0.4, 9), n('noise', 2000, 500, 860, 300, 0.55, 0, 1), ...run('bell', [C7, G6, E6], 90, 300, 0.35, 1, 900)],
  muelle: [n('sine', C4, G5, 0, 180, 0.8, 18), n('sine', G5, E4, 180, 260, 0.6, 18, 1), n('sine', E4, C5, 420, 200, 0.4, 18, 1)],
  deslizar: [n('sine', C6, C4, 0, 700, 0.55, 8), n('tri', G5, G3, 60, 650, 0.35), n('sine', C4, C5, 740, 160, 0.7, 0, 1)],
  tambor: [n('sine', G3, C3, 0, 160, 1, 0, 1), n('noise', 900, 300, 0, 60, 0.4, 0, 1), n('sine', G3, C3, 240, 160, 0.9, 0, 1), n('sine', C4, G3, 420, 130, 0.7, 0, 1), n('sine', G3, C3, 600, 280, 1, 0, 1)],
  redoble: [...Array.from({ length: 14 }, (_, i) => n('noise', 700, 400, i * 55, 60, 0.25 + i * 0.025, 0, 1)), n('sine', A3, C3, 800, 300, 1, 0, 1), n('bell', C6, C6, 800, 550, 0.35, 0, 1)],
  maracas: [...Array.from({ length: 6 }, (_, i) => n('noise', 2700, 2300, i * 150, 80, i % 2 ? 0.4 : 0.6, 0, 1))],
  pasos: [n('noise', 500, 200, 0, 90, 0.7, 0, 1), n('tri', C4, A3, 0, 90, 0.6, 0, 1), n('noise', 500, 200, 260, 90, 0.6, 0, 1), n('tri', E4, C4, 260, 90, 0.6, 0, 1), n('noise', 500, 200, 520, 90, 0.7, 0, 1), n('tri', C4, A3, 520, 90, 0.6, 0, 1)],
  puerta: [n('saw', G3, D4, 0, 380, 0.22, 16), n('tri', C4, C4, 420, 120, 0.8, 0, 1), ...run('bell', [E6, G6], 110, 350, 0.4, 1, 560)],
  cofre: [n('tri', C3, C4, 0, 260, 0.7, 0, 1), n('noise', 1500, 800, 240, 70, 0.35, 0, 1), ...run('bell', [C6, E6, G6, A6, C7], 90, 450, 0.45, 1, 320)],
  moneda: [n('square', A5, A5, 0, 80, 0.3), n('square', E6, E6, 80, 320, 0.3, 0, 1), n('bell', E6, E6, 80, 380, 0.4, 0, 1)],
  ronroneo: [n('saw', 55, 55, 0, 600, 0.35, 24), n('saw', 62, 55, 650, 700, 0.4, 24), n('sine', C4, E4, 650, 450, 0.15, 5)],
  latido: [n('sine', C3, 60, 0, 140, 1, 0, 1), n('sine', A3, C3, 190, 140, 0.8, 0, 1), n('sine', C3, 60, 620, 140, 1, 0, 1), n('sine', A3, C3, 810, 140, 0.8, 0, 1)],
  beso: [n('noise', 1500, 2600, 0, 60, 0.35), n('sine', A5, E6, 30, 90, 0.7, 0, 1), ...run('bell', [G5, C6], 120, 300, 0.4, 1, 220)],
  mordisco: [n('noise', 1800, 400, 0, 90, 0.8, 0, 1), n('noise', 1600, 350, 230, 100, 0.8, 0, 1), n('sine', E4, G4, 430, 110, 0.5, 0, 1), n('sine', G4, C5, 550, 220, 0.5, 5)],
  maullido: [n('tri', E5, A5, 0, 220, 0.6, 6), n('tri', A5, D5, 220, 420, 0.65, 8), n('sine', E6, A5, 220, 400, 0.18, 8)],
  guau: [n('saw', A4, E4, 0, 130, 0.5, 0, 1), n('tri', A4, D4, 0, 150, 0.7, 0, 1), n('saw', C5, G4, 280, 150, 0.5, 0, 1), n('tri', C5, E4, 280, 180, 0.7, 0, 1)],
  pio: [n('sine', E6, A6, 0, 90, 0.6, 0, 1), n('sine', G6, E6, 130, 90, 0.5, 0, 1), n('sine', E6, C7, 320, 110, 0.6, 0, 1)],
  pajaro: [n('sine', G6, C7, 0, 100, 0.5), n('sine', C7, A6, 100, 90, 0.5, 0, 1), n('sine', G6, C7, 260, 90, 0.45), n('sine', A6, E6, 360, 200, 0.5, 14, 1)],
};
