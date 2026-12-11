# Plan para Antigravity · iOS al día y RA completa (11/12/2026)

Lo escribe Claude, que dirige y revisa. Lo ejecuta Antigravity, entero, en la rama
`antigravity/ios-ra-2026-12`. No hay puntos de parada y no se le pregunta nada a Frank (R36).
Si algo bloquea una parte, se apunta en la primera línea del informe y se sigue con lo demás.

## 0. Punto de partida

La rama sale de `main` en `4bad9051`, donde el build de publicación de Android #899 está en verde.
Claude ya le ha integrado `ios/comun`, los 47 commits del port de iOS que no estaban en `main`,
en el commit de merge `4b520059`. Ese merge trae `ios.yml`, `eas.json` con el envío a App Store
Connect, el permiso de fototeca (ITMS-90683) y el parche de ExpoModulesJSI. En
`.claude/errores-frank.md` había dos R56; las filas de iOS se han renumerado a R57–R63.

Lo que no se toca en todo el plan:

- **Ningún banco pedagógico de Aventuras con Lúa.**
- **La locución neuronal.**
- **La clave `ITSAppUsesNonExemptEncryption` de `app.json`**: la decide Claude cuando cierre el
  cuestionario de cifrado.
- **`ios-native/`**: es un esqueleto SwiftUI antiguo que no forma parte de la app RN. La app de
  iOS sale de `app.json` y `plugins/` con `expo prebuild`. La carpeta `ios/` no se versiona ni se
  edita a mano.

## 1. Reglas (cada una nace de un error ya cometido, ver `.claude/errores-frank.md`)

1. **Cada paquete dice «Dónde corre».**
   - El build de Android corre solo en GitHub Actions: `android.yml` lanzado a mano con
     `workflow_dispatch` sobre esta rama.
   - Los audios de voz no se regeneran nunca en local (R34, R38). Si cambia un texto que la app
     locuta, se corre `node scripts/export-voice-corpus.js` en el mismo commit, y la síntesis la
     hace `voice-assets.yml` en GitHub.
   - En el Mac solo corre la compilación de iOS y el simulador o el aparato con ARKit.
   - `ios.yml` (simulador en `macos-15`) y EAS (TestFlight) también compilan iOS en la nube.
     TestFlight es cosa de Claude.
2. **Prohibido desviarse del plan o cambiar un parámetro sin escribirlo en el informe** (R31 a R33).
3. **Nada de número de historia clínica**: la app no lo guarda, no lo muestra y no lo exporta en
   ningún sitio. La comprobación R56 de `scripts/check-frank-errors.js` sigue en verde.
4. **Ninguna llamada de red nueva.**
5. **Ninguna librería nativa nueva** sin escribir antes en el informe cuánto alarga el build de
   Android y el de iOS (F1). ARKit, SceneKit y RealityKit son del sistema; aun así, el tiempo se
   mide (paquete C).
6. **Antes de cada push a la rama**, todo en verde:
   - typecheck;
   - los 48 gates de `android.yml`, sacados del propio workflow;
   - `node --test scripts/test-core-logic.js`.

   Ningún push a `main` y ningún merge.
7. **La RA se construye con lo que ya existe** (R26, R27): las piezas reales de `lua-construye` y
   el muñeco Lúa V5 r3 de `lua-firmware`, procesados por `scripts/build-ar-set-models.py`.
   - Las mallas son las `.vmesh` de `android-native/valeria-ar/src/main/assets/sets` y
     `src/steam/arSetModels.generated.ts`. iOS lee esos mismos ficheros.
   - Cámara trasera y piezas en 3D a escala 1:1 sobre la mesa, con el modelo de las apps de RA de
     los sets de LEGO.
   - Prohibido inventar geometría, posiciones o dibujos.
8. **Si algo bloquea una parte**, la primera línea del informe lo dice y lo demás se construye igual,
   con el botón de confirmar del adulto (R-AR de CLAUDE.md).
9. **Commit y push al terminar cada paquete**, con el mensaje `[B] <paquete>: …`, para que Claude
   pueda seguir si se acaban los créditos.

## 2. Paquetes, en este orden

### A. iOS de la app RN al día

Dónde corre: en el Mac, solo compilación y simulador.

