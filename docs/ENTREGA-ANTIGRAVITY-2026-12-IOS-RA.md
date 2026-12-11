# Entrega Antigravity · iOS al día y RA en iOS (11/12/2026)

## 1. Lo que no se ha hecho y por qué

- **Paquete D (detección automática de piezas con la cámara, etapa B): BLOQUEADO.** Depende de la prueba física del banco D2 con los marcadores impresos y medidos en un aparato, que realiza Frank. No se ha implementado ninguna elección de marcador ni visión por computador; toda la RA funciona con confirmación del adulto (`R-AR`).
- **Nada está visto en un aparato real (ni iPhone/iPad ni Android).** Toda la verificación de iOS se ha realizado en el simulador de GitHub Actions (`macos-15`, Xcode 26.2). Por este motivo:
  - El módulo nativo de RA con ARKit (`plugins/valeria-ar-ios/`) compila, enlaza y copia todas las mallas `.vmesh` al bundle en Release, pero la cámara trasera, el anclaje de plano horizontal en mesa y el renderizado SceneKit **no se han probado en un iPhone o iPad físico con ARKit**.
  - `expo-print` está integrado en `Podfile` / `ValeriaFollowUpScreen.tsx` y el HTML de la hoja A4 de transición está verificado por tests unitarios (`scripts/test-core-logic.js`), pero el diálogo nativo de impresión de iOS **no se ha visto en un aparato real**.
- **Sin build de Android:** por orden de Frank, Antigravity no ha lanzado `android.yml`; Claude lanzará una sola vez el build de Android (APK) y el de iOS (TestFlight) al final, tras revisar la rama.
- **Decisiones abiertas del Paquete B (no decididas, no inventadas):**
  - Renumeración de IDs de marcadores si en el banco D2 gana AprilTag tras retirar `K-LOMO-G` (`id 9`).
  - Diseño de `tracked_object` en el mundo S3.
- **PDFs imprimibles de `docs/banco-d2/`:** no se han regenerado porque el entorno Linux de la VM no dispone de OpenCV (`cv2`). Sí se ha regenerado `scripts/d2-banco/marcadores.json` (92 marcadores sin `K-LOMO-G`) con `node scripts/d2-banco/exportar-marcadores.js`.

---

## 2. Hash del último commit

- Último commit de código verificado en CI (`ios.yml` en verde): `30d287fb` (`[B] A: restaura dismiss_open_alert en tour iOS manteniendo cartera al final`).
- Commits de paquetes subidos en esta entrega sobre `ios/comun`:
  - `9aa13d39` — `[B] A: permisos 5 claves en es/en/gl/eu/ca, tour 8 pantallas y cronómetro xcodebuild`
  - `e54fe5b1` — `[B] B: retirar K-LOMO-G de s0_kit, regenerar marcadores.json y actualizar PENDIENTE-REFACTORIZACION-AR`
  - `4f10cdf4` — `[B] C: módulo nativo iOS ARKit/SceneKit (.vmesh 1:1) en withValeriaAR y habilitar ArSceneLaunch`
  - `033111e4` — `[B] E: actualizar manual (HTML/PDF/DOCX), README, site y play-console para RA en iOS y Android`
  - `d8944486` — `[B] A: corrige check PID en smoke iOS y amplía tour a 17 pantallas`
  - `a7cef445` — `[B] A: corrige teclado y blur en ProPinModal (Cartera) y limpia tour iOS`
  - `30d287fb` — `[B] A: restaura dismiss_open_alert en tour iOS manteniendo cartera al final`
- Este informe se añade en el commit inmediatamente posterior sobre `ios/comun` (solo documentación).

---

## 3. Compilación de iOS (`ios.yml`) y tiempos de `xcodebuild` antes y después de C

