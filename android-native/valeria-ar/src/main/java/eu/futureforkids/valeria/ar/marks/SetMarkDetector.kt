package eu.futureforkids.valeria.ar.marks

import boofcv.abst.fiducial.FiducialDetector
import boofcv.alg.distort.brown.LensDistortionBrown
import boofcv.factory.fiducial.ConfigFiducialHammingDetector
import boofcv.factory.fiducial.ConfigHammingMarker
import boofcv.factory.fiducial.FactoryFiducial
import boofcv.factory.fiducial.HammingDictionary
import boofcv.struct.calib.CameraPinholeBrown
import boofcv.struct.image.GrayU8
import georegression.struct.se.Se3_F64

/**
 * Valeria+ · Marcas AprilTag 36h11 de las piezas de los sets y de Lúa V6 (27/12/2026).
 *
 * BoofCV (Apache-2.0, Java puro, sin librería nativa). Sin nada de Android: la
 * prueba de scripts/ar-prueba corre este mismo fichero en un ordenador.
 *
 * Trabaja sobre la imagen en gris que ya entrega ARCore, en la memoria del
 * aparato. No la guarda ni la envía.
 */
class SetMarkDetector(private val millimetres: (Int) -> Int?) {

    /** Una marca leída: su número y su pose respecto a la cámara, en metros y en ejes de OpenGL. */
    class Reading(val id: Int, val inCamera: Rigid, val pixels: Double)

    private val detector: FiducialDetector<GrayU8> = FactoryFiducial.squareHamming(
        ConfigHammingMarker.loadDictionary(HammingDictionary.APRILTAG_36h11).apply { targetWidth = 1.0 },
        ConfigFiducialHammingDetector(),
        GrayU8::class.java,
    )
    private var lens: DoubleArray? = null
    private val se = Se3_F64()

    fun detect(image: GrayU8, fx: Double, fy: Double, cx: Double, cy: Double): List<Reading> {
        val now = doubleArrayOf(fx, fy, cx, cy, image.width.toDouble(), image.height.toDouble())
        if (lens?.contentEquals(now) != true) {
            lens = now
            val pinhole = CameraPinholeBrown(fx, fy, 0.0, cx, cy, image.width, image.height)
            detector.setLensDistortion(LensDistortionBrown(pinhole), image.width, image.height)
        }
        detector.detect(image)
        val out = ArrayList<Reading>()
        for (i in 0 until detector.totalFound()) {
            val id = detector.getId(i).toInt()
            val mm = millimetres(id) ?: continue // un AprilTag que no es nuestro
            if (!detector.getFiducialToCamera(i, se)) continue
            val r = se.r
            val k = mm / 1000.0
            // Cámara de visión (x derecha, y abajo, z delante) a la de OpenGL (y arriba, z detrás).
            out += Reading(
                id,
                Rigid(
                    doubleArrayOf(
                        r.get(0, 0), r.get(0, 1), r.get(0, 2),
                        -r.get(1, 0), -r.get(1, 1), -r.get(1, 2),
                        -r.get(2, 0), -r.get(2, 1), -r.get(2, 2),
                    ),
                    doubleArrayOf(se.t.x * k, -se.t.y * k, -se.t.z * k),
                ),
                fx / se.t.z,
            )
        }
        return out
    }
}
