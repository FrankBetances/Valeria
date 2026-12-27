// Saca TODAS las capturas del manual y del README desde la aplicación de hoy.
//
//   1. npm install --no-save --legacy-peer-deps \
//        react-native-web@~0.21.0 react-dom@19.3.0 @expo/metro-runtime@~6.1.1 react-refresh playwright
//   2. BROWSER=none npx expo start --web --port 8081      (en otra terminal)
//   3. node docs/capture-screenshots.js                   (todas, unos dos minutos)
//      node docs/capture-screenshots.js aula cartera      (solo esas escenas)
//
// Cada escena abre un navegador limpio con datos de ejemplo: alias inventados,
// sin nombres reales ni datos de salud. Van de cuatro en cuatro. Las imágenes
// salen a 780×1520 en docs/screenshots/ (OUT_DIR para probar en otra carpeta).
// En web no hay cámara ni reconocimiento de voz: esas pantallas se ven con los
// botones del adulto, que es lo que cuenta el manual.
const { chromium } = require('playwright');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:8081';
const OUT = process.env.OUT_DIR || path.join(__dirname, 'screenshots');
const VISTA = { width: 390, height: 760 };
const dia = (n) => new Date(Date.now() - n * 864e5);

// ---- Datos de ejemplo --------------------------------------------------------
const NINO = { pid: 'e57e11ae57e11ae57e11ae57e11ae57e', nombre: 'Estrella', fecha: '12/04/2021', genero: 'Niña', patologia: 'Dislalia' };
const OTRO = { pid: 'c03e7ac03e7ac03e7ac03e7ac03e7ac0', nombre: 'Cometa', fecha: '03/09/2019', genero: 'Niño', patologia: 'Hipoacusia con Implante Coclear' };
const corta = (n) => dia(n).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const intentos = (fallos) => Array.from({ length: 10 }, (_, i) => ({ foils: i < fallos ? 1 : 0 }));
const FAMILIA = {
  '@valeria_paciente': NINO,
  '@valeria_pacientes': [NINO, OTRO],
  '@valeria_tea_consentimiento': 'ok',
  '@valeria_historial_completo': [
    [16, 'Pares de sonidos · rana / lana', 2.1], [11, 'Vocabulario · Rutina de mañana', 2.4],
    [6, 'Pares de sonidos · rana / lana', 2.6], [2, 'Pares de sonidos · rana / lana', 2.8],
  ].map(([n, name, avg]) => ({ date: corta(n), name, avg, note: '', completed: true, pid: NINO.pid })),
  '@valeria_pares_minimos': [[16, 4], [6, 2], [2, 1]].map(([n, f]) => (
    { date: dia(n).toISOString(), pairId: 'rana-lana', phoneme: 'r̄ → l', trials: intentos(f) })),
  '@valeria_juego': {
    xp: 640, streak: 5, bestStreak: 9, lastDay: dia(0).toISOString().slice(0, 10), sessions: 27, perfects: 6,
    badges: ['primera', 'ses10', 'ses25', 'racha3', 'racha7', 'perfecta', 'perf5', 'madrugadora', 'finde'],
  },
};
const alumno = (pid, alias, icon, color, lingua, apoyos = [], etiquetaGrupo) => (
  { pid, kind: 'alumno', alias, avatar: { icon, color }, lingua, apoyos, etiquetaGrupo, creado: dia(60).toISOString() });
