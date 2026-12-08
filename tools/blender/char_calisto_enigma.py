"""
CALISTO, O OBCECADO — Enigma do Medo (2022, 47 anos) — public/models/calisto_enigma.glb.
Referências: wiki "Calisto Besatt" (Aparência, Enigma do Medo) e as artes do jogo — o concept da Carolina Sá, os seis
retratos de diálogo, o retrato falando, a arte da cinemática da visão e o sprite. Todas batem:
  - o cabelo CURTO, ESPETADO e bagunçado, cobre com a sombra castanho-escura por baixo, as orelhas à mostra;
  - a BARBA curta por toda a mandíbula, com o bigode (nada da trança de SDOL);
  - o rosto cansado, as OLHEIRAS pretas e fundas, as rugas e os olhos AMARELOS (textura face_calisto_enigma);
  - a CAMISA de botão azul-acinzentada aberta na gola, o SOBRETUDO marrom de gola alta até o joelho, surrado;
  - a CALÇA JEANS escura com o CINTO (a wiki diz fivela preta; o concept pinta dourada — fica o latão escuro, PROPOSTA),
    as botinas de cadarço e as folhas PRETAS queimadas saindo dos bolsos do sobretudo (concept).
TÉCNICA: Builder; o cabelo é o calisto_hair.py (método do Guizo, curto); a barba é uma grade colada na mandíbula
(raio no BVH da cabeça, como a do Bran); o sobretudo em casca.
  node tools/blender/build.mjs calisto_enigma   → public/models/calisto_enigma.glb (+ fonte/calisto_enigma.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief, clothe
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'calisto_enigma.glb'
random.seed(2022)

b = Builder(width=0.98, bulk=0.93, height=1.0)  # ~1,80 m, mais magro e cansado
sk = b.sk
H = sk.h
hz = sk['hips'].z

M = {
    'skin': material('skin_calisto_enigma', '#dcb398', 0.8),
    'face': material('face_calisto_enigma', '#ffffff', 0.8),
    'torso': material('shirt_calisto_enigma', '#5a6478', 0.9),  # a camisa de botão azul-acinzentada, gasta
    'arm': material('coat_calisto_enigma', '#5c3e24', 0.9),
    'hand': material('skin_calisto_enigma', '#dcb398', 0.8),
    'legs': material('jeans_calisto_enigma', '#2c3442', 0.9),  # a calça JEANS escura (a perna é a calça)
    'feet': material('jeans_calisto_enigma', '#2c3442', 0.9),  # dentro do sapato
}
shirt = M['torso']
shirt_dk = material('shirt_calisto_enigma_dk', '#5e6266', 0.9)
coat = M['arm']
coat_dk = material('coat_calisto_enigma_dk', '#3e2816', 0.9)
dirt = material('dirt_calisto_enigma', '#4a3a2a', 0.95)  # as manchas de sujeira na barra
belt = material('belt_calisto_enigma', '#1a1816', 0.6)
buckle = material('buckle_calisto_enigma', '#8a7034', 0.35)
button = material('button_calisto_enigma', '#3a3c40', 0.5)
hairm = material('hair_calisto_enigma', '#c0602a', 0.65)
hair_dk = material('hair_calisto_enigma_dk', '#4a2416', 0.7)  # a sombra escura por baixo do cabelo
burnt = material('burnt_calisto_enigma', '#141210', 0.95)  # as folhas queimadas
shoe = material('shoe_calisto_enigma', '#141416', 0.45)
sole = material('sole_calisto_enigma', '#0c0c0c', 0.8)

PREVIEW = {'face_calisto_enigma': '#dcb398'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

TP = [(-0.12, 0.16), (0.0, 0.158), (0.17, 0.148), (0.36, 0.186), (0.48, 0.2), (0.58, 0.112), (0.65, 0.066)]
hc = b.body(M, TP, arm_r=(0.056, 0.046, 0.039), leg_r=(0.074, 0.058, 0.046), head_r=(0.134, 0.146, 0.158), feet='bare')


def part(name):
    return next(o for o in b.parts if o.name == name)


def lim(x):
    return max(0.0, min(1.0, x))


import bmesh
from mathutils.bvhtree import BVHTree
_bvhc = {}


def bvh(name):
    if name not in _bvhc:
        o = part(name)
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        me.transform(o.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(me)
        _bvhc[name] = BVHTree.FromBMesh(bm)
        bm.free()
        bpy.data.meshes.remove(me)
    return _bvhc[name]


def surf(name, origin, direction, off=0.0):
    hit = bvh(name).ray_cast(Vector(origin), Vector(direction).normalized())
    return None if hit[0] is None else hit[0] + hit[1] * off


def limb_ring(name, c, ax, off, n=24):
    ax = ax.normalized()
    u = ax.orthogonal().normalized()
    v = ax.cross(u)
    out = []
    for k in range(n + 1):
        a = k / n * TAU
        d = u * math.cos(a) + v * math.sin(a)
        q = surf(name, c + d * 0.4 * H, -d, off)
        out.append(q if q else c + d * 0.08 * H)
    return out


def W(reg):
    return lambda p: auto_weights(sk, p, reg)


tor = part('torso')

# ================================================================ a CAMISA CINZA de botão (o tronco já é a camisa): gola fechada,
# a carreira de botões e a camisa POR DENTRO da calça
ty = min(v.co.y for v in tor.data.vertices if abs(v.co.x) < 0.02 and abs(v.co.z - 1.5 * H) < 0.03 * H)
for s in (1, -1):
    col = [Vector((s * 0.012 * H, ty - 0.004 * H, 1.555 * H)), Vector((s * 0.05 * H, ty + 0.01 * H, 1.585 * H)),
           Vector((s * 0.075 * H, ty + 0.05 * H, 1.61 * H)), Vector((s * 0.06 * H, ty + 0.09 * H, 1.625 * H))]
    b.add(f'shirtCollar{s}', rod(col, 0.011 * H, 6, flat=(outward((0, 0)), 0.3)), shirt_dk, region='chest', subdiv=0)
    tip = col[0] + Vector((s * 0.018 * H, -0.006 * H, -0.03 * H))
    b.add(f'collarTip{s}', rod([col[0], tip], [0.012 * H, 0.004 * H], 5, flat=(lambda p: Vector((0, -1, 0)), 0.25)), shirt_dk, region='chest', subdiv=0)
for k in range(5):
    z = 1.52 * H - k * 0.085 * H
    q = surf('torso', Vector((0, -0.6 * H, z)), Vector((0, 1, 0)), 0.003 * H)
    if q:
        b.add(f'button{k}', ellipsoid(tuple(q), (0.006 * H, 0.003 * H, 0.006 * H), 8, 4), button, region='chest' if k < 3 else 'torso', subdiv=0)
relief(tor, lambda p: 0.003 * H * (ridge(p.z / H * 22 + n3(p, 8) * 1.6, 2) - 0.4))

# ================================================================ a CALÇA JEANS (a perna é a calça) com o CINTO de fivela preta
b.add('jeansHips', clothe(tor, lambda p: p.z < hz + 0.05 * H, 0.008 * H, cuts=1), M['legs'], region='body', weight_fn=W('torso'), subdiv=0)
for side in ('L', 'R'):
    relief(part('leg' + side), lambda p: 0.004 * H * (ridge(p.z / H * 16 + n3(p, 9) * 1.6, 2) - 0.4))
BR = [ring_pts(hz + 0.05 * H + k * 0.022 * H, (0.166 + 0.001 * k) * H, (0.128 + 0.001 * k) * H, 0.0, TAU, 32) for k in range(2)]
b.add('belt', shell_grid(BR, 0.006), belt, region='torso', subdiv=1)
bq = surf('torso', Vector((0, -0.6 * H, hz + 0.061 * H)), Vector((0, 1, 0)), 0.012 * H)
if bq:
    b.add('buckle', ellipsoid(tuple(bq), (0.026 * H, 0.006 * H, 0.018 * H), 10, 5), buckle, region='torso', subdiv=0)

# ================================================================ SAPATOS pretos, baixos
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    f = sk['foot' + side]
    U = Sculpt()
    heel = Vector((f.x, f.y + 0.035 * H, f.z + 0.02 * H))
    toe = Vector((f.x - s * 0.004 * H, f.y - 0.15 * H, f.z + 0.005 * H))
    U.chain([heel, heel.lerp(toe, 0.5) + Vector((0, 0, 0.012 * H)), toe], [0.048 * H, 0.05 * H, 0.04 * H], step=0.45)
    U.ell(toe + Vector((0, 0.008 * H, 0.008 * H)), (0.044 * H, 0.04 * H, 0.03 * H))
    U.chain([Vector((f.x, f.y + 0.01 * H, f.z + 0.03 * H)), Vector((f.x, f.y + 0.006 * H, f.z + 0.06 * H))], [0.054 * H, 0.052 * H], step=0.45)
    b.add('shoe' + side, U.mesh(res=0.006, smooth=2, target=1000), shoe, region='body', weight_fn=W('k' + side), subdiv=0)
    S = Sculpt()
    S.chain([heel + Vector((0, 0.008 * H, -0.024 * H)), toe + Vector((0, -0.012 * H, -0.006 * H))], [0.052 * H, 0.046 * H], step=0.35)
    so = S.mesh(res=0.006, smooth=2, target=500)
    so = ([(x, y, max(z, f.z - 0.035 * H) if z < f.z - 0.01 * H else min(z, f.z - 0.0)) for x, y, z in so[0]], so[1], so[2])
    b.add('sole' + side, so, sole, region='body', weight_fn=W('k' + side), subdiv=0)

# ================================================================ o SOBRETUDO MARROM, aberto, comprido até o joelho, sujo na barra
# o corpo: do ombro à cintura (região do tronco) e a saia comprida até o meio da coxa (região da saia, abre ao andar)
CT = [(0.13, 0.19, 0.15, 0.62), (0.24, 0.19, 0.146, 0.6), (0.36, 0.212, 0.152, 0.62), (0.46, 0.222, 0.16, 0.66),
      (0.54, 0.196, 0.146, 0.74), (0.6, 0.13, 0.112, 0.9)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 32) for dz, rx, ry, gap in CT]
ct = b.add('coat', shell_grid(rows, 0.008), coat, region='torso', subdiv=1)
relief(ct, lambda p: 0.0025 * H * (ridge((p.z - hz) / H * 40 + n3(p, 8) * 2, 2) - 0.4))
SK = []
for k in range(6):
    t = k / 5
    z = hz + 0.13 * H - t * 0.5 * H
    fl = 1 + 0.14 * t
    SK.append(ring_pts(z, 0.2 * H * fl, 0.152 * H * fl, 0.62 + 0.05 * t, TAU - 0.62 - 0.05 * t, 32))
sk_ = b.add('coatSkirt', shell_grid(SK, 0.008), coat, region='skirt', subdiv=1)
relief(sk_, lambda p: 0.005 * H * (ridge(math.atan2(p.x, -p.y) * 6 + n3(p, 7) * 2, 2) - 0.4))
# a barra BRANCA embaixo da saia e as duas bordas da abertura (a lapela vira branca nas pontas)
zh = hz + 0.13 * H - 0.5 * H
hem = [Vector((math.sin(a) * 0.2 * 1.14 * H, -math.cos(a) * 0.152 * 1.14 * H, zh)) for a in [0.67 + (TAU - 1.34) * i / 32 for i in range(33)]]
b.add('coatHem', rod(hem, 0.014 * H, 6, flat=(outward((0, 0)), 0.35)), dirt, region='skirt', subdiv=0)
for s in (1, -1):
    pts = []
    for dz, rx, ry, gap in reversed(CT):
        a = gap if s > 0 else TAU - gap
        pts.append(Vector((math.sin(a) * (rx + 0.004) * H, -math.cos(a) * (ry + 0.004) * H, hz + dz * H)))
    for k in range(6):
        t = k / 5
        a = (0.62 + 0.05 * t) if s > 0 else TAU - 0.62 - 0.05 * t
        fl = 1 + 0.14 * t
        pts.append(Vector((math.sin(a) * (0.2 * fl + 0.004) * H, -math.cos(a) * (0.152 * fl + 0.004) * H, hz + 0.13 * H - t * 0.5 * H)))
    b.add(f'coatEdge{s}', rod(pts, 0.009 * H, 6, flat=(outward((0, 0)), 0.4)), coat_dk, region='torso', subdiv=0)
    # a lapela larga dobrada, com a PONTA BRANCA
    lap = [Vector((s * 0.11 * H, -0.12 * H, 1.6 * H)), Vector((s * 0.15 * H, -0.15 * H, 1.5 * H)), Vector((s * 0.14 * H, -0.158 * H, 1.42 * H))]
    b.add(f'lapel{s}', rod(lap, [0.03 * H, 0.034 * H, 0.012 * H], 6, flat=(lambda p: Vector((0, -1, 0)), 0.22)), coat, region='chest', subdiv=0)
# a gola do casaco em volta do pescoço
gola = [ring_pts(1.57 * H + k * 0.04 * H, (0.118 + k * 0.012) * H, (0.104 + k * 0.012) * H, 0.9, TAU - 0.9, 20) for k in range(4)]  # a gola alta, levantada
b.add('coatCollar', shell_grid(gola, 0.008), coat_dk, region='neck', subdiv=1)
# as MANGAS do sobretudo até o punho, o punho puído
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.82)
    arm = part('arm' + side)
    ax, Lh = (end - s_).normalized(), (end - s_).length
    sl = b.add('sleeve' + side, clothe(arm, lambda p, a=s_, ax=ax, L=Lh: (p - a).dot(ax) < L, 0.013 * H, cuts=1), coat, region='body', weight_fn=W('arm' + side), subdiv=0)
    relief(sl, lambda p, a=s_, ax=ax: 0.003 * H * (ridge((p - a).dot(ax) / H * 26 + n3(p, 10) * 2, 2) - 0.4))
    dn = (h - e).normalized()
    cuff = limb_ring('arm' + side, end - dn * 0.012 * H, dn, 0.012 * H)
    b.add('cuff' + side, rod(cuff, 0.008 * H, 6, caps=False), coat_dk, region='body', weight_fn=W('arm' + side), subdiv=0)

# ================================================================ CABELO CURTO e ESPETADO (calisto_hair.py), a sombra escura por baixo
from calisto_hair import shaggy
HCc, hp = shaggy(b, hc, H, hairm, hair_dk, long=False, seed=2022)
import sculpt_lib
sculpt_lib.hair_pass(b.parts, ['hair_calisto_enigma'], H, (HCc.x, HCc.y, HCc.z))

# as folhas PRETAS, queimadas, enfiadas nos bolsos do sobretudo (concept): um maço amassado de cada lado
for s_ in (1, -1):
    a0 = 0.95 if s_ > 0 else TAU - 0.95
    for k in range(4):
        a_ = a0 + s_ * 0.06 * k
        c = Vector((math.sin(a_) * 0.215 * H, -math.cos(a_) * 0.165 * H, hz - 0.1 * H + 0.008 * k * H))
        out = Vector((math.sin(a_), -math.cos(a_), 0))
        tip = c + out * 0.012 * H + Vector((s_ * 0.008 * k * H, 0, (0.075 - 0.012 * k) * H))
        b.add(f'burnt{s_}_{k}', rod([c, c.lerp(tip, 0.5) + out * 0.004 * H, tip], [0.03 * H, 0.028 * H, 0.014 * H], 5, flat=(lambda p, o=out: o, 0.12)), burnt, region='skirt', subdiv=0)

# ================================================================ o CAVANHAQUE ruivo e a barba por fazer (PROPOSTA)
# rente: o queixo e o bigode ralo nascem na superfície do rosto (raio do BVH da cabeça)
from mathutils.bvhtree import BVHTree
_hd = part('head')
_bvh = BVHTree.FromObject(_hd, bpy.context.evaluated_depsgraph_get())
_mw, _mwi = _hd.matrix_world, _hd.matrix_world.inverted()


def on_face(x, z, off):
    o = _mwi @ Vector((hc.x + x * H, hc.y - 0.6 * H, hc.z + z * H))
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ Vector((0, 1, 0))).normalized())
    return None if hit[0] is None else _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


def on_jaw(phi, z, off):
    d = Vector((math.sin(phi), -math.cos(phi), 0))
    o = _mwi @ (Vector((hc.x, hc.y, hc.z + z * H)) + d * 0.5 * H)
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ -d).normalized())
    return None if hit[0] is None else _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


# a BARBA curta por toda a mandíbula (os retratos): grade colada, a boca e as bochechas livres; costeletas até a orelha
G = Sculpt()
for i in range(25):
    phi = -1.4 + 2.8 * i / 24
    u = min(1.0, abs(phi) / 1.35)
    zt = -0.094 + 0.055 * u ** 1.6  # do queixo sobe pela mandíbula até as costeletas
    rows = 5 if u < 0.6 else 3
    for j in range(rows):
        z = zt - j * 0.011
        q = on_jaw(phi, z, 0.0)
        if q:
            G.ell(q, (0.009 * H, 0.009 * H, 0.007 * H))
# o bigode
for s in (1, -1):
    q = [on_face(s * x, z, 0.003 * H) for x, z in ((0.006, -0.074), (0.024, -0.08), (0.036, -0.09))]
    if all(q):
        G.chain(q, [0.007 * H, 0.007 * H, 0.005 * H], step=0.5)
b.add('beard', G.mesh(res=0.003, smooth=2, disp=lambda p: 0.0012 * H * n3(p, 60), target=1500), hairm, region='head', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'calisto_enigma.blend'), check_existing=False)
