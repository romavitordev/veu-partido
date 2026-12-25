"""
ARNALDO FRITZ (Desconjuração/Calamidade) — public/models/arnaldo.glb (~1,83 m, ombros largos de quem já foi dublê de ação)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pela "Miniatura Arnaldo em Desconjuração" e pela "Arte do Arnaldo em
Desconjuração" (wiki "Arnaldo Fritz"):
  · cabelo castanho volumoso penteado de lado: a risca do lado direito dele, o topete varrido por cima até a têmpora esquerda;
    barba cheia castanho-escura bem aparada; óculos redondos (de código: models/props.js → addArnaldoProps);
  · camisa branca de colarinho, gravata VERMELHA, o colete marrom de lapela com os botões, os bolsos e a CORRENTE do relógio;
  · o casacão quase preto até o joelho, de gola alta virada e lapela larga, abas nos bolsos, a fenda atrás e os punhos virados;
  · calça marrom-escura de vinco e sapato social preto.
O ANFITRIÃO (a forma dele) continua em arnaldo_common.py.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'arnaldo.glb'
random.seed(1971)
PELE, COLETE, COLETE_D, CASACO, CASACO_L, CASACO_D, FORRO, CAL, BRANCO, GRAVATA, OURO, SAPATO = '#c99a7c', '#574436', '#35291f', '#26262a', '#3a3a3f', '#141416', '#4a1a1e', '#3f3129', '#e6e1d6', '#a3141f', '#d0a040', '#18161a'
C = Corpo('arnaldo', (1.0, 1.04, 1.02), PELE, COLETE,
          [(-0.05, 0.168, 0.13), (0.03, 0.163, 0.128), (0.13, 0.161, 0.126), (0.28, 0.177, 0.132), (0.4, 0.196, 0.138), (0.48, 0.194, 0.131), (0.555, 0.142, 0.105), (0.6, 0.09, 0.085), (0.62, 0.08, 0.076)],
          arm_r=(0.06, 0.05, 0.042), leg_r=(0.086, 0.069, 0.054), head_r=(0.133, 0.145, 0.158), peito=0.005, barriga=0.004, dobra=0.7)
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
rnd = random.Random(1971)
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
perna = lambda side: (lambda p, k='leg' + side: auto_weights(sk, p, k))
C.amassa(C.shirt, COLETE, amp=0.0055, per=0.07, puxa=0.6, fase=0.9, zona=lambda x, z, a: smoothstep(0.32, 0.2, z))
C.vinco = 1.0
T0 = arvores(C.shirt)

# ================================================================ CAMISA branca no V, o colarinho e a GRAVATA vermelha
VX = lambda z: lk(z, [(0.335, 0.0), (0.38, 0.17), (0.46, 0.34), (0.53, 0.52), (0.6, 0.85), (0.62, 0.95)])  # meia abertura do colete
C.vc('camisa', shell_grid([[C.sup(T0, u / 6 * (VX(z) + 0.05), z, 0.002) for u in range(-6, 7)] for z in [0.618 - 0.288 * i / 12 for i in range(13)]], 0.003 * H), BRANCO, 'pano', C.WC, forte=1.0)
C.pinta(C.shirt, lambda p: BRANCO if (p.z - hz) / H > 0.565 and abs(math.atan2(p.x, -p.y)) < 1.0 else COLETE)
C.vc('colarinhoP', shell_grid([[P(math.sin(a) * r * H / H, -math.cos(a) * r + 0.004, z - 0.022 * max(0, math.cos(a))) for a in [q / 30 * TAU for q in range(31)]] for z, r in ((0.575, 0.094), (0.62, 0.084), (0.66, 0.08))], 0.004 * H), BRANCO, 'pano', C.WT)
C.gola('colarinho', BRANCO, '#b9b3a6', [(0.655, 0.081, 0.079, 0.022), (0.668, 0.086, 0.084, 0.024), (0.64, 0.1, 0.096, 0.04), (0.6, 0.114, 0.114, 0.078)], a0=0.16, thick=0.007)
tie = []
for i in range(15):
    t = i / 14
    z = 0.56 - 0.225 * t
    w = min(lk(t, [(0, 0.0125), (0.25, 0.02), (1, 0.036)]), VX(z) * 0.13 + 0.004)  # some para dentro do colete
    tie.append([C.sup(T0, x * w / 0.13, z, 0.004 + 0.005 * (1 - x * x) * (1 - t) + 0.007 * (1 - t)) for x in (-1, -0.5, 0, 0.5, 1)])
C.vc('gravata', shell_grid(tie, 0.005 * H), GRAVATA, 'couro', C.WC, var=0.05, forte=1.0)
no_ = C.sup(T0, 0, 0.578, 0.017)
C.vc('no', Clay(0.012).ell(no_ + UP * 0.006 * H, (0.024 * H, 0.015 * H, 0.016 * H)).ell(no_ - UP * 0.012 * H, (0.016 * H, 0.014 * H, 0.015 * H)).mesh(res=0.0045, smooth=2, target=420), GRAVATA, 'couro', C.WC)
C.vc('nervura', rod([C.sup(T0, 0.004, 0.545 - 0.15 * i / 8, 0.0175 - 0.006 * i / 8) for i in range(9)], [0.0022 * H] * 9, 4), '#6d0c14', 'couro', C.WC)

# ================================================================ COLETE: a lapela, a linha do abotoado, os botões, os bolsos e a corrente
for q in (1, -1):
    g = []
    for i in range(13):
        t = i / 12
        z = 0.585 - 0.255 * t
        w = lk(t, [(0.0, 0.3), (0.3, 0.38), (0.38, 0.5), (0.45, 0.42), (1.0, 0.05)])
        g.append([C.sup(T0, q * (VX(z) - 0.02 + w * j / 4), z + 0.03 * w * j / 4, 0.01 + 0.003 * math.sin(math.pi * j / 4)) for j in range(5)])
    C.vc(f'lapelaV{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.006 * H), '#4b3a2d', 'pano', C.WC)
    C.vc(f'lapelaVf{q}', rod([r[-1] for r in g], 0.0036 * H, 5), COLETE_D, 'pano', C.WC)
    C.vc(f'bolsoV{q}', shell_grid([[C.sup(T0, q * 0.68 + (u / 6 - 0.5) * 0.52, z - q * (u / 6 - 0.5) * 0.016 * -1, 0.005) for u in range(7)] for z in (0.178, 0.166, 0.153)], 0.005 * H), '#4b3a2d', 'pano', C.WC)
    C.vc(f'pence{q}', C.costura([C.sup(T0, q * 0.52, 0.15 - 0.17 * i / 12, 0.002) for i in range(13)], 0.0022), COLETE_D, 'pano', C.WC)
C.vc('abotoado', rod([C.sup(T0, 0.09, 0.335 - 0.35 * i / 14, 0.004) for i in range(15)], 0.0034 * H, 5), COLETE_D, 'pano', C.WC)
C.vc('botoesV', merge(*[ellipsoid(tuple(C.sup(T0, 0.0, 0.3 - 0.062 * i, 0.006)), (0.0092 * H, 0.0055 * H, 0.0092 * H), 10, 6) for i in range(5)]), '#1d1712', 'couro', C.WC)
cor = [C.sup(T0, a, z, 0.009) for a, z in ((0.02, 0.238), (0.17, 0.205), (0.36, 0.193), (0.52, 0.2), (0.64, 0.17))]
C.vc('correnteR', elos([catmull(cor, i / 26) for i in range(27)], 0.0165 * H, 0.0031 * H), OURO, 'metal', C.WC, var=0.0, forte=0.3)
cor = [C.sup(T0, a, z, 0.01) for a, z in ((0.02, 0.238), (0.012, 0.212), (0.03, 0.193))]
C.vc('berloque', merge(elos([catmull(cor, i / 8) for i in range(9)], 0.0135 * H, 0.0028 * H), ellipsoid(tuple(C.sup(T0, 0.03, 0.182, 0.011)), (0.0085 * H, 0.005 * H, 0.0105 * H), 10, 6)), OURO, 'metal', C.WC, var=0.0, forte=0.3)

# ================================================================ CALÇA social de vinco e SAPATO preto
C.calca(CAL, r=(0.092, 0.088, 0.079, 0.072), quadril=(0.17, 0.134, 0.11), barra=0.9, embola=0.9, dobras=0.85)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())
# a barra do colete por cima da calça, com as duas pontas na frente
fim = lambda a: -0.05 - 0.052 * math.exp(-((abs(a) - 0.25) / 0.16) ** 2) + 0.03 * math.exp(-(a / 0.07) ** 2)
def cai_(a, z, off):  # cai reta do quadril, sem colar na virilha
    rr = max((C.sup(TQ, a, zz, 0.0) - P(0, 0, zz)).length for zz in (0.06, 0.02, -0.02))
    return P(0, 0, z) + D(a) * (rr + off * H)


AA = [-1.75 + 3.5 * i / 84 for i in range(85)]
C.vc('barraV', shell_grid([[cai_(a, 0.075 + (fim(a) - 0.075) * t, o_) for a in AA] for t, o_ in ((0, 0.0), (0.3, 0.004), (0.7, 0.006), (0.97, 0.007), (1.0, 0.002))], 0.006 * H), '#46362b', 'pano', C.WT, forte=1.1)
C.vc('barraVf', rod([cai_(a, fim(a), 0.008) for a in AA], 0.0034 * H, 5), COLETE_D, 'pano', C.WT)
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    TL = arvores(C.calcas[side])
    for a0 in (0.0, math.pi):  # o vinco
        pts = []
        for i in range(19):
            t = 0.12 + 0.8 * i / 18
            q = l.lerp(k, t * 2) if t < 0.5 else k.lerp(f, t * 2 - 1)
            pts.append(C.sup(TL, a0, (q.z - hz) / H, 0.0005, (q.x, q.y)))
        C.vc(f'vinco{side}{int(a0)}', rod(pts, 0.0024 * H, 5), '#4a3a31', 'pano', perna(side), var=0.15)
C.calcado(SAPATO, '#2b211c', cano=0.012, r_cano=0.054, biqueira='#1f1c21', cadarco='#0b0a0c', larg=0.96, alto_sola=0.02)

# ================================================================ CASACÃO até o joelho, aberto; o forro vinho; a fenda de trás
C.coat(0.47, 0.44, [(-0.47, 0.66), (-0.2, 0.58), (0.0, 0.54), (0.2, 0.54), (0.35, 0.56), (0.5, 0.66), (0.6, 0.85)], m['pano'], m['pano'], lap=0.62, thick=0.014, mangas=False, solto=0.02, folds=1.45)
o = C.part('coat')
C.amassa(o, None, amp=0.0062, per=0.085, puxa=0.7, fase=1.6, zona=lambda x, z, a: smoothstep(-0.02, 0.1, z) * (0.35 + 0.65 * smoothstep(0.6, 1.4, abs(a))) + 0.3 * smoothstep(-0.02, -0.1, z), cuts=1)
C.pinta(o, CASACO, 1.6, 0.08, barra=(-0.12, -0.47, '#2b2826'))
f0 = lin(FORRO)
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):  # o lado de dentro é o forro, no escuro
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [q * 0.75 for q in f0] + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), CASACO_L, 0.6)
TC = arvores(o)
C.lapel(0.585, 0.1, 0.78, m['pano'], m['pano'], notch=0.6)
for q in (1, -1):
    C.pinta(C.part(f'lapel{q}'), '#303035', 1.0)
    C.pinta(C.part(f'lapelEdge{q}'), '#55555b', 0.4)
C.gola('golaC', '#2c2c31', '#55555b', [(0.6, 0.12, 0.112, 0.03), (0.665, 0.104, 0.104, 0.02), (0.69, 0.112, 0.114, 0.02), (0.672, 0.15, 0.148, 0.035), (0.6, 0.196, 0.18, 0.075)], a0=0.78, thick=0.011)
for q in (1, -1):  # as abas dos bolsos, os botões e a costura do ombro
    g = [[C.sup(TC, q * (1.02 + 0.55 * (u / 6 - 0.5)), 0.045 - 0.048 * j / 3 - 0.004 * abs(u - 3) / 3, 0.006 + 0.004 * math.sin(math.pi * j / 3)) for u in range(7)] for j in range(4)]
    C.vc(f'abaC{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.007 * H), '#2f2f34', 'pano', C.WC, forte=1.0)
    C.vc(f'abaCf{q}', rod([g[0][0]] + [r[0] for r in g] + g[-1] + [r[-1] for r in g[::-1]], 0.0032 * H, 5), CASACO_L, 'pano', C.WC)
C.vc('botoesC', merge(*[ellipsoid(tuple(C.sup(TC, C.gap(z) + 0.1, z, 0.004)), (0.0115 * H, 0.006 * H, 0.0115 * H), 12, 6) for z in (0.09, -0.01, -0.11)]), '#0f0f11', 'metal', C.WC)
C.vc('costasC', rod([C.sup(TC, math.pi, 0.55 - 0.66 * i / 20, 0.003) for i in range(21)], 0.0034 * H, 5), CASACO_D, 'pano', C.WC)
gr, N = C.grid, 56
C.vc('fenda', rod([(r[N // 2] + D(math.pi) * 0.012 * H) for r, z in zip(gr, C.gridz) if z < -0.1], 0.006 * H, 6), CASACO_D, 'pano', C.WS)
C.vc('martingale', shell_grid([[C.sup(TC, math.pi + (u / 8 - 0.5) * 0.95, z, 0.0085) for u in range(9)] for z in (0.148, 0.13, 0.112)], 0.007 * H), '#2f2f34', 'pano', C.WC)
C.vc('martingaleB', merge(*[ellipsoid(tuple(C.sup(TC, math.pi + q * 0.4, 0.13, 0.014)), (0.009 * H, 0.006 * H, 0.009 * H), 10, 6) for q in (1, -1)]), '#0f0f11', 'metal', C.WC)

for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    C.manga(side, CASACO, ate=0.93, r=(0.072, 0.074, 0.069, 0.061), dobras=1.7, target=2600, ombro=0.025, junta=0.038)
    at = lambda t: e.lerp(h, t * 2 - 1)
    ring = lambda t, r, fase=0.0: [at(t) + D(q / 26 * TAU) * r * H + UP * 0.003 * H * math.sin(q / 26 * TAU * 2 + fase) for q in range(27)]
    C.vc('punhoC' + side, shell_grid([ring(0.83, 0.0655), ring(0.835, 0.0705), ring(0.945, 0.069), ring(0.95, 0.06)], 0.007 * H), '#2f2f34', 'pano', arma(side), forte=0.9)
    C.vc('punhoCf' + side, rod(ring(0.834, 0.0705), 0.004 * H, 5, caps=False), CASACO_L, 'pano', arma(side))
    C.vc('punhoCb' + side, merge(*[ellipsoid(tuple(at(0.86 + 0.026 * i) + D(math.pi * 0.72 * (1 if side == 'L' else -1)) * 0.0715 * H), (0.0062 * H,) * 3, 8, 5) for i in range(3)]), '#0f0f11', 'metal', arma(side))
    C.vc('punhoS' + side, shell_grid([ring(0.93, 0.052), ring(0.985, 0.0505), ring(0.99, 0.046)], 0.005 * H), BRANCO, 'pano', arma(side))

# ================================================================ CABELO castanho penteado de lado, com volume
C.hair_tools((-34, 58))
CAB, CAB_R = '#4d392b', '#241912'
low = lambda a: lk(a, [(-180, -36), (-128, -24), (-108, -8), (-92, 4), (-74, 6), (-60, 18), (-46, 36), (-20, 45), (0, 46), (24, 44), (44, 34), (60, 18), (74, 8), (92, 4), (108, -8), (128, -24), (180, -36)])
C.calota(low, '#33241a', 0.016)
tons = ('#5a402d', '#664a34', '#4c3526')
M = []
for t0, base, n, r in ((0.5, 0.012, 30, 0.0175), (0.24, 0.026, 26, 0.019), (0.06, 0.037, 20, 0.019)):  # as camadas assentadas, da risca para a nuca e os lados
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.25, 0.25)) / n
        if -46 < a < 126 or abs(a) > 112:
            continue
        e_ = low(a) + (0 if t0 > 0.4 else 15 if t0 > 0.2 else 30) + random.uniform(-3, 3)
        gir = 10 if a > 0 else -6
        lado = -125 < a < -40  # do lado da risca o cabelo é baixo
        if lado and t0 < 0.2:
            continue
        base_ = base * (0.45 if lado else 1)
        M.append(C.lock([C.from_part(a, e_, t0, base_), C.from_part(a, e_, (t0 + 1) / 2, base_ + 0.01), C.on(a, e_ + 4, base_ + 0.004), C.on(a + gir, e_ - 11, max(0.006, base_ - 0.012))], r * random.uniform(0.88, 1.1), 6, 0.45, r0=0.6, tip=0.03, full=0.6))
# o topete: nasce na risca, sobe na frente e cai para o outro lado, ACABANDO alto (a lateral curta aparece embaixo)
for a0, e0, am, em, vol, a1, e1, r in (
        (-34, 47, 4, 60, 0.05, 48, 38, 0.0165), (-28, 48, 8, 57, 0.043, 54, 31, 0.016), (-20, 48, 14, 55, 0.034, 56, 24, 0.0155), (-11, 48, 20, 53, 0.026, 54, 17, 0.014),
        (-36, 49, 3, 63, 0.054, 56, 41, 0.0165), (-38, 52, 6, 69, 0.058, 66, 40, 0.017), (-40, 55, 12, 75, 0.06, 78, 40, 0.017), (-42, 58, 26, 80, 0.06, 90, 39, 0.017), (-44, 62, 60, 82, 0.056, 104, 36, 0.017), (-46, 64, 90, 82, 0.05, 118, 30, 0.017)):
    q = random.uniform(-2, 2)
    M.append(C.lock([C.on(a0, e0, 0.008), C.on(a0 + (am - a0) * 0.35, (e0 + em) / 2 + 3, vol * 0.95), C.on(am, em, vol), C.on((am + a1) / 2 + 3, (em + e1) / 2 + 5, vol * 0.88), C.on(a1, e1 + 7, 0.034), C.on(a1 + 5 + q, e1 - 7 + q, 0.018)], r, 7, 0.5, r0=0.6, tip=0.03, full=0.62))
# a lateral esquerda: curta, em fileiras, penteada para trás por cima da orelha
for c_, (e0, vol, n) in enumerate(((44, 0.02, 11), (33, 0.0165, 11), (22, 0.013, 10), (13, 0.0095, 9))):
    for k in range(n):
        a = 50 + (68 if c_ < 3 else 54) * (k + random.uniform(-0.2, 0.2)) / (n - 1) + (4 if c_ == 3 else 0)
        fim = max(low(min(a + 15, 126)) - 1, e0 - 21)
        M.append(C.lock([C.on(a, e0, vol * 0.55), C.on(a + 6, e0 - 8, vol), C.on(a + 15, fim, vol * 0.32)], 0.0118 * random.uniform(0.88, 1.12), 5, 0.5, r0=0.55, m=7, tip=0.04))
for a0, e0, a1, e1, r in ((-14, 47, 44, 26, 0.0095), (-24, 49, 52, 34, 0.0105), (-6, 47, 50, 8, 0.009)):  # os fios da frente que escapam
    M.append(C.lock([C.on(a0, e0, 0.012), C.on(a0 + 14, e0 + 6, 0.05), C.on((a0 + a1) / 2 + 6, (e0 + e1) / 2 + 8, 0.046), C.on(a1, e1, 0.024)], r, 5, 0.5, r0=0.6, tip=0.02))
for c_, (e0, vol, r) in enumerate(((78, 0.044, 0.02), (58, 0.034, 0.02), (36, 0.022, 0.0185), (14, 0.013, 0.016))):  # atrás cai do redemoinho para a nuca
    n = 13 - c_
    for k in range(n):
        a = 180 + (k / (n - 1) - 0.5) * 2 * (86 - 4 * c_) + random.uniform(-3, 3)
        x = lambda f: 180 + (a - 180) * f
        M.append(C.lock([C.on(x(0.62), e0 + 10, vol * 0.6), C.on(x(0.86), e0 - 6, vol), C.on(a, e0 - 24, vol * 0.85), C.on(x(0.98), max(e0 - 44, -40), max(0.006, vol * 0.42)), C.on(x(0.94), max(e0 - 54, -45), 0.004)], r * random.uniform(0.9, 1.1), 6, 0.45, r0=0.35, tip=0.03, full=0.55))
for i in range(8):  # o lado direito, curto, penteado para trás a partir da risca
    a = -50 - 7 * i
    M.append(C.lock([C.on(a + 8, 54, 0.01), C.on(a - 2, 36, 0.016), C.on(a - 10, 18, 0.013), C.on(a - 18, max(low(a - 18), 4) - 3, 0.007)], 0.0165, 6, 0.42, r0=0.6, tip=0.04, full=0.6))
random.shuffle(M)
for i, t_ in enumerate(('#4d392b', '#5f4734', '#3f2d21')):  # três tons misturados: os fios se separam no jogo
    C.cabelo(M[i::3], t_, nome=f'cabelo{i}', raiz=CAB_R, forte=1.2)

# ================================================================ BARBA cheia, bem aparada
C.barba('#36261b', comp=0.036, vol=0.011, bigode='#3d2b1f', r=0.0115, passo=6, tons=lambda a: random.choice(('#36261b', '#432f22', '#2c1f17')))
C.fim(OUT, {'shirt': 7000, 'coat': 9000, 'camisa': 700})