const registro = (pid, actividadId, n, resultado, ayuda) => ({ pid, actividadId, fecha: dia(n).toISOString(), resultado, ...(ayuda ? { ayuda } : {}) });
const PASOS = [
  { id: 'bloque:atencion_conjunta', tipo: 'bloque', ref: 'atencion_conjunta', titulo: 'Atención conjunta', icono: 'language' },
  { id: 'pares', tipo: 'pares', ref: 'pares', titulo: 'Pares de sonidos', icono: 'pairs' },
  { id: 'expansion', tipo: 'expansion', ref: 'expansion', titulo: 'Vocabulario', icono: 'semantic' },
];
const SESION = { id: 's1', titulo: 'Mañana de lenguaje', pasos: PASOS, alumnos: ['a1', 'a2', 'a3'], modo: 'turnos' };
const curva = (pid) => [50, 43, 36, 29, 22, 15, 8, 1].flatMap((n, i) => [
  ...Array.from({ length: 1 + Math.floor(i / 2) }, (_, j) => registro(pid, ['pares', 'expansion', 'aventura'][j % 3], n + j * 0.01, 'logrado')),
  ...Array.from({ length: Math.max(1, 4 - Math.floor(i / 2)) }, (_, j) => registro(pid, ['pares', 'expansion'][j % 2], n + 0.1 + j * 0.01, 'con_ayuda', j % 3 ? 'visual' : 'modelado')),
  ...(i < 4 ? [registro(pid, 'pares', n + 0.2, 'no_logrado')] : []),
]);
const objetivo = (objetivoId, x = {}) => ({ objetivoId, escalon: 1, logros: 3, intentos: 4, desde: dia(20).toISOString(), ...x });
const AULA = {
  '@valeria_aula_nombre': { nombre: 'Aula Arcoíris' },
  '@valeria_aula_alumnos': [
    alumno('a1', 'Conejo', 'rabbit', '#7fe3dd', 'es', ['sin_ruido', 'pictogramas']), alumno('a2', 'Tortuga', 'turtle', '#ffd23f', 'gl', ['espera_larga']),
    alumno('a3', 'Cohete', 'rocket', '#c7b8ff', 'es'), alumno('a4', 'Panda', 'panda', '#ffb3c7', 'es'),
  ],
  '@valeria_aula_registros': [
    ...curva('a1'), registro('a2', 'pares', 2, 'logrado'), registro('a2', 'expansion', 3, 'con_ayuda', 'verbal'),
    registro('a3', 'pares', 1, 'logrado'), registro('a3', 'aventura', 4, 'logrado'), registro('a4', 'expansion', 12, 'logrado'),
    ...[3, 2, 1].map((n) => registro('a1', 'objetivo:pide_ayuda', n, 'logrado')), registro('a1', 'objetivo:pide_ayuda', 1.1, 'con_ayuda'),
  ],
  '@valeria_aula_rutinas': [{ ...SESION, dia: new Date().getDay() }],
  '@valeria_aula_objetivos_v1': {
    a1: { edad: '3-4', activos: [objetivo('pide_ayuda', { casa: { dias: 4, solo: 3, ayuda: 2, todavia: 1, fecha: dia(1).toISOString().slice(0, 10) } }), objetivo('espera_turno')], registros: [], logrados: ['elige'] },
    a2: { edad: '2-3', activos: [objetivo('mira_conmigo')], registros: [], logrados: [] },
  },
};

