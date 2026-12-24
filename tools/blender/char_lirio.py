"""
LÍRIO TELLINI — public/models/lirio.glb (Os Cinco, "a parede"; 1,85 m, alto e robusto)
REFEITO na v7.16 pelas artes da wiki (corpo inteiro em alta, miniatura e conceito), sobre corpo_lib.py. O que as artes mostram:
  · cabelo loiro-escuro até o ombro, jogado para trás, de mechas pontudas soltas; uma mecha laranja; barba só pintada;
  · túnica AZUL de gola em V amarrada, com o emblema branco no peito, comprida até a coxa; manga rasgada no cotovelo;
  · sobretudo CINZA-CHUMBO de gola larga e debrum, com PELO na gola, na manga curta e na barra;
  · o arnês: ombreiras de gomos acolchoados bege sobre couro, duas correias atravessando o peito, a plaquinha "Voytek";
  · o cinturão alto de couro com a pata dourada, o rádio, o emblema, as bolsas e o maço de flores;
  · calça cinza com placas de gomos na coxa direita e nas canelas; sapatos marrons de tira;
  · luva marrom de barra azul e pelo na mão DIREITA, o pano laranja amarrado na ESQUERDA.
A marreta Leonora vem do código (src/models/weapons.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'lirio.glb'
random.seed(1850)
AZUL, AZUL_D, CAS, CAS_L, PELO = '#24528c', '#183a68', '#3d434e', '#5b626e', '#cdc7ba'
COURO, COURO_D, PAD, CORR, OURO, ACO, CALCA = '#6b4531', '#432b1e', '#94805d', '#a48b60', '#d3a031', '#98a0a8', '#73766f'

C = Corpo('lirio', (1.04, 1.1, 1.03), '#e8c0a2', AZUL,
          [(-0.17, 0.215, 0.168), (-0.08, 0.205, 0.158), (0.0, 0.186, 0.142), (0.07, 0.176, 0.134), (0.17, 0.18, 0.134), (0.3, 0.208, 0.15), (0.4, 0.226, 0.156), (0.48, 0.222, 0.146), (0.56, 0.158, 0.116), (0.605, 0.095, 0.088), (0.625, 0.082, 0.079)],
          arm_r=(0.066, 0.056, 0.046), leg_r=(0.09, 0.072, 0.056), head_r=(0.134, 0.146, 0.16), peito=0.014, maos={'R': 'luva'},
          mats=lambda: {'luva': material('glove_lirio', '#ffffff', 0.7), 'arm': material('arms_lirio', '#ffffff', 0.8)})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P

# ================================================================ CALÇA, placas de gomos e sapatos
C.calca(CALCA, r=(0.112, 0.108, 0.094, 0.078), quadril=(0.192, 0.145, 0.115), barra=0.84, embola=1.4, dobras=1.1)
C.calcado('#5d3a26', '#2c1c12', cano=0.02, r_cano=0.056)
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    k, f = sk['k' + side], sk['foot' + side]
    T = arvores(C.calcas[side])
    e_ = (k.x, k.y)
    wk = lambda p, r='leg' + side: auto_weights(sk, p, r)
    zk = (k.z - hz) / H
    C.placa('caneleira' + side, T, 0.25 * sx, zk - 0.1, 1.9, 0.26, 4, COURO, PAD, wk, e_, 0.008, cravos=OURO)
    for t in (0.55, 0.72):
        C.anel_osso(f'canTira{side}{t}', side, t, 0.006, 0.0115, CORR, 'leg', objs=T)
    TS = arvores(C.part('bota' + side))
    for y0, w in ((-0.045, 0.011), (-0.075, 0.009)):  # as tiras do sapato
        pts = []
        for q in range(13):
            a = -1.8 + 3.6 * q / 12
            o_ = Vector((f.x, f.y + y0 * H, f.z + 0.008 * H))
            d = Vector((math.sin(a), 0.1 * math.cos(a), math.cos(a)))
            h_ = TS[0].ray_cast(o_ + d * 0.2 * H, -d)[0]
            if h_ is not None:
                pts.append(h_ + d * 0.003 * H)
        C.vc(f'sapT{side}{y0}', rod(pts, w * H, 6, flat=(lambda p, o_=o_: p - o_, 0.35)), CORR, 'couro', wk)
    C.anel_osso('meia' + side, side, 0.945, 0.062, 0.016, '#cfc8b8', 'leg', fl=0.7)
TR = arvores(C.calcas['R'])
wr = lambda p: {'lR': 1.0}
C.placa('coxaP', TR, -0.35, -0.2, 1.7, 0.2, 4, COURO, PAD, wr, (sk['lR'].x, 0), 0.008, cravos=OURO)
for t in (0.17, 0.27):
    C.anel_osso(f'coxaT{t}', 'R', t, 0.006, 0.0125, CORR, 'leg', objs=TR)

# ================================================================ TÚNICA azul: a gola em V amarrada, a barra e o emblema
def WTu(p):
    w = dict(C.WS(p))
    return w


T0 = arvores(C.shirt)
C.corta(C.shirt, lambda c: c.y < 0 and (c.z - hz) / H > 0.47 + abs(c.x) / H * 1.55)
smooth_border(C.shirt, 6)
colo = C.vc('colo', tube([(0, 0, hz + z * H, rx * H, ry * H) for z, rx, ry in ((0.36, 0.2, 0.137), (0.44, 0.208, 0.14), (0.5, 0.19, 0.132), (0.56, 0.146, 0.107), (0.6, 0.09, 0.083), (0.625, 0.078, 0.075))], 28), '#e8c0a2', 'pano', C.WC, sub=1)  # o peito de pele no decote
v_ = [C.sup(T0, a, 0.468 + abs(math.sin(a)) * 0.2 * 1.55, 0.004) for a in [-0.52 + 1.04 * i / 20 for i in range(21)]]
C.vc('debrumV', rod(v_, 0.0075 * H, 6), AZUL_D, 'pano', C.WC)
la = []
for i in range(4):  # o cadarço em zigue-zague
    z0, z1 = 0.488 + 0.022 * i, 0.51 + 0.022 * i
    x0, x1 = 0.012 + 0.0125 * i, 0.02 + 0.0125 * i
    s_ = 1 if i % 2 else -1
    f = lambda x, z: C.sup(T0, x / 0.14, z, 0.008)
    la.append(rod([f(-s_ * x0 * 1.2, z0), f(0, (z0 + z1) / 2), f(s_ * x1 * 1.2, z1)], 0.0032 * H, 5))
C.vc('cadarcoV', merge(*la), '#d8d2c4', 'pano', C.WC)
ch = []
for pts in (((-0.052, 0.375), (0.052, 0.375), (0.07, 0.26), (0.03, 0.262), (0.0, 0.33), (-0.03, 0.262), (-0.07, 0.26)),):  # o emblema branco: o trapézio com o V
    g = []
    for i in range(9):
        z = 0.378 - 0.118 * i / 8
        L_ = 0.05 + 0.024 * i / 8
        g.append([C.sup(T0, x / 0.147, z, 0.0025) for x in [(-L_ + 2 * L_ * j / 8) for j in range(9)]])
    ch.append(shell_grid(g, 0.003 * H))
C.vc('emblB', merge(*ch), '#dfe0da', 'pano', C.WC)
C.vc('emblV', merge(*[rod([C.sup(T0, x / 0.147, z, 0.005) for x, z in q], 0.0075 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.4)) for q in (((-0.045, 0.38), (-0.02, 0.33), (0, 0.262)), ((0.045, 0.38), (0.02, 0.33), (0, 0.262)), ((-0.018, 0.38), (0.0, 0.345), (0.018, 0.38)))]), AZUL, 'pano', C.WC)
colar = [C.sup(T0, a, z, 0.013) for a, z in ((-0.6, 0.585), (-0.36, 0.5), (-0.14, 0.42), (0, 0.395), (0.14, 0.42), (0.36, 0.5), (0.6, 0.585))]
C.vc('corrente', elos([catmull(colar, i / 40) for i in range(41)], 0.03, 0.003), ACO, 'metal', C.WC)
C.vc('placaV', merge(*[box(tuple(colar[3] + Vector((x * H, -0.018 * H, (-0.026 - dz) * H))), (0.024 * H, 0.005 * H, 0.042 * H), bevel=0.003) for x, dz in ((-0.007, 0), (0.009, 0.009))]), ACO, 'metal', C.WC)

# ================================================================ SOBRETUDO cinza-chumbo aberto, com pelo
C.coat(0.5, 0.34, [(-0.5, 0.95), (-0.1, 0.72), (0.08, 0.62), (0.3, 0.6), (0.46, 0.56), (0.58, 0.62)], m['pano'], m['pano'], lap=0.62, thick=0.013, mangas=False, solto=0.016, folds=1.35)
C.pinta(C.coat_obj, CAS, 1.2, barra=(-0.3, -0.52, '#2a2a2c'))
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), CAS_L)
C.pele('barraP', [p + Vector((p.x, p.y, 0)).normalized() * 0.006 * H + UP * 0.012 * H for p in C.grid[-1]], 0.038, PELO, C.WS, n=44, fora=outward((0, 0)), cai=0.7)
for side in ('L', 'R'):
    C.manga(side, AZUL, ate=0.5, r=(0.078, 0.082, 0.082, 0.083), dobras=1.1, target=1500, nome='tunica')
    C.manga(side, CAS, ate=0.27, r=(0.09, 0.096, 0.1, 0.1), dobras=0.8, target=1300)
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    wa = lambda p, r='arm' + side: auto_weights(sk, p, r)
    c = s.lerp(e, 0.56)
    C.pele('mangaPelo' + side, [c + D(q / 14 * TAU) * 0.092 * H for q in range(15)], 0.031, PELO, wa, n=15, fora=outward((c.x, c.y)), cai=0.5, seed=8 + sx)
    # a barra RASGADA da manga azul: tiras pontudas
    c = s.lerp(e, 0.98)
    ti = []
    for q in range(13):
        a = q / 13 * TAU
        L_ = random.uniform(0.035, 0.085)
        o_ = D(a)
        ti.append(rod([c + o_ * 0.079 * H + UP * 0.03 * H, c + o_ * 0.083 * H - UP * L_ * 0.5 * H, c + (o_ * 0.08 + D(a + 0.3) * 0.006) * H - UP * L_ * H], [0.021 * H, 0.017 * H, 0.002 * H], 6, flat=(outward((c.x, c.y)), 0.3)))
    C.vc('trapos' + side, merge(*ti), AZUL_D, 'pano', wa)
    # OMBREIRA: gomos acolchoados em cima do braço
    TM = arvores(C.part('manga' + side))
    zs = (s.z - hz) / H
    C.placa('ombreira' + side, TM, sx * 1.35, zs - 0.075, 2.3, 0.15, 3, COURO, PAD, wa, (s.x, s.y), 0.006, cravos=OURO)
    TO = arvores(C.part('manga' + side), C.part('ombreira' + side), C.part('ombreira' + side + 'G'))
    C.vc('ombT' + side, rod([C.sup(TO, q / 22 * TAU, zs - 0.135, 0.005, (s.x, s.y)) for q in range(23)], 0.0125 * H, 6, caps=False, flat=(outward((s.x, s.y)), 0.35)), CORR, 'couro', wa)
# a GOLA larga com o debrum e o pelo por trás
rows = C.gola('golaC', CAS, CAS_L, ((0.605, 0.115, 0.108, 0.05), (0.7, 0.098, 0.1, 0.05), (0.726, 0.108, 0.112, 0.05), (0.695, 0.158, 0.155, 0.075), (0.61, 0.212, 0.2, 0.13)), a0=0.6, thick=0.012)
C.pele('golaP', [p * 1.0 + Vector((p.x, p.y, 0)).normalized() * 0.02 * H - UP * 0.012 * H for p in rows[-1][3:-3]], 0.05, PELO, C.WC, n=34, fora=lambda p: Vector((p.x, p.y, 0.05)), cai=0.1, seed=3)
for s_ in (1, -1):
    C.vc(f'golaCr{s_}', merge(*[ellipsoid(tuple(rows[-1][i if s_ > 0 else -1 - i] + Vector((0, -0.01 * H, 0.012 * H))), (0.0075 * H,) * 3, 8, 6) for i in (1, 4)]), OURO, 'metal', C.WT)

# ================================================================ ARNÊS: as alças e as duas correias do peito
TC_ = arvores(C.coat_obj, C.shirt)
for s_ in (1, -1):
    C.placa(f'peitoral{s_}', TC_, s_ * 0.98, 0.43, 0.62, 0.15, 3, COURO, PAD, C.WC, None, 0.006)
    pts = [C.sup(TC_, s_ * a, z, 0.02) for a, z in ((0.86, 0.12), (0.82, 0.28), (0.76, 0.42), (0.78, 0.53))]
    C.fita(f'alca{s_}', pts, 0.0175, COURO)
    C.fita(f'alcaB{s_}', [C.sup(TC_, s_ * a, z, 0.026) for a, z in ((0.82, 0.24), (0.77, 0.38), (0.75, 0.47))], 0.0105, CORR, n=12)
    c = C.sup(TC_, s_ * 0.82, 0.27, 0.03)
    C.vc(f'fiv{s_}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.021, -0.017), (0.021, -0.017), (0.021, 0.017), (-0.021, 0.017), (-0.021, -0.017))], 0.0038 * H, 5), s_ * 0.82, c), ACO, 'metal', C.WC)
TX = arvores(C.coat_obj, C.shirt, C.part('peitoral1'), C.part('peitoral-1'))
for i, z in enumerate((0.452, 0.396)):
    C.fita(f'corr{i}', [C.sup(TX, a, z - 0.012 * math.cos(a), 0.012) for a in [-1.35 + 2.7 * q / 14 for q in range(15)]], 0.0145, CORR, fl=0.3, nf=outward((0, 0)))
C.vc('corrF', rod([C.sup(TX, 0, 0.44, 0.02) + Vector((x * H, 0, z * H)) for x, z in ((-0.019, -0.016), (0.019, -0.016), (0.019, 0.016), (-0.019, 0.016), (-0.019, -0.016))], 0.0036 * H, 5), ACO, 'metal', C.WC)
# nas costas, as alças em X
for s_ in (1, -1):
    C.fita(f'costas{s_}', [C.sup(TC_, s_ * a, z, 0.016) for a, z in ((2.35, 0.55), (2.8, 0.42), (-2.9, 0.28), (-2.4, 0.13))], 0.016, COURO)

# ================================================================ CINTURÃO alto com a pata, o rádio, o emblema e as bolsas
TB = arvores(C.shirt)
g = [[C.sup(TB, a, z, 0.012) for a in [-0.66 + 1.32 * j / 14 for j in range(15)]] for z in (0.22, 0.19, 0.13, 0.07, 0.04)]
C.vc('cinturao', shell_grid(g, 0.01 * H), COURO, 'couro', C.WC, var=0.2)
C.vc('cinturaoB', merge(rod(g[0], 0.006 * H, 6), rod(g[-1], 0.006 * H, 6)), COURO_D, 'couro', C.WC)
C.cinto('cinto', 0.045, 0.04, COURO_D, objs=arvores(C.shirt, C.coat_obj), off=0.012)
TB = arvores(C.part('cinturao'), C.part('cinto'), C.shirt)
for a in (-0.45, 0.22, 0.5):
    C.fita(f'pres{a}', [C.sup(TB, a, z, 0.006) for z in (0.235, 0.17, 0.1, 0.03, -0.1)], 0.0085, CORR, n=14)
c = C.sup(TB, 0.36, 0.165, 0.004)  # a PATA dourada
C.vc('pata', merge(ellipsoid(tuple(c + Vector((0, 0, -0.012 * H))), (0.016 * H, 0.006 * H, 0.012 * H), 10, 6), *[ellipsoid(tuple(c + Vector((x * H, 0, z * H))), (0.0058 * H, 0.005 * H, 0.011 * H), 8, 6) for x, z in ((-0.02, 0.006), (-0.0075, 0.016), (0.0075, 0.016), (0.02, 0.006))]), OURO, 'metal', C.WC)
c = C.sup(TB, -0.06, 0.13, 0.024)  # o RÁDIO com o nome
C.vc('radio', gira(C.bloco(0.062, 0.036, 0.12), -0.06, c), '#77808a', 'metal', C.WC, var=0.12)
C.vc('radioT', gira(merge(box((0, -0.0195 * H, 0.03 * H), (0.04 * H, 0.004 * H, 0.028 * H)), rod([Vector((-0.018 * H, 0, 0.055 * H)), Vector((-0.018 * H, 0, 0.14 * H))], 0.0045 * H, 6)), -0.06, c), '#22282e', 'metal', C.WC)
C.vc('radioN', gira(box((0, -0.0195 * H, 0.002 * H), (0.044 * H, 0.004 * H, 0.016 * H)), -0.06, c), '#2f86d0', 'metal', C.WC)
C.vc('radioG', gira(merge(*[box((0, -0.0195 * H, (-0.024 - 0.009 * k) * H), (0.036 * H, 0.004 * H, 0.005 * H)) for k in range(3)]), -0.06, c), '#d8b03a', 'metal', C.WC)
c = C.sup(TB, 0.0, 0.03, 0.024)  # o emblema dos Cinco
C.vc('embl', merge(ellipsoid(tuple(c), (0.025 * H, 0.012 * H, 0.024 * H), 12, 8), *[cone(tuple(c + Vector((s_ * 0.018 * H, 0, 0.004 * H))), tuple(c + Vector((s_ * 0.05 * H, 0.004 * H, (0.018 + 0.016 * q) * H))), 0.007 * H, 5) for s_ in (1, -1) for q in (0, 1)]), OURO, 'metal', C.WC, var=0.2)
C.vc('emblO', merge(*[ellipsoid(tuple(c + Vector((x * H, -0.0105 * H, 0.002 * H))), (0.007 * H, 0.003 * H, 0.005 * H), 8, 6) for x in (-0.009, 0.009)]), '#4a3410', 'metal', C.WC)
for i, (a, z, w, h_, d) in enumerate(((0.62, 0.075, 0.075, 0.13, 0.05), (1.02, 0.06, 0.08, 0.11, 0.05), (1.5, 0.05, 0.09, 0.1, 0.045), (-1.5, 0.05, 0.09, 0.11, 0.05), (2.4, 0.05, 0.1, 0.1, 0.045), (-2.4, 0.05, 0.1, 0.1, 0.045))):
    C.bolsa(f'bolsa{i}', a, C.sup(TB, a, z), w, h_, d, COURO, PAD if i == 1 else '#7a523b', None if i == 1 else None)
c = C.sup(TB, -0.62, 0.05, 0.036)  # o toca-fitas
C.vc('gravador', gira(C.bloco(0.07, 0.045, 0.1), -0.62, c), '#8b939b', 'metal', C.WC, var=0.12)
C.vc('gravT', gira(box((0.004 * H, -0.024 * H, 0.012 * H), (0.044 * H, 0.004 * H, 0.05 * H)), -0.62, c), '#7fb0c0', 'metal', C.WC)
c = C.sup(TB, -1.02, 0.07, 0.042)  # o saquinho com as FLORES
C.vc('saco', rod([c + UP * z * H for z in (-0.06, -0.045, 0.0, 0.03, 0.042)], [r * H for r in (0.012, 0.034, 0.035, 0.024, 0.03)], 12), '#9a9a8a', 'couro', C.WC)
fl = {'#d8383a': (0.012, 0.0), '#8a4ac0': (-0.014, 0.012), '#e8e4e0': (0.0, 0.03)}
for i, (cor, (dx, dz)) in enumerate(fl.items()):
    o_ = c + D(-1.02) * 0.016 * H + Vector((dx * H, 0, (0.062 + dz) * H))
    C.vc(f'flor{i}', merge(*[ellipsoid(tuple(o_ + Vector((math.cos(t) * 0.01 * H, 0, math.sin(t) * 0.01 * H))), (0.0085 * H, 0.006 * H, 0.0085 * H), 6, 5) for t in [q / 5 * TAU for q in range(5)]]), cor, 'pano', C.WC)

# ================================================================ BRAÇOS: a luva da direita, o pano laranja da esquerda, ataduras
eR, hR, eL, hL = sk['eR'], sk['handR'], sk['eL'], sk['handL']
wR, wL = (lambda p: auto_weights(sk, p, 'armR')), (lambda p: auto_weights(sk, p, 'armL'))
C.vc('luvaC', rod([eR.lerp(hR, t) for t in (0.72, 0.76, 0.9, 1.0)], [0.062 * H, 0.064 * H, 0.058 * H, 0.054 * H], 18), '#6a4428', 'couro', wR, var=0.15)
C.vc('luvaF', merge(*[rod([eR.lerp(hR, t) + D(q / 20 * TAU) * r * H for q in range(21)], 0.0075 * H, 6, caps=False) for t, r in ((0.78, 0.064), (0.93, 0.057))]), AZUL, 'pano', wR)
c = eR.lerp(hR, 0.68)
C.pele('luvaP', [c + D(q / 12 * TAU) * 0.062 * H for q in range(13)], 0.022, PELO, wR, n=13, fora=outward((c.x, c.y)), cai=-0.3)
c = hR + Vector((-0.062 * H, 0, -0.045 * H))
C.vc('luvaPata', merge(ellipsoid(tuple(c), (0.005 * H, 0.016 * H, 0.013 * H), 8, 6), *[ellipsoid(tuple(c + Vector((0, y * H, z * H))), (0.005 * H, 0.006 * H, 0.009 * H), 6, 5) for y, z in ((-0.02, 0.012), (-0.007, 0.02), (0.007, 0.02), (0.02, 0.012))]), OURO, 'metal', lambda p: {'handR': 1.0})
for t in (0.3, 0.42, 0.52):
    C.anel_osso(f'atadura{t}', 'R', 0.5 + t / 2, 0.066 - t * 0.012, 0.017, '#d9cfb8', fl=0.3, incl=0.008 * (1 if t == 0.42 else -1))
for i, t in enumerate((0.8, 0.88, 0.96)):  # o pano laranja enrolado
    C.anel_osso(f'panoL{i}', 'L', 0.5 + t / 2, 0.062 - 0.003 * i, 0.021, '#cf7426', mat='pano', fl=0.45, incl=0.012 * (1 if i % 2 else -1))
n_ = eL.lerp(hL, 0.92) + D(0.9) * 0.074 * H
C.vc('panoNo', ellipsoid(tuple(n_), (0.02 * H,) * 3, 8, 6), '#b8621c', 'pano', wL)
C.vc('panoP', merge(*[rod([n_, n_ + Vector((dx, dy, -0.05)) * H, n_ + Vector((dx * 1.7, dy * 0.6, -0.13 - 0.03 * k)) * H], [0.012 * H, 0.019 * H, 0.004 * H], 6, flat=(lambda p: D(0.9), 0.3)) for k, (dx, dy) in enumerate(((0.02, -0.01), (-0.012, -0.03), (0.03, 0.02)))]), '#cf7426', 'pano', wL)

# ================================================================ CABELO: para trás, pontudo, até o ombro
C.hair_tools((180, 62))
CAB, CAB_R = '#a57d3e', '#57401d'
low = lambda a: lk(abs(a), [(0, 47), (34, 43), (58, 26), (76, 8), (98, 0), (130, -22), (180, -34)])
C.calota(low, '#7d5d2d', 0.026)
M = []
i = 0
for a in range(-176, 184, 13):  # a cortina de trás e dos lados
    if abs(a) < 82:
        continue
    i += 1
    M.append(C.mecha(a, -0.25 + random.uniform(-0.03, 0.02), 0.029, onda=0.005, fase=i * 1.3, da=random.uniform(-6, 6), rx=0.15, ry=0.15, tip=0.03, el=20))
for a in range(-168, 180, 22):  # a camada de cima, com pontas viradas para fora
    if abs(a) < 88:
        continue
    i += 1
    M.append(C.mecha(a, -0.15 + random.uniform(-0.04, 0.03), 0.022, onda=0.006, fase=i, off=0.046, rx=0.19, ry=0.18, tip=0.02, el=20))
for q in (1, -1):
    for a, zf, r, o_ in ((66, -0.17, 0.02, 0.034), (76, -0.235, 0.023, 0.036), (56, -0.1, 0.0155, 0.032)):  # emoldurando o rosto
        M.append(C.lock([C.on(q * (a - 34), 50, 0.03), C.on(q * (a - 14), 44, 0.05), C.on(q * a, 26, 0.045), C.on(q * (a + 2), 4, o_), C.on(q * (a - 1), -16, o_ * 0.9), Vector((hc.x + q * math.sin(a * D2R) * 0.142 * H, hc.y - math.cos(a * D2R) * 0.15 * H, hc.z + zf * H))], r, 7, 0.45, r0=0.6, tip=0.03))
    for a0, a1, el, r in ((3, 14, 47, 0.021), (10, 32, 47, 0.023), (18, 56, 46, 0.024), (27, 78, 43, 0.024), (38, 96, 38, 0.023)):  # o topete: sobe na linha da testa e vai para trás
        M.append(C.lock([C.on(q * a0, el - 1, 0.012), C.on(q * (a0 + 2), el + 9, 0.052), C.on(q * (a0 + a1) / 2, 72, 0.062), C.on(q * (a1 + 60), 66, 0.052), C.on(q * (a1 + 76), 40, 0.045)], r, 7, 0.5, r0=0.65, tip=0.04))
for a, el, de in ((-150, 60, 20), (-60, 72, -14), (40, 74, 12), (110, 66, 18), (160, 62, -10), (-100, 60, 14)):  # fios espetados no alto
    M.append(C.lock([C.on(a, el, 0.04), C.on(a + de, el - 12, 0.075), C.on(a + de * 1.6, el - 24, 0.098)], 0.011, 5, 0.6, r0=0.8, tip=0.03))
C.cabelo(M, CAB, raiz=CAB_R)
C.vc('mechaL', C.lock([C.on(-8, 47, 0.03), C.on(-20, 42, 0.05), C.on(-32, 24, 0.034), C.on(-34, 6, 0.026)], 0.0095, 6, 0.55, r0=0.5, tip=0.04), '#cf6f24', 'pelo', region='head')
C.fim(OUT)
