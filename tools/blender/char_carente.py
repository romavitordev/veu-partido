"""
O CARENTE (Ordem Paranormal: O Segredo na Floresta / Calamidade) — public/models/carente.glb
Criatura de Sangue + Morte do Hotel de Santo Berço (chefe opcional) e lutador do Outro Lado.
Pelas artes da wiki (a miniatura colorida de Calamidade e o traço de corpo inteiro):
  · tronco LARGO e curvado, de carne ocre, com as costelas branco-azuladas à mostra no meio; duas pernas musculosas de garra;
  · a cabeça chata e larga encaixada no peito: crânio esverdeado, QUATRO olhos vermelhos acesos, a franja de dentes e o
    FERRÃO de osso comprido saindo da boca; em volta dela uma COROA de tentáculos grossos, vermelhos e listrados;
  · QUATRO pares de braços de cada lado: as foices vermelhas de cima (dobradas), o braço ocre dobrado de louva-a-deus com
    duas garras, as foices de baixo com a fileira de espinhos, e o braço de mão aberta; mais uma antena fina;
  · dois tentáculos grossos descem dos lados do rosto; chifres no ombro;
  · das costas sobe o tentáculo segmentado que segura o MENINO de camiseta azul, a cabeça aberta em tentáculos.
ESQUELETO: os ossos de lutador (o braço de mão aberta é o sL/eL/handL) + ossos extras animados em src/models/carenteProps.js.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from sculpt_lib import Clay, ridge, n3, rod, vcol_material, paint, catmull
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'carente.glb'
random.seed(204)


def V(x, y, z):
    return Vector((x, y, z))


SX = {'L': 1, 'R': -1}


def esp(v, s):
    return V(v[0] * SX[s], v[1], v[2])


# ================================================================ ESQUELETO (frente = -y; o lado L é +x)
J = {
    'root': V(0, 0, 0), 'rootTip': V(0, 0, 0.1),
    'hips': V(0, 0.12, 0.98), 'sp': V(0, 0.1, 1.14), 'chest': V(0, 0.05, 1.46), 'neck': V(0, -0.1, 1.7), 'hd': V(0, -0.2, 1.68), 'top': V(0, -0.5, 1.8),
}
LADO = {
    's': (0.4, -0.02, 1.54), 'e': (0.5, -0.02, 1.16), 'hand': (0.5, -0.08, 0.8), 'handTip': (0.5, -0.12, 0.62),
    'l': (0.17, 0.1, 0.96), 'k': (0.29, -0.03, 0.54), 'foot': (0.29, 0.08, 0.1), 'toe': (0.29, -0.12, 0.03),
    # a foice de cima: sobe das costas, dobra e a lâmina cai para fora
    'fa': (0.27, 0.2, 1.78), 'fb': (0.62, 0.24, 2.08), 'fc': (0.7, 0.1, 2.52), 'fd': (1.02, -0.12, 2.0),
    # o braço de louva-a-deus
    'ma': (0.36, 0.06, 1.7), 'mb': (0.86, 0.06, 1.92), 'mc': (0.74, -0.3, 1.56), 'md': (0.7, -0.46, 1.26),
    # a foice de baixo, a grande, com os espinhos
    'ga': (0.38, 0.12, 1.42), 'gb': (0.78, 0.16, 1.24), 'gc': (1.06, 0.02, 1.7), 'gd': (1.12, -0.2, 0.62),
    # a antena fina
    'na': (0.34, 0.18, 1.6), 'nb': (0.84, 0.3, 1.8), 'nc': (1.5, 0.2, 1.98),
    # os tentáculos do rosto
    'ta': (0.25, -0.24, 1.6), 'tb': (0.31, -0.4, 1.26), 'tc': (0.24, -0.38, 0.94), 'td': (0.4, -0.46, 0.5),
}
for k, v in LADO.items():
    for s in 'LR':
        J[k + s] = esp(v, s)
J.update({  # o tentáculo das costas e o menino pendurado; o ferrão
    'ca': V(0.0, 0.26, 1.72), 'cb': V(0.12, 0.6, 2.12), 'cc': V(0.16, 0.56, 2.66), 'cd': V(0.04, 0.16, 2.96), 'ce': V(0.0, -0.1, 2.84), 'cf': V(0.0, -0.12, 2.0),
    'xa': V(0, -0.5, 1.5), 'xb': V(0, -0.86, 0.72),
})
EXTRA = [(n + s, a + s, b_ + s, p + (s if p != 'chest' and p != 'hd' else '')) for s in 'LR' for n, a, b_, p in (
    ('foA', 'fa', 'fb', 'chest'), ('foB', 'fb', 'fc', 'foA'), ('foC', 'fc', 'fd', 'foB'),
    ('maA', 'ma', 'mb', 'chest'), ('maB', 'mb', 'mc', 'maA'), ('maC', 'mc', 'md', 'maB'),
    ('gaA', 'ga', 'gb', 'chest'), ('gaB', 'gb', 'gc', 'gaA'), ('gaC', 'gc', 'gd', 'gaB'),
    ('anA', 'na', 'nb', 'chest'), ('anB', 'nb', 'nc', 'anA'),
    ('teA', 'ta', 'tb', 'chest'), ('teB', 'tb', 'tc', 'teA'), ('teC', 'tc', 'td', 'teB'))]
EXTRA += [('caA', 'ca', 'cb', 'chest'), ('caB', 'cb', 'cc', 'caA'), ('caC', 'cc', 'cd', 'caB'), ('caD', 'cd', 'ce', 'caC'), ('menino', 'ce', 'cf', 'caD'), ('ferrao', 'xa', 'xb', 'hd')]
BASE = 18  # os ossos de todo lutador; os extras só valem neste script (no Blender aberto o módulo `lib` continua vivo)
lib.BONES[:] = lib.BONES[:BASE]

b = Builder(thick=(1, 1, 1, 1))
lib.BONES[:] = lib.BONES[:BASE] + EXTRA
sk = b.sk
sk.j.update(J)
bpy.data.objects.remove(b.arm)
b.arm = build_armature(sk)
SEG = {n: (sk[h], sk[t]) for n, h, t, _ in lib.BONES if n != 'root'}


def perto(p, a, c):
    ab = c - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.length_squared)))
    return a + ab * t


def peso(allow, k=2, e=4):
    def f(p):
        p = Vector(p)
        sc = sorted(((1.0 / ((p - perto(p, *SEG[n])).length ** e + 1e-7), n) for n in allow), reverse=True)[:k]
        tot = sum(w for w, _ in sc)
        return {n: w / tot for w, n in sc}
    return f


def lim(t):
    return max(0.0, min(1.0, t))


# ================================================================ materiais e cores
M_CARNE = vcol_material('carne_carente', 0.5)
M_OSSO = vcol_material('osso_carente', 0.35)
M_OLHO = material('eyeglow_carente', '#ff1030', 0.3, emission='#ff0a28', strength=1.6)
M_MENINO = vcol_material('menino_carente', 0.8)
C = {k: Vector(hex_rgb(v)) for k, v in {
    'ocre': '#775036', 'ocreL': '#ad8157', 'ocreD': '#2e1c14', 'sangue': '#8c0f18', 'verm': '#85181b', 'vermL': '#e2694c', 'vermD': '#2c0b15', 'roxo': '#4e2440', 'preto': '#140a0d',
    'osso': '#a9bfc4', 'ossoL': '#dfe9e8', 'ossoD': '#4d5a60', 'cranio': '#7c7048', 'cranioL': '#aa9a68', 'cranioD': '#2f2a1c', 'garra': '#8f8a86',
    'camisa': '#6f97b8', 'pele': '#c99a84', 'short': '#2b2730', 'cabelo': '#5d4a38',
}.items()}


def mix(a, c, t):
    return C[a].lerp(C[c], lim(t)) if isinstance(a, str) else a.lerp(C[c], lim(t))


def ocre(p):
    """a carne: fibras claras e escuras, sulcos fundos, sangue escorrendo em manchas"""
    k = ridge(p.x * 60 + p.y * 48 + p.z * 13 + n3(p, 3.2) * 9 + n3(p, 9) * 3, 2)          # as fibras do músculo
    v = ridge(p.x * 38 - p.z * 17 + n3(p + V(5, 2, 1), 4) * 8, 9)         # e as veias/rachas escuras
    c = mix('ocre', 'ocreL', lim(n3(p, 3.4) * 1.3 + 0.3))
    c = mix(c, 'ocreD', (1 - k) * (0.2 + 0.5 * lim(n3(p + V(1, 8, 3), 2.6) + 0.5)))
    c = mix(c, 'ocreD', v * 0.7)
    return mix(c, 'sangue', smoothstep(0.27, 0.4, n3(p + V(3, 1, 7), 3.6)) * 0.85)


def adiciona(nome, part, mat, wf, cor):
    o = b.add(nome, part, mat, region='torso', weight_fn=wf, subdiv=0)
    paint(o, cor)
    return o


def caminho(pts, n):
    return [catmull(pts, i / n) for i in range(n + 1)]


def tparam(path):
    """a posição 0..1 ao longo do caminho mais perto do ponto"""
    def f(p):
        best, bt = 1e9, 0
        for i in range(len(path) - 1):
            a, c = path[i], path[i + 1]
            ab = c - a
            t = lim((p - a).dot(ab) / max(1e-9, ab.length_squared))
            d = (p - (a + ab * t)).length_squared
            if d < best:
                best, bt = d, (i + t) / (len(path) - 1)
        return bt
    return f


def listrado(path, n, ponta='vermL', raiz='vermD'):
    """o tentáculo vermelho: gomos com a beirada clara, escurece na raiz"""
    T = tparam(path)

    def f(p):
        t = T(p)
        g = ridge(t * n * math.pi * 2 + n3(p, 5) * 0.7, 1)
        c = mix('verm', 'vermD', smoothstep(0.42, 0.04, g) * 0.95 + lim(n3(p, 7)) * 0.5)
        luz = smoothstep(0.05, 0.3, n3(p + V(9, 4, 2), 4.2))                # o brilho claro só em alguns gomos, falhado
        c = mix(c, 'vermL', smoothstep(0.7, 0.95, g) * luz * 0.95)
        c = mix(c, raiz, smoothstep(0.22, 0.0, t) * 0.7)
        return mix(c, ponta, smoothstep(0.86, 1.0, t) * 0.6)
    return f


def tentaculo(nome, pts, rs, gomos, wf, n=40, seg=12, prof=0.2, **k):
    path = caminho(pts, n)
    r = [lk(i / n, rs) * (1 + prof * (ridge(i / n * gomos * math.pi * 2, 1) ** 0.6 - 0.6) + 0.05 * n3(path[i], 9)) for i in range(n + 1)]
    return adiciona(nome, rod(path, r, seg), M_CARNE, wf, listrado(path, gomos, **k))


def lk(x, tab):
    for (a, va), (c, vc) in zip(tab, tab[1:]):
        if x <= c:
            return va + (vc - va) * lim((x - a) / max(1e-9, c - a))
    return tab[-1][1]


def garra(base, dirs, L, r, nome, wf, cor=('ossoL', 'garra')):
    """garra curva: `dirs` = (direção na raiz, direção na ponta)"""
    a, c = Vector(dirs[0]).normalized(), Vector(dirs[1]).normalized()
    pts, p = [Vector(base)], Vector(base)
    for i in range(6):
        p = p + a.lerp(c, i / 5).normalized() * L / 6
        pts.append(p.copy())
    return rod(pts, [r * (1 - (i / 6) ** 1.4 * 0.96) for i in range(7)], 7)


# ================================================================ O TRONCO largo e curvado, com a cova do ventre
def fibra(p):
    return 0.0075 * (ridge(p.x * 60 + p.y * 48 + p.z * 13 + n3(p, 3.2) * 9 + n3(p, 9) * 3, 2) - 0.4) + 0.018 * n3(p, 5)


T = Clay(0.09)
T.ell(V(0, 0.06, 1.5), (0.4, 0.27, 0.27))                       # a massa do peito
T.ell(V(0, 0.17, 1.66), (0.33, 0.23, 0.2))                      # a corcova
T.chain([V(0, 0.08, 1.3), V(0, 0.11, 1.08), V(0, 0.11, 0.96)], [0.21, 0.155, 0.165])
T.ell(V(0, 0.1, 0.96), (0.23, 0.17, 0.12))
for q in (1, -1):
    T.ell(V(q * 0.36, 0.0, 1.55), (0.14, 0.15, 0.15))           # o ombro do braço de mão aberta
    T.ell(V(q * 0.33, 0.1, 1.74), (0.13, 0.13, 0.12))           # e o do louva-a-deus
    T.ell(V(q * 0.33, 0.14, 1.42), (0.12, 0.12, 0.11))
T.ell(V(0, -0.24, 1.24), (0.13, 0.16, 0.2), neg=True, k=0.05)   # a cova aberta das costelas
TR = ['hips', 'sp', 'chest']
adiciona('tronco', T.mesh(res=0.0125, smooth=2, disp=fibra, target=13000), M_CARNE, peso(TR, 2, 3),
         lambda p: mix(ocre(p), 'preto', 0.85 * smoothstep(0.17, 0.09, ((p.x / 1.0) ** 2 + ((p.z - 1.24) / 1.5) ** 2) ** 0.5) * (p.y < 0.02)))

# as COSTELAS branco-azuladas e o esterno
cost = []
for i in range(6):
    z = 1.42 - i * 0.062
    w = lk(i, [(0, 0.17), (2, 0.18), (5, 0.115)])
    for q in (1, -1):
        cost.append(rod(caminho([V(q * w, -0.05, z + 0.03), V(q * w * 0.92, -0.17, z + 0.012), V(q * w * 0.5, -0.225, z - 0.02), V(q * 0.012, -0.225, z - 0.045)], 10), [0.013, 0.016, 0.017, 0.017, 0.017, 0.016, 0.015, 0.014, 0.012, 0.01, 0.006], 7))
cost.append(rod([V(0, -0.225, 1.42), V(0, -0.235, 1.2), V(0, -0.2, 0.99)], [0.02, 0.017, 0.003], 7))
adiciona('costelas', merge(*cost), M_OSSO, peso(['sp', 'chest']), lambda p: mix(mix('osso', 'ossoL', lim(n3(p, 11) + 0.4)), 'ossoD', smoothstep(-0.17, -0.05, p.y) + 0.7 * lim(n3(p, 16))))

# as VÉRTEBRAS furando a pele das costas (PROPOSTA: a arte não mostra as costas)
from mathutils.bvhtree import BVHTree
_o = bpy.data.objects['tronco']
_t = BVHTree.FromPolygons([v.co.copy() for v in _o.data.vertices], [tuple(p.vertices) for p in _o.data.polygons])
vert = []
for i in range(10):
    z = 1.0 + i * 0.062
    h = _t.ray_cast(V(0, 1.2, z), V(0, -1, 0))[0]
    if h:
        vert += [ellipsoid(tuple(h), (0.03, 0.02, 0.023), 10, 7), garra(h + V(0, 0.006, 0), (V(0, 1, 0.1), V(0, 0.5, -1)), 0.062, 0.015, '', None)]
adiciona('vertebras', merge(*vert), M_OSSO, peso(TR, 2, 3), lambda p: mix(mix('cranio', 'osso', lim(n3(p, 9) + 0.5)), 'sangue', lim(n3(p, 12) * 2)))

# ================================================================ AS PERNAS musculosas de garra
for s in 'LR':
    q = SX[s]
    l, k, f = sk['l' + s], sk['k' + s], sk['foot' + s]
    P = Clay(0.05)
    P.chain([l + V(-q * 0.01, 0.01, 0.02), l.lerp(k, 0.4) + V(q * 0.01, -0.025, 0), k + V(0, -0.01, 0.02), k.lerp(f, 0.3) + V(0, 0.03, 0), k.lerp(f, 0.8), f], [0.13, 0.128, 0.082, 0.084, 0.055, 0.056])
    P.ell(l.lerp(k, 0.45) + V(q * 0.045, -0.05, 0), (0.065, 0.06, 0.16))
    P.ell(l.lerp(k, 0.5) + V(-q * 0.045, 0.02, 0), (0.06, 0.07, 0.14))
    P.ell(k.lerp(f, 0.32) + V(0, 0.055, 0), (0.055, 0.045, 0.11))
    P.ell(k + V(0, -0.06, 0.0), (0.045, 0.035, 0.05))
    P.ell(f + V(0, -0.05, -0.045), (0.075, 0.12, 0.045))
    wl = peso(['hips', 'l' + s, 'k' + s, 'foot' + s], 2, 5)
    adiciona('perna' + s, P.mesh(res=0.0115, smooth=2, disp=fibra, target=4600), M_CARNE, wl, ocre)
    wp = lambda p, s=s: {'foot' + s: 1.0}
    dedos, unhas = [], []
    for i, a in enumerate((-0.55, -0.18, 0.18, 0.55)):
        d = V(math.sin(a), -math.cos(a), 0)
        p0 = f + V(0, -0.08, -0.05) + d * 0.05
        p1, p2 = p0 + d * 0.075 + V(0, 0, 0.012), p0 + d * 0.13 + V(0, 0, -0.022)
        dedos.append(rod(caminho([p0, p1, p2], 6), [0.036, 0.036, 0.033, 0.03, 0.029, 0.026, 0.018], 8))
        unhas.append(garra(p2 - d * 0.012, (d + V(0, 0, 0.25), d + V(0, 0, -0.55)), 0.11, 0.019, '', None))
    unhas.append(garra(f + V(q * 0.045, 0.055, 0.05), (V(q * 0.5, 0.8, 0.1), V(q * 0.3, 0.5, -0.9)), 0.1, 0.017, '', None))
    adiciona('dedosPe' + s, merge(*dedos), M_CARNE, wp, ocre)
    adiciona('unhasPe' + s, merge(*unhas), M_OSSO, wp, lambda p: mix('garra', 'ossoL', lim(n3(p, 14) + 0.3)))

# ================================================================ O BRAÇO DE MÃO ABERTA (os ossos do lutador)
for s in 'LR':
    q = SX[s]
    a, e, h = sk['s' + s], sk['e' + s], sk['hand' + s]
    A = Clay(0.04)
    A.chain([a, a.lerp(e, 0.45), e, e.lerp(h, 0.35), h], [0.098, 0.088, 0.062, 0.07, 0.043])
    A.ell(a.lerp(e, 0.4) + V(0, -0.04, 0), (0.05, 0.05, 0.11))
    A.ell(e.lerp(h, 0.25) + V(q * 0.025, 0, 0), (0.05, 0.05, 0.1))
    A.ell(h + V(0, -0.02, -0.06), (0.032, 0.055, 0.06))
    adiciona('braco' + s, A.mesh(res=0.0105, smooth=2, disp=fibra, target=3600), M_CARNE, peso(['chest', 's' + s, 'e' + s, 'hand' + s], 2, 5), lambda p: mix(ocre(p), 'sangue', smoothstep(1.0, 0.72, p.z) * 0.75))
    wm = lambda p, s=s: {'hand' + s: 1.0}
    dedos, unhas = [], []
    for i, (dy, L) in enumerate(((-0.062, 0.15), (-0.03, 0.175), (0.004, 0.17), (0.034, 0.145))):
        p0 = h + V(-q * 0.004, dy - 0.012, -0.1)
        p1 = p0 + V(q * 0.03, dy * 0.5, -L * 0.5)
        p2 = p1 + V(-q * 0.03, dy * 0.25, -L * 0.45)
        dedos.append(rod(caminho([p0, p1, p2], 7), [0.0225, 0.021, 0.0185, 0.021, 0.018, 0.0165, 0.0155, 0.012], 7))
        unhas.append(garra(p2 + V(0, 0, 0.008), (V(-q * 0.2, dy * 2, -1), V(-q * 0.9, dy * 2, -0.7)), 0.1, 0.0135, '', None))
    p0 = h + V(-q * 0.015, -0.055, -0.04)
    dedos.append(rod(caminho([p0, p0 + V(-q * 0.03, -0.05, -0.04), p0 + V(-q * 0.045, -0.055, -0.1)], 6), [0.023, 0.022, 0.02, 0.02, 0.018, 0.016, 0.012], 7))
    unhas.append(garra(p0 + V(-q * 0.045, -0.055, -0.094), (V(-q * 0.2, -0.2, -1), V(-q * 0.9, 0.1, -0.7)), 0.08, 0.0125, '', None))
    adiciona('dedos' + s, merge(*dedos), M_CARNE, wm, lambda p: mix(ocre(p), 'sangue', 0.72))
    adiciona('unhas' + s, merge(*unhas), M_OSSO, wm, lambda p: mix('garra', 'sangue', smoothstep(0.0, 0.3, n3(p, 9))))

# ================================================================ O BRAÇO DE LOUVA-A-DEUS (ocre, dobrado, duas garras de foice)
for s in 'LR':
    q = SX[s]
    p0, p1, p2, p3 = (sk[k + s] for k in ('ma', 'mb', 'mc', 'md'))
    A = Clay(0.035)
    A.chain([p0 - V(q * 0.06, 0, 0.02), p0.lerp(p1, 0.4), p1 + V(0, 0, 0.01), p1.lerp(p2, 0.35), p2], [0.098, 0.084, 0.064, 0.066, 0.04])
    A.ell(p0.lerp(p1, 0.42) + V(0, 0, -0.04), (0.11, 0.06, 0.05))
    A.ell(p1 + V(q * 0.03, 0.02, 0.03), 0.045)
    A.ell(p2, (0.046, 0.046, 0.05))
    adiciona('louva' + s, A.mesh(res=0.0105, smooth=2, disp=fibra, target=3400), M_CARNE, peso(['chest', 'maA' + s, 'maB' + s], 2, 5), ocre)
    g = [garra(p2 + V(q * 0.022, 0, -0.01), (V(q * 0.5, -0.35, -1), V(-q * 0.55, -0.55, -1)), 0.4, 0.028, '', None),
         garra(p2 + V(-q * 0.022, 0, -0.01), (V(-q * 0.65, -0.3, -1), V(q * 0.45, -0.5, -1)), 0.33, 0.025, '', None)]
    adiciona('louvaG' + s, merge(*g), M_OSSO, lambda p, s=s: {'maC' + s: 1.0}, lambda p: mix(mix('garra', 'ossoL', lim(n3(p, 6) + 0.2)), 'ossoD', smoothstep(1.52, 1.6, p.z)))

# ================================================================ AS FOICES vermelhas (as de cima dobradas, as de baixo com a fileira de espinhos)
def foice(nome, s, js, ossos, rb, rl, esp_n, esp_l, curva):
    q = SX[s]
    a, e, c, d = (sk[k + s] for k in js)
    path = caminho([a, a.lerp(e, 0.5) + V(0, 0, 0.02), e, e.lerp(c, 0.5) + V(q * 0.02, 0, 0), c], 26)
    r = [rb * lk(i / 26, [(0, 1.25), (0.22, 1.0), (0.46, 0.78), (0.52, 1.1), (0.6, 0.8), (0.9, 0.82), (1, 1.2)]) for i in range(27)]
    adiciona(nome + 'B' + s, rod(path, r, 10), M_CARNE, peso(['chest', ossos[0] + s, ossos[1] + s], 2, 6), listrado(path, 6))
    lam = caminho([c + (c - d).normalized() * 0.02, c.lerp(d, 0.3) + curva * 0.9, c.lerp(d, 0.65) + curva, d], 22)
    rr = [rl * lk(i / 22, [(0, 1.0), (0.08, 1.35), (0.3, 1.0), (0.7, 0.75), (1, 0.03)]) for i in range(23)]
    TL = tparam(lam)
    fio = V(-q, -0.2, 0)
    dentes = []
    for i in range(esp_n):
        t = 0.24 + 0.66 * i / (esp_n - 1)
        p = catmull(lam, t)
        tg = (catmull(lam, min(1, t + 0.03)) - catmull(lam, t - 0.03)).normalized()
        L = esp_l * (1 - 0.45 * abs(t - 0.5) * 2) * random.uniform(0.85, 1.15)
        dentes.append(garra(p, (fio * 1.0 + tg * 0.6, fio * 0.45 + tg * 1.1), L, 0.0115, '', None))
    w = lambda p, s=s: {ossos[2] + s: 1.0}
    adiciona(nome + 'L' + s, rod(lam, rr, 10, flat=(lambda p: V(0.25 * q, -1, 0.1), 0.5)), M_CARNE, w, lambda p: mix(mix('vermL', 'verm', smoothstep(0.0, 0.2, TL(p)) + 0.5 * n3(p, 6)), 'preto', smoothstep(0.3, 0.95, TL(p)) * 0.85))
    adiciona(nome + 'E' + s, merge(*dentes), M_CARNE, w, lambda p: mix('sangue', 'preto', 0.55 + n3(p, 8)))


for s in 'LR':
    q = SX[s]
    foice('foiceA', s, ('fa', 'fb', 'fc', 'fd'), ('foA', 'foB', 'foC'), 0.05, 0.047, 7, 0.15, V(q * 0.07, -0.03, 0.07))
    foice('foiceB', s, ('ga', 'gb', 'gc', 'gd'), ('gaA', 'gaB', 'gaC'), 0.054, 0.05, 9, 0.21, V(q * 0.16, -0.02, 0.06))
    # a antena
    na, nb, nc = sk['na' + s], sk['nb' + s], sk['nc' + s]
    pa = caminho([na, na.lerp(nb, 0.5) + V(0, 0, 0.02), nb, nb.lerp(nc, 0.5) + V(0, 0, 0.09), nc], 24)
    adiciona('antena' + s, rod(pa, [lk(i / 24, [(0, 0.034), (0.45, 0.02), (0.5, 0.027), (0.56, 0.018), (1, 0.002)]) for i in range(25)], 8), M_CARNE, peso(['anA' + s, 'anB' + s], 2, 6), lambda p: mix('verm', 'vermD', 0.45 + n3(p, 7)))

# ================================================================ A CABEÇA chata e larga, encaixada no peito
HC = V(0, -0.33, 1.6)
WH = lambda p: {'hd': 1.0}
KC = 1.24  # o crânio é grande para o corpo (na arte, metade da largura do peito)
maior = lambda part: xform(part, lambda p: tuple(HC + (p - HC) * KC))
K = Clay(0.035)
K.ell(HC + V(0, 0.05, 0.03), (0.23, 0.17, 0.12))
for q in (1, -1):
    K.ell(HC + V(q * 0.17, 0.02, 0.055), (0.1, 0.11, 0.075), dir=V(q * 0.5, 0.1, 1))   # as abas do crânio
    K.chain([HC + V(q * 0.03, -0.12, 0.03), HC + V(q * 0.12, -0.12, 0.1), HC + V(q * 0.23, -0.03, 0.14)], [0.03, 0.034, 0.022])  # a arcada, em V
    K.chain([HC + V(q * 0.16, -0.05, -0.02), HC + V(q * 0.1, -0.1, -0.1), HC + V(q * 0.045, -0.12, -0.17)], [0.045, 0.036, 0.02])  # a mandíbula
K.chain([HC + V(0, -0.13, 0.13), HC + V(0, -0.155, 0.02), HC + V(0, -0.15, -0.05)], [0.012, 0.03, 0.02])  # a crista do meio
OLHOS = [(q * x, y, z, r) for q in (1, -1) for x, y, z, r in ((0.078, -0.125, 0.038, 0.03), (0.17, -0.075, 0.075, 0.021))]
for x, y, z, r in OLHOS:
    K.ell(HC + V(x, y - 0.02, z), (r * 1.35, r * 1.5, r * 1.2), neg=True, k=0.012)
K.ell(HC + V(0, -0.16, -0.12), (0.062, 0.08, 0.06), neg=True, k=0.02)  # a boca


def cranio(p):
    q = (p - HC) / KC
    c = mix('cranio', 'cranioL', lim(n3(p, 9) * 1.2 + 0.35))
    c = mix(c, 'cranioD', (1 - ridge(p.x * 60 + p.z * 34 + n3(p, 8) * 6, 1)) * 0.75)
    for x, y, z, r in OLHOS:
        c = mix(c, 'preto', smoothstep(r * 1.9, r * 1.05, (q - V(x, y, z)).length))
    return mix(c, 'preto', smoothstep(0.09, 0.05, (q - V(0, -0.13, -0.12)).length) * 0.9)


adiciona('cranio', maior(K.mesh(res=0.0085, smooth=2, disp=lambda p: 0.0085 * (ridge(p.x * 60 + p.z * 34 + n3(p, 8) * 6, 3) - 0.4) + 0.008 * n3(p, 13), target=7000)), M_OSSO, WH, cranio)
b.add('olhos', maior(merge(*[ellipsoid(tuple(HC + V(x, y + 0.004, z)), (r * 0.86, r * 0.8, r * 0.8), 12, 9) for x, y, z, r in OLHOS])), M_OLHO, region='torso', weight_fn=WH, subdiv=0)
dentes = []
for i in range(17):  # a franja de dentes compridos pendurada do beiço
    u = (i - 8) / 8
    p = HC + V(u * 0.135, -0.135 + 0.06 * u * u, -0.035 + 0.02 * abs(u))
    L = lk(abs(u), [(0, 0.1), (0.4, 0.19), (1, 0.1)]) * random.uniform(0.8, 1.2)
    dentes.append(garra(p, (V(u * 0.25, -0.35, -1), V(-u * 0.3, 0.15, -1)), L, 0.0095, '', None))
for i in range(9):  # e os de baixo, subindo
    u = (i - 4) / 4
    dentes.append(garra(HC + V(u * 0.075, -0.125 + 0.03 * u * u, -0.19 + 0.03 * abs(u)), (V(u * 0.2, -0.4, 1), V(0, 0.1, 1)), 0.07 * random.uniform(0.8, 1.2), 0.008, '', None))
adiciona('dentes', maior(merge(*dentes)), M_OSSO, WH, lambda p: mix('cranioL', 'ossoL', lim(n3(p, 12) + 0.5)))

# o FERRÃO de osso, comprido, com a raiz de carne roxa
xa, xb = sk['xa'], sk['xb']
fp = caminho([HC + V(0, -0.1, -0.13), xa + V(0, -0.03, -0.02), xa.lerp(xb, 0.45) + V(0, -0.035, 0), xb], 26)
TF = tparam(fp)
wx = lambda p: {'ferrao': 1.0}
adiciona('ferrao', rod(fp, [lk(i / 26, [(0, 0.05), (0.18, 0.043), (0.24, 0.05), (0.32, 0.034), (0.75, 0.02), (1, 0.001)]) for i in range(27)], 10), M_OSSO, wx,
         lambda p: mix(mix(mix('roxo', 'sangue', lim(n3(p, 9) + 0.5)), 'osso', smoothstep(0.24, 0.42, TF(p)) * (1 - 0.8 * smoothstep(0.1, 0.3, n3(p, 7)) * smoothstep(0.8, 0.5, TF(p)))), 'ossoL', smoothstep(0.6, 0.95, TF(p))))

# ================================================================ A COROA de tentáculos grossos em volta da cova roxa do alto da cabeça
wc = peso(['chest', 'neck', 'hd'], 2, 3)
adiciona('cova', shell := ellipsoid((0, -0.06, 1.74), (0.2, 0.19, 0.09), 26, 12), M_CARNE, wc, lambda p: mix('roxo', 'preto', ridge(math.atan2(p.x, p.y + 0.06) * 13, 2) * 0.7))
for s in 'LR':
    q = SX[s]
    tentaculo('coroaA' + s, [V(q * 0.01, -0.42, 1.74), V(q * 0.13, -0.38, 1.8), V(q * 0.25, -0.2, 1.84), V(q * 0.24, 0.05, 1.87), V(q * 0.1, 0.18, 1.9), V(-q * 0.05, 0.19, 1.88)],
              [(0, 0.032), (0.15, 0.062), (0.6, 0.085), (1, 0.06)], 9, wc, n=52, seg=14)
    tentaculo('coroaB' + s, [V(q * 0.16, 0.2, 1.8), V(q * 0.31, 0.02, 1.78), V(q * 0.33, -0.17, 1.7), V(q * 0.27, -0.27, 1.58), V(q * 0.25, -0.26, 1.46)],
              [(0, 0.06), (0.4, 0.08), (1, 0.068)], 7, wc, n=42, seg=14)
    # o que desce do lado do rosto, enrolando
    a, c, d, e = (sk[k + s] for k in ('ta', 'tb', 'tc', 'td'))
    tentaculo('tent' + s, [a + V(0, 0.02, 0.05), a.lerp(c, 0.5) + V(q * 0.05, -0.06, 0), c, c.lerp(d, 0.5) + V(-q * 0.07, -0.05, 0), d, d.lerp(e, 0.4) + V(q * 0.09, -0.04, 0.02), d.lerp(e, 0.75) + V(-q * 0.03, 0.02, 0), e],
              [(0, 0.082), (0.35, 0.066), (0.7, 0.036), (1, 0.003)], 13, peso(['chest', 'teA' + s, 'teB' + s, 'teC' + s], 2, 5), n=72, seg=13)
    esp_ = [garra(p, (d0, d1), L, r, '', None) for p, d0, d1, L, r in (
        (V(q * 0.27, 0.16, 1.88), V(q * 0.5, 0.2, 1), V(-q * 0.35, 0.1, 1), 0.3, 0.04), (V(q * 0.38, 0.03, 1.78), V(q, -0.1, 0.5), V(q * 0.4, -0.2, 1), 0.14, 0.024),
        (V(q * 0.38, -0.15, 1.66), V(q, -0.5, 0.1), V(q * 0.5, -0.4, 0.8), 0.12, 0.02), (V(q * 0.32, -0.3, 1.46), V(q, -0.8, 0), V(q * 0.4, -0.5, 0.8), 0.1, 0.017))]
    adiciona('chifres' + s, merge(*esp_), M_OSSO, wc, lambda p: mix('vermD', 'cranio', smoothstep(1.75, 2.1, p.z) + 0.3 * n3(p, 8)))

# ================================================================ O TENTÁCULO DAS COSTAS e o MENINO pendurado
cp = [sk[k] for k in ('ca', 'cb', 'cc', 'cd', 'ce')]
tentaculo('cauda', [cp[0] + V(0, -0.06, -0.08), cp[0], cp[0].lerp(cp[1], 0.5) + V(0, 0.03, -0.05), cp[1], cp[1].lerp(cp[2], 0.5) + V(0.03, 0.05, 0), cp[2], cp[2].lerp(cp[3], 0.5) + V(0, 0.02, 0.1), cp[3], cp[4]],
          [(0, 0.15), (0.2, 0.125), (0.55, 0.092), (0.85, 0.07), (1, 0.062)], 15, peso(['chest', 'caA', 'caB', 'caC', 'caD'], 2, 5), n=90, seg=16, prof=0.26)
M0 = cp[4]
wn = lambda p: {'menino': 1.0}
tb = []
for i in range(9):  # a cabeça aberta em tentáculos
    a = i / 9 * TAU + 0.2
    d = V(math.sin(a), -math.cos(a), 0)
    L = random.uniform(0.8, 1.15)
    tb.append(([M0 + V(0, 0, -0.03), M0 + d * 0.1 * L + V(0, 0, 0.035), M0 + d * 0.2 * L + V(0, 0, 0.0), M0 + d * 0.22 * L + V(0, 0, -0.1), M0 + d * 0.15 * L + V(0, 0, -0.16)]))
for i, pts in enumerate(tb):
    tentaculo(f'flor{i}', pts, [(0, 0.045), (0.5, 0.027), (1, 0.002)], 6, wn, n=16, seg=8)
adiciona('nucleo', ellipsoid(tuple(M0 + V(0, -0.005, -0.03)), (0.075, 0.075, 0.075), 14, 10), M_CARNE, wn, lambda p: mix('sangue', 'vermD', lim(n3(p, 14) + 0.5)))
B0 = M0 + V(0, 0, -0.1)
mn = Clay(0.025)
mn.chain([B0, B0 + V(0, 0.012, -0.06)], [0.032, 0.036])
MC = Clay(0.03)  # a camiseta, murcha
MC.chain([B0 + V(0, 0.015, -0.09), B0 + V(0, 0.02, -0.2), B0 + V(0, 0.01, -0.32)], [0.075, 0.084, 0.088])
for q in (1, -1):
    MC.chain([B0 + V(q * 0.06, 0.015, -0.09), B0 + V(q * 0.125, 0.0, -0.17)], [0.043, 0.046])
    mn.chain([B0 + V(q * 0.12, 0.0, -0.16), B0 + V(q * 0.12, -0.035, -0.28), B0 + V(q * 0.05, -0.095, -0.4)], [0.027, 0.023, 0.02])  # os braços para a frente, moles
    mn.ell(B0 + V(q * 0.043, -0.1, -0.43), (0.02, 0.018, 0.035))
    mn.chain([B0 + V(q * 0.045, 0.0, -0.46), B0 + V(q * 0.05, -0.03, -0.6), B0 + V(q * 0.045, 0.02, -0.74)], [0.038, 0.032, 0.022])
    mn.chain([B0 + V(q * 0.045, 0.02, -0.75), B0 + V(q * 0.045, -0.035, -0.8)], [0.022, 0.016])
SH = Clay(0.03)
for q in (1, -1):
    SH.chain([B0 + V(q * 0.035, 0.01, -0.34), B0 + V(q * 0.05, -0.012, -0.5)], [0.06, 0.054])
dob = lambda p: 0.005 * (ridge(p.z * 40 + p.x * 26 + n3(p, 9) * 3, 2) - 0.4)
adiciona('mPele', mn.mesh(res=0.0085, smooth=2, target=1500), M_MENINO, wn, lambda p: mix('pele', 'sangue', smoothstep(B0.z - 0.08, B0.z, p.z) * 0.8 + smoothstep(0.3, 0.45, n3(p, 8))))
adiciona('mCamisa', MC.mesh(res=0.0085, smooth=2, disp=dob, target=1500), M_MENINO, wn, lambda p: mix(mix('camisa', 'ossoD', lim(n3(p, 8)) * 0.5), 'sangue', smoothstep(B0.z - 0.16, B0.z - 0.05, p.z + 0.04 * n3(p, 15)) * 0.85))
adiciona('mShort', SH.mesh(res=0.0085, smooth=2, disp=dob, target=900), M_MENINO, wn, lambda p: C['short'] * (0.8 + 0.5 * n3(p, 8)))

# ================================================================ exporta (junta por material) e devolve a lista de ossos ao normal
b.export(OUT)
lib.BONES[:] = lib.BONES[:BASE]
