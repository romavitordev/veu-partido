"""
A MATA DA FLORESTA DAS ARANHAS (O Segredo na Floresta, parte 1): as peças do cenário, que o jogo espalha (src/pve/florestaCenario.js).
Troncos secos e tortos, a árvore em espiral perto de Santo Berço, samambaia, tronco caído, casulo, os fundos do bar Suvaco Seco, os
lugares onde se procura o sinalizador, o arco de madeira e as casas ao longe. Cor por vértice com sombra de contato (raios na malha).
Tudo em coordenadas do JOGO (y para cima, frente = +z). PROPOSTA: a forma das peças (na série a mata aparece só no escuro).
  blender -b --factory-startup --python-exit-code 1 -P tools/blender/npc_mata.py -- public/npcs/mata.glb
"""
import math
import random
import sys

import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
TAU = math.tau


def lin(h):
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))


def mix(a, b, k):
    k = max(0, min(1, k))
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


class M:
    """uma peça: junta tubos, caixas e folhas; cada vértice com a cor"""

    def __init__(self, seed=1):
        self.v, self.f, self.c, self.R = [], [], [], random.Random(seed)

    def add(self, verts, faces, cols):
        o = len(self.v)
        self.v += [Vector(p) for p in verts]
        self.c += cols
        self.f += [tuple(i + o for i in q) for q in faces]

    def tube(self, pts, rad, n, col, lump=0.0, cap=True):
        pts = [Vector(p) for p in pts]
        V, F, C = [], [], []
        up = Vector((0.13, 0.05, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(up).normalized()
            b = d.cross(a)
            up = -a.cross(d) if False else up
            for k in range(n):
                t = k / n * TAU
                w = a * math.cos(t) + b * math.sin(t)
                r = rad[i] * (1 + lump * noise.noise((p + w * rad[i]) * 2.3))
                q = p + w * r
                V.append(q)
                C.append(col(q, i / (len(pts) - 1)) if callable(col) else col)
        for i in range(len(pts) - 1):
            for k in range(n):
                F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
        if cap:
            F += [tuple(range(n))[::-1], tuple((len(pts) - 1) * n + k for k in range(n))]
        self.add(V, F, C)

    def box(self, c, s, col, yaw=0.0, bev=0.02, tilt=0.0):
        x, y, z = (q / 2 for q in s)
        b = min(bev, x * 0.4, y * 0.4, z * 0.4)
        cy, sy, ct, st = math.cos(yaw), math.sin(yaw), math.cos(tilt), math.sin(tilt)
        V = []
        for sx in (-1, 1):
            for sv in (-1, 1):
                for sz in (-1, 1):
                    for ax in range(3):
                        p = [sx * (x - (0 if ax == 0 else b)), sv * (y - (0 if ax == 1 else b)), sz * (z - (0 if ax == 2 else b))]
                        p = [p[0] * ct - p[1] * st, p[0] * st + p[1] * ct, p[2]]
                        V.append((c[0] + p[0] * cy + p[2] * sy, c[1] + p[1], c[2] - p[0] * sy + p[2] * cy))
        bm = __import__('bmesh').new()
        vs = [bm.verts.new(p) for p in V]
        hull = __import__('bmesh').ops.convex_hull(bm, input=vs)
        bm.verts.index_update()
        F = [tuple(q.index for q in fc.verts) for fc in bm.faces]
        P = [q.co.copy() for q in bm.verts]
        bm.free()
        self.add(P, F, [col(p) if callable(col) else col for p in P])

    def quad(self, a, b, c, d, col, nx=1, ny=1, bump=None):
        a, b, c, d = map(Vector, (a, b, c, d))
        V, C, F = [], [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                p = a.lerp(b, i / nx).lerp(d.lerp(c, i / nx), j / ny)
                if bump:
                    p = p + bump(i / nx, j / ny)
                V.append(p)
                C.append(col(p) if callable(col) else col)
        for j in range(ny):
            for i in range(nx):
                k = j * (nx + 1) + i
                F.append((k, k + 1, k + nx + 2, k + nx + 1))
        self.add(V, F, C)

    def text(self, s, at, size, col, yaw=0.0, depth=0.03):
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body, cu.size, cu.extrude, cu.resolution_u, cu.align_x = s, size, depth, 2, 'CENTER'
        o = bpy.data.objects.new('t', cu)
        me = o.to_mesh()
        cy, sy = math.cos(yaw), math.sin(yaw)
        V = [(at[0] + p.co.x * cy + p.co.z * sy, at[1] + p.co.y, at[2] - p.co.x * sy + p.co.z * cy) for p in me.vertices]
        self.add(V, [tuple(q.vertices) for q in me.polygons], [col] * len(V))
        o.to_mesh_clear()
        bpy.data.objects.remove(o)

    def done(self, name, ao=0.9, dist=1.4, rays=20, rough=1.0, glow=None, floor=True, smooth=True):
        V, F = list(self.v), list(self.f)
        me = bpy.data.meshes.new(name)
        me.from_pydata([(p.x, -p.z, p.y) for p in V], [], F)
        me.validate()
        me.update()
        if smooth:
            me.shade_smooth()
        C = [Vector(c) for c in self.c]
        if ao and not glow:
            BV = list(V)
            BF = list(F)
            if floor:
                o = len(BV)
                BV += [Vector(p) for p in ((-40, 0, -40), (40, 0, -40), (40, 0, 40), (-40, 0, 40))]
                BF.append((o, o + 1, o + 2, o + 3))
            bvh = BVHTree.FromPolygons(BV, BF)
            R = random.Random(5)
            dirs = []
            while len(dirs) < rays * 2:
                q = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))
                if 0.1 < q.length < 1:
                    dirs.append(q.normalized())
            for i, mv in enumerate(me.vertices):
                n = Vector((mv.normal.x, mv.normal.z, -mv.normal.y))
                hit = tot = 0
                for q in dirs:
                    if q.dot(n) < 0.15:
                        continue
                    tot += 1
                    h = bvh.ray_cast(V[i] + n * 0.015, q, dist)
                    if h[0] is not None:
                        hit += 1 - h[3] / dist * 0.7
                C[i] = C[i] * (1 - ao * min(1, hit / max(1, tot) * 1.25))
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(C):
            at.data[i].color = (*[max(0, min(1, x)) for x in c], 1)
        mt = bpy.data.materials.new(name + ('_glow' if glow else ''))
        mt.use_nodes = True
        nt = mt.node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Roughness'].default_value = rough
        if glow:
            b.inputs['Base Color'].default_value = (*glow, 1)
            b.inputs['Emission Color'].default_value = (*glow, 1)
            b.inputs['Emission Strength'].default_value = 1
        else:
            a = nt.nodes.new('ShaderNodeVertexColor')
            a.layer_name = 'Col'
            nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        me.materials.append(mt)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        print('PECA', name, sum(len(q.vertices) - 2 for q in me.polygons), 'tris')
        return ob


CASCA, MUSGO, SECO, ESCURO = lin('#6b5d4c'), lin('#4d5638'), lin('#8d8070'), lin('#241e19')


def casca(p, t=0.0):
    k = noise.noise(Vector((p[0] * 5, p[1] * 0.9, p[2] * 5)))
    c = mix(CASCA, SECO, 0.35 + k * 0.7)
    c = mix(c, ESCURO, max(0, noise.noise(Vector((p[0] * 9, p[1] * 1.6, p[2] * 9 + 7)))) * 1.1)
    return mix(c, MUSGO, max(0, 0.75 - p[1] * 0.45) * (0.5 + k))


def arvore(name, seed, h, r0, galhos, torto):
    m = M(seed)
    R = m.R
    pts, rad = [], []
    N = 13
    ph = R.uniform(0, 6)
    for i in range(N):
        t = i / (N - 1)
        a = ph + t * 4.4
        pts.append((math.cos(a) * torto * t * (1.2 - t * 0.5), -0.15 + h * t, math.sin(a) * torto * t))
        rad.append(r0 * (1 - t * 0.72) * (1 + 0.55 * max(0, 1 - t * 9)))
    m.tube(pts, rad, 10, casca, lump=0.34)
    # as raízes que saem do chão
    for k in range(6):
        a = k / 6 * TAU + R.uniform(-0.3, 0.3)
        L = R.uniform(0.8, 1.7)
        c, s = math.cos(a), math.sin(a)
        w = R.uniform(-0.5, 0.5)
        m.tube([(c * r0 * 0.5, 0.42, s * r0 * 0.5), (c * (r0 + 0.2), 0.17, s * (r0 + 0.2)), (c * (r0 + L * 0.55) - s * w * 0.3, 0.05, s * (r0 + L * 0.55) + c * w * 0.3), (c * (r0 + L) - s * w * 0.7, -0.1, s * (r0 + L) + c * w * 0.7)],
               [r0 * 0.42, r0 * 0.32, r0 * 0.2, 0.03], 6, casca, lump=0.3)
    # os galhos secos, que sobem e quebram; cada um com dois dedos
    for k in range(galhos):
        t = 0.2 + 0.72 * k / galhos + R.uniform(-0.03, 0.03)
        i = int(t * (N - 1))
        p = Vector(pts[i])
        a = k * 2.4 + R.uniform(-0.5, 0.5)
        L = R.uniform(1.3, 2.7) * (1.15 - t * 0.5)
        d = Vector((math.cos(a), R.uniform(0.15, 0.7), math.sin(a))).normalized()
        q, P2 = p.copy(), [p.copy()]
        for j in range(4):
            d = (d + Vector((R.uniform(-0.5, 0.5), R.uniform(-0.25, 0.45), R.uniform(-0.5, 0.5)))).normalized()
            q = q + d * L / 4
            P2.append(q.copy())
        rr = rad[i] * R.uniform(0.3, 0.44)
        m.tube(P2, [rr, rr * 0.75, rr * 0.55, rr * 0.35, 0.012], 5, casca, lump=0.2)
        for j in (2, 3):
            e = (d + Vector((R.uniform(-1, 1), R.uniform(-0.2, 0.7), R.uniform(-1, 1)))).normalized()
            u = P2[j]
            m.tube([u, u + e * L * 0.2, u + (e + Vector((0, 0.3, 0))) * L * 0.4], [rr * 0.35, rr * 0.2, 0.008], 4, casca)
    m.done(name, dist=0.9, rays=14)


arvore('arvore0', 3, 11, 0.36, 7, 0.5)
arvore('arvore1', 8, 9.5, 0.3, 9, 0.95)
arvore('arvore2', 15, 12, 0.46, 6, 0.35)

# A ÁRVORE EM ESPIRAL: o tronco dá uma volta sobre si e se deita para +x, por cima do caminho; em par, fecham um túnel
m = M(4)
pts, rad = [], []
for i in range(34):
    t = i / 33
    a = t * TAU * 1.9
    e = 0.62 * math.sin(math.pi * min(1, t * 1.25)) * (1 - t * 0.4)
    pts.append((math.cos(a) * e - 0.4 + 4.3 * max(0, t - 0.38) ** 1.35 * 1.9, 4.7 * math.sin(t * 1.72) - 0.1, math.sin(a) * e))
    rad.append(0.33 * (1 - t * 0.8) * (1 + 0.5 * max(0, 1 - t * 9)))
m.tube(pts, rad, 8, casca, lump=0.3)
for k in range(9):
    i = 13 + k * 2
    p = Vector(pts[i])
    a = k * 1.9
    d = Vector((0.5, math.cos(a) * 0.7, math.sin(a))).normalized()
    m.tube([p, p + d * 0.6, p + d * 1.1 + Vector((0.4, 0.1, 0)), p + d * 1.4 + Vector((0.9, -0.2, 0))], [rad[i] * 0.45, rad[i] * 0.3, rad[i] * 0.18, 0.01], 5, casca)
    for j in range(5):  # folhas miúdas penduradas: aqui a mata volta a viver
        q = p + d * (0.5 + j * 0.22) + Vector((0.12 * j, 0, 0))
        s = 0.16
        m.quad(q, q + Vector((s, -s, 0.05)), q + Vector((0.02, -s * 2.4, 0)), q + Vector((-s, -s, -0.05)), mix(MUSGO, SECO, m.R.random() * 0.4))
m.done('espiral', dist=0.9, rays=14)

# SAMAMBAIA: folhas em leque, cada uma com as folhinhas dos dois lados
m = M(9)
for k in range(9):
    a = k / 9 * TAU + m.R.uniform(-0.25, 0.25)
    L = m.R.uniform(0.55, 0.95)
    c, s = math.cos(a), math.sin(a)
    P2 = [Vector((c * L * t, 0.62 * L * math.sin(t * 2.5), s * L * t)) for t in [j / 9 for j in range(10)]]
    for j in range(1, 10):
        w = 0.17 * math.sin(j / 9.6 * math.pi) * L + 0.012
        for sd in (-1, 1):
            u = Vector((-s * sd, -0.18, c * sd))
            g = mix(lin('#3c4a2a'), lin('#6e7448'), j / 9 + m.R.uniform(-0.2, 0.2))
            m.add([P2[j - 1], P2[j], P2[j] + u * w + (P2[j] - P2[j - 1]) * 0.5], [(0, 1, 2)], [mix(g, ESCURO, 0.6), mix(g, ESCURO, 0.35), g])
m.done('samambaia', ao=0.5, dist=0.5, rays=10)

# TRONCO CAÍDO: 5,4 m ao longo de x, baixo o bastante para pular
m = M(12)
m.tube([(-2.7 + i * 0.6, 0.24 + 0.05 * math.sin(i * 1.4), 0.08 * math.sin(i)) for i in range(10)], [0.27, 0.3, 0.29, 0.31, 0.28, 0.3, 0.27, 0.25, 0.26, 0.2], 10, casca, lump=0.35)
for x, a in ((-1.6, 0.8), (-0.3, -0.7), (1.1, 0.9), (2.0, -0.6)):
    m.tube([(x, 0.4, 0), (x + 0.2, 0.62, a * 0.35), (x + 0.5, 0.66, a * 0.75)], [0.07, 0.045, 0.01], 5, casca)
m.done('tronco_caido', dist=0.7)

# CASULO: seda suja enrolada, com o vulto de alguma coisa dentro; pendurado por um fio
SEDA, SUJO = lin('#c9c6b8'), lin('#6f6a5c')
m = M(21)
m.tube([(0.03 * math.sin(i), 0.05 + i * 0.17, 0.03 * math.cos(i * 1.3)) for i in range(12)], [0.05, 0.24, 0.31, 0.33, 0.31, 0.33, 0.36, 0.35, 0.28, 0.24, 0.17, 0.05], 14,
       lambda p, t: mix(SEDA, SUJO, 0.5 + noise.noise(Vector((p[0] * 7, p[1] * 11, p[2] * 7))) * 1.3), lump=0.35)
for k in range(9):  # as voltas de seda
    y, a0 = 0.25 + k * 0.17, k * 1.7
    m.tube([(math.cos(a0 + j * 0.62) * 0.36 * (0.94 if 2 < k < 7 else 0.84), y + j * 0.028, math.sin(a0 + j * 0.62) * 0.36 * (0.94 if 2 < k < 7 else 0.84)) for j in range(11)], [0.018] * 11, 4, SEDA, cap=False)
m.tube([(0, 1.9, 0), (0.02, 3.4, 0), (0, 6, 0)], [0.05, 0.02, 0.014], 5, SEDA)
for a in (0.4, 2.3, 4.4):
    m.tube([(math.cos(a) * 0.25, 0.4, math.sin(a) * 0.25), (math.cos(a) * 0.7, 0.12, math.sin(a) * 0.7), (math.cos(a) * 1.0, 0.0, math.sin(a) * 1.0)], [0.02, 0.013, 0.01], 4, SEDA)
m.done('casulo', dist=0.4)

# OS FUNDOS DO SUVACO SECO: 15 m de parede (x), a frente da parede em z = 0, para +z o pátio
TIJ, REB, FERR, ZINCO, VERDE = lin('#7d4a36'), lin('#a79c86'), lin('#6b3a22'), lin('#7d8482'), lin('#3f5c50')
m = M(31)


def parede(p):
    n = noise.noise(Vector((p[0] * 0.8, p[1] * 1.1, 3)))
    c = mix(REB, lin('#8b8068'), 0.5 + n)
    if noise.noise(Vector((p[0] * 0.55, p[1] * 0.9, 11))) > 0.17:  # o reboco caiu: tijolo
        c = mix(TIJ, lin('#5b3527'), (int(p[1] * 7) + int(p[0] * 3)) % 2 * 0.6)
    c = mix(c, lin('#3a3a2c'), max(0, 0.9 - p[1]) * 0.8)  # a umidade sobe do chão
    return mix(c, lin('#38332a'), max(0, noise.noise(Vector((p[0] * 3, p[1] * 0.35, 5)))) * 0.9)  # escorridos


m.quad((-7.5, 0, 0), (7.5, 0, 0), (7.5, 3.7, 0), (-7.5, 3.7, 0), parede, 60, 16)
m.quad((-7.5, 0, -5), (-7.5, 0, 0), (-7.5, 3.7, 0), (-7.5, 3.7, -5), parede, 18, 14)
m.quad((7.5, 0, 0), (7.5, 0, -5), (7.5, 3.7, -5), (7.5, 3.7, 0), parede, 18, 14)
m.box((0, 0.12, 0.12), (15.1, 0.24, 0.26), lin('#5d5648'))
# telhado de zinco ondulado, com um beiral
m.quad((-7.9, 3.62, 0.9), (7.9, 3.62, 0.9), (7.9, 4.5, -5.2), (-7.9, 4.5, -5.2), lambda p: mix(ZINCO, FERR, 0.25 + noise.noise(Vector((p[0] * 0.9, 1, p[2] * 0.5))) * 1.6), 120, 5,
       bump=lambda i, j: Vector((0, 0.045 * math.sin(i * 60 * math.pi), 0)))
for x in range(-7, 8, 2):
    m.box((x, 3.56, 0.4), (0.09, 0.12, 1.0), lin('#4a3a2a'))
m.tube([(-7.8, 3.5, 0.95), (0, 3.46, 0.95), (7.6, 3.42, 0.95)], [0.07] * 3, 6, ZINCO)
m.tube([(7.35, 3.4, 0.9), (7.35, 3.1, 0.15), (7.35, 0.2, 0.15)], [0.06] * 3, 6, ZINCO)
# a porta de ferro, trancada, com a corrente; a janela com grade
m.box((-3.2, 1.08, 0.03), (1.12, 2.16, 0.12), lin('#4b4038'))
m.box((-3.2, 1.06, 0.09), (0.98, 2.02, 0.06), lambda p: mix(VERDE, FERR, 0.35 + noise.noise(Vector((p[0] * 4, p[1] * 3, 1))) * 1.5))
for y in (0.55, 1.05, 1.55):
    m.box((-3.2, y, 0.13), (0.9, 0.05, 0.03), lin('#33483f'))
m.tube([(-3.62, 1.12, 0.16), (-3.4, 0.98, 0.2), (-3.15, 1.0, 0.2), (-2.9, 1.14, 0.16)], [0.03] * 4, 6, lin('#8c8a84'))
m.box((-3.3, 0.94, 0.22), (0.12, 0.15, 0.06), lin('#b09a4a'))
m.box((1.4, 2.15, 0.02), (1.7, 0.95, 0.1), lin('#4f4334'))
m.box((1.4, 2.15, 0.05), (1.5, 0.75, 0.08), lin('#141414'))
for k in range(8):
    m.tube([(0.72 + k * 0.195, 1.76, 0.13), (0.72 + k * 0.195, 2.54, 0.13)], [0.016] * 2, 5, FERR)
# ar-condicionado, medidor de luz e canos
m.box((4.6, 2.4, 0.3), (0.95, 0.65, 0.5), lin('#a5a394'))
for k in range(6):
    m.box((4.6, 2.16 + k * 0.09, 0.56), (0.8, 0.025, 0.03), lin('#55554e'))
m.box((-5.6, 1.5, 0.1), (0.5, 0.7, 0.2), lin('#70706a'))
m.tube([(-5.6, 1.85, 0.08), (-5.6, 3.6, 0.08)], [0.03] * 2, 5, lin('#55554e'))
# a lâmpada sobre a porta (a luz é do jogo) e o letreiro pintado
m.tube([(-3.2, 2.5, 0.0), (-3.2, 2.62, 0.3), (-3.2, 2.5, 0.42)], [0.02] * 3, 5, FERR)
m.tube([(-3.2, 2.55, 0.42), (-3.2, 2.42, 0.42)], [0.05, 0.17], 10, lin('#3f5c50'))
m.text('SUVACO SECO', (1.3, 2.95, 0.015), 0.5, lin('#7c2f22'), depth=0.004)
m.text('FUNDOS', (-3.2, 2.72, 0.02), 0.2, lin('#54442f'), depth=0.004)
m.done('bar', dist=1.6, rays=22, smooth=False)
g = M()
g.tube([(-3.2, 2.45, 0.42), (-3.2, 2.36, 0.42)], [0.06, 0.05], 8, (1, 0.8, 0.5))
g.done('bar_lampada', glow=(1, 0.72, 0.36))

# ONDE SE PROCURA: caixotes, latões, caçamba, freezer velho, fardo de lona
MAD = lin('#7a5d3c')
m = M(41)


def mad(p):
    return mix(MAD, lin('#4b3823'), 0.45 + noise.noise(Vector((p[0] * 2, p[1] * 9, p[2] * 2))) * 1.2)


for (x, y, z, s, a) in ((0, 0.4, 0, 0.8, 0.2), (0.95, 0.36, 0.1, 0.72, -0.35), (0.35, 1.1, 0.0, 0.62, 0.6)):
    m.box((x, y, z), (s * 0.94, s * 0.94, s * 0.94), lin('#3e2f1f'), a)
    cy, sy = math.cos(a), math.sin(a)
    for k in range(5):
        for (u, w) in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q = (x + (u * cy + w * sy) * s / 2, y - s / 2 + s * (k + 0.5) / 5, z + (-u * sy + w * cy) * s / 2)
            m.box(q, (s if w else 0.03, s * 0.17, 0.03 if w else s), mad, a, bev=0.008)
    for k in range(5):
        o = -s / 2 + s * (k + 0.5) / 5
        m.box((x + o * cy, y + s / 2, z - o * sy), (s * 0.17, 0.03, s), mad, a, bev=0.008)
m.done('caixotes', dist=0.8)
m = M(42)
for (x, z, c, tomb) in ((0, 0, '#3d5a6a', 0), (0.72, 0.18, '#7a3a22', 0), (0.2, 0.85, '#6a6a5a', 1)):
    cc = lin(c)
    P2 = [(0, 0.0), (0.02, 0.3), (0.3, 0.29), (0.31, 0.31), (0.33, 0.29), (0.58, 0.29), (0.6, 0.31), (0.62, 0.29), (0.86, 0.3), (0.88, 0.27), (0.85, 0.26)]
    pts = [((x, h, z) if not tomb else (x - 0.44 + h, 0.31, z)) for h, r in P2]
    m.tube(pts, [max(0.02, r) for h, r in P2], 16, lambda p, t, cc=cc: mix(cc, FERR, 0.4 + noise.noise(Vector((p[0] * 3, p[1] * 4, p[2] * 3))) * 1.7))
m.done('latoes', dist=0.8)
m = M(43)
VC = lin('#4a5a3a')
ca = lambda p: mix(VC, FERR, 0.3 + noise.noise(Vector((p[0] * 2, p[1] * 2.5, p[2] * 2))) * 1.6)
for (c, s) in (((0, 0.62, 0.5), (2.1, 0.95, 0.06)), ((0, 0.62, -0.5), (2.1, 0.95, 0.06)), ((-1.02, 0.62, 0), (0.06, 0.95, 1.0)), ((1.02, 0.62, 0), (0.06, 0.95, 1.0)), ((0, 0.2, 0), (2.0, 0.08, 0.95))):
    m.box(c, s, ca)
for x in (-0.7, -0.23, 0.23, 0.7):
    m.box((x, 0.62, 0.55), (0.09, 0.9, 0.07), ca)
m.box((-0.5, 1.22, -0.42), (1.0, 0.05, 1.0), lin('#2c3428'), tilt=0.0)
m.box((0.55, 1.32, -0.62), (1.0, 0.05, 0.5), lin('#2c3428'))
for k in range(7):  # sacos de lixo
    a = k * 1.3
    p = Vector((math.cos(a) * 0.55 + 0.1, 0.92 + 0.12 * (k % 2), math.sin(a) * 0.22))
    m.tube([p - Vector((0, 0.25, 0)), p, p + Vector((0, 0.2, 0)), p + Vector((0.03, 0.3, 0))], [0.22, 0.3, 0.16, 0.03], 9, lin('#23252a'), lump=0.5)
m.done('cacamba', dist=0.9)
m = M(44)
BR = lin('#b8b4a4')
bc = lambda p: mix(BR, FERR, max(0, 0.1 + noise.noise(Vector((p[0] * 2.4, p[1] * 2, p[2] * 2.4))) * 1.7) + max(0, 0.25 - p[1]))
m.box((0, 0.46, 0), (1.5, 0.8, 0.72), bc, bev=0.05)
m.box((0, 0.93, -0.02), (1.54, 0.12, 0.76), bc, bev=0.04)
m.box((0, 0.98, 0.37), (0.3, 0.05, 0.05), lin('#6f7470'))
for x in (-0.66, 0.66):
    m.box((x, 0.05, 0.28), (0.1, 0.1, 0.1), lin('#2b2b2b'))
m.done('freezer', dist=0.8)
m = M(45)
LO = lin('#4a5e70')
m.tube([(-0.9 + i * 0.2, 0.34 + 0.05 * math.sin(i * 2), 0.04 * math.sin(i)) for i in range(10)], [0.12, 0.38, 0.44, 0.42, 0.46, 0.42, 0.44, 0.4, 0.34, 0.1], 14, lambda p, t: mix(LO, lin('#2c3742'), 0.5 + noise.noise(Vector((p[0] * 6, p[1] * 5, p[2] * 5)))), lump=0.45)
for x in (-0.5, 0.1, 0.55):
    m.tube([(x, 0.33 + math.cos(j / 10 * TAU) * 0.46, math.sin(j / 10 * TAU) * 0.46) for j in range(11)], [0.02] * 11, 5, lin('#a08a5a'), cap=False)
m.done('lona', dist=0.7)

# o SINALIZADOR da Liz: pistola laranja de cano grosso (na mão, ~24 cm)
m = M(46)
LA = lin('#d8561e')
m.tube([(0, 0.06, -0.05), (0, 0.06, 0.13)], [0.027, 0.03], 12, LA)
m.tube([(0, 0.06, 0.13), (0, 0.06, 0.1)], [0.02, 0.012], 10, ESCURO)
m.box((0, 0.0, -0.05), (0.032, 0.13, 0.05), lin('#2a2a2c'), tilt=0)
m.box((0, 0.045, 0.0), (0.03, 0.04, 0.1), LA)
m.tube([(0, 0.02, 0.0), (0, -0.01, 0.02), (0, 0.0, 0.05), (0, 0.04, 0.05)], [0.006] * 4, 5, LA)
m.done('sinalizador', ao=0.5, dist=0.1, floor=False)

# O ARCO: dois postes de tronco, a viga, a placa entalhada e duas lamparinas apagadas
m = M(51)
for x in (-2.6, 2.6):
    m.tube([(x, -0.2, 0), (x * 1.01, 1.4, 0.03), (x * 0.99, 2.8, -0.02), (x, 4.3, 0)], [0.24, 0.2, 0.19, 0.18], 10, casca, lump=0.25)
    for k in range(5):
        a = k / 5 * TAU
        m.tube([(x, 0.25, 0), (x + math.cos(a) * 0.35, 0.06, math.sin(a) * 0.35), (x + math.cos(a) * 0.6, -0.06, math.sin(a) * 0.6)], [0.12, 0.08, 0.03], 5, casca)
    m.tube([(x * 0.98, 3.0, 0), (x * 0.62, 3.95, 0)], [0.08, 0.07], 7, casca)
m.tube([(-3.3, 4.05, 0), (-1, 4.16, 0.02), (1, 4.14, 0), (3.3, 4.02, 0)], [0.17, 0.19, 0.19, 0.16], 10, casca, lump=0.2)
for k in range(3):
    m.box((0, 3.74 - k * 0.27, 0.05), (3.3 - k * 0.08, 0.26, 0.09), mad, bev=0.02)
for x in (-1.4, 1.4):
    m.tube([(x, 4.05, 0.05), (x, 3.8, 0.1)], [0.025] * 2, 5, lin('#8a7a52'))
for sd in (1, -1):
    m.text('SANTO BERÇO', (0, 3.36, 0.1 if sd > 0 else -0.0), 0.42, lin('#2a1c10'), yaw=0 if sd > 0 else math.pi, depth=0.006)
for x in (-2.1, 2.1):
    m.tube([(x, 4.0, 0.0), (x, 3.5, 0.0)], [0.012] * 2, 4, ESCURO)
    m.box((x, 3.32, 0), (0.2, 0.32, 0.2), lin('#3a342a'))
m.done('arco', dist=1.0)
g = M()
for x in (-2.1, 2.1):
    g.box((x, 3.31, 0), (0.14, 0.2, 0.215), (1, 0.8, 0.5))
    g.box((x, 3.31, 0), (0.215, 0.2, 0.14), (1, 0.8, 0.5))
g.done('arco_luz', glow=(1, 0.62, 0.25))

# AS CASAS de Santo Berço ao longe, na névoa: só o recorte e as janelas acesas
m, g = M(61), M()
R = m.R
PED, TEL = lin('#5d5a54'), lin('#3f342c')
for k in range(15):
    a = -1.15 + k / 14 * 2.3
    d = 26 + (k % 3) * 7
    x, z = math.sin(a) * d, -math.cos(a) * d
    w, h, y = R.uniform(3.5, 5.5), R.uniform(3, 4.6), -7.5 - (k % 3) * 1.1
    m.box((x, y + h / 2, z), (w, h, w * 0.9), PED, a)
    c, s = math.cos(a), math.sin(a)
    P2 = lambda u, v, q: (x + u * c + q * s, y + v, z - u * s + q * c)
    m.add([P2(-w * .6, h, w * .55), P2(w * .6, h, w * .55), P2(w * .6, h, -w * .55), P2(-w * .6, h, -w * .55), P2(0, h + w * .62, w * .55), P2(0, h + w * .62, -w * .55)], [(0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (1, 2, 5, 4)], [TEL] * 6)
    for u in (-0.25, 0.25):
        if R.random() < 0.7:
            v = h * 0.45
            g.add([P2(w * u - .28, v, w * .46), P2(w * u + .28, v, w * .46), P2(w * u + .28, v + .8, w * .46), P2(w * u - .28, v + .8, w * .46)], [(0, 1, 2, 3)], [(1, .7, .3)] * 4)
# a torre do sino
m.box((-4, -1.5, -44), (3.4, 14, 3.4), PED)
m.add([(-6.2, 5.5, -42), (-1.8, 5.5, -42), (-1.8, 5.5, -46), (-6.2, 5.5, -46), (-4, 10.5, -44)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [TEL] * 5)
m.done('vila', ao=0, floor=False, smooth=False)
g.done('vila_luz', glow=(1, 0.6, 0.24))

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_lights=False, export_cameras=False, export_animations=False)
print('EXPORTADO', OUT)
