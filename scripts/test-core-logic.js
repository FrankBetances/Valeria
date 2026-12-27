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
      if (fs.existsSync(path.join(base, `index${ext}`))) return loadTs(path.join(base, `index${ext}`));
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

test('Fase 2 · Round-trip VALERIA-PASE1 extendido, VALERIA-APOYOS1, VALERIA-AULA1 y VALERIA-INFORME1', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const apoyosCodec = loadTs(path.join(ROOT, 'src/valeriaApoyosCodec.ts'));
  const aulaReturnCodec = loadTs(path.join(ROOT, 'src/valeriaAulaReturnCodec.ts'));
  const { xchacha20poly1305 } = require('@noble/ciphers/chacha.js');

  const sk = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pub = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(sk)));
  const famSk = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const famPub = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(famSk)));
  const pidHash = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(16));
  const linkKey = valeriaCrypto.randomBytes(32);

  const supports = {
    apoyos: ['pictogramas', 'espera_larga', 'sin_ruido', 'respuesta_senalar', 'pantalla_simple', 'modo_calma', 'acceso_motor'],
    andamiajePrioritario: ['visual', 'modelado'],
    calmaId: 'classroom_ambience',
    cedulasIds: ['cambio_actividad', 'pedir_ayuda'],
  };

  // 1) PASE1 extendido (apoyos + ámbitos)
  const pase = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64: sk,
    pubKey: pub,
    counts: { audicion: 4, lenguaje: 3, sensorial: 2 },
    ambitos: { audicion: 'C', lenguaje: 'CA', sensorial: 'A' },
    apoyos: supports,
    review: '2026-12-20',
    note: 'Coordinar casa y aula',
    name: 'Laura Gómez',
    role: 'logopeda',
    centre: 'CDIAT Norte',
  });
  assert.ok(pase.qrOk && pase.code.length <= 950, `PASE1 extendido debe caber en QR (${pase.code.length})`);
  const env = valeriaCarteraCodec.parseEnvelope('PASE1', pase.code);
  assert.ok(env && valeriaCarteraCodec.verifyEnvelope('PASE1', env, pub));
  const decodedPase = valeriaCarteraCodec.openPase(env, linkKey);
  assert.ok(decodedPase);
  assert.equal(decodedPase.ambitos?.audicion, 'C');
  assert.equal(decodedPase.ambitos?.sensorial, 'A');
  assert.equal(decodedPase.ambitos?.lenguaje, undefined);
  assert.deepEqual(decodedPase.apoyos, supports);
  const badEnv = { ...env, sig: (env.sig[0] === 'A' ? 'B' : 'A') + env.sig.slice(1) };
  assert.equal(valeriaCarteraCodec.verifyEnvelope('PASE1', badEnv, pub), false);

  // 2) VALERIA-APOYOS1
  const apRes = apoyosCodec.encodeApoyosCode(supports, { origin: 'profesional' });
  assert.equal(apRes.ok, true);
  assert.ok(apRes.qrOk && apRes.code.length <= 950, `APOYOS1 debe caber en QR (${apRes.code.length})`);
  const apDec = apoyosCodec.decodeApoyosCode(apRes.code);
  assert.ok(apDec);
  assert.equal(apDec.origin, 'profesional');
  assert.deepEqual(apDec.supports, supports);
  assert.equal(apoyosCodec.decodeApoyosCode(apRes.code.slice(0, -1) + (apRes.code.endsWith('A') ? 'B' : 'A')), null);

  // 3) VALERIA-AULA1
  const auRes = aulaReturnCodec.encodeAulaReturnCode({
    cutoff: '2026-12-10',
    period: '8w',
    sesiones: 14,
    logrado: 22,
    conAyuda: 9,
    noLogrado: 3,
    ayuda: 'visual',
    tendencia: 'menos_ayuda',
    apoyosMask: apoyosCodec.apoyosToBitmask(supports.apoyos),
    entorno: 'aula_tea',
  });
  assert.ok(auRes.qrOk && auRes.code.length <= 950, `AULA1 debe caber en QR (${auRes.code.length})`);
  const auDec = aulaReturnCodec.decodeAulaReturnCode(auRes.code);
  assert.ok(auDec);
  assert.equal(auDec.actividades, 34);
  assert.equal(auDec.sesiones, 14);
  assert.equal(auDec.logrado, 22);
  assert.equal(auDec.conAyuda, 9);
  assert.equal(auDec.noLogrado, 3);
  assert.equal(auDec.ayuda, 'visual');
  assert.equal(auDec.tendencia, 'menos_ayuda');
  assert.equal(auDec.apoyosMask, 127);
  assert.equal(auDec.entorno, 'aula_tea');
  assert.equal(aulaReturnCodec.decodeAulaReturnCode(auRes.code.slice(0, -1) + (auRes.code.endsWith('A') ? 'B' : 'A')), null);

  // 4) VALERIA-INFORME1 con resumen de aula incrustado
  const infRes = valeriaCarteraCodec.buildInforme({
    pidHash,
    linkKey,
    skB64: famSk,
    pubKey: famPub,
    since: '2026-11-16',
    weeks: [
      { monday: '2026-11-30', areas: { audicion: [3, 4], lenguaje: [2, 3] } },
      { monday: '2026-12-07', areas: { audicion: [4, 4], lenguaje: [3, 3] } },
    ],
    note: 'Buena semana en casa',
    top: ['audicion 4/4'],
    ling: 'Ling 6/6',
    aula: {
      cutoff: auDec.cutoff,
      period: auDec.period,
      sesiones: auDec.sesiones,
      actividades: auDec.actividades,
      logrado: auDec.logrado,
      conAyuda: auDec.conAyuda,
      noLogrado: auDec.noLogrado,
      ayuda: auDec.ayuda,
      tendencia: auDec.tendencia,
      apoyosMask: auDec.apoyosMask,
      entorno: auDec.entorno,
    },
  });
  assert.ok(infRes.qrOk && infRes.code.length <= 950 && !infRes.aulaOmitted);
  const infEnv = valeriaCarteraCodec.parseEnvelope('INFORME1', infRes.code);
  assert.ok(infEnv && valeriaCarteraCodec.verifyEnvelope('INFORME1', infEnv, famPub));
  const infOpen = valeriaCarteraCodec.openInforme(infEnv, linkKey);
  assert.ok(infOpen && infOpen.aula);
  assert.equal(infOpen.aula.cutoff, '2026-12-10');
  assert.equal(infOpen.aula.sesiones, 14);
  assert.equal(infOpen.aula.actividades, 34);
  assert.equal(infOpen.aula.entorno, 'aula_tea');
  void xchacha20poly1305;
});

