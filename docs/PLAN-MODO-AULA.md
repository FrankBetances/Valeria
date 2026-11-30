# Plan de trabajo · Modo Aula + ficha sin NHC + tarjetas de voz (29/11/2026)

Estado: **plan, sin código**. Nada de esto está en la app todavía.

## Criterio aprobado por Frank (F5)

- **A quién va:** maestros de educación especial (PT/AL, aulas TEA y aulas específicas).
- **Tono:** profesional. Lúa acompaña y modera, sin infantilizar la parte del adulto.
- **Qué no se toca:** los módulos de las familias. Se reutilizan tal cual; no cambia lo que ve una familia.

## Hechos de partida (leídos en el código hoy)

| Hecho | Dónde | Consecuencia para el aula |
| --- | --- | --- |
| El historial de sesiones es **uno por aparato**, sin `pid` | `valeriaPatients.ts:190-198`, `ValeriaExercisePlayerScreen.tsx:690` (también Pares y Expansión) | Con 6 alumnos en una tableta se mezclarían sus resultados. Hay que etiquetar cada sesión con el `pid` del alumno activo |
| XP, racha e insignias son **uno por aparato** | `valeriaGamification.ts:114/206` (`@valeria_juego`) | Cada alumno necesita su propia insignia y nivel |
| La lista multi-paciente y el `pid` aleatorio de 128 bits ya existen | `valeriaPatients.ts:143-185` | Un alumno = un perfil con `pid`; no se inventa otro modelo |
| El candado del adulto con PIN ya existe | `ValeriaProPin.tsx`, `valeriaFollowUp.ts:331` | Sirve para que el alumno no salga del rincón autónomo |
| Hay pautas, notas y vínculos por QR firmados entre profesional y familia | `valeriaFollowUp.ts` (`VALERIA-PAUTA2`, `VALERIA-VINCULO1`) | Puente aula → casa sin servidor |
| Contenido existente | TEA 6, Lenguaje 7, Dislexia 6, Audición 19, Pares, Expansión, Sensorial (11 sonidos + ISA), Escritura, Aventuras con Lúa, STEAM, RA | El aula **no escribe ejercicios nuevos**: los organiza y registra |
| Academy tiene dominios TEA, dislexia, hipoacusia, dislalias, signos, mitos, lenguaje | `ValeriaAcademy/academyDomains.ts` | Formación del docente con lo que ya hay |

## Paquete A · Quitar el número de historia clínica (aprobado)

1. `ValeriaFichaRegistroScreen.tsx`: fuera el estado `nhc`, el campo, la validación obligatoria y su error; la fecha de nacimiento ocupa la fila entera.
2. Perfiles antiguos: el tipo conserva `nhc?` y la selección de paciente y Resultados lo siguen mostrando **solo si ya existía**. No se borra nada guardado.
3. Textos `ficha.recordNumber*` fuera en es, gl, en y ca.
4. Declaraciones: `site/privacidad.html` y `site/privacy.html` (fila «Ficha del perfil»), `docs/play-console-seguridad-datos.md` §3.2 y `CAMPOS_FICHA` de `scripts/check-data-safety-declaration.js`.
5. **Lo hace Frank:** quitar «número de historia clínica» del formulario de Seguridad de los datos en Play Console. Yo no tengo acceso.

## Paquete B · Tarjetas de variedad de la voz (aprobado, R41)

1. `ValeriaVoiceUI.tsx` `vqLangBtn`: etiqueta en columna con «beta» debajo; el texto con `flexShrink: 1`, máximo 2 líneas y centrado; la rejilla sigue pareja (3 columnas, que pasan a 2 por debajo de 360 px de ancho útil).
2. Se comprueba con la etiqueta más larga de los 4 idiomas («Dominican Spanish», «English (US)» + beta) a 320 y 390 px.
3. Comprobación R41 en `scripts/check-frank-errors.js`.

## Paquete C · Modo Aula

**Tesis:** un docente de aula especial no necesita más ejercicios; necesita **organizar una sesión para varios alumnos distintos, anticipársela con apoyo visual, registrar qué ayuda necesitó cada uno y ver cómo esa ayuda se retira con el tiempo**. Eso es lo que el aula añade sobre lo que ya existe.

**Base de evidencia** (dato por verificar con enlace antes de ponerlo en la app): el informe NCAEP 2020 (Steinbrenner et al., UNC) incluye entre sus prácticas basadas en la evidencia para autismo los apoyos visuales, las ayudas (*prompting*), la demora de tiempo y el refuerzo. El registro de ayudas de C4 sigue la jerarquía clásica: física, modelado, gestual, verbal y visual.

### C1 · Entrada y aula

- Bienvenida → «Soy docente» → **Hub del aula**. La activación pide un PIN de docente (el mismo `ProPin`), y desde ahí la app arranca en el aula.
- Hub: cabecera con Lúa (R29: ≤ 30 % del alto), «Sesión de hoy» como primera acción, rejilla de alumnos y accesos a Plan, Seguimiento y Formación.

### C2 · Alumnos sin datos de salud

- Alta en 10 segundos: **alias + avatar** (pictograma y color del set propio, sin fotos) + idioma de trabajo.
- Opcional, **«Cómo le ayuda trabajar»**: necesita pictogramas, tiempo de espera largo, sin ruido de fondo o respuesta por señalar. Es configuración pedagógica, no un diagnóstico, y ajusta los ejercicios que ya tienen esas opciones.
- Riesgo: hasta un perfil de apoyos puede dejar inferir una discapacidad. Por eso es opcional y local, y se declara en la política. Lo tiene que validar el delegado de protección de datos del centro (dato por verificar; no lo decido yo).

