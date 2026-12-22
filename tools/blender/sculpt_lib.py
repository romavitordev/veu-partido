"""
ESCULTURA ORGÂNICA para os personagens (char_*.py): em vez de juntar primitivas (que ficam com cara de "formas
coladas"), a peça é UMA forma contínua — vários metaballs que se fundem (metaballs negativos cavam), suavizados, com
relevo esculpido por deslocamento ao longo da normal e decimados para o orçamento. Mesma técnica do Carniçal
(npc_carnical.py), aqui em coordenadas do Blender (x = esquerda do boneco, -y = frente, z = cima), para entrar no
Builder com b.add(nome, s.mesh(...), material, region=..., subdiv=0) e ganhar os pesos do esqueleto como qualquer peça.
"""
import math

import bpy
import bmesh
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

TAU = math.tau

K = 0.575  # metaball (rigidez 2, limiar 0.6): a superfície de um elemento isolado fica em 0.575 × raio


def ridge(x, sharp=3):
    """crista: 1 no topo, 0 no sulco (fios de cabelo, fibras, dobras)"""
    return (0.5 + 0.5 * math.cos(x)) ** sharp


def n3(p, s=1.0):
    return noise.noise(Vector(p) * s)


class Sculpt:
    _n = 0

    def __init__(self):
        self.els = []  # (centro, raios (x, y, z), direção ou None, negativo)

    def ell(self, c, r, dir=None, neg=False):
        """elipsoide; com `dir`, r[2] é o raio AO LONGO de dir e r[0] o de través"""
        if not isinstance(r, (tuple, list)):
            r = (r, r, r)
        self.els.append((Vector(c), tuple(r), Vector(dir).normalized() if dir else None, neg))
        return self

    def chain(self, pts, radii, step=0.45):
        """bolas ao longo de uma polilinha, próximas o bastante para fundir num tubo liso"""
        n = len(pts)
        rs = radii if isinstance(radii, (list, tuple)) else [radii] * n
        if len(rs) != n:
            rs = [rs[0] + (rs[-1] - rs[0]) * i / (n - 1) for i in range(n)]
        for i in range(n - 1):
            a, b = Vector(pts[i]), Vector(pts[i + 1])
            k = max(1, int((b - a).length / (min(rs[i], rs[i + 1]) * step)))
            for j in range(k):
                t = j / k
                self.ell(a.lerp(b, t), rs[i] + (rs[i + 1] - rs[i]) * t)
        self.ell(pts[-1], rs[-1])
        return self

    def mesh(self, res=0.008, smooth=3, disp=None, target=None):
        """a malha (verts, faces, uvs=None) em coordenadas do mundo, pronta para o Builder"""
        Sculpt._n += 1
        name = f'MBsculpt{Sculpt._n}'  # nome único = família de metaball própria (não funde com outras peças)
        mb = bpy.data.metaballs.new(name)
        mb.resolution = res
        mb.render_resolution = res
        mb.threshold = 0.6
        for c, r, d, neg in self.els:
            e = mb.elements.new(type='ELLIPSOID')
            e.co = c
            e.radius = 1 / K
            e.stiffness = 8.0 if neg else 2.0  # o negativo forte cava de verdade
            e.use_negative = neg
            e.size_x, e.size_y, e.size_z = r
            if d is not None:
                e.rotation = Vector((0, 0, 1)).rotation_difference(d)
        ob = bpy.data.objects.new(name, mb)
        bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob)
        bpy.data.metaballs.remove(mb)
        return self._finish(me, name, res, smooth, disp, target)

    def _finish(self, me, name, res, smooth, disp, target):
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=res * 0.25)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        for _ in range(smooth):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.normal_update()
        if disp:
            for v in bm.verts:
                v.co += v.normal * disp(v.co.copy())
        bm.to_mesh(me)
        bm.free()
        if target and len(me.polygons) > target:
            tmp = bpy.data.objects.new(name, me)
            bpy.context.scene.collection.objects.link(tmp)
            m = tmp.modifiers.new('dec', 'DECIMATE')
            m.ratio = target / len(me.polygons)
            m.use_collapse_triangulate = True
            dg = bpy.context.evaluated_depsgraph_get()
            me2 = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
            bpy.data.objects.remove(tmp)
            bpy.data.meshes.remove(me)
            me = me2
        verts = [tuple(v.co) for v in me.vertices]
        faces = [tuple(p.vertices) for p in me.polygons]
        bpy.data.meshes.remove(me)
        return verts, faces, None


