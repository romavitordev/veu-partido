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
REFEITO DE NOVO em 2026-12-23 (dono: "não está fiel às referências"), medindo a arte do Livro de Regras: a cabeça tinha o
DOBRO do tamanho (na arte ela é ~1/7 da altura) e era um cilindro. Agora é uma cunha larga na testa, de topo em quina, com
o sulco no meio, a testa em V e a metade de baixo toda em rugas verticais; as mãos têm a palma comprida e ossuda e dedos
finos em leque; a couraça é de lâminas sobrepostas com as gemas encaixadas; pele, pano e máscara com cor por vértice
(verde-oliva escuro com veios, sem neon).
Coordenadas do tronco ANTES da escala do Builder (x × k_tx, y × k_ty); espessuras em frações de H.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'estrangeiro.glb'
random.seed(7)
b = Builder(width=0.78, bulk=0.74, height=1.34)  # 2,5 m — o mais alto do jogo, e bem magro (as artes)
sk = b.sk
H = sk.h
hz = sk['hips'].z
# os BRAÇOS pendem NA FRENTE do manto, dentro da abertura da capa (as artes): ombro na borda da armadura e a mão um palmo
# à frente do manto, com o punho no meio da coxa e as garras passando do joelho
from lib import build_armature
for s_ in (1, -1):
    sd = 'L' if s_ > 0 else 'R'
    # e são COMPRIDOS: o punho desce até o meio da coxa e as garras passam dele (a miniatura)
    for j_, x_, zf, y_ in (('s', 0.215, 1.53, -0.05), ('e', 0.225, 1.15, -0.17), ('hand', 0.165, 0.8, -0.31), ('handTip', 0.16, 0.7, -0.33)):
        q_ = sk.j[j_ + sd]
        sk.j[j_ + sd] = Vector((s_ * x_, y_, zf * H))
bpy.data.objects.remove(b.arm)
b.arm = build_armature(sk)

import sculpt_lib
from sculpt_lib import Clay, vcol_material, paint, ridge, n3

skin = vcol_material('skin_estrangeiro', 0.75)  # a pele cinzenta dos braços e das mãos (dedos mais escuros)
armor = material('armor_estrangeiro', '#182a20', 0.4, metal=0.5)
green = material('cord_estrangeiro', '#33471c', 0.6)  # o couro verde-escuro dos braceletes
dark = material('cable_estrangeiro', '#121614', 0.6)
cape = vcol_material('cape_estrangeiro', 0.9)
cape_in = material('cape_estrangeiro_in', '#23281b', 0.95)
robe = vcol_material('robe_estrangeiro', 0.9)
claw_m = material('claw_estrangeiro', '#4a3a34', 0.5)
glow = material('eyeglow_estrangeiro', '#22e83a', 0.4, emission='#12d02a', strength=1.6)  # verde (forte demais virava amarelo)
leaf = material('leaf_estrangeiro', '#27483a', 0.4, metal=0.5)  # as lâminas verde-azuladas da couraça
leaf2 = material('leaf2_estrangeiro', '#4b4627', 0.45, metal=0.5)  # as lâminas de bronze velho
gem = material('gem_estrangeiro', '#6f9e24', 0.2, emission='#4d8a10', strength=0.45)  # as cinco gemas ovais
line_m = material('gemline_estrangeiro', '#b6cf5a', 0.4)  # os fios claros dos braceletes e o brilho das gemas
rope_m = material('rope_estrangeiro', '#76823f', 0.8)  # as cordas da cintura

C = {k: Vector(hex_rgb(v)) for k, v in {
    'bone': '#9a9c78', 'boneD': '#525a3e', 'pit': '#20261b', 'skin': '#8b876c', 'skinD': '#55533f', 'finger': '#5a4636',
    'cape': '#62664a', 'capeD': '#2f3423', 'capeHi': '#7d8060', 'robe': '#393924', 'robeD': '#17190f',
}.items()}
M = {'skin': skin, 'face': skin, 'torso': armor, 'hand': skin}


def clamp01(x):
    return max(0.0, min(1.0, x))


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
    (0.6, 0.155, 0.095, 0.104),
    (0.64, 0.088, 0.07, 0.078),
    (0.675, 0.06, 0.055, 0.058),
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
hc = b.body(M, [], arms=(), legs=False, head=False, neck_r=0.04)  # a cabeça inteira é a máscara abaixo

