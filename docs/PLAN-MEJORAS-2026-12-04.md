# Plan integral de diagnóstico y mejora · Valeria+ (2026-12-04)

**Estado:** borrador en el repositorio para evaluación de Frank antes de ejecutar cualquier cambio de código. Ningún fichero de `src/`, `android-native/` ni `site/` se ha tocado todavía.
**Base auditada (R53):** último commit de código en `main` = `2dc8ee30` (arreglo R49 de «Salir» en `AulaHubScreen.tsx`); `HEAD` de `main` = `3d88b37e` (reglas R49–R54).
**Uso previsto:** documento compartido en el repositorio para que **Frank** seleccione qué paquetes aprobar, y para que **Antigravity** o **Claude Code** (Opus dirigiendo / Sonnet ejecutando, R42) puedan ejecutar los paquetes aprobados de forma autónoma sin contradicciones ni pérdida de contexto.

---

## 0. Reglas innegociables del proyecto (para cualquier agente que ejecute este plan)

1. **Leer `CLAUDE.md` y `.claude/errores-frank.md` completos** (R1–R54) antes de editar código.
2. **Vocabulario educativo obligatorio (R28 / `check-regulatory-vocabulary.js`):** Valeria+ es una app educativa, no un dispositivo médico. En textos visibles de `src/` y `site/` están prohibidos términos clínicos (`terapia`, `paciente`, `tratamiento` fuera de RGPD, `diagnóstico`, `prescripción`, `pautar`, `rehabilitación`, `desensibilización`, `estresor`, `evaluación clínica`, `PRT`, `TCC`, `CBT`, `SOR`, `cierre velar`, `abrazo de oso`). Toda duda de desarrollo remite al logopeda u otro profesional.
3. **Cero backend y cero datos personales extra (`check-data-safety-declaration.js`):** cero `fetch`/`XMLHttpRequest`/`WebView`, cero SDKs de nube/analítica/crash (`Sentry`, `Firebase`, etc.), cero permisos nuevos en `app.json`. En Modo Aula solo `alias`, avatar, lengua y apoyos; en Cartera solo `alias` y `edad` (R45).
4. **Cero dependencias nuevas por defecto (F1 / D3):** todo este plan se ejecuta con el stack ya instalado (`expo` 58, `react-native` 0.88, Reanimated 4.7, `react-native-svg`, `@shopify/react-native-skia`, `lucide-react-native`, `react-native-gifted-charts`, `react-native-qrcode-svg`, `@noble/*`, Uniwind, HeroUI, Reusables). No se añade `expo-print` ni ninguna librería nueva.
5. **PIN uniforme (R47/R48):** cualquier acceso con PIN reutiliza exclusivamente `src/ui/PinPad.tsx` (4 cifras, tecla Enter + botón de confirmar, PIN repetido al registrar).
6. **Trabajo pesado exclusivamente en GitHub Actions (R34/R35):**
   - La síntesis y recalibración de voz neuronal corre **siempre** en `.github/workflows/voice-assets.yml`, nunca en local.
   - La compilación del APK y del AAB de publicación corre **siempre** en `.github/workflows/android.yml` (`workflow_dispatch` sobre la rama antes de mergear a `main`), nunca en local.
   - Si se añade texto locutado nuevo en `src/`, se corre `node scripts/export-voice-corpus.js` en el mismo commit y la síntesis se delega a `voice-assets.yml`.
7. **Plan autónomo (R36/R37):** al ejecutar un paquete aprobado, el agente no interrumpe a Frank con preguntas intermedias; ante una duda menor elige la opción conservadora (la que no altera flujos familiares existentes), la registra en `docs/ENTREGA-MEJORAS-2026-12-04.md` y continúa.
8. **Honestidad de verificación (§0 / §1c / F3):** toda entrega indica en la primera línea si algo es «no visto en Android» y enumera los gates reales ejecutados sin excluir ninguno (R38).

---

## 1. Diagnóstico completo de la aplicación actual (evidencia verificada en código)

### 1.1 Fortalezas actuales que se conservan intactas
- **Arquitectura privada y offline de primer nivel:** cifrado en reposo `XChaCha20-Poly1305` (`src/valeriaCrypto.ts`), firmas `Ed25519`, `PBKDF2-SHA256` (100 000 iteraciones) con bloqueo progresivo, `PinPad` único (`src/ui/PinPad.tsx`), intercambio bidireccional offline `VALERIA-PASE1:` / `VALERIA-INFORME1:` en Cartera (`src/ValeriaCartera/`) y `VALERIA-EXPORT1:` (`.valeria`).
- **Modo Aula v1 probado en Android:** 6 pantallas (`src/ValeriaAula/`), registro docente con PIN de 4 cifras (R46/R48), modos Turnos / Pizarra / Rincón autónomo, registro de ayudas en 1 toque y aislamiento real del historial familiar (`scripts/check-aula.js`).
- **46 gates automáticos en CI (`android.yml`) + 29 comprobaciones de regresión (`scripts/check-frank-errors.js`, incl. R49):** todos en verde en `main` (`3d88b37e`, medido el 4/12/2026).
- **Activos propios sólidos:** 140 mallas 3D reales de los 11 sets + Lúa V5 (`android-native/valeria-ar/src/main/assets/sets`), 66 pictogramas vóxel propios (`src/ValeriaPixelArt.ts`), abecedario LSE en SVG (`src/ValeriaAcademy/AcademySignosSvg.tsx`) y 4 944 audios neuronales pregenerados.

### 1.2 Defectos reales detectados en la auditoría (criterio R37)

