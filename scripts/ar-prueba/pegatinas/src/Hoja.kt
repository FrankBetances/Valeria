import eu.futureforkids.valeria.ar.stickers.SfxNote
import eu.futureforkids.valeria.ar.stickers.SfxSynth
import eu.futureforkids.valeria.ar.stickers.StickerShow
import eu.futureforkids.valeria.ar.stickers.VoxelMesh
import java.awt.Color
import java.awt.Font
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.io.File
import javax.imageio.ImageIO
import javax.sound.sampled.AudioFileFormat
import javax.sound.sampled.AudioFormat
import javax.sound.sampled.AudioInputStream
import javax.sound.sampled.AudioSystem
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

// Rasterizador mínimo con z-buffer y la misma luz que SetMeshRenderer.
private const val CELL = 220
private const val SS = 2
private const val PX = CELL * SS

private class Lienzo {
    val rgb = IntArray(PX * PX) { 0x8A93A0 }
    val z = FloatArray(PX * PX) { -1e9f }
    private val ce = cos(0.33); private val se = sin(0.33)
    private val luz = doubleArrayOf(0.35, 0.85, 0.40).let { v -> val n = sqrt(v.sumOf { it * it }); DoubleArray(3) { v[it] / n } }

    /** Cámara a 7 anchos de figura, mirando un poco desde arriba al punto (0, 1.4, 0). */
    private fun project(x: Double, y: Double, zz: Double, out: DoubleArray) {
        val yy = y - 1.35
        val cy = yy * ce - zz * se
        val cz = yy * se + zz * ce
        val k = 7.0 / (7.0 - cz) * PX / 3.9
        out[0] = PX / 2 + x * k; out[1] = PX / 2 - cy * k; out[2] = cz
    }

    fun tri(p: DoubleArray, nx: Double, ny: Double, nz: Double, r: Double, g: Double, b: Double) {
        val n = sqrt(nx * nx + ny * ny + nz * nz).coerceAtLeast(1e-9)
        val l = min(0.62 + 0.95 * max(0.0, (nx * luz[0] + ny * luz[1] + nz * luz[2]) / n), 1.12)
        val c = (min(255.0, r * l * 255).toInt() shl 16) or (min(255.0, g * l * 255).toInt() shl 8) or min(255.0, b * l * 255).toInt()
        val a = DoubleArray(3); val bb = DoubleArray(3); val cc = DoubleArray(3)
        project(p[0], p[1], p[2], a); project(p[3], p[4], p[5], bb); project(p[6], p[7], p[8], cc)
        val area = (bb[0] - a[0]) * (cc[1] - a[1]) - (bb[1] - a[1]) * (cc[0] - a[0])
        if (abs(area) < 1e-9) return
        val x0 = max(0, minOf(a[0], bb[0], cc[0]).toInt()); val x1 = min(PX - 1, maxOf(a[0], bb[0], cc[0]).toInt() + 1)
        val y0 = max(0, minOf(a[1], bb[1], cc[1]).toInt()); val y1 = min(PX - 1, maxOf(a[1], bb[1], cc[1]).toInt() + 1)
        for (y in y0..y1) for (x in x0..x1) {
            val px = x + 0.5; val py = y + 0.5
            val w0 = ((bb[0] - px) * (cc[1] - py) - (bb[1] - py) * (cc[0] - px)) / area
            val w1 = ((cc[0] - px) * (a[1] - py) - (cc[1] - py) * (a[0] - px)) / area
            val w2 = 1 - w0 - w1
            if (w0 < 0 || w1 < 0 || w2 < 0) continue
            val d = (w0 * a[2] + w1 * bb[2] + w2 * cc[2]).toFloat()
            val i = y * PX + x
            if (d > z[i]) { z[i] = d; rgb[i] = c }
        }
    }

    fun mesh(m: VoxelMesh, mat: FloatArray) {
        val p = DoubleArray(9)
        var v = 0
        while (v < m.count) {
            for (k in 0..2) {
                val o = (v + k) * 9
                val x = m.data[o]; val y = m.data[o + 1]; val zz = m.data[o + 2]
                for (j in 0..2) p[k * 3 + j] = (mat[j] * x + mat[4 + j] * y + mat[8 + j] * zz + mat[12 + j]).toDouble()
            }
            val o = v * 9
            // Como en el shader: la normal pasa por la matriz del modelo (w = 0) y se normaliza.
            val n = DoubleArray(3) { j -> (mat[j] * m.data[o + 3] + mat[4 + j] * m.data[o + 4] + mat[8 + j] * m.data[o + 5]).toDouble() }
            tri(p, n[0], n[1], n[2], m.data[o + 6].toDouble(), m.data[o + 7].toDouble(), m.data[o + 8].toDouble())
            v += 3
        }
    }

