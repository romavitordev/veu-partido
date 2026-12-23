"""
Ajudantes das FERAS esculpidas (os Felinos e as Araras do Sertão, as criaturas do Lodo): caminhos lisos, garras de osso
com base de carne, veias coladas na superfície, patas de gato, crânio de gato, pingos. Coordenadas do jogo (x esquerda,
y cima, z frente), por cima de npc_lib (peças rígidas) e npc_sculpt_lib (Sculpt).
"""
import math
import random

from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

from lib import hex_rgb
from npc_lib import rod, curve, add, T
from npc_sculpt_lib import Sculpt, ridge, n3, b2g, g2b


def pal(**kw):
    return {k: Vector(hex_rgb(v)) for k, v in kw.items()}


def clamp01(x):
    return max(0.0, min(1.0, x))


def smooth(P, n=24):
    """Catmull-Rom passando por todos os pontos, com n amostras"""
    P = [Vector(p) for p in P]
    Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(P) - 1)
        k = min(int(t), len(P) - 2)
        t -= k
        a, b, c, d = Q[k:k + 4]
        out.append(tuple((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * 0.5))
    return out


def radii(rs, n):
    """interpola uma lista curta de raios para n pontos"""
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(rs) - 1)
        k = min(int(t), len(rs) - 2)
        out.append(rs[k] + (rs[k + 1] - rs[k]) * (t - k))
    return out


def tube(jnt, name, P, rs, mat, n=12, seg=7, flat=1.0):
    return add(jnt, name, rod(smooth(P, n), radii(rs, n), seg=seg, flat=flat), mat)


def claw(jnt, name, P, r, mat, n=7, seg=6):
    """garra/presa/chifre: grossa na base, fina na ponta, pelo caminho P"""
    return add(jnt, name, rod(smooth(P, n), [max(0.0008, r * (1 - (i / (n - 1)) ** 1.6)) for i in range(n)], seg=seg), mat)


def on_surface(obj, pts, off):
    """projeta os pontos (locais da junta) na superfície da peça esculpida"""
    me = obj.data
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    out = []
    for p in pts:
        co, nn, _, _ = bvh.find_nearest(g2b(p))
        out.append(tuple(b2g(co + nn * off)))
    return out


def vein(jnt, name, obj, P, r, mat, n=12, wob=0.02):
    """uma VEIA saltada serpenteando pela pele da peça"""
    ph = random.uniform(0, 6)
    Q = [Vector(p) + Vector((math.sin(i * 1.7 + ph), math.cos(i * 1.3 + ph), math.sin(i * 2.3 + ph))) * wob for i, p in enumerate(smooth(P, n))]
    return add(jnt, name, rod(on_surface(obj, Q, r * 0.3), radii([r, r * 0.9, r * 0.35], n), seg=5), mat)


def drips(jnt, pts, mat, lo=0.08, hi=0.3, r=0.012):
    """a carne pingando: fios com a gota na ponta"""
    for i, p in enumerate(pts):
        L = random.uniform(lo, hi)
        x, y, z = p
        w = random.uniform(-0.02, 0.02)
        add(jnt, f'pingo{i}', rod([(x, y + 0.03, z), (x + w, y - L * 0.4, z), (x + w * 0.6, y - L * 0.8, z), (x + w * 0.5, y - L, z), (x + w * 0.5, y - L - r, z)],
                                  [r * 1.5, r * 0.6, r * 0.45, r * 0.95, 0.001], seg=6), mat)


def paw(S, c, k=1.0, group='pale', out=0.0):
    """a pata de gato: a almofada e quatro dedos gordos; devolve as bases das garras (posição, direção)"""
    c = Vector(c)
    S.ell(c, (0.075 * k, 0.05 * k, 0.085 * k), group)
    tips = []
    for i in range(4):
        a = (i - 1.5) * 0.4 + out
        d = Vector((math.sin(a), 0, math.cos(a)))
        p = c + d * 0.095 * k + Vector((0, -0.008 * k, 0))
        S.chain([tuple(c + d * 0.04 * k), tuple(p)], [0.036 * k, 0.034 * k], group, step=0.6)
        tips.append((p + d * 0.028 * k, d))
    return tips


