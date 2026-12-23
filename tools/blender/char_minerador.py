"""
O MINERADOR (Luzidio de Santo Berço; o antigo Ajudante da Ferreira) — public/models/minerador.glb
NPC de conversa do Ato 1 da fase de Santo Berço: espera a equipe na Taverna e a leva às Minas (docs/SANTO-BERCO-FASE.md).
Referências vistas na wiki em 2026-12-13 (página "O Minerador"), PRIORIDADE às da graphic novel, como pediu o dono:
  - "O Minerador em OSNF - Pt. 2" (a arte colorida da graphic novel, busto): o elmo de metal com a lanterna redonda de
    CRISTAL VERMELHO na testa e o protetor de nariz, as orelhas pontudas saindo do elmo, a barba RUIVA longa AMARRADA na
    ponta, as duas faixas pretas descendo dos olhos, o peitoral peludo e a BARRIGA à mostra, os SUSPENSÓRIOS marrons, as
    OMBREIRAS de metal, o CINTURÃO de placa larga (com a espiral na frente) e as mãos enfaixadas; a picareta no ombro;
  - os lineart da Parte 2 ("Luta contra Criaturas da Caverna" 1 e 2, "Aparição Succ"): o mesmo elmo de calota lisa com o
    aro da lanterna, a barba cheia e o bigode, ombros e braços enormes;
  - a miniatura de O Segredo na Floresta (o corpo inteiro): calça marrom, JOELHEIRAS de metal, botas pretas e a picareta
    pendurada na mão direita.
Texto da wiki: alto e forte, 50–60 anos, pele acinzentada, olhos todo pretos, orelhas pontiagudas, duas listras saindo
dos olhos e descendo pelo rosto; capacete com Cristal Vermelho, armadura só nos ombros, a grande barriga exposta, cinto
marrom com uma bolsa, calça marrom, joelheiras de metal, sapatos pretos; a enorme picareta.
Cabelo: o texto diz castanho; a arte colorida da HQ mostra ruivo — fica o RUIVO da HQ (prioridade do dono).
A picareta vem no modelo, presa à mão direita (como o forcado da Fazendeira), pendurada como na miniatura.
TÉCNICA: a do Ferreiro (char_ferreiro.py) — tronco pela tabela de perfil, peças em rod/ellipsoid/grid; acabamento do
sculpt_lib (dobras da calça, fios da barba).
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("minerador")
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'minerador.glb'
random.seed(1313)  # o episódio 13, "A Caverna"
b = Builder(width=1.14, bulk=1.36, height=1.16)  # alto, largo e barrigudo
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_minerador', '#8e9096', 0.85)
chest = material('skin_chest_minerador', '#ffffff', 0.85)       # o peito e a barriga peludos (textura)
steel = material('plate_minerador', '#9a9ca4', 0.3, metal=0.85)
steel_dk = material('plate_minerador_dk', '#4e5056', 0.4, metal=0.85)
leather = material('strap_minerador', '#5a3a22', 0.75)     # suspensórios, cinto e bolsa
leather_dk = material('strap_minerador_dk', '#3a2616', 0.75)
pants = material('pants_minerador', '#6a4a2e', 0.9)
sash = material('sash_minerador', '#8a4a34', 0.9)          # a faixa de pano sob o cinturão (HQ)
boot = material('boot_minerador', '#1e1c1e', 0.7)
sole = material('sole_minerador', '#0e0c0c', 0.8)
wrapm = material('wrap_minerador', '#cfc09a', 0.9)         # as faixas das mãos
fur = material('beard_minerador', '#ffffff', 0.7)            # barba e cabelo ruivos (textura de fios)
band = material('band_minerador', '#3a2616', 0.7)          # a tira que amarra a barba
crystal = material('crystal_minerador', '#a00806', 0.2, emission='#d00804', strength=0.8)  # o Cristal Vermelho
wood = material('wood_picareta', '#6a4426', 0.8)
iron = material('iron_picareta', '#3a3a40', 0.45, metal=0.8)

PREVIEW = {'skin_chest_minerador': '#8e9096', 'face_minerador': '#8e9096', 'beard_minerador': '#b0522a'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

M = {
    'skin': skin,
    'face': material('face_minerador', '#ffffff', 0.85),
    'torso': chest,
    'hand': skin,
}


# ---------------------------------------------------------------- utilidades (as do Ferreiro)
def lerp_table(tab, x):
    if x <= tab[0][0]:
        return tab[0][1:]
    for a, c in zip(tab, tab[1:]):
        if x <= c[0]:
            t = (x - a[0]) / (c[0] - a[0])
            return tuple(p + (q - p) * t for p, q in zip(a[1:], c[1:]))
    return tab[-1][1:]


def rod(pts, radii, seg=6, caps=True, flat=None):
    pts = [Vector(p) for p in pts]
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * len(pts)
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
    if caps:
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


def xform(part, mat, pivot):
    """gira/escala uma peça em volta de um pivô (Matrix 3x3)"""
    v, f, u = part
    pv = Vector(pivot)
    return [tuple(pv + mat @ (Vector(p) - pv)) for p in v], f, u


# ---------------------------------------------------------------- TRONCO: peito largo e a GRANDE BARRIGA à mostra
# (z relativo ao quadril, meia-largura, profundidade da FRENTE, das COSTAS — frações de H)
TT = [
    (-0.16, 0.2, 0.15, 0.15),
    (-0.06, 0.206, 0.158, 0.15),
    (0.04, 0.222, 0.2, 0.152),
    (0.14, 0.24, 0.255, 0.158),    # a barriga
    (0.24, 0.252, 0.262, 0.164),
    (0.33, 0.272, 0.225, 0.172),
    (0.42, 0.292, 0.2, 0.178),     # peitoral
    (0.5, 0.298, 0.192, 0.182),
    (0.56, 0.28, 0.17, 0.176),
    (0.6, 0.252, 0.145, 0.165),
    (0.64, 0.2, 0.122, 0.142),     # trapézio
    (0.675, 0.14, 0.1, 0.112),
    (0.71, 0.105, 0.088, 0.092),
]


def torso_pt(a, z, out=1.0, extra=0.0):
    """ponto na superfície do tronco (antes da escala), a = ângulo (0 = frente), z relativo ao quadril em H."""
    w, f, bk = lerp_table(TT, z)
    c = math.cos(a)
    dep = f if c > 0 else bk
    return Vector((math.sin(a) * (w + extra) * out * H, -c * (dep + extra) * out * H, hz + z * H))


def min_torso(sk_, profile, seg=18, depth=0.62):
    rings = [(0, 0, hz + z * H, w * H, 1.0) for z, w, f, bk in TT]
    v, f, u = tube(rings, 32)
    out = []
    for x, y, z in v:
        w_, fd, bd = lerp_table(TT, (z - hz) / H)
        out.append((x, y * (fd if y < 0 else bd) * H, z))
    return out, f, u


lib.torso_part = min_torso
hc = b.body(M, [], arms=(), legs=False, head_r=(0.136, 0.146, 0.156), neck_r=0.105)

# ---------------------------------------------------------------- BRAÇOS enormes, mãos enfaixadas, braceletes
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    rings = []
    shtop = s + Vector((-sx * 0.025 * H, 0, 0.0))
    for i in range(9):
        t = i / 8
        p = shtop.lerp(e, t)
        r = 0.106 + 0.034 * math.sin(t * math.pi * 0.95) - 0.024 * t
        rings.append((p.x, p.y, p.z, r, r * 1.05))
    for i in range(1, 8):
        t = i / 7 * 0.94
        p = e.lerp(h, t)
        r = 0.082 + 0.03 * math.sin(min(1.0, t * 2.2) * math.pi * 0.5) * (1 - t) - 0.016 * t + 0.006 * (1 - t)
        rings.append((p.x, p.y, p.z, r, r * 0.92))
    b.add('arm' + side, tube(rings, 16), skin, region='arm' + side, subdiv=0)
    b.add('delt' + side, ellipsoid((s.x + sx * 0.008 * H, s.y, s.z - 0.02 * H), (0.11 * H, 0.116 * H, 0.1 * H), 16, 12), skin, region='arm' + side, subdiv=0)
    b.add('hand' + side, hand_part(sk, side, 0.088), skin, region='e' + side)
    # faixas de pano na mão e no punho (a arte da HQ): voltas sobrepostas, levemente tortas
    wr = []
    for i, t in enumerate((0.8, 0.88, 0.96, 1.04)):
        a_, b_ = e.lerp(h, t), e.lerp(h, t + 0.07)
        r = 0.086 - 0.004 * i
        wr.append(tube(limb_rings(a_, b_, r, r * 0.98, n=1), 14))
    b.add('handwrap' + side, merge(*wr), wrapm, region='e' + side, subdiv=0)
    # o bracelete de metal largo no antebraço, com a borda escura
    b.add('bracer' + side, tube(limb_rings(e.lerp(h, 0.42), e.lerp(h, 0.76), 0.098, 0.09, n=2), 16), steel, region='e' + side, subdiv=0)
    rims = [tube(limb_rings(e.lerp(h, t), e.lerp(h, t + 0.04), 0.103 - t * 0.012, 0.103 - t * 0.012, n=1), 16) for t in (0.41, 0.74)]
    b.add('bracer_rim' + side, merge(*rims), steel_dk, region='e' + side, subdiv=0)

# ---------------------------------------------------------------- OMBREIRAS de metal: a placa grande em cúpula e duas
# lâminas por baixo, inclinadas para fora (só os ombros têm armadura)
for side in ('L', 'R'):
    s = sk['s' + side]
    sx = 1 if side == 'L' else -1
    piv = Vector((s.x + sx * 0.03 * H, s.y, s.z + 0.02 * H))
    tilt = Matrix.Rotation(-sx * 0.62, 3, 'Y')
    # a placa da HQ: uma cúpula grande e lisa, que desce pelo deltoide (theta até 0.48 pi), e a lâmina de baixo, rente
    plates = [xform(ellipsoid(tuple(piv), (0.17 * H, 0.165 * H, 0.14 * H), 22, 10, theta_max=math.pi * 0.48), tilt, piv)]
    c = piv + Vector((sx * 0.02 * H, 0, -0.035 * H))
    plates.append(xform(ellipsoid(tuple(c), (0.165 * H, 0.16 * H, 0.14 * H), 22, 4, theta_max=math.pi * 0.56), tilt, c))
    b.add('pauldron' + side, merge(*plates), steel, region='arm' + side, subdiv=0)
    # a borda escura da cúpula e os rebites
    edge = []
    for k in range(25):
        a = k / 24 * TAU
        th = math.pi * 0.48
        p = piv + Vector((math.sin(a) * math.sin(th) * 0.17 * H, -math.cos(a) * math.sin(th) * 0.16 * H, math.cos(th) * 0.12 * H))
        edge.append(piv + tilt @ (p - piv))
    rv = [ellipsoid(tuple(piv + tilt @ Vector((x * 0.08 * H, y * 0.08 * H, 0.112 * H))), (0.011 * H,) * 3, 6, 4) for x, y in ((0, -1), (0, 1), (0.9, 0))]
    b.add('pauldron_rim' + side, merge(rod(edge, 0.01 * H, 6), *rv), steel_dk, region='arm' + side, subdiv=0)

# ---------------------------------------------------------------- SUSPENSÓRIOS: do cinturão, por cima do peito e dos
# ombros, até as costas
straps, rv = [], []
for s_ in (1, -1):
    pts = [torso_pt(s_ * 0.4, 0.1, 1.0, 0.03), torso_pt(s_ * 0.42, 0.3, 1.0, 0.025), torso_pt(s_ * 0.46, 0.46, 1.0, 0.02),
           torso_pt(s_ * 0.6, 0.58, 1.0, 0.03), torso_pt(s_ * 1.2, 0.66, 1.0, 0.035), torso_pt(s_ * 2.3, 0.6, 1.0, 0.03),
           torso_pt(s_ * 2.6, 0.4, 1.0, 0.025), torso_pt(s_ * 2.65, 0.1, 1.0, 0.03)]
    straps.append(rod(pts, 0.02 * H, 6, flat=(outward, 0.28)))
    for p in (pts[0], pts[-1]):
        rv.append(ellipsoid(tuple(p + outward(p) * 0.012 * H), (0.013 * H,) * 3, 6, 4))
b.add('suspenders', merge(*straps), leather, region='torso', subdiv=0)
b.add('suspender_clips', merge(*rv), steel_dk, region='torso', subdiv=0)

# ---------------------------------------------------------------- CINTURÃO de placa larga (com a espiral), a faixa de
# pano por baixo, o cinto marrom e a bolsa
BZ0, BZ1 = 0.02, 0.15
b.add('beltplate', grid(lambda u, v: torso_pt((u - 0.5) * TAU, BZ1 - v * (BZ1 - BZ0), 1.0, 0.03), 40, 4), steel, region='torso', subdiv=0)
rim_t = [torso_pt(a, BZ1, 1.0, 0.034) for a in [(k / 40 - 0.5) * TAU for k in range(41)]]
rim_b = [torso_pt(a, BZ0, 1.0, 0.034) for a in [(k / 40 - 0.5) * TAU for k in range(41)]]
spiral = []
for k in range(40):  # a espiral em relevo na frente do cinturão
    t = k / 39
    ang = t * 2.6 * TAU
    r = (0.008 + 0.042 * t) * H
    c0 = torso_pt(-0.32, (BZ0 + BZ1) / 2, 1.0, 0.038)
    spiral.append(c0 + Vector((math.cos(ang) * r, 0, math.sin(ang) * r * 0.85)))
b.add('beltplate_rims', merge(rod(rim_t, 0.009 * H, 6), rod(rim_b, 0.009 * H, 6), rod(spiral, 0.006 * H, 5)), steel_dk, region='torso', subdiv=0)
b.add('sash', grid(lambda u, v: torso_pt((u - 0.5) * TAU, BZ0 + 0.005 - v * 0.08, 1.0, 0.028 + 0.004 * v), 36, 3), sash, region='torso', subdiv=0)
b.add('belt', grid(lambda u, v: torso_pt((u - 0.5) * TAU, -0.07 - v * 0.05, 1.0, 0.036), 36, 1), leather, region='torso', subdiv=0)
# a bolsa de couro pendurada no quadril direito (x < 0)
pc = torso_pt(-1.15, -0.15, 1.0, 0.075)
b.add('pouch', merge(sole_part((pc.x, pc.y, pc.z - 0.04 * H), (0.12 * H, 0.06 * H, 0.15 * H), bevel=0.01),
                     ellipsoid((pc.x, pc.y, pc.z + 0.035 * H), (0.064 * H, 0.034 * H, 0.03 * H), 10, 6)), leather_dk, region='torso', subdiv=0)

# ---------------------------------------------------------------- PERNAS: calça marrom, joelheiras e botas pretas
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    topp = Vector((l.x, l.y, l.z + 0.07 * H))
    rings = []
    for t, r in ((0.0, 0.13), (0.3, 0.128), (0.65, 0.11), (1.0, 0.094)):
        p = topp.lerp(k, t)
        rings.append((p.x, p.y, p.z, r, r))
    for t, r in ((0.2, 0.092), (0.45, 0.086), (0.62, 0.078)):
        p = k.lerp(f, t)
        rings.append((p.x, p.y, p.z, r, r))
    b.add('pants' + side, tube(rings, 16), pants, region='leg' + side, subdiv=0)
    # joelheira de metal: a concha redonda com a borda e a tira atrás
    b.add('kneepad' + side, ellipsoid((k.x, k.y - 0.07, k.z - 0.01), (0.07, 0.04, 0.08), 12, 8, theta_max=math.pi * 0.85), steel, region='k' + side, subdiv=0)
    b.add('kneestrap' + side, tube(limb_rings(k.lerp(f, 0.02), k.lerp(f, 0.08), 0.094, 0.092, n=1), 14), leather_dk, region='k' + side, subdiv=0)
    # bota preta: o cano até a canela e o pé, com a sola
    bring = []
    for t, r in ((0.55, 0.086), (0.75, 0.08), (0.95, 0.074)):
        p = k.lerp(f, t)
        bring.append((p.x, p.y, p.z, r, r))
    b.add('bootshaft' + side, tube(bring, 14), boot, region='k' + side, subdiv=0)
    b.add('boot' + side, ellipsoid((f.x, f.y - 0.07 * H, f.z + 0.04 * H), (0.068 * H, 0.15 * H, 0.06 * H), 14, 8), boot, region='foot' + side, subdiv=0)
    b.add('bootsole' + side, sole_part((f.x, f.y - 0.075 * H, f.z - 0.012 * H), (0.145 * H, 0.32 * H, 0.03 * H), bevel=0.006), sole, region='foot' + side, subdiv=0)

# ---------------------------------------------------------------- CABEÇA: o elmo com a lanterna, orelhas, barba ruiva
HR = (0.136 * H, 0.146 * H, 0.156 * H)
HC = Vector((hc.x, hc.y + 0.004, hc.z + 0.01))
# orelhas de Luzidio saindo por baixo do elmo, para os lados e um pouco para cima e para trás
ears = []
for s_ in (1, -1):
    base = Vector((s_ * 0.13 * H, 0.008 * H, hc.z - 0.035 * H))
    pts = [base, base + Vector((s_ * 0.045 * H, 0.014 * H, 0.014 * H)), base + Vector((s_ * 0.088 * H, 0.03 * H, 0.036 * H)), base + Vector((s_ * 0.118 * H, 0.046 * H, 0.06 * H))]
    ears.append(rod(pts, [0.03 * H, 0.03 * H, 0.017 * H, 0.004 * H], 8, flat=(lambda p, s_=s_: Vector((s_, 0, 0.5)), 0.35)))
b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)

# o ELMO: calota lisa de metal que desce até a sobrancelha na frente, cobre as têmporas e a nuca
HELM = (HR[0] * 1.1, HR[1] * 1.1, HR[2] * 1.08)
b.add('helmet', hair_cap((HC.x, HC.y, HC.z), HELM, front=0.4, side=0.47, back=0.6, seg=32, rings=12), steel, region='head', subdiv=0)


def helm_pt(a, th, k=1.0):
    return HC + Vector((math.sin(a) * math.sin(th) * HELM[0] * k, -math.cos(a) * math.sin(th) * HELM[1] * k, math.cos(th) * HELM[2] * k))


edge = []
for i in range(41):
    a = (i / 40 - 0.5) * TAU
    c = math.cos(a)
    lim = (0.47 + (0.4 - 0.47) * c) if c >= 0 else (0.47 + (0.6 - 0.47) * -c)
    edge.append(helm_pt(a, lim * math.pi, 1.02))
crest = [helm_pt(0, th, 1.03) for th in (0.28 * math.pi, 0.15 * math.pi, 0.0, -0.2 * math.pi, -0.4 * math.pi)]
# o protetor de nariz: a lâmina que desce da borda do elmo pela ponte do nariz
nose = [helm_pt(0, 0.4 * math.pi, 1.02), helm_pt(0, 0.47 * math.pi, 1.0) + Vector((0, -0.01 * H, 0)), HC + Vector((0, -HR[1] * 1.04, -0.05 * H))]
b.add('helmet_trim', merge(rod(edge, 0.012 * H, 6), rod(crest, 0.014 * H, 6, flat=(lambda p: (p - HC).normalized(), 0.45)),
                           rod(nose, [0.018 * H, 0.016 * H, 0.011 * H], 6, flat=(lambda p: Vector((0, -1, 0)), 0.4))), steel_dk, region='head', subdiv=0)
# a LANTERNA na testa: o aro de metal e o cristal vermelho que brilha
lamp_c = helm_pt(0, 0.3 * math.pi, 1.0)
nrm = (lamp_c - HC).normalized()
q = Vector((0, 0, 1)).rotation_difference(nrm).to_matrix()
ring = []
for k in range(25):
    a = k / 24 * TAU
    ring.append(lamp_c + q @ Vector((math.cos(a) * 0.045 * H, math.sin(a) * 0.045 * H, 0.012 * H)))
b.add('lamp_ring', merge(rod(ring, 0.012 * H, 6), xform(ellipsoid(tuple(lamp_c), (0.05 * H, 0.05 * H, 0.012 * H), 16, 4), q, lamp_c)), steel_dk, region='head', subdiv=0)
b.add('lamp_crystal', xform(ellipsoid(tuple(lamp_c + nrm * 0.016 * H), (0.034 * H, 0.034 * H, 0.018 * H), 14, 6, theta_max=math.pi * 0.5), q, lamp_c + nrm * 0.016 * H), crystal, region='head', subdiv=0)

# o cabelo ruivo comprido que sai por baixo do elmo atrás e cai nos ombros
locks = []
for i in range(15):
    a = math.pi + (i - 7) / 7 * 1.3 + random.uniform(-0.05, 0.05)
    st = helm_pt(a, (0.56 - 0.06 * abs(i - 7) / 7) * math.pi, 0.94)
    out = Vector((math.sin(a), -math.cos(a), 0))
    pts, rad = [], []
    for k in range(7):
        t = k / 6
        pts.append(st + out * (0.035 * H * math.sin(t * 2.2)) + Vector((0, 0, -(0.22 + 0.04 * random.random()) * H * t)))
        rad.append(0.04 * H * (1 - 0.55 * t))
    locks.append(rod(pts, rad, 7))
b.add('hair_back', merge(*locks), fur, region='head', subdiv=0)

# BARBA cheia e ruiva das bochechas até o peito, AMARRADA no fim com a tira, e a ponta fina que continua
rings = []
for k in range(10):
    t = k / 9
    z = hc.z - 0.085 * H - t * 0.28 * H   # começa abaixo das faixas das bochechas (a HQ: elas descem até a barba)
    w = 0.15 * H * (1 - t * 0.62) ** 0.8 + 0.008 * H
    d = (0.07 - 0.025 * t) * H
    y = hc.y - (0.085 + 0.16 * t ** 1.1) * H
    rings.append((0.0, y, z, w, d))
tie_z = rings[-1][2]
tie_y = rings[-1][1]
for k in range(1, 5):  # a ponta amarrada: um rabo curto e grosso que afina
    t = k / 4
    rings.append((0.0, tie_y - 0.012 * H * t, tie_z - 0.03 * H - t * 0.09 * H, (0.04 - 0.028 * t) * H + 0.004 * H, (0.032 - 0.022 * t) * H + 0.004 * H))
b.add('beard', tube(rings, 20), fur, region='head', subdiv=0)
b.add('beard_tie', tube([(0.0, tie_y - 0.004 * H, tie_z - 0.016 * H, 0.05 * H, 0.04 * H), (0.0, tie_y - 0.008 * H, tie_z - 0.042 * H, 0.046 * H, 0.036 * H)], 12), band, region='head', subdiv=0)
# mechas soltas por cima da barba e o bigode grosso
strands = []
for i in range(9):
    x = (i - 4) / 4
    pts, rad = [], []
    for k in range(6):
        t = k / 5
        tt = 0.06 + t * (0.9 - 0.3 * abs(x))
        z = hc.z - 0.085 * H - tt * 0.28 * H
        w = 0.15 * H * (1 - tt * 0.62) ** 0.8
        y = hc.y - (0.085 + 0.16 * tt ** 1.1) * H - (0.07 - 0.025 * tt) * H * 0.85 * math.cos(x * 1.1)
        pts.append(Vector((x * w * 0.85, y, z)))
        rad.append(0.019 * H * (1 - 0.55 * t))
    strands.append(rod(pts, rad, 6))
for s_ in (1, -1):
    pts = [Vector((s_ * 0.004 * H, hc.y - 0.152 * H, hc.z - 0.058 * H)), Vector((s_ * 0.034 * H, hc.y - 0.148 * H, hc.z - 0.07 * H)),
           Vector((s_ * 0.056 * H, hc.y - 0.138 * H, hc.z - 0.092 * H)), Vector((s_ * 0.064 * H, hc.y - 0.128 * H, hc.z - 0.118 * H))]
    strands.append(rod(pts, [0.017 * H, 0.021 * H, 0.017 * H, 0.008 * H], 7))
b.add('beard_strands', merge(*strands), fur, region='head', subdiv=0)

# ---------------------------------------------------------------- A PICARETA, pendurada na mão direita (a miniatura)
hR = sk['handR']
top = hR + Vector((0.0, -0.01 * H, 0.1 * H))
bot = hR + Vector((-0.04 * H, -0.07 * H, -0.62 * H))
b.add('prop_picaretaCabo', rod([top, hR, bot], [0.02 * H, 0.021 * H, 0.022 * H], 8), wood, region='handR', subdiv=0)
ax = (bot - top).normalized()
fwd = Vector((0, -1, 0))
fwd = (fwd - ax * fwd.dot(ax)).normalized()
head_c = bot + ax * 0.01 * H
pick = []
for s_ in (1, -1):  # as duas pontas curvas da cabeça de ferro: o arco fica para fora e as pontas voltam para o cabo
    pts, rad = [], []
    for k in range(7):
        t = k / 6
        pts.append(head_c + fwd * s_ * (0.3 * H * t) - ax * (0.09 * H * t * t))
        rad.append((0.04 - 0.036 * t) * H)
    pick.append(rod(pts, rad, 6, flat=(lambda p: Vector((1, 0, 0)), 0.55)))
pick.append(ellipsoid(tuple(head_c), (0.042 * H, 0.05 * H, 0.05 * H), 10, 6))
b.add('prop_picaretaFerro', merge(*pick), iron, region='handR', subdiv=0)

# acabamento (sculpt_lib): as dobras da calça e da faixa, os fios da barba e do cabelo
import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['pants_minerador', 'sash_minerador'], H)
sculpt_lib.hair_pass(b.parts, ['beard_minerador'], H, (HC.x, HC.y, HC.z))
b.export(OUT)
