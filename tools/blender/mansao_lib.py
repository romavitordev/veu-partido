"""
MARCENARIA DA MANSÃO (v7.7.0): os móveis e o acabamento das paredes, com peças torneadas, molduras e estofado no lugar das
caixas lisas. Cada função devolve a peça no MESMO lugar e com o mesmo tamanho útil de antes (as colisões, as gavetas e as
portas do jogo continuam valendo). Eixos da peça: x = direita, y = cima, z = frente; rot_y como no jogo.
"""
import math, random
import bpy, bmesh
from mathutils import Vector
from arena_lib import _obj_from_bmesh
from lib import TAU


class Piece:
    def __init__(self, name, pos=(0, 0, 0), rot_y=0.0):
        self.name, self.p, self.r = name, pos, rot_y
        self.bm = {}

    def _w(self, v):
        c, s = math.cos(self.r), math.sin(self.r)
        x, y, z = v
        gx = self.p[0] + c * x + s * z
        gz = self.p[2] - s * x + c * z
        return Vector((gx, -gz, self.p[1] + y))

    def _add(self, mat, verts, faces, smooth=False):
        bm = self.bm.setdefault(mat.name, (mat, bmesh.new()))[1]
        vs = [bm.verts.new(self._w(v)) for v in verts]
        for f in faces:
            try:
                q = bm.faces.new([vs[i] for i in f])
                q.smooth = smooth
            except ValueError:
                pass

    def box(self, c, size, mat, bevel=0.0, tilt=0.0, turn=0.0, roll=0.0):
        """caixa; bevel = chanfro; tilt = inclina em x (para trás), turn = gira em y, roll = gira em z"""
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1.0)
        for v in t.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if bevel >= 0.012 and max(size) > 0.12:  # nas peças miúdas o chanfro não aparece e custa 4× os triângulos
            bmesh.ops.bevel(t, geom=list(t.edges), offset=min(bevel, min(size) * 0.45), segments=1, affect='EDGES')
        self._merge(t, c, mat, tilt, turn, roll, smooth=False)

    def book(self, c, size, mat, roll=0.0):
        """livro na estante: só a lombada, o topo e os lados (o resto ninguém vê)"""
        w, h, d = (q / 2 for q in size)
        co, si = math.cos(roll), math.sin(roll)
        vs = [(c[0] + co * x - si * y, c[1] + si * x + co * y, c[2] + z) for x, y, z in
              ((-w, -h, d), (w, -h, d), (w, h, d), (-w, h, d), (-w, h, -d), (w, h, -d), (-w, -h, -d), (w, -h, -d))]
        self._add(mat, vs, [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4, 6], [1, 7, 5, 2]])

    def cushion(self, c, size, mat, puff=0.05, tilt=0.0, turn=0.0, roll=0.0):
        """almofada: caixa subdividida que estufa no meio e arredonda nas quinas"""
        t = bmesh.new()
        bmesh.ops.create_cube(t, size=1.0)
        bmesh.ops.subdivide_edges(t, edges=list(t.edges), cuts=2, use_grid_fill=True)
        for v in t.verts:
            n = v.co * 2
            q = Vector((n.x, n.y, n.z))
            L = max(q.length, 1e-6)
            k = 1 - 0.13 * max(0, L - 1.0) / 0.73
            v.co = Vector((n.x * k * size[0] / 2, n.y * k * size[1] / 2, n.z * k * size[2] / 2))
            m = (1 - n.x ** 2) * (1 - n.z ** 2) if size[1] < size[2] else (1 - n.x ** 2) * (1 - n.y ** 2)
            ax = 1 if size[1] < size[2] else 2
            v.co[ax] += math.copysign(puff * max(0, m), n[ax]) if abs(n[ax]) > 0.9 else 0
        self._merge(t, c, mat, tilt, turn, roll, smooth=True)

    def _merge(self, t, c, mat, tilt, turn, roll, smooth):
        ct, st, cu, su, cr, sr = math.cos(tilt), math.sin(tilt), math.cos(turn), math.sin(turn), math.cos(roll), math.sin(roll)
        out = []
        t.verts.index_update()
        for v in t.verts:
            x, y, z = v.co
            x, y = cr * x - sr * y, sr * x + cr * y
            y, z = ct * y - st * z, st * y + ct * z
            x, z = cu * x + su * z, -su * x + cu * z
            out.append((c[0] + x, c[1] + y, c[2] + z))
        self._add(mat, out, [[v.index for v in f.verts] for f in t.faces], smooth)
        t.free()

    def lathe(self, c, prof, mat, seg=10, axis='y'):
        """peça torneada: prof = [(altura, raio)…] de baixo para cima"""
        seg = max(5, round(seg * (0.7 if max(r for _, r in prof) < 0.12 else 0.85)))
        vs, fs = [], []
        for h, r in prof:
            for i in range(seg):
                a = i / seg * TAU
                u, w = math.cos(a) * r, math.sin(a) * r
                p = (u, h, w) if axis == 'y' else (h, u, w) if axis == 'x' else (u, w, h)
                vs.append((c[0] + p[0], c[1] + p[1], c[2] + p[2]))
        for k in range(len(prof) - 1):
            for i in range(seg):
                j = (i + 1) % seg
                fs.append([k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i])
        fs.append(list(range(seg))[::-1])
        fs.append([(len(prof) - 1) * seg + i for i in range(seg)])
        self._add(mat, vs, fs, True)

    def slab(self, c, outline, depth, mat):
        """contorno (x, y) recortado com espessura em z: cristas, sanefas, pés curvos"""
        n = len(outline)
        vs = [(c[0] + x, c[1] + y, c[2] + s * depth / 2) for s in (1, -1) for x, y in outline]
        fs = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
        self._add(mat, vs, fs)

    def drape(self, c, w, h, mat, folds=7, amp=0.05, gather=0.0, tie=None):
        """cortina pregueada no plano x-y (c = canto de cima, no meio). tie = altura (0..1) onde é amarrada; gather = quanto fecha"""
        nx, ny = folds * 3, 5
        vs = []
        for j in range(ny + 1):
            t = j / ny
            sq = 1.0
            if tie is not None:
                sq = 1 - gather * math.exp(-((t - tie) / 0.22) ** 2)
            for i in range(nx + 1):
                u = i / nx
                x = (u - 0.5) * w * sq
                z = math.sin(u * folds * TAU) * amp * (0.35 + 0.65 * t) * (0.7 + 0.3 * sq)
                vs.append((c[0] + x, c[1] - t * h, c[2] + z))
        fs = []
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i
                fs.append([a, a + nx + 1, a + nx + 2, a + 1])
                
        self._add(mat, vs, fs, True)
        self._add(mat, [(x, y, z - 0.012) for x, y, z in vs], [f[::-1] for f in fs], True)

    def emit(self, prefix='', joined=None):
        """cria os objetos (um por material). joined = nome único com todos os materiais no mesmo objeto"""
        objs = []
        for k, (mat, bm) in self.bm.items():
            closed = [f for f in bm.faces if all(len(e.link_faces) == 2 for e in f.edges)]
            bmesh.ops.recalc_face_normals(bm, faces=closed)
            objs.append(_obj_from_bmesh(f'{prefix}{self.name}_{k}', bm, mat))
        self.bm = {}
        return objs


