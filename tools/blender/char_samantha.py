"""
SAMANTHA HALE, A SAM (Ordo Realitas, Desconjuração; Equipe Espiãs) — public/models/samantha.glb
Arte do trio, miniatura e busto: a mais alta das três, ruiva acobreada de cabelo liso até o peito, o topo cheio puxado para trás, fios
soltos na testa, a trança fina do lado esquerdo com dois grampos pretos; macacão VERDE de gola fechada. Uniforme: espias_common.py.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from espias_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'samantha.glb'
random.seed(77)
C = uniforme('samantha', (0.92, 0.915, 1.0), '#efc8b0', '#17603f', '#3dffa8')
H, hc = C.H, Vector(C.hc)
R_ = random.uniform

# ================================================================ CABELO comprido e liso, o topo cheio para trás
C.hair_tools((0, 60))
COBRE, RAIZ, CLARO, FUNDO = '#93441f', '#54230f', '#ab5a2f', '#70310f'
C.calota(lambda a: lk(abs(a), [(0, 47), (22, 44), (44, 30), (62, 12), (78, 2), (98, -6), (130, -22), (180, -32)]), '#64301a', 0.03)
M, K, S = [], [], []


def tom(k=0.2, s=0.22):
    u = R_(0, 1)
    return K if u < k else S if u > 1 - s else M


for n, e_, o_, r, fim_ in ((21, 0, 0.0, 0.0225, 2), (17, 9, 0.012, 0.0215, 14)):  # o topo: da testa para trás, em gomos finos e altos, passando da coroa
    for k in range(n):
        a = -58 + 116 * k / (n - 1) + R_(-2, 2)
        s = 1 if a >= 0 else -1
        e = lk(abs(a), [(0, 50), (30, 45), (58, 27)]) + e_
        d0, d1 = C.dir(a, e), C.dir(s * (177 - abs(a) * 1.15) + R_(-4, 4), fim_ + R_(-6, 6))
        ps = [C.at(d0.slerp(d1, t), (o + o_) * lk(abs(a), [(0, 1.0), (58, 0.7)]) + R_(-0.003, 0.004)) for t, o in ((0.0, 0.016), (0.16, 0.05), (0.4, 0.064), (0.68, 0.054), (0.88, 0.04), (1.0, 0.032))]
        tom().append(C.lock(ps, r * R_(0.85, 1.2), 7, 0.46, r0=0.55, tip=0.06, m=16, full=0.72))
for a0, a1, passo, zf, dz, r, off, rx in ((98, 262, 8, -0.42, 0.035, 0.023, 0.012, 0.13), (94, 266, 8.5, -0.36, 0.05, 0.0225, 0.022, 0.142), (100, 260, 11, -0.27, 0.06, 0.02, 0.03, 0.15)):  # as costas: lisas, repicadas, até as escápulas
    a = a0
    while a <= a1:
        q = a if a <= 180 else a - 360
        tom(0.16, 0.28).append(C.mecha(q, zf + R_(-dz, dz * 0.6), r * R_(0.8, 1.25), onda=0.004, fase=a, off=off, rx=rx * 0.95 + R_(-0.004, 0.004), ry=rx * 1.12, el=22, t0=0.4, tip=0.05, m=18, fl=0.46))
        a += passo * R_(0.85, 1.15)
for s in (1, -1):  # os lados: por cima da orelha, descem retos pela frente do ombro até o peito
    for a, zf, r, da, rx, off in ((55, -0.31, 0.015, -4, 0.142, 0.026), (59, -0.39, 0.019, -8, 0.148, 0.026), (65, -0.43, 0.022, -10, 0.156, 0.027), (71, -0.41, 0.021, -10, 0.163, 0.03), (77, -0.44, 0.022, -9, 0.164, 0.028), (84, -0.4, 0.022, -7, 0.164, 0.028), (91, -0.37, 0.021, -4, 0.16, 0.026), (68, -0.34, 0.017, -7, 0.17, 0.04), (80, -0.33, 0.018, -5, 0.173, 0.04), (99, -0.36, 0.021, 0, 0.152, 0.026)):
        tom(0.24, 0.24).append(C.mecha(s * a, zf + R_(-0.02, 0.02), r * R_(0.9, 1.1), onda=0.005, fase=a * 0.4 + s, off=off, rx=rx, ry=rx * 1.1, el=32, t0=0.25, da=s * da, tip=0.04, m=20, fl=0.46))
# a testa: dois fios compridos à direita dela e um curto à esquerda, curvos; o resto do cabelo está preso para trás
for pts, w in ((((-3, 53, 0.02), (-13, 49, 0.05), (-24, 36, 0.05), (-29, 20, 0.032), (-25, 7, 0.02)), 0.0088), (((-6, 53, 0.02), (-20, 47, 0.052), (-35, 30, 0.048), (-41, 10, 0.03), (-39, -8, 0.022), (-34, -18, 0.024)), 0.0098),
               (((6, 53, 0.02), (17, 48, 0.048), (28, 34, 0.044), (32, 18, 0.028), (28, 8, 0.02)), 0.0082), (((-1, 53, 0.02), (-7, 47, 0.04), (-12, 35, 0.036), (-10, 25, 0.018)), 0.006)):
    M.append(C.lock([C.on(*p) for p in pts], w, 6, 0.55, r0=0.6, tip=0.04, m=14))
# a trança fina do lado esquerdo: três fios que se cruzam da têmpora até atrás da cabeça
tr = [C.on(a, e, o) for a, e, o in ((52, 26, 0.05), (66, 20, 0.062), (84, 13, 0.066), (104, 7, 0.064), (126, 3, 0.058), (150, 0, 0.05))]
for f in range(3):
    ps = []
    for i in range(49):
        t = i / 48
        p, q_ = catmull(tr, t), catmull(tr, min(1, t + 0.02)) if t < 0.98 else catmull(tr, t)
        d_ = (q_ - p) if t < 0.98 else (p - catmull(tr, t - 0.02))
        n = C.fan(p).normalized()
        u = n.cross(d_.normalized()).normalized()
        w = t * TAU * 5.5 + f * TAU / 3
        ps.append(p + u * math.sin(w) * 0.0085 * H + n * math.sin(2 * w) * 0.0042 * H)
    (K if f == 1 else M).append(rod(ps, [(0.0066 if 3 < i < 45 else 0.004) * H for i in range(49)], 6))
C.cabelo(M, COBRE, raiz=RAIZ)
C.cabelo(K, CLARO, nome='cabeloC', raiz='#70341a')
C.cabelo(S, FUNDO, nome='cabeloS', raiz='#46200c')
C.vc('grampos', merge(*[rod([C.on(a + d, e, 0.0615 + 0.003 * (e == 30)) for d, e in ((-5, 40), (0, 30), (4, 21))], 0.0042 * H, 5) for a in (60, 69)]), '#1b1a1d', 'couro', region='head')
C.fim(OUT, {'colete': 2600})
