// Escenas de RA sobre la mesa, una por set y por actividad Solo Lúa (10/11/2026).
// Modelo: los sets de RA de LEGO. Cámara trasera; el adulto toca la mesa y
// aparecen las PIEZAS REALES del set a escala 1:1 (arSetModels.generated.ts, de
// lua-construye), paso a paso como en su manual. Después se juega: los efectos
// de aquí (luz, ondas, flechas) van sobre la maqueta. Desde el 27/12/2026 la
// cámara reconoce las piezas con marca AprilTag y a Lúa V6: ancla el set sola,
// dice cuáles están en su sitio y confirma los pasos con `auto`. El adulto puede
// tocar la mesa y confirmar siempre.
// Unidades: metros, ejes del ancla (+x derecha, +y arriba, +z hacia la tableta).
import type { AdultText } from './types';
import { AR_TAP_ACTIVITIES, type ArAutoRule, type ArTapActivityId, type ArTapEvent } from './arActivities';
import type { UiLang } from '../valeriaUiLang';
import { a } from './worlds/retos';
import { arStickersSpec, type ArStickerLabels } from './arStickers';
import { AR_LUA_MARKS, AR_LUA_PARTS, AR_SET_COLORS, AR_SET_MODELS } from './arSetModels.generated';

export type SceneShapeKind = 'tile' | 'circle' | 'rings' | 'line' | 'flow' | 'arrow' | 'label';
export type SceneShapeStyle = 'piece' | 'ghost' | 'light' | 'warn';

export interface SceneShapeDef {
  readonly kind: SceneShapeKind;
  readonly style?: SceneShapeStyle;
  readonly pts: readonly (readonly [number, number])[];
  readonly w?: number;
  readonly d?: number;
  readonly r?: number;
  /** Altura sobre la mesa, en metros. */
  readonly y?: number;
  /** Texto fijo, en los cuatro idiomas. */
  readonly text?: AdultText;
  /** Visible al confirmar ese evento. */
  readonly after?: string;
  /** Visible solo mientras el último evento confirmado es uno de estos. */
  readonly last?: readonly string[];
}

export type ArSceneId = ArTapActivityId;

const T = {
  cosa1: a(['1', '1', '1', '1']),
  cosa2: a(['2', '2', '2', '2']),
  cosa3: a(['3', '3', '3', '3']),
  plato: a(['Plato', 'Bowl', 'Plat', 'Prato']),
  zzz: a(['z z z', 'z z z', 'z z z', 'z z z']),
  rincon: a(['Rincón', 'Corner', 'Racó', 'Recuncho']),
};

const tile = (x: number, z: number, w: number, d: number, style: SceneShapeStyle, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'tile', style, pts: [[x, z]], w, d, ...extra });
const circle = (x: number, z: number, r: number, style: SceneShapeStyle, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'circle', style, pts: [[x, z]], r, ...extra });
const rings = (x: number, z: number, r: number, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'rings', style: 'light', pts: [[x, z]], r, ...extra });
const flow = (pts: readonly (readonly [number, number])[], extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'flow', style: 'light', pts, ...extra });
const line = (pts: readonly (readonly [number, number])[], style: SceneShapeStyle, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'line', style, pts, ...extra });
const arrow = (from: readonly [number, number], to: readonly [number, number], style: SceneShapeStyle, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'arrow', style, pts: [from, to], ...extra });
const label = (x: number, z: number, text: AdultText, extra: Partial<SceneShapeDef> = {}): SceneShapeDef =>
  ({ kind: 'label', pts: [[x, z]], text, ...extra });

