"""
A MAGISTRADA — public/models/magistrada.glb
Refeita DO ZERO na v7.24 com a roupa_lib, pela "Arte da Magistrada no Livro de Regras" e pela miniatura de Desconjuração:
  · a MÁSCARA DO DESESPERO esculpida: testa alta, nariz em coração invertido e os sulcos de costelas (dos olhos ao queixo, o da boca e os dois
    da mandíbula) afundados na malha; o desenho por cima é a textura mask_magistrada, na mesma conta;
  · tranças-raiz da testa à nuca, que terminam em tranças soltas; o arco dourado canelado em volta da máscara;
  · a CAPA marrom quase preta: gola enorme em asa, com a beira dourada em franja; a pelerine cai nos ombros com a barra dentada e as
    correntes; atrás ela vai até o tornozelo, com franja;
  · gola escura drapeada no pescoço, a CORDA com o nó de forca, a estola branca de franja até o joelho, camisa creme franzida de mangas
    enroladas no cotovelo, cinto de corda com as pontas caídas, calça cinza-bege, sapatilha escura com a meia clara;
  · luvas pretas, faixas no pulso, pulseiras e contas douradas.
A bengala é de código (models/props.js → addMagistradaProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'magistrada.glb'
random.seed(1313)
R_ = random.uniform
PELE, CAMISA, CAMISA_D, GOLA, GOLA_D, CAPA, CAPA_D, FORRO, OURO, OURO_D, CORDA, CORDA_D, ESTOLA, ESTOLA_D, CAL, CAL_D, LUVA = '#4a2e22', '#a39c8e', '#6d675b', '#2c2828', '#151212', '#232021', '#0f0d0e', '#181516', '#96793a', '#54421c', '#8a7650', '#463a24', '#b7b2a6', '#7b766b', '#5d574d', '#332f29', '#1b191c'
C = Traje('magistrada', (0.9, 0.86, 1.04), PELE, CAMISA,
          [(-0.05, 0.146, 0.112), (0.0, 0.141, 0.108), (0.08, 0.13, 0.1), (0.17, 0.126, 0.097), (0.28, 0.137, 0.103), (0.37, 0.151, 0.109), (0.44, 0.158, 0.107), (0.52, 0.146, 0.098), (0.565, 0.108, 0.083), (0.605, 0.066, 0.064), (0.62, 0.058, 0.058)],
          arm_r=(0.052, 0.044, 0.037), leg_r=(0.078, 0.06, 0.047), head_r=(0.128, 0.142, 0.156), peito=0.02, dobra=0.5, neck_r=0.05, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'skin': material('skin_magistrada', PELE, 0.75), 'face': material('face_magistrada', '#ffffff', 0.75), 'luva': material('glove_magistrada', LUVA, 0.6), 'mascara': material('mask_magistrada', '#ffffff', 0.6)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
wa = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))
zb = lambda side, t: (C.braco_t(side, t).z - hz) / H


def ombro_solto(p):  # a capa no ombro acompanha um pouco o braço
    z, w = (p.z - hz) / H, dict(C.WC(p))
    k = 0.3 * smoothstep(0.13, 0.24, abs(p.x) / H) * smoothstep(0.3, 0.5, z) * smoothstep(0.72, 0.6, z)
    w = {q: v * (1 - k) for q, v in w.items()}
    q = 'sL' if p.x > 0 else 'sR'
    w[q] = w.get(q, 0) + k
    return w


# ================================================================ CAMISA franzida, a costura do meio, e a calça
C.pregas(C.shirt, [([(s * a, z) for a, z in l], 0.012, f) for s in (1, -1) for l, f in ((((1.2, 0.34), (0.5, 0.3), (-0.1, 0.315)), 0.011), (((1.25, 0.24), (0.6, 0.205), (0.0, 0.215)), 0.012), (((1.2, 0.15), (0.6, 0.125), (0.02, 0.135)), 0.012), (((1.0, 0.075), (0.45, 0.06), (0.0, 0.068)), 0.01),
                                                                                       (((1.4, 0.47), (0.9, 0.4), (0.4, 0.37)), 0.01), (((2.0, 0.3), (2.6, 0.25), (3.1, 0.26)), 0.012), (((1.9, 0.17), (2.5, 0.12), (3.1, 0.13)), 0.012))], CAMISA, cuts=1, forte=1.7)
bpy.context.view_layer.update()
T0 = arvores(C.shirt)
C.vc('costura', rod([C.sup(T0, 0.05 * math.sin(i * 1.3) * (1 if i % 2 else 0.3), 0.36 - 0.017 * i, 0.002) for i in range(19)], 0.0034 * H, 4), CAMISA_D, 'pano', C.WT)
C.jeans(CAL, CAL_D, r=(0.093, 0.084, 0.072, 0.066, 0.059), quadril=(0.152, 0.122, 0.104), bum=0.08, fim=0.91, cos=(-0.014, 0.05), bolsos=False, tras=False, dobras=1.3, barra=True, passadores=False,
        tracos=C.CALCA + [([(1.8, 0.82), (0.4, 0.85), (-1.2, 0.835)], 0.011, 0.014), ([(-1.8, 0.87), (-0.2, 0.895), (1.4, 0.88)], 0.011, 0.014), ([(2.2, 0.85), (3.2, 0.88), (4.3, 0.86)], 0.011, 0.013), ([(1.9, 0.68), (0.5, 0.705), (-0.8, 0.69)], 0.01, 0.011)])

# ================================================================ SAPATILHA de boca redonda com a meia clara no peito do pé
for side in ('L', 'R'):
    s, f = (1 if side == 'L' else -1), sk['foot' + side]
    wk = lambda p, g='k' + side: auto_weights(sk, p, g)
    U = Clay(0.02)
    heel, tp = Vector((f.x, f.y + 0.032 * H, f.z + 0.016 * H)), Vector((f.x + s * 0.004 * H, f.y - 0.148 * H, f.z - 0.004 * H))
    U.chain([heel, heel.lerp(tp, 0.5) + Vector((0, 0, 0.016 * H)), tp], [0.041 * H, 0.043 * H, 0.033 * H])
    U.chain([Vector((f.x, f.y + 0.012 * H, f.z + 0.03 * H)), Vector((f.x, f.y + 0.006 * H, f.z + 0.11 * H))], [0.04 * H, 0.042 * H])
    U.ell(Vector((f.x, f.y - 0.05 * H, f.z - 0.1 * H)), (0.2 * H, 0.3 * H, 0.07 * H), neg=True)

    def boca_(p, f=f, s=s):  # > 0 dentro da abertura
        y = (p.y - (f.y - 0.022 * H)) / (0.078 * H)
        return 1 - y * y - ((p.x - f.x - s * 0.002 * H) / (0.036 * H)) ** 2 if p.z > f.z + 0.012 * H else -1
    o = C.vc('sapato' + side, U.mesh(res=0.0055, smooth=2, target=2000, disp=lambda p: -0.0035 * H * smoothstep(-0.02, 0.1, boca_(p)) if p.z < f.z + 0.07 * H else -0.0035 * H), '#2f2526', 'couro', wk)
    C.pinta(o, lambda p: lin('#2f2526').lerp(lin('#a8a397'), max(smoothstep(-0.03, 0.03, boca_(p)), smoothstep(f.z + 0.05 * H, f.z + 0.056 * H, p.z))), 1.0)
    bpy.context.view_layer.update()
    TS_ = arvores(o)
    aro = []
    for q in range(29):
        x, y = f.x + s * 0.002 * H + math.sin(q / 28 * TAU) * 0.036 * H, f.y - 0.022 * H - math.cos(q / 28 * TAU) * 0.078 * H
        h = TS_[0].ray_cast(Vector((x, y, f.z + 0.055 * H)), -UP)[0]
        if h is not None:
            aro.append(h + UP * 0.001 * H)
    C.vc('aro' + side, rod(aro, 0.0055 * H, 5), '#1a1314', 'couro', wk)
    C.vc('sola' + side, sole_part((f.x, f.y - 0.055 * H, f.z - 0.026 * H), (0.09 * H, 0.262 * H, 0.018 * H)), '#141011', 'couro', wk)
    C.vc('salto' + side, box((f.x, f.y + 0.035 * H, f.z - 0.03 * H), (0.036 * H, 0.03 * H, 0.012 * H), bevel=0.004), '#141011', 'couro', wk)
    C.corta(C.part('leg' + side), lambda c: c.z < f.z + 0.1 * H)

# ================================================================ BRAÇOS: manga fofa enrolada acima do cotovelo, o antebraço nu, as faixas da luva, o ouro
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    o = C.manga(side, CAMISA, ate=0.47, r=(0.062, 0.066, 0.062, 0.06), dobras=0.8, target=1900, ombro=0.014, junta=0.034)
    e_ = (sk['s' + side].x, sk['s' + side].y)
    C.pregas(o, [([(s * a, zb(side, t)) for a, t in l], 0.011, f) for l, f in ((((0.0, 0.16), (1.0, 0.2), (2.0, 0.16)), 0.012), (((1.8, 0.26), (2.8, 0.31), (3.8, 0.27)), 0.013), (((-0.8, 0.3), (0.3, 0.36), (1.3, 0.32)), 0.014))], CAMISA, eixo=e_, forte=1.6)
    C.dobra(side, 0.4, 0.465, 0.068, CAMISA, CAMISA_D, grossa=0.01, nome='dobraA', onda=0.006, fase=0.4)
    C.dobra(side, 0.45, 0.52, 0.0655, CAMISA, CAMISA_D, grossa=0.011, nome='dobraB', onda=0.006, fase=2.0)
    o = C.braco(side, (0.054, 0.05, 0.046, 0.036), nome='antebraco')
    C.fatia(o, C.braco_t(side, 0.47), UP) if hasattr(C, 'fatia') else C.corta(o, lambda c: c.z > C.braco_t(side, 0.46).z)
    for x in [q for q in b.parts if q.name == 'arm' + side]:
        C.tira_peca(x.name)
    for i, (t, r) in enumerate(((0.905, 0.0405), (0.93, 0.041), (0.955, 0.0415))):
        C.anel_braco(f'faixaL{i}{side}', side, t, r, 0.0085, LUVA, 'pano', fl=0.5)
    for i, (t, r) in enumerate(((0.835, 0.0475), (0.868, 0.0465))):
        C.anel_braco(f'ouro{i}{side}', side, t, r, 0.0068 if i else 0.0085, OURO, 'metal', fl=0.6 if i == 0 else None, incl=0.007 * (1 if i else -1))
    C.vc('ourocontas' + side, merge(*[ellipsoid(tuple(C.braco_t(side, 0.8) + D(q / 15 * TAU) * 0.0475 * H + UP * 0.006 * H * math.sin(q / 15 * TAU + 1)), (0.0098 * H,) * 3, 7, 5) for q in range(15)]), OURO, 'metal', wa(side), forte=0.2)

# ================================================================ GOLA escura drapeada: do queixo ao peito
bpy.context.view_layer.update()
T1 = arvores(C.shirt)
ondas = lambda a, t: 0.0085 * math.sin(t * 21 + 1.6 * math.cos(a) + 0.7 * math.sin(2 * a)) * (0.5 + t)
gd = []
for j in range(23):
    t = j / 22
    r = []
    for i in range(45):
        a = i / 44 * TAU
        fr = (0.5 + 0.5 * math.cos(a)) ** 1.5
        z = 0.692 - t * (0.12 + 0.13 * fr)
        rr = lk(t, [(0, 0.07), (0.15, 0.073), (0.35, 0.082), (0.6, 0.11), (1, 0.13)])
        p = P(math.sin(a) * rr * 1.08, -math.cos(a) * rr, z)
        if z < 0.6:
            q = C.sup(T1, a, z, 0.008 + 0.006 * (1 - t))
            if (Vector((q.x, q.y, 0))).length > (Vector((p.x, p.y, 0))).length or t > 0.75:
                p = q
        r.append(p + D(a) * ondas(a, t) * H)
    gd.append(r)
C.vc('golaD', shell_grid(gd[::-1], 0.007 * H), GOLA, 'pano', C.WC, forte=1.7)
C.vc('golaDF', rod(gd[-1], 0.0045 * H, 4, caps=False), GOLA_D, 'pano', C.WC)

# ================================================================ a ESTOLA branca: do pescoço ao joelho, com a franja
bpy.context.view_layer.update()
TE = arvores(C.shirt, C.part('golaD'), C.quadril, *C.calcas.values()) if getattr(C, 'calcas', None) else arvores(C.shirt, C.part('golaD'), C.quadril)


def frente(T, x, z, d=-0.11):
    q = [h[0].y for h in (t.ray_cast(P(x, -0.7, z), Vector((0, 1, 0))) for t in T) if h[0] is not None]
    return min(q) / H if q else d


def w_est(p):  # abaixo do cinto cada ponta vai com a coxa do seu lado (senão a perna a engole ao ajoelhar)
    z = (p.z - hz) / H
    if z > 0.04:
        return C.WC(p)
    k = 0.92 * smoothstep(0.04, -0.12, z)
    return {'hips': 1 - k, 'lL' if p.x > 0 else 'lR': k}


for s in (1, -1):
    zf = -0.4 if s > 0 else -0.425
    rows, ymin = [], -0.1
    for j in range(35):
        t = j / 34
        z = 0.6 + (zf - 0.6) * t
        xc = s * lk(-z, [(-0.6, 0.074), (-0.5, 0.082), (-0.36, 0.096), (0.0, 0.1), (0.42, 0.112)])
        lg = lk(-z, [(-0.6, 0.02), (-0.5, 0.026), (-0.3, 0.036), (0.42, 0.045)])
        y = min(frente(TE, xc + k * lg, max(z, 0.0)) for k in (-0.8, 0, 0.8)) - 0.012
        if z < 0.05:
            y = min(y, ymin) if z > -0.05 else ymin - 0.004
        ymin = y if z >= 0 else ymin
        rows.append([P(xc + u * lg, y - 0.0065 * math.sin(u * 6.5 + z * 5 + s) - 0.004 * math.cos(u * 3), z) for u in [-1 + 2 * q / 10 for q in range(11)]])
    # por trás do pescoço
    tras = [[P(s * (0.074 + u * 0.02) * k, y0 + (0.012 if k < 0.95 else 0), z0 + 0.012 * u) for u in [-1 + 2 * q / 10 for q in range(11)]] for k, y0, z0 in ((0.35, 0.085, 0.655), (0.85, 0.05, 0.655), (1.02, -0.02, 0.645))]
    rows = tras + rows
    C.vc(f'estola{s}', shell_grid(rows, 0.009 * H), ESTOLA, 'pano', w_est, forte=1.7)
    C.vc(f'estolaB{s}', merge(rod(rows[-1], 0.006 * H, 5), rod(rows[-3], 0.0035 * H, 4)), ESTOLA_D, 'pano', w_est)
    C.franja(f'estolaF{s}', rows[-1], (0.05, 0.068), ESTOLA, 'pano', w_est, passo=0.0095, larg=0.0078, seed=4 + s)

# ================================================================ a CORDA: o laço no pescoço, o nó de forca e as duas pontas; o cinto de corda
bpy.context.view_layer.update()
TK = arvores(C.shirt, C.part('golaD'))
g_ = lambda x, z, off: P(x, frente(TK, x, z) - off, z)
lado = lambda s: [P(0, 0.082, 0.665), P(s * 0.06, 0.055, 0.668), P(s * 0.092, 0.0, 0.655), P(s * 0.096, -0.055, 0.61), g_(s * 0.078, 0.55, 0.02), g_(s * 0.045, 0.49, 0.02), g_(s * 0.013, 0.445, 0.022)]
C.vc('forca', merge(C.corda(lado(1), 0.0135), C.corda(lado(-1), 0.0135)), CORDA, 'pano', C.WC, forte=1.2)
y0 = frente(TK, 0, 0.4) - 0.022
no = []
for i in range(7):
    z = 0.452 - 0.0165 * i
    no.append(rod([P(math.sin(q / 16 * TAU) * (0.0275 - 0.001 * i), y0 - math.cos(q / 16 * TAU) * 0.02, z + 0.0045 * math.sin(q / 16 * TAU)) for q in range(17)], 0.0098 * H, 6, caps=False))
C.vc('forcaNo', merge(*no), CORDA, 'pano', C.WC, forte=1.3)
pt = lambda x0, x1, z1: [P(x0, y0 - 0.002, 0.35), P((x0 + x1) / 2, frente(TK, x0, 0.3) - 0.018, 0.3), P(x1, frente(TK, x1, max(z1, 0.02)) - 0.018, z1)]
C.vc('forcaP', merge(C.corda(pt(0.012, 0.022, 0.175), 0.0125), C.corda(pt(-0.014, -0.032, 0.235), 0.0125)), CORDA, 'pano', C.WC, forte=1.2)
nozinho = lambda c, r=0.0165: merge(*[rod([Vector(c) + Vector((math.sin(q / 12 * TAU) * r, -math.cos(q / 12 * TAU) * r, (i - 0.5) * 0.013)) * H for q in range(13)], 0.0075 * H, 5, caps=False) for i in range(2)])
C.vc('forcaF', merge(nozinho(pt(0.012, 0.022, 0.175)[-1]), nozinho(pt(-0.014, -0.032, 0.235)[-1])), CORDA_D, 'pano', C.WC)
TC_ = arvores(C.shirt, C.quadril, C.part('cos')) if any(o.name == 'cos' for o in b.parts) else arvores(C.shirt, C.quadril)
C.vc('cintoC', merge(C.corda([C.sup(TC_, q / 48 * TAU, 0.034 + 0.006 * math.sin(q / 48 * TAU + 1), 0.014) for q in range(49)], 0.0135)), CORDA, 'pano', C.WT, forte=1.2)
TC_ = arvores(C.shirt, C.quadril, C.part('cintoC'))
ak = 0.4
q0 = C.sup(TC_, ak, 0.036, 0.012)
cai = lambda dx, L, y=0.0: [q0 + Vector((dx * 0.3, -0.004, 0.0)) * H, q0 + Vector((dx * 0.8, -0.012 - y, -L * 0.35)) * H, q0 + Vector((dx, -0.008 - y, -L * 0.7)) * H, q0 + Vector((dx * 0.9, -0.006 - y, -L)) * H]
C.vc('cintoP', merge(C.corda(cai(-0.022, 0.31, 0.006), 0.0125), C.corda(cai(0.032, 0.21), 0.0125), C.corda([q0 + Vector(v) * H for v in ((0, -0.004, 0.01), (0.03, -0.016, 0.034), (0.052, -0.014, 0.0), (0.03, -0.012, -0.05), (0.004, -0.012, -0.01))], 0.0115)), CORDA, 'pano', C.WS, forte=1.2)
C.vc('cintoN', merge(nozinho(q0 + Vector((0, -0.006, 0.0)) * H, 0.021), nozinho(cai(-0.022, 0.31, 0.006)[-1]), nozinho(cai(0.032, 0.21)[-1])), CORDA_D, 'pano', C.WS)

# ================================================================ a CAPA: a pelerine nos ombros, o manto atrás dos braços, a gola em asa
bpy.context.view_layer.update()
TO = arvores(C.shirt, C.part('mangaL'), C.part('mangaR'), C.part('golaD'), C.part('estola1'), C.part('estola-1'))
NP_, pel = 68, []
ab = lambda t: lk(t, [(0, 0.62), (0.3, 0.78), (0.6, 0.98), (1, 1.12)])
for j in range(16):
    t = j / 15
    r = []
    for i in range(NP_ + 1):
        a = ab(t) + (TAU - 2 * ab(t)) * i / NP_
        lat = abs(math.sin(a))
        rx, ry = lk(t, [(0, 0.1), (0.25, 0.175), (0.5, 0.245), (0.75, 0.287), (1, 0.302)]), lk(t, [(0, 0.09), (0.25, 0.118), (0.5, 0.14), (0.75, 0.158), (1, 0.17)])
        x, y = math.sin(a) * rx, -math.cos(a) * ry
        barra_ = 0.4 - 0.07 * lat ** 2 - 0.02 * (1 - lat)
        z = lk(t, [(0, 0.64), (0.25, 0.632), (0.5, 0.6), (0.75, 0.52)]) if t <= 0.75 else 0.52 + (barra_ - 0.52) * (t - 0.75) / 0.25
        alt = C.topo(TO, x, y, None)
        if alt is not None and t < 0.8:
            z = max(z, alt + 0.012)
        p = P(x, y, z)
        r.append(p + D(a) * 0.0085 * math.sin(a * 13 + 1) * smoothstep(0.4, 1, t) * H)
    pel.append(r)
C.vc('pelerine', shell_grid(pel, 0.01 * H), CAPA, 'pano', ombro_solto, forte=1.4, var=0.12)
beira = [r[0] for r in pel][4:] + pel[-1][1:-1] + [r[-1] for r in pel][4:][::-1]
C.vc('pelerineF', rod(beira, 0.0062 * H, 5), OURO_D, 'metal', ombro_solto)
C.franja('pelerineD', pel[-1], (0.015, 0.0155), OURO, 'metal', ombro_solto, passo=0.03, larg=0.017, seed=1, fora=0.004)

vm = lambda z: lk(-z, [(-0.6, 1.75), (-0.4, 1.95), (-0.1, 1.9), (0.3, 1.72), (0.84, 1.5)])
PM = [(0.6, 0.12, 0.1), (0.5, 0.2, 0.142), (0.35, 0.235, 0.168), (0.1, 0.262, 0.2), (-0.2, 0.3, 0.245), (-0.5, 0.352, 0.295), (-0.85, 0.42, 0.355)]
gm = C.solta('manto', CAPA, PM, fim=lambda a: -0.83 - 0.03 * math.exp(-((min(a, TAU - a) - 1.5) / 0.2) ** 2) + 0.012 * math.sin(a * 5), vao=vm, dobra=0.03, nd=11, thick=0.01, n=84, m=18, seed=6, forte=1.5, barra=(-0.6, -0.9, '#191213'))
MJ = C.part('manto')
for v, c in zip(MJ.data.vertices, MJ.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [*(q * 0.75 for q in lin(FORRO)[:3]), 1]
C.vc('mantoF', merge(rod(gm[-1], 0.0062 * H, 5), rod([r[0] for r in gm], 0.0058 * H, 5), rod([r[-1] for r in gm], 0.0058 * H, 5)), OURO_D, 'metal', C.WS)
C.franja('mantoFr', gm[-1], (0.05, 0.062), '#5d5130', 'pano', C.WS, passo=0.024, larg=0.0125, seed=8)

NG, asa = 60, []
A0 = 0.5
for j in range(15):
    t = j / 14
    r = []
    for i in range(NG + 1):
        a = A0 + (TAU - 2 * A0) * i / NG
        q = min(a, TAU - a)
        base = Vector((math.sin(a) * lk(q, [(0.5, 0.13), (1.2, 0.128), (3.14, 0.1)]), -math.cos(a) * lk(q, [(0.5, 0.122), (1.2, 0.11), (3.14, 0.098)]), lk(q, [(0.5, 0.45), (0.9, 0.545), (1.4, 0.625), (3.14, 0.64)])))
        rx = lk(q, [(0.5, 0.17), (0.8, 0.27), (1.12, 0.37), (1.5, 0.365), (2.2, 0.32), (3.14, 0.29)])
        zt = lk(q, [(0.5, 0.485), (0.8, 0.59), (1.12, 0.682), (1.5, 0.755), (2.2, 0.865), (3.14, 0.92)])
        ry = lk(q, [(0.5, 0.165), (1.12, 0.2), (1.8, 0.23), (3.14, 0.225)])
        topo_ = Vector((math.sin(a) * rx, -math.cos(a) * ry, zt))
        k = t ** 1.15
        p = base.lerp(topo_, k)
        p.z += 0.035 * math.sin(math.pi * t) * smoothstep(0.7, 1.3, q)          # sobe antes de abrir: a curva da asa
        p += D(a) * 0.006 * math.sin(q * 9) * t
        r.append(P(p.x, p.y, p.z))
    asa.append(r)
wg = lambda p: {'chest': 1.0}
C.vc('gola', shell_grid(asa, 0.012 * H), CAPA, 'pano', wg, forte=1.4, var=0.12)
GO = C.part('gola')
fa = [asa[-3], asa[-2], asa[-1]]
C.vc('golaOuro', shell_grid([[p.lerp(q, 0.4) for p, q in zip(asa[-3], asa[-2])], asa[-2], asa[-1], [p + (p - q) * 0.12 for p, q in zip(asa[-1], asa[-2])]], 0.017 * H), OURO, 'metal', wg, forte=1.0, var=0.15)
C.vc('golaFio', merge(rod([p.lerp(q, 0.4) for p, q in zip(asa[-3], asa[-2])], 0.0055 * H, 5), rod([r[0] for r in asa], 0.0058 * H, 5), rod([r[-1] for r in asa], 0.0058 * H, 5)), OURO_D, 'metal', wg)
dentes, L = [], [0.0]
for p, q in zip(asa[-1], asa[-1][1:]):
    L.append(L[-1] + (q - p).length)
n = int(L[-1] / (0.0245 * H))
for i in range(n + 1):  # as tiras douradas da beira, na direção da asa
    d = i / n * L[-1]
    j = max(0, min(NG - 1, next((k for k in range(NG) if L[k + 1] >= d), NG - 1)))
    f_ = (d - L[j]) / max(1e-6, L[j + 1] - L[j])
    if min(j, NG - j) < 5:  # na ponta de baixo da asa não tem tira
        continue
    p, q = asa[-1][j].lerp(asa[-1][j + 1], f_), asa[-2][j].lerp(asa[-2][j + 1], f_)
    u_, tg = (p - q).normalized(), (asa[-1][j + 1] - asa[-1][j]).normalized()
    dentes.append(rod([p - u_ * 0.004 * H, p + u_ * 0.03 * H, p + u_ * 0.05 * H], [0.0088 * H, 0.0084 * H, 0.0062 * H], 5, flat=(lambda _, n_=tg.cross(u_).normalized(): n_, 0.5)))
C.vc('golaDentes', merge(*dentes), OURO, 'metal', wg, forte=0.6, var=0.15)

# ================================================================ as CORRENTES douradas: de um lado ao outro do peito e caindo nos ombros
bpy.context.view_layer.update()
TX = arvores(C.shirt, C.part('golaD'), C.part('estola1'), C.part('estola-1'), C.part('forcaNo'), C.part('forcaP'))
cor = []
for z0, qd, x0 in ((0.4, 0.045, 0.15), (0.375, 0.105, 0.155), (0.345, 0.155, 0.16)):
    cam = []
    for i in range(37):
        u = -1 + i / 18
        z = z0 - qd * (1 - u * u)
        cam.append(P(u * x0, frente(TX, u * x0, z, -0.07) - 0.006, z))
    cor.append(rod(cam, 0.0042 * H, 5))
TPel = arvores(C.part('pelerine'))
for s in (1, -1):
    for a0, a1, z0, qd in ((1.05, 2.0, 0.375, 0.07), (1.1, 2.3, 0.365, 0.13), (1.15, 1.75, 0.36, 0.035)):
        cam = []
        for i in range(19):
            u = i / 18
            a, z = a0 + (a1 - a0) * u, z0 - qd * math.sin(math.pi * u)
            cam.append(P(s * math.sin(a) * 0.312, -math.cos(a) * 0.182, z))
        cor.append(rod(cam, 0.0042 * H, 5))
C.vc('correntes', merge(*cor), OURO, 'metal', ombro_solto, forte=0.3)

# ================================================================ TRANÇAS-RAIZ da testa à nuca e as pontas soltas
CAB, CAB_D = '#231d1b', '#0f0b0a'
C.hair_tools((0, 60))
low = lambda a: lk(abs(a), [(0, 56), (20, 54), (40, 44), (56, 26), (68, 8), (80, -2), (95, -16), (120, -34), (150, -46), (180, -50)])
C.calota(low, CAB_D, 0.008)
fora = lambda p: (p - Vector((hc.x, hc.y, max(hc.z - 0.05 * H, min(p.z, hc.z))))).normalized()
cil = lambda a, r, z: P(math.sin(a * D2R) * r, -math.cos(a * D2R) * r, z)
tr = []
for i, lat in enumerate((-66, -54, -42, -31, -20.5, -10, 0, 10, 20.5, 31, 42, 54, 66)):
    f0 = lk(abs(lat), [(0, 56), (20, 58), (42, 60), (66, 72)])
    pts = [C.sag(lat, f0 + (168 - f0) * k / 8, 0.012 if k else 0.004) for k in range(9)]
    q = pts[-1]
    a = math.atan2(q.x, -q.y) / D2R
    pts += [cil(a, 0.142, 0.73), cil(a, 0.125, 0.665), cil(a * 1.0, 0.116, 0.6 + 0.02 * (i % 2))]
    tr.append(C.tranca(pts, 0.0165, fora, passo=1.4, fim=0.7))
for s in (1, -1):  # as finas, soltas na frente da orelha
    for j, (a, z1) in enumerate(((74, 0.63), (83, 0.6), (93, 0.615))):
        tr.append(C.tranca([C.on(s * (a - 4), 22, 0.006), C.on(s * a, 2, 0.012), C.on(s * a, -22, 0.016), cil(s * a, 0.146, 0.7), cil(s * (a - 3), 0.142, z1)], 0.0105, fora, fim=0.55))
C.cabelo(tr, CAB, forte=1.0)

# ================================================================ a MÁSCARA DO DESESPERO, esculpida
seno = lambda t, e=0.8: max(0.0, math.sin(math.pi * t)) ** e
SULCOS = []
for s in (1, -1):
    SULCOS.append((0.038, -0.102, lambda t, s=s: s * (0.02 + 0.045 * math.sin(math.pi * t ** 0.8 * 0.75)), lambda t: 0.021 * seno(t ** 0.85) + 0.001, 0.017))
    SULCOS.append((-0.012, -0.108, lambda t, s=s: s * (0.106 - 0.04 * t ** 1.5), lambda t: 0.0105 * seno(t) + 0.0008, 0.011))
SULCOS.append((-0.05, -0.142, lambda t: 0.0, lambda t: 0.0145 * seno(t) + 0.001, 0.014))


def fundo(x, z):
    d = 0.0
    for z0, z1, xc, lg, f in SULCOS:
        t = (z - z0) / (z1 - z0)
        if 0 < t < 1:
            w = lg(t)
            d = max(d, f * smoothstep(1.0, 0.45, abs(x - xc(t)) / w) * smoothstep(0, 0.12, t) * smoothstep(1, 0.88, t))
    return max(d, 0.012 * smoothstep(1, 0.3, math.hypot(x / 0.012, (z + 0.018) / 0.02)))


NA, NE = 60, 70
mv, muv, mf = [], [], []
g2 = lambda q, w: math.exp(-(q / w) ** 2)
for j in range(NE + 1):
    v = j / NE
    for i in range(NA + 1):
        u = -1 + 2 * i / NA
        z = 0.172 - 0.342 * v
        topo_l = math.sqrt(max(0.0, 1 - ((z - 0.03) / 0.143) ** 2)) if z > 0.03 else 1.0
        larg = 0.129 * (topo_l if z > 0.03 else 1 - 0.36 * smoothstep(0.03, -0.17, z) - 0.2 * smoothstep(-0.12, -0.175, z))
        ang = u * 1.32
        x = larg * math.sin(ang) / math.sin(1.32)
        prof = 0.166 * (math.sqrt(max(0.0, 1 - ((z - 0.02) / 0.158) ** 2)) ** 0.75 if z > 0.02 else 1 - 0.13 * smoothstep(0.0, -0.17, z))
        y = -prof * math.cos(ang) ** 0.8 * 0.93 - 0.006
        y -= 0.012 * g2(x, 0.016) * g2(z - 0.012, 0.045) + 0.006 * g2(abs(x) - 0.062, 0.03) * g2(z - 0.045, 0.022) + 0.006 * g2(abs(x) - 0.088, 0.018) * g2(z + 0.03, 0.05)   # nariz, sobrancelha, maçã
        y += fundo(x, z)
        mv.append((hc.x + x * H, hc.y + y * H, hc.z + z * H))
        muv.append((0.5 + x / 0.34, (z + 0.2) / 0.4))
for j in range(NE):
    for i in range(NA):
        q = j * (NA + 1) + i
        mf.append((q, q + NA + 1, q + NA + 2, q + 1))
o = b.add('mascara', (mv, mf, muv), m['mascara'], region='head', subdiv=0)
o.data.update()
if sum(p.normal.y for p in o.data.polygons) > 0:
    o.data.flip_normals()
borda = [Vector(mv[i]) for i in range(NA + 1)] + [Vector(mv[j * (NA + 1) + NA]) for j in range(1, NE)] + [Vector(mv[NE * (NA + 1) + i]) for i in range(NA, -1, -1)] + [Vector(mv[j * (NA + 1)]) for j in range(NE - 1, 0, -1)]
b.add('mascaraB', rod(borda[::2] + [borda[0]], 0.0062 * H, 5, caps=False), m['pano'], region='head', subdiv=0); C.pinta(C.part('mascaraB'), '#8f897e', 0.4)
C.corta(C.head, lambda c: c.y < hc.y - 0.055 * H and abs(c.x - hc.x) < 0.105 * H and c.z > hc.z - 0.15 * H and c.z < hc.z + 0.13 * H)

# ================================================================ o ARCO dourado canelado, de orelha a orelha, logo atrás da máscara
arc = lambda a, r, y: hc + Vector((math.sin(a) * r * 0.94, y + 0.035 * math.cos(a), math.cos(a) * r + 0.004)) * H
AS = [-1.62 + 3.24 * i / 48 for i in range(49)]
b.add('arco', shell_grid([[arc(a, r, y) for a in AS] for r, y in ((0.168, -0.082), (0.192, -0.086), (0.2, -0.07), (0.194, -0.052), (0.17, -0.05))], 0.004 * H), m['metal'], region='head', subdiv=0); C.pinta(C.part('arco'), OURO, 0.8)
b.add('arcoC', merge(*[rod([arc(a, 0.176, -0.085), arc(a, 0.196, -0.088), arc(a, 0.204, -0.069), arc(a, 0.198, -0.05)], 0.0042 * H, 4) for a in AS[::1]]), m['metal'], region='head', subdiv=0); C.pinta(C.part('arcoC'), OURO_D, 0.4)
C.fim(OUT, {'shirt': 4200, 'hair_cap': 1400, 'handL': 2300, 'handR': 2300})
