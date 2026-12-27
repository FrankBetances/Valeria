"""Hoja para imprimir las marcas de RA a tamaño real, con el dibujo de dónde va cada una.

  python3 scripts/build-marcas-ra.py --construye ../lua-construye
  → docs/marcas-ra/marcas-lua-v6-y-sets.pdf

Las marcas y su sitio son los de la app (arSetModels.generated.ts). Se dibujan en vectores, sin
imagen que se pueda reescalar. Necesita: numpy trimesh embreex pillow opencv-python-headless reportlab
"""
import argparse, io, os, re, sys
import numpy as np
import trimesh
from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, 'ar-prueba'))
import cv2                                                                                  # noqa: E402
from escenas import BLANCO, COLOR, DIC, LUA, LUA_MARCAS, SETS, malla                         # noqa: E402

ap = argparse.ArgumentParser(); ap.add_argument('--construye', required=True); A = ap.parse_args()
sys.path.insert(0, os.path.join(A.construye, 'cad', 'v2'))
import bom_v2                                                                               # noqa: E402
NOMBRE = {f[0]: f[1] for _t, _n, fs in bom_v2.SETS.values() for f in fs}
TITULO = dict(re.findall(r'^## (S\d+) · (.+)$', open(os.path.join(A.construye, 'docs', 'FICHAS_SETS_V2.es.md'), encoding='utf-8').read(), re.M))
SITIO_LUA = ['Detrás de la cabeza (la nuca)', 'Base, esquina de delante a la izquierda', 'Base, esquina de delante a la derecha',
             'Base, esquina de detrás a la izquierda', 'Base, esquina de detrás a la derecha']
SALE = os.path.join(AQUI, '..', 'docs', 'marcas-ra', 'marcas-lua-v6-y-sets.pdf')


def dibujo(piezas, q, n=420):
    """La pieza con su marca puesta, desde el lado en que mejor se ve."""
    lados = [(a, b) for a in (0.35, -0.35) for b in (1, -1)]
    return mira(piezas, q, n, max(lados, key=lambda l: mira(piezas, q, 90, l)[1] + (l == lados[0])))


def mira(piezas, q, n, lado):
    T = np.concatenate([malla(p['m']) + p.get('p', [0, 0, 0]) for p in piezas]); K = np.concatenate([np.tile(COLOR[p['c']], (len(malla(p['m'])), 1)) for p in piezas])
    c, u, v = (np.array(q[k], float) for k in 'pxy'); nm = np.cross(u, v)
    a, b = lado; d = nm + a * u + (0.55 * b * np.array([0, 1, 0]) if nm[1] < 0.8 else -0.75 * b * v); d /= np.linalg.norm(d)
    arr = np.array([0, 1, 0]) if abs(d[1]) < 0.95 else v
    x = np.cross(arr, d); x /= np.linalg.norm(x); y = np.cross(d, x)
    P = T.reshape(-1, 3); m = (P.max(0) + P.min(0)) / 2; r = max(np.abs((P - m) @ x).max(), np.abs((P - m) @ y).max()) * 1.06
    L = (q['mm'] / 2 + BLANCO) / 1000; o = c + nm * 0.0004
    pega = [[o - u * L - v * L, o + u * L - v * L, o + u * L + v * L], [o - u * L - v * L, o + u * L + v * L, o - u * L + v * L]]
    todo = np.concatenate([T, pega]); ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(todo.reshape(-1, 3), np.arange(len(todo) * 3).reshape(-1, 3), process=False))
    e = 2; g = ((np.arange(n * e) + .5) / (n * e) * 2 - 1) * r; gx, gy = np.meshgrid(g, -g); O = m + gx.reshape(-1, 1) * x + gy.reshape(-1, 1) * y + d
    k = ray.intersects_first(O, np.tile(-d, (len(O), 1)))
    nr = np.cross(todo[:, 1] - todo[:, 0], todo[:, 2] - todo[:, 0]); nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-12
    luz = d + 0.6 * y - 0.5 * x; luz /= np.linalg.norm(luz)
    col = np.concatenate([K, np.ones((2, 3))]); im = np.ones((len(O), 3)); h = k >= 0
    im[h] = col[k[h]] * (0.55 + 0.45 * np.clip(nr[k[h]] @ luz, 0, 1))[:, None]
    w = np.nonzero(k >= len(T))[0]
    if len(w):
        s = ((c - O[w]) @ nm) / (-d @ nm); R = O[w] - d * s[:, None] - c
        cu, cv_ = ((R @ u) / (q['mm'] / 1000) + .5) * 8, (.5 - (R @ v) / (q['mm'] / 1000)) * 8
        p = patron(q['id']); den = (cu >= 0) & (cu < 8) & (cv_ >= 0) & (cv_ < 8)
        im[w] = np.where(den, p[np.clip(cv_, 0, 7).astype(int), np.clip(cu, 0, 7).astype(int)], 1.0)[:, None]
    im = im.reshape(n, e, n, e, 3).mean((1, 3)); return Image.fromarray((im * 255).astype(np.uint8)), len(w)


