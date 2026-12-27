import boofcv.struct.image.GrayU8
import eu.futureforkids.valeria.ar.marks.MarkSpec
import eu.futureforkids.valeria.ar.marks.Rigid
import eu.futureforkids.valeria.ar.marks.SetMarkDetector
import eu.futureforkids.valeria.ar.marks.SetRecognizer
import java.io.File
import javax.imageio.ImageIO
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.random.Random

/** Lee las fotos de escenas.py con el detector de la app y compara con lo que se puso en la escena. */
private fun gray(f: File): GrayU8 {
    val im = ImageIO.read(f)
    val g = GrayU8(im.width, im.height)
    val r = im.raster
    for (y in 0 until im.height) for (x in 0 until im.width) g.set(x, y, r.getSample(x, y, 0))
    return g
}

@Suppress("UNCHECKED_CAST")
fun main(args: Array<String>) {
    val dir = File(args[0])
    val v = groovy.json.JsonSlurper().parse(File(dir, "verdad.json")) as Map<String, Any>
    fun d(x: Any?) = (x as Number).toDouble()
    fun vec(x: Any?) = (x as List<Any>).map { d(it) }.toDoubleArray()
    fun specs(x: Any?) = (x as List<Map<String, Any>>).map {
        MarkSpec(d(it["id"]).toInt(), d(it["mm"]).toInt(), it["code"] as String, it["base"] as Boolean, Rigid.fromAxes(vec(it["x"]), vec(it["y"]), vec(it["p"])))
    }
    val lua = specs(v["lua"])
    val sets = (v["sets"] as Map<String, Any>).mapValues { specs(it.value) }
    val mm = (lua + sets.values.flatten()).associate { it.id to it.mm }
    val setOf = lua.associate { it.id to SetRecognizer.LUA } + sets.flatMap { (s, m) -> m.map { it.id to s } }
    val det = SetMarkDetector { mm[it] }
    val (fx, fy, cx, cy) = listOf("fx", "fy", "cx", "cy").map { d(v[it]) }
    var bad = 0
    val best = HashMap<String, Pair<Double, Double>>()
    for (f in v["fotos"] as List<Map<String, Any>>) {
        val id = f["foto"] as String; val s = f["set"] as String
        val cam = Rigid(vec(f["R"]), vec(f["t"]))
        val g = gray(File(dir, "$id.png"))
        det.detect(g, fx, fy, cx, cy)
        val t0 = System.nanoTime()
        val reads = det.detect(g, fx, fy, cx, cy)
        val ms = (System.nanoTime() - t0) / 1e6
        val rec = SetRecognizer(setOf)
        val rnd = Random(1)
        // Tres lecturas seguidas, con el temblor de seguimiento de ARCore (±1 mm).
        for (k in 0..2) for (r in reads) {
            val w = cam * r.inCamera
            rec.add(r.id, Rigid(w.r, DoubleArray(3) { w.t[it] + rnd.nextDouble(-0.001, 0.001) }), 100L * k)
        }
        val marks = rec.marks(300)
        val known = if (s == SetRecognizer.LUA) lua else sets[s]!!
        val truth = (f["lua"] as? List<Any>)?.let { val p = vec(it); Rigid.upright(p[3], doubleArrayOf(p[0], p[1], p[2])) } ?: Rigid.upright(0.0, DoubleArray(3))
        val pose = SetRecognizer.locate(known, marks)
        val name = rec.identify(marks)
        val alien = marks.filter { setOf[it.id] != s }
        val e = pose?.let { Rigid.dist(it.t, truth.t) * 1000 }
        val a = pose?.let { var q = atan2(it.r[2], it.r[0]) - atan2(truth.r[2], truth.r[0]); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; abs(q) * 180 / PI }
        val placed = pose?.let { SetRecognizer.place(it, known, marks).count { p -> p.inPlace } } ?: 0
        println("%-7s %3.0f ms  leídas %-28s %-5s %s".format(id, ms, reads.joinToString(",") { "${it.id}/${it.pixels.toInt()}px" }, name ?: "—",
            if (e == null) "sin fijar" else "error %.1f mm %.1f°, en su sitio %d de %d".format(e, a, placed, marks.size)))
        (f["barco"] as? Number)?.let { g ->
            val m = marks.firstOrNull { it.id == 120 }
            val roll = m?.let { SetRecognizer.roll(truth, known.first { it.id == 120 }, it.pose) * 180 / PI }
            println("   barco puesto a %d°, medido %s".format(g.toInt(), roll?.let { "%.1f°".format(it) } ?: "—"))
            if (roll == null || abs(roll - g.toDouble()) > 2) { println("   ✗ inclinación mala"); bad++ }
        }
        if (alien.isNotEmpty()) { println("   ✗ marcas de otro set: ${alien.map { it.id }}"); bad++ }
        if (e != null && (e < (best[s]?.first ?: 1e9))) best[s] = e to a!!
        // 30 mm: lo peor medido es una sola marca pequeña vista de lado; en el teléfono se corrige al acercarse.
        if (f["barco"] == null && e != null && (e > 30 || a!! > 6)) { println("   ✗ postura mala"); bad++ }
    }
    val asked = (v["fotos"] as List<Map<String, Any>>).map { it["set"] as String }.toSet()
    val lost = asked - best.keys
    println("\nReconocidos y fijados desde alguna de sus vistas: ${best.size} de ${asked.size}" + if (lost.isEmpty()) "" else " · sin fijar: $lost")
    if (bad > 0 || lost.isNotEmpty()) kotlin.system.exitProcess(1)
}
