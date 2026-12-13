"""
JASER — public/models/jaser.glb (Culto do Medo; Enigma do Medo, O DESASSOMBRADO). Técnica da Mia (sculpt_lib) com as
peças de pano do ordo_lib (a saia longa do sobretudo e a gola redonda). Referência: a wiki "Jaser Strach" (Aparência) e
o retrato de diálogo do Jaser adulto (Rina):
  - homem branco e MAGRO de ~1,65 m; os olhos COMPLETAMENTE VERDES, sem pupila; a CICATRIZ no símbolo do Medo do lado
    direito do rosto (textura face_jaser);
  - o cabelo PRETO de corte ASSIMÉTRICO: o lado esquerdo mais longo, a MECHA BRANCA do lado direito (junto da orelha);
  - DESCALÇO; o SOBRETUDO todo PRETO com alguns botões, a calça preta e o LENÇO DE FREIRA em volta do pescoço (no retrato:
    a gola alta branca e a gola redonda creme por cima dos ombros).
Curiosidade da wiki: uma das referências da roupa foi a Crona de Soul Eater.
REMODEL v6.0.0 (dono, 2026-12-06: "Mia e Jaser precisam de um remodel mais fiel ao cânone"), pela ARTE CONCEITUAL oficial
do Jaser adulto (Carolina Sá, Enigma do Medo): a TÚNICA PRETA justa, fechada, com o DECOTE REDONDO debruado de BRANCO e a
GOLA ALTA BRANCA por baixo; TRÊS BOTÕES BRANCOS em DIAGONAL do peito (lado esquerdo dele) até o meio da cintura; os
PUNHOS LARGOS BRANCOS virados com um botão AMARELO; da cintura para baixo a túnica abre em ABAS COMPRIDAS de barra em
PONTAS RASGADAS até a canela; a calça preta curta, rasgada no meio da canela; descalço. A Espada e as correntes do Medo são montadas em código (models/jaserProps.js).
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
    'legs': skin,  # a canela aparece: a calça curta (pants_jaser) é peça própria
    'feet': skin,  # descalço
}
pants = material('pants_jaser', '#141318', 0.9)  # a calça preta curta
coat = material('coat_jaser', '#1a181e', 0.85)
coat_in = material('coat_jaser_in', '#0e0d11', 0.9)
cream = material('veil_jaser', '#ece4d2', 0.85)  # o lenço de freira
cream_dk = material('veil_jaser_dk', '#cfc4ae', 0.9)
button = material('button_jaser', '#f2efe8', 0.4)  # os botões BRANCOS (arte conceitual)
gold = material('cuffbtn_jaser', '#e8c040', 0.35, metal=0.6)  # o botão amarelo do punho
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


# ================================================================ a TÚNICA PRETA (fechada, justa)
JK = [(-0.02, 0.168, 0.128, 0.0), (0.1, 0.158, 0.12, 0.0), (0.22, 0.16, 0.12, 0.0), (0.36, 0.184, 0.134, 0.0),
      (0.46, 0.194, 0.14, 0.0), (0.54, 0.174, 0.128, 0.0), (0.6, 0.12, 0.098, 0.0)]
rows = [ring_pts(hz + dz * H, rx * H, ry * H, 0.0, TAU, 34) for dz, rx, ry, gap in JK]
jk = b.add('coat', shell_grid(rows, 0.008), coat, region='torso', subdiv=1)
relief(jk, lambda p: 0.002 * H * (ridge((p.z - hz) / H * 40 + n3(p, 9) * 2, 2) - 0.4) * (1 if p.z < hz + 0.3 * H else 0.4))


def lerp_table(tab, x):
    if x <= tab[0][0]:
        return tab[0][1]
    for (x0, y0), (x1, y1) in zip(tab, tab[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return tab[-1][1]


def on_coat(x, dz, out=0.006):
    """um ponto na frente da túnica: x em frações de H (+ = lado esquerdo dele), dz acima do quadril"""
    rx = lerp_table([(d, r) for d, r, _, _ in JK], dz) * H
    ry = lerp_table([(d, r) for d, _, r, _ in JK], dz) * H
    a = math.asin(max(-0.95, min(0.95, x * H / rx)))
    return Vector((math.sin(a) * (rx + out * H), -math.cos(a) * (ry + out * H), hz + dz * H))


# o TRANSPASSE em diagonal: a borda da aba de cima, do decote (lado esquerdo dele) até o meio da cintura
diag = [on_coat(0.075 - 0.075 * t, 0.53 - 0.47 * t, 0.007) for t in [i / 10 for i in range(11)]]
b.add('coatEdge', rod(diag, 0.0065 * H, 6, flat=(outward((0, 0)), 0.45)), coat_in, region='torso', subdiv=0)
# os TRÊS BOTÕES BRANCOS em diagonal, ao lado da borda
btn = []
for t in (0.18, 0.48, 0.78):
    p = on_coat(0.075 - 0.075 * t + 0.03, 0.53 - 0.47 * t, 0.012)
    btn.append(ellipsoid(tuple(p), (0.013 * H, 0.006 * H, 0.013 * H), 10, 6))
b.add('coatButtons', merge(*btn), button, region='torso', subdiv=0)

# as ABAS da túnica: da cintura até a canela, abertas na frente, com a barra em PONTAS RASGADAS (grid próprio)
from ordo_lib import grid as ogrid
SK_LEN, SK_R0, SK_FL, SK_GAP = 0.52, 0.182, 0.11, 0.1


def skirt_pt(u, v, out=1.0):
    a = (u - 0.5) * TAU * (1 - SK_GAP) + math.pi
    # as pontas: um zigue-zague irregular na barra (mais fundo nas abas de trás)
    zig = abs(((u * 11 + 0.5 * math.sin(u * 37)) % 1.0) - 0.5) * 2
    back = 0.6 + 0.4 * math.cos(a - math.pi) * -1
    tip = (0.09 * zig * (0.7 + 0.3 * back)) * v ** 3
    z = hz + 0.02 * H - v * SK_LEN * H - tip * H
    r = SK_R0 * H + v * SK_FL * H
    return Vector((math.sin(a) * r * 1.04 * out, -math.cos(a) * r * 0.84 * out, z))


wf = O.hang_w(hz + 0.02 * H)
b.add('skirt', ogrid(skirt_pt, 44, 12), coat, region='body', weight_fn=wf, subdiv=0)
b.add('skirt_in', ogrid(lambda u, v: skirt_pt(u, v, 0.985), 44, 12, flip=True), coat_in, region='body', weight_fn=wf, subdiv=0)
relief(part('skirt'), lambda p: 0.004 * H * (ridge(math.atan2(p.x, p.y) * 7 + n3(p, 8), 2) - 0.4) * smoothstep(hz, hz - 0.3 * H, p.z))

# as MANGAS justas, com os PUNHOS LARGOS BRANCOS virados e o botão amarelo
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.7)
    S = Sculpt()
    S.ell(s_ + Vector((0, 0, -0.002 * H)), (0.054 * H, 0.054 * H, 0.054 * H))
    S.chain([s_ + Vector((0, 0, 0.0)), s_.lerp(e, 0.5), e, e.lerp(end, 0.5), end], [0.052 * H, 0.048 * H, 0.046 * H, 0.043 * H, 0.042 * H], step=0.4)
    ax = (h - s_).normalized()
    fold = lambda p, a=s_, ax=ax: 0.0022 * H * (ridge((p - a).dot(ax) / H * 60 + n3(p, 14) * 2, 2) - 0.4)
    b.add('sleeve' + side, S.mesh(res=0.007, smooth=3, disp=fold, target=1100), coat, region='arm' + side, subdiv=0)
    d = (h - e).normalized()
    c0, c1 = end - d * 0.01 * H, end + d * 0.075 * H
    b.add('cuff' + side, tube(limb_rings(c0, c1, 0.05 * H, 0.062 * H, n=2), 16), cream, region='e' + side, subdiv=0)
    b.add('cuffIn' + side, tube(limb_rings(c1 - d * 0.004 * H, c0 + d * 0.01 * H, 0.057 * H, 0.046 * H, n=1), 16), coat_in, region='e' + side, subdiv=0)
    sgn = 1 if s_.x > 0 else -1
    bp = c0.lerp(c1, 0.55) + Vector((sgn * 0.058 * H, -0.01 * H, 0))
    b.add('cuffBtn' + side, ellipsoid(tuple(bp), (0.006 * H, 0.011 * H, 0.011 * H), 8, 5), gold, region='e' + side, subdiv=0)

# ================================================================ a GOLA ALTA BRANCA e o DECOTE REDONDO debruado de branco
O.scarf(cream, thick=0.55, tail=False)
neckline = [Vector((math.sin(a) * 0.118 * H, -math.cos(a) * 0.098 * H, hz + (0.585 - 0.05 * max(0.0, math.cos(a)) ** 2) * H)) for a in [-math.pi + TAU * i / 32 for i in range(33)]]
b.add('necklineTrim', rod(neckline, 0.008 * H, 6, caps=False), cream, region='torso', subdiv=0)
# o peito branco aparecendo dentro do decote (a blusa de baixo)
bib = Sculpt()
bib.ell(Vector((0, -0.088 * H, hz + 0.56 * H)), (0.075 * H, 0.03 * H, 0.04 * H))
b.add('bib', bib.mesh(res=0.005, smooth=2, target=300), cream, region='torso', subdiv=0)

# ================================================================ a CALÇA PRETA CURTA, rasgada no meio da canela
Hp = Sculpt()
Hp.ell(Vector((0, 0.0, hz - 0.02 * H)), (0.155 * H, 0.118 * H, 0.1 * H))
Hp.ell(Vector((0, 0.012 * H, hz - 0.06 * H)), (0.142 * H, 0.1 * H, 0.08 * H))
b.add('pantsHip', Hp.mesh(res=0.011, smooth=3, disp=lambda p: 0.0015 * H * n3(p, 14), target=800), pants, region='body', weight_fn=lambda p: body_weights(sk, p), subdiv=0)
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.09 * H)), l.lerp(k, 0.5), k + Vector((0, -0.003 * H, 0)), k.lerp(f, 0.4), k.lerp(f, 0.6)],
            [0.084 * H, 0.072 * H, 0.062 * H, 0.057 * H, 0.058 * H], step=0.45)
    c2 = (l.x, l.y)
    fold = lambda p, c=c2, kz=k.z: 0.0026 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 4 + p.z / H * 30 + n3(p, 16), 2) - 0.35)
    b.add('pants' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1300), pants, region='leg' + side, subdiv=0)
    # a barra rasgada: tiras de pano em ponta caindo do fim da calça
    c = k.lerp(f, 0.6)
    rag = []
    for i in range(9):
        a = i / 9 * TAU + 0.3 * math.sin(i * 2.3)
        p0 = c + Vector((math.sin(a) * 0.056 * H, math.cos(a) * 0.056 * H, 0.004 * H))
        ln = (0.03 + 0.03 * ((i * 7) % 3) / 2) * H
        rag.append(rod([p0, p0 + Vector((math.sin(a) * 0.004 * H, math.cos(a) * 0.004 * H, -ln))], [0.012 * H, 0.002 * H], 4))
    b.add('pantsRag' + side, merge(*rag), pants, region='k' + side, subdiv=0)
    # o PÉ DESCALÇO (o do Kian, mais fino): o peito do pé e os dedos
    b.add('foot' + side, merge(ellipsoid((f.x, f.y - 0.06 * H, f.z + 0.02 * H), (0.05 * H, 0.125 * H, 0.038 * H), 14, 8),
                               ellipsoid((f.x, f.y + 0.035 * H, f.z + 0.03 * H), (0.04 * H, 0.048 * H, 0.048 * H), 10, 8)), skin, region='foot' + side, subdiv=0)
    toes = [ellipsoid((f.x + (i - 2) * 0.017 * H - (0.004 * H if i == 0 else 0), f.y - 0.17 * H + abs(i - 0.5) * 0.008 * H, f.z + 0.012 * H),
                      ((0.012 if i == 0 else 0.0088) * H, 0.015 * H, 0.0095 * H), 6, 4) for i in range(5)]
    b.add('toes' + side, merge(*toes), skin, region='foot' + side, subdiv=0)
    # as canelas aparecendo (a perna de pele embaixo da calça já existe no corpo base)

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
        # v6.8: as pontas ABREM para fora (o cabelo espetado e bagunçado do retrato), menos no lado longo
        r = 1.13 + 0.12 * math.sin(t * math.pi) + (0.36 if left else 0.58) * t ** 2 * lift
        pts.append(hp(ph, th, r))
        rad.append((0.03 - 0.028 * t ** 1.2) * H)
    if front > 0.7:
        for k in range(3, n + 1):
            pts[k] = pts[k] + Vector((0.006 * H * (k - 2) / 4, -0.02 * H * (k - 2) / 4, 0))
    piece = rod(pts, rad, 6, flat=(lambda p: (p - HC).normalized(), 0.65))
    (streak if white_side else strands).append(piece)
# o topo espetado e bagunçado (v6.8: o dobro de pontas, mais compridas e abrindo para todos os lados, como no retrato
# de diálogo e na arte conceitual — antes o alto lia como um corte de cuia)
for i in range(56):
    phi = random.uniform(-math.pi, math.pi)
    p0 = hp(phi, random.uniform(0.1, 0.85), 1.08)
    nn = (p0 - HC).normalized()
    tip = p0 + (nn * 1.0 + Vector((random.uniform(-0.35, 0.35), 0.35, 0.15))).normalized() * random.uniform(0.05, 0.1) * H
    strands.append(rod([p0, p0.lerp(tip, 0.5), tip], [0.026 * H, 0.016 * H, 0.002 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.6)))
# garante a mecha branca bem visível: 5 mechas largas do lado direito, por cima da orelha
# (v6.8: mais à frente e abrindo para fora, para aparecer também de frente, como no retrato)
for j in range(6):
    phi = -1.12 - j * 0.09
    pts = [hp(phi, 0.4 + j * 0.03, 1.3), hp(phi - 0.05, 0.8, 1.42), hp(phi - 0.08, 1.1, 1.56), hp(phi - 0.12, 1.34, 1.74)]
    streak.append(rod(pts, [0.03 * H, 0.027 * H, 0.017 * H, 0.002 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.65)))
b.add('hair_strands', merge(*strands), hairm, region='head', subdiv=0)
b.add('hair_streak', merge(*streak), white, region='head', subdiv=0)

# ================================================================ ORELHAS PONTUDAS (v6.8; retrato de diálogo do Jaser adulto)
for s in (1, -1):
    base = Vector((s * 0.132 * H, 0.004 * H, hc.z + 0.012 * H))
    E = Sculpt()
    E.chain([base, base + Vector((s * 0.016 * H, 0.02 * H, 0.04 * H)), base + Vector((s * 0.03 * H, 0.036 * H, 0.072 * H))], [0.018 * H, 0.012 * H, 0.003 * H], step=0.5)
    b.add(f'eartip_{"L" if s > 0 else "R"}', E.mesh(res=0.004, smooth=2, target=300), M['skin'], region='head', subdiv=0)

import sculpt_lib
sculpt_lib.hair_pass(b.parts, ['hair_jaser'], H, (HC.x, HC.y, HC.z))
sculpt_lib.cloth_pass(b.parts, ['coat_jaser', 'pants_jaser'], H)
b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'jaser.blend'), check_existing=False)