    fun cube(x: Double, y: Double, zz: Double, s: Double, r: Double, g: Double, b: Double) {
        val h = s / 2
        for (axis in 0..2) for (side in intArrayOf(-1, 1)) {
            val c = Array(4) { k ->
                val u = if (k == 0 || k == 3) -h else h; val v = if (k < 2) -h else h
                val q = DoubleArray(3); q[axis] = side * h; q[(axis + 1) % 3] = u; q[(axis + 2) % 3] = v
                doubleArrayOf(x + q[0], y + q[1], zz + q[2])
            }
            val n = DoubleArray(3).also { it[axis] = side.toDouble() }
            tri(c[0] + c[1] + c[2], n[0], n[1], n[2], r, g, b)
            tri(c[0] + c[2] + c[3], n[0], n[1], n[2], r, g, b)
        }
    }
}

private fun cuadro(show: StickerShow, ms: Long, released: Long?): Pair<BufferedImage, Int> {
    val l = Lienzo()
    // La mesa no se pinta; la pegatina, un cuadrado blanco con su marco, como referencia.
    for ((side, y, shade) in listOf(Triple(0.8, 0.0, 0.95), Triple(0.55, 0.004, 0.1))) {
        val h = side / 2
        l.tri(doubleArrayOf(-h, y, h, h, y, h, h, y, -h), 0.0, 1.0, 0.0, shade, shade, shade)
        l.tri(doubleArrayOf(-h, y, h, h, y, -h, -h, y, -h), 0.0, 1.0, 0.0, shade, shade, shade)
    }
    val s = show.sample(ms, released)
    if (s != null) {
        l.mesh(show.body, s.matrix)
        for (i in 0 until s.cubeCount) {
            val c = s.cubes; val o = i * 8
            l.cube(c[o].toDouble(), c[o + 1].toDouble(), c[o + 2].toDouble(), c[o + 3].toDouble(), c[o + 4].toDouble(), c[o + 5].toDouble(), c[o + 6].toDouble())
        }
    }
    val big = BufferedImage(PX, PX, BufferedImage.TYPE_INT_RGB)
    big.setRGB(0, 0, PX, PX, l.rgb, 0, PX)
    val im = BufferedImage(CELL, CELL, BufferedImage.TYPE_INT_RGB)
    val g = im.createGraphics()
    g.drawImage(big.getScaledInstance(CELL, CELL, java.awt.Image.SCALE_AREA_AVERAGING), 0, 0, null)
    g.dispose()
    return im to (s?.cubeCount ?: 0)
}

