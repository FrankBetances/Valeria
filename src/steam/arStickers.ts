// Pegatinas vivas: las 73 marcas AprilTag de los sets y lo que salta de cada una.
// La reacción sale de la pieza y de la historia de su set. Lo vigila
// scripts/check-ar-stickers.js. Puro (sin react-native): lo cargan los gates y el
// export; la voz la enchufa arStickerVoice.ts.
import type { UiLang } from '../valeriaUiLang';
import { PICTOS, PIXEL_PALETTE } from '../ValeriaPixelArt';
import { AR_SET_MODELS } from './arSetModels.generated';
import { AR_SFX, type ArSfxNote } from './arSfx';

/** [es, en, ca, gl]: el nombre de lo que se ve en el dibujo. */
export const AR_STICKER_WORDS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  casa: ['Casa', 'House', 'Casa', 'Casa'],
  huella: ['Huella', 'Paw print', 'Petjada', 'Pegada'],
  coche: ['Coche', 'Car', 'Cotxe', 'Coche'],
  zapato: ['Zapato', 'Shoe', 'Sabata', 'Zapato'],
  gato: ['Gato', 'Cat', 'Gat', 'Gato'],
  moto: ['Moto', 'Motorbike', 'Moto', 'Moto'],
  pez: ['Pez', 'Fish', 'Peix', 'Peixe'],
  flor: ['Flor', 'Flower', 'Flor', 'Flor'],
  tren: ['Tren', 'Train', 'Tren', 'Tren'],
  tambora: ['Tambor', 'Drum', 'Tambor', 'Tambor'],
  maracas: ['Maracas', 'Maracas', 'Maraques', 'Maracas'],
  pelota: ['Pelota', 'Ball', 'Pilota', 'Pelota'],
  montana: ['Montaña', 'Mountain', 'Muntanya', 'Montaña'],
  tobogan: ['Tobogán', 'Slide', 'Tobogan', 'Tobogán'],
  rueda: ['Rueda', 'Wheel', 'Roda', 'Roda'],
  estrella: ['Estrella', 'Star', 'Estrella', 'Estrela'],
  caracol: ['Caracol', 'Snail', 'Cargol', 'Caracol'],
  torta: ['Tarta', 'Cake', 'Pastís', 'Torta'],
  fuego: ['Fuego', 'Fire', 'Foc', 'Lume'],
  soplar: ['Soplar', 'Blow', 'Bufar', 'Soprar'],
  globo: ['Globo', 'Balloon', 'Globus', 'Globo'],
  barco: ['Barco', 'Boat', 'Vaixell', 'Barco'],
  'caja-cerrada': ['Regalo', 'Present', 'Regal', 'Agasallo'],
  'caja-abierta': ['Caja', 'Box', 'Caixa', 'Caixa'],
  concha: ['Concha', 'Shell', 'Petxina', 'Cuncha'],
  semilla: ['Semilla', 'Seed', 'Llavor', 'Semente'],
  manzana: ['Manzana', 'Apple', 'Poma', 'Mazá'],
  libro: ['Libro', 'Book', 'Llibre', 'Libro'],
  banera: ['Bañera', 'Bathtub', 'Banyera', 'Bañeira'],
  pan: ['Pan', 'Bread', 'Pa', 'Pan'],
  silla: ['Silla', 'Chair', 'Cadira', 'Cadeira'],
  plato: ['Plato', 'Plate', 'Plat', 'Prato'],
  pijama: ['Pijama', 'Pyjamas', 'Pijama', 'Pixama'],
  luna: ['Luna', 'Moon', 'Lluna', 'Lúa'],
  llave: ['Llave', 'Key', 'Clau', 'Chave'],
  parar: ['Parar', 'Stop', 'Parar', 'Parar'],
  camion: ['Camión', 'Truck', 'Camió', 'Camión'],
  pollito: ['Pollito', 'Chick', 'Pollet', 'Pitiño'],
  gota: ['Gota', 'Drop', 'Gota', 'Gota'],
  abrazo: ['Corazón', 'Heart', 'Cor', 'Corazón'],
  cama: ['Cama', 'Bed', 'Llit', 'Cama'],
  perro: ['Perro', 'Dog', 'Gos', 'Can'],
  oso: ['Oso', 'Bear', 'Ós', 'Oso'],
  playa: ['Playa', 'Beach', 'Platja', 'Praia'],
  sol: ['Sol', 'Sun', 'Sol', 'Sol'],
  arbol: ['Árbol', 'Tree', 'Arbre', 'Árbore'],
  rata: ['Ratón', 'Mouse', 'Ratolí', 'Rato'],
  tienda: ['Tienda', 'Shop', 'Botiga', 'Tenda'],
  boca: ['Boca', 'Mouth', 'Boca', 'Boca'],
  platano: ['Plátano', 'Banana', 'Plàtan', 'Plátano'],
  fresa: ['Fresa', 'Strawberry', 'Maduixa', 'Amorodo'],
  cesta: ['Cesta', 'Basket', 'Cistella', 'Cesta'],
  queso: ['Queso', 'Cheese', 'Formatge', 'Queixo'],
  palma: ['Palmera', 'Palm tree', 'Palmera', 'Palmeira'],
  nube: ['Nube', 'Cloud', 'Núvol', 'Nube'],
};

