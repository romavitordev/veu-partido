"""
LABRA (O Segredo na Floresta, Ato 2 de Santo Berço — a criatura da mina de cristais vermelhos, D3/D17). Pela miniatura
oficial vista na wiki (2026-12-13, "Miniatura Labra em O Segredo na Floresta") e o texto da página:
  - um VERME enorme (~3 m), o corpo marrom-escuro separado em ANÉIS (as linhas claras finas entre eles);
  - a frente é uma BOCA CIRCULAR enorme, aberta, com os dentes pontudos rodeando todo o interior (preto lá dentro);
  - dois OLHOS VERMELHOS grandes e brilhantes nos lados da cabeça, saltados;
  - o CHOCALHO bege, em gomos, na ponta da cauda.
Mesmas juntas da Cobra de Lodo (npc_cobra_lodo.py → combat/lodoBeasts.js, LodoSnake): J_body, J_seg0 … J_seg9 em
cadeia (0,33 m cada, ao longo de -z), J_head (filha do seg0) e J_jaw — a mesma ondulação de serpente.
PROPOSTA: a grossura (0,36 m de raio) e as cores exatas.
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("labra", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

random.seed(31)
reset()
M = {
    'skin': vcol_material('skin_labra', 0.6),
    'maw': material('maw_labra', '#0a0606', 0.9),
    'tooth': material('tooth_labra', '#e8dcc4', 0.35),
    'eye': material('glow_labra', '#ff2a1a', 0.3, emission='#ff2a1a', strength=2.5),
    'rattle': vcol_material('rattle_labra', 0.55),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'skin': '#3a3330', 'ring': '#6a5c54', 'belly': '#4a3e38', 'rattle': '#bfae8a', 'rattleDark': '#7a6a50',
}.items()}

N = 10
SEG = 0.33
R = [0.38, 0.38, 0.37, 0.35, 0.33, 0.3, 0.27, 0.24, 0.2, 0.17, 0.13]


def rings(p):
    """os anéis do verme: sulcos fundos a cada ~11 cm, mais o ruído fino"""
    return -0.018 * ridge(p.z * 56 + n3(p, 2) * 0.4, 10) + 0.0015 * n3(p, 14)


def skin_color(p, S):
    k = ridge(p.z * 56 + n3(p, 2) * 0.6, 10)
    c = C['skin'].lerp(C['belly'], max(0.0, -p.y * 3))
    return c.lerp(C['ring'], k * 0.8)


def rattle_color(p, S):
    k = ridge(p.z * 40, 3)
    return C['rattle'].lerp(C['rattleDark'], k)


body = joint('J_body', (0, R[2], 0))
prev = body
segs = []
for i in range(N):
    jnt = joint(f'J_seg{i}', (0, 0, 0) if i == 0 else (0, 0, -SEG), prev)
    segs.append(jnt)
    r0, r1 = R[i], R[i + 1]
    if i < 8:
        S = Sculpt(f'seg{i}_labra')
        S.chain([(0, 0, 0.06 if i else -0.32), (0, 0, -SEG * 0.5 if i else -0.4), (0, 0, -SEG - 0.04)], [r0 * 1.02, (r0 + r1) * 0.5, r1], step=0.35)
        S.build(jnt, M['skin'], 900, res=0.014, smooth=3, disp=rings, color=skin_color)
    else:
        # o CHOCALHO: gomos bege encaixados uns nos outros (como o da cascavel)
        S = Sculpt(f'chocalho{i}_labra')
        for k in range(3):
            z = -SEG * (0.1 + k * 0.33)
            S.ell((0, 0, z), (r0 * (1 - k * 0.12), r0 * 0.8 * (1 - k * 0.12), SEG * 0.22), 'rattle')
        S.build(jnt, M['rattle'], 500, res=0.01, smooth=2, disp=lambda p: 0.003 * n3(p, 12), color=rattle_color)
    prev = jnt

# ================================================================ a cabeça: a BOCA CIRCULAR enorme
head = joint('J_head', (0, 0.0, 0.1), segs[0])
HR = 0.42  # o raio da boca (maior que o corpo, como na miniatura)
Hs = Sculpt('cabeca_labra')
Hs.chain([(0, 0, -0.62), (0, 0, -0.36)], [0.38, 0.4], step=0.35)
for z in (-0.22, -0.08):  # o tubo da boca: anéis ocos até o lábio (sem tampa na frente)
    for k in range(16):
        a = k / 16 * math.tau
        Hs.ell((math.cos(a) * 0.3, math.sin(a) * 0.3, z), 0.13)
for k in range(18):  # o lábio grosso em anel
    a = k / 18 * math.tau
    Hs.ell((math.cos(a) * HR * 0.86, math.sin(a) * HR * 0.86, 0.12), 0.13)
Hs.ell((0, 0, 0.18), (HR * 0.7, HR * 0.7, 0.3), neg=True)  # o buraco da boca
Hs.build(head, M['skin'], 2600, res=0.014, smooth=3, disp=rings, color=skin_color)
add(head, 'garganta', rod([(0, 0, 0.02), (0, 0, -0.14)], [HR * 0.66, HR * 0.3], seg=20), M['maw'])
# os DENTES rodeando todo o interior, em três anéis, apontando para o centro
for ring, (rr, n, z) in enumerate(((0.7, 26, 0.14), (0.58, 22, 0.07), (0.44, 18, 0.01))):
    for k in range(n):
        a = (k + ring * 0.5) / n * math.tau
        d = Vector((math.cos(a), math.sin(a), 0))
        b = d * HR * rr + Vector((0, 0, z))
        tip = b - d * (0.1 - ring * 0.02) - Vector((0, 0, 0.03))
        add(head, f'dente{ring}_{k}', rod([tuple(b), tuple(tip)], [0.018 - ring * 0.003, 0.001], seg=5), M['tooth'])
# os OLHOS vermelhos saltados nos lados da cabeça
for s in (1, -1):
    E = Sculpt(f'olho_base{s}_labra')
    E.ell((s * 0.38, 0.12, -0.12), (0.12, 0.13, 0.13))
    E.build(head, M['skin'], 300, res=0.008, smooth=2, color=skin_color)
    add(head, f'olho{s}', rod([(s * 0.44, 0.15, -0.15), (s * 0.52, 0.17, -0.08)], [0.1, 0.06], seg=12), M['eye'])
# a "mandíbula" (J_jaw): a borda de baixo do lábio, que abaixa no bote
jaw = joint('J_jaw', (0, -0.2, 0.1), head)
Js = Sculpt('labio_baixo_labra')
for k in range(7):
    a = math.pi * (1.15 + k / 6 * 0.7)
    Js.ell((math.cos(a) * HR * 0.86, math.sin(a) * HR * 0.86 + 0.2, 0.08), 0.12)
Js.build(jaw, M['skin'], 700, res=0.012, smooth=2, disp=rings, color=skin_color)

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
