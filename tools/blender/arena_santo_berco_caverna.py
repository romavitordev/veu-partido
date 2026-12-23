"""
A CAVERNA CENTRAL — public/arenas/santo_berco_caverna.glb (Santo Berço, Ato 4)
Cânone (wiki, "O Segredo na Floresta", ep. 15 e 16): a boca enorme e enevoada no meio do Labirinto; LODO preto escorrendo
nas paredes e um coração batendo longe; a bifurcação; o corredor das SEIS CELAS (salas brancas acolchoadas, com ralo no chão
e o Símbolo na parede); ao lado, um labirinto pequeno e torto que acaba na pedra coberta de lodo com a MOCHILA; no fundo, a
ÁREA DO SANTO, uma sala enorme de luz vermelha. PROPOSTA: as medidas e o traçado (docs/SANTO-BERCO-FASE.md).

As medidas são as de src/pve/caverna.js (RECTS, CELLS), em coordenadas LOCAIS: o jogo põe o .glb no lugar. As grades das
celas, o coração, o Símbolo do chão, a mochila, as luzes e a colisão são do jogo.
A rocha é uma casca só: a planta em quadrados de 0,5 m, as paredes empurradas PARA FORA por ruído (a colisão reta nunca fica
dentro da pedra) e o teto em abóbada. O lodo é a mesma casca, um pouco para dentro onde o ruído dele passa do limite.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from arena_lib import *
from lib import material, TAU
from mathutils import Vector, noise

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'santo_berco_caverna.glb'
random.seed(1516)
start()
R = random.uniform
G = 0.5
WT = 2.4  # a altura da parede; daí para cima é abóbada

RECTS = [
    (-7, 7, 22, 38), (-6, 6, 10, 23),  # a boca e a bifurcação
    (5.5, 13, 13, 17),  # o beco dos riscos (leste)
    (-2.5, 2.5, -25.5, 11),  # o corredor das celas
    # o labirinto pequeno: passagens de 4 m (com 3 m a câmera ficava colada na rocha; dono, 2026-12-23)
    (-18, -5.5, 13, 17), (-18, -14, 13, 27.5), (-28, -14, 23.5, 27.5), (-28, -24, 9.5, 27.5), (-24.5, -20, 17, 21),
    (-37, -24, 9.5, 13.5), (-31, -27, 3, 13.5), (-37, -33, 9.5, 22), (-22.5, -18.5, 26.5, 33), (-40, -30, 21, 31),
    (-24, 24, -70, -31), (-17, 17, -77, -25),  # a Área do Santo (dono, 2026-12-23: "deve ser maior, ter mais espaço para batalha")
]
CELLS = [(s, z) for z in (5, -3.5, -12) for s in (-1, 1)]
CX0, CX1, CHW, CH = 3.3, 7.7, 2.2, 3.0  # cela: do batente ao fundo, meia largura, altura

M = {
    'rock': material('cave_rock', '#3a302a', 1.0),
    'dirt': material('cave_dirt', '#4a3a2c', 1.0),
    'stone': material('cave_stone', '#2e2824', 1.0),
    'lodo': material('lodo_caverna', '#08090a', 0.12),
    'pad': material('cela_almofada', '#d6d6ce', 0.85),
    'padf': material('cela_chao', '#c2c2ba', 0.8),
    'seam': material('cela_costura', '#8e8e86', 0.9),
    'steel': material('cela_batente', '#4a4e50', 0.5, metal=0.5),
    'drain': material('cela_ralo', '#1a1c1c', 0.5, metal=0.4),
    'lamp': material('glow_cela', '#f4f6ff', 0.4, emission='#e8ecff', strength=1.6),
    'mark': material('cela_simbolo', '#5a1512', 0.8),
    'scratch': material('risco_caverna', '#a89a86', 0.9),
    'fogw': material('glow_nevoa_boca', '#dfe4e6', 1.0, emission='#cdd4d8', strength=1.0),
    'bone': material('osso_caverna', '#9a9078', 0.8),
}
n = 0


def nm(p):
    global n
    n += 1
    return f'{p}_{n}'


def bx(m, pos, size, ry=0.0, bevel=0.0, rx=0.0, rz=0.0):
    return box(nm('bx'), pos, size, M[m], rot_y=ry, bevel=bevel, rot_x=rx, rot_z=rz)


def mesh(m, verts, faces, smooth=True, name=None, recalc=False):
    me = bpy.data.meshes.new(name or nm('m'))
    me.from_pydata([B(*v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(M[m])
    if recalc:
        bmesh_recalc(o)
    for f in me.polygons:
        f.use_smooth = smooth
    return o


def hose(m, pts, rs, seg=8, name=None):
    """tubo orgânico pelos pontos (raízes de lodo, estalactites tortas)"""
    P = [Vector(p) for p in pts]
    V, F = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = d.cross(Vector((0.31, 0.2, 0.93))).normalized()
        c = d.cross(a)
        r = rs[i] if isinstance(rs, (list, tuple)) else rs
        for k in range(seg):
            t = k / seg * TAU
            V.append(tuple(p + (a * math.cos(t) + c * math.sin(t)) * r))
    for i in range(len(P) - 1):
        for k in range(seg):
            q = (k + 1) % seg
            F.append((i * seg + k, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + k))
    F.append(tuple(range(seg)))
    F.append(tuple(range((len(P) - 1) * seg, len(P) * seg)))
    return mesh(m, V, F, name=name, recalc=True)


# ================================================================ a planta em quadrados
cells = set()
for x0, x1, z0, z1 in RECTS:
    for i in range(round(x0 / G), round(x1 / G)):
        for j in range(round(z0 / G), round(z1 / G)):
            cells.add((i, j))
corners = {(i + a, j + b) for i, j in cells for a in (0, 1) for b in (0, 1)}
edges = []  # (corner a, corner b, normal para fora)
for i, j in cells:
    for (di, dj, a, b) in ((1, 0, (i + 1, j), (i + 1, j + 1)), (-1, 0, (i, j + 1), (i, j)), (0, 1, (i + 1, j + 1), (i, j + 1)), (0, -1, (i, j), (i + 1, j))):
        if (i + di, j + dj) not in cells:
            edges.append((a, b, (di, dj)))
nrm = {}
for a, b, d in edges:
    for c in (a, b):
        v = nrm.setdefault(c, Vector((0, 0)))
        v += Vector(d)
for c in nrm:
    nrm[c] = nrm[c].normalized() if nrm[c].length > 0.01 else Vector((0, 0))
# a distância até a parede (em metros), por camadas
dist = {c: (0.0 if c in nrm else None) for c in corners}
front = [c for c in nrm]
lay = 0
while front:
    lay += 1
    nxt = []
    for (i, j) in front:
        for q in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1), (i + 1, j + 1), (i - 1, j - 1), (i + 1, j - 1), (i - 1, j + 1)):
            if q in dist and dist[q] is None:
                dist[q] = lay * G
                nxt.append(q)
    front = nxt


def door_near(x, z):
    return min([max(abs(z - zc) - 1.0, abs(x - s * 2.5)) for s, zc in CELLS])


def N(x, y, z, f, seed=0.0):
    return noise.noise(Vector((x * f + seed, y * f, z * f)))


def push(c, y):
    """quanto a parede recua para fora no canto c, na altura y"""
    x, z = c[0] * G, c[1] * G
    v = nrm.get(c)
    if v is None:
        return Vector((0, 0))
    k = max(0.0, min(1.0, door_near(x, z) / 1.0))
    a = 0.22 + 0.62 * abs(N(x, y * 0.8, z, 0.42)) + 0.3 * max(0, N(x, y, z, 1.1, 9))
    a += 0.18 * math.sin(math.pi * min(1, y / WT))  # a barriga da parede
    return v * a * k


def height(x, z):
    """a altura da abóbada em cada zona (com passagem suave)"""
    def s(e0, e1, t):
        t = max(0, min(1, (t - e0) / (e1 - e0)))
        return t * t * (3 - 2 * t)
    h = 3.7
    h += 3.0 * s(20, 28, z) * s(-9, -7, x)
    h += 1.0 * s(10, 14, z) * (1 - s(20, 24, z)) * s(-8, -5, x)
    h += 11.2 * s(-25, -34, z)
    if x < -29 and z > 20:
        h += 1.4
    return h


def dome(c):
    x, z = c[0] * G, c[1] * G
    d = dist[c] or 0.0
    D = 12.0 if z < -25 else 5.0 if z > 21 and x > -9 else 2.4
    k = 1 - (1 - min(1, d / D)) ** 2
    y = WT + (height(x, z) - WT) * k
    if d > 0:
        y += 0.5 * N(x, 3, z, 0.55, 4) * min(1, d) + 0.22 * N(x, 7, z, 1.5, 2)
    return max(WT if d == 0 else 2.55, y)


def shell(offset, keep=None):
    """a casca (paredes + teto): offset(x, y, z) empurra para DENTRO (o lodo). Devolve verts, faces"""
    V, F, idx = [], [], {}
    rows = [0, 0.6, 1.2, 1.8, WT]

    def wall(c, r):
        k = ('w', c, r)
        if k not in idx:
            p = push(c, rows[r])
            v = nrm[c]
            o = offset(c[0] * G, rows[r], c[1] * G)
            idx[k] = len(V)
            V.append((c[0] * G + p.x - v.x * o, rows[r], c[1] * G + p.y - v.y * o))
        return idx[k]

    def top(c):
        if c in nrm:
            return wall(c, 4)
        k = ('t', c)
        if k not in idx:
            x, z = c[0] * G, c[1] * G
            y = dome(c)
            idx[k] = len(V)
            V.append((x, y - offset(x, y, z), z))
        return idx[k]
    for a, b, d in edges:
        mx, mz = (a[0] + b[0]) / 2 * G, (a[1] + b[1]) / 2 * G
        if any(abs(mz - zc) < 1.0 and abs(mx - s * 2.5) < 0.1 for s, zc in CELLS):
            continue  # o vão da cela
        if mz > 37.9 and abs(mx) < 2.6:
            continue  # a boca, aberta para a névoa
        for r in range(4):
            q = (wall(a, r), wall(a, r + 1), wall(b, r + 1), wall(b, r))
            if keep is None or keep(q, V):
                F.append(q)
    for i, j in cells:
        q = (top((i, j)), top((i + 1, j)), top((i + 1, j + 1)), top((i, j + 1)))
        if keep is None or keep(q, V):
            F.append(q)
    return V, F


V, F = shell(lambda x, y, z: 0.0)
o = mesh('rock', V, F)
o.name = 'GROUND_rocha'  # (GROUND: sem virar obstáculo da câmera nem sombra de si mesma)


def drown(x, z):
    """quanto lodo: pouco na boca, muito perto do Santo e na câmara da mochila"""
    k = 0.32 - 0.34 * max(0, min(1, (20 - z) / 55))
    if x < -13:
        k = 0.24 - 0.2 * max(0, min(1, (-14 - x) / 20))
    return k


OFF = lambda x, y, z: min(0.13, 0.55 * (N(x, y * 0.45, z, 0.34, 31) + 0.35 * N(x, y * 0.5, z, 1.3, 5) - drown(x, z)))
hot = {}


def keep(q, V):
    return any(OFF(*V[i]) > -0.01 for i in q)


V, F = shell(OFF, keep)
used = sorted({i for f in F for i in f})
re = {k: i for i, k in enumerate(used)}
o = mesh('lodo', [V[i] for i in used], [tuple(re[i] for i in f) for f in F])
o.name = 'GROUND_lodo'

# o chão: terra batida, quase plana (a colisão é y = 0), indo até embaixo da parede empurrada
V, F, idx = [], [], {}


def fl(c):
    if c not in idx:
        x, z = c[0] * G, c[1] * G
        p = push(c, 0) * 1.25
        idx[c] = len(V)
        V.append((x + p.x, 0.018 * N(x, 0, z, 0.9) + (0.0 if c not in nrm else 0.05), z + p.y))
    return idx[c]


for i, j in cells:
    F.append((fl((i, j)), fl((i, j + 1)), fl((i + 1, j + 1)), fl((i + 1, j))))
mesh('dirt', V, F).name = 'FLOOR_caverna'


def free(x, z, m=0.0):
    return any(a + m <= x <= b - m and c + m <= z <= d - m for a, b, c, d in RECTS)


# ================================================================ entulho junto das paredes, estalactites e as poças
big = [e for e in edges if door_near((e[0][0]) * G, (e[0][1]) * G) > 1.4]
for a, b, d in random.sample(big, 260):
    x, z = a[0] * G + d[0] * R(0.0, 0.3), a[1] * G + d[1] * R(0.0, 0.3)
    if z > 37 and abs(x) < 3.2:
        continue
    r = R(0.12, 0.42)
    s = sphere(nm('pedra'), (x, r * 0.25, z), (r * R(0.8, 1.4), r * R(0.5, 0.9), r * R(0.8, 1.3)), M['stone'], seg=7, rings=5)
    s.rotation_euler = (R(0, 3), R(0, 3), R(0, 3))
for c in random.sample([c for c in corners if (dist[c] or 0) >= 1.0], 260):
    x, z = c[0] * G, c[1] * G
    y = dome(c)
    L = R(0.25, 0.9) * (3.0 if z < -28 else 1.4 if z > 23 and x > -8 else 0.75)
    if y - L < 2.5:
        continue
    lod = R(0, 1) < (0.75 if z < -14 or x < -28 else 0.3)
    w = R(0.05, 0.16) * (2.2 if z < -28 else 1)
    hose('lodo' if lod else 'stone', [(x, y + 0.25, z), (x + R(-.05, .05), y - L * 0.4, z + R(-.05, .05)), (x + R(-.08, .08), y - L * 0.8, z), (x, y - L, z)], [w * 1.8, w, w * 0.45, 0.012], 7)


def puddle(cx, cz, rx, rz, seed):
    P = [(cx, 0.045, cz)]
    k = 26
    for i in range(k):
        a = i / k * TAU
        q = 1 + 0.35 * noise.noise(Vector((math.cos(a) * 1.4 + seed, math.sin(a) * 1.4, seed)))
        P.append((cx + math.cos(a) * rx * q, 0.03, cz + math.sin(a) * rz * q))
    for i in range(k):
        x, y, z = P[1 + i]
        P.append((x + (x - cx) * 0.05, -0.01, z + (z - cz) * 0.05))
    f = [(0, 1 + (i + 1) % k, 1 + i) for i in range(k)] + [(1 + i, 1 + (i + 1) % k, 1 + k + (i + 1) % k, 1 + k + i) for i in range(k)]
    mesh('lodo', P, f, recalc=True).name = nm('DECAL_poca')


# as POÇAS (= PUDDLES em src/pve/caverna.js, que tiram sanidade de quem pisa; tests/caverna.test.js compara as duas listas)
PUDDLES = [(-4.6, 30, 1.2, 0.7), (4.8, 12.2, 0.9, 0.7), (-1.7, 1, 0.6, 1.1), (1.7, -8, 0.6, 1.3), (-1.5, -16, 0.8, 1.2), (-15.4, 21, 0.9, 1.2), (-21, 25.4, 1.3, 0.8), (-25.8, 15, 0.9, 1.4), (-31, 11.4, 1.5, 0.8), (-35, 18, 0.9, 1.3), (-36, 25, 1.9, 1.5), (-32.4, 29, 1.2, 1), (-12.5, -33.5, 2.2, 1.5), (13.5, -35.5, 1.7, 2.3), (-20, -45, 1.8, 2.6), (20, -52, 2, 2.4), (-19.5, -61, 2.2, 1.8), (17.5, -65.5, 2.4, 1.7), (-7, -72.5, 2.3, 1.5), (8, -73.5, 1.9, 1.4), (4.5, -33, 1.5, 1), (-4.5, -60.5, 1.8, 1.3)]
for i, (x, z, a, c) in enumerate(PUDDLES):
    puddle(x, z, a, c, i * 3.7)

# raízes de lodo que correm pelo chão e sobem as paredes, todas vindo do Santo
for k in range(9):
    s = -1 if k % 2 else 1
    z = -23 + k * 3.4
    x = s * (2.75 if z < 10.5 else 6.2)
    if door_near(x, z) < 1.2:
        z += 1.9
    pts = [(x, 0.05, z - 1.8), (x + s * 0.05, 0.12, z - 0.9), (x + s * 0.12, 0.5, z), (x + s * 0.2, 1.3, z + R(.2, .6)), (x + s * 0.15, 2.3, z + R(.4, 1.0))]
    hose('lodo', pts, [0.05, 0.11, 0.12, 0.08, 0.03], 8)

# ================================================================ AS SEIS CELAS: salas brancas acolchoadas
for s, zc in CELLS:
    xm = s * (CX0 + CX1) / 2
    L = CX1 - CX0
    bx('padf', (xm, -0.06, zc), (L, 0.12, CHW * 2)).name = nm('FLOOR_cela')
    bx('pad', (xm, CH + 0.06, zc), (L + 0.3, 0.12, CHW * 2 + 0.3)).name = nm('GROUND_cela')
    # o acolchoado: almofadas com a costura funda entre elas
    bx('seam', (s * (CX1 + 0.14), CH / 2, zc), (0.12, CH, CHW * 2 + 0.3)).name = nm('GROUND_cela')
    for q in (-1, 1):
        bx('seam', (xm, CH / 2, zc + q * (CHW + 0.14)), (L + 0.3, CH, 0.12)).name = nm('GROUND_cela')
        bx('seam', (s * (CX0 - 0.02), CH / 2, zc + q * (CHW + 1.0) / 2), (0.1, CH, CHW - 1.0)).name = nm('GROUND_cela')
    bx('seam', (s * (CX0 - 0.02), (2.3 + CH) / 2, zc), (0.1, CH - 2.3, 2.0)).name = nm('GROUND_cela')
    for r in range(3):
        y = 0.5 + r * 1.0
        for k in range(4):
            u = (k - 1.5) * 1.1
            bx('pad', (s * (CX1 + 0.06), y, zc + u), (0.16, 0.94, 1.04), bevel=0.06)
            for q in (-1, 1):
                bx('pad', (xm + u, y, zc + q * (CHW + 0.06)), (1.04, 0.94, 0.16), bevel=0.06)
        for q in (-1, 1):
            bx('pad', (s * (CX0 + 0.04), y, zc + q * 1.61), (0.12, 0.94, 1.12), bevel=0.05)
    # o ralo, a luz do teto e o batente de ferro
    cyl(nm('ralo'), (xm, 0.0, zc), 0.26, 0.02, M['drain'], seg=20)
    for k in range(-2, 3):
        bx('steel', (xm + k * 0.09, 0.024, zc), (0.03, 0.012, 0.42 - abs(k) * 0.06))
    bx('lamp', (xm, CH - 0.02, zc), (1.5, 0.05, 0.34)).name = nm('GROUND_luz')
    for q in (-1, 1):
        bx('steel', (s * 2.86, 1.2, zc + q * 1.02), (1.0, 2.4, 0.2), bevel=0.02)
    bx('steel', (s * 2.86, 2.5, zc), (1.0, 0.42, 2.24), bevel=0.02)
    bx('steel', (s * 2.86, 0.012, zc), (1.0, 0.03, 1.86))
    # o SÍMBOLO do Santo na parede do fundo: a espiral pintada
    pts = []
    for k in range(60):
        a = k / 59 * TAU * 2.6
        r = 0.04 + 0.62 * k / 59
        pts.append((s * (CX1 - 0.035), 1.55 + math.sin(a) * r, zc + math.cos(a) * r))
    hose('mark', pts, 0.022, 4)
    # sujeira de lodo escorrendo de um canto
    if R(0, 1) < 0.8:
        c = random.choice((-1, 1))
        for k in range(5):
            z = zc + c * (CHW - 0.1 - k * 0.16)
            hose('lodo', [(s * (CX1 - 0.03), CH, z), (s * (CX1 - 0.05), CH - R(0.4, 1.8), z + R(-.04, .04)), (s * (CX1 - 0.04), CH - R(1.9, 2.3), z)], [0.07, 0.045, 0.01], 6)

# ================================================================ o beco dos RISCOS: trinta e seis anos contados na pedra
for row in range(5):
    for g in range(9):
        z0 = 13.6 + g * 0.36
        y = 0.75 + row * 0.36
        for k in range(4):
            bx('scratch', (12.93, y, z0 + k * 0.055), (0.05, R(0.2, 0.25), 0.014), rx=R(-.08, .08))
        bx('scratch', (12.92, y, z0 + 0.08), (0.05, 0.3, 0.014), rx=1.15)
bx('stone', (13.3, 1.3, 15), (0.7, 2.6, 4.2), bevel=0.12)
bx('bone', (11.9, 0.05, 16.3), (0.42, 0.07, 0.09), ry=0.7, bevel=0.03)
bx('bone', (12.1, 0.05, 16.0), (0.36, 0.07, 0.08), ry=-0.4, bevel=0.03)

# ================================================================ a PEDRA da mochila (coberta de lodo)
for (x, z, r, h) in ((-35.4, 28.2, 1.15, 0.72), (-34.5, 28.9, 0.7, 0.5), (-36.4, 27.7, 0.6, 0.42)):
    s = sphere(nm('altar'), (x, h * 0.3, z), (r, h * 0.75, r * 0.85), M['stone'], seg=14, rings=9)
    s = sphere(nm('altarlodo'), (x + 0.05, h * 0.42, z), (r * 0.86, h * 0.68, r * 0.74), M['lodo'], seg=14, rings=9)
for k in range(8):
    a = k / 8 * TAU
    hose('lodo', [(-35.4 + math.cos(a) * 0.7, 0.55, 28.2 + math.sin(a) * 0.6), (-35.4 + math.cos(a) * 1.25, 0.25, 28.2 + math.sin(a) * 1.05), (-35.4 + math.cos(a) * R(1.7, 2.4), 0.02, 28.2 + math.sin(a) * R(1.5, 2.1))], [0.14, 0.09, 0.02], 7)

# ================================================================ a boca: a névoa branca do Labirinto do lado de fora
bx('fogw', (0, 1.8, 39.6), (8, 5, 0.1)).name = 'GROUND_nevoa'
for k in range(7):  # a borda da boca, pedra grande
    a = math.pi * k / 6
    s = sphere(nm('boca'), (math.cos(a) * 3.1, max(0.3, math.sin(a) * 2.7), 38.3), (0.9, 0.85, 0.8), M['stone'], seg=9, rings=6)
    s.rotation_euler = (R(0, 3), R(0, 3), 0)


def zone(o):
    c = sum((Vector(v) for v in o.bound_box), Vector()) / 8
    p = o.matrix_world @ c
    x, z = p.x, -p.y
    return 'santo' if z < -25 else 'lab' if x < -9 else 'celas' if z < 10 else 'boca'


finalize(OUT, cell=zone)
