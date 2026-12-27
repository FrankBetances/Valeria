package eu.futureforkids.valeria.ar.marks

import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot

/** Dónde lleva la marca una pieza: en los ejes del set montado (o de Lúa), en metros. */
class MarkSpec(val id: Int, val mm: Int, val code: String, val base: Boolean, val pose: Rigid)

/**
 * Valeria+ · De las marcas leídas a «qué set es, dónde está y qué piezas hay» (27/12/2026).
 *
 * Todo en el mundo de ARCore (+y arriba). Una marca cuenta cuando se ha leído
 * [MIN_READS] veces seguidas en el mismo sitio: una lectura suelta no mueve nada.
 * Sin nada de Android, para poder probarlo fuera del teléfono.
 *
 * @param setOf set de cada marca («S0»…«S14», o [LUA]).
 */
class SetRecognizer(private val setOf: Map<Int, String>) {

    class Mark(val id: Int, val pose: Rigid)

    private class Track { val reads = ArrayDeque<Pair<Long, Rigid>>() }

    private val tracks = HashMap<Int, Track>()

    fun clear() = tracks.clear()

    fun add(id: Int, inWorld: Rigid, timeMs: Long) {
        val q = tracks.getOrPut(id) { Track() }.reads
        // Se ha movido: lo de antes ya no vale.
        if (q.isNotEmpty() && Rigid.dist(q.last().second.t, inWorld.t) > JUMP) q.clear()
        q.addLast(timeMs to inWorld)
        while (q.size > MAX_READS) q.removeFirst()
    }

    /** Las marcas firmes ahora mismo, con la media de sus últimas lecturas. */
    fun marks(timeMs: Long, windowMs: Long = WINDOW_MS): List<Mark> = tracks.mapNotNull { (id, tr) ->
        val q = tr.reads.filter { timeMs - it.first <= windowMs }
        if (q.size < MIN_READS) return@mapNotNull null
        val t = DoubleArray(3) { k -> median(q.map { it.second.t[k] }) }
        val near = q.filter { Rigid.dist(it.second.t, t) < SPREAD }
        if (near.size < MIN_READS) return@mapNotNull null
        val x = DoubleArray(3); val y = DoubleArray(3)
        for ((_, p) in near) { val a = p.axis(0); val b = p.axis(1); for (k in 0..2) { x[k] += a[k]; y[k] += b[k] } }
        Mark(id, Rigid.fromAxes(x, y, t))
    }

    /** El set con más marcas firmes a la vista, o `null`. Lúa solo si no hay ningún set. */
    fun identify(marks: List<Mark>): String? {
        val n = marks.mapNotNull { setOf[it.id] }.groupingBy { it }.eachCount()
        return n.filterKeys { it != LUA }.maxByOrNull { it.value }?.key ?: LUA.takeIf { it in n }
    }

