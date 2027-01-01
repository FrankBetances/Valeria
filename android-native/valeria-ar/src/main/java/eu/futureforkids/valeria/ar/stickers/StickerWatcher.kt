package eu.futureforkids.valeria.ar.stickers

import eu.futureforkids.valeria.ar.marks.Rigid
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.sqrt

class StickerRead(val id: Int, val pose: Rigid /* mundo */, val pixels: Double)
class CamView(val pose: Rigid /* cámara física→mundo, ejes de imagen del detector */, val fx: Double, val fy: Double, val cx: Double, val cy: Double, val w: Int, val h: Int)
sealed interface StickerEvent {
    val id: Int
    class Covered(override val id: Int, val at: Rigid) : StickerEvent
    class Released(override val id: Int) : StickerEvent
}

/**
 * Decide qué pegatina se acaba de tapar. El detector pierde marcas a ratos, así que
 * «no la leo» no basta: tiene que haber estado firme, la cámara quieta y la marca
 * todavía a la vista, de frente y con tamaño de sobra.
 *
 * Además de lo mínimo, el hueco exigido crece con lo que esa marca suele fallar
 * (ver [needed]): una marca que se lee una de cada cuatro veces mal necesita más
 * vueltas seguidas que una limpia. Sin eso, el azar dispara solo.
 *
 * @param ids id de la marca → lado en milímetros.
 */
class StickerWatcher(ids: Map<Int, Int>) {

    private class Track(val id: Int, val side: Double) {
        var pose: Rigid? = null
        val recent = ArrayList<Rigid>(SMOOTH)
        val pixels = DoubleArray(HISTORY)
        var reads = 0
        var lastRead = 0L
        // Para «estaba firme»: aciertos y fallos de las últimas vueltas, el más reciente en el bit 0.
        var bits = 0L
        var bitCount = 0
        // Lo que esta marca suele fallar, medido a la larga.
        var rel = 0L
        var relCount = 0
        // Hueco en curso.
        var missed = 0
        var disarmed = false
        var moved = 0.0
        var turned = 0.0
        var eligibleAt = NEVER
        // Reacción.
        var covered = false
        var active = false
        var touchedAt = NEVER
        var reactedAt = NEVER
        var seenAgainAt = NEVER
        var backReads = 0
        var backAt = NEVER
        var luaArmed = true
    }

    private val tracks = ids.entries.sortedBy { it.key }.map { Track(it.key, it.value / 1000.0) }.toTypedArray()
    private val byId = HashMap<Int, Track>().apply { for (t in tracks) put(t.id, t) }
    private var lastNow = NEVER
    private var lastCam: Rigid? = null
    private var groupAt = NEVER
    private var groupLost = NEVER
    private val group = ArrayList<Track>()
    private val found = HashMap<Int, StickerRead>()

