import eu.futureforkids.valeria.ar.marks.Rigid
import eu.futureforkids.valeria.ar.stickers.CamView
import eu.futureforkids.valeria.ar.stickers.StickerEvent
import eu.futureforkids.valeria.ar.stickers.StickerRead
import eu.futureforkids.valeria.ar.stickers.StickerWatcher
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/** Mesa simulada: pegatinas boca arriba y una tableta que las mira, a 90 ms por vuelta. */
private class Mesa(val sitios: Map<Int, DoubleArray>, semilla: Int = 1, val ruido: Double = 0.001, val fallo: Double = 0.0) {
    val w = StickerWatcher(sitios.keys.associateWith { 28 })
    val rnd = Random(semilla)
    var ojo = doubleArrayOf(0.0, 0.35, 0.35)
    var mira = doubleArrayOf(0.0, 0.0, 0.0)
    var lua: Rigid? = null
    val tapadas = HashSet<Int>()
    var t = 0L
    val sucesos = ArrayList<Pair<Long, StickerEvent>>()

    fun camara(): CamView {
        fun unit(v: DoubleArray) = sqrt(Rigid.dot(v, v)).let { n -> DoubleArray(3) { v[it] / n } }
        val j = DoubleArray(3) { ojo[it] + rnd.nextDouble(-ruido, ruido) }
        val z = unit(DoubleArray(3) { ojo[it] - mira[it] })
        val x = unit(Rigid.cross(doubleArrayOf(0.0, 1.0, 0.0), z))
        val y = Rigid.cross(z, x)
        return CamView(Rigid(doubleArrayOf(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]), j), 950.0, 950.0, 640.0, 360.0, 1280, 720)
    }

    fun vuelta() {
        t += 90
        val cam = camara()
        val reads = ArrayList<StickerRead>()
        for ((id, p) in sitios) {
            if (id in tapadas || rnd.nextDouble() < fallo) continue
            val d = DoubleArray(3) { p[it] - cam.pose.t[it] }
            val depth = -Rigid.dot(d, cam.pose.axis(2))
            val u = 640 + 950 * Rigid.dot(d, cam.pose.axis(0)) / depth
            val v = 360 - 950 * Rigid.dot(d, cam.pose.axis(1)) / depth
            if (depth <= 0 || u < 0 || u > 1280 || v < 0 || v > 720 || 950 * 0.028 / depth < 16) continue
            val q = DoubleArray(3) { p[it] + rnd.nextDouble(-ruido, ruido) }
            reads += StickerRead(id, Rigid.fromAxes(doubleArrayOf(1.0, 0.0, 0.0), doubleArrayOf(0.0, 0.0, -1.0), q), 950 * 0.028 / depth)
        }
        for (e in w.tick(t, reads, cam, lua)) sucesos += t to e
    }

    fun ms(n: Int, antes: (Double) -> Unit = {}) { val k = n / 90; for (i in 1..k) { antes(i.toDouble() / k); vuelta() } }
    fun reacciones() = sucesos.map { it.second }.filterIsInstance<StickerEvent.Covered>().map { it.id }
    fun sueltas() = sucesos.map { it.second }.filterIsInstance<StickerEvent.Released>().map { it.id }
}