def patron(i): return np.rot90(cv2.aruco.generateImageMarker(DIC, i, 8), 2) / 255.0


def marca(c, i, lado, x, y):
    """Marca centrada en (x, y) mm, con el corte por fuera del borde blanco."""
    p = patron(i); s = lado / 8
    c.setFillGray(0); c.rect((x - lado / 2) * mm, (y - lado / 2) * mm, lado * mm, lado * mm, stroke=0, fill=1); c.setFillGray(1)
    for f in range(8):
        for k in range(8):
            if p[f, k] > .5: c.rect((x - lado / 2 + k * s) * mm, (y + lado / 2 - (f + 1) * s) * mm, s * mm * 1.002, s * mm * 1.002, stroke=0, fill=1)
    L = lado + 2 * BLANCO; c.setStrokeGray(.55); c.setLineWidth(.3); c.setDash(1.5, 1.5); c.rect((x - L / 2) * mm, (y - L / 2) * mm, L * mm, L * mm, stroke=1, fill=0); c.setDash()


for n, f in (('T', 'DejaVuSans'), ('B', 'DejaVuSans-Bold')):
    pdfmetrics.registerFont(TTFont(n, next(p for p in (f'/usr/share/fonts/truetype/dejavu/{f}.ttf', os.path.join(os.path.dirname(__import__('matplotlib').__file__), 'mpl-data/fonts/ttf', f + '.ttf')) if os.path.exists(p))))
c = canvas.Canvas(SALE, pagesize=A4, invariant=1); c.setTitle('Marcas de realidad aumentada · Lúa V6 y los sets de Construye con Lúa'); W, H = 210, 297


def cabeza(titulo, sub):
    c.setFillGray(0); c.setFont('B', 13); c.drawString(15 * mm, (H - 18) * mm, titulo); c.setFont('T', 8.5); c.drawString(15 * mm, (H - 28) * mm, sub)
    c.setLineWidth(.6); c.setStrokeGray(0); c.line(145 * mm, (H - 18) * mm, 195 * mm, (H - 18) * mm)
    for k in range(6): c.line((145 + 10 * k) * mm, (H - 18) * mm, (145 + 10 * k) * mm, (H - 16) * mm)
    c.setFont('T', 6.5); c.drawRightString(195 * mm, (H - 21.5) * mm, 'Esta regla tiene que medir 50 mm')


hojas = [('Lúa V6', [(q, SITIO_LUA[i], [dict(p) for p in LUA]) for i, q in enumerate(LUA_MARCAS)])]
for s, m in SETS.items():
    pz = {p['i']: p for p in m['steps'][-1]['pieces']}
    hojas.append((f'{s} · {TITULO[s]}', [(q, NOMBRE[q['code']] + (f" ({q['copy'] + 1} de {sum(r['code'] == q['code'] for r in m['marks'])})" if sum(r['code'] == q['code'] for r in m['marks']) > 1 else ''), [pz[q['piece']]]) for q in m['marks']]))
sub = 'Imprime al 100 %, sin ajustar a la página. Corta por la línea de puntos y pega cada marca donde y como se ve en el dibujo.'
mal = []
for titulo, filas in hojas:
    for a in range(0, len(filas), 8):
        cabeza(titulo, sub)
        for j, (q, nom, pz) in enumerate(filas[a:a + 8]):
            x0, y0 = 15 + 92 * (j % 2), H - 33 - 60 * (j // 2 + 1)
            im, visto = dibujo(pz, q)
            if visto < 400: mal.append((titulo, q['id'], visto))
            b = io.BytesIO(); im.save(b, 'JPEG', quality=88); b.seek(0)
            c.drawImage(ImageReader(b), (x0 + 38) * mm, (y0 + 6) * mm, 46 * mm, 46 * mm)
            marca(c, q['id'], q['mm'], x0 + 18, y0 + 30)
            c.setFillGray(0); c.setFont('B', 7.5); c.drawString(x0 * mm, (y0 + 4) * mm, nom[:58]); c.setFont('T', 6.5); c.drawString(x0 * mm, (y0 + .8) * mm, f"Marca {q['id']} · {q['mm']} mm" + (f" · {q['code']}" if titulo != 'Lúa V6' else ''))
        c.setFillGray(.25); c.setFont('T', 7); c.drawString(15 * mm, 12 * mm, 'Las pega y las revisa un adulto. Una marca suelta es una pieza pequeña: si se despega, se retira. No la tapes con plástico brillante.')
        c.showPage()
c.save(); print(os.path.normpath(SALE), len(hojas), 'hojas;', 'mal vistas:', mal)
