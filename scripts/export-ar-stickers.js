#!/usr/bin/env node
// El JSON real de la escena «Pegatinas vivas», para las pruebas del nativo.
//   node scripts/export-ar-stickers.js <salida.json> [es|en|ca|gl]
// La voz va vacía: el nombre del recurso solo existe dentro de la app.
const fs = require('fs');
const { load } = require('./ar-stickers-load');

const [out, lang = 'es'] = process.argv.slice(2);
if (!out || !['es', 'en', 'ca', 'gl'].includes(lang)) {
  console.error('uso: node scripts/export-ar-stickers.js <salida.json> [es|en|ca|gl]');
  process.exit(1);
}
const { buildArStickersSpec } = load('src/steam/arScenes.ts');
const { arStickerLabels } = load('src/steam/arStickerLabels.ts');
const name = lang.toUpperCase();
const t = load(`src/i18n/strings.${lang}.ts`)[name];
fs.writeFileSync(out, buildArStickersSpec(lang, {
  title: t.ar.catStickers, closeLabel: t.ar.sceneClose, markHint: t.ar.stkHint, stickers: arStickerLabels(t),
}));
console.log(`OK → ${out}`);
