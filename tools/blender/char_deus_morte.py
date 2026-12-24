"""
O DEUS DA MORTE (a Relíquia de Morte no corpo do Ferreiro) — public/models/deus_morte.glb. Modelo v3 (2026-12-23), do zero.
Artes vistas na galeria da wiki "O Deus da Morte": a arte e o lineart do Livro de Regras (corpo inteiro, de frente), a
miniatura de O Segredo na Floresta (a espiral vermelha acesa e as chamas de Lodo) e as páginas da HQ Parte 2 (o crânio
branco com a faixa preta e o Símbolo aceso no peito).
Silhueta (Livro de Regras): o crânio fica no ALTO de um cone de trapézio que desce até os ombros; ombros mais largos que
tudo, V fechado até a cintura, braços que chegam às coxas, braceletes LARGOS e lisos, punhos pesados, pernas mais finas
que os braços e pés grandes. Cada músculo é um FEIXE de tendões que converge nas pontas; no peito os feixes se torcem
num redemoinho; correntes emaranhadas na cintura, com duas pontas soltas do lado esquerdo do corpo.

TÉCNICA: o corpo inteiro é UMA malha (sculpt_lib.Clay, campo de distância). Cada músculo declarado em `M` entra no barro
e também manda nas fibras da sua região: o ângulo em volta do eixo do músculo vira os tendões (convergem nas pontas) e a
divisa entre dois músculos vira sulco. Tudo em numpy. Os pesos misturam tronco, braços e pernas (sem peças soltas).
  node tools/blender/build.mjs deus_morte   → public/models/deus_morte.glb (+ tools/blender/fonte/deus_morte.blend)
"""
import sys, os, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, Clay, ridge, n3, rod, chain_mesh, vcol_material, paint
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'deus_morte.glb'
random.seed(66)
b = Builder(width=1.25, bulk=1.45, height=2.17)  # ~3,9 m — o mesmo esqueleto de antes (as cenas e a câmera contam com ele)
sk = b.sk
H = sk.h
lodo = vcol_material('lodo_god')
bonem = vcol_material('lodo_god_bone', 0.6)
white = vcol_material('lodo_god_beard', 0.75)
wisp = material('lodo_wisp', '#141216', 0.6)
steel = material('band_steel', '#8a8a90', 0.35, metal=0.85)
steel_dk = material('band_steel_dark', '#4c4c54', 0.4, metal=0.85)
chainm = material('chain_iron', '#6a6a72', 0.4, metal=0.9)
glow = material('glow_spiral_dm', '#ff2a1a', 0.3, emission='#ff2a1a', strength=2.5)
C = {k: np.array(hex_rgb(v)[:3]) for k, v in {'groove': '#0a080c', 'lodo': '#242127', 'crest': '#55515a', 'tendon': '#8f897e', 'ember': '#7a130d'}.items()}


def V(x, y, z):
    return Vector((x * H, y * H, z * H))


def ss(a, b_, x):
    t = np.clip((x - a) / (b_ - a), 0, 1)
    return t * t * (3 - 2 * t)


# ================================================================ os MÚSCULOS: (a, b, raio de través, raio em y, fibras, torção)
# a→b é o eixo (as fibras convergem em a e b); coordenadas em alturas do corpo (y negativo = frente)
MUS = []


def mus(a, b_, rx, ry, n=None, tw=0.0, over=1.12, both=True, k=0.045):
    for s in ((1, -1) if both else (1,)):
        MUS.append((V(a[0] * s, a[1], a[2]), V(b_[0] * s, b_[1], b_[2]), rx * H, ry * H, n and round(n * 1.5), tw * s, over, k * H))


