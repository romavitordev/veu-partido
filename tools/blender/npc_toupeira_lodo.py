"""
TOUPEIRA DE LODO (O Segredo na Floresta, Ato 2 de Santo Berço — a mina de cristais verdes, D3/D17). Pela miniatura
oficial vista na wiki (2026-12-13, "Miniatura Toupeira de Lodo em O Segredo na Floresta") e o texto da página:
  - o corpo de RÉPTIL comprido e baixo, PRETO-ESVERDEADO, com placas/escamas de lagarto nas costas;
  - TRÊS PARES de patas com cinco dedos e garras (o par do meio, no tórax, é o "membro extra" de agarrar);
  - a CAUDA grande e comprida, erguida em curva;
  - a boca de lagarto, e tapando o rosto e os olhos o ÓRGÃO de toupeira-estrela: um leque de tentáculos ROSADOS em
    volta do focinho (a língua rosa pendurada embaixo).
Juntas do InkBeast (src/combat/beasts.js): J_body, J_torso, J_head, J_jaw, J_tail, J_legFL/FR/BL/BR com J_knee* — o par
do meio vai preso no torso (só balança com o corpo). Alturas as do provisório (torso a 0,28 m).
PROPOSTA: o tamanho (~1,9 m com a cauda) e as cores exatas.
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("toupeira_lodo", kind="npc")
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

random.seed(83)
reset()
M = {
    'skin': vcol_material('skin_toupeira_lodo', 0.55),
    'star': vcol_material('flesh_estrela_toupeira_lodo', 0.45),
    'claw': material('claw_toupeira_lodo', '#d0c4ae', 0.4),
    'maw': material('maw_toupeira_lodo', '#1a0606', 0.8),
    'tongue': material('flesh_lingua_toupeira_lodo', '#c05a6a', 0.45),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'skin': '#141a14', 'plate': '#2e3a2c', 'belly': '#222a20', 'pink': '#d8687a', 'pinkPale': '#f0a8b0',
}.items()}

TY = 0.28


def scales(p):
    """as escamas de lagarto: um padrão de placas (as costas), suave na barriga"""
    k = ridge(p.x * 40 + n3(p, 6) * 2, 2) * ridge(p.z * 34 + n3(p, 6) * 2, 2)
    return 0.016 * (k - 0.3) * max(0.0, min(1.0, 0.5 + p.y * 5)) + 0.004 * n3(p, 18)


def skin_color(p, S):
    k = ridge(p.x * 40 + n3(p, 6) * 2, 2) * ridge(p.z * 34 + n3(p, 6) * 2, 2)
    c = C['skin'].lerp(C['plate'], k * 0.8 * max(0.0, min(1.0, 0.5 + p.y * 5)))
    return c.lerp(C['belly'], max(0.0, min(1.0, -p.y * 6)))


def star_color(p, S):
    return C['pink'].lerp(C['pinkPale'], max(0.0, min(1.0, 0.5 + n3(p, 14))))


def claws(jnt, name, base, fwd, n=5, spread=0.05, length=0.09):
    for k in range(n):
        o = (k - (n - 1) / 2) * spread
        b = (base[0] + o, base[1], base[2])
        add(jnt, f'{name}{k}', rod(curve(b, (b[0] + o * 0.3, b[1] - 0.01, b[2] + length * 0.6 * fwd), (b[0] + o * 0.4, b[1] - 0.04, b[2] + length * fwd), 4),
                                   [0.014, 0.01, 0.006, 0.001], seg=5), M['claw'])


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)

# ---------------- o CORPO de lagarto: comprido e baixo, os ombros largos
T_ = Sculpt('corpo_toupeira_lodo')
T_.chain([(0, 0.02, 0.36), (0, 0.04, 0.1), (0, 0.02, -0.2), (0, 0.0, -0.48)], [0.2, 0.22, 0.2, 0.16], step=0.4)
for k in range(7):  # as placas salientes do dorso, como na miniatura
    T_.ell((0, 0.2 - abs(k - 3) * 0.008, 0.3 - k * 0.12), (0.07, 0.05, 0.06))
T_.build(torso, M['skin'], 1800, res=0.011, smooth=3, disp=scales, color=skin_color)
# o PAR DO MEIO (os membros extras do tórax): presos no torso, as garras abertas para agarrar
for s in (1, -1):
    A = Sculpt(f'braco_meio{s}_toupeira_lodo')
    A.chain([(s * 0.16, -0.02, -0.04), (s * 0.32, -0.02, 0.0), (s * 0.38, -0.22, 0.06)], [0.065, 0.05, 0.04], step=0.45)
    A.build(torso, M['skin'], 400, res=0.008, smooth=2, disp=scales, color=skin_color)
    claws(torso, f'garra_meio{s}_', (s * 0.38, -0.25, 0.08), 1, spread=0.035, length=0.07)

# ---------------- a CAUDA grande, erguida em curva
tail = joint('J_tail', (0, 0.02, -0.56), torso)
TS = Sculpt('cauda_toupeira_lodo')
TS.chain([(0, 0, 0.06), (0, 0.06, -0.3), (0, 0.24, -0.62), (0, 0.5, -0.8), (0, 0.72, -0.84)], [0.13, 0.1, 0.07, 0.045, 0.02], step=0.4)
TS.build(tail, M['skin'], 900, res=0.009, smooth=3, disp=scales, color=skin_color)

# ---------------- a CABEÇA de lagarto e o ÓRGÃO de toupeira-estrela tapando o rosto
head = joint('J_head', (0, 0.04, 0.46), torso)
H = Sculpt('cabeca_toupeira_lodo')
H.chain([(0, 0.0, -0.06), (0, 0.0, 0.12), (0, -0.02, 0.24)], [0.15, 0.13, 0.1], step=0.4)
H.build(head, M['skin'], 900, res=0.009, smooth=3, disp=scales, color=skin_color)
St = Sculpt('estrela_toupeira_lodo')
St.ell((0, 0.0, 0.29), (0.06, 0.06, 0.05), 'star')
for k in range(16):  # os tentáculos rosados em leque, apontando para fora (a "estrela")
    a = k / 16 * math.tau
    d = Vector((math.cos(a), math.sin(a) * 0.9, 0.5)).normalized()
    o = Vector((0, 0, 0.3))
    St.chain([tuple(o + d * 0.04), tuple(o + d * 0.16), tuple(o + d * 0.27)], [0.024, 0.016, 0.008], 'star', step=0.5)
St.build(head, M['star'], 1400, res=0.006, smooth=2, disp=lambda p: 0.002 * n3(p, 20), color=star_color)
jaw = joint('J_jaw', (0, -0.08, 0.04), head)
Jw = Sculpt('mandibula_toupeira_lodo')
Jw.chain([(0, 0, 0), (0, -0.01, 0.12), (0, 0.0, 0.2)], [0.1, 0.08, 0.06], step=0.45)
Jw.build(jaw, M['skin'], 500, res=0.008, smooth=2, disp=scales, color=skin_color)
add(jaw, 'lingua', rod(curve((0, 0.02, 0.16), (0, -0.06, 0.24), (0.02, -0.12, 0.22), 6), [0.02, 0.018, 0.015, 0.012, 0.009, 0.004], seg=8), M['tongue'])
for s in (1, -1):
    for k in range(5):
        b = (s * (0.07 - k * 0.008), 0.03, 0.06 + k * 0.03)
        add(jaw, f'dente{s}{k}', rod([b, (b[0], b[1] + 0.035, b[2] + 0.004)], [0.008, 0.001], seg=5), M['claw'])

# ---------------- as patas da frente (largas, de cavar) e as de trás: abertas para os lados, como de lagarto
LEGS = {'FL': (1, 0.3), 'FR': (-1, 0.3), 'BL': (1, -0.36), 'BR': (-1, -0.36)}
for nm, (s, z) in LEGS.items():
    front = z > 0
    hip = joint(f'J_leg{nm}', (s * 0.17, -0.04, z), torso)
    knee_p = (s * 0.2, 0.02, 0.02)
    U = Sculpt(f'coxa{nm}_toupeira_lodo')
    U.chain([(0, 0, 0), knee_p], [0.085 if front else 0.075, 0.06], step=0.45)
    U.build(hip, M['skin'], 400, res=0.008, smooth=2, disp=scales, color=skin_color)
    knee = joint(f'J_knee{nm}', knee_p, hip)
    foot = (s * 0.06, -(TY - 0.06), 0.06)
    L = Sculpt(f'canela{nm}_toupeira_lodo')
    L.chain([(0, 0, 0), foot], [0.055, 0.045], step=0.45)
    L.ell((foot[0], foot[1] - 0.02, foot[2] + 0.04), (0.07 if front else 0.055, 0.025, 0.07))  # a mão larga
    L.build(knee, M['skin'], 400, res=0.008, smooth=2, disp=scales, color=skin_color)
    claws(knee, f'garra{nm}_', (foot[0], foot[1] - 0.03, foot[2] + 0.1), 1, spread=0.03 if front else 0.025, length=0.09 if front else 0.06)

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