# ---------------------------------------------------------------- A MÁSCARA (as três artes): uma CUNHA — larga na testa, o
# topo em quina com o sulco no meio, descendo reta até as maçãs e fechando num queixo estreito. A testa cai em V sobre os
# olhos inclinados; dali para baixo é tudo ruga vertical, com a boca de dentes que se encaixam.
# t = 0 no queixo, 1 no alto; medidas em frações de H (o queixo fica na mesma altura de antes, dentro da gola)
CHIN, TALL = -0.225, 0.335
HP_T = [  # (t, meia-largura, meia-profundidade, expoente da seção)
    (0.0, 0.0, 0.0, 2.0),
    (0.015, 0.02, 0.05, 2.2),
    (0.08, 0.034, 0.076, 2.6),
    (0.2, 0.054, 0.09, 2.8),
    (0.34, 0.074, 0.098, 2.8),
    (0.47, 0.087, 0.106, 2.8),
    (0.56, 0.086, 0.108, 3.0),
    (0.64, 0.096, 0.113, 3.4),
    (0.86, 0.093, 0.1, 5.0),
    (0.95, 0.088, 0.088, 6.0),
    (0.985, 0.074, 0.072, 5.0),
    (1.0, 0.0, 0.0, 4.0),
]
EYE_T, EYE_X = 0.545, 0.042
mask_m = vcol_material('mask_estrangeiro', 0.65)


def spow(v, e):
    return math.copysign(abs(v) ** e, v)


def wrinkle(a, t):
    """as rugas verticais da metade de baixo: 1 na crista, 0 no sulco; e o quanto elas valem ali"""
    k = smoothstep(0.03, 0.12, t) * (1 - smoothstep(0.46, 0.54, t)) * (1 if abs(a) < 1.5 else max(0.0, 1 - (abs(a) - 1.5) * 3))
    return ridge(a * 17 + 0.7 * math.sin(t * 13), 1), k


def head_pt(a, t, out=0.0):
    """a = ângulo em volta (0 = frente, −y), t = altura (0 queixo … 1 alto); out empurra para fora (frações de H)."""
    w, d, n = lerp_table(HP_T, t)
    x = spow(math.sin(a), 2 / n) * (w + out)
    y = -spow(math.cos(a), 2 / n) * (d + out)
    front = max(0.0, math.cos(a))
    rr, k = wrinkle(a, t)
    y -= (rr - 0.6) * 0.012 * k * front
    x += math.copysign((rr - 0.6) * 0.006 * k, x) * (1 - front)
    # a TESTA em V: o friso desce do canto de fora até o alto do nariz e joga sombra nos olhos
    brow = EYE_T + 0.03 + abs(x) * 1.25
    y -= 0.03 * front ** 2 * math.exp(-((t - brow) / 0.045) ** 2) * smoothstep(0.1, 0.075, abs(x))
    # as ÓRBITAS fundas e o vão do nariz (dois furos rasos)
    for s_ in (1, -1):
        y += 0.024 * front * math.exp(-((x - s_ * EYE_X) / 0.027) ** 2 - ((t - EYE_T) / 0.05) ** 2)
    # o osso do nariz desce fino entre os olhos
    y -= 0.012 * front * math.exp(-(x / 0.014) ** 2 - ((t - 0.52) / 0.09) ** 2)
    # o SULCO do meio parte o crânio em dois, da testa até a nuca; as metades sobem em quina para ele
    if t > 0.5:
        y += 0.011 * front * math.exp(-(x / 0.0065) ** 2) * smoothstep(0.5, 0.58, t)
    z = CHIN + t * TALL
    z += 0.034 * smoothstep(0.7, 1.0, t) * max(0.0, 1 - abs(x) / 0.09) - 0.012 * smoothstep(0.85, 1.0, t) * math.exp(-(x / 0.008) ** 2)
    return Vector((hc.x + x * H, hc.y + y * H, hc.z + z * H))


NA, NT_ = 136, 64
mv, mf, mu = grid(lambda u, v: head_pt((u - 0.5) * TAU + math.pi, 1 - v), NA, NT_)
mask = b.add('mask', (mv, mf, mu), mask_m, region='head', subdiv=0)


