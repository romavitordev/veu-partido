"""
VULTO (O Segredo na Floresta; Livro de Regras) — o mob das primeiras ondas da Noite na Fazenda, o Ato 1 de Santo
Berço (docs/SANTO-BERCO-FASE.md, D30): as criaturas da névoa. Pelas artes oficiais vistas na wiki (2026-12-13: a
miniatura do Vulto em O Segredo na Floresta e a arte do Vulto no Livro de Regras):
  - um humanoide ALTO e MAGRO feito de FUMAÇA clara (branco-esverdeado pálido), em fios que escorrem de cima a baixo;
  - manchas e furos mais escuros pelo corpo (a fumaça mais rala deixa ver através);
  - fiapos subindo da cabeça e dos ombros como chamas, e saindo dos braços;
  - sem rosto; os braços longos pendendo; as pernas se desfazem em fios perto do chão.
REFEITO em 2026-12-22: os fiapos retos pareciam galhos e o corpo, massa sólida. Agora o corpo é um miolo magro e ralo, e
quem desenha a silhueta são LÍNGUAS de fumaça achatadas que correm por cima dele e se enrolam nas pontas (sem contorno
preto no jogo: src/models/beasts.js).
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
    'smoke': smoke_material('fumaca_vulto', 0.5),  # o corpo (a cor por vértice: claro com manchas escuras)
    'wisp': material('fumaca_fiapo_vulto', '#e6ead8', 0.95, alpha=0.62),  # os fiapos soltos, mais ralos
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
T.chain([(0, 0.0, 0), (0, 0.3, 0.0), (0, CHEST_TOP - HIP - 0.08, 0.0)], [0.105, 0.12, 0.15], step=0.5)  # o tronco magro
T.ell((0, CHEST_TOP - HIP - 0.06, 0), (0.23, 0.08, 0.1))  # os ombros estreitos
T.ell((0, -0.05, 0), (0.13, 0.1, 0.1))  # a bacia
T.build(chest, M['smoke'], 2200, res=0.011, smooth=3, disp=lambda p: strands(Vector((p.x, p.y + HIP, p.z))),
        color=lambda p, S: smoke_color(Vector((p.x, p.y + HIP, p.z)), S))

neck = joint('J_neck', (0, CHEST_TOP - HIP, 0.0), chest)
Hd = Sculpt('cabeca_vulto')
Hd.chain([(0, 0.0, 0), (0, 0.12, 0.01)], [0.08, 0.075], step=0.5)  # o pescoço
Hd.ell((0, 0.27, 0.02), (0.12, 0.16, 0.13))  # a cabeça lisa, sem rosto
Hd.build(neck, M['smoke'], 900, res=0.008, smooth=3, disp=lambda p: strands(Vector((p.x, p.y + CHEST_TOP, p.z)), 0.008),
         color=lambda p, S: smoke_color(Vector((p.x, p.y + CHEST_TOP, p.z)), S))
jaw = joint('J_jaw', (0, 0.2, 0.08), neck)  # (sem boca: a junta existe só para a animação do Zumbi)


def tongue(jnt, name, base, d, L, r, curl=0.5, seg=6, out=None):
    """uma LÍNGUA de fumaça: fita grossa e achatada que ondula, engrossa no meio e termina enrolada para fora"""
    b, d = Vector(base), Vector(d).normalized()
    out = Vector(out).normalized() if out else Vector((d.z, 0.2, -d.x)).normalized()
    ph, amp = random.uniform(0, math.tau), r * random.uniform(0.7, 1.4)
    side = d.cross(out).normalized()
    N, pts, p = 11, [], b.copy()
    for k in range(N):
        t = k / (N - 1)
        a = curl * max(0.0, t - 0.45) * 5.5  # só a ponta enrola
        dirv = (d * math.cos(a) + out * math.sin(a))
        pts.append(tuple(p + side * amp * math.sin(ph + t * 7) * t))
        p = p + dirv * (L / (N - 1))
    radii = [r * (0.35 + 0.65 * math.sin(math.pi * min(1.0, 0.18 + t * 0.62))) * (1 - t ** 3) + 0.0012 for t in (k / (N - 1) for k in range(N))]
    add(jnt, name, rod(pts, radii, seg=seg, flat=0.45), M['wisp'])


# as línguas da cabeça sobem como chama de vela; as do tronco descem coladas e abrem na cintura
for i in range(9):
    a = i / 9 * math.tau
    tongue(neck, f'chama{i}', (math.sin(a) * 0.075, 0.2 + 0.1 * (i % 3) * 0.5, math.cos(a) * 0.075), (math.sin(a) * 0.25, 1, math.cos(a) * 0.2 - 0.12), random.uniform(0.26, 0.44), 0.045, curl=random.uniform(-0.35, 0.45), out=(math.sin(a), 0, math.cos(a)))
for i in range(16):
    a = i / 16 * math.tau
    x, z = math.sin(a), math.cos(a)
    y0 = random.uniform(0.3, 0.56)
    tongue(chest, f'veio{i}', (x * 0.16, y0, z * 0.1), (x * 0.05, -1, z * 0.05), random.uniform(0.4, 0.75), 0.034, curl=random.uniform(0.15, 0.5), out=(x, 0.3, z))
for s in (1, -1):
    for i in range(5):
        tongue(chest, f'ombro{s}{i}', (s * (0.12 + i * 0.035), CHEST_TOP - HIP - 0.03, random.uniform(-0.06, 0.06)), (s * (0.3 + i * 0.12), 1, random.uniform(-0.4, 0.2)), random.uniform(0.2, 0.36), 0.04, curl=0.55, out=(s, -0.4, 0))
    for i in range(4):
        tongue(chest, f'flanco{s}{i}', (s * 0.13, 0.08 + i * 0.12, 0), (s * 1, -0.35, random.uniform(-0.5, 0.3)), random.uniform(0.18, 0.3), 0.034, curl=0.6, out=(0, 1, 0))

# ---------------------------------------------------------------- os braços longos pendendo
UP_L, FORE_L = 0.36, 0.36
for s, nm in ((1, 'L'), (-1, 'R')):
    sh = joint(f'J_sh{nm}', (s * 0.27, CHEST_TOP - HIP - 0.08, 0.0), chest)
    A = Sculpt(f'braco{nm}_vulto')
    A.chain([(0, 0.03, 0), (0, -UP_L, 0.0)], [0.05, 0.04], step=0.5)
    A.build(sh, M['smoke'], 500, res=0.007, smooth=2, disp=lambda p: strands(p, 0.008), color=smoke_color)
    el = joint(f'J_el{nm}', (0, -UP_L, 0), sh)
    F = Sculpt(f'antebraco{nm}_vulto')
    F.chain([(0, 0, 0), (0, -FORE_L, 0.02)], [0.04, 0.03], step=0.5)
    F.build(el, M['smoke'], 450, res=0.007, smooth=2, disp=lambda p: strands(p, 0.007), color=smoke_color)
    for i in range(5):
        tongue(sh, f'mangaA{i}', (0.0, -0.06 - i * 0.05, (i % 2 - 0.5) * 0.05), (s * 0.25, -1, (i % 3 - 1) * 0.12), random.uniform(0.2, 0.32), 0.03, curl=0.5, out=(s, 0.3, -0.3))
        tongue(el, f'manga{i}', (0.0, -0.03 - i * 0.06, (i % 2 - 0.5) * 0.04), (s * 0.3, -1, (i % 3 - 1) * 0.2), random.uniform(0.18, 0.3), 0.028, curl=0.65, out=(s, 0.5, -0.3))
    hand = joint(f'J_hand{nm}', (0, -FORE_L, 0.02), el)
    # a mão: dedos compridos de fumaça escorrendo
    for i in range(4):
        x = (i - 1.5) * 0.022
        add(hand, f'dedo{i}', rod(curve((x, 0.0, 0.0), (x * 1.3, -0.1, 0.02), (x * 1.6 + random.uniform(-0.02, 0.02), -0.2, 0.0), 5),
                                  [0.02, 0.018, 0.013, 0.008, 0.001], seg=6), M['wisp'])

# ---------------------------------------------------------------- as pernas que se desfazem em fios
THIGH, SHIN = 0.48, 0.46
for s, nm in ((1, 'L'), (-1, 'R')):
    hip = joint(f'J_hip{nm}', (s * 0.09, 0, 0), chest)
    Lg = Sculpt(f'coxa{nm}_vulto')
    Lg.chain([(0, 0.05, 0), (0, -THIGH, 0.01)], [0.062, 0.045], step=0.5)
    Lg.build(hip, M['smoke'], 500, res=0.008, smooth=2, disp=lambda p: strands(p, 0.01), color=smoke_color)
    knee = joint(f'J_knee{nm}', (0, -THIGH, 0.01), hip)
    Sh = Sculpt(f'canela{nm}_vulto')
    Sh.chain([(0, 0, 0), (0, -SHIN * 0.7, 0.0)], [0.045, 0.03], step=0.5)
    Sh.build(knee, M['smoke'], 400, res=0.007, smooth=2, disp=lambda p: strands(p, 0.009), color=smoke_color)
    for i in range(6):
        a = i / 6 * math.tau
        tongue(hip, f'coxaL{i}', (math.sin(a) * 0.05, -0.02 - (i % 3) * 0.09, math.cos(a) * 0.05), (math.sin(a) * 0.08 + s * 0.05, -1, math.cos(a) * 0.08), random.uniform(0.3, 0.42), 0.032, curl=0.4, out=(math.sin(a), 0.2, math.cos(a)))
        tongue(knee, f'canelaL{i}', (math.sin(a) * 0.035, -(i % 3) * 0.09, math.cos(a) * 0.035), (math.sin(a) * 0.12, -1, math.cos(a) * 0.12), random.uniform(0.24, 0.36), 0.026, curl=0.5, out=(math.sin(a), 0.3, math.cos(a)))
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
