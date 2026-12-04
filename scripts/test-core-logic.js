#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Suite de pruebas unitarias (node --test nativo de Node 22)
 *   node --test scripts/test-core-logic.js
 * ========================================================================== */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const nodeCrypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');

const mockStorage = Object.create(null);
const secureStore = Object.create(null);

function clearMockStorage() {
  for (const k of Object.keys(mockStorage)) delete mockStorage[k];
  for (const k of Object.keys(secureStore)) delete secureStore[k];
}

const asyncStorageMock = {
  getItem: async (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: async (k, v) => { mockStorage[k] = String(v); },
  removeItem: async (k) => { delete mockStorage[k]; },
  multiGet: async (keys) => keys.map((k) => [k, k in mockStorage ? mockStorage[k] : null]),
  multiSet: async (pairs) => {
    for (const [k, v] of pairs) mockStorage[k] = String(v);
  },
};

const STUBS = {
  'react': {
    createContext: () => ({ Provider: () => null, Consumer: () => null }),
    useSyncExternalStore: (sub, snap) => snap(),
    useCallback: (fn) => fn,
    useRef: (init) => ({ current: init }),
  },
  'react-native': {
    Platform: { OS: 'android' },
    StyleSheet: { create: (s) => s },
    View: 'View',
    Text: 'Text',
    Pressable: 'Pressable',
  },
  '@react-native-async-storage/async-storage': {
    default: asyncStorageMock,
    ...asyncStorageMock,
  },
  'expo-secure-store': {
    getItemAsync: async (k) => (k in secureStore ? secureStore[k] : null),
    setItemAsync: async (k, v) => { secureStore[k] = String(v); },
    deleteItemAsync: async (k) => { delete secureStore[k]; },
  },
  'expo-crypto': {
    getRandomBytes: (n) => new Uint8Array(nodeCrypto.randomBytes(n)),
  },
};

const moduleCache = new Map();
const originalRequire = Module.prototype.require;

Module.prototype.require = function patchedRequire(id) {
  if (Object.prototype.hasOwnProperty.call(STUBS, id)) return STUBS[id];
  if (id.startsWith('./') || id.startsWith('../')) {
    const base = path.resolve(path.dirname(this.filename), id);
    if (fs.existsSync(base) && fs.statSync(base).isFile()) {
      return loadTs(base);
    }
    for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
      if (fs.existsSync(base + ext)) return loadTs(base + ext);
    }
  }
  return originalRequire.apply(this, arguments);
};

function loadTs(fullPath) {
  const real = path.resolve(fullPath);
  if (moduleCache.has(real)) return moduleCache.get(real).exports;
  const src = fs.readFileSync(real, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.React,
      esModuleInterop: true,
    },
    fileName: real,
  }).outputText;

  const mod = new Module(real, module);
  mod.filename = real;
  mod.paths = Module._nodeModulePaths(path.dirname(real));
  moduleCache.set(real, mod);
  mod._compile(transpiled, real);
  return mod.exports;
}

const valeriaPatients = loadTs(path.join(ROOT, 'src/valeriaPatients.ts'));
const valeriaUiLang = loadTs(path.join(ROOT, 'src/valeriaUiLang.ts'));
const valeriaLocale = loadTs(path.join(ROOT, 'src/valeriaLocale.ts'));
const valeriaGamification = loadTs(path.join(ROOT, 'src/valeriaGamification.ts'));
const valeriaCarteraCodec = loadTs(path.join(ROOT, 'src/valeriaCarteraCodec.ts'));
const valeriaCrypto = loadTs(path.join(ROOT, 'src/valeriaCrypto.ts'));
const valeriaWritingGeometry = loadTs(path.join(ROOT, 'src/valeriaWritingGeometry.ts'));
const valeriaWritingBank = loadTs(path.join(ROOT, 'src/valeriaWritingBank.ts'));
const luaGameLogic = loadTs(path.join(ROOT, 'src/AventurasLua/luaGameLogic.ts'));
const valeriaCalmMode = loadTs(path.join(ROOT, 'src/valeriaCalmMode.ts'));
const aulaSession = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaSession.ts'));
const steamProfiles = loadTs(path.join(ROOT, 'src/steam/profiles.ts'));
const aulaCedulas = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaCedulas.ts'));

