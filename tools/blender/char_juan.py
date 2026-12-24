"""
JUAN / HENRI — public/models/juan.glb (os Mascarados de Santo Berço)
REFEITO na v7.16 pelas artes da wiki, sobre corpo_lib.py. O que as artes mostram:
  · cabelo castanho num rabo alto, a lateral raspada e as mechas compridas soltas na frente;
  · o olho esquerdo perdido e a boca grampeada (rosto em textura); alargadores;
  · tronco nu tatuado de frases, as correntes cruzando o peito e descendo pelo braço esquerdo, que é nu;
  · o manto carmim em farrapos: capuz caído nas costas, a manga comprida só no braço DIREITO e o pano até o joelho;
  · o ombro esquerdo ensanguentado e a mão esquerda perdida (o coto enfaixado);
  · jeans escuro com perneiras costuradas nas coxas, a faixa creme manchada de sangue no quadril, descalço, tornozeleiras de couro.
O braço de sangue, o capuz erguido e o olho aceso do Ódio do Diabo são do jogo (src/models/props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'juan.glb'
random.seed(1313)
MANTO, MANTO_D, MANTO_C, JEANS, REM, COURO, ACO, CREME, PELE, SANGUE = '#852630', '#4c1219', '#a8262a', '#3a4146', '#2c3136', '#26262a', '#9aa0a8', '#c9bda2', '#d8a888', '#6a0f12'
C = Corpo('juan', (0.94, 0.96, 0.92), PELE, 'tronco',
          [(0.0, 0.142, 0.106), (0.07, 0.132, 0.1), (0.17, 0.132, 0.098), (0.3, 0.154, 0.11), (0.4, 0.176, 0.12), (0.48, 0.178, 0.116), (0.56, 0.13, 0.096), (0.605, 0.082, 0.075), (0.62, 0.074, 0.07)],
          arm_r=(0.051, 0.043, 0.036), leg_r=(0.078, 0.062, 0.048), peito=0.012, nu=True,
          mats=lambda: {'tronco': material('skin_torso_juan', '#ffffff', 0.8), 'arm': material('arms_juan', '#ffffff', 0.8)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
C.shirt.data.materials.clear(); C.shirt.data.materials.append(m['tronco'])

# ================================================================ JEANS escuro com os remendos, DESCALÇO
C.calca(JEANS, r=(0.1, 0.1, 0.092, 0.086), quadril=(0.178, 0.132, 0.108), barra=0.84, embola=1.3, dobras=1.2)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wl = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    # a perneira: outro pano por cima da coxa, com a borda em curva costurada (não são remendos)
    g = [[C.sup(T, s * (0.95 + (j / 9 - 0.5) * 2.1), z + 0.05 * math.sin(math.pi * j / 9), 0.004, (l.lerp(k, min(1, -z / 0.47)).x, l.y)) for j in range(10)] for z in (-0.07, -0.13, -0.19, -0.25, -0.31)]
    C.vc('pern' + side, shell_grid(g if s > 0 else [r[::-1] for r in g], 0.004 * H), REM, 'pano', wl)
    C.vc('pernC' + side, rod(g[-1], 0.0042 * H, 5), '#1d1f22', 'pano', wl)
    U = Clay(0.02)
    U.chain([Vector((f.x, f.y + 0.03 * H, f.z + 0.004 * H)), Vector((f.x, f.y - 0.04 * H, f.z + 0.018 * H)), Vector((f.x + s * 0.004 * H, f.y - 0.11 * H, f.z - 0.004 * H))], [0.036 * H, 0.038 * H, 0.036 * H])
    U.chain([Vector((f.x, f.y + 0.008 * H, f.z + 0.02 * H)), Vector((f.x, f.y + 0.004 * H, f.z + 0.12 * H))], [0.04 * H, 0.043 * H])
    for i in range(5):
        x = f.x - s * (0.028 - 0.0155 * i) * H
        y = f.y - (0.146 - 0.003 * i * i) * H
        U.chain([Vector((x, y + 0.02 * H, f.z - 0.012 * H)), Vector((x, y, f.z - 0.018 * H))], [0.0135 * H, (0.0135 if i == 0 else 0.0102) * H], k=0.008)
    wf = lambda p, r='k' + side: auto_weights(sk, p, r)
    o = C.vc('pe' + side, U.mesh(res=0.006, smooth=2, target=1300), PELE, 'couro', wf)
    C.pinta(o, lambda p, f=f: lin('#8a5a48').lerp(lin(PELE), smoothstep(f.z - 0.02 * H, f.z + 0.03 * H, p.z)), 1.1, 0.1)
    for j, t in enumerate((0.93, 0.965)):
        C.anel_osso(f'torn{side}{j}', side, t, 0.048, 0.0095, COURO, 'leg')
    q = k.lerp(f, 0.895)
    C.vc('tfiv' + side, gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.011, -0.011), (0.011, -0.011), (0.011, 0.011), (-0.011, 0.011), (-0.011, -0.011))], 0.0032 * H, 5), s * 0.8, q + D(s * 0.8) * 0.053 * H), ACO, 'metal', wf)

TQ = arvores(C.quadril, C.shirt)
C.cinto('cinto', 0.05, 0.06, COURO, objs=TQ, off=0.009)
TR_ = arvores(C.part('cinto'))
C.vc('rebites', merge(*[ellipsoid(tuple(C.sup(TR_, q / 16 * TAU, 0.05, 0.002)), (0.0075 * H,) * 3, 7, 5) for q in range(1, 16)]), ACO, 'metal', C.WT)
TB = arvores(C.part('cinto'), C.quadril, C.shirt)
c = C.sup(TB, 0.0, 0.05, 0.004)
C.vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.024, -0.019), (0.024, -0.019), (0.024, 0.019), (-0.024, 0.019), (-0.024, -0.019))], 0.0045 * H, 6), 0.0, c), ACO, 'metal', C.WT)
# a FAIXA creme manchada no quadril esquerdo
mancha = lambda p: lin(CREME).lerp(lin(SANGUE), smoothstep(0.1, 0.45, n3(p, 7 / H)) * 0.85)
C.vc('faixaV', shell_grid([[C.sup(TB, q / 40 * TAU, z + 0.022 * math.sin(q / 40 * TAU), 0.008 + 0.006 * math.sin(math.pi * i / 4)) for q in range(41)] for i, z in enumerate((0.022, 0.008, -0.006, -0.02, -0.034))], 0.006 * H), CREME, 'pano', C.WT)
C.pinta(C.part('faixaV'), mancha, 1.2)
C.solta('faixaP', mancha, [(0.02, 0.195, 0.15), (-0.12, 0.218, 0.172), (-0.44, 0.238, 0.196)], a0=0.75, a1=1.75, dobra=0.016, nd=14, rasga=0.07, dente=0.14, n=36, m=18, wf=lambda p: {'hips': 0.5, 'lL': 0.5}, fim=lambda a: -0.32 - 0.07 * math.sin((a - 0.75) * 3))
no = C.sup(TB, 1.2, 0.02, 0.022)
C.vc('faixaN', ellipsoid(tuple(no), (0.026 * H, 0.026 * H, 0.03 * H), 10, 8), CREME, 'pano', C.WT)

# ================================================================ MANTO carmim: metade direita do corpo, capuz caído, manga comprida
sangrou = (0.0, -0.5, MANTO_D)
prof = [(0.6, 0.1, 0.092), (0.55, 0.156, 0.118), (0.46, 0.19, 0.134), (0.34, 0.178, 0.132), (0.18, 0.18, 0.142), (0.0, 0.218, 0.182), (-0.24, 0.236, 0.204), (-0.5, 0.254, 0.226)]
# a frente direita (da linha do esterno até a axila) e as costas inteiras, com a barra em pontas
C.solta('manto', MANTO, prof, a0=2.3 - TAU - 0.25, a1=-0.3, dobra=0.026, nd=8, rasga=0.14, dente=0.2, n=104, m=30, barra=sangrou, thick=0.011, wf=lambda p: C.WC(p) if p.z > hz + 0.2 * H else C.WS(p),
        fim=lambda a: -0.14 - 0.38 * smoothstep(-0.5, -1.7, a) + 0.12 * smoothstep(-3.0, -4.2, a) + 0.05 * math.sin(a * 5))
borda = [C.sup(arvores(C.part('manto')), -0.34, z, 0.003) for z in (0.55, 0.46, 0.36, 0.26, 0.16, 0.06)]
C.fita('mantoB', borda, 0.016, MANTO_D, 'pano')
# a manga DIREITA: ombro cheio e a boca larga e rasgada passando da mão
C.manga('R', MANTO, ate=0.6, r=(0.074, 0.071, 0.07, 0.076), dobras=1.6, target=2600, ombro=0.0)
e, h = sk['eR'], sk['handR']
wr = lambda p: auto_weights(sk, p, 'armR')
for lay, (cor, r1, f1) in enumerate(((MANTO_D, 0.094, 1.0), (MANTO, 0.108, 0.88))):
    rnd = random.Random(lay + 4)
    pt = [rnd.random() for _ in range(14)]
    cols = []
    for j in range(73):
        q, k_ = j / 72 * TAU, (j / 6)
        f = abs(k_ % 1 - 0.5) * 2
        L = f1 - 0.17 * f ** 2 * (0.5 + pt[int(k_) % 12]) - 0.1 * pt[int(k_) % 12] + 0.1 * max(0, -math.cos(q))
        cols.append([e.lerp(h, 0.12 + (L - 0.12) * t) + D(q) * (lk(t, [(0, 0.072), (0.5, 0.084), (1, r1)]) + 0.006 * math.sin(q * 5 + lay)) * H for t in [i / 8 for i in range(9)]])
    o = b.add(f'boca{lay}', shell_grid([list(r) for r in zip(*cols)], 0.009 * H), m['pano'], region='body', subdiv=0, weight_fn=wr)
    C.pinta(o, cor, 1.25)
# a GOLA/CAPUZ caído: rolo grosso em volta do pescoço e a bolsa do capuz nas costas
TM = arvores(C.part('manto'), C.shirt, C.part('mangaR'))
g = []
for z, rx, ry, cz in ((0.6, 0.092, 0.088, 0.03), (0.655, 0.104, 0.108, 0.045), (0.668, 0.13, 0.135, 0.06), (0.63, 0.158, 0.158, 0.075), (0.57, 0.176, 0.168, 0.1)):
    g.append([Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.014 * H, hz + (z - cz * max(0, math.cos(a)) + 0.012 * math.sin(a * 5 + z * 30)) * H)) for a in [-0.35 + (TAU - 0.35) * i / 44 for i in range(45)]])
C.vc('golaM', shell_grid(g, 0.014 * H), MANTO, 'pano', C.WC, sub=1)
CP = Clay(0.05).chain([P(-0.075, 0.13, 0.575), P(0, 0.158, 0.545), P(0.075, 0.13, 0.575)], [0.06 * H, 0.072 * H, 0.06 * H]).chain([P(0, 0.158, 0.535), P(0.004, 0.175, 0.45), P(0.012, 0.17, 0.385)], [0.066 * H, 0.05 * H, 0.012 * H])
C.vc('capuz', CP.mesh(res=0.009, smooth=2, target=1500, disp=lambda p: 0.012 * H * (ridge(p.z / H * 14 + abs(p.x) / H * 13 + n3(p, 6), 2) - 0.4)), MANTO, 'pano', C.WC, forte=1.2)
C.vc('capuzF', merge(*[cone(tuple(P(x, 0.15 + 0.01 * math.cos(x * 20), 0.47)), tuple(P(x * 1.15, 0.168, 0.47 - l)), 0.022 * H, 4) for x, l in ((-0.09, 0.1), (-0.05, 0.15), (0.05, 0.13), (0.09, 0.09))]), MANTO_D, 'pano', C.WC)

# ================================================================ OMBRO ESQUERDO ensanguentado, o COTO e as CORRENTES
s_, e, h = sk['sL'], sk['eL'], sk['handL']
wl = lambda p: auto_weights(sk, p, 'armL')
O = Clay(0.03).chain([P(0.088, 0.008, 0.588), Vector((s_.x - 0.02 * H, 0, s_.z - 0.005 * H)), s_.lerp(e, 0.28)], [0.056 * H, 0.09 * H, 0.08 * H])
o = C.vc('ombroL', O.mesh(res=0.008, smooth=2, target=1300, disp=lambda p: 0.007 * H * n3(p, 22 / H)), MANTO_D, 'pano', wl, forte=1.3)
C.pinta(o, lambda p: lin(MANTO_D).lerp(lin('#a01c20'), smoothstep(-0.2, 0.4, n3(p, 14 / H))), 1.3, 0.15)
C.vc('ombroF', merge(*[cone(tuple(s_.lerp(e, 0.27) + D(a) * 0.072 * H), tuple(s_.lerp(e, 0.27 + 0.2 + 0.14 * math.sin(a * 5)) + D(a) * 0.069 * H), 0.027 * H, 4) for a in [i / 10 * TAU for i in range(10)]]), SANGUE, 'pano', wl)
C.vc('escorre', merge(*[rod([s_.lerp(e, t) + D(a) * r * H for t, r in ((0.3, 0.068), (0.55, 0.063), (0.55 + l, 0.06))], [0.007 * H, 0.0055 * H, 0.0018 * H], 5, flat=(outward((s_.x, 0)), 0.4)) for a, l in ((-0.5, 0.2), (0.1, 0.35), (0.6, 0.15), (1.3, 0.28), (2.2, 0.2))]), '#8a1418', 'couro', wl)
C.tira_peca('handL')
C.vc('coto', rod([e.lerp(h, t) for t in (0.8, 0.9, 1.0, 1.06, 1.08)], [r * H for r in (0.04, 0.042, 0.041, 0.03, 0.008)], 14), CREME, 'pano', wl)
C.pinta(C.part('coto'), lambda p: lin(CREME).lerp(lin(SANGUE), smoothstep(0.86, 1.03, (p - e).dot((h - e).normalized()) / (h - e).length + 0.08 * n3(p, 20 / H))), 1.0)
for i, t in enumerate((0.9, 0.93, 0.96, 0.985)):
    C.anel_osso(f'atad{i}', 'L', t, 0.0435, 0.0095, CREME, incl=0.007 * (1 if i % 2 else -1), mat='pano')
T1 = arvores(C.shirt, C.part('ombroL'))
cor_ = []
for off, lst in ((0.012, ((0.95, 0.5), (0.5, 0.42), (0.0, 0.345), (-0.5, 0.29), (-1.0, 0.24))), (0.012, ((1.1, 0.42), (0.6, 0.33), (0.1, 0.25), (-0.4, 0.2), (-0.9, 0.17)))):
    cor_.append(elos([catmull([C.sup(T1, a, z, off) for a, z in lst], i / 26) for i in range(27)], 0.028 * H, 0.0046 * H))
C.vc('corrP', merge(*cor_), ACO, 'metal', C.WC, var=0.2)
vt = [s_.lerp(e, 0.42 + 0.58 * t) if t < 1 else e for t in [i / 16 for i in range(17)]] + [e.lerp(h, 0.62 * i / 16) for i in range(1, 17)]
C.vc('corrB', merge(elos([p + D(i / 33 * TAU * 3.4) * (0.074 - 0.0006 * i) * H for i, p in enumerate(vt)], 0.026 * H, 0.0044 * H), elos([catmull([e.lerp(h, 0.6) + D(0.6) * 0.058 * H, e.lerp(h, 0.78) + D(0.9) * 0.075 * H, e.lerp(h, 1.0) + D(1.0) * 0.07 * H - UP * 0.05 * H], i / 9) for i in range(10)], 0.026 * H, 0.0044 * H)), ACO, 'metal', wl, var=0.2)

# ================================================================ CABELO: rabo alto, lateral raspada, mechas soltas
C.hair_tools((180, 58))  # tudo puxa para o rabo, no alto de trás
CAB, CAB_R = '#6e4628', '#3a2214'
low = lambda a: lk(a, [(-180, -28), (-128, -22), (-96, 2), (-74, 8), (-52, 32), (-28, 46), (0, 51), (30, 47), (50, 42), (66, 38), (110, 36), (140, 20), (165, -14), (180, -28)])
C.calota(low, CAB, 0.02)
C.pinta(C.part('hair_cap'), lambda p: lin(CAB_R).lerp(lin(CAB), 0.75), 1.5)
g = [[C.on(a, el, 0.0035) for a in range(48, 176, 8)] for el in (42, 30, 18, 6, -6, -20)]  # a lateral esquerda raspada: sombra de cabelo curto
C.vc('raspado', shell_grid(g[::1], 0.002 * H), '#6a4a36', 'pelo', region='head', var=0.12)
base = C.on(180, 56, 0.036)
M = []
for i in range(17):  # o RABO: sobe, faz a curva e cai até o meio das costas
    q = i / 17 * TAU
    dx, dy = math.cos(q) * 0.021, math.sin(q) * 0.017
    k = random.uniform(0.75, 1.15)
    p1 = base + Vector((dx * H, (0.045 + dy) * H, (0.034 + dy * 0.4) * H))
    p2 = base + Vector((dx * 2.2 * H, (0.1 + dy * 1.6) * H, 0.004 * H + dy * H))
    p3 = base + Vector((dx * 3.0 * H + random.uniform(-0.01, 0.01) * H, (0.118 + dy * 1.6) * H, -0.15 * k * H))
    p4 = base + Vector((dx * 2.6 * H + random.uniform(-0.03, 0.03) * H, (0.1 + dy) * H, -0.33 * k * H))
    M.append(C.lock([base + Vector((dx * 0.6 * H, 0, dy * 0.6 * H)), p1, p2, p3, p4], 0.019, 6, 0.6, r0=0.7, m=13, tip=0.05))
for q, a, zf, r in ((-1, 44, -0.2, 0.0165), (-1, 56, -0.29, 0.018), (-1, 68, -0.15, 0.016), (-1, 34, -0.07, 0.012), (1, 40, -0.17, 0.0145), (1, 27, -0.05, 0.011)):  # as mechas soltas na frente
    e0 = C.on(q * a * 0.45, 56, 0.026)
    fim_ = Vector((q * math.sin(a * D2R) * 0.17 * H, hc.y - math.cos(a * D2R) * 0.175 * H, hc.z + zf * H))
    M.append(C.lock([e0, C.on(q * a * 0.8, 50, 0.055), C.on(q * (a + 5), 26, 0.05), C.on(q * (a - 4), -4, 0.04), fim_.lerp(C.on(q * a, -10, 0.05), 0.45) + C.dir(q * a, 0) * 0.018 * H, fim_ - C.dir(q * a, 0) * 0.012 * H], r, 6, 0.45, r0=0.6, tip=0.04))
for i in range(11):  # os sulcos puxados para trás, por cima da calota
    a = -165 + i * 21
    M.append(C.lock([C.on(a, low(a) + 4, 0.012), C.from_part(a, low(a), 0.62, 0.03), C.from_part(a, low(a), 0.3, 0.036), base], 0.0145, 6, 0.45, r0=0.5, tip=0.5))
C.cabelo(M, CAB, raiz=CAB_R)
C.vc('elastico', rod([base + Vector((math.cos(q / 14 * TAU) * 0.028 * H, 0.012 * H, math.sin(q / 14 * TAU) * 0.026 * H)) for q in range(15)], 0.008 * H, 6), '#3a1a1c', 'couro', region='head')
C.vc('alarg', merge(*[rod([C.on(q * 93, -18, 0.004), C.on(q * 93, -18, 0.016)], 0.0135 * H, 10) for q in (1, -1)]), '#17171a', 'metal', region='head')
C.fim(OUT)