def mask_color(p):
    x, y, t = (p.x - hc.x) / H, (p.y - hc.y) / H, ((p.z - hc.z) / H - CHIN) / TALL
    a = math.atan2(x, -y)
    front = clamp01(math.cos(a) * 1.4)
    rr, k = wrinkle(a, t)
    c = C['boneD'].lerp(C['bone'], clamp01(0.72 + n3((x * 30, y * 30, t * 4), 1) * 0.5) * (0.55 + 0.45 * front))
    c = c.lerp(C['pit'], (1 - rr) * k * 0.9)
    # sombra das órbitas e debaixo da testa
    e = max(math.exp(-((x - s_ * EYE_X) / 0.03) ** 2 - ((t - EYE_T - 0.01) / 0.06) ** 2) for s_ in (1, -1)) * (1 if y < 0 else 0)
    c = c.lerp(C['pit'], clamp01(e * 1.5))
    if t > 0.6 and y < 0.03:  # os riscos das placas: o sulco do meio e um arco em cada têmpora
        c = c.lerp(C['pit'], math.exp(-(x / 0.0055) ** 2) * 0.95)
        arc = 0.05 + 0.022 * math.sin((t - 0.55) * 5)
        c = c.lerp(C['boneD'], math.exp(-((abs(x) - arc) / 0.0045) ** 2) * 0.9)
    return c


paint(mask, mask_color)

# OLHOS: duas fendas inclinadas (o canto de fora mais alto), acesas no fundo das órbitas
for s_ in (1, -1):
    c = head_pt(s_ * 0.4, EYE_T) + Vector((0, -0.003 * H, 0))
    eye = ellipsoid(tuple(c), (0.03 * H, 0.009 * H, 0.0105 * H), 14, 8)
    b.add(f'eye{s_}', xform(eye, lambda p, c=c, s_=s_: Vector((p.x, p.y + abs(p.x - c.x) * 0.25, p.z + (p.x - c.x) * 0.5 * s_))), glow, region='head', subdiv=0)


# A BOCA: um rasgo escuro em zigue-zague que sobe nos cantos, com os dentes de cima e de baixo se encaixando
def mouth_t(a_, k):
    c_ = (abs(a_) / 0.95) ** 1.8
    return (0.235 + 0.12 * c_) * (1 - k) + (0.14 + 0.18 * c_) * k


b.add('mouth', grid(lambda u, v: head_pt((u - 0.5) * 1.9, mouth_t((u - 0.5) * 1.9, v), 0.004), 26, 4), material('gum_estrangeiro', '#12150e', 0.8), region='head', subdiv=0)
teeth = []
NT = 11
for k in range(NT):
    a_ = (k / (NT - 1) - 0.5) * 1.75
    fat = 0.0066 * (1 - 0.35 * abs(a_))
    z0, z1 = mouth_t(a_, -0.35), mouth_t(a_, 0.8)
    teeth.append(rod([head_pt(a_, z0, 0.002), head_pt(a_, (z0 + z1) / 2, 0.007), head_pt(a_ * 0.99, z1, 0.004)], [fat * H, fat * 0.8 * H, 0.0008 * H], 5))
    if k < NT - 1:
        a2 = a_ + 0.875 / (NT - 1)
        z0, z1 = mouth_t(a2, 1.35), mouth_t(a2, 0.25)
        teeth.append(rod([head_pt(a2, z0, 0.002), head_pt(a2, (z0 + z1) / 2, 0.007), head_pt(a2, z1, 0.004)], [fat * H, fat * 0.75 * H, 0.0008 * H], 5))
b.add('teeth', merge(*teeth), material('tooth_estrangeiro', '#b0ae90', 0.5), region='head', subdiv=0)

