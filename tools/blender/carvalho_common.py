"""
O CASAL CARVALHO — Fernando e Luciano (Ordo Realitas, Equipe Brasa / Força D, Desconjuração). Um CORPO só para os dois:
no cânone o Fernando vive dentro do corpo do marido, o Luciano, e só os OLHOS mostram quem está no controle — rosa no
Fernando, amarelo no Luciano. Por isso char_fernando.py e char_luciano.py chamam este arquivo e só mudam o rosto
(face_fernando / face_luciano em textures.js), o colarinho (o Luciano anda de gola aberta) e a bandoleira da M4.
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki: "Miniatura Fernando em Desconjuração", "Miniatura Luciano
em combate" e "Luciano Carvalho Desconjuração":
  · cabelo crespo curtinho, cheio em cima e com o contorno feito na navalha; barba rala; a cicatriz embaixo do olho direito;
  · camisa social BRANCA amassada, com o corte dos ombros; as MANGAS estampadas de flores vinho (sleeve_carvalho), punhos cinza;
    a barra solta, com as duas pontas na frente;
  · calça MARROM justa embaixo, tênis cinza-esverdeado com CADARÇO vinho; os dois ANÉIS dos rituais na mão direita.
A M4, a Glock 17 e o canivete são montados em código (props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *


def build(variant, OUT):
    random.seed(1780)
    PELE, BRANCO, SOMBRA, CINZA, CAL, CAL_D, TENIS, SOLA, CADARCO, CAB = '#704833', '#d6d3cd', '#a9a59e', '#5c5b5d', '#4d3828', '#33241a', '#7d8a8a', '#c9c8c2', '#a8385a', '#1f1512'
    luc = variant == 'luciano'
    C = Corpo(variant, (1.02, 1.08, 0.99), PELE, BRANCO,
              [(-0.05, 0.164, 0.13), (0.03, 0.164, 0.13), (0.12, 0.165, 0.128), (0.26, 0.178, 0.132), (0.38, 0.193, 0.136), (0.47, 0.19, 0.13), (0.55, 0.146, 0.106), (0.595, 0.092, 0.088), (0.62, 0.08, 0.077)],
              arm_r=(0.062, 0.053, 0.044), leg_r=(0.088, 0.069, 0.053), head_r=(0.134, 0.145, 0.157), peito=0.009, dobra=1.7, neck_r=0.064,
              mats=lambda: {'flores': material('sleeve_carvalho', '#ffffff', 0.85), 'anel': material('ring_carvalho', '#c8c8d0', 0.3, metal=0.9)})
    b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
    arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
    C.amassa(C.shirt, BRANCO, amp=0.0095, per=0.082, puxa=0.8, fase=1.3, forte=1.7)
    C.vinco = 1.1
    T0 = arvores(C.shirt)

    # ============================================================ CALÇA marrom, os bolsos e o TÊNIS de cadarço vinho
    C.calca(CAL, r=(0.099, 0.094, 0.078, 0.062), quadril=(0.172, 0.138, 0.112), barra=0.9, embola=1.25, dobras=1.3)
    C.calcado(TENIS, SOLA, cano=0.02, r_cano=0.054, cadarco=CADARCO, biqueira='#a3adab', boca='#5d6868', larg=1.0, alto_sola=0.034)
    TQ = arvores(C.quadril, *C.calcas.values())
    for q in (1, -1):
        C.vc(f'bolso{q}', rod([C.sup(TQ, q * (0.5 + 0.62 * i / 10), -0.03 - 0.09 * i / 10, 0.002) for i in range(11)], 0.0032 * H, 5), CAL_D, 'pano', C.WT)

    # ============================================================ a CAMISA: a barra solta com as duas pontas, a carcela, o corte dos ombros
    ab = lambda a: abs(math.atan2(math.sin(a), math.cos(a)))
    fim = lambda a: lk(ab(a), [(0, -0.045), (0.07, -0.05), (0.3, -0.115), (0.42, -0.12), (0.8, -0.07), (1.4, -0.03), (1.9, -0.045), (2.6, -0.1), (3.14, -0.105)])
    C.fralda('barraC', lambda p: lin('#aeaba4').lerp(lin('#c3c0b9'), smoothstep(0.14, 0.04, (p.z - hz) / H)), SOMBRA, fim, topo=0.17, folga=0.008, forte=1.7)
    TB = arvores(C.part('barraC'), C.shirt)
    g = [[C.sup(TB, 0.17 * (u / 4 - 0.5), 0.555 - 0.59 * v / 26, 0.006) for u in range(5)] for v in range(27)]
    C.vc('carcela', shell_grid(g, 0.006 * H), '#dedbd5', 'pano', C.WC, forte=1.2)
    for q in (1, -1):
        C.vc(f'carcP{q}', rod([r[2 + 2 * q] for r in g], 0.0026 * H, 4), SOMBRA, 'pano', C.WC)
    C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TB, 0.0, z, 0.012)), (0.0078 * H, 0.005 * H, 0.0078 * H), 10, 5) for z in (0.5, 0.41, 0.32, 0.23, 0.14, 0.05, -0.02)]), '#8f8c88', 'metal', C.WC)
    # o COLARINHO: pé de gola e as duas pontas; o do Luciano abre
    ab0 = 0.42 if luc else 0.16
    if luc:
        C.decote(lambda z: lk(z, [(0.5, 0.05), (0.55, 0.26), (0.6, 0.55), (0.63, 0.7)]), 0.5, 0.598, off=0.003)
    C.gola('colarinho', '#dedbd5', SOMBRA, [(0.59, 0.095, 0.092, 0.02), (0.635, 0.086, 0.084, 0.015), (0.672, 0.082, 0.082, 0.01), (0.682, 0.09, 0.091, 0.012), (0.655, 0.104, 0.107, 0.025), (0.615, 0.118, 0.12, 0.045)], a0=ab0, thick=0.007)
    for q in (1, -1):
        base = [P(math.sin(q * a) * 0.093, -math.cos(a) * 0.096, 0.672 - 0.02 * math.cos(a)) for a in (ab0, ab0 + 0.25, ab0 + 0.5, ab0 + 0.75)]
        ponta = C.sup(T0, q * (ab0 + 0.36), 0.548, 0.016)
        lado = [ponta, ponta.lerp(C.sup(T0, q * (ab0 + 0.62), 0.575, 0.016), 0.35), C.sup(T0, q * (ab0 + 0.66), 0.582, 0.015), P(math.sin(q * (ab0 + 0.85)) * 0.12, -math.cos(ab0 + 0.85) * 0.122, 0.612)]
        gg = [[a_.lerp(c_, j / 5) + D(q * (ab0 + 0.4)) * 0.012 * H * math.sin(math.pi * j / 5) for a_, c_ in zip(base, lado)] for j in range(6)]
        C.vc(f'pontaG{q}', shell_grid(gg if q > 0 else [r[::-1] for r in gg], 0.007 * H), '#dedbd5', 'pano', C.WC, sub=1, forte=0.9)
        C.vc(f'pontaGf{q}', rod([r[0] for r in gg] + [p for p in gg[-1]], 0.0026 * H, 4), SOMBRA, 'pano', C.WC)

    # ============================================================ as MANGAS estampadas: brancas em cima do ombro, as flores vinho da costura para baixo
    for side in ('L', 'R'):
        s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
        sx = 1 if side == 'L' else -1
        # (2026-12-25) justa até o pulso, como nas artes: larga demais ela inchava no cotovelo dobrado e engolia o antebraço
        kw = dict(ate=0.93, r=(0.0655, 0.0605, 0.0535, 0.0455), dobras=0.75, target=3000, ombro=0.022, junta=0.039)
        co, no = Vector((s.x - sx * 0.04 * H, 0, s.z - 0.03 * H)), Vector((sx * 0.927, 0, -0.376)).normalized()  # a costura do ombro
        o = C.manga(side, BRANCO, nome='ombreira', **kw)
        C.fatia(o, co, no)
        o = C.manga(side, BRANCO, nome='manga', **kw)
        TM = arvores(o)
        aro = []
        for k in range(33):  # a costura: o aro em volta da cava
            d = Vector((sx * 0.376 * math.sin(k / 32 * TAU), math.cos(k / 32 * TAU), 0.927 * math.sin(k / 32 * TAU)))
            hit = TM[0].ray_cast(co + d * 0.2 * H, -d)[0]
            if hit:
                aro.append(hit + d * 0.001 * H)
        C.fatia(o, co, -no)
        C.uv_braco(o, side)
        o.data.materials.clear(); o.data.materials.append(m['flores'])
        if len(aro) > 20:
            C.vc('cava' + side, rod(aro, 0.0034 * H, 5, caps=False), SOMBRA, 'pano', arma(side))
        at = lambda t: e.lerp(h, t * 2 - 1)
        ring = lambda t, r: [at(t) + D(q / 26 * TAU) * r * H for q in range(27)]
        C.vc('punho' + side, shell_grid([ring(0.875, 0.047), ring(0.878, 0.0545), ring(0.93, 0.0535), ring(0.985, 0.0515), ring(0.992, 0.049), ring(0.992, 0.036)], 0.006 * H), CINZA, 'pano', arma(side), forte=1.2)
        C.vc('punhoB' + side, merge(ellipsoid(tuple(at(0.935) + D(sx * 1.9) * 0.0545 * H), (0.007 * H, 0.007 * H, 0.007 * H), 8, 5)), '#e6e3dc', 'metal', arma(side))

    # ============================================================ CABELO crespo curtinho: a massa cheia, o contorno de navalha
    low = lambda a: lk(abs(a), [(0, 38), (22, 38.5), (38, 37), (46, 33), (49, 14), (56, 10), (66, 9), (74, 2), (84, 0), (100, 4), (112, -10), (130, -27), (180, -34)])
    gr, NA, NE = [], 120, 22
    for i in range(NE + 1):
        t = i / NE
        row = []
        for j in range(NA + 1):
            a = -180 + 360 * j / NA
            d = C.dir(a, low(a)).slerp(Vector((0, 0.12, 1)).normalized(), t ** 0.95 * 0.995).normalized()
            vol = 0.004 + 0.036 * smoothstep(0.0, 0.3, t) + 0.018 * smoothstep(0.2, 1.0, t)
            row.append(C.at(d, vol))
        row[-1] = row[0].copy()
        gr.append(row)
    o = C.vc('crespo', shell_grid(gr, 0.006 * H), CAB, 'pelo', region='head', forte=0.6)
    C.solda(o)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True, smooth=0.4)
    bm.to_mesh(o.data); bm.free()
    borda = lambda p: smoothstep(0.158, 0.172, (p - hc).length / H)
    relief(o, lambda p: 0.0042 * H * borda(p) * (n3(p, 62) + 0.6 * n3(p, 120)))  # os cachinhos miúdos
    C.pinta(o, lambda p: lin('#120c0a').lerp(lin('#33241d'), smoothstep(-0.25, 0.45, n3(p, 62))), 1.6, 0.05)
    # os dois ANÉIS dos rituais na mão direita
    hR = sk['handR']
    for i, dz in enumerate((-0.035, -0.05)):
        c = hR + Vector((0.0, -0.012 * H + i * 0.014 * H, dz * H))
        b.add(f'anel{i}', rod([(c.x + math.sin(a) * 0.0125 * H, c.y + math.cos(a) * 0.0125 * H, c.z) for a in [j / 12 * TAU for j in range(13)]], 0.003 * H, 4, caps=False), m['anel'], region='eR', subdiv=0)
    # ============================================================ LUCIANO: a BANDOLEIRA da M4 pendurada nos dois ombros
    if luc:
        TT = arvores(C.shirt, C.part('barraC'), C.part('ombreiraL'), C.part('ombreiraR'))
        pts = [C.sup(TT, a, z, 0.012) for a, z in ((0.62, 0.55), (0.66, 0.45), (0.5, 0.3), (0.25, 0.17), (-0.15, 0.07), (-0.7, 0.02), (-1.4, 0.05), (-2.1, 0.17), (-2.7, 0.33), (math.pi - 0.1 + 0.0, 0.42), (2.75, 0.5), (2.45, 0.575))]
        C.fita('bandoleira', pts + [P(0.108, 0.02, 0.625), P(0.108, -0.03, 0.62), pts[0]], 0.022, '#19191c', 'couro', wf=C.WC, n=64, fl=0.16)
        C.vc('bandoleiraF', gira(rod([Vector((x * H, 0, y * H)) for x, y in ((-0.02, -0.013), (0.02, -0.013), (0.02, 0.013), (-0.02, 0.013), (-0.02, -0.013))], 0.0042 * H, 5), 0.6, C.sup(TT, 0.6, 0.38, 0.02)), '#6d6f75', 'metal', C.WC)
    C.fim(OUT, {'shirt': 6200, 'crespo': 6000, 'barraC': 2600})