test('Fase 2 · Retrocompatibilidad: PASE1, INFORME1, PatientRecord y copia .valeria sin campos nuevos', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaFollowUp = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
  const { xchacha20poly1305 } = require('@noble/ciphers/chacha.js');

  const sk = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pub = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(sk)));
  const pidHash = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(16));
  const linkKey = valeriaCrypto.randomBytes(32);

  // Legacy PASE1 sin p ni z
  const sealRaw = (kind, inner) => {
    const nonce = valeriaCrypto.randomBytes(24);
    const ct = xchacha20poly1305(linkKey, nonce).encrypt(valeriaCrypto.utf8ToBytes(JSON.stringify(inner)));
    const nonceB64 = valeriaCrypto.bytesToB64Url(nonce);
    const ctB64 = valeriaCrypto.bytesToB64Url(ct);
    const sig = valeriaCarteraCodec.signPayload(sk, `${kind}|${pidHash}|${nonceB64}|${ctB64}`);
    return `VALERIA-${kind}:${pidHash}.${nonceB64}.${ctB64}.${sig}`;
  };

  const legPaseCode = sealRaw('PASE1', {
    i: 'leg_pase_1',
    c: [3, 2],
    b: 'Laura',
    o: 'logopeda',
    t: 1700000000,
    k: pub,
  });
  const legPaseEnv = valeriaCarteraCodec.parseEnvelope('PASE1', legPaseCode);
  const legPase = legPaseEnv && valeriaCarteraCodec.openPase(legPaseEnv, linkKey);
  assert.ok(legPase);
  assert.equal(legPase.counts.audicion, 3);
  assert.equal(legPase.counts.lenguaje, 2);
  assert.equal(legPase.ambitos, undefined);
  assert.equal(legPase.apoyos, undefined);

  // Legacy INFORME1 sin u, x ni g
  const legInfCode = sealRaw('INFORME1', {
    i: 'leg_inf_1',
    d: 20000,
    a: [[0, 3]],
    w: [[20000, [2]]],
    t: 1700000000,
    k: pub,
  });
  const legInfEnv = valeriaCarteraCodec.parseEnvelope('INFORME1', legInfCode);
  const legInf = legInfEnv && valeriaCarteraCodec.openInforme(legInfEnv, linkKey);
  assert.ok(legInf);
  assert.equal(legInf.weeks[0].areas.audicion[0], 2);
  assert.equal(legInf.aula, undefined);

  // Legacy bundle .valeria y PatientRecord sin lenguaAula/apoyosPerfil/aulaReturns
  const legacyPatient = {
    pid: '00112233445566778899aabbccddeeff',
    nombre: 'Sofía Legacy',
    fecha: '2022-04-05',
    lingua: 'es',
  };
  const legacyBundle = {
    v: 1,
    exportedAt: '2025-11-01T10:00:00.000Z',
    patient: legacyPatient,
    historial: [],
    ling: [],
    plan: { audicion: { perWeek: 3, by: 'Laura', role: 'logopeda', at: '2025-11-01T10:00:00.000Z' } },
    stimulation: [],
    notes: [],
    consent: { granted: false, at: '', log: [] },
    linksPublic: [],
  };
  const sealedBundle = await valeriaCrypto.sealWithPassphrase(legacyBundle, 'secreto123');
  const imp = await valeriaFollowUp.importPatientBundle(sealedBundle, 'secreto123');
  assert.equal(imp.ok, true);
  const loadedPatient = await valeriaPatients.readActivePatient();
  assert.equal(loadedPatient?.lenguaAula, undefined);
  assert.deepEqual((await valeriaFollowUp.loadProfileSupports()).apoyos, []);
  assert.deepEqual(await valeriaFollowUp.loadAulaReturns(), []);
});

test('Fase 2 · Anti-PII estricto en VALERIA-APOYOS1 y VALERIA-AULA1', async () => {
  const apoyosCodec = loadTs(path.join(ROOT, 'src/valeriaApoyosCodec.ts'));
  const aulaReturnCodec = loadTs(path.join(ROOT, 'src/valeriaAulaReturnCodec.ts'));
  const { sha256 } = require('@noble/hashes/sha2.js');

  const FORBIDDEN = ['nombre', 'apellidos', 'email', 'telefono', 'fechaNacimiento', 'patologia', 'diagnostico'];

  const apDirty = {
    apoyos: ['pictogramas', 'sin_ruido'],
    nombre: 'Hugo García',
    apellidos: 'García Pérez',
    email: 'familia@example.com',
    telefono: '600123456',
    fechaNacimiento: '2022-01-01',
    patologia: 'Hipoacusia',
    diagnostico: 'TEA nivel 1',
  };
  const apEnc = apoyosCodec.encodeApoyosCode(apDirty, { origin: 'familia' });
  assert.equal(apEnc.ok, true);
  const apWireB64 = apEnc.code.slice(apoyosCodec.APOYOS_PREFIX.length).split('.')[0];
  const apWireJson = valeriaCrypto.bytesToUtf8(valeriaCrypto.b64UrlToBytes(apWireB64));
  const apWireObj = JSON.parse(apWireJson);
  for (const key of FORBIDDEN) {
    assert.equal(Object.prototype.hasOwnProperty.call(apWireObj, key), false);
    assert.equal(apWireJson.includes(key), false);
  }
  assert.equal(apWireJson.includes('Hugo'), false);
  assert.equal(apWireJson.includes('familia@example.com'), false);

  const auEnc = aulaReturnCodec.encodeAulaReturnCode({
    cutoff: '2026-12-10',
    period: '4w',
    sesiones: 8,
    logrado: 12,
    conAyuda: 4,
    noLogrado: 0,
    ayuda: 'visual',
    tendencia: 'estable',
    apoyosMask: 3,
    entorno: 'aula_pt_al',
  });
  const auWireB64 = auEnc.code.slice(aulaReturnCodec.AULA_RETURN_PREFIX.length).split('.')[0];
  const auWireJson = valeriaCrypto.bytesToUtf8(valeriaCrypto.b64UrlToBytes(auWireB64));
  const auWireObj = JSON.parse(auWireJson);
  for (const key of FORBIDDEN) {
    assert.equal(Object.prototype.hasOwnProperty.call(auWireObj, key), false);
    assert.equal(auWireJson.includes(key), false);
  }

  // Rechazo estricto aunque alguien forje un checksum SHA-256 válido con campos prohibidos
  for (const badKey of FORBIDDEN) {
    const forgedApB64 = valeriaCrypto.bytesToB64Url(valeriaCrypto.utf8ToBytes(JSON.stringify({ v: 1, m: 3, [badKey]: 'valor' })));
    const forgedApChk = valeriaCrypto.bytesToB64Url(sha256(valeriaCrypto.utf8ToBytes(`VALERIA-APOYOS1|${forgedApB64}`)).slice(0, 8));
    assert.equal(apoyosCodec.decodeApoyosCode(`${apoyosCodec.APOYOS_PREFIX}${forgedApB64}.${forgedApChk}`), null);

    const forgedAuB64 = valeriaCrypto.bytesToB64Url(valeriaCrypto.utf8ToBytes(JSON.stringify({
      v: 1, f: '2026-12-10', p: '4w', s: 4, a: 4, r: [4, 0, 0], h: 'visual', t: 'estable', m: 1, [badKey]: 'valor',
    })));
    const forgedAuChk = valeriaCrypto.bytesToB64Url(sha256(valeriaCrypto.utf8ToBytes(`VALERIA-AULA1|${forgedAuB64}`)).slice(0, 8));
    assert.equal(aulaReturnCodec.decodeAulaReturnCode(`${aulaReturnCodec.AULA_RETURN_PREFIX}${forgedAuB64}.${forgedAuChk}`), null);
  }
});

