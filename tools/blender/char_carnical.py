"""
O CARNIÇAL (lutador jogável) — public/models/carnical.glb. Irmão do NPC de tools/blender/npc_carnical.py (que fica para a
invocação), agora no ESQUELETO DE LUTADOR para usar os clipes de garra do Raziel.
Referências: wiki "Carniçal Preto da Morte" (arte do Livro de Regras e miniatura de O Segredo na Floresta).
Humanoide de ~2,1 m, MAGRO e MUSCULOSO, de LODO PRETO-ACINZENTADO todo ESTRIADO; ombros largos com BRILHO VERMELHO por
baixo (e nos flancos), cintura fina, pescoço longo de tendões, TENDÕES PÁLIDOS soltos pelos braços. A cabeça é uma
CAVEIRA bege rachada TOMADA PELO LODO (o Lodo sai de trás e escorre pelas costas), o topo rompido mostra o CÉREBRO
VERMELHO e o SÍMBOLO ESPIRAL brilha na testa (textura face_skull_carnical). Mãos grandes com GARRAS curvas.

VERSÃO 5 (2026-12-22, dono: "o espreitador e carniçal são os piores de todos"): refeito pela "Arte do Carniçal Preto da
Morte no livro de regras" e pela HQ OSNF Pt. 1. As listras por deslocamento saíram. Agora a figura é um ÉCORCHÉ de
verdade: cada MÚSCULO é uma tira de fibras própria (origem, inserção, largura, volume) assentada no corpo CC0, com as
arestas da malha correndo ao longo da fibra. Sem a juba de lodo, sem o cérebro rosa e sem olhos acesos (a arte não tem):
o crânio é inteiro, a espiral brilha na testa e a MANDÍBULA é de fibras de Lodo.
  node tools/blender/build.mjs carnical   → public/models/carnical.glb (+ fonte/carnical_lutador.blend; o build também refaz o NPC de mesmo id)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, vcol_material, paint
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'carnical.glb'
random.seed(13)

b = Builder(width=1.05, bulk=1.1, height=1.17)  # ~2,1 m; ombros largos mas na proporção da arte do Livro de Regras (polido no Blender MCP)
sk = b.sk
H = sk.h
hz = sk['hips'].z

lodo = vcol_material('lodo_carnical', rough=0.38)  # piche molhado: o brilho mostra as estrias (remodelagem 2026-11-06)
bone = material('face_skull_carnical', '#ffffff', 0.6)  # a caveira rachada com o Símbolo Espiral (textura)
tendon = material('tendon_carnical', '#8f8574', 0.7)  # os tendões pálidos soltos (mais apagados: brancos demais viravam riscos no jogo)
claw = material('claw_carnical', '#0c0a0e', 0.35)
brain = material('glow_brain_carnical', '#c27472', 0.55, emission='#3a0a0a', strength=0.5)  # rosado como na arte
ember = material('glow_ombro_carnical', '#7a1410', 0.5, emission='#9a1a12', strength=1.6)
bone['preview'] = '#cbb68f'

C = {k: Vector(hex_rgb(v)) for k, v in {'lodo': '#262623', 'crest': '#575750', 'ember': '#8a1f18', 'groove': '#090908', 'tendon': '#8d8a76'}.items()}  # cinza-oliva da arte
AMP = 0.009 * H


def V(x, y, z):
    return Vector((x * H, y * H, z * H))


def lim(t):
    return max(0.0, min(1.0, t))


def fibers(a, b_, n, twist, amp=AMP):
    a, b_ = Vector(a), Vector(b_)
    ax = b_ - a
    L = ax.length
    ax = ax / L

    def f(p):
        t = lim((p - a).dot(ax) / L)
        q = p - (a + ax * t * L)
        th = math.atan2(q.x, q.y)
        k = 0.55 + 0.45 * (n3(p, 1.1) * 0.5 + 0.5)
        return amp * k * (rope(n * th + twist * t + n3(p, 1.8) * 1.6) - 0.35)
    return f


def rope(x):
    """o FEIXE de Lodo: corda arredondada com o sulco estreito e fundo entre as cordas (arte do Livro de Regras)"""
    return 0.6 * ridge(x, 1.5) + 0.4 * (1 - ridge(x + math.pi, 8))


def glow_zone(p):
    """o brilho vermelho por baixo dos ombros e nos flancos (miniatura)"""
    ax = abs(p.x)
    sh = max(0.0, 1 - math.hypot(ax - 0.27 * H, p.z - 1.45 * H) / (0.07 * H))
    fl = max(0.0, 1 - abs(ax - 0.17 * H) / (0.03 * H)) * max(0.0, 1 - abs(p.z - 1.25 * H) / (0.1 * H)) if abs(p.y) < 0.07 * H else 0.0
    return max(sh, fl)


def shade_by(fn, amp=AMP):
    def f(p):
        k = lim(fn(p) / amp + 0.35) ** 1.5
        c = C['lodo'].lerp(C['crest'], k * 0.75)
        e = glow_zone(p) * (1 - k * 0.6)
        return c.lerp(C['ember'], min(1.0, e)) if e > 0 else c
    return f


def weights(region):
    return lambda p: auto_weights(sk, p, region)


def add_sculpt(name, S, fn, target, region, res=0.016, smooth=3):
    o = b.add(name, S.mesh(res=res, smooth=smooth, disp=fn, target=target), lodo, region='body', weight_fn=weights(region), subdiv=0)
    paint(o, shade_by(fn))
    return o


# ================================================================ O CORPO: a base realista CC0 da Blender Studio ("Human Base
# Meshes", tools/blender/base_body.py) encaixada no esqueleto de lutador — anatomia de verdade por baixo do lodo. Por
# cima: as fibras por deslocamento seguindo cada músculo e a cor por vértice (cristas pálidas, vermelho no trapézio,
# nas costas e nas dorsais), como na arte do Livro de Regras e na referência do dono (2026-11-01).
import numpy as np
import bmesh
from base_body import load_fitted, store_weights, read_weights

body, heat = load_fitted(sk, thick={'hips': 1.2, 'chest': 1.28, 'neck': 1.05, 'cla': 1.2, 's': 1.1, 'e': 1.05, 'hand': 1.25, 'l': 1.08, 'k': 1.1, 'foot': 1.25})
store_weights(body, heat)
me = body.data
co = np.array([v.co[:] for v in me.vertices])
# a cintura FINA (o V do tronco)
w = np.exp(-((co[:, 2] - 1.11 * H) / (0.094 * H)) ** 2) * (np.abs(co[:, 0]) < 0.205 * H)
co[:, 0] *= 1 - 0.18 * w
co[:, 1] *= 1 - 0.10 * w
# os dedos LONGOS de criatura (até o meio da coxa)
WR = sk['handL'].z
D = WR - 0.9
m = (np.abs(co[:, 0]) > 0.222 * H) & (co[:, 2] < WR)
d = WR - co[m, 2]
co[m, 2] = WR - d * (1 + 0.75 * d / D)
cx = np.sign(co[m, 0]) * sk['sL'].x
co[m, 0] = cx + (co[m, 0] - cx) * (1 - 0.15 * np.clip(d / D, 0, 1))
# REMODELAGEM 2026-11-20 (pedido do dono: "melhore o modelo do carniçal"): a arte e o lineart do Livro de Regras são uma
# FIGURA DE MÚSCULOS (écorché) — deltoides grandes, bíceps e antebraço cheios, coxas pesadas com o vasto medial,
# panturrilhas altas — e não os membros secos de tendão da remodelagem de 2026-11-06. Cada vértice é empurrado para
# fora do eixo do seu osso por um perfil de músculo ao longo do osso (as juntas misturam pelos pesos, sem degrau).
CHILD = {'s': 'e', 'e': 'hand', 'hand': 'handTip', 'l': 'k', 'k': 'foot', 'foot': 'toe'}


def seg_t(p, a, c):
    ab = c - a
    return max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.length_squared)))


def g(t, c, w):
    return math.exp(-((t - c) / w) ** 2)


def muscle(base, t, r, sx):
    """fator do raio: r = direção radial (unitária, mundo), sx = lado (+1 esq.)"""
    fr = lim(-r.y)  # frente
    bk = lim(r.y)  # trás
    lat = lim(r.x * sx)  # por fora
    med = lim(-r.x * sx)  # por dentro
    if base == 's':  # DELTOIDE em cima (frente, fora e trás), BÍCEPS na frente, TRÍCEPS atrás
        return 1 + 0.3 * g(t, 0.08, 0.16) * (0.5 + 0.5 * lat) + 0.2 * g(t, 0.55, 0.2) * fr + 0.16 * g(t, 0.45, 0.25) * bk
    if base == 'e':  # o antebraço cheio perto do cotovelo e fino no pulso
        return 1 + 0.2 * g(t, 0.22, 0.2) * (0.5 + 0.5 * max(lat, fr)) - 0.12 * lim((t - 0.6) / 0.4)
    if base == 'l':  # QUADRÍCEPS na frente, VASTO MEDIAL dentro sobre o joelho, posteriores atrás
        return 1 + 0.18 * g(t, 0.4, 0.3) * (0.4 + 0.6 * fr) + 0.16 * g(t, 0.8, 0.12) * med * (0.4 + 0.6 * fr) + 0.1 * g(t, 0.45, 0.3) * bk
    if base == 'k':  # PANTURRILHA alta (gêmeos atrás) e o tornozelo fino
        return 1 + 0.32 * g(t, 0.25, 0.16) * (0.3 + 0.7 * bk) + 0.06 * g(t, 0.3, 0.2) * fr - 0.15 * lim((t - 0.7) / 0.3)
    return 1.0


for i, wv in enumerate(heat):
    p = Vector(co[i])
    acc, tot = Vector((0, 0, 0)), 0.0
    for n, a in wv.items():
        base = n[:-1]
        if base not in ('s', 'e', 'l', 'k') or n[-1] not in 'LR' or a < 1e-3:
            continue
        A, B = sk[n], sk[CHILD[base] + n[-1]]
        t = seg_t(p, A, B)
        q = A.lerp(B, t)
        rv = p - q
        f = muscle(base, t, rv.normalized() if rv.length > 1e-6 else Vector((0, 0, 0)), 1 if n[-1] == 'L' else -1)
        acc += (q + rv * f) * a
        tot += a
    if tot > 0.05:
        rest = 1 - min(1.0, tot)
        co[i] = tuple(acc / max(tot, 1e-6) * min(1.0, tot) + p * rest)
# o TRONCO de écorché: peitorais altos e projetados, trapézio subindo ao pescoço, dorsais abrindo o V
x_, y_, z_ = co[:, 0], co[:, 1], co[:, 2]
ax_ = np.abs(x_)
pec = np.exp(-((z_ - 1.47 * H) / (0.065 * H)) ** 2) * np.exp(-((ax_ - 0.09 * H) / (0.07 * H)) ** 2) * (y_ < 0)
co[:, 1] -= 0.022 * H * pec
trap = np.exp(-((z_ - 1.55 * H) / (0.04 * H)) ** 2) * np.exp(-((ax_ - 0.1 * H) / (0.05 * H)) ** 2) * (y_ > -0.02 * H)
co[:, 2] += 0.022 * H * trap
lat_ = np.exp(-((z_ - 1.36 * H) / (0.08 * H)) ** 2) * np.clip((ax_ - 0.1 * H) / (0.06 * H), 0, 1) * (y_ > -0.04 * H) * (ax_ < 0.22 * H)
co[:, 0] += np.sign(x_) * 0.018 * H * lat_
# os PÉS de criatura: compridos para a frente (os dedos viram garras, abaixo)
for i, wv in enumerate(heat):
    a = sum(x for n, x in wv.items() if n.startswith('foot'))
    if a > 0.3:
        side = 'L' if co[i][0] > 0 else 'R'
        fy = sk['foot' + side].y
        if co[i][1] < fy:
            co[i][1] = fy + (co[i][1] - fy) * (1 + 0.45 * a)
me.vertices.foreach_set('co', co.ravel())
me.update()
# fora a cabeça humana: a caveira entra no lugar
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > sk['neck'].z + 0.05], context='VERTS')  # do pescoço para cima: o pescoço de tendões e a caveira
bm.to_mesh(me)
bm.free()

ARM = {'sL', 'eL', 'handL', 'sR', 'eR', 'handR'}
LEG = {'lL', 'kL', 'footL', 'lR', 'kR', 'footR'}


def red_zone(p):
    """o vermelho por baixo do lodo: trapézio e costas altas, a parte de trás dos ombros e as dorsais (referência)"""
    ax, z = abs(p.x), p.z / H
    back = lim((p.y + 0.01 * H) / (0.05 * H))
    # o vermelho fica nos ombros, nas costas e nos flancos (arte do Livro de Regras): na frente do peito virava mancha
    trap = lim(1 - abs(z - 1.53) / 0.09) * lim(1 - ax / (0.25 * H)) * back
    delt = lim(1 - math.hypot(ax - 0.27 * H, p.z - 1.5 * H) / (0.08 * H)) * (0.1 + 0.9 * back)
    lat = lim(1 - abs(ax - 0.165 * H) / (0.05 * H)) * lim(1 - abs(z - 1.3) / 0.13) * (0.3 + 0.7 * back)
    return min(1.0, max(trap, delt, lat))


# o corpo CC0 liso é só o fundo escuro: os músculos vão por cima (abaixo)
me.update()
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
SRC_V = [v.co.copy() for v in me.vertices]
TB = BVHTree.FromPolygons(SRC_V, [tuple(pl.vertices) for pl in me.polygons])
SRC_W = read_weights(body)
_F = [tuple(pl.vertices) for pl in me.polygons]
# braço × tronco pela GEOMETRIA: abaixo da axila eles são ilhas separadas (os pesos vazam do cotovelo para a cintura)
AX = 1.36 * H
_p2 = list(range(len(SRC_V)))


def _root(i):
    while _p2[i] != i:
        _p2[i] = _p2[_p2[i]]
        i = _p2[i]
    return i


_low = [f_ for f_ in _F if all(SRC_V[i_].z < AX for i_ in f_)]
for f_ in _low:
    for i_ in f_[1:]:
        _p2[_root(i_)] = _root(f_[0])
_sum = {}
for i_, v_ in enumerate(SRC_V):
    if v_.z < AX:
        q_ = _sum.setdefault(_root(i_), [0, 0.0])
        q_[0] += 1
        q_[1] += abs(v_.x)
_isarm = lambda i: _sum[_root(i)][1] / _sum[_root(i)][0] > 0.2 * H and abs(_sum[_root(i)][0]) > 0
TB_T = BVHTree.FromPolygons(SRC_V, [f_ for f_ in _F if (not _isarm(f_[0]) if all(SRC_V[i_].z < AX for i_ in f_) else all(abs(SRC_V[i_].x) < 0.225 * H for i_ in f_))])
TB_A = BVHTree.FromPolygons(SRC_V, [f_ for f_ in _F if (_isarm(f_[0]) if all(SRC_V[i_].z < AX for i_ in f_) else all(abs(SRC_V[i_].x) > 0.17 * H for i_ in f_))])
KD = KDTree(len(SRC_V))
for i_, v_ in enumerate(SRC_V):
    KD.insert(v_, i_)
KD.balance()
skin_w = lambda p: SRC_W[KD.find(Vector(p))[1]]
dec = body.modifiers.new('dec', 'DECIMATE')
dec.ratio = 0.4
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier=dec.name)
wts = read_weights(body)
dom = [max(w_, key=w_.get) for w_ in wts]
verts = [tuple(v.co) for v in me.vertices]
faces = [tuple(pl.vertices) for pl in me.polygons]
bpy.data.objects.remove(body)


def key(p):
    return (round(p[0], 4), round(p[1], 4), round(p[2], 4))


WT = {key(v): w_ for v, w_ in zip(verts, wts)}
DOM = {key(v): d_ for v, d_ in zip(verts, dom)}
bo = b.add('body', (verts, faces, None), lodo, region='body', weight_fn=lambda p: WT.get(key(p), {'hips': 1.0}), subdiv=0)
for pl in bo.data.polygons:
    pl.use_smooth = True


def body_col(p):
    if DOM.get(key(p), 'hips')[:4] in ('hand', 'foot'):  # mãos e pés: a pele de lodo com os tendões riscados
        return C['groove'].lerp(C['crest'], 0.25 + 0.3 * lim(n3(p, 24)))
    return C['groove'].lerp(C['lodo'], 0.35)


paint(bo, body_col)

# ================================================================ A MUSCULATURA (tiras de fibra)
# Cada ponto do caminho: ('T', z/H, graus) no tronco; ('s'|'e'|'l'|'k', t, graus) no membro (t ao longo do osso, 0° = frente,
# 90° = por fora, 180° = costas, -90° = por dentro); ou um Vector solto (vai para a pele mais perto).
_cc = {}


def slice_center(r_, o):
    """o centro da FATIA do membro na altura de o (o eixo do osso passa na frente da canela)"""
    k_ = (r_, round(o.x, 3), round(o.z / H, 2))
    if k_ not in _cc:
        pts = [v for i, v in enumerate(SRC_V) if abs(v.z - o.z) < 0.012 * H and v.x * o.x > 0 and abs(v.x - o.x) < 0.11 * H and (v.z > AX or _isarm(i) == (r_ in 'se'))]
        _cc[k_] = Vector(((min(v.x for v in pts) + max(v.x for v in pts)) / 2, (min(v.y for v in pts) + max(v.y for v in pts)) / 2, o.z)) if len(pts) > 6 else o
    return _cc[k_]


def on_skin(q, sg):
    if isinstance(q, Vector):
        q = Vector((q.x * sg, q.y, q.z))
        loc, n, _, _ = TB.find_nearest(q)
        return loc, n
    r_, t, deg = q
    tr = TB_A if r_ in 'se' else TB_T
    a = math.radians(deg)
    d = Vector((math.sin(a) * sg, -math.cos(a), 0))
    if r_ == 'T':
        o = Vector((0, 0.005 * H, t * H))
    else:
        S_ = 'L' if sg > 0 else 'R'
        A_, B_ = sk[r_ + S_], sk[CHILD[r_] + S_]
        o = A_ + (B_ - A_) * t
        if o.z < AX and not (r_ == 'l' and t < 0.15):
            o = slice_center(r_, o)
    loc, n, _, _ = tr.ray_cast(o, d, 0.5 * H)
    if loc is None:
        loc, n, _, _ = tr.find_nearest(o + d * (0.2 if r_ == 'T' else 0.07) * H)
    return loc, (n if n.dot(d) > 0 else d)


def crom(P, t):
    """Catmull-Rom pelos pontos do caminho"""
    m_ = len(P) - 1
    f = min(t * m_, m_ - 1e-6)
    i = int(f)
    u = f - i
    p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(m_, i + 2)]
    return 0.5 * ((2 * p1) + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)


MUS_V, MUS_F, MUS_C = [], [], []


def muscle_strip(path, w, h, nf=4, m=9, ends=(0.35, 0.35), tree=None, sides=(1, -1), pale=0.0, tend=(0.12, 0.12)):
    """w = meia largura, h = volume (× H); nf = feixes de fibra; ends = quanto da largura sobra nas pontas; tend = o trecho
    de cada ponta que é TENDÃO (claro)"""
    T_ = tree or (TB if any(isinstance(q, Vector) for q in path) else TB_A if path[-1][0] in 'se' else TB_T)
    if tree is None and w > 0.01:  # os feixes se encostam: sem vão de corpo liso entre eles
        w, nf, h = w * 1.5, nf + 1, h * 1.35
    for sg in sides:
        P = [on_skin(q, sg)[0] for q in path] if tree is None else [Vector((q.x * sg, q.y, q.z)) for q in path]
        base = len(MUS_V)
        K_ = nf * 2
        cen = []
        for i in range(m + 1):
            c_ = crom(P, i / m)
            loc, n, _, _ = T_.find_nearest(c_)
            cen.append((loc, n))
        for i in range(m + 1):
            t = i / m
            c_, n = cen[i]
            tg = (cen[min(m, i + 1)][0] - cen[max(0, i - 1)][0]).normalized()
            sd = tg.cross(n).normalized()
            e_ = ends[0] + (ends[1] - ends[0]) * t
            prof = e_ + (1 - e_) * math.sin(math.pi * lim(t * 0.94 + 0.03)) ** 0.75
            for j in range(K_ + 1):
                u = j / K_ * 2 - 1
                q = c_ + sd * u * w * H * prof
                loc, nn, _, _ = T_.find_nearest(q)
                nn = (nn + n).normalized()
                crest = j % 2  # vértice ímpar = o alto do feixe, par = o sulco
                dome = math.sqrt(max(0.0, 1 - u * u))
                up = h * H * prof * dome + (0.0016 * H if crest else -0.0012 * H)
                if j in (0, K_) or i in (0, m):  # bordas e pontas somem dentro do corpo
                    up = -0.003 * H
                MUS_V.append(tuple(loc + nn * up))
                k = 0.0 if j in (0, K_) else (0.25 + 0.6 * dome if crest else 0.1 + 0.28 * dome)
                k *= 0.75 + 0.35 * (0.5 + 0.5 * n3(loc + Vector((u, 0, 0)), 9))
                col = C['groove'].lerp(C['lodo'], lim(k * 2.4)).lerp(C['crest'], lim(k * 1.5 - 0.35))
                td_ = max(lim(1 - t / max(1e-3, tend[0])), lim(1 - (1 - t) / max(1e-3, tend[1])), pale)
                if crest:
                    col = col.lerp(C['tendon'], td_ * 0.6)
                r = red_zone(loc)
                MUS_C.append(col.lerp(C['ember'], r * (0.75 if crest else 0.45)))
        for i in range(m):
            for j in range(K_):
                a_, b2 = base + i * (K_ + 1) + j, base + i * (K_ + 1) + j + 1
                c2, d2 = b2 + K_ + 1, a_ + K_ + 1
                MUS_F.append((a_, b2, c2, d2) if sg > 0 else (a_, b2, c2, d2))


def flush(name, wfn):
    """fecha o lote de tiras numa peça; a normal de cada face vira para fora"""
    global MUS_V, MUS_F, MUS_C
    col = {key(v): c_ for v, c_ in zip(MUS_V, MUS_C)}
    o = b.add(name, (MUS_V, MUS_F, None), lodo, region='body', weight_fn=wfn, subdiv=0)
    paint(o, lambda p: col.get(key(p), C['lodo']))
    for pl in o.data.polygons:
        pl.use_smooth = True
    MUS_V, MUS_F, MUS_C = [], [], []
    return o


M = muscle_strip
# ---- PEITO: o leque do peitoral (do esterno e da clavícula à axila)
for z0, a0, z1, w_ in ((1.485, 26, 1.452, 0.015), (1.47, 9, 1.44, 0.017), (1.435, 7, 1.428, 0.018), (1.40, 7, 1.414, 0.018), (1.368, 9, 1.40, 0.017), (1.345, 17, 1.388, 0.014)):
    M([('T', z0, a0), ('T', (z0 + z1) / 2 - 0.004, 32), ('T', z1, 58)], w_, 0.02, 3, 8, (0.6, 0.35), tend=(0.1, 0.05))
# ---- o ARCO das costelas e o ABDÔMEN em gomos
M([('T', 1.325, 5), ('T', 1.325, 22), ('T', 1.275, 40), ('T', 1.215, 47)], 0.018, 0.012, 3, 9, (0.7, 0.3))
for z0, z1, a0, a1, w_ in ((1.305, 1.245, 12, 14, 0.031), (1.24, 1.18, 14, 15, 0.033), (1.175, 1.115, 15, 15, 0.033), (1.108, 0.985, 14, 9, 0.032)):
    M([('T', z0, a0), ('T', (z0 + z1) / 2, (a0 + a1) / 2), ('T', z1, a1)], w_, 0.013, 5, 6, (0.8, 0.8 if z1 > 1 else 0.35), tend=(0.14, 0.14))
# ---- SERRÁTIL (os dedos sobre as costelas) e OBLÍQUOS
for k_ in range(4):
    z0 = 1.365 - k_ * 0.042
    M([('T', z0 - 0.02, 42 + k_ * 3), ('T', z0 + 0.012, 66), ('T', z0 + 0.04, 92)], 0.013, 0.009, 2, 6, (0.35, 0.8), tend=(0.3, 0.05))
for k_ in range(4):
    z0 = 1.235 - k_ * 0.042
    M([('T', z0, 100 - k_ * 6), ('T', z0 - 0.055, 66 - k_ * 5), ('T', z0 - 0.13, 36 - k_ * 4)], 0.018, 0.009, 3, 8, (0.6, 0.3))
# ---- COSTAS: trapézio, dorsal em leque, eretores e o infraespinhal
for z0, z1, a1 in ((1.56, 1.505, 122), (1.51, 1.485, 128), (1.46, 1.475, 138), (1.40, 1.455, 146), (1.33, 1.43, 155)):
    M([('T', z0, 176), ('T', (z0 + z1) / 2, (178 + a1) / 2), ('T', z1, a1)], 0.02, 0.013, 3, 8, (0.6, 0.45))
for k_ in range(6):
    z0 = 1.30 - k_ * 0.052
    M([('T', z0, 172 - k_), ('T', z0 + 0.04, 140), ('T', 1.375 - k_ * 0.012, 104)], 0.021, 0.013, 3, 9, (0.5, 0.4), tend=(0.22, 0.05))
M([('T', 1.24, 172), ('T', 1.1, 169), ('T', 0.98, 170)], 0.022, 0.012, 3, 8, (0.4, 0.5))
for k_ in range(4):  # a escápula: infraespinhal e redondos, do bordo interno ao ombro
    M([V(0.075 + k_ * 0.008, 0.1, 1.475 - k_ * 0.035), V(0.13, 0.1, 1.46 - k_ * 0.027), V(0.2, 0.06, 1.455 - k_ * 0.02)], 0.016, 0.011, 3, 7, (0.6, 0.5))
# ---- TRAPÉZIO de frente (do pescoço ao ombro) e CLAVÍCULA
M([V(0.05, 0.0, 1.6), V(0.12, 0.005, 1.55), V(0.2, 0.0, 1.525)], 0.024, 0.014, 4, 8, (0.6, 0.4))
M([V(0.045, 0.03, 1.6), V(0.12, 0.04, 1.555), V(0.21, 0.03, 1.525)], 0.022, 0.014, 4, 8, (0.6, 0.4))
M([V(0.03, -0.08, 1.49), V(0.12, -0.08, 1.49), V(0.2, -0.07, 1.46), ('s', 0.42, 10)], 0.02, 0.016, 4, 10, (0.6, 0.3))
M([V(0.1, -0.06, 1.505), V(0.19, -0.06, 1.5), ('s', 0.2, -5), ('s', 0.5, 40)], 0.021, 0.018, 4, 10, (0.6, 0.25))
M([V(0.02, -0.06, 1.505), V(0.1, -0.06, 1.515), V(0.2, -0.03, 1.525)], 0.008, 0.009, 1, 8, (0.8, 0.7), pale=0.8)
# ---- NÁDEGA e quadril
for k_ in range(4):
    M([('T', 1.05 - k_ * 0.035, 168), ('T', 1.0 - k_ * 0.03, 135), ('l', 0.12 + k_ * 0.05, 118)], 0.024, 0.016, 4, 8, (0.5, 0.4))
M([('T', 1.07, 80), ('T', 1.0, 72), ('l', 0.18, 78), ('l', 0.42, 86)], 0.022, 0.012, 4, 9, (0.6, 0.25))

# ---- BRAÇO: o DELTOIDE em feixes, bíceps, braquial, tríceps
for a0, a1 in ((-28, 62), (12, 72), (50, 82), (88, 90), (126, 98), (162, 108), (196, 118)):
    M([('s', -0.04, a0), ('s', 0.2, a0 * 0.72 + 90 * 0.28), ('s', 0.52, a1)], 0.0205, 0.019, 3, 9, (0.55, 0.16), tend=(0.04, 0.16))
M([('s', 0.22, -28), ('s', 0.6, -22), ('s', 1.0, -10)], 0.0205, 0.023, 4, 9, (0.3, 0.2))
M([('s', 0.22, 12), ('s', 0.6, 18), ('s', 1.0, 4)], 0.0205, 0.024, 4, 9, (0.3, 0.2))
M([('s', 0.45, 58), ('s', 0.75, 54), ('e', 0.08, 30)], 0.016, 0.014, 3, 8, (0.3, 0.3))
for a0 in (118, 158, 200, 238):
    M([('s', 0.16, a0), ('s', 0.5, a0), ('s', 0.95, 178 + (a0 - 178) * 0.45)], 0.02, 0.019, 4, 9, (0.35, 0.25), tend=(0.08, 0.28))
M([('s', 0.2, -72), ('s', 0.6, -66), ('s', 1.0, -58)], 0.018, 0.012, 3, 8, (0.4, 0.3))
# ---- ANTEBRAÇO: os feixes giram do cotovelo ao punho
for k_ in range(9):
    a0 = k_ * 40 - 20
    M([('s' if k_ in (1, 2, 3) else 'e', 0.86 if k_ in (1, 2, 3) else 0.02, a0), ('e', 0.3, a0 + 12), ('e', 0.65, a0 + 26), ('e', 0.97, a0 + 36)], 0.0155, 0.017, 3, 10, (0.45, 0.28), tend=(0.05, 0.38))
# ---- COXA
M([('l', 0.02, 14), ('l', 0.4, 6), ('l', 0.86, 0)], 0.029, 0.022, 5, 11, (0.35, 0.3), tend=(0.08, 0.2))
M([('l', 0.1, 58), ('l', 0.45, 48), ('l', 0.92, 26)], 0.031, 0.02, 5, 11, (0.35, 0.3), tend=(0.05, 0.16))
M([('l', 0.35, -34), ('l', 0.72, -40), ('l', 0.98, -26)], 0.029, 0.026, 5, 9, (0.2, 0.35), tend=(0.05, 0.14))
M([('T', 1.03, 58), ('l', 0.12, 20), ('l', 0.45, -38), ('l', 0.85, -78), ('k', 0.08, -62)], 0.0125, 0.02, 2, 14, (0.7, 0.5))  # o sartório, a fita que cruza a coxa
for a0, t1 in ((-58, 0.55), (-84, 0.7), (-112, 0.8)):
    M([('l', 0.06, a0 + 18), ('l', t1 * 0.5, a0), ('l', t1, a0 - 4)], 0.023, 0.013, 4, 8, (0.5, 0.25))
M([('l', 0.12, 92), ('l', 0.5, 90), ('l', 0.98, 88)], 0.02, 0.012, 3, 10, (0.5, 0.35), tend=(0.05, 0.4))
for a0, a1 in ((128, 122), (162, 146), (196, 214), (228, 238)):
    M([('l', 0.16, a0), ('l', 0.5, a0), ('l', 0.98, a1)], 0.024, 0.019, 4, 10, (0.45, 0.25), tend=(0.05, 0.22))
# ---- JOELHO: a patela e o tendão claros (o triângulo pálido da arte)
M([('l', 0.8, 0), ('l', 0.94, 0), ('k', 0.03, 0)], 0.026, 0.014, 3, 6, (0.3, 0.95), pale=1)
M([('k', 0.03, 0), ('k', 0.12, 0), ('k', 0.2, 2)], 0.013, 0.008, 2, 5, (0.9, 0.5), pale=0.7)
# ---- CANELA: as tiras TRANÇADAS em X da arte, os gêmeos atrás
for t0, a0, t1, a1, h_ in ((0.06, 74, 0.55, -20, 0.021), (0.16, 84, 0.72, -14, 0.019), (0.3, 88, 0.88, -4, 0.016), (0.06, -66, 0.46, 24, 0.014), (0.2, -80, 0.68, 14, 0.013), (0.38, -84, 0.9, 10, 0.012)):
    M([('k', t0, a0), ('k', (t0 + t1) / 2, (a0 + a1) / 2), ('k', t1, a1)], 0.0195, h_, 4, 9, (0.4, 0.25), tend=(0.06, 0.22))
M([('l', 0.97, 180), ('k', 0.22, 180), ('k', 0.55, 180)], 0.018, 0.024, 3, 10, (0.5, 0.4), tend=(0.08, 0.1))
for a0 in (146, 214):
    M([('l', 0.95, a0 - (a0 - 180) * 0.4), ('k', 0.22, a0), ('k', 0.52, 180 + (a0 - 180) * 0.6)], 0.034, 0.028, 5, 10, (0.35, 0.4), tend=(0.08, 0.1))
for a0 in (118, 240):
    M([('k', 0.2, a0), ('k', 0.5, a0), ('k', 0.88, 180 + (a0 - 180) * 0.35)], 0.022, 0.014, 4, 9, (0.4, 0.3), tend=(0.05, 0.3))
M([('k', 0.45, 180), ('k', 0.7, 180), ('k', 0.98, 180)], 0.022, 0.012, 3, 7, (0.9, 0.5), pale=0.4)
# ---- o baixo-ventre e a virilha
M([('T', 1.03, 40), ('T', 0.965, 26), ('T', 0.91, 12)], 0.02, 0.01, 3, 7, (0.6, 0.4))
M([('T', 0.985, 48), ('l', 0.06, -10), ('l', 0.2, -50)], 0.022, 0.012, 3, 7, (0.5, 0.4))
M([('T', 1.2, 62), ('T', 1.12, 56), ('T', 1.02, 52)], 0.022, 0.008, 3, 7, (0.6, 0.5))
flush('muscles', skin_w)
# a linha pálida do ESTERNO e a linha alba
M([('T', 1.475, 0), ('T', 1.41, 0), ('T', 1.335, 0)], 0.0085, 0.012, 1, 7, (0.6, 0.5), sides=(1,), pale=1)
M([('T', 1.31, 0), ('T', 1.15, 0), ('T', 0.98, 0)], 0.0045, 0.006, 1, 10, (0.8, 0.6), sides=(1,), pale=0.8)
flush('sternum', skin_w)


# as GARRAS curvas nas pontas dos dedos (achadas na malha: os pontos mais baixos de cada mão) e os TENDÕES PÁLIDOS
def finger_tips(side):
    pts = sorted((Vector(v) for v, d_ in zip(verts, dom) if d_ == 'hand' + side and v[2] < WR - 0.12), key=lambda q: q.z)
    tips = []
    for q in pts:
        if all(math.hypot(q.x - t.x, q.y - t.y) > 0.028 for t in tips):
            tips.append(q)
        if len(tips) == 5:
            break
    return tips


ARMV = {s_: [Vector(v) for v, d_ in zip(verts, dom) if d_ in ('s' + s_, 'e' + s_)] for s_ in 'LR'}


def arm_r(side, c):
    """raio do braço em volta do ponto c do eixo (para os tendões enrolarem rente à pele)"""
    rs = sorted((v - c).length for v in ARMV[side] if abs(v.z - c.z) < 0.02 and (v - c).length < 0.12)
    return rs[int(len(rs) * 0.55)] if rs else 0.04


for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    sh, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    cl = [rod([t, t + V(0, -0.02, -0.04), t + V(0, 0.0, -0.075)], [0.009 * H, 0.0055 * H, 0.001 * H], 5) for t in finger_tips(side)]
    b.add('claws' + side, merge(*cl), claw, region='hand' + side, subdiv=0)
    # as GARRAS DOS PÉS (remodelagem 2026-11-06): na ponta de cada dedo do pé comprido, curvas para baixo
    fv = sorted((Vector(v) for v, d_ in zip(verts, dom) if d_ == 'foot' + side and v[2] < 0.06), key=lambda q: q.y)
    ft = []
    for q in fv:
        if all(abs(q.x - t.x) > 0.022 for t in ft):
            ft.append(q)
        if len(ft) == 4:
            break
    tc = [rod([t + V(0, 0.01, 0.012), t + V(0, -0.035, 0.0), t + V(0, -0.06, -0.022)], [0.008 * H, 0.005 * H, 0.001 * H], 5) for t in ft]
    if tc:
        b.add('toeClaws' + side, merge(*tc), claw, region='foot' + side, subdiv=0)
    td = []
    for path in ([('s', 0.45, 40), ('s', 0.75, 70), ('e', 0.05, 40), ('e', 0.3, 10)], [('s', 0.7, 110), ('e', 0.05, 75), ('e', 0.35, 60), ('e', 0.6, 85)], [('e', 0.1, -30), ('e', 0.35, 15), ('e', 0.55, 0)],
                 [('T', 1.05, 62), ('l', 0.1, 40), ('l', 0.2, 62), ('l', 0.32, 38)]):
        pts = []
        for i in range(12):
            q, n = on_skin(crom([on_skin(q_, 1)[0] for q_ in path], i / 11), s)
            pts.append(q + n * (0.021 + 0.01 * math.sin(i * 1.9)) * H)  # serpenteiam por cima dos músculos
        td.append(rod(pts, [(0.0012 + 0.0022 * math.sin(math.pi * i / 11)) * H for i in range(12)], 5))
    b.add('tendons' + side, merge(*td), tendon, region='body', weight_fn=skin_w, subdiv=0)

# ================================================================ a CAVEIRA: o crânio realista do mesmo pacote CC0 ("Skull - Realistic";
# pedido do dono em 2026-11-01: a caveira esculpida estava fraca). Ele NÃO TEM MANDÍBULA de osso: a "mandíbula" é de
# LODO, fios escuros que escorrem dos dentes de cima e das maçãs até o pescoço (referência do dono). O topo rompido
# mostra o CÉREBRO.
from base_body import load_mesh
VS = lambda x, y, z: Vector((x * HS, y * HS, z * HS))
HS = H * 1.06
hc = head_center(sk) + V(0, -0.012, -0.05)
sv, sf = load_mesh('Skull - Realistic')
lo = Vector([min(v[i] for v in sv) for i in range(3)])
hi = Vector([max(v[i] for v in sv) for i in range(3)])
k = (0.136 * HS) / (hi.x - lo.x)  # a largura do crânio
top = hc.z + 0.102 * HS
cy = hc.y + 0.01 * HS
# a MANDÍBULA de osso do pacote sai (a dele é de Lodo): é as ilhas de baixo da malha
_par = list(range(len(sv)))


def _find(i):
    while _par[i] != i:
        _par[i] = _par[_par[i]]
        i = _par[i]
    return i


for f_ in sf:
    for i_ in f_[1:]:
        _par[_find(i_)] = _find(f_[0])
_isl = {}
for i_ in range(len(sv)):
    _isl.setdefault(_find(i_), []).append(i_)
_out = set()
for v_ in _isl.values():
    zs_ = [sv[i][2] for i in v_]
    if min(zs_) < -0.09 or (max(zs_) < -0.055):  # a mandíbula e os dentes de baixo
        _out.update(v_)
_ix = {}
for i_ in range(len(sv)):
    if i_ not in _out:
        _ix[i_] = len(_ix)
sf = [tuple(_ix[i_] for i_ in f_) for f_ in sf if all(i_ in _ix for i_ in f_)]
sv = [v for i_, v in enumerate(sv) if i_ in _ix]
sv = [Vector(((v[0] - (lo.x + hi.x) / 2) * k, (v[1] - (lo.y + hi.y) / 2) * k + cy, (v[2] - hi.z) * k + top)) for v in sv]
SW, SH = (hi.x - lo.x) * k, (hi.z - lo.z) * k
front = min(v.y for v in sv)
bottom = min(v.z for v in sv)
teeth_z = min(v.z for v in sv if v.y < front + 0.25 * SW)  # a ponta dos dentes de cima
CEN = Vector((0, cy, top - SH * 0.5))
# o topo ROMPIDO: a calota rachada aberta na frente do alto (borda irregular), o cérebro aparece
cap = lambda v: False  # a arte tem o crânio INTEIRO, com a testa em brasa
keep = [not cap(v) for v in sv]
idx = {}
for i, v in enumerate(sv):
    if keep[i]:
        idx[i] = len(idx)
sf = [tuple(idx[i] for i in f_) for f_ in sf if all(keep[i] for i in f_)]
sv = [v for i, v in enumerate(sv) if keep[i]]


def skull_paint(o, dark_back=True):
    """osso sujo: cavidades (normal para dentro) escuras, mais sujo atrás e no alto (onde o Lodo agarra)"""
    me = o.data
    ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    base, dirt, hole = Vector(hex_rgb('#8f8870')), Vector(hex_rgb('#4a4232')), Vector(hex_rgb('#0b0908'))  # o osso acinzentado da arte
    red = Vector(hex_rgb('#b0302c'))
    fc = Vector((0, front, top - SH * 0.2))
    for v in me.vertices:
        out = (v.co - CEN).normalized()
        cav = lim(0.35 - v.normal.dot(out)) ** 1.4  # dentro das órbitas, do nariz e entre os dentes
        back = lim((v.co.y - cy) / (0.06 * HS)) * 0.7 + 0.15 + n3(v.co, 26) * 0.35
        c = base.lerp(dirt, lim(back))
        c = c.lerp(red, lim(1.25 - (v.co - fc).length / (0.36 * SW)) * 0.75)  # a testa em brasa em volta da espiral
        ca.data[v.index].color = (*c.lerp(hole, cav), 1)


bone_mat = vcol_material('bone_carnical')
sko = b.add('skull', (sv, sf, None), bone_mat, region='head', subdiv=0)
dm = sko.modifiers.new('dec', 'DECIMATE')
dm.ratio = 0.4  # 11,7 mil → ~4,7 mil vértices (o arquivo do jogo)
bpy.context.view_layer.objects.active = sko
bpy.ops.object.modifier_move_to_index(modifier='dec', index=0)
bpy.ops.object.modifier_apply(modifier='dec')
for o in (sko,):
    for pl in o.data.polygons:
        pl.use_smooth = True
    skull_paint(o)
# os OLHOS vermelhos acesos no fundo das órbitas (arte de O Segredo na Floresta) e o SÍMBOLO ESPIRAL na testa
eye_z = top - SH * 0.45
eye_y = front + 0.2 * SW  # no fundo das órbitas
fz = top - SH * 0.2
SKT = BVHTree.FromPolygons(sv, sf)
fy = front - 0.05
sp = [Vector((math.cos(t * 4.2 * math.pi) * (0.002 + t * 0.024) * HS, fy, fz + math.sin(t * 4.2 * math.pi) * (0.002 + t * 0.024) * HS)) for t in [i / 30 for i in range(31)]]
sp = [(SKT.ray_cast(p, Vector((0, 1, 0)))[0] or p) + Vector((0, -0.001, 0)) for p in sp]  # rente à testa
b.add('sockets', merge(*[ellipsoid((s * 0.215 * SW, front + 0.27 * SW, eye_z), (0.115 * SW, 0.14 * SW, 0.1 * SW), 12, 8) for s in (1, -1)]), claw, region='head', subdiv=0)  # as órbitas PRETAS da arte
b.add('spiral', rod(sp, [0.0024 * HS] * len(sp), 4), ember, region='head', subdiv=0)
hc = Vector((0, cy - 0.01 * HS, top - 0.102 * HS))  # o Lodo e o cérebro abaixo se apoiam no crânio novo
# o PESCOÇO grosso que abre para o trapézio, com os músculos por cima
Nk = Sculpt()
MBK = 1.12
Nk.chain([V(0, 0.01, 1.5), V(0, 0.008, 1.58), Vector((0, cy + 0.012 * HS, bottom + 0.05 * HS))], [0.056 * H * MBK, 0.046 * H * MBK, 0.04 * H * MBK], step=0.3)
# a MANDÍBULA de fibras de Lodo: larga nas maçãs, em cunha até o queixo (arte: 0,39 da altura do crânio abaixo dos dentes)
chin = Vector((0, front + 0.17 * SW, top - SH * 1.04))
JH = teeth_z - chin.z  # a altura da mandíbula
Nk.ell(Vector((0, front + 0.36 * SW, teeth_z - 0.1 * JH)), (0.33 * SW * MBK, 0.33 * SW * MBK, 0.45 * JH * MBK))
Nk.ell(Vector((0, front + 0.3 * SW, teeth_z - 0.6 * JH)), (0.26 * SW * MBK, 0.26 * SW * MBK, 0.55 * JH * MBK))
for s_ in (1, -1):  # o ramo, das maçãs ao ângulo
    Nk.chain([Vector((s_ * 0.36 * SW, front + 0.46 * SW, teeth_z + 0.16 * SH)), Vector((s_ * 0.29 * SW, front + 0.42 * SW, teeth_z - 0.3 * JH)), Vector((s_ * 0.13 * SW, front + 0.24 * SW, chin.z + 0.15 * JH))], [0.075 * SW, 0.1 * SW, 0.1 * SW], step=0.4)


def neck_w(p):
    """a mandíbula segue a cabeça; o pescoço passa aos poucos para o tronco"""
    p = Vector(p)
    if p.y < front + 0.75 * SW and p.z > chin.z - 0.005 * H:
        return {'hd': 1.0}
    t = lim((p.z - 1.53 * H) / (bottom + 0.04 * HS - 1.53 * H))
    return {'hd': t * t, 'neck': 1 - t * t} if t > 0.05 else {'neck': 0.5, 'chest': 0.5}


nm_ = Nk.mesh(res=0.008, smooth=4, target=2600)
nko = b.add('neckJaw', nm_, lodo, region='body', weight_fn=lambda p: neck_w(p), subdiv=0)
paint(nko, lambda p: C['groove'].lerp(C['lodo'], 0.4))
NT = BVHTree.FromPolygons([Vector(v) for v in nm_[0]], nm_[1])


for u, w_ in ((0.05, 0.075), (0.15, 0.075), (0.25, 0.075), (0.34, 0.07), (0.42, 0.06)):  # os feixes verticais da mandíbula, convergindo no queixo
    M([Vector((u * SW * 0.86, front + (0.04 + u * u * 2.2) * SW, teeth_z + (0.02 + u * u * 1.1) * SH)), Vector((u * SW * 0.76, front + (0.05 + u * u * 2.4) * SW, teeth_z - 0.45 * JH)),
       Vector((u * SW * 0.45, chin.y + u * 0.3 * SW, chin.z))], w_ * SW / H, 0.007, 2, 7, (0.9, 0.5), tree=NT, tend=(0.25, 0.05))
for x0, y0, x1, y1, w_ in ((0.034, 0.03, 0.02, -0.06, 0.013), (0.045, 0.045, 0.06, -0.045, 0.012), (0.018, 0.0, 0.008, -0.055, 0.009), (0.05, 0.06, 0.1, 0.0, 0.013), (0.04, 0.075, 0.07, 0.055, 0.014), (0.014, 0.085, 0.018, 0.075, 0.013)):
    q0 = Vector((x0 * H, cy + (y0 - 0.03) * H, bottom + 0.035 * HS))
    q1 = V(x1, y1, 1.525)
    M([q0, q0.lerp(q1, 0.5), q1], w_, 0.012, 3, 8, (0.6, 0.45), tree=NT, tend=(0.1, 0.18))
flush('neckMuscles', lambda p: neck_w(p))
# o Lodo que SAI DE TRÁS DA CABEÇA e se entrelaça em tendões até as costas (wiki): fitas rentes à nuca
Nb = []
for k_ in range(7):
    u = (k_ - 3) / 3
    a0 = Vector((u * 0.3 * SW, cy + 0.42 * SW - 0.12 * SW * u * u, top - SH * (0.42 + 0.1 * abs(u))))
    a1 = Vector((u * 0.34 * SW, cy + 0.36 * SW, bottom + 0.02 * HS))
    a2 = V(u * 0.07, 0.075, 1.53)
    a3 = V(u * 0.1 + 0.012 * math.sin(k_ * 2), 0.1, 1.42)
    pts = [crom([a0, a1, a2, a3], i / 9) for i in range(10)]
    Nb.append(rod(pts, [(0.004 + 0.009 * math.sin(math.pi * (0.1 + 0.8 * i / 9))) * H for i in range(10)], 6))
no_ = b.add('lodoNape', merge(*Nb), lodo, region='body', weight_fn=lambda p: neck_w(p), subdiv=0)
paint(no_, lambda p: C['lodo'].lerp(C['crest'], 0.25 * lim(n3(p, 14) + 0.4)))

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'carnical_lutador.blend'), check_existing=False)
