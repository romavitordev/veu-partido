"""
CALISTO BESATT — Sinais do Outro Lado (1997, ~22 anos) — public/models/calisto.glb.
Referência: wiki "Calisto Besatt" (Aparência, SDOL): homem jovem de olhos AZUIS, cabelos RUIVOS LONGOS e ONDULADOS (a miniatura: laranja, desgrenhado até a mandíbula) com
um CAVANHAQUE e UMA ÚNICA TRANÇA do lado ESQUERDO; camisa social BAGUNÇADA com as golas folgadas e uma BERMUDA; por
cima, um CASACO MARROM GRANDE com as PONTAS BRANCAS, e DIVERSOS PAPÉIS em alguns lugares do corpo (prefere anotar no
papel). A altura não é dita: 1,80 m (PROPOSTA).
TÉCNICA: corpo pelo Builder; o cabelo é o método do Guizo (calisto_hair.py: lâminas achatadas sobre a calota), a
trancinha de contas azuis junto da orelha; o cavanhaque o do Veríssimo; o casaco aberto é casca
(shell_grid) no tronco e na saia, como a jaqueta do Rubens, só que comprido.
  node tools/blender/build.mjs calisto   → public/models/calisto.glb (+ tools/blender/fonte/calisto.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief, clothe
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'calisto.glb'
random.seed(1997)

b = Builder(width=0.98, bulk=0.95, height=1.0)  # ~1,80 m, magro
sk = b.sk
H = sk.h
hz = sk['hips'].z

M = {
    'skin': material('skin_calisto', '#eac4a8', 0.8),
    'face': material('face_calisto', '#ffffff', 0.8),
    'torso': material('shirt_calisto', '#8e8c76', 0.9),  # a camisa social cáqui-acinzentada, bagunçada
    'arm': material('coat_calisto', '#7a5230', 0.85),
    'hand': material('skin_calisto', '#eac4a8', 0.8),
    'legs': material('skin_calisto', '#eac4a8', 0.8),  # as canelas de fora (bermuda)
    'feet': material('skin_calisto', '#eac4a8', 0.8),  # dentro do tênis
}
shirt = M['torso']
shirt_dk = material('shirt_calisto_dk', '#6e6c5a', 0.9)
coat = M['arm']
coat_dk = material('coat_calisto_dk', '#5a3a20', 0.85)
whitetip = material('coat_calisto_tip', '#ece6da', 0.8)  # as PONTAS BRANCAS do casaco
shorts = material('shorts_calisto', '#3c3e44', 0.9)  # a bermuda cinza-escura
hairm = material('hair_calisto', '#d0702a', 0.6)  # laranja
hair_dk = material('hair_calisto_dk', '#8a3e1a', 0.65)  # a sombra de baixo
bead = material('bead_calisto', '#2e7ab0', 0.35)  # as contas azuis da trança
cord = material('cord_calisto', '#3a2a1e', 0.8)
leather = material('leather_calisto', '#5a3a22', 0.7)  # o cinto e a bolsinha
metal = material('tag_calisto', '#9a9a92', 0.4)
sock = material('sock_calisto', '#c8a020', 0.9)  # as meias amarelas
paper = material('paper_calisto', '#f2ecdc', 0.9)
ink = material('ink_calisto', '#2a2a34', 0.8)
shoe = material('shoe_calisto', '#1c1a1a', 0.5)  # mocassim preto
sole = material('sole_calisto', '#2a2420', 0.8)

PREVIEW = {'face_calisto': '#eac4a8'}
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

# ================================================================ a CAMISA SOCIAL bagunçada: a gola FOLGADA aberta e a barra
# metade para fora da bermuda (o tronco já é a camisa)
ty = min(v.co.y for v in tor.data.vertices if abs(v.co.x) < 0.02 and abs(v.co.z - 1.5 * H) < 0.03 * H)
for s in (1, -1):
    col = [Vector((s * 0.02 * H, ty - 0.004 * H, 1.5 * H)), Vector((s * 0.06 * H, ty + 0.006 * H, 1.56 * H)),
           Vector((s * 0.085 * H, ty + 0.04 * H, 1.6 * H)), Vector((s * 0.07 * H, ty + 0.09 * H, 1.62 * H))]
    b.add(f'shirtCollar{s}', rod(col, 0.012 * H, 6, flat=(outward((0, 0)), 0.3)), shirt_dk, region='chest', subdiv=0)
    # as pontas da gola caindo, tortas
    tip = col[1] + Vector((s * 0.012 * H, -0.01 * H, -0.035 * H - (0.01 * H if s > 0 else 0)))
    b.add(f'collarTip{s}', rod([col[1], tip], [0.014 * H, 0.005 * H], 5, flat=(lambda p: Vector((0, -1, 0)), 0.25)), shirt, region='chest', subdiv=0)
# a pele no V da gola aberta
b.add('chestSkin', ellipsoid((0, ty + 0.004 * H, 1.53 * H), (0.036 * H, 0.008 * H, 0.06 * H), 10, 6), M['skin'], region='chest', subdiv=0)
# a fralda da camisa por fora da bermuda, desarrumada (mais comprida de um lado)
FR = []
for k in range(4):
    z = hz + 0.06 * H - k * 0.04 * H
    FR.append(ring_pts(z, (0.168 + k * 0.006) * H, (0.13 + k * 0.006) * H, 0.0, TAU, 28))
fr = b.add('shirtTail', shell_grid(FR, 0.005), shirt, region='skirt', subdiv=1)
relief(fr, lambda p: 0.004 * H * (ridge(math.atan2(p.x, -p.y) * 7 + n3(p, 9) * 2, 2) - 0.4))

# ================================================================ BERMUDA (até o joelho)
b.add('shortsHips', clothe(tor, lambda p: p.z < hz + 0.04 * H, 0.012 * H, cuts=1), shorts, region='body', weight_fn=W('torso'), subdiv=0)
for side in ('L', 'R'):
    leg = part('leg' + side)
    l, k = sk['l' + side], sk['k' + side]
    zk = l.lerp(k, 0.88).z
    sh = b.add('shorts' + side, clothe(leg, lambda p, zk=zk: p.z > zk, 0.016 * H, cuts=1), shorts, region='body', weight_fn=W('leg' + side), subdiv=0)
    relief(sh, lambda p, kk=k: 0.004 * H * (ridge(math.atan2(p.x - kk.x, p.y) * 5 + n3(p, 12), 2) - 0.35))

# ================================================================ MOCASSINS pretos e as MEIAS AMARELAS
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    f = sk['foot' + side]
    U = Sculpt()
    heel = Vector((f.x, f.y + 0.035 * H, f.z + 0.02 * H))
    toe = Vector((f.x - s * 0.004 * H, f.y - 0.15 * H, f.z + 0.005 * H))
    U.chain([heel, heel.lerp(toe, 0.5) + Vector((0, 0, 0.012 * H)), toe], [0.048 * H, 0.05 * H, 0.04 * H], step=0.45)
    U.ell(toe + Vector((0, 0.008 * H, 0.008 * H)), (0.044 * H, 0.04 * H, 0.03 * H))
    U.chain([Vector((f.x, f.y + 0.012 * H, f.z + 0.03 * H)), Vector((f.x, f.y + 0.006 * H, f.z + 0.05 * H))], [0.054 * H, 0.05 * H], step=0.45)
    b.add('sneaker' + side, U.mesh(res=0.006, smooth=2, target=1000), shoe, region='body', weight_fn=W('k' + side), subdiv=0)
    S = Sculpt()
    S.chain([heel + Vector((0, 0.008 * H, -0.024 * H)), toe + Vector((0, -0.012 * H, -0.006 * H))], [0.052 * H, 0.046 * H], step=0.35)
    so = S.mesh(res=0.006, smooth=2, target=500)
    so = ([(x, y, max(z, f.z - 0.035 * H) if z < f.z - 0.01 * H else min(z, f.z - 0.0)) for x, y, z in so[0]], so[1], so[2])
    b.add('sole' + side, so, sole, region='body', weight_fn=W('k' + side), subdiv=0)

for side in ('L', 'R'):
    f = sk['foot' + side]
    b.add('sock' + side, clothe(part('leg' + side), lambda p, z0=f.z: z0 + 0.03 * H < p.z < z0 + 0.13 * H, 0.004 * H, cuts=1), sock, region='body', weight_fn=W('k' + side), subdiv=0)

# ================================================================ o CASACO MARROM GRANDE, aberto, com as PONTAS BRANCAS
# o corpo: do ombro à cintura (região do tronco) e a saia comprida até o meio da coxa (região da saia, abre ao andar)
CT = [(0.13, 0.19, 0.15, 0.62), (0.24, 0.19, 0.146, 0.6), (0.36, 0.212, 0.152, 0.62), (0.46, 0.222, 0.16, 0.66),
      (0.54, 0.196, 0.146, 0.74), (0.6, 0.13, 0.112, 0.9)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 32) for dz, rx, ry, gap in CT]
ct = b.add('coat', shell_grid(rows, 0.008), coat, region='torso', subdiv=1)
relief(ct, lambda p: 0.0025 * H * (ridge((p.z - hz) / H * 40 + n3(p, 8) * 2, 2) - 0.4))
SK = []
for k in range(6):
    t = k / 5
    z = hz + 0.13 * H - t * 0.48 * H
    fl = 1 + 0.13 * t
    SK.append(ring_pts(z, 0.2 * H * fl, 0.152 * H * fl, 0.62 + 0.05 * t, TAU - 0.62 - 0.05 * t, 32))
sk_ = b.add('coatSkirt', shell_grid(SK, 0.008), coat, region='skirt', subdiv=1)
relief(sk_, lambda p: 0.005 * H * (ridge(math.atan2(p.x, -p.y) * 6 + n3(p, 7) * 2, 2) - 0.4))
# a barra BRANCA embaixo da saia e as duas bordas da abertura (a lapela vira branca nas pontas)
zh = hz + 0.13 * H - 0.48 * H
hem = [Vector((math.sin(a) * 0.2 * 1.13 * H, -math.cos(a) * 0.152 * 1.13 * H, zh)) for a in [0.67 + (TAU - 1.34) * i / 32 for i in range(33)]]
b.add('coatHem', rod(hem, 0.016 * H, 6, flat=(outward((0, 0)), 0.35)), whitetip, region='skirt', subdiv=0)
for s in (1, -1):
    pts = []
    for dz, rx, ry, gap in reversed(CT):
        a = gap if s > 0 else TAU - gap
        pts.append(Vector((math.sin(a) * (rx + 0.004) * H, -math.cos(a) * (ry + 0.004) * H, hz + dz * H)))
    for k in range(6):
        t = k / 5
        a = (0.62 + 0.05 * t) if s > 0 else TAU - 0.62 - 0.05 * t
        fl = 1 + 0.13 * t
        pts.append(Vector((math.sin(a) * (0.2 * fl + 0.004) * H, -math.cos(a) * (0.152 * fl + 0.004) * H, hz + 0.13 * H - t * 0.48 * H)))
    b.add(f'coatEdge{s}', rod(pts, 0.011 * H, 6, flat=(outward((0, 0)), 0.4)), whitetip, region='torso', subdiv=0)
    # a lapela larga dobrada, com a PONTA BRANCA
    lap = [Vector((s * 0.11 * H, -0.12 * H, 1.6 * H)), Vector((s * 0.15 * H, -0.15 * H, 1.5 * H)), Vector((s * 0.14 * H, -0.158 * H, 1.42 * H))]
    b.add(f'lapel{s}', rod(lap, [0.03 * H, 0.034 * H, 0.012 * H], 6, flat=(lambda p: Vector((0, -1, 0)), 0.22)), coat, region='chest', subdiv=0)
    b.add(f'lapelTip{s}', rod([lap[1].lerp(lap[2], 0.5), lap[2] + Vector((0, -0.002 * H, -0.02 * H))], [0.022 * H, 0.006 * H], 6, flat=(lambda p: Vector((0, -1, 0)), 0.22)), whitetip, region='chest', subdiv=0)
# a gola do casaco em volta do pescoço
gola = [ring_pts(1.57 * H + k * 0.035 * H, (0.118 + k * 0.004) * H, (0.104 + k * 0.004) * H, 0.9, TAU - 0.9, 20) for k in range(3)]
b.add('coatCollar', shell_grid(gola, 0.008), coat_dk, region='neck', subdiv=1)
# as MANGAS do casaco até o punho, largas, com o punho BRANCO
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.82)
    arm = part('arm' + side)
    ax, Lh = (end - s_).normalized(), (end - s_).length
    sl = b.add('sleeve' + side, clothe(arm, lambda p, a=s_, ax=ax, L=Lh: (p - a).dot(ax) < L, 0.013 * H, cuts=1), coat, region='body', weight_fn=W('arm' + side), subdiv=0)
    relief(sl, lambda p, a=s_, ax=ax: 0.003 * H * (ridge((p - a).dot(ax) / H * 26 + n3(p, 10) * 2, 2) - 0.4))
    dn = (h - e).normalized()
    cuff = limb_ring('arm' + side, end - dn * 0.012 * H, dn, 0.012 * H)
    b.add('cuff' + side, rod(cuff, 0.009 * H, 6, caps=False), whitetip, region='body', weight_fn=W('arm' + side), subdiv=0)

# ================================================================ os PAPÉIS: folhas presas no casaco (bolsos, peito, manga)
def sheet(c, w, h, yaw, tilt, name, reg):
    """uma folha fina com três linhas de anotação"""
    cx, cy, cz = c
    v, f = [], []
    nx, ny = math.cos(yaw), math.sin(yaw)
    for j in range(2):
        for i in range(2):
            u = (i - 0.5) * w
            z = (j - 0.5) * h
            v.append((cx + u * nx, cy + u * ny + math.sin(tilt) * z, cz + z * math.cos(tilt)))
    f.append((0, 1, 3, 2))
    b.add(name, (v, f, None), paper, region=reg, subdiv=0)
    for k in range(3):
        z = h * (0.25 - k * 0.2)
        u0, u1 = -w * 0.35, w * (0.3 - 0.1 * k)
        ln = [(cx + u0 * nx - ny * 0.0015, cy + u0 * ny + nx * 0.0015 - 0.001 + math.sin(tilt) * z, cz + z * math.cos(tilt)),
              (cx + u1 * nx - ny * 0.0015, cy + u1 * ny + nx * 0.0015 - 0.001 + math.sin(tilt) * z, cz + z * math.cos(tilt))]
        b.add(f'{name}Ink{k}', rod(ln, 0.0012 * H, 3), ink, region=reg, subdiv=0)


# no bolso direito do peito (x < 0), metade para fora; no bolso da saia esquerda; preso na manga esquerda
sheet((-0.1 * H, -0.172 * H, 1.44 * H), 0.06 * H, 0.08 * H, math.pi + 0.15, 0.25, 'paperChest', 'chest')
sheet((0.16 * H, -0.18 * H, hz - 0.08 * H), 0.07 * H, 0.09 * H, math.pi - 0.3, -0.2, 'paperPocket', 'skirt')
sheet((-0.155 * H, -0.165 * H, hz - 0.02 * H), 0.05 * H, 0.07 * H, math.pi + 0.4, 0.3, 'paperPocketR', 'skirt')
eL, sL = sk['eL'], sk['sL']
pa = sL.lerp(eL, 0.55) + Vector((0.07 * H, -0.01 * H, 0))
sheet((pa.x, pa.y, pa.z), 0.05 * H, 0.07 * H, math.pi / 2 + 0.2, 0.0, 'paperSleeve', 'armL')


# ================================================================ detalhes da miniatura de SDOL
# as DRAGONAS do casaco nos ombros (tira com botão)
for side, s_ in (('L', 1), ('R', -1)):
    sh = sk['s' + side]
    a0 = Vector((s_ * 0.075 * H, sh.y - 0.005 * H, sh.z + 0.05 * H))
    a1 = Vector((sh.x + s_ * 0.02 * H, sh.y - 0.005 * H, sh.z + 0.045 * H))
    b.add('epaulette' + side, rod([a0, a1], [0.018 * H, 0.016 * H], 6, flat=(lambda p: Vector((0, 0, 1)), 0.3)), coat_dk, region='chest', subdiv=0)
    b.add('epauletteBtn' + side, ellipsoid(tuple(a1 + Vector((-s_ * 0.012 * H, 0, 0.008 * H))), (0.006 * H, 0.006 * H, 0.004 * H), 8, 4), metal, region='chest', subdiv=0)
# o CINTO de couro por cima da camisa, com a BOLSINHA na frente e os papéis enfiados nela
BR = [ring_pts(hz + 0.035 * H + k * 0.024 * H, (0.172 + 0.001 * k) * H, (0.134 + 0.001 * k) * H, 0.0, TAU, 32) for k in range(2)]
b.add('belt', shell_grid(BR, 0.006), leather, region='torso', subdiv=1)
pq = surf('torso', Vector((-0.04 * H, -0.6 * H, hz + 0.02 * H)), Vector((0, 1, 0)), 0.02 * H)
if pq:
    b.add('pouch', ellipsoid(tuple(pq), (0.06 * H, 0.022 * H, 0.04 * H), 12, 6), leather, region='torso', subdiv=0)
    sheet((pq.x + 0.01 * H, pq.y - 0.02 * H, pq.z + 0.045 * H), 0.07 * H, 0.05 * H, math.pi + 0.1, 0.35, 'paperPouch', 'torso')
# as PULSEIRAS de contas azuis nos dois pulsos
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    dn = (h - e).normalized()
    ring = limb_ring('arm' + side, e.lerp(h, 0.885), dn, 0.003 * H, n=14)
    for k, q in enumerate(ring[:-1]):
        b.add(f'bracelet{side}{k}', ellipsoid(tuple(q), (0.0055 * H, 0.0055 * H, 0.0055 * H), 6, 4), bead, region='body', weight_fn=W('arm' + side), subdiv=0)

# ================================================================ CABELO laranja DESGRENHADO até a mandíbula, com a trancinha de
# contas azuis do lado esquerdo (miniatura de SDOL; o método do Guizo — calisto_hair.py)
from calisto_hair import shaggy, braid_beads
HCc, hp = shaggy(b, hc, H, hairm, hair_dk, long=True, seed=1997)
braid_beads(b, hp, H, hairm, bead)
import sculpt_lib
sculpt_lib.hair_pass(b.parts, ['hair_calisto'], H, (HCc.x, HCc.y, HCc.z))

# os COLARES (cordão com o pingente de pena e a plaquinha) caindo no V da camisa
for k, (r0, dz) in enumerate(((0.07, 0.11), (0.08, 0.15))):
    neck = [Vector((math.sin(a_) * r0 * H, -math.cos(a_) * (r0 - 0.008) * H - 0.03 * H * max(0.0, math.cos(a_)), 1.6 * H - dz * H * max(0.0, math.cos(a_)) ** 2)) for a_ in [j / 20 * TAU for j in range(21)]]
    b.add(f'necklace{k}', rod(neck, 0.0028 * H, 4, caps=False), cord, region='chest', subdiv=0)
q = Vector((0.01 * H, -0.152 * H, 1.6 * H - 0.15 * H))
b.add('pendantTag', ellipsoid(tuple(q), (0.012 * H, 0.004 * H, 0.018 * H), 8, 4), metal, region='chest', subdiv=0)
b.add('pendantFeather', rod([q + Vector((-0.02 * H, 0, 0.01 * H)), q + Vector((-0.026 * H, -0.002 * H, -0.04 * H))], [0.007 * H, 0.002 * H], 5, flat=(lambda p: Vector((0, -1, 0)), 0.3)), paper, region='chest', subdiv=0)

# ================================================================ o CAVANHAQUE ruivo (o método do Veríssimo: queixo e bigode ralo)
# rente: o queixo e o bigode ralo nascem na superfície do rosto (raio do BVH da cabeça)
from mathutils.bvhtree import BVHTree
_hd = part('head')
_bvh = BVHTree.FromObject(_hd, bpy.context.evaluated_depsgraph_get())
_mw, _mwi = _hd.matrix_world, _hd.matrix_world.inverted()


def on_face(x, z, off):
    o = _mwi @ Vector((hc.x + x * H, hc.y - 0.6 * H, hc.z + z * H))
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ Vector((0, 1, 0))).normalized())
    return None if hit[0] is None else _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


G = Sculpt()
pts = [on_face(0, z, 0.004 * H) for z in (-0.1, -0.113, -0.126)]
if all(pts):
    G.chain(pts + [pts[-1] + Vector((0, 0.001 * H, -0.007 * H))], [0.009 * H, 0.01 * H, 0.008 * H, 0.004 * H], step=0.5)
for s in (1, -1):
    q = [on_face(s * x, z, 0.003 * H) for x, z in ((0.012, -0.075), (0.032, -0.088), (0.03, -0.11))]
    if all(q):
        G.chain(q, [0.0035 * H, 0.0035 * H, 0.004 * H], step=0.5)
b.add('goatee', G.mesh(res=0.0025, smooth=2, disp=lambda p: 0.0008 * H * n3(p, 60), target=600), hairm, region='head', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'calisto.blend'), check_existing=False)
