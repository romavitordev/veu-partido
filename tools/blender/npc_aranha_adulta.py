"""
A ARANHA ADULTA (do tamanho de uma pessoa) — modelo NOVO (2026-12-25), sobre aranhas_kit.py: a cara da mãe, sem o símbolo aceso nem a bolsa.
A pele talhada em espirais, os cotovelos eriçados e as mãos abertas vêm das artes da Aracnasita.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_adulta', seed=21, pele='#3a3f2b', clara='#8a8c63', funda='#090a07')
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.01, 0.31), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.1, -0.36), body)
OMB = [(0.2, 0.03, z, 0.1) for z in (0.23, 0.08, -0.08, -0.23)]
tronco(body, 1, OMB, r=(0.24, 0.34, 0.155), espinhos=11)
cabeca(head, jaw, V((0, 0.99, 0.31)), 1.4, [(0.042, 0.05, 0.262, 0.0185), (0.09, 0.072, 0.232, 0.0185), (0.135, 0.092, 0.178, 0.014), (0.03, 0.108, 0.235, 0.012), (0.078, 0.128, 0.192, 0.0125)], nd=15, dl=0.085)
abdomen(belly, (0, 1.55, -0.8), (0.42, 0.46, 0.46), 1.15, giros=8, roda=5.2, fundo=0.036, espinhos=34, comp=(0.14, 0.4), liga=((0, 1.09, -0.36), (0, 1.27, -0.56)))
pinga(belly, [V((x, 1.12, z)) for x, z in ((0.12, -0.7), (-0.15, -0.85), (0.02, -0.95))], 0.1, 0.24, 0.011)
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        pata(body, L, i, (0.21 * s, 0.03, OMB[i][2]), (0.62, 1.15, 1.8, 2.35)[i], (1.38, 1.28, 1.28, 1.42)[i] * R(0.97, 1.03), (0.62, 0.7, 0.72, 0.64)[i], r=0.078, mao=1.1, espinhos=4, t_braco=250, t_ante=260, t_mao=560)
fecha('aranha_adulta', sys.argv[-1])
