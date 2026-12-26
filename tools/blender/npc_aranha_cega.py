"""
A CEGA — cor de carne sem pele, sem olhos, acha as pessoas pelo que toca a teia (cânone: a Percepção Tátil da Aracnasita). PROPOSTA: a pele fechada onde
seriam os olhos, a boca maior que a das irmãs, as costelas aparecendo e os braços da frente compridos demais, que ela usa para tatear.
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import AZ, B, COR, G, R, SL, TAU, Vector, abdomen, arvore, bola, bota, cabeca, comeca, crista, curva, degrau, fecha, garra, joint, mix, pata, pele, pinga, raio, ru, tronco, tubo

V = Vector
comeca('aranha_cega', seed=61, pele='#7a5752', clara='#a57d77', funda='#1f0c0e', casca='#4a322d', espinho='#2a1a1a', mao='#8f7a6e', boca='#5a1014', lodo='#2a1216')
VEIA = V((0.07, 0.008, 0.02))
body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, 0.0, 0.32), body)
jaw = joint('J_jaw', (0, -0.075, 0.06), head)
belly = joint('J_belly', (0, 0.08, -0.4), body)
OMB = [(0.19, 0.03, z, 0.1) for z in (0.25, 0.09, -0.09, -0.26)]
TC = tronco(body, 1, OMB, r=(0.21, 0.4, 0.2), fim=V((0, 1.08, -0.48)), espinhos=0)
for i in range(8):      # as costelas, por cima da pele: grossas, para se ver de longe
    z = 0.24 - i * 0.075
    for s in (1, -1):
        P = [raio(TC, V((0, 1.0, z)), V((s * math.sin(a), math.cos(a), -0.12 * math.sin(a))))[0] for a in (0.12, 0.5, 0.95, 1.4, 1.8)]
        tubo(body, [p for p in P if p], [0.02, 0.032, 0.032, 0.022, 0.006], lambda p: COR['clara'] * (0.95 + 0.4 * ru(p, 9)), n=9, seg=5)


def dobras(S, p):       # onde seriam os olhos, a pele franzida
    for s in (1, -1):
        for k in range(3):
            S.chain([B(p(s * 0.03, 0.05 + 0.028 * k, 0.258 - 0.03 * k)), B(p(s * 0.085, 0.062 + 0.034 * k, 0.225 - 0.03 * k)), B(p(s * 0.14, 0.07 + 0.036 * k, 0.15 - 0.03 * k))], [0.0095, 0.013, 0.007], k=0.012)


cabeca(head, jaw, V((0, 1.0, 0.32)), 1.55, [], nd=19, dl=0.115, q=1.1, palpo=0.9, boca=1.18, sobra=dobras)
T = abdomen(belly, (0, 1.22, -0.86), (0.31, 0.3, 0.46), 0.9, giros=6, roda=4, fundo=0.028, espinhos=0, lodo=0.25, liga=((0, 1.07, -0.42), (0, 1.12, -0.58)))
for i in range(18):     # veias escuras debaixo da pele fina
    a, P = R(-0.6, math.pi + 0.6), []
    for k in range(6):
        d = V((math.cos(a + 0.35 * math.sin(k * 1.4 + i)), math.sin(a + 0.35 * math.sin(k * 1.4 + i)), 1.4 - k * 0.55))
        b, n = raio(T, V((0, 1.22, -0.86)), d.normalized())
        if b:
            P.append(b + n * 0.001)
    tubo(belly, P, [0.012, 0.015, 0.011, 0.003], VEIA, n=12, seg=4)
for s, L in ((1, 'L'), (-1, 'R')):
    for i in range(4):
        g = pata(body, L, i, (0.2 * s, 0.03, OMB[i][2]), (0.42, 1.1, 1.8, 2.35)[i], (1.85, 1.4, 1.4, 1.5)[i], (0.42, 0.45, 0.45, 0.42)[i], r=0.066 if i else 0.07, mao=1.4 if i == 0 else 1.1, espinhos=0, t_braco=240, t_ante=250, t_mao=700 if i == 0 else 500, fino=0.56)
        for jnt, geo, a, b in ((g['hip'], g['braco'], g['w0'], g['wk']), (g['knee'], g['ante'], g['wk'], g['wf'])):    # sem espinhos: a pele nua, com uma veia rodando pelo braço
            A, v = arvore(geo), (b - a).normalized()
            e, a0 = v.orthogonal().normalized(), R(0, TAU)
            f = v.cross(e)
            N = [raio(A, a.lerp(b, t), e * math.cos(a0 + 2.6 * t + 0.5 * math.sin(9 * t)) + f * math.sin(a0 + 2.6 * t + 0.5 * math.sin(9 * t))) for t in [0.1 + 0.78 * k / 7 for k in range(8)]]
            tubo(jnt, [p + n * 0.001 for p, n in N if p], [0.009, 0.0105, 0.008, 0.003], VEIA, n=14, seg=4)
fecha('aranha_cega', sys.argv[-1])