| ID | Problema verificado (archivo:línea) | Base (R37) | Impacto funcional / de privacidad | Coste y qué se pierde | Opción de no hacer nada |
| --- | --- | --- | --- | --- | --- |
| **B1** | **Pérdida de perfiles al registrar un 2.º niño:** `src/ValeriaFichaRegistroScreen.tsx:71` solo llama a `saveActivePatient` y nunca actualiza `STORAGE_KEYS.pacientes` (`src/valeriaPatients.ts:229` solo migra cuando la lista está vacía). Además la pantalla no tiene botón atrás. | Leído en código | En familias con hermanos o dispositivos compartidos, registrar un 2.º perfil y volver al 1.º en `PatientSelect` borra definitivamente el 2.º. | Bajo (1 fichero + test de gate). Cero pérdida en perfiles existentes. | Sigue fallando para cualquier usuario que cree más de un perfil. |
| **B2** | **Galego desacoplado en selector de idioma:** `src/valeriaUiLang.ts:123` define `LOCALE_OF_UI_LANG = { en: 'en-US', ca: 'ca' }` sin `gl: 'gl'`. | Leído en código | Elegir Galego cambia la interfaz pero mantiene la voz/ejercicios en castellano (contrario a la decisión de ago 2026 comentada en líneas 102–120). | Muy bajo (1 línea + verificación en `check-voice-locale-sync.js`). | Quien elige Galego oye castellano hasta cambiar también «Voz de la app». |
| **B3** | **Pizarra Mágica no valida dirección de trazo ni deshace desde la UI:** `src/ValeriaWritingCanvas.tsx:133-149,198` usa un `Set` sin orden (trazar `b`/`d` o `p`/`q` al revés aprueba al 75 %); `PanResponderMove` re-renderiza SVG a 60–120 Hz; `undo()` existe en ref pero sin botón y llama a `onStrokeChange` dentro de `setStrokes` (l. 217-220); `WRITING_EXERCISES` solo está en castellano y no escribe en historial. | Leído en código | El objetivo anti-inversión (`b↔d`, `p↔q`) no se cumple realmente; posible lag en tabletas Android de gama media. | Medio (lógica direccional + throttling/Skia opcional + botón Deshacer + i18n títulos). | La pizarra sigue sirviendo como trazado libre pero da falsos aprobados en inversiones. |
| **B4** | **Logs con transcripciones de voz infantil en texto plano y sin tope:** `STORAGE_KEYS.paresMinimos` (`src/ValeriaMinimalPairsScreen.tsx:631`) y `STORAGE_KEYS.expansionSemantica` (`src/ValeriaSemanticExpansionScreen.tsx:667`) guardan el campo `heard` en `AsyncStorage` sin cifrar y sin límite de tamaño. | Leído en código | Contradice la promesa de cifrado en reposo (`XChaCha20-Poly1305`) y puede hacer crecer `AsyncStorage` sin límite. | Bajo (migrar a `readEncryptedJSON`/`writeEncryptedJSON` con tope de 500 sesiones, lectura retrocompatible de texto plano). | Queda incoherencia técnica frente a la política de cifrado total. |
| **B5** | **Panel de Resultados mezcla perfiles y muestra datos ficticios:** `src/ValeriaPatientResultsDashboardScreen.tsx:114-116,134,156` no filtra `sesiones` por `pid` activo, enseña 5 sesiones inventadas (`historialDefecto`) cuando el historial está vacío y omite Sensorial, Escritura, STEAM y Test de Ling. | Leído en código | Un padre o profesional recién llegado ve estadísticas ficticias como si fueran reales; con 2 hijos se mezclan sus gráficas. | Bajo-medio (filtrar por `pid`, estado vacío claro, pestañas/tarjetas resumen de Sensorial/Escritura/Ling). | Confusión al estrenar la app o al usar más de un perfil. |
| **B6** | **Bugs en Expansión Semántica:** `src/ValeriaSemanticExpansionScreen.tsx:384-389` excluye `bank.categories` del contador profesional; línea 643 etiqueta `'category'` como contraste en historial; falta `useActiveTimeMonitor(true)` y panel de ruido/distractor; literales hardcoded en español (`l. 895`, `ValeriaMinimalPairsScreen.tsx:818`, `valeriaVoice.ts:1095-1143`). | Leído en código | Conteos y notas de historial incorrectos para categorías; avisos en castellano cuando la interfaz está en inglés/catalán/gallego. | Bajo (correcciones puntuales + claves en los 4 idiomas). | Errores menores pero visibles para profesionales y usuarios no castellanohablantes. |
| **B7** | **Aventuras con Lúa: juegos sin validación real y doble margen superior:** `src/AventurasLua/Screens/LuaGamePlayerScreen.tsx:92-100` voltea cartas de memorama sin comprobar parejas ni voltear al fallar; `odd_one_out`/`sorting`/`sequence` no validan; `LuaAssessmentPlayerScreen` descarta respuestas al pulsar siguiente; 4 pantallas de Aventuras + `ValeriaLuaScreen` duplican `paddingTop: insets.top` sobre `SafeFrame`. | Leído en código | El memorama y las secuencias se perciben incompletos; exceso de espacio muerto arriba en pantallas con notch. | Medio (completar lógica de parejas/validación no punitiva, quitar `paddingTop` duplicado, guardar resumen de cuestionario). | Los juegos siguen funcionando solo como tablero pasivo guiado 100 % por voz del adulto. |
| **B8** | **9 fallos abiertos en calidad de manifiestos de voz + 2 gates fuera de `android.yml`:** ejecutado `node scripts/check-voice-assets-quality.js` (4/12/2026): `ca` mediana −19,5 LUFS (objetivo −17) y 58 audios < −21 LUFS; `es` y `gl` dispersión 1,6 LU (> 1,5); audios aislados < −21 LUFS en `en`/`eu`/`gl`. Ni `check-voice-assets-quality.js` ni `check-frank-errors.js` corren aún en `android.yml`. | Medido ejecutando el script | En catalán la voz suena más baja respecto al ruido de fondo que en castellano/inglés (desbalance R33/R39). | Bajo en código; la recalibración corre en GitHub Actions (`voice-assets.yml`), coste cero en local. | Catalán mantiene menor relación señal/ruido y un agente podría saltarse `check-frank-errors.js` en CI. |
| **B9** | **Higiene de React, memoria, accesibilidad y deriva legal:** `SensoryExerciseScreen.tsx:181-189` dispara efectos dentro de `setElapsedSec`; `Animated.loop` sin `.stop()` en `Welcome`/`Credits`; sin `BackHandler` interno en `ValeriaAcademyScreen`; `ValeriaExercisePlayerScreen.tsx:435` deja `adultOpen = true` contra su propio comentario; `site/index.html:26` aún menciona «cuenta profesional»; `docs/play-console-seguridad-datos.md` no documenta Modo Aula ni Cartera; falta ESLint (`exhaustive-deps`) y tests unitarios de lógica pura (`valeriaVoice` matchers, gamificación, cartera). | Leído en código | Fugas menores de animación, incoherencia legal en `site/index.html`, riesgo de regresiones al refactorizar pantallas grandes (`ValeriaExercisePlayerScreen` tiene 2 059 LOC). | Bajo-medio (arreglos limpios + tests con `node --test` nativo de Node 22 sin dependencias nuevas). | Acumulación de deuda técnica y posible fricción en revisión de Play Console. |
| **B10** | **Causa raíz del bug R49 (`2dc8ee30`): `FadeInDown` en `src/ui/motion.tsx:12-13` y 6 pantallas con el mismo riesgo en Android Fabric:** `2dc8ee30` mitiga bien el solape en `AulaHubScreen.tsx` (esperar a `cargado` + «Salir» como `ListRow`), pero la causa raíz sigue activa: `enterAt(index)` usa `FadeInDown` (Layout Entering Animation que anima `originY`/`translateY` nativo) y se recrea en cada render dentro de `ListRow.tsx:63-65`. El mismo patrón con carga asíncrona que cambia alturas sobre `enterAt()` existe en `ValeriaPatientResultsDashboardScreen.tsx:393-581`, `ValeriaFollowUpScreen.tsx:478-834`, `CarteraPacienteScreen.tsx:191-334`, `CarteraScreen.tsx:178,266`, `ValeriaHubV11Screen.tsx:287-291` (`EstaSemanaCard` sobre `ValeriaBlockTile`) y `AulaSeguimientoScreen.tsx:183-317`. Además, `AulaHubScreen.tsx:52-55` dispara `cargar()` dos veces al montar (`focus` + `recoverAulaSession().then(cargar)`) y deja el cuerpo en blanco sin indicador mientras `!cargado`. | Leído en `2dc8ee30` y `src/` | Puede provocar solapes o desplazamientos visuales similares en otras pantallas de Android (R52) si cambian datos/alturas durante los 380–600 ms de `FadeInDown`. | Muy bajo (cambiar `enterAt` en `src/ui/motion.tsx` a `FadeIn` de opacidad pura —sin desplazamiento `Y` de layout— + deduplicar `cargar()` y poner indicador mientras `!cargado` en `AulaHubScreen`). Mantiene R8 y R49 en verde. | El arreglo de `2dc8ee30` cubre el primer montaje de `AulaHubScreen`, pero el riesgo de solape persiste en el resto de pantallas con carga asíncrona. |

