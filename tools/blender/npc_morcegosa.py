"""
MORCEGOSA (O Segredo na Floresta, Ato 2 de Santo Berço — as três minas, D3/D17). Pela miniatura oficial vista na wiki
(2026-12-13, "Miniatura Morcegosa em O Segredo na Floresta") e o texto da página:
  - um MORCEGO enorme, a pele MARROM-ESCURA, o corpo curvado para a frente, o tufo de pelo escuro no peito e nos ombros;
  - as ORELHAS grandes e pontudas (ecolocalização), os dentes afiados e os TENTÁCULOS PRETOS saindo de dentro da boca
    (é com eles que fura a pele e bebe o sangue);
  - os braços de morcego com os DEDOS UNIDOS POR MEMBRANA, apoiados como patas, com garras;
  - nas costas o par de ASAS DE MARIPOSA enormes, CINZA, erguidas, com as manchas escuras de "olho" perto das pontas.
REFEITA em 2026-12-22: a asa era um bloco inchado e o corpo, um boneco em pé. Agora ela pende DEITADA para a frente, a
cabeça baixa entre os braços abertos, o manto de pelo preto nos ombros, e cada asa é uma folha de verdade: borda clara,
células cinza, nervuras escuras e o "olho" quadrado na ponta.
Juntas (src/models/beasts.js → combat/beasts.js, a mesma interface do provisório): J_body, J_torso (a 1,05 m: ela voa),
J_head, J_jaw, J_legFL/FR (os braços, com J_knee*) e J_wingL/J_wingR (a asa abre girando em z).
PROPOSTA: o tamanho (~1,6 m de asa a asa) e as cores exatas.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("morcegosa", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, joint, add, finish
from npc_fera_lib import claw, tube, mao
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

random.seed(97)
reset()
M = {
    'skin': vcol_material('skin_morcegosa', 0.75),
    'wing': vcol_material('wing_morcegosa', 0.85),
    'membrane': material('membrane_morcegosa', '#3a2a22', 0.8),
    'tooth': material('tooth_morcegosa', '#e6dcc6', 0.35),
    'skinD': material('membrane_vareta_morcegosa', '#33231b', 0.7),
    'mane': material('tentacle_pelo_morcegosa', '#17110e', 0.9),
    'pale': material('membrane_borda_morcegosa', '#c9c1b4', 0.85),
    'cell': material('membrane_asa_morcegosa', '#8b837a', 0.85),
    'cellD': material('membrane_asa2_morcegosa', '#6a635c', 0.85),
    'veinw': material('membrane_nervura_morcegosa', '#2c2724', 0.8),
    'claw': material('claw_morcegosa', '#1a1412', 0.4),
    'tentacle': material('tentacle_morcegosa', '#0c0a0c', 0.4),
    'maw': material('maw_morcegosa', '#2a0808', 0.8),
    'eye': material('glow_morcegosa', '#e8e6e0', 0.3, emission='#e8e6e0', strength=1.2),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'skin': '#3b291f', 'fur': '#1e1612', 'skinPale': '#6a4c3a',
    'wing': '#8a847c', 'wingPale': '#c4beb4', 'wingDark': '#4a4642', 'spot': '#1a1816',
}.items()}

TY = 1.05


def fur(p):
    return 0.012 * (ridge(p.x * 60 + n3(p, 5) * 4, 3) - 0.3) * max(0.0, min(1.0, p.y * 4 + 0.6)) + 0.004 * n3(p, 16)


def skin_color(p, S):
    f = S.field(p)
    if f.get('fur', 0) > 0.3:
        return C['fur'].lerp(C['skin'], max(0.0, n3(p, 12)) * 0.3)
    return C['skin'].lerp(C['skinPale'], max(0.0, n3(p, 6)) * 0.4)


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)

# ---------------- o CORPO curvado para a frente; o tufo de pelo no peito e nos ombros
T_ = Sculpt('corpo_morcegosa')
T_.chain([(0, -0.3, -0.42), (0, -0.14, -0.24), (0, 0.06, 0.0), (0, 0.18, 0.2)], [0.11, 0.17, 0.23, 0.2], step=0.4)
T_.ell((0, 0.2, 0.08), (0.32, 0.17, 0.24), 'fur')  # a juba dos ombros
T_.ell((0, -0.02, 0.24), (0.15, 0.16, 0.1), 'fur')  # o peito peludo
# as pernas de trás, curtas e penduradas
for s in (1, -1):
    T_.chain([(s * 0.09, -0.32, -0.42), (s * 0.17, -0.46, -0.34), (s * 0.14, -0.62, -0.44)], [0.06, 0.045, 0.035], step=0.45)
T_.build(torso, M['skin'], 1800, res=0.011, smooth=3, disp=fur, color=skin_color)
for s in (1, -1):
    for k in range(4):
        b = (s * (0.14 + (k - 1.5) * 0.025), -0.63, -0.44)
        add(torso, f'garra_pe{s}{k}', rod(curve(b, (b[0], -0.7, -0.42), (b[0], -0.74, -0.36), 4), [0.012, 0.008, 0.005, 0.001], seg=5), M['claw'])

# ---------------- a CABEÇA de morcego: as orelhas grandes, o focinho curto, os dentes e os tentáculos pretos
for i in range(46):  # o manto de pelo em pontas, caindo dos ombros
    a = random.uniform(-1.5, 1.5)
    z = random.uniform(-0.12, 0.26)
    b = Vector((math.sin(a) * 0.17, 0.2 + math.cos(a) * 0.1, z))
    e = b + Vector((math.sin(a) * 0.12, 0.05 * math.cos(a) - 0.03, -0.12)) * random.uniform(0.8, 1.5)
    add(torso, f'pelo{i}', rod([tuple(b), tuple(b.lerp(e, 0.5) + Vector((0, 0.02, 0))), tuple(e)], [0.03, 0.02, 0.001], seg=5), M['mane'])
for i in range(90):  # a JUBA preta enorme atrás da cabeça
    a = random.uniform(-2.0, 2.0)
    b = Vector((math.sin(a) * 0.15, 0.18 + math.cos(a) * 0.13, random.uniform(0.18, 0.36)))
    d = Vector((math.sin(a), math.cos(a), -0.55)).normalized()
    L = random.uniform(0.2, 0.34)
    e = b + d * L
    add(torso, f'juba{i}', rod([tuple(b), tuple(b.lerp(e, 0.5) + Vector((0, 0.02, 0.02))), tuple(e)], [0.034, 0.026, 0.001], seg=5), M['mane'])
head = joint('J_head', (0, 0.12, 0.44), torso)
H = Sculpt('cabeca_morcegosa')
H.ell((0, 0.02, 0.0), (0.17, 0.14, 0.15))  # a cabeça larga e chata
H.ell((0, -0.03, 0.12), (0.115, 0.075, 0.08))  # o focinho curto
H.ell((0, 0.012, 0.185), (0.05, 0.034, 0.03))  # o nariz de folha
H.chain([(0, 0.03, 0.17), (0, 0.09, 0.14)], [0.03, 0.016])
for s in (1, -1):
    H.ell((s * 0.11, -0.01, 0.07), (0.06, 0.05, 0.06))  # as bochechas
    H.chain([(s * 0.02, 0.075, 0.13), (s * 0.12, 0.115, 0.09)], [0.026, 0.024])  # a testa franzida
    H.chain([(s * 0.1, 0.11, -0.02), (s * 0.19, 0.26, -0.03), (s * 0.24, 0.42, -0.02)], [0.085, 0.075, 0.012], step=0.35)  # as ORELHAS
    for x, y, z, r in ((0.13, 0.15, 0.06, 0.036), (0.165, 0.21, 0.055, 0.04), (0.195, 0.27, 0.045, 0.034), (0.215, 0.33, 0.03, 0.022)):
        H.ell((s * x, y, z), (r, r * 1.2, r), neg=True)  # o oco da orelha
    H.ell((s * 0.075, 0.05, 0.13), (0.036, 0.026, 0.03), neg=True)
    H.ell((s * 0.018, 0.012, 0.215), (0.011, 0.009, 0.014), neg=True)
H.build(head, M['skin'], 2000, res=0.008, smooth=2, disp=lambda p: 0.003 * n3(p, 18) + 0.003 * ridge(p.y * 90 + abs(p.x) * 50, 1) * (1 if p.z > 0.08 else 0), color=skin_color)
for s in (1, -1):  # os olhos BRANCOS, sem pupila, na órbita preta
    add(head, f'orb{s}', rod([(s * 0.072, 0.05, 0.1), (s * 0.075, 0.05, 0.128)], 0.032, seg=9), M['mane'])
    add(head, f'olho{s}', rod([(s * 0.076, 0.05, 0.122), (s * 0.078, 0.05, 0.142)], [0.02, 0.013], seg=9), M['eye'])
    claw(head, f'presa{s}', [(s * 0.055, -0.06, 0.165), (s * 0.066, -0.13, 0.19), (s * 0.052, -0.21, 0.17)], 0.024, M['tooth'], n=7)
    for k in range(3):
        claw(head, f'dente{s}{k}', [(s * (0.012 + k * 0.014), -0.066, 0.186 - k * 0.004), (s * (0.012 + k * 0.014), -0.105 + k * 0.006, 0.19)], 0.01, M['tooth'], n=3, seg=5)
add(head, 'boca', rod([(0, -0.07, 0.04), (0, -0.075, 0.165)], [0.09, 0.07], seg=10, flat=0.45), M['maw'])
jaw = joint('J_jaw', (0, -0.09, 0.06), head)
Jw = Sculpt('mandibula_morcegosa')
Jw.chain([(0, -0.02, -0.02), (0, -0.05, 0.09)], [0.08, 0.05], step=0.45)
Jw.build(jaw, M['skin'], 350, res=0.008, smooth=2, color=skin_color)
for k in range(9):  # a BARBA de tentáculos pretos, comprida, que enrola na ponta
    a = (k - 4) * 0.26
    b = Vector((math.sin(a) * 0.07, -0.02, 0.09 + 0.02 * math.cos(a)))
    L = 0.36 - abs(k - 4) * 0.025
    sx = math.sin(a) * 0.16
    w = 0.035 * (1 if k % 2 else -1)
    tube(jaw, f'tentaculo{k}', [b, b + Vector((sx * 0.4 + w, -L * 0.3, 0.06)), b + Vector((sx * 0.8 - w, -L * 0.65, 0.05)), b + Vector((sx * 1.2 + w * 0.4, -L * 0.95, 0.07)), b + Vector((sx * 1.4 + w * 1.6, -L * 0.9, 0.12))], [0.026, 0.024, 0.018, 0.011, 0.002], M['tentacle'], n=11)

# ---------------- os BRAÇOS de morcego apoiados como patas: o antebraço e a mão de dedos com membrana
from npc_lib import T

for nm, s in (('FL', 1), ('FR', -1)):
    hip = joint(f'J_leg{nm}', (s * 0.24, 0.14, 0.16), torso)
    elbow = (s * 0.36, 0.0, 0.06)
    U = Sculpt(f'braco{nm}_morcegosa')
    U.chain([(0, 0, 0), (s * 0.18, 0.05, 0.02), elbow], [0.12, 0.1, 0.078], step=0.45)
    U.build(hip, M['skin'], 450, res=0.01, smooth=2, disp=lambda p: 0.004 * n3(p, 14), color=skin_color)
    knee = joint(f'J_knee{nm}', elbow, hip)
    wrist = Vector((s * 0.06, -0.52, 0.14))
    L = Sculpt(f'antebraco{nm}_morcegosa')
    L.chain([(0, 0, 0), tuple(wrist * 0.45 + Vector((s * 0.03, 0, 0))), tuple(wrist)], [0.08, 0.076, 0.05], step=0.45)
    mao(L, knee, 'garra', wrist + Vector((0, -0.05, 0.04)), (s * 0.15, 0, 1), (1, 0, 0), M['claw'], 'l', 1.6, n=5, spread=0.36)
    L.build(knee, M['skin'], 1000, res=0.009, smooth=2, disp=lambda p: 0.004 * n3(p, 14), color=skin_color)
    # a MEMBRANA dobrada do cotovelo ao pulso, recortada em pontas (a asa atrofiada da miniatura)
    R_ = [Vector((0, 0.04, -0.02)), Vector((s * 0.02, -0.26, 0.03)), Vector((s * 0.05, -0.48, 0.1))]
    E_ = [Vector((s * 0.16, 0.1, -0.12)), Vector((s * 0.3, -0.12, -0.14)), Vector((s * 0.17, -0.2, -0.08)), Vector((s * 0.29, -0.4, -0.06)), Vector((s * 0.13, -0.44, 0.04))]
    V = [R_[0], E_[0], E_[1], R_[1], E_[2], E_[3], R_[2], E_[4]]
    F_ = [(0, 1, 2), (0, 2, 3), (3, 2, 4), (3, 4, 5), (3, 5, 6), (6, 5, 7)]
    add(knee, 'membrana', ([tuple(T(*v)) for v in V], F_, [(0, 0)] * len(V)), M['membrane'])
    for k, e in enumerate((E_[0], E_[1], E_[3])):
        add(knee, f'vareta{k}', rod([tuple(R_[min(k, 1)]), tuple(e)], [0.02, 0.006], seg=5), M['skinD'])

# ---------------- as ASAS DE MARIPOSA (a miniatura): duas folhas de cada lado, planas e com as duas faces desenhadas
from npc_lib import T


def leaf(jnt, name, pts, z, mat, inset=1.0, center=None):
    """polígono em leque nas duas faces (z e -z): pts em (x, y) locais da asa"""
    c = center or (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    q = [(c[0] + (x - c[0]) * inset, c[1] + (y - c[1]) * inset) for x, y in pts]
    for k, zz in enumerate((z, -z)):
        V = [tuple(T(c[0], c[1], zz - 0.03))] + [tuple(T(x, y, zz - 0.03)) for x, y in q]
        F = [(0, i + 1, (i + 1) % len(q) + 1) for i in range(len(q))]
        add(jnt, f'{name}{k}', (V, F, [(0, 0)] * len(V)), mat)


def smooth_poly(P, it=2):
    for _ in range(it):
        P = [r for a, b in zip(P, P[1:] + P[:1]) for r in ((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25), (a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75))]
    return P


for nm, s in (('L', 1), ('R', -1)):
    wj = joint(f'J_wing{nm}', (s * 0.12, 0.24, -0.04), torso)
    ca, sa = math.cos(0.42), math.sin(0.42)  # abertas em V
    rt = lambda x, y: (x * ca + y * sa, -x * sa + y * ca)
    m = lambda P, s=s: [(s * rt(x * 1.3, y * 1.12)[0], rt(x * 1.3, y * 1.12)[1]) for x, y in P]  # largas como na miniatura
    # a asa de cima: estreita na raiz, sobe e abre até a ponta larga; a de baixo, menor e redonda
    up = smooth_poly([(0.0, 0.0), (0.1, 0.42), (0.36, 0.98), (0.62, 1.2), (0.86, 1.06), (0.84, 0.62), (0.6, 0.26), (0.24, 0.0)])
    low = smooth_poly([(0.02, 0.06), (0.4, 0.2), (0.74, 0.12), (0.8, -0.16), (0.56, -0.36), (0.24, -0.26)])
    leaf(wj, 'baixoB', m(low), 0.004, M['pale'])
    leaf(wj, 'cimaB', m(up), 0.007, M['pale'])
    # as CÉLULAS cinza, separadas pela borda clara e pelas nervuras
    for k, (P, mt) in enumerate((
        ([(0.07, 0.12), (0.14, 0.42), (0.34, 0.84), (0.42, 0.72), (0.26, 0.4)], 'cellD'),
        ([(0.12, 0.09), (0.3, 0.4), (0.46, 0.68), (0.6, 0.66), (0.42, 0.34)], 'cell'),
        ([(0.18, 0.07), (0.46, 0.32), (0.64, 0.62), (0.74, 0.58), (0.56, 0.3), (0.28, 0.08)], 'cellD'),
    )):
        leaf(wj, f'cel{k}', m(smooth_poly(P, 1)), 0.0105, M[mt])
    for k, (P, mt) in enumerate((
        ([(0.12, 0.03), (0.4, 0.13), (0.66, 0.06), (0.4, -0.02)], 'cell'),
        ([(0.14, -0.02), (0.4, -0.06), (0.66, -0.02), (0.68, -0.14), (0.4, -0.16)], 'cellD'),
        ([(0.18, -0.09), (0.4, -0.2), (0.6, -0.2), (0.52, -0.28), (0.28, -0.22)], 'cell'),
    )):
        leaf(wj, f'celb{k}', m(smooth_poly(P, 1)), 0.0075, M[mt])
    # o "OLHO": quadrado de cantos redondos, escuro, com o anel claro e a mancha cinza em volta
    e = (0.62, 0.92)
    for k, (r, mt, zz) in enumerate(((0.165, 'cell', 0.0105), (0.125, 'pale', 0.013), (0.09, 'veinw', 0.0155))):
        sq = [(e[0] + r * math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t)), e[1] + r * math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t))) for t in (i / 16 * math.tau for i in range(16))]
        leaf(wj, f'olhoAsa{k}', m(sq), zz, M[mt])
    for k, P in enumerate((((0.02, 0.02), (0.14, 0.5), (0.44, 1.02)), ((0.04, 0.02), (0.36, 0.44), (0.5, 0.8)), ((0.06, 0.02), (0.48, 0.34), (0.8, 0.62)), ((0.05, 0.03), (0.4, 0.02), (0.76, 0.0)), ((0.05, 0.0), (0.36, -0.12), (0.64, -0.26)))):
        q = [(x, y, -0.03) for x, y in m(P)]
        add(wj, f'nerv{k}', rod(curve(*q, 7), [0.016, 0.0155, 0.0145, 0.013, 0.012, 0.011, 0.005], seg=6), M['veinw'])
    for k in range(9):  # o tufo escuro na raiz da asa
        a = k / 9 * math.pi - 0.4
        add(wj, f'tufo{k}', rod([(0, 0.02, -0.02), (s * math.cos(a) * 0.12, 0.02 + math.sin(a) * 0.12, -0.03), (s * math.cos(a) * 0.22, 0.02 + math.sin(a) * 0.24, -0.05)], [0.04, 0.03, 0.001], seg=5), M['mane'])

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