    companion object {
        const val LUA = "LUA"
        const val MIN_READS = 3
        const val MAX_READS = 10
        const val WINDOW_MS = 1_500L
        const val JUMP = 0.05
        const val SPREAD = 0.012
        /** Una pieza está en su sitio si su marca cae a menos de esto de donde toca. */
        const val IN_PLACE = 0.025

        private fun median(v: List<Double>): Double = v.sorted().let { if (it.size % 2 == 1) it[it.size / 2] else (it[it.size / 2 - 1] + it[it.size / 2]) / 2 }

        /**
         * Pose del set (o de Lúa) de pie sobre la mesa, desde las marcas que lo fijan.
         *
         * El rumbo sale de los ejes de cada marca y, con dos o más separadas, también de la
         * línea que las une, que es mucho más firme. Una pieza volcada no cuenta.
         *
         * @param loose vale también una pieza que se mueve al jugar (un coche, una llave): solo
         *   para el primer anclaje, mientras no se vea ninguna de las que fijan el set.
         */
        fun locate(specs: List<MarkSpec>, marks: List<Mark>, loose: Boolean = false): Rigid? {
            val byId = specs.filter { it.base || loose }.associateBy { it.id }
            val ok = marks.mapNotNull { m -> byId[m.id]?.let { it to m.pose } }.filter { (s, w) ->
                (0..2).all { abs(s.pose.axis(it)[1] - w.axis(it)[1]) < TILT }
            }
            if (ok.isEmpty()) return null
            var best: Rigid? = null
            var bestScore = -1.0
            // Una pieza cambiada de sitio no arrastra a las demás: gana la postura con más marcas de acuerdo.
            for (seed in ok) {
                val guess = fit(listOf(seed))
                val agree = ok.filter { (s, w) -> Rigid.dist(guess.apply(s.pose.t), w.t) < AGREE + 0.12 * Rigid.dist(seed.first.pose.t, s.pose.t) }
                val score = agree.sumOf { it.first.mm.toDouble() }
                if (score > bestScore) { bestScore = score; best = fit(agree) }
            }
            return best
        }

        private fun fit(p: List<Pair<MarkSpec, Rigid>>): Rigid {
            var c = 0.0; var s = 0.0; var w = 0.0
            val a = DoubleArray(3); val b = DoubleArray(3)
            for ((m, o) in p) {
                val k = m.mm.toDouble(); w += k
                for (i in 0..2) { a[i] += k * m.pose.t[i]; b[i] += k * o.t[i] }
            }
            for (i in 0..2) { a[i] /= w; b[i] /= w }
            fun add(k: Double, x0: Double, z0: Double, x1: Double, z1: Double) {
                c += k * (x0 * x1 + z0 * z1); s += k * (z0 * x1 - x0 * z1)
            }
            for ((m, o) in p) {
                val k = m.mm.toDouble()
                for (j in 0..2) { val u = m.pose.axis(j); val v = o.axis(j); add(k * AXIS * AXIS, u[0], u[2], v[0], v[2]) }
                add(k, m.pose.t[0] - a[0], m.pose.t[2] - a[2], o.t[0] - b[0], o.t[2] - b[2])
            }
            val r = Rigid.upright(atan2(s, c), DoubleArray(3))
            val q = r.apply(a)
            return Rigid(r.r, doubleArrayOf(b[0] - q[0], b[1] - q[1], b[2] - q[2]))
        }

        /**
         * Para cada marca vista del set, el sitio que le toca y si ya está en él. Las copias de una
         * misma pieza son intercambiables: vale cualquiera de sus sitios, sin repetir.
         */
        fun place(set: Rigid, specs: List<MarkSpec>, marks: List<Mark>): List<Placed> {
            val free = specs.toMutableList()
            val byId = specs.associateBy { it.id }
            return marks.mapNotNull { m -> byId[m.id]?.let { it to m } }.map { (s, m) ->
                val slot = free.filter { it.code == s.code }.minByOrNull { Rigid.dist(set.apply(it.pose.t), m.pose.t) } ?: s
                free.remove(slot)
                val goal = set.apply(slot.pose.t)
                Placed(s, slot, m, goal, Rigid.dist(goal, m.pose.t) < IN_PLACE)
            }
        }

        /**
         * Cuánto se ha inclinado hacia un lado una pieza respecto a como va montada, en radianes:
         * positivo si baja la izquierda (vista desde la tableta), negativo si baja la derecha.
         */
        fun roll(set: Rigid, spec: MarkSpec, seen: Rigid): Double {
            val m = (set * spec.pose)
            val out = doubleArrayOf(set.r[2], set.r[5], set.r[8]) // eje del set que apunta a la tableta
            var s = 0.0; var c = 0.0
            for (j in 0..2) {
                val a = m.axis(j); val b = seen.axis(j)
                val ka = Rigid.dot(a, out); val kb = Rigid.dot(b, out)
                val u = DoubleArray(3) { a[it] - ka * out[it] }; val v = DoubleArray(3) { b[it] - kb * out[it] }
                s += Rigid.dot(Rigid.cross(u, v), out); c += Rigid.dot(u, v)
            }
            return atan2(s, c)
        }

        fun flat(a: DoubleArray, b: DoubleArray) = hypot(a[0] - b[0], a[2] - b[2])

        private const val TILT = 0.40
        private const val AGREE = 0.03
        /** Brazo, en metros, con el que pesan los ejes de una marca frente a la distancia entre marcas. */
        private const val AXIS = 0.02
    }

    class Placed(val spec: MarkSpec, val slot: MarkSpec, val mark: Mark, val goal: DoubleArray, val inPlace: Boolean)
}
