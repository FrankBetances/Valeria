package eu.futureforkids.valeria.ar

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Paint
import android.graphics.Typeface
import android.media.AudioManager
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.Surface
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.google.ar.core.Frame
import com.google.ar.core.Plane
import com.google.ar.core.Pose
import com.google.ar.core.TrackingState
import eu.futureforkids.valeria.ar.marks.MarkSpec
import eu.futureforkids.valeria.ar.marks.MarkWorker
import eu.futureforkids.valeria.ar.marks.Rigid
import eu.futureforkids.valeria.ar.marks.SetRecognizer
import eu.futureforkids.valeria.ar.session.ArCoreSession
import eu.futureforkids.valeria.ar.session.ArRenderer
import eu.futureforkids.valeria.ar.sets.SetMeshRenderer
import eu.futureforkids.valeria.ar.stickers.StickerSpec
import eu.futureforkids.valeria.ar.stickers.StickerStage
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import org.json.JSONArray
import org.json.JSONObject

/**
 * Valeria+ · Escena de un set sobre la mesa (9/11/2026).
 *
 * Cámara trasera con ARCore. Desde el 27/12/2026 la cámara RECONOCE los sets y
 * a Lúa V6 por las marcas AprilTag de sus piezas (paquete marks): dice qué set
 * es, coloca encima su montaje, sabe qué piezas están en su sitio y dónde está
 * Lúa, y confirma sola los pasos que se pueden ver. Sin marcas todo sigue como
 * antes: el adulto toca la mesa y confirma cada paso con su botón, que nunca
 * desaparece. Cada paso avisa en vivo a JS (ValeriaArModule.emitSceneEvent)
 * para que la Lúa física ponga su cara.
 *
 * La imagen se mira en la memoria del aparato para buscar esas marcas y se pisa
 * con la siguiente. No se guarda, no se envía y no se analizan personas.
 * La escena llega de JS en JSON (src/steam/arScenes.ts): una sola fuente.
 */
class ValeriaArSceneActivity : ComponentActivity() {

    private lateinit var arSession: ArCoreSession
    private var glView: GLSurfaceView? = null
    private var renderer: ArRenderer? = null
    private val main = Handler(Looper.getMainLooper())
    private var installRetries = 0
    private var finished = false

    private lateinit var spec: SceneSpec

    // Estado compartido entre el hilo de GL (escribe) y Compose (lee).
    @Volatile private var snapshot: ProjectionSnapshot? = null
    @Volatile private var pendingTap: Offset? = null
    @Volatile private var anchor: com.google.ar.core.Anchor? = null
    @Volatile private var planesFound = false

    private var confirmed by mutableStateOf(setOf<String>())
    private var lastEvent by mutableStateOf<String?>(null)
    private var anchored by mutableStateOf(false)
    private var tableSeen by mutableStateOf(false)

    // Piezas 3D del set: paso del manual que se enseña (== nº de pasos: jugar)
    // y si el modelo se ve. Compose escribe, el hilo de GL lee.
    private var step by mutableIntStateOf(0)
    private var modelShown by mutableStateOf(true)
    @Volatile private var glStep = 0
    @Volatile private var glModelShown = true
    private var meshRenderer: SetMeshRenderer? = null
    private var stickers: StickerStage? = null

    // Lo que reconoce la cámara. `worker` escribe desde su hilo; GL y Compose leen.
    private var worker: MarkWorker? = null
    private lateinit var recognizer: SetRecognizer
    @Volatile private var sight = Sight()
    @Volatile private var wanted: Rigid? = null       // sitio que pide la última lectura para el set
    @Volatile private var anchorPose: Rigid? = null   // sitio en el que está anclado ahora
    @Volatile private var byMarks = false             // anclado por las marcas, no por el toque
    @Volatile private var anchoredAt = 0L
    @Volatile private var viewProj: FloatArray? = null
    private val start = HashMap<Int, DoubleArray>()   // dónde estaba cada marca al empezar a jugar
    private var startYaw: Double? = null
    private val auto = HashSet<String>()
    private var tilted = false
    private var astray = false
    private var seenCount by mutableIntStateOf(0)
    private var luaSeen by mutableStateOf(false)
    private var stepsDone by mutableStateOf(setOf<Int>())
    private var other by mutableStateOf<String?>(null)

