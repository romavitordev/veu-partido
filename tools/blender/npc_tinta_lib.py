"""
Peças comuns dos ANIMAIS INFECTADOS PELA TINTA (O Segredo na Ilha), refeitos em 2026-12-23 olhando as miniaturas oficiais
(dono: "os bichos de tipora também precisam ser atualizados"): o pelo em MECHAS chatas e pontudas (o traço das miniaturas), as
VEIAS grossas que saem da carne e atravessam o pelo, o OLHO vermelho com raios pálidos em volta, as costelas soltas em gancho
e a carne que derrete em fios. Coordenadas do jogo (x esquerda, y cima, z frente).
"""
import math
import random

from mathutils import Vector
from mathutils.bvhtree import BVHTree

from lib import material
from npc_lib import rod, add, parts
from npc_sculpt_lib import vcol_material, ridge, n3, b2g, g2b
from npc_fera_lib import pal, clamp01, smooth, radii, tube, claw, on_surface

C = pal(fur='#654a2e', tip='#a07c50', dark='#33231a', flesh='#5c1c15', raw='#8c3a2a', deep='#1a0708', hoof='#3e3530', snout='#645c57')


def mats(tag):
    """os materiais de um bicho (as palavras vein/tooth/goo/claw/bone/maw/lingua/glow não ganham contorno no jogo)"""
    return {
        'fur': vcol_material(f'pele_{tag}', 0.85),
        'mecha': material(f'mecha_{tag}', '#6a4c30', 0.9),
        'mecha2': material(f'mecha2_{tag}', '#946f48', 0.9),
        'mechaD': material(f'mecha3_{tag}', '#40301f', 0.9),
        'vein': material(f'vein_{tag}', '#8a382a', 0.4),
        'raio': material(f'vein_raio_{tag}', '#a39a94', 0.5),
        'costela': material(f'bone_costela_{tag}', '#80563c', 0.5),
        'tooth': material(f'tooth_{tag}', '#b98a5a', 0.4),
        'maw': material(f'maw_{tag}', '#220607', 0.7),
        'claw': material(f'claw_{tag}', '#1b1614', 0.4),
        'eye': material(f'glow_{tag}', '#ff4a2a', 0.3, emission='#ff4a2a', strength=1.8),
        'goo': material(f'goo_{tag}', '#5c1712', 0.25),
        'lingua': material(f'lingua_{tag}', '#8a2f2c', 0.4),
    }


def fur_disp(k=1.0):
    def f(p):
        return 0.012 * k * (ridge((p.x + p.y * 0.4) * 90 + p.z * 12 + n3(p, 9) * 1.6, 2) - 0.4) + 0.008 * k * n3(p, 7)
    return f


def fur_c(p, flesh=0.0):
    """pelo castanho com a ponta clara; flesh 0..1 = a pele aberta: carne vermelha em tiras, preta no fundo"""
    k = ridge((p.x + p.y * 0.4) * 90 + p.z * 12 + n3(p, 9) * 1.6, 2)
    a = C['dark'].lerp(C['fur'], clamp01(0.35 + k * 0.8 + n3(p, 4) * 0.4)).lerp(C['tip'], clamp01(k * 0.7 + n3(p, 6) * 0.6 - 0.35))
    if flesh <= 0:
        return a
    m = ridge(p.z * 60 + p.y * 14 + n3(p, 8) * 2.2, 2)
    b = C['deep'].lerp(C['flesh'], clamp01(m * 1.5)).lerp(C['raw'], clamp01(m * 1.3 - 0.65))
    return a.lerp(b, clamp01(flesh))


def _bvh(obj):
    me = obj.data
    return BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])


def raio(obj, pts, d, lift=0.0):
    """os pontos onde um raio na direção d bate na peça (de fora para dentro); o que passa por fora vai ao ponto mais perto.
    (o ponto mais perto sozinho JUNTA tudo na crista: a crina virava uma barbatana e as veias, um feixe reto)"""
    bv = _bvh(obj)
    dd = g2b(Vector(d)).normalized()
    out = []
    for p in pts:
        h, n, _, _ = bv.ray_cast(g2b(Vector(p)) - dd * 2, dd)
        if h is None:
            h, n, _, _ = bv.find_nearest(g2b(Vector(p)))
        out.append(tuple(b2g(h) + b2g(n).normalized() * lift))
    return out


def pelo(jnt, name, obj, n, ok, flow, L, r, mts, lift=0.35, curva=0.25, seg=4):
    """MECHAS chatas de pelo espalhadas na superfície: nascem coladas, seguem flow(p) e a ponta levanta (ou cai)"""
    me = obj.data
    polys = [f for f in me.polygons if ok(b2g(f.center))]
    if not polys:
        return
    for i in range(n):
        f = random.choice(polys)
        p, nr = b2g(f.center), b2g(f.normal).normalized()
        d = Vector(flow(p))
        d = (d - nr * d.dot(nr)).normalized()
        ln = random.uniform(*L)
        sd = nr.cross(d) * random.uniform(-0.18, 0.18)
        P = [p - nr * r * 0.7, p + (d + sd) * ln * 0.45 + nr * ln * lift * 0.55, p + (d + sd * 2) * ln + nr * ln * lift - Vector((0, ln * curva, 0))]
        rr = r * random.uniform(0.75, 1.2)
        add(jnt, f'{name}{i}', rod(smooth(P, 4), [rr, rr * 0.95, rr * 0.55, 0.001], seg=seg, flat=0.55), random.choice(mts))


