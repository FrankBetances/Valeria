package eu.futureforkids.valeria.ar.stickers

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.opengl.Matrix
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import eu.futureforkids.valeria.ar.marks.MarkSight
import eu.futureforkids.valeria.ar.marks.Rigid
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

class StickerShowSpec(val anim: String, val parts: String, val sfx: String)
class StickerItem(val id: Int, val mm: Int, val picto: String, val word: String, val voice: String, val face: String, val shows: List<StickerShowSpec>)

/** La clave `stickers` de la escena, tal como la arma src/steam/arStickers.ts. */
class StickerSpec(
    val free: Boolean,
    val items: Map<Int, StickerItem>,
    val pictos: Map<String, List<String>>,
    val palette: Map<Char, Int>,
    val sfx: Map<String, List<SfxNote>>,
    val hint: String,
    val found: String,
    val all: String,
    val mute: String,
    val unmute: String,
) {
    companion object {
        fun parse(o: JSONObject): StickerSpec {
            fun list(a: JSONArray?) = (0 until (a?.length() ?: 0)).map { a!!.getJSONObject(it) }
            val items = list(o.optJSONArray("items")).map { i ->
                StickerItem(
                    i.getInt("id"), i.getInt("mm"), i.optString("picto"), i.optString("word"), i.optString("voice"), i.optString("face"),
                    list(i.optJSONArray("shows")).map { StickerShowSpec(it.optString("anim"), it.optString("parts"), it.optString("sfx")) },
                )
            }
            val pictos = o.optJSONObject("pictos") ?: JSONObject()
            val palette = o.optJSONObject("palette") ?: JSONObject()
            val sfx = o.optJSONObject("sfx") ?: JSONObject()
            val labels = o.optJSONObject("labels") ?: JSONObject()
            return StickerSpec(
                free = o.optBoolean("free"),
                items = items.associateBy { it.id },
                pictos = pictos.keys().asSequence().associateWith { k -> pictos.getJSONArray(k).let { a -> (0 until a.length()).map { a.getString(it) } } },
                palette = palette.keys().asSequence().mapNotNull { k ->
                    val rgb = palette.getString(k).removePrefix("#").toIntOrNull(16)
                    if (k.length == 1 && rgb != null) k[0] to rgb else null
                }.toMap(),
                sfx = sfx.keys().asSequence().associateWith { k ->
                    val notes = sfx.getJSONArray(k)
                    (0 until notes.length()).map { n ->
                        val q = notes.getJSONArray(n)
                        SfxNote(q.getString(0), q.getDouble(1), q.getDouble(2), q.getInt(3), q.getInt(4), q.getDouble(5), q.optDouble(6, 0.0), q.optDouble(7, 0.0))
                    }
                },
                hint = labels.optString("hint"),
                found = labels.optString("found"),
                all = labels.optString("all"),
                mute = labels.optString("mute"),
                unmute = labels.optString("unmute"),
            )
        }
    }
}

/** La reacción que se está dibujando. La crea el hilo principal; GL la lee. */
class StickerRunning(
    val id: Int,
    val key: String,
    val show: StickerShow,
    val at: Rigid,
    val start: Long,
    @Volatile var releasedAt: Long? = null,
) {
    /** Solo hilo de GL. */
    var size = 0f
    var done = false
}

/** Lo que enseñan la palabra grande y la pantallita mientras dura una reacción. */
class StickerCard(val word: String, val picto: List<String>?, val face: String, val running: StickerRunning)

/**
 * Valeria+ · Une las pegatinas vivas: las lecturas de las marcas, qué reacción toca, los
 * eventos PEG para JS (sus temporizadores no corren con la escena delante) y el sonido.
 *
 * Hilos: [onSight] llega del lector de marcas y solo habla con el vigilante (sincronizado);
 * [drawGl] es del hilo de GL y solo lee campos volátiles; todo lo demás, y en particular
 * el estado de Compose, se toca únicamente desde el hilo principal.
 */
