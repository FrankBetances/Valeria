# Plan · Cartera del profesional y seguimiento en dos sentidos (1/12/2026)

Aprobado por Frank el 1/12/2026 («genera el plan… ejecútalo todo de forma autónoma… mergea y push a main… actualiza el manual y el readme»).
Lo ejecuta Sonnet por tandas; Opus revisa cada tanda, corrige y sube. Nada de esto está visto en Android.

## Decisiones de Frank (no se discuten)

| Tema | Decisión |
| --- | --- |
| Quién usa la cartera | Cualquier profesional: logopeda, ORL, atención temprana, **docente**, otro. Un aparato, **pacientes sin límite** |
| Datos del paciente en la cartera | **Solo alias y edad.** Nada más: ni fecha, ni NHC, ni contacto, ni diagnóstico |
| Vincular | La familia enseña su QR; **el profesional lo escanea** y el paciente queda en su cartera |
| Del profesional a la familia | **Un solo QR («pase de consulta»)**: módulos y veces por semana + fecha de revisión + nota para la familia |
| De la familia al profesional | QR/código **«informe de seguimiento»**: lo hecho frente a lo pautado por semana y módulo + nota de la familia + notas leídas |
| Riesgos | Frank los asume. La práctica correcta la valida el profesional en su revisión semanal. No se añaden avisos de riesgo en la app |
| Lo que no se toca | La Ficha de Registro de la familia, Lúa, el modo aula y los formatos viejos (`VINCULO1`, `NOTA2`, `PAUTA2`, `LEIDO2` se siguen leyendo) |

## Fallos de hoy que se corrigen

1. `importLinkCode` exige un paciente activo en el aparato que escanea: el profesional tiene que crear y activar la ficha antes. → La cartera escanea **sin paciente activo** y crea la entrada.
2. No hay vuelta firmada de la familia al profesional. → `VALERIA-INFORME1:`.
3. Pauta y nota viajan en QR separados. → `VALERIA-PASE1:`.
4. La identidad del profesional solo llegaba a la familia si la familia escaneaba un vínculo del profesional. → El primer pase la lleva; la familia acepta con un diálogo («¿Aceptas a Laura, logopeda, Centro X?»). Descifrarlo prueba que quien lo manda escaneó el QR de esa familia.

## Formato de los códigos nuevos (sin doble base64, para que quepan en el QR)

`VALERIA-PASE1:<pidHash>.<nonce>.<ct>.<sig>` y `VALERIA-INFORME1:<pidHash>.<nonce>.<ct>.<sig>` (base64url, separados por punto).
`ct` = XChaCha20-Poly1305 con la `linkKey` del vínculo; `sig` = Ed25519 sobre `PASE1|pidHash|nonce|ct` (o `INFORME1|…`).

- **Pase** (firma: profesional). Interior compacto: `{i:id, c:{area:veces}, r:"AAAA-MM-DD" revisión, n:nota≤300, b:nombre, o:rol, e:centro, t:ISO, k:pubKey}`.
  En la familia: guarda la pauta (como `PAUTA2`), añade la nota (como `NOTA2`, `from:'pro'`), guarda la fecha de revisión y registra el firmante. Firmante desconocido pero descifrado bien → `reason:'new_signer'` con nombre, rol y centro; la UI pregunta y reimporta con `acceptNewSigner:true`.
- **Informe** (firma: familia). Interior: `{i:id, d:desde ISO (último pase o 4 semanas), w:[[lunes "AAAA-MM-DD", {area:[hechas,pautadas]}]] (≤6 semanas, solo áreas pautadas), n:nota familia≤200, l:[ids de notas del profesional leídas], t:ISO, k:pubKey familia}`.
  En el profesional: se busca la entrada de cartera por `pidHash` (**no** hace falta elegir paciente antes), se descifra, se verifica con la `familyPubKey` guardada al vincular, se añade sin duplicar por `i`.
- Si un código pasa de `MAX_QR_CHARS`, se ofrece solo «Compartir código» (patrón `qrOk` existente). La nota se corta en el límite y el campo lo dice.

## Almacén de la cartera