def paw_claws(jnt, name, tips, mat, k=1.0, L=0.075):
    for i, (p, d) in enumerate(tips):
        claw(jnt, f'{name}{i}', [p - d * 0.01, p + d * L * 0.5 * k + Vector((0, 0.008 * k, 0)), p + d * L * k + Vector((0, -0.028 * k, 0))], 0.015 * k, mat, n=5)


def cat_skull(jnt, name, mat, col, bone, dark, tooth, k=1.0, at=(0, 0, 0), target=900, up=0.0):
    """o CRÂNIO de gato sem pele, virado para +z: testa larga, maçãs saltadas, focinho curto, órbitas fundas, e as presas de
    cima. `at` = o encaixe da mandíbula; up = quanto a cabeça vai jogada para trás (rad)"""
    o = Vector(at)
    cu, su = math.cos(up), math.sin(up)
    q = lambda x, y, z: tuple(o + Vector((x, y * cu + z * su, z * cu - y * su)) * k)
    S = Sculpt(name)
    S.ell(q(0, 0.07, -0.02), (0.1 * k, 0.08 * k, 0.11 * k), 'bone')
    S.ell(q(0, 0.095, 0.07), (0.075 * k, 0.05 * k, 0.07 * k), 'bone')  # a testa
    S.ell(q(0, 0.045, 0.16), (0.062 * k, 0.045 * k, 0.075 * k), 'bone')  # o focinho curto
    for s in (1, -1):
        S.chain([q(s * 0.055, 0.035, 0.17), q(s * 0.1, 0.045, 0.08), q(s * 0.095, 0.06, -0.03)], [0.03 * k, 0.03 * k, 0.022 * k], 'bone')  # a maçã
        S.ell(q(s * 0.055, 0.088, 0.13), (0.036 * k, 0.03 * k, 0.045 * k), 'bone', neg=True)  # a órbita
        S.chain([q(s * 0.05, 0.13, 0.1), q(s * 0.085, 0.12, 0.07)], [0.022 * k, 0.016 * k], 'bone')  # a sobrancelha brava
        S.ell(q(s * 0.016, 0.065, 0.235), (0.012 * k, 0.018 * k, 0.02 * k), 'bone', neg=True)  # as narinas
        S.chain([q(s * 0.08, 0.12, -0.05), q(s * 0.115, 0.17, -0.085)], [0.026 * k, 0.012 * k], 'bone')  # a ponta da orelha
    ob = S.build(jnt, mat, target, res=0.0075 * k, smooth=2, disp=lambda p: 0.004 * k * n3(p, 26), color=col)
    for s in (1, -1):
        add(jnt, f'{name}_orb{s}', rod([q(s * 0.05, 0.088, 0.1), q(s * 0.056, 0.088, 0.128)], 0.028 * k, seg=8), dark)
        claw(jnt, f'{name}_canino{s}', [q(s * 0.042, 0.025, 0.2), q(s * 0.05, -0.05, 0.222), q(s * 0.044, -0.115, 0.2)], 0.018 * k, tooth, n=6)
        for i in range(4):
            z = 0.165 - i * 0.032
            claw(jnt, f'{name}_dente{s}{i}', [q(s * (0.056 + i * 0.006), 0.02, z), q(s * (0.06 + i * 0.006), -0.03 - 0.012 * (i % 2), z + 0.004)], 0.011 * k, tooth, n=3, seg=5)
    for i in range(3):
        claw(jnt, f'{name}_inc{i}', [q((i - 1) * 0.018, 0.02, 0.226), q((i - 1) * 0.018, -0.018, 0.23)], 0.008 * k, tooth, n=3, seg=5)
    return ob


def spots(p, s=10.0, stretch=(1, 1, 0.65)):
    """as manchas da onça: 1 no miolo da mancha, 0 fora (células de Voronoi, com a borda roída pelo ruído)"""
    q = Vector((p.x * stretch[0], p.y * stretch[1], p.z * stretch[2])) * s
    d = noise.voronoi(q)[0][0]
    return clamp01((0.36 + n3(p, 23) * 0.3 - d) * 7)


# ------------------------------------------------------------------ o LODO de O Segredo na Floresta: preto, feito de fios
LODO = '#0b0b0d'
FIO = '#74747c'
_L0, _L1 = Vector(hex_rgb('#101014')), Vector(hex_rgb('#4c4c55'))


