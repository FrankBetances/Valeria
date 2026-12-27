#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Mundos de Construye con Lúa, S0–S14
 *   node scripts/check-steam-manifests.js
 *
 * Falla si un mundo rompe validator.ts (adult_tap en todo evento, luz y
 * háptico apagados en turno verbal o error, cinco retos en la escalera I1–I5,
 * eventos que existen, AdultText es/en/ca/gl); si sus momentos no son los de
 * la escena de RA del mismo set o queda alguno sin reto; si un cuento, una
 * canción o un juego enlazado no existe en alguna lengua; si el estabilizador
 * de la cámara confirma con menos fotogramas de los suyos o con la mano
 * delante; si una expresión de Lúa no cae en las 28 caras de protocol.json v1,
 * o si un texto usa el vocabulario vetado (§7.2).
 * ========================================================================== */
const path = require('path');
const fs = require('fs');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const UB = '(?:(?<![\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_])|(?<=[\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_]))';
function uRe(re) {
  return new RegExp(re.source.replace(/\\b/g, UB), re.flags.includes('u') ? re.flags : `${re.flags}u`);
}

/** Misma lista que scripts/check-regulatory-vocabulary.js. */
const RULES = [
  {
    id: 'tratamiento',
    re: uRe(/\b(tratamientos?|tratamentos?|tractaments?|treatments?)\b/gi),
    gdpr: true,
  },
  { id: 'terapia', re: uRe(/\b(terapias?|teràpies?|therap(?:y|ies))\b/gi) },
  { id: 'rehabilitacion', re: uRe(/\brehabilitaci[oó]n?s?\b|\brehabilitations?\b/gi) },
  {
    id: 'prescripcion',
    re: uRe(/\b(prescripci[oó]n?s?|prescrici[oó]n?s?|prescriptions?|prescribir|prescriure|prescribe[ds]?|prescribing|prescrit(?:o|a|os|as|s|es)?|prescriptor(?:es)?|prescritor(?:es)?|pautar|pautad[oa]s?|pautats?)\b/gi),
  },
  { id: 'paciente', re: uRe(/\b(pacientes?|pacients?|patients?)\b/gi) },
  { id: 'desensibilizacion', re: uRe(/\b(desensibilizaci[oó]n(?:es)?|desensibilitzaci[oó]|desensitiz\w*)\b/gi) },
  { id: 'SOR', re: uRe(/\bSOR\b/g) },
  { id: 'diagnostico', re: uRe(/\b(diagn[oóò]sti\w*|diagnos\w*)\b/gi) },
  { id: 'evaluacion-clinica', re: uRe(/evaluaci[oó]n cl[ií]nica|avaluaci[oó] cl[ií]nica|clinical evaluation/gi) },
  { id: 'PRT', re: uRe(/\bPRT\b/g) },
  { id: 'TCC', re: uRe(/\bTCC\b/g) },
  { id: 'CBT', re: uRe(/\bCBT\b/g) },
  { id: 'cierre-velar', re: uRe(/cierre velar|tancament velar|velar closure/gi) },
  { id: 'estresor', re: uRe(/\b(estresor(?:es)?|estresorea|estressors?|stressors?)\b/gi) },
  { id: 'abrazo-oso', re: uRe(/abrazo de oso|abraçada d['’]ós/gi) },
];

const GDPR = /responsable del tratamiento|encargado del tratamiento|tratamiento de datos|este tratamiento|ese tratamiento|tratamiento se limita|constituye tratamiento|tratamiento lo realiza/i;

function gdprAllowed(text, index) {
  return GDPR.test(text.slice(Math.max(0, index - 56), index + 56));
}

function hitsIn(text) {
  const found = [];
  for (const rule of RULES) {
    rule.re.lastIndex = 0;
    let match;
    while ((match = rule.re.exec(text))) {
      if (rule.gdpr && gdprAllowed(text, match.index)) continue;
      found.push({ id: rule.id, term: match[0] });
    }
  }
  return found;
}

let tsReady = false;

function installTsRequire() {
  if (tsReady) return;
  tsReady = true;
  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (
      parent &&
      parent.filename &&
      parent.filename.endsWith('.ts') &&
      request.startsWith('.') &&
      !request.endsWith('.ts') &&
      !request.endsWith('.js')
    ) {
      const base = path.resolve(path.dirname(parent.filename), request);
      if (fs.existsSync(`${base}.ts`) && !fs.existsSync(`${base}.js`)) {
        return origResolve.call(this, `${request}.ts`, parent, isMain, options);
      }
      if (fs.existsSync(path.join(base, 'index.ts'))) {
        return origResolve.call(this, `${request}/index.ts`, parent, isMain, options);
      }
    }
    return origResolve.call(this, request, parent, isMain, options);
  };
  Module._extensions['.ts'] = function (module, filename) {
    const source = fs.readFileSync(filename, 'utf8');
    const out = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        jsx: ts.JsxEmit.React,
      },
      fileName: filename,
    });
    module._compile(out.outputText, filename);
  };
}

