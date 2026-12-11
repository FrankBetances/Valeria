# Ficha de privacidad de App Store Connect y cumplimiento de cifrado (T8)

**App:** Valeria+ · **Bundle ID:** `health.earlify.valeria` (D3 decidida) · **Versión:** `3.0.0`  
**Fecha:** 2026-12-05 · **Rama:** `ios/comun` · **Autor:** Lado B  
**Contacto fijo del proyecto:** `frank.alberto.betances.reinoso@gmail.com`  
**Fuente de verdad compartida con Google Play:** [`docs/play-console-seguridad-datos.md`](./play-console-seguridad-datos.md) y `site/` (`privacidad.html`, `privacy.html`, `eliminacion-de-datos.html`). *(No se ha modificado `site/`.)*  
**Estado en iOS:** **no visto en iOS** (declaración preparada desde el código y los gates; pendiente de volcar en App Store Connect en T12).

---

## 1. Respuestas para App Store Connect (*Privacidad de la app*)

| Campo en App Store Connect | Respuesta |
| --- | --- |
| **URL de la política de privacidad (ES)** | `https://frankbetances.github.io/Valeria/privacidad.html` |
| **Privacy Policy URL (EN)** | `https://frankbetances.github.io/Valeria/privacy.html` |
| **URL de eliminación / soporte de datos** | `https://frankbetances.github.io/Valeria/eliminacion-de-datos.html` |
| **Correo de soporte / contacto** | `frank.alberto.betances.reinoso@gmail.com` |
| **¿Recopilas datos desde esta app?** | **No, no recopilamos datos desde esta app** (*Data Not Collected*) |
| **Seguimiento (*Tracking* / ATT)** | **No** (sin IDFA, sin SDK de analítica, sin publicidad, sin `NSUserTrackingUsageDescription`) |

---

## 2. Justificación por categoría de Apple (coherente con Play Console)

Valeria+ **no tiene servidor, ni cuentas, ni SDK de terceros con tráfico de red, ni llamadas `fetch`/`XMLHttpRequest`/`WebView`** (verificado por `scripts/check-data-safety-declaration.js`).

| Categoría de App Privacy | Declaración | Evidencia en el código |
| --- | --- | --- |
| **Audio** (micrófono y voz) | No recopilado | **Decisión D8 (Frank, 5/12/2026):** en iOS el ASR usa **exclusivamente reconocimiento en el aparato** (`requiresOnDeviceRecognition`); si un idioma carece de modelo local en iOS, el ejercicio funciona sin ASR y **nunca envía audio a servidores de Apple**. Las grabaciones opcionales del cuidador («Voz de casa», `src/valeriaCaregiverVoice.ts`) se cifran en local y nunca salen del dispositivo. La captura WAV de evaluación (`ASR_CAPTURE`) es imposible en release (`__DEV__`, gate `check-asr-capture-guard.js`). |
| **Información de salud y forma física** | No recopilado | Resultados por fonema, historial de sesiones, registro sensorial y notas clínicas viven cifrados en local (`AsyncStorage` + clave en iOS Keychain vía `expo-secure-store`). Solo salen si el adulto inicia manualmente `Share.share` o un código QR en consulta. |
| **Información de contacto** (nombre, correo, teléfono) | No recopilado | Los datos de la ficha del paciente y profesionales se almacenan únicamente en el dispositivo; no hay registro ni backend. |
| **Fotos y vídeos (Cámara)** | No recopilado | En el primer TestFlight (D7, sin RA), `expo-camera` se usa únicamente para **escanear códigos QR locales** (`src/ValeriaQrScanModal.tsx`). No se graban, almacenan ni envían fotos ni vídeo. *(Aviso para T2: `NSCameraUsageDescription` en `plugins/withValeriaPermissionStrings.js` debe mencionar el escaneo de códigos QR, no solo RA, para que Apple Review no rechace el permiso al estar RA oculta en iOS.)* |
| **Datos de uso / Diagnósticos** | No recopilado | Sin Firebase (retirado el 7/9/2026), sin Crashlytics ni analítica de terceros. La telemetría del piloto se cifra en reposo y solo sale si el adulto pulsa exportar. |
| **Identificadores** | No recopilado | Sin IDFA, sin `ASIdentifierManager`, sin token de push remoto (`expo-notifications` programa solo notificaciones locales `DAILY`). |
| **Play Age Signals** | N/A en iOS | `src/valeriaAgeSignals.ts:38` devuelve `null` / `unavailable` fuera de Android. |

---

## 3. Dictamen sobre D4 · Cumplimiento de exportación de cifrado (`ITSAppUsesNonExemptEncryption`)

**Hechos comprobados en `src/valeriaCrypto.ts` y `package.json`:**
- La app usa criptografía **de terceros en JS** (no únicamente las APIs del sistema operativo de Apple):
  1. `@noble/ciphers` (`xchacha20poly1305`): cifrado simétrico de datos en reposo en `AsyncStorage`, copias `.valeria` y códigos QR de seguimiento/cartera.
  2. `@noble/curves` (`ed25519`) y `@noble/hashes` (`sha256`, `pbkdf2`, `hkdf`): firmas digitales y hashes de PIN (autenticación e integridad).
  3. `expo-secure-store` (Keychain de iOS) y `expo-crypto` (generación de aleatorios).
- La app **no realiza tráfico de red** (cero TLS propio).

**Análisis (no sustituye asesoría jurídica EAR):**
- Las funciones de autenticación/firma (`Ed25519`, `PBKDF2`, `SHA-256`) y el uso del Keychain del sistema están exentos en el cuestionario de Apple.
- **El punto sensible es `XChaCha20-Poly1305` (`@noble/ciphers`)** para confidencialidad de datos locales y ficheros `.valeria` exportados: al ser una librería criptográfica de terceros (no `CommonCrypto`/HTTPS del SO), marcar `ITSAppUsesNonExemptEncryption: false` sin revisar la exención EAR puede ser inexacto ante Apple Export Compliance.

**Recomendación para Frank (D4):**
1. **No escribir `ITSAppUsesNonExemptEncryption: false` a ciegas en `app.json`.**
2. Al subir el primer build a App Store Connect (T12), responder el cuestionario oficial de Export Compliance en la consola de Apple declarando el uso de cifrado estándar/open-source (`@noble/ciphers`, código abierto público) para almacenamiento local de datos de usuario; Apple indica en pantalla si aplica exención de distribución masiva / código público (EAR 742.15(b)) y, una vez resuelto, fija el valor definitivo de `ITSAppUsesNonExemptEncryption` en `app.json` para que no vuelva a preguntar en subidas posteriores.

---

## 4. Notas para el revisor de App Store (copiar en *App Review Information* en T12)

- **Inicio de sesión:** No requerido. La app no tiene cuentas ni servidor.
- **Modo Profesional y Modo Aula:** No existe PIN maestro ni credenciales predefinidas. Al entrar por primera vez en Modo Profesional o Modo Aula, el revisor crea su propio PIN local de 4 dígitos.
- **Permisos declarados:**
  - *Micrófono y Reconocimiento de voz:* ejercicios de discriminación y producción de habla, procesados localmente en el dispositivo (`requiresOnDeviceRecognition`, sin envío de audio a servidores).
  - *Cámara:* escaneo de códigos QR locales para compartir pautas y seguimiento entre familia y logopeda sin conexión.
  - *Notificaciones:* recordatorios locales diarios configurables por el adulto (sin servidor push).
- **Contacto de revisión:** `frank.alberto.betances.reinoso@gmail.com`.
