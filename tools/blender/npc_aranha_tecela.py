"""
A TECELÃ — espera pendurada por um fio e cai em quem passa. PROPOSTA (não existe na série): seca e comprida, da cor da teia, os dedos
finos de quem fia, o abdômen em gota enfaixado na própria seda e as fiandeiras na ponta, de onde sai o fio.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_tecela', seed=31, pele='#7d92a3', clara='#c3d2db', funda='#1a222a', casca='#5b6a75', espinho='#161b21', mao='#b9bfbb', olho='#8fd0f5')
SEDA = V((0.3, 0.33, 0.35))
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.01, 0.25), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.08, -0.32), body)
OMB = [(0.14, 0.02, z, 0.075) for z in (0.2, 0.07, -0.07, -0.2)]
tronco(body, 0.8, OMB, r=(0.16, 0.3, 0.115), espinhos=5)
cabeca(head, jaw, V((0, 0.99, 0.25)), 1.15, [(0.05, 0.055, 0.262, 0.027), (0.11, 0.085, 0.205, 0.019), (0.05, 0.12, 0.215, 0.012)], nd=11, dl=0.09, q=0.8, palpo=0.7)
C = V((0, 1.18, -0.92))


def gota(S):
    S.chain([B(C + V((0, 0, -0.2))), B(C + V((0, 0.03, -0.56))), B(C + V((0, 0.07, -0.8)))], [0.22, 0.12, 0.055], k=0.12)


T = abdomen(belly, C, (0.27, 0.26, 0.44), 0.8, giros=6, roda=3, eixo=(0, 0.1, 1), fundo=0.02, espinhos=8, comp=(0.08, 0.16), extra=gota, lodo=0.25, liga=((0, 1.05, -0.3), (0, 1.1, -0.52)))
for i in range(7):      # as faixas de seda
    z, t = -0.62 - i * 0.11, R(-0.3, 0.3)
    P = []
    for k in range(17):
        a = k / 16 * TAU
        b, n = raio(T, V((0, 1.19, z)), V((math.cos(a), math.sin(a), t * math.sin(a + i))))
        if b:
            P.append(b + n * 0.006)
    if len(P) > 10:
        tubo(belly, P, [R(0.012, 0.02)], SEDA, n=26, seg=4)
for x, y in ((0.03, 0), (-0.03, 0), (0, 0.035), (0, -0.03)):   # as fiandeiras
    b = C + V((x, 0.07 + y, -0.82))
    tubo(belly, [b, b + V((x * 0.8, y, -0.07)), b + V((x * 1.4, y * 1.6, -0.14))], [0.026, 0.02, 0.008], COR['espinho'], n=6, seg=6)
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        pata(body, L, i, (0.15 * s, 0.02, OMB[i][2]), (0.55, 1.12, 1.85, 2.5)[i], (1.6, 1.3, 1.3, 1.6)[i], (1.0, 1.08, 1.08, 1.0)[i], r=0.05, mao=1.0 if i < 2 else 0.8, espinhos=2, t_braco=150, t_ante=160, t_mao=330, juntas=2, fino=0.6)
fecha('aranha_tecela', sys.argv[-1])