test('Fase 2 · Límite QR (<= 950) y degradación automática de tamaño', () => {
  const sk = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pub = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(sk)));
  const pidHash = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(16));
  const linkKey = valeriaCrypto.randomBytes(32);

  // PASE1 sobredimensionado activa qrOk = false sin romper
  const bigPase = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64: sk,
    pubKey: pub,
    counts: Object.fromEntries(valeriaCarteraCodec.FOLLOW_AREAS.map((a) => [a, 5])),
    ambitos: Object.fromEntries(valeriaCarteraCodec.FOLLOW_AREAS.map((a, idx) => [a, idx % 2 === 0 ? 'C' : 'A'])),
    apoyos: {
      apoyos: ['pictogramas', 'espera_larga', 'sin_ruido', 'respuesta_senalar', 'pantalla_simple', 'modo_calma', 'acceso_motor'],
      andamiajePrioritario: ['visual', 'modelado'],
      calmaId: 'classroom_ambience',
      cedulasIds: ['cambio_actividad', 'pedir_ayuda'],
    },
    note: 'á'.repeat(300),
    name: 'Profesional Coordinación Muy Largo',
    role: 'logopeda',
    centre: 'Centro Atención Temprana Integrado',
  });
  assert.ok(bigPase.code.length > 950, `Se esperaba >950 chars, obtenido ${bigPase.code.length}`);
  assert.equal(bigPase.qrOk, false);

  // INFORME1 sobredimensionado con aula omite aula automáticamente y queda <= 950
  const bigInf = valeriaCarteraCodec.buildInforme({
    pidHash,
    linkKey,
    skB64: sk,
    pubKey: pub,
    since: '2026-10-19',
    weeks: [
      { monday: '2026-11-02', areas: { audicion: [2, 3], lenguaje: [1, 3], tea: [2, 2], dislexia: [1, 2] } },
      { monday: '2026-11-09', areas: { audicion: [3, 3], lenguaje: [2, 3], tea: [2, 2], dislexia: [2, 2] } },
      { monday: '2026-11-16', areas: { audicion: [3, 3], lenguaje: [2, 3], tea: [2, 2], dislexia: [2, 2] } },
      { monday: '2026-11-23', areas: { audicion: [3, 3], lenguaje: [2, 3], tea: [2, 2], dislexia: [2, 2] } },
      { monday: '2026-11-30', areas: { audicion: [3, 3], lenguaje: [2, 3], tea: [2, 2], dislexia: [2, 2] } },
      { monday: '2026-12-07', areas: { audicion: [3, 3], lenguaje: [2, 3], tea: [2, 2], dislexia: [2, 2] } },
    ],
    note: 'n'.repeat(195),
    read: ['aaaaaaaaaaaa', 'bbbbbbbbbbbb', 'cccccccccccc', 'dddddddddddd'],
    top: ['bloque contraste numero 1', 'bloque contraste numero 2', 'bloque contraste numero 3'],
    ling: 'Ling 6/6 completo hoy!',
    aula: {
      cutoff: '2026-12-07',
      period: '8w',
      sesiones: 16,
      actividades: 40,
      logrado: 25,
      conAyuda: 10,
      noLogrado: 5,
      ayuda: 'modelado',
      tendencia: 'menos_ayuda',
      apoyosMask: 63,
      entorno: 'aula_pt_al',
    },
  });
  assert.equal(bigInf.aulaOmitted, true);
  assert.ok(bigInf.code.length <= 950 && bigInf.qrOk, `INFORME1 tras omitir aula debe quedar <=950 (${bigInf.code.length})`);
});

test('Fase 2 · Idempotencia al importar VALERIA-AULA1 y resolución multi-profesional Casa vs Aula', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaFollowUp = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
  const aulaReturnCodec = loadTs(path.join(ROOT, 'src/valeriaAulaReturnCodec.ts'));
  const aulaTemplates = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaTemplates.ts'));

  const child = await valeriaPatients.saveActivePatient({ nombre: 'Mateo', fecha: '2022-02-14' });
  assert.equal(child.ok, true);
  await valeriaPatients.upsertFamilyPatient(child.record);

  // Idempotencia de VALERIA-AULA1
  const auCode = aulaReturnCodec.encodeAulaReturnCode({
    cutoff: '2026-12-09',
    period: '4w',
    sesiones: 6,
    logrado: 10,
    conAyuda: 4,
    noLogrado: 1,
    ayuda: 'gestual',
    tendencia: 'menos_ayuda',
    apoyosMask: 5,
    entorno: 'escuela_infantil',
  }).code;
  const r1 = await valeriaFollowUp.importAulaReturnCode(auCode);
  const r2 = await valeriaFollowUp.importAulaReturnCode(auCode);
  assert.equal(r1.ok && !r1.duplicate, true);
  assert.equal(r2.ok && r2.duplicate, true);
  const list = await valeriaFollowUp.loadAulaReturns();
  assert.equal(list.length, 1);
  const prefix = valeriaPatients.followKeyPrefixForPid(child.record.pid);
  const storedBlob = mockStorage[`@valeria_aula_retorno_${prefix}`];
  assert.ok(typeof storedBlob === 'string' && storedBlob.startsWith('v2:'));

  // Multi-profesional Casa ('C') vs Aula ('A') sobre el mismo paciente sin pisarse
  const linkRes = await valeriaFollowUp.createLinkPayload({ asFamily: true });
  assert.equal(linkRes.ok, true);
  const pidHash = valeriaPatients.pidHashForLink(child.record.pid);
  const linkKey = valeriaCrypto.b64UrlToBytes(secureStore[`valeria_link_key_${pidHash}`]);

  const skProA = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pubProA = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(skProA)));
  const skProB = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pubProB = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(skProB)));

  const paseCasa = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64: skProA,
    pubKey: pubProA,
    counts: { audicion: 4, sensorial: 2 },
    ambitos: { audicion: 'C', sensorial: 'C' },
    name: 'Dra. Elena (AT)',
    role: 'logopeda',
    centre: 'CDIAT',
    at: '2026-12-08T10:00:00.000Z',
  });
  const paseAula = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64: skProB,
    pubKey: pubProB,
    counts: { audicion: 2, lenguaje: 3 },
    ambitos: { audicion: 'A', lenguaje: 'A' },
    name: 'Profe Clara (PT)',
    role: 'docente',
    centre: 'CEIP Sol',
    at: '2026-12-09T10:00:00.000Z',
  });

  const impA = await valeriaFollowUp.importNoteCodeDetailed(paseCasa.code, { acceptNewSigner: true });
  const impB = await valeriaFollowUp.importNoteCodeDetailed(paseAula.code, { acceptNewSigner: true });
  assert.equal(impA.ok && impB.ok, true);

  const plan = await valeriaFollowUp.loadPlan();
  assert.ok(plan.sensorial && plan.sensorial.perWeek === 2 && plan.sensorial.ambito === 'C');
  assert.ok(plan.lenguaje && plan.lenguaje.perWeek === 3 && plan.lenguaje.ambito === 'A');
  assert.ok(plan.audicion && plan.audicion.byScope);
  assert.equal(plan.audicion.byScope.C?.perWeek, 4);
  assert.equal(plan.audicion.byScope.C?.by, 'Dra. Elena (AT)');
  assert.equal(plan.audicion.byScope.A?.perWeek, 2);
  assert.equal(plan.audicion.byScope.A?.by, 'Profe Clara (PT)');

  // paseAreasToAulaSteps prioriza ámbito Aula ('A'/'CA') frente a Casa ('C')
  const catalog = [
    { id: 'c_aud', tipo: 'bloque', ref: 'au1', titulo: 'Audición calma', icono: 'ear', area: 'audicion', ruido: false },
    { id: 'c_dx', tipo: 'bloque', ref: 'dx1', titulo: 'Lectura clara', icono: 'book', area: 'dislexia', ruido: false },
    { id: 'c_noise', tipo: 'bloque', ref: 'au2', titulo: 'Ruido fondo', icono: 'ear', area: 'dislexia', ruido: true },
  ];
  const steps = aulaTemplates.paseAreasToAulaSteps(
    { audicion: 6, dislexia: 2 },
    catalog,
    true,
    { audicion: 'C', dislexia: 'A' },
  );
  assert.equal(steps[0].id, 'c_dx');
  assert.ok(steps.every((x) => x.id !== 'c_noise'));
});