    private val cameraPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) startPipeline() else finishWith("denied")
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        spec = SceneSpec.parse(intent.getStringExtra(EXTRA_SPEC))
        arSession = ArCoreSession(this, rear = true)
        meshRenderer = SetMeshRenderer(assets)
        recognizer = SetRecognizer(spec.owners.mapValues { it.value.first })
        if (!spec.find) spec.stickers?.let { s ->
            stickers = StickerStage(this, s, { spec.owners[it]?.first }, ValeriaArModule::emitSceneEvent)
                .also { it.setPlayingPhase(playingAt(0)) }
            volumeControlStream = AudioManager.STREAM_MUSIC
        }
        if (spec.owners.isNotEmpty() || stickers != null) {
            worker = MarkWorker({ spec.stickers?.items?.get(it)?.mm ?: spec.owners[it]?.second }) { onMarks(it) }
                .also { w -> stickers?.let { stage -> w.onSight = { stage.onSight(it, sight.lua) } } }
        }

        setContentView(
            ComposeView(this).apply {
                setContent {
                    SceneOverlay(
                        spec = spec,
                        snapshot = { snapshot },
                        confirmed = confirmed,
                        lastEvent = lastEvent,
                        anchored = anchored,
                        tableSeen = tableSeen,
                        step = step,
                        modelShown = modelShown,
                        sight = { sight },
                        viewProj = { viewProj },
                        seenCount = seenCount,
                        luaSeen = luaSeen,
                        stepsDone = stepsDone,
                        other = other,
                        stickers = stickers,
                        onOther = { finishWith("found", target = other) },
                        onStep = {
                            step = it; glStep = it
                            stickers?.setPlayingPhase(playingAt(it))
                            // Con la maqueta de verdad reconocida debajo, jugando estorba su copia.
                            if (byMarks) { modelShown = it < (spec.model?.steps?.size ?: 0); glModelShown = modelShown }
                            synchronized(start) { start.clear(); startYaw = null; auto.clear(); tilted = false; astray = false }
                        },
                        onToggleModel = { modelShown = !modelShown; glModelShown = modelShown },
                        onTap = { at, w, h, radius ->
                            val vp = viewProj
                            val hit = vp != null && stickers?.touch(at.x, at.y, w, h, vp, radius) == true
                            if (!hit && anchor == null && !spec.find && spec.stickers?.free != true) pendingTap = at
                        },
                        onEvent = { id -> confirm(id) },
                        onReplace = {
                            anchor?.detach(); anchor = null; anchored = false
                            synchronized(recognizer) { recognizer.clear() }
                            byMarks = false; wanted = null; anchorPose = null
                        },
                        onClose = { finishWith("completed") },
                    )
                }
            }
        )

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { finishWith("completed") }
        })

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            startPipeline()
        } else {
            cameraPermission.launch(Manifest.permission.CAMERA)
        }
    }

    private fun playingAt(i: Int) = i >= (spec.model?.steps?.size ?: 0)

    private fun confirm(id: String) {
        confirmed = confirmed + id
        lastEvent = id
        ValeriaArModule.emitSceneEvent(id)
    }

    private fun startPipeline() {
        if (isFinishing || isDestroyed || glView != null) return
        if (!arSession.ensureCreated()) {
            val reason = arSession.unavailable
            if (reason == null && installRetries < 4) {
                installRetries++
                main.postDelayed({ startPipeline() }, 2_500L)
                return
            }
            finishWith("unsupported", reason?.name)
            return
        }
        val r = ArRenderer(
            session = arSession,
            onFrame = { frame -> onGlFrame(frame) },
            onGlError = { runOnUiThread { finishWith("aborted") } },
        )
        renderer = r
        val gl = GLSurfaceView(this).apply {
            preserveEGLContextOnPause = true
            setEGLContextClientVersion(2)
            setEGLConfigChooser(8, 8, 8, 8, 16, 0)
            setRenderer(r)
            renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
        }
        glView = gl
        val root = findViewById<ViewGroup>(android.R.id.content)
        root.addView(gl, 0, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        r.setDisplayRotation(displayRotation())
        if (!arSession.resume()) { finishWith("aborted", "CAMERA_BUSY"); return }
        gl.onResume()
    }

    /** Hilo de GL: planos, toque del adulto, ancla y matrices para Compose. */
    private fun onGlFrame(frame: Frame) {
        val camera = frame.camera
        if (camera.trackingState != TrackingState.TRACKING) return
        val session = arSession.session ?: return

        if (!planesFound) {
            planesFound = session.getAllTrackables(Plane::class.java)
                .any { it.trackingState == TrackingState.TRACKING && it.type == Plane.Type.HORIZONTAL_UPWARD_FACING }
            if (planesFound) runOnUiThread { tableSeen = true }
        }

        val now = SystemClock.uptimeMillis()
        worker?.let { w -> if (w.ready(now)) arSession.acquireImage(frame)?.use { w.submit(it, camera, now) } }
        followMarks(session, now)

        val tap = pendingTap
        if (tap != null && anchor == null) {
            pendingTap = null
            val hit = frame.hitTest(tap.x, tap.y).firstOrNull { h ->
                val t = h.trackable
                t is Plane && t.type == Plane.Type.HORIZONTAL_UPWARD_FACING && t.isPoseInPolygon(h.hitPose)
            }
            if (hit != null) {
                // El escenario mira a la tableta: +z local apunta a la cámara.
                val hp = hit.hitPose
                val cp = camera.pose
                val yaw = atan2(cp.tx() - hp.tx(), cp.tz() - hp.tz())
                val q = floatArrayOf(0f, sin(yaw / 2f), 0f, cos(yaw / 2f))
                anchor = session.createAnchor(Pose(floatArrayOf(hp.tx(), hp.ty(), hp.tz()), q))
                byMarks = false
                runOnUiThread { anchored = true }
            }
        }

        val view = FloatArray(16)
        val proj = FloatArray(16)
        val model = FloatArray(16)
        camera.getViewMatrix(view, 0)
        camera.getProjectionMatrix(proj, 0, 0.05f, 20f)
        val vp = FloatArray(16)
        val mvp = FloatArray(16)
        Matrix.multiplyMM(vp, 0, proj, 0, view, 0)
        viewProj = vp
        val a = anchor
        if (a == null) {
            snapshot = null
        } else if (a.trackingState == TrackingState.TRACKING) {
            a.pose.toMatrix(model, 0)
            Matrix.multiplyMM(mvp, 0, vp, 0, model, 0)
            snapshot = ProjectionSnapshot(mvp)
            drawSetModel(vp, model)
        }
        // Las pegatinas no necesitan ancla: viven donde está cada marca.
        val eye = camera.pose
        stickers?.drawGl(vp, eye.tx(), eye.ty(), eye.tz())
    }

    /** Hilo del lector: qué set es, dónde está, qué piezas están en su sitio y dónde está Lúa. */
    private fun onMarks(reads: List<Pair<Int, Rigid>>) {
        if (finished) return
        val now = SystemClock.uptimeMillis()
        val marks = synchronized(recognizer) {
            reads.forEach { (id, w) -> recognizer.add(id, w, now) }
            recognizer.marks(now)
        }
        if (spec.stickers?.free == true && !spec.find) {
            // «Pegatinas vivas»: ni set ni ancla; de todo esto solo hace falta saber dónde está Lúa.
            sight = Sight(lua = SetRecognizer.locate(spec.luaMarks, marks) ?: sight.lua)
            return
        }
        val name = recognizer.identify(marks)
        if (spec.find) {
            if (name != null) runOnUiThread { finishWith("found", target = name) }
            return
        }
        val here = spec.marks.isNotEmpty()
        val mine = marks.filter { m -> spec.marks.any { it.id == m.id } }
        val playing = glStep >= (spec.model?.steps?.size ?: 0)
        if (here && mine.isNotEmpty() && !(playing && byMarks)) {
            // Jugando no se recoloca: las piezas se mueven porque se está jugando con ellas.
            wanted = SetRecognizer.locate(spec.marks, mine) ?: if (anchor == null) SetRecognizer.locate(spec.marks, mine, loose = true) else wanted
        }
        val set = anchorPose
        val placed = if (set != null) SetRecognizer.place(set, spec.marks, mine) else emptyList()
        val lua = SetRecognizer.locate(spec.luaMarks, marks) ?: sight.lua
        val seen = sight.seen + mine.map { it.id }
        val good = (sight.inPlace - mine.map { it.id }.toSet()) + placed.filter { it.inPlace }.map { it.spec.id }
        sight = Sight(placed, mine, lua, seen, good)
        val done = spec.model?.steps.orEmpty().indices.filter { i -> spec.stepMarks(i).let { s -> s.isNotEmpty() && good.containsAll(s) } }.toSet()
        val foreign = name?.takeIf { it != spec.id && it != SetRecognizer.LUA && mine.isEmpty() }
        runOnUiThread {
            seenCount = seen.size; luaSeen = lua != null; stepsDone = done
            if (foreign != null || mine.isNotEmpty()) other = foreign
        }
        if (playing && anchor != null) autoConfirm(marks, lua)
    }

    /**
     * Los pasos que la cámara puede ver: una pieza que se ha movido, dos que se han juntado, Lúa
     * que ha girado. Un paso se confirma solo una vez; el botón del adulto sigue ahí para todos.
     */
    private fun autoConfirm(marks: List<SetRecognizer.Mark>, lua: Rigid?) = synchronized(start) {
        val at = marks.associate { it.id to it.pose.t }
        at.forEach { (id, t) -> start.getOrPut(id) { t } }
        if (lua != null && startYaw == null) startYaw = lua.yaw
        for (e in spec.events) {
            val rule = e.auto ?: continue
            if (e.id in auto || e.id in confirmed) continue
            fun moved(ids: List<Int>) = ids.any { id -> val p = at[id]; val o = start[id]; p != null && o != null && SetRecognizer.flat(p, o) > rule.metres }
            val ok = when (rule.kind) {
                "moved" -> moved(rule.a)
                "near" -> rule.a.any { i -> rule.b.any { j -> val p = at[i]; val q = at[j]; p != null && q != null && SetRecognizer.flat(p, q) < rule.metres } } && rule.a.any { it in start } && movedAway(rule, at)
                "tiltLeft", "tiltRight", "level" -> tilt(rule, marks)
                "home" -> home(rule)
                "turn" -> lua != null && startYaw?.let { y -> cos(lua.yaw - y) < 0.7 } == true
                else -> false
            }
            if (ok) { auto += e.id; runOnUiThread { if (e.id !in confirmed) confirm(e.id) } }
        }
    }

    /** La balanza o el barco: baja un lado, el otro, o se queda igual después de haberse movido. */
    private fun tilt(rule: AutoRule, marks: List<SetRecognizer.Mark>): Boolean {
        val set = anchorPose ?: return false
        val m = marks.firstOrNull { it.id in rule.a } ?: return false
        val spec = spec.marks.firstOrNull { it.id == m.id } ?: return false
        val roll = SetRecognizer.roll(set, spec, m.pose) - rule.flat
        if (kotlin.math.abs(roll) > TILTED) tilted = true
        return when (rule.kind) {
            "tiltLeft" -> roll > TILTED
            "tiltRight" -> roll < -TILTED
            else -> tilted && kotlin.math.abs(roll) < LEVEL
        }
    }

    /** Todas en su sitio, después de haber visto alguna fuera. */
    private fun home(rule: AutoRule): Boolean {
        val s = sight
        if (s.placed.any { it.spec.id in rule.a && !it.inPlace }) astray = true
        return astray && s.inPlace.containsAll(rule.a)
    }

    /** «Han llegado»: ahora están juntas y al empezar a jugar no lo estaban. */
    private fun movedAway(rule: AutoRule, at: Map<Int, DoubleArray>): Boolean =
        rule.a.any { i -> val o = start[i]; val p = at[i]; o != null && p != null && SetRecognizer.flat(o, p) > 0.06 }

    /** Hilo de GL: ancla el set donde dicen sus marcas y lo corrige mientras se monta. */
    private fun followMarks(session: com.google.ar.core.Session, now: Long) {
        val w = wanted ?: return
        val cur = anchorPose
        val far = cur == null || anchor == null || !byMarks || Rigid.dist(cur.t, w.t) > 0.006 || cos(cur.yaw - w.yaw) < 0.9994
        if (!far || now - anchoredAt < 700L && anchor != null) return
        val first = anchor == null
        val fresh = session.createAnchor(
            Pose(floatArrayOf(w.t[0].toFloat(), w.t[1].toFloat(), w.t[2].toFloat()), floatArrayOf(0f, sin(w.yaw / 2).toFloat(), 0f, cos(w.yaw / 2).toFloat())),
        )
        anchor?.detach()
        anchor = fresh; anchorPose = w; byMarks = true; anchoredAt = now
        if (first) runOnUiThread { anchored = true }
    }

    /**
     * Hilo de GL: las piezas reales del set, a escala 1:1 sobre la mesa.
     * Montando: las ya colocadas en gris y las del paso en su color, flotando
     * sobre su sitio. Jugando: el set entero en transparente, para que se vea
     * la maqueta de verdad debajo.
     */
    private fun drawSetModel(viewProj: FloatArray, anchorModel: FloatArray) {
        val m = spec.model ?: return
        if (!glModelShown || m.steps.isEmpty()) return
        val r = meshRenderer ?: return
        val playing = glStep >= m.steps.size
        val st = m.steps[glStep.coerceIn(0, m.steps.size - 1)]
        if (!r.begin()) return
        val bob = (0.006f * sin(SystemClock.uptimeMillis() / 380.0)).toFloat()
        val pm = FloatArray(16)
        for (pc in st.pieces) {
            val lift = if (!playing && !pc.placed) bob else 0f
            Matrix.translateM(pm, 0, anchorModel, 0, pc.x, pc.y + lift, pc.z)
            val alpha = if (playing) 0.45f else if (pc.placed) 0.80f else 1f
            r.draw(pc.mesh, viewProj, pm, pc.r, pc.g, pc.b, alpha)
        }
        // A la Lúa de verdad, si está a la vista, no se le pinta otra al lado.
        for (l in if (sight.lua != null) emptyList() else st.lua) {
            Matrix.translateM(pm, 0, anchorModel, 0, l.x, l.y, l.z)
            Matrix.rotateM(pm, 0, l.rotDeg, 0f, 1f, 0f)
            for (part in m.luaParts) r.draw(part.mesh, viewProj, pm, part.r, part.g, part.b, if (playing) 0.55f else 0.92f)
        }
        r.end()
    }

    override fun onResume() {
        super.onResume()
        stickers?.resume()
        if (glView != null) {
            if (arSession.resume()) glView?.onResume() else finishWith("aborted", "CAMERA_BUSY")
        }
    }

    override fun onPause() {
        super.onPause()
        stickers?.pause()
        glView?.onPause()
        arSession.pause()
    }

    override fun onDestroy() {
        main.removeCallbacksAndMessages(null)
        worker?.close()
        stickers?.close()
        anchor?.detach()
        anchor = null
        arSession.close()
        super.onDestroy()
    }

    private fun finishWith(outcome: String, reason: String? = null, target: String? = null) {
        if (finished) return
        finished = true
        val payload = JSONObject()
            .put("outcome", outcome)
            .put("confirmed", JSONArray(confirmed.toList()))
        if (reason != null) payload.put("reason", reason)
        if (target != null) payload.put("target", target)
        setResult(Activity.RESULT_OK, Intent().putExtra(ValeriaArActivity.EXTRA_RESULT, payload.toString()))
        finish()
    }

    @Suppress("DEPRECATION")
    private fun displayRotation(): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) display?.rotation ?: Surface.ROTATION_0
        else windowManager.defaultDisplay.rotation

    companion object {
        const val EXTRA_SPEC = "valeria.ar.sceneSpec"
        /** Inclinación, en radianes, desde la que el barco «baja», y hasta la que está «igual». */
        private const val TILTED = 0.07
        private const val LEVEL = 0.03

        fun intent(context: Context, specJson: String): Intent =
            Intent(context, ValeriaArSceneActivity::class.java).putExtra(EXTRA_SPEC, specJson)
    }
}

