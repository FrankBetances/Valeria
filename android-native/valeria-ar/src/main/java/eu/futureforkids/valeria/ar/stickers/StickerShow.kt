package eu.futureforkids.valeria.ar.stickers

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * El número de una pegatina: salta de ella, actúa, se queda flotando y vuelve a meterse.
 * Todo es función del tiempo y de la semilla, sin estado entre fotogramas.
 * Espacio local: 1.0 = ancho de la figura, +y arriba, +z hacia quien mira, origen en la pegatina.
 * Ningún destello: el color de nada cambia con el tiempo.
 */
class StickerShow(rows: List<String>, palette: Map<Char, Int>, val anim: String, val parts: String, seed: Int) {
    val body: VoxelMesh = VoxelArt.mesh(rows, palette)
    val actMs: Int = when (anim) {
        "salta" -> 2400; "gira" -> 2300; "vuela" -> 2900; "cohete" -> 3200; "crece" -> 2600; "nada" -> 2900
        "corre" -> 2900; "tiembla" -> 2300; "baila" -> 3200; "cae" -> 2500; "rebota" -> 2600; "late" -> 2400
        "sopla" -> 2800; "abre" -> 2300; "abraza" -> 3000; "fiesta" -> 3200; else -> 2600
    }

    class Sample(val matrix: FloatArray /*16, columna mayor*/, val cubes: FloatArray /* x,y,z,lado,r,g,b,a */, val cubeCount: Int)

    /** Postura de la figura: sitio de su base, giros (rad) alrededor de su centro o de su base y escala. */
    private class Pose {
        var x = 0.0; var y = 0.0; var z = 0.0
        var yaw = 0.0; var pitch = 0.0; var roll = 0.0
        var sx = 1.0; var sy = 1.0; var sz = 1.0
        var pivot = 0.5 // 0 = gira sobre la base, 0.5 = sobre el centro
        /** Conserva el volumen: lo que se aplasta se ensancha. */
        fun squash(k: Double) { sy *= k; val w = 1 / sqrt(k); sx *= w; sz *= w }
    }

    private class Particle(
        val born: Double, val life: Double,
        val x: Double, val y: Double, val z: Double,
        val vx: Double, val vy: Double, val vz: Double,
        val gravity: Double, val drag: Double, val wobble: Double, val phase: Double,
        val size: Double, val rgb: Int, val shape: Array<IntArray>,
    )

    private val height: Double
    private val colors: IntArray
    private val all: IntArray
    private val particles = ArrayList<Particle>()
    private val rnd = java.util.Random(seed.toLong() * 31 + 17)

    init {
        var top = 0f
        var i = 1
        while (i < body.data.size) { top = max(top, body.data[i]); i += 9 }
        height = if (top > 0f) top.toDouble() else 1.0

        // Colores del propio dibujo, de más a menos usado; el contorno casi negro no hace de confeti.
        val count = HashMap<Char, Int>()
        for (row in rows) for (c in row) if (c != '.' && c != ' ' && palette[c] != null) count[c] = (count[c] ?: 0) + 1
        fun light(rgb: Int) = ((rgb shr 16 and 255) * 3 + (rgb shr 8 and 255) * 6 + (rgb and 255)) / 10
        val own = count.entries.sortedWith(compareByDescending<Map.Entry<Char, Int>> { it.value }.thenBy { it.key })
            .map { palette.getValue(it.key) }.filter { light(it) > 50 }.distinct()
        colors = (if (own.isEmpty()) listOf(0xFFDC00, 0x00C4BE, 0xF472B6) else own).map { lift(it) }.toIntArray()
        val whole = palette.entries.sortedBy { it.key }.map { it.value }.filter {
            val hi = max(it shr 16 and 255, max(it shr 8 and 255, it and 255))
            val lo = min(it shr 16 and 255, min(it shr 8 and 255, it and 255))
            hi > 120 && hi - lo > 90
        }.map { lift(it) }.distinct().sortedBy { hue(it) }
        all = if (whole.size >= 3) whole.toIntArray() else colors
        emit()
    }

