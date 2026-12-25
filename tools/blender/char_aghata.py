"""
AGHATA — "a Vampira" (Transtornados, Hexatombe) — public/models/aghata.glb (1,62 m)
Refeita DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki "Agatha Volkomenn": "Arte de Agatha em Hexatombe" (frente), "Arte Agatha de
costas em Hexatombe" e o retrato do flashback. De cima a baixo:
  · cabelo preto CURTO: a franja cruza a testa para a direita dela e desce até o maxilar com a mecha VERMELHA; do lado esquerdo vai para
    trás da orelha, com fiapos; atrás é uma cuia que fecha na nuca, com pontas soltas; o brinco de PENAS na orelha esquerda;
  · blusa vermelha de gola alta mole com o sigilo; a corrente grossa e o cordão com a argola;
  · JAQUETA de couro preto CURTA e aberta: gola alta forrada de vermelho com o zíper, bolsos de aba vermelha, dragonas, mangas puxadas até
    abaixo do cotovelo, com o forro vermelho dobrado e a tira de fecho;
  · cinto largo de duas fivelas, a corrente dupla; a camisa XADREZ ocre amarrada do lado direito, caindo até o joelho do lado esquerdo;
  · jeans verde-petróleo rasgado nos joelhos; COTURNOS vermelhos de cano virado, bico preto e cadarço ocre;
  · antebraço esquerdo tatuado (textura), o direito com cicatrizes; luvas vermelhas de pulso abotoado; as contas e a pena no pulso esquerdo.
A faca e o grimório são de código (props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'aghata.glb'
random.seed(1662)
R_ = random.uniform
PELE, VERM, VERM_D, COURO, COURO_L, COURO_D, FIO, JEANS, JEANS_D, PRATA, OCRE = '#d6a68c', '#5e141c', '#380a10', '#20262b', '#343d44', '#121619', '#5b666c', '#1f454c', '#112a2f', '#a4a6aa', '#6d5630'
C = Traje('aghata', (0.9, 0.92, 0.9), PELE, VERM,
          [(-0.05, 0.156, 0.118), (0.0, 0.15, 0.113), (0.08, 0.137, 0.104), (0.17, 0.13, 0.1), (0.28, 0.141, 0.106), (0.37, 0.157, 0.112), (0.44, 0.163, 0.11), (0.52, 0.15, 0.1), (0.565, 0.112, 0.085), (0.605, 0.07, 0.068), (0.62, 0.062, 0.06)],
          arm_r=(0.05, 0.042, 0.035), leg_r=(0.078, 0.06, 0.048), head_r=(0.131, 0.142, 0.156), peito=0.024, dobra=0.25, neck_r=0.05, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'skin': material('skin_vampira', PELE, 0.75), 'face': material('face_vampira', '#ffffff', 0.8), 'tatu': material('arms_vampira', '#ffffff', 0.75), 'luva': vcol_material('glove_red', 0.55),
                        'xadrez': material('plaid', '#ffffff', 0.9), 'sigilo': material('symbol_vampira', '#1a0c0e', 0.8), 'risco': material('fine_cicatriz_aghata', '#b5695c', 0.8), 'pena': vcol_material('fine_pena_aghata', 0.85)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))
C.pregas(C.shirt, [([(-0.5, 0.36), (0.0, 0.32), (0.5, 0.35)], 0.011, 0.007), ([(0.35, 0.28), (0.05, 0.2), (0.1, 0.12)], 0.01, 0.007), ([(-0.35, 0.27), (-0.1, 0.17), (-0.2, 0.1)], 0.01, 0.007)], VERM, cuts=1)
T0 = arvores(C.shirt)

# ================================================================ JEANS, rasgos e COTURNOS
C.jeans(JEANS, JEANS_D, r=(0.089, 0.08, 0.063, 0.06, 0.054), quadril=(0.165, 0.128, 0.105), bum=0.084, fim=0.72, dobras=1.15, barra=False, cos=(-0.012, 0.05))
for side, a, zr, lg, al in (('L', 0.15, 0.012, 0.85, 0.05), ('L', -0.2, 0.06, 0.55, 0.022), ('R', -0.1, 0.006, 0.95, 0.056), ('R', 0.25, -0.05, 0.5, 0.02)):
    k = sk['k' + side]
    C.rasgo(f'rasgo{side}{zr}', C.TJ, a, (k.z - hz) / H + zr, lg, al, (k.x, k.y), '#c08a72', fio='#8fa3a0', wf=arma(side) if False else (lambda p, g='leg' + side: auto_weights(sk, p, g)), seed=int(zr * 1000) + 7)
C.calcado(VERM, '#15161a', cano=0.115, r_cano=0.0575, larg=0.98, alto_sola=0.034, biqueira='#1e2126')
for side in ('L', 'R'):
    s, f = (1 if side == 'L' else -1), sk['foot' + side]
    wk = lambda p, g='k' + side: auto_weights(sk, p, g)
    TB = arvores(C.part('bota' + side))
    zf = (f.z - hz) / H
    q = lambda a, z, o=0.003, f=f: C.sup(TB, a, zf + z, o, (f.x, f.y + 0.008 * H))
    # a língua preta, os ilhoses e o cadarço em X
    C.vc('lingua' + side, shell_grid([[q(0.42 * (u / 4 - 0.5) * 2, z) for u in range(5)] for z in (0.175, 0.15, 0.12, 0.09, 0.066)], 0.005 * H), '#1b1d21', 'couro', wk)
    zs = [0.07 + 0.0185 * i for i in range(6)]
    C.vc('cadarco' + side, merge(*[rod([q(-0.5 * e, z0, 0.007), q(0, (z0 + z1) / 2, 0.0115), q(0.5 * e, z1, 0.007)], 0.0036 * H, 5) for z0, z1 in zip(zs, zs[1:]) for e in (1, -1)],
                                 *[rod([q(0.0, 0.163, 0.01), q(e * 0.35, 0.172, 0.014), q(e * 0.6, 0.155, 0.013), q(e * 0.45, 0.135, 0.011)], 0.0032 * H, 5) for e in (1, -1)]), '#8a6f38', 'couro', wk)
    # o cano virado para fora, aberto na frente
    g = [[q(0.62 + (TAU - 1.24) * j / 26, z + 0.006 * math.sin(j * 0.9), o) for j in range(27)] for z, o in ((0.168, -0.004), (0.18, 0.002), (0.182, 0.009), (0.165, 0.0135), (0.135, 0.0135), (0.128, 0.009))]
    C.vc('virado' + side, shell_grid(g, 0.006 * H), '#6c1a23', 'couro', wk, forte=0.9)
    C.vc('viradoF' + side, merge(rod(g[4], 0.0026 * H, 4), rod([r[0] for r in g], 0.003 * H, 4), rod([r[-1] for r in g], 0.003 * H, 4)), VERM_D, 'couro', wk)
    C.vc('calcanhar' + side, shell_grid([[C.sup(TB, math.pi + (u / 8 - 0.5) * 2.1, zf + z * (1 - 0.35 * abs(u / 4 - 1)), 0.0025, (f.x, f.y + 0.02 * H)) for u in range(9)] for z in (0.062, 0.04, 0.015, -0.004)], 0.005 * H), '#1e2126', 'couro', wk)

# ================================================================ CINTO largo, a corrente dupla e a camisa XADREZ amarrada
TQ = arvores(C.quadril, C.shirt, C.part('cos'))
C.correia('cinto', 0.072, 0.036, '#262b30', TQ, off=0.008, fio='#4a5359')
TCi = arvores(C.part('cinto'), *[C.shirt])
for i, a in enumerate((-0.1, 0.12)):
    C.fivela(f'fivela{i}', a, 0.072, TCi, w=0.012, h=0.021, cor=PRATA, off=0.005)
C.vc('ilhos', C.botao([C.sup(TCi, a, 0.072, 0.003) for a in (0.34, 0.44, 0.54)], 0.0032), PRATA, 'metal', C.WT)
TK = arvores(C.quadril, C.shirt, C.part('cos'), C.part('cinto'))
for i, (z, r_) in enumerate(((0.041, 0.0062), (0.027, 0.006))):
    C.vc(f'corrente{i}', elos([C.sup(TK, q / 60 * TAU, z + 0.006 * math.sin(q / 60 * TAU * 2 + i), 0.009) for q in range(61)], 0.024 * H, 0.0032 * H), PRATA, 'metal', C.WT)
fim = lambda a: lk(a, [(-0.6, -0.03), (-0.1, -0.045), (0.3, -0.13), (0.62, -0.3), (0.95, -0.47), (1.25, -0.475), (1.7, -0.43), (2.2, -0.5), (2.62, -0.6), (2.85, -0.56), (3.15, -0.38), (3.6, -0.2), (4.2, -0.08), (4.9, -0.045), (5.68, -0.03)])
TS = arvores(C.quadril, C.part('cos'))
rows = []
for i in range(27):
    t = i / 26
    row = []
    for j in range(91):
        a = -0.6 + 6.28 * j / 90
        z = 0.022 + (fim(a) - 0.022) * t
        base = max(C.raio(TS, a, max(-0.12, min(0.0, z))), C.raio(TS, a, -0.02), C.raio(TS, a, -0.07))
        ab = smoothstep(-0.1, -0.5, z)
        w = 0.013 * smoothstep(0.0, -0.3, z) * (math.sin(a * 9 + 0.6) + 0.5 * math.sin(a * 17 + 2)) + 0.0045 * math.sin(z * 95 + a * 3.2) * smoothstep(-0.13, 0.0, z)
        row.append(P(0, 0, z) + D(a) * (base + 0.014 + 0.018 * ab + w) * H)
    rows.append(row)
o = b.add('xadrez', shell_grid(rows, 0.007 * H), m['xadrez'], region='body', subdiv=0, weight_fn=C.WS)
C.vc('xadrezB', merge(rod(rows[-1], 0.004 * H, 5), rod([r[0] for r in rows], 0.004 * H, 5), rod([r[-1] for r in rows], 0.004 * H, 5)), '#4a3a1e', 'pano', C.WS)
nó = P(-0.098, -0.128, -0.002)
b.add('no', merge(ellipsoid(tuple(nó), (0.03 * H, 0.022 * H, 0.026 * H), 14, 10), rod([nó + Vector((0.022 * H, 0.004 * H, 0.016 * H)), nó + Vector((0, -0.018 * H, 0.004 * H)), nó + Vector((-0.022 * H, 0.002 * H, -0.014 * H))], 0.012 * H, 8)), m['xadrez'], region='body', subdiv=0, weight_fn=C.WT)
for i, (dx, comp, a_) in enumerate(((0.012, 0.29, 0.0), (-0.035, 0.27, 0.6))):  # as duas mangas penduradas, com o punho dobrado na ponta
    x0 = nó + Vector((dx * 0.5 * H, -0.008 * H, -0.012 * H))
    pt = [x0, x0 + Vector((dx * 0.6 * H, -0.012 * H, -0.07 * H)), x0 + Vector((dx * 0.9 * H, -0.006 * H, -0.16 * H)), x0 + Vector((dx * 1.1 * H, 0.002 * H, -comp * H))]
    b.add(f'mangaX{i}', rod([catmull(pt, k / 14) for k in range(15)], [(0.013 + 0.012 * smoothstep(0, 6, k) + 0.0016 * math.sin(k * 2.1)) * H for k in range(15)], 10, flat=(lambda p: Vector((0.25, -1, 0)), 0.55)), m['xadrez'], region='body', subdiv=0, weight_fn=C.WS)
    b.add(f'punhoX{i}', rod([catmull(pt, t) for t in (0.8, 0.82, 0.93, 1.0)], [0.024 * H, 0.029 * H, 0.0295 * H, 0.0285 * H], 12, flat=(lambda p: Vector((0.25, -1, 0)), 0.6)), m['xadrez'], region='body', subdiv=0, weight_fn=C.WS)

# ================================================================ a GOLA ALTA mole, o sigilo, a corrente e o cordão
g = []
for i in range(13):
    t = i / 12
    z = 0.555 + 0.112 * t
    rr = lk(t, [(0, 0.097), (0.2, 0.082), (0.45, 0.072), (0.75, 0.068), (0.95, 0.066), (1, 0.06)]) + 0.0032 * math.sin(t * 17)
    g.append([P(math.sin(a) * rr, -math.cos(a) * rr * 1.0 + 0.004, z - 0.016 * math.cos(a) * (1 - t) + 0.004 * math.sin(a * 2 + t * 6)) for a in [k / 36 * TAU for k in range(37)]])
C.solda(C.vc('golaAlta', shell_grid(g, 0.006 * H), VERM, 'pano', C.WC, forte=1.2, var=0.04))
TG = arvores(C.part('golaAlta'), C.shirt)
sg = lambda pts: rod([C.sup(TG, x * 6, 0.612 + z, 0.0022) for x, z in pts], 0.0019 * H, 4)
b.add('sigilo', merge(sg([(0, 0.02), (0, -0.022)]), sg([(-0.012, 0.012), (0, 0.0), (0.012, 0.012)]), sg([(-0.015, -0.002), (-0.007, -0.009), (0, -0.007), (0.007, -0.009), (0.015, -0.002)]), sg([(-0.007, -0.016), (0.007, -0.016)])), m['sigilo'], region='body', subdiv=0, weight_fn=C.WC)
C.vc('corrG', elos([C.sup(TG, a, z, 0.009) for a, z in [(-1.25 + 2.5 * k / 26, 0.505 + 0.075 * (abs(k / 13 - 1)) ** 1.6) for k in range(27)]], 0.029 * H, 0.0042 * H), PRATA, 'metal', C.WC)
C.vc('cordao', rod([C.sup(TG, a, z, 0.006) for a, z in ((-0.95, 0.56), (-0.6, 0.5), (-0.25, 0.445), (0.0, 0.425), (0.25, 0.445), (0.6, 0.5), (0.95, 0.56))], 0.0032 * H, 5), '#5a3a22', 'couro', C.WC)
c = C.sup(T0, 0.0, 0.405, 0.007)
C.vc('argola', rod([c + Vector((math.cos(q / 16 * TAU) * 0.012 * H, 0, math.sin(q / 16 * TAU) * 0.012 * H)) for q in range(17)], 0.0036 * H, 6, caps=False), '#b9b2a2', 'metal', C.WC)

# ================================================================ a JAQUETA de couro curta e aberta
vao = lambda z: lk(z, [(0.085, 0.47), (0.2, 0.5), (0.36, 0.52), (0.46, 0.56), (0.54, 0.78), (0.6, 1.05)])
PJ = [(0.592, 0.1, 0.082), (0.56, 0.135, 0.099), (0.52, 0.168, 0.113), (0.44, 0.184, 0.13), (0.36, 0.182, 0.137), (0.26, 0.172, 0.131), (0.16, 0.168, 0.127), (0.085, 0.167, 0.127)]
C.solta('coat', COURO, PJ, vao=vao, dobra=0.003, nd=7, thick=0.01, n=110, m=30, mat='couro', wf=C.WC, forte=1.0)
J = C.part('coat')
C.pregas(J, [([(1.5, 0.42), (1.0, 0.33), (0.7, 0.3)], 0.012, 0.011), ([(-1.5, 0.4), (-1.05, 0.31), (-0.75, 0.29)], 0.012, 0.011), ([(1.6, 0.27), (1.1, 0.19), (0.75, 0.2)], 0.012, 0.012), ([(-1.6, 0.25), (-1.1, 0.17), (-0.72, 0.18)], 0.012, 0.012),
             ([(2.0, 0.5), (2.35, 0.36), (2.25, 0.2)], 0.014, 0.012), ([(-2.0, 0.5), (-2.4, 0.38), (-2.3, 0.22)], 0.014, 0.012), ([(1.8, 0.3), (2.2, 0.21), (2.8, 0.17)], 0.013, 0.012), ([(-1.8, 0.31), (-2.3, 0.2), (-2.9, 0.18)], 0.013, 0.012), ([(2.6, 0.48), (2.75, 0.38), (2.7, 0.3)], 0.012, 0.008)], COURO, forte=1.5)
TJ = arvores(J)
C.corta(C.shirt, lambda c: 0.14 < (c.z - hz) / H < 0.5 and abs(math.atan2(c.x, -c.y)) > vao((c.z - hz) / H) + 0.45)  # a blusa que fica escondida debaixo do couro
R_J = lambda a, z, o=0.0: C.sup(TJ, a, z, o)
C.vc('barraJ', shell_grid([[R_J(a, z, o) for a in [vao(z) + (TAU - 2 * vao(z)) * k / 60 for k in range(61)]] for z, o in ((0.118, 0.001), (0.114, 0.0055), (0.09, 0.0055), (0.084, 0.001))], 0.006 * H), COURO_L, 'couro', C.WC, forte=0.8)
C.vc('costuras', merge(rod([R_J(math.pi, z, 0.001) for z in [0.56 - 0.44 * k / 12 for k in range(13)]], 0.0036 * H, 5), *[rod([R_J(q * a, z, 0.001) for a, z in ((1.95, 0.53), (2.1, 0.47), (2.15, 0.4))], 0.0026 * H, 4) for q in (1, -1)]), FIO, 'couro', C.WC)
for q in (1, -1):
    zs = [0.088 + 0.44 * k / 20 for k in range(21)]
    g = [[R_J(q * (vao(z) + 0.012 - 0.1 * j / 3), z, 0.004 - 0.007 * j / 3) for j in range(4)] for z in zs]  # o forro vermelho aparecendo na beira
    C.vc(f'forro{q}', shell_grid(g if q < 0 else [r[::-1] for r in g], 0.005 * H), VERM, 'pano', C.WC, forte=0.7)
    C.ziper(f'ziper{q}', [R_J(q * (vao(z) + 0.02), z, 0.0065) for z in zs[::-1]], PRATA, 0.0036, puxador=False)
    C.vc(f'carcela{q}', rod([R_J(q * (vao(z) + 0.13), z, 0.0008) for z in zs], 0.0024 * H, 4), FIO, 'couro', C.WC)
    # o bolso: zíper em cima, a aba vermelha em ponta com o botão, as duas tiras embaixo
    a0, a1 = (0.72, 1.18) if q > 0 else (-1.18, -0.72)
    C.chapa(f'bolso{q}', TJ, a0, a1, 0.41, 0.25, COURO_L, off=0.004, fio=COURO_D, gordo=0.004)
    C.ziper(f'bolsoZ{q}', [R_J(a0 + (a1 - a0) * k / 6, 0.418, 0.008) for k in range(7)], PRATA, 0.0032)
    C.chapa(f'aba{q}', TJ, a0 + 0.02, a1 - 0.02, 0.406, 0.362, '#6c1a23', off=0.0095, fio=COURO_D, bico=0.012, gordo=0.003)
    C.vc(f'abaB{q}', C.botao([R_J((a0 + a1) / 2, 0.369, 0.0175)], 0.0058), PRATA, 'metal', C.WC)
    for j, u in enumerate((0.2, 0.72)):
        aa = a0 + (a1 - a0) * u
        C.chapa(f'tira{q}{j}', TJ, aa - 0.05, aa + 0.05, 0.352, 0.272 - 0.03 * j, VERM if (j == 0) == (q > 0) else COURO, off=0.0085, fio=COURO_D, nu=2)
    C.ziper(f'bolsoL{q}', [R_J(q * a, z, 0.004) for a, z in ((1.25, 0.225), (1.28, 0.18), (1.29, 0.135))], PRATA, 0.003)
    # a tira da barra que passa por cima do cinto
    aa = q * 0.6
    tb = arvores(C.part('cinto'), C.part('barraJ'), J)
    C.chapa(f'lingueta{q}', tb, aa - 0.055, aa + 0.055, 0.115, 0.03, COURO_L, off=0.006, fio=COURO_D, nu=2, wf=C.WT)
    C.vc(f'linguetaB{q}', C.botao([C.sup(tb, aa, 0.043, 0.012)], 0.0048), PRATA, 'metal', C.WT)
# a gola: alta, aberta, preta por fora e VERMELHA por dentro, com o zíper correndo na beira
def gola_j(o, esp, topo=0.0):
    R = []
    for i, (z, r) in enumerate(((0.565, 0.108), (0.6, 0.101), (0.64, 0.104), (0.685, 0.114), (0.705, 0.121))):
        row = []
        for k in range(41):
            a = 0.62 + (TAU - 1.24) * k / 40
            f = smoothstep(1.5, 0.75, min(a, TAU - a))  # a ponta da frente abre e cai para o ombro
            rr = r + o + 0.052 * f * smoothstep(0, 4, i)
            row.append(P(math.sin(a) * rr, -math.cos(a) * rr * (0.92 + 0.1 * f) + 0.006, z - f * (0.045 + 0.028 * i / 4) + (topo if i == 4 else 0)))
        R.append(row)
    return R
ge, gi = gola_j(0.0045, 0.006), gola_j(-0.004, 0.005, -0.003)
C.vc('golaJ', shell_grid(ge, 0.006 * H), COURO, 'couro', C.WC, sub=1, forte=0.8)
C.vc('golaJi', shell_grid(gi, 0.004 * H), VERM, 'pano', C.WC, sub=1, forte=0.7)
C.ziper('golaZ', [p.lerp(q, 0.5) for p, q in zip(ge[-1], gi[-1])], PRATA, 0.0036, puxador=False)
C.vc('golaC', merge(rod([p + (p - P(0, 0, 0)).normalized() * 0.002 * H for p in ge[1]], 0.0026 * H, 4), rod([r[20] + Vector((0, 0.004 * H, 0)) for r in ge], 0.0028 * H, 4)), FIO, 'couro', C.WC)
for q, i in ((1, 0), (-1, -1)):
    e_ = ge[-1][i]
    C.vc(f'golaP{q}', rod([e_, e_ + Vector((q * 0.004, -0.006, -0.014)) * H, e_ + Vector((q * 0.005, -0.007, -0.03)) * H], [0.004 * H, 0.0035 * H, 0.0065 * H], 6), PRATA, 'metal', C.WC)

# ================================================================ MANGAS puxadas: couro, o forro vermelho dobrado, a tira de fecho; os antebraços e as LUVAS
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    S, E, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    wf = arma(side)
    o = C.manga(side, COURO, ate=0.535, r=(0.0655, 0.065, 0.062, 0.06), dobras=0.25, target=2800, ombro=0.022, junta=0.04, mat='couro')
    z_ = lambda t: (C.braco_t(side, t).z - hz) / H
    C.pregas(o, [([(s * 0.1, z_(0.16)), (s * 0.9, z_(0.24)), (s * 1.8, z_(0.2))], 0.0105, 0.009), ([(s * 2.0, z_(0.2)), (s * 2.9, z_(0.28)), (s * 3.9, z_(0.25))], 0.0105, 0.009), ([(-0.6 * s, z_(0.34)), (s * 0.5, z_(0.385)), (s * 1.7, z_(0.36))], 0.0095, 0.012),
                 ([(s * 1.4, z_(0.41)), (s * 2.6, z_(0.44)), (s * 3.8, z_(0.4))], 0.0095, 0.012), ([(-s * 0.3, z_(0.45)), (s * 0.8, z_(0.48)), (s * 2.0, z_(0.46))], 0.009, 0.012), ([(s * 2.2, z_(0.5)), (s * 3.3, z_(0.51)), (s * 4.4, z_(0.49))], 0.009, 0.011)], COURO, eixo=(S.x, S.y), forte=1.5)
    TM = arvores(o)
    for i, (t, r, e) in enumerate(((0.548, 0.0575, 0.0115), (0.57, 0.0585, 0.012), (0.648, 0.0535, 0.0115), (0.67, 0.0515, 0.0105))):  # os rolos do forro
        C.anel_braco(f'rolo{i}{side}', side, t, r - 0.004, e, VERM if i % 2 else '#6c1a23', mat='pano', incl=0.003 * (-1) ** i)
    C.dobra(side, 0.585, 0.635, 0.0615, COURO_L, COURO_D, grossa=0.007, nome='tiraM', onda=0.001)
    c = C.braco_t(side, 0.61)
    d = D(s * 2.0)
    C.vc('fechoM' + side, gira(box((0, -0.004 * H, 0), (0.03 * H, 0.007 * H, 0.03 * H), 0.002 * H), s * 2.0, c + d * 0.072 * H), COURO_L, 'couro', wf)
    C.vc('fechoMB' + side, C.botao([c + d * 0.08 * H], 0.0055), PRATA, 'metal', wf)
    # a dragona: do pescoço, por cima do ombro, até o meio do braço
    ez = (S.x, S.y)
    wC = C.WC
    C.chapa('dragona' + side, TM, s * 1.15, s * 1.62, z_(0.1), z_(0.27), COURO_L, off=0.004, fio=FIO, eixo=ez, wf=wf, nv=8)
    C.vc('dragonaB' + side, C.botao([C.sup(TM, s * 1.385, z_(0.25), 0.011, ez)], 0.0052), PRATA, 'metal', wf)
    C.ziper('mangaZ' + side, [C.sup(TM, s * a, z_(0.315), 0.004, ez) for a in (0.75, 1.1, 1.5, 1.9)], PRATA, 0.0032, wf=wf)
    # antebraço
    o = C.braco(side, (0.054, 0.05, 0.0455, 0.0365), nome='antebraco')
    C.fatia(o, C.braco_t(side, 0.6), UP)
    TA = arvores(o)
    if side == 'L':
        o.data.materials.clear(); o.data.materials.append(m['tatu'])
    else:  # as cicatrizes cruzadas
        ce = lambda t: (C.braco_t(side, t).x, C.braco_t(side, t).y)
        b.add('cicatriz', merge(*[rod([C.sup(TA, a0 + (a1 - a0) * k / 5, z_(t0 + (t1 - t0) * k / 5), 0.0004, ce(t0)) for k in range(6)], [0.0008 * H, 0.0022 * H, 0.0026 * H, 0.0026 * H, 0.002 * H, 0.0007 * H], 4)
                                  for a0, a1, t0, t1 in ((-2.4, -0.9, 0.7, 0.77), (-2.2, -0.7, 0.76, 0.72), (-2.5, -1.0, 0.8, 0.85), (-1.2, 0.2, 0.74, 0.8), (-0.6, 0.5, 0.84, 0.79))]), m['risco'], region='body', subdiv=0, weight_fn=wf)
    # luvas: o pulso abotoado
    C.pinta(C.part('hand' + side), VERM, 1.0, 0.05)
    ring = lambda t, r: [C.braco_t(side, t) + D(q / 24 * TAU) * r * H for q in range(25)]
    C.solda(C.vc('punhoL' + side, shell_grid([ring(0.875, 0.038), ring(0.88, 0.0445), ring(0.93, 0.0445), ring(0.99, 0.0425), ring(1.0, 0.036)], 0.006 * H), '#6c1a23', 'couro', wf, forte=0.8))
    C.vc('punhoLf' + side, merge(rod(ring(0.88, 0.0445), 0.004 * H, 5, caps=False), rod(ring(0.935, 0.0455), 0.0036 * H, 5, caps=False)), VERM_D, 'couro', wf)
    C.vc('punhoLb' + side, C.botao([C.braco_t(side, 0.905) + D(s * 1.4) * 0.05 * H], 0.0056), '#b8a078', 'metal', wf)
    if side == 'L':
        C.vc('contas', merge(*[ellipsoid(tuple(p), (0.0062 * H,) * 3, 6, 4) for p in ring(0.955, 0.0505)[:-1:1]]), '#cfc6ae', 'metal', wf)
        C.vc('cordaoP', rod(ring(0.975, 0.0495), 0.0036 * H, 5, caps=False), '#5a3a22', 'couro', wf)

# ================================================================ o CABELO curto: risca à esquerda, a franja cruza para a direita, a cuia atrás
PRETO, BRILHO, RAIZ, RUBRO = '#15131a', '#37343f', '#08070a', '#8c111b'
C.hair_tools((24, 66))
C.calota(lambda a: lk(a, [(-180, -34), (-130, -26), (-100, -14), (-70, 0), (-50, 22), (-30, 40), (0, 48), (24, 50), (44, 40), (58, 24), (70, 10), (84, 8), (100, 6), (114, -10), (130, -26), (180, -34)]), PRETO, 0.024)
M, B_, V = [], [], []
def cai(a, zf, r, el=26, off=0.03, bojo=0.152, da=0.0, sai=0.0, topo=0.0, m=15, tip=0.06):
    """da risca: assenta na cabeça e desce até zf (H abaixo do centro); sai = quanto a ponta abre (negativo = entra)"""
    d1 = C.dir(a + da, 0)
    q = [C.from_part(a, el, 0.08, off * 0.7), C.from_part(a, el, 0.5, off + 0.016 + topo), C.on(a, el - 4, off + 0.014 + topo * 0.5), C.on(a + da * 0.4, 2, off + 0.008)]
    q += [Vector((hc.x + d1.x * (bojo + u * sai) * H, hc.y + d1.y * (bojo + 0.004 + u * sai) * H, hc.z + z * H)) for u, z in ((0.1, zf * 0.45), (0.45, zf * 0.78), (1.0, zf))]
    return C.lock(q, r, 6, 0.5, r0=0.5, tip=tip, m=m, full=0.72)
for k in range(24):  # a cuia: da têmpora direita, por trás, até atrás da orelha esquerda, fechando na nuca
    a = -78 - (180 - 78 + 180 - 104) * k / 23
    a = a + 360 if a < -180 else a
    zf = lk(abs(a), [(78, -0.13), (110, -0.145), (150, -0.165), (180, -0.17)])
    (B_ if k % 5 == 2 else M).append(cai(a + R_(-2, 2), zf + R_(-0.012, 0.012), 0.0235 * R_(0.88, 1.12), el=22, sai=-0.024 * R_(0.4, 1.3), topo=0.006, bojo=0.156))
for k in range(17):  # a camada de cima, mais curta, por cima da emenda
    a = -70 - (180 - 70 + 180 - 96) * k / 16
    a = a + 360 if a < -180 else a
    (B_ if k % 4 == 1 else M).append(cai(a + R_(-3, 3), -0.075 + R_(-0.02, 0.02), 0.0215 * R_(0.85, 1.15), el=34, off=0.038, bojo=0.165, sai=-0.006))
for a, zf, sai in ((-112, -0.08, 0.05), (-140, -0.05, 0.045), (118, -0.09, 0.048), (150, -0.12, 0.045), (-168, -0.13, 0.04)):  # as pontas soltas que saltam para fora
    M.append(cai(a, zf, 0.0095, el=30, off=0.042, bojo=0.168, sai=sai, tip=0.03))
fr = lambda pts, r, tip=0.05, m=16: C.lock([C.on(a, e, o) for a, e, o in pts], r, 6, 0.5, r0=0.55, tip=tip, m=m, full=0.7)
for k in range(9):  # a franja: sai da risca, passa por cima da testa e cai do lado direito do rosto, até o maxilar
    u = k / 8
    M.append(fr([(22 - 3 * u, 62 - 2 * u, 0.03), (6 - 14 * u, 56 - 3 * u, 0.058), (-16 - 20 * u, 40 - 5 * u, 0.06), (-36 - 18 * u, 16 - 3 * u, 0.048), (-46 - 20 * u, -10 - 4 * u, 0.036), (-49 - 20 * u, -34 - 4 * u + R_(-3, 3), 0.026)], 0.0205 * R_(0.9, 1.1)))
for u, r, e in ((0.0, 0.013, -2), (0.35, 0.0125, -12), (0.75, 0.0115, 6)):  # os fios que caem na testa, até o nariz
    M.append(fr([(20, 62, 0.036), (6 - 6 * u, 52, 0.066), (-8 - 9 * u, 34, 0.062), (-13 - 12 * u, 16, 0.05), (-12 - 15 * u, e, 0.036)], r, 0.03))
for k in range(5):  # a mecha VERMELHA, por cima da franja, do topo ao maxilar
    u = k / 4
    V.append(fr([(18 - 3 * u, 64, 0.036), (-6 - 9 * u, 57 - 2 * u, 0.068), (-26 - 11 * u, 38 - 3 * u, 0.0695), (-41 - 11 * u, 14 - 2 * u, 0.058), (-48 - 10 * u, -12 - 2 * u, 0.0455), (-45 - 9 * u, -37 - 3 * u, 0.031)], 0.0115 * R_(0.85, 1.15)))
for k in range(7):  # o lado esquerdo: da risca para trás da orelha
    u = k / 6
    (B_ if k == 2 else M).append(fr([(25 + 3 * u, 62 - 3 * u, 0.028), (42 + 10 * u, 50 - 5 * u, 0.052), (62 + 12 * u, 32 - 6 * u, 0.044), (88 + 8 * u, 16 - 6 * u, 0.034), (108 + 8 * u, -4 - 6 * u, 0.032), (118 + 8 * u, -30 - 4 * u, 0.02)], 0.0215 * R_(0.9, 1.1)))
for p in (((30, 58, 0.04), (48, 38, 0.05), (58, 18, 0.03), (62, 2, 0.026), (55, -12, 0.03)), ((34, 56, 0.036), (54, 34, 0.046), (64, 12, 0.024), (68, -8, 0.018), (60, -24, 0.026)), ((28, 58, 0.044), (40, 40, 0.052), (47, 22, 0.034), (45, 8, 0.036))):  # os fiapos na frente da orelha
    M.append(fr(p, 0.0085, 0.03, 12))
C.cabelo(M, PRETO, raiz=RAIZ)
C.cabelo(B_, BRILHO, nome='cabeloB', raiz=PRETO)
C.cabelo(V, RUBRO, nome='cabeloV', raiz='#4a0a10')

# ================================================================ o BRINCO de penas na orelha esquerda
or_ = hc + Vector((0.146 * H, 0.004 * H, -0.042 * H))
C.vc('brinco', merge(ellipsoid(tuple(or_), (0.005 * H,) * 3, 8, 6), rod([or_, or_ - UP * 0.02 * H], 0.0016 * H, 4)), PRATA, 'metal', region='head')
for i, (dx, dy, cp, cr) in enumerate(((0.006, -0.012, 0.095, '#7a7650'), (0.012, 0.01, 0.082, '#918b62'))):
    p0 = or_ - UP * 0.018 * H
    q = [p0, p0 + Vector((dx * 0.6, dy * 0.6, -cp * 0.4)) * H, p0 + Vector((dx, dy, -cp)) * H]
    o = b.add(f'pena{i}', rod([catmull(q, k / 10) for k in range(11)], [lk(k / 10, [(0, 0.002), (0.25, 0.0135), (0.6, 0.0125), (1, 0.001)]) * H for k in range(11)], 8, flat=(lambda p: Vector((1, 0.3, 0)), 0.18)), m['pena'], region='head', subdiv=0)
    C.pinta(o, cr, 0.8, 0.15)
C.fim(OUT, {'shirt': 2600, 'coat': 6400, 'xadrez': 5400, 'golaJ': 1700, 'golaJi': 1200, 'hair_cap': 2200, 'xadrezB': 900, 'handL': 2200, 'handR': 2200})
