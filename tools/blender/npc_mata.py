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
SEDA, SUJO = lin('#a9a597'), lin('#565247')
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


m.quad((-7.5, 0, 0), (-5.2, 0, 0), (-5.2, 3.7, 0), (-7.5, 3.7, 0), parede, 10, 16)
m.quad((-1.2, 0, 0), (7.5, 0, 0), (7.5, 3.7, 0), (-1.2, 3.7, 0), parede, 36, 16)
m.quad((-7.5, 0, -5), (-7.5, 0, 0), (-7.5, 3.7, 0), (-7.5, 3.7, -5), parede, 18, 14)
m.quad((7.5, 0, 0), (7.5, 0, -5), (7.5, 3.7, -5), (7.5, 3.7, 0), parede, 18, 14)
m.box((-6.35, 0.12, 0.12), (2.3, 0.24, 0.26), lin('#5d5648'))
m.box((3.15, 0.12, 0.12), (8.7, 0.24, 0.26), lin('#5d5648'))
# telhado de zinco ondulado, com um beiral
m.quad((-7.9, 3.62, 0.9), (7.9, 3.62, 0.9), (7.9, 4.5, -5.2), (-7.9, 4.5, -5.2), lambda p: mix(ZINCO, FERR, 0.25 + noise.noise(Vector((p[0] * 0.9, 1, p[2] * 0.5))) * 1.6), 120, 5,
       bump=lambda i, j: Vector((0, 0.045 * math.sin(i * 60 * math.pi), 0)))
for x in range(-7, 8, 2):
    m.box((x, 3.56, 0.4), (0.09, 0.12, 1.0), lin('#4a3a2a'))
m.tube([(-7.8, 3.5, 0.95), (0, 3.46, 0.95), (7.6, 3.42, 0.95)], [0.07] * 3, 6, ZINCO)
m.tube([(7.35, 3.4, 0.9), (7.35, 3.1, 0.15), (7.35, 0.2, 0.15)], [0.06] * 3, 6, ZINCO)
# a janela com grade (a porta e a parede em volta dela são peças soltas, mais abaixo)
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
m.done('bar', dist=1.6, rays=22, smooth=False)

# A PAREDE DA PORTA (some enquanto alguém está dentro do quartinho) e a PORTA de ferro, com a dobradiça na origem
m = M(32)
m.quad((-5.2, 0, 0), (-3.76, 0, 0), (-3.76, 3.7, 0), (-5.2, 3.7, 0), parede, 6, 16)
m.quad((-2.64, 0, 0), (-1.2, 0, 0), (-1.2, 3.7, 0), (-2.64, 3.7, 0), parede, 6, 16)
m.quad((-3.76, 2.16, 0), (-2.64, 2.16, 0), (-2.64, 3.7, 0), (-3.76, 3.7, 0), parede, 5, 7)
for x in (-4.48, -1.92):
    m.box((x, 0.12, 0.12), (1.44, 0.24, 0.26), lin('#5d5648'))
for x in (-3.76, -2.64):
    m.box((x, 1.08, 0.0), (0.12, 2.16, 0.2), lin('#4b4038'))
m.box((-3.2, 2.2, 0.0), (1.24, 0.12, 0.2), lin('#4b4038'))
m.tube([(-3.2, 2.5, 0.0), (-3.2, 2.62, 0.3), (-3.2, 2.5, 0.42)], [0.02] * 3, 5, FERR)
m.tube([(-3.2, 2.55, 0.42), (-3.2, 2.42, 0.42)], [0.05, 0.17], 10, lin('#3f5c50'))
m.text('FUNDOS', (-3.2, 2.86, 0.02), 0.2, lin('#54442f'), depth=0.004)
m.done('bar_frente', dist=1.2, rays=18, smooth=False)
m = M(33)
fer = lambda p: mix(VERDE, FERR, 0.35 + noise.noise(Vector((p[0] * 4, p[1] * 3, 1))) * 1.5)
m.quad((0, 0.02, 0.035), (1.0, 0.02, 0.035), (1.0, 2.1, 0.035), (0, 2.1, 0.035), fer, 10, 20)
m.quad((1.0, 0.02, -0.035), (0, 0.02, -0.035), (0, 2.1, -0.035), (1.0, 2.1, -0.035), fer, 8, 12)
for x in (0, 1.0):
    m.box((x, 1.06, 0), (0.05, 2.08, 0.08), lin('#33483f'))
for y in (0.06, 0.55, 1.05, 1.55, 2.06):
    m.box((0.5, y, 0.05), (0.94, 0.06, 0.03), lin('#33483f'))
m.box((0.86, 1.0, 0.07), (0.07, 0.16, 0.05), lin('#8c8a84'))
for k in range(3):
    m.text('NÃO ENTRE' if k == 0 else ('PROPRIEDADE DOS' if k == 1 else 'ABUTRES'), (0.5, 1.78 - k * 0.12, 0.055), 0.12 if k == 0 else 0.085, lin('#c9bfa0'), depth=0.003)
for k in range(5):  # o arranhado de unha por fora
    m.tube([(0.2 + k * 0.06, 1.32, 0.062), (0.24 + k * 0.06, 0.95 - (k % 2) * 0.1, 0.062)], [0.006, 0.003], 4, lin('#b9b3a2'))
m.done('porta', dist=0.5, rays=12, smooth=False)
m = M(34)
m.tube([(-0.42, 1.12, 0.16), (-0.2, 0.98, 0.2), (0.05, 1.0, 0.2), (0.4, 1.14, 0.16)], [0.03] * 4, 6, lin('#8c8a84'))
m.box((-0.1, 0.9, 0.22), (0.13, 0.16, 0.07), lin('#b09a4a'), bev=0.015)
m.tube([(-0.14, 0.98, 0.22), (-0.14, 1.05, 0.22), (-0.06, 1.05, 0.22), (-0.06, 0.98, 0.22)], [0.012] * 4, 5, lin('#9a9890'))
m.done('cadeado', ao=0.4, dist=0.3, floor=False)

