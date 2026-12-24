"""
GAL SAL (personagem masculino, Desconjuração) — public/models/gal_sal.glb. Refeito com a técnica atual (sculpt_lib:
metaballs, relevo, peças coladas na superfície por raio) a partir das ARTES OFICIAIS "Miniatura Gal em Desconjuração",
"Miniatura Gal em combate em Desconjuração" e "Arte promocional - Gal" (wiki "Gal").

v7.16 (conferido com o "Portrait de Gal"): o cabelo virou mechas (era um bloco), a venda cobre da TESTA ao NARIZ com a
linha dourada em diagonal e os espinhos, e o poncho ganhou a gola larga com a borda dourada de espinhos.
Referência (de cima a baixo):
  - CABELO preto liso e longo, repartido no meio, caindo por cima da venda e na frente dos ombros até o peito, e atrás
    até o meio das costas;
  - a VENDA preta larga, da testa até o nariz (em bico), com a borda e a diagonal douradas, o nó e as pontas atrás; o sorriso largo de lábios escuros; o BRINCO pendurado na orelha direita; a GARGANTILHA preta;
  - a PELE toda coberta de TEXTO escrito (textura skin_injustica);
  - o PONCHO preto de pano gasto: cai em PONTA na frente e atrás, cobre os braços até o cotovelo dos lados, o DECOTE
    em V com a costura dourada, a barra rasgada com a FRANJA dourada;
  - as CORRENTES enroladas nos antebraços; a calça preta; DESCALÇO.
As lâminas Ereshkigal estão em npc_gal_blade.py (carregadas em models/weapons.js → sickleBlade).
  node tools/blender/build.mjs gal_sal   → public/models/gal_sal.glb (+ tools/blender/fonte/gal_sal.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, relief, clothe, shell_grid, chain_mesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from corpo_lib import Corpo, lin, D as DA, lk, vcol_material

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'gal_sal.glb'
random.seed(77)

b = Builder(width=0.98, bulk=0.96, height=1.02)
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_injustica', '#ffffff', 0.8)  # textura com a escrita
M = {
    'skin': skin,
    'face': material('face_injustica', '#ffffff', 0.8),
    'torso': skin,
    'arm': skin,
    'legs': material('pants_inj', '#ffffff', 0.9),  # a calça preta (textura: pano gasto)
    'feet': skin,
}
black = material('poncho_gal', '#ffffff', 0.85)  # o poncho (textura: pano preto gasto com remendos)
lining = material('poncho_lining', '#0b0a0d', 0.9)
gold = material('gold_trim', '#c9a24a', 0.35, metal=0.8)
choker = material('choker', '#0a0a0c', 0.5)
chainm = material('chain_gal', '#3a3a40', 0.35, metal=0.85)
PREVIEW = {'skin_injustica': '#d8c4bc', 'face_injustica': '#d8c4bc', 'pants_inj': '#16151a', 'poncho_gal': '#1c1a20'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

TP = [(-0.12, 0.165), (0.0, 0.165), (0.18, 0.158), (0.38, 0.205), (0.5, 0.215), (0.6, 0.115), (0.66, 0.068)]
hc = b.body(M, TP, arm_r=(0.062, 0.05, 0.043), feet='bare')


def part(name):
    return next(o for o in b.parts if o.name == name)


def lim(x):
    return max(0.0, min(1.0, x))


def W(reg):
    return lambda p: auto_weights(sk, p, reg)


_bvh = {}


def bvh(name):
    if name not in _bvh:
        o = part(name)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(me)
        _bvh[name] = BVHTree.FromBMesh(bm)
        bm.free()
        bpy.data.meshes.remove(me)
    return _bvh[name]


def surf(name, origin, direction, off=0.0):
    hit = bvh(name).ray_cast(Vector(origin), Vector(direction).normalized())
    if hit[0] is None:
        return None
    return hit[0] + hit[1] * off


def outer(names, c, d, off):
    """o ponto mais de fora entre as peças, num raio que vem de fora (c + d) em direção a c"""
    best = None
    for nm in names:
        q = surf(nm, c + d * 0.6 * H, -d, off)
        if q and (best is None or (q - c).dot(d) > (best - c).dot(d)):
            best = q
    return best


def spiral(a_, b_, r, turns, n=60, phase=0.0):
    return [a_.lerp(b_, i / n) + Vector((math.sin(phase + i / n * turns * TAU) * r, -math.cos(phase + i / n * turns * TAU) * r, 0)) for i in range(n + 1)]


# ================================================================ a CALÇA preta: o pano com dobras e a barra puída acima do tornozelo
for side in ('L', 'R'):
    relief(part('leg' + side), lambda p: 0.006 * H * (ridge(p.z / H * 20 + n3(p, 10) * 1.6, 2) - 0.4))
b.add('pantsHip', clothe(part('torso'), lambda p: p.z < hz + 0.12 * H, 0.012 * H, cuts=1), M['legs'], region='body', weight_fn=W('torso'), subdiv=0)

# ================================================================ o PONCHO: ponta na frente e atrás, até o cotovelo dos lados, decote em V
TOP = 1.62 * H
LEN_FRONT = 0.86 * H
LEN_SIDE = 0.46 * H
NA, NV = 96, 16
BODY = ['torso', 'armL', 'armR', 'pantsHip']


def hem_len(a):
    d = min(abs(math.atan2(math.sin(a), math.cos(a))), abs(math.atan2(math.sin(a - math.pi), math.cos(a - math.pi))))
    f = max(0.0, 1 - d / (math.pi / 2))  # 1 na frente/atrás, 0 nos lados
    rag = 0.035 * H * (ridge(a * 9 + n3(Vector((a, 0, 0)), 3) * 2, 2) - 0.4)  # a barra rasgada
    return LEN_SIDE + (LEN_FRONT - LEN_SIDE) * f ** 1.15 + rag


def v_start(a):
    # o decote em V: a borda de cima desce na frente (a = 0) até o meio do peito
    return 0.27 * max(0.0, 1 - abs(math.atan2(math.sin(a), math.cos(a))) / 0.72) ** 0.9


_prof = {}
OFF = 0.016 * H


def profile(a):
    """o caimento do pano numa direção: sai do pescoço, passa POR CIMA dos ombros e dos braços (raio de cima) e, da
    borda do corpo para fora, cai na vertical até a barra. Devolve a polilinha (r, z) e o comprimento total"""
    if a in _prof:
        return _prof[a]
    d = Vector((math.sin(a), -math.cos(a), 0))
    r0 = 0.072 * H
    rs = [r0 + 0.32 * H * k / 40 for k in range(41)]
    tops = []
    for r in rs:
        q = outer(['torso', 'armL', 'armR'], d * r + Vector((0, 0, 1.2 * H)), Vector((0, 0, 1)), 0.0)
        tops.append(q.z + OFF if q and q.z > TOP - 0.45 * H else None)
    edge = max((k for k, t in enumerate(tops) if t is not None), default=0)
    pts = []
    run = -1e9
    zs = [None] * (edge + 1)
    for k in range(edge, -1, -1):  # o pano não afunda entre os ombros e o pescoço: o máximo de fora para dentro
        if tops[k] is not None:
            run = max(run, tops[k])
        zs[k] = run
    for k in range(edge + 1):
        pts.append((rs[k], min(TOP, max(zs[k], TOP - 0.35 * (rs[k] - r0)))))
    re, ze = pts[-1]
    hz_ = TOP - hem_len(a)
    pts.append((re + 0.02 * H, ze - 0.025 * H))  # a quina por cima da borda
    for k in range(1, 7):  # a queda, abrindo um pouco embaixo
        t = k / 6
        pts.append((re + 0.022 * H + 0.04 * H * t * t, ze - 0.025 * H + (hz_ - ze + 0.025 * H) * t))
    L = [0.0]
    for p, q in zip(pts, pts[1:]):
        L.append(L[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    _prof[a] = (pts, L)
    return _prof[a]


def poncho_pt(a, v):
    pts, L = profile(a)
    s = v * L[-1]
    k = max(0, min(len(L) - 2, next((i for i in range(len(L) - 1) if L[i + 1] >= s), len(L) - 2)))
    t = (s - L[k]) / max(L[k + 1] - L[k], 1e-9)
    r = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t
    z = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t
    r *= 1 + 0.06 * v * (ridge(a * 8 + n3(Vector((a, v, 0)), 3), 2) - 0.4)  # as dobras do pano embaixo
    d = Vector((math.sin(a), -math.cos(a), 0))
    q = d * r + Vector((0, 0, z))
    # nunca por dentro do corpo: o raio de fora para o eixo acha a pele e o pano fica sempre um pouco por cima
    hit = outer(BODY, Vector((0, 0, z)), d, 0.0)
    if hit:
        r_need = Vector((hit.x, hit.y, 0)).length + 0.014 * H
        if r_need > r:
            q = d * r_need + Vector((0, 0, z))
    return q


def poncho_weights(p):
    side = 'L' if p.x > 0 else 'R'
    w_arm = smoothstep(0.12 * H, 0.3 * H, abs(p.x)) * 0.65
    w_hip = smoothstep(hz + 0.15 * H, hz - 0.1 * H, p.z) * (1 - w_arm) * 0.6
    return {'s' + side: w_arm, 'hips': w_hip, 'sp': max(0.0, 1 - w_arm - w_hip)}


ANG = [-math.pi + TAU * j / NA for j in range(NA + 1)]  # começa atrás: u = 0,5 é a frente
rows = []
for i in range(NV + 1):
    t = i / NV
    rows.append([poncho_pt(a, v_start(a) + (1 - v_start(a)) * t) for a in ANG])
b.add('poncho', shell_grid(rows, 0.007 * H), black, region='body', weight_fn=poncho_weights, subdiv=0)

# a FRANJA dourada da barra: a fita e os fios caindo (de tamanhos diferentes)
hem = [poncho_pt(a, 0.995) for a in ANG]
fr = [rod(hem, 0.006 * H, 5, caps=False)]
for k in range(NA * 2):
    a = -math.pi + TAU * (k + 0.5) / (NA * 2)
    p = poncho_pt(a, 1.0)
    ln = (0.025 + 0.025 * random.random()) * H
    fr.append(rod([p, p + Vector((0, 0, -ln))], [0.0035 * H, 0.0008 * H], 4))
b.add('ponchoFringe', merge(*fr), gold, region='body', weight_fn=poncho_weights, subdiv=0)


def ouro_espinhos(nome, linha, normal, lado, wf, r=0.0048, comp=0.02, passo=2):
    """a costura dourada com os ESPINHOS atravessados (o acabamento da venda, da gola e do poncho)"""
    vn = [rod(linha, r * H, 5, caps=False)]
    for k in range(1, len(linha) - 1, passo):
        t = (linha[k + 1] - linha[k - 1]).normalized()
        n = t.cross(normal(linha[k])).normalized() * lado
        ln = comp * (0.6 + 0.8 * random.random()) * H
        vn.append(cone(tuple(linha[k]), tuple(linha[k] + n * ln), 0.0048 * H, 4))
    b.add(nome, merge(*vn), gold, region='body', weight_fn=wf, subdiv=0)


# a GOLA larga dobrada por cima do poncho, com a borda dourada
fora = lambda p: Vector((p.x, p.y, 0.6 * abs(p.x))).normalized()
GA = [-math.pi + TAU * j / 120 for j in range(121)]
larg_g = lambda a: 0.15 + 0.05 * math.exp(-((abs(math.atan2(math.sin(a), math.cos(a))) - 0.5) / 0.3) ** 2)
gr = []
for i in range(7):
    t = i / 6
    gr.append([(lambda q: q + fora(q) * (0.012 + 0.006 * math.sin(t * math.pi)) * H)(poncho_pt(a, v_start(a) + larg_g(a) * t)) for a in GA])
b.add('gola', shell_grid(gr, 0.007 * H), black, region='body', weight_fn=poncho_weights, subdiv=0)
ouro_espinhos('golaOuro', [q + fora(q) * 0.004 * H for q in gr[-1]], fora, -1, poncho_weights)
b.add('decoteOuro', rod([q + fora(q) * 0.003 * H for q in gr[0][40:81]], 0.0042 * H, 5, caps=False), gold, region='body', weight_fn=poncho_weights, subdiv=0)
# a camada de cima do poncho termina numa beirada na direita dele, com a mesma costura; dois botões e os pingentes
lin_ = [(lambda q: q + fora(q) * 0.008 * H)(poncho_pt(-0.42 - 0.3 * k / 24, 0.42 + 0.57 * k / 24)) for k in range(25)]
ouro_espinhos('camadaOuro', lin_, fora, 1, poncho_weights, r=0.0042, comp=0.017)
pg = [ellipsoid(tuple((lambda q: q + fora(q) * 0.01 * H)(poncho_pt(a, v))), (0.0075 * H, 0.0045 * H, 0.0075 * H), 8, 5) for a, v in ((0.12, 0.44), (0.12, 0.5))]
for q in (lin_[-1], poncho_pt(0.0, 1.0)):
    pg += [rod([q, q - Vector((0, 0, 0.045 * H))], 0.0024 * H, 4), cone(tuple(q - Vector((0, 0, 0.04 * H))), tuple(q - Vector((0, 0, 0.075 * H))), 0.008 * H, 5)]
b.add('pingentes', merge(*pg), gold, region='body', weight_fn=poncho_weights, subdiv=0)

# ================================================================ as CORRENTES enroladas nos antebraços
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    sp = spiral(e.lerp(h, 0.3), e.lerp(h, 0.9), 0.056 * H, 2.4, n=50, phase=0.5 if side == 'L' else 2.0)
    b.add('armChain' + side, chain_mesh(sp, link=0.03 * H, r=0.0042 * H), chainm, region='body', weight_fn=W('e' + side), subdiv=0)

# ================================================================ a GARGANTILHA e o BRINCO na orelha direita (-x)
nk = part('neck')
nz = 1.655 * H
ring = [outer(['neck'], Vector((0, 0, nz)), Vector((math.sin(a), -math.cos(a), 0)), 0.006 * H) for a in [i / 24 * TAU for i in range(25)]]
ring = [q for q in ring if q]
b.add('choker', rod(ring, 0.012 * H, 6, caps=False, flat=(outward((0, 0)), 0.5)), choker, region='body', weight_fn=lambda p: {'neck': 1.0}, subdiv=0)
ear = part('ear-1')
ec = ear.matrix_world @ (sum((v.co for v in ear.data.vertices), Vector()) / len(ear.data.vertices))
lobe = ec + Vector((-0.012 * H, -0.004 * H, -0.035 * H))
er = [rod([lobe + Vector((0, math.sin(a) * 0.008 * H, -math.cos(a) * 0.008 * H + 0.008 * H)) for a in [i / 12 * TAU for i in range(13)]], 0.0018 * H, 4, caps=False),
      rod([lobe + Vector((0, 0, -0.016 * H)), lobe + Vector((0, 0, -0.05 * H))], [0.003 * H, 0.002 * H], 5),
      rod([lobe + Vector((0, -0.009 * H, -0.04 * H)), lobe + Vector((0, 0.009 * H, -0.04 * H))], 0.002 * H, 4)]
b.add('earring', merge(*er), gold, region='body', weight_fn=lambda p: {'hd': 1.0}, subdiv=0)

# ================================================================ CABELO preto liso em MECHAS: risca no meio, cai por cima da venda e dos ombros
K = object.__new__(Corpo)
K.b, K.sk, K.H, K.hz, K.hc, K.head = b, sk, H, hz, hc, part('head')
K.m = {'pelo': vcol_material('hair_gal', 0.5), 'pano': vcol_material('venda_gal', 0.8)}
K.hair_tools((0, 76))
lado = lambda a: abs((a + 180) % 360 - 180)
low = lambda a: lk(lado(a), [(0, 47), (28, 44), (55, 26), (76, 14), (100, 8), (122, -14), (150, -32), (180, -36)])
K.calota(low, '#141316', 0.03)
M = []
for q in (1, -1):
    for k, (a, zf, r) in enumerate(((33, -0.36, 0.009), (38, -0.47, 0.0165), (44, -0.52, 0.018), (50, -0.46, 0.018), (56, -0.54, 0.018), (63, -0.49, 0.018), (70, -0.43, 0.016), (41, -0.56, 0.0075), (59, -0.58, 0.0075))):  # a cortina da frente
        M.append(K.mecha(q * a, zf + random.uniform(-0.02, 0.02), r, onda=0.007, fase=k * 1.7 + q, off=0.034 + 0.006 * (k % 2), rx=0.175, ry=0.235, el=34, da=-q * 4, tip=0.05, fl=0.5, m=18))
for n, off, r, z0 in ((25, 0.026, 0.021, -0.5), (21, 0.04, 0.019, -0.46)):  # as costas, em duas camadas
    for k in range(n):
        a = 100 + 160 * k / (n - 1) + random.uniform(-3, 3)
        M.append(K.mecha(a, z0 - random.uniform(0, 0.11), r * random.uniform(0.85, 1.15), onda=0.007, fase=k * 2.1, off=off, rx=0.17, ry=0.205, el=22, tip=0.06, fl=0.5, m=16))
for n, t1 in ((26, 0.98), (20, 0.7)):  # o alto: mechas puxadas da risca para os lados
    for k in range(n):
        a = (k + 0.5) / n * 360 - 180
        if lado(a) < 24:
            continue
        M.append(rod([K.at(K.pole.slerp(K.dir(a, low(a) - 4), 0.04 + (t1 - 0.04) * i / 8), 0.034 + 0.008 * math.sin(i / 8 * math.pi)) for i in range(9)], [0.0185 * lk(i / 8, [(0, 0.4), (0.3, 1), (0.8, 0.9), (1, 0.3)]) * H for i in range(9)], 6, flat=(K.fan, 0.42)))
o = b.add('hair', merge(*M), K.m['pelo'], region='body', subdiv=0, weight_fn=lambda p: {'hd': 1.0} if p.z > hc.z - 0.12 * H else {'hd': 0.5, 'chest': 0.5})
c0, c1 = lin('#121115'), lin('#302e33')
K.pinta(o, lambda p: c0.lerp(c1, max(0.0, min(1.0, 0.3 + 0.8 * n3((math.atan2(p.x, p.y - hc.y) * 9, p.z / H * 2.2, 0), 1.6)))), 1.2)

# ================================================================ a VENDA: da testa ao nariz na frente (em bico), por cima do cabelo dos lados e atrás
VA = [-math.pi + TAU * j / 96 for j in range(97)]
z_top = lambda a: lk(abs(a), [(0, 0.108), (0.7, 0.1), (1.5, 0.06), (3.2, 0.045)])
z_bot = lambda a: lk(abs(a), [(0, -0.062), (0.22, -0.044), (0.7, -0.034), (1.5, -0.012), (3.2, -0.02)])


def venda_pt(a, z, off=0.0):
    c, d = Vector((hc.x, hc.y, hc.z + z * H)), DA(a)
    q = outer(['head'], c, d, 0.0) or c + d * 0.13 * H
    r = (q - c).dot(d) / H + lk(abs(a), [(0, 0.012), (0.85, 0.014), (1.25, 0.03), (1.8, 0.05), (3.2, 0.062)])
    return c + d * (r + off) * H


VN = 9
gv = [[venda_pt(a, z_bot(a) + (z_top(a) - z_bot(a)) * i / VN, 0.0025 * math.sin(i * 2.1 + a * 3)) for a in VA] for i in range(VN + 1)]
for _ in range(2):  # pano esticado: não copia o nariz nem as órbitas
    for r_ in gv:
        rr = [math.hypot(q.x - hc.x, q.y - hc.y) for q in r_]
        for j in range(len(r_)):
            w = max(rr[j], (rr[j - 1 if j else -2] + rr[(j + 1) % 96]) / 2)
            r_[j] = Vector((hc.x, hc.y, r_[j].z)) + DA(VA[j]) * w
hdw = lambda p: {'hd': 1.0}
o = b.add('blindfold', shell_grid(gv, 0.006 * H), K.m['pano'], region='body', weight_fn=hdw, subdiv=0)
K.pinta(o, '#1b1a1c', 1.4, 0.12)
rad = lambda p: Vector((p.x - hc.x, p.y - hc.y, 0)).normalized()
ouro_espinhos('vendaOuroB', [q + rad(q) * 0.005 * H for q in gv[0]], rad, 1, hdw, r=0.0042, comp=0.017, passo=3)


def na_venda(a, t):
    i = t * VN
    j = (a + math.pi) / TAU * 96
    i0, j0 = min(VN - 1, int(i)), min(95, int(j))
    p = gv[i0][j0].lerp(gv[i0][j0 + 1], j - j0).lerp(gv[i0 + 1][j0].lerp(gv[i0 + 1][j0 + 1], j - j0), i - i0)
    return p + rad(p) * 0.0055 * H


sig = [rod([na_venda(-0.62 + 1.3 * k / 14, 0.06 + 0.6 * k / 14) for k in range(15)], 0.0042 * H, 5)]  # a diagonal
for ln in (((0.2, 0.86), (0.42, 0.9), (0.26, 0.66), (0.2, 0.86)), ((0.46, 0.82), (0.4, 0.68)), ((-0.5, 0.5), (-0.3, 0.68)), ((-0.46, 0.42), (-0.24, 0.6)), ((-0.4, 0.36), (-0.2, 0.52)), ((-0.1, 0.62), (0.1, 0.74))):  # os riscos
    sig.append(rod([na_venda(*ln[0])] + [na_venda(*q) for q in ln[1:]], [0.0024 * H] * len(ln), 4))
b.add('vendaSig', merge(*sig), gold, region='body', weight_fn=hdw, subdiv=0)
kb = venda_pt(math.pi, 0.012, 0.012)
Kn = Sculpt()
Kn.ell(kb, (0.026 * H, 0.016 * H, 0.022 * H))
for dx, ln in ((0.02, 0.18), (-0.024, 0.24)):
    Kn.chain([kb, kb + Vector((dx * H, 0.03 * H, -ln * 0.5 * H)), kb + Vector((dx * 1.6 * H, 0.05 * H, -ln * H))], [0.014 * H, 0.012 * H, 0.009 * H], step=0.45)
b.add('blindKnot', Kn.mesh(res=0.004, smooth=2, target=500), choker, region='body', weight_fn=hdw, subdiv=0)

b.export(OUT)