---

## 2. Ampliación funcional por colectivo (propuestas concretas con criterio R37)

Todas las propuestas respetan **cero backend**, **vocabulario educativo (R28)**, **cero datos personales nuevos** y **cero dependencias nuevas (F1)**.

### 2.1 Para Docentes (Modo Aula · PT, AL y educación ordinaria)
| # | Propuesta | Qué resuelve / qué añade | Base (R37) | Coste y trade-off | Opción de no hacer nada |
| --- | --- | --- | --- | --- | --- |
| **D1** | **Apoyos pedagógicos efectivos por alumno y por turno** | Hoy `AulaSesionScreen.tsx:113` une los apoyos de todo el grupo y `pictogramas` / `respuesta_senalar` solo muestran una frase informativa. Al entrar al turno de cada alumno, exponer un contexto en memoria (`getActiveAulaSupports()`) para que: `respuesta_senalar` desactive la exigencia de micrófono/ASR y priorice toque/validación visual; `pictogramas` mantenga visibles pictogramas y etiquetas de apoyo; `pantalla_simple` oculte paneles secundarios (ruido, distractor) durante ese turno. | Leído en `AulaSesionScreen.tsx:113,292-293` | Bajo-medio; toca 3 reproductores existentes con guarda limpia (no cambia nada en modo familia). | Los 2 apoyos siguen siendo recordatorios pasivos para el docente. |
| **D2** | **Plantillas de sesión rápida, copia de rutinas y filtro por grupo/asistencia** | Añadir 4 plantillas listas de 1 toque en `AulaPlanScreen` («Calentamiento auditivo 10 min», «Conciencia fonológica 15 min», «Comunicación estructurada TEA», «Grafomotricidad y trazos»), botón «Duplicar a otro día», filtro por `grupo` (campo ya existente en `aulaTypes.ts`) y lista rápida de presentes del día antes de iniciar turnos. | Leído en `aulaTypes.ts` y `AulaPlanScreen.tsx` | Bajo; ahorra 3–5 min de preparación diaria al docente. | El docente crea cada rutina paso a paso manualmente. |
| **D3** | **Informe HTML del aula y puente «Aula → Casa»** | Ampliar `AulaInformeScreen` con un informe HTML autocontenido compartible/imprimible (mismo patrón que P6, sin `expo-print`) con evolución de ayudas por alumno (física → modelado → gestual → verbal → visual → independiente) para reuniones de equipo docente, más botón **«Enviar propuesta para casa»** que genera un resumen práctico (texto/HTML o `VALERIA-PASE1:` compatible si el docente está vinculado) con las actividades trabajadas en clase. | Leído en `AulaInformeScreen.tsx` y `valeriaFollowUp.ts` | Bajo-medio; sin cambios en formato QR ni en datos del alumno (solo alias). | El docente solo dispone de texto plano y QR corto. |

### 2.2 Para Aulas Especiales y Cédulas / Cápsulas Especiales (Aula TEA, Aula Específica, NEE, CAA y regulación sensorial)
*(Nota: se cubren tanto las **aulas especiales / específicas** —TEA, plurisensorial, diversidad motriz y comunicativa— como **cédulas/cápsulas especiales** de anticipación, historias sociales y protocolos de apoyo estructurado.)*

