"""
DARA ALICE VENTURINI — public/models/dara.glb (Os Cinco, a Médica de Campo; 19 anos, 1,57 m)
REFEITA na v7.12 (item antigo do TODO: "Dara: refazer pelas artes oficiais"), com 4 artes da wiki lado a lado: a arte de
Sinais do Outro Lado (corpo inteiro), a miniatura, o Cartão (o rosto, o cabelo e a gola de frente) e a miniatura de combate.
O que as artes mostram e o modelo antigo errava:
  · a JAQUETA preta é CURTA e fecha na barriga; está vestida no ombro direito dela, com a lapela larga, e escorregou do
    ombro ESQUERDO (antes era um sobretudo caído dos dois lados, como um xale);
  · a gola da blusa é REDONDA, da mesma cor, com debrum branco e um cravo dourado em cada ponta;
  · a calça é VERDE-ACINZENTADA e larga, dobrada no meio da canela (o texto da wiki diz marrom; a arte manda);
  · a franja é INTEIRA, de mechas pontudas separadas; o cabelo, liso, passa por trás da orelha;
  · o cinto é um equipamento: cartucheiras grandes, o radar redondo no meio, a lanterna UV e o alicate pendurados.
Montada sobre o corpo de liz_common.py. Ângulo 0 = frente (−y), + = esquerda dela (+x); medidas em H.
"""
import sys, os, bmesh
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *
from sculpt_lib import vcol_material

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'dara.glb'
random.seed(1977)


def mats():
    return {
        'skin': material('skin_dara', '#efcdb6', 0.8), 'face': material('face_dara', '#ffffff', 0.85),
        'shirt': material('shirt_dara', '#1f8f80', 0.85), 'coat': vcol_material('coat_dara', 0.8),
        'glove': material('glove_dara', '#6a4630', 0.7), 'pants': material('pants_dara', '#626b52', 0.95),
        'shoe': material('shoe_dara', '#6b4630', 0.7), 'sole': material('sole_dara', '#2e2018', 0.9), 'toe': material('toe_dara', '#b39a78', 0.8),
        'leather': vcol_material('strap_dara', 0.75), 'metal': vcol_material('gold_dara', 0.4),
        'uv': material('uv_dara', '#9a5aff', 0.3, emission='#7a3aff', strength=1.5),
        'hair': material('hair_dara', '#6e3524', 0.55), 'hair_hi': material('hair_dara_hi', '#9a5236', 0.5),
    }


L = LizBody(mats, size=(0.87, 0.86, 0.875), arm_r=(0.047, 0.04, 0.034), leg_r=(0.074, 0.058, 0.044), bare=True, extra={'handL': 'glove'})
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m
P = lambda x, y, z: Vector((x * H, y * H, hz + z * H))
D = lambda a: Vector((math.sin(a), -math.cos(a), 0))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


JAQ, JAQ_L, FORRO, FORRO_D = '#29292b', '#5b5b60', '#23988a', '#14665c'
COURO, COURO_D, CARAM = '#7a5138', '#4b3022', '#b98f62'
OURO, FERRO, FERRO_L, PRETO = '#cf9c36', '#6d7780', '#a6b0b8', '#1d1d22'
BRANCO, FITA, LENTE = '#ece8dc', '#a3262f', '#c8232d'


def vc(nome, part, cor, mat='leather', wf=None, region='body', var=0.0, sub=0):
    """peça pintada por vértice (menos materiais = menos chamadas de desenho); var = manchas de uso"""
    o = b.add(nome, part, m[mat], region=region, subdiv=sub, weight_fn=wf)
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c0 = None if callable(cor) else lin(cor)
    for v in o.data.vertices:
        c = lin(cor(v.co)) if c0 is None else c0
        k = 1 + var * n3(v.co, 14 / H) if var else 1
        ca.data[v.index].color = (c[0] * k, c[1] * k, c[2] * k, 1)
    return o


def gira(part, a, c):
    """põe uma peça feita na origem (frente = −y) no ângulo a em volta do corpo, no ponto c"""
    R = Matrix.Rotation(a, 3, 'Z')
    v, f, u = part
    return [tuple(c + R @ Vector(q)) for q in v], f, u


def bloco(w, d, h, r=0.12):
    """bolsa de couro: caixa de cantos redondos, mais gorda embaixo (w, d, h em H)"""
    rows, n = [], 24
    for z, k in ((-0.5, 0.0), (-0.5, 0.82), (-0.44, 0.97), (-0.2, 1.03), (0.2, 1.0), (0.44, 0.95), (0.5, 0.82), (0.5, 0.0)):
        ring = []
        for i in range(n + 1):
            t = i / n * TAU
            x, y = math.sin(t), -math.cos(t)
            q = (abs(x) ** 5 + abs(y) ** 5) ** (-1 / 5)
            ring.append(Vector((x * q * w / 2 * k * H, y * q * d / 2 * k * H, z * h * H)))
        rows.append(ring)
    V, F, U = [], [], []
    for i, row in enumerate(rows):
        for j, q in enumerate(row):
            V.append(tuple(q)); U.append((j / n, i / 7))
    for i in range(7):
        for j in range(n):
            q = i * (n + 1) + j
            F.append((q, q + 1, q + n + 2, q + n + 1))
    return V, F, U


def superficie(objs, a, z, off=0.0, eixo=None):
    """ponto na roupa pelo ângulo; eixo = centro (x, y) em metros (a perna)"""
    c = Vector((eixo[0], eixo[1], hz + z * H)) if eixo else P(0, 0, z)
    d = D(a)
    hs = [h for h in (T.ray_cast(c + d * H * (0.135 if eixo else 0.6), -d) for T in objs) if h[0] is not None]
    r = max(((h[0] - c).dot(d) for h in hs), default=0.13 * H)
    return c + d * (r + off * H)


def arvores(*objs):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    return [BVHTree.FromObject(o, dg) for o in objs]


