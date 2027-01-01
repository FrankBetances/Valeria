"""Secuencia corta de fotos sintéticas de un set: cámara casi quieta, un bloque cae sobre una marca y se va.

Usa las mismas piezas, marcas y cámara que ../escenas.py.  Uso: python3 escena.py CARPETA [set]
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import cv2
import numpy as np
import trimesh
from escenas import F, H, W, SETS, foto, montaje, vista

MIRA = np.array([0, 0.03, 0])
OJO = np.array(vista(0.55, 48, 0))


def elige(M):
    """La marca boca arriba más cercana a la cámara y a más de 5 cm de otra también boca arriba."""
    arriba = [q for q in M if np.cross(q['x'], q['y'])[1] > 0.95]
    return min(arriba, key=lambda q: np.linalg.norm(OJO - q['p']))


def caso(a):
    dest, k, s, tapa = a
    T, K, M = montaje(s, con_lua=False)
    if tapa:                                   # un bloque de 38 × 25 × 38 mm apoyado encima
        b = trimesh.creation.box((0.038, 0.025, 0.038))
        q = elige(M)
        t = b.vertices[b.faces] + np.array(q['p']) + [0.002, 0.0135, -0.002]
        T = np.concatenate([T, t]); K = np.concatenate([K, np.tile([0.9, 0.35, 0.1], (len(t), 1))])
    ojo = OJO + np.random.default_rng(1000 + k).uniform(-0.001, 0.001, 3)
    im, R = foto(T, K, M, ojo, MIRA, k)
    cv2.imwrite(f'{dest}/f{k:02d}.png', im)
    return {'foto': f'f{k:02d}', 'R': R.ravel().tolist(), 't': ojo.tolist(), 'bloque': tapa}


if __name__ == '__main__':
    dest = sys.argv[1]; os.makedirs(dest, exist_ok=True)
    s = sys.argv[2] if len(sys.argv) > 2 else 'S1'
    casos = [(dest, k, s, 12 <= k < 24) for k in range(32)]
    with ProcessPoolExecutor(3) as ex:
        res = list(ex.map(caso, casos))
    M = SETS[s]['marks']
    json.dump({'fx': F, 'fy': F, 'cx': W / 2, 'cy': H / 2, 'fotos': res, 'tapada': elige(M)['id'],
               'marcas': {q['id']: q['mm'] for q in M}}, open(f'{dest}/secuencia.json', 'w'))
    print(len(res), 'fotos; se tapa la marca', elige(M)['id'])
