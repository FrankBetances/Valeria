# Plan de trabajo · Valeria+ en iOS (Expo/EAS hasta TestFlight)

**Rama común:** `ios/comun` · **Autor:** Lado B (Gemini Neon) · **Fecha:** 2026-12-05  
**Estado del producto en iOS:** **no visto en iOS** (ninguna tarea de compilación ni ejecución ha corrido todavía).  
**Alcance:** App real de Valeria+ vía **Expo/EAS** (D1 decidida por Frank). `ios-native/` queda fuera.  
**Referencia única de coordinación:** [`docs/COORDINACION-IOS.md`](./COORDINACION-IOS.md).

---

## 0. Revisión de `docs/COORDINACION-IOS.md` (qué falta o está mal)

Hechos comprobados sobre el repositorio actual (`ios/comun`):

1. **Entorno del lado B (§1):** falta especificar que el lado B también corre en Linux en la nube sin macOS ni Xcode; por tanto, ningún lado compila iOS en local.
2. **Número real de gates de Android (§1 y §9):** `.github/workflows/android.yml` ejecuta hoy **48 gates** (`node scripts/...`) + `npm run typecheck` (no 33 como figura en `CLAUDE.md`). Además, los hooks bloqueantes de `.claude/hooks/` corren en el entorno de A y no automáticamente en B, así que B debe ejecutar manualmente esos 48 gates + `typecheck` antes de cada push que toque `src/`, `plugins/` o `app.json`.
3. **Resolución de conflictos en el propio documento (§2):** §5 (tabla) y §6 (bitácora) se editan en cada push; cuando A y B trabajen en paralelo habrá conflictos triviales si no se hace `git pull` justo antes de empujar y se añade siempre al final de §6.
4. **Faltan datos críticos en el inventario (§4):**
   - `app.json` **no tiene** `extra.eas.projectId` (requerido para `eas build` / `eas submit`) ni `ios.infoPlist.ITSAppUsesNonExemptEncryption`.
   - `src/valeriaCrypto.ts` usa cifrado en reposo propio (`@noble/ciphers` XChaCha20-Poly1305 y `@noble/curves` Ed25519): hay que verificar legalmente si aplica exención de exportación antes de declarar `ITSAppUsesNonExemptEncryption: false` (ver D4).
   - `app.json` declara `ios.bundleIdentifier: "health.earlify.valeria"` frente a `android.package: "eu.futureforkids.valeria"`, y `ios-native/` comparte el mismo `health.earlify.valeria` (ver D3).
   - `eas.json` tiene `submit.production: {}` vacío (faltarán `ascAppId` / `appleTeamId` al desbloquear Apple Developer).
   - `assets/icon.png` ya cumple 1024×1024 RGB sin canal alfa (`color_type=2`, evita rechazo ITMS-90717).
   - **Plugins propios en `plugins/`:** comprobado en código que `withValeriaAR.js`, `withValeriaAgeSignals.js` y `withValeriaNoBackgroundAudio.js` solo modifican Android (en principio *no-op* en iOS, por verificar en T2). En cambio, `withValeriaPermissionStrings.js` sí toca iOS: escribe `{es,en}.lproj/InfoPlist.strings` con `withDangerousMod`, **pero sin registrarlos en `project.pbxproj`**, lo que puede hacer que Xcode no los empaquete en el `.app` (por comprobar en T2). Además, `withValeriaNoBackgroundAudio.js` no verifica si `expo-audio` inyecta `UIBackgroundModes` en iOS.
5. **Matiz en §5 T5 (voz):** las voces neuronales pregeneradas de gallego (Celtia) y euskera (ILENIA) se reproducen con `expo-audio` desde `src/valeriaVoiceAssets.ts` y `src/valeriaVoicePlayback.ts` (multiplataforma en código, aún no comprobado en iOS). Lo específico de Android en `src/valeriaVoice.ts` y `src/ValeriaVoiceUI.tsx` es el diagnóstico/descarga de modelos ASR offline (`getSpeechRecognitionServices`, `androidTriggerOfflineModelDownload`, `androidIntentOptions`) y los enlaces a Google Play TTS.
6. **Matiz en §5 T7 (`ios.yml`):** el workflow no debe compilar iOS en cada push de documentación o `site/`. Igual que `android.yml`, necesita `paths-ignore` (`docs/**.md`, `site/**`, `README.md`, `CLAUDE.md`, etc.), `concurrency` con `cancel-in-progress: true` y `workflow_dispatch`.
7. **Leyenda incompleta en §5:** la tabla usa el estado `BLOQUEADA`, pero la línea de leyenda (`Estados: ...`) no lo incluye.

