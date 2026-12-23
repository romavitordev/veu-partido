"""
ZUMBI DE LODO (O Segredo na Floresta) — public/npcs/zumbi_lodo.glb, o mob da Caverna Central (Santo Berço, Ato 4).
Artes vistas na wiki (2026-12-23): a miniatura do Zumbi de Lodo e a do Bestial de Lodo em O Segredo na Floresta e a arte do
Esqueleto de Lodo no Livro de Regras. Como na miniatura:
  - o corpo inteiro de LODO PRETO molhado, atarracado e curvado; nada de pele;
  - a CABEÇA enorme e lisa, sem olhos, com um só brilho; metade dela é a BOCA redonda, escancarada, com um colar de dentes
    retos e compridos em cima e embaixo;
  - os braços compridos demais, pendurados até os joelhos, com mãos de garra; as pernas curtas que terminam em tocos.
Do Livro de Regras: o lodo em dobras, escorrendo em fios dos braços e do queixo.
Juntas do Zumbi de Sangue (src/combat/npcs.js BloodZombie.pose): body, chest, neck, jaw, sh/el/hand, hip/knee.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish
from npc_fera_lib import tube, claw, drips
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, n3, ridge, white_vcols

npc_sculpt_lib.BUDGET = 0.62  # vem em bando
random.seed(66)
reset()
M = {
    'lodo': vcol_material('lodo_zumbilodo', 0.16),
    'drip': material('lodo_fio_zumbilodo', '#0b0c0e', 0.12),
    'tooth': material('dente_zumbilodo', '#b9b4a2', 0.45),
    'maw': material('garganta_zumbilodo', '#020203', 0.9),
    'eye': material('brilho_zumbilodo', '#d8dcd8', 0.2),
}
C = {k: Vector(hex_rgb(v)) for k, v in {'k': '#0a0b0d', 'g': '#23262a', 'l': '#565c60'}.items()}
THIGH, SHIN = 0.44, 0.42  # (= ZUMBI_LODO.leg em combat/lodoBeasts.js)
HIP = THIGH + SHIN + 0.04
UP_L, FORE_L = 0.42, 0.44


def folds(p):
    """as dobras do lodo escorrendo: cristas quase na horizontal, tortas"""
    return ridge(p.y * 34 + n3(p, 5) * 5 + math.atan2(p.x, p.z) * 1.5, 3)


def disp(p):
    return 0.011 * (folds(p) - 0.35) + 0.007 * n3(p, 9)


def color(p, S):
    k = folds(p)
    c = C['k'].lerp(C['g'], max(0, min(1, k * 0.9)))
    return c.lerp(C['l'], max(0, min(1, (n3(p, 6) - 0.28) * 2.2)) * k)  # os veios cinza do Bestial


def sc(name, jnt, build, target, res=0.012):
    S = Sculpt(name + '_zumbilodo')
    build(S)
    return S.build(jnt, M['lodo'], target, res=res, smooth=2, disp=disp, color=color)


body = joint('J_body', (0, 0, 0))
chest = joint('J_chest', (0, HIP, 0), body)
CH = 0.56


def trunk(S):
    S.chain([(0, -0.02, 0), (0, 0.18, 0.02), (0, 0.38, 0.0), (0, CH - 0.04, -0.02)], [0.24, 0.23, 0.29, 0.25])
    for s in (1, -1):
        S.ell((s * 0.2, CH - 0.1, -0.02), (0.18, 0.16, 0.17))
        S.ell((s * 0.13, -0.02, 0), (0.15, 0.14, 0.15))
        S.ell((s * 0.12, 0.33, 0.13), (0.14, 0.11, 0.09))
    S.ell((0, CH - 0.06, -0.15), (0.24, 0.2, 0.15))  # a corcova


sc('tronco', chest, trunk, 3600)
neck = joint('J_neck', (0, CH, 0.02), chest)
HC = Vector((0, 0.27, 0.13))


def head(S):
    S.ell((0, 0.02, 0.02), (0.18, 0.16, 0.17))
    S.ell(HC, (0.29, 0.31, 0.32))
    S.ell(HC + Vector((0, 0.07, -0.08)), (0.27, 0.26, 0.26))
    S.ell(HC + Vector((0, -0.12, 0.17)), (0.24, 0.2, 0.2), neg=True)  # o poço da boca


sc('cabeca', neck, head, 3400, 0.011)
MC = HC + Vector((0, -0.085, 0.14))  # o centro da boca
# a garganta (um disco preto fundo) e o colar de dentes retos em volta
from lib import make_obj  # noqa: E402
from npc_lib import add, rod  # noqa: E402
add(neck, 'garganta', rod([MC + Vector((0, -0.03, 0.0)), MC + Vector((0, -0.03, -0.1))], [0.17, 0.13], seg=16), M['maw'])
for i in range(17):  # em cima
    a = math.pi * (0.06 + 0.88 * i / 16)
    e = Vector((math.cos(a) * 0.172, math.sin(a) * 0.14, 0.035 - 0.05 * abs(math.cos(a))))
    d = Vector((-math.cos(a) * 0.35, -1, 0.05)).normalized()
    L = 0.1 + 0.02 * math.sin(i * 2.4)
    tube(neck, f'dente{i}', [tuple(MC + e), tuple(MC + e + d * L * 0.6), tuple(MC + e + d * L)], [0.0135, 0.0125, 0.007], M['tooth'], n=4, seg=5, flat=0.7)
tube(neck, 'brilho', [tuple(HC + Vector((0.1, 0.2, 0.225))), tuple(HC + Vector((0.135, 0.165, 0.235))), tuple(HC + Vector((0.15, 0.12, 0.236)))], [0.008, 0.017, 0.006], M['eye'], n=6, seg=6, flat=0.4)
jaw = joint('J_jaw', (0, 0.07, 0.06), neck)
JO = Vector((0, 0.1, 0.06))


def jawf(S):
    P = []
    for i in range(9):
        a = math.pi * i / 8
        P.append((math.cos(a) * 0.185, 0.03 - 0.075 * math.sin(a), 0.02 + 0.2 * math.sin(a)))
    S.chain(P, [0.06, 0.072, 0.08, 0.085, 0.088, 0.085, 0.08, 0.072, 0.06])
    S.ell((0, -0.05, 0.1), (0.14, 0.05, 0.12))


sc('queixo', jaw, jawf, 1300, 0.01)
for i in range(13):
    a = math.pi * (0.08 + 0.84 * i / 12)
    e = Vector((math.cos(a) * 0.162, -0.012 - 0.03 * math.sin(a), 0.03 + 0.18 * math.sin(a)))
    L = 0.08 + 0.016 * math.sin(i * 1.9)
    tube(jaw, f'dente{i}', [tuple(e), tuple(e + Vector((0, L * 0.6, 0.004))), tuple(e + Vector((-math.cos(a) * 0.012, L, 0)))], [0.0135, 0.0125, 0.007], M['tooth'], n=4, seg=5, flat=0.7)
drips(jaw, [(x, -0.09, 0.2 - abs(x)) for x in (-0.09, -0.02, 0.05, 0.1)], M['drip'], 0.08, 0.26, 0.013)

for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.29, CH - 0.1, 0), chest)
    sc(f'braco{nm}', sh, lambda S: S.chain([(0, 0.03, 0), (s * 0.02, -UP_L * 0.5, -0.01), (0, -UP_L, 0)], [0.135, 0.1, 0.086]), 1300)
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    sc(f'antebraco{nm}', el, lambda S: S.chain([(0, 0.02, 0), (s * 0.015, -FORE_L * 0.45, 0.01), (0, -FORE_L, 0.02)], [0.09, 0.105, 0.07]), 1300)
    drips(sh, [(s * 0.02, -0.2, -0.06), (0, -0.34, -0.05)], M['drip'], 0.1, 0.28, 0.015)
    drips(el, [(0, -0.14, -0.06), (s * 0.03, -0.26, -0.04), (0, -0.36, -0.03)], M['drip'], 0.1, 0.32, 0.014)
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.02), el)
    sc(f'mao{nm}', hand, lambda S: S.ell((0, -0.05, 0.01), (0.085, 0.1, 0.06)), 500)
    for i in range(4):
        x = (i - 1.5) * 0.042
        claw(hand, f'garra{i}', [(x, -0.09, 0.02), (x * 1.5, -0.19, 0.05), (x * 1.7, -0.29, 0.02), (x * 1.5, -0.36, -0.03)], 0.027, M['drip'], n=8, seg=6)
    claw(hand, 'polegar', [(-s * 0.06, -0.03, 0.03), (-s * 0.12, -0.1, 0.07), (-s * 0.11, -0.19, 0.07)], 0.024, M['drip'], n=7, seg=6)
    hip = joint(f'J_hip{nm}', (s * 0.15, 0, 0), chest)
    sc(f'coxa{nm}', hip, lambda S: S.chain([(0, 0.02, 0), (s * 0.02, -THIGH * 0.5, 0.01), (0, -THIGH, 0)], [0.155, 0.135, 0.1]), 1300)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0), hip)
    sc(f'canela{nm}', knee, lambda S: (S.chain([(0, 0.01, 0), (0, -SHIN * 0.55, -0.01), (0, -SHIN + 0.02, 0)], [0.105, 0.1, 0.095]), S.ell((0, -SHIN, 0.07), (0.115, 0.055, 0.17)), S.ell((0, -SHIN - 0.02, 0.0), (0.2, 0.03, 0.2))), 1400)

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
