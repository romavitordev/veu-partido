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
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("succ", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

random.seed(71)
reset()
M = {
    'skin': vcol_material('skin_succ', 0.45),  # a pele úmida (as dobras brilham na arte)
    'maw': material('maw_succ', '#4a2a4c', 0.5),  # o roxo de dentro da boca
    'tooth': material('tooth_succ', '#e6dcc6', 0.35),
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
N.ell(HINGE - HD * 0.02 + Vector((0, 0.06, 0)), (0.26, 0.21, 0.28))
N.ell(HINGE + HD * 0.24 + Vector((0, 0.05, 0)), (0.22, 0.11, 0.34))
N.ell(HINGE + HD * 0.6 + Vector((0, 0.03, 0)), (0.15, 0.08, 0.18))
N.build(head, M['skin'], 3600, res=0.011, smooth=3, disp=wrinkles, color=skin_color)
_, sd, up = frame(HD)
add(head, 'ceu_boca', rod([tuple(HINGE - up * 0.0), tuple(HINGE + HD * 0.42 - up * 0.01)], [0.13, 0.08], seg=10, flat=0.4), M['maw'])
for sgn in (1, -1):  # os dentes do focinho de cima, finos e compridos, apontando para baixo
    for k in range(9):
        b = HINGE + HD * (0.1 + k * 0.065) + sd * sgn * (0.15 - k * 0.007) - up * 0.06
        add(head, f'dente_cima{sgn}_{k}', rod([tuple(b), tuple(b - up * (0.07 - k * 0.003) + HD * 0.01)], [0.011, 0.001], seg=5), M['tooth'])
# a LÍNGUA-TUBO saindo do fundo da boca e a segunda BOCA em FUNIL na ponta
TUBE = [HINGE - up * 0.1, HINGE + HD * 0.4 - up * 0.2, HINGE + HD * 0.8 - up * 0.14, HINGE + HD * 1.1 + up * 0.02]
MOUTH = TUBE[-1] + HD * 0.1
Tb = Sculpt('lingua_tubo_succ')
Tb.chain([tuple(p) for p in TUBE], [0.13, 0.12, 0.12, 0.14], 'tube', step=0.4)
for k in range(14):  # o funil: o lábio grosso em volta
    a = k / 14 * math.tau
    Tb.ell(MOUTH + (sd * math.cos(a) + up * math.sin(a)) * 0.26, 0.085, 'tube')
Tb.ell(MOUTH + HD * 0.06, (0.21, 0.21, 0.14), 'tube', neg=True)
Tb.build(head, M['skin'], 2200, res=0.009, smooth=3, disp=wrinkles, color=skin_color)
add(head, 'garganta_funil', rod([tuple(MOUTH - HD * 0.01), tuple(MOUTH - HD * 0.1)], [0.21, 0.08], seg=16), M['maw'])
teeth_ring(head, 'funil_a', MOUTH, HD, 0.25, 26, 0.11)
teeth_ring(head, 'funil_b', MOUTH - HD * 0.06, HD, 0.18, 20, 0.085)
# a gosma escorrendo da boca
for k, off in enumerate((-0.08, 0.03, 0.1)):
    b = MOUTH + sd * off * 1.4 - up * 0.19
    add(head, f'gosma{k}', rod([tuple(b), tuple(b - Vector((0, 0.1 + k * 0.05, 0)))], [0.012, 0.007], seg=6), M['goo'])

# a MANDÍBULA de baixo (J_jaw): abre para baixo no bote
jaw = joint('J_jaw', tuple(HINGE - up * 0.05), head)
J_ = Sculpt('mandibula_succ')
J_.chain([(0, 0, 0), tuple(HD * 0.3 - up * 0.07), tuple(HD * 0.58 - up * 0.04)], [0.17, 0.12, 0.07], step=0.45)
J_.build(jaw, M['skin'], 900, res=0.009, smooth=2, disp=wrinkles, color=skin_color)
for sgn in (1, -1):
    for k in range(8):
        b = HD * (0.1 + k * 0.06) + sd * sgn * (0.13 - k * 0.006) + up * 0.05
        add(jaw, f'dente_baixo{sgn}_{k}', rod([tuple(b), tuple(b + up * (0.06 - k * 0.003))], [0.01, 0.001], seg=5), M['tooth'])

# ---------------- as QUATRO PATAS compridas de aranha: o joelho bem acima do corpo, a canela reta até a PONTA de agulha
LEGS = {'FL': (1, 0.12), 'FR': (-1, 0.12), 'BL': (1, -0.2), 'BR': (-1, -0.2)}
for nm, (s, z) in LEGS.items():
    fz = 1 if z > 0 else -1
    hip = joint(f'J_leg{nm}', (s * 0.16, -0.04, z), torso)
    knee_p = (s * 0.48, 0.58, fz * 0.28)
    U = Sculpt(f'coxa{nm}_succ')
    U.chain([(0, 0, 0), (s * 0.2, 0.3, fz * 0.1), knee_p], [0.07, 0.055, 0.05], step=0.45)
    U.build(hip, M['skin'], 600, res=0.009, smooth=3, disp=smooth_legs, color=skin_color)
    knee = joint(f'J_knee{nm}', knee_p, hip)
    foot = (s * 0.55, -(TY - 0.04 + 0.58), fz * 0.42)  # até o chão
    L = Sculpt(f'canela{nm}_succ')
    L.chain([(0, 0, 0), (s * 0.18, -0.35, fz * 0.13), (s * 0.4, -0.85, fz * 0.3), foot], [0.05, 0.038, 0.022, 0.006], step=0.4)
    L.build(knee, M['skin'], 600, res=0.007, smooth=3, disp=smooth_legs, color=skin_color)

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
