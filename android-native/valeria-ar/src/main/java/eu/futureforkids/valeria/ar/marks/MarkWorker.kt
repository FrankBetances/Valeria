package eu.futureforkids.valeria.ar.marks

import android.media.Image
import android.util.Log
import boofcv.concurrency.BoofConcurrency
import boofcv.struct.image.GrayU8
import com.google.ar.core.Camera
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Valeria+ · Lee las marcas en un hilo aparte (27/12/2026).
 *
 * El hilo de GL entrega la luminancia del frame y sigue dibujando: aquí nunca hay
 * más de una imagen en curso, y la que llega mientras tanto no se mira. La copia
 * vive en un único búfer que se pisa en cada lectura. No se guarda ni sale del
 * aparato, y no se buscan caras ni personas: solo cuadros AprilTag.
 */
class MarkWorker(millimetres: (Int) -> Int?, private val onRead: (List<Pair<Int, Rigid>>) -> Unit) {

    private val pool = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    private val detector by lazy { BoofConcurrency.USE_CONCURRENT = false; SetMarkDetector(millimetres) }
    private val gray = GrayU8(1, 1)
    private var last = 0L
    private var failed = false

    fun ready(nowMs: Long) = !failed && nowMs - last >= PERIOD_MS && !busy.get()

    /** Hilo de GL. Copia la imagen; quien la pidió la cierra. */
    fun submit(image: Image, camera: Camera, nowMs: Long) {
        if (!busy.compareAndSet(false, true)) return
        last = nowMs
        val w = image.width; val h = image.height
        val plane = image.planes[0]
        gray.reshape(w, h)
        val buf = plane.buffer
        for (y in 0 until h) { buf.position(y * plane.rowStride); buf.get(gray.data, y * gray.stride, w) }
        val lens = camera.imageIntrinsics
        val f = lens.focalLength; val c = lens.principalPoint
        val q = camera.pose
        // La pose física de la cámara: los ejes de la imagen del sensor, sin el giro de la pantalla.
        val m = FloatArray(16).also { q.toMatrix(it, 0) }
        val eye = Rigid(DoubleArray(9) { m[(it % 3) * 4 + it / 3].toDouble() }, doubleArrayOf(m[12].toDouble(), m[13].toDouble(), m[14].toDouble()))
        pool.execute {
            try {
                onRead(detector.detect(gray, f[0].toDouble(), f[1].toDouble(), c[0].toDouble(), c[1].toDouble()).map { it.id to eye * it.inCamera })
            } catch (e: Throwable) {
                // Sin lector de marcas la escena sigue: el adulto toca la mesa y confirma, como siempre.
                Log.e("ValeriaArMarks", "El lector de marcas se ha parado", e)
                failed = true
            } finally {
                busy.set(false)
            }
        }
    }

    fun close() = pool.shutdownNow()

    private companion object { const val PERIOD_MS = 90L }
}