// Lo que se ve al jugar en Solo Lúa. En los sets sale de las piezas de cada momento (setShapes).
const LUA_SCENES: Readonly<Partial<Record<ArSceneId, readonly SceneShapeDef[]>>> = {
  // L02–L05 · Solo Lúa: el muñeco en el centro, mirando a la tableta.
  L02: [
    circle(-0.18, -0.06, 0.03, 'ghost', { text: T.cosa1 }),
    circle(0, -0.2, 0.03, 'ghost', { text: T.cosa2 }),
    circle(0.18, -0.06, 0.03, 'ghost', { text: T.cosa3 }),
    arrow([0.06, 0.12], [-0.06, 0.12], 'light', { last: ['L02.GIRA'] }),
    flow([[0, -0.09], [0, -0.17]], { last: ['L02.ALINEA'] }),
    rings(0, 0, 0.11, { after: 'L02.FIN' }),
  ],
  L03: [
    circle(0.18, 0.08, 0.04, 'ghost', { text: T.plato }),
    rings(0, 0, 0.1, { last: ['L03.ANTOJO'] }),
    flow([[0.18, 0.08], [0.05, 0.08]], { y: 0.05, last: ['L03.ENTREGA'] }),
    circle(0.18, 0.08, 0.04, 'light', { after: 'L03.ENTREGA' }),
    rings(0, 0, 0.12, { last: ['L03.GRACIAS'] }),
  ],
  L04: [
    label(0.1, -0.05, T.zzz, { y: 0.22, last: ['L04.DORMIDA', 'L04.CALMA'] }),
    rings(0, 0, 0.09, { last: ['L04.CALMA'] }),
    rings(0, 0, 0.12, { last: ['L04.DESPIERTA'] }),
  ],
  L05: [
    tile(0.13, -0.22, 0.08, 0.08, 'ghost', { text: T.rincon }),
    arrow([-0.24, 0.14], [-0.1, 0.06], 'light', { y: 0.1, last: ['L05.MANO_LENTA'] }),
    arrow([-0.24, 0.14], [-0.1, 0.06], 'warn', { y: 0.1, last: ['L05.MANO_RAPIDA'] }),
    flow([[0.06, -0.06], [0.16, -0.17]], { last: ['L05.RINCON'] }),
    tile(0.13, -0.22, 0.08, 0.08, 'light', { after: 'L05.RINCON' }),
  ],
};

const bare = (code: string) => code.replace(/-[GP]$/, '');

/** Aros sobre las piezas de un momento; con dos clases de pieza, corriente de la primera a la segunda. */
function setShapes(id: ArSceneId, events: readonly ArTapEvent[]): SceneShapeDef[] {
  const pieces = AR_SET_MODELS[id].steps.at(-1)!.pieces;
  const find = (on: string) => {
    const [code, side] = on.split('@');
    return pieces.filter((p) => bare(p.code) === code && (!side || (side === 'R') === (p.p[0] > 0)));
  };
  return events.flatMap((ev) => {
    const groups = (ev.on ?? []).map(find).filter((g) => g.length);
    const out = groups.flat().map((p) => rings(p.p[0], p.p[2], 0.045, { y: p.p[1] + 0.03, last: [ev.id] }));
    if (groups.length === 2 && ev.on!.every((c) => !c.includes('@'))) {
      const [f, g] = groups.map((q) => q[0].p);
      out.push(flow([[f[0], f[2]], [g[0], g[2]]], { y: Math.max(f[1], g[1]) + 0.03, last: [ev.id] }));
    }
    return out;
  });
}

const eventsOf = (id: ArSceneId) => AR_TAP_ACTIVITIES.find((x) => x.id === id)!.events;

/** Formas de una escena, con los identificadores de evento que las encienden. */
export const arSceneShapes = (id: ArSceneId): readonly SceneShapeDef[] => LUA_SCENES[id] ?? setShapes(id, eventsOf(id));

/** Marcas de cada pieza que nombra una regla. */
export function autoRuleMarks(id: ArSceneId, rule: ArAutoRule) {
  const ids = (codes: readonly string[] = []) => codes.flatMap((c) => (c === 'LUA'
    ? AR_LUA_MARKS : (AR_SET_MODELS[id]?.marks ?? []).filter((m) => bare(m.code) === c)).map((m) => m.id));
  return { kind: rule.kind, a: ids(rule.a), b: ids(rule.b), mm: rule.mm ?? 60, flat: rule.flat ?? 0 };
}

/** Marca → [número, lado en mm, set]. Todas: la cámara también dice si hay otro set delante. */
const OWNERS = [
  ...AR_LUA_MARKS.map((m) => [m.id, m.mm, 'LUA'] as const),
  ...Object.entries(AR_SET_MODELS).flatMap(([s, d]) => d.marks.map((m) => [m.id, m.mm, s] as const)),
];

export interface ArSceneEventInput {
  readonly id: string;
  readonly label: string;
  readonly prompt: string;
  /** Nombre de la cara de Lúa, vacío si la modalidad no lleva Lúa. */
  readonly face: string;
}

