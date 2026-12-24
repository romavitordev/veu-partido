"""
KENAN THOMAS, 29 anos — public/models/kenan_jovem.glb (Equipe Kelvin, antes de Santo Berço; 2,20 m)
Pelas artes da wiki (a da Equipe Kelvin no Livro de Regras, a foto do episódio 1, a miniatura e a miniatura da mochila):
  · laterais RASPADAS em degradê e o topo curto penteado para a frente, com as pontas caindo na testa; cavanhaque;
  · sobretudo escuro de CAPUZ até o meio da coxa, com o vivo cinza e o cordão, os painéis da frente em vinho-escuro;
  · a manga direita embolada no cotovelo mostra a TATUAGEM tribal da equipe; luvas sem dedos;
  · calça preta com o joelho em gomos, coturnos;
  · a MOCHILA de explosivos: couro quase preto, o bolso ocre-ferrugem, as bananas de dinamite do lado.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kenan_jovem.glb'
random.seed(3629)
PELE, PANO, VINHO, VIVO, PRETO, CALCA, COURO, OCRE, ACO, LUVA = '#c69a7c', '#403e36', '#3a2a29', '#86887c', '#1d1c1e', '#222226', '#2b221c', '#754a20', '#8f9296', '#222124'
C = Corpo('kenan_jovem', (1.03, 1.06, 1.1), PELE, PANO,
          [(0.0, 0.168, 0.13), (0.07, 0.16, 0.126), (0.17, 0.16, 0.124), (0.3, 0.184, 0.134), (0.4, 0.204, 0.142), (0.48, 0.202, 0.134), (0.56, 0.148, 0.108), (0.605, 0.09, 0.082), (0.62, 0.08, 0.076)],
          arm_r=(0.06, 0.05, 0.041), leg_r=(0.088, 0.071, 0.056), head_r=(0.132, 0.145, 0.158), peito=0.01, neck_r=0.062, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'luva': vcol_material('gloves_kenan_jovem', 0.75)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P


def decote(x):  # o V aberto do zíper: até o alto do peito
    return 0.475 + 1.25 * abs(x)


def casaco(p):
    x, y, z = p.x / H, p.y / H, (p.z - hz) / H
    if y < 0 and z > decote(x) and abs(x) < 0.1:
        return lin('#94755a') * (1 - 0.3 * math.exp(-((z - 0.565 - 0.25 * abs(x)) / 0.008) ** 2) * smoothstep(0.012, 0.03, abs(x)))  # a clavícula
    return lin(VINHO if y < 0 and 0.03 < abs(x) < 0.125 and z < 0.4 - 0.35 * abs(x) else PANO)


C.pinta(C.shirt, casaco, 1.2)

# ================================================================ CALÇA preta de joelho em gomos e COTURNOS
C.calca(CALCA, r=(0.106, 0.104, 0.09, 0.08), quadril=(0.184, 0.142, 0.115), barra=0.62, embola=1.3, dobras=1.15)
C.calcado('#242325', '#17171a', cano=0.16, cadarco='#55534e', r_cano=0.063, boca='#38363a', larg=1.05)
for side in ('L', 'R'):
    k = sk['k' + side]
    T, wf = arvores(C.calcas[side]), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    for i in range(3):  # os gomos do joelho
        z = (k.z - hz) / H + 0.045 - 0.036 * i
        C.vc(f'gomo{side}{i}', rod([C.sup(T, a, z, 0.006, (k.x, k.y)) for a in [-1.15 + 2.3 * q / 12 for q in range(13)]], [0.019 * H * (0.35 + 0.65 * math.sin(math.pi * (0.08 + 0.84 * q / 12))) for q in range(13)], 7, flat=(outward((k.x, k.y)), 0.5)), '#393a3b', 'pano', wf)

# ================================================================ SOBRETUDO: a saia, o vivo cinza, o zíper, os bolsos
T0 = arvores(C.shirt)
vao = lambda z: lk(z, [(-0.4, 0.34), (-0.1, 0.13), (0.03, 0.03), (0.1, 0.03)])
C.solta('saia', lambda p: lin(VINHO if p.y < 0 and 0.045 < abs(p.x) / H < 0.13 else PANO), [(0.115, 0.17, 0.134), (0.06, 0.2, 0.156), (0.0, 0.23, 0.178), (-0.12, 0.25, 0.186), (-0.27, 0.268, 0.202), (-0.4, 0.284, 0.218)], vao=vao, dobra=0.011, nd=9, thick=0.013, wf=C.WS, n=100, m=26, forte=1.3, fim=lambda a: -0.38 + 0.012 * math.sin(a * 2 + 1))
TS = arvores(C.part('saia'))
C.vc('barraS', rod([C.sup(TS, 0.4 + (TAU - 0.8) * q / 60, -0.372 + 0.012 * math.sin((0.4 + (TAU - 0.8) * q / 60) * 2 + 1), 0.002) for q in range(61)], 0.0052 * H, 5), '#2a2927', 'pano', C.WS)
for q in (1, -1):  # o VIVO: desce do V até a barra, dobrando em quina no peito como na arte
    pts = [C.sup(T0, q * a, z, 0.006) for a, z in ((0.62, 0.56), (0.36, 0.512), (0.12, 0.468))]
    C.vc(f'vivoV{q}', rod([catmull(pts, i / 10) for i in range(11)], 0.0062 * H, 6, flat=(outward((0, 0)), 0.5)), VIVO, 'pano', C.WC)
    lin_ = [C.sup(T0, q * 0.12, z, 0.005) for z in (0.468, 0.4, 0.33, 0.25, 0.17, 0.11)] + [C.sup(TS, q * (vao(z) + 0.09), z, 0.004) for z in (0.07, 0.0, -0.08, -0.17, -0.26, -0.35)]
    C.vc(f'vivo{q}', rod([catmull(lin_, i / 40) for i in range(41)], 0.0058 * H, 6, flat=(outward((0, 0)), 0.5)), VIVO, 'pano', C.WS)
    c0 = [C.sup(TS, q * a, z, 0.004) for a, z in ((0.72, 0.02), (0.95, -0.045), (1.1, -0.13))]  # a boca do bolso
    C.vc(f'bolso{q}', rod([catmull(c0, i / 10) for i in range(11)], 0.0085 * H, 6, flat=(outward((0, 0)), 0.45)), '#2a2927', 'pano', C.WS)
C.vc('ziper', rod([C.sup(T0, 0.0, z, 0.002) for z in (0.47, 0.4, 0.33, 0.26, 0.19, 0.12, 0.09)], 0.0044 * H, 6), ACO, 'metal', C.WC)
C.vc('puxador', rod([C.sup(T0, 0.0, 0.46, 0.008), C.sup(T0, 0.0, 0.425, 0.012)], [0.004 * H, 0.0062 * H], 6, flat=(outward((0, 0)), 0.45)), ACO, 'metal', C.WC)

# ================================================================ CAPUZ caído: a boca larga em volta do pescoço e o saco nas costas
K = Clay(0.035)
boca = [P(0.012, -0.142, 0.452), P(0.05, -0.128, 0.505), P(0.094, -0.082, 0.572), P(0.122, -0.01, 0.622), P(0.108, 0.07, 0.65), P(0.058, 0.122, 0.662), P(0.0, 0.138, 0.664)]
rs = [0.011, 0.02, 0.029, 0.034, 0.036, 0.037, 0.037]
for q in (1, -1):
    K.chain([Vector((p.x * q, p.y, p.z)) for p in boca], [r * H for r in rs])
    K.chain([P(q * 0.1, 0.08, 0.62), P(q * 0.075, 0.135, 0.565), P(0, 0.165, 0.53)], [0.04 * H, 0.05 * H, 0.052 * H])
K.chain([P(0, 0.14, 0.64), P(0, 0.168, 0.57), P(0, 0.172, 0.5), P(0, 0.158, 0.45)], [0.036 * H, 0.054 * H, 0.05 * H, 0.026 * H])
o = b.add('capuz', K.mesh(res=0.0085, smooth=2, target=4200, disp=lambda p: 0.009 * H * (ridge(p.z / H * 15 + abs(p.x) / H * 13 + n3(p, 6) * 1.6, 2) - 0.4)), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, '#434138', 1.3)
for q in (1, -1):  # o cordão, com a ponta metálica
    c = P(q * 0.034, -0.15, 0.468)
    L = 0.15 if q > 0 else 0.12
    C.vc(f'cordao{q}', rod([c] + [C.sup(T0, q * a, 0.468 - L * t, 0.011) for a, t in ((0.27, 0.3), (0.29, 0.65), (0.28, 1.0))], 0.0052 * H, 6), VIVO, 'pano', C.WC)
    C.vc(f'cordaoP{q}', rod([C.sup(T0, q * 0.28, 0.468 - L, 0.011), C.sup(T0, q * 0.28, 0.44 - L, 0.011)], 0.0064 * H, 6), PRETO, 'metal', C.WC)

# ================================================================ MANGAS: a esquerda até o punho, a direita embolada no cotovelo
C.manga('L', PANO, ate=0.95, r=(0.083, 0.078, 0.07, 0.057), dobras=1.35, punho='#2c2b29')
C.manga('R', PANO, ate=0.55, r=(0.083, 0.08, 0.077, 0.08), dobras=1.3, target=1900)
e, h = sk['eR'], sk['handR']
wr = lambda p: auto_weights(sk, p, 'armR')
for i, (t, r, w) in enumerate(((0.03, 0.077, 0.018), (0.1, 0.075, 0.019), (0.165, 0.068, 0.014))):  # o embolado
    q0 = e.lerp(h, t)
    C.vc(f'embola{i}', rod([q0 + D(a) * (r + 0.004 * math.sin(a * 3 + i * 2)) * H + UP * 0.007 * H * math.sin(a * 2 + i) for a in [q / 24 * TAU for q in range(25)]], w * H, 7, caps=False), '#424037', 'pano', wr, var=0.14)

# ================================================================ TATUAGEM tribal: lâminas pretas enroladas no antebraço direito
kr = b.k_arm


def lamina(t0, t1, a0, a1, larg, curva=0.0):
    pts, rr = [], []
    for i in range(15):
        u = i / 14
        t = t0 + (t1 - t0) * u
        r = lk(t, [(0, 0.05), (0.45, 0.049), (1.0, 0.041)]) * kr + 0.0012
        a = a0 + (a1 - a0) * u + curva * math.sin(u * math.pi)
        pts.append(e.lerp(h, t) + D(a) * r * H)
        rr.append(larg * H * lk(u, [(0, 0.1), (0.3, 1.0), (0.6, 0.85), (1, 0.04)]))
    return rod(pts, rr, 6, flat=(outward((e.x, e.y)), 0.16))


tat = []
for k in range(3):  # três lâminas largas subindo do punho e os ganchos entre elas
    a = k * TAU / 3
    tat += [lamina(0.2, 0.93, a, a + 1.5, 0.0185, 0.35), lamina(0.5, 0.22, a + 1.15, a + 1.75, 0.0125, -0.2), lamina(0.62, 0.9, a + 1.0, a + 0.35, 0.0105, -0.2)]
C.vc('tatuagem', merge(*tat), '#17161a', 'pano', wr, var=0.0, forte=0.0)

# ================================================================ LUVAS sem dedos
for side in ('L', 'R'):
    h_ = sk['hand' + side]
    c_pele, c_luva = lin(PELE), lin(LUVA)
    C.pinta(C.part('hand' + side), lambda p, z0=h_.z: c_luva if (p.z - z0) / H > -0.068 else c_pele, 1.0)
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    C.vc('punhoL' + side, rod([h_ + UP * 0.012 * H + D(q / 18 * TAU) * 0.043 * H for q in range(19)], 0.0125 * H, 7, caps=False, flat=(outward((h_.x, h_.y)), 0.5)), '#2d2c30', 'couro', wf)

# ================================================================ MOCHILA de explosivos
TM = arvores(C.shirt)
G = C.mochila('moch', '#33271f', '#241b16', z=0.27, w=0.27, h=0.33, d=0.12, debrum='#1a1411', objs=TM, frente=False, alca='#241c17')
C.vc('ocre', gira(C.bloco(0.225, 0.06, 0.115), math.pi, G(0, -0.075, -0.075)), OCRE, 'couro', C.WC, var=0.35)
C.vc('ocreA', gira(C.bloco(0.235, 0.066, 0.03), math.pi, G(0, -0.075, -0.012)), '#241b16', 'couro', C.WC, var=0.16)
for q in (1, -1):  # as bananas de dinamite nos bolsos do lado, com a fita e o pavio
    for i in range(3):
        c = G(q * (0.152 + 0.026 * (i % 2)), -0.028 + 0.028 * i, 0.0)
        C.vc(f'dina{q}{i}', rod([c - UP * 0.05 * H, c + UP * 0.115 * H], 0.0148 * H, 10), '#6a2318', 'couro', C.WC, var=0.12)
        C.vc(f'pavio{q}{i}', rod([c + UP * 0.115 * H, c + Vector((q * 0.012 * H, 0.004 * H, 0.14 * H)), c + Vector((q * 0.03 * H, 0.0, 0.15 * H))], 0.003 * H, 5), '#c0ae88', 'pano', C.WC)
    c = G(q * 0.165, 0.0, 0.05)
    C.vc(f'dinaF{q}', rod([c + Vector((math.cos(a) * 0.036, math.sin(a) * 0.05, 0)) * H for a in [i / 16 * TAU for i in range(17)]], 0.0095 * H, 6, caps=False), '#1c1a1a', 'couro', C.WC)

# ================================================================ CABELO: laterais raspadas em degradê, o topo curto para a frente
C.hair_tools((150, 52))
lado = lambda a: abs((a + 180) % 360 - 180)
risca = lambda a: lk(lado(a), [(0, 53), (28, 51), (46, 43), (62, 35), (90, 31), (135, 26), (180, 20)])  # onde o topo termina
C.calota(lambda a: lk(lado(a), [(0, 45), (28, 43), (50, 34), (62, 12), (74, 4), (84, 8), (102, 6), (116, -12), (140, -30), (180, -36)]), PRETO, 0.004)


def degrade(p):
    d = (p - hc).normalized()
    a, el = math.degrees(math.atan2(d.x, -d.y)), math.degrees(math.asin(max(-1, min(1, d.z))))
    return lin('#8d6c52').lerp(lin('#17161a'), 0.3 + 0.66 * smoothstep(risca(a) - 34, risca(a) + 2, el))


C.pinta(C.part('hair_cap'), degrade, 0.4, 0.1)
fios = []


def fio(a, el, t0, r, base, solta, torce):
    n, ps = 9, []
    for k in range(n + 1):
        u = k / n
        d = C.pole.slerp(C.dir(a, el), t0 + (1 - t0) * u).normalized()
        sd = d.cross(C.pole).normalized()
        d = (d + sd * torce * math.sin(u * math.pi * 0.9)).normalized()
        ps.append(C.at(d, base * (0.55 + 0.45 * math.sin(math.pi * min(1, u * 1.15))) + solta * u ** 3))
    fios.append(rod(ps, [r * lk(k / n, [(0, 0.45), (0.3, 1.0), (0.72, 0.8), (1, 0.05)]) * H for k in range(n + 1)], 5, flat=(C.fan, 0.55)))


for n, t0, dz, base, solta in ((58, 0.45, 0, 0.012, 0.01), (50, 0.25, 9, 0.021, 0.015), (38, 0.08, 20, 0.029, 0.019), (24, 0.0, 34, 0.035, 0.02)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.45, 0.45)) / n
        frente = max(0.0, math.cos(a * D2R))
        fio(a, risca(a) + dz * (1 - 0.35 * frente) + random.uniform(-4, 9), t0 + random.uniform(-0.04, 0.06), 0.0122 * random.uniform(0.65, 1.3), base + 0.012 * frente, solta * random.uniform(0.2, 1.7), random.uniform(-0.06, 0.16))
for a, cai, r_ in ((-52, 10, 0.012), (-44, 19, 0.0135), (-36, 11, 0.011), (-27, 21, 0.014), (-19, 9, 0.011), (-9, 15, 0.0135), (3, 5, 0.011), (15, 8, 0.0125), (28, 2, 0.011)):  # a FRANJA: mechas em ponta caindo para a direita dele, comprimentos bem desiguais
    fio(a, risca(a) - cai, 0.3, r_, 0.036, -0.004, random.uniform(0.08, 0.2))
C.cabelo(fios, '#2a2526', raiz='#121012', forte=1.3)
# o CAVANHAQUE: fios curtos no queixo
TH = arvores(C.head)
bb_ = []
for k in range(16):
    x = random.uniform(-0.019, 0.019)
    z = random.uniform(-0.146, -0.122)
    hit = [q for q in (T.ray_cast(Vector((x * H, hc.y - 0.4 * H, hc.z + z * H)), Vector((0, 1, 0))) for T in TH) if q[0] is not None]
    if hit:
        q = min(hit, key=lambda i: i[0].y)[0]
        bb_.append(rod([q + Vector((0, 0.004 * H, 0.006 * H)), q + Vector((0, -0.005 * H, -0.004 * H)), q + Vector((-x * 0.12 * H, -0.004 * H, -0.013 * H))], [0.003 * H, 0.0042 * H, 0.0007 * H], 5, flat=(C.fan, 0.6)))
b.add('cavanhaque', merge(*bb_), m['pelo'], region='head', subdiv=0)
C.pinta(C.part('cavanhaque'), '#1e191a', 0.5)
C.fim(OUT)