test('Fase 2 · Hoja imprimible A4 Transición: consentimiento obligatorio y privacidad de notas', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaFollowUp = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
  const transitionSheet = loadTs(path.join(ROOT, 'src/valeriaTransitionSheet.ts'));
  const { ES } = loadTs(path.join(ROOT, 'src/i18n/strings.es.ts'));

  const child = await valeriaPatients.saveActivePatient({ nombre: 'Lucía', fecha: '2023-03-10' });
  assert.equal(child.ok, true);
  await valeriaPatients.updateActivePatientSchoolLanguage('gl');
  await valeriaFollowUp.saveProfileSupports({
    apoyos: ['sin_ruido', 'modo_calma'],
    andamiajePrioritario: ['visual'],
    calmaId: 'vacuum',
    cedulasIds: ['cambio_actividad'],
  });
  await valeriaFollowUp.addNote({ from: 'family', author: 'Mamá', text: 'Nota íntima solo familia' });

  const f = ES.followUp;
  const labels = {
    title: f.transitionSheetTitle,
    issuedLabel: f.transitionSheetIssued,
    disclaimer: f.transitionSheetDisclaimer,
    profileLabel: f.transitionSheetProfileFallback,
    sectionLangTitle: f.transitionSheetLangSection,
    homeLangLabel: f.transitionSheetHomeLang,
    schoolLangLabel: f.transitionSheetSchoolLang,
    sameLangFallback: f.schoolLangSame,
    lingReminderTitle: f.transitionSheetLingTitle,
    lingReminderText: f.transitionSheetLingText,
    sectionSupportsTitle: f.transitionSheetSupportsSection,
    supportsActiveLabel: f.transitionSheetSupportsActive,
    noSupportsLabel: f.transitionSheetSupportsNone,
    scaffoldingLabel: f.transitionSheetScaffolding,
    calmStrategyLabel: f.transitionSheetCalm,
    sectionPracticeTitle: f.transitionSheetPracticeSection,
    homePracticeLabel: f.transitionSheetHomePractice,
    aulaPracticeLabel: f.transitionSheetAulaPractice,
    aulaDetails: (au) => `${f.aulaCardSub(au.cutoff, au.period)} · ${f.aulaStats(au.sesiones, au.actividades)}`,
    noDataLabel: f.transitionSheetNoData,
    familyNotesTitle: f.transitionSheetNotesTitle,
    cutoutTitle: f.transitionSheetCutoutTitle,
    cutoutHint: f.transitionSheetCutoutHint,
    cutoutLine: f.transitionSheetCutoutLine,
    languageNames: {
      es: ES.voice.localeEs,
      gl: ES.voice.localeGl,
      ca: ES.voice.localeCa,
      'en-US': ES.voice.localeEnUS,
      'es-DO': ES.voice.localeEsDO,
      eu: ES.voice.localeEu,
    },
    apoyoLabels: Object.fromEntries(
      Object.entries(ES.aula.apoyos).map(([k, v]) => [k, v.label]),
    ),
    andamiajeLabels: ES.aula.ayudas,
    areasLabels: f.areas,
  };

  // Sin consentimiento activo no genera salida
  const denied = await transitionSheet.buildTransitionSupportsHtml(labels, false, 'es');
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'no_consent');
  assert.equal(denied.html, undefined);

  // Con consentimiento activo y includeFamilyNotes = false: HTML A4 válido y SIN nota familiar
  await valeriaFollowUp.setConsent(true);
  const okNoNotes = await transitionSheet.buildTransitionSupportsHtml(labels, false, 'es');
  assert.equal(okNoNotes.ok, true);
  assert.ok(okNoNotes.html && okNoNotes.html.includes('@media print') && okNoNotes.html.includes('@page'));
  assert.ok(okNoNotes.html.includes(f.transitionSheetDisclaimer));
  assert.ok(okNoNotes.html.includes(ES.voice.localeGl));
  assert.equal(okNoNotes.html.includes('Nota íntima solo familia'), false);

  // Con includeFamilyNotes = true: incluye nota familiar
  const okWithNotes = await transitionSheet.buildTransitionSupportsHtml(labels, true, 'es');
  assert.equal(okWithNotes.ok, true);
  assert.ok(okWithNotes.html.includes('Nota íntima solo familia'));
});

test('Fase 2 · Entregable 3: 5 plantillas AT–Educación, 12 micro-retos de aula y lengua dual', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaCartera = loadTs(path.join(ROOT, 'src/valeriaCartera.ts'));
  const aulaMicroRetos = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaMicroRetos.ts'));

  assert.equal(valeriaCartera.BUILT_IN_PAUTA_TEMPLATES.length, 5);
  assert.equal(valeriaCartera.AT_EDU_PAUTA_TEMPLATES.length, 5);
  for (const tpl of valeriaCartera.AT_EDU_PAUTA_TEMPLATES) {
    assert.ok(Object.keys(tpl.counts).length > 0);
    assert.ok(Object.keys(tpl.ambitos).length > 0);
  }

  assert.equal(aulaMicroRetos.TOTAL_AULA_MICRO_RETOS, 12);
  for (const lang of ['es', 'en', 'ca', 'gl']) {
    const cards = aulaMicroRetos.getAulaMicroRetos(lang);
    assert.equal(cards.length, 12);
    assert.ok(cards.every((c) => c.titulo.trim() && c.objetivo.trim() && c.queHacer.trim() && c.queEvitar.trim()));
  }
  const rutinas = new Set(aulaMicroRetos.getAulaMicroRetos('es').map((c) => c.rutina));
  assert.equal(rutinas.size, 6);

  const day = new Date(2026, 11, 10, 9, 30, 0);
  const r1 = await aulaMicroRetos.markAulaMicroRetoDone('aula_mr_llegada_1', day);
  const rDup = await aulaMicroRetos.markAulaMicroRetoDone('aula_mr_llegada_1', day);
  assert.equal(r1.ok, true);
  assert.equal(r1.log.length, 1);
  assert.equal(rDup.log.length, 1);
  const rawLog = mockStorage['@valeria_aula_micro_retos_v1'];
  assert.ok(typeof rawLog === 'string' && rawLog.startsWith('v2:') && !rawLog.includes('aula_mr_llegada_1'));

  await valeriaLocale.setLocale('es');
  const patient = await valeriaPatients.saveActivePatient({ nombre: 'Noa', fecha: '2022-01-02' });
  assert.equal(patient.ok, true);
  const langOk = await valeriaPatients.updateActivePatientSchoolLanguage('en-US');
  assert.equal(langOk, true);
  const updated = await valeriaPatients.readActivePatient();
  assert.equal(updated?.lenguaAula, 'en-US');
  assert.equal(valeriaLocale.getLocale(), 'es');
});

test('Bloque 1.1 · Bitmask de 7 bits alineado 1:1 con APOYOS del aula y valeriaCalmMode', () => {
  const apoyosCodec = loadTs(path.join(ROOT, 'src/valeriaApoyosCodec.ts'));
  const aulaTypes = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaTypes.ts'));
  const aulaSessionLocal = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaSession.ts'));
  const calmLocal = loadTs(path.join(ROOT, 'src/valeriaCalmMode.ts'));

  assert.deepEqual([...apoyosCodec.APOYOS_BITS], [...aulaTypes.APOYOS]);
  assert.equal(apoyosCodec.APOYOS_BITS.length, 7);

  for (let i = 0; i < apoyosCodec.APOYOS_BITS.length; i++) {
    const flag = apoyosCodec.APOYOS_BITS[i];
    const mask = apoyosCodec.apoyosToBitmask([flag]);
    assert.equal(mask, 1 << i);
    assert.deepEqual(apoyosCodec.bitmaskToApoyos(mask), [flag]);
  }
  assert.deepEqual(apoyosCodec.bitmaskToApoyos(127), [...apoyosCodec.APOYOS_BITS]);

  aulaSessionLocal.setActiveAulaSupports(['modo_calma']);
  assert.equal(calmLocal.isCalmModeActive(), true);
  assert.equal(calmLocal.isMotorAccessActive(), false);

  aulaSessionLocal.setActiveAulaSupports(['acceso_motor']);
  assert.equal(calmLocal.isMotorAccessActive(), true);
  assert.equal(calmLocal.isCalmModeActive(), false);

  aulaSessionLocal.setActiveAulaSupports(null);
});

