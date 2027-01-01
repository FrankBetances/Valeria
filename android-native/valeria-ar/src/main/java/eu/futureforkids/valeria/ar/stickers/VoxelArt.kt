package eu.futureforkids.valeria.ar.stickers

class VoxelMesh(val data: FloatArray /* x,y,z,nx,ny,nz,r,g,b por vértice, triángulos */, val count: Int)

/** Un pictograma de letras convertido en una losa de cubitos, sin las caras de dentro. */
object VoxelArt {
    fun mesh(rows: List<String>, palette: Map<Char, Int>, depth: Int = 3): VoxelMesh {
        fun color(c: Int, r: Int): Int? {
            if (r < 0 || r >= rows.size || c < 0 || c >= rows[r].length) return null
            val ch = rows[r][c]
            return if (ch == '.' || ch == ' ') null else palette[ch]
        }
        var x0 = Int.MAX_VALUE; var x1 = -1; var y1 = -1
        for (r in rows.indices) for (c in rows[r].indices) if (color(c, r) != null) {
            x0 = minOf(x0, c); x1 = maxOf(x1, c); y1 = maxOf(y1, r)
        }
        if (x1 < 0) return VoxelMesh(FloatArray(0), 0)
        val cell = 1f / 24
        val left = -(x1 + 1 - x0) * cell / 2
        val z = depth * cell / 2
        var out = FloatArray(4096)
        var n = 0
        fun vertex(p: FloatArray, nx: Float, ny: Float, nz: Float, rgb: Int) {
            if (n + 9 > out.size) out = out.copyOf(out.size * 2)
            out[n++] = p[0]; out[n++] = p[1]; out[n++] = p[2]
            out[n++] = nx; out[n++] = ny; out[n++] = nz
            out[n++] = (rgb shr 16 and 255) / 255f; out[n++] = (rgb shr 8 and 255) / 255f; out[n++] = (rgb and 255) / 255f
        }
        // Esquinas en sentido antihorario vistas desde fuera.
        fun quad(a: FloatArray, b: FloatArray, c: FloatArray, d: FloatArray, nx: Float, ny: Float, nz: Float, rgb: Int) {
            for (p in arrayOf(a, b, c, a, c, d)) vertex(p, nx, ny, nz, rgb)
        }
        for (r in rows.indices) for (c in rows[r].indices) {
            val rgb = color(c, r) ?: continue
            val l = left + (c - x0) * cell; val rr = l + cell
            val b = (y1 - r) * cell; val t = b + cell
            fun v(x: Float, y: Float, zz: Float) = floatArrayOf(x, y, zz)
            quad(v(l, b, z), v(rr, b, z), v(rr, t, z), v(l, t, z), 0f, 0f, 1f, rgb)
            quad(v(rr, b, -z), v(l, b, -z), v(l, t, -z), v(rr, t, -z), 0f, 0f, -1f, rgb)
            if (color(c - 1, r) == null) quad(v(l, b, -z), v(l, b, z), v(l, t, z), v(l, t, -z), -1f, 0f, 0f, rgb)
            if (color(c + 1, r) == null) quad(v(rr, b, z), v(rr, b, -z), v(rr, t, -z), v(rr, t, z), 1f, 0f, 0f, rgb)
            if (color(c, r - 1) == null) quad(v(l, t, z), v(rr, t, z), v(rr, t, -z), v(l, t, -z), 0f, 1f, 0f, rgb)
            if (color(c, r + 1) == null) quad(v(l, b, -z), v(rr, b, -z), v(rr, b, z), v(l, b, z), 0f, -1f, 0f, rgb)
        }
        return VoxelMesh(out.copyOf(n), n / 9)
    }
}