| # | Propuesta | Qué resuelve / qué añade | Base (R37) | Coste y trade-off | Opción de no hacer nada |
| --- | --- | --- | --- | --- | --- |
| **E1** | **Tablero CAA rápido integrado (comunicación aumentativa offline)** | Reutilizando los 66 pictogramas propios (`ValeriaPixelArt.ts`) y la codificación de colores Fitzgerald de `MS-4` (`ValeriaExercisePlayerScreen.tsx:111`), crear una barra/hoja accesible en 1 toque desde el Modo Aula y desde ejercicios (`CAA`): 6–8 pictogramas esenciales («Pausa», «Otra vez», «Ayuda», «Agua/baño», «Terminé», «Muy alto/ruido», «Sí», «No») con locución opcional. Permite al alumnado no verbal o con TEA autorregular la sesión. | Leído (`ValeriaPixelArt.ts`, `MS-4`) + inferencia pedagógica basada en AAC/TEA (no probada en aula real aún) | Medio; cero dependencias nuevas, reutiliza voz y pictogramas existentes. | El alumno depende siempre de que el adulto interprete señales sin apoyo visual integrado. |
| **E2** | **Modo Calma / Baja Estimulación global (Aula y Familia)** | Extender el concepto `calmReactions` que hoy solo vive en `src/steam/profiles.ts` a un ajuste global (en Ajustes y como apoyo de alumno): desactiva confeti, respeta `ReduceMotion` en todas las animaciones (incluyendo `Animated.loop`), usa gestos serenos de Lúa sin destellos y desactiva ruido ambiental y distractor por defecto. | Leído (`steam/profiles.ts`, auditoría de `Animated` vs Reanimated) | Bajo-medio; beneficia directamente a alumnado con hipersensibilidad sensorial o TEA. | La baja estimulación sigue limitada solo a retos STEAM. |
| **E3** | **Cédulas / Cápsulas especiales de anticipación e historias sociales visuales** | Nuevo bloque dentro de Modo Aula (y accesible desde Academy/TEA para familias) con **guiones visuales de 4–6 pasos** para transiciones críticas («Ponerse el audífono/implante», «Ir a sesión con el logopeda», «Esperar mi turno», «Cambio de actividad», «Sonido fuerte inesperado»), con pictogramas propios, cuenta atrás visual (reutilizando el arco SVG de `AulaSesionScreen`) y check paso a paso, más posibilidad de editar una cédula propia del aula con alias sin datos personales. | Inferencia pedagógica basada en apoyos visuales TEA/hipoacusia; reutiliza componentes de `ValeriaAula` y `ValeriaSensory` | Medio; requiere i18n en los 4 idiomas y pasar `check-regulatory-vocabulary.js`. | Las familias y aulas específicas solo tienen la tira «Primero → Después» dentro de una sesión activa. |
| **E4** | **Acceso motor adaptado (tarjetas grandes + filtro anti-toque involuntario)** | Apoyo opcional (`acceso_motor`) para alumnado con diversidad motriz: limita rejillas a 2 columnas con botones ≥ 64 dp, añade un retardo anti-rebote configurable (300–600 ms) para evitar dobles toques involuntarios y activa la confirmación por toque sostenido (`DoubleSeal` de 1 dedo) por defecto. | Leído (`V.touchMin = 48`, `DoubleSeal`, `AulaAlumnoScreen`) + inferencia de accesibilidad motriz | Bajo-medio; opcional por perfil, no altera el layout por defecto. | Alumnado con dificultad motriz fina puede disparar respuestas accidentales. |

### 2.3 Para Logopedas (Cartera del Profesional y seguimiento entre consultas)
| # | Propuesta | Qué resuelve / qué añade | Base (R37) | Coste y trade-off | Opción de no hacer nada |
| --- | --- | --- | --- | --- | --- |
| **L1** | **Plantillas de pauta reutilizables en Cartera** | En `CarteraPacienteScreen`, permitir aplicar con 1 toque plantillas base («Inicio 2–3 años», «Escucha + Test de Ling», «Sonidos y Pares mínimos», «Lectoescritura / Dislexia», «Apoyo comunicativo TEA») y guardar plantillas propias del profesional en `@valeria_cartera_plantillas` (cifrado), editando libremente sesiones/semana antes de emitir `VALERIA-PASE1:`. | Leído (`CarteraPacienteScreen.tsx`, 12 áreas manuales) | Bajo; reduce drásticamente el tiempo de emisión de pases en consulta. | El logopeda marca manualmente las 12 áreas en cada perfil nuevo. |
| **L2** | **Resumen de dificultades y Test de Ling dentro de `INFORME1` + informe HTML desde Cartera** | Ampliar de forma retrocompatible `VALERIA-INFORME1:` (respetando `MAX_QR_CHARS = 950`, omitiendo si se acerca al límite) con un campo compacto opcional: los 3 pares/áreas con mayor necesidad de ayuda en la última semana y el último resultado de Ling (p. ej. `6/6` o sonidos pendientes), más un botón **«Exportar informe HTML»** en `CarteraPacienteScreen` con histórico de semanas, notas y evolución para archivar o entregar a la familia. | Leído (`valeriaCarteraCodec.ts`, `valeriaFollowUp.ts:69`, `ValeriaLingTestScreen.tsx`) | Bajo-medio; exige mantener retrocompatibilidad total en `check-cartera.js`. | El logopeda solo ve sesiones hechas/recomendadas por área, sin saber qué sonidos o contrastes costaron más. |
| **L3** | **Puente offline Logopeda ↔ Docente (triángulo Familia–Logopeda–Aula)** | Permitir en `AulaPlanScreen` importar un `VALERIA-PASE1:` (o un código de objetivos sin identidad, autorizado por la familia) para pre-rellenar automáticamente la rutina semanal del alumno en el aula con las áreas recomendadas por el logopeda, sin guardar ningún dato identificativo ni clínico en el aula. | Leído (`valeriaCarteraCodec.ts`, `AulaPlanScreen.tsx`) | Bajo-medio; aprovecha el formato `PASE1` ya firmado con Ed25519. | Logopeda y docente coordinan objetivos por fuera de la app. |
| **L4** | **Notas rápidas de revisión en consulta (solo en el dispositivo del profesional)** | En `CarteraPacienteScreen`, añadir una línea breve de notas de seguimiento por revisión (etiqueta de prioridad + observación libre cifrada, sin campos clínicos prohibidos ni datos personales) y vista rápida «Qué revisar hoy» ordenada por fecha de revisión y alertas de baja adherencia. | Leído (`CarteraScreen.tsx`, `CarteraPacienteScreen.tsx`) | Bajo; mantiene intacta la regla R45 (identidad mínima: solo alias y edad). | El logopeda lleva sus notas de revisión semanal en papel aparte. |

