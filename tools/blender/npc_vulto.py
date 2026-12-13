"""
VULTO (O Segredo na Floresta; Livro de Regras) — o mob das primeiras ondas da Noite na Fazenda, o Ato 1 de Santo
Berço (docs/SANTO-BERCO-FASE.md, D30): as criaturas da névoa. Pelas artes oficiais vistas na wiki (2026-12-13: a
miniatura do Vulto em O Segredo na Floresta e a arte do Vulto no Livro de Regras):
  - um humanoide ALTO e MAGRO feito de FUMAÇA clara (branco-esverdeado pálido), em fios que escorrem de cima a baixo;
  - manchas e furos mais escuros pelo corpo (a fumaça mais rala deixa ver através);
  - fiapos subindo da cabeça e dos ombros como chamas, e saindo dos braços;
  - sem rosto; os braços longos pendendo; as pernas se desfazem em fios perto do chão.
Translúcido (alfa no material). Juntas no padrão do Zumbi (src/models/bloodZombie.js): body, chest, neck, jaw,
sh/el/hand L e R, hip/knee L e R — a mesma animação de andar.
Pelo MCP: exec(open(r"E:/arena paranormal/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("vulto", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, n3, ridge, white_vcols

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
    'smoke': smoke_material('fumaca_vulto', 0.78),  # o corpo (a cor por vértice: claro com manchas escuras)
    'wisp': material('fumaca_fiapo_vulto', '#d6dcc6', 0.95, alpha=0.55),  # os fiapos soltos, mais ralos
}
C = {k: Vector(hex_rgb(v)) for k, v in {'pale': '#dfe4d0', 'green': '#c8d2b0', 'dark': '#7a8070'}.items()}

H = 2.05  # altura total (PROPOSTA: um pouco mais alto que um homem, como na arte)
HIP = 1.0
CHEST_TOP = 1.62


def strands(p, amp=0.018):
    """os fios de fumaça escorrendo na vertical (cristas em volta do eixo), torcendo devagar"""
    th = math.atan2(p.x, p.z)
    return amp * (ridge(9 * th + p.y * 2.5 + n3(p, 4) * 1.5, 2) - 0.4) + 0.008 * n3(p, 11)


def smoke_color(p, S):
    # as manchas escuras (fumaça rala) e o tom esverdeado nos fios
    holes = n3((p.x * 3.1, p.y * 2.2, p.z * 3.1), 1.0)
    base = C['pale'].lerp(C['green'], max(0.0, min(1.0, 0.5 + n3(p, 7))))
    return base.lerp(C['dark'], max(0.0, min(1.0, (holes + 0.02) * 4.0)))


body = joint('J_body', (0, 0, 0))
chest = joint('J_chest', (0, HIP, 0), body)
T = Sculpt('tronco_vulto')
T.chain([(0, 0.0, 0), (0, 0.3, 0.0), (0, CHEST_TOP - HIP - 0.08, 0.0)], [0.15, 0.17, 0.2], step=0.5)  # o tronco magro
T.ell((0, CHEST_TOP - HIP - 0.06, 0), (0.27, 0.1, 0.13))  # os ombros estreitos
T.ell((0, -0.05, 0), (0.18, 0.12, 0.13))  # a bacia
T.build(chest, M['smoke'], 2200, res=0.011, smooth=3, disp=lambda p: strands(Vector((p.x, p.y + HIP, p.z))),
        color=lambda p, S: smoke_color(Vector((p.x, p.y + HIP, p.z)), S))

neck = joint('J_neck', (0, CHEST_TOP - HIP, 0.0), chest)
Hd = Sculpt('cabeca_vulto')
Hd.chain([(0, 0.0, 0), (0, 0.12, 0.01)], [0.08, 0.075], step=0.5)  # o pescoço
Hd.ell((0, 0.27, 0.02), (0.12, 0.16, 0.13))  # a cabeça lisa, sem rosto
Hd.build(neck, M['smoke'], 900, res=0.008, smooth=3, disp=lambda p: strands(Vector((p.x, p.y + CHEST_TOP, p.z)), 0.008),
         color=lambda p, S: smoke_color(Vector((p.x, p.y + CHEST_TOP, p.z)), S))
jaw = joint('J_jaw', (0, 0.2, 0.08), neck)  # (sem boca: a junta existe só para a animação do Zumbi)


def wisp(jnt, name, base, up, n, length, spread=0.08, r0=0.03):
    """fiapos subindo como chamas: fios finos que ONDULAM (duas voltas de seno) e afinam até sumir"""
    for i in range(n):
        b = Vector(base) + Vector((random.uniform(-spread, spread), random.uniform(-0.02, 0.02), random.uniform(-spread, spread)))
        L = length * random.uniform(0.7, 1.3)
        d = (Vector(up) + Vector((random.uniform(-0.6, 0.6), 0, random.uniform(-0.5, 0.5)))).normalized()
        side = Vector((d.z, 0.0, -d.x))
        if side.length < 1e-3:
            side = Vector((1, 0, 0))
        side.normalize()
        amp, ph, k = random.uniform(0.03, 0.07), random.uniform(0, math.tau), random.uniform(1.5, 2.5)
        N = 12
        pts = [tuple(b + d * L * t + side * amp * math.sin(ph + t * k * math.tau) * t) for t in (j / (N - 1) for j in range(N))]
        radii = [r0 * (1 - t) ** 0.8 + 0.0015 for t in (j / (N - 1) for j in range(N))]
        add(jnt, f'{name}{i}', rod(pts, radii, seg=6), M['wisp'])


wisp(neck, 'fiapoCabeca', (0, 0.36, 0.0), (0, 1, 0), 9, 0.42, spread=0.08, r0=0.03)
for s in (1, -1):
    wisp(chest, f'fiapoOmbro{s}', (s * 0.22, CHEST_TOP - HIP, 0), (s * 0.6, 1, 0), 6, 0.34, spread=0.07, r0=0.028)
    wisp(chest, f'fiapoFlanco{s}', (s * 0.16, 0.3, 0), (s * 1, 0.5, 0), 3, 0.22, spread=0.08, r0=0.022)

# ---------------------------------------------------------------- os braços longos pendendo
UP_L, FORE_L = 0.36, 0.36
for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.27, CHEST_TOP - HIP - 0.08, 0.0), chest)
    A = Sculpt(f'braco{nm}_vulto')
    A.chain([(0, 0.03, 0), (0, -UP_L, 0.0)], [0.07, 0.055], step=0.5)
    A.build(sh, M['smoke'], 500, res=0.007, smooth=2, disp=lambda p: strands(p, 0.008), color=smoke_color)
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    F = Sculpt(f'antebraco{nm}_vulto')
    F.chain([(0, 0, 0), (0, -FORE_L, 0.02)], [0.055, 0.04], step=0.5)
    F.build(el, M['smoke'], 450, res=0.007, smooth=2, disp=lambda p: strands(p, 0.007), color=smoke_color)
    wisp(el, f'fiapoBraco{nm}', (s * 0.03, -FORE_L * 0.4, -0.03), (s * 0.7, 0.4, -0.4), 4, 0.26, spread=0.04, r0=0.022)
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.02), el)
    # a mão: dedos compridos de fumaça escorrendo
    for i in range(4):
        x = (i - 1.5) * 0.022
        add(hand, f'dedo{i}', rod(curve((x, 0.0, 0.0), (x * 1.3, -0.1, 0.02), (x * 1.6 + random.uniform(-0.02, 0.02), -0.2, 0.0), 5),
                                  [0.018, 0.015, 0.011, 0.006, 0.001], seg=6), M['wisp'])

# ---------------------------------------------------------------- as pernas que se desfazem em fios
THIGH, SHIN = 0.48, 0.46
for s, nm in ((1, 'L'), (-1, 'R')):
    hip = joint(f'J_hip{nm}', (s * 0.09, 0, 0), chest)
    Lg = Sculpt(f'coxa{nm}_vulto')
    Lg.chain([(0, 0.05, 0), (0, -THIGH, 0.01)], [0.09, 0.065], step=0.5)
    Lg.build(hip, M['smoke'], 500, res=0.008, smooth=2, disp=lambda p: strands(p, 0.01), color=smoke_color)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0.01), hip)
    Sh = Sculpt(f'canela{nm}_vulto')
    Sh.chain([(0, 0, 0), (0, -SHIN * 0.7, 0.0)], [0.065, 0.045], step=0.5)
    Sh.build(knee, M['smoke'], 400, res=0.007, smooth=2, disp=lambda p: strands(p, 0.009), color=smoke_color)
    # a canela vira FIOS: escorrem até o chão e se espalham
    for i in range(6):
        a = i / 6 * math.tau + random.uniform(-0.3, 0.3)
        b = (math.sin(a) * 0.035, -SHIN * 0.6, math.cos(a) * 0.035)
        e = (math.sin(a) * random.uniform(0.08, 0.18), -SHIN - random.uniform(0.0, 0.04), math.cos(a) * random.uniform(0.08, 0.18))
        add(knee, f'fio{i}', rod(curve(b, (b[0] * 1.4, -SHIN * 0.85, b[2] * 1.4), e, 6), [0.02, 0.017, 0.013, 0.009, 0.005, 0.001], seg=6), M['wisp'])

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
