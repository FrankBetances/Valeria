package eu.futureforkids.valeria.ar.marks

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/** Giro (3×3 por filas) y traslación en metros. */
class Rigid(val r: DoubleArray, val t: DoubleArray) {

    operator fun times(o: Rigid): Rigid {
        val m = DoubleArray(9)
        for (i in 0..2) for (j in 0..2) m[i * 3 + j] = r[i * 3] * o.r[j] + r[i * 3 + 1] * o.r[3 + j] + r[i * 3 + 2] * o.r[6 + j]
        return Rigid(m, apply(o.t))
    }

    fun apply(p: DoubleArray) = DoubleArray(3) { r[it * 3] * p[0] + r[it * 3 + 1] * p[1] + r[it * 3 + 2] * p[2] + t[it] }

    fun turn(v: DoubleArray) = DoubleArray(3) { r[it * 3] * v[0] + r[it * 3 + 1] * v[1] + r[it * 3 + 2] * v[2] }

    fun axis(j: Int) = doubleArrayOf(r[j], r[3 + j], r[6 + j])

    /** Giro alrededor de la vertical, en radianes. Solo tiene sentido si está nivelada. */
    val yaw: Double get() = atan2(r[2], r[0])

    companion object {
        /** De pie sobre la mesa: solo gira alrededor de la vertical (+y). */
        fun upright(yaw: Double, t: DoubleArray) =
            Rigid(doubleArrayOf(cos(yaw), 0.0, sin(yaw), 0.0, 1.0, 0.0, -sin(yaw), 0.0, cos(yaw)), t)

        fun fromAxes(x: DoubleArray, y: DoubleArray, t: DoubleArray): Rigid {
            val u = unit(x)
            val k = dot(u, y)
            val v = unit(doubleArrayOf(y[0] - k * u[0], y[1] - k * u[1], y[2] - k * u[2]))
            val n = cross(u, v)
            return Rigid(doubleArrayOf(u[0], v[0], n[0], u[1], v[1], n[1], u[2], v[2], n[2]), t)
        }

        fun dot(a: DoubleArray, b: DoubleArray) = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        fun cross(a: DoubleArray, b: DoubleArray) =
            doubleArrayOf(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
        fun dist(a: DoubleArray, b: DoubleArray): Double {
            val x = a[0] - b[0]; val y = a[1] - b[1]; val z = a[2] - b[2]
            return sqrt(x * x + y * y + z * z)
        }
        private fun unit(a: DoubleArray): DoubleArray {
            val n = sqrt(dot(a, a)).coerceAtLeast(1e-12)
            return doubleArrayOf(a[0] / n, a[1] / n, a[2] / n)
        }
    }
}
