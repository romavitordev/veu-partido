"""
LUZIDIO (habitante sem nome de Santo Berço) — public/npcs/luzidio.glb, o mob do Labirinto quando o prazo acaba (Ato 3).
Artes vistas na wiki (2026-12-24): a Arte de Luzidios e a do Ajudante no Livro de Regras e as miniaturas do Cozinheiro, do
Guarda e do Antigo Hoteleiro em O Segredo na Floresta. Delas:
  - pele CINZA clara, olhos todo PRETOS com um brilho, orelhas compridas e pontudas, uma FAIXA PRETA atravessando os olhos;
  - cabelo AZUL-ACINZENTADO raspado do lado, em mechas jogadas para trás, com a barba curta da mesma cor;
  - duas roupas: o COLETE de couro aberto sobre a camisa clara de mangas dobradas, e o AVENTAL de couro de alças com o
    lenço azul no pescoço e os braços nus; cinto de fivela e botas de couro com tiras até o joelho;
  - a machadinha de ferro na mão direita (a do Ajudante).
O jogo sorteia uma roupa (J_roupaColete ou J_roupaAvental, com as mangas) em src/combat/luzidioFoe.js.
Juntas do Zumbi de Sangue (src/combat/npcs.js BloodZombie.pose): body, chest, neck, jaw, sh/el/hand, hip/knee.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish, add, rod
from npc_fera_lib import tube
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, n3, white_vcols, g2b, b2g

npc_sculpt_lib.BUDGET = 0.5  # vem em bando
random.seed(14)
reset()
M = {
    'skin': vcol_material('pele_luzidio', 0.7),
    'cloth': vcol_material('pano_luzidio', 0.92),
    'leather': vcol_material('couro_luzidio', 0.75),
    'hair': vcol_material('cabelo_luzidio', 0.8),
    'eye': material('olho_luzidio', '#050506', 0.15),
    'glint': material('brilho_luzidio', '#e8ecec', 0.3),
    'iron': material('ferro_luzidio', '#a9adb0', 0.35, metallic=0.6) if 'metallic' in material.__code__.co_varnames else material('ferro_luzidio', '#a9adb0', 0.35),
    'wood': material('madeira_luzidio', '#5b4230', 0.9),
    'paint': material('faixa_luzidio_cloth', '#131316', 0.8),  # a faixa preta: tira de malha colada na pele (borda nítida)
    'linen': material('gola_luzidio_cloth', '#d8d1bc', 0.92),
    'cord': material('cordao_luzidio_cloth', '#6b5238', 0.9),
    'buckle': material('fivela_luzidio', '#b59a5a', 0.4),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'skin': '#a9adab', 'skinD': '#7d8383', 'band': '#121214', 'shirt': '#cfc8b4', 'shirtD': '#9d947e', 'vest': '#5a3d2c', 'vestD': '#38251b',
    'apron': '#6e5440', 'apronD': '#46342a', 'pants': '#4a3b30', 'pantsD': '#2f2620', 'boot': '#6b4a35', 'bootD': '#3c2a1f',
    'scarf': '#3f6470', 'scarfD': '#26414b', 'hair': '#5d7884', 'hairD': '#2e414b',
}.items()}
THIGH, SHIN = 0.45, 0.45  # (= LUZIDIO.leg em combat/luzidioFoe.js)
HIP = THIGH + SHIN + 0.06
UP_L, FORE_L = 0.28, 0.26
CH = 0.5


def two(a, b, f=6):
    return lambda p, S: C[a].lerp(C[b], max(0, min(1, 0.45 + n3(p, f) * 0.9)))


def folds(p):
    return 0.006 * math.sin(p.y * 40 + n3(p, 5) * 5) * (0.4 + abs(n3(p, 3)))


def sc(name, jnt, build, target, mat, color, res=0.01, disp=None, smooth=2):
    S = Sculpt(name + '_luzidio')
    build(S)
    return S.build(jnt, M[mat], target, res=res, smooth=smooth, disp=disp, color=color)


def on_skin(jnt, name, obj, rows, mat, off=0.0022):
    """uma tira colada na superfície de `obj`: rows = lista de linhas de raios (origem, direção) nas coordenadas do jogo"""
    tree = BVHTree.FromPolygons([v.co[:] for v in obj.data.vertices], [p.vertices[:] for p in obj.data.polygons])
    V, F = [], []
    for row in rows:
        for o, d in row:
            hit, nor, _, _ = tree.ray_cast(g2b(o), g2b(d).normalized())
            V.append(hit + nor * off if hit else g2b(o))
    n = len(rows[0])
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a = r * n + i
            F.append((a, a + 1, a + n + 1, a + n))
    return add(jnt, name, (V, F, [(0, 0)] * len(V)), mat)


def snap(objs, a, y, off):
    """o ponto da superfície no azimute `a` (0 = frente) e altura `y`, `off` para fora"""
    d = Vector((math.sin(a), 0, math.cos(a)))
    best = None
    for obj in objs:
        tree = BVHTree.FromPolygons([v.co[:] for v in obj.data.vertices], [p.vertices[:] for p in obj.data.polygons])
        hit = tree.ray_cast(g2b(Vector((0, y, 0)) + d * 0.6), g2b(-d))[0]
        if hit:
            q = b2g(hit)
            if best is None or q.dot(d) > best.dot(d):
                best = q
    return tuple((best or Vector((0, y, 0)) + d * 0.08) + d * off)


body = joint('J_body', (0, 0, 0))
chest = joint('J_chest', (0, HIP, 0), body)
colete = joint('J_roupaColete', (0, 0, 0), chest)
avental = joint('J_roupaAvental', (0, 0, 0), chest)


# ---------------------------------------------------------------- o quadril e as calças (as duas roupas)
def pelvis(S):
    S.ell((0, 0.0, 0), (0.17, 0.12, 0.125))
    S.ell((0, 0.08, 0), (0.155, 0.08, 0.11))


PELVIS = sc('quadril', chest, pelvis, 700, 'cloth', two('pants', 'pantsD'), disp=folds)
add(chest, 'cinto', rod([(math.sin(a) * 0.178, 0.075, math.cos(a) * 0.142) for a in [i / 16 * math.tau for i in range(17)]], 0.024, seg=6, caps=False), M['wood'])
add(chest, 'fivela', rod([(-0.03, 0.075, 0.158), (0.03, 0.075, 0.158)], [0.032, 0.032], seg=4), M['buckle'])


def trunk(k=1.0):
    def f(S):
        S.chain([(0, 0.08, 0), (0, 0.24, 0.008), (0, 0.38, 0.0)], [0.135 * k, 0.15 * k, 0.16 * k])
        for s in (1, -1):
            S.ell((s * 0.085, 0.36, 0.035), (0.105 * k, 0.09 * k, 0.085 * k))
            S.ell((s * 0.155, CH - 0.07, -0.005), (0.085 * k, 0.075 * k, 0.085 * k))
        S.ell((0, 0.4, -0.05), (0.15 * k, 0.11 * k, 0.08 * k))
    return f


# ROUPA 1: camisa clara + colete de couro aberto na frente
SHIRT = sc('camisa', colete, trunk(1.0), 1700, 'cloth', two('shirt', 'shirtD', 5), disp=folds)

for s in (1, -1):  # a gola aberta em V e o cordão cruzado no peito
    tube(colete, f'gola{s}', [snap([SHIRT], s * a, y, o) for a, y, o in [(2.6, CH - 0.02, 0.0), (1.6, CH - 0.022, 0.0), (0.85, CH - 0.035, 0.002), (0.42, CH - 0.085, 0.003), (0.03, CH - 0.165, 0.003)]], [0.017, 0.019, 0.018, 0.013, 0.007], M['linen'], n=14, seg=6)
    for i in range(3):
        y = CH - 0.09 - i * 0.027
        a = 0.3 - i * 0.075
        tube(colete, f'laco{i}{s}', [snap([SHIRT], -s * a, y + 0.013, 0.008), snap([SHIRT], 0, y, 0.008), snap([SHIRT], s * a, y - 0.013, 0.008)], [0.0048] * 3, M['cord'], n=5, seg=4)


def vest(S):
    trunk(1.13)(S)
    S.ell((0, 0.24, 0.17), (0.062, 0.34, 0.12), neg=True)  # aberto na frente
    S.ell((0, 0.5, 0.1), (0.1, 0.11, 0.12), neg=True)


VEST = sc('colete', colete, vest, 1500, 'leather', two('vest', 'vestD', 8))
for i in range(3):  # os cordões do colete, de borda a borda
    y = 0.19 + i * 0.07
    tube(colete, f'cordao{i}', [snap([SHIRT, VEST], k * 0.55, y + 0.012 * abs(k), 0.006) for k in (-1, -0.5, 0, 0.5, 1)], [0.0065] * 5, M['cord'], n=8, seg=5)

# ROUPA 2: o peito cinza nu nos ombros, o avental de alças e o lenço azul
TORSO = sc('torso', avental, trunk(0.98), 1500, 'skin', two('skin', 'skinD', 4))


def sheet(name, half, y0, y1, off, mat, rows=13, cols=11, thick=0.007):
    """uma lâmina de couro vestida no tronco: half(k) = meia largura (rad no tronco, m abaixo do quadril); frente, verso e borda"""
    V, F = [], []
    for layer in (0, 1):
        for r in range(rows):
            k = r / (rows - 1)
            y = y0 + (y1 - y0) * k
            for c in range(cols):
                x = (c / (cols - 1) * 2 - 1) * half(k)
                hit = BODY.ray_cast(g2b((x, max(y, 0.0), 0.6)), g2b((0, 0, -1)))[0]
                z = b2g(hit).z if hit else 0.05
                z = max(z, 0.135 - 1.6 * x * x) if y < 0.16 else z
                fold = 0.007 * math.sin(x * 42 + 1.3 * r) * max(0, 0.1 - y) * 3
                V.append(g2b((x, y, z + off + fold + max(0, -y) * 0.09 - layer * thick)))
    n = rows * cols
    for r in range(rows - 1):
        for c in range(cols - 1):
            q = r * cols + c
            F += [(q, q + 1, q + cols + 1, q + cols), (n + q, n + q + cols, n + q + cols + 1, n + q + 1)]
    edge = [c for c in range(cols)] + [r * cols + cols - 1 for r in range(1, rows)] + [(rows - 1) * cols + c for c in range(cols - 2, -1, -1)] + [r * cols for r in range(rows - 2, 0, -1)]
    for i, q in enumerate(edge):
        w = edge[(i + 1) % len(edge)]
        F.append((q, w, n + w, n + q))
    o = add(avental, name, (V, F, [(0, 0)] * len(V)), mat)
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in o.data.vertices:
        g = b2g(v.co)
        t = max(abs(g.x) / max(0.01, half(max(0, min(1, (g.y - y0) / (y1 - y0))))), 0)
        c = C['apron'].lerp(C['apronD'], max(0, min(1, 0.25 + n3(g, 9) * 0.8 + (0.6 if t > 0.86 else 0) + max(0, -g.y) * 0.9)))  # borda e barra gastas
        ca.data[v.index].color = (c.x, c.y, c.z, 1)
    return o


BODY = BVHTree.FromPolygons([v.co[:] for o in (TORSO, PELVIS) for v in o.data.vertices],
                            [[i + (0 if o is TORSO else len(TORSO.data.vertices)) for i in p.vertices] for o in (TORSO, PELVIS) for p in o.data.polygons])
sheet('avental', lambda k: 0.088 + (0.012 if k < 0.3 else 0.012 + 0.062 * min(1, (k - 0.3) / 0.22)), 0.41, -0.3, 0.013, M['leather'])
sheet('bolso', lambda k: 0.078, 0.0, -0.125, 0.022, M['leather'], rows=4, cols=7)
for s in (1, -1):  # as alças: do canto do peitilho por cima do ombro até a cintura atrás
    P = [snap([TORSO], s * 0.6, 0.395, 0.008), snap([TORSO], s * 0.95, CH - 0.055, 0.006), (s * 0.112, CH + 0.012, 0.0), snap([TORSO], s * 2.45, CH - 0.07, 0.006), snap([TORSO], s * 2.85, 0.3, 0.007), snap([TORSO], s * -2.95, 0.1, 0.008)]
    tube(avental, f'alca{s}', P, [0.0165] * 6, M['wood'], n=20, seg=6, flat=0.5)
    add(avental, f'rebite{s}', rod([snap([TORSO], s * 0.6, 0.39, 0.012), snap([TORSO], s * 0.6, 0.39, 0.024)], [0.014, 0.011], seg=8), M['buckle'])


def scarf(S):
    for i in range(12):
        a = i / 12 * math.tau
        S.ell((math.sin(a) * 0.092, CH - 0.012 - 0.022 * math.cos(a), math.cos(a) * 0.09 + 0.005), (0.047, 0.04, 0.047))
    S.ell((0.0, CH - 0.095, 0.115), (0.075, 0.07, 0.04))


sc('lenco', avental, scarf, 800, 'cloth', two('scarf', 'scarfD', 9), disp=folds)

# ---------------------------------------------------------------- a cabeça
neck = joint('J_neck', (0, CH, 0.0), chest)
HC = Vector((0, 0.2, 0.015))
EY = HC.y - 0.004


def head(S):
    S.chain([(0, -0.05, -0.01), (0, 0.07, 0)], [0.062, 0.058])
    S.ell(HC + Vector((0, 0.035, -0.012)), (0.108, 0.118, 0.122))
    S.ell(HC + Vector((0, -0.055, 0.03)), (0.082, 0.085, 0.085))
    for s in (1, -1):
        S.ell(HC + Vector((s * 0.05, -0.03, 0.068)), (0.036, 0.026, 0.034))
        S.ell((s * 0.041, EY, 0.137), (0.028, 0.02, 0.022), neg=True)
        S.chain([(s * 0.014, EY + 0.032, 0.123), (s * 0.066, EY + 0.034, 0.1)], [0.016, 0.013])
    S.chain([(0, EY + 0.012, 0.118), (0, EY - 0.022, 0.131), (0, EY - 0.044, 0.139)], [0.0105, 0.0115, 0.0135])
    for s in (1, -1):
        S.ell((s * 0.0135, EY - 0.05, 0.126), (0.0105, 0.009, 0.012))
    S.ell((0, EY - 0.083, 0.106), (0.036, 0.016, 0.02))  # os lábios
    S.ell((0, EY - 0.082, 0.131), (0.036, 0.0042, 0.014), neg=True)


def headcol(p, S):
    c = C['skin'].lerp(C['skinD'], max(0, min(1, 0.3 + n3(p, 8))))
    if p.z > 0.06 and abs(p.x) < 0.034 and abs(p.y - (EY - 0.082)) < 0.0055:
        return C['skinD'] * 0.35  # a linha da boca
    return c


HEAD = sc('cabeca', neck, head, 3400, 'skin', headcol, res=0.0055)
rows = []
for k in range(5):  # a faixa atravessando os olhos, de orelha a orelha, com a borda torta de quem pinta com o dedo
    v = k / 4 * 2 - 1
    row = []
    for i in range(49):
        a = (i / 48 * 2 - 1) ** 3 * 0.9 + (i / 48 * 2 - 1) * 0.72  # mais colunas no nariz
        y = EY + 0.002 + v * (0.0235 - 0.006 * abs(a) / 1.62 + 0.003 * math.sin(i * 1.7 + v))
        row.append(((math.sin(a) * 0.3, y, math.cos(a) * 0.3 + 0.01), (-math.sin(a), 0, -math.cos(a))))
    rows.append(row)
on_skin(neck, 'faixa', HEAD, rows, M['paint'], off=0.0035)
on_skin(neck, 'risco', HEAD, [[((x * (1 - 0.55 * j / 6), EY + 0.018 + j * 0.013, 0.3), (0, 0, -1)) for x in (-0.0085, 0, 0.0085)] for j in range(7)], M['paint'])
for s in (1, -1):
    add(neck, f'olho{s}', rod([(s * 0.041, EY, 0.104), (s * 0.041, EY, 0.121)], [0.021, 0.013], seg=10), M['eye'])
    add(neck, f'luz{s}', rod([(s * 0.041 + 0.006, EY + 0.006, 0.119), (s * 0.041 + 0.006, EY + 0.006, 0.1235)], 0.0042, seg=6), M['glint'])

    def ear(S):
        S.chain([(s * 0.1, EY - 0.014, 0.0), (s * 0.135, EY + 0.02, -0.016), (s * 0.19, EY + 0.08, -0.045)], [0.027, 0.021, 0.0055])
        S.ell((s * 0.137, EY + 0.02, 0.008), (0.022, 0.028, 0.014), neg=True)

    sc(f'orelha{s}', neck, ear, 320, 'skin', lambda p, S: C['skinD'] if p.z > -0.012 and abs(p.x) > 0.115 and abs(p.x) < 0.155 else C['skin'], res=0.005)
for k in range(24):  # o cabelo: mechas do topo jogadas para trás e para o lado
    r, cl = divmod(k, 6)
    x0 = (cl - 2.5) * 0.031
    z0 = 0.1 - r * 0.052
    h = HC.y + 0.035 + 0.115 * math.sqrt(max(0.05, 1 - (x0 / 0.11) ** 2 - (z0 / 0.14) ** 2))
    j = random.uniform(-0.012, 0.012)
    P = [(x0, h - 0.012, z0), (x0 * 1.15 + 0.012 + j, h + 0.045, z0 - 0.03), (x0 * 1.3 + 0.03 + j, h + 0.035, z0 - 0.09), (x0 * 1.35 + 0.04 + j, h - 0.005, z0 - 0.135)]
    S = Sculpt(f'mecha{k}_luzidio')
    S.chain(P, [0.03, 0.032, 0.023, 0.007])
    S.build(neck, M['hair'], 95, res=0.009, smooth=2, color=two('hair', 'hairD', 16))
sc('raspado', neck, lambda S: S.ell(HC + Vector((0, 0.045, -0.026)), (0.112, 0.112, 0.12)), 500, 'hair', lambda p, S: C['hairD'])

jaw = joint('J_jaw', (0, 0.11, 0.045), neck)


def beard(S):
    for i in range(13):  # contorno do maxilar, fino nas costeletas e cheio no queixo
        a = math.pi * i / 12
        k = math.sin(a)
        S.ell((math.cos(a) * 0.079, 0.045 - 0.075 * k, -0.018 + 0.083 * k), (0.012 + 0.008 * k, 0.024, 0.013 + 0.008 * k))
    S.ell((0, -0.05, 0.062), (0.027, 0.026, 0.02))
    S.ell((0, -0.082, 0.062), (0.014, 0.026, 0.013))  # a ponta


sc('barba', jaw, beard, 700, 'hair', two('hair', 'hairD', 18), res=0.006)
for s in (1, -1):
    sc(f'bigode{s}', neck, lambda S: S.chain([(s * 0.006, EY - 0.066, 0.131), (s * 0.028, EY - 0.072, 0.121), (s * 0.05, EY - 0.094, 0.099)], [0.0095, 0.0095, 0.004]), 130, 'hair', two('hair', 'hairD', 20), res=0.005)

# ---------------------------------------------------------------- braços e pernas
for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.2, CH - 0.07, 0), chest)
    mc = joint(f'J_mangaColete{nm}', (0, 0, 0), sh)
    ma = joint(f'J_mangaAvental{nm}', (0, 0, 0), sh)
    arm = [(0, 0.02, 0), (s * 0.012, -UP_L * 0.5, 0), (0, -UP_L, 0)]
    sc(f'manga{nm}', mc, lambda S: S.chain(arm, [0.066, 0.061, 0.063]), 600, 'cloth', two('shirt', 'shirtD', 5), disp=folds)
    sc(f'braco{nm}', ma, lambda S: S.chain(arm, [0.063, 0.057, 0.046]), 500, 'skin', two('skin', 'skinD', 5))
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    sc(f'antebraco{nm}', el, lambda S: S.chain([(0, 0.01, 0), (s * 0.008, -FORE_L * 0.4, 0), (0, -FORE_L, 0.006)], [0.052, 0.053, 0.037]), 500, 'skin', two('skin', 'skinD', 5))
    me = joint(f'J_dobra{nm}', (0, 0, 0), el)
    sc(f'dobra{nm}', me, lambda S: S.chain([(0, 0.02, 0), (0, -0.045, 0)], [0.064, 0.064]), 260, 'cloth', two('shirt', 'shirtD', 8))
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.006), el)

    def fist(S):
        S.ell((0, -0.045, 0.004), (0.036, 0.05, 0.042))
        for i in range(4):
            S.chain([(-s * 0.012, -0.062 - 0.002 * i, 0.034 - i * 0.021), (-s * 0.034, -0.082, 0.034 - i * 0.021)], [0.0165, 0.014])
        S.chain([(0.0, -0.025, 0.04), (-s * 0.03, -0.055, 0.048)], [0.016, 0.013])

    sc(f'mao{nm}', hand, fist, 460, 'skin', two('skin', 'skinD', 7), res=0.0065)
    if s < 0:  # a machadinha: o cabo atravessa o punho, o ferro para a frente
        add(hand, 'cabo', rod([(0.012, -0.066, -0.16), (0.012, -0.066, 0.36)], [0.015, 0.017], seg=7), M['wood'])
        add(hand, 'ferro', rod([(0.012, -0.03, 0.315), (0.012, -0.12, 0.322), (0.012, -0.2, 0.33)], [0.036, 0.05, 0.085], seg=8, flat=0.28), M['iron'])
    hip = joint(f'J_hip{nm}', (s * 0.088, 0, 0), chest)
    sc(f'coxa{nm}', hip, lambda S: S.chain([(0, 0.01, 0), (0, -THIGH * 0.5, 0.004), (0, -THIGH, 0)], [0.1, 0.086, 0.068]), 700, 'cloth', two('pants', 'pantsD'), disp=folds)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0), hip)

    def boot(S):
        S.chain([(0, -0.02, 0.002), (0, -SHIN * 0.38, -0.012), (0, -SHIN * 0.8, -0.004), (0, -SHIN + 0.03, -0.004)], [0.074, 0.071, 0.05, 0.052])
        S.ell((0, -0.035, 0.0), (0.088, 0.03, 0.088))  # a boca dobrada do cano
        S.chain([(0, -SHIN, -0.025), (0, -SHIN - 0.008, 0.07), (0, -SHIN - 0.014, 0.155)], [0.052, 0.05, 0.04])

    sc(f'bota{nm}', knee, boot, 900, 'leather', two('boot', 'bootD', 9))
    for i in range(4):
        y = -0.1 - i * 0.07
        r = 0.083 - i * 0.0055
        add(knee, f'tira{i}{nm}', rod([(math.sin(a) * r, y + 0.008 * math.cos(a), math.cos(a) * r - 0.004) for a in [k / 10 * math.tau for k in range(11)]], 0.011, seg=5, caps=False), M['wood'])

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
