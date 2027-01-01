package eu.futureforkids.valeria.ar.stickers

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.MediaPlayer
import android.net.Uri
import android.os.Handler
import android.os.HandlerThread
import android.os.SystemClock
import android.util.Log

/**
 * Valeria+ · El sonido de las pegatinas: el efecto se sintetiza en el aparato y la voz
 * entra poco después, con el efecto bajado mientras habla. Un solo sonido a la vez, al
 * volumen que tenga el aparato. Todo en su propio hilo; si algo falla, la escena sigue muda.
 */
class SfxPlayer(context: Context) {

    private val app = context.applicationContext
    private val thread = HandlerThread("valeria-sfx").apply { start() }
    private val handler = Handler(thread.looper)

    // Solo el hilo de sonido.
    private val rendered = HashMap<String, ShortArray>()
    private var track: AudioTrack? = null
    private var voice: MediaPlayer? = null

    private val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_GAME)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()

    fun prepare(sfx: Map<String, List<SfxNote>>) {
        handler.post {
            for ((name, notes) in sfx) safely { rendered[name] = SfxSynth.render(notes) }
        }
    }

    /** Corta lo que suene y toca el efecto; la voz (recurso raw o dirección, "" = sin voz) entra a los 650 ms. */
    fun play(name: String, voiceName: String) {
        handler.post {
            silence()
            safely { start(name) }
            if (voiceName.isNotEmpty()) handler.postAtTime({ safely { speak(voiceName) } }, TOKEN, SystemClock.uptimeMillis() + VOICE_AT)
        }
    }

    fun stop() {
        handler.post { silence() }
    }

    fun release() {
        handler.post { silence() }
        thread.quitSafely()
    }

    private fun start(name: String) {
        val pcm = rendered[name] ?: return
        if (pcm.isEmpty()) return
        val t = AudioTrack.Builder()
            .setAudioAttributes(attributes)
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SfxSynth.RATE)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build(),
            )
            .setBufferSizeInBytes(pcm.size * 2)
            .setTransferMode(AudioTrack.MODE_STATIC)
            .build()
        track = t
        t.write(pcm, 0, pcm.size)
        t.play()
    }

    private fun speak(source: String) {
        // Expo puede dar el recurso como file:///android_res/raw/<nombre>.m4a: vale el nombre.
        val name = if (source.startsWith("file:///android_res/")) source.substringAfterLast('/').substringBeforeLast('.') else source
        val player = MediaPlayer()
        voice = player
        player.setAudioAttributes(attributes)
        player.setOnPreparedListener { safely { track?.setVolume(DUCK); it.start() } }
        player.setOnCompletionListener { safely { track?.setVolume(1f) } }
        player.setOnErrorListener { _, what, extra ->
            Log.w(TAG, "La voz no suena: $what/$extra")
            safely { track?.setVolume(1f) }
            true
        }
        if ("://" in name) {
            player.setDataSource(app, Uri.parse(name))
        } else {
            val id = app.resources.getIdentifier(name, "raw", app.packageName)
            if (id == 0) { Log.w(TAG, "No existe la voz $name"); return }
            app.resources.openRawResourceFd(id).use { player.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
        }
        player.prepareAsync()
    }

    private fun silence() {
        handler.removeCallbacksAndMessages(TOKEN)
        safely { voice?.release() }
        voice = null
        safely { track?.release() }
        track = null
    }

    private inline fun safely(block: () -> Unit) {
        try {
            block()
        } catch (e: Throwable) {
            Log.w(TAG, "Sonido de pegatinas", e)
        }
    }

    private companion object {
        const val TAG = "ValeriaArPegatinas"
        const val VOICE_AT = 650L
        const val DUCK = 0.35f
        val TOKEN = Any()
    }
}