# O QUARTINHO dos Abutres atrás da porta: chão de cimento, colchão, prateleira, a mesa do rádio e o cartaz do show
m = M(35)
pint = lambda p: mix(mix(lin('#8f8a74'), lin('#4c4a3a'), max(0, 1 - p[1] * 0.9) * 0.8), lin('#2f2c24'), max(0, noise.noise(Vector((p[0] * 2.5, p[1] * 0.7, p[2] * 2.5)))) * 1.1)
m.quad((-5.2, 0.015, 0), (-1.2, 0.015, 0), (-1.2, 0.015, -3.8), (-5.2, 0.015, -3.8), lambda p: mix(lin('#6b6759'), lin('#2e2a24'), 0.35 + noise.noise(Vector((p[0] * 1.7, 0, p[2] * 1.7))) * 1.3), 14, 14)
m.quad((-5.2, 0, -3.8), (-1.2, 0, -3.8), (-1.2, 3.5, -3.8), (-5.2, 3.5, -3.8), pint, 16, 14)
m.quad((-5.2, 0, 0), (-5.2, 0, -3.8), (-5.2, 3.5, -3.8), (-5.2, 3.5, 0), pint, 14, 14)
m.quad((-1.2, 0, -3.8), (-1.2, 0, 0), (-1.2, 3.5, 0), (-1.2, 3.5, -3.8), pint, 14, 14)
m.quad((-5.2, 3.3, -3.8), (-1.2, 3.3, -3.8), (-1.2, 3.3, 0), (-5.2, 3.3, 0), lin('#3b352b'), 4, 4)
MADQ = lambda p: mix(lin('#6b5033'), lin('#3c2c1c'), 0.45 + noise.noise(Vector((p[0] * 2, p[1] * 8, p[2] * 2))) * 1.2)
m.box((-4.6, 0.74, -2.6), (0.75, 0.06, 1.5), MADQ)  # a mesa
for x in (-4.9, -4.3):
    for z in (-3.28, -1.92):
        m.box((x, 0.36, z), (0.07, 0.72, 0.07), MADQ)
for y in (1.35, 1.85, 2.35):  # a prateleira do fundo
    m.box((-3.0, y, -3.6), (2.3, 0.045, 0.34), MADQ)
for x in (-4.1, -1.9):
    m.box((x, 1.7, -3.62), (0.05, 1.5, 0.3), MADQ)
