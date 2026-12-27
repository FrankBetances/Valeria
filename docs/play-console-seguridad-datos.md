# Formulario de *Seguridad de los datos* · Google Play Console

**Ruta en Play Console:** *Política de la app → Contenido de la app → Seguridad de los datos*.
Fecha de esta revisión: **19 de noviembre de 2026** · app `eu.futureforkids.valeria` **3.0.0**.

Este documento es la **fuente de verdad** de lo que se marca en ese formulario, con la
prueba de código al lado de cada respuesta. Google contrasta el formulario contra
`site/privacidad.html`, así que las dos declaraciones se editan siempre juntas
(regla fija de `CLAUDE.md`). El gate `scripts/check-data-safety-declaration.js`
rompe el build cuando el código se aleja de lo que aquí se declara.

---

## 0. Respuestas, para copiar

| Pregunta del formulario | Respuesta |
| --- | --- |
| ¿Tu app recopila o comparte alguno de los tipos de datos de usuario obligatorios? | **No** |
| Tipos declarados | **Ninguno** |
| ¿Ofreces una forma de solicitar la eliminación de los datos? | **Sí** → `https://frankbetances.github.io/Valeria/eliminacion-de-datos.html` |
| ¿Se han sometido las prácticas a una validación de seguridad independiente (MASA)? | **No** |
| URL de la política de privacidad | `https://frankbetances.github.io/Valeria/privacidad.html` |

Con «No» en la primera pregunta el formulario termina ahí: las preguntas de cifrado
en tránsito, finalidades y tipos de datos ni siquiera aparecen.

**Valeria+ no recopila datos.** No es una interpretación favorable: es que no hay
por dónde. La app no tiene servidor, ni cuentas, ni SDK de terceros, y **no realiza
ni una sola llamada de red**. Nada de lo que introduce el adulto ni de lo que
registra la sesión llega a nadie. Todos los tipos del formulario —nombre, correo,
teléfono, datos de salud, actividad en la app, identificadores, fotos y vídeos,
audio, registros de fallos— se quedan en **no recopilado**, y el apartado 3 lo
justifica uno a uno.

---

## 1. Qué hace el código hoy (hechos, con el comando que los comprueba)

| Hecho | Comprobado con |
| --- | --- |
| La app **no hace ni una llamada de red propia**: cero `fetch`, cero `XMLHttpRequest`, cero WebView | `grep -rn "fetch(\|XMLHttpRequest\|WebView" src App.tsx --include=*.ts --include=*.tsx` → solo tres `Linking.openURL` (mailto de contacto y ficha de Play de la voz de Google) |
| **No hay ni un SDK de terceros con recorrido de datos.** Firebase se retiró entero el 7/9/2026; no hay analítica, ni *crash reporting*, ni publicidad, ni AAID. La vigésima, `perfect-freehand` (21/9/2026), es geometría de trazo: entra una lista de puntos, sale un contorno. Sin red, sin almacenamiento y sin dependencias propias — la respuesta del formulario no cambia | `node -e "console.log(Object.keys(require('./package.json').dependencies))"` → 20 dependencias, ninguna de red ni de medición |
| Permisos declarados: `CAMERA` (RA), micrófono + reconocimiento de voz (plugin `expo-speech-recognition`), notificaciones (`expo-notifications`) | `app.json` → `expo.android.permissions` y `expo.plugins` |
| Las notificaciones son **locales**: `scheduleNotificationAsync` con disparador diario. No se pide token de push, no hay FCM saliente | `grep -rn "getExpoPushToken\|getDevicePushToken" src` → vacío |
| La cámara de RA **no guarda ni envía fotogramas**: el módulo nativo mide y renderiza; a JS solo llegan números | `src/ValeriaArLauncherScreen.tsx` (cabecera) + gates `check-ar-bridge-contract.js`, `verify-ar-clinical-math.js` |
| La captura de audio a disco **no puede existir en release** | `src/valeriaVoice.ts:934` → `const ASR_CAPTURE = __DEV__ && process.env.EXPO_PUBLIC_ASR_CAPTURE === '1';` + gate `check-asr-capture-guard.js` |
| La telemetría del piloto se cifra en reposo y **solo sale por el menú de compartir de Android**, a iniciativa del adulto | `src/valeriaTelemetry.ts` → `encryptJSON` en cada escritura; salida por `Share` |
| **La sincronización en la nube no es alcanzable en esta versión** | apartado 2 |

