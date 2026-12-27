#!/usr/bin/env node
// Comprobaciones de los errores que Frank ya señaló (.claude/errores-frank.md).
// Corre antes de cada push (hook guard-push). Un fallo aquí es un error repetido.
const fs = require('fs');
const read = (p) => fs.readFileSync(p, 'utf8');
const checks = [
  ['R1 Lúa en el inicio', () => /ValeriaCatInteractiveCard/.test(read('src/ValeriaHubV11Screen.tsx'))],
  ['R4 QR con react-native-qrcode-svg', () => /from 'react-native-qrcode-svg'/.test(read('src/ValeriaQRCode.tsx'))],
  ['R7 Lúa en la cabecera de cada módulo', () => /mascot = true/.test(read('src/ui/ScreenHeader.tsx'))],
  ['R20 sin la ilustración de formas hecha a mano en la cabecera', () => !/<Path d="M0 170/.test(read('src/ui/ScreenHeader.tsx'))],
  ['R14 Lúa reacciona en el reto STEAM', () => { const c = read('src/ValeriaSteamChallengeScreen.tsx'); return /CatPixel/.test(c) && /luaIdle/.test(c); }],
  ['R17 Lúa reacciona a aciertos y fallos en todos los ejercicios', () => /emitLuaCheer\(true/.test(read('src/valeriaVoice.ts')) && /emitLuaCheer\(false/.test(read('src/valeriaVoice.ts')) && /<LuaCheerOverlay \/>/.test(read('src/AppNavigator.tsx'))],
  ['R18 la reacción de Lúa va arriba y no tapa', () => /layer: \{ position: 'absolute', top:/.test(read('src/ui/LuaCheer.tsx'))],
  ['R23 Adaptación a sonidos conserva anticipación, pausa y final', () => { const c = read('src/ValeriaSensory/SensoryExerciseScreen.tsx'); return /countdownNumber[^\n]*>\{countdown\}/.test(c) && /stoppingIsOkTitle/.test(c) && /xpRewardTxt/.test(c); }],
  ['R8 entrada animada en filas', () => /enterAt\(/.test(read('src/ui/ListRow.tsx')) && /enterAt\(/.test(read('src/ValeriaBlockTile.tsx'))],
  ['R24 el manual enseña cada imagen que cita', () => {
    const html = read('docs/manual-casos-de-uso.html');
    const imgs = [...html.matchAll(/src="(screenshots\/[^"]+)"/g)].map((m) => m[1]);
    return imgs.length > 0 && imgs.every((f) => fs.existsSync('docs/' + f));
  }],
  ['R24 cada pantalla con «Ver en la mesa (RA)» tiene su captura en el manual', () => {
    const html = read('docs/manual-casos-de-uso.html');
    const screens = fs.readdirSync('src').filter((f) => /Screen\.tsx$/.test(f) && /<ArSceneLaunch\b/.test(read('src/' + f)));
    const shots = { 'ValeriaSteamWorldScreen.tsx': '51-ra-set-mesa.png', 'ValeriaArActivityScreen.tsx': '53-ra-lua-mesa.png' };
    return screens.length > 0 && screens.every((f) => shots[f] && html.includes('screenshots/' + shots[f]));
  }],
  ['R26 la escena de RA pinta las piezas reales de los sets', () => {
    const k = read('android-native/valeria-ar/src/main/java/eu/futureforkids/valeria/ar/ValeriaArSceneActivity.kt');
    return /SetMeshRenderer/.test(k) && /drawSetModel/.test(k) && /buildModel\(/.test(read('src/steam/arScenes.ts'));
  }],
  ['R26 los 15 sets v2.0 y Lúa V6 tienen modelo y todas sus mallas existen', () => {
    const g = read('src/steam/arSetModels.generated.ts');
    const sets = Array.from({ length: 15 }, (_, i) => `S${i}`);
    const names = [...new Set([...g.matchAll(/"m": "([^"]+)"/g)].map((m) => m[1]))];
    return sets.every((id) => g.includes(`"${id}": {"center"`)) && names.length > 40 && names.filter((n) => n.startsWith('lua_v6_')).length > 5
      && names.every((n) => fs.existsSync(`android-native/valeria-ar/src/main/assets/sets/${n}.vmesh`));
  }],
  ['R26 ninguna pieza inventada: las escenas no dibujan siluetas de piezas a mano', () => !/'piece'\s*[,)]/.test(read('src/steam/arScenes.ts').split('const LUA_SCENES')[1].split('export interface')[0])],
  ['R26 el catálogo de RA no pasa por la prueba de cámara frontal', () => !/ArLauncher/.test(read('src/ValeriaArCatalogScreen.tsx'))],
  ['R27 el inventario de activos se inyecta en cada mensaje', () => /inventario-activos\.js/.test(read('.claude/hooks/errores-prompt.js')) && fs.existsSync('scripts/inventario-activos.js')],
  ['R28 ACOPROS: Academy no llama terapeuta a la familia, remite al logopeda y las praxias citan la evidencia', () => {
    const c = read('src/ValeriaAcademy/academyContent.ts');
    return !/ya eres terapeuta/i.test(c) && /Pregunta a tu logopeda/.test(c) && /Cochrane 2015/.test(c)
      && /Lengua de Signos Española \(LSE\)/.test(read('src/ValeriaAcademy/academyDomains.ts'))
      && /earSteps/.test(read('src/ValeriaAcademy/HipoacusiaBottomSheet.tsx'))
      && !/Canciones y Praxias/.test(read('src/i18n/strings.es.ts'));
  }],
  ['R28 ACOPROS: la app no recita las canciones y los cuentos tienen 3 preguntas de comprensión', () => {
    const st = read('src/AventurasLua/Catalog/LuaStoriesCatalog.ts');
    return !/speakLuaToChildSeq\(song\.lyrics/.test(read('src/AventurasLua/Screens/LuaSongPlayerScreen.tsx'))
      && (st.match(/\n        question: /g) || []).length === 30;
  }],
  ['R29 la cabecera fija de Academy es corta: sin «Empieza por aquí», reclamo ni aviso de idioma dentro', () => {
    const c = read('src/ValeriaAcademy/ValeriaAcademyScreen.tsx');
    const head = c.slice(c.indexOf('<ScreenHeader compact'), c.indexOf('</ScreenHeader>'));
    return head.length > 0 && !/AcademyNextStep/.test(c) && !/headerSub|langNotice|gameRow/.test(head);
  }],
  ['R30 Play: las orientaciones de pantalla se declaran opcionales (portrait y landscape required=false)', () => {
    const m = read('android-native/valeria-ar/src/main/AndroidManifest.xml');
    return ['portrait', 'landscape'].every((o) => new RegExp(`android\\.hardware\\.screen\\.${o}"\\s+android:required="false"`).test(m));
  }],
  // Los audios de voz se generan SOLO en GitHub (voice-assets.yml). Un manifiesto
  // del formato nuevo (con paramsHash) tiene que decir que lo escribió CI; uno
  // generado en una máquina local no lo dice y corta el push.
  ['R34 Voz: los audios se regeneran solo en GitHub (voice-assets.yml), nunca en local', () =>
    fs.readdirSync('.').filter((f) => /^voice-assets-manifest\.[\w-]+\.json$/.test(f)).every((f) => {
      const m = JSON.parse(read(f));
      return !('paramsHash' in m) || m.generatedBy === 'github-actions';
    })],
  // Un plan para otro agente (Antigravity, Sonnet…) es autónomo y barato para
  // Frank: cada paquete dice dónde corre, lo pesado va a GitHub Actions y no hay
  // puntos de parada que le obliguen a vigilar (R35, R36). Vale para los planes
  // escritos a partir del 28/11/2026; los entregados antes no se reescriben.
  ['R37 Planes para otro agente: «Dónde corre» en cada paquete, sin puntos de parada y sin trabajo pesado en local', () =>
    fs.readdirSync('docs').filter((f) => /^PLAN-.*(\d{4}-\d{2}-\d{2})\.md$/.test(f)
      && f.match(/(\d{4}-\d{2}-\d{2})\.md$/)[1] > '2026-11-27').every((f) => {
      const t = read(`docs/${f}`);
      if (!/antigravity|sonnet|agente/i.test(t)) return true;
      const paquetes = t.split(/^## P\d/m).slice(1);
      return paquetes.length > 0
        && paquetes.every((b) => /Dónde corre/.test(b))
        && !/puntos? de parada|para y pregunta|espera(r)? (el|su) «sí»|se para y se avisa/i.test(t)
        && !/(sintetiz|regener|build)[^\n]{0,60}en local/i.test(t.replace(/nunca en local|no en local|prohibid[oa][^\n]*en local/gi, ''));
    })],
  // El manual solo cuenta del peluche Lúa lo que Frank ha dicho: cinco versiones impresas y
  // probadas con la electrónica completa. Nada de «prototipo sobre una mesa» ni notas de VIA+ (R40).
  ['R40 Manual: el capítulo de Lúa no dice que sea un prototipo sin hacer ni mete VIA+', () => {
    const m = read('docs/manual-casos-de-uso.html');
    const lua = m.slice(m.indexOf('Lúa, el robot social</h2>'));
    return /cinco versiones/.test(lua) && !/prototipo (sobre una mesa|en desarrollo)|no hay peluche|VIA\+/.test(lua);
  }],
  // Tarjetas de variedad de la voz: el texto traducido se encoge y parte en dos líneas;
  // la insignia «beta» va debajo, no al lado (R41).
  ['R41 Voz: las tarjetas de variedad no desbordan (flexShrink, 2 líneas, beta debajo)', () => {
    const v = read('src/ValeriaVoiceUI.tsx');
    const txt = (v.match(/vqLangTxt:\s*\{[^}]*\}/) || [''])[0];
    const btn = (v.match(/vqLangBtn:\s*\{[^}]*\}/) || [''])[0];
    return /flexShrink:\s*1/.test(txt) && /numberOfLines=\{2\}[^>]*vqLangTxt/.test(v)
      && /flexDirection:\s*'column'/.test(btn);
  }],
  // Una función nueva se integra en el manual y el README donde toca (quién hace qué, privacidad,
  // voces, problemas), sin duplicar ni dejar datos viejos; no basta un capítulo pegado al final (R43).
  ['R43 Manual y README integran el modo aula sin datos desfasados', () => {
    const m = read('docs/manual-casos-de-uso.html');
    const r = read('README.md');
    const cap = (n) => m.slice(m.indexOf(`Capítulo ${n}</div>`), m.indexOf(`Capítulo ${n + 1}</div>`) > 0 ? m.indexOf(`Capítulo ${n + 1}</div>`) : undefined);
    return !/<strong>NHC<\/strong>/.test(m)
      && !/no se ha visto todavía en un aparato Android/.test(m)
      && /Las tres formas de usar la aplicación/.test(m) && /tag doc/.test(m)
      && /modo aula/i.test(cap(6)) && /modo aula/i.test(cap(7)) && /Modo aula/.test(cap(8))
      && /### Modo aula/.test(r) && /\*\*Docente\*\*/.test(r);
  }],
  // Inicio del aula: «Salir del modo aula» es un Pressable con estilos propios, no el Button de
  // Reusables con clases de altura (se montaba sobre «Formación» en Android). El aula usa el mismo
  // registro y PIN de 4 cifras que el modo profesional (R46).
  ['R46 Aula: salida sin solape y registro de docente con PIN de 4 cifras', () => {
    const hub = read('src/ValeriaAula/AulaHubScreen.tsx');
    const pin = read('src/ValeriaAula/AulaPinScreen.tsx');
    const exit = hub.slice(hub.indexOf('{/* 4 · Salida'), hub.indexOf('</ScrollView>'));
    return /<(Pressable|ListRow)/.test(exit) && !/<Button/.test(exit)
      && /registrarDocente/.test(pin) && /verificarPinAula/.test(pin) && !/setAulaPin/.test(pin);
  }],
  // Todo teclado de PIN tiene su tecla Enter y un botón de confirmar siempre visible; nada de entrar
  // solo al completar las cifras sin forma visible de confirmar (R47). Vive en el teclado único (R48).
  ['R47 PIN: tecla Enter en el teclado y botón de confirmar, sin entrar solo', () => {
    const pad = read('src/ui/PinPad.tsx');
    return /CornerDownLeft/.test(pad) && /s\.keyEnter/.test(pad) && /onPress=\{submit\}[\s\S]*onPress=\{submit\}/.test(pad)
      && !/length === (PIN_LEN|4|maxLen)\)\s*(void )?onSubmit/.test(pad);
  }],
  // Un solo teclado de PIN en toda la app (ui/PinPad) y el mismo registro: PIN de 4 cifras escrito
  // dos veces en el aula, en el primer profesional y en «Añadir profesional» (R48).
  ['R48 PIN uniforme: un solo teclado (PinPad) y PIN repetido en todos los registros', () => {
    const fs = require('fs'); const path = require('path');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
    const others = walk('src').filter((f) => !f.endsWith(path.join('ui', 'PinPad.tsx')))
      .filter((f) => /pressDigit|⌫|\['1', '2', '3'\], \['4'/.test(fs.readFileSync(f, 'utf8')));
    const pro = read('src/ValeriaProPin.tsx'); const aula = read('src/ValeriaAula/AulaPinScreen.tsx');
    const fu = read('src/ValeriaFollowUpScreen.tsx');
    return others.length === 0 && /<PinPad/.test(pro) && /<PinPad/.test(aula)
      && /setupPin2/.test(pro) && /errPinMismatch/.test(pro)
      && /pin2/.test(aula) && /newPro\.pin2/.test(fu) && /errPinMismatch/.test(fu);
  }],
  // El inicio del aula no se pinta hasta tener los datos y «Salir» es una fila más de la lista: si la
  // tarjeta de arriba cambia de altura mientras las filas entran animadas, en Android se quedan
  // desplazadas y «Formación» tapa «Salir». Volvió con el 873 aunque el 870 estaba bien (R49).
  ['R49 Aula: inicio pintado tras cargar y «Salir» como fila de la lista (no se solapa con Formación)', () => {
    const hub = read('src/ValeriaAula/AulaHubScreen.tsx');
    const exit = hub.slice(hub.indexOf('{/* 4 · Salida'), hub.indexOf('</ScrollView>'));
    return /\{cargado && \(<>/.test(hub) && /<ListRow[\s\S]*a\.exitBtn/.test(exit) && !/<(Button|Pressable)/.test(exit);
  }],
  // La app no tiene número de historia clínica en ningún sitio: la ficha dejó de pedirlo el 29/11 y
  // la hoja de transición al colegio volvió a usarlo de respaldo del nombre (R56). Solo queda la
  // constante que permite leerlo una vez de un perfil antiguo para borrarlo.
  ['R56 Sin número de historia clínica en ningún sitio (pantallas, textos, hojas, copias)', () => {
    const fs = require('fs'); const path = require('path');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
    const allowed = "const LEGACY_RECORD_FIELD = 'nhc';";
    const hits = walk('src').flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
      .filter((l) => /\bnhc\b|recordNumber/i.test(l) && l.trim() !== allowed).map((l) => `${f}: ${l.trim()}`));
    if (hits.length) console.error(hits.join('\n'));
    return hits.length === 0 && /stripRetiredPatientFields/.test(read('src/valeriaPatients.ts'));
  }],
  // El manual y el README volvieron con la captura del NHC (la sembraban los guiones de captura),
  // con anglicismos y jerga técnica, y llamando «peluche» a Lúa, que es un robot social (R59).
  ['R59 Manual y README sin NHC en las capturas, sin anglicismos y con Lúa como robot social', () => {
    const fs = require('fs');
    const caps = fs.readdirSync('docs').filter((f) => /\.js$/.test(f))
      .filter((f) => /\bnhc\b|historia cl[ií]nica/i.test(fs.readFileSync(`docs/${f}`, 'utf8')));
    if (caps.length) console.error('Capturas con NHC: ' + caps.join(', '));
    const bad = /peluche|juguete|checksum|bitmask|\bPII\b|\bHub\b|\bbackend\b|—/;
    const m = read('docs/manual-casos-de-uso.html').replace(/<code>[\s\S]*?<\/code>/g, '');
    const r = read('README.md').replace(/`[^`]*`/g, '');
    const appWord = /(^|[^\w/.-])app([^\w/.-]|$)/;
    const fails = [['manual', m, bad], ['README', r, bad], ['README app', r, appWord]]
      .filter(([, t, re]) => re.test(t)).map(([n, t, re]) => `${n}: ${t.match(re)[0]}`);
    if (fails.length) console.error(fails.join('\n'));
    return caps.length === 0 && fails.length === 0;
  }],
];
let bad = 0;
for (const [name, fn] of checks) {
  let ok = false; try { ok = fn(); } catch { ok = false; }
  console.log(`${ok ? '✓' : '✖'} ${name}`); if (!ok) bad++;
}
if (bad) { console.error(`\n❌ ${bad} error(es) ya señalados por Frank se han repetido.`); process.exit(1); }