/** Lo que la cámara reconoce ahora mismo del set y de Lúa. */
private class Sight(
    val placed: List<SetRecognizer.Placed> = emptyList(),
    val marks: List<SetRecognizer.Mark> = emptyList(),
    val lua: Rigid? = null,
    val seen: Set<Int> = emptySet(),
    val inPlace: Set<Int> = emptySet(),
)

/** Matriz modelo-vista-proyección del ancla en el último frame. */
private class ProjectionSnapshot(val mvp: FloatArray) {
    /** Punto del plano de la mesa (metros, ejes del ancla) a píxeles; `null` si queda detrás. */
    fun project(x: Float, z: Float, w: Float, h: Float, y: Float = 0f): Offset? {
        val out = FloatArray(4)
        Matrix.multiplyMV(out, 0, mvp, 0, floatArrayOf(x, y, z, 1f), 0)
        if (out[3] <= 0.0001f) return null
        val nx = out[0] / out[3]
        val ny = out[1] / out[3]
        return Offset((nx * 0.5f + 0.5f) * w, (1f - (ny * 0.5f + 0.5f)) * h)
    }
}

/** Escena en JSON, tal como la arma src/steam/arScenes.ts. */
private class SceneSpec(
    val title: String,
    val placeHint: String,
    val searchHint: String,
    val closeLabel: String,
    val replaceLabel: String,
    val luaPrefix: String,
    val events: List<SceneEvent>,
    val shapes: List<SceneShape>,
    val model: SetModel?,
    val playLabel: String,
    val hideLabel: String,
    val showLabel: String,
    val id: String,
    /** Modo «¿qué es esto?»: solo reconoce y devuelve qué ha visto. */
    val find: Boolean,
    val markHint: String,
    val seenLabel: String,
    val luaSeenLabel: String,
    val openLabel: String,
    /** Marca → set al que pertenece y lado en mm. */
    val owners: Map<Int, Pair<String, Int>>,
    val names: Map<String, String>,
    val marks: List<MarkSpec>,
    val luaMarks: List<MarkSpec>,
    private val pieceMarks: Map<Int, Int>,
    val stickers: StickerSpec?,
) {
    /** Marcas de las piezas que se ponen en un paso. */
    fun stepMarks(i: Int): Set<Int> =
        model!!.steps[i].pieces.filter { !it.placed }.mapNotNull { pieceMarks[it.index] }.toSet()

    companion object {
        private fun marksOf(a: JSONArray?): List<MarkSpec> {
            fun vec(v: JSONArray) = DoubleArray(3) { v.getDouble(it) }
            return (0 until (a?.length() ?: 0)).map { i ->
                val m = a!!.getJSONObject(i)
                MarkSpec(m.getInt("id"), m.getInt("mm"), m.optString("code"), m.optBoolean("base"),
                    Rigid.fromAxes(vec(m.getJSONArray("x")), vec(m.getJSONArray("y")), vec(m.getJSONArray("p"))))
            }
        }

        fun parse(raw: String?): SceneSpec {
            val o = try { JSONObject(raw ?: "{}") } catch (e: Throwable) { JSONObject() }
            val ev = o.optJSONArray("events") ?: JSONArray()
            val sh = o.optJSONArray("shapes") ?: JSONArray()
            return SceneSpec(
                title = o.optString("title"),
                placeHint = o.optString("placeHint"),
                searchHint = o.optString("searchHint"),
                closeLabel = o.optString("closeLabel", "OK"),
                replaceLabel = o.optString("replaceLabel"),
                luaPrefix = o.optString("luaPrefix"),
                events = (0 until ev.length()).map { i ->
                    val e = ev.getJSONObject(i)
                    SceneEvent(e.optString("id"), e.optString("label"), e.optString("prompt"), e.optString("face"), AutoRule.parse(e.optJSONObject("auto")))
                },
                shapes = (0 until sh.length()).map { i -> SceneShape.parse(sh.getJSONObject(i)) },
                model = o.optJSONObject("model")?.let { SetModel.parse(it) },
                playLabel = o.optString("playLabel", "▶"),
                hideLabel = o.optString("hideLabel"),
                showLabel = o.optString("showLabel"),
                id = o.optString("id"),
                find = o.optBoolean("find"),
                markHint = o.optString("markHint"),
                seenLabel = o.optString("seenLabel"),
                luaSeenLabel = o.optString("luaSeenLabel"),
                openLabel = o.optString("openLabel"),
                owners = (o.optJSONArray("owners") ?: JSONArray()).let { a ->
                    (0 until a.length()).associate { i -> val q = a.getJSONArray(i); q.getInt(0) to (q.getString(2) to q.getInt(1)) }
                },
                names = (o.optJSONObject("names") ?: JSONObject()).let { n -> n.keys().asSequence().associateWith { n.getString(it) } },
                marks = marksOf(o.optJSONArray("marks")),
                luaMarks = marksOf(o.optJSONArray("luaMarks")),
                pieceMarks = (o.optJSONArray("marks") ?: JSONArray()).let { a ->
                    (0 until a.length()).associate { i -> val m = a.getJSONObject(i); m.optInt("piece", -1) to m.getInt("id") }
                },
                // Unas pegatinas mal formadas no tiran la escena: se abre sin ellas.
                stickers = o.optJSONObject("stickers")?.let {
                    try { StickerSpec.parse(it) } catch (e: Throwable) { Log.e("ValeriaArPegatinas", "Pegatinas ilegibles", e); null }
                },
            )
        }
    }
}

