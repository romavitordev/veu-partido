"""
NANDO SALLES (Transtornados, o sacrifício do Orgulho) — public/models/nando.glb
Referências (galeria da wiki "Nando Salles"): "Arte Nando em Hexatombe" (de frente), "Arte Nando de costas em Hexatombe" e
"Arte Nando com Pistola em Hexatombe". O que as três mostram: alto e esguio; a camisa de LINHO creme aberta até o esterno, a
gola enorme de pé na nuca, a prega no meio das costas, as mangas numa dobra grossa acima do cotovelo; o ESTIGMA em cortes
angulosos sangrando no peito; a gravata listrada solta no pescoço (a ponta comprida à direita dele, a curta à esquerda); cinto
marrom de fivela quadrada, jeans escuro com a barra virada, sapato marrom de amarrar; tatuagens geométricas nos antebraços;
o cabelo castanho jogado para trás com as pontas AZUIS espetadas, a mecha solta na testa e os óculos retangulares.
A pistola enrolada em arame: models/transtornadosProps.js.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'nando.glb'
random.seed(777)


def mats():  # 'fine_' no nome = sem o contorno preto do jogo, que engolia os óculos e os cortes (glbRig.js)
    return {
        'skin': material('skin_nando', '#d9a284', 0.75), 'face': material('face_nando', '#ffffff', 0.8), 'braco': material('arm_nando', '#ffffff', 0.75),
        'shirt': material('shirt_nando', '#ffffff', 0.9), 'linho': material('linho_nando', '#cbc4b0', 0.9), 'linho_dk': material('linho_nando_dk', '#9b937f', 0.9),
        'lapela': material('lapela_nando', '#ffffff', 0.9), 'coat': material('linho_nando_c', '#cbc4b0', 0.9),
        'pants': material('jeans_nando', '#22394f', 0.9), 'pants_dk': material('jeans_nando_dk', '#152534', 0.9), 'barra': material('jeans_nando_barra', '#33506a', 0.9),
        'shoe': material('shoe_nando', '#4a3024', 0.5), 'sole': material('sole_nando', '#1d1512', 0.85), 'lace': material('lace_nando', '#7a5a42', 0.8),
        'belt': material('belt_nando', '#4b2e20', 0.55), 'brass': material('fivela_nando', '#b98a3e', 0.35, metal=0.8), 'btn': material('fine_btn_nando', '#8d8468', 0.5),
        'tie': material('tie_nando', '#ffffff', 0.7), 'tinta': material('fine_tinta_nando', '#4a3026', 0.8),
        'corte': material('fine_corte_nando', '#3a0306', 0.6), 'sangue': material('fine_sangue_nando', '#c4141c', 0.35, emission='#8a0408', strength=0.5),
        'hair': material('hair_nando', '#3f2c23', 0.65), 'hair_hi': material('fine_hair_nando_hi', '#6d4c39', 0.6),
        'azul': material('hair_nando_azul', '#1f7dae', 0.6), 'azul_hi': material('hair_nando_azul_hi', '#4fbbe2', 0.55), 'azul_dk': material('hair_nando_azul_dk', '#14506f', 0.7),
        'oculos': material('fine_oculos_nando', '#14161b', 0.3),
    }


PREVIEW = {'face_nando': '#d9a284', 'arm_nando': '#d9a284', 'shirt_nando': '#cbc4b0', 'lapela_nando': '#cbc4b0', 'tie_nando': '#2f6a8c'}
L = LizBody(mats, size=(0.96, 0.9, 1.0), arm_r=(0.06, 0.05, 0.04), leg_r=(0.085, 0.07, 0.062), bare=True, masc=True)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m
for mt in bpy.data.materials:
    for k, c in PREVIEW.items():
        if mt.name.endswith(k):
            mt['preview'] = c
for side in ('L', 'R'):  # os braços tatuados têm textura própria
    o = L.part('arm' + side)
    o.data.materials.clear()
    o.data.materials.append(m['braco'])
FRENTE = lambda p: Vector((0, -1, 0))

# ---------------------------------------------------------------- O PEITO: a pele por baixo da camisa aberta, com o peitoral
VX = lambda z: lk(z, [(0.27, 0.0), (0.32, 0.028), (0.41, 0.076), (0.5, 0.106), (0.6, 0.112)])  # a meia-largura da abertura
P = b.add('peito', clothe(L.part('torso'), lambda p: p.y < 0 and 0.24 < (p.z - hz) / H < 0.6 and abs(p.x) / H < VX((p.z - hz) / H) + 0.035, 0.006 * H, cuts=3), m['skin'], region='body', subdiv=0, weight_fn=L.WC)


def peitoral(p):
    x, z = abs(p.x) / H, (p.z - hz) / H
    q = 0.016 * math.exp(-((x - 0.062) / 0.046) ** 2 - ((z - 0.435) / 0.05) ** 2)      # o músculo
    q -= 0.007 * math.exp(-(x / 0.011) ** 2) * smoothstep(0.27, 0.36, z) * smoothstep(0.56, 0.48, z)  # o sulco do esterno
    q -= 0.006 * math.exp(-((z - 0.375 - x * 0.12) / 0.012) ** 2) * smoothstep(0.012, 0.04, x)  # a dobra embaixo dele
    q += 0.006 * math.exp(-((z - 0.553 - x * 0.1) / 0.011) ** 2) * smoothstep(0.01, 0.03, x)   # a clavícula
    return q * H


relief(P, peitoral)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- O ESTIGMA DO ORGULHO: cortes em ângulo, sangrando
RUNA = [
    [(0.0, 0.5), (0.0, 0.425), (0.012, 0.405), (0.0, 0.385), (0.0, 0.325)],                          # o eixo
    [(0.0, 0.47), (0.026, 0.448), (0.03, 0.478), (0.056, 0.496), (0.058, 0.52), (0.08, 0.53)],       # o ramo de cima, à esquerda dele
    [(0.0, 0.47), (-0.026, 0.448), (-0.034, 0.482), (-0.03, 0.51), (-0.052, 0.522), (-0.07, 0.505)],
    [(0.03, 0.448), (0.055, 0.44), (0.068, 0.46)], [(-0.03, 0.448), (-0.058, 0.445), (-0.066, 0.42), (-0.052, 0.402)],
    [(0.012, 0.405), (0.036, 0.39), (0.036, 0.362), (0.022, 0.346)], [(0.0, 0.4), (-0.03, 0.384), (-0.026, 0.355)],
]
fundo, vivo = [], []
for tr in RUNA:
    Q = []
    tr = [(x * 1.22, 0.415 + (z - 0.415) * 1.06) for x, z in tr]
    for (x0, z0), (x1, z1) in zip(tr, tr[1:]):
        Q += [(x0 + (x1 - x0) * k / 4, z0 + (z1 - z0) * k / 4) for k in range(4)]
    Q.append(tr[-1])
    n = len(Q) - 1
    w = lambda i: 0.35 + 0.65 * math.sin(math.pi * min(1, 0.18 + 0.82 * (1 - i / n)))  # afina na ponta
    fundo.append(rod([L.front(x, z, 0.0008, [P]) for x, z in Q], [0.0135 * H * w(i) for i in range(n + 1)], 6, flat=(FRENTE, 0.2)))
    vivo.append(rod([L.front(x, z, 0.0022, [P]) for x, z in Q], [0.0078 * H * w(i) for i in range(n + 1)], 6, flat=(FRENTE, 0.24)))
for x, z, l in ((-0.052, 0.402, 0.045), (0.022, 0.346, 0.03), (-0.026, 0.355, 0.04), (0.0, 0.325, 0.03), (0.068, 0.46, 0.05), (0.044, 0.44, 0.03), (-0.066, 0.42, 0.034), (0.058, 0.5, 0.028)):  # o que escorre
    x, z = x * 1.22, 0.415 + (z - 0.415) * 1.06
    vivo.append(rod([L.front(x + 0.0015 * math.sin(k * 2.0), z - l * k / 5, 0.0018, [P]) for k in range(6)], [0.0034 * H, 0.003 * H, 0.0025 * H, 0.0022 * H, 0.0026 * H, 0.0034 * H], 5, flat=(FRENTE, 0.5)))
b.add('estigma_fundo', merge(*fundo), m['corte'], region='body', subdiv=0, weight_fn=L.WC)
b.add('estigma', merge(*vivo), m['sangue'], region='body', subdiv=0, weight_fn=L.WC)

# ---------------------------------------------------------------- A CAMISA: mangas bufantes com a dobra grossa, a prega nas costas
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    C = Clay(0.03)
    C.chain([Vector((sx * 0.078 * H, 0.004 * H, s.z + 0.002 * H)), Vector((s.x - sx * 0.036 * H, 0, s.z - 0.042 * H)), s.lerp(e, 0.35), s.lerp(e, 0.72), e.lerp(h, -0.02)],
            [0.047 * H, 0.067 * H, 0.074 * H, 0.076 * H, 0.071 * H])
    b.add('sleeve' + side, C.mesh(res=0.0075, smooth=2, target=1800, disp=lambda p, e=e: 0.0135 * H * (ridge(p.z / H * 13 + math.atan2(p.y, p.x - e.x) * 1.5 + n3(p, 7) * 1.7, 2) - 0.4)),
          m['linho'], region='body', subdiv=0, weight_fn=lambda p, r='arm' + side: auto_weights(sk, p, r))
    ring = lambda t, r, dz=0.0: [e.lerp(h, t) + Vector((math.cos(a) * r * H, math.sin(a) * r * H, (math.sin(a * 2 + 1.1) * 0.004 + dz) * H)) for a in [q / 24 * TAU for q in range(25)]]
    # a dobra: uma faixa larga virada para fora, com o lábio embaixo
    b.add('dobra' + side, shell_grid([ring(-0.13, 0.071), ring(-0.1, 0.0765), ring(-0.02, 0.0785), ring(0.07, 0.077), ring(0.1, 0.07)], 0.011 * H), m['linho'], region='arm' + side, subdiv=0)
    b.add('labio' + side, merge(rod(ring(0.1, 0.0705), 0.0085 * H, 6, caps=False), rod(ring(-0.13, 0.0725), 0.0052 * H, 6, caps=False)), m['linho_dk'], region='arm' + side, subdiv=0)
bpy.context.view_layer.update()
b.add('prega', shell_grid([[L.front(x, z, 0.007, back=True) for x in (-0.014, -0.005, 0.005, 0.014)] for z in [0.57 - 0.52 * k / 14 for k in range(15)]], 0.004 * H), m['linho'], region='body', subdiv=0, weight_fn=L.WC)
b.add('costura', merge(*[rod([L.front(x, 0.57 - 0.52 * k / 14, 0.0085, back=True) for k in range(15)], 0.0024 * H, 4) for x in (-0.015, 0.015)],
                       rod([L.front(x, 0.5 - 0.012 * math.cos(x * 9), 0.004, back=True) for x in [-0.15 + 0.3 * k / 12 for k in range(13)]], 0.0024 * H, 4)), m['linho_dk'], region='body', subdiv=0, weight_fn=L.WC)

# A GOLA de pé: alta e solta na nuca, abrindo para os lados até as duas pontas
dg = bpy.context.evaluated_depsgraph_get()
TR = BVHTree.FromObject(L.shirt, dg)


def rad(a, z):  # o raio da camisa no ângulo a, na altura z
    d = Vector((math.sin(a), -math.cos(a), 0))
    c = Vector((0, 0, hz + z * H))
    h_ = TR.ray_cast(c + d * H, -d)
    return (h_[0] - c).length / H if h_[0] is not None else 0.1


rows = [[], [], [], [], []]
A0 = 0.56
for i in range(41):
    a = A0 + (TAU - 2 * A0) * i / 40
    f = smoothstep(1.35, 0.7, min(a, TAU - a))       # 1 na frente (a ponta), 0 na nuca
    tip = math.exp(-((min(a, TAU - a) - A0 - 0.16) / 0.15) ** 2)
    prof = [(0.585 - 0.035 * f, 0.098), (0.63 - 0.05 * f, 0.112 + 0.012 * f), (0.69 - 0.095 * f, 0.124 + 0.016 * f), (0.672 - 0.097 * f, 0.146 + 0.012 * f)]
    zb = 0.592 - 0.03 * f - 0.092 * tip
    prof.append((zb, max(0.152, rad(a, zb) + 0.014 + 0.02 * f)))
    for j, (z, r) in enumerate(prof):
        if j < 2:
            r = max(r, 0.09)
        rows[j].append(Vector((math.sin(a) * r * H, -math.cos(a) * r * 0.93 * H, hz + z * H)))
b.add('gola', shell_grid(rows, 0.0075 * H), m['linho'], region='body', subdiv=1, weight_fn=L.WT)
b.add('golaFio', rod(rows[-1], 0.004 * H, 5), m['linho_dk'], region='body', subdiv=0, weight_fn=L.WT)

# AS BEIRAS abertas da camisa: viradas para fora do esterno à gola
for s_ in (1, -1):
    G = []
    for k in range(13):
        z = 0.277 + 0.278 * k / 12
        w = lk(z, [(0.275, 0.012), (0.36, 0.034), (0.46, 0.044), (0.57, 0.026)])
        G.append([L.front(s_ * (VX(z) - 0.006 + w * j / 4), z + 0.012 * j / 4, 0.011 + 0.006 * math.sin(math.pi * j / 4)) for j in range(5)])
    G = G if s_ > 0 else [r[::-1] for r in G]
    b.add(f'beira{s_}', shell_grid(G, 0.006 * H), m['lapela'], region='body', subdiv=0, weight_fn=L.WC)
    b.add(f'beiraFio{s_}', merge(rod([r[-1] if s_ > 0 else r[0] for r in G], 0.0032 * H, 5), rod([r[0] if s_ > 0 else r[-1] for r in G], 0.0036 * H, 5)), m['linho_dk'], region='body', subdiv=0, weight_fn=L.WC)
b.add('carcela', rod([L.front(0.012, z, 0.003) for z in (0.27, 0.22, 0.17, 0.11, 0.06)], 0.0028 * H, 4), m['linho_dk'], region='body', subdiv=0, weight_fn=L.WT)
b.add('botoes', merge(*[ellipsoid(tuple(L.front(0.0, z, 0.004)), (0.0078 * H, 0.004 * H, 0.0078 * H), 10, 5) for z in (0.256, 0.2, 0.144, 0.088)]), m['btn'], region='body', subdiv=0, weight_fn=L.WT)


# A GRAVATA listrada, desfeita: passa por baixo da gola e cai dos dois lados
def tira(pts, larg, ponta):
    R = []
    for i, (x, z) in enumerate(pts):
        t = i / (len(pts) - 1)
        w = larg(t)
        R.append([L.front(x + w * (j / 4 - 0.5), z + (ponta * abs(j / 4 - 0.5) * 2 if i == len(pts) - 1 else 0), 0.0195 + 0.003 * math.sin(t * 9), None) for j in range(5)])
    v, f, uv = shell_grid(R, 0.006 * H)
    k = (pts[0][1] - pts[-1][1]) / 0.05
    return v, f, [(a, c * k) for a, c in uv]


b.add('gravata', merge(tira([(-0.136 + 0.01 * math.sin(k * 0.35) + 0.018 * k / 16, 0.545 - 0.475 * k / 16) for k in range(17)], lambda t: 0.034 + 0.02 * t, 0.026),
                       tira([(0.136 - 0.008 * k / 8, 0.545 - 0.215 * k / 8) for k in range(9)], lambda t: 0.034 + 0.016 * t, 0.03)), m['tie'], region='body', subdiv=0, weight_fn=L.WC)

# abre o decote (por último: as beiras e a gola foram medidas na camisa inteira) e enfia a barra dentro do cinto
L.neckline(lambda x, z, front: (front and z > 0.27 and abs(x) < VX(z)) or z < 0.02)
L.corta_braco()

# ---------------------------------------------------------------- A CALÇA: cinto de couro, passadores, bolsos e a barra virada
for nm in ('pantsHips', 'legL', 'legR'):
    o = L.part(nm)
    b.parts.remove(o)
    bpy.data.objects.remove(o)
J = Clay(0.035)
J.ell((0, 0.004 * H, hz - 0.018 * H), (0.17 * H, 0.131 * H, 0.105 * H))
J.ell((0, -0.004 * H, hz - 0.1 * H), (0.075 * H, 0.1 * H, 0.055 * H))  # o gancho
for s_, side in ((1, 'L'), (-1, 'R')):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    J.ell((s_ * 0.066 * H, 0.05 * H, hz - 0.085 * H), (0.082 * H, 0.082 * H, 0.078 * H))
    J.chain([Vector((l.x + s_ * 0.004 * H, 0.0, hz - 0.06 * H)), l.lerp(k, 0.5), k, k.lerp(f, 0.45), k.lerp(f, 0.9)], [0.094 * H, 0.086 * H, 0.0735 * H, 0.071 * H, 0.068 * H], k=0.02)


def jeans(p):  # as dobras: puxando da virilha, amassadas atrás do joelho e empilhadas em cima da barra
    z, kz = p.z / H, sk['kL'].z / H
    x = abs(p.x) / H
    d = 0.006 * (ridge(z * 15 + x * 9 + n3(p, 8) * 1.6, 2) - 0.4) * (0.35 + math.exp(-((z - kz) / 0.075) ** 2) + 0.9 * math.exp(-((z - 0.2) / 0.07) ** 2))
    d += 0.005 * (ridge((z - hz / H) * 16 + (x - 0.05) * 20, 2) - 0.4) * math.exp(-((z - hz / H + 0.11) / 0.05) ** 2) * (1 if p.y < 0 else 0.5)
    return d * H


CALCA = b.add('calca', J.mesh(res=0.0085, smooth=2, target=5200, disp=jeans), m['pants'], region='body', subdiv=0, weight_fn=lambda p: body_weights(sk, p))
bpy.context.view_layer.update()
CAL = [CALCA, L.shirt]
dg = bpy.context.evaluated_depsgraph_get()
TC = [BVHTree.FromObject(o, dg) for o in CAL]


def volta(z, off, n=48):  # um anel em volta da cintura
    out = []
    for i in range(n + 1):
        a = i / n * TAU
        d, c = Vector((math.sin(a), -math.cos(a), 0)), Vector((0, 0, hz + z * H))
        # em pé: o mesmo raio do cós ao cinto (o maior da faixa), senão a roupa de baixo atravessa
        r = max([(q[0] - c1).length for zz in ((z,) if z < 0.0 else (0.0, 0.02, 0.04, 0.055)) for c1 in [Vector((0, 0, hz + zz * H))] for q in (t.ray_cast(c1 + d * H, -d) for t in TC) if q[0] is not None] or [0.15 * H])
        out.append(c + d * (r + off * H))
    return out


b.add('cos', shell_grid([volta(-0.012, 0.003), volta(0.002, 0.004), volta(0.03, 0.005), volta(0.058, 0.004)], 0.006 * H), m['pants'], region='body', subdiv=0, weight_fn=L.WT)
b.add('cinto', shell_grid([volta(0.01, 0.011), volta(0.016, 0.0145), volta(0.046, 0.0145), volta(0.052, 0.011)], 0.008 * H), m['belt'], region='body', subdiv=0, weight_fn=L.WT)
bpy.context.view_layer.update()
CI = [L.part('cinto')]
fx = lambda x, z, off=0.006: L.front(x, z, off, CI)
b.add('fivela', merge(rod([fx(x, z) for x, z in ((-0.03, 0.008), (0.03, 0.008), (0.03, 0.054), (-0.03, 0.054), (-0.03, 0.008), (0.0, 0.008))], 0.0055 * H, 6), rod([fx(-0.03, 0.031, 0.008), fx(0.0, 0.031, 0.01), fx(0.03, 0.031, 0.009)], 0.0036 * H, 5)), m['brass'], region='body', subdiv=0, weight_fn=L.WT)
b.add('passadores', merge(*[rod([L.front(x, z, 0.004, CI + [L.part('cos')], back) for z in (0.004, 0.02, 0.044, 0.06)], 0.0075 * H, 5, flat=(FRENTE, 0.5)) for x, back in ((-0.085, False), (0.085, False), (-0.08, True), (0.08, True), (0.0, True))]), m['pants_dk'], region='body', subdiv=0, weight_fn=L.WT)
PER = [CALCA, L.part('cos')]
b.add('bolsos', merge(*[rod([L.front(s_ * x, z, 0.004, PER) for x, z in ((0.07, -0.005), (0.078, -0.04), (0.1, -0.07), (0.132, -0.085))], 0.0032 * H, 5) for s_ in (1, -1)],
                      rod([L.front(0.004, z, 0.004, PER) for z in (0.0, -0.03, -0.06, -0.085)], 0.0032 * H, 5)), m['pants_dk'], region='body', subdiv=0, weight_fn=L.WS)
for s_ in (1, -1):  # os bolsos chapados de trás
    q = [(0.035, -0.045), (0.112, -0.045), (0.112, -0.115), (0.073, -0.13), (0.035, -0.115), (0.035, -0.045)]
    Q = []
    for (x0, z0), (x1, z1) in zip(q, q[1:]):
        Q += [L.front(s_ * (x0 + (x1 - x0) * k / 3), z0 + (z1 - z0) * k / 3, 0.004, PER, back=True) for k in range(3)]
    b.add(f'bolsoTras{s_}', rod(Q + [Q[0]], 0.0032 * H, 5, caps=False), m['pants_dk'], region='body', subdiv=0, weight_fn=L.WS)
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    T = BVHTree.FromObject(CALCA, bpy.context.evaluated_depsgraph_get())

    def anel(t, off, n=22):
        c = k.lerp(f, t)
        out = []
        for i in range(n + 1):
            a = i / n * TAU
            d = Vector((math.cos(a), math.sin(a), 0))
            q = T.ray_cast(c + d * (0.3 if d.x * f.x > 0 else abs(f.x) / H) * H, -d)
            out.append(c + d * (((q[0] - c).length if q[0] is not None else 0.062 * H) + off * H))
        return out
    b.add('barra' + side, shell_grid([anel(0.77, 0.003), anel(0.79, 0.008), anel(0.88, 0.009), anel(0.9, 0.006)], 0.008 * H), m['barra'], region='leg' + side, subdiv=0)
    b.add('barraFio' + side, merge(rod(anel(0.775, 0.006), 0.0036 * H, 5, caps=False), rod(anel(0.9, 0.007), 0.005 * H, 5, caps=False)), m['pants_dk'], region='leg' + side, subdiv=0)
    vinco = []  # o vinco da frente
    for q in range(12):
        t = q / 11
        c = l.lerp(k, 0.22 + 0.78 * t * 2) if t < 0.5 else k.lerp(f, (t - 0.5) * 1.5)
        h_ = T.ray_cast(Vector((c.x, -H, c.z)), Vector((0, 1, 0)))
        if h_[0] is not None:
            vinco.append(h_[0] + Vector((0, -0.002 * H, 0)))
    b.add('vinco' + side, rod(vinco, 0.0028 * H, 4), m['pants_dk'], region='body', subdiv=0, weight_fn=L.W('leg' + side))
L.shoes(m['shoe'], m['sole'], lace=m['lace'], shaft=0.0)

# ---------------------------------------------------------------- A TATUAGEM no dorso das mãos (nos antebraços ela é textura)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    hnd, w0 = L.part('hand' + side), sk['hand' + side]
    T = BVHTree.FromObject(hnd, dg)
    tr = []
    for y in (-0.018, 0.0, 0.018):
        pts = []
        for z in (0.03, 0.015, 0.0, -0.015, -0.03):
            q = T.ray_cast(Vector((w0.x + sx * 0.3 * H, w0.y + y * H, w0.z + z * H)), Vector((-sx, 0, 0)))
            if q[0] is not None:
                pts.append(q[0] + Vector((sx * 0.0008 * H, 0, 0)))
        if len(pts) > 2:
            tr.append(rod(pts, 0.0042 * H, 5, flat=(lambda p, sx=sx: Vector((sx, 0, 0)), 0.3)))
    if tr:
        b.add('tinta' + side, merge(*tr), m['tinta'], region='body', subdiv=0, weight_fn=L.W('e' + side))

# ---------------------------------------------------------------- O CABELO: jogado para trás, castanho por cima e AZUL embaixo
L.hair_tools((180, 46))  # os fios correm da testa para a coroa
BAIXO = lambda a: lk(abs(a), [(0, 47.0), (30, 43.0), (48, 33.0), (62, 14.0), (72, -4.0), (82, -2.0), (90, 14.0), (102, 10.0), (116, -14.0), (140, -32.0), (180, -38.0)])
L.cap(BAIXO, m['azul_dk'], 0.012)
L.cap(lambda a: max(BAIXO(a), lk(abs(a), [(0, 0.0), (95, 0.0), (120, 14.0), (180, 18.0)])), m['hair'], 0.024)


def vai(a0, e0, a1, e1, vol, r, mat_tip=0.02, tip=0.05, n=6, fl=0.5, lado=0.0):
    """uma mecha que corre pela cabeça de (a0, e0) a (a1, e1): sobe `vol` no meio e solta a ponta a `mat_tip` da pele"""
    d0, d1 = L.dir(a0, e0), L.dir(a1, e1)
    P_ = []
    for i in range(n):
        t = i / (n - 1)
        d = d0.slerp(d1, t)
        d.x += lado * math.sin(math.pi * t)
        P_.append(L.at(d, 0.012 + vol * math.sin(math.pi * min(1, t * 1.15 + 0.06)) ** 0.8 + (mat_tip) * t ** 3))
    return L.lock(P_, r, 7, fl, r0=0.55, tip=tip, full=0.7)


R_ = random.uniform
topo, luz = [], []
for k in range(12):  # a testa: o topete cheio, todo para trás, cada mecha com a sua grossura e a sua altura
    a = -55 + 110 * k / 11 + R_(-3, 3)
    s_ = 1 if a >= 0 else -1
    topo.append(vai(a, lk(abs(a), [(0, 48), (30, 43), (54, 30)]) + R_(-2, 1), s_ * (178 - abs(a) * R_(0.7, 1.1)), R_(14, 40), R_(0.048, 0.076) - 0.0005 * abs(a), R_(0.026, 0.044), R_(0.03, 0.065), tip=0.03, lado=s_ * R_(-0.05, 0.08)))
for k in range(17):  # a segunda camada, mais atrás, com as pontas soltas e afiadas por cima do azul
    a = -68 + 136 * k / 16 + R_(-4, 4)
    s_ = 1 if a >= 0 else -1
    topo.append(vai(a, R_(56, 72), s_ * (180 - abs(a) * R_(0.75, 1.0)), R_(-8, 16), R_(0.036, 0.056), R_(0.024, 0.038), R_(0.045, 0.085), tip=0.02, lado=s_ * R_(-0.04, 0.06)))
for s_ in (1, -1):  # os lados, por cima da orelha: as mechas correm para trás e a ponta abre
    for a, e, a1, e1, r, t in ((56, 27, 132, 20, 0.031, 0.075), (62, 20, 124, 8, 0.028, 0.085), (67, 12, 116, 9, 0.022, 0.07), (60, 33, 142, 27, 0.032, 0.06), (52, 38, 150, 14, 0.026, 0.09)):
        topo.append(vai(s_ * a, e, s_ * a1, e1 + R_(-4, 4), 0.028, r, t, tip=0.02))
    topo.append(L.lock([L.on(s_ * 68, 14, 0.01), L.on(s_ * 72, 4, 0.014), L.on(s_ * 75, -7, 0.006)], 0.017, 6, 0.4, r0=0.8, tip=0.2))  # a costeleta
for k in range(16):
    a = -50 + 100 * k / 15 + R_(-3, 3)
    s_ = 1 if a >= 0 else -1
    luz.append(vai(a, lk(abs(a), [(0, 51), (54, 34)]), s_ * (178 - abs(a) * R_(0.8, 1.1)), R_(20, 40), R_(0.06, 0.08) - 0.0005 * abs(a), R_(0.004, 0.009), R_(0.03, 0.07), fl=0.6))
b.add('hair_topo', merge(*topo), m['hair'], region='head', subdiv=0)
b.add('hair_luz', merge(*luz), m['hair_hi'], region='head', subdiv=0)

az, azl, azd = [], [], []
for tier, (e0, e1, off, r, n, lim) in enumerate(((20, 7, 0.12, 0.03, 15, 98), (6, -10, 0.12, 0.03, 15, 102), (-8, -26, 0.1, 0.027, 12, 112), (-22, -42, 0.055, 0.02, 9, 132))):
    for k in range(n):  # o azul: quatro andares de pontas espetadas PARA FORA, da altura da orelha até a nuca
        a = lim + (360 - 2 * lim) * (k + 0.5 * (tier % 2)) / (n - 1 + 0.5 * (tier % 2)) + R_(-5, 5)
        lad = (a - 180) / 80
        q = R_(0.72, 1.12)
        P_ = [L.on(a, e0 + 8, 0.012), L.on(a, e0 - 1, 0.036), L.on(a + 3 * lad, (e0 + e1) / 2 + R_(-3, 2), off * 0.62 * q), L.on(a + R_(-9, 9) - 3 * lad, e1 + R_(-7, 7), off * q)]
        (azl if (k * 2 + tier) % 5 == 0 else azd if tier == 3 or (k + tier) % 4 == 1 else az).append(L.lock(P_, r * R_(0.75, 1.15), 7, 0.45, r0=0.6, tip=0.015, full=0.5))
b.add('hair_azul', merge(*az), m['azul'], region='head', subdiv=0)
b.add('hair_azul_luz', merge(*azl), m['azul_hi'], region='head', subdiv=0)
b.add('hair_azul_dk', merge(*azd), m['azul_dk'], region='head', subdiv=0)
# a mecha solta: sai do topete, cruza a testa e enrola por cima dos óculos
b.add('hair_mecha', L.lock([L.on(-3, 50, 0.03), L.on(-10, 38, 0.044), L.on(-10, 22, 0.03), L.on(-5, 9, 0.034), L.on(-2, -3, 0.038), L.on(-7, -9, 0.044)], 0.0105, 7, 0.55, r0=0.8, tip=0.05), m['azul_dk'], region='head', subdiv=0)

# ---------------------------------------------------------------- OS ÓCULOS retangulares escuros
Hc = Vector(hc)
OY = -0.166
gp = lambda x, z: Vector((x * H, Hc.y + (OY + 2.6 * max(0.0, abs(x) - 0.03) ** 2 * 3) * H, Hc.z + (0.013 + z) * H))
arm = []
for s_ in (1, -1):
    q = [(0.015, 0.02), (0.05, 0.022), (0.088, 0.021), (0.091, 0.0), (0.086, -0.021), (0.05, -0.023), (0.019, -0.02), (0.015, 0.0), (0.015, 0.02), (0.05, 0.022)]
    arm.append(rod([gp(s_ * x, z) for x, z in q], 0.005 * H, 6))
    arm.append(rod([gp(s_ * 0.013, 0.0215), gp(s_ * 0.05, 0.0245), gp(s_ * 0.092, 0.022)], 0.0058 * H, 6))  # o aro de cima, mais grosso
    arm.append(rod([gp(s_ * 0.09, 0.014), Vector((s_ * 0.128 * H, Hc.y - 0.085 * H, Hc.z + 0.024 * H)), Vector((s_ * 0.143 * H, Hc.y - 0.01 * H, Hc.z + 0.022 * H)), Vector((s_ * 0.142 * H, Hc.y + 0.026 * H, Hc.z + 0.004 * H))], 0.0048 * H, 6))
arm.append(rod([gp(-0.016, 0.008), gp(0.0, 0.013) + Vector((0, -0.004 * H, 0)), gp(0.016, 0.008)], 0.0052 * H, 6))
b.add('oculos', merge(*arm), m['oculos'], region='head', subdiv=0)
b.export(OUT)
