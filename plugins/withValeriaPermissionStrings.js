// ============================================================================
// Config plugin: textos de permiso del sistema en varios idiomas (EN-2.5).
//
// El problema: las cadenas de permiso de `app.json` (micrófono, reconocimiento
// de voz, cámara) son UNA sola, en castellano, y las pinta el SISTEMA
// OPERATIVO, no la app. Da igual que la interfaz esté en inglés: el primer
// diálogo que ve una familia de Ohio sale en español. Y es el primero de todos,
// antes de que puedan tocar nada.
//
// iOS resuelve esto con `InfoPlist.strings` por idioma: el sistema elige el
// fichero según el idioma del DISPOSITIVO. Este plugin:
//   1. declara `CFBundleLocalizations` (es, en) para que iOS sepa que la app
//      está localizada en las dos —sin esto, ignora los .lproj—;
//   2. escribe `ios/<proyecto>/{es,en}.lproj/InfoPlist.strings` con las tres
//      claves de uso.
//
// Android NO tiene equivalente: el diálogo de permiso runtime lo redacta el
// propio sistema y ya viene traducido; lo que la app aporta es, como mucho, el
// rationale que se muestra dentro de la UI, y ese ya pasa por el catálogo.
// Por eso aquí solo hay iOS. (Consecuencia práctica: en la build Android de
// evaluación este plugin no cambia nada, y no debía cambiarlo.)
//
// Los textos viven aquí y no en el catálogo de `src/i18n` a propósito: esto se
// ejecuta en BUILD-TIME, en Node, antes de que exista la app. Importar el
// catálogo de TypeScript desde un config plugin acoplaría la tubería nativa al
// bundler. Si cambian, hay que cambiarlos en los dos sitios — está anotado en
// el plan (EN-2.5).
// ============================================================================
const path = require('path');
const { withInfoPlist, withXcodeProject, IOSConfig } = require('expo/config-plugins');

const LOCALIZATIONS = ['es', 'en', 'gl', 'eu', 'ca'];

