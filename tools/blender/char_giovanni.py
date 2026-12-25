"""
GIOVANNI OPSPOR, o líder dos Transtornados (Hexatombe) — public/models/giovanni.glb
Referências (galeria da wiki "Giovanni Opspor"), vistas lado a lado: "Arte Giovanni Opspor em Hexatombe" (frente) e "… de
costas": a GAIOLA dourada (tampa em cúpula com pinos em volta e um espigão no alto, doze barras, o aro de baixo pousado nos
ombros, também com pinos), o casaco vinho de lapela larga com a barra de trás em farrapos, as mangas arregaçadas, a camisa
clara de gola alta manchada, a calça marrom reta, sapato preto; o ARAME FARPADO dourado nos antebraços, no ombro e na perna
esquerda dele, e as correntes finas que descem do aro pelas costas. O revólver em models/transtornadosProps.js.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'giovanni.glb'
random.seed(66)


def mats():
    return {
        'skin': material('skin_giovanni', '#d9b49c', 0.8), 'face': material('face_giovanni', '#ffffff', 0.85),
        'shirt': material('shirt_giovanni', '#ffffff', 0.9), 'coat': material('coat_giovanni', '#7a2230', 0.75),
        'coat_dk': material('coat_giovanni_dk', '#4c141d', 0.8), 'pants': material('pants_giovanni', '#4a332a', 0.9),
        'shoe': material('shoe_giovanni', '#1b1718', 0.45), 'sole': material('sole_giovanni', '#120f10', 0.8),
        'belt': material('belt_giovanni', '#1e1716', 0.6), 'gold': material('gaiola_giovanni', '#c8923a', 0.38, metal=0.85),
        'gold_dk': material('gaiola_giovanni_dk', '#7e541f', 0.5, metal=0.8), 'wire': material('arame_giovanni', '#d6a344', 0.35, metal=0.85),
        'hair': material('hair_giovanni', '#33241d', 0.8),
    }


L = LizBody(mats, size=(1.0, 0.92, 1.0), arm_r=(0.056, 0.047, 0.039), leg_r=(0.078, 0.064, 0.054), bare=True, masc=True)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m
HD = lambda p: {'hd': 1.0}
for o in b.parts:
    if o.name == 'shirt':
        o.data.materials[0].diffuse_color = (0.8, 0.75, 0.65, 1)

# a gola alta da camisa e o cinto
b.add('shirtCollar', rod([Vector((math.sin(a) * 0.074 * H, -math.cos(a) * 0.072 * H + 0.008 * H, hz + 0.625 * H)) for a in [k / 28 * TAU for k in range(29)]], 0.02 * H, 7, flat=(outward((0, 0)), 0.45), caps=False),
      m['shirt'], region='body', subdiv=0, weight_fn=L.WT)
b.add('belt', rod([Vector((math.sin(a) * 0.172 * H, -math.cos(a) * 0.132 * H, hz + 0.045 * H)) for a in [k / 40 * TAU for k in range(41)]], 0.017 * H, 6, flat=(outward((0, 0)), 0.35), caps=False),
      m['belt'], region='torso', subdiv=0)
b.add('buckle', box((0, -0.137 * H, hz + 0.045 * H), (0.04 * H, 0.012 * H, 0.032 * H), 0.003 * H), m['gold_dk'], region='torso', subdiv=0)

# ---------------------------------------------------------------- O CASACO: curto na frente, em farrapos atrás
R = [random.random() for _ in range(64)]


def barra(a):
    a %= TAU
    tras = smoothstep(0.9, 2.3, math.pi - abs(a - math.pi))  # 0 na frente, 1 nas costas
    i = a / TAU * 26
    k, f = int(i) % 26, i % 1
    dente = 1 - (0.1 + 0.26 * R[k]) * abs(2 * f - 1) ** 1.3  # os bicos do pano rasgado
    return (0.42 + 0.58 * tras) * dente


L.coat(hem=0.62, flare=0.2, lap=0.3, gap=[(-0.62, 1.15), (-0.25, 0.92), (0.0, 0.66), (0.2, 0.5), (0.42, 0.46), (0.54, 0.6), (0.6, 0.85)],
       mat=m['coat'], mat_dk=m['coat_dk'], barra=barra, manga=0.12, sleeve_r=0.96, folds=1.1)
L.lapel(0.565, 0.16, 0.5, m['coat'], m['coat_dk'])
L.collar(m['coat'], m['coat_dk'])
for side in ('L', 'R'):  # a manga arregaçada: duas voltas grossas de pano
    e, h, s = sk['e' + side], sk['hand' + side], sk['s' + side]
    for t, rr in ((0.02, 0.0125), (0.12, 0.0115)):
        c = e.lerp(h, t)
        b.add(f'roll{side}{t}', rod([c + Vector((math.cos(a) * 0.058 * H, math.sin(a) * 0.058 * H, math.sin(a * 2) * 0.004 * H)) for a in [q / 20 * TAU for q in range(21)]], rr * H, 7, caps=False),
              m['coat'], region='arm' + side, subdiv=0)
L.shoes(m['shoe'], m['sole'])
L.corta_braco()

# ---------------------------------------------------------------- CABELO: castanho curto, raspado dos lados
bpy.context.view_layer.update()
L.hair_tools((20, 70))
L.cap(lambda a: lk(abs(a), [(0, 44.0), (34, 40.0), (56, 30.0), (74, 4.0), (92, 2.0), (106, 4.0), (128, -18.0), (180, -30.0)]), m['hair'], 0.012)
top = []
for k in range(26):
    a, e0 = random.uniform(-150, 150), random.uniform(50, 80)
    top.append(L.lock([L.on(a, e0, 0.016), L.on(a * 0.8 + 6, e0 - 9, 0.032), L.on(a * 0.8 + 14, e0 - 19, 0.026)], 0.014, 6, 0.5, r0=0.5))
b.add('hair_top', merge(*top), m['hair'], region='head', subdiv=0)

# ---------------------------------------------------------------- A GAIOLA
C = Vector((hc[0], hc[1], 0))
z0, z1 = hz + 0.62 * H, hc[2] + 0.2 * H
RG = 0.188 * H
ring = lambda z, r, th, seg=44, fl=None: rod([C + Vector((math.cos(a) * r, math.sin(a) * r, z)) for a in [k / seg * TAU for k in range(seg + 1)]], th, 8, caps=False)


def disc(prof, seg=44):  # um torno: [(z, r)]
    return shell_grid([[C + Vector((math.cos(a) * r, math.sin(a) * r, z)) for a in [k / seg * TAU for k in range(seg + 1)]] for z, r in prof], 0.007 * H)


b.add('gaiola_aro', merge(disc([(z0 - 0.008 * H, RG * 1.14), (z0 + 0.006 * H, RG * 1.1), (z0 + 0.026 * H, RG * 0.98), (z0 + 0.034 * H, RG * 0.9)]), ring(z0 - 0.004 * H, RG * 1.13, 0.009 * H), ring(z0 + 0.034 * H, RG * 0.93, 0.007 * H)),
      m['gold'], region='head', subdiv=0, weight_fn=HD)
b.add('gaiola_tampa', merge(disc([(z1, RG * 0.95), (z1 + 0.006 * H, RG * 1.13), (z1 + 0.024 * H, RG * 1.12), (z1 + 0.036 * H, RG * 1.0), (z1 + 0.058 * H, RG * 0.7), (z1 + 0.074 * H, RG * 0.38), (z1 + 0.08 * H, RG * 0.02)]),
                            ring(z1 + 0.014 * H, RG * 1.14, 0.01 * H), ring(z1 + 0.05 * H, RG * 0.82, 0.005 * H)), m['gold'], region='head', subdiv=0, weight_fn=HD)
bars = [rod([C + Vector((math.cos(a) * RG, math.sin(a) * RG, z)) for z in (z0 + 0.01 * H, (z0 + z1) / 2, z1 + 0.012 * H)], 0.0075 * H, 7) for a in [(k + 0.5) / 12 * TAU for k in range(12)]]
b.add('gaiola_barras', merge(*bars), m['gold'], region='head', subdiv=0, weight_fn=HD)
sp = [cone((C.x, C.y, z1 + 0.07 * H), (C.x, C.y, z1 + 0.165 * H), 0.019 * H, 9)]
for k in range(14):  # os pinos da tampa e do aro
    a = k / 14 * TAU
    d = Vector((math.cos(a), math.sin(a), 0))
    p = C + d * RG * 1.1 + Vector((0, 0, z1 + 0.02 * H))
    sp.append(cone(tuple(p), tuple(p + d * 0.036 * H + Vector((0, 0, 0.022 * H))), 0.0105 * H, 7))
    p = C + d * RG * 1.1 + Vector((0, 0, z0 + 0.004 * H))
    sp.append(cone(tuple(p), tuple(p + d * 0.042 * H + Vector((0, 0, 0.012 * H))), 0.0105 * H, 7))
b.add('gaiola_pinos', merge(*sp), m['gold_dk'], region='head', subdiv=0, weight_fn=HD)

# ---------------------------------------------------------------- O ARAME FARPADO
bpy.context.view_layer.update()
for side, v in (('L', 3.2), ('R', 2.6)):
    e, h = sk['e' + side], sk['hand' + side]
    b.add('arameBraco' + side, L.arame(L.enrola([L.part('arm' + side)], e.lerp(h, 0.2), e.lerp(h, 0.98), v, 0.004)), m['wire'], region='body', subdiv=0, weight_fn=L.W('arm' + side))
s, e = sk['sL'], sk['eL']
b.add('arameOmbro', L.arame(L.enrola([L.sleeves[0]], s.lerp(e, 0.3), s.lerp(e, 0.72), 1.7, 0.005)), m['wire'], region='body', subdiv=0, weight_fn=L.W('armL'))
l, k, f = sk['lL'], sk['kL'], sk['footL']
b.add('aramePerna', L.arame(L.enrola([L.part('legL')], l.lerp(k, 0.45), k.lerp(f, 0.6), 4.2, 0.005)), m['wire'], region='body', subdiv=0, weight_fn=L.W('legL'))
cor = []  # as correntes finas: do aro pelo peito e pelas costas
for back in (False, True):
    for x0, x1, zz in ((-0.06, -0.15, 0.3), (0.06, 0.15, 0.27), (0.02, 0.09, 0.2)):
        cor.append(L.arame([L.front(x0 + (x1 - x0) * t, 0.575 - (0.575 - zz) * t, 0.012, [L.coat_obj, L.shirt], back) for t in [q / 12 for q in range(13)]], 0.0028, 0.07, 0.01))
cor.append(L.arame([L.front(0.075 * math.sin(t * math.pi - math.pi / 2), 0.56 - 0.13 * math.sin(t * math.pi), 0.014, [L.coat_obj, L.shirt]) for t in [q / 16 for q in range(17)]], 0.0028, 0.07, 0.01))
b.add('correntes', merge(*cor), m['wire'], region='body', subdiv=0, weight_fn=L.WT)
b.export(OUT)
