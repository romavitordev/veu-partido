"""
A ARANHA DO ROSTO — a que salta na cara (cânone: as Desovadas pulam no rosto). PROPOSTA: para se ler de longe que esta é outra, ela é
cor de osso, leva as duas mãos da frente erguidas, prontas para agarrar, e o abdômen em pé atrás da cabeça é um rosto que não é dela.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_rosto', seed=12, pele='#54483a', clara='#a08f70', funda='#070403', casca='#2a211a', mao='#7a644c', olho='#b9730c')
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, -0.02, 0.24), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.08, -0.26), body)
tronco(body, 0.24, [(0.15, 0.02, z, 0.08) for z in (0.18, 0.05, -0.08, -0.2)], r=(0.18, 0.25, 0.13), espinhos=0)
cabeca(head, jaw, V((0, 0.98, 0.24)), 1.15, [(0.05, 0.06, 0.26, 0.022), (0.115, 0.09, 0.2, 0.018)], nd=7, dl=0.07, q=0.2, palpo=0.8)
C = V((0, 1.5, -0.5))
# as covas: [centro, raios (lado, alto, fundo)] medidos do meio do abdômen; ele fica em pé atrás da cabeça e o rosto olha para quem ela persegue
COVAS = [(V((0.15, 0.13, 0.25)), V((0.105, 0.115, 0.1))), (V((-0.15, 0.13, 0.25)), V((0.105, 0.115, 0.1))), (V((0, -0.21, 0.27)), V((0.1, 0.15, 0.11))),
         (V((0.028, -0.005, 0.33)), V((0.02, 0.035, 0.05))), (V((-0.028, -0.005, 0.33)), V((0.02, 0.035, 0.05)))]


def rosto(S):
    """um rosto que não é dela: a testa, as arcadas, as maçãs, o nariz comido e a boca aberta num grito"""
    for s in (1, -1):
        S.chain([B(C + V((s * 0.02, 0.2, 0.3))), B(C + V((s * 0.15, 0.27, 0.25))), B(C + V((s * 0.27, 0.19, 0.14)))], [0.035, 0.045, 0.035], k=0.03)
        S.chain([B(C + V((s * 0.27, 0.05, 0.16))), B(C + V((s * 0.19, -0.05, 0.25))), B(C + V((s * 0.15, -0.24, 0.24)))], [0.035, 0.045, 0.035], k=0.03)
    S.chain([B(C + V((0, 0.17, 0.3))), B(C + V((0, 0.03, 0.335)))], [0.03, 0.042], k=0.025)
    S.chain([B(C + V((-0.13, -0.33, 0.2))), B(C + V((0, -0.38, 0.23))), B(C + V((0.13, -0.33, 0.2)))], 0.05, k=0.03)
    for c, r in COVAS:
        S.ell(B(C + c), (r.x, r.z, r.y), neg=True, k=0.015)


def cova(p, a, b):
    return max(degrau(a, b, V(((p - C - c).x / r.x, (p - C - c).y / r.y, (p - C - c).z / r.z)).length) for c, r in COVAS)


abdomen(belly, C, (0.35, 0.45, 0.3), 0.62, giros=5, roda=2, eixo=(0, 0.2, 0.98), fundo=0.03, espinhos=0, extra=rosto, lodo=0.2, liga=((0, 1.05, -0.24), (0, 1.16, -0.38)),
        liso=lambda p: degrau(0.05, 0.16, p.z - C.z) * 0.85, cor=lambda p, c: mix(mix(c, COR['clara'] * (0.8 + 0.35 * ru(p, 9)), 0.75 * degrau(-0.02, 0.16, p.z - C.z)), COR['funda'], cova(p, 1.3, 1.0)))
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        z = (0.18, 0.05, -0.08, -0.2)[i]
        pata(body, L, i, (0.14 * s, 0.02, z), AZ[i], (0.92, 1.15, 1.15, 1.25)[i], (0.3, 0.5, 0.5, 0.48)[i], r=0.056 if i else 0.07, mao=1.8 if i == 0 else 1.1, espinhos=1, t_braco=60, t_ante=60, t_mao=300 if i == 0 else 170, res=1.9, juntas=1, liso=True,
             meio=0.62 if i == 0 else 0.44, ergue=(1.12, 1.15) if i == 0 else None)
fecha('aranha_rosto', sys.argv[-1])
