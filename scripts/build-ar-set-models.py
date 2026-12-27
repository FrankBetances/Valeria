#!/usr/bin/env python3
"""Valeria+ · Modelos 3D y marcas de los sets y de Lúa para la RA (Lúa V6 y sets v2.0, 27/12/2026).

Fuente única: `lua-construye` (cad/v2/set_sNN.py: los sólidos de cada set y su montaje,
`escena()`) y `lua-firmware` (Lúa V6: stl_v6/montaje, stl_v6/lista.json y la marca de la nuca
de stl_v6/sets/interfaz-construye-v6.json). De ahí salen:
  · android-native/valeria-ar/src/main/assets/sets/*.vmesh  (mallas, metros)
  · src/steam/arSetModels.generated.ts                      (pasos, colores y marcas)
  · docs/marcas-ra/marcas.json                              (marcas: las lee la hoja imprimible)

Uso:  python3 scripts/build-ar-set-models.py --construye ../lua-construye --firmware ../lua-firmware
Necesita: manifold3d==3.5.4 numpy scipy pillow trimesh embreex meshoptimizer
No inventa geometría: cada pieza, color y posición sale de esos repositorios.
Ejes de salida (ancla de ARCore): X = x, Y = z (arriba), Z = −y, en metros.

El número de cada marca NO cambia al regenerar: está en hojas ya impresas. Una pieza nueva
coge el siguiente libre de su set y nunca se reordena.
"""
import argparse, glob, importlib, json, math, os, pickle, re, struct, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--construye', required=True)
ap.add_argument('--firmware', required=True)
ap.add_argument('--cache', help='fichero donde guardar los montajes leídos, para repetir sin volver a calcular los sólidos')
args = ap.parse_args()
AQUI = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(AQUI)
OUT_MESH = os.path.join(ROOT, 'android-native/valeria-ar/src/main/assets/sets')
OUT_TS = os.path.join(ROOT, 'src/steam/arSetModels.generated.ts')
OUT_MARCAS = os.path.join(ROOT, 'docs/marcas-ra/marcas.json')
C, F = os.path.abspath(args.construye), os.path.abspath(args.firmware)
sys.path[:0] = [AQUI, C, os.path.join(C, 'cad/v2')]
import meshoptimizer                  # noqa: E402
import trimesh                        # noqa: E402
import ar_marcas                      # noqa: E402

N_SETS = 15
CARAS_MAX = 900                      # triángulos por pieza: en RA no se ve más y el APK lo nota
CARAS_LUA = 2000
IDS_POR_SET = 20                      # S0: 20–39, S1: 40–59 … S14: 300–319. Lúa: 0–19

# Lo que se mueve al jugar: personajes, bolas, cargas, fichas. Va en el último paso y no fija el set.
SUELTAS = re.compile(r'^PJ-(?!NIDO)|^K-(FIC|NFC|LLAVE)|-(BOL|BOLA|COF-\d+|CAR|FRU|LLA|PIS|CMD|DAD|DADO|MON|TIT|TURNO|SOR|DEST|MEG|LUPA|CUCH|OLLA|'
                     r'ROPA|MANTA|ESPUMA|GOTA|REG|SEM(?!-)|BOQ|RIT|BAQ|OTO|TER|CEP|TIR|CUE|CAT|PIE|FRE|LIM|ZAN|PAN|TOM|SIL|LLA-\w+|COC|AMB|CAM|LOC|VAG|MAR|CAJON)-')


def tris(v, f): return np.asarray(v)[:, :3].astype(float)[np.asarray(f)]


_E = np.array([[math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)]
               for e in (-1.2, -0.6, 0.0, 0.5, 1.0, 1.45) for a in np.arange(0, 2 * math.pi, math.pi / 5)])


