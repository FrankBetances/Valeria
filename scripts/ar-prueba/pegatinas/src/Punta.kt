import boofcv.struct.image.GrayU8
import eu.futureforkids.valeria.ar.marks.Rigid
import eu.futureforkids.valeria.ar.marks.SetMarkDetector
import eu.futureforkids.valeria.ar.stickers.CamView
import eu.futureforkids.valeria.ar.stickers.StickerEvent
import eu.futureforkids.valeria.ar.stickers.StickerRead
import eu.futureforkids.valeria.ar.stickers.StickerWatcher
import java.io.File
import javax.imageio.ImageIO

/** Fotos de escena.py → detector de la app → StickerWatcher. */
@Suppress("UNCHECKED_CAST")
fun punta(dir: File) {
    val v = groovy.json.JsonSlurper().parse(File(dir, "secuencia.json")) as Map<String, Any>
    fun d(x: Any?) = (x as Number).toDouble()
    fun vec(x: Any?) = (x as List<Any>).map { d(it) }.toDoubleArray()
    val mm = (v["marcas"] as Map<String, Any>).entries.associate { it.key.toInt() to d(it.value).toInt() }
    val det = SetMarkDetector { mm[it] }
    val watcher = StickerWatcher(mm)
    val (fx, fy, cx, cy) = listOf("fx", "fy", "cx", "cy").map { d(v[it]) }
    val target = d(v["tapada"]).toInt()
    val covered = ArrayList<Int>(); val released = ArrayList<Int>()
    println("pegatina que se tapa: $target")
    for ((k, f) in (v["fotos"] as List<Map<String, Any>>).withIndex()) {
        val im = ImageIO.read(File(dir, "${f["foto"]}.png"))
        val g = GrayU8(im.width, im.height)
        for (y in 0 until im.height) for (x in 0 until im.width) g.set(x, y, im.raster.getSample(x, y, 0))
        val cam = Rigid(vec(f["R"]), vec(f["t"]))
        val reads = det.detect(g, fx, fy, cx, cy).map { StickerRead(it.id, cam * it.inCamera, it.pixels) }
        val ev = watcher.tick(1000L + 90 * k, reads, CamView(cam, fx, fy, cx, cy, g.width, g.height), null)
        for (e in ev) if (e is StickerEvent.Covered) covered += e.id else released += e.id
        println("%2d %-6s leídas %-40s %s".format(k, if (f["bloque"] as Boolean) "bloque" else "", reads.map { it.id }.sorted().joinToString(","),
            ev.joinToString { (if (it is StickerEvent.Covered) "TAPADA " else "SUELTA ") + it.id }))
    }
    val ok = covered == listOf(target) && released == listOf(target)
    println("tapadas $covered · sueltas $released → ${if (ok) "✓" else "✗"}")
    if (!ok) kotlin.system.exitProcess(1)
}
