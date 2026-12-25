"""
BEATRICE PORTINARI (Força D, Desconjuração) — public/models/beatrice.glb (1,69 m)
Refeita DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki (as duas miniaturas e a promocional):
  · cabelo castanho até o ombro, repartido um pouco para a direita dela, em ondas grossas com fios claros; as pontas da direita viram
    para dentro e as da esquerda para fora; SARDAS no rosto e no colo;
  · sobretudo cinza-esverdeado até o joelho, aberto, de gola larga de PELO que desce até a cintura; mangas arregaçadas com o forro claro e a
    costura tracejada; bolsos de chapa;
  · blusa branca drapeada de V fundo, faixa preta alta na cintura, cinto de fivela prateada; o pingente da lua num cordão;
  · a alça de couro em diagonal até a BOLSA no quadril esquerdo; calça verde-escura larga franzida no tornozelo; CHINELOS brancos;
  · elástico verde no pulso direito, pulseiras escuras no esquerdo; o URUTAU Orpheu no ombro esquerdo (prop_orpheu: some na Existida).
A balestra e o canivete são de código (models/props.js → addBeatriceProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'beatrice.glb'
random.seed(1690)
R_ = random.uniform
PELE, BLUSA, BLUSA_D, CASACO, CASACO_D, FORRO, PELO, PELO_D, FAIXA, CAL, CAL_D, COURO, COURO_D, OURO, ACO = '#cf9f86', '#b3ada3', '#827c74', '#353a37', '#191c1a', '#5f655f', '#85775d', '#4a4131', '#17181b', '#222b24', '#111612', '#4f3a27', '#2a1d12', '#a07c34', '#a5a8ac'
C = Traje('beatrice', (0.88, 0.9, 0.94), PELE, BLUSA,
          [(-0.05, 0.152, 0.116), (0.0, 0.147, 0.112), (0.08, 0.136, 0.104), (0.17, 0.13, 0.1), (0.28, 0.139, 0.106), (0.37, 0.153, 0.112), (0.44, 0.159, 0.11), (0.52, 0.147, 0.1), (0.565, 0.11, 0.085), (0.605, 0.069, 0.067), (0.62, 0.061, 0.06)],
          arm_r=(0.05, 0.042, 0.035), leg_r=(0.078, 0.06, 0.046), head_r=(0.13, 0.142, 0.156), peito=0.021, dobra=0.25, neck_r=0.05,
          mats=lambda: {'skin': material('skin_beatrice', PELE, 0.8), 'face': material('face_beatrice', '#ffffff', 0.8), 'colo': material('skin_beatrice_colo', '#ffffff', 0.8)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
wa = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))
zb = lambda side, t: (C.braco_t(side, t).z - hz) / H

# ================================================================ BLUSA drapeada, o V com o colo sardento, a faixa preta alta e o cinto
abre = lambda z: lk(z, [(0.36, 0.05), (0.42, 0.24), (0.5, 0.5), (0.58, 0.82)])
C.pregas(C.shirt, [([(0.62, 0.5), (0.2, 0.36), (-0.4, 0.25)], 0.01, 0.01), ([(0.8, 0.44), (0.35, 0.31), (-0.2, 0.22)], 0.01, 0.01), ([(-0.7, 0.47), (-0.3, 0.33), (0.1, 0.24)], 0.01, 0.01), ([(-0.9, 0.4), (-0.5, 0.28), (-0.1, 0.21)], 0.01, 0.009), ([(0.9, 0.36), (0.6, 0.27), (0.3, 0.215)], 0.01, 0.009)], BLUSA, cuts=1, forte=1.5)
C.decote(abre, 0.36, 0.6)
o = C.shirt; o.data.materials.append(m['skin'])  # a base do pescoço é pele, não gola
for f in o.data.polygons:
    if (f.center.z - hz) / H > 0.572:
        f.material_index = len(o.data.materials) - 1
o = C.part('decote'); o.data.materials.clear(); o.data.materials.append(m['colo'])
bpy.context.view_layer.update()
T0 = arvores(C.shirt)
for s in (1, -1):
    pts = [(s * abre(z) * 1.02, z) for z in (0.58, 0.53, 0.48, 0.43, 0.39)] + ([(-0.1, 0.345), (-0.34, 0.27), (-0.5, 0.2)] if s > 0 else [(-0.03, 0.37)])
    C.vc(f'vBlusa{s}', rod([C.sup(T0, v.x, v.y, 0.0035) for v in [catmull([Vector((*q, 0)) for q in pts], i / 24) for i in range(25)]], 0.0062 * H, 6, flat=(outward((0, 0)), 0.6)), BLUSA_D, 'pano', C.WC)
C.jeans(CAL, CAL_D, r=(0.094, 0.088, 0.079, 0.073, 0.055), quadril=(0.156, 0.124, 0.104), bum=0.082, fim=0.86, cos=None, barra=False, bolsos=False, tras=False, braguilha=False, dobras=1.3,
        tracos=C.CALCA + [([(1.8, 0.7), (0.4, 0.735), (-1.2, 0.72)], 0.011, 0.014), ([(-1.8, 0.8), (-0.2, 0.83), (1.4, 0.81)], 0.011, 0.014), ([(2.2, 0.75), (3.2, 0.785), (4.3, 0.765)], 0.011, 0.013), ([(1.9, 0.865), (0.3, 0.885), (-1.3, 0.87)], 0.01, 0.012)])
TF = arvores(C.shirt, C.quadril)
C.solda(C.vc('cinta', shell_grid([[C.sup(TF, i / 56 * TAU, z, o_) for i in range(57)] for z, o_ in ((-0.02, 0.003), (-0.012, 0.009), (0.08, 0.009), (0.185, 0.008), (0.196, 0.002))], 0.007 * H), FAIXA, 'pano', C.WT, forte=1.2))
TC = arvores(C.part('cinta'))
C.pregas(C.part('cinta'), [([(-1.0, 0.14), (-0.2, 0.1), (0.6, 0.12)], 0.009, 0.007), ([(1.0, 0.07), (0.2, 0.045), (-0.6, 0.06)], 0.009, 0.007)], FAIXA)
C.vc('cintaF', merge(*[rod([C.sup(TC, i / 40 * TAU, z, 0.001) for i in range(41)], 0.0026 * H, 4, caps=False) for z in (0.182, 0.0)]), '#3a3c41', 'pano', C.WT)
C.correia('cinto', 0.008, 0.034, '#241d19', TC, off=0.006, incl=0.008)
C.fivela('fivela', -0.06, 0.008, TC, w=0.03, h=0.024, cor=ACO, off=0.017)

# ================================================================ PÉS descalços nos CHINELOS brancos; o franzido do tornozelo
for side in ('L', 'R'):
    s, f, wf, wk = (1 if side == 'L' else -1), sk['foot' + side], (lambda p, g='leg' + side: auto_weights(sk, p, g)), (lambda p, g='k' + side: auto_weights(sk, p, g))
    c = C.eixo_perna(side, 0.925)
    C.vc('punhoC' + side, merge(*[rod([c + UP * dz * H + D(q / 26 * TAU) * (r + 0.0025 * math.sin(q * 1.9 + dz * 90)) * H for q in range(27)], 0.009 * H, 6, caps=False) for dz, r in ((0.024, 0.0525), (0.008, 0.051), (-0.008, 0.049))]), CAL_D, 'pano', wf, forte=1.2)
    alto = C.pe_nu(side)
    base = C.sola_rasa(side, '#bdbab2')
    dedo = Vector((f.x - s * 0.014 * H, f.y - 0.108 * H, base + 0.014 * H))
    tiras = []
    for q in (1, -1):
        pts = [alto(f.x + (q * 0.044 * k - s * 0.014 * (1 - k)) * H, f.y + (-0.1 + 0.075 * k) * H) for k in (0.0, 0.25, 0.5, 0.75, 1.0)]
        tiras.append(rod([catmull([dedo] + pts + [Vector((f.x + q * 0.043 * H, f.y - 0.012 * H, base + 0.01 * H))], i / 16) for i in range(17)], 0.0066 * H, 6))
    C.vc('tira' + side, merge(*tiras), '#d2cfc7', 'couro', wk)

# ================================================================ o SOBRETUDO aberto até o joelho
vao = lambda z: lk(z, [(-0.5, 0.74), (-0.2, 0.62), (0.05, 0.5), (0.2, 0.46), (0.4, 0.56), (0.54, 0.74), (0.6, 0.9)])
PC = [(0.6, 0.088, 0.082), (0.565, 0.125, 0.1), (0.52, 0.152, 0.116), (0.42, 0.168, 0.134), (0.28, 0.162, 0.132), (0.14, 0.166, 0.138), (0.0, 0.184, 0.156), (-0.16, 0.204, 0.178), (-0.32, 0.219, 0.194), (-0.47, 0.232, 0.208)]
gr = C.solta('coat', CASACO, PC, fim=lambda a: -0.44 - 0.035 * math.exp(-((min(a, TAU - a) - 0.8) / 0.22) ** 2) + 0.012 * math.cos(a * 3), vao=vao, dobra=0.014, nd=9, thick=0.01, n=120, m=42, seed=9)
J = C.part('coat')
C.pregas(J, [([(0.7, 0.3), (1.1, 0.23), (1.6, 0.24)], 0.012, 0.012), ([(-0.7, 0.27), (-1.15, 0.2), (-1.65, 0.21)], 0.012, 0.012), ([(1.65, 0.13), (1.2, 0.08), (0.7, 0.1)], 0.012, 0.012), ([(-1.65, 0.1), (-1.2, 0.05), (-0.7, 0.07)], 0.012, 0.012),
             ([(1.75, 0.42), (2.2, 0.33), (2.7, 0.34)], 0.013, 0.013), ([(-1.75, 0.4), (-2.2, 0.3), (-2.8, 0.31)], 0.013, 0.013), ([(1.7, 0.24), (2.4, 0.16), (3.1, 0.18)], 0.014, 0.013), ([(-1.7, 0.19), (-2.4, 0.11), (-3.1, 0.13)], 0.014, 0.013),
             ([(0.95, -0.02), (1.02, -0.18), (0.98, -0.36)], 0.013, 0.011), ([(-0.95, -0.03), (-1.04, -0.2), (-1.0, -0.38)], 0.013, 0.011), ([(1.9, -0.04), (2.0, -0.2), (1.95, -0.4)], 0.014, 0.012), ([(-1.9, -0.06), (-2.02, -0.22), (-1.96, -0.4)], 0.014, 0.012),
             ([(2.7, -0.02), (2.78, -0.2), (2.72, -0.4)], 0.014, 0.012), ([(-2.6, -0.05), (-2.72, -0.24), (-2.66, -0.4)], 0.014, 0.012)], CASACO, forte=1.5)
for v, c in zip(J.data.vertices, J.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [*(q * 0.6 for q in lin(FORRO)[:3]), 1]
bpy.context.view_layer.update()
TJ = arvores(J)
R_J = lambda a, z, o_=0.0015: C.sup(TJ, a, z, o_)
C.vc('coatFio', merge(rod([p + (p - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.002 * H for p in gr[-1]], 0.0042 * H, 5), *[rod([r[col] for r in gr if (r[col].z - hz) / H < 0.2], 0.0042 * H, 5) for col in (0, -1)],
                    rod([R_J(1.72 + (TAU - 3.44) * q / 30, 0.45 + 0.012 * math.cos(q / 30 * TAU)) for q in range(31)], 0.0032 * H, 4), rod([R_J(math.pi, z) for z in (0.44, 0.25, 0.08, -0.1, -0.28, -0.44)], 0.0032 * H, 4),
                    *[rod([R_J(s * a, z) for a, z in ((1.6, 0.36), (1.6, 0.1), (1.62, -0.15), (1.62, -0.43))], 0.0032 * H, 4) for s in (1, -1)]), CASACO_D, 'pano', C.WS)
for s in (1, -1):
    a0, a1 = sorted((s * 0.86, s * 1.36))
    C.chapa(f'bolso{s}', TJ, a0, a1, -0.045, -0.2, CASACO, off=0.004, fio=CASACO_D, gordo=0.008, mat='pano', wf=C.WS)
    C.chapa(f'bolsoA{s}', TJ, a0 - 0.02, a1 + 0.02, -0.035, -0.072, '#3e443f', off=0.011, fio=CASACO_D, mat='pano', wf=C.WS, nv=2)
C.corta(C.shirt, lambda c: 0.0 < (c.z - hz) / H < 0.46 and abs(math.atan2(c.x, -c.y)) > vao((c.z - hz) / H) + 0.4)

# ================================================================ MANGAS arregaçadas: o tecido fofo, o forro claro dobrado com a costura tracejada
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    o = C.manga(side, CASACO, ate=0.68, r=(0.0665, 0.069, 0.066, 0.064), dobras=0.5, target=3000, ombro=0.02, junta=0.036)
    e_ = (sk['s' + side].x, sk['s' + side].y)
    C.pregas(o, [([(s * a, zb(side, t)) for a, t in l], 0.011, f) for l, f in ((((0.0, 0.1), (0.9, 0.15), (1.9, 0.1)), 0.012), (((1.8, 0.19), (2.8, 0.24), (3.8, 0.19)), 0.012), (((-0.6, 0.27), (0.4, 0.33), (1.4, 0.29)), 0.013), (((-1.0, 0.42), (0.0, 0.47), (1.1, 0.43)), 0.015),
                                                                          (((1.2, 0.36), (2.3, 0.42), (3.4, 0.38)), 0.013), (((-0.4, 0.54), (0.7, 0.585), (1.8, 0.55)), 0.013), (((2.0, 0.52), (3.0, 0.57), (4.1, 0.53)), 0.013))], CASACO, eixo=e_, forte=1.5)
    C.dobra(side, 0.625, 0.725, 0.071, FORRO, '#3b403b', grossa=0.01, onda=0.006)
    tr = lambda t, r, q: C.braco_t(side, t) + D(q / 28 * TAU) * r * H + UP * 0.006 * H * math.sin(q / 28 * TAU * 2 + 1.1)
    C.vc('tracejo' + side, merge(*[rod([tr(t, 0.0795, q), tr(t, 0.0795, q + 0.5), tr(t, 0.0795, q + 1.0)], 0.0022 * H, 3) for t in (0.64, 0.708) for q in range(0, 28, 2)]), '#23262a', 'pano', wa(side))
    C.corta(C.part('arm' + side), lambda c, z=C.braco_t(side, 0.5).z: c.z > z)

# ================================================================ a GOLA de pelo: em volta do pescoço, abrindo no ombro e descendo até a cintura
TS = arvores(J, C.part('mangaL'), C.part('mangaR'))
NG, GA = 64, [[] for _ in range(6)]
for i in range(NG + 1):
    u = -1 + 2 * i / NG
    a, f = math.pi + u * (math.pi - 0.86), smoothstep(0.55, 1.0, abs(u))
    for j, (r, z, dz) in enumerate(((0.078, 0.6, 0.03), (0.088, 0.668, 0.05), (0.112, 0.682, 0.055), (0.158, 0.662, 0.055), (0.205, 0.622, 0.06), (0.222, 0.598, 0.06))):
        x, y = math.sin(a) * r, -math.cos(a) * r * (0.95 if j < 4 else 0.86)
        zz = z - dz * f
        if j > 2:
            tp = C.topo(TS, x, y)
            zz = max(zz, tp + (0.03, 0.026, 0.01)[j - 3]) if tp is not None else zz
        GA[j].append(P(x, y, zz))
C.vc('golaP', shell_grid(GA, 0.016 * H), PELO, 'pano', C.WC, sub=1)
manchas = lambda p: smoothstep(0.52, 0.6, n3(p * 6 + Vector((3, 1, 0)), 1.0))  # o pelo malhado das miniaturas
C.pelego('golaP', PELO, PELO_D, 0.9, passo=32)
for s in (1, -1):
    larg = lambda z: lk(z, [(0.13, 0.03), (0.2, 0.42), (0.33, 0.8), (0.46, 0.95), (0.575, 0.8)])
    zs = [0.575 - 0.44 * i / 26 for i in range(27)]
    L_ = [[C.sup(TJ, s * (vao(z) - 0.07 + larg(z) * k), z, 0.005 + 0.016 * math.sin(math.pi * min(1, 0.12 + 0.88 * k)) * (0.5 + min(1, larg(z)))) for z in zs] for k in (0.0, 0.14, 0.4, 0.7, 0.92, 1.0)]
    C.vc(f'lapelaP{s}', shell_grid(L_, 0.012 * H), PELO, 'pano', C.WC, sub=1)
    C.pelego(f'lapelaP{s}', PELO, PELO_D, 0.8, passo=32)
    C.franja(f'lapelaF{s}', [p for p in L_[-1][2:]], (0.006, 0.017), PELO, 'pano', C.WC, passo=0.0115, larg=0.0075, sobe=0.005, seed=9 + s, fora=0.008)
for n in ('golaP', 'lapelaP1', 'lapelaP-1'):
    o = C.part(n)
    for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):
        k = 1 - 0.5 * manchas(v.co / H)
        c.color = [q * k for q in c.color[:3]] + [1]
bpy.context.view_layer.update()

# ================================================================ o PINGENTE da lua: cordão torcido e a moeda com o C
TP = arvores(C.shirt, C.part('decote'))
cord = [C.sup(TP, a, z, 0.0045) for a, z in ((-0.85, 0.585), (-0.62, 0.55), (-0.36, 0.5), (-0.13, 0.46), (0.0, 0.448), (0.13, 0.46), (0.36, 0.5), (0.62, 0.55), (0.85, 0.585))]
C.vc('cordao', merge(*[rod([catmull(cord, i / 44) + Vector((math.cos(i * 1.4 + q), 0, math.sin(i * 1.4 + q))) * 0.0022 * H for i in range(45)], 0.0026 * H, 4) for q in (0, math.pi)]), '#4a3322', 'couro', C.WC)
mo = C.sup(TP, 0.0, 0.418, 0.008)
disco = lambda r, y: [mo + Vector((math.sin(q / 20 * TAU) * r * H, y * H, math.cos(q / 20 * TAU) * r * H)) for q in range(21)]
C.vc('moeda', shell_grid([disco(0.001, -0.004), disco(0.019, -0.004), disco(0.021, -0.0065), disco(0.0235, -0.005), disco(0.0235, 0.003), disco(0.001, 0.003)], 0.001 * H), OURO, 'metal', C.WC)
C.vc('moedaC', merge(rod([mo + Vector((math.cos(q) * 0.0115 * H, -0.0065 * H, math.sin(q) * 0.0115 * H)) for q in [0.75 + (TAU - 1.5) * i / 12 for i in range(13)]], 0.0036 * H, 4), rod([mo + Vector((0, -0.002 * H, z * H)) for z in (0.022, 0.032)], 0.004 * H, 5)), '#4a3412', 'metal', C.WC)

# ================================================================ a ALÇA em diagonal e a BOLSA de couro no quadril esquerdo
TA = arvores(J, C.shirt, C.part('cinta'), C.part('golaP'), C.part('lapelaP1'), C.part('lapelaP-1'), C.part('bolso1'))
omb = [P(-0.128, y, C.topo(TA, -0.128, y, 0.64) + 0.007) for y in (0.03, -0.03)]
frente = [C.sup(TA, a, z, 0.006) for a, z in ((-0.98, 0.56), (-0.74, 0.49), (-0.45, 0.4), (-0.12, 0.29), (0.26, 0.19), (0.68, 0.09), (1.1, 0.01), (1.38, -0.05))]
tras = [C.sup(TA, a, z, 0.006) for a, z in ((1.72, -0.04), (2.1, 0.06), (2.6, 0.2), (3.15, 0.34), (-2.6, 0.46), (-2.15, 0.56))]
cam = tras + omb + frente
C.vc('alca', rod([catmull(cam, i / 74) for i in range(75)], 0.0155 * H, 6, flat=(outward((0, 0)), 0.3)), COURO, 'couro', C.WC, forte=0.9)
C.vc('alcaF', merge(*[rod([catmull(cam, i / 74) + (catmull(cam, i / 74) - P(0, 0, (catmull(cam, i / 74).z - hz) / H)).normalized() * 0.0045 * H + UP * e * 0.0095 * H for i in range(44, 74)], 0.002 * H, 3) for e in (1, -1)]), COURO_D, 'couro', C.WC)
q0 = catmull(cam, 0.66)
C.fivela('alcaFiv', math.atan2(q0.x, -q0.y), (q0.z - hz) / H, TA, w=0.018, h=0.022, cor='#8b7a55', off=0.016, wf=C.WC)
ab = 1.5
cb = C.sup(TA, ab, -0.15, 0.048)
g_ = lambda part: gira(part, ab, cb)
C.vc('bolsa', g_(C.bloco(0.2, 0.085, 0.18)), COURO, 'couro', C.WS, sub=1, var=0.12)
aba = lambda u, z: Vector((u * 0.104 * H, -(0.046 + 0.004 * math.cos(u * 1.4)) * H, z * H))
C.vc('bolsaAba', g_(shell_grid([[Vector((u * 0.1 * H, 0.03 * H, 0.094 * H)) for u in (-1, -0.5, 0, 0.5, 1)], [Vector((u * 0.103 * H, -0.03 * H, 0.096 * H)) for u in (-1, -0.5, 0, 0.5, 1)], [aba(u, 0.07) for u in (-1, -0.5, 0, 0.5, 1)], [aba(u, 0.02 + 0.012 * u * u) for u in (-1, -0.5, 0, 0.5, 1)], [aba(u, -0.02 + 0.028 * u * u) for u in (-1, -0.5, 0, 0.5, 1)]], 0.007 * H)), '#5c4530', 'couro', C.WS, sub=1, forte=1.2)
C.vc('bolsaT', g_(merge(*[rod([Vector((q * 0.055 * H, -0.052 * H, z * H)) + Vector((0, -0.004 * H, 0)) for z in (0.085, 0.04, -0.01, -0.06)], 0.0105 * H, 5, flat=(lambda p: Vector((0, 1, 0)), 0.35)) for q in (1, -1)], rod([aba(u, -0.017 + 0.028 * u * u) + Vector((0, -0.004 * H, 0)) for u in [-1 + i / 6 for i in range(13)]], 0.0026 * H, 4))), COURO_D, 'couro', C.WS)
C.vc('bolsaF', g_(merge(*[rod([Vector((q * 0.055 * H + x * H, -0.063 * H, (z - 0.022) * H)) for x, z in ((-0.013, -0.011), (0.013, -0.011), (0.013, 0.011), (-0.013, 0.011), (-0.013, -0.011))], 0.003 * H, 4) for q in (1, -1)])), '#8b7a55', 'metal', C.WS)

# ================================================================ PULSOS: o elástico verde franzido (direito) e as pulseiras escuras (esquerdo)
cR = C.braco_t('R', 0.9)
C.vc('elastico', merge(*[ellipsoid(tuple(cR + D(q / 13 * TAU) * 0.043 * H + UP * 0.004 * H * (1 if q % 2 else -1)), (0.0125 * H, 0.0125 * H, 0.0145 * H), 8, 6) for q in range(13)]), '#4f6a50', 'pano', wa('R'), var=0.15)
C.anel_braco('pulseiraR', 'R', 0.955, 0.0385, 0.0045, COURO_D)
for i, (t, cor) in enumerate(((0.885, '#1d1a1a'), (0.91, '#1d1a1a'), (0.945, '#5b3d26'))):
    C.anel_braco(f'pulseira{i}', 'L', t, 0.0395, 0.0052, cor, incl=0.004 * (i - 1))

# ================================================================ CABELO até o ombro, repartido para a direita dela, em ondas grossas
CAB, CAB_L, CAB_D, FIO = '#33251b', '#503a2b', '#180f0a', '#6f5742'
C.hair_tools((-9, 58))
low = lambda a: lk(abs(a + 4), [(0, 45), (14, 50), (32, 46), (46, 34), (58, 18), (72, 4), (92, -12), (120, -30), (150, -44), (180, -48)])
C.calota(low, CAB, 0.022)
M, L_, F_ = [], [], []
cil = lambda a, r, z: P(math.sin(a * D2R) * r, -math.cos(a * D2R) * r, z)
fim_a = lambda p: lk(p, [(46, 50), (62, 66), (78, 84), (95, 104), (115, 126), (135, 148), (155, 170)])
k = 0
for s in (1, -1):
    for cam_ in (0, 1):  # duas camadas: a de baixo até o ombro, a de cima mais solta e um pouco mais curta
        for i, p in enumerate((50, 64, 78, 92, 106, 120, 134, 148) if cam_ == 0 else (56, 72, 88, 104, 120, 136)):
            a1 = s * (fim_a(p) + (4 if cam_ else 0)) - 3
            v = 0.02 * cam_
            zf = lk(abs(a1), [(45, 0.655), (70, 0.625), (110, 0.585), (180, 0.565)]) + (0.045 if cam_ else 0) + R_(-0.012, 0.012)
            vira = 0.035 if s > 0 else -0.03  # à esquerda a ponta sai para fora; à direita entra para o queixo
            rb = lk(abs(a1), [(45, 0.178), (90, 0.182), (140, 0.172), (180, 0.165)]) + v * 0.8
            pts = [C.sag(s * 3 - 6, p, 0.02 + v * 0.4), C.sag(s * 21 - 5, p + 2, 0.06 + v), C.sag(s * 46 - 3, p + R_(-3, 3), 0.066 + v), C.on(a1 * 0.98, 14, 0.056 + v), C.on(a1, -12, 0.054 + v),
                   cil(a1 + R_(-2, 2), rb + 0.012 * math.sin(i * 1.7), 0.745), cil(a1 + s * R_(-3, 3), rb - 0.004 + 0.01 * math.sin(i * 2.3 + 1), (0.745 + zf) / 2), cil(a1 + s * R_(-6, 6), rb + vira * 0.6, zf + 0.015), cil(a1 + s * R_(0, 8), rb + vira * 1.3, zf + (0.02 if s < 0 else 0.0))]
            l = C.lock(pts, (0.031 if cam_ == 0 else 0.027) * R_(0.92, 1.08), 6, 0.46, r0=0.65, tip=0.05, m=22, full=0.78)
            (L_ if k % 3 == 1 else M).append(l)
            if k % 2 == 0:  # o fio claro que corre por cima da mecha
                c0 = Vector(hc)
                F_.append(C.lock([q + (q - Vector((c0.x, c0.y, q.z if q.z < c0.z else c0.z))).normalized() * (0.0125 if j_ else 0.004) * H for j_, q in enumerate(pts[:-1])], 0.0042, 4, 0.7, r0=0.4, tip=0.1, m=20))
            k += 1
    # a frente: a onda que emoldura o rosto e entra na altura do queixo
    ad = [C.sag(s * 3 - 6, 49, 0.02), C.sag(s * 11 - 5, 49, 0.058), C.on(s * 33 - 3, 42, 0.062), C.on(s * 49, 22, 0.05), C.on(s * 57, -4, 0.036), C.on(s * 58, -28, 0.03), cil(s * 56, 0.165, 0.71), cil(s * 47, 0.15, 0.665)]
    M.append(C.lock(ad, 0.0225, 6, 0.5, r0=0.65, tip=0.04, m=20))
    F_.append(C.lock([q + (q - hc).normalized() * 0.011 * H for q in ad[:-1]], 0.004, 4, 0.7, r0=0.4, tip=0.1, m=18))
for i, a in enumerate((-170, 178)):
    (L_ if i else M).append(C.lock([C.sag(-6, 104, 0.03), C.sag(-5, 128, 0.066), C.on(a, 24, 0.066), C.on(a, -10, 0.056), cil(a, 0.168, 0.74), cil(a, 0.158, 0.66), cil(a, 0.172, 0.575)], 0.031, 6, 0.5, r0=0.6, tip=0.05, m=18))
C.cabelo(M, CAB, raiz=CAB_D, forte=1.4)
C.cabelo(L_, CAB_L, nome='cabeloL', raiz=CAB, forte=1.2)
C.cabelo(F_, FIO, nome='cabeloF', raiz=CAB, forte=0.8)

# ================================================================ ORPHEU, o urutau, no ombro esquerdo (tudo vira um objeto só: prop_orpheu)
X0 = 0.247
O = Clay(0.03)
ob = lambda x, y, z: P(X0 + x, y, z)
O.ell(ob(0, -0.022, 0.925), (0.066 * H, 0.066 * H, 0.06 * H))
O.ell(ob(0.004, 0.004, 0.815), (0.06 * H, 0.063 * H, 0.098 * H))
O.chain([ob(0.006, 0.016, 0.76), ob(0.012, 0.045, 0.66), ob(0.02, 0.085, 0.5)], [0.05 * H, 0.036 * H, 0.014 * H])
C.vc('prop_orpheu', O.mesh(res=0.0065, smooth=2, target=1500), '#8b7d69', 'pano', C.WC, region='chest', forte=1.2, var=0.12)
eixo = lambda z: Vector((X0 + lk(-z, [(-0.92, 0.0), (-0.8, 0.004), (-0.66, 0.012), (-0.5, 0.02)]), lk(-z, [(-0.93, -0.022), (-0.81, 0.004), (-0.66, 0.045), (-0.5, 0.085)]), 0))
raio_o = lambda z: lk(-z, [(-0.99, 0.02), (-0.965, 0.052), (-0.925, 0.066), (-0.87, 0.058), (-0.81, 0.063), (-0.74, 0.052), (-0.66, 0.036), (-0.5, 0.014)])
TONS = {'a': '#8b7d69', 'b': '#a4967f', 'c': '#6c5f4c', 'd': '#3a3128'}
pen = {t: [] for t in TONS}


def pena(tom, a, z0, z1, larg, off=0.004, abre_=0.0, chato=0.22):
    pts = []
    for i in range(4):
        z = z0 + (z1 - z0) * i / 3
        c, d = eixo(z), D(a + abre_ * i / 3)
        pts.append(P(c.x, c.y, z) + d * (raio_o(z) + off + 0.004 * math.sin(math.pi * i / 3)) * H)
    e = P(eixo(z0).x, eixo(z0).y, z0)
    pen[tom].append(rod([catmull(pts, i / 7) for i in range(8)], [larg * H * q for q in (0.45, 0.8, 1.0, 1.05, 1.0, 0.8, 0.5, 0.12)], 5, flat=(lambda p: Vector((p.x - e.x, p.y - e.y, 0)), chato)))


for r, (z, n, L, w) in enumerate(((0.968, 7, 0.03, 0.011), (0.945, 9, 0.032, 0.012), (0.915, 10, 0.03, 0.012))):  # a cabeça riscada, menos a cara
    for i in range(n):
        a = 1.15 + (TAU - 2.3) * (i + 0.5 * (r % 2)) / n
        pena('abc'[(i + r) % 3], a, z, z - L, w, 0.001)
for r, z in enumerate((0.888, 0.862, 0.836, 0.808, 0.778, 0.746)):  # o peito em escamas claras
    for i in range(6):
        a = -0.95 + 1.9 * (i + 0.5 * (r % 2)) / 5.5
        pena('b' if (i + r) % 3 else 'a', a, z, z - 0.038, 0.0125, 0.003)
for s in (1, -1):  # as asas: três camadas de penas cada vez mais compridas, até a cauda
    for i in range(5):
        pena('ac'[i % 2], s * (1.05 + 0.36 * i), 0.868 - 0.004 * i, 0.79 - 0.006 * i, 0.017, 0.008, 0.03 * s)
    for i in range(5):
        pena('cab'[i % 3], s * (1.15 + 0.36 * i), 0.815, 0.68 - 0.01 * i, 0.017, 0.007, 0.12 * s)
    for i in range(5):
        pena('ca'[i % 2], s * (1.35 + 0.34 * i), 0.735, 0.53 - 0.028 * i, 0.0155, 0.008, 0.2 * s)
for i in range(3):
    pena('acb'[i], math.pi + (i - 1) * 0.5, 0.64, 0.41 + 0.02 * abs(i - 1), 0.0165, 0.004)
for t, l in pen.items():
    if l:
        C.vc('prop_orpheuP' + t, merge(*l), TONS[t], 'pano', C.WC, region='chest', var=0.14, forte=0.9)
co = ob(0, -0.022, 0.925)
olhos, brilho, roseta = [], [], []
for s in (1, -1):
    d = Vector((s * 0.78, -0.62, 0.06)).normalized()
    ec = co + d * 0.0585 * H
    olhos.append(ellipsoid(tuple(ec), (0.0185 * H,) * 3, 12, 8))
    brilho.append(ellipsoid(tuple(ec + d * 0.0145 * H + UP * 0.006 * H), (0.0056 * H,) * 3, 6, 4))
    lx, lz = d.cross(UP).normalized(), UP
    for q in range(9):
        g = q / 9 * TAU
        w = lx * math.cos(g) + lz * math.sin(g)
        roseta.append(rod([ec + w * 0.0165 * H - d * 0.002 * H, ec + w * 0.026 * H - d * 0.003 * H, ec + w * 0.034 * H - d * 0.0085 * H], [0.006 * H, 0.0075 * H, 0.002 * H], 5, flat=(lambda p, d=d: d, 0.4)))
C.vc('prop_orpheuEye', merge(*olhos), '#17130f', 'metal', C.WC, region='chest', var=0)
C.vc('prop_orpheuPupil', merge(*brilho), '#9fb0ba', 'metal', C.WC, region='chest', var=0)
C.vc('prop_orpheuRoseta', merge(*roseta), '#b0a28a', 'pano', C.WC, region='chest', var=0.12)
bico = lambda z, y, w: [co + Vector((math.sin(g) * w * H, (y * math.cos(g) - 0.012) * H * 1.0, z * H)) for g in [-1.45 + 2.9 * i / 12 for i in range(13)]]
C.vc('prop_orpheuBeak', shell_grid([bico(0.004, -0.05, 0.036), bico(-0.006, -0.064, 0.05), bico(-0.014, -0.068, 0.054), bico(-0.0145, -0.06, 0.05)], 0.004 * H), '#5a4d3c', 'couro', C.WC, region='chest', sub=1)
C.vc('prop_orpheuBoca', merge(rod(bico(-0.0185, -0.0665, 0.053), 0.0026 * H, 4), rod([co + Vector((0.0, -0.077 * H, -0.004 * H)), co + Vector((0, -0.086 * H, -0.012 * H)), co + Vector((0, -0.082 * H, -0.024 * H))], [0.0085 * H, 0.0065 * H, 0.0015 * H], 6)), '#241c15', 'couro', C.WC, region='chest')
TOm = arvores(C.part('mangaL'), J, C.part('golaP'))
garras = []
for q in (1, -1):
    base_ = Vector((X0 + q * 0.02 - 0.012, -0.012, 0))
    zt = C.topo(TOm, base_.x, base_.y, 0.66)
    garras.append(rod([P(base_.x, base_.y + 0.01, zt + 0.055), P(base_.x, base_.y, zt + 0.014)], [0.013 * H, 0.0085 * H], 6))
    for g in (-0.55, 0.0, 0.55):
        d = D(g)
        x1, y1 = base_.x + d.x * 0.032, base_.y + d.y * 0.032
        garras.append(rod([P(base_.x, base_.y, zt + 0.014), P(base_.x + d.x * 0.018, base_.y + d.y * 0.018, zt + 0.019), P(x1, y1, C.topo(TOm, x1, y1, zt) + 0.003)], [0.0075 * H, 0.0068 * H, 0.0022 * H], 5))
C.vc('prop_orpheuFeet', merge(*garras), '#4b4034', 'couro', C.WC, region='chest')
b.group('prop_orpheu')
C.fim(OUT, {'shirt': 3400, 'coat': 7400, 'hair_cap': 2200, 'golaP': 2800, 'lapelaP1': 1700, 'lapelaP-1': 1700, 'handL': 2300, 'handR': 2300})
