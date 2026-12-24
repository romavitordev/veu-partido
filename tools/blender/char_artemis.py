"""
ARTEMIS DEORDELIN RODRIGUES — public/models/artemis.glb (Escriptas, Calamidade; 1,90 m)
REFEITO pelas miniaturas de Calamidade da wiki (a de pé, a armada e o banner), sobre corpo_lib.py. O que elas mostram:
  · MULLET preto: franja RETA curta e cheia na testa, volume no alto, repicado com as pontas virando para fora, comprido
    na nuca; a orelha esquerda à mostra, cheia de brincos;
  · regata preta decotada, o colar de correntes com a mãozinha de prata; a escrita tatuada no pescoço;
  · as alças oliva finas com fivela e a tira que liga as duas no peito;
  · a BOLSA cáqui larga na cintura (o peitilho): três compartimentos, o do meio com o fecho;
  · calça cargo oliva-escura MUITO larga, painéis cáqui nas laterais, vincos cruzados, embolada no coturno preto;
  · tatuagem no antebraço esquerdo, anéis de prata nos dedos.
O Apache, o rifle e a gambá são de código.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'artemis.glb'
random.seed(1890)
PRETO, OLIVA, OLIVA_D, CAQUI, CAQUI_D, ALCA, BOTA, PRATA, TINTA = '#232327', '#4b4a3d', '#36352b', '#877a62', '#655a48', '#6d6f58', '#1e1e21', '#b4b7bd', '#2a2426'

C = Corpo('artemis', (0.95, 0.95, 1.055), '#e6c4ae', None,
          [(-0.06, 0.158, 0.116), (0.0, 0.155, 0.114), (0.08, 0.146, 0.108), (0.18, 0.145, 0.108), (0.3, 0.16, 0.117), (0.39, 0.174, 0.125), (0.47, 0.18, 0.121), (0.545, 0.158, 0.103), (0.59, 0.108, 0.084), (0.625, 0.076, 0.071), (0.65, 0.066, 0.065)],
          nu=True, arm_r=(0.057, 0.047, 0.039), leg_r=(0.082, 0.064, 0.05), head_r=(0.133, 0.145, 0.157), peito=0.013, neck_r=0.056)
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
T0 = arvores(C.shirt)
for side in ('L', 'R'):  # ombro e braço nus numa peça só (o ombro ficava solto do trapézio)
    C.braco(side, (0.066, 0.056, 0.048, 0.039))
ab = lambda a: abs(math.atan2(math.sin(a), math.cos(a)))

# ================================================================ REGATA preta: decote redondo, cavas fundas, as alças
alto = lambda a: lk(ab(a), [(0, 0.45), (0.32, 0.47), (0.62, 0.545), (0.9, 0.52), (1.25, 0.43), (1.65, 0.42), (2.1, 0.46), (2.5, 0.54), (3.14, 0.53)])
C.solta('regata', PRETO, [(0.55, 0.15, 0.11), (0.0, 0.16, 0.12)], fim=lambda a: 0.02, sobe=alto, dobra=0.0, junto=(T0, 0.009), thick=0.008, n=72, m=16, wf=C.WC, forte=1.2)
relief(C.part('regata'), lambda p: 0.004 * H * (ridge((p.z - hz) / H * 14 - abs(p.x) / H * 13 + n3(p, 6) * 1.5, 2) - 0.45))
C.pinta(C.part('regata'), PRETO, 1.5)
C.vc('regataB', rod([C.sup(T0, a, alto(a), 0.013) for a in [i / 72 * TAU for i in range(73)]], 0.0052 * H, 6, caps=False), '#17171a', 'pano', C.WC)
for q in (1, -1):
    C.fita(f'regataA{q}', [C.sup(T0, q * 0.66, 0.53, 0.01), C.sup(T0, q * 0.78, 0.565, 0.01), P(q * 0.1, -0.012, 0.612), P(q * 0.1, 0.03, 0.608), C.sup(T0, math.pi - q * 0.72, 0.565, 0.01), C.sup(T0, math.pi - q * 0.68, 0.52, 0.01)], 0.024, PRETO, 'pano')

# ================================================================ CALÇA cargo MUITO larga, os painéis cáqui, o coturno
C.calca(OLIVA, r=(0.118, 0.128, 0.128, 0.116), quadril=(0.186, 0.142, 0.125), barra=0.62, embola=1.7, dobras=1.7, target=9000, abre=0.02)
C.calcado(BOTA, '#141416', cano=0.15, cadarco='#4c4c52', r_cano=0.063, boca='#2a2a2e', larg=1.0, alto_sola=0.036)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T = arvores(C.calcas[side])
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    wf = lambda p, g='leg' + side: auto_weights(sk, p, g)
    ex = lambda z: tuple(l.lerp(k, max(0, min(1, (l.z - (hz + z * H)) / (l.z - k.z)))).xy) if hz + z * H > k.z else tuple(k.lerp(f, min(1, (k.z - hz - z * H) / (k.z - f.z))).xy)
    zk, zf = (k.z - hz) / H, (k.lerp(f, 0.56).z - hz) / H
    z0 = -0.07
    def painel(p, s=s, l=l, k=k, f=f):  # o painel cáqui do lado de fora, do quadril à barra, com a costura escura
        c = l.lerp(k, max(0, min(1, (l.z - p.z) / (l.z - k.z)))) if p.z > k.z else k.lerp(f, min(1, (k.z - p.z) / (k.z - f.z)))
        d = abs(math.atan2(math.sin(math.atan2(p.x - c.x, -(p.y - c.y)) - s * 1.5), math.cos(math.atan2(p.x - c.x, -(p.y - c.y)) - s * 1.5)))
        return CAQUI if d < 0.56 else CAQUI_D if d < 0.7 else OLIVA
    C.pinta(C.calcas[side], painel, 1.4)
    wt = lambda p, s_=side: {'l' + s_: 0.9, 'k' + s_: 0.1}
    for j, (z, w_, h_) in enumerate(((-0.22, 0.13, 0.15),)):  # o bolso grande da coxa, com a tampa e as tiras soltas
        c = C.sup(T, s * 1.5, z, 0.004, ex(z))
        C.vc(f'bolso{side}', gira(C.bloco(w_, 0.044, h_), s * 1.5, c + D(s * 1.5) * 0.02 * H), CAQUI, 'couro', wt, var=0.16)
        C.vc(f'bolsoT{side}', gira(C.bloco(w_ * 1.08, 0.054, h_ * 0.34), s * 1.5, c + D(s * 1.5) * 0.02 * H + UP * h_ * 0.38 * H), CAQUI_D, 'couro', wt, var=0.16)
        C.vc(f'bolsoF{side}', rod([C.sup(T, s * 1.1, -0.29, 0.02, ex(-0.29)), C.sup(T, s * 1.08, -0.34, 0.024, ex(-0.34)), C.sup(T, s * 1.1, -0.4, 0.02, ex(-0.4))], 0.0085 * H, 5, flat=(outward((l.x, l.y)), 0.35)), ALCA, 'couro', wt)

# ================================================================ a BOLSA larga da cintura, as alças
C.vc('cos', shell_grid([[C.sup(T0 + arvores(C.quadril), q / 48 * TAU, z, 0.016) for q in range(49)] for z in (0.075, 0.05, 0.02, -0.005)], 0.009 * H), OLIVA_D, 'pano', C.WT, forte=1.2)
T1 = arvores(C.shirt, C.part('regata'), C.part('cos'))
rows = []
for z, o_ in ((0.225, 0.006), (0.222, 0.018), (0.19, 0.03), (0.13, 0.038), (0.075, 0.036), (0.045, 0.02), (0.04, 0.006)):
    rows.append([C.sup(T1, a, z, o_ * (1 if ab(a) < 1.35 else 0.5)) for a in [-1.85 + 3.7 * i / 40 for i in range(41)]])
C.vc('bolsaB', shell_grid(rows, 0.01 * H), CAQUI, 'pano', C.WT, sub=1, forte=1.3, var=0.12)
TB = arvores(C.part('bolsaB'))
C.vc('bolsaA', shell_grid([[C.sup(TB + T1, a, z, 0.008) for a in [-1.7 + 3.4 * i / 36 for i in range(37)]] for z in (0.226, 0.2, 0.172 , 0.166)], 0.009 * H), '#94866c', 'pano', C.WT, forte=1.2, var=0.12)
for a, w_, h_ in ((0.0, 0.15, 0.125), (-0.98, 0.085, 0.115), (0.98, 0.085, 0.115), (-1.62, 0.07, 0.1), (1.62, 0.07, 0.1)):
    c = C.sup(TB, a, 0.105, 0.012)
    C.vc(f'comp{a}', gira(C.bloco(w_, 0.05, h_), a, c), CAQUI, 'couro', C.WT, var=0.16)
    C.vc(f'compT{a}', gira(C.bloco(w_ * 1.07, 0.06, h_ * 0.42), a, c + UP * h_ * 0.33 * H), CAQUI_D if a else '#776a53', 'couro', C.WT, var=0.16)
c = C.sup(arvores(C.part('comp0.0')), 0, 0.112, 0.009)
C.vc('fecho', merge(box(tuple(c), (0.034 * H, 0.012 * H, 0.05 * H), bevel=0.003), box(tuple(c + UP * 0.034 * H), (0.026 * H, 0.01 * H, 0.02 * H), bevel=0.002)), PRATA, 'metal', C.WT)
C.vc('tiraP', rod([c - UP * 0.02 * H, c - UP * 0.07 * H - Vector((0, 0.004 * H, 0)), c - UP * 0.13 * H], 0.0095 * H, 5, flat=(lambda p: Vector((0, -1, 0)), 0.35)), ALCA, 'couro', C.WS)
for q in (1, -1):
    C.fita(f'alca{q}', [C.sup(TB + T1, q * 0.72, 0.21, 0.008), C.sup(T1, q * 0.7, 0.32, 0.012), C.sup(T1, q * 0.72, 0.44, 0.012), C.sup(T1, q * 0.8, 0.55, 0.012), P(q * 0.112, -0.012, 0.622), P(q * 0.112, 0.03, 0.618), C.sup(T1, math.pi - q * 0.72, 0.54, 0.012), C.sup(T1, math.pi - q * 0.3, 0.36, 0.012), C.sup(T1, math.pi + q * 0.35, 0.2, 0.012), C.sup(T1, math.pi + q * 0.6, 0.07, 0.012)], 0.0155, ALCA, n=54)
    for z in (0.27, 0.5):
        a = q * lk(z, [(0.27, 0.7), (0.5, 0.76)])
        c = C.sup(T1, a, z, 0.02)
        C.vc(f'fiv{q}{z}', gira(rod([Vector((x * H, 0, y * H)) for x, y in ((-0.021, -0.014), (0.021, -0.014), (0.021, 0.014), (-0.021, 0.014), (-0.021, -0.014))], 0.0042 * H, 5), a, c), PRATA, 'metal', C.WC)
C.fita('peitoral', [C.sup(T1, a, 0.405, 0.012) for a in [-0.72 + 1.44 * i / 8 for i in range(9)]], 0.0115, ALCA, n=24)
c = C.sup(T1, 0, 0.405, 0.02)
C.vc('peitoralF', rod([c + Vector((x * H, 0, y * H)) for x, y in ((-0.024, -0.015), (0.024, -0.015), (0.024, 0.015), (-0.024, 0.015), (-0.024, -0.015))], 0.004 * H, 5), PRATA, 'metal', C.WC)

# ================================================================ COLAR, a mãozinha, a tatuagem do pescoço e do antebraço, os anéis
col = [P(-0.07, -0.01, 0.62), C.sup(T0, -0.7, 0.575, 0.006), C.sup(T0, -0.33, 0.5, 0.008), C.sup(T1, 0, 0.445, 0.014), C.sup(T0, 0.33, 0.5, 0.008), C.sup(T0, 0.7, 0.575, 0.006), P(0.07, -0.01, 0.62)]
C.vc('colar', elos([catmull(col, i / 44) for i in range(45)], 0.022 * H, 0.0032 * H), PRATA, 'metal', C.WC)
col2 = [P(-0.066, -0.02, 0.625), C.sup(T0, -0.6, 0.585, 0.007), C.sup(T0, 0, 0.525, 0.008), C.sup(T0, 0.6, 0.585, 0.007), P(0.066, -0.02, 0.625)]
C.vc('colar2', rod([catmull(col2, i / 26) for i in range(27)], 0.0036 * H, 5), PRATA, 'metal', C.WC)
q = col[3] - UP * 0.022 * H
C.vc('mao', merge(ellipsoid(tuple(q), (0.0125 * H, 0.006 * H, 0.014 * H), 9, 6), *[rod([q - UP * 0.006 * H, q + Vector((x * H, -0.002 * H, -0.04 * H + abs(x) * 0.5 * H))], [0.0042 * H, 0.0025 * H], 5) for x in (-0.013, -0.0065, 0, 0.0065, 0.013)]), PRATA, 'metal', C.WC)
TN = arvores(C.part('neck'), C.shirt) if any(o.name == 'neck' for o in b.parts) else T0
tat = []
for i in range(4):  # as linhas de escrita no lado esquerdo do pescoço
    z = 0.668 - 0.016 * i
    a0 = 0.75 + 0.04 * i
    tat += [rod([C.sup(TN, a0 + 0.12 * j, z + 0.002 * (j % 2), 0.0012), C.sup(TN, a0 + 0.13 * j + 0.085, z + 0.001, 0.0012)], 0.0022 * H, 4) for j in range(5)]
C.vc('escrita', merge(*tat), TINTA, 'couro', lambda p: {'neck': 0.7, 'chest': 0.3})
e, h = sk['eL'], sk['handL']
TA = arvores(C.part('armL'))
F = lambda u, v: C.sup(TA, 0.35 + u, (e.lerp(h, 0.52 + 0.3 * v).z - hz) / H, 0.001, tuple(e.lerp(h, 0.52 + 0.3 * v).xy))
C.vc('tatuagem', merge(*[rod([F(*x) for x in l_], 0.0026 * H, 4) for l_ in ([(-0.8 + 0.2 * i, 0) for i in range(9)], [(-0.8 + 0.2 * i, 1) for i in range(9)], [(0.42 * math.cos(t), 0.5 + 0.34 * math.sin(t)) for t in [i / 14 * TAU for i in range(15)]], [(0.18 * math.cos(t), 0.5 + 0.15 * math.sin(t)) for t in [i / 10 * TAU for i in range(11)]], [(-0.75, 0.1), (-0.45, 0.5), (-0.75, 0.9)], [(0.75, 0.1), (0.45, 0.5), (0.75, 0.9)])]), TINTA, 'couro', lambda p: auto_weights(sk, p, 'armL'))

# ================================================================ MULLET: franja reta, volume repicado, comprido na nuca
C.hair_tools((0, 76))
CAB, CAB_R = '#212026', '#0d0c10'
low = lambda a: lk(abs(a), [(0, 46), (36, 38), (56, 20), (70, 8), (92, 4), (112, -12), (180, -36)])
C.calota(low, '#151418', 0.04)
M = []
for a in range(-42, 43, 6):  # a franja reta
    M.append(C.lock([C.on(a * 0.55, 71, 0.03), C.on(a * 0.9, 56, 0.062), C.on(a, 38, 0.05), C.on(a * 1.02, 23 + random.uniform(-2, 1), 0.03)], 0.0205, 6, 0.42, r0=0.65, tip=0.32, full=0.92))
for t0, base, n, r in ((0.55, 0.026, 30, 0.02), (0.3, 0.042, 24, 0.0215), (0.05, 0.05, 17, 0.0225)):  # o volume, em camadas, as pontas para fora
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.25, 0.25)) / n
        if abs(a) < 48:
            continue
        ei = low(a) + (2 if t0 > 0.5 else 18 if t0 > 0.25 else 34) + random.uniform(-6, 6)
        p3 = C.on(a, ei, base + 0.012)
        dv = random.choice((-1, 1)) * random.uniform(4, 16)
        M.append(C.lock([C.from_part(a, ei, t0, base), C.from_part(a, ei, (t0 + 1) / 2, base + 0.018), p3, p3 + C.dir(a + dv * 0.5, -60) * 0.045 * H - UP * 0.012 * H, p3 + C.dir(a + dv, -38) * 0.085 * H - UP * 0.022 * H], r * random.uniform(0.85, 1.1), 6, 0.45, r0=0.6, tip=0.04))
i = 0
for a in list(range(98, 181, 9)) + list(range(-180, -97, 9)):  # o comprido da nuca
    i += 1
    M.append(C.mecha(a, -0.27 + 0.05 * random.random() + (0.05 if abs(a) < 115 else 0), 0.0235, onda=0.007, fase=i * 1.9, off=0.026, rx=0.14, ry=0.158, el=6, t0=0.55, da=random.uniform(-10, 10), tip=0.04))
for q in (1, -1):  # as costeletas finas na frente da orelha
    for a, zf, r in ((58, -0.12, 0.0135), (66, -0.2, 0.0145), (-52 * 0 + 74, -0.17, 0.012)):
        if q > 0 and a > 70:
            continue  # a orelha esquerda fica à mostra
        M.append(C.mecha(q * a, zf, r, onda=0.006, fase=a, off=0.022, rx=0.142, ry=0.15, el=24, t0=0.4, tip=0.04))
C.cabelo(M, CAB, raiz=CAB_R)
C.vc('brincos', merge(*[ellipsoid(tuple(C.on(86 + 7 * k, 12 - 11 * k, 0.036)), (0.0062 * H,) * 3, 7, 5) for k in range(4)], *[rod([C.on(92, -20, 0.03) + Vector((0, math.sin(t), math.cos(t))) * 0.013 * H for t in [w_ / 10 * TAU for w_ in range(11)]], 0.0032 * H, 5, caps=False)]), PRATA, 'metal', region='head')
C.fim(OUT)
