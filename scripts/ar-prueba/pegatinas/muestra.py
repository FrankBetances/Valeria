"""Un JSON `stickers` de muestra con pictogramas reales, para ver la hoja sin la tabla definitiva.

Uso: python3 muestra.py salida.json
"""
import json, os, re, sys

TS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'src/ValeriaPixelArt.ts'), encoding='utf-8').read()


def bloque(nombre, abre, cierra):
    i = TS.index(f'export const {nombre}')
    i = TS.index(abre, TS.index('=', i))
    return TS[i:TS.index('\n' + cierra, i)]


PALETA = {m[0] or m[1]: m[2] for m in re.findall(r"(?:'(.)'|\b(\w))\s*:\s*'(#[0-9a-fA-F]{6})'", bloque('PIXEL_PALETTE', '{', '}'))}
CLAVES = re.findall(r"'([^']+)',", bloque('PICTO_KEYS', '[', ']'))
cuerpo = TS[TS.index('export const PICTOS'):TS.index('export const AWARD_GLYPH_KEYS')]
filas = re.findall(r"'([^'\n]{24})'", cuerpo)
assert len(filas) == 24 * len(CLAVES), (len(filas), len(CLAVES))
PICTOS = {k: filas[24 * i:24 * i + 24] for i, k in enumerate(CLAVES)}

ANIMS = 'salta gira vuela cohete crece nada corre tiembla baila cae rebota late sopla abre abraza fiesta'.split()
PARTS = 'cubitos chispas burbujas confeti corazones gotas estrellas humo hojas notas arcoiris nieve'.split()
SFX = {
    'boing': [['sine', 180, 620, 0, 180, .9, 0, .4], ['sine', 620, 320, 150, 220, .6, 14, .7]],
    'burbuja': [['sine', 300, 900, 0, 120, .8, 0, 1], ['sine', 400, 1200, 130, 110, .7, 0, 1], ['sine', 350, 1000, 300, 130, .6, 0, 1]],
    'campana': [['bell', 880, 880, 0, 900, .8, 0, .8], ['bell', 1320, 1320, 150, 900, .5, 0, .8]],
    'cohete': [['noise', 300, 3000, 0, 900, .7, 0, 0], ['saw', 110, 700, 250, 800, .35, 9, .2]],
    'fiesta': [['square', 523, 523, 0, 120, .4, 0, .5], ['square', 659, 659, 120, 120, .4, 0, .5], ['square', 784, 784, 240, 120, .4, 0, .5], ['bell', 1047, 1047, 360, 700, .7, 0, .8]],
    'cuerda': [['pluck', 392, 392, 0, 300, .8, 0, .5], ['pluck', 494, 494, 160, 300, .8, 0, .5], ['pluck', 587, 587, 320, 500, .8, 0, .5]],
    'silbo': [['tri', 600, 1500, 0, 350, .7, 6, .1], ['tri', 1500, 500, 380, 420, .7, 6, .4]],
}
elegidos = [k for k in ('correr nadar comer dormir soplar banar cubo bombilla-encendida caja-cerrada cesta-llena coche-subiendo '
                        'osito-grande cepillo puente vaso-caliente numero-ocho').split() if k in PICTOS]
elegidos += [k for k in CLAVES if k not in elegidos]
parts = ('cubitos gotas burbujas chispas estrellas humo confeti notas arcoiris hojas corazones nieve gotas corazones cubitos confeti'.split())
items = [{'id': i, 'mm': 28, 'picto': elegidos[i], 'word': elegidos[i], 'voice': '', 'face': 'diversion',
          'shows': [{'anim': a, 'parts': parts[i], 'sfx': list(SFX)[i % len(SFX)]}]} for i, a in enumerate(ANIMS)]
assert set(parts) == set(PARTS)
json.dump({'free': True, 'items': items, 'pictos': {it['picto']: PICTOS[it['picto']] for it in items}, 'palette': PALETA, 'sfx': SFX, 'labels': {}},
          open(sys.argv[1], 'w'), ensure_ascii=False)
print(len(items), 'pegatinas de muestra,', len(PICTOS), 'pictogramas leídos')