/** Una pieza (o una parte de Lúa) con su malla, color y sitio en el set, en metros. */
private class SetPiece(val mesh: String, val r: Float, val g: Float, val b: Float, val x: Float, val y: Float, val z: Float, val placed: Boolean, val index: Int)
private class SetLua(val x: Float, val y: Float, val z: Float, val rotDeg: Float)
private class SetStep(val label: String, val hint: String, val pieces: List<SetPiece>, val arrows: List<Pair<FloatArray, FloatArray>>, val lua: List<SetLua>)

/** Pasos del manual del set, tal como los genera scripts/build-ar-set-models.py. */
private class SetModel(val steps: List<SetStep>, val luaParts: List<SetPiece>) {
    companion object {
        private fun f(a: JSONArray, i: Int) = a.optDouble(i, 0.0).toFloat()
        private fun piece(o: JSONObject): SetPiece {
            val c = o.optJSONArray("rgb") ?: JSONArray()
            val p = o.optJSONArray("p") ?: JSONArray()
            return SetPiece(o.optString("m"), f(c, 0), f(c, 1), f(c, 2), f(p, 0), f(p, 1), f(p, 2), o.optBoolean("placed"), o.optInt("i", -1))
        }
        private fun vec(a: JSONArray) = floatArrayOf(f(a, 0), f(a, 1), f(a, 2))
        fun parse(o: JSONObject): SetModel {
            val st = o.optJSONArray("steps") ?: JSONArray()
            val lp = o.optJSONArray("luaParts") ?: JSONArray()
            return SetModel(
                steps = (0 until st.length()).map { i ->
                    val s = st.getJSONObject(i)
                    val pcs = s.optJSONArray("pieces") ?: JSONArray()
                    val ars = s.optJSONArray("arrows") ?: JSONArray()
                    val lus = s.optJSONArray("lua") ?: JSONArray()
                    SetStep(
                        label = s.optString("label"),
                        hint = s.optString("hint"),
                        pieces = (0 until pcs.length()).map { piece(pcs.getJSONObject(it)) },
                        arrows = (0 until ars.length()).map { k -> val a = ars.getJSONArray(k); vec(a.getJSONArray(0)) to vec(a.getJSONArray(1)) },
                        lua = (0 until lus.length()).map { k ->
                            val l = lus.getJSONObject(k); val p = l.optJSONArray("p") ?: JSONArray()
                            SetLua(f(p, 0), f(p, 1), f(p, 2), l.optDouble("r", 0.0).toFloat())
                        },
                    )
                },
                luaParts = (0 until lp.length()).map { piece(lp.getJSONObject(it)) },
            )
        }
    }
}