def simplifica(v, f, n):
    """La piel de la pieza, con `n` triángulos como mucho: roscas, topes y huecos de dentro no se ven en RA."""
    v, f = np.asarray(v)[:, :3].astype(np.float32), np.asarray(f).astype(np.uint32)
    if len(f) <= n: return tris(v, f)
    t = tris(v, f); nr = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nr /= np.linalg.norm(nr, axis=1)[:, None] + 1e-12
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(v, f, process=False))
    ve, c = np.zeros(len(t), bool), t.mean(1) + nr * 0.02
    for d in _E:
        k = np.nonzero(~ve & (nr @ d > 0.05))[0]
        if len(k): ve[k[~ray.intersects_any(c[k], np.tile(d, (len(k), 1)))]] = True
    f = f[ve]
    fuera = np.zeros(len(f) * 3, np.uint32)
    m = meshoptimizer.simplify(fuera, f.ravel(), v, target_index_count=n * 3, target_error=0.05)
    r = fuera[:m].reshape(-1, 3)
    if len(r) > 1.5 * n:                          # relieves finos (huellas, dibujos) que no se dejan reducir
        m = meshoptimizer.simplify_sloppy(fuera, f.ravel(), v, target_index_count=int(n * 4.5), target_error=0.05)
        r = fuera[:m].reshape(-1, 3)
    return tris(v, r)


def write_vmesh(name, t_mm):
    """t_mm en ejes del set (Z arriba). Sale en ejes del ancla, metros, con normal plana."""
    t = t_mm / 1000.0
    g = np.stack([t[..., 0], t[..., 2], -t[..., 1]], axis=-1)
    nrm = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); ln = np.linalg.norm(nrm, axis=1); ok = ln > 1e-12
    g, nrm = g[ok], nrm[ok] / ln[ok][:, None]
    data = np.concatenate([g, np.repeat(nrm[:, None, :], 3, axis=1)], axis=2).astype('<f4')
    with open(os.path.join(OUT_MESH, name + '.vmesh'), 'wb') as f:
        f.write(b'VM01'); f.write(struct.pack('<I', len(g) * 3)); f.write(data.tobytes())


def rigida(A, B):
    """Giro y traslación que llevan los vértices de A a los de B (misma pieza, misma numeración)."""
    a, b = A.mean(0), B.mean(0)
    U, _s, Vt = np.linalg.svd((A - a).T @ (B - b)); R = Vt.T @ np.diag([1, 1, np.sign(np.linalg.det(Vt.T @ U.T))]) @ U.T
    t = b - R @ a
    return R, t, float(np.abs(A @ R.T + t - B).max())


def lee_set(k):
    """Escena montada de un set, con la marca de cada pieza en ejes de la escena."""
    m = importlib.import_module(f'set_s{k:02d}')
    piezas = [(c, np.asarray((q := s.to_mesh()).vert_properties)[:, :3].astype(float), np.asarray(q.tri_verts), col) for c, s, col in m.escena()[0]]
    tapan = []
    if k == 0:                         # Lúa se sienta en el zócalo: ahí no va una marca
            tapan = [trimesh.creation.box((164, 164, 60)).triangles.view(np.ndarray) + [0, m.EJE_Y, m.H + 30.5]]
    marcas = ar_marcas.busca([tris(v, f) for _c, v, f, _k in piezas], tapan)
    return m.NOMBRE, piezas, marcas


def marca_gl(q, c):
    g = lambda p: [round(float(x), 5) for x in (p[0], p[2], -p[1])]
    return {'p': g((np.array(q['c']) - [c[0], c[1], 0]) / 1000), 'x': g(q['u']), 'y': g(q['v'])}


