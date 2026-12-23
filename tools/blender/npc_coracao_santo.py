"""
O CORAÇÃO DO SANTO (O Segredo na Floresta, ep. 16; o Parasita de Dimensões na HQ Parte 2) — public/npcs/coracao_santo.glb.
Um coração gigante, PRETO e molhado, suspenso a uns 2 m do chão por tentáculos da grossura de troncos; as veias acendem em
vermelho a cada batida (o material `glow_veia` é do jogo). Quatro tentáculos descem até o chão e recebem os explosivos
(J_tent0…3, a raiz no chão); os outros sobem para a abóbada. J_heart é o músculo (o jogo faz bater).
"""
import sys, os, math, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish
from npc_fera_lib import tube, vein, drips, smooth, radii
from npc_sculpt_lib import Sculpt, vcol_material, n3, ridge, white_vcols
random.seed(616)
reset()
flesh = vcol_material('carne_coracao', 0.2)
glow = material('glow_veia', '#5a0a08', 0.4, emission='#ff2410', strength=1.0)
lodo = material('lodo_coracao', '#0a0a0c', 0.12)
K, G, R_ = (Vector(hex_rgb(c)) for c in ('#0b090b', '#2a1a1e', '#4a1416'))
root = joint('J_body', (0, 0, 0))
Y = 3.7
heart = joint('J_heart', (0, Y, 0), root)
S = Sculpt('coracao')
# o músculo: o ventrículo grande de um lado, o menor do outro, a ponta caída, as aurículas em cima
S.ell((0.25, 0.15, 0.0), (1.35, 1.45, 1.15))
S.ell((-0.6, 0.3, 0.12), (1.0, 1.15, 0.95))
S.chain([(0.1, -0.3, 0), (0.25, -0.95, 0.1), (0.38, -1.5, 0.16)], [1.05, 0.75, 0.36], step=0.35)
S.ell((0.85, 1.05, 0.1), (0.62, 0.5, 0.55))
S.ell((-0.95, 1.1, 0.05), (0.58, 0.48, 0.5))
S.chain([(0.1, 1.0, 0), (0.2, 1.75, -0.05), (0.75, 2.15, -0.1), (1.35, 1.9, -0.1)], [0.42, 0.36, 0.33, 0.3])  # a aorta em arco
S.chain([(-0.35, 1.0, 0.1), (-0.5, 1.7, 0.1), (-0.75, 2.3, 0.05)], [0.34, 0.27, 0.24])
S.chain([(-1.3, 0.6, 0), (-1.75, 1.0, 0.0), (-1.95, 1.6, 0)], [0.32, 0.25, 0.22])
fib = lambda p: ridge(math.atan2(p.x - 0.1, p.z) * 7 + p.y * 3.4 + n3(p, 0.9) * 4, 2)
ob = S.build(heart, flesh, 9000, res=0.06, smooth=3, disp=lambda p: 0.06 * (fib(p) - 0.4) + 0.05 * n3(p, 2.1),
             color=lambda p, _: K.lerp(G, max(0, min(1, fib(p) * 0.9))).lerp(R_, max(0, min(1, n3(p, 1.3) * 1.6))))
for i in range(15):  # as veias acesas: descem das aurículas para a ponta e se ramificam
    a = i / 15 * math.tau
    x, z = math.sin(a), math.cos(a)
    P = [(x * 1.1, 1.2, z * 1.0), (x * 1.35 + 0.2 * math.sin(i * 2), 0.4, z * 1.2), (x * 1.0 + 0.15, -0.5, z * 0.9), (0.35 + x * 0.3, -1.3, 0.15 + z * 0.3)]
    vein(heart, f'veia{i}', ob, P, 0.052, glow, n=26, wob=0.12)
    vein(heart, f'ramo{i}', ob, [P[1], (x * 1.2 + 0.55 * z, 0.0, z * 1.1 - 0.55 * x), (x * 1.0 + 0.75 * z, -0.5, z * 0.9 - 0.75 * x)], 0.03, glow, n=14, wob=0.1)
drips(heart, [(0.38 + math.sin(k) * 0.16, -1.72, 0.16 + math.cos(k) * 0.16) for k in range(5)], lodo, 0.3, 1.0, 0.06)


def tentacle(j, name, P, rs, target, n=26):
    T = Sculpt(name)
    T.chain([tuple(p) for p in smooth(P, n)], radii(rs, n), step=0.4)
    kk = lambda p: ridge(p.length * 7 + n3(p, 1.2) * 3, 3)
    return T.build(j, flesh, target, res=0.065, smooth=2, disp=lambda p: 0.05 * (kk(p) - 0.4) + 0.05 * n3(p, 2.5), color=lambda p, _: K.lerp(G, max(0, min(1, kk(p)))))


# os quatro que descem ao chão (= TENT em src/pve/caverna.js, que põe o modelo em escala HEART.k), a raiz aberta
for i, (x, z) in enumerate(((-7.5, 5.5), (7.5, 5.5), (-8.5, -5.5), (8.5, -5.5))):
    j = joint(f'J_tent{i}', (x, 0, z), root)
    sx, sz = -x, -z
    P = [(0, -0.2, 0), (sx * 0.05, 1.3, sz * 0.04), (sx * 0.3, 3.4, sz * 0.24), (sx * 0.62, 4.5, sz * 0.62), (sx * 0.93, Y + 0.5, sz * 0.93)]
    t = tentacle(j, f'tent{i}', P, [0.95, 0.62, 0.5, 0.45, 0.42], 3000)
    vein(j, 'veiat', t, [(sx * 0.03, 0.4, sz * 0.03 + 0.3), (sx * 0.12, 2.0, sz * 0.1 + 0.2), (sx * 0.4, 3.9, sz * 0.35), (sx * 0.8, 4.4, sz * 0.8)], 0.05, glow, n=30, wob=0.14)
    for k in range(6):
        a = k / 6 * math.tau + i
        tube(j, f'raiz{k}', [(math.sin(a) * 0.5, 0.45, math.cos(a) * 0.5), (math.sin(a) * 1.05, 0.16, math.cos(a) * 1.05), (math.sin(a + 0.3) * 1.9, 0.02, math.cos(a + 0.3) * 1.9)], [0.26, 0.15, 0.02], lodo, n=9, seg=8)
for i in range(7):  # os que sobem para a abóbada
    a = i / 7 * math.tau + 0.3
    x, z = math.sin(a), math.cos(a)
    P = [(x * 0.8, Y + 1.0, z * 0.7), (x * 2.0, Y + 3.4, z * 1.8), (x * 3.8, Y + 5.2, z * 3.4), (x * 6.4, Y + 6.6, z * 5.6)]
    tentacle(root, f'alto{i}', P, [0.42, 0.36, 0.42, 0.7], 1700, 22)
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