    @Synchronized
    fun tick(nowMs: Long, reads: List<StickerRead>, cam: CamView, lua: Rigid?): List<StickerEvent> {
        var out: ArrayList<StickerEvent>? = null
        fun emit(e: StickerEvent) { (out ?: ArrayList<StickerEvent>().also { out = it }).add(e) }

        // Tras una pausa larga (otra app, la pantalla apagada) nada de lo perdido cuenta.
        val paused = lastNow != NEVER && nowMs - lastNow > PAUSE_MS
        val before = lastCam
        val step = if (before == null) 0.0 else Rigid.dist(before.t, cam.pose.t)
        val turn = if (before == null) 0.0 else angle(before, cam.pose)
        lastNow = nowMs
        lastCam = cam.pose
        found.clear()
        for (r in reads) if (r.id in byId) found[r.id] = r

        for (t in tracks) {
            val r = found[t.id]
            if (t.touchedAt != NEVER && nowMs - t.touchedAt >= TOUCH_MS) {
                t.touchedAt = NEVER
                if (t.active && !t.covered) { t.active = false; emit(StickerEvent.Released(t.id)) }
            }
            if (r != null) {
                read(t, r, nowMs)
                if (t.covered) {
                    if (nowMs - t.backAt > BACK_MS) t.backReads = 0
                    t.backReads++
                    t.backAt = nowMs
                    if (t.backReads >= 2) {
                        t.covered = false
                        t.luaArmed = true
                        if (t.active) { t.active = false; t.touchedAt = NEVER; emit(StickerEvent.Released(t.id)) }
                    }
                }
            } else if (t.pose != null) {
                t.missed++
                t.moved += step
                t.turned += turn
                if (paused) t.disarmed = true
            }
        }

        // Quién cumple en esta vuelta.
        var ready: ArrayList<Track>? = null
        var pending = false
        for (t in tracks) {
            if (t.covered || t.pose == null || t.missed == 0) continue
            if (!rested(t, nowMs)) continue
            val byCover = cover(t, cam, nowMs)
            if (byCover || underLua(t, cam, lua, nowMs)) {
                if (t.eligibleAt == NEVER) t.eligibleAt = nowMs
                (ready ?: ArrayList<Track>().also { ready = it }).add(t)
            } else {
                t.eligibleAt = NEVER
                if (!t.disarmed && firm(t)) pending = true
            }
        }
        val list = ready ?: return out ?: emptyList()

        // Las que caen dentro de la ventana de una reacción ya dada quedan tapadas y calladas.
        if (groupAt != NEVER && nowMs - groupAt <= GROUP_MS) {
            val it = list.iterator()
            while (it.hasNext()) {
                val t = it.next()
                if (abs(t.lastRead - groupLost) <= GROUP_MS) { silence(t); it.remove() }
            }
        }
        if (list.isEmpty()) return out ?: emptyList()
        val first = list.minOf { it.eligibleAt }
        // Si otra perdida a la vez aún puede cumplir, se la espera; una sola no espera nada.
        if (pending && nowMs - first < GROUP_MS && list.any { a -> tracks.any { b -> near(a, b) } }) return out ?: emptyList()

        group.clear()
        group.addAll(list)
        val best = choose(group, cam, lua)
        for (t in group) silence(t)
        best.active = true
        best.reactedAt = nowMs
        best.seenAgainAt = NEVER
        groupAt = nowMs
        groupLost = best.lastRead
        emit(StickerEvent.Covered(best.id, best.pose!!))
        return out!!
    }

    @Synchronized
    fun touch(nowMs: Long, id: Int): List<StickerEvent> {
        val t = byId[id] ?: return emptyList()
        val at = t.pose ?: return emptyList()
        if (t.active && nowMs - t.reactedAt < SHOW_MS) return emptyList()
        t.active = true
        t.touchedAt = nowMs
        t.reactedAt = nowMs
        t.seenAgainAt = NEVER
        return listOf(StickerEvent.Covered(id, at))
    }

    @Synchronized
    fun known(): Map<Int, Rigid> = HashMap<Int, Rigid>().also { m -> for (t in tracks) t.pose?.let { m[t.id] = it } }

    @Synchronized
    fun visible(): Set<Int> = HashSet<Int>().also { s -> for (t in tracks) if (t.pose != null && lastNow - t.lastRead < VISIBLE_MS) s.add(t.id) }

    @Synchronized
    fun clear() {
        for ((i, t) in tracks.withIndex()) { tracks[i] = Track(t.id, t.side); byId[t.id] = tracks[i] }
        found.clear(); group.clear()
        lastNow = NEVER; lastCam = null; groupAt = NEVER; groupLost = NEVER
    }

    private fun read(t: Track, r: StickerRead, now: Long) {
        // Un hueco corto que acaba en lectura fue un fallo del lector; uno largo fue otra cosa.
        if (t.pose != null && !t.covered) {
            if (t.missed in 1..FLAKY_TICKS) {
                repeat(t.missed) { push(t, false) }
            } else if (t.missed > FLAKY_TICKS) {
                t.bits = 0; t.bitCount = 0
            }
        } else if (t.covered && t.backReads == 0) {
            t.bits = 0; t.bitCount = 0
        }
        push(t, true)
        t.pixels[t.reads % HISTORY] = r.pixels
        t.reads++
        t.lastRead = now
        t.missed = 0; t.disarmed = false; t.moved = 0.0; t.turned = 0.0; t.eligibleAt = NEVER
        if (!t.covered) t.luaArmed = true
        if (t.reactedAt != NEVER && t.seenAgainAt == NEVER) t.seenAgainAt = now

        val last = t.recent.lastOrNull()
        if (last != null && Rigid.dist(last.t, r.pose.t) > JUMP) t.recent.clear()
        if (t.recent.size == SMOOTH) t.recent.removeAt(0)
        t.recent.add(r.pose)
        t.pose = mean(t.recent)
    }

    private fun push(t: Track, hit: Boolean) {
        val b = if (hit) 1L else 0L
        t.bits = (t.bits shl 1) or b
        t.bitCount = minOf(t.bitCount + 1, 64)
        t.rel = (t.rel shl 1) or b
        t.relCount = minOf(t.relCount + 1, 64)
    }