def lodo_ridges(p, k=1.0):
    """o relevo de fios: cristas finas e tortas"""
    return 0.006 * k * (ridge((p.x + p.y) * 70 + p.z * 40 + n3(p, 3) * 7, 2) - 0.4) + 0.004 * k * n3(p, 13)


def lodo_c(p, S=None):
    """a cor do Lodo: preto no fundo dos sulcos, cinza-chumbo na crista (senão vira uma mancha chapada no escuro da fase)"""
    k = ridge((p.x + p.y) * 70 + p.z * 40 + n3(p, 3) * 7, 2)
    return _L0.lerp(_L1, clamp01(k * 0.9 + n3(p, 5) * 0.4 - 0.15))


def fios(jnt, name, obj, n, L, flow, mat, w=0.007, steps=7, ok=None, wave=0.35, off=0.005):
    """FIOS claros correndo por cima da peça (é o desenho das miniaturas do Lodo): cada um anda colado na superfície na
    direção flow(p)"""
    me = obj.data
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    polys = [f for f in me.polygons if ok is None or ok(b2g(f.center))]
    if not polys:
        return
    from npc_lib import ribbon
    for i in range(n):
        f = random.choice(polys)
        p = b2g(f.center)
        ph = random.uniform(0, 6)
        pts, nn = [], None
        st = L * random.uniform(0.6, 1.3) / steps
        for k in range(steps):
            co, nr, _, _ = bvh.find_nearest(g2b(p))
            q, nr = b2g(co), b2g(nr).normalized()
            nn = nn or nr
            pts.append(tuple(q + nr * off))
            d = Vector(flow(q))
            d = d - nr * d.dot(nr)
            if d.length < 1e-4:
                break
            d.normalize()
            p = q + (d + nr.cross(d) * math.sin(ph + k * 0.9) * wave) * st
        if len(pts) > 3:
            m = len(pts) - 1
            add(jnt, f'{name}{i}', ribbon(pts, [w * (0.25 + 0.75 * math.sin(math.pi * (0.12 + 0.8 * j / m))) for j in range(m + 1)], normal=tuple(nn)), mat)


def mecha(jnt, name, P, r, mat, n=9, seg=7):
    """uma MECHA grossa de Lodo, curva, que afina em ponta (as "chamas" das miniaturas)"""
    return add(jnt, name, rod(smooth(P, n), [max(0.001, r * (0.75 + 0.5 * math.sin(math.pi * min(1, i / (n - 1) * 1.3)) * 0.5) * (1 - (i / (n - 1)) ** 2.2)) for i in range(n)], seg=seg), mat)


def mao(S, jnt, name, c, fwd, side, mat_claw, group='sk', k=1.0, n=4, spread=0.42, L=0.11, down=0.04):
    """a MÃO de garras das miniaturas: a palma e os dedos compridos abertos no chão. Chame antes de S.build"""
    c, fwd, side = Vector(c), Vector(fwd).normalized(), Vector(side).normalized()
    S.ell(c, (0.05 * k, 0.035 * k, 0.055 * k), group)
    for i in range(n):
        a = (i - (n - 1) / 2) * spread
        d = fwd * math.cos(a) + side * math.sin(a)
        p1 = c + d * L * 0.55 * k + Vector((0, 0.02 * k, 0))
        p2 = c + d * L * 1.05 * k - Vector((0, down * 0.35 * k, 0))
        S.chain([tuple(c + d * 0.02 * k), tuple(p1), tuple(p2)], [0.024 * k, 0.021 * k, 0.017 * k], group, step=0.55)
        claw(jnt, f'{name}{i}', [p2 - d * 0.008, p2 + d * 0.05 * k + Vector((0, 0.006 * k, 0)), p2 + d * 0.095 * k - Vector((0, down * 0.6 * k, 0))], 0.0165 * k, mat_claw, n=5)


def rachado(p, s=7.0):
    """1 nas rachaduras da pele seca (borda entre células de Voronoi)"""
    d = noise.voronoi(Vector((p.x, p.y, p.z)) * s + Vector((n3(p, 5), n3(p, 6), 0)) * 0.6)[0]
    return clamp01(1 - (d[1] - d[0]) * 6)
