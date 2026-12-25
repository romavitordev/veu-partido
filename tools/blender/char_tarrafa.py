"""
TARRAFA (Transtornados, Hexatombe) — public/models/tarrafa.glb
Referências (galeria da wiki "Tarrafa"): "Arte Tarrafa em Hexatombe" (frente) e "… de costas": magro e de torso nu, a pele
pálida riscada de sangue; o cabelo preto raspado dos lados com a franja comprida jogada para um lado; o ARAME FARPADO dourado
no pescoço, cruzado no peito e enrolado nos braços; a REDE cravada na carne do lado esquerdo da barriga; a calça verde-musgo
de barra rasgada (uma perna acima do joelho, a outra no meio da canela), o cinto marrom, descalço.
O Arpão do Pescador e a faca em models/transtornadosProps.js.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'tarrafa.glb'
random.seed(13)


def mats():
    sk_ = material('skin_tarrafa', '#cdb49c', 0.75)
    return {
        'skin': sk_, 'pants': sk_, 'shoe': sk_, 'face': material('face_tarrafa', '#ffffff', 0.85), 'shirt': material('nada_tarrafa', '#000000', 0.9), 'coat': sk_,
        'cloth': material('calca_tarrafa', '#474d36', 0.95), 'cloth_dk': material('calca_tarrafa_dk', '#2e3324', 0.95), 'belt': material('belt_tarrafa', '#553626', 0.7),
        'wire': material('arame_tarrafa', '#cf9b3e', 0.35, metal=0.85), 'blood': material('sangue_tarrafa', '#6d1518', 0.45), 'net': material('rede_tarrafa', '#2a1414', 0.8),
        'hair': material('hair_tarrafa', '#1d1b1c', 0.6), 'buzz': material('raspado_tarrafa', '#6f625a', 0.9), 'metal': material('metal_tarrafa', '#8a8074', 0.4, metal=0.7),
    }


L = LizBody(mats, size=(0.97, 0.84, 1.0), arm_r=(0.055, 0.046, 0.037), leg_r=(0.074, 0.058, 0.047), bare=True, masc=True, feet='bare')
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m
for n in ('shirt', 'pantsHips'):  # sem camisa: o torso é a pele
    o = L.part(n)
    b.parts.remove(o)
    bpy.data.objects.remove(o)
L.shirt = tor = L.part('torso')


def musc(p):  # magro: costelas, clavícula, os gomos da barriga
    x, z = p.x / H, (p.z - hz) / H
    v = 0.0
    if p.y < 0:
        v += 0.012 * math.exp(-((abs(x) - 0.075) / 0.05) ** 2 - ((z - 0.42) / 0.05) ** 2)          # peitoral
        v -= 0.008 * math.exp(-(x / 0.012) ** 2) * smoothstep(0.06, 0.14, z) * smoothstep(0.5, 0.44, z)  # o sulco do meio
        v += 0.005 * (ridge(z * 30, 2) - 0.45) * math.exp(-((abs(x) - 0.04) / 0.03) ** 2) * smoothstep(0.04, 0.09, z) * smoothstep(0.3, 0.26, z)
        v += 0.008 * math.exp(-((z - 0.545 - abs(x) * 0.1) / 0.012) ** 2) * smoothstep(0.02, 0.06, abs(x))  # clavícula
    else:
        v -= 0.01 * math.exp(-(x / 0.014) ** 2) * smoothstep(0.5, 0.4, z)
        v += 0.009 * math.exp(-((abs(x) - 0.09) / 0.04) ** 2 - ((z - 0.42) / 0.07) ** 2)                 # escápulas
    v += 0.0045 * (ridge(z * 24 + abs(x) * 6, 2) - 0.45) * smoothstep(0.07, 0.12, abs(x)) * smoothstep(0.2, 0.26, z) * smoothstep(0.42, 0.36, z)  # costelas
    return v * H


relief(tor, musc)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- A CALÇA rasgada
b.add('calcaQuadril', clothe(tor, lambda p: p.z < hz + 0.035 * H, 0.014 * H, cuts=1), m['cloth'], region='body', weight_fn=L.WT, subdiv=0)
for side, corte in (('L', 0.2), ('R', 0.62)):  # a esquerda dele rasga logo abaixo do joelho; a direita, no meio da canela
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    zc = k.lerp(f, corte).z
    tooth = lambda p: 0.035 * H * abs(math.sin(math.atan2(p.y - k.y, p.x - k.x) * 4.5 + 1.3 * math.sin(math.atan2(p.y - k.y, p.x - k.x) * 2)))
    leg = b.add('calca' + side, clothe(L.part('leg' + side), lambda p, zc=zc: p.z > zc + tooth(p), 0.017 * H, cuts=2), m['cloth'], region='body', subdiv=0, weight_fn=L.W('leg' + side))
    relief(leg, lambda p, k=k: 0.007 * H * (ridge(p.z / H * 14 + n3(p, 9) * 1.8, 2) - 0.35) * (0.5 + math.exp(-((p.z - k.z) / (0.1 * H)) ** 2)))
b.add('belt', rod([Vector((math.sin(a) * 0.176 * H, -math.cos(a) * 0.136 * H, hz + 0.028 * H)) for a in [k / 40 * TAU for k in range(41)]], 0.0155 * H, 6, flat=(outward((0, 0)), 0.35), caps=False), m['belt'], region='torso', subdiv=0)
b.add('buckle', box((0, -0.143 * H, hz + 0.028 * H), (0.036 * H, 0.01 * H, 0.026 * H), 0.003 * H), m['metal'], region='torso', subdiv=0)

# ---------------------------------------------------------------- O ARAME FARPADO
bpy.context.view_layer.update()
for side, v in (('L', 3.4), ('R', 2.8)):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    arm = L.part('arm' + side)
    b.add('arameAnte' + side, L.arame(L.enrola([arm], e.lerp(h, 0.1), e.lerp(h, 0.95), v, 0.003)), m['wire'], region='body', subdiv=0, weight_fn=L.W('arm' + side))
    b.add('arameBraco' + side, L.arame(L.enrola([arm], s.lerp(e, 0.4), s.lerp(e, 0.8), 1.5, 0.003)), m['wire'], region='body', subdiv=0, weight_fn=L.W('arm' + side))
nk = [Vector((math.sin(a) * 0.074 * H, -math.cos(a) * 0.072 * H + 0.006 * H, hz + (0.632 + 0.03 * t) * H)) for t, a in [(k / 40, k / 40 * 2 * TAU) for k in range(41)]]
cor = [L.arame(nk, 0.0036, 0.05)]
for back in (False, True):
    for x0, z0, x1, z1 in ((0.07, 0.58, -0.13, 0.22), (-0.07, 0.58, 0.12, 0.3)):
        cor.append(L.arame([L.front(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t - 0.02 * math.sin(t * math.pi), 0.004, [tor], back) for t in [q / 14 for q in range(15)]]))
cor.append(L.arame(L.enrola([tor], Vector((0, 0, hz + 0.16 * H)), Vector((0, 0, hz + 0.24 * H)), 1.15, 0.004, 2.0, 30)))
b.add('arameTorso', merge(*cor), m['wire'], region='body', subdiv=0, weight_fn=L.WT)

# ---------------------------------------------------------------- A REDE cravada na barriga, do lado esquerdo dele
P = lambda u, v, off: L.front(0.105 + 0.04 * u + 0.012 * v, 0.17 + 0.065 * v, off, [tor])
b.add('ferida', shell_grid([[P(r * math.cos(a), r * math.sin(a) * (0.9 + 0.12 * math.sin(a * 5)), 0.0025) for a in [k / 18 * TAU for k in range(19)]] for r in (0.02, 0.5, 0.95)], 0.003 * H), m['blood'], region='body', subdiv=0, weight_fn=L.WT)
rede = [rod([P(u * 1.05, v, 0.006) for v in [q / 8 * 2 - 1 for q in range(9)]], 0.0026 * H, 4) for u in (-0.8, -0.4, 0, 0.4, 0.8)] + [rod([P(u, v, 0.007) for u in [q / 8 * 2 - 1 for q in range(9)]], 0.0026 * H, 4) for v in (-0.75, -0.4, 0, 0.4, 0.75)]
b.add('rede', merge(*rede), m['net'], region='body', subdiv=0, weight_fn=L.WT)
esc = []  # o sangue que escorre das farpas
for x, z, ln, bk in ((0.02, 0.5, 0.1, False), (-0.06, 0.44, 0.13, False), (0.08, 0.36, 0.09, False), (-0.1, 0.32, 0.1, False), (0.05, 0.12, 0.08, False), (-0.05, 0.5, 0.15, True), (0.06, 0.42, 0.12, True), (0.0, 0.3, 0.12, True), (0.12, 0.09, 0.07, False)):
    esc.append(rod([L.front(x + 0.004 * math.sin(q), z - ln * q / 6, 0.0012, [tor], bk) for q in range(7)], [0.0045 * H * (1 - 0.1 * q) for q in range(7)], 5, flat=(outward((0, 0)), 0.4)))
b.add('sangue', merge(*esc), m['blood'], region='body', subdiv=0, weight_fn=L.WT)

# ---------------------------------------------------------------- O CABELO: raspado dos lados, a franja comprida para a direita dele
bpy.context.view_layer.update()
L.hair_tools((30, 74))
L.cap(lambda a: lk(abs(a), [(0, 47.0), (34, 43.0), (56, 30.0), (74, 4.0), (92, 3.0), (106, 4.0), (128, -14.0), (180, -26.0)]), m['buzz'], 0.0)
main = []
for k in range(9):  # do redemoinho para a frente, caindo sobre o olho direito dele
    u = k / 8
    a1 = 26 - 76 * u
    main.append(L.lock([L.on(24 - 30 * u, 82 - 6 * u, 0.02), L.on(a1 * 0.7 + 8, 66 - 8 * u, 0.056), L.on(a1 - 6, 46 - 8 * u, 0.056), L.on(a1 - 14, 25 - 6 * u, 0.044 + 0.012 * random.random()), L.on(a1 - 21, 8 - 8 * u + random.uniform(-5, 5), 0.036)], 0.028, 7, 0.42, r0=0.6, tip=0.05))
for k in range(12):  # o alto, desgrenhado, para trás
    a = -115 + 230 * k / 11
    main.append(L.lock([L.on(a * 0.5, 84, 0.02), L.on(a, 70, 0.045), L.on(a * 1.1, 54, 0.05 + 0.02 * random.random()), L.on(a * 1.15, 44, 0.035)], 0.026, 7, 0.45, r0=0.6, tip=0.05))
for a, e0, d in ((-20, 70, 0.09), (12, 74, 0.085), (40, 68, 0.08), (-60, 66, 0.085), (150, 72, 0.075)):
    main.append(L.lock([L.on(a, e0, 0.03), L.on(a + 8, e0 - 6, 0.06), L.on(a + 20, e0 - 10, d)], 0.013, 6, 0.6, tip=0.05))
b.add('hair_top', merge(*main), m['hair'], region='head', subdiv=0)
brinco = [L.on(s_ * 84, -14, 0.03) for s_ in (1, -1)]
b.add('brincos', merge(*[ellipsoid(tuple(q), (0.009 * H,) * 3, 8, 6) for q in brinco]), m['metal'], region='head', subdiv=0)
b.export(OUT)