    fun sample(ms: Long, releasedAtMs: Long?): Sample? {
        val t = max(0.0, ms.toDouble())
        // Aunque nadie la suelte, se va a los nueve segundos.
        val leave = min(releasedAtMs?.toDouble() ?: LEAVE, LEAVE)
        var shrink = 0.0
        if (t >= leave) {
            shrink = (t - leave) / OUT
            if (shrink >= 1) return null
        }
        val p = pose(min(t, leave))
        var keep = 1.0
        if (shrink > 0) {
            // Toma impulso (crece un pelín) y se zambulle en la pegatina dando media vuelta y volviendo.
            val dive = shrink * shrink
            keep = (1 - dive) * (1 + 0.5 * sin(PI * min(1.0, shrink * 2.2)) * (1 - shrink) * 0.4)
            p.x *= 1 - dive; p.z *= 1 - dive; p.y = p.y * (1 - dive) + 0.25 * sin(PI * shrink)
            p.sx *= keep; p.sy *= keep * (1 + 0.6 * sin(PI * shrink)); p.sz *= keep
            p.yaw *= 1 - shrink; p.roll *= 1 - shrink; p.pitch *= 1 - shrink
        }
        val cubes = FloatArray(MAX_CUBES * 8)
        var n = 0
        val fade = max(0.0, 1 - shrink)
        for (q in particles) {
            val age = t - q.born
            if (age < 0 || age >= q.life) continue
            if (n + q.shape.size > MAX_CUBES) continue
            val u = age / q.life
            val s = age / 1000.0
            val travel = if (q.drag > 0) (1 - exp(-q.drag * s)) / q.drag else s
            var x = q.x + q.vx * travel + q.wobble * sin(q.phase + s * 5)
            var y = q.y + q.vy * travel + 0.5 * q.gravity * s * s
            var z = q.z + q.vz * travel + q.wobble * 0.5 * cos(q.phase + s * 4)
            // Nace de golpe, se va encogiendo: nada se enciende ni se apaga.
            val grow = min(1.0, age / 90.0) * (if (u > 0.7) (1 - u) / 0.3 else 1.0) * fade
            if (grow <= 0.02) continue
            x *= 1 - shrink; y *= 1 - shrink * shrink; z *= 1 - shrink
            val side = q.size * grow
            for (c in q.shape) {
                val o = n * 8
                cubes[o] = (x + c[0] * side).toFloat()
                cubes[o + 1] = (y + c[1] * side).toFloat()
                cubes[o + 2] = z.toFloat()
                cubes[o + 3] = side.toFloat()
                cubes[o + 4] = (q.rgb shr 16 and 255) / 255f
                cubes[o + 5] = (q.rgb shr 8 and 255) / 255f
                cubes[o + 6] = (q.rgb and 255) / 255f
                cubes[o + 7] = 1f
                n++
            }
        }
        return Sample(matrix(p), cubes, n)
    }

    // ── La figura ───────────────────────────────────────────────────────────

    private fun pose(t: Double): Pose {
        val p = Pose()
        p.y = BASE
        if (t < INTRO) { enter(p, t / INTRO); return p }
        if (t < actMs) act(p, (t - INTRO) / (actMs - INTRO))
        else {
            // Flota: entra poco a poco para que no dé un tirón al acabar el número.
            val s = (t - actMs) / 1000.0
            val k = smooth(s / 0.5)
            p.y += k * 0.07 * sin(s * PI)
            p.yaw = k * 0.16 * sin(s * 2.0)
            p.roll = k * 0.05 * sin(s * 2.6)
            p.squash(1 + k * 0.025 * sin(s * PI * 2))
        }
        return p
    }

    /** Sale disparada de la pegatina: estirada al subir, se pasa un poco y se asienta. */
    private fun enter(p: Pose, u: Double) {
        if (u < 0.12) { // anticipación: asoma aplastada
            val k = u / 0.12
            p.y = 0.0; p.sx = 0.35 + 0.25 * k; p.sy = 0.30 - 0.12 * k; p.sz = p.sx
            return
        }
        val k = (u - 0.12) / 0.88
        val up = back(min(1.0, k / 0.65))
        p.y = BASE * up
        val size = 0.45 + 0.55 * back(min(1.0, k / 0.55))
        p.sx = size; p.sy = size; p.sz = size
        p.squash(1 + 0.45 * exp(-3.2 * k) * cos(k * 11) * (1 - smooth((k - 0.8) / 0.2)))
        p.yaw = 2 * PI * (1 - out(min(1.0, k / 0.7))) // una vuelta rápida y de frente
    }

