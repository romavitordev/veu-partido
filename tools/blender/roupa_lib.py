"""
ROUPA: o padrão dos personagens refeitos DO ZERO na v7.24 (Balu, Aghata, Kaiser, Kian, Tristan, Beatrice, Remus, Cascadia, Magistrada).
Tira do Nando e das Espiãs o que fazia a diferença e deixa pronto para os outros:
  · a calça é UMA peça (sem emenda no quadril), com cós, passadores, bolsos, braguilha, vinco e a barra costurada;
  · as dobras são DESENHADAS (pregas): cada uma tem começo, fim, um lado fundo e um lado que sobe, como o traço das artes; nada de ruído;
  · o colarinho fica em pé na nuca e abre em duas pontas; a manga dobrada tem a faixa grossa e os dois lábios.
Medidas em H; ângulo 0 = frente, + = esquerda do personagem; z a partir do quadril.
"""
from corpo_lib import *

def elos(path, link, r, lados=6, seg=4):
    """corrente leve: cada elo é um anel de 6 pontos com 4 lados (a do corpo_lib gastava 3 vezes mais triângulos)"""
    pts = [Vector(q) for q in path]
    lens = [(b_ - a_).length for a_, b_ in zip(pts, pts[1:])]
    n = max(2, int(sum(lens) / (link * 0.78)))
    acc = [0.0]
    for l_ in lens:
        acc.append(acc[-1] + l_)

    def at(d):
        for i, l_ in enumerate(lens):
            if d <= acc[i + 1] or i == len(lens) - 1:
                return pts[i].lerp(pts[i + 1], (d - acc[i]) / max(l_, 1e-9))
    Q, out = [at(acc[-1] * i / n) for i in range(n + 1)], []
    for i, (p, q) in enumerate(zip(Q, Q[1:])):
        c, t = (p + q) / 2, (q - p).normalized()
        nrm = t.orthogonal().normalized()
        if i % 2:
            nrm = t.cross(nrm).normalized()
        out.append(rod([c + t * math.cos(k / lados * TAU) * link * 0.58 + nrm * math.sin(k / lados * TAU) * link * 0.34 for k in range(lados + 1)], r, seg, caps=False))
    return merge(*out)


RI = lambda a: math.atan2(math.sin(a), math.cos(a))


from lib import bare_foot_part


