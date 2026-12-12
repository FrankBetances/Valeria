package eu.futureforkids.valeria.pincrypto

import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.Executors

/**
 * Puente de `pbkdf2Sha256Async` (src/valeriaCrypto.ts). El cálculo va en un hilo
 * propio para no ocupar ni el de JavaScript ni el de la interfaz. Entrada y
 * salida en base64url sin relleno, como `bytesToB64Url` en JavaScript.
 */
class ValeriaPinCryptoModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val worker = Executors.newSingleThreadExecutor { r ->
        Thread(r, "valeria-pin-crypto").apply { isDaemon = true }
    }

    override fun getName(): String = "ValeriaPinCrypto"

    @ReactMethod
    fun pbkdf2Sha256(passwordB64: String, saltB64: String, iterations: Double, dkLen: Double, promise: Promise) {
        worker.execute {
            try {
                val flags = Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP
                val key = Pbkdf2Sha256.derive(
                    Base64.decode(passwordB64, flags),
                    Base64.decode(saltB64, flags),
                    iterations.toInt(),
                    dkLen.toInt(),
                )
                promise.resolve(Base64.encodeToString(key, flags))
            } catch (e: Exception) {
                promise.reject("E_PBKDF2", e.message, e)
            }
        }
    }

    override fun invalidate() {
        worker.shutdown()
        super.invalidate()
    }
}