// ---- Un navegador limpio por escena -------------------------------------------
async function abrir(browser, datos) {
  const ctx = await browser.newContext({ viewport: VISTA, deviceScaleFactor: 2, locale: 'es-ES' });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  // En web no hay Skia: sin este sustituto el confeti rompe el final de la sesión.
  await p.addInitScript(() => {
    const mk = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : mk()), apply: () => mk(), construct: () => mk() });
    window.SkiaApi = mk(); window.CanvasKit = mk();
    // El navegador de las capturas no trae voces: sin una, Ajustes se queda en «Comprobando…».
    const voces = [{ name: 'Español', lang: 'es-ES', voiceURI: 'es-ES', localService: true, default: true }];
    if (window.speechSynthesis) window.speechSynthesis.getVoices = () => voces;
  });
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await p.evaluate((d) => {
    localStorage.clear(); localStorage.setItem('@valeria_ui_lang', 'es');
    for (const k in d) localStorage.setItem(k, typeof d[k] === 'string' ? d[k] : JSON.stringify(d[k]));
  }, datos);
  await p.reload({ waitUntil: 'domcontentloaded' });
  // `M('valeriaFollowUp')` da las funciones reales de la aplicación: los datos se
  // crean por el mismo camino que en el aparato.
  await p.waitForFunction(() => {
    globalThis.M = (n) => { for (const [id, m] of __r.getModules()) if (new RegExp(`src/(.*/)?${n}\\.tsx?$`).test(m.verboseName ?? '')) return __r(id); return null; };
    const nav = globalThis.__r?.getModules && M('AppNavigator')?.navigationRef;
    globalThis.nav = nav; return !!nav?.isReady();
  }, null, { timeout: 180000 });
  const espera = (ms) => p.waitForTimeout(ms);
  const h = {
    p, espera,
    ir: async (name, params, ms = 1400) => { await p.evaluate(([name, params]) => nav.reset({ index: 1, routes: [{ name: 'Welcome' }, { name, params }] }), [name, params]); await espera(ms); },
    tocar: async (t, { exacto = true, ms = 700, primero = false } = {}) => { const l = p.getByText(t, { exact: exacto }); await (primero ? l.first() : l.last()).click(); await espera(ms); },
    boton: async (name, ms = 700) => { await p.getByRole('button', { name }).last().click(); await espera(ms); },
    a: async (t, { block = 'start', ms = 500, exacto = true } = {}) => { await p.getByText(t, { exact: exacto }).last().evaluate((e, b) => {
      e.scrollIntoView({ block: b });
      // La cabecera redondeada tapa las primeras líneas: se baja un poco para que el título se lea.
      if (b === 'start') { let c = e.parentElement; while (c && c.scrollHeight <= c.clientHeight + 1) c = c.parentElement; if (c) c.scrollTop -= 34; }
    }, block); await espera(ms); },
    pin: async (cifras, entrar) => { for (const d of cifras) { await p.getByText(d, { exact: true }).last().click(); await espera(90); } if (entrar) await h.tocar(entrar); },
    foto: async (n) => { await p.screenshot({ path: path.join(OUT, `${n}.png`) }); console.log('  ', n); },
    cerrar: () => ctx.close(),
  };
  return h;
}

const PIN = '2468';
const altaProfesional = async (h) => {
  await h.p.waitForFunction(() => M('valeriaFollowUp').currentPro(), null, { timeout: 100 }).catch(() => {});
  await h.p.evaluate(async (pin) => { const F = M('valeriaFollowUp'); await F.addPro({ name: 'Logopedia de ejemplo', role: 'logopeda', centre: 'Centro de ejemplo', pin }); await F.verifyPin(pin); }, PIN);
};
/** Crea un perfil vinculado y su historia de seis semanas con las funciones de la aplicación. */
const crearVinculo = (h, d) => h.p.evaluate(async (d) => {
  const F = M('valeriaFollowUp'), C = M('valeriaCartera'), P = M('valeriaPatients');
  const Real = Date; const hace = (n) => new Real(Real.now() - n * 864e5);
  if (!F.currentPro()) await F.verifyPin('2468');
  await P.saveActivePatient({ pid: d.pid, nombre: d.alias });
  const alta = await C.addPatientFromLinkCode((await F.createLinkPayload({ asFamily: true })).code, { alias: d.alias, edad: d.edad });
  const suelta = { c: d.pauta, r: new Real(Real.now() + 12 * 864e5).toISOString().slice(0, 10), n: d.nota ?? '', ...(d.apoyos ? { p: { apoyos: d.apoyos } } : {}) };
  const enFecha = async (n, fn) => { const t = Real.now() - n * 864e5; globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; try { return await fn(); } finally { globalThis.Date = Real; } };
  if (d.sinInforme) return { id: alta.entry.id };
  await enFecha(42, async () => { const pase = await C.generatePase(alta.entry.id, suelta); await F.importNoteCodeDetailed(pase.code, { acceptNewSigner: true }); });
  for (let s = 0; s < 6; s++) for (const area in d.pauta) for (let i = 0; i < Math.round(d.pauta[area] * d.ritmo[s]); i++) await F.logStimulation(area, hace(41 - s * 7 - i * 0.9));
  const inf = await F.exportFamilyReportCode(d.respuesta ?? '');
  const r = await C.importInformeCode(inf.code);
  return { id: alta.entry.id, ok: r.ok, reason: r.reason ?? inf.reason };
}, d);