test('Bloque 1.2 · Dispositivos sin vínculo: VALERIA-PASE1 devuelve no_link y VALERIA-APOYOS1 funciona directo', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const apoyosCodec = loadTs(path.join(ROOT, 'src/valeriaApoyosCodec.ts'));
  const aulaTemplates = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaTemplates.ts'));

  const sk = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(32));
  const pub = valeriaCrypto.bytesToB64Url(valeriaCrypto.ed25519.getPublicKey(valeriaCrypto.b64UrlToBytes(sk)));
  const pidHash = valeriaCrypto.bytesToB64Url(valeriaCrypto.randomBytes(16));
  const linkKey = valeriaCrypto.randomBytes(32);

  const supports = {
    apoyos: ['pictogramas', 'sin_ruido', 'modo_calma'],
    andamiajePrioritario: ['visual', 'modelado'],
  };
  const pase = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64: sk,
    pubKey: pub,
    counts: { audicion: 3, tea: 2 },
    ambitos: { audicion: 'C', tea: 'A' },
    apoyos: supports,
    name: 'Laura Gómez',
    role: 'logopeda',
    centre: 'CDIAT',
  });
  const apRes = apoyosCodec.encodeApoyosCode(supports, { origin: 'profesional' });
  assert.equal(apRes.ok, true);

  // Tableta de Aula sin clave de vínculo previa: PASE1 rechaza con no_link; APOYOS1 funciona sin vínculo
  const resPase = await aulaTemplates.importPaseCodeToAulaSteps(pase.code, [], false);
  assert.equal(resPase.ok, false);
  assert.equal(resPase.reason, 'no_link');

  const resApoyos = await aulaTemplates.importPaseCodeToAulaSteps(apRes.code, [], false);
  assert.equal(resApoyos.ok, true);
  assert.equal(resApoyos.soloApoyos, true);
  assert.deepEqual(resApoyos.apoyos, supports);
});

test('Bloque 1.4 · Escape HTML (XSS) en hoja imprimible A4 Transición y Apoyos', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaFollowUp = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
  const transitionSheet = loadTs(path.join(ROOT, 'src/valeriaTransitionSheet.ts'));
  const { ES } = loadTs(path.join(ROOT, 'src/i18n/strings.es.ts'));

  const payloadXss = '<script>alert(1)</script>"\'&';
  const child = await valeriaPatients.saveActivePatient({ nombre: `Lucía ${payloadXss}`, fecha: '2022-05-05' });
  assert.equal(child.ok, true);
  await valeriaPatients.appendLingHistory({ identificados: 5, date: `2026-12-10 ${payloadXss}` });
  await valeriaFollowUp.saveProfileSupports({ apoyos: ['sin_ruido'] });
  await valeriaFollowUp.addNote({ from: 'family', author: 'Mamá', text: `Nota ${payloadXss}` });
  await valeriaFollowUp.setConsent(true);

  const f = ES.followUp;
  const labels = {
    title: f.transitionSheetTitle,
    issuedLabel: f.transitionSheetIssued,
    disclaimer: f.transitionSheetDisclaimer,
    profileLabel: f.transitionSheetProfileFallback,
    sectionLangTitle: f.transitionSheetLangSection,
    homeLangLabel: f.transitionSheetHomeLang,
    schoolLangLabel: f.transitionSheetSchoolLang,
    sameLangFallback: f.schoolLangSame,
    lingReminderTitle: f.transitionSheetLingTitle,
    lingReminderText: f.transitionSheetLingText,
    sectionSupportsTitle: f.transitionSheetSupportsSection,
    supportsActiveLabel: f.transitionSheetSupportsActive,
    noSupportsLabel: f.transitionSheetSupportsNone,
    scaffoldingLabel: f.transitionSheetScaffolding,
    calmStrategyLabel: f.transitionSheetCalm,
    sectionPracticeTitle: f.transitionSheetPracticeSection,
    homePracticeLabel: f.transitionSheetHomePractice,
    aulaPracticeLabel: f.transitionSheetAulaPractice,
    aulaDetails: (au) => `${f.aulaCardSub(au.cutoff, au.period)}`,
    noDataLabel: f.transitionSheetNoData,
    familyNotesTitle: f.transitionSheetNotesTitle,
    cutoutTitle: f.transitionSheetCutoutTitle,
    cutoutHint: f.transitionSheetCutoutHint,
    cutoutLine: f.transitionSheetCutoutLine,
    languageNames: {
      es: ES.voice.localeEs, gl: ES.voice.localeGl, ca: ES.voice.localeCa,
      'en-US': ES.voice.localeEnUS, 'es-DO': ES.voice.localeEsDO, eu: ES.voice.localeEu,
    },
    apoyoLabels: Object.fromEntries(Object.entries(ES.aula.apoyos).map(([k, v]) => [k, v.label])),
    andamiajeLabels: ES.aula.ayudas,
    areasLabels: f.areas,
  };

  const withoutNotes = await transitionSheet.buildTransitionSupportsHtml(labels, false, 'es');
  assert.equal(withoutNotes.ok, true);
  assert.equal(withoutNotes.html.includes('<script>'), false);
  assert.equal(withoutNotes.html.includes('alert(1)'), true);
  assert.equal(withoutNotes.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;'), true);
  assert.equal(withoutNotes.html.includes('Nota &lt;script&gt;'), false);

  const withNotes = await transitionSheet.buildTransitionSupportsHtml(labels, true, 'es');
  assert.equal(withNotes.ok, true);
  assert.equal(withNotes.html.includes('<script>'), false);
  assert.equal(withNotes.html.includes('Nota &lt;script&gt;alert(1)&lt;/script&gt;&quot;&#39;&amp;'), true);
});