SX, EZ, HZ = 0.453, 1.25, 0.95
# tronco
mus((0, 0.02, 1.0), (0, 0.0, 1.6), 0.235, 0.145, 30, 0, both=False, k=0.05)  # caixa
mus((-0.36, 0.02, 1.49), (0.36, 0.02, 1.49), 0.135, 0.125, 16, 0, both=False, k=0.07)  # a massa que liga os dois ombros (sem vão na axila)
mus((0, 0.05, 1.2), (0, 0.06, 1.62), 0.25, 0.115, 30, 0, both=False, k=0.07)  # as costas
mus((0, 0.0, 0.86), (0, 0, 1.1), 0.185, 0.135, 24, 0, both=False, k=0.05)  # pelve
mus((0.02, -0.075, 1.4), (0.4, -0.035, 1.5), 0.115, 0.1, None, 0)  # peitoral (as fibras dele vêm do redemoinho)
mus((0.03, -0.1, 1.3), (0.31, -0.02, 1.37), 0.1, 0.08, None, 0)  # peitoral de baixo
mus((0.0, 0.03, 1.86), (0.3, 0.03, 1.6), 0.075, 0.09, 15, 0.5, over=1.05, k=0.07)  # TRAPÉZIO: o cone da cabeça aos ombros
mus((0.0, 0.025, 1.6), (0.0, 0.0, 1.86), 0.105, 0.095, 18, 0, both=False, over=1.05, k=0.08)  # o miolo do cone
mus((0.03, 0.095, 1.76), (0.3, 0.09, 1.5), 0.1, 0.075, 14, 0.3, k=0.06)  # trapézio de trás
mus((0.03, 0.12, 1.15), (0.2, 0.1, 1.55), 0.1, 0.06, 14, 0.3, k=0.06)  # romboide
mus((0.09, 0.09, 1.05), (0.31, 0.05, 1.45), 0.115, 0.085, 12, 0.4)  # grande dorsal (o V)
mus((0.05, 0.12, 1.08), (0.07, 0.12, 1.5), 0.06, 0.05, 8, 0)  # eretores
mus((0.2, 0.0, 1.0), (0.24, -0.04, 1.3), 0.06, 0.08, 9, 0.6)  # oblíquo
for kz_, kw in ((1.235, 0.066), (1.155, 0.064), (1.075, 0.06), (0.985, 0.062)):  # o abdômen em gomos
    mus((0.004, -0.125, kz_), (0.115, -0.108, kz_ + 0.012), 0.04 if kz_ > 1 else 0.055, 0.04, 6, 0, over=1.15, k=0.014)
# braços
mus((SX - 0.1, 0.0, 1.66), (SX + 0.05, -0.005, 1.35), 0.125, 0.135, 17, 0.5, k=0.035)  # deltoide
mus((SX - 0.07, -0.075, 1.6), (SX + 0.03, -0.045, 1.33), 0.08, 0.075, 11, 0.5, k=0.035)  # feixe da frente
mus((SX - 0.07, 0.075, 1.6), (SX + 0.04, 0.045, 1.35), 0.08, 0.075, 11, -0.5, k=0.035)  # feixe de trás
mus((SX - 0.02, -0.05, 1.47), (SX - 0.005, -0.04, 1.2), 0.082, 0.075, 12, 0.4, k=0.036)  # bíceps
mus((SX + 0.02, 0.055, 1.5), (SX + 0.01, 0.03, 1.19), 0.088, 0.08, 12, -0.4, k=0.036)  # tríceps
mus((SX + 0.045, -0.02, 1.33), (SX + 0.0, -0.045, 1.02), 0.066, 0.072, 11, 0.9, k=0.036)  # braquiorradial
mus((SX - 0.04, -0.01, 1.27), (SX - 0.01, -0.02, 0.98), 0.066, 0.076, 11, -0.7, k=0.036)  # flexores
mus((SX + 0.02, 0.04, 1.27), (SX + 0.015, 0.015, 0.98), 0.068, 0.062, 10, 0.5, k=0.036)  # extensores
# pernas
LX = 0.125
mus((LX - 0.01, 0.06, 0.98), (LX + 0.02, 0.055, 0.78), 0.115, 0.1, 12, 0.3, k=0.04)  # glúteo
mus((LX + 0.03, -0.03, 0.97), (LX + 0.012, -0.035, 0.49), 0.095, 0.095, 14, 0.4, k=0.03)  # quadríceps
mus((LX + 0.055, 0.0, 0.93), (LX + 0.045, -0.025, 0.53), 0.065, 0.085, 10, 0.4, k=0.036)  # vasto lateral
mus((LX - 0.05, -0.01, 0.88), (LX - 0.03, -0.045, 0.52), 0.062, 0.075, 9, -0.6, k=0.036)  # vasto medial / adutor
mus((LX + 0.0, 0.05, 0.86), (LX + 0.0, 0.035, 0.46), 0.08, 0.075, 11, 0.2, k=0.03)  # posterior
mus((LX, -0.05, 0.54), (LX, -0.045, 0.44), 0.05, 0.045, 7, 0, k=0.02)  # joelho
mus((LX + 0.03, 0.03, 0.49), (LX + 0.01, 0.035, 0.12), 0.06, 0.066, 10, 0.5, over=1.0, k=0.036)  # gêmeo de fora
mus((LX - 0.028, 0.035, 0.49), (LX - 0.008, 0.035, 0.14), 0.056, 0.064, 9, -0.5, over=1.0, k=0.036)  # gêmeo de dentro
mus((LX + 0.008, -0.025, 0.46), (LX, -0.005, 0.06), 0.056, 0.055, 9, 0.3, k=0.03)  # canela

