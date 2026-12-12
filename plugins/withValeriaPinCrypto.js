// ============================================================================
// Config plugin: monta el módulo nativo del PIN (PBKDF2 con el cifrado del sistema, solo Android).
// Mismo patrón que `plugins/withValeriaAR.js`:
//   1. copia `android-native/valeria-pin-crypto` a `android/valeria-pin-crypto`
//   2. incluye `:valeria-pin-crypto` en `settings.gradle`
//   3. añade `implementation project(':valeria-pin-crypto')` en `app/build.gradle`
//   4. registra `ValeriaPinCryptoPackage()` en `MainApplication.kt`
// ============================================================================
const fs = require('fs');
const path = require('path');
const {
  withDangerousMod,
  withSettingsGradle,
  withAppBuildGradle,
  withMainApplication,
} = require('expo/config-plugins');

const MODULE_NAME = 'valeria-pin-crypto';
const SOURCE_DIR = path.join('android-native', MODULE_NAME);
const GRADLE_PATH = `:${MODULE_NAME}`;
const PACKAGE_IMPORT = 'import eu.futureforkids.valeria.pincrypto.ValeriaPinCryptoPackage';
const PACKAGE_ADD = 'add(ValeriaPinCryptoPackage())';

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

const withPinCryptoSources = (config) =>
  withDangerousMod(config, [
    'android',
    (cfg) => {
      const from = path.join(cfg.modRequest.projectRoot, SOURCE_DIR);
      const to = path.join(cfg.modRequest.platformProjectRoot, MODULE_NAME);
      if (!fs.existsSync(from)) {
        throw new Error(
          `[withValeriaPinCrypto] No existe ${SOURCE_DIR} en el repositorio.`,
        );
      }
      fs.rmSync(to, { recursive: true, force: true });
      copyDir(from, to);
      return cfg;
    },
  ]);

const withPinCryptoSettings = (config) =>
  withSettingsGradle(config, (cfg) => {
    if (cfg.modResults.contents.includes(`include '${GRADLE_PATH}'`)) return cfg;
    cfg.modResults.contents +=
      `\n// Módulo nativo del PIN (plugins/withValeriaPinCrypto.js)\n` +
      `include '${GRADLE_PATH}'\n` +
      `project('${GRADLE_PATH}').projectDir = new File(rootProject.projectDir, '${MODULE_NAME}')\n`;
    return cfg;
  });

const withPinCryptoDependency = (config) =>
  withAppBuildGradle(config, (cfg) => {
    const line = `    implementation project('${GRADLE_PATH}')`;
    if (cfg.modResults.contents.includes(line)) return cfg;
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /dependencies\s*\{/,
      (match) => `${match}\n${line}   // PIN nativo`,
    );
    return cfg;
  });

const withPinCryptoPackageRegistration = (config) =>
  withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;

    if (!contents.includes(PACKAGE_IMPORT)) {
      contents = contents.replace(
        /^(package .+)$/m,
        `$1\n\n// PIN nativo (plugins/withValeriaPinCrypto.js)\n${PACKAGE_IMPORT}`,
      );
    }

    if (!contents.includes(PACKAGE_ADD)) {
      const anchor = /PackageList\(this\)\.packages\s*\.apply\s*\{/;
      if (anchor.test(contents)) {
        contents = contents.replace(anchor, (match) => `${match}\n          ${PACKAGE_ADD}`);
      } else {
        throw new Error(
          '[withValeriaPinCrypto] No se encontró `PackageList(this).packages.apply {` en MainApplication.kt.',
        );
      }
    }

    cfg.modResults.contents = contents;
    return cfg;
  });

module.exports = function withValeriaPinCrypto(config) {
  return [
    withPinCryptoSources,
    withPinCryptoSettings,
    withPinCryptoDependency,
    withPinCryptoPackageRegistration,
  ].reduce((acc, plugin) => plugin(acc), config);
};
