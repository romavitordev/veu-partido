"""
VULTO (O Segredo na Floresta; Livro de Regras) — o mob das primeiras ondas da Noite na Fazenda, o Ato 1 de Santo
Berço (docs/SANTO-BERCO-FASE.md, D30): as criaturas da névoa. Pelas artes oficiais vistas na wiki (2026-12-13: a
miniatura do Vulto em O Segredo na Floresta e a arte do Vulto no Livro de Regras):
  - um humanoide ALTO e MAGRO feito de FUMAÇA clara (branco-esverdeado pálido), em fios que escorrem de cima a baixo;
  - manchas e furos mais escuros pelo corpo (a fumaça mais rala deixa ver através);
  - fiapos subindo da cabeça e dos ombros como chamas, e saindo dos braços;
  - sem rosto; os braços longos pendendo; as pernas se desfazem em fios perto do chão.
REFEITO em 2026-12-23 olhando a arte do Livro de Regras (dono: os mobs de Santo Berço são os principais a melhorar): as
línguas pontudas pareciam folhas. O corpo agora é uma REDE: fios de fumaça ondulando que se juntam e se separam, deixando
FUROS de verdade entre eles; das bordas saem fiapos finos que se enrolam (sem contorno preto: src/models/beasts.js).
Translúcido (alfa no material). Juntas no padrão do Zumbi (src/models/bloodZombie.js): body, chest, neck, jaw,
sh/el/hand L e R, hip/knee L e R — a mesma animação de andar.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("vulto", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish
from npc_fera_lib import smooth, radii, tube
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, n3, white_vcols

npc_sculpt_lib.BUDGET = 0.75  # vem em bando: malha mais leve

random.seed(29)
reset()


def smoke_material(name, alpha):
    m = vcol_material(name, 0.95)
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Alpha'].default_value = alpha
    if hasattr(m, 'blend_method'):
        m.blend_method = 'BLEND'
    return m


M = {
    'smoke': smoke_material('fumaca_vulto', 0.72),  # o corpo (a cor por vértice: claro com manchas escuras)
    'wisp': material('fumaca_fiapo_vulto', '#e6ead8', 0.95, alpha=0.62),  # os fiapos soltos, mais ralos
}
C = {k: Vector(hex_rgb(v)) for k, v in {'pale': '#e4e6d2', 'green': '#c2cba6', 'dark': '#737a66'}.items()}

H = 2.05  # altura total (PROPOSTA: um pouco mais alto que um homem, como na arte)
HIP = 1.0
CHEST_TOP = 1.62


def smoke_color(p, S):
    # as manchas escuras (fumaça rala) e o tom esverdeado nos fios
    holes = n3((p.x * 3.1, p.y * 2.2, p.z * 3.1), 1.0)
    base = C['pale'].lerp(C['green'], max(0.0, min(1.0, 0.5 + n3(p, 7))))
    return base.lerp(C['dark'], max(0.0, min(1.0, (holes + 0.02) * 4.0)))


def fio(S, p0, p1, r0, r1, wob, ph, n=9, squash=1.0):
    """um fio de fumaça ondulando de p0 a p1 (metaballs: onde dois fios se encostam, viram um só)"""
    p0, p1 = Vector(p0), Vector(p1)
    P = []
    for i in range(n):
        t = i / (n - 1)
        w = wob * math.sin(math.pi * min(1, t * 1.4 + 0.12))
        P.append(tuple(p0.lerp(p1, t) + Vector((math.sin(ph + t * 8) * w, 0, math.cos(ph * 1.7 + t * 7) * w * squash))))
    S.chain(P, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], step=0.6)


def fiapo(jnt, name, b, d, L, r=0.02, curl=1.0):
    """uma labareda de fumaça: larga na raiz, sai na direção d e vai virando para cima até sumir"""
    b, d = Vector(b), Vector(d).normalized()
    sd = d.cross(Vector((0.3, 0.2, 1))).normalized() * random.choice((1, -1))
    up = Vector((0, 1, 0))
    P = [b - d * 0.015, b + d * L * 0.3 + sd * L * 0.09 * curl, b + d * L * 0.5 + up * L * 0.25 - sd * L * 0.09 * curl, b + d * L * 0.55 + up * L * 0.62 + sd * L * 0.07 * curl, b + d * L * 0.75 + up * L * 0.95]
    tube(jnt, name, [tuple(p) for p in P], [r, r * 1.05, r * 0.75, r * 0.4, 0.001], M['wisp'], n=11, seg=6, flat=0.6)


def fumo(p):
    return 0.004 * n3(p, 12)


body = joint('J_body', (0, 0, 0))
chest = joint('J_chest', (0, HIP, 0), body)
CH = CHEST_TOP - HIP
T_ = Sculpt('tronco_vulto')
for i in range(8):  # os fios do tronco: dos ombros à bacia, em volta de um oco
    a = i / 8 * math.tau
    x, z = math.sin(a), math.cos(a)
    fio(T_, (x * 0.18, CH - 0.03, z * 0.09), (x * 0.1, -0.1, z * 0.085), 0.034, 0.022, 0.075, i * 1.9, 13, 0.35)
for s in (1, -1):  # os ombros caídos
    for k in range(3):
        fio(T_, (0, CH + 0.03 - k * 0.05, (k - 1) * 0.05), (s * 0.25, CH - 0.07 - k * 0.035, (k - 1) * 0.04), 0.036, 0.026, 0.035, k * 2 + s, 8)
T_.build(chest, M['smoke'], 3400, res=0.0105, smooth=2, disp=fumo, color=lambda p, S: smoke_color(Vector((p.x, p.y + HIP, p.z)), S))
neck = joint('J_neck', (0, CH, 0.0), chest)
Hd = Sculpt('cabeca_vulto')
Hd.ell((0, 0.27, 0.02), (0.075, 0.11, 0.08))
for i in range(7):  # a cabeça é uma gota comprida: os fios escorrem do alto até os ombros, como cabelo molhado
    a = i / 7 * math.tau
    x, z = math.sin(a), math.cos(a)
    P = [(x * 0.02, 0.42, z * 0.02), (x * 0.085, 0.32, z * 0.085), (x * 0.1, 0.18, 0.015 + z * 0.095), (x * 0.085 + 0.03 * math.sin(i * 2.2), 0.05, z * 0.075), (x * 0.15, -0.1, z * 0.1)]
    Hd.chain(smooth(P, 9), radii([0.024, 0.032, 0.031, 0.021, 0.016], 9), step=0.6)
Hd.build(neck, M['smoke'], 1900, res=0.009, smooth=2, disp=fumo, color=lambda p, S: smoke_color(Vector((p.x, p.y + CHEST_TOP, p.z)), S))
jaw = joint('J_jaw', (0, 0.2, 0.08), neck)  # (sem boca: a junta existe só para a animação do Zumbi)
for i in range(6):  # a chama do alto da cabeça
    a = i / 6 * math.tau
    fiapo(neck, f'chama{i}', (math.sin(a) * 0.035, 0.4, math.cos(a) * 0.03), (math.sin(a) * 0.35, 1, math.cos(a) * 0.3), random.uniform(0.16, 0.32), 0.03, 0.8)
for i in range(14):
    s = 1 if i % 2 else -1
    y = random.uniform(-0.05, CH)
    fiapo(chest, f'fiapo{i}', (s * (0.09 + 0.1 * y / CH), y, random.uniform(-0.05, 0.05)), (s, random.uniform(-0.1, 0.8), random.uniform(-0.5, 0.5)), random.uniform(0.16, 0.3), random.uniform(0.016, 0.026))

# ---------------------------------------------------------------- os braços: três fios torcidos que pingam nas mãos
UP_L, FORE_L = 0.36, 0.36
for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.27, CH - 0.08, 0.0), chest)
    A = Sculpt(f'braco{nm}_vulto')
    for k in range(3):
        a = k / 3 * math.tau
        fio(A, (math.sin(a) * 0.045, 0.06, math.cos(a) * 0.04), (math.sin(a) * 0.035, -UP_L - 0.02, math.cos(a) * 0.03), 0.027, 0.02, 0.045, k * 1.8 + s, 11)
    A.build(sh, M['smoke'], 900, res=0.0085, smooth=2, disp=fumo, color=smoke_color)
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    F = Sculpt(f'antebraco{nm}_vulto')
    for k in range(3):
        a = k / 3 * math.tau
        fio(F, (math.sin(a) * 0.035, 0.02, math.cos(a) * 0.03), (math.sin(a) * 0.03, -FORE_L, 0.02 + math.cos(a) * 0.025), 0.021, 0.015, 0.045, k * 2.3 + s, 11)
    F.build(el, M['smoke'], 900, res=0.0085, smooth=2, disp=fumo, color=smoke_color)
    for i in range(4):
        fiapo(sh, f'fiapo{i}', (0, -0.04 - i * 0.08, 0), (s * 1, random.uniform(-0.3, 0.8), random.uniform(-0.6, 0.6)), random.uniform(0.14, 0.24), 0.02)
        fiapo(el, f'fiapo{i}', (0, -0.04 - i * 0.08, 0), (s * random.choice((1, 0.7, -0.6)), random.uniform(-0.6, 0.5), random.uniform(-0.6, 0.6)), random.uniform(0.12, 0.2), 0.016)
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.02), el)
    for i in range(5):  # os dedos compridos, pingando
        x = (i - 2) * 0.02
        tube(hand, f'dedo{i}', [(x, 0.02, 0.0), (x * 1.7, -0.08, 0.02), (x * 2.0 + random.uniform(-0.02, 0.02), -0.17, 0.0), (x * 2.4, -0.25 - 0.03 * (i % 2), 0.02)], [0.02, 0.017, 0.012, 0.001], M['wisp'], n=9, seg=6)

# ---------------------------------------------------------------- as pernas se desmancham: fios cada vez mais finos
THIGH, SHIN = 0.48, 0.46
for s, nm in ((1, 'L'), (-1, 'R')):
    hip = joint(f'J_hip{nm}', (s * 0.09, 0, 0), chest)
    Lg = Sculpt(f'coxa{nm}_vulto')
    for k in range(4):
        a = k / 4 * math.tau
        fio(Lg, (math.sin(a) * 0.06, 0.05, math.cos(a) * 0.055), (math.sin(a) * 0.05, -THIGH - 0.02, 0.01 + math.cos(a) * 0.045), 0.026, 0.017, 0.055, k * 2.1 + s, 12)
    Lg.build(hip, M['smoke'], 1200, res=0.0095, smooth=2, disp=fumo, color=smoke_color)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0.01), hip)
    Sh = Sculpt(f'canela{nm}_vulto')
    for k in range(4):
        a = k / 4 * math.tau
        fio(Sh, (math.sin(a) * 0.036, 0.03, math.cos(a) * 0.036), (math.sin(a) * 0.055, -SHIN + 0.06, math.cos(a) * 0.055), 0.018, 0.009, 0.05, k * 1.5 + s, 12)
    Sh.build(knee, M['smoke'], 1000, res=0.0085, smooth=2, disp=fumo, color=smoke_color)
    for i in range(6):
        a = i / 6 * math.tau
        d = (math.sin(a), random.uniform(-0.5, 0.3), math.cos(a))
        fiapo(hip, f'fiapo{i}', (math.sin(a) * 0.045, -0.08 - i * 0.06, math.cos(a) * 0.04), d, random.uniform(0.1, 0.18), 0.015)
        fiapo(knee, f'fiapo{i}', (math.sin(a) * 0.04, -SHIN * (0.3 + i * 0.1), math.cos(a) * 0.04), d, random.uniform(0.1, 0.18), 0.012)
        b = (math.sin(a) * 0.05, -SHIN + 0.08, math.cos(a) * 0.05)
        tube(knee, f'poca{i}', [b, (b[0] * 1.8, -SHIN + 0.02, b[2] * 1.8), (b[0] * 3.4, -SHIN - 0.03, b[2] * 3.4)], [0.013, 0.01, 0.001], M['wisp'], n=6, seg=5)

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
