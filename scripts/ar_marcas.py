"""Valeria+ · Dónde cabe la marca de cada pieza (27/12/2026).

La cámara reconoce las piezas de los sets y a Lúa V6 por una marca AprilTag 36h11
en una cara plana de la pieza. Aquí se busca esa cara sobre el sólido REAL, montado
en su escena: plana, libre (sin otra pieza encima) y a la vista de quien sostiene la
tableta delante del set. Lo que no tiene una cara así se queda sin marca.
"""
import collections, math
import numpy as np
import trimesh
from PIL import Image, ImageDraw
from scipy import ndimage

PASO = 0.5                  # mm por celda del raster de cada cara
TAMANOS = (28, 24, 20, 16)  # lado del cuadro negro, mm
BLANCO = 2                  # margen blanco mínimo a cada lado, mm
VISTA_MIN = 0.12            # parte de los puntos de vista desde los que se ve entera


def ejes(n):
    """Ejes de la marca (derecha, arriba, hacia fuera). En una cara tumbada, arriba es el fondo de la mesa."""
    n = n / np.linalg.norm(n)
    up = np.array([0, 0, 1.0]) if abs(n[2]) < 0.9 else np.array([0, 1.0, 0])
    u = np.cross(up, n); u /= np.linalg.norm(u)
    return u, np.cross(n, u), n


def _raster(pol, lo, forma):
    im = Image.new('1', (forma[1] * 2, forma[0] * 2)); d = ImageDraw.Draw(im)
    for p in pol:
        d.polygon([tuple(x) for x in (p - lo) / PASO * 2], fill=1, outline=1)
    return np.array(im).reshape(forma[0], 2, forma[1], 2).all(axis=(1, 3))


def _caras(T, lado):
    c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); A = np.linalg.norm(c, axis=1) / 2
    ok = A > 1e-4; T, A, n = T[ok], A[ok], c[ok] / (2 * A[ok])[:, None]
    d = np.einsum('ij,ij->i', n, T.mean(1))
    g = collections.defaultdict(list)
    for i, k in enumerate(map(tuple, np.concatenate([np.round(n * 200), np.round(d / 0.1)[:, None]], 1).astype(int))):
        g[k].append(i)
    out = []
    for ix in g.values():
        if A[ix].sum() < lado ** 2: continue
        nn = (n[ix] * A[ix][:, None]).sum(0); nn /= np.linalg.norm(nn); dd = np.average(d[ix], weights=A[ix])
        m = (n @ nn > 0.9995) & (np.abs(d - dd) < 0.12)
        out.append((A[m].sum(), nn, dd, T[m]))
    out.sort(key=lambda x: -x[0]); fin = []
    for o in out:
        if not any(o[1] @ p[1] > 0.9995 and abs(o[2] - p[2]) < 0.12 for p in fin): fin.append(o)
    return fin


def _hueco(mask, lado):
    """Celda donde cabe un cuadrado de `lado` mm, lo más centrada posible en la cara."""
    k = int(math.ceil(lado / PASO))
    if not mask.any() or min(mask.shape) < k: return None
    dt = ndimage.distance_transform_cdt(np.pad(mask, 1), metric='chessboard')[1:-1, 1:-1]
    if dt.max() * PASO * 2 - PASO < lado: return None
    ys, xs = np.nonzero(dt >= (k + 1) / 2); cy, cx = ndimage.center_of_mass(mask)
    s = np.minimum(dt[ys, xs] * PASO * 2, lado + 6) - 0.05 * np.hypot((ys - cy) * PASO, (xs - cx) * PASO)
    i = s.argmax()
    return ys[i], xs[i]


# Desde dónde mira el adulto: delante del set, con la tableta entre 25° y 70° sobre la mesa.
_D = np.array([[math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)]
               for e in map(math.radians, (25, 40, 55, 70)) for a in map(math.radians, range(0, 360, 20))])
_W = np.where(_D[:, 1] < -0.15, 1.0, np.where(_D[:, 1] < 0.3, 0.5, 0.15)); _W /= _W.sum()


def busca(piezas, tapan=()):
    """piezas: triángulos (n,3,3) en mm, Z arriba, frente en −y. Devuelve una marca o None por pieza.
    tapan: sólidos que también tapan (Lúa sentada en el zócalo)."""
    todo = np.concatenate(list(piezas) + list(tapan))
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(
        trimesh.Trimesh(todo.reshape(-1, 3), np.arange(len(todo) * 3).reshape(-1, 3), process=False))
    res = []
    for T in piezas:
        mejor = None
        for _a, n, d, Tf in _caras(T, TAMANOS[-1]):
            if n[2] < -0.1: continue
            u, v, n = ejes(n)
            P = np.stack([Tf @ u, Tf @ v], -1); lo = P.reshape(-1, 2).min(0) - 1; hi = P.reshape(-1, 2).max(0) + 1
            forma = tuple(np.ceil((hi - lo) / PASO).astype(int)[::-1])
            m = _raster(P, lo, forma)
            ys, xs = np.nonzero(m[::4, ::4])
            if not len(ys): continue
            O = np.outer((xs * 4 + .5) * PASO + lo[0], u) + np.outer((ys * 4 + .5) * PASO + lo[1], v) + n * (d + 0.05)
            loc, ir, _t = ray.intersects_location(O, np.tile(n, (len(O), 1)), multiple_hits=False)
            for k in ir[np.linalg.norm(loc - O[ir], axis=1) < 12] if len(ir) else ():
                m[max(ys[k] * 4 - 1, 0):ys[k] * 4 + 5, max(xs[k] * 4 - 1, 0):xs[k] * 4 + 5] = 0
            for mm in TAMANOS:
                h = _hueco(m, mm + 2 * BLANCO)
                if h is None: continue
                c = u * ((h[1] + .5) * PASO + lo[0]) + v * ((h[0] + .5) * PASO + lo[1]) + n * d
                ve = _D @ n > 0.35
                esq = np.array([c + n * 0.3 + u * a * mm / 2 + v * b * mm / 2 for a, b in ((0, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))])
                tapado = ray.intersects_any(np.repeat(esq, ve.sum(), 0), np.tile(_D[ve], (5, 1))).reshape(5, -1).any(0)
                vis = float(_W[ve][~tapado].sum())
                if mejor is None or vis * mm > mejor['vis'] * mejor['mm']:
                    mejor = dict(mm=mm, vis=vis, c=c, u=u, v=v)
                break
        res.append(mejor if mejor and mejor['vis'] >= VISTA_MIN else None)
    return res
