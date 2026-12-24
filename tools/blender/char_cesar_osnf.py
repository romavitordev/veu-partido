"""
CESAR OLIVEIRA COHEN em O SEGREDO NA FLORESTA, 30 anos — public/models/cesar_osnf.glb (1,75 m, magro e curvado)
Pelas artes da wiki ("Cesar Cohen em O Segredo na Floresta", a promocional, a da funda e as capas da Equipe E):
  · cabelo preto GRANDE e volumoso até o ombro, desfiado, as mechas caindo na testa; olheiras; a sombra da barba;
  · blusa preta de gola alta e mangas compridas; por cima o colete de lã com LOSANGOS verde-musgo e marrom, a barra canelada;
  · calça escura e sapato preto; o celular no bolso. A Desert Eagle, a karambit e a funda são de código.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'cesar_osnf.glb'
random.seed(3017)
PELE, BLUSA, LA, LA2, LA3, CAL, PRETO = '#d2a88c', '#25262a', '#38392f', '#5f5f42', '#54453a', '#2b2b30', '#1c1c1f'
C = Corpo('cesar_osnf', (0.93, 0.93, 0.975), PELE, BLUSA,
          [(-0.06, 0.158, 0.12), (0.03, 0.152, 0.116), (0.13, 0.15, 0.114), (0.28, 0.162, 0.12), (0.4, 0.176, 0.128), (0.48, 0.174, 0.122), (0.555, 0.13, 0.1), (0.6, 0.086, 0.082), (0.62, 0.077, 0.073)],
          arm_r=(0.052, 0.044, 0.037), leg_r=(0.08, 0.063, 0.05), head_r=(0.13, 0.142, 0.156), peito=0.004)
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
T0 = arvores(C.shirt)
ab = lambda a: abs(math.atan2(math.sin(a), math.cos(a)))
gl = []
for z, r in ((0.585, 0.092), (0.6, 0.087), (0.64, 0.08), (0.695, 0.077), (0.708, 0.081), (0.698, 0.09), (0.65, 0.094), (0.63, 0.088)):
    gl.append([P(math.sin(a) * r * (1 + 0.03 * (q % 2)), -math.cos(a) * r * (1 + 0.03 * (q % 2)) + 0.004, z + 0.004 * math.sin(a * 2 + 1)) for q, a in enumerate([i / 52 * TAU for i in range(53)])])
C.vc('golaAlta', shell_grid(gl, 0.005 * H), BLUSA, 'pano', lambda p: {'neck': 0.7, 'chest': 0.3}, forte=1.5)
for side in ('L', 'R'):
    C.manga(side, BLUSA, ate=0.96, r=(0.068, 0.064, 0.06, 0.05), dobras=1.4, punho='#1d1d20')

# ================================================================ COLETE de lã: os losangos, a gola e a barra caneladas
alto = lambda a: lk(ab(a), [(0, 0.5), (0.35, 0.515), (0.7, 0.57), (1.0, 0.55), (1.3, 0.46), (1.6, 0.44), (2.0, 0.47), (2.5, 0.565), (3.14, 0.585)])


def losango(p):
    a, z = math.atan2(p.x, -p.y), (p.z - hz) / H
    if z > 0.37 or z < 0.02:
        return LA
    u, v = a / (TAU / 14), (z - 0.02) / 0.117
    i, j = math.floor(u + v), math.floor(u - v)
    return LA2 if (i + j) % 2 == 0 and i % 2 == 0 else LA3 if (i + j) % 2 == 0 else LA


C.solta('colete', LA, [(0.58, 0.15, 0.11), (-0.04, 0.17, 0.13)], fim=lambda a: -0.045, sobe=alto, dobra=0.0, junto=(T0, 0.013), thick=0.01, n=112, m=34, wf=C.WC)
relief(C.part('colete'), lambda p: 0.0045 * H * (ridge((p.z - hz) / H * 9 + n3(p, 5) * 1.6, 2) - 0.45))
C.pinta(C.part('colete'), losango, 1.5, 0.1)
TV = arvores(C.part('colete'))
cos_ = []
for q in range(14):  # as linhas finas que cruzam os losangos
    for s in (1, -1):
        a0 = q * TAU / 14
        cos_.append(rod([C.sup(TV, a0 + s * TAU / 14 * (3 * i / 12) + TAU / 28, 0.02 + 0.117 * 3 * i / 12, 0.001) for i in range(13)], 0.0017 * H, 4))
C.vc('linhas', merge(*cos_), '#7a7658', 'pano', C.WC)
C.vc('barraC', shell_grid([[C.sup(T0, q / 90 * TAU, z, o * (1 + 0.25 * (q % 2))) for q in range(91)] for z, o in ((0.0, 0.016), (-0.01, 0.023), (-0.045, 0.021), (-0.052, 0.01))], 0.005 * H), '#31322b', 'pano', C.WT, forte=1.3)
C.vc('gola', rod([C.sup(T0, a, alto(a), 0.017) for a in [i / 80 * TAU for i in range(81)]], 0.0105 * H, 6, caps=False), '#31322b', 'pano', C.WC)
for q in (1, -1):  # os ombros do colete por cima da manga
    g = [[Vector((q * (0.07 + 0.105 * u) * H, (-0.105 + 0.21 * v) * H * (1 - 0.18 * u), hz + (0.632 - 0.03 * u - 0.36 * abs(v - 0.5) ** 1.7) * H)) for u in (0, 0.33, 0.67, 1)] for v in [i / 10 for i in range(11)]]
    C.vc(f'ombro{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.01 * H), LA, 'pano', C.WC, sub=1, forte=1.2)
    C.vc(f'cava{q}', rod([r[-1] for r in g], 0.0095 * H, 6), '#31322b', 'pano', C.WC)

C.calca(CAL, r=(0.095, 0.092, 0.081, 0.072), quadril=(0.166, 0.128, 0.112), barra=0.88, embola=1.3, dobras=1.2)
C.calcado(PRETO, '#131315', cano=0.02, cadarco='#46464c', r_cano=0.055, boca='#26262a', larg=0.97, alto_sola=0.026)
T = arvores(C.calcas['R'])
l = sk['lR']
C.vc('celular', gira(box((0, 0, 0), (0.05 * H, 0.01 * H, 0.05 * H), bevel=0.003), -0.55, C.sup(T, -0.55, -0.075, 0.008, (l.x, l.y))), '#17181b', 'metal', lambda p: {'lR': 1.0})

# ================================================================ CABELO grande, desfiado, até o ombro
C.hair_tools((-6, 76))
CAB, CAB_R = '#232226', '#0d0c0e'
low = lambda a: lk(abs(a), [(0, 48), (34, 41), (56, 22), (72, 4), (92, -6), (118, -18), (180, -34)])
C.calota(low, '#161518', 0.045)
M = []
i = 0
for t0, off, zf, r, passo in ((0.5, 0.026, -0.27, 0.024, 9), (0.3, 0.044, -0.2, 0.024, 11), (0.1, 0.056, -0.12, 0.024, 13)):  # três camadas que caem e abrem
    a = 60
    while a <= 300:
        i += 1
        q = a if a <= 180 else a - 360
        M.append(C.mecha(q, zf + random.uniform(-0.04, 0.035) + (0.05 if abs(q) < 84 else 0), r * random.uniform(0.85, 1.12), onda=0.011, fase=i * 1.7, off=off, rx=0.146 + off * 0.35, ry=0.15 + off * 0.35, el=22, t0=t0, da=random.uniform(-10, 10), tip=0.04))
        a += passo
for a0, a1, e1, r in ((-10, -15, 23, 0.0135), (-16, -31, 15, 0.0155), (-24, -46, -8, 0.0165), (-34, -56, -30, 0.0175), (-42, -64, -44, 0.0165), (-3, 2, 25, 0.013), (4, 16, 20, 0.0145), (12, 33, 11, 0.0155), (22, 47, -10, 0.0165), (32, 57, -32, 0.0175), (42, 66, -46, 0.0165)):  # a franja em mechas compridas
    M.append(C.lock([C.on(-6 + (a0 + 6) * 0.4, 72, 0.034), C.on(a0, 60, 0.064), C.on((a0 + a1) / 2, (54 + e1) / 2 + 6, 0.056), C.on(a1 * 0.98, e1 + 14, 0.04), C.on(a1 * 0.94, e1, 0.024)], r, 6, 0.42, r0=0.65, tip=0.04))
C.cabelo(M, CAB, raiz=CAB_R)
C.fim(OUT)
