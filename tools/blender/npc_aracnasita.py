"""
A ARACNASITA (chefe da Floresta das Aranhas) — modelo NOVO (2026-12-25), escrito do zero sobre aranhas_kit.py a partir das artes dela.

O que as artes mostram, e o que cada parte daqui faz:
  - oito braços humanos compridos demais no lugar das patas, com os cotovelos muito acima do corpo, eriçados de espinhos, e as mãos
    abertas no chão, de dedos longos e garras;
  - a cabeça baixa e larga, dois lances de olhos vermelhos inclinados, a boca enorme que nunca fecha, cheia de presas finas, e dois
    palpos curvos do tamanho de foices, com franja, pingando Lodo;
  - o abdômen erguido atrás, com dobras que rodam em volta do símbolo aceso, e os espinhos longos na borda de trás;
  - a bolsa translúcida cor de âmbar com alguém encolhido dentro. PEDIDO DO DONO (2026-12-25): ela fica na PARTE DE TRÁS, no fim do
    abdômen; as nervuras do abdômen a seguram como dedos;
  - a plaquinha "02" presa num dos braços (a Cobaia 02 do documento).
PROPOSTA: as medidas, a parte de baixo do corpo e como as nervuras abraçam a bolsa (nenhuma arte mostra).
"""
import math
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from aranhas_kit import *  # noqa: F401,F403
from aranhas_kit import B, G, COR, MAT, R, SL, TAU, Vector, arvore, bola, bota, comeca, crista, curva, degrau, dentes, fecha, garra, joint, lim, mix, pata, pele, pinga, raio, ru, tubo

comeca('aracnasita', seed=7, sinal=True, bolsa='#d08a2c', pele='#414a30', clara='#8c9464', funda='#0a0c08')
V = Vector

body = joint('J_body', (0, 1.0, 0))
head = joint('J_head', (0, 0.02, 0.33), body)
jaw = joint('J_jaw', (0, -0.075, 0.05), head)
belly = joint('J_belly', (0, 0.1, -0.36), body)
sac = joint('J_sac', (0, 0.27, -1.14), belly)

# ------------------------------------------------------------------ o CORPO: a couraça baixa, com um caroço em cada ombro
QUADRIL = [((0.21, 0.03, 0.22), 0.66), ((0.255, 0.03, 0.08), 1.12), ((0.255, 0.03, -0.09), 1.78), ((0.2, 0.04, -0.23), 2.32)]
S = SL.Clay(0.09)
S.ell(B((0, 1.0, 0)), (0.26, 0.37, 0.165))
S.ell(B((0, 1.07, 0.05)), (0.17, 0.25, 0.13))
S.ell(B((0, 1.0, 0.29)), (0.17, 0.12, 0.125))
S.chain([B((0, 1.02, -0.26)), B((0, 1.09, -0.4)), B((0, 1.14, -0.5))], [0.15, 0.115, 0.13])
for p, a in QUADRIL:
    for s in (1, -1):
        S.ell(B((p[0] * s * 1.02, 1.0 + p[1], p[2])), 0.105, k=0.05)


def rel_corpo(p):
    r = math.hypot(p.x / 0.27, p.z / 0.38)
    return crista(math.atan2(p.x, p.z) * 5 + 9 * r + 0.9 * ru(p, 5), 2)


geo = bota(body, S.mesh(res=0.0135, smooth=1, disp=lambda v: 0.013 * (rel_corpo(G(v)) - 0.5) + 0.006 * ru(G(v), 16), target=2800), 'entalhe',
           lambda p: pele(p, 0.1 + 0.42 * rel_corpo(p) + 0.5 * degrau(0.88, 1.16, p.y), 0.6 + 0.4 * degrau(0.84, 1.02, p.y)))
CORPO = arvore(geo)
for i in range(15):   # os espinhos das costas, crescendo para trás
    a = (i - 7) / 7 * 1.25
    d = V((math.sin(a) * 0.8, 0.72, -math.cos(a) * 0.62)).normalized()
    b, n = raio(CORPO, V((0, 1.02, -0.06 - 0.05 * (i % 2))), d)
    if b:
        L = R(0.13, 0.27) * (1.25 - 0.4 * abs(a))
        garra(body, [b - d * 0.03, b + d * L * 0.5, b + d * L + V((0, 0.02, -L * 0.35))], 0.019, (COR['casca'], COR['espinho']))

