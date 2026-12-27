<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/valeria-logo-white.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/valeria-logo.png">
  <img src="assets/valeria-logo.png" alt="Valeria+" width="320">
</picture>

### Entiende su lenguaje, practica en casa. Lúa os acompaña

**Aplicación educativa para madres, padres y cuidadores: forma sobre el desarrollo del lenguaje
y la comunicación en la infancia y facilita la práctica en casa, guiada por el profesional.
Con el modo aula, también para docentes de educación especial.**
Funciona sin conexión y sin cuentas.

![Castellano](https://img.shields.io/badge/Castellano-es-C8102E?style=flat-square)
![Galego](https://img.shields.io/badge/Galego-gl-005AA7?style=flat-square)
![Català](https://img.shields.io/badge/Catal%C3%A0-ca-C60B1E?style=flat-square)
![English](https://img.shields.io/badge/English-en-3C3B6E?style=flat-square)
![Sin servidor](https://img.shields.io/badge/servidor-ninguno-2ea44f?style=flat-square)
![Build](https://github.com/FrankBetances/Valeria/actions/workflows/android.yml/badge.svg)

</div>

---

## Qué es y qué no es

**Valeria+ es una aplicación educativa, no un dispositivo médico.** Primero forma al adulto con la
**Academy** (cápsulas breves) y después le da juegos y ejercicios para practicar en casa. El adulto
guía y valida siempre.

**No diagnostica, no evalúa, no trata y no sustituye** a la logopeda, al otorrino ni a ningún otro
profesional. No calcula puntuaciones clínicas. Las notas entre familia y profesional no se analizan
ni generan recomendaciones automáticas. Ante cualquier duda sobre el desarrollo del lenguaje, la aplicación
remite al profesional de referencia.

Pensada también para familias de niñas y niños con hipoacusia o implante coclear, dislalias,
dislexia o TEA. Nombrar la condición sirve para encontrar el contenido; no es una promesa de efecto.

## Quién hace qué

| Persona | Qué hace en la aplicación |
| --- | --- |
| **Familia** | Practica lo que el profesional ha recomendado, ve lo hecho frente a lo recomendado (con la tarjeta «Esta semana te toca» en la pantalla de inicio), le envía su informe de seguimiento y le escribe dudas u observaciones |
| **Profesional** (logopeda, otorrino, atención temprana, docente u otro; con su propio PIN) | Elige qué actividades se practican, lleva su **cartera** de perfiles (solo alias y edad), manda a cada familia un pase con las veces por semana, la revisión y una nota, recibe sus informes de seguimiento y ajusta los retos durante la sesión |
| **Docente** (modo aula; se registra la primera vez y entra con un PIN de 4 cifras, el mismo de su cartera) | Elige un objetivo para cada alumno, prepara sesiones para varios, registra qué ayuda necesitó cada uno y comparte el avance con el equipo y la familia |
| **Otros centros** | Leen el resumen de estimulación en casa, solo si la familia lo autoriza |
| **Lúa**, la gata | Acompaña y celebra en cada módulo; no puntúa ni evalúa |

## Qué hay dentro

| Bloque | Qué se practica |
| --- | --- |
| **Aventuras con Lúa** | Juegos, cuentos, canciones y preguntas por edad. La puerta de entrada |
| **Audición** | Escucha y comprensión, por bandas de edad, con Test de Ling previo si hay audífono o implante |
| **Lenguaje** | Atención conjunta, imitación, comprensión y expresión |
| **TEA** | Rutinas predecibles, espera estructurada y apoyos de comunicación aumentativa |
| **Dislexia** | Conciencia fonológica, acceso léxico, rotaciones entre b y d y entre p y q |
| **Pares mínimos** | Pares de palabras casi iguales, con veredicto del adulto |
| **Expansión semántica** | Vocabulario con imagen, voz y acción |
| **Integración sensorial auditiva** | Exposición sonora graduada que configura el adulto; parar nunca resta |
| **Pizarra Mágica** | Trazos guiados |
| **Construye con Lúa** | Quince mundos, uno por set (S0 a S14), con cinco retos por edad de 0 a 6 años sacados de la ficha de cada set |
| **Realidad Aumentada** | Los quince sets de Construye con Lúa sobre la mesa: la cámara reconoce el set, sus piezas y a Lúa por sus marcas ([hoja para imprimir](docs/marcas-ra/marcas-lua-v6-y-sets.pdf)); el adulto siempre puede confirmar con un toque |

### Seguimiento entre consultas y coordinación AT ↔ Familia ↔ Aula

El seguimiento funciona en los dos sentidos y sin servidor: del profesional a la familia va el **pase de consulta** y de la familia al profesional, el **informe de seguimiento**, ambos cifrados (`XChaCha20-Poly1305`) y firmados (`Ed25519`) para un vínculo creado una sola vez. Además, los códigos compactos **`VALERIA-APOYOS1`** y **`VALERIA-AULA1`** llevan únicamente configuraciones de apoyos o recuentos agregados con **cero datos personales** y **una suma de comprobación SHA-256 que detecta si el código llega alterado** (sin cifrado ni vínculo previo). El formato está documentado en [docs/formato-codigos-valeria.md](docs/formato-codigos-valeria.md).

- **Cartera del profesional** («Soy profesional · Cartera» en la Bienvenida, con el PIN profesional): un aparato, perfiles sin límite, de cada uno solo el alias y la edad. Incluye **10 plantillas de pauta que se aplican con un toque** (**5 base** y **5 de coordinación entre Atención Temprana y Educación**: *AT 0–2 · Comunicación temprana*, *Transición 2–3 · Escuela Infantil*, *Infantil 3–6 · Apoyo AL/PT*, *Hipoacusia / Implante en aula* y *TEA · Rutinas y apoyos visuales*), más plantillas propias cifradas, ámbitos por módulo (Casa, Aula o Ambos), **notas privadas de consulta** cifradas en el propio dispositivo y exportación directa de **informe HTML** desde la cartera.
- **Pase de consulta y apoyos portables (`VALERIA-PASE1:` y `VALERIA-APOYOS1:`):** un `VALERIA-PASE1:` lleva frecuencias por ámbito (Casa, Aula o Ambos), revisión, nota (hasta 300 caracteres) y, opcionalmente, los apoyos sensoriales y de acceso, jerarquía de andamiaje, estrategia de calma y cédulas. Requiere el mismo aparato o vínculo `VALERIA-VINCULO1:`; para enviar solo los apoyos a una tableta escolar independiente sin vínculo previo se usa el código compacto **`VALERIA-APOYOS1:`** (sin datos personales y con suma de comprobación SHA-256).
- **Retorno de aula sin vínculo y vista Casa frente a Aula (`VALERIA-AULA1:` y `VALERIA-INFORME1:`):** la familia puede importar desde Seguimiento un código `VALERIA-AULA1:` emitido por el docente (tras confirmación explícita y sin duplicados). Si lo autoriza de forma opcional, se adjunta de manera compacta al informe `VALERIA-INFORME1:` (con omisión automática y aviso visible si supera el tope de 950 caracteres del QR, para poder enviarlo aparte) y la Cartera muestra la comparativa **Casa frente a Aula**.
- **Frecuencia recomendada por varios profesionales:** el profesional fija las sesiones por semana de las 12 áreas; si intervienen distintos profesionales para Casa y para Aula, cada pase actualiza solo sus ámbitos sin sobrescribir las áreas del otro. También siguen disponibles las pautas firmadas `VALERIA-PAUTA2:`.
- **Hecho frente a recomendado:** cada sesión terminada se registra sola; la pantalla lo muestra esta semana y en las ocho últimas, y los recordatorios diarios enlazan directamente con las áreas pendientes.
- **Notas y vínculo cifrados entre aparatos:** en consulta, familia y profesional se vinculan con `VALERIA-VINCULO1:`; las notas (`VALERIA-NOTA2:`) y acuses de lectura (`VALERIA-LEIDO2:`) viajan cifrados y firmados. Canal asíncrono, sin análisis clínico ni urgencias.
- **Otros centros, lengua dual e informe y hoja A4 de transición:** bajo consentimiento explícito y revocable, la familia puede compartir el resumen corto (en QR o en texto), el informe HTML de consulta o la **Hoja imprimible A4 «Transición y Apoyos (Casa ↔ Escuela)»** (con lengua habitual en casa, campo informativo opcional de lengua de escolarización, apoyos activos, resumen de práctica, recordatorio de comprobación de dispositivo auditivo y una cédula «Primero → Después» recortable; excluye notas familiares salvo confirmación expresa). La hoja se abre en el diálogo de impresión de Android (`expo-print`), desde el que se imprime o se guarda como PDF.
- **Copia cifrada de perfil (`.valeria`):** exportación e importación local protegida por frase secreta para cambiar de dispositivo sin nube (conserva ficha, lengua de escolarización, apoyos del perfil, resúmenes de aula importados, pautas, historial y notas; sin claves de profesionales).
- **Un PIN por profesional:** el mismo abre la edición profesional, Seguimiento y la cartera; sin PIN maestro y con bloqueo progresivo tras intentos fallidos. En modo familia solo se ve lo recomendado.

### Objetivos compartidos entre la consulta, el aula y la casa

Un mismo objetivo pequeño para los tres sitios, con ejercicios que ya están en la aplicación y sin escribir informes.

- **Cuarenta y cinco objetivos en ocho puertas:** pedir y decir, jugar y convivir, entender, palabras, frases y contar, escuchar, camino a leer, calma y cambios. Cada uno dice en qué se nota, tiene tres escalones y trae ejercicios de la aplicación, una idea de clase y otra de casa sin pantalla. En castellano, galego, català e English.
- **En el aula:** se elige el objetivo, **«Preparar la sesión»** monta el plan y se apunta con un toque. Lúa propone subir, bajar o seguir igual a partir de lo apuntado; decide siempre el adulto.
- **En casa:** la familia ve una idea al día con tres gestos (muestro, espero, amplío), marca cómo fue y puede decir que no le encaja.
- **El código `VALERIA-OBJETIVO1:`** lleva el objetivo a casa y trae de vuelta cómo fue, sin nombres y sin servidor. También se imprime en una hoja A4 en el idioma de la familia.

### Práctica en casa y rutinas sin pantalla

- **Rutina de hoy (de 5 a 10 minutos):** desde «Esta semana te toca» o desde el acceso familiar de la pantalla de inicio se encadenan de 2 a 3 actividades pendientes con una cápsula TPR intermedia.
- **Micro-retos cotidianos sin pantalla:** 24 tarjetas de 3 minutos para baño, merienda, paseo, cuento y juego libre (en castellano, galego, català e English), con registro cifrado en el aparato de la constancia semanal.
- **Voz de casa ampliada y fichas imprimibles A4:** el cuidador puede grabar palabras modelo también para el vocabulario del reproductor y los cuentos de Lúa, e imprimir o compartir desde el móvil fichas A4 de memorama, secuencias visuales y pautas Montessori (b y d, p y q).

### Modo aula

Para maestras y maestros de educación especial (PT, AL, aula TEA o específica) que trabajan con varios alumnos en un mismo aparato. Usa los mismos ejercicios de la aplicación y añade lo que pide un aula:

- **Alumnos con alias y 7 apoyos portables:** sin nombre real ni datos de salud; cada uno con su avatar, su lengua de trabajo (se aplica a sus ejercicios y a la voz de Lúa) y 7 apoyos (pictogramas, espera larga, sin ruido, respuesta señalando, pantalla simple, **Modo Calma** y **Acceso Motor**), importables y exportables en un toque mediante **`VALERIA-APOYOS1:`** (cualquier aparato, sin vínculo previo) o **`VALERIA-PASE1:`** (si comparte vínculo). Durante la sesión, la cabecera muestra una píldora discreta con el andamiaje sugerido.
- **Plan de sesión, plantillas y Cédulas Especiales:** plantillas de sesión que se aplican con un toque (de 3 a 6 pasos, o importadas desde `VALERIA-PASE1:` o `VALERIA-APOYOS1:` priorizando áreas de aula y sin datos personales), **Cédulas Especiales de anticipación** («Primero → Después», 6 guías integradas en 4 idiomas más cédulas propias cifradas) y modos por turnos, pizarra proyectada o rincón autónomo bajo PIN del docente.
- **12 micro-retos de aula sin pantalla (de 0 a 6 años):** 12 tarjetas prácticas de 2 a 3 minutos organizadas en 6 rutinas escolares (llegada y asamblea, merienda y comedor, transición de actividad, cuento en grupo, juego libre y rincón, y patio y calma), traducidas al castellano, galego, català e English, con registro diario «Hecho hoy» cifrado en el aparato.
- **Agenda visual y registro de ayudas:** tira «primero → después» con temporizador de transición, y al terminar cada actividad un registro de un toque (logrado, con ayuda o no logrado, y qué ayuda: física, modelado, gestual, verbal o visual).
- **Seguimiento y retorno sin vínculo (`VALERIA-AULA1:`):** curva de ayudas por alumno (4 u 8 semanas), panel del grupo, informe corto con QR, nota orientativa para la familia y generador del código compacto **`VALERIA-AULA1:`** (sin datos personales y con suma de comprobación SHA-256) para compartir la retirada de apoyos con familia y Atención Temprana sin emparejamiento previo.

## Privacidad

- **No hay servidor, ni cuentas, ni SDK de terceros.** La aplicación no hace llamadas de red propias; en Android usa la API Play Age Signals exclusivamente en memoria al arrancar para comprobar el acompañamiento adulto.
- Perfiles (incluida la lengua de escolarización, si se indica), sesiones, notas, consentimientos, apoyos compartidos, resúmenes de aula importados, micro-retos en casa y en aula, cédulas de anticipación, plantillas y notas privadas de cartera, y grabaciones opcionales de **Voz de casa** se guardan **cifrados en el aparato** (`XChaCha20-Poly1305`) y desaparecen al desinstalar o al borrar los datos de la aplicación desde los ajustes de Android (no hay borrado de un perfil suelto; retirar el consentimiento de Voz de casa borra sus grabaciones).
- Las preferencias de accesibilidad (**Modo Calma** y **Acceso Motor**) viven únicamente en el almacenamiento local del dispositivo.
- **Códigos compactos `VALERIA-APOYOS1`, `VALERIA-AULA1` y `VALERIA-OBJETIVO1`:** nunca contienen nombre real, apellidos, fecha de nacimiento, correo, teléfono ni diagnóstico; llevan una suma de comprobación SHA-256 que detecta si el código llega alterado (no son códigos cifrados ni firmados) y solo salen del aparato por acción explícita del adulto.
- **No se guarda ni se envía audio del niño ni imagen de cámara**: el reconocimiento de voz se procesa en el turno y se descarta; la cámara de RA solo produce números y funciona únicamente en primer plano.
- En la **cartera del profesional** solo se guardan el alias y la edad de cada perfil (ni nombre completo, ni fecha de nacimiento, ni contacto, ni patología), más la pauta, sus plantillas, sus notas privadas de consulta, los informes recibidos y la clave del vínculo; todo cifrado en su aparato, que se borra con «Quitar de la cartera» o al borrar los datos de la aplicación.
- En el **modo aula** solo se guarda un alias por alumno, nunca datos de salud ni de contacto, cifrado y aparte de los perfiles de las familias; el centro educativo es el responsable de esos datos.
- Un dato solo sale del teléfono cuando el adulto lo comparte él mismo desde el menú de compartir del sistema o enseña un QR.

Política de privacidad: [castellano](https://frankbetances.github.io/Valeria/privacidad.html) ·
[English](https://frankbetances.github.io/Valeria/privacy.html) ·
[eliminación de datos](https://frankbetances.github.io/Valeria/eliminacion-de-datos.html)

## Idiomas y voces

Interfaz en castellano, galego, català e English. Los ejercicios suenan en castellano (incluyendo variedad dominicana con tolerancia prosódica), galego, euskara, català e inglés de EE. UU.: las consignas pregeneradas en estudio neural se reproducen sin conexión con volumen normalizado y velocidad pausada para la infancia, con respaldo del sistema donde haga falta, **Voz de casa** opcional grabada por el cuidador y **Auditoría del banco de voz** en Ajustes bajo PIN profesional.

## Desarrollo

Expo SDK 58 · React Native 0.88 · TypeScript 5.9. Android es la plataforma publicada.

```bash
npm ci
```

```bash
npm start
```

```bash
npm run typecheck
```

Antes de cada envío se pasan las mismas comprobaciones que corre la integración continua:

```bash
grep -oP '(?<=run: )node scripts/\S+(?: --\S+)?' .github/workflows/android.yml | while read -r cmd; do $cmd >/dev/null 2>&1 || echo "FALLA: $cmd"; done
```

**Compilación.** [`android.yml`](.github/workflows/android.yml) compila en cada envío a GitHub. La compilación de
publicación (firma, AAB para Play y APK) solo corre en `main` o lanzándolo a mano
(*Run workflow*); el `versionCode` sale del número de run. Las normas para actualizar dependencias
están en [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Documentación

| Documento | Para quién |
| --- | --- |
| [Manual de casos de uso](docs/manual-casos-de-uso.html) ([PDF](docs/Valeria-Manual-Casos-de-Uso.pdf) · [DOCX](docs/Valeria-Manual-Casos-de-Uso.docx)) | Familias, profesionales y docentes |
| [Cobertura del manual por pantalla](docs/manual-cobertura.md) | Revisión de pantallas y capturas |
| [Seguridad de los datos en Google Play](docs/play-console-seguridad-datos.md) | Quien publica en Play Console |
| [`site/`](site/) | Páginas legales publicadas en GitHub Pages |

## Licencia y contacto

Programa propietario: todos los derechos reservados. Ver [`LICENSE`](LICENSE).
Contacto: frank.alberto.betances.reinoso@gmail.com

<div align="center">
<sub>Hecho con 🐈‍⬛ por el Dr. Frank Alberto Betances Reinoso</sub>
</div>
