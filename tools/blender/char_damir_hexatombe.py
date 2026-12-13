"""
DAMIR LUKIC NO HEXATOMBE — o SACRIFÍCIO DOS VAMPIROS (o Estigma da Culpa) — public/models/damir_hexatombe.glb.
Referências: wiki "Damir Lukic" (seção Hexatombe) e as artes "Arte Damir Lukic em Hexatombe" e "Arte Completa Portrait de
Damir em Hexatombe": o mesmo corpo magro do Damir (char_damir.py), mas preso e torturado na Dama da Culpa:
  - a BOINA marrom do Boris (homenagem ao irmão) no lugar do fedora; o rosto com a cicatriz e o sangue (face_damir_hex);
  - o BLAZER ROXO aberto e RASGADO, SEM CAMISA: o peito nu com os furos e a FERIDA do ESTIGMA DA CULPA (torso_damir_hex);
  - a grande COLEIRA de ferro com ESPINHOS e a CORRENTE pendurada;
  - o antebraço esquerdo ENFAIXADO; a calça escura em FARRAPOS nas canelas; DESCALÇO.
  A bengala e o caderninho ficam em código (src/models/sacrificeProps.js → addDamirHexProps).
  node tools/blender/build.mjs damir_hexatombe   → public/models/damir_hexatombe.glb (+ fonte/damir_hexatombe.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'damir_hexatombe.glb'
random.seed(1975)

b = Builder(width=0.94, bulk=0.9, height=0.972)  # ~1,75 m, magro
sk = b.sk
H = sk.h
hz = sk['hips'].z

M = {
    'skin': material('skin_damir', '#e4c8b4', 0.8),
    'face': material('face_damir_hex', '#ffffff', 0.8),
    'torso': material('torso_damir_hex', '#ffffff', 0.85),
    'arm': material('blazer_damir_hex', '#4c4466', 0.85),  # o braço base fica por dentro da manga: mesma cor do blazer
    'hand': material('hand_damir', '#d8b8a2', 0.8),
    'legs': material('pants_damir_hex', '#2e2e33', 0.92),  # cinza-chumbo rasgado (arte)
    'feet': material('foot_damir_hex', '#c8a894', 0.8),  # DESCALÇO (sujo)
}
blazer = material('blazer_damir_hex', '#4c4466', 0.85)  # violeta GASTO da arte de Hexatombe (não o índigo do Damir antigo)
blazer_dk = material('blazer_damir_hex_dk', '#332d48', 0.85)
shirt_dk = material('shirt_damir_dk', '#5e0e30', 0.85)
hat = material('hat_damir', '#3a2c72', 0.85)
band = material('hatband_damir', '#121214', 0.7)
sole = material('sole_damir', '#08080a', 0.8)
beltm = material('belt_damir', '#121214', 0.5)
silver = material('silver_damir', '#c8ccd4', 0.3, metal=0.9)

PREVIEW = {'face_damir_hex': '#d8b8a2', 'torso_damir_hex': '#d8b8a2'}
wrap = material('wrap_damir_hex', '#d8ccb4', 0.95)
rust = material('iron_damir_hex', '#4a4440', 0.45, metal=0.8)
spike_m = material('spike_damir_hex', '#a8a8ac', 0.3, metal=0.9)
cap = material('cap_damir_hex', '#5a3e28', 0.9)
cap_dk = material('cap_damir_hex_dk', '#3e2a1a', 0.9)
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

hc = b.body(M, [(-0.11, 0.15), (0.0, 0.152), (0.17, 0.142), (0.32, 0.172), (0.45, 0.194), (0.55, 0.196), (0.61, 0.122), (0.66, 0.066)],
            arm_r=(0.054, 0.046, 0.04), leg_r=(0.08, 0.062, 0.048), head_r=(0.134, 0.148, 0.164))

# ================================================================ BLAZER ROXO aberto, até o quadril
JK = [(-0.12, 0.172, 0.138, 0.6), (0.0, 0.17, 0.136, 0.6), (0.13, 0.166, 0.134, 0.6), (0.24, 0.168, 0.13, 0.6),
      (0.36, 0.188, 0.14, 0.62), (0.46, 0.204, 0.148, 0.66), (0.54, 0.182, 0.136, 0.72), (0.6, 0.126, 0.104, 0.86)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 30) for dz, rx, ry, gap in JK[2:]]
jk = b.add('blazer', shell_grid(rows, 0.007), blazer, region='torso', subdiv=1)
relief(jk, lambda p: 0.002 * H * (ridge((p.z - hz) / H * 50 + n3(p, 9) * 2, 2) - 0.4))
rows2 = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 30) for dz, rx, ry, gap in JK[:3]]
b.add('blazerSkirt', shell_grid(rows2, 0.007), blazer, region='skirt', subdiv=1)
hem = [(math.sin(a) * 0.175 * H, -math.cos(a) * 0.14 * H, hz - 0.12 * H) for a in [0.6 + (TAU - 1.2) * i / 30 for i in range(31)]]
b.add('blazerHem', rod(hem, 0.009 * H, 6, flat=(outward((0, 0)), 0.35)), blazer_dk, region='skirt', subdiv=0)
for s in (1, -1):  # as bordas e as lapelas
    pts = []
    for dz, rx, ry, gap in JK:
        a = gap if s > 0 else TAU - gap
        pts.append(Vector((math.sin(a) * (rx + 0.003) * H, -math.cos(a) * (ry + 0.003) * H, hz + dz * H)))
    b.add(f'blazerEdge{s}', rod(pts[:3], 0.008 * H, 6, flat=(outward((0, 0)), 0.4)), blazer_dk, region='skirt', subdiv=0)
    b.add(f'blazerEdgeT{s}', rod(pts[2:], 0.008 * H, 6, flat=(outward((0, 0)), 0.4)), blazer_dk, region='torso', subdiv=0)
    lap = [Vector((s * 0.09 * H, -0.142 * H, hz + 0.3 * H)), Vector((s * 0.12 * H, -0.15 * H, hz + 0.44 * H)), Vector((s * 0.1 * H, -0.11 * H, hz + 0.57 * H))]
    b.add(f'lapel{s}', rod(lap, 0.024 * H, 6, flat=(outward((0, 0)), 0.25)), blazer_dk, region='chest', subdiv=0)
for side in ('L', 'R'):  # as mangas do blazer até o pulso
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.8)
    S = Sculpt()
    S.chain([s_ + Vector((0, 0, 0.012 * H)), s_.lerp(e, 0.5), e, end], [0.036 * H, 0.032 * H, 0.031 * H, 0.03 * H], step=0.4)
    S.ell(s_ + Vector((0, 0, 0.012 * H)), (0.038 * H, 0.038 * H, 0.032 * H))
    ax = (e - s_).normalized()
    fold = lambda p, a=s_, ax=ax: 0.0025 * H * (ridge((p - a).dot(ax) / H * 60 + n3(p, 12) * 2, 2) - 0.4)
    b.add('sleeve' + side, S.mesh(res=0.007, smooth=3, disp=fold, target=1000), blazer, region='arm' + side, subdiv=0)
    if side == 'L':  # o antebraço ESQUERDO ENFAIXADO (sai da manga até a mão)
        for k in range(5):
            c = e.lerp(h, 0.78 + 0.05 * k)
            r = 0.033 * H
            tl_ = 0.006 * H * (1 if k % 2 else -1)
            b.add(f'wrapL{k}', tube([(c.x, c.y, c.z - 0.01 * H + tl_, r, r), (c.x, c.y, c.z + 0.01 * H - tl_, r, r)], 12), wrap, region='e' + side, subdiv=0)
    for k in range(4):  # a manga RASGADA no punho (tiras penduradas)
        a_ = k / 4 * TAU
        p0 = end + Vector((math.cos(a_) * 0.03 * H, math.sin(a_) * 0.03 * H, 0))
        b.add(f'tatter{side}{k}', rod([p0, p0 + Vector((0, 0, -random.uniform(0.02, 0.04) * H))], [0.009 * H, 0.003 * H], 4), blazer_dk, region='e' + side, subdiv=0)

# ================================================================ CALÇA PRETA e SAPATOS
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.07 * H)), l.lerp(k, 0.5), k, k.lerp(f, 0.6)], [0.07 * H, 0.06 * H, 0.054 * H, 0.054 * H], step=0.45)
    c2 = (l.x, l.y)
    fold = lambda p, c=c2: 0.002 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 3 + p.z / H * 20 + n3(p, 16), 2) - 0.35)
    b.add('pants' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1200), M['legs'], region='leg' + side, subdiv=0)
    bz = k.lerp(f, 0.62)  # a barra em FARRAPOS nas canelas
    for i in range(8):
        a_ = i / 8 * TAU + random.uniform(-0.2, 0.2)
        d = Vector((math.sin(a_), -math.cos(a_), 0))
        p0 = Vector((bz.x, bz.y, bz.z)) + d * 0.052 * H
        b.add(f'rag{side}{i}', rod([p0, p0 + Vector((0, 0, -random.uniform(0.03, 0.07) * H))], [0.012 * H, 0.004 * H], 4), M['legs'], region='k' + side, subdiv=0)
    Ft = Sculpt()  # o PÉ DESCALÇO
    Ft.ell(f + Vector((0, -0.05 * H, 0.016 * H)), (0.04 * H, 0.11 * H, 0.026 * H))
    Ft.ell(f + Vector((0, 0.02 * H, 0.03 * H)), (0.036 * H, 0.04 * H, 0.04 * H))
    b.add('foot' + side, Ft.mesh(res=0.006, smooth=3, target=600), M['feet'], region='k' + side, subdiv=0)
Hp = Sculpt()
Hp.ell(Vector((0, 0.0, hz - 0.02 * H)), (0.16 * H, 0.12 * H, 0.1 * H))
b.add('pantsHip', Hp.mesh(res=0.011, smooth=3, target=700), M['legs'], region='body', weight_fn=lambda p: body_weights(sk, p), subdiv=0)
belt_ring = [(math.sin(a) * 0.162 * H, -math.cos(a) * 0.126 * H, hz + 0.06 * H) for a in [i / 28 * TAU for i in range(29)]]
b.add('belt', rod(belt_ring, 0.014 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), beltm, region='torso', subdiv=0)
b.add('buckle', box((0, -0.13 * H, hz + 0.06 * H), (0.035 * H, 0.008 * H, 0.026 * H), bevel=0.002), silver, region='torso', subdiv=0)

# ================================================================ o FEDORA ROXO (a copa com o vinco e a aba larga) e a faixa preta
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))
Ht = Sculpt()  # a BOINA do Boris (flat cap): a copa baixa e chata, puxada para a frente
Ht.ell(Vh(0, 0.01, 0.115), (0.15 * H, 0.16 * H, 0.08 * H))  # assentada no alto da cabeça (a testa e os olhos ficam de fora)
Ht.ell(Vh(0, -0.02, 0.15), (0.148 * H, 0.168 * H, 0.055 * H))
b.add('capCrown', Ht.mesh(res=0.006, smooth=3, target=1200), cap, region='head', subdiv=0)
pk = [ring_pts(hc.z + 0.1 * H - 0.008 * k * H, (0.12 + 0.02 * k) * H, (0.16 + 0.035 * k) * H, -0.9, 0.9, 14) for k in range(3)]
pk = [[p + Vector((HC.x, HC.y, 0)) for p in row] for row in pk]
b.add('capPeak', shell_grid(pk, 0.008), cap_dk, region='head', subdiv=1)
b.add('capButton', ellipsoid((HC.x, HC.y - 0.02 * H, hc.z + 0.2 * H), (0.016 * H, 0.016 * H, 0.008 * H), 8, 5), cap_dk, region='head', subdiv=0)

# ================================================================ a COLEIRA de ferro com ESPINHOS e a CORRENTE
nz = 1.58 * H
b.add('collar', tube([(0, 0.004 * H, nz - 0.045 * H, 0.118 * H, 0.11 * H), (0, 0.004 * H, nz + 0.045 * H, 0.104 * H, 0.098 * H)], 24), rust, region='neck', subdiv=0)  # LARGA (a arte: um aro grosso de ferro)
sp = []
for row, dz in enumerate((-0.022, 0.022)):  # duas fileiras desencontradas de espinhos GRANDES
    for i in range(16):
        a_ = (i + 0.5 * row) / 16 * TAU
        d = Vector((math.sin(a_), -math.cos(a_), 0.15 * (1 if row else -1)))
        base = Vector((math.sin(a_) * 0.11 * H, -math.cos(a_) * 0.104 * H + 0.004 * H, nz + dz * H))
        sp.append(cone(base, base + d.normalized() * 0.075 * H, 0.012 * H, 5))
b.add('collarSpikes', merge(*sp), spike_m, region='neck', subdiv=0)
links = []
for k in range(9):  # a corrente caindo do aro da frente até o peito
    c = Vector((0.004 * H * (k % 2), -0.11 * H - 0.004 * H * k, nz - 0.04 * H - 0.026 * H * k))
    links.append(ellipsoid(tuple(c), (0.007 * H if k % 2 else 0.004 * H, 0.004 * H if k % 2 else 0.007 * H, 0.013 * H), 8, 5))
b.add('collarChain', merge(*links), rust, region='chest', subdiv=0)

# o BROCHE dos Lukic na lapela (wiki: "um broche com o símbolo dos Lukic fixado em sua lapela")
b.add('brooch', tube([(0.105 * H, -0.158 * H, hz + 0.47 * H, 0.016 * H, 0.016 * H), (0.105 * H, -0.164 * H, hz + 0.47 * H, 0.014 * H, 0.014 * H)], 12), silver, region='chest', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'damir_hexatombe.blend'), check_existing=False)