private class SceneEvent(val id: String, val label: String, val prompt: String, val face: String, val auto: AutoRule?)

/** Cuándo confirma la cámara un paso por su cuenta (src/steam/arScenes.ts). */
private class AutoRule(val kind: String, val a: List<Int>, val b: List<Int>, val metres: Double, val flat: Double) {
    companion object {
        fun parse(o: JSONObject?): AutoRule? {
            if (o == null) return null
            fun ids(k: String) = (o.optJSONArray(k) ?: JSONArray()).let { q -> (0 until q.length()).map { q.getInt(it) } }
            return AutoRule(o.optString("kind"), ids("a"), ids("b"), o.optDouble("mm", 60.0) / 1000.0, Math.toRadians(o.optDouble("flat", 0.0)))
        }
    }
}

private class SceneShape(
    val kind: String,
    val style: String,
    val pts: List<Pair<Float, Float>>,
    val w: Float,
    val d: Float,
    val r: Float,
    val y: Float,
    val text: String,
    val after: String?,
    val last: Set<String>,
) {
    /** Visible siempre, al confirmar su evento (`after`) o mientras es el último (`last`). */
    fun visible(confirmed: Set<String>, lastEvent: String?): Boolean = when {
        last.isNotEmpty() -> lastEvent != null && lastEvent in last
        after != null -> after in confirmed
        else -> true
    }

    companion object {
        fun parse(o: JSONObject): SceneShape {
            val p = o.optJSONArray("pts") ?: JSONArray()
            val pts = (0 until p.length()).map { i ->
                val q = p.getJSONArray(i); q.getDouble(0).toFloat() to q.getDouble(1).toFloat()
            }
            val l = o.optJSONArray("last") ?: JSONArray()
            return SceneShape(
                kind = o.optString("kind"),
                style = o.optString("style", "piece"),
                pts = pts,
                w = o.optDouble("w", 0.0).toFloat(),
                d = o.optDouble("d", 0.0).toFloat(),
                r = o.optDouble("r", 0.0).toFloat(),
                y = o.optDouble("y", 0.0).toFloat(),
                text = o.optString("text"),
                after = if (o.has("after")) o.optString("after") else null,
                last = (0 until l.length()).map { l.getString(it) }.toSet(),
            )
        }
    }
}

private val TURQ = Color(0xFF00C4BE)
private val AMBER = Color(0xFFFFB547)
private val GREEN = Color(0xFF4ADE80)
private val PIECE_FILL = Color(0xCCEFEAE0)
private val INK = Color(0xFF0B1220)
private val DEVICE_FRAME = Color(0xFF232A36)
private val TOUCH_RADIUS = 48.dp

