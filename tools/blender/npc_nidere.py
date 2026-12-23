"""
NIDERE (O Segredo na Floresta; Livro de Regras) — mob das ondas da Noite na Fazenda, o Ato 1 de Santo Berço
(docs/SANTO-BERCO-FASE.md). REFEITO em 2026-12-23 olhando a miniatura de O Segredo na Floresta e a arte do Livro de
Regras (o de antes era um cachorrinho em pé). Na miniatura:
  - um lobo COMPRIDO e BAIXO, à espreita: braços longos demais, abertos, com mãos de garras; a cintura fina e a anca alta;
  - a cabeça é um CRÂNIO cinza de lobo, a boca escancarada, os olhos redondos VERMELHOS, a juba cinza e as orelhas;
  - três mechas curvas enormes de Lodo nas costas (os chifres do Livro de Regras);
  - uma falha de pele cinza na anca; o rabo grosso erguido, enrolando para a frente por cima dele.
Juntas do InkBeast (src/combat/beasts.js): body, torso, head, jaw, legFL/FR/BL/BR + knee*, tail.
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
from npc_fera_lib import pal, clamp01, smooth, radii, claw, lodo_ridges, lodo_c, fios, mecha, mao, rachado, LODO, FIO

random.seed(37)
reset()
M = {
    'lodo': vcol_material('lodo_nidere', 0.5),
    'skull': vcol_material('cranio_nidere', 0.65),
    'fio': material('vein_fio_nidere', FIO, 0.6),
    'mecha': material('lodo_mecha_nidere', LODO, 0.45),
    'juba': material('claw_juba_nidere', '#2b2b2e', 0.8),
    'claw': material('claw_nidere', '#1b1b1f', 0.4),
    'tooth': material('tooth_nidere', '#b9b3a0', 0.4),
    'maw': material('maw_nidere', '#070506', 0.9),
    'eye': material('glow_nidere', '#ff1c10', 0.3, emission='#ff1c10', strength=2.6),
}
C = pal(black=LODO, grey='#4a4a4c', greyD='#2c2c2e', bone='#77777a', boneD='#2f2f32', boneL='#9c9c9c')
TY = 0.86


def falha(p):
    """a falha de pele cinza na anca, dos dois lados"""
    d = ((p.z + 0.6) / 0.2) ** 2 + ((p.y - 0.14) / 0.24) ** 2
    return clamp01((1 - d + n3(p, 9) * 0.9) * 6) if abs(p.x) > 0.07 else 0.0


def lcol(p, S_):
    return lodo_c(p).lerp(C['grey'].lerp(C['greyD'], clamp01(n3(p, 9) + 0.4)), falha(p))


black = lodo_c
body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, TY, 0), body)
S = Sculpt('tronco_nidere')
S.chain([(0, 0.04, 0.5), (0, 0.08, 0.2), (0, 0.12, -0.15), (0, 0.14, -0.45), (0, 0.12, -0.7)], [0.23, 0.21, 0.145, 0.17, 0.17])
S.ell((0, -0.02, 0.46), (0.21, 0.25, 0.25))  # o peito fundo
S.chain([(0, 0.08, 0.62), (0, 0.06, 0.84)], [0.19, 0.15])
for s in (1, -1):
    S.ell((s * 0.17, 0.12, 0.46), (0.12, 0.14, 0.15))  # os ombros
    S.ell((s * 0.13, 0.1, -0.6), (0.11, 0.17, 0.17))  # as ancas
tr = S.build(torso, M['lodo'], 2400, res=0.014, smooth=3, disp=lambda p: lodo_ridges(p, 1.3), color=lcol)
fios(torso, 'fio', tr, 110, 0.5, lambda p: (p.x * 0.6, -0.35, -1), M['fio'], ok=lambda p: falha(p) < 0.1)
for i in range(46):  # o pelo eriçado na nuca, no dorso e na borda da falha
    z = random.uniform(-0.8, 0.8)
    a = random.uniform(-0.9, 0.9)
    r = 0.2 - 0.06 * math.sin((z + 0.8) * 1.9)
    b = Vector((math.sin(a) * r * 0.8, 0.1 + math.cos(a) * r * 0.9, z))
    add(torso, f'pelo{i}', spike(tuple(b), tuple(b + Vector((math.sin(a) * 0.06, 0.05 + 0.05 * math.cos(a), -random.uniform(0.1, 0.17)))), 0.03, seg=4), M['mecha'])
for i, (x, z, h) in enumerate(((0.16, 0.42, 0.5), (-0.17, 0.4, 0.52), (0.0, 0.2, 0.58))):  # as TRÊS mechas-chifre
    sx = x or 0.02
    mecha(torso, f'chifre{i}', [(x, 0.16, z), (x + sx * 0.5, 0.16 + h * 0.45, z - 0.16), (x + sx * 0.7, 0.16 + h * 0.85, z - 0.1), (x + sx * 0.5, 0.16 + h * 1.12, z + 0.1)], 0.115, M['mecha'], n=11, seg=8)

# ================================================================ a CABEÇA: o crânio de lobo, a juba e as orelhas
head = joint('J_head', (0, 0.06, 0.86), torso)
H = Sculpt('cranio_nidere')
H.ell((0, 0.05, 0.02), (0.135, 0.115, 0.14), 'b')
H.chain([(0, 0.03, 0.12), (0, 0.0, 0.26), (0, -0.015, 0.39)], [0.088, 0.07, 0.055], 'b')
for s in (1, -1):
    H.chain([(s * 0.05, 0.0, 0.2), (s * 0.115, 0.01, 0.09), (s * 0.11, 0.03, -0.03)], [0.035, 0.036, 0.028], 'b')  # a maçã do rosto
    H.chain([(s * 0.03, 0.12, 0.16), (s * 0.1, 0.13, 0.08)], [0.03, 0.026], 'b')  # a arcada
    H.ell((s * 0.075, 0.066, 0.135), (0.044, 0.04, 0.05), 'b', neg=True)
    H.ell((s * 0.02, 0.012, 0.44), (0.016, 0.02, 0.026), 'b', neg=True)
H.build(head, M['skull'], 1300, res=0.0085, smooth=2, disp=lambda p: 0.004 * n3(p, 24) - 0.004 * rachado(p, 15),
        color=lambda p, S_: C['bone'].lerp(C['boneL'], clamp01(n3(p, 11))).lerp(C['boneD'], max(rachado(p, 15) * 0.8, clamp01(-n3(p, 6) * 1.6))))
for s in (1, -1):
    add(head, f'orb{s}', rod([(s * 0.068, 0.066, 0.1), (s * 0.075, 0.066, 0.122)], 0.038, seg=10), M['maw'])
    add(head, f'olho{s}', rod([(s * 0.075, 0.066, 0.115), (s * 0.08, 0.067, 0.142)], [0.032, 0.024], seg=12), M['eye'])
    mecha(head, f'orelha{s}', [(s * 0.09, 0.12, -0.02), (s * 0.14, 0.23, -0.04), (s * 0.17, 0.34, -0.03)], 0.062, M['mecha'], n=7)
    mecha(head, f'orelhaD{s}', [(s * 0.095, 0.13, 0.012), (s * 0.138, 0.22, 0.0), (s * 0.16, 0.29, 0.0)], 0.036, M['juba'], n=6)
    claw(head, f'canino{s}', [(s * 0.045, -0.03, 0.37), (s * 0.055, -0.1, 0.395), (s * 0.048, -0.16, 0.37)], 0.018, M['tooth'])
    for i in range(7):
        z = 0.335 - i * 0.036
        claw(head, f'dente{s}{i}', [(s * (0.05 + i * 0.005), -0.03, z), (s * (0.055 + i * 0.005), -0.075 - 0.02 * (i % 2), z + 0.004)], 0.0125, M['tooth'], n=3, seg=5)
add(head, 'ceu', rod([(0, -0.03, 0.02), (0, -0.045, 0.34)], [0.07, 0.035], seg=8), M['maw'])
for i in range(40):  # a JUBA cinza em volta do rosto
    a = i / 40 * math.tau + random.uniform(-0.1, 0.1)
    r = 0.12
    b = Vector((math.sin(a) * r, 0.04 + math.cos(a) * r, random.uniform(-0.06, 0.03)))
    d = Vector((math.sin(a), math.cos(a) * 0.9, -0.75))
    add(head, f'juba{i}', spike(tuple(b), tuple(b + d * random.uniform(0.11, 0.19)), 0.034, seg=4), M['juba' if i % 3 else 'mecha'])
jaw = joint('J_jaw', (0, -0.035, 0.02), head)  # a mandíbula já nasce entreaberta (a boca escancarada da miniatura)
co, si = math.cos(0.42), math.sin(0.42)
q = lambda x, y, z: (x, y * co - z * si, z * co + y * si)
J = Sculpt('mandibula_nidere')
for s in (1, -1):
    J.chain([q(s * 0.095, 0.03, 0.0), q(s * 0.075, -0.02, 0.14), q(s * 0.03, -0.02, 0.33)], [0.03, 0.028, 0.026], 'b')
J.ell(q(0, -0.02, 0.34), (0.04, 0.026, 0.035), 'b')
J.build(jaw, M['skull'], 500, res=0.008, smooth=2, disp=lambda p: 0.004 * n3(p, 24), color=lambda p, S_: C['bone'].lerp(C['boneD'], clamp01(n3(p, 9) * 1.5)))
for s in (1, -1):
    claw(jaw, f'canino{s}', [q(s * 0.035, 0.0, 0.33), q(s * 0.042, 0.07, 0.35), q(s * 0.036, 0.12, 0.33)], 0.016, M['tooth'])
    for i in range(6):
        z = 0.29 - i * 0.038
        claw(jaw, f'dente{s}{i}', [q(s * (0.045 + i * 0.006), 0.0, z), q(s * (0.047 + i * 0.006), 0.05 + 0.012 * (i % 2), z)], 0.0115, M['tooth'], n=3, seg=5)
add(jaw, 'fundo', rod([q(0, -0.01, 0.03), q(0, -0.02, 0.28)], [0.06, 0.03], seg=8, flat=0.4), M['maw'])

# ================================================================ os BRAÇOS compridos e as pernas
for nm, s in (('FL', 1), ('FR', -1)):
    leg = joint(f'J_leg{nm}', (s * 0.22, 0.08, 0.48), torso)
    el = (s * 0.17, -0.4, -0.06)
    A = Sculpt(f'braco{nm}_nidere')
    A.chain([(0, 0.02, 0), (s * 0.1, -0.2, 0.0), el], [0.12, 0.09, 0.062], step=0.45)
    o = A.build(leg, M['lodo'], 500, res=0.01, smooth=2, disp=lodo_ridges, color=black)
    fios(leg, 'fio', o, 12, 0.3, lambda p: (0, -1, 0), M['fio'])
    kn = joint(f'J_knee{nm}', el, leg)
    fy = -(TY + 0.08 + el[1]) + 0.035
    F = Sculpt(f'antebraco{nm}_nidere')
    F.chain([(0, 0, 0), (s * 0.02, fy * 0.5, 0.1), (s * 0.03, fy + 0.02, 0.15)], [0.066, 0.062, 0.042], step=0.45)
    mao(F, kn, 'garra', (s * 0.03, fy, 0.18), (s * 0.12, 0, 1), (1, 0, 0), M['claw'], 'l', 1.45)
    o = F.build(kn, M['lodo'], 900, res=0.01, smooth=2, disp=lambda p: lodo_ridges(p, 0.7), color=black)
    fios(kn, 'fio', o, 14, 0.3, lambda p: (0, -1, 0.2), M['fio'])
    claw(kn, 'espora', [(0, 0.0, -0.03), (s * 0.02, 0.05, -0.13), (s * 0.02, 0.12, -0.2)], 0.045, M['mecha'], n=6)
for nm, s in (('BL', 1), ('BR', -1)):
    leg = joint(f'J_leg{nm}', (s * 0.16, 0.08, -0.62), torso)
    kp = (s * 0.07, -0.36, 0.17)
    A = Sculpt(f'coxa{nm}_nidere')
    A.chain([(0, 0.02, 0), (s * 0.05, -0.18, 0.12), kp], [0.15, 0.115, 0.07], step=0.45)
    A.build(leg, M['lodo'], 500, res=0.01, smooth=2, disp=lodo_ridges, color=lambda p, S_, s=s: lcol(p + Vector((s * 0.16, 0.08, -0.62)), S_))
    kn = joint(f'J_knee{nm}', kp, leg)
    fy = -(TY + 0.08 + kp[1]) + 0.035
    F = Sculpt(f'canela{nm}_nidere')
    F.chain([(0, 0, 0), (0, fy * 0.42, -0.2), (0, fy + 0.03, -0.12)], [0.068, 0.05, 0.042], step=0.45)
    mao(F, kn, 'garra', (0, fy, -0.08), (s * 0.1, 0, 1), (1, 0, 0), M['claw'], 'l', 1.2)
    F.build(kn, M['lodo'], 800, res=0.01, smooth=2, disp=lambda p: lodo_ridges(p, 0.7), color=black)

# ================================================================ o RABO grosso que enrola para a frente
tail = joint('J_tail', (0, 0.2, -0.78), torso)
T_ = Sculpt('rabo_nidere')
T_.chain(smooth([(0, -0.03, 0.06), (0.02, 0.14, -0.16), (0.03, 0.42, -0.26), (0.02, 0.68, -0.12), (0, 0.76, 0.16), (-0.02, 0.7, 0.42), (-0.02, 0.8, 0.6)], 18), radii([0.1, 0.12, 0.14, 0.145, 0.135, 0.1, 0.012], 18), step=0.5)
o = T_.build(tail, M['lodo'], 1100, res=0.012, smooth=2, disp=lambda p: lodo_ridges(p, 1.3), color=black)
fios(tail, 'fio', o, 34, 0.45, lambda p: (0, 1 if p.z < 0 else 0, 1 if p.y > 0.4 else -0.3), M['fio'])

white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
