package eu.futureforkids.valeria.pincrypto

import org.junit.Assert.assertEquals
import org.junit.Test

class Pbkdf2Sha256Test {
    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }

    // Vectores publicados de PBKDF2-HMAC-SHA256 (RFC 7914 §11 y los de la comunidad para c = 1, 2 y 4096).
    @Test fun c1() = assertEquals(
        "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b",
        hex(Pbkdf2Sha256.derive("password".toByteArray(), "salt".toByteArray(), 1, 32)),
    )

    @Test fun c2() = assertEquals(
        "ae4d0c95af6b46d32d0adff928f06dd02a303f8ef3c251dfd6e2d85a95474c43",
        hex(Pbkdf2Sha256.derive("password".toByteArray(), "salt".toByteArray(), 2, 32)),
    )

    @Test fun c4096() = assertEquals(
        "c5e478d59288c841aa530db6845c4c8d962893a001ce4e11a4963873aa98134a",
        hex(Pbkdf2Sha256.derive("password".toByteArray(), "salt".toByteArray(), 4096, 32)),
    )

    @Test fun rfc7914() = assertEquals(
        "55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783",
        hex(Pbkdf2Sha256.derive("passwd".toByteArray(), "salt".toByteArray(), 1, 64)),
    )
}