@Composable
private fun SceneOverlay(
    spec: SceneSpec,
    snapshot: () -> ProjectionSnapshot?,
    confirmed: Set<String>,
    lastEvent: String?,
    anchored: Boolean,
    tableSeen: Boolean,
    step: Int,
    modelShown: Boolean,
    sight: () -> Sight,
    viewProj: () -> FloatArray?,
    seenCount: Int,
    luaSeen: Boolean,
    stepsDone: Set<Int>,
    other: String?,
    stickers: StickerStage?,
    onOther: () -> Unit,
    onStep: (Int) -> Unit,
    onToggleModel: () -> Unit,
    onTap: (Offset, Float, Float, Float) -> Unit,
    onEvent: (String) -> Unit,
    onReplace: () -> Unit,
    onClose: () -> Unit,
) {
    var tick by remember { mutableLongStateOf(0L) }
    LaunchedEffect(Unit) { while (true) withFrameNanos { tick = it } }
    val labelPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = android.graphics.Color.WHITE
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
            setShadowLayer(6f, 0f, 2f, android.graphics.Color.BLACK)
            textAlign = Paint.Align.CENTER
        }
    }

    val free = stickers?.spec?.free == true
    var barHeight by remember { mutableIntStateOf(0) }

    Box(
        Modifier.fillMaxSize().pointerInput(Unit) {
            detectTapGestures { onTap(it, size.width.toFloat(), size.height.toFloat(), TOUCH_RADIUS.toPx()) }
        },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val t = tick / 1_000_000_000.0
            if (!free) viewProj()?.let { drawSight(sight(), ProjectionSnapshot(it), step >= (spec.model?.steps?.size ?: 0)) }
            val snap = snapshot() ?: return@Canvas
            val steps = spec.model?.steps ?: emptyList()
            val playing = step >= steps.size
            // Montando: las flechas del manual, que dicen por dónde baja cada pieza.
            if (!playing && modelShown) {
                steps[step].arrows.forEach { (a, b) ->
                    val pa = snap.project(a[0], a[2], size.width, size.height, a[1]) ?: return@forEach
                    val pb = snap.project(b[0], b[2], size.width, size.height, b[1]) ?: return@forEach
                    drawArrow(pa, pb, AMBER)
                }
            }
            // Jugando: lo invisible (luz, ondas, aire) sobre las piezas.
            if (playing) spec.shapes.filter { it.visible(confirmed, lastEvent) }.forEach { drawShape(it, snap, t, labelPaint) }
        }

        // «Pegatinas vivas»: la pista arriba hasta la primera reacción y cerrar abajo.
        if (free) {
            if (!stickers!!.reacted && stickers.spec.hint.isNotEmpty()) {
                Box(Modifier.align(Alignment.TopStart).padding(16.dp).widthIn(max = 420.dp)) { Note(stickers.spec.hint) }
            }
            Box(Modifier.align(Alignment.BottomStart).padding(16.dp)) { Chip(spec.closeLabel, onClose) }
        }

        // Arriba: terminar y recolocar.
        if (!free) Row(Modifier.align(Alignment.TopStart).padding(16.dp)) {
            Chip(spec.closeLabel, onClose)
            if (anchored && spec.replaceLabel.isNotEmpty()) { Spacer(Modifier.width(10.dp)); Chip(spec.replaceLabel, onReplace) }
            if (anchored && spec.model != null && spec.hideLabel.isNotEmpty()) {
                Spacer(Modifier.width(10.dp)); Chip(if (modelShown) spec.hideLabel else spec.showLabel, onToggleModel)
            }
        }
        if (spec.title.isNotEmpty()) {
            BasicText(
                spec.title,
                style = TextStyle(color = Color.White, fontSize = 18.sp),
                // Con la pantallita en la esquina, el título se aparta a su izquierda.
                modifier = Modifier.align(Alignment.TopEnd).padding(end = if (stickers?.playing == true) 128.dp else 0.dp).padding(18.dp)
                    .background(Color.Black.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
            )
        }

        // Lo que reconoce la cámara: piezas del set, Lúa y, si hay otro set delante, cuál es.
        if (!spec.find && !free) Column(Modifier.align(Alignment.TopStart).padding(start = 16.dp, top = 74.dp)) {
            if (spec.marks.isNotEmpty() && seenCount > 0) Note("${spec.seenLabel} $seenCount/${spec.marks.size}")
            if (luaSeen) { Spacer(Modifier.height(8.dp)); Note(spec.luaSeenLabel) }
            if (other != null) { Spacer(Modifier.height(8.dp)); Chip("$other · ${spec.names[other] ?: ""}  ›  ${spec.openLabel}", onOther, selected = true) }
        }

        // Abajo: indicación y un botón por evento. El adulto puede confirmar siempre.
        if (!free) Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().onSizeChanged { barHeight = it.height }
                .background(INK.copy(alpha = 0.82f)).padding(horizontal = 14.dp, vertical = 10.dp),
        ) {
            val current = spec.events.firstOrNull { it.id == lastEvent }
            val steps = spec.model?.steps ?: emptyList()
            val playing = step >= steps.size
            val hint = when {
                spec.find -> spec.markHint
                !anchored && !tableSeen -> spec.searchHint
                !anchored -> spec.placeHint
                !playing -> steps[step].hint
                current != null -> current.prompt + (if (current.face.isNotEmpty()) "   ·   ${spec.luaPrefix}${current.face}" else "")
                else -> spec.events.firstOrNull()?.prompt ?: ""
            }
            BasicText(hint, style = TextStyle(color = Color.White, fontSize = 16.sp))
            if (anchored) {
                Spacer(Modifier.width(1.dp).padding(top = 8.dp))
                if (steps.isNotEmpty()) {
                    Row(Modifier.horizontalScroll(rememberScrollState()).padding(top = 8.dp)) {
                        steps.forEachIndexed { i, s ->
                            Chip(if (i in stepsDone) "${s.label} ✓" else s.label, { onStep(i) }, selected = step == i)
                            Spacer(Modifier.width(10.dp))
                        }
                        Chip(spec.playLabel, { onStep(steps.size) }, selected = playing)
                    }
                }
                if (playing) Row(Modifier.horizontalScroll(rememberScrollState()).padding(top = 8.dp)) {
                    spec.events.forEach { e ->
                        val done = e.id in confirmed
                        Chip(if (done) "${e.label} ✓" else e.label, { onEvent(e.id) })
                        Spacer(Modifier.width(10.dp))
                    }
                }
            }
        }

        // Lo último, para que nada la tape.
        if (stickers != null && stickers.playing) StickerLayer(stickers, { tick }, if (free) 0 else barHeight)
    }
}

@Composable
private fun Chip(label: String, onClick: () -> Unit, selected: Boolean = false) {
    BasicText(
        label,
        style = TextStyle(color = INK, fontSize = 16.sp),
        modifier = Modifier
            .background(if (selected) TURQ else Color.White, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    )
}

@Composable
private fun Note(label: String) {
    BasicText(
        label,
        style = TextStyle(color = Color.White, fontSize = 15.sp),
        modifier = Modifier.background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(10.dp)).padding(horizontal = 12.dp, vertical = 7.dp),
    )
}

