"""
DALMO MAGNO, "O COLOSSO" — public/models/dalmo.glb (Hexatombe / Natal Macabro)
REFEITO na v7.16 pelas artes da wiki ("Arte de Dalmo em Combate", frente e costas), sobre corpo_lib.py:
  · enorme e PESADO: ombros caídos e redondos, peito e barriga grandes, braço grosso; 1,85 m, pele escura com cicatrizes;
  · dreads finos e soltos repartidos no alto: caem dos lados até a maçã do rosto, a testa aparece; atrás até a nuca;
  · camisa social grafite justa na barriga, gola grande e pontuda, botões claros, as duas pontas da fralda na frente;
  · cargo verde-musgo larga, franzida em cima do coturno, joelho puído; faixa cinza embaixo do joelho esquerdo;
  · coturno marrom de cadarço com a biqueira escura;
  · braçadeiras: faixas de pano, correias com fivela, placa de cobre com espinhos por fora e o aro dourado; luva de couro;
  · o pingente de axolote rosa (a filha, Manu).
  COLOSSO (prop_colosso, a Transformação): as peças são as de antes. Somem nele: prop_shirt e prop_laces (as braçadeiras).
  O ESCAFANDRO é montado em código (src/models/props.js → colossoHelmet).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *
import lib

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'dalmo.glb'
random.seed(1979)  # Aracaju
PELE, GRAF, GRAF_D, MUSGO, FAIXA, COURO, COURO_D, COBRE, OURO, ACO = '#5a3a2a', '#303136', '#1d1e22', '#36422c', '#9a8d78', '#4a3425', '#2a1d15', '#9c5a34', '#b88a42', '#b4b6ba'

# o TRONCO: (z acima do quadril, meia largura, profundidade da FRENTE, das COSTAS), antes da escala do Builder
TT = [(-0.16, 0.14, 0.1, 0.1), (-0.05, 0.196, 0.165, 0.13), (0.04, 0.244, 0.246, 0.15), (0.14, 0.262, 0.27, 0.154), (0.24, 0.26, 0.254, 0.155), (0.33, 0.25, 0.22, 0.158),
      (0.42, 0.25, 0.204, 0.162), (0.5, 0.246, 0.182, 0.164), (0.56, 0.24, 0.152, 0.158), (0.6, 0.226, 0.138, 0.15), (0.64, 0.184, 0.122, 0.138), (0.675, 0.143, 0.108, 0.122), (0.71, 0.115, 0.096, 0.106), (0.745, 0.098, 0.084, 0.094)]
KX, KY = 1.15, 1.2
C = Corpo('dalmo', (1.17, 1.3, 1.03), PELE, None, [(z, w * KX, (f + k_) / 2 * KY) for z, w, f, k_ in TT], nu=True,
          arm_r=(0.08, 0.074, 0.06), leg_r=(0.1, 0.085, 0.066), head_r=(0.13, 0.138, 0.146), neck_r=0.098, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'luva': material('glove_dalmo', '#33241b', 0.75), 'tronco': material('skin_torso_dalmo', '#ffffff', 0.75), 'pink': material('axolotl_pink', '#ff8ab8', 0.5)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
assert abs(b.k_tx - KX) < 0.02 and abs(b.k_ty - KY) < 0.02, (b.k_tx, b.k_ty)
top = 1.55 * H


def lerp_table(tab, x):
    if x <= tab[0][0]:
        return tab[0][1:]
    for a, c in zip(tab, tab[1:]):
        if x <= c[0]:
            t = (x - a[0]) / (c[0] - a[0])
            return tuple(p + (q - p) * t for p, q in zip(a[1:], c[1:]))
    return tab[-1][1:]


def tp(a, z, extra=0.0):
    """ponto na superfície do tronco em medidas FINAIS (a = 0 na frente)"""
    w, f, bk = lerp_table(TT, z)
    c = math.cos(a)
    return P(math.sin(a) * (w * KX + extra), -c * ((f if c > 0 else bk) * KY + extra), z)


for v in C.shirt.data.vertices:  # o tronco nu: a barriga vai para a frente, as costas ficam retas
    w, f, bk = lerp_table(TT, (v.co.z - hz) / H)
    v.co.y *= (f if v.co.y < 0 else bk) / ((f + bk) / 2)
C.shirt.data.materials.clear(); C.shirt.data.materials.append(m['tronco'])

# ================================================================ CAMISA social grafite (prop_shirt: some no Colosso)


def barra_c(a):  # curta no meio e atrás; as duas pontas da fralda caem na frente
    d = abs(math.atan2(math.sin(a), math.cos(a)))
    return -0.015 - 0.145 * max(0.0, 1 - abs(d - 0.62) / 0.4) - 0.02 * smoothstep(1.6, 2.6, d)


rows = []
for i in range(31):
    t = i / 30
    r = []
    for j in range(73):
        a = j / 72 * TAU
        z = 0.69 + (barra_c(a) - 0.69) * t
        g = max(0.0, 1 - abs(math.atan2(math.sin(a), math.cos(a))) / 0.24) * smoothstep(0.58, 0.68, z)  # o botão de cima aberto
        z -= 0.05 * g
        pu = math.exp(-((z - 0.02) / 0.05) ** 2)                                      # o pano sobra em cima do cinto
        ex = 0.015 + 0.012 * pu + 0.0045 * math.sin(a * 11 + 2.5 * n3((math.sin(a) * 2, math.cos(a) * 2, z * 5), 1.5)) * (0.35 + pu)
        ex -= 0.013 * math.exp(-((z - 0.335 + 0.03 * math.cos(a * 2)) / 0.018) ** 2) * max(0.0, math.cos(a))  # o vinco embaixo do peito
        ex += 0.05 * smoothstep(0.0, -0.15, z)                                       # a ponta abre
        r.append(tp(a, max(z, -0.15), ex) + UP * (z - max(z, -0.15)) * H)
    rows.append(r)
C.vc('prop_shirt_body', shell_grid(rows, 0.01 * H), GRAF, 'pano', C.WC, forte=1.5)
C.vc('prop_shirt_placket', rod([tp(0.045, z, 0.0175) for z in [0.58 - 0.6 * q / 14 for q in range(15)]], 0.0042 * H, 5), GRAF_D, 'pano', C.WC)
C.vc('prop_shirt_buttons', merge(*[ellipsoid(tuple(tp(0, z, 0.018)), (0.0095 * H, 0.0055 * H, 0.0095 * H), 9, 6) for z in (0.56, 0.47, 0.38, 0.285, 0.185, 0.085)]), '#b9b6ae', 'metal', C.WC)
for q in (1, -1):  # a gola: sobe em volta do pescoço e dobra em duas pontas compridas
    g = []
    for i in range(6):
        v_ = i / 5
        r = []
        for j in range(19):
            u = j / 18
            a = q * (math.pi - u * (math.pi - 0.2))
            comp = 0.045 + 0.075 * smoothstep(0.72, 0.97, u) - 0.05 * smoothstep(0.985, 1.0, u)
            z = 0.71 - 0.062 * smoothstep(0.6, 1.0, u) - comp * v_
            r.append(tp(a + q * 0.24 * smoothstep(0.7, 1.0, u) * v_, z, 0.022 + 0.012 * math.sin(v_ * math.pi)))
        g.append(r)
    C.vc(f'prop_shirt_gola{q}', shell_grid(g if q < 0 else [r[::-1] for r in g], 0.009 * H), '#35363b', 'pano', C.WC, forte=1.2)
b.group('prop_shirt')
for side in ('L', 'R'):  # as mangas ficam no Colosso (a camisa aberta da arte)
    C.manga(side, GRAF, ate=0.54, r=(0.1, 0.122, 0.112, 0.108), dobras=1.3, target=2600, ombro=0.04, junta=0.075)

# ================================================================ CARGO verde larga franzida e COTURNO
C.calca(MUSGO, r=(0.142, 0.136, 0.124, 0.128), quadril=(0.258, 0.208, 0.165), barra=0.36, embola=1.7, dobras=1.35, target=3200)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    k, f = sk['k' + side], sk['foot' + side]
    C.rasgo('joelho' + side, T, 0.0, (k.z - hz) / H + 0.02, 0.8, 0.055, (k.x, k.y), PELE, '#a8a48e', wf, seed=3 + s)
    C.vc('bolsoCg' + side, gira(C.bloco(0.1, 0.026, 0.12), s * math.pi / 2, C.sup(T, s * math.pi / 2, -0.23, 0.01, (sk['l' + side].x, sk['l' + side].y))), MUSGO, 'pano', wf, var=0.14)
    if side == 'L':  # a faixa embaixo do joelho
        for j, t in enumerate((0.1, 0.16, 0.215)):
            q = k.lerp(f, t)
            C.vc(f'faixaJ{j}', rod([C.sup(T, i / 24 * TAU, (q.z - hz) / H + 0.006 * math.sin(i / 24 * TAU + j), 0.006, (k.x, k.y)) for i in range(25)], 0.017 * H, 6, caps=False, flat=(outward((k.x, k.y)), 0.45)), FAIXA, 'pano', wf, var=0.14)
C.calcado('#54412f', '#2c211a', cano=0.24, biqueira='#2b2520', cadarco='#14110f', larg=1.32, r_cano=0.086, boca='#3a2c20', alto_sola=0.034)

# ================================================================ BRAÇADEIRAS (prop_laces: o Colosso troca pelas manoplas)
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    at = lambda t: e.lerp(h, t)
    aro = lambda t, r, inc=0.0, n=24: [at(t) + D(i / n * TAU) * r * H + UP * inc * H * math.sin(i / n * TAU) for i in range(n + 1)]
    fl = (outward((e.x, e.y)), 0.4)
    for j, (t, r) in enumerate(((0.2, 0.112), (0.29, 0.111), (0.38, 0.109))):  # as faixas de pano
        C.vc(f'prop_laces_f{side}{j}', rod(aro(t, r, 0.005 * (-1) ** j), 0.021 * H, 6, caps=False, flat=fl), FAIXA, 'pano', wf, var=0.14)
    C.vc('prop_laces_c' + side, rod([at(t) for t in (0.42, 0.45, 0.6, 0.76, 0.79)], [r * H for r in (0.09, 0.108, 0.106, 0.1, 0.085)], 20), COURO, 'couro', wf, var=0.16)
    for j, t in enumerate((0.5, 0.62)):
        C.vc(f'prop_laces_k{side}{j}', rod(aro(t, 0.109), 0.0125 * H, 6, caps=False, flat=fl), COURO_D, 'couro', wf)
        a = sx * 0.35
        c = at(t) + D(a) * 0.119 * H
        C.vc(f'prop_laces_fv{side}{j}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.018, -0.014), (0.018, -0.014), (0.018, 0.014), (-0.018, 0.014), (-0.018, -0.014))], 0.0042 * H, 5), a, c), ACO, 'metal', wf)
    a0 = sx * 1.35  # a PLACA de cobre por fora, mais alta que o cotovelo
    g = [[at(t) + D(a0 + (u - 0.5) * 1.35) * (0.122 + 0.016 * (1 - v)) * H for u in [q / 6 for q in range(7)]] for v, t in [(q / 4, 0.1 + 0.62 * q / 4) for q in range(5)]]
    C.vc('prop_laces_p' + side, shell_grid(g[::-1], 0.016 * H), COBRE, 'metal', wf, var=0.3, forte=1.0)
    C.vc('prop_laces_pr' + side, rod([at(0.42) + D(a0 + (u - 0.5) * 1.35) * 0.136 * H for u in [q / 6 for q in range(7)]], 0.0055 * H, 5), '#6a3a22', 'metal', wf)
    C.vc('prop_laces_o' + side, rod([at(t) for t in (0.78, 0.8, 0.91, 0.93)], [r * H for r in (0.09, 0.106, 0.1, 0.084)], 22), OURO, 'metal', wf, var=0.2)
    esp = [(at(0.2) + D(a0 + d) * 0.138 * H, a0 + d, 0.058, 0.0125) for d in (-0.32, 0.32)] + [(at(0.33) + D(a0) * 0.136 * H, a0, 0.05, 0.0115)] + [(at(0.855) + D(q / 9 * TAU) * 0.1 * H, q / 9 * TAU, 0.03, 0.0085) for q in range(9)]
    C.vc('prop_laces_e' + side, merge(*[cone(tuple(p), tuple(p + (D(a) + UP * 0.12) * ln * H), r * H, 7) for p, a, ln, r in esp]), ACO, 'metal', wf)
b.group('prop_laces')
w0 = sk['eL'].lerp(sk['handL'], 0.97)  # o axolote da Manu, pendurado no pulso esquerdo
pc = w0 + D(0.75) * 0.088 * H - UP * 0.02 * H
b.add('axolotl_charm', merge(ellipsoid(tuple(pc), (0.014 * H, 0.012 * H, 0.021 * H), 9, 7), *[ellipsoid(tuple(pc + Vector((s_ * 0.0155 * H, 0, dz * H))), (0.008 * H, 0.0035 * H, 0.0035 * H), 5, 4) for s_ in (-1, 1) for dz in (0.006, 0.013)]), m['pink'], region='eL', subdiv=0)

# ================================================================ DREADS repartidos no alto, finos e de comprimentos diferentes
C.hair_tools((14, 74))
lado = lambda a: abs((a + 180) % 360 - 180)
low = lambda a: lk(lado(a), [(0, 50), (28, 46), (52, 32), (70, 14), (92, 6), (112, -10), (140, -26), (180, -32)])
C.calota(low, '#0f0c0d', 0.012)
fios, tons = [], []


def dread(a, t0, el, cai, r, base, abre, tom):
    """nasce na risca, acompanha o crânio até (a, el) e daí cai solto, com a ponta abrindo para fora"""
    ps = [C.at(C.pole.slerp(C.dir(a, el), t0 + (1 - t0) * k / 5), base + 0.006 * math.sin(k * 1.3 + a)) for k in range(6)]
    d0 = Vector((math.sin(a * D2R), -math.cos(a * D2R), 0))
    sd = Vector((-d0.y, d0.x, 0)) * random.uniform(-0.022, 0.022)
    for k in range(1, 5):
        u = k / 4
        ps.append(ps[5] - UP * cai * u * H + d0 * (0.012 * u + abre * u ** 2) * H + sd * u ** 1.5 * H)
    part = C.dread(ps, r, m=15, seg=6, tip=0.55, nos=0.13)
    fios.append(part); tons.extend([tom] * len(part[0]))


for n, t0, base in ((50, 0.45, 0.006), (42, 0.24, 0.013), (30, 0.06, 0.02)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.3, 0.3)) / n
        d = lado(a)
        if d < (24 if base < 0.018 else 15):
            continue  # a risca: a testa aparece
        cai = lk(d, [(0, 0.05), (25, 0.1), (48, 0.115), (80, 0.075), (110, 0.07), (180, 0.075)]) * random.uniform(0.25, 1.25)
        dread(a, t0, lk(d, [(0, 44), (30, 38), (60, 24), (90, 12), (130, 0), (180, -6)]) + random.uniform(-4, 4), cai, 0.0094 * random.uniform(0.85, 1.15), base, random.uniform(-0.012, 0.012), random.uniform(0, 1))
o = b.add('dreads', merge(*fios), m['pelo'], region='head', subdiv=0)
C.pinta(o, lambda p: lin('#120e10').lerp(lin('#2b2120'), 0.5 + 0.5 * n3(p, 40)), 1.0)


# ---------------------------------------------------------------- utilidades e materiais das peças do Colosso (as de antes)
def grid(fn, nu, nv, flip=False):
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            verts.append(tuple(fn(i / nu, j / nv)))
            uvs.append((i / nu, 1 - j / nv))
    row = nu + 1
    for j in range(nv):
        for i in range(nu):
            a = j * row + i
            f = (a, a + 1, a + 1 + row, a + row)
            faces.append(tuple(reversed(f)) if flip else f)
    return verts, faces, uvs


def torso_pt(a, z, out=1.0, extra=0.0):
    """ponto na superfície do tronco ANTES da escala do Builder (region='torso' escala depois)"""
    w, f, bk = lerp_table(TT, z)
    c = math.cos(a)
    return Vector((math.sin(a) * (w + extra) * out * H, -c * ((f if c > 0 else bk) + extra) * out * H, hz + z * H))


def spikes_on(pts_normals, ln=0.035, r=0.012):
    return [cone(tuple(p), tuple(p + n * ln * H), r * H, 5) for p, n in pts_normals]


def fora_(p):
    v = Vector((p.x, p.y, 0))
    return v.normalized() if v.length > 1e-6 else Vector((0, 1, 0))


copper = material('copper_colosso', '#b0602e', 0.4, metal=0.7)
brass = material('brass_colosso', '#c89a48', 0.35, metal=0.8)
spike = material('spike_steel', '#c8c8cc', 0.3, metal=0.8)
leather = material('leather_colosso', '#4a3020', 0.7)
cloth = material('cloth_colosso', '#c8a868', 0.95)       # pano cru dos retalhos
hose = material('hose_red', '#8a2a24', 0.6)
iron = material('iron_colosso', '#6c6460', 0.35, metal=0.85)  # o ferro escuro das Manoplas

# ---------------------------------------------------------------- COLOSSO (prop_colosso)
# gola de cobre do escafandro: anel grosso rebitado sobre os ombros, com espinhos na borda
GOR = []
for k in range(33):
    a = k / 32 * TAU
    p = torso_pt(a, 0.565, 1.0, 0.07)
    GOR.append(p + Vector((0, 0, 0.02 * H)))
gor_ring = []
for j, (dz, ex) in enumerate(((0.0, 0.0), (-0.05, 0.035), (-0.1, 0.05))):
    pts = []
    for k in range(33):
        a = k / 32 * TAU
        p = torso_pt(a, 0.58 + dz, 1.0, 0.06 + ex)
        pts.append(p)
    gor_ring.append(pts)
gorget = grid(lambda u, v: gor_ring[0][int(round(u * 32))].lerp(gor_ring[2][int(round(u * 32))], v), 32, 2)
b.add('prop_colosso_gorget', gorget, copper, region='torso', subdiv=0)
rv, sp = [], []
for k in range(0, 32, 2):
    p = gor_ring[1][k]
    rv.append(ellipsoid(tuple(p + fora_(p) * 0.01 * H), (0.012 * H,) * 3, 6, 4))
for k in range(1, 32, 2):
    p = gor_ring[2][k]
    sp.append((p, (fora_(p) + Vector((0, 0, -0.4))).normalized()))
b.add('prop_colosso_gorget_rivets', merge(*rv), brass, region='torso', subdiv=0)
b.add('prop_colosso_gorget_spikes', merge(*spikes_on(sp, 0.04, 0.011)), spike, region='torso', subdiv=0)
# retalhos de pano cru: capa rasgada no ombro esquerdo (cai pelas costas) e tiras na frente
def cape_pt(u, v):
    a = 0.95 + u * 2.25        # da frente do ombro esquerdo, por cima do ombro e do braço, até o meio das costas
    z = 0.6 - v * (0.62 + 0.22 * math.sin(u * 9 + 1) ** 2)
    side = max(0.0, math.sin(a))  # no lado esquerdo a capa passa por fora do braço
    extra = 0.06 + 0.15 * side * smoothstep(0.2, 0.55, z) + 0.05 * v  # remodel: o braço ficou mais fino (antes 0,2)
    p = torso_pt(a, max(z, -0.12), 1.0, extra)
    p.z = hz + z * H
    return p


def cape_w(p):
    w = auto_weights(sk, p, 'torso')
    sh = smoothstep(0.2 * H, 0.42 * H, p.x) * 0.5
    out = {k: v * (1 - sh) for k, v in w.items()}
    out['sL'] = out.get('sL', 0) + sh
    return out


b.add('prop_colosso_cape', grid(cape_pt, 16, 10), cloth, region='torso', weight_fn=cape_w, subdiv=0)
strips = []
for k in range(5):
    a = -0.75 + k * 0.12
    p0 = torso_pt(a, 0.52, 1.0, 0.085)
    ln = random.uniform(0.12, 0.26) * H
    strips.append(grid(lambda u, v, a=a, p0=p0, ln=ln: Vector((p0.x + (u - 0.5) * 0.045 * H * (1 - 0.6 * v), p0.y - 0.004 * H * v, p0.z - v * ln)), 1, 3))
b.add('prop_colosso_rags', merge(*strips), cloth, region='torso', subdiv=0)
# mangueiras vermelhas do escafandro: da gola, pelos ombros, até as costas
hoses = []
for s in (1, -1):
    pts = [torso_pt(s * 0.9, 0.56, 1.0, 0.09), torso_pt(s * 1.6, 0.5, 1.0, 0.13), torso_pt(s * 2.3, 0.35, 1.0, 0.12), torso_pt(s * 2.7, 0.2, 1.0, 0.09)]
    hoses.append(rod(pts, [0.02 * H] * 4, 7))
    for k in range(6):
        p = pts[0].lerp(pts[-1], k / 5)
b.add('prop_colosso_hoses', merge(*hoses), hose, region='torso', subdiv=0)
# arnês de couro com espinhos cruzando o peito e a barriga, e o CINTURÃO redondo de espinhos
straps, ssp = [], []
for (a0, z0), (a1, z1) in (((-1.0, 0.52), (0.9, 0.06)), ((1.0, 0.52), (-0.9, 0.06)), ((-1.3, 0.25), (1.3, 0.25))):
    pts = [torso_pt(a0 + (a1 - a0) * t, z0 + (z1 - z0) * t, 1.0, 0.03) for t in [i / 8 for i in range(9)]]
    straps.append(rod(pts, [0.022 * H] * 9, 6, flat=(fora_, 0.3)))
    for p in pts[1:-1:2]:
        ssp.append((p, fora_(p)))
belt_pts = [torso_pt(k / 24 * TAU, 0.03, 1.0, 0.045) for k in range(25)]
straps.append(rod(belt_pts, [0.05 * H] * 25, 8, flat=(fora_, 0.45)))
for p in belt_pts[:-1]:
    ssp.append((p + fora_(p) * 0.018 * H, fora_(p)))
b.add('prop_colosso_harness', merge(*straps), leather, region='torso', subdiv=0)
b.add('prop_colosso_harness_spikes', merge(*spikes_on(ssp, 0.04, 0.012)), spike, region='torso', subdiv=0)
_fp = torso_pt(0, 0.03, 1.0, 0.085)
b.add('prop_colosso_belt_ring', tube([(0, _fp.y, _fp.z, 0.05 * H, 0.012), (0, _fp.y - 0.006, _fp.z + 0.001 * H, 0.05 * H, 0.012)], 14), brass, region='torso', subdiv=0)
# MANOPLAS: braçadeira de cobre no antebraço com faixas de latão e espinhos; a manopla de metal fechando o punho
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    b.add('prop_colosso_bracer' + side, tube(limb_rings(e.lerp(h, 0.12), e.lerp(h, 0.88), 0.108, 0.096, n=4, bulge=0.04), 16), copper, region='e' + side, subdiv=0)
    bands = [tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.06), 0.114 - t * 0.012, 0.113 - t * 0.012, n=1), 16) for t in (0.18, 0.5, 0.78)]
    b.add('prop_colosso_bracer_bands' + side, merge(*bands), brass, region='e' + side, subdiv=0)
    gsp = []
    for t in (0.3, 0.62):
        c = e.lerp(h, t)
        for ang in (-1.2, 0.0, 1.2, 2.6):
            n = Vector((math.cos(ang) * sx, -math.sin(ang), 0.0)).normalized()
            gsp.append(cone(tuple(c + n * 0.1), tuple(c + n * 0.16), 0.014, 5))
    b.add('prop_colosso_bracer_spikes' + side, merge(*gsp), spike, region='e' + side, subdiv=0)
    # a MANOPLA de metal (wiki: "manoplas com espinhos feitas de metal"): cobre o punho inteiro — casca de ferro,
    # placa de cobre nas costas da mão, barra grossa nos nós dos dedos com 4 espinhos para a frente do soco e o
    # punho rebitado que encaixa na braçadeira
    c = h + Vector((0, 0, -0.04 * H))
    r = 0.09
    out_x = sx  # costas da mão para fora do corpo
    b.add('prop_colosso_gauntlet' + side, merge(
        ellipsoid((c.x + out_x * 0.006, c.y, c.z + 0.006), (r * 0.98, r * 1.14, r * 1.22), 14, 10),
        tube(limb_rings(c + Vector((0, 0, r * 0.95)), c + Vector((0, 0, r * 1.5)), r * 1.02, r * 1.08, n=1), 14),
    ), iron, region='e' + side, subdiv=0)
    b.add('prop_colosso_gauntlet_plate' + side, merge(
        ellipsoid((c.x + out_x * r * 0.72, c.y, c.z + r * 0.1), (r * 0.32, r * 0.98, r * 1.0), 10, 8),
        tube(limb_rings(c + Vector((0, 0, r * 1.2)), c + Vector((0, 0, r * 1.32)), r * 1.1, r * 1.1, n=1), 14),
    ), copper, region='e' + side, subdiv=0)
    kb = rod([(c.x, c.y - r * 0.9, c.z - r * 1.02), (c.x, c.y + r * 0.9, c.z - r * 1.02)], [r * 0.32, r * 0.32], 8)
    ks = [cone((c.x, c.y + (i - 1.5) * r * 0.5, c.z - r * 1.25), (c.x, c.y + (i - 1.5) * r * 0.5, c.z - r * 1.25 - 0.05), 0.016, 6) for i in range(4)]
    ks += [cone((c.x + out_x * r * 0.95, c.y + dy * r, c.z + r * 0.15), (c.x + out_x * (r * 0.95 + 0.04), c.y + dy * r, c.z + r * 0.15), 0.013, 5) for dy in (-0.5, 0.5)]
    b.add('prop_colosso_gauntlet_knuckles' + side, kb, iron, region='e' + side, subdiv=0)
    b.add('prop_colosso_gauntlet_spikes' + side, merge(*ks), spike, region='e' + side, subdiv=0)
# bolsas na coxa direita e caneleiras/botas de cobre com espinhos
l, k = sk['lR'], sk['kR']
pc = l.lerp(k, 0.5)
b.add('prop_colosso_pouches', merge(box((pc.x - 0.035, pc.y - 0.158, pc.z), (0.075, 0.055, 0.11), bevel=0.01), box((pc.x + 0.05, pc.y - 0.15, pc.z), (0.075, 0.055, 0.11), bevel=0.01)), leather, region='legR', subdiv=0)
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    b.add('prop_colosso_greave' + side, tube(limb_rings(k.lerp(f, 0.42), k.lerp(f, 1.0), 0.116, 0.1, n=3), 16), copper, region='k' + side, subdiv=0)
    b.add('prop_colosso_boot' + side, ellipsoid((f.x, f.y - 0.075 * H, f.z + 0.05 * H), (0.076 * H, 0.162 * H, 0.068 * H), 12, 8, theta_max=math.pi * 0.55), copper, region='foot' + side, subdiv=0)
    gs = []
    for t in (0.55, 0.8):
        c = k.lerp(f, t)
        for ang in (-0.9, 0.9, math.pi):
            n = Vector((math.sin(ang), -math.cos(ang), 0))
            gs.append(cone(tuple(c + n * 0.1), tuple(c + n * 0.16), 0.016, 5))
    for dx in (-0.03, 0.0, 0.03):
        gs.append(cone((f.x + dx * H, f.y - 0.22 * H, f.z + 0.03 * H), (f.x + dx * H, f.y - 0.28 * H, f.z + 0.02 * H), 0.012 * H, 5))
    b.add('prop_colosso_greave_spikes' + side, merge(*gs), spike, region='k' + side, subdiv=0)
b.group('prop_colosso')
C.fim(OUT)
