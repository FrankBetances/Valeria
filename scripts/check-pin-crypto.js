#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Gate del PIN rápido sin romper los PIN guardados (12/12/2026)
 *   node scripts/check-pin-crypto.js
 *
 * Frank: «el PIN es lento de cojones: tarda en crearse, en funcionar y en
 * cerrar; que no se rompa la app». Este gate comprueba que:
 *   1. un PIN guardado con el cálculo de siempre sigue abriendo, con y sin el
 *      módulo nativo, y también si el módulo nativo falla o da otro resultado;
 *   2. con el módulo nativo sano, las 100 000 rondas las hace el nativo;
 *   3. el mismo PIN, ya comprobado, no se vuelve a calcular (cerrar y salir al
 *      instante), y un PIN equivocado sí pasa siempre por el cálculo entero;
 *   4. quitar un profesional olvida su PIN recordado;
 *   5. el PIN de aula antiguo sigue funcionando;
 *   6. las piezas están montadas: plugin en app.json, módulo Kotlin sin
 *      PBEKeySpec, teclado con indicador de espera.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
let fallos = 0;
const fallo = (msg) => { fallos += 1; console.error('  ✖ ' + msg); };
const ok = (msg) => console.log('  ✓ ' + msg);
const check = (cond, msgOk, msgFail) => (cond ? ok(msgOk) : fallo(msgFail));

const origLoad = Module._load;
let stubs = {};
let tsCache = new Map();

