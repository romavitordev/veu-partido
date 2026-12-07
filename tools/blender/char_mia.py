"""
MIA — public/models/mia.glb (Ordo Realitas; protagonista de Enigma do Medo, com o cão LUPI). Técnica da Carina/Nubi
(sculpt_lib). Referência: a wiki "Mia" (aparência de Desconjuração e Calamidade + o que mudou em Enigma do Medo):
  - mulher de 1,65 m, olhos castanho-escuros, CABELO RUIVO preso num RABO DE CAVALO ALTO;
  - REGATA BRANCA por baixo de uma BLUSA ACINZENTADA com DETALHES EM AMARELO, CALÇA JEANS PRETA e TÊNIS AMARELOS;
  - depois do Outro Final de Enigma do Medo, as DUAS MECHAS BRANCAS do lado direito do cabelo (uma para o lado, por
    baixo de outra mais longa que aponta para baixo).
REMODEL v6.0.0 (dono, 2026-12-06: "Mia e Jaser precisam de um remodel mais fiel ao cânone"), pela arte oficial do
Enigma do Medo (o corpo inteiro com a lanterna e a pistola, o retrato de diálogo da Rina e o Outro Final): a blusa é uma
JAQUETA-MOLETOM AZUL-MARINHO justa, aberta, com VIVO AMARELO no zíper, na boca do capuz e nos punhos; a regata/blusa
CINZA; o jeans AZUL-ESCURO com cinto e a barra franzida no tornozelo; o TÊNIS DE CANO ALTO cinza-azulado com mostarda;
o cabelo castanho-avermelhado em MECHAS puxadas para um rabo alto bagunçado, com a franja caindo de lado. A Espada Sombria, a Lanterna de Luz Paranormal e o Rádio do Déjà Vu são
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
    'torso': material('tank_mia', '#8e9096', 0.9),  # a blusa cinza (na arte do EDM; a wiki fala em regata branca)
    'arm': material('skin_mia', '#f0cdb4', 0.75),
    'hand': material('skin_mia', '#f0cdb4', 0.75),
    'legs': material('jeans_mia', '#2a3656', 0.9),  # o jeans azul-escuro (arte do EDM)
    'feet': material('sneaker_mia', '#66708a', 0.7),  # o tênis de cano alto cinza-azulado
}
grey = material('hoodie_mia', '#1f2a44', 0.88)  # a jaqueta azul-marinho (o nome ficou: o cloth_pass procura 'hoodie_mia')
grey_dk = material('hoodie_mia_dk', '#161e32', 0.9)
yellow = material('trim_mia', '#e8b02a', 0.6)
mustard = material('sneaker_mia_mustard', '#c99a32', 0.65)
seam = material('seam_mia', '#5a6a8e', 0.8)
sole = material('sole_mia', '#f4f2ec', 0.8)
hairm = material('hair_mia', '#8a2c1c', 0.55)  # castanho-avermelhado (arte do EDM)
white = material('hair_streak_mia', '#f4f2ee', 0.55)
beltm = material('belt_mia', '#141416', 0.6)
silver = material('silver_mia', '#b8b8c0', 0.3, metal=0.9)

PREVIEW = {'face_mia': '#f0cdb4'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

hc = b.body(M, [(-0.11, 0.152), (0.0, 0.152), (0.17, 0.132), (0.36, 0.178), (0.47, 0.19), (0.57, 0.105), (0.63, 0.062)],
            arm_r=(0.044, 0.038, 0.033), leg_r=(0.08, 0.062, 0.048), head_r=(0.13, 0.14, 0.154), neck_r=0.05)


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
# o CAPUZ caído nas costas: um saco de pano largo atrás do pescoço, com a boca debruada de AMARELO (arte do EDM)
Hd = Sculpt()
for k in range(7):
    a = (k - 3) * 0.34
    Hd.ell(Vector((math.sin(a) * 0.105 * H, 0.105 * H + math.cos(a) * 0.035 * H, 1.52 * H - abs(k - 3) * 0.014 * H)), (0.05 * H, 0.036 * H, 0.05 * H))
Hd.ell(Vector((0, 0.14 * H, 1.45 * H)), (0.095 * H, 0.034 * H, 0.075 * H))
Hd.ell(Vector((0, 0.15 * H, 1.39 * H)), (0.07 * H, 0.028 * H, 0.05 * H))
b.add('hood', Hd.mesh(res=0.006, smooth=3, disp=lambda p: 0.0022 * H * (ridge(p.x / H * 50 + n3(p, 12), 2) - 0.4), target=1200), grey_dk, region='torso', subdiv=0)
lip = [Vector((math.sin(a) * 0.118 * H, 0.098 * H + math.cos(a) * 0.04 * H, 1.545 * H - abs(a) * 0.035 * H)) for a in [(-1.25 + 2.5 * i / 14) for i in range(15)]]
b.add('hoodLip', rod(lip, 0.007 * H, 6), yellow, region='torso', subdiv=0)
gola = [ring_pts(hz + (0.6 + k * 0.05) * H, (0.1 - k * 0.022) * H, (0.09 - k * 0.02) * H, 0.75, TAU - 0.75, 20) for k in range(3)]  # a gola sobe em volta do pescoço
b.add('hoodieCollar', shell_grid(gola, 0.007), grey, region='neck', subdiv=1)

# as MANGAS justas até o pulso (nada de manga estufada), o punho escuro com o vivo AMARELO
for side in ('L', 'R'):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    end = e.lerp(h, 0.84)
    S = Sculpt()
    S.ell(s_ + Vector((0, 0, -0.002 * H)), (0.05 * H, 0.05 * H, 0.054 * H))  # o ombro da jaqueta (cobre a junta)
    S.chain([s_ + Vector((0, 0, -0.012 * H)), s_.lerp(e, 0.5), e, e.lerp(end, 0.5), end], [0.046 * H, 0.045 * H, 0.043 * H, 0.04 * H, 0.037 * H], step=0.4)
    ax = (h - s_).normalized()
    # as dobras amontoadas no cotovelo e perto do punho (a manga puxada)
    fold = lambda p, a=s_, ax=ax, e=e, end=end: 0.0018 * H * (ridge((p - a).dot(ax) / H * 80 + n3(p, 14) * 2, 2) - 0.4) * (1.8 if (p - e).length < 0.06 * H or (p - end).length < 0.05 * H else 0.7)
    b.add('sleeve' + side, S.mesh(res=0.006, smooth=3, disp=fold, target=1300), grey, region='arm' + side, subdiv=0)
    d = (h - e).normalized()
    b.add('sleeveCuff' + side, tube(limb_rings(end + d * 0.02 * H, end - d * 0.004 * H, 0.039 * H, 0.038 * H, n=1), 14), grey_dk, region='e' + side, subdiv=0)
    b.add('sleeveTrim' + side, tube(limb_rings(end - d * 0.002 * H, end - d * 0.009 * H, 0.0405 * H, 0.0405 * H, n=1), 14), yellow, region='e' + side, subdiv=0)
    # a costura de cima da manga, do ombro ao punho
    up = Vector((0, 0, 1))
    b.add('sleeveSeam' + side, rod([s_ + up * 0.056 * H, s_.lerp(e, 0.5) + up * 0.049 * H, e + up * 0.045 * H, e.lerp(end, 0.5) + up * 0.042 * H], 0.0022 * H, 4), grey_dk, region='arm' + side, subdiv=0)

# os ZÍPERES (os dentes prateados por dentro do vivo amarelo) e os BOLSOS da frente, inclinados, debruados de amarelo
for s in (1, -1):
    pts = []
    for dz, rx, ry, gap in JK[:-1]:
        a = gap + (0.05 if s > 0 else -0.05)
        a = a if s > 0 else TAU - gap + 0.05
        pts.append(Vector((math.sin(a) * (rx + 0.005) * H, -math.cos(a) * (ry + 0.005) * H, hz + dz * H)))
    b.add(f'zipper{s}', rod(pts, 0.004 * H, 4), silver, region='torso', subdiv=0)
    p0 = Vector((s * 0.1 * H, -0.142 * H, hz + 0.16 * H))
    p1 = Vector((s * 0.15 * H, -0.112 * H, hz + 0.07 * H))
    b.add(f'pocket{s}', rod([p0, p0.lerp(p1, 0.5) + Vector((0, -0.004 * H, 0)), p1], 0.0045 * H, 4), yellow, region='torso', subdiv=0)
# o puxador do zíper, pendurado na barra do lado esquerdo dela
b.add('zipPull', box((0.065 * H, -0.142 * H, hz + 0.035 * H), (0.008, 0.004, 0.02), bevel=0.002), silver, region='torso', subdiv=0)
# a GOLA EM V da blusa cinza por baixo
vneck = [Vector((x * H, -0.117 * H + abs(x) * 0.25 * H, (1.405 - abs(x) * 1.9) * H)) for x in [-0.055 + 0.11 * i / 10 for i in range(11)]]
vneck = [Vector((v.x, -0.105 * H, (1.41 - abs(v.x / H) * 1.6) * H)) for v in vneck]
b.add('teeNeck', rod(vneck, 0.004 * H, 4), material('tee_mia_dk', '#74767c', 0.9), region='torso', subdiv=0)

# ================================================================ o JEANS AZUL-ESCURO, justo, com a barra FRANZIDA
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.07 * H)), l.lerp(k, 0.5), k + Vector((0, -0.003 * H, 0)), k.lerp(f, 0.5), k.lerp(f, 0.8)],
            [0.07 * H, 0.06 * H, 0.05 * H, 0.045 * H, 0.043 * H], step=0.45)
    c2 = (l.x, l.y)
    fold = lambda p, c=c2, kz=k.z: 0.0024 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 4 + p.z / H * 30 + n3(p, 16), 2) - 0.35) * (1.6 if abs(p.z - kz) < 0.06 * H else 1)
    b.add('jeans' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1300), M['legs'], region='leg' + side, subdiv=0)
    # a barra franzida: dois anéis fofos por cima do cano do tênis
    for j, (zz, rr) in enumerate(((0.8, 0.049), (0.85, 0.051))):
        c = k.lerp(f, zz)
        ring = [c + Vector((math.sin(t) * rr * H, math.cos(t) * rr * H * 0.95, 0.004 * H * math.sin(t * 5 + j))) for t in [i / 20 * TAU for i in range(21)]]
        b.add(f'jeansCuff{side}{j}', rod(ring, 0.011 * H, 6, caps=False), M['legs'], region='k' + side, subdiv=0)
    # a costura de fora da perna (o pesponto mais claro)
    sgn = 1 if l.x > 0 else -1
    seam_pts = [l + Vector((sgn * 0.072 * H, 0, 0.05 * H)), l.lerp(k, 0.5) + Vector((sgn * 0.061 * H, 0, 0)), k + Vector((sgn * 0.051 * H, 0, 0)), k.lerp(f, 0.5) + Vector((sgn * 0.046 * H, 0, 0)), k.lerp(f, 0.76) + Vector((sgn * 0.044 * H, 0, 0))]
    b.add('jeansSeam' + side, rod(seam_pts, 0.0018 * H, 4), seam, region='leg' + side, subdiv=0)
Hp = Sculpt()
Hp.ell(Vector((0, 0.0, hz - 0.02 * H)), (0.16 * H, 0.12 * H, 0.1 * H))
Hp.ell(Vector((0, 0.012 * H, hz - 0.055 * H)), (0.146 * H, 0.1 * H, 0.075 * H))
b.add('jeansHip', Hp.mesh(res=0.011, smooth=3, disp=lambda p: 0.0015 * H * n3(p, 14), target=800), M['legs'], region='body', weight_fn=lambda p: body_weights(sk, p), subdiv=0)
belt_ring = [(math.sin(a) * 0.165 * H, -math.cos(a) * 0.124 * H, hz + 0.045 * H) for a in [i / 28 * TAU for i in range(29)]]
b.add('belt', rod(belt_ring, 0.016 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), beltm, region='torso', subdiv=0)
b.add('buckle', box((0, -0.13 * H, hz + 0.045 * H), (0.04, 0.01, 0.028), bevel=0.003), silver, region='torso', subdiv=0)
# os passantes do cinto
for a in (-1.0, -0.45, 0.45, 1.0, 2.6, -2.6):
    c = Vector((math.sin(a) * 0.168 * H, -math.cos(a) * 0.127 * H, hz + 0.045 * H))
    b.add(f'loop{a}', box(tuple(c), (0.008, 0.006, 0.036), bevel=0.002), M['legs'], region='torso', subdiv=0)

# ================================================================ o TÊNIS DE CANO ALTO: cinza-azulado com mostarda, sola branca
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    T = Sculpt()
    T.ell(f + Vector((0, -0.045 * H, 0.03 * H)), (0.052 * H, 0.106 * H, 0.04 * H))
    T.ell(f + Vector((0, 0.03 * H, 0.045 * H)), (0.048 * H, 0.046 * H, 0.05 * H))
    T.chain([f + Vector((0, 0.008 * H, 0.06 * H)), f + Vector((0, 0.004 * H, 0.13 * H))], [0.048 * H, 0.047 * H], step=0.4)
    b.add('sneaker' + side, T.mesh(res=0.006, smooth=3, target=1000), M['feet'], region='k' + side, subdiv=0)
    # o bico e o calcanhar MOSTARDA, e a gola acolchoada do cano
    Tc = Sculpt()
    Tc.ell(f + Vector((0, -0.12 * H, 0.024 * H)), (0.05 * H, 0.05 * H, 0.032 * H))
    b.add('sneakerToe' + side, Tc.mesh(res=0.006, smooth=3, target=500), mustard, region='k' + side, subdiv=0)
    Th = Sculpt()
    Th.ell(f + Vector((0, 0.06 * H, 0.04 * H)), (0.046 * H, 0.03 * H, 0.045 * H))
    b.add('sneakerHeel' + side, Th.mesh(res=0.006, smooth=3, target=400), mustard, region='k' + side, subdiv=0)
    collar = [f + Vector((math.sin(t) * 0.05 * H, 0.004 * H + math.cos(t) * 0.05 * H, 0.135 * H)) for t in [i / 18 * TAU for i in range(19)]]
    b.add('sneakerCollar' + side, rod(collar, 0.009 * H, 6, caps=False), mustard, region='k' + side, subdiv=0)
    b.add('sneakerSole' + side, sole_part((f.x, f.y - 0.04 * H, f.z - 0.012 * H), (0.104 * H, 0.245 * H, 0.032 * H), bevel=0.006), sole, region='k' + side, subdiv=0)
    # a língua e os cadarços brancos subindo o cano
    b.add('sneakerTongue' + side, box(tuple(f + Vector((0, -0.04 * H, 0.105 * H))), (0.04 * H, 0.012 * H, 0.06 * H), bevel=0.004), M['feet'], region='k' + side, subdiv=0)
    lace = [f + Vector((0, -0.075 * H + i * 0.012 * H, 0.058 * H + i * 0.017 * H)) for i in range(5)]
    b.add('laces' + side, merge(*[rod([p + Vector((-0.024 * H, 0, 0)), p + Vector((0, -0.004 * H, 0.003 * H)), p + Vector((0.024 * H, 0, 0))], 0.0038 * H, 4) for p in lace]), sole, region='k' + side, subdiv=0)
    b.add('soleLine' + side, rod([f + Vector((sx * 0.05 * H, y * H, 0.004 * H)) for sx, y in ((-1, -0.16), (-1, 0.07), (1, 0.07), (1, -0.16))], 0.003 * H, 4), mustard, region='k' + side, subdiv=0)

# ================================================================ CABELO castanho-avermelhado (método da Cindy, v6.0.0)
# Dono, 2026-12-06: "esse cabelo dela está ruim, não está tão bom quanto os outros modelos" — os fios eram tubos soltos
# (espaguete). Agora é um VOLUME contínuo (Sculpt) bem rente ao crânio, com SULCOS que correm da linha do cabelo até o
# prendedor (o cabelo puxado), a franja de lado em mechas largas, os fios soltos emoldurando o rosto e o RABO alto
# como uma massa só que se abre em pontas bagunçadas.
from mathutils.bvhtree import BVHTree
HC = Vector((hc.x, hc.y + 0.004, hc.z + 0.01))
HR = (0.13 * H, 0.142 * H, 0.158 * H)
V = lambda x, y, z: Vector((hc.x, hc.y, hc.z)) + Vector((x * H, y * H, z * H))


def sph(d, r=1.0):
    d = d.normalized()
    return HC + Vector((d.x * HR[0] * r, d.y * HR[1] * r, d.z * HR[2] * r))


def dir_of(phi, th):
    return Vector((math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th)))


tie = V(0.0, 0.1, 0.13)  # o prendedor: no alto de trás da cabeça
tdir = (tie - HC).normalized()
Hr = Sculpt()
# a calota: rente ao crânio (cabelo puxado), descendo até a nuca atrás e às têmporas dos lados
Hr.ell(HC + Vector((0, 0.008 * H, 0.016 * H)), (HR[0] * 1.015, HR[1] * 1.02, HR[2] * 1.0))
Hr.ell(HC + Vector((0, 0.06 * H, -0.035 * H)), (HR[0] * 0.74, HR[1] * 0.66, HR[2] * 0.5))  # a nuca coberta (atrás das orelhas)
# os sulcos PUXADOS: nascem na linha do cabelo e correm por cima do crânio até o prendedor
for i in range(70):
    phi = -math.pi + TAU * (i + random.uniform(0.2, 0.8)) / 70
    front = math.cos(phi)
    th_line = (0.52 if front > 0.5 else 0.98 if front > -0.3 else 1.2) + random.uniform(-0.04, 0.04)
    d0 = dir_of(phi, th_line)
    pts = []
    for k in range(6):
        t = k / 5
        pts.append(sph(d0.lerp(tdir, t ** 0.85), 1.02 + 0.015 * math.sin(t * math.pi)))
    Hr.chain(pts, [0.012 * H, 0.012 * H, 0.011 * H, 0.011 * H, 0.01 * H, 0.009 * H], step=0.45)
# a FRANJA de lado (repartida à esquerda dela, cai na testa para a direita do rosto, até a sobrancelha)
for i in range(7):
    u = i / 6
    root = sph(dir_of(0.55 - 0.35 * u, 0.2 + 0.05 * u), 1.03)
    mid = sph(dir_of(0.1 - 0.5 * u, 0.62 + 0.08 * u), 1.06)
    tipp = sph(dir_of(-0.25 - 0.55 * u, 0.98 + 0.12 * u), 1.05) + Vector((0, -0.006 * H, -0.004 * H))
    Hr.chain([root, mid, tipp], [0.017 * H, 0.014 * H, 0.004 * H], step=0.45)
# os fios que escaparam do rabo, emoldurando o rosto até o queixo (na frente das orelhas)
for sgn in (1, -1):
    for j in range(1):
        a0 = sgn * 1.12
        Hr.chain([sph(dir_of(a0, 0.62), 1.02), sph(dir_of(a0 + sgn * 0.06, 1.05), 1.06), sph(dir_of(a0 + sgn * 0.03, 1.45), 1.08) + Vector((0, -0.008 * H, -0.01 * H)),
                  sph(dir_of(a0, 1.7), 1.06) + Vector((0, -0.012 * H, -0.02 * H))], [0.012 * H, 0.011 * H, 0.008 * H, 0.003 * H], step=0.45)
Hr.ell(HC + Vector((0, -0.14 * H, -0.075 * H)), (0.108 * H, 0.1 * H, 0.13 * H), neg=True)  # o rosto livre


def pulled(p):
    # sulcos finos que giram em volta do eixo cabeça→prendedor (o pente puxando tudo para trás)
    d = p - tie
    a = math.atan2(d.x, d.z - d.y * 0.4)
    return 0.0024 * H * (ridge(a * 26 + n3(p, 40) * 1.5, 2) - 0.45)


b.add('hair', Hr.mesh(res=0.0052, smooth=2, disp=pulled, target=6000), hairm, region='head', subdiv=0)
# o RABO DE CAVALO ALTO e bagunçado: uma massa que sobe do prendedor, faz a curva e cai até as omoplatas, abrindo em
# mechas largas com as pontas soltas
Tl = Sculpt()
spine = [tie + Vector((0, 0.005 * H, 0.0)), tie + Vector((0, 0.04 * H, 0.075 * H)), tie + Vector((0, 0.09 * H, 0.07 * H)),
         tie + Vector((0, 0.12 * H, -0.05 * H)), tie + Vector((0, 0.13 * H, -0.17 * H))]
Tl.chain(spine[:4], [0.03 * H, 0.04 * H, 0.04 * H, 0.03 * H], step=0.4)
for k in range(14):
    a = TAU * k / 14 + random.uniform(-0.2, 0.2)
    ox, oy = math.sin(a) * 0.036 * H, math.cos(a) * 0.026 * H
    ln = random.uniform(0.85, 1.2)
    sw = random.uniform(-0.04, 0.04) * H
    Tl.chain([tie + Vector((ox * 0.6, 0.09 * H + oy * 0.6, 0.07 * H)), tie + Vector((ox + sw * 0.3, 0.12 * H + oy, -0.05 * H * ln)),
              tie + Vector((ox * 1.3 + sw, 0.13 * H + oy, -0.19 * H * ln)), tie + Vector((ox * 1.1 + sw * 1.6, 0.11 * H + oy * 1.2, -0.3 * H * ln))],
             [0.02 * H, 0.017 * H, 0.01 * H, 0.002 * H], step=0.45)


def strands(p):
    return 0.0045 * H * (ridge(math.atan2(p.x - tie.x, p.y - tie.y - 0.1 * H) * 11 + n3(p, 30) * 2, 2) - 0.4)


b.add('ponytail', Tl.mesh(res=0.005, smooth=2, disp=strands, target=3500), hairm, region='head', subdiv=0)
tie_ring = []  # o elástico preto em volta da base do rabo
for i in range(17):
    a = i / 16 * TAU
    tie_ring.append(tie + Vector((math.sin(a) * 0.036 * H, 0.012 * H + math.cos(a) * 0.032 * H * 0.5, math.cos(a) * 0.032 * H * 0.87)))
b.add('hairTie', rod(tie_ring, 0.009 * H, 6, caps=False), beltm, region='head', subdiv=0)

# as DUAS MECHAS BRANCAS do lado direito dela (x < 0) — cânone: aparecem DEPOIS do Outro Final. São peça prop_ (o jogo
# esconde na Mia de sempre e mostra na forma O OUTRO FINAL): uma de lado, por baixo de outra mais longa que cai para baixo
st = []
st.append(rod([sph(dir_of(-0.35, 0.36), 1.11), sph(dir_of(-0.8, 0.75), 1.13), sph(dir_of(-1.05, 1.15), 1.13), sph(dir_of(-1.15, 1.5), 1.11), sph(dir_of(-1.2, 1.82), 1.07)], [0.019 * H, 0.017 * H, 0.013 * H, 0.008 * H, 0.003 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.55)))
st.append(rod([sph(dir_of(-0.6, 0.55), 1.1), sph(dir_of(-1.0, 0.85), 1.115), sph(dir_of(-1.4, 1.05), 1.11), sph(dir_of(-1.7, 1.2), 1.09)], [0.015 * H, 0.013 * H, 0.009 * H, 0.003 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.55)))
b.add('prop_streaks', merge(*st), white, region='head', subdiv=0)

import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['hoodie_mia', 'jeans_mia', 'tank_mia'], H)
b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'mia.blend'), check_existing=False)