---

## 1. Mapa de ejecución y paralelismo (A vs B)

Principio de reparto: **A y B nunca tocan los mismos ficheros en la misma ola.**
- **Lado A (Opus/Sonnet):** infraestructura CI iOS (`workflows/ios.yml`), `plugins/`, `app.json` (ajustes de prebuild), compilación `xcodebuild`/simulador, RA sin host iOS (`ValeriaAr*`), alta en EAS/TestFlight.
- **Lado B (Neon/Hydrogen):** auditoría y fixes `Platform.OS` en `src/` (excluyendo RA), voz/ASR iOS (`valeriaVoice*`, `ValeriaVoiceUI`), privacidad App Store (`docs/app-store-privacidad.md`), revisión de capturas iPhone/iPad y protocolo de validación en dispositivo real.

```
BLOQUE 1 — DESBLOQUEADO YA (sin cuenta Apple Developer)
  Ola 1 (paralelo):  [A] T2 (prebuild+pods)   | [B] T4 (Platform.OS + Aula) | [B] T8 (Privacidad + cifrado)
  Ola 2 (paralelo):  [A] T3 (simulador+cap)   | [B] T5 (Voz + ASR iOS)      | [A] T6 (RA digna sin ARKit)
  Ola 3 (cierre CI): [A] T7 (ios.yml final)  ──► [B] T9 (revisión capturas iPhone/iPad + fixes layout)

BLOQUE 2 — BLOQUEADO hasta cuenta Apple Developer de Frank (99 €/año)
  Ola 4:             [A + Frank] T10 (Bundle ID, App Store Connect, EAS projectId, secretos)
  Ola 5:             [B + Frank] T11 (Build ios-preview firmado + pruebas en iPhone/iPad real)
  Ola 6:             [A + Frank] T12 (Build production + eas submit + instalación desde TestFlight)

POST-TESTFLIGHT (fuera de este hito):
  Backlog:           T13 (Puente nativo ARKit/RealityKit + modelos USDZ)
```

---

## 2. Bloque 1 · Tareas ejecutables YA (sin cuenta Apple Developer)

> En todas las tareas que toquen `src/`, `plugins/` o `app.json` es obligatorio correr en verde antes del push los **48 gates de `.github/workflows/android.yml`** + `npm run typecheck`. Ninguna tarea de este bloque puede declararse «visto en iOS»; siempre se indica **«no visto en iOS (solo simulador / código)»**.

### T2 · Prebuild iOS sin firma (`expo prebuild -p ios` + `pod install`) y auditoría de plugins
- **Objetivo:** Lograr un `npx expo prebuild -p ios --clean` + `pod install` limpio en CI `macos-*`, verificar el comportamiento real de los 4 config plugins de `plugins/` en iOS (en especial `withValeriaPermissionStrings.js` en `project.pbxproj` y si `expo-audio` añade `UIBackgroundModes`), y resolver cualquier fallo de CocoaPods o `Info.plist`.
- **Ficheros afectados:** `.github/workflows/ios.yml` (creación inicial con job `prebuild-ios`), `plugins/withValeriaPermissionStrings.js` (si los `.lproj` no quedan referenciados en `pbxproj`), `plugins/withValeriaNoBackgroundAudio.js` (solo si `expo-audio` inyecta `UIBackgroundModes` no deseado en iOS), `app.json` (solo ajustes mínimos de `ios.infoPlist` que exija el prebuild).
- **Dónde corre:** GitHub Actions `macos-*` (edición local, ejecución solo en CI).
- **Criterio de terminada comprobable:** Run en verde de `.github/workflows/ios.yml` en `ios/comun` con: (1) `expo prebuild -p ios --clean` exitoso, (2) `pod install` exitoso sin errores de pods ni arquitectura, (3) volcado en log del `Info.plist` generado y confirmación explícita de si `es.lproj/en.lproj` están en `project.pbxproj` y si existe o no `UIBackgroundModes`, (4) los 48 gates de `android.yml` + `typecheck` en verde.
- **Lado asignado:** A.
- **Depende de:** T1 aprobada.

