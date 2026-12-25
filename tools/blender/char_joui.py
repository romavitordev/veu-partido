"""
JOUI JOUKI (Calamidade) — public/models/joui.glb (1,80 m)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Joui Jouki" (as miniaturas "mascarado em Calamidade" e "após receber
a Shinokage", e a de combate):
  · cabelo preto cheio, repartido perto do meio e caindo para os lados; a franja em fios sobre a testa; orelhas de fora; o X na bochecha
    esquerda (textura face_mascarado);
  · a MÁSCARA preta lisa de bico, com o cordão trançado na beirada de cima, os chifres vermelhos nas têmporas, as três riscas de cada
    lado e as fendas brancas (prop_maskOn no rosto / prop_maskSide puxada para o lado: o jogo mostra UMA; a prop_franja só sem ela no rosto);
  · a corda de forca no pescoço; a túnica cinza de gola chinesa com o vivo e os alamares vermelhos; o cinto de corda vermelha trançada, com
    as duas laçadas no quadril esquerdo;
  · o casaco comprido cinza-escuro, aberto, de forro preto e debrum vermelho em toda a volta, o capuz caído, as mangas largas até o
    cotovelo com a cava amarrada em cordão preto;
  · manga justa cinza, faixas pretas no pulso e luvas sem dedos; calça cinza fofa presa em faixas; meias pretas de dedão e chinelos.
As lâminas e as bainhas são de código (models/props.js → addJouiProps e addJouiShinokageProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'joui.glb'
random.seed(1803)
PELE, TUN, TUN_D, CASACO, CASACO_D, FORRO, VERM, VERM_D, PRETO, CALCA, CORDA, CORDA_D, SOLA = '#d0a888', '#5b5a5d', '#434246', '#3a393d', '#232226', '#111114', '#8f1420', '#560a13', '#19191c', '#4c4b4e', '#b0936a', '#7c6243', '#c9c5bb'
C = Corpo('joui', (0.98, 1.0, 1.0), PELE, TUN,
          [(-0.05, 0.158, 0.12), (0.03, 0.153, 0.117), (0.13, 0.15, 0.115), (0.28, 0.166, 0.122), (0.4, 0.186, 0.13), (0.48, 0.184, 0.125), (0.555, 0.138, 0.1), (0.6, 0.088, 0.082), (0.62, 0.079, 0.075)],
          arm_r=(0.057, 0.048, 0.04), leg_r=(0.083, 0.066, 0.052), head_r=(0.131, 0.143, 0.157), peito=0.01, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'skin': material('skin_mascarado', PELE, 0.8), 'face': material('face_mascarado', '#ffffff', 0.8), 'luva': vcol_material('gloves_joui', 0.8),
                        'mascara': vcol_material('mask_joui', 0.4), 'marca': material('fine_marca_joui', '#a01826', 0.6), 'olho': material('fine_olho_joui', '#ffffff', 0.5, emission='#ffffff', strength=1.6)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
rnd = random.Random(18)
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
perna = lambda side: (lambda p, k='leg' + side: auto_weights(sk, p, k))
NK = lambda p: {'neck': 0.55, 'chest': 0.45}


def torcida(nome, pts, R, passo, cores, wf, mat='pano', fecha=False, fios=3):
    for i, part in enumerate(C.corda(pts, R, passo, fios, fecha)):
        C.vc(f'{nome}{i}', part, cores[i % len(cores)], mat, wf, var=0.16)


# ================================================================ TÚNICA cinza: a gola chinesa, o vivo, os alamares e a barra
relief(C.shirt, lambda p: 0.006 * H * (ridge(p.z / H * 13 + math.sin(math.atan2(p.x, -p.y) * 2) * 1.6 + n3(p, 6) * 1.8, 2) - 0.4))
C.pinta(C.shirt, TUN, 1.6)
T0 = arvores(C.shirt)
gola = lambda r, z: [P(math.sin(a) * r, -math.cos(a) * r * 0.97 + 0.004, z - 0.02 * max(0, math.cos(a))) for a in [0.1 + (TAU - 0.2) * q / 36 for q in range(37)]]
C.vc('golaT', shell_grid([gola(r, z) for z, r in ((0.6, 0.094), (0.63, 0.083), (0.665, 0.08), (0.668, 0.075))], 0.005 * H), TUN, 'pano', NK, forte=1.2)
C.vc('golaV', merge(rod(gola(0.082, 0.667), 0.0052 * H, 6), *[rod([gola(r, z)[i] for z, r in ((0.604, 0.096), (0.635, 0.086), (0.665, 0.082))], 0.0045 * H, 5) for i in (0, -1)]), VERM, 'pano', NK)
C.vc('golaC', merge(*[rod([gola(0.087, z)[0] + Vector((0, -0.004 * H, 0)), gola(0.087, z + 0.012)[-1] + Vector((0, -0.004 * H, 0))], 0.0028 * H, 4) for z in (0.61, 0.624, 0.638, 0.652)]), PRETO, 'couro', NK)
xv = -0.2  # o vivo do fecho, um pouco para a direita dele
C.vc('vivo', rod(C.trilho(T0, ((-0.02, 0.585), (-0.12, 0.555), (xv, 0.5), (xv, 0.36), (xv, 0.2), (xv, 0.08)), 30, 0.002), 0.0052 * H, 6, flat=(outward((0, 0)), 0.55)), VERM, 'pano', C.WC)
al = []
for z in (0.485, 0.405, 0.325, 0.245, 0.165):
    ln = lambda a0, a1, dz=0.0: [C.sup(T0, a0 + (a1 - a0) * i / 8, z + dz * math.sin(math.pi * i / 8), 0.004) for i in range(9)]
    al.append(rod(ln(xv - 0.22, 0.3), 0.0052 * H, 6))
    for a, s in ((xv - 0.22, -1), (0.3, 1)):  # a ponta em laço
        al.append(rod([C.sup(T0, a + s * (0.035 - 0.035 * math.cos(t)), z + 0.011 * math.sin(t), 0.004) for t in [i / 10 * TAU for i in range(11)]], 0.004 * H, 5, caps=False))
    al.append(ellipsoid(tuple(C.sup(T0, xv, z, 0.008)), (0.0085 * H, 0.007 * H, 0.0085 * H), 10, 6))
C.vc('alamares', merge(*al), VERM, 'pano', C.WC)
C.calca(CALCA, r=(0.097, 0.1, 0.09, 0.07), quadril=(0.17, 0.134, 0.108), barra=0.62, embola=2.1, dobras=1.55)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())
C.solta('barraT', TUN, [(0.08, 0.165, 0.128), (0.0, 0.182, 0.144), (-0.1, 0.196, 0.16)], fim=lambda a: -0.1 - 0.025 * abs(math.sin(a)), vao=lambda z: lk(z, [(-0.13, 0.2), (0.02, 0.03), (0.1, 0.0)]), dobra=0.008, nd=9, thick=0.008, n=80, m=12, wf=C.WS, forte=1.4)
TS = arvores(C.part('barraT'))
C.vc('barraV', rod([C.sup(TS, a, -0.1 - 0.025 * abs(math.sin(a)) + 0.004, 0.0) for a in [0.21 + (TAU - 0.42) * i / 70 for i in range(71)]], 0.0058 * H, 6), VERM, 'pano', C.WS)

# ================================================================ CINTO de corda vermelha, as laçadas e as pontas no quadril esquerdo
TC_ = arvores(C.part('barraT'), C.shirt)
cinta = [C.sup(TC_, i / 48 * TAU, 0.075 - 0.012 * math.cos(i / 48 * TAU), 0.013) for i in range(49)]
torcida('cintoC', cinta, 0.0175, 0.055, (VERM, VERM_D, '#7a1019'), C.WC, fecha=True)

# ================================================================ CASACO comprido, de forro preto e debrum vermelho
C.coat(0.53, 0.56, [(-0.45, 0.98), (-0.2, 0.86), (0.0, 0.72), (0.2, 0.6), (0.4, 0.55), (0.5, 0.6), (0.6, 0.8)], m['pano'], m['pano'], lap=0.6, thick=0.013, mangas=False, solto=0.018, folds=1.7)
o = C.part('coat')
C.pinta(o, CASACO, 1.7, 0.08)
for v, c_ in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c_.color = lin(FORRO)[:] + (1,) if len(lin(FORRO)[:]) == 3 else lin(FORRO)[:]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.tira_peca(n)
G_ = C.grid
nb = len(G_[0]) - 1
debrum = [r[0] for r in G_] + [p for p in G_[-1][1:-1]] + [r[-1] for r in reversed(G_)]
C.vc('debrum', rod(debrum, 0.0135 * H, 6, flat=(outward((0, 0)), 0.5)), VERM, 'pano', C.WS, var=0.14)
C.lapel(0.585, 0.16, 0.62, m['pano'], m['pano'])
for n in ('lapel1', 'lapel-1'):
    C.pinta(C.part(n), '#242327', 1.3)
C.tira_peca('lapelEdge1', 'lapelEdge-1')
TK = arvores(o, C.part('lapel1'), C.part('lapel-1'))
for q in (1, -1):  # o debrum largo da lapela, do ombro à barriga
    pts = C.trilho(TK, [(q * a, z) for a, z in ((1.28, 0.585), (1.27, 0.55), (1.2, 0.5), (1.12, 0.43), (0.95, 0.34), (0.76, 0.24), (0.62, 0.16))], 34, 0.003)
    C.vc(f'lapV{q}', rod(pts, 0.0145 * H, 6, flat=(outward((0, 0)), 0.42)), VERM, 'pano', C.WC, var=0.14)
C.vc('costC', merge(C.costura(C.trilho(TK, ((2.0, 0.43), (math.pi, 0.415), (TAU - 2.0, 0.43)), 40, 0.004), 0.002), *[C.costura(C.trilho(TK, ((q * 1.62, 0.42), (q * 1.66, 0.2), (q * 1.66, 0.0)), 36, 0.004), 0.002) for q in (1, -1)]), '#5d5c61', 'pano', C.WC)

# as MANGAS largas até o cotovelo, a cava amarrada em cordão preto
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    C.manga(side, TUN_D, ate=0.95, r=(0.06, 0.056, 0.053, 0.047), dobras=1.5, de=0.36, nome='justa', target=1700)
    C.manga(side, CASACO, ate=0.52, r=(0.071, 0.08, 0.094, 0.102), dobras=1.7, target=2200, ombro=0.022, junta=0.04)
    c = s.lerp(e, 0.98)
    C.corta(C.part('manga' + side), lambda q, z=c.z: q.z < z + 0.004 * H)
    if any(x.name == 'arm' + side for x in b.parts):
        C.corta(C.part('arm' + side), lambda q: True)
    anel = lambda r, dz=0.0: [c + D(q / 26 * TAU) * r * H + UP * (dz + 0.004 * math.sin(q * 0.9)) * H for q in range(27)]
    C.vc('mangaB' + side, shell_grid([anel(0.09, 0.014), anel(0.101, 0.006), anel(0.102, -0.006), anel(0.092, -0.008), anel(0.082, 0.01), anel(0.055, 0.035)], 0.004 * H), CASACO_D, 'pano', arma(side), forte=1.0)
    TM = arvores(C.part('manga' + side))
    sx = 1 if side == 'L' else -1
    co_, nn = Vector((sx * 0.142 * H, 0.0, s.z - 0.035 * H)), Vector((sx, 0, -0.34)).normalized()  # a cava: o anel em volta do ombro
    uu = Vector((sx * 0.34, 0, 1)).normalized()
    TM += arvores(C.part('coat'))

    def lado(t, dz, off=0.003):
        c_, d = co_ + nn * dz * H, uu * math.cos(t) + Vector((0, -1, 0)) * math.sin(t)
        hs = [x[0] for x in (T.ray_cast(c_ + d * 0.3 * H, -d) for T in TM) if x[0] is not None]
        return c_ + d * (max(((x - c_).dot(d) for x in hs), default=0.08 * H) + off * H)
    aa, cr = [-1.75 + 3.5 * i / 24 for i in range(25)], []
    for dz in (0.017, -0.017):
        cr.append(rod([lado(a, dz) for a in aa], 0.0046 * H, 5))
    for i in range(len(aa) - 1):
        cr.append(rod([lado(aa[i], 0.018, 0.005), lado(aa[i + 1], -0.018, 0.005)], 0.0036 * H, 4))
    C.vc('cava' + side, merge(*cr), PRETO, 'couro', arma(side))
    # as faixas pretas do pulso e a luva sem dedos
    r_ = lambda t: lk(t, [(0.0, 0.0535), (1.0, 0.0445)]) * H
    pts = [e.lerp(h, 0.5 + 0.54 * i / 90) + D(i / 90 * 6 * TAU * sx) * r_(i / 90) + UP * 0.008 * H * math.sin(i / 90 * 6 * TAU + i * 0.05) for i in range(91)]
    C.vc('faixaB' + side, rod(pts, 0.0125 * H, 6, flat=(outward((e.x, e.y)), 0.34)), PRETO, 'pano', arma(side), var=0.25, forte=0.9)
    cp, cl, cb = lin(PELE), lin('#1d1d20'), lin('#3a393e')
    C.pinta(C.part('hand' + side), lambda p, z=h.z: cl if (p.z - z) / H > -0.056 else (cb if (p.z - z) / H > -0.063 else cp), 1.0)

# ================================================================ CAPUZ caído: o saco nas costas e a boca com o debrum vermelho
K = Clay(0.035)
boca = [P(0.108, -0.06, 0.585), P(0.13, -0.01, 0.612), P(0.122, 0.062, 0.634), P(0.068, 0.118, 0.646), P(0.0, 0.134, 0.648)]
for q in (1, -1):
    K.chain([Vector((p.x * q, p.y, p.z)) for p in boca], [r * H for r in (0.018, 0.031, 0.038, 0.04, 0.041)])
    K.chain([P(q * 0.112, 0.07, 0.605), P(q * 0.088, 0.135, 0.545), P(0, 0.168, 0.5)], [0.044 * H, 0.054 * H, 0.056 * H])
K.chain([P(0, 0.14, 0.62), P(0, 0.172, 0.55), P(0, 0.17, 0.475)], [0.038 * H, 0.054 * H, 0.04 * H])
o = b.add('capuz', K.mesh(res=0.0085, smooth=2, target=3400, disp=lambda p: 0.011 * H * (ridge(p.z / H * 13 + abs(p.x) / H * 12 + n3(p, 6) * 1.7, 2) - 0.4)), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, CASACO, 1.6)
C.vc('capuzV', merge(*[rod([catmull([Vector((p.x * q * 0.9, p.y - 0.01 * H * (p.y < 0), p.z + 0.03 * H)) for p in boca], i / 24) for i in range(25)], 0.0095 * H, 6) for q in (1, -1)]), VERM, 'pano', C.WC, var=0.12)
C.vc('capuzF', shell_grid([[P(math.sin(a) * r, -math.cos(a) * r + 0.006, z) for a in [1.15 + (TAU - 2.3) * q / 28 for q in range(29)]] for z, r in ((0.648, 0.114), (0.618, 0.105), (0.586, 0.1))], 0.003 * H), FORRO, 'pano', C.WC)

# ================================================================ a CORDA DE FORCA: por fora da gola, o V no peito, o nó e a ponta
TP = arvores(C.shirt)
meia = lambda q: [P(0, 0.1, 0.655), P(q * 0.07, 0.078, 0.648), P(q * 0.108, 0.02, 0.632), P(q * 0.1, -0.045, 0.606)] + [C.sup(TP, q * a, z, 0.013) for a, z in ((0.62, 0.56), (0.36, 0.5), (0.13, 0.445), (0.05, 0.42))]
for q in (1, -1):
    torcida(f'forca{q}', [catmull(meia(q), i / 40) for i in range(41)], 0.0135, 0.04, (CORDA, CORDA_D, '#977a52'), C.WC)
no = [C.sup(TP, 0.02, 0.42 - 0.075 * i / 60, 0.016) + (Vector((math.sin(i / 60 * 5.5 * TAU), -math.cos(i / 60 * 5.5 * TAU) * 0.8, 0)) * 0.0185 * H) for i in range(61)]
C.vc('forcaN', rod(no, 0.0092 * H, 6), CORDA, 'pano', C.WC, var=0.2)
torcida('forcaP', [C.sup(TP, 0.03, 0.345 - 0.085 * i / 10, 0.014 + 0.002 * i / 10) for i in range(11)], 0.0125, 0.04, (CORDA, CORDA_D, '#977a52'), C.WC)
C.vc('forcaF', C.desfia([C.sup(TP, 0.03 + 0.05 * math.sin(i * 1.3), 0.262, 0.014 + 0.006 * math.cos(i * 1.3)) for i in range(10)], 0.0036, 0.03, 0.004), CORDA, 'pano', C.WC, var=0.2)

# as duas LAÇADAS vermelhas saindo por cima da abertura do casaco, o nó e as duas pontas
TL = arvores(C.part('coat'), C.part('barraT'), C.part('lapel1'))
ln_ = C.sup(TL, 0.62, 0.08, 0.02)
pr = lambda x, z, y=0.0: ln_ + D(0.62).cross(UP) * -x * H + UP * z * H + D(0.62) * y * H
for i, (gx, L, w) in enumerate(((-0.5, 0.115, 0.036), (0.45, 0.125, 0.04))):  # as argolas para cima
    d, e_ = Vector((math.sin(gx), math.cos(gx))), Vector((math.cos(gx), -math.sin(gx)))
    pts = [pr(d.x * L * (0.5 - 0.5 * math.cos(t)) + e_.x * w * math.sin(t), d.y * L * (0.5 - 0.5 * math.cos(t)) + e_.y * w * math.sin(t), 0.008 + 0.012 * math.sin(t / 2)) for t in [k / 22 * TAU for k in range(23)]]
    torcida(f'lacada{i}', pts, 0.0135, 0.045, (VERM, VERM_D, '#7a1019'), C.WC)
C.vc('lacoN', rod([pr(0.024 * math.cos(t), 0.004 * math.sin(3 * t) + 0.018 * math.sin(t), 0.012 + 0.008 * math.cos(2 * t)) for t in [k / 20 * TAU for k in range(21)]], 0.0135 * H, 7, caps=False), VERM, 'pano', C.WC, var=0.16)
for i, (x1, z1) in enumerate(((-0.02, -0.2), (0.035, -0.25))):
    pts = [pr(x1 * t, z1 * t, 0.01 + 0.02 * t + 0.006 * math.sin(t * 5 + i)) for t in [k / 14 for k in range(15)]]
    torcida(f'pontaC{i}', pts, 0.0115, 0.042, (VERM, VERM_D, '#7a1019'), C.WS)
    C.vc(f'pontaF{i}', C.desfia([pts[-1] + D(k) * 0.006 * H for k in range(9)], 0.0036, 0.034, 0.005, seed=i), VERM, 'pano', C.WS, var=0.25)

# ================================================================ CANELAS enfaixadas, MEIAS de dedão e CHINELOS
for side in ('L', 'R'):
    s, k, f = (1 if side == 'L' else -1), sk['k' + side], sk['foot' + side]
    wf = lambda p, g='k' + side: auto_weights(sk, p, g)
    tp = lambda x, y, z=0.0: Vector((f.x + s * x * H, f.y - y * H, f.z + z * H))
    U = Clay(0.02)
    U.chain([tp(0, -0.03, 0.018), tp(0, 0.045, 0.03), tp(0.004, 0.1, 0.006)], [0.043 * H, 0.043 * H, 0.036 * H])
    U.chain([tp(0, 0.0, 0.02), Vector((f.x, f.y, f.z + 0.06 * H)).lerp(k, 0.0), f.lerp(k, 0.42)], [0.044 * H, 0.05 * H, 0.058 * H])
    U.ell(tp(-0.021, 0.15, 0.0), (0.0185 * H, 0.034 * H, 0.021 * H))  # o dedão
    U.ell(tp(0.021, 0.138, -0.001), (0.0265 * H, 0.034 * H, 0.02 * H))
    U.ell(tp(0, 0.05, -0.09), (0.2 * H, 0.3 * H, 0.067 * H), neg=True)
    if any(x.name == 'leg' + side for x in b.parts):
        C.corta(C.part('leg' + side), lambda c: True)
    o = C.vc('meia' + side, U.mesh(res=0.0055, smooth=2, target=1500, disp=lambda p: 0.0032 * H * (ridge((p.z - f.z) / H * 26 + (p.y - f.y) / H * 12 + n3(p, 8), 2) - 0.4)), PRETO, 'pano', wf, forte=1.2)
    C.vc('sola' + side, sole_part((f.x + s * 0.003 * H, f.y - 0.058 * H, f.z - 0.03 * H), (0.098 * H, 0.27 * H, 0.02 * H)), SOLA, 'couro', wf)
    C.vc('solaB' + side, sole_part((f.x + s * 0.003 * H, f.y - 0.058 * H, f.z - 0.041 * H), (0.1 * H, 0.272 * H, 0.009 * H)), '#55524c', 'couro', wf)
    TM = arvores(o)
    top = lambda x, y: (TM[0].ray_cast(tp(x, y, 0.3), Vector((0, 0, -1)))[0] or tp(x, y, 0.03)) + UP * 0.004 * H
    C.vc('tira' + side, merge(*[rod([catmull([tp(-0.001, 0.128, -0.012), top(0.0, 0.112), top(q * 0.022, 0.085), tp(q * 0.047, 0.05, 0.004), tp(q * 0.05, 0.03, -0.02)], i / 14) for i in range(15)], 0.0085 * H, 6, flat=(lambda p: UP, 0.6)) for q in (1, -1)]), '#2e2d33', 'couro', wf)
    x_ = lambda a, z, off=0.003: C.sup(TM, a, (f.z + z * H - hz) / H, off, (f.x, f.y))
    fx = [rod([x_(q * (-1.5 + 3.0 * i / 12), 0.085 + 0.085 * i / 12) for i in range(13)], 0.0105 * H, 6, flat=(outward((f.x, f.y)), 0.35)) for q in (1, -1)]  # as faixas em X da canela
    fx += [rod([x_(q / 22 * TAU, z + 0.005 * math.sin(q / 22 * TAU), 0.003) for q in range(23)], 0.0115 * H, 6, caps=False, flat=(outward((f.x, f.y)), 0.35)) for z in (0.078, 0.18)]
    C.vc('faixaP' + side, merge(*fx), '#323137', 'pano', wf, var=0.2)
    c = k.lerp(f, 0.62)
    C.vc('barraP' + side, rod([c + D(q / 24 * TAU) * (0.069 + 0.004 * math.sin(q * 1.9)) * H for q in range(25)], 0.017 * H, 7, caps=False), CALCA, 'pano', perna(side), var=0.14, forte=1.0)

# ================================================================ CABELO preto cheio, a risca perto do meio
C.hair_tools((14, 68))
CAB, CAB_R = '#232328', '#0b0b0e'
low = lambda a: lk(abs(a), [(0, 47), (24, 43), (46, 27), (62, 13), (80, 9), (100, 2), (125, -18), (180, -34)])
C.calota(low, '#131317', 0.032)
M = []
for t0, base, n, r, desce in ((0.5, 0.018, 34, 0.0185, 0.0), (0.24, 0.032, 28, 0.021, 0.0), (0.02, 0.041, 20, 0.022, 0.0)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.25, 0.25)) / n
        if abs(a) < 40:
            continue
        fim_ = lk(abs(a), [(40, 40), (52, 27), (64, 12), (76, 4), (95, -2), (125, -24), (180, -36)]) + (0 if t0 > 0.4 else 5 if t0 > 0.1 else 11) + random.uniform(-4, 4)
        x = lk(abs(a), [(40, 0.006), (70, 0.004), (100, -0.004), (140, -0.009), (180, -0.007)]) * (1 if t0 < 0.4 else 0.6)
        M.append(C.lock([C.from_part(a, fim_, t0, base), C.from_part(a, fim_, (t0 + 1) / 2 - 0.05, base + 0.014 + x), C.from_part(a, fim_, 0.86, base + 0.008 + x), C.on(a + random.uniform(-4, 4), fim_, base * 0.3 + x * 0.5)], r * random.uniform(0.85, 1.15), 6, 0.45, r0=0.6, tip=0.02, m=13, full=0.55))
for q in (1, -1):  # o topete partido: sobe da risca, contorna a testa e cai atrás da têmpora
    for i in range(9):  # i = 0 é a mecha da beirada; as outras vêm atrás dela
        dv, tr_ = 0.012 * math.sin(i * 1.9) + 0.004, i * 5.5
        ate_ = 66 + i * 5
        meio = lambda t, el, o_: C.on(14 + (q * (ate_ * t + tr_ * 0.3) - 14) * 1.0, el + tr_ * 0.35, o_ + dv)
        M.append(C.lock([C.on(14 + q * 2, 66 + i * 1.5, 0.026), meio(0.3, 61, 0.05), meio(0.62, 49, 0.052), meio(0.86, 32, 0.04), meio(1.0, 14 - (i % 3) * 4, 0.022), meio(1.03, 5 - (i % 3) * 4, 0.01)], 0.0225 * random.uniform(0.85, 1.1), 6, 0.46, r0=0.55, tip=0.02, m=16, full=0.6))
C.cabelo(M, CAB, raiz=CAB_R)
F = []  # a FRANJA em fios sobre a testa: só sem a máscara no rosto
for a0, a1, e1, r in ((22, 58, 4, 0.019), (19, 47, 12, 0.0185), (17, 41, 2, 0.014), (16, 33, 20, 0.016), (14, 25, 15, 0.012), (12, 15, 27, 0.0125), (11, 4, 21, 0.0135), (9, -2, 10, 0.0095), (7, -14, 20, 0.0155), (4, -25, 12, 0.0165), (2, -32, 1, 0.012), (0, -41, 13, 0.0185), (-4, -54, 3, 0.019)):
    F.append(C.lock([C.on(a0, 62, 0.036), C.on((a0 * 2 + a1) / 3, 53, 0.058), C.on((a0 + a1 * 2) / 3, (53 + e1) / 2 + 6, 0.052), C.on(a1 + (4 if a1 > 14 else -4), e1, 0.022)], r, 6, 0.42, r0=0.8, tip=0.02, m=13, full=0.6))
C.cabelo(F, CAB, nome='prop_franja', raiz=CAB_R)

# ================================================================ a MÁSCARA: casca lisa de bico, colada no rosto
TF = arvores(C.head)
hz_ = (hc.z - hz) / H
NU, NV = 32, 30
ZT, ZB = 0.122, -0.152
zv = lambda v: ZT + (ZB - ZT) * v
LA = [Vector((x, 0, 0)) for x in (0.4, 0.86, 1.06, 1.16, 1.18, 1.14, 1.04, 0.88, 0.68, 0.45, 0.16)]
la = lambda v: catmull(LA, min(0.9999, max(0.0, v))).x  # meia largura (rad)
raio = [[(C.sup(TF, la(j / NV) * (i / NU * 2 - 1), hz_ + max(-0.128, zv(j / NV)), 0.0) - Vector((0, 0, hc.z + max(-0.128, zv(j / NV)) * H))).length / H for i in range(NU + 1)] for j in range(NV + 1)]
for _ in range(14):  # some com o nariz, a boca e as órbitas
    raio = [[raio[j][i] * 0.4 + 0.15 * (raio[max(0, j - 1)][i] + raio[min(NV, j + 1)][i] + raio[j][max(0, i - 1)] + raio[j][min(NU, i + 1)]) for i in range(NU + 1)] for j in range(NV + 1)]


def MK(a, z, off=0.0):  # ponto da máscara pelo ângulo e pela altura (H, a partir do centro da cabeça)
    v = max(0.0, min(1.0, (ZT - z) / (ZT - ZB)))
    u = max(-1.0, min(1.0, a / la(v)))
    x, y = (u + 1) / 2 * NU, v * NV
    i, j = min(NU - 1, int(x)), min(NV - 1, int(y))
    fx, fy = x - i, y - j
    r = (raio[j][i] * (1 - fx) + raio[j][i + 1] * fx) * (1 - fy) + (raio[j + 1][i] * (1 - fx) + raio[j + 1][i + 1] * fx) * fy
    xx = abs(math.sin(a) * r)
    bico = lk(z, [(-0.152, -0.012), (-0.12, 0.004), (-0.05, 0.05), (-0.035, 0.046), (0.01, 0.022), (0.04, 0.007), (0.07, 0.0)]) * max(0.0, 1 - xx / lk(z, [(-0.16, 0.07), (-0.05, 0.04), (0.02, 0.022)]))
    orb = -0.005 * math.exp(-((xx - 0.052) / 0.022) ** 2 - ((z - 0.012) / 0.014) ** 2)
    d = D(a)
    return Vector((0, 0, hc.z + z * H)) + d * (r + 0.011 + off + orb) * H + Vector((0, -bico * H, 0))


def fita_(topo, base, n=16, off=0.0022, esp=0.0022):  # remendo entre duas linhas (a, z) sobre a máscara
    A = [catmull([Vector((a, z, 0)) for a, z in topo], i / n) for i in range(n + 1)]
    B = [catmull([Vector((a, z, 0)) for a, z in base], i / n) for i in range(n + 1)]
    g = [[MK(*(A[i].lerp(B[i], t)[:2]), off) for i in range(n + 1)] for t in (0, 0.33, 0.67, 1)]
    return shell_grid(g if topo[0][0] < topo[-1][0] else [r[::-1] for r in g], esp * H)


def side_fn(p):  # a mesma máscara girada para o lado direito dele e mais alta
    d = p - hc
    a = math.radians(-93)
    return hc + Vector(((d.x * math.cos(a) - d.y * math.sin(a)) * 1.19, (d.x * math.sin(a) + d.y * math.cos(a)) * 1.19 + 0.006 * H, d.z * 0.94 + 0.05 * H))


for nome, fn in (('prop_maskOn', None), ('prop_maskSide', side_fn)):
    tr = (lambda part: xform(part, fn)) if fn else (lambda part: part)
    casca = shell_grid([[MK(la(j / NV) * (i / NU * 2 - 1), zv(j / NV)) for i in range(NU + 1)] for j in range(NV + 1)], 0.005 * H)
    C.vc(nome + '_casca', tr(casca), '#1b1b1f', 'mascara', region='head', forte=0.7, var=0.03)
    beira = [MK(la(v) * q, zv(v), 0.002) for q, vs in ((-1, [0.42 - 0.42 * i / 14 for i in range(15)]), (1, [0.42 * i / 14 for i in range(15)])) for v in vs]
    beira = beira[:15] + [MK(-0.4 + 0.8 * i / 8, ZT, 0.002) for i in range(1, 8)] + beira[15:]
    for i, part in enumerate(C.corda(beira, 0.0085, 0.03, 2)):
        C.vc(f'{nome}_tranca{i}', tr(part), ('#2c2b31', '#0e0e11')[i], 'mascara', region='head', var=0.12)
    vm = []
    for s in (1, -1):
        o_ = lambda l: [(s * a, z) for a, z in l]
        vm.append(fita_(o_([(0.5, 0.034), (0.6, 0.055), (0.7, 0.078), (0.8, 0.105)]), o_([(0.52, 0.032), (0.8, 0.03), (1.08, 0.036), (0.82, 0.105)])))  # o chifre da têmpora
        vm.append(fita_(o_([(0.3, 0.022), (0.5, 0.03), (0.75, 0.02), (1.1, 0.016)]), o_([(0.3, 0.02), (0.5, 0.021), (0.75, 0.009), (1.1, 0.014)])))  # a sobrancelha
        for z0, z1, a0, a1 in ((-0.008, 0.002, 0.42, 1.12), (-0.03, -0.018, 0.4, 1.1), (-0.055, -0.04, 0.44, 1.02)):  # as riscas da bochecha
            vm.append(fita_(o_([(a0, z0), (a0 + 0.2, z0 + 0.002), ((a0 + a1) / 2 + 0.1, z0 - 0.004), (a1, z1)]), o_([(a0, z0 - 0.002), (a0 + 0.2, z0 - 0.012), ((a0 + a1) / 2 + 0.1, z0 - 0.013), (a1, z1 - 0.001)])))
    b.add(nome + '_marcas', tr(merge(*vm)), m['marca'], region='head', subdiv=0)
    olhos = merge(*[fita_([(s * a, z) for a, z in ((0.22, 0.004), (0.32, 0.013), (0.45, 0.018), (0.58, 0.017))], [(s * a, z) for a, z in ((0.22, 0.003), (0.32, 0.0), (0.45, 0.004), (0.58, 0.015))], off=0.004) for s in (1, -1)])
    b.add(nome + '_olhos', tr(olhos), m['olho'], region='head', subdiv=0)
    b.group(nome)
C.fim(OUT, {'capuz': 3000, 'barraT': 2200})
