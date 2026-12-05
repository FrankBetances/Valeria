# Auditoría `Platform.OS`, `Platform.select` y APIs específicas de plataforma · iOS (T4)

**Fecha:** 2026-12-05 · **Rama:** `ios/comun` · **Autor:** Lado B  
**Estado en iOS:** **no visto en iOS** (auditoría de código + gates Android + `typecheck`; comportamiento real en iPhone/iPad por comprobar en T9/T11).

---

## 1. Escape de seguridad en Modo Aula (A6) — **APLICADO**

| Fichero | Hallazgo | Acción |
| --- | --- | --- |
| `src/AppNavigator.tsx:162,167` | El `Stack.Navigator` ya tiene `headerShown: false` y `AulaHub` ya declaraba `options={{ gestureEnabled: false }}`. | Conservado. |
| `src/ValeriaAula/AulaHubScreen.tsx:69-85` | Solo bloqueaba `BackHandler` (Android); si la pantalla se montaba sin las opciones de `AppNavigator`, el gesto *swipe-back* de iOS podía salir sin PIN. | **Corregido en T4:** añadido `useEffect` con `navigation.setOptions?.({ gestureEnabled: false, headerBackVisible: false })`, simétrico a `AulaSesionScreen.tsx:148`. |
| `src/ValeriaAula/AulaSesionScreen.tsx:148` | Ya tiene `navigation.setOptions({ gestureEnabled: !bloqueado })` y `BackHandler` cuando está bloqueada en rincón autónomo. | Sin cambios; **por comprobar en iPhone real (T11)**. |

---

## 2. Inventario completo de `Platform.OS` en `src/`

| Fichero y línea | Condición actual | Qué ocurre en iOS | Decisión / Acción |
| --- | --- | --- | --- |
| `src/ValeriaFichaRegistroScreen.tsx:82` | `KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}` | Activa `behavior="padding"` en iOS. | **Correcto.** Verificar `keyboardVerticalOffset` en simulador/dispositivo (T9/T11). |
| `src/valeriaAgeSignals.ts:38` | `if (Platform.OS !== 'android') return null;` | Devuelve `{ status: 'unavailable' }`; no bloquea el arranque ni muestra puerta de Play Age Signals. | **Correcto.** Play Age Signals es exclusivo de Google Play (AB 1043). |
| `src/valeriaCrypto.ts:170,182,195` | `if (Platform.OS === 'web')` fallback a AsyncStorage; nativo usa `expo-secure-store`. | Usa iOS Keychain vía `expo-secure-store`. | **Correcto.** Verificar persistencia y borrado en iPhone real (T11). |
| `src/valeriaNotifications.ts:86` | `if (Platform.OS === 'android') setNotificationChannelAsync(...)` | En iOS no crea canal (no existe el concepto); `scheduleNotificationAsync` usa `DAILY` trigger (el campo `channelId` es ignorado en iOS por `expo-notifications`). | **Correcto.** Verificar recepción de recordatorios locales en iPhone real (T11). |
| `src/ValeriaQrScanModal.tsx:52` | `Platform.OS === 'web'` muestra aviso; nativo usa `CameraView` (`expo-camera`). | Usa cámara trasera nativa de iOS; requiere `NSCameraUsageDescription` (cubierto por `app.json` y `withValeriaPermissionStrings.js` en T2). | **Correcto.** Verificar escaneo QR en iPhone real (T11). |
| `src/ValeriaFollowUpScreen.tsx:409,499` | `Platform.OS === 'web'` descarga/lee `.valeria` vía DOM; nativo usa `Share.share` + pegado de texto. | Usa hoja nativa `UIActivityViewController` (`Share.share`) y campo de pegado para importar. | **Correcto.** Verificar exportación/importación con `Share.share` en T11. |
| `src/ValeriaSentenceWordCards.tsx:68` | `if (Platform.OS === 'android' \|\| Platform.OS === 'ios') Vibration.vibrate(15)` | En iOS `Vibration.vibrate(ms)` ignora la duración y vibra ~400 ms fijos (no crashea). | **Aceptable para TestFlight.** Anotado para valorar cambio a `expo-haptics` en iteración futura si resulta fuerte en iPhone (T11). |
| `src/ValeriaWritingCanvas.tsx:124` | `if (Platform.OS === 'android' \|\| Platform.OS === 'ios') Vibration.vibrate(10)` | Igual que arriba: en iOS cada *waypoint* vibra ~400 ms fijos. | **Vigilar en T11** (si al trazar varios waypoints seguidos la vibración larga molesta en iPhone, cambiar a `Haptics.selectionAsync()` en T11). |
| `src/ValeriaWritingExerciseScreen.tsx:134` | `if (Platform.OS === 'android' \|\| Platform.OS === 'ios') Vibration.vibrate([0, 40, 60, 40])` | En iOS el array se interpreta como pausas entre vibraciones de 400 ms (no crashea). | **Vigilar en T11.** |
| `src/valeriaCaregiverVoice.ts:176,206,255` | `Platform.OS !== 'web' && ExpoFs?.File` | Usa `expo-audio` + `expo-file-system` (cargado perezosamente) para grabar/reproducir voz del cuidador cifrada. | **Se verifica en T5** (junto con `expo-audio` y `playsInSilentMode`). |
| `src/valeriaVoice.ts:831,936,1208,1211` | `probeLocale` iOS, `requestOfflineModel` solo Android, `iosTaskHint: 'confirmation'`, `androidIntentOptions`. | **Pendiente de T5 (D8):** hoy `probeLocale` devuelve `'red'` si `!deviceCapable` y `effectiveStatus` degrada a `'red'`, lo que choca con D8 (ASR solo en aparato). | **Se corrige en T5 (lado B).** |
| `src/ValeriaVoiceUI.tsx:707,711` | `detailIosPoor` en iOS; `showInstall` solo Android (oculta enlaces `GOOGLE_TTS_MARKET`/`GOOGLE_TTS_WEB`). | Ya oculta el botón de instalar Google TTS en iOS. | **Se verifica en T5 (lado B)** para alinear copy con D8. |
| `src/components/ui/dialog.tsx:20` | `Platform.OS === 'ios' ? RNFullWindowOverlay : React.Fragment` | Usa `FullWindowOverlay` nativo de `react-native-screens` en iOS. | **Correcto.** Verificar modales/diálogos en simulador (T9). |
| `src/components/ui/{badge,button,dialog,native-only-animated-view,progress,radio-group,switch,tabs,text}.tsx` | `Platform.select({ web: ..., native: ... })` (kit Reusables). | Aplica la rama `native` en iOS. | **Correcto.** Verificar visualmente en simulador (T9). |