## 2. La app no tiene backend

Hasta el 7 de septiembre de 2026 el repositorio traía Firebase cableado —`firebase` 12.x,
`AuthProvider` montado en `AppNavigator`, `src/firebase/firestoreService.ts` con siete
funciones— y la política describía en §3.2 una sincronización profesional en la nube.
La auditoría del 6/9 encontró que **nada de eso era alcanzable**: `ValeriaAuthScreen` no
lo importaba nadie, así que no entraba siquiera en el bundle, y ninguna de las siete
funciones de Firestore tenía una sola llamada.

**Frank decidió el 7/9 retirarlo.** Ya no queda:

| Qué se fue | Dónde estaba |
| --- | --- |
| `firebase` 12.x | `package.json` → `dependencies` (y 837 líneas del `package-lock.json`) |
| `AuthProvider`, `AuthContext`, `firestoreService`, `firebaseApp`, `firebaseConfig` | `src/firebase/` (directorio eliminado) |
| La pantalla de acceso profesional | `src/ValeriaAuthScreen.tsx` |
| Las reglas y la config del proyecto | `firestore.rules`, `firebase.json`, `.firebaserc` |
| Las variables `EXPO_PUBLIC_FIREBASE_*` | `.env.example` y `android.yml` (env y paso de aviso) |
| `FirebaseCore`, **`FirebaseAnalytics`** y **`FirebaseCrashlytics`** | el port iOS: `ios-native/Valeria.xcodeproj` y `ValeriaApp.swift` |

Esa última fila es la que más cambiaba la declaración: el host de iOS enlazaba
**analítica y notificación de caídas** de verdad, no un servicio latente. Ya no.

**La app no tiene ningún backend.** No hay servidor propio, ni cuentas, ni sincronización,
ni SDK de terceros con recorrido de datos. La ficha del paciente, el historial de sesiones,
la telemetría del piloto y las medidas de RA viven en AsyncStorage y desaparecen al
desinstalar. Comprobado con `grep -rn "fetch(\|XMLHttpRequest\|WebView" src App.tsx`,
que no devuelve ni una llamada, y con el gate `check-data-safety-declaration.js`, que
falla si aparece alguna.

**Inferencia, no medición:** de ahí se sigue que la app no emite tráfico propio. Lo
concluyente sería una captura de red del APK de release, y no se ha hecho.

---

## 3. Respuestas del formulario, tipo por tipo

### 3.1 Audio → Grabaciones de voz o sonido — **no recopiladas**

Valeria+ **no guarda, no reproduce y no envía ningún archivo de audio**. El turno de
habla se procesa y se descarta; lo único que la app conserva es el veredicto
(acierto o error). La única ruta que llegó a escribir un WAV está tras
`__DEV__ && EXPO_PUBLIC_ASR_CAPTURE === '1'` (`src/valeriaVoice.ts:934`), no puede
existir en un AAB de release, y lo impide el gate `check-asr-capture-guard.js`.

**Sobre el reconocedor del sistema.** La app pide reconocimiento *en el dispositivo*
(`requiresOnDeviceRecognition`, `src/valeriaVoice.ts:1165`). Cuando el teléfono no
sabe hacerlo sin conexión o falta el paquete de esa variedad —lo normal en galego y
en euskera—, quien atiende es el reconocedor de voz **del sistema operativo**, y ese
servicio puede procesar el audio en sus propios servidores, bajo su política, con la
cuenta de Google del dueño del aparato. La app enseña en todo momento cuál de los dos
modos está activo (`asrOfflineStatus()`, tarjeta «Voz de la app»).

**Eso no es recopilación de Valeria+, y por eso no se declara aquí.** La app entrega
el audio a un componente del sistema operativo y recibe texto; no lo transmite ella,
no lo recibe de vuelta, no lo almacena y no tiene acceso a lo que ese servicio haga
después. Es el mismo camino que recorre cualquier dictado del teclado. El formulario
de Play pregunta por lo que recoge **la app**, no por lo que hace el sistema con lo
que el sistema procesa.

