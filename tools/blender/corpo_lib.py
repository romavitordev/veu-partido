"""
CORPO: a base dos personagens refeitos na v7.16 (Os Cinco, os Mascarados e o Gal). Ataca os três defeitos que os modelos
antigos tinham em comum: ombro em gomo separado do tronco, cabelo liso como touca e pano chapado.
  · a manga é UMA peça de barro (Clay) que nasce no trapézio, passa pelo ombro e desce o braço, com as dobras no cotovelo;
  · toda roupa é pintada por vértice: o fundo da dobra escurece e a crista clareia (sombra()), então o pano tem volume
    mesmo no sombreado de desenho do jogo;
  · o cabelo é feito de mechas que saem de uma risca/redemoinho e assentam na cabeça (LizBody.cap/lock).
Herda de LizBody (liz_common.py) o casaco aberto, a lapela, a gola, os bolsos, os sapatos e as ferramentas de cabelo.
Medidas em H (altura do esqueleto); ângulo 0 = frente (−y), + = esquerda do personagem (+x).
"""
from liz_common import *
from sculpt_lib import vcol_material, smooth_border, chain_mesh

UP = Vector((0, 0, 1))
D = lambda a: Vector((math.sin(a), -math.cos(a), 0))


def lin(h):
    if not isinstance(h, str):
        return Vector(h)
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


def gira(part, a, c):
    """põe uma peça feita na origem (frente = −y) no ângulo a em volta do corpo, no ponto c"""
    R = Matrix.Rotation(a, 3, 'Z')
    v, f, u = part
    return [tuple(c + R @ Vector(q)) for q in v], f, u


def arvores(*objs):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    return [BVHTree.FromObject(o, dg) for o in objs]


def elos(path, link, r):
    """chain_mesh com UV de enfeite, para poder ir no merge()"""
    v, f, _ = chain_mesh(path, link=link, r=r)
    return v, f, [(0.0, 0.0)] * len(v)