test('Bloque 1.5 · Copia .valeria conserva lenguaAula y deleteFamilyPatient borra apoyosPerfil/aulaRetorno sin tocar otros perfiles', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const valeriaFollowUp = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
  const aulaReturnCodec = loadTs(path.join(ROOT, 'src/valeriaAulaReturnCodec.ts'));

  // Perfil 1 con lenguaAula, apoyos, retorno de aula, pauta y vínculo
  const c1 = await valeriaPatients.saveActivePatient({ nombre: 'Hugo', fecha: '2022-03-01' });
  await valeriaPatients.upsertFamilyPatient(c1.record);
  await valeriaPatients.updateActivePatientSchoolLanguage('ca');
  await valeriaFollowUp.createLinkPayload({ asFamily: true });
  await valeriaFollowUp.saveProfileSupports({
    apoyos: ['pictogramas', 'modo_calma'],
    andamiajePrioritario: ['visual'],
  }, 'familia');
  const au1 = aulaReturnCodec.encodeAulaReturnCode({
    cutoff: '2026-12-10', period: '4w', sesiones: 5, logrado: 8, conAyuda: 3, noLogrado: 1,
    ayuda: 'visual', tendencia: 'menos_ayuda', apoyosMask: 1, entorno: 'aula_pt_al',
  }).code;
  await valeriaFollowUp.importAulaReturnCode(au1);
  await valeriaPatients.appendSessionHistory({ name: 'Juego 1', avg: 100 });

  // Round-trip de copia cifrada .valeria
  const exported = await valeriaFollowUp.exportPatientBundle('clave-segura-2026');
  assert.equal(exported.ok, true);
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const restored = await valeriaFollowUp.importPatientBundle(exported.data, 'clave-segura-2026');
  assert.equal(restored.ok, true);
  const loadedAfter = await valeriaPatients.readActivePatient();
  assert.equal(loadedAfter?.lenguaAula, 'ca');
  assert.deepEqual((await valeriaFollowUp.loadProfileSupports()).apoyos, ['pictogramas', 'modo_calma']);
  assert.equal((await valeriaFollowUp.loadAulaReturns()).length, 1);

  // Añadir perfil 2 y comprobar borrado aislado del perfil 1
  const c2 = await valeriaPatients.saveActivePatient({ nombre: 'Vera', fecha: '2023-07-07' });
  await valeriaPatients.upsertFamilyPatient(c2.record);
  await valeriaFollowUp.saveProfileSupports({ apoyos: ['sin_ruido'] }, 'familia');
  await valeriaPatients.appendSessionHistory({ name: 'Juego 2', avg: 90 });

  const prefix1 = valeriaPatients.followKeyPrefixForPid(loadedAfter.pid);
  const prefix2 = valeriaPatients.followKeyPrefixForPid(c2.record.pid);
  const hash1 = valeriaPatients.pidHashForLink(loadedAfter.pid);
  assert.ok(mockStorage[`@valeria_apoyos_perfil_${prefix1}`]);
  assert.ok(mockStorage[`@valeria_aula_retorno_${prefix1}`]);
  assert.ok(mockStorage[`@valeria_apoyos_perfil_${prefix2}`]);

  const delOk = await valeriaPatients.deleteFamilyPatient(loadedAfter.pid);
  assert.equal(delOk, true);
  assert.equal(mockStorage[`@valeria_apoyos_perfil_${prefix1}`], undefined);
  assert.equal(mockStorage[`@valeria_aula_retorno_${prefix1}`], undefined);
  assert.equal(mockStorage[`@valeria_patient_links_${prefix1}`], undefined);
  assert.equal(secureStore[`valeria_link_key_${hash1}`], undefined);
  assert.ok(mockStorage[`@valeria_apoyos_perfil_${prefix2}`]);
  const listLeft = await valeriaPatients.readPatientsList();
  assert.equal(listLeft.length, 1);
  assert.equal(listLeft[0].pid, c2.record.pid);
  const histLeft = await valeriaPatients.readSessionHistory();
  assert.equal(histLeft.length, 1);
  assert.equal(histLeft[0].pid, c2.record.pid);
});

test('Aventuras con Lúa · shuffleNotSolved, word_completion, sound_hunt, premio y es vs es-DO', () => {
  const luaCatalogsFor = loadTs(path.join(ROOT, 'src/AventurasLua/Catalog/luaCatalogsFor.ts'));

  // 1. shuffleNotSolved y sequenceDeck nunca coinciden con el orden resuelto
  const steps = ['A', 'B', 'C', 'D'];
  for (let seed = 1; seed <= 20; seed++) {
    const sh = luaGameLogic.shuffleNotSolved(steps, seed * 97);
    assert.equal(sh.length, 4);
    assert.equal(sh.every((c, i) => c.expectedPos === i), false, `seed ${seed} salió ordenado`);
  }

  // 2. extractMissingLetter y buildLetterChoices (PE_RO -> R, GA_O -> T)
  const perro = luaGameLogic.extractMissingLetter('Perro', 'PE_RO');
  assert.equal(perro.targetLetter, 'R');
  assert.equal(perro.blankIndex, 2);
  const perroChoices = luaGameLogic.buildLetterChoices(perro.targetLetter, 42);
  assert.equal(perroChoices.length, 6);
  assert.equal(new Set(perroChoices).size, 6);
  assert.ok(perroChoices.includes('R'));

  const gato = luaGameLogic.extractMissingLetter('Gato', 'GA_O');
  assert.equal(gato.targetLetter, 'T');
  assert.ok(luaGameLogic.buildLetterChoices(gato.targetLetter, 99).includes('T'));

  // 3. shuffleSoundHunt mezcla objetivos y distractores
  const gamesEs = luaCatalogsFor.luaGamesFor('es');
  const gameS = gamesEs.find((g) => g.id === 'lua_game_06');
  assert.ok(gameS);
  assert.ok(gameS.items.some((x) => x.isTarget === true));
  assert.ok(gameS.items.some((x) => x.isTarget === false));
  assert.ok(!/encierra/i.test(gameS.instructions));
  assert.ok(/toca/i.test(gameS.instructions));
  const mixedS = luaGameLogic.shuffleSoundHunt(gameS.items, 12345);
  assert.equal(mixedS.length, gameS.items.length);

  // 4. areAllQuestionsCorrect bloquea premio si falta respuesta o hay error
  const qs = [
    { id: 'q1', options: [{ id: 'a', isCorrect: true }, { id: 'b', isCorrect: false }] },
    { id: 'q2', options: [{ id: 'c', isCorrect: false }, { id: 'd', isCorrect: true }] },
  ];
  assert.equal(luaGameLogic.areAllQuestionsCorrect(qs, {}), false);
  assert.equal(luaGameLogic.areAllQuestionsCorrect(qs, { q1: 'a' }), false);
  assert.equal(luaGameLogic.areAllQuestionsCorrect(qs, { q1: 'a', q2: 'c' }), false);
  assert.equal(luaGameLogic.areAllQuestionsCorrect(qs, { q1: 'a', q2: 'd' }), true);

  // 5. Separación estricta es vs es-DO
  const g01Es = gamesEs.find((g) => g.id === 'lua_game_01');
  assert.ok(!g01Es.items.some((x) => x.label === 'Casa'));
  assert.ok(g01Es.items.some((x) => x.label === 'Vaca'));

  const g02Es = gamesEs.find((g) => g.id === 'lua_game_02');
  assert.ok(g02Es.items.some((x) => x.label === 'Tambor'));
  assert.ok(!g02Es.items.some((x) => /tambora/i.test(x.label)));
  assert.ok(!g02Es.items.some((x) => x.label === 'Casa'));
  assert.ok(g02Es.items.some((x) => x.label === 'Guitarra'));

  const g03Es = gamesEs.find((g) => g.id === 'lua_game_03');
  assert.notEqual(g03Es.title, 'Frutas de mi isla');
  assert.equal(g03Es.matchWord, true);
  assert.deepEqual(
    g03Es.items.map((x) => x.label),
    ['Plátano', 'Pera', 'Fresa', 'Manzana', 'Naranja', 'Uva'],
  );

  const gamesDo = luaCatalogsFor.luaGamesFor('es-DO');
  assert.ok(gamesDo.find((g) => g.id === 'lua_game_02').items.some((x) => x.label === 'Tambora'));
  assert.equal(gamesDo.find((g) => g.id === 'lua_game_03').title, 'Frutas de mi isla');

  const storiesEs = luaCatalogsFor.luaStoriesFor('es');
  assert.equal(storiesEs.find((s) => s.id === 'lua_story_01').ageBand, '2-3');
  assert.equal(storiesEs.find((s) => s.id === 'lua_story_02').title, 'El gato y la pelota');
  const visibleStoriesEs = storiesEs.flatMap((s) => [
    s.title,
    s.drawingPrompt,
    ...s.paragraphs,
    ...s.newWords.flatMap((w) => [w.word, w.definition]),
    ...s.comprehensionQuestions.flatMap((q) => [q.question, q.hint, ...q.options.map((o) => o.text)]),
  ]);
  assert.ok(visibleStoriesEs.every((txt) => !/gatico/i.test(txt)));

  const storiesDo = luaCatalogsFor.luaStoriesFor('es-DO');
  assert.equal(storiesDo.find((s) => s.id === 'lua_story_02').title, 'El gatico y la pelota');
});