# ------------------------------------------------------------------ a CABEÇA: baixa e larga, a boca de orelha a orelha
H = V((0, 1.02, 0.33))
S = SL.Clay(0.05)
S.ell(B(H + V((0, 0.03, 0.09))), (0.225, 0.2, 0.125))
S.ell(B(H + V((0, 0.075, 0.2))), (0.15, 0.13, 0.085))                 # a testa
S.ell(B(H + V((0, -0.005, 0.27))), (0.125, 0.07, 0.05))               # o focinho
for s in (1, -1):
    S.chain([B(H + V((s * 0.05, 0.088, 0.315))), B(H + V((s * 0.13, 0.125, 0.255))), B(H + V((s * 0.21, 0.165, 0.12)))], [0.026, 0.03, 0.018], k=0.03)   # a sobrancelha, subindo para fora
    S.chain([B(H + V((s * 0.1, -0.02, 0.29))), B(H + V((s * 0.185, -0.005, 0.2))), B(H + V((s * 0.215, 0.0, 0.07)))], [0.032, 0.04, 0.05], k=0.03)    # a maçã
    S.ell(B(H + V((s * 0.205, -0.045, 0.1))), 0.075, k=0.04)          # o encaixe do palpo
S.ell(B(H + V((0, -0.115, 0.2))), (0.17, 0.2, 0.085), neg=True, k=0.03)   # a goela
OLHOS = [(0.047, 0.056, 0.33, 0.0205), (0.093, 0.078, 0.302, 0.0235), (0.142, 0.101, 0.252, 0.02), (0.184, 0.124, 0.178, 0.015),
         (0.034, 0.128, 0.298, 0.0145), (0.078, 0.152, 0.262, 0.0165), (0.124, 0.176, 0.202, 0.0145), (0.158, 0.186, 0.13, 0.011)]
for s in (1, -1):
    for x, y, z, r in OLHOS:
        S.ell(B(H + V((s * x, y, z + 0.004))), r * 1.45, neg=True, k=0.012)


def rel_cabeca(p):
    q = p - H
    lado = math.copysign(1, q.x)
    c = V((lado * 0.115, 0.07, 0.2))
    e = q - c
    return crista(math.atan2(e.y, e.x * lado) * 1 + 62 * V((e.x, e.y)).length + 0.8 * ru(p, 7), 2)


def cor_cabeca(p):
    q = p - H
    c = pele(p, 0.12 + 0.5 * rel_cabeca(p) + 0.42 * degrau(-0.02, 0.17, q.y), 0.55 + 0.45 * degrau(-0.08, 0.05, q.y))
    g = degrau(-0.02, -0.055, q.y) * degrau(0.0, 0.08, q.z) * degrau(0.2, 0.15, abs(q.x))   # por dentro da boca
    c = mix(c, mix(COR['boca'], COR['boca_esc'], degrau(0.25, 0.08, q.z)), g)
    o = min((q - V((math.copysign(x, q.x), y, z))).length / r for x, y, z, r in OLHOS)
    return mix(c, COR['brasa'] * 0.5, degrau(2.3, 1.1, o) * 0.85)


geo = bota(head, S.mesh(res=0.0092, smooth=1, disp=lambda v: 0.0085 * (rel_cabeca(G(v)) - 0.5) + 0.004 * ru(G(v), 24), target=3600), 'pele', cor_cabeca)
CABECA = arvore(geo)
for s in (1, -1):
    for x, y, z, r in OLHOS:
        bola(head, H + V((s * x, y, z)), (r, r * 0.86, r), 'olho', seg=8, rings=6)
# as presas de cima: duas fileiras
arco = lambda y, z, w, n=9: [H + V((w * math.sin(a), y + 0.012 * math.cos(a), z * math.cos(a) + 0.05)) for a in [(-1 + 2 * i / (n - 1)) * 1.42 for i in range(n)]]
dentes(head, arco(-0.052, 0.255, 0.178), 25, (0, -1, 0.1), 0.115, 0.0088, para=H + V((0, -0.2, 0.12)))
dentes(head, arco(-0.05, 0.2, 0.138), 15, (0, -1, 0.0), 0.08, 0.008, para=H + V((0, -0.2, 0.08)))
# a mandíbula: um arco fino com a língua e as presas de baixo
S = SL.Clay(0.03)
J = H + V((0, -0.075, 0.05))
S.chain([B(H + p) for p in (V((0.19, -0.065, 0.04)), V((0.175, -0.125, 0.16)), V((0.1, -0.155, 0.255)), V((0, -0.165, 0.285)), V((-0.1, -0.155, 0.255)), V((-0.175, -0.125, 0.16)), V((-0.19, -0.065, 0.04)))],
        [0.036, 0.036, 0.034, 0.036, 0.034, 0.036, 0.036])