function loadTs(rel) {
  installTsRequire();
  const abs = path.join(ROOT, rel);
  return require(abs);
}

const fails = [];
const fail = (m) => fails.push(m);

const { STEAM_WORLDS } = loadTs('src/steam/worlds/index.ts');
const { validateWorldManifest } = loadTs('src/steam/validator.ts');
const { STEAM_WORLD_ORDER } = loadTs('src/steam/types.ts');
const { translateExpression, LUA_OFFICIAL_FACES } = loadTs('src/steam/engine/LuaLink.ts');
const { EventStabilizer, VISUAL_STABLE_FRAMES } = loadTs('src/steam/engine/EventStabilizer.ts');
const { AR_SET_ACTIVITIES } = loadTs('src/steam/arSetActivities.ts');
const { applyTurnGate } = loadTs('src/steam/engine/TurnGate.ts');
const { steamCapsules } = loadTs('src/ValeriaAcademy/steamCapsules.ts');

// 1 · Los quince mundos, en su orden.
const ids = STEAM_WORLDS.map((w) => w.id).join(',');
if (ids !== STEAM_WORLD_ORDER.join(',')) fail(`Orden de mundos ${ids}; se esperaba ${STEAM_WORLD_ORDER.join(',')}.`);
if (STEAM_WORLDS.length !== 15) fail(`Hay ${STEAM_WORLDS.length} mundos; los sets v2.0 son 15.`);

// 2 · Validador del plan sobre cada manifiesto.
let challenges = 0;
for (const manifest of STEAM_WORLDS) {
  for (const issue of validateWorldManifest(manifest)) fail(`${issue.path}: ${issue.message}`);
  challenges += manifest.challenges.length;
  for (const event of manifest.events) {
    try { translateExpression(event.reaction.expression); } catch (e) { fail(`${event.id}: ${e.message}`); }
  }
}

// 3 · Cada mundo y la escena de RA de su set comparten los momentos, y todos se juegan en algún reto.
for (const w of STEAM_WORLDS) {
  const scene = AR_SET_ACTIVITIES.find((x) => x.id === w.id);
  const mine = w.events.map((e) => e.id).join(',');
  const theirs = scene ? scene.events.map((e) => e.id).join(',') : '';
  if (mine !== theirs) fail(`${w.id}: momentos ${mine}; la escena de RA tiene ${theirs}.`);
  w.events.forEach((e) => {
    if (!w.challenges.some((c) => c.targetEvents.includes(e.id))) fail(`${e.id}: no lo usa ningún reto.`);
    if (e.methods.includes('marker') !== Boolean(scene?.events.find((x) => x.id === e.id)?.auto)) fail(`${e.id}: la cámara no hace en el reto lo mismo que en la escena.`);
  });
}