cl = Clay(k=0.03 * H)
for a, c, rx, ry, n, tw, over, k in MUS:
    cl.ell((a + c) / 2, (rx, ry, (c - a).length / 2 * over), dir=(c - a), k=k)
for s in (1, -1):
    cl.chain([V(s * SX, 0, 1.28), V(s * SX, -0.005, 0.95)], [0.06 * H, 0.05 * H], k=0.03 * H)
    cl.chain([V(s * LX, 0, 0.5), V(s * LX, 0.0, 0.07)], [0.052 * H, 0.046 * H], k=0.03 * H)
    # o PUNHO fechado: a palma, os quatro dedos dobrados com os nós e o polegar por cima
    fx, fz, g = s * SX, 0.862, 1.2  # g: o punho pesado da arte
    cl.ell(V(fx, -0.015, fz + 0.02), (0.0744 * H, 0.0888 * H, 0.0792 * H), k=0.0360 * H)
    for i in range(4):
        y = -0.072 + i * 0.037
        cl.chain([V(fx + s * 0.05 * g, (y) * g, fz + 0.005 * g), V(fx + s * 0.05 * g, (y - 0.002) * g, fz - 0.052 * g), V(fx - s * 0.012 * g, (y) * g, fz - 0.066 * g), V(fx - s * 0.032 * g, (y + 0.002) * g, fz - 0.028 * g)],
                 [0.0264 * H, 0.0282 * H, 0.0252 * H, 0.0216 * H], k=0.0084 * H)
    cl.chain([V(fx - s * 0.045 * g, (-0.05) * g, fz + 0.03 * g), V(fx - s * 0.055 * g, (-0.088) * g, fz - 0.012 * g), V(fx - s * 0.015 * g, (-0.1) * g, fz - 0.04 * g)], [0.0300 * H, 0.0288 * H, 0.0216 * H], k=0.0120 * H)
    # o PÉ grande descalço, com o peito alto e os cinco dedos
    cl.chain([V(s * LX, 0.055, 0.035), V(s * LX, -0.01, 0.055), V(s * (LX + 0.008), -0.12, 0.03)], [0.044 * H, 0.055 * H, 0.04 * H], k=0.03 * H)
    cl.ell(V(s * (LX + 0.008), -0.11, 0.022), (0.066 * H, 0.055 * H, 0.026 * H), k=0.03 * H)
    for i in range(5):
        x = LX - 0.044 + i * 0.027
        L_ = 0.215 - 0.012 * i - (0.006 if i == 0 else 0)
        cl.chain([V(s * x, -0.13, 0.026), V(s * (x + 0.004 * i), -L_, 0.019)], [0.02 * H, (0.022 if i == 0 else 0.0155) * H], k=0.008 * H)

RES = 0.0165
verts, faces, _ = cl.mesh(res=RES, smooth=1)
me = bpy.data.meshes.new('god')
me.from_pydata(verts, [], faces)
me.update()
P = np.empty(len(me.vertices) * 3)
me.vertices.foreach_get('co', P)
P = P.reshape(-1, 3)
Nn = np.empty(len(P) * 3)
me.vertices.foreach_get('normal', Nn)
Nn = Nn.reshape(-1, 3)
Q = P / H  # em alturas


def nz(p, f, ph=0.0):
    """ruído barato (senos cruzados), -1..1"""
    x, y, z = p[:, 0] * f, p[:, 1] * f, p[:, 2] * f
    return (np.sin(x * 1.7 + 2.1 * np.sin(z * 0.9 + ph) + ph) + np.sin(y * 2.3 + 1.7 * np.sin(x * 1.1 + ph)) + np.sin(z * 1.9 + 1.3 * np.sin(y * 1.3 + 2 * ph))) / 3


def strand(ang):
    """perfil do tendão: lombada redonda com sulco fino em V (0 no sulco, 1 no alto)"""
    return np.abs(np.cos(ang / 2)) ** 0.55