S.ell(B(H + V((0, -0.155, 0.14))), (0.14, 0.13, 0.026))
S.chain([B(H + V((0, -0.128, 0.08))), B(H + V((0.01, -0.115, 0.17))), B(H + V((0, -0.128, 0.25)))], [0.045, 0.04, 0.02], k=0.012)
bota(jaw, S.mesh(res=0.0095, smooth=1, disp=lambda v: 0.004 * ru(G(v), 22), target=1300), 'pele',
     lambda p: mix(pele(p, 0.45 + 0.2 * ru(p, 9), 0.7), COR['boca'], degrau(-0.16, -0.135, (p - H).y) * degrau(0.15, 0.125, abs(p.x)) * degrau(0.27, 0.235, (p - H).z)))
dentes(jaw, [H + V((w * math.sin(a), -0.13, z * math.cos(a) + 0.05)) for a, w, z in [((-1 + 2 * i / 8) * 1.4, 0.176, 0.235) for i in range(9)]], 21, (0, 1, 0.1), 0.1, 0.0082, para=H + V((0, 0.03, 0.1)))
pinga(jaw, [H + V((x, -0.185, z)) for x, z in ((0.03, 0.285), (-0.055, 0.275), (0.11, 0.245), (-0.13, 0.2))], 0.07, 0.2, 0.0085)

# os PALPOS: duas foices com franja, saindo dos cantos da boca
for s in (1, -1):
    P = [H + V((s * x, y, z)) for x, y, z in ((0.205, -0.04, 0.1), (0.31, 0.02, 0.27), (0.33, -0.08, 0.46), (0.245, -0.27, 0.53), (0.13, -0.42, 0.46))]
    Q = curva(P, 13)
    S = SL.Clay(0.02)
    S.chain([B(q) for q in Q[:11]], [0.066, 0.058, 0.052, 0.058, 0.055, 0.05, 0.047, 0.041, 0.035, 0.028, 0.02])
    S.ell(B(Q[3]), 0.062, k=0.02)
    nervo = lambda p: crista((p - H).length * 78 + 1.4 * ru(p, 6), 2)
    bota(head, S.mesh(res=0.0105, smooth=1, disp=lambda v: 0.0065 * (nervo(G(v)) - 0.5), target=1000), 'pele', lambda p: mix(pele(p, 0.2 + 0.6 * nervo(p)), COR['espinho'], degrau(0.36, 0.58, (H.y - p.y))))
    garra(head, [Q[9], Q[11], Q[12], Q[12] + V((-s * 0.075, -0.075, -0.06))], 0.026, (COR['espinho'], COR['osso_esc']), n=8, seg=6)
    for i in range(12):   # a franja, na curva de fora
        q = Q[2 + int(i * 0.72)]
        d = (q - (H + V((s * 0.15, -0.16, 0.24)))).normalized()
        L = 0.05 + 0.06 * math.sin(i / 11 * math.pi) + R(-0.01, 0.02)
        garra(head, [q + d * 0.025, q + d * (0.04 + L * 0.5) + V((0, 0.008, 0)), q + d * (0.03 + L) + V((0, 0.02, -0.02))], 0.0085, n=4, seg=4)
    pinga(head, [Q[9] + V((0, -0.02, 0)), Q[7] + V((0, -0.035, 0))], 0.08, 0.2, 0.009)
for i in range(11):   # os pelos duros da nuca
    a = (i - 5) / 5 * 1.2
    d = V((math.sin(a), 0.95, -0.35)).normalized()
    b, n = raio(CABECA, H + V((0, 0.03, 0.04)), d)
    if b:
        L = R(0.07, 0.16)
        garra(head, [b - d * 0.02, b + d * L * 0.55, b + d * L + V((0, 0, -L * 0.4))], 0.0125, (COR['casca'], COR['espinho']), n=5, seg=4)

# ------------------------------------------------------------------ o ABDÔMEN erguido, com as dobras que rodam em volta do símbolo
C = V((0, 1.5, -0.88))
EIXO = V((0, 0.42, 0.91)).normalized()          # para onde o símbolo olha: a frente e um pouco para cima
LADO = V((1, 0, 0))
CIMA = LADO.cross(EIXO) * -1
CIMA = CIMA if CIMA.y > 0 else -CIMA
DISCO = 0.6                                     # o raio (em radianos) do disco liso