def monta(k, nombre, piezas, marcas, previas):
    V = np.concatenate([v for _c, v, _f, _k in piezas]); lo, hi = V.min(0), V.max(0)
    cen = ((lo + hi) / 2)[:2]
    # Clases: misma pieza y misma malla. Cada copia de una clase lleva la marca en el mismo sitio.
    clases = {}
    for i, (c, v, f, _k) in enumerate(piezas): clases.setdefault((c, len(v)), []).append(i)
    malla, giro, usadas = {}, {}, {}
    for (c, _n), ix in clases.items():
        for i in ix:
            v = piezas[i][1]
            for j, nom in usadas.get((c, _n), []):
                R, t, e = rigida(piezas[j][1], v)
                if e < 0.02 and np.allclose(R, np.eye(3), atol=1e-4): malla[i] = (nom, piezas[j][1].mean(0)); break
            else:
                n_c = sum(len(x) for (cc, _), x in usadas.items() if cc == c)
                nom = f'{c}_s{k}' + (f'_{n_c}' if n_c else '')
                o = v.mean(0); write_vmesh(nom, simplifica(v - o, piezas[i][2], CARAS_MAX))
                usadas.setdefault((c, _n), []).append((i, nom)); malla[i] = (nom, o)
    out = []
    por_codigo = {}
    for (c, _n), ix in clases.items():
        buenas = [i for i in ix if marcas[i]]
        if not buenas or c.startswith(('PJ-', 'K-FIC', 'K-NFC')): continue
        b = max(buenas, key=lambda i: marcas[i]['mm'] * marcas[i]['vis'])
        s = marcas[b]['mm'] * marcas[b]['vis']
        if c not in por_codigo or s > por_codigo[c][0]: por_codigo[c] = (s, b, ix)
    libre = 20 + k * IDS_POR_SET
    ids = {(q['code'], q['copy']): q['id'] for q in previas}
    ocup = set(ids.values())
    for c, (_s, b, ix) in por_codigo.items():
        for n_c, i in enumerate(ix):
            R, t, e = rigida(piezas[b][1], piezas[i][1])
            if e > 0.05: continue      # no es la misma pieza rígida (otra postura): sin marca
            q = marcas[b]
            if (c, n_c) not in ids:
                while libre in ocup: libre += 1
                ids[(c, n_c)] = libre; ocup.add(libre)
            assert ids[(c, n_c)] < 20 + (k + 1) * IDS_POR_SET, f'S{k}: demasiadas marcas'
            out.append({'id': ids[(c, n_c)], 'mm': q['mm'], 'code': c, 'copy': n_c, 'piece': i,
                        'base': not SUELTAS.search(c),
                        **marca_gl({'c': R @ q['c'] + t, 'u': R @ q['u'], 'v': R @ q['v']}, cen)})
    out.sort(key=lambda q: q['id'])
    # Pasos: lo que toca la mesa, lo que va encima y, al final, los amigos y las cosas que se mueven.
    grupo = {}
    for i, (c, v, _f, _k) in enumerate(piezas):
        grupo[i] = 2 if SUELTAS.search(c) and not c.startswith('K-LLAVE') else (0 if v[:, 2].min() < 6 else 1)
    pasos, hechas = [], []
    for g in (0, 1, 2):
        nuevas = [i for i in grupo if grupo[i] == g]
        if not nuevas: continue
        fila, flechas = [], []
        for i in hechas + nuevas:
            nom, o = malla[i]
            c, v, _f, col = piezas[i]
            d = np.zeros(3)
            if (nj := next((j for j in range(len(piezas)) if malla[j][0] == nom and np.allclose(piezas[j][1].mean(0), o)), i)) != i:
                d = v.mean(0) - piezas[nj][1].mean(0)
            p = o + d
            fila.append({'m': nom, 'code': c, 'c': col, 'i': i, 'placed': i in hechas,
                         'p': [round(float(x) / 1000, 4) for x in (p[0] - cen[0], p[2], cen[1] - p[1])]})
            if i in nuevas and g == 1 and len(flechas) < 4:
                x, y, z = [float(q) / 1000 for q in (v[:, 0].mean() - cen[0], v[:, 2].max(), cen[1] - v[:, 1].mean())]
                flechas.append([[round(x, 4), round(y + 0.09, 4), round(z, 4)], [round(x, 4), round(y + 0.02, 4), round(z, 4)]])
        pasos.append({'pieces': fila, 'arrows': flechas, 'lua': []})
        hechas += nuevas
    fondo = -(hi[1] - lo[1]) / 2000 - 0.10          # Lúa, detrás del set y mirando a quien juega
    return {'center': [round(float(x), 1) for x in cen], 'size': [round(float(x), 1) for x in (hi - lo)[:2]],
            'luaAt': [0, 0, round(float(fondo), 4)], 'steps': pasos, 'marks': out}, nombre