RR = m.R
for k in range(17):  # latas, garrafas e caixas nela
    x, y = -4.0 + (k % 6) * 0.38 + RR.uniform(-0.05, 0.05), (1.375, 1.875, 2.375)[k // 6]
    c = lin(('#7a2f24', '#3a5a44', '#b8a878', '#2f3f52', '#8a6a2a')[k % 5])
    if k % 3 == 0:
        m.box((x, y + 0.12, -3.6), (0.24, 0.24, 0.22), c, RR.uniform(-0.3, 0.3))
    else:
        m.tube([(x, y, -3.6), (x, y + 0.2, -3.6), (x, y + 0.25, -3.6), (x, y + 0.33, -3.6)], [0.055, 0.055, 0.022, 0.02], 8, c)
m.box((-1.75, 0.12, -2.75), (0.95, 0.2, 1.85), lambda p: mix(lin('#8b8672'), lin('#5a4a3a'), 0.4 + noise.noise(Vector((p[0] * 3, 0, p[2] * 3))) * 1.4), bev=0.07)  # o colchão
m.tube([(-2.1, 0.3, -3.35), (-1.75, 0.34, -3.4), (-1.4, 0.3, -3.35)], [0.1, 0.13, 0.1], 9, lin('#a29c86'), lump=0.3)
m.quad((-5.17, 1.35, -0.55), (-5.17, 1.35, -1.45), (-5.17, 2.55, -1.45), (-5.17, 2.55, -0.55), lin('#c8b68a'))  # o cartaz
for k, (t, h, z, c) in enumerate((('SHOW DOS', 2.3, 0.17, '#1c1512'), ('ABUTRES', 2.02, 0.21, '#8a1e18'), ('SÁBADO 22H', 1.55, 0.1, '#1c1512'))):
    m.text(t, (-5.155, h, -1.0), z, lin(c), yaw=math.pi / 2, depth=0.003)
m.tube([(-5.16, 1.8, -1.28), (-5.16, 1.95, -1.0), (-5.16, 1.8, -0.72)], [0.012, 0.035, 0.012], 5, lin('#1c1512'))
m.done('sala', dist=1.1, rays=18, smooth=False)
# o rádio dos Abutres e a caixa de munição do sinalizador (as duas em cima da mesa)
m = M(36)
m.box((0, 0.15, 0), (0.46, 0.28, 0.2), lin('#3a3d38'), bev=0.03)
m.box((0, 0.16, 0.1), (0.42, 0.22, 0.02), lin('#565a50'), bev=0.008)
for k in range(5):
    m.box((-0.1, 0.09 + k * 0.03, 0.113), (0.18, 0.008, 0.008), lin('#191b18'), bev=0.002)
for x, y, q in ((0.09, 0.2, 0.026), (0.16, 0.2, 0.026), (0.125, 0.11, 0.034)):
    m.tube([(x, y, 0.1), (x, y, 0.135)], [q, q * 0.85], 10, lin('#c4b48a'))
m.tube([(0.2, 0.28, -0.05), (0.24, 0.62, -0.08), (0.27, 0.95, -0.1)], [0.007, 0.005, 0.003], 5, lin('#9a9890'))
m.done('radio', ao=0.6, dist=0.3)
m = M(37)
LAR = lin('#c4501c')
m.box((0, 0.09, 0), (0.42, 0.17, 0.26), LAR, bev=0.02)
m.box((0, 0.3, -0.16), (0.42, 0.26, 0.03), LAR, bev=0.012, tilt=0)
m.box((0, 0.176, 0), (0.37, 0.01, 0.21), ESCURO)
for k in range(3):
    m.tube([(-0.11 + k * 0.11, 0.19, -0.07), (-0.11 + k * 0.11, 0.19, 0.07)], [0.034, 0.034], 10, lin('#b32418'))
    m.tube([(-0.11 + k * 0.11, 0.19, 0.07), (-0.11 + k * 0.11, 0.19, 0.1)], [0.036, 0.036], 10, lin('#c9a24a'))
m.text('SOS', (0, 0.05, 0.133), 0.1, lin('#efe6cf'), depth=0.003)
m.done('municao', ao=0.6, dist=0.3)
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

# ============================================================================================ A REFORMA (a teia tomou a mata)
def seda(p, t=0.0):
    c = mix(SEDA, SUJO, 0.45 + noise.noise(Vector((p[0] * 7, p[1] * 9, p[2] * 7))) * 1.35)
    return tuple(x * 0.55 for x in c)  # de perto, a lanterna estourava a seda em branco


def voltas(m, pts, rad, n, r=0.016, giro=2.6):
    """fios enrolados em volta de um corpo de tubo"""
    pts = [Vector(p) for p in pts]
    for k in range(n):
        t0, a0, P2 = m.R.uniform(0.02, 0.75), m.R.uniform(0, 6.3), []
        for j in range(12):
            t = min(0.985, t0 + j * 0.022) * (len(pts) - 1)
            i = min(len(pts) - 2, int(t))
            p, d = pts[i].lerp(pts[i + 1], t - i), (pts[i + 1] - pts[i]).normalized()
            q = rad[i] + (rad[i + 1] - rad[i]) * (t - i)
            a = d.cross(Vector((0.13, 0.05, 1))).normalized()
            b = d.cross(a)
            w = a0 + j / 12 * giro * 2.4
            P2.append(p + (a * math.cos(w) + b * math.sin(w)) * (q * 1.05 + 0.01))
        m.tube(P2, [r] * 12, 4, SEDA, cap=False)


def ancoras(m, base, alcance, n, y=0.0):
    for k in range(n):
        a = k / n * TAU + m.R.uniform(-0.3, 0.3)
        d = Vector((math.cos(a), 0, math.sin(a)))
        b = Vector(base) + d * 0.2
        m.tube([b, b + d * alcance * 0.5 - Vector((0, b.y * 0.62, 0)), b + d * alcance + Vector((0, y - b.y, 0))], [0.013, 0.007, 0.004], 4, SEDA)


# CASULO NO CHÃO: alguém deitado, enrolado até a cabeça (ao longo de x; a cabeça em +x)
m = M(71)
P1 = [(-0.98, 0.16, 0), (-0.86, 0.2, 0), (-0.6, 0.21, 0.02), (-0.3, 0.24, 0.03), (0, 0.27, 0.02), (0.3, 0.3, 0), (0.52, 0.3, 0), (0.68, 0.24, 0), (0.82, 0.25, 0), (0.96, 0.24, 0), (1.05, 0.22, 0)]
R1 = [0.05, 0.16, 0.18, 0.21, 0.27, 0.3, 0.28, 0.17, 0.18, 0.15, 0.04]
m.tube(P1, R1, 14, seda, lump=0.3)
voltas(m, P1, R1, 11)
ancoras(m, (0, 0.3, 0), 0.95, 7)
m.done('casulo_chao', dist=0.5)

# CASULO NO TRONCO: de pé, colado na árvore (que fica em z = −0,55), com as voltas de seda em volta dos dois
m = M(72)
P1 = [(0, 0.42, 0.02), (0.02, 0.55, 0.03), (0, 0.85, 0.02), (-0.02, 1.2, 0), (0, 1.55, 0), (0.02, 1.75, 0), (0, 1.9, 0.02), (0, 2.06, 0.04), (0, 2.16, 0.04)]
R1 = [0.05, 0.17, 0.19, 0.25, 0.3, 0.24, 0.17, 0.16, 0.04]
m.tube(P1, R1, 14, seda, lump=0.3)
voltas(m, P1, R1, 8)
for k in range(9):
    y, w = 0.55 + k * 0.2, m.R.uniform(-0.12, 0.12)
    m.tube([(math.sin(a) * (0.5 + 0.03 * math.sin(k)), y + w * math.sin(a), -0.42 + math.cos(a) * 0.62) for a in [-2.5 + j * 0.5 for j in range(11)]], [0.02 + 0.012 * (k % 2)] * 11, 4, SEDA, cap=False)
for sd in (-1, 1):
    for y in (0.5, 1.5, 2.2):
        m.tube([(sd * 0.3, y, -0.2), (sd * 0.75, y * 0.7 + 0.2, -0.3), (sd * 1.2, y * 0.35, -0.2)], [0.016, 0.011, 0.007], 4, SEDA)
m.done('casulo_tronco', dist=0.5)

# CASULO ABERTO: a casca rasgada que fica no chão
m = M(73)
for sd in (-1, 1):
    m.quad((-0.8, 0.02, sd * 0.1), (0.8, 0.02, sd * 0.1), (0.62, 0.34, sd * 0.5), (-0.62, 0.3, sd * 0.46), seda, 10, 5, bump=lambda i, j, sd=sd: Vector((0, 0.09 * math.sin(i * 9 + sd) * j, sd * 0.1 * math.sin(j * 3.1))))
for k in range(12):
    a = m.R.uniform(0, 6.3)
    q = m.R.uniform(0.3, 0.9)
    m.tube([(math.cos(a) * q, 0.03, math.sin(a) * q * 0.7), (math.cos(a + 0.4) * (q + 0.25), 0.05, math.sin(a + 0.4) * (q + 0.2) * 0.7), (math.cos(a + 0.7) * (q + 0.5), 0.01, math.sin(a + 0.7) * (q + 0.4) * 0.7)], [0.014, 0.011, 0.005], 4, SEDA)
m.done('casulo_aberto', dist=0.4)

# TRÊS CASULOS LÁ NO ALTO, entre as copas (só cenário): de longe parecem frutas
m = M(74)
for (x, z, y, h) in ((0, 0, 5.4, 1.5), (0.95, 0.4, 6.6, 1.2), (-0.7, 0.6, 7.1, 1.0)):
    m.tube([(x, y + h * t, z) for t in (0, 0.12, 0.4, 0.7, 0.92, 1)], [0.04, 0.2 * h, 0.24 * h, 0.22 * h, 0.1, 0.03], 8, seda, lump=0.3)
    m.tube([(x, y + h, z), (x * 0.6, y + h + 2.4, z * 0.6)], [0.018, 0.012], 4, SEDA)
m.tube([(-2.6, 8.2, 0.4), (0, 7.4, 0.2), (2.8, 8.6, 0)], [0.014] * 3, 4, SEDA)
m.done('casulo_alto', ao=0.5, dist=0.4, rays=8, floor=False)

OSSO, OSSO2 = lin('#c6bb9c'), lin('#7c6f52')


def osso(p, t=0.0):
    return mix(OSSO, OSSO2, 0.4 + noise.noise(Vector((p[0] * 9, p[1] * 9, p[2] * 9))) * 1.4)


def caveira(m, c, yaw, s=1.0, caida=0.0):
    cy, sy = math.cos(yaw), math.sin(yaw)

    def L(x, y, z):
        y, z = y * math.cos(caida) - z * math.sin(caida), y * math.sin(caida) + z * math.cos(caida)
        return (c[0] + (x * cy + z * sy) * s, c[1] + y * s, c[2] + (-x * sy + z * cy) * s)
    m.tube([L(0, 0.0, -0.1), L(0, 0.02, -0.07), L(0, 0.035, -0.02), L(0, 0.03, 0.04), L(0, 0.01, 0.08), L(0, -0.02, 0.1)], [0.02 * s, 0.068 * s, 0.082 * s, 0.076 * s, 0.055 * s, 0.02 * s], 12, osso)
    m.box(L(0, -0.055, 0.062), (0.085 * s, 0.05 * s, 0.06 * s), osso, yaw, bev=0.012)
    m.box(L(0, -0.1, 0.05), (0.09 * s, 0.028 * s, 0.075 * s), osso, yaw, bev=0.01)
    for sd in (-1, 1):
        m.tube([L(sd * 0.034, 0.0, 0.088), L(sd * 0.034, 0.0, 0.112)], [0.024 * s, 0.021 * s], 8, ESCURO)
    m.tube([L(0, -0.035, 0.098), L(0, -0.03, 0.114)], [0.012 * s, 0.009 * s], 6, ESCURO)


# A OSSADA: alguém que morreu sentado, com o colete dos Abutres ainda no corpo
m = M(75)
esp = [(0, 0.12, 0), (0, 0.3, -0.05), (0.01, 0.48, -0.08), (0.03, 0.62, -0.04), (0.05, 0.72, 0.02)]
m.tube(esp, [0.045, 0.036, 0.034, 0.032, 0.026], 7, osso, lump=0.3)
for k in range(6):
    y, w = 0.34 + k * 0.055, 0.15 - abs(k - 3) * 0.012
    for sd in (-1, 1):
        m.tube([(0.01, y, -0.08), (sd * w * 0.8, y + 0.01, -0.07), (sd * w, y - 0.03, 0.03), (sd * w * 0.6, y - 0.055, 0.11), (sd * 0.02, y - 0.05, 0.125)], [0.012] * 5, 5, osso)
m.box((0, 0.1, 0), (0.26, 0.12, 0.14), osso, bev=0.05)
caveira(m, (0.07, 0.82, 0.07), 0.25, 1.08, 0.5)
for sd in (-1, 1):
    m.tube([(sd * 0.1, 0.1, 0.03), (sd * 0.2, 0.3, 0.28), (sd * 0.17, 0.05, 0.5)], [0.034, 0.03, 0.026], 6, osso)
    m.tube([(sd * 0.17, 0.05, 0.5), (sd * 0.18, 0.05, 0.62)], [0.03, 0.018], 5, osso)
    m.tube([(sd * 0.17, 0.62, -0.03), (sd * 0.27, 0.38, 0.02), (sd * 0.2 + 0.05, 0.12, 0.2)], [0.026, 0.021, 0.015], 6, osso)
    for q in range(4):
        m.tube([(sd * 0.2 + 0.05, 0.1, 0.2), (sd * 0.2 + 0.05 + (q - 1.5) * 0.03, 0.03, 0.28)], [0.008, 0.005], 4, osso)
COURO = lin('#1d1a18')
col = lambda p: mix(COURO, lin('#3a322a'), 0.4 + noise.noise(Vector((p[0] * 6, p[1] * 6, p[2] * 6))) * 1.2)
for sd in (-1, 1):
    m.quad((sd * 0.05, 0.2, 0.15), (sd * 0.2, 0.2, 0.05), (sd * 0.2, 0.66, 0.0), (sd * 0.09, 0.62, 0.1), col, 4, 6)
m.quad((-0.2, 0.18, 0.02), (0.2, 0.18, 0.02), (0.2, 0.67, -0.1), (-0.2, 0.67, -0.1), col, 6, 7, bump=lambda i, j: Vector((0, 0, -0.07 * math.sin(i * 3.14))))
ancoras(m, (0, 0.5, -0.1), 0.8, 5)
m.done('ossada', dist=0.4)

# A CARCAÇA de um boi que ela trouxe: costelas para cima, meio coberta de seda
m = M(76)
m.tube([(-0.95, 0.3, 0), (-0.5, 0.42, 0.04), (0, 0.45, 0), (0.5, 0.42, -0.03), (0.9, 0.36, 0), (1.15, 0.3, 0.08)], [0.05, 0.065, 0.07, 0.065, 0.055, 0.05], 7, osso, lump=0.4)
for k in range(9):
    x, w = -0.62 + k * 0.165, 0.42 - abs(k - 4) * 0.04
    for sd in (-1, 1):
        if (k * 3 + sd) % 7 == 0:
            continue
        m.tube([(x, 0.42, 0), (x - 0.03, 0.5, sd * w * 0.6), (x - 0.06, 0.34, sd * w), (x - 0.05, 0.06, sd * w * 0.92)], [0.024, 0.024, 0.02, 0.011], 5, osso)
m.box((1.42, 0.2, 0.14), (0.5, 0.17, 0.19), osso, 0.25, bev=0.06)
for sd in (-1, 1):
    m.tube([(1.24, 0.27, 0.14 + sd * 0.09), (1.18, 0.36, 0.14 + sd * 0.27), (1.26, 0.52, 0.14 + sd * 0.35)], [0.035, 0.026, 0.006], 7, lin('#4a4032'))
    m.tube([(1.4, 0.23, 0.12 + sd * 0.09), (1.4, 0.23, 0.12 + sd * 0.115)], [0.035, 0.03], 7, ESCURO)
    m.tube([(-0.85, 0.3, sd * 0.1), (-1.0, 0.16, sd * 0.45), (-0.75, 0.04, sd * 0.75)], [0.045, 0.035, 0.03], 6, osso)
m.quad((-0.75, 0.35, -0.42), (0.35, 0.4, -0.42), (0.2, 0.52, 0.12), (-0.7, 0.5, 0.1), seda, 10, 6, bump=lambda i, j: Vector((0, 0.05 * math.sin(i * 12) * math.sin(j * 6), 0)))
ancoras(m, (-0.2, 0.45, 0), 1.2, 8)
m.done('carcaca', dist=0.6)

# A MOTO de um dos Abutres, tombada no descanso, com um fio de seda no guidão
m = M(77)
PRETO, CROMO, TANQ = lin('#17171a'), lin('#a8a8a6'), lin('#5e1512')
for x in (-0.78, 0.86):
    m.tube([(x + math.cos(k / 18 * TAU) * 0.31, 0.33 + math.sin(k / 18 * TAU) * 0.31, 0) for k in range(19)], [0.062] * 19, 8, PRETO, cap=False)
    m.tube([(x + math.cos(k / 14 * TAU) * 0.22, 0.33 + math.sin(k / 14 * TAU) * 0.22, 0) for k in range(15)], [0.02] * 15, 5, CROMO, cap=False)
    m.tube([(x, 0.33, -0.09), (x, 0.33, 0.09)], [0.05, 0.05], 8, CROMO)
    for k in range(8):
        a = k / 8 * TAU
        m.tube([(x, 0.33, 0), (x + math.cos(a) * 0.22, 0.33 + math.sin(a) * 0.22, 0)], [0.006, 0.006], 3, CROMO)
sujo = lambda c: (lambda p, t=0.0: mix(c, FERR, max(0, noise.noise(Vector((p[0] * 5, p[1] * 5, p[2] * 5)))) * 1.1))
m.tube([(-0.78, 0.33, 0.08), (-0.3, 0.34, 0.08), (0.2, 0.36, 0.07), (0.5, 0.75, 0)], [0.025] * 4, 6, sujo(PRETO))
m.tube([(-0.78, 0.33, -0.08), (-0.45, 0.62, -0.05), (0.1, 0.68, 0), (0.5, 0.82, 0)], [0.025] * 4, 6, sujo(PRETO))
for sd in (-1, 1):
    m.tube([(0.86, 0.33, sd * 0.08), (0.62, 0.75, sd * 0.07), (0.48, 1.0, sd * 0.06)], [0.024, 0.022, 0.02], 6, sujo(CROMO))
    m.tube([(0.48, 1.0, sd * 0.06), (0.42, 1.12, sd * 0.2), (0.24, 1.1, sd * 0.36)], [0.016] * 3, 6, sujo(CROMO))
    m.tube([(0.24, 1.1, sd * 0.36), (0.1, 1.08, sd * 0.39)], [0.024] * 2, 7, PRETO)
    m.tube([(0.02, 0.32, sd * 0.13), (-0.4, 0.24, sd * 0.16), (-1.05, 0.26, sd * 0.16)], [0.03, 0.036, 0.042], 8, sujo(CROMO))
m.box((0.02, 0.4, 0), (0.42, 0.34, 0.24), sujo(lin('#4a4a4c')), bev=0.05)
for k in range(5):
    m.box((0.08, 0.5 + k * 0.035, 0), (0.24, 0.014, 0.3), sujo(CROMO), bev=0.004)
m.tube([(0.46, 0.86, 0), (0.3, 0.88, 0), (0.1, 0.84, 0), (-0.08, 0.76, 0)], [0.05, 0.13, 0.13, 0.05], 10, sujo(TANQ))
m.tube([(-0.04, 0.72, 0), (-0.24, 0.68, 0), (-0.46, 0.7, 0), (-0.64, 0.8, 0)], [0.08, 0.13, 0.13, 0.06], 9, PRETO, lump=0.1)
m.tube([(-0.5, 0.6, 0), (-0.85, 0.72, 0), (-1.12, 0.52, 0)], [0.05, 0.09, 0.03], 8, sujo(TANQ))
m.tube([(0.62, 0.92, 0), (0.75, 0.92, 0)], [0.09, 0.075], 10, sujo(CROMO))
m.tube([(-0.05, 0.3, 0.1), (-0.12, 0.02, 0.3)], [0.014, 0.012], 5, CROMO)
for (a, b) in (((0.24, 1.1, 0.36), (0.9, 0.02, 0.9)), ((0.24, 1.1, -0.36), (-0.2, 0.02, -0.95)), ((-0.6, 0.8, 0), (-1.1, 0.02, 0.7)), ((0.3, 0.98, 0), (-0.45, 0.78, 0.05))):
    c = (Vector(a) + Vector(b)) / 2 - Vector((0, 0.09, 0))
    m.tube([a, c, b], [0.013, 0.009, 0.007], 4, SEDA)
m.done('moto', dist=0.6)

# O COLETE de couro dos Abutres pendurado (o gancho na origem, em cima) e uma bota no chão
m = M(78)
m.quad((-0.27, -0.78, 0.02), (0.27, -0.78, 0.02), (0.22, -0.08, 0.02), (-0.22, -0.08, 0.02), col, 8, 10, bump=lambda i, j: Vector((0, 0, 0.05 * math.sin(i * 7 + j * 3))))
m.quad((0.27, -0.76, -0.03), (-0.27, -0.76, -0.03), (-0.22, -0.08, -0.03), (0.22, -0.08, -0.03), col, 6, 8, bump=lambda i, j: Vector((0, 0, -0.05 * math.sin(i * 6 + j * 2))))
m.text('ABUTRES', (0, -0.3, 0.075), 0.115, lin('#b8a884'), depth=0.003)
m.tube([(-0.11, -0.52, 0.075), (-0.03, -0.44, 0.08), (0, -0.5, 0.08), (0.03, -0.44, 0.08), (0.11, -0.52, 0.075)], [0.006, 0.02, 0.012, 0.02, 0.006], 5, lin('#8a1e18'))
m.tube([(0, 0.4, 0), (0, 0, 0), (-0.2, -0.08, 0)], [0.01, 0.01, 0.012], 4, SEDA)
m.tube([(0, 0, 0), (0.2, -0.08, 0)], [0.01, 0.012], 4, SEDA)
m.done('colete', ao=0.5, dist=0.3, floor=False)

# AS CAIXAS DE SOM do Show dos Abutres, empilhadas nos fundos
m = M(79)
for (y, h, w, yaw) in ((0.62, 1.22, 0.95, 0.0), (1.72, 0.92, 0.8, 0.12)):
    m.box((0, y, 0), (w, h, 0.62), sujo(lin('#232326')), yaw, bev=0.03)
    cy, sy = math.cos(yaw), math.sin(yaw)
    for (oy, q) in ((-0.18 * h, 0.3 * h), (0.3 * h, 0.13 * h)):
        z = 0.32
        for (dz, rr, c) in ((0, q, lin('#4a4a4c')), (0.01, q * 0.86, lin('#101012')), (0.02, q * 0.35, lin('#2c2c2e'))):
            m.tube([(z * sy + dz * sy, y + oy, z * cy + dz * cy), ((z + dz + 0.02) * sy, y + oy, (z + dz + 0.02) * cy)], [rr, rr * 0.97], 18, c)
    m.box((0, y + h * 0.47, 0.33), (w * 0.5, 0.05, 0.01), lin('#8a1e18'), yaw, bev=0.003)
ancoras(m, (0, 1.9, 0.2), 1.1, 5)
m.done('caixa_som', dist=0.6)

# O GERADOR dos fundos, com o cabo do refletor; e o REFLETOR preso na parede (a luz é do jogo)
m = M(80)
AMAR = lin('#a87a22')
for (x, z) in ((-0.5, -0.32), (0.5, -0.32), (-0.5, 0.32), (0.5, 0.32)):
    m.tube([(x, 0.04, z), (x, 0.78, z)], [0.024] * 2, 6, sujo(PRETO))
for z in (-0.32, 0.32):
    for y in (0.06, 0.78):
        m.tube([(-0.5, y, z), (0.5, y, z)], [0.024] * 2, 6, sujo(PRETO))
for x in (-0.5, 0.5):
    m.tube([(x, 0.78, -0.32), (x, 0.78, 0.32)], [0.024] * 2, 6, sujo(PRETO))
m.box((0.02, 0.66, 0), (0.86, 0.2, 0.5), sujo(AMAR), bev=0.05)
m.box((-0.2, 0.32, 0), (0.46, 0.4, 0.42), sujo(lin('#3a3a3c')), bev=0.04)
m.tube([(0.06, 0.32, 0), (0.42, 0.32, 0)], [0.2, 0.19], 14, sujo(lin('#6a6a66')))
for k in range(5):
    m.box((-0.2, 0.17 + k * 0.07, 0.22), (0.4, 0.02, 0.02), PRETO, bev=0.004)
m.box((0.26, 0.42, 0.26), (0.34, 0.2, 0.04), lin('#c9c2a8'), bev=0.01)
for x in (0.17, 0.26, 0.35):
    m.tube([(x, 0.42, 0.28), (x, 0.42, 0.3)], [0.03, 0.028], 8, PRETO)
m.tube([(-0.2, 0.42, 0.24), (-0.2, 0.44, 0.36)], [0.012] * 2, 5, PRETO)
m.box((-0.2, 0.45, 0.37), (0.12, 0.03, 0.03), PRETO, bev=0.008)
m.tube([(-0.43, 0.45, -0.1), (-0.62, 0.45, -0.1), (-0.66, 0.6, -0.1)], [0.035, 0.035, 0.03], 7, sujo(FERR))
m.done('gerador', dist=0.4)
m = M(81)
m.box((0, 0, 0.05), (0.2, 0.2, 0.1), sujo(PRETO))
m.tube([(0, 0, 0.1), (0, 0.02, 0.4)], [0.03, 0.03], 6, sujo(PRETO))
m.box((0, -0.05, 0.55), (0.62, 0.4, 0.2), sujo(lin('#2c2f2c')), bev=0.03)
m.box((0, -0.05, 0.655), (0.54, 0.32, 0.02), lin('#d8d2b8'), bev=0.006)
m.tube([(0, 0.1, 0.02), (0.5, 0.0, 0.03), (1.1, -0.5, 0.03), (1.3, -1.6, 0.04), (1.3, -3.4, 0.05)], [0.014] * 5, 5, PRETO)
m.done('refletor', ao=0.5, dist=0.4, floor=False)
g = M()
g.box((0, -0.05, 0.67), (0.5, 0.28, 0.01), (1, 0.95, 0.8))
g.done('refletor_luz', glow=(1, 0.93, 0.75))

# A CERCA de tábuas dos fundos (3 m ao longo de x) e o pedaço QUEBRADO por onde elas entram
def tabua(m, x, h, w, tilt=0.0, z=0.0, y=0.0):
    m.box((x, y + h / 2, z), (w, h, 0.035), mad, bev=0.01, tilt=tilt)


m = M(82)
for x in (-1.5, 1.5):
    m.tube([(x, -0.1, -0.06), (x, 2.15, -0.06)], [0.085, 0.075], 8, casca, lump=0.2)
for y in (0.55, 1.6):
    m.box((0, y, -0.03), (3.05, 0.1, 0.05), mad, bev=0.012)
x = -1.42
while x < 1.45:
    w = m.R.uniform(0.16, 0.23)
    tabua(m, x + w / 2, m.R.uniform(1.85, 2.12), w * 0.95, m.R.uniform(-0.025, 0.025), 0.02, m.R.uniform(0.02, 0.1))
    x += w + 0.012
m.done('cerca', dist=0.8, rays=12)
m = M(83)
for x in (-1.5, 1.5):
    m.tube([(x, -0.1, -0.06), (x, 2.15, -0.06)], [0.085, 0.075], 8, casca, lump=0.2)
m.box((-1.1, 1.6, -0.03), (0.85, 0.1, 0.05), mad, bev=0.012, tilt=-0.12)
m.box((1.12, 0.55, -0.03), (0.8, 0.1, 0.05), mad, bev=0.012, tilt=0.1)
for (x, h, t) in ((-1.35, 1.95, 0.02), (-1.12, 2.0, -0.05), (-0.9, 1.1, 0.12), (1.36, 2.0, -0.02), (1.12, 1.7, 0.06), (0.92, 0.7, -0.2)):
    tabua(m, x, h, 0.2, t, 0.02)
for (x, z, a) in ((-0.2, 0.7, 0.3), (0.4, 0.95, -0.7), (0.1, 0.35, 1.2)):
    m.box((x, 0.035, z), (1.15, 0.035, 0.2), mad, a, bev=0.01)
for k in range(7):  # a seda que elas deixaram ao passar
    m.tube([(-1.45, 0.3 + k * 0.27, 0), (-0.2 + 0.3 * math.sin(k * 2), 0.5 + k * 0.2 - 0.3 * math.cos(k), 0.02), (1.45, 0.35 + ((k * 3) % 7) * 0.25, 0)], [0.014, 0.008, 0.014], 4, SEDA)
m.done('cerca_quebrada', dist=0.6)
m = M(84)  # as tábuas pregadas por cima da falha
for (y, t, w) in ((0.4, 0.06, 3.2), (0.85, -0.09, 3.1), (1.32, 0.12, 3.25), (1.78, -0.03, 3.1)):
    m.box((0, y, 0.09), (w, 0.21, 0.04), mad, bev=0.01, tilt=t)
    for sd in (-1, 1):
        for q in (-0.05, 0.05):
            m.tube([(sd * 1.45, y + sd * t * 1.4 + q, 0.11), (sd * 1.45, y + sd * t * 1.4 + q, 0.125)], [0.014, 0.012], 5, lin('#9a9890'))
m.done('tabuas', dist=0.4)

# O GALÃO de gasolina e a PILHA de troncos que fecha o pátio
m = M(85)
m.box((0, 0.24, 0), (0.36, 0.44, 0.17), sujo(lin('#8a1c16')), bev=0.04)
m.box((0, 0.24, 0.088), (0.26, 0.05, 0.012), sujo(lin('#8a1c16')), bev=0.004, tilt=0.8)
m.box((0, 0.24, 0.088), (0.26, 0.05, 0.012), sujo(lin('#8a1c16')), bev=0.004, tilt=-0.8)
m.tube([(-0.12, 0.45, 0), (-0.1, 0.53, 0), (0.06, 0.53, 0), (0.08, 0.45, 0)], [0.016] * 4, 6, PRETO)
m.tube([(0.13, 0.44, 0), (0.18, 0.54, 0)], [0.03, 0.024], 8, PRETO)
m.done('galao', ao=0.6, dist=0.3)
m = M(86)
R = m.R
for (y, z, L, r0, a, t) in ((0.34, -0.42, 16, 0.4, 0.03, 0.0), (0.38, 0.45, 15, 0.42, -0.04, 0.01), (1.02, 0.02, 16.5, 0.43, 0.02, -0.02), (1.62, -0.32, 14, 0.36, -0.07, 0.03), (1.6, 0.42, 15, 0.38, 0.06, -0.025), (2.2, 0.05, 15.5, 0.4, -0.02, 0.02), (2.75, 0.1, 12, 0.3, 0.09, -0.04)):
    N = 13
    pts = [(-L / 2 + L * i / (N - 1), y + t * (-L / 2 + L * i / (N - 1)) + 0.05 * math.sin(i * 1.7 + y), z + a * (-L / 2 + L * i / (N - 1)) * 0.6 + 0.05 * math.cos(i * 1.3 + z * 5)) for i in range(N)]
    m.tube(pts, [r0 * (1.12 - 0.35 * i / (N - 1)) for i in range(N)], 10, casca, lump=0.3)
    for k in range(5):
        i = R.randrange(1, N - 1)
        p = Vector(pts[i])
        d = Vector((R.uniform(-0.5, 0.5), R.uniform(0.2, 1), R.choice((-1, 1)) * R.uniform(0.5, 1))).normalized()
        m.tube([p, p + d * 0.7, p + d * 1.25 + Vector((0.2, 0.1, 0))], [0.1, 0.055, 0.012], 5, casca)
for k in range(26):
    x = R.uniform(-7.5, 7.5)
    s2 = R.choice((-1, 1))
    m.tube([(x, 2.9 + R.uniform(-0.5, 0.4), s2 * 0.3), (x + R.uniform(-0.6, 0.6), 1.7, s2 * 0.95), (x + R.uniform(-1.2, 1.2), 0.03, s2 * (1.1 + R.uniform(0, 0.8)))], [0.018, 0.012, 0.01], 4, SEDA)
m.done('pilha', dist=0.9, rays=12)

def orbe(m, cubo, pontas, aneis, fio=0.011, falta=0.12, bojo=0.0):
    """teia de verdade: os raios do cubo até as pontas presas nas árvores e as voltas entre eles, cedendo com o peso e com falhas"""
    C = Vector(cubo)
    n = len(pontas)

    def no(k, t):
        a = Vector(pontas[k % n])
        p = C.lerp(a, t)
        p.y -= math.sin(t * math.pi) * (a - C).length * 0.035
        p.z += bojo * math.sin(t * math.pi)
        return p
    for k in range(n):
        m.tube([no(k, t) for t in (0, 0.3, 0.6, 0.85, 1)], [fio, fio * 1.1, fio * 1.2, fio * 1.4, fio * 2.4], 4, SEDA, cap=False)
    for r in range(1, aneis + 1):
        for k in range(n):
            if m.R.random() < falta * (0.4 + r / aneis):
                continue
            t0, t1 = [min(0.95, (r / (aneis + 0.6)) ** 0.88 + 0.028 * noise.noise(Vector((r * 0.9, (k + e) % n * 1.7, 3)))) for e in (0, 1)]
            a, b = no(k, t0), no(k + 1, t1)
            c = a.lerp(b, 0.5).lerp(C, 0.09)
            c.y -= (b - a).length * 0.06
            m.tube([a, c, b], [fio * 0.62] * 3, 3, SEDA, cap=False)


def pano(m, cubo, a, b, funda, nx=8, ny=5, rasgo=0.0):
    """seda esticada entre duas pontas e o cubo: as beiradas são côncavas, como tudo que é puxado pelos cantos"""
    C, a, b = Vector(cubo), Vector(a), Vector(b)
    V, K, F = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, t = i / nx, j / ny
            e = a.lerp(b, u).lerp(C, funda * math.sin(math.pi * u) * (1 + rasgo * noise.noise(Vector((u * 5, a.x, b.y)))))
            p = C.lerp(e, t)
            p.z += 0.06 * noise.noise(p * 1.7) + 0.05 * math.sin(math.pi * t)
            p.y -= 0.05 * math.sin(math.pi * t) * (a - b).length * 0.4
            V.append(p)
            q = p - C
            K.append(tuple(0.6 * x for x in mix(SUJO, SEDA, 0.1 + 0.7 * t ** 3 + noise.noise(Vector((math.atan2(q.y, q.x) * 11, q.length * 0.8, 1))) * 1.1)))
    for j in range(ny):
        for i in range(nx):
            q = j * (nx + 1) + i
            F.append((q, q + 1, q + nx + 2, q + nx + 1))
    m.add(V, F, K)


def fiapos(m, onde, n, desce=0.7):
    for k in range(n):
        p = Vector(onde[m.R.randrange(len(onde))]) + Vector((m.R.uniform(-0.25, 0.25), m.R.uniform(-0.1, 0.1), m.R.uniform(-0.05, 0.05)))
        h = m.R.uniform(0.3, 1) * desce
        m.tube([p, p + Vector((0.03, -h * 0.5, 0.03)), p + Vector((-0.02, -h, 0))], [0.012, 0.008, 0.003], 3, SEDA, cap=False)


# OS VÉUS entre os troncos da beira: três teias diferentes (4 a 5 m)
VEUS = [
    ((0.35, 2.2, 0), [(-2.5, 4.3, 0.1), (-0.9, 4.9, 0), (1.1, 4.7, 0), (2.4, 3.9, 0.1), (2.6, 2.5, 0), (2.3, 1.0, 0.1), (1.5, 0.02, 0.1), (0.1, 0.02, 0), (-1.4, 0.02, 0.1), (-2.4, 0.9, 0), (-2.6, 2.6, 0)], [(3, 4, 0.55), (9, 10, 0.6)]),
    ((-0.5, 1.7, 0), [(-2.4, 3.6, 0), (-1.2, 4.4, 0.1), (0.6, 3.7, 0), (2.5, 4.4, 0), (2.4, 2.1, 0.1), (2.2, 0.5, 0), (0.7, 0.02, 0.1), (-1.0, 0.02, 0), (-2.3, 0.6, 0.1), (-2.5, 2.0, 0)], [(2, 3, 0.7), (3, 4, 0.62), (8, 9, 0.5)]),
    ((0.1, 2.9, 0), [(-2.3, 4.9, 0), (-0.4, 5.2, 0), (1.7, 4.9, 0.1), (2.5, 3.6, 0), (2.4, 1.9, 0), (1.2, 0.9, 0.1), (-0.3, 1.3, 0), (-1.7, 0.8, 0), (-2.5, 2.2, 0.1), (-2.6, 3.7, 0)], [(0, 1, 0.6), (7, 8, 0.55)]),
]
for i, (cubo, pontas, panos) in enumerate(VEUS):
    m = M(90 + i)
    orbe(m, cubo, pontas, 9 + i, bojo=0.18)
    for a, b, f in panos:
        pano(m, cubo, pontas[a], pontas[b % len(pontas)], f, rasgo=0.3)
    fiapos(m, [tuple(Vector(cubo).lerp(Vector(p), 0.6)) for p in pontas], 9)
    m.done(f'veu{i}', ao=0.25, dist=0.3, rays=6)

# A CORTINA que fecha a trilha depois da clareira (6 m): camadas de seda esticada, sem vão por onde passar
m = M(87)
# presa nos dois troncos dos lados (x = ±3,1) e no chão: a beirada de cima cede entre eles, como tudo que é pendurado
C0 = (0.25, 1.75, 0.05)
P0 = [(-3.15, 5.3, 0), (3.15, 5.0, 0), (3.15, 3.7, 0.05), (3.12, 2.3, 0), (3.15, 1.0, 0.05), (2.3, 0.02, 0.2), (1.1, 0.02, 0.05), (-0.1, 0.02, 0.25), (-1.3, 0.02, 0.1), (-2.4, 0.02, 0.2), (-3.15, 1.1, 0), (-3.12, 2.5, 0.05), (-3.15, 4.0, 0)]
for k, funda in enumerate((0.3, 0.42, None, 0.36, 0.55, 0.3, None, 0.34, 0.5, 0.3, 0.45, None, 0.38)):
    if funda is not None:
        pano(m, C0, P0[k], P0[(k + 1) % len(P0)], funda, nx=14, ny=8, rasgo=0.55)
for k in (2, 6, 9, 11):
    pano(m, (-0.6, 2.3, 0.3), Vector(P0[k]) + Vector((0, 0.1, 0.2)), Vector(P0[(k + 2) % len(P0)]) + Vector((0, 0.05, 0.22)), 0.62, nx=12, ny=6, rasgo=0.6)
# três camadas de fios que não fecham no mesmo cubo: embolado, não um desenho
for (cubo, z, falta) in (((0.25, 1.75, 0.16), 0.12, 0.1), ((-1.1, 2.9, 0.02), -0.12, 0.35), ((1.3, 2.4, 0.3), 0.26, 0.4)):
    orbe(m, cubo, [(p[0], p[1] + m.R.uniform(-0.25, 0.25) * (p[1] > 0.1), p[2] + z) for p in P0], 8, fio=0.014, falta=falta, bojo=0.12)
fiapos(m, [tuple(Vector(C0).lerp(Vector(p), m.R.uniform(0.45, 0.95))) for p in P0 + P0], 46, 1.0)
# um corpo pequeno que ficou preso nela: a ave seca de asa aberta
for sd in (-1, 1):
    m.quad((0.95, 2.62, 0.3), (0.95 + sd * 0.42, 2.78, 0.34), (0.95 + sd * 0.36, 2.42, 0.34), (0.95, 2.42, 0.32), ESCURO, 4, 2, bump=lambda i, j: Vector((0, -0.05 * math.sin(i * 11) * j, 0.03 * i)))
m.tube([(0.95, 2.72, 0.3), (0.95, 2.58, 0.36), (0.95, 2.4, 0.35), (0.95, 2.26, 0.3)], [0.03, 0.07, 0.06, 0.02], 7, ESCURO)
m.done('cortina', ao=0.3, dist=0.3, rays=8)

# A BOLA DE TEIA que elas lançam: um novelo com fios soltos atrás
m = M(88)
P1 = [(0, 0, -0.62), (0, 0, -0.5), (0, 0, -0.25), (0, 0, 0.05), (0, 0, 0.35), (0, 0, 0.54), (0, 0, 0.62)]
R1 = [0.05, 0.3, 0.52, 0.6, 0.48, 0.27, 0.04]
m.tube(P1, R1, 12, seda, lump=0.35)
voltas(m, P1, R1, 9, r=0.022)
for k in range(9):
    a = k / 9 * TAU + m.R.uniform(-0.2, 0.2)
    q = m.R.uniform(0.2, 0.42)
    m.tube([(math.cos(a) * q, math.sin(a) * q, -0.4), (math.cos(a + 0.3) * q * 1.25, math.sin(a + 0.3) * q * 1.25, -0.95), (math.cos(a + 0.7) * q * 0.9, math.sin(a + 0.7) * q * 0.9, -1.35 - 0.4 * m.R.random())], [0.026, 0.017, 0.005], 4, SEDA)
m.done('bola_teia', ao=0.4, dist=0.3, rays=8, floor=False)

# O CASULO EM VOLTA DE QUEM ESTÁ DE PÉ: vãos entre as faixas (dá para ver a pessoa por dentro)
m = M(89)
def cintura(y):
    return 0.33 + 0.13 * math.sin(max(0, min(1, (y - 0.25) / 1.35)) * math.pi) - (0.1 if y > 1.5 else 0)
for k in range(30):
    y0, a0, incl, meia = 0.12 + k * 0.057, m.R.uniform(0, TAU), m.R.uniform(-0.2, 0.2), m.R.uniform(0.022, 0.05)
    P2 = []
    for j in range(15):
        a = a0 + j / 14 * m.R.uniform(5.2, 6.1)
        y = max(0.05, y0 + incl * math.sin(a - a0))
        q = cintura(y) + 0.015 * math.sin(j * 2.3 + k)
        P2.append((math.cos(a) * q, y, math.sin(a) * q * 0.86))
    m.tube(P2, [0.008] + [meia] * 13 + [0.008], 5, seda, cap=False)
ancoras(m, (0, 0.5, 0), 0.85, 8)
m.done('casulo_corpo', ao=0.4, dist=0.3, rays=8)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_lights=False, export_cameras=False, export_animations=False)
print('EXPORTADO', OUT)