### T4 · Auditoría de bifurcaciones `Platform.OS` y APIs Android-only en `src/`
- **Objetivo:** Auditar las 22 ocurrencias de `Platform.OS` en `src/` (más `Platform.select` en `src/components/ui/*`), `BackHandler` (6 pantallas, en especial **Modo Aula** `AulaHubScreen` y `AulaSesionScreen` donde el gesto *swipe-back* de iOS podría saltarse el PIN), `KeyboardAvoidingView`, `Share.share`, `valeriaNotifications.ts`, `valeriaAgeSignals.ts` y `valeriaCrypto.ts` (Keychain vía `expo-secure-store`). Documentar qué hace cada punto en iOS y aplicar los ajustes seguros fuera de voz y RA.
- **Ficheros afectados:** `docs/auditoria-platform-ios.md` (nuevo) y, según lo hallado, `src/ValeriaAula/AulaHubScreen.tsx`, `src/ValeriaAula/AulaSesionScreen.tsx`, `src/valeriaNotifications.ts`, `src/ValeriaFichaRegistroScreen.tsx`, `src/ValeriaFollowUpScreen.tsx`, `src/ValeriaQrScanModal.tsx`. *(Prohibido tocar `valeriaVoice*`, `ValeriaVoiceUI.tsx`, `valeriaArBridge.ts`, `ValeriaAr*`, `app.json`, `plugins/` ni `.github/workflows/`.)*
- **Dónde corre:** Local (lectura de código, edición, 48 gates de `android.yml` y `npm run typecheck`).
- **Criterio de terminada comprobable:** `docs/auditoria-platform-ios.md` cubre el 100 % de las bifurcaciones de plataforma y `BackHandler` con decisión explícita por fichero; `gestureEnabled: false` (o bloqueo equivalente en navegación) protege Modo Aula en iOS; 48 gates + `typecheck` en verde.
- **Lado asignado:** B.
- **Depende de:** T1 aprobada.

### T8 · Ficha de privacidad de App Store y verificación de cumplimiento de cifrado
- **Objetivo:** Redactar la ficha de privacidad de App Store Connect (*App Privacy Nutrition Labels*) a partir de `docs/play-console-seguridad-datos.md` y `site/privacidad.html` / `site/privacy.html`, garantizando coherencia total con Play Console y manteniendo el correo fijo `frank.alberto.betances.reinoso@gmail.com`. Analizar además `src/valeriaCrypto.ts` (`@noble/ciphers`, `@noble/curves`) para documentar la decisión D4 sobre `ITSAppUsesNonExemptEncryption`.
- **Ficheros afectados:** `docs/app-store-privacidad.md` (nuevo). *(No toca `site/` sin autorización previa de Frank ni `src/`.)*
- **Dónde corre:** Local (`node scripts/check-legal-urls.js --offline` y `node scripts/check-data-safety-declaration.js`).
- **Criterio de terminada comprobable:** `docs/app-store-privacidad.md` contiene las respuestas copiables campo a campo para App Store Connect (categoría «No se recopilan datos», enlaces verificados a `site/`, declaración de permisos Cámara/Micrófono/Reconocimiento de voz y dictamen documentado sobre `ITSAppUsesNonExemptEncryption`), con ambos gates legales en verde.
- **Lado asignado:** B.
- **Depende de:** T1 aprobada.

