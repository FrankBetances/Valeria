"""Fotos sintéticas de los sets y de Lúa V6 con sus marcas, para probar el reconocimiento sin aparato.

Las piezas, su sitio y sus marcas son las que lleva la app (assets/sets/*.vmesh y arSetModels.generated.ts).
La cámara se mueve como una tableta en la mano y la imagen lleva desenfoque, grano y luz desigual.
NO sustituye a probarlo con piezas impresas: dice que el cálculo funciona, no que funcione la mesa de casa.

Uso: python3 escenas.py CARPETA [set…]      Necesita: numpy scipy pillow trimesh embreex opencv-python-headless
"""
import json, math, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
import trimesh
from scipy.ndimage import gaussian_filter

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MALLAS = os.path.join(RAIZ, 'android-native/valeria-ar/src/main/assets/sets')
TS = open(os.path.join(RAIZ, 'src/steam/arSetModels.generated.ts'), encoding='utf-8').read()
COLOR = json.loads(re.search(r'AR_SET_COLORS.*? = (\{.*?\});', TS).group(1))
LUA = json.loads(re.search(r'AR_LUA_PARTS.*? = (\[.*?\]);\n', TS).group(1))
LUA_MARCAS = json.loads(re.search(r'AR_LUA_MARKS.*? = (\[.*?\]);\n', TS).group(1))
SETS = {m[0]: json.loads(m[1]) for m in re.findall(r'^  "(S\d+)": (\{.*\}),$', TS, re.M)}
DIC = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_APRILTAG_36h11)
W, H, F = 1280, 720, 950.0
BLANCO = 2.0


def malla(n):
    b = open(f'{MALLAS}/{n}.vmesh', 'rb').read()
    return np.frombuffer(b, '<f4', offset=8).reshape(-1, 6)[:, :3].reshape(-1, 3, 3).astype(float)


def ry(a): return np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])


# S5: el barco gira sobre el filo de la ola (set_s05.montado: FILO 98 mm, girado 12° sobre la mesa y puesto a 40 mm).
BARCO = ('S5-CASCO-G', 'S5-MASTIL-G')
EJE = np.array([0, 0.098, -0.012])


def inclina(grados):
    """Positivo: baja la izquierda vista desde la tableta."""
    e = ry(math.radians(12)) @ [0, 0, 1]; a = math.radians(grados); k = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]])
    return np.eye(3) + math.sin(a) * k + (1 - math.cos(a)) * k @ k


def montaje(s, con_lua=True, lua_en=None, sin=(), barco=None):
    """Triángulos, color y marcas (centro, ejes, mm, id) en el ancla."""
    T, K, M = [], [], []
    if s in SETS:
        m = SETS[s]
        for p in m['steps'][-1]['pieces']:
            if p['code'] in sin: continue
            t = malla(p['m']) + p['p']
            if barco is not None and p['code'] in BARCO: t = (t - EJE) @ inclina(barco).T + EJE
            T.append(t); K.append(np.tile(COLOR[p['c']], (len(t), 1)))
        M += [q for q in m['marks'] if q['code'] not in sin]
        if barco is not None:
            R = inclina(barco)
            M = [dict(q, p=(R @ (np.array(q['p']) - EJE) + EJE).tolist(), x=(R @ q['x']).tolist(), y=(R @ q['y']).tolist()) if q['code'] in BARCO else q for q in M]
        lua_en = lua_en or (m['luaAt'], 0.0)
    lua_en = lua_en or ([0, 0, 0], 0.0)
    if con_lua:
        R = ry(lua_en[1])
        for p in LUA:
            t = malla(p['m']) @ R.T + lua_en[0]; T.append(t); K.append(np.tile(COLOR[p['c']], (len(t), 1)))
        M += [dict(q, p=(R @ q['p'] + lua_en[0]).tolist(), x=(R @ q['x']).tolist(), y=(R @ q['y']).tolist()) for q in LUA_MARCAS]
    return np.concatenate(T), np.concatenate(K), M