`@valeria_cartera_v1`, cifrado con `writeEncryptedJSON`. Una entrada por paciente:
`{id, alias, edad, pidHash, familyPubKey, vinculado:ISO, pauta?:{c, r, n, t}, pases:[{i,t}], informes:[…≤26], creado}`.
La `linkKey` va en `setSecureItem(LINK_SK_PREFIX+pidHash)` como hoy. Borrar un paciente borra su entrada y su clave.
Módulo nuevo `src/valeriaCartera.ts` (almacén + códigos). Las primitivas privadas de `valeriaFollowUp.ts` que hagan falta (firmar, verificar, claves de la familia y del profesional) se exportan desde allí. No se duplican.
El codec puro (codificar y decodificar a partir de claves dadas) va en `src/valeriaCarteraCodec.ts`, sin almacenamiento, para poder probarlo en Node.

## Pantallas

1. **Bienvenida:** botón secundario **«Soy profesional»** junto a «Soy docente», con el mismo estilo y sin desplazar nada.
2. **Acceso:** reutiliza el PIN profesional existente (`addPro`/`verifyPin`, bloqueo progresivo). La primera vez se crea el profesional (nombre, rol, centro). Se añade el rol `docente` a `ProRole` y a todos los sitios que validan roles.
3. **Cartera** (`CarteraScreen`): `ScreenHeader` con Lúa. Arriba, «Añadir paciente» (escanear el QR de la familia, o añadir sin vínculo y vincular después) y «Escanear informe». Debajo, un buscador por alias y una lista virtualizada (FlatList) sin límite. Cada fila muestra inicial, alias, edad, «último informe hace N días», el porcentaje de la última semana completa con barra de color (verde ≥80 %, ámbar 50-79 %, rojo <50 %, gris sin datos) y la próxima revisión. Orden: primero los que necesitan atención (sin informe o con el porcentaje más bajo). Entrada animada (`enterAt`, R8).
4. **Paciente** (`CarteraPacienteScreen`): alias y edad editables. Pauta por módulo con pasos de 0 a 14 por semana (etiquetas `t.followUp.areas`). Revisión en una, dos o cuatro semanas o fecha libre. Nota para la familia. **«Generar pase»** enseña el QR (`ValeriaQRCode`) y «Compartir código». Debajo, un gráfico de barras por semana con lo hecho frente a lo pautado (`react-native-gifted-charts`, ya instalado), las notas de la familia recibidas en los informes y el historial de pases. Botones «Vincular» (si no lo está) y «Quitar de la cartera» (con confirmación).
5. **Familia, en Seguimiento:** «Vincular con mi profesional» enseña el QR `VINCULO1` (ya existe; hay que comprobar que lo genera sin PIN). «Escanear pase» ya existe (`importNoteCodeDetailed` acepta `PASE1` y lanza el diálogo de aceptar al profesional). **«Enviar informe a mi profesional»** enseña el QR y el botón de compartir, con una nota opcional.
6. **Familia, en el Hub:** tarjeta **«Esta semana te toca»** cuando hay pauta: cada módulo con hechas/pautadas, la nota del profesional (dos líneas, toque para abrir Seguimiento) y la fecha de revisión. Va como una pieza más, sin desplazar los bloques (E5/S4). Sin pauta no aparece.

## Reglas de ejecución

- Lee `CLAUDE.md` y `.claude/errores-frank.md` (R1-R44). Sin dependencias nuevas (F1). Sin push: lo hace Opus.
- Cuatro idiomas de interfaz (es, gl, en, ca) con paridad de claves. Si añades un espacio de nombres, sube el número congelado en `scripts/test-challenger-final-ca-integration.js`.
- Iconos de `ValeriaBlockIcons` o Lucide, sin emoji. `ScreenHeader` con `mascot`. Chips medidos a 320 px con la etiqueta más larga (R41). No anular `flex` (§1c).
- Gate nuevo `scripts/check-cartera.js`, añadido a `android.yml`:
  - (a) ida y vuelta de `PASE1` e `INFORME1` con el codec en Node, con claves de prueba;
  - (b) se rechazan una firma alterada, un `pidHash` ajeno y una `linkKey` equivocada;
  - (c) un pase con una nota de 300 caracteres y 12 áreas cabe en `MAX_QR_CHARS`;
  - (d) la cartera no guarda más campos de identidad que `alias` y `edad`;
  - (e) el QR del pase pintado por `react-native-qrcode-svg` se lee con jsQR (R4), si la herramienta ya existe en `scripts/`; si no, en la tanda de capturas.
- Gates de `android.yml` y `npm run typecheck` en verde antes de cada commit. Capturas de web de la cartera, el paciente, el pase, el informe de la familia y la tarjeta del Hub, miradas una a una.
