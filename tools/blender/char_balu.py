"""
BALU (Antônio Pontevedra) — ex-agente veterano da Ordo Realitas — public/models/balu.glb (~1,90 m, grande e pesado)
Refeito DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki "Antônio Pontevedra": "Miniatura Antônio em Calamidade", a de combate, a
arte de corpo inteiro e o retrato:
  · o TOPETE: os lados curtos e rentes, puxados para trás, e em cima a onda alta que nasce na testa e vira para trás em fios corridos;
  · bigode cheio, a mosca no queixo, sobrancelhas grossas; sem a orelha DIREITA (a cicatriz está no rosto);
  · polo VERDE de gola enorme aberta em V, os pelos do peito, mangas dobradas no meio do bíceps, as dobras cruzando a barriga e o punho
    canelado por cima do cinto;
  · jeans azul-acinzentado justo, com bolsos e costura; sapatos marrons de amarrar; a fivela do Amuleto (textura).
O Machado Lancinante e o Machado Demônio continuam em código (weapons.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'balu.glb'
random.seed(1190)
PELE, POLO, POLO_D, JEANS, JEANS_D = '#c8946e', '#6f8c68', '#47604a', '#4f6c7c', '#2f4450'
C = Traje('balu', (1.06, 1.2, 1.05), PELE, POLO,
          [(-0.02, 0.17, 0.142), (0.02, 0.178, 0.152), (0.055, 0.196, 0.172), (0.13, 0.202, 0.176), (0.22, 0.2, 0.17), (0.32, 0.207, 0.16), (0.42, 0.219, 0.153), (0.49, 0.212, 0.145), (0.555, 0.158, 0.118), (0.6, 0.106, 0.098), (0.62, 0.094, 0.09)],
          arm_r=(0.074, 0.065, 0.052), leg_r=(0.093, 0.072, 0.054), head_r=(0.137, 0.147, 0.158), peito=0.012, barriga=0.022, dobra=0.12, neck_r=0.076,
          mats=lambda: {'antebraco': material('arms_balu', '#ffffff', 0.8), 'fivela': material('amulet_balu', '#ffffff', 0.4, metal=0.6), 'pelos': material('fine_pelos_balu', '#2a1c16', 0.9)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
C.tira_peca('ear-1')  # a orelha direita, arrancada pelo Titã de Sangue

# ================================================================ a POLO: as dobras cruzam a barriga, vindas da axila e da cintura
TR = [  # cada lado tem as suas, como no desenho: umas longas que passam do meio, outras curtas da cintura
    ([(1.5, 0.43), (1.05, 0.36), (0.6, 0.335)], 0.012, 0.012), ([(-1.5, 0.4), (-1.0, 0.33), (-0.3, 0.3), (0.25, 0.305)], 0.013, 0.013), ([(1.5, 0.3), (0.95, 0.25), (0.15, 0.235), (-0.35, 0.25)], 0.0135, 0.014),
    ([(-1.5, 0.235), (-1.05, 0.2), (-0.55, 0.195)], 0.012, 0.011), ([(1.45, 0.19), (1.0, 0.165), (0.6, 0.17)], 0.012, 0.011), ([(-1.45, 0.15), (-0.9, 0.118), (0.0, 0.125), (0.5, 0.11)], 0.0135, 0.013), ([(1.4, 0.115), (1.0, 0.09), (0.7, 0.092)], 0.011, 0.01),
    ([(1.75, 0.42), (2.2, 0.35), (2.8, 0.36)], 0.013, 0.012), ([(-1.75, 0.39), (-2.3, 0.31), (-3.1, 0.3), (-3.5, 0.32)], 0.0135, 0.013), ([(1.7, 0.27), (2.3, 0.215), (3.0, 0.225)], 0.0135, 0.012), ([(-1.7, 0.2), (-2.3, 0.15), (-3.0, 0.155)], 0.0135, 0.012), ([(1.7, 0.14), (2.4, 0.095), (3.3, 0.11)], 0.0125, 0.011)]
C.pregas(C.shirt, TR, POLO, forte=1.25, cuts=1)
T0 = arvores(C.shirt)
C.jeans(JEANS, JEANS_D, r=(0.104, 0.095, 0.08, 0.071, 0.0575), quadril=(0.178, 0.146, 0.11), bum=0.092, fim=0.9, cos=None)
C.calcado('#5a3a26', '#241710', cano=0.01, r_cano=0.05, cadarco='#1f140e', biqueira='#6b4630', boca='#40291b', larg=1.0, alto_sola=0.024)
# o punho canelado da barra e o cinto que aparece embaixo dele
C.correia('cinto', -0.034, 0.036, '#3d271a', arvores(C.quadril), off=0.006, fio='#5b3d29')
TC = arvores(C.part('cinto'))
g = [[C.sup(TC, 0.25 * (u / 6 - 0.5), -0.034 + 0.05 * (0.5 - v / 4), 0.005 + 0.003 * math.sin(math.pi * u / 6)) for u in range(7)] for v in range(5)]
b.add('fivela', shell_grid(g, 0.006 * H), m['fivela'], region='body', subdiv=0, weight_fn=C.WT)
can = lambda z, o: [C.sup(T0, i / 216 * TAU, z, o + 0.0028 * (1 if i % 4 < 2 else -1)) for i in range(217)]
C.solda(C.vc('canelado', shell_grid([can(-0.018, 0.002), can(-0.012, 0.007), can(0.018, 0.007), can(0.027, 0.002)], 0.005 * H), POLO_D, 'pano', C.WT, forte=0.7, var=0.03))

# o V aberto: a pele, os pelos do peito, as beiras e a gola enorme
abre = lambda z: lk(z, [(0.415, 0.015), (0.45, 0.13), (0.5, 0.3), (0.56, 0.56), (0.6, 0.85), (0.63, 0.95)])
C.decote(abre, 0.417, 0.602, off=0.0035)
TD = arvores(C.part('decote'))
R_ = random.uniform
pel = []
for k in range(26):
    z = R_(0.432, 0.545)
    a = R_(-0.75, 0.75) * abre(z)
    d = R_(-0.05, 0.05)
    pel.append(rod([C.sup(TD, a, z, 0.0012), C.sup(TD, a + d * 0.6, z - 0.009, 0.0022), C.sup(TD, a + d, z - 0.019, 0.0012)], [0.0016 * H, 0.0014 * H, 0.0006 * H], 4))
b.add('pelos', merge(*pel), m['pelos'], region='body', subdiv=0, weight_fn=C.WC)
for q in (1, -1):
    g = [[C.sup(T0, q * (abre(z) + 0.075 * j / 3), z, 0.0065 + 0.003 * math.sin(math.pi * j / 3)) for j in range(4)] for z in [0.413 + 0.165 * i / 12 for i in range(13)]]
    C.vc(f'beira{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.0055 * H), '#7f9d77', 'pano', C.WC, forte=0.7, var=0.03)
    C.vc(f'beiraF{q}', rod([r[0] for r in g], 0.0034 * H, 5), POLO_D, 'pano', C.WC)
C.colarinho('#7f9d77', POLO_D, T0, a0=0.6, alto=0.69, ponta=(0.2, 0.2, 0.115), dr=0.017, sobra=0.014)

# ================================================================ MANGAS dobradas no meio do bíceps e os antebraços fortes
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    o = C.manga(side, POLO, ate=0.31, r=(0.0765, 0.083, 0.086, 0.086), dobras=0.3, target=2200, ombro=0.03, junta=0.04)
    zz = lambda t: (C.braco_t(side, t).z - hz) / H
    C.pregas(o, [([(sx * 0.2, zz(0.12)), (sx * 0.9, zz(0.17)), (sx * 1.7, zz(0.14))], 0.011, 0.011), ([(sx * 0.4, zz(0.25)), (sx * 1.2, zz(0.27)), (sx * 2.1, zz(0.22))], 0.011, 0.011), ([(sx * 2.3, zz(0.12)), (sx * 2.9, zz(0.18)), (sx * 3.6, zz(0.16))], 0.011, 0.01)], POLO, eixo=(s.x, s.y))
    C.dobra(side, 0.285, 0.385, 0.0935, '#7f9d77', POLO_D, grossa=0.012, fase=sx)
    o = C.braco(side, (0.085, 0.076, 0.064, 0.05), nome='antebraco')
    o.data.materials.clear(); o.data.materials.append(m['antebraco'])
    c1, c2, c3 = s.lerp(e, 0.72) + Vector((0, -0.045 * H, 0)), s.lerp(e, 0.72) + Vector((0, 0.045 * H, 0)), e.lerp(h, 0.24) + Vector((sx * 0.02 * H, -0.02 * H, 0))
    relief(o, lambda p: H * (0.012 * math.exp(-((p - c1).length / (0.05 * H)) ** 2) + 0.008 * math.exp(-((p - c2).length / (0.05 * H)) ** 2) + 0.012 * math.exp(-((p - c3).length / (0.05 * H)) ** 2)))
    C.fatia(o, s.lerp(e, 0.6), Vector((0, 0, 1)))

# ================================================================ o TOPETE: lados rentes puxados para trás; em cima, a onda alta em fios corridos
CAB, CAB_L, CAB_D = '#141318', '#34343e', '#08080a'
C.hair_tools((180, 20))
low = lambda a: lk(abs(a), [(0, 44), (28, 43), (44, 35), (56, 19), (66, 6), (76, -4), (84, 6), (100, 8), (112, -8), (130, -28), (180, -37)])
C.calota(low, CAB, 0.012)
M, L_ = [], []
ALT = lambda lat: math.cos(min(90, abs(lat + 4) * 1.55) * D2R) ** 0.8          # 1 no meio, 0 na têmpora: o volume é só do alto
for k in range(23):  # a onda: nasce na testa, sobe, avança um dedo e corre para trás até a coroa
    lat = -50 + 100 * k / 22 + R_(-0.8, 0.8)
    v = ALT(lat)
    a0 = 44 - 0.2 * abs(lat)
    pts = [C.sag(lat, a0 + 2.5, -0.014), C.sag(lat * 1.02, a0 + 3.5, 0.016 + 0.055 * v), C.sag(lat, a0 + 15, 0.026 + 0.082 * v), C.sag(lat * 0.98, a0 + 38, 0.026 + 0.076 * v), C.sag(lat * 0.95, a0 + 68, 0.022 + 0.05 * v), C.sag(lat * 0.9, a0 + 98, 0.02 + 0.024 * v), C.sag(lat * 0.82, a0 + 124, 0.012)]
    (L_ if k % 4 == 1 else M).append(C.lock(pts, 0.0175 * R_(0.92, 1.12), 7, 0.62, r0=0.7, m=18, tip=0.25, full=0.85))
for k in range(17):  # atrás, assentado, descendo até a nuca
    lat = -58 + 116 * k / 16 + R_(-1, 1)
    f_ = 214 - 0.12 * abs(lat)
    (L_ if k % 5 == 2 else M).append(C.lock([C.sag(lat, 122, 0.024), C.sag(lat * 0.94, 150, 0.026), C.sag(lat * 0.84, 180, 0.02), C.sag(lat * 0.76, 202, 0.012), C.sag(lat * 0.72, f_, 0.003)], 0.0165 * R_(0.9, 1.1), 6, 0.5, r0=0.5, m=12, tip=0.2))
for q in (1, -1):  # os lados: rentes, penteados para trás por cima da orelha, em fios quase retos
    for i in range(7):
        e0 = 36 - 5.2 * i
        a0 = lk(e0, [(0, 72), (8, 65), (20, 56), (36, 47)])
        (L_ if i == 2 else M).append(C.lock([C.on(q * a0, e0, 0.004), C.on(q * (a0 + 14), e0 + 3, 0.0125), C.on(q * (a0 + 40), e0 - 1, 0.013), C.on(q * (a0 + 68), e0 - 9 - i, 0.013), C.on(q * (a0 + 92), max(e0 - 24 - i, -34), 0.007)], 0.0135, 6, 0.42, r0=0.5, m=13, tip=0.2))
    M.append(C.lock([C.on(q * 69, 8, 0.008), C.on(q * 72, -2, 0.008), C.on(q * 74, -13, 0.004)], 0.0125, 6, 0.32, r0=0.9, tip=0.35))  # a costeleta
C.cabelo(M, CAB, raiz=CAB_D, forte=1.1)
C.cabelo(L_, CAB_L, nome='cabeloL', raiz=CAB, forte=0.9)

# ================================================================ o BIGODE cheio e a mosca (as sobrancelhas são da textura)
F = []
for q in (1, -1):
    for e0, a1, e1, w, v in ((-18, 23, -28, 0.0125, 0.017), (-20.5, 25, -33, 0.0115, 0.0165), (-16.5, 15, -21.5, 0.0105, 0.0135)):
        F.append(C.lock([C.on(q * 0.6, e0, v * 0.8), C.on(q * a1 * 0.45, e0 - 1.0, v), C.on(q * a1 * 0.85, (e0 + e1) / 2 - 0.5, v * 0.8), C.on(q * a1, e1, 0.005)], w, 6, 0.6, r0=0.8, m=10, tip=0.1))
F.append(C.lock([C.on(0, -43, 0.004), C.on(0, -48, 0.01), C.on(0, -55, 0.008), C.on(0, -61, 0.004)], 0.013, 6, 0.6, r0=0.6, m=8, tip=0.12))
C.cabelo(F, '#17120f', nome='bigode', forte=1.0)
C.fim(OUT, {'shirt': 7000})
