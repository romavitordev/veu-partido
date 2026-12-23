"""
MARBAN — A Vigília (Treb Ciach, Irlanda, 890), o druida, mestre do Mael — public/models/marban.glb.
Referências: as duas artes da wiki "Marban" (FRENTE e COSTAS, mandadas pelo dono em 2026-11-29) e lore/A-VIGILIA.md.
  - velho alto (~1,80 m), corpo largo sob o manto; o rosto (face_marban): rugas, verrugas, OLHOS AZUIS (cânone) e o
    esquerdo meio fechado;
  - a BARBA ENORME até o cinto, ondulada: o meio ruivo-escuro e as laterais GRISALHAS;
  - o CABELO puxado para trás (a testa alta), preso num COQUE no alto da nuca, e as ONDAS ruivas e grisalhas descendo
    pelas costas POR CIMA da manta de folhas até o meio das costas;
  - a COROA: a faixa de corda trançada na testa com o OLHO de pedra turquesa no meio e os dois CHIFRES de galhada (cor
    de osso, com pontas) saindo dos lados, amarrados com folhinhas;
  - a MANTA DE FOLHAS: grande e cheia, cobrindo os ombros e o alto dos braços;
  - o MANTO verde-acinzentado escuro até o chão, a barra larga arrastando, terrosa; as MANGAS muito LARGAS e compridas,
    com as pontas RASGADAS e queimadas de ocre; o REMENDO quadrado costurado atrás da manga direita;
  - o CINTO de couro com a fivela na cintura; a faixa VERDE-MUSGO baixa no quadril, na diagonal, com as pontas pingando,
    amarrada atrás do lado direito; atrás, a BOLSA de couro e os CRISTAIS vermelho e verde pendurados;
  - a faixa LARANJA-PÊSSEGO no ombro esquerdo, caindo pela frente-esquerda até o chão e escurecendo em VERMELHO
    rasgado embaixo;
  - o CAJADO torto com o castão, o pano branco e a ametista pendurada fica em código (vigiliaProps.js → addMarbanProps).
MARBAN — TUATHA DÉ DANANN (a Transformação, a forma real do ep. 2) é o MESMO modelo: tudo desbota em preto e cinza, o
cabelo e a barba ficam brancos, mais alto e os dedos longos — trocado em código (addMarbanTuathaProps).
  exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("marban")
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'marban.glb'
random.seed(2301)

b = Builder(width=1.0, bulk=0.98, height=1.0)  # ~1,80 m
sk = b.sk
H = sk.h
hz = sk['hips'].z
top = 1.55 * H

SKIN = '#e2b494'
robe = material('robe_marban', '#2e3c34', 0.92)
M = {
    'skin': material('skin_marban', SKIN, 0.78),
    'face': material('face_marban', '#ffffff', 0.78),
    'torso': robe,
    'arm': robe,
    'hand': material('skin_marban', SKIN, 0.78),
    'legs': robe,
    'feet': material('shoe_marban', '#3a2818', 0.8),
}
robe_dk = material('robe_marban_dk', '#1e2824', 0.95)
hem = material('hem_marban', '#4a3424', 0.95)           # a barra terrosa arrastando
ochre = material('rag_marban', '#a8783a', 0.9)          # as pontas queimadas das mangas
sashg = material('sash_marban_green', '#6a8a34', 0.9)   # a faixa verde-musgo
moss = material('moss_marban', '#4a6a24', 0.9)
sasho = material('sash_marban_orange', '#d0844a', 0.88) # a faixa pêssego do ombro
sashr = material('sash_marban_red', '#8a2a22', 0.88)    # e o vermelho rasgado embaixo
leather = material('belt_marban', '#3a2418', 0.6)
brass = material('buckle_marban', '#8a7a5a', 0.4, metal=0.6)
pouchm = material('pouch_marban', '#6a4a32', 0.8)
cryr = material('crystal_marban_red', '#c8302a', 0.25)
cryg = material('crystal_marban_green', '#9ac8a0', 0.25)
patchm = material('patch_marban', '#26302c', 0.95)
leaf = material('leaf_marban', '#6a8a4a', 0.8)
leaf_lt = material('leaf_marban_lt', '#8aa862', 0.8)
leaf_dk = material('leaf_marban_dk', '#3e5a32', 0.85)
rope = material('crown_marban', '#5a4430', 0.8)          # a faixa de corda trançada
antler = material('antler_marban', '#bca88a', 0.7)       # a galhada cor de osso
eyew = material('crowneye_marban', '#e8e0d0', 0.4)       # o aro do olho de pedra
eyei = material('crowneye_marban_iris', '#2a9aa8', 0.25)  # a pedra turquesa
hairm = material('hair_marban', '#7a3a22', 0.75)
greym = material('hair_marban_grey', '#a8a094', 0.8)    # as mechas grisalhas

PREVIEW = {'face_marban': SKIN}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

TP = [(-0.11, 0.158), (0.0, 0.156), (0.17, 0.14), (0.36, 0.162), (0.47, 0.172), (0.57, 0.11), (0.63, 0.058)]
hc = b.body(M, TP, arm_r=(0.048, 0.044, 0.036), leg_r=(0.074, 0.058, 0.044), head_r=(0.128, 0.14, 0.158))
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))


def part(name):
    return next(o for o in b.parts if o.name == name)


# ================================================================ o MANTO até o chão: a saia larga com as pregas fundas,
# abrindo embaixo e ARRASTANDO (a barra larga e terrosa espalhada no chão)
SK = [(hz + 0.08 * H, 0.176, 0.144, 0.0), (hz - 0.05 * H, 0.192, 0.158, 0.004), (hz - 0.3 * H, 0.214, 0.182, 0.01),
      (hz - 0.55 * H, 0.24, 0.21, 0.018), (0.14 * H, 0.27, 0.246, 0.03), (0.04 * H, 0.3, 0.282, 0.04), (0.006 * H, 0.33, 0.31, 0.05)]
so = b.add('robeSkirt', tube([(0, cy * H, z, rx * H, ry * H) for z, rx, ry, cy in SK], 56, cap_start=False, cap_end=False), robe, region='skirt', subdiv=1)


def robe_relief(p):
    k = max(0.0, min(1.0, (hz - p.z) / (0.9 * H)))
    return (0.003 + 0.015 * k) * H * ridge(math.atan2(p.x, -p.y) * 8 + n3(p, 4) * 1.4, 2)


relief(so, robe_relief)
b.add('robeSkirtIn', tube([(0, cy * H, z, rx * H * 0.96, ry * H * 0.96) for z, rx, ry, cy in SK[3:]], 56, cap_start=False, cap_end=False), robe_dk, region='skirt', subdiv=0)
# a BARRA terrosa: um anel largo e irregular arrastando no chão
HM = [(0.06 * H, 0.296, 0.278, 0.04), (0.025 * H, 0.322, 0.302, 0.046), (0.004 * H, 0.352, 0.33, 0.052)]
hm = b.add('robeHem', tube([(0, cy * H, z, rx * H * 1.01, ry * H * 1.01) for z, rx, ry, cy in HM], 56, cap_start=False, cap_end=False), hem, region='skirt', subdiv=0)
relief(hm, lambda p: 0.012 * H * ridge(math.atan2(p.x, -p.y) * 8 + n3(p, 4) * 1.4, 2))

# ================================================================ as MANGAS MUITO LARGAS: do ombro abrindo em sino até
# passar do pulso, a boca enorme com as pontas RASGADAS, mais compridas embaixo e queimadas de ocre
for side in ('L', 'R'):
    s_, e, w = sk['s' + side], sk['e' + side], sk['hand' + side]
    b.add('sleeveUp' + side, rod([s_.lerp(e, 0.1), s_.lerp(e, 0.6), e], [0.064 * H, 0.066 * H, 0.074 * H], 12), robe, region='arm' + side, subdiv=0)
    b.add('sleeve' + side, rod([e, e.lerp(w, 0.4), e.lerp(w, 0.78), e.lerp(w, 0.96)], [0.072 * H, 0.09 * H, 0.104 * H, 0.11 * H], 16, caps=False), robe, region='e' + side, subdiv=0)
    d = (w - e).normalized()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u1 = d.cross(up).normalized()
    u2 = d.cross(u1).normalized()
    rag, tip = [], []
    for j in range(18):  # as tiras rasgadas
        a = j / 18 * TAU + random.uniform(-0.08, 0.08)
        rv = u1 * math.cos(a) + u2 * math.sin(a)
        c = e.lerp(w, 0.94) + rv * 0.106 * H
        low = max(0.0, -rv.z)  # as de baixo caem mais
        out = Vector((1.0 if e.x > 0 else -1.0, 0.0, 0.0))
        if rv.dot(out) < 0.35:
            continue  # só do lado de FORA da manga (em volta toda, com o braço dobrado, as tiras viravam uma coroa)
        ln = (0.05 + 0.14 * low + 0.04 * random.random()) * H
        p1 = c + d * ln * 0.3 + Vector((0, 0, -ln * 0.5))
        p2 = c + d * ln * 0.35 + Vector((0, 0, -ln))
        rag.append(rod([c, p1], [0.022 * H, 0.016 * H], 4, flat=((lambda p, ee=e: (p - ee).normalized()), 0.3)))
        tip.append(rod([p1, p2], [0.016 * H, 0.002 * H], 4, flat=((lambda p, ee=e: (p - ee).normalized()), 0.3)))
    b.add('sleeveRag' + side, merge(*rag), robe_dk, region='e' + side, subdiv=0)
    b.add('sleeveRagTip' + side, merge(*tip), ochre, region='e' + side, subdiv=0)
# o REMENDO quadrado costurado atrás da manga direita dele (−x)
eR, wR = sk['eR'], sk['handR']
pc = eR.lerp(wR, 0.25) + Vector((-0.04 * H, 0.09 * H, 0.0))
b.add('sleevePatch', box(tuple(pc), (0.012 * H, 0.08 * H, 0.09 * H), bevel=0.002), patchm, region='eR', subdiv=0)

# ================================================================ o CINTO de couro com a fivela, na cintura
rb = [(math.sin(a) * 0.168 * H, -math.cos(a) * 0.138 * H, hz + 0.13 * H) for a in [i / 32 * TAU for i in range(33)]]
b.add('belt', rod(rb, 0.014 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), leather, region='torso', subdiv=0)
b.add('buckle', box((0.0, -0.142 * H, hz + 0.13 * H), (0.05 * H, 0.012 * H, 0.032 * H), bevel=0.003), brass, region='torso', subdiv=0)

# ================================================================ a faixa VERDE-MUSGO baixa no quadril, na diagonal (mais
# alta do lado direito dele, −x), com o NÓ atrás à direita, as pontas penduradas e o musgo pingando da borda
def sash_z(a):
    return hz - 0.03 * H - 0.07 * H * (0.5 + 0.5 * math.sin(a))


def sash_r(a):
    z = sash_z(a)
    t = max(0.0, min(1.0, (hz - 0.05 * H - z) / (0.25 * H)))
    return (0.2 + 0.024 * t) * H, (0.166 + 0.026 * t) * H


ring = []
for i in range(49):
    a = i / 48 * TAU
    rx, ry = sash_r(a)
    ring.append((math.sin(a) * rx, -math.cos(a) * ry, sash_z(a)))
b.add('sashGreen', rod(ring, 0.056 * H, 8, caps=False, flat=(outward((0, 0)), 0.42)), sashg, region='skirt', subdiv=0)
drip = []
for i in range(40):
    a = i / 40 * TAU + random.uniform(-0.05, 0.05)
    rx, ry = sash_r(a)
    c = Vector((math.sin(a) * rx * 1.02, -math.cos(a) * ry * 1.02, sash_z(a) - 0.035 * H))
    ln = (0.02 + 0.06 * random.random() ** 2) * H
    drip.append(rod([c, c + Vector((0, 0, -ln))], [0.007 * H, 0.002 * H], 4))
b.add('sashMoss', merge(*drip), moss, region='skirt', subdiv=0)
ka = -2.25  # o nó atrás, do lado direito dele
krx, kry = sash_r(ka)
kn = Vector((math.sin(ka) * krx * 1.06, -math.cos(ka) * kry * 1.06, sash_z(ka)))
b.add('sashKnot', ellipsoid(tuple(kn), (0.035 * H, 0.03 * H, 0.03 * H), 10, 8), sashg, region='skirt', subdiv=0)
tails = []
for dx, ln in ((-0.02, 0.2), (0.025, 0.15)):
    st = kn + Vector((dx * H, 0.01 * H, -0.02 * H))
    tails.append(rod([st, st + Vector((dx * 0.5 * H, 0.012 * H, -ln * 0.5 * H)), st + Vector((dx * H, 0.016 * H, -ln * H))], [0.03 * H, 0.026 * H, 0.012 * H], 6, flat=((lambda p: Vector((0, 1, 0))), 0.25)))
b.add('sashTails', merge(*tails), sashg, region='skirt', subdiv=0)
# atrás: a BOLSA de couro amarrada no cinto e os CRISTAIS vermelho e verde pendurados em cordões
bp = Vector((-0.04 * H, 0.155 * H, hz + 0.02 * H))
P = Sculpt()
P.ell(bp, (0.045 * H, 0.03 * H, 0.06 * H))
P.ell(bp + Vector((0, 0, 0.055 * H)), (0.022 * H, 0.02 * H, 0.02 * H))
b.add('pouch', P.mesh(res=0.005, smooth=2, target=1200), pouchm, region='skirt', subdiv=0)
b.add('pouchCord', rod([Vector((-0.03 * H, 0.15 * H, hz + 0.13 * H)), bp + Vector((0, 0, 0.065 * H))], 0.004 * H, 4), leather, region='skirt', subdiv=0)
for cx, cz, mat in ((-0.12 * H, hz - 0.02 * H, cryr), (-0.1 * H, hz - 0.08 * H, cryg)):
    c = Vector((cx, 0.16 * H, cz))
    b.add('crystalCord%d' % int(cz * 1000), rod([Vector((cx + 0.01 * H, 0.15 * H, hz + 0.13 * H)), c], 0.0025 * H, 4), leather, region='skirt', subdiv=0)
    b.add('crystal%d' % int(cz * 1000), ellipsoid(tuple(c + Vector((0, 0, -0.02 * H))), (0.016 * H, 0.012 * H, 0.028 * H), 6, 4), mat, region='skirt', subdiv=0)

# ================================================================ a faixa PÊSSEGO no ombro esquerdo dele (+x): larga, caindo
# pela frente-esquerda do manto até o chão e virando VERMELHO rasgado embaixo; atrás, desce enrolada no braço
_sk = next(o for o in b.parts if o.name == 'robeSkirt')
_sbvh = BVHTree.FromObject(_sk, bpy.context.evaluated_depsgraph_get())
_smw, _smwi = _sk.matrix_world, _sk.matrix_world.inverted()


def on_skirt(a, z, off):
    d = Vector((math.sin(a), -math.cos(a), 0))
    hit = _sbvh.ray_cast(_smwi @ (Vector((0, 0, z)) + d * 0.8 * H), (_smwi.to_3x3() @ -d).normalized())
    if hit[0] is None:
        return None
    return _smw @ hit[0] + d * off


sL = sk['sL']
ang = 0.55  # a frente-esquerda
upper = [sL + Vector((-0.02 * H, -0.02 * H, 0.045 * H)), sL + Vector((0.01 * H, -0.08 * H, -0.02 * H)),
         sL + Vector((0.025 * H, -0.12 * H, -0.12 * H))]
lower = [on_skirt(ang, z, 0.016 * H) for z in [hz + 0.04 * H, hz - 0.2 * H, hz - 0.45 * H, 0.3 * H, 0.16 * H, 0.04 * H]]
lower = [p for p in lower if p]
STW = 0.06 * H


def sash_flat(p):
    return Vector((math.sin(ang), -math.cos(ang), 0))


b.add('sashOrange', rod(upper + lower[:4], [STW * 0.7] + [STW] * (len(upper) + 3), 6, flat=(sash_flat, 0.22)), sasho, region='skirt', weight_fn=lambda p: ({'sL': 0.5, 'chest': 0.5} if p.z > hz + 0.25 * H else auto_weights(sk, p, 'skirt')), subdiv=0)
b.add('sashOrangeRed', rod(lower[3:], [STW, STW * 1.05, STW * 1.1], 6, flat=(sash_flat, 0.22)), sashr, region='skirt', subdiv=0)
rr = []
for k in range(7):  # as pontas rasgadas vermelhas arrastando
    c = lower[-1] + Vector(((k - 3) * 0.016 * H * math.cos(ang), -(k - 3) * 0.016 * H * math.sin(ang) * 0.3, 0))
    rr.append(rod([c, c + Vector((0, -0.01 * H, -(0.02 + 0.03 * random.random()) * H))], [0.012 * H, 0.002 * H], 4))
b.add('sashOrangeRag', merge(*rr), sashr, region='skirt', subdiv=0)
# atrás: a faixa desce do ombro pelas costas até a cintura, do lado esquerdo
back = [sL + Vector((-0.03 * H, 0.03 * H, 0.04 * H)), sL + Vector((-0.02 * H, 0.1 * H, -0.06 * H)), sL + Vector((-0.04 * H, 0.13 * H, -0.2 * H)), Vector((0.12 * H, 0.15 * H, hz + 0.16 * H))]
b.add('sashOrangeBack', rod(back, [STW * 0.7, STW, STW, STW * 0.8], 6, flat=((lambda p: Vector((0.3, 1, 0)).normalized()), 0.22)), sasho, region='torso', subdiv=0)

# ================================================================ a MANTA DE FOLHAS: grande e cheia, do pescoço até o meio
# do braço, as folhas em várias camadas (verde-sálvia, claras por cima, escuras por baixo)
la, lb, lc = [], [], []
ROWS = 9
for k in range(ROWS):
    v = k / (ROWS - 1)
    z = 1.68 * H - v * 0.27 * H
    rx = (0.12 + 0.24 * math.sin(min(1.0, v / 0.55) * math.pi / 2)) * H
    ry = (0.11 + 0.14 * math.sin(min(1.0, v / 0.55) * math.pi / 2)) * H
    n = 30 + int(30 * v)
    for i in range(n):
        a = TAU * (i + 0.5 * (k % 2)) / n + random.uniform(-0.05, 0.05)
        out = Vector((math.sin(a), -math.cos(a), 0))
        side = abs(math.sin(a))
        root = Vector((math.sin(a) * rx, -math.cos(a) * ry + 0.01 * H, z - 0.04 * H * side * v))
        d = (out * (0.75 - 0.3 * v) + Vector((random.uniform(-0.2, 0.2), 0, -0.5 - 0.45 * v))).normalized()
        L = (0.09 + 0.05 * v) * H * random.uniform(0.85, 1.2)
        wd = 0.03 * H
        pts = [root, root + d * L * 0.3 + Vector((0, 0, 0.008 * H)), root + d * L * 0.7, root + d * L + Vector((0, 0, -0.01 * H))]
        nf = (lambda o: (lambda p: (o + Vector((0, 0, 0.6))).normalized()))(out)
        r_ = random.random()
        bucket = lc if (v > 0.75 and r_ < 0.5) or r_ < 0.15 else lb if r_ < 0.45 else la
        bucket.append(rod(pts, [wd * 0.25, wd, wd * 0.7, wd * 0.05], 6, flat=(nf, 0.14)))


def mantle_w(p):
    side = 'L' if p.x > 0 else 'R'
    wa = smoothstep(0.16 * H, 0.3 * H, abs(p.x)) * 0.55
    return {'s' + side: wa, 'chest': 1 - wa}


b.add('leafMantleA', merge(*la), leaf, region='chest', weight_fn=mantle_w, subdiv=0)
b.add('leafMantleB', merge(*lb), leaf_lt, region='chest', weight_fn=mantle_w, subdiv=0)
b.add('leafMantleC', merge(*lc), leaf_dk, region='chest', weight_fn=mantle_w, subdiv=0)

# ================================================================ o rosto e a cabeça (tudo nasce na superfície da cabeça)
_hd = part('head')
_dg = bpy.context.evaluated_depsgraph_get()
_bvh = BVHTree.FromObject(_hd, _dg)
_mw = _hd.matrix_world
_mwi = _mw.inverted()


def on_head(a, el, off):
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
    o = _mwi @ (HC + d * 0.6 * H)
    hit = _bvh.ray_cast(o, (_mwi.to_3x3() @ -d).normalized())
    if hit[0] is None:
        return None
    return _mw @ hit[0] + (_mw.to_3x3() @ hit[1]).normalized() * off


# ================================================================ a COROA: a faixa de CORDA trançada na testa (dois fios
# torcidos), o OLHO de pedra turquesa no meio e a GALHADA cor de osso dos dois lados, com folhinhas amarradas
band1, band2 = [], []
for j in range(49):
    a = j / 48 * TAU
    el = 0.5 + 0.1 * max(0.0, math.cos(a))
    q1 = on_head(a, el + 0.012 * math.sin(a * 22), 0.028 * H)
    q2 = on_head(a, el - 0.012 * math.sin(a * 22), 0.028 * H)
    if q1 and q2:
        band1.append(q1)
        band2.append(q2)
b.add('prop_crownBand', merge(rod(band1, 0.009 * H, 5, caps=False), rod(band2, 0.009 * H, 5, caps=False)), rope, region='head', subdiv=0)
cr, lv = [], []
for s in (1, -1):
    q = on_head(s * 1.35, 0.55, 0.03 * H)  # nos lados da cabeça, por cima das orelhas
    if not q:
        continue
    o = Vector((s, 0.05, 0))
    p1 = q + (o * 0.5 + Vector((0, 0, 0.6))).normalized() * 0.07 * H
    p2 = p1 + (o * 0.8 + Vector((0, -0.05, 0.6))).normalized() * 0.1 * H
    p3 = p2 + (o * 0.35 + Vector((0, 0, 1))).normalized() * 0.1 * H
    p4 = p3 + (o * -0.1 + Vector((0, 0.03, 1))).normalized() * 0.07 * H
    cr.append(rod([q, p1, p2, p3, p4], [0.017 * H, 0.015 * H, 0.012 * H, 0.009 * H, 0.002 * H], 7))
    for base_, dd, ln in ((p1, (-s * 0.25, -0.15, 1), 0.08), (p2, (s * 0.3, -0.1, 1), 0.09), (p3, (s * 0.9, 0, 0.5), 0.06)):
        mid = base_ + Vector(dd).normalized() * ln * 0.55 * H
        cr.append(rod([base_, mid, base_ + Vector(dd).normalized() * ln * H + Vector((0, 0, 0.01 * H))], [0.008 * H, 0.006 * H, 0.0015 * H], 5))
    for k in range(5):  # as folhinhas amarradas na base
        c = q.lerp(p1, 0.4 + 0.1 * k) + Vector((0, -0.01 * H, 0))
        dd = Vector((random.uniform(-1, 1), -0.6, random.uniform(-0.2, 1))).normalized()
        lv.append(rod([c, c + dd * 0.018 * H, c + dd * 0.035 * H], [0.003 * H, 0.009 * H, 0.0015 * H], 5, flat=((lambda p, ddd=dd: ddd.cross(Vector((0, 0, 1))).normalized() if abs(ddd.z) < 0.95 else Vector((1, 0, 0))), 0.2)))
b.add('prop_crownAntlers', merge(*cr), antler, region='head', subdiv=0)
b.add('prop_crownLeaves', merge(*lv), leaf, region='head', subdiv=0)
qe = on_head(0.0, 0.6, 0.036 * H)
if qe:
    nrm = (qe - HC).normalized()
    b.add('prop_crownEye', ellipsoid(tuple(qe), (0.026 * H, 0.012 * H, 0.018 * H), 12, 8), eyew, region='head', subdiv=0)
    b.add('prop_crownEyeIris', ellipsoid(tuple(qe + nrm * 0.009 * H), (0.016 * H, 0.007 * H, 0.013 * H), 12, 8), eyei, region='head', subdiv=0)
b.group('prop_crown', 'prop_crown')

# ================================================================ o CABELO: puxado para trás (a testa alta livre), o COQUE no
# alto da nuca e as ONDAS descendo pelas costas POR CIMA da manta até o meio das costas — ruivo e grisalho misturados


def strands(p):
    return 0.0026 * H * (ridge(math.atan2(p.x - HC.x, p.y - HC.y) * 20 + n3(p, 30), 2) - 0.4)


def waves(p):
    return 0.004 * H * (ridge(p.z / H * 40 + p.x / H * 10 + n3(p, 12) * 2, 2) - 0.4)


Hr = Sculpt()
for i in range(30):
    for el in [-0.25 + 1.85 * j / 10 for j in range(11)]:
        a = (i / 30 - 0.5) * TAU
        if math.cos(a) > 0.2 and el < 0.78:
            continue  # a testa alta e o rosto livres (o cabelo puxado para trás)
        if math.cos(a) > -0.1 and el < 0.1:
            continue  # as orelhas e as bochechas
        q = on_head(a, el, (0.018 if el > 0.3 else 0.014) * H)
        if q:
            Hr.ell(q, (0.03 * H, 0.03 * H, 0.024 * H))
bun = on_head(math.pi, 0.72, 0.04 * H)
if bun:
    Hr.ell(bun, (0.055 * H, 0.045 * H, 0.045 * H))
b.add('prop_hairCap', Hr.mesh(res=0.0055, smooth=2, disp=strands, target=6000), hairm, region='head', subdiv=0)
if bun:
    b.add('prop_hairBunTie', rod([bun + Vector((math.cos(t) * 0.05 * H, math.sin(t) * 0.012 * H - 0.02 * H, math.sin(t) * 0.04 * H)) for t in [k / 16 * TAU for k in range(17)]], 0.006 * H, 4, caps=False), rope, region='head', subdiv=0)
# as ONDAS das costas: uma cortina larga da nuca, por cima da manta, até o meio das costas
Wv = Sculpt()
Gv = Sculpt()
NB = 17
for i in range(NB):
    u = i / (NB - 1) - 0.5
    a = math.pi + u * 2.4
    q = on_head(a, 0.05 + 0.1 * (1 - abs(u) * 2), 0.01 * H)
    if not q:
        continue
    x0 = u * 0.24 * H
    ph = i * 1.3
    wav = lambda t: Vector((0.014 * H * math.sin(t * 14 + ph), 0.008 * H * math.cos(t * 11 + ph), 0))
    pts = [q,
           Vector((x0 * 0.9, 0.2 * H, top + 0.06 * H)) + wav(0.15),
           Vector((x0 * 1.1, 0.29 * H, top - 0.06 * H)) + wav(0.3),
           Vector((x0 * 1.15, 0.27 * H, top - 0.2 * H)) + wav(0.5),
           Vector((x0 * 1.1, 0.22 * H, top - 0.34 * H)) + wav(0.7),
           Vector((x0 * 1.0, 0.19 * H, top - (0.46 + 0.05 * math.cos(i * 2.1)) * H)) + wav(1.0)]
    (Gv if i % 3 == 1 else Wv).chain(pts, [0.024 * H, 0.032 * H, 0.034 * H, 0.03 * H, 0.024 * H, 0.006 * H], step=0.4)
# as ondas dos lados, atrás das orelhas, caindo atrás dos ombros (a frente fica com a barba)
for s in (1, -1):
    for k in range(3):
        q = on_head(s * (1.75 + 0.25 * k), 0.15, 0.01 * H)
        if not q:
            continue
        sh = sk['s' + ('L' if s == 1 else 'R')]
        pts = [q, Vector((s * 0.12 * H, 0.06 * H + 0.03 * k * H, sh.z + 0.1 * H)), Vector((s * (0.17 + 0.02 * k) * H, 0.16 * H + 0.03 * k * H, sh.z - 0.02 * H)),
               Vector((s * (0.18 + 0.02 * k) * H, 0.2 * H, sh.z - 0.2 * H))]
        (Gv if k == 1 else Wv).chain(pts, [0.024 * H, 0.03 * H, 0.028 * H, 0.006 * H], step=0.4)


def back_w(p):
    return {'chest': 0.7, 'hd': 0.3} if p.z > top - 0.05 * H else {'chest': 1.0}


b.add('prop_hairWaves', Wv.mesh(res=0.006, smooth=2, disp=waves, target=9000), hairm, region='chest', weight_fn=back_w, subdiv=0)
b.add('prop_hairWavesGrey', Gv.mesh(res=0.006, smooth=2, disp=waves, target=5000), greym, region='chest', weight_fn=back_w, subdiv=0)
b.group('prop_hair', 'prop_hair')

# ================================================================ a BARBA ENORME até o cinto: ondulada, larga embaixo, o meio
# ruivo-escuro e as laterais grisalhas (dois volumes que se encostam); o bigode caído
Bd = Sculpt()
Bg = Sculpt()
for k in range(25):
    u = (k / 24 - 0.5)
    a = u * 2.3
    el = -0.52 + 0.3 * abs(u * 2) ** 1.6  # do queixo sobe pelas bochechas, sem passar das maçãs (o rosto livre)
    q = on_head(a, el, 0.004 * H)
    if not q:
        continue
    ln = (0.5 - 0.16 * abs(u * 2)) * H  # até o cinto
    ph = k * 1.7
    wv = lambda t: Vector((0.012 * H * math.sin(t * 13 + ph), 0.006 * H * math.cos(t * 9 + ph), 0))
    spread = u * 0.11 * H
    pts = [q,
           q + Vector((spread * 0.3, -0.045 * H, -ln * 0.18)) + wv(0.2),
           q + Vector((spread * 0.6, -0.06 * H, -ln * 0.42)) + wv(0.45),
           q + Vector((spread * 0.8, -0.06 * H, -ln * 0.7)) + wv(0.7),
           q + Vector((spread * 0.85, -0.05 * H, -ln)) + wv(1.0)]
    (Bg if k % 3 == 1 or abs(u) > 0.44 else Bd).chain(pts, [0.03 * H, 0.04 * H, 0.04 * H, 0.032 * H, 0.008 * H], step=0.4)
for B_ in (Bd, Bg):
    B_.ell(Vh(0, -0.16, -0.035), (0.045 * H, 0.04 * H, 0.025 * H), neg=True)  # a boca livre


def beard_d(p):
    return 0.004 * H * (ridge(p.x / H * 55 + n3(p, 30) * 1.5, 2) - 0.4) + 0.003 * H * (ridge(p.z / H * 30 + n3(p, 10), 2) - 0.5)


b.add('prop_beardMass', Bd.mesh(res=0.0055, smooth=2, disp=beard_d, target=9000), hairm, region='head', subdiv=0)
b.add('prop_beardGrey', Bg.mesh(res=0.0055, smooth=2, disp=beard_d, target=7000), greym, region='head', subdiv=0)
bd = []
for s in (1, -1):  # o bigode caído nos cantos
    q = on_head(s * 0.2, -0.12, 0.012 * H)
    if q:
        bd.append(rod([q - Vector((s * 0.016 * H, 0, 0)), q + Vector((s * 0.03 * H, -0.014 * H, -0.03 * H)), q + Vector((s * 0.04 * H, -0.02 * H, -0.09 * H))], [0.013 * H, 0.013 * H, 0.003 * H], 5))
b.add('prop_beardMustache', merge(*bd), hairm, region='head', subdiv=0)
b.group('prop_beard', 'prop_beard')

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'marban.blend'), check_existing=False)
