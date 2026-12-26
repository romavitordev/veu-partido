"""
A CUSPIDEIRA — agarrada no tronco, ergue o abdômen por cima da cabeça e lança uma bola de teia. PROPOSTA (não existe na série): curta e
troncuda, cor de casca de árvore, com a bola de seda já pronta, inchada e clara, na ponta do abdômen: é ela que avisa o disparo.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_cuspideira', seed=41, bolsa='#8f8159', alfa=1.0, pele='#3b2f24', clara='#75654a', funda='#090604', casca='#1f1610', olho='#b26911')
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.02, 0.28), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.1, -0.3), body)
OMB = [(0.22, 0.02, z, 0.11) for z in (0.22, 0.07, -0.08, -0.22)]
tronco(body, 0.9, OMB, r=(0.26, 0.32, 0.17), espinhos=9)
cabeca(head, jaw, V((0, 0.98, 0.28)), 1.3, [(0.05, 0.06, 0.26, 0.022), (0.105, 0.088, 0.21, 0.019), (0.145, 0.1, 0.145, 0.013), (0.045, 0.118, 0.212, 0.012)], nd=11, dl=0.075, q=0.85, palpo=1.3, boca=0.9)
C = V((0, 1.3, -0.68))
P = C + V((0, 0.7, -0.4))      # a bola, no alto da cauda erguida: passa por cima das costas e se vê de frente


def funil(S):
    S.chain([B(C + V((0, 0.1, -0.24))), B(C + V((0, 0.32, -0.4))), B(C + V((0, 0.5, -0.42)))], [0.26, 0.18, 0.19], k=0.08)
    S.ell(B(P), 0.23, neg=True, k=0.03)


T = abdomen(belly, C, (0.4, 0.38, 0.42), 1.0, giros=7, roda=4.5, fundo=0.04, espinhos=22, comp=(0.1, 0.24), extra=funil, lodo=0.5, liga=((0, 1.09, -0.32), (0, 1.17, -0.46)))
S = SL.Clay(0.04)
S.ell(B(P), 0.24)
S.ell(B(P + V((0.06, 0.06, 0.03))), 0.19)
geo = bota(belly, S.mesh(res=0.022, smooth=1, disp=lambda v: 0.008 * ru(G(v), 14), target=560), 'bolsa', COR['clara'])
BOLA = arvore(geo)
for i in range(13):     # os fios, enrolados como num novelo
    n = V((R(-1, 1), R(-0.7, 0.7), R(-1, 1))).normalized()
    l = n.orthogonal().normalized()
    m, d0 = n.cross(l), R(-0.12, 0.12)
    N = [raio(BOLA, P, (l * math.cos(t) + m * math.sin(t) + n * d0 / 0.24).normalized()) for t in [k / 14 * TAU for k in range(15)]]
    tubo(belly, [b + q * 0.002 for b, q in N if b], [R(0.007, 0.012)], V((0.2, 0.165, 0.092)) * R(0.45, 1.25), n=24, seg=4)
for i in range(6):      # e os que a prendem na ponta da cauda
    a = i / 6 * TAU
    e = V((math.cos(a), 0, math.sin(a)))
    tubo(belly, [P + e * 0.17 + V((0, -0.3, 0)), P + e * 0.235 + V((0, -0.13, 0)), P + e * 0.268 + V((0, 0.02, 0))], [0.026, 0.017, 0.005], V((0.16, 0.13, 0.07)), n=7, seg=4)
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        pata(body, L, i, (0.23 * s, 0.02, OMB[i][2]), (0.6, 1.15, 1.85, 2.4)[i], (1.15, 1.1, 1.1, 1.2)[i], (0.28, 0.32, 0.32, 0.28)[i], r=0.092, mao=1.2, espinhos=3, t_braco=180, t_ante=180, t_mao=430, juntas=2)
fecha('aranha_cuspideira', sys.argv[-1])
