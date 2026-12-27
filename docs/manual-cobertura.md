# Cobertura del manual

Qué capítulo de [`manual-casos-de-uso.html`](manual-casos-de-uso.html) explica cada pantalla y qué captura de `docs/screenshots/` la enseña.
Las capturas salen todas de `node docs/capture-screenshots.js`, menos las `54-*` (modelo en tres dimensiones de los sets, dibujado en un ordenador) y `lua-panel-240` (`node scripts/build-lua-faces.js`).

## Pantallas

| Ruta | Capítulo | Capturas |
| --- | --- | --- |
| `Welcome` | 1 · Las tres formas | `inicio-bienvenida` |
| `Credits` | 2 · Crear el perfil del niño | Solo texto |
| `LuaInfo` | 1 y 2 | Solo texto |
| `PatientSelect` | 3 · Volver a un perfil | `inicio-perfiles` |
| `FichaRegistro` | 2 · Crear el perfil del niño | `inicio-ficha` |
| Pestaña `Academy` | 2 · Ver una cápsula | `academy-inicio` |
| Pestaña `ExerciseSelection` | 3 · Rutina y premios; 4 | `ejercicios-inicio`, `ejercicios-habla`, `ejercicios-lectura`, `premios-insignias`, `premios-nivel`, `premios-armario`, `seguimiento-esta-semana` |
| Pestaña `Settings` | 8 · Ajustes, idiomas y voces | `ajustes-voz`, `ajustes-idioma`, `ajustes-accesibilidad` |
| `BlockList` | 3 · Hacer una sesión; 6 · Elegir qué se practica | `atencion-lista`, `profesional-elegir` |
| `LingTest` | 3 · Comprobar el audífono | `ling-sonidos` |
| `ExercisePlayer` | 3 · Hacer una sesión | `ejercicio-pasos`, `ejercicio-estrellas`, `ejercicio-final` |
| `HomeRoutine` | 3 · Rutina de hoy; Jugar sin pantalla | `casa-rutina`, `casa-micro-retos`, `casa-fichas` |
| `MinimalPairs` | 4 · Pares de sonidos; 6 · Subir el reto | `pares-turno`, `pares-acierto`, `panel-adulto` |
| `SemanticExpansion` | 4 · Vocabulario | `vocabulario-juego` |
| `ArLauncher` | 4 · Realidad Aumentada | `ra-catalogo` |
| `Academy` | 2 · Ver una cápsula; 7 · Formarse | `academy-capsula` |
| `SensoryBlockList` | 4 · Adaptación a sonidos | Solo texto |
| `SensoryExercise` | 4 · Adaptación a sonidos | `sonidos-preparar`, `sonidos-boton` |
| `Writing` | 4 · Grafomotricidad | `grafomotricidad-letra` |
| `Results` | 3 · Ver cómo va | `resultados-evolucion` |
| `FollowUp` | 5; 6 · Trabajar sin cartera | `seguimiento-aceptar`, `seguimiento-esta-semana`, `seguimiento-frecuencia`, `seguimiento-informe`, `seguimiento-otros-centros`, `seguimiento-profesionales`, `seguimiento-semanas` |
| `Cartera` | 6 · La cartera | `cartera-acceso`, `cartera-lista`, `cartera-anadir` |
| `CarteraPaciente` | 6 · La cartera | `cartera-perfil`, `cartera-pauta`, `cartera-nota`, `cartera-pase`, `cartera-grafico` |
| `AventurasLuaHub` | 4 · Aventuras con Lúa | `lua-edades` |
| `LuaAssessmentPlayer` | 4 · Aventuras con Lúa | `lua-ejercicio`, `lua-registro-adulto` |
| `LuaStoryViewer` | 4 · Aventuras con Lúa | `lua-cuento` |
| `LuaSongPlayer` | 4 · Aventuras con Lúa | Solo texto |
| `LuaFreeDraw` (dibujar al acabar un cuento) | 4 · Aventuras con Lúa | Solo texto |
| `LuaGamePlayer` | 4 · Aventuras con Lúa | `lua-juego` |
| `SteamWorlds` | 4 · Construye con Lúa | `retos-mundos` |
| `SteamWorld` | 4 · Construye con Lúa | `retos-edades` |
| `SteamChallenge` | 4 · Construye con Lúa | `retos-pasos` |
| `SteamLuaSolo` | 4 · Realidad Aumentada | `53-ra-lua-mesa` |
| `ArCatalog` | 4 · Realidad Aumentada | `ra-catalogo` |
| `ArActivity` | 4 · Realidad Aumentada | `51-ra-set-mesa`, `54-ra-modelo-S1-paso1`, `54-ra-modelo-S1-paso3`, `54-ra-modelo-S3-paso3` |
| `AulaPin` | 7 · Entrar al aula | `aula-registro` |
| `AulaHub` | 7 · Entrar al aula | `aula-inicio` |
| `AulaAlumno` | 7 · Dar de alta | `aula-alumno`, `aula-apoyos` |
| `AulaPlan` | 7 · Preparar la sesión | `aula-plan`, `aula-plan-modo` |
| `AulaSesion` | 7 · Durante la clase | `aula-turno`, `aula-turno-espera`, `aula-registro-turno`, `aula-controles`, `aula-pizarra`, `aula-autonomo` |
| `AulaCedulas` | 7 · Anticipar y jugar sin tableta | `aula-cedulas` |
| `AulaMicroRetos` | 7 · Anticipar y jugar sin tableta | `aula-micro-retos` |
| `AulaSeguimiento` | 7 · Después de la clase | `aula-seguimiento-alumno`, `aula-seguimiento-grupo`, `aula-nota-casa` |
| `AulaInforme` | 7 · Después de la clase | `aula-informe` |
| `Objetivos` | 7 · Elegir un objetivo; 6 · Objetivo compartido | `objetivos-elegir`, `objetivos-puerta`, `objetivos-cartera` |
| `ObjetivoDetalle` | 7 · Elegir un objetivo | `objetivos-detalle` |
| `ObjetivoApuntar` | 7 · Apuntar un objetivo | `objetivos-apuntar` |
| `ObjetivoCompartir` | 7 · Contárselo a la familia | `objetivos-codigo` |
| `ObjetivosCasa` | 3 · El objetivo de la semana; 7 | `objetivos-casa`, `objetivos-casa-llega` |

## Ventanas y avisos

| Qué | Capítulo | Capturas |
| --- | --- | --- |
| Teclado del PIN profesional | 6 · Elegir qué ejercicios se practican | `profesional-pin` |
| Voz de casa | 8 · Que el niño oiga su voz | `voz-de-casa` |
| Auditoría del banco de voz | 8 · Revisar las voces | `voz-auditoria` |
| Caras de Lúa en el robot | Anexo B | `lua-panel-240` |
| Comprobación de edad de Google Play | 9 · Privacidad | Solo sale en Android |
| Aviso «Algo no ha salido como esperábamos» | 10 · Si algo va mal | Solo texto |
| Cámara que lee los códigos QR | 5 y 6 | Solo sale en Android |
| Cámara de Realidad Aumentada | 4 · Realidad Aumentada | Solo sale en Android |
| Recordatorios del teléfono | 3 · Poner recordatorios | Solo sale en Android |