    private fun act(p: Pose, u: Double) {
        // Al principio y al final de cada número la figura está en su sitio y de frente.
        val env = smooth(u / 0.08) * smooth((1 - u) / 0.12)
        when (anim) {
            "salta" -> {
                val (k, h) = if (u < 0.38) u / 0.38 to 0.95 else if (u < 0.70) (u - 0.38) / 0.32 to 0.65 else min(1.0, (u - 0.70) / 0.30) to 0.4
                if (k < 0.2) p.squash(1 - 0.35 * sin(PI * k / 0.2))
                else if (k < 0.85) {
                    val a = (k - 0.2) / 0.65
                    p.y += h * 4 * a * (1 - a)
                    p.squash(1 + 0.28 * abs(1 - 2 * a))
                } else p.squash(1 - 0.3 * sin(PI * (k - 0.85) / 0.15))
            }
            "gira" -> {
                when {
                    u < 0.14 -> { val k = u / 0.14; p.yaw = -0.6 * sin(PI / 2 * k); p.squash(1 - 0.25 * k) }
                    u < 0.48 -> {
                        val k = (u - 0.14) / 0.34
                        p.yaw = -0.6 + (4 * PI + 0.6) * back(k, 0.8)
                        p.y += 0.45 * sin(PI * k); p.squash(0.75 + 0.25 * min(1.0, k * 3) + 0.15 * sin(PI * k))
                    }
                    u < 0.62 -> p.roll = 0.18 * sin((u - 0.48) / 0.14 * PI * 2)
                    u < 0.88 -> { val k = (u - 0.62) / 0.26; p.yaw = -2 * PI * back(k, 1.2); p.y += 0.25 * sin(PI * k) }
                }
            }
            "vuela" -> {
                val a = u * 2 * PI
                p.x = 0.85 * sin(a) * env
                p.y += (0.55 * (1 - cos(a)) / 2 + 0.22 * sin(2 * a)) * env
                p.z = 0.25 * sin(2 * a) * env
                p.roll = -0.35 * cos(a) * env
                p.yaw = 0.40 * cos(a) * env
                p.squash(1 + 0.14 * sin(u * 2 * PI * 7) * env) // aleteo
            }
            "cohete" -> {
                when {
                    u < 0.26 -> { // cuenta atrás: tiembla y se agacha
                        val k = u / 0.26
                        p.x = 0.05 * k * sin(u * 220)
                        p.squash(1 - 0.3 * k)
                    }
                    u < 0.52 -> { val k = (u - 0.26) / 0.26; p.y += 1.5 * out(k); p.squash(1.45 - 0.45 * k) }
                    u < 0.62 -> { val k = (u - 0.52) / 0.10; p.y += 1.5 + 0.08 * sin(PI * k); p.roll = 0.15 * sin(PI * 2 * k) }
                    u < 0.80 -> { val k = (u - 0.62) / 0.18; p.y += 1.5 * (1 - k * k); p.squash(1 + 0.3 * k) }
                    else -> { // cae y rebota
                        val k = (u - 0.80) / 0.20
                        p.y += 0.35 * abs(sin(PI * 2 * k)) * (1 - k)
                        p.squash(1 - 0.38 * exp(-5 * k) * cos(k * 14))
                    }
                }
            }
            "crece" -> { // sale de abajo a tirones
                fun step(a: Double) = back(((u - a) / 0.14).coerceIn(0.0, 1.0), 2.4)
                val down = smooth(u / 0.08)
                val back = smooth((u - 0.82) / 0.18)
                val size = 1 - 0.65 * down + (0.36 * step(0.14) + 0.40 * step(0.36) + 0.44 * step(0.58)) - 0.55 * back
                p.sx = size; p.sy = size; p.sz = size
                p.y = BASE - 0.55 * down + 0.22 * (step(0.14) + step(0.36) + step(0.58)) - 0.11 * back
                for (a in doubleArrayOf(0.14, 0.36, 0.58)) if (u >= a && u < a + 0.18) p.squash(1 + 0.22 * sin((u - a) / 0.18 * PI * 2))
            }
            "nada" -> { // ondula de lado a lado
                val a = u * 2 * PI * 2
                p.x = 0.75 * sin(a) * env
                p.y += 0.16 * sin(2 * a + 0.6) * env
                p.roll = 0.22 * sin(2 * a) * env
                p.yaw = 0.55 * cos(a) * env
                val tail = sin(u * 2 * PI * 8) * env
                p.sx *= 1 + 0.07 * tail; p.sy *= 1 - 0.05 * tail
            }
            "corre" -> { // una vuelta alrededor de la pegatina mirando hacia donde va
                val a = 2 * PI * smooth(u)
                p.x = 1.05 * sin(a)
                p.z = -0.8 * (1 - cos(a))
                val dir = cos(a) // hacia dónde va en pantalla
                p.yaw = 0.55 * dir.coerceIn(-1.0, 1.0) * env
                p.roll = -0.20 * dir * env
                val stride = abs(sin(u * PI * 11))
                p.y += 0.22 * stride * env
                p.squash(1 + 0.18 * (stride - 0.5) * env)
            }
            "tiembla" -> {
                if (u < 0.62) {
                    val k = sin(PI * u / 0.62)
                    p.x = 0.09 * k * sin(u * 130)
                    p.roll = 0.14 * k * sin(u * 130 + 1.4)
                    p.squash(1 - 0.22 * k)
                } else {
                    val k = (u - 0.62) / 0.38
                    p.y += 0.55 * sin(PI * min(1.0, k * 1.6))
                    p.squash(1 + 0.5 * exp(-4 * k) * sin(k * 16))
                }
            }
            "baila" -> { // paso a un lado, paso al otro
                val beat = u * 8
                val a = beat * PI
                p.x = 0.38 * sin(a / 2) * env
                p.y += 0.28 * abs(sin(a)) * env
                p.roll = -0.32 * sin(a / 2) * env
                p.pivot = 0.0
                p.yaw = 0.45 * sin(a / 4) * env
                p.squash(1 + (0.22 * abs(sin(a)) - 0.11) * env)
            }
            "cae" -> { // sube fuera, cae y se aplasta
                when {
                    u < 0.16 -> { val k = u / 0.16; p.y += 1.5 * out(k); p.squash(1 + 0.3 * sin(PI * k)) }
                    u < 0.28 -> { p.y += 1.5; p.roll = 0.2 * sin((u - 0.16) / 0.12 * PI * 2) }
                    u < 0.44 -> { val k = (u - 0.28) / 0.16; p.y = BASE + 1.5 - (1.5 + BASE - 0.25) * k * k; p.squash(1 + 0.35 * k) }
                    u < 0.64 -> { val k = (u - 0.44) / 0.20; p.y = 0.25; p.squash(1 - 0.52 * exp(-3 * k) * cos(k * 9)) }
                    else -> {
                        val k = (u - 0.64) / 0.36
                        p.y = 0.25 + (BASE - 0.25) * back(min(1.0, k * 1.5))
                        p.squash(1 + 0.2 * exp(-3 * k) * sin(k * 12))
                    }
                }
            }
            "rebota" -> { // como una pelota contra su pegatina
                val floor = 0.15
                if (u < 0.15) { val k = u / 0.15; p.y = BASE - (BASE - floor) * k * k; p.squash(1 + 0.25 * k) }
                else if (u < 0.86) {
                    val v = (u - 0.15) / 0.71
                    val (k, h) = if (v < 0.42) v / 0.42 to 1.55 else if (v < 0.74) (v - 0.42) / 0.32 to 0.95 else (v - 0.74) / 0.26 to 0.55
                    p.y = floor + h * 4 * k * (1 - k)
                    val hit = max(0.0, 1 - min(k, 1 - k) / 0.13)
                    p.squash(1 + 0.18 * abs(1 - 2 * k) * (1 - hit) - 0.42 * hit)
                    p.roll = 0.22 * sin(v * PI * 3)
                } else { val k = (u - 0.86) / 0.14; p.y = floor + (BASE - floor) * back(k); p.squash(1 - 0.2 * (1 - k)) }
            }
            "late" -> { // pum-pum, tres veces
                val k = u * 3 - floor(u * 3)
                fun thump(at: Double) = if (k < at || k > at + 0.22) 0.0 else sin(PI * (k - at) / 0.22)
                val s = 1 + 0.42 * thump(0.08) + 0.30 * thump(0.36) - 0.08 * thump(0.62)
                if (u < 1) { p.sx = s; p.sy = s; p.sz = s }
                p.y -= (s - 1) * height / 2
            }
            "sopla" -> { // el viento la tumba y se endereza como un muelle
                p.pivot = 0.0
                if (u < 0.62) {
                    val k = smooth(u / 0.2)
                    p.roll = -(0.55 * k + 0.09 * sin(u * 60) * k)
                    p.x = 0.35 * k
                    p.sx *= 1 + 0.10 * k; p.sy *= 1 - 0.08 * k
                } else {
                    val k = (u - 0.62) / 0.38
                    p.roll = -0.55 * exp(-4 * k) * cos(k * 15) * (1 - smooth((k - 0.8) / 0.2))
                    p.x = 0.35 * (1 - smooth(k * 1.4))
                }
            }
            "abre" -> { // se dobla hasta quedar plana y se despliega
                when {
                    u < 0.09 -> { val k = smooth(u / 0.09); p.sy = 1 - 0.92 * k; p.sx = 1 - 0.55 * k; p.y -= 0.2 * k }
                    u < 0.22 -> { val k = (u - 0.09) / 0.13; p.sy = 0.08; p.sx = 0.45 + 0.75 * back(k, 2.0); p.y -= 0.2 }
                    u < 0.62 -> { val k = (u - 0.22) / 0.40; p.sy = 0.08 + 0.92 * elastic(k); p.sx = 1.2 - 0.2 * smooth(k); p.y -= 0.2 * (1 - smooth(k)) }
                    else -> { val k = (u - 0.62) / 0.38; p.y += 0.18 * sin(PI * k); p.roll = 0.14 * sin(PI * 2 * k) * (1 - k) }
                }
            }
            "abraza" -> { // se acerca a quien mira y se mece
                val near = smooth(u / 0.25) * smooth((1 - u) / 0.22)
                p.z = 1.1 * near
                p.y -= 0.15 * near
                val size = 1 + 0.28 * near
                p.sx = size; p.sy = size; p.sz = size
                p.pivot = 0.0
                p.roll = 0.26 * sin((u - 0.25) * 2 * PI * 2.4) * near
                if (u > 0.40 && u < 0.72) p.squash(1 - 0.14 * abs(sin((u - 0.40) / 0.32 * PI * 2))) // el apretón
            }
            "fiesta" -> {
                val hops = abs(sin(u * PI * 5))
                p.y += 0.65 * hops * env
                p.squash(1 + 0.30 * (hops - 0.5) * env)
                if (u > 0.18 && u < 0.34) p.yaw = 2 * PI * smooth((u - 0.18) / 0.16)
                if (u > 0.58 && u < 0.74) p.yaw = -2 * PI * smooth((u - 0.58) / 0.16)
                p.roll = 0.22 * sin(u * PI * 10) * env
            }
            else -> p.y += 0.3 * sin(PI * u)
        }
    }