# o DONO de cada ponto: o músculo mais perto; as fibras são os meridianos dele
D1 = np.full(len(P), 9.0)
D2 = np.full(len(P), 9.0)
S_ = np.ones(len(P)) * 0.6
END = np.zeros(len(P))
CHEST = np.zeros(len(P), bool)
for a, c, rx, ry, n, tw, over, k in MUS:
    ax = (c - a).normalized()
    q = Vector((0, 0, 1)).rotation_difference(ax).to_matrix()
    u, w = np.array(q.col[0]), np.array(q.col[1])
    ctr, L_ = np.array((a + c) / 2), (c - a).length / 2 * over
    d = P - ctr
    x, y, z = d @ u, d @ w, d @ np.array(ax)
    k0 = np.sqrt((x / rx) ** 2 + (y / ry) ** 2 + (z / L_) ** 2)
    k1 = np.sqrt((x / rx ** 2) ** 2 + (y / ry ** 2) ** 2 + (z / L_ ** 2) ** 2) + 1e-6
    sd = k0 * (k0 - 1) / k1
    new = sd < D1
    D2 = np.where(new, D1, np.minimum(D2, sd))
    if n:
        th = np.arctan2(y / ry, x / rx)
        ph_ = n * th + tw * n * 0.35 * z / L_ + 1.5 * nz(Q, 9, n)
        fork = 0.5 + 0.5 * nz(Q, 5, n + 1)  # em trechos o tendão se divide em dois
        f_ = strand(ph_) * (1 - 0.42 * fork) + 0.42 * fork * strand(ph_ * 2 + 1.2)
    else:
        f_ = np.full(len(P), -1.0)
    S_ = np.where(new, f_, S_)
    CHEST = np.where(new, n is None, CHEST)
    END = np.where(new, np.abs(z / L_), END)
    D1 = np.minimum(D1, sd)

# o PEITO: um redemoinho só, dos dois peitorais até as costelas (o centro um pouco acima do meio)
SPX, SPZ = 0.0, 1.415
dx, dz = Q[:, 0] - SPX, (Q[:, 2] - SPZ) * 1.12
rho = np.hypot(dx, dz) + 1e-5
front = ss(-0.02, -0.07, Q[:, 1])
inside = ss(0.36, 0.27, rho) * front * ss(1.17, 1.25, Q[:, 2]) * ss(1.63, 1.55, Q[:, 2])
swirl = strand(15 * (np.arctan2(dz, dx) + 1.55 * np.log(rho / 0.02)) + 0.9 * nz(Q, 8, 3))
S_ = np.where(CHEST, swirl, S_)
S_ = S_ * (1 - inside) + swirl * inside
gap = ss(0.0, 0.014 * H, D2 - D1)  # a divisa entre dois músculos
gap = np.maximum(gap, inside * 0.9)
hand = (np.abs(Q[:, 0]) > 0.33) & (Q[:, 2] < 0.95)
foot = Q[:, 2] < 0.09
face_ = ss(0.13, 0.09, np.hypot(Q[:, 0], (Q[:, 2] - 1.76) * 0.85)) * ss(0.0, -0.05, Q[:, 1])
amp = np.where(hand | foot, 0.0016, 0.0095) * H * (0.75 + 0.35 * nz(Q, 6, 1))
S_ = np.where(hand, strand(Q[:, 1] * 170), np.where(foot, strand(Q[:, 0] * 150), S_))
gap = np.where(hand | foot, 1.0, gap)
DISP = amp * (S_ * (0.45 + 0.55 * gap) - 0.62) * (1 - face_)
P2 = P + Nn * DISP[:, None]

# a COR vem da mesma conta: sulco, corpo do tendão, crista; pontas claras de tendão; brasa nos sulcos perto do Símbolo
kk = np.clip(S_ * (0.35 + 0.65 * gap), 0, 1)
col = C['groove'] + (C['lodo'] - C['groove']) * ss(0.25, 0.7, kk)[:, None]
col = col + (C['crest'] - col) * (ss(0.72, 1.0, kk) * (0.55 + 0.45 * nz(Q, 5, 2)))[:, None]
TEND = [((SX + 0.06, -0.07, 1.36), 0.05), ((SX - 0.02, -0.1, 1.2), 0.04), ((SX + 0.03, -0.07, 1.06), 0.05), ((LX + 0.015, -0.11, 0.5), 0.055), ((SX, -0.05, 0.86), 0.05),
        ((LX, 0.09, 0.15), 0.05), ((0.2, -0.05, 1.56), 0.04), ((LX, -0.12, 0.05), 0.05)]
for (x, y, z), r in TEND:
    d = np.sqrt((np.abs(Q[:, 0]) - x) ** 2 + (Q[:, 1] - y) ** 2 + ((Q[:, 2] - z) * 0.55) ** 2)
    m_ = ss(r, r * 0.3, d) * ss(0.6, 0.95, kk) * 0.8
    col = col + (C['tendon'] - col) * m_[:, None]
near = ss(0.42, 0.1, np.sqrt((Q[:, 0]) ** 2 + (Q[:, 1] + 0.2) ** 2 + (Q[:, 2] - SPZ) ** 2)) * ss(0.75, 0.3, kk) * 0.85
col = col + (C['ember'] - col) * near[:, None]