### 2.4 Para Ejercicios y Práctica en Casa (Familias)
| # | Propuesta | Qué resuelve / qué añade | Base (R37) | Coste y trade-off | Opción de no hacer nada |
| --- | --- | --- | --- | --- | --- |
| **C1** | **Botón «Práctica de hoy (5–10 min)» en el Hub** | Ampliar `EstaSemanaCard` (y ofrecer una tarjeta equivalente por banda de edad si la familia no tiene pase profesional) con un botón de 1 toque que lanza una micro-sesión guiada de 2–3 actividades pendientes de la semana con un descanso TPR breve intermedio y cierre de Lúa. Elimina la parálisis de elegir entre 11 bloques cada tarde. | Leído (`ValeriaHubV11Screen.tsx`, `EstaSemanaCard.tsx`) + inferencia UX familiar | Medio; respeta S4 (no desplaza ni oculta ninguno de los bloques del Hub). | La familia elige manualmente cada módulo desde el Hub. |
| **C2** | **Micro-retos de «Vida cotidiana en casa» (sin pantalla, 3 min)** | Banco estructurado de 24–30 guías breves para momentos diarios reales (desayuno, baño, paseo, compra, cuento antes de dormir, recoger juguetes), filtrables por edad y objetivo (audición, vocabulario, articulación, TEA, lectoescritura). Cada tarjeta enseña: *Objetivo en 1 frase* (R28), *Qué hacer en 3 min*, *Frase modelo para el adulto*, *Qué evitar* y un botón «Hecho hoy» que registra constancia en casa sin exigir pantalla al niño. | Inferencia basada en guía ASHA existente (`docs/guia-asha-juegos-con-lua-en-casa.md`) y enfoque educativo ACOPROS | Bajo-medio; sin audio obligatorio (contenido para el adulto), traducido en los 4 idiomas. | La práctica en casa sigue centrada principalmente en momentos frente a la pantalla. |
| **C3** | **Extender «Voz de casa» a más ejercicios + mini-diccionario familiar** | Llevar `ValeriaCaregiverVoiceCard` (`src/valeriaCaregiverVoice.ts`, ya cifrada con XChaCha20-Poly1305) desde Pares Mínimos / Expansión Semántica también a los bloques de Vocabulario de `ValeriaExercisePlayerScreen` y a palabras clave de `AventurasLua`, permitiendo grabar voces de mamá, papá o abuelos para discriminación auditiva familiar. | Leído (`valeriaCaregiverVoice.ts`, auditoría §4) | Bajo; reutiliza el almacén cifrado y consentimiento ya auditados por `check-p6.js`. | «Voz de casa» queda limitada a 2 módulos. |
| **C4** | **Fichas imprimibles HTML para hacer en mesa (sin dependencias nuevas)** | Generar desde `Aventuras con Lúa` y `Pizarra Mágica` un archivo HTML autocontenido listo para imprimir/compartir (mismo mecanismo que el informe HTML de P6, sin `expo-print`): láminas de memorama, secuencias de 4 pasos, tarjetas de pares mínimos y plantillas Montessori de trazos `b/d` y `p/q` usando los pictogramas y trazos propios ya en el repo. | Leído (`AventurasLua`, `valeriaWritingBank.ts`, P6 HTML) | Bajo-medio; cero impacto en el tamaño del APK ni en el tiempo de build. | No hay material imprimible directamente desde la app pese a adaptar 50 fichas. |

---

## 3. Decisiones por defecto (para ejecución autónoma una vez aprobados los paquetes)

| Tema | Decisión por defecto |
| --- | --- |
| Dependencias npm | Cero nuevas (`package.json` sin cambios de dependencias). |
| Tests unitarios | Runner nativo `node --test` (Node 22 ya instalado en CI y en contenedores), cero frameworks externos. |
| Idiomas de interfaz | Todo texto nuevo de adulto va en `src/i18n/strings.{es,gl,en,ca}.ts` con paridad 1:1 (actualizando el conteo de namespaces en `scripts/test-challenger-final-ca-integration.js` si se añade uno). |
| Idioma de textos locutados | Si un paquete añade locuciones al niño, se ejecuta `node scripts/export-voice-corpus.js` en el mismo commit y la síntesis se dispara en GitHub Actions (`voice-assets.yml`), nunca en local. |
| Datos de perfiles | Cifrados con `readEncryptedJSON` / `writeEncryptedJSON` (`src/valeriaCrypto.ts`), retrocompatibles con lecturas previas en texto plano. |
| Vocabulario y legal | Todo copy visible pasa `scripts/check-regulatory-vocabulary.js` y `scripts/check-data-safety-declaration.js`. |
| Flujo de ramas y PRs | Una rama dedicada por tanda (nunca push directo a `main`), 1 commit por paquete `Pn: …`, gates completos de `android.yml` + `check-frank-errors.js` en verde, y `workflow_dispatch` de publicación en verde antes de dar por cerrada la tanda. |

---

## 4. Plan de ejecución por paquetes (`P1` → `P10`)

Frank puede aprobar el plan completo o elegir un subconjunto (recomendación mínima de mayor retorno: **Tanda 1 = P1–P3** correcciones críticas y calidad; **Tanda 2 = P4–P6** docentes y aulas/cédulas especiales; **Tanda 3 = P7–P9** logopedas y práctica en casa; **P10** cierre documental y publicación).

## P1 · Correcciones críticas de datos, privacidad, idioma y blindaje de solapes Android (B1, B2, B4, B5, B6, B10)