    private fun matrix(p: Pose): FloatArray {
        val cy = cos(p.yaw); val sy = sin(p.yaw)
        val cp = cos(p.pitch); val sp = sin(p.pitch)
        val cr = cos(p.roll); val sr = sin(p.roll)
        // R = Ry · Rx · Rz
        val r00 = cy * cr + sy * sp * sr; val r01 = -cy * sr + sy * sp * cr; val r02 = sy * cp
        val r10 = cp * sr; val r11 = cp * cr; val r12 = -sp
        val r20 = -sy * cr + cy * sp * sr; val r21 = sy * sr + cy * sp * cr; val r22 = cy * cp
        val h = height * p.sy * p.pivot
        val m = FloatArray(16)
        m[0] = (r00 * p.sx).toFloat(); m[1] = (r10 * p.sx).toFloat(); m[2] = (r20 * p.sx).toFloat()
        m[4] = (r01 * p.sy).toFloat(); m[5] = (r11 * p.sy).toFloat(); m[6] = (r21 * p.sy).toFloat()
        m[8] = (r02 * p.sz).toFloat(); m[9] = (r12 * p.sz).toFloat(); m[10] = (r22 * p.sz).toFloat()
        m[12] = (p.x - r01 * h).toFloat()
        m[13] = (p.y + h - r11 * h).toFloat()
        m[14] = (p.z - r21 * h).toFloat()
        m[15] = 1f
        return m
    }