def giro(p):
    d = (p - C).normalized()
    return math.acos(max(-1, min(1, d.dot(EIXO)))), math.atan2(d.dot(CIMA), d.dot(LADO))


def dobra(p):
    """as dobras do abdômen: saem do disco rodando e abraçam a bolsa atrás"""
    th, ph = giro(p)
    fora = degrau(DISCO, DISCO + 0.16, th)
    return crista(ph * 9 + th * 5.2 + 0.7 * ru(p, 3.5), 1) * fora, fora, th


S = SL.Clay(0.12)
S.ell(B(C), (0.44, 0.5, 0.47))
S.ell(B(C + V((0, 0.16, -0.12))), (0.36, 0.4, 0.36))
S.ell(B(C + V((0, -0.2, 0.06))), (0.32, 0.36, 0.28))
S.chain([B((0, 1.12, -0.42)), B((0, 1.2, -0.6))], [0.13, 0.22])
S.ell(B(C + EIXO * 0.55), (0.25, 0.25, 0.09), dir=B(EIXO), neg=True, k=0.05)      # o disco é raso, afundado
BOLSA = V((0, 1.37, -1.5))
S.ell(B(BOLSA), (0.3, 0.33, 0.33), neg=True, k=0.04)                              # o ninho da bolsa


def desloca(v):
    d, fora, th = dobra(G(v))
    n = degrau(0.36, 0.5, (G(v) - BOLSA).length)      # no ninho da bolsa as dobras somem: as cristas atravessavam a gelatina
    return n * (0.04 * (d - 0.45) * fora + 0.01 * ru(G(v), 9)) - 0.02 * (1 - n)


def cor_barriga(p):
    d, fora, th = dobra(p)
    c = pele(p, 0.06 + 0.72 * d + 0.2 * degrau(1.2, 1.9, p.y), 0.62 + 0.38 * degrau(1.05, 1.5, p.y))
    c = mix(c, COR['funda'], 0.75 * (1 - fora))
    c = mix(c, COR['brasa'], 0.5 * degrau(DISCO + 0.22, DISCO, th) * degrau(DISCO - 0.18, DISCO, th))      # a beira do disco, queimada pelo brilho
    return mix(c, COR['lodo'], 0.8 * lim(1.7 * ru(p, 2.6, 5) - 0.18 + 0.5 * degrau(1.35, 1.0, p.y)))       # manchas de Lodo, mais embaixo


geo = bota(belly, S.mesh(res=0.017, smooth=1, disp=desloca, target=6200), 'entalhe', cor_barriga)
BARRIGA = arvore(geo)


def fita(pts, w, off=0.012):
    """um traço do símbolo, assentado no abdômen: pts em (raio, ângulo) no plano do disco"""
    def no(r, a):
        d = (EIXO + (LADO * math.cos(a) + CIMA * math.sin(a)) * r).normalized()
        b, n = raio(BARRIGA, C, d)
        return b + n * off
    P = [no(r, a) for r, a in pts]
    Vs, Fs = [], []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        n = (p - C).normalized()
        l = t.cross(n).normalized()
        k = w * (0.35 if i in (0, len(P) - 1) else 1)
        Vs += [B(p + l * k), B(p + n * w * 0.55), B(p - l * k), B(p - n * w * 0.8)]
    for i in range(len(P) - 1):
        for j in range(4):
            Fs.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))
    Fs += [(0, 1, 2, 3), tuple(len(Vs) - 4 + j for j in range(4))]
    bota(belly, (Vs, Fs), 'sinal', COR['brasa'])


arco_s = lambda r, a0, a1, n: [(r, a0 + (a1 - a0) * i / (n - 1)) for i in range(n)]
fita(arco_s(0.52, 0.2, 2.9, 22), 0.0135)
fita(arco_s(0.52, 3.05, 6.35, 26), 0.0135)
fita(arco_s(0.38, -0.5, 2.1, 18), 0.011)
fita(arco_s(0.385, 2.35, 5.45, 20), 0.011)
fita([(0.05 + 0.25 * (i / 33), 0.4 + 10.2 * (i / 33)) for i in range(34)], 0.0125)         # a espiral, quebrada em dois pedaços
fita([(0.3 + 0.03 * (i / 9), 11.2 + 1.7 * (i / 9)) for i in range(10)], 0.0105)
for i in range(13):   # os sinais miúdos entre os dois anéis
    a = i / 13 * TAU + 0.1
    r = 0.45
    if i % 3 == 0:
        fita([(r - 0.03, a - 0.03), (r + 0.03, a + 0.02)], 0.0075)
        fita([(r - 0.03, a + 0.07), (r + 0.03, a + 0.1)], 0.0075)
    elif i % 3 == 1:
        fita([(r + 0.03, a - 0.07), (r - 0.025, a), (r + 0.03, a + 0.07)], 0.007)
    else:
        fita([(r - 0.03, a), (r + 0.032, a)], 0.0085)
        fita([(r, a - 0.06), (r + 0.004, a + 0.06)], 0.0065)