class Traje(Corpo):
    def raio(self, T, a, z, dflt=0.12):
        """o raio (H) da roupa no ângulo a e na altura z"""
        c = self.P(0, 0, z)
        hs = [h[0] for h in (t.ray_cast(c + D(a) * self.H, -D(a)) for t in T) if h[0] is not None]
        return max((h - c).dot(D(a)) for h in hs) / self.H if hs else dflt

    # ------------------------------------------------------------ DOBRAS desenhadas
    def pregas(self, o, tracos, cor=None, eixo=None, forte=1.3, k=1.0, cuts=0, coord=None):
        """tracos = [([(ângulo, z), …], largura, fundura)]; eixo = centro (x, y) em metros (manga, perna)"""
        H, hz, (cx, cy) = self.H, self.hz, eixo or (0.0, 0.0)
        if cuts:
            import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True, smooth=0.6)
            bm.to_mesh(o.data); bm.free()
            for f in o.data.polygons:
                f.use_smooth = True
        N, S_ = 10, []
        for pts, w, d in tracos:
            Q = [catmull([Vector((a, z, 0)) for a, z in pts], i / N) for i in range(N + 1)]
            S_.append((Q, w, d * k, min(q.y for q in Q) - 3 * w, max(q.y for q in Q) + 3 * w))

        def f(p):
            if coord:
                q = coord(p)
                if q is None:
                    return 0.0
                a, r, z = q
            else:
                x, y, z = p.x - cx, p.y - cy, (p.z - hz) / H
                a, r = math.atan2(x, -y), math.hypot(x, y) / H
            tot = 0.0
            for Q, w, d, z0, z1 in S_:
                if not z0 < z < z1:
                    continue
                best, bt, bs = 1e9, 0, 1
                U = [(RI(q.x - a) * r, q.y - z) for q in Q]
                for i in range(N):
                    (ax, ay), (bx, by) = U[i], U[i + 1]
                    if abs(bx - ax) > 0.3:
                        continue
                    dx, dy = bx - ax, by - ay
                    L = dx * dx + dy * dy + 1e-12
                    t = max(0.0, min(1.0, -(ax * dx + ay * dy) / L))
                    qx, qy = ax + dx * t, ay + dy * t
                    dd = qx * qx + qy * qy
                    if dd < best:
                        best, bt, bs = dd, (i + t) / N, (1 if dx * qy - dy * qx > 0 else -1)
                s = math.sqrt(best) / w * bs
                if abs(s) < 3.5:
                    tot += d * max(0.0, math.sin(math.pi * min(1, max(0, bt)))) ** 0.55 * (0.8 * math.exp(-((s - 1.25) / 0.85) ** 2) - math.exp(-s * s * 1.3))
            return tot * H
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
        mv = []
        for v in bm.verts:  # frente e verso do pano andam JUNTOS (senão o fundo da dobra atravessa o forro)
            d = f(v.co)
            if d:
                x, y = v.co.x - cx, v.co.y - cy
                mv.append((v, v.co + v.normal * d * (1 if v.normal.x * x + v.normal.y * y >= 0 else -1)))
        for v, q in mv:
            v.co = q
        bm.to_mesh(o.data); bm.free()
        if cor:
            self.pinta(o, cor, forte)
        bpy.context.view_layer.update()
        return o

    def pregas_perna(self, tracos, cor=None, o=None, lados='LR', k=1.0, forte=1.2):
        """dobras da calça: (ângulo, t) com t 0 = quadril, 0.5 = joelho, 1 = tornozelo; o ângulo + é sempre para FORA (vale para os dois lados)"""
        H, sk, o = self.H, self.sk, o or self.quadril
        for side in lados:
            s = 1 if side == 'L' else -1
            l, kn, f = sk['l' + side], sk['k' + side], sk['foot' + side]
            zt = lambda t: ((l.z + (kn.z - l.z) * t * 2 if t <= 0.5 else kn.z + (f.z - kn.z) * (t * 2 - 1)) - self.hz) / H

            def coord(p):
                if p.x * s < 0.002 * H or p.z > l.z + 0.05 * H:
                    return None
                c = l.lerp(kn, (l.z - p.z) / (l.z - kn.z)) if p.z > kn.z else kn.lerp(f, (kn.z - p.z) / (kn.z - f.z))
                return math.atan2(p.x - c.x, -(p.y - c.y)), math.hypot(p.x - c.x, p.y - c.y) / H, (p.z - self.hz) / H
            self.pregas(o, [([(a * s, zt(t)) for a, t in pts], w, d) for pts, w, d in tracos], k=k, coord=coord)
        if cor:
            self.pinta(o, cor, forte, 0.05)
        self.TJ = arvores(o)

    # as dobras que toda calça justa faz: o leque da virilha, as do joelho (frente e atrás) e as que empilham no tornozelo
    CALCA = [([(-1.2, 0.05), (-0.2, 0.1), (0.7, 0.11)], 0.012, 0.011), ([(-1.25, 0.1), (-0.3, 0.17), (0.6, 0.2)], 0.012, 0.01), ([(1.5, 0.2), (0.6, 0.29), (-0.4, 0.33)], 0.013, 0.008),
             ([(-1.5, 0.43), (-0.5, 0.455), (0.6, 0.44)], 0.011, 0.012), ([(1.6, 0.5), (0.6, 0.545), (-0.5, 0.535)], 0.011, 0.012), ([(-1.6, 0.57), (-0.6, 0.605), (0.4, 0.6)], 0.011, 0.01),
             ([(1.9, 0.44), (2.7, 0.48), (3.9, 0.45)], 0.012, 0.013), ([(2.1, 0.53), (3.1, 0.55), (4.2, 0.51)], 0.012, 0.013),
             ([(1.7, 0.76), (0.6, 0.8), (-0.6, 0.775)], 0.01, 0.011), ([(-1.5, 0.83), (-0.3, 0.86), (0.9, 0.84)], 0.01, 0.012), ([(1.6, 0.89), (0.5, 0.915), (-0.7, 0.9)], 0.009, 0.011), ([(2.0, 0.82), (3.0, 0.86), (4.0, 0.83)], 0.01, 0.011)]

    # ------------------------------------------------------------ CALÇA inteiriça
    def jeans(self, cor, cd, r=(0.094, 0.086, 0.0735, 0.071, 0.068), quadril=(0.17, 0.131, 0.105), bum=0.08, gancho=0.055, fim=0.9, dobras=1.0, target=5600, forte=1.1,
              cos=(-0.012, 0.058), bolsos=True, tras=True, vinco=True, braguilha=True, barra=True, passadores=True, abre=0.004, mat='pano', tracos=True):
        """r = raios (alto da coxa, meio, joelho, canela, barra); cos = (z0, z1) do cós ou None quando a blusa cobre"""
        H, sk, hz, wt = self.H, self.sk, self.hz, self.WT
        J = Clay(0.035)
        J.ell((0, 0.004 * H, hz - 0.018 * H), [q * H for q in quadril])
        J.ell((0, -0.004 * H, hz - 0.1 * H), (0.075 * H, 0.1 * H, gancho * H))
        for s_, side in ((1, 'L'), (-1, 'R')):
            l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
            J.ell((s_ * 0.066 * H, 0.05 * H, hz - 0.085 * H), (0.082 * H, bum * H, 0.078 * H))
            J.chain([Vector((l.x + s_ * abre * H, 0.0, hz - 0.06 * H)), l.lerp(k, 0.5) + Vector((s_ * abre * H, 0, 0)), k, k.lerp(f, 0.45), k.lerp(f, fim)], [q * H for q in r], k=0.02)

        def rug(p):  # puxa da virilha, amassa atrás do joelho e empilha em cima da barra
            z, kz, x = p.z / H, sk['kL'].z / H, abs(p.x) / H
            d = 0.006 * (ridge(z * 15 + x * 9 + n3(p, 8) * 1.6, 2) - 0.4) * (0.3 + math.exp(-((z - kz) / 0.075) ** 2) + 0.9 * math.exp(-((z - 0.2) / 0.07) ** 2))
            d += 0.005 * (ridge((z - hz / H) * 16 + (x - 0.05) * 20, 2) - 0.4) * math.exp(-((z - hz / H + 0.11) / 0.05) ** 2) * (1 if p.y < 0 else 0.5)
            return d * H * dobras * 0.45
        o = self.quadril = self.b.add('calca', J.mesh(res=0.0085, smooth=2, target=target, disp=rug), self.m[mat], region='body', subdiv=0, weight_fn=lambda p: body_weights(sk, p))
        self.calcas = {'L': o, 'R': o}
        self.pinta(o, cor, forte, 0.05)
        self.barraT = fim
        if tracos:
            self.pregas_perna(self.CALCA if tracos is True else tracos, cor, k=dobras, forte=forte)
        for side in 'LR':
            if any(x.name == 'leg' + side for x in self.b.parts):
                z1 = sk['k' + side].lerp(sk['foot' + side], fim).z
                self.corta(self.part('leg' + side), lambda c: c.z > z1 + 0.012 * H)
        bpy.context.view_layer.update()
        T = self.TJ = arvores(o)
        c0 = cor if isinstance(cor, str) else '#%02x%02x%02x' % (90, 90, 90)
        if cos:
            Tv = arvores(o, self.shirt)
            z0, z1 = cos
            self.solda(self.vc('cos', shell_grid([self.volta(Tv, z, off, (z0, z1)) for z, off in ((z0, 0.002), (z0 + 0.012, 0.004), (z1 - 0.012, 0.005), (z1, 0.003))], 0.006 * H), c0, mat, wt, var=0.05))
            self.vc('cosF', rod(self.volta(Tv, z0 + 0.002, 0.0045, (z0, z1)), 0.0028 * H, 4, caps=False), cd, mat, wt)
        W = self.WS
        if bolsos:
            self.vc('bolsos', merge(*[rod([self.sup(T, s_ * a, z, 0.003) for a, z in ((0.42, -0.006), (0.47, -0.04), (0.62, -0.068), (0.92, -0.082))], 0.0032 * H, 5) for s_ in (1, -1)]), cd, mat, W)
        if braguilha:
            self.vc('braguilha', merge(rod([self.sup(T, 0.0, z, 0.003) for z in (0.0, -0.03, -0.06, -0.088)], 0.0032 * H, 5), rod([self.sup(T, a, z, 0.003) for a, z in ((0.17, 0.0), (0.17, -0.03), (0.14, -0.055), (0.03, -0.074))], 0.002 * H, 4)), cd, mat, W)
        if tras:
            for s_ in (1, -1):
                q = [(0.035, -0.045), (0.112, -0.045), (0.112, -0.112), (0.073, -0.128), (0.035, -0.112), (0.035, -0.045)]
                Q = []
                for (x0, zz0), (x1, zz1) in zip(q, q[1:]):
                    Q += [self.front(s_ * (x0 + (x1 - x0) * k / 3), zz0 + (zz1 - zz0) * k / 3, 0.003, [o], back=True) for k in range(3)]
                self.vc(f'bolsoTras{s_}', rod(Q + [Q[0]], 0.003 * H, 5, caps=False), cd, mat, W)
        for side in 'LR':
            if barra:
                self.vc('barraFio' + side, merge(rod(self.anel(side, 0.5 + fim / 2 - 0.004, 0.002), 0.0046 * H, 5, caps=False), rod(self.anel(side, 0.5 + fim / 2 - 0.026, 0.002), 0.0022 * H, 4, caps=False)), cd, mat, lambda p, g='leg' + side: auto_weights(sk, p, g))
            if vinco:  # a costura de fora, do bolso à barra
                s_ = 1 if side == 'L' else -1
                self.vc('vinco' + side, rod([self.perna(side, t, s_ * 1.72, 0.0012) for t in [0.12 + (0.5 + fim / 2 - 0.13) * i / 16 for i in range(17)]], 0.0026 * H, 4), cd, mat, lambda p, g='leg' + side: auto_weights(sk, p, g))
        return o

    def eixo_perna(self, side, t):
        l, k, f = self.sk['l' + side], self.sk['k' + side], self.sk['foot' + side]
        return l.lerp(k, t * 2) if t <= 0.5 else k.lerp(f, t * 2 - 1)

    def perna(self, side, t, a, off=0.0, T=None):
        """ponto na perna: t 0 = quadril, 0.5 = joelho, 1 = tornozelo; a = ângulo (não atravessa para a outra perna)"""
        c, d, H = self.eixo_perna(side, t), D(a), self.H
        q = (T or self.TJ)
        lim = (0.3 * H if d.x * c.x > 0 else abs(c.x) / max(0.2, abs(d.x)) * 0.98)
        hs = [h[0] for h in (tr.ray_cast(c + d * min(0.3 * H, lim), -d) for tr in q) if h[0] is not None]
        return c + d * ((max((h - c).dot(d) for h in hs) if hs else 0.062 * H) + off * H)

    def anel(self, side, t, off, n=26, inc=0.0, T=None):
        s = 1 if side == 'L' else -1
        return [self.perna(side, t + inc * math.sin(q / n * TAU) * s, q / n * TAU, off, T) for q in range(n + 1)]

    def volta(self, T, z, off, faixa=None, n=60):
        """anel em volta do tronco; faixa = (z0, z1): usa o maior raio da faixa, para o cós ficar em pé"""
        zs = [faixa[0] + (faixa[1] - faixa[0]) * i / 3 for i in range(4)] if faixa else [z]
        return [self.P(0, 0, z) + D(i / n * TAU) * (max(self.raio(T, i / n * TAU, zz) for zz in zs) + off) * self.H for i in range(n + 1)]

    def correia(self, nome, z, larg, cor, T, off=0.008, incl=0.0, fio=None, esp=0.007, wf=None):
        """cinto: a tira com as duas beiras; incl = o quanto cai para a esquerda"""
        H = self.H
        rows = []
        for dz, o_ in ((-larg / 2, off - 0.003), (-larg * 0.4, off), (larg * 0.4, off), (larg / 2, off - 0.003)):
            rows.append([self.P(0, 0, z + dz + incl * math.sin(i / 60 * TAU)) + D(i / 60 * TAU) * (max(self.raio(T, i / 60 * TAU, z + incl * math.sin(i / 60 * TAU) + q) for q in (-larg / 2, 0, larg / 2)) + o_) * H for i in range(61)])
        o = self.solda(self.vc(nome, shell_grid(rows, esp * H), cor, 'couro', wf or self.WT, var=0.1))
        if fio:
            self.vc(nome + 'F', merge(*[rod(r, 0.0021 * H, 4, caps=False) for r in ([p + (p - self.P(0, 0, 0)).to_2d().to_3d().normalized() * 0.0035 * H for p in rows[1]], [p + (p - self.P(0, 0, 0)).to_2d().to_3d().normalized() * 0.0035 * H for p in rows[2]])]), fio, 'couro', wf or self.WT)
        return o

    def fivela(self, nome, a, z, T, w=0.03, h=0.023, cor='#b98a3e', off=0.006, wf=None):
        e = lambda u, v, o=0.0: self.sup(T, a + u / 0.15, z + v, off + o)
        H = self.H
        return self.vc(nome, merge(rod([e(-w, -h), e(w, -h), e(w, h), e(-w, h), e(-w, -h), e(0, -h)], 0.0052 * H, 6), rod([e(-w, 0, 0.002), e(0, 0, 0.004), e(w, 0, 0.002)], 0.004 * H, 5)), cor, 'metal', wf or self.WT)

    # ------------------------------------------------------------ COLARINHO: em pé na nuca, duas pontas na frente
    def colarinho(self, cor, fio, T, a0=0.5, alto=0.69, ponta=(0.16, 0.15, 0.092), dr=0.0, nome='gola', cor2=None, n=44, sobra=0.02, esp=0.0075, dz=0.0, wf=None):
        """a0 = meia abertura; ponta = (onde, largura, queda); dr = pescoço mais grosso"""
        H, rows = self.H, [[], [], [], [], []]
        for i in range(n + 1):
            a = a0 + (TAU - 2 * a0) * i / n
            q = min(a, TAU - a)
            f = smoothstep(1.35, 0.7, q)
            tip = math.exp(-((q - a0 - ponta[0]) / ponta[1]) ** 2)
            prof = [(0.585 - 0.035 * f, 0.095), (alto - 0.06 - 0.05 * f, 0.1 + 0.018 * f), (alto - 0.095 * f, 0.106 + 0.026 * f), (alto - 0.014 - 0.097 * f, 0.122 + 0.026 * f)]
            zb = alto - 0.098 - 0.03 * f - ponta[2] * tip
            prof.append((zb, max(0.128, self.raio(T, a, min(0.6, zb + dz)) + 0.012 + sobra * f)))
            for j, (z, r) in enumerate(prof):
                r = r + (dr if j < 4 else 0)
                rows[j].append(Vector((math.sin(a) * r * H, -math.cos(a) * r * 0.95 * H + 0.004 * H, self.hz + (z + dz) * H)))
        o = self.vc(nome, shell_grid(rows, esp * H), cor, 'pano', wf or self.WC, sub=1, forte=0.8, var=0.04)
        self.vc(nome + 'Fio', merge(rod(rows[-1], 0.0038 * H, 5), rod([r[0] for r in rows[2:]], 0.0036 * H, 5), rod([r[-1] for r in rows[2:]], 0.0036 * H, 5)), fio, 'pano', wf or self.WC)
        return rows

    # ------------------------------------------------------------ MANGA dobrada: a faixa larga virada para fora e os dois lábios
    def braco_t(self, side, t):
        s, e, h = self.sk['s' + side], self.sk['e' + side], self.sk['hand' + side]
        return s.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)

    def dobra(self, side, t0, t1, r, cor, cd, grossa=0.011, nome='dobra', onda=0.004, fase=1.1, conico=0.0):
        H, sk = self.H, self.sk
        wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
        ring = lambda t, rr: [self.braco_t(side, t) + D(q / 28 * TAU) * (rr - conico * (t - t0)) * H + UP * onda * H * math.sin(q / 28 * TAU * 2 + fase) for q in range(29)]
        L = t1 - t0
        self.solda(self.vc(nome + side, shell_grid([ring(t0, r - 0.0075), ring(t0 + 0.1 * L, r - 0.001), ring(t0 + 0.5 * L, r + 0.0015), ring(t1 - 0.12 * L, r), ring(t1, r - 0.008)], grossa * H), cor, 'pano', wf, forte=0.8, var=0.04))
        self.vc(nome + 'L' + side, merge(rod(ring(t1, r - 0.0065), 0.0075 * H, 6, caps=False), rod(ring(t0, r - 0.0055), 0.0048 * H, 6, caps=False)), cd, 'pano', wf)

    def anel_braco(self, nome, side, t, r, esp, cor, mat='couro', fl=None, incl=0.0, T=None):
        H, sk, c = self.H, self.sk, self.braco_t(side, t)
        wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
        pts = [(self.sup(T, q / 24 * TAU, (c.z - self.hz) / H + incl * math.sin(q / 24 * TAU), r, (c.x, c.y)) if T else c + D(q / 24 * TAU) * r * H + UP * incl * H * math.sin(q / 24 * TAU)) for q in range(25)]
        return self.vc(nome, rod(pts, esp * H, 6, caps=False, flat=(outward((c.x, c.y)), fl) if fl else None), cor, mat, wf)

    # ------------------------------------------------------------ PEÇAS coladas: bolso, aba, tira
    def chapa(self, nome, T, a0, a1, z0, z1, cor, off=0.005, esp=0.005, mat='couro', fio=None, wf=None, eixo=None, bico=0.0, gordo=0.0, torto=0.0, nu=6, nv=6, r=0.0026, var=0.06):
        """retângulo assentado na roupa (ângulos a0..a1, alturas z0 (alto) .. z1 (baixo)); bico = o meio da ponta de baixo desce; gordo = estufa; fio = cor do debrum"""
        H = self.H
        g = []
        for i in range(nv + 1):
            v = i / nv
            row = []
            for j in range(nu + 1):
                u = j / nu
                z = z0 + (z1 - z0) * v - bico * v * (1 - abs(2 * u - 1)) + torto * (u - 0.5)
                row.append(self.sup(T, a0 + (a1 - a0) * u, z, off + gordo * math.sin(math.pi * u) * math.sin(math.pi * min(1, v * 0.9 + 0.1)), eixo))
            g.append(row)
        o = self.vc(nome, shell_grid(g, esp * H), cor, mat, wf or self.WC, var=var, forte=0.7)
        if fio:
            self.vc(nome + 'F', rod(g[0] + [q[-1] for q in g[1:]] + g[-1][::-1][1:] + [q[0] for q in g[::-1][1:]], r * H, 5, caps=False), fio, mat, wf or self.WC)
        return g

    def ziper(self, nome, pts, cor='#a9abb0', r=0.0034, wf=None, puxador=True):
        """zíper: a fita com os dentes e o puxador na ponta de cima"""
        H = self.H
        n = max(6, int(sum((q - p).length for p, q in zip(pts, pts[1:])) / (0.0075 * H)))
        Q = [catmull(pts, i / n) for i in range(n + 1)]
        ps = [rod(Q, [r * H * (1.25 if i % 2 else 0.7) for i in range(n + 1)], 5)]
        if puxador:
            d = Vector((Q[0].x, Q[0].y, 0)).normalized()
            ps.append(rod([Q[0] + d * 0.003 * H, Q[0] + d * 0.006 * H - UP * 0.012 * H, Q[0] + d * 0.006 * H - UP * 0.024 * H], [r * 1.2 * H, r * 1.0 * H, r * 1.7 * H], 5))
        return self.vc(nome, merge(*ps), cor, 'metal', wf or self.WC)

    def botao(self, pts, r=0.006):
        return merge(*[ellipsoid(tuple(p), (r * self.H,) * 3, 8, 6) for p in pts])

    # ------------------------------------------------------------ FAIXAS: voltas sobrepostas, cada uma torta para um lado, com a beira de baixo solta
    def faixas(self, nome, side, t0, t1, n, r, cor, cd, perna=False, fio=0.0026, incl=0.011, sobra=1.45, seed=1, esp=0.005):
        """t0..t1 no braço ou na perna; r = lista [(t, raio)] em H"""
        H, sk, rnd = self.H, self.sk, random.Random(seed)
        eixo = (lambda t: self.eixo_perna(side, t)) if perna else (lambda t: self.braco_t(side, t))
        g = ('leg' if perna else 'arm') + side
        wf = lambda p: auto_weights(sk, p, g)
        P_, F_ = [], []
        dt = (t1 - t0) / n
        for i in range(n):
            t = t0 + dt * i
            f, k = rnd.uniform(0, TAU), incl * rnd.uniform(0.6, 1.3) * (-1) ** i
            an = lambda u, dr: [eixo(t + dt * sobra * u) + D(q / 22 * TAU) * (lk(t + dt * sobra * u, r) + dr) * H + UP * H * k * math.sin(q / 22 * TAU + f) for q in range(23)]
            P_.append(shell_grid([an(-0.05, 0.0005), an(0.12, 0.0035), an(0.85, 0.0068), an(1.0, 0.0035)], esp * H))
            F_.append(rod(an(0.95, 0.0075), fio * H, 4, caps=False))
        self.vc(nome, merge(*P_), cor, 'pano', wf, forte=0.7, var=0.12)
        self.vc(nome + 'F', merge(*F_), cd, 'pano', wf)

    # ------------------------------------------------------------ FRANJA: a beira desfiada em pontas de tecido
    def franja(self, nome, pts, comp, cor, mat='pano', wf=None, passo=0.013, larg=0.0065, sobe=0.004, seed=3, fora=0.005):
        """pts = caminho da beira; comp = (min, máx) do fiapo, em H; passo = de quanto em quanto (H)"""
        H, rnd = self.H, random.Random(seed)
        L = sum((q - p).length for p, q in zip(pts, pts[1:]))
        n = max(3, int(L / (passo * H)))
        c = sum(pts, Vector()) / len(pts)
        out = []
        for i in range(n):
            p = catmull(pts, (i + rnd.uniform(0.2, 0.8)) / n)
            d = Vector((p.x - c.x, p.y - c.y, 0)).normalized()
            out.append(cone(tuple(p + UP * sobe * H), tuple(p + d * rnd.uniform(-0.2, 1) * fora * H - UP * rnd.uniform(*comp) * H + d.cross(UP) * rnd.uniform(-1, 1) * 0.008 * H), larg * H * rnd.uniform(0.7, 1.25), 4))
        return self.vc(nome, merge(*out), cor, mat, wf or self.WC, var=0.15)

    def topo(self, T, x, y, dflt=None):
        """a altura (H) da roupa vista de cima no ponto (x, y): para o capuz e a pelerine assentarem no ombro"""
        hs = [h[0].z for h in (t.ray_cast(self.P(x, y, 0.75), -UP) for t in T) if h[0] is not None]
        return (max(hs) - self.hz) / self.H if hs else dflt

    # ------------------------------------------------------------ CAPUZ caído: lapela larga na frente, o rolo em volta do pescoço e o saco nas costas
    def capuz(self, cor, cd, T, a0=0.42, alto=0.665, frente=0.36, saco=0.42, nome='capuz', forro=None, n=52, larg=1.0, esp=0.011, wf=None, dobra=0.004, forte=1.0):
        H, rows = self.H, [[] for _ in range(8)]
        for i in range(n + 1):
            a = a0 + (TAU - 2 * a0) * i / n
            q = min(a, TAU - a)
            f, bk = smoothstep(1.35, 0.55, q), smoothstep(1.75, 2.8, q)
            w = dobra * (math.sin(a * 7 + 1) + 0.6 * math.sin(a * 13))
            zf = lambda za, zb: za + (zb - za) * f
            prof = [(zf(alto - 0.075, frente + 0.12), 0.098 + 0.012 * f), (zf(alto - 0.012, frente + 0.14), 0.104 + 0.022 * f), (zf(alto, frente + 0.135) + 0.012 * bk, 0.12 + 0.024 * f),
                    (zf(alto - 0.016, frente + 0.11) + 0.004 * bk, 0.145 + 0.018 * f + 0.02 * bk), (zf(alto - 0.05, frente + 0.075) - 0.02 * bk, 0.172 * larg + 0.044 * bk), (zf(alto - 0.085, frente + 0.04) - 0.065 * bk, 0.194 * larg + 0.052 * bk),
                    (zf(alto - 0.112, frente + 0.012) - 0.12 * bk, 0.205 * larg + 0.034 * bk), (zf(alto - 0.12, frente) - (alto - 0.12 - saco) * bk, 0.2 * larg + 0.002 * bk)]
            for j, (z, r) in enumerate(prof):
                if j >= 3:
                    r = max(r if j < 7 else 0, self.raio(T, a, min(0.52, z)) + (0.022, 0.026, 0.026, 0.018, 0.008)[j - 3]) if (f > 0.15 or bk > 0.3) else r
                x, y = math.sin(a) * (r + w * (j > 3)), -math.cos(a) * (r + w * (j > 3)) * (0.96 if j < 4 else 1.0) + 0.004
                if j >= 3 and bk < 0.75:
                    tp = self.topo(T, x, y)
                    if tp is not None and tp < alto:
                        z = max(z, tp + (0.03, 0.03, 0.026, 0.017, 0.007)[j - 3])
                rows[j].append(self.P(x, y, z))
        o = self.vc(nome, shell_grid(rows, esp * H), cor, 'pano', wf or self.WC, sub=1, forte=forte, var=0.05)
        self.vc(nome + 'Fio', merge(rod(rows[-1], 0.0042 * H, 5), rod([r[0] for r in rows[1:]], 0.004 * H, 5), rod([r[-1] for r in rows[1:]], 0.004 * H, 5), rod(rows[2], 0.003 * H, 4)), cd, 'pano', wf or self.WC)
        if forro:
            self.vc(nome + 'I', shell_grid([[p + Vector((-(p.x), -(p.y), 0)).normalized() * 0.006 * H for p in r] for r in rows[:3]], 0.003 * H), forro, 'pano', wf or self.WC)
        return rows

    # ------------------------------------------------------------ MECHA do cabelo por pontos (ângulo, elevação, altura do fio)
    def tufo(self, pts, r, tip=0.05, m=15, chato=0.5, full=0.7, r0=0.55, seg=6):
        return self.lock([self.on(a, e, o) for a, e, o in pts], r, seg, chato, r0=r0, tip=tip, m=m, full=full)

    def carcela(self, nome, T, vao, q, zs, larg, cor, cd, off=0.0055, botoes=None, metal='#8d8f94', wf=None, dentro=0.012, esp=0.0055, mat='pano'):
        """a tira da frente do casaco (q = 1 esquerda, -1 direita), com o debrum dos dois lados e os botões de pressão"""
        H = self.H
        g = [[self.sup(T, q * (vao(z) + dentro + larg * j / 3), z, off + 0.0015 * math.sin(math.pi * j / 3)) for j in range(4)] for z in zs]
        self.vc(nome, shell_grid(g if q > 0 else [r[::-1] for r in g], esp * H), cor, mat, wf or self.WC, forte=0.6, var=0.04)
        self.vc(nome + 'F', merge(rod([r[0] for r in g], 0.003 * H, 4), rod([r[-1] for r in g], 0.0026 * H, 4)), cd, mat, wf or self.WC)
        if botoes:
            self.vc(nome + 'B', self.botao([self.sup(T, q * (vao(z) + dentro + larg * 0.5), z, off + 0.005) for z in botoes], 0.0064), metal, 'metal', wf or self.WC)
        return g

    # ------------------------------------------------------------ TRONCO NU de barro: malha, peso (o pescoço vai com ele) e UV por (ângulo, altura)
    def tronco_nu(self, barro, mat, disp=None, target=6400, res=0.0085, ate=-0.04):
        H, hz = self.H, self.hz

        def peso(p):
            z = (p.z - hz) / H
            if z > 0.6 and math.hypot(p.x, p.y) < 0.13 * H:
                k = smoothstep(0.6, 0.72, z)
                return {'chest': 1 - 0.7 * k, 'neck': 0.7 * k}
            return self.WC(p)
        o = self.shirt = self.b.add('shirt', barro.mesh(res=res, smooth=2, target=target, disp=disp), mat, region='body', subdiv=0, weight_fn=peso)
        self.corta(o, lambda c: (c.z - hz) / H < ate)
        self.uv_tronco(o)
        bpy.context.view_layer.update()
        return o

    def uv_tronco(self, o):
        """a mesma conta das texturas skin_torso_*: u = ângulo (0,5 = frente), v = altura de -0,08 a 0,78 H"""
        uv = (o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')).data
        for f in o.data.polygons:
            q = [o.data.vertices[o.data.loops[i].vertex_index].co for i in f.loop_indices]
            U = [0.5 + math.atan2(c.x, -c.y) / TAU for c in q]
            for i, c, u in zip(f.loop_indices, q, U):
                uv[i].uv = (u + round(U[0] - u), ((c.z - self.hz) / self.H + 0.08) / 0.86)

    # ------------------------------------------------------------ PELO de gola (pelego): incha em tufos, com o fundo mais escuro
    def pelego(self, nome, cor, cd, k=1.0, passo=26, forte=1.1):
        o, H = self.part(nome), self.H
        relief(o, lambda p: H * k * (0.0065 * (n3(p * passo, 1.0) - 0.45) + 0.003 * (n3(p * passo * 2.3, 1.0) - 0.5)))
        c1, c0 = lin(cor), lin(cd)
        self.pinta(o, lambda p: c0.lerp(c1, smoothstep(0.22, 0.6, n3(p * passo, 1.0))), forte)
        return o

    # ------------------------------------------------------------ PÉ descalço e a SOLA rasa (chinelo, sandália)
    def pe_nu(self, side, esc=0.98, sobe=0.013):
        """devolve alto(x, y): o ponto logo acima do peito do pé, para as tiras assentarem"""
        H, sk, b = self.H, self.sk, self.b
        f = sk['foot' + side]
        v, fc, uv = bare_foot_part(sk, side, esc)
        pe = b.add('pe' + side, ([(x, y, z + sobe * H) for x, y, z in v], fc, uv), self.m['skin'], region='body', subdiv=0, weight_fn=lambda p: auto_weights(sk, p, 'k' + side))
        b.add('tornozelo' + side, tube([(f.x, f.y + 0.004 * H, f.z + z * H, r * H, r * H * 1.06) for z, r in ((0.01, 0.034), (0.045, 0.034), (0.08, 0.04), (0.12, 0.046))], 16), self.m['skin'], region='body', subdiv=0, weight_fn=lambda p: auto_weights(sk, p, 'leg' + side))
        bpy.context.view_layer.update()
        T = arvores(pe)
        return lambda x, y, off=0.004: Vector((x, y, max((h[0].z for h in (q.ray_cast(Vector((x, y, f.z + 0.2 * H)), -UP) for q in T) if h[0] is not None), default=f.z) + off * H))

    def sola_rasa(self, side, cor, nome='chinelo'):
        s, H, f = (1 if side == 'L' else -1), self.H, self.sk['foot' + side]
        base, cy = f.z - 0.012 * H, f.y - 0.05 * H
        anel = lambda k, z: [Vector((f.x - s * 0.004 * H + math.sin(q / 28 * TAU) * (0.047 - 0.009 * math.cos(q / 28 * TAU)) * k * H * (1 if math.cos(q / 28 * TAU) < 0 else 0.92), cy + math.cos(q / 28 * TAU) * 0.116 * k * H, base + z * H)) for q in range(29)]
        self.vc(nome + side, shell_grid([anel(0.02, 0.011), anel(0.93, 0.011), anel(1.0, 0.008), anel(1.0, -0.004), anel(0.96, -0.008), anel(0.02, -0.008)], 0.002 * H), cor, 'couro', lambda p: auto_weights(self.sk, p, 'k' + side), var=0.03)
        return base

    # ------------------------------------------------------------ FIO DE CONTAS: bolinhas de poucos lados ao longo do caminho
    def contas(self, path, r, passo=2.1):
        pts, H, out = [Vector(q) for q in path], self.H, []
        L = [(q - p).length for p, q in zip(pts, pts[1:])]
        n = max(2, int(sum(L) / (r * passo * H)))
        for i in range(n):
            d = (i + 0.5) / n * sum(L)
            for j, l in enumerate(L):
                if d <= l or j == len(L) - 1:
                    out.append(ellipsoid(tuple(pts[j].lerp(pts[j + 1], min(1, d / l))), (r * H,) * 3, 5, 3))
                    break
                d -= l
        return merge(*out)

    def gota(self, p, r, alto, d):
        """pedra lapidada (losango) pendurada em p; d = para onde ela olha"""
        H, u = self.H, Vector(d).cross(UP).normalized()
        c = Vector(p) - UP * alto * 0.5 * H
        v = [c + UP * alto * 0.5 * H, c + u * r * H, c - UP * alto * 0.5 * H, c - u * r * H, c + Vector(d) * r * 0.7 * H, c - Vector(d) * r * 0.3 * H]
        f = [(4, 1, 0), (4, 2, 1), (4, 3, 2), (4, 0, 3), (5, 0, 1), (5, 1, 2), (5, 2, 3), (5, 3, 0)]
        return [tuple(q) for q in v], f, [(0.0, 0.0)] * 6

    # ------------------------------------------------------------ TRANÇA de verdade (gomos em V) e CORDA torcida de dois fios
    def tranca(self, path, r, nor, passo=1.15, fim=0.55):
        """nor(p) = para fora naquele ponto; r em H; afina até fim*r na ponta"""
        H = self.H
        pts = [Vector(q) for q in path]
        L = sum((q - p).length for p, q in zip(pts, pts[1:]))
        n = max(3, int(L / (r * passo * H)))
        at = lambda t: catmull(pts, max(0.0, min(1.0, t)))
        out = [rod([at(i / n) for i in range(0, n + 1, 2)], [r * 0.55 * H * (1 - (1 - fim) * i / n) for i in range(0, n + 1, 2)], 4)]
        for i in range(n):
            for s in (1, -1):
                t = (i + (0.5 if s > 0 else 0.0)) / n
                p, T = at(t), (at(t + 0.5 / n) - at(t - 0.5 / n)).normalized()
                N = Vector(nor(p)); N = (N - T * N.dot(T)).normalized()
                S = T.cross(N)
                k = r * H * (1 - (1 - fim) * t)
                c, A = p + S * s * k * 0.42 + N * k * 0.18, (T * 0.8 - S * s * 0.6).normalized()
                B = N.cross(A).normalized()
                v = [c + A * k * 1.12, c - A * k * 1.12] + [c + (B * math.cos(q / 5 * TAU) * 0.6 + N * math.sin(q / 5 * TAU) * 0.62) * k for q in range(5)]
                f = [(0, 2 + q, 2 + (q + 1) % 5) for q in range(5)] + [(1, 2 + (q + 1) % 5, 2 + q) for q in range(5)]
                out.append(([tuple(q) for q in v], f, [(0.0, 0.0)] * 7))
        return merge(*out)

    def corda(self, path, r, volta=5.0, lados=6):
        """dois fios torcidos; volta = quantas voltas por H de comprimento / r"""
        H, pts = self.H, [Vector(q) for q in path]
        L = sum((q - p).length for p, q in zip(pts, pts[1:])) / H
        n = max(6, int(L / (r * 1.25)))
        fios = [[], []]
        for i in range(n + 1):
            p, T = catmull(pts, i / n), (catmull(pts, min(1, (i + 0.5) / n)) - catmull(pts, max(0, (i - 0.5) / n))).normalized()
            U = T.cross(Vector((0.13, 0.95, 0.28))).normalized()
            V = T.cross(U)
            for j in (0, 1):
                a = i / n * L / r / volta * TAU + j * math.pi
                fios[j].append(p + (U * math.cos(a) + V * math.sin(a)) * r * 0.55 * H)
        return merge(*[rod(f, r * 0.68 * H, lados) for f in fios])
