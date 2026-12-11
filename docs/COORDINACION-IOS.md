# Coordinación · Exportación de Valeria+ a iOS

Documento vivo y único punto de verdad entre los dos equipos. **Quien lo lea al
empezar una sesión sabe qué está hecho, qué está en curso y qué toca después,
sin preguntar a Frank.**

## 1. Equipos y rama

| Lado | Director (planifica y revisa) | Peón (ejecuta) | Entorno |
| --- | --- | --- | --- |
| A | Claude Opus | Claude Sonnet | Claude Code en la nube (Linux, sin Mac) |
| B | Gemini Neon | Gemini Hydrogen | Antigravity |

- **Rama común: `ios/comun`.** Todo el trabajo de iOS vive ahí. Nadie empuja
  a `main`; el merge a `main` lo decide Frank.
- La rama está **fuera de `claude/**`** a propósito: un push a ella no lanza
  `android.yml` (13-40 min de runner por push). Los builds se lanzan a mano
  (`workflow_dispatch`) cuando una tanda lo necesite.
- Ramas personales, si hacen falta: `ios/a-<tarea>` y `ios/b-<tarea>`, que se
  integran en `ios/comun` por merge (nunca `--force`, nunca rebase de la común).

## 2. Guardado automático (obligatorio en los dos lados)

1. **Al terminar cada tarea**, por pequeña que sea: commit + push a
   `ios/comun` en ese mismo momento, antes de empezar la siguiente.
2. **Antes de que se acaben los créditos** (aviso de contexto o de cuota):
   commit + push de lo que haya, aunque esté a medias, con el prefijo `WIP:` y
   la tarea marcada `PAUSADA` en §5 con una línea de «dónde lo dejo».
3. Antes de empezar: `git pull origin ios/comun`. Antes de empujar: otra vez.
   Si hay conflicto, se resuelve integrando lo de los dos; nunca se descarta
   trabajo del otro lado.
4. Mensaje de commit: `[A|B] T<n>: <qué cambia>`. Ejemplo:
   `[B] T3: prebuild iOS sin errores de pods`.
5. Cada push actualiza §5 (estado) y añade una línea a §6 (bitácora) **en el
   mismo commit**. Si no está en este documento, para el otro lado no existe.

## 3. Relevo cuando un lado se queda sin créditos

El lado que entra hace, en este orden y sin preguntar a Frank:
`git pull` → lee §5 y las últimas 10 líneas de §6 → retoma la primera tarea
`PAUSADA` o `LIBRE` → la reclama en §5 (push inmediato de la reclamación) →
trabaja. Una tarea reclamada por el otro lado y sin push en 24 h pasa a `LIBRE`.

## 4. Lo que ya existe (inventario, 5/12/2026)

Hechos comprobados en el repositorio, no supuestos:

- App Expo SDK `~58.0.22`, React Native `0.88.1`, flujo gestionado (no se
  versiona `ios/`). `app.json` → `ios.bundleIdentifier: health.earlify.valeria`,
  `supportsTablet: true`.
- `eas.json` ya tiene perfiles iOS: `ios-simulator`, `ios-preview` (Release,
  interna) y `production`.
- Scripts en `package.json`: `prebuild:ios`, `ios`, `ios:device`, `ios:release`.
- Plugins de configuración propios en `plugins/` (AR, señales de edad, sin audio
  en segundo plano, textos de permisos): **por verificar** cómo se comportan en
  iOS.
- `ios-native/`: port **nativo SwiftUI** separado, con proyecto Xcode, scripts
  de firma y archivado. Su README lo define como esqueleto para probar
  usabilidad, con datos de muestra.
- `docs/arquitectura-exportacion-ios.json`: descripción de las dos vías (Expo/EAS
  y SwiftUI), firma fuera del repo y exportación del `.ipa`.