# ================================================================ BLUSA verde-água, sem manga, de gola redonda
T0 = arvores(L.shirt, L.part('torso'))
for s in (1, -1):
    rows, borda = [], []
    for i in range(15):
        a = 0.05 + 1.5 * i / 14
        larg = 0.092 * math.sqrt(max(0.0, 1 - ((0.42 - a) / 0.4) ** 2)) if a < 0.42 else 0.092 - 0.028 * smoothstep(0.6, 1.5, a)
        row = []
        for j in range(6):
            t = j / 5
            z = 0.578 - 0.022 * math.cos(a) - larg * t * (0.95 if a < 0.8 else 0.8)
            row.append(superficie(T0, a * s, z, 0.01 + 0.009 * math.sin(math.pi * t)))
        rows.append(row if s > 0 else row[::-1])
        borda.append(row[-1])
    vc(f'gola{s}', shell_grid(rows, 0.006 * H), '#2fae9c', 'coat', L.WC)
    vc(f'debrum{s}', rod(borda, 0.0078 * H, 6), BRANCO, 'coat', L.WC)
    c = superficie(T0, 0.34 * s, 0.578 - 0.021 - 0.066, 0.02)
    vc(f'cravo{s}', gira(cone((0, 0, 0.01 * H), (0, -0.004 * H, -0.012 * H), 0.0065 * H, 8), 0.34 * s, c), OURO, 'metal', L.WC)
# o LAÇO fino de fita vermelha
kn = superficie(T0, 0, 0.497, 0.012)
laco = [ellipsoid(tuple(kn), (0.009 * H, 0.008 * H, 0.009 * H), 8, 6)]
for s in (1, -1):
    laco.append(rod([kn, kn + Vector((s * 0.022, -0.012, 0.016)) * H, kn + Vector((s * 0.04, -0.008, 0.002)) * H, kn + Vector((s * 0.022, -0.012, -0.012)) * H, kn], 0.0042 * H, 5))
    laco.append(rod([kn] + [superficie(T0, s * (0.05 + 0.09 * t), 0.497 - 0.115 * t, 0.012) for t in (0.3, 0.6, 1.0)], 0.0045 * H, 5))
vc('laco', merge(*laco), FITA, 'coat', L.WC)

# ================================================================ JAQUETA preta curta: fechada na barriga, caída do ombro esquerdo
TOPO = [(-180, 0.597), (-60, 0.597), (-46, 0.57), (-32, 0.46), (-18, 0.33), (0, 0.215), (24, 0.262), (52, 0.335), (80, 0.375), (110, 0.405), (140, 0.47), (165, 0.565), (180, 0.597)]
ztop = lambda a: lk((a + 180) % 360 - 180, TOPO)
N, BAIXO = 66, 0.062
grid = []
for i in range(21):
    t = i / 20
    row = []
    for j in range(N + 1):
        a = -180 + 367 * j / N  # sobrepõe um pouco: sem fresta nas costas
        z = ztop(a) + (BAIXO - ztop(a)) * t
        sol = 0.014 + 0.014 * smoothstep(0.42, 0.2, z)
        solto = smoothstep(20, 90, a) * smoothstep(178, 120, a) * smoothstep(0.55, 0.0, t)  # o lado caído afasta do corpo
        row.append(superficie(T0, a * D2R, z, sol + 0.03 * solto))
    grid.append(row)
for _ in range(3):
    grid = [grid[0]] + [[grid[i][j] * 0.5 + (grid[i - 1][j] + grid[i + 1][j]) * 0.25 for j in range(N + 1)] for i in range(1, 20)] + [grid[-1]]


def pano(p):
    z, a = (p.z - hz) / H, math.atan2(p.x, -p.y)
    # o pano junta em pregas na barriga, puxado para o lado caído
    k = smoothstep(0.42, 0.14, z)
    return H * (0.0095 * k * 1.5 * (ridge(z * 40 - a * 2 + n3(p, 6) * 1.6, 2) - 0.4) + 0.0075 * (1 - k) * (ridge(z * 14 + a * 3 + n3(p, 5) * 1.6, 2) - 0.4))


jaq = b.add('jaqueta', shell_grid(grid, 0.01 * H), m['coat'], region='body', subdiv=0, weight_fn=L.WC)
relief(jaq, pano)


def pinta(o, c0, c1, fn=pano, k=90):
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    x0, x1 = lin(c0), lin(c1)
    for v in o.data.vertices:
        c = x0.lerp(x1, max(0.0, min(1.0, fn(v.co) / H * k)))
        ca.data[v.index].color = (c[0], c[1], c[2], 1)


pinta(jaq, JAQ, JAQ_L)
vc('jaqBarra', rod(grid[-1], 0.012 * H, 7, flat=(outward((0, 0)), 0.9)), JAQ, 'coat', L.WC)
TJ = arvores(jaq)
# a LAPELA direita, larga e em pé no pescoço, e a dobra que cai do lado esquerdo
rows, ed = [], []
for i in range(15):
    t = i / 14
    a0 = -4 - 48 * t
    w = lk(t, [(0, 4), (0.3, 26), (0.62, 44), (0.74, 58), (0.8, 40), (1, 34)])
    row = []
    for j in range(7):
        u = j / 6
        a = a0 - w * u
        z = ztop(a0) - 0.006 + (0.05 * t - 0.085 * (1 - t)) * u * (1 if t < 0.8 else 0.3)
        row.append(superficie(TJ + T0, a * D2R, min(z, 0.6), 0.012 + 0.012 * math.sin(math.pi * min(1, u * 1.15)) + 0.006 * u))
    rows.append(row[::-1])
    ed.append(row[-1])
vc('lapela', shell_grid(rows, 0.009 * H), JAQ, 'coat', L.WC)
vc('lapelaBorda', rod(ed, 0.005 * H, 5), JAQ_L, 'coat', L.WC)
for t in (6, 9):
    c = rows[t][2]
    vc(f'botao{t}', ellipsoid(tuple(c + D(-0.75) * 0.009 * H), (0.009 * H, 0.009 * H, 0.009 * H), 8, 6), OURO, 'metal', L.WC)
rows, ed = [], []
for i in range(25):
    a = -2 + 150 * i / 24
    w = 0.02 + 0.078 * smoothstep(-2, 40, a) * (1 - 0.35 * smoothstep(70, 148, a))
    row = [superficie(TJ, a * D2R, ztop(a) + 0.004 - w * j / 4, 0.01 + 0.013 * math.sin(math.pi * min(1, j / 4 * 1.1)) + 0.016 * smoothstep(20, 90, a) * smoothstep(150, 110, a)) for j in range(5)]
    rows.append(row)
    ed.append(row[-1])