# ---------------------------------------------------------------- peças por caminho / superfície (para o Builder)
class Clay(Sculpt):
    """o mesmo barro por CAMPO DE DISTÂNCIA (união suave): os raios são os da superfície, EXATOS — as cadeias não incham como
    nos metaballs. k = raio da fusão entre as massas; cada ell/chain pode ter o seu."""

    def __init__(self, k=0.05):
        super().__init__()
        self.k = k
        self.ops = []

    def ell(self, c, r, dir=None, neg=False, k=None):
        r = tuple(r) if isinstance(r, (tuple, list)) else (r, r, r)
        q = Vector((0, 0, 1)).rotation_difference(Vector(dir).normalized()).to_matrix() if dir else None
        self.ops.append(('e', Vector(c), r, q, neg, self.k if k is None else k))
        return self

    def chain(self, pts, radii, step=None, k=None):
        rs = radii if isinstance(radii, (list, tuple)) else [radii] * len(pts)
        self.ops.append(('c', [Vector(p) for p in pts], list(rs), None, False, self.k if k is None else k))
        return self

    def mesh(self, res=0.008, smooth=3, disp=None, target=None):
        import numpy as np
        import openvdb
        pts = [(o[1], max(o[2])) for o in self.ops if o[0] == 'e' and not o[4]] + [(p, r) for o in self.ops if o[0] == 'c' for p, r in zip(o[1], o[2])]
        lo = np.array([min(p[i] - r for p, r in pts) for i in range(3)]) - 0.05
        hi = np.array([max(p[i] + r for p, r in pts) for i in range(3)]) + 0.05
        n = np.ceil((hi - lo) / res).astype(int) + 1
        X, Y, Z = np.meshgrid(*[(lo[i] + np.arange(n[i]) * res).astype(np.float32) for i in range(3)], indexing='ij')
        F = np.full(X.shape, 1.0, np.float32)
        for t, a, r, q, neg, k in self.ops:
            if t == 'e':
                x, y, z = X - a.x, Y - a.y, Z - a.z
                if q is not None:
                    x, y, z = (q[0][0] * x + q[1][0] * y + q[2][0] * z, q[0][1] * x + q[1][1] * y + q[2][1] * z, q[0][2] * x + q[1][2] * y + q[2][2] * z)
                k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
                k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-6
                d = k0 * (k0 - 1) / k1
            else:
                d = None
                for i in range(len(a) - 1):
                    v = a[i + 1] - a[i]
                    h = np.clip(((X - a[i].x) * v.x + (Y - a[i].y) * v.y + (Z - a[i].z) * v.z) / max(1e-9, v.length_squared), 0, 1)
                    e = np.sqrt((X - a[i].x - v.x * h) ** 2 + (Y - a[i].y - v.y * h) ** 2 + (Z - a[i].z - v.z * h) ** 2) - (r[i] + (r[i + 1] - r[i]) * h)
                    d = e if d is None else np.minimum(d, e)
            if neg:
                h = np.clip(0.5 - 0.5 * (F + d) / k, 0, 1)
                F = F + (-d - F) * h + k * h * (1 - h)
            else:
                h = np.clip(0.5 + 0.5 * (F - d) / k, 0, 1)
                F = F + (d - F) * h - k * h * (1 - h)
        g = openvdb.FloatGrid()
        g.copyFromArray(np.ascontiguousarray(F, dtype=np.float32))
        v, f = g.convertToQuads(0.0)
        Sculpt._n += 1
        me = bpy.data.meshes.new(f'Clay{Sculpt._n}')
        me.from_pydata((v * res + lo).tolist(), [], f.tolist())
        return self._finish(me, me.name, res, smooth, disp, target)


def ring_pts(z, rx, ry, a0, a1, n):
    """pontos de um anel elíptico (ângulo 0 = frente, -y), de a0 a a1"""
    out = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        out.append(Vector((math.sin(a) * rx, -math.cos(a) * ry, z)))
    return out


