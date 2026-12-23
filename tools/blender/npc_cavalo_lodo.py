"""
CAVALO DE LODO (O Segredo na Floresta) — mob das ondas da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md). REFEITO em 2026-12-23 olhando a miniatura oficial (dono: os mobs de Santo Berço são os
principais a melhorar): o de antes tinha cara de cavalinho. Na miniatura:
  - NÃO HÁ ROSTO: a cabeça é um redemoinho de mechas de Lodo que sobem em ganchos, como fogo preto;
  - a garupa é uma CORCOVA muito mais alta que a frente; tudo é preto e feito de fios;
  - um flanco e a perna de trás desse lado estão secos: pele marrom RACHADA com riscos claros;
  - patas com dedos e garras no lugar dos cascos; o rabo sai reto para trás e vira gancho para cima.
Juntas do InkBeast (src/combat/beasts.js): body, torso, head, jaw, legFL/FR/BL/BR + knee*, tail.
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import joint, finish
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols
from npc_fera_lib import pal, clamp01, smooth, radii, paw, paw_claws, lodo_ridges, lodo_c, fios, mecha, rachado, LODO, FIO

random.seed(71)
reset()
M = {
    'lodo': vcol_material('lodo_cavalo', 0.4),
    'fio': material('vein_fio_cavalo', FIO, 0.6),
    'mecha': material('lodo_mecha_cavalo', LODO, 0.4),
    'claw': material('claw_cavalo', '#17171a', 0.4),
}
C = pal(black=LODO, seco='#54433a', secoL='#8a776a', racha='#17100d')
TY = 1.22
OPEN = -1  # o flanco seco


def seco(p):
    """1 na pele seca: o flanco e a coxa de trás do lado OPEN (p no espaço do torso)"""
    if p.x * OPEN < 0.05:
        return 0.0
    d = ((p.z + 0.24) / 0.36) ** 2 + ((p.y - 0.06) / 0.36) ** 2
    return clamp01((1.1 - d + n3(p, 7) * 0.5) * 5)


def seco_c(p):
    return C['seco'].lerp(C['secoL'], clamp01(n3(p, 6) + 0.25)).lerp(C['racha'], rachado(p, 8)).lerp(C['secoL'], 0.8 * ridge(p.y * 34 + p.z * 12 + n3(p, 4) * 3, 14))


body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)
S = Sculpt('tronco_cavalo')
S.chain([(0, 0.0, 0.62), (0, 0.04, 0.25), (0, 0.16, -0.15), (0, 0.2, -0.5)], [0.33, 0.33, 0.36, 0.36])
S.ell((0, -0.02, 0.6), (0.33, 0.4, 0.3))  # o peito
S.chain([(0, 0.34, -0.1), (0, 0.52, -0.38), (0, 0.42, -0.68)], [0.26, 0.3, 0.27])  # a CORCOVA da garupa
S.chain([(0, 0.1, 0.72), (0, 0.18, 0.92)], [0.3, 0.27])
tr = S.build(torso, M['lodo'], 2600, res=0.017, smooth=3, disp=lambda p: lodo_ridges(p, 1.4) * (1 - seco(p)) - 0.012 * rachado(p, 8) * seco(p),
             color=lambda p, S_: lodo_c(p).lerp(seco_c(p), seco(p)))
notdry = lambda p: seco(p) < 0.1
fios(torso, 'fioA', tr, 95, 0.6, lambda p: (0.15 * p.x, -0.6 if p.z > 0.2 else -0.25, -1), M['fio'], ok=notdry)
fios(torso, 'fioB', tr, 40, 0.55, lambda p: (p.x, -1 if p.y < 0.4 else -0.3, 0.4), M['fio'], ok=lambda p: p.y > 0.2 and notdry(p))

# ================================================================ a CABEÇA: um redemoinho de mechas, sem rosto
head = joint('J_head', (0, 0.2, 0.92), torso)
H = Sculpt('cabeca_cavalo')
H.ell((0, 0.06, 0.1), (0.27, 0.29, 0.26))
H.ell((0, -0.12, 0.08), (0.22, 0.2, 0.2))
for k in range(4):  # as voltas do redemoinho em relevo
    P = []
    for i in range(9):
        t = i / 8
        a = k * math.pi / 2 + t * 3.4
        r = 0.28 * (1 - 0.72 * t)
        P.append((math.cos(a) * r, 0.05 + math.sin(a) * r, 0.18 + 0.2 * t ** 0.7))
    H.chain(smooth(P, 14), radii([0.05, 0.062, 0.05, 0.03], 14), step=0.5)
hd = H.build(head, M['lodo'], 1500, res=0.013, smooth=2, disp=lambda p: lodo_ridges(p, 1.2), color=lodo_c)
fios(head, 'fio', hd, 60, 0.45, lambda p: (-(p.y - 0.05), p.x, 0.12), M['fio'], wave=0.15)
for i, (x, z, h, cx, cz) in enumerate(((0.16, 0.12, 0.42, 0.16, 0.1), (-0.15, 0.1, 0.46, -0.14, 0.12), (0.02, 0.0, 0.52, 0.1, 0.14), (0.22, -0.08, 0.32, 0.2, -0.05), (-0.22, -0.1, 0.34, -0.2, 0.0), (-0.05, 0.2, 0.34, -0.12, 0.2))):
    # os ganchos: sobem gordos e viram na ponta
    mecha(head, f'gancho{i}', [(x * 0.7, 0.12, z), (x * 1.25, 0.12 + h * 0.5, z - 0.02), (x * 1.3 + cx * 0.3, 0.12 + h * 0.9, z + cz * 0.4), (x * 1.0 + cx, 0.12 + h * 0.93, z + cz), (x + cx * 0.9, 0.12 + h * 1.12, z + cz * 1.3)], 0.105, M['mecha'], n=11)
jaw = joint('J_jaw', (0, -0.12, 0.2), head)
for i, x in enumerate((-0.1, 0.02, 0.12)):  # as mechas da frente, que se soltam no ataque
    mecha(jaw, f'franja{i}', [(x, 0.06, 0.02), (x * 1.3, -0.08, 0.12), (x * 1.5 + 0.03, -0.24, 0.1), (x * 1.6 + 0.06, -0.3, 0.2)], 0.07, M['mecha'], n=9)

# ================================================================ as PERNAS: colunas de fios e patas com garras
for nm, s, z, y, kn, foot in (('FL', 1, 0.56, -0.12, (0.03, -0.52, 0.0), 0.03), ('FR', -1, 0.56, -0.12, (-0.03, -0.52, 0.0), 0.03),
                              ('BL', 1, -0.52, 0.05, (0.05, -0.62, 0.08), -0.06), ('BR', -1, -0.52, 0.05, (-0.05, -0.62, 0.08), -0.06)):
    dry = z < 0 and s == OPEN
    x0 = s * 0.2
    leg = joint(f'J_leg{nm}', (x0, y, z), torso)
    col = (lambda p, S_: seco_c(p)) if dry else (lodo_c)
    dsp = (lambda p: -0.01 * rachado(p, 8)) if dry else (lambda p: lodo_ridges(p, 1.2))
    L = Sculpt(f'coxa{nm}_cavalo')
    L.chain([(0, 0.05, 0), tuple(Vector(kn) * 0.5 + Vector((0, 0, 0.03 if z < 0 else 0))), kn], [0.19 if z < 0 else 0.17, 0.14, 0.098], step=0.45)
    o = L.build(leg, M['lodo'], 600, res=0.013, smooth=2, disp=dsp, color=col)
    if not dry:
        fios(leg, 'fio', o, 16, 0.4, lambda p: (0, -1, 0), M['fio'])
    knee = joint(f'J_knee{nm}', kn, leg)
    fy = -(TY + y + kn[1]) + 0.05
    K = Sculpt(f'canela{nm}_cavalo')
    K.chain([(0, 0.02, 0), (0, fy * 0.5, foot), (0, fy + 0.04, foot)], [0.1, 0.082, 0.088], step=0.45)
    tips = paw(K, (0, fy, foot + 0.06), 1.35, 'l')
    o = K.build(knee, M['lodo'], 700, res=0.011, smooth=2, disp=dsp, color=col)
    if not dry:
        fios(knee, 'fio', o, 14, 0.35, lambda p: (0, -1, 0), M['fio'])
    paw_claws(knee, 'garra', tips, M['claw'], 1.35)

# ================================================================ o RABO: reto para trás e o gancho para cima
tail = joint('J_tail', (0, 0.26, -0.82), torso)
T_ = Sculpt('rabo_cavalo')
P = smooth([(0, 0, 0.06), (0, -0.05, -0.22), (0.02, -0.06, -0.48), (0.03, 0.06, -0.68), (0.02, 0.26, -0.72), (0, 0.42, -0.62)], 14)
T_.chain(P, radii([0.15, 0.13, 0.12, 0.11, 0.075, 0.012], 14), step=0.5)
o = T_.build(tail, M['lodo'], 700, res=0.012, smooth=2, disp=lodo_ridges, color=lodo_c)
fios(tail, 'fio', o, 18, 0.4, lambda p: (0, 1 if p.z < -0.55 else 0, -1 if p.z > -0.62 else 0.2), M['fio'])

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