    // ── Las partículas ──────────────────────────────────────────────────────

    private fun rand(a: Double, b: Double) = a + (b - a) * rnd.nextDouble()

    private fun emit() {
        // El estallido: cubitos del dibujo que saltan de la pegatina en los primeros instantes.
        for (i in 0 until 34) {
            val a = i * 2.39996 + rand(-0.3, 0.3)
            val speed = rand(1.6, 3.2)
            particles.add(Particle(rand(0.0, 130.0), rand(550.0, 900.0), 0.18 * cos(a), 0.05, 0.18 * sin(a) - 0.1,
                speed * cos(a) * 0.9, rand(1.4, 3.6), speed * sin(a) * 0.45 - 0.35,
                -5.0, 1.6, 0.0, 0.0, rand(0.045, 0.085), colors[i % colors.size], CUBE))
        }
        if (anim == "cohete") {
            // Humo bajo la figura mientras despega.
            for (i in 0 until 34) {
                val u = 0.24 + 0.30 * i / 34
                val y = BASE + 1.5 * out(((u - 0.26) / 0.26).coerceIn(0.0, 1.0))
                particles.add(Particle(at(u), rand(500.0, 850.0), rand(-0.18, 0.18), y - 0.08, rand(-0.25, 0.05),
                    rand(-0.5, 0.5), rand(-0.9, -0.3), rand(-0.3, 0.1), 0.6, 1.5, 0.03, rand(0.0, 6.0),
                    rand(0.07, 0.13), mix(colors[i % colors.size], 0xFFFFFF, 0.7), CUBE))
            }
        }
        if (anim == "fiesta") {
            // Fuegos por todas partes: cinco racimos detrás y a los lados.
            val where = arrayOf(doubleArrayOf(-0.95, 2.0), doubleArrayOf(0.95, 2.2), doubleArrayOf(0.0, 2.55), doubleArrayOf(-1.15, 0.9), doubleArrayOf(1.15, 1.0))
            for ((k, w) in where.withIndex()) for (i in 0 until 16) {
                val a = i * PI / 8
                particles.add(Particle(at(0.08 + 0.17 * k), rand(600.0, 800.0), w[0], w[1], -0.35,
                    1.9 * cos(a), 1.9 * sin(a), rand(-0.2, 0.2), -1.0, 3.0, 0.0, 0.0,
                    rand(0.045, 0.065), all[(k + (if (i % 2 == 0) 0 else 2)) % all.size], CUBE))
            }
        }
        if (parts == "arcoiris") {
            // El arco se construye de izquierda a derecha por detrás de la figura.
            val bands = rainbow()
            for (i in 0 until 17) {
                val a = PI * (1 - i / 16.0)
                for ((b, rgb) in bands.withIndex()) {
                    val rad = 1.08 - b * 0.085
                    particles.add(Particle(INTRO * 0.6 + i * 45.0 + b * 8, actMs - INTRO * 0.6 - i * 25.0, rad * cos(a), 1.05 + rad * sin(a), -0.5,
                        0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.085, rgb, CUBE))
                }
            }
        }
        // Las del tipo pedido, alrededor de la figura mientras dura el número y alguna suelta después.
        val shape = shape(parts)
        val budget = if (parts == "arcoiris") 20 else 300 / (shape.size + 1) / (if (anim == "fiesta") 2 else 1)
        val n = budget.coerceIn(14, 70)
        for (i in 0 until n) one(INTRO * 0.5 + (actMs - INTRO * 0.5 - 300) * (i + rnd.nextDouble() * 0.6) / n, i, shape, true)
        var t = actMs - 100.0
        var i = n
        while (t < LEAVE) { one(t, i++, shape, false); t += if (shape.size > 5) 420.0 else 260.0 }
    }