def rod(pts, radii, seg=6, caps=True, flat=None):
    """Tubo com anéis perpendiculares ao caminho (o tube() do lib faz anéis horizontais: só serve para peças em pé).
    flat=(normal_fn, achatamento): seção achatada na direção da normal — tiras de couro e faixas rentes ao corpo."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    rs = radii if isinstance(radii, (list, tuple)) else [radii] * n
    verts, faces, uvs = [], [], []
    prev = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if flat:
            nn = flat[0](p)
            nn = (nn - t * nn.dot(t)).normalized()
            side = t.cross(nn).normalized()
            up = nn
        else:
            side = (prev - t * prev.dot(t)) if prev is not None else t.orthogonal()
            side.normalize()
            prev = side
            up = t.cross(side)
        k = flat[1] if flat else 1.0
        for j in range(seg + 1):
            a = j / seg * TAU
            verts.append(tuple(p + side * math.cos(a) * rs[i] + up * math.sin(a) * rs[i] * k))
            uvs.append((j / seg, i / (n - 1)))
    row = seg + 1
    for i in range(n - 1):
        for j in range(seg):
            a = i * row + j
            faces.append((a, a + row, a + 1 + row, a + 1))
    if caps:
        for k_, flip in ((0, True), (n - 1, False)):
            c = len(verts)
            verts.append(tuple(pts[k_]))
            uvs.append((0.5, k_ / (n - 1)))
            for j in range(seg):
                faces.append((c, k_ * row + j + 1, k_ * row + j) if flip else (c, k_ * row + j, k_ * row + j + 1))
    return verts, faces, uvs


def outward(c):
    """normal "para fora" a partir de um eixo vertical em c (x, y): fitas deitadas na superfície do corpo"""
    return lambda p: Vector((p.x - c[0], p.y - c[1], 0)) if (p.x - c[0]) ** 2 + (p.y - c[1]) ** 2 > 1e-9 else Vector((0, -1, 0))


def shell_grid(rows, thick=0.006):
    """superfície por linhas de pontos (todas do mesmo tamanho), com espessura (frente e verso + bordas)"""
    nr, nc = len(rows), len(rows[0])
    verts, faces, uvs = [], [], []
    # normal aproximada por diferenças finitas
    def nrm(i, j):
        a = rows[min(i + 1, nr - 1)][j] - rows[max(i - 1, 0)][j]
        b_ = rows[i][min(j + 1, nc - 1)] - rows[i][max(j - 1, 0)]
        n = a.cross(b_)
        return n.normalized() if n.length > 1e-9 else Vector((0, 0, 1))
    for side in (1, -1):
        for i in range(nr):
            for j in range(nc):
                verts.append(tuple(rows[i][j] + nrm(i, j) * thick * 0.5 * side))
                uvs.append((j / (nc - 1), 1 - i / (nr - 1)))
    off = nr * nc
    for i in range(nr - 1):
        for j in range(nc - 1):
            a = i * nc + j
            faces.append((a, a + 1, a + 1 + nc, a + nc))
            faces.append((off + a + nc, off + a + 1 + nc, off + a + 1, off + a))
    # bordas fechando as duas faces
    loop = [(0, j) for j in range(nc)] + [(i, nc - 1) for i in range(1, nr)] + [(nr - 1, j) for j in range(nc - 2, -1, -1)] + [(i, 0) for i in range(nr - 2, 0, -1)]
    for k in range(len(loop)):
        i0, j0 = loop[k]
        i1, j1 = loop[(k + 1) % len(loop)]
        a, c = i0 * nc + j0, i1 * nc + j1
        faces.append((a, off + a, off + c, c))
    return verts, faces, uvs


def relief(obj, fn):
    """esculpe uma peça que JÁ existe (mantém o UV e a textura): desloca cada vértice ao longo da normal por fn(p),
    p no mundo — músculos no tronco nu, dobras num pano"""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    mw = obj.matrix_world
    inv = mw.inverted()
    for v in bm.verts:
        p = mw @ v.co
        d = fn(p)
        if d:
            n = (mw.to_3x3() @ v.normal).normalized()
            v.co = inv @ (p + n * d)
    bm.to_mesh(me)
    bm.free()
    me.update()


# CORRENTE de verdade: elos ovais alternados (um deitado, o próximo em pé) ao longo de um caminho
def chain_mesh(path, link=0.032, r=0.0042, closed=False):
    pts = [Vector(q) for q in path]
    seg = list(zip(pts, pts[1:] + ([pts[0]] if closed else [])))
    lens = [(b_ - a_).length for a_, b_ in seg]
    total = sum(lens)
    n = max(2, int(total / (link * 0.78)))

    def at(d):
        for (a_, b_), L in zip(seg, lens):
            if d <= L:
                return a_.lerp(b_, d / max(L, 1e-9))
            d -= L
        return seg[-1][1].copy()
    samples = [at(total * i / n) for i in range(n + 1)]
    links = []
    for i in range(len(samples) - 1):
        c = (samples[i] + samples[i + 1]) / 2
        t = (samples[i + 1] - samples[i]).normalized()
        nrm = t.orthogonal().normalized()
        if i % 2:
            nrm = t.cross(nrm).normalized()  # um elo deitado, o próximo em pé
        ring = [c + t * math.cos(a) * link * 0.55 + nrm * math.sin(a) * link * 0.32 for a in [k / 8 * TAU for k in range(9)]]
        links.append(rod(ring, r, 4, caps=False))
    V, F = [], []
    for v, f, _ in links:
        o = len(V)
        V += v
        F += [tuple(i + o for i in face) for face in f]
    return V, F, None


def vcol_material(name, rough=0.55):
    """material cuja cor vem do atributo de vértice 'Col' (o glTF exporta COLOR_0; o jogo liga vertexColors)"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = rough
    attr = nt.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Col'
    nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    return m