**Lo que falta en el entorno del lado A** (no se suple con suposiciones):
no hay macOS ni Xcode; la API de Expo (`api.expo.dev`) está bloqueada, así que
EAS Build no se lanza desde aquí. Compilar iOS exige un runner `macos-*` de
GitHub Actions o EAS con `EXPO_TOKEN`, y firmar exige la cuenta Apple Developer
de Frank (certificados y perfiles fuera del repo, como secretos).

## 5. Estado de tareas

Plan detallado en [`docs/PLAN-IOS.md`](./PLAN-IOS.md). Formato de cada fila:

| Id | Tarea | Lado | Estado | Dónde corre | Última nota |
| --- | --- | --- | --- | --- | --- |
| T0 | Rama común y este documento | A | HECHA | — | Creado el 5/12/2026 |
| T1 | Plan de trabajo integral y revisión de este documento | B (Neon) | HECHA | Local | A1-A8 aceptados; plan cerrado (`docs/PLAN-IOS.md` §7) |
| T2 | Prebuild iOS sin firma (`expo prebuild -p ios` + `pod install`), job gates `ubuntu-latest` (A2) y D5 en `plugins/` (A4) | B | HECHA | GitHub Actions `ubuntu-latest` + `macos-*` | Run `47518506799` verde: 48 gates + bundle iOS + prebuild + 127 pods + 5 `.lproj` en `pbxproj` + sin `UIBackgroundModes` (no visto en iOS) |
| T3 | Build de simulador sin firma en **`Release`** (`-configuration Release CODE_SIGNING_ALLOWED=NO`, A1) y arranque con captura | B | HECHA | GitHub Actions `macos-*` | Run `47527538631`: build Release OK (Xcode 26.2 + parche `expo/expo#52754`), viva >15 s sin crash, `iphone-launch.png` verificada (no visto en iOS) |
| T4 | Auditar bifurcaciones `Platform.OS` y APIs Android-only en `src/` + `gestureEnabled: false` en `AulaHubScreen` (A6) | B | HECHA | Local | `AulaHubScreen` bloqueado en iOS + `docs/auditoria-platform-ios.md`; 48 gates + typecheck OK (no visto en iOS) |
| T5 | Voz y ASR en iOS: reproducción Celtia/ILENIA (`expo-audio`), `AVAudioSession`, ASR solo on-device sin caída a red (D8) y UI sin Play Store | B | HECHA | Local + simulador (T3/T7) | D8 aplicada en `valeriaVoice.ts` (sin caída a red en iOS), `resetVoiceAudioMode()` para `playsInSilentMode`, sin Google TTS/nube en iOS; 48 gates + typecheck OK (no visto en iOS) |
| T6 | RA en iOS: modo sin RA digno ya (sin botones muertos ni textos Android); ARKit aparte (T13) | B | HECHA | Local + simulador (T3/T7) | Ocultada cámara AR en iOS sin host (`ValeriaArSceneLaunch`, `ValeriaSteamLuaSoloScreen`); 48 gates + typecheck OK (no visto en iOS) |
| T7 | Workflow `ios.yml` completo: gates (`ubuntu-latest`) + `export:embed` + T2 + T3 + flujos Maestro/navegación iPhone/iPad (A5) | B | HECHA | GitHub Actions `ubuntu-latest` + `macos-*` | Verificado en verde en run `47544495939` (~37 min: Gates `6m47s` + `macos-15` `30m01s`): 48 gates + typecheck + bundle iOS + build Release + smoke 15 s + recorrido 5 pantallas en iPhone e iPad vía `valeria://` + `AXe`, `paths-ignore`, `concurrency`, `workflow_dispatch` (no visto en iOS) |
| T8 | Ficha de privacidad de App Store (`docs/app-store-privacidad.md`), dictamen de cifrado (D4) y ASR on-device de Apple (A7/D8) | B | HECHA | Local | Creado `docs/app-store-privacidad.md` (D8 + D4 + revisión); gates legales OK (no visto en iOS) |
| T9 | Revisión visual de capturas de simulador iPhone e iPad (`supportsTablet: true`, A5) + fixes de layout/SafeArea | B | HECHA | GitHub Actions `macos-*` + Local | Revisadas las 10 capturas (5 iPhone + 5 iPad) del run `47544495939`; corregidos Safe Area inferior en `Welcome` y `maxWidth: 460` en iPad (`81991649`); informe en `docs/revision-simulador-ios.md` (no visto en iOS) |
| T10 | Alta Apple Developer / App Store Connect, `extra.eas.projectId` (adelantable con A8), `eas.json` (`submit.production`) y secretos fuera del repo | A/B (+ Frank) | HECHA | EAS / App Store Connect / Local | Credenciales iOS (Distribution Certificate + Provisioning Profile) creadas en EAS, secretos GitHub, `ascAppId` (`6844595958`), D4 (`ITSAppUsesNonExemptEncryption: true`) y `eas.json` verificados |
| T11 | Validación funcional en iPhone e iPad reales *(reordenada tras T12 por decisión de Frank: directo a TestFlight sin ad hoc/UDID)* | B (+ Frank) | LIBRE | TestFlight + iPhone/iPad real | Lista en cuanto Apple termine de procesar el build 5 en TestFlight y Frank lo instale · Único punto para «visto en iOS» |
| T12 | Build `production`, `eas submit` a TestFlight, carga de privacidad (T8) e instalación por Frank | B (+ Frank) | EN REVISIÓN | GitHub Actions `ubuntu-latest` + EAS + TestFlight | Build `3.0.0 (5)` (`7854bf27-affe-466c-a5f9-30295fe1bd5c`, con `NSPhotoLibraryUsageDescription` + `NSFaceIDUsageDescription` verificados en run `48323414995`) terminado en verde en EAS (`48331486865`) y submission `387c72e7-d33f-4aeb-b0bb-f1993c574cb7` en curso en EAS (el runner GitHub agotó `timeout-minutes: 45` esperando la cola de submit); falta confirmar aceptación en App Store Connect, cuestionario D4, privacidad (T8) e instalación por Frank |
| T13 | *(Post-TestFlight)* Puente nativo ARKit/RealityKit + modelos USDZ en iOS | — | BLOQUEADA | GitHub Actions `macos-*` / EAS | Fuera del hito TestFlight; requiere «sí» de Frank |

