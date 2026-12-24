"""
PARK JAE-YOON — "JAE" / "X" (Natal Macabro / Hexatombe) — public/models/jae.glb (1,70 m)
REFEITO pelas artes de corpo inteiro de Hexatombe da wiki (frente e costas, com e sem o sobretudo), sobre corpo_lib.py:
  · cabelo preto CURTO em camadas, franja repartida caindo sobre os olhos, nuca repicada;
  · gola alta preta CANELADA, suspensórios cinza, cinto vermelho com as tiras em V no quadril;
  · SOBRETUDO de couro vermelho até a canela, aberto, forro escuro, lapela larga de botões dourados, os cordões pretos;
    a capa curta dos ombros, as tiras cinza com fivelas (costas, cintura e braços), o X de tiras pretas nos antebraços e a
    barra cinza com os laços pretos pendurados;
  · calça cargo preta com as abas cinza e as tiras VERMELHAS nas coxas e em X nas canelas; meia cinza, bota preta;
  · luvas sem dedos; pulseiras listradas;
  · CAPUZ caído nas costas (prop_hoodDown) ou posto (prop_hoodUp + prop_hoodX, a forma X). props.js mostra um dos dois.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'jae.glb'
random.seed(1125)
VERM, VERM_D, FORRO, PRETO, CALCA, CINZA, OURO, TIRA = '#742d34', '#502026', '#321016', '#29272c', '#2b2a2f', '#928c92', '#c39a48', '#7f2a30'

C = Corpo('jae', (0.92, 0.9, 0.945), '#e6c4a8', PRETO,
          [(-0.05, 0.158, 0.115), (0.04, 0.152, 0.112), (0.14, 0.15, 0.11), (0.28, 0.17, 0.12), (0.4, 0.186, 0.13), (0.48, 0.182, 0.123), (0.555, 0.132, 0.099), (0.6, 0.085, 0.08), (0.62, 0.075, 0.072)],
          arm_r=(0.054, 0.046, 0.039), leg_r=(0.08, 0.064, 0.05), head_r=(0.13, 0.141, 0.155), peito=0.012, dobra=0.5, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'luva': material('glove_jae', '#1b1a1e', 0.7), 'vazio': material('hood_void_jae', '#020102', 1.0), 'xg': material('x_glow_jae', '#ff0a14', 0.5, emission='#ff0010', strength=3)})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
# o canelado da malha
relief(C.shirt, lambda p: 0.0042 * H * (ridge(math.atan2(p.x, -p.y) * 6.2, 1) - 0.5))
C.pinta(C.shirt, PRETO, 1.7)
gl = []
for z, r in ((0.585, 0.084), (0.6, 0.08), (0.655, 0.073), (0.712, 0.071), (0.727, 0.074), (0.722, 0.08), (0.7, 0.083), (0.655, 0.084), (0.645, 0.08)):
    gl.append([P(math.sin(a) * r * (1 + 0.035 * (q % 2)), -math.cos(a) * r * (1 + 0.035 * (q % 2)) + 0.004, z) for q, a in enumerate([i / 56 * TAU for i in range(57)])])
C.vc('golaAlta', shell_grid(gl, 0.004 * H), PRETO, 'pano', lambda p: {'neck': 0.75, 'chest': 0.25}, forte=1.5)

# ================================================================ CALÇA cargo com as tiras, a meia, a bota
C.calca(CALCA, r=(0.09, 0.09, 0.086, 0.076), quadril=(0.166, 0.124, 0.115), barra=0.62, embola=1.1, dobras=1.3)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    zk = (k.z - hz) / H
    zf = (f.z - hz) / H
    # a aba cinza do bolso e o bolso
    wt = lambda p, s_=side: {'l' + s_: 1.0}
    g = lambda z0, z1, w, o: [[C.sup(T, s * 0.42 + (u / 7 - 0.5) * w, z0 + (z1 - z0) * j / 4, o, (l.x, l.y)) for u in range(8)] for j in range(5)]
    C.vc('bolso' + side, shell_grid(g(-0.19, -0.29, 1.15, 0.008), 0.009 * H), CALCA, 'pano', wt, forte=1.2)
    C.vc('abaB' + side, shell_grid(g(-0.178, -0.212, 1.25, 0.017), 0.007 * H), CINZA, 'couro', wt)
    for nome, t, inc, z in (('a', 0.31, 0.02, 0), ('b', 0.36, -0.024, 0), ('c', 0.565, 0.0, 0), ('d', 0.78, 0.0, 0)):  # as tiras em volta
        C.anel_osso('tira' + nome + side, side, t, 0.004, 0.0125, TIRA, 'leg', objs=T, incl=inc * s, fl=0.35)
    pts = lambda q: [C.sup(T, q * (-0.95 + 1.9 * i / 8), zk + (zf - zk) * (0.16 + 0.36 * i / 8), 0.006, (k.x, k.y)) for i in range(9)]
    for q in (1, -1):  # o X na canela, na frente e atrás
        C.vc(f'xis{side}{q}', rod(pts(q), 0.0125 * H, 6, flat=(outward((k.x, k.y)), 0.35)), TIRA, 'couro', wf)
        C.vc(f'xisT{side}{q}', rod([C.sup(T, math.pi + q * (-0.95 + 1.9 * i / 8), zk + (zf - zk) * (0.16 + 0.36 * i / 8), 0.006, (k.x, k.y)) for i in range(9)], 0.0125 * H, 6, flat=(outward((k.x, k.y)), 0.35)), TIRA, 'couro', wf)
    mg = []
    for z, r in ((k.lerp(f, 0.58).z, 0.055), (k.lerp(f, 0.68).z, 0.057), (k.lerp(f, 0.82).z, 0.053), (k.lerp(f, 0.93).z, 0.054)):
        mg.append([Vector((f.x + math.sin(a) * r * (1 + 0.05 * (q % 2)) * H, f.y + 0.006 * H - math.cos(a) * r * (1 + 0.05 * (q % 2)) * H, z)) for q, a in enumerate([i / 32 * TAU for i in range(33)])])
    C.vc('meia' + side, shell_grid(mg, 0.004 * H), '#625d62', 'pano', lambda p, s_=side: auto_weights(sk, p, 'k' + s_), forte=1.4)
C.calcado('#242327', '#151417', cano=0.035, r_cano=0.06, boca='#2f2d33', larg=1.02, alto_sola=0.032)

# ================================================================ SOBRETUDO aberto
C.coat(0.72, 0.2, [(-0.76, 0.66), (-0.1, 0.6), (0.1, 0.5), (0.3, 0.42), (0.45, 0.42), (0.6, 0.62)], m['pano'], m['pano'], lap=0.2, thick=0.012, mangas=False, folds=0.85, solto=0.006)




C.pinta(C.coat_obj, VERM, 1.25, 0.1, barra=(-0.45, -0.78, VERM_D))
for n in ('coatEdge1', 'coatEdge-1'):
    C.pinta(C.part(n), CINZA)
C.pinta(C.part('coatHem'), '#4b4549')
gr, nz = C.grid, len(C.grid)
N = len(gr[0]) - 1
fora = lambda q, o: q + Vector((q.x, q.y, 0)).normalized() * o * H
C.vc('forro', shell_grid([[q - Vector((q.x, q.y, 0)).normalized() * 0.014 * H for q in r][::-1] for r in gr[8:]], 0.003 * H), FORRO, 'pano', C.WC)
z_ = lambda j, z: next((gr[i][j].lerp(gr[i + 1][j], (gr[i][j].z - z) / max(1e-6, gr[i][j].z - gr[i + 1][j].z)) for i in range(nz - 1) if gr[i][j].z >= z >= gr[i + 1][j].z), gr[-1][j])
zb = gr[-1][0].z
C.vc('faixaB', shell_grid([[fora(z_(j, zb + dz * H), 0.012) for j in range(N + 1)] for dz in (0.082, 0.055, 0.028, 0.001)], 0.006 * H), '#7a7074', 'couro', C.WC, var=0.2, sub=1)
lc, tir, reb = [], [], []
for j in range(2, N - 1, 4):  # os laços em X, os rebites e as tirinhas penduradas
    q0 = lambda j_, dz: fora(z_(min(N, j_), zb + dz * H), 0.024)
    lc += [rod([q0(j, 0.1), q0(j + 1, 0.065), q0(j + 2, 0.03)], 0.0062 * H, 5), rod([q0(j + 2, 0.1), q0(j + 1, 0.065), q0(j, 0.03)], 0.0062 * H, 5)]
    reb += [ellipsoid(tuple(q0(j, 0.102)), (0.0085 * H,) * 3, 7, 5), ellipsoid(tuple(q0(j + 2, 0.102)), (0.0085 * H,) * 3, 7, 5)]
    for dj, ln in ((0, 0.085), (1, 0.05), (2, 0.105)):
        p = q0(j + dj, 0.012)
        tir.append(rod([p, p - UP * ln * 0.5 * H + D(math.atan2(p.x, -p.y)) * 0.006 * H, p - UP * ln * H], [0.0075 * H, 0.0075 * H, 0.005 * H], 5, flat=(outward((0, 0)), 0.35)))
C.vc('lacos', merge(*lc, *tir), '#1c1a1e', 'couro', C.WC)
C.vc('rebB', merge(*reb), OURO, 'metal', C.WC)
C.lapel(0.52, 0.12, 0.72, m['pano'], m['pano'])
for q in (1, -1):
    C.pinta(C.part(f'lapel{q}'), '#80343b', 1.0); C.pinta(C.part(f'lapelEdge{q}'), CINZA)
TJ = arvores(C.coat_obj)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TJ, q * a, z, 0.017)), (0.0115 * H, 0.0075 * H, 0.0115 * H), 10, 6) for q in (1, -1) for a, z in ((0.82, 0.42), (0.86, 0.31), (0.78, 0.2))]), OURO, 'metal', C.WC)
for q in (1, -1):  # os cordões pretos do capuz
    C.fita(f'cordao{q}', [P(q * 0.075, -0.085, 0.61)] + [C.sup(TJ + arvores(C.shirt), q * 0.47, z, 0.016) for z in (0.5, 0.36, 0.2)] + [P(q * 0.085, -0.155, 0.05), P(q * 0.088, -0.16, -0.12)], 0.0105, '#1c1a1e', n=34)

# mangas, a capa curta dos ombros, as tiras cinza
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    C.manga(side, VERM, ate=0.88, r=(0.071, 0.071, 0.069, 0.066), dobras=1.15, punho=CINZA)
    TM = arvores(C.part('manga' + side))
    e, h, sh = sk['e' + side], sk['hand' + side], sk['s' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    for q in (1, -1):  # o X preto no antebraço
        C.vc(f'xisB{side}{q}', rod([C.sup(TM, s * 0.5 + q * (-1.0 + 2.0 * i / 8), (e.lerp(h, 0.34 + 0.38 * i / 8).z - hz) / H, 0.004, (e.x, e.y)) for i in range(9)], 0.0085 * H, 5, flat=(outward((e.x, e.y)), 0.35)), '#1c1a1e', 'couro', wf)
    for t, w in ((0.27, 0.0145), (0.34, 0.0145)):
        C.anel_osso(f'cinta{side}{t}', side, t, 0.005, w, CINZA, objs=TM, fl=0.35)
        c = sh.lerp(e, t * 2)
        C.vc(f'cintaF{side}{t}', gira(box((0, 0, 0), (0.03 * H, 0.009 * H, 0.026 * H), bevel=0.002), s * 0.5, C.sup(TM, s * 0.5, (c.z - hz) / H, 0.014, (c.x, c.y))), OURO, 'metal', wf)
    for t, cor in ((0.94, CINZA), (0.965, TIRA)):
        C.anel_osso(f'pulso{side}{t}', side, t, 0.045, 0.009, cor)
C.solta('capa', VERM, [(0.61, 0.122, 0.11), (0.585, 0.19, 0.142), (0.54, 0.246, 0.166), (0.47, 0.276, 0.18), (0.42, 0.284, 0.186)], fim=lambda a: 0.445 - 0.05 * max(0, -math.cos(a)) + 0.02 * max(0, math.cos(a)), vao=lambda z: 0.85, dobra=0.006, nd=9, thick=0.011, m=12, wf=C.WC, forte=1.2)
TK = arvores(C.part('capa'), C.coat_obj)
C.vc('capaB', rod([C.sup(TK[:1], 0.9 + (TAU - 1.8) * i / 60, 0.45 - 0.05 * max(0, -math.cos(0.9 + (TAU - 1.8) * i / 60)) + 0.02 * max(0, math.cos(0.9 + (TAU - 1.8) * i / 60)), 0.001) for i in range(61)], 0.0062 * H, 6), VERM_D, 'couro', C.WC)
fvs = []
for q in (1, -1):  # a tira cinza do ombro: do peito, por cima, até as costas
    C.fita(f'tiraO{q}', [C.sup(TK, q * 1.02, 0.45, 0.012), C.sup(TK, q * 0.98, 0.53, 0.012), P(q * 0.135, -0.03, 0.618), P(q * 0.135, 0.05, 0.618), C.sup(TK, math.pi - q * 0.72, 0.54, 0.012), C.sup(TK, math.pi - q * 0.6, 0.44, 0.012), C.sup(TK, math.pi - q * 0.5, 0.39, 0.012)], 0.0165, CINZA, n=34)
    fvs += [gira(box((0, 0, 0), (0.04 * H, 0.01 * H, 0.03 * H), bevel=0.002), q * 1.0, C.sup(TK, q * 1.0, 0.485, 0.024)), gira(box((0, 0, 0), (0.04 * H, 0.01 * H, 0.03 * H), bevel=0.002), math.pi - q * 0.64, C.sup(TK, math.pi - q * 0.64, 0.47, 0.024))]
C.fita('tiraC0', [C.sup(TK, math.pi + a, 0.44 - 0.02 * math.cos(a), 0.012) for a in [-1.1 + 2.2 * i / 10 for i in range(11)]], 0.0145, CINZA, n=34)
for j, z in enumerate((0.165, 0.09)):  # as da cintura, só atrás
    C.fita(f'tiraC{j + 1}', [C.sup(TJ, math.pi + a, z, 0.009) for a in [-1.75 + 3.5 * i / 14 for i in range(15)]], 0.0155, CINZA, n=44)
    fvs += [ellipsoid(tuple(C.sup(TJ, math.pi + a, z, 0.016)), (0.009 * H,) * 3, 7, 5) for a in (-0.9, -0.3, 0.3, 0.9)]
C.vc('fivelas', merge(*fvs), OURO, 'metal', C.WC)

# ================================================================ SUSPENSÓRIOS, cinto e as tiras em V
TS = arvores(C.shirt)
C.cinto('cinto', 0.035, 0.046, TIRA, off=0.008)
TC = arvores(C.part('cinto'))
for q in (1, -1):
    C.fita(f'susp{q}', [C.sup(TS, q * a, z, 0.006) for a, z in ((0.55, 0.52), (0.5, 0.4), (0.5, 0.25), (0.55, 0.06))], 0.0115, CINZA)
    T = arvores(C.quadril, C.calcas['L' if q > 0 else 'R'])
    C.fita(f've{q}', [C.sup(TC, 0, 0.02, 0.008), C.sup(T, q * 0.35, -0.035, 0.008), C.sup(T, q * 0.8, -0.08, 0.008), C.sup(T, q * 1.4, -0.1, 0.008), C.sup(T, q * 2.1, -0.08, 0.008)], 0.0125, TIRA, wf=C.WS)
C.vc('fivela', gira(merge(box((0, 0, 0), (0.05 * H, 0.012 * H, 0.042 * H), bevel=0.003), box((0, -0.004 * H, -0.03 * H), (0.03 * H, 0.012 * H, 0.03 * H), bevel=0.003)), 0, C.sup(TC, 0, 0.035, 0.01)), '#a82a34', 'couro', C.WT)

# ================================================================ CABELO curto em camadas, a franja sobre os olhos
C.hair_tools((-14, 72))
CAB, CAB_R = '#232129', '#0f0e12'
low = lambda a: lk(abs(a), [(0, 46), (34, 38), (56, 18), (74, 0), (92, -10), (118, -20), (180, -34)])
C.calota(low, '#17161b', 0.036)
M = []
for t0, base, n, r, desce in ((0.62, 0.014, 34, 0.0185, 0.05), (0.36, 0.026, 28, 0.019, 0.04), (0.1, 0.034, 22, 0.02, 0.03)):
    for k in range(n):  # as camadas: nascem na risca, assentam e terminam em pontas soltas
        a = -180 + 360 * (k + random.uniform(-0.25, 0.25)) / n
        if abs(a) < 58:
            continue
        e = low(a) + (0 if t0 > 0.5 else 14 if t0 > 0.3 else 30) + random.uniform(-5, 5)
        p1, p2 = C.from_part(a, e, t0, base), C.from_part(a, e, (t0 + 1) / 2, base + 0.012)
        p3 = C.on(a, e, base + 0.008)
        fim = p3 + C.dir(a, -30) * random.uniform(0.012, 0.03) * H - UP * desce * random.uniform(0.7, 1.3) * H
        M.append(C.lock([p1, p2, p3, fim], r * random.uniform(0.85, 1.1), 6, 0.45, r0=0.6, tip=0.05))
for a0, a1, e1, r in ((-14, -27, 4, 0.0165), (-20, -36, -8, 0.017), (-26, -47, -18, 0.017), (-34, -58, -26, 0.017), (-40, -67, -32, 0.017), (-13, -19, 20, 0.0135), (-11, -8, 27, 0.012), (-6, 8, 25, 0.0135), (0, 23, 16, 0.0155), (6, 33, 4, 0.0165), (14, 43, -9, 0.017), (24, 54, -20, 0.017), (34, 64, -30, 0.017), (42, 71, -35, 0.017)):
    # a franja: sai da risca, faz volume e cai em mechas afiadas
    M.append(C.lock([C.on(-14 + (a0 + 14) * 0.4, 68, 0.03), C.on(a0, 57, 0.058), C.on((a0 + a1) / 2, (52 + e1) / 2 + 6, 0.052), C.on(a1 * 0.97, e1 + 14, 0.036), C.on(a1 * 0.92, e1, 0.022)], r, 6, 0.42, r0=0.65, tip=0.04))
C.cabelo(M, CAB, raiz=CAB_R)
C.vc('brinco', ellipsoid(tuple(C.on(94, -16, 0.012)), (0.0065 * H, 0.0065 * H, 0.011 * H), 7, 5), OURO, 'metal', region='head')

# ================================================================ CAPUZ CAÍDO (prop_hoodDown)
def rolo(z, rx, ry, desce, r, fase, a0=0.62):
    return rod([P(math.sin(a) * rx, -math.cos(a) * ry + 0.01, z - desce * max(0, math.cos(a)) ** 1.5 + 0.004 * math.sin(a * 4 + fase)) for a in [a0 + (TAU - 2 * a0) * q / 26 for q in range(27)]], [r * H * lk(q / 26, [(0, 0.55), (0.25, 1), (0.75, 1), (1, 0.55)]) for q in range(27)], 9)


wh = lambda p: {'chest': 0.85, 'neck': 0.15}
C.vc('prop_hoodDown_rolo', merge(rolo(0.625, 0.122, 0.118, 0.07, 0.036, 0), rolo(0.665, 0.108, 0.108, 0.075, 0.026, 1.4)), VERM, 'pano', wh, sub=1, forte=1.3)
g = []  # a bolsa do capuz: sobra de pano que afina até a ponta
for i in range(11):
    v = i / 10
    w, z = 0.15 * (1 - v ** 1.7 * 0.8), 0.655 - 0.3 * v
    g.append([C.sup(TK, math.pi + u * w / 0.15, min(z, 0.6) - 0.02 * (1 - u * u) * v, 0.014 + 0.05 * math.sin(math.pi * min(1, 0.12 + v * 0.95)) * (1 - u * u) ** 0.6) + UP * max(0, z - 0.6) * H for u in [q / 6 - 1 for q in range(13)]])
C.vc('prop_hoodDown_saco', shell_grid(g, 0.01 * H), VERM, 'pano', wh, sub=1, forte=1.3)
C.vc('prop_hoodDown_costura', rod([r[6] + Vector((0, 0.008 * H, 0)) for r in g[1:]], 0.0036 * H, 5), VERM_D, 'pano', wh)
b.group('prop_hoodDown')

# ================================================================ CAPUZ POSTO (prop_hoodUp), forma X: o rosto some no escuro
HOOD_C, HOOD_R, TH_END, topo = hc + Vector((0, 0.012 * H, 0.012 * H)), (0.18 * H, 0.192 * H, 0.2 * H), 2.75, hz + 0.6 * H
hood_open = lambda th: 0.85 * smoothstep(0.38, 0.8, th) - 0.25 * smoothstep(2.1, TH_END, th)


def hood_pt(phi, th, out=1.0):
    e = HOOD_C + Vector((math.sin(th) * math.sin(phi) * HOOD_R[0] * out, -math.sin(th) * math.cos(phi) * HOOD_R[1] * out, math.cos(th) * HOOD_R[2] * out))
    pk = max(0.0, 1 - th / 0.95)  # o bico alto e a borda avançando sobre o rosto
    fr = max(0.0, math.cos(phi)) ** 2 * smoothstep(0.4, 1.1, th)
    e += Vector((0, -0.02 * H * pk - 0.04 * H * fr, 0.075 * H * pk * pk))
    # as pregas do pano, descendo do alto para o ombro
    e += (e - HOOD_C).normalized() * 0.006 * H * math.sin(phi * 9 + 2 * math.sin(th * 2)) * smoothstep(0.9, 2.2, th)
    return e.lerp(Vector((math.sin(phi) * 0.262 * H * out, -math.cos(phi) * 0.19 * H * out + 0.02 * H, topo + 0.02 * H)), smoothstep(1.85, TH_END, th))


def hood_grade(out):
    g_ = []
    for i in range(25):
        th = max(0.02, i / 24 * TH_END)
        op = hood_open(th)
        g_.append([hood_pt(op + (TAU - 2 * op) * u / 44, th, out) for u in range(45)])
    return g_


def hood_w(p):
    t = smoothstep(sk['neck'].z + 0.02 * H, sk['hd'].z + 0.06 * H, p.z)
    return {'hd': t, 'neck': (1 - t) * 0.4, 'chest': (1 - t) * 0.6}


C.vc('prop_hoodUp_casca', shell_grid(hood_grade(1.0), 0.012 * H), VERM, 'pano', hood_w, forte=1.4)
C.vc('prop_hoodUp_forro', shell_grid([r[::-1] for r in hood_grade(0.955)], 0.003 * H), FORRO, 'pano', hood_w)
rim = [hood_pt(hood_open(th) if q > 0 else TAU - hood_open(th), th, 1.005) for q, th in [(1, 2.6 - 2.2 * k / 20) for k in range(21)] + [(-1, 0.4 + 2.2 * k / 20) for k in range(21)]]
C.vc('prop_hoodUp_borda', rod(rim, 0.0095 * H, 6), VERM_D, 'pano', hood_w)
VC, VR = hc + Vector((0, 0, -0.01 * H)), (0.15 * H, 0.185 * H, 0.2 * H)
void = [[VC + Vector((math.sin(th) * math.sin(ph) * VR[0], -math.sin(th) * math.cos(ph) * VR[1], math.cos(th) * VR[2])) for ph in [(u / 16 - 0.5) * 2.1 for u in range(17)]] for th in [0.55 + v / 14 * 1.75 for v in range(15)]]
b.add('prop_hoodX_vazio', shell_grid(void, 0.002 * H), m['vazio'], region='body', weight_fn=hood_w, subdiv=0)


def no_vazio(x, z, lift=0.006):
    dx, dz = x / VR[0], (z - VC.z) / VR[2]
    return Vector((x, VC.y - math.sqrt(max(0.0, 1 - dx * dx - dz * dz)) * VR[1] - lift * H, z))


tr = []
for q in (1, -1):  # a pincelada: grossa no meio, com uma risca fina ao lado
    for off, wm in ((0.0, 0.013), (0.016, 0.0055)):
        tr.append(rod([no_vazio(q * (-0.085 + 0.17 * k / 8) * H + off * H, hc.z + (0.095 - 0.2 * k / 8) * H) for k in range(9)], [(wm * math.sin(0.15 + k / 8 * 0.85 * math.pi) + 0.002) * H for k in range(9)], 5, flat=(lambda p: Vector((0, -1, 0)), 0.35)))
b.add('prop_hoodX_x', merge(*tr), m['xg'], region='body', weight_fn=hood_w, subdiv=0)
hx, hr = [], []
for p0, p1 in (((0.95, 0.75), (1.45, 1.35)), ((1.45, 0.75), (0.95, 1.35))):
    hx.append(rod([hood_pt(p0[0] + (p1[0] - p0[0]) * k / 6, p0[1] + (p1[1] - p0[1]) * k / 6, 1.04) for k in range(7)], 0.011 * H, 6, flat=(lambda p: (p - HOOD_C).normalized(), 0.35)))
    hr += [ellipsoid(tuple(hood_pt(*q, 1.07)), (0.0105 * H,) * 3, 7, 5) for q in (p0, p1)]
C.vc('prop_hoodUp_tira', merge(*hx), '#1c1a1e', 'couro', hood_w)
C.vc('prop_hoodUp_reb', merge(*hr), OURO, 'metal', hood_w)
b.group('prop_hoodUp')
b.group('prop_hoodX')
C.fim(OUT)
