"""
ARTHUR CERVERO em O SEGREDO NA FLORESTA — public/models/arthur_osnf.glb (1,65 m, baixo e forte, os DOIS braços)
Pela arte de corpo da wiki ("Arthur Cervero O Segredo na Floresta"), a capa da Equipe E e o quadro do martelo:
  · cabelo castanho RASPADO nas laterais, o topo penteado para trás com um fio solto; barba castanha cheia e longa;
  · colete preto SEM mangas de gola levantada, os ombros desfiados; a camiseta dos Gaudérios Abutres (o gaúcho em vermelho);
  · braço ESQUERDO (o que o Minerador arranca) com as listras da tatuagem, como na HQ (Pt. 1 e Pt. 2; a arte colorida solta está espelhada); luvas pretas sem dedos e braceletes de spikes (HQ);
  · calça preta de motoqueiro com a corrente, botas.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'arthur_osnf.glb'
random.seed(1966)
PELE, CAMISA, COL, COL_L, CAL, BOTA, ACO, VERM = '#c79f84', '#2b2b30', '#232328', '#3c3c43', '#2c2b2f', '#1d1c1f', '#a4a6ac', '#7a2e2c'
C = Corpo('arthur_osnf', (1.02, 1.06, 0.93), PELE, CAMISA,
          [(-0.06, 0.18, 0.136), (0.03, 0.172, 0.132), (0.13, 0.17, 0.13), (0.27, 0.188, 0.138), (0.39, 0.206, 0.146), (0.47, 0.204, 0.138), (0.555, 0.15, 0.112), (0.6, 0.096, 0.087), (0.615, 0.084, 0.078)],
          arm_r=(0.066, 0.056, 0.047), leg_r=(0.092, 0.073, 0.057), head_r=(0.134, 0.146, 0.156), peito=0.014, neck_r=0.066, maos={'L': 'luva', 'R': 'luva'},
          mats=lambda: {'luva': vcol_material('gloves_arthur_osnf', 0.7)})
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
for side in ('L', 'R'):
    s, e = sk['s' + side], sk['e' + side]
    sx = 1 if side == 'L' else -1
    c1, c2 = s.lerp(e, 0.22) + Vector((sx * 0.03 * H, 0, 0)), s.lerp(e, 0.62) + Vector((0, -0.04 * H, 0))
    relief(C.part('arm' + side), lambda p, c1=c1, c2=c2: 0.012 * H * math.exp(-((p - c1).length / (0.055 * H)) ** 2) + 0.012 * H * math.exp(-((p - c2).length / (0.045 * H)) ** 2))
relief(C.shirt, lambda p: 0.005 * H * (ridge((p.z - hz) / H * 12 - abs(p.x) / H * 10 + n3(p, 6) * 1.6, 2) - 0.45))
C.pinta(C.shirt, CAMISA, 1.4)
T0 = arvores(C.shirt)

# ================================================================ a ESTAMPA dos Gaudérios Abutres: o gaúcho de chapéu, o lenço e as adagas cruzadas
S_ = lambda x, z, o=0.0035: C.sup(T0, x / 0.135, z, o)
ln = lambda pts, r=0.0042: rod([S_(x, z) for x, z in pts], r * H, 5, flat=(lambda p: Vector((0, -1, 0)), 0.45))
arco = lambda cx, cz, rx, rz, a, c_, n=9: [(cx + math.cos(a + (c_ - a) * i / n) * rx, cz + math.sin(a + (c_ - a) * i / n) * rz) for i in range(n + 1)]
C.vc('estampaV', merge(ln([(-0.062, 0.335), (-0.03, 0.349), (0.03, 0.349), (0.062, 0.335)], 0.0065), ln([(-0.032, 0.352), (-0.026, 0.385), (0.0, 0.378), (0.026, 0.385), (0.032, 0.352)], 0.0055),
                      ln([(-0.03, 0.262), (0.0, 0.246), (0.03, 0.262)], 0.0075), ln([(0.0, 0.246), (-0.016, 0.212)], 0.0065), ln([(0.0, 0.246), (0.016, 0.212)], 0.0065),
                      ln([(-0.072, 0.3), (-0.062, 0.23), (-0.03, 0.175), (0.0, 0.158), (0.03, 0.175), (0.062, 0.23), (0.072, 0.3)], 0.0035)), VERM, 'pano', C.WC)
C.vc('estampaB', merge(ln(arco(0, 0.302, 0.029, 0.034, 0.35, math.pi - 0.35 + TAU / 2 + 0.7 - math.pi), 0.0038), ln([(-0.018, 0.312), (-0.007, 0.309)], 0.0055), ln([(0.018, 0.312), (0.007, 0.309)], 0.0055), ln([(-0.02, 0.288), (0.0, 0.295), (0.02, 0.288)], 0.0062), ln([(-0.012, 0.276), (0, 0.264), (0.012, 0.276)], 0.0058),
                      ln([(-0.05, 0.2), (0.05, 0.255)], 0.0032), ln([(0.05, 0.2), (-0.05, 0.255)], 0.0032)), '#8f8d8a', 'pano', C.WC)

# ================================================================ CALÇA, a corrente, as BOTAS
C.calca(CAL, r=(0.106, 0.104, 0.09, 0.08), quadril=(0.192, 0.148, 0.118), barra=0.86, embola=1.4, dobras=1.2)
C.calcado(BOTA, '#141315', cano=0.09, cadarco='#4a4a50', r_cano=0.063, boca='#262529', larg=1.06, alto_sola=0.03)
C.cinto('cinto', 0.02, 0.038, '#1b1a1c', off=0.01)
TC = arvores(C.part('cinto'), C.quadril, *C.calcas.values())
C.vc('fivela', gira(C.bloco(0.055, 0.02, 0.04), 0, C.sup(TC, 0, 0.02, 0.008)), ACO, 'metal', C.WT)
cor = [C.sup(TC, a, z, 0.012) for a, z in ((0.75, 0.0), (0.95, -0.06), (1.35, -0.085), (1.75, -0.055), (1.95, 0.0))]
C.vc('corrente', elos([catmull(cor, i / 24) for i in range(25)], 0.026 * H, 0.004 * H), ACO, 'metal', C.WS)

# ================================================================ COLETE curto sem mangas, a gola levantada, os ombros desfiados
C.coat(0, 0, [(0.06, 0.5), (0.3, 0.42), (0.45, 0.42), (0.6, 0.55)], m['pano'], m['pano'], lap=0.2, thick=0.013, fim=0.045, mangas=False, folds=1.1)
C.pinta(C.coat_obj, COL, 1.3)
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), COL_L)
TJ = arvores(C.coat_obj)
C.gola('gola', COL, COL_L, [(0.585, 0.128, 0.122, 0.05), (0.63, 0.116, 0.112, 0.045), (0.7, 0.13, 0.126, 0.05), (0.715, 0.14, 0.136, 0.05), (0.67, 0.146, 0.142, 0.06), (0.625, 0.148, 0.144, 0.07)], a0=0.5)
for q in (1, -1):
    g = [[C.sup(TJ, q * (0.46 + 0.4 * u), 0.53 - 0.115 * v - 0.03 * (1 - u), 0.012) for u in (0, 0.5, 1)] for v in (0, 0.33, 0.67, 1)]
    C.vc(f'lapela{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.008 * H), COL_L, 'pano', C.WC)
    for z in (0.34, 0.14):
        g = [[C.sup(TJ, q * 0.92 + (u / 6 - 0.5) * 0.5, z - (0.03 + 0.012 * (1 - abs(u - 3) / 3)) * j / 3, 0.007) for u in range(7)] for j in range(4)]
        C.vc(f'aba{q}{z}', shell_grid(g, 0.007 * H), COL_L, 'pano', C.WC)
        C.vc(f'abaB{q}{z}', ellipsoid(tuple(C.sup(TJ, q * 0.92, z - 0.028, 0.013)), (0.0065 * H,) * 3, 7, 5), ACO, 'metal', C.WC)
    C.vc(f'tachas{q}', merge(*[ellipsoid(tuple(C.sup(TJ, q * (0.52 + 0.02 * i), 0.4 - 0.045 * i, 0.008)), (0.006 * H,) * 3, 7, 5) for i in range(7)]), ACO, 'metal', C.WC)
    side = 'L' if q > 0 else 'R'
    s = sk['s' + side]
    wa = lambda p, g=side: {'chest': 0.75, 's' + g: 0.25}
    fr = []
    for i in range(26):  # a cava com os fios soltos
        t = i / 26 * TAU
        c = Vector((q * (0.193 + 0.012 * math.cos(t)) * H, 0.004 * H + math.sin(t) * 0.066 * H, s.z - 0.012 * H + math.cos(t) * 0.074 * H))
        fr.append(rod([c, c + Vector((q * 0.018 * H, 0, -0.006 * H)), c + Vector((q * random.uniform(0.024, 0.04) * H, random.uniform(-0.008, 0.008) * H, -random.uniform(0.01, 0.026) * H))], [0.0085 * H, 0.0065 * H, 0.001 * H], 5))
    C.vc(f'cava{q}', merge(rod([Vector((q * (0.193 + 0.012 * math.cos(t)) * H, 0.004 * H + math.sin(t) * 0.066 * H, s.z - 0.012 * H + math.cos(t) * 0.074 * H)) for t in [i / 26 * TAU for i in range(27)]], 0.0115 * H, 6, caps=False), *fr), COL_L, 'pano', wa)

# ================================================================ braço esquerdo listrado, luvas, braceletes de spikes, o colar
for side in ('L', 'R'):  # o ombro e o braço nus numa peça só, saindo de dentro da cava
    C.braco(side, (0.078, 0.069, 0.059, 0.047))
wr = lambda p: auto_weights(sk, p, 'armL')
sR, e, h = sk['sL'], sk['eL'], sk['handL']
TA = arvores(C.part('peleL'))
listras = []
for i in range(17):  # as listras diagonais, do ombro ao punho
    t = 0.36 + i * 0.09
    a0 = (i % 3) * 2.1 + i * 0.5
    pts = []
    for j in range(9):
        t_ = t + 0.14 * j / 8
        q = sR.lerp(e, t_) if t_ < 1 else e.lerp(h, t_ - 1)
        pts.append(C.sup(TA, a0 + 2.1 * j / 8, (q.z - hz) / H, 0.0008, (q.x, q.y)))
    listras.append(rod(pts, [0.0125 * H * x for x in (0.08, 0.6, 1, 0.9, 1, 0.8, 0.9, 0.5, 0.04)], 5, flat=(outward((e.x, e.y)), 0.16)))
C.vc('tatuagem', merge(*listras), '#29211f', 'pano', wr, var=0.0, forte=0.0)
for side in ('L', 'R'):
    h_ = sk['hand' + side]
    c_pele, c_luva = lin(PELE), lin('#1f1e21')
    C.pinta(C.part('hand' + side), lambda p, z0=h_.z: c_luva if (p.z - z0) / H > -0.068 else c_pele, 1.0)
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    C.vc('brac' + side, shell_grid([[h_ + D(q / 20 * TAU) * r * H + UP * z * H for q in range(21)] for z, r in ((0.012, 0.045), (0.016, 0.051), (0.05, 0.053), (0.054, 0.047))], 0.006 * H), '#1b1a1c', 'couro', wf)
    C.vc('spikes' + side, merge(*[rod([h_ + D(q / 8 * TAU) * 0.052 * H + UP * 0.033 * H, h_ + D(q / 8 * TAU) * 0.074 * H + UP * 0.033 * H], [0.0085 * H, 0.0008 * H], 6) for q in range(8)]), ACO, 'metal', wf)
col = [P(-0.074, 0.0, 0.62), C.sup(T0, -0.6, 0.555, 0.008), C.sup(T0, 0, 0.49, 0.01), C.sup(T0, 0.6, 0.555, 0.008), P(0.074, 0.0, 0.62)]
C.vc('colar', elos([catmull(col, i / 30) for i in range(31)], 0.022 * H, 0.0034 * H), ACO, 'metal', C.WC)

# ================================================================ CABELO raspado dos lados, o topo para trás
C.hair_tools((180, 40))
CAB, CAB_R = '#40352f', '#1f1916'
low = lambda a: lk(abs(a), [(0, 46), (28, 43), (46, 32), (60, 14), (72, 4), (92, 4), (112, -12), (180, -32)])
C.calota(low, '#4d3d33', 0.005)
top = lambda a: lk(abs(a), [(0, 46), (28, 44), (46, 42), (70, 38), (110, 32), (180, 16)])


def degrade(p):
    d = (p - hc).normalized()
    a, el = math.degrees(math.atan2(d.x, -d.y)), math.degrees(math.asin(max(-1, min(1, d.z))))
    return lin('#8d6d59').lerp(lin('#3a2c24'), 0.25 + 0.7 * smoothstep(top(a) - 40, top(a) + 4, el))


C.pinta(C.part('hair_cap'), degrade, 0.4, 0.08)
F = []
for camada, (vol, r) in enumerate(((0.03, 0.017), (0.043, 0.0165), (0.052, 0.015))):
    for a in range(-68 + camada * 9, 69 - camada * 9, 8):
        e0 = top(a) + camada * 5
        F.append(C.lock([C.on(a, e0, 0.006 + 0.008 * camada), C.on(a * 1.02, e0 + 13, vol + 0.012), C.on(a * 1.35, 82 - abs(a) * 0.42, vol), C.on(180 - a * 0.85, 62 - abs(a) * 0.12, vol * 0.8), C.on(180 - a * 0.8, 32 + camada * 9 + random.uniform(-6, 4), 0.014)], r * random.uniform(0.85, 1.1), 6, 0.5, r0=0.6, tip=0.06, m=12))
F.append(C.lock([C.on(-8, 50, 0.03), C.on(-15, 44, 0.05), C.on(-19, 30, 0.036), C.on(-17, 20, 0.026)], 0.0085, 5, 0.55, r0=0.7, tip=0.05))  # o fio solto
C.cabelo(F, CAB, raiz=CAB_R)
C.barba('#453329', comp=0.05, vol=0.02, bigode='#4d3a2e', tons=lambda a: random.choice(('#453329', '#54402f', '#3a2a22')))
C.vc('brincos', merge(*[ellipsoid(tuple(C.on(q * 92, -16, 0.03)), (0.008 * H, 0.008 * H, 0.008 * H), 8, 6) for q in (1, -1)]), '#1b1a1c', 'metal', region='head')
C.fim(OUT)