### T3 · Build de simulador sin firma y arranque con captura automática
- **Objetivo:** Compilar la app para simulador iOS (`xcodebuild -workspace ios/*.xcworkspace -scheme Valeria -sdk iphonesimulator -configuration Debug CODE_SIGNING_ALLOWED=NO`), arrancar un simulador iOS en el runner `macos-*`, instalar el `.app`, lanzarlo y capturar pantalla + logs de arranque para comprobar que no crashea al abrir.
- **Ficheros afectados:** `.github/workflows/ios.yml` (ampliación con job de build y smoke test de simulador) y `scripts/ios-sim-smoke.sh` (nuevo, si conviene aislar el arranque de `xcrun simctl`).
- **Dónde corre:** GitHub Actions `macos-*`.
- **Criterio de terminada comprobable:** Run en verde en GitHub Actions que sube como artefactos: (1) captura PNG de la primera pantalla renderizada en simulador iOS (no pantalla blanca ni pantalla roja de Metro/excepción), (2) log de `simctl` sin crash nativo ni excepción JS fatal en los primeros 15 s tras el lanzamiento.
- **Lado asignado:** A.
- **Depende de:** T2.

### T5 · Voz (TTS pregenerado y sistema) y reconocimiento de voz (ASR) en iOS
- **Objetivo:** Garantizar que en iOS: (1) el banco neuronal pregenerado de gallego (Celtia), euskera (ILENIA), español y catalán se reproduce sin fallos vía `expo-audio` (`valeriaVoicePlayback.ts`), verificando la configuración de `AVAudioSession` (`playsInSilentMode` cuando corresponda para que la app no quede muda si el iPhone tiene el interruptor lateral en silencio); (2) `expo-speech` fallback funciona con las voces iOS; (3) `expo-speech-recognition` (`valeriaVoice.ts`) maneja limpiamente permisos, `requiresOnDeviceRecognition`, `iosTaskHint: 'confirmation'` y degradación a red sin rutas rotas de Android; (4) `ValeriaVoiceUI.tsx` no ofrece ni enlaza a Google Play TTS en iOS y muestra mensajes exactos para iOS.
- **Ficheros afectados:** `src/valeriaVoice.ts`, `src/valeriaVoicePlayback.ts`, `src/ValeriaVoiceUI.tsx`, `src/valeriaCaregiverVoice.ts` (solo si requiere ajuste iOS de `expo-audio`/fichero temporal), y `src/i18n/*` solo si hace falta alguna cadena nueva (respetando `check-ui-strings.js` y `test-challenger-final-ca-integration.js`). *(No toca RA ni workflows.)*
- **Dónde corre:** Edición y 48 gates + `typecheck` en Local; comprobación de arranque sin crash en simulador vía T3/T7 (`macos-*`). La prueba real de micrófono y altavoz con interruptor de silencio queda explícitamente **no vista en iOS** hasta T11.
- **Criterio de terminada comprobable:** Código revisado y adaptado sin llamadas Android-only alcanzables en iOS; `ValeriaVoiceUI.tsx` oculta la instalación de Google TTS en iOS; 48 gates (incluidos todos los `check-voice-*`, `check-asr-*`, `check-no-background-audio.js` y `test-challenger-final-ca-integration.js`) + `typecheck` en verde; `expo export:embed --platform ios` limpio.
- **Lado asignado:** B.
- **Depende de:** T4 (y T3 para smoke en simulador).

### T6 · Realidad Aumentada en iOS: modo sin RA digno (sin ARKit todavía)
- **Objetivo:** Verificar todos los puntos de entrada a RA (`ValeriaHubV11Screen.tsx`, `ValeriaArLauncherScreen.tsx`, `ValeriaArSceneLaunch.tsx`, `ValeriaSteamLuaSoloScreen.tsx` y pantallas de sets STEAM) cuando `isArAvailable()` y `canOpenArScene()` devuelven `false` en iOS. Asegurar que no haya tarjetas con botones muertos, ni menciones a «Android/ARCore», ni rutas rotas: el adulto debe ver una experiencia limpia y honesta en iOS mientras el puente ARKit queda para T13.
- **Ficheros afectados:** `src/ValeriaArSceneLaunch.tsx`, `src/ValeriaArLauncherScreen.tsx`, `src/valeriaArBridge.ts` (solo si falta alguna guarda), `src/ValeriaHubV11Screen.tsx` (solo si expone RA sin host). *(No toca `valeriaVoice*` ni `ValeriaAula/`.)*
- **Dónde corre:** Local (48 gates + `typecheck` + capturas web) + verificación en simulador vía T3/T7.
- **Criterio de terminada comprobable:** Con `NativeModules.ValeriaAr` ausente (caso iOS), ninguna pantalla renderiza un botón de RA roto ni promete cámara AR; los gates `check-ar-bridge-contract.js`, `check-ar-concurrency.js`, `check-steam-ar-needs.js`, `check-frank-errors.js` y el resto de los 48 gates de `android.yml` siguen en verde (Android intacto).
- **Lado asignado:** A.
- **Depende de:** T4.

