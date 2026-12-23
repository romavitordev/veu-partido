"""
A ÁRVORE OCA (O Segredo na Floresta: o esconderijo do Manancial na mata de Santo Berço) — public/npcs/arvore_oca.glb.
Um carvalho morto e retorcido, largo na base, com uma fenda ALTA na frente (+z) onde cabe uma pessoa agachada. Por dentro a
casca foi raspada até a madeira clara e o Símbolo Espiral foi riscado dezenas de vezes, uns por cima dos outros; o maior
fica no fundo do oco. Raízes que agarram o chão, galhos secos como dedos. J_body só: a peça não se mexe.
"""
import sys, os, math, random
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from lib import reset, material, export_glb, hex_rgb
from npc_lib import joint, finish
from npc_fera_lib import tube, on_surface
from npc_sculpt_lib import Sculpt, vcol_material, n3, ridge, white_vcols
random.seed(1212)
reset()
bark = vcol_material('casca_oca', 0.95)
dead = material('galho_oca', '#2a221d', 0.95)
mark = material('risco_oca', '#2a0906', 0.8)
moss = material('musgo_oca', '#2c3a24', 1.0)
K, B, LC, W = (Vector(hex_rgb(c)) for c in ('#1c1613', '#43352b', '#6a5745', '#a08a68'))
root = joint('J_body', (0, 0, 0))
H = 4.6  # altura do tronco até os galhos


def bent(y):  # o tronco torce para um lado e volta
    return Vector((0.35 * math.sin(y * 0.55) - 0.1 * y * 0.3, y, -0.12 * y + 0.05 * math.sin(y * 1.3)))


S = Sculpt('tronco')
ys = [i * H / 13 for i in range(14)]
S.chain([tuple(bent(y)) for y in ys], [1.5 - 0.62 * min(1, y / 2.6) + (0.28 if y > 3.9 else 0) for y in ys], step=0.35)
for i in range(9):  # as raízes saem do pé como dedos
    a = i / 9 * math.tau + 0.35 + random.uniform(-.12, .12)
    if abs(math.atan2(math.sin(a), math.cos(a))) < 0.42:
        a += 0.5  # a frente (o oco) fica livre
    r = random.uniform(2.2, 3.1)
    s, c = math.sin(a), math.cos(a)
    S.chain([(s * 0.9, 0.75, c * 0.9), (s * 1.6, 0.26, c * 1.6), (math.sin(a + .15) * r, -0.1, math.cos(a + .15) * r)], [0.5, 0.33, 0.12], step=0.3)
for i, (a, up, out, r) in enumerate(((1.9, 2.6, 2.7, .52), (-1.5, 2.2, 3.0, .5), (3.0, 3.1, 1.9, .46), (0.5, 2.9, 1.7, .38), (-2.5, 1.5, 2.4, .36))):
    b = bent(H - 0.3 - i * 0.12)
    s, c = math.sin(a), math.cos(a)
    P = [tuple(b), (b.x + s * out * .35, b.y + up * .25, b.z + c * out * .35), (b.x + s * out * .75, b.y + up * .5, b.z + c * out * .7), (b.x + s * out + .2, b.y + up, b.z + c * out)]
    S.chain(P, [r, r * .8, r * .55, r * .3], step=0.35)
    for k in range(5):  # os galhos secos, como dedos
        q = Vector(P[2]).lerp(Vector(P[3]), k / 4)
        t = a + random.uniform(-1.1, 1.1)
        L = random.uniform(0.9, 1.9)
        tube(root, f'galho{i}{k}', [tuple(q), (q.x + math.sin(t) * L * .45, q.y + L * .35, q.z + math.cos(t) * L * .45), (q.x + math.sin(t + .5) * L * .8, q.y + L * .5, q.z + math.cos(t + .5) * L * .8), (q.x + math.sin(t) * L * 1.1, q.y + L * .95, q.z + math.cos(t) * L * 1.1)], [r * .3, r * .2, r * .11, .008], dead, n=9, seg=5)
