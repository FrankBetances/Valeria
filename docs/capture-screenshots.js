// Recorre Valeria+ (Expo web) y captura las pantallas del manual de usuario.
//
// Uso:
//   1. npm install --no-save --legacy-peer-deps \
//        react-native-web@~0.21.0 react-dom@19.3.0 @expo/metro-runtime@~6.1.1 react-refresh
//   2. npx expo start --web --port 8081          (en otra terminal)
//   3. node docs/capture-screenshots.js          (requiere playwright instalado)
//
// Las imágenes se guardan en docs/screenshots/ y las usa manual-casos-de-uso.html.
// En web no hay reconocimiento de voz (STT): los módulos de voz usan la ruta del
// "juez" (el adulto decide con botones), que es justo la que se documenta.
const { chromium } = require('playwright');
const path = require('path');

const BASE = 'http://localhost:8081';
const OUT = process.env.OUT_DIR || path.join(__dirname, 'screenshots');
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
// Recorte alrededor de un elemento, para los detalles que a pantalla completa
// no se aprecian (la cara de Lúa mide 64 px de ancho).
const shotAround = async (page, loc, name, pad = 16) => {
  const b = await (await loc.elementHandle()).boundingBox();
  await page.screenshot({
    path: path.join(OUT, name + '.png'),
    clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + pad * 2, height: b.height + pad * 2 },
  });
};
const pause = (page, ms) => page.waitForTimeout(ms);

