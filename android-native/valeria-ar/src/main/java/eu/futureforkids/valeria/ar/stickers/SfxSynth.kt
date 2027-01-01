package eu.futureforkids.valeria.ar.stickers

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.sin

class SfxNote(val wave: String, val f0: Double, val f1: Double, val at: Int /*ms*/, val ms: Int, val vol: Double /*0..1*/, val vib: Double = 0.0 /*Hz*/, val decay: Double = 0.0 /*0 = sostenida, 1 = percutida*/)

/** Sonidos cortos hechos en el aparato: suaves, sin chasquidos y con el pico limitado. */
object SfxSynth {
    const val RATE = 44100
    private const val MAX_MS = 2500
    private const val CEILING = 0.45

    fun render(notes: List<SfxNote>, peak: Double = 0.45): ShortArray {
        val end = minOf(MAX_MS, notes.maxOfOrNull { it.at.coerceAtLeast(0) + it.ms.coerceAtLeast(0) } ?: 0)
        val mix = DoubleArray(end * RATE / 1000)
        for ((i, n) in notes.withIndex()) add(mix, n, i)
        var top = 0.0
        for (v in mix) top = maxOf(top, abs(v))
        if (top <= 1e-9) return ShortArray(mix.size)
        val k = peak.coerceIn(0.0, CEILING) / top * 32767
        // Salida suave también si una nota se corta por el límite de duración.
        val tail = minOf(mix.size, RATE / 100)
        for (j in 0 until tail) mix[mix.size - 1 - j] *= j.toDouble() / tail
        return ShortArray(mix.size) { (mix[it] * k).toInt().toShort() }
    }

    private fun add(mix: DoubleArray, n: SfxNote, index: Int) {
        val start = n.at.coerceAtLeast(0) * (RATE / 1000.0)
        val len = (n.ms.coerceAtLeast(0) * (RATE / 1000.0)).toInt()
        if (len <= 0 || n.vol <= 0) return
        val attack = minOf(len / 4, RATE * 8 / 1000).coerceAtLeast(1)
        val release = minOf(len / 3, RATE * 40 / 1000).coerceAtLeast(1)
        var phase = 0.0
        var low = 0.0
        var seed = 1234567L + index * 7919L
        val sweep = n.f0 > 0 && n.f1 > 0
        var j = start.toInt()
        for (i in 0 until len) {
            if (j >= mix.size) break
            val u = i.toDouble() / len
            val time = i.toDouble() / RATE
            var f = if (sweep) n.f0 * (n.f1 / n.f0).pow(u) else n.f0 + (n.f1 - n.f0) * u
            if (n.vib > 0) f *= 1 + 0.035 * sin(2 * PI * n.vib * time)
            f = f.coerceIn(0.0, 9000.0)
            phase += f / RATE
            val a = 2 * PI * (phase - Math.floor(phase))
            val v = when (n.wave) {
                "tri" -> sin(a) - sin(3 * a) / 9 + sin(5 * a) / 25
                // Cuadrada y sierra con pocos armónicos: sin el filo que molesta al oído.
                "square" -> 0.9 * (sin(a) + sin(3 * a) / 3 + sin(5 * a) / 5 * 0.6)
                "saw" -> 0.7 * (sin(a) - sin(2 * a) / 2 + sin(3 * a) / 3 - sin(4 * a) / 4 * 0.6)
                "noise" -> {
                    seed = (seed * 25214903917L + 11) and 0xFFFFFFFFFFFFL
                    val w = (seed shr 16).toInt() / 2147483648.0
                    val cut = if (f > 0) f else 2000.0
                    low += (1 - exp(-2 * PI * cut / RATE)) * (w - low)
                    low * 1.8
                }
                // Los parciales de campana se apagan antes que la fundamental.
                "bell" -> sin(a) + 0.45 * sin(2 * PI * phase * 2.76) * exp(-6 * u) + 0.2 * sin(2 * PI * phase * 5.4) * exp(-10 * u)
                "pluck" -> (sin(a) + 0.5 * sin(2 * a) * exp(-5 * u) + 0.25 * sin(3 * a) * exp(-9 * u)) * exp(-3 * u)
                else -> sin(a)
            }
            var env = exp(-5 * n.decay.coerceIn(0.0, 1.0) * u)
            if (i < attack) env *= 0.5 - 0.5 * cos(PI * i / attack)
            if (i >= len - release) env *= 0.5 - 0.5 * cos(PI * (len - 1 - i) / release)
            mix[j++] += v * env * n.vol.coerceAtMost(1.0)
        }
    }
}
