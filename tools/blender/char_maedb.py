"""
MAEDB — A Vigília (Treb Ciach, Irlanda, 890), a caçadora e lenhadora — public/models/maedb.glb.
Referências (wiki "Maedb", artes de frente e de costas e a da Assombração; notas em lore/A-VIGILIA.md):
  - mulher jovem MUSCULOSA (~1,72 m), pele clara, olhos AZUIS (no rosto: face_maedb, com a cicatriz na bochecha);
    CABELO LOIRO LONGO e ondulado, repartido de lado, caindo pelos ombros e pelas costas até o meio das escápulas;
  - CAMISA SEM MANGA de RETALHOS QUADRADOS coloridos (vinho, mostarda, azul, verde, cinza) até o quadril, a gola redonda
    alta; os BRAÇOS DE FORA, fortes, com CICATRIZES de corte; o CURATIVO de pano no antebraço esquerdo dela;
  - LUVAS de couro marrom-escuro até o meio do antebraço;
  - o CINTO de couro largo com a ARGOLA de ferro na frente e a tira caída do lado; a MACHADINHA presa no cinto (em
    código: models/vigiliaProps.js → addMaedbProps, junto com o machado de lenhadora na mão);
  - a CALÇA vinho-escura LARGA, presa por FAIXAS nas canelas, e os SAPATOS de couro baixos;
  - dois CORDÕES dourados no pescoço.
A Assombração de Maedb (a Transformação) é o MESMO modelo com o material trocado em código (addMaedbAssombracaoProps).
O Din, o cão dela, é montado em código (models/din.js).
  exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("maedb")
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'maedb.glb'
random.seed(1890)

b = Builder(width=1.0, bulk=1.02, height=0.97)  # ~1,72 m, musculosa
sk = b.sk
H = sk.h
hz = sk['hips'].z
top = 1.55 * H

SKIN = '#ecc4a4'
M = {
    'skin': material('skin_maedb', SKIN, 0.7),
    'face': material('face_maedb', '#ffffff', 0.7),
    'torso': material('patch_maedb', '#ffffff', 0.92),   # a camisa de retalhos (textura)
    'arm': material('arm_maedb', SKIN, 0.7),             # os braços de fora
    'hand': material('glove_maedb', '#3a2a20', 0.6),     # as luvas de couro
    'legs': material('pants_maedb', '#5a1c22', 0.92),    # a calça vinho larga
    'feet': material('shoe_maedb', '#4a3424', 0.7),
}
patch = M['torso']
glove = M['hand']
pants = M['legs']
pants_dk = material('pants_dk_maedb', '#3e1218', 0.92)
leather = material('belt_maedb', '#3a2416', 0.6)
iron = material('iron_maedb', '#4a4642', 0.45, metal=0.7)
gold = material('gold_maedb', '#d8b050', 0.3, metal=0.9)
wrap = material('wrap_maedb', '#d8d0bc', 0.95)      # o curativo e as faixas das canelas
wrap_dk = material('wrap_dk_maedb', '#5a4a3a', 0.95)
scar = material('scar_maedb', '#d89a8a', 0.8)
hairm = material('hair_maedb', '#c8a060', 0.55)
hair_lt = material('hair_lt_maedb', '#e2c486', 0.55)  # as mechas mais claras (o loiro queimado de sol)
sole = material('sole_maedb', '#2a1a10', 0.8)

PREVIEW = {'face_maedb': SKIN, 'patch_maedb': '#6a3a3a'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

# o tronco largo de ombros (musculosa), a cintura marcada
TP = [(-0.11, 0.158), (0.0, 0.156), (0.17, 0.13), (0.36, 0.17), (0.47, 0.184), (0.57, 0.114), (0.63, 0.06)]
hc = b.body(M, TP, arm_r=(0.056, 0.05, 0.04), leg_r=(0.084, 0.066, 0.048), head_r=(0.128, 0.14, 0.154))
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))


def part(name):
    return next(o for o in b.parts if o.name == name)


def body_r(dz):
    pts = [(-0.11, 0.16, 0.135), (0.0, 0.158, 0.132), (0.17, 0.132, 0.118), (0.36, 0.172, 0.142), (0.47, 0.188, 0.148), (0.57, 0.12, 0.094)]
    for (z0, x0, y0), (z1, x1, y1) in zip(pts, pts[1:]):
        if z0 <= dz <= z1:
            t = (dz - z0) / (z1 - z0)
            return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
    return (pts[0][1], pts[0][2]) if dz < pts[0][0] else (pts[-1][1], pts[-1][2])


def on_body(a, dz, off=0.0):
    rx, ry = body_r(dz)
    return Vector((math.sin(a) * (rx * H + off), -math.cos(a) * (ry * H + off), hz + dz * H))


def ring(center, d, r, n=16):
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u1 = d.cross(up).normalized()
    u2 = d.cross(u1).normalized()
    return [center + (u1 * math.cos(a) + u2 * math.sin(a)) * r for a in [j / n * TAU for j in range(n + 1)]]


# ================================================================ a BARRA da camisa de retalhos: desce do cinto até o
# começo da coxa, um pouco aberta (a camisa é larga embaixo), e a GOLA redonda alta
SK = [(hz + 0.04 * H, 0.165, 0.14, 0.0), (hz - 0.04 * H, 0.18, 0.156, 0.004), (hz - 0.17 * H, 0.2, 0.175, 0.008)]
so = b.add('shirtHem', tube([(0, cy * H, z, rx * H, ry * H) for z, rx, ry, cy in SK], 48, cap_start=False, cap_end=False), patch, region='skirt', subdiv=1)
relief(so, lambda p: 0.004 * H * ridge(math.atan2(p.x, -p.y) * 7 + n3(p, 4) * 1.4, 2) * max(0.0, min(1.0, (hz - p.z) / (0.15 * H))))
b.add('collar', rod([on_body(a, 0.61, 0.004 * H) for a in [j / 24 * TAU for j in range(25)]], 0.012 * H, 6, caps=False), patch, region='chest', subdiv=0)
# a CAVA sem manga: a borda do pano em volta do ombro
for s in (1, -1):
    sh = sk['s' + ('L' if s > 0 else 'R')]
    c = sh + Vector((-s * 0.01 * H, 0.0, -0.035 * H))
    b.add(f'armhole{s}', rod(ring(c, Vector((s * 1.0, 0, -0.25)).normalized(), 0.06 * H, 18), 0.008 * H, 5, caps=False), patch, region='chest', subdiv=0)

# ================================================================ os DOIS CORDÕES dourados no pescoço (um curto, um longo)
for k, (dz, drop) in enumerate(((0.6, 0.05), (0.58, 0.11))):
    b.add(f'cord{k}', rod([on_body(a, dz, 0.007 * H) + Vector((0, 0, -drop * H * math.cos(a) ** 4)) for a in [(-0.5 + j / 22) * 1.9 for j in range(23)]], 0.0028 * H, 4), gold, region='chest', subdiv=0)

# ================================================================ BRAÇOS DE FORA: as CICATRIZES de corte (relevo claro),
# as LUVAS de couro até o meio do antebraço e o CURATIVO no antebraço esquerdo dela (+x, lado 'L')
sc = []
for side in ('L', 'R'):
    s_, e, w = sk['s' + side], sk['e' + side], sk['hand' + side]
    d_up = (e - s_).normalized()
    d_fo = (w - e).normalized()
    # cicatrizes: riscos curtos e tortos no braço e no antebraço, por fora
    sgn = 1 if side == 'L' else -1
    for t, ln, tilt in ((0.35, 0.05, 0.6), (0.55, 0.035, -0.4), (0.72, 0.04, 0.9)):
        c = s_.lerp(e, t) + Vector((sgn * 0.05 * H, -0.012 * H, 0))
        dd = (d_up + Vector((0, -tilt, 0))).normalized()
        sc.append(rod([c - dd * ln * 0.5 * H, c + dd * ln * 0.5 * H], 0.0022 * H, 3))
    # a luva: o cano de couro do pulso até o meio do antebraço, com a borda dobrada
    b.add('glove' + side, rod([e.lerp(w, 0.45), e.lerp(w, 0.7), e.lerp(w, 0.98)], [0.047 * H, 0.044 * H, 0.04 * H], 10), glove, region='e' + side, subdiv=0)
    b.add('gloveCuff' + side, rod(ring(e.lerp(w, 0.46), d_fo, 0.05 * H), 0.008 * H, 5, caps=False), glove, region='e' + side, subdiv=0)
    if side == 'L':
        for i in range(4):  # o curativo: voltas de pano claro logo abaixo do cotovelo
            b.add(f'bandage{i}', rod(ring(e.lerp(w, 0.12 + i * 0.065), d_fo, (0.05 + 0.002 * (i % 2)) * H, 14), 0.0075 * H, 4, caps=False), wrap, region='e' + side, subdiv=0)
b.add('scars', merge(*sc), scar, region='torso', subdiv=0)

# ================================================================ o CINTO largo de couro com a ARGOLA de ferro na frente e a
# tira comprida caída do lado direito dela; a segunda tira fina mais baixa, inclinada
for k, (dz, tilt, wd) in enumerate(((0.02, 0.0, 0.02), (-0.04, 0.03, 0.011))):
    rg = []
    for i in range(33):
        a = i / 32 * TAU
        rx, ry = body_r(dz)
        rg.append((math.sin(a) * (rx + 0.034) * H, -math.cos(a) * (ry + 0.034) * H, hz + dz * H + tilt * H * math.sin(a)))
    b.add(f'belt{k}', rod(rg, wd * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), leather, region='torso', subdiv=0)
rc = on_body(-0.1, 0.02, 0.045 * H)
b.add('beltRing', rod([rc + Vector((math.cos(a) * 0.028 * H, -0.004 * H, math.sin(a) * 0.028 * H)) for a in [j / 20 * TAU for j in range(21)]], 0.006 * H, 6, caps=False), iron, region='torso', subdiv=0)
t0 = rc + Vector((-0.02 * H, -0.004 * H, -0.03 * H))
b.add('beltTail', rod([t0, t0 + Vector((-0.012 * H, -0.006 * H, -0.12 * H)), t0 + Vector((-0.006 * H, -0.004 * H, -0.24 * H))], 0.012 * H, 4, flat=(lambda p: Vector((0, -1, 0)), 0.3)), leather, region='torso', subdiv=0)

# ================================================================ a CALÇA LARGA: o volume do pano em volta das coxas e dos
# joelhos (bufante), as FAIXAS de pano escuro apertando as canelas, e os SAPATOS baixos de couro
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    top_leg = Vector((k.x, k.y, hz - 0.06 * H))
    P = Sculpt()
    P.chain([top_leg, top_leg.lerp(k, 0.5), k + Vector((0, -0.01 * H, 0.0)), k.lerp(f, 0.38)], [0.098 * H, 0.1 * H, 0.094 * H, 0.072 * H], step=0.35)
    b.add('pantsPuff' + side, P.mesh(res=0.008, smooth=3, disp=lambda p: 0.005 * H * (ridge(p.z / H * 26 + n3(p, 6) * 2, 2) - 0.4), target=2600), pants, region='leg' + side, subdiv=0)
    for i in range(5):  # as faixas cruzadas na canela
        c = k.lerp(f, 0.42 + i * 0.1)
        rr = (0.06 - 0.004 * i) * H
        b.add(f'shinWrap{side}{i}', rod([c + Vector((math.cos(a) * rr, math.sin(a) * rr, 0.012 * H * math.sin(a + i))) for a in [j / 16 * TAU for j in range(17)]], 0.0075 * H, 4, caps=False), wrap_dk, region='k' + side, subdiv=0)
    B = Sculpt()
    B.ell(f + Vector((0, -0.05 * H, 0.025 * H)), (0.048 * H, 0.105 * H, 0.034 * H))
    B.ell(f + Vector((0, -0.12 * H, 0.02 * H)), (0.042 * H, 0.05 * H, 0.025 * H))
    B.ell(f + Vector((0, 0.01 * H, 0.035 * H)), (0.046 * H, 0.05 * H, 0.04 * H))
    b.add('shoe' + side, B.mesh(res=0.007, smooth=3, target=900), M['feet'], region='k' + side, subdiv=0)
    b.add('shoeSole' + side, sole_part((f.x, f.y - 0.045 * H, f.z - 0.012 * H), (0.094 * H, 0.22 * H, 0.02 * H), bevel=0.006), sole, region='k' + side, subdiv=0)

# ================================================================ CABELO LOIRO LONGO e ONDULADO, repartido de lado (a risca
# do lado esquerdo dela, o volume caindo para a direita), solto pelos ombros e pelas costas. Método do char_bran.py: tudo
# nasce NA SUPERFÍCIE da cabeça (raycast) — a calota contínua colada e as MECHAS onduladas por cima.
_hd = part('head')
_dg = bpy.context.evaluated_depsgraph_get()
_bvh = BVHTree.FromObject(_hd, _dg)
_mw = _hd.matrix_world
_mwi = _mw.inverted()


def on_head(a, el, off):
    """a = ângulo a partir da frente (+ = lado esquerdo dela, +x), el = elevação a partir do equador da cabeça"""
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
    o = _mwi @ (HC + d * 0.6 * H)
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ -d).normalized())
    if hit[0] is None:
        return None
    return _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


def wave_lock(S, top, path_pts, r0, amp, waves, phase=0.0, n=28):
    """uma mecha ONDULADA: segue o caminho e balança de lado (a onda), afinando para a ponta"""
    pts, rr = [], []
    for j in range(n + 1):
        t = j / n
        kk = min(int(t * (len(path_pts) - 1)), len(path_pts) - 2)
        f = t * (len(path_pts) - 1) - kk
        c = path_pts[kk].lerp(path_pts[kk + 1], f)
        d = (path_pts[kk + 1] - path_pts[kk]).normalized()
        side = d.cross(Vector((0, 0, 1)))
        if side.length < 1e-4:
            side = Vector((1, 0, 0))
        side.normalize()
        c = c + side * math.sin(phase + t * waves * TAU) * amp * min(1.0, t * 3)
        pts.append(c)
        rr.append(r0 * (1.0 - 0.6 * t))
    S.chain(pts, rr, step=0.45)


Hr = Sculpt()
# a CALOTA contínua: cobre o alto, os lados e a nuca; a testa e o rosto livres
for i in range(30):
    for j in range(8):
        a = (i / 30 - 0.5) * TAU
        el = -0.4 + 1.3 * j / 7
        if math.cos(a) > 0.5 and el < 0.6:
            continue
        q = on_head(a, el, (0.024 if el > 0.3 else 0.028) * H)
        if q:
            Hr.ell(q, (0.034 * H, 0.034 * H, 0.03 * H))
# o ALTO da cabeça (a calota acima de 0,9 rad), senão o couro aparece por cima
for i in range(14):
    for el in (1.1, 1.3, 1.5):
        q = on_head((i / 14 - 0.5) * TAU, el, 0.024 * H)
        if q:
            Hr.ell(q, (0.036 * H, 0.036 * H, 0.028 * H))
# a RISCA de lado: o volume da frente penteado para a direita dela, caindo pela têmpora
for k in range(6):
    # nasce no alto (a risca) e VARRE de lado COLADA na cabeça até a têmpora direita: a testa e os olhos ficam à mostra
    a0, e0 = 0.35 - 0.12 * k, 0.98 - 0.02 * k
    a1, e1 = -0.75 - 0.1 * k, 0.3 - 0.04 * k
    q = on_head(a0, e0, 0.026 * H)
    m = on_head((a0 + a1) / 2, (e0 + e1) / 2 + 0.12, 0.036 * H)
    t = on_head(a1, e1, 0.03 * H)
    if q and m and t:
        end = t + Vector((-0.012 * H, 0.004 * H, -0.07 * H))
        wave_lock(Hr, q, [q, m, t, end], 0.024 * H, 0.006 * H, 0.8, phase=k)
locks = []
# as MECHAS LONGAS da frente, caindo por cima dos ombros até o peito (mais do lado direito dela, -x)
for s_ in (1, -1):
    for k in range(4 if s_ < 0 else 3):
        q = on_head(s_ * (1.0 + 0.14 * k), -0.05 - 0.05 * k, 0.02 * H)
        if not q:
            continue
        p1 = q + Vector((s_ * 0.04 * H, -0.02 * H, -0.1 * H))
        p2 = Vector((sk['s' + ('L' if s_ > 0 else 'R')].x * 0.95, sk['s' + ('L' if s_ > 0 else 'R')].y - 0.07 * H, sk['s' + ('L' if s_ > 0 else 'R')].z + 0.03 * H))
        p2 = p2 + Vector((-s_ * 0.012 * H * k, -0.012 * H * k, 0))
        end = p2 + Vector((-s_ * 0.02 * H, -0.04 * H, -(0.24 + 0.03 * (k % 2)) * H))
        wave_lock(Hr, q, [q, p1, p2, end], 0.024 * H, 0.016 * H, 2.2, phase=k * 1.3)
# as de TRÁS: um véu de mechas onduladas até o meio das escápulas
for k in range(13):
    a = math.pi + (k / 12 - 0.5) * 2.6
    q = on_head(a, -0.05 + 0.08 * math.cos(k * 1.7), 0.02 * H)
    if not q:
        continue
    out = Vector((math.sin(a), -math.cos(a), 0)).normalized()
    p1 = q + out * 0.05 * H + Vector((0, 0, -0.12 * H))
    p2 = p1 + out * 0.03 * H + Vector((0, 0.02 * H, -0.16 * H))
    end = p2 + Vector((0, 0.02 * H, -(0.16 + 0.05 * random.random()) * H))
    wave_lock(Hr, q, [q, p1, p2, end], 0.03 * H, 0.018 * H, 2.0, phase=k * 0.9)
Hr.ell(Vh(0, -0.17, -0.05), (0.1 * H, 0.08 * H, 0.14 * H), neg=True)  # o rosto livre


def strands(p):
    return 0.0024 * H * (ridge(math.atan2(p.x - HC.x, p.y - HC.y) * 22 + p.z / H * 8, 2) - 0.4) + 0.0012 * H * n3(p, 90)


b.add('prop_hairWaves', Hr.mesh(res=0.0055, smooth=2, disp=strands, target=10000), hairm, region='head', subdiv=0)
# as mechas claras por cima (o loiro queimado de sol): fios finos sobre a calota e nas pontas
hl = []
for k in range(24):
    a = random.uniform(-math.pi, math.pi)
    if math.cos(a) > 0.5:
        continue
    q = on_head(a, random.uniform(0.2, 1.1), 0.036 * H)
    if q:
        d = Vector((math.sin(a), -math.cos(a), 0)).normalized()
        hl.append(rod([q, q + d * 0.03 * H + Vector((0, 0, -0.05 * H)), q + d * 0.05 * H + Vector((0, 0, -0.12 * H))], [0.006 * H, 0.004 * H, 0.0015 * H], 4))
b.add('prop_hairLight', merge(*hl), hair_lt, region='head', subdiv=0)
b.group('prop_hair', 'prop_hair')

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'maedb.blend'), check_existing=False)