(async () => {
  // CHROMIUM_PATH permite usar un Chromium ya instalado (p. ej. el de CI)
  // cuando su versión no coincide con la que espera playwright.
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'es-ES',
    permissions: [],
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);

  // En web no hay Skia: el confeti del final de sesión rompía la pantalla y las capturas
  // de Resultados (20 y 21) no se podían rehacer. Este sustituto solo existe en la captura.
  await page.addInitScript(() => {
    const mk = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : mk()), apply: () => mk(), construct: () => mk() });
    window.SkiaApi = mk(); window.CanvasKit = mk();
  });

  // Siembra pacientes + un historial de pares mínimos para que el panel de
  // resultados muestre la gráfica de "Sustitución por fonema".
  await page.addInitScript(() => {
    try {
      const p1 = { nombre: 'Lucía Martínez', patologia: 'Hipoacusia con Implante Coclear', genero: 'Niña' };
      const p2 = { nombre: 'Mateo Rodríguez', patologia: 'Dislalia', genero: 'Niño' };
      localStorage.setItem('@valeria_pacientes', JSON.stringify([p1, p2]));
      localStorage.setItem('@valeria_paciente', JSON.stringify(p1));
      // Historial general (evolución por estrellas)
      const hist = [
        { date: '2 jul', name: 'Pares mínimos · rana / lana', avg: 2.1, note: 'Sustitución detectada en 4 de 10 ensayos.', completed: true },
        { date: '4 jul', name: 'Expansión semántica · Rutina de mañana', avg: 2.4, note: '6 palabras trabajadas.', completed: true },
        { date: '6 jul', name: 'Pares mínimos · rana / lana', avg: 2.6, note: 'Sustitución detectada en 2 de 10 ensayos.', completed: true },
        { date: '8 jul', name: 'Pares mínimos · rana / lana', avg: 2.8, note: 'Contraste r̄ → l sin sustituciones.', completed: true },
      ];
      localStorage.setItem('@valeria_historial_completo', JSON.stringify(hist));
      // Registro clínico por par: el % de sustitución baja sesión a sesión.
      const mk = (frac) => Array.from({ length: 10 }, (_, i) => ({ foils: i < frac ? 1 : 0 }));
      const pm = [
        { date: '2025-07-02T10:00:00Z', pairId: 'rana-lana', phoneme: 'r̄ → l', trials: mk(4) },
        { date: '2025-07-06T10:00:00Z', pairId: 'rana-lana', phoneme: 'r̄ → l', trials: mk(2) },
        { date: '2025-07-08T10:00:00Z', pairId: 'rana-lana', phoneme: 'r̄ → l', trials: mk(1) },
      ];
      localStorage.setItem('@valeria_pares_minimos', JSON.stringify(pm));
      // Gamificación con progreso real para la tira del hub y la colección de
      // premios. Las claves son las de GameState (lastDay, perfects): con las
      // antiguas (lastPlayed, perfectSessions) la racha se pinta a 0 porque
      // liveStreak() no encuentra el último día y la captura sale muerta.
      localStorage.setItem('@valeria_juego', JSON.stringify({
        xp: 640, streak: 5, bestStreak: 9,
        lastDay: new Date().toISOString().slice(0, 10),
        sessions: 27, perfects: 6,
        badges: ['primera', 'ses10', 'ses25', 'racha3', 'racha7', 'perfecta', 'perf5', 'madrugadora', 'finde'],
      }));
    } catch (e) { /* noop */ }
  });

  console.log('Cargando bundle…');
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 300000 });
  await page.getByText('Comenzar', { exact: true }).waitFor({ timeout: 300000 });
  await pause(page, 1200);

  // 01 · Bienvenida
  await shot(page, '01-bienvenida');
  console.log('01 bienvenida ✓');

  // 02 · Créditos
  await page.getByText('Comenzar', { exact: true }).click();
  await page.getByText('Continuar', { exact: true }).waitFor();
  await pause(page, 600);
  await shot(page, '02-creditos');
  console.log('02 creditos ✓');

  // 03 · Ficha de registro (rellena)
  await page.getByText('Continuar', { exact: true }).click();
  // Con pacientes ya sembrados, la app NO va directa a la ficha: intercala la
  // pantalla «¿quién va a practicar hoy?». El script se escribió antes de que
  // esa pantalla existiera y por eso moría aquí esperando un campo de texto que
  // no llega. Se pide ficha nueva, que es lo que ilustra esta captura.
  const nuevoPaciente = page.getByText('Perfil nuevo', { exact: true });
  if (await nuevoPaciente.count()) {
    await nuevoPaciente.click();
    await pause(page, 800);
  }
  await page.getByPlaceholder('Nombre del niño').waitFor();
  await pause(page, 400);
  await page.getByPlaceholder('Nombre del niño').fill('Lucía Martínez');
  await page.getByPlaceholder('DD / MM / AAAA').fill('12/04/2019');
  await page.getByText('Niña', { exact: true }).click();
  await shot(page, '03-ficha-registro');
  console.log('03 ficha ✓');

  await page.getByPlaceholder('Nombre del tutor').fill('María Fernández');
  await page.getByText('Selecciona el vínculo…').click();
  await page.getByText('Madre', { exact: true }).click();
  await page.getByPlaceholder('tutor@correo.com').fill('maria.fernandez@correo.com');
  await page.getByPlaceholder('Ej. 600 123 456').fill('600 123 456');
  await page.getByText('Selecciona una patología…').click();
  await page.getByText('Hipoacusia con Implante Coclear', { exact: true }).click();
  await page.getByPlaceholder('Dr./Dra. …').fill('Dr. Frank Betances');
  await page.getByPlaceholder('Nombre del logopeda').fill('Laura Gómez');

  // 04 · Ficha guardada
  await page.getByText('Guardar ficha', { exact: true }).click();
  // Fragmento, no la frase entera: este `waitFor` llevaba el texto literal
  // «Ficha guardada y cifrada en el dispositivo.», que 6fad83b retiró el 7/9/2026
  // al dejar de prometer un cifrado que la ficha no tiene. Desde entonces el
  // capturador moría aquí, en el paso 04, y con él el control de calidad visual
  // que la regla 1 exige. Un retoque de copy no puede volver a apagarlo.
  await page.getByText(/Ficha guardada/).waitFor();
  await pause(page, 400);
  await shot(page, '04-ficha-guardada');
  console.log('04 guardada ✓');

  // 05 · HUB de 4 bloques (Selección de Ejercicios rediseñada)
  // La ficha lleva a Academy —la app abre por la formación—, así que al hub de
  // bloques se entra por la pestaña «Ejercicios» de la barra inferior.
  await page.getByText('Empezar por la formación →').click();
  await page.getByText('valeria+ · academy', { exact: true }).waitFor({ timeout: 120000 });
  await pause(page, 700);
  await page.getByText('Ejercicios', { exact: true }).click();
  await page.getByText('Elige qué quieres practicar hoy', { exact: true }).waitFor({ timeout: 120000 });
  await pause(page, 700);
  await shot(page, '05-hub-bloques');
  console.log('05 hub ✓');

  // El antojo. Con el pescadito desbloqueado y sin usar, la gata lo piensa:
  // misma burbuja que el aparato pinta en la corona del panel con MOOD(1).
  const gataAntojo = page.getByLabel(/Acariciar a la gata/i);
  if (await gataAntojo.count()) {
    await shotAround(page, gataAntojo, 'lua-antojo', 24);
    console.log('antojo ✓');
  }

  // ---- Helper para volver al hub ----
  const goHub = async () => {
    await page.getByText('Elige qué quieres practicar hoy', { exact: true }).waitFor().catch(() => {});
  };

  // ===================== PARES MÍNIMOS =====================
  await page.getByText('Pares de sonidos', { exact: true }).click();
  await page.getByText('BANCO DE CONTRASTES', { exact: true }).waitFor();
  await pause(page, 600);
  await shot(page, '06-pares-banco');           // 06 · banco de contrastes
  console.log('06 pares banco ✓');

  // Modal PIN personal (desde Pares Mínimos). Si aún no hay profesional, crea uno primero para mostrar el teclado real.
  await page.getByText('Desbloquear Edición Profesional').click();
  const setupTitle = page.getByText('Primer acceso profesional', { exact: true });
  if (await setupTitle.isVisible({ timeout: 3000 }).catch(() => false)) {
    await page.getByPlaceholder('Nombre y apellidos').fill('Ana López');
    await page.getByPlaceholder('Centro').fill('Hospital Infantil');
    await page.getByPlaceholder('PIN de 4 dígitos').fill('2468');
    await page.getByPlaceholder('Repite el PIN').fill('2468');
    await page.getByText('Crear profesional y abrir', { exact: true }).click();
    await page.getByText('Modo profesional activo', { exact: true }).waitFor({ timeout: 5000 }).catch(() => {});
    await page.getByRole('button', { name: /Volver|Atrás/i }).first().click();
    await page.getByText('Elige qué quieres practicar hoy', { exact: true }).waitFor({ timeout: 30000 });
    await page.getByText('Pares de sonidos', { exact: true }).click();
    await page.getByText('BANCO DE CONTRASTES', { exact: true }).waitFor();
    await page.getByText('Desbloquear Edición Profesional').click();
  }
  await page.getByText('Modo Profesional', { exact: true }).waitFor();
  await pause(page, 400);
  await shot(page, '07-pin-profesional');       // 07 · modal PIN personal
  console.log('07 pin ✓');
  // Cerrar el modal. El aspa es un icono SVG propio, no texto: se busca por su
  // etiqueta accesible (getByText('✕') dejó de encontrar nada al cambiar el set).
  await page.getByLabel('Cerrar', { exact: true }).first().click().catch(async () => {
    await page.keyboard.press('Escape');
  });
  await pause(page, 400);

  // Iniciar una sesión de pares (primer par: rana / lana)
  await page.getByLabel(/Practicar el par rana/).click();
  await page.getByText('LA APP DICE', { exact: true }).waitFor();
  await pause(page, 900);
  await shot(page, '08-pares-juego');           // 08 · pantalla de juego (2 fichas + consigna)
  console.log('08 pares juego ✓');

  // En web no hay STT → aparece el juez del padre. Marcar "Dijo rana" → éxito + misión + sello
  await page.getByText(/Dijo .rana/).first().click().catch(() => {});
  await page.getByText('¡Fonema conseguido!').waitFor({ timeout: 15000 }).catch(() => {});
  await pause(page, 800);
  await shot(page, '09-pares-veredicto');       // 09 · veredicto + misión + sello doble
  console.log('09 pares veredicto ✓');

  // ---- Helper: volver a inicio y abrir el hub con el paciente ya registrado ----
  const openHubFresh = async () => {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.getByText('Comenzar', { exact: true }).waitFor({ timeout: 120000 });
    await page.getByText('Comenzar', { exact: true }).click();
    await page.getByText('Continuar', { exact: true }).first().waitFor();
    await page.getByText('Continuar', { exact: true }).first().click();
    await page.getByText('Ya tengo un perfil', { exact: true }).click();
    await page.getByText('Selecciona un perfil').waitFor();
    await pause(page, 400);
    await page.getByText('Lucía Martínez').click();
    // La app abre por la formación: elegir paciente deja en Academy, y al hub
    // de bloques se entra por la pestaña «Ejercicios».
    await page.getByText('valeria+ · academy', { exact: true }).waitFor({ timeout: 120000 });
    await page.getByText('Ejercicios', { exact: true }).click();
    await page.getByText('Elige qué quieres practicar hoy', { exact: true }).waitFor({ timeout: 120000 });
    await pause(page, 400);
  };

  // ===================== EXPANSIÓN SEMÁNTICA =====================
  await openHubFresh();
  await page.getByLabel('Practicar expansión semántica y progresión léxica').click();
  await page.getByRole('button', { name: /^rutina /i }).first().waitFor();
  await pause(page, 600);
  await shot(page, '10-expansion-escenarios');  // 10 · lista de escenarios
  console.log('10 expansion escenarios ✓');

  // Pestaña Categorías (progresión léxica)
  await page.getByText('Categorías', { exact: true }).click();
  await page.getByText('CATEGORÍAS LÉXICAS', { exact: true }).waitFor();
  await pause(page, 500);
  await shot(page, '11-expansion-progresion');  // 11 · progresión léxica
  console.log('11 expansion progresion ✓');

  // Iniciar un escenario para captura de juego
  await page.getByText('Rutinas', { exact: true }).click();
  await page.getByRole('button', { name: /^rutina /i }).first().waitFor();
  await pause(page, 300);
  await page.getByRole('button', { name: /^rutina /i }).first().click();
  // Los escenarios abren primero una PREPARACIÓN («qué vais a hacer» + material)
  // que se confirma antes de empezar. Tolerante: si un escenario no la trae, sigue.
  const listo = page.getByText('Ya lo tengo todo', { exact: true });
  if (await listo.isVisible({ timeout: 15000 }).catch(() => false)) {
    await listo.click();
  }
  await page.getByText('LA APP DICE', { exact: true }).waitFor();
  await pause(page, 900);
  // marcar "Lo dijo" → success con acción física
  await page.getByText('Lo dijo', { exact: true }).click().catch(() => {});
  await page.getByText('¡Palabra conseguida!').waitFor({ timeout: 15000 }).catch(() => {});
  await pause(page, 700);
  await shot(page, '12-expansion-juego');       // 12 · juego + acción física del adulto
  console.log('12 expansion juego ✓');

  // ===================== AVENTURAS CON LÚA =====================
  await openHubFresh();
  await page.getByText('Aventuras con Lúa', { exact: true }).first().click();
  await page.getByText('Ejercicios con Lúa', { exact: true }).waitFor({ timeout: 120000 });
  await pause(page, 900);
  await shot(page, '42-aventuras-lua-hub');   // 42 · el módulo, filtrado por edad
  console.log('42 aventuras hub ✓');

  await page.getByText('Ejercicios con Lúa', { exact: true }).first().click();
  await page.getByText(/Ejercicio 1 de/).waitFor({ timeout: 60000 });
  await pause(page, 900);
  await shot(page, '43-aventuras-lua-ficha'); // 43 · el niño toca la ficha
  console.log('43 aventuras ficha ✓');

  // Al tercero, que es el que lleva pauta del adulto y hoja de registro.
  for (let i = 0; i < 2; i++) {
    await page.getByText('Siguiente ejercicio →', { exact: true }).first().click();
    await pause(page, 1200);
  }
  await shot(page, '44-aventuras-lua-registro-adulto'); // 44 · pauta + registro
  console.log('44 aventuras registro ✓');

  // ===================== SELECCIÓN DE PACIENTE + TEST DE LING =====================
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.getByText('Comenzar', { exact: true }).waitFor({ timeout: 120000 });
  await page.getByText('Comenzar', { exact: true }).click();
  await page.getByText('Continuar', { exact: true }).first().waitFor();
  await page.getByText('Continuar', { exact: true }).first().click();
  await page.getByText('Ya tengo un perfil', { exact: true }).click();
  await page.getByText('Selecciona un perfil').waitFor();
  await pause(page, 500);
  await shot(page, '16-pacientes');             // 16 · selección de paciente
  console.log('16 pacientes ✓');
  await page.getByText('Lucía Martínez').click();
  await page.getByText('valeria+ · academy', { exact: true }).waitFor({ timeout: 120000 });
  await page.getByText('Ejercicios', { exact: true }).click();
  await page.getByText('Elige qué quieres practicar hoy', { exact: true }).waitFor({ timeout: 120000 });
  await pause(page, 400);
  await page.getByText('Audición', { exact: true }).click();
  await page.getByText('PROTOCOLO ACOPROS · AUDICIÓN', { exact: true }).waitFor();
  await pause(page, 500);
  await shot(page, '13-audicion-lista');        // 13 · lista de audición prescribible
  console.log('13 audicion ✓');

  // ▶ en el primer ejercicio → Test de Ling (patología con implante)
  await page.getByLabel(/Practicar Asociación vocal inicial/).click();
  await page.getByText('Antes de empezar').waitFor();
  await pause(page, 500);
  await shot(page, '14-ling-pregunta');         // 14 · Test de Ling pregunta previa
  console.log('14 ling ✓');

  await page.getByText('Sí, usa audífonos / implante').click();
  await page.getByText('PRODUCE ESTE SONIDO', { exact: true }).waitFor();
  await pause(page, 700);
  await shot(page, '15-ling-test');             // 15 · sonido en curso
  console.log('15 ling test ✓');

  // Completar el test → ejercicio
  for (let i = 0; i < 6; i++) {
    await page.getByText('Identifica', { exact: true }).click();
    await pause(page, 650);
  }
  await page.getByText('Comenzar ejercicios →').waitFor();
  await page.getByText('Comenzar ejercicios →').click();
  await page.getByText('Sesión de Ejercicios').waitFor();
  await pause(page, 900);
  await shot(page, '17-ejercicio');             // 17 · reproductor de ejercicios (ficha ilustrada)
  console.log('17 ejercicio ✓');

  // Evaluación EPT-3 y fin de sesión
  await page.getByText('PASO 4 · EVALUACIÓN', { exact: true }).scrollIntoViewIfNeeded();
  await pause(page, 400);
  await shot(page, '18-evaluacion-ept3');       // 18 · escala EPT-3
  console.log('18 ept3 ✓');
  await page.getByText('3★', { exact: true }).click();
  await page.getByText('¡Sesión completada!').waitFor();
  await pause(page, 900);
  await shot(page, '19-sesion-completada');     // 19 · recompensas
  console.log('19 completada ✓');

  // ===================== PANEL DE RESULTADOS (con gráfica de fonema) =====================
  await page.getByText('Ver Resultados →').click();
  await pause(page, 1200);
  await shot(page, '20-resultados');            // 20 · panel (motivación + adherencia)
  console.log('20 resultados ✓');
  // Desplazar hasta la gráfica de sustitución por fonema
  const chart = page.getByText('Sustitución por fonema');
  if (await chart.isVisible().catch(() => false)) {
    await chart.scrollIntoViewIfNeeded();
    await pause(page, 600);
    await shot(page, '21-resultados-fonema');   // 21 · gráfica de sustitución por fonema
    console.log('21 fonema ✓');
  } else {
    console.log('21 fonema — gráfica no visible (se omite)');
  }

  // ===================== CU-14 · VOZ DE LA APP / VARIEDAD =====================
  // [v11] La tarjeta de voz ya NO vive al final del hub: se mudó a la pestaña
  // Ajustes, junto con recordatorios, idioma y acceso profesional. Se entra por
  // la barra inferior, que es justo lo que la v11 vino a arreglar.
  await openHubFresh();
  await page.getByText('Ajustes', { exact: true }).click();
  await pause(page, 800);
  await shot(page, '24-ajustes');               // 24 · pestaña Ajustes (v11)
  console.log('24 ajustes ✓');
  const variedad = page.getByText('Variedad de la voz', { exact: true });
  await variedad.waitFor({ timeout: 30000 });
  await page.getByText('Dominicano', { exact: true }).waitFor({ timeout: 30000 });
  await variedad.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await pause(page, 1500); // deja que termine la detección de voz ("Comprobando…")
  await variedad.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await pause(page, 500);
  await shot(page, '22-voz-variedad');          // 22 · selector Castellano/Galego/Dominicano
  console.log('22 voz/variedad ✓');

  // ===================== PREMIOS DE LÚA (colección + escalera de niveles) =====================
  // La tira de juego del hub abre la hoja de premios SIN pedir el PIN: es del
  // niño, no del profesional. Se captura con el progreso sembrado arriba.
  await openHubFresh();
  const tira = page.getByLabel(/colección de premios/i);
  await tira.waitFor({ timeout: 30000 });
  await tira.click();
  await page.getByText('Los premios de Lúa', { exact: true }).waitFor({ timeout: 15000 });
  await pause(page, 900);
  await shot(page, '25-premios');                // 25 · nivel, racha y escalera
  console.log('25 premios ✓');
  const coleccion = page.getByText(/^Insignias · /);
  if (await coleccion.isVisible().catch(() => false)) {
    await coleccion.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await pause(page, 700);
    await shot(page, '26-premios-insignias');    // 26 · las 18 insignias, ganadas y en gris
    console.log('26 insignias ✓');
  } else {
    console.log('26 insignias — no visible (se omite)');
  }

  // El armario: los cinco coleccionables que se le ponen a la gata. Con el
  // progreso sembrado arriba (27 sesiones, racha 5, nivel 7) están los cinco
  // desbloqueados, que es lo que hay que ver en el manual.
  const armario = page.getByText('El armario y premios de Lúa', { exact: true });
  if (await armario.isVisible().catch(() => false)) {
    // Al final del todo: centrar el rótulo dejaba los dos últimos
    // coleccionables debajo del botón «Cerrar».
    const ultimo = page.getByLabel(/Gorro de Maga Estelar/i);
    await (await ultimo.count() ? ultimo : armario)
      .evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await pause(page, 800);
    await shot(page, 'armario-lua');
    console.log('armario ✓');
    for (const etiqueta of [/Flor Turquesa Valeria/i, /Pajarita Escarlata/i]) {
      const item = page.getByLabel(etiqueta);
      if (await item.count()) { await item.click(); await pause(page, 450); }
    }
  } else {
    console.log('armario — no visible (se omite)');
  }
  await page.getByText('Cerrar', { exact: true }).click().catch(() => {});
  await pause(page, 1200);

  // Lúa con los accesorios puestos y ronroneando por una caricia.
  const gata = page.getByLabel(/Acariciar a la gata/i);
  if (await gata.count()) {
    await gata.click();
    await pause(page, 350);
    await shotAround(page, gata, 'lua-caricia', 20);
    console.log('caricia ✓');
    await pause(page, 1900);
  }
  await pause(page, 400);

  // ===================== ACADEMY (hub de dominios, cápsula y quiz) =====================
  // Por la etiqueta de accesibilidad de la pestaña: el texto «Academy» suelto
  // aparece también en la tarjeta del hub, y con dos coincidencias Playwright
  // se planta en vez de elegir.
  await page.getByLabel(/^Academy\./).click();
  await page.getByText('DOMINIOS FORMATIVOS', { exact: true }).waitFor({ timeout: 60000 });
  await pause(page, 900);
  await shot(page, '27-academy-hub');            // 27 · cabecera corta + dominios
  console.log('27 academy hub ✓');

  // Lenguaje es el primer dominio y el más poblado; la tarjeta cabe entera en
  // pantalla, así que el clic no compite con la barra de pestañas.
  await page.getByLabel(/^Lenguaje\. /).click();
  await page.getByText('CÁPSULAS DISPONIBLES', { exact: true }).waitFor({ timeout: 30000 });
  await pause(page, 700);
  await shot(page, '28-academy-capsulas');       // 28 · lista de cápsulas del dominio
  console.log('28 academy cápsulas ✓');

  // La tarjeta de cápsula ya no lleva el prefijo "Cápsula " en su etiqueta
  // accesible: es el título más el estado. Se busca por título, y se elige la
  // del baño de lenguaje a propósito —la Brújula abre la lista y tiene sus
  // propias capturas (38/39), así que aquí se documenta otra—.
  // OJO: los títulos son PREGUNTAS y se retocan; si este selector deja de
  // encontrar, el script no falla, solo se salta las capturas 29 y 30 en
  // silencio. Cuando cambie el título de `dev-input`, cámbialo aquí.
  const capsulaLector = page.getByText('¿Cuánto lenguaje necesita oír para hablar?', { exact: true }).last();
  if (await capsulaLector.isVisible().catch(() => false)) {
    await capsulaLector.click();
    await pause(page, 900);
    await shot(page, '29-academy-lector');       // 29 · lector de la cápsula
    console.log('29 academy lector ✓');
    // Avanzar hasta el quiz: el botón cambia de "Siguiente ›" a "Hacer el quiz →".
    for (let i = 0; i < 12; i++) {
      const quiz = page.getByText('Hacer el quiz →', { exact: true });
      if (await quiz.isVisible().catch(() => false)) { await quiz.click(); break; }
      const next = page.getByText('Siguiente ›', { exact: true });
      if (!(await next.isVisible().catch(() => false))) break;
      await next.click();
      await pause(page, 350);
    }
    await pause(page, 900);
    await shot(page, '30-academy-quiz');         // 30 · quiz de respuesta explicada
    console.log('30 academy quiz ✓');
  } else {
    console.log('29/30 academy — sin cápsulas visibles (se omite)');
  }

  // ===================== CU-15 · PANEL DEL ADULTO (CARGA COMUNICATIVA) =====================
  // Aparece en la pantalla de juego de Pares Mínimos; desplegarlo para ver los
  // tres módulos (ruido babble, gata distractora y quiebre pragmático).
  await openHubFresh();
  await page.getByText('Pares de sonidos', { exact: true }).click();
  await page.getByText('BANCO DE CONTRASTES', { exact: true }).waitFor();
  await pause(page, 500);
  await page.getByLabel(/Practicar el par rana/).click();
  await page.getByText('LA APP DICE', { exact: true }).waitFor();
  await pause(page, 800);
  const panel = page.getByText(/PANEL DEL ADULTO/);
  await panel.waitFor({ timeout: 30000 });
  await panel.scrollIntoViewIfNeeded();
  await panel.click();                           // abre el colapsable
  await page.getByText(/Gata distractora/).waitFor({ timeout: 15000 });
  await panel.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await pause(page, 700);
  await shot(page, '23-panel-adulto');          // 23 · panel desplegado (ruido/gata/quiebre)
  console.log('23 panel adulto ✓');

  // ===================== INTEGRACIÓN SENSORIAL AUDITIVA (ISA) =====================
  // El bloque abre el hub desde el 21/8/2026, así que la tarjeta se ve sin
  // desplazar. El recorrido es el completo: muro del adulto → anticipación →
  // exposición con el botón del niño → pausa segura → valoración → cierre.
  await openHubFresh();
  await page.getByText('Adaptación a sonidos', { exact: true }).first().click();
  await page.getByText('ACTIVIDADES SENSORIALES', { exact: true }).waitFor({ timeout: 30000 });
  await pause(page, 700);
  await shot(page, '31-sensorial-lista');        // 31 · actividades del módulo
  console.log('31 sensorial lista ✓');

  await page.getByText('Mi sonido, mi botón', { exact: true }).first().click();
  // La cabecera del muro adulto rotula ahora la actividad («Mi sonido, mi
  // botón»), no un título genérico: se espera al botón de arranque, que es
  // único en la pantalla.
  await page.getByText('Iniciar sesión con el niño/a', { exact: true }).waitFor({ timeout: 30000 });
  await pause(page, 700);
  await shot(page, '32-sensorial-preparacion');  // 32 · muro de control adulto
  console.log('32 sensorial preparacion ✓');

  await page.getByText('Iniciar sesión con el niño/a', { exact: true }).click();
  await pause(page, 700);
  await shot(page, '33-sensorial-anticipacion'); // 33 · cuenta atrás sin sorpresas
  console.log('33 sensorial anticipacion ✓');

  // La cuenta atrás son 3 s; después la exposición espera al dedo del niño.
  await pause(page, 3200);
  await page.getByText('Mi sonido, mi botón', { exact: true }).last().click();
  await pause(page, 1200);
  await shot(page, '34-sensorial-exposicion');   // 34 · estímulo sonando, Lúa quieta
  console.log('34 sensorial exposicion ✓');

  await page.getByText('Pedir pausa', { exact: true }).last().click();
  await pause(page, 900);
  await shot(page, '35-sensorial-pausa');        // 35 · pausa segura, cero penalización
  console.log('35 sensorial pausa ✓');

  await page.getByText('Finalizar y registrar', { exact: true }).last().click();
  await pause(page, 900);
  await shot(page, '36-sensorial-valoracion');   // 36 · registro clínico del adulto
  console.log('36 sensorial valoracion ✓');

  await page.getByText('Guardar sesión y sumar XP', { exact: true }).last().click();
  await pause(page, 1200);
  await shot(page, '37-sensorial-completada');   // 37 · cierre sereno con XP
  console.log('37 sensorial completada ✓');

  // ===================== ACADEMY · LA BRÚJULA DE LAS PALABRAS =====================
  await openHubFresh();
  await page.getByText('Academy', { exact: true }).last().click();
  await page.getByText('DOMINIOS FORMATIVOS', { exact: true }).waitFor({ timeout: 30000 });
  await pause(page, 800);
  await page.getByText('Cómo aprenden a hablar, el porqué del TPR y qué vicios evitar.', { exact: true })
    .first().click();
  await pause(page, 900);
  // Título de `asha-milestones`. Mismo aviso que arriba: si no coincide, las
  // capturas 38 y 39 se omiten sin error.
  const brujula = page.getByText('¿Qué hitos de lenguaje esperar a cada edad?', { exact: true }).last();
  if (await brujula.count()) {
    await brujula.click();
    await pause(page, 900);
    await shot(page, '38-brujula-intro');        // 38 · el mito del "ya hablará" + disclaimer ASHA
    console.log('38 brujula intro ✓');
    const etapa = page.getByText('1 - 2 años', { exact: true }).last();
    if (await etapa.count()) {
      await etapa.click();
      await pause(page, 800);
      await shot(page, '39-brujula-etapa');      // 39 · receptivo y expresivo separados
      console.log('39 brujula etapa ✓');
    }
  } else {
    console.log('38/39 brujula — cápsula no visible (se omite)');
  }

  // ===================== SEGUIMIENTO + AUDITORÍA DE VOZ + VOZ DE CASA =====================
  await openHubFresh();
  await page.getByText('Ajustes', { exact: true }).click();
  await pause(page, 600);
  const segEntry = page.getByText('Seguimiento entre consultas', { exact: true });
  await segEntry.scrollIntoViewIfNeeded();
  await segEntry.click();
  await page.getByText('Realizado frente a recomendado', { exact: true }).waitFor({ timeout: 30000 });
  await pause(page, 700);
  await shot(page, '63-seguimiento-resumen');
  console.log('63 seguimiento resumen ✓');

  // Desbloquear con el PIN personal 2468 para 67 (frecuencia), 66 (notas), 68 (PINs), 69 (vínculo/pauta2)
  await page.getByText('Desbloquear Edición Profesional').click();
  const setup2 = page.getByText('Primer acceso profesional', { exact: true });
  if (await setup2.isVisible({ timeout: 2000 }).catch(() => false)) {
    await page.getByPlaceholder('Nombre y apellidos').fill('Ana López');
    await page.getByPlaceholder('Centro').fill('Hospital Infantil');
    await page.getByPlaceholder('PIN de 4 dígitos').fill('2468');
    await page.getByPlaceholder('Repite el PIN').fill('2468');
    await page.getByText('Crear profesional y abrir', { exact: true }).click();
  } else {
    for (const d of ['2', '4', '6', '8']) {
      await page.getByText(d, { exact: true }).last().click();
      await pause(page, 120);
    }
    // El PIN nunca entra solo: se confirma con el botón (R47/R48).
    await page.getByText('Entrar', { exact: true }).last().click();
  }
  await page.getByText('Profesional: Ana López').waitFor({ timeout: 15000 });
  await pause(page, 600);

  const planHead = page.getByText('Frecuencia recomendada', { exact: true });
  await planHead.scrollIntoViewIfNeeded();
  await pause(page, 500);
  await shot(page, '67-seguimiento-frecuencia-pro');
  console.log('67 seguimiento frecuencia pro ✓');

  const pautaBtn = page.getByText('Enviar frecuencia como código (VALERIA-PAUTA2)', { exact: true });
  if (await pautaBtn.isVisible().catch(() => false)) {
    await pautaBtn.scrollIntoViewIfNeeded();
    await pautaBtn.click();
    await pause(page, 600);
  }
  const linkCard = page.getByText('Vínculo entre aparatos', { exact: true });
  if (await linkCard.isVisible().catch(() => false)) {
    await linkCard.scrollIntoViewIfNeeded();
    const showLinkBtn = page.getByText('Mostrar QR de vínculo', { exact: true });
    if (await showLinkBtn.isVisible().catch(() => false)) {
      await showLinkBtn.click();
      await pause(page, 600);
    }
    await shot(page, '69-seguimiento-vinculo-pauta2');
    console.log('69 seguimiento vinculo pauta2 ✓');
  }

  const proNoteInput = page.getByPlaceholder('Indicación escrita para casa.');
  if (await proNoteInput.isVisible().catch(() => false)) {
    await proNoteInput.scrollIntoViewIfNeeded();
    await proNoteInput.fill('Practicar contraste r/l 3 veces esta semana.');
    await page.getByText('Guardar en este aparato', { exact: true }).click();
    await pause(page, 700);
    await shot(page, '66-seguimiento-profesional');
    console.log('66 seguimiento profesional ✓');
  }

  const prosHead = page.getByText('Profesionales y PIN', { exact: true });
  await prosHead.scrollIntoViewIfNeeded();
  await pause(page, 500);
  await shot(page, '68-seguimiento-pin-propio');
  console.log('68 seguimiento pin propio ✓');

  const shareHead = page.getByText('Otros centros', { exact: true });
  await shareHead.scrollIntoViewIfNeeded();
  const consentSw = page.getByLabel('Autorizo compartir el resumen');
  if (await consentSw.count()) {
    await consentSw.click().catch(() => {});
    await pause(page, 600);
  }
  await shot(page, '65-seguimiento-otros-centros');
  console.log('65 seguimiento otros centros ✓');

  // Auditoría del banco de voz (Ajustes, bajo PIN profesional)
  await openHubFresh();
  await page.getByText('Ajustes', { exact: true }).click();
  await pause(page, 600);
  const auditEntry = page.getByText('Auditoría del banco de voz', { exact: true });
  await auditEntry.scrollIntoViewIfNeeded();
  await auditEntry.click();
  await pause(page, 500);
  const keypadModal = page.getByText('Modo Profesional', { exact: true });
  if (await keypadModal.isVisible({ timeout: 3000 }).catch(() => false)) {
    for (const d of ['2', '4', '6', '8']) {
      await page.getByText(d, { exact: true }).last().click();
      await pause(page, 120);
    }
    // El PIN nunca entra solo: se confirma con el botón (R47/R48).
    await page.getByText('Entrar', { exact: true }).last().click();
  }
  await page.getByText('Banco de voz', { exact: true }).waitFor({ timeout: 15000 });
  await pause(page, 700);
  await shot(page, '70-auditoria-voz');
  console.log('70 auditoria voz ✓');
  await page.getByLabel('Volver', { exact: true }).first().click().catch(() => {});

  // Voz de casa del cuidador (dentro de Pares Mínimos)
  await openHubFresh();
  await page.getByText('Pares de sonidos', { exact: true }).click();
  await page.getByText('BANCO DE CONTRASTES', { exact: true }).waitFor();
  await page.getByLabel(/Practicar el par rana/).click();
  await page.getByText('LA APP DICE', { exact: true }).waitFor();
  const cgTitle = page.getByText('Voz de casa en el modelo', { exact: true });
  await cgTitle.scrollIntoViewIfNeeded();
  await pause(page, 600);
  await shot(page, '71-voz-cuidador');
  console.log('71 voz cuidador ✓');

  await browser.close();
  console.log('Capturas completadas.');
})().catch((e) => { console.error(e); process.exit(1); });