# o OCO: a fenda em amêndoa, alta e funda
FZ = 1.25
for y, w, h in ((0.7, 0.95, 1.0), (1.35, 0.9, 1.1), (2.05, 0.62, 0.95)):
    S.ell((bent(y).x * .7, y, bent(y).z + FZ - 0.25 * min(1, y / 2)), (w, h, 1.75), neg=True)


def hollow(p):  # quanto o ponto está dentro do oco (0…1)
    b = bent(p.y)
    d = math.hypot(p.x - b.x, p.z - b.z)
    r = 1.5 - 0.62 * min(1, p.y / 2.6)
    return max(0, min(1, (r * 0.86 - d) * 4)) if 0.02 < p.y < 2.9 and abs(p.x - b.x * .7) < 1.0 and p.z > b.z - 0.6 else 0


fib = lambda p: ridge(math.atan2(p.x - bent(p.y).x, p.z - bent(p.y).z) * 9 + math.sin(p.y * 0.9) * 1.4 + n3(p, 0.8) * 3, 2)


def col(p, _):
    c = K.lerp(B, max(0, min(1, fib(p) * 1.1))).lerp(LC, max(0, min(1, n3(p, 1.1) * 0.9)))
    return c.lerp(W.lerp(LC, 0.5 + 0.5 * math.sin(p.x * 26 + p.y * 3)), hollow(p) * 0.85) * (1 - 0.45 * hollow(p) * max(0, min(1, (bent(p.y).z + 0.75 - p.z) * 1.6)))  # o fundo mais escuro


ob = S.build(root, bark, 9000, res=0.075, smooth=2, disp=lambda p: (0.09 * (fib(p) - 0.45) + 0.05 * n3(p, 1.9)) * (1 - 0.8 * hollow(p)), color=col)
xs = [v.co for v in ob.data.vertices]
print('OCA caixa', [round(min(c[i] for c in xs), 2) for i in range(3)], [round(max(c[i] for c in xs), 2) for i in range(3)])


import bpy
from npc_sculpt_lib import g2b, b2g
dg = bpy.context.evaluated_depsgraph_get()


def carve(name, x, y, r, turns, w):  # o Símbolo riscado: raios de fora para dentro do oco acham a madeira
    P = []
    n = int(26 * turns)
    for i in range(n + 1):
        t = i / n
        a = t * turns * math.tau + 0.4
        q = (x + math.cos(a) * r * t, y + math.sin(a) * r * t * 1.05, 2.6)
        ok, loc, nor, _ = ob.ray_cast(g2b(q), g2b((0, 0, -1)), distance=6, depsgraph=dg)
        if not ok:
            continue
        g = b2g(loc) + Vector((0, 0, 0.012))
        if P and (g - P[-1]).length > r * 0.7:
            break
        P.append(g)
    if len(P) > 5:
        tube(root, name, [tuple(p) for p in P], [w] * len(P), mark, n=len(P) * 2, seg=5, flat=0.5)


cx = bent(1.4).x * .7
carve('simbolo', cx, 1.4, 0.5, 3.2, 0.02)
for i, (dx, y, r) in enumerate(((-.26, .72, .17), (.24, .62, .2), (.02, .42, .13), (-.2, 2.1, .13), (.17, 2.22, .1), (-.95, 1.5, .16), (.98, 1.25, .19), (.9, 2.1, .12), (-.86, 2.25, .1))):
    carve(f'risco{i}', cx + dx, y, r, 2.4, 0.012)
for k in range(16):  # tufos de musgo no pé
    a = random.uniform(0.6, math.tau - 0.6)
    r = random.uniform(1.35, 1.7)
    x, z = math.sin(a) * r, math.cos(a) * r
    tube(root, f'musgo{k}', [(x, 0.0, z), (x * 1.02, 0.1, z * 1.02), (x * 1.05, 0.02, z * 1.05)], [0.14, 0.17, 0.05], moss, n=5, seg=6, flat=0.6)
white_vcols()
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