### C3 · Plan de sesión (agenda visual)

- El docente arma una sesión de 3 a 6 pasos con el catálogo existente y la asigna a un alumno, a varios o al grupo. Se puede guardar como **rutina** («lunes de lenguaje») para reutilizarla.
- Los alumnos la ven como una **tira «primero → después»** con el pictograma de cada actividad. Lúa la anuncia y cada paso que termina se tacha.
- **Temporizador visual** de cuánto queda en cada transición, como anticipación, y un **«cambio de plan»** que el docente puede lanzar a mitad de sesión (reutiliza TEA-4).

### C4 · Sesión en el aula, en tres modos

| Modo | Para qué | Pieza nueva |
| --- | --- | --- |
| **Por turnos** | Una tableta para varios alumnos | Lúa anuncia «le toca a [alias]», el progreso y las insignias se guardan en el `pid` de ese alumno y el turno pasa con un toque |
| **Pizarra digital** | Actividad de grupo proyectada | Letra y objetivos grandes, controles del adulto fuera de la vista y refuerzo de grupo (estrellas del aula que suben con la Lúa de todos) |
| **Rincón autónomo** | Un alumno trabaja solo | Salida bloqueada con el PIN del docente; al final, la tira de la agenda se cierra sola |

**Registro rápido del docente** (el corazón del módulo): al terminar cada actividad aparece una hoja de un toque con «Logrado / Con ayuda / No logrado» y, si hubo ayuda, cuál fue (física, modelado, gestual, verbal o visual). No hay que escribir nada y se pueden añadir observaciones por voz o texto.

### C5 · Seguimiento

- **Panel por alumno:** sesiones, actividades y la **curva de ayudas** (cómo se retira la ayuda con el tiempo), que es el dato que de verdad mide la autonomía.
- **Panel de grupo:** qué actividades funcionan con el aula y quién lleva más de una semana sin trabajar un objetivo.
- **Informe exportable** para el equipo (PT/AL, logopeda, orientación) con el exportador y el QR que ya existen. Sin datos clínicos.

### C6 · Puente aula → casa

- El docente puede mandar a la familia, con el **vínculo por QR existente**, la pauta «esta semana trabajamos…», que la familia abre en **sus módulos de siempre**. No hace falta servidor. Su compatibilidad con `PAUTA2` está por verificar leyendo el código.

### C7 · Formación del docente

- Dominio de Academy **«En el aula»** con las cápsulas que ya existen (TEA, dislexia, hipoacusia, signos), ordenadas para el docente. No se escribe contenido clínico nuevo sin fuente.

### C8 · Cambios en código compartido (mínimos y no visibles para las familias)

1. `appendSessionHistory` añade el `pid` del perfil activo a cada entrada. Las familias, con un solo perfil, no notan nada; las entradas antiguas sin `pid` siguen contando para el perfil único.
2. `registerSession` guarda XP e insignias por `pid` **solo** en los perfiles de alumno del aula; la clave `@valeria_juego` de las familias no cambia.
3. Los datos del aula viven en `@valeria_aula_*`, con el mismo cifrado (XChaCha20-Poly1305).

### Pantallas del aula (lista E4)

1. Bienvenida (botón «Soy docente»)
2. Hub del aula
3. Alumnos: alta y edición
4. Plan de sesión y rutinas
5. Sesión: agenda + turnos + registro rápido
6. Modo pizarra
7. Panel del alumno
8. Panel de grupo
9. Informe
10. Academy «En el aula»

## Librerías

Lo que ya está instalado cubre gestos, animación, gráficos (`react-native-gifted-charts`), dibujo (Skia), QR y cifrado. Hay dos candidatas, **sin verificar todavía** en GitHub ni npm (estrellas, licencia y compatibilidad con Expo 58). Se miran antes de usarlas y se enseñan con sus datos:

- **Ordenar la agenda arrastrando:** `react-native-reorderable-list` o `react-native-draggable-flatlist`. Son JS sobre Reanimated y Gesture Handler, sin código nativo nuevo.
- **Informe en PDF:** `expo-print`. Es **nativa**, así que por F1 se pide el «sí» de Frank antes, diciendo cuánto sube el build. Mientras tanto, el informe sale por QR y como texto para compartir con lo que ya existe.

## Orden de ejecución y comprobación

1. Paquetes A y B, con una pasada de gates y capturas de web a 320 y 390 px en 4 idiomas.
2. **Pantalla de muestra del Hub del aula (F4)** en captura → «sí» de Frank.
3. C1 → C8 siguiendo ese patrón, con el gate nuevo `check-aula.js`: el perfil de alumno no tiene campos de salud ni de contacto, todas las pantallas del aula llevan `ScreenHeader` con Lúa, los textos existen en los 4 idiomas y el historial va etiquetado por `pid`.
4. Política de privacidad: nueva sección «Modo aula» (es/en).
5. Manual: capítulo del aula con capturas propias (R24/R25).
6. **Un solo** `workflow_dispatch` sobre la rama al final (R5), con AAB y APK, y se le da a Frank el número de ese run.

## Presupuesto y riesgos

- Frank no ha dado límite. Estimación sin medir: A + B es una tanda corta y C es la parte grande (10 pantallas y 2 cambios compartidos). El avance se avisa al 80 % de lo que diga Frank.
- **Riesgo de datos:** el modo aula convierte al centro en responsable del tratamiento. Por eso solo alias y todo local. Una hoja informativa para el centro queda propuesta, no incluida.
- **Riesgo técnico:** etiquetar el historial por `pid` toca el reproductor de las familias. Lo vigila un gate que compruebe que una familia con un solo perfil ve el mismo historial que antes.
