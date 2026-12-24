"""
AGUIAR — public/models/aguiar.glb (os Mascarados de Santo Berço; o Mutilador Noturno)
REFEITO na v7.16 pelas artes da wiki, sobre corpo_lib.py. O que as artes mostram:
  · forte e bronzeado; cabelo preto ONDULADO: assentado no alto, orelha à mostra, franja em pontinhas e o mullet só na nuca;
  · camiseta creme justa de gola funda (sem botão), manga dobrada curta;
  · colete vermelho ABERTO até o quadril, com a gola grande em farrapos deitada sobre os ombros;
  · duas correias cruzadas no peito, presas com fivela na faixa larga de couro; as alças soltas fazem voltas no quadril;
  · UMA correia com fivela no bíceps e uma no punho; jeans escuro justo, joelho puído; tênis creme e vermelho com espora;
  · mochila verde-azulada de tampa marrom com o cabo do machado atravessado.
A máscara do Mutilador é prop_maskOn (a skin e o especial ligam); o machado é do jogo.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'aguiar.glb'
random.seed(4242)
CREME, CREME_D, VER, VER_D, COURO, COURO_D, JEANS, OURO, ACO, PELE = '#c6b898', '#a39674', '#8e2a24', '#5a1613', '#563a28', '#33231a', '#363d3c', '#cf9c36', '#a4a9ae', '#a06a46'
C = Corpo('aguiar', (1.04, 1.1, 1.0), PELE, CREME,
          [(0.0, 0.152, 0.116), (0.07, 0.145, 0.112), (0.17, 0.148, 0.112), (0.3, 0.176, 0.128), (0.4, 0.202, 0.14), (0.48, 0.204, 0.134), (0.56, 0.152, 0.108), (0.605, 0.092, 0.082), (0.62, 0.083, 0.076)],
          arm_r=(0.064, 0.053, 0.042), leg_r=(0.09, 0.073, 0.056), head_r=(0.136, 0.146, 0.158), peito=0.015, neck_r=0.064,
          mats=lambda: {'arm': material('arms_aguiar', '#ffffff', 0.8), 'mascara': material('mask_mutilador', '#ffffff', 0.6)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P


def gola_z(a):  # a gola funda: até o alto do peito na frente, rente ao pescoço atrás
    return 0.6 - 0.105 * max(0.0, math.cos(a)) ** 2.2


def camiseta(p):
    x, y, z = p.x / H, p.y / H, (p.z - hz) / H
    if z > gola_z(math.atan2(x, -y)):
        return lin(PELE)
    c = lin('#cdbf9f')
    if y < 0:  # o pano justo marca o peitoral e o abdome
        f = 0.34 * math.exp(-((z - 0.375 - 0.9 * (abs(x) - 0.07) ** 2 * 4) / 0.011) ** 2) * smoothstep(0.012, 0.03, abs(x)) * (1 - smoothstep(0.12, 0.15, abs(x)))
        f += 0.24 * math.exp(-(x / 0.007) ** 2) * (1 - smoothstep(0.46, 0.5, z))
        for zz in (0.31, 0.25):
            f += 0.2 * math.exp(-((z - zz) / 0.008) ** 2) * (1 - smoothstep(0.06, 0.085, abs(x)))
        c = c * (1 - min(0.5, f))
    return c


C.pinta(C.shirt, camiseta, 1.1)

# ================================================================ JEANS rasgado, TÊNIS vermelho com esporas
C.calca(JEANS, r=(0.104, 0.098, 0.08, 0.071), quadril=(0.182, 0.138, 0.112), barra=0.9, embola=1.5, dobras=1.15)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    k, f = sk['k' + side], sk['foot' + side]
    C.rasgo('joelho' + side, T, s * 0.08, (k.z - hz) / H + 0.012, 0.85, 0.05, (k.x, k.y), '#7a5038', '#8b9698', wf, seed=2 + s)
C.calcado('#b7a88c', VER, cano=0.05, biqueira=VER, cadarco=COURO_D, r_cano=0.056, boca=VER, larg=1.06)
for side in ('L', 'R'):  # as ESPORAS: aro no calcanhar e a estrela
    f = sk['foot' + side]
    wf = lambda p, r='k' + side: auto_weights(sk, p, r)
    y0 = f.y + 0.03 * H
    aro = [Vector((f.x + math.sin(a) * 0.056 * H, y0 + math.cos(a) * 0.056 * H, f.z + 0.03 * H)) for a in [-1.7 + 3.4 * i / 12 for i in range(13)]]
    c = Vector((f.x, y0 + 0.098 * H, f.z + 0.034 * H))
    C.vc('espora' + side, merge(rod(aro, 0.0062 * H, 6), rod([Vector((f.x, y0 + 0.055 * H, f.z + 0.03 * H)), c], 0.0055 * H, 6), *[cone(tuple(c), tuple(c + Vector((0, math.cos(q), math.sin(q))) * 0.03 * H), 0.0068 * H, 4) for q in [i / 8 * TAU for i in range(8)]]), VER, 'metal', wf)
    C.anel_osso('espT' + side, side, 0.955, 0.06, 0.009, COURO_D, 'leg')

# ================================================================ CAMISETA creme justa: gola funda, manga curta dobrada
T0 = arvores(C.shirt)
C.vc('golaC', rod([C.sup(T0, a, gola_z(a), 0.002) for a in [q / 40 * TAU for q in range(41)]], 0.0062 * H, 7, caps=False), CREME_D, 'pano', C.WC)
for side in ('L', 'R'):
    C.manga(side, '#b3a585', ate=0.235, r=(0.086, 0.086, 0.081, 0.081), dobras=0.9, target=1500, ombro=0.006, punho='#9f9173')

# ================================================================ COLETE vermelho aberto até o quadril e a GOLA grande
vao = lambda z: lk(z, [(-0.1, 0.8), (0.1, 0.78), (0.3, 0.7), (0.45, 0.72), (0.6, 0.95)])
C.solta('colete', VER, [(0.6, 0.128, 0.105), (0.54, 0.178, 0.126), (0.46, 0.22, 0.15), (0.36, 0.212, 0.152), (0.2, 0.196, 0.15), (0.06, 0.206, 0.162), (-0.1, 0.226, 0.184)], vao=vao, dobra=0.01, nd=7, rasga=0.02, dente=0.13, thick=0.014, wf=C.WC, n=96, m=26, forte=1.3, fim=lambda a: -0.085 + 0.012 * math.sin(a * 3))
TCo = arvores(C.part('colete'))
for q in (1, -1):  # a costura da beirada
    C.fita(f'viva{q}', [C.sup(TCo, q * (vao(z) + 0.06), z, 0.004) for z in (0.5, 0.4, 0.3, 0.2, 0.1, 0.0, -0.06)], 0.009, VER_D, 'pano')
# a gola DEITA nos ombros: cada ponto cai de cima sobre a roupa; a borda é rasgada em pontas compridas
TG = arvores(C.shirt, C.part('mangaL'), C.part('mangaR'), C.part('colete'))


def pousa(x, y, off, chao):
    hs = [h for h in (T.ray_cast(C.P(x, y, 0.95), -UP) for T in TG) if h[0] is not None]
    z = max([(h[0].z - hz) / H for h in hs], default=chao)
    return C.P(x, y, max(z, chao) + off)


rnd = random.Random(12)
dentes = [rnd.random() for _ in range(80)]
GN, GM = 110, 11
g = []
for i in range(GM + 1):
    t = i / GM
    r = []
    for j in range(GN + 1):
        a = 0.6 + (TAU - 1.2) * j / GN
        q = j / 2.5
        k, f = int(q), q % 1
        pico = (f / 0.4 if f < 0.4 else (1 - f) / 0.6) * (0.3 + 0.7 * dentes[k % 80])
        u = t * (1 - 0.36 * t ** 2 * (1 - pico))
        sx, cy = math.sin(a), -math.cos(a)
        ex = 0.094 + u * (0.262 if cy < 0 else 0.25)
        ey = 0.088 + u * (0.085 if cy < 0 else 0.1)
        x, y = sx * ex, cy * ey
        p = pousa(x, y, 0.014, 0.4 if cy < 0 else 0.47)
        p.z += H * 0.03 * (1 - smoothstep(0.0, 0.3, t)) * (0.5 + 0.5 * cy)  # em pé na nuca
        r.append(p)
    g.append(r)
for _ in range(3):  # assenta: o pano não copia cada degrau do ombro
    z_ = [[p.z for p in r] for r in g]
    for i in range(1, GM + 1):
        for j in range(1, GN):
            viz = [z_[i - 1][j], z_[min(GM, i + 1)][j], z_[i][j - 1], z_[i][j + 1]]
            g[i][j].z = max(z_[i][j], sum(viz) / 4)
C.b.add('golaV', shell_grid(g, 0.012 * H), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(C.part('golaV'), '#a23a34', 1.3, 0.1)

# ================================================================ COUROS: correias cruzadas, a faixa larga, as alças soltas


def fivela(nome, c, a, w, h, wf, incl=0.0):
    q = [(-w, -h), (w, -h), (w, h), (-w, h), (-w, -h)]
    ci, si = math.cos(incl), math.sin(incl)
    q = [((x * ci - z * si) * H, 0, (x * si + z * ci) * H) for x, z in q]
    C.vc(nome, gira(merge(rod([Vector(p) for p in q], 0.0042 * H, 5), rod([Vector((0, -0.003 * H, -h * H)), Vector((0, -0.003 * H, h * H))], 0.003 * H, 5)), a, c), OURO, 'metal', wf)


for q in (1, -1):
    o_ = 0.009 if q > 0 else 0.016
    C.fita(f'cruz{q}', [C.sup(T0, q * a, z, o_) for a, z in ((0.92, 0.575), (0.66, 0.52), (0.3, 0.44), (-0.06, 0.36), (-0.34, 0.27), (-0.46, 0.17))], 0.0185, COURO, wf=C.WC)
TC = arvores(C.shirt, C.quadril)
C.cinto('cinta', 0.105, 0.082, COURO, objs=TC, off=0.009)
TB = arvores(C.part('cinta'))
for i, z in enumerate((0.165, 0.128, 0.088, 0.05)):  # as voltas da faixa
    C.vc(f'cintaV{i}', rod([C.sup(TB, q / 40 * TAU, z + 0.004 * math.sin(q * 0.5 + i), 0.0005) for q in range(41)], 0.0048 * H, 6, caps=False), COURO_D, 'couro', C.WT)
for q in (1, -1):
    fivela(f'fivC{q}', C.sup(TB, -q * 0.46, 0.165, 0.01), -q * 0.46, 0.019, 0.013, C.WT)
    fivela(f'fivB{q}', C.sup(TB, q * 0.52, 0.11, 0.01), q * 0.52, 0.014, 0.012, C.WT)
    # a alça solta: sai da faixa, faz a volta pelo quadril e sobe atrás, por fora do colete
    C.fita(f'volta{q}', [C.sup(TB, q * 0.42, 0.1, 0.012), C.P(q * 0.1, -0.168, 0.0), C.P(q * 0.15, -0.178, -0.1), C.P(q * 0.225, -0.115, -0.165), C.P(q * 0.255, 0.0, -0.16), C.P(q * 0.25, 0.08, -0.08), C.P(q * 0.225, 0.1, 0.02)], 0.0115, COURO, wf=C.WS, nf=outward((0, 0)))
for side in ('L', 'R'):  # UMA correia com fivela no bíceps e uma no punho, com a ponta sobrando
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    for nome, t, r, w in (('bic', 0.33, 0.087, 0.021), ('pul', 0.87, 0.06, 0.03)):
        C.anel_osso(nome + side, side, t, r, w, COURO, fl=0.3)
        c = s_.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
        a = sx * 0.45
        fivela(f'{nome}F{side}', c + D(a) * (r + 0.009) * H, a, 0.017, w * 0.85, wf)
        a2 = sx * 1.15
        C.vc(f'{nome}P{side}', rod([c + D(a2 - sx * 0.5) * (r + 0.005) * H, c + D(a2) * (r + 0.012) * H, c + D(a2 + sx * 0.25) * (r + 0.045) * H], [w * 0.62 * H, w * 0.6 * H, w * 0.42 * H], 6, flat=(outward((c.x, c.y)), 0.3)), COURO, 'couro', wf)

# ================================================================ MOCHILA verde-azulada, tampa marrom, o cabo do machado
G = C.mochila('moch', '#34494a', '#5e4632', z=0.33, w=0.27, h=0.34, d=0.13, debrum=COURO, objs=arvores(C.shirt, C.part('colete')), frente=False, alca=COURO)
C.tira_peca('mochA1', 'mochA-1')
TA = arvores(C.shirt, C.part('colete'))
for q in (1, -1):  # a alça: sai de baixo da gola, desce pela frente da axila e volta para a mochila
    C.fita(f'alcaM{q}', [C.sup(TA, q * a, z, 0.013) for a, z in ((0.98, 0.53), (1.0, 0.48), (1.04, 0.42), (1.12, 0.36), (1.26, 0.3), (1.5, 0.25), (1.8, 0.22), (2.15, 0.21), (2.5, 0.21))], 0.0165, COURO, nf=outward((0, 0)))
C.vc('bolsoM', gira(C.bloco(0.25, 0.07, 0.12), math.pi, G(0, -0.085, -0.105)), '#34494a', 'couro', C.WC, var=0.16)
C.vc('bolsoMD', gira(C.bloco(0.256, 0.076, 0.022), math.pi, G(0, -0.085, -0.045)), COURO, 'couro', C.WC)
C.vc('cabo', rod([G(0.035, -0.105, -0.1), G(0.01, -0.1, 0.08), G(-0.03, -0.075, 0.24), G(-0.065, -0.055, 0.37)], [0.0165 * H, 0.0165 * H, 0.017 * H, 0.019 * H], 9), '#7a5a40', 'couro', C.WC, var=0.2)
C.vc('caboT', merge(*[rod([G(-0.06 + x0, -0.075, zz), G(x0, -0.128, zz), G(0.06 + x0, -0.075, zz)], 0.011 * H, 6) for x0, zz in ((0.0, 0.11), (0.03, -0.03))]), COURO_D, 'couro', C.WC)

# ================================================================ CABELO preto ondulado: assentado no alto, mullet só na nuca
C.hair_tools((6, 66))
lado = lambda a: abs((a + 180) % 360 - 180)
low = lambda a: lk(lado(a), [(0, 47), (30, 43), (52, 31), (68, 13), (80, 9), (100, 9), (114, -12), (135, -36), (180, -44)])
C.calota(low, '#141113', 0.024)
CLARO, MEIO, FUNDO = lin('#3a3335'), lin('#231e20'), lin('#100e0f')
M, tons = [], []


def junta(part, tom):
    M.append(part)
    tons.extend([tom] * len(part[0]))


def onda(a, el, t0, t1, r, base, amp, voltas, fase, solta, tom):
    """mecha ONDULADA: do alto até (a, el) rente ao crânio, serpenteando, com a ponta enrolando para fora"""
    n = 13
    ps = []
    for k in range(n + 1):
        u = k / n
        d = C.pole.slerp(C.dir(a, el), t0 + (t1 - t0) * u).normalized()
        sd = d.cross(C.pole).normalized()
        w = math.sin(fase + u * voltas * TAU)
        d = (d + sd * amp * w * (0.35 + 0.65 * u)).normalized()
        ps.append(C.at(d, base + 0.006 * math.cos(fase + u * voltas * TAU) + solta * u ** 4))
    junta(rod(ps, [r * lk(k / n, [(0, 0.5), (0.25, 1.0), (0.7, 0.85), (1, 0.06)]) * H for k in range(n + 1)], 5, flat=(C.fan, 0.6)), tom)


for n, t0, t1, base, r, solta in ((44, 0.5, 1.03, 0.013, 0.0155, 0.022), (40, 0.32, 0.86, 0.022, 0.0155, 0.018), (32, 0.16, 0.66, 0.029, 0.0155, 0.016), (22, 0.03, 0.46, 0.033, 0.015, 0.014)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.35, 0.35)) / n
        onda(a, low(a) + random.uniform(-4, 4), t0 + random.uniform(-0.04, 0.04), t1 + random.uniform(-0.09, 0.04), r * random.uniform(0.8, 1.2), base, 0.05, random.uniform(1.0, 1.6), random.random() * TAU, solta * random.uniform(0.2, 1.6), random.uniform(-1, 1))
for a in (-46, -33, -19, -6, 9, 23, 38, 50):  # a franja: pontinhas enroladas na testa
    onda(a + random.uniform(-3, 3), low(a) - random.uniform(4, 10), 0.6, 1.05, 0.0105, 0.022, 0.07, 1.2, random.random() * TAU, 0.012, 0.6)
for q in (1, -1):  # o cacho comprido na frente da orelha
    for da, fim_, r in ((66, -24, 0.0115), (72, -14, 0.0105), (60, 2, 0.0105)):
        ps = [C.on(q * (da + 5 * math.sin(i * 1.15 + da)), 24 + (fim_ - 24) * i / 9, 0.017 + 0.005 * math.cos(i * 1.15)) for i in range(10)]
        junta(rod(ps, [r * lk(i / 9, [(0, 0.6), (0.3, 1), (0.7, 0.85), (1, 0.08)]) * H for i in range(10)], 5, flat=(C.fan, 0.65)), 0.3)
for fila, (el, comp, nn) in enumerate(((2, 0.15, 13), (-14, 0.15, 14), (-28, 0.135, 13), (-40, 0.115, 11))):  # o MULLET: desce atrás da orelha até a gola
    for k in range(nn):
        a = 108 + 144 * (k + random.uniform(-0.3, 0.3) + 0.5 * (fila % 2)) / (nn - 0.5)
        if lado(a) < 108:
            continue
        p0 = C.on(a, el, 0.016)
        d0 = Vector((math.sin(a * D2R), -math.cos(a * D2R), 0))
        sd = Vector((-d0.y, d0.x, 0))
        L, fase, v = comp * random.uniform(0.8, 1.2), random.random() * TAU, random.uniform(1.0, 1.6)
        ps = []
        for i in range(13):
            u = i / 12
            w = fase + u * v * TAU
            ps.append(p0 - UP * L * H * u + d0 * H * (0.012 * math.sin(math.pi * u) - 0.02 * u * (1 - u) * 2 + 0.035 * u ** 4) + sd * 0.0125 * H * math.sin(w) + d0 * 0.006 * H * math.cos(w))
        junta(rod(ps, [0.0165 * random.uniform(0.85, 1.15) * lk(i / 12, [(0, 0.55), (0.25, 1), (0.7, 0.85), (1, 0.06)]) * H for i in range(13)], 5, flat=(C.fan, 0.62)), random.uniform(-1, 1))
o = C.b.add('cabelo', merge(*M), m['pelo'], region='head', subdiv=0)
from mathutils.kdtree import KDTree
VM = [q for part in M for q in part[0]]
kd = KDTree(len(VM))
for i, q in enumerate(VM):
    kd.insert(q, i)
kd.balance()
ca = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for v in o.data.vertices:
    tom = tons[kd.find(v.co)[1]]
    c_ = MEIO.lerp(CLARO, max(0, tom)) if tom > 0 else MEIO.lerp(FUNDO, -tom)
    ca.data[v.index].color = (c_[0], c_[1], c_[2], 1)
C.vc('brinco', rod([C.on(-94, -21, 0.01) + Vector((0, math.cos(q) * 0.009 * H, math.sin(q) * 0.011 * H)) for q in [i / 10 * TAU for i in range(11)]], 0.0028 * H, 5), OURO, 'metal', region='head')

# ================================================================ MÁSCARA do Mutilador (prop)
shell = ellipsoid((hc.x, hc.y - 0.016, hc.z - 0.01), (0.152 * H, 0.16 * H, 0.172 * H), 22, 16, theta_max=math.pi * 0.86, phi=(0.29, 0.71))


def mask_relief(p):
    brow = math.exp(-((p.z - (hc.z + 0.05)) ** 2) / 0.0005) * 0.014
    nose = math.exp(-(p.x ** 2) / 0.0007 - ((p.z - (hc.z - 0.02)) ** 2) / 0.0028) * 0.028
    chin = math.exp(-(p.x ** 2) / 0.004 - ((p.z - (hc.z - 0.13)) ** 2) / 0.002) * 0.012
    return Vector((p.x, p.y - brow - nose - chin, p.z))


b.add('prop_maskOn', xform(shell, mask_relief), m['mascara'], region='head', subdiv=1)
C.fim(OUT)
