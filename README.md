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
![Sin backend](https://img.shields.io/badge/backend-ninguno-2ea44f?style=flat-square)
![Build](https://github.com/FrankBetances/Valeria/actions/workflows/android.yml/badge.svg)

</div>

---

## Qué es y qué no es

**Valeria+ es una aplicación educativa, no un dispositivo médico.** Primero forma al adulto con la
**Academy** (cápsulas breves) y después le da juegos y ejercicios para practicar en casa. El adulto
guía y valida siempre.

**No diagnostica, no evalúa, no trata y no sustituye** a la logopeda, al otorrino ni a ningún otro
profesional. No calcula puntuaciones clínicas. Las notas entre familia y profesional no se analizan
ni generan recomendaciones automáticas. Ante cualquier duda sobre el desarrollo del lenguaje, la app
remite al profesional de referencia.

Pensada también para familias de niñas y niños con hipoacusia o implante coclear, dislalias,
dislexia o TEA. Nombrar la condición sirve para encontrar el contenido; no es una promesa de efecto.

## Quién hace qué

| Persona | Qué hace en la app |
| --- | --- |
| **Familia** | Practica lo que el profesional ha recomendado, ve lo hecho frente a lo recomendado (con la tarjeta «Esta semana te toca» en el Hub), le envía su informe de seguimiento y le escribe dudas u observaciones |
| **Profesional** (logopeda, otorrino, atención temprana, docente u otro; con su propio PIN) | Elige qué actividades se practican, lleva su **cartera** de perfiles (solo alias y edad), manda a cada familia un pase con las veces por semana, la revisión y una nota, recibe sus informes de seguimiento y ajusta los retos durante la sesión |
| **Docente** (modo aula; se registra la primera vez y entra con un PIN de 4 cifras, el mismo de su cartera) | Prepara sesiones para varios alumnos, registra qué ayuda necesitó cada uno y comparte el avance con el equipo y la familia |
| **Otros centros** | Leen el resumen de estimulación en casa, solo si la familia lo autoriza |
| **Lúa**, la gata | Acompaña y celebra en cada módulo; no puntúa ni evalúa |

## Qué hay dentro

| Bloque | Qué se practica |
| --- | --- |
| **Aventuras con Lúa** | Juegos, cuentos, canciones y preguntas por edad. La puerta de entrada |
| **Audición** | Escucha y comprensión, por bandas de edad, con Test de Ling previo si hay audífono o implante |
| **Lenguaje** | Atención conjunta, imitación, comprensión y expresión |
| **TEA** | Rutinas predecibles, espera estructurada y apoyos de comunicación aumentativa |
| **Dislexia** | Conciencia fonológica, acceso léxico, rotaciones b/d · p/q |
| **Pares mínimos** | Pares de palabras casi iguales, con veredicto del adulto |
| **Expansión semántica** | Vocabulario con imagen, voz y acción |
| **Integración sensorial auditiva** | Exposición sonora graduada que configura el adulto; parar nunca resta |
| **Pizarra Mágica** | Trazos guiados |
| **Realidad Aumentada** | Retos sobre los sets de construcción de Lúa y actividades con cámara; el adulto siempre puede confirmar con un toque |

### Seguimiento entre consultas

El seguimiento funciona en los dos sentidos y sin servidor: del profesional a la familia va el **pase de consulta** y de la familia al profesional, el **informe de seguimiento**, ambos cifrados y firmados para un vínculo que se crea una sola vez escaneando el QR de la familia. El formato de cada código está en [docs/formato-codigos-valeria.md](docs/formato-codigos-valeria.md).

- **Cartera del profesional** («Soy profesional · Cartera» en la Bienvenida, con el PIN profesional): un aparato, perfiles sin límite, de cada uno solo el alias y la edad. El profesional añade un perfil escaneando el QR de la familia (sin ficha ni perfil activo en su aparato) o lo añade sin vincular y vincula después. Incluye **5 plantillas de pauta** integradas y plantillas propias cifradas, **notas privadas de consulta** cifradas en el propio dispositivo y exportación directa de **informe HTML** desde la cartera.
- **Pase de consulta** (`VALERIA-PASE1:`): un solo código con los módulos y las veces por semana, la fecha de revisión y una nota para la familia. La primera vez, la familia acepta al profesional (nombre, profesión y centro) antes de guardar nada. Con él aparece en el Hub la tarjeta **«Esta semana te toca»**, desde la que puede lanzarse la **rutina de hoy** (2–3 bloques pendientes seguidos) o convertirse en pasos de aula sin datos personales.
- **Informe de seguimiento** (`VALERIA-INFORME1:`): lo hecho frente a lo recomendado por semana y módulo, resumen compacto de retos y Ling cuando cabe en el QR (máx. 950 caracteres), una nota de la familia y las notas leídas. El profesional lo escanea en su cartera sin elegir antes el perfil.
- **Frecuencia recomendada:** el profesional fija cuántas sesiones por semana de cada una de las 12 áreas (incluidas Escritura, Aventuras con Lúa, Realidad Aumentada, Cápsulas TPR y Retos STEAM) y puede enviarlas firmadas con `VALERIA-PAUTA2:`.
- **Hecho frente a recomendado:** cada sesión terminada se registra sola; la pantalla lo muestra esta semana y en las ocho últimas, y los recordatorios diarios enlazan directamente con las áreas pendientes.
- **Notas y vínculo cifrados entre aparatos:** en consulta, familia y profesional se vinculan con un QR (`VALERIA-VINCULO1:`), el mismo de la cartera; las notas (`VALERIA-NOTA2:`) y acuses de lectura (`VALERIA-LEIDO2:`) viajan cifrados y firmados. Canal asíncrono, sin triaje; no es para urgencias.
- **Otros centros e informe HTML:** con autorización de la familia, revocable y registrada, un resumen (QR, texto o informe HTML autocontenido) que no incluye datos identificativos no autorizados.
- **Copia cifrada de perfil (`.valeria`):** exportación e importación local protegida por frase secreta para cambiar de dispositivo sin nube.
- **Un PIN por profesional:** el mismo abre la edición profesional, Seguimiento y la cartera; sin PIN maestro; cada profesional entra con el suyo (con bloqueo progresivo tras intentos fallidos). En modo familia solo se ve lo recomendado.

### Práctica en casa y rutinas sin pantalla

- **Rutina de hoy (5–10 min):** desde «Esta semana te toca» o desde el acceso familiar del Hub se encadenan de 2 a 3 actividades pendientes con una cápsula TPR intermedia.
- **Micro-retos cotidianos sin pantalla:** 24 tarjetas de 3 minutos para baño, merienda, paseo, cuento y juego libre (en castellano, galego, català e English), con registro cifrado local de constancia semanal (`@valeria_micro_retos_v1`).
- **Voz de casa ampliada y fichas imprimibles A4:** el cuidador puede grabar palabras modelo también para el vocabulario del reproductor y los cuentos de Lúa, e imprimir o compartir desde el móvil fichas A4 de memorama, secuencias visuales y pautas Montessori (`b/d`, `p/q`).

### Modo aula

Para maestras y maestros de educación especial (PT, AL, aula TEA o específica) que trabajan con varios alumnos en un mismo aparato. Usa los mismos ejercicios de la app y añade lo que pide un aula:

- **Alumnos con alias y apoyos:** sin nombre real ni datos de salud; cada uno con su avatar, su lengua de trabajo (se aplica a sus ejercicios y a la voz de Lúa) y apoyos opcionales como «sin ruido», «pantalla simple», **Modo Calma** (sin estímulos sonoros bruscos ni efectos superfluos) o **Acceso Motor** (filtrado anti-rebote en las respuestas).
- **Plan de sesión, plantillas y Cédulas Especiales:** plantillas de sesión en 1 toque (3 a 6 pasos, o importadas desde un `VALERIA-PASE1:` sin datos personales), **Cédulas Especiales de anticipación** («Primero → Después», 6 guías integradas en 4 idiomas más cédulas propias cifradas) y modos por turnos, pizarra proyectada o rincón autónomo bajo PIN del docente.
- **Agenda visual y registro de ayudas:** tira «primero → después» con temporizador de transición, y al terminar cada actividad un registro de un toque (logrado, con ayuda o no logrado, y qué ayuda: física, modelado, gestual, verbal o visual).
- **Seguimiento:** curva de ayudas por alumno, panel del grupo, informe con QR y una nota para la familia que el docente comparte.

## Privacidad

- **No hay servidor, ni cuentas, ni SDK de terceros.** La app no hace llamadas de red propias; en Android usa la API Play Age Signals exclusivamente en memoria al arrancar para comprobar el acompañamiento adulto.
- Perfiles, sesiones, notas, consentimientos, micro-retos en casa (`@valeria_micro_retos_v1`), cédulas de anticipación (`@valeria_aula_cedulas`), plantillas y notas privadas de cartera (`@valeria_cartera_plantillas_v1`, `@valeria_cartera_notas_v1`), y grabaciones opcionales de **Voz de casa** se guardan **cifrados en el aparato** (`XChaCha20-Poly1305`) y desaparecen al desinstalar (o al retirar el consentimiento en el caso de la voz del cuidador).
- Las preferencias de accesibilidad (**Modo Calma** `@valeria_calm_mode` y **Acceso Motor** `@valeria_motor_access`) viven únicamente en el almacenamiento local del dispositivo.
- **No se guarda ni se envía audio del niño ni imagen de cámara**: el reconocimiento de voz se procesa en el turno y se descarta; la cámara de RA solo produce números y funciona únicamente en primer plano.
- En la **cartera del profesional** solo se guardan el alias y la edad de cada perfil (ni nombre completo, ni fecha de nacimiento, ni contacto, ni patología), más la pauta, sus plantillas, sus notas privadas de consulta, los informes recibidos y la clave del vínculo; todo cifrado en su aparato, que se borra con «Quitar de la cartera» o al borrar los datos de la app.
- En el **modo aula** solo se guarda un alias por alumno, nunca datos de salud ni de contacto, cifrado y aparte de los perfiles de las familias; el centro educativo es el responsable de esos datos.
- Un dato solo sale del teléfono cuando el adulto lo comparte él mismo desde el menú de compartir de Android.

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

Antes de cada push se pasan los mismos gates que corre CI:

```bash
grep -oP '(?<=run: )node scripts/\S+(?: --\S+)?' .github/workflows/android.yml | while read -r cmd; do $cmd >/dev/null 2>&1 || echo "FALLA: $cmd"; done
```

**Builds.** [`android.yml`](.github/workflows/android.yml) compila en cada push. El build de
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

Software propietario: todos los derechos reservados. Ver [`LICENSE`](LICENSE).
Contacto: frank.alberto.betances.reinoso@gmail.com

<div align="center">
<sub>Hecho con 🐈‍⬛ por el Dr. Frank Alberto Betances Reinoso</sub>
</div>
