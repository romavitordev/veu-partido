"""
ERIN PARKER (Desconjuração, engenheira de explosivos) — public/models/erin.glb (1,70 m)
Refeita em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Erin Parker" (as miniaturas parada e em combate, a promocional e a
de Arquivos Secretos):
  · cabelo RUIVO repartido no meio, as mechas da frente passando do queixo e o resto preso num coque baixo; sardas;
  · ÓCULOS de piloto grandes na testa, de borracha preta e lentes verde-escuras, com a tira por cima do cabelo;
  · blusa verde-oliva de decote em V, top preto cruzado por cima e o COLETE-espartilho de lona com dois bolsos grandes;
  · jaqueta preta curta e aberta, lapela larga, mangas dobradas no cotovelo mostrando o avesso;
  · cinto e abas de lona no quadril; no lado direito a chave inglesa; no esquerdo a granada M24 de cabo e, na coxa, as três
    granadas de carinha (azul, amarela e a do coração vermelho);
  · luva oliva sem dedos na mão esquerda; no pulso direito o relógio, a pulseira vinho e a de tachas;
  · calça preta gasta, coturnos oliva-marrom de cadarço.
As adagas, a escopeta, a granada da mão e a máscara de gás são de código (models/props.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'erin.glb'
random.seed(2407)
PELE, OLIVA, OLIVA_D, LONA, LONA_D, PRETO, JAQ, JAQ_D, AVESSO, CAL, BOTA, COURO, ACO = '#eac2a8', '#5f5a34', '#3f3c22', '#5c5634', '#3a3722', '#1c1c20', '#34363b', '#1f2024', '#666a6e', '#28282d', '#4a4027', '#3a2a1e', '#a9abb0'
C = Corpo('erin', (0.9, 0.9, 0.945), PELE, None,
          [(-0.06, 0.16, 0.12), (0.0, 0.156, 0.116), (0.08, 0.139, 0.106), (0.17, 0.127, 0.1), (0.26, 0.138, 0.104), (0.36, 0.158, 0.112), (0.44, 0.167, 0.112), (0.52, 0.157, 0.1), (0.565, 0.116, 0.086), (0.605, 0.07, 0.068), (0.62, 0.064, 0.062)],
          nu=True, peito=0.03, arm_r=(0.052, 0.043, 0.036), leg_r=(0.081, 0.063, 0.05), head_r=(0.131, 0.142, 0.156), neck_r=0.05, maos={'L': 'luva'},
          mats=lambda: {'luva': vcol_material('gloves_erin', 0.85), 'lente': material('fine_lente_erin', '#1f3a30', 0.12, emission='#0d2a20', strength=0.25), 'brilho': material('fine_brilho_erin', '#b9e0cf', 0.15, emission='#8fc4b0', strength=0.4)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
rnd = random.Random(8)
T0 = arvores(C.shirt)

# ================================================================ BLUSA oliva em V, com as dobras cruzadas, e o TOP preto


def zona(baixo, frente, inc, costas, cava=0.142):
    def f(p):
        x, z = abs(p.x) / H, (p.z - hz) / H
        if not baixo < z < 0.606 or (z > 0.455 and x > cava - 0.35 * max(0.0, z - 0.5)):
            return False
        return z < (frente + inc * x if p.y < 0 else costas + 0.4 * x)
    return f


o = b.add('blusa', clothe(C.shirt, zona(-0.05, 0.43, 1.7, 0.57, 0.155), 0.008 * H, cuts=1), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, OLIVA, 1.5)
T1 = arvores(C.shirt, o)
for q in (1, -1):  # a gola da blusa: duas pregas grossas que cruzam no V
    for i, (x0, z0, w) in enumerate(((0.0, 0.425, 0.0135), (0.004, 0.405, 0.0125), (0.01, 0.385, 0.0115))):
        pts = [C.sup(T1, q * a, z, 0.004) for a, z in ((-0.05 + x0 * 3, z0), (0.22, z0 + 0.055), (0.45, z0 + 0.105), (0.72, z0 + 0.15))] + [P(q * (0.098 + 0.008 * i), -0.02, 0.612 - 0.008 * i)]
        C.vc(f'prega{q}{i}', rod([catmull(pts, k / 18) for k in range(19)], w * H, 6, flat=(outward((0, 0)), 0.42)), OLIVA if i != 1 else '#6b663c', 'pano', C.WC, forte=1.0)
o = b.add('top', clothe(C.shirt, lambda p: zona(0.315, 0.375, 1.25, 0.52, 0.15)(p), 0.0165 * H, cuts=1), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, PRETO, 1.5)
T2 = arvores(C.shirt, C.part('blusa'), o)
for q in (1, -1):
    C.vc(f'topB{q}', rod(C.trilho(T2, ((0.0, 0.372), (q * 0.3, 0.42), (q * 0.62, 0.485), (q * 0.95, 0.53)), 16, 0.003), 0.0062 * H, 6, flat=(outward((0, 0)), 0.5)), '#33343a', 'pano', C.WC)

# ================================================================ COLETE-espartilho de lona: gomos, dois bolsos grandes, passadores
cz = [0.33, 0.31, 0.26, 0.21, 0.16, 0.11, 0.065, 0.045]
C.vc('colete', shell_grid([[C.sup(T2, q / 72 * TAU, z + 0.012 * math.cos(q / 72 * TAU) * (1 if z > 0.3 else 0), 0.013 + 0.0035 * abs(math.sin(q / 72 * TAU * 5))) for q in range(73)] for z in cz], 0.007 * H), LONA, 'pano', C.WC, forte=1.5, var=0.14)
TC = arvores(C.part('colete'), C.shirt)
C.vc('coleteB', merge(*[rod([C.sup(TC, q / 60 * TAU, z + (0.012 * math.cos(q / 60 * TAU) if z > 0.3 else 0), 0.0005) for q in range(61)], 0.006 * H, 6, caps=False) for z in (0.327, 0.052)]), LONA_D, 'pano', C.WC)
C.vc('coleteV', merge(*[rod([C.sup(TC, a, z, 0.0015) for z in (0.32, 0.25, 0.18, 0.11, 0.06)], 0.004 * H, 5) for a in (0.0, 0.92, -0.92, 1.7, -1.7, 2.5, -2.5, math.pi)]), LONA_D, 'pano', C.WC)
C.vc('ilhos', merge(*[ellipsoid(tuple(C.sup(TC, s * 0.075, z, 0.003)), (0.0052 * H, 0.004 * H, 0.0052 * H), 8, 4) for s in (1, -1) for z in (0.3, 0.262, 0.224, 0.186, 0.148, 0.11)]), ACO, 'metal', C.WC)
C.vc('cordaoC', merge(*[rod([C.sup(TC, s * 0.075, z, 0.005), C.sup(TC, 0, z - 0.019, 0.007), C.sup(TC, -s * 0.075, z - 0.038, 0.005)], 0.003 * H, 4) for s in (1, -1) for z in (0.3, 0.262, 0.224, 0.186, 0.148)]), '#2a281d', 'couro', C.WC)
for q in (1, -1):
    C.bolsa(f'bolso{q}', q * 0.5, C.sup(TC, q * 0.5, 0.195, 0.0), 0.104, 0.125, 0.044, LONA, '#686139', debrum=LONA_D, cravo=ACO, wf=C.WC)
    C.bolsa(f'lado{q}', q * 1.32, C.sup(TC, q * 1.32, 0.17, 0.0), 0.075, 0.1, 0.034, LONA_D, LONA, debrum='#2f2c1b', cravo=ACO, wf=C.WC)

# ================================================================ CALÇA preta gasta e COTURNOS
C.calca(CAL, r=(0.09, 0.086, 0.07, 0.058), quadril=(0.166, 0.13, 0.108), barra=0.72, embola=1.2, dobras=1.25)
C.calcado(BOTA, '#22201a', cano=0.105, biqueira='#3a321f', cadarco='#c0a878', r_cano=0.055, boca='#5b5033', alto_sola=0.032)
for side in ('L', 'R'):  # o pano gasto: rasgões finos na coxa e no joelho
    k, l = sk['k' + side], sk['l' + side]
    TP, s = arvores(C.calcas[side]), (1 if side == 'L' else -1)
    r_ = []
    for a, z, w in ((0.3 * s, 0.13, 0.5), (0.1 * s, 0.09, 0.62), (0.45 * s, 0.03, 0.55), (0.0, -0.01, 0.7), (0.25 * s, -0.06, 0.5), (0.9 * s, 0.06, 0.4), (-0.5 * s, 0.1, 0.35)):
        zz = (k.z - hz) / H + z
        r_.append(rod([C.sup(TP, a + w * (i / 6 - 0.5), zz + 0.004 * math.sin(i * 0.9 + a * 9), 0.0012, (k.x, k.y)) for i in range(7)], [0.0008 * H, 0.003 * H, 0.0042 * H, 0.0046 * H, 0.004 * H, 0.003 * H, 0.0008 * H], 5, flat=(outward((k.x, k.y)), 0.4)))
    C.vc('gasto' + side, merge(*r_), '#45454b', 'pano', lambda p, g='leg' + side: auto_weights(sk, p, g), var=0.2)

# ================================================================ CINTO e ABAS de lona nos quadris, com bolso e pesponto
TQ = arvores(C.quadril, C.shirt, C.part('blusa'), *C.calcas.values())
C.cinto('cinto', 0.03, 0.042, COURO, objs=arvores(C.part('colete'), C.quadril, C.shirt), off=0.008)
TB = arvores(C.part('cinto'))
C.vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.026, -0.02), (0.026, -0.02), (0.026, 0.02), (-0.026, 0.02), (-0.026, -0.02))], 0.0048 * H, 6), 0, C.sup(TB, 0, 0.03, 0.006)), ACO, 'metal', C.WT)
za = lambda a: -0.135 - 0.03 * math.cos(2 * a + math.pi) - 0.012 * math.sin(a)
C.solta('abaT', LONA, [(0.03, 0.17, 0.134), (-0.05, 0.196, 0.158), (-0.15, 0.212, 0.172)], fim=lambda a: za(a), vao=lambda z: lk(z, [(-0.16, 0.13), (0.03, 0.02)]), dobra=0.009, nd=7, thick=0.009, n=84, m=14, wf=C.WS, forte=1.5, rasga=0.012, dente=0.09)
TA = arvores(C.part('abaT'))
C.vc('abaB', rod([C.sup(TA, a, za(a) + 0.014, 0.002) for a in [0.14 + (TAU - 0.28) * i / 70 for i in range(71)]], 0.0042 * H, 5), LONA_D, 'pano', C.WS)
for q in (1, -1):
    pts = [C.sup(TA, q * a, z, 0.0035) for a, z in ((0.5, -0.01), (0.56, -0.05), (0.75, -0.085), (1.1, -0.1), (1.45, -0.085), (1.62, -0.045), (1.66, 0.0))]
    C.vc(f'abaP{q}', rod([catmull(pts, i / 30) for i in range(31)], 0.0036 * H, 5), LONA_D, 'pano', C.WS)
    C.vc(f'abaC{q}', C.costura([catmull([p * 1.0 + UP * 0.009 * H for p in pts], i / 40) for i in range(41)], 0.0018), '#8f875a', 'pano', C.WS)
    C.vc(f'abaR{q}', merge(*[ellipsoid(tuple(C.sup(TA, q * a, 0.0, 0.004)), (0.006 * H, 0.0045 * H, 0.006 * H), 8, 4) for a in (0.42, 0.85, 1.25)]), ACO, 'metal', C.WS)

# a CHAVE INGLESA no quadril direito e a M24 no esquerdo
TX = arvores(C.part('abaT'), C.part('cinto'))
c = C.sup(TX, -1.02, -0.055, 0.018)
ch = lambda x, z: Vector((x * H, 0, z * H))
C.vc('chave', gira(merge(rod([ch(0.002, -0.085), ch(0, 0.0), ch(0, 0.06)], 0.0085 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.5)),
                         rod([ch(-0.017, 0.105), ch(-0.021, 0.082), ch(-0.008, 0.064), ch(0.01, 0.064), ch(0.021, 0.082), ch(0.015, 0.105)], 0.0088 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.55)),
                         rod([ch(0.014 * math.cos(t), -0.095 + 0.014 * math.sin(t)) for t in [i / 12 * TAU for i in range(13)]], 0.0062 * H, 5, caps=False)), -1.02, c), ACO, 'metal', C.WS, var=0.12)
C.vc('chavePr', rod([C.sup(TX, a, z, 0.03 if abs(a + 1.02) < 0.08 else 0.004) for a, z in ((-0.86, 0.0), (-0.96, -0.004), (-1.02, -0.005), (-1.08, -0.004), (-1.18, 0.0))], 0.0095 * H, 6, flat=(outward((0, 0)), 0.35)), COURO, 'couro', C.WS)
c = C.sup(TX, 1.28, -0.02, 0.034)
C.vc('m24', gira(tube([(0, 0, z * H, r * H, r * H) for z, r in ((0.005, 0.0), (0.005, 0.029), (0.012, 0.031), (0.062, 0.031), (0.068, 0.028), (0.068, 0.0))], 18), 1.28, c), '#6d7170', 'metal', C.WS, var=0.14)
C.vc('m24A', gira(merge(tube([(0, 0, z * H, 0.0325 * H, 0.0325 * H) for z in (0.052, 0.058)], 18), tube([(0, 0, z * H, 0.0325 * H, 0.0325 * H) for z in (0.016, 0.021)], 18)), 1.28, c), '#3f4342', 'metal', C.WS)
C.vc('m24C', gira(tube([(0, 0, z * H, r * H, r * H) for z, r in ((0.01, 0.0125), (-0.06, 0.0115), (-0.13, 0.0125), (-0.14, 0.0165), (-0.156, 0.0165), (-0.16, 0.0))], 12), 1.28, c), '#8a5f35', 'couro', C.WS, var=0.2)

# as três GRANADAS de carinha penduradas na coxa esquerda
l, k = sk['lL'], sk['kL']
ex = l.lerp(k, 0.45)
TL = arvores(C.calcas['L'])
wl = lambda p: auto_weights(sk, p, 'legL')
zc = (ex.z - hz) / H
C.vc('coxaT', shell_grid([[C.sup(TL, q / 26 * TAU, zc + dz + 0.012 * math.sin(q / 26 * TAU), 0.006, (ex.x, ex.y)) for q in range(27)] for dz in (0.017, -0.017)], 0.006 * H), COURO, 'couro', wl, var=0.16)
for i, (a, cor) in enumerate(((0.1, '#3a78b8'), (0.62, '#d8a22c'), (1.14, '#c0282c'))):
    c = C.sup(TL, a, zc - 0.035 - 0.006 * i, 0.028, (ex.x, ex.y))
    C.vc(f'gra{i}', gira(ellipsoid((0, 0, 0), (0.029 * H, 0.028 * H, 0.033 * H), 14, 9), a, c), '#2f3230', 'couro', wl)
    C.vc(f'graT{i}', gira(merge(tube([(0, 0, z * H, 0.011 * H, 0.011 * H) for z in (0.028, 0.045)], 10), rod([ch(0.0, 0.045), ch(0.018, 0.042), ch(0.024, 0.02)], 0.004 * H, 5)), a, c), ACO, 'metal', wl)
    f = lambda x, z, y=-0.0275: Vector((x * H, y * H, z * H))
    if i < 2:  # a carinha: o disco, os olhos e a boca
        C.vc(f'graD{i}', gira(ellipsoid(tuple(f(0, 0, -0.0225)), (0.019 * H, 0.0085 * H, 0.019 * H), 16, 6), a, c), cor, 'couro', wl, var=0.0, forte=0.0)
        C.vc(f'graO{i}', gira(merge(*[ellipsoid(tuple(f(s * 0.0065, 0.006, -0.0308)), (0.0024 * H, 0.0015 * H, 0.0034 * H), 6, 4) for s in (1, -1)], rod([f(math.sin(t) * 0.0105, -math.cos(t) * 0.0095, -0.0304) for t in [-1.1 + 2.2 * j / 6 for j in range(7)]], 0.0016 * H, 4)), a, c), '#17181a', 'couro', wl)
    else:  # o coração
        cor_ = [f(0.0175 * math.sin(t) ** 3, 0.0011 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)), -0.0285) for t in [j / 28 * TAU for j in range(29)]]
        C.vc(f'graD{i}', gira(shell_grid([[f(0, 0.001, -0.031).lerp(p, u) for p in cor_] for u in (0.02, 0.6, 1.0)], 0.003 * H), a, c), cor, 'couro', wl, var=0.0, forte=0.0)

# ================================================================ JAQUETA preta curta, aberta, de lapela larga e manga dobrada
C.coat(0.05, 0.16, [(-0.06, 1.12), (0.08, 1.0), (0.2, 0.86), (0.33, 0.74), (0.45, 0.66), (0.52, 0.66), (0.6, 0.8)], m['pano'], m['pano'], lap=0.6, thick=0.012, mangas=False, solto=0.019, folds=1.3,
       barra=lambda a: 1.0 + (1.7 * smoothstep(0.0, 1.0, math.sin(a)) * smoothstep(-0.3, 0.6, math.cos(a))))
o = C.part('coat')
C.pinta(o, JAQ, 1.8, 0.1)
for v, c_ in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c_.color = [q * 0.4 for q in c_.color[:3]] + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), '#4b4e54', 0.4)
C.lapel(0.565, 0.18, 0.62, m['pano'], m['pano'])
C.collar(m['pano'], m['pano'], a0=0.86, up=-0.012)
for n in ('lapel1', 'lapel-1', 'coatCollar'):
    C.pinta(C.part(n), '#43464c', 1.2)
for n in ('lapelEdge1', 'lapelEdge-1', 'coatCollarEdge'):
    C.pinta(C.part(n), '#6b6f75', 0.3)
TJ = arvores(C.part('coat'))
C.vc('jaqC', merge(*[C.costura(C.trilho(TJ, pts, 30, 0.0035), 0.002) for pts in (((1.55, 0.5), (1.62, 0.3), (1.6, 0.1)), ((-1.55, 0.5), (-1.62, 0.3), (-1.6, 0.1)), ((1.9, 0.44), (math.pi, 0.425), (TAU - 1.9, 0.44)), ((1.12, 0.12), (1.3, 0.14), (1.5, 0.12)), ((-1.12, 0.12), (-1.3, 0.14), (-1.5, 0.12)))]), '#6b6f75', 'pano', C.WC)
for side in ('L', 'R'):
    C.manga(side, JAQ, ate=0.5, r=(0.066, 0.067, 0.067, 0.066), dobras=1.6, target=2000, ombro=0.022, junta=0.036)
    e, h, s_ = sk['e' + side], sk['hand' + side], sk['s' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    at = lambda t: e.lerp(h, t) if t >= 0 else e.lerp(s_, -t)
    anel = lambda t, r, n=26: [at(t) + D(q / n * TAU) * (r + 0.0022 * math.sin(q * 1.3)) * H + UP * 0.006 * H * math.sin(q / n * TAU + 1) for q in range(n + 1)]
    C.vc('dobra' + side, shell_grid([anel(-0.14, 0.066), anel(-0.12, 0.0735), anel(-0.02, 0.0755), anel(0.07, 0.074), anel(0.085, 0.066)], 0.008 * H), AVESSO, 'pano', wf, forte=1.2, var=0.14)
    C.vc('dobraF' + side, merge(rod(anel(-0.13, 0.071), 0.0042 * H, 5, caps=False), rod(anel(0.082, 0.071), 0.0042 * H, 5, caps=False), C.costura(anel(-0.03, 0.0785, 40), 0.002)), JAQ_D, 'pano', wf)

# ================================================================ LUVA oliva sem dedos (esquerda) e as pulseiras (direita)
h = sk['handL']
cp, cl, cb = lin(PELE), lin('#6c6538'), lin('#3e3a20')
C.pinta(C.part('handL'), lambda p, z=h.z: cl if (p.z - z) / H > -0.055 else (cb if (p.z - z) / H > -0.062 else cp), 1.0)
wl = lambda p: auto_weights(sk, p, 'armL')
C.vc('luvaP', shell_grid([[h + UP * z * H + D(q / 20 * TAU) * r * H for q in range(21)] for z, r in ((0.075, 0.042), (0.07, 0.0455), (0.03, 0.0455), (0.005, 0.044))], 0.004 * H), '#6c6538', 'couro', wl, var=0.16, forte=1.0)
C.vc('luvaT', merge(*[rod([h + UP * z * H + D(q / 20 * TAU) * 0.0475 * H for q in range(21)], 0.0062 * H, 6, caps=False, flat=(outward((h.x, h.y)), 0.5)) for z in (0.058, 0.026)]), '#2d2a19', 'couro', wl)
h = sk['handR']
wr = lambda p: auto_weights(sk, p, 'armR')
C.vc('tachas', shell_grid([[h + UP * z * H + D(q / 20 * TAU) * 0.043 * H for q in range(21)] for z in (0.088, 0.062)], 0.0055 * H), PRETO, 'couro', wr)
C.vc('tachasP', merge(*[cone(tuple(h + UP * 0.075 * H + D(q / 9 * TAU) * 0.044 * H), tuple(h + UP * 0.075 * H + D(q / 9 * TAU) * 0.057 * H), 0.0052 * H, 6) for q in range(9)]), ACO, 'metal', wr)
C.vc('vinho', merge(*[rod([h + UP * (0.048 - 0.009 * i) * H + D(q / 20 * TAU) * (0.0425 + 0.0012 * math.sin(q * 2.2 + i)) * H for q in range(21)], 0.0048 * H, 5, caps=False) for i in range(2)]), '#7a1c2a', 'couro', wr)
C.vc('relogio', shell_grid([[h + UP * z * H + D(q / 20 * TAU) * 0.0425 * H for q in range(21)] for z in (0.029, 0.012)], 0.005 * H), COURO, 'couro', wr)
C.vc('relogioM', C.disco(h + UP * 0.02 * H + D(-1.4) * 0.044 * H, D(-1.4), 0.0155 * H, ((1.0, 0.0), (1.0, 0.007), (0.8, 0.008), (0.05, 0.008)), 18), '#d8d6cc', 'metal', wr)

# ================================================================ CABELO ruivo: risca no meio, preso num coque baixo, mechas na frente
C.hair_tools((8, 66))
CAB, CAB_R, CAB_C = '#c8683a', '#7c3517', '#e39058'
low = lambda a: lk(abs(a), [(0, 50), (20, 46), (44, 26), (62, 8), (80, 0), (100, -8), (130, -24), (180, -34)])
C.calota(low, '#a34e26', 0.03)
co = hc + Vector((0, 0.168 * H, -0.135 * H))  # o coque, na nuca
M = []
i = 0
for t0, off, r, passo in ((0.55, 0.018, 0.0195, 9), (0.2, 0.03, 0.021, 10)):  # tudo puxado da risca para a nuca
    a = 52
    while a <= 308:
        i += 1
        q = a if a <= 180 else a - 360
        s = 1 if q >= 0 else -1
        el = lk(abs(q), [(50, 34), (80, 18), (120, 14), (180, 20)]) + random.uniform(-4, 4)
        p1, p2 = C.from_part(q, el, t0, off), C.on(q, el, off + 0.008)
        nuca = lk(abs(q), [(50, 128), (90, 146), (130, 162), (180, 180)]) * s
        p3 = C.on((q + nuca) / 2, (el - 26) / 2 + lk(abs(q), [(50, -2), (180, -4)]), off + 0.006)
        M.append(C.lock([p1, p2, p3, C.on(nuca, -26, off), co + (C.on(nuca, -26, off) - co) * 0.35], r * random.uniform(0.88, 1.1), 6, 0.42, r0=0.6, tip=0.3, m=14))
        a += passo
for k in range(11):  # o coque: mechas enroladas
    f = k / 11 * TAU
    u, v = Vector((math.cos(f), 0, math.sin(f))), Vector((-math.sin(f), 0, math.cos(f)))
    M.append(C.lock([co + u * 0.012 * H - Vector((0, 0.02, 0)) * H, co + u * 0.045 * H + v * 0.012 * H + Vector((0, 0.012, 0)) * H, co + u * 0.038 * H + v * 0.05 * H + Vector((0, 0.042, 0)) * H, co + v * 0.03 * H + Vector((0, 0.058, 0)) * H], 0.0225, 7, 0.55, r0=0.8, tip=0.3))
for a, da in ((150, 6), (180, 0), (-155, -4), (168, 3)):  # fios soltos embaixo do coque
    M.append(C.mecha(a, -0.27 + random.uniform(-0.02, 0.03), 0.0105, onda=0.012, fase=a, off=0.012, rx=0.1, ry=0.13, el=-10, t0=0.7, da=da))
for q in (1, -1):  # as mechas da frente: saem da risca, passam pela têmpora e caem até a clavícula
    for a, zf, r, on_, da in ((38, -0.335, 0.026, 0.012, 6), (46, -0.36, 0.0285, 0.014, 4), (55, -0.32, 0.0275, 0.012, 0), (64, -0.27, 0.0255, 0.01, -2), (72, -0.2, 0.022, 0.01, -4), (32, -0.24, 0.0165, 0.012, 9), (50, -0.29, 0.024, 0.016, 8)):
        M.append(C.mecha(q * a, zf + random.uniform(-0.015, 0.015), r, onda=on_, fase=a * 0.31 + q, off=0.024, rx=0.15, ry=0.158, el=40, t0=0.12, da=q * da, m=18))
    for a0, a1, e1 in ((14, 30, 22), (22, 42, 8), (30, 50, 14)):  # a raiz por cima da testa
        M.append(C.lock([C.on(8 + (a0 * q - 8) * 0.35, 66, 0.024), C.on(q * a0, 56, 0.034), C.on(q * (a0 + a1) / 2, (52 + e1) / 2 + 5, 0.032), C.on(q * a1, e1, 0.02)], 0.016, 6, 0.42, r0=0.65, tip=0.08))
claras = {k for k in range(len(M)) if rnd.random() < 0.27}  # as mechas mais claras da arte
C.cabelo([x for k, x in enumerate(M) if k not in claras], CAB, raiz=CAB_R)
C.cabelo([x for k, x in enumerate(M) if k in claras], CAB_C, nome='cabeloC', raiz='#a5522a')

# ================================================================ ÓCULOS de piloto na testa
TH = arvores(C.part('hair_cap'), C.part('cabelo'), C.part('cabeloC'), C.head)
zO = 0.136
cent = []
for q in (1, -1):
    n = Vector((q * 0.36, -1, 0.62)).normalized()
    c = hc + Vector((q * 0.062 * H, -0.142 * H, zO * H))
    cent.append((c, n))
    C.vc(f'oculos{q}', C.disco(c, n, 0.05 * H, ((1.1, -0.045), (1.26, -0.014), (1.24, 0.012), (1.08, 0.02), (0.98, 0.016), (0.95, 0.004)), 30, 0.003), '#2b2d29', 'couro', region='head', forte=1.0)
    C.vc(f'oculosA{q}', C.disco(c, n, 0.05 * H, ((1.06, 0.019), (1.1, 0.024), (1.02, 0.026), (0.97, 0.021)), 30, 0.002), '#6a6d66', 'metal', region='head')
    Q_ = Vector((0, 0, 1)).rotation_difference(n)
    v_, f_, u_ = ellipsoid((0, 0, 0), (0.0495 * H, 0.0495 * H, 0.013 * H), 26, 7, math.pi / 2)
    b.add(f'lente{q}', ([tuple(c + n * 0.009 * H + Q_ @ Vector(k_)) for k_ in v_], f_, u_), m['lente'], region='head', subdiv=0)
    u = n.cross(UP).normalized(); v = u.cross(n)
    b.add(f'brilho{q}', merge(*[rod([c + (u * math.cos(t) * -rr + v * math.sin(t) * rr) * 0.05 * H + n * 0.0205 * H for t in [0.7 + 0.95 * j / 8 for j in range(9)]], [0.001 * H, 0.003 * H, 0.0042 * H, 0.0044 * H, 0.0044 * H, 0.004 * H, 0.0034 * H, 0.002 * H, 0.001 * H], 5, flat=(lambda p, n=n: n, 0.4)) for rr in (0.6,)]), m['brilho'], region='head', subdiv=0)
    C.vc(f'parafuso{q}', merge(*[ellipsoid(tuple(c + (u * math.cos(t) + v * math.sin(t)) * 0.0585 * H + n * 0.013 * H), (0.004 * H,) * 3, 7, 4) for t in (0.3, 2.8, 4.7)]), ACO, 'metal', region='head')
a_, d_ = cent[0][0], cent[1][0]
C.vc('ponte', merge(*[rod([a_.lerp(d_, t) + Vector((0, -0.012 * H - 0.012 * H * math.sin(math.pi * t), dz * H)) for t in (0.3, 0.42, 0.5, 0.58, 0.7)], 0.0065 * H, 6) for dz in (0.012, -0.002)]), '#1f201d', 'couro', region='head')
tira = lambda dz, off: [C.sup(TH, a, (hc.z - hz) / H + lk(abs(math.atan2(math.sin(a), math.cos(a))), [(0.5, zO), (1.2, zO - 0.035), (2.0, 0.055), (3.15, 0.03)]) + dz, off, None, 0.6) for a in [0.62 + (TAU - 1.24) * i / 44 for i in range(45)]]
C.vc('tiraO', shell_grid([tira(0.017, 0.003), tira(0.012, 0.007), tira(-0.012, 0.007), tira(-0.017, 0.003)], 0.004 * H), '#26271f', 'couro', region='head', var=0.14)
C.vc('tiraOc', merge(C.costura(tira(0.01, 0.0115), 0.0016), C.costura(tira(-0.01, 0.0115), 0.0016)), '#5b5d4b', 'couro', region='head')
C.fim(OUT, {'blusa': 1800, 'top': 1400, 'abaT': 2400})