1. Prebuild limpio: `npx expo prebuild -p ios --clean`, y después `pod install`.
2. Comprobar que `expo-print` abre el diálogo de impresión en iOS con la hoja A4 de transición.
3. Comprobar que los textos de permiso existen en los cuatro idiomas de la interfaz: es, en, gl y ca.
   - Afecta a cámara, micrófono, reconocimiento de voz, fototeca y Face ID.
   - En el `.lproj` generado hay que mirar `gl.lproj` y `ca.lproj`, además del Info.plist.
   - Si falta alguno, se añade en `plugins/withValeriaPermissionStrings.js`.
4. Revisar en el simulador de iPhone y en el de iPad cada pantalla nueva desde la última subida:
   - apoyos portables (VALERIA-APOYOS1);
   - retorno de aula (VALERIA-AULA1);
   - micro-retos de aula;
   - plantillas AT y Educación;
   - hoja A4.

   Se buscan solapes, textos cortados y zona segura. Lo que se arregla se arregla en `src/`, con la
   regla de `flex` de CLAUDE.md §1c.

### B. RA en Android: cerrar lo pendiente

Dónde corre: código en la rama, verificación en GitHub Actions.

1. Leer `docs/PENDIENTE-REFACTORIZACION-AR.md` y aplicar las decisiones ya escritas en
   `docs/banco-d2/PROTOCOLO-BANCO-D2.md`. Por ejemplo, `K-LOMO-G` (id 9) ya no se imprime con
   Lúa V5.
2. Lo que no esté decidido en esos dos documentos no se inventa y va a la lista del informe:
   - renumerar los IDs si gana AprilTag;
   - `tracked_object` en S3.

### C. RA en iOS

Dónde corre: en el Mac, compilación y prueba en un iPhone o iPad con ARKit.

1. **Al empezar, medir el tiempo de build de iOS** antes y después de añadir el módulo. La cifra va
   en la primera línea del informe.
2. Escribir en Swift, con ARKit, el equivalente de `android-native/valeria-ar/`, como módulo Expo
   montado desde `plugins/withValeriaAR.js` para iOS.
3. El contrato es el mismo que `ArContracts.kt` y `src/valeriaArBridge.ts`: mismos nombres de
   función, mismos eventos y mismos datos.
4. `isArAvailable()` da `true` en iOS solo si `ARWorldTrackingConfiguration.isSupported`.
5. Contenido idéntico al de Android:
   - las escenas de `src/steam/arScenes.ts`;
   - las mismas `.vmesh` de los sets, copiadas al bundle por el plugin, sin regenerarlas ni
     convertirlas a otra geometría;
   - cámara trasera y anclaje en el plano horizontal de la mesa;
   - los pasos del manual;
   - los eventos que confirma el adulto;
   - la cara de Lúa en vivo, igual que `ValeriaArSceneActivity.kt` y `SetMeshRenderer.kt`.
6. Texto del permiso de cámara: el de A.3, que ya dice cámara trasera y que no se graba nada.
7. Quitar el `return null` de iOS en `src/ValeriaArSceneLaunch.tsx` solo cuando el módulo exista.

### D. Detección automática de piezas con la cámara (etapa B)

**Bloqueada.** Depende de la prueba física del banco D2, con los marcadores impresos y medidos en un
aparato, y esa prueba la hace Frank. No se implementa ninguna elección de marcador. El informe lo
dice en su primera línea, y todo lo demás funciona con el botón del adulto.

### E. Documentación

Al día con lo que cambie en la RA y en iOS:

- `docs/manual-casos-de-uso.html`;
- `README.md`;
- la política de `site/`, en español e inglés;
- `docs/play-console-seguridad-datos.md`.

El PDF y el DOCX se regeneran con `docs/build-pdf.js` y `docs/build-docx.py`.

## 3. Entrega

Informe en `docs/ENTREGA-ANTIGRAVITY-2026-12-IOS-RA.md`, con este orden:

1. Lo que no se ha hecho y por qué, con D en la primera línea.
2. El hash del último commit.
3. El número del run de `workflow_dispatch` de Android en verde, con sus artefactos `android-apk`
   y `android-aab`.
4. El resultado de la compilación de iOS, con el tiempo de build antes y después de C.
5. La lista de pantallas tocadas.
6. Cada desviación del plan, con su motivo.

Después, Claude revisa la rama con `scripts/revisar-rama.sh antigravity/ios-ra-2026-12` y el
diff, corrige y sube a esta misma rama. Luego lanza el build de Android y la subida a TestFlight
desde el commit revisado. El merge a `main` se hace solo con el sí de Frank.