# FIOS verde-escuros que entram por ENCAIXES nas laterais e atrás da cabeça e caem até os ombros e as costas
cable_m = material('cable_estrangeiro_green', '#1e3a24', 0.5)
cables, ports = [], []
random.seed(9)
for i in range(26):
    s = 1 if i % 2 else -1
    row = i // 2
    a = s * (1.35 + (row % 7) * 0.24)  # dos lados para trás
    z = 0.62 - (row % 4) * 0.12
    root = head_pt(a, z, 0.0)
    outv = (root - Vector((hc.x, hc.y, root.z))).normalized()
    if row % 2 == 0:
        ports.append(rod([root - outv * 0.01 * H, root + outv * 0.012 * H], [0.01 * H, 0.009 * H], 6))
    # caem em arco e somem dentro da gola da capa, cada um num ponto
    a1 = a + random.uniform(-0.35, 0.35)
    rr = random.uniform(0.09, 0.2)
    end = Vector((math.sin(a1) * rr * H, -math.cos(a1) * rr * 0.75 * H, hz + (0.6 - random.uniform(0.0, 0.05)) * H))
    if row % 3 == 0:  # estes caem soltos na frente dos ombros, por cima da capa (a arte do Livro de Regras)
        end = Vector((s * random.uniform(0.15, 0.2) * H, -random.uniform(0.17, 0.2) * H, hz + random.uniform(0.38, 0.5) * H))
    m1 = root + outv * random.uniform(0.03, 0.06) * H + Vector((0, 0, -0.03 * H))
    m2 = m1.lerp(end, 0.55) + outv * random.uniform(-0.01, 0.03) * H
    r0 = random.choice((0.006, 0.0048, 0.004)) * H
    bz = [root.lerp(m1, t).lerp(m1.lerp(m2, t), t).lerp(m1.lerp(m2, t).lerp(m2.lerp(end, t), t), t) for t in (j / 7 for j in range(8))]
    cables.append(rod(bz, [r0 * (1 - (0.75 if row % 3 == 0 else 0.2) * j / 7) for j in range(8)], 5))


def cable_weights(p):
    w = smoothstep(hc.z - 0.3 * H, hc.z, p.z)
    return {'hd': w, 'chest': 1 - w}


b.add('cable_ports', merge(*ports), dark, region='head', subdiv=0)
b.add('cables', merge(*cables), cable_m, region='torso', weight_fn=cable_weights, subdiv=0)

# ---------------------------------------------------------------- BRAÇOS longos e magros de pele cinzenta, braceletes
# verdes e CINCO GARRAS enormes em cada mão
def limb_color(p):
    return C['skinD'].lerp(C['skin'], clamp01(0.6 + n3(p, 9) * 0.7 + 0.25 * math.sin(p.x * 160 + n3(p, 7) * 5)))