class StickerStage(
    context: Context,
    val spec: StickerSpec,
    private val setOf: (Int) -> String?,
    private val emit: (String) -> Unit,
) {
    private val app = context.applicationContext
    private val main = Handler(Looper.getMainLooper())
    private val watcher = StickerWatcher(spec.items.mapValues { it.value.mm })
    private val sfx = SfxPlayer(context)
    private val renderer = VoxelRenderer()
    private val loader = Executors.newSingleThreadExecutor()
    private val faces = ConcurrentHashMap<String, ImageBitmap>()

    // Estado de Compose: solo hilo principal.
    var card by mutableStateOf<StickerCard?>(null); private set
    var faceOn by mutableStateOf(false); private set
    var found by mutableStateOf<Pair<Int, Int>?>(null); private set
    var muted by mutableStateOf(false); private set
    var reacted by mutableStateOf(false); private set
    var playing by mutableStateOf(spec.free); private set

    // Lo que lee el hilo de GL.
    @Volatile private var running: StickerRunning? = null
    @Volatile private var discovered: Set<Int> = emptySet()
    @Volatile private var glPlaying = spec.free
    @Volatile var still = false; private set

    private val visits = HashMap<Int, Int>()
    private val celebrated = HashSet<String>()
    private var party: Party? = null
    private var closed = false

    private class Party(val set: String, val key: String, val rows: List<String>, val at: Rigid)

    private val toFace = Runnable {
        val r = running ?: return@Runnable
        faceOn = true
        emit("PEG:${r.id}:CARA")
    }
    private val overdue = Runnable { running?.let { finished(it) } }
    private val beat = object : Runnable {
        override fun run() {
            emit("PEG:LATIDO")
            main.postDelayed(this, BEAT_MS)
        }
    }

    // Solo hilo de GL: anillos.
    private val ringAlpha = HashMap<Int, Float>()
    private val ringColors: Map<Int, IntArray> = spec.items.mapValues { (_, item) ->
        val used = spec.pictos[item.picto].orEmpty().flatMap { it.toList() }.mapNotNull { spec.palette[it] }
        val bright = used.filter { ((it shr 16 and 255) * 3 + (it shr 8 and 255) * 6 + (it and 255)) / 10 > 60 }
        bright.groupingBy { it }.eachCount().entries.sortedByDescending { it.value }.take(3).map { it.key }
            .toIntArray().takeIf { it.isNotEmpty() } ?: intArrayOf(0x00C4BE)
    }
    private var lastDraw = 0L

    init {
        sfx.prepare(spec.sfx)
        found = if (spec.free) null else 0 to spec.items.size
        readAnimatorScale()
        val wanted = spec.items.values.mapTo(LinkedHashSet()) { it.face }
        wanted += NEUTRAL
        wanted += PARTY_FACE
        loader.execute {
            for (id in wanted) loadFace(id)
        }
    }

    // ── Caras del firmware ──────────────────────────────────────────────────

    private fun loadFace(id: String) {
        try {
            val options = BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.RGB_565 }
            app.assets.open("caras/$id.png").use { BitmapFactory.decodeStream(it, null, options) }?.let { faces[id] = it.asImageBitmap() }
        } catch (e: Throwable) {
            Log.w(TAG, "Falta la cara $id", e)
        }
    }

    /** Tira de fotogramas cuadrados, uno al lado del otro. */
    fun strip(id: String): ImageBitmap? = faces[id] ?: faces[NEUTRAL]

    // ── Ciclo de vida (hilo principal) ──────────────────────────────────────

    private fun readAnimatorScale() {
        still = Settings.Global.getFloat(app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }

    fun resume() {
        if (closed) return
        readAnimatorScale()
        main.removeCallbacks(beat)
        main.postDelayed(beat, BEAT_MS)
    }

    fun pause() {
        main.removeCallbacks(beat)
        abort()
        // Al volver, lo leído antes de la pausa ya no dice nada.
        watcher.clear()
    }

    fun close() {
        closed = true
        main.removeCallbacksAndMessages(null)
        running = null
        loader.shutdownNow()
        sfx.release()
    }

    /** Dentro de un set solo hay reacciones en la fase de juego. */
    fun setPlayingPhase(value: Boolean) {
        val now = spec.free || value
        if (now == playing) return
        playing = now
        glPlaying = now
        if (!now) abort()
    }

    fun toggleMute() {
        muted = !muted
        if (muted) sfx.stop()
    }

    private fun abort() {
        main.removeCallbacks(toFace)
        main.removeCallbacks(overdue)
        sfx.stop()
        if (running == null) return
        running = null
        card = null
        faceOn = false
        emit("PEG:FIN")
    }

    // ── Lecturas y toques ───────────────────────────────────────────────────

    /** Hilo del lector de marcas. */
    fun onSight(sight: MarkSight, lua: Rigid?) {
        val cam = CamView(sight.eye, sight.fx, sight.fy, sight.cx, sight.cy, sight.w, sight.h)
        val events = watcher.tick(SystemClock.uptimeMillis(), sight.reads.map { StickerRead(it.id, it.pose, it.pixels) }, cam, lua)
        if (events.isNotEmpty()) main.post { handle(events) }
    }

    /** Toque en la pantalla: `true` si cae sobre una pegatina. */
    fun touch(x: Float, y: Float, w: Float, h: Float, viewProj: FloatArray, radius: Float): Boolean {
        if (!playing) return false
        val out = FloatArray(4)
        var best: Int? = null
        var nearest = radius
        for ((id, pose) in watcher.known()) {
            Matrix.multiplyMV(out, 0, viewProj, 0, floatArrayOf(pose.t[0].toFloat(), pose.t[1].toFloat(), pose.t[2].toFloat(), 1f), 0)
            if (out[3] <= 0.0001f) continue
            val d = hypot((out[0] / out[3] * 0.5f + 0.5f) * w - x, (0.5f - out[1] / out[3] * 0.5f) * h - y)
            if (d < nearest) { nearest = d; best = id }
        }
        val id = best ?: return false
        handle(watcher.touch(SystemClock.uptimeMillis(), id))
        return true
    }

    private fun handle(events: List<StickerEvent>) {
        if (closed) return
        for (e in events) {
            when (e) {
                is StickerEvent.Covered -> if (playing) start(e.id, e.at)
                is StickerEvent.Released -> running?.let { r ->
                    // El número se termina aunque levanten al amigo enseguida.
                    if (r.id == e.id && r.releasedAt == null) {
                        r.releasedAt = maxOf(SystemClock.uptimeMillis() - r.start, r.show.actMs.toLong())
                    }
                }
            }
        }
    }

    private fun start(id: Int, at: Rigid) {
        val item = spec.items[id] ?: return
        val rows = spec.pictos[item.picto] ?: return
        if (item.shows.isEmpty()) return
        val visit = visits[id] ?: 0
        visits[id] = visit + 1
        val s = item.shows[visit % item.shows.size]
        main.removeCallbacks(toFace)
        main.removeCallbacks(overdue)
        val r = StickerRunning(id, item.picto, StickerShow(rows, spec.palette, s.anim, s.parts, id * 31 + visit), at, SystemClock.uptimeMillis())
        running = r
        card = StickerCard(item.word, rows, item.face, r)
        faceOn = false
        reacted = true

        discovered = discovered + id
        val set = setOf(id)
        val group = spec.items.keys.filter { set == null || setOf(it) == set }
        val n = group.count { it in discovered }
        found = n to group.size
        if (n == group.size && (set ?: "") !in celebrated) party = Party(set ?: "", item.picto, rows, at)

        emit("PEG:$id")
        if (!muted) sfx.play(s.sfx, item.voice)
        main.postDelayed(toFace, FACE_MS)
        // Por si GL no dibuja (cámara perdida) y nadie llega a dar el número por terminado.
        main.postDelayed(overdue, OVERDUE_MS)
    }

    private fun finished(r: StickerRunning) {
        if (closed || running !== r) return
        main.removeCallbacks(toFace)
        main.removeCallbacks(overdue)
        val p = party
        if (p == null) {
            running = null
            card = null
            faceOn = false
            emit("PEG:FIN")
            return
        }
        party = null
        celebrated += p.set
        val show = StickerShow(p.rows, spec.palette, "fiesta", "confeti", p.rows.hashCode())
        val next = StickerRunning(PARTY_ID, p.key, show, p.at, SystemClock.uptimeMillis(), PARTY_MS - EXIT_MS)
        running = next
        card = StickerCard(spec.all, null, PARTY_FACE, next)
        faceOn = true
        emit("PEG:TODAS")
        if (!muted) sfx.play(PARTY_SFX, "")
        main.postDelayed(overdue, OVERDUE_MS)
    }

    // ── Dibujo (hilo de GL) ─────────────────────────────────────────────────

    fun drawGl(viewProj: FloatArray, camX: Float, camY: Float, camZ: Float) {
        if (!glPlaying) return
        if (!renderer.begin()) return
        val now = SystemClock.uptimeMillis()
        val r = running
        drawRings(viewProj, now, r?.id)
        if (r != null) drawShow(r, viewProj, now, camX, camY, camZ)
        renderer.end()
    }

    private fun drawShow(r: StickerRunning, viewProj: FloatArray, now: Long, camX: Float, camY: Float, camZ: Float) {
        if (r.done) return
        val sample = r.show.sample(now - r.start, r.releasedAt)
        if (sample == null) {
            r.done = true
            main.post { finished(r) }
            return
        }
        val x = r.at.t[0].toFloat(); val y = r.at.t[1].toFloat(); val z = r.at.t[2].toFloat()
        if (r.size == 0f) r.size = (hypot(hypot(camX - x, camY - y), camZ - z) * 0.20f).coerceIn(0.06f, 0.16f)
        // De pie según la vertical del mundo y de cara a quien mira.
        val model = FloatArray(16)
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, x, y, z)
        Matrix.rotateM(model, 0, Math.toDegrees(atan2((camX - x).toDouble(), (camZ - z).toDouble())).toFloat(), 0f, 1f, 0f)
        Matrix.scaleM(model, 0, r.size, r.size, r.size)
        val body = FloatArray(16)
        if (still) Matrix.translateM(body, 0, model, 0, 0f, 0.5f, 0f)
        else Matrix.multiplyMM(body, 0, model, 0, sample.matrix, 0)
        renderer.drawBody(r.key, r.show.body, viewProj, body)
        if (!still) renderer.drawCubes(sample.cubes, sample.cubeCount, viewProj, model)
    }

    /** Un corro de cubitos alrededor de cada pegatina a la vista: «pon aquí a tu amigo». */
    private fun drawRings(viewProj: FloatArray, now: Long, busy: Int?) {
        val step = ((now - lastDraw).coerceIn(0L, 100L)) / FADE_MS
        lastDraw = now
        val visible = watcher.visible()
        val poses = watcher.known()
        val found = discovered
        val cubes = FloatArray(RING * 8)
        val model = FloatArray(16)
        val time = if (still) 0.0 else (now % 3_600_000L) / 1000.0
        for ((id, pose) in poses) {
            // Aparece y se va poco a poco: el lector pierde marcas a ratos y no debe parpadear.
            val target = if (id in visible && id != busy) 1f else 0f
            val alpha = (ringAlpha[id] ?: 0f).let { a -> if (a < target) minOf(target, a + step) else maxOf(target, a - step) }
            ringAlpha[id] = alpha
            if (alpha <= 0f) continue
            val item = spec.items[id] ?: continue
            val colors = ringColors[id] ?: continue
            val known = id in found
            val side = item.mm / 1000f
            val radius = side * 0.85f * (1f + 0.06f * sin(time * 2.2).toFloat())
            val cube = side * if (known) 0.09f else 0.15f
            for (i in 0 until RING) {
                val a = time * 0.35 + i * 2 * Math.PI / RING
                val rgb = colors[i % colors.size]
                val o = i * 8
                cubes[o] = radius * cos(a).toFloat()
                cubes[o + 1] = radius * sin(a).toFloat()
                cubes[o + 2] = cube * 0.6f
                cubes[o + 3] = cube
                cubes[o + 4] = (rgb shr 16 and 255) / 255f
                cubes[o + 5] = (rgb shr 8 and 255) / 255f
                cubes[o + 6] = (rgb and 255) / 255f
                cubes[o + 7] = 1f
            }
            Matrix.setIdentityM(model, 0)
            for (j in 0..2) { val axis = pose.axis(j); for (k in 0..2) model[j * 4 + k] = axis[k].toFloat() }
            for (k in 0..2) model[12 + k] = pose.t[k].toFloat()
            renderer.drawCubes(cubes, RING, viewProj, model, alpha * if (known) 0.35f else 1f)
        }
    }

    companion object {
        private const val TAG = "ValeriaArPegatinas"
        private const val NEUTRAL = "neutra"
        private const val PARTY_FACE = "exito"
        private const val PARTY_SFX = "fanfarria"
        private const val PARTY_ID = -1
        private const val PARTY_MS = 4_000L
        /** Lo que tarda StickerShow en meterse en la pegatina. */
        const val EXIT_MS = 350L
        private const val FACE_MS = 1_500L
        private const val OVERDUE_MS = 12_000L
        private const val BEAT_MS = 10_000L
        private const val FADE_MS = 300f
        private const val RING = 12
    }
}