    /** Una partícula del tipo pedido. Nacen fuera de la figura o por detrás, para no taparla. */
    private fun one(born: Double, i: Int, shape: Array<IntArray>, lively: Boolean) {
        val side = if (i % 2 == 0) 1.0 else -1.0
        val mid = BASE + height / 2
        val c = colors[i % colors.size]
        val pale = mix(c, 0xFFFFFF, 0.45)
        var x = side * rand(0.6, 1.05); var y = mid + rand(-0.6, 0.6); var z = rand(-0.45, 0.05)
        var vx = side * rand(0.0, 0.35); var vy = rand(-0.1, 0.4); var vz = 0.0
        var g = 0.0; var drag = 0.5; var wobble = 0.0
        var life = rand(800.0, 1200.0)
        var size = rand(0.05, 0.075)
        var rgb = c
        when (parts) {
            "chispas" -> {
                val a = rand(0.0, 2 * PI); val r = rand(0.55, 0.8)
                x = r * cos(a); y = mid + r * sin(a); vx = 2.2 * cos(a); vy = 2.2 * sin(a)
                drag = 3.0; life = rand(450.0, 700.0); size = rand(0.055, 0.08); rgb = if (i % 3 == 0) pale else c
            }
            "burbujas" -> { y = rand(0.15, mid); vy = rand(0.55, 1.0); wobble = 0.08; size = rand(0.04, 0.056); rgb = mix(c, 0xE0FBFF, 0.55); life = rand(1100.0, 1600.0) }
            "confeti" -> {
                x = rand(-1.25, 1.25); y = mid + rand(0.7, 1.3); z = if (abs(x) < 0.6) rand(-0.6, -0.3) else rand(-0.4, 0.2)
                vx = rand(-0.2, 0.2); vy = rand(-1.0, -0.6); drag = 0.1; wobble = 0.09; life = rand(1200.0, 1800.0); size = rand(0.055, 0.08); rgb = all[i % all.size]
            }
            "corazones" -> { vy = rand(0.35, 0.65); wobble = 0.05; size = rand(0.045, 0.06); life = rand(1000.0, 1400.0); rgb = if (i % 2 == 0) 0xFF3B5C else 0xFF8FB3 }
            "gotas" -> {
                x = side * rand(0.45, 0.65); y = mid + rand(0.0, 0.4); vx = side * rand(0.5, 1.1); vy = rand(0.8, 1.8); g = -4.5; drag = 0.6
                size = rand(0.045, 0.06); rgb = mix(c, 0x2F9BFF, 0.45); life = rand(600.0, 900.0)
            }
            "estrellas" -> { vy = rand(0.0, 0.3); size = rand(0.048, 0.065); rgb = if (i % 2 == 0) 0xFFDC00 else mix(c, 0xFFF3A0, 0.6) }
            "humo" -> { y = rand(0.3, mid); vy = rand(0.4, 0.8); wobble = 0.06; size = rand(0.08, 0.12); rgb = mix(c, 0xFFFFFF, 0.72) }
            "hojas" -> {
                x = rand(-1.3, -0.5); y = mid + rand(-0.2, 1.0); vx = rand(0.7, 1.4); vy = rand(-0.5, -0.15); z = rand(-0.5, -0.2)
                wobble = 0.10; size = rand(0.045, 0.06); rgb = if (i % 3 == 0) c else if (i % 3 == 1) 0x2ECC40 else 0x84CC16; life = rand(1200.0, 1600.0)
            }
            "notas" -> { vy = rand(0.3, 0.7); wobble = 0.09; size = rand(0.05, 0.06); rgb = all[i % all.size]; life = rand(1000.0, 1400.0) }
            "nieve" -> {
                x = rand(-1.25, 1.25); y = mid + rand(0.4, 1.2); z = if (abs(x) < 0.6) rand(-0.6, -0.3) else rand(-0.4, 0.15)
                vx = rand(-0.1, 0.1); vy = rand(-0.6, -0.3); wobble = 0.07; life = rand(1300.0, 1900.0); size = rand(0.035, 0.05)
                rgb = if (i % 3 == 0) mix(c, 0xFFFFFF, 0.6) else 0xEAF6FF
            }
            "arcoiris" -> { vy = rand(0.1, 0.4); size = rand(0.045, 0.065); rgb = all[i % all.size] }
            else -> { vy = rand(0.2, 0.9); g = -1.0; size = rand(0.05, 0.085) }
        }
        if (!lively) { vx *= 0.6; vy *= 0.6; size *= 0.85 }
        if (anim == "corre") z -= 1.5 // la figura da la vuelta por detrás: que no le pasen por delante
        particles.add(Particle(born, life, x, y, z, vx, vy, vz, g, drag, wobble, rand(0.0, 6.28), size, rgb, shape))
    }