# os ESPINHOS longos da borda de trás, em leque
for i in range(46):
    a = R(-0.25, math.pi + 0.25)
    th = R(1.0, 2.15)
    d = (EIXO * math.cos(th) + (LADO * math.cos(a) + CIMA * math.sin(a)) * math.sin(th)).normalized()
    b, n = raio(BARRIGA, C, d)
    if not b or (b - BOLSA).length < 0.42 or d.y < -0.1:
        continue
    L = R(0.16, 0.5) * (0.55 + 0.6 * lim(d.y))
    g = (n + V((0, 0.35, -0.45))).normalized()
    garra(belly, [b - g * 0.03, b + g * L * 0.5 + V((0, 0.01, 0)), b + g * L + V((0, -L * 0.1, -L * 0.22))], 0.013 + 0.022 * L, (COR['casca'], COR['espinho']), n=6, seg=5)
pinga(belly, [raio(BARRIGA, C, V((x, -1, z)))[0] for x, z in ((0.2, 0.1), (-0.35, -0.2), (0.05, -0.5), (0.42, -0.35), (-0.12, 0.25), (-0.5, 0.1))], 0.1, 0.34, 0.013)

# ------------------------------------------------------------------ a BOLSA, no fim do abdômen
S = SL.Clay(0.06)
S.ell(B(BOLSA), (0.29, 0.32, 0.325))
S.ell(B(BOLSA + V((0, -0.09, -0.05))), (0.25, 0.27, 0.26))
bota(sac, S.mesh(res=0.024, smooth=2, disp=lambda v: 0.008 * ru(G(v), 5), target=900), 'bolsa', COR['clara'])
geo_b = arvore(S.mesh(res=0.03, smooth=2))
for i in range(9):    # as nervuras que a seguram, como dedos vindos do abdômen
    a = i / 9 * TAU + 0.35
    borda = V((math.cos(a), math.sin(a), 0))
    p0, _ = raio(BARRIGA, C, (BOLSA + borda * 0.37 + V((0, 0, 0.2)) - C))
    alc = R(0.55, 1.05)
    P = [p0]
    fora_ = lambda q: max((q - BOLSA).length, (raio(geo_b, BOLSA, (q - BOLSA).normalized())[0] - BOLSA).length + 0.014) * (q - BOLSA).normalized() + BOLSA   # por fora da bolsa, nunca dentro
    for k in range(1, 5):
        t = k / 4
        d = (borda * math.cos(t * alc * 1.25) + V((0, 0, -1)) * math.sin(t * alc * 1.25) + V((R(-0.06, 0.06), R(-0.06, 0.06), 0))).normalized()
        q, n = raio(geo_b, BOLSA, d)
        P.append(q + n * 0.008)
    tubo(belly, [fora_(q) for q in curva(P, 12)], [0.036, 0.026, 0.018, 0.012, 0.004], lambda p: pele(p, 0.5 + 0.3 * ru(p, 12), 0.8), n=12, seg=6)
for i in range(11):   # as veias finas da própria bolsa, em curva
    a = i / 11 * TAU + 0.1
    P = []
    for k in range(8):
        t = 0.1 + k / 7 * (0.75 if i % 2 else 1.15)
        g_ = a + 0.22 * math.sin(k * 0.8 + i * 2.1)
        d = (V((math.cos(g_), math.sin(g_), 0)) * math.cos(t) + V((0, 0, -1)) * math.sin(t)).normalized()
        q, n = raio(geo_b, BOLSA, d)
        P.append(q + n * 0.003)
    tubo(sac, P, [0.008, 0.0055, 0.0035, 0.0012], COR['brasa'], n=16, seg=4, mat='veia')
