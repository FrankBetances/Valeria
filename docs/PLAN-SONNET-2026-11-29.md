# Plan de ejecución para Sonnet · Valeria+ · Modo Aula, ficha sin NHC y tarjetas de voz (29/11/2026)

Lo ejecuta **Sonnet, entero y de una vez**. Después, Claude Code (Opus) revisa la rama en GitHub, corrige los bugs y mejora la UX/UI.
El diseño razonado está en [`PLAN-MODO-AULA.md`](PLAN-MODO-AULA.md). Si algo de ese documento choca con este, **manda este**.
Nada de este plan está visto en Android.

## 0. Reglas de ejecución (léelas antes de tocar nada)

1. **Lee `CLAUDE.md` y `.claude/errores-frank.md` enteros.** Las filas R1–R41 son errores ya cometidos y ninguno se repite.
2. **Es un plan autónomo.** Ninguna decisión se deja a Frank: todas están en la tabla de §1. Si aparece una nueva, se elige la opción más conservadora (la que no cambia nada de lo que ve una familia), se apunta en `docs/ENTREGA-SONNET-2026-11-29.md` y se sigue.
3. **Orden fijo: P1 → P2 → … → P9.** Un commit por paquete, con el mensaje `Pn: …`.
4. **Pushes:** solo dos. El primero tras P2 (A y B terminados) y el segundo al final, antes de lanzar el `workflow_dispatch`. Antes de cada push, `git pull --rebase origin <tu rama>` y los gates de §2 en verde. Prohibido `--force` y prohibido empujar a `main`.
5. **Rama:** la que asigne tu sesión, creada desde `origin/claude/clever-fermi-6kx6mq`, que ya contiene este plan.
6. **Sin dependencias nuevas.** Ni `expo-print`, ni drag-and-drop, ni otra librería: todo se hace con lo instalado (React Native, Reanimated, `react-native-svg`, `lucide-react-native`, `react-native-gifted-charts`, `react-native-qrcode-svg`, `@noble/*`, Reusables y HeroUI). Así no cambia el tiempo de build (F1).
7. **Sin trabajo pesado fuera de GitHub Actions (R34/R35).** No se sintetiza voz. El APK y el AAB salen de `android.yml`. Aquí solo se edita, se corren los gates y se hacen capturas de web.
8. **Texto locutado:** si un texto nuevo lo dice la voz de la app (lo que anuncia Lúa en los turnos), corre `node scripts/export-voice-corpus.js` en el mismo commit. Los audios neuronales de esas frases **no** se generan: caen a la voz del sistema, y eso se apunta en la entrega.
9. **No toques los módulos de las familias** salvo en los dos cambios de §P4, que no cambian lo que ven.
10. **Honestidad (§0 de CLAUDE.md):** en la entrega se dice qué se comprobó y con qué. Nunca «hecho» de algo que solo se vio en web.

## 1. Decisiones ya tomadas

| Tema | Decisión |
| --- | --- |
| Destinatario del aula | Maestros de educación especial (PT/AL, aula TEA y aula específica). Tono profesional |
| Qué no se toca | Pantallas y flujos de las familias |
| Datos del alumno | Alias, avatar (icono Lucide + color), idioma y apoyos pedagógicos opcionales. **Nada de** nombre real, fecha, sexo, contacto, patología, NHC ni foto |
| Dónde se guardan | `@valeria_aula_*`, cifrado con `writeEncryptedJSON`/`readEncryptedJSON` de `src/valeriaCrypto.ts` |
| Acceso al aula | Botón secundario «Soy docente» en la Bienvenida. La primera vez se crea un PIN de docente (4–6 cifras, PBKDF2 como `valeriaFollowUp.ts`); después se pide para entrar y para salir del rincón autónomo |
| Ordenar la agenda | Botones subir/bajar (sin arrastre) |
| Informe | QR (`ValeriaQRCode`) y texto para la hoja de compartir del sistema (`Share` de React Native). Sin PDF |
| Iconos | Lucide o `ValeriaBlockIcons`, uno distinto por actividad (R20). Sin emoji |
| Lúa | `ScreenHeader` con `mascot` en todas las pantallas del aula (R7). Las reacciones van arriba y en pequeño, sin tapar contenido (R18) |
| Idiomas de interfaz | es, gl, en y ca, con paridad exacta de claves (la vigila `test-challenger-final-ca-integration.js`) |