test('B1 · upsertFamilyPatient conserva 2 perfiles distintos al registrar un segundo hijo', async () => {
  clearMockStorage();
  const child1 = await valeriaPatients.saveActivePatient({ nombre: 'Hugo', fecha: '2020-05-10' });
  assert.equal(child1.ok, true);
  await valeriaPatients.upsertFamilyPatient(child1.record);

  const child2 = await valeriaPatients.saveActivePatient({ nombre: 'Vera', fecha: '2022-09-01' });
  assert.equal(child2.ok, true);
  await valeriaPatients.upsertFamilyPatient(child2.record);

  const list = await valeriaPatients.readPatientsList();
  assert.equal(list.length, 2);
  assert.deepEqual(
    list.map((p) => p.nombre).sort(),
    ['Hugo', 'Vera'],
  );
  assert.notEqual(list[0].pid, list[1].pid);

  // Actualizar nombre del segundo perfil no duplica la entrada
  const updatedChild2 = await valeriaPatients.saveActivePatient({ ...child2.record, nombre: 'Vera S.' });
  await valeriaPatients.upsertFamilyPatient(updatedChild2.record);
  const listAfter = await valeriaPatients.readPatientsList();
  assert.equal(listAfter.length, 2);
  assert.equal(listAfter.find((p) => p.pid === child2.record.pid)?.nombre, 'Vera S.');
});

test('B2 · setAppLanguage acopla gl -> gl y mantiene retorno gl->ca->en->ca->es en gl', async () => {
  clearMockStorage();
  await valeriaLocale.setLocale('es');
  await valeriaUiLang.setAppLanguage('gl');
  assert.equal(valeriaUiLang.getUiLang(), 'gl');
  assert.equal(valeriaLocale.getLocale(), 'gl');

  await valeriaUiLang.setAppLanguage('ca');
  assert.equal(valeriaLocale.getLocale(), 'ca');
  await valeriaUiLang.setAppLanguage('en');
  assert.equal(valeriaLocale.getLocale(), 'en-US');
  await valeriaUiLang.setAppLanguage('ca');
  assert.equal(valeriaLocale.getLocale(), 'ca');
  await valeriaUiLang.setAppLanguage('es');
  assert.equal(valeriaUiLang.getUiLang(), 'es');
  assert.equal(valeriaLocale.getLocale(), 'gl');
});

test('Gamificación · niveles, progreso y racha viva', () => {
  assert.equal(valeriaGamification.levelFor(0), 1);
  assert.equal(valeriaGamification.levelFor(100), 2);
  assert.equal(valeriaGamification.xpToNext(25), 75);
  assert.equal(valeriaGamification.levelProgress(25), 0.25);

  const today = new Date();
  const dayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(
    valeriaGamification.liveStreak({ xp: 10, streak: 4, bestStreak: 4, lastDay: dayKey, sessions: 1, perfects: 0, badges: [] }),
    4,
  );
  assert.equal(
    valeriaGamification.liveStreak({ xp: 10, streak: 4, bestStreak: 4, lastDay: '2020-01-01', sessions: 1, perfects: 0, badges: [] }),
    0,
  );
});

test('Cartera codec · ida y vuelta Ed25519 PASE1 / INFORME1 dentro de 950 caracteres', () => {
  const sk = valeriaCrypto.ed25519.utils.randomSecretKey();
  const pk = valeriaCrypto.ed25519.getPublicKey(sk);
  const skB64 = valeriaCrypto.bytesToB64Url(sk);
  const pubB64 = valeriaCrypto.bytesToB64Url(pk);
  const linkKey = valeriaCrypto.randomBytes(32);
  const pidHash = valeriaPatients.pidHashForLink('0123456789abcdef0123456789abcdef');

  const pase = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64,
    pubKey: pubB64,
    counts: { audicion: 3, pares: 2, semantica: 2 },
    review: '2026-12-18',
    note: 'Reforzar contrastes suaves.',
    name: 'Logopeda Prueba',
    role: 'logopeda',
  });

  assert.ok(pase.code.startsWith('VALERIA-PASE1:'));
  assert.ok(pase.code.length <= 950);
  const envPase = valeriaCarteraCodec.parseEnvelope('PASE1', pase.code);
  assert.ok(envPase);
  assert.equal(valeriaCarteraCodec.verifyEnvelope('PASE1', envPase, pubB64), true);
  const openP = valeriaCarteraCodec.openPase(envPase, linkKey);
  assert.ok(openP);
  assert.equal(openP.counts.audicion, 3);

  const informe = valeriaCarteraCodec.buildInforme({
    pidHash,
    linkKey,
    skB64,
    pubKey: pubB64,
    since: '2026-12-01',
    weeks: [{ monday: '2026-11-30', areas: { audicion: [3, 3], pares: [2, 2] } }],
    note: 'Semana completa.',
  });
  assert.ok(informe.code.startsWith('VALERIA-INFORME1:'));
  assert.ok(informe.code.length <= 950);
  const envInf = valeriaCarteraCodec.parseEnvelope('INFORME1', informe.code);
  assert.ok(envInf);
  assert.equal(valeriaCarteraCodec.verifyEnvelope('INFORME1', envInf, pubB64), true);
  const openInf = valeriaCarteraCodec.openInforme(envInf, linkKey);
  assert.ok(openInf);
  assert.equal(openInf.weeks.length, 1);
  assert.equal(valeriaCarteraCodec.weekPercent(openInf.weeks[0].areas), 100);
});