for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    # o braço NU e magro (o cotovelo marcado), a faixa escura e o BRACELETE verde-escuro em gomos com fios claros
    up = [(q.x, q.y, q.z, r, r) for q, r in ((s.lerp(e, t), r_) for t, r_ in ((0.0, 0.05), (0.3, 0.042), (0.65, 0.036), (0.9, 0.034), (1.0, 0.036)))]
    paint(b.add('arm' + side, tube(up, 14), skin, region='arm' + side, subdiv=1), limb_color)
    lo = [(q.x, q.y, q.z, r, r) for q, r in ((e.lerp(h, t), r_) for t, r_ in ((0.0, 0.036), (0.15, 0.038), (0.5, 0.032), (0.98, 0.024)))]
    paint(b.add('fore' + side, tube(lo, 14), skin, region='e' + side, subdiv=1), limb_color)
    b.add('cuff' + side, tube(limb_rings(e.lerp(h, 0.22), e.lerp(h, 0.36), 0.045, 0.043, n=2), 14), dark, region='e' + side, subdiv=0)
    bands = [tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.125), 0.047 - 0.013 * t, 0.042 - 0.013 * t, n=1), 14) for t in (0.36, 0.48, 0.6, 0.72, 0.84)]
    b.add('bracer' + side, merge(*bands), green, region='e' + side, subdiv=0)
    ax = (h - e).normalized()
    u1 = ax.cross(Vector((0, 1, 0))).normalized()
    u2 = ax.cross(u1)
    wires = []
    for k, t in enumerate((0.475, 0.595, 0.715, 0.835)):  # cada fio dá a volta inclinado
        r = (0.0475 - 0.013 * t) * H * 0.8
        wires.append(rod([e.lerp(h, t + 0.022 * math.sin(j / 18 * TAU + k)) + (u1 * math.cos(j / 18 * TAU) + u2 * math.sin(j / 18 * TAU)) * r * 1.0 for j in range(19)], [0.002 * H] * 19, 4))
    b.add('bracer_wire' + side, merge(*wires), line_m, region='e' + side, subdiv=0)
    # a MÃO: a palma comprida e achatada com os tendões, e cinco dedos finos de nós ossudos abertos em leque
    fwd = Vector((0, -1, 0))
    lat = Vector((sx, 0, 0))
    cl = Clay(0.012 * H)
    palm = h + ax * 0.115 * H
    cl.chain([h - ax * 0.015 * H, h + ax * 0.03 * H], [0.0175 * H, 0.0165 * H])
    nails = []
    for k in range(4):
        f = (k - 1.5) / 1.5  # −1 (de dentro) … 1 (de fora)
        kn = palm + lat * f * 0.027 * H - ax * abs(f) * 0.008 * H + fwd * 0.004 * H
        cl.chain([h + ax * 0.02 * H + lat * f * 0.009 * H, kn], [0.0125 * H, 0.0105 * H])  # o osso do metacarpo
        d1 = (ax + lat * f * 0.34 + fwd * 0.18).normalized()
        d2 = (ax + lat * f * 0.42 - fwd * 0.1).normalized()
        d3 = (ax + lat * f * 0.3 - fwd * 0.38).normalized()
        L = 1 - 0.12 * abs(f)
        p1 = kn + d1 * 0.05 * H * L
        p2 = p1 + d2 * 0.042 * H * L
        p3 = p2 + d3 * 0.03 * H * L
        cl.chain([kn, kn.lerp(p1, 0.5), p1], [0.0088 * H, 0.0058 * H, 0.0078 * H], k=0.006 * H)
        cl.chain([p1, p1.lerp(p2, 0.5), p2], [0.0074 * H, 0.0048 * H, 0.006 * H], k=0.005 * H)
        cl.chain([p2, p3], [0.0056 * H, 0.0034 * H], k=0.004 * H)
        nails.append(rod([p2.lerp(p3, 0.7), p3 + d3 * 0.014 * H, p3 + d3 * 0.036 * H - fwd * 0.012 * H], [0.0042 * H, 0.0032 * H, 0.0004 * H], 6))
    th0 = h + ax * 0.045 * H - lat * 0.012 * H  # o polegar, para dentro
    th1 = th0 + (ax * 0.75 - lat * 0.75 + fwd * 0.35).normalized() * 0.05 * H
    th2 = th1 + (ax - lat * 0.3 + fwd * 0.1).normalized() * 0.042 * H
    cl.chain([th0, th1, th2], [0.012 * H, 0.0072 * H, 0.0036 * H], k=0.008 * H)
    nails.append(rod([th1.lerp(th2, 0.8), th2 + ax * 0.012 * H, th2 + ax * 0.032 * H - fwd * 0.01 * H], [0.0042 * H, 0.0032 * H, 0.0004 * H], 6))

    def hand_color(p, h=h, ax=ax):
        d = (p - h).dot(ax) / H
        tend = ridge((p.x - h.x) / H * 330, 1) * smoothstep(0.02, 0.05, d) * (1 - smoothstep(0.1, 0.13, d))
        return limb_color(p).lerp(C['skinD'], tend * 0.6).lerp(C['finger'], smoothstep(0.12, 0.24, d) * 0.85)

    paint(b.add('hand' + side, cl.mesh(res=0.0045 * H, smooth=2, target=2600), skin, region='e' + side, subdiv=0), hand_color)
    b.add('claws' + side, merge(*nails), claw_m, region='e' + side, subdiv=0)

# ---------------------------------------------------------------- ARMADURA do torso: metal esverdeado com detalhes
# pretos, formas verdes acesas no peito e as tiras pretas cruzadas no alto
b.add('armor', grid(lambda u, v: torso_pt((u - 0.5) * TAU, 0.66 - v * 0.6, 1.0, 0.012), 32, 8), armor, region='torso', subdiv=0)
# as LÂMINAS da couraça (o Livro de Regras e a miniatura): folhas largas sobrepostas que nascem na ponta de baixo do
# peito e abrem para os lados, verde-azuladas e de bronze; no meio desce uma lança comprida até a cintura
def blade(path, w_, up=0.014, n=12, flat=0.42):
    pts = [torso_pt(*path(k / (n - 1)), 1.0, up) for k in range(n)]
    return rod(pts, [max(0.0008, w_ * math.sin(math.pi * min(1.0, 0.04 + 0.93 * (k / (n - 1)) ** 0.8)) ** 0.8) * H for k in range(n)], 8, flat=(outward, flat))


