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

Lo rellena el plan de Gemini Neon (§7). Formato de cada fila:

| Id | Tarea | Lado | Estado | Dónde corre | Última nota |
| --- | --- | --- | --- | --- | --- |
| T0 | Rama común y este documento | A | HECHA | — | Creado el 5/12/2026 |
| T1 | Plan de trabajo integral | B (Neon) | LIBRE | — | Pendiente de revisión por A |
| T2 | Prebuild iOS sin firma: `expo prebuild -p ios` + `pod install` | — | LIBRE | GitHub Actions `macos-*` (repo público: minutos gratis) | Saca los fallos de pods y de plugins |
| T3 | Build de simulador sin firma (`xcodebuild -sdk iphonesimulator`, `CODE_SIGNING_ALLOWED=NO`) y arranque en simulador con captura | — | LIBRE | GitHub Actions `macos-*` | Primera prueba de que la app abre en iOS |
| T4 | Auditar las bifurcaciones `Platform.OS` de `src/` y decidir qué hace cada una en iOS | — | LIBRE | Local | Sin Mac; lectura de código |
| T5 | Voz en iOS: qué pasa con gallego y euskera (Celtia, ILENIA) y con el reconocimiento de voz | — | LIBRE | Local + simulador (T3) | `valeriaVoice.ts` tiene rutas solo Android |
| T6 | RA en iOS: modo sin RA digno ya; puente ARKit como tarea aparte | — | LIBRE | Local | `valeriaArBridge.ts` hoy solo tiene host Android |
| T7 | Workflow `ios.yml`: gates + T2 + T3 en cada cambio de `ios/comun` | — | LIBRE | GitHub Actions | Android no se toca |
| T8 | Ficha de privacidad de App Store a partir de `site/` y de lo declarado en Play | — | LIBRE | Local | Mismo contenido que la ficha de Play |
| — | **Bloqueado hasta la cuenta Apple Developer**: firma, build en iPhone real, TestFlight, `eas submit`, ficha en App Store Connect | — | BLOQUEADA | EAS | Lo desbloquea Frank |

Estados: `LIBRE` · `RECLAMADA` · `EN CURSO` · `PAUSADA` · `EN REVISIÓN` · `HECHA`.

## 6. Bitácora (una línea por push, la más reciente abajo)

- 2026-12-05 · [A] T0 · Rama `ios/comun` y documento de coordinación.
- 2026-12-05 · [A] D1 decidida (Expo/EAS) y tareas T2-T8 que no necesitan cuenta Apple.

## 7. Plan de trabajo

Lo escribe Gemini Neon aquí (o en `docs/PLAN-IOS.md`, enlazado desde aquí).
Después lo revisa el lado A y se mejora entre los dos. Requisitos para que el
plan sirva a ambos lados:

- Tareas cerradas y autónomas, cada una con su **«Dónde corre»** (local,
  GitHub Actions `macos-*`, EAS) y su criterio de terminada comprobable.
- Sin puntos de parada con decisiones que Frank ya tomó.
- Builds y procesos pesados, solo en CI, nunca en local.
- Las decisiones abiertas, numeradas y con recomendación (ver §8).

## 8. Decisiones abiertas

- **D1. DECIDIDA (Frank, 5/12/2026): la vía es Expo/EAS.** `ios-native/` no
  forma parte de este trabajo.
- **D2. Dónde se compila**: runner `macos-*` de GitHub Actions o EAS Build.
  Depende de qué credenciales aporte Frank (Apple Developer, `EXPO_TOKEN`).

## 9. Reglas del repositorio que también aplican al lado B

`CLAUDE.md` manda en este repo. Las imprescindibles para iOS: no decir «hecho»
de lo que no se ha visto en un iPhone o iPad real («no visto en iOS» si no);
ningún cambio de versión mayor de Expo/RN ni librería nativa nueva sin el «sí»
de Frank y su coste de build dicho antes; Android no se puede romper (los gates
de `android.yml` siguen en verde en cada cambio que toque `src/`).
