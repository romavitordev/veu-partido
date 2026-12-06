"""
MIA — public/models/mia.glb (Ordo Realitas; protagonista de Enigma do Medo, com o cão LUPI). Técnica da Carina/Nubi
(sculpt_lib). Referência: a wiki "Mia" (aparência de Desconjuração e Calamidade + o que mudou em Enigma do Medo):
  - mulher de 1,65 m, olhos castanho-escuros, CABELO RUIVO preso num RABO DE CAVALO ALTO;
  - REGATA BRANCA por baixo de uma BLUSA ACINZENTADA com DETALHES EM AMARELO, CALÇA JEANS PRETA e TÊNIS AMARELOS;
  - depois do Outro Final de Enigma do Medo, as DUAS MECHAS BRANCAS do lado direito do cabelo (uma para o lado, por
    baixo de outra mais longa que aponta para baixo).
PROPOSTA (não está na wiki): a blusa como jaqueta de zíper aberta (os detalhes amarelos no zíper, na barra e nos
punhos), as sardas leves e a franja de lado. A Espada Sombria, a Lanterna de Luz Paranormal e o Rádio do Déjà Vu são
montados em código (models/miaProps.js); o Lupi também (models/lupi.js).
  node tools/blender/build.mjs mia   → public/models/mia.glb (+ tools/blender/fonte/mia.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief, clothe
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mia.glb'
random.seed(2020)  # Enigma do Medo anunciado

b = Builder(width=0.86, bulk=0.88, height=0.92)  # 1,65 m
sk = b.sk
H = sk.h
hz = sk['hips'].z
top = 1.55 * H

M = {
    'skin': material('skin_mia', '#f0cdb4', 0.75),
    'face': material('face_mia', '#ffffff', 0.75),  # olhos castanho-escuros e as sardas (textura)
    'torso': material('tank_mia', '#eeeae2', 0.9),  # a regata branca
    'arm': material('skin_mia', '#f0cdb4', 0.75),
    'hand': material('skin_mia', '#f0cdb4', 0.75),
    'legs': material('jeans_mia', '#1e1e24', 0.9),  # o jeans preto
    'feet': material('sneaker_mia', '#f2c232', 0.6),  # os tênis amarelos
}
grey = material('hoodie_mia', '#7a7c80', 0.9)
grey_dk = material('hoodie_mia_dk', '#5e6064', 0.9)
yellow = material('trim_mia', '#f2c232', 0.7)
sole = material('sole_mia', '#f4f2ec', 0.8)
hairm = material('hair_mia', '#b4441e', 0.6)
white = material('hair_streak_mia', '#f4f2ee', 0.55)
beltm = material('belt_mia', '#141416', 0.6)
silver = material('silver_mia', '#b8b8c0', 0.3, metal=0.9)

PREVIEW = {'face_mia': '#f0cdb4'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

hc = b.body(M, [(-0.11, 0.152), (0.0, 0.152), (0.17, 0.132), (0.36, 0.178), (0.47, 0.19), (0.57, 0.105), (0.63, 0.062)],
            arm_r=(0.054, 0.045, 0.038), leg_r=(0.08, 0.062, 0.048), head_r=(0.13, 0.14, 0.154), neck_r=0.05)


def part(name):
    return next(o for o in b.parts if o.name == name)


def chest(p):
    x, y, z = p.x, p.y, p.z - hz
    if y > -0.02:
        return 0.0
    return 0.015 * H * math.exp(-((abs(x) - 0.07 * H) / (0.055 * H)) ** 2) * math.exp(-((z - 0.43 * H) / (0.05 * H)) ** 2)


relief(part('torso'), chest)

# ================================================================ a BLUSA CINZA (jaqueta de zíper aberta, até o quadril)
JK = [(0.02, 0.17, 0.128, 0.36), (0.12, 0.162, 0.122, 0.36), (0.24, 0.166, 0.122, 0.38), (0.36, 0.192, 0.138, 0.44),
      (0.46, 0.202, 0.144, 0.48), (0.54, 0.176, 0.128, 0.56), (0.6, 0.118, 0.096, 0.74)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 30) for dz, rx, ry, gap in JK]
jk = b.add('hoodie', shell_grid(rows, 0.007), grey, region='torso', subdiv=1)
relief(jk, lambda p: 0.002 * H * (ridge((p.z - hz) / H * 55 + n3(p, 9) * 2, 2) - 0.4) * (1 if p.z < hz + 0.3 * H else 0.4))
# a barra amarela (o elástico da blusa)
hem = [(math.sin(a) * 0.175 * H, -math.cos(a) * 0.131 * H, hz + 0.025 * H) for a in [0.36 + (TAU - 0.72) * i / 30 for i in range(31)]]
b.add('hoodieHem', rod(hem, 0.014 * H, 6, flat=(outward((0, 0)), 0.35)), yellow, region='torso', subdiv=0)
for s in (1, -1):  # as bordas da abertura, com o zíper amarelo
    pts = []
    for dz, rx, ry, gap in JK:
        a = gap if s > 0 else TAU - gap
        pts.append(Vector((math.sin(a) * (rx + 0.003) * H, -math.cos(a) * (ry + 0.003) * H, hz + dz * H)))
    b.add(f'hoodieEdge{s}', rod(pts, 0.007 * H, 6, flat=(outward((0, 0)), 0.4)), yellow, region='torso', subdiv=0)
# o CAPUZ caído nas costas
Hd = Sculpt()
for k in range(5):
    a = (k - 2) * 0.42
    Hd.ell(Vector((math.sin(a) * 0.09 * H, 0.1 * H + math.cos(a) * 0.03 * H, 1.53 * H - abs(k - 2) * 0.012 * H)), (0.05 * H, 0.035 * H, 0.045 * H))
Hd.ell(Vector((0, 0.135 * H, 1.47 * H)), (0.08 * H, 0.03 * H, 0.06 * H))
b.add('hood', Hd.mesh(res=0.006, smooth=3, disp=lambda p: 0.0018 * H * (ridge(p.x / H * 60 + n3(p, 12), 2) - 0.4), target=900), grey_dk, region='torso', subdiv=0)
gola = [ring_pts(1.53 * H + k * 0.03 * H, (0.1 + k * 0.012) * H, (0.088 + k * 0.012) * H, 0.85, TAU - 0.85, 18) for k in range(2)]
b.add('hoodieCollar', shell_grid(gola, 0.007), grey, region='neck', subdiv=1)

# as MANGAS compridas até o pulso, com o punho amarelo
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.85)
    S = Sculpt()
    S.chain([s_ + Vector((0, 0, 0.005 * H)), s_.lerp(e, 0.5), e, e.lerp(end, 0.5), end], [0.054 * H, 0.05 * H, 0.048 * H, 0.045 * H, 0.042 * H], step=0.4)
    ax = (h - s_).normalized()
    fold = lambda p, a=s_, ax=ax: 0.003 * H * (ridge((p - a).dot(ax) / H * 70 + n3(p, 14) * 2, 2) - 0.4)
    b.add('sleeve' + side, S.mesh(res=0.007, smooth=3, disp=fold, target=1100), grey, region='arm' + side, subdiv=0)
    d = (h - e).normalized()
    b.add('sleeveCuff' + side, tube(limb_rings(end + d * 0.014 * H, end - d * 0.012 * H, 0.047 * H, 0.047 * H, n=1), 14), yellow, region='e' + side, subdiv=0)

# ================================================================ a CALÇA JEANS PRETA, justa
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.07 * H)), l.lerp(k, 0.5), k + Vector((0, -0.003 * H, 0)), k.lerp(f, 0.5), k.lerp(f, 0.86)],
            [0.07 * H, 0.06 * H, 0.05 * H, 0.046 * H, 0.045 * H], step=0.45)
    c2 = (l.x, l.y)
    fold = lambda p, c=c2, kz=k.z: 0.0024 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 4 + p.z / H * 30 + n3(p, 16), 2) - 0.35) * (1.6 if abs(p.z - kz) < 0.06 * H else 1)
    b.add('jeans' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1300), M['legs'], region='leg' + side, subdiv=0)
Hp = Sculpt()
Hp.ell(Vector((0, 0.0, hz - 0.02 * H)), (0.16 * H, 0.12 * H, 0.1 * H))
Hp.ell(Vector((0, 0.012 * H, hz - 0.055 * H)), (0.146 * H, 0.1 * H, 0.075 * H))
b.add('jeansHip', Hp.mesh(res=0.011, smooth=3, disp=lambda p: 0.0015 * H * n3(p, 14), target=800), M['legs'], region='body', weight_fn=lambda p: auto_weights(sk, p, None), subdiv=0)
belt_ring = [(math.sin(a) * 0.165 * H, -math.cos(a) * 0.124 * H, hz + 0.045 * H) for a in [i / 28 * TAU for i in range(29)]]
b.add('belt', rod(belt_ring, 0.016 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), beltm, region='torso', subdiv=0)
b.add('buckle', box((0, -0.13 * H, hz + 0.045 * H), (0.04, 0.01, 0.028), bevel=0.003), silver, region='torso', subdiv=0)

# ================================================================ os TÊNIS AMARELOS, com a sola branca
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    T = Sculpt()
    T.ell(f + Vector((0, -0.045 * H, 0.03 * H)), (0.05 * H, 0.105 * H, 0.04 * H))
    T.ell(f + Vector((0, -0.12 * H, 0.022 * H)), (0.045 * H, 0.045 * H, 0.03 * H))
    T.ell(f + Vector((0, 0.03 * H, 0.045 * H)), (0.046 * H, 0.045 * H, 0.05 * H))
    T.chain([f + Vector((0, 0.01 * H, 0.06 * H)), f + Vector((0, 0.005 * H, 0.1 * H))], [0.045 * H, 0.046 * H], step=0.4)
    b.add('sneaker' + side, T.mesh(res=0.006, smooth=3, target=900), M['feet'], region='k' + side, subdiv=0)
    b.add('sneakerSole' + side, sole_part((f.x, f.y - 0.04 * H, f.z - 0.012 * H), (0.1 * H, 0.24 * H, 0.03 * H), bevel=0.006), sole, region='k' + side, subdiv=0)
    lace = [f + Vector((0, -0.04 * H - i * 0.022 * H, 0.072 * H - i * 0.01 * H)) for i in range(4)]
    b.add('laces' + side, merge(*[rod([p + Vector((-0.022 * H, 0, 0)), p + Vector((0.022 * H, 0, 0))], 0.004 * H, 4) for p in lace]), sole, region='k' + side, subdiv=0)

# ================================================================ CABELO RUIVO: preso num RABO DE CAVALO ALTO
def hair_keep(p):
    q = p - hc
    z, y = q.z / H, q.y / H
    # a linha do cabelo: testa → têmporas → nuca (preso para cima: a nuca aparece pouco)
    line = 0.085 - 0.16 * smoothstep(-0.13, -0.05, y) - 0.03 * smoothstep(-0.05, 0.08, y)
    return z > line - 0.012 * abs(q.x / H) * 3


cap = b.add('hair', clothe(part('head'), hair_keep, 0.006 * H, cuts=2), hairm, region='body', weight_fn=lambda p: {'hd': 1.0}, subdiv=0)
# os fios puxados para trás até o prendedor (sulcos finos)
relief(cap, lambda p: 0.0035 * H * (ridge(math.atan2(p.x - hc.x, p.z - hc.z) * 26 + n3(p, 40) * 0.5, 3) - 0.35))
HC = Vector((hc.x, hc.y, hc.z))
V = lambda x, y, z: HC + Vector((x * H, y * H, z * H))
# o RABO DE CAVALO ALTO: o prendedor no alto de trás da cabeça, os fios subindo e caindo até as omoplatas
tie = V(0.0, 0.085, 0.14)
R = Sculpt()
R.ell(tie, (0.04 * H, 0.04 * H, 0.036 * H))
for k in range(9):
    a = (k / 9) * TAU
    dx, dy = math.sin(a) * 0.022 * H, math.cos(a) * 0.016 * H
    sway = 0.012 * H * math.sin(k * 1.9)
    pts = [tie + Vector((dx, dy, 0.0)), tie + Vector((dx * 1.3, 0.05 * H + dy, 0.04 * H)), tie + Vector((dx * 1.6 + sway, 0.1 * H + dy, -0.01 * H)),
           tie + Vector((dx * 1.5 + sway, 0.12 * H + dy, -0.14 * H)), tie + Vector((dx * 1.1 + sway, 0.115 * H + dy, -0.28 * H)), tie + Vector((dx * 0.6 + sway, 0.1 * H + dy, -0.38 * H - 0.02 * H * (k % 3)))]
    R.chain(pts, [0.024 * H, 0.026 * H, 0.025 * H, 0.022 * H, 0.016 * H, 0.006 * H], step=0.5)
b.add('ponytail', R.mesh(res=0.005, smooth=2, disp=lambda p: 0.002 * H * (ridge(math.atan2(p.x - tie.x, p.y - tie.y) * 14 + n3(p, 30) * 0.6, 2) - 0.4), target=2600), hairm, region='head', subdiv=0)
tie_ring = []  # o elástico preto em volta da base do rabo, inclinado como o rabo sai da cabeça
for i in range(17):
    a = i / 16 * TAU
    tie_ring.append(tie + Vector((math.sin(a) * 0.04 * H, math.cos(a) * 0.036 * H * 0.5, math.cos(a) * 0.036 * H * 0.87)))
b.add('hairTie', rod(tie_ring, 0.008 * H, 6, caps=False), beltm, region='head', subdiv=0)
# as DUAS MECHAS BRANCAS do lado direito dela (x < 0; cânone depois do Outro Final): uma de lado, por baixo de outra
# mais longa que cai para baixo, junto da têmpora
from mathutils.bvhtree import BVHTree
_hd = part('head')
_bvh = BVHTree.FromObject(_hd, bpy.context.evaluated_depsgraph_get())
_mw = _hd.matrix_world
_mwi = _mw.inverted()


def on_head(a, el, off):
    """ponto na superfície da cabeça: a = ângulo a partir da frente (+ = esquerda dela, +x), el = elevação"""
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
    o = _mwi @ (HC + d * 0.6 * H)
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ -d).normalized())
    if hit[0] is None:
        return HC + d * 0.15 * H
    return _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


off = 0.011 * H  # por cima da calota do cabelo
st = []
# a mecha de cima, mais longa, que desce pela têmpora até a altura da orelha
st.append(rod([on_head(-0.35, 0.95, off), on_head(-0.75, 0.6, off), on_head(-1.05, 0.25, off), on_head(-1.2, -0.05, off * 0.8), on_head(-1.25, -0.3, off * 0.6)], [0.016 * H, 0.015 * H, 0.012 * H, 0.008 * H, 0.003 * H], 6))
# a de baixo, que vai para o lado e some por trás da outra
st.append(rod([on_head(-0.55, 0.8, off * 0.7), on_head(-0.95, 0.55, off * 0.7), on_head(-1.35, 0.35, off * 0.7), on_head(-1.6, 0.2, off * 0.6)], [0.013 * H, 0.012 * H, 0.008 * H, 0.003 * H], 6))
b.add('whiteStreaks', merge(*st), white, region='head', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'mia.blend'), check_existing=False)
