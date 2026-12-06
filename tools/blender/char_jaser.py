"""
JASER — public/models/jaser.glb (Culto do Medo; Enigma do Medo, O DESASSOMBRADO). Técnica da Mia (sculpt_lib) com as
peças de pano do ordo_lib (a saia longa do sobretudo e a gola redonda). Referência: a wiki "Jaser Strach" (Aparência) e
o retrato de diálogo do Jaser adulto (Rina):
  - homem branco e MAGRO de ~1,65 m; os olhos COMPLETAMENTE VERDES, sem pupila; a CICATRIZ no símbolo do Medo do lado
    direito do rosto (textura face_jaser);
  - o cabelo PRETO de corte ASSIMÉTRICO: o lado esquerdo mais longo, a MECHA BRANCA do lado direito (junto da orelha);
  - DESCALÇO; o SOBRETUDO todo PRETO com alguns botões, a calça preta e o LENÇO DE FREIRA em volta do pescoço (no retrato:
    a gola alta branca e a gola redonda creme por cima dos ombros).
Curiosidade da wiki: uma das referências da roupa foi a Crona de Soul Eater — daí PROPOSTA a saia do sobretudo longa e
aberta embaixo e as mangas largas no punho. A Espada e as correntes do Medo são montadas em código (models/jaserProps.js).
  node tools/blender/build.mjs jaser   → public/models/jaser.glb (+ tools/blender/fonte/jaser.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from ordo_lib import Ordo
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'jaser.glb'
random.seed(1988)

b = Builder(width=0.88, bulk=0.78, height=0.92)  # 1,65 m e magro
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_jaser', '#ecd0bc', 0.75)
M = {
    'skin': skin,
    'face': material('face_jaser', '#ffffff', 0.75),  # os olhos todos verdes e a cicatriz do Medo (textura)
    'torso': material('shirt_jaser', '#16151a', 0.9),
    'arm': skin,
    'hand': skin,
    'legs': material('pants_jaser', '#141318', 0.9),  # a calça preta
    'feet': skin,  # descalço
}
coat = material('coat_jaser', '#1a181e', 0.85)
coat_in = material('coat_jaser_in', '#0e0d11', 0.9)
cream = material('veil_jaser', '#ece4d2', 0.85)  # o lenço de freira
cream_dk = material('veil_jaser_dk', '#cfc4ae', 0.9)
button = material('button_jaser', '#55525c', 0.4, metal=0.5)
hairm = material('hair_jaser', '#121014', 0.6)
white = material('hair_streak_jaser', '#eeeae4', 0.55)

PREVIEW = {'face_jaser': '#ecd0bc'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

hc = b.body(M, [(-0.11, 0.148), (0.0, 0.146), (0.17, 0.13), (0.36, 0.168), (0.47, 0.186), (0.57, 0.104), (0.63, 0.06)],
            arm_r=(0.05, 0.042, 0.035), leg_r=(0.075, 0.058, 0.045), head_r=(0.132, 0.142, 0.158), neck_r=0.048)
O = Ordo(b, hc, head_r=(0.132, 0.142, 0.158))
top = O.top


def part(name):
    return next(o for o in b.parts if o.name == name)


# ================================================================ o SOBRETUDO PRETO (fechado, com os botões)
JK = [(-0.02, 0.172, 0.13, 0.05), (0.1, 0.164, 0.124, 0.05), (0.22, 0.166, 0.124, 0.05), (0.36, 0.19, 0.138, 0.05),
      (0.46, 0.2, 0.145, 0.05), (0.54, 0.178, 0.13, 0.06), (0.6, 0.12, 0.098, 0.1)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, gap, TAU - gap, 32) for dz, rx, ry, gap in JK]
jk = b.add('coat', shell_grid(rows, 0.008), coat, region='torso', subdiv=1)
relief(jk, lambda p: 0.0022 * H * (ridge((p.z - hz) / H * 40 + n3(p, 9) * 2, 2) - 0.4) * (1 if p.z < hz + 0.3 * H else 0.4))
# a borda da frente (o transpasse do lado esquerdo dele por cima)
edge = []
for dz, rx, ry, gap in JK:
    a = gap
    edge.append(Vector((math.sin(a) * (rx + 0.004) * H + 0.006 * H, -math.cos(a) * (ry + 0.004) * H, hz + dz * H)))
b.add('coatEdge', rod(edge, 0.008 * H, 6, flat=(outward((0, 0)), 0.4)), coat, region='torso', subdiv=0)
# os BOTÕES: uma fileira do lado esquerdo dele (+x), como no retrato
btn = []
for i, dz in enumerate((0.1, 0.2, 0.3, 0.4, 0.5)):
    rx = 0.17 if dz < 0.3 else 0.19
    a = 0.32
    p = Vector((math.sin(a) * (rx + 0.008) * H, -math.cos(a) * (0.13 + 0.012 * (dz > 0.3)) * H - 0.012 * H, hz + dz * H))
    btn.append(ellipsoid(tuple(p), (0.011 * H, 0.006 * H, 0.011 * H), 8, 5))
b.add('coatButtons', merge(*btn), button, region='torso', subdiv=0)
# a SAIA do sobretudo: longa até a canela, larga embaixo e aberta na frente (PROPOSTA pela referência da Crona)
O.skirt(coat, coat_in, length=0.56, r0=0.19, flare=0.15, gap=0.09, z0=0.02, nu=36)
relief(part('skirt'), lambda p: 0.004 * H * (ridge(math.atan2(p.x, p.y) * 7 + n3(p, 8), 2) - 0.4) * smoothstep(hz, hz - 0.3 * H, p.z))
# o cinto de pano (a cintura marcada do sobretudo)
belt = [(math.sin(a) * 0.176 * H, -math.cos(a) * 0.134 * H, hz + 0.03 * H) for a in [i / 30 * TAU for i in range(31)]]
b.add('coatBelt', rod(belt, 0.014 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), coat_in, region='torso', subdiv=0)

# as MANGAS compridas, que alargam no punho
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.82)
    S = Sculpt()
    S.chain([s_ + Vector((0, 0, 0.006 * H)), s_.lerp(e, 0.5), e, e.lerp(end, 0.5), end], [0.058 * H, 0.054 * H, 0.052 * H, 0.056 * H, 0.064 * H], step=0.4)
    ax = (h - s_).normalized()
    fold = lambda p, a=s_, ax=ax: 0.0035 * H * (ridge((p - a).dot(ax) / H * 55 + n3(p, 14) * 2, 2) - 0.4)
    b.add('sleeve' + side, S.mesh(res=0.007, smooth=3, disp=fold, target=1100), coat, region='arm' + side, subdiv=0)

# ================================================================ o LENÇO DE FREIRA: a gola alta branca e a gola redonda
O.scarf(cream, thick=0.75, tail=False)
O.cape(cream, cream_dk, length=0.085, gap=0.0, w0=0.205, d0=0.15, spread=0.06, name='nunCollar', nu=36, nv=6)

# ================================================================ a CALÇA PRETA (aparece embaixo do sobretudo)
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.07 * H)), l.lerp(k, 0.5), k + Vector((0, -0.003 * H, 0)), k.lerp(f, 0.5), k.lerp(f, 0.88)],
            [0.068 * H, 0.058 * H, 0.05 * H, 0.048 * H, 0.05 * H], step=0.45)
    c2 = (l.x, l.y)
    fold = lambda p, c=c2, kz=k.z: 0.0026 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 4 + p.z / H * 30 + n3(p, 16), 2) - 0.35)
    b.add('pants' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1300), M['legs'], region='leg' + side, subdiv=0)
    # o PÉ DESCALÇO (o do Kian, mais fino): o peito do pé e os dedos
    b.add('foot' + side, merge(ellipsoid((f.x, f.y - 0.06 * H, f.z + 0.02 * H), (0.05 * H, 0.125 * H, 0.038 * H), 14, 8),
                               ellipsoid((f.x, f.y + 0.035 * H, f.z + 0.03 * H), (0.04 * H, 0.048 * H, 0.048 * H), 10, 8)), skin, region='foot' + side, subdiv=0)
    toes = [ellipsoid((f.x + (i - 2) * 0.017 * H - (0.004 * H if i == 0 else 0), f.y - 0.17 * H + abs(i - 0.5) * 0.008 * H, f.z + 0.012 * H),
                      ((0.012 if i == 0 else 0.0088) * H, 0.015 * H, 0.0095 * H), 6, 4) for i in range(5)]
    b.add('toes' + side, merge(*toes), skin, region='foot' + side, subdiv=0)

# ================================================================ o CABELO PRETO assimétrico (método do Guizo)
HR = (0.132 * H, 0.142 * H, 0.158 * H)
HC = Vector((hc.x, hc.y + 0.004, hc.z + 0.012))


def hp(phi, th, r=1.0):
    """phi = 0 na frente, + = lado ESQUERDO dele (+x); th = 0 no alto"""
    return HC + Vector((math.sin(th) * math.sin(phi) * HR[0] * r, -math.sin(th) * math.cos(phi) * HR[1] * r, math.cos(th) * HR[2] * r))


b.add('hair_cap', hair_cap((HC.x, HC.y, HC.z), (HR[0] * 1.05, HR[1] * 1.04, HR[2] * 1.0), front=0.27, side=0.6, back=0.74), hairm, region='head')
strands, streak = [], []
for i in range(150):
    phi = random.uniform(-math.pi, math.pi)
    front = math.cos(phi)
    th0 = random.uniform(0.02, 0.45)
    left = phi > 0.3 and front < 0.93  # o lado esquerdo dele, o mais longo
    white_side = -1.75 < phi < -1.3  # a mecha branca, do lado direito junto da orelha
    if front > 0.7:
        th1 = 1.05 + random.uniform(-0.12, 0.15)  # a franja bagunçada até a sobrancelha
    elif left:
        th1 = 2.0 + random.uniform(-0.15, 0.12)  # o lado esquerdo cai até o queixo
    elif phi < -0.45 and front > -0.4:
        th1 = 1.22 + random.uniform(-0.12, 0.08)  # o lado direito, curto
    else:
        th1 = 1.5 + random.uniform(-0.15, 0.08)  # a nuca
    lift = random.uniform(0.3, 1.0) * (0.5 if left else 1.0)
    n = 6
    pts, rad = [], []
    for k in range(n + 1):
        t = k / n
        th = th0 + (th1 - th0) * t
        ph = phi + 0.14 * math.sin(i * 1.7) * t
        r = 1.13 + 0.12 * math.sin(t * math.pi) + 0.36 * t ** 2 * lift
        pts.append(hp(ph, th, r))
        rad.append((0.03 - 0.028 * t ** 1.2) * H)
    if front > 0.7:
        for k in range(3, n + 1):
            pts[k] = pts[k] + Vector((0.006 * H * (k - 2) / 4, -0.02 * H * (k - 2) / 4, 0))
    piece = rod(pts, rad, 6, flat=(lambda p: (p - HC).normalized(), 0.65))
    (streak if white_side else strands).append(piece)
# o topo espetado e bagunçado
for i in range(24):
    phi = random.uniform(-math.pi, math.pi)
    p0 = hp(phi, random.uniform(0.15, 0.6), 1.08)
    nn = (p0 - HC).normalized()
    tip = p0 + (nn * 0.9 + Vector((random.uniform(-0.4, 0.4), 0.6, 0.1))).normalized() * random.uniform(0.04, 0.075) * H
    strands.append(rod([p0, p0.lerp(tip, 0.5), tip], [0.026 * H, 0.016 * H, 0.002 * H], 6))
# garante a mecha branca bem visível: 5 mechas largas do lado direito, por cima da orelha
for j in range(5):
    phi = -1.3 - j * 0.09
    pts = [hp(phi, 0.4 + j * 0.03, 1.24), hp(phi - 0.05, 0.8, 1.28), hp(phi - 0.08, 1.1, 1.32), hp(phi - 0.1, 1.36, 1.4)]
    streak.append(rod(pts, [0.03 * H, 0.027 * H, 0.017 * H, 0.002 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.65)))
b.add('hair_strands', merge(*strands), hairm, region='head', subdiv=0)
b.add('hair_streak', merge(*streak), white, region='head', subdiv=0)

import sculpt_lib
sculpt_lib.hair_pass(b.parts, ['hair_jaser'], H, (HC.x, HC.y, HC.z))
b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'jaser.blend'), check_existing=False)