vc('dobra', shell_grid(rows, 0.01 * H), JAQ, 'coat', L.WC)
vc('dobraBorda', rod(ed, 0.005 * H, 5), JAQ_L, 'coat', L.WC)
# a GOLA em pé atrás do pescoço, só no lado vestido
rows = []
for z, rx, ry in [(0.585, 0.112, 0.102), (0.625, 0.1, 0.094), (0.652, 0.112, 0.104), (0.628, 0.138, 0.128), (0.592, 0.156, 0.142)]:
    rows.append([Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + (z - 0.045 * max(0, math.cos(a)) - 0.05 * smoothstep(-3.0, -3.6, a)) * H)) for a in [-0.85 - 2.75 * i / 26 for i in range(27)]])
vc('gola_jaq', shell_grid(rows, 0.009 * H), JAQ, 'coat', L.WT, sub=1)
vc('gola_jaqBorda', rod(rows[-1], 0.005 * H, 5), JAQ_L, 'coat', L.WT)
# as MANGAS: a direita desde o ombro; a esquerda começa no meio do braço, embolada. As duas dobradas mostrando o FORRO
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    wa = lambda p, r='arm' + side: auto_weights(sk, p, r)
    C = Clay(0.03)
    if side == 'R':
        C.chain([Vector((sx * 0.085 * H, 0.004 * H, s.z - 0.006 * H)), Vector((s.x - sx * 0.02 * H, 0, s.z - 0.046 * H)), s.lerp(e, 0.35), s.lerp(e, 0.7), e, e.lerp(h, 0.24)], [0.05 * H, 0.071 * H, 0.074 * H, 0.071 * H, 0.071 * H, 0.071 * H])
        o = L.part('armR')  # o braço por baixo da manga sai: sobra só o antebraço
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > e.z + 0.01 * H], context='FACES')
        bm.to_mesh(o.data); bm.free()
    else:
        C.chain([s.lerp(e, 0.5) + Vector((-0.012 * H, 0, 0)), s.lerp(e, 0.72), e, e.lerp(h, 0.24)], [0.084 * H, 0.08 * H, 0.074 * H, 0.071 * H])
        C.ell(s.lerp(e, 0.16), (0.062 * H, 0.062 * H, 0.09 * H), neg=True, k=0.012)  # a boca aberta em volta do braço

    def dobras(p, e=e):
        near = math.exp(-((p.z - e.z) / (0.1 * H)) ** 2)
        return 0.0085 * H * (ridge(p.z / H * 19 + math.atan2(p.y, p.x - e.x) * 1.4 + n3(p, 7) * 1.7, 2) - 0.4) * (0.55 + near)
    o = b.add('manga' + side, C.mesh(res=0.0072, smooth=2, target=2000, disp=dobras), m['coat'], region='body', subdiv=0, weight_fn=wa)
    pinta(o, JAQ, JAQ_L, dobras)
    pf, n = [], 24  # o punho virado: um canhão verde-água, aberto e irregular
    for t, r in ((0.16, 0.074), (0.2, 0.082), (0.42, 0.079), (0.46, 0.074), (0.44, 0.066), (0.36, 0.056)):
        c = e.lerp(h, t)
        pf.append([c + D(k / n * TAU) * r * H * (1 + 0.035 * math.sin(k / n * TAU * 5 + t * 9)) + Vector((0, 0, 0.012 * H * math.sin(k / n * TAU + 1))) for k in range(n + 1)])
    vc('punho' + side, shell_grid(pf[::-1], 0.006 * H), lambda p: FORRO if (p.z - e.lerp(h, 0.445).z) > 0 else FORRO_D, 'coat', wa, sub=1)
    for k in (0, 1):
        c = e.lerp(h, 0.26 + 0.11 * k) + D(sx * 0.75) * 0.091 * H
        vc(f'punhoBt{side}{k}', ellipsoid(tuple(c), (0.0085 * H,) * 3, 8, 6), OURO, 'metal', wa)
# o EMBLEMA de asas douradas na manga caída
c = sk['sL'].lerp(sk['eL'], 0.52)
nrm = D(0.95)
c = c + nrm * 0.086 * H
sd = Vector((-nrm.y, nrm.x, 0))
em = [ellipsoid(tuple(c), (0.021 * H, 0.021 * H, 0.025 * H), 12, 8), ellipsoid(tuple(c + nrm * 0.016 * H), (0.011 * H, 0.011 * H, 0.014 * H), 10, 6)]
for s in (1, -1):
    for k in range(4):
        q = c + sd * s * 0.014 * H + Vector((0, 0, (0.012 - 0.01 * k) * H))
        em.append(rod([q, q + sd * s * (0.026 - 0.003 * k) * H + Vector((0, 0, (0.02 - 0.012 * k) * H)) - nrm * 0.004 * H, q + sd * s * (0.044 - 0.007 * k) * H + Vector((0, 0, (0.042 - 0.017 * k) * H)) - nrm * 0.02 * H], [0.009 * H, 0.0075 * H, 0.002 * H], 6))
vc('emblema', merge(*em), OURO, 'metal', lambda p: {'sL': 1.0}, var=0.25)

# o OMBRO ESQUERDO nu: a clavícula e o deltoide numa massa só (o braço do corpo-base acaba num corte reto)
sL = sk['sL']
OM = Clay(0.035).chain([P(0.03, 0.012, 0.575), P(0.1, 0.008, 0.572), sL + Vector((-0.02 * H, 0, -0.012 * H))], [0.034 * H, 0.037 * H, 0.05 * H]).ell(sL + Vector((-0.004 * H, 0, -0.022 * H)), (0.075 * H, 0.074 * H, 0.088 * H))


def ws(p):
    k = smoothstep(0.08 * H, 0.2 * H, p.x) * 0.85
    return {'sL': k, 'chest': 1 - k}


b.add('ombro', OM.mesh(res=0.0075, smooth=3, target=900), m['skin'], region='body', subdiv=0, weight_fn=ws)
o = L.part('armL')  # o corte reto some dentro do ombro
for v in o.data.vertices:
    if v.co.z > sL.z - 0.01 * H:
        k = min(1.0, (v.co.z - sL.z + 0.01 * H) / (0.05 * H))
        v.co.x = sL.x + (v.co.x - sL.x) * (1 - 0.6 * k); v.co.y *= 1 - 0.6 * k; v.co.z -= 0.035 * H * k

