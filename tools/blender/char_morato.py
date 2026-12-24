"""
MORATO VERTALER — public/models/morato.glb (Os Cinco, o líder)
REFEITO na v7.16 pelas artes da wiki (a miniatura, a miniatura em combate, o busto e a arte conceitual), sobre corpo_lib.py:
  · DREADS presos num COQUE no alto; os da frente se abrem numa risca e caem até a maçã do rosto, por cima da FAIXA;
  · a faixa vermelha com o nó no lado ESQUERDO e as duas pontas compridas até o peito;
  · jaqueta preta-azulada CURTA e aberta, gola larga dobrada, bolsos bege, dragonas e punhos VERMELHOS;
  · camisa cinza-esverdeada de gola, a plaquinha militar, as alças bege da mochila;
  · o cinto com duas fileiras de bolsas marrons, o emblema dourado, o pano xadrez no lado direito;
  · calça camuflada com a joelheira bege e as caveirinhas, luva preta só na ESQUERDA, tênis preto de biqueira branca.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'morato.glb'
random.seed(707)
JAQ, JAQ_L, VERM, BEGE, COURO, COURO_D, OURO, ACO = '#2b3037', '#474e58', '#a8242a', '#a08a62', '#6d4a34', '#432d20', '#c9973a', '#9aa0a8'
CAM = '#6a7060'

C = Corpo('morato', (1.02, 1.05, 1.02), '#5a3a28', CAM,
          [(0.0, 0.168, 0.128), (0.07, 0.163, 0.124), (0.17, 0.168, 0.126), (0.3, 0.192, 0.14), (0.4, 0.208, 0.146), (0.48, 0.206, 0.138), (0.56, 0.15, 0.112), (0.605, 0.09, 0.084), (0.63, 0.078, 0.074)],
          arm_r=(0.058, 0.049, 0.041), leg_r=(0.086, 0.07, 0.054), maos={'L': 'luva'}, mats=lambda: {'luva': material('glove_morato', '#1c1c20', 0.6), 'camo': material('camo_morato', '#ffffff', 0.9)})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P

# ================================================================ CALÇA camuflada (a cor em manchas, por vértice)
def camo(p):
    k = n3(p, 13 / H) + 0.5 * n3(p + Vector((3, 1, 7)), 27 / H)
    return '#33352a' if k > 0.42 else '#747860' if k < -0.36 else '#4a4436' if k > 0.2 else '#5b5f4c'


C.calca(camo, r=(0.104, 0.1, 0.088, 0.08), quadril=(0.187, 0.142, 0.115), barra=0.74, embola=1.2)
C.calcado('#232327', '#dcd8cc', cano=0.07, biqueira='#dcd8cc', cadarco='#e8e4da', r_cano=0.056, boca='#c9c4b6')
# joelheiras: placa bege acolchoada (esquerda, até a coxa), a caveirinha nas duas
for side in ('L', 'R'):
    k = sk['k' + side]
    T = arvores(C.calcas[side])
    wk = lambda p, r='leg' + side: auto_weights(sk, p, r)
    zk = (k.z - hz) / H
    for i, z in enumerate((0.13, 0.085, 0.04) if side == 'L' else (-0.035, -0.075)):
        g = [[C.sup(T, a, zk + z + dz, 0.012 + 0.008 * math.sin(math.pi * j / 4), (k.x, k.y)) for a in [(0.2 if side == 'L' else -0.2) + (q / 8 - 0.5) * 2.3 for q in range(9)]] for j, dz in enumerate((0.02, 0.01, 0, -0.01, -0.02))]
        C.vc(f'placa{side}{i}', shell_grid(g, 0.008 * H), BEGE if side == 'L' else COURO, 'couro', wk, var=0.15)
    c = C.sup(T, 0, zk + 0.0, 0.012, (k.x, k.y))
    C.vc('caveira' + side, merge(ellipsoid(tuple(c), (0.03 * H, 0.016 * H, 0.029 * H), 12, 8), ellipsoid(tuple(c - UP * 0.025 * H), (0.017 * H, 0.012 * H, 0.015 * H), 10, 6)), '#d8d4c4', 'couro', wk)
    C.vc('caveiraO' + side, merge(*[ellipsoid(tuple(c + Vector((x * H, -0.014 * H, -0.002 * H))), (0.0085 * H, 0.006 * H, 0.01 * H), 8, 6) for x in (-0.012, 0.012)]), '#1a1a1c', 'couro', wk)
    C.anel_osso(f'correia{side}', side, 0.66, 0.005, 0.011, COURO_D, 'leg', objs=T)

# ================================================================ JAQUETA curta aberta, gola larga, dragonas
T0 = arvores(C.shirt)
C.coat(0, 0, [(0.08, 0.62), (0.3, 0.55), (0.46, 0.44), (0.58, 0.5)], m['pano'], m['pano'], lap=0.62, thick=0.012, fim=0.085, mangas=False, solto=0.004, folds=1.25)
C.pinta(C.coat_obj, JAQ, 1.2)
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), JAQ_L)
for side in ('L', 'R'):
    C.manga(side, JAQ, ate=0.86, r=(0.073, 0.074, 0.071, 0.064), punho=VERM, dobras=1.15)
    e, h = sk['e' + side], sk['hand' + side]
    wf = lambda p, r='arm' + side: auto_weights(sk, p, r)
    # o punho vermelho virado
    c = [[e.lerp(h, t) + D(q / 22 * TAU) * r * H for q in range(23)] for t, r in ((0.58, 0.07), (0.62, 0.077), (0.74, 0.074), (0.78, 0.068), (0.76, 0.058))]
    C.vc('punho' + side, shell_grid(c[::-1], 0.007 * H), VERM, 'pano', wf, sub=1)
    # o bolso bege na manga, com o debrum vermelho
    sx = 1 if side == 'L' else -1
    TM = arvores(C.part('manga' + side))
    s = sk['s' + side]
    for nome, z0, z1, cor in (('bm', -0.17, -0.1, JAQ_L), ('bmT', -0.115, -0.085, BEGE)):
        g = [[C.sup(TM, sx * 1.15 + (q / 6 - 0.5) * 1.0, (s.z - hz) / H + z1 + (z0 - z1) * j / 4, 0.007 if nome == 'bm' else 0.013, (s.x, s.y)) for q in range(7)] for j in range(5)]
        C.vc(nome + side, shell_grid(g, 0.006 * H), cor, 'pano', wf)
    # DRAGONA vermelha no alto do ombro
    pts = [Vector((sx * x * H, 0.004 * H, 0)) for x in (0.13, 0.17, 0.21, 0.25)]
    TJ = arvores(C.coat_obj, C.part('manga' + side))
    pts = [max((h_[0] for h_ in (t.ray_cast(q + UP * 2 * H, -UP) for t in TJ) if h_[0] is not None), key=lambda v: v.z) + UP * 0.006 * H for q in pts]
    ws = lambda p, s_='s' + side: {s_: 0.45, 'chest': 0.55}
    C.vc('dragona' + side, rod([catmull(pts, i / 8) for i in range(9)], [r * H for r in (0.016, 0.024, 0.025, 0.026, 0.027, 0.028, 0.028, 0.027, 0.02)], 8, flat=(lambda p: UP, 0.25)), VERM, 'pano', ws)
    C.vc('dragonaB' + side, ellipsoid(tuple(pts[0] + UP * 0.007 * H), (0.008 * H,) * 3, 8, 6), OURO, 'metal', ws)
TJ = arvores(C.coat_obj)
# bolsos do peito com a aba bege
for s in (1, -1):
    for nome, z0, z1, cor, off in (('bolso', 0.27, 0.36, JAQ_L, 0.004), ('aba', 0.335, 0.375, BEGE, 0.011)):
        g = [[C.sup(TJ, s * 0.86 + (q / 6 - 0.5) * 0.44, z1 + (z0 - z1) * j / 4, off) for q in range(7)] for j in range(5)]
        C.vc(f'{nome}{s}', shell_grid(g, 0.006 * H), cor, 'pano', C.WC)
    C.vc(f'fitaV{s}', rod([C.sup(TJ, s * 0.7, z, 0.012) for z in (0.37, 0.32, 0.26)], 0.008 * H, 6), VERM, 'pano', C.WC)
# a GOLA larga dobrada, em pé atrás do pescoço e deitada no peito
rows = []
for z, rx, ry, cai in ((0.61, 0.112, 0.104, 0.045), (0.69, 0.084, 0.086, 0.04), (0.718, 0.092, 0.096, 0.04), (0.69, 0.14, 0.134, 0.06), (0.625, 0.186, 0.176, 0.105)):
    rows.append([Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + (z - cai * max(0, math.cos(a))) * H)) for a in [0.52 + (TAU - 1.04) * i / 36 for i in range(37)]])
C.vc('golaJ', shell_grid(rows, 0.01 * H), JAQ, 'pano', C.WT, sub=1)
C.vc('golaJB', rod(rows[-1], 0.0055 * H, 6), JAQ_L, 'pano', C.WT)
# a GOLA da camisa, a carcela e os botões; a plaquinha
for s in (1, -1):
    g = [[C.sup(T0, s * a, 0.592 - 0.02 * math.cos(a) - w * t, 0.006 + 0.01 * math.sin(math.pi * t)) for t in (0, 0.25, 0.5, 0.75, 1)] for a, w in ((0.06, 0.085), (0.2, 0.09), (0.45, 0.06), (0.8, 0.04), (1.3, 0.03))]
    C.vc(f'gola{s}', shell_grid(g if s > 0 else [r[::-1] for r in g], 0.007 * H), '#7a8070', 'pano', C.WC, sub=1)
C.vc('carcela', rod([C.sup(T0, 0, z, 0.002) for z in (0.55, 0.45, 0.35, 0.25, 0.15, 0.09)], 0.014 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.3)), '#7a8070', 'pano', C.WC)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(T0, 0, z, 0.007)), (0.0065 * H, 0.004 * H, 0.0065 * H), 8, 6) for z in (0.5, 0.4, 0.3, 0.2)]), '#c8c2a8', 'metal', C.WC)
colar = [C.sup(T0, a, z, 0.009) for a, z in ((-0.75, 0.58), (-0.45, 0.5), (-0.18, 0.43), (0, 0.405), (0.18, 0.43), (0.45, 0.5), (0.75, 0.58))]
C.vc('corrente', elos([catmull(colar, i / 40) for i in range(41)], 0.034, 0.0034), ACO, 'metal', C.WC)
q = colar[3]
C.vc('placa', merge(*[box(tuple(q + Vector((x * H, -0.005 * H, (-0.026 - dz) * H))), (0.02 * H, 0.005 * H, 0.036 * H), bevel=0.003) for x, dz in ((-0.006, 0), (0.008, 0.008))]), ACO, 'metal', C.WC)

# ================================================================ CINTO e as bolsas, o emblema, o xadrez
C.cinto('cinto', 0.045, 0.05, COURO_D, off=0.01)
TC = arvores(C.part('cinto'))
for i, (a, z, w, h, d) in enumerate(((-0.5, 0.052, 0.082, 0.1, 0.05), (-0.98, 0.05, 0.08, 0.1, 0.05), (-0.02, 0.055, 0.07, 0.085, 0.045), (1.02, 0.05, 0.082, 0.1, 0.05), (1.62, 0.045, 0.08, 0.095, 0.046), (2.5, 0.045, 0.1, 0.09, 0.04), (-1.7, 0.04, 0.085, 0.11, 0.05), (-2.6, 0.045, 0.1, 0.09, 0.04))):
    C.bolsa(f'bolsa{i}', a, C.sup(TC, a, z), w, h, d, COURO, COURO_D if i % 2 else '#7d573e', BEGE if i % 2 else None)
c = C.sup(TC, 0.48, 0.05, 0.012)
C.vc('emblema', merge(ellipsoid(tuple(c), (0.024 * H, 0.012 * H, 0.026 * H), 12, 8), *[ellipsoid(tuple(c + Vector((math.sin(t) * 0.024 * H, -0.002 * H, math.cos(t) * 0.026 * H))), (0.008 * H,) * 3, 6, 5) for t in [i / 6 * TAU for i in range(6)]]), OURO, 'metal', C.WT, var=0.2)
pend = lambda p: {'hips': 1 - 0.6 * smoothstep(hz, hz - 0.2 * H, p.z), 'lR': 0.6 * smoothstep(hz, hz - 0.2 * H, p.z)}
g = [[C.sup(C.TC, -1.42 + (q / 9 - 0.5) * (0.62 + 0.25 * t), 0.035 - 0.27 * t, 0.018 + 0.014 * math.sin(q * 1.9 + t)) + UP * (0.016 * H * math.sin(q * 2.3) * t) for q in range(10)] for t in [i / 9 for i in range(10)]]
o = C.vc('xadrez', shell_grid(g, 0.007 * H), VERM, 'pano', pend, sub=1)
C.pinta(o, lambda p: '#2a1416' if (int((p.z / H + 9) * 26) % 2 and int((math.atan2(p.x, -p.y) + 9) * 9) % 2) else '#c9b8a4' if int((p.z / H + 9) * 78) % 9 == 0 else VERM, 1.0)

# ================================================================ MOCHILA e as alças bege
TT = arvores(C.coat_obj)
for s in (1, -1):
    pts = [C.sup(TT, s * a, z, o_) for a, z, o_ in ((0.98, 0.14, 0.014), (0.95, 0.3, 0.018), (0.84, 0.44, 0.02), (0.86, 0.53, 0.02))] + [P(s * 0.13, 0.0, 0.637)] + [C.sup(TT, s * a, z, 0.02) for a, z in ((2.3, 0.54), (2.4, 0.45))]
    C.fita(f'alca{s}', pts, 0.0185, BEGE)
    c = C.sup(TT, s * 0.93, 0.33, 0.028)
    C.vc(f'fiv{s}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.024, -0.015), (0.024, -0.015), (0.024, 0.015), (-0.024, 0.015), (-0.024, -0.015))], 0.0036 * H, 5), s * 0.93, c), ACO, 'metal', C.WC)
cm = P(0, 0.205, 0.37)
wc = lambda p: {'chest': 0.8, 'sp': 0.2}
C.vc('mochila', gira(C.bloco(0.27, 0.13, 0.36), math.pi, cm), '#5d553e', 'pano', wc, var=0.2, sub=1)
C.vc('mochilaT', gira(C.bloco(0.285, 0.145, 0.12), math.pi, cm + UP * 0.13 * H), '#4a4331', 'pano', wc, var=0.2, sub=1)
C.vc('mochilaB', gira(C.bloco(0.19, 0.06, 0.15), math.pi, cm + Vector((0, 0.075 * H, -0.075 * H))), '#6b6248', 'pano', wc, var=0.2)
C.vc('rolo', rod([cm + Vector((x * H, 0, 0.215 * H)) for x in (-0.17, -0.16, 0, 0.16, 0.17)], [r * H for r in (0.03, 0.05, 0.053, 0.05, 0.03)], 14), '#6f3230', 'pano', wc, var=0.2)
C.vc('correias', merge(*[rod([cm + Vector((x * H, y * H, z * H)) for y, z in ((-0.02, 0.272), (0.055, 0.25), (0.077, 0.13), (0.077, 0.02))], 0.011 * H, 6) for x in (-0.08, 0.08)]), COURO_D, 'couro', wc)
# a cicatriz de queimadura no antebraço esquerdo já vem na pele; aqui o relógio de couro no direito
C.anel_osso('pulso', 'R', 0.95, 0.056, 0.014, COURO_D)

# ================================================================ CABELO: dreads, coque, faixa
C.hair_tools((0, 78))
low = lambda a: lk(abs(a), [(0, 47), (40, 40), (62, 26), (78, 8), (100, 0), (130, -16), (180, -26)])
CAB, CAB_R = '#3a2f2a', '#17110f'
C.calota(low, '#241c19', 0.018)
coque = C.on(180, 72, 0.07)
D_ = []
for a in range(-180, 180, 15):  # do contorno da cabeça para o coque
    if abs(a) < 62:
        continue
    D_.append(C.dread([C.on(a, low(a) + 1, 0.012), C.on(a, low(a) + 18, 0.028), C.on(a, 50, 0.034), coque + (C.on(a, 60, 0.03) - coque) * 0.35], 0.0185, 14, 6, tip=0.8))
for i in range(15):  # o coque: laçadas
    t = i / 15 * TAU
    r = 0.043 + 0.012 * (i % 3)
    o_ = Vector((math.cos(t), math.sin(t) * 0.9, 0))
    h = (0.012 + 0.03 * (i % 3)) * H
    D_.append(C.dread([coque + o_ * 0.018 * H, coque + o_ * r * H + UP * h, coque + Vector((math.cos(t + 1.1), math.sin(t + 1.1), 0)) * r * H + UP * (h + 0.02 * H), coque + Vector((math.cos(t + 2), math.sin(t + 2), 0)) * 0.02 * H + UP * 0.05 * H], 0.0165, 10, 6))
for i in range(6):  # pontas que escapam do coque
    t = 0.6 + i * 1.05
    o_ = Vector((math.cos(t), math.sin(t), 0))
    D_.append(C.dread([coque + o_ * 0.04 * H + UP * 0.03 * H, coque + o_ * 0.085 * H + UP * 0.05 * H, coque + o_ * 0.11 * H + UP * (0.02 - 0.02 * (i % 2)) * H], 0.012, 7, 5, tip=0.5))
frente = []
for s in (1, -1):  # a frente repartida no meio: caem por cima da faixa até a maçã do rosto
    for a0, a1, ze, r in ((8, 20, 24, 0.0165), (14, 31, 15, 0.0175), (20, 43, 3, 0.018), (27, 54, -9, 0.018), (36, 64, -20, 0.018), (47, 74, -28, 0.0175), (60, 84, -32, 0.017), (75, 94, -34, 0.016)):
        ze += random.uniform(-3, 3)
        q = [C.on(s * a0, 72, 0.02), C.on(s * (a0 * 0.5 + a1 * 0.5), 56, 0.036), C.on(s * a1, 38, 0.038), C.on(s * (a1 + 2), 18, 0.03), C.on(s * (a1 + 1), max(ze, -8), 0.024)]
        if ze < -8:
            q.append(q[-1] + Vector((s * 0.002 * H, 0, -0.0026 * (-ze - 8) * H)))
        frente.append(C.dread(q, r, 16, 6, tip=0.55))
C.cabelo(D_ + frente, CAB, raiz=CAB_R)
# a FAIXA: por baixo dos dreads da frente, por cima dos de trás
fx = [C.at(C.dir(a, 30 - 10 * smoothstep(60, 180, abs(a))), 0.012 + 0.03 * smoothstep(66, 100, abs(a))) for a in range(-180, 181, 9)]
fr = lambda p: p - hc
C.vc('faixa', rod(fx, 0.0245 * H, 8, caps=False, flat=(fr, 0.22)), VERM, 'pano', region='head')
C.vc('faixaV', rod([p + (p - hc).normalized() * 0.005 * H + UP * 0.003 * H for p in fx], 0.0035 * H, 5, caps=False), '#7c181d', 'pano', region='head')
no = C.at(C.dir(104, 22), 0.052)
C.vc('no', ellipsoid(tuple(no), (0.018 * H, 0.024 * H, 0.024 * H), 10, 8), VERM, 'pano', region='head')
wl = lambda p: {'hd': smoothstep(1.5 * H, 1.62 * H, p.z), 'chest': 1 - smoothstep(1.5 * H, 1.62 * H, p.z)}
for k, (dx, fim) in enumerate(((0.0, 0.36), (0.026, 0.44))):
    pt = [no, no + Vector((0.012 + dx, -0.03, -0.06)) * H, no + Vector((0.008 + dx, -0.06, -0.17)) * H, Vector((0.125 * H + dx * H, -0.155 * H, hz + 0.53 * H)), C.sup(TT, 0.62 + dx * 4, fim, 0.026)]
    C.vc(f'ponta{k}', rod([catmull(pt, i / 16) for i in range(17)], [0.017 * H * (1 + 0.2 * math.sin(i * 0.9)) for i in range(17)], 7, flat=(lambda p: Vector((0.5, -1, 0.1)), 0.24)), VERM if k else '#8c1d23', 'pano', wl)
# a CICATRIZ DE CONHECIMENTO: os riscos dourados na têmpora esquerda (arte conceitual), acesos de leve
gl = material('glyph_morato', '#e8c060', 0.4, emission='#e8b040', strength=0.6)
sc = lambda pts: rod([C.on(a, e_, 0.004) for a, e_ in pts], 0.0032 * H, 5)
b.add('cicatriz', merge(sc(((58, 4), (66, -4), (62, -14), (70, -22))), sc(((66, -4), (74, -8), (80, -16)))), gl, region='head', subdiv=0)
C.fim(OUT)