## 2. Gates (se corren tal cual salen del workflow, sin quitar ninguno: R38)

```bash
npm ci
grep -oP '(?<=run: )node scripts/\S+(?: --\S+)?' .github/workflows/android.yml |
  while read -r cmd; do $cmd >/dev/null 2>&1 || echo "FALLA: $cmd"; done
npm run typecheck
node scripts/check-frank-errors.js
```

## P1 · Ficha sin número de historia clínica

**Dónde corre:** este contenedor (editar código y gates).

1. `src/ValeriaFichaRegistroScreen.tsx`:
   - quita el estado `nhc`, el `Field` del NHC (líneas ~106-113), su error y `nhc` de `err`, de la validación de `guardar` y del objeto de `saveActivePatient`;
   - la fecha de nacimiento ocupa la fila entera (quita el `View` en fila que la compartía).
2. **No toques** el `nhc?` de `PatientRecord` (`src/valeriaPatients.ts:29`) ni su lectura en `ValeriaPatientSelectScreen.tsx:96`, `ValeriaPatientResultsDashboardScreen.tsx:106-108`, `ValeriaFollowUpScreen.tsx:128` y `valeriaFollowUp.ts`. Son perfiles antiguos que ya lo tienen guardado.
3. Quita `ficha.recordNumber`, `ficha.recordNumberPlaceholder` y `ficha.recordNumberRequired` de `src/i18n/strings.{es,gl,en,ca}.ts`. Mantén `results.recordNumber`, que muestra el NHC de los perfiles antiguos.
4. Declaraciones:
   - `site/privacidad.html:73`: quita «número de historia clínica, »;
   - `site/privacy.html:73`: quita «medical record number, »;
   - `docs/play-console-seguridad-datos.md:117`: quita «NHC, »;
   - `scripts/check-data-safety-declaration.js:46`: quita `'nhc'` de `CAMPOS_FICHA`.
5. Apunta en la entrega: **Frank tiene que quitar el número de historia clínica del formulario de Seguridad de los datos en Play Console.**

## P2 · Tarjetas de variedad de la voz (R41)

**Dónde corre:** este contenedor (editar, gates y capturas de web).

1. `src/ValeriaVoiceUI.tsx`, alrededor de la línea 735 y de los estilos de la 842:
   - `vqLangBtn`: `flexDirection: 'column'`, `minHeight: 52`, `paddingHorizontal: 6`; quita `gap: 5` en fila;
   - `vqLangTxt`: añade `flexShrink: 1` y `lineHeight: 17`, y en el `<Text>` pon `numberOfLines={2}`;
   - «beta» va **debajo** de la etiqueta, con `marginTop: 3`;
   - mide el ancho del contenedor con `onLayout` y, si es menor de 330, usa `width: '48.5%'` (2 columnas); si no, `'31.5%'`.
2. No mezcles `flex` con `flexGrow`/`flexShrink`/`flexBasis` en el mismo elemento (§1c de CLAUDE.md).
3. En `scripts/check-frank-errors.js` añade el check R41: `vqLangTxt` contiene `flexShrink: 1`, el texto lleva `numberOfLines={2}` y `vqLangBtn` tiene `flexDirection: 'column'`. Cambia la columna de comprobación de la fila R41 de `.claude/errores-frank.md` a `` `check-frank-errors`: R41 ``.
4. Capturas de web de la tarjeta de voz (Ajustes) a 320 y 390 px de ancho en **en** y **es**, y de la ficha a 390 px. Guárdalas en `docs/design/entrega-2026-11-29/`.
5. **Primer push.**

## P3 · Datos del aula

**Dónde corre:** este contenedor (editar y gates).

Crea `src/ValeriaAula/` con:

- `aulaTypes.ts`:
  - `Alumno { pid; alias; avatar: { icon; color }; lingua; apoyos: Apoyo[]; creado }`, donde `Apoyo = 'pictogramas' | 'espera_larga' | 'sin_ruido' | 'respuesta_senalar' | 'pantalla_simple'`;
  - `Actividad { id; tipo: 'bloque' | 'pares' | 'expansion' | 'sensorial' | 'escritura' | 'aventura' | 'steam'; ref; titulo; icono }`;
  - `Sesion { id; titulo; pasos: Actividad[]; alumnos: string[]; modo: 'turnos' | 'pizarra' | 'autonomo' }`;
  - `Rutina = Sesion & { dia?: 0..6 }`;
  - `Registro { pid; actividadId; fecha; resultado: 'logrado' | 'con_ayuda' | 'no_logrado'; ayuda?: 'fisica' | 'modelado' | 'gestual' | 'verbal' | 'visual'; nota? }`.
- `aulaStore.ts`: lectura y escritura cifradas de `@valeria_aula_alumnos`, `@valeria_aula_rutinas`, `@valeria_aula_registros` (máximo 2 000, se descartan los más antiguos) y `@valeria_aula_pin`. `pid` = `randomHex(16)` de `src/valeriaCrypto.ts` (CSPRNG). Expón también `withLock` sobre las escrituras, como en `valeriaFollowUp.ts`.
- `aulaCatalog.ts`: el catálogo de actividades sale de lo que **ya existe**: `BLOCKS` y sus `meta` (`valeriaBlocks.ts`), Pares, Expansión, `sensoryCatalog.ts`, Escritura, Aventuras con Lúa y mundos STEAM. Cada entrada sabe navegar a su pantalla con los parámetros que ya usa la app: `ExercisePlayer {id}`, `MinimalPairs`, `SemanticExpansion`, `SensoryExercise {exerciseId}`, `Writing`, `AventurasLuaHub` y `SteamWorld {worldId}`.
- Añade las claves nuevas a `STORAGE_KEYS` en `src/valeriaTheme.ts`.

## P4 · Historial y premios por alumno (código compartido)

**Dónde corre:** este contenedor (editar y gates).

1. `src/valeriaPatients.ts` `appendSessionHistory`: lee el perfil activo y añade `pid` a la entrada (`{ ...entry, pid }`) si no lo trae. Para una familia con un solo perfil no cambia nada visible: Resultados sigue mostrando todas las entradas.
2. `src/valeriaGamification.ts`: `loadGame` y la escritura de `registerSession` usan `@valeria_juego` **salvo** cuando el perfil activo tiene `kind === 'alumno'`; entonces usan `@valeria_aula_juego_<pidHashForLink(pid)>`. Añade `kind?: 'alumno'` a `PatientRecord`.
3. **Turno de un alumno:** al empezar, el aula guarda el perfil activo de la familia (si lo hay) en `@valeria_aula_perfil_previo`, pone como activo `{ pid, nombre: alias, kind: 'alumno', lingua }` con `saveActivePatient`, y al salir del aula restaura el anterior. Así el reproductor, el historial y los premios de Lúa funcionan **sin tocar sus pantallas**.
4. Gate nuevo `scripts/check-aula.js`, añadido a `android.yml` junto a los demás. Comprueba que:
   - `Alumno` no tiene campos `nombre`, `fecha`, `nhc`, `email`, `tel` ni `patologia`;
   - todas las pantallas `src/ValeriaAula/*Screen.tsx` usan `ScreenHeader`;
   - `appendSessionHistory` añade `pid`;
   - la gamificación de familias sigue usando `STORAGE_KEYS.juego`;
   - las claves `aula.*` existen en los cuatro catálogos.

## P5 · Entrada, PIN y Hub del aula

**Dónde corre:** este contenedor (editar, gates y capturas de web).