def veia(jnt, name, obj, P, r, mat, n=16, wob=0.035, fim=0.45, lado=True):
    """VEIA grossa que serpenteia POR CIMA da peça (meio enterrada), com um galho no meio"""
    ph = random.uniform(0, 6)
    Q = [Vector(p) + Vector((math.sin(i * 1.1 + ph), math.cos(i * 0.9 + ph), math.sin(i * 1.5 + ph) * 0.8)) * wob for i, p in enumerate(smooth(P, n))]
    S = raio(obj, Q, (-1 if Q[0].x > 0 else 1, 0, 0), r * 0.4) if lado else on_surface(obj, Q, r * 0.45)
    if lado:  # alisa os saltos (onde o raio passa de uma massa para outra)
        V = [Vector(p) for p in S]
        S = [tuple(V[0])] + [tuple((V[i - 1] + V[i] * 2 + V[i + 1]) / 4) for i in range(1, n - 1)] + [tuple(V[-1])]
    add(jnt, name, rod(S, radii([r * 0.8, r, r * 0.95, r * fim], n), seg=6), mat)
    k = random.randint(n // 3, n * 2 // 3)
    b = Vector(S[k])
    t = (Vector(S[k + 1]) - Vector(S[k - 1])).normalized()
    side = Vector((0, 1, 0)).cross(t).cross(t) * random.choice((1, -1))
    G = on_surface(obj, [b + (side * 0.9 + t * 0.4) * r * 3.2 * j for j in range(5)], r * 0.25)
    add(jnt, name + 'g', rod(G, radii([r * 0.7, r * 0.5, r * 0.15], 5), seg=5), mat)


def olho(jnt, name, obj, c, r, M, raios=9, L=0.09):
    """o OLHO arregalado: a bola vermelha na órbita preta e os RAIOS pálidos correndo pela cara (as três miniaturas têm)"""
    c = Vector(on_surface(obj, [c], 0)[0])
    bv = _bvh(obj)
    nr = b2g(bv.find_nearest(g2b(c))[1]).normalized()
    u = nr.cross(Vector((0, 1, 0))).normalized()
    v = nr.cross(u)
    add(jnt, name + 'orb', rod([tuple(c - nr * r * 0.6), tuple(c + nr * r * 0.12)], [r * 1.7, r * 1.45], seg=10), M['maw'])
    add(jnt, name, rod([tuple(c - nr * r * 0.2), tuple(c + nr * r * 0.45), tuple(c + nr * r * 0.85)], [r, r * 0.88, r * 0.4], seg=9), M['eye'])
    for i in range(raios):
        a = i / raios * math.tau + random.uniform(-0.2, 0.2)
        d = u * math.cos(a) + v * math.sin(a)
        w = u * -math.sin(a) + v * math.cos(a)
        ln = L * random.uniform(0.7, 1.35)
        P = [c + d * (r * 1.2 + ln * t) + w * math.sin(t * 5 + i) * ln * 0.12 for t in (0, 0.3, 0.6, 1)]
        add(jnt, f'{name}raio{i}', rod(on_surface(obj, P, r * 0.12), [r * 0.3, r * 0.26, r * 0.18, 0.001], seg=4), M['raio'])


def fio_carne(jnt, name, a, b, r, mat, cai=0.1):
    """a carne esticada entre dois pontos: grossa nas pontas, fina e caída no meio"""
    a, b = Vector(a), Vector(b)
    P = [a, a.lerp(b, 0.3) - Vector((0, cai * 0.6, 0)), a.lerp(b, 0.65) - Vector((0, cai, 0)), b]
    add(jnt, name, rod(smooth(P, 7), [r, r * 0.65, r * 0.45, r * 0.4, r * 0.45, r * 0.65, r], seg=5), mat)


def inclina(a):
    """q(x, y, z) girado para CIMA de a rad em volta do eixo x (a cabeça erguida)"""
    c, s = math.cos(a), math.sin(a)
    return lambda x, y, z: Vector((x, y * c + z * s, z * c - y * s))


SEM_CONTORNO = ('vein', 'tooth', 'claw', 'maw', 'goo', 'ink', 'lingua', 'bone', 'cabelo')


def juntar(tag):
    """menos MALHAS por bicho (o jogo desenha uma por junta e material): as peças de cor lisa levam a cor para o vértice e
    passam a dividir dois materiais — `pele_*` (com contorno) e `vein_*` (sem). O olho aceso fica de fora."""
    import bpy
    dois = (vcol_material(f'pele_u_{tag}', 0.8), vcol_material(f'vein_u_{tag}', 0.5))
    for objs in parts.values():
        for o in objs:
            m = o.data.materials[0]
            if 'glow' in m.name:
                continue
            if 'Col' not in o.data.color_attributes:
                b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value
                ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
                ca.data.foreach_set('color', [b[0], b[1], b[2], 1.0] * len(ca.data))
            o.data.materials[0] = dois[any(k in m.name for k in SEM_CONTORNO)]