export interface ArStickerShow { readonly anim: string; readonly parts: string; readonly sfx: string }
export interface ArSticker {
  readonly id: number;
  readonly set: string;
  /** Pieza de lua-construye que lleva la marca. */
  readonly code: string;
  readonly mm: number;
  readonly picto: string;
  /** Id de cara de LUA_OFFICIAL_FACES. */
  readonly face: string;
  /** Rotan en cada visita. */
  readonly shows: readonly [ArStickerShow, ArStickerShow];
}

const show = (s: string): ArStickerShow => {
  const [anim, parts, sfx] = s.split(' ');
  return { anim, parts, sfx };
};

// id · dibujo · cara · dos reacciones «anim parts sfx»
type Row = readonly [number, string, string, string, string];
const ROWS: readonly Row[] = [
  // S0 · la casita con orejas y la pata de Lúa
  [20, 'casa', 'alegria', 'abre corazones puerta', 'salta estrellas tachan'],
  [21, 'huella', 'ronroneo', 'late corazones ronroneo', 'salta chispas pasos'],
  // S1 · el camino al parque, con dos puertas sorpresa y un túnel
  [40, 'coche', 'alegria', 'corre humo motor', 'salta chispas trompetilla'],
  [41, 'zapato', 'animo', 'corre hojas pasos', 'rebota chispas muelle'],
  [42, 'gato', 'diversion', 'gira estrellas risa_marimba', 'salta notas maullido'],
  [43, 'moto', 'diversion', 'gira humo motor', 'corre chispas trompetilla'],
  [44, 'pez', 'diversion', 'abre burbujas tachan', 'nada gotas burbuja'],
  [45, 'flor', 'inspiracion', 'abre hojas arpa_sube', 'crece corazones campanilla'],
  [46, 'tren', 'impulso', 'corre humo bocina_tren', 'cohete notas cohete'],
  // S2 · el tronco tambor y la campana
  [60, 'tambora', 'celebrando', 'rebota notas tambor', 'baila confeti redoble'],
  [61, 'maracas', 'alegria', 'tiembla notas maracas', 'gira chispas campanilla'],
  // S3 · Ovillo baja la montaña
  [80, 'pelota', 'animo', 'rebota estrellas muelle', 'salta chispas pompa'],
  [81, 'montana', 'esperanza', 'crece nieve arpa_sube', 'baila estrellas deslizar'],
  [82, 'tobogan', 'diversion', 'cae chispas deslizar', 'salta confeti arpa_baja'],
  [83, 'rueda', 'animo', 'gira chispas muelle', 'rebota estrellas xilofono'],
  [84, 'estrella', 'celebrando', 'fiesta confeti fanfarria', 'salta estrellas campana'],
  [85, 'caracol', 'calma', 'tiembla estrellas pasos', 'gira burbujas pompa'],
  // S4 · el cumpleaños y el soplo
  [100, 'torta', 'celebrando', 'fiesta confeti caja_musica', 'late corazones tachan'],
  [101, 'fuego', 'inspiracion', 'sopla chispas soplo', 'tiembla humo viento'],
  [102, 'soplar', 'calma', 'sopla hojas viento', 'gira arcoiris soplo'],
  [103, 'globo', 'esperanza', 'vuela estrellas soplo', 'salta arcoiris arpa_sube'],
  // S5 · el barco y los tesoros que no pesan lo que parece
  [120, 'barco', 'tranquilidad', 'baila gotas ola', 'nada burbujas trompetilla'],
  [121, 'caja-cerrada', 'animo', 'tiembla chispas redoble', 'abre estrellas cofre'],
  [122, 'llave', 'orgullo', 'vuela chispas cofre', 'baila estrellas moneda'],
  [123, 'concha', 'tranquilidad', 'nada burbujas burbuja', 'gira estrellas caja_musica'],
  // S6 · el huerto y la merienda
  [140, 'semilla', 'esperanza', 'crece hojas arpa_sube', 'crece gotas lluvia'],
  [141, 'manzana', 'comiendo', 'rebota corazones mordisco', 'tiembla estrellas ronroneo'],
  // S7 · la casa y sus rutinas
  [160, 'libro', 'inspiracion', 'abre estrellas caja_musica', 'vuela notas campanilla'],
  [161, 'banera', 'diversion', 'nada burbujas burbuja', 'salta gotas chapuzon'],
  [162, 'gato', 'ronroneo', 'late corazones ronroneo', 'abraza estrellas maullido'],
  [163, 'pan', 'antojo', 'crece humo campana', 'rebota chispas mordisco'],
  [164, 'silla', 'alegria', 'gira chispas muelle', 'salta notas xilofono'],
  [165, 'plato', 'antojo', 'rebota cubitos xilofono', 'gira corazones campanilla'],
  [166, 'pijama', 'tranquilidad', 'baila estrellas caja_musica', 'abraza corazones arpa_baja'],
  [167, 'luna', 'dormida', 'late estrellas caja_musica', 'vuela estrellas arpa_baja'],
  // S8 · la estación de pistas
  [180, 'huella', 'animo', 'salta estrellas tachan', 'corre chispas pasos'],
  [181, 'llave', 'orgullo', 'gira chispas puerta', 'salta estrellas moneda'],
  [182, 'coche', 'alegria', 'corre chispas trompetilla', 'tiembla humo motor'],
  [183, 'parar', 'atenta', 'tiembla chispas silbato', 'salta confeti campana'],
  // S9 · los bomberos y Pío en el árbol
  [200, 'camion', 'animo', 'corre chispas sirena', 'tiembla humo motor'],
  [201, 'rueda', 'animo', 'gira estrellas sirena', 'rebota notas campana'],
  [202, 'pollito', 'gratitud', 'salta corazones pio', 'vuela hojas pajaro'],
  [203, 'gota', 'diversion', 'cae gotas chapuzon', 'rebota burbujas pompa'],
  [204, 'casa', 'tranquilidad', 'late corazones campana', 'crece estrellas tachan'],
  // S10 · la clínica: quien juega es quien cura
  [220, 'abrazo', 'amor', 'late corazones latido', 'crece corazones arpa_sube'],
  [221, 'cama', 'calma', 'rebota estrellas muelle', 'late estrellas caja_musica'],
  [222, 'rueda', 'animo', 'gira humo motor', 'rebota chispas sirena'],
  [223, 'perro', 'amor', 'salta corazones guau', 'corre hojas pasos'],
  [224, 'gato', 'gratitud', 'cae chispas deslizar', 'abraza corazones beso'],
  [225, 'caja-abierta', 'esperanza', 'abre corazones campanilla', 'salta estrellas pompa'],
  [226, 'oso', 'amor', 'abraza corazones latido', 'baila notas caja_musica'],
  // S11 · el tren de las palabras
  [240, 'tren', 'alegria', 'crece humo bocina_tren', 'corre notas silbato'],
  [241, 'caja-abierta', 'diversion', 'abre confeti tachan', 'salta estrellas cofre'],
  [242, 'playa', 'celebrando', 'baila gotas ola', 'crece arcoiris arpa_sube'],
  [243, 'casa', 'alegria', 'salta corazones puerta', 'rebota notas xilofono'],
  [244, 'parar', 'atenta', 'cae chispas campana', 'rebota estrellas trompetilla'],
  // S12 · el teatro de sombras
  [260, 'estrella', 'inspiracion', 'abre estrellas redoble', 'gira confeti tachan'],
  [261, 'sol', 'alegria', 'crece arcoiris arpa_sube', 'gira chispas campanilla'],
  [262, 'arbol', 'tranquilidad', 'crece hojas pajaro', 'tiembla hojas viento'],
  [263, 'gato', 'orgullo', 'baila notas maullido', 'abraza corazones ronroneo'],
  [264, 'rata', 'diversion', 'salta confeti risa_marimba', 'corre chispas pio'],
  // S13 · el mercado y la cocina
  [280, 'tienda', 'alegria', 'abre notas campanilla', 'fiesta confeti trompetilla'],
  [281, 'boca', 'comiendo', 'abre corazones mordisco', 'late estrellas ronroneo'],
  [282, 'manzana', 'animo', 'rebota chispas muelle', 'gira hojas xilofono'],
  [283, 'platano', 'diversion', 'baila notas risa_marimba', 'salta estrellas deslizar'],
  [284, 'fresa', 'antojo', 'rebota corazones pompa', 'crece chispas arpa_sube'],
  [285, 'cesta', 'orgullo', 'tiembla cubitos moneda', 'salta hojas campanilla'],
  [286, 'pan', 'comiendo', 'baila estrellas tambor', 'cae chispas pompa'],
  [287, 'queso', 'antojo', 'salta estrellas tachan', 'gira corazones risa_marimba'],
  // S14 · la isla del tesoro
  [300, 'palma', 'inspiracion', 'baila hojas pajaro', 'crece arcoiris ola'],
  [301, 'barco', 'animo', 'nada gotas ola', 'rebota burbujas chapuzon'],
  [302, 'nube', 'tranquilidad', 'vuela arcoiris viento', 'cae gotas trueno'],
  [303, 'caja-abierta', 'exito', 'abre chispas cofre', 'fiesta estrellas fanfarria'],
];