me.vertices.foreach_set('co', P2.ravel())
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
ca.data.foreach_set('color', np.c_[col, np.ones(len(col))].ravel())
me.update()
tmp = bpy.data.objects.new('god_hi', me)
bpy.context.scene.collection.objects.link(tmp)
md = tmp.modifiers.new('dec', 'DECIMATE')
md.ratio = min(1, 47000 / len(me.polygons))
md.use_collapse_triangulate = True
low = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bpy.data.objects.remove(tmp)
from mathutils.kdtree import KDTree
kd = KDTree(len(P2))
for i, p in enumerate(P2):
    kd.insert(p, i)
kd.balance()
W_T, ARM_X = auto_weights, 0.0


def lerpw(a, c, t):
    out = {k_: v * (1 - t) for k_, v in a.items()}
    for k_, v in c.items():
        out[k_] = out.get(k_, 0) + v * t
    return {k_: v for k_, v in out.items() if v > 1e-4}


def sm(a, c, x):
    t = max(0.0, min(1.0, (x - a) / (c - a)))
    return t * t * (3 - 2 * t)


def bodyw(p):
    p = Vector(p)
    x, z = abs(p.x) / H, p.z / H
    side = 'L' if p.x > 0 else 'R'
    w = auto_weights(sk, p, 'torso')
    if z < 1.02:  # as coxas nascem na pelve, com a virilha dividida entre os dois lados
        l_ = lerpw(auto_weights(sk, p, 'legR'), auto_weights(sk, p, 'legL'), sm(-0.03, 0.03, p.x / H))
        w = lerpw(w, l_, sm(1.0, 0.84, z))
    if x > 0.25:
        w = lerpw(w, auto_weights(sk, p, 'arm' + side), 1.0 if z < 1.3 and x > 0.325 else sm(0.27, 0.42, x))
    if z > 1.6:  # o cone do pescoço acompanha a cabeça
        w = lerpw(w, {'neck': 0.5, 'hd': 0.5}, sm(1.62, 1.74, z) * sm(0.24, 0.1, x))
        w = lerpw(w, {'hd': 1.0}, sm(1.72, 1.82, z) * sm(0.2, 0.1, x))
    return w


body = b.add('torso', ([tuple(v.co) for v in low.vertices], [tuple(f.vertices) for f in low.polygons], None), lodo, region='body', weight_fn=bodyw, subdiv=0)
paint(body, lambda p: col[kd.find(p)[1]])
bm = bmesh.new()
bm.from_mesh(low)
TREE = BVHTree.FromBMesh(bm)
bm.free()


def hit(o, d, off=0.0):
    r = TREE.ray_cast(Vector(o), Vector(d).normalized())
    return None if r[0] is None else r[0] + r[1] * off


# ================================================================ o SÍMBOLO aceso no peito, deitado nos sulcos do redemoinho
def on_chest(x, z, off=0.004):
    return hit(V(x, -1, z), (0, 1, 0), off * H)


rods = []


