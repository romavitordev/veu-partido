"""
COBRA DE LODO (O Segredo na Floresta) — mob das ondas da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md). REFEITA em 2026-12-23 olhando a miniatura oficial (a de antes parecia um filhote de
dinossauro):
  - o corpo GROSSO de Lodo feito de fios; o pescoço erguido é uma juba que encapuza a cabeça;
  - a cara é um CRÂNIO cinza comprido, estreito e pontudo, com órbitas enormes e olhinhos VERMELHOS;
  - dois BRAÇOS cinza de osso apoiados no chão, de mãos claras com garras compridas; as costelas claras no peito;
  - a ponta do rabo levantada em gancho.
Juntas da Cobra Infectada (src/combat/beasts.js, InkSnake): body, seg0…seg9 em cadeia (0,33 m ao longo de -z), head (no
seg0) e jaw; os braços armL/armR + elbL/elbR no seg1. No jogo o seg1 fica inclinado ~1 rad para cima: os braços foram
modelados já compensados (W), para as mãos caírem no chão; no bote, com o pescoço esticado, eles vão à frente.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import rod, joint, add, finish, spike
from npc_sculpt_lib import Sculpt, vcol_material, n3, white_vcols
from npc_fera_lib import pal, clamp01, claw, lodo_ridges, lodo_c, fios, mao, rachado, mecha, LODO, FIO

random.seed(43)
reset()
M = {
    'lodo': vcol_material('lodo_cobra', 0.4),
    'bone': vcol_material('osso_cobra', 0.65),
    'fio': material('vein_fio_cobra', FIO, 0.6),
    'mecha': material('lodo_mecha_cobra', LODO, 0.45),
    'claw': material('claw_cobra_lodo', '#1a1614', 0.4),
    'tooth': material('tooth_cobra_lodo', '#a9a395', 0.4),
    'rib': material('claw_costela_cobra', '#8f887a', 0.6),
    'eye': material('glow_cobra_lodo', '#ff1c10', 0.3, emission='#ff1c10', strength=3.0),
    'socket': material('socket_cobra_lodo', '#060506', 0.9),
}
C = pal(black=LODO, bone='#6e6e70', boneD='#29292c', boneL='#939393', pale='#b89c84')
SEG = 0.33
R = [0.19, 0.24, 0.27, 0.28, 0.27, 0.25, 0.22, 0.18, 0.13, 0.075, 0.012]
black = lodo_c


def osso(p, S_=None):
    return C['bone'].lerp(C['boneL'], clamp01(n3(p, 10))).lerp(C['boneD'], max(rachado(p, 13) * 0.75, clamp01(-n3(p, 6) * 1.5)))


body = joint('J_body', (0, R[3] * 0.92, 0))
prev = body
segs = []
for i in range(10):
    jnt = joint(f'J_seg{i}', (0, 0, 0) if i == 0 else (0, 0, -SEG), prev)
    segs.append(jnt)
    S = Sculpt(f'seg{i}_cobra')
    r0, r1 = R[i], R[i + 1]
    S.chain([(0, 0, 0.08), (0, 0, -SEG * 0.5), (0, 0, -SEG - 0.05)], [r0 * 0.98, (r0 + r1) * 0.5, r1], step=0.35)
    o = S.build(jnt, M['lodo'], 640 if i < 7 else 360, res=0.014, smooth=3, disp=lambda p: lodo_ridges(p, 1.2), color=black)
    fios(jnt, 'fio', o, 26 if i < 6 else 12, 0.34, lambda p: (-p.y * 1.2, p.x * 1.2, -1), M['fio'], steps=6)
    prev = jnt
for i in range(26):  # a juba solta no pescoço
    a = random.uniform(-2.2, 2.2)
    z = random.uniform(-0.3, 0.05)
    b = Vector((math.sin(a) * 0.17, math.cos(a) * 0.17, z))
    add(segs[0], f'juba{i}', spike(tuple(b), tuple(b + Vector((math.sin(a) * 0.08, math.cos(a) * 0.08, -random.uniform(0.14, 0.24)))), 0.04, seg=4), M['mecha'])
for s in (1, -1):  # as COSTELAS claras aparecendo dos lados do peito
    for k in range(5):
        z = -0.06 - k * 0.075
        r = R[1] + 0.012 + (R[2] - R[1]) * k / 5
        P = [(s * math.sin(a) * r, -math.cos(a) * r, z + 0.05 * math.cos(a)) for a in (0.25, 0.6, 0.95, 1.3)]
        claw(segs[1], f'costela{s}{k}', P[::-1], 0.021, M['rib'], n=8)

# ================================================================ os BRAÇOS de osso, no seg1 (compensados)
TH = 1.0  # a inclinação do seg1 em repouso (InkSnake.pose: neck + neck2)


def W(x, y, z):
    """direção/posição do mundo → espaço do seg1 erguido"""
    return Vector((x, y * math.cos(TH) - z * math.sin(TH), y * math.sin(TH) + z * math.cos(TH)))


for s, nm in ((1, 'L'), (-1, 'R')):
    arm = joint(f'J_arm{nm}', (s * 0.2, 0.0, -0.05), segs[1])
    el = W(s * 0.24, -0.16, 0.08)
    A = Sculpt(f'braco{nm}_cobra')
    A.chain([(0, 0, 0), tuple(W(s * 0.14, -0.02, 0.06)), tuple(el)], [0.085, 0.068, 0.056], step=0.45)
    A.build(arm, M['bone'], 420, res=0.01, smooth=2, disp=lambda p: 0.004 * n3(p, 16), color=osso)
    elb = joint(f'J_elb{nm}', tuple(el), arm)
    # até o chão: o seg1 em repouso fica a ~0,6 m; o braço desce 0,16 e o antebraço o resto
    wr = W(s * 0.03, -0.36, 0.1)
    F = Sculpt(f'antebraco{nm}_cobra')
    F.chain([(0, 0, 0), tuple(wr * 0.5 + W(0, 0, 0.02)), tuple(wr)], [0.058, 0.05, 0.036], step=0.45)
    fwd, side = W(s * 0.2, 0, 1), W(1, 0, 0)
    c = wr + W(0, -0.03, 0.03)
    F.ell(tuple(c), 0.05)
    ends = []
    for k in range(4):
        a = (k - 1.5) * 0.42
        d = (fwd * math.cos(a) + side * math.sin(a)).normalized()
        p1, p2 = c + d * 0.09 + W(0, 0.025, 0), c + d * 0.17 - W(0, 0.015, 0)
        F.chain([tuple(c), tuple(p1), tuple(p2)], [0.033, 0.029, 0.023], step=0.5)
        ends.append((p2, d))
    F.build(elb, M['bone'], 900, res=0.0095, smooth=2, disp=lambda p: 0.004 * n3(p, 16), color=lambda p, S_, w=wr: osso(p).lerp(C['pale'], clamp01((p.dot(w.normalized()) / w.length - 0.62) * 5)))
    for k, (p, d) in enumerate(ends):
        claw(elb, f'garra{k}', [p - d * 0.01, p + d * 0.06 + W(0, 0.006, 0), p + d * 0.11 - W(0, 0.03, 0)], 0.021, M['claw'])

# ================================================================ a CABEÇA: o crânio comprido saindo do capuz de fios
head = joint('J_head', (0, 0.05, 0.1), segs[0])
D = Sculpt('capuz_cobra')
D.ell((0, 0.06, -0.05), (0.2, 0.21, 0.2))
D.ell((0, 0.0, -0.02), (0.18, 0.18, 0.16))
o = D.build(head, M['lodo'], 700, res=0.013, smooth=3, disp=lambda p: lodo_ridges(p, 1.2), color=black)
fios(head, 'fio', o, 34, 0.32, lambda p: (p.x, p.y, -1.2), M['fio'], steps=6)
H = Sculpt('cranio_cobra')
H.ell((0, 0.08, 0.1), (0.155, 0.12, 0.11))
H.chain([(0, 0.05, 0.18), (0, -0.03, 0.33), (0, -0.11, 0.47), (0, -0.17, 0.54)], [0.105, 0.075, 0.048, 0.024])
for s in (1, -1):
    H.chain([(s * 0.055, -0.03, 0.3), (s * 0.13, -0.02, 0.17), (s * 0.155, 0.04, 0.05)], [0.03, 0.036, 0.034])  # o arco do rosto
    H.chain([(s * 0.035, 0.13, 0.2), (s * 0.13, 0.13, 0.12)], [0.032, 0.032])  # a sobrancelha
    H.ell((s * 0.088, 0.05, 0.2), (0.055, 0.058, 0.06), neg=True)  # a órbita enorme
    H.ell((s * 0.032, -0.02, 0.38), (0.013, 0.03, 0.06), neg=True)  # o rasgo da narina
H.build(head, M['bone'], 1300, res=0.0085, smooth=2, disp=lambda p: 0.003 * n3(p, 22) - 0.004 * rachado(p, 13), color=osso)
for s in (1, -1):
    add(head, f'orb{s}', rod([(s * 0.078, 0.05, 0.14), (s * 0.085, 0.05, 0.172)], 0.056, seg=10), M['socket'])
    add(head, f'olho{s}', rod([(s * 0.09, 0.052, 0.17), (s * 0.095, 0.052, 0.2)], [0.024, 0.016], seg=10), M['eye'])
    for k in range(6):
        t = k / 5
        b = (s * (0.09 - t * 0.055), -0.045 - t * 0.085, 0.24 + t * 0.21)
        claw(head, f'dente{s}{k}', [b, (b[0], b[1] - 0.05, b[2] + 0.012)], 0.0125, M['tooth'], n=3, seg=5)
jaw = joint('J_jaw', (0, -0.05, 0.06), head)
J = Sculpt('mandibula_cobra')
for s in (1, -1):
    J.chain([(s * 0.11, 0.0, 0.02), (s * 0.075, -0.06, 0.18), (s * 0.02, -0.12, 0.38)], [0.03, 0.028, 0.02])
J.build(jaw, M['bone'], 450, res=0.0085, smooth=2, color=osso)
for s in (1, -1):
    for k in range(5):
        t = k / 4
        b = (s * (0.088 - t * 0.055), -0.035 - t * 0.065, 0.13 + t * 0.2)
        claw(jaw, f'dente{s}{k}', [b, (b[0], b[1] + 0.045, b[2] + 0.004)], 0.011, M['tooth'], n=3, seg=5)

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