### T7 · Consolidación del workflow `.github/workflows/ios.yml`
- **Objetivo:** Dejar definitivo `.github/workflows/ios.yml` ejecutando en cada cambio relevante de `ios/comun` (y vía `workflow_dispatch`): (1) los 48 gates de `android.yml` + `npm run typecheck`, (2) `npx expo export:embed --platform ios`, (3) prebuild iOS + `pod install` (T2), (4) build de simulador sin firma + smoke test con capturas en iPhone y iPad (T3). Con `paths-ignore` para docs/site y `concurrency` con `cancel-in-progress: true`. Android (`android.yml`) no se toca.
- **Ficheros afectados:** `.github/workflows/ios.yml`.
- **Dónde corre:** GitHub Actions `macos-*`.
- **Criterio de terminada comprobable:** Un `workflow_dispatch` completo sobre `ios/comun` termina entero en verde con artefactos de capturas de simulador iPhone e iPad, y un push que solo edite `docs/*.md` no dispara el workflow.
- **Lado asignado:** A.
- **Depende de:** T2, T3, T5, T6.

### T9 · Revisión visual de simulador (iPhone + iPad) y preparación pre-Apple
- **Objetivo:** Inspeccionar las capturas reales de simulador iPhone e iPad generadas por T7 (Safe Area / notch / Dynamic Island, barra de pestañas, fuentes Fredoka/Nunito, contraste, disposición `supportsTablet: true` en iPad). Corregir cualquier defecto visual o de layout detectado y dejar preparada la lista de valores no secretos que entrarán en `app.json` y `eas.json` en cuanto Frank active la cuenta Apple Developer.
- **Ficheros afectados:** `docs/revision-simulador-ios.md` (nuevo) y ficheros de pantallas en `src/` solo donde las capturas de simulador muestren defectos concretos.
- **Dónde corre:** Capturas en GitHub Actions `macos-*` (T7); inspección y fixes en Local (+ 48 gates + `typecheck`).
- **Criterio de terminada comprobable:** `docs/revision-simulador-ios.md` enlaza el número de run de T7 y documenta cada pantalla revisada en iPhone e iPad sin defectos abiertos; si hubo fixes en `src/`, nuevo run completo de T7 en verde y 48 gates de Android en verde.
- **Lado asignado:** B.
- **Depende de:** T7.

---

## 3. Bloque 2 · BLOQUEADO hasta cuenta Apple Developer de Frank

> **Bloqueo externo:** requiere cuenta **Apple Developer Program** (99 €/año) activa de Frank, decisiones **D2**, **D3** y **D4** cerradas, y credenciales/secretos cargados fuera del repositorio (`EXPO_TOKEN` y/o App Store Connect API Key).

### T10 · Alta en Apple Developer, App Store Connect y configuración EAS
- **Objetivo:** Registrar el Bundle ID definitivo (D3), crear la ficha de Valeria+ en App Store Connect, vincular el proyecto EAS (`extra.eas.projectId` en `app.json`), completar `eas.json` (`submit.production` con `ascAppId` y `appleTeamId`, sin secretos) y configurar `ITSAppUsesNonExemptEncryption` según D4.
- **Ficheros afectados:** `app.json`, `eas.json`. *(Certificados, `.p8`, `.p12`, `.mobileprovision` y `EXPO_TOKEN` nunca entran en git.)*
- **Dónde corre:** Portal Apple Developer + App Store Connect + EAS (Frank) / Local (solo config no secreta).
- **Criterio de terminada comprobable:** `app.json` tiene `extra.eas.projectId` y `ios.bundleIdentifier` definitivo; `eas.json` tiene `submit.production` completo; `git status` limpio de secretos; `eas build:list --platform ios` (o run CI con `EXPO_TOKEN`) autentica sin error.
- **Lado asignado:** A (+ Frank).
- **Depende de:** Cuenta Apple Developer, D2, D3, D4, T7 en verde.