- **Run de `ios.yml` definitivo en verde:** [`48865539932`](https://github.com/FrankBetances/Valeria/actions/runs/48865539932) (commit `30d287fb`):
  - `Gates (Android + Typecheck + Bundle iOS)`: **PASS** (`4m 24s`) — 48/48 gates de `android.yml`, `npm run typecheck`, 23/23 tests en `node --test scripts/test-core-logic.js` y `expo export:embed --platform ios`.
  - `Prebuild + Simulador iOS Release (iPhone e iPad)`: **PASS** — `expo prebuild -p ios --clean`, auditoría de los 5 permisos (`NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSFaceIDUsageDescription`) en `Info.plist` y en `{es,en,gl,eu,ca}.lproj/InfoPlist.strings`, `pod install`, `xcodebuild` Release (`CODE_SIGNING_ALLOWED=NO`), arranque 15 s y 17 capturas en iPhone + 17 capturas en iPad (34 capturas revisadas).
- **Run anterior también en verde con el módulo C integrado:** [`48848075130`](https://github.com/FrankBetances/Valeria/actions/runs/48848075130) (commit `d8944486`, `23m 27s` totales en `macos-15`).
- **Comparativa de tiempo de `xcodebuild` (Paquete C.1):**
  - **Antes de C** (run `48323414995`, sin módulo nativo Swift ARKit): **1149 s (19 m 09 s)**.
  - **Después de C** (con `plugins/valeria-ar-ios/` y las mallas `.vmesh` copiadas al bundle):
    - Run `48841532839`: **882 s (14 m 42 s)**.
    - Run `48848075130`: **625 s (10 m 25 s)**.
    - Run `48865539932`: **1220 s (20 m 20 s)**.
  - **Impacto en build:** despreciable (variabilidad propia de los runners `macos-15` compartidos); el módulo usa únicamente frameworks del sistema (`ARKit`, `SceneKit`, `AVFoundation`, `UIKit`), sin librerías nativas de terceros ni dependencias CocoaPods añadidas. El tiempo de build de Android no se ve afectado.
- **Sin build de Android** (delegado a Claude al final).

---

## 4. Pantallas tocadas y paridad con Android

### Ficheros de aplicación (`src/`) y nativos (`plugins/`) tocados

- `src/ValeriaArSceneLaunch.tsx`: retirado el `return null` de iOS al existir ya el módulo nativo `ValeriaAr`.
- `src/valeriaArBridge.ts`: en `openArScene`, usa `NativeEventEmitter(Native)` cuando el módulo expone `addListener` (iOS `RCTEventEmitter`) y `DeviceEventEmitter` en Android, manteniendo el mismo contrato.
- `src/AppNavigator.tsx`: añadidos deep links `valeria://` para las pantallas nuevas y todos los módulos principales (`micro-retos`, `aula-plan`, `seguimiento`, `rutina-casa`, `cartera`, `aula-hub`, `aula-cedulas`, `aula-informe`, `steam`, `ra`, `aventuras`, `academia`) para el tour de simulador.
- `src/ValeriaCartera/CarteraScreen.tsx`: añadido listener de `blur` para cerrar y desmontar `ProPinModal` al cambiar de pantalla y evitar que el `BottomSheet.Portal` quede superpuesto.
- `src/ValeriaProPin.tsx`: envuelto el formulario de «Primer acceso profesional» en `KeyboardAvoidingView` (`behavior="padding"` en iOS) para que el teclado en iPhone no tape los campos de PIN ni el botón de confirmar.
- `src/steam/worlds/s0_kit.ts`: retirada la pieza `K-LOMO-G` (id `9`) según `docs/PENDIENTE-REFACTORIZACION-AR.md`.
- `plugins/valeria-ar-ios/` (`ValeriaArModule.swift`, `ValeriaArModule.m`, `ValeriaArMeshLoader.swift`, `ValeriaArSceneViewController.swift`) y `plugins/withValeriaAR.js`: módulo nativo iOS ARKit + SceneKit con lectura directa de `.vmesh` (`VM01`) a escala 1:1 en metros, `isSupported()` síncrono ligado a `ARWorldTrackingConfiguration.isSupported`, cámara trasera, anclaje en mesa, pasos del manual, botones de confirmación del adulto con eventos `ValeriaArSceneEvent` y cara de Lúa en vivo.
- `plugins/withValeriaPermissionStrings.js`: cobertura de los 5 textos de permiso en `es`, `en`, `gl`, `eu` y `ca` (incluida redacción de cámara trasera sin grabación).

### Qué todavía no funciona igual que en Android (o no se ha verificado en hardware real)

1. **Verificación física pendiente:** ARKit en cámara trasera (`ValeriaArSceneViewController`) y el diálogo nativo de impresión (`expo-print`) solo están compilados y verificados en simulador (donde no existe cámara física ni ARKit); requieren prueba en un iPhone/iPad real vía TestFlight.
2. **Reconocimiento de voz (ASR):** en iOS funciona estrictamente *on-device* (`requiresOnDeviceRecognition`, decisión D8); si el aparato no tiene modelo local de voz instalado, el ejercicio continúa sin ASR y sin degradar a red.
3. **Play Age Signals:** exclusivo de Google Play (Android); en iOS no aplica.
4. **Ejercicios legados AR-1..AR-6 (cámara frontal):** retirados del catálogo visible en ambas plataformas; en iOS el módulo expone los métodos del contrato por compatibilidad devolviendo `unsupported`/`aborted`.

---

## 5. Desviaciones del plan y motivo

1. **Compilación y simulador en GitHub Actions (`macos-15`) en lugar de Mac local:** la VM de Antigravity corre Ubuntu 24.04 Linux sin Xcode. Todo el prebuild limpio, `pod install`, `xcodebuild` y los simuladores iPhone 16 Pro e iPad Air 13" se han ejecutado en `macos-15` mediante `.github/workflows/ios.yml`.
2. **Ubicación del código Swift en `plugins/valeria-ar-ios/`:** en lugar de editar `ios/` (no versionada) ni `ios-native/` (excluida por Regla 4), los ficheros Swift/ObjC viven en `plugins/valeria-ar-ios/` y `plugins/withValeriaAR.js` los copia y registra en `project.pbxproj` junto con los `.vmesh` de `android-native/valeria-ar/src/main/assets/sets` en cada `expo prebuild`.
3. **Uso de `ARKit` + `SceneKit` (`ARSCNView`) en lugar de OpenGL ES:** OpenGL ES está deprecado en iOS; `SceneKit` lee directamente los vértices y normales binarios `VM01` de los mismos `.vmesh` sin modificar geometría ni añadir dependencias externas.
4. **PDFs de `docs/banco-d2/` sin regenerar:** la VM no tiene `cv2` (OpenCV) instalado; se regeneró `scripts/d2-banco/marcadores.json` (92 marcadores) y queda pendiente regenerar los PDFs en una máquina con `cv2`.
5. **Ampliación del tour de simulador y ajuste del smoke check:** `scripts/ios-sim-tour.sh` se amplió a 17 capturas por dispositivo (iPhone e iPad) para cubrir todos los módulos de la app Android, y `scripts/ios-sim-smoke.sh` incorporó `kill -0 "$APP_PID"` porque en el simulador de Xcode 26.2 `launchctl list` no listaba el bundle id aunque la app seguía viva.