# a GELATINA por dentro: quase limpa no meio, grossa e escura na beira e no fundo; quem está lá dentro sai dela aos poucos, em vez de parecer
# recortado (o jogo só desenha um vulto chapado contra o fundo aceso: src/pve/florestaChefe.js)
S = SL.Clay(0.06)
S.ell(B(BOLSA), (0.27, 0.3, 0.305))
S.ell(B(BOLSA + V((0, -0.09, -0.05))), (0.23, 0.25, 0.24))


def turvo(p):
    d = p - BOLSA
    beira = math.hypot(d.x / 0.29, (d.y + 0.03) / 0.33)
    k = 0.8 * degrau(0.42, 1.0, beira) + 0.5 * degrau(-0.06, -0.26, d.y) + 0.45 * lim(1.5 * ru(p, 7.0, 2) - 0.12)
    return (*mix(V((0.05, 0.012, 0.002)), V((0.012, 0.0025, 0.001)), degrau(0.25, 0.9, k)), lim(0.05 + 0.84 * k))


bota(sac, S.mesh(res=0.024, smooth=2, target=1100), 'veu', turvo)
for i in range(8):    # os cordões que prendem a pessoa às paredes
    a = i / 8 * TAU + R(-0.2, 0.2)
    b0 = BOLSA + V((math.cos(a) * 0.05, -0.07 + math.sin(a) * 0.09, R(-0.03, 0.05)))
    d = V((math.cos(a), math.sin(a) * 0.95, R(-0.5, 0.35))).normalized()
    q, n = raio(geo_b, BOLSA, d)
    m1 = b0.lerp(q, 0.4) + V((R(-0.05, 0.05), R(-0.05, 0.02), R(-0.03, 0.03)))
    m2 = b0.lerp(q, 0.75) + V((R(-0.03, 0.03), R(-0.04, 0.03), R(-0.03, 0.03)))
    tubo(sac, [b0, m1, m2, q - n * 0.012], [0.007, 0.0055, 0.008, 0.02], COR['brasa'], n=10, seg=4, mat='veia')
pinga(sac, [BOLSA + V((x, -0.33, z)) for x, z in ((0.05, -0.1), (-0.1, 0.02), (0.13, 0.08))], 0.1, 0.26, 0.012)

# ------------------------------------------------------------------ os OITO BRAÇOS
ALC, ALTO, RAIO = (1.42, 1.3, 1.32, 1.5), (0.72, 0.86, 0.9, 0.78), (0.088, 0.084, 0.084, 0.09)
for s, L in ((1, 'L'), (-1, 'R')):
    for i, (p, az) in enumerate(QUADRIL):
        g = pata(body, L, i, (p[0] * s, p[1], p[2]), az, ALC[i] * R(0.97, 1.03), ALTO[i] * R(0.96, 1.05), r=RAIO[i], mao=1.25, espinhos=6, t_braco=480, t_ante=500, t_mao=840, ombro=1.15, claro=0.1)
        if L == 'L' and i == 0:      # a plaquinha da Cobaia 02
            a, b = g['wk'], g['wf']
            q = a.lerp(b, 0.42)
            e = (b - a).normalized()
            f = (g['d'] - e * g['d'].dot(e)).normalized()
            l = e.cross(f)
            tubo(g['knee'], [q + (f * math.cos(t) + l * math.sin(t)) * 0.092 for t in [k / 8 * TAU for k in range(9)]], [0.006], COR['osso_esc'], n=17, seg=5)
            c = q + f * 0.1 + e * 0.035
            cor_p = V((0.42, 0.4, 0.34))
            Vs = [B(c + l * x + e * y + f * z) for z in (0, 0.007) for x, y in ((-0.032, -0.024), (0.032, -0.024), (0.032, 0.024), (-0.032, 0.024))]
            bota(g['knee'], (Vs, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), 'pele', cor_p)
            pt = lambda x, y: c + l * x + e * -y + f * 0.009
            tubo(g['knee'], [pt(-0.014 + 0.009 * math.cos(t), 0.014 * math.sin(t)) for t in [k / 8 * TAU for k in range(9)]], [0.0026], COR['espinho'], n=13, seg=4)
            tubo(g['knee'], [pt(x, y) for x, y in ((0.006, 0.009), (0.013, 0.014), (0.02, 0.008), (0.013, -0.003), (0.006, -0.014), (0.022, -0.014))], [0.0026], COR['espinho'], n=11, seg=4)

fecha('aracnasita', sys.argv[-1], {head: 1.42, belly: 1.12})