# ================================================================ PESCOÇO: a gargantilha com a argola
g = [Vector((math.sin(a) * 0.0595 * H, -math.cos(a) * 0.0595 * H, hz + (0.668 - 0.008 * math.cos(a)) * H)) for a in [k / 24 * TAU for k in range(25)]]
NK = arvores(L.part('neck'))
g = [superficie(NK, k / 24 * TAU, 0.664 - 0.008 * math.cos(k / 24 * TAU), 0.004) for k in range(25)]
vc('gargantilha', rod(g, 0.011 * H, 6, caps=False, flat=(outward((0, 0)), 0.4)), '#8c2a2c', 'leather', lambda p: auto_weights(sk, p, 'neck'))
q = g[0] + Vector((0, -0.007 * H, -0.014 * H))
vc('argola', rod([q + Vector((math.cos(t) * 0.0115 * H, 0, math.sin(t) * 0.0135 * H)) for t in [k / 14 * TAU for k in range(15)]], 0.003 * H, 6, caps=False), OURO, 'metal', lambda p: auto_weights(sk, p, 'neck'))

# ================================================================ SUSPENSÓRIOS de couro (o esquerdo aparece inteiro)
TB = arvores(L.shirt, L.part('torso'), jaq)
for s in (1, -1):
    cam = [superficie(T0, s * a, z, 0.008) for a, z in ((0.62, 0.3), (0.62, 0.4), (0.66, 0.48), (0.78, 0.55))]
    top = P(s * 0.094, 0.0, 0.618)
    tras = [superficie(T0, s * (math.pi - a), z, 0.008) for a, z in ((0.75, 0.55), (0.6, 0.45), (0.45, 0.3))]
    path = cam + [top] + tras
    vc(f'suspensorio{s}', rod([catmull(path, i / 26) for i in range(27)], 0.0165 * H, 6, flat=(lambda p: Vector((p.x * 0.8, p.y * 1.5, max(0.0, p.z - hz - 0.54 * H) * 5)), 0.28)), COURO, 'leather', L.WC, var=0.2)
f = superficie(T0, 0.63, 0.43, 0.016)
vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.02, -0.013), (0.02, -0.013), (0.02, 0.013), (-0.02, 0.013), (-0.02, -0.013))], 0.0035 * H, 5), 0.63, f), OURO, 'metal', L.WC)

# ================================================================ CALÇA verde-acinzentada, larga, dobrada no meio da canela
def WP(p):
    """cada lado com a sua perna; no meio das coxas as duas se misturam"""
    k = smoothstep(-0.03 * H, 0.03 * H, p.x)
    wl_, wr_ = auto_weights(sk, p, 'legL'), auto_weights(sk, p, 'legR')
    w = {q: wl_.get(q, 0) * k + wr_.get(q, 0) * (1 - k) for q in {*wl_, *wr_}}
    u = smoothstep(hz - 0.06 * H, hz + 0.03 * H, p.z)
    t = L.WT(p)
    return {q: w.get(q, 0) * (1 - u) + t.get(q, 0) * u for q in {*w, *t}}


def rugas(p):
    side = 'L' if p.x > 0 else 'R'
    k, f = sk['k' + side], sk['foot' + side]
    joe = math.exp(-((p.z - k.z) / (0.09 * H)) ** 2)
    bar = math.exp(-((p.z - k.lerp(f, 0.5).z - 0.045 * H) / (0.075 * H)) ** 2)  # o pano embola em cima da dobra
    a = math.atan2(p.x - k.x, -(p.y - k.y))
    return H * (0.012 * (ridge(p.z / H * 13 + math.sin(a * 2) * 1.6 + n3(p, 6) * 2, 2) - 0.4) * (0.4 + joe) + 0.017 * bar * (ridge(p.z / H * 36 + math.sin(a) * 1.8 + n3(p, 8) * 1.7, 2) - 0.4))


# TRÊS peças: o quadril e uma perna de cada lado, com folga no meio (numa peça só as pernas fundiam e viravam saia no passo)
calca = b.add('calca', Clay(0.03).ell(P(0, 0.004, -0.02), (0.189 * H, 0.134 * H, 0.112 * H)).mesh(res=0.0085, smooth=1, target=1400, disp=rugas), m['pants'], region='body', subdiv=0, weight_fn=WP)
pernas = {}
for side in ('L', 'R'):
    sx = Vector(((1 if side == 'L' else -1) * H, 0, 0))
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    C = Clay(0.03).chain([l + sx * 0.012 + Vector((0, 0.004 * H, 0.02 * H)), l.lerp(k, 0.35) + sx * 0.017, l.lerp(k, 0.75) + sx * 0.014, k + sx * 0.012, k.lerp(f, 0.5) + sx * 0.01], [0.094 * H, 0.1 * H, 0.096 * H, 0.094 * H, 0.09 * H])
    pernas[side] = b.add('calca' + side, C.mesh(res=0.0085, smooth=2, target=2600, disp=rugas), m['pants'], region='body', subdiv=0, weight_fn=lambda p, r='leg' + side: auto_weights(sk, p, r))
o = L.part('pantsHips')
b.parts.remove(o); bpy.data.objects.remove(o)
o = L.part('torso')  # o quadril de pele por baixo da calça sai
bm = bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < hz + 0.02 * H], context='FACES')
bm.to_mesh(o.data); bm.free()
wl = {}
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    wl[side] = (lambda p, r='leg' + side: auto_weights(sk, p, r))
    for t, r, th in ((0.5, 0.09, 0.018), (0.555, 0.086, 0.014)):
        c = k.lerp(f, t) + Vector((sx * 0.01 * H, 0, 0))
        b.add(f'barra{side}{t}', rod([c + D(q / 22 * TAU) * r * H + Vector((0, 0, 0.004 * H * math.sin(q / 22 * TAU * 3 + sx))) for q in range(23)], th * H, 8, caps=False), m['pants'], region='body', subdiv=0, weight_fn=wl[side])
    # a perna de dentro vira MEIA: vermelha na direita, verde-água na esquerda, canelada
    o = L.part('leg' + side)
    b.parts.remove(o); bpy.data.objects.remove(o)
    ms = [c_ for c_ in (k.lerp(f, 0.5), k.lerp(f, 0.7), k.lerp(f, 0.78))]
    M_ = Clay(0.02).chain(ms, [0.062 * H, 0.055 * H, 0.05 * H]).mesh(res=0.0075, smooth=1, target=900, disp=lambda p, k=k: 0.0028 * H * (ridge(math.atan2(p.x - k.x, -(p.y - k.y)) * 11, 1) - 0.5))
    vc('meia' + side, M_, FORRO if side == 'L' else '#b3262e', 'coat', wl[side])

