package eu.futureforkids.valeria.pincrypto

import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * PBKDF2-HMAC-SHA256 (RFC 8018 §5.2) sobre bytes, sin la fábrica de claves por contraseña de Java:
 * así la contraseña entra tal cual llega de JavaScript (UTF-8) y el resultado
 * es idéntico al de @noble/hashes, que es con el que se guardaron los PIN.
 */
object Pbkdf2Sha256 {
    private const val H_LEN = 32

    fun derive(password: ByteArray, salt: ByteArray, iterations: Int, dkLen: Int): ByteArray {
        require(password.isNotEmpty()) { "empty password" }
        require(iterations >= 1) { "iterations < 1" }
        require(dkLen in 1..1024) { "bad dkLen" }
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(password, "HmacSHA256"))
        val out = ByteArray(dkLen)
        val u = ByteArray(H_LEN)
        val t = ByteArray(H_LEN)
        val blocks = (dkLen + H_LEN - 1) / H_LEN
        for (block in 1..blocks) {
            mac.update(salt)
            mac.update(
                byteArrayOf(
                    (block ushr 24).toByte(), (block ushr 16).toByte(),
                    (block ushr 8).toByte(), block.toByte(),
                ),
            )
            mac.doFinal(u, 0)
            System.arraycopy(u, 0, t, 0, H_LEN)
            for (i in 2..iterations) {
                mac.update(u)
                mac.doFinal(u, 0)
                for (k in 0 until H_LEN) t[k] = (t[k].toInt() xor u[k].toInt()).toByte()
            }
            val offset = (block - 1) * H_LEN
            System.arraycopy(t, 0, out, offset, minOf(H_LEN, dkLen - offset))
        }
        return out
    }
}
