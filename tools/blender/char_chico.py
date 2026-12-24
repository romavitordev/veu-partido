"""
FRANCISCO "CHICO" ALBUQUERQUE — public/models/chico.glb (Os Cinco, o Técnico; 1,47 m)
REFEITO na v7.16 pelas artes da wiki (corpo inteiro, miniatura e combate), sobre corpo_lib.py. O que as artes mostram:
  · cabelo castanho ONDULADO até o ombro, jogado para trás, com a mecha enrolada caindo na testa;
  · o VISOR holográfico numa faixa só, com a peça de metal do lado esquerdo e o fio azul; fones laranja no pescoço;
  · camiseta PRETA da The Pression de gola e estampa laranja; manga LARANJA comprida só no braço direito, a esquerda curta
    com a barra laranja dobrada, luva de couro e as pulseiras;
  · colete de alças de couro e lona, o rádio no peito esquerdo; o cinto com duas fileiras de bolsas e a pochete;
  · calça cinza-esverdeada LARGA, embolada dentro dos coturnos pretos de cadarço branco;
  · a bolsa de tecnologia no quadril esquerdo com o painel verde aceso e a corneta de latão.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'chico.glb'
random.seed(1470)
PRETO, LAR, LAR_D, LONA, COURO, COURO_D, OURO, ACO, CALCA = '#2a2a2e', '#d0762a', '#9c4f18', '#a8916a', '#6e4a34', '#432c20', '#cf9c36', '#9aa2aa', '#74786a'

C = Corpo('chico', (0.9, 0.95, 0.82), '#eac6ac', PRETO,
          [(0.0, 0.158, 0.118), (0.07, 0.15, 0.112), (0.17, 0.15, 0.112), (0.3, 0.166, 0.122), (0.4, 0.178, 0.127), (0.48, 0.174, 0.12), (0.56, 0.13, 0.1), (0.605, 0.085, 0.078), (0.62, 0.078, 0.073)],
          arm_r=(0.05, 0.043, 0.037), leg_r=(0.08, 0.064, 0.05), head_r=(0.14, 0.148, 0.158), peito=0.005, maos={'L': 'luva'},
          mats=lambda: {'luva': material('glove_chico', '#8a5a34', 0.7), 'verde': material('scanner_glow_chico', '#5aff7a', 0.3, emission='#3aff5a', strength=1.6)})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P

# ================================================================ CALÇA larga nos COTURNOS
C.calca(CALCA, r=(0.108, 0.108, 0.1, 0.092), quadril=(0.186, 0.138, 0.115), barra=0.56, embola=1.6, dobras=1.15)
C.calcado('#242428', '#4a3626', cano=0.175, cadarco='#d8d4c8', r_cano=0.063, boca=COURO, larg=1.02)
for side in ('L', 'R'):
    C.anel_osso('cotTira' + side, side, 0.8, 0.068, 0.0105, COURO, 'leg')

# ================================================================ CAMISETA preta: gola laranja, estampa, mangas
T0 = arvores(C.shirt)
C.vc('golaT', rod([C.sup(T0, a, 0.588 - 0.035 * max(0, math.cos(a)) ** 2, 0.004) for a in [q / 30 * TAU for q in range(31)]], 0.0105 * H, 7, caps=False), LAR, 'pano', C.WC)
# a estampa: letras quebradas da banda, em laranja
est = []
for x0, tr in ((-0.075, ((0, 1, 0, 0), (0, 1, 0.02, 1), (0.02, 1, 0.02, 0.5), (0, 0.5, 0.02, 0.5))), (-0.042, ((0, 0, 0, 1), (0, 1, 0.02, 0.4), (0.02, 0.4, 0.02, 1))), (-0.008, ((0, 0, 0.011, 1), (0.011, 1, 0.022, 0), (0.005, 0.4, 0.018, 0.4))), (0.028, ((0, 1, 0.022, 1), (0.011, 1, 0.011, 0))), (0.062, ((0, 0, 0, 1), (0, 1, 0.02, 0.9), (0, 0.5, 0.016, 0.5), (0, 0, 0.02, 0.05)))):
    for x1, z1, x2, z2 in tr:
        for dz, h in ((0.44, 0.05), (0.372, 0.04)):
            f = lambda x, z: C.sup(T0, (x0 + x) / 0.128, dz + z * h, 0.003)
            est.append(rod([f(x1, z1), f((x1 + x2) / 2, (z1 + z2) / 2), f(x2, z2)], 0.0034 * H, 5))
C.vc('estampa', merge(*est), LAR, 'pano', C.WC)
C.manga('R', LAR, ate=0.95, r=(0.066, 0.063, 0.061, 0.05), punho=LAR_D, dobras=1.25)
C.manga('R', PRETO, ate=0.2, r=(0.075, 0.077, 0.077, 0.077), punho='#1c1c20', dobras=0.6, nome='ombro', target=1100)
C.manga('L', PRETO, ate=0.4, r=(0.072, 0.073, 0.072, 0.072), dobras=0.8, target=1500)
e, h = sk['eL'], sk['handL']
wl = lambda p: auto_weights(sk, p, 'armL')
s = sk['sL']
d_ = [[s.lerp(e, t) + D(q / 22 * TAU) * r * H + UP * 0.006 * H * math.sin(q * 0.6) for q in range(23)] for t, r in ((0.7, 0.072), (0.72, 0.08), (0.88, 0.079), (0.92, 0.073), (0.9, 0.064))]
C.vc('dobraL', shell_grid(d_[::-1], 0.007 * H), LAR, 'pano', wl, sub=1)
# luva de couro com o cano e as pulseiras (espinhos, couro trançado e o visor)
hl = e.lerp(h, 0.9)
C.vc('luvaC', rod([e.lerp(h, 0.84), e.lerp(h, 0.92), h], [0.049 * H, 0.046 * H, 0.043 * H], 16), COURO, 'couro', wl)
for t, r, c, w in ((0.6, 0.05, COURO_D, 0.0085), (0.66, 0.051, LAR_D, 0.007), (0.735, 0.051, '#1c1c20', 0.0115)):
    C.anel_osso(f'puls{t}', 'L', 0.5 + t / 2, r, w, c)
c = e.lerp(h, 0.735)
C.vc('espinhos', merge(*[cone(tuple(c + D(a) * 0.052 * H), tuple(c + D(a) * 0.071 * H), 0.007 * H, 5) for a in [i / 9 * TAU for i in range(9)]]), ACO, 'metal', wl)
C.vc('visorP', gira(C.bloco(0.036, 0.014, 0.03), 1.4, e.lerp(h, 0.63) + D(1.4) * 0.056 * H), ACO, 'metal', wl)

# ================================================================ COLETE de alças: couro nos ombros, lona na frente
T1 = arvores(C.shirt, C.part('mangaL'), C.part('ombroR'))
for q in (1, -1):
    g = []
    for z, a0, a1 in ((0.5, 0.62, 1.05), (0.545, 0.72, 1.25), (0.585, 0.85, 1.5)):
        g.append([C.sup(T0, q * (a0 + (a1 - a0) * j / 5), z, 0.012) for j in range(6)])
    g.append([P(q * (0.088 + 0.012 * j), 0.0, 0.628 - 0.004 * j) for j in range(6)])
    for z, a0, a1 in ((0.575, 2.3, 1.65), (0.5, 2.5, 2.0), (0.42, 2.6, 2.1)):
        g.append([C.sup(T0, q * (a0 + (a1 - a0) * j / 5), z, 0.012) for j in range(6)])
    g = [[catmull([r[j] for r in g], i / 14) for j in range(6)] for i in range(15)]
    C.vc(f'couroO{q}', shell_grid([r if q > 0 else r[::-1] for r in g], 0.01 * H), COURO, 'couro', C.WC, var=0.2)
    C.fita(f'lona{q}', [C.sup(T1, q * a, z, 0.02) for a, z in ((0.9, 0.53), (0.78, 0.42), (0.66, 0.28), (0.6, 0.12))], 0.0125, LONA)
    c = C.sup(T0, q * 0.72, 0.36, 0.026)
    C.vc(f'fivela{q}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.017, -0.012), (0.017, -0.012), (0.017, 0.012), (-0.017, 0.012), (-0.017, -0.012))], 0.0034 * H, 5), q * 0.72, c), ACO, 'metal', C.WC)
C.fita('diag', [C.sup(T0, a, z, 0.017) for a, z in ((-0.75, 0.42), (-0.35, 0.32), (0.1, 0.22), (0.55, 0.12))], 0.0115, LONA)
C.fita('diag2', [C.sup(T0, a, z, 0.019) for a, z in ((0.62, 0.34), (0.2, 0.24), (-0.3, 0.15))], 0.0105, COURO)
# o RÁDIO no peito esquerdo, com o cabo descendo até a bolsa
a = 0.68
c = C.sup(T0, a, 0.42, 0.036)
C.vc('radio', gira(C.bloco(0.062, 0.036, 0.115), a, c), '#7d868e', 'metal', C.WC, var=0.12)
C.vc('radioT', gira(merge(box((0, -0.019 * H, 0.032 * H), (0.044 * H, 0.004 * H, 0.03 * H)), *[box((0, -0.019 * H, (-0.032 - 0.009 * k) * H), (0.036 * H, 0.004 * H, 0.004 * H)) for k in range(3)]), a, c), '#232a30', 'metal', C.WC)
C.vc('radioP', gira(merge(box((0, -0.02 * H, 0.002 * H), (0.032 * H, 0.004 * H, 0.012 * H)), rod([Vector((0, -0.021 * H, 0.022 * H)), Vector((0.011 * H, -0.021 * H, 0.04 * H))], 0.0022 * H, 4)), a, c), '#d84a34', 'metal', C.WC)
C.vc('radioA', gira(rod([Vector((0.019 * H, 0, 0.05 * H)), Vector((0.019 * H, 0, 0.12 * H))], 0.0045 * H, 6), a, c), '#1c1c20', 'metal', C.WC)

# ================================================================ CINTO: duas fileiras de bolsas, a pochete, o emblema
C.cinto('cinto', 0.05, 0.05, COURO_D, off=0.012, incl=-0.01)
TC = arvores(C.part('cinto'), C.shirt)
for i, (a, z, w, h_, d) in enumerate(((-0.28, 0.125, 0.062, 0.115, 0.045), (-0.72, 0.13, 0.066, 0.12, 0.048), (-1.15, 0.12, 0.066, 0.11, 0.046), (1.75, 0.05, 0.09, 0.1, 0.045), (2.5, 0.05, 0.1, 0.1, 0.045), (-2.2, 0.05, 0.1, 0.1, 0.045), (3.14, 0.055, 0.1, 0.085, 0.04))):
    C.bolsa(f'bolsa{i}', a, C.sup(TC, a, z), w, h_, d, COURO, '#7f5a41', LONA if i in (0, 1, 3) else None)
a = -0.62  # a POCHETE larga, com o zíper
rows = []
for z, o_ in ((0.075, 0.012), (0.07, 0.034), (0.045, 0.052), (0.015, 0.055), (-0.012, 0.04), (-0.022, 0.014)):
    rows.append([C.sup(TC, a + (q / 12 - 0.5) * 1.5, z + 0.012 * math.cos((q / 12 - 0.5) * 3), o_ * (0.35 + 0.65 * math.sin(math.pi * (0.06 + 0.88 * q / 12)) ** 0.5)) for q in range(13)])
C.vc('pochete', shell_grid(rows, 0.008 * H), '#5c3d2c', 'couro', C.WT, var=0.2, sub=1)
C.vc('ziper', rod([C.sup(arvores(C.part('pochete')), a + (q / 10 - 0.5) * 1.1, 0.05 + 0.012 * math.cos((q / 10 - 0.5) * 3), 0.003) for q in range(11)], 0.0038 * H, 5), ACO, 'metal', C.WT)
c = C.sup(TC, 0.42, 0.055, 0.014)
C.vc('emblema', merge(ellipsoid(tuple(c), (0.022 * H, 0.01 * H, 0.03 * H), 12, 8), *[ellipsoid(tuple(c + Vector((math.sin(t) * 0.02 * H, -0.004 * H, math.cos(t) * 0.028 * H))), (0.0075 * H,) * 3, 6, 5) for t in [i / 7 * TAU for i in range(7)]]), OURO, 'metal', C.WT, var=0.2)
# a COXA DIREITA: a bolsa de lona com a chave inglesa e as duas correias
TR = arvores(C.calcas['R'])
er = (sk['lR'].x, sk['lR'].y)
wt = lambda p: {'lR': 1.0}
for k, z in enumerate((-0.1, -0.235)):
    C.anel_osso(f'coxa{k}', 'R', (0.02 - 0 + (-z - 0.02)) / 0.9 * 1.0, 0.006, 0.0125, COURO, 'leg', objs=TR)
g = [[C.sup(TR, -0.95 + (q / 8 - 0.5) * 1.6, -0.09 - 0.15 * t, 0.018 + 0.012 * math.sin(math.pi * t), er) for q in range(9)] for t in [i / 5 for i in range(6)]]
C.vc('coxaB', shell_grid(g, 0.012 * H), LONA, 'couro', wt, var=0.2)
C.vc('coxaBt', rod(g[0], 0.011 * H, 6), COURO, 'couro', wt)
c = C.sup(TR, -0.75, -0.14, 0.044, er)
C.vc('chave', gira(merge(rod([Vector((0, 0, -0.06 * H)), Vector((0, 0, 0.03 * H))], 0.0075 * H, 6), rod([Vector((-0.017 * H, 0, 0.066 * H)), Vector((-0.019 * H, 0, 0.042 * H)), Vector((0, 0, 0.026 * H)), Vector((0.019 * H, 0, 0.042 * H)), Vector((0.017 * H, 0, 0.066 * H))], 0.0085 * H, 6)), -0.75, c), ACO, 'metal', wt)

# ================================================================ BOLSA DE TECNOLOGIA no quadril esquerdo
a = 1.32
wx = lambda p: {'hips': 0.75, 'lL': 0.25}
c = P(0.262, -0.055, -0.1)
R = Matrix.Rotation(a, 3, 'Z')
G = lambda x, y, z: c + R @ Vector((x * H, y * H, z * H))
C.vc('tec', gira(C.bloco(0.17, 0.09, 0.2), a, c), COURO, 'couro', wx, var=0.2, sub=1)
C.vc('tecT', gira(C.bloco(0.18, 0.1, 0.05), a, c + UP * 0.1 * H), LONA, 'couro', wx, var=0.15)
C.vc('tecCx', gira(C.bloco(0.14, 0.075, 0.07), a, c + UP * 0.142 * H), '#6e767e', 'metal', wx, var=0.15)
b.add('tecLuz', gira(merge(box((-0.03 * H, -0.039 * H, 0.0), (0.05 * H, 0.004 * H, 0.026 * H)), box((0.03 * H, -0.039 * H, 0.012 * H), (0.014 * H, 0.004 * H, 0.01 * H))), a, c + UP * 0.142 * H), m['verde'], region='body', subdiv=0, weight_fn=wx)
C.vc('tecBt', gira(merge(*[ellipsoid(((0.02 + 0.018 * k) * H, -0.04 * H, -0.012 * H), (0.006 * H,) * 3, 6, 5) for k in range(3)]), a, c + UP * 0.142 * H), '#c84034', 'metal', wx)
q0, q1 = G(0.03, -0.045, 0.02), G(0.03, -0.11, 0.02)
dr = (q1 - q0).normalized()
C.vc('corneta', merge(rod([q0 + dr * t * H for t in (0, 0.012, 0.03, 0.05, 0.058, 0.056)], [r * H for r in (0.014, 0.017, 0.03, 0.052, 0.056, 0.048)], 16), rod([q0 + dr * 0.05 * H, q0 + dr * 0.105 * H], [0.006 * H, 0.0022 * H], 6)), OURO, 'metal', wx, var=0.2)
C.vc('cornetaP', ellipsoid(tuple(q0 + dr * 0.108 * H), (0.0075 * H,) * 3, 8, 6), '#d84a34', 'metal', wx)
C.vc('fios', merge(rod([catmull([G(-0.04, -0.04, 0.12), G(-0.09, -0.07, 0.02), G(-0.05, -0.06, -0.08), G(0.0, -0.045, -0.05)], i / 12) for i in range(13)], 0.0045 * H, 6), rod([catmull([C.sup(T0, 0.62, 0.36, 0.05), C.sup(T0, 0.4, 0.22, 0.045), C.sup(TC, 0.75, 0.06, 0.055), G(-0.05, -0.045, 0.13)], i / 16) for i in range(17)], 0.0045 * H, 6)), '#1c1c20', 'couro', C.WT)
C.vc('fioAzul', rod([catmull([G(0.03, -0.04, 0.12), G(0.085, -0.055, 0.05), G(0.05, -0.05, -0.06)], i / 10) for i in range(11)], 0.004 * H, 6), '#2f6fc0', 'couro', wx)
C.fita('alcaTec', [G(0, 0.02, 0.11), C.sup(T1, 1.5, 0.2, 0.05), C.sup(T1, 1.05, 0.44, 0.03), P(0.115, 0.0, 0.645), C.sup(T1, 2.4, 0.45, 0.03), C.sup(T1, 1.9, 0.18, 0.045), G(0, 0.045, 0.1)], 0.0125, LONA)

# ================================================================ FONES laranja no pescoço
arc = [Vector((math.sin(a) * 0.098 * H, -math.cos(a) * 0.09 * H + 0.012 * H, hz + (0.638 + 0.012 * -math.cos(a)) * H)) for a in [0.75 + (TAU - 1.5) * i / 22 for i in range(23)]]
wn = lambda p: {'chest': 0.7, 'neck': 0.3}
C.vc('fone', rod(arc, 0.0095 * H, 6, flat=(outward((0, 0)), 0.6)), '#2a2a2e', 'couro', wn)
for q, p in ((1, arc[0]), (-1, arc[-1])):
    n_ = Vector((q * 0.55, -0.8, -0.1)).normalized()
    C.vc(f'foneC{q}', rod([p + n_ * t * H for t in (-0.018, -0.012, 0.012, 0.02)], [r * H for r in (0.028, 0.036, 0.036, 0.026)], 14), LAR, 'couro', wn)
    C.vc(f'foneD{q}', rod([p + n_ * t * H for t in (0.017, 0.025)], 0.019 * H, 12), OURO, 'metal', wn)
    C.vc(f'foneE{q}', rod([p - n_ * t * H for t in (0.012, 0.028)], [0.033 * H, 0.03 * H], 14), '#232326', 'couro', wn)

# ================================================================ CABELO ondulado até o ombro, para trás, com a mecha na testa
C.hair_tools((0, 66))
CAB, CAB_R = '#694630', '#2e1b12'
low = lambda a: lk(abs(a), [(0, 52), (35, 46), (58, 30), (76, 6), (96, 0), (128, -24), (180, -36)])
C.calota(low, '#4a2e1e', 0.034)
M = []
i = 0
for a in range(-180, 180, 14):  # a camada de baixo, comprida
    if abs(a) < 68:
        continue
    i += 1
    M.append(C.mecha(a, -0.27 + random.uniform(-0.035, 0.03), 0.031 + random.uniform(-0.003, 0.004), onda=0.017, fase=i * 1.3, da=random.uniform(-7, 7), rx=0.158, ry=0.156, tip=0.04))
for a in list(range(-172, 180, 21)):  # a de cima, mais curta e desencontrada, com as pontas virando para fora
    if abs(a) < 60:
        continue
    i += 1
    M.append(C.mecha(a, -0.13 + random.uniform(-0.05, 0.05), 0.024, onda=0.02, fase=i * 2.1, off=0.05, rx=0.196, ry=0.186, da=random.uniform(-12, 12), tip=0.03))
for q in (1, -1):  # a frente: levanta na testa e cai de lado por cima da faixa do visor
    for a, zf, r, o_ in ((52, -0.1, 0.022, 0.05), (62, -0.2, 0.024, 0.044), (73, -0.24, 0.024, 0.04)):
        M.append(C.mecha(q * a, zf, r, onda=0.017, fase=a + q, off=o_, el=34, rx=0.158, ry=0.15, tip=0.03))
    for a0, a1, r in ((6, 40, 0.026), (14, 58, 0.027), (26, 76, 0.027), (3, 24, 0.022)):  # o topete jogado para trás
        M.append(C.lock([C.on(q * a0 * 1.4, 50, 0.02), C.on(q * a0 * 1.5, 61, 0.064), C.on(q * (a0 + a1) * 0.7, 72, 0.066), C.on(q * (a1 + 60), 62, 0.056), C.on(q * (a1 + 80), 38, 0.046)], r, 7, 0.5, r0=0.7, tip=0.05))
# a mecha enrolada na testa
M.append(C.lock([C.on(-4, 58, 0.05), C.on(-13, 50, 0.066), C.on(-18, 36, 0.052), C.on(-14, 22, 0.042), C.on(-6, 21, 0.04), C.on(-7, 28, 0.045)], 0.0125, 6, 0.6, r0=0.9, tip=0.1))
C.cabelo(M, CAB, raiz=CAB_R)

# ================================================================ o VISOR holográfico, a peça de metal, o fio
holo = ('#3aa0c8', '#5a62d8', '#b04ac0', '#e8603a', '#e8b23a', '#5ac878', '#3a9ad0', '#8a5ad8')
g = [[C.on(a, el, 0.024 + 0.008 * math.sin(math.pi * j / 4)) for a in range(-62, 63, 6)] for j, el in enumerate((47, 42, 36.5, 31, 26))]


def arco(p):
    t = (math.atan2(p.x, -(p.y - hc.y)) / D2R + 62) / 124 * 6.6
    i_ = max(0, min(6, int(t)))
    k = min(1.0, max(0.0, t - i_))
    return lin(holo[i_]).lerp(lin(holo[i_ + 1]), k) * (1.15 if (p.z - hc.z) > 0.1 * H else 0.85)


v = C.b.add('visor', shell_grid(g, 0.008 * H), m['metal'], region='head', subdiv=1)
C.pinta(v, arco, 0.2, 0.0)
C.vc('visorB', rod(g[0] + [r[-1] for r in g[1:]] + g[-1][::-1] + [r[0] for r in g[::-1][1:]], 0.0042 * H, 5), '#d8dce0', 'metal', region='head')
C.vc('visorF', rod([C.at(C.dir(a, 36 - 12 * smoothstep(60, 150, min(a, 360 - a))), 0.03) for a in list(range(60, 301, 12))], 0.017 * H, 6, flat=(lambda p: p - hc, 0.25)), '#2a2a2e', 'couro', region='head')
c = C.on(66, 34, 0.05)
C.vc('peca', gira(merge(C.bloco(0.06, 0.05, 0.07), rod([Vector((0, 0, 0.03 * H)), Vector((0, 0, 0.055 * H))], 0.012 * H, 8)), 68 * D2R, c), ACO, 'metal', region='head', var=0.15)
C.vc('pecaP', gira(merge(box((0, -0.026 * H, 0.012 * H), (0.036 * H, 0.004 * H, 0.012 * H)), box((0, -0.026 * H, -0.012 * H), (0.036 * H, 0.004 * H, 0.006 * H))), 68 * D2R, c), '#3a4148', 'metal', region='head')
C.vc('pecaF', rod([catmull([c + UP * -0.03 * H, C.on(80, 4, 0.05), C.on(90, -14, 0.06), C.on(100, 0, 0.066), C.on(98, 18, 0.056)], i / 14) for i in range(15)], 0.0052 * H, 6), '#2f6fc0', 'couro', region='head')
# cavanhaque ralo e o piercing da sobrancelha já vêm no rosto (face_chico); o brinco de Conhecimento
C.vc('brinco', merge(ellipsoid(tuple(C.on(94, -20, 0.012)), (0.008 * H,) * 3, 8, 6), cone(tuple(C.on(94, -24, 0.012)), tuple(C.on(94, -36, 0.014)), 0.007 * H, 6)), OURO, 'metal', region='head')
C.fim(OUT)