# ================================================================ BOTINAS de couro com a aba caramelo e a tira
L.shoes(m['shoe'], m['sole'], toe=m['toe'], lace=m['toe'], shaft=0.03)
for side in ('L', 'R'):
    f = sk['foot' + side]
    wk = lambda p, r='k' + side: auto_weights(sk, p, r)
    c = f + Vector((0, 0.01 * H, 0.098 * H))
    n = 22
    aba = [[c + Vector((math.sin(q / n * TAU) * r * H, -math.cos(q / n * TAU) * (r + 0.004) * H, (dz - 0.014 * math.cos(q / n * TAU)) * H)) for q in range(n + 1)] for r, dz in ((0.055, 0.012), (0.066, 0.018), (0.073, 0.0), (0.074, -0.03))]
    vc('aba' + side, shell_grid(aba[::-1], 0.006 * H), CARAM, 'leather', wk, var=0.15)
    TS = arvores(L.part('shoe' + side))
    tira = []
    for q in range(17):
        a = -1.9 + 3.8 * q / 16
        o_ = Vector((f.x, f.y - 0.045 * H, f.z + 0.01 * H))
        d = Vector((math.sin(a), 0.12 * math.cos(a), math.cos(a)))
        hit = TS[0].ray_cast(o_ + d * 0.2 * H, -d)[0]
        if hit is not None:
            tira.append(hit + d * 0.004 * H)
    vc('tira' + side, rod(tira, 0.0115 * H, 6, flat=(lambda p, o_=o_: p - o_, 0.35)), COURO_D, 'leather', wk)
    q = tira[11 if side == 'L' else 5]
    vc('tiraFiv' + side, ellipsoid(tuple(q), (0.011 * H, 0.011 * H, 0.009 * H), 8, 6), OURO, 'metal', wk)

# ================================================================ CINTO DE EQUIPAMENTO
TC = arvores(calca, L.part('torso'), jaq, pernas['L'], pernas['R'])
TL = {q: arvores(pernas[q]) for q in pernas}
WB = L.WT
zc = [0.088, 0.075, 0.03, 0.017]
cint = [[superficie(TC[:3], q / 44 * TAU, z, o_) for q in range(45)] for z, o_ in zip(zc, (0.008, 0.014, 0.014, 0.008))]
med = [[(cint[0][q] + cint[3][q]) / 2 for q in range(45)]]
for r in cint:  # uma cinta lisa: o mesmo raio em toda a altura
    for q in range(45):
        rr = max(Vector((c_[q].x, c_[q].y)).length for c_ in cint)
        d = Vector((r[q].x, r[q].y, 0)).normalized()
        r[q] = Vector((d.x * rr, d.y * rr, r[q].z))
vc('cinto', shell_grid(cint[::-1], 0.007 * H), COURO, 'leather', WB, var=0.2)
for r_ in (0, 3):
    vc(f'cintoCost{r_}', rod(cint[r_], 0.0045 * H, 5, caps=False), CARAM, 'leather', WB)
anel = lambda a: cint[1][int(round((a % TAU) / TAU * 44))]


def cartucheira(nome, a, z, w, h, d=0.045, wf=WB, base=None, cor=COURO):
    """bolsa de couro com a tampa, o debrum caramelo, a presilha e o cravo dourado"""
    c = (base or Vector((anel(a).x, anel(a).y, hz + z * H))) + D(a) * d * 0.42 * H
    vc(nome, gira(bloco(w, d, h), a, c), cor, 'leather', wf, var=0.22)
    tp = c + Vector((0, 0, h * 0.26 * H))
    vc(nome + 'T', gira(bloco(w * 1.08, d * 1.14, h * 0.52), a, tp), COURO_D if cor == COURO else COURO, 'leather', wf, var=0.2)
    y = -d * 0.6 * H
    z0 = -h * 0.26 * H
    vc(nome + 'D', gira(rod([Vector((x * w * 0.54 * H, y * (1 - 0.1 * abs(x)), z0 + 0.004 * H * abs(x))) for x in (-1, -0.6, 0, 0.6, 1)], 0.004 * H, 5), a, tp), CARAM, 'leather', wf)
    vc(nome + 'P', gira(box((0, y, z0 * 0.7), (0.016 * H, 0.007 * H, h * 0.42 * H)), a, tp), CARAM, 'leather', wf)
    vc(nome + 'C', ellipsoid(tuple(tp + Matrix.Rotation(a, 3, 'Z') @ Vector((0, y - 0.004 * H, z0 * 0.9))), (0.0065 * H,) * 3, 8, 6), OURO, 'metal', wf)


for i, (a, z, w, h, d) in enumerate(((-0.62, 0.03, 0.088, 0.1, 0.05), (-1.2, 0.025, 0.082, 0.112, 0.05), (0.62, 0.035, 0.088, 0.096, 0.05), (1.2, 0.03, 0.08, 0.105, 0.048), (2.05, 0.035, 0.085, 0.09, 0.042), (3.14, 0.04, 0.1, 0.08, 0.036), (-2.5, 0.035, 0.08, 0.09, 0.042))):
    cartucheira(f'cart{i}', a, z, w, h, d)
