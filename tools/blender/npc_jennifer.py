"""
JENNIFER, a vaca da Fazenda de Santo Berço (O Segredo na Floresta, ep. 11–16) — o objetivo do Ato 1 da fase de Santo
Berço (docs/SANTO-BERCO-FASE.md, D2/D13/D30). Pelas artes oficiais vistas na wiki (2026-12-13: a miniatura, a
miniatura "com cicatriz" e a graphic novel Parte 2) e pelo texto da wiki ("Jennifer (vaca)"): "uma vaca malhada,
porém com um corpo GIGANTESCO e uma cabeça PEQUENA, desproporcional ao seu tronco. Ela era muito maior e mais pesada
que uma vaca comum."
  - o corpo: um barril enorme e redondo, quase tão alto quanto comprido; cinza-escuro com manchas BRANCAS grandes no
    dorso (a sela) e o peito/barriga brancos; o úbere rosa pequeno;
  - as pernas curtas e brancas com cascos pretos, quase escondidas sob o barril;
  - a cabeça pequena e baixa na frente, os chifres curtos e brancos, as orelhas de lado, o focinho rosa largo;
  - o rabo erguido e curvado com o tufo marrom.
  - prop_cicatriz: a cicatriz em volta do olho esquerdo depois do ataque do Manancial (a wiki), escondida por padrão.
Escala do jogo: ~2,3 m no alto do dorso (um lutador tem ~1,8 m). PROPOSTA: o tamanho exato (a série só diz "gigantesco").

Juntas no padrão do InkBeast (src/combat/beasts.js): body, torso, head, jaw, as quatro pernas (legFL/FR/BL/BR com o
joelho knee*) e tail. Coordenadas do jogo: x = esquerda, y = cima, z = frente.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("jennifer", kind="npc")
"""
import sys
import os
import math
import random

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, curve, spike, blob, joint, add, finish
from npc_sculpt_lib import Sculpt, vcol_material, n3, white_vcols

random.seed(11)
reset()

M = {
    'hide': vcol_material('couro_jennifer', 0.8),  # o corpo inteiro com a cor por vértice (cinza, manchas, focinho)
    'horn': material('chifre_jennifer', '#ece4d2', 0.45),
    'hoof': material('casco_jennifer', '#1a1614', 0.5),
    'eye': material('olho_jennifer', '#0e0c0c', 0.2),
    'tuft': material('tufo_jennifer', '#6a4630', 0.9),
    'scar': material('cicatriz_jennifer', '#8a3a3a', 0.6),
    'ear': material('orelha_jennifer', '#4c5052', 0.85),  # as orelhas e o queixo, cinza como a cara
}
C = {k: Vector(hex_rgb(v)) for k, v in {
    'grey': '#4c5052', 'dark': '#3a3d40', 'white': '#e6e2d8', 'pink': '#e0a6a2', 'nose': '#b87a78', 'udder': '#e8b0aa',
}.items()}

# ---------------------------------------------------------------- proporções (m)
TOP = 2.3  # o alto do dorso
BY = 1.35  # o centro do barril
BR = (0.98, 0.92, 1.3)  # raios do barril (x lado, y altura, z comprimento)
LEG_TOP = 0.62  # onde a perna entra no barril
LEGX, LEGZ = 0.52, 0.78


def patches(p):
    """1 = mancha branca: a sela grande no dorso, o peito e a barriga (a miniatura), bordas onduladas pelo ruído"""
    w = n3((p.x * 1.4, p.y * 1.4, p.z * 1.4), 1.0) * 0.35
    saddle = (p.y - BY) / BR[1] + 0.25 * math.cos(p.z * 2.2) + w  # a sela: o alto do dorso, mais larga no meio
    belly = -(p.y - BY) / BR[1] + 0.35 * (p.z / BR[2]) + w  # o peito/barriga: embaixo e mais para a frente
    side = 0.5 + n3((p.x * 0.9, p.y * 0.9, p.z * 0.9 + 3.1), 1.0)  # uma mancha solta no flanco
    return saddle > 0.62 or belly > 0.72 or (abs(p.x) > 0.7 and side > 0.95)