const MARKS = new Map(Object.entries(AR_SET_MODELS).flatMap(([set, d]) => d.marks.map((m) => [m.id, { set, code: m.code, mm: m.mm }] as const)));

export const AR_STICKERS: readonly ArSticker[] = ROWS.map(([id, picto, face, one, two]) => ({
  id, picto, face, shows: [show(one), show(two)],
  ...(MARKS.get(id) ?? { set: '', code: '', mm: 0 }),
}));

export const arSticker = (id: number): ArSticker | undefined => AR_STICKERS.find((s) => s.id === id);

const LANGS: readonly UiLang[] = ['es', 'en', 'ca', 'gl'];
export const arStickerWord = (picto: string, lang: UiLang): string => AR_STICKER_WORDS[picto]?.[LANGS.indexOf(lang)] ?? '';

export interface ArStickerLabels {
  readonly hint: string;
  /** Con {n} y {m}: los rellena el nativo. */
  readonly found: string;
  readonly all: string;
  readonly mute: string;
  readonly unmute: string;
  readonly again: string;
}

let voiceUri: (word: string, lang: UiLang) => string = () => '';
/** La pantalla enchufa aquí la locución empaquetada (arStickerVoice.ts). */
export const setArStickerVoice = (f: typeof voiceUri): void => { voiceUri = f; };