### T11 · Build firmado `ios-preview` y validación en iPhone e iPad reales
- **Objetivo:** Generar el primer `.ipa` firmado en configuración Release (`eas build --platform ios --profile ios-preview`, o equivalente en CI según D2), instalarlo en el iPhone y/o iPad real de Frank y ejecutar la lista completa de verificación en hardware real:
  1. Arranque en frío, fuentes, Safe Area, rotación/iPad.
  2. Los 4 idiomas de interfaz + diálogos de permiso del sistema localizados.
  3. Voz pregenerada (gallego Celtia, euskera ILENIA, es, ca) con altavoz y con el **interruptor lateral de silencio activado**.
  4. Micrófono + `expo-speech-recognition` (on-device y red) en ejercicios reales.
  5. Cámara QR (`expo-camera`) en seguimiento/cartera.
  6. Notificaciones locales (`expo-notifications`).
  7. `Share.share` de informes/códigos y cifrado en reposo en Keychain (`expo-secure-store`).
  8. Modo Aula (bloqueo de salida con PIN sin escape por *swipe-back*) y degradación limpia de RA.
- **Ficheros afectados:** `docs/validacion-dispositivo-ios.md` (nuevo) + correcciones puntuales en `src/` para cualquier fallo observado en aparato real.
- **Dónde corre:** EAS Build (`ios-preview`) + iPhone/iPad físico de Frank; fixes en Local (+ 48 gates + `typecheck` + T7).
- **Criterio de terminada comprobable:** Checklist de `docs/validacion-dispositivo-ios.md` firmado con resultado real en aparato (iPhone/iPad) de Frank, cero crashes y cero bloqueadores; solo a partir de aquí se puede escribir **«visto en iOS»**.
- **Lado asignado:** B (+ Frank).
- **Depende de:** T10, T9.

### T12 · Build `production`, subida a TestFlight y ficha de privacidad
- **Objetivo:** Compilar el `.ipa` de publicación (`eas build --platform ios --profile production` con `autoIncrement: true`), subirlo a App Store Connect (`eas submit --platform ios --profile production`), cargar la ficha de privacidad de T8 en App Store Connect y verificar que Apple procesa el binario sin rechazos ITMS (icono, permisos, cifrado) hasta quedar instalable en TestFlight.
- **Ficheros afectados:** Ninguno de código (solo actualización de estado en `docs/COORDINACION-IOS.md`).
- **Dónde corre:** EAS Build + EAS Submit + App Store Connect / TestFlight.
- **Criterio de terminada comprobable:** Número de build de EAS/App Store Connect en estado «Listo para pruebas» en TestFlight, sin avisos ITMS pendientes, e instalación confirmada por Frank desde la app TestFlight en iPhone/iPad real.
- **Lado asignado:** A (+ Frank).
- **Depende de:** T11 en verde + T8.

---

## 4. Fuera de alcance de este hito (Post-TestFlight)

### T13 · Puente nativo ARKit / RealityKit para iOS *(Backlog, no bloquea TestFlight)*
- **Objetivo:** Implementar el host nativo Swift (`ValeriaAr`) con `AVCaptureSession` + `ARKit`/`RealityKit`, convertir los modelos `.glb` de `assets/models/` a `.usdz` y montarlo vía config plugin en `plugins/withValeriaAR.js` respetando el contrato MDR de `src/valeriaArBridge.ts`.
- **Dónde corre:** GitHub Actions `macos-*` / EAS Build + iPhone/iPad físico con TrueDepth/LiDAR según ejercicio.
- **Depende de:** T12 en TestFlight y aprobación explícita de Frank (incluyendo coste de build y librerías nativas).

