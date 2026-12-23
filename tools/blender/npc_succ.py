"""
SUCC (O Segredo na Floresta, Ato 2 de Santo Berço — o mini chefe da mina de cristais azuis). Pela ARTE DO LIVRO DE
REGRAS que o dono mandou (2026-12-13), conferida com a miniatura de O Segredo na Floresta e a graphic novel Parte 2:
  - a pele CINZA-OLIVA, ENRUGADA em anéis (as dobras claras brilhando), com a gosma escorrendo da boca;
  - o PESCOÇO enorme de serpente subindo do corpo e fazendo a curva para a frente, até a CABEÇA de mandíbulas (o
    focinho comprido que abre em duas, cheio de dentes finos, o roxo por dentro);
  - de dentro da boca sai a LÍNGUA-TUBO, outro pescoço mais fino, que termina na segunda BOCA em FUNIL com anéis de
    dentes finos apontando para dentro (a que gruda no rosto e suga o ar);
  - QUATRO PATAS compridas e finas, de aranha: sobem do corpo até o joelho alto e descem retas até a PONTA de agulha;
  - o corpo pequeno e caroçudo pendurado entre as patas.
Juntas do InkBeast (src/combat/beasts.js): J_body, J_torso, J_head (a base do pescoço: o pescoço, a cabeça e a
língua-tubo vão nela, então o bote abaixa tudo), J_jaw (a mandíbula de baixo), J_tail, J_legFL/FR/BL/BR com J_knee*.
PROPOSTA: o tamanho (~2,3 m com o pescoço erguido) e as cores exatas.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("succ", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, joint, add, finish
from npc_fera_lib import clamp01, smooth, radii, claw
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

npc_sculpt_lib.BUDGET = 0.8  # vem em bando: malha mais leve

random.seed(71)
reset()
M = {
    'skin': vcol_material('skin_succ', 0.45),  # a pele úmida (as dobras brilham na arte)
    'maw': material('maw_succ', '#1e0c1c', 0.6),  # o roxo-escuro de dentro da boca
    'tooth': material('tooth_succ', '#e6dcc6', 0.35),
    'quitina': material('claw_quitina_succ', '#2b2b24', 0.5),
    'goo': material('goo_succ', '#8a8a78', 0.15),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'skin': '#4c4c44', 'fold': '#8c8c80', 'deep': '#26261f', 'tube': '#5a4642',
}.items()}

TY = 0.72  # a altura do corpo (pendurado entre as patas)


def wrinkles(p):
    """as dobras em anéis (em volta de cada parte) e rugas soltas"""
    return 0.011 * (ridge((p.y * 0.6 + p.z * 0.8) * 70 + n3(p, 3) * 6, 4) - 0.25) + 0.004 * n3(p, 16)


def smooth_legs(p):
    """as patas lisas e longas (na arte não têm as dobras do pescoço)"""
    return 0.003 * n3(p, 10)


def leg_color(p, S):
    """a quitina das patas: mais escura que o pescoço, manchada"""
    return C['deep'].lerp(C['skin'], clamp01(0.55 + n3(p, 9) * 1.3))


def skin_color(p, S):
    k = ridge((p.y * 0.6 + p.z * 0.8) * 70 + n3(p, 3) * 6, 4)
    f = S.field(p)
    base = C['tube'] if f.get('tube', 0) > 0.3 else C['skin']
    c = base.lerp(C['fold'], k * 0.55)
    return c.lerp(C['deep'], max(0.0, n3(p, 4)) * 0.45)


def frame(d):
    d = Vector(d).normalized()
    sd = Vector((1, 0, 0))
    up = d.cross(sd).normalized()
    return d, sd, up


def teeth_ring(jnt, name, center, d, r, n, length, inward=True, tilt=0.4):
    d, sd, up = frame(d)
    for k in range(n):
        a = k / n * math.tau
        rad = sd * math.cos(a) + up * math.sin(a)
        b = center + rad * r
        tip = b - rad * length * (1 if inward else -1) - d * length * tilt
        add(jnt, f'{name}{k}', rod([tuple(b), tuple(tip)], [length * 0.16, 0.001], seg=5), M['tooth'])


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)

# ---------------- o CORPO pequeno e caroçudo
T_ = Sculpt('corpo_succ')
T_.ell((0, 0.0, -0.04), (0.27, 0.24, 0.32))
T_.ell((0, 0.1, 0.12), (0.17, 0.2, 0.17))
T_.ell((0.1, -0.08, -0.16), (0.11, 0.1, 0.13))
T_.ell((-0.1, -0.08, -0.16), (0.11, 0.1, 0.13))
T_.ell((0, -0.14, 0.02), (0.15, 0.12, 0.16))
T_.ell((0, -0.02, -0.34), (0.2, 0.17, 0.2))
T_.build(torso, M['skin'], 1400, res=0.011, smooth=3, disp=wrinkles, color=skin_color)
tail = joint('J_tail', (0, -0.06, -0.32), torso)
TS = Sculpt('ponta_succ')
TS.chain([(0, 0, 0.04), (0, -0.05, -0.1), (0, -0.12, -0.16)], [0.08, 0.055, 0.025], step=0.5)
TS.build(tail, M['skin'], 300, res=0.01, smooth=2, disp=wrinkles, color=skin_color)

# ---------------- o PESCOÇO enorme subindo e fazendo a curva; a CABEÇA de mandíbulas na ponta
head = joint('J_head', (0, 0.14, 0.12), torso)
NECK = [(0, 0.0, 0.0), (0, 0.45, -0.1), (0, 0.95, -0.14), (0, 1.38, 0.0), (0, 1.64, 0.32), (0, 1.66, 0.7), (0, 1.48, 0.98)]
HINGE = Vector((0, 1.34, 1.08))  # a articulação das mandíbulas
HD = Vector((0, -0.42, 1)).normalized()  # para onde a cabeça aponta (frente e um pouco para baixo)
N = Sculpt('pescoco_succ')
N.chain(NECK, [0.26, 0.23, 0.21, 0.2, 0.19, 0.18, 0.17], step=0.35)
# o crânio liso e o FOCINHO de cima (a metade de cima da boca), comprido
_, sd, up = frame(HD)
N.ell(HINGE - HD * 0.06, (0.22, 0.21, 0.22))


def petala(a, L, abre):
    """uma das mandíbulas em flor (arte do Livro de Regras e do Enigma do Medo): caminho a partir da articulação"""
    r = sd * math.cos(a) + up * math.sin(a)
    return r, [HINGE + r * 0.13, HINGE + r * (0.17 + abre * 0.4) + HD * L * 0.45, HINGE + r * (0.17 + abre) + HD * L * 0.9, HINGE + r * (0.13 + abre * 1.35) + HD * L * 1.12]


PET = [(math.pi / 2, 0.46, 0.17), (math.pi * 0.93, 0.4, 0.15), (math.pi * 0.07, 0.4, 0.15), (math.pi * 1.27, 0.36, 0.12), (math.pi * 1.73, 0.36, 0.12)]
for a, L, ab in PET:
    r, P = petala(a, L, ab)
    N.chain([tuple(p) for p in P], [0.105, 0.092, 0.066, 0.03], step=0.4)
N.build(head, M['skin'], 5200, res=0.0115, smooth=3, disp=wrinkles, color=skin_color)
add(head, 'ceu_boca', rod([tuple(HINGE + HD * 0.05), tuple(HINGE + HD * 0.16)], [0.16, 0.12], seg=12), M['maw'])
for q, (a, L, ab) in enumerate(PET):
    r, P = petala(a, L, ab)
    t_ = HD.cross(r).normalized()
    Q = smooth(P, 9)
    add(head, f'gengiva{q}', rod([tuple(Vector(p) - r * 0.05) for p in Q[1:]], [0.05, 0.05, 0.048, 0.044, 0.038, 0.03, 0.02, 0.008], seg=7), M['maw'])
    for k in range(1, 9):  # as duas fileiras de dentes na borda de cada mandíbula, viradas para dentro
        w = 0.078 * (1 - (k / 9) ** 2) + 0.012
        for sg in (1, -1):
            b = Vector(Q[k]) + t_ * sg * w - r * 0.035
            claw(head, f'dentep{q}_{k}{sg}', [b, b - r * 0.05 + t_ * sg * 0.008, b - r * 0.085 - t_ * sg * 0.01], 0.0125, M['tooth'], n=4, seg=5)
# a LÍNGUA-TUBO: outro pescoço, sai da flor, desce e sobe até a segunda BOCA em FUNIL
TUBE = smooth([HINGE + HD * 0.05, HINGE + HD * 0.42 - up * 0.05, HINGE + HD * 0.74 - up * 0.02, HINGE + HD * 0.98 + up * 0.14, HINGE + HD * 1.16 + up * 0.3], 9)
HD2 = (Vector(TUBE[-1]) - Vector(TUBE[-2])).normalized()
HD2 = (HD2 + HD * 1.1 - Vector((0, 0.25, 0))).normalized()  # a boca vira para a frente
MOUTH = Vector(TUBE[-1]) + HD2 * 0.12
_, sd2, up2 = frame(HD2)
Tb = Sculpt('lingua_tubo_succ')
Tb.chain([tuple(p) for p in TUBE], radii([0.13, 0.135, 0.135, 0.14, 0.17], 9), 'tube', step=0.4)
for k in range(16):
    a = k / 16 * math.tau
    Tb.ell(MOUTH + (sd2 * math.cos(a) + up2 * math.sin(a)) * 0.2 + HD2 * 0.04, 0.078, 'tube')
Tb.ell(MOUTH + HD2 * 0.12, (0.17, 0.17, 0.17), 'tube', neg=True)
Tb.build(head, M['skin'], 2600, res=0.01, smooth=3, disp=wrinkles, color=skin_color)
add(head, 'garganta_funil', rod([tuple(MOUTH + HD2 * 0.02), tuple(MOUTH - HD2 * 0.06)], [0.17, 0.08], seg=16), M['maw'])
teeth_ring(head, 'funil_a', MOUTH + HD2 * 0.1, HD2, 0.205, 18, 0.12, tilt=0.1)
teeth_ring(head, 'funil_b', MOUTH + HD2 * 0.05, HD2, 0.17, 14, 0.1, tilt=0.2)
HDJ, upJ = HD, up
# a gosma escorrendo da boca
for k, off in enumerate((-0.08, 0.03, 0.1)):
    b = MOUTH + sd2 * off * 1.4 - up2 * 0.22 + HD2 * 0.05
    add(head, f'gosma{k}', rod([tuple(b), tuple(b - Vector((0, 0.1 + k * 0.05, 0)))], [0.012, 0.007], seg=6), M['goo'])

# a MANDÍBULA de baixo (J_jaw): a sexta pétala, a que abre no bote
jaw = joint('J_jaw', tuple(HINGE - up * 0.08), head)
J_ = Sculpt('mandibula_succ')
PJ = [(0, 0, 0), tuple(HD * 0.22 - up * 0.1), tuple(HD * 0.42 - up * 0.2), tuple(HD * 0.5 - up * 0.26)]
J_.chain(PJ, [0.12, 0.1, 0.066, 0.03], step=0.45)
J_.build(jaw, M['skin'], 700, res=0.01, smooth=2, disp=wrinkles, color=skin_color)
QJ = smooth(PJ, 9)
add(jaw, 'gengiva', rod([tuple(Vector(p) + up * 0.05) for p in QJ[1:]], [0.05, 0.05, 0.048, 0.044, 0.038, 0.03, 0.02, 0.008], seg=7), M['maw'])
for k in range(1, 9):
    for sg in (1, -1):
        b = Vector(QJ[k]) + sd * sg * (0.078 * (1 - (k / 9) ** 2) + 0.012) + up * 0.035
        claw(jaw, f'dente{k}{sg}', [b, b + up * 0.05, b + up * 0.085 - sd * sg * 0.01], 0.0125, M['tooth'], n=4, seg=5)

# ---------------- as QUATRO PATAS compridas de aranha: o joelho bem acima do corpo, a canela reta até a PONTA de agulha
LEGS = {'FL': (1, 0.12), 'FR': (-1, 0.12), 'BL': (1, -0.2), 'BR': (-1, -0.2)}
for nm, (s, z) in LEGS.items():
    fz = 1 if z > 0 else -1
    hip = joint(f'J_leg{nm}', (s * 0.16, -0.04, z), torso)
    knee_p = (s * 0.44, 0.5, fz * 0.26)
    U = Sculpt(f'coxa{nm}_succ')
    U.chain([(0, 0, 0), (s * 0.12, 0.06, fz * 0.05), (s * 0.3, 0.32, fz * 0.17), knee_p], [0.1, 0.085, 0.07, 0.078], step=0.45)
    U.build(hip, M['skin'], 600, res=0.01, smooth=3, disp=smooth_legs, color=leg_color)
    knee = joint(f'J_knee{nm}', knee_p, hip)
    fy = -(TY - 0.04 + 0.5)
    L = Sculpt(f'canela{nm}_succ')
    L.chain([(0, 0.02, 0), (s * 0.14, fy * 0.36, fz * 0.09), (s * 0.17, fy * 0.44, fz * 0.11)], [0.08, 0.05, 0.062], step=0.4)  # o segundo nó
    L.chain([(s * 0.17, fy * 0.44, fz * 0.11), (s * 0.3, fy * 0.72, fz * 0.22), (s * 0.4, fy, fz * 0.32)], [0.06, 0.036, 0.007], step=0.4)
    L.build(knee, M['skin'], 700, res=0.0085, smooth=3, disp=smooth_legs, color=leg_color)
    claw(knee, 'espinho', [(0, 0.02, 0), (s * 0.05, 0.08, fz * 0.03), (s * 0.05, 0.16, fz * 0.02)], 0.045, M['quitina'], n=6)

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
