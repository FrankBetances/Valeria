# Entrega · Plan de Mejoras Valeria+ (P1–P10)

> No visto en un aparato Android físico.

Este documento resume la ejecución completa del plan [PLAN-MEJORAS-2026-12-04.md](PLAN-MEJORAS-2026-12-04.md) sobre la rama `claude/plan-mejoras-2026-12-04` (PR `#106` hacia `main`).

## 1. Resumen por paquete (P1–P10)

- **P1 · Bugs críticos y privacidad (`969d12c7`):** blindaje de `FadeIn` y listas (`B10`), guardado multi-perfil en familias (`B1`), acoplamiento coherente del galego (`B2`), eliminación de lecturas heredadas en claro y notas cifradas v2 (`B4`), limpieza de datos demo en Resultados (`B5`) y ajustes de Expansión Semántica e i18n (`B6`).
- **P2 · Pizarra Mágica y Aventuras con Lúa (`1c63f6af`):** validación direccional de trazo Montessori (`b/d`, `p/q`), i18n completo en 4 idiomas (`B3`), safe-area inferior, corrección de memorama/secuencia determinista y mejoras de flujo en Lúa (`B7`).
- **P3 · Higiene de código y CI (`c9a44a61`):** limpieza de imports y código muerto (`B8`, `B9`), refuerzo de gates en CI y ajuste legal de textos locales.
- **P4 · Modo Aula v2 (`e7a46a52`):** apoyos por turno en tiempo de ejecución (`sin_ruido`, `pantalla_simple`, `espera_larga`, `pictogramas`, `respuesta_senalar`), plantillas de sesión en 1 toque, filtro de grupo/asistencia e informe HTML de aula (`D1–D3`).
- **P5 · Accesibilidad sensorial, motriz y CAA (`f91de93f`):** **Modo Calma** global y por perfil (`E1`), tablero **CAA rápido** integrado en sesión (`E2`) y **Acceso Motor** con antirrebote (`E4`).
- **P6 · Cédulas Especiales de anticipación (`233ccc6d`):** **6 cédulas integradas** «Primero → Después» en 4 idiomas (`es`, `en`, `ca`, `gl`) más editor, locución y almacenamiento cifrado en `@valeria_aula_cedulas` (`E3`).
- **Voz en catalán en GitHub Actions (`7c1cc365` + `e5b4eb6c`):** ajuste del limitador 4× True Peak y `dynaudnorm` suave en `scripts/generate-voice-assets.py`; sintetizado y validado en GitHub Actions (`voice-assets.yml`, run `47330986742`, conclusión `success`), superando `check-voice-assets-quality.js` en las 5 lenguas (`es`, `en`, `gl`, `eu`, `ca`).
- **P7 · Cartera del Profesional v2 (`6883b23f`):** **5 plantillas de pauta** integradas + plantillas propias cifradas (`@valeria_cartera_plantillas_v1`), ampliación retrocompatible de `VALERIA-INFORME1:` con campos `top` y `ling` dentro del límite de 950 caracteres, exportación de **Informe HTML** directo desde Cartera, **notas privadas de consulta** cifradas aparte (`@valeria_cartera_notas_v1`) y puente `VALERIA-PASE1:` → pasos de aula sin datos personales (`L1–L4`).
- **P8 · Práctica en Casa v2 (`56afccd0`):** pantalla **«Rutina de hoy (5–10 min)»** y botón directo desde `EstaSemanaCard` y Academy (`C1`), **24 micro-retos cotidianos sin pantalla** en 4 idiomas con registro semanal cifrado `@valeria_micro_retos_v1` (`C2`), extensión de **Voz de casa** al reproductor principal y cuentos de Lúa (`C3`), y exportación HTML A4 de **fichas imprimibles** (memorama, secuencias y pautas Montessori) en `src/valeriaPrintSheets.ts` (`C4`).
- **P9 · Limpieza estructural y pruebas unitarias (`e7b9b65e`):** unificación de `createSpeakChainer` en `src/valeriaSpeakChainer.ts`, eliminación de SHA-256 duplicado en `src/ValeriaProPin.tsx`, modularización de `src/ValeriaExercisePlayerScreen.tsx` en `src/player/*` (`PlayerPrimitives`, `PlayerStageView`, `PlayerDoneCard`, `playerStyles`), actualización de selectores en `docs/capture-screenshots.js` y ampliación de `scripts/test-core-logic.js` a **12 pruebas unitarias** (`B9`).
- **P10 · Documentación, Manual v18 y cierre de CI:** añadido `check-voice-assets-quality.js` como gate activo en `.github/workflows/android.yml`; actualizados `README.md`, `docs/play-console-seguridad-datos.md`, `site/privacidad.html`, `site/privacy.html` y `docs/manual-casos-de-uso.html` (Versión 18) con regeneración de `docs/Valeria-Manual-Casos-de-Uso.pdf` y `docs/Valeria-Manual-Casos-de-Uso.docx` (76 figuras).

## 2. Verificación ejecutada

- **TypeScript (`npm run typecheck`):** 0 errores.
- **Pruebas unitarias (`node --test scripts/test-core-logic.js`):** 12/12 en verde.
- **Gates de `.github/workflows/android.yml`:** todos en verde, incluidos `check-frank-errors.js` (29 comprobaciones), `check-regulatory-vocabulary.js`, `check-data-safety-declaration.js` (61 dependencias sin cambios, versión `3.0.0` coherente), `check-pro-pin.js`, `check-cartera.js`, `check-aula.js`, `check-crypto.js`, `check-p6.js` y `check-voice-assets-quality.js` (5 lenguas).
- **Auditoría web Playwright (`320×700` y `390×844` en `es` y `en`):** 0 errores no capturados y 0 desbordamientos de texto sin recorte en Welcome, Modo Aula, Cartera, Créditos, Academy, Cédulas, Rutina en casa, Hub de ejercicios y Ajustes.
- **Síntesis de voz en GitHub Actions (`voice-assets.yml`):** run `47330986742` completado en verde (síntesis realizada únicamente en GitHub, nunca en local).
- **Compilación Android en GitHub Actions (`android.yml`):** se dispara por `workflow_dispatch` sobre `claude/plan-mejoras-2026-12-04` antes de fusionar a `main` para validar los artefactos `android-apk` y `android-aab`.

## 3. Acciones manuales que solo puede realizar Frank

1. **Google Play Console — Seguridad de los datos:** retirar el campo de Número de Historia Clínica (NHC) ya eliminado del código y revisar la lista de países aplicables (p. ej. Brasil / Play Age Signals).
2. **Revisión legal de los 2 avisos públicos:** `site/privacidad.html` y `site/privacy.html` (líneas 85 y 136) mantienen literalmente `pendiente de revisión legal` en Play Age Signals y Voz de casa hasta revisión jurídica.
3. **Validación en dispositivo Android físico:** probar Realidad Aumentada en mesa (`ValeriaArSceneActivity` + ARCore/Filament), cámara QR, micrófono de Voz de casa, notificaciones locales y el banco físico de marcadores D2 (`docs/banco-d2/PROTOCOLO-BANCO-D2.md`).
4. **Decisiones clínicas y editoriales pendientes:** validar las 18 frases naturales de Escritura recogidas en `docs/ENTREGA-ANTIGRAVITY-2026-11.md` §2 y definir el enlace definitivo a la entidad de LSE (CNSE / asociación local) en `plan-mejoras-acopros-logopedas.json`.