---

## 5. Decisiones abiertas (numeradas y con recomendación)

| Id | Decisión | Estado actual (comprobado) | Recomendación |
| --- | --- | --- | --- |
| **D1** | Vía técnica iOS (Expo/EAS vs SwiftUI `ios-native/`) | **DECIDIDA (Frank, 5/12/2026): Expo/EAS.** `ios-native/` queda fuera. | Cerrada. |
| **D2** | Dónde se compila (GitHub Actions `macos-*` vs EAS Build) | Abierta. En el entorno de A y B no hay macOS ni acceso directo a `api.expo.dev` en A (sin comprobar en B). | **Híbrido:** GitHub Actions `macos-*` para CI sin firma en `ios/comun` (T2, T3, T7: gratis en repo público) y **EAS Build + EAS Submit** para builds firmados y TestFlight (T10-T12), porque evita gestionar Keychain/perfiles a mano en CI. |
| **D3** | Bundle Identifier definitivo en iOS | `app.json` tiene `health.earlify.valeria`; Android usa `eu.futureforkids.valeria`; `ios-native/` también usa `health.earlify.valeria`. **Sin comprobar** cuál está registrado en Apple. | Confirmar con Frank **antes de T10** si la ficha de App Store será `health.earlify.valeria` (mantener tal cual) o `eu.futureforkids.valeria` (unificar con Android). Una vez creado en App Store Connect no se puede cambiar. |
| **D4** | `ITSAppUsesNonExemptEncryption` por uso de `@noble/ciphers` | `app.json` no declara esta clave. `src/valeriaCrypto.ts` usa XChaCha20-Poly1305 y Ed25519 en reposo. **Sin comprobar** encaje legal exacto en Apple Export Compliance. | Dictaminar en T8: si el cifrado exclusivamente local/autenticación entra en exención EAR de Apple, añadir `ITSAppUsesNonExemptEncryption: false` en `app.json`; si no, documentar la autoclasificación en App Store Connect antes de T12. |
| **D5** | Idiomas de permisos del sistema iOS (`InfoPlist.strings`) | `plugins/withValeriaPermissionStrings.js` solo genera `es` y `en`, aunque la app soporta también `gl`, `eu`, `ca`. | Añadir `gl`, `eu` y `ca` en `withValeriaPermissionStrings.js` (durante T2 o T5) y asegurar su registro en `project.pbxproj` para que iOS muestre los diálogos nativos en la lengua del dispositivo. |
| **D6** | Soporte iPad (`supportsTablet: true`) | `app.json` declara `supportsTablet: true`. **Sin comprobar** cómo se renderiza en iPad real o simulador. | Mantener `supportsTablet: true` (uso habitual en consulta logopédica) y auditar capturas de simulador iPad en T7/T9 antes de TestFlight. |
| **D7** | Alcance de RA en el primer TestFlight | `valeriaArBridge.ts` no tiene host iOS; T6 pide modo sin RA digno. | Publicar primer TestFlight **sin RA** (accesos de RA ocultos o desactivados limpiamente en iOS en T6) y dejar el puente ARKit en T13 post-TestFlight. |

---

## 6. Revisión del lado A (Claude, 5/12/2026)

Comprobado en el repo: 48 gates en `android.yml`; `withValeriaPermissionStrings.js`
escribe los `.lproj` sin `withXcodeProject`; `play-console-seguridad-datos.md`
declara «no recopila»; `AulaSesionScreen.tsx:148` ya pone `gestureEnabled: !bloqueado`
pero **`AulaHubScreen.tsx` no** (solo `BackHandler`, que en iOS no existe): ahí sí
hay escape por gesto. El plan es bueno; estos cambios lo mejoran y quedan aplicados
como parte del plan salvo que B los discuta en esta sección:

