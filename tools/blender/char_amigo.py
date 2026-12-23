"""
O AMIGO IMAGINÁRIO — public/models/amigo.glb   ("A Obra de Arte Perfeita", o chefe de O Segredo na Ilha)
REFEITO na v7.12 (dono, 2026-12-23: "você esqueceu de refazer o amigo imaginário"), olhando 8 artes da wiki: a miniatura
de O Segredo na Ilha (o PERFIL, daqui saíram as medidas), a arte do Devorador de Rostos na igreja (a FRENTE), as três
lineart, a miniatura dele morto (os braços e os tentáculos), a arte de Sobrevivendo ao Horror e a mãozinha.
O que as artes mostram e o modelo antigo não tinha:
  · UM PANO SÓ, esticado por cima dos espinhos da coluna como lona de tenda: picos arredondados com o pano caindo em
    catenária entre eles. Antes eram placas triangulares coladas num cone, com mangas de camisa.
  · a CABEÇA é o mesmo pano: um bulbo que avança em balanço e se abre PARA BAIXO, com um anel de carne dentro da borda.
  · a frente ABERTA de cima a baixo, preta por dentro, com carne em treliça; dois braços SECOS de garras finas.
  · a cauda de pano que arrasta e se solta em FITAS onduladas; TENTÁCULOS grossos, cinza-arroxeados, por baixo.
Elemento no jogo: TINTA (marrom). O jorro grosso até o chão é feito em código (def.inkStream).

COMO É FEITO: o jogo o mostra sempre curvado (clipe ai_idle: coluna 0,55 rad, cabeça +0,2). Aqui tudo é esculpido JÁ NESSA
POSE, com as medidas tiradas da miniatura (377 px = 1 H), e no fim cada vértice volta para a pose de repouso pela inversa da
mistura dos ossos (`repouso`). Assim a silhueta parada no jogo é a da arte.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import lib
from lib import *
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
import sculpt_lib
from sculpt_lib import Clay, rod, ridge, n3, vcol_material

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'amigo.glb'
random.seed(13)
b = Builder(width=1.04, bulk=0.96, height=1.3)
sk = b.sk
H = sk.h
V = lambda x, y, z: Vector((x * H, y * H, z * H))
# os braços nascem DENTRO do pano e pendem na frente, compridos e secos
for side, s_ in (('L', 1), ('R', -1)):
    for j, x, y, z in (('s', 0.14, 0.2, 1.42), ('e', 0.2, 0.02, 1.08), ('hand', 0.175, -0.02, 0.7), ('handTip', 0.17, -0.03, 0.58)):
        sk.j[j + side] = V(s_ * x, y, z)
_old = b.arm
_data = _old.data
bpy.data.objects.remove(_old, do_unlink=True)
bpy.data.armatures.remove(_data)
b.arm = lib.build_armature(sk)

# ---------------------------------------------------------------- a POSE (ai_idle) e a volta para o repouso
HIP = Matrix.Translation((0, 0, -0.06))
def giro(pivo, a):
    return Matrix.Translation(pivo) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation(-pivo)
M_HIPS = HIP
M_SP = M_HIPS @ giro(sk['sp'], 0.55)
M_HD = M_SP @ giro(sk['hd'], 0.2)
MX = {'hips': M_HIPS, 'sp': M_SP, 'chest': M_SP, 'neck': M_SP, 'hd': M_HD}


def pesos(p):
    """na POSE: quadril embaixo, coluna/peito no corpo, cabeça no bulbo (em H)"""
    y, z = p.y / H, p.z / H
    corpo = smoothstep(0.72, 1.22, z)
    # a cabeça é o que passou do pescoço, medido ao longo do eixo que avança
    cab = smoothstep(-0.26, -0.44, y) * smoothstep(1.3, 1.5, z)
    hd = cab * corpo
    r = corpo - hd
    peito = smoothstep(1.2, 1.4, z)
    return {'hips': 1 - corpo, 'sp': r * (1 - peito), 'chest': r * peito, 'hd': hd}


def rigido(osso):
    return lambda p: {osso: 1.0}


def repouso(p, w):
    m = Matrix(((0,) * 4,) * 4)
    for k, a in w.items():
        if a > 0:
            m = m + MX[k] * a
    return m.inverted() @ p


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])


mist = lambda a, c, t: a.lerp(c, max(0.0, min(1.0, t)))

pano_m = vcol_material('robe_amigo', 0.85)
carne_m = vcol_material('skin_amigo', 0.6)
tinta_m = material('ink_amigo', '#7a2a16', 0.25)

PANO, PANO_L, PANO_D = srgb('#4c3831'), srgb('#93796a'), srgb('#1f1310')
FUNDO = srgb('#0b0605')
CARNE, CARNE_L, CARNE_D = srgb('#6d5a50'), srgb('#a3907f'), srgb('#35231f')
TENT, TENT_L, TENT_D = srgb('#423c44'), srgb('#6f6771'), srgb('#231d23')


def peca(nome, part, mat, cor, w=pesos):
    """part na POSE → repouso, com pesos w(p) e cor(p), p na pose"""
    v, f, _ = part
    v = [Vector(q) for q in v]
    ws = [w(q) for q in v]
    rest = [repouso(q, a) for q, a in zip(v, ws)]
    kd = KDTree(len(v))
    for i, q in enumerate(rest):
        kd.insert(q, i)
    kd.balance()
    o = b.add(nome, ([tuple(q) for q in rest], f, None), mat, region='head', subdiv=0, weight_fn=lambda q: ws[kd.find(q)[1]])
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for x in o.data.vertices:
        c = cor(v[kd.find(x.co)[1]])
        ca.data[x.index].color = (c[0], c[1], c[2], 1)
    return o


# ---------------------------------------------------------------- o PANO (perfil da miniatura; y<0 = frente)
EIXO = [(-0.4, 1.74, 0.15), (-0.24, 1.7, 0.2), (-0.03, 1.56, 0.265), (0.05, 1.32, 0.275), (0.09, 1.06, 0.265), (0.13, 0.8, 0.275), (0.19, 0.55, 0.33), (0.27, 0.3, 0.42), (0.33, 0.1, 0.5)]
HC = V(0, -0.56, 1.74)  # o bulbo da cabeça
BOCA = V(0, -0.575, 1.53)  # a abertura, virada para o chão
# os ESPINHOS da crista (pontas) e os VALES entre eles
PONTAS = [(-0.29, 2.04), (-0.07, 2.24), (0.21, 2.19), (0.42, 2.04), (0.55, 1.82), (0.59, 1.54), (0.6, 1.23)]
VALES = [(-0.42, 1.92), (-0.2, 1.98), (0.06, 2.0), (0.27, 1.88), (0.4, 1.68), (0.44, 1.43), (0.45, 1.16), (0.47, 0.88)]
LADOS = [((0.2, -0.16, 1.72), (0.33, -0.2, 1.9)), ((0.22, 0.02, 1.62), (0.45, 0.02, 1.8)), ((0.24, 0.1, 1.4), (0.46, 0.17, 1.5)), ((0.24, 0.16, 1.14), (0.41, 0.26, 1.19))]
ESP = [V(0, y, z) for y, z in PONTAS] + [V(s * q[0], q[1], q[2]) for _, q in LADOS for s in (1, -1)]

C = Clay(k=0.09 * H)
C.chain([V(0, y, z) for y, z, r in EIXO], [r * H for y, z, r in EIXO])
C.ell(HC, (0.175 * H, 0.18 * H, 0.22 * H), k=0.1 * H)
C.chain([HC + V(0, 0.02, 0.12), HC + V(0, 0.05, 0.27)], [0.12 * H, 0.025 * H], k=0.07 * H)
C.ell(HC + V(0, -0.005, -0.13), (0.205 * H, 0.2 * H, 0.12 * H), k=0.06 * H)  # a borda do capuz alarga
for s in (1, -1):  # o pano desce largo dos ombros até o chão (a frente é um sino)
    C.chain([V(s * 0.1, -0.02, 1.55), V(s * 0.13, 0.04, 1.1), V(s * 0.17, 0.1, 0.7), V(s * 0.26, 0.16, 0.3), V(s * 0.34, 0.2, 0.08)], [0.2 * H, 0.2 * H, 0.21 * H, 0.24 * H, 0.26 * H], k=0.1 * H)
C.chain([V(0, 0.3, 0.34), V(0, 0.58, 0.16), V(0, 0.85, 0.04), V(0, 1.15, -0.02)], [0.34 * H, 0.24 * H, 0.17 * H, 0.08 * H], k=0.14 * H)  # a cauda


def pico(base, ponta):
    d = ponta - base
    C.chain([base, base + d * 0.4, base + d * 0.75, ponta], [0.115 * H, 0.06 * H, 0.03 * H, 0.017 * H], k=0.075 * H)
    C.chain([ponta - d.normalized() * 0.02 * H, ponta + d.normalized() * 0.1 * H], [0.019 * H, 0.004 * H], k=0.012 * H)



for i, (y, z) in enumerate(PONTAS):
    v0, v1 = VALES[i], VALES[i + 1]
    base = V(0, (v0[0] + v1[0]) / 2, (v0[1] + v1[1]) / 2)
    d = V(0, y, z) - base
    pico(base - d.normalized() * 0.1 * H, V(0, y, z))
# a membrana da crista: de ponta a ponta, afundando nos vales
mem = []
for i, (y, z) in enumerate(PONTAS):
    p0 = V(0, y, z)
    vb = V(0, *VALES[i])
    if i == 0:
        mem.append(vb)
    va = V(0, *VALES[i + 1])
    mem += [vb.lerp(p0, 0.3), vb.lerp(p0, 0.5), va.lerp(p0, 0.5), va.lerp(p0, 0.3), va]
C.chain(mem, [0.03 * H] * len(mem), k=0.05 * H)
C.chain([V(0, y * 0.72, z - 0.05) for y, z in VALES], [0.09 * H] * len(VALES), k=0.1 * H)
for a, q in LADOS:
    for s in (1, -1):
        pico(V(s * a[0] * 0.8, a[1], a[2]), V(s * q[0], q[1], q[2]))


def neg_chain(pts, rs, k):
    C.ops.append(('c', pts, rs, None, True, k))


C.ell(BOCA + V(0, 0, 0.03), (0.145 * H, 0.14 * H, 0.17 * H), neg=True, k=0.02 * H)  # o buraco do rosto
FENDA = ([V(0, -0.36, 1.42), V(0, -0.3, 1.18), V(0, -0.24, 0.85), V(0, -0.25, 0.5), V(0, -0.3, 0.05)], [0.03 * H, 0.08 * H, 0.16 * H, 0.22 * H, 0.3 * H])
neg_chain(*FENDA, 0.035 * H)
C.ell(V(0, 0.4, -0.5), (3 * H, 3 * H, 0.49 * H), neg=True, k=0.01 * H)  # rente ao chão


def dist_seg(p, pts, rs):
    m = 9e9
    for i in range(len(pts) - 1):
        v = pts[i + 1] - pts[i]
        t = max(0, min(1, (p - pts[i]).dot(v) / v.length_squared))
        m = min(m, (p - pts[i] - v * t).length - (rs[i] + (rs[i + 1] - rs[i]) * t))
    return m


def eixo_em(z):
    for (y0, z0, _), (y1, z1, _) in zip(EIXO[2:], EIXO[3:]):
        if z >= z1:
            return y0 + (y1 - y0) * max(0, min(1, (z0 - z) / (z0 - z1)))
    return EIXO[-1][0]


def prega(p):
    """−1..1: os VINCOS do pano. Perto de um espinho, raios saindo da ponta (lona puxada); longe, pregas que descem o corpo
    e abrem na cauda; na cabeça, fios verticais até a borda."""
    d, e = min(((p - q).length / H, k) for k, q in enumerate(ESP))
    q = ESP[e]
    r = p - q
    ang = math.atan2(r.x, -r.z) if abs(q.x) < 0.01 * H else math.atan2(r.y, -r.z)
    raios = ridge(ang * 3.2 + n3(p, 5 / H) * 1.1, 2) * 2 - 1
    z = p.z / H
    phi = math.atan2(p.x, -(p.y - eixo_em(z) * H))
    g = phi * 5.5 + z * 1.4 + n3(p, 2.2 / H) * 1.8
    desce = (0.68 * ridge(g, 1.6) + 0.32 * ridge(g * 2.3 + 1.7 + n3(p, 6 / H), 2)) * 2 - 1
    hc = p - HC
    gf = math.atan2(hc.x, -hc.y) * 5 + n3(p, 4 / H) * 2.2
    fios = (0.5 * ridge(gf, 2) + 0.5 * ridge(gf * 2.7 + 2, 2)) * 1.6 - 0.8
    kc = smoothstep(-0.34, -0.46, p.y / H) * smoothstep(1.35, 1.5, z)
    ke = smoothstep(0.42, 0.1, d) * (1 - kc)
    return raios * ke + fios * kc + desce * (1 - ke) * (1 - kc)


def dentro(p):  # 0 fora → 1 no fundo da fenda ou da boca
    f = dist_seg(p, *FENDA) / H
    bq = p - (BOCA + V(0, 0, 0.03))
    q = math.sqrt((bq.x / (0.145 * H)) ** 2 + (bq.y / (0.14 * H)) ** 2 + (bq.z / (0.17 * H)) ** 2)
    return max(smoothstep(0.022, 0.0, f), smoothstep(1.12, 1.0, q))


def disp(p):
    z = p.z / H
    amp = (0.021 + 0.014 * smoothstep(1.0, 0.2, z)) * (1 - 0.35 * smoothstep(-0.34, -0.46, p.y / H) * smoothstep(1.35, 1.5, z))
    amp *= smoothstep(0.02, 0.14, min((p - q).length / H for q in ESP))
    return amp * H * prega(p) * (1 - 0.7 * dentro(p)) + 0.004 * H * n3(p, 16 / H)


def cor_pano(p):
    k = prega(p)
    c = mist(mist(PANO_D, PANO, k * 1.1 + 0.6), PANO_L, (k - 0.15) * 0.7)
    d = min((p - q).length / H for q in ESP)
    c = mist(c, PANO_L, smoothstep(0.12, 0.0, d) * 0.45)  # as pontas gastas
    c = mist(c, srgb('#3f1a10'), (0.5 + 0.5 * n3(p, 2.4 / H)) * 0.35)  # manchas de tinta seca
    c = mist(c, PANO_D, smoothstep(0.35, 0.0, p.z / H) * 0.5)
    return mist(c, FUNDO, dentro(p))


manto = C.mesh(res=0.0115 * H, smooth=2, disp=disp, target=26000)
peca('manto', manto, pano_m, cor_pano)
from mathutils.bvhtree import BVHTree
BV = BVHTree.FromPolygons([Vector(q) for q in manto[0]], manto[1])

# ---------------------------------------------------------------- pano RASGADO: farrapos que pendem, a barra e as fitas
trapos = []


def trapo(p, comp, larg, normal, d=Vector((0, 0, -1)), onda=0.0, n=5):
    lado = d.cross(normal).normalized()
    pts = [p + d * comp * t + lado * math.sin(t * 5 + p.x * 40) * onda for t in [i / (n - 1) for i in range(n)]]
    trapos.append(rod(pts, [larg * (1 - 0.92 * (i / (n - 1)) ** 1.4) for i in range(n)], 6, flat=(lambda q: normal, 0.3)))


for i in range(26):  # a franja da borda do capuz, em volta da boca (mais comprida atrás)
    a = i / 26 * TAU
    o = Vector((math.sin(a), -math.cos(a), 0))
    tras = smoothstep(-0.2, 1.0, -math.cos(a) * -1)
    p = BOCA + Vector((o.x * 0.172 * H, o.y * 0.165 * H, 0.0)) + V(0, 0, 0.06)
    trapo(p, (random.uniform(0.05, 0.15) + 0.1 * tras) * H, random.uniform(0.018, 0.034) * H, o)
for i in range(9):  # por baixo do pescoço, descendo até a fenda (a miniatura)
    t = i / 15
    s = 1 if i % 2 else -1
    p = V(random.uniform(-0.12, 0.12), -0.4 + 0.12 * t, 1.6)
    p = (BV.ray_cast(V(p.x / H, p.y / H, 1.0), Vector((0, 0, 1)))[0] or p) + V(0, 0, 0.02)
    trapo(p, random.uniform(0.16, 0.36) * H, 0.026 * H, Vector((s * 0.5, -1, 0)).normalized(), Vector((0, -0.12, -1)).normalized(), 0.008 * H)
beira = [Vector(q) for q in manto[0] if q[1] < 0.05 * H and 0.12 * H < q[2] < 1.36 * H and 0.03 < dentro(Vector(q)) < 0.6]
random.shuffle(beira)
usados = []
for p in beira:  # as beiras da fenda, uma tira a cada palmo
    if len(usados) > 44 or any((p - q).length < 0.055 * H for q in usados):
        continue
    usados.append(p)
    s = 1 if p.x > 0 else -1
    larg = random.uniform(0.02, 0.042) * H
    comp = min(random.uniform(0.12, 0.34) * H, p.z * 0.9)
    trapo(p + V(0, 0, 0.02), comp, larg, Vector((-s * 0.35, -1, 0)).normalized(), Vector((-s * random.uniform(0.02, 0.2), -0.03, -1)).normalized(), 0.014 * H, 7)
FITAS = [  # as fitas onduladas soltas da cauda: base, rumo, comprimento
    ((0.0, 0.62, 0.42), (0.0, 1, 0.42), 0.62, 0.05), ((0.12, 0.5, 0.45), (0.2, 1, 0.3), 0.46, 0.036), ((-0.13, 0.55, 0.4), (-0.25, 1, 0.24), 0.52, 0.038),
    ((0.05, 0.85, 0.22), (0.12, 1, 0.2), 0.55, 0.045), ((-0.1, 0.8, 0.16), (-0.4, 1, 0.1), 0.5, 0.04), ((0.24, 0.6, 0.18), (0.65, 1, 0.08), 0.52, 0.042),
    ((-0.28, 0.45, 0.2), (-1, 0.8, 0.1), 0.44, 0.038), ((0.34, 0.32, 0.18), (1, 0.45, 0.12), 0.42, 0.038), ((-0.38, 0.22, 0.14), (-1, 0.15, 0.1), 0.36, 0.034), ((0.0, 1.05, 0.08), (0.05, 1, 0.06), 0.45, 0.05),
]
for i, (p0, d, comp, larg) in enumerate(FITAS):
    p0, d = V(*p0), Vector(d).normalized()
    cima = Vector((0, 0, 1))
    n = 15
    pts = []
    for k in range(n):
        t = k / (n - 1)
        q = p0 + d * comp * 1.25 * H * t + cima * math.sin(t * 9.5 + i * 1.9) * 0.05 * H * smoothstep(0, 0.45, t)
        q += d.cross(cima) * math.sin(t * 6 + i) * 0.035 * H * t
        q.z = max(q.z, 0.015 * H)
        pts.append(q)
    trapos.append(rod(pts, [1.7 * larg * H * (1 - t) ** 0.75 + 0.003 * H for t in [k / (n - 1) for k in range(n)]], 6, flat=(lambda q, s_=d.cross(cima).normalized(): s_, 0.35)))
for i in range(30):  # a barra em pontas pelo chão
    a = (i + 0.5) / 30 * TAU
    if abs(math.atan2(math.sin(a), math.cos(a))) < 0.6:
        continue
    o = Vector((math.sin(a), -math.cos(a), 0))
    base = V(0, 0.24, 0) + Vector((o.x * 0.52 * H, o.y * 0.42 * H, 0.05 * H))
    trapo(base, random.uniform(0.16, 0.34) * H, 0.05 * H, Vector((0, 0, 1)), (o + Vector((0, 0, -0.12))).normalized(), 0.03 * H, 7)


def cor_trapo(p):
    k = n3(p, 9 / H)
    return mist(mist(PANO_D, PANO, 0.55 + k), PANO_L, k * 0.4)


peca('trapos', merge(*trapos), pano_m, cor_trapo)

# ---------------------------------------------------------------- CARNE: o anel dentro do capuz, a treliça da fenda
carne = []
for i in range(17):  # lóbulos do anel da boca
    a = i / 17 * TAU
    o = Vector((math.sin(a), -math.cos(a), 0))
    p = BOCA + V(0, 0, 0.055) + Vector((o.x * 0.128 * H, o.y * 0.122 * H, 0))
    carne.append(rod([p + V(0, 0, 0.05), p, p + V(0, 0, -0.045), p + V(0, 0, -0.075) - o * 0.012 * H], [0.016 * H, 0.024 * H, 0.02 * H, 0.005 * H], 7))
for s in (1, -1):  # tendões que descem da garganta ao chão e se ramificam
    for x0, x1, x2, r in ((0.035, 0.08, 0.13, 0.017), (0.075, 0.15, 0.24, 0.02), (0.11, 0.2, 0.33, 0.016)):
        a, m, c = V(s * x0, -0.24, 1.3), V(s * x1, -0.1, 0.82), V(s * x2, -0.1, 0.1)
        pts = [a, a.lerp(m, 0.5) + V(s * 0.012, 0.01, 0), m, m.lerp(c, 0.33) + V(-s * 0.02, -0.02, 0), m.lerp(c, 0.66) + V(s * 0.02, 0, 0), c]
        carne.append(rod(pts, [r * H * q for q in (0.5, 0.9, 1.25, 0.9, 1.2, 1.7)], 7))
        for t in (0.25, 0.5, 0.75):  # os ramos que fecham a treliça
            p = m.lerp(c, t)
            carne.append(rod([p, p + V(-s * 0.035, -0.025, -0.05), p + V(-s * 0.06, 0.0, -0.13)], [0.011 * H, 0.009 * H, 0.011 * H], 5))


def cor_carne(p):
    k = n3(p, 13 / H) * 0.5 + ridge(p.z / H * 26, 2) * 0.25
    c = mist(mist(CARNE_D, CARNE, 0.45 + k), CARNE_L, k * 0.35)
    return mist(c, CARNE_D, smoothstep(0.6, 1.25, p.z / H) * smoothstep(-0.4, -0.3, p.y / H) * 0.5)


peca('carne', merge(*carne), carne_m, cor_carne)

# FIOS DE TINTA saindo do anel (o jorro grosso até o chão é do código)
fios = []
for i in range(11):
    a = i * 2.4
    r = 0.02 + 0.075 * ((i * 7) % 11) / 11
    p = BOCA + V(math.sin(a) * r, math.cos(a) * r, 0.05)
    ln = 0.24 + 0.36 * ((i * 5) % 11) / 11
    fios.append(rod([p, p + V(0, 0, -ln * 0.5), p + V(0, 0, -ln)], [0.013 * H, 0.008 * H, 0.002 * H], 6))
v, f, _ = merge(*fios)
b.add('tinta', ([tuple(repouso(Vector(q), {'hd': 1})) for q in v], f, None), tinta_m, region='head', subdiv=0)

# ---------------------------------------------------------------- TENTÁCULOS grossos, anelados, de baixo do pano
tents = []
TT = [  # ângulo (0 = frente), alcance, raio, altura de saída, enrola para
    (0.5, 0.5, 0.055, 0.3, 1), (-0.45, 0.56, 0.06, 0.26, -1), (1.05, 0.62, 0.066, 0.36, -1), (-1.0, 0.58, 0.062, 0.34, 1), (1.6, 0.66, 0.06, 0.3, 1),
    (-1.55, 0.7, 0.066, 0.32, -1), (2.15, 0.72, 0.058, 0.26, -1), (-2.1, 0.68, 0.056, 0.28, 1), (0.16, 0.42, 0.045, 0.2, -1), (-0.14, 0.36, 0.042, 0.18, 1)]
for i, (a, alc, r, z0, e) in enumerate(TT):
    o = Vector((math.sin(a), -math.cos(a), 0))
    lado = Vector((-o.y, o.x, 0)) * e
    c0 = V(0, 0.1, 0)
    n = 20
    pts = []
    for k in range(n):
        t = k / (n - 1)
        q = c0 + o * (0.16 + (alc + 0.3) * t ** 0.9) * H
        q.z = (z0 * (1 - smoothstep(0.0, 0.36, t)) + r * 0.95 * (1 - 0.7 * t)) * H
        q += lado * math.sin(t * 7.5 + i) * 0.11 * H * smoothstep(0.15, 0.5, t)
        c = smoothstep(0.72, 1.0, t)  # a ponta ergue e enrola
        q += V(0, 0, 0.16) * c + (-o * 0.09 + lado * 0.05) * H * c * c
        pts.append(q)
    rs = [r * 1.12 * H * (1 - 0.93 * (k / (n - 1)) ** 1.15) * (1 + 0.05 * (k % 2)) for k in range(n)]
    tents.append((pts, rs))
tparts = [rod(p, r, 9) for p, r in tents]
eixos = [q for p, r in tents for q in p]


def cor_tent(p):
    k = 0.5 + 0.5 * n3(p, 11 / H)
    anel = ridge((p.x + p.y * 0.7) / H * 34, 2)
    c = mist(mist(TENT_D, TENT, 0.35 + k * 0.6 + anel * 0.2), TENT_L, anel * 0.35 * k)
    return mist(c, srgb('#4a1d18'), smoothstep(0.06, 0.0, p.z / H) * 0.5)


peca('tentaculos', merge(*tparts), carne_m, cor_tent)

# ---------------------------------------------------------------- BRAÇOS secos (no repouso, direto nos ossos)
bracos = {}
for side, s in (('L', 1), ('R', -1)):
    S_, E_, D_ = sk['s' + side], sk['e' + side], sk['hand' + side]
    A = Clay(k=0.018 * H)
    A.chain([S_, S_.lerp(E_, 0.5), E_], [0.042 * H, 0.03 * H, 0.026 * H])
    A.ell(E_, 0.036 * H)
    nf = Vector((1, 0, 0))
    for q in (0.017, -0.017):  # o rádio e a ulna separados: a carne em treliça da arte
        A.chain([E_, E_.lerp(D_, 0.3) + nf * q * H * 1.3, E_.lerp(D_, 0.7) + nf * q * H, D_], [0.022 * H, 0.0165 * H, 0.014 * H, 0.02 * H], k=0.008 * H)
    A.chain([E_.lerp(D_, 0.38) + nf * 0.02 * H, E_.lerp(D_, 0.5) - nf * 0.02 * H], [0.008 * H, 0.008 * H], k=0.01 * H)
    palma = D_ + V(0, -0.004, -0.05)
    A.ell(palma, (0.052 * H, 0.026 * H, 0.062 * H))
    for k in range(5):  # dedos longos de nós saltados, garras curvas para a frente
        u = (k - 1.5) / 2.0
        if k == 4:
            p0, d = palma + V(-s * 0.035, -0.01, 0.02), Vector((-s * 0.75, -0.45, -1)).normalized()
            L = 0.19
        else:
            p0, d = palma + V(s * u * 0.043, 0, -0.05), Vector((s * u * 0.3, -0.12, -1)).normalized()
            L = 0.29 - 0.025 * abs(k - 1.5)
        p1 = p0 + d * L * 0.42 * H + V(0, -0.012, 0)
        p2 = p1 + (d + Vector((0, 0.22, 0))).normalized() * L * 0.34 * H
        p3 = p2 + (d + Vector((0, -0.35, 0))).normalized() * L * 0.5 * H
        A.chain([p0, p1, p2, p3], [0.017 * H, 0.0145 * H, 0.0115 * H, 0.002 * H], k=0.006 * H)
        A.ell(p1, 0.0195 * H, k=0.008 * H)
        A.ell(p2, 0.015 * H, k=0.006 * H)
    fibra = lambda p: 0.0035 * H * (ridge(math.atan2(p.x - D_.x, p.y - D_.y) * 4 + p.z / H * 7 + n3(p, 9 / H), 2) - 0.4)
    part = A.mesh(res=0.0062 * H, smooth=1, disp=fibra, target=4200)
    o = b.add('braco' + side, part, carne_m, region='head', subdiv=0, weight_fn=lambda p, sd=side: auto_weights(sk, p, 'arm' + sd))
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for x in o.data.vertices:
        p = x.co
        k = ridge(math.atan2(p.x - D_.x, p.y - D_.y) * 4 + p.z / H * 7 + n3(p, 9 / H), 2)
        c = mist(mist(CARNE_D, CARNE, 0.3 + k), CARNE_L, k * 0.7)
        c = mist(c, CARNE_D, smoothstep(E_.z, S_.z, p.z) * 0.6)
        c = mist(c, srgb('#1d1213'), smoothstep(D_.z - 0.26 * H, D_.z - 0.34 * H, p.z))  # as unhas escuras
        ca.data[x.index].color = (c[0], c[1], c[2], 1)
    # farrapos de pano presos no braço (não uma manga)
    fr = []
    for k in range(6):
        t = 0.12 + 0.15 * k
        a = k * 2.1
        n_ = Vector((math.sin(a), math.cos(a), 0))
        p = S_.lerp(E_, t) + n_ * 0.03 * H
        ln = (0.12 + 0.05 * (k % 3)) * H
        fr.append(rod([p + V(0, 0, 0.03), p + n_ * 0.018 * H - V(0, 0, 0.02), p + n_ * 0.02 * H - Vector((0, 0, ln))], [0.03 * H, 0.03 * H, 0.003 * H], 6, flat=(lambda q, m=n_: m, 0.25)))
    nm = 14  # a manga: um tubo de pano que nasce dentro do corpo e termina em pontas
    pv, pf = [], []
    eixo_ = [S_ + V(0, 0, 0.05), S_.lerp(E_, 0.12), S_.lerp(E_, 0.38), S_.lerp(E_, 0.66), S_.lerp(E_, 0.92)]
    for i_, (q_, r_) in enumerate(zip(eixo_, (0.03, 0.068, 0.066, 0.07, 0.082))):
        for j_ in range(nm):
            a_ = j_ / nm * TAU
            rr = r_ * (1 + 0.16 * math.cos(a_ * 5 + i_)) * H
            desc = (0.075 if j_ % 2 else -0.05) * H * (1 if i_ == 4 else 0) * (1 + 0.5 * math.sin(j_ * 2.3))
            pv.append(tuple(q_ + Vector((math.sin(a_) * rr, math.cos(a_) * rr, -desc))))
    for i_ in range(4):
        for j_ in range(nm):
            k_ = (j_ + 1) % nm
            pf.append((i_ * nm + j_, i_ * nm + k_, (i_ + 1) * nm + k_, (i_ + 1) * nm + j_))
    pf.append(tuple(range(nm)))
    fr.append((pv, pf, [(0, 0)] * len(pv)))
    o = b.add('farrapo' + side, merge(*fr), pano_m, region='head', subdiv=0, weight_fn=lambda p, sd=side: {'s' + sd: 1.0})
    ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for x in o.data.vertices:
        c = cor_trapo(x.co)
        ca.data[x.index].color = (c[0], c[1], c[2], 1)

b.export(OUT)
print('EXPORTADO', OUT, 'tris', sum(len(p.vertices) - 2 for o in b.parts if lib._alive(o) for p in o.data.polygons))
