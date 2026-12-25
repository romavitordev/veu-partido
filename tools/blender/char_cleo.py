"""
CLEO BRISA (Transtornados, Hexatombe) — public/models/cleo.glb
Referências (galeria da wiki "Cleo Brisa"): "Arte de Cleo Brisa em Hexatombe" (frente) e "… de costas": o cabelo loiro com
franja repartida no meio e as mechas que emolduram o rosto, o rabo baixo preso com o LAÇO verde; a jaqueta verde-oliva
aberta de gola larga e mangas arregaçadas, com o EMBLEMA da polícia no braço esquerdo dela; o top preto de cordão, a barriga
à mostra; o cinto com o coldre à direita; a bolsa de couro a tiracolo no quadril esquerdo; o jeans azul-petróleo e os
coturnos pretos. A pistola prateada e o pé de cabra em models/transtornadosProps.js.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'cleo.glb'
random.seed(23)


def mats():
    return {
        'skin': material('skin_cleo', '#efcbb2', 0.8), 'face': material('face_cleo', '#ffffff', 0.85),
        'shirt': material('shirt_cleo', '#1f2028', 0.8), 'coat': material('coat_cleo', '#8b9c42', 0.85), 'coat_dk': material('coat_cleo_dk', '#687631', 0.85),
        'pants': material('pants_cleo', '#304a55', 0.9), 'pants_dk': material('pants_cleo_dk', '#203440', 0.9),
        'shoe': material('shoe_cleo', '#1d1b1c', 0.55), 'sole': material('sole_cleo', '#141213', 0.8), 'lace': material('lace_cleo', '#8a8276', 0.8),
        'belt': material('belt_cleo', '#2a201c', 0.6), 'metal': material('metal_cleo', '#a7a9ae', 0.35, metal=0.8),
        'bag': material('bag_cleo', '#5c3726', 0.7), 'bag_dk': material('bag_cleo_dk', '#3b2218', 0.75),
        'badge': material('badge_cleo', '#2c2420', 0.7), 'badge_g': material('badge_cleo_g', '#d0a23c', 0.5),
        'hair': material('hair_cleo', '#d2a75a', 0.6), 'hair_hi': material('hair_cleo_hi', '#ecca86', 0.55), 'bow': material('laco_cleo', '#3f8b46', 0.7),
    }


L = LizBody(mats, size=(0.89, 0.86, 0.95), bare=True)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m

# ---------------------------------------------------------------- A JAQUETA aberta, de barra solta e mangas arregaçadas
L.coat(hem=0, fim=-0.1, flare=0.0, lap=0.5, gap=[(-0.1, 0.98), (0.06, 0.86), (0.25, 0.7), (0.42, 0.6), (0.52, 0.62), (0.6, 0.85)], mat=m['coat'], mat_dk=m['coat_dk'], manga=0.42, solto=0.012, folds=1.25)
L.lapel(0.585, 0.33, 0.42, m['coat'], m['coat_dk'])
L.collar(m['coat'], m['coat_dk'], up=0.004)
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    c = e.lerp(h, 0.44)
    b.add('roll' + side, rod([c + Vector((math.cos(a) * 0.054 * H, math.sin(a) * 0.054 * H, math.sin(a * 2 + 1) * 0.005 * H)) for a in [q / 20 * TAU for q in range(21)]], 0.015 * H, 7, caps=False), m['coat'], region='arm' + side, subdiv=0)
L.corta_braco()
# o emblema da polícia no braço esquerdo dela
bpy.context.view_layer.update()
s, e = sk['sL'], sk['eL']
dg = bpy.context.evaluated_depsgraph_get()
T = BVHTree.FromObject(L.sleeves[0], dg)


def brac(u, v, off):  # u: em volta do braço; v: ao longo
    c = s.lerp(e, v)
    d = Vector((math.cos(u), -math.sin(u), 0))
    q = T.ray_cast(c + d * 0.4 * H, -d)[0]
    return (q or c + d * 0.07 * H) + d * off * H


sh = [(-0.34, 0.22), (0.0, 0.185), (0.34, 0.22), (0.36, 0.36), (0.22, 0.44), (0.0, 0.5), (-0.22, 0.44), (-0.36, 0.36)]
esc = lambda k, off: [[brac(0.45 + u * k * t, 0.33 + (v - 0.33) * k * t, off) for u, v in sh + sh[:1]] for t in (0.02, 0.5, 1.0)]
b.add('badge', shell_grid(esc(1.0, 0.004), 0.004 * H), m['badge'], region='body', subdiv=0, weight_fn=L.W('armL'))
b.add('badgeRim', merge(rod(esc(1.0, 0.007)[2], 0.003 * H, 5, caps=False), shell_grid(esc(0.45, 0.009), 0.003 * H)), m['badge_g'], region='body', subdiv=0, weight_fn=L.W('armL'))

# ---------------------------------------------------------------- O TOP preto: decote redondo, cordão, barriga à mostra
lac = []
for i in range(4):
    z = 0.475 - 0.022 * i
    lac.append(rod([L.front(-0.018, z, 0.004), L.front(0.018, z - 0.018, 0.004)], 0.0026 * H, 5))
    lac.append(rod([L.front(0.018, z, 0.005), L.front(-0.018, z - 0.018, 0.005)], 0.0026 * H, 5))
b.add('topCord', merge(*lac), m['lace'], region='body', subdiv=0, weight_fn=L.WT)
cinta = [L.front(math.sin(a) * 0.15, 0.265, 0.004, back=False) for a in [-1.45 + 2.9 * k / 20 for k in range(21)]]
b.add('topHem', rod(cinta, 0.006 * H, 6), m['shirt'], region='body', subdiv=0, weight_fn=L.WT)

# ---------------------------------------------------------------- O CINTO, o coldre e a BOLSA a tiracolo
b.add('belt', rod([Vector((math.sin(a) * 0.171 * H, -math.cos(a) * 0.132 * H, hz + 0.035 * H)) for a in [k / 40 * TAU for k in range(41)]], 0.0175 * H, 6, flat=(outward((0, 0)), 0.35), caps=False), m['belt'], region='torso', subdiv=0)
b.add('buckle', rod([Vector((x * H, -0.14 * H, hz + (0.035 + z) * H)) for x, z in ((-0.024, -0.017), (0.024, -0.017), (0.024, 0.017), (-0.024, 0.017), (-0.024, -0.017))], 0.0042 * H, 5), m['metal'], region='torso', subdiv=0)
b.add('holster', merge(box((-0.186 * H, -0.012 * H, hz - 0.045 * H), (0.034 * H, 0.062 * H, 0.12 * H), 0.008 * H), box((-0.19 * H, -0.012 * H, hz + 0.025 * H), (0.026 * H, 0.034 * H, 0.03 * H), 0.005 * H)), m['belt'], region='torso', subdiv=0)
F = [L.front(-0.125 + 0.29 * t, 0.555 - 0.52 * t, 0.02, [L.coat_obj, L.shirt]) for t in [k / 14 for k in range(15)]]
B = [L.front(-0.125 + 0.29 * t, 0.555 - 0.52 * t, 0.02, [L.coat_obj], back=True) for t in [k / 14 for k in range(15)]]
alca = F + [Vector((0.19 * H, 0.0, hz + 0.02 * H))] + B[::-1] + [Vector((-0.118 * H, y * H, hz + z * H)) for y, z in ((0.06, 0.618), (0.02, 0.64), (-0.03, 0.626))]
for _ in range(5):
    n = len(alca)
    alca = [alca[i] * 0.5 + (alca[i - 1] + alca[(i + 1) % n]) * 0.25 for i in range(n)]
alca = [q + Vector((q.x, q.y, 0)).normalized() * 0.006 * H for q in alca]
b.add('bagStrap', rod(alca + alca[:1], 0.0125 * H, 6, flat=(lambda p: Vector((p.x, p.y, max(0.0, p.z - hz - 0.55 * H) * 8)), 0.3), caps=False), m['bag_dk'], region='body', subdiv=0, weight_fn=L.WT)
bc = Vector((0.222 * H, 0.004 * H, hz - 0.075 * H))
b.add('bag', box(tuple(bc), (0.062 * H, 0.168 * H, 0.135 * H), 0.014 * H), m['bag'], region='body', subdiv=0, weight_fn=lambda p: {'hips': 0.75, 'lL': 0.25})
b.add('bagFlap', merge(box(tuple(bc + Vector((0.012 * H, 0, 0.024 * H))), (0.056 * H, 0.176 * H, 0.092 * H), 0.012 * H), rod([bc + Vector((0.042 * H, y * H, -0.03 * H)) for y in (-0.03, 0.03)], 0.006 * H, 6)), m['bag_dk'], region='body', subdiv=0,
      weight_fn=lambda p: {'hips': 0.75, 'lL': 0.25})
# as costuras e os bolsos do jeans
for sd in ('L', 'R'):
    l, k, f = sk['l' + sd], sk['k' + sd], sk['foot' + sd]
    sx = 1 if sd == 'L' else -1
    T2 = BVHTree.FromObject(L.part('leg' + sd), bpy.context.evaluated_depsgraph_get())
    P = []
    for t in [q / 14 for q in range(15)]:
        c = l.lerp(k, 0.25 + t * 1.5) if t < 0.5 else k.lerp(f, (t - 0.5) * 1.5)
        q = T2.ray_cast(c + Vector((sx * 0.4 * H, 0, 0)), Vector((-sx, 0, 0)))[0]
        if q:
            P.append(q + Vector((sx * 0.002 * H, 0, 0)))
    b.add('seam' + sd, rod(P, 0.0035 * H, 4), m['pants_dk'], region='body', subdiv=0, weight_fn=L.W('leg' + sd))
L.neckline(lambda x, z, fr: z < 0.262 or z > 0.56 or (fr and abs(x) < 0.1 and z > 0.468 + 0.05 * (x / 0.085) ** 2))
L.shoes(m['shoe'], m['sole'], lace=m['lace'], shaft=0.075)

# ---------------------------------------------------------------- O CABELO LOIRO: franja repartida e o rabo baixo com o laço
bpy.context.view_layer.update()
L.hair_tools((0, 66))
L.cap(lambda a: lk(abs(a), [(0, 36.0), (30, 33.0), (52, 22.0), (72, 4.0), (90, 0.0), (106, -4.0), (128, -24.0), (180, -34.0)]), m['hair'], 0.03)
main, hi = [], []
Z = hc[2]
nuca = Vector((hc[0], hc[1] + 0.155 * H, Z - 0.13 * H))
for a in range(-172, 181, 15):  # tudo penteado para a nuca
    if abs(a) < 62:
        continue
    q = [L.from_part(a, 26, 0.15, 0.03), L.from_part(a, 26, 0.6, 0.042), L.on(a, 22, 0.04), L.on(a + (180 - abs(a)) * 0.25 * (1 if a > 0 else -1), -4, 0.036)]
    main.append(L.lock(q + [q[-1].lerp(nuca, 0.6) + Vector((0, 0.012 * H, 0)), nuca], 0.03, 7, 0.4, r0=0.5, tip=0.5))
for s_ in (1, -1):  # a franja aberta no meio, longa nas têmporas, e as mechas soltas até o queixo
    for k in range(6):
        u = k / 5
        main.append(L.lock([L.on(s_ * (2 + 6 * u), 62 - 4 * u, 0.03), L.on(s_ * (8 + 16 * u), 46 - 4 * u, 0.044), L.on(s_ * (12 + 27 * u), 26 - 4 * u, 0.036), L.on(s_ * (13 + 36 * u), 14 - 14 * u, 0.026)], 0.021, 7, 0.4, r0=0.6, tip=0.08))
    for a, zt, r in ((62, -0.17, 0.02), (72, -0.21, 0.022), (82, -0.15, 0.018)):
        d = L.dir(s_ * a, 0)
        end = Vector((hc[0] + d.x * 0.138 * H, hc[1] + d.y * 0.15 * H, Z + zt * H))
        main.append(L.lock([L.from_part(s_ * a, 26, 0.2, 0.032), L.on(s_ * a, 34, 0.046), L.on(s_ * a, 2, 0.036), L.on(s_ * a, -22, 0.034), end], r, 7, 0.45, r0=0.5, tip=0.08))
    for a, e0 in ((20, 40), (44, 30), (70, 26), (100, 30)):
        hi.append(L.lock([L.from_part(s_ * a, e0, 0.2, 0.04), L.on(s_ * a, e0 + 6, 0.056), L.on(s_ * (a + 6), e0 - 24, 0.05)], 0.008, 6, 0.6, r0=0.2))
for k in range(9):  # o rabo: cai pelas costas em S
    a = k / 9 * TAU
    o = Vector((math.cos(a) * 0.026 * H, math.sin(a) * 0.018 * H, 0))
    main.append(L.lock([nuca + o * 0.6, nuca + o * 1.5 + Vector((0, 0.03 * H, -0.05 * H)), nuca + o * 1.6 + Vector((0.008 * H, 0.026 * H, -0.14 * H)), nuca + o * 0.8 + Vector((0.014 * H, 0.012 * H, -random.uniform(0.21, 0.27) * H))], 0.022, 7, 0.6, r0=0.7, tip=0.1))
b.add('hair_main', merge(*main), m['hair'], region='head', subdiv=0)
b.add('hair_lights', merge(*hi), m['hair_hi'], region='head', subdiv=0)
bow = [rod([nuca + Vector((math.cos(a) * 0.036 * H, math.sin(a) * 0.03 * H, 0)) for a in [q / 14 * TAU for q in range(15)]], 0.0085 * H, 6, caps=False)]
for s_ in (1, -1):
    n0 = nuca + Vector((0, 0.036 * H, 0))
    bow.append(rod([n0, n0 + Vector((s_ * 0.04 * H, 0.012 * H, 0.026 * H)), n0 + Vector((s_ * 0.075 * H, 0.008 * H, 0.012 * H)), n0 + Vector((s_ * 0.04 * H, 0.01 * H, -0.012 * H)), n0], [0.006 * H, 0.013 * H, 0.014 * H, 0.012 * H, 0.006 * H], 6, flat=(lambda p: Vector((0, 1, 0)), 0.4)))
    bow.append(rod([n0, n0 + Vector((s_ * 0.022 * H, 0.014 * H, -0.045 * H)), n0 + Vector((s_ * 0.032 * H, 0.006 * H, -0.09 * H))], [0.006 * H, 0.011 * H, 0.009 * H], 6, flat=(lambda p: Vector((0, 1, 0)), 0.35)))
b.add('laco', merge(*bow), m['bow'], region='head', subdiv=0)
b.export(OUT)
