"""
ELIZABETH WEBBER em DESCONJURAÇÃO (50 anos: os vinte e dois no transe do Deus da Morte) — public/models/liz_desconjuracao.glb
Referências (galeria da wiki "Elizabeth Webber"), vistas lado a lado:
 - "Miniatura Elizabeth em Desconjuração" e "…em combate…": o cabelo BRANCO-CINZA comprido e repicado até o peito, repartido
   no meio; o SOBRETUDO marrom gasto, a camisa de botão bege por fora da calça escura, as botinas marrons; o texto dos
   Escriptas tatuado no pescoço e na bochecha esquerda dela.
 - A arte promocional de Desconjuração (de costas): o sobretudo até a canela com a faixa amarrada atrás e as mangas
   dobradas; uma mecha presa do lado, para trás.
As armas em models/lizProps.js (a Glock G17 com lanterna, a faca de sobrevivência e a Faca Sanguinária).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'liz_desconjuracao.glb'
random.seed(2042)


def mats():
    return {
        'skin': material('ink_lizdes', '#dcb9a2', 0.85), 'face': material('face_lizdes', '#ffffff', 0.85),
        'shirt': material('shirt_lizdes', '#a89f78', 0.92), 'shirt_dk': material('shirt_lizdes_dk', '#857c58', 0.92),
        'coat': material('coat_lizdes', '#5e4630', 0.92), 'coat_dk': material('coat_lizdes_dk', '#3e2d1e', 0.92),
        'lining': material('lining_lizdes', '#6f5238', 0.92), 'hand': material('hand_lizdes', '#dcb9a2', 0.85),
        'pants': material('pants_lizdes', '#2b2927', 0.92), 'shoe': material('boot_lizdes', '#4c3826', 0.7),
        'sole': material('sole_lizdes', '#1c1512', 0.8), 'lace': material('lace_lizdes', '#2a1d14', 0.8),
        'belt': material('belt_lizdes', '#6a4e34', 0.85), 'button': material('button_lizdes', '#5a5238', 0.6),
        'hair': material('hair_lizdes', '#8f908e', 0.6), 'hair_hi': material('hair_lizdes_hi', '#a6a6a2', 0.55), 'hair_dk': material('hair_lizdes_dk', '#737472', 0.65),
    }


L = LizBody(mats)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m

# ---------------------------------------------------------------- A CAMISA BEGE: por fora da calça, os botões e a gola aberta
rows = [[Vector((math.sin(a) * rx * H, -math.cos(a) * ry * H, hz + z * H)) for a in [k / 40 * TAU for k in range(41)]] for z, rx, ry in ((0.09, 0.15, 0.124), (0.03, 0.173, 0.143), (-0.03, 0.187, 0.155), (-0.085, 0.194, 0.163))]
for i, r in enumerate(rows):  # a barra ondula
    for p in r:
        a = math.atan2(p.x, -p.y)
        k = 1 + 0.02 * i * (ridge(a * 4 + 0.6, 2) - 0.4)
        p.x *= k
        p.y *= k
b.add('shirtTail', shell_grid(rows, 0.006 * H), m['shirt'], region='body', subdiv=0, weight_fn=L.WS)
ln = [L.front(0.004, z, 0.004) for z in [0.5 - 0.055 * i for i in range(10)]] + [Vector((0.004 * H, -0.158 * H, hz + 0.0 * H)), Vector((0.004 * H, -0.172 * H, hz - 0.085 * H))]
b.add('placket', rod(ln, 0.0135 * H, 6, flat=(lambda p: Vector((0, -1, 0)), 0.3)), m['shirt_dk'], region='body', subdiv=0, weight_fn=L.WS)
for i in range(6):
    p = L.front(0.004, 0.485 - 0.078 * i, 0.0105)
    b.add(f'btn{i}', ellipsoid(tuple(p), (0.0085 * H, 0.005 * H, 0.0085 * H), 8, 5), m['button'], region='body', subdiv=0, weight_fn=L.WS)
for s in (1, -1):  # as duas pontas da gola
    g = []
    for i in range(6):
        t = i / 5
        x0, z0 = 0.056 - 0.05 * t, 0.632 - 0.12 * t
        w = lk(t, [(0, 0.03), (0.55, 0.05), (1, 0.012)])
        g.append([L.front(s * (x0 + w * q), z0 - w * 0.55 * q, 0.012 + 0.004 * math.sin(q * math.pi), [L.shirt, L.part('torso')]) for q in (0, 0.33, 0.66, 1)])
    b.add(f'shirtCollar{s}', shell_grid(g if s > 0 else [r[::-1] for r in g], 0.006 * H), m['shirt'], region='body', subdiv=0, weight_fn=L.WT)
L.patch('shirtPocket', 0.075, 0.36, 0.055, 0.065, m['shirt'], m['shirt_dk'], [L.shirt])

# ---------------------------------------------------------------- O SOBRETUDO, gasto, até a canela
L.coat(lap=0.21, hem=0.56, flare=0.3, gap=[(-0.56, 0.6), (-0.2, 0.56), (0.0, 0.52), (0.2, 0.5), (0.4, 0.56), (0.52, 0.68), (0.6, 0.86)], mat=m['coat'], mat_dk=m['coat_dk'], sleeve_r=1.05, folds=1.35)
L.lapel(0.575, 0.2, 0.68, m['lining'], m['coat_dk'])
L.collar(m['coat'], m['coat_dk'], a0=0.7, up=0.012)
for s in (1, -1):  # os bolsos embutidos, na diagonal
    p0 = [L.front(s * x, z, 0.007, [L.coat_obj]) for x, z in ((0.118, 0.0), (0.135, -0.05), (0.15, -0.1))]
    b.add(f'pocketFlap{s}', rod(p0, 0.013 * H, 6, flat=(outward((0, 0)), 0.35)), m['coat_dk'], region='body', subdiv=0, weight_fn=L.WS)
# a FAIXA do sobretudo: passa por trás, com o nó nas costas e as pontas caindo (a arte promocional)
dg = bpy.context.evaluated_depsgraph_get()
bt = hug(L.coat_obj, [Vector((math.sin(a) * 0.3 * H, -math.cos(a) * 0.3 * H, hz + 0.115 * H)) for a in [1.15 + (TAU - 2.3) * k / 40 for k in range(41)]], 0.006 * H)
b.add('coatBelt', rod(bt, 0.019 * H, 7, flat=(outward((0, 0)), 0.32)), m['belt'], region='body', subdiv=0, weight_fn=L.WT)
kn = L.front(0.02, 0.112, 0.016, [L.coat_obj], back=True)
b.add('coatKnot', merge(ellipsoid(tuple(kn), (0.026 * H, 0.016 * H, 0.022 * H), 12, 8),
                        *[rod([kn, kn + Vector((s * 0.03, 0.012, -0.07)) * H, kn + Vector((s * 0.042 + 0.01, 0.03, l)) * H], [0.012 * H, 0.017 * H, 0.014 * H], 7, flat=(outward((0, 0)), 0.3)) for s, l in ((1, -0.19), (-1, -0.15))]),
      m['belt'], region='body', subdiv=0, weight_fn=L.WS)
b.add('coatVent', rod([L.front(0.0, z, 0.004, [L.coat_obj], back=True) for z in (0.02, -0.12, -0.26, -0.4, -0.55)], 0.006 * H, 5), m['coat_dk'], region='body', subdiv=0, weight_fn=L.WS)
# a manga DOBRADA: o punho largo virado para fora
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    b.add('sleeveTurn' + side, rod([e.lerp(h, 0.66), e.lerp(h, 0.7), e.lerp(h, 0.84), e.lerp(h, 0.88)], [0.058 * H, 0.0665 * H, 0.066 * H, 0.056 * H], 20), m['lining'], region='arm' + side, subdiv=0)
    b.add('wrist' + side, rod([e.lerp(h, 0.8), e.lerp(h, 1.0)], [0.037 * H, 0.035 * H], 14), m['skin'], region='arm' + side, subdiv=0)
L.neckline(lambda x, z, fr: fr and abs(x) < 0.052 * smoothstep(0.505, 0.6, z))
L.shoes(m['shoe'], m['sole'], lace=m['lace'], shaft=0.05)

# ---------------------------------------------------------------- O CABELO BRANCO, comprido e repicado, repartido no meio
bpy.context.view_layer.update()
L.hair_tools((6, 66))


def low(a):
    aa = abs(a)
    return lk(aa, [(0, 42.0), (30, 37.0), (56, 22.0), (74, 4.0), (92, 6.0), (106, 0.0), (128, -22.0), (180, -34.0)])


L.cap(low, m['hair'], 0.018)
Z = hc[2]
main, hi, dk = [], [], []
WEAR = [L.coat_obj, L.shirt, *L.sleeves]


def fall(a, x, zs, back, off):
    """os pontos que caem sobre o peito (ou as costas), rentes ao casaco"""
    return [L.front(x + dx, z, off, WEAR, back) for dx, z in zs]


def tone(k):
    """mechas LARGAS que se cobrem: a maioria no tom médio, umas claras e poucas escuras (não fios soltos por cima)"""
    return hi if k % 3 == 1 else dk if k % 7 == 3 else main


def flick(q, d, l):
    """a ponta repicada vira para fora"""
    e_ = q[-1]
    return q + [e_ + Vector((d.x * l * 0.5, d.y * l * 0.5, -l * 0.95)) * H]


# a FRENTE: as mechas que emolduram o rosto e caem sobre o peito, cada uma com a própria onda
for s in (1, -1):
    for k, (a, x, end, r) in enumerate(((50, 0.092, 0.415, 0.030), (60, 0.112, 0.35, 0.036), (71, 0.13, 0.325, 0.037), (83, 0.146, 0.36, 0.036), (96, 0.156, 0.43, 0.034))):
        end += random.uniform(-0.02, 0.02) + (0.02 if s > 0 else 0)
        ph = k * 1.9 + s
        q = [L.from_part(s * a, 34, 0.12, 0.026), L.from_part(s * a, 34, 0.6, 0.04), L.on(s * a, 22, 0.043), L.on(s * (a + 3 * math.sin(ph)), -10, 0.034)]
        j = q[-1]
        q += [Vector((s * (0.112 + 0.008 * k + 0.01 * math.sin(ph)) * H, j.y * 0.8 - 0.012 * H, Z - 0.2 * H)),
              L.front(s * (x + 0.012 * math.sin(ph + 1)), 0.52, 0.02 + 0.004 * (k % 2), WEAR), L.front(s * (x - 0.012 * math.sin(ph + 1)), (0.52 + end) / 2, 0.02, WEAR), L.front(s * (x + 0.012 * math.sin(ph)), end, 0.014, WEAR)]
        tone(k + (s > 0)).append(L.lock(q, r, 8, 0.32, r0=0.4, m=18, tip=0.14, full=0.7))
# as COSTAS: até o meio das costas, largas e desencontradas
for k in range(11):
    a = 108 + k * 14.4
    a = a if a <= 180 else a - 360
    d = L.dir(a, 0)
    x = d.x * 0.165
    ph = k * 2.3
    end = 0.29 + 0.045 * math.sin(ph) + 0.05 * abs(d.x)
    q = [L.from_part(a, 28, 0.12, 0.026), L.from_part(a, 28, 0.6, 0.042), L.on(a, 24, 0.045), L.on(a + 3 * math.sin(ph), -10, 0.034),
         Vector(((x * 0.95 + 0.01 * math.sin(ph)) * H, max(0.1, 0.13 * max(0.2, d.y)) * H, Z - 0.21 * H)),
         L.front(x + 0.014 * math.sin(ph + 1), 0.5, 0.026 + 0.006 * (k % 2), WEAR, True), L.front(x * 1.03 - 0.014 * math.sin(ph + 1), (0.5 + end) / 2, 0.026, WEAR, True), L.front(x + 0.016 * math.sin(ph), end, 0.016, WEAR, True)]
    tone(k).append(L.lock(q, 0.044, 8, 0.32, r0=0.4, m=18, tip=0.16, full=0.72))
# a CAMADA REPICADA por cima: para no ombro e vira para fora (a miniatura)
for k, (a, zt, l) in enumerate(((62, -0.2, 0.05), (88, -0.25, 0.055), (112, -0.22, 0.05), (138, -0.3, 0.04), (165, -0.25, 0.045), (-168, -0.31, 0.045), (-142, -0.24, 0.045), (-116, -0.28, 0.05), (-90, -0.21, 0.055), (-65, -0.24, 0.05))):
    d = L.dir(a, 0)
    q = [L.from_part(a, 28, 0.2, 0.034), L.from_part(a, 28, 0.65, 0.054), L.on(a, 20, 0.058), L.on(a + 4 * math.sin(k * 1.7), -12, 0.05), Vector((hc[0] + d.x * 0.165 * H, hc[1] + d.y * 0.165 * H, Z + zt * H))]
    tone(k + 1).append(L.lock(flick(q, d, l), 0.031, 7, 0.38, r0=0.4, m=14, tip=0.18, full=0.68))
# as duas cortinas curtas da frente, que abrem da risca e caem na altura da bochecha: DUAS por lado, em alturas diferentes
# (quatro quase na mesma altura se atravessavam e serrilhavam)
for s in (1, -1):
    for k in range(2):
        up = 0.016 * k
        q = [L.on(6 + s * 3, 60 + 8 * k, 0.034 + up), L.on(6 + s * (15 + 5 * k), 48 + 11 * k, 0.052 + up), L.on(s * (32 + 8 * k), 30 + 13 * k, 0.052 + up), L.on(s * (46 + 9 * k), 4 + 11 * k, 0.04 + up)]
        e_ = q[-1]
        q.append(Vector((e_.x * (1.04 + 0.05 * k), e_.y - 0.008 * H, Z - (0.07 + 0.07 * k) * H)))
        (main if k else hi).append(L.lock(q, 0.034, 7, 0.3, r0=0.5, tip=0.16, full=0.62))
# a mecha presa do lado esquerdo dela, puxada para trás por cima das outras, com a ponta enfiada no cabelo
q = [L.on(30, 48, 0.034), L.on(50, 34, 0.052), L.on(80, 22, 0.058), L.on(112, 15, 0.058), L.on(140, 9, 0.054), L.on(160, 3, 0.03)]
main.append(L.lock(q, 0.026, 7, 0.34, m=14, r0=0.5, tip=0.3, full=0.8))
hi.append(L.lock([p + Vector((0, 0, 0.012 * H)) for p in q], 0.012, 6, 0.6, m=14, r0=0.4, tip=0.3, full=0.8))


def WH(p):
    """o cabelo comprido: preso à cabeça em cima e deitado no peito embaixo"""
    k = smoothstep(Z - 0.1 * H, hz + 0.5 * H, p[2])
    return {'hd': 1 - k, 'chest': k}


b.add('hair_main', merge(*main), m['hair'], region='body', subdiv=0, weight_fn=WH)
b.add('hair_dark', merge(*dk), m['hair_dk'], region='body', subdiv=0, weight_fn=WH)
b.add('hair_lights', merge(*hi), m['hair_hi'], region='body', subdiv=0, weight_fn=WH)
b.export(OUT)