plates, bronze, edges = [], [], []
for sx in (1, -1):
    # (a0, z0) → (a1, z1), curvatura, largura, material
    for i, (a0, z0, a1, z1, w_, br) in enumerate((
        (0.1, 0.06, 1.25, 0.24, 0.022, 0), (0.08, 0.12, 1.2, 0.33, 0.024, 1), (0.06, 0.18, 1.1, 0.42, 0.026, 0),
        (0.05, 0.25, 0.95, 0.5, 0.026, 1), (0.05, 0.33, 0.72, 0.565, 0.022, 0))):
        path = lambda t, a0=a0, z0=z0, a1=a1, z1=z1: (sx * (a0 + (a1 - a0) * t ** 1.25), z0 + (z1 - z0) * (t ** 0.7))
        (bronze if br else plates).append(blade(path, w_, 0.013 + 0.0022 * i))
        lo = lambda t, path=path: (path(t)[0], path(t)[1] - w_ * 0.95 * math.sin(math.pi * min(1, 0.04 + 0.93 * t ** 0.8)))
        edges.append(rod([torso_pt(*lo(k / 9), 1.0, 0.017 + 0.0022 * i) for k in range(10)], [0.0026 * H] * 10, 4))
bronze.append(blade(lambda t: (0.0, 0.57 - 0.5 * t), 0.026, 0.024))
for sx in (1, -1):  # o friso verde que contorna a lança
    plates.append(rod([torso_pt(sx * 0.17 * math.sin(math.pi * (0.06 + 0.92 * (k / 11) ** 0.75)), 0.57 - 0.52 * k / 11, 1.0, 0.026) for k in range(12)], [0.006 * H] * 12, 6, flat=(outward, 0.6)))
b.add('chest_plates', merge(*plates), leaf, region='torso', subdiv=0)
b.add('chest_bronze', merge(*bronze), leaf2, region='torso', subdiv=0)
b.add('chest_edges', merge(*edges), dark, region='torso', subdiv=0)
gems, rims, shine = [], [], []
for a_, z, tilt in ((0.0, 0.485, 0.0), (0.46, 0.43, 0.45), (-0.46, 0.43, -0.45), (0.56, 0.31, 0.3), (-0.56, 0.31, -0.3)):
    p = torso_pt(a_, z, 1.0, 0.03)
    n_ = outward(p)
    side_ = Vector((-n_.y, n_.x, 0))
    upv = (Vector((0, 0, 1)) + side_ * tilt).normalized()
    sd = upv.cross(n_)
    g = ellipsoid((0, 0, 0), (0.0145 * H, 0.011 * H, 0.0225 * H), 14, 10)
    gems.append(xform(g, lambda q: p + sd * q[0] + n_ * q[1] + upv * q[2]))
    shine.append(xform(ellipsoid((0, 0, 0), (0.0032 * H, 0.002 * H, 0.0058 * H), 6, 5), lambda q: p + sd * (q[0] - 0.005 * H) + n_ * (q[1] + 0.0098 * H) + upv * (q[2] + 0.009 * H)))
    rims.append(rod([p + sd * math.cos(t / 16 * TAU) * 0.018 * H + upv * math.sin(t / 16 * TAU) * 0.027 * H - n_ * 0.002 * H for t in range(17)], [0.0052 * H] * 17, 5))
b.add('gems', merge(*gems), gem, region='torso', subdiv=0)
b.add('gem_shine', merge(*shine), line_m, region='torso', subdiv=0)
b.add('gem_rims', merge(*rims), leaf2, region='torso', subdiv=0)
# as tiras cruzadas no pescoço
b.add('neck_straps', merge(*[rod([torso_pt(-sx * 0.55, 0.655, 1.0, 0.03), torso_pt(-sx * 0.1, 0.6, 1.0, 0.026), torso_pt(sx * 0.4, 0.54, 1.0, 0.022)], [0.0075 * H] * 3, 6, flat=(outward, 0.5)) for sx in (1, -1)]), leaf, region='torso', subdiv=0)
# as CORDAS da cintura: três voltas soltas, cada uma caindo em diagonal (as artes)
belts = []
for z_, tilt, sag in ((0.13, 0.045, 0.01), (0.1, -0.035, 0.025), (0.055, -0.07, 0.03), (0.02, -0.1, 0.035)):
    belts.append(rod([torso_pt((k / 28 - 0.5) * TAU, z_ + tilt * math.sin((k / 28 - 0.5) * TAU) - sag * math.cos((k / 28 - 0.5) * TAU), 1.0, 0.034) for k in range(29)], [0.0068 * H] * 29, 6))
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


