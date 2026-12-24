"""
KEMI (Hexatombe) — public/models/kemi.glb
REFEITA na v7.16 pelas artes da wiki ("Arte de Kemi em Hexatombe", frente, costas e retrato), sobre corpo_lib.py:
  · mulher negra de 1,60 m, atlética; piercing no septo, argolas na orelha esquerda, olhos âmbar;
  · DREADS loiros finos presos num rabo alto que cai até o meio das costas; vários soltos dos dois lados do rosto;
  · regata creme curta de decote em V e a faixa preta larga embaixo do busto; barriga à mostra;
  · faixas no braço ESQUERDO inteiro (com pontas compridas no pulso) e no antebraço direito;
  · calça cáqui de cós dobrado e aberto; o casaco marrom amarrado na cintura cai pelo lado DIREITO e por trás até a canela,
    com botões na borda e a barra escura; a bolsa de couro pendurada na esquerda; faixas cruzadas na perna esquerda;
  · coturno cinza-escuro de cadarço claro; mochila preta de alças de lona com a tira clara cruzada.
A faca, a Sniper Fantasma e o revólver continuam em código (models/props.js → kemiProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kemi.glb'
random.seed(2024)
PELE, CREME, PRETO, CAQUI, CAQUI_C, CASACO, CASACO_D, FAIXA, LONA, COURO, ACO = '#573726', '#cbbfa9', '#262325', '#75644f', '#94826c', '#4b3324', '#1c1512', '#d9cdb8', '#7b6853', '#4a2c1c', '#b9bcc2'
C = Corpo('kemi', (0.88, 0.9, 0.89), PELE, None,
          [(-0.06, 0.16, 0.12), (0.0, 0.156, 0.116), (0.08, 0.14, 0.106), (0.17, 0.129, 0.1), (0.26, 0.139, 0.104), (0.36, 0.16, 0.112), (0.44, 0.17, 0.112), (0.52, 0.16, 0.1), (0.565, 0.118, 0.086), (0.605, 0.07, 0.068), (0.62, 0.064, 0.062)],
          nu=True, peito=0.034, arm_r=(0.052, 0.044, 0.036), leg_r=(0.082, 0.064, 0.05), head_r=(0.132, 0.142, 0.156), neck_r=0.05,
          mats=lambda: {'faixa': vcol_material('bandage_fantasma', 0.95)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
T0 = arvores(C.shirt)

# ================================================================ REGATA curta em V e a FAIXA preta


def regata(p):
    x, z = abs(p.x) / H, (p.z - hz) / H
    if not 0.315 < z < 0.606:
        return False
    if z > 0.455 and x > 0.142 - 0.35 * max(0.0, z - 0.5):  # a cava
        return False
    return z < (0.475 + 1.35 * x if p.y < 0 else 0.55 + 0.5 * x)


o = b.add('top', clothe(C.shirt, regata, 0.009 * H, cuts=1), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, CREME, 1.4)
TT = arvores(C.shirt, o)
C.cinto('faixaB', 0.292, 0.066, PRETO, objs=T0, off=0.008, wf=C.WC)
for i, z in enumerate((0.318, 0.296, 0.272)):
    C.vc(f'faixaBv{i}', rod([C.sup(arvores(C.part('faixaB')), q / 40 * TAU, z + 0.004 * math.sin(q * 0.4 + i * 2), 0.0) for q in range(41)], 0.0042 * H, 5, caps=False), '#1a1819', 'pano', C.WC)

# ================================================================ CALÇA cáqui, faixas na perna esquerda, COTURNO
C.calca(CAQUI, r=(0.099, 0.094, 0.08, 0.079), quadril=(0.17, 0.134, 0.11), barra=0.66, embola=1.8, dobras=1.2)
TQ = arvores(C.quadril, C.shirt)
C.cinto('cos', 0.022, 0.034, CAQUI_C, objs=TQ, off=0.008)
for q in (1, -1):  # o cós aberto e dobrado: a aba de cada lado cai em bico
    g = [[C.sup(TQ, q * (0.1 + 0.62 * u), 0.03 - v * (0.085 * (1 - abs(u - 0.45) * 1.5)), 0.016 + 0.008 * v) for u in [i / 8 for i in range(9)]] for v in [j / 4 for j in range(5)]]
    C.vc(f'aba{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.006 * H), CAQUI_C, 'pano', C.WT, var=0.12)


def volta(nome, objs, eixo, z, incl, fase, larg, wf, off=0.004, cor=FAIXA):
    """uma volta de faixa torta em cima do que estiver embaixo"""
    return C.vc(nome, rod([C.sup(objs, i / 26 * TAU, z + incl * math.sin(i / 26 * TAU + fase), off, eixo) for i in range(27)], larg * H, 6, caps=False, flat=(outward(eixo), 0.34)), cor, 'faixa', wf, var=0.12)


for side in ('L', 'R'):
    T, k = arvores(C.calcas[side]), sk['k' + side]
    wf = lambda p, g='leg' + side: auto_weights(sk, p, g)
    zk = (k.z - hz) / H
    voltas = ((0.06, 0.03, 0.4), (0.035, -0.026, 1.0), (0.0, 0.012, 0.0), (-0.1, 0.03, 0.8), (-0.13, -0.03, 0.3), (-0.2, 0.014, 0.0), (-0.225, -0.01, 1.4)) if side == 'L' else ((0.02, 0.02, 0.5), (-0.005, -0.016, 1.2))
    for i, (dz, inc, fa) in enumerate(voltas):
        volta(f'pf{side}{i}', T, (k.x, k.y), zk + dz, inc, fa, 0.0135, wf)
C.calcado('#2b2b2f', '#3b2b20', cano=0.15, biqueira='#40342a', cadarco='#a59880', r_cano=0.062, boca='#212124', larg=0.98)

# ================================================================ CASACO amarrado na cintura: cai pela direita e por trás
C.solta('casaco', CASACO, [(0.03, 0.17, 0.134), (-0.04, 0.192, 0.158), (-0.2, 0.206, 0.178), (-0.42, 0.212, 0.192), (-0.66, 0.222, 0.205)], a0=-3.75, a1=-0.42, fim=lambda a: -0.655 - 0.02 * math.sin(a * 2), dobra=0.017, nd=9, thick=0.008, n=80, m=24, forte=1.5, barra=(-0.575, -0.59, CASACO_D))
TCa = arvores(C.part('casaco'))
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TCa, -0.5, z, 0.003)), (0.0095 * H, 0.005 * H, 0.0095 * H), 8, 5) for z in (-0.12, -0.23, -0.34, -0.45)]), '#1b1310', 'couro', C.WS)
C.cinto('no', -0.012, 0.05, CASACO, objs=arvores(C.quadril, C.part('casaco')), off=0.008, incl=0.014)
q0 = C.sup(arvores(C.part('no')), 1.05, 0.005, 0.012)  # o nó e as mangas penduradas na esquerda
C.vc('noB', ellipsoid(tuple(q0), (0.034 * H, 0.026 * H, 0.03 * H), 12, 8), CASACO, 'pano', C.WT, var=0.16)
for i, (dx, l, r) in enumerate(((0.0, 0.2, 0.026), (0.035, 0.15, 0.022))):
    C.vc(f'mangaC{i}', rod([q0 + Vector((dx * H, 0, 0)), q0 + Vector(((dx + 0.016) * H, -0.006 * H, -l * 0.35 * H)), q0 + Vector(((dx + 0.02) * H, -0.004 * H, -l * 0.7 * H)), q0 + Vector(((dx + 0.018) * H, 0, -l * H))], [r * 0.7 * H, r * H, r * 0.95 * H, r * 1.1 * H], 9, flat=(outward((0, 0)), 0.55)), CASACO, 'pano', C.WS, var=0.16)
C.bolsa('bolsa', 1.35, C.sup(arvores(C.calcas['L']), 1.35, -0.17, 0.012, (sk['lL'].x, sk['lL'].y)), 0.072, 0.085, 0.042, COURO, '#3a2014', ACO, wf=lambda p: auto_weights(sk, p, 'legL'))

# ================================================================ FAIXAS nos braços: esquerdo inteiro, antebraço direito
ar = [x * b.k_arm for x in (0.052, 0.044, 0.036)]
for side, ts in (('L', [0.17 + 0.047 * i for i in range(17)]), ('R', [0.62 + 0.045 * i for i in range(8)])):
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    for i, t in enumerate(ts):
        q = s_.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
        r = lk(t, [(0, ar[0]), (0.5, ar[1]), (1, ar[2])]) + 0.006 + 0.0035 * random.random()
        inc, fa = random.uniform(0.006, 0.014) * (-1) ** i, random.random() * 2
        C.vc(f'fx{side}{i}', rod([q + D(j / 20 * TAU) * r * H + UP * inc * H * math.sin(j / 20 * TAU + fa) for j in range(21)], 0.0165 * H, 6, caps=False, flat=(outward((q.x, q.y)), 0.36)), lambda p, k=random.uniform(0.82, 1.0): lin(FAIXA) * k, 'faixa', wf, var=0.12)
    C.vc(f'fxM{side}', rod([h - UP * 0.03 * H + D(j / 18 * TAU) * 0.043 * H + UP * 0.008 * H * math.sin(j / 18 * TAU) for j in range(19)], 0.013 * H, 6, caps=False, flat=(outward((h.x, h.y)), 0.4)), FAIXA, 'faixa', wf, var=0.12)
    if side == 'L':
        for i, (dx, l) in enumerate(((0.02, 0.24), (0.045, 0.17))):
            C.vc(f'ponta{i}', rod([h + Vector((dx * H, 0.03 * H, 0.02 * H)), h + Vector(((dx + 0.02) * H, 0.036 * H, -l * 0.5 * H)), h + Vector(((dx + 0.012) * H, 0.03 * H, -l * H))], 0.0105 * H, 5, flat=(outward((h.x, h.y)), 0.22)), FAIXA, 'faixa', wf, var=0.12)

# ================================================================ MOCHILA preta de alças de lona
G = C.mochila('moch', '#2a2d30', '#212326', z=0.36, w=0.21, h=0.27, d=0.09, debrum='#3b3e42', frente=False, lados=False, alca=LONA, objs=TT)
C.fita('tiraD', [G(-0.105, -0.03, 0.14), G(-0.05, -0.066, 0.07), G(0.02, -0.066, -0.03), G(0.09, -0.05, -0.12)], 0.0125, '#9c8c76', nf=outward((0, 0)))
for q in (1, -1):
    c = C.sup(TT, q * 0.8, 0.44, 0.02)
    C.vc(f'fiv{q}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.017, -0.011), (0.017, -0.011), (0.017, 0.011), (-0.017, 0.011), (-0.017, -0.011))], 0.0038 * H, 5), q * 0.8, c), '#8f8a80', 'metal', C.WC)

# ================================================================ DREADS loiros: puxados para o rabo alto, soltos na frente
C.hair_tools((180, 60))
lado = lambda a: abs((a + 180) % 360 - 180)
low = lambda a: lk(lado(a), [(0, 46), (30, 43), (55, 30), (74, 14), (96, 10), (115, -4), (140, -17), (180, -22)])
C.calota(low, '#6b5836', 0.006)
fios = []
for n, t1, base in ((46, 1.0, 0.011), (30, 0.72, 0.019)):  # do contorno até o elástico
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.2, 0.2)) / n
        fios.append(C.dread([C.at(C.pole.slerp(C.dir(a, low(a) + 1), t1 + (0.13 - t1) * i / 6), base + 0.006 * math.sin(i / 6 * math.pi)) for i in range(7)], 0.0105 * random.uniform(0.9, 1.15), m=12, tip=0.95, nos=0.13))
no = C.at(C.pole, 0.03)
tr = Vector((0, 1, 0.75)).normalized()
for k in range(44):  # o rabo: sobe um pouco e cai pelas costas
    q, R = k * 2.399, math.sqrt((k + 0.5) / 44)
    sx, sy = math.cos(q) * R, math.sin(q) * R
    L = random.uniform(0.38, 0.5)
    p1 = no + Vector((sx * 0.032, 0.0, sy * 0.032)) * H
    p2 = no + tr * (0.055 + 0.025 * sy) * H + Vector((sx * 0.052, 0, 0.012 + sy * 0.03)) * H
    p3 = no + Vector((sx * 0.07, 0.115 + 0.034 * sy, -0.06)) * H
    p4 = no + Vector((sx * 0.082 + random.uniform(-0.012, 0.012), 0.118 + 0.038 * sy, -L * 0.6)) * H
    p5 = no + Vector((sx * 0.085 + random.uniform(-0.025, 0.025), 0.105 + 0.04 * sy, -L)) * H
    fios.append(C.dread([p1, p2, p3, p4, p5], 0.0112 * random.uniform(0.85, 1.15), m=18, tip=0.6, nos=0.13))
for a, z1, abre, r in ((-46, -0.2, 0.05, 0.0095), (-56, -0.34, 0.0, 0.01), (52, -0.36, 0.0, 0.01), (62, -0.31, 0.012, 0.0095), (80, -0.4, 0.0, 0.01), (-78, -0.24, 0.03, 0.009), (112, -0.33, 0.02, 0.01), (-114, -0.28, 0.05, 0.01)):  # os soltos
    el = low(a)
    d0 = Vector((math.sin(a * D2R), -math.cos(a * D2R), 0))
    q = C.on(a * 1.05, max(-6, el - 26), 0.024)
    zf = hc.z + z1 * H
    fios.append(C.dread([C.on(a * 0.9, el + 12, 0.02), C.on(a, el - 2, 0.03), q, q.lerp(Vector((q.x, q.y, zf)), 0.5) + d0 * (0.006 + abre * 0.4) * H, Vector((q.x, q.y, zf)) + d0 * abre * H], r, m=18, tip=0.55, nos=0.14))
o = b.add('dreads', merge(*fios), m['pelo'], region='head', subdiv=0)
c0, c1 = lin('#7a6440'), lin('#bfa978')
C.pinta(o, lambda p: c0.lerp(c1, max(0.0, min(1.0, 0.62 + 0.5 * n3(p, 26 / H)))), 1.1)
C.vc('elastico', rod([no + tr * 0.022 * H + (Vector((1, 0, 0)) * math.cos(q) + tr.cross(Vector((1, 0, 0))) * math.sin(q)) * 0.047 * H for q in [i / 18 * TAU for i in range(19)]], 0.012 * H, 7, caps=False), '#7c7266', 'pano', region='head')
C.vc('argolas', merge(*[rod([C.on(94, el, 0.012) + Vector((0, math.cos(q) * r * H, math.sin(q) * r * H)) for q in [i / 12 * TAU for i in range(13)]], 0.0024 * H, 5) for el, r in ((-22, 0.015), (-8, 0.009), (0, 0.009))]), ACO, 'metal', region='head')
C.fim(OUT)