// 3b · Cuentos, canciones y juegos enlazados: existen en las cuatro lenguas.
{
  const { luaGamesFor, luaSongsFor, luaStoriesFor } = loadTs('src/AventurasLua/Catalog/luaCatalogsFor.ts');
  for (const locale of ['es-ES', 'en-US', 'ca-ES', 'gl-ES']) {
    const has = (list, id) => list.some((x) => x.id === id);
    for (const w of STEAM_WORLDS) {
      if (!has(luaStoriesFor(locale), w.story.storyId)) fail(`${w.id} (${locale}): no existe ${w.story.storyId}.`);
      w.warmupLinks.songIds.forEach((id) => { if (!has(luaSongsFor(locale), id)) fail(`${w.id} (${locale}): no existe ${id}.`); });
      w.warmupLinks.gameIds.forEach((id) => { if (!has(luaGamesFor(locale), id)) fail(`${w.id} (${locale}): no existe ${id}.`); });
    }
  }
}

// 3c · El estabilizador: diez fotogramas seguidos, y un fotograma tapado rompe la racha.
{
  const seen = { method: 'marker', markerId: 1, timestamp: 0 };
  const feed = (frames) => { const s = new EventStabilizer(); return frames.map((f) => s.push(f)).filter((d) => d.risingEdge).length; };
  const n = VISUAL_STABLE_FRAMES;
  if (feed(Array(n).fill(seen)) !== 1) fail('Estabilizador: una marca quieta no se confirma una sola vez.');
  if (feed(Array(n - 1).fill(seen)) !== 0) fail('Estabilizador: confirma antes de tiempo.');
  if (feed([...Array(n - 1).fill(seen), null, ...Array(n - 1).fill(seen)]) !== 0) fail('Estabilizador: la mano delante no rompe la racha.');
  if (feed([{ method: 'adult_tap', timestamp: 0 }]) !== 1) fail('Estabilizador: el toque del adulto no se confirma al momento.');
}

// 4 · Paridad con protocol.json v1: 28 caras, cada una con un opcode real.
const protocol = JSON.parse(fs.readFileSync(path.join(ROOT, 'firmware/lua/protocol.json'), 'utf8'));
const opcodes = new Set(Object.values(protocol.opcodes || {}).map((o) => (typeof o === 'object' ? o.code ?? o.value ?? o.op : o)));
if (LUA_OFFICIAL_FACES.length !== 28) fail(`LuaLink tiene ${LUA_OFFICIAL_FACES.length} caras; protocol.json v1 define 28.`);
if (opcodes.size > 0) {
  LUA_OFFICIAL_FACES.forEach((f) => { if (!opcodes.has(f.opcode)) fail(`Cara ${f.id}: opcode 0x${f.opcode.toString(16)} no está en protocol.json.`); });
}

// 5 · TurnGate: turno verbal, error y menores de tres años sin luz ni vibración.
const loud = { light: 'DIR_DELANTE', haptic: 'CELEBRA_CORTO' };
[
  { turn: 'verbal', ...loud },
  { turn: 'motor', isErrorOrBlockedState: true, ...loud },
  { turn: 'motor', neuroStage: 'I1', ...loud },
  { turn: 'motor', ageBand: '2-3', ...loud },
].forEach((input, i) => {
  const out = applyTurnGate(input);
  if (out.light !== 'APAGADO' || out.haptic !== 'APAGADO') fail(`TurnGate caso ${i + 1}: deja pasar luz o vibración.`);
});

// 6 · Cada mundo tiene su cápsula de Academy (R6), con id STEAM-Sn.
const capsuleIds = new Set(steamCapsules('es').map((c) => c.id));
STEAM_WORLDS.forEach((w) => { if (!capsuleIds.has(w.academyCapsuleId)) fail(`${w.id}: no hay cápsula ${w.academyCapsuleId} en Academy.`); });

