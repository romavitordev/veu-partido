"""
CLARISSA LEÃO (CALAMIDADE) — public/models/clarissa_calamidade.glb
Arte de corpo e busto da campanha: o cabelo loiro todo jogado para a DIREITA dela, o lado esquerdo raspado com dois riscos e as argolas
na orelha; camiseta vinho por baixo do colete tático verde-escuro (dois bolsos grandes no peito, a fileira de baixo com abas amarelas e
verdes, as alças com tiras vermelhas); a plaqueta de identificação; os óculos rosa pendurados no colete; o casaco marrom do TRISTAN de
forro de lã branca, só nos ombros; as bandanas AMARELAS nos dois braços; a tatuagem Amaldiçoar Tecnologia no antebraço esquerdo; luvas
verdes sem dedos; calça cinza camuflada com tiras amarelas na coxa e coturnos pretos.
As Uzis, as granadas e a faca da Sam na mão são de código (models/espiasProps.js).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'clarissa_calamidade.glb'
random.seed(9)
R_ = random.uniform
PELE, TEE, COL, COL_C, COL_D, VERM, AMAR, VERDE, CASACO, LA, CAL, ACO, COURO = '#e2b69e', '#5f2f3a', '#34362d', '#454839', '#1f211b', '#7c1a22', '#c9962a', '#35654a', '#5e3b24', '#b9b09c', '#53555a', '#8d9096', '#241f1d'
C = Corpo('clarissa_calamidade', (0.9, 0.9, 0.945), PELE, TEE, [(-0.06, 0.158, 0.118), (0.0, 0.153, 0.113), (0.08, 0.136, 0.103), (0.17, 0.125, 0.098), (0.26, 0.137, 0.103), (0.36, 0.158, 0.111), (0.44, 0.168, 0.112), (0.52, 0.158, 0.1), (0.565, 0.116, 0.086), (0.605, 0.07, 0.068), (0.62, 0.062, 0.06)],
          peito=0.028, dobra=0.5, arm_r=(0.052, 0.044, 0.037), leg_r=(0.08, 0.062, 0.05), head_r=(0.131, 0.142, 0.156), neck_r=0.049, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'luva': vcol_material('gloves_clarissa_calamidade', 0.85), 'lente': material('fine_lente_clarissa', '#a82a4c', 0.12, emission='#8a1c3c', strength=0.5), 'brilho': material('fine_brilho_clarissa', '#ffc4d0', 0.15, emission='#ff9ab0', strength=0.5),
                        'tatu': material('fine_tatu_clarissa', '#17151a', 0.75), 'casaco': vcol_material('coat_clarissa_calamidade', 0.85)})  # o casaco à parte: no especial ela o larga no chão
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
wC, wT, wS = C.WC, C.WT, C.WS
C.pinta(C.shirt, TEE, 1.3, 0.1)

# ================================================================ CALÇA cinza camuflada, folgada, e os COTURNOS
c0, c1, c2 = lin('#5b5d62'), lin('#43464a'), lin('#6d7071')


def camo(p):
    v = n3(p, 9 / H) + 0.5 * n3(p + Vector((3, 1, 7)), 17 / H)
    return c1 if v > 0.26 else (c2 if v < -0.3 else c0)


C.calca(camo, r=(0.1, 0.099, 0.086, 0.073), quadril=(0.168, 0.134, 0.108), barra=0.77, dobras=1.45, embola=1.5)
C.calcado('#232225', '#131215', cano=0.125, biqueira='#2f2d31', cadarco='#4a474c', r_cano=0.057, boca='#38353a', alto_sola=0.036)

# ================================================================ COLETE TÁTICO: a casca, a gola em V, o zíper, os bolsos
T0 = arvores(C.shirt)


def zona(p):
    x, z = abs(p.x) / H, (p.z - hz) / H
    if not 0.075 < z < 0.6 or (z > 0.4 and x > 0.142 - 0.3 * max(0.0, z - 0.47)):
        return False
    return z < (0.452 + 1.35 * x if p.y < 0 else 0.575)


o = b.add('colete', clothe(C.shirt, zona, 0.0165 * H, cuts=1), m['pano'], region='body', subdiv=0, weight_fn=wC)
C.pinta(o, COL, 1.5, 0.1)
T1 = arvores(C.shirt, o)
C.vc('coleteB', rod([C.sup(T1, q / 60 * TAU, 0.088, 0.002) for q in range(61)], 0.0072 * H, 6, caps=False), COL_D, 'pano', wC)
for q in (1, -1):
    C.vc(f'coleteV{q}', rod(C.trilho(T1, ((0.02, 0.445), (q * 0.3, 0.497), (q * 0.62, 0.553), (q * 0.95, 0.588)), 14, 0.002), 0.0066 * H, 6, flat=(outward((0, 0)), 0.6)), COL_C, 'pano', wC)
C.vc('ziper', rod(C.trilho(T1, ((0, 0.44), (0, 0.33), (0, 0.2), (0, 0.095)), 18, 0.002), 0.0085 * H, 6, flat=(outward((0, 0)), 0.45)), COL_D, 'couro', wC)
C.vc('coleteC', merge(*[C.costura(C.trilho(T1, p, 26, 0.002), 0.0018) for p in (((0.1, 0.43), (0.1, 0.3), (0.1, 0.1)), ((-0.1, 0.43), (-0.1, 0.3), (-0.1, 0.1)), ((1.35, 0.4), (1.4, 0.25), (1.35, 0.1)), ((-1.35, 0.4), (-1.4, 0.25), (-1.35, 0.1)))]), '#6a6e5a', 'pano', wC)
for q in (1, -1):  # os bolsos grandes do peito, com a tira vermelha
    c = C.sup(T1, q * 0.52, 0.372, 0.0)
    C.bolsa(f'peito{q}', q * 0.5, c, 0.108, 0.118, 0.045, COL, COL_C, debrum=COL_D, cravo=None, wf=wC)
    TB = arvores(C.part(f'peito{q}'), *[x for x in b.parts if x.name.startswith(f'peito{q}')])
    e = lambda dz, o_=0.0035: C.sup(TB, q * 0.5, 0.372 + dz, o_)
    C.vc(f'tirav{q}', rod([e(z) for z in (0.052, 0.035, 0.015, -0.005, -0.022)], 0.0112 * H, 6, flat=(outward((0, 0)), 0.3)), VERM, 'pano', wC)
    C.vc(f'tiravF{q}', merge(*[ellipsoid(tuple(e(z, 0.007)), (0.0042 * H,) * 3, 7, 5) for z in (0.04, -0.012)]), ACO, 'metal', wC)
for a, w, cor in ((0.24, 0.056, AMAR), (0.66, 0.062, VERDE), (1.14, 0.064, AMAR), (-0.24, 0.056, VERDE), (-0.66, 0.062, AMAR), (-1.14, 0.064, VERDE)):  # a fileira de baixo
    n = f'baixo{a}'
    C.bolsa(n, a, C.sup(T1, a, 0.198, 0.0), w, 0.098, 0.036, COL, COL_C, debrum=COL_D, cravo=None, wf=wC)
    TB = arvores(*[x for x in b.parts if x.name.startswith(n)])
    C.vc(n + 'T', rod([C.sup(TB, a, z, 0.003) for z in (0.226, 0.21, 0.192, 0.178)], 0.0088 * H, 6, flat=(outward((0, 0)), 0.3)), cor, 'pano', wC)
C.cinto('cintura', 0.272, 0.022, COL_D, objs=arvores(*[x for x in b.parts if x.name in ('shirt', 'colete')]), off=0.004, wf=wC)
C.cinto('cinto', 0.035, 0.038, COURO, objs=arvores(C.quadril, C.shirt, C.part('colete')), off=0.007)
C.vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.024, -0.018), (0.024, -0.018), (0.024, 0.018), (-0.024, 0.018), (-0.024, -0.018))], 0.0046 * H, 6), 0, C.sup(arvores(C.part('cinto')), 0, 0.035, 0.006)), ACO, 'metal', wT)
T2 = arvores(C.shirt, C.part('colete'))
for q in (1, -1):  # as alças: a preta e, por cima, a tira vermelha
    f = lambda da, o_: [C.sup(T2, q * (a + da), z, o_) for a, z in ((0.72, 0.435), (0.8, 0.49), (0.95, 0.54))] + [P(q * (0.104 + da * 0.12), -0.03, 0.606 + o_), P(q * (0.104 + da * 0.12), 0.03, 0.606 + o_)] + [C.sup(T2, q * (a - da), z, o_) for a, z in ((2.3, 0.55), (2.45, 0.48), (2.5, 0.4))]
    nf = lambda p: Vector((p.x * 0.7, p.y * 1.6, max(0.0, p.z - hz - 0.53 * H) * 6))
    C.vc(f'alca{q}', rod([catmull(f(0, 0.005), i / 30) for i in range(31)], 0.0235 * H, 7, flat=(nf, 0.28)), COL_D, 'couro', wC)
    C.vc(f'alcaV{q}', rod([catmull(f(0, 0.0105), i / 30) for i in range(2, 29)], 0.0095 * H, 6, flat=(nf, 0.35)), VERM, 'pano', wC)

# a PLAQUETA na corrente e os ÓCULOS rosa pendurados na gola do colete
TV = arvores(C.shirt, C.part('colete'), C.part('ziper'))
cor_ = [P(q * 0.05, -0.02, 0.62) if False else C.sup(TV, a, z, 0.0035) for q, a, z in ((1, -0.95, 0.592), (1, -0.6, 0.545), (1, -0.3, 0.505), (1, -0.02, 0.468), (1, 0.3, 0.505), (1, 0.6, 0.545), (1, 0.95, 0.592))]
C.vc('corrente', merge(*[ellipsoid(tuple(catmull(cor_, i / 34)), (0.0028 * H,) * 3, 6, 4) for i in range(35)]), '#b9bcc2', 'metal', wC)
C.vc('plaqueta', gira(merge(box((0, 0, 0), (0.017 * H, 0.0035 * H, 0.03 * H), 0.004 * H), box((0.007 * H, 0.0025 * H, -0.004 * H), (0.017 * H, 0.0035 * H, 0.03 * H), 0.004 * H)), 0, C.sup(TV, -0.02, 0.452, 0.0065)), '#c4c7cc', 'metal', wC)
g0 = C.sup(TV, 0.0, 0.402, 0.014)
lens, aro = [], []
for z, k in ((0.022, 1), (-0.022, -1)):  # na vertical: uma lente em cima da outra
    c = g0 + Vector((0, 0, z * H))
    lens.append(ellipsoid(tuple(c), (0.0165 * H, 0.0045 * H, 0.019 * H), 16, 8))
    aro.append(rod([c + Vector((math.cos(t) * 0.0172 * H, 0, math.sin(t) * 0.0198 * H)) for t in [i / 20 * TAU for i in range(21)]], 0.0021 * H, 5, caps=False))
b.add('lentes', merge(*lens), m['lente'], region='body', subdiv=0, weight_fn=wC)
b.add('lentesB', merge(*[rod([g0 + Vector(((-0.007 + 0.005 * i) * H, -0.0052 * H, (z - 0.006) * H)), g0 + Vector(((-0.002 + 0.005 * i) * H, -0.0052 * H, (z + 0.008) * H))], 0.0014 * H, 4) for z in (0.022, -0.022) for i in (0, 1)]), m['brilho'], region='body', subdiv=0, weight_fn=wC)
C.vc('aros', merge(*aro, rod([g0 + Vector((x * H, 0.001 * H, z * H)) for x, z in ((0.012, 0.045), (0.022, 0.04), (0.02, 0.0), (0.021, -0.036))], 0.0021 * H, 5)), '#b7bac0', 'metal', wC)

# ================================================================ BRAÇOS nus, a manga da camiseta, as BANDANAS e a TATUAGEM
at_ = {}
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    s_, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    C.braco(side, (0.053, 0.0475, 0.041, 0.0335), junta=0.04)
    C.manga(side, TEE, ate=0.2, r=(0.0595, 0.0605, 0.06, 0.06), dobras=1.0, target=1300, ombro=0.02, junta=0.042)
    at = lambda t, s_=s_, e=e, h=h: s_.lerp(e, t * 2) if t <= 0.5 else e.lerp(h, t * 2 - 1)
    TB = arvores(C.part('pele' + side))
    C.corta(C.part('pele' + side), lambda c, z=at(0.15).z: c.z > z)
    anel = lambda t, o_, n=26, inc=0.0: [C.sup(TB, q / n * TAU, (at(t).z - hz) / H + inc * math.sin(q / n * TAU + 1), o_, (at(t).x, at(t).y)) for q in range(n + 1)]
    # a bandana: torcida, com o nó por fora e duas pontas
    C.vc('bandana' + side, merge(*[rod([p + UP * (dz + 0.0035 * math.sin(i * 1.7 + dz * 900)) * H for i, p in enumerate(anel(0.255, 0.0085, 30, 0.008))], 0.0118 * H, 6, caps=False, flat=(outward((at(0.25).x, at(0.25).y)), 0.62)) for dz in (0.0105, -0.0085)]), AMAR, 'pano', wf, var=0.16, forte=1.1)
    n0 = C.sup(arvores(C.part('bandana' + side)), s * 1.15, (at(0.255).z - hz) / H, 0.006, (at(0.255).x, at(0.255).y))
    d = D(s * 1.15)
    lat = d.cross(UP)
    C.vc('no' + side, merge(ellipsoid(tuple(n0), (0.0135 * H, 0.0135 * H, 0.0145 * H), 9, 6), *[rod([n0, n0 + d * 0.014 * H + lat * k * 0.014 * H - UP * 0.012 * H, n0 + d * 0.012 * H + lat * k * 0.026 * H - UP * z * H], [0.006 * H, 0.0125 * H, 0.0095 * H], 6, flat=(lambda p, d=d: d, 0.35)) for k, z in ((1, 0.045), (-0.6, 0.058))]), AMAR, 'pano', wf, var=0.16, forte=1.1)
    # a luva verde sem dedos
    cp, cl, cb = lin(PELE), lin(VERDE), lin('#1d3a2a')
    C.pinta(C.part('hand' + side), lambda p, z=h.z: cl if (p.z - z) / H > -0.055 else (cb if (p.z - z) / H > -0.062 else cp), 1.0)
    C.vc('luvaP' + side, shell_grid([[h + UP * z * H + D(q / 20 * TAU) * r * H for q in range(21)] for z, r in ((0.05, 0.038), (0.045, 0.0415), (0.02, 0.042), (0.002, 0.0415))], 0.004 * H), VERDE, 'couro', wf, var=0.12, forte=1.0)
    C.vc('luvaT' + side, rod([h + UP * 0.03 * H + D(q / 20 * TAU) * 0.0438 * H for q in range(21)], 0.0072 * H, 6, caps=False, flat=(outward((h.x, h.y)), 0.45)), '#1b2a20', 'couro', wf)
# Amaldiçoar Tecnologia, no antebraço esquerdo, para fora: o círculo entre quadrados e triângulos tortos, o disco no alto e os raios em V
e, h = sk['eL'], sk['handL']
TB = arvores(C.part('peleL'))
zc, ac = e.lerp(h, 0.42), 0.95
q3 = lambda x, z: C.sup(TB, ac + x / 0.039, (zc.z - hz) / H + z, 0.0011, (zc.x, zc.y))
tr = lambda pts, r=0.0017, n=5: rod([q3(*(Vector((*pts[min(len(pts) - 1, i // n)], 0)).lerp(Vector((*pts[min(len(pts) - 1, i // n + 1)], 0)), (i % n) / n))[:2]) for i in range((len(pts) - 1) * n + 1)], r * H, 4, flat=(outward((zc.x, zc.y)), 0.45))
circ = lambda x, z, r, n=22: [(x + r * math.cos(t), z + r * math.sin(t)) for t in [i / n * TAU for i in range(n + 1)]]
pol = lambda r, n, g, ox=0.0: [(ox + r * math.cos(g + i / n * TAU), r * math.sin(g + i / n * TAU)) for i in range(n + 1)]
sinal = [tr(circ(0, 0, 0.018), n=1), tr(circ(0, 0, 0.0085, 14), 0.0014, 1), tr(pol(0.027, 4, 0.2)), tr(pol(0.028, 4, 0.95)), tr(pol(0.03, 3, -math.pi / 2 + 0.1)), tr(pol(0.024, 3, math.pi / 2)), tr(circ(0, 0.041, 0.0052, 10), 0.0034, 1), tr([(-0.009, 0.05), (0.01, 0.033)]),
         tr([(-0.004, -0.028), (-0.014, -0.052)]), tr([(0.004, -0.028), (0.014, -0.052)]), tr([(0, -0.03), (0, -0.056)]), tr(circ(0, -0.036, 0.0055, 10), 0.0014, 1), tr([(-0.03, 0.02), (-0.034, 0.0), (-0.029, -0.02)]), tr([(0.03, 0.02), (0.034, 0.0), (0.029, -0.02)])]
b.add('tatuagem', merge(*sinal), m['tatu'], region='armL', subdiv=0, weight_fn=lambda p: auto_weights(sk, p, 'armL'))

# ================================================================ O CASACO DO TRISTAN: só nos ombros, o forro de lã à mostra
C.coat(0.13, 0.2, [(-0.14, 1.92), (0.1, 1.86), (0.3, 1.8), (0.42, 1.72), (0.5, 1.62), (0.56, 1.5), (0.6, 1.4)], m['casaco'], m['casaco'], lap=0.62, thick=0.016, mangas=False, solto=0.026, folds=1.5)
o = C.part('coat')
cf, cd = lin(CASACO), lin(LA)
C.pinta(o, CASACO, 1.8, 0.1)
for v, c_ in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c_.color = [q * (0.82 + 0.2 * n3(v.co, 40 / H)) for q in cd] + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), LA, 0.5)
G = C.grid
fr = [[r[j] for r, z in zip(G, C.gridz) if z <= 0.56] for j in (0, -1)]
for i, l_ in enumerate(fr):  # a lã na beirada da frente
    C.pele(f'laF{i}', [p + UP * 0.0 for p in l_], 0.021, LA, wC, n=22, fora=lambda p, s=(1 if i == 0 else -1): Vector((s * 0.5, -1, 0)), comp=1.0, cai=0.35, seed=3 + i, mat='casaco')
C.pele('laB', [p + UP * 0.004 * H for p in G[-1]], 0.02, LA, wS, n=34, fora=outward((0, 0)), comp=1.05, cai=0.7, seed=6, mat='casaco')
# a gola larga de lã: por trás do pescoço, deita nos ombros e desce na frente até o peito
TG = arvores(C.shirt, C.part('colete'), C.part('alca1'), C.part('alca-1'), C.part('alcaV1'), C.part('alcaV-1'))
meia = [C.sup(TG, 1.02, 0.43, 0.014), C.sup(TG, 1.02, 0.5, 0.017), C.sup(TG, 1.12, 0.55, 0.02), P(0.128, 0.0, 0.612), P(0.1, 0.075, 0.634), P(0.0, 0.106, 0.645)]
lado = lambda q: [Vector((p.x * q, p.y, p.z)) for p in meia]
cam = lado(1) + lado(-1)[::-1][1:]
C.pele('golaLa', cam, 0.044, LA, wC, n=52, fora=lambda p: Vector((p.x, p.y * 1.3, 0.05 * H)), comp=1.08, cai=0.12, seed=4, mat='casaco')
C.vc('golaC', rod([catmull([p + Vector((p.x, p.y * 1.2, 0)).normalized() * 0.022 * H - UP * 0.02 * H for p in cam], i / 40) for i in range(41)], 0.03 * H, 7, flat=(lambda p: Vector((p.x, p.y, 0.1 * H)), 0.5)), CASACO, 'casaco', wC, var=0.1, forte=1.3)
for q, side in ((1, 'L'), (-1, 'R')):  # as mangas vazias, soltas atrás dos braços
    s_ = sk['s' + side]
    pts = [Vector((s_.x - q * 0.045 * H, 0.052 * H, s_.z + 0.002 * H)), Vector((s_.x - q * 0.012 * H, 0.082 * H, s_.z - 0.05 * H)), Vector((s_.x + q * 0.004 * H, 0.1 * H, s_.z - 0.16 * H)), Vector((s_.x + q * 0.002 * H, 0.112 * H, s_.z - 0.29 * H)), Vector((s_.x - q * 0.012 * H, 0.116 * H, s_.z - 0.43 * H))]
    def aba(p, c0=pts[2]):  # o pano vazio: amassa em pregas compridas que torcem, sem anéis
        g_ = math.atan2(p.y - 0.1 * H, p.x - c0.x)
        return H * (0.0085 * ridge(g_ * 0.95 + p.z / H * 3.2, 2) + 0.005 * n3(p, 9 / H) - 0.004)
    o = C.vc(f'vazia{side}', rod([catmull(pts, i / 34) for i in range(35)], [lk(i / 34, [(0, 0.02), (0.08, 0.044), (0.2, 0.053), (0.6, 0.049), (1, 0.052)]) * H for i in range(35)], 24, flat=(lambda p: Vector((0, 1, 0)), 0.5)), CASACO, 'casaco', wC, var=0.1, forte=1.6)
    relief(o, aba)
    C.pinta(o, CASACO, 1.7, 0.1)
    c = pts[-1]
    C.pele(f'vaziaP{side}', [c + Vector((math.cos(t) * 0.05 * H, math.sin(t) * 0.028 * H, 0)) for t in [i / 12 * TAU for i in range(13)]], 0.0165, LA, wC, n=13, fora=outward((c.x, c.y)), comp=1.0, cai=0.5, seed=8 + q, mat='casaco')
TC = arvores(C.part('coat'))
C.vc('casacoC', merge(*[C.costura(C.trilho(TC, p, 30, 0.004), 0.0021) for p in (((math.pi, 0.54), (math.pi, 0.3), (math.pi, -0.08)), ((2.1, 0.45), (math.pi, 0.42), (TAU - 2.1, 0.45)))]), '#8d6242', 'casaco', wC)

# ================================================================ COXAS: as tiras amarelas, os bolsos e a bainha da faca
for side, zs in (('L', (-0.205, -0.275)), ('R', (-0.215, -0.285))):
    q = 1 if side == 'L' else -1
    l, k = sk['l' + side], sk['k' + side]
    TP = arvores(C.calcas[side])
    cx = lambda z: l.lerp(k, max(0.0, min(1.0, (l.z - (hz + z * H)) / (l.z - k.z))))
    cs = lambda a, z, o_=0.005: C.sup(TP, q * a, z, o_, (cx(z).x, cx(z).y))
    wl = lambda p, g='leg' + side: auto_weights(sk, p, g)
    for i, z in enumerate(zs):
        C.vc(f'coxa{side}{i}', shell_grid([[cs(j / 30 * TAU, z + dz + 0.008 * math.sin(j / 30 * TAU) * q, 0.0055) for j in range(31)] for dz in (0.013, 0.007, -0.007, -0.013)], 0.006 * H), AMAR if i == 0 else COL_D, 'pano', wl, var=0.12)
    c = cs(1.2, sum(zs) / 2 + 0.01, 0.004)
    if side == 'L':
        C.bolsa('coxaB', 1.2, c, 0.082, 0.118, 0.044, COL, COL_C, debrum=COL_D, cravo=None, wf=wl)
        C.vc('coxaBt', gira(box((0, -0.046 * H, 0.012 * H), (0.017 * H, 0.006 * H, 0.05 * H), 0.002 * H), 1.2, c), VERDE, 'pano', wl)
    else:  # a bainha com a faca da Sam: o cabo verde-cinza de anéis aponta para cima
        C.vc('bainha', gira(merge(box((0, -0.012 * H, -0.035 * H), (0.036 * H, 0.02 * H, 0.15 * H), 0.006 * H), box((0, -0.024 * H, 0.02 * H), (0.044 * H, 0.008 * H, 0.016 * H), 0.002 * H)), -1.2, c), '#23262a', 'couro', wl, var=0.1)
        C.vc('guarda', gira(ellipsoid((0, -0.013 * H, 0.045 * H), (0.028 * H, 0.012 * H, 0.0055 * H), 14, 6), -1.2, c), ACO, 'metal', wl)
        C.vc('cabo', gira(tube([(0, -0.013 * H, z * H, r * H, r * 0.8 * H) for z, r in ((0.048, 0.0115), (0.056, 0.0135), (0.062, 0.0112), (0.071, 0.0138), (0.077, 0.0114), (0.086, 0.0138), (0.092, 0.0114), (0.101, 0.0136), (0.112, 0.0125), (0.118, 0.0))], 12), -1.2, c), '#54685a', 'couro', wl, var=0.1)

# ================================================================ CABELO: raspado à esquerda, o resto todo para a direita, em ondas
C.hair_tools((52, 50))
LOIRO, RAIZ, CLARO, FUNDO = '#b48b48', '#6d4f26', '#c6a45f', '#8e6c33'
base = lambda a: lk(a, [(-180, -34), (-140, -30), (-105, -14), (-80, 0), (-60, 14), (-40, 30), (-15, 44), (10, 47), (32, 42), (50, 28), (64, 10), (74, 2), (84, 9), (96, 6), (112, -14), (140, -30), (180, -34)])
g = [[C.on(a, lk(k / 9, [(0, base(a)), (1, 60)]), 0.0042 if 0 < k else 0.0012) for a in range(-180, 181, 6)] for k in range(10)]
C.vc('raspado', shell_grid(g, 0.002 * H), '#8a6c42', 'pelo', region='head', var=0.2, forte=0.3)
C.vc('riscos', merge(*[rod([C.on(a, e + dz, 0.0056) for a, e in ((58, 26), (72, 21), (88, 18), (104, 17), (120, 17))], 0.0036 * H, 5, flat=(C.fan, 0.4)) for dz in (0, 8)]), '#e6bfa4', 'pelo', region='head', var=0.0, forte=0.0)
M, K, S = [], [], []


def tom(k=0.24, s=0.24):
    u = R_(0, 1)
    return K if u < k else S if u > 1 - s else M


# da risca (à esquerda, na altura da têmpora) por cima da cabeça, em cristas, até cair do lado direito
for fila, (n, ini, vol, r) in enumerate(((23, 0.0, 0.05, 0.0235), (19, 0.02, 0.072, 0.0235))):
    for k in range(n):
        u = k / (n - 1)  # 0 = testa, 1 = nuca
        a0, e0 = lk(u, [(0, 34), (0.3, 56), (0.62, 104), (0.8, 122), (1, 132)]) + R_(-3, 3), lk(u, [(0, 50), (0.3, 46), (0.62, 42), (0.8, 24), (1, 2)]) + fila * 5
        a1 = lk(u, [(0, -44), (0.25, -64), (0.5, -98), (0.72, -138), (0.86, -170), (1, -200)]) + R_(-5, 5)
        e1 = lk(u, [(0, 14), (0.5, 6), (1, -6)])
        d0, d1 = C.dir(a0, e0), C.dir(a1, e1)
        ps = []
        for t in (0.0, 0.14, 0.32, 0.52, 0.74, 1.0):
            d = d0.slerp(d1, t)
            d.z += 0.1 * math.sin(math.pi * t) * (1 - 0.7 * u)
            ps.append(C.at(d, lk(t, [(0, 0.008), (0.14, vol * 0.75 * (1 - 0.35 * u)), (0.4, (vol + 0.012 * math.sin(k * 1.9 + fila)) * (1 - 0.35 * u)), (0.74, vol * (1 - 0.3 * u)), (1, 0.04)])))
        d = C.dir(a1 + R_(-6, 6), 0)
        zf = lk(u, [(0, -0.15), (0.25, -0.185), (0.6, -0.175), (1, -0.19)]) + R_(-0.025, 0.02) + 0.035 * fila
        k_ = 0.15 + 0.012 * fila
        ps += [Vector((hc.x + d.x * (k_ + 0.016) * H, hc.y + d.y * (k_ + 0.016) * H, hc.z + zf * 0.45 * H)), Vector((hc.x + d.x * k_ * H, hc.y + d.y * k_ * H, hc.z + zf * 0.8 * H)), Vector((hc.x + d.x * (k_ + R_(0.004, 0.026)) * H, hc.y + d.y * (k_ + 0.012) * H, hc.z + zf * H))]
        tom().append(C.lock(ps, r * R_(0.85, 1.2) * (1 - 0.22 * u), 7, 0.48, r0=0.55, tip=0.05, m=22, full=0.72))
# a cortina da frente: cai por cima do olho direito, em onda, até a mandíbula
for i, (a0, a1, e1, r) in enumerate(((22, -17, -8, 0.0125), (24, -23, -22, 0.017), (27, -30, -36, 0.02), (30, -38, -42, 0.021), (32, -46, -40, 0.021), (20, -12, 8, 0.0085))):
    ps = [C.on(a0, 50, 0.012), C.on(a0 * 0.45 - 3, 55, 0.056), C.on(a1 * 0.5 - 2, 45, 0.072), C.on(a1 - 5, 26, 0.06), C.on(a1 + 2, 6, 0.042), C.on(a1 - 5, (6 + e1) / 2 - 3, 0.04), C.on(a1 + 3, e1, 0.03)]
    (K if i in (1, 4) else S if i == 3 else M).append(C.lock(ps, r, 7, 0.46, r0=0.55, tip=0.04, m=20, full=0.7))
C.cabelo(M, LOIRO, raiz=RAIZ)
C.cabelo(K, CLARO, nome='cabeloC', raiz='#8d6c36')
C.cabelo(S, FUNDO, nome='cabeloS', raiz='#5e4420')
# as argolas da orelha esquerda
g = []
for e_, r in ((-13, 0.0105), (-7, 0.0072), (0, 0.0062)):
    c = C.on(88, e_, 0.03)
    g.append(rod([c + Vector((0.002 * H, math.cos(t) * r * H, math.sin(t) * r * H)) for t in [i / 14 * TAU for i in range(15)]], 0.0021 * H, 5, caps=False))
C.vc('argolas', merge(*g), '#c9ccd2', 'metal', region='head')
C.fim(OUT, {'colete': 3000, 'coat': 4200})
