"""
A DESOVADA (a aranha pequena da Floresta) — modelo NOVO (2026-12-25), sobre aranhas_kit.py. No cânone são cópias da mãe do tamanho de uma
cabeça, cobertas de Lodo, com patas que parecem braços de gente. Vem em bando: cada pata é UMA peça (sem cotovelo), sem contorno no jogo.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('desovada', seed=3, pele='#2a2822', clara='#6d6553', funda='#050506', casca='#15140f', mao='#3a342c')
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.02, 0.27), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.08, -0.3), body)
tronco(body, 0.24, [(0.17, 0.02, z, 0.085) for z in (0.2, 0.06, -0.08, -0.22)], r=(0.2, 0.28, 0.15), espinhos=0)
cabeca(head, jaw, V((0, 0.98, 0.27)), 1.55, [(0.045, 0.055, 0.262, 0.026), (0.108, 0.085, 0.212, 0.022), (0.075, 0.115, 0.175, 0.015)], nd=9, dl=0.085, q=0.22, palpo=1.0)
abdomen(belly, (0, 1.24, -0.66), (0.33, 0.31, 0.38), 0.24, giros=5, roda=4, fundo=0.035, espinhos=9, comp=(0.14, 0.26), liga=((0, 1.05, -0.28), (0, 1.12, -0.42)))
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        z = (0.2, 0.06, -0.08, -0.22)[i]
        pata(body, L, i, (0.16 * s, 0.02, z), AZ[i], (1.3, 1.25, 1.25, 1.35)[i] * R(0.96, 1.05), (0.5, 0.56, 0.56, 0.52)[i], r=0.085, mao=1.3, espinhos=2, t_braco=62, t_ante=62, t_mao=210, dedos=5, res=1.9, juntas=1, liso=True)
fecha('desovada', sys.argv[-1])
