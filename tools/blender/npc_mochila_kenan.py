"""
A MOCHILA DE EXPLOSIVOS do Kenan (O Segredo na Floresta, ep. 15; a miniatura da Mochila) — public/npcs/mochila_kenan.glb.
Couro marrom quase preto, duas tiras com fivela na frente, um remendo laranja-ferrugem, a aba caída e o LODO escorrendo por
cima. As bananas de dinamite aparecem debaixo da aba. A origem fica nas costas dela (z = 0), a meia altura.
"""
import sys, os, math, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish, add, rod
from npc_fera_lib import tube, drips
from npc_sculpt_lib import Sculpt, vcol_material, n3, ridge, white_vcols
random.seed(36)
reset()
leather = vcol_material('couro_mochila', 0.6)
strap = material('tira_mochila', '#2a1a10', 0.7)
patch = material('remendo_mochila', '#a4531f', 0.85)
metal = material('fivela_mochila', '#8a7a52', 0.4, metal=0.5)
red = material('dinamite_mochila', '#8e2a1c', 0.7)
wick = material('pavio_mochila', '#b8a888', 0.9)
lodo = material('lodo_mochila', '#08090a', 0.12)
A, D, E = (Vector(hex_rgb(c)) for c in ('#3e281a', '#1e130c', '#5a3c26'))
J = joint('J_body', (0, 0, 0))
S = Sculpt('mochila')
for y in (-0.16, -0.06, 0.05, 0.13):
    for x in (-0.09, 0, 0.09):
        S.ell((x, y, 0.1), (0.13, 0.11, 0.115))
for x in (-0.1, 0.1):
    S.ell((x * 1.35, -0.13, 0.1), (0.09, 0.1, 0.085))  # os bolsos dos lados
S.ell((0, -0.13, 0.19), (0.13, 0.1, 0.07))
wr = lambda p: ridge(p.y * 40 + n3(p, 7) * 5, 3)
S.build(J, leather, 2600, res=0.011, smooth=3, disp=lambda p: 0.004 * wr(p) + 0.004 * n3(p, 14),
        color=lambda p, _: D.lerp(A, max(0, min(1, 0.6 + n3(p, 5)))).lerp(E, max(0, n3(p, 19)) * 0.8))
F = Sculpt('aba')
for i in range(6):
    t = i / 5
    for x in (-0.12, -0.06, 0, 0.06, 0.12):
        F.ell((x, 0.2 - 0.17 * t ** 2, 0.03 + 0.2 * math.sin(t * 1.6)), (0.065, 0.026, 0.04))
F.build(J, leather, 1100, res=0.009, smooth=2, disp=lambda p: 0.003 * n3(p, 12), color=lambda p, _: D.lerp(E, max(0, min(1, 0.45 + n3(p, 6)))))
for s in (1, -1):
    x = s * 0.075
    add(J, f'tira{s}', rod([(x, 0.2, 0.05), (x, 0.17, 0.2), (x, 0.06, 0.255), (x, -0.08, 0.262)], [0.018] * 4, seg=6, flat=0.35), strap)
    add(J, f'fivela{s}', rod([(x - 0.02, 0.0, 0.268), (x + 0.02, 0.0, 0.268), (x + 0.02, 0.035, 0.266), (x - 0.02, 0.035, 0.266), (x - 0.02, 0.0, 0.268)], 0.005, seg=5), metal)
    tube(J, f'alca{s}', [(x, 0.17, 0.02), (x * 1.3, 0.12, -0.08), (x * 1.5, -0.05, -0.09), (x * 1.5, -0.19, 0.03)], [0.016] * 4, strap, n=12, seg=6, flat=0.45)
add(J, 'remendo', rod([(0.05, -0.11, 0.258), (0.12, -0.12, 0.236)], [0.045, 0.045], seg=4, flat=0.16), patch)
for i in range(7):
    x = -0.105 + i * 0.035
    add(J, f'dina{i}', rod([(x, 0.08, 0.12), (x * 1.05, 0.255 + 0.02 * (i % 2), 0.1 + 0.03 * (i % 3))], 0.019, seg=9), red)
    tube(J, f'pavio{i}', [(x * 1.05, 0.25 + 0.02 * (i % 2), 0.1 + 0.03 * (i % 3)), (x * 1.2, 0.3, 0.12), (x * 1.1 + 0.02, 0.33, 0.15)], [0.0045, 0.004, 0.003], wick, n=6, seg=4)
L = Sculpt('lodo')
for k in range(9):
    x = -0.15 + k * 0.037
    L.chain([(x, 0.19, 0.04), (x, 0.16, 0.19), (x + 0.01, 0.05 - 0.13 * random.random(), 0.265)], [0.032, 0.03, 0.014])
L.build(J, lodo, 1300, res=0.009, smooth=2)
drips(J, [(-0.12, -0.02, 0.25), (0.02, -0.03, 0.27), (0.13, -0.05, 0.24)], lodo, 0.05, 0.16, 0.011)
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