test('B3 · Pizarra Mágica acepta trazo direccional correcto y rechaza inversión en b/d', () => {
  const critB = valeriaWritingBank.WRITING_EXERCISES.find((e) => e.id === 'crit-b');
  const critD = valeriaWritingBank.WRITING_EXERCISES.find((e) => e.id === 'crit-d');
  assert.ok(critB && critD);

  const forwardB = critB.guide.waypoints.map((w) => ({ x: w.x, y: w.y }));
  const resOkB = valeriaWritingGeometry.evaluateDirectionalStroke([forwardB], critB.guide.waypoints, 32);
  assert.equal(resOkB.success, true);
  assert.equal(resOkB.reversed, false);
  assert.equal(resOkB.score, 100);

  // Tolerancia de 1 waypoint saltado en medio
  const skipOneB = forwardB.filter((_, i) => i !== 3);
  const resSkip = valeriaWritingGeometry.evaluateDirectionalStroke([skipOneB], critB.guide.waypoints, 32);
  assert.equal(resSkip.success, true);

  // Trazado invertido de fin a inicio: debe rechazarse
  const reverseB = [...forwardB].reverse();
  const resRevB = valeriaWritingGeometry.evaluateDirectionalStroke([reverseB], critB.guide.waypoints, 32);
  assert.equal(resRevB.success, false);
  assert.equal(resRevB.reversed, true);

  // Trazado invertido de la d (palo arriba/abajo al revés empezando por 6): rechazado
  const reverseD = [...critD.guide.waypoints].reverse().map((w) => ({ x: w.x, y: w.y }));
  const resRevD = valeriaWritingGeometry.evaluateDirectionalStroke([reverseD], critD.guide.waypoints, 32);
  assert.equal(resRevD.success, false);
  assert.equal(resRevD.reversed, true);
});

test('B7 · Memorama y secuencia determinista en Aventuras con Lúa', () => {
  const items = [
    { pic: 'perro', label: 'Perro' },
    { pic: 'gato', label: 'Gato' },
    { pic: 'pato', label: 'Pato' },
  ];
  const deck = luaGameLogic.pairDeck(items);
  assert.equal(deck.length, 6);

  const idxPerro1 = deck.findIndex((c) => c.label === 'Perro');
  const idxPerro2 = deck.findIndex((c, i) => c.label === 'Perro' && i !== idxPerro1);
  const idxGato1 = deck.findIndex((c) => c.label === 'Gato');

  let state = luaGameLogic.initialMemoryState();
  state = luaGameLogic.stepMemoryTap(state, idxPerro1, deck);
  assert.deepEqual(state.flippedIds, [idxPerro1]);

  // Pareja distinta -> bloquea esperando vuelta de 850 ms y se limpia con clearMemoryMismatch
  state = luaGameLogic.stepMemoryTap(state, idxGato1, deck);
  assert.equal(state.locked, true);
  assert.deepEqual(state.mismatchPair, [idxPerro1, idxGato1]);
  state = luaGameLogic.clearMemoryMismatch(state);
  assert.equal(state.locked, false);
  assert.deepEqual(state.flippedIds, []);

  // Pareja igual -> queda marcada
  state = luaGameLogic.stepMemoryTap(state, idxPerro1, deck);
  state = luaGameLogic.stepMemoryTap(state, idxPerro2, deck);
  assert.equal(state.justMatched, true);
  assert.equal(state.matchedIds[idxPerro1], true);
  assert.equal(state.matchedIds[idxPerro2], true);

  // Secuencia barajada conserva los expectedPos 0..n-1
  const seq = luaGameLogic.sequenceDeck(items);
  assert.deepEqual(seq.map((s) => s.expectedPos).sort((a, b) => a - b), [0, 1, 2]);
});

