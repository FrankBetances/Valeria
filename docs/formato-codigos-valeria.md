# Formato de códigos locales de Valeria+ (`VALERIA-*`)

Especificación cerrada de intercambio local sin servidor para **Valeria+** y compatibilidad futura con **VIA+** (en este repositorio no se modifica VIA+).

Todos los sobres se codifican en Base64URL sin relleno (`[A-Za-z0-9_-]+`) precedidos de su prefijo ASCII fijo y viajan por código QR o enlace profundo `valeria://nota?c=<código_URL_encoded>`.

---

## 1. `VALERIA-VINCULO1:` (vínculo por perfil entre consulta y familia)

Objeto JSON codificado en Base64URL:

```json
{
  "ver": 1,
  "pidHash": "<hex de 32 caracteres (SHA-256 truncado a 16 bytes del pid del perfil)>",
  "linkKey": "<32 bytes aleatorios en Base64URL>",
  "pubKey": "<clave pública Ed25519 (32 bytes) en Base64URL>",
  "author": "<nombre del firmante>",
  "role": "logopeda | orl | atencion | otro | familia",
  "centre": "<centro opcional>",
  "createdAt": "<ISO-8601>"
}
```

- `linkKey` es la clave simétrica compartida por perfil para XChaCha20-Poly1305. Vive en `expo-secure-store` (Keystore/Keychain).
- Al escanearse en el otro dispositivo, la clave pública `pubKey` se registra como firmante de confianza para ese `pidHash`.

---

## 2. Envoltura común `v2` cifrada y firmada

Lo comparten `VALERIA-NOTA2:`, `VALERIA-LEIDO2:` y `VALERIA-PAUTA2:`.

JSON exterior codificado en Base64URL:

```json
{
  "ver": 2,
  "pidHash": "<hex 32>",
  "nonce": "<24 bytes CSPRNG en Base64URL>",
  "ct": "<XChaCha20-Poly1305(linkKey, nonce, UTF8(JSON(inner))) en Base64URL>",
  "sig": "<Ed25519(sk, UTF8(\"2|\" + pidHash + \"|\" + nonce + \"|\" + ct)) en Base64URL>"
}
```

Reglas de verificación al importar:
1. Buscar `linkKey` para `pidHash`. Si no coincide con ningún perfil/vínculo local → rechazo (`wrong_patient`).
2. Descifrar `ct` con `XChaCha20-Poly1305(linkKey, nonce)` (verifica etiqueta Poly1305).
3. Comprobar que `inner.pubKey` pertenece a un firmante de confianza conocido para ese vínculo (o al propio dispositivo) y verificar `Ed25519.verify(sig, "2|<pidHash>|<nonce>|<ct>", inner.pubKey)`. Si falla → rechazo (`unverified`).

---

## 3. Cargas interiores (`inner`)

### 3.1 `VALERIA-NOTA2:` (nota bilateral)

```json
{
  "id": "n_<hex>",
  "from": "pro | family",
  "author": "<nombre>",
  "role": "logopeda | orl | atencion | otro",
  "centre": "<centro>",
  "text": "<texto>",
  "at": "<ISO-8601>",
  "pubKey": "<Ed25519 pubKey Base64URL>",
  "postReset": true
}
```

### 3.2 `VALERIA-LEIDO2:` (acuse de lectura firmado)

```json
{
  "noteIds": ["n_..."],
  "reviewedBy": "<nombre>",
  "role": "logopeda | orl | atencion | otro",
  "centre": "<centro>",
  "reviewedAt": "<ISO-8601>",
  "pubKey": "<Ed25519 pubKey Base64URL>"
}
```

### 3.3 `VALERIA-PAUTA2:` (frecuencia recomendada por el profesional)

```json
{
  "ver": 2,
  "counts": {
    "audicion": 3,
    "lenguaje": 4,
    "pares": 2
  },
  "by": "<nombre del profesional>",
  "role": "logopeda | orl | atencion | otro",
  "centre": "<centro>",
  "at": "<ISO-8601>",
  "pubKey": "<Ed25519 pubKey Base64URL>",
  "postReset": true
}
```

Las áreas válidas para `counts` (`0..14` sesiones/semana) son:
`audicion`, `lenguaje`, `tea`, `dislexia`, `pares`, `expansion`, `sensorial`, `escritura`, `aventuras`, `ra`, `tpr`, `steam`.

---

## 4. Exportación de perfil `.valeria` (`VALERIA-EXPORT1:`)

PBKDF2-HMAC-SHA256 (`100_000` iteraciones, sal de 16 bytes) + XChaCha20-Poly1305. Nunca incluye las claves privadas Ed25519 de los profesionales ni secretos ajenos al perfil.

---

## 5. `VALERIA-PASE1:` y `VALERIA-INFORME1:` (cartera del profesional)

Implementación: `src/valeriaCarteraCodec.ts` (codec puro, sin almacenamiento). Se usan con el mismo vínculo (`linkKey` y claves Ed25519) que los códigos de las secciones 1 a 3, pero **no** llevan el JSON exterior en Base64URL: el sobre son cuatro campos Base64URL separados por punto, para que quepan en un QR (`MAX_QR_CHARS` = 950 caracteres; si un código lo supera, la app ofrece solo «Compartir código»).

