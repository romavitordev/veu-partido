"""
COBRA DE LODO (O Segredo na Floresta) — mob das ondas do meio da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md, D30). Pela miniatura oficial vista na wiki (2026-12-13, "Miniatura Cobra de Lodo em O
Segredo na Floresta"):
  - o corpo de serpente GROSSO, PRETO como o Lodo, com o desenho de fios escorrendo ao longo dele; a frente erguida;
  - a cabeça é um CRÂNIO cinza (focinho comprido, de bicho), as órbitas fundas com os OLHOS VERMELHOS;
  - DUAS PATAS DIANTEIRAS de osso cinza, os pés claros de osso com garras compridas;
  - as COSTELAS claras saltando dos dois lados do peito.
Mesmas juntas da Cobra Infectada (npc_cobra_tinta.py → src/combat/beasts.js, InkSnake): J_body, J_seg0 … J_seg9 em
cadeia (0,33 m cada, ao longo de -z), J_head (filha do seg0) e J_jaw — a mesma ondulação. As patas: J_armL/J_armR no
seg1 (e o cotovelo J_elbL/J_elbR), paradas até o jogo animá-las. PROPOSTA: o tamanho (~3,3 m, mais grossa que a da Ilha).
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("cobra_lodo", kind="npc")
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

random.seed(43)
reset()
M = {
    'lodo': vcol_material('lodo_cobra_lodo', 0.35),  # o Lodo preto e úmido (cor por vértice: os fios mais claros)
    'bone': vcol_material('bone_cobra_lodo', 0.7),  # o crânio e as patas de osso cinza
    'claw': material('claw_cobra_lodo', '#d8cdb6', 0.5),
    'eye': material('glow_cobra_lodo', '#ff2a1a', 0.3, emission='#ff2a1a', strength=3.0),
    'socket': material('maw_cobra_lodo', '#0a0808', 0.9),
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'black': '#0c0c0e', 'line': '#26262a', 'bone': '#8a8a86', 'boneDark': '#55554f', 'bonePale': '#d6ccb4', 'rib': '#c8c0aa',
}.items()}

N = 10
SEG = 0.33
R = [0.13, 0.17, 0.2, 0.21, 0.21, 0.2, 0.17, 0.13, 0.09, 0.05, 0.012]  # mais grossa que a da Ilha (a miniatura)
RIBS = (1, 2, 3)  # os segmentos do peito com as costelas dos dois lados


def lines(p):
    """os fios do Lodo escorrendo ao longo do corpo (cristas longitudinais onduladas)"""
    th = math.atan2(p.x, p.y)
    return 0.006 * (ridge(14 * th + 3 * math.sin(p.z * 6 + n3(p, 2) * 2), 3) - 0.3) + 0.003 * n3(p, 12)


def lodo_color(p, S):
    f = S.field(p)
    if f.get('rib', 0) > 0.3:
        return C['rib']
    th = math.atan2(p.x, p.y)
    k = ridge(14 * th + 3 * math.sin(p.z * 6 + n3(p, 2) * 2), 3)
    return C['black'].lerp(C['line'], k * 0.8)


def bone_color(p, S):
    f = S.field(p)
    if f.get('foot', 0) > 0.3:
        return C['bonePale']
    return C['bone'].lerp(C['boneDark'], max(0.0, min(1.0, 0.5 + n3(p, 10) * 1.4)))


body = joint('J_body', (0, R[3], 0))
prev = body
segs = []
for i in range(N):
    jnt = joint(f'J_seg{i}', (0, 0, 0) if i == 0 else (0, 0, -SEG), prev)
    segs.append(jnt)
    S = Sculpt(f'seg{i}_cobra_lodo')
    r0, r1 = R[i], R[i + 1]
    S.chain([(0, 0, 0.06), (0, 0, -SEG * 0.5), (0, 0, -SEG - 0.04)], [r0 * 1.02, (r0 + r1) * 0.5, r1], step=0.4)
    if i in RIBS:
        # as COSTELAS claras saltando dos lados do peito (a miniatura: três ou quatro arcos de cada lado)
        for sd in (1, -1):
            for k in range(4):  # arcos soltos do corpo no meio, mais grossos e mais para fora (de longe tinham sumido)
                z = -SEG * (0.1 + k * 0.25)
                S.chain([(sd * r0 * 0.7, r0 * 0.6, z), (sd * r0 * 1.3, r0 * 0.05, z + 0.02), (sd * r0 * 1.12, -r0 * 0.6, z + 0.03), (sd * r0 * 0.7, -r0 * 0.95, z + 0.05)], [0.03, 0.032, 0.026, 0.014], 'rib', step=0.5)
    S.build(jnt, M['lodo'], 1000 if i < 8 else 500, res=0.01, smooth=3, disp=lines, color=lodo_color)
    prev = jnt

# ================================================================ as PATAS dianteiras de osso, no peito (seg1)
UP, FORE = 0.3, 0.32
for s, nm in ((1, 'L'), (-1, 'R')):
    arm = joint(f'J_arm{nm}', (s * R[1] * 0.85, -R[1] * 0.2, -SEG * 0.3), segs[1])
    A = Sculpt(f'braco{nm}_cobra_lodo')
    A.chain([(0, 0.02, 0), (s * 0.08, -UP * 0.5, 0.05), (s * 0.12, -UP, 0.08)], [0.075, 0.06, 0.05], 'bone', step=0.5)
    A.build(arm, M['bone'], 500, res=0.008, smooth=2, disp=lambda p: 0.004 * n3(p, 14), color=bone_color)
    elb = joint(f'J_elb{nm}', (s * 0.12, -UP, 0.08), arm)
    F = Sculpt(f'antebraco{nm}_cobra_lodo')
    # o antebraço até o chão e o PÉ claro de osso (o chão fica em -R[3] da raiz, ~0,21 m abaixo do eixo)
    F.chain([(0, 0, 0), (0, -0.12, 0.06), (0, -0.2, 0.1)], [0.05, 0.045, 0.05], 'bone', step=0.5)
    F.ell((0, -0.22, 0.16), (0.07, 0.03, 0.08), 'foot')
    F.build(elb, M['bone'], 500, res=0.007, smooth=2, disp=lambda p: 0.004 * n3(p, 14), color=bone_color)
    for k in range(4):  # as garras compridas e curvas
        a = (k - 1.5) * 0.35
        b = (math.sin(a) * 0.06, -0.22, 0.2 + math.cos(a) * 0.02)
        add(elb, f'garra{k}', rod(curve(b, (b[0] * 1.3, -0.215, b[2] + 0.07), (b[0] * 1.45, -0.245, b[2] + 0.11), 5),
                                  [0.017, 0.013, 0.009, 0.005, 0.001], seg=6), M['claw'])

# ================================================================ a cabeça: o CRÂNIO cinza de focinho comprido
head = joint('J_head', (0, 0.05, 0.1), segs[0])
HL = 0.56  # o crânio GRANDE (na miniatura é quase da largura do pescoço) e de focinho comprido, de bicho
Hs = Sculpt('cranio_cobra_lodo')
Hs.ell((0, 0.05, 0.08), (0.17, 0.15, 0.17), 'bone')  # a caixa do crânio
Hs.ell((0, 0.04, HL * 0.42), (0.13, 0.1, 0.16), 'bone')  # o focinho largo na base
Hs.ell((0, 0.02, HL * 0.72), (0.1, 0.075, 0.13), 'bone')  # o focinho comprido
Hs.ell((0, 0.0, HL * 0.95), (0.08, 0.06, 0.07), 'bone')  # a ponta (o nariz)
Hs.ell((0, 0.14, HL * 0.22), (0.08, 0.05, 0.2), 'bone')  # a crista do alto do crânio até a testa
for s in (1, -1):
    Hs.ell((s * 0.1, 0.1, HL * 0.3), (0.07, 0.06, 0.07), 'bone', neg=True)  # a ÓRBITA funda e grande
    Hs.ell((s * 0.16, 0.0, 0.08), (0.05, 0.06, 0.08), 'bone', neg=True)  # o buraco da têmpora
    Hs.ell((s * 0.035, 0.03, HL * 1.0), (0.022, 0.02, 0.03), 'bone', neg=True)  # as narinas
Hs.build(head, M['bone'], 1600, res=0.008, smooth=3, disp=lambda p: 0.005 * n3(p, 12), color=bone_color)
for s in (1, -1):
    add(head, f'orbita{s}', rod([(s * 0.085, 0.095, HL * 0.28), (s * 0.095, 0.095, HL * 0.32)], 0.055, seg=10), M['socket'])
    add(head, f'olho{s}', rod([(s * 0.1, 0.097, HL * 0.29), (s * 0.108, 0.097, HL * 0.315)], 0.03, seg=8), M['eye'])
jaw = joint('J_jaw', (0, -0.07, 0.05), head)
Js = Sculpt('mandibula_cobra_lodo')
Js.chain([(0, -0.01, 0.0), (0, -0.03, HL * 0.5), (0, -0.03, HL * 0.85)], [0.12, 0.085, 0.055], 'bone', step=0.5)
Js.build(jaw, M['bone'], 700, res=0.008, smooth=2, disp=lambda p: 0.005 * n3(p, 12), color=bone_color)
for s in (1, -1):
    for k in range(7):  # os dentes do crânio: compridos e tortos, em cima e embaixo
        z = HL * (0.3 + k * 0.095)
        x = s * (0.085 - k * 0.006)
        ln = 0.1 if k in (1, 5) else 0.07
        add(jaw, f'dente{s}{k}', rod([(x, 0.0, z), (x * 1.05, ln * 0.6, z + 0.008), (x * 0.95, ln, z + 0.002)], [0.017, 0.012, 0.002], seg=6), M['claw'])
        add(head, f'denteC{s}{k}', rod([(x * 1.05, -0.02, z + 0.025), (x * 1.1, -0.02 - ln * 0.7, z + 0.03), (x, -0.02 - ln * 1.15, z + 0.02)], [0.018, 0.012, 0.002], seg=6), M['claw'])

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
