"""
THIAGO FRITZ em Santo Berço (Equipe E; O Segredo na Floresta, depois do ep. 10) — public/models/thiago.glb
Referências (wiki, galeria do Thiago): Thiago em OSNF Pt.1 e Pt.2 (graphic novel: cabelo raspado castanho-claro,
barba média, a cicatriz da orelha esquerda até a bochecha) e a Arte do Thiago Luzidio / a miniatura do Thiago velho
(a ROUPA do Tecelão que ele usa em Santo Berço).
Aparência (wiki): 1,73 m, atlético mas magro (65 kg); "armadura de couro pesado tingido em AMARELO que cobre o corpo
até os pés", por cima, no pescoço, "uma camada de couro PRETO como uma espécie de capuz"; cinto com um bolsinho com
Cristais Verdes; "amarrado nas costas um ESCUDO DE FERRO amarelo e preto, e uma ESPADA LONGA" (vai na frente e protege
a equipe). Nas artes: a túnica amarela de manga curta até os joelhos, com as costuras e dois botões no peito; a gola
preta grossa com uma argola de metal; mangas cinza-escuro por baixo; braçadeiras e luvas marrons; botas marrons.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector
from sculpt_lib import rod

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'thiago.glb'
random.seed(1616)
b = Builder(width=0.98, bulk=0.92, height=0.96)  # 1,73 m, magro de ombro largo
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_thiago', '#d6a482', 0.8)
under = material('under_thiago', '#3a3c42', 0.9)          # a roupa cinza-escuro por baixo (mangas)
tunic = material('tunic_thiago', '#d8ae4a', 0.7)          # o couro amarelo do Tecelão
tunic_dk = material('tunic_thiago_dk', '#9a7428', 0.75)   # costuras e bordas
cowl = material('cowl_thiago', '#1c1c20', 0.8)            # o capuz/gola de couro preto
leather = material('leather_thiago', '#5a3a22', 0.75)     # luvas, braçadeiras, cinto, botas
leather_dk = material('leather_thiago_dk', '#3a2416', 0.8)
pants = material('pants_thiago', '#2e2c2c', 0.9)
iron = material('iron_thiago', '#6e7076', 0.35, metal=0.85)
shield_y = material('shield_yellow', '#d8ae4a', 0.5, metal=0.2)
shield_k = material('shield_black', '#18181a', 0.5, metal=0.2)
crystal = material('crystal_verde', '#1a8a3a', 0.2, emission='#2fd862', strength=0.8)
hair = material('hair_thiago', '#8a6a48', 0.7)
beard = material('beard_thiago', '#6a4a30', 0.7)

M = {
    'skin': skin,
    'face': material('face_thiago', '#ffffff', 0.85),
    'torso': under,
    'arm': under,
    'hand': leather,
    'legs': pants,
    'feet': leather,
}
TP = [(-0.11, 0.152), (0.0, 0.152), (0.17, 0.138), (0.36, 0.182), (0.47, 0.196), (0.57, 0.112), (0.63, 0.064)]
hc = b.body(M, TP, arm_r=(0.064, 0.052, 0.042), leg_r=(0.084, 0.066, 0.052), head_r=(0.132, 0.144, 0.156))

# ---------------------------------------------------------------- A TÚNICA de couro amarelo: do ombro até o joelho
# (a parte de baixo é saia, região 'skirt', para as pernas andarem), manga curta
up = [(hz + 0.0, 0.166 * H, 0.126 * H), (hz + 0.17 * H, 0.152 * H, 0.122 * H), (hz + 0.36 * H, 0.196 * H, 0.138 * H),
      (hz + 0.47 * H, 0.21 * H, 0.142 * H), (hz + 0.56 * H, 0.17 * H, 0.122 * H), (hz + 0.61 * H, 0.11 * H, 0.092 * H)]
b.add('tunic', tube([(0, 0, z, rx, ry) for z, rx, ry in up], 28), tunic, region='torso')
skirt = [(hz + 0.02 * H, 0.17 * H, 0.13 * H), (hz - 0.12 * H, 0.19 * H, 0.142 * H), (hz - 0.26 * H, 0.21 * H, 0.152 * H),
         (hz - 0.36 * H, 0.222 * H, 0.16 * H)]
b.add('tunic_skirt', open_tube(skirt, gap=0.02, seg=28), tunic, region='skirt')
for side in ('L', 'R'):
    s, e = sk['s' + side], sk['e' + side]
    b.add('tunic_sleeve' + side, tube(limb_rings(s + Vector((0, 0, 0.02)), s.lerp(e, 0.5), 0.078, 0.074, n=3), 14), tunic, region='arm' + side)
    b.add('tunic_cuff' + side, tube(limb_rings(s.lerp(e, 0.46), s.lerp(e, 0.52), 0.08, 0.08, n=1), 14), tunic_dk, region='arm' + side, subdiv=0)
# a barra da saia, a costura que desce do ombro direito (a arte) e os dois botões
hem = [Vector((math.sin(a) * 0.224 * H, -math.cos(a) * 0.162 * H, hz - 0.36 * H)) for a in [k / 40 * TAU for k in range(41)]]
seam = [Vector((-0.09 * H, -0.14 * H, hz + 0.5 * H)), Vector((-0.1 * H, -0.148 * H, hz + 0.36 * H)), Vector((-0.095 * H, -0.135 * H, hz + 0.2 * H)), Vector((-0.09 * H, -0.13 * H, hz + 0.06 * H))]
b.add('tunic_trim', merge(rod(hem, 0.009 * H, 5), rod(seam, 0.004 * H, 4),
                          *[ellipsoid((-0.06 * H, -0.142 * H, hz + z * H), (0.008 * H, 0.005 * H, 0.008 * H), 6, 4) for z in (0.42, 0.39)]), tunic_dk, region='torso', subdiv=0)

# ---------------------------------------------------------------- O CAPUZ PRETO: a gola grossa enrolada no pescoço e
# a aba que cai sobre o peito, com a argola de metal
roll = []
for k in range(9):
    t = k / 8
    z = hz + (0.6 + 0.1 * t) * H
    rx = (0.17 - 0.06 * t) * H
    ry = (0.13 - 0.04 * t) * H
    roll.append((0, 0.005 * H, z, rx, ry))
b.add('cowl', tube(roll, 26), cowl, region='torso')
flap = []
for k in range(6):
    t = k / 5
    w = (0.15 - 0.08 * t) * H
    flap.append((0, -(0.118 + 0.02 * t) * H, hz + (0.62 - 0.17 * t) * H, w, 0.02 * H))
b.add('cowl_flap', tube(flap, 16), cowl, region='torso', subdiv=0)
ring = [Vector((math.cos(a) * 0.018 * H, -0.146 * H, hz + 0.47 * H + math.sin(a) * 0.018 * H)) for a in [k / 16 * TAU for k in range(17)]]
b.add('cowl_ring', rod(ring, 0.005 * H, 5), iron, region='torso', subdiv=0)

# ---------------------------------------------------------------- CINTO com o bolsinho e os Cristais Verdes
b.add('belt', tube([(0, 0, hz - 0.005 * H, 0.176 * H, 0.134 * H), (0, 0, hz + 0.04 * H, 0.176 * H, 0.134 * H)], 26), leather_dk, region='torso', subdiv=0)
pc = Vector((0.15 * H, -0.08 * H, hz - 0.03 * H))
b.add('pouch', merge(box(tuple(pc), (0.07 * H, 0.04 * H, 0.08 * H), bevel=0.006),
                     ellipsoid((pc.x, pc.y, pc.z + 0.045 * H), (0.04 * H, 0.025 * H, 0.012 * H), 8, 4)), leather, region='torso', subdiv=0)
b.add('cristais', merge(*[cone((pc.x + dx, pc.y - 0.01 * H, pc.z + 0.04 * H), (pc.x + dx * 1.4, pc.y - 0.012 * H, pc.z + 0.085 * H), 0.009 * H, 5) for dx in (-0.015 * H, 0.0, 0.016 * H)]), crystal, region='torso', subdiv=0)

# ---------------------------------------------------------------- BRAÇADEIRAS de couro e as botas
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    b.add('bracer' + side, tube(limb_rings(e.lerp(h, 0.35), e.lerp(h, 0.9), 0.056, 0.05, n=2), 12), leather, region='e' + side, subdiv=0)
    b.add('bracer_lace' + side, merge(*[tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.03), 0.059, 0.059, n=1), 12) for t in (0.45, 0.62, 0.79)]), leather_dk, region='e' + side, subdiv=0)
    k, f = sk['k' + side], sk['foot' + side]
    b.add('bootshaft' + side, tube(limb_rings(k.lerp(f, 0.4), f + Vector((0, 0, 0.05)), 0.06, 0.058, n=3), 12), leather, region='k' + side)
    b.add('bootcuff' + side, tube(limb_rings(k.lerp(f, 0.38), k.lerp(f, 0.46), 0.066, 0.066, n=1), 12), leather_dk, region='k' + side, subdiv=0)
    b.add('bootsole' + side, sole_part((f.x, f.y - 0.05, f.z - 0.022), (0.1 * H, 0.25 * H, 0.024)), leather_dk, region='k' + side, subdiv=0)

# ---------------------------------------------------------------- CABEÇA: o cabelo raspado e a barba média
HR = (0.138 * H, 0.164 * H, 0.162 * H)
HC = Vector((hc.x, hc.y - 0.008 * H, hc.z + 0.008))
b.add('hair_buzz', hair_cap((HC.x, HC.y, HC.z), HR, front=0.3, side=0.47, back=0.6, seg=28, rings=10), hair, region='head', subdiv=0)


def bowl(center, radii, seg=24, rings=8, cut=0.3, th0=0.6):
    """a metade de BAIXO de um elipsoide (a barba que contorna o queixo), só da frente e dos lados"""
    v, f, u = [], [], []
    cx, cy, cz = center
    for j in range(rings + 1):
        th = math.pi * (th0 + (1 - th0) * j / rings * 0.9)
        for i in range(seg + 1):
            a = (i / seg - 0.5) * TAU * cut * 2
            v.append((cx + math.sin(a) * math.sin(th) * radii[0], cy - math.cos(a) * math.sin(th) * radii[1], cz + math.cos(th) * radii[2]))
            u.append((i / seg, j / rings))
    row = seg + 1
    for j in range(rings):
        for i in range(seg):
            a0 = j * row + i
            f.append((a0, a0 + row, a0 + row + 1, a0 + 1))
    return v, f, u


bc = (HC.x, HC.y - 0.012 * H, hc.z - 0.03 * H)
b.add('beard', bowl(bc, (0.14 * H, 0.162 * H, 0.15 * H)), beard, region='head', subdiv=0)
must = []
for s_ in (1, -1):
    must.append(rod([Vector((s_ * 0.004 * H, hc.y - 0.168 * H, hc.z - 0.05 * H)), Vector((s_ * 0.03 * H, hc.y - 0.162 * H, hc.z - 0.06 * H)),
                     Vector((s_ * 0.05 * H, hc.y - 0.15 * H, hc.z - 0.08 * H))], [0.012 * H, 0.013 * H, 0.008 * H], 6))
b.add('moustache', merge(*must), beard, region='head', subdiv=0)

# ---------------------------------------------------------------- AS COSTAS: o escudo de ferro amarelo e preto
SC = Vector((0.0, 0.17 * H, hz + 0.34 * H))
R = 0.24 * H


def disc(c, r, a0, a1, y_off, seg=20):
    """meio disco (a0..a1) de face para trás (+y)"""
    v = [tuple(c + Vector((0, y_off, 0)))]
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg
        v.append(tuple(c + Vector((math.cos(a) * r, y_off, math.sin(a) * r))))
    f = [(0, i + 1, i + 2) for i in range(seg)]
    return v, f, [(0.5, 0.5)] * len(v)


b.add('shield_y', merge(disc(SC, R, 0, math.pi, 0.012 * H), disc(SC, R * 0.98, math.pi, TAU, -0.002 * H)), shield_y, region='torso', subdiv=0)
b.add('shield_k', disc(SC, R * 0.99, math.pi, TAU, 0.013 * H), shield_k, region='torso', subdiv=0)
rim = [SC + Vector((math.cos(a) * R, 0.008 * H, math.sin(a) * R)) for a in [k / 40 * TAU for k in range(41)]]
boss = ellipsoid((SC.x, SC.y + 0.02 * H, SC.z), (0.05 * H, 0.03 * H, 0.05 * H), 12, 6)
b.add('shield_rim', merge(rod(rim, 0.014 * H, 6), boss,
                          rod([SC + Vector((-0.12 * H, -0.015 * H, 0.2 * H)), SC + Vector((0.12 * H, -0.015 * H, -0.2 * H))], 0.012 * H, 5)), iron, region='torso', subdiv=0)
b.add('shield_strap', merge(rod([torso_pt for torso_pt in [Vector((0.12 * H, -0.13 * H, hz + 0.5 * H)), Vector((0.16 * H, 0.0, hz + 0.56 * H)), Vector((0.1 * H, 0.15 * H, hz + 0.48 * H))]], 0.014 * H, 5, flat=None)), leather_dk, region='torso', subdiv=0)

# ---------------------------------------------------------------- A ESPADA LONGA na mão direita
hR = sk['handR']
top = hR + Vector((0.0, -0.01 * H, 0.06 * H))
grip_bot = hR + Vector((0.0, -0.03 * H, -0.06 * H))
tip = hR + Vector((0.02 * H, -0.24 * H, -0.62 * H))
ax = (tip - grip_bot).normalized()
blade = []
side = Vector((1, 0, 0))
nrm = ax.cross(side).normalized()
for k in range(9):
    t = k / 8
    p = grip_bot.lerp(tip, 0.06 + t * 0.94)
    w = 0.028 * H * (1 - t * 0.55) if k < 8 else 0.002 * H
    blade.append(p)
b.add('espada', merge(rod(blade, [0.026 * H * (1 - 0.6 * k / 8) + 0.002 for k in range(9)], 4, flat=(lambda p: nrm, 0.18))), iron, region='handR', subdiv=0)
guard = [grip_bot + side * 0.075 * H, grip_bot, grip_bot - side * 0.075 * H]
b.add('espada_guarda', merge(rod(guard, 0.014 * H, 6), rod([top, grip_bot], 0.016 * H, 6), ellipsoid(tuple(top + Vector((0, 0, 0.01 * H))), (0.022 * H,) * 3, 8, 6)), leather_dk, region='handR', subdiv=0)

import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['tunic_thiago', 'under_thiago', 'pants_thiago'], H)
b.export(OUT)