// Idioma → { Clave de Info.plist: texto localizado }
// Nota D7/T8: NSCameraUsageDescription menciona explícitamente el escaneo de
// códigos QR porque en el primer TestFlight de iOS la RA de cámara está oculta.
const LOCALES_MAP = {
  es: {
    NSMicrophoneUsageDescription:
      'Valeria+ usa el micrófono para los juegos de voz de los ejercicios.',
    NSSpeechRecognitionUsageDescription:
      'Valeria+ usa el reconocimiento de voz en el dispositivo para valorar las palabras que dice el niño.',
    NSCameraUsageDescription:
      'Valeria+ usa la cámara trasera para escanear códigos QR de seguimiento y para los ejercicios de Realidad Aumentada. No se graba ni se envía ningún vídeo.',
    NSPhotoLibraryUsageDescription:
      'Valeria+ no accede a tus fotos. Este permiso solo se pediría si eligieras adjuntar una imagen desde la fototeca.',
    NSFaceIDUsageDescription:
      'Valeria+ no usa Face ID. Este permiso solo se pediría si se activara un bloqueo biométrico de las claves guardadas en el dispositivo.',
  },
  en: {
    NSMicrophoneUsageDescription:
      'Valeria+ uses the microphone for the voice games in the exercises.',
    NSSpeechRecognitionUsageDescription:
      'Valeria+ uses on-device speech recognition to score the words your child says.',
    NSCameraUsageDescription:
      'Valeria+ uses the rear camera to scan follow-up QR codes and for Augmented Reality exercises. No video is recorded or sent anywhere.',
    NSPhotoLibraryUsageDescription:
      'Valeria+ does not access your photos. This permission would only be requested if you chose to attach an image from your photo library.',
    NSFaceIDUsageDescription:
      'Valeria+ does not use Face ID. This permission would only be requested if biometric locking of the keys stored on this device were turned on.',
  },
  gl: {
    NSMicrophoneUsageDescription:
      'Valeria+ usa o micrófono para os xogos de voz dos exercicios.',
    NSSpeechRecognitionUsageDescription:
      'Valeria+ usa o recoñecemento de voz no dispositivo para valorar as palabras que di o neno.',
    NSCameraUsageDescription:
      'Valeria+ usa a cámara traseira para escanear códigos QR de seguimento e para os exercicios de Realidade Aumentada. Non se grava nin se envía ningún vídeo.',
    NSPhotoLibraryUsageDescription:
      'Valeria+ non accede ás túas fotos. Este permiso só se pediría se escolleses achegar unha imaxe desde a fototeca.',
    NSFaceIDUsageDescription:
      'Valeria+ non usa Face ID. Este permiso só se pediría se se activase un bloqueo biométrico das chaves gardadas no dispositivo.',
  },
  eu: {
    NSMicrophoneUsageDescription:
      'Valeria+-k mikrofonoa erabiltzen du ariketetako ahots-jokoetarako.',
    NSSpeechRecognitionUsageDescription:
      'Valeria+-k gailuko ahots-ezagutza erabiltzen du haurrak esaten dituen hitzak baloratzeko.',
    NSCameraUsageDescription:
      'Valeria+-k atzeko kamera erabiltzen du jarraipeneko QR kodeak eskaneatzeko eta Errealitate Areagotuko ariketetarako. Ez da bideorik grabatzen ezta bidaltzen ere.',
    NSPhotoLibraryUsageDescription:
      'Valeria+-k ez ditu zure argazkiak erabiltzen. Baimen hau argazki-liburutegitik irudi bat eranstea aukeratuko bazenu bakarrik eskatuko litzateke.',
    NSFaceIDUsageDescription:
      'Valeria+-k ez du Face ID erabiltzen. Baimen hau gailuan gordetako gakoen blokeo biometrikoa aktibatuko balitz bakarrik eskatuko litzateke.',
  },
  ca: {
    NSMicrophoneUsageDescription:
      'Valeria+ fa servir el micròfon per als jocs de veu dels exercicis.',
    NSSpeechRecognitionUsageDescription:
      'Valeria+ fa servir el reconeixement de veu al dispositiu per valorar les paraules que diu l’infant.',
    NSCameraUsageDescription:
      'Valeria+ fa servir la càmera posterior per escanejar codis QR de seguiment i per als exercicis de Realitat Augmentada. No es grava ni s’envia cap vídeo.',
    NSPhotoLibraryUsageDescription:
      'Valeria+ no accedeix a les teves fotos. Aquest permís només es demanaria si triessis adjuntar una imatge des de la fototeca.',
    NSFaceIDUsageDescription:
      'Valeria+ no fa servir Face ID. Aquest permís només es demanaria si s’activés un bloqueig biomètric de les claus desades al dispositiu.',
  },
};

const withValeriaPermissionStrings = (config) => {
  // 1) Declarar los 5 idiomas soportados. Sin esta clave iOS no mira los .lproj.
  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.CFBundleLocalizations = LOCALIZATIONS;
    cfg.modResults.CFBundleDevelopmentRegion = 'es';
    cfg.modResults.NSCameraUsageDescription = LOCALES_MAP.es.NSCameraUsageDescription;
    // ITMS-90683 (build 4): expo-file-system referencia PHPhotoLibrary, así que
    // Apple exige el texto aunque la app nunca pida acceso a la fototeca.
    cfg.modResults.NSPhotoLibraryUsageDescription = LOCALES_MAP.es.NSPhotoLibraryUsageDescription;
    cfg.modResults.NSFaceIDUsageDescription = LOCALES_MAP.es.NSFaceIDUsageDescription;
    return cfg;
  });

  // 2) Escribir {es,en,gl,eu,ca}.lproj/InfoPlist.strings Y registrarlos en
  //    project.pbxproj (PBXVariantGroup / Resources) para que Xcode los empaquete.
  config = withXcodeProject(config, async (cfg) => {
    const projectName = cfg.modRequest.projectName;
    const supportingDirectory = path.join(
      cfg.modRequest.platformProjectRoot,
      projectName,
      'Supporting',
    );
    cfg.modResults = await IOSConfig.Locales.writeStringsFile({
      localesMap: LOCALES_MAP,
      supportingDirectory,
      fileName: 'InfoPlist.strings',
      projectName,
      project: cfg.modResults,
    });
    return cfg;
  });

  return config;
};

module.exports = withValeriaPermissionStrings;
