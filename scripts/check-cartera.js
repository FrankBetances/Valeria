#!/usr/bin/env node
/* ============================================================================
 * Valeria+ · Gate de la cartera del profesional (docs/PLAN-CARTERA-PROFESIONAL.md)
 *   node scripts/check-cartera.js
 *
 * a. Ida y vuelta de PASE1 e INFORME1 con el codec, con claves de prueba, y de
 *    punta a punta entre un aparato de profesional con 3 pacientes y 3 aparatos
 *    de familia (alta por escaneo sin paciente activo, pase con diálogo de
 *    profesional nuevo, informe de vuelta buscado por pidHash).
 * b. Se rechazan una firma alterada, un pidHash ajeno y una linkKey equivocada.
 * c. Un pase con una nota de 300 caracteres y 12 áreas cabe en MAX_QR_CHARS.
 * d. La cartera no guarda más campos de identidad que alias y edad.
 * (e. El QR pintado por react-native-qrcode-svg se lee con jsQR: no hay jsQR en
 *    scripts/, así que se comprueba en la tanda de capturas.)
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
const check = (cond, okMsg, failMsg) => (cond ? ok(okMsg) : fallo(failMsg || okMsg));

function makeDeviceStore() { return { asyncMem: new Map(), secureMem: new Map() }; }
const devices = {
  pro: makeDeviceStore(), pro2: makeDeviceStore(), famA: makeDeviceStore(), famB: makeDeviceStore(), famC: makeDeviceStore(), famD: makeDeviceStore(),
};
let activeDev = devices.pro;

const origLoad = Module._load;
const tsCache = new Map();
const stubs = {
  'react-native': { Platform: { OS: 'android' } },
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => (activeDev.asyncMem.has(k) ? activeDev.asyncMem.get(k) : null),
      setItem: async (k, v) => { activeDev.asyncMem.set(k, String(v)); },
      removeItem: async (k) => { activeDev.asyncMem.delete(k); },
    },
  },
  'expo-secure-store': {
    getItemAsync: async (k) => (activeDev.secureMem.has(k) ? activeDev.secureMem.get(k) : null),
    setItemAsync: async (k, v) => { activeDev.secureMem.set(k, String(v)); },
    deleteItemAsync: async (k) => { activeDev.secureMem.delete(k); },
  },
  'expo-crypto': { getRandomBytes: (len) => new Uint8Array(crypto.randomBytes(len)) },
};

function loadTs(absFile) {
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
    for (const cand of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), path.join(base, 'index.tsx')]) {
      if (fs.existsSync(cand)) return loadTs(cand);
    }
  }
  return origLoad.apply(this, arguments);
};

(async () => {
  const C = loadTs(path.join(ROOT, 'src', 'valeriaCrypto.ts'));
  const codec = loadTs(path.join(ROOT, 'src', 'valeriaCarteraCodec.ts'));
  const patients = loadTs(path.join(ROOT, 'src', 'valeriaPatients.ts'));
  const follow = loadTs(path.join(ROOT, 'src', 'valeriaFollowUp.ts'));
  const cartera = loadTs(path.join(ROOT, 'src', 'valeriaCartera.ts'));
  const switchTo = (name) => { activeDev = devices[name]; C.__resetMasterKeyCache(); follow.clearCurrentPro(); };

  // ── a · codec con claves de prueba ────────────────────────────────────────
  const sk = C.bytesToB64Url(C.randomBytes(32));
  const pub = C.bytesToB64Url(C.ed25519.getPublicKey(C.b64UrlToBytes(sk)));
  const famSk = C.bytesToB64Url(C.randomBytes(32));
  const famPub = C.bytesToB64Url(C.ed25519.getPublicKey(C.b64UrlToBytes(famSk)));
  const pidHash = C.bytesToB64Url(C.randomBytes(16));
  const linkKey = C.randomBytes(32);
  const counts = { audicion: 3, lenguaje: 2, pares: 5 };

  const pase = codec.buildPase({
    pidHash, linkKey, skB64: sk, pubKey: pub, counts, review: '2026-12-15', note: 'Practicar /r/ suave dos minutos.',
    name: 'Laura Gómez', role: 'logopeda', centre: 'Centro Sur',
  });
  const penv = codec.parseEnvelope('PASE1', pase.code.match(/.{1,40}/g).join('\n '));
  const pinner = penv && codec.openPase(penv, linkKey);
  check(
    pinner && pinner.name === 'Laura Gómez' && pinner.counts.pares === 5 && pinner.counts.audicion === 3 && pinner.review === '2026-12-15'
      && pinner.note.startsWith('Practicar') && pinner.pubKey === pub && codec.verifyEnvelope('PASE1', penv, pub),
    'PASE1: ida y vuelta (aun partido en líneas) con nota, revisión, firmante y firma',
  );

  const informe = codec.buildInforme({
    pidHash, linkKey, skB64: famSk, pubKey: famPub, since: '2026-11-23',
    weeks: [
      { monday: '2026-11-23', areas: { audicion: [3, 3], lenguaje: [1, 2] } },
      { monday: '2026-11-30', areas: { audicion: [2, 3], lenguaje: [2, 2] } },
    ],
    note: 'Muy bien esta semana', read: ['abcdef012345'],
  });
  const ienv = codec.parseEnvelope('INFORME1', informe.code);
  const iinner = ienv && codec.openInforme(ienv, linkKey);
  check(
    iinner && iinner.weeks.length === 2 && iinner.weeks[1].monday === '2026-11-30' && iinner.weeks[0].areas.lenguaje[0] === 1
      && iinner.note === 'Muy bien esta semana' && iinner.read[0] === 'abcdef012345' && iinner.since === '2026-11-23'
      && codec.verifyEnvelope('INFORME1', ienv, famPub),
    'INFORME1: ida y vuelta con semanas por módulo, nota, notas leídas y firma',
  );

  // ── b · rechazos del codec ────────────────────────────────────────────────
  const flip = (s) => (s[0] === 'A' ? 'B' : 'A') + s.slice(1);
  check(!codec.verifyEnvelope('PASE1', { ...penv, sig: flip(penv.sig) }, pub), 'firma alterada rechazada (PASE1)');
  check(!codec.verifyEnvelope('INFORME1', { ...ienv, sig: flip(ienv.sig) }, famPub), 'firma alterada rechazada (INFORME1)');
  check(!codec.verifyEnvelope('PASE1', { ...penv, pidHash: C.bytesToB64Url(C.randomBytes(16)) }, pub), 'pidHash cambiado: la firma no vale');
  check(!codec.verifyEnvelope('PASE1', penv, famPub), 'firma de otra clave rechazada');
  check(codec.openPase(penv, C.randomBytes(32)) === null, 'linkKey equivocada: el pase no se abre');
  check(codec.openInforme(ienv, C.randomBytes(32)) === null, 'linkKey equivocada: el informe no se abre');
  check(codec.parseEnvelope('PASE1', informe.code) === null && codec.parseEnvelope('INFORME1', pase.code) === null, 'un código no se confunde con el otro');
  check(codec.parseEnvelope('PASE1', pase.code.slice(0, -10)) === null, 'código cortado rechazado');

  // ── c · tamaño ────────────────────────────────────────────────────────────
  const todas = {};
  codec.FOLLOW_AREAS.forEach((a, i) => { todas[a] = 14 - (i % 3); });
  const nota300 = 'Practicar en casa cada día con calma, sin forzar la pronunciación y celebrando cada intento. '.repeat(4).slice(0, 300);
  const maximo = codec.buildPase({
    pidHash, linkKey, skB64: sk, pubKey: pub, counts: todas, review: '2026-12-15', note: nota300,
    name: 'Laura Gómez Fernández-Ruiz', role: 'atencion', centre: 'Centro de Atención Temprana Sur',
  });
  check(
    nota300.length === 300 && Object.keys(todas).length === codec.FOLLOW_AREAS.length && maximo.code.length <= follow.MAX_QR_CHARS,
    `pase de ${codec.FOLLOW_AREAS.length} áreas y nota de 300 caracteres: ${maximo.code.length} caracteres (tope ${follow.MAX_QR_CHARS})`,
  );
  const sixWeeks = [];
  for (let w = 0; w < 6; w += 1) {
    const areas = {};
    ['audicion', 'lenguaje', 'pares', 'expansion'].forEach((a) => { areas[a] = [w % 4, 3]; });
    sixWeeks.push({ monday: codec.daysToDate(codec.dateToDays('2026-10-26') + 7 * w), areas });
  }
  const inf6 = codec.buildInforme({
    pidHash, linkKey, skB64: famSk, pubKey: famPub, since: '2026-10-26', weeks: sixWeeks,
    note: 'n'.repeat(200), read: ['abcdef012345', 'abcdef012346', 'abcdef012347', 'abcdef012348'],
  });
  console.log(`  · informe de 6 semanas, 4 módulos y nota de 200: ${inf6.code.length} caracteres (tope ${follow.MAX_QR_CHARS})`);
  check(inf6.code.length <= follow.MAX_QR_CHARS, 'informe de 6 semanas con 4 módulos cabe en el QR');

  // ── a · de punta a punta: un aparato de profesional, tres familias ────────
  const vinculos = {};
  for (const [name, nombre, nhc] of [['famA', 'Lucía Prueba', 'HC-A1'], ['famB', 'Mateo Prueba', 'HC-B2'], ['famC', 'Sofía Prueba', 'HC-C3']]) {
    switchTo(name);
    await patients.saveActivePatient({ nombre, nhc });
    const l = await follow.createLinkPayload({ asFamily: true });
    check(l.ok && l.code.startsWith('VALERIA-VINCULO1:'), `${name}: QR de vínculo de la familia sin PIN ni profesional`);
    vinculos[name] = l.code;
  }

  switchTo('pro');
  check((await patients.readActivePatient()) === null, 'el aparato del profesional NO tiene paciente activo');
  await follow.addPro({ name: 'Laura Gómez', role: 'docente', centre: 'Colegio Sur', pin: '1357' });
  check(follow.currentPro()?.role === 'docente', 'rol docente admitido en el alta del profesional');
  const ids = {};
  for (const [name, alias, edad] of [['famA', 'Lu', '4'], ['famB', 'Mateo', '5 años'], ['famC', 'Sofi', '3']]) {
    const r = await cartera.addPatientFromLinkCode(vinculos[name], { alias, edad });
    check(r.ok && !r.duplicate && r.entry.alias === alias, `cartera: alta por escaneo de ${name} sin paciente activo`);
    ids[name] = r.entry.id;
  }
  const dup = await cartera.addPatientFromLinkCode(vinculos.famA, { alias: 'otra', edad: '9' });
  check(dup.ok && dup.duplicate && (await cartera.listCartera()).length === 3, 'cartera: el mismo QR dos veces no duplica al paciente');

  const sinPauta = await cartera.generatePase(ids.famA, { c: {}, r: '', n: 'hola' });
  check(!sinPauta.ok && sinPauta.reason === 'empty_plan', 'pase sin ningún módulo pautado: rechazado');
  const paseA = await cartera.generatePase(ids.famA, {
    c: { audicion: 3, lenguaje: 2 }, r: '2026-12-15', n: 'Practicar /r/ suave dos minutos después de cenar.',
  });
  check(paseA.ok && paseA.code.startsWith('VALERIA-PASE1:') && paseA.qrOk, `pase de Lu generado (${paseA.code && paseA.code.length} caracteres, cabe en QR)`);
  const paseB = await cartera.generatePase(ids.famB, { c: { pares: 4 }, r: '', n: '' });
  const paseC = await cartera.generatePase(ids.famC, { c: { tea: 2, dislexia: 1 }, r: '2026-12-22', n: 'Ánimo.' });

  // Familia A: profesional desconocido → diálogo → aceptar
  switchTo('famA');
  const r0 = await follow.importNoteCodeDetailed(paseA.code);
  check(!r0.ok && r0.reason === 'new_signer' && r0.signer.name === 'Laura Gómez' && r0.signer.role === 'docente' && r0.signer.centre === 'Colegio Sur',
    'familia: un pase de profesional nuevo pregunta antes (nombre, rol y centro)');
  check((await follow.loadPlan()).audicion === undefined, 'familia: sin aceptar, la pauta NO se aplica');
  const r1 = await follow.importNoteCodeDetailed(paseA.url, { acceptNewSigner: true });
  const planA = await follow.loadPlan();
  const meta = await follow.loadPaseMeta();
  const notasA = await follow.loadNotes();
  check(r1.ok && r1.kind === 'pase' && planA.audicion.perWeek === 3 && planA.lenguaje.perWeek === 2 && planA.audicion.by === 'Laura Gómez'
    && meta.r === '2026-12-15' && notasA.some((n) => n.from === 'pro' && n.text.startsWith('Practicar')),
    'familia: aceptado, guarda pauta, fecha de revisión y la nota (aun por enlace valeria://)');
  const r2 = await follow.importNoteCodeDetailed(paseA.code);
  check(r2.ok && r2.duplicate && (await follow.loadNotes()).length === 1, 'familia: el mismo pase otra vez no duplica la nota');
  const r3 = await follow.importNoteCodeDetailed(paseB.code);
  check(!r3.ok && r3.reason === 'wrong_patient', 'familia: el pase de OTRO paciente (pidHash ajeno) se rechaza');
  const tampered = paseA.code.slice(0, -3) + (paseA.code.endsWith('AAA') ? 'BBB' : 'AAA');
  const r4 = await follow.importNoteCodeDetailed(tampered);
  check(!r4.ok && r4.reason === 'unverified', 'familia: pase con la firma alterada se rechaza');
  const otraClave = codec.buildPase({
    pidHash: codec.parseEnvelope('PASE1', paseA.code).pidHash, linkKey: C.randomBytes(32), skB64: sk, pubKey: pub, counts: { audicion: 1 },
    name: 'Falso', role: 'logopeda',
  });
  const r5 = await follow.importNoteCodeDetailed(otraClave.code);
  check(!r5.ok && r5.reason === 'unverified', 'familia: pase cifrado con otra linkKey se rechaza');
  const r6 = await follow.importNoteCodeDetailed(paseA.code.slice(0, 40));
  check(!r6.ok && r6.reason === 'bad_format', 'familia: pase cortado → formato no válido');

  // Lo hecho: 3 de audición y 1 de lenguaje la semana pasada, y 1 de audición hoy
  // Lo hecho esta semana: 3 de audición y 1 de lenguaje (4 de 5 pautadas). El informe se emite la
  // semana siguiente, así que esa semana ya está terminada para la cartera.
  // Siete días y no ocho: en domingo, ocho días saltan dos lunes y la semana terminada sale vacía.
  const now = new Date(Date.now() + 7 * 86_400_000);
  const hoy = new Date();
  for (let i = 0; i < 3; i += 1) await follow.logStimulation('audicion', new Date(hoy.getTime() - i * 60_000));
  await follow.logStimulation('lenguaje', hoy);
  const infA = await follow.exportFamilyReportCode('Esta semana ha costado, pero lo intenta.', now);
  check(infA.ok && infA.code.startsWith('VALERIA-INFORME1:') && infA.qrOk, `informe de Lu generado (${infA.code && infA.code.length} caracteres, cabe en QR)`);

  // Familia B sin pase: no hay pauta, no hay informe
  switchTo('famB');
  const infB0 = await follow.exportFamilyReportCode('');
  check(!infB0.ok && infB0.reason === 'no_plan', 'familia sin pauta: no puede enviar informe');

  // Profesional: el informe entra buscando por pidHash, sin elegir paciente
  switchTo('pro');
  await follow.verifyPin('1357');
  const i1 = await cartera.importInformeCode(infA.url ? decodeURIComponent(infA.url.split('c=')[1]) : infA.code);
  const entA = await cartera.getCarteraEntry(ids.famA);
  check(i1.ok && !i1.duplicate && entA.informes.length === 1 && entA.informes[0].n.startsWith('Esta semana'),
    'cartera: el informe de Lu entra por su pidHash, sin elegir paciente antes');
  const sem = cartera.lastCompleteWeek(entA, now);
  check(sem && sem.pct === 80, `cartera: la última semana completa de Lu marca ${sem && sem.pct} % (esperado 80: 4 hechas de 5 pautadas)`);
  check(cartera.pctTone(80) === 'good' && cartera.pctTone(79) === 'mid' && cartera.pctTone(50) === 'mid' && cartera.pctTone(49) === 'low' && cartera.pctTone(null) === 'none',
    'cartera: tonos verde ≥80, ámbar 50-79, rojo <50, gris sin datos');
  const i2 = await cartera.importInformeCode(infA.code);
  check(i2.ok && i2.duplicate && (await cartera.getCarteraEntry(ids.famA)).informes.length === 1, 'cartera: el mismo informe dos veces no se duplica');
  check(entA.informes[0].l.length === 1, 'cartera: el informe trae la nota del profesional como leída por la familia');

  const infMalo = infA.code.slice(0, -3) + (infA.code.endsWith('AAA') ? 'BBB' : 'AAA');
  check((await cartera.importInformeCode(infMalo)).reason === 'unverified', 'cartera: informe con la firma alterada se rechaza');
  const ajeno = codec.buildInforme({ pidHash: C.bytesToB64Url(C.randomBytes(16)), linkKey: C.randomBytes(32), skB64: famSk, pubKey: famPub, since: '2026-11-23', weeks: [] });
  check((await cartera.importInformeCode(ajeno.code)).reason === 'wrong_patient', 'cartera: informe de un paciente que no está en la cartera (pidHash ajeno) se rechaza');
  const claveMala = codec.buildInforme({ pidHash: codec.parseEnvelope('INFORME1', infA.code).pidHash, linkKey: C.randomBytes(32), skB64: famSk, pubKey: famPub, since: '2026-11-23', weeks: [] });
  check((await cartera.importInformeCode(claveMala.code)).reason === 'unverified', 'cartera: informe cifrado con otra linkKey se rechaza');
  const otraFirma = codec.buildInforme({
    pidHash: codec.parseEnvelope('INFORME1', infA.code).pidHash,
    linkKey: C.b64UrlToBytes(await C.getSecureItem('valeria_link_key_' + codec.parseEnvelope('INFORME1', infA.code).pidHash)),
    skB64: sk, pubKey: pub, since: '2026-11-23', weeks: [],
  });
  check((await cartera.importInformeCode(otraFirma.code)).reason === 'unverified', 'cartera: informe firmado con una clave que no es la de la familia se rechaza');

  // Vínculo empezado por el profesional (paciente añadido sin vínculo)
  const nuevo = await cartera.addPatientUnlinked({ alias: 'Dani', edad: '6' });
  const code = await cartera.createProLinkCode(nuevo.entry.id);
  const code2 = await cartera.createProLinkCode(nuevo.entry.id);
  check(code.ok && code.code === code2.code, 'cartera: «Vincular» crea el vínculo del profesional y lo repite igual');
  const comoFamilia = await cartera.addPatientFromLinkCode(code.code, { alias: 'x', edad: '' });
  check(!comoFamilia.ok && comoFamilia.reason === 'not_family', 'cartera: un vínculo firmado por un profesional no se acepta como si fuera de una familia');
  const paseD = await cartera.generatePase(nuevo.entry.id, { c: { steam: 2 }, r: '', n: 'Prueba' });
  switchTo('famD');
  await patients.saveActivePatient({ nombre: 'Dani Prueba', nhc: 'HC-D4' });
  const link = await follow.importLinkCode(code.code);
  check(link.ok, 'familia: escanea el vínculo del profesional con «Escanear vínculo»');
  const rD = await follow.importNoteCodeDetailed(paseD.code);
  check(rD.ok && rD.kind === 'pase', 'familia: el profesional ya vinculado por su propio QR no genera diálogo');
  const infD = await follow.exportFamilyReportCode('');
  check(infD.ok, 'familia: informe tras vincular desde el profesional');
  switchTo('pro');
  await follow.verifyPin('1357');
  const iD = await cartera.importInformeCode(infD.code);
  check(iD.ok && iD.entry.familyPubKey.length > 0, 'cartera: la primera firma válida de una familia vinculada desde el profesional se adopta');
  check((await cartera.importInformeCode(infD.code)).duplicate === true, 'cartera: y no se duplica');

  // Dos profesionales con el mismo niño: cada pase sustituye solo los módulos de quien lo firma
  switchTo('pro2');
  await follow.addPro({ name: 'Marta Ruiz', role: 'logopeda', centre: 'Centro Norte', pin: '2468' });
  const altaM = await cartera.addPatientFromLinkCode(vinculos.famA, { alias: 'Lu', edad: '4' });
  const paseM = await cartera.generatePase(altaM.entry.id, { c: { pares: 2, audicion: 1 }, r: '', n: '' });
  switchTo('famA');
  await follow.importNoteCodeDetailed(paseM.code, { acceptNewSigner: true });
  const planAM = await follow.loadPlan();
  check(planAM.lenguaje?.by === 'Laura Gómez' && planAM.pares?.by === 'Marta Ruiz' && planAM.audicion?.by === 'Marta Ruiz' && planAM.audicion?.perWeek === 1,
    'familia: el pase de un segundo profesional conserva los módulos del primero', JSON.stringify(planAM));
  switchTo('pro');
  await follow.verifyPin('1357');
  const paseL2 = await cartera.generatePase(ids.famA, { c: { lenguaje: 3 }, r: '', n: '' });
  switchTo('famA');
  await follow.importNoteCodeDetailed(paseL2.code);
  const planAL = await follow.loadPlan();
  check(planAL.lenguaje?.perWeek === 3 && planAL.pares?.by === 'Marta Ruiz' && planAL.audicion?.by === 'Marta Ruiz',
    'familia: un pase nuevo del primer profesional solo cambia sus módulos', JSON.stringify(planAL));
  switchTo('pro');

  // Orden: sin informe primero
  const orden = cartera.sortCartera(await cartera.listCartera(), now).map((e) => e.alias);
  check(orden[0] === 'Mateo' || orden[0] === 'Sofi', `cartera: quien no ha mandado informe va primero (${orden.join(', ')})`);

  // ── d · identidad mínima ──────────────────────────────────────────────────
  const todos = await cartera.listCartera();
  const permitidos = new Set(cartera.CARTERA_ENTRY_FIELDS);
  const extra = todos.flatMap((e) => Object.keys(e).filter((k) => !permitidos.has(k)));
  check(extra.length === 0, 'cartera: ninguna entrada guarda campos fuera de la lista (alias y edad son lo único de identidad)', `campos de más: ${extra.join(', ')}`);
  const volcado = JSON.stringify(todos);
  const fuga = ['Lucía', 'Mateo Prueba', 'Sofía', 'HC-A1', 'HC-B2', 'HC-C3', 'HC-D4', 'Dani Prueba', 'nhc', 'nombre', 'fecha', 'email', 'tel', 'patologia'].filter((x) => volcado.includes(x));
  check(fuga.length === 0, 'cartera: ni el nombre ni el NHC ni otros datos de las fichas de las familias aparecen en la cartera', `aparece: ${fuga.join(', ')}`);
  const crudo = [...devices.pro.asyncMem.entries()].find(([k]) => k === '@valeria_cartera_v1')?.[1] || '';
  check(crudo.startsWith('v2:') && !crudo.includes('Mateo'), 'cartera: guardada cifrada (v2) en reposo');
  const menv = codec.parseEnvelope('PASE1', maximo.code);
  const interior = JSON.parse(C.bytesToUtf8(require('@noble/ciphers/chacha.js').xchacha20poly1305(linkKey, C.b64UrlToBytes(menv.nonce)).decrypt(C.b64UrlToBytes(menv.ct))));
  const clavesPase = new Set(['i', 'c', 'r', 'n', 'b', 'o', 'e', 't', 'k']);
  check(Object.keys(interior).every((k) => clavesPase.has(k)), 'pase: el interior solo lleva i, c, r, n, b, o, e, t, k (nada de ficha del paciente)');

  // Quitar de la cartera borra entrada y clave
  const antes = await C.getSecureItem('valeria_link_key_' + todos.find((e) => e.id === ids.famC).pidHash);
  check(!!antes && (await cartera.removeFromCartera(ids.famC)) && (await cartera.listCartera()).length === 3
    && !(await C.getSecureItem('valeria_link_key_' + todos.find((e) => e.id === ids.famC).pidHash)), 'cartera: quitar a un paciente borra su entrada y su clave');

  // ── e · P7 Cartera v2: INFORME1 ampliado, plantillas, notas privadas, HTML y puente Aula ──
  const infP7 = codec.buildInforme({
    pidHash, linkKey, skB64: famSk, pubKey: famPub, since: '2026-11-23',
    weeks: [{ monday: '2026-11-23', areas: { audicion: [2, 3], pares: [1, 4] } }],
    note: 'Mejoría en /r/', read: ['abcdef012345'],
    top: ['/r/-/l/ (3)', 'pares 1/4', 'audicion 2/3'],
    ling: 'Ling 5/6 · d6',
  });
  const envP7 = codec.parseEnvelope('INFORME1', infP7.code);
  const openP7 = envP7 && codec.openInforme(envP7, linkKey);
  check(
    infP7.code.length <= follow.MAX_QR_CHARS
      && openP7 && Array.isArray(openP7.top) && openP7.top[0] === '/r/-/l/ (3)'
      && openP7.ling === 'Ling 5/6 · d6',
    'P7 · INFORME1 conserva top (<=3) y resumen de Ling manteniendo formato compacto',
  );

  const infMax = codec.buildInforme({
    pidHash, linkKey, skB64: famSk, pubKey: famPub, since: '2026-10-26', weeks: sixWeeks,
    note: 'x'.repeat(200), read: ['abcdef012345', 'abcdef012346', 'abcdef012347', 'abcdef012348'],
    top: ['bloque largo uno 12345', 'bloque largo dos 12345', 'bloque largo tres 12345'],
    ling: 'Ling 6/6 · detectado 6',
  });
  check(
    infMax.code.length <= follow.MAX_QR_CHARS && !!codec.parseEnvelope('INFORME1', infMax.code),
    `P7 · INFORME1 máximo auto-omite extras para no superar MAX_QR_CHARS (${infMax.code.length}/${follow.MAX_QR_CHARS})`,
  );

  check(cartera.BUILT_IN_PAUTA_TEMPLATES.length === 5, 'P7 · 5 plantillas rápidas integradas listas');
  const savedTpl = await cartera.saveCustomPautaTemplate({ name: 'Mi plantilla /r/', counts: { pares: 4, escritura: 2 }, note: 'Suave' });
  const tpls = await cartera.listCustomPautaTemplates();
  check(savedTpl.ok && tpls.length === 1 && tpls[0].counts.pares === 4, 'P7 · plantilla personalizada cifrada');
  check(await cartera.deleteCustomPautaTemplate(tpls[0].id) && (await cartera.listCustomPautaTemplates()).length === 0, 'P7 · eliminar plantilla personalizada');

  // Notas privadas fuera de CarteraEntry + limpieza al quitar perfil
  const noteAdded = await cartera.addConsultationNote(ids.famA, 'Observado progreso en contraste <script>alert(1)</script>');
  const listedNotes = await cartera.listConsultationNotes(ids.famA);
  check(noteAdded.ok && listedNotes.length === 1 && listedNotes[0].text.includes('progreso'), 'P7 · notas privadas de seguimiento cifradas');
  const entriesAfterNotes = await cartera.listCartera();
  const extraAfter = entriesAfterNotes.flatMap((e) => Object.keys(e).filter((k) => !permitidos.has(k)));
  check(extraAfter.length === 0, 'P7 · notas privadas no añaden campos extra a CarteraEntry');

  const htmlRep = cartera.buildCarteraPatientReportHtml(entA, listedNotes, {
    title: 'Informe', subtitle: 'Sub', ageLabel: 'Edad 4', reviewLabel: '',
    planLabel: 'Plan', weeklyLabel: 'Semanal', doneLabel: 'Hecho', plannedLabel: 'Rec',
    highlightsLabel: 'Destacados', lingLabel: 'Ling', familyNotesLabel: 'Familia',
    proNotesLabel: 'Privadas', emptyText: 'Vacío', disclaimer: 'Educativo',
    areaLabels: Object.fromEntries(codec.FOLLOW_AREAS.map((a) => [a, a])), weekShort: (x) => x,
  });
  check(
    htmlRep.includes('Lu') && !htmlRep.includes('<script>alert(1)</script>') && htmlRep.includes('&lt;script&gt;')
      && !htmlRep.includes('Lucía Prueba') && !htmlRep.includes('HC-A1'),
    'P7 · buildCarteraPatientReportHtml escapa HTML y excluye PII',
  );

  // Puente Logopeda -> Aula (L4) mientras el vínculo sigue activo
  const aulaCatMod = loadTs(path.join(ROOT, 'src', 'ValeriaAula', 'aulaCatalog.ts'));
  const aulaTplMod = loadTs(path.join(ROOT, 'src', 'ValeriaAula', 'aulaTemplates.ts'));
  const catalog = aulaCatMod.buildAulaCatalog('es');
  const aulaSteps = aulaTplMod.paseAreasToAulaSteps({ audicion: 4, pares: 3, lenguaje: 2, sensorial: 1 }, catalog, true);
  check(
    aulaSteps.length >= 3 && aulaSteps.every((step) => !catalog.find((c) => c.id === step.id)?.ruido),
    `P7 · puente Logopeda -> Aula genera ${aulaSteps.length} pasos respetando sin_ruido`,
  );
  const resPaseAula = await aulaTplMod.importPaseCodeToAulaSteps(paseA.code, catalog, true);
  const jsonPaseAula = JSON.stringify(resPaseAula);
  check(
    resPaseAula.ok && resPaseAula.pasos.length >= 3 && !jsonPaseAula.includes('Laura Gómez') && !jsonPaseAula.includes('Colegio Sur'),
    'P7 · importPaseCodeToAulaSteps importa áreas de PASE1 descartando nombre/centro/notas',
  );

  check(await cartera.removeFromCartera(ids.famA) && (await cartera.listConsultationNotes(ids.famA)).length === 0,
    'P7 · quitar perfil limpia también sus notas privadas');
  check((await aulaTplMod.importPaseCodeToAulaSteps(paseA.code, catalog, true)).reason === 'no_link',
    'P7 · sin linkKey en SecureStore no se descifra el código en Aula');

  console.log(fallos === 0 ? '\n✅ check-cartera en verde.' : `\n❌ ${fallos} fallo(s) en check-cartera.`);
  process.exit(fallos === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
