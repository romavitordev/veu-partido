"""
CÃO SELVAGEM INFECTADO PELA TINTA — O Segredo na Ilha (wiki "Cachorros Selvagens Infectados"). REFEITO em 2026-12-23 pela
miniatura oficial: magro, de peito fundo e cintura aberta, com as costelas soltas em gancho e as VÍSCERAS à mostra; o pescoço
de juba espetada; a cabeça jogada para trás, UIVANDO, com a boca aberta quase em ângulo reto, presas compridas e a língua
enrolada; o olho vermelho com raios pálidos; patas grandes de unhas grossas e o rabo cheio subindo e caindo em gancho.
Juntas (src/combat/beasts.js → InkBeast): body, torso, head, jaw, leg*/knee* e tail. A boca JÁ nasce aberta (o jogo soma pouco).
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, export_glb
from npc_lib import rod, joint, add, finish
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, n3, white_vcols
from npc_fera_lib import clamp01, smooth, radii, tube, claw, drips
from npc_tinta_lib import juntar, C, mats, fur_disp, fur_c, pelo, veia, olho, fio_carne, inclina, on_surface, raio

npc_sculpt_lib.BUDGET = 0.52  # o pelo em mechas já gasta metade dos triângulos
random.seed(23)
reset()
M = mats('cao')
TY = 0.74

body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)


def aberto(p):
    e = ((p.z + 0.09) / 0.36) ** 2 + ((p.y + 0.01) / 0.2) ** 2
    return clamp01((1.05 - e + n3(p, 7) * 0.6) * 2.5) * clamp01(abs(p.x) * 16 - 0.4)


S = Sculpt('tronco_cao')
S.chain([(0, 0.06, -0.44), (0, 0.055, -0.24), (0, 0.03, 0.0), (0, 0.02, 0.24), (0, 0.1, 0.4), (0, 0.24, 0.5)], [0.12, 0.095, 0.145, 0.19, 0.16, 0.125], step=0.35)
S.ell((0, -0.08, 0.2), (0.13, 0.15, 0.2))  # o peito fundo
S.chain([(0, 0.12, -0.42), (0, 0.14, 0.0), (0, 0.19, 0.3)], [0.05, 0.05, 0.09], step=0.5)  # a espinha
for s in (1, -1):
    S.ell((s * 0.12, 0.03, 0.27), (0.075, 0.16, 0.11))
    S.ell((s * 0.1, 0.05, -0.41), (0.075, 0.13, 0.11))
    S.ell((s * 0.07, 0.17, -0.42), (0.035, 0.035, 0.06))
tr = S.build(torso, M['fur'], 2600, res=0.0105, smooth=2, disp=fur_disp(0.8), color=lambda p, _: fur_c(p, aberto(p)))
for s in (1, -1):
    for k in range(6):  # as costelas em gancho, soltas embaixo
        z = 0.12 - k * 0.07
        P = raio(tr, [(s, 0.12, z + 0.02), (s, 0.03, z + 0.015), (s, -0.05, z)], (-s, 0, 0), 0.01)
        fim = Vector(P[-1]) + Vector((-s * 0.015, -0.13 - 0.03 * (k % 2), -0.045))
        claw(torso, f'costela{s}{k}', P + [tuple(fim)], 0.024, M['costela'], n=8)
    for k in range(9):  # as VÍSCERAS: bolotas úmidas no buraco da cintura
        z = -0.17 - random.uniform(0, 0.13)
        b = Vector(raio(tr, [(s, random.uniform(-0.03, 0.09), z)], (-s, 0, 0))[0])
        r = random.uniform(0.022, 0.036)
        add(torso, f'viscera{s}{k}', rod([tuple(b + Vector((s * r * t, 0, 0))) for t in (-0.9, -0.3, 0.4, 0.95)], [r * 0.5, r, r * 0.95, r * 0.35], seg=7), M['vein'])
    for k, (ys, r) in enumerate((((0.06, 0.13, 0.08, 0.16, 0.24), 0.02), ((-0.02, 0.05, -0.05, 0.06, 0.1), 0.018))):
        veia(torso, f'veia{s}{k}', tr, [(s * 0.3, y, -0.42 + i * 0.22) for i, y in enumerate(ys)], r, M['vein'], n=22, wob=0.032)
    drips(torso, [(s * 0.06, -0.06, z) for z in (-0.25, -0.12)], M['goo'], 0.08, 0.18, 0.009)
for i in range(44):  # a JUBA e a linha das costas, deitada para trás em pontas
    t = i / 43
    z = 0.52 - t * 0.95
    x = ((i % 3) - 1) * 0.045
    b = Vector(raio(tr, [(x * 1.5, 1, z)], (0, -1, 0), -0.015)[0])
    h = (0.27 if t < 0.55 else 0.27 - (t - 0.55) * 0.36) * random.uniform(0.75, 1.15)
    P = [b, b + Vector((x * 0.6, h * 0.36, -h * 0.4)), b + Vector((x * 1.2 + random.uniform(-0.02, 0.02), h * 0.5, -h))]
    add(torso, f'juba{i}', rod(smooth(P, 5), [0.034, 0.034, 0.027, 0.015, 0.001], seg=5, flat=0.55), M[random.choice(('mecha', 'mecha2', 'mechaD'))])
pelo(torso, 'pelo', tr, 60, lambda p: aberto(p) < 0.3 and p.y > -0.12, lambda p: (0, -0.35, -1), (0.09, 0.16), 0.023, [M['mecha'], M['mecha2']], 0.22, 0.2)
pelo(torso, 'franja', tr, 26, lambda p: p.y < -0.06 and p.z > 0.08, lambda p: (0, -1, -0.6), (0.1, 0.18), 0.022, [M['mechaD'], M['mecha']], 0.4, 0.6)

# ---------------- CABEÇA: uivando
head = joint('J_head', (0, 0.32, 0.56), torso)
q = inclina(0.62)
H = Sculpt('cabeca_cao')
H.chain([q(0, 0.0, -0.05), q(0, 0.035, 0.05), q(0, 0.03, 0.17), q(0, 0.022, 0.3), q(0, 0.022, 0.4)], [0.115, 0.108, 0.075, 0.052, 0.047], step=0.4)
H.ell(q(0, 0.045, 0.445), (0.034, 0.03, 0.03))  # a trufa
for s in (1, -1):
    H.chain([q(s * 0.05, 0.085, 0.1), q(s * 0.03, 0.075, 0.19)], [0.028, 0.02])
    H.chain([q(s * 0.075, -0.03, 0.02), q(s * 0.04, -0.012, 0.26)], [0.05, 0.028])


def head_c(p, _):
    w = p.dot(q(0, 0, 1))
    c = fur_c(p, clamp01(-p.dot(q(0, 1, 0)) * 22 - 0.35))
    return c.lerp(C['snout'].lerp(C['dark'], clamp01(0.25 + n3(p, 18))), clamp01((w - 0.12) * 8) * 0.9)


hd = H.build(head, M['fur'], 1300, res=0.007, smooth=2, disp=lambda p: 0.004 * n3(p, 20), color=head_c)
for s in (1, -1):
    P = [q(s * 0.075, 0.08, -0.02), q(s * 0.12, 0.17, -0.07), q(s * 0.145, 0.27, -0.13)]
    add(head, f'orelha{s}', rod(smooth(P, 6), [0.032, 0.05, 0.05, 0.038, 0.02, 0.001], seg=7, flat=0.35), M['mechaD'])
    olho(head, f'olho{s}', hd, q(s * 0.2, 0.06, 0.12), 0.022, M, 9, 0.075)
    veia(head, f'veiaA{s}', hd, [q(s * 0.2, 0.03, 0.08), q(s * 0.2, -0.02, 0.0), q(s * 0.2, 0.0, -0.1)], 0.013, M['vein'], 8, 0.015)
    for k, L in enumerate((0.1, 0.17, 0.1, 0.13, 0.09, 0.07, 0.06)):  # os dentes: o canino enorme e os outros desiguais
        z = 0.41 - k * 0.043
        b = q(s * (0.03 + k * 0.0055), -0.015, z)
        claw(head, f'dente{s}{k}', [b, b + Vector((s * 0.012, -L * 0.55, 0.012)), b + Vector((s * 0.004, -L, -0.012))], 0.015 if k != 1 else 0.019, M['tooth'], n=5, seg=5)
add(head, 'ceu', rod([q(0, -0.03, 0.0), q(0, -0.022, 0.2), q(0, -0.012, 0.4)], [0.075, 0.045, 0.03], seg=9, flat=0.5), M['maw'])
pelo(head, 'pelo', hd, 30, lambda p: p.dot(q(0, 0, 1)) < 0.06, lambda p: (0, 0.0, -1), (0.1, 0.2), 0.025, [M['mecha'], M['mecha2'], M['mechaD']], 0.35, 0.1)

jaw = joint('J_jaw', (0, -0.045, 0.03), head)
j = inclina(-0.72)
Jw = Sculpt('mandibula_cao')
Jw.chain([j(0, 0.0, -0.03), j(0, -0.015, 0.1), j(0, -0.01, 0.22), j(0, 0.0, 0.32)], [0.08, 0.058, 0.044, 0.034], step=0.4)
Jw.build(jaw, M['fur'], 700, res=0.007, smooth=2, disp=fur_disp(0.4), color=lambda p, _: fur_c(p, clamp01((p.z - 0.0) * 9 + n3(p, 8))))
add(jaw, 'chao_boca', rod([j(0, 0.028, -0.01), j(0, 0.026, 0.3)], [0.056, 0.024], seg=8, flat=0.5), M['maw'])
for s in (1, -1):
    for k, L in enumerate((0.08, 0.125, 0.07, 0.085, 0.06, 0.05)):
        b = j(s * (0.024 + k * 0.006), 0.02, 0.32 - k * 0.047)
        claw(jaw, f'dente{s}{k}', [b, b + j(s * 0.012, L * 0.55, 0.012), b + j(s * 0.002, L, -0.005)], 0.0145, M['tooth'], n=5, seg=5)
    for k in range(4):  # a pele rasgada do canto da boca
        b = Vector(q(s * (0.072 - k * 0.007), -0.02, 0.05 + k * 0.045)) - Vector((0, -0.045, 0.03))
        fio_carne(jaw, f'fio{s}{k}', b, j(s * (0.066 - k * 0.006), 0.015, 0.02 + k * 0.042), 0.014 - k * 0.0015, M['vein'], -0.008)
tube(jaw, 'lingua', [j(0, 0.03, 0.0), j(0.01, 0.1, 0.12), j(0.015, 0.1, 0.26), j(0.02, 0.15, 0.35), j(0.03, 0.24, 0.36)], [0.032, 0.036, 0.032, 0.024, 0.008], M['lingua'], n=12, seg=7, flat=0.5)
drips(jaw, [tuple(j(0.02, -0.03, 0.28)), tuple(j(-0.03, -0.04, 0.16))], M['goo'], 0.06, 0.14, 0.008)

# ---------------- PERNAS
UP, LO = 0.38, 0.37
for nm, x, z in (('FL', 0.125, 0.29), ('FR', -0.125, 0.29), ('BL', 0.115, -0.42), ('BR', -0.115, -0.42)):
    s, back = (1 if x > 0 else -1), nm[0] == 'B'
    leg = joint(f'J_leg{nm}', (x, 0, z), torso)
    kz = 0.08 if back else -0.05
    L = Sculpt(f'coxa{nm}_cao')
    L.chain([(0, 0.05, 0), (0, -0.14, kz * 0.6), (0, -UP, kz)], [0.1, 0.082, 0.046] if back else [0.075, 0.062, 0.045], step=0.45)
    up = L.build(leg, M['fur'], 500, res=0.0085, smooth=2, disp=fur_disp(0.7), color=lambda p, _: fur_c(p, clamp01(n3(p, 5) * 2.4 - 0.5)))
    knee = joint(f'J_knee{nm}', (0, -UP, kz), leg)
    az = -0.12 if back else 0.03
    K = Sculpt(f'canela{nm}_cao')
    K.chain([(0, 0.015, 0), (0, -0.13, az), (0, -LO + 0.06, az * 0.75)], [0.046, 0.034, 0.03], step=0.45)
    tips = []
    K.ell((0, -LO + 0.035, az * 0.75 + 0.03), (0.05, 0.035, 0.06))
    for i in range(4):
        a = (i - 1.5) * 0.36
        p = Vector((math.sin(a) * 0.075, -LO + 0.03, az * 0.75 + 0.03 + math.cos(a) * 0.08))
        K.chain([(math.sin(a) * 0.03, -LO + 0.045, az * 0.75 + 0.05), tuple(p)], [0.026, 0.025], step=0.5)
        tips.append((p, Vector((math.sin(a), 0, math.cos(a)))))
    K.build(knee, M['fur'], 600, res=0.0075, smooth=2, disp=lambda p: 0.003 * n3(p, 20), color=lambda p, _: fur_c(p).lerp(C['hoof'], clamp01((-p.y - 0.12) * 5)))
    for i, (p, d) in enumerate(tips):
        claw(knee, f'unha{i}', [p + d * 0.012, p + d * 0.05 + Vector((0, 0.012, 0)), p + d * 0.095 - Vector((0, 0.03, 0))], 0.015, M['claw'], n=5)
    if not back:
        veia(leg, 'veia', up, [(s * 0.15, 0.08, 0.03), (s * 0.15, -0.12, 0.0), (s * 0.1, -0.33, -0.04)], 0.014, M['vein'], 10, 0.015)
    pelo(leg, 'pelo', up, 16, lambda p: p.y < 0.0, lambda p: (0, -1, -0.5), (0.08, 0.15), 0.021, [M['mecha'], M['mechaD'], M['mecha2']], 0.3, 0.1)

# ---------------- RABO cheio: sobe e cai em gancho
tail = joint('J_tail', (0, 0.1, -0.52), torso)
TP = smooth([(0, 0.0, 0.04), (0, -0.05, -0.12), (0, 0.12, -0.24), (0, 0.34, -0.36), (0, 0.4, -0.56), (0, 0.24, -0.7)], 13)
Ts = Sculpt('rabo_cao')
Ts.chain(TP, radii([0.045, 0.05, 0.07, 0.088, 0.085, 0.05], 13), step=0.45)
tb = Ts.build(tail, M['fur'], 700, res=0.01, smooth=2, disp=fur_disp(1.2), color=lambda p, _: fur_c(p).lerp(C['dark'], clamp01((-p.z - 0.45) * 3)))


def corre(p):
    k = min(range(12), key=lambda i: (Vector(TP[i]) - p).length)
    return Vector(TP[k + 1]) - Vector(TP[k])


pelo(tail, 'pelo', tb, 46, lambda p: p.z < -0.1, corre, (0.12, 0.22), 0.028, [M['mecha'], M['mecha2'], M['mechaD']], 0.3, 0.05)

juntar('cao')
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