Estados: `LIBRE` · `RECLAMADA` · `EN CURSO` · `PAUSADA` · `EN REVISIÓN` · `HECHA` · `BLOQUEADA`.

## 6. Bitácora (una línea por push, la más reciente abajo)

- 2026-12-05 · [A] T0 · Rama `ios/comun` y documento de coordinación.
- 2026-12-05 · [A] D1 decidida (Expo/EAS) y tareas T2-T8 que no necesitan cuenta Apple.
- 2026-12-05 · [B] T1 · Creado `docs/PLAN-IOS.md` (revisión de coordinación, reparto paralelo A/B T2-T13 y decisiones D2-D7); T1 pasa a `EN REVISIÓN` por A.
- 2026-12-05 · [A] T1 revisado: cambios A1-A8 y D8 en `docs/PLAN-IOS.md` §6. Pendiente: D3, D7, D8 de Frank.
- 2026-12-05 · [A] Frank decide D3 (`health.earlify.valeria`), D7 (TestFlight sin RA) y D8 (ASR solo en aparato). Quedan abiertas D2 y D4.
- 2026-12-05 · [B] T1 · Aceptados A1-A8; T1 pasa a `HECHA`. Plan cerrado y lista la Ola 1 (A: T2/T6; B: T4/T8).
- 2026-12-05 · [B] T4/T8 · Reclamadas T4 (`EN CURSO`) y T8 (`RECLAMADA`) para arrancar Ola 1.
- 2026-12-05 · [B] T4 · Bloqueo iOS `gestureEnabled: false`/`headerBackVisible: false` en `AulaHubScreen.tsx` (A6) + auditoría completa `docs/auditoria-platform-ios.md`; 48 gates + typecheck OK (no visto en iOS). T4 `HECHA`.
- 2026-12-05 · [B] T8 · Creada ficha de privacidad `docs/app-store-privacidad.md` (coherente con Play, D8 ASR on-device, dictamen D4 cifrado, sin tocar `site/`); gates legales OK. T8 `HECHA`.
- 2026-12-05 · [B] T6/T2 · Reclamadas T6 (`EN CURSO`) y T2 (`RECLAMADA`) en relevo de A para completar Ola 1.
- 2026-12-05 · [B] T6 · Modo sin RA limpio en iOS (`ValeriaArSceneLaunch.tsx` y `ValeriaSteamLuaSoloScreen.tsx` ocultan lanzadores de cámara sin host ARKit; actividades de botón intactas); 48 gates + typecheck OK (no visto en iOS). T6 `HECHA`.
- 2026-12-05 · [B] T2 · Creado `.github/workflows/ios.yml` (gates en `ubuntu-latest` + `prebuild-ios` en `macos-15`) y actualizado `plugins/withValeriaPermissionStrings.js` (`es/en/gl/eu/ca`, QR en cámara y registro en `pbxproj`); 48 gates + typecheck OK. T2 `EN CURSO` a espera de run verde en GitHub Actions.
- 2026-12-05 · [B] T2 · Retirado `UIBackgroundModes: ["audio"]` en iOS (`app.json` + `plugins/withValeriaNoBackgroundAudio.js`) y verificado en verde en run `47518506799` (48 gates + bundle iOS + prebuild + 127 pods + 5 `.lproj` en `pbxproj` + sin `UIBackgroundModes`). T2 `HECHA` — **Ola 1 completa** (desbloqueadas T3 y T5).
- 2026-12-05 · [B] T3/T5/T7/T9 · Reclamadas Olas 2 y 3 en relevo de A (`T3` `EN CURSO`; `T5`, `T7`, `T9` `RECLAMADA`).
- 2026-12-05 · [B] T3 · Build simulador iOS Release (`CODE_SIGNING_ALLOWED=NO`, Xcode 26.2 + `scripts/patch-expo-modules-jsi-ios.js` por `expo/expo#52754`) OK en run `47527538631` (~38 min en frío); app viva >15 s sin crash y `iphone-launch.png` verificada (Bienvenida completa con Lúa, Fredoka/Nunito y 3 botones; anotada franja inferior en Safe Area para T9; falso positivo de grep en línea 2 de `log stream` se corrige en T7). T3 `HECHA`, T5 `EN CURSO` (no visto en iOS).
- 2026-12-05 · [B] T5 · Aplicada D8 en `valeriaVoice.ts` (ASR estrictamente on-device en iOS sin degradación a red; sin modelo local el ejercicio sigue sin ASR), `resetVoiceAudioMode()` en `valeriaVoicePlayback.ts` para mantener `playsInSilentMode` tras ASR, y `ValeriaVoiceUI.tsx` sin Google TTS ni icono de nube en iOS; 48 gates + typecheck OK (no visto en iOS). T5 `HECHA`, T7 `EN CURSO`.
- 2026-12-05 · [B] T7/T9 · `ios.yml` definitivo en verde en run `47544495939` (~37 min: Gates `6m47s` + `macos-15` `30m01s`) con 10 capturas reales distintas (5 iPhone + 5 iPad vía deep links `valeria://` + `AXe`, tras descartar Maestro por timeout XCTest en iOS 26.2). Revisadas las 10 capturas en `docs/revision-simulador-ios.md`, verificados los arreglos de Safe Area inferior e iPad en `Welcome` (`81991649`). T7 y T9 `HECHA` (no visto en iOS). Fin de Olas 2 y 3; T10–T12 esperan cuenta Apple Developer de Frank.
- 2026-12-06 · [A] `extra.eas.projectId` (cuenta Expo de Frank) en `app.json`; falta el secreto `EXPO_TOKEN` en GitHub (lo pone Frank). Arreglado `check-cartera.js`, que fallaba los domingos (hoy +8 días saltaba una semana; ahora +7).
- 2026-12-06 · [B] T10 (parte) · Añadido paso `workflow_dispatch` en `ios.yml` (`eas-cli whoami` + `project:info` con `EXPO_TOKEN`, sin `eas build`) y alineado `expo.slug` a `valeria` en `app.json` (detectado en run `47616658019`). Verificado en verde en run `47617682661` (`Valeria (robot)` / `earlify-health-team` Admin, `@earlify-health-team/valeria`, ID `96f1174b-785a-4771-af05-8a838ea4f8c0`); 48 gates + typecheck OK (no visto en iOS).
- 2026-12-08 · [A] Frank: cuenta Apple Developer activa; app creada en App Store Connect con bundle `health.earlify.valeria`; **ascAppId (ID de Apple) = 6844595958** (no es secreto). Plan: directo a TestFlight (T12 antes que T11).
- 2026-12-08 · [B] T12 · Aplicado D4 (`ITSAppUsesNonExemptEncryption: true` en `app.json`), `submit.production.ios` (`ascAppId: 6844595958` + vars ASC) en `eas.json`, hook `eas-build-post-install` en `package.json` y job `testflight` en `ios.yml` (`a6593e34`, 48 gates + typecheck OK). Run `48099945768`: `Gates` verde (`7m06s`), `buildNumber` remoto inicializado a `1`, pero `testflight` se detiene como previsto porque faltan certificados iniciales en EAS — error exacto: `Distribution Certificate is not validated for non-interactive builds. / Failed to set up credentials. / Credentials are not set up. Run this command again in interactive mode.` (sin build EAS creado aún; no visto en iOS). Acción única de Frank: ejecutar `npx eas-cli credentials -p ios` (o `npx eas-cli build -p ios --profile production --auto-submit`) en modo interactivo para crear Distribution Certificate + Provisioning Profile en Expo; después relanzar `workflow_dispatch` (`run_testflight=true`).
- 2026-12-09 · [B] T10/T12 · Subido el build `3.0.0 (3)` sin recompilar (`submit-testflight` en `ios.yml`, `2d186bff`) en run `48244564986` (`1m14s`, verde): EAS Build ID `a5500972-5f84-4688-a728-c65e35c5c8d1`, EAS Submission ID `64e9fa02-9023-45cd-b99d-765db01cc7fd`, **aceptado por App Store Connect** (`Submitted your app to Apple App Store Connect!`, grupo `Team (Expo)` creado; procesando en `https://appstoreconnect.apple.com/apps/6844595958/testflight/ios`). T10 `HECHA`; T12 `EN REVISIÓN` hasta que Apple procese (~5–10 min), Frank complete D4/privacidad (T8) e instale en iPhone/iPad reales (T11, aún no visto en iOS). Desde ahora el job `testflight` (`run_testflight=true`) queda operativo sin intervención manual.
- 2026-12-09 · [B] T12 · Build 3 rechazado por Apple (`ITMS-90592`: `ITSAppUsesNonExemptEncryption=true` sin `ITSEncryptionExportComplianceCode`). Retirada `ITSAppUsesNonExemptEncryption` de `app.json` (`d26be36a`, 48 gates + typecheck OK) y lanzado `testflight` no interactivo (`run_testflight=true`): run `48315355381` verde (`Gates` `4m50s` + `testflight` `31m24s`), EAS Build ID `4799d2a8-e25b-47c2-9dcc-173da4613356` (`3.0.0`, build `4`), EAS Submission ID `39e5d9ff-1b49-43fd-9345-4c4f05c4a783`, **aceptado por App Store Connect** (`Submitted your app to Apple App Store Connect!`, procesando en `https://appstoreconnect.apple.com/apps/6844595958/testflight/ios`; no visto en iOS).
- 2026-12-09 · [B] T12 · Verificado en verde el prebuild de `f07f8f23` (`ITMS-90683`, `NSPhotoLibraryUsageDescription` + `NSFaceIDUsageDescription`) en run `48323414995` (`Gates` `5m03s` + `Prebuild + Simulador` `33m17s`; confirmados `OK: NSPhotoLibraryUsageDescription` y `OK: NSFaceIDUsageDescription`). Lanzado `testflight` en run `48331486865`: `Gates` verde (`5m09s`), **Build `3.0.0 (5)` terminado en verde en EAS** (`7m43s`, EAS Build ID `7854bf27-affe-466c-a5f9-30295fe1bd5c`, `.ipa` `YmCjBZu_sf1pqinf6_cf8RBd9JfbqXQELVNEiNCwWHA.ipa`) y submission `387c72e7-d33f-4aeb-b0bb-f1993c574cb7` programada (`Submitting` desde `15:17:55Z`), pero el runner GitHub cortó la espera por `timeout-minutes: 45` (`45m15s`) sin cancelar la submission en EAS. Pendiente confirmar aceptación final en EAS (`https://expo.dev/accounts/earlify-health-team/projects/valeria/submissions/387c72e7-d33f-4aeb-b0bb-f1993c574cb7`) o TestFlight (`https://appstoreconnect.apple.com/apps/6844595958/testflight/ios`); no visto en iOS.