fun logica() {
    var rojas = 0
    fun prueba(nombre: String, ok: Boolean, dato: Any) {
        println("%s %-58s %s".format(if (ok) "✓" else "✗", nombre, dato)); if (!ok) rojas++
    }
    val una = mapOf(7 to doubleArrayOf(0.0, 0.0, 0.0))
    val tres = mapOf(1 to doubleArrayOf(-0.05, 0.0, 0.0), 2 to doubleArrayOf(0.0, 0.0, 0.0), 3 to doubleArrayOf(0.06, 0.0, 0.0))

    Mesa(una).run {
        ms(1000); val t0 = t; tapadas += 7; ms(3000)
        prueba("recién vista (1 s) y tapada → 1, en menos de 900 ms", reacciones() == listOf(7) && sucesos[0].first - t0 < 900, "a los ${sucesos.firstOrNull()?.first?.minus(t0)} ms")
    }
    Mesa(una).run {
        ms(2700); val t0 = t; tapadas += 7; ms(3000)
        prueba("tapar → 1 reacción", reacciones() == listOf(7), "${reacciones()} a los ${sucesos.firstOrNull()?.first?.minus(t0)} ms")
        tapadas -= 7; ms(900)
        prueba("destapar → 1 suelta", sueltas() == listOf(7), sueltas())
        tapadas += 7; ms(2000)
        prueba("destapar y volver a tapar → 2", reacciones() == listOf(7, 7), reacciones())
    }
    for (n in 1..3) Mesa(una).run {
        repeat(20) { ms(1800); tapadas += 7; ms(90 * n); tapadas -= 7 }
        prueba("fallo de lectura de $n vueltas → 0", reacciones().isEmpty(), reacciones().size)
    }
    Mesa(una).run {
        ms(1800)
        ms(1200) { mira = doubleArrayOf(1.2 * it, 0.0, 0.0) }; ms(3000)
        prueba("girar la tableta a otro lado → 0", reacciones().isEmpty(), reacciones())
        ms(1200) { mira = doubleArrayOf(1.2 * (1 - it), 0.0, 0.0) }; ms(1500)
        prueba("y volver → 0", reacciones().isEmpty(), reacciones())
    }
    // Mirando a otro lado DESPUÉS de que la marca deje de leerse y volviendo, tapada: tampoco.
    Mesa(una).run {
        ms(1800); tapadas += 7
        ms(180); mira = doubleArrayOf(1.2, 0.0, 0.0); ms(900); mira = doubleArrayOf(0.0, 0.0, 0.0); ms(3000)
        prueba("perdida mientras se gira la tableta → 0", reacciones().isEmpty(), reacciones())
    }
    Mesa(una).run {
        ms(1800)
        ms(1500) { ojo = doubleArrayOf(0.0, 0.35 + 1.0 * it, 0.35 + 1.0 * it) }; ms(3000)
        prueba("alejarse deprisa → 0", reacciones().isEmpty(), reacciones())
    }
    Mesa(una).run {
        // Despacio, hasta donde la marca ya no se lee (16 px): 0,17 m/s.
        ojo = doubleArrayOf(0.0, 0.80, 0.80); ms(1800)
        ms(5000) { ojo = doubleArrayOf(0.0, 0.80 + 0.60 * it, 0.80 + 0.60 * it) }; ms(3000)
        prueba("alejarse despacio hasta no leerla → 0", reacciones().isEmpty(), reacciones())
    }
    Mesa(una).run {
        repeat(20) { ms(1800); tapadas += 7; ms(270); tapadas -= 7 }   // 270 ms sin leer, 360 ms desde la última lectura
        ms(900)
        prueba("mano cruzando 250 ms, veinte veces → 0", reacciones().isEmpty(), reacciones().size)
    }
    Mesa(una).run {
        // Rodeando la mesa a 60°/s (0,37 m/s) sin perder la marca de vista.
        ms(2700); tapadas += 7
        ms(900) { val a = it * 1.05; ojo = doubleArrayOf(0.35 * sin(a), 0.35, 0.35 * cos(a)) }; ms(2000)
        prueba("tapada mientras la tableta se mueve → 0", reacciones().isEmpty(), reacciones())
    }
    Mesa(tres).run {
        ms(1800); tapadas += tres.keys; ms(3000)
        prueba("tapar tres a la vez → 1 (la del medio)", reacciones() == listOf(2), reacciones())
        tapadas.clear(); ms(900)
        prueba("y al destapar, una sola suelta", sueltas() == listOf(2), sueltas())
    }
    for ((orden, ids) in listOf("a la vez" to listOf(0, 0, 0), "con 90 ms entre ellas" to listOf(1, 0, 2))) Mesa(tres).run {
        ms(1800); lua = Rigid.upright(0.0, doubleArrayOf(0.065, 0.0, 0.005))
        for (k in 0..2) { for (i in 0..2) if (ids[i] == k) tapadas += i + 1; if (ids.max() > 0) vuelta() }
        ms(3000)
        prueba("Lúa encima de tres ($orden) → 1, la suya", reacciones() == listOf(3), reacciones())
    }
    Mesa(mapOf(1 to doubleArrayOf(-0.15, 0.0, 0.0), 2 to doubleArrayOf(0.15, 0.0, 0.0))).run {
        ms(1800); lua = Rigid.upright(0.0, doubleArrayOf(0.16, 0.0, 0.0)); tapadas += 2; ms(2000)
        prueba("Lúa encima de una → 1, la suya", reacciones() == listOf(2), reacciones())
        ms(3000)
        prueba("Lúa quieta encima → no repite", reacciones() == listOf(2), reacciones())
    }
    Mesa(una).run {
        // Vista una sola vez (nunca firme) y Lúa llega encima.
        vuelta(); tapadas += 7; ms(900); val antes = reacciones()
        lua = Rigid.upright(0.0, doubleArrayOf(0.01, 0.0, 0.0)); ms(900)
        prueba("sin haber estado firme: sola no, con Lúa encima sí", antes.isEmpty() && reacciones() == listOf(7), "$antes → ${reacciones()}")
    }
    Mesa(una).run {
        ms(900)
        val a = w.touch(t, 7).size; val b = w.touch(t + 500, 7).size
        ms(4500)
        val c = w.touch(t, 7).size
        prueba("tocar reacciona; activa no; después otra vez", a == 1 && b == 0 && c == 1 && sueltas() == listOf(7), "$a $b $c sueltas ${sueltas()}")
        prueba("tocar una nunca vista o ajena → nada", w.touch(t, 99).isEmpty() && StickerWatcher(mapOf(1 to 28)).touch(0, 1).isEmpty(), "")
    }
    Mesa(una).run {
        ms(900); val v = w.visible() == setOf(7); tapadas += 7; ms(900)
        prueba("visible() y known()", v && w.visible().isEmpty() && w.known().keys == setOf(7), "${w.visible()} ${w.known().keys}")
        w.clear(); prueba("clear() lo olvida todo", w.known().isEmpty() && w.visible().isEmpty(), "")
    }

    // 60 s sin taparla, fallando al azar el 25 % de las vueltas, con ±1 mm de ruido.
    var falsas = 0; var semillas = 0
    for (s in 1..200) Mesa(una, semilla = s, fallo = 0.25).run {
        ms(60_000); falsas += reacciones().size; if (reacciones().isNotEmpty()) semillas++
    }
    var otras = 0
    for (s in 201..1200) Mesa(una, semilla = s, fallo = 0.25).run { ms(60_000); otras += reacciones().size }
    println("  (aparte, semillas 201 a 1200: $otras falsas en 1000 minutos)")
    prueba("25 % de fallos, 60 s, 200 semillas → 0 falsas", falsas == 0, "$falsas falsas en $semillas semillas (${200 * 666} vueltas)")
    // Y con esas mismas pérdidas, ¿tarda mucho en reaccionar cuando sí se tapa?
    val tardan = ArrayList<Long>(); var sin = 0
    for (s in 1..200) Mesa(una, semilla = s, fallo = 0.25).run {
        ms(5000); val antes = reacciones().size; val t0 = t; tapadas += 7; ms(3000)
        if (reacciones().size > antes) tardan += sucesos.last().first - t0 else sin++
    }
    tardan.sort()
    println("  (tapándola con 25 % de fallos: reacciona ${tardan.size}/200, mediana ${tardan.getOrNull(tardan.size / 2)} ms, máximo ${tardan.lastOrNull()} ms)")
    for (f in listOf(0.0, 0.05, 0.10)) {
        val d = ArrayList<Long>(); var n = 0; var fal = 0
        for (s in 1..200) Mesa(una, semilla = s, fallo = f).run {
            ms(20_000); fal += reacciones().size; val antes = reacciones().size; val t0 = t; tapadas += 7; ms(3000)
            if (reacciones().size > antes) d += sucesos.last().first - t0 else n++
        }
        d.sort()
        println("  (fallos ${(f * 100).toInt()} %: falsas $fal en 200×20 s; al tapar reacciona ${d.size}/200, mediana ${d.getOrNull(d.size / 2)} ms, máximo ${d.lastOrNull()} ms)")
    }
    println(if (rojas == 0) "\nTODO EN VERDE" else "\n$rojas EN ROJO")
    if (rojas > 0) kotlin.system.exitProcess(1)
}