/**
 * Pegatinas vivas por encima de la cámara: la palabra grande abajo y, en la esquina, la
 * pantallita de Lúa con el contador y el silencio.
 */
@Composable
private fun BoxScope.StickerLayer(stage: StickerStage, tick: () -> Long, bottomInset: Int) {
    val context = LocalContext.current
    val card = stage.card
    val font = remember {
        try { Typeface.createFromAsset(context.assets, "fonts/Fredoka_700Bold.ttf") } catch (e: Throwable) { Typeface.DEFAULT_BOLD }
    }
    val word = remember { Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = font; textAlign = Paint.Align.CENTER; strokeJoin = Paint.Join.ROUND } }

    if (card != null && card.word.isNotEmpty()) Canvas(Modifier.fillMaxSize()) {
        tick()
        val r = card.running
        val ms = SystemClock.uptimeMillis() - r.start
        var scale = 1f
        if (!stage.still) {
            // Entra con un rebote (se pasa un poco y vuelve) y se va encogiendo con la figura.
            val k = (ms / 450f).coerceIn(0f, 1f) - 1f
            scale = 1f + k * k * (2.9f * k + 1.9f)
            r.releasedAt?.let { scale *= 1f - ((ms - it) / StickerStage.EXIT_MS.toFloat()).coerceIn(0f, 1f) }
        }
        if (scale <= 0.01f) return@Canvas
        word.textSize = 60.sp.toPx()
        val wide = word.measureText(card.word)
        if (wide > size.width * 0.86f) word.textSize *= size.width * 0.86f / wide
        word.textSize *= scale
        val x = size.width / 2
        val y = size.height - bottomInset - 24.dp.toPx()
        word.style = Paint.Style.STROKE
        word.strokeWidth = word.textSize * 0.2f
        word.color = android.graphics.Color.rgb(11, 18, 32)
        drawContext.canvas.nativeCanvas.drawText(card.word, x, y, word)
        word.style = Paint.Style.FILL
        word.color = android.graphics.Color.WHITE
        drawContext.canvas.nativeCanvas.drawText(card.word, x, y, word)
    }

    Column(Modifier.align(Alignment.TopEnd).padding(16.dp), horizontalAlignment = Alignment.End) {
        LuaScreen(stage, tick)
        Spacer(Modifier.height(8.dp))
        // Contador y silencio en la misma fila: en un teléfono tumbado no sobra alto.
        Row(verticalAlignment = Alignment.CenterVertically) {
            stage.found?.let { (n, m) ->
                if (stage.spec.found.isNotEmpty()) {
                    Note(stage.spec.found.replace("{n}", "$n").replace("{m}", "$m"))
                    Spacer(Modifier.width(8.dp))
                }
            }
            MuteButton(stage.muted, if (stage.muted) stage.spec.unmute else stage.spec.mute, stage::toggleMute)
        }
    }
}

/** La pantalla redonda del aparato: primero el dibujo de la pegatina y luego la cara de Lúa. */
@Composable
private fun LuaScreen(stage: StickerStage, tick: () -> Long) {
    val card = stage.card
    val faceOn = stage.faceOn
    Canvas(Modifier.size(112.dp)) {
        val now = tick()
        val radius = size.minDimension / 2
        val glass = radius - 7.dp.toPx()
        drawCircle(DEVICE_FRAME, radius)
        drawCircle(Color.Black, glass)
        val picto = card?.picto
        if (picto != null && !faceOn) {
            val cell = glass * 2 * 0.72f / 24
            val origin = radius - cell * 12
            picto.forEachIndexed { y, row ->
                row.forEachIndexed { x, c ->
                    val rgb = stage.spec.palette[c]
                    if (rgb != null && c != '.') {
                        drawRect(Color(0xFF000000 or rgb.toLong()), Offset(origin + x * cell, origin + y * cell), Size(cell + 0.5f, cell + 0.5f))
                    }
                }
            }
        } else {
            val strip = stage.strip(card?.face ?: "neutra") ?: return@Canvas
            val frames = (strip.width / strip.height).coerceAtLeast(1)
            val frame = if (stage.still) 0 else ((now / 100_000_000L) % frames).toInt()
            val side = (glass * 2).toInt()
            val start = (radius - glass).toInt()
            clipPath(Path().apply { addOval(Rect(Offset(radius, radius), glass)) }) {
                drawImage(
                    strip,
                    srcOffset = IntOffset(frame * strip.height, 0),
                    srcSize = IntSize(strip.height, strip.height),
                    dstOffset = IntOffset(start, start),
                    dstSize = IntSize(side, side),
                )
            }
        }
    }
}