**Y aun así se cuenta en la política**, en §3.2 y en el recuadro de grabaciones de
voz: transparencia con la familia y declaración a Play son dos cosas distintas, y
contarlo no obliga a declararlo. Es la razón de que las dos declaraciones no se
contradigan aunque una lo mencione y la otra no.

### 3.2 Información personal (nombre, correo, teléfono, ID de usuario) — **no recopilada**

Nombre del menor, fecha de nacimiento, sexo, tutor y vínculo, correo y teléfono
de contacto, patología, médico y logopeda, así como el campo informativo opcional
`lenguaAula` (lengua de escolarización, guardado en el perfil cifrado local sin
alterar la locución): los introduce el adulto y se quedan cifrados en
AsyncStorage. Ni se transmiten ni existe backend al que subirlos (apartado 2).
No hay identificador de usuario porque no hay usuarios: no hay registro ni acceso.

### 3.3 Información de salud — **no recopilada**

Patología, resultados por fonema, historial de sesiones, medidas de RA y registro
sensorial: todo local. Salen del teléfono **solo** si el adulto pulsa «Exportar» y
elige él mismo el destinatario en el menú de compartir de Android. Una transferencia
que inicia y dirige la persona usuaria a través del selector del sistema no es
recopilación por parte de la app.

### 3.4 Fotos y vídeos — **no recopiladas**

El permiso de cámara está, pero la RA no produce ni un fichero: cada fotograma se
analiza y se libera; solo persisten magnitudes (grados, milisegundos, proporciones).
No hay identificación biométrica: se miden gestos, no identidades. Las tres
restricciones están escritas en la política y sostenidas por los cuatro gates de RA.

### 3.5 Actividad en la app — **no recopilada**

La telemetría de usabilidad del piloto (tiempo por pantalla, toques sin efecto,
abandonos, SUS) se cifra en reposo con `valeriaCrypto` y no viaja a ningún servidor;
se purga tras una exportación correcta.

### 3.6 Registros de fallos y diagnósticos — **no recopilados**

No hay SDK de *crash reporting*. Los informes que Play recoge por su cuenta (Android
vitals) son de Google y no se declaran aquí.

### 3.7 Identificadores del dispositivo — **no recopilados**

Sin AAID, sin `com.google.android.gms.permission.AD_ID`, sin publicidad. La ficha
técnica del teléfono que guarda RA (marca, modelo, versión de Android, fps, mm de
pantalla) no identifica el aparato y no sale de él.

### 3.8 Seguimiento entre consultas y cifrado v2 (27/11/2026) — **no recopilado**