function loadTsFixed(absFile) {
  if (tsCache.has(absFile)) return tsCache.get(absFile).exports;
  const compiled = ts.transpileModule(fs.readFileSync(absFile, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const m = new Module(absFile, null);
  m.filename = absFile;
  m.paths = Module._nodeModulePaths(path.dirname(absFile));
  tsCache.set(absFile, m);
  m._compile(compiled, absFile);
  return m.exports;
}

Module._load = function (req, parent) {
  if (stubs[req]) return stubs[req];
  if (parent && (req.startsWith('./') || req.startsWith('../'))) {
    const base = path.resolve(path.dirname(parent.filename), req);
    for (const ext of ['.ts', '.tsx']) {
      if (fs.existsSync(base + ext)) return loadTsFixed(base + ext);
    }
  }
  return origLoad.apply(this, arguments);
};

const b64u = (buf) => Buffer.from(buf).toString('base64url');

/** Puente nativo simulado con el PBKDF2 de Node (el mismo estándar que javax.crypto). */
function nodeBridge(stats, mode = 'good') {
  return {
    pbkdf2Sha256: async (passB64, saltB64, iterations, dkLen) => {
      stats.calls += 1;
      if (iterations >= 100000) stats.full += 1;
      if (mode === 'throws') throw new Error('módulo roto');
      const out = crypto.pbkdf2Sync(Buffer.from(passB64, 'base64url'), Buffer.from(saltB64, 'base64url'), iterations, dkLen, 'sha256');
      if (mode === 'wrong') out[0] ^= 0xff;
      return b64u(out);
    },
  };
}

function freshApp(bridge) {
  const asyncMem = new Map();
  const secureMem = new Map();
  tsCache = new Map();
  stubs = {
    'react-native': { Platform: { OS: 'android' }, NativeModules: bridge ? { ValeriaPinCrypto: bridge } : {} },
    '@react-native-async-storage/async-storage': {
      __esModule: true,
      default: {
        getItem: async (k) => (asyncMem.has(k) ? asyncMem.get(k) : null),
        setItem: async (k, v) => { asyncMem.set(k, String(v)); },
        removeItem: async (k) => { asyncMem.delete(k); },
        multiRemove: async (ks) => { ks.forEach((k) => asyncMem.delete(k)); },
        getAllKeys: async () => [...asyncMem.keys()],
      },
    },
    'expo-secure-store': {
      getItemAsync: async (k) => (secureMem.has(k) ? secureMem.get(k) : null),
      setItemAsync: async (k, v) => { secureMem.set(k, String(v)); },
      deleteItemAsync: async (k) => { secureMem.delete(k); },
    },
    'expo-crypto': { getRandomBytes: (len) => new Uint8Array(crypto.randomBytes(len)) },
  };
  return {
    cryptoMod: loadTsFixed(path.join(ROOT, 'src', 'valeriaCrypto.ts')),
    theme: loadTsFixed(path.join(ROOT, 'src', 'valeriaTheme.ts')),
    follow: loadTsFixed(path.join(ROOT, 'src', 'valeriaFollowUp.ts')),
  };
}

/** Siembra un profesional tal como lo guardaba la versión anterior (cálculo síncrono en JavaScript). */
async function seedOldPro(app, pin) {
  const salt = new Uint8Array(crypto.randomBytes(16));
  const hash = app.cryptoMod.bytesToHex(app.cryptoMod.pbkdf2Sha256(pin, salt, 100000, 32));
  await app.follow.writeEnc(app.theme.STORAGE_KEYS.profesionales, [{
    id: 'old01', name: 'Dra. Antigua', role: 'logopeda', centre: 'CS Norte',
    pinSalt: app.cryptoMod.bytesToB64Url(salt), pinIter: 100000, pinHash: hash,
    createdAt: '2026-11-01T10:00:00.000Z',
  }]);
}

(async () => {
  // 1. Compatibilidad: el PIN guardado antes abre en las cuatro situaciones.
  for (const [label, mode] of [['sin módulo nativo', null], ['con módulo nativo sano', 'good'], ['con módulo nativo que da otro resultado', 'wrong'], ['con módulo nativo que falla', 'throws']]) {
    const stats = { calls: 0, full: 0 };
    const app = freshApp(mode ? nodeBridge(stats, mode) : null);
    await seedOldPro(app, '2580');
    const pro = await app.follow.verifyPin('2580');
    check(pro?.name === 'Dra. Antigua', `PIN guardado antes abre ${label}`, `el PIN guardado antes NO abre ${label}`);
    app.follow.clearCurrentPro();
    const bad = await app.follow.verifyPin('1111');
    check(bad === null, `PIN equivocado rechazado ${label}`, `un PIN equivocado abrió ${label}`);
    if (mode === 'good') check(stats.full >= 1, 'con el módulo sano, las 100 000 rondas las hace el nativo', 'el módulo nativo sano no se usó');
    if (mode === 'wrong') check(stats.full === 0, 'un módulo nativo que no coincide se descarta antes de usarlo', 'se usó un módulo nativo que daba otro resultado');
  }

  // 2. Recuerdo en memoria: el mismo PIN no se recalcula; uno equivocado, siempre.
  {
    const stats = { calls: 0, full: 0 };
    const app = freshApp(nodeBridge(stats, 'good'));
    await seedOldPro(app, '2580');
    await app.follow.verifyPin('2580');
    const afterFirst = stats.full;
    app.follow.clearCurrentPro();
    const again = await app.follow.verifyPin('2580');
    check(again?.name === 'Dra. Antigua' && stats.full === afterFirst,
      'el PIN ya comprobado vuelve a abrir sin recalcular (cerrar y salir al instante)',
      `el PIN ya comprobado se recalculó (${stats.full - afterFirst} veces)`);
    await app.follow.verifyPin('9999');
    check(stats.full > afterFirst, 'un PIN equivocado pasa siempre por el cálculo entero', 'un PIN equivocado no se calculó');
    const lock = await app.follow.getPinLockStatus();
    check(lock.fails === 1, 'el fallo cuenta para el bloqueo progresivo', `el contador de fallos quedó en ${lock.fails}`);

    // 3. Alta: PIN repetido rechazado; el nuevo abre sin recalcular.
    const taken = await app.follow.addPro({ name: 'Otra', role: 'orl', centre: '', pin: '2580' });
    check(taken === 'pinTaken', 'un PIN ya usado por otro profesional se rechaza al crear', `crear con un PIN ya usado devolvió ${taken}`);
    const created = await app.follow.addPro({ name: 'Dr. Nuevo', role: 'orl', centre: 'H. Central', pin: '4613' });
    const beforeNew = stats.full;
    app.follow.clearCurrentPro();
    const nuevo = await app.follow.verifyPin('4613');
    check(created === null && nuevo?.name === 'Dr. Nuevo' && stats.full === beforeNew,
      'el PIN recién creado abre al momento', 'el PIN recién creado no abrió o se recalculó');

    // 4. Quitar al profesional olvida su PIN recordado.
    await app.follow.removePro(nuevo.id);
    app.follow.clearCurrentPro();
    check((await app.follow.verifyPin('4613')) === null, 'quitar un profesional olvida su PIN recordado', 'el PIN de un profesional quitado sigue abriendo');
  }

  // 5. PIN de aula antiguo.
  {
    const stats = { calls: 0, full: 0 };
    const app = freshApp(nodeBridge(stats, 'good'));
    const store = loadTsFixed(path.join(ROOT, 'src', 'ValeriaAula', 'aulaStore.ts'));
    check(await store.setAulaPin('4821'), 'el PIN de aula antiguo se guarda', 'el PIN de aula antiguo no se guardó');
    check((await store.verifyAulaPin('4821')).ok, 'el PIN de aula antiguo abre', 'el PIN de aula antiguo no abre');
    check(!(await store.verifyAulaPin('1234')).ok, 'un PIN de aula equivocado se rechaza', 'un PIN de aula equivocado abrió');
    void app;
  }

  // 6. Piezas montadas.
  const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
  check(appJson.expo.plugins.includes('./plugins/withValeriaPinCrypto'), 'plugin del PIN nativo en app.json', 'falta ./plugins/withValeriaPinCrypto en app.json');
  const kt = fs.readFileSync(path.join(ROOT, 'android-native/valeria-pin-crypto/src/main/java/eu/futureforkids/valeria/pincrypto/Pbkdf2Sha256.kt'), 'utf8');
  check(/HmacSHA256/.test(kt) && !/PBEKeySpec/.test(kt), 'el módulo Kotlin calcula sobre bytes con HmacSHA256', 'el módulo Kotlin usa PBEKeySpec o no usa HmacSHA256');
  const pad = fs.readFileSync(path.join(ROOT, 'src/ui/PinPad.tsx'), 'utf8');
  check(/busy \? <ActivityIndicator/.test(pad), 'el teclado del PIN enseña la espera', 'el teclado del PIN no enseña la espera');
  const follow = fs.readFileSync(path.join(ROOT, 'src/valeriaFollowUp.ts'), 'utf8');
  const aula = fs.readFileSync(path.join(ROOT, 'src/ValeriaAula/aulaStore.ts'), 'utf8');
  check(!/pbkdf2Sha256\(/.test(follow) && !/pbkdf2Sha256\(/.test(aula), 'ningún PIN se calcula ya congelando la pantalla', 'queda un cálculo síncrono del PIN');

  console.log(fallos === 0 ? '\n✅ check-pin-crypto en verde.' : `\n❌ ${fallos} fallo(s) en check-pin-crypto.`);
  process.exit(fallos === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