1. `ValeriaWelcomeScreen.tsx`: debajo del `KidButton` de empezar, un botón secundario «Soy docente · Modo aula». Usa el estilo secundario de `src/components/ui/button.tsx` (contraste AA comprobado, `ada1003`).
2. `AulaPinScreen.tsx`: crear o introducir el PIN (patrón de `ProPinModal`); 5 fallos bloquean 5 minutos.
3. `AulaHubScreen.tsx`. La cabecera es `ScreenHeader` con kicker «Modo aula», el título del aula (editable) y Lúa, y no pasa del 30 % del alto (R29). Debajo, en scroll y en este orden:
   - tarjeta **«Sesión de hoy»**: la rutina del día de la semana si existe; si no, «Prepara la sesión». Es la primera acción y la más grande;
   - **Alumnos**: rejilla de avatares con su alias y un punto de color si llevan más de 7 días sin registro; el último hueco es «+ Añadir»;
   - accesos a Rutinas, Seguimiento del grupo y Formación;
   - pie con «Salir del modo aula», que pide el PIN.
4. Registra las rutas en `AppNavigator.tsx` y en `ValeriaStackParamList`.
5. Animación de entrada con `enterAt` de `src/ui/motion.tsx`, como `ListRow` (R8).

## P6 · Alumnos y plan de sesión

**Dónde corre:** este contenedor (editar, gates y capturas de web).

1. `AulaAlumnoScreen.tsx` (alta y edición): alias, avatar (12 iconos Lucide × 6 colores), idioma de trabajo y apoyos en chips con una frase que explica qué hace cada uno. Bajo los apoyos va el aviso: «No escribas nombres reales ni datos de salud. El centro es responsable de estos datos». Incluye «Eliminar alumno» con confirmación, que borra sus registros y su juego.
2. Los apoyos se aplican **sin tocar los ejercicios**:
   - `sin_ruido`: el catálogo oculta las actividades con ruido de fondo (TEA-5, Sensorial ambiental);
   - `pantalla_simple`: la sesión muestra un paso cada vez;
   - `espera_larga`: el temporizador de transición dura el doble;
   - `pictogramas` y `respuesta_senalar`: se enseñan como recordatorio al docente al empezar el turno.
3. `AulaPlanScreen.tsx`: título, pasos (de 3 a 6, elegidos del catálogo de P3 con buscador por área), botones subir, bajar y quitar, alumnos asignados (uno, varios o todos), modo (Por turnos, Pizarra o Rincón autónomo) y «Guardar como rutina» con día opcional.

## P7 · Sesión en el aula

**Dónde corre:** este contenedor (editar, gates y capturas de web).

`AulaSesionScreen.tsx`:

1. **Agenda visual:** una tira horizontal «primero → después» con el icono y el título de cada paso. El actual va resaltado y los terminados, tachados con una marca.
2. **Transición:** un temporizador visual de 10 s (20 s con `espera_larga`) hecho con un arco de `react-native-svg` animado con Reanimated, antes de cada paso. El docente puede saltarlo.
3. **Por turnos:** banner de Lúa arriba, «Le toca a [alias]», con su avatar. Al tocar «Empezar», se activa el perfil del alumno (P4.3) y se navega a la actividad. Al volver (evento `focus`), se abre la hoja de registro.
4. **Hoja de registro rápido:** tres botones grandes (Logrado, Con ayuda, No logrado). Si es «Con ayuda», cinco chips (física, modelado, gestual, verbal, visual), nota opcional y «Siguiente alumno» o «Siguiente paso». Se guarda en `@valeria_aula_registros`.
5. **Cambio de plan:** un botón del docente que reordena o salta un paso, con el aviso «Cambio de plan» de Lúa (misma idea que TEA-4).
6. **Pizarra:** escala de letra ×1,4, controles del docente plegados en un botón «Docente» arriba a la derecha y un marcador de **estrellas del aula**. Cada «Logrado» de cualquier alumno suma una estrella para todos.
7. **Rincón autónomo:** se oculta la navegación hacia atrás (`gestureEnabled: false` y `BackHandler`), y para salir hay que mantener pulsado 2 s y poner el PIN.
8. **Final:** resumen por alumno (logrados, con ayuda) y «Guardar y volver al aula». Restaura el perfil previo (P4.3).
9. Lo que dice Lúa en los turnos («Le toca a…», «Cambio de plan», «¡Bien hecho, aula!») va al corpus (regla 8 de §0).

