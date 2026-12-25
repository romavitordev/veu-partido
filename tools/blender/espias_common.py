"""
AS ESPIÃS (Ordo Realitas, Desconjuração): o uniforme que a Clarissa, a Alexia e a Samantha dividem. Só a cor muda.
Referências (galerias da wiki): "Alexia, Samantha e Clarissa imagem de perfil" (o trio, da cabeça às coxas), as três miniaturas de corpo
inteiro e os bustos. Peças, de cima a baixo:
  · macacão na COR dela, à mostra nos ombros, no alto do peito, dos lados do quadril e nas coxas;
  · colete preto tipo espartilho com o contorno do busto debruado, o triângulo no meio e as costuras;
  · alças grossas de couro com pesponto e a presilha de furo, que terminam em ponta com dois frisos de LUZ;
  · a correia fina do peito com fivela de metal;
  · mangas pretas do meio do braço para baixo, com o debrum duplo, e as luvas pretas vazadas nos nós dos dedos;
  · dois cintos de fivela, o painel preto da frente, as tiras em V com um friso de luz em cada ponta, que descem em volta das coxas;
  · na coxa esquerda o coldre de três tiras, e dois bolsos no quadril; na direita uma tira só;
  · a lateral da perna preta, a bota do joelho para baixo e o sapato de duas correias.
Os óculos, a pistola do coldre e as armas são de código (models/espiasProps.js): saem do lugar na luta.
"""
from corpo_lib import *

PRETO, PRETO_C, DEBRUM, COURO, COURO_C, ACO = '#25262b', '#30323a', '#0f1013', '#2f2623', '#463a35', '#8d9096'
PERFIL = [(-0.06, 0.158, 0.118), (0.0, 0.153, 0.113), (0.08, 0.133, 0.101), (0.17, 0.121, 0.095), (0.26, 0.134, 0.101), (0.36, 0.156, 0.11), (0.44, 0.166, 0.111), (0.52, 0.157, 0.1), (0.565, 0.116, 0.086), (0.605, 0.07, 0.068), (0.62, 0.062, 0.06)]


