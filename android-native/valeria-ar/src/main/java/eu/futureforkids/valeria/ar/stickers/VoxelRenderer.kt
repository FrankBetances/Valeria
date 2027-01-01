package eu.futureforkids.valeria.ar.stickers

import android.opengl.EGL14
import android.opengl.EGLContext
import android.opengl.GLES20
import android.opengl.Matrix
import android.util.Log
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer

/**
 * Valeria+ · Cubitos de las pegatinas, con color por vértice y una luz más viva que la de las
 * piezas de los sets. Todo en el hilo de GL. [end] suelta el VBO: el fondo de cámara pasa sus
 * vértices por puntero de cliente y con un VBO enlazado leería basura.
 */
class VoxelRenderer {

    private class Body(val vbo: Int, val count: Int)

    private val bodies = HashMap<String, Body>()
    private var batchVbo = 0
    private var batch: FloatBuffer? = null
    private var program = 0
    private var aPos = 0
    private var aNormal = 0
    private var aColor = 0
    private var uMvp = 0
    private var uModel = 0
    private var uAlpha = 0
    private val mvp = FloatArray(16)
    private var context: EGLContext? = null

    private fun ensureProgram(): Boolean {
        // Contexto GL nuevo: los VBO y el programa del anterior ya no existen.
        val current = EGL14.eglGetCurrentContext()
        if (current != context) {
            context = current
            bodies.clear()
            batchVbo = 0
            program = 0
        }
        if (program != 0) return true
        val vs = compile(GLES20.GL_VERTEX_SHADER, VERTEX_SRC)
        val fs = compile(GLES20.GL_FRAGMENT_SHADER, FRAGMENT_SRC)
        if (vs == 0 || fs == 0) return false
        val p = GLES20.glCreateProgram()
        GLES20.glAttachShader(p, vs)
        GLES20.glAttachShader(p, fs)
        GLES20.glLinkProgram(p)
        val status = IntArray(1)
        GLES20.glGetProgramiv(p, GLES20.GL_LINK_STATUS, status, 0)
        if (status[0] == 0) {
            Log.e(TAG, "El programa de pegatinas no enlaza: ${GLES20.glGetProgramInfoLog(p)}")
            GLES20.glDeleteProgram(p)
            return false
        }
        program = p
        aPos = GLES20.glGetAttribLocation(p, "a_Pos")
        aNormal = GLES20.glGetAttribLocation(p, "a_Normal")
        aColor = GLES20.glGetAttribLocation(p, "a_Color")
        uMvp = GLES20.glGetUniformLocation(p, "u_Mvp")
        uModel = GLES20.glGetUniformLocation(p, "u_Model")
        uAlpha = GLES20.glGetUniformLocation(p, "u_Alpha")
        return true
    }

