"""
ELIZABETH WEBBER em A Ordem Paranormal / INICIAÇÃO (28 anos) — public/models/liz_iniciacao.glb
Referências (galeria da wiki "Elizabeth Webber"), vistas lado a lado:
 - "Elizabeth Webber em Iniciação" e "Liz em Iniciação" (a graphic novel): o cabelo preto CURTO repartido do lado esquerdo
   dela, a franja comprida jogada para a direita dela cobrindo a testa e descendo até o queixo; do outro lado o cabelo vai
   para trás da orelha; o jaleco branco de lapela larga, a camiseta verde de gola redonda, as LUVAS descartáveis azuis.
 - "Arte da Elizabeth em A Ordem Paranormal" (corpo inteiro): o jaleco até o meio da coxa com os dois bolsos e o do peito
   com o CRACHÁ, a CÂMERA pendurada na faixa azul-escura, a calça grafite e os tênis brancos.
As armas em models/lizProps.js (a faca de cozinha da Escola Nostradamus e o bisturi).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from liz_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'liz_iniciacao.glb'
random.seed(2019)


def mats():
    return {
        'skin': material('skin_lizini', '#ecccb6', 0.8), 'face': material('face_lizini', '#ffffff', 0.85),
        'shirt': material('shirt_lizini', '#4c9a7c', 0.9), 'coat': material('coat_lizini', '#c4c9ca', 0.9),
        'coat_dk': material('coat_lizini_dk', '#9fa8ae', 0.9), 'hand': material('glove_lizini', '#5fb0c8', 0.45),
        'pants': material('pants_lizini', '#34353c', 0.9), 'shoe': material('shoe_lizini', '#eeece6', 0.7),
        'sole': material('sole_lizini', '#d8d5cc', 0.8), 'toe': material('toe_lizini', '#2c2d33', 0.7),
        'strap': material('strap_lizini', '#24345c', 0.85), 'cam': material('cam_lizini', '#26282e', 0.5),
        'cam_hi': material('cam_lizini_hi', '#8d939b', 0.35, metal=0.7), 'lens': material('lens_lizini', '#3f7fa8', 0.2),
        'badge': material('badge_lizini', '#f6f4ea', 0.6), 'badge_b': material('badge_lizini_b', '#2f6fae', 0.6),
        'pen': material('pen_lizini', '#b8302c', 0.5), 'button': material('button_lizini', '#9aa4ac', 0.5),
        'hair': material('hair_lizini', '#1b1a20', 0.55), 'hair_hi': material('hair_lizini_hi', '#3a3a48', 0.5),
    }


L = LizBody(mats)
b, sk, H, hz, hc, m = L.b, L.sk, L.H, L.hz, L.hc, L.m

# ---------------------------------------------------------------- a gola redonda da camiseta: a pele no alto e o debrum
b.add('neck_rib', rod([L.front(u * 0.085, 0.505 + 0.055 * u * u, 0.004) for u in [k / 10 - 1 for k in range(21)]], 0.0065 * H, 6), m['shirt'], region='body', subdiv=0, weight_fn=L.WT)

# ---------------------------------------------------------------- O JALECO
L.coat(hem=0.31, flare=0.16, lap=0.28, gap=[(-0.31, 0.62), (0.0, 0.5), (0.2, 0.44), (0.4, 0.5), (0.52, 0.62), (0.6, 0.8)], mat=m['coat'], mat_dk=m['coat_dk'])
L.lapel(0.575, 0.27, 0.6, m['coat'], m['coat_dk'])
L.collar(m['coat'], m['coat_dk'])
for s in (1, -1):
    L.patch(f'pocket{s}', s * 0.158, -0.075, 0.08, 0.125, m['coat'], m['coat_dk'], [L.coat_obj])
pk = L.patch('pocketTop', 0.128, 0.335, 0.06, 0.075, m['coat'], m['coat_dk'], [L.coat_obj])
# o CRACHÁ preso no bolso do peito, com a tarja azul, e a caneta
c = L.front(0.128, 0.355, 0.016, [L.coat_obj])
out = Vector((0.5, -0.86, 0))
sd = Vector((0.86, 0.5, 0))


def card(name, c, w, h, mat, d=0.0):
    p = c + out * d * H
    q = [[p + sd * (x * w * H) + Vector((0, 0, -z * h * H)) for x in (-0.5, 0.5)] for z in (-0.5, 0.5)]
    b.add(name, shell_grid(q, 0.004 * H), mat, region='body', subdiv=0, weight_fn=L.WT)


card('badge', c, 0.044, 0.058, m['badge'])
card('badgeBar', c + Vector((0, 0, 0.02 * H)), 0.044, 0.014, m['badge_b'], 0.003)
card('badgePhoto', c + Vector((0, 0, -0.004 * H)) - sd * 0.008 * H, 0.018, 0.022, m['cam_hi'], 0.003)
b.add('pen', rod([c + sd * 0.027 * H + Vector((0, 0, -0.02 * H)), c + sd * 0.027 * H + Vector((0, 0, 0.042 * H))], 0.0045 * H, 6), m['pen'], region='body', subdiv=0, weight_fn=L.WT)
for z in (0.225, 0.13, 0.035):  # os botões, na borda esquerda dela
    i = min(range(len(L.gridz)), key=lambda q: abs(L.gridz[q] - z))
    p = L.grid[i][2] + Vector((L.grid[i][2].x, L.grid[i][2].y, 0)).normalized() * 0.008 * H
    b.add(f'btn{z}', ellipsoid(tuple(p), (0.009 * H, 0.006 * H, 0.009 * H), 8, 5), m['button'], region='body', subdiv=0, weight_fn=L.WS)

# ---------------------------------------------------------------- A CÂMERA na faixa azul-escura
cy = L.front(0.0, 0.33, 0.03)
for s in (1, -1):
    pts = [Vector((s * 0.05 * H, 0.066 * H, hz + 0.632 * H)), Vector((s * 0.076 * H, 0.012 * H, hz + 0.632 * H)), Vector((s * 0.064 * H, -0.058 * H, hz + 0.59 * H))]
    pts += [L.front(s * x, z, 0.012) for x, z in ((0.056, 0.53), (0.05, 0.47), (0.045, 0.41))] + [cy + Vector((s * 0.042 * H, 0, 0.02 * H))]
    b.add(f'camStrap{s}', rod([catmull(pts, i / 16) for i in range(17)], 0.0095 * H, 6, flat=(lambda p: Vector((p.x * 0.6, p.y * 1.4, max(0.0, p.z - hz - 0.56 * H) * 6)), 0.35)), m['strap'], region='body', subdiv=0, weight_fn=L.WT)
b.add('camStrapBack', rod([Vector((math.sin(a) * 0.075 * H, math.cos(a) * 0.07 * H + 0.004 * H, hz + 0.632 * H)) for a in [-0.85 + 1.7 * k / 8 for k in range(9)]], 0.009 * H, 6, flat=(outward((0, 0)), 0.4)), m['strap'], region='body', subdiv=0, weight_fn=L.WT)
b.add('camera', merge(box(tuple(cy), (0.092 * H, 0.036 * H, 0.056 * H), 0.006 * H), box(tuple(cy + Vector((0, 0.002 * H, 0.033 * H))), (0.034 * H, 0.03 * H, 0.018 * H), 0.004 * H)), m['cam'], region='body', subdiv=0, weight_fn=L.WT)
fwd = Vector((0, -1, 0))
b.add('camBand', box(tuple(cy + Vector((0, -0.001 * H, 0.02 * H))), (0.094 * H, 0.038 * H, 0.01 * H), 0.002 * H), m['cam_hi'], region='body', subdiv=0, weight_fn=L.WT)
b.add('camBarrel', rod([cy + fwd * 0.014 * H, cy + fwd * 0.046 * H], [0.026 * H, 0.024 * H], 16), m['cam'], region='body', subdiv=0, weight_fn=L.WT)
b.add('camRing', rod([cy + fwd * 0.044 * H, cy + fwd * 0.05 * H], 0.025 * H, 16), m['cam_hi'], region='body', subdiv=0, weight_fn=L.WT)
b.add('camLens', ellipsoid(tuple(cy + fwd * 0.05 * H), (0.019 * H, 0.006 * H, 0.019 * H), 14, 8), m['lens'], region='body', subdiv=0, weight_fn=L.WT)

L.neckline(lambda x, z, fr: z > 0.585 or (fr and abs(x) < 0.095 and z > 0.505 + 0.055 * (x / 0.085) ** 2))

# ---------------------------------------------------------------- AS LUVAS: o punho do látex aparece na boca da manga
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    b.add('gloveCuff' + side, rod([e.lerp(h, 0.8), e.lerp(h, 0.93), e.lerp(h, 1.0)], [0.043 * H, 0.041 * H, 0.038 * H], 16), m['hand'], region='arm' + side, subdiv=0)
    c1 = e.lerp(h, 0.94)
    b.add('gloveRim' + side, rod([c1 + Vector((math.cos(a) * 0.042 * H, math.sin(a) * 0.042 * H, 0)) for a in [q / 16 * TAU for q in range(17)]], 0.005 * H, 5, caps=False), m['hand'], region='arm' + side, subdiv=0)
L.shoes(m['shoe'], m['sole'], toe=m['toe'], lace=m['toe'])

# ---------------------------------------------------------------- O CABELO CURTO, repartido do lado ESQUERDO dela (+x)
bpy.context.view_layer.update()
L.hair_tools((34, 58))


def low(a):
    aa = abs(a)
    return lk(aa, [(0, 38.0), (40, 32.0), (58, 20.0), (74, 4.0), (92, 6.0), (106, 0.0), (128, -22.0), (180, -34.0)])


L.cap(low, m['hair'], 0.032)
main, hi = [], []
Z = hc[2]
# o lado DIREITO dela e a nuca: mechas largas que descem da risca até o queixo e viram para dentro
for a, zt, r in ((-58, -0.150, 0.026), (-66, -0.172, 0.029), (-76, -0.185, 0.03), (-88, -0.182, 0.031), (-101, -0.176, 0.031), (-114, -0.172, 0.031), (-128, -0.172, 0.031),
                 (-142, -0.175, 0.031), (-156, -0.178, 0.031), (-170, -0.18, 0.031), (176, -0.178, 0.031), (162, -0.174, 0.031), (148, -0.168, 0.03), (134, -0.16, 0.029), (121, -0.148, 0.027)):
    zt += random.uniform(-0.014, 0.012)
    d = L.dir(a, 0)
    q1, q2 = L.from_part(a, 28, 0.55, 0.042), L.on(a, 26, 0.046)
    q3 = L.on(a, -6, 0.036)
    end = Vector((hc[0] + d.x * 0.128 * H, hc[1] + d.y * 0.136 * H, Z + zt * H))
    mid = q3.lerp(end, 0.5) + Vector((d.x, d.y, 0)) * 0.018 * H
    main.append(L.lock([L.from_part(a, 28, 0.12, 0.034), q1, q2, q3, mid, end], r + random.uniform(-0.002, 0.004), 7, 0.4, r0=0.4, tip=0.3, full=0.82))
# as pontas soltas por cima, desiguais
for a, zt in ((-71, -0.155), (-84, -0.15), (-108, -0.145), (-135, -0.15), (-163, -0.148), (170, -0.15), (141, -0.14)):
    d = L.dir(a, 0)
    end = Vector((hc[0] + d.x * 0.15 * H, hc[1] + d.y * 0.155 * H, Z + zt * H))
    hi.append(L.lock([L.from_part(a, 28, 0.35, 0.036), L.on(a, 30, 0.052), L.on(a + 2, -4, 0.049), end], 0.0085, 6, 0.6, r0=0.2))
# a FRANJA jogada: sai da risca, atravessa a testa e desce do lado direito do rosto
for k in range(8):
    u = k / 7
    e0 = 58 + 18 * u
    pts = [L.on(33 - 4 * u, e0, 0.03), L.on(12 - 6 * u, 47 + 20 * u, 0.044), L.on(-15 - 5 * u, 33 + 21 * u, 0.044), L.on(-37 - 3 * u, 14 + 20 * u, 0.034), L.on(-53 - 4 * u, -8 + 16 * u, 0.026)]
    tail = pts[-1]
    pts.append(Vector((tail.x * (1.0 + 0.04 * u), tail.y - 0.004 * H, Z - (0.105 + 0.04 * u) * H)))
    main.append(L.lock(pts, 0.029, 7, 0.4, r0=0.6, tip=0.07, full=0.65))
for u in (0.1, 0.45, 0.8):
    pts = [L.on(31, 60 + 16 * u, 0.045), L.on(8, 48 + 20 * u, 0.062), L.on(-19, 32 + 21 * u, 0.062), L.on(-42, 16 + 16 * u, 0.052), L.on(-57, -6 + 10 * u, 0.042)]
    hi.append(L.lock(pts, 0.008, 6, 0.6, r0=0.2))
hi.append(L.lock([L.on(26, 56, 0.034), L.on(12, 42, 0.036), L.on(-4, 28, 0.03), L.on(-13, 13, 0.02)], 0.009, 6, 0.5))  # um fio solto na testa
# o lado ESQUERDO dela: penteado para trás da orelha
for k in range(5):
    u = k / 4
    pts = [L.on(38 + 6 * u, 60 + 9 * u, 0.026), L.on(56 + 4 * u, 38 + 14 * u, 0.03), L.on(78 + 3 * u, 22 + 13 * u, 0.034), L.on(100, 8 + 10 * u, 0.036), L.on(113 + 3 * u, -14 + 6 * u, 0.03)]
    e_ = pts[-1]
    pts.append(Vector((e_.x * 0.96, e_.y - 0.006 * H, Z - (0.135 + 0.012 * u) * H)))
    main.append(L.lock(pts, 0.025, 7, 0.4, tip=0.1))
pts = [L.on(44, 54, 0.026), L.on(60, 30, 0.028), L.on(69, 6, 0.018), L.on(70, -16, 0.014)]  # a mecha que escapa na frente da orelha
main.append(L.lock(pts, 0.013, 6, 0.45))
b.add('hair_main', merge(*main), m['hair'], region='head', subdiv=0)
b.add('hair_lights', merge(*hi), m['hair_hi'], region='head', subdiv=0)
b.export(OUT)
