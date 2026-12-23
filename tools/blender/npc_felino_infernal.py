"""
FELINO INFERNAL (só no Aniquilação, Sertão do Quibungo; artes em Referencias visuais/Personagens/sertao-hexatombe-bestiario).
REFEITO em 2026-12-23 do zero — antes era o Zumbi de Sangue com uma crista. Como na arte:
  - todo em carne viva e veias roxas, AGACHADO, com o peso nos braços compridos que terminam em patas de gato;
  - as costelas aparecem no tronco seco e a cintura é só espinha e tripa;
  - do peito para cima ele se abriu: um LEQUE de costelas de carne com pontas de osso, dos dois lados do pescoço, com o
    buraco de presas penduradas embaixo; por cima do leque sobem dois braços de garra;
  - a cabeça é um crânio pequeno de felino, de boca escancarada para o alto;
  - a espinha de osso corre pelas costas e o RABO comprido faz um S, com a lâmina serrilhada na ponta.
Juntas do Zumbi de Sangue (src/combat/npcs.js, BloodZombie.pose) + tail/tail2: body, chest, neck, jaw, sh/el/hand L e R,
hip/knee L e R. Em pé e de membros retos; quem agacha é o jogo (BLOOD_ZOMBIE.felinoInfernal.crouch).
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
from npc_fera_lib import pal, clamp01, smooth, radii, tube, claw, vein, drips, paw, paw_claws, cat_skull

npc_sculpt_lib.BUDGET = 0.58  # vem em bando: malha mais leve

random.seed(77)
reset()
M = {
    'raw': vcol_material('raw_felinoinf', 0.4),
    'skull': vcol_material('skullbone_felinoinf', 0.6),
    'bone': material('bone_felinoinf', '#b98f52', 0.45),
    'tooth': material('tooth_felinoinf', '#d6b67c', 0.35),
    'claw': material('claw_felinoinf', '#2c1e1a', 0.4),
    'maw': material('maw_felinoinf', '#180306', 0.7),
    'vein': material('vein_felinoinf', '#6d2a63', 0.4),
    'goo': material('goo_felinoinf', '#6a0812', 0.2),
}
C = pal(raw='#741a1b', rawD='#2c060a', rawL='#a03c33', purple='#5c1f4c', bone='#b88a4e', boneD='#6a3c20', pale='#8c5a4c')
THIGH, SHIN = 0.5, 0.48  # (= BLOOD_ZOMBIE.weak.leg)
UP_L, FORE_L = 0.56, 0.52


def flesh(k, S=None, p=None):
    c = C['rawD'].lerp(C['raw'], clamp01(k * 1.4)).lerp(C['rawL'], clamp01(k - 0.6) * 0.9)
    return c.lerp(C['purple'], clamp01(n3(p, 4.5) * 1.5 - 0.15) * 0.5) if p is not None else c


def limb(jnt, name, P, rs, n, twist, target, amp=0.012, extra=None, pale=None):
    """um membro em carne viva: a cadeia, as fibras torcidas e a cor pelo relevo"""
    S = Sculpt(name)
    S.chain(P, rs, 'raw', step=0.45)
    tips = extra(S) if extra else None
    f = limb_fibers(P[0], P[-1], n, twist, 1.0, 2)
    ob = S.build(jnt, M['raw'], target, res=0.0105, smooth=2, disp=lambda p: amp * f(p) + 0.006 * n3(p, 13),
                 color=lambda p, S_: flesh(f(p) + 0.4, p=p).lerp(C['pale'], pale(p) if pale else 0))
    return ob, tips


body = joint('J_body', (0, 0, 0))
chest = joint('J_chest', (0, THIGH + SHIN, 0), body)
# ---------------------------------------------------------------- o tronco seco: bacia, cintura de espinha e as COSTELAS
T_ = Sculpt('tronco_felinoinf')
T_.ell((0, 0.02, 0.0), (0.15, 0.11, 0.12), 'raw')
T_.chain([(0, 0.08, -0.02), (0, 0.2, -0.05), (0, 0.32, -0.03)], [0.085, 0.07, 0.1], 'gut')
T_.ell((0, 0.45, 0.02), (0.2, 0.19, 0.18), 'rib')
T_.ell((0, 0.58, 0.02), (0.21, 0.13, 0.16), 'rib')
for s in (1, -1):
    T_.chain([(s * 0.08, 0.68, 0.0), (s * 0.24, 0.66, 0.02)], [0.12, 0.105], 'raw')  # os ombros


def ribk(p):
    """1 na costela, 0 no vão; descem para os lados"""
    return ridge((p.y + 0.35 * abs(p.x) - 0.12 * p.z) * 88, 1)


def rib_w(p):
    return clamp01((p.y - 0.3) * 9) * clamp01((0.64 - p.y) * 9) * clamp01(1.3 - abs(p.x) * 4.5 + 0.3)


def torso_disp(p):
    w = rib_w(p)
    return 0.02 * (ribk(p) - 0.45) * w + 0.01 * (ridge(p.x * 60 + p.y * 25 + n3(p, 6) * 3, 2) - 0.3) * (1 - w) + 0.006 * n3(p, 12)


def torso_col(p, S):
    w = rib_w(p)
    k = ribk(p)
    bone = C['rawD'].lerp(C['boneD'], clamp01(k * 2)).lerp(C['bone'], clamp01(k * 1.6 - 0.8))
    meat = flesh(ridge(p.x * 60 + p.y * 25 + n3(p, 6) * 3, 2) + 0.35, p=p)
    if S.field(p).get('gut', 0) > 0.8:
        meat = meat.lerp(C['rawD'], 0.55)
    return meat.lerp(bone, w)


tr = T_.build(chest, M['raw'], 3000, res=0.0105, smooth=2, disp=torso_disp, color=torso_col)
for i in range(5):  # as tripas da cintura
    a = i * 1.25
    tube(chest, f'tripa{i}', [(0.07 * math.sin(a), 0.12 + i * 0.035, 0.05), (0.09 * math.cos(a), 0.15 + i * 0.035, 0.07), (-0.07 * math.sin(a + 0.6), 0.13 + i * 0.04, 0.05)], [0.02, 0.026, 0.018], M['vein'] if i % 2 else M['goo'], n=8)
drips(chest, [(x, 0.32, 0.12) for x in (-0.12, -0.05, 0.03, 0.1)], M['goo'], 0.05, 0.16, 0.009)
for i in range(13):  # a espinha de osso, das cadeiras à nuca
    y = 0.0 + i * 0.083
    z = -0.12 - 0.085 * math.sin(clamp01((y - 0.2) / 0.5) * math.pi) - (0.03 if y > 0.7 else 0)
    L = 0.06 + 0.03 * math.sin(i * 1.9)
    claw(chest, f'espinha{i}', [(0, y - 0.02, z + 0.05), (0, y + 0.02, z - 0.02), (0, y + 0.055, z - L)], 0.034, M['bone'], n=5)

# ---------------------------------------------------------------- o LEQUE: o peito aberto para cima
F = Sculpt('leque_felinoinf')
F.chain([(0, 0.66, 0.06), (0, 0.86, 0.04), (0, 1.02, 0.02)], [0.13, 0.11, 0.085], 'raw')
ROWS = [  # (y no esterno, x e y da ponta, z da ponta, garra)
    (0.64, 0.36, 0.66, 0.1, 0.15), (0.7, 0.43, 0.79, 0.08, 0.18), (0.77, 0.47, 0.92, 0.05, 0.19), (0.84, 0.48, 1.06, 0.01, 0.2), (0.92, 0.42, 1.19, -0.03, 0.17)]
for s in (1, -1):
    for y0, x1, y1, z1, _ in ROWS:
        F.chain([(s * 0.03, y0, 0.09), (s * x1 * 0.5, (y0 + y1) / 2 - 0.02, 0.05 + z1 * 0.3), (s * x1, y1, z1)], [0.05, 0.042, 0.03], 'raw')
        F.chain([(s * 0.04, y0 + 0.02, -0.07), (s * x1 * 0.55, (y0 + y1) / 2, -0.05), (s * x1 * 0.94, y1 - 0.01, z1 - 0.02)], [0.05, 0.04, 0.026], 'raw')
F.ell((0, 0.68, 0.19), (0.12, 0.1, 0.09), 'raw', neg=True)  # o buraco embaixo do leque


def fan_k(p):
    """fibras que correm do esterno para as pontas"""
    a = math.atan2(p.y - 0.62, abs(p.x) + 0.05)
    return ridge(a * 22 + n3(p, 7) * 2.2, 2)


fan = F.build(chest, M['raw'], 3400, res=0.0115, smooth=2, disp=lambda p: 0.013 * (fan_k(p) - 0.3) + 0.006 * n3(p, 14), color=lambda p, S: flesh(fan_k(p) + 0.32, p=p))
add(chest, 'buraco', rod([(0, 0.68, 0.08), (0, 0.68, 0.135)], [0.1, 0.1], seg=12), M['maw'])
for i in range(5):  # as vísceras escuras lá dentro
    add(chest, f'viscera{i}', rod([((i - 2) * 0.034, 0.7 + 0.02 * math.sin(i * 2), 0.1), ((i - 2) * 0.034, 0.7 + 0.02 * math.sin(i * 2), 0.165)], [0.036, 0.016], seg=8), M['goo'])
for i in range(8):  # as presas penduradas em volta do buraco
    a = (i - 3.5) * 0.36
    b = Vector((math.sin(a) * 0.13, 0.735 - 0.05 * abs(i - 3.5) * 0.7, 0.14))
    L = 0.19 - 0.014 * abs(i - 3.5)
    claw(chest, f'presaP{i}', [b, b + Vector((math.sin(a) * 0.03, -L * 0.5, 0.07)), b + Vector((-math.sin(a) * 0.02, -L, 0.06))], 0.019, M['tooth'], n=6)
for s in (1, -1):
    for i, (y0, x1, y1, z1, L) in enumerate(ROWS):  # as pontas de osso, viradas para a frente e para cima
        e = Vector((s * x1, y1, z1))
        d = Vector((s * 0.62, 0.35 + i * 0.12, 0.25)).normalized()
        claw(chest, f'ponta{s}{i}', [e - d * 0.05, e + d * L * 0.5, e + d * L * 0.95 + Vector((-s * 0.03, 0.03, 0.05))], 0.034, M['bone'], n=7, seg=8)
        e2 = Vector((s * x1 * 0.62, (y0 + y1) / 2 + 0.02, 0.1 + z1 * 0.4))
        claw(chest, f'pontaF{s}{i}', [e2, e2 + Vector((s * 0.06, 0.03, 0.09)), e2 + Vector((s * 0.13, 0.04, 0.12))], 0.021, M['bone'], n=5)
    # os dois BRAÇOS DE GARRA por cima do leque
    P = [(s * 0.13, 0.98, -0.05), (s * 0.3, 1.14, -0.08), (s * 0.4, 1.3, -0.07), (s * 0.42, 1.46, -0.03), (s * 0.38, 1.54, 0.0)]
    limb(chest, f'bracoGarra{s}_felinoinf', P, [0.075, 0.056, 0.046, 0.044, 0.036], 7, 2.5, 600)
    claw(chest, f'foice{s}', [(s * 0.39, 1.52, -0.01), (s * 0.3, 1.6, 0.05), (s * 0.18, 1.57, 0.12), (s * 0.11, 1.48, 0.15)], 0.036, M['bone'], n=9, seg=8)
    for i, t in enumerate((1.12, 1.24, 1.37)):
        x = 0.27 + 0.13 * (t - 1.1) / 0.3
        claw(chest, f'esporao{s}{i}', [(s * x, t, -0.05), (s * (x - 0.07), t + 0.035, -0.02), (s * (x - 0.1), t + 0.08, 0.0)], 0.018, M['bone'], n=5)
    vein(chest, f'veiaL{s}', fan, [(s * 0.06, 0.62, 0.12), (s * 0.15, 0.78, 0.12), (s * 0.28, 0.93, 0.1), (s * 0.4, 1.02, 0.06)], 0.011, M['vein'], n=12)
    vein(chest, f'veiaT{s}', tr, [(s * 0.24, 0.64, 0.12), (s * 0.18, 0.5, 0.18), (s * 0.14, 0.34, 0.16), (s * 0.1, 0.05, 0.1)], 0.01, M['vein'], n=12)

# ---------------------------------------------------------------- o pescoço e o crânio de felino berrando para o alto
neck = joint('J_neck', (0, 1.0, 0.03), chest)
limb(neck, 'pescoco_felinoinf', [(0, -0.05, 0), (0, 0.1, 0.0), (0, 0.22, 0.03)], [0.085, 0.066, 0.07], 9, 1.0, 600)
sk_c = lambda p, S: C['bone'].lerp(C['boneD'], clamp01(0.3 + n3(p, 11) * 1.4)).lerp(C['raw'], clamp01((0.0 - p.z) * 8 + n3(p, 13)) * 0.7)
cat_skull(neck, 'cranio_felinoinf', M['skull'], sk_c, M['bone'], M['maw'], M['tooth'], k=1.0, at=(0, 0.27, 0.02), target=1000, up=0.42)
jaw = joint('J_jaw', (0, 0.24, 0.03), neck)
JW = Sculpt('queixo_felinoinf')  # já nasce aberta: aponta para a frente e para baixo
JW.chain([(0.06, 0.0, 0.0), (0.05, -0.07, 0.09), (0.0, -0.12, 0.17), (-0.05, -0.07, 0.09), (-0.06, 0.0, 0.0)], [0.03, 0.026, 0.032, 0.026, 0.03], 'bone')
JW.ell((0, -0.09, 0.09), (0.045, 0.02, 0.07), 'bone')
JW.build(jaw, M['skull'], 400, res=0.008, smooth=2, color=sk_c)
for s in (1, -1):
    claw(jaw, f'caninoB{s}', [(s * 0.028, -0.1, 0.165), (s * 0.034, -0.045, 0.205), (s * 0.028, 0.0, 0.205)], 0.015, M['tooth'], n=5)
    for i in range(3):
        claw(jaw, f'denteB{s}{i}', [(s * (0.045 + i * 0.006), -0.08 + i * 0.022, 0.125 - i * 0.03), (s * (0.045 + i * 0.006), -0.04 + i * 0.022, 0.145 - i * 0.03)], 0.009, M['tooth'], n=3, seg=5)
    tube(neck, f'tendao{s}', [(s * 0.065, 0.27, 0.05), (s * 0.075, 0.2, 0.06), (s * 0.055, 0.1, 0.06)], [0.013, 0.008, 0.014], M['vein'], n=6, seg=5)

# ---------------------------------------------------------------- os braços compridos com patas
for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.29, 0.64, 0.03), chest)
    a, _ = limb(sh, f'braco{nm}_felinoinf', [(0, 0.03, 0), (s * 0.03, -UP_L * 0.35, 0.0), (0, -UP_L * 0.8, 0), (0, -UP_L, 0)], [0.105, 0.09, 0.062, 0.068], 8, 2.0, 1000, 0.015)
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    fore, _ = limb(el, f'antebraco{nm}_felinoinf', [(0, 0.01, 0), (s * 0.01, -FORE_L * 0.3, 0.01), (0, -FORE_L * 0.8, 0), (0, -FORE_L, 0.01)], [0.07, 0.076, 0.046, 0.05], 8, 2.5, 900, 0.013, pale=lambda p: clamp01((-p.y - 0.3) * 3) * 0.8)
    claw(el, 'esporaoCot', [(s * 0.02, 0.01, -0.04), (s * 0.05, 0.05, -0.1), (s * 0.06, 0.12, -0.12)], 0.026, M['bone'], n=5)
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.01), el)
    S = Sculpt(f'pata{nm}_felinoinf')
    S.chain([(0, 0.02, 0), (0, -0.04, 0.02)], [0.05, 0.052], 'pale')
    tips = paw(S, (0, -0.05, 0.05), 1.15)
    S.build(hand, M['raw'], 700, res=0.0095, smooth=2, disp=lambda p: 0.004 * n3(p, 20), color=lambda p, S_: C['pale'].lerp(C['raw'], clamp01(0.3 + n3(p, 9) * 1.2)))
    paw_claws(hand, 'garra', tips, M['claw'], 1.15)
    for i in range(2):
        vein(sh, f'veia{i}', a, [(s * 0.06, 0.05, 0.1 - i * 0.15), (s * 0.11, -0.2, 0.06 - i * 0.1), (s * 0.03, -0.4, 0.08 - i * 0.14), (0, -UP_L, 0.06 - i * 0.1)], 0.011, M['vein'])
        vein(el, f'veia{i}', fore, [(s * 0.02, 0.0, 0.08 - i * 0.14), (s * 0.08, -0.18, 0.05 - i * 0.08), (-s * 0.02, -0.34, 0.06 - i * 0.1), (s * 0.02, -0.5, 0.05)], 0.0095, M['vein'])

# ---------------------------------------------------------------- as pernas agachadas
for s, nm in ((1, 'L'), (-1, 'R')):
    hip = joint(f'J_hip{nm}', (s * 0.13, 0, 0), chest)
    th, _ = limb(hip, f'coxa{nm}_felinoinf', [(0, 0.02, 0), (s * 0.02, -THIGH * 0.4, 0.02), (0, -THIGH, 0)], [0.115, 0.1, 0.068], 8, 1.6, 900, 0.015)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0), hip)
    S = Sculpt(f'canela{nm}_felinoinf')
    S.chain([(0, 0, 0.0), (0, -SHIN * 0.35, -0.02), (0, -SHIN + 0.09, 0)], [0.07, 0.062, 0.042], 'raw')
    tips = paw(S, (0, -SHIN + 0.05, 0.04), 1.1)
    f = limb_fibers((0, 0, 0), (0, -SHIN, 0), 7, 1.5, 1.0, 2)
    sn = S.build(knee, M['raw'], 1000, res=0.0105, smooth=2, disp=lambda p: 0.011 * f(p) * clamp01((p.y + 0.4) * 8), color=lambda p, S_: flesh(f(p) + 0.4, p=p).lerp(C['pale'], clamp01((-p.y - 0.25) * 4) * 0.8))
    paw_claws(knee, 'garra', tips, M['claw'], 1.1)
    vein(hip, 'veia', th, [(s * 0.1, 0.0, 0.08), (s * 0.1, -0.2, 0.09), (0, -0.36, 0.08), (0.02, -0.5, 0.06)], 0.011, M['vein'])
    vein(knee, 'veia', sn, [(s * 0.05, 0, 0.05), (s * 0.06, -0.2, 0.04), (0, -0.36, 0.05)], 0.009, M['vein'])

# ---------------------------------------------------------------- o RABO em S e a lâmina serrilhada
tail = joint('J_tail', (0, 0.0, -0.1), chest)
P1 = [(0, 0, 0.05), (0, -0.1, -0.2), (0, -0.05, -0.52), (0, 0.2, -0.74), (0, 0.48, -0.7)]
limb(tail, 'rabo1_felinoinf', smooth(P1, 16), radii([0.066, 0.052, 0.046, 0.043, 0.042], 16), 6, 6, 900, 0.008)
tail2 = joint('J_tail2', P1[-1], tail)
P2 = [(0, -0.02, 0), (0, 0.22, 0.12), (0, 0.46, 0.1), (0, 0.72, -0.04), (0, 0.92, 0.04), (0, 0.98, 0.2)]
limb(tail2, 'rabo2_felinoinf', smooth(P2, 18), radii([0.043, 0.04, 0.038, 0.04, 0.046, 0.036], 18), 6, 6, 1000, 0.008)
claw(tail2, 'lamina', [(0, 0.99, 0.16), (0, 0.94, 0.32), (0, 0.74, 0.48), (0, 0.42, 0.53)], 0.05, M['bone'], n=12, seg=8)
for i, (y, z) in enumerate(((0.95, 0.3), (0.87, 0.39), (0.76, 0.46))):
    claw(tail2, f'serra{i}', [(0, y, z), (0, y + 0.03, z + 0.07), (0, y + 0.09, z + 0.1)], 0.018, M['bone'], n=5)

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