def foto(T, K, M, ojo, mira, semilla, giro=0.0):
    rng = np.random.default_rng(semilla)
    z = np.array(ojo) - mira; z /= np.linalg.norm(z); x = np.cross([0, 1, 0], z); x /= np.linalg.norm(x); y = np.cross(z, x)
    R = np.stack([x, y, z], 1) @ np.array([[math.cos(giro), -math.sin(giro), 0], [math.sin(giro), math.cos(giro), 0], [0, 0, 1]])
    quads, uv = [], []
    for q in M:
        u, v = np.array(q['x']), np.array(q['y']); n = np.cross(u, v); L = (q['mm'] / 2 + BLANCO) / 1000; c = np.array(q['p']) + n * 0.00025
        quads += [[c - u * L - v * L, c + u * L - v * L, c + u * L + v * L], [c - u * L - v * L, c + u * L + v * L, c - u * L + v * L]]
    mesa = np.array([[[-3, 0, 3], [3, 0, 3], [3, 0, -3]], [[-3, 0, 3], [3, 0, -3], [-3, 0, -3]]], float)
    todo = np.concatenate([T, np.array(quads).reshape(-1, 3, 3), mesa])
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(todo.reshape(-1, 3), np.arange(len(todo) * 3).reshape(-1, 3), process=False))
    e = 2                                                  # la escena se traza a doble resolución y se reduce: bordes como los de una cámara
    px, py = np.meshgrid((np.arange(W * e) + .5) / e, (np.arange(H * e) + .5) / e)
    D = np.stack([(px - W / 2) / F, -(py - H / 2) / F, -np.ones_like(px)], -1).reshape(-1, 3); D /= np.linalg.norm(D, axis=1)[:, None]; D = D @ R.T
    k = ray.intersects_first(np.tile(ojo, (len(D), 1)), D)
    nr = np.cross(todo[:, 1] - todo[:, 0], todo[:, 2] - todo[:, 0]); nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-12
    luz = np.array([0.35, 0.85, 0.40]); luz /= np.linalg.norm(luz)
    gris = np.concatenate([K @ [0.3, 0.59, 0.11], np.ones(len(quads)), [0.55, 0.55]])
    tono = gris * (0.5 + 0.5 * np.clip(nr @ luz, 0, 1))
    im = np.where(k >= 0, tono[k], 0.4)
    q0 = len(T); enq = np.nonzero((k >= q0) & (k < q0 + len(quads)))[0]
    if len(enq):
        t = todo[k[enq], 0]; nn = nr[k[enq]]; s = ((t - ojo) * nn).sum(1) / (D[enq] * nn).sum(1); P = ojo + D[enq] * s[:, None]
        iq = (k[enq] - q0) // 2
        for j in np.unique(iq):
            q = M[j]; w = iq == j; r = P[w] - q['p']; L = q['mm'] / 1000
            cu, cv = ((r @ q['x']) / L + .5) * 8, (.5 - (r @ q['y']) / L) * 8
            pat = np.rot90(cv2.aruco.generateImageMarker(DIC, q['id'], 8), 2)      # OpenCV dibuja la familia AprilTag cabeza abajo
            dentro = (cu >= 0) & (cu < 8) & (cv >= 0) & (cv < 8)
            col = np.where(dentro, pat[np.clip(cv, 0, 7).astype(int), np.clip(cu, 0, 7).astype(int)] / 255 * 0.9 + 0.05, 0.95)
            im[enq[w]] = col * (0.5 + 0.5 * max(nn[w][0] @ luz, 0))
    im = im.reshape(H, e, W, e).mean((1, 3))
    im *= 0.75 + 0.35 * (px[::e, ::e] / W) * rng.uniform(-1, 1) + 0.1
    im = gaussian_filter(im, 0.8) * 255 + rng.normal(0, 4, im.shape)
    return np.clip(im, 0, 255).astype(np.uint8), R


def caso(a):
    dest, nombre, s, kw, ojo, mira, semilla = a
    T, K, M = montaje(s, **kw)
    im, R = foto(T, K, M, np.array(ojo), np.array(mira), semilla)
    cv2.imwrite(f'{dest}/{nombre}.png', im)
    return {'foto': nombre, 'set': s, 'R': R.ravel().tolist(), 't': list(ojo), 'lua': kw.get('lua_en') and [*kw['lua_en'][0], kw['lua_en'][1]],
            'barco': kw.get('barco')}


def vista(d, el, az, c=(0, 0.03, 0)):
    el, az = math.radians(el), math.radians(az)
    return [c[0] + d * math.cos(el) * math.sin(az), c[1] + d * math.sin(el), c[2] + d * math.cos(el) * math.cos(az)]


if __name__ == '__main__':
    dest = sys.argv[1]; os.makedirs(dest, exist_ok=True)
    quiero = sys.argv[2:]; casos = []
    for s, m in SETS.items():
        for i, (el, az) in enumerate(((48, 0), (40, -45), (40, 45))):
            casos.append((dest, f'{s}_{i}', s, dict(con_lua=False), vista(0.62, el, az), (0, 0.03, 0), len(casos)))
    for i, az in enumerate((0, 60, 120, 180, 240, 300)):   # Lúa sola, dando la vuelta a su alrededor
        casos.append((dest, f'LUA_{i}', 'LUA', dict(lua_en=([0.02, 0, -0.03], 0.3)), vista(0.55, 38, az), (0, 0.08, 0), 100 + i))
    for i, g in enumerate((-14, -8, 0, 8, 14)):             # el barco pirata, bajando a un lado y a otro
        casos.append((dest, f'S5_barco_{i}', 'S5', dict(con_lua=False, barco=g), vista(0.5, 45, 8), (0, 0.05, 0), 200 + i))
    casos = [c for c in casos if not quiero or c[2] in quiero]
    with ProcessPoolExecutor(3) as ex: res = list(ex.map(caso, casos))
    json.dump({'fx': F, 'fy': F, 'cx': W / 2, 'cy': H / 2, 'fotos': res, 'lua': LUA_MARCAS, 'sets': {s: m['marks'] for s, m in SETS.items()}},
              open(f'{dest}/verdad.json', 'w'))
    print(len(res), 'fotos')