# --- Lúa V6 -------------------------------------------------------------------------------------
# Las alternativas del mismo enchufe se quedan fuera (cascabel ↔ lazo, sombrero ↔ flor) y lo que va por dentro.
LUA_FUERA = {'v6_sombrero', 'v6_cascabel', 'v6_cuerpo_base', 'v6_tapa_bahia_moneda', 'v6_cabeza_tapa_moneda', 'v6_tpu_cuna_electronica',
             'v6_tpu_marco_lector', 'v6_tpu_tope_bateria', 'v6_tpu_huella_pata_izq', 'v6_tpu_huella_pata_der', 'v6_tpu_tapon_usb'}


def color_lua(n, lista):
    mat = lista.get(n, {}).get('material') or lista.get(re.sub(r'^v6_tpu_', 'v6_', n), {}).get('material')
    if mat is None and n.startswith('v6_tpu_'): mat = 'TPU rosa'
    if mat is None: raise SystemExit(f'sin material en lista.json: {n}')
    return mat


def lua():
    sys.path.insert(0, os.path.join(F, 'cad/v6'))
    forma = open(f'{F}/cad/v6/forma_lua.py', encoding='utf-8').read(); elec = open(f'{F}/cad/v6/electronica_v6.py', encoding='utf-8').read()
    num = lambda t, k: float(re.search(rf'^{k} = (?:F\.Y_CARA \+ )?(-?[\d.]+)', t, re.M).group(1))
    lista = json.load(open(f'{F}/stl_v6/lista.json', encoding='utf-8'))
    partes, cajas, esquinas = [], [], None
    for f in sorted(glob.glob(f'{F}/stl_v6/montaje/*.stl')):
        n = os.path.basename(f)[:-4]
        if n in LUA_FUERA: continue
        m = trimesh.load(f); v = np.asarray(m.vertices); cajas.append(m.bounds)
        write_vmesh('lua_' + n, simplifica(v, m.faces, CARAS_LUA))
        partes.append({'m': 'lua_' + n, 'c': color_lua(n, lista)})
        if n == 'v6_base_sets': base = m.bounds
    # La pantalla: el cristal de la placa redonda, donde Lúa pone la cara.
    seg, r, zc, y0 = 32, 24.0, num(forma, 'Z_OJOS') - num(forma, 'BAJA'), num(forma, 'Y_CARA') + num(elec, 'Y_CRISTAL')
    a = np.linspace(0, 2 * math.pi, seg + 1)
    disco = np.array([[[0, y0, zc], [r * math.cos(p), y0, zc + r * math.sin(p)], [r * math.cos(q), y0, zc + r * math.sin(q)]] for p, q in zip(a, a[1:])])
    write_vmesh('lua_pantalla', disco); partes.append({'m': 'lua_pantalla', 'c': 'pantalla'})
    lo, hi = np.min([b[0] for b in cajas], 0), np.max([b[1] for b in cajas], 0)
    # Marcas: la nuca (prevista en la V6) y las cuatro esquinas de la base de los sets, que se ven por todos los lados.
    I = json.load(open(f'{F}/stl_v6/sets/interfaz-construye-v6.json', encoding='utf-8'))
    e, q = I['eje_de_lua'], I['marca_de_la_nuca']
    u, v, _n = ar_marcas.ejes(np.array(q['normal']))
    marcas = [dict(id=0, mm=int(q['marcador']), code='NUCA', copy=0, piece=-1, base=True, **marca_gl({'c': np.array(q['centro']) - [*e, 0], 'u': u, 'v': v}, (0, 0)))]
    return partes, [float(round(x, 1)) for x in (*lo, *hi)], marcas, base