    /** Los tonos muy oscuros se aclaran: un confeti que no se ve no alegra. */
    private fun lift(rgb: Int): Int =
        if (((rgb shr 16 and 255) * 3 + (rgb shr 8 and 255) * 6 + (rgb and 255)) / 10 < 110) mix(rgb, 0xFFFFFF, 0.28) else rgb

    private fun at(u: Double) = INTRO + (actMs - INTRO) * u

    private fun rainbow(): IntArray = intArrayOf(0xE62828, 0xFF851B, 0xFFDC00, 0x2ECC40, 0x2F6FD0, 0x9B51E0)

    private fun mix(a: Int, b: Int, k: Double): Int {
        fun ch(s: Int) = ((a shr s and 255) * (1 - k) + (b shr s and 255) * k).toInt().coerceIn(0, 255)
        return (ch(16) shl 16) or (ch(8) shl 8) or ch(0)
    }

    private fun hue(rgb: Int): Double {
        val r = (rgb shr 16 and 255) / 255.0; val g = (rgb shr 8 and 255) / 255.0; val b = (rgb and 255) / 255.0
        return kotlin.math.atan2(sqrt(3.0) * (g - b), 2 * r - g - b)
    }

    // ── Curvas ──────────────────────────────────────────────────────────────

    private fun smooth(x: Double): Double { val k = x.coerceIn(0.0, 1.0); return k * k * (3 - 2 * k) }
    private fun out(x: Double): Double { val k = 1 - x.coerceIn(0.0, 1.0); return 1 - k * k * k }
    /** Se pasa un poco y vuelve. */
    private fun back(x: Double, s: Double = 1.9): Double { val k = x.coerceIn(0.0, 1.0) - 1; return 1 + k * k * ((s + 1) * k + s) }
    private fun elastic(x: Double): Double = if (x <= 0) 0.0 else if (x >= 1) 1.0 else 1 - exp(-5.5 * x) * cos(x * 13)

