"""
XANDE (Alexandre) — public/models/xande.glb (Os Cinco, o Skatista; 1,75 m)
REFEITO pelas artes da wiki (corpo inteiro, miniaturas com e sem máscara, cartão), sobre corpo_lib.py. O que elas mostram:
  · cabelo castanho COMPRIDO e ondulado, em cachos soltos até o peito, saindo por baixo do BONÉ amarelo virado para trás
    (a abertura do ajuste mostra o cabelo na testa; riscos e triângulos pretos pintados à mão; piercings na aba);
  · a balaclava cinza-esverdeada embolada no pescoço, os fones pretos por cima;
  · camiseta AMARELA surrada com o símbolo riscado no peito, mangas cinza LARGAS até o cotovelo, a blusa preta arregaçada;
  · arnês de couro: duas alças, a tira do peito com o BROCHE dourado, o cinto com frascos azuis, rádio e bolsas;
  · bermuda preta larga com a barra amarela de triângulos e as fitas penduradas, bolsas na coxa direita, faixa na esquerda;
  · joelheira com o olho, a CORRENTE na canela esquerda, tênis amarelos de cano alto com biqueira branca;
  · mochila com o cabo enfaixado de pedra verde saindo do ombro.
O taco com arame e o Skate Caótico são de código (models/props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'xande.glb'
random.seed(1978)
AM, AM_D, CZ, PRETO, COURO, COURO_D, LONA, ACO, OURO, MASC = '#dba92a', '#a87a18', '#6c6d62', '#2b2c31', '#6a4530', '#432c20', '#b09a74', '#a2a8ae', '#c99a3a', '#5a6152'

C = Corpo('xande', (0.92, 0.94, 0.97), '#e6bea2', AM,
          [(-0.05, 0.17, 0.122), (0.04, 0.163, 0.12), (0.14, 0.158, 0.117), (0.27, 0.168, 0.122), (0.38, 0.184, 0.13), (0.47, 0.18, 0.122), (0.555, 0.134, 0.1), (0.6, 0.088, 0.08), (0.618, 0.078, 0.073)],
          arm_r=(0.055, 0.046, 0.039), leg_r=(0.082, 0.062, 0.049), head_r=(0.134, 0.146, 0.158), peito=0.006, dobra=1.5,
          mats=lambda: {'canela': material('legs_xande', '#ffffff', 0.8), 'luva': material('glove_xande', '#1f1f22', 0.7), 'verde': material('gem_glow_xande', '#5aff7a', 0.3, emission='#3aff5a', strength=1.4)}, maos={'L': 'luva', 'R': 'luva'})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
for side in ('L', 'R'):
    o = C.part('leg' + side)
    o.data.materials.clear(); o.data.materials.append(m['canela'])

# ================================================================ BERMUDA larga, a barra de triângulos, as fitas
C.calca(PRETO, r=(0.112, 0.118, 0.114, 0.108), quadril=(0.19, 0.142, 0.116), barra=0.02, embola=0.5, dobras=1.35, target=2800)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    k, f = sk['k' + side], sk['foot' + side]
    ex = (k.x, k.y)
    z0 = (k.lerp(f, 0.02).z - hz) / H - 0.012
    R = 0.116
    c = lambda a, z, r: Vector((k.x + s * 0.01 * H, k.y, hz + z * H)) + D(a) * r * H
    C.vc('barra' + side, shell_grid([[c(q / 32 * TAU, z0 + dz, r) for q in range(33)] for dz, r in ((0.024, R + 0.003), (0.012, R + 0.007), (-0.012, R + 0.008), (-0.024, R + 0.004))], 0.009 * H), AM, 'pano', wf, var=0.12)
    tri = []
    for q in range(16):  # os triângulos pretos, um para cima e um para baixo
        a, u = q / 16 * TAU, (1 if q % 2 else -1)
        tri.append(rod([c(a - 0.12, z0 - 0.012 * u, R + 0.015), c(a, z0 + 0.012 * u, R + 0.015), c(a + 0.12, z0 - 0.012 * u, R + 0.015)], 0.0036 * H, 5))
    C.vc('barraT' + side, merge(*tri), '#17171a', 'pano', wf)
    fit = []
    for j, (a, ln) in enumerate(((1.25, 0.13), (1.6, 0.17), (1.95, 0.11))):
        p = c(s * a, z0 - 0.01, R + 0.01)
        fit.append(rod([p, p + D(s * a) * 0.014 * H - UP * ln * 0.45 * H, p + D(s * a) * 0.004 * H - UP * ln * H], [0.0105 * H, 0.012 * H, 0.0075 * H], 5, flat=(lambda q_, d=D(s * a): d, 0.3)))
    C.vc('fitas' + side, merge(*fit), AM, 'pano', wf, var=0.14)
    # a JOELHEIRA clara com o olho, logo abaixo da barra
    J = arvores(C.part('leg' + side))
    zk = z0 - 0.052
    C.vc('joelheira' + side, shell_grid([[C.sup(J, u * 0.95 * math.cos(v * 0.9), zk + v * 0.052, 0.008 + 0.022 * max(0, 1 - u * u) * max(0, 1 - v * v), ex) for u in [q / 5 - 1 for q in range(11)]] for v in [1 - q / 4 for q in range(9)]], 0.007 * H), '#c9c4b6', 'couro', wf, var=0.18)
    J2 = arvores(C.part('joelheira' + side))
    olho = [C.sup(J2, 0.62 * math.cos(t), zk + 0.021 * math.sin(t), 0.002, ex) for t in [q / 16 * TAU for q in range(17)]]
    C.vc('olho' + side, merge(rod(olho, 0.0036 * H, 5, caps=False), ellipsoid(tuple(C.sup(J2, 0, zk, 0.001, ex)), (0.0125 * H, 0.005 * H, 0.0135 * H), 10, 7)), '#1c1c20', 'couro', wf)
    C.anel_osso('joelT' + side, side, 0.5 + 0.5 * ((k.z - hz) / H - zk) / ((k.z - f.z) / H), 0.07, 0.008, COURO_D, 'leg')

# ================================================================ TÊNIS amarelos de cano alto + a CORRENTE da canela
C.calcado(AM, '#d9d4c6', cano=0.085, biqueira='#e2ded2', cadarco='#ece8dc', r_cano=0.06, boca=AM_D, larg=1.03)
for side in ('L', 'R'):
    f = sk['foot' + side]
    s = 1 if side == 'L' else -1
    c = Vector((f.x + s * 0.058 * H, f.y - 0.0 * H, f.z + 0.075 * H))
    C.vc('selo' + side, ellipsoid(tuple(c), (0.007 * H, 0.019 * H, 0.019 * H), 10, 7), '#ece8dc', 'couro', lambda p, r='k' + side: auto_weights(sk, p, r))
kL, fL = sk['kL'], sk['footL']
JL = arvores(C.part('legL'))
esp = []
for i in range(61):
    t = i / 60
    a, z = t * 2.3 * TAU, (kL.lerp(fL, 0.4 + 0.24 * t).z - hz) / H
    esp.append(C.sup(JL, a, z, 0.008, (kL.x, kL.y)))
C.vc('corrente', elos(esp, 0.027 * H, 0.0042 * H), ACO, 'metal', lambda p: auto_weights(sk, p, 'legL'))

# ================================================================ CAMISETA: gola aberta, o símbolo riscado, as mangas
T0 = arvores(C.shirt)
est = []
for t in ([(-0.075, 0.33), (0.0, 0.235), (0.075, 0.33), (-0.075, 0.33)], [(-0.04, 0.312), (0.0, 0.262), (0.04, 0.312), (-0.04, 0.312)], [(-0.1, 0.265), (-0.02, 0.215)], [(0.1, 0.27), (0.03, 0.2)], [(0.0, 0.225), (0.0, 0.165)], [(-0.06, 0.2), (-0.02, 0.17)]):
    for (x0, z0), (x1, z1) in zip(t, t[1:]):
        est.append(rod([C.sup(T0, (x0 + (x1 - x0) * u) / 0.13, z0 + (z1 - z0) * u, 0.0025) for u in (0, 0.33, 0.67, 1)], 0.0042 * H, 5))
C.vc('simbolo', merge(*est), '#2a241a', 'pano', C.WC)
for side in ('L', 'R'):
    C.manga(side, PRETO, ate=0.58, r=(0.062, 0.062, 0.062, 0.06), dobras=0.9, nome='blusa', target=1100, de=0.3)
    C.manga(side, CZ, ate=0.44, r=(0.073, 0.082, 0.09, 0.09), dobras=1.45, punho='#55564c', target=2200)
    e, h = sk['e' + side], sk['hand' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    for j, (t, r) in enumerate(((0.12, 0.066), (0.185, 0.064))):  # o rolo do punho arregaçado
        C.vc(f'rolo{side}{j}', rod([e.lerp(h, t) + D(q / 20 * TAU) * r * H + UP * 0.005 * math.sin(q / 20 * TAU + j) * H for q in range(21)], 0.0145 * H, 7, caps=False), '#232429', 'pano', wf)
    C.anel_osso('munheca' + side, side, 0.945, 0.047, 0.018, AM, fl=0.32)
    w = e.lerp(h, 0.89)
    C.vc('munhecaT' + side, merge(*[rod([w + D(a - 0.2) * 0.055 * H - UP * 0.009 * H, w + D(a) * 0.055 * H + UP * 0.009 * H, w + D(a + 0.2) * 0.055 * H - UP * 0.009 * H], 0.003 * H, 4) for a in [q / 8 * TAU for q in range(8)]]), '#17171a', 'pano', wf)
    for t, r, cor in ((0.8, 0.047, COURO), (0.845, 0.047, '#1c1c20')):
        C.anel_osso(f'puls{side}{t}', side, 0.5 + (t - 0.05) / 2, r, 0.0075, cor)
eR, hR = sk['eR'], sk['handR']
C.vc('correnteB', elos([eR.lerp(hR, 0.36 + 0.36 * i / 40) + D(i / 40 * 2.5 * TAU) * 0.053 * H for i in range(41)], 0.026 * H, 0.004 * H), ACO, 'metal', lambda p: auto_weights(sk, p, 'armR'))

# ================================================================ BALACLAVA no pescoço e os FONES
def volta(z, rx, ry, desce, r, fase):
    return rod([P(math.sin(a) * rx, -math.cos(a) * ry + 0.004, z - desce * max(0, math.cos(a)) ** 2 + 0.006 * math.sin(a * 3 + fase)) for a in [q / 28 * TAU for q in range(29)]], [r * H * (1 + 0.16 * math.sin(q * 1.7 + fase)) for q in range(29)], 9, caps=False)


wn = lambda p: {'chest': 0.55, 'neck': 0.45}
bal = b.add('balaclava', merge(volta(0.6, 0.092, 0.088, 0.045, 0.03, 0), volta(0.632, 0.08, 0.08, 0.026, 0.028, 1.6), volta(0.662, 0.071, 0.073, 0.008, 0.023, 3.1)), m['pano'], region='body', subdiv=1, weight_fn=wn)
relief(bal, lambda p: 0.006 * H * (ridge(math.atan2(p.x, -p.y) * 3.5 + p.z / H * 26 + n3(p, 9) * 1.6, 2) - 0.4))
C.pinta(bal, MASC, 1.3, 0.1)
C.vc('dentes', merge(*[rod([P(x - 0.011, -0.128, 0.571), P(x, -0.13, 0.556), P(x + 0.011, -0.128, 0.571)], 0.0028 * H, 4) for x in (-0.024, 0, 0.024)]), '#d8d4c4', 'pano', wn)
arc = [P(math.sin(a) * 0.128, -math.cos(a) * 0.112 + 0.012, 0.598 + 0.02 * -math.cos(a)) for a in [0.72 + (TAU - 1.44) * i / 22 for i in range(23)]]
C.vc('fone', rod(arc, 0.0095 * H, 6), '#232327', 'couro', wn)
for q, p in ((1, arc[0]), (-1, arc[-1])):
    n_ = Vector((q * 0.45, -0.88, -0.1)).normalized()
    C.vc(f'foneC{q}', rod([p + n_ * t * H for t in (-0.016, -0.01, 0.012, 0.02)], [r * H for r in (0.026, 0.034, 0.034, 0.025)], 14), '#2d2d33', 'couro', wn)
    C.vc(f'foneD{q}', rod([p + n_ * t * H for t in (0.017, 0.025)], 0.018 * H, 12), '#6a6e74', 'metal', wn)

# ================================================================ ARNÊS, o BROCHE, a mochila
T1 = arvores(C.shirt, C.part('mangaL'), C.part('mangaR'))
G = C.mochila('mochila', '#574434', COURO, z=0.36, w=0.23, h=0.27, d=0.1, debrum=LONA, alca=COURO, objs=T0)
for q in (1, -1):
    C.fita(f'alca{q}', [P(q * 0.1, 0.03, 0.618), P(q * 0.105, -0.05, 0.6)] + [C.sup(T0, q * a, z, 0.014) for a, z in ((0.62, 0.5), (0.56, 0.4), (0.58, 0.28), (0.66, 0.14), (0.7, 0.07))], 0.0165, COURO)
    c = C.sup(T0, q * 0.57, 0.3, 0.027)
    C.vc(f'fiv{q}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.019, -0.014), (0.019, -0.014), (0.019, 0.014), (-0.019, 0.014), (-0.019, -0.014))], 0.0038 * H, 5), q * 0.57, c), ACO, 'metal', C.WC)
    # a alça de lona solta caindo do ombro
    s_ = sk['sL' if q > 0 else 'sR']
    C.fita(f'solta{q}', [P(q * 0.13, 0.03, 0.6), Vector((s_.x + q * 0.055 * H, s_.y - 0.03 * H, s_.z - 0.01 * H)), Vector((s_.x + q * 0.055 * H, s_.y - 0.075 * H, s_.z - 0.09 * H)), C.sup(T0, q * 0.85, 0.36, 0.02)], 0.011, LONA)
C.fita('peitoral', [C.sup(T0, a, 0.405 - 0.012 * math.cos(a), 0.017) for a in [-1.3 + 2.6 * i / 10 for i in range(11)]], 0.0155, COURO, n=36)
c = C.sup(T0, 0, 0.4, 0.03)
C.vc('broche', merge(ellipsoid(tuple(c), (0.034 * H, 0.012 * H, 0.034 * H), 16, 9), rod([c + Vector((math.sin(t) * 0.036 * H, -0.004 * H, math.cos(t) * 0.036 * H)) for t in [i / 20 * TAU for i in range(21)]], 0.0055 * H, 6, caps=False), *[cone(tuple(c + Vector((x * 0.026 * H, -0.004 * H, 0.026 * H))), tuple(c + Vector((x * 0.046 * H, -0.004 * H, 0.052 * H))), 0.01 * H, 6) for x in (-1, 1)]), OURO, 'metal', C.WC, var=0.2)
C.vc('brocheO', merge(ellipsoid(tuple(c - Vector((0, 0.011 * H, 0))), (0.015 * H, 0.005 * H, 0.015 * H), 12, 7), *[ellipsoid(tuple(c + Vector((math.sin(t) * 0.025 * H, -0.011 * H, math.cos(t) * 0.025 * H))), (0.004 * H,) * 3, 6, 5) for t in [i / 5 * TAU for i in range(5)]]), '#4a2f14', 'metal', C.WC)
p0, p1 = G(-0.06, 0.02, 0.12), G(-0.13, 0.03, 0.33)  # o cabo enfaixado com a pedra verde
dr = (p1 - p0).normalized()
C.vc('cabo', rod([p0.lerp(p1, i / 12) for i in range(13)], [(0.0145 + 0.002 * (i % 2)) * H for i in range(13)], 8), '#b8ab94', 'couro', C.WC, var=0.2)
C.vc('caboP', rod([p1 - dr * 0.012 * H, p1 + dr * 0.012 * H, p1 + dr * 0.022 * H], [0.021 * H, 0.024 * H, 0.019 * H], 12), ACO, 'metal', C.WC)
b.add('caboG', ellipsoid(tuple(p1 + dr * 0.022 * H), (0.014 * H,) * 3, 10, 7), m['verde'], region='body', subdiv=0, weight_fn=C.WC)

# ================================================================ CINTO: frascos azuis, rádio, bolsas
C.cinto('cinto', 0.055, 0.052, COURO_D, off=0.012)
TC = arvores(C.part('cinto'), C.shirt)
for i, (a, z, w, h_, d) in enumerate(((-0.62, 0.075, 0.075, 0.085, 0.045), (-1.15, 0.07, 0.07, 0.095, 0.046), (1.5, 0.06, 0.08, 0.09, 0.045), (2.4, 0.05, 0.09, 0.09, 0.042), (-2.1, 0.05, 0.1, 0.1, 0.045))):
    C.bolsa(f'bolsa{i}', a, C.sup(TC, a, z), w, h_, d, COURO, '#7b543a', None)
C.vc('porta', gira(C.bloco(0.13, 0.03, 0.062), 0.12, C.sup(TC, 0.12, 0.085, 0.012)), COURO, 'couro', C.WT, var=0.18)
for k in range(3):
    c = C.sup(TC, -0.16 + 0.27 * k, 0.095, 0.034)
    C.vc(f'frasco{k}', rod([c + UP * z * H for z in (-0.036, -0.03, 0.026, 0.034)], [r * H for r in (0.009, 0.0135, 0.0135, 0.009)], 10), '#4ab4d8', 'metal', C.WT, var=0.05)
    C.vc(f'frascoT{k}', rod([c + UP * z * H for z in (0.032, 0.05)], 0.0095 * H, 9), '#3a3f45', 'metal', C.WT)
a = 0.86
c = C.sup(TC, a, 0.1, 0.03)
C.vc('radio', gira(C.bloco(0.056, 0.034, 0.105), a, c), AM_D, 'metal', C.WT, var=0.14)
C.vc('radioD', gira(merge(box((0, -0.018 * H, 0.026 * H), (0.04 * H, 0.004 * H, 0.026 * H)), *[box((0, -0.018 * H, (-0.012 - 0.01 * k) * H), (0.034 * H, 0.004 * H, 0.0045 * H)) for k in range(3)], rod([Vector((0.016 * H, 0, 0.05 * H)), Vector((0.016 * H, 0, 0.12 * H))], 0.004 * H, 6)), a, c), '#1f2226', 'metal', C.WT)
# coxa direita: as bolsas; coxa esquerda: a faixa encardida
for side, a0 in (('R', -1), ('L', 1)):
    T = arvores(C.calcas[side])
    ex = (sk['l' + side].x, sk['l' + side].y)
    wt = lambda p, s_=side: {'l' + s_: 1.0}
    if side == 'R':
        for j, (a, z) in enumerate(((-0.75, -0.2), (-1.55, -0.19))):
            C.bolsa(f'coxa{j}', a, C.sup(T, a, z, 0, ex), 0.085, 0.115, 0.045, COURO, '#7b543a', COURO_D, wf=wt)
        C.anel_osso('coxaT', side, 0.21, 0.006, 0.0125, COURO_D, 'leg', objs=T)
    else:
        for j in range(3):
            C.anel_osso(f'faixa{j}', side, 0.27 + 0.03 * j, 0.004, 0.017, LONA, 'leg', objs=T, mat='pano', incl=0.008 * (-1) ** j)
C.vc('correnteC', elos([catmull([C.sup(TC, -0.5, 0.045, 0.02), C.sup(TC, -0.85, -0.035, 0.05), C.sup(TC, -1.35, -0.06, 0.055), C.sup(TC, -1.75, 0.04, 0.02)], i / 24) for i in range(25)], 0.024 * H, 0.0038 * H), ACO, 'metal', C.WT)

# ================================================================ CABELO comprido em cachos soltos
C.hair_tools((0, 74))
CAB, CAB_R = '#63492f', '#2c1f14'
low = lambda a: lk(abs(a), [(0, 50), (30, 44), (52, 26), (72, 2), (96, -8), (128, -26), (180, -36)])
C.calota(low, '#443020', 0.02)
M, i = [], 0
for a in range(-180, 180, 13):
    if abs(a) < 58:
        continue
    i += 1
    M.append(C.mecha(a, -0.36 + 0.03 * math.cos(a * D2R) + random.uniform(-0.05, 0.03), 0.031, onda=0.021, fase=i * 1.3, off=0.024, da=random.uniform(-7, 7), rx=0.172, ry=0.166, tip=0.05, m=22))
for a in range(-174, 180, 19):  # por cima, mais curtas e abrindo: o cacho aparece no contorno
    if abs(a) < 54:
        continue
    i += 1
    M.append(C.mecha(a, -0.23 + random.uniform(-0.07, 0.06), 0.022, onda=0.027, fase=i * 2.1, off=0.034, rx=0.212, ry=0.2, da=random.uniform(-12, 12), tip=0.04, m=22))
for q in (1, -1):  # emoldurando o rosto e caindo na frente do ombro
    for a, zf, r, o_ in ((47, -0.2, 0.017, 0.022), (55, -0.34, 0.023, 0.024), (65, -0.42, 0.026, 0.026)):
        M.append(C.mecha(q * a, zf, r, onda=0.02, fase=a + q * 2, off=o_, rx=0.158, ry=0.172, tip=0.04, m=22))
    # o cabelo que aparece na abertura do boné, repartido
    for a0, a1, e1 in ((3, 20, 41), (7, 33, 37), (12, 45, 28)):
        M.append(C.lock([C.on(q * a0, 66, 0.012), C.on(q * (a0 + a1) / 2, 56, 0.022), C.on(q * a1, e1, 0.017)], 0.017, 6, 0.5, r0=0.8, tip=0.1))
C.cabelo(M, CAB, raiz=CAB_R)

# ================================================================ BONÉ virado para trás
def bone(a, t):
    """t 0 = borda, 1 = topo; a abertura do ajuste fica na testa"""
    borda = 34 - 14 * smoothstep(40, 160, abs(a))
    return C.at(C.dir(a, borda).slerp(Vector((0, 0.1, 1)).normalized(), t), 0.036 + 0.022 * math.sin(math.pi * min(1, 0.15 + t * 0.7)))


rows = []
for i_ in range(13):
    t = i_ / 12 * 0.995
    rows.append([bone(a, t) for a in range(-180, 181, 8)])
bn = b.add('bone', shell_grid(rows, 0.009 * H), m['pano'], region='head', subdiv=1)
# a abertura do ajuste (meia-lua na testa): recorta e debrua
abre = lambda p: abs((p - hc).x) < 0.062 * H and p.y < hc.y and (((p - hc).x / (0.062 * H)) ** 2 + ((p.z - bone(0, 0.13).z) / (0.046 * H)) ** 2 < 1) and p.z > bone(0, 0.13).z
C.corta(bn, abre)
C.pinta(bn, AM, 1.0, 0.14)
bb_ = [bone(a, 0.0) for a in range(-180, 181, 8)]
C.vc('boneF', rod(bb_, 0.013 * H, 7, caps=False, flat=(lambda p: Vector((p.x, p.y - hc.y, 0)), 0.5)), AM_D, 'pano', region='head')
C.vc('boneB', ellipsoid(tuple(bone(0, 0.995) + UP * 0.006 * H), (0.016 * H, 0.016 * H, 0.01 * H), 10, 7), AM_D, 'pano', region='head')
C.vc('boneG', merge(*[rod([bone(a, t) + (bone(a, t) - hc).normalized() * 0.006 * H for t in [q / 10 for q in range(1, 11)]], 0.0028 * H, 5) for a in (-120, -60, 60, 120, 180)]), AM_D, 'pano', region='head')
# os riscos à mão: cruzes e triângulos
sup_b = lambda a, t: bone(a, t) + (bone(a, t) - hc).normalized() * 0.0085 * H
rk = []
for a0, t0, tr in ((-22, 0.52, ((-9, -0.12, 9, 0.1), (-9, 0.08, 9, -0.1), (-11, 0.0, 6, 0.02))), (26, 0.5, ((-10, -0.1, 0, 0.13), (0, 0.13, 10, -0.1), (-10, -0.1, 10, -0.1))), (62, 0.42, ((-10, -0.12, 9, 0.12), (-8, 0.1, 10, -0.06), (-2, 0.13, 3, -0.14))), (-68, 0.45, ((-9, -0.1, 0, 0.12), (0, 0.12, 9, -0.1), (-9, -0.1, 9, -0.1), (0, 0.0, 0, -0.16)))):
    for a1, t1, a2, t2 in tr:
        rk.append(rod([sup_b(a0 + a1 + (a2 - a1) * u, t0 + t1 + (t2 - t1) * u) for u in (0, 0.33, 0.67, 1)], 0.0036 * H, 5))
C.vc('riscos', merge(*rk), '#17171a', 'pano', region='head')
C.vc('riscosB', merge(*[rod([sup_b(a, 0.06), sup_b(a + 5, 0.2), sup_b(a + 10, 0.06), sup_b(a, 0.06)], 0.0032 * H, 4) for a in (50, 63, 76, 89)]), '#ece6d2', 'pano', region='head')
g = []  # a ABA atrás, curva, com os piercings
for j in range(6):
    v = j / 5
    r = []
    for q in range(17):
        a = 180 - 52 + 104 * q / 16
        p = bone(a if a <= 180 else a - 360, 0.0)
        u = (q / 16 - 0.5) * 2
        r.append(p + Vector((u * 0.012, 0.128 * v * math.sqrt(max(0, 1 - (u * 0.94) ** 2)), 0.004 - 0.02 * v - 0.022 * u * u * v)) * H)
    g.append(r)
C.vc('aba', shell_grid(g, 0.009 * H), AM, 'pano', region='head', var=0.14)
C.vc('abaB', rod(g[-1], 0.0062 * H, 6), AM_D, 'pano', region='head')
C.vc('piercing', merge(*[rod([g[-1][q] + Vector((0, math.sin(t), math.cos(t))) * 0.012 * H for t in [w_ / 10 * TAU for w_ in range(11)]], 0.003 * H, 5, caps=False) for q in (4, 6)]), ACO, 'metal', region='head')
C.fim(OUT)