## 7. Plan de trabajo

El plan completo hasta TestFlight vive en [`docs/PLAN-IOS.md`](./PLAN-IOS.md) (escrito por Gemini Neon en T1, pendiente de revisión y mejora conjunta con el lado A). Requisitos que cumple:

- Tareas cerradas y autónomas, cada una con su **«Dónde corre»** (local,
  GitHub Actions `macos-*`, EAS), ficheros disjuntos por ola y criterio de terminada comprobable.
- Sin puntos de parada con decisiones que Frank ya tomó.
- Builds y procesos pesados, solo en CI/EAS, nunca en local.
- Las decisiones abiertas, numeradas y con recomendación (ver §8 y [`docs/PLAN-IOS.md`](./PLAN-IOS.md) §5).

## 8. Decisiones abiertas

- **D1. DECIDIDA (Frank, 5/12/2026): la vía es Expo/EAS.** `ios-native/` no
  forma parte de este trabajo.
- **D2. Dónde se compila**: runner `macos-*` de GitHub Actions o EAS Build.
  Recomendación en [`docs/PLAN-IOS.md`](./PLAN-IOS.md) §5: híbrido (`macos-*` para CI sin firma; EAS para builds firmados y TestFlight).
- **DECIDIDAS (Frank, 5/12/2026):** D3 → bundle ID `health.earlify.valeria` (se queda el de `app.json`); D7 → primer TestFlight sin RA; D8 → reconocimiento de voz solo en el aparato (`requiresOnDeviceRecognition`), y sin modelo local el ejercicio sigue sin ASR.
- **D3–D7 (contexto).** Bundle ID definitivo (`health.earlify.valeria` vs `eu.futureforkids.valeria`), `ITSAppUsesNonExemptEncryption` por `@noble/ciphers`, idiomas `gl`/`eu`/`ca` en `InfoPlist.strings`, validación iPad (`supportsTablet: true`) y TestFlight sin RA. Detalle y recomendaciones en [`docs/PLAN-IOS.md`](./PLAN-IOS.md) §5.

## 9. Reglas del repositorio que también aplican al lado B

`CLAUDE.md` manda en este repo. Las imprescindibles para iOS: no decir «hecho»
de lo que no se ha visto en un iPhone o iPad real («no visto en iOS» si no);
ningún cambio de versión mayor de Expo/RN ni librería nativa nueva sin el «sí»
de Frank y su coste de build dicho antes; Android no se puede romper (los gates
de `android.yml` siguen en verde en cada cambio que toque `src/`).