| # | Cambio | Por qué |
| --- | --- | --- |
| A1 | **T3 compila el simulador en `Release`, no en `Debug`** (`-configuration Release CODE_SIGNING_ALLOWED=NO`) | Un build Debug carga el JS desde Metro: sin Metro en el runner abre en blanco o en rojo y la captura no prueba nada. Release lleva el bundle dentro |
| A2 | **El job de gates de `ios.yml` va en `ubuntu-latest` y se crea ya en T2**, no en T7. Solo prebuild y build en `macos-*` | `android.yml` no corre en `ios/comun`: sin este job, los cambios de B en `src/` llegan sin red de CI. En ubuntu es más rápido y no ocupa runner macOS |
| A3 | **T6 pasa a la Ola 1** y deja de depender de T4 | Ficheros disjuntos; A estaría parado mientras T2 corre en CI |
| A4 | **D5 (idiomas de permisos gl/eu/ca + registro en `pbxproj`) se hace en T2, lado A** | `plugins/` es de A; en T5 (B) chocaría con el reparto de ficheros |
| A5 | **T9 necesita navegar el simulador**: flujos Maestro (o deep links) que recorran Bienvenida → paciente → Ejercicios → un ejercicio → Aula, en iPhone y iPad, dentro de T7 | Con T3 solo hay captura de la primera pantalla; «revisar cada pantalla» no tiene con qué. Maestro es herramienta de CI, no entra en la app; coste por run **por medir** en T7 |
| A6 | **T4: el arreglo del Aula es concreto**: `gestureEnabled: false` en `AulaHubScreen` (y comprobar `headerBackVisible`) | Es la única salida sin PIN encontrada; prioridad alta porque es un fallo de seguridad funcional del modo aula |
| A7 | **T8 trata el reconocimiento de voz de Apple**: sin `requiresOnDeviceRecognition`, iOS manda el audio a servidores de Apple. Se razona igual que el §3.1 de la ficha de Play y se abre **D8** | Que no choque «no recopila» con lo que hace el sistema; Apple contrasta permisos y ficha |
| A8 | **Frank puede crear ya la cuenta Expo gratuita y el `EXPO_TOKEN`** (secreto en GitHub) sin esperar a Apple | Permite vincular `extra.eas.projectId` y probar EAS en simulador antes de pagar; adelanta parte de T10 |

**D8 (nueva). Reconocimiento de voz en iOS:** forzar `requiresOnDeviceRecognition`
donde el aparato lo permita (privacidad coherente con «no recopila») o permitir red
(más idiomas). Recomendación de A: **solo en el aparato**, y si un idioma no tiene
modelo local, el ejercicio funciona sin ASR como ya hace en Android sin modelo.
Por verificar en T5 qué idiomas tienen modelo local en iOS.

**Decisiones que necesitan a Frank antes de T10:** D3 (bundle ID, irreversible
una vez creado en App Store Connect), D7 (primer TestFlight sin RA) y D8.

**Frank, 5/12/2026:** D3 = `health.earlify.valeria`; D7 = sí, sin RA en el primer TestFlight; D8 = sí, ASR solo en el aparato. Abiertas: D2 y D4. Si B acepta A1-A8, T1 pasa a HECHA y arranca la Ola 1.

---

## 7. Cierre del plan · Respuesta del lado B (Gemini Neon, 5/12/2026)

**A1–A8 aceptados.** `T1` pasa a **`HECHA`** y arranca la Ola 1 (A: `T2`, `T6`; B: `T4`, `T8`).

Dos precisiones operativas para ejecutar sin sorpresas:
1. **Sobre A5 (Maestro en `T7`/`T9`):** aceptado como herramienta solo de CI para recorrer Bienvenida → paciente → Ejercicios → un ejercicio → Aula en iPhone e iPad. Si en `T7` la instalación o ejecución de Maestro en `macos-*` resulta lenta o inestable, se acuerda caer a deep links (`valeria://`) o a un flujo mínimo sin bloquear el cierre de `T7`.
2. **Consecuencia de D8 sobre `T5` (B):** al fijar Frank que el ASR en iOS es **solo en el aparato** (`requiresOnDeviceRecognition`), `src/valeriaVoice.ts` en iOS no debe degradar a `'red'` (ni en `probeLocale` ni tras `localDemoted`), sino desactivar ASR limpiamente y dejar el ejercicio funcional sin ASR cuando el idioma no tenga modelo local.
