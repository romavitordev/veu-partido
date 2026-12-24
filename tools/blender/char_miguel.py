"""
MIGUEL CARIAD, 30 anos — public/models/miguel.glb (Equipe Kelvin, antes de Santo Berço; ~1,95 m, ex-fisiculturista)
Pelas artes da wiki (a dele e a da Equipe Kelvin no Livro de Regras, a foto da equipe, a miniatura):
  · cabelo preto curto, os lados rentes, o topo em mechas pontudas varridas para cima e para o lado; queixo quadrado;
  · jaqueta preta-esverdeada ABERTA, curta, de gola alta, bolsos de aba no peito, a barra franzida;
  · as mangas emboladas no cotovelo; no antebraço DIREITO a tatuagem tribal da equipe;
  · camiseta cinza-esverdeada de gola canoa, justa no peito; calça escura larga com costura, sapato preto.
O MACHADO e a Magnum são de código (models/miguelProps.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'miguel.glb'
random.seed(1990)
PELE, CAMISA, JAQ, JAQ_L, JAQ_D, CALCA, PRETO, ACO = '#cf9f80', '#5c625a', '#2a2d29', '#3b3f39', '#1c1e1c', '#282a28', '#1b1b1d', '#7c8086'
C = Corpo('miguel', (1.08, 1.15, 1.07), PELE, CAMISA,
          [(-0.06, 0.172, 0.13), (0.03, 0.166, 0.127), (0.13, 0.166, 0.126), (0.27, 0.192, 0.14), (0.39, 0.218, 0.153), (0.47, 0.216, 0.144), (0.555, 0.158, 0.114), (0.6, 0.1, 0.09), (0.615, 0.088, 0.082)],
          arm_r=(0.07, 0.061, 0.047), leg_r=(0.092, 0.074, 0.057), head_r=(0.133, 0.145, 0.157), peito=0.018, neck_r=0.07)
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
relief(C.shirt, lambda p: 0.0055 * H * (ridge((p.z - hz) / H * 11 - abs(p.x) / H * 9 + n3(p, 6) * 1.6, 2) - 0.45) * smoothstep(0.5, 0.2, (p.z - hz) / H))
decote = lambda x: 0.545 + 1.0 * x * x * 6
C.pinta(C.shirt, CAMISA, 1.4)
T0 = arvores(C.shirt)
C.decote(lambda z: lk(z, [(0.54, 0.0), (0.552, 0.3), (0.575, 0.62), (0.59, 0.8)]), z0=0.542, z1=0.592, off=0.003)
C.vc('golaC', rod([C.sup(T0, a, decote(math.sin(a) * 0.15), 0.0025) for a in [-0.85 + 1.7 * i / 24 for i in range(25)]], 0.0062 * H, 6), '#4a504a', 'pano', C.WC)

# ================================================================ CALÇA larga com a costura, o cinto, os SAPATOS
C.calca(CALCA, r=(0.11, 0.108, 0.094, 0.086), quadril=(0.196, 0.15, 0.118), barra=0.9, embola=1.3, dobras=1.25)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, l, k = arvores(C.calcas[side]), sk['l' + side], sk['k' + side]
    wf = lambda p, g='leg' + side: auto_weights(sk, p, g)
    zl, zk, zf = (l.z - hz) / H, (k.z - hz) / H, (sk['foot' + side].z - hz) / H
    pts = [C.sup(T, s * 0.42, z, 0.0025, ((l.x * (z - zk) + k.x * (zl - z)) / (zl - zk) if z > zk else k.x, k.y)) for z in [zl - 0.09 - (zl - 0.09 - zf - 0.07) * i / 14 for i in range(15)]]
    C.vc('vinco' + side, rod(pts, 0.0032 * H, 5), JAQ_D, 'pano', wf)
C.calcado(PRETO, '#121214', cano=0.05, cadarco='#4b4c4e', r_cano=0.06, boca='#26272a', larg=1.06, alto_sola=0.026)
C.cinto('cinto', 0.02, 0.036, '#191a1a', off=0.009)
TC = arvores(C.part('cinto'), C.quadril, *C.calcas.values())
C.vc('fivela', gira(C.bloco(0.05, 0.018, 0.036), 0, C.sup(TC, 0, 0.02, 0.008)), ACO, 'metal', C.WT)

# ================================================================ JAQUETA curta e aberta
C.coat(0, 0, [(0.04, 0.4), (0.2, 0.46), (0.36, 0.4), (0.5, 0.46), (0.6, 0.56)], m['pano'], m['pano'], lap=0.4, thick=0.013, fim=0.035, mangas=False, solto=0.006, folds=1.35)
C.pinta(C.coat_obj, JAQ, 1.35)
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), JAQ_D)
TJ = arvores(C.coat_obj)
# a gola: em pé atrás do pescoço, aberta e pontuda na frente
C.gola('gola', JAQ, JAQ_L, [(0.585, 0.132, 0.124, 0.05), (0.64, 0.116, 0.112, 0.03), (0.725, 0.128, 0.126, 0.02), (0.742, 0.142, 0.138, 0.02), (0.69, 0.152, 0.148, 0.05), (0.63, 0.158, 0.152, 0.075)], a0=0.5)
barra = [[C.sup(TJ, a, z, o) for a in [0.42 + (TAU - 0.84) * i / 60 for i in range(61)]] for z, o in ((0.095, 0.002), (0.088, 0.011), (0.045, 0.012), (0.036, 0.003))]
C.vc('barraJ', shell_grid(barra, 0.006 * H), JAQ_D, 'pano', C.WT, forte=1.3)
for q in (1, -1):
    g = [[C.sup(TJ, q * (0.47 + 0.36 * u * (1 - 0.35 * v)), 0.565 - 0.135 * v - 0.02 * (1 - u), 0.012) for u in (0, 0.5, 1)] for v in (0, 0.33, 0.67, 1)]  # a ponta deitada da gola
    C.vc(f'lapela{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.008 * H), JAQ_L, 'pano', C.WC)
    g = [[C.sup(TJ, q * 0.9 + (u / 6 - 0.5) * 0.5, 0.4 - (0.028 + 0.014 * (1 - abs(u - 3) / 3)) * j / 3, 0.007) for u in range(7)] for j in range(4)]  # a aba do bolso
    C.vc(f'aba{q}', shell_grid(g, 0.007 * H), JAQ_L, 'pano', C.WC)
    C.vc(f'abaB{q}', ellipsoid(tuple(C.sup(TJ, q * 0.9, 0.369, 0.013)), (0.0068 * H,) * 3, 7, 5), ACO, 'metal', C.WC)
    g = [[C.sup(TJ, q * 0.9 + (u / 6 - 0.5) * 0.46, 0.385 - 0.115 * j / 4, 0.0035) for u in range(7)] for j in range(5)]
    C.vc(f'bolso{q}', shell_grid(g, 0.005 * H), JAQ, 'pano', C.WC)
    for a in (0.62, 1.22):  # as costuras compridas do peito até a barra
        C.vc(f'cost{q}{a}', rod([C.sup(TJ, q * a, z, 0.0015) for z in [0.25 - 0.15 * i / 8 for i in range(9)]], 0.0028 * H, 5), JAQ_D, 'pano', C.WC)

# ================================================================ MANGAS emboladas no cotovelo
for side in ('L', 'R'):
    C.manga(side, JAQ, ate=0.57, r=(0.094, 0.09, 0.083, 0.086), dobras=1.4, target=2000)
    e, h = sk['e' + side], sk['hand' + side]
    wr = lambda p, g='arm' + side: auto_weights(sk, p, g)
    for i, (t, r, w) in enumerate(((0.02, 0.083, 0.02), (0.1, 0.081, 0.021), (0.18, 0.074, 0.016))):
        q0 = e.lerp(h, t)
        C.vc(f'embola{side}{i}', rod([q0 + D(a) * (r + 0.005 * math.sin(a * 3 + i * 2)) * H + UP * 0.008 * H * math.sin(a * 2 + i) for a in [q / 24 * TAU for q in range(25)]], w * H, 7, caps=False), JAQ_L if i == 1 else JAQ, 'pano', wr, forte=1.2)

# ================================================================ TATUAGEM tribal no antebraço DIREITO: lâminas largas, a argola do punho
e, h = sk['eR'], sk['handR']
wr = lambda p: auto_weights(sk, p, 'armR')
TA = arvores(C.part('armR'))


def pele(t, a, off=0.0012):
    q = e.lerp(h, t)
    return C.sup(TA, a, (q.z - hz) / H, off, (q.x, q.y), 0.2)


def lamina(t0, t1, a0, a1, larg, curva=0.0):
    pts, rr = [], []
    for i in range(15):
        u = i / 14
        pts.append(pele(t0 + (t1 - t0) * u, a0 + (a1 - a0) * u + curva * math.sin(u * math.pi)))
        rr.append(larg * H * lk(u, [(0, 0.1), (0.3, 1.0), (0.6, 0.85), (1, 0.04)]))
    return rod(pts, rr, 6, flat=(outward((e.x, e.y)), 0.15))


tat = []
for k in range(3):
    a = k * TAU / 3 - 0.5
    tat += [lamina(0.24, 0.86, a, a + 1.3, 0.021, 0.4), lamina(0.56, 0.26, a + 1.1, a + 1.8, 0.014, -0.25), lamina(0.6, 0.84, a + 1.05, a + 0.3, 0.012, -0.2)]
tat.append(rod([pele(0.87 + 0.012 * math.sin(3 * a), a) for a in [i / 24 * TAU for i in range(25)]], 0.0105 * H, 6, caps=False, flat=(outward((h.x, h.y)), 0.2)))
C.vc('tatuagem', merge(*tat), '#151417', 'pano', wr, var=0.0, forte=0.0)

# ================================================================ CABELO: lados rentes, o topo em pontas varridas para cima
C.hair_tools((172, 46))
lado = lambda a: abs((a + 180) % 360 - 180)
topo = lambda a: lk(lado(a), [(0, 47), (26, 45), (46, 39), (62, 32), (90, 29), (135, 24), (180, 16)])
C.calota(lambda a: lk(lado(a), [(0, 47), (26, 45), (46, 35), (58, 16), (70, 4), (84, 6), (102, 4), (116, -12), (140, -30), (180, -36)]), PRETO, 0.007)


def degrade(p):
    d = (p - hc).normalized()
    a, el = math.degrees(math.atan2(d.x, -d.y)), math.degrees(math.asin(max(-1, min(1, d.z))))
    return lin('#4a3a33').lerp(lin('#141416'), 0.35 + 0.65 * smoothstep(topo(a) - 42, topo(a) - 4, el))


C.pinta(C.part('hair_cap'), degrade, 0.4, 0.1)
F = []


def ponta(a, el, sobe, r, comp, vira):
    """mecha de ponta: nasce no couro em (a, el), levanta e vira para o lado `vira` (graus) e para trás"""
    d = C.dir(a, el)
    p0 = C.at(d, 0.0)
    fora = (d * 0.55 + UP * sobe).normalized()
    lado_ = Vector((math.sin(vira * D2R), math.cos(vira * D2R) * 0.35, 0.0))
    p1 = p0 + fora * comp * 0.45 * H
    p2 = p1 + (fora * 0.75 + lado_ * 0.55).normalized() * comp * 0.4 * H
    p3 = p2 + (fora * 0.35 + lado_ * 0.95).normalized() * comp * 0.38 * H
    n = 9
    F.append(rod([catmull([p0, p1, p2, p3], i / n) for i in range(n + 1)], [r * lk(i / n, [(0, 0.75), (0.25, 1.0), (0.55, 0.7), (1, 0.02)]) * H for i in range(n + 1)], 6, flat=(C.fan, 0.6)))


# fileiras da testa para trás: a da frente é a mais alta, tudo penteado para a esquerda dele
for linha, (el0, comp, r) in enumerate(((1, 0.128, 0.0165), (9, 0.13, 0.0165), (19, 0.118, 0.016), (31, 0.1, 0.0155))):
    for a in range(-62 + 4 * linha, 63 - 4 * linha, 10):
        a_ = a + (5 if linha % 2 else 0) + random.uniform(-2.5, 2.5)
        borda = abs(a_) / 62
        ponta(a_, topo(a_) + el0, 0.95 - 0.25 * borda, r * random.uniform(0.85, 1.15), comp * (1 - 0.35 * borda) * random.uniform(0.82, 1.2), 62 + random.uniform(-16, 16))
for a in range(75, 290, 11):  # o topo de trás, mais curto e deitado
    for e_, c_ in ((4, 0.05), (18, 0.058), (32, 0.062)):
        a_ = a + random.uniform(-4, 4)
        ponta(a_, topo(a_) + e_, 0.5, 0.015 * random.uniform(0.85, 1.15), 1.35 * c_ * random.uniform(0.85, 1.2), 62 + random.uniform(-25, 25))
C.cabelo(F, '#26282a', raiz='#0e0f11', forte=1.3)
C.fim(OUT)
