"""
A MARIONETE (invocação de Morte do Dante) — modelo NOVO (2026-12-25), escrito do zero a partir da arte dela em Calamidade
(a miniatura colorida e a dela morta, vistas na galeria da wiki); nada do modelo anterior foi aproveitado.

O que a arte mostra, e o que cada parte daqui faz:
  - o corpo pendurado pelas costas: o tronco DEITADO para a frente, enfaixado num pano azul-acinzentado rasgado, com estacas de
    osso saindo das costas e outras atravessando a barriga;
  - a cabeça tombada na ponta de um pescoço de vértebras: crânio careca marrom-rosado, amarrado por cordas claras, os cabelos
    pretos compridos caindo reto e a mandíbula arrancada para baixo, com dentes grandes e o Lodo verde-água pingando;
  - os dois cotovelos ERGUIDOS acima do corpo, como se puxados por fios (que ninguém vê), com as pontas dos ossos sobrando;
  - o braço direito são galhos de osso: um mastro alto amarrado com trapos no cotovelo, uma mão com garras pendurada nele e,
    embaixo, um pedaço de coluna atado com corda que segura a FOICE, um osso curvo do tamanho do corpo;
  - o braço esquerdo vestido de trapos, com a mão de garras enormes pendurada;
  - a saia em camadas de tiras, comprida atrás, e as pernas finas balançando sem tocar o chão.
PROPOSTA: as medidas, a parte de trás do corpo e o miolo da saia (a arte não mostra).

Peças rígidas penduradas em juntas (empties J_*), animadas em src/combat/npcs.js → Marionette.posePuppet. A POSE DE REPOUSO JÁ É A DA
ARTE: com as juntas em rotação zero, ela está pendurada assim; o jogo só soma os trancos e os golpes.
Medidas no espaço do jogo (x = esquerda dela, y = cima, z = frente).
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from lib import reset, material, export_glb, hex_rgb, TAU
from npc_lib import joint
from npc_sculpt_lib import vcol_material
import sculpt_lib as SL

random.seed(41)
reset()

CORPO = vcol_material('corpo_marionete', 0.7)
CABELO = vcol_material('hair_marionete', 0.5)
LODO = material('glow_lodo_marionete', '#4fbfa8', 0.2, emission='#3fae98', strength=1.0)

COR = {k: Vector(hex_rgb(v)) for k, v in dict(
    pano='#4a6490', pano_esc='#161f33', pano_cla='#8aa4c6',
    osso='#7b665d', osso_esc='#2c211f', osso_cla='#c2ada3',
    pele='#9d8079', pele_esc='#402c2b', pele_cla='#d2bcb3',
    perna='#654a41', perna_esc='#1d1210', corda='#c2b69f', corda_esc='#6a5c48',
    dente='#e6d6c0', garra='#1b1518', lamina='#6a6670', lamina_cla='#aaa6ab', preto='#0b080a',
).items()}


# ------------------------------------------------------------------ ferramentas
def B(p):
    return Vector((p[0], -p[2], p[1]))


def G(p):
    return Vector((p.x, p.z, -p.y))


def lim(x):
    return max(0.0, min(1.0, x))


def degrau(a, b, x):
    t = lim((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a.lerp(b, lim(t))


def crista(x, n=2):
    return (0.5 + 0.5 * math.cos(x)) ** n


def ru(p, s=1.0, d=0.0):
    return noise.noise(Vector(p) * s + Vector((d, d * 1.7, d * 0.6)))


R = random.uniform
LOTE = {}  # (junta, material) → [verts, faces, cores]


def bota(jnt, geo, mat, cor):
    """guarda uma peça (em medidas do mundo, eixos do Blender) no lote da junta; cor = função do ponto (em eixos do jogo) ou uma cor"""
    V, F = geo[0], geo[1]
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in V]
    for f in F:
        if len(set(f)) == len(f):
            try:
                bm.faces.new([vs[i] for i in f])
            except ValueError:
                pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    V2 = [v.co.copy() for v in bm.verts]
    F2 = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    L = LOTE.setdefault((jnt.name, mat.name), [jnt, mat, [], [], []])
    o = len(L[2])
    L[2] += V2
    L[3] += [tuple(i + o for i in f) for f in F2]
    L[4] += [cor(G(v)) if callable(cor) else cor for v in V2]


def fecha():
    bpy.context.view_layer.update()
    tot = 0
    for jnt, mat, V, F, C in LOTE.values():
        o0 = jnt.matrix_world.translation
        me = bpy.data.meshes.new(f'P_{jnt.name[2:]}_{mat.name[-12:]}')
        me.from_pydata([v - o0 for v in V], [], F)
        me.update()
        me.shade_smooth()
        me.materials.append(mat)
        if mat is not LODO:
            ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            for i, c in enumerate(C):
                ca.data[i].color = (c[0], c[1], c[2], 1)
            me.color_attributes.active_color = ca
        ob = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = jnt
        tot += sum(len(p.vertices) - 2 for p in me.polygons)
    print('PEÇA marionete tris', tot, 'lotes', len(LOTE))


def curva(P, n):
    P = [Vector(p) for p in P]
    return [SL.catmull(P, i / (n - 1)) for i in range(n)]


def raios(rs, n):
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(rs) - 1)
        k = min(int(t), len(rs) - 2)
        out.append(rs[k] + (rs[k + 1] - rs[k]) * (t - k))
    return out


def tubo(jnt, P, rs, cor, n=10, seg=7, mat=None):
    bota(jnt, SL.rod([B(p) for p in curva(P, n)], raios(rs, n), seg=seg), mat or CORPO, cor)


def eixo(P):
    """ponto mais perto numa polilinha: (t 0..1 ao longo, ângulo em volta) — para as fibras acompanharem o osso"""
    Q = [Vector(p) for p in P]
    L = [0.0]
    for a, b in zip(Q, Q[1:]):
        L.append(L[-1] + (b - a).length)

    def f(p):
        best = None
        for i in range(len(Q) - 1):
            v = Q[i + 1] - Q[i]
            u = lim((p - Q[i]).dot(v) / max(1e-9, v.length_squared))
            c = Q[i] + v * u
            d = (p - c).length
            if best is None or d < best[0]:
                best = (d, L[i] + v.length * u, p - c, v)
        d, s, r, v = best
        v = v.normalized()
        h = Vector((0.31, 0.2, 0.93))
        a = (h - v * h.dot(v)).normalized()
        return s, math.atan2(r.dot(v.cross(a)), r.dot(a)), d
    return f


def cor_osso(P, claro=0.35, ponta=None):
    f = eixo(P)

    def c(p):
        s, a, d = f(p)
        g = crista(a * 3 + 5 * ru(p, 5) + s * 4, 2)
        k = mix(COR['osso_esc'], COR['osso'], 0.25 + g * 0.95)
        k = mix(k, COR['osso_cla'], claro * degrau(0.45, 0.95, g) + 0.4 * lim(ru(p, 4.0, 3)))
        return mix(k, COR['osso_esc'], 0.6 * lim(ru(p, 9.0, 8) * 2.2 - 0.3))
    return c


def galho(jnt, P, rs, res=0.0085, target=None, claro=0.35, nos=1.0, k=0.03, extra=None):
    """um OSSO-GALHO: grosso nas juntas, sulcado ao comprido, com nós"""
    S = SL.Clay(k)
    n = max(8, len(P) * 4)
    Q = curva(P, n)
    r = raios(rs, n)
    S.chain([B(q) for q in Q], [x * (1 + 0.16 * nos * math.sin(i * 1.9 + rs[0] * 90)) for i, x in enumerate(r)])
    if extra:
        extra(S)
    f = eixo(Q)

    def disp(v):
        p = G(v)
        s, a, d = f(p)
        return -0.0085 * (1 - crista(a * 3 + 5 * ru(p, 5) + s * 4, 2)) + 0.006 * ru(p, 11)
    bota(jnt, S.mesh(res=res, smooth=1, disp=disp, target=target), CORPO, cor_osso(Q, claro))


def cor_pano(p, d=0.5):
    """d = altura da dobra (0 no fundo, 1 na crista)"""
    c = mix(COR['pano_esc'], COR['pano'], 0.2 + d * 0.95)
    c = mix(c, COR['pano_cla'], degrau(0.72, 1.0, d) * 0.55)
    return mix(c, COR['pano_esc'], 0.55 * lim(ru(p, 5.5, 2) * 2.2 - 0.25))


def tira(jnt, p0, fora, L, w, barriga=0.05, abre=0.0, vento=(0, 0), n=9, K=6, dobras=1.5, ponta=0.25, desce=(0, -1, 0), esp=0.009, sombra=0.0):
    """uma TIRA de pano rasgado: nasce em p0, abaula para `fora`, cai em `desce` e termina em pontas desfiadas"""
    p0, fora, desce = Vector(p0), Vector(fora).normalized(), Vector(desce).normalized()
    lado = desce.cross(fora).normalized()
    ph, dente = R(0, 6), [R(-1, 1) for _ in range(K + 1)]
    rows, alt = [], []
    for i in range(n + 1):
        t = i / n
        c = p0 + desce * L * t + fora * (barriga * math.sin(min(1, t * 1.25) * math.pi) + abre * t) + Vector((vento[0], 0, vento[1])) * t * t + lado * 0.03 * math.sin(t * 5 + ph) * t
        ww = w * (0.72 + 0.4 * math.sin(math.pi * min(1, t * 0.8 + 0.1))) * (1 - degrau(0.55, 1.0, t) * (1 - ponta))
        row, al = [], []
        for j in range(K + 1):
            u = j / K * 2 - 1
            h = math.cos(u * math.pi * dobras + ph + t * 1.5)
            q = c + lado * u * ww + fora * (h * 0.02 * (0.35 + t) - u * u * ww * 0.35)
            q += desce * degrau(0.7, 1.0, t) * L * (0.13 * dente[j] + (0.1 if j % 2 else -0.06))
            row.append(B(q))
            al.append(0.5 + 0.5 * h)
        rows.append(row)
        alt.append(al)
    V, F, _ = SL.shell_grid(rows, esp)
    flat = [a for al in alt for a in al] * 2
    it = iter(range(len(V)))
    topo = {i: 1 - (i % ((n + 1) * (K + 1))) // (K + 1) / n for i in range(len(V))}
    # as cores seguem a ordem dos vértices (bota não muda a ordem)
    cores = [mix(cor_pano(G(Vector(V[i])), flat[i]), COR['pano_esc'], sombra + 0.45 * degrau(0.75, 1.0, topo[i]) + 0.35 * degrau(0.3, 0.0, topo[i])) for i in it]
    itc = iter(cores)
    bota(jnt, (V, F), CORPO, lambda p: next(itc))


def faixa(jnt, P, r, voltas, larg=0.02, folga=0.006, cor=None, n=None, desl=0.0):
    """TRAPO enrolado: uma fita que dá voltas em espiral em torno do osso P"""
    n = n or int(voltas * 14)
    Q = curva(P, n + 1)
    pts = []
    for i, c in enumerate(Q):
        v = (Q[min(n, i + 1)] - Q[max(0, i - 1)]).normalized()
        h = Vector((0.31, 0.2, 0.93))
        a = (h - v * h.dot(v)).normalized()
        b = v.cross(a)
        g = i / n * voltas * TAU + desl
        pts.append(c + (a * math.cos(g) + b * math.sin(g)) * (r + folga + 0.006 * math.sin(i * 1.3)))
    ax = [B(c) for c in Q]
    bp = [B(p) for p in pts]
    mapa = {tuple(round(x, 6) for x in p): c for p, c in zip(bp, ax)}
    nrm = lambda p: p - mapa[tuple(round(x, 6) for x in p)]
    bota(jnt, SL.rod(bp, [larg * (0.85 + 0.25 * math.sin(i * 2.1)) for i in range(n + 1)], seg=6, flat=(nrm, 0.42)), CORPO, cor or (lambda p: cor_pano(p, 0.55 + 0.45 * math.sin(p.y * 90))))


def corda(jnt, pts, r=0.0125, seg=6):
    """CORDA torcida (as cordas claras da cabeça e do mastro)"""
    f = eixo(pts)

    def c(p):
        s, a, d = f(Vector(p))
        return mix(COR['corda_esc'], COR['corda'], crista(a + s * 190, 1))
    bota(jnt, SL.rod([B(p) for p in pts], r, seg=seg), CORPO, c)


def no(jnt, p, r=0.024):
    """o NÓ de uma corda"""
    S = SL.Clay(0.012)
    p = Vector(p)
    for i in range(4):
        a = i * 1.7
        d = Vector((math.cos(a), math.sin(a), math.sin(a * 1.3) * 0.4)) * r * 0.6
        S.chain([B(p + d), B(p - d)], [r * 0.55, r * 0.6])
    bota(jnt, S.mesh(res=0.006, smooth=1, target=160), CORPO, lambda q: mix(COR['corda_esc'], COR['corda'], 0.55 + 0.6 * ru(q, 40)))


def garra(jnt, P, r, cor=None, n=7, seg=6):
    tubo(jnt, P, [r, r * 0.9, r * 0.6, 0.0012], cor or COR['garra'], n=n, seg=seg)


def pingo(jnt, p, L, r=0.011):
    """o Lodo verde-água escorrendo: gruda, afina e termina em gota"""
    p = Vector(p)
    w = R(-0.012, 0.012)
    y = [0.014, -0.10 * L, -0.35 * L, -0.68 * L, -0.80 * L, -0.90 * L, -L, -L - r * 0.8, -L - r * 1.3]
    P = [p + Vector((w * math.sin(-q / L * 3), q, 0)) for q in y]
    bota(jnt, SL.rod([B(q) for q in P], [r * k for k in (0.7, 1.15, 0.62, 0.45, 0.75, 1.15, 1.35, 1.0, 0.1)], seg=8), LODO, COR['preto'])


def poca(jnt, p, normal, r):
    """uma mancha gorda de Lodo grudada na superfície"""
    S = SL.Clay(0.015)
    p, nn = Vector(p), Vector(normal).normalized()
    a = nn.orthogonal().normalized()
    b = nn.cross(a)
    for i in range(4):
        d = a * math.cos(i * 2.1) * r * R(0.2, 0.6) + b * math.sin(i * 2.1) * r * R(0.4, 1.0)
        S.ell(B(p + d), (r * R(0.4, 0.62),) * 3)
    bota(jnt, S.mesh(res=0.009, smooth=2, target=200), LODO, COR['preto'])


def dedos(jnt, palma, desc, cor, target=1500, res=0.0065, k=0.012):
    """uma MÃO seca: a palma e os dedos (listas de pontos, raio, garra) num corpo só; as garras por cima"""
    S = SL.Clay(k)
    for c, r in palma:
        S.ell(B(c), r)
    for P, r, g in desc:
        S.chain([B(p) for p in P], [r * (1.15 if i % 2 == 0 else 0.88) * (1 - 0.3 * i / len(P)) for i in range(len(P))])
    bota(jnt, S.mesh(res=res, smooth=1, disp=lambda v: 0.0035 * ru(v, 38), target=target), CORPO, cor)
    for P, r, g in desc:
        a, b = Vector(P[-2]), Vector(P[-1])
        d = (b - a).normalized()
        cv = (d + Vector((0, -0.55, 0))).normalized()
        garra(jnt, [b - d * r * 0.5, b + d * g * 0.35, b + d * g * 0.55 + cv * g * 0.25, b + d * g * 0.7 + cv * g * 0.55], r * 0.78)


# ------------------------------------------------------------------ as juntas
body = joint('J_body', (0, 0, 0))
PEITO = Vector((0, 1.75, 0))
chest = joint('J_chest', tuple(PEITO), body)
PESCOCO = Vector((0, 1.83, 0.33))
neck = joint('J_neck', tuple(PESCOCO - PEITO), chest)
CABECA = Vector((0, 1.71, 0.70))
TOMBO = 0.34  # quanto a cabeça já vem tombada para a frente
MH = Matrix.Translation(B(CABECA)) @ Matrix.Rotation(TOMBO, 4, 'X')  # a cabeça foi desenhada de pé, em eixos do Blender


def H(x, y, z):
    """ponto da cabeça (x, y = -frente, z = cima) → jogo"""
    return G(MH @ Vector((x, y, z)))


QUEIXO = H(0, 0.0, -0.095)
jaw = joint('J_jaw', tuple(QUEIXO - PESCOCO), neck)
RAIZ = H(0, 0.03, 0.06)
hair = joint('J_hair', tuple(RAIZ - PESCOCO), neck)
OL, EL, PL = Vector((0.21, 1.90, 0.08)), Vector((0.80, 2.50, 0.06)), Vector((0.86, 1.72, 0.20))
shL = joint('J_shL', tuple(OL - PEITO), chest)
elL = joint('J_elL', tuple(EL - OL), shL)
handL = joint('J_handL', tuple(PL - EL), elL)
OR, ER, PR = Vector((-0.20, 1.92, 0.10)), Vector((-0.84, 2.46, 0.20)), Vector((-0.98, 1.24, 0.44))
shR = joint('J_shR', tuple(OR - PEITO), chest)
elR = joint('J_elR', tuple(ER - OR), shR)
handR = joint('J_handR', tuple(PR - ER), elR)
QL, JL = Vector((0.085, 1.42, -0.27)), Vector((0.12, 0.93, -0.12))
QR, JR = Vector((-0.085, 1.42, -0.27)), Vector((-0.10, 0.98, -0.08))
hipL = joint('J_hipL', tuple(QL - PEITO), chest)
kneeL = joint('J_kneeL', tuple(JL - QL), hipL)
hipR = joint('J_hipR', tuple(QR - PEITO), chest)
kneeR = joint('J_kneeR', tuple(JR - QR), hipR)

# ------------------------------------------------------------------ o TRONCO enfaixado, deitado para a frente
S = SL.Clay(0.07)
S.chain([B(p) for p in ((0, 1.50, -0.33), (0, 1.66, -0.25), (0, 1.80, -0.06), (0, 1.85, 0.14), (0, 1.85, 0.25))], [0.125, 0.155, 0.20, 0.205, 0.165])
for s in (1, -1):
    S.ell(B((s * 0.15, 1.90, 0.09)), (0.11, 0.12, 0.09))  # os ombros por baixo do pano
    S.ell(B((s * 0.09, 1.50, -0.29)), (0.09, 0.10, 0.10))  # a bacia
S.ell(B((0, 1.83, 0.43)), (0.115, 0.17, 0.105), neg=True, k=0.03)  # a gola aberta, por onde sai o pescoço
S.ell(B((0.215, 1.80, -0.04)), (0.075, 0.105, 0.055), neg=True, k=0.02)  # o rasgo do lado: as costelas
S.ell(B((-0.20, 1.72, 0.08)), (0.06, 0.07, 0.04), neg=True, k=0.02)


def dobra_tronco(p):
    a = math.atan2(p.x, p.y - 1.78)
    w = ru(p, 3.2)
    x = a * 4 + p.z * 17 + 4.0 * w
    y = a * 9 - p.z * 11 + 6 * w + 1
    return 0.62 * abs(math.cos(x * 0.5)) ** 0.7 + 0.38 * abs(math.cos(y * 0.5)) ** 0.8


def buraco(p):
    """1 dentro da gola e dos rasgos"""
    k = degrau(1.18, 0.86, ((p.x / 0.115) ** 2 + ((p.y - 1.83) / 0.105) ** 2 + ((p.z - 0.43) / 0.17) ** 2) ** 0.5) * degrau(0.33, 0.27, p.z)
    a = degrau(1.12, 0.9, (((p.x - 0.215) / 0.075) ** 2 + ((p.y - 1.80) / 0.055) ** 2 + ((p.z + 0.04) / 0.105) ** 2) ** 0.5)
    b = degrau(1.12, 0.9, (((p.x + 0.20) / 0.06) ** 2 + ((p.y - 1.72) / 0.04) ** 2 + ((p.z - 0.08) / 0.07) ** 2) ** 0.5)
    return max(k, a, b)


tronco = S.mesh(res=0.0105, smooth=2, disp=lambda v: (0.036 * (dobra_tronco(G(v)) - 0.62) + 0.008 * ru(v, 9)) * (1 - buraco(G(v))), target=9000)
bota(chest, tronco, CORPO, lambda p: mix(cor_pano(p, dobra_tronco(p)), COR['preto'], buraco(p) * 0.92))
T_BVH = BVHTree.FromPolygons([Vector(v) for v in tronco[0]], tronco[1])


def no_tronco(p, off=0.0):
    c, nn, _, _ = T_BVH.find_nearest(B(p))
    return G(c + nn * off), G(nn)


# costelas dentro dos rasgos
for i in range(4):
    z = -0.115 + i * 0.05
    tubo(chest, [(0.10, 1.90, z), (0.185, 1.85, z + 0.012), (0.196, 1.79, z + 0.02), (0.14, 1.72, z + 0.02)], [0.013, 0.015, 0.014, 0.011], cor_osso([(0.10, 1.90, z), (0.14, 1.72, z)], 0.7), n=9, seg=6)
for i in range(2):
    z = 0.06 + i * 0.045
    tubo(chest, [(-0.11, 1.79, z), (-0.18, 1.74, z), (-0.13, 1.67, z)], [0.012, 0.014, 0.01], cor_osso([(-0.11, 1.79, z), (-0.13, 1.67, z)], 0.7), n=7, seg=6)

# as faixas que apertam o tronco: três voltas largas, tortas, com a ponta solta
for z0, inc, larg in ((0.20, 0.10, 0.036), (0.02, -0.14, 0.042), (-0.17, 0.12, 0.038)):
    pts, nrs = [], {}
    for i in range(37):
        a = i / 36 * TAU
        q, nn = no_tronco((0.4 * math.sin(a), 1.80 - 0.12 * degrau(0, -0.3, z0) + 0.4 * math.cos(a), z0 + inc * math.sin(a + 0.6)), 0.006)
        pts.append(B(q))
        nrs[tuple(round(x, 5) for x in B(q))] = B(nn)
    bota(chest, SL.rod(pts, [larg * (0.9 + 0.2 * math.sin(i * 0.9)) for i in range(37)], seg=8, caps=False, flat=(lambda p: nrs[tuple(round(x, 5) for x in p)], 0.34)), CORPO,
         lambda p: cor_pano(p, 0.35 + 0.55 * crista(p.z * 95 + 2 * ru(p, 6), 1)))
# pontas rasgadas penduradas da barriga e da gola
for p, f, L, w in (((0.14, 1.70, 0.16), (0.6, 0, 0.7), 0.26, 0.05), ((-0.13, 1.68, 0.12), (-0.7, 0, 0.6), 0.32, 0.055), ((0.17, 1.66, -0.08), (1, 0, 0), 0.28, 0.06), ((-0.17, 1.64, -0.1), (-1, 0, 0), 0.24, 0.05), ((0.02, 1.70, 0.27), (0, 0, 1), 0.2, 0.05)):
    tira(chest, no_tronco(p, 0.004)[0], f, L, w, barriga=0.02, n=7, K=5)

# as ESTACAS: das costas para cima e varando a barriga; a ponta de baixo é o corte claro da madeira
for p, d, L, r, cega in (
        ((-0.13, 2.02, 0.13), (-0.42, 1, 0.22), 0.36, 0.030, 0), ((-0.03, 2.05, 0.05), (-0.12, 1, 0.12), 0.44, 0.034, 0), ((0.09, 2.03, 0.03), (0.16, 1, -0.02), 0.56, 0.036, 0),
        ((0.15, 1.98, -0.07), (0.46, 1, -0.15), 0.34, 0.028, 0), ((-0.09, 1.97, -0.12), (-0.28, 1, -0.32), 0.38, 0.031, 0), ((0.04, 1.90, -0.23), (0.10, 1, -0.62), 0.33, 0.028, 0),
        ((0.08, 1.64, 0.13), (0.22, -1, 0.42), 0.33, 0.032, 1), ((-0.10, 1.63, 0.06), (-0.26, -1, 0.34), 0.30, 0.030, 1), ((0.01, 1.60, -0.02), (0.05, -1, 0.20), 0.36, 0.033, 1), ((0.16, 1.66, -0.02), (0.75, -1, 0.10), 0.27, 0.028, 1)):
    d = Vector(d).normalized()
    a, nn = no_tronco(p)
    a = a - d * 0.05
    b = a + d * (L + 0.05)
    t = d.orthogonal() * R(-0.02, 0.02)
    P = [a, a.lerp(b, 0.35) + t, a.lerp(b, 0.7) - t, b]
    cor = cor_osso(P, 0.5)
    if cega:
        tubo(chest, P, [r * 0.85, r, r * 1.05, r], lambda p, b=b, cor=cor: mix(cor(p), COR['osso_cla'], degrau(0.02, 0.004, (p - b).length - 0.012)), n=9, seg=8)
    else:
        tubo(chest, P, [r * 1.15, r, r * 0.62, 0.003], lambda p, b=b, cor=cor, L=L: mix(cor(p), COR['osso_cla'], 0.6 * degrau(L * 0.6, 0.0, (p - b).length)), n=10, seg=8)
poca(chest, no_tronco((0.05, 2.1, 0.0), 0.004)[0], (0.2, 1, 0), 0.05)
pingo(chest, no_tronco((0.2, 1.97, 0.0), 0.012)[0], 0.13, 0.013)
pingo(chest, no_tronco((-0.24, 1.86, 0.02), 0.01)[0], 0.17, 0.012)

# ------------------------------------------------------------------ o PESCOÇO de vértebras (no neck: acompanha a cabeça)
NUCA = H(0, 0.12, -0.075)
esp = curva([(0, 1.80, 0.20), (0, 1.86, 0.33), (0, 1.86, 0.45), tuple(NUCA)], 9)
for i, c in enumerate(esp):
    v = (esp[min(8, i + 1)] - esp[max(0, i - 1)]).normalized()
    up = (Vector((0, 1, 0)) - v * v.y).normalized()
    r = 0.094 - 0.0028 * i
    S = SL.Clay(0.018)
    S.ell(B(c), (r, r * 0.92, 0.021), dir=B(v))
    S.chain([B(c + up * r * 0.7), B(c + up * (r + 0.036) - v * 0.018)], [0.016, 0.008])
    for s in (1, -1):
        S.chain([B(c + Vector((s * r * 0.75, 0, 0))), B(c + Vector((s * (r + 0.024), -0.012, 0)) - v * 0.012)], [0.014, 0.008])
    bota(neck, S.mesh(res=0.0085, smooth=1, disp=lambda q: 0.004 * ru(q, 30), target=300), CORPO,
         lambda p, c=c, v=v: mix(COR['osso_esc'], mix(COR['osso'], COR['pele'], 0.35), 0.2 + 1.1 * crista((p - c).dot(v) * 60, 1.5) + 0.4 * ru(p, 16)))
tubo(neck, [tuple(p) for p in esp], [0.07, 0.068, 0.064, 0.058], COR['osso_esc'], n=12, seg=8)
for s in (1, -1):  # os tendões esticados até a mandíbula
    tubo(neck, [(s * 0.08, 1.80, 0.29), (s * 0.095, 1.79, 0.42), H(s * 0.095, 0.05, -0.12)], [0.014, 0.009, 0.013], lambda p: mix(COR['pele_esc'], COR['pele'], 0.45 + 0.8 * ru(p, 22)), n=9, seg=6)

# ------------------------------------------------------------------ o CRÂNIO
S = SL.Clay(0.05)
v3 = lambda x, y, z: Vector((x, y, z))
S.ell(v3(0, 0.035, 0.035), (0.148, 0.182, 0.158))
S.ell(v3(0, -0.075, 0.03), (0.118, 0.105, 0.115))
S.ell(v3(0, -0.085, -0.085), (0.078, 0.08, 0.085))
S.chain([v3(-0.088, -0.135, -0.012), v3(-0.04, -0.168, -0.012), v3(0, -0.166, -0.004), v3(0.04, -0.168, -0.012), v3(0.088, -0.135, -0.012)], [0.02, 0.025, 0.018, 0.025, 0.02], k=0.022)
for s in (1, -1):
    S.chain([v3(s * 0.045, -0.15, -0.085), v3(s * 0.092, -0.115, -0.08), v3(s * 0.122, -0.045, -0.06), v3(s * 0.128, 0.03, -0.045)], [0.018, 0.024, 0.017, 0.015], k=0.02)
S.ell(v3(0, -0.118, -0.135), (0.06, 0.062, 0.04), k=0.03)
for s in (1, -1):
    S.ell(v3(s * 0.054, -0.168, -0.052), (0.038, 0.062, 0.032), neg=True, k=0.012)
    S.ell(v3(s * 0.15, -0.075, -0.012), (0.028, 0.065, 0.045), neg=True, k=0.03)
    S.ell(v3(s * 0.082, -0.11, -0.128), (0.026, 0.05, 0.028), neg=True, k=0.02)
S.ell(v3(0, -0.19, -0.095), (0.016, 0.045, 0.026), neg=True, k=0.008)


def rachas(q):
    """rachaduras e suturas do crânio: 1 na fenda"""
    w = noise.voronoi(Vector(q) * 9.5 + Vector((ru(q, 8), ru(q, 8, 4), 0)) * 0.8)[0]
    return degrau(0.055, 0.0, w[1] - w[0]) * degrau(-0.02, 0.05, q.z)


crn = S.mesh(res=0.0066, smooth=1, disp=lambda q: 0.004 * ru(q, 17) + 0.002 * ru(q, 40) - 0.006 * rachas(q), target=5200)


def oco(q):
    k = 0.0
    for s in (1, -1):
        k = max(k, degrau(1.15, 0.8, (((q.x - s * 0.054) / 0.038) ** 2 + ((q.y + 0.168) / 0.062) ** 2 + ((q.z + 0.052) / 0.032) ** 2) ** 0.5))
    k = max(k, degrau(1.1, 0.8, ((q.x / 0.016) ** 2 + ((q.y + 0.19) / 0.045) ** 2 + ((q.z + 0.095) / 0.026) ** 2) ** 0.5))
    return k


def cor_cranio(q):
    c = mix(COR['pele_esc'], COR['pele'], 0.62 + 0.9 * ru(q, 7) + 0.5 * ru(q, 19))
    c = mix(c, COR['pele_cla'], degrau(0.02, 0.17, q.z) * (0.45 + 0.5 * ru(q, 5, 9)))
    c = mix(c, COR['pele_esc'], max(rachas(q) * 0.85, 0.6 * degrau(-0.06, -0.15, q.z), 0.5 * degrau(0.02, 0.18, q.y)))
    for s in (1, -1):  # a sombra em volta das órbitas
        c = mix(c, COR['pele_esc'], 0.75 * degrau(0.075, 0.035, (q - v3(s * 0.054, -0.15, -0.05)).length))
    return mix(c, COR['preto'], oco(q))


INV = MH.inverted()
na_cabeca = lambda geo: ([MH @ Vector(v) for v in geo[0]], geo[1])
bota(neck, na_cabeca(crn), CORPO, lambda p: cor_cranio(INV @ B(p)))
C_BVH = BVHTree.FromPolygons([Vector(v) for v in crn[0]], crn[1])


def no_cranio(q, off=0.011):
    c, nn, _, _ = C_BVH.find_nearest(Vector(q))
    return G(MH @ (c + nn * off))


# os dentes de cima: grandes, tortos, com falhas
for i in range(9):
    a = (i - 4) * 0.33
    if i == 6:
        continue
    b = v3(math.sin(a) * 0.056, -0.115 - math.cos(a) * 0.058, -0.158)
    L = (0.05, 0.062, 0.05, 0.04, 0.044, 0.05, 0.05, 0.066, 0.05)[i]
    ab = v3(math.sin(a), -math.cos(a), 0)
    P = [G(MH @ (b + v3(0, 0, 0.02))), G(MH @ b), G(MH @ (b + ab * 0.007 + v3(R(-0.005, 0.005), 0, -L * 0.55))), G(MH @ (b + ab * 0.002 + v3(R(-0.005, 0.005), 0, -L)))]
    tubo(neck, P, [0.0125, 0.0135, 0.0105, 0.002], lambda p, m=P[1], L=L: mix(COR['osso'], COR['dente'], degrau(0.0, L * 0.5, (p - m).length)), n=7, seg=6)

# a MANDÍBULA, arrancada para baixo (desenhada fechada e aberta pela dobradiça)
ABRE = 0.86
DOB = v3(0, 0.0, -0.095)
MJ = Matrix.Translation(DOB) @ Matrix.Rotation(ABRE, 4, 'X') @ Matrix.Translation(-DOB)  # o queixo desce e recua


def JW(x, y, z):
    return G(MH @ (MJ @ Vector((x, y, z))))


S = SL.Clay(0.03)
for s in (1, -1):
    S.chain([v3(s * 0.108, 0.005, -0.085), v3(s * 0.104, 0.0, -0.165), v3(s * 0.082, -0.085, -0.2), v3(s * 0.045, -0.15, -0.21), v3(0, -0.168, -0.212)], [0.021, 0.027, 0.026, 0.028, 0.03])
S.ell(v3(0, -0.175, -0.225), (0.036, 0.022, 0.02))
mand = S.mesh(res=0.0066, smooth=1, disp=lambda q: 0.004 * ru(q, 18), target=2600)
bota(jaw, ([MH @ (MJ @ Vector(v)) for v in mand[0]], mand[1]), CORPO, lambda p: mix(mix(COR['pele_esc'], COR['pele'], 0.65 + 1.0 * ru(p, 12)), COR['pele_cla'], 0.4 * lim(ru(p, 6, 4) * 2)))
for i in range(10):
    a = (i - 4.5) * 0.34
    if i in (2,):
        continue
    b = v3(math.sin(a) * 0.076, -0.082 - math.cos(a) * 0.082, -0.186)
    L = (0.036, 0.046, 0.05, 0.062, 0.05, 0.046, 0.064, 0.05, 0.046, 0.036)[i]
    dx, dy = R(-0.007, 0.007), R(-0.006, 0.004)
    P = [JW(b.x, b.y, b.z - 0.022), JW(b.x, b.y, b.z), JW(b.x + dx * 0.5, b.y + dy, b.z + L * 0.55), JW(b.x + dx, b.y + dy, b.z + L)]
    tubo(jaw, P, [0.0125, 0.0135, 0.0105, 0.002], lambda p, m=P[1], L=L: mix(COR['osso'], COR['dente'], degrau(0.0, L * 0.5, (p - m).length)), n=7, seg=6)
# a carne rasgada das bochechas, esticada entre as duas metades
for s in (1, -1):
    for k, (y, z, y2) in enumerate(((-0.095, -0.115, -0.07), (-0.055, -0.1, -0.03), (-0.015, -0.095, -0.005))):
        a, b = H(s * (0.09 + k * 0.012), y, z), JW(s * (0.088 + k * 0.009), y2, -0.185 + k * 0.02)
        m = a.lerp(b, 0.5) + Vector((-s * 0.012, 0, -0.012))
        tubo(jaw, [a, m, b], [0.012, 0.0045, 0.011], lambda p: mix(COR['pele_esc'], COR['pele'], 0.3 + 0.8 * ru(p, 30)), n=8, seg=5)
# a garganta preta no fundo da boca
tubo(jaw, [H(0, 0.05, -0.13), H(0, -0.01, -0.165), JW(0, -0.03, -0.15)], [0.052, 0.058, 0.04], COR['preto'], n=6, seg=9)
for x, y, L, r in ((0.03, -0.165, 0.16, 0.012), (-0.045, -0.14, 0.10, 0.010), (0.0, -0.172, 0.24, 0.014), (0.07, -0.1, 0.09, 0.009)):
    pingo(jaw, JW(x, y, -0.205), L, r)
poca(jaw, JW(0.0, -0.13, -0.18), (0, 1, 0.3), 0.034)
pingo(neck, H(-0.05, -0.165, -0.082), 0.10, 0.009)  # escorre da órbita

# as CORDAS que forçam a boca aberta: a testa, o alto da cabeça e uma de cada lado do rosto até a dobradiça
testa = [no_cranio(v3(0.3 * math.sin(a), 0.03 - 0.3 * math.cos(a), 0.052 + 0.03 * math.sin(a + 0.8))) for a in [i / 30 * TAU for i in range(31)]]
corda(neck, testa)
alto = [no_cranio(v3(0.03 + 0.02 * math.sin(i), -0.32 * math.cos(b), 0.035 + 0.32 * math.sin(b))) for i, b in enumerate([(-0.1 + 1.12 * i / 20) * math.pi for i in range(21)])]
corda(neck, alto)
for s in (1, -1):
    P = [no_cranio(v3(*q), 0.012) for q in ((s * 0.03, -0.3, 0.06), (s * 0.018, -0.3, 0.02), (s * 0.012, -0.3, -0.035), (s * 0.05, -0.3, -0.1), (s * 0.1, -0.25, -0.115), (s * 0.2, -0.14, -0.11), (s * 0.2, -0.05, -0.1))]
    P = curva(P + [JW(s * 0.125, -0.02, -0.17), JW(s * 0.105, -0.05, -0.225)], 24)
    corda(neck, P, 0.0115)
    no(neck, H(s * 0.132, -0.04, -0.098), 0.024)
no(neck, no_cranio(v3(0.02, -0.3, 0.05), 0.016), 0.027)
for dx in (0.02, -0.03):  # as pontas soltas do nó
    a = no_cranio(v3(0.02, -0.3, 0.05), 0.02)
    corda(neck, curva([a, a + Vector((dx, 0.02, 0.03)), a + Vector((dx * 1.8, -0.02, 0.05)), a + Vector((dx * 2, -0.075, 0.045))], 8), 0.008, 5)

# ------------------------------------------------------------------ o CABELO preto: cai reto, comprido, dos lados e de trás
COR['fio'], COR['fio_cla'] = Vector(hex_rgb('#0d0b10')), Vector(hex_rgb('#4b475c'))


def mecha(a, z, L, r, onda, abre, frente=0.0):
    """uma mecha: raiz no ângulo a (0 = frente) e altura z do crânio, solta-se da cabeça e despenca"""
    q = v3(0.3 * math.sin(a), 0.035 - 0.3 * math.cos(a), z)
    c, nn, _, _ = C_BVH.find_nearest(q)
    p0, n0 = G(MH @ c), G((MH.to_3x3() @ nn))
    n0.y = 0
    n0 = n0.normalized() if n0.length > 1e-4 else Vector((0, 0, -1))
    ph = R(0, 6)
    P = []
    for dz, off in ((0.085, 0.0), (0.05, 0.005), (0.015, 0.012)):  # a raiz deitada no couro, subindo para o alto da cabeça
        c2, m2, _, _ = C_BVH.find_nearest(v3(0.22 * math.sin(a), 0.035 - 0.22 * math.cos(a), z + dz))
        P.append(G(MH @ (c2 + m2 * off)))
    P.append(p0 + n0 * 0.03 + Vector((0, -0.06, 0)))
    for i in range(1, 6):
        t = i / 5
        P.append(p0 + n0 * (0.036 + abre * t) + Vector((math.sin(t * 4 + ph) * onda, -0.07 - (L - 0.07) * t, math.cos(t * 3.4 + ph) * onda + frente * t)))
    n = 15
    Q = curva(P, n)
    rs = [r * (0.12 + 0.88 * degrau(0, 0.3, i / (n - 1))) * (1 - degrau(0.45, 1.0, i / (n - 1)) * 0.95) for i in range(n)]
    f = eixo(Q)

    def cor(p):
        s, g, d = f(p)
        return mix(COR['fio'], COR['fio_cla'], crista(g * 3 + ph, 3) * (0.65 * degrau(0.0, 0.3, s) * degrau(L, L * 0.5, s) + 0.15))
    bota(hair, SL.rod([B(p) for p in Q], rs, seg=6, flat=(lambda p, n0=n0: B(n0), 0.55)), CABELO, cor)


# o contorno do couro cabeludo que sobrou: baixo na testa (careca), subindo atrás
for i in range(30):
    a = 0.95 + (TAU - 1.9) * i / 29
    tras = 0.5 - 0.5 * math.cos(a)
    mecha(a, 0.005 + 0.05 * tras + R(-0.02, 0.03), R(0.80, 1.12) * (0.82 + 0.18 * abs(math.sin(a))), R(0.026, 0.036), R(0.008, 0.022), R(-0.01, 0.05), R(-0.03, 0.03))
for i in range(16):
    a = 1.0 + (TAU - 2.0) * i / 15 + R(-0.08, 0.08)
    mecha(a, 0.07 + R(-0.02, 0.05), R(0.55, 1.22), R(0.012, 0.02), R(0.015, 0.035), R(0.0, 0.09), R(-0.05, 0.05))
for a, L in ((0.55, 0.62), (-0.62, 0.8), (0.75, 0.95), (-0.8, 0.5)):  # os fios da frente, na beira do rosto
    mecha(a, 0.045, L, 0.0125, 0.016, 0.02, 0.03)

# ------------------------------------------------------------------ o BRAÇO ESQUERDO vestido de trapos
galho(shL, [tuple(OL - Vector((0.05, 0.05, 0))), (0.40, 2.08, 0.06), (0.62, 2.31, 0.055), tuple(EL), (0.90, 2.62, 0.045), (0.99, 2.83, 0.03)], [0.046, 0.044, 0.04, 0.046, 0.038, 0.03], target=1500, claro=0.55)
galho(shL, [(0.72, 2.40, 0.10), (0.86, 2.50, 0.11), (0.98, 2.565, 0.12), (1.075, 2.66, 0.125)], [0.03, 0.036, 0.034, 0.036], target=700, claro=0.6)


def manga(jnt, P, rs, n, res=0.0095, target=2200, seed=0.0):
    """uma manga de pano velho colada no osso, cheia de dobras em espiral"""
    S = SL.Clay(0.03)
    Q = curva(P, n)
    S.chain([B(q) for q in Q], [r * (1 + 0.16 * math.sin(i * 2.3 + seed)) for i, r in enumerate(raios(rs, n))])
    f = eixo(Q)

    def d(p):
        s, a, _ = f(p)
        w = 4 * ru(p, 6, seed)
        return 0.62 * abs(math.cos(a + s * 19 + w)) ** 0.7 + 0.38 * abs(math.cos(a * 1.5 - s * 12 + seed + w)) ** 0.8
    bota(jnt, S.mesh(res=res, smooth=1, disp=lambda v: 0.024 * (d(G(v)) - 0.62), target=target), CORPO, lambda p: cor_pano(p, d(p)))


manga(shL, [(0.19, 1.90, 0.08), (0.36, 2.04, 0.065), (0.55, 2.24, 0.06), (0.66, 2.36, 0.06)], [0.098, 0.074, 0.062, 0.05], 12, seed=1.0)
for x, L, w in ((0.30, 0.24, 0.05), (0.42, 0.30, 0.055), (0.52, 0.22, 0.045), (0.62, 0.17, 0.035)):  # as pontas caindo do braço erguido
    y = 1.90 + (x - 0.21) * 1.017
    tira(shL, (x, y - 0.035, 0.06), (0.25, 0, 1 if x < 0.45 else -1), L, w, barriga=0.02, abre=0.03, n=7, K=5, ponta=0.1)
galho(elL, [tuple(EL + Vector((0.0, 0.07, 0.03))), tuple(EL + Vector((0.02, -0.1, 0.05))), (0.85, 2.05, 0.15), tuple(PL + Vector((0, 0.02, 0)))], [0.036, 0.034, 0.03, 0.03], target=900, claro=0.5)
manga(elL, [(0.815, 2.50, 0.09), (0.84, 2.36, 0.12), (0.845, 2.15, 0.145), (0.855, 1.95, 0.17), (0.86, 1.83, 0.185)], [0.052, 0.07, 0.06, 0.054, 0.046], 13, seed=4.0)
faixa(elL, [(0.70, 2.40, 0.06), (0.80, 2.48, 0.07), (0.90, 2.56, 0.09)], 0.066, 3.2, 0.025)
for y, L, dx, dz in ((2.34, 0.22, 1, 0.3), (2.20, 0.17, 1, -0.3), (2.05, 0.2, 0.9, 0.5), (1.93, 0.15, 0.9, -0.5)):  # os rasgos espetados para fora
    tira(elL, (0.88, y, 0.14), (dx, 0, dz), L, 0.045, barriga=0.0, abre=0.0, n=6, K=4, ponta=0.05, desce=(dx, -0.35, dz))
for a, L in ((0.3, 0.28), (2.2, 0.2), (4.0, 0.33)):
    tira(elL, (0.86 + 0.045 * math.cos(a), 1.86, 0.185 + 0.045 * math.sin(a)), (math.cos(a), 0, math.sin(a)), L, 0.032, barriga=0.01, n=7, K=4, ponta=0.1)
poca(elL, (0.80, 2.53, 0.13), (0, 0.3, 1), 0.055)
pingo(elL, (0.79, 2.48, 0.155), 0.2, 0.014)
pingo(elL, (0.84, 2.47, 0.15), 0.11, 0.010)
cor_mao = lambda p: mix(mix(COR['pele_esc'], COR['pele'], 0.55 + 1.0 * ru(p, 15)), COR['garra'], 0.75 * degrau(1.62, 1.36, p.y))
x0, z0 = PL.x, PL.z
dedos(handL, [((x0, 1.73, z0), 0.032), ((x0, 1.67, z0 + 0.015), (0.044, 0.026, 0.05))], [
    ([(x0 - 0.03, 1.69, z0 + 0.02), (x0 - 0.10, 1.64, z0 + 0.07), (x0 - 0.13, 1.55, z0 + 0.11), (x0 - 0.125, 1.47, z0 + 0.13)], 0.0155, 0.12),
    ([(x0 - 0.028, 1.64, z0 + 0.03), (x0 - 0.055, 1.53, z0 + 0.10), (x0 - 0.05, 1.40, z0 + 0.14), (x0 - 0.04, 1.29, z0 + 0.13)], 0.0165, 0.17),
    ([(x0, 1.63, z0 + 0.03), (x0 + 0.02, 1.50, z0 + 0.09), (x0 + 0.035, 1.35, z0 + 0.115), (x0 + 0.045, 1.21, z0 + 0.09)], 0.017, 0.24),
    ([(x0 + 0.026, 1.64, z0 + 0.02), (x0 + 0.085, 1.53, z0 + 0.06), (x0 + 0.115, 1.41, z0 + 0.07), (x0 + 0.13, 1.31, z0 + 0.05)], 0.016, 0.19),
    ([(x0 + 0.036, 1.66, z0), (x0 + 0.12, 1.60, z0 + 0.02), (x0 + 0.175, 1.51, z0 + 0.02), (x0 + 0.20, 1.42, z0 + 0.0)], 0.0145, 0.14),
], cor_mao)
pingo(handL, (x0 + 0.02, 1.49, z0 + 0.10), 0.16, 0.012)
pingo(handL, (x0 - 0.05, 1.41, z0 + 0.15), 0.09, 0.009)

# ------------------------------------------------------------------ o BRAÇO DIREITO: galhos de osso, o mastro e a mão pendurada
galho(shR, [tuple(OR + Vector((0.06, -0.06, 0))), (-0.36, 2.09, 0.13), (-0.60, 2.29, 0.165), tuple(ER), (-0.99, 2.545, 0.23)], [0.056, 0.05, 0.04, 0.044, 0.03], target=1500, claro=0.55)
galho(shR, [(-0.60, 2.27, 0.12), (-0.68, 2.44, 0.12), (-0.69, 2.62, 0.10), (-0.64, 2.80, 0.08)], [0.034, 0.036, 0.033, 0.038], target=700, claro=0.65)  # a segunda ponta, erguida
galho(shR, [(-0.42, 2.13, 0.14), (-0.46, 2.26, 0.16), (-0.52, 2.40, 0.20)], [0.028, 0.02, 0.004], target=350, nos=0.4)
for t0, t1, v in ((0.05, 0.3, 2.6),):
    faixa(shR, [tuple(OR.lerp(ER, t0)), tuple(OR.lerp(ER, t1))], 0.06, v, 0.032)
for t, L in ((0.18, 0.26), (0.32, 0.2)):
    q = OR.lerp(ER, t)
    tira(shR, q + Vector((0, -0.05, 0)), (-0.2, 0, 1), L, 0.045, barriga=0.02, n=7, K=5, ponta=0.1)

TOPO = Vector((-0.965, 2.99, 0.13))
MASTRO = [tuple(TOPO), (-0.93, 2.72, 0.20), (-0.885, 2.45, 0.265), (-0.915, 2.05, 0.33), (-0.945, 1.65, 0.385), tuple(PR)]
galho(elR, MASTRO, [0.006, 0.034, 0.042, 0.037, 0.034, 0.04], target=2100, claro=0.45)
faixa(elR, [(-0.80, 2.42, 0.20), (-0.86, 2.47, 0.235), (-0.93, 2.52, 0.26)], 0.072, 3.0, 0.027)
faixa(elR, [(-0.90, 2.56, 0.24), (-0.885, 2.42, 0.27), (-0.895, 2.26, 0.295)], 0.044, 3.4, 0.026, desl=1.2)
for a, L, w in ((0.6, 0.3, 0.035), (2.6, 0.22, 0.03), (4.4, 0.36, 0.034)):
    tira(elR, (-0.89 + 0.05 * math.cos(a), 2.34, 0.28 + 0.05 * math.sin(a)), (math.cos(a), 0, math.sin(a)), L, w, barriga=0.015, n=7, K=4, ponta=0.1)
# a mão com garras pendurada no meio do mastro, atada com corda
galho(elR, [(-0.90, 2.13, 0.32), (-0.98, 2.03, 0.37), (-1.07, 1.97, 0.43)], [0.026, 0.024, 0.026], target=450, nos=0.5)
corda(elR, [tuple(Vector((-0.915, 2.08 + 0.0022 * i, 0.327)) + Vector((math.cos(i * 0.62), 0, math.sin(i * 0.62))) * 0.047) for i in range(34)], 0.0125)
no(elR, (-0.925, 2.12, 0.378), 0.026)
cor_m2 = lambda p: mix(mix(COR['pele_esc'], COR['pele'], 0.5 + 1.0 * ru(p, 15)), COR['garra'], 0.7 * degrau(-1.16, -1.27, p.x))
dedos(elR, [((-1.09, 1.955, 0.44), (0.036, 0.034, 0.03))], [
    ([(-1.10, 1.975, 0.46), (-1.15, 2.01, 0.52), (-1.20, 1.985, 0.56), (-1.235, 1.93, 0.575)], 0.0135, 0.09),
    ([(-1.115, 1.965, 0.44), (-1.18, 1.985, 0.48), (-1.25, 1.95, 0.50), (-1.285, 1.885, 0.50)], 0.0135, 0.10),
    ([(-1.115, 1.95, 0.42), (-1.19, 1.94, 0.42), (-1.25, 1.885, 0.42), (-1.275, 1.815, 0.415)], 0.0135, 0.10),
    ([(-1.105, 1.935, 0.41), (-1.165, 1.895, 0.38), (-1.205, 1.835, 0.365), (-1.215, 1.77, 0.36)], 0.0125, 0.085),
    ([(-1.08, 1.93, 0.45), (-1.09, 1.875, 0.49), (-1.105, 1.82, 0.505)], 0.0125, 0.07),
], cor_m2, target=1100)
pingo(elR, (-1.15, 1.925, 0.45), 0.13, 0.011)
pingo(elR, (-0.90, 1.52, 0.42), 0.12, 0.010)

# ------------------------------------------------------------------ o pedaço de COLUNA amarrado e a FOICE de osso
corda(handR, [tuple(Vector((-0.966, 1.40 - 0.0032 * i, 0.422)) + Vector((math.cos(i * 0.62), 0, math.sin(i * 0.62))) * 0.05) for i in range(48)], 0.0135)
no(handR, (-0.985, 1.33, 0.485), 0.03)
COLUNA = curva([tuple(PR + Vector((0.03, -0.02, -0.02))), (-1.06, 1.23, 0.50), (-1.18, 1.31, 0.575), (-1.33, 1.43, 0.64)], 8)
for i, c in enumerate(COLUNA):
    v = (COLUNA[min(7, i + 1)] - COLUNA[max(0, i - 1)]).normalized()
    up = (Vector((0, 1, 0)) - v * v.y).normalized()
    ld = v.cross(up)
    r = 0.052 - 0.0016 * i
    S = SL.Clay(0.016)
    S.ell(B(c), (r, r * 0.9, 0.023), dir=B(v))
    S.chain([B(c + up * r * 0.6), B(c + up * (r + 0.045) + v * 0.012)], [0.017, 0.007])
    for s in (1, -1):
        S.chain([B(c + ld * s * r * 0.7), B(c + ld * s * (r + 0.026) - up * 0.01)], [0.013, 0.007])
    bota(handR, S.mesh(res=0.0085, smooth=1, disp=lambda q: 0.004 * ru(q, 30), target=280), CORPO,
         lambda p, c=c, v=v, i=i: mix(COR['osso_esc'], mix(Vector(hex_rgb('#8b6047')), COR['pele_cla'], i / 9), 0.25 + 1.0 * crista((p - c).dot(v) * 58, 1.5) + 0.4 * ru(p, 16)))
tubo(handR, [tuple(p) for p in COLUNA], [0.034, 0.034, 0.034], COR['osso_esc'], n=10, seg=7)
pingo(handR, tuple(COLUNA[2] - Vector((0, 0.04, 0))), 0.22, 0.014)
pingo(handR, tuple(COLUNA[4] - Vector((0, 0.04, 0))), 0.10, 0.010)

FOICE = [(-1.40, 1.80, 0.60), (-1.405, 1.50, 0.665), (-1.35, 1.12, 0.74), (-1.22, 0.72, 0.82), (-0.98, 0.32, 0.90), (-0.62, 0.0, 0.97), (-0.12, -0.22, 1.02)]
n = 44
Q = curva(FOICE, n)
V, F, CC = [], [], []
#          (ao longo da largura: 0 = costas, 1 = fio; meia espessura)
PERFIL = ((0.0, 0.0), (0.05, 0.62), (0.2, 1.0), (0.36, 0.72), (0.5, 0.86), (0.78, 0.4), (1.0, 0.0), (0.78, -0.4), (0.5, -0.86), (0.36, -0.72), (0.2, -1.0), (0.05, -0.62))
m = len(PERFIL)
meio = Q[n // 2]
for i, c in enumerate(Q):
    t = i / (n - 1)
    v = (Q[min(n - 1, i + 1)] - Q[max(0, i - 1)]).normalized()
    # o lado de dentro da curva: para onde o arco se fecha (o fio)
    dentro = Vector((0.35, 1.0, -0.1)).lerp(Vector((0.9, 0.55, -0.2)), degrau(0.7, 0.0, t))
    dentro = (dentro - v * dentro.dot(v)).normalized()
    nz = v.cross(dentro)
    w = 0.085 + 0.075 * degrau(0.02, 0.32, t)
    w *= (1 - degrau(0.5, 1.0, t) * 0.93)
    w *= 0.55 + 0.45 * degrau(0.0, 0.05, t)
    e = 0.032 * (1 - 0.8 * degrau(0.35, 1.0, t))
    irr = 1 + 0.05 * math.sin(i * 1.1) + 0.05 * ru(c, 7)
    for u, h in PERFIL:
        lasca = 0.012 * max(0, ru(c, 23, 5)) * (1 if u > 0.9 else 0)
        V.append(B(c + dentro * ((u - 0.4) * w * irr - lasca) + nz * h * e))
        k = mix(COR['osso'], COR['lamina'], degrau(0.18, 0.72, t))
        k = mix(k, COR['osso_esc'] if t < 0.5 else COR['pano_esc'], 0.75 * degrau(0.12, 0.0, abs(u - 0.36)))
        k = mix(k, COR['osso_cla'] if t < 0.45 else COR['lamina_cla'], (0.75 if u > 0.9 else 0.35 * degrau(0.1, 0.0, abs(u - 0.5))))
        k = mix(k, COR['osso_esc'], 0.6 * degrau(0.93, 1.0, t) + 0.5 * lim(ru(c + dentro * u, 6, 7) * 1.8))
        CC.append(k)
for i in range(n - 1):
    for j in range(m):
        a, b = i * m + j, i * m + (j + 1) % m
        F.append((a, b, b + m, a + m))
F.append(tuple(range(m)))
F.append(tuple((n - 1) * m + j for j in range(m)))
it = iter(CC)
bota(handR, (V, F), CORPO, lambda p: next(it))
galho(handR, [(-1.355, 1.44, 0.65), (-1.41, 1.60, 0.645), (-1.43, 1.76, 0.61), (-1.425, 1.93, 0.56)], [0.044, 0.05, 0.043, 0.012], target=700, claro=0.6)  # a cabeça do osso, onde a coluna encaixa
corda(handR, [tuple(Vector((-1.40 + 0.0002 * i, 1.55 - 0.0035 * i, 0.655)) + Vector((math.cos(i * 0.62) * 0.062, 0, math.sin(i * 0.62) * 0.05))) for i in range(34)], 0.0135)

# ------------------------------------------------------------------ a SAIA de tiras: três fiadas curtas por cima, as compridas atrás
CINT = Vector((0, 1.50, -0.28))


def anel(a, r):
    return Vector((math.sin(a) * r, 0, math.cos(a) * r * 0.92))


S = SL.Clay(0.05)
S.chain([B(CINT + Vector((0, y, 0))) for y in (0.06, -0.12, -0.3, -0.46)], [0.15, 0.165, 0.15, 0.10])  # o miolo escuro: não deixa ver através
bota(chest, S.mesh(res=0.016, smooth=1, target=500), CORPO, lambda p: COR['pano_esc'] * 0.5)
for k in range(11):  # as compridas: atrás e dos lados
    a = math.pi + (k - 5) * 0.42
    tira(chest, CINT + anel(a, 0.15) + Vector((0, 0.05, 0)), anel(a, 1), R(0.78, 1.12) * (1 - 0.07 * abs(k - 5)), R(0.07, 0.095), barriga=0.05, abre=R(0.02, 0.10), vento=(R(-0.05, 0.05), -0.06), n=12, K=6, dobras=1.4, ponta=0.12, sombra=0.12)
for y, r, nt, L, w in ((-0.27, 0.165, 11, 0.36, 0.075), (-0.10, 0.17, 11, 0.33, 0.078), (0.07, 0.155, 10, 0.31, 0.078)):
    for k in range(nt):
        a = (k + (0.5 if nt % 2 else 0)) / nt * TAU + R(-0.06, 0.06)
        tira(chest, CINT + anel(a, r) + Vector((0, y + R(-0.02, 0.02), 0)), anel(a, 1), L * R(0.85, 1.2), w * R(0.9, 1.1), barriga=0.055, abre=0.02, n=8, K=6, dobras=1.7, ponta=0.45, sombra=0.0)
faixa(chest, [tuple(CINT + Vector((0, 0.15, 0.03))), tuple(CINT + Vector((0, 0.07, 0.0)))], 0.158, 2.0, 0.03, cor=lambda p: mix(COR['corda_esc'], COR['pano_esc'], 0.5 + ru(p, 9)))
for a, y, L in ((0.5, -0.26, 0.2), (2.2, -0.4, 0.16), (-0.9, -0.1, 0.13)):
    pingo(chest, CINT + anel(a, 0.225) + Vector((0, y, 0)), L, 0.013)


# ------------------------------------------------------------------ as PERNAS finas, penduradas
def perna(hip, knee, q, j, pe, ponta, s):
    cor = lambda p: mix(mix(COR['perna'], COR['pele_cla'], 0.45 * degrau(0.55, 0.95, crista(math.atan2(p.x - j.x, p.z - j.z) * 2 + p.y * 5, 1)) + 0.3 * ru(p, 9)), COR['perna_esc'], degrau(0.82, 0.38, p.y))
    S = SL.Clay(0.03)
    S.chain([B(x) for x in (q, q.lerp(j, 0.45) + Vector((0, 0, 0.022)), j)], [0.052, 0.038, 0.032])
    S.ell(B(j + Vector((0, 0, 0.006))), (0.035, 0.036, 0.038))
    bota(hip, S.mesh(res=0.009, smooth=1, disp=lambda v: 0.005 * ru(v, 15), target=650), CORPO, cor)
    S = SL.Clay(0.02)
    c = j.lerp(pe, 0.35) + Vector((0, 0, -0.022))
    S.chain([B(x) for x in (j, c, j.lerp(pe, 0.75), pe)], [0.036, 0.034, 0.022, 0.023])
    d = (ponta - pe)
    S.chain([B(pe), B(pe + d * 0.5 + Vector((0, 0.012, 0.012))), B(pe + d * 0.78)], [0.026, 0.03, 0.026])
    S.ell(B(pe + Vector((0, 0.005, -0.03))), 0.023)  # o calcanhar
    l = Vector((1, 0, 0))
    for i in range(5):
        u = (i - 2) / 2
        a = pe + d * 0.72 + l * u * 0.024 * 1.1
        S.chain([B(a), B(a + d * (0.26 if s * u < 0.8 else 0.34) + l * u * 0.012 + Vector((0, 0, 0.014))), B(a + d * (0.42 if s * u < 0.8 else 0.5) + l * u * 0.016)], [0.012, 0.0105, 0.006], k=0.007)
    bota(knee, S.mesh(res=0.0072, smooth=1, disp=lambda v: 0.0035 * ru(v, 22), target=1500), CORPO, cor)


perna(hipL, kneeL, QL, JL, Vector((0.10, 0.45, -0.24)), Vector((0.105, 0.29, -0.15)), 1)
perna(hipR, kneeR, QR, JR, Vector((-0.075, 0.55, -0.31)), Vector((-0.08, 0.385, -0.255)), -1)

fecha()
export_glb(sys.argv[-1])