@Suppress("UNCHECKED_CAST")
fun hoja(json: File, dir: File) {
    System.setProperty("java.awt.headless", "true")
    dir.mkdirs()
    var root = groovy.json.JsonSlurper().parse(json) as Map<String, Any>
    (root["stickers"] as? Map<String, Any>)?.let { root = it }
    val pictos = root["pictos"] as Map<String, List<String>>
    val palette = (root["palette"] as Map<String, String>).entries.associate { it.key[0] to Integer.parseInt(it.value.removePrefix("#"), 16) }
    val items = root["items"] as List<Map<String, Any>>
    val sfx = (root["sfx"] as Map<String, List<List<Any>>>)
    val errors = ArrayList<String>()

    class Fila(val nombre: String, val rows: List<String>, val anim: String, val parts: String, val seed: Int)
    val filas = ArrayList<Fila>()
    for (item in items) {
        val id = (item["id"] as Number).toInt(); val picto = item["picto"] as String
        val rows = pictos[picto]
        if (rows == null) { errors += "$id: no hay pictograma $picto"; continue }
        for ((k, s) in (item["shows"] as List<Map<String, String>>).withIndex()) {
            if (s["anim"] !in eu.futureforkids.valeria.ar.stickers.ShowNames.ANIMS) errors += "$id: anim desconocida ${s["anim"]}"
            if (s["parts"] !in eu.futureforkids.valeria.ar.stickers.ShowNames.PARTS) errors += "$id: parts desconocida ${s["parts"]}"
            if (s["sfx"] !in sfx) errors += "$id: sonido desconocido ${s["sfx"]}"
            filas += Fila("$id ${item["word"]} · ${s["anim"]} · ${s["parts"]}", rows, s["anim"]!!, s["parts"]!!, id * 10 + k)
        }
    }

    var maxCubes = 0; var maxVertices = 0
    val porHoja = 8
    for ((h, grupo) in filas.chunked(porHoja).withIndex()) {
        val im = BufferedImage(CELL * 8, (CELL + 18) * grupo.size, BufferedImage.TYPE_INT_RGB)
        val g = im.createGraphics()
        g.color = Color(0x20242C); g.fillRect(0, 0, im.width, im.height)
        g.font = Font("SansSerif", Font.PLAIN, 13)
        for ((r, f) in grupo.withIndex()) {
            val show = StickerShow(f.rows, palette, f.anim, f.parts, f.seed)
            maxVertices = max(maxVertices, show.body.count)
            val a = show.actMs.toLong()
            val instantes = listOf(40L to null, 220L to null, 500 + (a - 500) * 18 / 100 to null, 500 + (a - 500) * 38 / 100 to null,
                500 + (a - 500) * 55 / 100 to null, 500 + (a - 500) * 80 / 100 to null, a + 900 to null, a + 1700 to a + 1520)
            g.color = Color.WHITE
            g.drawString(f.nombre + "   (número ${a} ms)", 6, r * (CELL + 18) + 13)
            for ((c, par) in instantes.withIndex()) {
                val (cel, n) = cuadro(show, par.first, par.second)
                maxCubes = max(maxCubes, n)
                g.drawImage(cel, c * CELL, r * (CELL + 18) + 18, null)
                g.color = Color(0x20242C); g.drawString("${par.first}${if (par.second != null) " soltada" else ""}", c * CELL + 5, r * (CELL + 18) + 32)
            }
            // Barrido completo: el tope de cubos, que desaparezca al soltar y que nunca quede de canto.
            var t = 0L; var canto = 0L
            while (t <= 9100) {
                val s = show.sample(t, null)
                if (s != null) {
                    maxCubes = max(maxCubes, s.cubeCount)
                    val m = s.matrix
                    val frente = m[10] / sqrt((m[8] * m[8] + m[9] * m[9] + m[10] * m[10]).toDouble())
                    if (abs(frente) < 0.35) canto += 16
                }
                t += 16
            }
            if (canto > 450) errors += "${f.nombre}: de canto ${canto} ms"
            if (show.sample(9000, null) != null) errors += "${f.nombre}: no se va a los 9 s"
            if (show.sample(3000 + 350, 3000L) != null || show.sample(3000 + 300, 3000L) == null) errors += "${f.nombre}: no se encoge en 350 ms"
        }
        g.dispose()
        ImageIO.write(im, "png", File(dir, "hoja_%02d.png".format(h)))
    }

    val wav = File(dir, "sfx").apply { mkdirs() }
    for ((nombre, notas) in sfx) {
        val ns = notas.map { n ->
            fun d(i: Int, x: Double = 0.0) = (n.getOrNull(i) as? Number)?.toDouble() ?: x
            SfxNote(n[0] as String, d(1), d(2), d(3).toInt(), d(4).toInt(), d(5), d(6), d(7))
        }
        val pcm = SfxSynth.render(ns)
        val bytes = ByteArray(pcm.size * 2)
        for ((i, s) in pcm.withIndex()) { bytes[2 * i] = s.toInt().toByte(); bytes[2 * i + 1] = (s.toInt() shr 8).toByte() }
        val fmt = AudioFormat(SfxSynth.RATE.toFloat(), 16, 1, true, false)
        AudioSystem.write(AudioInputStream(ByteArrayInputStream(bytes), fmt, pcm.size.toLong()), AudioFileFormat.Type.WAVE, File(wav, "$nombre.wav"))
        val top = pcm.maxOfOrNull { abs(it.toInt()) } ?: 0
        var salto = 0
        for (i in 1 until pcm.size) salto = max(salto, abs(pcm[i] - pcm[i - 1]))
        println("sfx %-14s %5d ms  pico %.3f  salto máx %.3f  extremos %d %d".format(nombre, pcm.size * 1000 / SfxSynth.RATE, top / 32767.0, salto / 32767.0,
            pcm.firstOrNull() ?: 0, pcm.lastOrNull() ?: 0))
        if (top > 0.4501 * 32767 || pcm.isEmpty()) errors += "sonido $nombre: pico o vacío"
    }
    println("filas ${filas.size} · hojas ${(filas.size + porHoja - 1) / porHoja} · máx cubos $maxCubes · máx vértices de una figura $maxVertices")
    errors.forEach { println("✗ $it") }
    if (errors.isNotEmpty() || maxCubes > 160) kotlin.system.exitProcess(1)
}