---

## 3. Otras APIs sensibles en iOS (`BackHandler`, `Share`, `Linking`, sombras)

- **`BackHandler` fuera de Modo Aula** (`ValeriaMinimalPairsScreen.tsx:408`, `ValeriaSemanticExpansionScreen.tsx:344`, `ValeriaAcademyScreen.tsx:64`): en iOS `BackHandler.addEventListener` es un *no-op* seguro. Todas esas pantallas tienen botón «Volver» en `ScreenHeader` para retroceder de fase sin depender del botón físico. En T9/T11 comprobar que el gesto *swipe-back* en mitad de un ejercicio no deja audio vivo (todas paran voz en `useEffect` de desmontaje).
- **`Share.share`** (11 pantallas: `AulaInforme`, `AulaSeguimiento`, `ValeriaFollowUpScreen`, `ValeriaHomeRoutineScreen`, `ValeriaProExport`, `CarteraPacienteScreen`, `ValeriaVoiceAuditModal`, `ValeriaPatientResultsDashboardScreen`, `ValeriaArLauncherScreen`): pasa `{ title, message }`, compatible con `UIActivityViewController` en iOS. En iPad, React Native posiciona el popover automáticamente; verificar en simulador/iPad real (T11).
- **`Linking.openURL`**: solo dos usos en toda la app:
  1. `ValeriaLuaScreen.tsx:59`: `mailto:frank.alberto.betances.reinoso@gmail.com` (válido en iOS; en simulador sin Mail configurado falla silenciosamente con `catch`).
  2. `ValeriaVoiceUI.tsx:656-657`: enlaces a Google Play TTS, ya protegidos por `showInstall` (`Platform.OS === 'android'`).
- **Sombras (`elevation`)**: varias tarjetas combinan `shadow*` + `elevation`; en `valeriaTheme.ts:73,80`, `MainTabNavigator.tsx:123` y `AventurasLua/Theme/luaTheme.ts:118,125,132` conviene revisar en capturas de simulador (T9) que las tarjetas con solo `elevation` no pierdan separación visual en iOS.
- **`ToastAndroid` / `PermissionsAndroid` / `StatusBar.currentHeight`**: cero usos ejecutables en `src/` (solo un comentario en `valeriaVoice.ts:1141`).