def paint_grid(obj, pt, fn, nu, nv):
    """cor por vértice pela posição na grade (u, v); a emenda é soldada pelo make_obj, então casa pelo ponto mais próximo"""
    from mathutils.kdtree import KDTree
    pts = b.shape([tuple(pt(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)], 'torso')
    kd = KDTree(len(pts))
    for i, q in enumerate(pts):
        kd.insert(q, i)
    kd.balance()

    def at(p):
        i = kd.find(p)[1]
        return fn((i % (nu + 1)) / nu, (i // (nu + 1)) / nv)

    paint(obj, at)


def robe_color(u, v):
    a = (u - 0.5) * TAU + math.pi
    pl = math.sin(a * 13) * 0.6 + math.sin(a * 29 + 1) * 0.4
    return C['robeD'].lerp(C['robe'], clamp01(0.45 + pl * 0.65 + n3((a * 9, v * 2.5, 3), 1) * 0.4) * (0.55 + 0.45 * v))


paint_grid(b.add('robe', grid(robe_pt, 144, 16), robe, region='torso', weight_fn=robe_weights, subdiv=0), robe_pt, robe_color, 144, 16)
# A CAPA: fecha os lados e as costas e abre só na frente, na largura do torso; do pescoço ela sai quase reta até os
# OMBROS EM PONTA (os cantos sobem à altura do queixo), e dali cai em pregas até a cauda que se espalha no chão.
# Coordenadas FINAIS (÷ k_tx, k_ty no fim: o Builder escala o tronco).
GAP_A = 0.66  # meia abertura na frente (rad)
CAPE_TAB = [  # (z acima do quadril, meia-largura, meia-profundidade, expoente da seção), em frações de H
    (0.585, 0.315, 0.15, 3.4),
    (0.5, 0.298, 0.165, 3.2),
    (0.3, 0.276, 0.185, 3.0),
    (0.0, 0.275, 0.21, 2.8),
    (-0.3, 0.32, 0.245, 2.5),
    (-0.55, 0.395, 0.3, 2.3),
    (-0.72, 0.49, 0.37, 2.2),
    (-0.84, 0.605, 0.455, 2.1),
    (-0.925, 0.75, 0.57, 2.0),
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
        amp = (0.045 + 0.075 * t) * smoothstep(0.0, 0.2, t) * (1 - 0.0 * tip)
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


def cape_color(u, v):
    a = GAP_A + u * (TAU - 2 * GAP_A)
    pl = math.sin(a * 17 + 0.6 * math.sin(a * 3)) * 0.65 + math.sin(a * 31 + 2) * 0.35
    k = clamp01(0.5 + pl * 0.55 * smoothstep(0.1, 0.3, v) + n3((a * 14, v * 2.2, 0), 1) * 0.55)  # veios finos na vertical
    c = C['capeD'].lerp(C['cape'], k).lerp(C['capeHi'], clamp01(k - 0.75) * 1.6)
    return c * (1.0 - 0.3 * smoothstep(0.45, 1.0, v))  # escurece para o chão


paint_grid(b.add('cape', grid(lambda u, v: cape_pt(u, v), 150, 24), cape, region='torso', weight_fn=cape_weights, subdiv=0), cape_pt, cape_color, 150, 24)
b.add('cape_in', grid(lambda u, v: cape_pt(u, v, 0.95), 84, 20, flip=True), cape_in, region='torso', weight_fn=cape_weights, subdiv=0)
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
        folds.append(rod(pts, [0.0055 * H * math.sin(math.pi * (0.08 + 0.86 * j / 9)) for j in range(10)], 4))
b.add('cape_folds', merge(*folds), cape_in, region='torso', weight_fn=cape_weights, subdiv=0)
for k in range(13):
    u = (k + 0.5) / 13
    rfolds.append(rod([robe_pt(u, 0.12 + 0.8 * j / 7, 1.004) for j in range(8)], [0.0045 * H * math.sin(math.pi * (0.08 + 0.86 * j / 7)) for j in range(8)], 4))
b.add('robe_folds', merge(*rfolds), dark, region='torso', weight_fn=robe_weights, subdiv=0)

# ACABAMENTO (sculpt_lib): os amassados leves do pano (as pregas já vêm da forma)
sculpt_lib.cloth_pass(b.parts, ['cape_estrangeiro', 'cape_estrangeiro_in', 'robe_estrangeiro'], H)
b.export(OUT)