def lay(pts, r):
    pts = [p for p in pts if p]
    if len(pts) > 2:
        for _ in range(2):  # alisa: a linha pula de crista em crista
            pts = [pts[0]] + [Vector((q.x, min(q.y, (a_.y + q.y + c_.y) / 3), q.z)) for a_, q, c_ in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
        n = len(pts)
        rods.append(rod(pts, [r * H * (0.55 + 0.45 * math.sin(math.pi * min(1, 0.15 + i / n))) for i in range(n)], 5))


for R_, r in ((0.128, 0.0048), (0.092, 0.0036), (0.05, 0.0034)):
    lay([on_chest(SPX + math.cos(t / 40 * TAU) * R_, SPZ + math.sin(t / 40 * TAU) * R_) for t in range(41)], r)
for arm in range(9):  # as lâminas curvas entre os anéis
    lay([on_chest(SPX + math.cos(a_) * R_, SPZ + math.sin(a_) * R_) for R_, a_ in ((0.018 + 0.11 * i / 13, arm / 9 * TAU - 1.7 * math.log((0.018 + 0.11 * i / 13) / 0.02)) for i in range(14))], 0.0042)
lay([on_chest(SPX + math.cos(t * 0.45) * (0.003 + t * 0.0017), SPZ + math.sin(t * 0.45) * (0.003 + t * 0.0017)) for t in range(24)], 0.0046)
for ang, l_ in ((2.35, 0.2), (0.75, 0.21), (3.5, 0.17), (5.9, 0.16)):  # os raios que rasgam para fora (HQ)
    lay([on_chest(SPX + math.cos(ang + 0.12 * math.sin(i * 1.4)) * (0.128 + l_ * i / 9), SPZ + math.sin(ang + 0.12 * math.sin(i * 1.4)) * (0.128 + l_ * i / 9) * 0.8) for i in range(10)], 0.0032)
b.add('spiral', merge(*rods), glow, region='body', weight_fn=lambda p: auto_weights(sk, p, 'torso'), subdiv=0)

# ================================================================ BRACELETES largos e lisos (pulsos e tornozelos), com a borda
def limb_r(c, n=16):
    """a distância da superfície do membro em volta de c (raio médio na horizontal)"""
    rs = []
    for i in range(n):
        d = Vector((math.sin(i / n * TAU), math.cos(i / n * TAU), 0))
        h_ = TREE.ray_cast(c, d, 0.2 * H)
        rs.append((h_[0] - c).length if h_[0] else 0.07 * H)
    return sorted(rs)[int(len(rs) * 0.5)]


for side, s in (('L', 1), ('R', -1)):
    for nm, x, y, z0, z1, reg in (('cuff', SX, -0.012, 0.955, 1.075, 'e'), ('ankle', LX, 0.012, 0.115, 0.21, 'k')):
        c0, c1 = V(s * x, y, z0), V(s * x, y, z1)
        r0, r1 = limb_r(c0) + 0.006 * H, limb_r(c1) + 0.006 * H
        r0, r1 = max(r0, r1 * 0.86), max(r1, r0 * 0.92)
        rg = []
        for t, k in ((0, 0.93), (0, 1.03), (0.12, 1.035), (0.15, 1.0), (0.85, 1.0), (0.88, 1.035), (1, 1.03), (1, 0.93)):
            c = c0.lerp(c1, t)
            r = r0 + (r1 - r0) * t
            rg.append((c.x, c.y, c.z, r * k, r * k))
        b.add(nm + side, tube(rg, 28), steel, region=reg + side, subdiv=0)
        zc = c0.lerp(c1, 0.5)
        rm = (r0 + r1) / 2
        b.add(nm + 'Line' + side, tube([(zc.x, zc.y, zc.z - 0.004 * H, rm * 1.012, rm * 1.012), (zc.x, zc.y, zc.z + 0.004 * H, rm * 1.012, rm * 1.012)], 28), steel_dk, region=reg + side, subdiv=0)

# ================================================================ o CRÂNIO no alto do cone, com a faixa preta do Ferreiro
SK = V(0, -0.055, 1.775)
S = Clay(k=0.012 * H)
S.ell(SK + V(0, 0.018, 0.035), (0.071 * H, 0.084 * H, 0.075 * H))  # a calota
S.ell(SK + V(0, -0.03, -0.028), (0.052 * H, 0.05 * H, 0.05 * H))  # a face
S.ell(SK + V(0, -0.045, -0.078), (0.036 * H, 0.032 * H, 0.03 * H))  # a mandíbula
for s in (1, -1):
    S.chain([SK + V(s * 0.008, -0.068, 0.012), SK + V(s * 0.034, -0.066, 0.022), SK + V(s * 0.058, -0.038, 0.012)], [0.011 * H, 0.012 * H, 0.01 * H], k=0.01 * H)  # arco da testa, zangado
    S.chain([SK + V(s * 0.026, -0.068, -0.034), SK + V(s * 0.05, -0.05, -0.026), SK + V(s * 0.066, -0.01, -0.016)], [0.0115 * H, 0.0125 * H, 0.009 * H], k=0.01 * H)  # o zigomático
    S.ell(SK + V(s * 0.0305, -0.079, -0.0065), (0.0205 * H, 0.032 * H, 0.0165 * H), neg=True, k=0.004 * H)  # a órbita
    S.ell(SK + V(s * 0.052, -0.045, -0.062), (0.017 * H, 0.03 * H, 0.02 * H), neg=True, k=0.012 * H)  # a bochecha funda
S.ell(SK + V(0, -0.09, -0.033), (0.0085 * H, 0.026 * H, 0.0135 * H), neg=True, k=0.003 * H)  # o nariz
for row, z in ((0, -0.0585), (1, -0.0735)):  # os dentes
    for i in range(8):
        a = (i - 3.5) * 0.2
        S.ell(SK + V(math.sin(a) * 0.038, -0.041 - math.cos(a) * 0.036, z), (0.0042 * H, 0.005 * H, 0.0085 * H), k=0.002 * H)
sk_v = S.mesh(res=0.0062, smooth=1, target=5200)
skull = b.add('skull', sk_v, bonem, region='head', subdiv=0)
BONE, BONE_D, BLACK = (np.array(hex_rgb(h_)[:3]) for h_ in ('#ded6c4', '#6d6252', '#0a090b'))


def skull_col(p):
    q = (p - SK) / H
    c = BONE * (0.94 + 0.08 * n3(p, 9))
    dirt = 0.5 * sm(-0.02, -0.09, q.z) + 0.35 * max(0.0, n3(p, 14))
    c = c + (BONE_D - c) * min(0.8, dirt)
    for s in (1, -1):
        d = math.hypot((q.x - s * 0.0305) / 0.0225, (q.z + 0.0065) / 0.0185)
        if q.y < -0.03:
            c = c + (BLACK - c) * sm(1.12, 0.85, d)
    if q.y < -0.04:
        c = c + (BLACK - c) * sm(1.15, 0.8, math.hypot(q.x / 0.0095, (q.z + 0.033) / 0.0145))
        if -0.088 < q.z < -0.048 and abs(q.x) < 0.038:  # as frestas entre os dentes
            a = math.asin(max(-1, min(1, q.x / 0.04)))
            c = c + (BLACK - c) * (0.75 * (abs(math.cos(a / 0.2 * math.pi + math.pi / 2 * 0)) ** 6) + 0.8 * sm(0.0035, 0.001, abs(q.z + 0.066)))
    if q.z > 0.0 and q.y < 0.09:  # a FAIXA preta, da testa até a nuca, com as duas linhas finas do lado
        ax = abs(q.x + 0.0012 * n3(p, 20))
        c = c + (BLACK - c) * sm(0.0095, 0.007, ax)
    return c


paint(skull, skull_col)

# o CAPUZ de Lodo: fitas do trapézio subindo e abraçando o crânio por trás
Hd = Clay(k=0.012 * H)
for i in range(13):
    a = -1.9 + 3.8 * i / 12
    top = SK + V(math.sin(a) * 0.058, 0.03 + math.cos(a) * 0.055, 0.075 - 0.035 * abs(math.sin(a)))
    mid = SK + V(math.sin(a) * 0.09, 0.02 + math.cos(a) * 0.075, -0.01)
    low_ = SK + V(math.sin(a) * 0.15, 0.03 + math.cos(a) * 0.09, -0.12)
    Hd.chain([top, mid, low_], [0.012 * H, 0.021 * H, 0.027 * H])
hood = b.add('hood', Hd.mesh(res=0.012, smooth=1, target=3600), lodo, region='body', weight_fn=bodyw, subdiv=0)
paint(hood, lambda p: C['lodo'] + (C['crest'] - C['lodo']) * max(0.0, ridge(math.atan2(p.x - SK.x, p.y - SK.y) * 21, 2)) * 0.8)

# ================================================================ a BARBA BRANCA: leque de mechas das têmporas ao peito
Bd = Clay(k=0.006 * H)
for lay_ in range(3):
    for i in range(13 - lay_ * 2):
        u = (i / (12 - lay_ * 2)) * 2 - 1
        x = u * (0.062 - lay_ * 0.008)
        z0 = -0.082 + 0.06 * abs(u) ** 2.2 - lay_ * 0.004
        root = SK + V(x, -0.028 - 0.042 * (1 - u * u) - lay_ * 0.006, z0)
        ln = (0.19 - 0.095 * abs(u) ** 1.3) * random.uniform(0.82, 1.12) * (1 - 0.14 * lay_)
        flick = random.uniform(-0.014, 0.014) + u * 0.055
        p1 = root + V(u * 0.02, -0.022, -ln * 0.35)
        p2 = root + V(u * 0.03 + flick * 0.5, -0.045, -ln * 0.72)
        p3 = root + V(u * 0.02 + flick, -0.05, -ln)
        Bd.chain([root, p1, p2, p3], [0.012 * H, 0.0135 * H, 0.009 * H, 0.0015 * H])
for s in (1, -1):  # o bigode por cima dos dentes, aberto no meio
    for k_ in range(2):
        Bd.chain([SK + V(s * 0.012, -0.079, -0.05 - k_ * 0.004), SK + V(s * 0.036, -0.076, -0.06), SK + V(s * (0.058 + 0.008 * k_), -0.06, -0.105 - 0.02 * k_)], [0.005 * H, 0.0095 * H, 0.0015 * H])
beard = b.add('beard', Bd.mesh(res=0.0072, smooth=1, disp=lambda p: 0.0016 * H * (ridge((p.x - SK.x) / H * 420 + n3(p, 5) * 2, 2) - 0.4), target=4600), white, region='body', weight_fn=lambda p: {'hd': 1.0}, subdiv=0)
WH, WD = np.array(hex_rgb('#f1eee6')[:3]), np.array(hex_rgb('#8d877c')[:3])
paint(beard, lambda p: WD + (WH - WD) * min(1, 0.25 + 0.85 * ridge((p.x - SK.x) / H * 210 + (p.z / H) * 30 + n3(p, 5) * 2, 1)))

# ================================================================ CORRENTES emaranhadas na cintura (cada volta com a sua inclinação) e as pontas soltas
def around(z, tilt, ph, wob, n=54, a0=0.0, a1=TAU, off=0.012):
    pts = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        zz = z + tilt * math.sin(a + ph) + wob * math.sin(3 * a + ph * 2)
        d = Vector((math.sin(a), -math.cos(a), 0))
        p = hit(V(0, 0, zz) + d * 0.31 * H, -d, off * H)
        if p and math.hypot(p.x, p.y) > 0.1 * H:
            pts.append(p)
    return pts


def links(path):
    v, f_, _u = chain_mesh(path, link=0.046 * H, r=0.0058 * H)
    return v, f_, [(0, 0)] * len(v)


ch = []
for z, tl, ph, wb, off in ((1.035, 0.012, 0.3, 0.008, 0.011), (1.0, 0.03, 1.8, 0.006, 0.014), (0.985, 0.028, 4.2, 0.01, 0.017), (1.012, 0.02, 3.0, 0.012, 0.02), (0.95, 0.05, 1.0, 0.006, 0.013)):
    ch.append(links(around(z, tl, ph, wb, off=off)))
b.add('chainsWaist', merge(*ch), chainm, region='body', weight_fn=lambda p: {'hips': 0.85, 'sp': 0.15}, subdiv=0)
# a volta caída por cima da coxa direita e as duas pontas do lado esquerdo do corpo
def thigh(side, z, tilt, off=0.014):
    s = 1 if side == 'L' else -1
    c = V(s * LX, 0, z)
    pts = []
    for i in range(33):
        a = i / 32 * TAU
        d = Vector((math.sin(a), -math.cos(a), 0))
        p = hit(c + V(0, 0, tilt * math.sin(a)) + d * 0.2 * H, -d, off * H)
        if p and p.x * s > -0.02 * H:
            pts.append(p)
    return pts


for side, z, tl in (('R', 0.83, 0.045), ('L', 0.8, -0.03)):
    p_ = thigh(side, z, tl)
    if len(p_) > 4:
        b.add('chainsThigh' + side, chain_mesh(p_, link=0.046 * H, r=0.0058 * H), chainm, region='l' + side, subdiv=0)
hang = []
for x, y, ln in ((0.215, -0.05, 0.36), (0.235, -0.01, 0.27)):
    top = V(x, y, 0.99)
    hang.append(links([top, top + V(0.018, 0, -ln * 0.4), top + V(0.012, 0.012, -ln)]))
b.add('chainsHang', merge(*hang), chainm, region='body', weight_fn=lambda p: {'hips': 0.7, 'lL': 0.3}, subdiv=0)

# ================================================================ as CHAMAS de Lodo dos ombros e das costas (miniatura e HQ): poucas, altas e curvas
W = {'chest': [], 'sL': [], 'sR': []}
FL = [(0.13, 0.05, 0.17, 0.5), (0.21, 0.02, 0.25, -0.6), (0.29, 0.06, 0.16, 0.7), (0.37, 0.0, 0.24, -0.5), (0.45, 0.04, 0.19, 0.8), (0.52, -0.01, 0.15, -0.8), (0.17, 0.12, 0.2, -0.4), (0.33, 0.12, 0.22, 0.5), (0.46, 0.1, 0.14, -0.6)]
for s in (1, -1):
    for x, y, ln, cv in FL:
        x += random.uniform(-0.015, 0.015)
        ln *= random.uniform(0.85, 1.2)
        base = hit(V(s * x, y, 2.4), (0, 0, -1), -0.02 * H)
        if not base:
            continue
        lean = 0.25 + 0.5 * x
        pts, rs = [], []
        for k in range(11):
            t = k / 10
            sway = math.sin(t * 3.6 + cv) - math.sin(cv)
            pts.append(base + V(s * (lean * ln * t * 0.55 + cv * 0.3 * ln * sway * 0.55), 0.1 * ln * t + 0.02 * math.sin(t * 5 + cv), ln * t))
            rs.append(H * (0.026 * (1 - t) ** 0.8 + 0.0015) * (0.8 + ln * 1.6))
        W['chest' if x < 0.27 else 'sL' if s > 0 else 'sR'].append(rod(pts, rs, 7))
for bone_, L_ in W.items():
    b.add('wisps' + bone_, merge(*L_), wisp, region='body', weight_fn=(lambda p: {'chest': 1.0}) if bone_ == 'chest' else (lambda p, q=bone_: {q: 0.7, 'chest': 0.3}), subdiv=0)

b.export(OUT)
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'deus_morte.blend'), check_existing=False)