# o RADAR redondo, dourado, de tela verde, pendurado no meio
rc = Vector((0, anel(0).y - 0.018 * H, hz + 0.004 * H))
fr = Vector((0, -1, 0))
vc('radar', rod([rc - fr * 0.008 * H, rc + fr * 0.012 * H], 0.034 * H, 18), OURO, 'metal', WB, var=0.2)
vc('radarTela', rod([rc + fr * 0.011 * H, rc + fr * 0.0155 * H], 0.0265 * H, 18), '#3fae52', 'metal', WB)
vc('radarRisco', merge(rod([rc + fr * 0.017 * H + Vector((-0.02 * H, 0, 0)), rc + fr * 0.017 * H + Vector((0.02 * H, 0, 0))], 0.0018 * H, 4), rod([rc + fr * 0.017 * H, rc + fr * 0.017 * H + Vector((0.012 * H, 0, 0.017 * H))], 0.0022 * H, 4)), '#d8f0a0', 'metal', WB)
vc('radarAlca', rod([rc + Vector((0, 0.002 * H, 0.03 * H)), rc + Vector((0, 0.002 * H, 0.075 * H))], 0.009 * H, 6), COURO_D, 'leather', WB)
# os ÓCULOS DE AVIADOR vermelhos, em pé, presos na jaqueta
for k, z in enumerate((0.222, 0.158)):
    c = superficie(TJ, -0.13, z, 0.034 if k == 0 else 0.022)
    vc(f'lente{k}', ellipsoid(tuple(c), (0.029 * H, 0.0075 * H, 0.029 * H), 14, 8), LENTE, 'metal', L.WC)
    vc(f'aro{k}', rod([c + Vector((math.cos(t) * 0.0295 * H, -0.003 * H, math.sin(t) * 0.0295 * H)) for t in [q / 18 * TAU for q in range(19)]], 0.0036 * H, 5, caps=False), OURO, 'metal', L.WC)
c = superficie(TJ, -0.13, 0.19, 0.034)
vc('ponte', rod([c + Vector((-0.012 * H, 0, 0.004 * H)), c + Vector((-0.012 * H, 0, -0.004 * H))], 0.0035 * H, 5), OURO, 'metal', L.WC)


# o que balança na coxa acompanha a perna
def pend(side):
    return lambda p: {'hips': 1 - smoothstep(hz + 0.0 * H, hz - 0.12 * H, p.z) * 0.7, 'l' + side: smoothstep(hz + 0.0 * H, hz - 0.12 * H, p.z) * 0.7}


def tira_coxa(nome, side, a, z1, larg=0.0105, cor=CARAM):
    e_ = (sk['l' + side].x, sk['l' + side].y)
    c = anel(a)
    pts = [Vector((c.x, c.y, hz + 0.02 * H)) + D(a) * 0.012 * H]
    for q in range(1, 6):
        z = 0.02 + (z1 - 0.02) * q / 5
        pts.append(superficie(TC, a, z, 0.012))
    vc(nome, rod(pts, larg * H, 6, flat=(outward(e_), 0.35)), cor, 'leather', pend(side))
    return pts[-1]


for nome, side, a, z1 in (('pende1', 'R', -0.3, -0.17), ('pende2', 'L', 0.32, -0.2)):
    tira_coxa(nome, side, a, z1)
# a LANTERNA UV preta (etiqueta roxa) e o ALICATE de cabo laranja, pendurados
p0 = superficie(TL['L'], 0.95, -0.1, 0.028, (sk['lL'].x, sk['lL'].y))
up = Vector((0, 0, 1))
vc('uv', rod([p0 - up * 0.075 * H, p0 + up * 0.03 * H, p0 + up * 0.036 * H, p0 + up * 0.066 * H], [0.0155 * H, 0.0155 * H, 0.0215 * H, 0.0235 * H], 12), PRETO, 'metal', pend('L'))
vc('uvFaixa', rod([p0 - up * 0.045 * H, p0 + up * 0.0 * H], 0.0165 * H, 12), '#7c4ab0', 'coat', pend('L'))
b.add('uvLente', ellipsoid(tuple(p0 + up * 0.067 * H), (0.0205 * H, 0.0205 * H, 0.006 * H), 12, 6), m['uv'], region='body', subdiv=0, weight_fn=pend('L'))
vc('uvCorr', rod([p0 + up * 0.06 * H + D(0.95) * 0.0 * H, p0 + up * 0.1 * H - D(0.95) * 0.012 * H], 0.004 * H, 5), FERRO_L, 'metal', pend('L'))
p1 = superficie(TL['L'], 0.12, -0.15, 0.02, (sk['lL'].x, sk['lL'].y))
al = []
for s in (1, -1):
    al.append(rod([p1 + Vector((s * 0.003, 0, 0.0)) * H, p1 + Vector((s * 0.014, 0, 0.03)) * H, p1 + Vector((s * 0.013, 0, 0.075)) * H], [0.0055 * H, 0.0075 * H, 0.006 * H], 6))
vc('alicateCabo', merge(*al), '#d0702a', 'leather', pend('L'))
vc('alicate', merge(rod([p1 + Vector((0, 0, 0.006)) * H, p1 - Vector((0, 0, 0.05)) * H], [0.012 * H, 0.004 * H], 7), ellipsoid(tuple(p1), (0.0125 * H, 0.008 * H, 0.0125 * H), 8, 6)), FERRO_L, 'metal', pend('L'))
# as COXAS: à direita o estojo de curativos enrolado; à esquerda o coldre de duas bolsas; as tiras em volta
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    e_ = (sk['l' + side].x, sk['l' + side].y)
    wt = lambda p, r='l' + side: {r: 1.0}
    for k, z in enumerate((-0.16, -0.245)):
        aro = [superficie(TL[side], q / 26 * TAU, z - (0.035 if side == 'L' else 0) + 0.008 * math.sin(q / 26 * TAU), 0.005, e_) for q in range(27)]
        vc(f'coxa{side}{k}', rod(aro, 0.0115 * H, 6, caps=False, flat=(outward(e_), 0.35)), CARAM if side == 'R' else COURO_D, 'leather', wt)
    a = sx * (0.95 if side == 'R' else 1.35)
    base = superficie(TL[side], a, -0.2 - (0.035 if side == 'L' else 0), 0.004, e_)
    if side == 'R':
        R = Matrix.Rotation(a, 3, 'Z')
        for k in range(4):  # quatro gomos acolchoados
            c = base + D(a) * 0.016 * H + up * (0.05 - 0.036 * k) * H
            vc(f'estojo{k}', gira(rod([Vector((x * 0.055 * H, 0, 0)) for x in (-1, -0.92, 0, 0.92, 1)], [0.012 * H, 0.0225 * H, 0.0235 * H, 0.0225 * H, 0.012 * H], 10), a, c), '#8d6644', 'leather', wt, var=0.2)
        for x in (-0.03, 0.03):
            vc(f'estojoT{x}', gira(rod([Vector((x * H, -0.03 * H, 0.07 * H)), Vector((x * H, -0.043 * H, 0)), Vector((x * H, -0.03 * H, -0.08 * H))], 0.0065 * H, 5), a, base + D(a) * 0.004 * H), COURO_D, 'leather', wt)
    else:
        cartucheira('coldre0', a, 0, 0.084, 0.085, 0.046, wt, base + up * 0.036 * H)
        cartucheira('coldre1', a, 0, 0.08, 0.08, 0.05, wt, base - up * 0.056 * H, '#8d6644')
