"""
O CARENTE NA FORMA INFANTIL — public/models/carente_menino.glb (a porta do Hotel de Santo Berço, pve/hotel.js)
Pela miniatura "Carente Criança" (wiki): um menino de uns 8 anos, cabeça grande, cabelo castanho curto e desarrumado; o
ROSTO NÃO EXISTE: só pele com cortes vermelhos fundos cruzados (textura face_carente_menino); camiseta azul-clara com a
família de três ursos, bermuda escura, descalço, os punhos fechados.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'carente_menino.glb'
random.seed(8)
PELE, AZUL, AZUL_D, BERMUDA, CASTANHO, CAST_D, CAST_L = '#cfa390', '#7fa3bf', '#5d7f9c', '#3a3230', '#6d5a48', '#43362a', '#8b765f'
C = Corpo('carente_menino', (0.92, 1.0, 0.66), PELE, AZUL,
          [(-0.04, 0.18, 0.142), (0.05, 0.182, 0.142), (0.16, 0.174, 0.136), (0.3, 0.17, 0.13), (0.42, 0.166, 0.122), (0.5, 0.15, 0.108), (0.56, 0.104, 0.088), (0.595, 0.076, 0.072)],
          head_r=(0.19, 0.196, 0.205), arm_r=(0.034, 0.031, 0.026), leg_r=(0.056, 0.046, 0.034), peito=0.0, barriga=0.012, neck_r=0.052)
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
C.pinta(C.shirt, AZUL, 1.2)
C.calca(BERMUDA, r=(0.088, 0.094, 0.092, 0.092), quadril=(0.165, 0.13, 0.11), barra=0.0, dobras=1.2, embola=0.3)

# a camiseta larga: mangas curtas, a gola e a barra solta
for s in 'LR':
    C.manga(s, AZUL, ate=0.4, r=(0.06, 0.07, 0.078, 0.076), dobras=1.4, junta=0.04, punho=AZUL_D)
C.solta('barra', AZUL, [(0.53, 0.15, 0.112), (0.46, 0.176, 0.13), (0.36, 0.182, 0.14), (0.22, 0.184, 0.146), (0.08, 0.19, 0.152), (-0.04, 0.198, 0.16), (-0.12, 0.203, 0.165)], fim=lambda a: -0.12 - 0.012 * math.cos(a * 2), a0=math.pi, a1=3 * math.pi, dobra=0.0045, nd=7, thick=0.011, wf=C.WS, barra=(-0.1, -0.13, AZUL_D))
C.vc('gola', rod([Vector((math.sin(a) * 0.082 * H, -math.cos(a) * 0.078 * H, hz + (0.588 - 0.028 * max(0, math.cos(a))) * H)) for a in [i / 26 * TAU for i in range(27)]], 0.0125 * H, 7, caps=False), AZUL_D, 'pano', C.WC)

# a FAMÍLIA DE URSOS estampada no peito
T = arvores(C.shirt, C.part('barra'))


def urso(a, z, k, cor):
    c = C.sup(T, a, z, 0.0)
    n = Vector((math.sin(a), -math.cos(a), 0))
    lado = Vector((math.cos(a), math.sin(a), 0))
    M = lambda u, v, w: c + lado * u * k * H + UP * v * k * H + n * (w + 0.0045) * H
    def disco(u, v, r, cor_, w, esc=1.0):
        pts = [M(u, v, w)] + [M(u + math.cos(i / 16 * TAU) * r, v + math.sin(i / 16 * TAU) * r * esc, w - 0.0022) for i in range(16)]
        q = [tuple(p) for p in pts]
        return (q, [(0, 1 + i, 1 + (i + 1) % 16) for i in range(16)], None), cor_
    clara, esc = '#b89a78', '#2a201a'
    out = [disco(-0.75, 0.8, 0.42, cor, 0.004), disco(0.75, 0.8, 0.42, cor, 0.004), disco(0, -1.5, 0.95, cor, 0.004, 1.05), disco(0, 0, 1.0, cor, 0.0065),
           disco(0, -0.3, 0.44, clara, 0.0085, 0.8), disco(0, -0.16, 0.15, esc, 0.0105), disco(-0.38, 0.2, 0.12, esc, 0.0088), disco(0.38, 0.2, 0.12, esc, 0.0088)]
    return out


i = 0
for a, z, k, cor in ((-0.36, 0.33, 0.058, '#5f4330'), (0.4, 0.32, 0.053, '#8a6748'), (0.02, 0.17, 0.04, '#74543a')):
    for part, cor_ in urso(a, z, k, cor):
        i += 1
        C.vc(f'urso{i}', part, cor_, 'pano', C.WS if z < 0.2 else C.WT, forte=0.2)

# os PÉS descalços
for s in 'LR':
    q = 1 if s == 'L' else -1
    f = sk['foot' + s]
    U = Clay(0.014)
    U.chain([f + Vector((0, 0.012, 0.075)) * H, f + Vector((0, 0.018, 0.0)) * H], [0.042 * H, 0.043 * H])
    U.chain([f + Vector((0, 0.03, -0.008)) * H, f + Vector((q * 0.006, -0.105, -0.018)) * H], [0.036 * H, 0.034 * H])
    U.ell(f + Vector((q * 0.004, -0.1, -0.018)) * H, (0.05 * H, 0.04 * H, 0.024 * H))
    for i in range(5):
        U.ell(f + Vector((q * (-0.034 + 0.018 * i), -0.146 + 0.0045 * i * i * 0.5, -0.022)) * H, ((0.0135 if i == 0 else 0.0098) * H, 0.017 * H, 0.0125 * H), k=0.004)
    C.b.add('pe' + s, U.mesh(res=0.0036, smooth=2, target=1300), m['skin'], region='body', subdiv=0, weight_fn=lambda p, r='k' + s: auto_weights(sk, p, r))

# ================================================================ CABELO castanho, curto e desarrumado: um redemoinho no alto, a franja em pontas
C.hair_tools((180, 60))
low = lambda a: lk(abs((a + 180) % 360 - 180), [(0, 48), (30, 44), (55, 32), (72, 14), (88, 10), (100, 14), (125, -14), (180, -26)])
C.calota(low, CAST_D, 0.03)
M = []
for fila, (e0, e1, e2, r, passo) in enumerate(((22, 2, -16, 0.024, 13), (46, 24, 4, 0.027, 14), (70, 48, 28, 0.028, 18))):
    a = 62 if fila < 2 else 0
    fim = 298 if fila < 2 else 360
    while a < fim:
        q = a + random.uniform(-4, 4)
        j = random.uniform(-9, 9)
        sobe = max(0, low(q) - 6)
        M.append(C.lock([C.on(q, max(e0, sobe + 20), 0.028), C.on(q + j * 0.4, max(e1, sobe + 6), 0.044), C.on(q + j, max(e2, sobe - 6), 0.03 + random.uniform(0, 0.014))], r, 6, 0.5, r0=0.6, m=8, tip=0.07))
        a += passo
for a in range(-60, 61, 10):  # a franja
    q = a + random.uniform(-3, 3)
    j = random.uniform(-7, 10)
    M.append(C.lock([C.on(q * 0.75, 74, 0.036), C.on(q * 0.95 + j * 0.4, 52, 0.05), C.on(q + j, lk(abs(a), [(0, 27), (40, 24), (60, 8)]) + random.uniform(-6, 5), 0.018)], 0.025, 6, 0.48, r0=0.7, m=9, tip=0.05))
for a in range(0, 360, 40):  # o redemoinho
    M.append(C.lock([C.on(a, 84, 0.034), C.on(a + 14, 74, 0.058), C.on(a + 34, 60, 0.05)], 0.021, 6, 0.5, r0=0.6, m=7, tip=0.06))
C.cabelo(M, CASTANHO, raiz=CAST_D, forte=1.4)
C.fim(OUT)