/** El objeto `stickers` de la escena: todas, o las de un set. */
export function arStickersSpec(scope: string, lang: UiLang, labels?: ArStickerLabels) {
  const list = AR_STICKERS.filter((s) => scope === 'TODAS' || s.set === scope);
  const pictos: Record<string, readonly string[]> = {};
  const palette: Record<string, string> = {};
  const sfx: Record<string, readonly ArSfxNote[]> = {};
  // La fiesta al descubrirlas todas suena siempre igual.
  sfx.fanfarria = AR_SFX.fanfarria;
  for (const s of list) {
    const rows = (PICTOS as Readonly<Record<string, readonly string[]>>)[s.picto];
    pictos[s.picto] = rows;
    for (const c of rows.join('')) if (PIXEL_PALETTE[c]) palette[c] = PIXEL_PALETTE[c];
    for (const sh of s.shows) sfx[sh.sfx] = AR_SFX[sh.sfx];
  }
  return {
    free: scope === 'TODAS',
    items: list.map((s) => {
      const word = arStickerWord(s.picto, lang);
      return { id: s.id, mm: s.mm, picto: s.picto, word, voice: voiceUri(word, lang), face: s.face, shows: s.shows };
    }),
    pictos, palette, sfx,
    ...(labels ? { labels } : {}),
  };
}
