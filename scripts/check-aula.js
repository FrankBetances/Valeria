#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Gate del Modo aula (docs/PLAN-SONNET-2026-11-29.md P4.4)
 *   node scripts/check-aula.js
 *
 * Estático (las 5 de P4.4):
 *   1. `Alumno` no tiene nombre, fecha, nhc, email, tel ni patologia.
 *   2. Toda pantalla src/ValeriaAula/*Screen.tsx usa ScreenHeader.
 *   3. appendSessionHistory añade el `pid` del perfil activo.
 *   4. La gamificación de las familias sigue usando STORAGE_KEYS.juego.
 *   5. Las claves aula.* existen en los cuatro catálogos (es, en, ca, gl) y
 *      las que usan las pantallas del aula existen.
 *
 * Dinámico (AsyncStorage simulado, sin dispositivo):
 *   a. una familia con un perfil guarda y lee igual que antes;
 *   b. dos alumnos guardan historial y XP por separado, todo cifrado;
 *   c. tras endAulaSession() vuelve el perfil familiar previo, y también tras
 *      un cierre de la app a mitad de turno;
 *   d. el catálogo usa ids y rutas que existen de verdad.
 * ========================================================================== */
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const Module = require('module');
const path = require('path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let failed = 0;
const results = [];
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { results.push(`  ok   ${name}`); })
    .catch((e) => { failed++; results.push(`  FALLA ${name}\n       ${e.message}`); });
}

// ── 1 · Alumno sin datos personales ─────────────────────────────────────────
function interfaceBody(src, name) {
  const m = new RegExp(`export interface ${name}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(src);
  assert(m, `no se encuentra la interfaz ${name}`);
  return m[1];
}
const PROHIBIDOS = ['nombre', 'fecha', 'nhc', 'email', 'tel', 'patologia'];

// ── 5 · claves aula.* en los cuatro catálogos ───────────────────────────────
function aulaKeys(file, exportName) {
  const sf = ts.createSourceFile(file, read(file), ts.ScriptTarget.ES2020, true);
  let root = null;
  sf.forEachChild((n) => {
    if (ts.isVariableStatement(n)) {
      for (const d of n.declarationList.declarations) {
        if (d.name.getText() === exportName && d.initializer) {
          let init = d.initializer;
          while (init && (ts.isAsExpression(init) || ts.isParenthesizedExpression(init))) init = init.expression;
          root = init;
        }
      }
    }
  });
  assert(root && ts.isObjectLiteralExpression(root), `${file}: no se encuentra \`${exportName}\``);
  const keyOf = (p) => (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : null);
  const prop = root.properties.find((p) => keyOf(p) === 'aula');
  if (!prop) return null;
  const init = prop.initializer;
  assert(ts.isObjectLiteralExpression(init), `${file}: \`aula\` no es un objeto`);
  return init.properties.map(keyOf).filter(Boolean).sort();
}

// ── Cargador de TypeScript con mocks, para la parte dinámica ───────────────
const mem = new Map();
const secure = new Map();
const origLoad = Module._load;
const rnStub = new Proxy(function () {}, {
  get: (_t, k) => (k === '__esModule' ? false : k === 'Platform' ? { OS: 'android' }
    // Sin módulos nativos: un simulacro que nunca contesta dejaba el gate a medias y en verde.
    : k === 'NativeModules' ? {} : rnStub),
  apply: () => rnStub,
  construct: () => rnStub,
});
Module._load = function (request, parent, isMain) {
  if (request === '@react-native-async-storage/async-storage') {
    const api = {
      getItem: async (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: async (k, v) => { mem.set(k, String(v)); },
      removeItem: async (k) => { mem.delete(k); },
      multiGet: async (keys) => keys.map((k) => [k, mem.has(k) ? mem.get(k) : null]),
    };
    return { default: api, ...api };
  }
  if (request === 'expo-secure-store') {
    return {
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
      getItemAsync: async (k) => (secure.has(k) ? secure.get(k) : null),
      setItemAsync: async (k, v) => { secure.set(k, String(v)); },
      deleteItemAsync: async (k) => { secure.delete(k); },
    };
  }
  if (request === 'expo-crypto') {
    return {
      getRandomBytes: (n) => new Uint8Array(crypto.randomBytes(n)),
      getRandomBytesAsync: async (n) => new Uint8Array(crypto.randomBytes(n)),
    };
  }
  if (request === 'expo-notifications') {
    return {
      AndroidImportance: { MAX: 5 }, AndroidNotificationVisibility: { PUBLIC: 1 },
      SchedulableTriggerInputTypes: { DAILY: 'daily' },
      setNotificationHandler: () => {}, setNotificationChannelAsync: async () => {},
      getPermissionsAsync: async () => ({ granted: true }),
      requestPermissionsAsync: async () => ({ granted: true }),
      scheduleNotificationAsync: async () => {}, cancelAllScheduledNotificationsAsync: async () => {},
    };
  }
  if (request === 'expo-audio' || request === 'expo-file-system') return null;
  if (request === 'react-native' || request.startsWith('react-native-') || request.startsWith('@react-native')
    || request.startsWith('expo') || request.startsWith('lucide-react-native')) {
    try { return origLoad.apply(this, arguments); } catch (e) { return rnStub; }
  }
  return origLoad.apply(this, arguments);
};
for (const ext of ['.ts', '.tsx']) {
  require.extensions[ext] = (mod, filename) => {
    const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true, resolveJsonModule: true,
      },
    });
    mod._compile(out.outputText, filename);
  };
}
const load = (rel) => require(path.join(ROOT, rel));

