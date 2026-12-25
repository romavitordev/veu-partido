"""
CASCADIA (Ordo Calamitas, Calamidade) — public/models/cascadia.glb
Refeita DO ZERO na v7.24 com a roupa_lib, pelas miniaturas da wiki ("Miniatura Cascadia em Calamidade" e a de combate):
  · cabelo castanho-aloirado com volume, repartido à ESQUERDA dela e jogado por cima para a direita; atrás entra no cachecol; à esquerda vai
    para trás da orelha; dois fios compridos soltos na frente;
  · cachecol grosso verde-acinzentado, em voltas largas que caem no peito;
  · ombreiras de aço em cúpula dupla com rebite e três lâminas descendo o braço, cotoveleira, avambraço segmentado, luva;
  · couraça de placas nas laterais, cinto e as lâminas da cintura; por cima, o PANO com o Símbolo, do peito à canela;
  · saia-túnica comprida azul-acinzentada, com a barra acesa de azul; botas de bico fino com correias.
O khopesh, a espada reta e a aura azul são de código (models/ordoProps.js → addCascadiaProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'cascadia.glb'
random.seed(1702)
R_ = random.uniform
PELE, PANO, PANO_D, ACO, ACO_D, ACO_L, SAIA, SAIA_D, AZUL, CACH, CACH_D, COURO, BOTA = '#b58d7f', '#23272d', '#121519', '#565c66', '#2f343c', '#868d97', '#2a3440', '#141a22', '#20386c', '#3a3d3a', '#1c1e1c', '#2d231b', '#1f242c'
C = Traje('cascadia', (0.9, 0.88, 0.96), PELE, PANO,
          [(-0.05, 0.146, 0.112), (0.0, 0.142, 0.108), (0.08, 0.131, 0.1), (0.17, 0.126, 0.097), (0.28, 0.137, 0.103), (0.37, 0.15, 0.109), (0.44, 0.156, 0.107), (0.52, 0.145, 0.098), (0.565, 0.108, 0.083), (0.605, 0.068, 0.066), (0.62, 0.06, 0.06)],
          arm_r=(0.052, 0.044, 0.037), leg_r=(0.078, 0.06, 0.047), head_r=(0.13, 0.142, 0.156), peito=0.022, dobra=0.4, neck_r=0.051, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'skin': material('skin_cascadia', PELE, 0.8), 'face': material('face_cascadia', '#ffffff', 0.8), 'luva': material('glove_cascadia', '#22262d', 0.6), 'simbolo': material('tabard_cascadia', '#ffffff', 0.9)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
wa = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))

# ================================================================ PERNAS, a TÚNICA até a canela e as BOTAS de bico fino
C.jeans(PANO, PANO_D, r=(0.088, 0.08, 0.066, 0.058, 0.05), quadril=(0.15, 0.12, 0.1), bum=0.076, fim=0.84, cos=None, barra=False, bolsos=False, tras=False, braguilha=False, vinco=False, dobras=0.8, target=3600)
C.calcado(BOTA, '#101216', cano=0.17, r_cano=0.061, larg=0.92, alto_sola=0.022, boca=ACO_D)
for side in ('L', 'R'):
    s, f = (1 if side == 'L' else -1), sk['foot' + side]
    wk = lambda p, g='k' + side: auto_weights(sk, p, g)
    TB = arvores(C.part('bota' + side))
    z_ = lambda dz: (f.z - hz) / H + dz
    C.vc('bico' + side, merge(rod([Vector((f.x + s * 0.004 * H, f.y + y * H, f.z + z * H)) for y, z in ((-0.13, 0.0), (-0.165, -0.004), (-0.195, -0.008), (-0.222, -0.006))], [0.036 * H, 0.032 * H, 0.019 * H, 0.003 * H], 10, flat=(lambda p: UP, 0.72))), ACO_D, 'metal', wk, forte=0.9)
    C.vc('correias' + side, merge(*[rod([C.sup(TB, q / 26 * TAU, z_(dz) + inc * math.sin(q / 26 * TAU), 0.0035, (f.x, f.y + 0.008 * H)) for q in range(27)], 0.009 * H, 6, caps=False, flat=(outward((f.x, f.y)), 0.4)) for dz, inc in ((0.085, 0.012), (0.125, -0.01), (0.165, 0.01))]), COURO, 'couro', wk)
    C.vc('correiasF' + side, merge(*[ellipsoid(tuple(C.sup(TB, s * 1.2, z_(dz), 0.009, (f.x, f.y + 0.008 * H))), (0.009 * H,) * 3, 8, 5) for dz in (0.096, 0.116, 0.174)]), ACO_L, 'metal', wk)
PS = [(0.07, 0.14, 0.11), (0.0, 0.168, 0.138), (-0.1, 0.19, 0.162), (-0.3, 0.206, 0.182), (-0.5, 0.222, 0.2), (-0.68, 0.236, 0.216)]
gs = C.solta('saia', SAIA, PS, fim=lambda a: -0.665 + 0.012 * math.sin(a * 5), dobra=0.017, nd=12, thick=0.009, n=116, m=15, seed=5, forte=1.6, barra=(-0.15, -0.68, AZUL), rasga=0.012, dente=0.13)
C.vc('saiaFio', rod(gs[-1], 0.0042 * H, 4, caps=False), SAIA_D, 'pano', C.WS)

# ================================================================ a COURAÇA: o peito de aço, as placas laterais e as lâminas da cintura
bpy.context.view_layer.update()
T0 = arvores(C.shirt)
busto = lambda a, z: 0.012 * math.exp(-((abs(a) - 0.62) / 0.42) ** 2) * math.exp(-((z - 0.42) / 0.055) ** 2)
zs = (0.135, 0.145, 0.2, 0.26, 0.32, 0.37, 0.42, 0.46, 0.5, 0.525, 0.53)
cava = lambda a, z: z - 0.1 * math.exp(-((abs(a) - 1.57) / 0.42) ** 2) * smoothstep(0.38, 0.53, z)  # a cava do braço
C.solda(C.vc('couraca', shell_grid([[C.sup(T0, a, cava(a, z), (0.002 if i in (0, 10) else 0.012) + busto(a, z)) for a in [q / 64 * TAU - math.pi for q in range(65)]] for i, z in enumerate(zs)], 0.007 * H), ACO, 'metal', C.WC, forte=1.3, var=0.12))
bpy.context.view_layer.update()
TC = arvores(C.part('couraca'), C.shirt)
linha = lambda pts, off=0.002, n=22: [C.sup(TC, v.x, v.y, off) for v in [catmull([Vector((a, z, 0)) for a, z in pts], i / n) for i in range(n + 1)]]
L_ = []
for s in (1, -1):
    # duas placas em bico de cada lado do pano, uma por cima da outra, como na miniatura
    for i, (z0, z1, a0, a1, cor) in enumerate(((0.24, 0.36, 0.55, 1.55, ACO_D), (0.33, 0.475, 0.5, 1.25, ACO))):
        rows = []
        for j in range(8):
            v = j / 7
            rows.append([C.sup(TC, s * (a0 + (a1 - a0) * u), z0 + (z1 - z0) * v - 0.05 * (1 - v) * (1 - abs(2 * u - 0.7)) + 0.03 * v * (1 - u), 0.006 + 0.009 * (1 - v) + 0.005 * i) for u in [q / 9 for q in range(10)]])
        C.vc(f'placa{s}{i}', shell_grid(rows, 0.007 * H), cor, 'metal', C.WC, forte=1.2, var=0.12)
        L_ += [rod(rows[0], 0.0042 * H, 5), rod(rows[-1], 0.0035 * H, 5)]
        L_ += [ellipsoid(tuple(rows[5][q] + (rows[5][q] - P(0, 0, z1)).normalized() * 0.004 * H), (0.0062 * H,) * 3, 6, 4) for q in (1, 8)]
    L_.append(rod(linha(((s * 1.9, 0.5), (s * 2.1, 0.36), (s * 2.5, 0.24), (s * 3.0, 0.2))), 0.0035 * H, 4))
L_.append(rod(linha(((math.pi, 0.52), (math.pi, 0.35), (math.pi, 0.15))), 0.0035 * H, 4))
C.vc('couracaFio', merge(*L_), ACO_L, 'metal', C.WC)
TS = arvores(C.part('saia'), C.part('couraca'), C.shirt)
lam = []
for k, (z0, z1, o0, o1) in enumerate(((0.12, 0.05, 0.012, 0.018), (0.065, -0.015, 0.012, 0.02), (0.005, -0.085, 0.01, 0.018))):
    rows = [[C.sup(TS, i / 64 * TAU, z, o_) for i in range(65)] for z, o_ in ((z0, o0 - 0.006), (z0 - 0.01, o0), ((z0 + z1) / 2, (o0 + o1) / 2 + 0.002), (z1 + 0.004, o1), (z1, o1 - 0.008))]
    C.solda(C.vc(f'lamina{k}', shell_grid(rows, 0.006 * H), ACO_D if k % 2 else ACO, 'metal', C.WT if k < 2 else C.WS, forte=1.1, var=0.12))
    lam.append(rod(rows[3], 0.0036 * H, 4, caps=False))
C.vc('laminaFio', merge(*lam), ACO_L, 'metal', C.WT)

# ================================================================ o PANO com o Símbolo, do peito à canela
bpy.context.view_layer.update()
TP = arvores(C.part('saia'), C.part('couraca'), C.shirt, *[C.part(f'lamina{k}') for k in range(3)])
meia = lambda z: lk(-z, [(-0.53, 0.082), (-0.1, 0.09), (0.1, 0.1), (0.62, 0.125)])


def frente(x, z, off):
    q = [h[0].y for h in (t.ray_cast(P(x, -0.6, z), Vector((0, 1, 0))) for t in TP) if h[0] is not None]
    return min(q) - off * H if q else -0.12 * H


rows = []
for j in range(41):
    z = 0.525 - 1.145 * j / 40
    r = []
    for i in range(15):
        u = -1 + 2 * i / 14
        x = u * meia(z)
        zz = max(z, -0.6)
        y = min(frente(x * k, zz, 0.0) for k in (0.6, 0.85, 1.0)) - (0.012 + 0.006 * math.sin(u * 5.5 + z * 7) * smoothstep(0.1, -0.25, z)) * H
        r.append(Vector((x * H, y, hz + z * H)))
    rows.append(r)
b.add('simbolo', shell_grid(rows, 0.008 * H), m['simbolo'], region='body', subdiv=0, weight_fn=lambda p: C.WC(p) if p.z > hz + 0.06 * H else C.WS(p))
C.franja('simboloF', rows[-1], (0.02, 0.035), '#1b2c52', 'pano', C.WS, passo=0.012, larg=0.0065, seed=2)
TP2 = arvores(C.part('simbolo'), *[C.part(f'lamina{k}') for k in range(3)], C.part('saia'))
C.correia('cinto', 0.095, 0.036, COURO, TP2, off=0.005, fio='#5d4a36')
C.fivela('fivela', 0.0, 0.095, TP2, w=0.026, h=0.024, cor=ACO_L, off=0.016)

# ================================================================ BRAÇOS: manga escura, ombreira em cúpula dupla, lâminas, cotoveleira, avambraço
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    S, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    C.manga(side, PANO, ate=0.93, r=(0.058, 0.056, 0.05, 0.042), dobras=0.9, target=2000)
    wo = lambda p, q='s' + side: {q: 0.6, 'chest': 0.4}
    u_, e1 = Vector((s * 0.42, 0, 0.907)), Vector((s * 0.907, 0, -0.42))
    c = S + Vector((s * 0.006, 0.0, -0.018)) * H

    def cupula(R, tmax, corte, off=0.0):
        rs = []
        for th in [2, 12, 26, 42, 58, 72, 84, 90]:
            t_ = th / 90 * tmax * D2R
            ring = []
            for q in range(37):
                f_ = q / 36 * TAU
                k = 1 - corte * max(0, -math.cos(f_)) ** 1.5
                ring.append(c + (u_ * math.cos(t_ * k) + (e1 * math.cos(f_) + Vector((0, 1.02, 0)) * math.sin(f_)) * math.sin(t_ * k)) * R * H + u_ * off * H)
            rs.append(ring)
        return rs
    g1, g2 = cupula(0.098, 96, 0.5), cupula(0.103, 56, 0.35, 0.008)
    C.solda(C.vc('ombro' + side, shell_grid(g1, 0.008 * H), ACO, 'metal', wo, forte=1.2, var=0.14))
    C.solda(C.vc('ombroB' + side, shell_grid(g2, 0.008 * H), ACO_D, 'metal', wo, forte=1.2, var=0.14))
    reb = [ellipsoid(tuple(g1[5][q] + (g1[5][q] - c).normalized() * 0.005 * H), (0.0068 * H,) * 3, 6, 4) for q in (0, 6, 12, 24, 30)]
    C.vc('ombroF' + side, merge(rod(g1[-1], 0.0062 * H, 6, caps=False), rod(g2[-1], 0.0058 * H, 6, caps=False), *reb), ACO_L, 'metal', wo)
    fio = []
    setor = lambda t, r, n=22, ab=2.25: [C.braco_t(side, t) + D(s * math.pi / 2 - ab + 2 * ab * q / n) * r * H for q in range(n + 1)]
    for k in range(3):  # as lâminas que descem o braço
        t0 = 0.17 + 0.095 * k
        rw = [setor(t0, 0.079 - 0.0045 * k), setor(t0 + 0.05, 0.0855 - 0.0045 * k), setor(t0 + 0.115, 0.0885 - 0.0045 * k), setor(t0 + 0.122, 0.079 - 0.0045 * k)]
        C.vc(f'lam{side}{k}', shell_grid(rw, 0.007 * H), (ACO, ACO_D)[k % 2], 'metal', wa(side), forte=1.1, var=0.14)
        fio.append(rod(rw[2], 0.0045 * H, 5))
    volta = lambda t, r, n=24: [C.braco_t(side, t) + D(q / n * TAU) * r * H for q in range(n + 1)]
    for k in range(4):  # o avambraço em quatro anéis encaixados
        t0, r0 = 0.585 + 0.09 * k, 0.0595 - 0.0032 * k
        rw = [volta(t0, r0 - 0.004), volta(t0 + 0.012, r0), volta(t0 + 0.085, r0 + 0.003), volta(t0 + 0.098, r0 + 0.0035), volta(t0 + 0.102, r0 - 0.006)]
        C.solda(C.vc(f'avam{side}{k}', shell_grid(rw, 0.006 * H), (ACO_D, ACO)[k % 2], 'metal', wa(side), forte=1.0, var=0.14))
        fio.append(rod(rw[3], 0.0038 * H, 5, caps=False))
    C.vc('bracoF' + side, merge(*fio), ACO_L, 'metal', wa(side))
    ce = e + Vector((s * 0.008, 0.014, 0.0)) * H
    C.vc('cotov' + side, merge(ellipsoid(tuple(ce), (0.06 * H, 0.064 * H, 0.056 * H), 16, 10), rod([ce + Vector((0, 0.05, 0)) * H, ce + Vector((s * 0.008, 0.078, 0.006)) * H, ce + Vector((s * 0.014, 0.1, 0.02)) * H], [0.03 * H, 0.016 * H, 0.002 * H], 8)), ACO, 'metal', wa(side), forte=1.0, var=0.14)
    C.anel_braco('cotovF', side, 0.5, 0.0635, 0.0052, ACO_L, 'metal')
    C.part('cotovF').name = 'cotovF' + side

# ================================================================ o CACHECOL: voltas largas torcidas que caem no peito
bpy.context.view_layer.update()
TG = arvores(C.part('couraca'), C.shirt, C.part('ombroL'), C.part('ombroR'), C.part('simbolo'))
voltas = []
for i, (z, rx, ry, q, r, tr) in enumerate(((0.672, 0.088, 0.09, 0.02, 0.024, 1), (0.645, 0.112, 0.108, 0.034, 0.027, 2), (0.615, 0.136, 0.126, 0.058, 0.03, 1), (0.588, 0.148, 0.136, 0.085, 0.03, 2), (0.578, 0.142, 0.13, 0.112, 0.026, 1))):
    for j in range(3):
        pts = []
        for k in range(57):
            a = k / 56 * TAU
            fr = (0.5 + 0.5 * math.cos(a + 0.25 * math.sin(i * 2.1))) ** 1.7
            y_ = -math.cos(a) * ry * (1 + 0.12 * fr)
            psi = j / 3 * TAU + tr * a + i
            z1 = z - q * fr + 0.006 * math.sin(a * 3 + i)
            c0 = P(math.sin(a) * rx, y_, z1)
            if i > 1:  # assenta no peito e nos ombros
                alt = C.topo(TG, math.sin(a) * rx, y_, None)
                if alt is not None and alt < 0.66:
                    c0 = P(math.sin(a) * rx, y_, max(z1, alt + 0.018))
                fre = min([h[0].y for h in (t.ray_cast(Vector((c0.x, -0.6 * H, c0.z)), Vector((0, 1, 0))) for t in TG) if h[0] is not None], default=1.0)
                if math.cos(a) > 0.25 and c0.y > fre - 0.012 * H:
                    c0.y = fre - 0.012 * H
            d = D(a)
            pts.append(c0 + (d * math.cos(psi) + UP * math.sin(psi)) * 0.0125 * H)
        voltas.append(rod(pts, [r * H * (0.86 + 0.2 * math.sin(k * 0.45 + j * 2 + i)) for k in range(57)], 7, caps=False))
C.vc('cachecol', merge(*voltas), CACH, 'pano', C.WC, forte=1.6, var=0.12)
rows = []  # a ponta do cachecol jogada nas costas
for j in range(15):
    t = j / 14
    z = 0.6 - 0.4 * t
    c0 = C.sup(TG, -2.62, min(z, 0.52), 0.02 + 0.012 * t)
    c0.z = hz + z * H
    lado = Vector((math.cos(-2.62), math.sin(-2.62), 0))
    rows.append([c0 + lado * u * 0.05 * (0.7 + 0.45 * t) * H + D(-2.62) * 0.006 * math.sin(u * 7 + t * 4) * H for u in (-1, -0.6, -0.2, 0.2, 0.6, 1)])
C.vc('cachPonta', shell_grid(rows, 0.01 * H), CACH, 'pano', C.WC, forte=1.5)
C.franja('cachF', rows[-1], (0.025, 0.045), CACH_D, 'pano', C.WC, passo=0.012, larg=0.007, seed=6)

# ================================================================ CABELO: a risca à esquerda, a massa jogada para a direita, atrás entra no cachecol
CAB, CAB_L, CAB_D, FIO = '#37302b', '#4d433b', '#1d1815', '#75695e'
PX = 27
C.hair_tools((PX, 58))
low = lambda a: lk(abs(a - 10), [(0, 47), (18, 50), (36, 46), (50, 32), (62, 14), (76, 0), (94, -14), (120, -32), (150, -44), (180, -48)])
C.calota(low, CAB, 0.024)
cil = lambda a, r, z: P(math.sin(a * D2R) * r, -math.cos(a * D2R) * r, z)
M, Lc, F_, k = [], [], [], 0


def mecha(pts, r, claro, fio=True, tip=0.05, chato=0.46, raiz=0.6):
    (Lc if claro else M).append(C.lock(pts, r, 6, chato, r0=raiz, tip=tip, m=22, full=0.8))
    if fio:
        F_.append(C.lock([q + (q - Vector((hc.x, hc.y, min(q.z, hc.z)))).normalized() * (0.4 * r * chato / 0.46 if j else 0.003) * H for j, q in enumerate(pts[:-1])], 0.0036, 4, 0.7, r0=0.4, tip=0.1, m=20))


for cam in (0, 1):  # a direita: sai da risca, sobe alto, passa por cima da cabeça e desce até o cachecol
    for i, p in enumerate((54, 68, 82, 96, 110, 124, 138, 152) if cam == 0 else (60, 76, 92, 108, 124, 140)):
        a1, v = -lk(p, [(54, 58), (68, 72), (82, 88), (96, 104), (110, 120), (124, 138), (152, 166)]), 0.018 * cam
        mecha([C.sag(PX * 0.85, p, 0.018 + v * 0.5), C.sag(PX * 0.45, p + R_(-2, 2), 0.066 + v), C.sag(-6, p + R_(-2, 2), 0.082 + v), C.sag(-34, p + R_(-2, 2), 0.07 + v), C.on(a1 * 0.96, 18, 0.054 + v), C.on(a1, -8, 0.044 + v),
               cil(a1, 0.162 + v * 0.6, 0.74), cil(a1 - R_(0, 5), 0.146 + v * 0.4, 0.665), cil(a1 - R_(0, 8), 0.118 + v * 0.3, 0.615)], (0.039 if cam == 0 else 0.034) * R_(0.95, 1.06), k % 3 == 1, k % 2 == 0, chato=0.27, raiz=0.95)
        k += 1
for cam in (0, 1):  # a esquerda: curta, colada, para trás da orelha
    for i, p in enumerate((56, 70, 86, 102, 120, 140) if cam == 0 else (64, 84, 106)):
        a1, v = lk(p, [(56, 94), (70, 104), (86, 116), (102, 130), (140, 166)]), 0.013 * cam
        mecha([C.sag(PX * 1.05, p, 0.016 + v * 0.5), C.sag(PX + 14, p + 1, 0.036 + v), C.sag(PX + 32, p, 0.036 + v), C.on(a1 * 0.97, 14, 0.03 + v), C.on(a1, -14, 0.028 + v), cil(a1, 0.142 + v * 0.5, 0.71), cil(a1 + R_(0, 5), 0.122, 0.62)], 0.0245 * R_(0.93, 1.08), k % 3 == 0, k % 2 == 0)
        k += 1
for lat, o_, r in ((PX - 2, 0.026, 0.02), (12, 0.052, 0.034), (-6, 0.066, 0.036), (-24, 0.062, 0.036)):  # por baixo, da testa à nuca: fecha os vãos entre as mechas
    M.append(C.lock([C.sag(lat, p, o_ * (0.6 if p in (54, 168) else 1)) for p in (54, 76, 98, 120, 144, 168)], r, 6, 0.6, r0=0.6, tip=0.3, m=16, full=0.85))
# a franja comprida que atravessa a testa e emoldura o lado direito do rosto
mecha([C.sag(PX * 0.85, 48, 0.016), C.sag(PX * 0.4, 50, 0.062), C.sag(-10, 50, 0.07), C.on(-44, 36, 0.06), C.on(-57, 12, 0.05), C.on(-61, -14, 0.042), cil(-60, 0.162, 0.72), cil(-52, 0.146, 0.655)], 0.027, True)
mecha([C.sag(PX * 0.8, 52, 0.03), C.sag(PX * 0.4, 55, 0.08), C.sag(-14, 56, 0.086), C.on(-52, 38, 0.072), C.on(-66, 10, 0.06), C.on(-70, -18, 0.05), cil(-70, 0.168, 0.7)], 0.024, False)
for pts in ([C.on(-40, 36, 0.06), C.on(-54, 6, 0.05), C.on(-54, -24, 0.044), P(-0.112, -0.148, 0.66), P(-0.088, -0.182, 0.53), P(-0.072, -0.18, 0.4)], [C.on(-48, 26, 0.062), C.on(-60, -8, 0.052), P(-0.135, -0.12, 0.67), P(-0.112, -0.17, 0.55), P(-0.1, -0.175, 0.45)],
            [C.on(46, 34, 0.024), C.on(58, 6, 0.024), C.on(60, -24, 0.026), P(0.116, -0.12, 0.66), P(0.098, -0.18, 0.53), P(0.078, -0.182, 0.37)]):
    M.append(C.lock(pts, 0.0088, 5, 0.6, r0=0.5, tip=0.08, m=22))
C.cabelo(M, CAB, raiz=CAB_D, forte=1.4)
C.cabelo(Lc, CAB_L, nome='cabeloL', raiz=CAB, forte=1.2)
C.cabelo(F_, FIO, nome='cabeloF', raiz=CAB, forte=0.8)
C.fim(OUT, {'shirt': 1800, 'hair_cap': 2000, 'handL': 2300, 'handR': 2300})