# a CAIXA de metal com a alça comprida e as bolsinhas, no quadril direito, atrás do braço
ac = -2.0
cx = Vector((anel(ac).x, anel(ac).y, hz - 0.11 * H)) + D(ac) * 0.052 * H
wx = lambda p: {'hips': 1.0}
vc('caixa', gira(bloco(0.15, 0.085, 0.15), ac, cx), FERRO, 'metal', wx, var=0.12)
vc('caixaTampa', gira(bloco(0.156, 0.091, 0.03), ac, cx + up * 0.066 * H), FERRO_L, 'metal', wx)
vc('caixaFecho', gira(box((0, -0.046 * H, 0.045 * H), (0.026 * H, 0.008 * H, 0.03 * H)), ac, cx), OURO, 'metal', wx)
cartucheira('caixaB0', ac, 0, 0.08, 0.075, 0.04, wx, cx + D(ac) * 0.036 * H - up * 0.055 * H - Matrix.Rotation(ac, 3, 'Z') @ Vector((0.036 * H, 0, 0)))
cartucheira('caixaB1', ac, 0, 0.07, 0.07, 0.04, wx, cx + D(ac) * 0.036 * H - up * 0.06 * H + Matrix.Rotation(ac, 3, 'Z') @ Vector((0.042 * H, 0, 0)))
alca = [cx + up * 0.07 * H] + [superficie(TJ + T0, a, z, 0.016) for a, z in ((-2.05, 0.09), (-2.1, 0.25), (-2.15, 0.42), (-2.2, 0.53))] + [P(-0.115, 0.01, 0.632)] + [superficie(TJ + T0, a, z, o_) for a, z, o_ in ((-0.95, 0.545, 0.03), (-1.12, 0.42, 0.034), (-1.25, 0.28, 0.024), (-1.42, 0.12, 0.02))] + [cx + up * 0.07 * H - Matrix.Rotation(ac, 3, 'Z') @ Vector((-0.06 * H, 0, 0))]
vc('alca', rod([catmull(alca, i / 40) for i in range(41)], 0.014 * H, 6, flat=(lambda p: Vector((p.x, p.y, max(0.0, p.z - hz - 0.56 * H) * 6)), 0.3)), CARAM, 'leather', L.WC, var=0.15)

# ================================================================ ANTEBRAÇO ESQUERDO: o walkie-talkie com as tiras, a luva
eL, hL = sk['eL'], sk['handL']
wf = lambda p: auto_weights(sk, p, 'armL')
aw = 1.25
wc = eL.lerp(hL, 0.68) + D(aw) * 0.056 * H
vc('walkie', gira(bloco(0.052, 0.034, 0.115), aw, wc), FERRO, 'metal', wf, var=0.1)
vc('walkieTela', gira(box((0, -0.0175 * H, 0.03 * H), (0.034 * H, 0.004 * H, 0.026 * H)), aw, wc), '#26313a', 'metal', wf)
vc('walkieFone', gira(merge(*[box((0, -0.0175 * H, (-0.012 - 0.01 * k) * H), (0.032 * H, 0.004 * H, 0.004 * H)) for k in range(4)]), aw, wc), PRETO, 'metal', wf)
vc('walkieAnt', gira(rod([Vector((0.016 * H, 0, 0.055 * H)), Vector((0.016 * H, 0, 0.1 * H))], 0.0045 * H, 6), aw, wc), PRETO, 'metal', wf)
AR = arvores(L.part('armL'))
for t in (0.56, 0.78):
    c = eL.lerp(hL, t)
    z = (c.z - hz) / H
    vc(f'walkieT{t}', rod([superficie(AR, q / 18 * TAU, z, 0.005, (c.x, c.y)) for q in range(19)], 0.0095 * H, 6, caps=False, flat=(outward((c.x, c.y)), 0.4)), COURO_D, 'leather', wf)
c = eL.lerp(hL, 0.93)
b.add('luvaCano', rod([eL.lerp(hL, 0.86), c, hL], [0.047 * H, 0.043 * H, 0.04 * H], 16), m['glove'], region='body', subdiv=0, weight_fn=wf)
vc('luvaFaixa', rod([c + D(q / 16 * TAU) * 0.045 * H for q in range(17)], 0.006 * H, 6, caps=False), FORRO, 'coat', wf)
for k in range(3):
    c = hL + Vector((0.027 * H, (-0.02 + 0.018 * k) * H, -0.058 * H))
    vc(f'luvaCr{k}', ellipsoid(tuple(c), (0.0055 * H,) * 3, 8, 6), OURO, 'metal', lambda p: {'handL': 1.0})

# decote e cavas da blusa: abre a gola e solta o ombro esquerdo
L.neckline(lambda x, z, fr_: z > 0.585)

# ================================================================ CABELO: chanel liso castanho-avermelhado, franja inteira, a faixa
bpy.context.view_layer.update()
L.hair_tools((0, 74))
Z = hc[2]


def low(a):
    aa = abs(a)
    return lk(aa, [(0, 40.0), (42, 33.0), (60, 20.0), (74, 10.0), (90, 12.0), (106, 0.0), (128, -22.0), (180, -34.0)])


L.cap(low, m['hair'], 0.03)
main, hi = [], []
for a in [x * s for x in range(100, 176, 12) for s in (1, -1)] + [180]:  # a cortina reta até o ombro, por trás da orelha
    d = L.dir(a, 0)
    zt = -0.225 + random.uniform(-0.013, 0.01)
    q3 = L.on(a, -8, 0.034)
    end = Vector((hc[0] + d.x * 0.136 * H, hc[1] + d.y * 0.14 * H, Z + zt * H))
    main.append(L.lock([L.from_part(a, 28, 0.2, 0.032), L.from_part(a, 28, 0.6, 0.041), L.on(a, 24, 0.044), q3, q3.lerp(end, 0.5) + Vector((d.x, d.y, 0)) * 0.012 * H, end], 0.031 + random.uniform(-0.002, 0.003), 7, 0.4, r0=0.4, tip=0.16, full=0.84))
