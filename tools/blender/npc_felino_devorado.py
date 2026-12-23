"""
FELINO DEVORADO (o bestiário do Sertão do Quibungo; artes em Referencias visuais/Personagens/sertao-hexatombe-bestiario):
a jaguatirica tomada pelo Sangue. REFEITO em 2026-12-23 do zero (dono: os mobs do Sertão são os principais a melhorar) —
antes era o cão da tinta pintado de laranja, com chifres de boi. Como na arte:
  - o corpo de onça comprido, vermelho com manchas pretas, as patas desbotando para o rosado com veias saltadas;
  - o PESCOÇO é uma coluna grossa de carne sem pele, larga como o peito, e nela há DUAS bocas: a de cima, com o crânio do
    gato escancarado, e a da garganta, em pé, com presas de um palmo e a língua comprida enrolada para fora;
  - do alto da coluna saem dois BRAÇOS-CHIFRE que sobem em arco e fecham em garra; pelos lados descem garras menores;
  - o RABO dá um S mais alto que ele, de anéis escuros, com a ponta em carne viva e a lâmina de osso; a carne pinga.
Juntas do InkBeast (src/combat/beasts.js): body, torso, head (a coluna do pescoço), jaw (o queixo da boca da garganta, com
a língua), legFL/FR/BL/BR + knee*, tail.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import rod, joint, add, finish
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, limb_fibers, white_vcols
from npc_fera_lib import pal, clamp01, smooth, radii, tube, claw, vein, drips, paw, paw_claws, cat_skull, spots

npc_sculpt_lib.BUDGET = 0.58  # vem em bando: malha mais leve

random.seed(61)
reset()
M = {
    'fur': vcol_material('fur_felino', 0.8),
    'raw': vcol_material('raw_felino', 0.4),
    'skull': vcol_material('skullbone_felino', 0.6),
    'bone': material('bone_felino', '#c79f5e', 0.45),
    'tooth': material('tooth_felino', '#d9bd86', 0.35),
    'claw': material('claw_felino', '#3a2a22', 0.4),
    'maw': material('maw_felino', '#1c0408', 0.7),
    'tongue': material('lingua_felino', '#a83a58', 0.35),
    'vein': material('vein_felino', '#b8323c', 0.4),
    'veinp': material('vein2_felino', '#6a2a58', 0.4),
    'goo': material('goo_felino', '#7c0c18', 0.2),
}
C = pal(fur='#84291a', back='#5e1a12', belly='#6e2824', pale='#8f5c4e', spot='#180807', raw='#861a26', rawD='#3a0814', rawL='#b03e3c', purple='#6a2350', bone='#cda45e', boneD='#7a4a26', band='#2c1512')
TY = 0.86


def raw_color(k):
    """carne viva: k = 1 na crista da fibra, 0 no sulco"""
    return lambda p: C['rawD'].lerp(C['raw'], clamp01(k(p) * 1.3)).lerp(C['rawL'], clamp01(k(p) - 0.6) * 0.9).lerp(C['purple'], clamp01(n3(p, 5) * 1.6 - 0.1) * 0.6)


def fur_color(p, off, S=None, z0=None):
    """p local + a posição da junta no corpo: manchas no dorso, carne perto do pescoço, patas claras embaixo"""
    w = Vector((p.x + off[0], p.y + off[1], p.z + off[2]))
    c = C['fur'].lerp(C['back'], clamp01((w.y - 0.86) * 4)).lerp(C['belly'], clamp01((0.8 - w.y) * 2) * (1 if abs(w.x) < 0.14 else 0.3))
    c = c.lerp(C['pale'], clamp01((0.5 - w.y) * 2.6))
    c = c.lerp(C['spot'], spots(w, 9.0) * clamp01((w.y - 0.2) * 4))
    r = clamp01((w.z - 0.3) * 5 + (w.y - 0.86) * 3 + n3(w, 7) * 1.2)  # a pele rasgada em volta da coluna
    f = ridge(math.atan2(w.x, w.y - 0.8) * 14 + n3(w, 6) * 2, 2)
    return c.lerp(C['rawD'].lerp(C['raw'], f), r)


def fur_disp(p):
    return 0.005 * n3(p, 24) + 0.012 * n3(p, 7)


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)
B = Sculpt('tronco_felino')
B.chain([(0, 0.02, 0.36), (0, 0.04, 0.12), (0, 0.06, -0.24), (0, 0.03, -0.56)], [0.23, 0.195, 0.15, 0.17], 'fur', step=0.4)
B.ell((0, -0.07, 0.26), (0.2, 0.25, 0.25), 'fur')  # o peito fundo; a barriga sobe
B.ell((0, 0.14, 0.3), (0.2, 0.13, 0.2), 'fur')  # a cernelha
B.ell((0, 0.06, -0.52), (0.18, 0.17, 0.19), 'fur')
trunk = B.build(torso, M['fur'], 4200, res=0.012, smooth=3, disp=fur_disp, color=lambda p, S: fur_color(p, (0, TY, 0)))
for i in range(7):  # a espinha marcada
    z = 0.1 - i * 0.1
    add(torso, f'vertebra{i}', rod([(0, 0.24 - i * 0.004, z + 0.03), (0, 0.275 - i * 0.006, z - 0.02), (0, 0.24 - i * 0.004, z - 0.06)], [0.02, 0.014, 0.002], seg=5), M['bone'])
for s in (1, -1):
    for i in range(3):
        vein(torso, f'veia{s}{i}', trunk, [(s * 0.1, 0.16 - i * 0.1, 0.42), (s * 0.26, 0.05 - i * 0.07, 0.24), (s * 0.24, -0.02 - i * 0.03, 0.02), (s * 0.2, 0.05 - i * 0.05, -0.22 - i * 0.06)], 0.012, M['vein'])
drips(torso, [(random.uniform(-0.16, 0.16), -0.26, random.uniform(0.1, 0.46)) for _ in range(9)], M['goo'])

# ================================================================ as pernas
for nm, s, z in (('FL', 1, 0.3), ('FR', -1, 0.3), ('BL', 1, -0.54), ('BR', -1, -0.54)):
    front = nm[0] == 'F'
    hx, hy = (0.17, 0.0) if front else (0.12, 0.03)
    hip = joint(f'J_leg{nm}', (s * hx, hy, z), torso)
    L = Sculpt(f'coxa{nm}_felino')
    kn = (s * 0.06, -0.38, -0.05) if front else (s * 0.05, -0.34, 0.15)
    if front:
        L.ell((s * 0.02, -0.04, 0.0), (0.1, 0.18, 0.14), 'fur')
        L.chain([(s * 0.02, -0.1, 0), kn], [0.1, 0.062], 'fur')
    else:
        L.ell((s * 0.03, -0.08, 0.02), (0.1, 0.2, 0.17), 'fur')
        L.chain([(s * 0.03, -0.14, 0.05), kn], [0.12, 0.07], 'fur')
    o = (s * hx, TY + hy, z)
    L.build(hip, M['fur'], 1000, res=0.011, smooth=3, disp=fur_disp, color=lambda p, S, o=o: fur_color(p, o))
    knee = joint(f'J_knee{nm}', kn, hip)
    K = Sculpt(f'canela{nm}_felino')
    foot_y = -(TY + hy + kn[1]) + 0.045
    if front:
        K.chain([(0, 0, 0), (0, -0.1, 0.0), (0, foot_y + 0.09, 0.03), (0, foot_y, 0.06)], [0.064, 0.062, 0.043, 0.05], 'fur')
        c = (0, foot_y, 0.09)
    else:  # o jarrete alto do gato
        K.chain([(0, 0, 0), (0, -0.14, -0.13), (0, -0.23, -0.21)], [0.07, 0.05, 0.04], 'fur')
        K.chain([(0, -0.23, -0.21), (0, foot_y + 0.03, -0.15)], [0.042, 0.044], 'fur')
        c = (0, foot_y, -0.1)
    tips = paw(K, c, 1.0, 'fur', out=s * 0.15)
    ok = (o[0] + kn[0], o[1] + kn[1], o[2] + kn[2])
    shin = K.build(knee, M['fur'], 1000, res=0.01, smooth=2, disp=fur_disp, color=lambda p, S, o=ok: fur_color(p, o))
    paw_claws(knee, f'garra{nm}', tips, M['claw'])
    for i in range(2):
        z1 = 0.05 if front else -0.1
        vein(knee, f'veiaP{i}', shin, [(s * 0.05, -0.02, 0.05 - i * 0.1), (s * 0.06, foot_y * 0.5, z1 - i * 0.05), (s * 0.03, foot_y + 0.06, z1 + 0.06)], 0.0085, M['vein'], n=9)

# ================================================================ a COLUNA do pescoço, com as duas bocas
head = joint('J_head', (0, 0.1, 0.4), torso)
N = Sculpt('coluna_felino')
N.chain([(0, -0.14, -0.04), (0, 0.14, 0.02), (0, 0.42, 0.02), (0, 0.66, 0.0)], [0.21, 0.185, 0.16, 0.165], 'raw', step=0.4)
N.ell((0, 0.74, -0.03), (0.21, 0.1, 0.14), 'raw')  # o alto abre como um capuz
N.ell((0, 0.05, 0.13), (0.18, 0.15, 0.13), 'raw')  # a bochecha da boca da garganta
N.ell((0, 0.36, 0.13), (0.13, 0.07, 0.09), 'raw')  # o lábio de cima dela
N.ell((0, 0.2, 0.24), (0.115, 0.12, 0.13), 'raw', neg=True)
N.ell((0, 0.56, 0.2), (0.085, 0.115, 0.13), 'raw', neg=True)  # a goela da boca de cima
fib = limb_fibers((0, -0.2, 0), (0, 0.8, 0), 13, 1.2, 0.026, 2)
fibk = limb_fibers((0, -0.2, 0), (0, 0.8, 0), 13, 1.2, 1.0, 2)
rc = raw_color(lambda p: fibk(p) + 0.35)
col = N.build(head, M['raw'], 3600, res=0.0105, smooth=2, disp=lambda p: fib(p) + 0.008 * n3(p, 15), color=lambda p, S: rc(p))
add(head, 'goela1', rod([(0, 0.2, 0.06), (0, 0.2, 0.16)], [0.1, 0.105], seg=14), M['maw'])
add(head, 'goela2', rod([(0, 0.56, 0.04), (0, 0.56, 0.13)], [0.075, 0.085], seg=12), M['maw'])
# a cabeça do gato: o crânio jogado para trás e as presas de baixo cravadas na carne
sk_c = lambda p, S: C['bone'].lerp(C['boneD'], clamp01(0.35 + n3(p, 11) * 1.3)).lerp(C['raw'], clamp01((0.02 - p.z) * 9 + n3(p, 13)) * 0.8)
cat_skull(head, 'cranio_felino', M['skull'], sk_c, M['bone'], M['maw'], M['tooth'], k=1.12, at=(0, 0.655, 0.07), target=1000, up=0.38)
for s in (1, -1):
    claw(head, f'caninoB{s}', [(s * 0.055, 0.43, 0.2), (s * 0.06, 0.51, 0.24), (s * 0.05, 0.57, 0.225)], 0.017, M['tooth'], n=5)
    for i in range(3):
        claw(head, f'denteB{s}{i}', [(s * (0.03 + i * 0.026), 0.43 + i * 0.03, 0.205 - i * 0.03), (s * (0.028 + i * 0.02), 0.485 + i * 0.03, 0.215 - i * 0.03)], 0.011, M['tooth'], n=3, seg=5)
    # os tendões esticados do crânio até a garganta
    for i in range(3):
        tube(head, f'tendao{s}{i}', [(s * (0.1 + i * 0.012), 0.69, 0.13 - i * 0.05), (s * (0.115 + i * 0.015), 0.55, 0.15 - i * 0.05), (s * (0.1 + i * 0.015), 0.4, 0.15 - i * 0.04)], [0.018, 0.01, 0.018], M['vein'], n=7, seg=5)
# as presas compridas da boca da garganta: as de cima descem do lábio, abertas em leque
for i in range(9):
    a = (i - 4) * 0.33
    b = Vector((math.sin(a) * 0.125, 0.33 - 0.025 * abs(i - 4) * 0.8, 0.09 + math.cos(a) * 0.115))
    L = 0.15 - 0.012 * abs(i - 4)
    claw(head, f'presaC{i}', [b, b + Vector((math.sin(a) * 0.05, -L * 0.45, 0.05)), b + Vector((math.sin(a) * 0.02, -L, 0.035))], 0.019, M['tooth'], n=6)

jaw = joint('J_jaw', (0, 0.1, 0.06), head)
Q = Sculpt('queixo_felino')
arc = [(math.sin(a) * 0.15, -0.02 - 0.03 * math.cos(a), 0.02 + math.cos(a) * 0.17) for a in (-1.45, -0.9, -0.3, 0.3, 0.9, 1.45)]
Q.chain(arc, [0.045, 0.05, 0.055, 0.055, 0.05, 0.045], 'raw')
Q.ell((0, -0.06, 0.08), (0.13, 0.05, 0.12), 'raw')
Q.build(jaw, M['raw'], 700, res=0.01, smooth=2, disp=lambda p: 0.008 * n3(p, 17), color=lambda p, S: rc(p + Vector((0, 0.1, 0))))
for i in range(9):
    a = (i - 4) * 0.33
    b = Vector((math.sin(a) * 0.145, -0.01, 0.02 + math.cos(a) * 0.17))
    L = 0.125 - 0.009 * abs(i - 4)
    claw(jaw, f'presaB{i}', [b, b + Vector((math.sin(a) * 0.05, L * 0.45, 0.045)), b + Vector((math.sin(a) * 0.02, L, 0.03))], 0.018, M['tooth'], n=6)
tube(jaw, 'lingua', [(0, 0.03, 0.03), (0.01, 0.06, 0.2), (0.06, 0.03, 0.38), (0.17, 0.0, 0.5), (0.28, 0.07, 0.52), (0.36, 0.02, 0.5), (0.36, -0.12, 0.5), (0.29, -0.2, 0.5)], [0.05, 0.052, 0.044, 0.036, 0.03, 0.025, 0.018, 0.005], M['tongue'], n=22, seg=9, flat=0.8)
drips(jaw, [(-0.08, -0.08, 0.14), (0.05, -0.09, 0.18), (0.1, -0.08, 0.1)], M['goo'], 0.1, 0.24, 0.01)

# os BRAÇOS-CHIFRE: saem do alto, dobram num cotovelo e sobem fechando em garra
for s in (1, -1):
    A = Sculpt(f'chifre{s}_felino')
    P = [(s * 0.12, 0.72, -0.05), (s * 0.28, 0.73, -0.07), (s * 0.44, 0.74, -0.06), (s * 0.52, 0.88, -0.03), (s * 0.53, 1.06, 0.02), (s * 0.45, 1.16, 0.06)]
    A.chain(smooth(P, 9), radii([0.075, 0.05, 0.058, 0.045, 0.038, 0.032], 9), 'raw')
    A.ell((s * 0.47, 0.76, -0.05), 0.07, 'raw')  # o cotovelo
    f1 = limb_fibers(P[0], P[-1], 7, 3, 1.0, 2)
    rc1 = raw_color(lambda p, f1=f1: f1(p) + 0.45)
    A.build(head, M['raw'], 700, res=0.009, smooth=2, disp=lambda p, f1=f1: 0.012 * f1(p), color=lambda p, S, rc1=rc1: rc1(p).lerp(C['bone'], clamp01((p.y - 1.0) * 5) * 0.6))
    claw(head, f'chifreGarra{s}', [(s * 0.47, 1.15, 0.05), (s * 0.35, 1.22, 0.1), (s * 0.24, 1.15, 0.16), (s * 0.2, 1.03, 0.18)], 0.034, M['bone'], n=9, seg=8)
    claw(head, f'chifreEsporao{s}', [(s * 0.5, 0.76, -0.06), (s * 0.6, 0.78, -0.08), (s * 0.65, 0.86, -0.07)], 0.02, M['bone'], n=5)
    # as garras menores, descendo pelos lados
    for i, (y, z, L) in enumerate(((0.58, -0.03, 1.5), (0.42, 0.05, 1.05), (0.25, -0.05, 1.45), (0.08, 0.05, 1.0))):
        x0 = 0.13 + 0.015 * i
        G = [(s * x0, y, z), (s * (x0 + 0.1 * L), y - 0.015, z + 0.015), (s * (x0 + 0.17 * L), y + 0.05 * L, z + 0.03)]
        tube(head, f'dedo{s}{i}', G, [0.045, 0.026, 0.024], M['vein'], n=7, seg=7)
        e = Vector(G[-1])
        claw(head, f'dedoGarra{s}{i}', [e - Vector((s * 0.01, 0.01, 0)), e + Vector((s * 0.0, 0.05 * L, 0.02)), e + Vector((-s * 0.055 * L, 0.085 * L, 0.04))], 0.02, M['bone'], n=6)
    for i in range(2):
        vein(head, f'veiaC{s}{i}', col, [(s * 0.1, 0.7, -0.1 + i * 0.1), (s * 0.17, 0.45, -0.06 + i * 0.09), (s * 0.18, 0.15, -0.1 + i * 0.12), (s * 0.17, -0.1, -0.04)], 0.0105, M['veinp'], n=14)
vein(head, 'veiaNuca', col, [(0, 0.8, -0.15), (0.02, 0.5, -0.17), (-0.02, 0.2, -0.17), (0, -0.05, -0.2)], 0.013, M['veinp'], n=14)

# ================================================================ o RABO em S, com os anéis, a ponta em carne viva e a lâmina
tail = joint('J_tail', (0, 0.1, -0.68), torso)
P = smooth([(0, 0, 0.06), (0, -0.16, -0.12), (0, -0.52, -0.34), (0, -0.66, -0.66), (0, -0.42, -0.98), (0, -0.05, -0.98), (0, 0.2, -0.78), (0, 0.5, -0.78), (0, 0.85, -0.98), (0, 1.08, -0.86), (0, 1.12, -0.6)], 46)
R_ = radii([0.062, 0.052, 0.046, 0.042, 0.038, 0.036, 0.036, 0.036, 0.038, 0.042, 0.034], 46)


def arclen(p):
    return min(range(46), key=lambda i: (Vector(P[i]) - p).length_squared) / 45


def tail_color(p, S):
    t = arclen(p)
    c = C['fur'].lerp(C['pale'], clamp01(t * 1.4) * 0.6)
    c = c.lerp(C['band'], clamp01((math.sin(t * 62) + n3(p, 20)) * 3) * clamp01((t - 0.12) * 8))
    return c.lerp(C['rawD'].lerp(C['rawL'], clamp01(0.4 + n3(p, 18) * 1.5)), clamp01((t - 0.84) * 12))


Tl = Sculpt('rabo_felino')
Tl.chain(P, R_, 'fur', step=0.6)
Tl.build(tail, M['fur'], 2000, res=0.0105, smooth=2, disp=lambda p: 0.004 * n3(p, 20), color=tail_color)
claw(tail, 'lamina', [(0, 1.13, -0.66), (0, 1.08, -0.5), (0, 0.9, -0.36), (0, 0.62, -0.3)], 0.048, M['bone'], n=12, seg=8)
claw(tail, 'laminaDente', [(0, 1.04, -0.47), (0, 1.03, -0.38), (0, 0.98, -0.34)], 0.018, M['bone'], n=5)
drips(tail, [(0, 1.07, -0.72), (0.02, 1.06, -0.8), (-0.02, 1.04, -0.88), (0, 1.07, -0.62)], M['goo'], 0.06, 0.18, 0.009)

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
