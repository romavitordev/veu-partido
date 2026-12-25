"""
BALU (Antônio Pontevedra) — ex-agente veterano da Ordo Realitas — public/models/balu.glb (~1,90 m, grande e pesado)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Balu": a "Miniatura Antônio em Calamidade" e a
"Miniatura Balu em Combate":
  · o TOPETE preto enorme, penteado para trás com gel, mais alto que a testa; sobrancelhas e BIGODE grossos, a mosca no queixo;
  · sem a orelha DIREITA (a cicatriz em espiral está na textura do rosto);
  · polo VERDE-ACINZENTADA amassada, a gola enorme deitada, aberta em V com a carcela; as mangas enroladas no meio do bíceps;
    a barriga empurra o pano por cima do cinto;
  · jeans azul-acinzentado justo no tornozelo; sapatos marrons de cadarço; a fivela do Amuleto (textura).
O Machado Lancinante e o Machado Demônio continuam em código (weapons.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'balu.glb'
random.seed(1190)
PELE, POLO, POLO_L, POLO_D, JEANS, JEANS_L, SAPATO, SOLA, COURO, CAB, CAB_L = '#c8946e', '#7c9873', '#93ae88', '#54694f', '#5f7d8c', '#8aa6b2', '#5f3f28', '#2a1b11', '#4a3020', '#121116', '#30303a'
C = Corpo('balu', (1.06, 1.2, 1.05), PELE, POLO,
          [(-0.05, 0.178, 0.146), (0.03, 0.19, 0.166), (0.1, 0.2, 0.18), (0.2, 0.202, 0.176), (0.3, 0.205, 0.162), (0.4, 0.216, 0.155), (0.48, 0.212, 0.146), (0.555, 0.158, 0.118), (0.6, 0.106, 0.098), (0.62, 0.094, 0.09)],
          arm_r=(0.074, 0.065, 0.052), leg_r=(0.093, 0.072, 0.054), head_r=(0.137, 0.147, 0.158), peito=0.009, barriga=0.036, dobra=1.6, neck_r=0.076,
          mats=lambda: {'antebraco': material('arms_balu', '#ffffff', 0.8), 'fivela': material('amulet_balu', '#ffffff', 0.4, metal=0.6)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
C.amassa(C.shirt, POLO, amp=0.0105, per=0.085, puxa=0.85, fase=0.7, forte=1.5, zona=lambda x, z, a: 0.45 + 0.55 * smoothstep(0.35, 0.05, z) + 0.3 * smoothstep(0.7, 1.3, abs(a)))
C.vinco = 1.15
T0 = arvores(C.shirt)
C.tira_peca('ear-1')  # a orelha direita, arrancada pelo Titã de Sangue

# ================================================================ JEANS justo no tornozelo, cinto, a fivela do Amuleto, os SAPATOS
C.calca(JEANS, r=(0.112, 0.104, 0.083, 0.063), quadril=(0.192, 0.158, 0.12), barra=0.92, embola=0.9, dobras=1.35, joelho=lambda side: (lambda p, k=sk['k' + side]: lin(JEANS).lerp(lin('#86a4b2'), 0.8 * math.exp(-((p - k + Vector((0, 0.06 * H, -0.03 * H))).length / (0.1 * H)) ** 2))))
C.calcado(SAPATO, SOLA, cano=0.02, r_cano=0.055, cadarco='#241810', biqueira='#6f4c31', boca='#4c3220', larg=1.04, alto_sola=0.028)
C.cinto('cinto', 0.004, 0.042, COURO, off=0.012)
TC = arvores(C.part('cinto'))
g = [[C.sup(TC, 0.24 * (u / 6 - 0.5), 0.004 + 0.05 * (0.5 - v / 4), 0.006 + 0.003 * math.sin(math.pi * u / 6)) for u in range(7)] for v in range(5)]
b.add('fivela', shell_grid(g, 0.006 * H), m['fivela'], region='body', subdiv=0, weight_fn=C.WT)
for side in ('L', 'R'):  # os bolsos e a costura lateral do jeans
    s = 1 if side == 'L' else -1
    T = arvores(C.quadril, *C.calcas.values())
    C.vc('bolso' + side, rod([C.sup(T, s * (0.42 + 0.6 * i / 10), -0.02 - 0.075 * (i / 10) ** 2.2, 0.002) for i in range(11)], 0.003 * H, 5), '#48616e', 'pano', C.WT)

# ================================================================ a POLO: a barriga por cima do cinto, o decote em V, a carcela e a gola enorme
rows = []
TS = arvores(C.shirt, C.quadril, C.part('cinto'))
for z, k, o_ in ((0.19, 1.0, -0.016), (0.15, 1.0, -0.006), (0.11, 1.0, 0.006), (0.07, 1.0, 0.013), (0.03, 1.0, 0.016), (0.008, 0.99, 0.013), (0.0, 0.965, 0.004), (0.012, 0.94, -0.004)):
    r = []
    for i in range(97):
        a = math.pi + i / 96 * TAU
        c = P(0, 0, z)
        R = max((C.sup(TS, a, zz, 0.0) - P(0, 0, zz)).length for zz in ((0.1, 0.07, 0.02, 0.0) if z < 0.1 else (z, z - 0.03)))
        r.append(c + D(a) * (R * k + (o_ + 0.0055 * smoothstep(0.15, 0.06, z) * math.sin(a * 9 + 1.7 * math.sin(a * 2))) * H) - UP * (0.012 * max(0, math.cos(a)) - 0.004 * math.sin(a * 5)) * H)
    rows.append(r)
SOB = lambda p: lin('#5f7857').lerp(lin('#6f8a66'), smoothstep(0.12, 0.03, (p.z - hz) / H))
C.pinta(C.solda(C.vc('sobra', shell_grid(rows, 0.006 * H), POLO, 'pano', C.WT)), SOB, 1.6)
abre = lambda z: lk(z, [(0.4, 0.02), (0.44, 0.1), (0.5, 0.27), (0.56, 0.52), (0.6, 0.8), (0.63, 0.95)])
C.decote(abre, 0.4, 0.602, off=0.003)
for q in (1, -1):  # a borda do V e a carcela
    C.vc(f'vborda{q}', rod([C.sup(T0, q * abre(z), z, 0.008) for z in [0.4 + 0.2 * i / 12 for i in range(13)]], 0.0075 * H, 6), POLO_L, 'pano', C.WC)
g = [[C.sup(T0, 0.13 * (u / 4 - 0.5) + 0.02, 0.425 - 0.1 * v / 6, 0.006) for u in range(5)] for v in range(7)]
C.vc('carcela', shell_grid(g, 0.006 * H), POLO_L, 'pano', C.WC)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(T0, 0.02, z, 0.012)), (0.008 * H, 0.005 * H, 0.008 * H), 10, 5) for z in (0.4, 0.352)]), '#dfe2d2', 'metal', C.WC)
for q in (1, -1):  # a gola: duas abas grandes, em ponta, deitadas no peito
    g = []
    for i in range(15):
        t = i / 14                                         # de trás do pescoço até a ponta da frente
        a = q * (math.pi - (math.pi - 0.5) * t)
        larg = 0.055 + 0.1 * smoothstep(0.35, 1.0, t)
        z0 = 0.645 - 0.075 * smoothstep(0.45, 1.0, t)
        r0 = 0.108 + 0.016 * smoothstep(0.5, 1.0, t)
        row = []
        for j in range(6):
            v = j / 5
            z = z0 + 0.018 * math.sin(math.pi * min(1, v * 1.6)) * (1 - v) - larg * v
            aa = a + q * 0.42 * v * smoothstep(0.6, 1.0, t)      # a ponta abre para o ombro
            pt = P(math.sin(a) * (r0 + 0.02 * v), -math.cos(a) * (r0 + 0.012 * v), z)
            if z < 0.6:
                s_ = C.sup(T0, aa, z, 0.013 + 0.006 * (1 - v))
                k = smoothstep(0.6, 0.55, z)
                pt = pt.lerp(s_, k)
            row.append(pt)
        g.append(row)
    C.vc(f'gola{q}', shell_grid(g if q < 0 else [r[::-1] for r in g], 0.009 * H), POLO_L, 'pano', C.WC, sub=1, forte=0.9)
    C.vc(f'golaF{q}', rod([r[-1] for r in g], 0.0042 * H, 5), POLO_D, 'pano', C.WC)
C.gola('golaPe', POLO_D, None, [(0.585, 0.118, 0.112, 0.05), (0.62, 0.106, 0.104, 0.05), (0.65, 0.101, 0.1, 0.055)], a0=0.85, thick=0.007)

# as MANGAS enroladas no meio do bíceps e os antebraços fortes
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    C.manga(side, POLO, ate=0.33, r=(0.084, 0.09, 0.09, 0.088), dobras=1.9, target=2600, ombro=0.024, junta=0.04)
    ring = lambda t, r, f=0.0: [s.lerp(e, t * 2) + D(q / 28 * TAU) * r * H + UP * 0.007 * H * math.sin(q / 28 * TAU * 2 + f) for q in range(29)]
    for i, (t, r) in enumerate(((0.33, 0.094), (0.378, 0.097), (0.422, 0.0935))):
        C.vc(f'dobraM{side}{i}', shell_grid([ring(t - 0.028, r - 0.01, i), ring(t - 0.022, r, i), ring(t + 0.018, r + 0.001, i), ring(t + 0.026, r - 0.005, i), ring(t + 0.028, r - 0.022, i)], 0.008 * H), POLO_L if i % 2 == 0 else '#718c69', 'pano', arma(side), forte=1.3)
    o = C.braco(side, (0.085, 0.076, 0.064, 0.05), nome='antebraco')
    o.data.materials.clear(); o.data.materials.append(m['antebraco'])
    c1, c2, c3 = s.lerp(e, 0.72) + Vector((0, -0.045 * H, 0)), s.lerp(e, 0.72) + Vector((0, 0.045 * H, 0)), e.lerp(h, 0.24) + Vector(((1 if side == 'L' else -1) * 0.02 * H, -0.02 * H, 0))
    relief(o, lambda p, c1=c1, c2=c2, c3=c3: H * (0.014 * math.exp(-((p - c1).length / (0.05 * H)) ** 2) + 0.01 * math.exp(-((p - c2).length / (0.05 * H)) ** 2) + 0.013 * math.exp(-((p - c3).length / (0.05 * H)) ** 2)))
    C.fatia(o, s.lerp(e, 0.6), Vector((0, 0, 1)))

# ================================================================ o TOPETE: mechas grossas com gel, da testa por cima até a nuca
C.hair_tools((180, 20))
low = lambda a: lk(abs(a), [(0, 45), (30, 44), (46, 36), (58, 20), (70, 8), (90, 4), (106, -8), (126, -26), (180, -36)])
C.calota(low, CAB, 0.02)
M = []
VOL = lambda lat: 0.6 + 0.4 * math.cos(min(90, abs(lat) * 1.5) * D2R)
for k in range(17):  # a onda da frente: sobe reta da testa, avança e vira para trás
    lat = -48 + 96 * k / 16 + random.uniform(-1, 1)
    v = VOL(lat)
    a0 = 43 - 0.17 * abs(lat)
    M.append(C.lock([C.sag(lat, a0, 0.012), C.sag(lat * 1.03, a0 + 7, 0.06 * v), C.sag(lat, a0 + 21, 0.096 * v), C.sag(lat * 0.98, a0 + 44, 0.1 * v), C.sag(lat * 0.95, a0 + 72, 0.07 * v), C.sag(lat * 0.92, a0 + 92, 0.045 * v)], 0.0205 * random.uniform(0.9, 1.1), 7, 0.55, r0=0.7, m=14, tip=0.08, full=0.7))
for k in range(16):  # o meio
    lat = -52 + 104 * k / 15 + random.uniform(-1.5, 1.5)
    v = VOL(lat)
    M.append(C.lock([C.sag(lat, 78, 0.06 * v), C.sag(lat, 100, 0.078 * v), C.sag(lat * 0.96, 128, 0.058 * v), C.sag(lat * 0.9, 156, 0.036 * v), C.sag(lat * 0.84, 178, 0.02)], 0.0205 * random.uniform(0.9, 1.1), 7, 0.5, r0=0.6, tip=0.06, full=0.7))
for k in range(15):  # atrás, assentado, até a nuca
    lat = -56 + 112 * k / 14 + random.uniform(-1.5, 1.5)
    fim = 180 - low(180 - abs(lat) * 0.5) - 0.12 * abs(lat)
    M.append(C.lock([C.sag(lat, 138, 0.034), C.sag(lat * 0.95, 160, 0.034), C.sag(lat * 0.86, 184, 0.024), C.sag(lat * 0.78, fim - 10, 0.014), C.sag(lat * 0.74, fim + 2, 0.004)], 0.0185 * random.uniform(0.9, 1.1), 6, 0.48, r0=0.55, tip=0.05, full=0.65))
for q in (1, -1):  # os lados, puxados para trás por cima da orelha
    for i, (e0, e1, e2, vol) in enumerate(((36, 30, 6, 0.03), (28, 22, -4, 0.027), (20, 14, -14, 0.022), (12, 7, -23, 0.016))):
        for j in range(3):
            a0 = 56 + 26 * j
            M.append(C.lock([C.on(q * a0, max(low(a0) + 1, e0 - 2 * j), 0.008), C.on(q * (a0 + 14), e1 + 2 - 4 * j, vol), C.on(q * (a0 + 34), (e1 + e2) / 2 + 4 - 4 * j, vol * 0.95), C.on(q * (a0 + 54), max(e2 - 3 * j, low(min(179, a0 + 54)) - 1), 0.008)], 0.0165, 6, 0.48, r0=0.55, tip=0.05, full=0.65))
random.shuffle(M)
for i, t_ in enumerate((CAB, '#1c1c24', CAB_L)):  # o brilho do gel: um terço das mechas mais claro
    C.cabelo(M[i::3], t_, nome=f'cabelo{i}', raiz='#0a0a0d', forte=1.4)

# ================================================================ o BIGODE grosso, a mosca e as sobrancelhas
F = []
for q in (1, -1):
    for e0, a1, e1, w, v in ((-18, 25, -29, 0.0135, 0.02), (-20, 28, -35, 0.013, 0.019), (-22.5, 21, -30, 0.012, 0.0175), (-17, 17, -23, 0.0115, 0.015), (-24, 12, -28, 0.01, 0.014)):
        F.append(C.lock([C.on(q * 0.8, e0, v * 0.75), C.on(q * a1 * 0.45, e0 - 1.0, v), C.on(q * a1 * 0.85, (e0 + e1) / 2 - 0.5, v * 0.85), C.on(q * a1, e1, 0.007)], w, 6, 0.65, r0=0.8, m=9, tip=0.12))
for k in range(5):
    a = -6 + 3 * k
    F.append(C.lock([C.on(a, -44, 0.006), C.on(a * 0.9, -49, 0.013), C.on(a * 0.5, -56, 0.01)], 0.0085, 5, 0.6, r0=0.7, m=7, tip=0.12))
for q in (1, -1):
    for j in range(5):
        a = 9 + 5.2 * j
        F.append(C.lock([C.on(q * a, 12.5 + 1.3 * min(j, 3) - (2.5 if j == 4 else 0), 0.004), C.on(q * (a + 4), 14.5 + 1.3 * min(j, 3) - (3 if j == 4 else 0), 0.011), C.on(q * (a + 9), 14 + 1.2 * min(j, 3) - (6 if j >= 3 else 0), 0.004)], 0.0082, 5, 0.6, r0=0.7, m=7, tip=0.12))
C.cabelo(F, '#17120f', nome='bigode', forte=1.0)
C.fim(OUT, {'shirt': 7000, 'sobra': 2600, 'gola1': 1200, 'gola-1': 1200})
