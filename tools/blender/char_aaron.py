"""
AARON (Ordo Realitas, atirador de elite) — public/models/aaron.glb
Pelas artes da galeria da wiki "Aaron" (corpo inteiro de frente e de costas no Hexatombe, busto e arte do rifle, vistas em 2026-12-25):
  · CAPUZ preto grande e fundo, de friso cinza, com as duas pontas caindo no peito; o rosto NUNCA aparece;
  · MÁSCARA DE GÁS de borracha preta: duas lentes redondas grandes VERMELHAS de aro rebitado e o filtro redondo de metal na boca, um
    pouco para o lado;
  · suéter canelado cinza de gola alta e enrolada; sobretudo preto aberto até o meio da coxa, lapela larga, botões pequenos do lado
    direito dele, casas do outro, a faixa cinza em volta dos braços e das costas, punho virado;
  · luvas caneladas sem dedos, calça preta justa com dobras, coturno de aba virada e cadarço castanho; a bandoleira no ombro esquerdo.
O rifle .50, o gancho e o brilho das lentes: models/aaronProps.js.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'aaron.glb'
random.seed(1997)
PELE, CASACO, FORRO, FRISO, SUETER, SUETER_D, CALCA, BOTA, LUVA, COURO, BORRACHA, METAL = '#84563b', '#2b2c32', '#1b1c20', '#74777c', '#54575c', '#3b3d42', '#232429', '#232226', '#5b5e62', '#5b3c26', '#26272b', '#a9adb0'
C = Corpo('aaron', (1.02, 1.02, 1.05), PELE, SUETER,
          [(0.0, 0.16, 0.124), (0.07, 0.152, 0.12), (0.17, 0.152, 0.118), (0.3, 0.176, 0.128), (0.4, 0.198, 0.136), (0.48, 0.196, 0.13), (0.56, 0.146, 0.106), (0.605, 0.09, 0.082), (0.62, 0.08, 0.076)],
          arm_r=(0.058, 0.048, 0.04), leg_r=(0.084, 0.068, 0.054), head_r=(0.13, 0.143, 0.157), peito=0.008, neck_r=0.062, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'face': material('fine_pescoco_aaron', PELE, 0.8), 'luva': vcol_material('gloves_aaron', 0.85), 'borracha': vcol_material('mask_aaron', 0.45),
                        'lente': material('fine_lente_aaron', '#b3140f', 0.12, emission='#d01c12', strength=0.55), 'brilho': material('fine_brilho_aaron', '#ff8f78', 0.1, emission='#ff7a60', strength=0.9),
                        'escuro': material('fine_escuro_aaron', '#050506', 1.0)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
FR = lambda p: Vector((0, -1, 0))

# ================================================================ SUÉTER canelado e a gola alta enrolada
T0 = arvores(C.shirt)
C.vc('canelado', merge(*[rod([C.sup(T0, a, z, 0.0012) for z in [0.57 - 0.53 * k / 18 for k in range(19)]], 0.0036 * H, 4) for a in [-0.95 + 1.9 * i / 32 for i in range(33)]]), SUETER, 'pano', C.WC, var=0.12)


def rolo(z, rx, ry, r, cai, fase, n=40):  # uma volta da gola: mais baixa na frente, amassada
    pts = []
    for q in range(n + 1):
        a = q / n * TAU
        pts.append(P(math.sin(a) * rx, -math.cos(a) * ry - 0.006, z - cai * max(0, math.cos(a)) + 0.005 * math.sin(a * 2 + fase)))
    return rod(pts, [r * H * (1 + 0.13 * math.sin(q / n * TAU * 3 + fase * 2)) for q in range(n + 1)], 9, caps=False)


for i, (z, rx, ry, r, cai, fase) in enumerate(((0.602, 0.095, 0.092, 0.027, 0.034, 0.4), (0.642, 0.088, 0.09, 0.027, 0.03, 2.0), (0.682, 0.081, 0.086, 0.025, 0.026, 3.7), (0.712, 0.074, 0.078, 0.019, 0.022, 5.1))):
    C.vc(f'gola{i}', rolo(z, rx, ry, r, cai, fase), SUETER if i % 2 == 0 else '#494c51', 'pano', C.WT, forte=1.2, var=0.1)
C.vc('golaVinco', rod([P(-0.066, -0.093, 0.655), P(-0.02, -0.122, 0.615), P(0.034, -0.121, 0.575), P(0.07, -0.106, 0.552)], [0.002 * H, 0.0046 * H, 0.0046 * H, 0.002 * H], 5), SUETER_D, 'pano', C.WT)

# ================================================================ CALÇA preta de dobras e COTURNOS de aba virada
C.calca(CALCA, r=(0.098, 0.094, 0.08, 0.07), quadril=(0.176, 0.136, 0.112), barra=0.62, embola=1.35, dobras=1.2)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())
def cai_(a, z, off):  # a barra cai reta do quadril, sem colar na virilha
    r = max((C.sup(TQ, a, zz, 0.0) - P(0, 0, zz)).length for zz in (0.06, 0.02, -0.02))
    return P(0, 0, z) + D(a) * (r + (off + 0.004 * math.sin(a * 11 + 1) * smoothstep(0.04, -0.05, z)) * H)


barra_ = [[(C.sup(TQ, -0.62 + 1.24 * i / 26, z, o_) if z > 0.06 else cai_(-0.62 + 1.24 * i / 26, z, o_)) for i in range(27)] for z, o_ in ((0.085, 0.002), (0.03, 0.002), (-0.03, 0.003), (-0.075, 0.003), (-0.08, 0.006), (-0.112, 0.006), (-0.118, 0.0))]
C.vc('barraSueter', shell_grid(barra_, 0.006 * H), lambda p: lin(SUETER_D) if (p.z - hz) / H < -0.077 else lin(SUETER), 'pano', C.WT, forte=1.0)
C.vc('barraCanelas', merge(*[rod([cai_(a, z, 0.0095) for z in (-0.082, -0.11)], 0.0036 * H, 4) for a in [-0.6 + 1.2 * i / 22 for i in range(23)]]), SUETER_D, 'pano', C.WT, var=0.1)
C.calcado(BOTA, '#141416', cano=0.15, cadarco='#a5814f', r_cano=0.062, boca='#303136', larg=1.06, alto_sola=0.032)
for side in ('L', 'R'):
    f = sk['foot' + side]
    wf = lambda p, r='k' + side: auto_weights(sk, p, r)
    TB = arvores(C.part('bota' + side))
    q_ = lambda a, z, off: C.sup(TB, a, (f.z + z * H - hz) / H, off, (f.x, f.y + 0.006 * H))
    # a aba virada do cano: aberta na frente, com a costura
    C.vc('aba' + side, shell_grid([[q_(0.5 + (TAU - 1.0) * i / 24, z - 0.012 * math.cos(0.5 + (TAU - 1.0) * i / 24), o_) for i in range(25)] for z, o_ in ((0.2, 0.004), (0.192, 0.0115), (0.165, 0.0135), (0.146, 0.009))], 0.005 * H), '#33343a', 'couro', wf, forte=1.0)
    C.vc('dentes' + side, merge(*[rod([Vector((f.x + s * 0.04 * H, f.y - (0.17 - 0.036 * i) * H, f.z - 0.031 * H)), Vector((f.x + s * 0.057 * H, f.y - (0.17 - 0.036 * i) * H, f.z - 0.031 * H))], 0.0085 * H, 5) for i in range(7) for s in (1, -1)]), '#101012', 'couro', wf)

# ================================================================ SOBRETUDO aberto: corpo, mangas, lapela, friso, faixa, botões
GAP = [(-0.46, 0.62), (-0.2, 0.5), (0.0, 0.4), (0.2, 0.34), (0.38, 0.38), (0.5, 0.5), (0.6, 0.7)]
C.coat(0.42, 0.3, GAP, m['pano'], m['pano'], lap=0.64, thick=0.013, mangas=False, solto=0.008, folds=1.55)
C.pinta(C.part('coat'), CASACO, 1.7)
o = C.part('coat')  # o avesso do casaco, no escuro
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [q * 0.45 for q in c.color[:3]] + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), FRISO, 0.12)
C.lapel(0.565, 0.1, 0.6, m['pano'], m['pano'])
for s_ in (1, -1):
    C.pinta(C.part(f'lapel{s_}'), '#33343b', 1.1)
    C.pinta(C.part(f'lapelEdge{s_}'), FRISO, 0.12)
for side in ('L', 'R'):
    C.manga(side, CASACO, ate=0.86, r=(0.073, 0.071, 0.067, 0.061), dobras=1.5, ombro=0.022, junta=0.038)
    e, h = sk['e' + side], sk['hand' + side]
    wf = lambda p, k='arm' + side: auto_weights(sk, p, k)
    anel = lambda t, r, n=24: [e.lerp(h, t) + D(q / n * TAU) * r * H for q in range(n + 1)]
    C.vc('punho' + side, shell_grid([anel(0.5, 0.0665), anel(0.52, 0.0725), anel(0.66, 0.0735), anel(0.73, 0.0715), anel(0.745, 0.064)], 0.009 * H), '#303137', 'pano', wf, forte=1.0)
    C.vc('punhoF' + side, merge(rod(anel(0.505, 0.071), 0.0048 * H, 6, caps=False), rod(anel(0.742, 0.069), 0.004 * H, 6, caps=False)), FRISO, 'pano', wf, forte=0.12)
TM = arvores(C.part('coat'))
for side in ('L', 'R'):  # a faixa cinza do alto do braço
    s, e = sk['s' + side], sk['e' + side]
    TA = arvores(C.part('manga' + side))
    c = s.lerp(e, (s.z - hz - 0.392 * H) / (s.z - e.z))
    pts = [C.sup(TA, a, (c.z - hz) / H, 0.0035, (c.x, c.y)) for a in [q / 26 * TAU for q in range(27)]]
    C.vc('faixaB' + side, rod(pts, 0.0115 * H, 7, caps=False, flat=(outward((c.x, c.y)), 0.3)), FRISO, 'pano', lambda p, k='arm' + side: auto_weights(sk, p, k), forte=0.12)
C.vc('faixaC', rod([C.sup(TM, 1.62 + (TAU - 3.24) * q / 40, 0.392, 0.0035) for q in range(41)], 0.0115 * H, 7, flat=(outward((0, 0)), 0.3)), FRISO, 'pano', C.WC, forte=0.12)
C.vc('costuraC', rod([C.sup(TM, math.pi, z, 0.0015) for z in [0.37 - 0.75 * k / 24 for k in range(25)]], 0.0028 * H, 4), FORRO, 'pano', C.WC)
OB = [C.part('coat'), C.part('lapel1'), C.part('lapel-1')]
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TM, -(C.gap(z) + 0.13), z, 0.004)), (0.0105 * H, 0.0062 * H, 0.0105 * H), 10, 5) for z in (0.05, -0.03, -0.11, -0.19)]
                     + [ellipsoid(tuple(C.front(-0.155, z, 0.005, OB)), (0.0095 * H, 0.006 * H, 0.0095 * H), 10, 5) for z in (0.47, 0.41, 0.35, 0.29)]), '#77797d', 'metal', C.WC)
C.vc('casas', merge(*[rod([C.sup(TM, C.gap(z) + 0.09, z, 0.003), C.sup(TM, C.gap(z) + 0.2, z, 0.003)], 0.0036 * H, 5) for z in (0.05, -0.03, -0.11, -0.19)]), FRISO, 'pano', C.WC)
for q in (1, -1):  # a boca dos bolsos
    c0 = [C.sup(TM, q * a, z, 0.0035) for a, z in ((0.98, 0.03), (1.12, -0.04), (1.22, -0.11))]
    C.vc(f'bolso{q}', rod([catmull(c0, i / 10) for i in range(11)], 0.0085 * H, 6, flat=(outward((0, 0)), 0.45)), '#383940', 'pano', C.WS)

# ================================================================ LUVAS sem dedos, caneladas, de barra clara
for side in ('L', 'R'):
    h_ = sk['hand' + side]
    cp, cl, cb = lin(PELE), lin(LUVA), lin('#a6a9ab')
    C.pinta(C.part('hand' + side), lambda p, z0=h_.z: cl if (p.z - z0) / H > -0.056 else (cb if (p.z - z0) / H > -0.066 else cp), 1.0)
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    C.vc('luvaP' + side, merge(*[rod([h_ + UP * (0.066 - 0.0125 * i) * H + D(q / 18 * TAU) * (0.0435 + 0.0008 * i) * H for q in range(19)], 0.0078 * H, 6, caps=False) for i in range(6)]), LUVA, 'pano', wf, forte=1.0)

# ================================================================ BANDOLEIRA de couro no ombro esquerdo
TB = arvores(C.part('coat'), C.part('lapel1'))
alca = [C.sup(TB, a, z, 0.007) for a, z in ((1.62, 0.2), (1.32, 0.27), (1.08, 0.34), (0.92, 0.42), (0.84, 0.5))] + [P(0.128, -0.05, 0.6), P(0.128, 0.02, 0.61)] + [C.sup(TB, a, z, 0.007) for a, z in ((2.35, 0.53), (2.4, 0.44), (2.2, 0.32), (1.8, 0.2))]
C.vc('alca', rod([catmull(alca, i / 48) for i in range(49)], 0.0175 * H, 7, flat=(outward((0, 0)), 0.28)), COURO, 'couro', C.WC, forte=0.8)
C.vc('fivela', rod([C.sup(TB, 0.9 + dx, z, 0.0135) for dx, z in ((-0.1, 0.45), (0.1, 0.45), (0.1, 0.415), (-0.1, 0.415), (-0.1, 0.45))], 0.0042 * H, 6, caps=False), METAL, 'metal', C.WC)

# ================================================================ MÁSCARA DE GÁS
V = lambda x, y, z: hc + Vector((x * H, y * H, z * H))
K = Clay(0.02)
K.ell(V(0, -0.006, -0.004), (0.136 * H, 0.15 * H, 0.158 * H))
K.ell(V(0, -0.128, -0.07), (0.066 * H, 0.056 * H, 0.056 * H), k=0.05 * H)     # o focinho
K.ell(V(0, -0.105, -0.115), (0.072 * H, 0.052 * H, 0.04 * H), k=0.04 * H)     # o queixo da borracha
K.chain([V(0, -0.156, 0.075), V(0, -0.166, 0.03), V(0, -0.168, -0.03)], [0.012 * H, 0.015 * H, 0.02 * H], k=0.02 * H)  # a crista do nariz
for q in (1, -1):
    K.chain([V(q * 0.03, -0.158, 0.086), V(q * 0.075, -0.138, 0.088), V(q * 0.112, -0.09, 0.07)], [0.012 * H, 0.013 * H, 0.01 * H], k=0.02 * H)  # o vinco por cima das lentes
    K.chain([V(q * 0.052, -0.13, -0.055), V(q * 0.09, -0.1, -0.065), V(q * 0.122, -0.04, -0.05)], [0.014 * H, 0.012 * H, 0.008 * H], k=0.02 * H)  # a bochecha
K.ell(V(0, 0.16, 0.0), (0.2 * H, 0.14 * H, 0.24 * H), neg=True)
MASC = b.add('mascara', K.mesh(res=0.006, smooth=2, target=4200, disp=lambda p: 0.0016 * H * n3(p, 9)), m['borracha'], region='head', subdiv=0)
C.pinta(MASC, BORRACHA, 1.6, 0.1)
TK = arvores(MASC)
C.head.data.materials.append(m['escuro'])  # a testa e a nuca somem no capuz; só o pescoço é pele
for f_ in C.head.data.polygons:
    if f_.center.z > hc.z - 0.1 * H:
        f_.material_index = len(C.head.data.materials) - 1


def disco(c, n, r, prof):  # anéis de um perfil [(raio, avanço)] em volta do eixo n
    n = n.normalized()
    u = n.cross(UP).normalized(); v = u.cross(n)
    return shell_grid([[c + (u * math.cos(a) + v * math.sin(a)) * rr * r + n * av * H for a in [q / 28 * TAU for q in range(29)]] for rr, av in prof], 0.0025 * H)


RL = 0.047 * H
aro, reb, len_, bri = [], [], [], []
for q in (1, -1):
    n = Vector((q * 0.3, -1, 0.05)).normalized()
    c = V(q * 0.0545, -0.146, 0.026)
    u = n.cross(UP).normalized(); v = u.cross(n)
    aro.append(disco(c, n, RL, ((1.2, -0.022), (1.24, 0.004), (1.17, 0.015), (1.04, 0.017), (0.97, 0.011), (0.95, 0.0))))
    Q_ = Vector((0, 0, 1)).rotation_difference(n)
    v_, f_, u_ = ellipsoid((0, 0, 0), (RL * 0.99, RL * 0.99, 0.016 * H), 26, 7, math.pi / 2)
    len_.append(([tuple(c + n * 0.005 * H + Q_ @ Vector(k_)) for k_ in v_], f_, u_))
    bri.append(rod([c + (u * math.cos(a) * -0.62 + v * math.sin(a) * 0.62) * RL + n * 0.0165 * H for a in [0.75 + 1.05 * k / 8 for k in range(9)]], [0.0012 * H, 0.0032 * H, 0.0042 * H, 0.0044 * H, 0.0044 * H, 0.0042 * H, 0.0036 * H, 0.0026 * H, 0.001 * H], 5, flat=(lambda p, n=n: n, 0.4)))
    reb += [ellipsoid(tuple(c + (u * math.cos(a) + v * math.sin(a)) * RL * 1.115 + n * 0.0165 * H), (0.0042 * H,) * 3, 7, 5) for a in [k / 8 * TAU + 0.2 for k in range(8)]]
C.vc('aros', merge(*aro), '#3a3c41', 'borracha', region='head', forte=1.0)
C.vc('rebites', merge(*reb), METAL, 'metal', region='head')
b.add('lentes', merge(*len_), m['lente'], region='head', subdiv=0)
b.add('lentesBrilho', merge(*bri), m['brilho'], region='head', subdiv=0)
# o FILTRO: a lata redonda na boca, um pouco para a direita dele, com o anel claro e a grade escura
nf = Vector((-0.2, -1, -0.24)).normalized()
cf = V(-0.012, -0.172, -0.082)
C.vc('filtro', disco(cf, nf, 0.05 * H, ((0.8, -0.03), (0.98, -0.012), (1.0, 0.03), (0.95, 0.036))), '#4b4f54', 'metal', region='head', forte=1.0)
C.vc('filtroAnel', merge(disco(cf, nf, 0.05 * H, ((1.02, 0.026), (1.08, 0.031), (1.07, 0.041), (0.9, 0.043), (0.86, 0.036))), disco(cf, nf, 0.05 * H, ((1.0, -0.008), (1.05, -0.004), (1.0, 0.0)))), '#8c9195', 'metal', region='head')
u = nf.cross(UP).normalized(); v = u.cross(nf)
b.add('filtroFundo', disco(cf, nf, 0.05 * H, ((0.88, 0.034), (0.4, 0.034), (0.01, 0.034))), m['escuro'], region='head', subdiv=0)
C.vc('filtroGrade', merge(*[rod([cf + (u * s * math.sqrt(1 - t * t) * 0.84 + v * t * 0.84) * 0.05 * H + nf * 0.038 * H for s in (-1, 1)], 0.0032 * H, 5) for t in (-0.78, -0.52, -0.26, 0.0, 0.26, 0.52, 0.78)]), '#44484c', 'metal', region='head')
C.vc('filtroRosca', merge(*[rod([cf + (u * math.cos(a) + v * math.sin(a)) * 0.0505 * H + nf * k * H for k in (0.002, 0.024)], 0.0026 * H, 4) for a in [k / 22 * TAU for k in range(22)]]), '#676b70', 'metal', region='head')
for q in (1, -1):  # as tiras da máscara, sumindo no capuz
    C.vc(f'tira{q}', merge(*[rod([C.sup(TK, q * a, (hc.z + z * H - hz) / H, 0.002) for a, z in pts], 0.0085 * H, 6, flat=(outward((hc.x, hc.y)), 0.35)) for pts in (((0.98, 0.05), (1.25, 0.06), (1.55, 0.07)), ((0.95, -0.05), (1.2, -0.045), (1.5, -0.03)))]), '#18191c', 'borracha', region='head')

# ================================================================ CAPUZ fundo, com o friso, e as duas pontas no peito
HC_, HR, FIM, topo = hc + Vector((0, 0.018 * H, 0.01 * H)), (0.178 * H, 0.2 * H, 0.196 * H), 2.72, hz + 0.585 * H
abre = lambda th: 0.8 * smoothstep(0.34, 0.95, th) - 0.3 * smoothstep(1.85, FIM, th)


def cap(phi, th, k=1.0):
    e = HC_ + Vector((math.sin(th) * math.sin(phi) * HR[0] * k, -math.sin(th) * math.cos(phi) * HR[1] * k, math.cos(th) * HR[2] * k))
    pk, fr, tr = max(0.0, 1 - th / 0.9), max(0.0, math.cos(phi)) ** 2 * smoothstep(0.35, 1.1, th), max(0.0, -math.cos(phi))
    e += Vector((0, (-0.05 * pk - 0.052 * fr + 0.034 * tr * smoothstep(0.5, 1.5, th)) * H, (0.006 * pk * pk - 0.012 * smoothstep(1.1, 0.4, th) * max(0, math.cos(phi))) * H))
    e += (e - HC_).normalized() * H * (0.0095 * math.sin(phi * 8 + 2.6 * math.sin(th * 2.2)) * smoothstep(0.7, 2.0, th) + 0.009 * math.sin(th * 7 + 3 * math.sin(phi)) * tr)
    return e.lerp(Vector((math.sin(phi) * 0.215 * H * k, -math.cos(phi) * 0.165 * H * k + 0.012 * H, topo)), smoothstep(1.8, FIM, th))


def grade(k):
    g = []
    for i in range(27):
        th = max(0.02, i / 26 * FIM)
        o_ = abre(th)
        g.append([cap(o_ + (TAU - 2 * o_) * q / 48, th, k) for q in range(49)])
    return g


def peso(p):
    t = smoothstep(sk['neck'].z + 0.02 * H, sk['hd'].z + 0.05 * H, p.z)
    return {'hd': t, 'neck': (1 - t) * 0.4, 'chest': (1 - t) * 0.6}


C.vc('capuz', shell_grid(grade(1.0), 0.012 * H), CASACO, 'pano', peso, forte=1.6, sub=0)
C.vc('capuzForro', shell_grid([r[::-1] for r in grade(0.95)], 0.003 * H), '#121316', 'pano', peso)
aba = [cap(abre(th) if q > 0 else TAU - abre(th), th, 1.012) for q, th in [(1, 2.68 - 2.36 * k / 24) for k in range(25)] + [(-1, 0.32 + 2.36 * k / 24) for k in range(25)]]
C.vc('capuzFriso', rod(aba, 0.0078 * H, 6), FRISO, 'pano', peso, forte=0.12)
# a base do capuz deitada nos ombros, com as pontas da frente
TS = arvores(C.part('coat'), C.part('lapel1'), C.part('lapel-1'), C.shirt)
G0 = 0.5
rows = [[], [], [], [], []]
for i in range(61):
    a = G0 + (TAU - 2 * G0) * i / 60
    d = min(a, TAU - a)
    ponta = math.exp(-((d - G0) / 0.34) ** 2)
    zb = 0.535 - 0.15 * ponta - 0.03 * max(0.0, -math.cos(a))
    base_ = cap(a, FIM, 1.0)
    r0 = (base_ - P(0, 0, (topo - hz) / H)).length
    fim_ = C.sup(TS, a, zb, 0.012)
    r1 = (fim_ - P(0, 0, zb)).length
    for j in range(5):  # escorre do pescoço para o ombro, sem degrau
        t = j / 4
        z = lk(t, [(0, (topo - hz) / H + 0.006), (0.25, 0.572), (1, zb)])
        q = C.sup(TS, a, z, 0.012)
        r = max((q - P(0, 0, z)).length, r0 + (r1 - r0) * t ** 0.8) if j else r0
        dobra_ = 0.006 * H * math.sin(a * 9 + 2 * t) * math.sin(math.pi * t)
        rows[j].append(P(0, 0, z) + D(a) * (r + dobra_) if j else base_)
C.vc('capuzBase', shell_grid(rows, 0.01 * H), CASACO, 'pano', C.WC, forte=1.3, sub=1)
C.vc('capuzBaseF', merge(rod(rows[-1], 0.006 * H, 6), rod([r[0] for r in rows], 0.006 * H, 6), rod([r[-1] for r in rows], 0.006 * H, 6)), FRISO, 'pano', C.WC, forte=0.12)
C.fim(OUT, {'mascara': 3600, 'capuz': 4200})