    private fun compile(type: Int, src: String): Int {
        val s = GLES20.glCreateShader(type)
        GLES20.glShaderSource(s, src)
        GLES20.glCompileShader(s)
        val status = IntArray(1)
        GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, status, 0)
        if (status[0] == 0) {
            Log.e(TAG, "Shader de pegatinas no compila: ${GLES20.glGetShaderInfoLog(s)}")
            GLES20.glDeleteShader(s)
            return 0
        }
        return s
    }

    /** Devuelve `false` si el programa no se pudo crear. */
    fun begin(): Boolean {
        if (!ensureProgram()) return false
        GLES20.glUseProgram(program)
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthMask(true)
        // Encima de la copia virtual del set: la figura y los corros no quedan enterrados en ella.
        GLES20.glClear(GLES20.GL_DEPTH_BUFFER_BIT)
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)
        GLES20.glEnableVertexAttribArray(aPos)
        GLES20.glEnableVertexAttribArray(aNormal)
        GLES20.glEnableVertexAttribArray(aColor)
        return true
    }

    private fun uniforms(viewProj: FloatArray, model: FloatArray, alpha: Float) {
        Matrix.multiplyMM(mvp, 0, viewProj, 0, model, 0)
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvp, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, model, 0)
        GLES20.glUniform1f(uAlpha, alpha)
    }

    /** El cuerpo de una pegatina: su VBO se hace una vez por [key]. */
    fun drawBody(key: String, mesh: VoxelMesh, viewProj: FloatArray, model: FloatArray) {
        if (mesh.count == 0) return
        val body = bodies.getOrPut(key) {
            val ids = IntArray(1)
            GLES20.glGenBuffers(1, ids, 0)
            GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, ids[0])
            GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, mesh.count * 36, floats(mesh.count * 9).apply { put(mesh.data, 0, mesh.count * 9); position(0) }, GLES20.GL_STATIC_DRAW)
            Body(ids[0], mesh.count)
        }
        uniforms(viewProj, model, 1f)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, body.vbo)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, 36, 0)
        GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, 36, 12)
        // Tres componentes: la cuarta del color vale 1.
        GLES20.glVertexAttribPointer(aColor, 3, GLES20.GL_FLOAT, false, 36, 24)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, body.count)
    }

    /** Cubitos sueltos (x,y,z,lado,r,g,b,a por cubo) en un solo lote, sin escribir profundidad. */
    fun drawCubes(cubes: FloatArray, count: Int, viewProj: FloatArray, model: FloatArray, alpha: Float = 1f) {
        val n = minOf(count, cubes.size / 8, MAX_CUBES)
        if (n <= 0) return
        val floats = n * VERTS * STRIDE
        var buf = batch
        if (buf == null || buf.capacity() < floats) {
            buf = floats(maxOf(floats, 64 * VERTS * STRIDE))
            batch = buf
        }
        buf.clear()
        val v = FloatArray(STRIDE)
        for (i in 0 until n) {
            val o = i * 8
            val half = cubes[o + 3] / 2
            v[6] = cubes[o + 4]; v[7] = cubes[o + 5]; v[8] = cubes[o + 6]; v[9] = cubes[o + 7]
            for (k in 0 until VERTS) {
                val c = k * 6
                v[0] = cubes[o] + CUBE[c] * half; v[1] = cubes[o + 1] + CUBE[c + 1] * half; v[2] = cubes[o + 2] + CUBE[c + 2] * half
                v[3] = CUBE[c + 3]; v[4] = CUBE[c + 4]; v[5] = CUBE[c + 5]
                buf.put(v)
            }
        }
        buf.position(0)
        if (batchVbo == 0) {
            val ids = IntArray(1)
            GLES20.glGenBuffers(1, ids, 0)
            batchVbo = ids[0]
        }
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, batchVbo)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, floats * 4, buf, GLES20.GL_STREAM_DRAW)
        uniforms(viewProj, model, alpha)
        GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, STRIDE * 4, 0)
        GLES20.glVertexAttribPointer(aNormal, 3, GLES20.GL_FLOAT, false, STRIDE * 4, 12)
        GLES20.glVertexAttribPointer(aColor, 4, GLES20.GL_FLOAT, false, STRIDE * 4, 24)
        GLES20.glDepthMask(false)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES, 0, n * VERTS)
        GLES20.glDepthMask(true)
    }

    fun end() {
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)
        GLES20.glDisableVertexAttribArray(aPos)
        GLES20.glDisableVertexAttribArray(aNormal)
        GLES20.glDisableVertexAttribArray(aColor)
        GLES20.glDisable(GLES20.GL_BLEND)
    }

    private fun floats(n: Int): FloatBuffer = ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()

    private companion object {
        const val TAG = "ValeriaArPegatinas"
        const val MAX_CUBES = 600
        const val VERTS = 36
        const val STRIDE = 10

        /** Cubo de lado 2: posición y normal de sus 36 vértices. */
        val CUBE: FloatArray = FloatArray(VERTS * 6).also { out ->
            var i = 0
            for (axis in 0..2) for (side in intArrayOf(-1, 1)) {
                val u = (axis + 1) % 3
                val w = (axis + 2) % 3
                for ((a, b) in arrayOf(-1 to -1, 1 to -1, 1 to 1, -1 to -1, 1 to 1, -1 to 1)) {
                    out[i + axis] = side.toFloat()
                    out[i + u] = (a * side).toFloat()
                    out[i + w] = b.toFloat()
                    out[i + 3 + axis] = side.toFloat()
                    i += 6
                }
            }
        }

        const val VERTEX_SRC = """
            attribute vec3 a_Pos;
            attribute vec3 a_Normal;
            attribute vec4 a_Color;
            uniform mat4 u_Mvp;
            uniform mat4 u_Model;
            varying float v_Light;
            varying vec4 v_Color;
            void main() {
              vec3 n = normalize((u_Model * vec4(a_Normal, 0.0)).xyz);
              float d = max(dot(n, normalize(vec3(0.35, 0.85, 0.40))), 0.0);
              // De frente, el color entero del dibujo; los lados dan el volumen.
              v_Light = min(0.62 + 0.95 * d, 1.12);
              v_Color = a_Color;
              gl_Position = u_Mvp * vec4(a_Pos, 1.0);
            }
        """

        const val FRAGMENT_SRC = """
            precision mediump float;
            uniform float u_Alpha;
            varying float v_Light;
            varying vec4 v_Color;
            void main() {
              gl_FragColor = vec4(v_Color.rgb * v_Light, v_Color.a * u_Alpha);
            }
        """
    }
}