| Dato nuevo | Dónde vive | Por qué no cambia el formulario |
| --- | --- | --- |
| **Notas** profesional ↔ familia (`VALERIA-NOTA2:`, acuses `VALERIA-LEIDO2:`, texto, fecha, autor, centro, firma Ed25519) | `@valeria_notas_seguimiento_<hash del pid>`, cifrado con XChaCha20-Poly1305 (`src/valeriaCrypto.ts`) y clave en `expo-secure-store` | No se envían a ningún sitio. El intercambio usa códigos QR (`expo-camera`), enlaces `valeria://` o compartir manual del usuario |
| **Vínculos de paciente** (`VALERIA-VINCULO1:`, clave pública Ed25519 y `linkKey` aleatoria de 32 bytes) | `linkKey` y claves privadas en `expo-secure-store`; metadatos cifrados localmente | Local; solo se intercambian cara a cara por QR en consulta |
| **Consentimiento** para compartir con otros centros y su historial (incluye Hoja imprimible A4 de Transición y Apoyos, que se abre con `expo-print` en el diálogo de impresión de Android: la app no envía nada; imprimir o guardar como PDF lo decide el adulto) | `@valeria_compartir_consentimiento_<hash del pid>`, cifrado v2 | Es un registro local; si la familia lo autoriza, decide si incluye o no las notas de familia |
| **Apoyos portables del perfil** y código `VALERIA-APOYOS1:` (bitmask de 7 apoyos, andamiaje, estrategia de calma y hasta 2 cédulas estándar) | `@valeria_apoyos_perfil_<hash del pid>`, cifrado v2 (se borra al desinstalar o al borrar los datos de la app; no hay borrado de un perfil suelto, ver §6) | El código `VALERIA-APOYOS1:` es compacto, sin PII (cero nombres, fechas ni datos clínicos) y usa checksum SHA-256 de 8 bytes (sin cifrado ni vínculo); solo se genera a petición del adulto |
| **Retorno de aula** importado y código `VALERIA-AULA1:` (corte, periodo `4w`/`8w`, recuentos agregados, ayuda predominante, tendencia, bitmask y entorno) | `@valeria_aula_retorno_<hash del pid>`, cifrado v2 (se borra al desinstalar o al borrar los datos de la app; no hay borrado de un perfil suelto, ver §6) | Cero PII; comprobación de integridad por checksum SHA-256 de 8 bytes (no cifrado ni vinculado). Solo se guarda localmente tras confirmación explícita del adulto |
| **Objetivos compartidos** y código `VALERIA-OBJETIVO1:` (objetivo del catálogo, escalón, ejercicios elegidos, recuento de cómo fue, banda de edad orientativa y, si el adulto quiere, una frase propia) | `@valeria_objetivos_casa_v1_<hash del pid>`, `@valeria_aula_objetivos_v1` y `@valeria_cartera_objetivos_v1`, cifrados v2. Se borran con «Eliminar alumno», con «Quitar de la cartera» o, en casa, al borrar los datos de la app | El código lleva solo posiciones del catálogo y recuentos, sin nombre, alias, edad ni la frase propia; checksum SHA-256 de 8 bytes (sin cifrado ni firma). La hoja A4 se abre con `expo-print` y el QR se dibuja en el aparato con `qrcode`, una librería sin red |
| **Profesionales**: nombre, especialidad, centro, clave pública Ed25519 y hash PBKDF2-SHA256 con sal de su PIN | `@valeria_profesionales` cifrado v2 + clave privada en `expo-secure-store` | Local; no hay cuentas, ni PIN maestro, ni servidor |
| **Copia cifrada `.valeria`**: paquete de perfil (incluido `lenguaAula`) + apoyos + retornos de aula + historial + seguimiento sellado con frase | Compartido a mano por la familia con la hoja del sistema | `allowBackup: false` desactiva copias en la nube de Android; el traslado entre teléfonos solo ocurre a petición de la familia |

La política (`site/privacidad.html` y `privacy.html`) y `site/eliminacion-de-datos.html` describen estos datos en §3, §5 y §8, junto con el uso de `expo-camera` para escanear QR locales y las dependencias locales de criptografía (`@noble/ciphers`, `@noble/curves`, `@noble/hashes`, `expo-secure-store`, `expo-crypto`, `expo-camera`).

### 3.9 Play Age Signals (`com.google.android.play:age-signals:0.0.6`, solo Android) — **no recopilado ni almacenado**

Al abrir la app en Android, el módulo nativo `android-native/valeria-age-signals` consulta la señal de rango de edad y estado de supervisión a Google Play Store mediante `com.google.android.play:age-signals:0.0.6`. El resultado se evalúa **únicamente en memoria** para mostrar la puerta de acompañamiento adulto cuando aplica, y **nunca se guarda en AsyncStorage, telemetría ni logs** ni se comparte con terceros. La decisión sobre países aplicables (p. ej. Brasil) se deja sin tocar código (D4, en Play Console).

### 3.10 Grabaciones del cuidador («Voz de casa», solo local) — **no recopilado**

Con consentimiento explícito y revocable del adulto, `src/valeriaCaregiverVoice.ts` graba muestras del modelo hablado mediante `expo-audio` y las guarda **cifradas únicamente en el dispositivo** (XChaCha20-Poly1305). Para reproducirlas escribe un temporal efímero en caché que se borra al finalizar; retirar el permiso borra todas las grabaciones. Al no salir nunca del aparato, no se recopila ni comparte audio.

---

## 4. Prácticas de seguridad

- **Cifrado en tránsito:** la pregunta **no llega a aparecer**, porque solo se hace
  cuando se declara algún dato recopilado. Si alguna vez hubiera que responderla, la
  respuesta de fondo es que la app no origina tráfico alguno.
- **Eliminación de datos: Sí**, con URL. La página de eliminación explica el borrado
  local (desinstalar o borrar datos desde Ajustes de Android), que las copias en la
  nube de Android están desactivadas (`allowBackup: false`) y que cambiar de teléfono
  exige usar la exportación cifrada `.valeria`.
- **Familias.** La app no lleva publicidad, ni compras integradas, ni contenido de
  otros usuarios, ni funciones sociales.
