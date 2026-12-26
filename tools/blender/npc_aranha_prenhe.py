"""
A PRENHE — arrasta uma barriga enorme de ovos e estoura em filhotes quando chega perto. PROPOSTA sobre o cânone (a Aracnasita desova): as
patas curtas e grossas mal levantam o peso, e nas costas os ovos translúcidos deixam ver a cria encolhida dentro.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Matrix, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_prenhe', seed=51, bolsa='#b87a1a', alfa=0.26, pele='#3d3629', clara='#7d7050', funda='#0d0a07', casca='#2a2318', olho='#b8300f')
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.05, 0.3), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.05, -0.34), body)
OMB = [(0.23, 0.0, z, 0.125) for z in (0.24, 0.08, -0.08, -0.24)]
tronco(body, 0.9, OMB, r=(0.27, 0.35, 0.17), fim=V((0, 1.06, -0.42)), espinhos=7)
cabeca(head, jaw, V((0, 0.95, 0.3)), 1.25, [(0.045, 0.055, 0.262, 0.02), (0.1, 0.08, 0.215, 0.016), (0.14, 0.098, 0.155, 0.012)], nd=13, dl=0.08, q=0.9, palpo=0.8)
C = V((0, 1.36, -1.08))
RB = (0.72, 0.68, 0.76)
OVOS = []
for i in range(400):
    if len(OVOS) >= 9:
        break
    a, e = R(0, TAU), R(0.0, 1.45)
    d = V((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)))
    if d.z > 0.72 and d.y < 0.5:
        continue
    r = R(0.18, 0.26)
    p = C + V((d.x * RB[0], d.y * RB[1], d.z * RB[2])) * 0.95
    if all((p - q).length > (r + t) * 0.96 for q, t in OVOS):
        OVOS.append((p, r))


def ninho(S):
    for p, r in OVOS:
        S.ell(B(p), r * 1.22, k=0.05)
        S.ell(B(p + (p - C).normalized() * r * 0.45), r * 1.02, neg=True, k=0.02)


T = abdomen(belly, C, RB, 2.0, giros=11, roda=3.6, eixo=(0, 0.25, 0.97), fundo=0.034, espinhos=16, comp=(0.1, 0.26), extra=ninho, lodo=0.7, liga=((0, 1.05, -0.36), (0, 1.12, -0.6)),
            cor=lambda p, c: mix(c, V((0.3, 0.115, 0.014)), max(degrau(r * 1.2, r * 1.0, (p - q).length) for q, r in OVOS)))   # o fundo do ninho, cor de gema: é ele que se vê através do ovo
for p, r in OVOS:
    n = (p - C).normalized()
    bola(belly, p + n * r * 0.16, r * 0.98, 'bolsa', seg=12, rings=9)
    q = p + n * r * 0.2      # a cria: um corpinho escuro e as patas fechadas
    l = (Matrix.Rotation(R(0, TAU), 3, n) @ n.orthogonal()).normalized()
    m = n.cross(l)
    bola(belly, q - l * r * 0.14, r * 0.34, 'pele', COR['lodo'], seg=8, rings=6)      # o abdômen e a cabeça, encolhidos para um lado
    bola(belly, q + l * r * 0.24 + n * r * 0.08, r * 0.2, 'pele', COR['lodo'], seg=7, rings=5)
    for k in range(6):       # três patas de cada lado, dobradas por cima do corpo
        s = 1 if k < 3 else -1
        a = s * (0.65 + 0.62 * (k % 3) + R(-0.15, 0.15))
        e = l * math.cos(a) + m * math.sin(a)
        tubo(belly, [q + e * r * 0.2, q + e * r * R(0.52, 0.66) + n * r * 0.22, q + e * r * 0.55 + l * r * R(0.2, 0.42) - m * s * r * 0.12 + n * r * 0.34], [r * 0.065, r * 0.055, r * 0.015], COR['lodo'], n=6, seg=4)
pinga(belly, [V((x, 0.72, z)) for x, z in ((0.2, -0.9), (-0.25, -1.05), (0.05, -1.3), (-0.05, -0.75))], 0.12, 0.3, 0.014)
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        pata(body, L, i, (0.24 * s, 0.0, OMB[i][2]), (0.6, 1.1, 1.6, 2.05)[i], (1.12, 1.15, 1.25, 1.35)[i], (0.42, 0.5, 0.5, 0.45)[i], r=0.108, mao=1.45, espinhos=3, t_braco=230, t_ante=230, t_mao=470, fino=0.6)
fecha('aranha_prenhe', sys.argv[-1])