class Corpo(LizBody):
    def __init__(self, id, size, pele, blusa, perfil, corpo=None, arm_r=(0.058, 0.049, 0.041), leg_r=(0.086, 0.07, 0.056), head_r=(0.134, 0.145, 0.157),
                 peito=0.012, barriga=0.0, nu=False, neck_r=0.058, mats=None, dobra=1.0, maos=None, bracos=('L', 'R'), pernas=True):
        """perfil: [(z acima do quadril, meia largura, meia profundidade)] da BLUSA (ou do tronco nu), já em medidas finais.
        blusa: cor (hex) ou nome de material com textura; nu=True: sem blusa, o tronco é de pele."""
        self.b = b = Builder(*size)
        self.id, self.sk = id, b.sk
        sk = b.sk
        self.H = H = sk.h
        self.hz = hz = sk['hips'].z
        self.eixo = None
        m = self.m = {
            'skin': material('skin_' + id, pele, 0.8), 'face': material('face_' + id, '#ffffff', 0.85),
            'pano': vcol_material('jacket_' + id, 0.85), 'couro': vcol_material('strap_' + id, 0.75), 'metal': vcol_material('gold_' + id, 0.4),
            'pelo': vcol_material('hair_' + id, 0.55),
        }
        m.update(mats() if mats else {})
        self.WT = lambda p: auto_weights(sk, p, 'torso')
        maos = maos or {}
        M = {'skin': m['skin'], 'face': m['face'], 'torso': m['skin'], 'arm': m.get('arm', m['skin']), 'hand': m['skin'], 'legs': m['skin'], **{'hand' + k: m[v] for k, v in maos.items()}}
        dentro = corpo or [(z, max(0.03, rx - 0.012) / b.k_tx) for z, rx, ry in perfil]
        self.hc = b.body(M, dentro, arms=bracos, arm_r=arm_r, leg_r=leg_r, head_r=head_r, feet='none', legs=pernas, neck_r=neck_r)
        self.head = self.part('head')
        self.arm_r, self.leg_r, self.head_r = arm_r, leg_r, head_r
        self.shirt = b.add('shirt', tube([(0, 0, hz + z * H, rx * H, ry * H) for z, rx, ry in perfil], 28), m['skin'] if nu else (m[blusa] if blusa in m else m['pano']), region='body', subdiv=2, weight_fn=self.WC)
        self.blusa_cor = None if (nu or blusa in m) else blusa
        o = self.part('torso')  # por baixo da blusa não precisa de um segundo tronco
        b.parts.remove(o); bpy.data.objects.remove(o)

        def rel(p):
            x, z, a = p.x / H, (p.z - hz) / H, math.atan2(p.x, -p.y)
            f = 0.0 if nu else dobra * (0.0062 * (ridge(x * 13 + z * 9 + n3(p, 5) * 1.5, 2) - 0.4) * smoothstep(0.42, 0.12, z) + 0.004 * (ridge(z * 11 - abs(x) * 16 + n3(p, 6) * 1.3, 2) - 0.4) * smoothstep(0.2, 0.45, z))
            if p.y < 0:
                f += peito * math.exp(-((abs(x) - 0.075) / 0.07) ** 2) * math.exp(-((z - 0.43) / 0.06) ** 2) - peito * 0.35 * math.exp(-((z - 0.355) / 0.022) ** 2) * smoothstep(0.17, 0.1, abs(x))
                f += barriga * math.exp(-(x / 0.13) ** 2) * math.exp(-((z - 0.14) / 0.1) ** 2)
            return f * H
        self.rel = rel
        bpy.context.view_layer.update()
        relief(self.shirt, rel)
        if self.blusa_cor:
            self.pinta(self.shirt, self.blusa_cor)
        bpy.context.view_layer.update()

    # ------------------------------------------------------------ medidas e pintura
    def P(self, x, y, z):
        return Vector((x * self.H, y * self.H, self.hz + z * self.H))

    def tira_peca(self, *nomes):
        for n in nomes:
            for o in [o for o in self.b.parts if o.name == n]:
                self.b.parts.remove(o); bpy.data.objects.remove(o)

    def corta(self, o, fora):
        """apaga as faces de o em que fora(centro) é verdade e devolve o armature (se ele tinha sido aplicado)"""
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if fora(f.calc_center_median())], context='FACES')
        bm.to_mesh(o.data); bm.free()

    def pinta(self, o, cor, forte=1.0, var=0.06, barra=None):
        """COR com volume: concavidade escurece, crista clareia; var = manchas de uso; barra = (z0, z1, cor) degradê de sujeira"""
        me = o.data
        n = len(me.vertices)
        co = [v.co.copy() for v in me.vertices]
        no = [v.normal.copy() for v in me.vertices]
        nb = [[] for _ in range(n)]
        for e in me.edges:
            i, j = e.vertices
            nb[i].append(j); nb[j].append(i)
        cv = [0.0] * n
        for i in range(n):
            if nb[i]:
                d = sum(((co[j] - co[i]) for j in nb[i]), Vector()) / len(nb[i])
                L = sum((co[j] - co[i]).length for j in nb[i]) / len(nb[i]) + 1e-9
                cv[i] = d.dot(no[i]) / L
        for _ in range(2):
            cv = [(cv[i] * 2 + sum(cv[j] for j in nb[i])) / (2 + len(nb[i])) for i in range(n)]
        ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        c0 = None if callable(cor) else lin(cor)
        for i in range(n):
            c = lin(cor(co[i])) if c0 is None else c0
            k = max(0.36, min(1.9, 1 - 1.5 * forte * (2.6 if cv[i] > 0 else 3.4) * cv[i])) * (1 + var * n3(co[i], 12 / self.H))
            if barra:
                c = c.lerp(lin(barra[2]), smoothstep(self.hz + barra[0] * self.H, self.hz + barra[1] * self.H, co[i].z))
            ca.data[i].color = (c[0] * k, c[1] * k, c[2] * k, 1)

    def vc(self, nome, part, cor, mat='couro', wf=None, region='body', var=0.08, sub=0, forte=0.6):
        o = self.b.add(nome, part, self.m[mat], region=region, subdiv=sub, weight_fn=wf if region == 'body' else None)
        self.pinta(o, cor, forte, var)
        return o

    def sup(self, objs, a, z, off=0.0, eixo=None, alcance=0.6):
        """ponto na roupa pelo ângulo; objs = árvores; eixo = centro (x, y) em metros (perna ou braço)"""
        H = self.H
        c = Vector((eixo[0], eixo[1], self.hz + z * H)) if eixo else self.P(0, 0, z)
        d = D(a)
        hs = [h for h in (T.ray_cast(c + d * H * (0.14 if eixo else alcance), -d) for T in objs) if h[0] is not None]
        return c + d * (max(((h[0] - c).dot(d) for h in hs), default=0.13 * H) + off * H)

    # ------------------------------------------------------------ MANGA: trapézio, ombro e braço numa peça só
    def manga(self, side, cor, ate=0.93, r=None, dobras=1.0, mat='pano', target=2300, punho=None, de=None, junta=0.042, ombro=0.012, nome='manga'):
        """ate: 0 = ombro, 0.5 = cotovelo, 1 = punho; r = (ombro, meio do braço, cotovelo, ponta); de: começa no meio do braço"""
        H, sk = self.H, self.sk
        sx = 1 if side == 'L' else -1
        s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
        q = [x * self.b.k_arm + 0.01 for x in self.arm_r]
        r = r or (q[0], q[0], q[1] + 0.004, q[2] + 0.006)
        at = lambda t: s.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
        rr = lambda t: lk(t, [(0.0, r[0]), (0.22, r[1]), (0.5, r[2]), (1.0, r[3])]) * H
        C = Clay(0.03)
        if de is None:
            pts, rs = [Vector((sx * 0.07 * H, 0.004 * H, s.z + (0.022 - ombro) * H)), Vector((s.x - sx * 0.034 * H, 0, s.z - (0.052 + ombro) * H))], [junta * H, r[0] * H * 0.97]
            t0 = 0.16
        else:
            pts, rs, t0 = [], [], de
        ts = [t0 + (ate - t0) * i / 6 for i in range(7)]
        C.chain(pts + [at(t) for t in ts], rs + [rr(t) for t in ts])

        def dsp(p):
            near = math.exp(-((p.z - e.z) / (0.1 * H)) ** 2)
            top = smoothstep(s.z - 0.02 * H, s.z - 0.14 * H, p.z)
            v = 0.0078 * self.vinco * H * self.fio(p.z / H, math.atan2(p.x - e.x, -(p.y - e.y)), 0.052, sx * 1.7) * (0.3 + 0.35 * top + near) if self.vinco else 0.0
            return v + 0.0088 * dobras * H * (ridge(p.z / H * 17 + math.atan2(p.y, p.x - e.x) * 1.35 + n3(p, 7) * 1.7, 2) - 0.4) * (0.2 + 0.3 * top + near) * (1 - 0.35 * min(1, self.vinco))
        wf = lambda p, k='arm' + side: auto_weights(sk, p, k)
        o = self.b.add(nome + side, C.mesh(res=0.0062 if self.vinco else 0.0075, smooth=2, target=int(target * (1 + 0.6 * min(1, self.vinco))), disp=dsp), self.m[mat], region='body', subdiv=0, weight_fn=wf)
        self.pinta(o, cor)
        if punho:
            c = at(ate)
            R = rr(ate) * 0.99
            self.vc(nome + 'P' + side, rod([c + D(q_ / 20 * TAU) * R for q_ in range(21)], [0.0115 * H] * 21, 8, caps=False), punho, 'pano', wf)
        # o braço de pele por baixo da manga sai (senão atravessa na flexão)
        if any(x.name == 'arm' + side for x in self.b.parts):
            if de is None:
                self.corta(self.part('arm' + side), lambda c: c.z > at(ate).z + 0.02 * H)
            else:
                self.corta(self.part('arm' + side), lambda c: at(ate).z + 0.02 * H < c.z < at(de).z - 0.02 * H)
        return o

    def braco(self, side, r, ate=0.97, junta=0.046, nome='pele'):
        """BRAÇO NU: trapézio, ombro e braço numa peça só, em ANÉIS alinhados (a pele de barro da manga serrilhava no cotovelo dobrado).
        r = (ombro, meio do braço, cotovelo, punho)"""
        H, sk = self.H, self.sk
        sx = 1 if side == 'L' else -1
        s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
        at = lambda t: s.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
        rr = lambda t: lk(t, [(0.0, r[0]), (0.22, r[1]), (0.38, (r[1] + r[2]) / 2), (0.5, r[2]), (0.62, r[2] * 1.03), (1.0, r[3])]) * H
        ts = [0.16 + (ate - 0.16) * i / 12 for i in range(13)]
        P0 = [Vector((sx * 0.06 * H, 0.004 * H, s.z + 0.014 * H)), Vector((s.x - sx * 0.036 * H, 0, s.z - 0.05 * H))] + [at(t) for t in ts]
        R0 = [junta * H, r[0] * H * 0.97] + [rr(t) for t in ts]
        n = 44
        pts = [catmull(P0, i / n) for i in range(n + 1)]
        rs = [lk(i / n * (len(R0) - 1), list(enumerate(R0))) for i in range(n + 1)]
        self.corta(self.part('arm' + side), lambda c: c.z > at(ate).z + 0.02 * H)
        return self.b.add(nome + side, rod(pts, rs, 20), self.m['skin'], region='body', subdiv=0, weight_fn=lambda p, k='arm' + side: auto_weights(sk, p, k))

    # ------------------------------------------------------------ CALÇA: quadril e uma perna de cada lado
    def calca(self, cor, r=(0.1, 0.098, 0.088, 0.078), quadril=(0.19, 0.14, 0.115), barra=0.8, dobras=1.0, embola=1.0, mat='pano', target=2600, abre=0.012, joelho=None):
        """r = raios (alto da coxa, meio da coxa, joelho, barra); barra: 0 = joelho, 1 = tornozelo"""
        H, sk, hz = self.H, self.sk, self.hz

        def WP(p):
            k = smoothstep(-0.03 * H, 0.03 * H, p.x)
            a, c = auto_weights(sk, p, 'legL'), auto_weights(sk, p, 'legR')
            w = {q: a.get(q, 0) * k + c.get(q, 0) * (1 - k) for q in {*a, *c}}
            u = smoothstep(hz - 0.06 * H, hz + 0.03 * H, p.z)
            t = self.WT(p)
            return {q: w.get(q, 0) * (1 - u) + t.get(q, 0) * u for q in {*w, *t}}

        def rug(p):
            s = 'L' if p.x > 0 else 'R'
            k, f = sk['k' + s], sk['foot' + s]
            joe = math.exp(-((p.z - k.z) / (0.09 * H)) ** 2)
            bar = math.exp(-((p.z - k.lerp(f, barra).z - 0.05 * H) / (0.08 * H)) ** 2) * embola
            vir = math.exp(-((p.z - hz + 0.06 * H) / (0.07 * H)) ** 2)
            a = math.atan2(p.x - k.x, -(p.y - k.y))
            v = 0.0075 * self.vinco * H * self.fio(p.z / H, a, 0.056, 2.3 if s == 'L' else 4.1) * min(1.2, 0.12 + 0.85 * joe + 0.9 * bar + 0.7 * vir) if self.vinco else 0.0
            return v + H * dobras * (0.0115 * (ridge(p.z / H * 13 + math.sin(a * 2) * 1.6 + n3(p, 6) * 2, 2) - 0.4) * (0.35 + joe + 0.5 * vir) + 0.014 * bar * (ridge(p.z / H * 34 + math.sin(a) * 1.8 + n3(p, 8) * 1.7, 2) - 0.4))
        q = self.b.add('calca', Clay(0.03).ell(self.P(0, 0.004, -0.02), [x * H for x in quadril]).mesh(res=0.0085, smooth=1, target=1300, disp=rug), self.m[mat], region='body', subdiv=0, weight_fn=WP)
        self.pinta(q, cor)
        self.calcas = {}
        for side in ('L', 'R'):
            sx = Vector(((1 if side == 'L' else -1) * H * abre, 0, 0))
            l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
            C = Clay(0.03).chain([l + sx + Vector((0, 0.004 * H, 0.02 * H)), l.lerp(k, 0.35) + sx * 1.3, l.lerp(k, 0.75) + sx, k + sx, k.lerp(f, barra) + sx * 0.8],
                                 [r[0] * 0.95 * H, r[0] * H, r[1] * H, r[2] * H, r[3] * H])
            wf = lambda p, g='leg' + side: auto_weights(sk, p, g)
            self.calcas[side] = o = self.b.add('calca' + side, C.mesh(res=0.0068 if self.vinco else 0.0085, smooth=2, target=int(target * (1 + 0.6 * min(1, self.vinco))), disp=rug), self.m[mat], region='body', subdiv=0, weight_fn=wf)
            self.pinta(o, joelho(side) if joelho else cor)
            if any(x.name == 'leg' + side for x in self.b.parts):
                z1 = k.lerp(f, barra).z
                self.corta(self.part('leg' + side), lambda c: c.z > z1 + 0.01 * H)
        self.quadril = q
        self.TC = arvores(q, self.shirt, *self.calcas.values())
        return q

    # ------------------------------------------------------------ CALÇADO: bota/tênis de cano, com cadarço, sola e biqueira
    def calcado(self, cor, sola, cano=0.1, biqueira=None, cadarco=None, larg=1.0, r_cano=0.058, boca=None, alto_sola=0.024):
        H, sk = self.H, self.sk
        for side in ('L', 'R'):
            s = 1 if side == 'L' else -1
            f = sk['foot' + side]
            wf = lambda p, r='k' + side: auto_weights(sk, p, r)
            U = Clay(0.02)
            heel = Vector((f.x, f.y + 0.032 * H, f.z + 0.02 * H))
            tp = Vector((f.x + s * 0.004 * H, f.y - 0.15 * H, f.z + 0.0 * H))
            w = larg
            U.chain([heel, heel.lerp(tp, 0.5) + Vector((0, 0, 0.018 * H)), tp], [0.045 * w * H, 0.046 * w * H, 0.038 * w * H])
            U.chain([Vector((f.x, f.y + 0.012 * H, f.z + 0.03 * H)), Vector((f.x, f.y + 0.006 * H, f.z + (0.05 + cano) * H))], [0.049 * w * H, r_cano * H])
            U.ell(Vector((f.x, f.y - 0.05 * H, f.z - 0.1 * H)), (0.2 * H, 0.3 * H, 0.07 * H), neg=True)

            def viz(p):  # o couro quebra no peito do pé e no tornozelo
                return 0.004 * H * (ridge((p.z - f.z) / H * 30 + (p.y - f.y) / H * 14 + n3(p, 8), 2) - 0.4) * smoothstep(-0.13, -0.05, (p.y - f.y) / H)
            sapato = self.vc('bota' + side, U.mesh(res=0.006, smooth=2, target=1500, disp=viz), cor, 'couro', wf, forte=1.0)
            self.vc('sola' + side, sole_part((f.x, f.y - 0.055 * H, f.z - 0.024 * H), (0.102 * w * H, 0.276 * H, alto_sola * H)), sola, 'couro', wf)
            if any(x.name == 'leg' + side for x in self.b.parts):  # a canela de pele é mais grossa que o cano: some dentro dele
                self.corta(self.part('leg' + side), lambda c: c.z < f.z + (0.04 + cano) * H)
            T = arvores(sapato)
            if biqueira:
                B = Clay(0.01).ell(tp + Vector((0, -0.006 * H, 0)), (0.0425 * w * H, 0.05 * H, 0.0405 * w * H)).ell(tp + Vector((0, 0, -0.075 * H)), (0.1 * H, 0.1 * H, 0.05 * H), neg=True)
                self.vc('biqueira' + side, B.mesh(res=0.006, smooth=2, target=350), biqueira, 'couro', wf)
            top = lambda x, y: (T[0].ray_cast(Vector((f.x + x * H, y, 0.9 * H)), Vector((0, 0, -1)))[0] or Vector((f.x + x * H, y, f.z + 0.05 * H))) + UP * 0.002 * H
            if cadarco:
                L = [rod([top(x, f.y - (0.062 + 0.019 * i) * H) for x in (-0.024, -0.012, 0, 0.012, 0.024)], 0.0038 * H, 5) for i in range(3)]
                n = max(0, int(cano / 0.026))
                for i in range(n):  # o cano: em X na frente
                    z0, z1 = f.z + (0.06 + 0.026 * i) * H, f.z + (0.078 + 0.026 * i) * H
                    fr = lambda x, z: self.sup(T, x, (z - self.hz) / H, 0.0025, (f.x, f.y + 0.008 * H))
                    L += [rod([fr(-0.5 * q, z0), fr(0, (z0 + z1) / 2), fr(0.5 * q, z1)], 0.0036 * H, 5) for q in (1, -1)]
                self.vc('cadarco' + side, merge(*L), cadarco, 'couro', wf)
            if boca:
                c = Vector((f.x, f.y + 0.006 * H, f.z + (0.055 + cano) * H))
                self.vc('boca' + side, rod([c + D(q / 20 * TAU) * (r_cano + 0.002) * H for q in range(21)], 0.0105 * H, 8, caps=False), boca, 'couro', wf)

    # ------------------------------------------------------------ PANO SOLTO: túnica, manto, saia, colete, poncho
    def solta(self, nome, cor, perfil, fim=None, vao=None, a0=0.0, a1=TAU, dobra=0.012, nd=11, rasga=0.0, dente=0.05, thick=0.009, n=84, m=20, mat='pano', wf=None, forte=1.1, barra=None, sobe=None, incl=0.0, seed=1, junto=None):
        """malha aberta em volta do corpo. perfil: [(z, rx, ry)] do ALTO para a barra; fim(a) = z da barra naquele ângulo;
        vao(z) = meia abertura na frente (rad); rasga = o quanto a barra é esfarrapada (H), em dentes de `dente` rad;
        sobe(a) = z do alto; junto = árvores: onde existe corpo por baixo, o pano assenta nele com esta folga (objs, off)"""
        H = self.H
        zt, zb = perfil[0][0], perfil[-1][0]
        kx = sorted((-z, x) for z, x, y in perfil)
        ky = sorted((-z, y) for z, x, y in perfil)
        rnd = random.Random(seed)
        sorte = [rnd.random() for _ in range(400)]

        def farrapo(a):
            if not rasga:
                return 0.0
            q = (a % TAU) / dente
            i, f = int(q), q % 1
            pico = 0.35 + 0.3 * sorte[i % 400]
            tri = f / pico if f < pico else (1 - f) / (1 - pico)
            return rasga * tri * (0.35 + sorte[(i * 7 + 3) % 400])
        rows = []
        for i in range(m + 1):
            t = i / m
            r = []
            for j in range(n + 1):
                u = j / n
                a = a0 + (a1 - a0) * u
                top = sobe(a) if sobe else zt
                end = (fim(a) if fim else zb) - farrapo(a)
                z = top + (end - top) * t
                if vao:
                    g = vao(z)
                    a = g + (TAU - 2 * g) * u
                x, y = lk(-z, kx), lk(-z, ky)
                k = t ** 1.25
                w = dobra * k * (math.sin(a * nd + 2.2 * n3((math.sin(a) * 2, math.cos(a) * 2, z * 2), 1.5)) + 0.5 * math.sin(a * nd * 2.3 + 1.3))
                d = D(a)
                if junto:
                    p = self.sup(junto[0], a, z, junto[1])
                    c = self.P(0, 0, z)
                    x = y = max((p - c).length / H, 0.02)
                r.append(self.P(d.x * (x + w), d.y * (y + w) + incl * k, z))
            rows.append(r)
        o = self.b.add(nome, shell_grid(rows, thick * H), self.m[mat], region='body', subdiv=0, weight_fn=wf or self.WS)
        self.pinta(o, cor, forte, 0.08, barra)
        return rows

    def rasgo(self, nome, T, a, z, larg, alt, eixo, pele, fio='#d8d2c4', wf=None, off=0.0035, seed=1):
        """buraco na calça: a pele aparecendo, de borda desfiada, com os fios atravessados"""
        H, rnd = self.H, random.Random(seed)
        g = []
        for i in range(7):
            v = i / 6 * 2 - 1
            w = math.sqrt(max(0.02, 1 - v * v)) * rnd.uniform(0.82, 1.12)
            g.append([self.sup(T, a + (j / 8 * 2 - 1) * larg / 2 * w, z - v * alt / 2, off, eixo) for j in range(9)])
        self.vc(nome, shell_grid(g, 0.003 * H), pele, 'couro', wf)
        fios = []
        for i in range(5):
            v = -0.7 + 0.35 * i + rnd.uniform(-0.08, 0.08)
            w = math.sqrt(1 - v * v) * 1.1
            fios.append(rod([self.sup(T, a + q * larg / 2 * w, z - v * alt / 2 + rnd.uniform(-0.003, 0.003), off + 0.004, eixo) for q in (-1, -0.5, 0, 0.5, 1)], 0.0026 * H, 4))
        for i in range(7):  # a franja solta de cima
            q = -0.8 + 1.6 * i / 6
            p0 = self.sup(T, a + q * larg / 2 * 0.9, z + alt / 2 * math.sqrt(1 - q * q * 0.8), off + 0.004, eixo)
            fios.append(cone(tuple(p0), tuple(p0 - UP * rnd.uniform(0.008, 0.02) * H), 0.0035 * H, 4))
        self.vc(nome + 'F', merge(*fios), fio, 'couro', wf)

    def mochila(self, nome, cor, tampa, z=0.36, w=0.24, h=0.3, d=0.11, debrum=None, frente=True, lados=True, alca=None, objs=None, rolo=None):
        """mochila de lona nas costas com tampa, bolso, fivelas e as duas alças passando nos ombros"""
        H, wf = self.H, self.WC
        T = objs or arvores(self.shirt)
        c = self.sup(T, math.pi, z, d / 2 + 0.008)
        a = math.pi
        G = lambda x, y, zz: c + Matrix.Rotation(a, 3, 'Z') @ Vector((x * H, y * H, zz * H))
        self.vc(nome, gira(self.bloco(w, d, h), a, c), cor, 'couro', wf, var=0.16, sub=1)
        self.vc(nome + 'T', gira(self.bloco(w * 1.06, d * 1.16, h * 0.3), a, c + UP * h * 0.41 * H), tampa, 'couro', wf, var=0.16, sub=1)
        if frente:
            self.vc(nome + 'B', gira(self.bloco(w * 0.68, d * 0.5, h * 0.42), a, G(0, -d * 0.58, -h * 0.2)), tampa, 'couro', wf, var=0.16)
        if lados:
            for q in (1, -1):
                self.vc(f'{nome}L{q}', gira(self.bloco(w * 0.26, d * 0.72, h * 0.45), a, G(q * w * 0.58, 0, -h * 0.2)), cor, 'couro', wf, var=0.16)
        db = debrum or tampa
        self.vc(nome + 'D', merge(*[rod([G(q * w * 0.27, -d * 0.6, h * 0.5), G(q * w * 0.27, -d * 0.66, h * 0.28), G(q * w * 0.27, -d * (0.88 if frente else 0.56), -h * 0.05), G(q * w * 0.27, -d * (0.86 if frente else 0.54), -h * 0.36)], 0.008 * H, 5) for q in (1, -1)]), db, 'couro', wf)
        self.vc(nome + 'F', merge(*[gira(self.bloco(0.026, 0.012, 0.022), a, G(q * w * 0.27, -d * (0.93 if frente else 0.62), -h * 0.02)) for q in (1, -1)]), '#b8a070', 'metal', wf)
        if rolo:
            e = [G(x, -0.01, h * 0.66) for x in (-w * 0.62, -w * 0.3, 0, w * 0.3, w * 0.62)]
            self.vc(nome + 'R', rod(e, 0.045 * H, 10), rolo, 'pano', wf, var=0.14)
            self.vc(nome + 'Ra', merge(*[rod([G(x, -0.01, h * 0.66) + (UP * math.cos(q / 10 * TAU) + Vector((0, math.sin(q / 10 * TAU), 0))) * 0.047 * H for q in range(11)], 0.006 * H, 5) for x in (-w * 0.38, w * 0.38)]), db, 'couro', wf)
        for q in (1, -1):
            ps = [G(-q * w * 0.3, d * 0.3, h * 0.42), self.P(q * 0.112, 0.045, 0.622), self.P(q * 0.112, -0.03, 0.622)] + [self.sup(T, q * x, zz, 0.012) for x, zz in ((0.72, 0.52), (0.86, 0.4), (1.25, 0.29), (1.9, 0.24))] + [G(-q * w * 0.42, d * 0.2, -h * 0.36)]
            self.fita(f'{nome}A{q}', ps, 0.0145, alca or db, wf=wf)
        return G

    # ------------------------------------------------------------ EQUIPAMENTO
    def bloco(self, w, d, h):
        """bolsa de couro: caixa de cantos redondos, mais gorda embaixo"""
        H, rows, n = self.H, [], 14
        for z, k in ((-0.5, 0.0), (-0.5, 0.82), (-0.44, 0.97), (-0.2, 1.03), (0.2, 1.0), (0.44, 0.95), (0.5, 0.82), (0.5, 0.0)):
            ring = []
            for i in range(n + 1):
                t = i / n * TAU
                x, y = math.sin(t), -math.cos(t)
                q = (abs(x) ** 5 + abs(y) ** 5) ** (-1 / 5)
                ring.append(Vector((x * q * w / 2 * k * H, y * q * d / 2 * k * H, z * h * H)))
            rows.append(ring)
        V, F, U = [], [], []
        for i, row in enumerate(rows):
            for j, q in enumerate(row):
                V.append(tuple(q)); U.append((j / n, i / 7))
        for i in range(7):
            for j in range(n):
                q = i * (n + 1) + j
                F.append((q, q + 1, q + n + 2, q + n + 1))
        return V, F, U

    def bolsa(self, nome, a, c, w, h, d, cor, tampa, debrum=None, cravo='#cf9c36', wf=None):
        """bolsa de couro com tampa, debrum, presilha e cravo; c = ponto onde o FUNDO dela encosta (no ângulo a)"""
        H, wf = self.H, wf or self.WT
        c = c + D(a) * d * 0.46 * H
        self.vc(nome, gira(self.bloco(w, d, h), a, c), cor, 'couro', wf, var=0.2)
        tp = c + UP * h * 0.26 * H
        self.vc(nome + 'T', gira(self.bloco(w * 1.08, d * 1.14, h * 0.52), a, tp), tampa, 'couro', wf, var=0.2)
        y, z0 = -d * 0.6 * H, -h * 0.26 * H
        if debrum:
            self.vc(nome + 'D', merge(gira(rod([Vector((x * w * 0.54 * H, y * (1 - 0.1 * abs(x)), z0 + 0.004 * H * abs(x))) for x in (-1, -0.6, 0, 0.6, 1)], 0.0038 * H, 5), a, tp),
                                      gira(box((0, y, z0 * 0.7), (0.016 * H, 0.007 * H, h * 0.42 * H)), a, tp)), debrum, 'couro', wf)
        if cravo:
            self.vc(nome + 'C', ellipsoid(tuple(tp + Matrix.Rotation(a, 3, 'Z') @ Vector((0, y - 0.004 * H, z0 * 0.9))), (0.0065 * H,) * 3, 8, 6), cravo, 'metal', wf)

    def placa(self, nome, T, a, z, larg, alt, gomos, couro, pad, wf, eixo=None, off=0.006, alcance=0.6, cravos=None):
        """proteção de couro com gomos acolchoados: a = centro (rad), z = centro (H), larg em rad, alt em H"""
        S = lambda u, v, o: self.sup(T, a + u * larg / 2, z + v * alt / 2, o, eixo, alcance)
        g = [[S(-1 + 2 * j / 6, 1 - 2 * i / 7, off) for j in range(7)] for i in range(8)]
        self.vc(nome, shell_grid(g, 0.009 * self.H), couro, 'couro', wf, var=0.18)
        P = []
        for k in range(gomos):
            v0 = 0.86 - 1.72 * k / gomos
            v1 = v0 - 1.72 / gomos * 0.93
            P.append(shell_grid([[S(-0.8 + 1.6 * j / 6, v0 + (v1 - v0) * i / 4, off + 0.005 + 0.015 * (math.sin(math.pi * i / 4) * math.sin(math.pi * (0.12 + 0.76 * j / 6))) ** 0.6) for j in range(7)] for i in range(5)], 0.004 * self.H))
        self.vc(nome + 'G', merge(*P), pad, 'couro', wf, var=0.15)
        if cravos:
            self.vc(nome + 'C', merge(*[ellipsoid(tuple(S(u, v, off + 0.008)), (0.006 * self.H,) * 3, 6, 5) for u, v in ((-0.92, 0.9), (0.92, 0.9), (-0.92, -0.9), (0.92, -0.9))]), cravos, 'metal', wf)

    def cinto(self, nome, z, larg, cor, objs=None, off=0.007, incl=0.0, wf=None):
        """faixa de couro em volta do quadril; incl = quanto cai para a esquerda dela"""
        T = objs or self.TC
        H = self.H
        rows = [[self.sup(T, q / 48 * TAU, z + dz + incl * math.sin(q / 48 * TAU), off + (0.004 if abs(dz) < larg * 0.3 else 0.0)) for q in range(49)] for dz in (larg / 2, larg * 0.28, -larg * 0.28, -larg / 2)]
        return self.vc(nome, shell_grid(rows, 0.007 * H), cor, 'couro', wf or self.WT)

    def fita(self, nome, pts, larg, cor, mat='couro', wf=None, n=30, fl=0.28, nf=None):
        """correia/alça: passa pelos pontos, deitada no corpo"""
        hz, H = self.hz, self.H
        nf = nf or (lambda p: Vector((p.x * 0.8, p.y * 1.5, max(0.0, p.z - hz - 0.54 * H) * 5)))
        return self.vc(nome, rod([catmull(pts, i / n) for i in range(n + 1)], larg * H, 6, flat=(nf, fl)), cor, mat, wf or self.WC)

    def trilho(self, T, az, n, off, eixo=None):
        """correia que segue a superfície: interpola (ângulo, altura) e encosta em cada ponto"""
        q = [catmull([Vector((a, z, 0)) for a, z in az], i / n) for i in range(n + 1)]
        return [self.sup(T, v.x, v.y, off, eixo) for v in q]

    def disco(self, c, n, r, prof, seg=28, esp=0.0025):
        """anéis de um perfil [(raio, avanço em H)] em volta do eixo n: lente, filtro, botão, tampa"""
        n = Vector(n).normalized()
        u = n.cross(UP).normalized()
        v = u.cross(n)
        return shell_grid([[c + (u * math.cos(a) + v * math.sin(a)) * rr * r + n * av * self.H for a in [q / seg * TAU for q in range(seg + 1)]] for rr, av in prof], esp * self.H)

    def desfia(self, pts, r, comp, abre=0.008, seed=3, sobe=False, fora=None):
        """fios soltos ao longo de uma barra: pts = a barra (quanto mais pontos, mais fios)"""
        H, rnd, out = self.H, random.Random(seed), []
        for p in pts:
            d = (Vector((p.x, p.y, 0)) if fora is None else Vector((p.x - fora[0], p.y - fora[1], 0))).normalized()
            L = rnd.uniform(comp * 0.3, comp) * H * (1 if sobe else -1)
            out.append(cone(tuple(p - UP * L * 0.15), tuple(p + d * rnd.uniform(-0.002, abre) * H + UP * L + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)) * 0.006 * H), r * H, 4))
        return merge(*out)

    def costura(self, pts, r=0.0022, passo=2):
        """pesponto: tracinhos ao longo do caminho"""
        return merge(*[rod([pts[i], pts[i + 1]], r * self.H, 4) for i in range(0, len(pts) - 1, passo)])

    def corda(self, pts, R, passo=0.045, fios=3, fecha=False, seg=6):
        """corda torcida: devolve os fios (um `part` por fio, para pintar em tons alternados). pts: caminho (Vectors, m); R e passo em H"""
        H = self.H
        L = [0.0]
        for a, c in zip(pts, pts[1:]):
            L.append(L[-1] + (c - a).length)
        n = max(12, int(L[-1] / (passo * H) * 7))
        def em(s):
            i = next((k for k in range(1, len(L)) if L[k] >= s), len(L) - 1)
            return pts[i - 1].lerp(pts[i], (s - L[i - 1]) / max(1e-9, L[i] - L[i - 1]))
        Q = [em(L[-1] * i / n) for i in range(n + 1)]
        T = [(Q[min(n, i + 1)] - Q[max(0, i - 1)]).normalized() for i in range(n + 1)]
        N = [T[0].orthogonal().normalized()]
        for t in T[1:]:
            v = N[-1] - t * N[-1].dot(t)
            N.append(v.normalized())
        voltas = max(1, round(L[-1] / (passo * H))) if fecha else L[-1] / (passo * H)
        out = []
        for f in range(fios):
            w = [f / fios * TAU + i / n * voltas * TAU for i in range(n + 1)]
            out.append(rod([Q[i] + (N[i] * math.cos(w[i]) + T[i].cross(N[i]) * math.sin(w[i])) * R * 0.5 * H for i in range(n + 1)], R * 0.62 * H, seg, caps=not fecha))
        return out

    def solda(self, o):
        """fecha a EMENDA de uma casca que dá a volta (shell_grid com a primeira e a última coluna iguais): junta os vértices e tira
        a parede de dentro, senão aparece um risco claro nas costas"""
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=3e-4 * self.H)
        dentro = [f for f in bm.faces if sum(len(e.link_faces) > 2 for e in f.edges) >= 2]
        bmesh.ops.delete(bm, geom=dentro, context='FACES')
        bm.to_mesh(o.data); bm.free()
        return o

    def fatia(self, o, co, no):
        """corta a peça por um PLANO (borda reta) e joga fora o lado para onde `no` aponta"""
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=co, plane_no=no, clear_outer=True)
        bm.to_mesh(o.data); bm.free()

    def uv_braco(self, o, side):
        """UV em volta do braço (a malha de barro não tem): u dá a volta, v desce do ombro ao punho — para mangas ESTAMPADAS"""
        H, sk = self.H, self.sk
        s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
        uv = (o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')).data

        def ponto(p):
            c = s.lerp(e, max(0.0, (s.z - p.z) / (s.z - e.z))) if p.z > e.z else e.lerp(h, (e.z - p.z) / (e.z - h.z))
            return math.atan2(p.x - c.x, -(p.y - c.y)) / TAU, (s.z - p.z) / (s.z - h.z)
        for f in o.data.polygons:
            q = [ponto(o.data.vertices[o.data.loops[i].vertex_index].co) for i in f.loop_indices]
            u0 = q[0][0]
            for i, (u, v) in zip(f.loop_indices, q):
                uv[i].uv = (u + round(u0 - u), 1 - v)

    def fralda(self, nome, cor, borda, fim, topo=0.12, off=0.0, thick=0.006, n=96, folga=0.006, forte=1.3, wf=None):
        """a BARRA da camisa por fora da calça: cai reta do quadril, sem colar na virilha. fim(a) = z da barra; borda = cor do pesponto"""
        H = self.H
        T = arvores(self.quadril, self.shirt, *self.calcas.values())
        A = [math.pi + i / n * TAU for i in range(n + 1)]
        rmax = [max((self.sup(T, a, zz, 0.0) - self.P(0, 0, zz)).length for zz in (0.08, 0.04, 0.0, -0.02)) for a in A]

        T1 = arvores(self.shirt)

        def q(i, z, o_):
            a = A[i]
            k = smoothstep(topo, topo * 0.35, z)  # em cima ela sai da própria camisa, sem degrau na cintura
            r0 = (self.sup(T1, a, z, 0.0) - self.P(0, 0, z)).length if k < 1 else 0.0
            return self.P(0, 0, z) + D(a) * (r0 * (1 - k) + rmax[i] * k + (o_ + off + folga * math.sin(a * 6 + 1.3) * smoothstep(0.05, -0.08, z)) * H)
        rows = []
        for t, o_ in ((0.0, -0.004), (0.18, 0.004), (0.4, 0.008), (0.62, 0.01), (0.82, 0.01), (0.97, 0.009), (1.0, 0.0)):
            rows.append([q(i, topo + (fim(A[i]) - topo) * t, o_) for i in range(n + 1)])
        o = self.vc(nome, shell_grid(rows, thick * H), cor, 'pano', wf or self.WT, forte=forte)
        self.solda(o); self.pinta(o, cor, forte)
        if borda:
            self.vc(nome + 'P', rod([q(i, fim(A[i]) + 0.012, 0.0115) for i in range(n + 1)], 0.0024 * H, 4, caps=False), borda, 'pano', wf or self.WT)
        return q

    def sag(self, lat, phi, off):
        """ponto na cabeça por arco SAGITAL (cabelo penteado para trás): lat = lado (graus), phi = 0 na frente, 90 no alto, 180 atrás"""
        l, f = lat * D2R, phi * D2R
        return self.at(Vector((math.sin(l), -math.cos(l) * math.cos(f), math.cos(l) * math.sin(f))), off)

    # ------------------------------------------------------------ VINCOS: a segunda camada de dobras (finas), por cima das ondas largas
    vinco = 0.0  # ligar com C.vinco = 1 antes de manga()/calca(); os personagens antigos ficam como estavam

    def fio(self, ao_longo, a, per=0.06, fase=0.0, falha=0.0):
        """perfil 0..1 de um vinco: linhas a cada `per` (H) ao longo do eixo, tortas e interrompidas (nunca um anel perfeito)"""
        q = (math.sin(a) * 1.3, math.cos(a) * 1.3)
        w = ao_longo + 0.55 * per * n3((q[0] * 1.6, q[1] * 1.6, ao_longo * 3 + fase), 1.0) + 0.45 * per * math.sin(a * 2 + fase)
        m = smoothstep(-0.12 + falha, 0.3 + falha, n3((q[0] * 1.1 + 5, q[1] * 1.1 + fase, ao_longo / per * 0.42), 1.0))
        return (ridge(w / per * TAU, 3) - 0.3) * (0.18 + 0.82 * m)

    def amassa(self, o, cor=None, amp=0.0075, per=0.062, puxa=0.4, fase=0.0, forte=1.3, zona=None, cuts=1, eixo=None):
        """vincos numa peça pronta (camisa, casaco): afina a malha e puxa as dobras em diagonal, dos lados para o meio.
        zona(x, z, a) = onde eles aparecem (0..1); eixo = centro (x, y) em metros, para manga ou perna"""
        import bmesh
        H, hz = self.H, self.hz
        if cuts:
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True, smooth=0.6)
            bm.to_mesh(o.data); bm.free()
            for f in o.data.polygons:
                f.use_smooth = True
        cx, cy = eixo or (0.0, 0.0)

        def f(p):
            x, z, a = (p.x - cx) / H, (p.z - hz) / H, math.atan2(p.x - cx, -(p.y - cy))
            k = zona(x, z, a) if zona else 1.0
            return amp * H * k * self.fio(z + puxa * abs(x) * math.sin(z * 8 + 0.8 + fase), a, per, fase) if k > 0.01 else 0.0
        relief(o, f)
        if cor:
            self.pinta(o, cor, forte)
        bpy.context.view_layer.update()

    def anel_osso(self, nome, side, t, r, larg, cor, osso='arm', mat='couro', fl=0.4, incl=0.0, objs=None, n=22):
        """tira em volta do braço (t 0..1 ombro→punho) ou da perna (t 0..1 quadril→tornozelo)"""
        sk, H = self.sk, self.H
        a, b_, c = (('s', 'e', 'hand') if osso == 'arm' else ('l', 'k', 'foot'))
        a, b_, c = sk[a + side], sk[b_ + side], sk[c + side]
        q = a.lerp(b_, t * 2) if t <= 0.5 else b_.lerp(c, t * 2 - 1)
        wf = lambda p, g=osso + side: auto_weights(sk, p, g)
        if objs:
            pts = [self.sup(objs, i / n * TAU, (q.z - self.hz) / H + incl * math.sin(i / n * TAU), r, (q.x, q.y)) for i in range(n + 1)]
        else:
            pts = [q + D(i / n * TAU) * r * H + UP * incl * H * math.sin(i / n * TAU) for i in range(n + 1)]
        return self.vc(nome, rod(pts, larg * H, 6, caps=False, flat=(outward((q.x, q.y)), fl)), cor, mat, wf)

    def mecha(self, a, zf, r, onda=0.0, fase=0.0, off=0.036, rx=0.142, ry=0.146, el=28, t0=0.15, da=0.0, tip=0.05, seg=6, fl=0.45, m=16, topo=0.0, nos=0.0):
        """mecha COMPRIDA: sai da risca, assenta na cabeça no azimute a e cai até a altura zf (H, relativa ao centro da
        cabeça); onda = quanto ela serpenteia; da = desvio do azimute na ponta"""
        H, hc = self.H, Vector(self.hc)
        P0 = [self.from_part(a, el, t0, off + topo), self.from_part(a, el, 0.6, off + 0.012 + topo), self.on(a, el - 6, off + 0.008), self.on(a, -8, off)]
        q, d = P0[-1], self.dir(a + da, 0)
        fim = Vector((hc.x + d.x * rx * H, hc.y + d.y * ry * H, hc.z + zf * H))
        P0 += [q.lerp(fim, 0.35), q.lerp(fim, 0.7), fim]
        out, side = [], Vector((-math.cos(a * D2R), -math.sin(a * D2R), 0))
        for i in range(m + 1):
            t = i / m
            p = catmull(P0, t)
            if onda:
                w = onda * H * smoothstep(0.15, 0.6, t)
                p = p + side * w * math.sin(t * 11 + fase) + self.dir(a, 0) * w * 0.7 * math.sin(t * 9 + fase * 1.7)
            out.append(p)
        rs = [lk(i / m, [(0, r * 0.45), (0.25, r), (0.78, r * 0.82), (1, r * tip)]) * H * (1 + nos * (1 if i % 2 else -1)) for i in range(m + 1)]
        return rod(out, rs, seg, flat=(self.fan, fl))

    def pele(self, nome, path, r, cor, wf=None, n=None, fora=None, comp=1.35, seed=5, cai=0.45, mat='pano', region='body'):
        """PELO de animal: um miolo irregular com tufos pontudos virados para fora"""
        H, rnd = self.H, random.Random(seed)
        path = [Vector(p) for p in path]
        L = sum((q - p).length for p, q in zip(path, path[1:]))
        n = n or max(6, int(L / (r * H * 0.62)))
        ps = [rod([catmull(path, i / n) for i in range(n + 1)], [r * H * rnd.uniform(0.72, 0.95) for _ in range(n + 1)], 7)]
        for i in range(n):
            c, t = catmull(path, (i + 0.5) / n), (catmull(path, (i + 1) / n) - catmull(path, i / n)).normalized()
            o = fora(c).normalized() if fora else t.orthogonal()
            sd = t.cross(o).normalized()
            for k in range(5):
                g = (k - 2) * 0.72 + rnd.uniform(-0.25, 0.25)
                d = (o * math.cos(g) + sd * math.sin(g) + t * rnd.uniform(-0.45, 0.45) - UP * cai).normalized()
                ps.append(cone(tuple(c + d * r * 0.45 * H), tuple(c + d * r * H * comp * rnd.uniform(0.95, 1.35)), r * H * rnd.uniform(0.42, 0.56), 5))
        o_ = self.b.add(nome, merge(*ps), self.m[mat], region=region, subdiv=0, weight_fn=wf)
        c1 = lin(cor)
        self.pinta(o_, lambda p: c1 * (0.8 + 0.3 * n3(p, 40 / H)), 0.8, 0.12)
        return o_

    def gola(self, nome, cor, borda, prof, a0=0.52, thick=0.01, wf=None, n=36):
        """gola dobrada: prof = [(z, meia largura, meia profundidade, quanto a frente desce)], de dentro para fora"""
        H, hz = self.H, self.hz
        rows = [[Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + (z - c * max(0, math.cos(a))) * H)) for a in [a0 + (TAU - 2 * a0) * i / n for i in range(n + 1)]] for z, rx, ry, c in prof]
        self.vc(nome, shell_grid(rows, thick * H), cor, 'pano', wf or self.WT, sub=1)
        if borda:
            self.vc(nome + 'B', rod(rows[-1], 0.0055 * H, 6), borda, 'pano', wf or self.WT)
        return rows

    def dread(self, path, r, m=14, seg=6, tip=0.7, nos=0.16):
        """mecha enrolada (dread/trança): a corda com os nós"""
        P = [Vector(p) for p in path]
        return rod([catmull(P, i / m) for i in range(m + 1)], [r * self.H * (1 + nos * (1 if i % 2 else -1)) * (1 - (1 - tip) * (i / m) ** 2) * (0.6 if i == m else 1) for i in range(m + 1)], seg)

    def cabelo(self, mechas, cor, nome='cabelo', raiz=None, forte=1.0):
        """junta as mechas e pinta: raiz escura (perto do couro) → ponta na cor"""
        o = self.b.add(nome, merge(*mechas), self.m['pelo'], region='head', subdiv=0)
        hc, H = Vector(self.hc), self.H
        if raiz:
            c0, c1 = lin(raiz), lin(cor)
            self.pinta(o, lambda p: c0.lerp(c1, smoothstep(0.145 * H, 0.2 * H, (p - hc).length)), forte)
        else:
            self.pinta(o, cor, forte)
        return o

    def barba(self, cor, comp=0.03, vol=0.012, lat=92, bigode=None, tons=None, nome='barba', r=0.0125, passo=7, topo=None, ponta=0.0):
        """BARBA de mechas curtas que seguem a mandíbula: uma base rente e três fileiras penteadas para baixo.
        comp = o quanto cai do queixo (H); lat = até que azimute sobe a costeleta; tons(a) = cor por mecha; ponta = afina no meio"""
        topo = topo or (lambda a: lk(a, [(0, -34), (15, -33), (23, -24), (42, -17), (64, -9), (84, 2), (100, 14)]))
        baixo = lambda a: lk(a, [(0, -60), (40, -56), (70, -44), (100, -22)])
        g = []
        for i in range(7):
            v = i / 6
            g.append([self.on(a, topo(abs(a)) + (baixo(abs(a)) - topo(abs(a))) * v, 0.003 + vol * math.sin(math.pi * min(1, 0.12 + v * 0.8))) for a in range(-lat, lat + 1, 6)])
        o = self.b.add(nome + 'Base', shell_grid(g, 0.004 * self.H), self.m['pelo'], region='head', subdiv=1)
        self.pinta(o, cor, 0.6, 0.12)
        fios, cores = [], []
        for v0, k in ((0.02, 0.45), (0.3, 0.7), (0.62, 1.0)):
            a = -lat
            while a <= lat:
                q = a + random.uniform(-2, 2)
                t, b_ = topo(abs(q)), baixo(abs(q))
                e0, e1 = t + (b_ - t) * v0, t + (b_ - t) * min(1, v0 + 0.36)
                fr = max(0.0, math.cos(q * D2R))
                p0, p1 = self.on(q, e0, 0.006), self.on(q * 0.985, e1, 0.008 + vol)
                fim = p1 - UP * (0.012 + comp * k * (0.25 + 0.75 * fr) + ponta * k * max(0.0, 1 - abs(q) / 32)) * self.H * random.uniform(0.7, 1.15) + Vector((-math.sin(q * D2R) * 0.012 * self.H * k * (1 + ponta * 14), 0, 0))
                part = self.lock([p0, p1, fim], r * random.uniform(0.85, 1.15), 5, 0.6, r0=0.55, m=6, tip=0.1)
                fios.append(part); cores.extend([tons(q) if tons else cor] * len(part[0]))
                a += passo
        if bigode:
            for q in (1, -1):
                for e0, a1, e1, w in ((-18.5, 24, -31, 0.0105), (-21, 27, -38, 0.0105), (-23.5, 17, -28, 0.009)):
                    part = self.lock([self.on(q * 1.5, e0, 0.011), self.on(q * a1 * 0.5, e0 - 1.5, 0.016), self.on(q * a1 * 0.9, (e0 + e1) / 2 - 1, 0.013), self.on(q * a1, e1, 0.009)], w, 6, 0.6, r0=0.8, m=8, tip=0.15)
                    fios.append(part); cores.extend([bigode] * len(part[0]))
        o = self.b.add(nome, merge(*fios), self.m['pelo'], region='head', subdiv=0)
        self.pinta(o, cor, 0.8, 0.1)
        ca = o.data.color_attributes['Col'].data
        if len(ca) == len(cores):  # a cor de cada mecha
            c0 = lin(cor)
            for i, c in enumerate(cores):
                c1 = lin(c)
                ca[i].color = tuple(ca[i].color[j] * c1[j] / max(c0[j], 1e-4) for j in range(3)) + (1,)
        return o

    def decote(self, abre, z0=0.42, z1=0.6, off=0.0025, objs=None):
        """a pele do peito no V da gola: placa com o MATERIAL de pele (pintada na roupa ela fica alaranjada). abre(z) = meia abertura (rad)"""
        T = objs or arvores(self.shirt)
        g = [[self.sup(T, u / 5 * abre(z), z, off) for u in range(-5, 6)] for z in [z1 + (z0 - z1) * i / 10 for i in range(11)]]
        self.b.add('decote', shell_grid(g, 0.003 * self.H), self.m['skin'], region='body', subdiv=0, weight_fn=self.WC)

    def calota(self, low, cor, vol=0.03):
        self.cap(low, self.m['pelo'], vol)
        self.pinta(self.part('hair_cap'), cor, 1.2)

    def enxuga(self, nome, alvo):
        """reduz os triângulos de uma peça lisa demais para o que mostra (mantém peso, cor e UV)"""
        o = self.part(nome)
        n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n > alvo:
            arm = [q for q in o.modifiers if q.type == 'ARMATURE']
            for q in arm:
                o.modifiers.remove(q)
            q = o.modifiers.new('dec', 'DECIMATE')
            q.ratio = alvo / n
            apply_modifiers(o)
            o.modifiers.new('Armature', 'ARMATURE').object = self.b.arm

    def fim(self, out, alvos=None):
        for n, a in {'hair_cap': 5200, 'coat': 5600, 'shirt': 4200, 'handL': 2600, 'handR': 2600, **(alvos or {})}.items():
            if any(o.name == n for o in self.b.parts):
                self.enxuga(n, a)
        for o in sorted(self.b.parts, key=lambda o: -len(o.data.polygons))[:14]:
            print('PEÇA', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
        self.b.export(out)
        print('EXPORTADO', out, 'tris', sum(len(p.vertices) - 2 for o in self.b.parts for p in o.data.polygons), 'partes', len(self.b.parts))
