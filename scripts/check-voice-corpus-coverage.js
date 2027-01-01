#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Gate de cobertura del corpus de voz (Fase 1 del plan de mejoras
 * ACOPROS, bloqueoDePublicacion.brechaDeProceso)
 *   node scripts/check-voice-corpus-coverage.js
 *
 * Recompila src/valeriaVoiceCorpus.ts (igual que export-voice-corpus.js) y
 * comprueba que TODA locución en es/gl/eu/en/ca tiene su asset en assets/voice/.
 * Antes de este gate, un PR podía cambiar un texto locutado, no regenerar el
 * corpus ni sintetizar los assets, y nada lo detectaba: la app seguía
 * funcionando (cae a expo-speech), los tests pasaban y el diff se veía verde.
 * Este script convierte esa disciplina humana en un chequeo de CI.
 *
 * es-DO queda fuera a propósito: se locuta con la voz del sistema y no tiene
 * (ni necesita) assets pregenerados — ver bloqueoDePublicacion.excepcionesConocidas.
 * ========================================================================== */
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ENTRY = path.join(ROOT, 'src', 'valeriaVoiceCorpus.ts');
const ASSETS_DIR = path.join(ROOT, 'assets', 'voice');
const LANGS_WITH_ASSETS = ['es', 'gl', 'eu', 'en', 'ca', 'es-DO'];

// Idiomas que aún NO se exigen si su banco no se ha sintetizado NUNCA (cero
// assets). Es la ventana de alta de una variedad nueva: el corpus `en` entra en
// una PR y sus assets llegan después, en el commit del workflow «Generate Voice
// Assets». Exigirlos antes dejaría el build de la rama en rojo sin salida —el
// `workflow_run` que lo relanza solo actúa desde la rama por defecto, y el push
// del bot no dispara workflows—. En cuanto existe UN asset del idioma, el banco
// está generado y a partir de ahí cualquier locución sin asset es un defecto
// real y bloquea igual que es/gl/eu.
//
// `ca` y `es-DO` entran por esta misma puerta: mientras no se sintetice el
// primer asset de la variedad (D1 pendiente para es-DO), no bloquean el build;
// en cuanto exista el primer `es-DO_*.m4a`, la cobertura pasa a exigirse al 100 %.
const LANGS_PENDING_FIRST_BATCH = ['en', 'ca', 'es-DO'];
// La misma ventana de alta, por FUENTE: un bloque de frases nuevo (p. ej. las de
// Lúa en el Modo aula, 29/11/2026) entra en el corpus en un push y sus audios
// llegan después, en el commit de «Generate Voice Assets». Mientras ninguna
// frase de esa fuente tenga asset, no bloquea; en cuanto exista UNA, la fuente
// entera se exige al 100 % como el resto.
const SOURCES_PENDING_FIRST_BATCH = ['aula/lua', 'ar/pegatina'];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'valeria-voice-corpus-check-'));
try {
  execSync(
    [
      'npx tsc', JSON.stringify(ENTRY),
      '--module commonjs', '--target es2020', '--moduleResolution node',
      '--esModuleInterop', '--skipLibCheck', '--outDir', JSON.stringify(tmp),
    ].join(' '),
    { cwd: ROOT, stdio: 'inherit' },
  );

  const { buildVoiceCorpus } = require(path.join(tmp, 'valeriaVoiceCorpus.js'));
  const corpus = buildVoiceCorpus();

  const files = new Set(
    fs.existsSync(ASSETS_DIR) ? fs.readdirSync(ASSETS_DIR).filter((f) => f.endsWith('.m4a')) : [],
  );

  // Un idioma «pendiente del primer lote» se exige solo si ya tiene algún asset.
  const generated = (lang) => corpus.some((e) => e.lang === lang && files.has(`${e.id}.m4a`));
  const required = LANGS_WITH_ASSETS.filter(
    (l) => !LANGS_PENDING_FIRST_BATCH.includes(l) || generated(l),
  );
  const waiting = LANGS_WITH_ASSETS.filter((l) => !required.includes(l));

  const missingByLang = {};
  let missingTotal = 0;
  const sourceGenerated = (src) => corpus.some((e) => e.source === src && files.has(`${e.id}.m4a`));
  const waitingSources = SOURCES_PENDING_FIRST_BATCH.filter((src) => !sourceGenerated(src));
  for (const src of waitingSources) {
    const n = corpus.filter((e) => e.source === src).length;
    console.log(`Aviso: ${n} locuciones de '${src}' sin sintetizar todavía (alta en curso; `
      + 'lanza «Generate Voice Assets» para hornearlas). No bloquea.');
  }
  for (const e of corpus) {
    if (!required.includes(e.lang)) continue; // es-DO: voz del sistema, sin asset
    if (waitingSources.includes(e.source)) continue;
    if (!files.has(`${e.id}.m4a`)) {
      missingByLang[e.lang] = (missingByLang[e.lang] ?? 0) + 1;
      missingTotal += 1;
    }
  }

  const relevant = corpus.filter((e) => required.includes(e.lang)).length;
  console.log(`Corpus: ${corpus.length} locuciones (${relevant} en ${required.join('/')}, con asset esperado).`);
  for (const lang of waiting) {
    const n = corpus.filter((e) => e.lang === lang).length;
    console.log(`Aviso: ${n} locuciones '${lang}' sin sintetizar todavía (alta de variedad en curso; `
      + 'lanza «Generate Voice Assets» para hornearlas). No bloquea.');
  }

  if (missingTotal > 0) {
    console.error(`\n✖ Faltan ${missingTotal} assets de voz en ${required.join('/')}:`);
    for (const [lang, n] of Object.entries(missingByLang)) console.error(`  · ${lang}: ${n} locuciones sin asset`);
    console.error(
      '\nUn cambio de texto locutado sin regenerar el corpus de voz degrada la sesión a la voz\n' +
      'del sistema (silenciosamente: la app no se rompe, solo suena peor), y en gallego y\n' +
      'euskera se pierden Celtia e ILENIA. Por eso el APK no debe empaquetarse así.\n' +
      '\n' +
      'SI ESTO FALLA EN CI JUSTO TRAS UN PUSH: es lo esperado y se arregla solo. El build y\n' +
      '"Generate Voice Assets" arrancan a la vez, así que este chequeo corre antes de que la\n' +
      'síntesis haya terminado. Cuando la síntesis acaba y commitea los assets, el propio\n' +
      'workflow relanza este build (trigger workflow_run) y entonces pasa. No hace falta\n' +
      'tocar nada: basta esperar a que "Generate Voice Assets" termine.\n' +
      '\n' +
      'SI FALLA EN LOCAL O SIGUE FALLANDO TRAS LA SÍNTESIS:\n' +
      '  1) node scripts/export-voice-corpus.js\n' +
      '  2) Lanzar el workflow "Generate Voice Assets" para cada idioma pendiente\n' +
      '     (se dispara solo al hacer push de voice-corpus.json a una rama claude/**).\n' +
      '  3) git pull (los assets los commitea el propio workflow) y reejecutar este chequeo.\n' +
      'Ver docs/plan-mejoras-acopros-logopedas.json → bloqueoDePublicacion.',
    );
    process.exit(1);
  }

  console.log(`✓ Cobertura completa: toda locución en ${required.join('/')} tiene su asset de voz.`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