def paint(obj, fn):
    """pinta a cor por vértice (atributo 'Col') com fn(p no mundo) → (r, g, b) linear"""
    me = obj.data
    ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    mw = obj.matrix_world
    for v in me.vertices:
        c = fn(mw @ v.co)
        ca.data[v.index].color = (c[0], c[1], c[2], 1)


def clothe(src, keep, offset=0.006, cuts=3):
    """ROUPA JUSTA a partir de uma peça do corpo: copia a malha de `src` (já no lugar, com UV), infla `offset` ao longo
    da normal e fica só com as faces cujo centro passa em keep(p) — uma regata cortando decote e cavas do tronco.
    Devolve (verts, faces, uvs) no mundo, para o Builder (use region='body' para não escalar de novo)."""
    # a malha AVALIADA (com a subdivisão do Builder): o corte do decote sai liso, não em degraus
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(src.evaluated_get(dg))
    if cuts:  # subdivide antes de cortar: a borda do corte fica com degraus pequenos
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        bm.to_mesh(me)
        bm.free()
        me.update()
    mw = src.matrix_world
    nm = mw.to_3x3()
    uv = me.uv_layers.active.data if me.uv_layers.active else None
    verts, faces, uvs, remap = [], [], [], {}
    for poly in me.polygons:
        c = mw @ poly.center
        if not keep(c):
            continue
        f = []
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            key = (vi, tuple(round(x, 5) for x in uv[li].uv) if uv else None)
            if key not in remap:
                v = me.vertices[vi]
                remap[key] = len(verts)
                verts.append(tuple(mw @ v.co + (nm @ v.normal).normalized() * offset))
                uvs.append(tuple(uv[li].uv) if uv else (0.0, 0.0))
            f.append(remap[key])
        faces.append(tuple(f))
    bpy.data.meshes.remove(me)
    return verts, faces, uvs


# ACABAMENTO DOS MODELOS ANTIGOS (2026-10-31): os personagens feitos antes do sculpt_lib ganham, sem refazer a forma,
# as DOBRAS DE PANO em relevo (amassados horizontais + vincos quebrados pelo ruído) nas peças de roupa e os FIOS em relevo
# no cabelo. Peças de poucos vértices são subdivididas antes (o UV acompanha). `mats`: trechos do nome do material.
def _dense(obj, min_verts):
    if len(obj.data.vertices) >= min_verts:
        return
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def _match(obj, mats):
    m = obj.data.materials[0].name if obj.type == 'MESH' and obj.data.materials else ''
    return any(k in m for k in mats)


def cloth_pass(parts, mats, H, amp=0.0035, freq=17, min_verts=400):
    for o in parts:
        if o.type != 'MESH' or not _match(o, mats):
            continue
        _dense(o, min_verts)
        relief(o, lambda p: amp * H * (ridge(p.z / H * freq + n3(p, 7) * 1.4 + math.sin(p.x / H * 9) * 0.6, 2) - 0.42))


def hair_pass(parts, mats, H, center, amp=0.0025, min_verts=400):
    """fios: sulcos que correm do alto da cabeça para baixo (pelo ângulo em volta do centro da cabeça)"""
    c = Vector(center)
    for o in parts:
        if o.type != 'MESH' or not _match(o, mats):
            continue
        _dense(o, min_verts)
        relief(o, lambda p: amp * H * (ridge(math.atan2(p.x - c.x, p.y - c.y) * 26 + n3(p, 20) * 1.5, 2) - 0.4))