for a in [x * s for x in (110, 131, 152, 171) for s in (1, -1)]:  # fios mais claros
    d = L.dir(a, 0)
    end = Vector((hc[0] + d.x * 0.152 * H, hc[1] + d.y * 0.156 * H, Z + (-0.2 + random.uniform(-0.02, 0.015)) * H))
    hi.append(L.lock([L.from_part(a, 28, 0.45, 0.044), L.on(a, 28, 0.053), L.on(a + 2, -6, 0.047), end], 0.0085, 6, 0.6, r0=0.2))
for s in (1, -1):  # penteado para trás, passando por cima da orelha; e a mecha solta na frente dela
    for k in range(3):
        u = k / 2
        pts = [L.on(s * (40 + 8 * u), 60 + 6 * u, 0.028), L.on(s * (64 + 4 * u), 40 + 10 * u, 0.034), L.on(s * (86 + 2 * u), 22 + 10 * u, 0.037), L.on(s * 104, 6 + 8 * u, 0.038), L.on(s * 116, -14, 0.034)]
        e_ = pts[-1]
        pts.append(Vector((e_.x * 0.98, e_.y, Z - (0.2 + 0.01 * u) * H)))
        main.append(L.lock(pts, 0.024, 7, 0.42, tip=0.1))
    for a, zt, r in ((62, -0.115, 0.0165), (70, -0.17, 0.0175)):
        t = L.on(s * a, -20, 0.014)
        main.append(L.lock([L.on(s * 40, 58, 0.03), L.on(s * (a - 6), 34, 0.032), L.on(s * a, 8, 0.022), t, Vector((t.x * 0.97, t.y - 0.002 * H, Z + zt * H))], r, 6, 0.45, tip=0.05))
# a FRANJA: mechas pontudas e separadas, cada uma com o seu comprimento, até a sobrancelha
for a, el, r, de in ((-52, 8, 0.02, 4), (-41, 15, 0.021, 3), (-30, 9, 0.0205, -4), (-20, 17, 0.02, 3), (-10, 11, 0.02, -3), (0, 18, 0.019, 3), (9, 10, 0.02, 4), (19, 17, 0.02, -3), (30, 10, 0.0205, 4), (41, 16, 0.021, -3), (52, 7, 0.02, -4)):
    main.append(L.lock([L.on(a * 0.6, 66, 0.026), L.on(a * 0.8, 52, 0.041), L.on(a * 0.95, 36, 0.039), L.on(a, 24, 0.028), L.on(a + de, el, 0.019)], r, 7, 0.45, r0=0.7, tip=0.03, full=0.5))
for a, el in ((-35, 20), (-14, 22), (14, 21), (36, 21)):
    hi.append(L.lock([L.on(a * 0.7, 58, 0.044), L.on(a * 0.9, 42, 0.053), L.on(a, 28, 0.043), L.on(a + 2, el, 0.031)], 0.007, 6, 0.6, r0=0.2))
b.add('hair_main', merge(*main), m['hair'], region='head', subdiv=0)
b.add('hair_lights', merge(*hi), m['hair_hi'], region='head', subdiv=0)
# a FAIXA verde-água atrás da franja, de orelha a orelha, com o nó e as duas pontas em pé
Tcab = [L.part('hair_cap'), L.part('hair_main')]
U = Vector((0, -math.cos(66 * D2R), math.sin(66 * D2R)))
hcV = Vector(hc)
path = hug(Tcab, [hcV + (Vector((1, 0, 0)) * math.cos(t) + U * math.sin(t)) * 0.1 for t in [0.1 + (math.pi - 0.2) * k / 34 for k in range(35)]], 0.004 * H, center=hcV)
for _ in range(2):
    path = [path[0]] + [(path[i - 1] + path[i] * 2 + path[i + 1]) / 4 for i in range(1, 34)] + [path[-1]]
path = [p - (p - hcV).normalized() * 0.022 * H * (1 - smoothstep(0, 5, min(i, 34 - i))) for i, p in enumerate(path)]
fora = lambda p: p - hcV
vc('faixa', rod(path, [0.024 * H * (0.55 + 0.45 * smoothstep(0, 6, min(i, 34 - i))) for i in range(35)], 8, flat=(fora, 0.3)), FORRO, 'coat', region='head')
vc('faixaVinco', rod([p + (p - hcV).normalized() * 0.006 * H for p in path[4:31]], 0.004 * H, 5), FORRO_D, 'coat', region='head')
no = path[18] + (path[18] - hcV).normalized() * 0.012 * H
vc('no', ellipsoid(tuple(no), (0.022 * H, 0.02 * H, 0.018 * H), 10, 8), FORRO, 'coat', region='head')
for s in (1, -1):
    pt = [no, no + Vector((s * 0.034, -0.012, 0.034)) * H, no + Vector((s * 0.066, -0.004, 0.078)) * H, no + Vector((s * 0.098, 0.01, 0.112)) * H]
    vc(f'ponta{s}', rod([catmull(pt, i / 9) for i in range(10)], [r * H for r in (0.01, 0.017, 0.022, 0.0245, 0.025, 0.023, 0.019, 0.014, 0.008, 0.0015)], 8, flat=(lambda p: Vector((0, -1, 0.25)), 0.28)), FORRO, 'coat', region='head')
# o brinco pequeno de ouro
for s in (1, -1):
    vc(f'brinco{s}', ellipsoid((s * 0.137 * H, hc[1] - 0.006 * H, Z - 0.062 * H), (0.0065 * H, 0.0065 * H, 0.01 * H), 8, 6), OURO, 'metal', region='head')
b.export(OUT)
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: -len(o.data.polygons))[:9]:
    print('EXPORTADO', o.name, len(o.data.polygons))
print('EXPORTADO', OUT, 'tris', sum(len(p.vertices) - 2 for o in b.parts for p in o.data.polygons))