def hide_color(p, S):
    if patches(p):
        return C['white'] * (0.96 + 0.04 * n3(p, 6))
    return C['grey'].lerp(C['dark'], max(0.0, min(1.0, 0.5 + n3(p, 3)))) * (0.95 + 0.05 * n3(p, 9))


# ================================================================ o tronco (barril)
body = joint('J_body', (0, 0, 0))
torso = joint('J_torso', (0, BY, 0), body)
T = Sculpt('barril_jennifer')
T.ell((0, 0, 0), BR)
T.ell((0, 0.12, 0.55), (0.92, 0.78, 0.7))  # o peito alto e cheio
T.ell((0, 0.05, -0.62), (0.94, 0.82, 0.72))  # a anca
T.ell((0, -0.42, 0.1), (0.82, 0.6, 1.0))  # a barriga caída
T.ell((0, 0.55, -0.15), (0.6, 0.38, 0.9))  # o lombo (o dorso reto do alto)


def hide_disp(p):
    return 0.008 * n3(p, 5)


T.build(torso, M['hide'], 5200, res=0.03, smooth=3, disp=hide_disp, color=lambda p, S: hide_color(Vector((p.x, p.y + BY, p.z)), S))
# o úbere rosa embaixo, entre as pernas de trás
U = Sculpt('ubere_jennifer')
U.ell((0, -0.86, -0.55), (0.2, 0.13, 0.2))
for x, z in ((0.08, -0.47), (-0.08, -0.47), (0.08, -0.63), (-0.08, -0.63)):
    U.ell((x, -0.98, z), (0.035, 0.07, 0.035))
U.build(torso, M['hide'], 500, res=0.012, smooth=2, color=lambda p, S: C['udder'])

# ================================================================ a cabeça PEQUENA e baixa na frente
# pequena para o barril (a wiki), mas saindo para fora dele: a miniatura mostra a cara inteira na frente do peito
HS = 1.0  # escala da cabeça: PEQUENA para o barril (a wiki: "cabeça pequena, desproporcional ao seu tronco")
HEAD = (0, -0.05, BR[2] + 0.22)  # em relação ao torso


def hv(x, y, z):
    return (x * HS, y * HS, z * HS)


head = joint('J_head', HEAD, torso)
H = Sculpt('cabeca_jennifer')
H.ell(hv(0, 0.06, 0.0), tuple(r * HS for r in (0.24, 0.24, 0.26)))  # o crânio
H.ell(hv(0, -0.06, 0.22), tuple(r * HS for r in (0.2, 0.17, 0.2)))  # a cara descendo
H.ell(hv(0, -0.13, 0.36), tuple(r * HS for r in (0.22, 0.14, 0.13)))  # o focinho largo
H.ell(hv(0, 0.02, -0.3), tuple(r * HS for r in (0.26, 0.26, 0.26)))  # o pescoço curto entrando no barril


def head_color(p, S):
    q = p / HS
    if q.z > 0.27 and q.y < -0.02:
        return C['pink'] if q.z < 0.45 else C['nose']
    if q.y > 0.12 and abs(q.x) < 0.12 and q.z > -0.05:  # a estrela branca na testa
        return C['white']
    return C['grey'].lerp(C['dark'], max(0.0, min(1.0, 0.5 + n3(p, 3))))


H.build(head, M['hide'], 1800, res=0.014, smooth=3, color=head_color)
for s in (1, -1):
    add(head, f'narina{s}', blob(hv(s * 0.07, -0.1, 0.48), (0.04, 0.032, 0.016), seg=8, rings=6), M['eye'])
    add(head, f'olho{s}', blob(hv(s * 0.17, 0.1, 0.13), (0.042, 0.048, 0.04), seg=10, rings=8), M['eye'])
    # os chifres curtos e brancos, para os lados e para cima
    add(head, f'chifre{s}', rod(curve(hv(s * 0.15, 0.24, -0.02), hv(s * 0.27, 0.27, 0.0), hv(s * 0.3, 0.37, 0.02), 6),
                                [0.05, 0.046, 0.04, 0.03, 0.016, 0.003], seg=8), M['horn'])
    # as orelhas de lado, abaixo dos chifres
    add(head, f'orelha{s}', rod(curve(hv(s * 0.2, 0.14, -0.06), hv(s * 0.32, 0.13, -0.07), hv(s * 0.42, 0.09, -0.05), 5),
                                [0.04, 0.08, 0.085, 0.065, 0.012], seg=8, flat=0.35), M['ear'])
