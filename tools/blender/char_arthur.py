"""
ARTHUR CERVERO (Calamidade) — public/models/arthur.glb (1,65 m, baixo e forte; só tem o braço DIREITO)
REFEITO pelas miniaturas de Calamidade da wiki (a de pé e a em combate), sobre corpo_lib.py. O que elas mostram:
  · cabelo castanho penteado para TRÁS e preso num rabinho, comprido na nuca, com as mechas BRANCAS largas;
  · barba cheia GRISALHA com o bigode castanho; a cicatriz e os olhos de cores diferentes (textura face_abutre);
  · camisa creme de gola aberta, as duas pontas da fralda saindo por baixo do colete; manga direita dobrada no cotovelo;
    a esquerda VAZIA, comprida, com o punho murcho;
  · COLETE preto de botões com os bolsos, o brasão dos Gaudérios Abutres no lado esquerdo e a alça da capa em diagonal;
  · calça cinza larga com as correias, embolada em COTURNOS pretos de cadarço.
A capa de guitarra, a sniper, a Arma de Sangue e os olhos do Rebirth são de código (models/props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'arthur.glb'
random.seed(2207)
PELE, CREME, CREME_D, COL, COL_L, CAL, PRETO, ACO = '#c09a80', '#d8d1b0', '#a89f7c', '#2f2f35', '#4a4a52', '#4b4b50', '#232327', '#9a9aa0'

PERFIL = [(-0.06, 0.182, 0.138), (0.03, 0.176, 0.136), (0.13, 0.174, 0.134), (0.27, 0.186, 0.138), (0.39, 0.2, 0.144), (0.47, 0.196, 0.136), (0.555, 0.146, 0.11), (0.6, 0.094, 0.086), (0.62, 0.082, 0.077)]
C = Corpo('abutre', (1.0, 1.06, 0.93), PELE, CREME, PERFIL, arm_r=(0.06, 0.053, 0.045), leg_r=(0.09, 0.072, 0.056), head_r=(0.136, 0.147, 0.157), peito=0.012, bracos=('R',),
          mats=lambda: {'mao': material('hand_abutre', '#ffffff', 0.8)}, maos={'R': 'mao'})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
# a gola aberta: a pele do peito aparece no V
C.decote(lambda z: max(0.02, (z - 0.43) * 3.6))

# ================================================================ CALÇA larga com as correias, os COTURNOS
C.calca(CAL, r=(0.108, 0.113, 0.106, 0.096), quadril=(0.196, 0.152, 0.118), barra=0.5, embola=1.8, dobras=1.35)
C.calcado(PRETO, '#17171a', cano=0.2, cadarco='#77777c', r_cano=0.068, boca='#1b1b1e', larg=1.08, alto_sola=0.03)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    l, k = sk['l' + side], sk['k' + side]
    for j, t in enumerate((0.17, 0.33)):
        C.anel_osso(f'correia{side}{j}', side, t, 0.004, 0.0105, PRETO, 'leg', objs=T, incl=0.012 * s * (-1) ** j)
    C.bolsa('cargo' + side, s * 1.45, C.sup(T, s * 1.45, -0.21, 0, (l.x, l.y)), 0.105, 0.12, 0.034, CAL, '#3d3d42', None, wf=lambda p, s_=side: {'l' + s_: 1.0}, cravo=ACO)
    C.vc('fivC' + side, gira(box((0, 0, 0), (0.026 * H, 0.009 * H, 0.02 * H), bevel=0.002), s * 0.35, C.sup(T, s * 0.35, (l.lerp(k, 0.66).z - hz) / H - 0.01, 0.012, (k.x, k.y))), ACO, 'metal', wf)

# ================================================================ CAMISA: manga dobrada, a manga VAZIA, a fralda
T0 = arvores(C.shirt)
C.manga('R', CREME, ate=0.5, r=(0.078, 0.082, 0.08, 0.076), dobras=1.35)
e, h = sk['eR'], sk['handR']
wr = lambda p: auto_weights(sk, p, 'armR')
d_ = [[e.lerp(h, t) + D(q / 22 * TAU) * r * H + UP * 0.005 * H * math.sin(q * 0.7) for q in range(23)] for t, r in ((0.0, 0.074), (0.02, 0.083), (0.16, 0.081), (0.2, 0.074), (0.17, 0.064))]
C.vc('dobraR', shell_grid(d_[::-1], 0.008 * H), CREME, 'pano', wr, sub=1, forte=1.2)
s, hL = sk['sL'], sk['handL']
Sl = Clay(0.03).chain([Vector((0.07 * H, 0.004 * H, s.z + 0.01 * H)), Vector((s.x - 0.034 * H, 0, s.z - 0.064 * H)), Vector((s.x + 0.012 * H, 0.004 * H, s.z - 0.16 * H)), Vector((s.x + 0.022 * H, 0.008 * H, s.z - 0.3 * H)), Vector((s.x + 0.02 * H, 0.01 * H, s.z - 0.43 * H)), Vector((s.x + 0.016 * H, 0.012 * H, s.z - 0.5 * H))],
                     [0.042 * H, 0.074 * H, 0.066 * H, 0.056 * H, 0.05 * H, 0.036 * H])
wl = lambda p: {'chest': 0.72, 'sL': 0.28} if p.z > s.z - 0.12 * H else {'chest': 0.85, 'sp': 0.15}
o = b.add('mangaVazia', Sl.mesh(res=0.0075, smooth=2, target=1900, disp=lambda p: 0.0125 * H * (ridge(p.z / H * 13 + math.atan2(p.y, p.x - s.x) * 1.5 + n3(p, 7) * 1.6, 2) - 0.45)), m['pano'], region='body', subdiv=0, weight_fn=wl)
C.pinta(o, CREME, 1.3)
c = Vector((s.x + 0.016 * H, 0.012 * H, s.z - 0.505 * H))
C.vc('punhoV', shell_grid([[c + D(q / 20 * TAU) * r * H * (0.8 + 0.2 * abs(math.sin(q / 20 * TAU))) + UP * z * H for q in range(21)] for z, r in ((0.024, 0.04), (0.018, 0.05), (-0.03, 0.053), (-0.034, 0.046))], 0.007 * H), CREME_D, 'pano', wl)
for q in (1, -1):  # as pontas da fralda
    g = [[C.sup(T0, q * (0.04 + 0.95 * i / 9), 0.06 - (0.07 + 0.1 * (1 - abs(i / 9 - 0.45) / 0.55)) * j / 5, 0.02 + 0.03 * j / 5) for i in range(10)] for j in range(6)]
    C.vc(f'fralda{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.007 * H), CREME, 'pano', C.WS, forte=1.2)

# ================================================================ COLETE de botões, bolsos, o brasão
C.coat(0, 0, [(0.05, 0.05), (0.34, 0.05), (0.42, 0.2), (0.52, 0.42), (0.6, 0.6)], m['pano'], m['pano'], lap=0.62, thick=0.012, fim=0.02, mangas=False, folds=1.15)
C.pinta(C.coat_obj, COL, 1.2)
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), COL_L)
TJ = arvores(C.coat_obj)
C.vc('carcela', rod([C.sup(TJ, 0.0, z, 0.0) for z in (0.37, 0.3, 0.2, 0.1, 0.03)], 0.021 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.28)), COL, 'pano', C.WC)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TJ, 0, z, 0.009)), (0.0085 * H, 0.005 * H, 0.0085 * H), 9, 6) for z in (0.35, 0.28, 0.21, 0.14, 0.07)]), '#b3aa96', 'metal', C.WC)
for q in (1, -1):
    for i, (z, w) in enumerate(((0.33, 0.42), (0.12, 0.5))):
        g = [[C.sup(TJ, q * 0.62 + (u / 6 - 0.5) * w, z - (0.032 + 0.012 * (1 - abs(u - 3) / 3)) * j / 3, 0.006) for u in range(7)] for j in range(4)]
        C.vc(f'aba{q}{i}', shell_grid(g, 0.006 * H), COL_L, 'pano', C.WC)
    for a in (0.36, 1.0):  # a costura da prega
        C.vc(f'pesp{q}{a}', rod([C.sup(TJ, q * a, z, 0.001) for z in (0.42, 0.3, 0.18, 0.05)], 0.0028 * H, 4), COL_L, 'pano', C.WC)
c = C.sup(TJ, 0.55, 0.405, 0.007)
R = Matrix.Rotation(0.55, 3, 'Z')
asa = []
for q in (1, -1):
    for i in range(4):
        asa.append(rod([c + R @ Vector((q * 0.004 * H, -0.004 * H, 0.004 * H)), c + R @ Vector((q * (0.02 + 0.007 * i) * H, -0.003 * H, (0.016 - 0.009 * i) * H)), c + R @ Vector((q * (0.036 + 0.004 * (2 - abs(i - 1))) * H, 0, (0.012 - 0.015 * i) * H))], [0.0055 * H, 0.0055 * H, 0.0015 * H], 5))
C.vc('brasao', merge(ellipsoid(tuple(c), (0.0125 * H, 0.006 * H, 0.018 * H), 10, 7), cone(tuple(c - UP * 0.012 * H), tuple(c - UP * 0.034 * H), 0.009 * H, 6), *asa), '#8f8f96', 'metal', C.WC, var=0.15)
# a GOLA da camisa: em pé na nuca, aberta e deitada por cima do colete
C.gola('gola', CREME, CREME_D, [(0.6, 0.104, 0.098, 0.03), (0.655, 0.086, 0.086, 0.035), (0.668, 0.092, 0.092, 0.035), (0.64, 0.126, 0.12, 0.06), (0.59, 0.158, 0.15, 0.09)], a0=0.42)
for q in (1, -1):  # as pontas compridas
    g = [[C.sup(TJ + T0, q * (0.2 + 0.52 * u), 0.565 - 0.03 * (1 - u) - (0.03 + 0.11 * (1 - u) ** 1.3) * v, 0.014) for u in (0, 0.25, 0.5, 0.75, 1)] for v in (0, 0.33, 0.67, 1)]
    C.vc(f'ponta{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.008 * H), CREME, 'pano', C.WC, forte=1.1)
# a ALÇA da capa de guitarra: do ombro esquerdo ao quadril direito, e pelas costas
C.fita('alca', [P(0.125, 0.03, 0.628), P(0.125, -0.05, 0.612)] + [C.sup(TJ, a, z, 0.013) for a, z in ((0.75, 0.52), (0.45, 0.42), (0.05, 0.31), (-0.42, 0.2), (-0.95, 0.1), (-1.6, 0.06), (-2.4, 0.16), (3.0, 0.34), (2.55, 0.5))] + [P(0.125, 0.06, 0.62)], 0.0185, '#3b3e46', n=60)
c = C.sup(TJ, 0.24, 0.36, 0.024)
C.vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.024, -0.016), (0.024, -0.016), (0.024, 0.016), (-0.024, 0.016), (-0.024, -0.016))], 0.0042 * H, 5), 0.24, c), ACO, 'metal', C.WC)
C.anel_osso('pulseira', 'R', 0.93, 0.05, 0.01, '#3c2c22')

# ================================================================ CABELO: para trás, preso no rabinho, comprido na nuca, as mechas brancas
C.hair_tools((180, 52))
CAB, CAB_R, BR, BR_R = '#48382f', '#231b17', '#dcdcde', '#8f8f92'
low = lambda a: lk(abs(a), [(0, 47), (28, 42), (50, 28), (68, 6), (88, 0), (112, -12), (180, -34)])
branca = lambda a: 8 < a < 34 or -24 < a < -15
C.cap(low, m['pelo'], 0.03)
C.pinta(C.part('hair_cap'), lambda p: BR_R if branca(math.atan2(p.x, -(p.y - hc.y)) / D2R) and p.z > hc.z + 0.05 * H else '#33271f', 1.2)
no = C.on(180, 50, 0.05)
F, W = [], []
for a in range(-84, 85, 7):  # da linha da testa para o rabinho, com volume em cima
    e0 = low(a) + 1
    k = 1 - abs(a) / 100
    p1, p2 = C.on(a * 1.05, e0 + 20, 0.036 + 0.02 * k), C.on(a * 1.25 if abs(a) > 20 else a * 1.8, 74 - abs(a) * 0.32, 0.044 + 0.014 * k)
    o_ = 0.006 if branca(a) else 0.0
    (W if branca(a) else F).append(C.lock([C.on(a, e0, 0.008), p1 + (p1 - hc).normalized() * o_ * H, p2 + (p2 - hc).normalized() * o_ * H, C.on(180 - (a * 0.4), 60, 0.044), no], 0.022 * random.uniform(0.85, 1.12), 6, 0.5, r0=0.65, tip=0.3, m=13))
for k in range(7):  # o rabinho
    a = 180 + (k - 3) * 9
    F.append(C.lock([no, no + C.dir(a, 5) * 0.05 * H, no + C.dir(a, -30) * 0.075 * H - UP * 0.02 * H, no + C.dir(a, -60) * 0.085 * H - UP * random.uniform(0.04, 0.08) * H], 0.0165, 6, 0.6, r0=0.9, tip=0.08))
i = 0
for a in list(range(74, 181, 12)) + list(range(-180, -73, 12)):  # o comprido, da orelha à nuca até o ombro
    i += 1
    F.append(C.mecha(a, -0.25 + random.uniform(-0.04, 0.03), 0.026, onda=0.009, fase=i * 1.7, off=0.024, rx=0.146, ry=0.142, el=10, t0=0.5, da=random.uniform(-6, 6), tip=0.05))
for q, a, br in ((1, 38, 0), (-1, 34, 0), (1, 24, 1), (-1, 44, 0)):  # os fios soltos na frente
    (W if br else F).append(C.lock([C.on(q * a, 44, 0.02), C.on(q * (a + 9), 36, 0.034), C.on(q * (a + 17), 16, 0.028), C.on(q * (a + 19), -8, 0.024), C.on(q * (a + 15), -20, 0.03)], 0.0088, 5, 0.6, r0=0.8, tip=0.06))
C.cabelo(F, CAB, raiz=CAB_R)
C.cabelo(W, BR, nome='brancas')
C.vc('elastico', rod([no + (C.on(180, 60, 0.05) - no).normalized().cross(Vector((1, 0, 0))) * 0 + Vector((math.cos(t) * 0.026 * H, 0.008 * H, math.sin(t) * 0.026 * H)) for t in [q / 14 * TAU for q in range(15)]], 0.0062 * H, 6, caps=False), '#17171a', 'couro', region='head')

# ================================================================ BARBA grisalha, o bigode castanho, os brincos
def tom(a):
    return ('#a6a6a8', '#c4c4c6', '#8b8b8e')[int(random.random() * 3)] if abs(a) < 62 else ('#6b5a4e', '#8b8b8e')[int(random.random() * 2)]


C.barba('#98989a', comp=0.034, vol=0.014, bigode='#4d3a2f', tons=tom)
C.vc('brincos', merge(*[ellipsoid(tuple(C.on(92 + k * 5, 2 - k * 9, 0.03)), (0.0065 * H,) * 3, 7, 5) for k in range(3)]), '#c8c8cc', 'metal', region='head')
C.fim(OUT)