async function main() {
  // 1
  await check('1 · Alumno no tiene nombre, fecha, nhc, email, tel ni patologia', () => {
    const body = interfaceBody(read('src/ValeriaAula/aulaTypes.ts'), 'Alumno');
    const campos = [...body.matchAll(/^\s*(\w+)\??\s*:/gm)].map((m) => m[1]);
    assert(campos.includes('pid') && campos.includes('alias'), 'Alumno debe tener pid y alias');
    for (const f of PROHIBIDOS) assert(!campos.includes(f), `Alumno tiene el campo prohibido «${f}»`);
  });

  // 2
  await check('2 · toda pantalla src/ValeriaAula/*Screen.tsx usa ScreenHeader', () => {
    const dir = path.join(ROOT, 'src/ValeriaAula');
    const pantallas = fs.readdirSync(dir).filter((f) => /Screen\.tsx$/.test(f));
    for (const f of pantallas) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8');
      assert(/<ScreenHeader[\s>]/.test(src) && /from ['"][^'"]*ui\/ScreenHeader['"]/.test(src), `${f} no usa ScreenHeader`);
    }
    results.push(`       (${pantallas.length} pantalla(s) del aula revisada(s))`);
  });

  // 3
  await check('3 · appendSessionHistory añade el pid del perfil activo', () => {
    const src = read('src/valeriaPatients.ts');
    const i = src.indexOf('export async function appendSessionHistory');
    assert(i >= 0, 'no existe appendSessionHistory');
    const cuerpo = src.slice(i, src.indexOf('\n}\n', i));
    assert(/readActivePatient\(\)/.test(cuerpo), 'appendSessionHistory no lee el perfil activo');
    assert(/\{ \.\.\.entry, pid \}/.test(cuerpo), 'appendSessionHistory no añade `pid` a la entrada');
    assert(/!\('pid' in/.test(cuerpo), 'appendSessionHistory debe respetar el pid que la entrada ya traiga');
  });

  // 4
  await check('4 · la gamificación de familias sigue usando STORAGE_KEYS.juego', () => {
    assert(/juego:\s*'@valeria_juego'/.test(read('src/valeriaTheme.ts')), 'STORAGE_KEYS.juego ya no es @valeria_juego');
    const src = read('src/valeriaGamification.ts');
    assert(/AsyncStorage\.getItem\(STORAGE_KEYS\.juego\)/.test(src), 'loadGame de familias no lee STORAGE_KEYS.juego');
    assert(/AsyncStorage\.setItem\(STORAGE_KEYS\.juego,/.test(src), 'registerSession de familias no escribe STORAGE_KEYS.juego');
    assert(/activeStudentPid\(\)/.test(src) && /kind|alumno/i.test(src), 'la clave por alumno debe decidirla el perfil activo `alumno`');
  });

  // 5
  await check('5 · las claves aula.* existen en es, en, ca y gl', () => {
    const por = {
      es: aulaKeys('src/i18n/strings.es.ts', 'ES'), en: aulaKeys('src/i18n/strings.en.ts', 'EN'),
      ca: aulaKeys('src/i18n/strings.ca.ts', 'CA'), gl: aulaKeys('src/i18n/strings.gl.ts', 'GL'),
    };
    const hay = Object.entries(por).filter(([, v]) => v);
    assert(hay.length === 0 || hay.length === 4, `el espacio \`aula\` solo existe en ${hay.map(([k]) => k).join(', ')}`);
    if (hay.length === 4) {
      for (const l of ['en', 'ca', 'gl']) {
        assert.deepStrictEqual(por[l], por.es, `aula.* de ${l} no coincide con es`);
      }
    }
    // Todo `t.aula.X` que usen las pantallas debe existir.
    const dir = path.join(ROOT, 'src/ValeriaAula');
    const usadas = new Set();
    for (const f of fs.readdirSync(dir).filter((x) => /\.tsx?$/.test(x))) {
      for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\bt\.aula\.(\w+)/g)) usadas.add(m[1]);
    }
    for (const k of usadas) assert(por.es && por.es.includes(k), `falta la clave aula.${k} en los catálogos`);
    results.push(`       (${por.es ? por.es.length : 0} claves aula.*, ${usadas.size} usadas por pantallas)`);
  });

  // ── Dinámico ──────────────────────────────────────────────────────────────
  const T = load('src/valeriaTheme.ts');
  const patients = load('src/valeriaPatients.ts');
  const game = load('src/valeriaGamification.ts');
  const store = load('src/ValeriaAula/aulaStore.ts');
  const aula = load('src/ValeriaAula/aulaSession.ts');
  const K = T.STORAGE_KEYS;
  const reset = () => { mem.clear(); secure.clear(); patients.setStudentTurnLive(false); };
  const aulaJuegoKeys = () => [...mem.keys()].filter((k) => k.startsWith(`${K.aulaJuego}_`));
  const familia = { nombre: 'Leo', fecha: '2020-02-02', tutor: 'Ana', lingua: 'es', pid: '0123456789abcdef0123456789abcdef' };
  const alta = (alias) => store.crearAlumno({ alias, avatar: { icon: 'cat', color: '#e8603c' }, lingua: 'gl', apoyos: ['sin_ruido'] });

  await check('a · una familia con un perfil guarda y lee igual que antes', async () => {
    reset();
    await patients.saveActivePatient(familia);
    // Una entrada antigua sin pid sigue leyéndose.
    const legacy = [{ fecha: '2026-01-01', bloque: 'lenguaje', avg: 2 }];
    await require(path.join(ROOT, 'src/valeriaCrypto.ts')).writeEncryptedJSON(K.historial, legacy);
    await patients.appendSessionHistory({ fecha: '2026-11-29', bloque: 'tea', avg: 3 });
    const hist = await patients.readSessionHistory();
    assert.strictEqual(hist.length, 2);
    assert.deepStrictEqual(hist[0], legacy[0], 'la entrada antigua cambió');
    assert.deepStrictEqual(hist[1], { fecha: '2026-11-29', bloque: 'tea', avg: 3, pid: familia.pid });
    // XP: misma clave de siempre, JSON en claro, mismas entradas.
    const r = await game.registerSession(3, 4);
    const raw = JSON.parse(mem.get(K.juego));
    assert.deepStrictEqual(Object.keys(raw).sort(), ['badges', 'bestStreak', 'lastDay', 'perfects', 'sessions', 'streak', 'xp']);
    assert.strictEqual(raw.sessions, 1);
    assert.strictEqual(raw.xp, r.xpGained);
    assert(raw.badges.includes('primera') && raw.badges.includes('perfecta'));
    assert.strictEqual(aulaJuegoKeys().length, 0, 'una familia no debe crear claves de juego del aula');
    assert.strictEqual((await game.loadGame()).xp, r.xpGained);
    const act = await patients.readActivePatient();
    assert.strictEqual(act.nombre, 'Leo');
    assert.strictEqual(act.kind, undefined);
  });

  await check('b · dos alumnos guardan historial y XP por separado, cifrados', async () => {
    reset();
    await patients.saveActivePatient(familia);
    await game.registerSession(3, 4); // XP de la familia
    const famXp = JSON.parse(mem.get(K.juego)).xp;
    const A = await alta('Sol');
    const B = await alta('Nube');
    assert.notStrictEqual(A.pid, B.pid);
    assert(/^[0-9a-f]{32}$/.test(A.pid), 'el pid debe ser randomHex(16)');

    assert.strictEqual(await aula.beginStudentTurn(A), true);
    const act = await patients.readActivePatient();
    assert.deepStrictEqual({ pid: act.pid, nombre: act.nombre, kind: act.kind, lingua: act.lingua },
      { pid: A.pid, nombre: 'Sol', kind: 'alumno', lingua: 'gl' });
    const rA = await game.registerSession(3, 5);
    await patients.appendSessionHistory({ bloque: 'tea' });
    assert.strictEqual(await aula.beginStudentTurn(B), true); // turno seguido: el previo sigue siendo la familia
    const rB = await game.registerSession(1, 2);
    await patients.appendSessionHistory({ bloque: 'pares' });
    await patients.appendSessionHistory({ bloque: 'pares', pid: 'no-lo-pisa' });

    assert.strictEqual(aulaJuegoKeys().length, 2);
    const gA = await game.loadStudentGame(A.pid);
    const gB = await game.loadStudentGame(B.pid);
    assert.strictEqual(gA.xp, rA.xpGained);
    assert.strictEqual(gB.xp, rB.xpGained);
    assert.notStrictEqual(gA.xp, gB.xp);
    assert.strictEqual(gA.sessions, 1); assert.strictEqual(gB.sessions, 1);
    assert.strictEqual(JSON.parse(mem.get(K.juego)).xp, famXp, 'el XP de la familia no debe moverse');
    for (const k of [...aulaJuegoKeys(), K.aulaAlumnos, K.aulaPerfilPrevio, K.aulaHistorial, K.registro]) {
      assert(String(mem.get(k)).startsWith('v2:'), `${k} no está cifrado en v2`);
    }
    // Las sesiones de alumnos NO entran en el historial de la familia (Resultados).
    assert.strictEqual((await patients.readSessionHistory()).length, 0, 'sesiones de alumnos en el historial de la familia');
    const hist = await patients.readAulaSessionHistory();
    assert.strictEqual(hist.filter((h) => h.pid === A.pid).length, 1);
    assert.strictEqual(hist.filter((h) => h.pid === B.pid).length, 1);
    assert(hist.some((h) => h.pid === 'no-lo-pisa'), 'una entrada con pid propio conserva el suyo');
    // Un alumno temporal nunca entra en la lista de familias.
    const lista = await patients.readPatientsList();
    assert(!lista.some((p) => p.kind === 'alumno'), 'el alumno se coló en la lista de familias');
    // Eliminar alumno borra sus registros, su juego y su historial.
    await store.appendRegistro({ pid: A.pid, actividadId: 'bloque:tea1', fecha: new Date().toISOString(), resultado: 'logrado' });
    await store.appendRegistro({ pid: B.pid, actividadId: 'bloque:tea1', fecha: new Date().toISOString(), resultado: 'con_ayuda', ayuda: 'verbal' });
    await aula.endAulaSession();
    await store.eliminarAlumno(A.pid);
    assert.strictEqual((await store.readRegistros()).filter((r) => r.pid === A.pid).length, 0);
    assert.strictEqual((await store.readRegistros()).filter((r) => r.pid === B.pid).length, 1);
    assert.strictEqual((await store.readAlumnos()).length, 1);
    assert.strictEqual(aulaJuegoKeys().length, 1);
    assert.strictEqual((await patients.readAulaSessionHistory()).filter((h) => h.pid === A.pid).length, 0);
  });

  await check('c · tras endAulaSession() vuelve el perfil familiar previo', async () => {
    reset();
    await patients.saveActivePatient(familia);
    const loc = load('src/valeriaLocale.ts');
    await loc.setLocale('es');
    const A = await alta('Sol'); // idioma de trabajo: gl
    await aula.beginStudentTurn(A);
    await aula.beginStudentTurn(A);
    assert.strictEqual((await patients.readActivePatient()).kind, 'alumno');
    assert.strictEqual(loc.getLocale(), 'gl', 'el turno no aplica el idioma de trabajo del alumno');
    assert.strictEqual(await aula.endAulaSession(), true);
    assert.strictEqual(loc.getLocale(), 'es', 'al salir del aula no vuelve la variedad anterior');
    const act = await patients.readActivePatient();
    assert.strictEqual(act.nombre, 'Leo'); assert.strictEqual(act.pid, familia.pid);
    assert.strictEqual(mem.has(K.aulaPerfilPrevio), false, 'no queda copia del perfil previo');
    // Sin perfil previo: tras el aula no queda ninguno activo.
    reset();
    const B = await alta('Nube');
    await aula.beginStudentTurn(B);
    await aula.endAulaSession();
    assert.strictEqual(await patients.readActivePatient(), null);
  });

  await check('c2 · si la app se cierra a mitad de turno, el perfil familiar vuelve', async () => {
    for (const via of ['readActivePatient', 'loadGame', 'appendSessionHistory', 'recoverAulaSession']) {
      reset();
      await patients.saveActivePatient(familia);
      const A = await alta('Sol');
      await aula.beginStudentTurn(A);
      patients.setStudentTurnLive(false); // cierre y nuevo arranque: el indicador vive solo en memoria
      if (via === 'readActivePatient') await patients.readActivePatient();
      if (via === 'loadGame') await game.loadGame();
      if (via === 'appendSessionHistory') await patients.appendSessionHistory({ bloque: 'tea' });
      if (via === 'recoverAulaSession') assert.strictEqual(await aula.recoverAulaSession(), true);
      const act = await patients.readActivePatient();
      assert.strictEqual(act.nombre, 'Leo', `vía ${via}: no volvió el perfil familiar`);
      assert.strictEqual(act.kind, undefined);
      assert.strictEqual(mem.has(K.aulaPerfilPrevio), false);
      if (via === 'appendSessionHistory') {
        const h = await patients.readSessionHistory();
        assert.strictEqual(h[0].pid, familia.pid, 'la sesión huérfana debe contarse a la familia, no al alumno');
      }
    }
    // Un turno VIVO no se toca al leer el perfil (el reproductor lo necesita).
    reset();
    await patients.saveActivePatient(familia);
    await aula.beginStudentTurn(await alta('Sol'));
    assert.strictEqual((await patients.readActivePatient()).kind, 'alumno');
    assert.strictEqual(await aula.recoverAulaSession(), false);
  });

  await check('e · PIN de docente (PBKDF2, 5 fallos = 5 min) y tope de 2 000 registros', async () => {
    reset();
    assert.strictEqual(await store.hasAulaPin(), false);
    assert.strictEqual(await store.setAulaPin('12'), false);
    assert.strictEqual(await store.setAulaPin('4821'), true);
    assert(String(mem.get(K.aulaPin)).startsWith('v2:'));
    assert.strictEqual((await store.verifyAulaPin('4821')).ok, true);
    let r;
    for (let i = 0; i < 5; i++) r = await store.verifyAulaPin('0000');
    assert.strictEqual(r.ok, false); assert(r.bloqueadoHasta > Date.now());
    assert.strictEqual((await store.verifyAulaPin('4821')).ok, false, 'bloqueado aunque el PIN sea correcto');
    reset();
    const A = await alta('Sol');
    for (let i = 0; i < store.MAX_REGISTROS + 3; i++) {
      await store.appendRegistro({ pid: A.pid, actividadId: `n${i}`, fecha: 'x', resultado: 'logrado' });
    }
    const regs = await store.readRegistros();
    assert.strictEqual(regs.length, store.MAX_REGISTROS);
    assert.strictEqual(regs[0].actividadId, 'n3', 'se descartan los más antiguos');
  });

  await check('e2 · registro de docente y PIN de 4 cifras como el profesional (R46)', async () => {
    reset();
    const doc = load('src/ValeriaAula/aulaDocente.ts');
    const follow = load('src/valeriaFollowUp.ts');
    assert.strictEqual(await doc.aulaAcceso(), 'ninguno');
    assert.strictEqual(await doc.registrarDocente({ nombre: '', centro: '', aula: '', pin: '1234', pin2: '1234' }), 'name');
    assert.strictEqual(await doc.registrarDocente({ nombre: 'Ana', centro: '', aula: '', pin: '12345', pin2: '12345' }), 'pinFormat');
    assert.strictEqual(await doc.registrarDocente({ nombre: 'Ana', centro: '', aula: '', pin: '1234', pin2: '4321' }), 'pinMismatch');
    // PIN antiguo de aula: sigue valiendo hasta el registro, que lo borra.
    assert.strictEqual(await store.setAulaPin('482100'), true);
    assert.strictEqual(await doc.aulaAcceso(), 'legacy');
    assert.strictEqual((await doc.verificarPinAula('482100')).ok, true);
    assert.strictEqual(await doc.registrarDocente({ nombre: 'Ana', centro: 'CEIP Sur', aula: 'Aula TEA', pin: '2468', pin2: '2468' }), null);
    assert.strictEqual(await doc.aulaAcceso(), 'docente');
    assert.strictEqual(await store.hasAulaPin(), false, 'el PIN antiguo se borra al registrarse');
    assert.strictEqual(await store.readAulaNombre(), 'Aula TEA');
    const pros = await follow.listPros();
    assert(pros.length === 1 && pros[0].role === 'docente' && pros[0].centre === 'CEIP Sur');
    assert.strictEqual(follow.currentPro(), null, 'el aula no deja abierta la sesión profesional');
    assert.strictEqual((await doc.verificarPinAula('2468')).ok, true);
    assert.strictEqual(follow.currentPro(), null);
    assert.strictEqual((await doc.verificarPinAula('482100')).ok, false, 'el PIN antiguo ya no vale');
    let r;
    for (let i = 0; i < 5; i++) r = await doc.verificarPinAula('0000');
    assert(r.bloqueadoHasta > Date.now(), 'bloqueo progresivo del PIN profesional');
  });

  await check('f · en pizarra el XP y el historial van al perfil de grupo, no a un alumno ni a la familia', async () => {
    reset();
    await patients.saveActivePatient(familia);
    await game.registerSession(3, 4);
    const famXp = JSON.parse(mem.get(K.juego)).xp;
    const A = await alta('Sol');
    const B = await alta('Nube');
    await store.writeAulaNombre('Aula 3');
    const g = await store.readAulaGrupo('gl');
    assert(/^[0-9a-f]{32}$/.test(g.pid), 'el pid del grupo debe ser randomHex(16)');
    assert.strictEqual(g.grupo, true);
    assert.strictEqual(g.alias, 'Aula 3', 'el alias del grupo es el nombre del aula');
    assert.strictEqual((await store.readAulaGrupo()).pid, g.pid, 'el perfil de grupo es único por aula');
    assert(![A.pid, B.pid].includes(g.pid));
    assert.strictEqual((await store.readAlumnos()).length, 2, 'el grupo no sale en la lista de alumnos');
    assert(String(mem.get(K.aulaGrupo)).startsWith('v2:'), 'el perfil de grupo no está cifrado');
    assert.strictEqual(await aula.beginStudentTurn(g), true);
    const act = await patients.readActivePatient();
    assert.deepStrictEqual({ pid: act.pid, nombre: act.nombre, kind: act.kind, grupo: act.grupo }, { pid: g.pid, nombre: 'Aula 3', kind: 'alumno', grupo: true });
    const r = await game.registerSession(3, 5);
    await patients.appendSessionHistory({ bloque: 'tea' });
    await aula.endAulaSession();
    assert.strictEqual((await game.loadStudentGame(g.pid)).xp, r.xpGained, 'el XP debe ir al grupo');
    assert.strictEqual((await game.loadStudentGame(A.pid)).xp, 0, 'el XP no debe ir al primer alumno');
    assert.strictEqual((await game.loadStudentGame(B.pid)).xp, 0);
    assert.strictEqual(JSON.parse(mem.get(K.juego)).xp, famXp, 'el XP de la familia no debe moverse');
    const hist = await patients.readAulaSessionHistory();
    assert.strictEqual(hist.length, 1);
    assert.strictEqual(hist[0].pid, g.pid, 'el historial debe ir al grupo');
    assert.strictEqual((await patients.readSessionHistory()).length, 0, 'el historial de la familia no debe moverse');
    // La pantalla de sesión usa el perfil de grupo en pizarra.
    assert(/modo === 'pizarra' \? await readAulaGrupo/.test(read('src/ValeriaAula/AulaSesionScreen.tsx')), 'AulaSesionScreen no usa el perfil de grupo en pizarra');
  });

  await check('g · seguimiento: curva de 8 semanas, tendencia prudente y QR del informe ≤ MAX_QR_CHARS y legible por la librería', async () => {
    const seg = load('src/ValeriaAula/aulaSeguimiento.ts');
    const fu = load('src/valeriaFollowUp.ts');
    const ES = load('src/i18n/strings.es.ts').ES.aula;
    const ahora = new Date('2026-11-29T12:00:00').getTime();
    const lunes = seg.inicioSemana(ahora);
    assert.strictEqual(new Date(lunes).getDay(), 1, 'la semana empieza en lunes');
    const reg = (sem, res, ayuda) => ({ pid: 'p', actividadId: 'pares', resultado: res, ...(ayuda ? { ayuda } : {}),
      fecha: new Date(seg.masSemanas(lunes, -sem) + 3600e3).toISOString() });
    const regs = [];
    for (let i = 0; i < 4; i++) { regs.push(reg(7 - i, 'con_ayuda', 'verbal'), reg(7 - i, 'con_ayuda', 'verbal'), reg(7 - i, 'logrado')); } // antes: 2/3 con ayuda
    for (let i = 0; i < 4; i++) { regs.push(reg(3 - i, 'con_ayuda', 'verbal'), reg(3 - i, 'logrado'), reg(3 - i, 'logrado')); } // ahora: 1/3
    const curva = seg.curvaAyudas(regs, 'p', ahora);
    assert.strictEqual(curva.length, 8);
    assert.strictEqual(curva.reduce((n, w) => n + w.total, 0), regs.length);
    assert.strictEqual(seg.tendenciaAyuda(regs, 'p', ahora).tendencia, 'menos');
    assert.strictEqual(seg.tendenciaAyuda(regs.slice(-2), 'p', ahora).tendencia, 'pocos', 'con pocos registros no se compara');
    assert.strictEqual(seg.ayudaPrincipal(regs, 'p', seg.desdeCurva(ahora), ahora + 1).ayuda, 'verbal');
    // Frases prudentes: nada de «mejora» ni «evaluación» como resultado.
    for (const k of ['trendLess', 'trendMore', 'trendSame', 'trendFew']) assert(!/mejor|mejora/i.test(ES[k]), `${k} no puede hablar de mejora`);
    // QR del informe: nunca pasa de MAX_QR_CHARS aunque haya muchos alumnos, y la librería lo codifica.
    const alumnos = Array.from({ length: 80 }, (_, i) => ({ alias: `Alumno-${i}`, ayuda: null, actividades: [],
      resumen: { sesiones: 5, actividades: 12, logrado: 7, conAyuda: 4, noLogrado: 1 } }));
    const datos = { aula: 'A'.repeat(40), desde: lunes, hasta: ahora, alumnos };
    const qr = seg.textoQr(ES, datos);
    assert(qr.length <= fu.MAX_QR_CHARS, `QR de ${qr.length} caracteres`);
    assert(/y \d+ más/.test(qr), 'al recortar debe decir cuántos faltan');
    const QR = require('qrcode');
    assert(QR.create(qr, { errorCorrectionLevel: 'M' }).modules.size > 0);
    const txt = seg.textoInforme(ES, { ...datos, alumnos: alumnos.slice(0, 2) });
    assert(/Solo describe lo observado/.test(txt) && !/diagn/i.test(txt));
    assert(/ValeriaQRCode/.test(read('src/ValeriaAula/AulaInformeScreen.tsx')) && /Share\.share/.test(read('src/ValeriaAula/AulaInformeScreen.tsx')));
  });

  await check('h · textos del aula sin «diagnóstico» y Hub enlazado a Seguimiento y a «En el aula»', () => {
    for (const l of ['es', 'gl', 'en', 'ca']) {
      const src = read(`src/i18n/strings.${l}.ts`);
      const i = src.indexOf('\n  aula: {');
      const bloque = src.slice(i, src.indexOf('\n  },', i));
      assert(!/diagn[oó]s/i.test(bloque), `strings.${l}: el espacio aula usa la palabra «diagnóstico»`);
    }
    const hub = read('src/ValeriaAula/AulaHubScreen.tsx');
    assert(/navigate\('AulaSeguimiento'\)/.test(hub), 'el Hub no enlaza a Seguimiento');
    assert(/navigate\('Academy', \{ dominio: 'aula' \}\)/.test(hub), 'el Hub no abre el dominio «En el aula»');
    const nav = read('src/AppNavigator.tsx');
    assert(/name="AulaSeguimiento"/.test(nav) && /name="AulaInforme"/.test(nav));
  });

  await check('d · el catálogo usa ids y rutas que existen hoy', () => {
    const cat = load('src/ValeriaAula/aulaCatalog.ts');
    const meta = load('src/valeriaExerciseMeta.ts');
    const sensory = load('src/ValeriaSensory/sensoryCatalog.ts');
    const types = load('src/steam/types.ts');
    const nav = read('src/AppNavigator.tsx');
    const rutas = new Set([...nav.matchAll(/<Stack\.Screen name="(\w+)"/g)].map((m) => m[1]));
    const idsBloque = new Set([...meta.AUDICION_META_ES, ...meta.LENGUAJE_META_ES, ...meta.TEA_META_ES, ...meta.DISLEXIA_META_ES, ...meta.ATENCION_META_ES].map((m) => m.id));
    const idsSens = new Set(sensory.AUDITORY_INTEGRATION_ACTIVITIES.map((a) => a.id));
    const iconos = new Set([...read('src/ValeriaBlockIcons.tsx').matchAll(/'([A-Za-z_]+)'/g)].map((m) => m[1]));
    const ids = new Set();
    for (const lang of ['es', 'en', 'ca', 'gl']) {
      const c = cat.buildAulaCatalog(lang);
      assert(c.length >= 30, `catálogo demasiado corto (${c.length})`);
      for (const a of c) {
        assert(a.titulo && a.titulo.trim(), `${a.id}: sin título en ${lang}`);
        assert(rutas.has(a.destino.name), `${a.id}: la ruta ${a.destino.name} no existe en AppNavigator`);
        assert(iconos.has(a.icono), `${a.id}: el icono ${a.icono} no existe en ValeriaBlockIcons`);
        if (lang === 'es') {
          assert(!ids.has(a.id), `id repetido ${a.id}`); ids.add(a.id);
          if (a.tipo === 'bloque') assert(idsBloque.has(a.ref) && a.destino.params.id === a.ref, `${a.id}: ejercicio inexistente`);
          if (a.tipo === 'sensorial') assert(idsSens.has(a.ref) && a.destino.params.exerciseId === a.ref, `${a.id}: actividad sensorial inexistente`);
          if (a.tipo === 'steam') assert(types.STEAM_WORLD_ORDER.includes(a.ref) && a.destino.params.worldId === a.ref, `${a.id}: mundo inexistente`);
        }
      }
    }
    const es = cat.buildAulaCatalog('es');
    for (const t of ['pares', 'expansion', 'escritura', 'aventura']) assert(es.some((a) => a.tipo === t), `falta ${t}`);
    assert.strictEqual(es.filter((a) => a.tipo === 'steam').length, 15);
    assert.strictEqual(es.filter((a) => a.tipo === 'sensorial').length, idsSens.size);
    const sin = cat.filtrarPorApoyos(es, ['sin_ruido']);
    assert(!sin.some((a) => a.id === 'bloque:tea5') && !sin.some((a) => a.id === 'sensorial:ISA-06') && sin.length < es.length);
    assert.strictEqual(cat.filtrarPorApoyos(es, ['pictogramas']).length, es.length);
  });

  await check('i · Modo aula v2: apoyos por turno, plantillas, etiquetaGrupo e informe HTML/casa', async () => {
    const sess = load('src/ValeriaAula/aulaSession.ts');
    const store = load('src/ValeriaAula/aulaStore.ts');
    const tpl = load('src/ValeriaAula/aulaTemplates.ts');
    const cat = load('src/ValeriaAula/aulaCatalog.ts');
    const seg = load('src/ValeriaAula/aulaSeguimiento.ts');
    const ES = load('src/i18n/strings.es.ts').ES.aula;

    // Apoyos por turno y limpieza al salir
    const alConApoyos = await store.crearAlumno({
      alias: 'LúaTest', avatar: { icon: 'star', color: '#ffd23f' }, lingua: 'es',
      apoyos: ['respuesta_senalar', 'sin_ruido'], etiquetaGrupo: '  Aula A · Mañana  ',
    });
    assert.strictEqual(alConApoyos.etiquetaGrupo, 'Aula A · Mañana');
    assert(await sess.beginStudentTurn(alConApoyos));
    assert.deepStrictEqual([...sess.getActiveAulaSupports()], ['respuesta_senalar', 'sin_ruido']);
    sess.setActiveAulaSupports(['pantalla_simple']);
    assert.deepStrictEqual([...sess.getActiveAulaSupports()], ['pantalla_simple']);
    await sess.endAulaSession();
    assert.deepStrictEqual([...sess.getActiveAulaSupports()], []);

    // Plantillas de 1 toque sobre IDs reales del catálogo
    const esCat = cat.buildAulaCatalog('es');
    const validIds = new Set(esCat.map((x) => x.id));
    const noiseIds = new Set(esCat.filter((x) => x.ruido).map((x) => x.id));
    for (const spec of tpl.AULA_TEMPLATES) {
      const steps = tpl.buildTemplateSteps(spec.id, esCat, false);
      assert(steps.length >= 3 && steps.length <= 6, `${spec.id} debe devolver 3-6 pasos`);
      for (const s of steps) assert(validIds.has(s.id), `${spec.id} generó id inválido ${s.id}`);
      const cleanSteps = tpl.buildTemplateSteps(spec.id, esCat, true);
      assert(cleanSteps.length >= 3 && cleanSteps.every((s) => !noiseIds.has(s.id)), `${spec.id} sin ruido falló`);
    }

    // Informe HTML y propuesta para casa
    const xssAlias = '<Sol & "Mañana">';
    const datos = {
      aula: 'Aula <1>', desde: 1732838400000, hasta: 1733443200000,
      alumnos: [{
        alias: xssAlias,
        resumen: { sesiones: 2, actividades: 4, logrado: 3, conAyuda: 1, noLogrado: 0 },
        ayuda: { nombre: 'Visual', n: 1 },
        actividades: ['Pares de sonidos', 'Vocabulario <2>', 'Trazos', 'Cuento'],
      }],
    };
    const html = seg.htmlInformeAula(ES, datos);
    assert(html.startsWith('<!DOCTYPE html>') && !html.includes(xssAlias) && html.includes('&lt;Sol &amp; &quot;Mañana&quot;&gt;'));
    assert(!/<script/i.test(html) && /@page\s*\{\s*size:\s*A4/.test(html));
    const casa = seg.textoPropuestaCasa(ES, datos);
    assert(casa.includes('Pares de sonidos') && casa.includes('Trazos') && !casa.includes('Cuento'), 'top 3 actividades en propuesta');
    assert.strictEqual(seg.textoPropuestaCasa(ES, { ...datos, alumnos: [] }), ES.homeNone);
  });

  console.log('check-aula');
  console.log(results.join('\n'));
  if (failed) { console.error(`\n${failed} comprobación(es) fallida(s)`); process.exit(1); }
  console.log('\nModo aula: todas las comprobaciones en verde.');
}
let acabado = false;
process.on('exit', (code) => {
  if (code === 0 && !acabado) {
    console.error(`✗ check-aula se ha parado a medias. Lo último: ${results[results.length - 1] ?? 'nada'}`);
    process.exitCode = 1;
  }
});
main().then(() => { acabado = true; }).catch((e) => { console.error(e); process.exit(1); });
