"""
TOUPEIRA DE LODO (O Segredo na Floresta) — mob das Minas, o Ato 2 de Santo Berço (docs/SANTO-BERCO-FASE.md). REFEITA em
2026-12-23 olhando a miniatura oficial (a de antes era um lagarto com uma flor na ponta e escondia o rosto):
  - o corpo e a CAUDA enorme, erguida em gancho, são de Lodo preto feito de fios;
  - SEIS patas de couro verde-escuro de lagarto, com mãos de garras abertas no chão;
  - o ROSTO de toupeira-estrela é grande e de frente: a massa rosa com DOIS OLHOS OCOS e os tentáculos em leque, e um
    tentáculo comprido que pende e enrola embaixo.
Juntas do InkBeast (src/combat/beasts.js): body, torso, head, jaw (o tentáculo pendurado), legFL/FR/BL/BR e legML/MR (o par
do meio, que agora anda) + knee*, tail.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import rod, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols
from npc_fera_lib import pal, clamp01, smooth, radii, lodo_ridges, lodo_c, fios, mao, rachado, LODO, FIO

random.seed(83)
reset()
M = {
    'lodo': vcol_material('lodo_toupeira', 0.4),
    'couro': vcol_material('couro_toupeira', 0.55),
    'star': vcol_material('estrela_toupeira', 0.45),
    'fio': material('vein_fio_toupeira', FIO, 0.6),
    'claw': material('claw_toupeira', '#0d100c', 0.4),
    'maw': material('maw_toupeira', '#1b0608', 0.9),
}
C = pal(black=LODO, green='#1c2a1c', greenL='#33452d', greenD='#0b110b', pink='#a83a44', pinkL='#cf7470', pinkD='#6a1c28')
TY = 0.42


def couro(p, S_=None):
    return C['green'].lerp(C['greenL'], clamp01(n3(p, 16) + 0.2)).lerp(C['greenD'], rachado(p, 20) * 0.8)


def star(p, S_=None):
    return C['pink'].lerp(C['pinkL'], clamp01(n3(p, 18) + 0.35)).lerp(C['pinkD'], clamp01(-n3(p, 9) * 2))


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)
S = Sculpt('tronco_toupeira')
S.chain([(0, 0.0, 0.42), (0, 0.06, 0.15), (0, 0.1, -0.15), (0, 0.08, -0.46)], [0.18, 0.23, 0.24, 0.19])
S.ell((0, 0.17, 0.1), (0.16, 0.14, 0.2))
for s in (1, -1):
    for z in (0.32, 0.0, -0.34):
        S.ell((s * 0.17, 0.06, z), (0.1, 0.11, 0.11), 'g')  # as juntas das patas, de couro
tr = S.build(torso, M['lodo'], 1700, res=0.013, smooth=3, disp=lambda p: lodo_ridges(p, 1.2),
             color=lambda p, S_: lodo_c(p).lerp(couro(p), clamp01(S_.field(p).get('g', 0) * 3 - 1.6)))
fios(torso, 'fio', tr, 60, 0.45, lambda p: (p.x * 0.8, 0, -1), M['fio'], ok=lambda p: p.y > 0.05)

# ================================================================ a CAUDA grossa em gancho
tail = joint('J_tail', (0, 0.12, -0.56), torso)
T_ = Sculpt('cauda_toupeira')
T_.chain(smooth([(0, -0.02, 0.1), (0, 0.08, -0.22), (0, 0.32, -0.42), (0.02, 0.66, -0.44), (0.02, 0.96, -0.28), (0, 1.16, -0.02), (0, 1.26, 0.16)], 18), radii([0.18, 0.175, 0.16, 0.135, 0.1, 0.055, 0.01], 18), step=0.5)
o = T_.build(tail, M['lodo'], 1100, res=0.012, smooth=2, disp=lodo_ridges, color=lodo_c)
fios(tail, 'fio', o, 34, 0.5, lambda p: (0, 1, -0.8 if p.y < 0.3 else 0.8), M['fio'], wave=0.15)

# ================================================================ o ROSTO de estrela, virado para a frente
head = joint('J_head', (0, 0.04, 0.52), torso)
N = Sculpt('nuca_toupeira')
N.ell((0, 0.02, 0.0), (0.15, 0.14, 0.15))
N.build(head, M['lodo'], 400, res=0.012, smooth=2, disp=lodo_ridges, color=lodo_c)
F = Sculpt('rosto_toupeira')
F.ell((0, 0.03, 0.12), (0.18, 0.14, 0.07))
F.ell((0, -0.05, 0.13), (0.1, 0.08, 0.06))
F.ell((0, -0.01, 0.17), (0.035, 0.07, 0.035))  # o nariz entre os olhos
for s in (1, -1):
    for k in range(9):  # a borda gorda do olho
        a = k / 9 * math.tau
        F.ell((s * 0.085 + math.cos(a) * 0.058, 0.05 + math.sin(a) * 0.05, 0.178), 0.021)
    F.ell((s * 0.085, 0.05, 0.19), (0.046, 0.039, 0.06), neg=True)
for i in range(24):  # os TENTÁCULOS em leque, grossos na raiz e redondos na ponta
    a = i / 24 * math.tau + random.uniform(-0.06, 0.06)
    L = random.uniform(0.2, 0.31) * (0.8 if math.sin(a) < -0.5 else 1)
    d = Vector((math.cos(a), math.sin(a), 0))
    b = Vector((0, 0.01, 0.13)) + Vector((d.x * 0.16, d.y * 0.125, -0.015))
    w = random.uniform(-0.05, 0.05)
    f = -0.01 + 0.03 * (i % 2)
    F.chain([tuple(b), tuple(b + d * L * 0.5 + Vector((-d.y * w, d.x * w, f))), tuple(b + d * L + Vector((d.y * w, -d.x * w, f * 1.5)))], [0.026, 0.019, 0.013], step=0.5)
F.build(head, M['star'], 3000, res=0.0075, smooth=2, disp=lambda p: 0.003 * n3(p, 26), color=star)
for s in (1, -1):
    add(head, f'oco{s}', rod([(s * 0.085, 0.05, 0.13), (s * 0.085, 0.05, 0.168)], 0.052, seg=12), M['maw'])
jaw = joint('J_jaw', (0, -0.08, 0.14), head)
K = Sculpt('lingua_toupeira')
K.chain(smooth([(0, 0.02, 0.0), (0.0, -0.07, 0.05), (0.03, -0.16, 0.04), (0.08, -0.22, 0.05), (0.12, -0.18, 0.07), (0.1, -0.14, 0.08)], 14), radii([0.026, 0.022, 0.018, 0.014], 14), step=0.5)
K.build(jaw, M['star'], 500, res=0.0065, smooth=2, color=star)

# ================================================================ as SEIS patas de lagarto
for nm, s, z, fz in (('FL', 1, 0.34, 0.12), ('FR', -1, 0.34, 0.12), ('ML', 1, 0.0, 0.03), ('MR', -1, 0.0, 0.03), ('BL', 1, -0.36, -0.1), ('BR', -1, -0.36, -0.1)):
    leg = joint(f'J_leg{nm}', (s * 0.18, 0.06, z), torso)
    kp = (s * 0.24, 0.1, fz * 0.6)
    A = Sculpt(f'coxa{nm}_toupeira')
    A.chain([(0, 0, 0), (s * 0.13, 0.08, fz * 0.3), kp], [0.09, 0.076, 0.056], step=0.45)
    A.build(leg, M['couro'], 380, res=0.01, smooth=2, disp=lambda p: -0.005 * rachado(p, 20), color=couro)
    kn = joint(f'J_knee{nm}', kp, leg)
    fy = -(TY + 0.06 + kp[1]) + 0.03
    B = Sculpt(f'canela{nm}_toupeira')
    B.chain([(0, 0, 0), (s * 0.05, fy * 0.5, fz * 0.4), (s * 0.07, fy + 0.02, fz)], [0.06, 0.053, 0.036], step=0.45)
    mao(B, kn, 'garra', (s * 0.07, fy, fz + 0.04), (s * 0.45, 0, 1), (1, 0, 0), M['claw'], 'g', 1.35, spread=0.4)
    B.build(kn, M['couro'], 760, res=0.009, smooth=2, disp=lambda p: -0.004 * rachado(p, 20), color=couro)

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