test('Ampliación escolar · ToM (TEA-7..9), Dislexia (DX-7..9), Atención (AT-1..3) y accesibilidad visual', async () => {
  clearMockStorage();
  // 1. Preferencias de accesibilidad visual (alto contraste, tipografía ampliada, audiodescripción)
  await valeriaCalmMode.setHighContrast(true);
  await valeriaCalmMode.setLargeText(true);
  await valeriaCalmMode.setAudioDesc(true);
  await valeriaCalmMode.hydrateAccessibilityPrefs();
  assert.equal(valeriaCalmMode.getHighContrast(), true);
  assert.equal(valeriaCalmMode.getLargeText(), true);
  assert.equal(valeriaCalmMode.getAudioDesc(), true);
  await valeriaCalmMode.setHighContrast(false);
  await valeriaCalmMode.setLargeText(false);
  await valeriaCalmMode.setAudioDesc(false);

  // 2. Nuevo bloque 'atencion' en BLOCKS, BLOCK_ORDER y FOLLOW_AREAS (append-only)
  const blocks = loadTs(path.join(ROOT, 'src/valeriaBlocks.ts'));
  assert.ok(blocks.BLOCK_ORDER.includes('atencion'));
  assert.ok(blocks.BLOCKS.atencion);
  assert.equal(valeriaCarteraCodec.FOLLOW_AREAS[12], 'atencion');

  // 3. Round-trip PASE1 incluyendo frecuencia semanal del área 'atencion'
  const sk = valeriaCrypto.ed25519.utils.randomSecretKey();
  const pk = valeriaCrypto.ed25519.getPublicKey(sk);
  const skB64 = valeriaCrypto.bytesToB64Url(sk);
  const pubB64 = valeriaCrypto.bytesToB64Url(pk);
  const linkKey = valeriaCrypto.randomBytes(32);
  const pidHash = valeriaPatients.pidHashForLink('0123456789abcdef0123456789abcdef');
  const built = valeriaCarteraCodec.buildPase({
    pidHash,
    linkKey,
    skB64,
    pubKey: pubB64,
    counts: { tea: 2, dislexia: 3, atencion: 4 },
    name: 'Equipo Escolar',
    role: 'docente',
  });
  const env = valeriaCarteraCodec.parseEnvelope('PASE1', built.code);
  assert.ok(env);
  const opened = valeriaCarteraCodec.openPase(env, linkKey);
  assert.ok(opened);
  assert.equal(opened.counts.atencion, 4);
  assert.equal(opened.counts.tea, 2);
  assert.equal(opened.counts.dislexia, 3);

  // 4. Metadatos en los 4 idiomas y ejercicios en DB
  const metaMod = loadTs(path.join(ROOT, 'src/valeriaExerciseMeta.ts'));
  const bankMod = loadTs(path.join(ROOT, 'src/valeriaExerciseBank.ts'));
  for (const lang of ['es', 'en', 'ca', 'gl']) {
    assert.ok(metaMod.getTeaMeta(lang).some((m) => m.id === 'tea7'));
    assert.ok(metaMod.getTeaMeta(lang).some((m) => m.id === 'tea8'));
    assert.ok(metaMod.getTeaMeta(lang).some((m) => m.id === 'tea9'));
    assert.ok(metaMod.getDislexiaMeta(lang).some((m) => m.id === 'dx7'));
    assert.ok(metaMod.getDislexiaMeta(lang).some((m) => m.id === 'dx8'));
    assert.ok(metaMod.getDislexiaMeta(lang).some((m) => m.id === 'dx9'));
    assert.equal(metaMod.getAtencionMeta(lang).length, 3);
  }
  const db = bankMod.dbForLocale('es');
  for (const id of ['tea7', 'tea8', 'tea9']) {
    assert.equal(db[id].stage, 'tom');
    assert.ok(Array.isArray(db[id].tomSteps) && db[id].tomSteps.length >= 2);
    assert.ok(db[id].adultMediation && db[id].adultMediation.length > 20);
  }
  assert.ok(Array.isArray(db.dx7.syllableChips) && db.dx7.syllableChips.length >= 2);
  assert.equal(db.dx8.stage, 'choice');
  assert.equal(db.dx9.stage, 'phrase');
  assert.ok(db.at1.waitSec && db.at1.waitSec >= 3);
  assert.equal(db.at2.stage, 'rotation');
  assert.equal(db.at3.stage, 'order');
});







// ── Objetivos compartidos (centro, aula y casa) ─────────────────────────────
const objetivos = loadTs(path.join(ROOT, 'src/ValeriaObjetivos/index.ts'));
const objetivosStore = loadTs(path.join(ROOT, 'src/ValeriaObjetivos/objetivosStore.ts'));
const seguimiento = loadTs(path.join(ROOT, 'src/valeriaFollowUp.ts'));
const objetivosCodec = loadTs(path.join(ROOT, 'src/valeriaObjetivosCodec.ts'));

test('Objetivos · catálogo: el orden no cambia y todo ejercicio citado existe', () => {
  // El código VALERIA-OBJETIVO1 manda la POSICIÓN: lo nuevo se añade siempre al final.
  const ORDEN = 'mira_conmigo pide_quiere pide_ayuda dice_no elige responde_nombre espera_turno imita juega_companero dice_siente piensa_otro sigue_uno sigue_varios entiende_donde contesta_quien sigue_cuento palabras_dia agrupa describe acciones adivina dos_palabras quien_hace uno_muchos cuenta_orden explica adapta_habla oye_sonidos de_donde parecidas escucha_ruido mira_boca pide_repetir silabas primer_sonido junta_sonidos letras_giran lee_seguido traza sabe_despues acepta_cambio vuelve_calma para_piensa busca_fija termina_recoge'.split(' ');
  assert.deepEqual(objetivos.OBJETIVOS.slice(0, ORDEN.length).map((o) => o.id), ORDEN);
  for (const o of objetivos.OBJETIVOS) {
    const citados = [...o.app, ...o.retos, ...o.aula, ...o.casa];
    assert.deepEqual(objetivos.opcionesDe(o.id).map((x) => x.id).sort(), [...citados].sort(), `${o.id}: ejercicio inexistente`);
    assert.ok(o.casa.length, `${o.id}: sin nada para casa`);
    assert.ok(objetivos.sesionDeObjetivos([o.id], { id: 'x', alumnos: ['p'] })?.pasos.length, `${o.id}: sin sesión`);
    for (const lang of ['es', 'en', 'ca', 'gl']) {
      const x = objetivos.textoObjetivo(o.id, lang);
      assert.ok(x && x.escalones.length === 3 && x.enCasa && x.enClase && x.muestro && x.espero && x.amplio, `${o.id} (${lang}): texto incompleto`);
    }
  }
});