# a cicatriz em volta do olho esquerdo (depois do ataque do Manancial; o jogo mostra quando quiser: P_cicatriz)
scar = joint('J_cicatriz', (0, 0, 0), head)
add(scar, 'prop_cicatriz', rod([hv(0.2, 0.2, 0.05), hv(0.23, 0.12, 0.16), hv(0.21, 0.0, 0.2), hv(0.18, -0.06, 0.12)],
                               [0.018, 0.02, 0.02, 0.012], seg=6), M['scar'])
jaw = joint('J_jaw', hv(0, -0.17, 0.28), head)
add(jaw, 'queixo', blob((0, -0.03, 0.05), (0.2, 0.06, 0.15), seg=10, rings=6), M['ear'])

# ================================================================ as pernas curtas e brancas
UPPER, LOWER = 0.36, 0.26
for name, x, z in (('FL', LEGX, LEGZ), ('FR', -LEGX, LEGZ), ('BL', LEGX, -LEGZ), ('BR', -LEGX, -LEGZ)):
    back = name[0] == 'B'
    leg = joint(f'J_leg{name}', (x, LEG_TOP - BY, z), torso)
    L = Sculpt(f'coxa{name}_jennifer')
    L.chain([(0, 0.2, 0), (0, -UPPER * 0.5, -0.03 if back else 0.02), (0, -UPPER, 0)], [0.24 if back else 0.2, 0.15, 0.12], step=0.5)
    L.build(leg, M['hide'], 500, res=0.014, smooth=2,
            color=lambda p, S, x=x, z=z: hide_color(Vector((p.x + x, p.y + LEG_TOP, p.z + z)), S) if p.y > 0.05 else C['white'])
    knee = joint(f'J_knee{name}', (0, -UPPER, 0), leg)
    K = Sculpt(f'canela{name}_jennifer')
    K.chain([(0, 0.02, 0), (0, -LOWER * 0.6, 0.01), (0, -LOWER + 0.06, 0.01)], [0.12, 0.1, 0.105], step=0.5)
    K.build(knee, M['hide'], 300, res=0.012, smooth=2, color=lambda p, S: C['white'])
    # o casco preto, rachado em dois
    for s in (1, -1):
        add(knee, f'casco{s}', blob((s * 0.052, -LOWER + 0.03, 0.025), (0.065, 0.06, 0.095), seg=10, rings=6), M['hoof'])

# ================================================================ o rabo erguido com o tufo marrom
tail = joint('J_tail', (0, 0.66, -BR[2] + 0.04), torso)
Tl = Sculpt('rabo_jennifer')
# erguido acima do dorso em S (a miniatura): sobe, curva para trás e volta para a frente na ponta
tp = curve((0, 0, 0), (0, 0.4, -0.22), (0, 0.62, -0.08), 8) + curve((0, 0.66, -0.04), (0, 0.78, 0.06), (0, 0.74, 0.2), 5)[1:]
Tl.chain(tp, [0.06, 0.055, 0.05, 0.045, 0.04, 0.036, 0.033, 0.03, 0.028, 0.026, 0.024, 0.022], step=0.5)
Tl.build(tail, M['hide'], 500, res=0.01, smooth=2, color=lambda p, S: C['grey'])
add(tail, 'tufo', rod(curve((0, 0.74, 0.18), (0, 0.8, 0.3), (0, 0.7, 0.42), 6), [0.04, 0.1, 0.12, 0.1, 0.06, 0.008], seg=10, flat=0.7), M['tuft'])

white_vcols()
finish()
out = sys.argv[sys.argv.index('--') + 1]
export_glb(out)