// ---- Escenas -------------------------------------------------------------------
const ESCENAS = {
  async inicio(b) {
    const h = await abrir(b, FAMILIA); await h.espera(900);
    await h.foto('inicio-bienvenida');
    await h.ir('PatientSelect'); await h.foto('inicio-perfiles');
    await h.ir('FichaRegistro');
    await h.p.getByPlaceholder('Nombre del niño').fill('Estrella'); await h.p.getByPlaceholder('DD / MM / AAAA').fill('12/04/2021'); await h.tocar('Niña');
    await h.a('Nombre del niño o niña', { block: 'center' }).catch(() => {});
    await h.foto('inicio-ficha');
    await h.p.getByPlaceholder('Nombre del tutor').fill('Persona de ejemplo');
    await h.tocar('Selecciona el vínculo…'); await h.tocar('Madre');
    await h.p.getByPlaceholder('tutor@correo.com').fill('familia@example.org'); await h.p.getByPlaceholder('Ej. 600 123 456').fill('600 000 000');
    await h.tocar('Selecciona una patología…'); await h.tocar('Dislalia');
    await h.p.getByPlaceholder('Dr./Dra. …').fill('Consulta de ejemplo'); await h.p.getByPlaceholder('Nombre del logopeda').fill('Logopedia de ejemplo');
    await h.cerrar();
  },
  async ejercicios(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('ExerciseSelection', { screen: 'Exercises' }, 1800); await h.p.getByRole('tab').nth(1).click().catch(() => {}); await h.espera(1200);
    await h.foto('ejercicios-inicio');
    await h.a('Habla y lenguaje'); await h.foto('ejercicios-habla');
    await h.a('Lectura y escritura'); await h.foto('ejercicios-lectura');
    await h.p.getByLabel(/colección de premios/i).last().evaluate((e) => e.scrollIntoView({ block: 'center' })); await h.p.getByLabel(/colección de premios/i).last().click(); await h.espera(1200);
    await h.foto('premios-nivel');
    await h.p.getByText(/^Insignias · /).last().evaluate((e) => e.scrollIntoView({ block: 'start' })); await h.espera(500); await h.foto('premios-insignias');
    await h.a('El armario y premios de Lúa'); await h.foto('premios-armario');
    await h.cerrar();
  },
  async sesion(b) {
    const h = await abrir(b, { ...FAMILIA, '@valeria_paciente': OTRO });
    await h.ir('LingTest', { id: 'ff1' }); await h.tocar('Sí, usa audífonos / implante', { ms: 1200 }); await h.foto('ling-sonidos');
    for (let i = 0; i < 6; i++) await h.tocar('Identifica', { ms: 750 });
    await h.tocar('Comenzar ejercicios →', { ms: 1500 }); await h.foto('ejercicio-pasos');
    await h.a('PASO 4 · EVALUACIÓN'); await h.foto('ejercicio-estrellas');
    await h.tocar('3★', { ms: 2500 }); await h.foto('ejercicio-final');
    await h.cerrar();
  },
  async resultados(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('Results', undefined, 1800); await h.a('Evolución por estrellas'); await h.foto('resultados-evolucion');
    await h.cerrar();
  },
  async formacion(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('ExerciseSelection', { screen: 'Academy' }, 1800); await h.p.getByRole('tab').nth(0).click().catch(() => {}); await h.espera(900); await h.foto('academy-inicio');
    await h.p.getByLabel(/^Lenguaje\. /).last().click(); await h.espera(1200);
    await h.tocar('¿Cuánto lenguaje necesita oír para hablar?', { ms: 1200 }); await h.foto('academy-capsula');
    await h.cerrar();
  },
  async encasa(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('HomeRoutine', { tab: 'today' }); await h.foto('casa-rutina');
    await h.ir('HomeRoutine', { tab: 'micro' }); await h.foto('casa-micro-retos');
    await h.ir('HomeRoutine', { tab: 'print' }); await h.foto('casa-fichas');
    await h.cerrar();
  },
  async lua(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('AventurasLuaHub', undefined, 1800); await h.foto('lua-edades');
    await h.ir('LuaAssessmentPlayer', { ageBand: '3-4', initialQuestionIndex: 0 }); await h.foto('lua-ejercicio');
    await h.ir('LuaAssessmentPlayer', { ageBand: '0-2', initialQuestionIndex: 2 }); await h.foto('lua-registro-adulto');
    const ids = await h.p.evaluate(() => { const A = M('AventurasLua/index'); return [A.LUA_STORIES_CATALOG[0].id, A.LUA_SONGS_CATALOG[0].id, A.LUA_GAMES_CATALOG.map((g) => g.id)]; });
    await h.ir('LuaStoryViewer', { storyId: ids[0] }); await h.foto('lua-cuento');
    await h.ir('LuaGamePlayer', { gameId: ids[2][0] }); for (const i of [0, 1]) { await h.p.evaluate((i) => [...document.querySelectorAll('[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 60 && r.width < 100 && r.height > 60 && r.y > 200; })[i]?.click(), i); await h.espera(250); } await h.foto('lua-juego');
    await h.cerrar();
  },
  async habla(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('MinimalPairs'); await h.p.getByLabel(/Practicar el par rana/).click(); await h.espera(1300); await h.foto('pares-turno');
    await h.a('Voz de casa en el modelo', { block: 'center' }); await h.foto('voz-de-casa');
    await h.p.getByText(/PANEL DEL ADULTO/).last().click(); await h.espera(600); await h.p.getByText(/PANEL DEL ADULTO/).last().evaluate((e) => e.scrollIntoView({ block: 'start' })); await h.espera(500); await h.foto('panel-adulto');
    await h.ir('MinimalPairs'); await h.p.getByLabel(/Practicar el par rana/).click(); await h.espera(1200);
    await h.tocar('Ya estoy listo', { ms: 900 }); if (await h.p.getByText('Parar · decide el adulto', { exact: true }).count()) await h.tocar('Parar · decide el adulto'); await h.p.getByText(/^rana$/i).last().click({ force: true }); await h.p.getByText('¡Fonema conseguido!').waitFor().catch(() => {}); await h.espera(900); await h.foto('pares-acierto');
    await h.ir('SemanticExpansion'); await h.p.getByRole('button', { name: /Practicar rutina/i }).first().click(); await h.espera(1200);
    if (await h.p.getByText('Ya lo tengo todo', { exact: true }).count()) await h.tocar('Ya lo tengo todo', { ms: 1200 });
    await h.foto('vocabulario-juego');
    await h.cerrar();
  },
  async sonidos(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('SensoryBlockList'); await h.tocar('Mi sonido, mi botón', { ms: 1200, primero: true }); await h.foto('sonidos-preparar');
    await h.tocar('Iniciar sesión con el niño/a', { ms: 4000 }); await h.foto('sonidos-boton');
    await h.cerrar();
  },
  async trazo(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('Writing', undefined, 1800); await h.foto('grafomotricidad-letra');
    await h.ir('BlockList', { block: 'atencion' }); await h.foto('atencion-lista');
    await h.cerrar();
  },
  async retos(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('SteamWorlds'); await h.foto('retos-mundos');
    await h.ir('SteamWorld', { worldId: 'S10' }); await h.foto('retos-edades');
    const id = await h.p.evaluate(() => { const w = M('steam/worlds/index'); const l = Object.values(w).find((x) => Array.isArray(x) && x[0]?.challenges); return (l.find((x) => x.id === 'S10') ?? l[0]).challenges[1].id; });
    await h.ir('SteamChallenge', { worldId: 'S10', challengeId: id }); await h.foto('retos-pasos');
    await h.ir('ArCatalog'); await h.foto('ra-catalogo');
    await h.ir('ArActivity', { id: 'S1', mode: 'SET_WITH_LUA' }); await h.foto('51-ra-set-mesa');
    const solo = await h.p.evaluate(() => { const m = M('steam/arActivities'); return Object.values(m).filter(Array.isArray).flat().find((x) => x.group === 'LUA')?.id; });
    await h.ir('ArActivity', { id: solo, mode: 'LUA_SOLO' }); await h.foto('53-ra-lua-mesa');
    await h.cerrar();
  },
  async ajustes(b) {
    const h = await abrir(b, FAMILIA); await altaProfesional(h);
    await h.ir('ExerciseSelection', { screen: 'Settings' }, 1800); await h.p.getByRole('tab').nth(2).click().catch(() => {}); await h.espera(1500);
    await h.a('Variedad de la voz', { block: 'center' }); await h.espera(1200); await h.a('Variedad de la voz', { block: 'center' }); await h.foto('ajustes-voz');
    await h.a('Idioma de la aplicación', { block: 'start' }); await h.foto('ajustes-idioma');
    await h.a('Modo Calma'); await h.foto('ajustes-accesibilidad');
    await h.a('Auditoría del banco de voz', { block: 'center' }); await h.tocar('Auditoría del banco de voz', { ms: 900 }); await h.pin(PIN, 'Entrar'); await h.espera(1500); await h.foto('voz-auditoria');
    await h.cerrar();
  },
  async prescribir(b) {
    const h = await abrir(b, FAMILIA); await altaProfesional(h); await h.p.evaluate(() => M('valeriaFollowUp').clearCurrentPro());
    await h.ir('BlockList', { block: 'audicion' }); await h.p.getByText('Desbloquear Edición Profesional').last().click(); await h.espera(900); await h.foto('profesional-pin');
    await h.pin(PIN, 'Entrar'); await h.espera(4500); await h.a('Asociación vocal inicial', { block: 'center' }); await h.foto('profesional-elegir');
    await h.cerrar();
  },
  async cartera(b) {
    const h = await abrir(b, FAMILIA);
    await h.ir('Cartera'); await h.foto('cartera-acceso');
    await altaProfesional(h);
    const perfiles = [
      { pid: 'c1', alias: 'Marea', edad: '4 años', pauta: { audicion: 3, pares: 2, aventuras: 2 }, ritmo: [0.4, 0.6, 0.6, 0.8, 1, 0.9], nota: 'Cinco minutos después de merendar. Si se cansa, paramos y seguimos mañana.', apoyos: ['espera_larga', 'pictogramas'], respuesta: 'Esta semana ha pedido jugar él solo.' },
      { pid: 'c2', alias: 'Nube', edad: '3 años', pauta: { lenguaje: 3, expansion: 3 }, ritmo: [0.8, 0.7, 0.5, 0.4, 0.4, 0.3] },
      { pid: 'c3', alias: 'Faro', edad: '6 años', pauta: { dislexia: 3, escritura: 2 }, ritmo: [0.6, 0.6, 0.7, 0.6, 0.7, 0.7] },
      { pid: 'c4', alias: 'Brisa', edad: '5 años', pauta: { tea: 2 }, ritmo: [], sinInforme: true },
    ];
    for (const d of perfiles) { const r = await crearVinculo(h, d); if (r.reason) console.log('   aviso', d.alias, r.reason); }
    await h.ir('Cartera', undefined, 1800); if (await h.p.getByText('Modo Profesional', { exact: true }).count()) await h.pin(PIN, 'Entrar'); await h.espera(1500); await h.foto('cartera-lista');
    await h.tocar('Añadir perfil', { ms: 900 }); await h.foto('cartera-anadir');
    await h.ir('Cartera', undefined, 1500); await h.pin(PIN, 'Entrar').catch(() => {}); await h.espera(1200); await h.p.getByText('Marea').last().click(); await h.espera(1800); await h.foto('cartera-perfil');
    await h.a('Pauta para casa'); await h.foto('cartera-pauta');
    await h.a('Próxima revisión'); await h.foto('cartera-nota');
    await h.tocar('Generar pase', { ms: 2500 }); await h.a('Pase de consulta'); await h.foto('cartera-pase');
    await h.a('Hecho frente a recomendado'); await h.foto('cartera-grafico');
    await h.cerrar();
  },
  async seguimiento(b) {
    const h = await abrir(b, FAMILIA); await altaProfesional(h);
    await crearVinculo(h, { pid: NINO.pid, alias: 'Estrella', edad: '5 años', pauta: { pares: 3, expansion: 2, aventuras: 2 }, ritmo: [0.4, 0.6, 0.6, 0.8, 1, 0.6], nota: 'Cinco minutos después de merendar. Si se cansa, paramos y seguimos mañana.' });
    await h.p.evaluate(async () => { const F = M('valeriaFollowUp'); F.clearCurrentPro(); });
    await h.ir('ExerciseSelection', { screen: 'Exercises' }, 1800); await h.p.getByRole('tab').nth(1).click().catch(() => {}); await h.espera(1200); await h.foto('seguimiento-esta-semana');
    await h.ir('FollowUp', undefined, 1800); await h.a('Realizado frente a recomendado'); await h.foto('seguimiento-semanas');
    await h.a('Enviar informe a mi profesional', { block: 'center' }); await h.foto('seguimiento-informe');
    await h.a('Otros centros'); await h.p.getByLabel('Autorizo compartir el resumen').last().click().catch(() => {}); await h.espera(900); await h.a('Otros centros'); await h.foto('seguimiento-otros-centros');
    await h.a('Profesionales y PIN'); await h.tocar('Desbloquear Edición Profesional', { ms: 900 }); await h.pin(PIN, 'Entrar'); await h.espera(4500);
    await h.a('Frecuencia recomendada'); await h.foto('seguimiento-frecuencia');
    await h.a('Profesionales y PIN'); await h.foto('seguimiento-profesionales');
    await h.cerrar();
  },
  async aceptar(b) {
    // Dos aparatos: la familia enseña su vínculo, el profesional firma el pase y la familia lo abre.
    const [fam, pro] = await Promise.all([abrir(b, FAMILIA), abrir(b, FAMILIA)]);
    const vinculo = await fam.p.evaluate(async () => (await M('valeriaFollowUp').createLinkPayload({ asFamily: true })).code);
    await altaProfesional(pro);
    const pase = await pro.p.evaluate(async (v) => {
      const C = M('valeriaCartera'); const e = await C.addPatientFromLinkCode(v, { alias: 'Estrella', edad: '5 años' });
      return (await C.generatePase(e.entry.id, { c: { pares: 3, expansion: 2 }, r: '', n: 'Cinco minutos después de merendar.' })).code;
    }, vinculo);
    await fam.ir('FollowUp', { incomingCode: pase }, 2500); await fam.a('¿Aceptas a este profesional?', { block: 'center' }).catch(() => {}); await fam.foto('seguimiento-aceptar');
    await Promise.all([fam.cerrar(), pro.cerrar()]);
  },
  async objetivos(b) {
    const cartera = [{ id: 'c1', alias: 'Marea', edad: '4 años', pidHash: '', familyPubKey: '', vinculado: '', pases: [], informes: [], creado: dia(9).toISOString() }];
    const h = await abrir(b, { ...FAMILIA, ...AULA, '@valeria_cartera_v1': cartera });
    const A = { ambito: 'aula', id: 'a1' };
    await h.ir('Objetivos', A); await h.foto('objetivos-elegir');
    await h.ir('Objetivos', { ...A, familia: 'comunicar' }); await h.foto('objetivos-puerta');
    await h.ir('ObjetivoDetalle', { ...A, objetivoId: 'pide_ayuda' }); await h.foto('objetivos-detalle');
    await h.ir('ObjetivoCompartir', { ...A, objetivoId: 'pide_ayuda' }, 1800); await h.foto('objetivos-codigo');
    const code = await h.p.evaluate(() => M('valeriaObjetivosCodec').codificarPlan({ de: 'aula', saludo: true, items: [{ objetivoId: 'pide_ayuda', escalon: 1, logros: 3, intentos: 4 }] }));
    await h.ir('ObjetivoApuntar', { ...A, objetivoId: 'pide_ayuda' }); await h.boton(await h.p.evaluate(() => M('i18n/catalog').tNow().objetivos.siSolo), 1300); await h.foto('objetivos-apuntar');
    await h.ir('CarteraPaciente', { id: 'c1' }); await h.foto('objetivos-cartera');
    await h.ir('ObjetivosCasa', { incomingCode: code }); await h.foto('objetivos-casa-llega');
    await h.boton(await h.p.evaluate(() => M('i18n/catalog').tNow().objetivos.leerPlanOk), 4500); await h.ir('ObjetivosCasa', undefined, 1800); await h.foto('objetivos-casa');
    await h.cerrar();
  },
  async aula(b) {
    const h = await abrir(b, AULA);
    await h.ir('AulaPin', { para: 'entrar' }); await h.foto('aula-registro');
    await h.ir('AulaHub', undefined, 1800); await h.foto('aula-inicio');
    await h.ir('AulaAlumno', { pid: 'a1' }); await h.foto('aula-alumno');
    await h.a('Cómo le ayuda trabajar'); await h.foto('aula-apoyos');
    await h.ir('AulaPlan', { rutinaId: 's1' }); await h.foto('aula-plan');
    await h.a('Modo de sesión'); await h.foto('aula-plan-modo');
    await h.ir('AulaCedulas'); await h.foto('aula-cedulas');
    await h.ir('AulaMicroRetos'); await h.foto('aula-micro-retos');
    await h.ir('AulaSeguimiento', { pid: 'a1', tab: 'alumno' }, 1800); await h.foto('aula-seguimiento-alumno');
    await h.ir('AulaSeguimiento', { tab: 'grupo' }, 1800); await h.foto('aula-seguimiento-grupo');
    await h.ir('AulaSeguimiento', { pid: 'a1', tab: 'alumno' }, 1500); await h.a('Nota para la familia', { block: 'center' }).catch(() => {}); await h.foto('aula-nota-casa');
    await h.ir('AulaInforme', { pid: 'a1' }, 1800); await h.foto('aula-informe');
    await h.cerrar();
  },
  async sesiones(b) {
    const h = await abrir(b, AULA);
    await h.ir('AulaSesion', { sesion: SESION }, 1800); await h.foto('aula-turno-espera');
    await h.tocar('Empezar ya', { ms: 1500 }); await h.foto('aula-turno');
    await h.boton('Abrir los controles del docente', 1000); await h.foto('aula-controles');
    await h.tocar('Cerrar controles', { ms: 700 });
    await h.boton('Empezar el turno de Conejo', 2500); await h.p.evaluate(() => nav.goBack()); await h.espera(1800);
    await h.tocar('Con ayuda', { ms: 600 }); await h.tocar('Visual', { ms: 500 }); await h.foto('aula-registro-turno');
    await h.ir('AulaSesion', { sesion: { ...SESION, id: 's2', modo: 'pizarra' } }, 1800); await h.tocar('Empezar ya', { ms: 1500 }); await h.foto('aula-pizarra');
    await h.ir('AulaSesion', { sesion: { ...SESION, id: 's3', modo: 'autonomo', alumnos: ['a3'] } }, 1800); await h.tocar('Empezar ya', { ms: 1500 }); await h.foto('aula-autonomo');
    await h.cerrar();
  },
};

(async () => {
  const pedidas = process.argv.slice(2);
  const cola = Object.keys(ESCENAS).filter((n) => !pedidas.length || pedidas.includes(n));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const fallos = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let n = cola.shift(); n; n = cola.shift()) {
      try { await ESCENAS[n](browser); console.log(n, 'lista'); } catch (e) { fallos.push(n); console.log(n, 'FALLA', String(e.message).split('\n').slice(0, 3).join(' | '), String(e.stack).match(/capture-screenshots\.js:(\d+)/g)?.slice(0, 2).join(' ')); }
    }
  }));
  await browser.close();
  if (fallos.length) { console.log('Escenas con fallo:', fallos.join(', ')); process.exit(1); }
})();
