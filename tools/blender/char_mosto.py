"""
MOSTO — Transtornados (Hexatombe) — public/models/mosto.glb (pedido do dono, 2026-12-12).
Referências: as artes da wiki "Mosto" (Arte Mosto em Hexatombe, de frente e de costas, com e sem máscara; Arte Cutelo
de Mosto; Arte dos Transtornados no livro de regras): homem ENORME e corpulento — ombros redondos e largos, braços
muito grossos, barriga grande e redonda —, pele bronzeada cheia de cicatrizes e COSTURAS (braços, ombros), a tatuagem
escura do símbolo do Diabo no braço ESQUERDO; só o AVENTAL DE AÇOUGUEIRO branco, comprido até a canela, manchado de
sangue (a mão de sangue na barriga), preso no pescoço e amarrado nas costas (as costas nuas aparecem); a calça jeans
cinza-azulada rasgada na canela; DESCALÇO; ARAMES FARPADOS DOURADOS enrolados pelo corpo (pescoço, peito, braços).
  prop_bag (ligado; some na Transformação "Sem Máscara"): o SACO DE PÃO pardo cobrindo a cabeça, com os dois furos dos
    olhos, a dobra amassada em cima, manchas de sangue e os arames dourados atravessando.
  Por baixo: cabeça redonda, cabelo curto loiro-escuro bagunçado, o lado DIREITO do rosto cheio de feridas mal
    costuradas, os arames saindo do buraco do OLHO ESQUERDO e o olho que sobrou com a íris VERMELHA (textura face_mosto).
  O CUTELO é montado em código (src/models/mostoProps.js).
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mosto.glb'
random.seed(2023)  # Hexatombe

b = Builder(width=1.24, bulk=1.4, height=1.04)  # gigante (~1,95 m), o mais largo junto com o Dalmo
sk = b.sk
H = sk.h
hz = sk['hips'].z

M = {
    'skin': material('skin_mosto', '#c08868', 0.7),
    'face': material('face_mosto', '#ffffff', 0.7),
    'torso': material('skin_torso_mosto', '#ffffff', 0.7),  # cicatrizes e costuras (textura)
    'armL': material('arm_mosto_tattoo', '#ffffff', 0.7),  # o símbolo do Diabo (textura)
    'armR': material('arm_mosto', '#ffffff', 0.7),  # costuras (textura)
    'hand': material('skin_mosto', '#c08868', 0.7),
    'legs': material('jeans_mosto', '#ffffff', 0.9),
    'feet': material('skin_mosto', '#c08868', 0.7),
}
apron_m = material('apron_mosto', '#ffffff', 0.85)  # branco encardido com o sangue (textura)
strap_m = material('apron_strap_mosto', '#d8d2c6', 0.85)
bag_m = material('bag_mosto', '#ffffff', 0.95)  # papel pardo (textura)
bag_dark = material('bag_hole_mosto', '#140c08', 0.9)
wire_m = material('wire_mosto', '#d0a040', 0.35, metal=0.85)
hair_m = material('hair_mosto', '#7a5a30', 0.7)
gore_m = material('gore_mosto', '#2a0606', 0.6)

# o TRONCO: peito largo e a barriga redonda (coordenadas antes da escala do Builder)
# (largo até a ALTURA DO OMBRO, z 0,6, e só então a rampa do trapézio até o pescoço — antes afinava em z 0,56 e os
# braços ficavam soltos do peito; o dono, 2026-12-13: "braço fora do tronco")
TORSO = [(-0.12, 0.205), (0.0, 0.22), (0.12, 0.24), (0.24, 0.25), (0.36, 0.268), (0.47, 0.29), (0.53, 0.29), (0.58, 0.262), (0.615, 0.18), (0.64, 0.09)]  # o ombro dele fica em x 0,43·H: o peito chega até o braço
hc = b.body(M, TORSO, arm_r=(0.088, 0.074, 0.06), leg_r=(0.112, 0.088, 0.068), head_r=(0.142, 0.15, 0.162),
            feet='bare', neck_r=0.078)

# a BARRIGA grande (por baixo do avental, mas dá volume a ele)
BELLY_C = Vector((0, -0.1 * H, hz + 0.2 * H))
BELLY_R = (0.21 * H, 0.15 * H, 0.21 * H)
b.add('belly', ellipsoid(tuple(BELLY_C), BELLY_R, 16, 12), M['torso'], region='torso')
# os ombros redondos e o peitoral pesado
for s in (1, -1):
    sh = sk['sL' if s > 0 else 'sR']
    b.add(f'delt{s}', ellipsoid((sh.x * 0.8, sh.y, sh.z - 0.04 * H), (0.125 * H, 0.105 * H, 0.1 * H), 14, 10), M['armL' if s > 0 else 'armR'], region='arm' + ('L' if s > 0 else 'R'))
    b.add(f'pec{s}', ellipsoid((s * 0.09 * H, -0.09 * H, hz + 0.48 * H), (0.11 * H, 0.06 * H, 0.08 * H), 12, 8), M['torso'], region='torso')


def w_at(zr):
    for (z0, w0), (z1, w1) in zip(TORSO, TORSO[1:]):
        if zr <= z1:
            t = max(0.0, (zr - z0) / (z1 - z0))
            return w0 + (w1 - w0) * t
    return TORSO[-1][1]


def belly_front(z):
    d = (z - BELLY_C.z) / BELLY_R[2]
    return -BELLY_C.y + BELLY_R[1] * math.sqrt(max(0.0, 1 - d * d)) if abs(d) < 1 else 0.0


def arc_sheet(rows, nu=24):
    """faixa em arco pela FRENTE do corpo. rows: [(z, meio_ângulo, rx, ry, dy)] de cima para baixo."""
    verts, faces, uvs = [], [], []
    for j, (z, half, rx, ry, dy) in enumerate(rows):
        for i in range(nu + 1):
            a = -half + 2 * half * i / nu
            verts.append((math.sin(a) * rx, -math.cos(a) * ry + dy, z))
            uvs.append((i / nu, 1 - j / (len(rows) - 1)))
    row = nu + 1
    for j in range(len(rows) - 1):
        for i in range(nu):
            a0 = j * row + i
            faces.append((a0, a0 + 1, a0 + 1 + row, a0 + row))
    return verts, faces, uvs


# ---------------- o AVENTAL: o peitilho estreito no peito, abre na barriga e desce reto até a canela
top_rows, skirt_rows = [], []
ztop = hz + 0.56 * H
zwaist = hz - 0.04 * H
zbot = 0.3 * H  # a barra, no meio da canela
for k in range(11):
    z = ztop + (zwaist - ztop) * k / 10
    zr = (z - hz) / H
    w = w_at(zr) * H
    ry = max(w * 0.62, belly_front(z)) + 0.016 * H
    # o peitilho: estreito em cima (só a frente do peito); da barriga para baixo cobre a frente e os lados
    half = 0.62 if zr > 0.42 else 0.62 + (1.75 - 0.62) * min(1.0, (0.42 - zr) / 0.2)
    top_rows.append((z, half, w + 0.016 * H, ry, 0.0))
for k in range(8):
    t = k / 7
    z = zwaist + (zbot - zwaist) * t
    ry = top_rows[-1][3] * (1 - t) + 0.19 * H * t  # cai reto: a frente vai para trás devagar
    rx = (w_at(-0.04) * H + 0.016 * H) * (1 - t) + 0.27 * H * t
    half = 1.75 - 0.7 * t  # embaixo só a frente das pernas
    skirt_rows.append((z, half, rx, ry, 0.0))
b.add('apron_top', arc_sheet(top_rows), apron_m, region='torso', subdiv=1)
b.add('apron_skirt', arc_sheet(skirt_rows), apron_m, region='skirt', subdiv=1)
# a alça do pescoço e as tiras amarradas nas costas
for s in (1, -1):
    x0 = math.sin(0.62) * top_rows[0][2] * s
    y0 = -math.cos(0.62) * top_rows[0][3]
    b.add(f'neckstrap{s}', tube([(x0, y0, ztop, 0.012 * H, 0.005 * H), (s * 0.075 * H, -0.03 * H, 1.6 * H, 0.012 * H, 0.005 * H), (s * 0.05 * H, 0.06 * H, 1.63 * H, 0.012 * H, 0.005 * H), (0, 0.08 * H, 1.64 * H, 0.012 * H, 0.005 * H)], 6), strap_m, region='torso', subdiv=0)
    zt = hz + 0.04 * H
    wt = w_at(0.04) * H + 0.02 * H
    b.add(f'waisttie{s}', tube([(s * wt * 0.98, 0.0, zt, 0.006 * H, 0.016 * H), (s * wt * 0.7, wt * 0.6, zt, 0.006 * H, 0.016 * H), (s * 0.03 * H, wt * 0.66, zt, 0.006 * H, 0.016 * H)], 6), strap_m, region='torso', subdiv=0)
    # as pontas do laço caindo nas costas
    b.add(f'tieend{s}', tube([(s * 0.02 * H, wt * 0.68, zt, 0.008 * H, 0.004 * H), (s * 0.05 * H, wt * 0.66, zt - 0.12 * H, 0.012 * H, 0.004 * H), (s * 0.06 * H, wt * 0.62, zt - 0.24 * H, 0.012 * H, 0.004 * H)], 6), strap_m, region='skirt', subdiv=0)
b.add('tiebow', ellipsoid((0, w_at(0.04) * H * 0.68 + 0.012 * H, hz + 0.04 * H), (0.03 * H, 0.012 * H, 0.018 * H), 8, 6), strap_m, region='torso', subdiv=0)

# ---------------- a barra rasgada da calça na canela
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    c = k.lerp(f, 0.72)
    rr = 0.07 * H * 1.2
    b.add('hem' + side, tube([(c.x, c.y, c.z - 0.012 * H, rr * 1.05, rr * 1.0), (c.x, c.y, c.z + 0.02 * H, rr * 1.08, rr * 1.03)], 14, cap_start=False, cap_end=False), M['legs'], region='k' + side, subdiv=0)

# ---------------- a cabeça por baixo: cabelo curto bagunçado e o arame saindo do olho esquerdo
HC = Vector((hc.x, hc.y, hc.z))
b.add('hair_cap', hair_cap((HC.x, HC.y + 0.004 * H, HC.z + 0.012 * H), (0.148 * H, 0.157 * H, 0.168 * H), front=0.2, side=0.44, back=0.6), hair_m, region='head')
spikes = []
for i in range(44):
    a = random.uniform(-2.6, 2.6)
    el = random.uniform(0.3, 1.25)
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el) * 0.9 + 0.1, math.sin(el)))
    root = HC + Vector((d.x * 0.14 * H, d.y * 0.15 * H, d.z * 0.16 * H + 0.012 * H))
    # mechas curtas e deitadas para trás (cabelo bagunçado, não espetado)
    tip = root + (d * 0.4 + Vector((0, 0.9, 0.25))).normalized() * random.uniform(0.024, 0.036) * H + Vector((random.uniform(-0.008, 0.008) * H, 0, 0))
    spikes.append(cone(tuple(root), tuple(tip), 0.017 * H, 5))
# os espetos do cabelo e os arames do olho só aparecem sem o saco (prop_unmasked; ligado na Transformação)
b.add('prop_unmasked_hair', merge(*spikes), hair_m, region='head', subdiv=0)
# o buraco do olho esquerdo (o modelo olha para -Y; o lado esquerdo dele é +X) e o arame dourado saindo dele
eyeL = HC + Vector((0.052 * H, -0.128 * H, -0.002 * H))
# a órbita funda e escura (a textura pinta a carne em volta); só a borda aparece na frente do rosto
b.add('eyehole', ellipsoid(tuple(eyeL), (0.02 * H, 0.006 * H, 0.015 * H), 10, 6), gore_m, region='head', subdiv=0)


def barbed(name, pts, region, mat=wire_m, r=0.0035, barb_every=0.045, group=None):
    """o ARAME FARPADO: o fio torcido + as farpas em cruz a cada poucos centímetros"""
    pts = [Vector(p) for p in pts]
    parts = [tube([(p.x, p.y, p.z, r * H, r * H) for p in pts], 5, cap_start=False, cap_end=False)]
    acc = 0.0
    for p0, p1 in zip(pts, pts[1:]):
        seg = (p1 - p0)
        L = seg.length
        n = int((acc + L) / (barb_every * H))
        for k in range(n):
            t = ((k + 1) * barb_every * H - acc) / L
            if 0 <= t <= 1:
                c = p0.lerp(p1, t)
                d = seg.normalized()
                o1 = d.orthogonal().normalized() * 0.012 * H
                o2 = d.cross(o1).normalized() * 0.012 * H
                parts.append(cone(tuple(c - o1), tuple(c + o1), 0.0025 * H, 3))
                parts.append(cone(tuple(c - o2), tuple(c + o2), 0.0025 * H, 3))
        acc = (acc + L) % (barb_every * H)
    return b.add(name, merge(*parts), mat, region=region, subdiv=0)


def helix(center, rx, ry, z0, z1, turns, n=40, wob=0.0):
    out = []
    for i in range(n + 1):
        t = i / n
        a = t * turns * TAU
        out.append((center[0] + math.sin(a) * rx, center[1] - math.cos(a) * ry, z0 + (z1 - z0) * t + math.sin(a * 3) * wob))
    return out


# do olho esquerdo: dois arames que descem pelo rosto e caem no peito
for k, dx in enumerate((0.0, 0.025)):
    barbed(f'prop_unmasked_wire{k}', r=0.0025, pts=[tuple(eyeL), (eyeL.x + 0.03 * H + dx, eyeL.y - 0.01 * H, eyeL.z - 0.06 * H), (0.1 * H + dx, -0.15 * H, 1.6 * H), (0.06 * H + dx * 2, -0.21 * H, hz + 0.5 * H), (-0.04 * H + dx, -0.23 * H, hz + 0.36 * H)], region='torso' if k else 'neck')
# o pescoço enrolado, a diagonal no peito e nas costas, e as voltas nos braços
barbed('wire_neck', helix((0, 0.005 * H), 0.105 * H, 0.1 * H, 1.58 * H, 1.66 * H, 2.2, wob=0.006 * H), 'neck')
barbed('wire_chest', [(0.25 * H, -0.05 * H, hz + 0.56 * H), (0.12 * H, -0.24 * H, hz + 0.44 * H), (-0.08 * H, -0.27 * H, hz + 0.3 * H), (-0.27 * H, -0.1 * H, hz + 0.16 * H)], 'torso')
barbed('wire_back', [(-0.25 * H, 0.06 * H, hz + 0.56 * H), (-0.05 * H, 0.17 * H, hz + 0.42 * H), (0.18 * H, 0.15 * H, hz + 0.26 * H), (0.27 * H, 0.06 * H, hz + 0.16 * H)], 'torso')
for side, zs in (('L', (0.0, 0.25)), ('R', (0.55, 0.8))):
    sh, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    for j, z in enumerate(zs):
        a, c = (sh.lerp(e, 0.35 + z), sh.lerp(e, 0.55 + z)) if z < 0.5 else (e.lerp(h, z - 0.4), e.lerp(h, z - 0.2))
        r = 0.098 * H if z < 0.5 else 0.084 * H
        barbed(f'wire_arm{side}{j}', helix((a.x, a.y), r, r, a.z, c.z, 1.6, n=24), 'arm' + side)

# ---------------- prop_bag: o SACO DE PÃO (papel pardo amassado, os furos dos olhos, a dobra em cima, o arame)
bz0 = 1.585 * H
bz1 = 2.03 * H
bag_rings = []
for k in range(9):
    t = k / 8
    z = bz0 + (bz1 - bz0) * t
    jit = 1 + 0.035 * math.sin(k * 2.1)
    bag_rings.append((HC.x, HC.y + 0.004 * H, z, 0.184 * H * jit * (1.0 + 0.06 * (1 - t)), 0.188 * H * jit))
b.add('prop_bag', tube(bag_rings, 16, cap_start=False, cap_end=True), bag_m, region='head', subdiv=0)
# a boca do saco embaixo, alargada e amassada por cima dos ombros
b.add('prop_bag_rim', tube([(HC.x, HC.y + 0.004 * H, bz0 + 0.008 * H, 0.194 * H, 0.196 * H), (HC.x, HC.y + 0.004 * H, bz0 - 0.03 * H, 0.215 * H, 0.215 * H)], 16, cap_start=False, cap_end=False), bag_m, region='neck', subdiv=0)
# a dobra amassada do topo (a ponta virada para trás)
b.add('prop_bag_fold', box((HC.x - 0.02 * H, HC.y + 0.06 * H, bz1 + 0.01 * H), (0.2 * H, 0.1 * H, 0.03 * H), bevel=0.01), bag_m, region='head', subdiv=0)
# os dois furos dos olhos (o esquerdo é só um buraco escuro; o direito mostra o olho vermelho brilhando lá dentro)
for s in (1, -1):
    p = HC + Vector((s * 0.058 * H, -0.19 * H, 0.005 * H))
    b.add(f'prop_bag_eye{s}', ellipsoid(tuple(p), (0.016 * H, 0.006 * H, 0.014 * H), 8, 6), bag_dark, region='head', subdiv=0)
b.add('prop_bag_glint', ellipsoid(tuple(HC + Vector((-0.058 * H, -0.194 * H, 0.005 * H))), (0.005 * H, 0.003 * H, 0.005 * H), 6, 4), material('eye_glow_mosto', '#ff2a1a', 0.4, emission='#ff2010', strength=1.5), region='head', subdiv=0)
# os arames dourados atravessando o saco
barbed('prop_bag_wire0', [(0.19 * H, -0.07 * H, bz1 - 0.05 * H), (0.08 * H, -0.198 * H, hc.z + 0.08 * H), (-0.1 * H, -0.198 * H, hc.z - 0.06 * H), (-0.195 * H, -0.05 * H, bz0 + 0.04 * H)], 'head')
barbed('prop_bag_wire1', helix((HC.x, HC.y), 0.192 * H, 0.196 * H, bz0 + 0.06 * H, bz0 + 0.14 * H, 1.0, n=20), 'head')
b.group('prop_bag', 'prop_bag')
b.group('prop_unmasked', 'prop_unmasked')

import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['apron_mosto', 'jeans_mosto'], H)
b.export(OUT)
