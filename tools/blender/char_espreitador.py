"""
O ESPREITADOR (chefe da 1ª dungeon do Outro Lado) — public/models/espreitador.glb.
Cânone (wiki "O Espreitador"): criatura de Medo de PELE CINZA ENRUGADA; MUITOS OLHOS AMARELOS cujas pupilas se
multiplicam; LÁGRIMAS; um OLHO GRANDE DENTRO DA BOCA (onde o Kaiser o matou); DENTES TORTOS; PERNAS CURTAS; BRAÇOS E
DEDOS LONGOS.
VERSÃO 4 (2026-12-22, dono: "espreitador e carniçal são os piores de todos"): refeito pelas artes OFICIAIS — a conceitual
do Livro de Regras (agachado, corcunda acima da cabeça, um braço-raiz no chão) e a do Sobrevivendo ao Horror (a cabeça
OVAL com a coroa de olhos amontoados, a BOCA VERTICAL aberta com dentes em pente em volta do OLHÃO, a pele escorrendo em
PREGAS compridas, olhos de duas pupilas nos ombros e nos braços). O joelho termina num olho; os dedos são raízes tortas.
A cor dos olhos segue o texto da wiki (amarelos).

TÉCNICA: barro por campo de distância (sculpt_lib.Clay) no ESQUELETO PRÓPRIO agachado (os mesmos ossos do lutador) e, por cima, as pregas como
tiras assentadas na pele (sculpt_lib.surface_strip); a cor é uma OCLUSÃO por raios + a altura da prega.
  node tools/blender/build.mjs espreitador   → public/models/espreitador.glb (+ fonte/espreitador.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from lib import BONES, build_armature
from sculpt_lib import Clay, ridge, n3, rod, vcol_material, paint, surface_strip
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'espreitador.glb'
random.seed(211)  # 2:11, a hora do relógio da Mansão

b = Builder(thick=(1, 1, 1, 1))
sk = b.sk


def V(x, y, z):
    return Vector((x, y, z))


# ================================================================ O ESQUELETO AGACHADO (frente = -y)
J = {
    'root': V(0, 0, 0), 'rootTip': V(0, 0, 0.1),
    'hips': V(0, 0.1, 0.52), 'sp': V(0, 0.12, 0.76), 'chest': V(0, 0.04, 1.1),
    'neck': V(0, -0.26, 1.24), 'hd': V(0, -0.42, 1.14), 'top': V(0, -0.5, 1.42),
    'lL': V(0.15, 0.04, 0.48), 'kL': V(0.4, -0.26, 0.42), 'footL': V(0.33, -0.02, 0.07), 'toeL': V(0.36, -0.2, 0.03),
    'sL': V(0.36, -0.08, 1.2), 'eL': V(0.72, -0.22, 0.86), 'handL': V(0.78, -0.48, 0.26), 'handTipL': V(0.8, -0.72, 0.06),
}
for k in list(J):
    if k.endswith('L') and k[:-1] + 'R' not in J:
        q = J[k]
        J[k[:-1] + 'R'] = V(-q.x, q.y, q.z)
sk.j.update(J)
bpy.data.objects.remove(b.arm)
b.arm = build_armature(sk)

# ---------------------------------------------------------------- pesos por distância aos ossos
SEG = {n: (sk[h], sk[t]) for n, h, t, _ in BONES if n != 'root'}


def seg_dist(p, a, c):
    ab = c - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.length_squared)))
    return (p - (a + ab * t)).length


def bone_w(p, allow, k=3):
    p = Vector(p)
    sc = []
    for n in allow:
        d = seg_dist(p, *SEG[n])
        if n[0] in 'lkf' and p.z > 0.46 and abs(p.x) < 0.2:
            d *= 1.8  # a barriga não segue as coxas
        sc.append((1.0 / (d ** 4 + 1e-7), n))
    sc.sort(reverse=True)
    sc = sc[:k]
    s = sum(w for w, _ in sc)
    return {n: w / s for w, n in sc}


BODY_B = ['hips', 'sp', 'chest', 'neck', 'hd', 'lL', 'kL', 'footL', 'lR', 'kR', 'footR', 'sL', 'sR']
ARM_B = {s: ['chest', 's' + s, 'e' + s, 'hand' + s] for s in 'LR'}

# ---------------------------------------------------------------- materiais
skin = vcol_material('pele_espreitador', rough=0.72)
sclera = material('olho_espreitador', '#cdc68e', 0.22, emission='#b9b06a', strength=0.3)
iris = material('glow_iris_espreitador', '#e2ad22', 0.3, emission='#f2c230', strength=1.6)
pupil = material('fine_pupila_espreitador', '#050404', 0.2)
tear = material('lagrima_espreitador', '#a9bcc8', 0.15)
mouth_in = material('boca_espreitador', '#120707', 0.8)
tooth = material('dente_espreitador', '#d2cbb4', 0.5)
nail = material('unha_espreitador', '#141210', 0.45)
COL = {k: Vector(hex_rgb(v)) for k, v in {'fundo': '#100f12', 'pele': '#3d3c40', 'alto': '#8a8a8c', 'ponta': '#a9a79f'}.items()}
MB = 1  # Clay (campo de distância): os raios abaixo são os da superfície


def r3(x, y=None, z=None):
    return (x * MB, (y if y is not None else x) * MB, (z if z is not None else x) * MB)


def lim(t):
    return max(0.0, min(1.0, t))


def fine(p):
    """o enrugado fino por baixo das pregas"""
    return 0.0035 * (ridge(p.z * 55 + n3(p, 2.4) * 7 + n3(p, 8) * 2, 3) - 0.3)


# ================================================================ O CORPO: corcunda, peito caído, barriga murcha
HC = V(0, -0.47, 1.16)  # o centro da cabeça (abaixo da corcunda)
FWD = V(0, -1, -0.18).normalized()
UP = V(0, -0.18, 1).normalized()
SIDE = V(1, 0, 0)
HR = (0.155, 0.15, 0.225)  # a cabeça OVAL, em pé
MC = HC - UP * 0.055 + FWD * 0.09  # o centro da boca vertical
MW, MH = 0.105, 0.135  # meia largura e meia altura da boca aberta


def body_sculpt(orbits=()):
    S = Clay(0.06)
    S.chain([V(0, 0.1, 0.5), V(0, 0.15, 0.78), V(0, 0.1, 1.08), V(0, -0.02, 1.26), V(0, -0.18, 1.29)], [0.21 * MB, 0.21 * MB, 0.225 * MB, 0.2 * MB, 0.15 * MB], step=0.4)
    S.ell(V(0, -0.05, 0.6), r3(0.23, 0.2, 0.22))  # a barriga murcha que cai para a frente
    S.ell(V(0, -0.06, 0.84), r3(0.2, 0.16, 0.2))
    for i in range(6):  # as vértebras saltadas na corcunda
        t = i / 5
        c = [V(0, 0.33, 0.72), V(0, 0.335, 0.86), V(0, 0.32, 1.0), V(0, 0.28, 1.14), V(0, 0.2, 1.28), V(0, 0.08, 1.4)][i]
        S.ell(c, r3(0.045, 0.05, 0.05))
    for s in (1, -1):
        side = 'L' if s > 0 else 'R'
        S.chain([V(0.1 * s, 0.02, 1.27), sk['s' + side] + V(0, 0, 0.02)], [0.15 * MB, 0.115 * MB], step=0.4)
        S.ell(V(0.15 * s, -0.17, 1.0), r3(0.095, 0.08, 0.15))  # o peito caído
        S.chain([sk['l' + side], sk['k' + side]], [0.135 * MB, 0.105 * MB], step=0.4)  # a coxa: um tronco que acaba no olho
        kk, ff = sk['k' + side], sk['foot' + side]
        S.chain([kk + V(0, 0.05, -0.04), ff + V(0, 0, 0.03)], [0.06 * MB, 0.042 * MB], step=0.4)  # a canela fina
        S.ell(ff + V(0.01 * s, -0.06, -0.03), r3(0.055, 0.1, 0.035))
    # a cabeça oval e o pescoço de pele
    S.chain([V(0, -0.16, 1.26), HC + V(0, 0.08, 0.02)], [0.13 * MB, 0.115 * MB], step=0.4)
    S.ell(HC, HR, dir=tuple(UP), k=0.03)
    S.ell(HC - UP * 0.2 + FWD * 0.03, r3(0.085, 0.09, 0.07))  # o queixo comprido
    S.ell(MC + FWD * 0.085, (MW * 1.25, 0.1, MH * 1.25), neg=True, k=0.02)  # o buraco da boca
    for p, n, R in orbits:
        S.ell(p - n * R * 0.35, r3(R * 1.25), k=0.03)
        S.ell(p + n * R * 0.85, r3(R * 0.85), neg=True, k=0.015)
    return S


m0 = body_sculpt().mesh(res=0.02, smooth=2)
T0 = BVHTree.FromPolygons([Vector(v) for v in m0[0]], m0[1])


def surf(tree, origin, d):
    d = d.normalized()
    hit = tree.ray_cast(origin + d * 1.2, -d)
    return (hit[0], hit[1].normalized()) if hit[0] is not None else (None, None)


# OS OLHOS GRANDES (origem, direção, raio, ossos, pupilas): joelhos, topo dos ombros, corcunda e costas
BIG = []
for s in (1, -1):
    side = 'L' if s > 0 else 'R'
    BIG.append((sk['k' + side] - V(0.03 * s, -0.03, 0), V(0.62 * s, -0.8, 0.12), 0.072, ['k' + side], 2))
    BIG.append((sk['s' + side] - V(0.06 * s, 0, 0), V(0.2 * s, -0.25, 1), 0.062, ['chest'], 2))
    BIG.append((V(0.1 * s, 0.05, 1.2), V(0.45 * s, 0.35, 0.8), 0.046, ['chest'], 2))
    BIG.append((V(0.0, 0.1, 0.9), V(0.8 * s, 0.6, 0.1), 0.04, ['sp'], 1))
    BIG.append((V(0.0, 0.1, 0.66), V(0.6 * s, 0.9, 0.05), 0.032, ['hips'], 1))
EYES = []
for o, d, R, bones, np_ in BIG:
    p, n = surf(T0, o, d)
    if p is not None:
        EYES.append((p, (n + d.normalized()).normalized(), R, bones, np_))

body_mesh = body_sculpt([(p, n, R) for p, n, R, _, _ in EYES]).mesh(res=0.0085, smooth=3, disp=fine, target=15000)


def body_w(p):
    p = Vector(p)
    q = p - HC
    if abs(q.x) < 0.2 and p.y < -0.33 and abs(q.dot(UP)) < 0.3:  # a cabeça inteira é do osso da cabeça
        return {'hd': 1.0}
    return bone_w(p, BODY_B)


bo = b.add('body', body_mesh, skin, region='torso', weight_fn=lambda p: body_w(p), subdiv=0)
for pl in bo.data.polygons:
    pl.use_smooth = True
TB = BVHTree.FromPolygons([Vector(v) for v in body_mesh[0]], body_mesh[1])


# ---------------------------------------------------------------- a cor: OCLUSÃO por raios (dobras pretas, alto claro)
DIRS = []
for i in range(14):  # direções espalhadas na esfera (espiral de Fibonacci)
    y = 1 - 2 * (i + 0.5) / 14
    r = math.sqrt(1 - y * y)
    a = i * 2.39996
    DIRS.append(V(math.cos(a) * r, math.sin(a) * r, y))


def paint_ao(obj, trees, reach=0.14, tip=None):
    me = obj.data
    ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    mw = obj.matrix_world
    nm = mw.to_3x3()
    for v in me.vertices:
        p = mw @ v.co
        n = (nm @ v.normal).normalized()
        occ, tot = 0.0, 0
        for d in DIRS:
            k = d.dot(n)
            if k <= 0.05:
                continue
            tot += k
            o = p + n * 0.004
            for t in trees:
                hit = t.ray_cast(o, d, reach)
                if hit[0] is not None:
                    occ += k * (1 - hit[3] / reach)
                    break
        a = lim(occ / max(tot, 1e-6) * 1.9)
        hi = lim(1 - a * 1.6) * (0.55 + 0.45 * lim(n3(p, 3.2) * 0.8 + 0.5))
        c = COL['pele'].lerp(COL['alto'], hi * 0.85).lerp(COL['fundo'], a)
        if p.z < 0.3 and abs(p.x) < 0.25:
            c = c.lerp(COL['fundo'], 0.25)  # por baixo, na sombra
        if tip:
            c = c.lerp(COL['ponta'], tip(p))
        ca.data[v.index].color = (c[0], c[1], c[2], 1)


# ================================================================ AS PREGAS da pele (a arte do Sobrevivendo ao Horror)
def core(z):
    """o miolo do corpo na altura z"""
    pts = [(0.4, 0.06), (0.6, 0.05), (0.85, 0.05), (1.1, 0.04), (1.28, -0.04), (1.4, 0.0)]
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]):
        if z <= z1:
            return V(0, y0 + (y1 - y0) * lim((z - z0) / (z1 - z0)), z)
    return V(0, 0, z)


def on(z, deg, sg=1):
    a = math.radians(deg)
    d = V(math.sin(a) * sg, -math.cos(a), 0)
    o = core(z)
    loc = TB.ray_cast(o, d, 0.6)[0]
    return loc if loc is not None else o + d * 0.2


FV, FF, FK = [], [], []


def fold(tree, path, w, h, nf=1, m=12, ends=(0.25, 0.25)):
    v, f, k = surface_strip(tree, path, w, h, nf, m, ends, groove=0.3, power=0.7)
    base = len(FV)
    FV.extend(v)
    FK.extend(k)
    FF.extend(tuple(i + base for i in t) for t in f)


def flush_folds(name, wfn, tip=None):
    global FV, FF, FK
    col = {(round(v[0], 4), round(v[1], 4), round(v[2], 4)): k for v, k in zip(FV, FK)}
    o = b.add(name, (FV, FF, None), skin, region='torso', weight_fn=wfn, subdiv=0)
    for pl in o.data.polygons:
        pl.use_smooth = True

    def c(p):
        k = lim(col.get((round(p.x, 4), round(p.y, 4), round(p.z, 4)), 0.3) * (0.8 + 0.4 * lim(n3(p, 6) + 0.5)))
        q = COL['fundo'].lerp(COL['pele'], lim(k * 2.2)).lerp(COL['alto'], lim(k * 1.5 - 0.5))
        return q.lerp(COL['ponta'], tip(p)) if tip else q
    paint(o, c)
    FV, FF, FK = [], [], []


for s in (1, -1):
    j_ = lambda: random.uniform(-0.02, 0.02)
    # as compridas: descem do ombro e da corcunda, passam pelo peito e se juntam na barriga
    for i in range(9):
        a0 = 6 + i * 10.5
        a1 = 4 + i * 11
        z0 = 1.22 + 0.012 * i
        zb = 0.46 + 0.025 * abs(i - 3)
        fold(TB, [on(z0, a0, s), on(1.02 + j_(), a0 + 8, s), on(0.8 + j_(), a0 * 0.55 + a1 * 0.5 + 10, s), on(0.62, a1 + 5, s), on(zb, a1 * 0.8, s)], random.uniform(0.034, 0.052), random.uniform(0.02, 0.036), 1, 15, (0.35, 0.5))
    # as do flanco e das costas, em arco para a frente (as costelas embaixo da pele)
    for i in range(7):
        z0 = 1.26 - i * 0.095
        fold(TB, [on(z0, 172, s), on(z0 + 0.02, 140, s), on(z0 - 0.05, 112, s), on(z0 - 0.15, 90, s)], random.uniform(0.04, 0.056), random.uniform(0.02, 0.03), 1, 12, (0.55, 0.2))
    for i in range(3):  # a barriga cai em sorrisos
        z0 = 0.45 + i * 0.06
        fold(TB, [on(z0 + 0.09, 62 - i * 6, s), on(z0 + 0.015, 32, s), on(z0 - 0.012, -4, s)], 0.04, 0.028, 1, 10, (0.2, 0.7))
    side = 'L' if s > 0 else 'R'
    l_, k_ = sk['l' + side], sk['k' + side]
    ax = (k_ - l_).normalized()
    u_ = ax.cross(V(0, 0, 1)).normalized()
    v_ = u_.cross(ax)
    for i in range(5):  # as rugas em anel da coxa
        c = l_.lerp(k_, 0.3 + i * 0.13)
        fold(TB, [c + (u_ * math.cos(a) + v_ * math.sin(a)) * 0.13 for a in [x * 0.8 - 0.9 for x in range(6)]], 0.026, 0.014, 1, 12, (0.2, 0.2))
    # o pescoço e as bochechas: a pele repuxada da coroa ao queixo, em volta da boca
    for i in range(4):
        x0 = 0.112 + i * 0.013
        y0 = 0.02 + i * 0.04
        fold(TB, [HC + SIDE * s * x0 + UP * 0.05 - FWD * y0 + FWD * 0.05, HC + SIDE * s * (x0 + 0.008) - UP * 0.06 - FWD * (y0 - 0.03), HC + SIDE * s * x0 * 0.72 - UP * 0.17 - FWD * (y0 - 0.05), HC + SIDE * s * 0.02 - UP * 0.245 + FWD * 0.05], 0.017, 0.013, 1, 11, (0.4, 0.3))
    for i in range(4):  # a papada: a pele do pescoço pendurada até o peito
        fold(TB, [V(s * (0.03 + i * 0.03), -0.3, 1.2 + i * 0.03), V(s * (0.04 + i * 0.035), -0.24, 1.1 + i * 0.03), V(s * (0.05 + i * 0.04), -0.2, 0.98 + i * 0.02)], 0.03, 0.022, 1, 9)
flush_folds('folds', lambda p: body_w(p))

# ================================================================ OS BRAÇOS: em cima enrugado em anéis, embaixo osso e tendão
ARMS = {}
ARM_EYES = []
for s_ in 'LR':
    sg = 1 if s_ == 'L' else -1
    S0_, E, Hn = sk['s' + s_], sk['e' + s_], sk['hand' + s_]
    A = Clay(0.035)
    A.chain([S0_ + V(-0.04 * sg, 0, 0.0), S0_.lerp(E, 0.5), E], [0.1 * MB, 0.078 * MB, 0.056 * MB], step=0.35)
    A.ell(E + V(0.012 * sg, 0.02, 0), r3(0.056, 0.06, 0.06))  # o cotovelo pontudo
    A.chain([E, E.lerp(Hn, 0.35), Hn], [0.052 * MB, 0.047 * MB, 0.031 * MB], step=0.35)
    A.ell(Hn + V(0, -0.04, -0.05), r3(0.065, 0.075, 0.05))
    for t, R in ((0.32, 0.056), (0.72, 0.042)):  # os olhos do braço
        c = S0_.lerp(E, t)
        n = V(sg * 0.75, -0.62, 0.35).normalized()
        A.ell(c + n * 0.045, r3(R * 1.12), k=0.025)
        A.ell(c + n * (0.05 + R * 1.05), r3(R * 0.8), neg=True, k=0.012)
        ARM_EYES.append((c + n * (0.05 + R * 0.35), n, R, ['s' + s_], 2))
    am = A.mesh(res=0.0085, smooth=3, disp=fine, target=3600)
    w_arm = lambda p, s=s_: bone_w(p, ARM_B[s], 2)
    ao = b.add('arm' + s_, am, skin, region='torso', weight_fn=w_arm, subdiv=0)
    for pl in ao.data.polygons:
        pl.use_smooth = True
    TA = BVHTree.FromPolygons([Vector(v) for v in am[0]], am[1])
    ARMS[s_] = (ao, TA)
    ax = (E - S0_).normalized()
    u_ = ax.cross(V(0, -1, 0)).normalized()
    v_ = u_.cross(ax)
    for i in range(9):  # os anéis de ruga do braço
        c = S0_.lerp(E, 0.12 + i * 0.1)
        a0 = random.uniform(0, 6.28)
        fold(TA, [c + ax * 0.018 * math.sin(a * 2 + i) + (u_ * math.cos(a0 + a) + v_ * math.sin(a0 + a)) * 0.09 for a in [x * 0.85 for x in range(6)]], 0.022, 0.0125, 1, 12, (0.2, 0.2))
    ax = (Hn - E).normalized()
    u_ = ax.cross(V(0, -1, 0)).normalized()
    v_ = u_.cross(ax)
    for i in range(6):  # os tendões do antebraço
        a = i * 1.047 + 0.3
        r_ = u_ * math.cos(a) + v_ * math.sin(a)
        r2 = u_ * math.cos(a + 0.5) + v_ * math.sin(a + 0.5)
        fold(TA, [E.lerp(Hn, 0.02) + r_ * 0.06, E.lerp(Hn, 0.4) + (r_ + r2) * 0.03, E.lerp(Hn, 1.0) + r2 * 0.035], 0.015, 0.011, 1, 9, (0.4, 0.4))
    flush_folds('armFolds' + s_, w_arm)

paint_ao(bo, [TB])
for s_ in 'LR':
    paint_ao(ARMS[s_][0], [ARMS[s_][1], TB])

# OS DEDOS-RAIZ (arte conceitual): cinco, tortos em ziguezague, com nós, afinando até a ponta
for s_ in 'LR':
    sg = 1 if s_ == 'L' else -1
    pc = sk['hand' + s_] + V(0, -0.05, -0.06)
    fingers = []
    for i in range(5):
        ang = [-1.75, -0.62, -0.18, 0.25, 0.72][i] * sg  # o polegar por dentro, os outros em leque para a frente
        d = V(math.sin(ang), -math.cos(ang), 0)
        lat = V(d.y, -d.x, 0)
        L = [0.3, 0.44, 0.5, 0.47, 0.38][i]
        pts = [pc + d * 0.03 + V(0, 0, 0.0)]
        zz = [0.02, 0.055, -0.01, 0.02, 0.0]
        hz_ = [0.0, 0.03, -0.055, -0.1, -0.14]
        for k in range(1, 6):
            t = k / 5
            q = pc + d * (0.03 + L * t) + lat * (zz[k - 1] * (1 if (i + k) % 2 else -1) + random.uniform(-0.012, 0.012))
            q.z = max(0.014, pc.z + hz_[k - 1] * 1.05 + random.uniform(-0.006, 0.01)) if k < 5 else 0.01
            pts.append(q)
        fp, fr = [], []
        rad = [0.03, 0.027, 0.023, 0.018, 0.012, 0.003]
        for k in range(5):
            fp += [pts[k], pts[k].lerp(pts[k + 1], 0.3), pts[k].lerp(pts[k + 1], 0.72)]
            fr += [rad[k] * 1.12, rad[k] * 0.74, rad[k] * 0.72]
        fp.append(pts[5])
        fr.append(rad[5])
        fingers.append(rod(fp, fr, 7))
    fo = b.add('fingers' + s_, merge(*fingers), skin, region='torso', weight_fn=lambda p, s=s_: {'hand' + s: 1.0}, subdiv=0)
    paint(fo, lambda p, pc=pc: COL['pele'].lerp(COL['alto'], 0.35 + 0.35 * n3(p, 18)).lerp(COL['fundo'], lim((p - pc).length / 0.5 - 0.35)))
# o pezinho deformado: quatro dedos tortos
for s_ in 'LR':
    sg = 1 if s_ == 'L' else -1
    ff = sk['foot' + s_]
    toes = []
    for i in range(4):
        a = (i - 1.5) * 0.42
        base = ff + V(math.sin(a) * 0.04 + 0.01 * sg, -0.13, -0.035)
        L = [0.08, 0.1, 0.085, 0.06][i]
        toes.append(rod([base, base + V(math.sin(a) * L * 0.5, -L * 0.55, 0.012), base + V(math.sin(a) * L * 1.1, -L, -0.022)], [0.019, 0.016, 0.004], 6))
    fo = b.add('toes' + s_, merge(*toes), skin, region='torso', weight_fn=lambda p, s=s_: {'foot' + s: 1.0}, subdiv=0)
    paint(fo, lambda p: COL['pele'].lerp(COL['alto'], 0.3))

# ================================================================ A BOCA: o fundo, os dentes em PENTE e o OLHÃO
HW = lambda p: {'hd': 1.0}
b.add('mouthIn', ellipsoid(tuple(MC + FWD * 0.0), (MW * 1.02, 0.03, MH * 1.02), 18, 12), mouth_in, region='torso', weight_fn=HW, subdiv=0)
eR = 0.088
ec = MC + FWD * 0.012 - UP * 0.008
b.add('mouthEye', ellipsoid(tuple(ec), (eR, eR, eR), 24, 18), sclera, region='torso', weight_fn=HW, subdiv=0)
look = (FWD + SIDE * 0.12).normalized()
lu = (UP - look * UP.dot(look)).normalized()


def disc(c, n, r, bulge=0.25, seg=18, rings=3):
    """calota achatada virada para n (íris e pupila rentes ao globo)"""
    n = n.normalized()
    a = n.cross(V(0, 0, 1))
    a = a.normalized() if a.length > 1e-3 else V(1, 0, 0)
    q = n.cross(a)
    v = [tuple(c + n * r * bulge)]
    f = []
    for i in range(1, rings + 1):
        t = i / rings
        for j in range(seg):
            th = j / seg * 2 * math.pi
            v.append(tuple(c + (a * math.cos(th) + q * math.sin(th)) * r * t + n * r * bulge * (1 - t * t)))
    for j in range(seg):
        f.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(rings - 1):
        for j in range(seg):
            x, y = 1 + i * seg + j, 1 + i * seg + (j + 1) % seg
            f.append((x, x + seg, y + seg, y))
    return v, f, None


def eye_parts(c, n, R, pupils, seg=18):
    """íris amarela e as pupilas (1 ou 2 coladas em 8) sobre um globo de raio R"""
    ir = R * 0.52
    front = math.sqrt(R * R - ir * ir)
    iris_ = disc(c + n * (front + R * 0.02), n, ir, 0.26, seg)
    a = n.cross(V(0, 0, 1))
    a = a.normalized() if a.length > 1e-3 else V(1, 0, 0)
    tilt = random.uniform(-0.7, 0.7)
    ax = (a * math.cos(tilt) + n.cross(a) * math.sin(tilt)).normalized()
    pr = ir * (0.42 if pupils > 1 else 0.5)
    at = lambda o: disc(c + n * (front + R * 0.13) + ax * o, n, pr, 0.2, max(8, seg - 6), 2)
    on_ = [at(pr * 0.86), at(-pr * 0.86)] if pupils > 1 else [at(0)]
    extra = [at(pr * 1.5), at(-pr * 1.5)] if pupils == 1 else [at(-pr * 2.0)]
    return iris_, on_, extra


TAU_ = math.tau
LIDS = []  # as pálpebras: dois anéis de pele enrugada em volta dos olhos grandes
eyes, irises, pups, more, tears = [], [], [], [], []
i_, p_, e_ = eye_parts(ec, look, eR, 1, 24)
irises.append((i_, {'hd': 1.0}))
pups += [(q, {'hd': 1.0}) for q in p_]
more += [(q, {'hd': 1.0}) for q in e_]
teeth = []
for up_, n_ in ((1, 17), (-1, 13)):
    for i in range(n_):
        t = i / (n_ - 1) * 2 - 1
        a = t * 1.12
        rim = MC + SIDE * math.sin(a) * MW * 1.04 + UP * up_ * math.cos(a) * MH * 1.02 + FWD * (0.066 - 0.03 * t * t)
        L = (0.062 if up_ > 0 else 0.05) * (1 - 0.35 * t * t) * random.uniform(0.8, 1.2)
        tip_ = rim - UP * up_ * L - SIDE * math.sin(a) * L * 0.25 + FWD * 0.012 + SIDE * random.uniform(-0.006, 0.006)
        teeth.append(rod([rim + UP * up_ * 0.012, rim.lerp(tip_, 0.5) + FWD * 0.007, tip_], [0.0072, 0.0062, 0.0022], 5))
b.add('teeth', merge(*teeth), tooth, region='torso', weight_fn=HW, subdiv=0)
drool = []
for i in range(5):  # a SALIVA (wiki: confundida com as lágrimas)
    x = random.uniform(-0.6, 0.6)
    top = MC + SIDE * x * MW - UP * MH * 1.0 * math.sqrt(1 - x * x * 0.6) + FWD * 0.075
    L = random.uniform(0.07, 0.2)
    drool.append(rod([top + V(random.uniform(-0.004, 0.004), -0.003 * k, -L * k / 3) for k in range(4)], [0.005, 0.0034, 0.0026, 0.006], 5))
b.add('drool', merge(*drool), tear, region='torso', weight_fn=HW, subdiv=0)

# ================================================================ A COROA DE OLHOS: amontoados no alto da cabeça
crown = []
N = 150
for i in range(N):
    z = 1 - 2 * (i + 0.5) / N
    r = math.sqrt(1 - z * z)
    a = i * 2.39996
    d = (SIDE * math.cos(a) * r + FWD * math.sin(a) * r + UP * z)
    front_ = d.dot(FWD)
    if z < (0.42 if front_ > 0.15 else 0.12 if front_ > -0.5 else 0.3) - abs(d.x) * 0.22:
        continue
    R = 0.0235 * random.uniform(0.86, 1.22)
    p = HC + SIDE * d.x * HR[0] * 1.0 + FWD * front_ * HR[1] * 1.0 + UP * z * HR[2] * 1.0
    n = (SIDE * d.x / HR[0] + FWD * front_ / HR[1] + UP * z / HR[2]).normalized()
    crown.append((p + n * R * 0.35, (n + V(random.uniform(-0.3, 0.3), random.uniform(-0.3, 0.1), random.uniform(-0.3, 0.3))).normalized(), R))
print('COROA', len(crown))
cw = []
for c, n, R in crown:
    eyes.append((ellipsoid(tuple(c), (R, R, R), 10, 7), {'hd': 1.0}))
    i_, p_, e_ = eye_parts(c, n, R, 2 if random.random() < 0.3 else 1, 10)
    irises.append((i_, {'hd': 1.0}))
    pups += [(q, {'hd': 1.0}) for q in p_]
    more += [(q, {'hd': 1.0}) for q in e_]
for p, n, R, bones, np_ in EYES + ARM_EYES:
    lid_c, lid_w = p + n * R * 0.3, {bones[0]: 1.0}
    c = p + n * R * (0.42 if len(bones[0]) != 2 or bones[0][0] != 's' else 0.1)
    w = {bones[0]: 1.0}
    eyes.append((ellipsoid(tuple(c), (R, R, R), 18, 13), w))
    i_, p_, e_ = eye_parts(c, (n + V(random.uniform(-0.15, 0.15), -0.2, random.uniform(-0.15, 0.1))).normalized(), R, np_, 16)
    irises.append((i_, w))
    pups += [(q, w) for q in p_]
    more += [(q, w) for q in e_]
    a_ = n.cross(V(0, 0, 1)).normalized()
    q_ = n.cross(a_)
    ring = [c + n * R * 0.12 + (a_ * math.cos(x * TAU_ / 14) + q_ * math.sin(x * TAU_ / 14)) * R * 1.03 for x in range(15)]
    LIDS.append((rod(ring, [R * (0.2 + 0.07 * math.sin(x * 2.1)) for x in range(15)], 6), lid_w))
    ring = [c - n * R * 0.2 + (a_ * math.cos(x * TAU_ / 14) + q_ * math.sin(x * TAU_ / 14)) * R * 1.17 for x in range(15)]
    LIDS.append((rod(ring, [R * (0.19 + 0.06 * math.sin(x * 1.7 + 1)) for x in range(15)], 6), lid_w))
    if n.y < 0.2:  # as LÁGRIMAS que escorrem pela pele
        tr = TB if bones[0][0] != 's' or bones[0] == 'sp' else ARMS[bones[0][1]][1]
        for x in (-0.35, 0.3):
            L = random.uniform(0.06, 0.15)
            pts = []
            for k in range(5):
                loc, nn, _, _ = tr.find_nearest(c + V(x * R, 0, -R * 0.9 - L * k / 4) + n * R * 0.3)
                pts.append(loc + nn * 0.012)
            tears.append((rod(pts, [R * 0.06, R * 0.075, R * 0.06, R * 0.06, R * 0.1], 5), w))
for nm, lst, mat in (('eyes', eyes, sclera), ('irises', irises, iris), ('pupils', pups, pupil), ('tears', tears, tear)):
    for i, (part, w) in enumerate(lst):
        b.add(f'{nm}{i}', part, mat, region='torso', weight_fn=lambda p, w=w: w, subdiv=0)
for i, (part, w) in enumerate(LIDS):
    lo_ = b.add(f'lid{i}', part, skin, region='torso', weight_fn=lambda p, w=w: w, subdiv=0)
    paint(lo_, lambda p, i=i: COL['pele'].lerp(COL['alto'], (0.45 if i % 2 == 0 else 0.15) + 0.3 * n3(p, 22)))
# as pupilas que se multiplicam: uma peça só (prop), escondida no jogo até a transformação (models/props.js)
for i, (part, w) in enumerate(more):
    b.add(f'morePupils{i}', part, pupil, region='torso', weight_fn=lambda p, w=w: w, subdiv=0)
b.group('morePupils', 'prop_morePupils')

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'espreitador.blend'), check_existing=False)
