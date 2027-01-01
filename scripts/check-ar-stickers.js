#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Pegatinas vivas de la RA
 *   node scripts/check-ar-stickers.js
 * Las 73 marcas de los sets tienen su reacción, y cada reacción usa dibujos,
 * colores, animaciones, efectos y caras que de verdad existen.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const { ROOT, load } = require('./ar-stickers-load');

const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const fails = [];
const fail = (m) => fails.push(m);

const { AR_STICKERS, AR_STICKER_WORDS } = load('src/steam/arStickers.ts');
const { AR_SFX } = load('src/steam/arSfx.ts');
const { AR_SET_MODELS } = load('src/steam/arSetModels.generated.ts');
const { PICTOS, PICTO_KEYS, PIXEL_PALETTE } = load('src/ValeriaPixelArt.ts');
const { LUA_OFFICIAL_FACES } = load('src/steam/engine/LuaLink.ts');

// 1 · Las mismas marcas que lleva lua-construye: ni una menos ni una de más.
const marks = Object.entries(JSON.parse(read('docs/marcas-ra/marcas.json')).sets)
  .flatMap(([set, d]) => d.marcas.map((m) => [m.id, set]));
const byId = new Map(AR_STICKERS.map((s) => [s.id, s]));
if (byId.size !== AR_STICKERS.length) fail('Hay ids de pegatina repetidos.');
for (const [id, set] of marks) {
  const s = byId.get(id);
  if (!s) fail(`Marca ${id} (${set}) sin pegatina.`);
  else if (s.set !== set) fail(`Pegatina ${id}: el modelo dice ${s.set || 'ningún set'} y marcas.json ${set}.`);
  else if (!AR_SET_MODELS[set]?.marks.some((m) => m.id === id && m.mm === s.mm)) fail(`Pegatina ${id}: lado ${s.mm} mm distinto del modelo.`);
}
const known = new Set(marks.map(([id]) => id));
for (const s of AR_STICKERS) if (!known.has(s.id)) fail(`Pegatina ${s.id}: no es una marca de ningún set.`);

// 2 · El vocabulario de anim y parts es el del Kotlin.
const kt = read('android-native/valeria-ar/src/main/java/eu/futureforkids/valeria/ar/stickers/StickerShow.kt');
const names = (v) => {
  const m = kt.match(new RegExp(`val ${v}\\b[^=]*=\\s*listOf\\(([^)]*)\\)`));
  if (!m) { fail(`StickerShow.kt: no encuentro ShowNames.${v}.`); return []; }
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
const ANIMS = names('ANIMS');
const PARTS = names('PARTS');

// 3 · Cada pegatina.
const faces = new Set(LUA_OFFICIAL_FACES.map((f) => f.id));
const SAD = /cara-triste|cara-enojada|cara-asustada/;
const perSet = new Set();
const triples = new Map();
const usedSfx = new Set();
for (const s of AR_STICKERS) {
  const tag = `Pegatina ${s.id}`;
  const rows = PICTOS[s.picto];
  if (!PICTO_KEYS.includes(s.picto) || !rows) fail(`${tag}: pictograma «${s.picto}» inexistente.`);
  else {
    if (rows.length !== 24 || rows.some((r) => r.length !== 24)) fail(`${tag}: «${s.picto}» no es de 24×24.`);
    for (const c of new Set(rows.join(''))) if (c !== '.' && c !== ' ' && !PIXEL_PALETTE[c]) fail(`${tag}: color «${c}» fuera de la paleta.`);
  }
  if (SAD.test(s.picto) || s.face === 'no_coincide') fail(`${tag}: nada triste ni de castigo.`);
  if (perSet.has(`${s.set}/${s.picto}`)) fail(`${tag}: «${s.picto}» se repite dentro de ${s.set}.`);
  perSet.add(`${s.set}/${s.picto}`);
  const words = AR_STICKER_WORDS[s.picto];
  if (!words || words.length !== 4 || words.some((w) => !w || !w.trim())) fail(`${tag}: falta la palabra en algún idioma.`);
  if (!faces.has(s.face)) fail(`${tag}: cara «${s.face}» no está en LUA_OFFICIAL_FACES.`);
  else if (!fs.existsSync(path.join(ROOT, `android-native/valeria-ar/src/main/assets/caras/${s.face}.png`))) {
    fail(`${tag}: falta assets/caras/${s.face}.png.`);
  }
  if (s.shows.length !== 2) fail(`${tag}: tiene que llevar dos reacciones.`);
  else if (JSON.stringify(s.shows[0]) === JSON.stringify(s.shows[1])) fail(`${tag}: las dos reacciones son iguales.`);
  for (const sh of s.shows) {
    if (!ANIMS.includes(sh.anim)) fail(`${tag}: animación «${sh.anim}» desconocida.`);
    if (!PARTS.includes(sh.parts)) fail(`${tag}: partículas «${sh.parts}» desconocidas.`);
    if (!AR_SFX[sh.sfx]) fail(`${tag}: efecto «${sh.sfx}» inexistente.`);
    usedSfx.add(sh.sfx);
    const k = `${s.picto} + ${sh.anim} + ${sh.sfx}`;
    if (triples.has(k)) fail(`${tag}: misma reacción que la ${triples.get(k)} (${k}).`);
    triples.set(k, s.id);
  }
}

// 4 · Los efectos.
const WAVES = ['sine', 'tri', 'square', 'saw', 'noise', 'bell', 'pluck'];
const n = Object.keys(AR_SFX).length;
if (n < 30 || n > 40) fail(`Hay ${n} efectos y tienen que ser entre 30 y 40.`);
for (const [name, notes] of Object.entries(AR_SFX)) {
  if (!usedSfx.has(name)) fail(`Efecto «${name}» sin usar.`);
  let end = 0;
  for (const note of notes) {
    const [wave, f0, f1, at, ms, vol, vib, decay] = note;
    if (note.length !== 8 || !WAVES.includes(wave)) fail(`Efecto «${name}»: nota mal formada.`);
    if (!(f0 > 0 && f1 > 0 && Math.max(f0, f1) <= 3000)) fail(`Efecto «${name}»: frecuencia ${f0}→${f1} Hz fuera de 0–3000.`);
    if (!(at >= 0 && ms > 0 && vol > 0 && vol <= 1 && vib >= 0 && decay >= 0 && decay <= 1)) fail(`Efecto «${name}»: valores fuera de rango.`);
    end = Math.max(end, at + ms);
  }
  if (end < 350 || end > 1800) fail(`Efecto «${name}»: dura ${end} ms (350–1800).`);
}

if (fails.length) {
  console.error(`✗ check-ar-stickers: ${fails.length} fallo(s)`);
  for (const f of fails) console.error(`  · ${f}`);
  process.exit(1);
}
console.log(`✓ Pegatinas vivas: ${AR_STICKERS.length} marcas, ${new Set(AR_STICKERS.map((s) => s.picto)).size} dibujos, ${n} efectos.`);