test('P5 · Modo Calma y Acceso Motor: preferencias persistentes + apoyos de Aula + Steam', async () => {
  clearMockStorage();
  aulaSession.setActiveAulaSupports(null);
  await valeriaCalmMode.setCalmMode(false);
  await valeriaCalmMode.setMotorAccess(false);

  assert.equal(valeriaCalmMode.isCalmModeActive(), false);
  assert.equal(valeriaCalmMode.isMotorAccessActive(), false);
  assert.equal(valeriaCalmMode.getMotorDebounceMs(), 0);
  assert.equal(steamProfiles.adjustmentsFor('hearing_ic').calmReactions, false);

  // Herencia desde apoyos del turno en Aula
  aulaSession.setActiveAulaSupports(['sin_ruido', 'acceso_motor']);
  assert.equal(valeriaCalmMode.isCalmModeActive(), true);
  assert.equal(valeriaCalmMode.isMotorAccessActive(), true);
  assert.equal(valeriaCalmMode.getMotorDebounceMs(), valeriaCalmMode.MOTOR_DEBOUNCE_MS);
  assert.equal(steamProfiles.adjustmentsFor('hearing_ic').calmReactions, true);

  aulaSession.setActiveAulaSupports(null);
  assert.equal(valeriaCalmMode.isCalmModeActive(), false);
  assert.equal(valeriaCalmMode.isMotorAccessActive(), false);

  // Preferencias globales persistentes en AsyncStorage e hidratación
  await valeriaCalmMode.setCalmMode(true);
  await valeriaCalmMode.setMotorAccess(true);
  await valeriaCalmMode.hydrateAccessibilityPrefs();
  assert.equal(valeriaCalmMode.getCalmMode(), true);
  assert.equal(valeriaCalmMode.getMotorAccess(), true);
  assert.equal(valeriaCalmMode.getMotorDebounceMs(), valeriaCalmMode.MOTOR_DEBOUNCE_MS);

  await valeriaCalmMode.setCalmMode(false);
  await valeriaCalmMode.setMotorAccess(false);
});

test('P6 · Cédulas Especiales de anticipación: 6 integradas en 4 idiomas y CRUD cifrado', async () => {
  clearMockStorage();
  for (const lang of ['es', 'en', 'ca', 'gl']) {
    const built = aulaCedulas.builtInCedulas(lang);
    assert.equal(built.length, 6);
    assert.ok(built.every((c) => c.titulo.trim().length > 0 && c.pasos.length >= 3));
  }

  const saved = await aulaCedulas.saveCustomCedula({
    titulo: 'Ir al comedor tranquilo',
    categoria: 'transicion',
    pasos: [
      { icono: 'clock', texto: 'Primero lavamos las manos.' },
      { icono: 'hand', texto: 'Después cogemos la bandeja.' },
      { icono: 'sparkles', texto: 'Al final nos sentamos con calma.' },
    ],
  });
  assert.ok(saved && saved.custom === true && saved.pasos.length === 3);

  // Almacenado cifrado v2 en reposo (sin texto plano en AsyncStorage)
  const rawBlob = mockStorage['@valeria_aula_cedulas'];
  assert.ok(typeof rawBlob === 'string' && rawBlob.startsWith('v2:') && !rawBlob.includes('comedor'));

  const list1 = await aulaCedulas.readCustomCedulas();
  assert.equal(list1.length, 1);
  assert.equal(list1[0].titulo, 'Ir al comedor tranquilo');

  await aulaCedulas.deleteCustomCedula(saved.id);
  const list2 = await aulaCedulas.readCustomCedulas();
  assert.equal(list2.length, 0);
});

