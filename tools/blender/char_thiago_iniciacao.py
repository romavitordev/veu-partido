"""
THIAGO FRITZ em A Ordem Paranormal / INICIAÇÃO (33 anos) — public/models/thiago_iniciacao.glb
Referências (galeria da wiki "Thiago Fritz"): "ThiagoIconAOP" (busto: o cabelo castanho curto e bagunçado, com a franja caída
para o lado, a barba por fazer, o cigarro no canto da boca; camisa vinho de manga arregaçada, gravata preta, o COLETE escuro
risca de giz com a corrente do relógio) e "Thiago Iniciação" / "Thiago e Gonzales" (a graphic novel: o topete revolto em
mechas viradas para cima). Calça escura e sapato social: PROPOSTA (nenhuma arte mostra). Armas: models/transtornadosProps.js
(a pistola e a espada longa do Arnaldo com a fita vermelha).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'thiago_iniciacao.glb'
random.seed(2019)


def mats():
    return {
        'skin': material('skin_thiago', '#d6a482', 0.8), 'face': material('face_thiagoini', '#ffffff', 0.85),
        'shirt': material('shirt_thiagoini', '#7c2f33', 0.85), 'shirt_dk': material('shirt_thiagoini_dk', '#571f24', 0.85),
        'coat': material('vest_thiagoini', '#25262d', 0.8), 'coat_dk': material('vest_thiagoini_dk', '#17181d', 0.8), 'giz': material('giz_thiagoini', '#7e8290', 0.8),
        'costas': material('vest_thiagoini_costas', '#3a3b45', 0.55), 'pants': material('pants_thiagoini', '#2c2624', 0.9),
        'shoe': material('shoe_thiagoini', '#1c1413', 0.4), 'sole': material('sole_thiagoini', '#100c0c', 0.8),
        'tie': material('tie_thiagoini', '#121216', 0.6), 'gold': material('relogio_thiagoini', '#d0a03c', 0.35, metal=0.8), 'btn': material('btn_thiagoini', '#0e0e11', 0.4),
        'hair': material('hair_thiagoini', '#5f4030', 0.7), 'hair_hi': material('hair_thiagoini_hi', '#8a6248', 0.65),
        'cig': material('cig_thiagoini', '#eee9dc', 0.9), 'ember': material('brasa_thiagoini', '#ff7a2a', 0.5, emission='#ff6a1a', strength=1.6),
    }


L = LizBody(mats, size=(0.98, 0.9, 0.96), arm_r=(0.06, 0.049, 0.04), leg_r=(0.079, 0.064, 0.053), bare=True, masc=True)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m

# ---------------------------------------------------------------- A CAMISA VINHO: mangas arregaçadas acima do cotovelo e a gola
for side in ('L', 'R'):
    arm, s, e, h = L.part('arm' + side), sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    C = Clay(0.03)
    C.chain([Vector((sx * 0.085 * H, 0.004 * H, s.z - 0.006 * H)), Vector((s.x - sx * 0.02 * H, 0, s.z - 0.04 * H)), s.lerp(e, 0.35), s.lerp(e, 0.75), e.lerp(h, 0.02)],
            [0.05 * H, 0.072 * H, 0.074 * H, 0.069 * H, 0.066 * H])
    b.add('sleeve' + side, C.mesh(res=0.0075, smooth=2, target=1500, disp=lambda p, e=e: 0.007 * H * (ridge(p.z / H * 17 + math.atan2(p.y, p.x - e.x) * 1.3 + n3(p, 7) * 1.6, 2) - 0.4)),
          m['shirt'], region='body', subdiv=0, weight_fn=lambda p, r='arm' + side: auto_weights(sk, p, r))
    for t, rr in ((0.0, 0.0125), (0.1, 0.012)):
        c = e.lerp(h, t)
        b.add(f'roll{side}{t}', rod([c + Vector((math.cos(a) * 0.058 * H, math.sin(a) * 0.058 * H, math.sin(a * 2 + t * 9) * 0.004 * H)) for a in [q / 20 * TAU for q in range(21)]], rr * H, 7, caps=False), m['shirt'], region='arm' + side, subdiv=0)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- O COLETE risca de giz: fechado até o peito, V aberto em cima
GAP = [(-0.075, 0.24), (-0.02, 0.03), (0.3, 0.03), (0.4, 0.2), (0.5, 0.36), (0.58, 0.5), (0.6, 0.6)]
L.coat(hem=0, fim=-0.075, flare=0.0, lap=0.6, gap=GAP, mat=m['coat'], mat_dk=m['coat_dk'], mangas=False, solto=-0.004, folds=0.35)
giz = []  # as riscas, coladas na superfície do colete
N = len(L.grid[0]) - 1
for j in range(1, N, 2):
    P = [r[j] + Vector((r[j].x, r[j].y, 0)).normalized() * 0.0052 * H for r, z in zip(L.grid, L.gridz) if z < 0.52]
    giz.append(rod(P, 0.0014 * H, 3, caps=False))
b.add('riscas', merge(*giz), m['giz'], region='body', subdiv=0, weight_fn=L.WC)
b.add('botoes', merge(*[ellipsoid(tuple(L.front(0.0, z, 0.007, [L.coat_obj])), (0.0085 * H, 0.005 * H, 0.0085 * H), 8, 5) for z in (0.29, 0.215, 0.14, 0.065)]), m['btn'], region='body', subdiv=0, weight_fn=L.WT)
for s_ in (1, -1):  # os dois bolsinhos
    b.add(f'bolso{s_}', rod([L.front(s_ * x, z, 0.008, [L.coat_obj]) for x, z in ((0.055, 0.105), (0.085, 0.11), (0.115, 0.118))], 0.0062 * H, 5), m['coat_dk'], region='body', subdiv=0, weight_fn=L.WT)
el = [L.front(0.0 + 0.085 * t, 0.14 - 0.03 * t - 0.055 * math.sin(t * math.pi), 0.012, [L.coat_obj]) for t in [q / 18 for q in range(19)]]
b.add('corrente', merge(*[ellipsoid(tuple(q), (0.0052 * H, 0.004 * H, 0.0052 * H), 7, 5) for q in el], ellipsoid(tuple(L.front(0.088, 0.098, 0.012, [L.coat_obj])), (0.017 * H, 0.006 * H, 0.017 * H), 14, 6)), m['gold'], region='body', subdiv=0, weight_fn=L.WT)
b.add('fivelaCostas', rod([L.front(x, 0.08, 0.008, [L.coat_obj], back=True) for x in (-0.07, -0.03, 0.0, 0.03, 0.07)], 0.008 * H, 6, flat=(outward((0, 0)), 0.35)), m['costas'], region='body', subdiv=0, weight_fn=L.WT)

# a GOLA de pontas e a GRAVATA preta, afrouxada e torta
L.collar(m['shirt'], m['shirt_dk'], a0=0.3, up=0.006)
kn = L.front(0.006, 0.535, 0.018)
K = Sculpt()
K.ell(kn, (0.021 * H, 0.013 * H, 0.022 * H))
b.add('tieKnot', K.mesh(res=0.003, smooth=2, target=300), m['tie'], region='body', weight_fn=L.WT, subdiv=0)
tb = [kn + Vector((0, 0.004 * H, -0.015 * H))] + [L.front(0.006 + 0.01 * t, 0.51 - 0.17 * t, 0.007) for t in [q / 6 for q in range(1, 7)]]
b.add('tieBody', rod(tb, [(0.012 + 0.014 * q / 6) * H for q in range(7)], 6, flat=(lambda p: Vector((0, -1, 0)), 0.22)), m['tie'], region='body', weight_fn=L.WT, subdiv=0)
L.shoes(m['shoe'], m['sole'], lace=m['btn'])
L.corta_braco()

# ---------------------------------------------------------------- O CABELO: curto dos lados, o topete revolto caindo para a esquerda dele
bpy.context.view_layer.update()
L.hair_tools((-34, 62))
L.cap(lambda a: lk(abs(a), [(0, 44.0), (32, 39.0), (54, 28.0), (72, 0.0), (90, -2.0), (104, 4.0), (126, -18.0), (180, -32.0)]), m['hair'], 0.022)
main, hi = [], []
for k in range(11):  # as mechas do topete: saem da risca, sobem e viram a ponta para cima e para o lado
    u = k / 10
    a = -40 + 78 * u
    up = random.uniform(0.052, 0.074)
    main.append(L.lock([L.on(-34 + 20 * u, 64 + 8 * u, 0.02), L.on(a * 0.75, 58 + 4 * math.sin(k), 0.052), L.on(a + 8, 44 + 3 * math.sin(k * 2), up - 0.01), L.on(a + 18, 34 + 5 * math.sin(k * 1.7), up + 0.004)], 0.03, 7, 0.5, r0=0.6, tip=0.05, full=0.6))
for a0, a1, e1, r in ((-14, 6, 14, 0.018), (2, 24, 10, 0.021), (14, 38, 14, 0.02), (-26, -12, 24, 0.015)):  # a franja que cai na testa
    main.append(L.lock([L.on(a0, 60, 0.03), L.on(a0 + (a1 - a0) * 0.4, 46, 0.055), L.on(a1 - 4, 28, 0.042), L.on(a1, e1, 0.028)], r, 7, 0.45, r0=0.6, tip=0.05))
for k in range(15):  # o alto e a nuca, em mechas curtas desencontradas
    a = -168 + 336 * k / 14
    if abs(a) < 40:
        continue
    main.append(L.lock([L.from_part(a, 30, 0.35, 0.024), L.from_part(a, 26, 0.75, 0.046), L.on(a + 6, 14, 0.044), L.on(a + 12 * math.sin(k * 2.3), -4 if abs(a) > 110 else 10, 0.03)], 0.028, 7, 0.45, r0=0.6, tip=0.08))
for k in range(9):
    a = -44 + 88 * k / 8
    hi.append(L.lock([L.on(a * 0.6 - 8, 62, 0.05), L.on(a, 50, 0.066), L.on(a + 14, 42, 0.074)], 0.0075, 6, 0.6, r0=0.2))
b.add('hair_main', merge(*main), m['hair'], region='head', subdiv=0)
b.add('hair_lights', merge(*hi), m['hair_hi'], region='head', subdiv=0)
# o CIGARRO no canto da boca
q0 = L.on(11, -30, 0.002)
d = Vector((0.35, -0.9, -0.12)).normalized()
b.add('cigarro', rod([q0 - d * 0.006 * H, q0 + d * 0.058 * H], 0.0052 * H, 8), m['cig'], region='head', subdiv=0)
b.add('brasa', rod([q0 + d * 0.056 * H, q0 + d * 0.063 * H], 0.0054 * H, 8), m['ember'], region='head', subdiv=0)
b.export(OUT)