test('Objetivos · código: ida y vuelta, alterado, sin datos personales y dentro del QR', () => {
  const { codificarPlan, codificarVuelta, leerCodigoObjetivo, OBJETIVO_PREFIX } = objetivosCodec;
  const ahora = new Date('2026-12-20T10:00:00Z');
  const spec = (id) => objetivos.objetivoPorId(id);
  const items = ['pide_ayuda', 'espera_turno'].map((objetivoId) => ({
    objetivoId, escalon: 2, logros: 3, intentos: 4, ejercicios: [...spec(objetivoId).app, ...spec(objetivoId).casa].slice(0, 4),
  }));
  const c = codificarPlan({ de: 'aula', items, saludo: true, ahora });
  assert.deepEqual(leerCodigoObjetivo(c), { tipo: 'plan', de: 'aula', fecha: '2026-12-20', saludo: true, items });
  // Llega igual por enlace, dentro de un mensaje o partido en dos líneas.
  assert.ok(leerCodigoObjetivo(`valeria://nota?c=${encodeURIComponent(c)}`));
  assert.ok(leerCodigoObjetivo(`Hola, esta semana:\n${c}\nGracias`));
  // Una letra cambiada, un campo de más o un prefijo ajeno: nada.
  const i = OBJETIVO_PREFIX.length + 5;
  assert.equal(leerCodigoObjetivo(c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1)), null);
  assert.equal(leerCodigoObjetivo('VALERIA-NOTA3:abc.def'), null);
  assert.equal(leerCodigoObjetivo(''), null);
  const firmar = (obj) => {
    const b = valeriaCrypto.bytesToB64Url(Buffer.from(JSON.stringify(obj)));
    return `${OBJETIVO_PREFIX}${b}.${nodeCrypto.createHash('sha256').update(`VALERIA-OBJETIVO1|${b}`).digest().subarray(0, 8).toString('base64url')}`;
  };
  assert.ok(leerCodigoObjetivo(firmar({ v: 1, k: 'p', f: 20800, q: 'a', o: [[2, 1, 3, 4]] })));
  assert.equal(leerCodigoObjetivo(firmar({ v: 1, k: 'p', f: 20800, q: 'a', nombre: 'Ana', o: [[2, 1, 3, 4]] })), null);
  assert.equal(leerCodigoObjetivo(firmar({ v: 1, k: 'p', f: 20800, q: 'a', o: [[2, 9, 3, 4]] })), null);
  // La conducta escrita por el adulto no viaja aunque se la pasen.
  const conTexto = codificarPlan({ de: 'aula', items: [{ ...items[0], conducta: 'Ana pide ayuda' }], ahora });
  assert.ok(!Buffer.from(conTexto.slice(OBJETIVO_PREFIX.length).split('.')[0], 'base64url').toString().includes('Ana'));
  const v = [{ objetivoId: 'pide_ayuda', escalon: 1, dias: 5, solo: 4, ayuda: 2, todavia: 1, noEncaja: true }];
  assert.deepEqual(leerCodigoObjetivo(codificarVuelta({ items: v, ahora })).items, [{ ...v[0], fecha: '2026-12-20' }]);
  // El peor caso de verdad: los dos objetivos con los ejercicios de id más largo.
  const largo = [...objetivos.OBJETIVOS].map((o) => ({
    objetivoId: o.id, escalon: 3, logros: 4, intentos: 5,
    ejercicios: [...o.app, ...o.retos, ...o.aula, ...o.casa].sort((a, b) => b.length - a.length).slice(0, 4),
  })).sort((a, b) => b.ejercicios.join('').length - a.ejercicios.join('').length).slice(0, 2);
  const enlace = seguimiento.NOTE_URL_PREFIX + encodeURIComponent(codificarPlan({ de: 'centro', items: largo, saludo: true, ahora }));
  assert.ok(enlace.length <= seguimiento.MAX_QR_CHARS, `no cabe en el QR: ${enlace.length}`);
});

test('Objetivos · propuesta: sube, sigue o baja según lo apuntado, y nunca sola', () => {
  const a = objetivos.asignar('pide_quiere', new Date('2026-12-01'));
  const r = (d, resultado) => ({ pid: 'p', actividadId: 'objetivo:pide_quiere', fecha: `2026-12-0${d}`, resultado });
  const bien = [r(2, 'logrado'), r(2, 'logrado'), r(3, 'logrado'), r(3, 'no_logrado')];
  const mal = [r(2, 'no_logrado'), r(2, 'no_logrado'), r(3, 'logrado'), r(3, 'no_logrado')];
  const tipos = [[a, []], [a, bien], [{ ...a, escalon: 2 }, mal], [{ ...a, escalon: 3 }, bien]].map(([x, rs]) => objetivos.propuesta(x, rs, 'p'));
  assert.equal(new Set(tipos.map((x) => JSON.stringify(x))).size, 4, JSON.stringify(tipos));
  assert.equal(a.escalon, 1);
});

test('Objetivos · plan a casa, vuelta al aula, copia y borrado', async () => {
  clearMockStorage();
  valeriaCrypto.__resetMasterKeyCache?.();
  const aulaStore = loadTs(path.join(ROOT, 'src/ValeriaAula/aulaStore.ts'));
  const cartera = loadTs(path.join(ROOT, 'src/valeriaCartera.ts'));
  const { STORAGE_KEYS } = loadTs(path.join(ROOT, 'src/valeriaTheme.ts'));
  const al = await aulaStore.crearAlumno({ alias: 'Conejo', avatar: { icon: 'rabbit', color: '#7fe3dd' }, lingua: 'es' });
  const aula = { ambito: 'aula', id: al.pid };
  const casa = { ambito: 'casa' };

  // Sin perfil en casa no se guarda nada, y se dice.
  assert.equal(await objetivosStore.ponerObjetivo(casa, 'pide_ayuda'), 'error');
  const nene = await valeriaPatients.saveActivePatient({ nombre: 'Vera', fecha: '2022-09-01' });
  await valeriaPatients.upsertFamilyPatient(nene.record);

  // Dos como mucho: el tercero no entra ni borra a nadie.
  assert.equal(await objetivosStore.ponerObjetivo(aula, 'pide_ayuda', { conducta: 'Vera me da el bote' }), 'ok');
  assert.equal(await objetivosStore.ponerObjetivo(aula, 'espera_turno'), 'ok');
  assert.equal(await objetivosStore.ponerObjetivo(aula, 'elige'), 'lleno');
  const enAula = await objetivosStore.leerFicha(aula);
  assert.deepEqual(enAula.activos.map((x) => x.objetivoId), ['pide_ayuda', 'espera_turno']);

  // Del aula a casa.
  const plan = objetivosCodec.leerCodigoObjetivo(objetivosCodec.codificarPlan({ de: 'aula', items: enAula.activos }));
  assert.equal((await objetivosStore.recibirPlan(casa, plan)).puestos.length, 2);
  const r1 = await objetivosStore.apuntar(casa, 'pide_ayuda', 'logrado');
  const r2 = await objetivosStore.apuntar(casa, 'pide_ayuda', 'con_ayuda');
  assert.ok(r1 && r2 && r1.pid === 'casa');
  assert.equal(await objetivosStore.desapuntar(casa, r2), true);

  // De casa al aula: solo números.
  const fichaCasa = await objetivosStore.leerFicha(casa);
  assert.equal(fichaCasa.activos.some((x) => x.conducta), false);
  const vuelta = objetivosCodec.leerCodigoObjetivo(objetivosCodec.codificarVuelta({ items: objetivosStore.vueltaDe(fichaCasa) }));
  assert.equal(await objetivosStore.recibirVuelta(aula, vuelta), 2);
  const { casa: dicho } = (await objetivosStore.leerFicha(aula)).activos[0];
  assert.equal(dicho.dias, 1); assert.equal(dicho.solo, 1); assert.equal(dicho.ayuda, 0);

  // Lo guardado va cifrado.
  for (const [k, v] of Object.entries(mockStorage)) if (k.includes('objetivos')) assert.ok(!/pide_ayuda|Vera/.test(v), k);

  // Al borrar al alumno, al niño de la cartera o el perfil, se va lo suyo.
  await aulaStore.eliminarAlumno(al.pid);
  assert.equal((await objetivosStore.leerFicha(aula)).activos.length, 0);
  const idC = (await cartera.addPatientUnlinked({ alias: 'Marea', edad: '4 años' })).entry.id;
  assert.equal(await objetivosStore.ponerObjetivo({ ambito: 'centro', id: idC }, 'elige'), 'ok');
  assert.equal(await cartera.removeFromCartera(idC), true);
  assert.equal((await objetivosStore.leerFicha({ ambito: 'centro', id: idC })).activos.length, 0);
  assert.ok(Object.keys(mockStorage).some((k) => k.startsWith(STORAGE_KEYS.objetivosCasa)));
  await valeriaPatients.deleteFamilyPatient(nene.record.pid);
  assert.ok(!Object.keys(mockStorage).some((k) => k.startsWith(STORAGE_KEYS.objetivosCasa)));
});