/** Altavoz con el trazo de los iconos de la app: rejilla de 24, grosor 1,9 y puntas redondas. */
@Composable
private fun MuteButton(muted: Boolean, label: String, onClick: () -> Unit) {
    Canvas(
        Modifier.size(56.dp)
            .background(if (muted) AMBER else Color.White, CircleShape)
            .clickable(onClick = onClick)
            .semantics { contentDescription = label },
    ) {
        val u = size.minDimension * 0.62f / 24
        val o = size.minDimension * 0.19f
        fun p(x: Float, y: Float) = Offset(o + x * u, o + y * u)
        val pen = Stroke(width = 1.9f * u, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val body = Path().apply {
            val pts = listOf(p(4f, 9f), p(7.5f, 9f), p(12.5f, 5f), p(12.5f, 19f), p(7.5f, 15f), p(4f, 15f))
            moveTo(pts[0].x, pts[0].y)
            pts.drop(1).forEach { lineTo(it.x, it.y) }
            close()
        }
        drawPath(body, INK, style = pen)
        if (muted) {
            drawLine(INK, p(16f, 9.5f), p(21f, 14.5f), pen.width, StrokeCap.Round)
            drawLine(INK, p(21f, 9.5f), p(16f, 14.5f), pen.width, StrokeCap.Round)
        } else {
            for (r in listOf(3.5f, 7f)) {
                drawArc(INK, -45f, 90f, false, p(13.5f - r, 12f - r), Size(2 * r * u, 2 * r * u), style = pen)
            }
        }
    }
}

/**
 * Sobre las piezas de verdad: un aro verde con su visto en la que está en su sitio y, montando,
 * uno ámbar con una flecha hasta donde va en la que no. Bajo Lúa, su aro.
 */
private fun DrawScope.drawSight(s: Sight, world: ProjectionSnapshot, playing: Boolean) {
    val w = size.width
    val h = size.height
    fun at(p: DoubleArray) = world.project(p[0].toFloat(), p[2].toFloat(), w, h, p[1].toFloat())
    s.lua?.let { l ->
        val ring = (0..40).map { i ->
            val a = i / 40.0 * 2 * Math.PI
            at(l.apply(doubleArrayOf(0.115 * cos(a), 0.002, 0.115 * sin(a)))) ?: return@let
        }
        for (i in 0 until ring.size - 1) drawLine(TURQ, ring[i], ring[i + 1], strokeWidth = 7f)
    }
    for (p in s.placed) {
        val c = at(p.mark.pose.t) ?: continue
        if (p.inPlace || playing) {
            drawCircle(GREEN, radius = 30f, center = c, style = Stroke(width = 7f))
            drawLine(GREEN, Offset(c.x - 12f, c.y), Offset(c.x - 3f, c.y + 11f), strokeWidth = 7f)
            drawLine(GREEN, Offset(c.x - 3f, c.y + 11f), Offset(c.x + 14f, c.y - 11f), strokeWidth = 7f)
        } else {
            drawCircle(AMBER, radius = 30f, center = c, style = Stroke(width = 7f))
            at(p.goal)?.let { g -> if (kotlin.math.hypot(g.x - c.x, g.y - c.y) > 70f) drawArrow(c, g, AMBER) }
        }
    }
}

private fun DrawScope.drawArrow(a: Offset, b: Offset, color: Color) {
    drawLine(color, a, b, strokeWidth = 10f)
    val ang = atan2((b.y - a.y).toDouble(), (b.x - a.x).toDouble())
    for (side in listOf(-0.5, 0.5)) {
        val p = Offset((b.x - 34f * cos(ang + side)).toFloat(), (b.y - 34f * sin(ang + side)).toFloat())
        drawLine(color, b, p, strokeWidth = 10f)
    }
}

private fun DrawScope.drawShape(s: SceneShape, snap: ProjectionSnapshot, t: Double, labelPaint: Paint) {
    val w = size.width
    val h = size.height
    val color = when (s.style) { "warn" -> AMBER; "piece" -> Color(0xFFB9B2A6); else -> TURQ }
    val dashed = if (s.style == "ghost" || s.style == "warn") PathEffect.dashPathEffect(floatArrayOf(18f, 14f)) else null
    when (s.kind) {
        "tile" -> {
            val (x, z) = s.pts.firstOrNull() ?: return
            val corners = listOf(x to z, x + s.w to z, x + s.w to z + s.d, x to z + s.d).map { snap.project(it.first, it.second, w, h, s.y) ?: return }
            val path = Path().apply { moveTo(corners[0].x, corners[0].y); corners.drop(1).forEach { lineTo(it.x, it.y) }; close() }
            if (s.style == "piece") drawPath(path, PIECE_FILL)
            if (s.style == "light") drawPath(path, TURQ.copy(alpha = 0.28f))
            drawPath(path, color, style = Stroke(width = 5f, pathEffect = dashed))
            if (s.text.isNotEmpty()) {
                val c = snap.project(x + s.w / 2, z + s.d + 0.02f, w, h, s.y) ?: return
                drawContext.canvas.nativeCanvas.drawText(s.text, c.x, c.y, labelPaint)
            }
        }
        "circle", "rings" -> {
            val (x, z) = s.pts.firstOrNull() ?: return
            val rings = if (s.kind == "rings") 3 else 1
            for (k in 0 until rings) {
                val grow = if (s.kind == "rings") (((t * 0.6) + k / 3.0) % 1.0).toFloat() else 0f
                val rr = s.r * (1f + grow * 1.6f)
                val pts = (0..32).map { i ->
                    val a = i / 32.0 * 2 * Math.PI
                    snap.project(x + rr * cos(a).toFloat(), z + rr * sin(a).toFloat(), w, h, s.y) ?: return
                }
                val path = Path().apply { moveTo(pts[0].x, pts[0].y); pts.drop(1).forEach { lineTo(it.x, it.y) }; close() }
                val alpha = if (s.kind == "rings") (1f - grow) else 1f
                if (s.style == "piece" && s.kind == "circle") drawPath(path, PIECE_FILL)
                drawPath(path, color.copy(alpha = alpha), style = Stroke(width = 5f, pathEffect = dashed))
            }
            if (s.text.isNotEmpty()) {
                val c = snap.project(x, z + s.r + 0.025f, w, h, s.y) ?: return
                drawContext.canvas.nativeCanvas.drawText(s.text, c.x, c.y, labelPaint)
            }
        }
        "line", "flow" -> {
            val pts = s.pts.map { snap.project(it.first, it.second, w, h, s.y) ?: return }
            if (pts.size < 2) return
            val path = Path().apply { moveTo(pts[0].x, pts[0].y); pts.drop(1).forEach { lineTo(it.x, it.y) } }
            val effect = if (s.kind == "flow") PathEffect.dashPathEffect(floatArrayOf(36f, 22f), (-(t * 120.0) % 58.0).toFloat()) else dashed
            drawPath(path, color, style = Stroke(width = if (s.kind == "flow") 14f else 6f, pathEffect = effect))
        }
        "arrow" -> {
            if (s.pts.size < 2) return
            val a = snap.project(s.pts[0].first, s.pts[0].second, w, h, s.y) ?: return
            val b = snap.project(s.pts[1].first, s.pts[1].second, w, h, s.y) ?: return
            drawLine(color, a, b, strokeWidth = 10f)
            val ang = atan2((b.y - a.y).toDouble(), (b.x - a.x).toDouble())
            val head = 34f
            for (side in listOf(-0.5, 0.5)) {
                val p = Offset((b.x - head * cos(ang + side)).toFloat(), (b.y - head * sin(ang + side)).toFloat())
                drawLine(color, b, p, strokeWidth = 10f)
            }
        }
        "label" -> {
            val (x, z) = s.pts.firstOrNull() ?: return
            val c = snap.project(x, z, w, h, s.y) ?: return
            drawContext.canvas.nativeCanvas.drawText(s.text, c.x, c.y, labelPaint)
        }
    }
}
