"""
O ESTRANGEIRO — public/models/estrangeiro.glb
Referências: wiki "Estrangeiro" (a arte do Livro de Regras e a miniatura de Sinais do Outro Lado). A criatura de
Transmissão que abduz, apaga memórias e comanda: humanoide MAGRO de 2,5 m; o rosto é uma MÁSCARA cinza em forma de
cabeça humana, com dois grandes olhos VERDES acesos e uma divisão que a separa em duas; vários FIOS saem da máscara e
se ligam ao corpo. Capa enorme esverdeada dos ombros (quadrados, com grandes ombreiras por baixo) até o chão; no
torso, uma roupa metálica esverdeada com detalhes pretos e formas verdes acesas; da cintura para baixo, um manto que
cobre as pernas (ele parece flutuar); cordas verdes na cintura. Os braços são a única pele à mostra: longos, magros,
cinzentos, com braceletes verdes e CINCO GARRAS enormes em cada mão.
REFEITO em 2026-12-22 pelas três artes lado a lado (o Livro de Regras colorido, a lineart e a miniatura): a capa clara
FECHADA nos lados com os ombros em PONTA e pregas até a cauda no chão, o manto sem pés, os braços finos pendendo NA
FRENTE do manto pela abertura, os braceletes em gomos com linhas acesas, a mandíbula de DENTES compridos à mostra, as
cinco GEMAS redondas do peito e as cordas em diagonal na cintura.
Coordenadas do tronco ANTES da escala do Builder (x × k_tx, y × k_ty); espessuras em frações de H.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'estrangeiro.glb'
random.seed(7)
b = Builder(width=0.78, bulk=0.74, height=1.24)  # 2,5 m — o mais alto do jogo, e bem magro (as artes)
sk = b.sk
H = sk.h
hz = sk['hips'].z
# os BRAÇOS pendem NA FRENTE do manto, dentro da abertura da capa (as artes): ombro na borda da armadura e a mão um palmo
# à frente do manto, com o punho no meio da coxa e as garras passando do joelho
from lib import build_armature
for s_ in (1, -1):
    sd = 'L' if s_ > 0 else 'R'
    # e são COMPRIDOS: o punho desce até o meio da coxa e as garras passam dele (a miniatura)
    for j_, x_, zf, y_ in (('s', 0.235, 1.55, -0.05), ('e', 0.25, 1.19, -0.17), ('hand', 0.195, 0.86, -0.3), ('handTip', 0.19, 0.77, -0.32)):
        q_ = sk.j[j_ + sd]
        sk.j[j_ + sd] = Vector((s_ * x_, y_, zf * H))
bpy.data.objects.remove(b.arm)
b.arm = build_armature(sk)

skin = material('skin_estrangeiro', '#9a8f86', 0.7)  # as mãos cinza-rosadas (a arte do Livro de Regras)
armor = material('armor_estrangeiro', '#26352a', 0.4, metal=0.6)
green = material('cord_estrangeiro', '#5a7a34', 0.7)
dark = material('cable_estrangeiro', '#16181a', 0.6)
cape = material('cape_estrangeiro', '#7c7b5e', 0.9)  # a capa da miniatura é CLARA (cáqui-oliva), mais clara que o resto
cape_in = material('cape_estrangeiro_in', '#4a4c38', 0.9)
robe = material('robe_estrangeiro', '#353826', 0.9)
claw_m = material('claw_estrangeiro', '#b09a90', 0.5)
glow = material('eyeglow_estrangeiro', '#22e83a', 0.4, emission='#12d02a', strength=1.6)  # verde (forte demais virava amarelo)
leaf = material('leaf_estrangeiro', '#3f5a3a', 0.4, metal=0.5)  # as costelas de folha da couraça
gem = material('gem_estrangeiro', '#8fbf3a', 0.2, emission='#5f9a1e', strength=0.7)  # as cinco gemas redondas
rope_m = material('rope_estrangeiro', '#7d8a4a', 0.8)  # as cordas da cintura
sleeve = material('sleeve_estrangeiro', '#20261e', 0.9)
sash = material('sash_estrangeiro', '#3a4230', 0.9)  # a faixa de pano enrolada na cintura

M = {'skin': skin, 'face': material('face_estrangeiro', '#7c806c', 0.6), 'torso': armor, 'hand': skin}  # a cabeça base some atrás da máscara (mesma cor: nada branco vaza)


def lerp_table(tab, x):
    if x <= tab[0][0]:
        return tab[0][1:]
    for a, c in zip(tab, tab[1:]):
        if x <= c[0]:
            t = (x - a[0]) / (c[0] - a[0])
            return tuple(p + (q - p) * t for p, q in zip(a[1:], c[1:]))
    return tab[-1][1:]


def rod(pts, radii, seg=6, flat=None):
    pts = [Vector(p) for p in pts]
    verts, faces, uvs = [], [], []
    n = len(pts)
    prev = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if flat:
            nn = flat[0](p)
            nn = (nn - t * nn.dot(t)).normalized()
            side = t.cross(nn).normalized()
            up = nn
        else:
            side = (prev - t * prev.dot(t)) if prev is not None else t.orthogonal()
            side.normalize()
            prev = side
            up = t.cross(side)
        k = flat[1] if flat else 1.0
        for s in range(seg + 1):
            a = s / seg * TAU
            verts.append(tuple(p + side * math.cos(a) * radii[i] + up * math.sin(a) * radii[i] * k))
            uvs.append((s / seg, i / (n - 1)))
    row = seg + 1
    for i in range(n - 1):
        for s in range(seg):
            a = i * row + s
            faces.append((a, a + row, a + 1 + row, a + 1))
    for k_, flip in ((0, True), (n - 1, False)):
        c = len(verts)
        verts.append(tuple(pts[k_]))
        uvs.append((0.5, k_ / (n - 1)))
        for s in range(seg):
            faces.append((c, k_ * row + s + 1, k_ * row + s) if flip else (c, k_ * row + s, k_ * row + s + 1))
    return verts, faces, uvs


def grid(fn, nu, nv, flip=False):
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            verts.append(tuple(fn(i / nu, j / nv)))
            uvs.append((i / nu, 1 - j / nv))
    row = nu + 1
    for j in range(nv):
        for i in range(nu):
            a = j * row + i
            f = (a, a + 1, a + 1 + row, a + row)
            faces.append(tuple(reversed(f)) if flip else f)
    return verts, faces, uvs


def outward(p):
    v = Vector((p.x, p.y, 0))
    return v.normalized() if v.length > 1e-6 else Vector((0, 1, 0))


# ---------------------------------------------------------------- TRONCO magro e comprido (o corpo quase não aparece)
TT = [
    (-0.16, 0.15, 0.11, 0.115),
    (-0.04, 0.148, 0.108, 0.114),
    (0.08, 0.13, 0.098, 0.104),
    (0.2, 0.14, 0.104, 0.108),
    (0.32, 0.168, 0.12, 0.118),
    (0.42, 0.186, 0.124, 0.122),
    (0.5, 0.196, 0.12, 0.124),
    (0.56, 0.19, 0.11, 0.118),
    (0.6, 0.17, 0.098, 0.108),
    (0.64, 0.12, 0.08, 0.09),
    (0.675, 0.074, 0.062, 0.066),
    (0.7, 0.054, 0.05, 0.054),
]


def torso_pt(a, z, out=1.0, extra=0.0):
    w, f, bk = lerp_table(TT, z)
    c = math.cos(a)
    dep = f if c > 0 else bk
    return Vector((math.sin(a) * (w + extra) * out * H, -c * (dep + extra) * out * H, hz + z * H))


def est_torso(sk_, profile, seg=18, depth=0.62):
    rings = [(0, 0, hz + z * H, w * H, 1.0) for z, w, f, bk in TT]
    v, f, u = tube(rings, 32)
    out = []
    for x, y, z in v:
        w_, fd, bd = lerp_table(TT, (z - hz) / H)
        out.append((x, y * (fd if y < 0 else bd) * H, z))
    return out, f, u


lib.torso_part = est_torso
# a cabeça base fica pequena, escondida dentro da MÁSCARA esculpida abaixo
hc = b.body(M, [], arms=(), legs=False, head_r=(0.07, 0.085, 0.13), neck_r=0.042)

# ---------------------------------------------------------------- A MÁSCARA (rosto refeito pela miniatura de Sinais do
# Outro Lado): crânio ALTO de topo achatado, largo na testa, que afina num QUEIXO longo e pontudo; a TESTA pesada cai
# sobre os olhos fundos, inclinados e VERDES; um sulco desce do alto do crânio até a testa; abaixo dos olhos, RUGAS
# verticais até o queixo — sem boca. Seção de "caixa arredondada" (superelipse) no crânio, mais redonda no rosto.
HP = [  # (z relativo ao centro, meia-largura, meia-profundidade, expoente da seção) — em frações de H
    (0.236, 0.03, 0.04, 2.4),
    (0.23, 0.062, 0.085, 3.6),
    (0.212, 0.08, 0.108, 4.0),  # o topo reto e estreito, abrindo até a testa (as artes)
    (0.13, 0.1, 0.122, 3.4),
    (0.06, 0.11, 0.126, 3.0),
    (0.02, 0.102, 0.12, 2.6),
    (-0.04, 0.092, 0.112, 2.4),
    (-0.1, 0.078, 0.1, 2.2),
    (-0.16, 0.058, 0.084, 2.1),
    (-0.21, 0.034, 0.066, 2.0),
    (-0.245, 0.012, 0.04, 2.0),
    (-0.255, 0.0, 0.0, 2.0),
]
HP_UP = [(-q[0],) + q[1:] for q in HP]  # lerp_table quer o x crescendo
EYE_Z, EYE_X = -0.005, 0.044
mask_m = material('mask_estrangeiro', '#8b8c78', 0.6)  # cinza-esverdeado da miniatura


def spow(v, e):
    return math.copysign(abs(v) ** e, v)


def head_pt(a, z, out=0.0):
    """a = ângulo em volta (0 = frente, −y), z = altura relativa ao centro (frações de H); out empurra para fora."""
    w, d, n = lerp_table(HP_UP, -z)
    x = spow(math.sin(a), 2 / n) * (w + out)
    y = -spow(math.cos(a), 2 / n) * (d + out)
    front = max(0.0, math.cos(a))
    # TESTA pesada: um friso para a frente logo acima dos olhos
    y -= 0.016 * front ** 3 * math.exp(-((z - 0.045) / 0.022) ** 2)
    # OLHOS FUNDOS: as órbitas afundam
    for s in (1, -1):
        dx = x - s * EYE_X
        y += 0.02 * front * math.exp(-(dx / 0.03) ** 2 - ((z - EYE_Z) / 0.022) ** 2)
    # rosto mais chato embaixo dos olhos (as maçãs marcam os lados)
    if z < EYE_Z:
        y *= 1 - 0.1 * front ** 2 * min(1.0, (EYE_Z - z) / 0.06)
    return Vector((hc.x + x * H, hc.y + y * H, hc.z + z * H))


b.add('mask', grid(lambda u, v: head_pt((u - 0.5) * TAU + math.pi, HP[0][0] - (HP[0][0] - HP[-1][0]) * v), 40, 30), mask_m, region='head', subdiv=1)

# OLHOS: amendoados e inclinados (o canto de fora mais alto), acesos de verde, no fundo das órbitas
for s_ in (1, -1):
    c = head_pt(s_ * 0.42, EYE_Z) + Vector((0, -0.004 * H, 0))  # um pouco para fora do fundo da órbita: aparece aceso
    eye = ellipsoid(tuple(c), (0.032 * H, 0.013 * H, 0.016 * H), 12, 8)
    b.add(f'eye{s_}', xform(eye, lambda p, c=c, s_=s_: Vector((p.x, p.y, p.z + (p.x - c.x) * 0.5 * s_))), glow, region='head', subdiv=0)


def groove(pts):
    return rod(pts, [0.0026 * H] * len(pts), 4)  # fino e meio afundado: risco, não barra


lines = []
# o sulco do meio: do alto do crânio até a testa
lines.append(groove([head_pt(0.0, z, -0.0005) for z in (0.225, 0.2, 0.16, 0.12, 0.08, 0.06)]))
# os dois sulcos das têmporas, descendo pelos lados do crânio
for s in (1, -1):
    lines.append(groove([head_pt(s * a_, z, 0.002) for a_, z in ((0.5, 0.215), (0.62, 0.17), (0.72, 0.11), (0.78, 0.05))]))
# a borda de cima das órbitas (a testa pesada)
for s in (1, -1):
    lines.append(groove([head_pt(s * a_, EYE_Z + 0.03, 0.003) for a_ in (0.1, 0.25, 0.42, 0.6)]))
# o sulco segue da testa ao nariz achatado
lines.append(groove([head_pt(0.0, z, -0.0005) for z in (0.06, 0.03, 0.0, -0.05)]))
# rugas curtas da maçã do rosto, dos lados dos dentes
for s in (1, -1):
    for a_, t_, b_ in ((0.95, -0.03, -0.1), (1.15, -0.02, -0.12)):
        lines.append(groove([head_pt(s * a_, t_ + (b_ - t_) * t, 0.001) for t in (0.0, 0.5, 1.0)]))
b.add('mask_lines', merge(*lines), material('crease_estrangeiro', '#3e4236', 0.8), region='head', subdiv=0)

# A MANDÍBULA de DENTES à mostra (as três artes): do alto das maçãs até o queixo, uma faixa escura coberta de dentes
# verticais compridos, os de cima descendo e os de baixo subindo entre eles, maiores no meio
def mouth_z(a_, k):
    """k = 0 a gengiva de cima, 1 a de baixo: o sorriso sobe nos cantos"""
    c_ = (a_ / 0.85) ** 2
    return (-0.062 + 0.02 * c_) * (1 - k) + (-0.178 + 0.085 * c_) * k


b.add('mouth', grid(lambda u, v: head_pt((u - 0.5) * 1.7, mouth_z((u - 0.5) * 1.7, v), 0.0022), 18, 5), material('gum_estrangeiro', '#1c2018', 0.8), region='head', subdiv=0)
teeth = []
NT = 9
for k in range(NT):
    a_ = (k / (NT - 1) - 0.5) * 1.5
    fat = 0.0076 * (1 - 0.35 * abs(a_))
    z0, z1 = mouth_z(a_, -0.06), mouth_z(a_, 0.62)
    teeth.append(rod([head_pt(a_, z0, 0.002), head_pt(a_, (z0 + z1) / 2, 0.006), head_pt(a_ * 0.98, z1, 0.003)], [fat * H, fat * 0.85 * H, 0.001 * H], 5))
    if k < NT - 1:
        a2 = a_ + 0.75 / (NT - 1)
        z0, z1 = mouth_z(a2, 1.05), mouth_z(a2, 0.42)
        teeth.append(rod([head_pt(a2, z0, 0.002), head_pt(a2, (z0 + z1) / 2, 0.006), head_pt(a2, z1, 0.003)], [fat * H, fat * 0.8 * H, 0.001 * H], 5))
b.add('teeth', merge(*teeth), material('tooth_estrangeiro', '#a3a28a', 0.5), region='head', subdiv=0)

# FIOS verde-escuros que entram por ENCAIXES nas laterais e atrás da cabeça e caem até os ombros e as costas
cable_m = material('cable_estrangeiro_green', '#1e3a24', 0.5)
cables, ports = [], []
random.seed(9)
for i in range(26):
    s = 1 if i % 2 else -1
    row = i // 2
    a = s * (1.35 + (row % 7) * 0.24)  # dos lados para trás
    z = 0.12 - (row % 4) * 0.045
    root = head_pt(a, z, 0.0)
    outv = (root - Vector((hc.x, hc.y, root.z))).normalized()
    if row % 2 == 0:
        ports.append(rod([root - outv * 0.01 * H, root + outv * 0.012 * H], [0.01 * H, 0.009 * H], 6))
    # caem em arco e somem dentro da gola da capa, cada um num ponto
    a1 = a + random.uniform(-0.35, 0.35)
    rr = random.uniform(0.09, 0.2)
    end = Vector((math.sin(a1) * rr * H, -math.cos(a1) * rr * 0.75 * H, hz + (0.6 - random.uniform(0.0, 0.05)) * H))
    m1 = root + outv * random.uniform(0.03, 0.06) * H + Vector((0, 0, -0.03 * H))
    m2 = m1.lerp(end, 0.55) + outv * random.uniform(-0.01, 0.03) * H
    r0 = random.choice((0.0065, 0.005, 0.004)) * H
    bz = [root.lerp(m1, t).lerp(m1.lerp(m2, t), t).lerp(m1.lerp(m2, t).lerp(m2.lerp(end, t), t), t) for t in (j / 7 for j in range(8))]
    cables.append(rod(bz, [r0 * (1 - 0.2 * j / 7) for j in range(8)], 5))


def cable_weights(p):
    w = smoothstep(hc.z - 0.3 * H, hc.z, p.z)
    return {'hd': w, 'chest': 1 - w}


b.add('cable_ports', merge(*ports), dark, region='head', subdiv=0)
b.add('cables', merge(*cables), cable_m, region='torso', weight_fn=cable_weights, subdiv=0)

# ---------------------------------------------------------------- BRAÇOS longos e magros de pele cinzenta, braceletes
# verdes e CINCO GARRAS enormes em cada mão
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    # a MANGA escura até o cotovelo, o antebraço fino, e o BRACELETE em gomos com as linhas acesas entre eles
    up = [(q.x, q.y, q.z, r, r) for q, r in ((s.lerp(e, t), 0.052 - 0.01 * t) for t in (0.0, 0.5, 1.0))]
    b.add('arm' + side, tube(up, 12), sleeve, region='arm' + side, subdiv=0)
    lo = [(q.x, q.y, q.z, r, r) for q, r in ((e.lerp(h, t), 0.04 - 0.01 * t) for t in (0.0, 0.5, 0.98))]
    b.add('fore' + side, tube(lo, 12), sleeve, region='e' + side, subdiv=0)
    bands = [tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.105), 0.052 - 0.012 * t, 0.046 - 0.012 * t, n=1), 12) for t in (0.36, 0.48, 0.6, 0.72, 0.84)]
    b.add('bracer' + side, merge(*bands), green, region='e' + side, subdiv=0)
    glows = [tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.016), 0.05 - 0.012 * t, 0.05 - 0.012 * t, n=1), 12) for t in (0.465, 0.585, 0.705, 0.825)]
    b.add('bracer_glow' + side, merge(*glows), gem, region='e' + side, subdiv=0)
    b.add('hand' + side, hand_part(sk, side, 0.05), skin, region='e' + side)
    ax = (h - e).normalized()
    claws = []
    fwd = Vector((0, -1, 0))
    for k in range(5):  # quatro dedos ossudos em leque e o polegar para dentro; a ponta de cada garra volta para a palma
        f = (k - 2) / 2
        fan = Vector((sx * f * 0.05 * H, -abs(f) * 0.01 * H, 0))
        base = h + ax * 0.05 * H + fan * 0.45
        L = 1 - 0.18 * abs(f)
        kn = base + ax * 0.085 * H * L + fan * 0.6 + fwd * 0.016 * H
        mid = kn + ax * 0.075 * H * L + fan * 0.45
        tip = mid + ax * 0.095 * H * L + fan * 0.1 - fwd * 0.03 * H
        claws.append(rod([base, kn, mid], [0.0095 * H, 0.0105 * H, 0.0075 * H], 6))
        claws.append(rod([mid, mid.lerp(tip, 0.5) + fwd * 0.008 * H, tip], [0.0078 * H, 0.005 * H, 0.0006 * H], 5))
    b.add('claws' + side, merge(*claws), claw_m, region='e' + side, subdiv=0)

# ---------------------------------------------------------------- ARMADURA do torso: metal esverdeado com detalhes
# pretos, formas verdes acesas no peito e as tiras pretas cruzadas no alto
b.add('armor', grid(lambda u, v: torso_pt((u - 0.5) * TAU, 0.66 - v * 0.6, 1.0, 0.012), 32, 8), armor, region='torso', subdiv=0)
# as COSTELAS DE FOLHA da couraça (a lineart): pares de lâminas curvas que saem do meio do peito e abrem para cima e
# para os lados, e as CINCO GEMAS redondas (uma no alto, duas e duas)
ribs = []
for sx in (1, -1):
    for z0, a1, z1, w_ in ((0.2, 0.62, 0.42, 0.011), (0.27, 0.6, 0.5, 0.012), (0.34, 0.5, 0.55, 0.011), (0.1, 0.75, 0.3, 0.01), (0.04, 0.85, 0.2, 0.009)):
        pts = []
        for k in range(8):
            t = k / 7
            pts.append(torso_pt(sx * (0.02 + a1 * t ** 1.5), z0 + (z1 - z0) * t ** 0.75, 1.0, 0.018))
        ribs.append(rod(pts, [w_ * H * math.sin(math.pi * (0.12 + 0.8 * k / 7)) for k in range(8)], 6, flat=(outward, 0.5)))
b.add('chest_leaves', merge(*ribs), leaf, region='torso', subdiv=0)
b.add('chest_veins', rod([torso_pt(0, z, 1.0, 0.02) for z in (0.5, 0.4, 0.3, 0.2, 0.08)], [0.004 * H] * 5, 4), dark, region='torso', subdiv=0)
gems, rims = [], []
for a_, z in ((0.0, 0.5), (0.36, 0.455), (-0.36, 0.455), (0.5, 0.345), (-0.5, 0.345)):
    p = torso_pt(a_, z, 1.0, 0.022)
    n_ = outward(p)
    gems.append(ellipsoid(tuple(p + n_ * 0.004 * H), (0.017 * H, 0.012 * H, 0.021 * H), 12, 8))
    side_ = Vector((-n_.y, n_.x, 0))
    rims.append(rod([p + side_ * math.cos(t / 14 * TAU) * 0.019 * H + Vector((0, 0, math.sin(t / 14 * TAU) * 0.023 * H)) for t in range(15)], [0.0042 * H] * 15, 4))
b.add('gems', merge(*gems), gem, region='torso', subdiv=0)
b.add('gem_rims', merge(*rims), dark, region='torso', subdiv=0)
# as tiras cruzadas no pescoço
b.add('neck_straps', merge(*[rod([torso_pt(-sx * 0.55, 0.655, 1.0, 0.03), torso_pt(-sx * 0.1, 0.6, 1.0, 0.026), torso_pt(sx * 0.4, 0.54, 1.0, 0.022)], [0.01 * H] * 3, 6, flat=(outward, 0.4)) for sx in (1, -1)]), dark, region='torso', subdiv=0)
# as CORDAS da cintura: três voltas soltas, cada uma caindo em diagonal (as artes)
belts = []
for z_, tilt, sag in ((0.12, 0.05, 0.02), (0.07, -0.07, 0.03), (0.03, 0.09, 0.03)):
    belts.append(rod([torso_pt((k / 28 - 0.5) * TAU, z_ + tilt * math.sin((k / 28 - 0.5) * TAU) - sag * math.cos((k / 28 - 0.5) * TAU), 1.0, 0.034) for k in range(29)], [0.0095 * H] * 29, 6))
b.add('belt', merge(*belts), rope_m, region='torso', subdiv=0)

# ---------------------------------------------------------------- MANTO longo da cintura até o chão (cobre as pernas:
# ele parece FLUTUAR) e a CAPA enorme dos ombros quadrados até o chão, aberta na frente
def robe_pt(u, v, out=1.0):
    a = (u - 0.5) * TAU + math.pi
    z = 0.06 - v * (hz / H + 0.055)  # até o CHÃO: nenhum pé aparece (as artes)
    p = torso_pt(a, max(z, -0.16), 1.0, 0.02 + max(0.0, -z) * 0.03)
    p.z = hz + z * H
    if z < -0.16:
        k = (-0.16 - z)
        p.x *= 1 + k * 0.3 + 1.6 * max(0.0, k - 0.45) ** 2
        p.y *= 1 + k * 0.35 + 1.6 * max(0.0, k - 0.45) ** 2
    pl = math.sin(a * 13) * 0.6 + math.sin(a * 29 + 1) * 0.4  # pregas fundas e estreitas
    k = 1 + pl * 0.09 * smoothstep(0.02, 0.5, v)
    return Vector((p.x * out * k, p.y * out * k, p.z))


def robe_weights(p):
    side = 'L' if p.x > 0 else 'R'
    w_leg = smoothstep(hz - 0.1 * H, hz - 0.7 * H, p.z) * 0.25
    return {'hips': 1 - w_leg, 'l' + side: w_leg}


b.add('robe', grid(robe_pt, 72, 14), robe, region='torso', weight_fn=robe_weights, subdiv=0)
# A CAPA: fecha os lados e as costas e abre só na frente, na largura do torso; do pescoço ela sai quase reta até os
# OMBROS EM PONTA (os cantos sobem à altura do queixo), e dali cai em pregas até a cauda que se espalha no chão.
# Coordenadas FINAIS (÷ k_tx, k_ty no fim: o Builder escala o tronco).
GAP_A = 0.66  # meia abertura na frente (rad)
CAPE_TAB = [  # (z acima do quadril, meia-largura, meia-profundidade, expoente da seção), em frações de H
    (0.585, 0.345, 0.15, 3.4),
    (0.5, 0.325, 0.165, 3.2),
    (0.3, 0.29, 0.185, 3.0),
    (0.0, 0.28, 0.21, 2.8),
    (-0.3, 0.315, 0.235, 2.5),
    (-0.6, 0.4, 0.29, 2.3),
    (-0.75, 0.49, 0.36, 2.2),
    (-0.85, 0.61, 0.45, 2.1),
    (-0.925, 0.78, 0.58, 2.0),
]
CAPE_UP = [(-q[0],) + q[1:] for q in CAPE_TAB]
FLOOR = -hz / H + 0.008


def cape_ring(a, z):
    w, d, n = lerp_table(CAPE_UP, -z)
    return spow(math.sin(a), 2 / n) * w * H, -spow(math.cos(a), 2 / n) * d * H


def cape_pt(u, v, out=1.0):
    a = GAP_A + u * (TAU - 2 * GAP_A)  # 0 = frente; dá a volta pelas costas
    tip = abs(math.sin(a)) ** 5
    x1, y1 = cape_ring(a, 0.585)
    rim_z = 0.56 + 0.15 * tip
    x1 *= 1 + 0.13 * tip
    if v < 0.16:  # o alto do ombro: do pescoço à ponta, côncavo
        t = v / 0.16
        nx, ny = math.sin(a) * 0.075 * H, -math.cos(a) * (0.085 if math.cos(a) < 0 else 0.062) * H
        x, y = nx + (x1 - nx) * t, ny + (y1 - ny) * t
        z = 0.665 + (0.575 - 0.665) * math.sin(t * math.pi * 0.5) + (rim_z - 0.575) * t ** 3
    else:
        t = (v - 0.16) / 0.84
        z = rim_z + (FLOOR - rim_z) * t
        x, y = cape_ring(a, max(z, CAPE_TAB[-1][0]) if z < 0.585 else 0.585)
        k = max(0.0, 1 - t / 0.12)
        x *= 1 + 0.13 * tip * k
        # PREGAS verticais fundas (as artes), que nascem no ombro e abrem até o chão
        pl = math.sin(a * 17 + 0.6 * math.sin(a * 3)) * 0.65 + math.sin(a * 31 + 2) * 0.35
        amp = (0.03 + 0.06 * t) * smoothstep(0.0, 0.2, t) * (1 - 0.0 * tip)
        x *= 1 + pl * amp
        y *= 1 + pl * amp
        if t > 0.93:  # a barra ondula deitada no chão
            z += 0.012 * (1 + pl) * (1 - (t - 0.93) / 0.07)
    return Vector((x * out / b.k_tx, y * out / b.k_ty, hz + z * H + (out - 1) * 0.6 * H * (v < 0.16)))


def cape_weights(p):
    side = 'L' if p.x > 0 else 'R'
    w_leg = smoothstep(hz - 0.1 * H, hz - 0.7 * H, p.z) * 0.25
    w_hip = smoothstep(hz + 0.3 * H, hz - 0.05 * H, p.z) * (1 - w_leg)
    return {'chest': max(0.0, 1 - w_leg - w_hip), 'hips': w_hip, 'l' + side: w_leg}


b.add('cape', grid(lambda u, v: cape_pt(u, v), 84, 20), cape, region='torso', weight_fn=cape_weights, subdiv=0)
b.add('cape_in', grid(lambda u, v: cape_pt(u, v, 0.975), 84, 20, flip=True), cape_in, region='torso', weight_fn=cape_weights, subdiv=0)
# as SOMBRAS das pregas: no sombreado do jogo (dois tons) o relevo some de frente, então cada vale fundo leva um fio
# escuro que nasce no ombro, engrossa no meio e morre antes da barra (o traço da arte)
folds, rfolds = [], []
prev_a = None
N_ = 720
val = lambda a: math.sin(a * 17 + 0.6 * math.sin(a * 3)) * 0.65 + math.sin(a * 31 + 2) * 0.35
for k in range(1, N_ - 1):
    a = GAP_A + (TAU - 2 * GAP_A) * k / N_
    da = TAU / N_
    if val(a) < val(a - da) and val(a) < val(a + da) and val(a) < -0.35 and (prev_a is None or a - prev_a > 0.2):
        prev_a = a
        u = k / N_
        t0, t1 = random.uniform(0.2, 0.36), random.uniform(0.78, 0.97)
        pts = [cape_pt(u, t0 + (t1 - t0) * j / 9, 1.004) for j in range(10)]
        folds.append(rod(pts, [0.0085 * H * math.sin(math.pi * (0.08 + 0.86 * j / 9)) for j in range(10)], 4))
b.add('cape_folds', merge(*folds), cape_in, region='torso', weight_fn=cape_weights, subdiv=0)
for k in range(13):
    u = (k + 0.5) / 13
    rfolds.append(rod([robe_pt(u, 0.12 + 0.8 * j / 7, 1.004) for j in range(8)], [0.007 * H * math.sin(math.pi * (0.08 + 0.86 * j / 7)) for j in range(8)], 4))
b.add('robe_folds', merge(*rfolds), dark, region='torso', weight_fn=robe_weights, subdiv=0)

# ACABAMENTO (sculpt_lib): os amassados leves do pano (as pregas já vêm da forma)
import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['cape_estrangeiro', 'cape_estrangeiro_in', 'robe_estrangeiro', 'sash_estrangeiro'], H)
b.export(OUT)
