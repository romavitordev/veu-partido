"""
FERGUS — A Vigília (Treb Ciach, Irlanda, 890), o vigia diurno, irmão mais novo do Bran — public/models/fergus.glb.
Referências (wiki "Fergus", arte de frente e a da Assombração; notas em lore/A-VIGILIA.md):
  - rapaz de 22 anos, BAIXO (~1,64 m) e magro, pele clara com MUITAS SARDAS (no rosto: face_fergus), sem barba;
    CABELO RUIVO CURTO e CACHEADO, mais volume no alto;
  - TÚNICA escura (oliva-acinzentada) até o meio da coxa, com as BARRAS AZUIS no decote e a barra bege na bainha
    (textura tunic_fergus); as mangas escuras até o cotovelo e os ANTEBRAÇOS ENROLADOS em faixas brancas e azuis;
  - o CINTO de couro (a bainha da espada e o escudo pequeno ficam em código: models/vigiliaProps.js → addFergusProps);
  - a CALÇA marrom-escura larga e as CANELAS ENROLADAS em branco e azul com os cordões azuis cruzados; os SAPATOS
    pretos baixos;
  - o MANTO PRETO com CAPUZ (caído nas costas, enrolado no pescoço), as FRANJAS na barra e na borda, o BROCHE de
    argola no ombro direito dele e o REMENDO XADREZ azul no ombro esquerdo; vai até a canela.
A Assombração de Fergus (a Transformação) é o MESMO modelo sem o manto (prop_cloak) e com o material trocado em código.
  exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("fergus")
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'fergus.glb'
random.seed(2201)

b = Builder(width=0.95, bulk=0.96, height=0.92)  # ~1,64 m, magro
sk = b.sk
H = sk.h
hz = sk['hips'].z
top = 1.55 * H

SKIN = '#f0c8aa'
M = {
    'skin': material('skin_fergus', SKIN, 0.75),
    'face': material('face_fergus', '#ffffff', 0.75),
    'torso': material('sleeve_fergus', '#3e4034', 0.9),
    'arm': material('sleeve_fergus', '#3e4034', 0.9),
    'hand': material('skin_fergus', SKIN, 0.75),
    'legs': material('pants_fergus', '#3a2c24', 0.92),
    'feet': material('shoe_fergus', '#1e1a18', 0.7),
}
tunic = material('tunic_fergus', '#ffffff', 0.9)       # a túnica com as barras (textura)
wrapm = material('wrap_fergus', '#ffffff', 0.95)       # as faixas brancas e azuis (textura)
lace = material('lace_fergus', '#4a7aa8', 0.8)         # os cordões azuis
leather = material('belt_fergus', '#4a3020', 0.6)
iron = material('iron_fergus', '#8a8a88', 0.4, metal=0.75)
cloakm = material('cloak_fergus', '#17161a', 0.95)     # o manto preto
cloak_in = material('cloak_in_fergus', '#24222a', 0.95)
plaid = material('plaid_fergus', '#25304a', 0.9)       # o remendo xadrez azul
trim = material('trim_fergus', '#6a2a2a', 0.85)        # a linha vermelha da borda do manto
hairm = material('hair_fergus', '#b8501e', 0.75)
feather = material('feather_fergus', '#3a8aa0', 0.6)   # as penas azul-esverdeadas do cinto
sole = material('sole_fergus', '#0e0c0a', 0.8)

PREVIEW = {'face_fergus': SKIN, 'tunic_fergus': '#3e4034', 'wrap_fergus': '#c8d0d8'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

TP = [(-0.11, 0.15), (0.0, 0.148), (0.17, 0.132), (0.36, 0.158), (0.47, 0.17), (0.57, 0.11), (0.63, 0.058)]
hc = b.body(M, TP, arm_r=(0.05, 0.045, 0.037), leg_r=(0.078, 0.06, 0.045), head_r=(0.13, 0.142, 0.156))
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))


def part(name):
    return next(o for o in b.parts if o.name == name)


def ring(center, d, r, n=16):
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u1 = d.cross(up).normalized()
    u2 = d.cross(u1).normalized()
    return [center + (u1 * math.cos(a) + u2 * math.sin(a)) * r for a in [j / n * TAU for j in range(n + 1)]]


# ================================================================ a TÚNICA do peito ao meio da coxa, a gola redonda (a
# barra azul do decote e a bege da bainha estão na textura), abrindo um pouco nas pernas
TU = [(-0.25, 0.185, 0.156), (-0.16, 0.176, 0.146), (-0.07, 0.166, 0.138), (0.02, 0.16, 0.132), (0.13, 0.152, 0.126),
      (0.24, 0.152, 0.122), (0.36, 0.172, 0.13), (0.46, 0.182, 0.138), (0.54, 0.162, 0.126), (0.6, 0.12, 0.1)]
rows = []
for dz, rx, ry in TU:
    gap = 0.05 * (-dz / 0.25) if dz < 0 else 0.0  # a saia da túnica se separa um pouco nas pernas pela frente
    rows.append(ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 36))
tu = b.add('tunic', shell_grid(rows, 0.008), tunic, region='torso', subdiv=1)
relief(tu, lambda p: 0.0024 * H * (ridge((p.z - hz) / H * 36 + n3(p, 8) * 2, 2) - 0.4))

# ================================================================ o CINTO de couro com a fivela e as PENAS azuis penduradas
rg = [(math.sin(a) * 0.168 * H, -math.cos(a) * 0.136 * H, hz + 0.03 * H) for a in [i / 32 * TAU for i in range(33)]]
b.add('belt', rod(rg, 0.016 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), leather, region='torso', subdiv=0)
b.add('buckle', box((0.0, -0.142 * H, hz + 0.03 * H), (0.036 * H, 0.012 * H, 0.03 * H), bevel=0.003), iron, region='torso', subdiv=0)
fe = []
for k in range(3):
    c = Vector(((0.1 + 0.018 * k) * H, -0.128 * H, hz + 0.02 * H))
    ln = (0.09 + 0.02 * (k % 2)) * H
    fe.append(rod([c, c + Vector((0.004 * H, -0.006 * H, -ln * 0.5)), c + Vector((0.008 * H * k, -0.004 * H, -ln))],
                  [0.003 * H, 0.011 * H, 0.002 * H], 5, flat=((lambda p: Vector((0, -1, 0))), 0.25)))
b.add('beltFeathers', merge(*fe), feather, region='torso', subdiv=0)

# ================================================================ os ANTEBRAÇOS ENROLADOS em faixas brancas e azuis
# (do cotovelo ao pulso, por cima da manga)
for side in ('L', 'R'):
    e, w = sk['e' + side], sk['hand' + side]
    b.add('armWrap' + side, rod([e.lerp(w, 0.02), e.lerp(w, 0.5), e.lerp(w, 0.95)], [0.045 * H, 0.042 * H, 0.036 * H], 10), wrapm, region='e' + side, subdiv=0)

# ================================================================ as CANELAS ENROLADAS (branco e azul) com os cordões
# azuis cruzados, a calça larga por cima do joelho e os SAPATOS pretos baixos
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    top_leg = Vector((k.x, k.y, hz - 0.06 * H))
    P = Sculpt()
    P.chain([top_leg, top_leg.lerp(k, 0.5), k + Vector((0, -0.006 * H, 0.0)), k.lerp(f, 0.3)], [0.088 * H, 0.09 * H, 0.084 * H, 0.066 * H], step=0.35)
    b.add('pantsPuff' + side, P.mesh(res=0.008, smooth=3, disp=lambda p: 0.004 * H * (ridge(p.z / H * 24 + n3(p, 6) * 2, 2) - 0.4), target=2400), M['legs'], region='leg' + side, subdiv=0)
    b.add('shinWrap' + side, rod([k.lerp(f, 0.3), k.lerp(f, 0.62), k.lerp(f, 0.92)], [0.066 * H, 0.06 * H, 0.052 * H], 10), wrapm, region='k' + side, subdiv=0)
    lc = []
    for i in range(4):  # os cordões azuis em X
        t0, t1 = 0.36 + i * 0.13, 0.36 + (i + 1) * 0.13
        c0, c1 = k.lerp(f, t0), k.lerp(f, t1)
        r0, r1 = (0.068 - 0.004 * i) * H, (0.064 - 0.004 * i) * H
        for s in (1, -1):
            lc.append(rod([c0 + Vector((s * r0 * 0.8, -r0 * 0.6, 0)), c1 + Vector((-s * r1 * 0.8, -r1 * 0.6, 0))], 0.0035 * H, 4))
    b.add('shinLace' + side, merge(*lc), lace, region='k' + side, subdiv=0)
    B = Sculpt()
    B.ell(f + Vector((0, -0.05 * H, 0.022 * H)), (0.045 * H, 0.1 * H, 0.03 * H))
    B.ell(f + Vector((0, -0.115 * H, 0.018 * H)), (0.038 * H, 0.048 * H, 0.022 * H))
    B.ell(f + Vector((0, 0.01 * H, 0.03 * H)), (0.044 * H, 0.048 * H, 0.036 * H))
    b.add('shoe' + side, B.mesh(res=0.007, smooth=3, target=900), M['feet'], region='k' + side, subdiv=0)
    b.add('shoeSole' + side, sole_part((f.x, f.y - 0.045 * H, f.z - 0.012 * H), (0.088 * H, 0.21 * H, 0.016 * H), bevel=0.006), sole, region='k' + side, subdiv=0)

# ================================================================ o MANTO PRETO dos ombros até a canela, aberto na frente,
# com o CAPUZ caído enrolado no pescoço, as FRANJAS na barra, o BROCHE de argola e o remendo XADREZ — tudo prop_cloak
# (a Assombração tira o manto)


def cape_pt(a, v, out=1.0):
    V0 = 0.22
    th = min(1.0, v / V0) * math.pi / 2
    side = abs(math.sin(a))
    kk = 0.55 + 0.45 * side
    dv = max(0.0, v - V0) / (1 - V0)
    rx = 0.115 * H + 0.21 * H * math.sin(th) * kk + dv * 0.14 * H
    ry = 0.105 * H + 0.09 * H * math.sin(th) + dv * 0.09 * H
    fold = 1 + 0.07 * min(1.0, v * 2.5) * (ridge(a * 4.5 + v * 1.2 + n3(Vector((a, v, 0)), 3)) - 0.4)
    hem = 0.025 * H * math.sin(a * 6) * max(0.0, v - 0.85) / 0.15
    z0 = top + 0.1 * H - 0.15 * H * (1 - math.cos(th)) * kk
    z = z0 - dv * (z0 - 0.36 * H) + hem  # até a canela
    return Vector((math.sin(a) * rx * fold * out / b.k_tx, -math.cos(a) * ry * fold * out / b.k_ty, z))


GAP = 0.09
VS = [0.22 * k / 8 for k in range(8)] + [0.22 + 0.78 * k / 18 for k in range(0, 19)]


def gap_at(v):
    return GAP + 0.035 * max(0.0, 1 - v * 3)


cape_rows = [[cape_pt((gap_at(v) + (1 - 2 * gap_at(v)) * j / 72) * TAU, v) for j in range(73)] for v in VS]


def cape_weights(p):
    side = 'L' if p.x > 0 else 'R'
    w_arm = smoothstep(0.15 * H, 0.3 * H, abs(p.x)) * smoothstep(top - 0.55 * H, top - 0.12 * H, p.z) * 0.5
    w_hip = smoothstep(hz + 0.12 * H, hz - 0.35 * H, p.z) * (1 - w_arm) * 0.75
    return {'s' + side: w_arm, 'hips': w_hip, 'sp': max(0.0, 1 - w_arm - w_hip)}


cape = b.add('prop_cloakBody', shell_grid(cape_rows, 0.008 * H), cloakm, region='torso', weight_fn=cape_weights, subdiv=0)
relief(cape, lambda p: 0.005 * H * (ridge(math.atan2(p.x, p.y) * 8 + n3(p, 9) * 1.5, 2) - 0.35) * smoothstep(top, top - 0.4 * H, p.z))
# o CAPUZ caído: um rolo grosso de pano em volta do pescoço, mais volumoso atrás
G = Sculpt()
hood = [cape_pt(a * TAU, 0.05, 1.0) + Vector((0, 0, 0.01 * H)) for a in [gap_at(0.05) + (1 - 2 * gap_at(0.05)) * i / 24 for i in range(25)]]
G.chain(hood, [0.034 * H + 0.03 * H * math.sin(math.pi * i / 24) ** 2 for i in range(25)], step=0.5)
b.add('prop_cloakHood', G.mesh(res=0.009, smooth=2, disp=lambda p: 0.004 * H * (ridge(p.z / H * 30 + n3(p, 10), 2) - 0.4), target=3500), cloak_in, region='torso', weight_fn=cape_weights, subdiv=0)
# as FRANJAS: na barra toda e descendo pelas duas bordas da frente
fr = []
for j in range(64):
    u = gap_at(1) + (1 - 2 * gap_at(1)) * (j + 0.5) / 64
    p0 = cape_pt(u * TAU, 0.985, 1.0)
    ln = (0.045 + 0.02 * random.random()) * H
    fr.append(rod([p0, p0 + Vector((random.uniform(-0.005, 0.005) * H, 0, -ln))], [0.006 * H, 0.003 * H], 4))
for s in (1, -1):
    for k in range(14):
        v = 0.3 + 0.68 * k / 13
        u = gap_at(v) if s > 0 else 1 - gap_at(v)
        p0 = cape_pt(u * TAU, v, 1.0)
        d = Vector((-s * 0.6, -0.6, -0.5)).normalized()
        fr.append(rod([p0, p0 + d * 0.035 * H], [0.005 * H, 0.0025 * H], 4))
b.add('prop_cloakFringe', merge(*fr), cloakm, region='torso', weight_fn=cape_weights, subdiv=0)
# a linha vermelha costurada na borda do ombro (a arte mostra o pesponto avermelhado)
b.add('prop_cloakTrim', rod([cape_pt(u * TAU, 0.24, 1.012) for u in [gap_at(0.24) + (1 - 2 * gap_at(0.24)) * i / 40 for i in range(41)]], 0.0035 * H, 4, caps=False), trim, region='torso', weight_fn=cape_weights, subdiv=0)
# o REMENDO XADREZ azul no ombro esquerdo dele (+x), por trás
pr = []
for v in [0.12 + 0.2 * k / 6 for k in range(7)]:
    pr.append([cape_pt(u * TAU, v, 1.015) for u in [0.3 + 0.12 * j / 6 for j in range(7)]])
b.add('prop_cloakPlaid', shell_grid(pr, 0.003 * H), plaid, region='torso', weight_fn=cape_weights, subdiv=0)
# o BROCHE de argola no ombro direito dele (−x), prendendo o manto
bc = cape_pt((1 - gap_at(0.12) - 0.02) * TAU, 0.12, 1.04)
b.add('prop_cloakBrooch', rod([bc + Vector((math.cos(a) * 0.024 * H, -0.004 * H, math.sin(a) * 0.024 * H)) for a in [j / 20 * TAU for j in range(21)]], 0.005 * H, 6, caps=False), iron, region='torso', weight_fn=cape_weights, subdiv=0)
b.add('prop_cloakPin', rod([bc + Vector((-0.03 * H, -0.006 * H, 0.012 * H)), bc + Vector((0.03 * H, -0.006 * H, -0.012 * H))], 0.0028 * H, 4), iron, region='torso', weight_fn=cape_weights, subdiv=0)
b.group('prop_cloak', 'prop_cloak')

# ================================================================ CABELO RUIVO CURTO e CACHEADO (método do char_bran.py:
# tudo nasce na superfície da cabeça). A calota colada, os cachinhos espalhados e mais volume no alto; o rosto livre.
_hd = part('head')
_dg = bpy.context.evaluated_depsgraph_get()
_bvh = BVHTree.FromObject(_hd, _dg)
_mw = _hd.matrix_world
_mwi = _mw.inverted()


def on_head(a, el, off):
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
    o = _mwi @ (HC + d * 0.6 * H)
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ -d).normalized())
    if hit[0] is None:
        return None
    return _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


def ringlet(S, top_, down, length, r_coil, r_tube, turns, phase=0.0):
    down = Vector(down).normalized()
    side = down.cross(Vector((0, 0, 1)))
    if side.length < 1e-4:
        side = Vector((1, 0, 0))
    side.normalize()
    fwd = side.cross(down).normalized()
    n = max(10, int(turns * 16))
    pts, rad = [], []
    for j in range(n + 1):
        t = j / n
        c = top_ + down * (length * t)
        ang = phase + t * turns * math.tau
        rc = r_coil * (1.0 - 0.35 * t)
        pts.append(c + side * (math.cos(ang) * rc) + fwd * (math.sin(ang) * rc))
        rad.append(r_tube * (1.0 - 0.45 * t))
    S.chain(pts, rad, step=0.5)


Hr = Sculpt()
for i in range(28):
    for el in [-0.3 + 1.85 * j / 9 for j in range(10)]:
        a = (i / 28 - 0.5) * TAU
        if math.cos(a) > 0.45 and el < 0.6:
            continue  # testa e rosto
        if math.cos(a) > 0.05 and el < 0.0:
            continue  # as bochechas e as orelhas pela frente
        q = on_head(a, el, (0.022 if el > 0.3 else 0.016) * H)
        if q:
            Hr.ell(q, (0.03 * H, 0.03 * H, 0.026 * H))
# os CACHINHOS: espirais curtas apontando para fora, mais compridas no alto (o volume do topo) e na franja
for i in range(70):
    a = random.uniform(-math.pi, math.pi)
    el = random.uniform(-0.1, 1.45)
    if math.cos(a) > 0.45 and el < 0.62:
        continue
    q = on_head(a, el, 0.034 * H)
    if q:
        d = (q - HC).normalized()
        ln = (0.02 + 0.016 * max(0.0, el)) * H
        ringlet(Hr, q, d * 0.6 + Vector((0, 0, -0.6)), ln, 0.006 * H, 0.0135 * H, 1.0, phase=i)
# a franja de cachos curtos caindo na testa
for k in range(7):
    a = (k / 6 - 0.5) * 1.1
    q = on_head(a, 0.74 + 0.04 * math.cos(k), 0.026 * H)
    if q:
        ringlet(Hr, q, (a * 0.3, -0.6, -0.7), 0.035 * H, 0.006 * H, 0.014 * H, 1.1, phase=k * 1.9)
Hr.ell(Vh(0, -0.17, -0.06), (0.1 * H, 0.08 * H, 0.13 * H), neg=True)  # o rosto livre


def curls(p):
    return 0.0022 * H * (n3(p, 70) + 0.5 * n3(p, 140))


b.add('prop_hairCurls', Hr.mesh(res=0.0052, smooth=1, disp=curls, target=9000), hairm, region='head', subdiv=0)
b.group('prop_hair', 'prop_hair')

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'fergus.blend'), check_existing=False)