```
VALERIA-PASE1:<pidHash>.<nonce>.<ct>.<sig>      firma el profesional
VALERIA-INFORME1:<pidHash>.<nonce>.<ct>.<sig>   firma la familia
```

- `pidHash`: 16 bytes en Base64URL (el mismo resumen del pid del perfil que usa el vínculo). `nonce`: 24 bytes. `ct`: `XChaCha20-Poly1305(linkKey, nonce, UTF8(JSON(inner)))`. `sig`: Ed25519 de 64 bytes sobre `UTF8("PASE1|" + pidHash + "|" + nonce + "|" + ct)` (o `"INFORME1|…"`).
- Al importar: se localiza la `linkKey` por `pidHash` (si no hay vínculo, rechazo), se descifra `ct` y se verifica `sig` con la clave pública que lleva el interior (`k`). El informe, además, se contrasta en la cartera con la clave pública de la familia guardada al vincular. Una firma alterada, un `pidHash` ajeno o una `linkKey` equivocada se rechazan.
- Las áreas van por **posición** en `FOLLOW_AREAS` (`audicion`, `lenguaje`, `tea`, `dislexia`, `pares`, `expansion`, `sensorial`, `escritura`, `aventuras`, `ra`, `tpr`, `steam`). **La lista es append-only**: reordenarla asignaría las veces por semana al módulo equivocado en un código ya entregado.

### 5.1 Interior de `VALERIA-PASE1:`

```json
{
  "i": "<id del pase, hex>",
  "c": [3, 2, 0, 0, 5],
  "r": "AAAA-MM-DD",
  "n": "<nota para la familia, hasta 300 caracteres>",
  "b": "<nombre del profesional, hasta 40>",
  "o": "<rol: logopeda | orl | atencion | docente | otro>",
  "e": "<centro, hasta 40>",
  "t": 1764620000,
  "k": "<Ed25519 pubKey del profesional, Base64URL>"
}
```

`c` son las veces por semana (0 a 14) por posición, sin ceros al final. `r`, `n` y `e` solo aparecen si hay valor. `t` son segundos Unix. Si el firmante es desconocido para esa familia, pero el pase descifra bien, la app pregunta («¿Aceptas a …?») antes de guardar nada.

### 5.2 Interior de `VALERIA-INFORME1:`

```json
{
  "i": "<id del informe, hex>",
  "d": 20423,
  "a": [[0, 3], [1, 2]],
  "w": [[20416, [3, 2]], [20423, [2, 2]]],
  "n": "<nota de la familia, hasta 200 caracteres>",
  "l": ["<ids (12 primeros caracteres) de notas del profesional leídas, hasta 4>"],
  "t": 1764620000,
  "k": "<Ed25519 pubKey de la familia, Base64URL>"
}
```

`d` es el día desde el que cuenta el informe (días desde 1970). `a` es la cabecera común `[posición del área, veces recomendadas]`, con los módulos de la última semana. `w` lleva, por semana (hasta 6), `[lunes en días desde 1970, [hechas, …]]` en el orden de `a`. `n` y `l` solo aparecen si hay valor. La cartera guarda hasta 26 informes por perfil y no duplica por `i`.

---

## 6. `VALERIA-OBJETIVO1:` (objetivos compartidos)

Código compacto que lleva hasta dos objetivos de la consulta o del aula a casa (`plan`) y de vuelta (`vuelta`). Implementado en `src/valeriaObjetivosCodec.ts`.

`VALERIA-OBJETIVO1:<JSON en Base64URL>.<suma en Base64URL>`

La suma son los 8 primeros bytes de SHA-256 sobre `VALERIA-OBJETIVO1|<JSON en Base64URL>`. Detecta copias incompletas o alteradas; **no cifra ni firma**, así que no demuestra quién lo generó. Por eso el plan se enseña y el adulto decide si lo empieza.

Plan, de la consulta (`q: "c"`) o del aula (`q: "a"`):

```json
{ "v": 1, "k": "p", "f": 20814, "q": "a", "g": 1, "o": [[5, 1, 3, 4, "<id de ejercicio>"]] }
```

Cada elemento de `o` es `[posición en el catálogo, escalón 1 a 3, veces conseguidas, veces pedidas, …hasta 4 ejercicios]`. `g` es opcional: el colegio ha leído lo que contó la familia y da las gracias.

Vuelta, de casa al aula o a la consulta:

```json
{ "v": 1, "k": "r", "f": 20814, "o": [[5, 1, 4, 3, 2, 1, 0]] }
```

Cada elemento es `[posición, escalón, días jugados, solo, con ayuda, todavía no, no encaja 0 o 1]`.

`f` son los días desde 1970. No viajan nombre, alias, edad ni el texto que el adulto escribe con sus palabras. Un ejercicio que no pertenece a ese objetivo se descarta, y una clave desconocida invalida el código entero.

**El orden de `OBJETIVOS` en `src/ValeriaObjetivos/objetivosCatalogo.ts` no se cambia: los nuevos se añaden al final.** El código viaja con la posición y puede estar impreso en papel en casa de una familia.
