# Entrega de Sonnet · Modo aula, ficha sin NHC y tarjetas de voz (29/11/2026)

**Estado (1/12/2026, Opus):** build de publicación de la rama verde (run 858, `workflow_dispatch`), mergeado a `main` (`3f09020d`, build 860 verde) y **probado por Frank en Android sin fallos**. Las frases fijas de Lúa del aula tienen voz neuronal (es/gl/en/ca, generadas en GitHub). Política de privacidad y página de eliminación con el modo aula completas el 1/12 en la rama. **Falta:** publicarlas en `main` y en GitHub Pages; Frank tiene que quitar el número de historia clínica del formulario de Seguridad de los datos en Play Console; quedan 6 audios en el límite de volumen (gl/eu/en, 2 cada uno), que no bloquean el build.

## Run y APK

Pendiente: lo lanza Opus. Aquí no se ha empujado nada ni se ha lanzado ningún workflow.

## Tarea de Frank en Play Console

En Play Console, en Seguridad de los datos, hay que quitar el número de historia clínica (NHC) de los datos de la ficha. La ficha ya no lo pide (P1), y `site/privacidad.html`, `site/privacy.html` y `docs/play-console-seguridad-datos.md` ya no lo declaran. Google contrasta el formulario con la política, así que los dos deben decir lo mismo.

## Qué se hizo, por paquete

**P1 a P7** quedan en sus commits (ficha sin NHC, tarjetas de voz, datos del aula, historial y premios por alumno, entrada y Hub, alumnos y plan, sesión) y en las dos revisiones que ya hizo Opus (P4 y P5/P6).

**Revisión P7.** En la pizarra, lo que hace el grupo se guarda en un perfil de grupo único por aula (`readAulaGrupo` en `aulaStore.ts`: `pid` de `randomHex(16)`, alias igual al nombre del aula, marca `grupo: true`, guardado aparte de los alumnos, así que no sale en la rejilla ni en el plan). Ya no se atribuye al primer alumno. Los «Logrado» de la hoja siguen registrándose por alumno. En el Plan, el modo «Rincón autónomo» solo admite un alumno: al cambiar a ese modo con varios marcados se queda el primero y una línea lo avisa; el chip «Todos» se oculta en ese modo.