**Dónde corre:** contenedor local (edición de código, gates y capturas web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Blindaje de raíz del bug R49 (`src/ui/motion.tsx`, `src/ValeriaAula/AulaHubScreen.tsx`):**
   - Conservar el arreglo de `2dc8ee30` (`{cargado && (<> ... </>)}` y «Salir» como `ListRow`), deduplicar la doble llamada inicial a `cargar()` en `AulaHubScreen.tsx:52-55` y mostrar un indicador breve mientras `!cargado`.
   - Cambiar `enterAt(index)` en `src/ui/motion.tsx:12-13` de `FadeInDown` (layout animation con desplazamiento `Y` nativo) a `FadeIn` (opacidad pura en cascada, respetando `ReduceMotion.System`), eliminando de raíz el solape en Android Fabric en las 7 pantallas con carga asíncrona (`AulaHubScreen`, `ValeriaPatientResultsDashboardScreen`, `ValeriaFollowUpScreen`, `CarteraPacienteScreen`, `CarteraScreen`, `ValeriaHubV11Screen` y `AulaSeguimientoScreen`) sin romper R8 ni R49.
2. **Multi-perfil (`src/ValeriaFichaRegistroScreen.tsx`, `src/valeriaPatients.ts`):**
   - Al guardar en `ValeriaFichaRegistroScreen.tsx`, añadir/actualizar el perfil también en `STORAGE_KEYS.pacientes` (`upsertPatient` con `withLock`) para que registrar un 2.º niño nunca se pierda al cambiar en `ValeriaPatientSelectScreen`.
   - Añadir botón atrás consistente (`ScreenHeader` o cabecera compacta con `navigation.goBack()`).
3. **Gallego acoplado (`src/valeriaUiLang.ts:123`):**
   - Añadir `gl: 'gl'` a `LOCALE_OF_UI_LANG` y comprobar la transición `es ↔ gl ↔ en ↔ ca` con `scripts/check-voice-locale-sync.js`.
4. **Cifrado y tope de logs clínicos (`src/ValeriaMinimalPairsScreen.tsx`, `src/ValeriaSemanticExpansionScreen.tsx`):**
   - Migrar `STORAGE_KEYS.paresMinimos` y `STORAGE_KEYS.expansionSemantica` a `readEncryptedJSON` / `writeEncryptedJSON` (migración transparente desde texto plano si existen) y limitar ambos historiales a las últimas 500 entradas.
5. **Bugs en Expansión Semántica y cadenas hardcoded:**
   - Incluir `bank.categories` en `TOTAL_ACTIVITIES` y `activeCount` (`ValeriaSemanticExpansionScreen.tsx:384-389`).
   - Corregir `kindLbl` (`l. 643`) para `'category'`.
   - Añadir `useActiveTimeMonitor(true)` en `ValeriaSemanticExpansionScreen` y `SensoryExerciseScreen`.
   - Mover al catálogo i18n (`es/gl/en/ca`) los literales hardcoded de `ValeriaMinimalPairsScreen.tsx:818`, `ValeriaSemanticExpansionScreen.tsx:895`, `ValeriaQRCode.tsx:19` y `valeriaVoice.ts:1095-1143`.
6. **Resultados por perfil sin datos ficticios (`src/ValeriaPatientResultsDashboardScreen.tsx`):**
   - Filtrar `sesiones` por el `pid` del perfil activo (manteniendo visibles las entradas legadas sin `pid` cuando solo hay un perfil).
   - Sustituir `historialDefecto` (5 sesiones inventadas) por un estado vacío claro con botón para abrir la primera actividad; añadir tarjetas resumen de Sensorial, Escritura y último Test de Ling.
7. **Validación:** añadir comprobaciones en `scripts/check-crypto.js`, `scripts/check-frank-errors.js` y tests unitarios en `scripts/test-core-logic.js` usando `node --test`, más capturas a 320 y 390 px de todo el flujo tocado (R52).

## P2 · Pizarra Mágica direccional y juegos completos en Aventuras con Lúa (B3, B7)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Pizarra Mágica (`src/ValeriaWritingCanvas.tsx`, `src/ValeriaWritingExerciseScreen.tsx`, `src/valeriaWritingBank.ts`):**
   - Reemplazar el `Set` desordenado en `checkWaypoints` por validación **secuencial por orden** (tolerando avance progresivo con margen infantil de 1 waypoint saltado pero rechazando el trazo invertido de fin a inicio) y acumular todos los waypoints tocados en la misma pasada sin sobrescribir el estado.
   - Reducir re-renders en `onPanResponderMove` (muestreo por distancia mínima ≥ 3 px y ref mutable con repintado acotado) y usar `useWindowDimensions()` en lugar de `Dimensions.get('window')`.
   - Exponer botón visible **«Deshacer»** en la barra de herramientas, mover `onStrokeChange` fuera del updater `setStrokes`, limpiar `evaluationResult` al cambiar de pestaña y registrar la sesión en `appendSessionHistory`.
   - Traducir títulos y consignas de `WRITING_EXERCISES` a `es/gl/en/ca`.
2. **Aventuras con Lúa (`src/AventurasLua/Screens/*`):**
   - Corregir el doble `paddingTop: insets.top` en `LuaAssessmentPlayerScreen`, `LuaStoryViewerScreen`, `LuaSongPlayerScreen`, `LuaGamePlayerScreen` y `ValeriaLuaScreen`.
   - Implementar lógica completa en `LuaGamePlayerScreen`: emparejamiento real en `memory` (voltear 2 cartas, celebrar pareja o girar de nuevo tras 900 ms sin castigo, detección de tablero completo), validación no punitiva en `odd_one_out`, `sorting` y `sequence`, y locución real de `praisePhrase()`.
   - Persistir el resumen de `LuaAssessmentPlayerScreen` en almacenamiento cifrado por perfil y eliminar el import huérfano `LuaRhythmBar`.
3. **Capturas de web:** verificar Pizarra Mágica y Memorama a 320 px y 390 px.

## P3 · Calidad de voz en CI, higiene técnica y cumplimiento legal (B8, B9)

**Dónde corre:** contenedor local (edición de scripts/workflows/HTML y gates); **GitHub Actions** (`voice-assets.yml` y `android.yml`) para recalibración de audios y builds.

1. **Higiene React y código muerto:**
   - Corregir efectos secundarios dentro del updater `setElapsedSec` en `SensoryExerciseScreen.tsx:181-189`.
   - Añadir cleanup `.stop()` a los `Animated.loop` en `ValeriaWelcomeScreen.tsx` y `ValeriaCreditsScreen.tsx`, y respetar `AccessibilityInfo.isReduceMotionEnabled()`.
   - Añadir `BackHandler` para la navegación interna de `ValeriaAcademyScreen.tsx`.
   - Corregir el estado inicial de `adultOpen` (`ValeriaExercisePlayerScreen.tsx:435`) y usar `useWindowDimensions()`.
   - Resetear `failed` en `ValeriaQRCode.tsx` al cambiar `value`.
   - Retirar `toast` muerto en 5 pantallas y archivos huérfanos verificados (`src/valeriaQR.ts`, `src/AventurasLua/LuaRhythmBar.tsx` si no se reutiliza).
2. **CI más blindado (`.github/workflows/android.yml`):**
   - Añadir `node scripts/check-frank-errors.js` y `node --test scripts/test-core-logic.js` a `android.yml` (tiempo añadido < 5 s).
3. **Calidad de manifiestos de voz (`scripts/generate-voice-assets.py`, `.github/workflows/voice-assets.yml`):**
   - Revisar la compresión/ganancia en `generate-voice-assets.py` para los casos extremos que fallan `check-voice-assets-quality.js` (especialmente `ca` mediana −19,5 LUFS y los audios < −21 LUFS) y **lanzar `.github/workflows/voice-assets.yml` en GitHub Actions** (nunca en local) sobre la rama para dejar `node scripts/check-voice-assets-quality.js` en 0 errores y añadirlo como gate en `android.yml`.
4. **Higiene documental/legal (`site/index.html`, `docs/play-console-seguridad-datos.md`, `docs/manual-cobertura.md`):**
   - Corregir `site/index.html:26` (quitar referencia obsoleta a «tu cuenta profesional» y armonizar línea 31 con cero recogida de datos).
   - Añadir Modo Aula y Cartera del Profesional a `docs/play-console-seguridad-datos.md` y las rutas de Cartera a `docs/manual-cobertura.md`.

## P4 · Modo Aula v2 para Docentes: apoyos efectivos, plantillas y continuidad (D1, D2, D3)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Contexto activo de apoyos por turno (`src/ValeriaAula/aulaSession.ts`, `AulaSesionScreen.tsx`):**
   - Guardar en memoria los `apoyos` del alumno del turno activo (`getActiveAulaSupports()`), no la unión ciega del grupo.
   - En `ValeriaExercisePlayerScreen`, `ValeriaMinimalPairsScreen` y `ValeriaSemanticExpansionScreen`: cuando `respuesta_senalar` está activo, priorizar modo visual/toque sin forzar ASR; cuando `pantalla_simple` está activo, ocultar `ValeriaAdultChaosPanel` y distractor; cuando `pictogramas` está activo, mantener visibles las ayudas visuales. Sin impacto cuando no hay sesión de aula activa.
2. **Productividad docente (`src/ValeriaAula/AulaPlanScreen.tsx`, `AulaHubScreen.tsx`):**
   - Añadir 4 plantillas rápidas de sesión de 1 toque + botón «Duplicar a otro día».
   - Activar filtro por `grupo` en la lista de alumnos y selector rápido de asistencia del día al arrancar sesión.
3. **Informe HTML del aula + puente Aula → Casa (`src/ValeriaAula/AulaInformeScreen.tsx`):**
   - Generar informe HTML autocontenido (patrón P6, sin librerías) con curva de ayudas por alumno (solo alias) y botón «Compartir sugerencia para casa».
4. **Gate:** ampliar `scripts/check-aula.js` para verificar `getActiveAulaSupports()`, plantillas y exportación HTML sin campos PII.

## P5 · Aulas Especiales y Cédulas / Cápsulas Especiales: CAA rápido y Modo Calma global (E1, E2, E4)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Modo Calma / Baja Estimulación global (`src/valeriaCalmMode.ts`):**
   - Store cifrado/reactivo (`useSyncExternalStore`) con interruptor en `ValeriaSettingsScreen` y vinculación automática al apoyo `pantalla_simple`/`sin_ruido` en Modo Aula.
   - Conecta `Celebration.tsx` (desactiva confeti), `LuaCheer.tsx` (gesto sereno sin salto brusco), `motion.tsx` (reduce duración/escala), `ValeriaAdultChaosPanel` (ruido y distractor apagados por defecto) y `steam/profiles.ts` (`calmReactions`).
2. **Tablero CAA rápido (`src/ui/QuickCaaSheet.tsx`):**
   - Hoja inferior ligera accesible desde un botón discreto en cabecera/sesión de Aula (y opcional en Ajustes para familias) con 8 tarjetas pictográficas propias (`ValeriaPixelArt.ts`, colores Fitzgerald): *Pausa, Otra vez, Ayuda, Agua/baño, Terminé, Mucho ruido, Sí, No*, con locución opcional.
3. **Apoyo de acceso motor (`acceso_motor` en `aulaTypes.ts` y `ValeriaSettingsScreen`):**
   - Añade debounce anti-rebote configurable (0 / 350 / 550 ms) en tiles de respuesta (`ReactiveTile.tsx`) y fuerza toque único prolongado en `DoubleSeal` sin exigir dos dedos simultáneos.
4. **Capturas de web:** comprobar `QuickCaaSheet` y Modo Calma a 320 px y 390 px en `es` y `en`.

## P6 · Cédulas / Cápsulas Especiales de anticipación e historias sociales visuales (E3)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Catálogo de cédulas visuales (`src/ValeriaAula/aulaCedulas.ts`):**
   - 6 historias sociales / cédulas de anticipación listas en `es/gl/en/ca`: (1) *Ponerse el audífono o implante*, (2) *Ir al logopeda*, (3) *Esperar mi turno*, (4) *Cambio de actividad*, (5) *Cuando hay un sonido fuerte*, (6) *Hacer un descanso y volver*.
   - Cada cédula tiene 4–6 pasos con pictograma propio (`ValeriaPixelArt.ts`), frase corta en primera persona para el niño, nota breve para el adulto y temporizador visual opcional.
2. **Reproductor y editor ligero (`src/ValeriaAula/AulaCedulasScreen.tsx`):**
   - Modo paso a paso con barra visual de progreso y check de confirmación, accesible desde Modo Aula y desde la sección TEA/Academy para familias.
   - Permite crear o adaptar cédulas propias del aula (guardadas cifradas en `@valeria_aula_cedulas`, sin campos PII).
3. **Verificación:** comprobar `scripts/check-regulatory-vocabulary.js` y `scripts/test-challenger-final-ca-integration.js` en verde.

## P7 · Cartera del Logopeda v2: plantillas, dificultades en informe y puente con el Aula (L1, L2, L3, L4)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Plantillas de pauta (`src/valeriaCartera.ts`, `src/ValeriaCartera/CarteraPacienteScreen.tsx`):**
   - 5 plantillas iniciales listas + posibilidad de guardar/eliminar plantillas propias cifradas en `@valeria_cartera_plantillas`.
2. **Resumen compacto en `VALERIA-INFORME1:` + informe HTML desde Cartera (`src/valeriaCarteraCodec.ts`, `CarteraPacienteScreen.tsx`):**
   - Añadir campo opcional retrocompatible `top` (hasta 3 contrastes/bloques con más intentos de ayuda) y `ling` (resumen compacto del último Test de Ling), omitiéndolos automáticamente si el sobre supera `MAX_QR_CHARS` (950).
   - Añadir botón **«Informe HTML»** en `CarteraPacienteScreen` con gráfico textual/SVG autocontenido de adherencia, notas y próxima revisión.
3. **Notas de consulta en Cartera y puente Logopeda → Aula (`AulaPlanScreen.tsx`):**
   - Añadir notas privadas de seguimiento en la ficha de Cartera (cifradas, solo alias/edad, sin datos clínicos prohibidos).
   - Permitir en `AulaPlanScreen` importar las áreas recomendadas de un `VALERIA-PASE1:` como plantilla de rutina del alumno (descartando cualquier metadato personal).
4. **Gate:** ampliar `scripts/check-cartera.js` con pruebas de ida y vuelta de `INFORME1` ampliado, límite de 950 chars, plantillas y conversión `PASE1 → rutina de aula`.

## P8 · Práctica en Casa v2: «Rutina de hoy», micro-retos cotidianos, Voz de casa y fichas imprimibles (C1, C2, C3, C4)

**Dónde corre:** contenedor local (edición, gates y capturas de web); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **«Práctica de hoy (5–10 min)» (`src/ValeriaCartera/EstaSemanaCard.tsx`, `src/ValeriaHomeRoutineScreen.tsx`):**
   - Añadir botón directo en `EstaSemanaCard` (y tarjeta ligera para familias sin pase, sugerida por banda de edad) que encadena 2–3 actividades pendientes con pausa TPR breve, manteniendo intactos todos los bloques del Hub (S4).
2. **Micro-retos de vida cotidiana sin pantalla (`src/valeriaHomeMicroChallenges.ts`, integrado en Hub/Academy):**
   - 24 tarjetas de 3 minutos para momentos diarios (baño, merienda, paseo, cuento, juego libre) en `es/gl/en/ca`, con objetivo en 1 frase (R28), «Qué decir», «Qué evitar» y registro «Hecho hoy» cifrado que suma a la constancia semanal.
3. **Extensión de «Voz de casa» (`src/ValeriaExercisePlayerScreen.tsx`, `src/AventurasLua/Screens/LuaStoryViewerScreen.tsx`):**
   - Reutilizar `ValeriaCaregiverVoiceCard` y `playHomeOrFallback` en los bloques de vocabulario del reproductor principal y en palabras clave de los cuentos de Lúa.
4. **Fichas imprimibles HTML para mesa (`src/valeriaPrintSheets.ts`):**
   - Exportar mediante `Share.share` / archivo HTML autocontenido (cero librerías nuevas) fichas imprimibles en A4: memorama y secuencias de `Aventuras con Lúa` y pautas Montessori de `Pizarra Mágica` (`b/d`, `p/q`).

## P9 · Limpieza estructural de pantallas grandes y suite de pruebas unitarias (B9)

**Dónde corre:** contenedor local (edición y ejecución de pruebas/gates); compilación APK/AAB solo en **GitHub Actions** (`android.yml`).

1. **Extracción sin cambiar UX:**
   - Unificar `createSpeakChainer` en un módulo compartido (`src/valeriaSpeakChainer.ts`) usado por `ValeriaMinimalPairsScreen` y `ValeriaSemanticExpansionScreen`.
   - Extraer `ValeriaProPin.tsx` para eliminar el SHA-256 duplicado y usar únicamente `@noble/hashes` vía `valeriaCrypto.ts`.
   - Dividir `ValeriaExercisePlayerScreen.tsx` (2 059 LOC) en subcomponentes de etapa por familia (Audición, Lenguaje, TEA, Dislexia) sin alterar el comportamiento ni estilos.
2. **Pruebas unitarias (`scripts/test-core-logic.js` con `node --test`):**
   - Cobertura de `matchTarget`/`matchPair`/`matchExpected`, validación direccional de `ValeriaWritingCanvas`, multi-perfil en `valeriaPatients`, `LOCALE_OF_UI_LANG`, `valeriaCarteraCodec`, `valeriaGamification` y `aulaSession`.
3. **Verificación de `docs/capture-screenshots.js`:**
   - Actualizar el selector de escenarios de Vocabulario que hoy detiene la captura tras el paso 09.

## P10 · Integración documental (R43), Manual v18 y build completo de publicación

**Dónde corre:** contenedor local (edición de `README.md`, `docs/manual-casos-de-uso.html`, capturas web y PDF/DOCX); **GitHub Actions** (`voice-assets.yml` si hubo nuevas locuciones + `android.yml` vía `workflow_dispatch`) para el APK y el AAB de publicación.

1. Integrar racionalmente (sin duplicaciones, mismo registro de «usted», R43) todas las novedades aprobadas en `README.md`, `docs/manual-casos-de-uso.html` (capítulos afectados, privacidad y problemas), `docs/Valeria-Manual-Casos-de-Uso.pdf` (revisando hoja de contactos para evitar páginas medio vacías, R40), `docs/Valeria-Manual-Casos-de-Uso.docx` y `site/privacidad.html` / `site/privacy.html` si cambia algún almacén local.
2. Ejecutar todos los gates de §5 sin excluir ninguno (R38).
3. Lanzar `workflow_dispatch` de `.github/workflows/android.yml` sobre la rama y verificar ambos artefactos (`android-apk` y `android-aab`) en verde antes de entregar a Frank el número de run y el informe `docs/ENTREGA-MEJORAS-2026-12-04.md`.

---

## 5. Verificación obligatoria antes de dar cualquier tanda por terminada

```bash
npm ci
grep -oP '(?<=run: )node scripts/\S+(?: --\S+)?' .github/workflows/android.yml |
  while read -r cmd; do $cmd >/dev/null 2>&1 || echo "FALLA: $cmd"; done
npm run typecheck
node scripts/check-frank-errors.js
node scripts/check-voice-assets-quality.js
```

*(Además: capturas de web a 320 px y 390 px en `es` y `en` para toda pantalla nueva o modificada, y `workflow_dispatch` completo en verde en `android.yml` antes de mergear a `main`.)*

---

## 6. Acciones que solo puede hacer Frank (fuera del alcance del código)

1. **Google Play Console — Seguridad de los datos:** retirar el campo de Número de Historia Clínica (NHC) ya eliminado del código y comprobar la lista de países (Brasil / Play Age Signals).
2. **Revisión legal de los 2 avisos públicos:** `site/privacidad.html` y `site/privacy.html` (líneas 85 y 136) muestran todavía el texto literal `pendiente de revisión legal` en Play Age Signals y Voz de casa.
3. **Validación en dispositivo Android físico:** probar RA en mesa (`ValeriaArSceneActivity` + ARCore/Filament), cámara QR, micrófono de Voz de casa, notificaciones locales y el banco físico de marcadores D2 (`docs/banco-d2/PROTOCOLO-BANCO-D2.md`) para la fase B de RA.
4. **Decisión sobre las 18 frases naturales de Escritura** listadas en `docs/ENTREGA-ANTIGRAVITY-2026-11.md` §2 y sobre el enlace a entidad de LSE (CNSE / asociación local) en `plan-mejoras-acopros-logopedas.json`.
