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
