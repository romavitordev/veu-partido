"""
JAVALI INFECTADO PELA TINTA — O Segredo na Ilha (wiki "Javalis Infectados"). REFEITO em 2026-12-23 pela miniatura oficial:
a corcunda enorme de pelo eriçado caindo para a anca SECA e em carne viva; o focinho erguido, a boca rasgada até embaixo com a
carne esticada em fios, as presas para todo lado; a mandíbula partida em dois dedos; as veias grossas emaranhadas no flanco
aberto por cima das costelas; o olho vermelho com raios pálidos; pernas da frente peludas e cascos fendidos pretos.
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
from npc_fera_lib import clamp01, smooth, tube, claw, drips
from npc_tinta_lib import juntar, C, mats, fur_disp, fur_c, pelo, veia, olho, fio_carne, inclina, on_surface, raio

npc_sculpt_lib.BUDGET = 0.52  # o pelo em mechas já gasta metade dos triângulos
random.seed(17)
reset()
M = mats('javali')
TY = 0.68

body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)


def aberto(p):
    """o flanco sem pele (dos dois lados), da costela à anca"""
    if p.z < -0.42:
        return clamp01(0.75 + n3(p, 5) * 1.3 - max(0, p.y - 0.12) * 5)
    e = ((p.z + 0.1) / 0.5) ** 2 + ((p.y - 0.02) / 0.3) ** 2
    return clamp01((1.05 - e + n3(p, 6) * 0.6) * 2.5) * clamp01(abs(p.x) * 12 - 0.6)


S = Sculpt('tronco_javali')
S.chain([(0, 0.02, -0.56), (0, 0.06, -0.3), (0, 0.12, 0.0), (0, 0.17, 0.3), (0, 0.12, 0.52)], [0.19, 0.2, 0.29, 0.35, 0.28], step=0.35)
S.chain([(0, 0.3, -0.05), (0, 0.42, 0.18), (0, 0.36, 0.42)], [0.16, 0.2, 0.18], step=0.4)  # a corcunda
S.ell((0, -0.14, 0.12), (0.22, 0.16, 0.4))  # a barriga
for s in (1, -1):
    S.ell((s * 0.2, 0.02, 0.36), (0.15, 0.25, 0.18))  # a paleta
    S.ell((s * 0.14, 0.06, -0.5), (0.12, 0.2, 0.15))  # a anca seca
    S.ell((s * 0.1, 0.2, -0.52), (0.05, 0.05, 0.09))  # o osso da bacia
tr = S.build(torso, M['fur'], 3000, res=0.014, smooth=2, disp=fur_disp(1.1), color=lambda p, _: fur_c(p, aberto(p)))

for s in (1, -1):
    for k in range(5):  # as COSTELAS: ganchos que saltam da carne e passam da barriga
        z = 0.14 - k * 0.105
        P = raio(tr, [(s, 0.2, z + 0.03), (s, 0.06, z + 0.02), (s, -0.08, z), (s, -0.18, z - 0.02)], (-s, 0, 0), 0.014)
        fim = Vector(P[-1]) + Vector((-s * 0.02, -0.13 - 0.03 * (k % 2), -0.05))
        claw(torso, f'costela{s}{k}', P + [tuple(fim)], 0.034, M['costela'], n=9)
    # as VEIAS emaranhadas: da anca até a cara
    for k, (ys, r) in enumerate((((0.12, 0.26, 0.12, 0.27, 0.2), 0.03), ((0.0, 0.08, -0.04, 0.1, 0.02), 0.028), ((-0.06, -0.04, 0.05, -0.12, -0.08), 0.022))):
        veia(torso, f'veia{s}{k}', tr, [(s * 0.45, y, -0.55 + j * 0.27) for j, y in enumerate(ys)], r, M['vein'], n=24, wob=0.045)
    drips(torso, [(s * 0.14, -0.22, z) for z in (-0.3, -0.12, 0.04)], M['goo'], 0.08, 0.2, 0.012)

FL = lambda p: aberto(p) < 0.35
for i in range(46):  # a CRINA em pé: três filas de mechas grandes, da testa à anca
    t = i / 45
    z = 0.6 - t * 1.15
    x = ((i % 3) - 1) * 0.07
    b = Vector(raio(tr, [(x * 1.4, 1, z)], (0, -1, 0), -0.02)[0])
    h = (0.23 * math.sin(math.pi * min(1, 0.25 + t * 0.95)) + 0.06) * random.uniform(0.75, 1.2)
    P = [b, b + Vector((x * 0.5, h * 0.6, -h * 0.2)), b + Vector((x * 0.7 + random.uniform(-0.04, 0.04), h, -h * 0.85))]
    add(torso, f'crina{i}', rod(smooth(P, 5), [0.045, 0.042, 0.033, 0.018, 0.001], seg=5, flat=0.55), M[random.choice(('mecha', 'mecha2', 'mechaD'))])
pelo(torso, 'pelo', tr, 84, lambda p: FL(p) and p.z > -0.1 and p.y > -0.12, lambda p: (0, -0.45, -1), (0.12, 0.2), 0.032, [M['mecha'], M['mecha2']], 0.2, 0.25)
pelo(torso, 'franja', tr, 34, lambda p: p.y < -0.1 and p.z > 0.1, lambda p: (0, -1, -0.5), (0.12, 0.22), 0.03, [M['mechaD'], M['mecha']], 0.35, 0.7)

# ---------------- CABEÇA: o focinho erguido
head = joint('J_head', (0, 0.12, 0.6), torso)
q = inclina(0.36)
H = Sculpt('cabeca_javali')
H.chain([q(0, 0.02, -0.02), q(0, 0.05, 0.16), q(0, 0.04, 0.32), q(0, 0.03, 0.46), q(0, 0.04, 0.56)], [0.21, 0.175, 0.125, 0.098, 0.1], step=0.4)
H.ell(q(0, 0.035, 0.62), (0.105, 0.11, 0.05), 'snout')  # o disco do focinho
for s in (1, -1):
    H.chain([q(s * 0.1, 0.12, 0.2), q(s * 0.05, 0.14, 0.34)], [0.05, 0.03])  # a sobrancelha
    H.chain([q(s * 0.13, -0.05, 0.1), q(s * 0.085, -0.04, 0.4)], [0.07, 0.045])  # a bochecha
    H.ell(q(s * 0.042, 0.035, 0.672), (0.027, 0.04, 0.04), 'snout', neg=True)  # as narinas enormes


def head_c(p, _):
    w = (p - q(0, 0.03, 0.2)).dot(q(0, 0, 1))
    c = fur_c(p, clamp01((-0.02 - p.y + p.z * 0.33) * 12))
    return c.lerp(C['snout'].lerp(C['dark'], clamp01(0.3 + n3(p, 15))), clamp01((w - 0.02) * 6))


hd = H.build(head, M['fur'], 1700, res=0.0105, smooth=2, disp=lambda p: 0.006 * n3(p, 13), color=head_c)
for s in (1, -1):
    for k, (P, r) in enumerate((  # orelhas grandes, pretas, em folha
            ([q(s * 0.12, 0.16, 0.02), q(s * 0.22, 0.27, -0.03), q(s * 0.27, 0.42, -0.08)], 0.075),)):
        add(head, f'orelha{s}', rod(smooth(P, 6), [0.045, 0.075, 0.078, 0.06, 0.034, 0.002], seg=7, flat=0.35), M['mechaD'])
    olho(head, f'olho{s}', hd, q(s * 0.3, 0.08, 0.2), 0.032, M, 10, 0.11)
    veia(head, f'veiaA{s}', hd, [q(s * 0.3, 0.05, 0.16), q(s * 0.3, -0.02, 0.06), q(s * 0.3, 0.0, -0.1)], 0.018, M['raio'], 8, 0.02)
    # as PRESAS: a grande em foice subindo, a segunda para a frente e para fora, a terceira baixa
    claw(head, f'presaA{s}', [q(s * 0.085, -0.03, 0.42), q(s * 0.21, -0.03, 0.47), q(s * 0.245, 0.12, 0.45), q(s * 0.2, 0.33, 0.36)], 0.04, M['tooth'], n=10, seg=7)
    claw(head, f'presaB{s}', [q(s * 0.07, -0.05, 0.54), q(s * 0.2, -0.07, 0.62), q(s * 0.27, 0.02, 0.7), q(s * 0.27, 0.15, 0.7)], 0.03, M['tooth'], n=9)
    claw(head, f'presaC{s}', [q(s * 0.1, -0.07, 0.3), q(s * 0.22, -0.12, 0.38), q(s * 0.3, -0.1, 0.5)], 0.026, M['tooth'], n=7)
    for k in range(6):  # os dentes de cima, tortos
        z = 0.24 + k * 0.06
        b = q(s * (0.09 - k * 0.006), -0.06, z)
        claw(head, f'dente{s}{k}', [b, b + Vector((s * 0.01, -0.05, 0.015)), b + Vector((s * 0.004, -0.085 - 0.04 * (k % 2), 0.02))], 0.016, M['tooth'], n=4, seg=5)
add(head, 'ceu', rod([q(0, -0.06, 0.04), q(0, -0.065, 0.3), q(0, -0.055, 0.56)], [0.13, 0.085, 0.055], seg=9, flat=0.45), M['maw'])
drips(head, [tuple(q(0.06, -0.06, 0.52)), tuple(q(-0.05, -0.07, 0.42)), tuple(q(0.0, -0.05, 0.6))], M['goo'], 0.06, 0.16, 0.01)
pelo(head, 'pelo', hd, 26, lambda p: p.z < 0.16 and p.y > 0.0, lambda p: (0, 0.35, -1), (0.12, 0.22), 0.032, [M['mecha'], M['mecha2'], M['mechaD']], 0.4, 0.0)

# ---------------- MANDÍBULA: escancarada e partida em dois dedos na ponta
jaw = joint('J_jaw', (0, -0.1, 0.1), head)
j = inclina(-0.62)
Jw = Sculpt('mandibula_javali')
Jw.chain([j(0, 0.0, -0.06), j(0, -0.03, 0.14), j(0, -0.03, 0.28)], [0.14, 0.12, 0.09], step=0.4)
for s in (1, -1):
    Jw.chain([j(s * 0.05, -0.03, 0.26), j(s * 0.075, -0.02, 0.38), j(s * 0.065, -0.05, 0.47), j(s * 0.06, -0.11, 0.51)], [0.062, 0.05, 0.036, 0.015], step=0.45)
jb = Jw.build(jaw, M['fur'], 1000, res=0.01, smooth=2, disp=fur_disp(0.6), color=lambda p, _: fur_c(p, clamp01((p.z - 0.02) * 7 + n3(p, 8))))
add(jaw, 'chao_boca', rod([j(0, 0.055, -0.02), j(0, 0.055, 0.26)], [0.1, 0.07], seg=9, flat=0.5), M['maw'])
for s in (1, -1):
    claw(jaw, f'presaJ{s}', [j(s * 0.08, 0.03, 0.24), j(s * 0.13, 0.12, 0.27), j(s * 0.12, 0.25, 0.24)], 0.032, M['tooth'], n=8)
    claw(jaw, f'presaK{s}', [j(s * 0.08, 0.0, 0.34), j(s * 0.16, 0.05, 0.42), j(s * 0.2, 0.15, 0.5)], 0.024, M['tooth'], n=7)
    for k in range(4):
        b = j(s * (0.095 - k * 0.008), 0.045, 0.06 + k * 0.095)
        claw(jaw, f'dente{s}{k}', [b, b + j(s * 0.012, 0.05, 0.02), b + j(0, 0.095, 0.035)], 0.017, M['tooth'], n=4, seg=5)
tube(jaw, 'lingua', [j(0, 0.07, 0.0), j(0.01, 0.12, 0.16), j(-0.01, 0.09, 0.3), j(0.02, 0.0, 0.38)], [0.045, 0.05, 0.04, 0.012], M['lingua'], n=9, seg=7, flat=0.5)
for s in (1, -1):  # a CARNE esticada de um maxilar ao outro
    for k in range(4):
        b = Vector(q(s * (0.125 - k * 0.012), -0.06, 0.1 + k * 0.065)) - Vector((0, -0.1, 0.1))
        fio_carne(jaw, f'fio{s}{k}', b, j(s * (0.115 - k * 0.008), 0.03, 0.03 + k * 0.06), 0.02 - k * 0.002, M['vein'], -0.01)

# ---------------- PERNAS: peludas até o joelho, secas e pretas embaixo, com o casco fendido
UP, LO = 0.34, 0.34
for nm, x, z in (('FL', 0.2, 0.37), ('FR', -0.2, 0.37), ('BL', 0.16, -0.5), ('BR', -0.16, -0.5)):
    s, back = (1 if x > 0 else -1), nm[0] == 'B'
    leg = joint(f'J_leg{nm}', (x, 0, z), torso)
    kz = 0.05 if back else -0.03
    L = Sculpt(f'coxa{nm}_javali')
    L.chain([(0, 0.05, 0), (0, -0.15, kz * 0.7), (0, -UP, kz)], [0.14, 0.115, 0.075] if not back else [0.12, 0.095, 0.06], step=0.45)
    up = L.build(leg, M['fur'], 550, res=0.012, smooth=2, disp=fur_disp(), color=lambda p, _, b=back: fur_c(p, clamp01(0.7 + n3(p, 6) * 1.6 - max(0, -p.y - 0.2) * 5) if b else 0))
    knee = joint(f'J_knee{nm}', (0, -UP, kz), leg)
    az = -0.07 if back else 0.03
    K = Sculpt(f'canela{nm}_javali')
    K.chain([(0, 0.02, 0), (0, -0.13, az), (0, -LO + 0.09, az * 0.7)], [0.074, 0.05, 0.042], step=0.45)
    for t in (1, -1):  # as duas unhas do casco, abertas
        K.chain([(t * 0.015, -LO + 0.08, az * 0.7), (t * 0.035, -LO + 0.025, az + 0.07)], [0.036, 0.028], step=0.5)
    K.build(knee, M['fur'], 500, res=0.0095, smooth=2, disp=lambda p: 0.004 * n3(p, 18), color=lambda p, _: fur_c(p).lerp(C['hoof'], clamp01((-p.y - 0.03) * 9)))
    for t in (1, -1):
        claw(knee, f'casco{t}', [(t * 0.034, -LO + 0.035, az + 0.055), (t * 0.05, -LO + 0.02, az + 0.12), (t * 0.058, -LO - 0.005, az + 0.19)], 0.034, M['claw'], n=5)
    if back:
        veia(leg, 'veia', up, [(s * 0.2, 0.05, 0.02), (s * 0.2, -0.12, 0.06), (s * 0.15, -0.3, 0.05)], 0.02, M['vein'], 9, 0.02)
    pelo(leg, 'pelo', up, 9 if back else 22, lambda p, b=back: p.y < (-0.18 if b else 0.0), lambda p: (0, -1, -0.45), (0.1, 0.18), 0.03, [M['mecha'], M['mechaD'], M['mecha2']], 0.3, 0.1)

tail = joint('J_tail', (0, 0.14, -0.7), torso)
tube(tail, 'rabo', [(0, 0.02, 0.05), (0.01, 0.02, -0.08), (-0.01, -0.1, -0.13), (0.02, -0.22, -0.11)], [0.034, 0.026, 0.018, 0.01], M['mecha'], n=8)
for k in range(4):
    claw(tail, f'tufo{k}', [(0.02, -0.2, -0.11), (0.02 + (k - 1.5) * 0.02, -0.28, -0.12), (0.02 + (k - 1.5) * 0.035, -0.35, -0.1)], 0.016, M['mechaD'], n=4, seg=4)

juntar('javali')
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