# PREGAS DE SAIA/TÚNICA/CAPA (2026-11-08): dobras VERTICAIS que nascem rasas em `top` (altura, em fração de H) e se
# abrem para baixo, em volta do eixo do corpo (cx, cy) — o pano comprido deixa de ser um cone liso. `n`: quantas pregas
# na volta; a peça é subdividida até ter vértices para desenhá-las (o UV acompanha).
def pleat_pass(parts, mats, H, top=0.6, amp=0.016, n=14, cx=0.0, cy=0.0, min_verts=1200):
    for o in parts:
        if o.type != 'MESH' or not _match(o, mats):
            continue
        for _ in range(3):
            if len(o.data.vertices) >= min_verts:
                break
            _dense(o, len(o.data.vertices) + 1)
        def fn(p):
            k = (top * H - p.z) / (top * H)
            if k <= 0:
                return 0
            k = min(1.0, k) ** 1.3
            a = math.atan2(p.y - cy, p.x - cx)
            wob = n3(p, 5) * 0.8
            return amp * H * k * (math.sin(a * n + wob) * 0.8 + math.sin(a * n * 2.3 + 1.1 + wob) * 0.2)
        relief(o, fn)


def hug(obj, pts, off, center=None):
    """gruda os pontos na superfície de obj (+off para fora): raio horizontal a partir do eixo do tronco, ou radial a partir
    de center (cabeça). Assim as faixas ficam rentes ao corpo em vez de flutuar."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ts = [BVHTree.FromObject(o, dg) for o in (obj if isinstance(obj, (list, tuple)) else [obj])]
    out = []
    for q in pts:
        q = Vector(q)
        c = Vector(center) if center is not None else Vector((0, 0, q.z))
        d = q - c
        if d.length < 1e-6:
            d = Vector((0, -1, 0))
        d.normalize()
        hits = [h for h in (t.ray_cast(c + d * 2.0, -d) for t in ts) if h[0] is not None]
        hit = min(hits, key=lambda h: h[3]) if hits else None  # o primeiro de fora para dentro
        out.append(hit[0] + d * off if hit else q)
    return out


def smooth_border(obj, iters=12):
    """alisa a BORDA de uma peça cortada por clothe(): o corte por faces sai em degraus (serrilhado); cada volta puxa os
    vértices da borda para a média dos vizinhos de borda, e a linha do corte fica corrida, como uma bainha."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    border = [v for v in bm.verts if v.is_boundary]
    nb = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in border}
    for _ in range(iters):
        new = {v: (v.co + sum((u.co for u in nb[v]), Vector()) ) / (1 + len(nb[v])) for v in border if len(nb[v]) == 2}
        for v, co in new.items():
            v.co = co
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def catmull(P, t):
    """ponto t (0..1) da Catmull-Rom que passa por P"""
    m = len(P) - 1
    f = min(t * m, m - 1e-6)
    i = int(f)
    u = f - i
    p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(m, i + 2)]
    return 0.5 * ((2 * p1) + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)


def surface_strip(tree, path, w, h, nf=2, m=10, ends=(0.3, 0.3), groove=0.15, sink=0.004, power=0.5):
    """PREGA/feixe assentado numa superfície (BVH): tira de seção em cúpula que corre por `path` (pontos 3D perto da
    pele), com nf cristas ao longo. Volta (verts, faces, alturas 0..1) — a altura serve para pintar sulco × crista."""
    vs, fs, ks = [], [], []
    K = max(4, nf * 2)
    cen = [tree.find_nearest(catmull(path, i / m))[:2] for i in range(m + 1)]
    for i in range(m + 1):
        t = i / m
        c, n = cen[i]
        tg = (cen[min(m, i + 1)][0] - cen[max(0, i - 1)][0]).normalized()
        sd = tg.cross(n).normalized()
        e = ends[0] + (ends[1] - ends[0]) * t
        prof = e + (1 - e) * math.sin(math.pi * min(1, max(0, t * 0.94 + 0.03))) ** 0.75
        for j in range(K + 1):
            u = j / K * 2 - 1
            loc, nn = tree.find_nearest(c + sd * u * w * prof)[:2]
            nn = (nn + n).normalized()
            dome = max(0.0, 1 - u * u) ** power
            edge = j in (0, K) or i in (0, m)
            crest = nf > 1 and j % 2 == 0
            vs.append(tuple(loc + nn * (-sink if edge else h * prof * dome * (1 - (groove if crest else 0)))))
            ks.append(0.0 if edge else dome * (0.55 if crest else 1.0))
    for i in range(m):
        for j in range(K):
            a = i * (K + 1) + j
            fs.append((a, a + 1, a + K + 2, a + K + 1))
    return vs, fs, ks