def uniforme(id, size, pele, cor, luz, gola='alta', peito=0.03, mats=None, cor_d=None):
    """devolve o Corpo já vestido (falta o cabelo). cor = o macacão; luz = os frisos; gola 'alta' (fechada, com o zíper preto) ou 'aberta'"""
    M = lambda: {'arm': material('arm_' + id, '#1e1f23', 0.8), 'luva': vcol_material('gloves_' + id, 0.8), 'led': material('led_' + id, luz, 0.4, emission=luz, strength=2.4), **(mats() if mats else {})}
    C = Corpo(id, size, pele, cor, None or PERFIL, peito=peito, dobra=0.16, arm_r=(0.052, 0.043, 0.036), leg_r=(0.08, 0.062, 0.05), head_r=(0.131, 0.142, 0.156), neck_r=0.049, maos={'L': 'luva', 'R': 'luva'}, mats=M)
    b, sk, H, hz, m, P = C.b, C.sk, C.H, C.hz, C.m, C.P
    cd = cor_d or '#%02x%02x%02x' % tuple(int(int(cor[i:i + 2], 16) * 0.62) for i in (1, 3, 5))
    C.pinta(C.shirt, cor, 0.9, 0.04)
    wT, wC = C.WT, C.WC
    led = lambda nome, pts, r=0.0042, wf=wC, region='body': b.add(nome, rod(pts, r * H, 6), m['led'], region=region, subdiv=0, weight_fn=wf)

    # ================================================================ PERNAS: a coxa na cor, a lateral e a canela pretas
    zm = {s: (sk['l' + s].lerp(sk['k' + s], 0.885).z - hz) / H for s in 'LR'}  # onde a meia-bota começa

    def tom(side):
        s, k = (1 if side == 'L' else -1), sk['k' + side]
        c1, c2 = lin(cor), lin(PRETO)

        def f(p):
            z = (p.z - hz) / H
            if z < zm[side]:
                return c2
            a = math.atan2((p.x - (sk['l' + side].x + (k.x - sk['l' + side].x) * smoothstep(sk['l' + side].z, k.z, p.z))) * s, -p.y)
            return c2 if 0.78 < a < 2.75 else c1
        return f
    C.calca(cor, r=(0.09, 0.084, 0.0605, 0.043), quadril=(0.163, 0.129, 0.107), barra=0.86, dobras=0.22, embola=0.1, joelho=tom, target=3000)
    for side in ('L', 'R'):  # a panturrilha: cheia atrás, no alto da canela, e o joelho marcado na frente
        k, f = sk['k' + side], sk['foot' + side]
        relief(C.calcas[side], lambda p: H * (0.017 * math.exp(-((p.z - k.lerp(f, 0.3).z) / (0.075 * H)) ** 2) * smoothstep(-0.3, 0.8, (p.y - k.y) / (0.06 * H)) + 0.006 * math.exp(-((p.z - k.z) / (0.03 * H)) ** 2) * smoothstep(0.0, 1.0, -(p.y - k.y) / (0.06 * H))))
    bpy.context.view_layer.update()
    C.calcado('#232428', '#131316', cano=0.05, biqueira=None, cadarco=None, larg=0.86, r_cano=0.046, boca=DEBRUM, alto_sola=0.03)
    TS = arvores(C.quadril, C.shirt, *C.calcas.values())
    for side in ('L', 'R'):
        s = 1 if side == 'L' else -1
        l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
        TP = arvores(C.calcas[side])
        wl = lambda p, g='leg' + side: auto_weights(sk, p, g)
        ex = lambda t: l.lerp(k, t * 2) if t <= 0.5 else k.lerp(f, t * 2 - 1)
        zt = lambda t: (ex(t).z - hz) / H
        em = lambda a, t, o=0.004: C.sup(TP, a, zt(t), o, (ex(t).x, ex(t).y))
        lado = lambda t, da=0.0: s * (0.78 + da)
        # o painel da lateral, com a borda debruada (na frente e atrás)
        g = [[em(s * (0.78 + 1.97 * j / 9), 0.09 + 0.35 * i / 9, 0.0035) for j in range(10)] for i in range(10)]
        C.vc('painel' + side, shell_grid(g, 0.005 * H), PRETO, 'pano', wl, var=0.05)
        C.vc('painelD' + side, merge(rod([r_[0] for r_ in g], 0.0042 * H, 5), rod([r_[-1] for r_ in g], 0.0042 * H, 5)), DEBRUM, 'couro', wl)
        # a meia-bota: a borda dupla em cima do joelho, as duas costuras da frente e a joelheira lisa
        for i, (t, r) in enumerate(((0.435, 0.0062), (0.452, 0.0045))):
            C.vc(f'meia{side}{i}', rod([em(q / 28 * TAU, t + 0.008 * math.cos(q / 28 * TAU), 0.003) for q in range(29)], r * H, 6, caps=False), DEBRUM if i else COURO, 'couro', wl)
        C.vc('meiaF' + side, shell_grid([[em(q / 28 * TAU, tt + 0.008 * math.cos(q / 28 * TAU), 0.0015) for q in range(29)] for tt in (0.442, 0.46, 0.48)], 0.004 * H), PRETO, 'pano', wl, var=0.04)
        C.vc('meiaC' + side, merge(*[rod([em(s * a, t, 0.0025) for t in (0.47, 0.56, 0.66, 0.76, 0.86)], 0.0032 * H, 5) for a in (0.7, 2.5)]), DEBRUM, 'pano', wl)
        # o sapato: as duas correias com fivela
        TB = arvores(C.part('bota' + side))
        for i, (dz, dy) in enumerate(((0.062, 0.004), (0.03, -0.028))):
            pt = [C.sup(TB, q / 24 * TAU, (f.z - hz) / H + dz - 0.01 * math.cos(q / 24 * TAU), 0.003, (f.x, f.y + dy * H)) for q in range(25)]
            C.vc(f'correia{side}{i}', rod(pt, 0.0078 * H, 6, caps=False, flat=(outward((f.x, f.y)), 0.4)), COURO, 'couro', lambda p, g='k' + side: auto_weights(sk, p, g))
            C.vc(f'correiaF{side}{i}', ellipsoid(tuple(C.sup(TB, s * 0.9, (f.z - hz) / H + dz - 0.006, 0.008, (f.x, f.y + dy * H))), (0.008 * H, 0.008 * H, 0.0075 * H), 8, 5), ACO, 'metal', lambda p, g='k' + side: auto_weights(sk, p, g))

    # ================================================================ COLETE-espartilho: a casca, o debrum do busto e as costuras
    zt = lambda a: lk(abs(math.atan2(math.sin(a), math.cos(a))), [(0, 0.452), (0.55, 0.455), (0.85, 0.445), (1.2, 0.41), (1.6, 0.39), (2.1, 0.42), (2.6, 0.47), (3.15, 0.485)])
    TT = arvores(C.shirt)
    rows = []
    for i in range(15):
        t = i / 14
        rows.append([C.sup(TT, q / 80 * TAU, zt(q / 80 * TAU) * (1 - t) + 0.092 * t, 0.0085 + (0.0 if 0 < i < 14 else -0.004)) for q in range(81)])
    C.solda(C.vc('colete', shell_grid(rows, 0.006 * H), PRETO, 'pano', wC, forte=1.1, var=0.05))
    TC = arvores(C.part('colete'), C.shirt)
    C.vc('coleteB', rod([C.sup(TC, q / 80 * TAU, zt(q / 80 * TAU) - 0.002, 0.0015) for q in range(81)], 0.0055 * H, 6, caps=False), DEBRUM, 'couro', wC)
    busto = lambda dz, o: [[C.sup(TC, q * a, z + dz, o) for a, z in ((0.02, 0.347), (0.16, 0.334), (0.4, 0.316), (0.75, 0.318), (1.15, 0.345), (1.55, 0.372))] for q in (1, -1)]
    for i, (dz, r, c) in enumerate(((0.0, 0.0056, DEBRUM), (-0.0125, 0.0042, '#3b3d45'))):
        C.vc(f'busto{i}', merge(*[rod([catmull(p, k / 22) for k in range(23)], r * H, 6) for p in busto(dz, 0.0015)]), c, 'couro', wC)
    tri = [C.sup(TC, a, z, 0.004) for a, z in ((-0.085, 0.352), (0.085, 0.352), (0.0, 0.325))]
    C.vc('busto3', rod(tri + tri[:1], 0.0046 * H, 6), '#4a4d56', 'couro', wC)
    lin_ = [((0.0, 0.448), (0.0, 0.4), (0.0, 0.352)), ((0.62, 0.45), (0.5, 0.4), (0.44, 0.322)), ((-0.62, 0.45), (-0.5, 0.4), (-0.44, 0.322)), ((0.98, 0.32), (0.6, 0.262), (0.0, 0.222)), ((-0.98, 0.32), (-0.6, 0.262), (0.0, 0.222)),
            ((0.0, 0.222), (0.0, 0.15), (0.0, 0.1)), ((1.5, 0.36), (1.45, 0.25), (1.4, 0.1)), ((-1.5, 0.36), (-1.45, 0.25), (-1.4, 0.1)), ((math.pi, 0.47), (math.pi, 0.3), (math.pi, 0.1)), ((2.4, 0.45), (2.5, 0.3), (2.6, 0.1)), ((-2.4, 0.45), (-2.5, 0.3), (-2.6, 0.1))]
    C.vc('coleteC', merge(*[rod(C.trilho(TC, p, 12, 0.0012), 0.0033 * H, 5) for p in lin_]), DEBRUM, 'pano', wC)

    # ================================================================ GOLA
    if gola == 'alta':
        g = [(0.545, 0.104, 0.082, 0.012), (0.575, 0.084, 0.072, 0.008), (0.605, 0.064, 0.062, 0.004), (0.64, 0.0575, 0.058, 0.002), (0.672, 0.059, 0.0595, 0.004)]
        q_ = [[Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + (z - c * max(0, math.cos(a))) * H)) for a in [k / 36 * TAU for k in range(37)]] for z, rx, ry, c in g]
        C.solda(C.vc('gola', shell_grid(q_, 0.006 * H), cor, 'pano', wC, forte=0.8, var=0.04))
        C.vc('golaB', rod(q_[-1], 0.0052 * H, 6, caps=False), DEBRUM, 'couro', wC)
        TG = arvores(C.part('gola'), C.shirt)
        z_ = [(0.667, 0), (0.64, 0), (0.6, 0), (0.56, 0), (0.52, 0), (0.48, 0), (0.45, 0)]  # o zíper preto
        C.vc('ziper', rod([C.sup(TG, a, z, 0.0022) for z, a in z_], 0.0088 * H, 6, flat=(outward((0, 0)), 0.4)), DEBRUM, 'couro', wC)
        C.vc('golaC', merge(*[rod(C.trilho(TG, p, 10, 0.002), 0.003 * H, 5) for p in (((0.75, 0.62), (0.85, 0.57), (0.72, 0.5)), ((-0.75, 0.62), (-0.85, 0.57), (-0.72, 0.5)))]), cd, 'pano', wC)
    else:  # Alexia: a gola aberta em V, as duas pontas caindo sobre o peito
        C.decote(lambda z: lk(z, [(0.455, 0.02), (0.52, 0.36), (0.575, 0.78), (0.6, 1.1), (0.62, 1.2)]), 0.458, 0.612, 0.0045, arvores(C.shirt))
        b.add('colo', shell_grid([[Vector((math.sin(q_ / 30 * TAU) * r * H, -math.cos(q_ / 30 * TAU) * r * 0.96 * H + 0.006 * H, hz + z * H)) for q_ in range(31)] for z, r in ((0.585, 0.092), (0.6, 0.0765), (0.615, 0.068), (0.635, 0.056))], 0.004 * H), m['skin'], region='body', subdiv=0, weight_fn=wC)
        TG = arvores(C.shirt, C.part('decote'))
        # em pé atrás do pescoço, dobrada para fora; na frente abre e cai em duas pontas sobre o peito
        anel_ = lambda a, z, rx, ry: Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H + 0.006 * H, hz + z * H))
        for q in (1, -1):
            A = C.trilho(TG, [(q * a, z) for a, z in ((0.02, 0.458), (0.36, 0.522), (0.7, 0.572))], 7, 0.009)
            A += [anel_(q * a, z, rx, ry) for a, z, rx, ry in ((1.05, 0.612, 0.072, 0.072), (1.45, 0.638, 0.068, 0.07), (1.95, 0.654, 0.064, 0.069), (2.55, 0.66, 0.062, 0.068), (math.pi, 0.661, 0.061, 0.068))]
            B_ = C.trilho(TG, [(q * a, z) for a, z in ((0.2, 0.452), (0.86, 0.482), (1.1, 0.53))], 7, 0.0085)
            B_ += [anel_(q * a, z, rx, ry) for a, z, rx, ry in ((1.3, 0.588, 0.114, 0.092), (1.6, 0.602, 0.1, 0.088), (2.0, 0.606, 0.092, 0.09), (2.55, 0.606, 0.09, 0.092), (math.pi, 0.606, 0.09, 0.092))]
            A, B_ = [catmull(A, k / 26) for k in range(27)], [catmull(B_, k / 26) for k in range(27)]
            C.vc(f'gola{q}', shell_grid([[A[k].lerp(B_[k], v) + (outward((0, 0))(A[k]).normalized() * 0.006 + UP * 0.006 * smoothstep(8, 14, k)) * H * math.sin(math.pi * v) for k in range(27)] for v in (0, 0.2, 0.4, 0.6, 0.8, 1)], 0.005 * H), cor, 'pano', wC, forte=0.8, var=0.04)
            C.vc(f'golaB{q}', rod(A, 0.0032 * H, 5), cd, 'couro', wC)
            C.vc(f'golaD{q}', rod(B_, 0.003 * H, 5), cd, 'pano', wC)

    # ================================================================ ALÇAS grossas, correia do peito e os frisos de luz
    TA = arvores(*[o for o in b.parts if o.name in ('colete', 'shirt', 'gola', 'gola1', 'gola-1')])
    for q in (1, -1):
        pts = [C.sup(TA, q * a, z, 0.006) for a, z in ((0.74, 0.418), (0.76, 0.455), (0.82, 0.51))] + [P(q * 0.114, -0.052, 0.588), P(q * 0.116, -0.004, 0.61), P(q * 0.112, 0.045, 0.59)] + [C.sup(TA, q * a, z, 0.006) for a, z in ((2.42, 0.53), (2.5, 0.48), (2.52, 0.44))]
        nf = lambda p: Vector((p.x * 0.7, p.y * 1.7, max(0.0, p.z - hz - 0.52 * H) * 6))
        path = [catmull(pts, i / 34) for i in range(35)]
        C.vc(f'alca{q}', rod(path, [0.011 * H, 0.021 * H] + [0.026 * H] * 31 + [0.024 * H, 0.02 * H], 8, flat=(nf, 0.26)), COURO, 'couro', wC, var=0.12, forte=0.9)
        n = [nf(p).normalized() for p in path]
        t = [(path[min(34, i + 1)] - path[max(0, i - 1)]).normalized() for i in range(35)]
        borda = lambda k, o=0.0055: [path[i] + n[i] * o * H + t[i].cross(n[i]) * k * 0.0185 * H for i in range(3, 33)]
        C.vc(f'alcaP{q}', merge(C.costura(borda(1), 0.0017, 2), C.costura(borda(-1), 0.0017, 2)), '#7a6a60', 'couro', wC)
        i = 12  # a presilha de furo no ombro
        e = lambda u, v, o=0.0075: path[i] + n[i] * o * H + t[i] * v * H + t[i].cross(n[i]) * u * H
        C.vc(f'pres{q}', shell_grid([[e(u, v) for u in (-0.011, -0.004, 0.004, 0.011)] for v in (-0.03, -0.01, 0.01, 0.03)], 0.005 * H), COURO_C, 'couro', wC)
        C.vc(f'presF{q}', merge(rod([e(0.0055 * math.cos(w), 0.017 + 0.0055 * math.sin(w), 0.0115) for w in [k / 12 * TAU for k in range(13)]], 0.0022 * H, 5, caps=False), rod([e(0, 0.011, 0.0115), e(0, -0.02, 0.0115)], 0.0022 * H, 5)), '#141214', 'couro', wC)
        for j, (du, v0, v1) in enumerate(((-0.0095, 1, 3), (0.0095, 2, 4))):  # os dois frisos, na ponta de baixo
            a_, b_ = path[v0 + 1] + n[2] * 0.0085 * H + t[2].cross(n[2]) * du * H * q, path[v1 + 1] + n[4] * 0.0085 * H + t[4].cross(n[4]) * du * H * q
            led(f'led{q}{j}', [a_, a_.lerp(b_, 0.5), b_])
    TK = arvores(*[o for o in b.parts if o.name in ('colete', 'shirt', 'gola', 'gola1', 'gola-1', 'alca1', 'alca-1')])
    fx = [C.sup(TK, -0.7 + 1.4 * i / 20, 0.468, 0.004) for i in range(21)]
    C.vc('peitoT', rod(fx, 0.0092 * H, 6, flat=(outward((0, 0)), 0.4)), COURO, 'couro', wC)
    C.vc('peitoTb', merge(*[rod([p + UP * dz * H + outward((0, 0))(p).normalized() * 0.0035 * H for p in fx], 0.0018 * H, 4) for dz in (0.0065, -0.0065)]), DEBRUM, 'couro', wC)
    fivela = lambda nome, a, z, T, w=0.019, h=0.0165, wf=wC: C.vc(nome, gira(merge(box((0, 0, 0), (w * 0.9 * H, 0.006 * H, h * 1.7 * H), 0.002 * H), box((-w * 0.62 * H, -0.003 * H, 0.004 * H), (w * 0.5 * H, 0.008 * H, h * 0.8 * H), 0.002 * H), box((w * 0.62 * H, -0.003 * H, -0.004 * H), (w * 0.5 * H, 0.008 * H, h * 0.8 * H), 0.002 * H)), a, C.sup(T, a, z, 0.008)), ACO, 'metal', wf)
    fivela('peitoF', 0.0, 0.468, arvores(C.part('peitoT')))

    # ================================================================ MANGAS pretas do meio do braço para baixo, debrum duplo e LUVAS
    for side in ('L', 'R'):
        s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
        at = lambda t: s_.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
        zc = at(0.245).z
        c1, c2 = lin(cor), lin(PRETO)
        C.manga(side, lambda p: c1 if p.z > zc else c2, ate=0.95, r=(0.054, 0.051, 0.046, 0.041), dobras=0.42, target=2600, ombro=0.02, junta=0.038)
        TM = arvores(C.part('manga' + side))
        wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
        anel = lambda t, o, inc=0.0, n=26: [C.sup(TM, q / n * TAU, (at(t).z - hz) / H + inc * math.sin(q / n * TAU), o, (at(t).x, at(t).y)) for q in range(n + 1)]
        s = 1 if side == 'L' else -1
        for i, (t, r, c, o) in enumerate(((0.245, 0.0062, DEBRUM, 0.002), (0.283, 0.0042, DEBRUM, 0.0015), (0.69, 0.0052, '#3a3c44', 0.002), (0.735, 0.0052, '#3a3c44', 0.002))):
            C.vc(f'aro{side}{i}', rod(anel(t, o, -s * 0.012 if i < 2 else 0.0), r * H, 6, caps=False), c, 'couro', wf)
        C.vc('faixa' + side, shell_grid([anel(tt, 0.0012, -s * 0.012) for tt in (0.245, 0.265, 0.283, 0.3)], 0.004 * H), PRETO, 'pano', wf, var=0.04)
        C.pinta(C.part('hand' + side), '#1e1f23', 1.0, 0.05)
        C.vc('punho' + side, shell_grid([[h + UP * z * H + D(q / 22 * TAU) * r * H for q in range(23)] for z, r in ((0.088, 0.0395), (0.082, 0.0435), (0.03, 0.0425), (0.004, 0.041))], 0.004 * H), '#1e1f23', 'couro', wf, var=0.06)
        TH = arvores(C.part('hand' + side))
        # os vazados dos nós: quatro gotas de pele nas costas da mão, uma por dedo
        cm = sum((v.co for v in C.part('hand' + side).data.vertices), Vector()) / len(C.part('hand' + side).data.vertices)
        nos = []
        for i in range(4):
            o_ = Vector((cm.x, cm.y + (-0.027 + 0.018 * i) * H, cm.z - 0.012 * H))
            q = TH[0].ray_cast(o_ + Vector((s * 0.2 * H, 0, 0)), Vector((-s, 0, 0)))[0]
            if q:
                nos.append(ellipsoid(tuple(q), (0.0028 * H, 0.0056 * H, 0.0095 * H), 8, 6))
        if nos:
            b.add('nos' + side, merge(*nos), m['skin'], region='body', subdiv=0, weight_fn=wf)

    # ================================================================ QUADRIL: o painel da frente, os dois cintos, as tiras em V e as coxas
    TQ = arvores(C.quadril, C.shirt, *C.calcas.values())
    larg = lambda z: lk(-z, [(-0.1, 0.5), (0.0, 0.44), (0.06, 0.34), (0.1, 0.2), (0.135, 0.03)])
    rows = [[C.sup(TQ, u / 6 * larg(z), z, 0.0045) for u in range(-6, 7)] for z in [0.1 - 0.235 * i / 12 for i in range(13)]]
    C.vc('frente', shell_grid(rows, 0.005 * H), PRETO, 'pano', C.WS, var=0.05)
    C.vc('frenteD', merge(*[rod([r_[k] for r_ in rows], 0.0036 * H, 5) for k in (0, -1)]), DEBRUM, 'couro', C.WS)
    tz = -0.078
    tr = [C.sup(arvores(C.part('frente')), a, z, 0.003) for a, z in ((-0.06, tz + 0.012), (0.06, tz + 0.012), (0.0, tz - 0.008))]
    C.vc('frente3', rod(tr + tr[:1], 0.0038 * H, 5), '#4a4d56', 'couro', C.WS)
    TB2 = arvores(C.quadril, C.shirt, C.part('colete'), C.part('frente'))
    for i, z in enumerate((0.083, 0.022)):
        C.solda(C.cinto(f'cinto{i}', z, 0.031, COURO, objs=TB2, off=0.007))
        Tc = arvores(C.part(f'cinto{i}'))
        C.vc(f'cintoB{i}', merge(*[rod([C.sup(Tc, q / 60 * TAU, z + dz, 0.0008) for q in range(61)], 0.0028 * H, 5, caps=False) for dz in (0.013, -0.013)]), COURO_C, 'couro', wT)
        fivela(f'cintoF{i}', 0.0, z, Tc, 0.022, 0.0185, wT)
    TV = arvores(C.quadril, C.shirt, *C.calcas.values(), C.part('frente'), C.part('painelL'), C.part('painelR'))
    for q, side in ((1, 'L'), (-1, 'R')):
        l, k = sk['l' + side], sk['k' + side]
        wv = C.WS
        v = [C.sup(TV, q * a, z, 0.006) for a, z in ((1.42, 0.004), (1.12, -0.026), (0.78, -0.062), (0.46, -0.092))]
        pv = [catmull(v, i / 16) for i in range(17)]
        C.vc(f'vtira{side}', rod(pv, [0.0155 * H] * 15 + [0.0145 * H, 0.011 * H], 6, flat=(outward((0, 0)), 0.32)), COURO, 'couro', wv, var=0.1)
        C.vc(f'vtiraP{side}', C.costura([p + outward((0, 0))(p).normalized() * 0.0058 * H + UP * 0.0085 * H for p in pv], 0.0016, 2), '#7a6a60', 'couro', wv)
        o = outward((0, 0))
        led(f'ledV{side}', [pv[i] + o(pv[i]).normalized() * 0.0078 * H for i in (11, 13, 15)], 0.0044, wv)
        # da ponta do V a tira abraça a coxa por fora
        TPq = arvores(C.calcas[side], C.part('painel' + side))
        cx = lambda z: l.lerp(k, max(0.0, min(1.0, (l.z - (hz + z * H)) / (l.z - k.z))))
        cs = lambda a, z, off=0.0055: C.sup(TPq, q * a, z, off, (cx(z).x, cx(z).y))
        wl = lambda p, g='leg' + side: auto_weights(sk, p, g)
        C.vc(f'coxaV{side}', rod([catmull([pv[15], cs(0.05, -0.135), cs(0.75, -0.185), cs(1.5, -0.205), cs(2.3, -0.19), cs(3.0, -0.15)], i / 22) for i in range(23)], 0.0105 * H, 6, flat=(outward((l.x, l.y)), 0.35)), COURO, 'couro', wl, var=0.1)
        zs = (-0.21, -0.262, -0.312) if side == 'L' else (-0.235,)
        for i, z in enumerate(zs):
            C.vc(f'coxaT{side}{i}', shell_grid([[cs(j / 30 * TAU, z + dz + 0.01 * math.sin(j / 30 * TAU) * q, 0.0055) for j in range(31)] for dz in (0.0125, 0.007, -0.007, -0.0125)], 0.0055 * H), COURO, 'couro', wl, var=0.12)
            C.vc(f'coxaTb{side}{i}', merge(*[rod([cs(j / 30 * TAU, z + dz + 0.01 * math.sin(j / 30 * TAU) * q, 0.0105) for j in range(31)], 0.0021 * H, 4, caps=False) for dz in (0.0115, -0.0115)]), COURO_C, 'couro', wl)
    # os dois BOLSOS no quadril esquerdo e o COLDRE na coxa
    TX = arvores(C.quadril, C.shirt, C.part('cinto1'), *C.calcas.values(), C.part('painelL'))
    C.bolsa('bolso0', 1.02, C.sup(TX, 1.02, -0.066, 0.004), 0.078, 0.125, 0.042, '#2a2526', '#332b2a', debrum=COURO_C, cravo=ACO, wf=lambda p: {'hips': 0.8, 'lL': 0.2})
    C.bolsa('bolso1', 1.72, C.sup(TX, 1.72, -0.05, 0.004), 0.064, 0.108, 0.036, '#2a2526', '#332b2a', debrum=COURO_C, cravo=ACO, wf=lambda p: {'hips': 0.8, 'lL': 0.2})
    l, k = sk['lL'], sk['kL']
    c = l.lerp(k, 0.72)
    TPq = arvores(C.calcas['L'], C.part('painelL'), C.part('coxaTL0'), C.part('coxaTL2'))
    zq = (c.z - hz) / H
    wl = lambda p: auto_weights(sk, p, 'legL')
    base = C.sup(TPq, 1.35, zq, 0.004, (c.x, c.y))
    C.vc('coldreP', gira(box((0, 0, 0), (0.07 * H, 0.012 * H, 0.17 * H), 0.006 * H), 1.35, base), '#2a2526', 'couro', wl, var=0.1)
    C.vc('coldre', gira(C.bloco(0.05, 0.038, 0.15), 1.35, base + D(1.35) * 0.022 * H - UP * 0.012 * H), '#221e1f', 'couro', wl, var=0.1)
    C.vc('coldreD', gira(merge(*[rod([Vector((x * H, -0.0205 * H - 0.004 * H * (1 - abs(x) / 0.027), z * H)) for x in (-0.027, -0.012, 0, 0.012, 0.027)], 0.0034 * H, 5) for z in (0.05, -0.05)], *[ellipsoid((x * H, -0.022 * H, z * H), (0.0042 * H,) * 3, 7, 5) for x, z in ((-0.02, 0.066), (0.02, 0.066), (-0.02, -0.072), (0.02, -0.072))]), 1.35, base + D(1.35) * 0.022 * H - UP * 0.012 * H), COURO_C, 'couro', wl)
    return C