def turned(h, r):
    """perfil de perna torneada: pé de bola, anéis e bojo"""
    return [(0, r * .55), (h * .04, r * 1.0), (h * .10, r * .95), (h * .14, r * .5), (h * .18, r * .8), (h * .22, r * .5), (h * .45, r * .95),
            (h * .68, r * .62), (h * .74, r * .95), (h * .78, r * .6), (h * .82, r * 1.05), (h, r * 1.05)]


def crest(w, h0, h1, n=9):
    """encosto recortado: sobe no meio com dois ombros"""
    top = []
    for i in range(n + 1):
        u = i / n * 2 - 1
        y = h0 + (h1 - h0) * (0.55 + 0.45 * math.cos(u * math.pi)) if abs(u) < 0.98 else h0
        top.append((u * w / 2, y))
    return [(-w / 2, 0), (w / 2, 0)] + top[::-1]


def panel_door(P, c, w, h, mat, trim, z=0.0, n=2, turn=0.0, hinge=None):
    """porta de armário almofadada: folha, moldura e n almofadas em relevo"""
    def at(x, y, dz):
        if hinge is None:
            return (c[0] + x, c[1] + y, c[2] + dz)
        # gira em volta da dobradiça (x = hinge no eixo da peça)
        dx = c[0] + x - hinge
        return (hinge + dx * math.cos(turn) + dz * math.sin(turn), c[1] + y, c[2] - dx * math.sin(turn) + dz * math.cos(turn))
    P.box(at(0, 0, 0), (w, h, 0.03), mat, turn=turn)
    st = min(0.09, w * 0.18)
    for s in (-1, 1):
        P.box(at(s * (w - st) / 2, 0, 0.02), (st, h, 0.025), trim, 0.006, turn=turn)
    ph = h / n
    for k in range(n + 1):
        P.box(at(0, -h / 2 + st / 2 + k * (h - st) / n, 0.02), (w - 2 * st, st, 0.025), trim, 0.006, turn=turn)
    for k in range(n):
        P.box(at(0, -h / 2 + st / 2 + (k + .5) * (h - st) / n, 0.018), (w - 2 * st - 0.07, ph - st - 0.07, 0.03), trim, 0.014, turn=turn)