**P8.**
- `AulaSeguimientoScreen`: por alumno (sesiones, actividades, logrados, curva de ayudas en barras apiladas por semana de las últimas 8 semanas con `react-native-gifted-charts`, colores teal #00756f, ámbar #b45309 y violeta #6d28d9, todos con más de 5:1 sobre blanco, leyenda con cifras, la ayuda que más se usa y la comparación prudente de las 4 últimas semanas con las 4 anteriores) y por grupo (actividades con más «Logrado» y alumnos sin registro en 7 días). Con menos de 3 registros en cualquiera de las dos ventanas no compara. Estado vacío con explicación y botón a «Preparar una sesión». El Hub ya enlaza «Seguimiento».
- `AulaInformeScreen`: texto del periodo (alias, actividades y resumen de ayudas) con `Share.share`, y un QR corto con `ValeriaQRCode` que nunca pasa de `MAX_QR_CHARS` (si hay demasiados alumnos recorta y dice «y N más»). Los cálculos viven en `aulaSeguimiento.ts`, que es puro.
- Formación: el dominio «En el aula» es virtual (`AULA_DOMAINS` en `academyDomains.ts`, `AULA_CAPSULE_IDS` en `academyRegistry.ts`). Reúne las cápsulas de TEA, dislexia y signos y una fila que abre la hoja de guías de Hipoacusia, porque hipoacusia no tiene cápsulas con quiz, solo guías. Se abre desde el Hub con `Academy { dominio: 'aula' }`. El hub de Academy de las familias no cambia.

**P9.** Textos `t.aula.*` en los cuatro idiomas con paridad (el gate la vigila, y vigila que no aparezca «diagnóstico»); sección «3.3 Modo aula» en `site/privacidad.html` y `site/privacy.html`; capítulo 9 «Modo aula» en el manual con capturas propias y PDF regenerado; capturas nuevas en `docs/design/entrega-2026-11-29/` y copiadas a `docs/screenshots/`.

## Qué se comprobó y con qué

Gates de `android.yml`, `npm run typecheck` y `node scripts/check-frank-errors.js`, en verde antes de cada commit. `node scripts/check-aula.js` tiene tres casos nuevos: f (pizarra: XP e historial al perfil de grupo), g (curva, tendencia, QR del informe dentro de `MAX_QR_CHARS` y codificable por la librería) y h (sin «diagnóstico» en los cuatro idiomas y Hub enlazado). `node scripts/check-data-safety-declaration.js` en verde tras la política.

El QR se leyó con `jsQR` (instalado solo en el scratchpad, con `npm install --no-save`) de dos maneras: decodificando la captura de pantalla real del informe (alumno y grupo, el texto leído coincide con el del informe) y decodificando la matriz que genera `qrcode`, la librería de `react-native-qrcode-svg`, con un texto de 364 caracteres.

Las capturas son de la versión web de prueba con alumnos y registros sembrados. Nada de esto está visto en un aparato Android. La hoja de contactos del PDF se miró página a página: el capítulo del aula no deja páginas casi vacías salvo la última del capítulo (Formación) y el anexo de Lúa cabe ya en una sola página (antes su figura caía sola a una hoja nueva).

## Puente a casa: PAUTA2 no se puede generar desde el aula

No se ha hecho el botón «Enviar pauta a la familia». Motivo exacto, leído en `valeriaFollowUp.ts`:
- `exportSignedPlanCode` exige un profesional con la sesión abierta (`activePro`) y un perfil de familia activo (`activePid()`), y cifra con la clave del vínculo de ese perfil (`resolvePreferredLinkForSend`). Esa clave solo existe si la familia generó antes su QR de vínculo (`createLinkPayload`) y el aparato del docente lo importó (`importLinkCode`). En el aula el perfil activo es un alumno con `pid` propio, sin vínculo con ninguna familia.
- Al importar, `importNoteCodeDetailed` reemplaza entera la frecuencia semanal de la familia (`writeEnc(planKey, nextPlan)`) y exige que la firma sea de un firmante ya conocido en su vínculo. Mandar «áreas trabajadas» como `counts` machacaría la pauta que haya fijado su logopeda.
- `addPro` da de alta un profesional con PIN de exactamente 4 cifras en la lista de profesionales del aparato, lo que habilita el panel profesional de las familias: es tocar su flujo.

Sustituto, sin tocar a las familias: la «Nota para la familia» en el panel de cada alumno prepara un texto con las actividades de la semana y se comparte con `Share.share` por el canal que use el centro. No es una pauta firmada y no la importa ningún módulo.

## Desviaciones y decisiones nuevas

- Frases de Lúa en turnos sin audio neuronal: caen a la voz del sistema hasta generarlas en GitHub (R34).
- Los apoyos se aplican al grupo de la sesión (la unión de los apoyos de los alumnos asignados), no solo al alumno del turno.
- Los controles del Plan pasan a dos filas por debajo de 360 px de ancho.
- El aviso de cambio de plan sale al cerrar los controles del docente, no al pulsar cada botón.
- El perfil de grupo de la pizarra se guarda en su propia clave cifrada (`@valeria_aula_grupo`), no dentro de la lista de alumnos.
- Con «Rincón autónomo» el chip «Todos» desaparece del Plan.
- El dominio «En el aula» no es un `AcademyDomain` nuevo: no tiene silo de XP; cada cápsula suma en su dominio de siempre. Así los totales y las insignias de Academy de las familias no cambian.
- El texto del informe no usa la expresión «evaluación clínica» ni siquiera en negativo, porque `check-regulatory-vocabulary.js` la rechaza en la superficie educativa: dice «Solo describe lo observado en el aula».
- La «Nota para la familia» sustituye al puente PAUTA2 (ver arriba).
- En el manual, las capturas altas del capítulo del aula se recortan a 68 mm de alto (arriba, o abajo en el informe para que se vea el QR) para que no queden páginas a medias.

## Lo que no se pudo hacer

- Ver nada en un Android, y el `workflow_dispatch` (lo hace Opus).
- Enviar pauta firmada a la familia desde el aula (motivo arriba).
- Quedan páginas casi vacías de capítulos anteriores del manual que no son del aula (por ejemplo, una página con una sola viñeta tras «Prescribir, ajustar y exportar»); no se tocaron.