    /** Estaba firme antes de perderla: 70 % de las 8 vueltas anteriores y al menos 3 veces. */
    private fun firm(t: Track): Boolean {
        val n = minOf(t.bitCount, HISTORY)
        val hits = java.lang.Long.bitCount(t.bits and ((1L shl n) - 1))
        return hits >= MIN_HITS && hits >= FIRM * n
    }

    /** Vueltas seguidas sin leerla que hacen falta para que no sea casualidad. */
    private fun needed(t: Track): Int {
        val misses = t.relCount - java.lang.Long.bitCount(if (t.relCount >= 64) t.rel else t.rel and ((1L shl t.relCount) - 1))
        val p = (misses + 1.0) / (t.relCount + 4.0)
        // Recién vista todavía no se sabe cuánto falla: se espera un poco más.
        val least = if (t.relCount < YOUNG) YOUNG_GAP else GAP_TICKS
        return ceil(ln(CHANCE) / ln(p)).toInt().coerceIn(least, MAX_GAP_TICKS)
    }

    private fun rested(t: Track, now: Long) =
        t.reactedAt == NEVER || (now - t.reactedAt >= COOL_MS && t.seenAgainAt != NEVER && t.lastRead - t.seenAgainAt >= SEEN_AGAIN_MS)

    private fun cover(t: Track, cam: CamView, now: Long): Boolean {
        val gap = now - t.lastRead
        if (t.disarmed) return false
        // En cuanto sale de la imagen o se ve mal, este hueco ya no vale aunque vuelva.
        if (!inSight(t, cam)) { t.disarmed = true; return false }
        if (t.missed < GAP_TICKS || gap < GAP_MS) return false
        val s = gap / 1000.0
        if (t.moved / s >= MAX_SPEED || t.turned / s >= MAX_TURN) { t.disarmed = true; return false }
        return t.missed >= needed(t) && firm(t)
    }

    private fun inSight(t: Track, cam: CamView): Boolean {
        val p = t.pose!!
        val h = t.side / 2
        var depth = 0.0
        for (k in 0 until 4) {
            val a = if (k == 0 || k == 3) -h else h
            val b = if (k < 2) -h else h
            val wx = p.t[0] + p.r[0] * a + p.r[1] * b - cam.pose.t[0]
            val wy = p.t[1] + p.r[3] * a + p.r[4] * b - cam.pose.t[1]
            val wz = p.t[2] + p.r[6] * a + p.r[7] * b - cam.pose.t[2]
            val c = cam.pose.r
            val x = c[0] * wx + c[3] * wy + c[6] * wz
            val y = c[1] * wx + c[4] * wy + c[7] * wz
            val z = -(c[2] * wx + c[5] * wy + c[8] * wz)
            if (z <= 0.01) return false
            val u = cam.cx + cam.fx * x / z
            val v = cam.cy - cam.fy * y / z
            if (u < MARGIN * cam.w || u > (1 - MARGIN) * cam.w || v < MARGIN * cam.h || v > (1 - MARGIN) * cam.h) return false
            depth += z / 4
        }
        val dx = cam.pose.t[0] - p.t[0]; val dy = cam.pose.t[1] - p.t[1]; val dz = cam.pose.t[2] - p.t[2]
        val d = sqrt(dx * dx + dy * dy + dz * dz)
        if ((p.r[2] * dx + p.r[5] * dy + p.r[8] * dz) / d <= MIN_FACING) return false
        var small = Double.MAX_VALUE
        for (i in 0 until minOf(t.reads, HISTORY)) small = minOf(small, t.pixels[i])
        // Por debajo de MIN_PIXELS el lector falla solo por lejanía: no se distingue de taparla.
        return cam.fx * t.side / depth >= max(MIN_SIZE * small, MIN_PIXELS)
    }