## P8 · Seguimiento, informe, puente a casa y formación

**Dónde corre:** este contenedor (editar, gates y capturas de web).

1. `AulaSeguimientoScreen.tsx`:
   - **por alumno**: sesiones, actividades y la **curva de ayudas**, una gráfica de barras apiladas por semana (logrado, con ayuda, no logrado) con `react-native-gifted-charts`, y debajo qué ayuda predomina;
   - **por grupo**: qué actividades tienen más «Logrado» y quién lleva más de 7 días sin trabajar un objetivo.
2. **Informe:** el texto del periodo (alias, actividades y resumen de ayudas, sin datos clínicos) se comparte con `Share.share`, y hay un QR con el resumen corto (≤ 950 caracteres, `MAX_QR_CHARS`). Comprueba el QR con `jsQR` como en R4.
3. **Puente a casa:** el botón «Enviar pauta a la familia» genera, con las funciones existentes de `valeriaFollowUp.ts` (pauta `PAUTA2`), un QR con las áreas trabajadas esa semana. **Antes, lee cómo se firma y se importa `PAUTA2`.** Si exige un profesional dado de alta (`addPro`), el PIN del docente da de alta un profesional con `role: 'otro'` y nombre «Docente de aula». Si no es compatible sin tocar el flujo de las familias, deja el botón fuera y apúntalo en la entrega con el motivo.
4. **Formación:** un dominio de Academy «En el aula» (`academyDomains.ts` y `academyRegistry.ts`) que agrupa las cápsulas existentes de TEA, dislexia, hipoacusia y signos. Sin contenido clínico nuevo. Accede desde el Hub.

## P9 · Textos, política, manual, capturas y build

**Dónde corre:** este contenedor para editar, gates y capturas de web; **GitHub Actions** para el APK y el AAB.

1. Todas las cadenas nuevas, bajo `aula.*`, en `strings.{es,gl,en,ca}.ts`, con paridad exacta. En gallego y catalán, frases naturales, no calcos.
2. Política: sección «Modo aula» en `site/privacidad.html` y `site/privacy.html`. Debe decir que solo hay alias y apoyos pedagógicos opcionales, todo local y cifrado, sin servidor, y que el centro es el responsable de esos datos.
3. Manual (`docs/manual-casos-de-uso.html`): capítulo «Modo aula» con las capturas propias de P5–P8. Regenera el PDF con `node docs/build-pdf.js` y mira la hoja de contactos de todas las páginas: ninguna medio vacía (R40).
4. Capturas de web, una tanda a 390 px (y el Hub también a 320): Bienvenida, PIN, Hub, Alumno, Plan, Sesión (agenda, turno, hoja de registro, pizarra), Seguimiento e Informe. Míralas una a una antes de seguir (E6): contraste, texto cortado, solapes.
5. Gates de §2 en verde, segundo push, y `workflow_dispatch` de `android.yml` sobre tu rama (GitHub MCP `actions_run_trigger`). Espera a que termine y comprueba que existen los artefactos `android-aab` y `android-apk`.
6. Escribe `docs/ENTREGA-SONNET-2026-11-29.md` con:
   - qué se hizo por paquete;
   - qué se comprobó y con qué (gate, captura de web o run);
   - las decisiones nuevas que tuviste que tomar;
   - lo que no se pudo hacer y por qué;
   - el número del run y el enlace al APK.

   La primera línea dice lo que falta. Commit y push de ese fichero (es `docs/**.md`: no lanza build).

## Lo que revisará Claude Code después

Claude Code lee la rama en GitHub con `scripts/revisar-rama.sh`, sin pedir a Frank que pegue nada. Repasa el diff paquete por paquete contra este plan, lee el run y las capturas, corrige los bugs y mejora la UX/UI. Cada desviación sin justificar en la entrega se trata como un error.