def esquinas_base(base):
    """Las esquinas de v6_base_sets: 28 mm si caben sin que las tape una pata; si no, lo que quepa."""
    T = {os.path.basename(f)[:-4]: trimesh.load(f) for f in glob.glob(f'{F}/stl_v6/montaje/*.stl')}
    fijo = T.pop('v6_base_sets'); resto = trimesh.util.concatenate(list(T.values()))
    z = base[1][2]; out = []
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(resto)
    propio = trimesh.ray.ray_pyembree.RayMeshIntersector(fijo)
    for n, (sx, sy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        for mm in ar_marcas.TAMANOS:
            L = mm + 2 * ar_marcas.BLANCO; mejor = None
            for dx in np.arange(1, 30, 1.0):
                for dy in np.arange(1, 30, 1.0):
                    c = np.array([sx * (base[1][0] - dx - L / 2), sy * (base[1][1] - dy - L / 2), z])
                    g = np.stack(np.meshgrid(np.linspace(-L / 2, L / 2, 9), np.linspace(-L / 2, L / 2, 9)), -1).reshape(-1, 2)
                    O = np.c_[c[0] + g[:, 0], c[1] + g[:, 1], np.full(len(g), z + 30.0)]
                    loc, ir, _ = propio.intersects_location(O, np.tile([0, 0, -1.0], (len(g), 1)), multiple_hits=False)
                    if len(ir) < len(g) or np.abs(loc[:, 2] - z).max() > 0.1: continue
                    O[:, 2] = z + 0.1
                    loc, ir, _ = ray.intersects_location(O, np.tile([0, 0, 1.0], (len(g), 1)), multiple_hits=False)
                    if len(ir) and (loc[:, 2] - z < 25).any(): continue      # una pata encima: ahí no se pega
                    mejor = c; break
                if mejor is not None: break
            if mejor is not None: break
        if mejor is None: continue
        u, v, _n = ar_marcas.ejes(np.array([0, 0, 1.0]))
        out.append(dict(id=1 + n, mm=mm, code='BASE', copy=n, piece=-1, base=True, **marca_gl({'c': mejor, 'u': u, 'v': v}, (0, 0))))
    return out


if __name__ == '__main__':
    os.makedirs(OUT_MESH, exist_ok=True); os.makedirs(os.path.dirname(OUT_MARCAS), exist_ok=True)
    for viejo in glob.glob(OUT_MESH + '/*.vmesh'): os.remove(viejo)      # sin mallas de una generación anterior en el APK
    previas = json.load(open(OUT_MARCAS, encoding='utf-8')) if os.path.isfile(OUT_MARCAS) else {}
    partes, caja, m_lua, base = lua()
    m_lua += esquinas_base(base)
    if args.cache and os.path.isfile(args.cache): leidos = pickle.load(open(args.cache, 'rb'))
    else:
        with ProcessPoolExecutor(4) as ex: leidos = list(ex.map(lee_set, range(N_SETS)))
        if args.cache: pickle.dump(leidos, open(args.cache, 'wb'))
    modelos, nombres = {}, {}
    for k, (nombre, piezas, marcas) in enumerate(leidos):
        modelos[f'S{k}'], nombres[f'S{k}'] = monta(k, nombre, piezas, marcas, previas.get('sets', {}).get(f'S{k}', {}).get('marcas', []))
    for s, m in modelos.items():
        if not any(q['base'] for q in m['marks']): raise SystemExit(f'{s}: ninguna marca que fije el set')
    import lib_mundo_lua as B
    hexa = lambda h: [round(int(h[i:i + 2], 16) / 255, 3) for i in (1, 3, 5)]
    WEB = dict(re.findall(r'"(\w+)": "(#[0-9a-f]{6})"', re.search(r'^WEB = \{(.*?)\}', open(f'{F}/cad/v6/render_lua.py', encoding='utf-8').read(), re.S | re.M).group(1)))
    colores = {k: [round(float(x), 3) for x in B.RGB[k]] for k in (B.CORAL, B.SOL, B.BOSQUE, B.CREMA)}
    colores['pantalla'] = hexa(WEB['petroleo'])
    for p in partes:
        c = p['c']
        if c in colores: continue
        t = re.sub(r'^(PLA|PETG|TPU)( \d+A)? ', '', c).replace(' ', '_')
        colores[c] = hexa(WEB[{'natural': 'nata'}.get(t, t)])
    rev = lambda r: subprocess.run(['git', '-C', r, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
    J = lambda o: json.dumps(o, ensure_ascii=False)
    with open(OUT_TS, 'w', encoding='utf-8') as f:
        f.write(f'''// GENERADO por scripts/build-ar-set-models.py. No se edita a mano.
// Fuente: lua-construye {rev(C)} (cad/v2, escena() de cada set) y lua-firmware {rev(F)} (Lúa V6).
// Posiciones en metros, ejes del ancla (X derecha, Y arriba, Z hacia la tableta).
// Marcas: AprilTag 36h11. `p` es el centro; `x` e `y`, los ejes de la marca (derecha y arriba).
/* eslint-disable */
export const AR_SET_COLORS: Record<string, readonly [number, number, number]> = {J(colores)};
export const AR_LUA_PARTS: readonly {{ m: string; c: string }}[] = {J(partes)};
export const AR_LUA_BBOX_MM: readonly number[] = {J(caja)};
export interface ArMark {{ id: number; mm: number; code: string; copy: number; piece: number; base: boolean; p: number[]; x: number[]; y: number[] }}
export interface ArSetPiece {{ m: string; code: string; c: string; i: number; p: number[]; placed: boolean }}
export interface ArSetStep {{ pieces: ArSetPiece[]; arrows: number[][][]; lua: {{ p: number[]; r: number }}[] }}
export const AR_LUA_MARKS: readonly ArMark[] = {J(m_lua)};
export const AR_SET_MODELS: Record<string, {{ center: number[]; size: number[]; luaAt: number[]; steps: ArSetStep[]; marks: ArMark[] }}> = {{
''' + ''.join(f'  "{s}": {J(m)},\n' for s, m in modelos.items()) + '};\n')
    with open(OUT_MARCAS, 'w', encoding='utf-8') as f:
        json.dump({'familia': 'AprilTag 36h11', 'aviso': 'El número de cada marca no cambia nunca: está en hojas ya impresas.', 'margen_blanco_mm': ar_marcas.BLANCO,
                   'lua': m_lua, 'sets': {s: {'nombre': nombres[s], 'piezas': len({p['code'] for p in m['steps'][-1]['pieces']}), 'marcas': m['marks']} for s, m in modelos.items()}},
                  f, ensure_ascii=False, indent=1); f.write('\n')
    tam = sum(os.path.getsize(x) for x in glob.glob(OUT_MESH + '/*.vmesh'))
    print(f"{len(glob.glob(OUT_MESH + '/*.vmesh'))} mallas, {tam / 1e6:.1f} MB. Lúa: {[(q['code'], q['mm']) for q in m_lua]} caja {caja}")
    for s, m in modelos.items():
        print(s, nombres[s], '|', [len([p for p in st['pieces'] if not p['placed']]) for st in m['steps']], '|',
              ', '.join(f"{q['id']}:{q['code']}{'*' if q['base'] else ''}/{q['mm']}" for q in m['marks']))