test('P8 · Micro-retos en casa: 24 tarjetas en 4 idiomas y registro cifrado semanal', async () => {
  clearMockStorage();
  const microChallenges = loadTs(path.join(ROOT, 'src/valeriaHomeMicroChallenges.ts'));
  assert.equal(microChallenges.TOTAL_MICRO_RETOS, 24);
  for (const lang of ['es', 'en', 'ca', 'gl']) {
    const cards = microChallenges.getMicroRetos(lang);
    assert.equal(cards.length, 24);
    assert.ok(cards.every((c) => c.titulo.trim() && c.objetivo.trim() && c.queDecir.trim() && c.queEvitar.trim()));
  }

  const fixedDay = new Date(2026, 11, 4, 10, 0, 0); // 2026-12-04 (viernes)
  const res1 = await microChallenges.markMicroRetoDone('mr_bano_01', fixedDay);
  assert.equal(res1.ok, true);
  assert.equal(res1.log.length, 1);

  // Mismo reto el mismo día no se duplica
  const resDup = await microChallenges.markMicroRetoDone('mr_bano_01', fixedDay);
  assert.equal(resDup.log.length, 1);

  // Otro reto el mismo día sí incrementa
  const res2 = await microChallenges.markMicroRetoDone('mr_mer_01', fixedDay);
  assert.equal(res2.log.length, 2);
  assert.equal(microChallenges.isMicroRetoDoneToday(res2.log, 'mr_bano_01', fixedDay), true);
  assert.equal(microChallenges.isMicroRetoDoneToday(res2.log, 'mr_mer_02', fixedDay), false);
  assert.equal(microChallenges.countMicroRetosThisWeek(res2.log, fixedDay), 2);

  const blob = mockStorage['@valeria_micro_retos_v1'];
  assert.ok(typeof blob === 'string' && blob.startsWith('v2:') && !blob.includes('mr_bano_01'));
});

test('P8 · Fichas imprimibles A4: HTML autocontenido para Memorama, Secuencias y Montessori', () => {
  const printSheets = loadTs(path.join(ROOT, 'src/valeriaPrintSheets.ts'));
  const memHtml = printSheets.buildMemoramaPrintHtml('es');
  assert.ok(memHtml.includes('<!DOCTYPE html>') && memHtml.includes('@page') && memHtml.includes('Memorama'));
  assert.equal((memHtml.match(/class="card"/g) || []).length, 16);

  const seqHtml = printSheets.buildSequencesPrintHtml('gl');
  assert.ok(seqHtml.includes('<!DOCTYPE html>') && seqHtml.includes('@page'));

  const monHtml = printSheets.buildMontessoriLettersPrintHtml('en');
  assert.ok(monHtml.includes('<svg viewBox=') && monHtml.includes('b/d'));
});

test('P7/P4 · paseAreasToAulaSteps prioriza áreas indicadas y respeta sin_ruido sin PII', () => {
  const aulaTemplates = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaTemplates.ts'));
  const mockCatalog = [
    { id: 'n1', tipo: 'bloque', ref: 'au1', titulo: 'Audición con ruido', icono: 'ear', area: 'audicion', ruido: true },
    { id: 'c1', tipo: 'bloque', ref: 'dx1', titulo: 'Lectura clara', icono: 'book', area: 'dislexia', ruido: false },
    { id: 'c2', tipo: 'sensorial', ref: 'ISA-01', titulo: 'Calma táctil', icono: 'hand', area: 'sensorial', ruido: false },
    { id: 'c3', tipo: 'expansion', ref: 'exp', titulo: 'Vocabulario visual', icono: 'layers', area: 'vocabulario', ruido: false },
  ];
  const steps = aulaTemplates.paseAreasToAulaSteps({ audicion: 5, dislexia: 3, sensorial: 2 }, mockCatalog, true);
  assert.equal(steps.length, 3);
  assert.ok(steps.every((st) => st.id !== 'n1'));
  assert.equal(steps[0].id, 'c1');
});

test('P9 · createSpeakChainer dispara una sola vez y cancela tras desmontar; sha256Hex estándar', async () => {
  const chainerMod = loadTs(path.join(ROOT, 'src/valeriaSpeakChainer.ts'));
  const timers = new Set();
  let mounted = true;
  const chain = chainerMod.createSpeakChainer(timers, () => mounted);

  let calls = 0;
  const cb = chain(() => { calls += 1; }, 2000, 0);
  cb.onDone();
  cb.onError();
  assert.equal(calls, 1);

  mounted = false;
  const cbUnmounted = chain(() => { calls += 1; }, 2000, 0);
  cbUnmounted.onDone();
  assert.equal(calls, 1);
  for (const id of timers) clearTimeout(id);

  const hash = await valeriaCrypto.sha256Hex('abc');
  assert.equal(hash, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});