    /** Lúa puesta encima de una pegatina que mira hacia arriba y que ya no se lee. */
    private fun underLua(t: Track, cam: CamView, lua: Rigid?, now: Long): Boolean {
        if (lua == null) return false
        val p = t.pose!!
        val over = p.r[5] > UPWARD && hypot(lua.t[0] - p.t[0], lua.t[2] - p.t[2]) < LUA_RADIUS &&
            lua.t[1] - p.t[1] > -LUA_BELOW && lua.t[1] - p.t[1] < LUA_ABOVE
        if (!over) { t.luaArmed = true; return false }
        if (!t.luaArmed || t.missed < GAP_TICKS || now - t.lastRead < GAP_MS) return false
        // Con la tableta mirando a otro lado, la Lúa recordada no dice nada.
        val c = cam.pose.r
        val wx = p.t[0] - cam.pose.t[0]; val wy = p.t[1] - cam.pose.t[1]; val wz = p.t[2] - cam.pose.t[2]
        val z = -(c[2] * wx + c[5] * wy + c[8] * wz)
        if (z <= 0.01) return false
        val u = cam.cx + cam.fx * (c[0] * wx + c[3] * wy + c[6] * wz) / z
        val v = cam.cy - cam.fy * (c[1] * wx + c[4] * wy + c[7] * wz) / z
        return u >= 0 && u <= cam.w && v >= 0 && v <= cam.h
    }

    private fun near(a: Track, b: Track) =
        a !== b && !b.covered && !b.disarmed && b.missed > 0 && b.eligibleAt == NEVER && b.pose != null &&
            abs(a.lastRead - b.lastRead) <= GROUP_MS && firm(b) && rested(b, lastNow)

    private fun silence(t: Track) {
        t.covered = true
        t.backReads = 0
        t.backAt = NEVER
        t.luaArmed = false
        t.eligibleAt = NEVER
    }

    private fun choose(g: List<Track>, cam: CamView, lua: Rigid?): Track {
        if (g.size == 1) return g[0]
        if (lua != null) {
            val best = g.minByOrNull { hypot(lua.t[0] - it.pose!!.t[0], lua.t[2] - it.pose!!.t[2]) }!!
            if (hypot(lua.t[0] - best.pose!!.t[0], lua.t[2] - best.pose!!.t[2]) < LUA_NEAR) return best
        }
        val c = DoubleArray(3) { k -> g.sumOf { it.pose!!.t[k] } / g.size }
        // A igual distancia del centro del grupo (dos pegatinas), la que está más en medio de la imagen.
        val ahead = doubleArrayOf(-cam.pose.r[2], -cam.pose.r[5], -cam.pose.r[8])
        return g.minByOrNull { t ->
            val p = t.pose!!.t
            val v = doubleArrayOf(p[0] - cam.pose.t[0], p[1] - cam.pose.t[1], p[2] - cam.pose.t[2])
            val off = 1 - Rigid.dot(v, ahead) / sqrt(Rigid.dot(v, v)).coerceAtLeast(1e-9)
            Rigid.dist(p, c) + 0.01 * off
        }!!
    }

    private fun mean(p: List<Rigid>): Rigid {
        if (p.size == 1) return p[0]
        val t = DoubleArray(3); val x = DoubleArray(3); val y = DoubleArray(3)
        for (q in p) for (k in 0..2) { t[k] += q.t[k] / p.size; x[k] += q.r[k * 3]; y[k] += q.r[k * 3 + 1] }
        return Rigid.fromAxes(x, y, t)
    }

    private fun angle(a: Rigid, b: Rigid): Double {
        var tr = 0.0
        for (i in 0 until 9) tr += a.r[i] * b.r[i]
        return acos(((tr - 1) / 2).coerceIn(-1.0, 1.0))
    }

    private companion object {
        const val NEVER = Long.MIN_VALUE / 4
        const val HISTORY = 8
        const val FIRM = 0.70
        const val MIN_HITS = 3
        const val GAP_TICKS = 4
        const val MAX_GAP_TICKS = 12
        const val GAP_MS = 350L
        /** Probabilidad admitida de que el hueco sea casualidad. */
        const val CHANCE = 2e-6
        const val YOUNG = 24
        const val YOUNG_GAP = 8
        const val FLAKY_TICKS = 12
        const val MAX_SPEED = 0.25
        const val MAX_TURN = Math.PI / 4
        const val MARGIN = 0.05
        val MIN_FACING = cos(65.0 * Math.PI / 180)
        const val MIN_SIZE = 0.85
        const val MIN_PIXELS = 17.0
        const val COOL_MS = 1_500L
        const val SEEN_AGAIN_MS = 300L
        const val GROUP_MS = 300L
        const val BACK_MS = 600L
        const val TOUCH_MS = 3_500L
        const val SHOW_MS = 9_000L
        const val VISIBLE_MS = 500L
        const val PAUSE_MS = 1_000L
        const val SMOOTH = 3
        const val JUMP = 0.02
        const val LUA_RADIUS = 0.08
        const val LUA_NEAR = 0.11
        const val LUA_BELOW = 0.03
        const val LUA_ABOVE = 0.06
        const val UPWARD = 0.8
    }
}