    private fun shape(parts: String): Array<IntArray> = when (parts) {
        "corazones" -> pattern(".#.#.", "#####", "#####", ".###.", "..#..")
        "estrellas" -> pattern("..#..", ".###.", "#####", ".###.", ".#.#.")
        "notas" -> pattern("..##", "..#.#", "..#..", "###..", "###..")
        "hojas" -> pattern("..##", ".###", "###.", "#...")
        "nieve" -> pattern("#.#", ".#.", "#.#")
        "gotas" -> pattern(".#.", "###", ".#.")
        "burbujas" -> pattern(".##.", "#..#", "#..#", ".##.")
        else -> CUBE
    }

    private fun pattern(vararg rows: String): Array<IntArray> {
        val w = rows.maxOf { it.length }
        val out = ArrayList<IntArray>()
        for ((r, row) in rows.withIndex()) for ((c, ch) in row.withIndex()) if (ch == '#') out.add(intArrayOf(c - w / 2, rows.size / 2 - r))
        return out.toTypedArray()
    }

    private companion object {
        const val INTRO = 500.0
        const val LEAVE = 8650.0
        const val OUT = 350.0
        const val BASE = 0.9
        const val MAX_CUBES = 160
        val CUBE = arrayOf(intArrayOf(0, 0))
    }
}

object ShowNames {
    val ANIMS: List<String> = listOf("salta", "gira", "vuela", "cohete", "crece", "nada", "corre", "tiembla", "baila", "cae", "rebota", "late", "sopla", "abre", "abraza", "fiesta")
    val PARTS: List<String> = listOf("cubitos", "chispas", "burbujas", "confeti", "corazones", "gotas", "estrellas", "humo", "hojas", "notas", "arcoiris", "nieve")
}