export interface ArSceneTexts {
  readonly title: string;
  readonly placeHint: string;
  readonly searchHint: string;
  readonly closeLabel: string;
  readonly replaceLabel: string;
  readonly luaPrefix: string;
  readonly playLabel: string;
  readonly hideLabel: string;
  readonly showLabel: string;
  /** Rótulo del botón de cada paso de montaje («Paso 1»…). */
  readonly stepLabel: (n: number) => string;
  /** Indicación de un paso: recibe los códigos de las piezas nuevas. */
  readonly stepHint: (n: number, total: number, pieces: string) => string;
  /** Indicación de las actividades Solo Lúa (un único paso: poner a Lúa). */
  readonly luaHint: string;
  /** Marcas: indicación de «¿Qué set es?», recuento, Lúa a la vista y botón de abrir. */
  readonly markHint: string;
  readonly seenLabel: string;
  readonly luaSeenLabel: string;
  readonly openLabel: string;
  /** Rótulos de las pegatinas vivas del set. */
  readonly stickers?: ArStickerLabels;
}

const rgbOf = (c: string) => AR_SET_COLORS[c] ?? AR_SET_COLORS.blanco;
const LUA_PARTS = AR_LUA_PARTS.map((p) => ({ m: p.m, rgb: rgbOf(p.c) }));

/** Pasos de montaje del set con sus piezas reales; Solo Lúa: el muñeco en el centro. */
function buildModel(id: ArSceneId, texts: ArSceneTexts) {
  const set = AR_SET_MODELS[id];
  if (!set) {
    return {
      luaParts: LUA_PARTS,
      steps: [{ label: texts.stepLabel(1), hint: texts.luaHint, pieces: [], arrows: [], lua: [{ p: [0, 0, 0], r: 0 }] }],
    };
  }
  return {
    luaParts: LUA_PARTS,
    steps: set.steps.map((st, i) => ({
      label: texts.stepLabel(i + 1),
      hint: texts.stepHint(i + 1, set.steps.length, [...new Set(st.pieces.filter((pc) => !pc.placed).map((pc) => pc.code))].join(' · ')),
      pieces: st.pieces.map((pc) => ({ m: pc.m, rgb: rgbOf(pc.c), p: pc.p, placed: pc.placed, i: pc.i })),
      arrows: st.arrows,
      lua: st.lua,
    })),
  };
}

/** Lo que necesita la cámara para reconocer: marcas de todos los sets y sus nombres. */
const recognition = (lang: UiLang) => ({
  owners: OWNERS,
  names: Object.fromEntries(AR_TAP_ACTIVITIES.map((x) => [x.id, x.title[lang]])),
});

/** JSON que lee ValeriaArSceneActivity. Una sola fuente: esta tabla y los modelos generados. */
export function buildArSceneSpec(id: ArSceneId, lang: UiLang, texts: ArSceneTexts, events: readonly ArSceneEventInput[]): string {
  const shapes = arSceneShapes(id).map((s) => ({
    kind: s.kind,
    style: s.style ?? 'piece',
    pts: s.pts.map((p) => [p[0], p[1]]),
    w: s.w ?? 0,
    d: s.d ?? 0,
    r: s.r ?? 0,
    y: s.y ?? 0,
    text: s.text ? s.text[lang] : '',
    ...(s.after ? { after: s.after } : {}),
    ...(s.last ? { last: [...s.last] } : {}),
  }));
  const { stepLabel, stepHint, luaHint, stickers, ...plain } = texts;
  const rules = new Map(eventsOf(id).map((e) => [e.id, e.auto]));
  return JSON.stringify({
    ...plain,
    id,
    events: events.map((e) => { const r = rules.get(e.id); return r ? { ...e, auto: autoRuleMarks(id, r) } : e; }),
    shapes,
    model: buildModel(id, texts),
    marks: AR_SET_MODELS[id]?.marks ?? [],
    luaMarks: AR_LUA_MARKS,
    ...recognition(lang),
    // Las pegatinas del set reaccionan solas al taparlas; Lúa sola no tiene.
    ...(AR_SET_MODELS[id] ? { stickers: arStickersSpec(id, lang, stickers) } : {}),
  });
}

/** Escena «¿Qué set es?»: sin nada que colocar; se cierra sola al reconocer uno. */
export function buildArFindSpec(lang: UiLang, texts: Pick<ArSceneTexts, 'title' | 'closeLabel' | 'markHint'>): string {
  return JSON.stringify({ ...texts, find: true, events: [], shapes: [], ...recognition(lang) });
}

/** Escena «Pegatinas vivas»: sin set ni ancla, vale cualquier marca. */
export function buildArStickersSpec(lang: UiLang, texts: Pick<ArSceneTexts, 'title' | 'closeLabel' | 'markHint' | 'stickers'>): string {
  const { stickers, ...plain } = texts;
  return JSON.stringify({
    ...plain, events: [], shapes: [], luaMarks: AR_LUA_MARKS, ...recognition(lang),
    stickers: arStickersSpec('TODAS', lang, stickers),
  });
}