- **Acceso a la app** (la sección donde se dan credenciales al revisor): responder
  que **no hacen falta**: la app no tiene inicio de sesión ni PIN maestro predefinido.
  La primera vez que el revisor abre «Modo Profesional», la app le pide crear un
  profesional y elegir su propio PIN personal de 4 dígitos (con PBKDF2-SHA256 y bloqueo
  progresivo tras intentos fallidos). Ningún PIN fijo aparece en el repositorio.
- **Modo Aula, Cédulas, Micro-retos, Cartera y Práctica en casa (sin backend ni PII extra).** El Modo Aula
  almacena de forma cifrada únicamente `alias`, avatar, lengua y los 7 apoyos pedagógicos
  (incluidos `modo_calma` y `acceso_motor`) en claves locales aisladas del historial
  familiar (`check-aula.js`), junto con sus cédulas de anticipación (`@valeria_aula_cedulas`,
  cifrado v2) y el registro diario de los 12 micro-retos de aula (`@valeria_aula_micro_retos_v1`,
  cifrado v2). La Cartera del Profesional almacena cifrados únicamente `alias` y `edad`
  (sin nombre legal, teléfono ni correo del menor), plantillas de pauta
  (`@valeria_cartera_plantillas_v1`) y notas privadas locales (`@valeria_cartera_notas_v1`,
  que se eliminan con «Quitar de la cartera»), e intercambia pases e informes sin conexión
  mediante códigos QR firmados con Ed25519 y cifrados con XChaCha20-Poly1305 (`check-cartera.js`).
  Por su parte, `VALERIA-APOYOS1`, `VALERIA-AULA1` y `VALERIA-OBJETIVO1` son códigos compactos sin PII con
  checksum de integridad SHA-256 de 8 bytes. El registro de micro-retos cotidianos en
  casa (`@valeria_micro_retos_v1`), los apoyos compartidos (`@valeria_apoyos_perfil_*`)
  y los retornos de aula (`@valeria_aula_retorno_*`) se guardan igualmente cifrados v2
  sin datos personales en reposo, y las preferencias de accesibilidad sensorial/motriz
  (`@valeria_calm_mode`, `@valeria_motor_access`) permanecen locales en el aparato.

---

## 5. Qué obliga a volver a este documento

`scripts/check-data-safety-declaration.js` (gate de `android.yml`) rompe el build
cuando cambia algo que obligaría a repasar el formulario:

1. **Un campo nuevo en la ficha del paciente** que no esté en la lista de este
   documento (§3.2).
2. **Un permiso nuevo** en `app.json` que no esté declarado en §1.
3. **Una dependencia nueva** en `package.json` fuera de la lista conocida —es el
   caso «SDK de terceros» que la regla de `CLAUDE.md` nombra explícitamente.
4. **Una llamada de red propia** (`fetch`, `XMLHttpRequest`, `WebView`) en
   cualquier parte de `src/`. Hoy no hay ninguna.
5. **La vuelta de un backend**: en cuanto reaparezca `src/firebase/`, un import de
   `firebase` o una dependencia de nube, el gate falla.
6. **Coherencia de versión** entre `app.json`, las dos políticas y este documento.

## 6. Pendiente y riesgos conocidos

- **La ficha del paciente, la lista multi-paciente, el historial y los profesionales
  ya se cifran en reposo con `v2:` (XChaCha20-Poly1305 + clave de 32 B en `expo-secure-store`)**
  y migran automáticamente cualquier registro antiguo en claro o `v1:` en la primera lectura.
  Cada ficha lleva un identificador aleatorio local `pid` de 128 bits.
- **La inferencia del apartado 2 no está medida.** Falta una captura de tráfico del
  APK de release para elevar «la app no abre conexiones propias» de inferencia a hecho.
- **No hay borrado de una ficha suelta.** Sin nube ni copia automática de Android, el
  camino para atender una supresión total es borrar los datos de la App enteros (o
  exportar antes con `.valeria` los perfiles que deban conservarse).
- Este documento no se ha contrastado con el texto vigente del formulario en Play
  Console: los nombres de las preguntas salen de la última vez que se rellenó y
  Google los reescribe de vez en cuando. Si alguna etiqueta no coincide, manda la
  pantalla y se corrige aquí.
