"""
O PORTEIRO (o Luzidio de Santo Berço que foi Manancial) — public/models/porteiro.glb
Referências (wiki, galeria do Porteiro): a Arte de Porteiro em Livro de Regras (corpo inteiro), a Miniatura do Porteiro
em O Segredo na Floresta e o Porteiro na graphic novel Pt.2.
Aparência (wiki): homem esguio, cabelo PRETO, pele acinzentada, olhos todo pretos, orelhas pontiagudas; uma faixa de
cada olho descendo meio curva até a bochecha e uma terceira da boca ao queixo (textura face_porteiro); colete MARROM
por cima da camisa BRANCA, calça escura, sapatos com faixas brancas; luvas MARRONS sem dedos (escondem a mordida).
Nas artes: o cabelo curto bagunçado em mechas pontudas, a camisa de mangas largas com cordão no peito, o colete
listrado de couro aberto na frente, o cinto, e no Livro de Regras as caneleiras cinza com joelheiras redondas.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector
from sculpt_lib import rod

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'porteiro.glb'
random.seed(1313)
b = Builder(width=0.9, bulk=0.86, height=0.99)  # esguio, ~1,78 m
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_porteiro', '#8c9294', 0.85)
shirt = material('shirt_porteiro', '#e6e0d0', 0.9)
vest = material('vest_porteiro', '#6a4026', 0.75)
vest_dk = material('vest_porteiro_dk', '#3e2414', 0.8)
glove = material('glove_porteiro', '#5a3820', 0.75)
pants = material('pants_porteiro', '#4a3a2e', 0.9)
greave = material('greave_porteiro', '#6a6e70', 0.6, metal=0.3)
greave_dk = material('greave_porteiro_dk', '#3e4244', 0.6, metal=0.3)
shoe = material('shoe_porteiro', '#4a3020', 0.7)
band = material('band_white', '#e8e4dc', 0.8)
sole = material('sole_porteiro', '#1a1412', 0.85)
cord = material('cord_porteiro', '#2a1c14', 0.8)
hair = material('hair_porteiro', '#16161a', 0.55)
hair_root = material('hair_porteiro_root', '#0c0c0e', 0.6)

M = {
    'skin': skin,
    'face': material('face_porteiro', '#ffffff', 0.85),
    'torso': shirt,
    'arm': shirt,
    'hand': glove,
    'legs': pants,
    'feet': shoe,
}

TP = [(-0.11, 0.15), (0.0, 0.15), (0.17, 0.132), (0.36, 0.17), (0.47, 0.182), (0.57, 0.104), (0.63, 0.06)]
hc = b.body(M, TP, arm_r=(0.062, 0.054, 0.04), leg_r=(0.08, 0.064, 0.05), head_r=(0.13, 0.142, 0.156))

# ---------------------------------------------------------------- CAMISA: as mangas largas e fofas (por cima do braço),
# o punho apertado e o decote com o cordão cruzado
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    b.add('puff' + side, tube(limb_rings(s + Vector((0, 0, 0.01)), e.lerp(h, 0.55), 0.056, 0.05, n=6, bulge=0.14), 14), shirt, region='arm' + side)
    b.add('cuff' + side, tube(limb_rings(e.lerp(h, 0.55), e.lerp(h, 0.7), 0.05, 0.047, n=1), 12), shirt, region='e' + side, subdiv=0)
    # a luva sem dedos sobe pelo pulso (a faixa de couro e a tira)
    b.add('glovewrist' + side, tube(limb_rings(e.lerp(h, 0.7), e.lerp(h, 0.98), 0.046, 0.045, n=2), 12), glove, region='e' + side, subdiv=0)
    b.add('glovestrap' + side, tube(limb_rings(e.lerp(h, 0.8), e.lerp(h, 0.85), 0.05, 0.05, n=1), 12), vest_dk, region='e' + side, subdiv=0)
# decote em V e o cordão em X
b.add('vneck', xform(box((0, -0.118 * H, hz + 0.53 * H), (0.05 * H, 0.01, 0.08 * H)),
                     lambda p: Vector((p.x * (1 - (hz + 0.57 * H - p.z) / (0.1 * H)) if p.z < hz + 0.57 * H else p.x, p.y, p.z))), skin, region='torso', subdiv=0)
laces = []
for k in range(3):
    z = hz + (0.47 + k * 0.03) * H
    laces.append(rod([Vector((-0.02 * H, -0.124 * H, z)), Vector((0.02 * H, -0.124 * H, z + 0.025 * H))], 0.004 * H, 5))
    laces.append(rod([Vector((0.02 * H, -0.124 * H, z)), Vector((-0.02 * H, -0.124 * H, z + 0.025 * H))], 0.004 * H, 5))
b.add('shirt_laces', merge(*laces), cord, region='torso', subdiv=0)

# ---------------------------------------------------------------- COLETE de couro aberto na frente, até o quadril, com
# as costuras verticais (as listras das artes) e a gola
vt = [(hz - 0.06 * H, 0.162 * H, 0.124 * H), (hz + 0.08 * H, 0.156 * H, 0.12 * H), (hz + 0.24 * H, 0.162 * H, 0.122 * H),
      (hz + 0.38 * H, 0.18 * H, 0.13 * H), (hz + 0.48 * H, 0.19 * H, 0.134 * H), (hz + 0.56 * H, 0.14 * H, 0.106 * H),
      (hz + 0.6 * H, 0.1 * H, 0.088 * H)]
b.add('vest', open_tube(vt, gap=0.085, seg=26), vest, region='torso')
seams = []
for k in range(-5, 6):
    a = math.pi + k * 0.24
    if abs(abs(a) - math.pi) > math.pi * 0.83:
        continue
    pts = []
    for z, rx, ry in vt[:-1]:
        pts.append(Vector((math.sin(a) * (rx + 0.004 * H), -math.cos(a) * (ry + 0.004 * H), z)))
    seams.append(rod(pts, 0.0035 * H, 4))
for s_ in (1, -1):  # as bordas da abertura e a gola dobrada
    a = s_ * 0.085 * TAU
    pts = [Vector((math.sin(a) * (rx + 0.004 * H), -math.cos(a) * (ry + 0.004 * H), z)) for z, rx, ry in vt]
    seams.append(rod(pts, 0.007 * H, 5))
    lap = [(s_ * 0.06 * H, -0.085 * H, hz + 0.6 * H, 0.026 * H, 0.007 * H), (s_ * 0.1 * H, -0.12 * H, hz + 0.52 * H, 0.034 * H, 0.007 * H),
           (s_ * 0.105 * H, -0.135 * H, hz + 0.44 * H, 0.02 * H, 0.007 * H)]
    seams.append(tube(lap, 6))
b.add('vest_seams', merge(*seams), vest_dk, region='torso', subdiv=0)
# o fundilho da calça (a camisa não aparece entre as pernas)
b.add('pants_seat', tube([(0, 0.004 * H, hz - 0.115 * H, 0.152 * H, 0.118 * H), (0, 0, hz - 0.005 * H, 0.154 * H, 0.12 * H)], 22), pants, region='torso', subdiv=0)
# cinto e fivela
b.add('belt', tube([(0, 0, hz - 0.01 * H, 0.158 * H, 0.122 * H), (0, 0, hz + 0.035 * H, 0.158 * H, 0.122 * H)], 24), vest_dk, region='torso', subdiv=0)
b.add('buckle', box((0, -0.126 * H, hz + 0.012 * H), (0.04 * H, 0.008, 0.036 * H), bevel=0.003), greave, region='torso', subdiv=0)

# ---------------------------------------------------------------- PERNAS: caneleiras cinza com a joelheira redonda (o
# Livro de Regras) e o sapato com as faixas brancas
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    b.add('greave' + side, tube(limb_rings(k.lerp(f, 0.08), k.lerp(f, 0.86), 0.066, 0.056, n=4), 14), greave, region='k' + side, subdiv=0)
    rims = [tube(limb_rings(k.lerp(f, t), k.lerp(f, t + 0.035), 0.069 - t * 0.012, 0.069 - t * 0.012, n=1), 14) for t in (0.1, 0.36, 0.62, 0.84)]
    b.add('greave_rims' + side, merge(*rims), greave_dk, region='k' + side, subdiv=0)
    b.add('kneecap' + side, ellipsoid((k.x, k.y - 0.06, k.z - 0.005), (0.062, 0.038, 0.066), 14, 8, theta_max=math.pi * 0.9), greave, region='k' + side, subdiv=0)
    b.add('kneering' + side, ellipsoid((k.x, k.y - 0.088, k.z - 0.005), (0.036, 0.016, 0.038), 12, 6), greave_dk, region='k' + side, subdiv=0)
    # as faixas brancas sobre o peito do pé
    bands = []
    for t in (0.0, 0.05):
        bands.append(tube([(f.x, f.y - (0.05 + t) * H, f.z + 0.04 * H, 0.056 * H, 0.04 * H), (f.x, f.y - (0.062 + t) * H, f.z + 0.04 * H, 0.056 * H, 0.04 * H)], 10))
    b.add('shoeband' + side, merge(*bands), band, region='foot' + side, subdiv=0)
    b.add('shoesole' + side, sole_part((f.x, f.y - 0.05, f.z - 0.02), (0.1 * H, 0.25 * H, 0.022)), sole, region='k' + side, subdiv=0)

# ---------------------------------------------------------------- CABEÇA: orelhas pontudas de Luzidio
ears = []
for s_ in (1, -1):
    base = Vector((s_ * 0.122 * H, 0.008 * H, hc.z - 0.01 * H))
    pts = [base, base + Vector((s_ * 0.04 * H, 0.012 * H, 0.016 * H)), base + Vector((s_ * 0.08 * H, 0.026 * H, 0.04 * H)), base + Vector((s_ * 0.108 * H, 0.04 * H, 0.066 * H))]
    ears.append(rod(pts, [0.026 * H, 0.026 * H, 0.015 * H, 0.003 * H], 8, flat=(lambda p, s_=s_: Vector((s_, 0, 0.5)), 0.35)))
b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)

# CABELO preto curto e bagunçado (a técnica do Guizo: a calota + mechas caídas que soltam na ponta + espetadas no alto)
# a cabeça do Builder vai de y -0,163 a +0,141 (a testa projeta): a calota segue esses limites, senão some dentro da testa
HR = (0.136 * H, 0.162 * H, 0.16 * H)
HC = Vector((hc.x, hc.y - 0.008 * H, hc.z + 0.01))


def hp(phi, th, r=1.0):
    return HC + Vector((math.sin(th) * math.sin(phi) * HR[0] * r, -math.sin(th) * math.cos(phi) * HR[1] * r, math.cos(th) * HR[2] * r))


b.add('hair_cap', hair_cap((HC.x, HC.y, HC.z), (HR[0] * 1.0, HR[1] * 1.0, HR[2] * 1.0), front=0.33, side=0.5, back=0.64), hair_root, region='head')
roots, spikes = [], []
for i in range(110):
    phi = random.uniform(-math.pi, math.pi)
    front = math.cos(phi)
    th0 = random.uniform(0.02, 0.4)
    lift = random.uniform(0.4, 1.0) * (0.45 if front > 0.55 else 1.0)
    # franja curta e repicada na testa (até o meio da testa), lados por cima da raiz da orelha, nuca curta
    th1 = (1.08 if front > 0.55 else 1.42 if front > -0.35 else 1.62) + random.uniform(-0.14, 0.08)
    n = 6
    pts, rad = [], []
    for k in range(n + 1):
        t = k / n
        th = th0 + (th1 - th0) * t
        ph = phi + 0.16 * math.sin(i * 1.7) * t
        r = 1.08 + 0.1 * math.sin(t * math.pi) + 0.36 * t ** 2 * lift
        pts.append(hp(ph, th, r))
        rad.append((0.028 - 0.026 * t ** 1.2) * H)
    if front > 0.55:
        for k in range(3, n + 1):
            pts[k] = pts[k] + Vector((0, -0.016 * H * (k - 2) / 4, 0))
    roots.append(rod(pts[:3], rad[:3], 6, flat=(lambda p: (p - HC).normalized(), 0.65)))
    spikes.append(rod(pts[2:], rad[2:], 6, flat=(lambda p: (p - HC).normalized(), 0.65)))
for i in range(40):
    phi = random.uniform(-math.pi, math.pi)
    p0 = hp(phi, random.uniform(0.0, 0.6), 1.04)
    nn = (p0 - HC).normalized()
    tip = p0 + (nn * 0.9 + Vector((random.uniform(-0.4, 0.4), 0.25, 0.45))).normalized() * random.uniform(0.04, 0.075) * H
    spikes.append(rod([p0, p0.lerp(tip, 0.5), tip], [0.024 * H, 0.015 * H, 0.002 * H], 6))
b.add('hair_roots', merge(*roots), hair_root, region='head', subdiv=0)
b.add('hair_spikes', merge(*spikes), hair, region='head', subdiv=0)

import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['shirt_porteiro', 'vest_porteiro', 'pants_porteiro'], H)
sculpt_lib.hair_pass(b.parts, ['hair_porteiro'], H, (HC.x, HC.y, HC.z))
b.export(OUT)
