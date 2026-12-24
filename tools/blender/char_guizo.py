"""
GUILHERME "GUIZO" SANTOS — public/models/guizo.glb (Os Cinco, o Ufólogo; 1,71 m)
REFEITO na v7.16 pelas artes da wiki, sobre corpo_lib.py. O que as artes mostram:
  · cabelo curto cor de vinho: mechas finas deitadas para a frente, saindo do redemoinho PRETO arrepiado no alto;
  · camiseta preta gasta por cima da manga comprida listrada (enrolada no antebraço), relógio;
  · arreio de couro no peito e o cinto largo; bolsas com os adesivos de ET e OVNI, o xadrez no quadril direito;
  · calça oliva rasgada, bolsa na coxa, coturnos pretos altos;
  · mochila com a antena parabólica, as correntes e o rádio; os fones no pescoço.
O cabelo é prop_hair (some quando a cabeça vira a do ET) e o material hair_guizo é o que fica grisalho no Guizo velho.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'guizo.glb'
random.seed(1710)
PRETO, VER, BRANCO, COURO, COURO_D, COURO_C, OURO, ACO, CALCA = '#2b292d', '#b81c2a', '#e6dfd4', '#7c5136', '#4a3022', '#a98058', '#cf9c36', '#9aa2aa', '#67664f'
C = Corpo('guizo', (0.94, 0.92, 0.955), '#c98d64', 'tee',
          [(0.0, 0.15, 0.112), (0.07, 0.142, 0.108), (0.17, 0.142, 0.106), (0.3, 0.16, 0.116), (0.4, 0.176, 0.122), (0.48, 0.174, 0.116), (0.56, 0.13, 0.098), (0.605, 0.085, 0.078), (0.62, 0.077, 0.072)],
          arm_r=(0.049, 0.042, 0.036), leg_r=(0.078, 0.063, 0.05), head_r=(0.134, 0.145, 0.157), peito=0.004,
          mats=lambda: {'tee': vcol_material('shirt_guizo', 0.88)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
C.pinta(C.shirt, '#ffffff', 1.2)

# ================================================================ CALÇA oliva rasgada, COTURNOS altos
C.calca(CALCA, r=(0.096, 0.094, 0.082, 0.074), quadril=(0.176, 0.13, 0.11), barra=0.62, embola=1.35, dobras=1.1)
C.calcado('#262428', '#d6d0c6', cano=0.16, cadarco='#c8c2b8', r_cano=0.057, boca='#1c1b1e')
for side, lst in (('R', ((-0.25, -0.26, 0.75, 0.06), (0.1, -0.47, 1.5, 0.105))), ('L', ((0.05, -0.45, 1.6, 0.115), (-0.3, -0.62, 0.9, 0.06)))):
    T, wf = arvores(C.calcas[side]), (lambda p, s=side: auto_weights(sk, p, 'leg' + s))
    for i, (a, z, lg, al) in enumerate(lst):
        e_ = sk['l' + side].lerp(sk['k' + side], min(1, -z / 0.47))
        C.rasgo(f'rasgo{side}{i}', T, a, z, lg, al, (e_.x, e_.y), '#c98d64', wf=wf, seed=i + 3)

# ================================================================ CAMISETA preta sobre a MANGA LISTRADA
T0 = arvores(C.shirt)
C.vc('golaT', rod([C.sup(T0, a, 0.59 - 0.03 * max(0, math.cos(a)) ** 2, 0.004) for a in [q / 30 * TAU for q in range(31)]], 0.0105 * H, 7, caps=False), '#1c1b1e', 'pano', C.WC)
C.vc('golaL', rod([C.sup(T0, a, 0.605 - 0.02 * max(0, math.cos(a)) ** 2, 0.0) for a in [q / 30 * TAU for q in range(31)]], 0.0095 * H, 7, caps=False), VER, 'pano', C.WC)
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    L1, L2 = (e - s).length, (h - e).length

    def listra(p, s=s, e=e, h=h):
        t = (p - s).dot((e - s).normalized())
        if t > (e - s).length:
            t = (e - s).length + (p - e).dot((h - e).normalized())
        return VER if (t / H * 19) % 1 < 0.54 else BRANCO
    C.manga(side, listra, ate=0.8, r=(0.056, 0.054, 0.052, 0.048), dobras=0.7, target=5600, de=0.2, mat='pano')
    C.manga(side, PRETO, ate=0.36, r=(0.07, 0.072, 0.071, 0.07), punho='#1c1b1e', dobras=0.9, nome='ombro', target=1500)
    wf = lambda p, k='arm' + side: auto_weights(sk, p, k)
    q = e.lerp(h, 0.58)  # o punho enrolado
    C.vc('enrola' + side, merge(*[rod([q + (h - e) * dt + D(k / 18 * TAU) * r * H for k in range(19)], w * H, 7, caps=False) for dt, r, w in ((0, 0.049, 0.012), (0.09, 0.05, 0.0115))]), BRANCO, 'pano', wf)
C.anel_osso('relogio', 'R', 0.945, 0.044, 0.011, '#1c1b1e')
c = sk['eR'].lerp(sk['handR'], 0.89)
C.vc('relogioM', rod([c + D(-1.5) * r * H for r in (0.046, 0.056)], 0.017 * H, 12), ACO, 'metal', lambda p: auto_weights(sk, p, 'armR'))
C.anel_osso('pulseira', 'L', 0.94, 0.044, 0.009, COURO_D)

# ================================================================ ARREIO de couro, cinto largo, bolsas
TC = arvores(C.shirt, C.quadril)
C.cinto('faixa', 0.19, 0.052, COURO, objs=T0, off=0.009)
TF = arvores(C.part('faixa'), C.shirt)
for q in (1, -1):
    C.fita(f'susp{q}', [C.sup(T0, q * a, z, 0.01) for a, z in ((0.8, 0.2), (0.86, 0.32), (0.86, 0.44), (0.84, 0.54))] + [P(q * 0.108, 0.0, 0.622)] + [C.sup(T0, q * a, z, 0.01) for a, z in ((2.4, 0.53), (2.62, 0.4), (2.72, 0.2))], 0.0135, COURO)
    c = C.sup(T0, q * 0.86, 0.38, 0.02)
    C.vc(f'fivS{q}', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.018, -0.013), (0.018, -0.013), (0.018, 0.013), (-0.018, 0.013), (-0.018, -0.013))], 0.0034 * H, 5), q * 0.86, c), OURO, 'metal', C.WC)
for i, a in enumerate((-0.2, 0.18, -1.0, 1.0)):
    C.bolsa(f'fb{i}', a, C.sup(TF, a, 0.19), 0.05, 0.07, 0.03, COURO, COURO_C)
c = C.sup(T0, 0.84, 0.475, 0.024)  # o walkie preso no suspensório
C.vc('walkie', gira(merge(C.bloco(0.036, 0.024, 0.075), rod([Vector((0.01 * H, 0, 0.03 * H)), Vector((0.01 * H, 0, 0.085 * H))], 0.0035 * H, 5)), 0.84, c), '#8f959b', 'metal', C.WC)
C.vc('walkieT', gira(merge(box((0, -0.014 * H, 0.014 * H), (0.024 * H, 0.003 * H, 0.016 * H))), 0.84, c), '#c03a2a', 'metal', C.WC)
C.cinto('cinto', 0.035, 0.038, COURO_D, objs=TC, off=0.012, incl=-0.014)
TB = arvores(C.part('cinto'), C.shirt, C.quadril)
for i, (a, z, w, h_, d, cor) in enumerate(((0.75, 0.0, 0.075, 0.09, 0.045, COURO), (1.35, 0.01, 0.08, 0.1, 0.05, COURO_C), (2.3, 0.02, 0.09, 0.09, 0.045, COURO), (-2.4, 0.02, 0.09, 0.09, 0.045, COURO))):
    C.bolsa(f'bolsa{i}', a, C.sup(TB, a, z), w, h_, d, cor, COURO_D if cor != COURO else '#8f6242', COURO_C)
a = -0.62  # a pochete com os adesivos
C.vc('pochete', gira(C.bloco(0.15, 0.07, 0.085), a, C.sup(TB, a, 0.015, 0.032)), COURO, 'couro', C.WT, var=0.2, sub=1)
TP = arvores(C.part('pochete'))
C.vc('ziper', rod([C.sup(TP, a + q * 0.36, 0.036, 0.002) for q in (-1, -0.5, 0, 0.5, 1)], 0.0035 * H, 5), OURO, 'metal', C.WT)
et = C.sup(TP, a - 0.12, 0.012, 0.002)
C.vc('adET', gira(merge(ellipsoid((0, 0, 0.004 * H), (0.016 * H, 0.004 * H, 0.018 * H), 10, 7), cone((0, 0, 0), (0, 0, -0.02 * H), 0.011 * H, 8)), a - 0.12, et), '#6fd06a', 'couro', C.WT, var=0.02)
C.vc('adETo', gira(merge(*[ellipsoid((q * 0.007 * H, -0.004 * H, 0.004 * H), (0.0052 * H, 0.002 * H, 0.0075 * H), 6, 5) for q in (1, -1)]), a - 0.12, et), '#101012', 'couro', C.WT, var=0)
ov = C.sup(TP, a + 0.25, 0.008, 0.002)
C.vc('adOV', gira(merge(ellipsoid((0, 0, 0), (0.021 * H, 0.004 * H, 0.0075 * H), 10, 6), ellipsoid((0, 0, 0.007 * H), (0.01 * H, 0.004 * H, 0.009 * H), 8, 6)), a + 0.25, ov), '#e8b23a', 'couro', C.WT, var=0.02)
c = C.sup(TB, 0.12, 0.03, 0.008)  # o broche dourado de asas
C.vc('broche', merge(ellipsoid(tuple(c), (0.02 * H, 0.008 * H, 0.02 * H), 10, 7), *[rod([c, c + Vector((q * 0.026 * H, -0.002 * H, 0.008 * H)), c + Vector((q * 0.044 * H, 0.004 * H, 0.018 * H))], [0.01 * H, 0.0085 * H, 0.002 * H], 6) for q in (1, -1)]), OURO, 'metal', C.WT)

# o XADREZ amarrado no quadril direito: vermelho com as faixas pretas
qd = lambda p: '#161418' if ((p.z / H * 21) % 1 < 0.3) != ((math.atan2(p.x, -p.y) * 5.5) % 1 < 0.32) else '#b02430'
C.solta('xadrez', qd, [(0.03, 0.2, 0.158), (-0.1, 0.225, 0.18), (-0.36, 0.25, 0.205)], a0=-2.35, a1=-1.05, dobra=0.02, nd=9, rasga=0.05, dente=0.12, n=52, m=26, wf=lambda p: {'hips': 0.55, 'lR': 0.45}, fim=lambda a: -0.3 - 0.07 * math.sin((a + 2.35) * 2.4))
# a coxa esquerda: duas correias e a bolsa com os frascos
TL = arvores(C.calcas['L'])
el, wt = (sk['lL'].x, sk['lL'].y), (lambda p: {'lL': 1.0})
for k, t in enumerate((0.13, 0.27)):
    C.anel_osso(f'coxa{k}', 'L', t, 0.005, 0.0115, COURO, 'leg', objs=TL)
C.bolsa('bcoxa', 1.0, C.sup(TL, 1.0, -0.17, 0.0, el), 0.085, 0.12, 0.05, COURO, '#8f6242', COURO_C, wf=wt)
for k in (-1, 0, 1):
    c = C.sup(TL, 0.35 + k * 0.17, -0.12, 0.014, el)
    C.vc(f'frasco{k}', rod([c + UP * z * H for z in (-0.024, -0.02, 0.012, 0.018, 0.026)], [r * H for r in (0.006, 0.0095, 0.0095, 0.005, 0.0055)], 8), ('#7fc4d8', '#8ad07a', '#d8b0e0')[k + 1], 'metal', wt)

# ================================================================ MOCHILA: parabólica, correntes, chaves
G = C.mochila('moch', '#6f4a33', COURO_D, z=0.37, w=0.25, h=0.3, d=0.115, debrum=COURO_C, rolo='#5c6048', alca=COURO)
wf = C.WC
d0 = G(0.075, -0.045, 0.21)
ax = Vector((-0.25, 0.75, 0.6)).normalized()
u1 = ax.cross(UP).normalized(); u2 = ax.cross(u1)
disco = [[d0 + ax * (0.05 + 0.034 * (r / 0.085) ** 2) * H + (u1 * math.cos(q / 20 * TAU) + u2 * math.sin(q / 20 * TAU)) * r * H for q in range(21)] for r in (0.004, 0.03, 0.055, 0.075, 0.088)]
C.vc('prato', shell_grid(disco, 0.006 * H), '#c4c9ce', 'metal', wf, var=0.12)
C.vc('pratoH', merge(rod([d0 - UP * 0.05 * H, d0, d0 + ax * 0.05 * H], 0.0095 * H, 7), rod([d0 + ax * 0.05 * H, d0 + ax * 0.12 * H], [0.004 * H, 0.0025 * H], 5), ellipsoid(tuple(d0 + ax * 0.122 * H), (0.009 * H,) * 3, 7, 5)), '#5a6068', 'metal', wf)
C.vc('corrente', merge(elos([catmull([G(-0.13, -0.05, -0.02), G(-0.09, -0.1, -0.17), G(0.02, -0.11, -0.2), G(0.12, -0.05, -0.04)], i / 24) for i in range(25)], 0.024 * H, 0.0036 * H), elos([catmull([G(-0.12, -0.05, 0.05), G(-0.03, -0.12, -0.1), G(0.1, -0.06, 0.06)], i / 20) for i in range(21)], 0.024 * H, 0.0036 * H)), ACO, 'metal', wf)

# ================================================================ FONES no pescoço
arc = [Vector((math.sin(a) * 0.098 * H, -math.cos(a) * 0.09 * H + 0.012 * H, hz + (0.636 - 0.012 * math.cos(a)) * H)) for a in [0.8 + (TAU - 1.6) * i / 22 for i in range(23)]]
wn = lambda p: {'chest': 0.7, 'neck': 0.3}
C.vc('fone', rod(arc, 0.009 * H, 6, flat=(outward((0, 0)), 0.6)), '#26262a', 'couro', wn)
for q, p in ((1, arc[0]), (-1, arc[-1])):
    n_ = Vector((q * 0.6, -0.78, -0.12)).normalized()
    C.vc(f'foneC{q}', rod([p + n_ * t * H for t in (-0.024, -0.012, 0.012, 0.019)], [r * H for r in (0.029, 0.033, 0.033, 0.024)], 14), '#26262a', 'couro', wn)
    C.vc(f'foneD{q}', rod([p + n_ * t * H for t in (0.016, 0.023)], 0.017 * H, 12), VER, 'couro', wn)

# ================================================================ CABELO: redemoinho preto no alto, mechas finas deitadas para a frente
# (arte "Miniatura Guilherme Santos"): curto, tudo nasce no redemoinho atrás do alto da cabeça e desce assentado; a franja
# acaba em bicos desiguais acima da sobrancelha, os lados no meio da orelha, a nuca coberta. Só o redemoinho arrepia.
C.hair_tools((148, 64))
fimz = lambda a: lk(abs((a + 180) % 360 - 180), [(0, 29), (30, 27), (52, 20), (66, 4), (84, -3), (104, -8), (130, -28), (180, -36)])
C.calota(lambda a: fimz(a) + 7, '#54141e', 0.02)
C.part('hair_cap').name = 'prop_hair_cap'
C.enxuga('prop_hair_cap', 4200)
VINHO, VINHO_C, RAIZ = lin('#74202c'), lin('#a03240'), lin('#17141a')
M, tons = [], []


def fio(a, el, t0, t1, r, base, alto, ponta, curva=0.0, tom=0.0):
    """mecha fina: caminha no couro do redemoinho (t0) até a direção (a, el) (t1); assenta e só a ponta solta"""
    n = 9
    ps = []
    for k in range(n + 1):
        u = k / n
        d = C.pole.slerp(C.dir(a + curva * u, el), t0 + (t1 - t0) * u)
        ps.append(C.at(d, base + alto * math.sin(math.pi * min(1, u * 1.15)) + ponta * u ** 3))
    part = rod(ps, [r * lk(k / n, [(0, 0.45), (0.3, 1.0), (0.65, 0.8), (1, 0.05)]) * H for k in range(n + 1)], 5, flat=(C.fan, 0.55))
    M.append(part)
    tons.extend([tom] * len(part[0]))


# camadas em telha, da barra para o alto: cada uma cobre a raiz da de baixo
for n, t0, t1, base, r, solta in ((54, 0.5, 1.03, 0.012, 0.0145, 0.018), (50, 0.34, 0.9, 0.021, 0.0145, 0.022), (42, 0.2, 0.74, 0.029, 0.0145, 0.026), (32, 0.08, 0.56, 0.035, 0.014, 0.03)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.4, 0.4)) / n
        fio(a, fimz(a) + random.uniform(-6, 5), t0 + random.uniform(-0.05, 0.05), t1 + random.uniform(-0.1, 0.05), r * random.uniform(0.75, 1.25), base, 0.007, solta * random.uniform(0.2, 1.5), random.uniform(-14, 14), random.uniform(-1, 1))
for k in range(30):  # o arrepiado do redemoinho: curto, em pé, para todos os lados
    a = k / 30 * 360 + random.uniform(-8, 8)
    fio(a, 10, 0.02, random.uniform(0.2, 0.34), 0.0125, 0.03, 0.012, random.uniform(0.03, 0.06), random.uniform(-25, 25), random.uniform(-1, 1))
for k in range(9):  # fios soltos da franja, mais compridos
    a = -52 + 13 * k + random.uniform(-4, 4)
    fio(a, fimz(a) - 5, 0.55, 1.06, 0.0085, 0.026, 0.008, 0.012, random.uniform(-12, 12), 0.8)
o = C.b.add('prop_hair_mechas', merge(*M), m['pelo'], region='head', subdiv=0)
ca = o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
from mathutils.kdtree import KDTree  # a montagem funde vértices: o tom de cada mecha volta pelo ponto mais próximo
VM = [q for part in M for q in part[0]]
kd = KDTree(len(VM))
for i, q in enumerate(VM):
    kd.insert(q, i)
kd.balance()
for v in o.data.vertices:
    tom = tons[kd.find(v.co)[1]]
    ang = math.degrees((v.co - hc).normalized().angle(C.pole))
    c_ = RAIZ.lerp(VINHO.lerp(VINHO_C, max(0, tom)) * (1 + 0.28 * min(0, tom)), smoothstep(32, 60, ang + 8 * tom))
    ca.data[v.index].color = (c_[0], c_[1], c_[2], 1)
C.pinta(C.part('prop_hair_cap'), lambda p: RAIZ.lerp(lin('#54141e'), smoothstep(34, 58, math.degrees((p - hc).normalized().angle(C.pole)))), 0.8)
b.group('prop_hair')
C.vc('brinco', merge(*[ellipsoid(tuple(C.on(q * 94, -20, 0.012)), (0.0075 * H,) * 3, 7, 5) for q in (1, -1)]), ACO, 'metal', region='head')
C.fim(OUT)
