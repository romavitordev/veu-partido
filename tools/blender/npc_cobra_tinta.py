"""
COBRA INFECTADA PELA TINTA — O Segredo na Ilha (wiki "Cobras Infectadas"). REFEITA em 2026-12-23 pela miniatura oficial: o
pescoço alto em S, o corpo camuflado (oliva, ocre e marrom em manchas que correm ao longo dele) com carne vermelha derretendo
em fios e laços, a cabeça CHATA e comprida de boca aberta quase até o pescoço, as duas presas longas saindo da ponta do
focinho e curvando para trás, e o olho vermelho com os raios pálidos.
JUNTAS (src/combat/beasts.js → InkSnake): J_body, J_seg0 … J_seg9 em cadeia (seg0 é o pescoço; cada um 0,33 m atrás do
anterior, em -z), J_head (filha do seg0) e J_jaw. Modelada reta, olhando para +z; o jogo ergue, ondula e enrola.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, export_glb
from npc_lib import rod, joint, add, finish
from npc_sculpt_lib import Sculpt, ridge, n3, white_vcols
from npc_fera_lib import pal, clamp01, smooth, radii, tube, claw, drips
from npc_tinta_lib import juntar, mats, veia, olho, fio_carne, inclina, on_surface

random.seed(31)
reset()
M = mats('cobra')
C = pal(oliva='#5e522c', ocre='#988048', marrom='#3c2e1a', barriga='#77663c', dark='#130d07', carne='#6e231a', raw='#98452f')
N, SEG = 10, 0.33
R = [0.098, 0.112, 0.118, 0.122, 0.124, 0.118, 0.104, 0.085, 0.06, 0.036, 0.008]
RASGO = {1: -1, 3: 1, 5: -1, 7: 1}  # segmentos com a carne aberta (e o lado)


def escamas(p):
    a, b = ridge((p.z * 0.9 + p.x * 1.2) * 75, 2), ridge((p.z * 0.9 - p.x * 1.2) * 75, 2)
    anel = ridge(p.z * 38, 3)  # as dobras em volta do corpo
    return 0.004 * (min(a, b) - 0.3) - 0.003 * anel + 0.004 * n3(p, 8)


def pele(p, zz, rasgo=0.0):
    q = Vector((p.x * 1.0, p.y * 1.0, zz * 0.45))
    m = n3(q, 11) + n3(q, 23) * 0.5
    c = C['oliva'].lerp(C['ocre'], clamp01(m * 2.4)).lerp(C['marrom'], clamp01(-m * 2.4))
    c = c.lerp(C['barriga'], clamp01((-p.y - 0.05) * 12))
    c = C['dark'].lerp(c, clamp01(0.6 + escamas(p) / 0.006 * 0.5))
    v = clamp01(n3(Vector((p.x, p.y, zz * 0.7)), 5) * 2.2 - 0.55)  # a vermelhidão da infecção por baixo da pele
    c = c.lerp(C['carne'], max(v * 0.8, 0))
    if rasgo > 0:
        k = ridge(p.z * 55 + n3(p, 9) * 2, 2)
        c = c.lerp(C['dark'].lerp(C['carne'], clamp01(k * 1.6)).lerp(C['raw'], clamp01(k - 0.5)), clamp01(rasgo))
    return c


body = joint('J_body', (0, R[3], 0))
prev = body
segs = []
for i in range(N):
    jnt = joint(f'J_seg{i}', (0, 0, 0) if i == 0 else (0, 0, -SEG), prev)
    segs.append(jnt)
    S = Sculpt(f'seg{i}_cobra')
    r0, r1 = R[i], R[i + 1]
    S.chain([(0, 0, 0.07), (0, 0, -SEG * 0.5), (0, 0, -SEG - 0.05)], [r0 * 1.02, (r0 + r1) * 0.5, r1], step=0.35)
    sd = RASGO.get(i, 0)
    if sd:  # a beirada inchada da ferida
        for k in range(5):
            S.ell((sd * r0 * 0.75, -r0 * (0.1 + 0.25 * (k % 2)), -SEG * (0.15 + k * 0.17)), r0 * 0.42)
    ab = lambda p, sd=sd, r0=r0: clamp01((p.x * sd / r0 - 0.25 - p.y / r0 * 0.5) * 2.2 + n3(p, 12) * 1.2) if sd else 0.0
    ob = S.build(jnt, M['fur'], 720 if i < 8 else 380, res=0.0095, smooth=2, disp=escamas, color=lambda p, _, i=i, ab=ab: pele(p, i * SEG - p.z, ab(p)))
    if i < 9:
        for k in range(2):
            s = 1 if k else -1
            a = random.uniform(0.2, 1.5)
            veia(jnt, f'veia{k}', ob, [(s * math.sin(a + t) * r0 * 1.3, math.cos(a + t) * r0 * 1.3, 0.04 - SEG * u) for t, u in ((0, 0), (0.5, 0.35), (-0.2, 0.7), (0.3, 1.05))], 0.012 if i < 7 else 0.007, M['vein'], 11, 0.015, lado=False)
    if sd:
        # a carne DERRETIDA pendurada: um laço e dois pingos
        a, b = Vector((sd * r0 * 0.5, -r0 * 0.85, -SEG * 0.2)), Vector((sd * r0 * 0.4, -r0 * 0.85, -SEG * 0.75))
        if i < 4:
            fio_carne(jnt, 'laco', a, b, 0.022, M['goo'], 0.13)
            m = a.lerp(b, 0.55) - Vector((0, 0.11, 0))
            claw(jnt, 'gota', [m, m - Vector((0, 0.05, 0)), m - Vector((0, 0.11, 0))], 0.02, M['goo'], n=5)
        drips(jnt, [tuple(a + Vector((0, 0.03, -0.04))), tuple(b + Vector((0, 0.03, 0.05)))], M['goo'], 0.05, 0.12, 0.011)
    prev = jnt

# ================================================================ CABEÇA: chata, comprida, a boca rasgada
head = joint('J_head', (0, 0.0, 0.05), segs[0])
q = inclina(0.12)
H = Sculpt('cabeca_cobra')
H.chain([q(0, 0.02, -0.06), q(0, 0.04, 0.08), q(0, 0.045, 0.24), q(0, 0.05, 0.38), q(0, 0.055, 0.47)], [0.11, 0.1, 0.082, 0.066, 0.055], step=0.4)
for s in (1, -1):
    H.chain([q(s * 0.075, 0.03, 0.0), q(s * 0.085, 0.035, 0.14), q(s * 0.05, 0.04, 0.34), q(s * 0.032, 0.05, 0.47)], [0.07, 0.066, 0.05, 0.042], step=0.45)
    H.chain([q(s * 0.055, 0.1, 0.12), q(s * 0.05, 0.105, 0.25)], [0.032, 0.024])  # a crista em cima do olho
    H.ell(q(s * 0.022, 0.085, 0.51), (0.01, 0.01, 0.018), neg=True)
hd = H.build(head, M['fur'], 1500, res=0.0085, smooth=2, disp=escamas, color=lambda p, _: pele(p, -p.z, clamp01((q(0, 0.012, 0).y - p.y + p.z * 0.12) * 30)))
for s in (1, -1):
    olho(head, f'olho{s}', hd, q(s * 0.25, 0.085, 0.2), 0.024, M, 10, 0.08)
    # as PRESAS compridas na ponta do focinho, com a gengiva grossa
    tube(head, f'gengiva{s}', [q(s * 0.045, 0.02, 0.38), q(s * 0.05, 0.0, 0.47), q(s * 0.052, -0.04, 0.5)], [0.03, 0.04, 0.026], M['vein'], n=6)
    claw(head, f'presa{s}', [q(s * 0.05, 0.0, 0.49), q(s * 0.06, -0.12, 0.55), q(s * 0.055, -0.25, 0.53), q(s * 0.045, -0.36, 0.45)], 0.03, M['costela'], n=11, seg=7)
    for k in range(6):
        b = q(s * (0.09 - k * 0.007), 0.0, 0.08 + k * 0.05)
        claw(head, f'dente{s}{k}', [b, b + Vector((0, -0.03, 0)), b + Vector((0, -0.055, -0.015))], 0.01, M['tooth'], n=3, seg=5)
add(head, 'ceu', rod([q(0, -0.01, -0.02), q(0, -0.005, 0.2), q(0, 0.01, 0.45)], [0.1, 0.085, 0.045], seg=9, flat=0.4), M['maw'])
for s in (1, 0, -1):  # as pregas de carne do céu da boca
    tube(head, f'prega{s}', [q(s * 0.05, -0.04, 0.02), q(s * 0.042, -0.035, 0.2), q(s * 0.02, -0.012, 0.42)], [0.012, 0.013, 0.007], M['vein'], n=6, seg=5)

jaw = joint('J_jaw', (0, -0.03, 0.0), head)
j = inclina(-0.6)
Jw = Sculpt('mandibula_cobra')
Jw.chain([j(0, -0.01, -0.05), j(0, -0.015, 0.12), j(0, -0.012, 0.28), j(0, -0.005, 0.4)], [0.088, 0.066, 0.052, 0.046], step=0.4)
Jw.build(jaw, M['fur'], 700, res=0.0085, smooth=2, disp=escamas, color=lambda p, _: pele(p, -p.z, clamp01(p.dot(j(0, 1, 0)) * 25 + 0.2)))
add(jaw, 'chao_boca', rod([j(0, 0.04, -0.02), j(0, 0.036, 0.38)], [0.07, 0.034], seg=8, flat=0.45), M['maw'])
for s in (1, -1):
    tube(jaw, f'prega{s}', [j(s * 0.045, 0.06, 0.0), j(s * 0.035, 0.055, 0.2), j(s * 0.018, 0.045, 0.37)], [0.014, 0.013, 0.008], M['vein'], n=6, seg=5)
    for k in range(5):
        b = j(s * (0.06 - k * 0.006), 0.03, 0.08 + k * 0.07)
        claw(jaw, f'dente{s}{k}', [b, b + j(0, 0.035, 0), b + j(0, 0.065, -0.012)], 0.0105, M['tooth'], n=3, seg=5)
    for k in range(4):  # a pele do canto da boca, esticada
        b = Vector(q(s * (0.105 - k * 0.008), 0.0, 0.0 + k * 0.045)) + Vector((0, 0.03, 0))
        fio_carne(jaw, f'fio{s}{k}', b, j(s * (0.08 - k * 0.006), 0.01, 0.0 + k * 0.045), 0.018 - k * 0.002, M['vein'], -0.006)
tube(jaw, 'lingua', [j(0, 0.05, 0.04), j(0, 0.075, 0.24), j(0.01, 0.06, 0.42), j(0.0, 0.1, 0.55)], [0.02, 0.018, 0.013, 0.008], M['lingua'], n=9, seg=6, flat=0.45)
for s in (1, -1):
    claw(jaw, f'lingua_f{s}', [j(0, 0.1, 0.545), j(s * 0.02, 0.13, 0.6), j(s * 0.05, 0.14, 0.64)], 0.008, M['lingua'], n=4, seg=5)

juntar('cobra')
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
