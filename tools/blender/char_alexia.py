"""
ALEXIA GRIFO (Ordo Realitas, Desconjuração; Equipe Espiãs) — public/models/alexia.glb
Arte do trio, miniatura e busto: pele morena, cabelo bem curto e escuro com a franja jogada em "M", a mecha pontuda na frente da
orelha e a nuca batida; macacão AMARELO-queimado de gola aberta. O uniforme vem de espias_common.py.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from espias_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'alexia.glb'
random.seed(12)
C = uniforme('alexia', (0.9, 0.9, 0.95), '#c08f70', '#b8872e', '#ffb02e', gola='aberta')
H, hc = C.H, Vector(C.hc)
R_ = random.uniform

# ================================================================ CABELO curto repicado: a risca à esquerda dela, a franja varrida para a direita
C.hair_tools((40, 60))
COR, RAIZ, LUZ, FUNDO = '#2d2a2a', '#151418', '#454142', '#1d1b1e'
C.calota(lambda a: lk(abs(a), [(0, 43), (20, 39), (40, 30), (58, 15), (72, -2), (82, 10), (98, 6), (112, -18), (140, -38), (180, -44)]), '#1f1d20', 0.022)
M, K, S = [], [], []


def lasca(a, e, da, de, r, o0=0.02, o1=0.05, o2=0.03, tip=0.04, m=10, curva=0.0):
    """mecha curta de repicado: nasce rente em (a, e), estufa no meio e solta a ponta em (a+da, e+de)"""
    ps = []
    for t, o in ((0.0, o0), (0.3, o1), (0.65, o1 * 0.96), (1.0, o2)):
        ps.append(C.on(a + da * t + curva * math.sin(math.pi * t), e + de * t ** 1.15, o))
    return C.lock(ps, r, 7, 0.46, r0=0.7, tip=tip, m=m, full=0.55)


def joga(k_luz=0.16, k_fundo=0.25):
    u = R_(0, 1)
    return K if u < k_luz else S if u > 1 - k_fundo else M


# a nuca batida e as laterais atrás da orelha: três andares curtos, que afinam para o pescoço
for e, de, o1, o2, r, n in ((-14, -30, 0.026, 0.012, 0.0185, 14), (4, -34, 0.036, 0.026, 0.022, 14), (24, -36, 0.047, 0.038, 0.025, 14)):
    for k in range(n):
        q = 100 + 160 * (k + 0.5 * (e % 3 == 1)) / (n - 0.5) + R_(-4, 4)
        q = q if q <= 180 else q - 360
        joga(0.1, 0.4).append(lasca(q, e + R_(-4, 4), R_(-10, 10), de * R_(0.8, 1.2), r * R_(0.95, 1.3), 0.008, o1, o2 + R_(-0.004, 0.012)))
# a coroa: duas fiadas que cobrem a cabeça toda, giram a partir da risca e se cruzam, com as pontas soltas
for e, n, de, o1, o2, r in ((50, 19, -40, 0.058, 0.052, 0.027), (74, 13, -46, 0.068, 0.064, 0.03)):
    for k in range(n):
        q = 58 + 250 * (k + R_(-0.25, 0.25)) / (n - 1)
        q = q if q <= 180 else q - 360
        joga(0.14, 0.24).append(lasca(q, e + R_(-5, 5), R_(-18, 18) * (1.5 if e > 60 else 1), de * R_(0.8, 1.15), r * R_(0.8, 1.2), 0.012, o1 + R_(-0.006, 0.008), o2 + R_(-0.006, 0.016), m=12))
for a, e, a1, e1 in ((44, 56, -130, 70), (60, 64, 178, 66), (20, 66, -110, 60), (80, 60, 140, 52)):  # o alto da cabeça, por cima do redemoinho
    ps = [C.at(C.dir(a, e).slerp(C.dir(a1, e1), t), o) for t, o in ((0, 0.016), (0.3, 0.066), (0.7, 0.074), (1, 0.06))]
    M.append(C.lock(ps, 0.031, 7, 0.46, r0=0.6, tip=0.05, m=12, full=0.6))
for a, e, da, de in ((165, 76, 50, -34), (-140, 72, -36, -30), (110, 68, 34, -28)):  # três pontas que escapam
    joga(0.3, 0.2).append(lasca(a, e, da, de, 0.016, 0.03, 0.082, 0.092, m=10))
# por cima da orelha: mechas curtas que caem para trás
for s in (1, -1):
    for a, e, da, de, r in ((62, 34, 12, -30, 0.024), (76, 32, 12, -26, 0.024), (90, 30, 14, -26, 0.023), (70, 20, 10, -14, 0.018)):
        joga(0.12, 0.3).append(lasca(s * a, e, s * da, de, r, 0.01, 0.05, 0.04))
    # a mecha pontuda na frente da orelha, que chega à bochecha e curva para a frente
    M.append(C.lock([C.on(s * 62, 20, 0.044), C.on(s * 68, 0, 0.04), C.on(s * 66, -18, 0.026), C.on(s * 57, -34, 0.02)], 0.0205, 7, 0.45, r0=0.8, tip=0.02, m=12, full=0.45))
    S.append(C.lock([C.on(s * 73, 14, 0.036), C.on(s * 75, -6, 0.03), C.on(s * 70, -23, 0.02)], 0.016, 6, 0.45, r0=0.8, tip=0.03, m=10, full=0.5))
# A FRANJA: sai da risca (à esquerda dela), sobe, atravessa a testa e morre em pontas sobre a sobrancelha direita
for i, (a0, e0, a1, e1, r, o) in enumerate(((34, 58, 8, 21, 0.022, 0.05), (33, 60, -4, 15, 0.024, 0.056), (32, 62, -16, 11, 0.026, 0.06), (30, 64, -28, 7, 0.027, 0.062), (28, 67, -40, 3, 0.027, 0.062), (24, 70, -51, 0, 0.026, 0.06), (18, 73, -60, -3, 0.025, 0.056),
                                            (33, 57, 14, 27, 0.014, 0.052), (32, 61, -9, 8, 0.0135, 0.068), (30, 65, -33, -2, 0.014, 0.07), (26, 69, -46, -7, 0.0135, 0.068))):
    ps = []
    for t in (0.0, 0.2, 0.45, 0.72, 1.0):
        d = C.dir(a0, e0).slerp(C.dir(a1, e1), t)
        d.z += 0.16 * math.sin(math.pi * min(1, t * 1.15))  # o arco para cima antes de cair
        ps.append(C.at(d, lk(t, [(0, 0.022), (0.2, o), (0.6, o), (1, 0.024)])))
    (K if i in (3, 8) else S if i in (1, 9) else M).append(C.lock(ps, r, 7, 0.42, r0=0.55, tip=0.025, m=15, full=0.6))
for i, (a0, e0, a1, e1, r) in enumerate(((42, 58, 40, 14, 0.022), (46, 58, 51, 8, 0.024), (52, 58, 60, 4, 0.024), (40, 57, 31, 22, 0.015))):  # do outro lado da risca: curta, para trás
    ps = [C.at(C.dir(a0, e0).slerp(C.dir(a1, e1), t), o) for t, o in ((0, 0.024), (0.3, 0.05), (0.7, 0.048), (1, 0.024))]
    (S if i == 1 else M).append(C.lock(ps, r, 7, 0.44, r0=0.6, tip=0.03, m=12, full=0.6))
C.cabelo(M, COR, raiz=RAIZ)
C.cabelo(K, LUZ, nome='cabeloC', raiz='#262327')
C.cabelo(S, FUNDO, nome='cabeloS', raiz='#121114')
C.fim(OUT, {'colete': 2600})
