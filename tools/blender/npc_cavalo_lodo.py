"""
CAVALO DE LODO (O Segredo na Floresta) — mob da onda final da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md, D30). Pela miniatura oficial vista na wiki (2026-12-13, "Miniatura Cavalo de Lodo em O
Segredo na Floresta"):
  - um cavalo PRETO e pesado, o Lodo em FIOS escorrendo pelo corpo todo;
  - a cabeça e a crina são uma massa de Lodo que se enrola em GANCHOS (como chamas curvas);
  - num FLANCO e na perna de trás desse lado o Lodo abriu e aparece a carne MARROM-ACINZENTADA RACHADA;
  - o rabo erguido e curvo como um gancho; as patas grossas.
Juntas no padrão do InkBeast (src/combat/beasts.js): body, torso, head, jaw, as quatro pernas (legFL/FR/BL/BR com o
joelho knee*) e tail. Coordenadas do jogo: x = esquerda, y = cima, z = frente. PROPOSTA: o tamanho (um cavalo grande,
~1,7 m na cernelha).
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("cavalo_lodo", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, blob, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

random.seed(71)
reset()
M = {
    'lodo': vcol_material('lodo_cavalo_lodo', 0.35),
    'curl': material('lodo_gancho_cavalo_lodo', '#0e0e10', 0.35),
    'hoof': material('casco_cavalo_lodo', '#050506', 0.5),
    'eye': material('glow_cavalo_lodo', '#ff2a1a', 0.3, emission='#ff2a1a', strength=3.0),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'black': '#0b0b0d', 'line': '#232327', 'flesh': '#6a5a50', 'fleshLight': '#9a8a7c', 'crack': '#2a201c',
}.items()}

LEG_H = 1.05  # do chão até onde a perna entra no tronco
BY = 1.42  # o centro do tronco
HALF = 0.78
LEGX, LEGZ = 0.27, 0.6
OPEN = -1  # o lado do flanco aberto (a miniatura: o lado direito do cavalo, visto de trás)


def lines(p):
    """os fios do Lodo escorrendo pelo corpo (cristas onduladas, mais na vertical nos flancos)"""
    return 0.007 * (ridge((p.x * 0.4 + p.y * 1.0) * 150 + p.z * 60 + n3(p, 2) * 2.5, 3) - 0.3) + 0.003 * n3(p, 12)


def open_flank(p):
    """1 dentro da ferida: o flanco de trás do lado aberto e a coxa dessa perna (borda irregular pelo ruído)"""
    if p.x * OPEN < 0.08:
        return 0.0
    d = ((p.z + 0.35) / 0.42) ** 2 + ((p.y - BY + 0.05) / 0.42) ** 2
    leg = ((p.z + LEGZ) / 0.16) ** 2 + ((p.y - 0.6) / 0.5) ** 2  # a coxa/canela de trás
    k = min(d, leg) + n3(p * 3, 1) * 0.6
    return 1.0 if k < 1.0 else 0.0


def lodo_color(p, S):
    if open_flank(p) > 0.5:
        crack = ridge(n3(p * 9, 1) * 12, 6)  # as rachaduras escuras na carne
        return C['flesh'].lerp(C['fleshLight'], max(0.0, n3(p, 6) + 0.3)).lerp(C['crack'], crack * 0.8)
    k = ridge((p.x * 0.4 + p.y * 1.0) * 150 + p.z * 60 + n3(p, 2) * 2.5, 3)
    return C['black'].lerp(C['line'], k * 0.45)


def world(p, off):
    return Vector((p.x + off[0], p.y + off[1], p.z + off[2]))


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, BY, 0), body)
T = Sculpt('tronco_cavalo_lodo')
T.chain([(0, 0.02, -HALF), (0, -0.02, -HALF * 0.2), (0, 0.06, HALF * 0.55)], [0.36, 0.37, 0.42], step=0.45)  # o barril, fundo no peito e seco na barriga
T.ell((0, 0.16, -HALF * 0.85), (0.42, 0.4, 0.36))  # a garupa alta e redonda
T.ell((0, 0.02, HALF * 0.78), (0.42, 0.44, 0.36))  # o peito largo
T.chain([(0, 0.2, HALF * 0.8), (0, 0.55, HALF * 1.02), (0, 0.8, HALF * 1.24)], [0.36, 0.3, 0.24], step=0.45)  # o pescoço grosso e arqueado
T.build(torso, M['lodo'], 4200, res=0.014, smooth=3, disp=lines, color=lambda p, S: lodo_color(world(p, (0, BY, 0)), S))

# a CRINA: ganchos de Lodo se enrolando pelo pescoço (como chamas curvas)
for i in range(30):
    t = i / 29
    base = Vector((random.uniform(0.0, 0.16) * (1 if i % 2 else -1), 0.2 + t * 0.66, HALF * (0.78 + t * 0.42)))
    ln = random.uniform(0.36, 0.62)
    s = 1 if i % 2 else -1
    pts = curve(tuple(base), tuple(base + Vector((s * 0.12, ln * 0.7, -ln * 0.5))), tuple(base + Vector((s * 0.22, ln * 0.6, -ln * 0.95))), 7)
    pts += curve(pts[-1], (pts[-1][0] + s * 0.05, pts[-1][1] - 0.12, pts[-1][2] - 0.02), (pts[-1][0] + s * 0.0, pts[-1][1] - 0.14, pts[-1][2] + 0.1), 4)[1:]
    add(torso, f'crina{i}', rod(pts, [0.095, 0.09, 0.083, 0.074, 0.064, 0.054, 0.044, 0.034, 0.023, 0.012, 0.003], seg=7), M['curl'])

# ================================================================ a cabeça comprida, também tomada pelo Lodo
head = joint('J_head', (0, 0.8, HALF * 1.24), torso)
H = Sculpt('cabeca_cavalo_lodo')
H.ell((0, 0.05, 0.0), (0.21, 0.23, 0.22))
H.chain([(0, 0.02, 0.05), (0, -0.2, 0.36), (0, -0.44, 0.6)], [0.19, 0.15, 0.115], step=0.45)
H.ell((0, -0.47, 0.64), (0.13, 0.1, 0.1))  # o focinho quadrado de cavalo
for s in (1, -1):
    H.ell((s * 0.12, -0.12, 0.12), (0.08, 0.16, 0.12))  # a ganacha: o osso largo da mandíbula do cavalo
    H.ell((s * 0.06, -0.45, 0.73), (0.03, 0.035, 0.03), neg=True)  # as narinas
    H.ell((s * 0.17, 0.05, 0.17), (0.05, 0.05, 0.05), neg=True)  # a órbita funda  # o focinho comprido para baixo
H.build(head, M['lodo'], 1300, res=0.01, smooth=3, disp=lines, color=lambda p, S: lodo_color(world(p, (0, 9, 9)), S))
for s in (1, -1):
    add(head, f'olho{s}', blob((s * 0.18, 0.06, 0.14), (0.032, 0.038, 0.038), seg=8, rings=6), M['eye'])
    # as orelhas viraram ganchos de Lodo, e mais dois na testa (a miniatura: a cabeça é uma coroa de ganchos)
    for k, (bx, by, bz, ln) in enumerate(((0.1, 0.22, -0.04, 0.38), (0.06, 0.2, 0.12, 0.3), (0.16, 0.1, -0.1, 0.32))):
        b = (s * bx, by, bz)
        pts = curve(b, (s * (bx + 0.1), by + ln * 0.8, bz - 0.05), (s * (bx + 0.22), by + ln * 0.75, bz + 0.12), 6)
        add(head, f'gancho{s}{k}', rod(pts, [0.085, 0.078, 0.064, 0.046, 0.024, 0.003], seg=7), M['curl'])
jaw = joint('J_jaw', (0, -0.42, 0.44), head)
add(jaw, 'queixo', blob((0, -0.02, 0.08), (0.1, 0.05, 0.13), seg=10, rings=6), M['curl'])

# ================================================================ as pernas grossas com cascos
UPPER, LOWER = 0.52, 0.5
for name, x, z in (('FL', LEGX, LEGZ), ('FR', -LEGX, LEGZ), ('BL', LEGX, -LEGZ), ('BR', -LEGX, -LEGZ)):
    back = name[0] == 'B'
    leg = joint(f'J_leg{name}', (x, LEG_H - BY, z), torso)
    L = Sculpt(f'coxa{name}_cavalo_lodo')
    L.chain([(0, 0.3, 0), (0, -UPPER * 0.5, -0.06 if back else 0.03), (0, -UPPER, 0)], [0.25 if back else 0.2, 0.13, 0.095], step=0.5)
    L.build(leg, M['lodo'], 700, res=0.012, smooth=2, disp=lines, color=lambda p, S, x=x, z=z: lodo_color(world(p, (x, LEG_H, z)), S))
    knee = joint(f'J_knee{name}', (0, -UPPER, 0), leg)
    K = Sculpt(f'canela{name}_cavalo_lodo')
    K.chain([(0, 0.02, 0), (0, -LOWER * 0.6, 0.02 if back else -0.01), (0, -LOWER + 0.08, 0.02)], [0.1, 0.066, 0.075], step=0.5)
    K.ell((0, -LOWER + 0.06, 0.02), (0.13, 0.08, 0.13))  # a quartela grossa
    K.build(knee, M['lodo'], 500, res=0.011, smooth=2, disp=lines,
            color=lambda p, S, x=x, z=z: lodo_color(world(p, (x, LEG_H - UPPER, z)), S))
    add(knee, 'casco', blob((0, -LOWER + 0.02, 0.03), (0.13, 0.05, 0.15), seg=12, rings=6), M['hoof'])

# ================================================================ o rabo erguido em gancho
tail = joint('J_tail', (0, 0.22, -HALF - 0.22), torso)
pts = curve((0, 0, 0), (0, 0.25, -0.35), (0, 0.55, -0.42), 8) + curve((0, 0.58, -0.42), (0, 0.72, -0.4), (0, 0.66, -0.22), 5)[1:]
Tl = Sculpt('rabo_cavalo_lodo')
Tl.chain(pts, [0.1, 0.095, 0.09, 0.085, 0.08, 0.075, 0.07, 0.065, 0.055, 0.045, 0.035, 0.02], step=0.5)
Tl.build(tail, M['lodo'], 700, res=0.01, smooth=2, disp=lines, color=lambda p, S: C['black'].lerp(C['line'], max(0.0, n3(p, 8))))

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
