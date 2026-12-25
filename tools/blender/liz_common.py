"""
As duas LIZ fora de Santo Berço (char_liz_iniciacao.py e char_liz_desconjuracao.py): o corpo, a blusa, o CASACO ABERTO
(jaleco ou sobretudo), a calça, os sapatos e as ferramentas de cabelo. O corpo é o mesmo da char_liz.py (1,70 m, esguia).
Unidades: tudo em H (altura do esqueleto); ângulo 0 = frente (−y), + = esquerda dela (+x).
"""
import math, random
from lib import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from sculpt_lib import Clay, Sculpt, rod, shell_grid, hug, ridge, n3, relief, outward, catmull, clothe, ring_pts

D2R = math.pi / 180


def lk(x, keys):
    for (x0, v0), (x1, v1) in zip(keys, keys[1:]):
        if x <= x1:
            k = max(0.0, min(1.0, (x - x0) / (x1 - x0)))
            return v0 + (v1 - v0) * k * k * (3 - 2 * k)
    return keys[-1][1]


class LizBody:
    def __init__(self, mats, size=(0.88, 0.85, 0.943), arm_r=(0.052, 0.043, 0.036), leg_r=(0.074, 0.058, 0.046), bare=False, extra=None, masc=False, feet='none'):
        """mats: skin, face, shirt, coat, hand, pants, shoe (materiais já criados depois do Builder)
        bare=True mantém os braços de pele; extra: materiais a mais do corpo (handL…); masc: tronco reto, sem busto (Transtornados, Thiago de Iniciação). A Dara também usa este corpo."""
        self.b = b = Builder(width=size[0], bulk=size[1], height=size[2])
        self.sk = sk = b.sk
        self.H = H = sk.h
        self.hz = hz = sk['hips'].z
        self.m = m = mats()
        TP = [(-0.11, 0.152), (0.0, 0.15), (0.17, 0.122), (0.36, 0.168), (0.47, 0.178), (0.57, 0.1), (0.63, 0.06)]
        M = {'skin': m['skin'], 'neck': m['skin'], 'face': m['face'], 'torso': m['skin'], 'arm': m['coat'], 'hand': m.get('hand', m['skin']), 'legs': m['pants'], 'feet': m['shoe'], **({'arm': m['skin']} if bare else {}), **{k: m[v] for k, v in (extra or {}).items()}}
        self.hc = b.body(M, TP, arm_r=arm_r, leg_r=leg_r, head_r=(0.134, 0.145, 0.157), feet=feet)
        for o in [o for o in b.parts if o.name in ('armL', 'armR') and not bare]:  # a manga do casaco é o braço inteiro
            b.parts.remove(o)
            bpy.data.objects.remove(o)
        self.head = self.part('head')
        self.WT = lambda p: auto_weights(sk, p, 'torso')
        # a blusa: a cintura fina e a folga no busto (a mesma silhueta da túnica)
        up = [(hz + 0.0, 0.16, 0.124), (hz + 0.07 * H, 0.144, 0.114), (hz + 0.17 * H, 0.138, 0.11), (hz + 0.3 * H, 0.16, 0.12),
              (hz + 0.4 * H, 0.176, 0.128), (hz + 0.48 * H, 0.18, 0.126), (hz + 0.56 * H, 0.14, 0.105), (hz + 0.605 * H, 0.084, 0.079)]
        if masc:
            up = [(hz + 0.0, 0.162, 0.122), (hz + 0.07 * H, 0.155, 0.118), (hz + 0.17 * H, 0.153, 0.118), (hz + 0.3 * H, 0.172, 0.126),
                  (hz + 0.4 * H, 0.186, 0.132), (hz + 0.48 * H, 0.186, 0.128), (hz + 0.56 * H, 0.144, 0.107), (hz + 0.605 * H, 0.086, 0.08)]
        self.shirt = b.add('shirt', tube([(0, 0, z, rx * H, ry * H) for z, rx, ry in up], 40), m['shirt'], region='torso', subdiv=2, weight_fn=self.WC)  # os mesmos pesos do casaco: no golpe ela atravessava o ombro

        def chest(p):
            x, z = p.x, p.z - hz
            fold = 0.0032 * H * (ridge(x / H * 24 + z / H * 7 + n3(p, 5), 2) - 0.4) * smoothstep(0.4 * H, 0.18 * H, z)
            if p.y > -0.02:
                return fold
            return fold + (0.006 if masc else 0.02) * H * math.exp(-((abs(x) - 0.07 * H) / (0.058 * H)) ** 2) * math.exp(-((z - 0.41 * H) / (0.062 * H)) ** 2)
        bpy.context.view_layer.update()
        relief(self.shirt, chest)
        # a calça: o quadril por baixo da blusa e as dobras no joelho
        b.add('pantsHips', clothe(self.part('torso'), lambda p: p.z < hz + 0.05 * H, 0.012 * H, cuts=1), m['pants'], region='body', weight_fn=self.WT, subdiv=0)
        for side in ('L', 'R'):
            k = sk['k' + side]
            relief(self.part('leg' + side), lambda p, k=k: 0.0042 * H * (ridge(p.z / H * 15 + n3(p, 9) * 1.7, 2) - 0.4) * (0.5 + math.exp(-((p.z - k.z) / (0.09 * H)) ** 2)))
        bpy.context.view_layer.update()

    def part(self, name):
        return next(o for o in self.b.parts if o.name == name)

    def W(self, reg):
        """peso de um membro sem engrossar a peça de novo (o que já foi medido na superfície: arame, costura, emblema)"""
        return lambda p: auto_weights(self.sk, p, reg)

    def WS(self, p):
        """a barra do casaco acompanha as coxas"""
        sk, H, hz = self.sk, self.H, self.hz
        lz = sk['lL'].z
        k = smoothstep(hz + 0.02 * H, lz - 0.32 * H, p[2]) * 0.72
        sl = smoothstep(-0.07 * H, 0.07 * H, p[0])
        w = {'hips': 1 - k, 'lL': k * sl, 'lR': k * (1 - sl)}
        u = smoothstep(hz + 0.0 * H, hz + 0.09 * H, p[2])  # acima do quadril é o tronco
        if u > 0:
            t = self.WT(p)
            w = {q: w.get(q, 0) * (1 - u) + t.get(q, 0) * u for q in {*w, *t}}
        return w

    def WC(self, p):
        """o que passa pelo ombro acompanha um pouco o braço"""
        H, hz = self.H, self.hz
        w = dict(self.WS(p))
        k = smoothstep(0.1 * H, 0.2 * H, abs(p[0])) * smoothstep(hz + 0.42 * H, hz + 0.52 * H, p[2]) * 0.5
        for q in w:
            w[q] *= 1 - k
        s = 'sL' if p[0] > 0 else 'sR'
        w[s] = w.get(s, 0) + k
        return w

    def front(self, x, z, off=0.0, objs=None, back=False):
        """ponto na roupa na altura z (acima do quadril), na frente ou nas costas"""
        H = self.H
        s = 1 if back else -1
        dg = bpy.context.evaluated_depsgraph_get()
        best = None
        for o in objs or [self.shirt]:
            h = BVHTree.FromObject(o, dg).ray_cast(Vector((x * H, s * H, self.hz + z * H)), Vector((0, -s, 0)))
            if h[0] is not None and (best is None or h[3] < best[3]):
                best = h
        return best[0] + Vector((0, s * off * H, 0)) if best else Vector((x * H, s * 0.13 * H, self.hz + z * H))

    # ------------------------------------------------------------ O CASACO ABERTO
    def coat(self, hem, flare, gap, mat, mat_dk, lap=0.3, thick=0.009, sleeve_r=1.0, folds=1.0, fim=None, mangas=True, solto=0.0, barra=None, manga=0.8):
        """fim: jaqueta CURTA, acaba nesta altura acima do quadril (ignora hem); mangas=False: só o corpo; solto: folga a mais (H); barra(a): multiplica o comprimento em cada ângulo (rasgado); manga: até onde vai no antebraço
        hem: comprimento abaixo do quadril (H); flare: quanto a barra abre; gap: [(z, ângulo da abertura)]"""
        b, H, hz, sk = self.b, self.H, self.hz, self.sk
        self.gap = lambda z: lk(z, gap)
        N = 56
        zs = [0.6, 0.575, 0.545, 0.5, 0.45, 0.4, 0.34, 0.27, 0.2, 0.13, 0.06, 0.0] + [-hem * k / 9 for k in range(1, 10)]
        if fim is not None:
            zs = [z for z in zs if z > fim + 0.02] + [fim]
        rows = []
        for z in zs:
            g = self.gap(z)
            ring = []
            for i in range(N + 1):
                a = g + (TAU - 2 * g) * i / N
                d = Vector((math.sin(a), -math.cos(a), 0))
                ring.append((a, d))
            rows.append((z, ring))
        dg = bpy.context.evaluated_depsgraph_get()
        trees = [BVHTree.FromObject(o, dg) for o in [self.shirt] + [x for x in b.parts if x.name == 'torso']]
        grid = []
        base = {}
        for z, ring in rows:
            line = []
            for i, (a, d) in enumerate(ring):
                if z >= 0.03:
                    c = Vector((0, 0, hz + z * H))
                    r = max([(h[0] - c).length for h in (t.ray_cast(c + d * H, -d) for t in trees) if h[0] is not None] or [0.09 * H])
                    # não cola na cintura: o casaco cai reto do peito para baixo
                    r += (0.017 + solto + 0.012 * smoothstep(0.38, 0.15, z)) * H
                    base[i] = r
                else:
                    t = min(1.0, (0.03 - z) / (hem + 0.03))
                    # as pregas nascem na cintura e abrem até a barra (frequências inteiras: sem emenda nas costas)
                    f = 0.6 * math.cos(9 * a + 1.3 * math.sin(2 * a)) + 0.4 * math.cos(5 * a + 1.0)
                    r = base[i] * (1 + flare * t) + (0.019 * folds * f * t ** 0.7) * H + 0.012 * H * t
                line.append(Vector((d.x * r, d.y * r, hz + (z * barra(a) if barra and z < 0 else z) * H)))
            grid.append(line)
        # suaviza no sentido vertical (a passagem peito → cintura)
        for _ in range(2):
            grid = [grid[0]] + [[grid[i][j] * 0.5 + (grid[i - 1][j] + grid[i + 1][j]) * 0.25 for j in range(N + 1)] for i in range(1, len(grid) - 1)] + [grid[-1]]
        self.grid, self.gridz = grid, zs
        body = b.add('coat', shell_grid(grid, thick * H), mat, region='body', subdiv=1, weight_fn=self.WC)
        self.coat_obj = body
        
        def cloth(p):
            z, a = (p.z - hz) / H, math.atan2(p.x, -p.y)
            waist = math.exp(-((z - 0.1) / 0.1) ** 2)  # o pano amassa na cintura e puxa do ombro
            pull = smoothstep(0.2, 0.5, z)
            return folds * H * (0.0055 * waist * (ridge(z * 15 + 1.1 * math.sin(3 * a) + n3(p, 7) * 1.4, 2) - 0.4)
                                + 0.0045 * pull * (ridge(z * 9 + 2.2 * abs(math.sin(a)) + n3(p, 5) * 1.5, 2) - 0.4) + 0.0022 * n3(p, 13))
        relief(body, cloth)
        # a costura/bainha: a borda da abertura e a barra num tom abaixo
        for s, j in ((1, 0), (-1, N)):
            b.add(f'coatEdge{s}', rod([r[j] for r, z in zip(grid, zs) if z <= lap], 0.007 * H, 6, flat=(outward((0, 0)), 0.75)), mat_dk, region='body', subdiv=0, weight_fn=self.WC)
        b.add('coatHem', rod(grid[-1], 0.0085 * H, 6, flat=(outward((0, 0)), 0.8)), mat_dk, region='body', subdiv=0, weight_fn=self.WC)
        # as MANGAS com o ombro numa peça só (barro), com as dobras no cotovelo
        self.sleeves = []
        for side in ('L', 'R') if mangas else ():
            sx = 1 if side == 'L' else -1
            s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
            C = Clay(0.03)
            k = sleeve_r
            C.chain([Vector((sx * 0.085 * H, 0.004 * H, s.z - 0.006 * H)), Vector((s.x - sx * 0.022 * H, 0, s.z - 0.048 * H)), s.lerp(e, 0.32), s.lerp(e, 0.7), e, e.lerp(h, manga * 0.5), e.lerp(h, manga)],
                    [0.05 * H, 0.071 * k * H, 0.074 * k * H, 0.071 * k * H, 0.071 * k * H, 0.069 * k * H, 0.068 * k * H])

            def dsp(p, e=e):
                near = math.exp(-((p.z - e.z) / (0.1 * H)) ** 2)
                return 0.0075 * folds * H * (ridge(p.z / H * 17 + math.atan2(p.y, p.x - e.x) * 1.3 + n3(p, 7) * 1.6, 2) - 0.4) * (0.45 + near)
            sl = b.add('sleeve' + side, C.mesh(res=0.0075, smooth=2, target=2000, disp=dsp), mat, region='body', subdiv=0, weight_fn=lambda p, r='arm' + side: auto_weights(sk, p, r))
            self.sleeves.append(sl)
            c = e.lerp(h, manga + 0.06)
            b.add('cuff' + side, rod([c + Vector((math.cos(a) * 0.05 * k * H, math.sin(a) * 0.05 * k * H, 0)) for a in [q / 18 * TAU for q in range(19)]], 0.0085 * H, 6, caps=False), mat_dk, region='arm' + side, subdiv=0)
        bpy.context.view_layer.update()
        self.wear = [self.coat_obj, *self.sleeves]
        return body

    def lapel(self, zt, zb, width, mat, mat_dk, notch=0.62):
        """a lapela dobrada para fora: larga no alto (com o bico) e some no primeiro botão"""
        b, H, hz = self.b, self.H, self.hz
        dg = bpy.context.evaluated_depsgraph_get()
        trees = [BVHTree.FromObject(o, dg) for o in (self.coat_obj,)]
        for s in (1, -1):
            rows = []
            for i in range(13):
                t = i / 12
                z = zt + (zb - zt) * t
                w = width * lk(t, [(0.0, 0.5), (0.2, 0.72), (0.3, 1.0), (1.0, 0.03)])
                row = []
                g = self.gap(z)
                for j in range(6):
                    a = g - 0.05 + w * j / 5
                    zz = z + 0.045 * w * j / 5 * (1 - t)  # o bico sobe para fora
                    d = Vector((math.sin(a) * s, -math.cos(a), 0))
                    c = Vector((0, 0, hz + zz * H))
                    hs = [h for h in (T.ray_cast(c + d * H, -d) for T in trees) if h[0] is not None]
                    r = max(((h[0] - c).length for h in hs), default=0.15 * H)
                    row.append(c + d * (r + (0.009 + 0.004 * math.sin(math.pi * j / 5)) * H))
                rows.append(row if s > 0 else row[::-1])
            b.add(f'lapel{s}', shell_grid(rows, 0.007 * H), mat, region='body', subdiv=0, weight_fn=self.WC)
            ed = [r[-1] if s > 0 else r[0] for r in rows]
            b.add(f'lapelEdge{s}', rod(ed, 0.0042 * H, 5), mat_dk, region='body', subdiv=0, weight_fn=self.WC)

    def collar(self, mat, mat_dk, a0=0.62, up=0.0):
        """a gola: sobe na nuca, dobra e desce por fora, até encontrar a lapela"""
        H, hz = self.H, self.hz
        prof = [(0.592, 0.108, 0.1), (0.632 + up, 0.09, 0.086), (0.65 + up, 0.093, 0.09), (0.64 + up, 0.108, 0.104), (0.6, 0.136, 0.122)]
        rows = []
        for z, rx, ry in prof:
            row = []
            for i in range(33):
                a = a0 + (TAU - 2 * a0) * i / 32
                fr = max(0.0, math.cos(a))  # na frente ela deita e desce
                row.append(Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + (z - 0.05 * fr) * H)))
            rows.append(row)
        self.b.add('coatCollar', shell_grid(rows, 0.006 * H), mat, region='body', subdiv=1, weight_fn=self.WT)
        self.b.add('coatCollarEdge', rod(rows[-1], 0.0045 * H, 5), mat_dk, region='body', subdiv=0, weight_fn=self.WT)

    def patch(self, name, x, z, w, h, mat, edge, objs, off=0.006, n=5):
        """um bolso chapado sobre a roupa, com a costura em volta; x, z = o centro"""
        H = self.H
        g = [[self.front(x + (j / n - 0.5) * w, z + (0.5 - i / n) * h, off, objs) for j in range(n + 1)] for i in range(n + 1)]
        self.b.add(name, shell_grid(g, 0.004 * H), mat, region='body', subdiv=0, weight_fn=self.WS)
        loop = [r[0] for r in g] + g[-1][1:] + [r[-1] for r in g[::-1][1:]]
        self.b.add(name + 'Seam', rod(loop, 0.0028 * H, 4), edge, region='body', subdiv=0, weight_fn=self.WS)
        self.b.add(name + 'Top', rod(g[0], 0.0045 * H, 5), edge, region='body', subdiv=0, weight_fn=self.WS)
        return g

    def neckline(self, open_at):
        """abre o decote: tira da blusa as faces em que open_at(x, z) é verdade (x, z em H, z acima do quadril)"""
        import bmesh
        apply_modifiers(self.shirt)
        me, H = self.shirt.data, self.H
        bm = bmesh.new()
        bm.from_mesh(me)
        dead = [f for f in bm.faces if (lambda c: open_at(c.x / H, (c.z - self.hz) / H, c.y < 0.02 * H))(f.calc_center_median())]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
        bm.to_mesh(me)
        bm.free()
        # apply_modifiers leva junto o ARMATURE: sem devolver, a blusa fica parada enquanto o corpo dobra
        self.shirt.modifiers.new('Armature', 'ARMATURE').object = self.b.arm

    def corta_braco(self, sobra=0.02):
        """a pele do braço só existe abaixo da manga arregaçada (senão o ombro atravessa o pano)"""
        import bmesh
        for side in ('L', 'R'):
            o, z = self.part('arm' + side), self.sk['e' + side].z + sobra * self.H
            apply_modifiers(o)
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > z], context='FACES')
            bm.to_mesh(o.data)
            bm.free()
            o.modifiers.new('Armature', 'ARMATURE').object = self.b.arm
        bpy.context.view_layer.update()

    # ------------------------------------------------------------ ARAME FARPADO
    def arame(self, pts, r=0.0038, passo=0.055, farpa=0.017):
        """o fio e as farpas (dois espinhos cruzados a cada `passo`), tudo numa malha"""
        H = self.H
        P = [Vector(p) for p in pts]
        out, acc = [rod(P, r * H, 5)], 0.0
        for k in range(1, len(P) - 1):
            acc += (P[k] - P[k - 1]).length
            if acc < passo * H:
                continue
            acc = 0.0
            ax = (P[k + 1] - P[k - 1]).normalized()
            u = ax.orthogonal().normalized()
            u.rotate(__import__('mathutils').Quaternion(ax, random.uniform(0, 3)))
            v = ax.cross(u)
            for d in (u, -u, v, -v):
                out.append(cone(tuple(P[k]), tuple(P[k] + (d + ax * 0.35) * farpa * H), r * 0.8 * H, 4))
        return merge(*out)

    def enrola(self, objs, a, b, voltas, off=0.004, fase=0.0, n=16):
        """o caminho em hélice em volta de um membro ou do tronco, encostado na superfície"""
        dg = bpy.context.evaluated_depsgraph_get()
        trees = [BVHTree.FromObject(o, dg) for o in objs]
        ax = (b - a).normalized()
        u = ax.orthogonal().normalized()
        v = ax.cross(u)
        P = []
        for i in range(int(n * voltas) + 1):
            t = i / (n * voltas)
            w = fase + t * voltas * TAU
            c, d = a.lerp(b, t), u * math.cos(w) + v * math.sin(w)
            hs = [h for h in (T.ray_cast(c + d * 0.4 * self.H, -d, 0.4 * self.H) for T in trees) if h[0] is not None]
            P.append((min(hs, key=lambda h: h[3])[0] if hs else c + d * 0.05 * self.H) + d * off * self.H)
        return P

    # ------------------------------------------------------------ SAPATOS
    def shoes(self, mat, sole, toe=None, lace=None, shaft=0.0):
        b, sk, H = self.b, self.sk, self.H
        for side in ('L', 'R'):
            s = 1 if side == 'L' else -1
            f, k = sk['foot' + side], sk['k' + side]
            WF = lambda p, r='k' + side: auto_weights(sk, p, r)
            U = Clay(0.02)
            heel = Vector((f.x, f.y + 0.03 * H, f.z + 0.02 * H))
            tp = Vector((f.x - s * 0.004 * H, f.y - 0.145 * H, f.z + 0.002 * H))
            U.chain([heel, heel.lerp(tp, 0.5) + Vector((0, 0, 0.014 * H)), tp], [0.043 * H, 0.043 * H, 0.034 * H])
            U.chain([Vector((f.x, f.y + 0.012 * H, f.z + 0.03 * H)), Vector((f.x, f.y + 0.008 * H, f.z + (0.066 + shaft) * H))], [0.047 * H, 0.052 * H])
            U.ell(Vector((f.x, f.y - 0.05 * H, f.z - 0.1 * H)), (0.2 * H, 0.3 * H, 0.07 * H), neg=True)  # a sola é reta
            b.add('shoe' + side, U.mesh(res=0.006, smooth=2, target=1200), mat, region='body', weight_fn=WF, subdiv=0)
            b.add('sole' + side, sole_part((f.x, f.y - 0.052 * H, f.z - 0.024 * H), (0.096 * H, 0.262 * H, 0.022 * H)), sole, region='body', weight_fn=WF, subdiv=0)
            if toe:
                T = Clay(0.01)
                T.ell(tp + Vector((0, -0.006 * H, 0.0)), (0.0385 * H, 0.042 * H, 0.0365 * H))
                T.ell(tp + Vector((0, 0, -0.075 * H)), (0.1 * H, 0.1 * H, 0.05 * H), neg=True)
                b.add('toe' + side, T.mesh(res=0.006, smooth=2, target=300), toe, region='body', weight_fn=WF, subdiv=0)
            if lace:
                bpy.context.view_layer.update()
                L = []
                for i in range(4):
                    y = f.y - (0.048 + 0.019 * i) * H
                    tr = BVHTree.FromObject(self.part('shoe' + side), bpy.context.evaluated_depsgraph_get())
                    top = lambda x: (tr.ray_cast(Vector((f.x + x * H, y, 0.5 * H)), Vector((0, 0, -1)))[0] or Vector((f.x + x * H, y, f.z + 0.05 * H))) + Vector((0, 0, 0.002 * H))
                    L.append(rod([top(x) for x in (-0.022, -0.011, 0, 0.011, 0.022)], 0.0042 * H, 5))
                b.add('lace' + side, merge(*L), lace, region='body', weight_fn=WF, subdiv=0)

    # ------------------------------------------------------------ CABELO
    def hair_tools(self, part_dir):
        """part_dir = (azimute, elevação) da RISCA: todas as mechas saem dela"""
        self.pole = self.dir(*part_dir)

    def dir(self, a, el):
        ar, er = a * D2R, el * D2R
        return Vector((math.sin(ar) * math.cos(er), -math.cos(ar) * math.cos(er), math.sin(er)))

    def at(self, d, off):
        d = d.normalized()
        return hug(self.head, [Vector(self.hc) + d * 0.1], off * self.H, center=self.hc)[0]

    def on(self, a, el, off):
        return self.at(self.dir(a, el), off)

    def from_part(self, a, el, t, off):
        """t: 0 = na risca, 1 = no ponto (a, el)"""
        return self.at(self.pole.slerp(self.dir(a, el), t), off)

    def fan(self, p):
        hc = self.hc
        return Vector((p.x, p.y - hc[1], max(0.0, p.z - hc[2])))

    def lock(self, path, r, seg=7, fl=0.42, r0=0.75, m=11, tip=0.06, full=0.75):
        P = [Vector(p) for p in path]
        return rod([catmull(P, i / m) for i in range(m + 1)], [lk(i / m, [(0, r * r0), (0.3, r), (full, r * 0.85), (1, r * tip)]) * self.H for i in range(m + 1)], seg, flat=(self.fan, fl))

    def cap(self, low, mat, vol=0.03):
        """a calota: do contorno do cabelo até a risca, com os sulcos dos fios seguindo o penteado"""
        H, hc = self.H, Vector(self.hc)
        NA, NE = 132, 18
        flat_, dirs = [], []
        for i in range(NE + 1):
            t = i / NE
            for j in range(NA + 1):
                a = j / NA * 360 - 180
                p0 = self.dir(a, low(a))
                d = p0.slerp(self.pole, t * 0.97).normalized()
                strand = ridge(j * TAU / NA * 30 + 1.4 * n3((math.sin(a * D2R) * 3, math.cos(a * D2R) * 3, 0), 2), 1)
                off = 0.01 + vol * math.sin(min(1, t * 1.6) * math.pi / 2) + 0.007 * (strand - 0.5) * (0.4 + 0.6 * math.sin(math.pi * min(1, t + 0.15)))
                flat_.append(off)
                dirs.append(hc + d * 0.1)
        hit = hug(self.head, dirs, 0.0, center=self.hc)
        gr = []
        for i in range(NE + 1):
            r = []
            for j in range(NA + 1):
                k = i * (NA + 1) + j
                r.append(hit[k] + (hit[k] - hc).normalized() * flat_[k] * H)
            r[-1] = r[0].copy()
            gr.append(r)
        self.b.add('hair_cap', shell_grid(gr, 0.005 * H), mat, region='head', subdiv=0)