// 7 · Vocabulario educativo (§7.2) en todo lo que lee el adulto.
function walk(value, where) {
  if (typeof value === 'string') {
    hitsIn(value).forEach((h) => fail(`${where}: «${h.term}» (${h.id}).`));
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${where}[${i}]`));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([k, v]) => walk(v, `${where}.${k}`));
  }
}
STEAM_WORLDS.forEach((w) => walk(w, w.id));
['es', 'en', 'ca', 'gl'].forEach((l) => walk(steamCapsules(l), `academy.${l}`));

// 9 · Luz y vibración salen por BLE (18/11/2026: LIGHT/HAPTIC en protocol.json) y solo cuando toca.
{
  const LL = loadTs('src/steam/engine/LuaLink.ts');
  const P = loadTs('src/valeriaLuaProtocol.ts');
  const S = loadTs('src/valeriaLuaTouchPolicy.ts');
  const frameOf = (frames, op) => frames.find((f) => f[1] === op);
  const param = (f) => (f ? f[2] | (f[3] << 8) : -1);
  for (const manifest of STEAM_WORLDS) {
    for (const event of manifest.events) {
      if (!(event.reaction.light in LL.LIGHT_TO_OPCODE_PARAM)) fail(`${event.id}: la luz ${event.reaction.light} no tiene patrón flasheado`);
      if (!(event.reaction.haptic in LL.HAPTIC_TO_OPCODE_PARAM)) fail(`${event.id}: la vibración ${event.reaction.haptic} no tiene patrón flasheado`);
    }
  }
  const run = (turn, light, haptic, hapticLevel) => {
    const gate = applyTurnGate({ turn, isErrorOrBlockedState: false, ageBand: '4-5', light, haptic });
    return LL.linkLua({ bleConnected: false, expression: 'atenta', light: gate.light, haptic: gate.haptic, hapticLevel, sink: null }).frames;
  };
  let f = run('motor', 'DIR_IZQ', 'RONRONEO', 1);
  if (param(frameOf(f, P.LUA_OP.LIGHT)) !== P.LUA_LIGHT.DIR_IZQ) fail('turno motor: LIGHT no lleva DIR_IZQ');
  if (param(frameOf(f, P.LUA_OP.HAPTIC)) !== P.luaHapticParam(P.LUA_HAPTIC.RONRONEO, 1)) fail('turno motor con vibración: HAPTIC no lleva RONRONEO a nivel 1');
  if (f[f.length - 1][1] === P.LUA_OP.LIGHT || f[f.length - 1][1] === P.LUA_OP.HAPTIC) fail('la cara tiene que ser la última trama');
  f = run('verbal', 'DIR_IZQ', 'RONRONEO', 1);
  if (param(frameOf(f, P.LUA_OP.LIGHT)) !== 0 || param(frameOf(f, P.LUA_OP.HAPTIC)) !== 0) fail('turno verbal: luz o vibración encendidas (SETS.md §0.5)');
  f = run('motor', 'DIR_IZQ', 'RONRONEO', 0);
  if (param(frameOf(f, P.LUA_OP.HAPTIC)) !== 0) fail('vibración sin encender por el adulto: HAPTIC no es APAGADO');
  const calm = S.luaSteamCaps({ calm: true, vibration: true });
  if (calm & (P.LUA_CAP.LIGHT | P.LUA_CAP.HAPTIC)) fail('perfil en calma: el GRANT concede luz o vibración');
  const all = S.luaSteamCaps({ calm: false, vibration: true });
  if (all & P.LUA_CAP.SOUND) fail('el GRANT de un reto pide SOUND');
  if (!(all & P.LUA_CAP.HAPTIC) || (S.luaSteamCaps({ calm: false, vibration: false }) & P.LUA_CAP.HAPTIC)) fail('la vibración no depende del interruptor del adulto');
}

if (fails.length) {
  console.error(`✗ Mundos STEAM: ${fails.length} fallo(s)`);
  fails.forEach((f) => console.error(`  · ${f}`));
  process.exit(1);
}
console.log(`✓ Mundos de Construye con Lúa: ${STEAM_WORLDS.length} mundos, ${challenges} retos en la escalera I1–I5, momentos iguales a los de la RA, enlaces en cuatro lenguas, 28 caras de protocol.json v1, TurnGate y vocabulario educativo en verde.`);
