"""
JOUI JOUKI em O SEGREDO NA FLORESTA, 23 anos — public/models/joui_osnf.glb (1,80 m, esguio e atlético: o ginasta)
Pelas artes da wiki (a promocional, a capa da Equipe E e a das seringas):
  · cabelo preto liso e curto em cuia desfiada, franja repartida; orelhas à mostra; rosto fino, sem barba e sem máscara;
  · a camisa vermelha comprida de GOLA ALTA com o punho canelado; a bandoleira preta da espingarda em diagonal;
  · a pulseira dos três pingentes (Brasil, Itália e Japão); calça preta justa e tênis pretos.
A katana, a bainha, a espingarda e as soqueiras são de código.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'joui_osnf.glb'
random.seed(2307)
PELE, VERM, VERM_D, CAL, PRETO, ACO = '#dfb798', '#8a2a28', '#5c1d1d', '#2f2f34', '#1d1d20', '#a4a6ac'
C = Corpo('joui_osnf', (0.95, 0.94, 1.0), PELE, VERM,
          [(-0.1, 0.158, 0.118), (-0.03, 0.156, 0.116), (0.05, 0.148, 0.112), (0.14, 0.146, 0.11), (0.28, 0.166, 0.12), (0.4, 0.186, 0.13), (0.48, 0.184, 0.124), (0.555, 0.136, 0.1), (0.6, 0.088, 0.082), (0.62, 0.078, 0.074)],
          arm_r=(0.055, 0.047, 0.039), leg_r=(0.082, 0.065, 0.051), head_r=(0.129, 0.141, 0.156), peito=0.01)
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
relief(C.shirt, lambda p: 0.006 * H * (ridge((p.z - hz) / H * 11 - abs(p.x) / H * 9 + n3(p, 5) * 1.8, 2) - 0.45))
C.pinta(C.shirt, VERM, 1.7)
T0 = arvores(C.shirt)
gl = []
for z, r in ((0.585, 0.09), (0.6, 0.085), (0.65, 0.078), (0.69, 0.075), (0.7, 0.079), (0.692, 0.086), (0.64, 0.089), (0.625, 0.085)):
    gl.append([P(math.sin(a) * r, -math.cos(a) * r + 0.004, z + 0.003 * math.sin(a * 3)) for a in [i / 40 * TAU for i in range(41)]])
C.vc('golaAlta', shell_grid(gl, 0.005 * H), VERM, 'pano', lambda p: {'neck': 0.7, 'chest': 0.3}, forte=1.5)
C.vc('ziper', rod([C.sup(T0, 0.0, z, 0.002) for z in (0.57, 0.45, 0.3, 0.15, 0.09)], 0.0055 * H, 6), VERM_D, 'pano', C.WC)
for side in ('L', 'R'):
    C.manga(side, VERM, ate=0.9, r=(0.074, 0.07, 0.064, 0.05), dobras=1.4)
    e, h = sk['e' + side], sk['hand' + side]
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    pn = [[e.lerp(h, t) + D(q / 36 * TAU) * r * (1 + 0.05 * (q % 2)) * H for q in range(37)] for t, r in ((0.85, 0.05), (0.88, 0.047), (0.97, 0.043), (0.985, 0.036))]
    C.vc('punho' + side, shell_grid(pn, 0.005 * H), VERM_D, 'pano', wf, forte=1.4)
# a bandoleira da espingarda e a fivela
C.fita('bandoleira', [P(-0.125, 0.04, 0.622), P(-0.128, -0.045, 0.612)] + [C.sup(T0, a, z, 0.008) for a, z in ((-0.78, 0.52), (-0.4, 0.4), (0.0, 0.28), (0.45, 0.17), (1.0, 0.09), (1.6, 0.06), (2.3, 0.14), (3.0, 0.32), (3.6, 0.48))] + [P(-0.125, 0.06, 0.62)], 0.017, PRETO, n=60)
C.vc('fivela', gira(rod([Vector((x * H, 0, z * H)) for x, z in ((-0.022, -0.016), (0.022, -0.016), (0.022, 0.016), (-0.022, 0.016), (-0.022, -0.016))], 0.0042 * H, 5), -0.2, C.sup(T0, -0.2, 0.335, 0.018)), ACO, 'metal', C.WC)
h = sk['handL']  # a pulseira com os três pingentes
wl = lambda p: auto_weights(sk, p, 'armL')
C.vc('pulseira', rod([h + D(q / 18 * TAU) * 0.041 * H - UP * 0.012 * H for q in range(19)], 0.0036 * H, 5, caps=False), ACO, 'metal', wl)
for a, cor in ((0.2, '#2f7a45'), (0.9, '#b8b4ac'), (1.6, '#a83434')):
    c = h + D(a) * 0.045 * H - UP * 0.028 * H
    C.vc(f'pingente{a}', gira(box((0, 0, 0), (0.017 * H, 0.005 * H, 0.012 * H), bevel=0.001), a, c), cor, 'metal', wl)

C.calca(CAL, r=(0.094, 0.09, 0.077, 0.064), quadril=(0.166, 0.128, 0.112), barra=0.84, embola=1.1, dobras=1.1)
C.calcado(PRETO, '#b9b6b0', cano=0.03, biqueira='#26262a', cadarco='#5c5c62', r_cano=0.056, boca='#2a2a2e', larg=0.98, alto_sola=0.028)

# a barra da camisa cai POR FORA da calça (por dentro ela atravessava o pano)
TB = T0 + arvores(C.calcas['L']) + arvores(C.calcas['R'])
volta = [i / 56 * TAU for i in range(57)]
C.vc('aba', shell_grid([[C.sup(TB, a, z, o + 0.0035 * math.sin(a * 7 + z * 20)) for a in volta] for z, o in ((0.13, 0.002), (0.1, 0.008), (0.06, 0.012), (0.01, 0.014), (-0.04, 0.015), (-0.085, 0.016))], 0.006 * H), VERM, 'pano', C.WS, forte=1.0)
C.vc('barra', rod([C.sup(TB, a, -0.085, 0.016 + 0.0035 * math.sin(a * 7 - 1.7)) for a in volta], 0.0085 * H, 6, caps=False), VERM_D, 'pano', C.WS)
C.corta(C.shirt, lambda c: c.z < hz + 0.05 * H)

# ================================================================ CABELO preto liso em cuia desfiada, a franja repartida
C.hair_tools((14, 72))
CAB, CAB_R = '#212026', '#0d0c10'
low = lambda a: lk(abs(a), [(0, 48), (34, 40), (56, 20), (70, 6), (90, 6), (112, -14), (180, -28)])
C.calota(low, '#151418', 0.034)
M = []
for t0, base, n, r, desce in ((0.62, 0.014, 34, 0.018, 0.03), (0.36, 0.028, 28, 0.019, 0.026), (0.1, 0.036, 22, 0.02, 0.02)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.25, 0.25)) / n
        if abs(a) < 54:
            continue
        e_ = low(a) + (0 if t0 > 0.5 else 15 if t0 > 0.3 else 30) + random.uniform(-5, 5)
        p1, p2 = C.from_part(a, e_, t0, base), C.from_part(a, e_, (t0 + 1) / 2, base + 0.014)
        p3 = C.on(a, e_, base + 0.008)
        M.append(C.lock([p1, p2, p3, p3 + C.dir(a + random.uniform(-14, 14), -30) * random.uniform(0.01, 0.03) * H - UP * desce * random.uniform(0.7, 1.4) * H], r * random.uniform(0.85, 1.1), 6, 0.45, r0=0.6, tip=0.04))
for a0, a1, e1, r in ((16, 24, 22, 0.015), (22, 34, 10, 0.0165), (30, 45, 0, 0.0165), (38, 57, -10, 0.016), (10, 8, 29, 0.013), (4, -8, 24, 0.0145), (-4, -21, 18, 0.016), (-12, -33, 9, 0.0165), (-22, -45, -2, 0.0165), (-34, -58, -12, 0.016)):
    M.append(C.lock([C.on(14 + (a0 - 14) * 0.4, 69, 0.028), C.on(a0, 57, 0.054), C.on((a0 + a1) / 2, (52 + e1) / 2 + 6, 0.046), C.on(a1 * 0.97, e1 + 12, 0.034), C.on(a1 * 0.94, e1, 0.022)], r, 6, 0.42, r0=0.65, tip=0.04))
C.cabelo(M, CAB, raiz=CAB_R)
C.fim(OUT)
