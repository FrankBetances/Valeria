# Revisión visual en simulador iOS (T9)

> **Estado:** **No visto en iOS** (solo simuladores iPhone e iPad en GitHub Actions `macos-15`, Xcode 26.2, build `Release` sin firma `CODE_SIGNING_ALLOWED=NO`). La validación en aparato real queda para **T11**.

## 1. Runs de referencia y tiempos medidos

| Run | Commit | Duración total | Desglose | Resultado |
| --- | --- | --- | --- | --- |
| `47532573478` | `bd7318ad` | ~56 min | Gates + Build Release + Smoke iPhone/iPad (Maestro falló por timeout XCTest en iOS 26.2) | Capturas iniciales de `Welcome` en iPhone e iPad; detectados 2 defectos de layout/SafeArea |
| `47538639002` | `81991649` | ~57 min | Gates `4m31s` + `macos-15` `52m28s` | Corregidos los 2 defectos en `Welcome`; detectado diálogo del sistema `Open in "Valeria+"?` con `xcrun simctl openurl` |
| **`47544495939`** | **`27641820`** | **~37 min** | **Gates `6m47s` + `macos-15` `30m01s`** | **Verde completo:** 10 capturas reales distintas (5 iPhone + 5 iPad) sin crashes ni diálogos |

Simuladores usados en el run `47544495939`:
- **iPhone:** iPhone 16 Pro (iOS 26.2)
- **iPad:** iPad Air 13-inch M3 (iOS 26.2, `supportsTablet: true`)

Mecanismo de navegación en `scripts/ios-sim-tour.sh`:
- Deep links estándar `valeria://` (`LINKING` en `src/AppNavigator.tsx`) + `AXe` (`brew install cameroncooke/axe/axe`) para aceptar el diálogo nativo `Open in "Valeria+"?` de iOS 26+, con apagado secuencial del primer simulador antes de arrancar el segundo.

---

## 2. Defectos encontrados y corregidos en `src/`

| # | Pantalla | Dispositivo | Defecto detectado | Corrección aplicada | Verificado en run |
| --- | --- | --- | --- | --- | --- |
| 1 | `Welcome` (`01-welcome`) | iPhone 16 Pro e iPad Air 13" | Franja inferior de color página (`#f6fafa` / crema) bajo el fondo turquesa de Bienvenida en el Safe Area inferior | `SafeFrame` en `src/AppNavigator.tsx` aplica `V.color.primary` en `paddingBottom` cuando `activeRoute === 'Welcome'` y `V.color.pageBg` en el resto (`81991649`) | `47538639002` y `47544495939` (resuelto) |
| 2 | `Welcome` (`01-welcome`) | iPad Air 13" | Los 3 botones principales (`Comenzar`, `Modo aula`, `Cartera`) se estiraban al 100 % del ancho del iPad (~1032 pt) | `s.actions` en `src/ValeriaWelcomeScreen.tsx` ahora fija `width: '100%', maxWidth: 460, alignSelf: 'center'` (`81991649`) | `47538639002` y `47544495939` (resuelto) |

---

## 3. Revisión pantalla a pantalla (run `47544495939`)

| Pantalla | Artefactos revisados | Safe Area / Notch / Dynamic Island | Fuentes (`Fredoka` / `Nunito`) y contraste | Layout iPad (`supportsTablet: true`) | Dictamen |
| --- | --- | --- | --- | --- | --- |
| **1. Bienvenida (`Welcome`)** | `iphone-01-welcome.png`, `ipad-01-welcome.png` | Fondo turquesa continuo de borde a borde; Dynamic Island y home indicator sin solapamiento | `Fredoka` en marca/titular, `Nunito` en cuerpo/botones; contraste alto en CTA amarillo, botones blancos y pie RGPD/HIPAA | Botones centrados a `maxWidth: 460`, proporciones equilibradas | **OK** |
| **2. Modo Aula (`AulaPin`)** | `iphone-02-modo-aula.png`, `ipad-02-modo-aula.png` | Cabecera turquesa integrada bajo la barra de estado; botón `<` y Lúa bien separados del Dynamic Island | Fuentes cargadas; inputs, CTA `Registrarme y entrar` y nota legal del PIN nítidos | Formulario centrado con ancho máximo cómodo (~440 pt) | **OK** |
| **3. Ficha de Registro (`FichaRegistro`)** | `iphone-03-ficha.png`, `ipad-03-ficha.png` | Cabecera turquesa y botón `‹ Atrás` limpios bajo la barra de estado; sin solapamiento inferior | Fuentes cargadas; etiquetas, placeholders y selectores con contraste correcto | Tarjetas legibles sin recortes ni solapamientos *(nota estética menor: ocupan 100 % del ancho en iPad; mejora opcional futura con `maxWidth`, no bloqueante)* | **OK** |
| **4. Hub / Pestañas (`ExerciseSelection` / `MainTabNavigator`)** | `iphone-04-ejercicios.png`, `ipad-04-ejercicios.png` | Barra de pestañas inferior (`Academy`, `Ejercicios`, `Ajustes`) perfectamente sobre el home indicator en iPhone e iPad *(nota visual: en subpantallas de Academy con cabecera terracota/ámbar, `SafeFrame` mantiene la franja superior de status bar en turquesa, comportamiento idéntico al de Android)* | Fuentes cargadas; tarjetas de cápsulas con contraste alto e iconos claros | Barra de pestañas bien distribuida en 3 columnas; tarjetas sin recortes | **OK** |
| **5. Ejercicio (`LingTest` — Test de Ling)** | `iphone-05-ejercicio.png`, `ipad-05-ejercicio.png` | Cabecera turquesa continua con el Safe Area superior; botón `<`, icono de oído y avatar de Lúa alineados | Fuentes cargadas; opciones `Sí, usa audífonos / implante`, `No` y aviso «no usa el micrófono» con contraste limpio | Tarjetas limpias y sin recortes *(ancho completo en iPad, igual que `FichaRegistro`, no bloqueante)* | **OK** |

---

## 4. Logs de arranque (15 s)

- `iphone-launch.log` y `ipad-launch.log` del run `47544495939`: proceso `health.earlify.valeria` activo durante >15 s en ambos simuladores, 0 `Unhandled JS Exception`, 0 crashes nativos.

## 5. Qué falta verificar en aparato real (T11)

El simulador no sustituye al hardware real (**no visto en iOS**). En **T11** (iPhone e iPad reales con TestFlight / `ios-preview`) se comprobará expresamente:
- Audio de voz Celtia/ILENIA con el interruptor físico de silencio activado (`playsInSilentMode`).
- Reconocimiento de voz estrictamente on-device (`requiresOnDeviceRecognition`, D8) y degradación limpia sin modelo local.
- Gesto nativo de retroceso bloqueado en `AulaHubScreen` (A6).
- Permisos de cámara/micrófono/voz localizados en `es/en/gl/eu/ca`.
