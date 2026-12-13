"""
CAÍTO ROCHA — PSIKOLERA (Hexatombe), o SACRIFÍCIO DO RANCOR — public/models/caito.glb.
Referências: wiki "Caíto Rocha" e as artes de corpo inteiro (frente com o revólver, de costas, e "Caíto Transformado"):
  - 19 anos, MAGRO, pálido, um pouco curvado; o cabelo PRETO REPICADO (wolf cut), repartido do lado, caindo até o meio
    das costas, com mechas soltas no rosto e o GRAMPO verde do lado direito; os óculos RETANGULARES pretos (em código); o
    delineador, os piercings, os brincos e o Estigma do Rancor rachado na testa (face_caito); as CORRENTES no pescoço;
  - a CAMISETA PRETA OVERSIZED da PSIKOLERA, manga até o cotovelo, o logo VERMELHO de metal na frente e o SETLIST nas
    costas (tee_caito); as MUNHEQUEIRAS DE SPIKES e as contas vermelhas nos pulsos;
  - DOIS CINTOS: o preto de tachas e o marrom-avermelhado com os BOTTONS e a borla vermelha;
  - a CALÇA verde-oliva LARGA rasgada nos joelhos (pants_caito), com os ZÍPERES de puxador triangular na frente das
    coxas e a barra presa por tiras no COTURNO preto de cadarço e SOLA VERMELHOS;
  (refeito pelas artes "Arte Caito em Hexatombe", "de costas" e "Transformado", 2026-12-12: o dono achou o 1º péssimo)
  - prop_ears: as ORELHAS PONTUDAS do Ódio Suprimido (só a forma caito_odio liga — src/models/sacrificeProps.js).
  O revólver .38 e os óculos ficam em código (src/models/sacrificeProps.js → addCaitoProps).
TÉCNICA (a do Eloy): corpo pelo Builder; calça larga por Sculpt; cabelo liso por ESCULTURA de mechas.
  node tools/blender/build.mjs caito   → public/models/caito.glb (+ tools/blender/fonte/caito.blend)
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, relief, hug
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'caito.glb'
random.seed(19)

b = Builder(width=0.9, bulk=0.82, height=0.99)  # ~1,76 m, magro
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_caito', '#e8cdb8', 0.8)
tee = material('tee_caito', '#ffffff', 0.9)
pants = material('pants_caito', '#ffffff', 0.92)
M = {
    'skin': skin,
    'face': material('face_caito', '#ffffff', 0.8),
    'torso': tee,
    'arm': material('arm_caito', '#ffffff', 0.8),
    'hand': skin,
    'legs': pants,
    'feet': material('boot_caito', '#141416', 0.6),
}
tee_dk = material('tee_caito_dk', '#18171a', 0.9)
pants_dk = material('pants_caito_dk', '#3a3f26', 0.92)
leather = material('leather_caito', '#121214', 0.5)
belt2 = material('belt2_caito', '#5a2620', 0.6)
clip = material('clip_caito', '#6a9a3a', 0.5)
metal = material('metal_caito', '#c4c4ca', 0.3, metal=0.9)
red = material('red_caito', '#b01820', 0.6)
sole = material('sole_caito', '#a8141c', 0.7)  # a sola VERMELHA (arte)
hairm = material('hair_caito', '#101016', 0.6)
button = [material(f'button_caito{i}', c, 0.5) for i, c in enumerate(('#c83a20', '#d8b048', '#b01820'))]

PREVIEW = {'face_caito': '#e8cdb8', 'arm_caito': '#e8cdb8', 'tee_caito': '#18171a', 'pants_caito': '#4e5434'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

TP = [(-0.12, 0.15), (0.0, 0.158), (0.18, 0.18), (0.38, 0.2), (0.5, 0.212), (0.6, 0.122), (0.66, 0.066)]  # a camiseta OVERSIZED cai reta
hc = b.body(M, TP, arm_r=(0.056, 0.046, 0.038), leg_r=(0.08, 0.066, 0.054), head_r=(0.13, 0.142, 0.156))


def part(name):
    return next(o for o in b.parts if o.name == name)


TOR = part('torso')
relief(TOR, lambda p: 0.005 * H * (ridge(p.z / H * 14 + math.atan2(p.x, p.y) * 2 + n3(p, 9) * 1.4, 2) - 0.4))  # as dobras da camiseta larga
# a BARRA da camiseta solta por cima dos cintos (oversized)
b.add('teeHem', tube([(0, 0.004 * H, hz + 0.1 * H, 0.172 * H, 0.142 * H), (0, 0.004 * H, hz + 0.03 * H, 0.18 * H, 0.15 * H), (0, 0.004 * H, hz + 0.005 * H, 0.182 * H, 0.152 * H)], 26, cap_start=False, cap_end=False), tee_dk, region='torso', subdiv=0)

# ================================================================ a CALÇA LARGA (rasgada nos joelhos) presa no coturno
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.06 * H)), l.lerp(k, 0.5), k, k.lerp(f, 0.5), k.lerp(f, 0.74)], [0.088 * H, 0.084 * H, 0.08 * H, 0.078 * H, 0.066 * H], step=0.45)
    fold = lambda p, c=(l.x, l.y): 0.006 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 3 + p.z / H * 26 + n3(p, 14) * 1.5, 2) - 0.35)
    b.add('pants' + side, P.mesh(res=0.01, smooth=3, disp=fold, target=1400), pants, region='leg' + side, subdiv=0)
    # o ZÍPER de cima a baixo da frente da coxa, com o PUXADOR triangular pendurado (arte)
    zp = [l.lerp(k, t) + Vector((s * 0.035 * H, -0.096 * H + 0.012 * H * t, 0)) for t in (0.05, 0.4, 0.75, 0.95)]
    b.add('thighZip' + side, rod(zp, 0.005 * H, 5), metal, region='leg' + side, subdiv=0)
    tip = zp[-1]
    b.add('zipPull' + side, cone(tip + Vector((0, -0.004 * H, 0)), tip + Vector((0, -0.006 * H, -0.04 * H)), 0.012 * H, 3), metal, region='leg' + side, subdiv=0)
    # o COTURNO preto alto: o cano, a biqueira, o cadarço vermelho e a SOLA VERMELHA grossa
    B = Sculpt()
    B.chain([f + Vector((0, 0.005 * H, 0.18 * H)), f + Vector((0, 0.005 * H, 0.04 * H))], [0.054 * H, 0.054 * H], step=0.4)
    B.ell(f + Vector((0, -0.055 * H, 0.032 * H)), (0.058 * H, 0.135 * H, 0.05 * H))
    b.add('boot' + side, B.mesh(res=0.007, smooth=3, target=900), M['feet'], region='k' + side, subdiv=0)
    b.add('bootSole' + side, sole_part((f.x, f.y - 0.05 * H, f.z - 0.016 * H), (0.122 * H, 0.29 * H, 0.05 * H), bevel=0.006), sole, region='k' + side, subdiv=0)
    for i in range(7):  # o cadarço vermelho em X subindo o cano
        z = f.z + 0.03 * H + i * 0.022 * H
        y = f.y - (0.1 * H if i < 2 else 0.052 * H)
        for d in (1, -1):
            b.add(f'lace{side}{i}{d}', rod([Vector((f.x - d * 0.026 * H, y, z)), Vector((f.x + d * 0.026 * H, y - 0.002 * H, z + 0.018 * H))], 0.0045 * H, 4), red, region='k' + side, subdiv=0)
    # as TIRAS que prendem a barra da calça no cano do coturno (arte)
    for dz in (0.13, 0.17):
        c = f + Vector((0, 0.005 * H, dz * H))
        b.add(f'strap{side}{dz}', tube([(c.x, c.y, c.z - 0.008 * H, 0.06 * H, 0.06 * H), (c.x, c.y, c.z + 0.008 * H, 0.06 * H, 0.06 * H)], 16), leather, region='k' + side, subdiv=0)

# ================================================================ DOIS CINTOS: o preto de tachas e o marrom com os BOTTONS
BELT = b.add('belt', tube([(0, 0.004 * H, hz + 0.045 * H, 0.17 * H, 0.14 * H), (0, 0.004 * H, hz + 0.08 * H, 0.168 * H, 0.138 * H)], 24), leather, region='torso', subdiv=0)
b.add('beltBuckle', box((0, -0.144 * H, hz + 0.062 * H), (0.044 * H, 0.01 * H, 0.032 * H), bevel=0.003), metal, region='torso', subdiv=0)
studs = []
for i in range(22):
    a = i / 22 * TAU
    if abs(math.sin(a / 2)) < 0.1:
        continue
    d = Vector((math.sin(a), -math.cos(a), 0))
    base = Vector((d.x * 0.172 * H, d.y * 0.142 * H + 0.004 * H, hz + 0.062 * H))
    studs.append(cone(base, base + d * 0.014 * H, 0.007 * H, 5))
b.add('beltStuds', merge(*studs), metal, region='torso', subdiv=0)
# o segundo cinto, marrom, caído torto no quadril (mais baixo do lado direito)
ring2 = [(math.sin(a) * 0.178 * H, -math.cos(a) * 0.148 * H + 0.004 * H, hz + 0.01 * H - 0.025 * H * math.sin(a)) for a in [i / 30 * TAU for i in range(31)]]
B2 = b.add('belt2', rod(ring2, 0.014 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), belt2, region='hips', subdiv=0)
for i, a in enumerate((-0.5, -0.15, 0.25)):  # os BOTTONS de banda no cinto marrom
    p0 = Vector((math.sin(a) * 0.182 * H, -math.cos(a) * 0.152 * H + 0.004 * H, hz + 0.01 * H - 0.025 * H * math.sin(a)))
    b.add(f'button{i}', ellipsoid(tuple(p0), (0.016 * H, 0.006 * H, 0.016 * H), 10, 6), button[i], region='hips', subdiv=0)
tz = Vector((-0.07 * H, -0.15 * H, hz + 0.0))  # a BORLA vermelha pendurada
b.add('tassel', rod([tz, tz + Vector((0, -0.004 * H, -0.06 * H))], [0.01 * H, 0.004 * H], 5), red, region='hips', subdiv=0)
# a CORRENTE da frente do cinto até as costas, pendurada do lado direito
ch = [Vector((-0.12 * H, -0.12 * H, hz + 0.04 * H)), Vector((-0.18 * H, -0.06 * H, hz - 0.06 * H)), Vector((-0.19 * H, 0.04 * H, hz - 0.08 * H)), Vector((-0.15 * H, 0.12 * H, hz + 0.03 * H))]
ch = hug([part('pantsR'), BELT], ch, 0.012 * H)
links = []
for i in range(len(ch) - 1):
    for t in range(4):
        c = ch[i].lerp(ch[i + 1], t / 4)
        links.append(ellipsoid(tuple(c), (0.008 * H, 0.008 * H, 0.005 * H), 8, 5))
b.add('chain', merge(*links), metal, region='hips', subdiv=0)

# ================================================================ as CORRENTES no pescoço (duas voltas caindo no peito)
neckz = hz + 0.6 * H
links = []
for k, (drop, rx) in enumerate(((0.05, 0.092), (0.1, 0.1))):
    for i in range(26):
        a = -1.25 + 2.5 * i / 25
        p0 = Vector((math.sin(a) * rx * H, -math.cos(a) * rx * 0.95 * H, neckz - drop * H * math.cos(a) ** 2))
        links.append(ellipsoid(tuple(p0), (0.006 * H, 0.006 * H, 0.004 * H), 6, 4))
b.add('neckChains', merge(*links), metal, region='chest', subdiv=0)

# ================================================================ as MANGAS LARGAS até o cotovelo e os PULSOS
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    sh, el, hd = sk['s' + side], sk['e' + side], sk['hand' + side]
    St = Sculpt()
    St.chain([sh + Vector((-s * 0.004 * H, 0, 0.012 * H)), sh.lerp(el, 0.5), sh.lerp(el, 0.9)], [0.058 * H, 0.06 * H, 0.064 * H], step=0.45)
    b.add('sleeve' + side, St.mesh(res=0.009, smooth=3, disp=lambda p: 0.004 * H * (ridge(p.z / H * 20 + n3(p, 12) * 1.5, 2) - 0.4), target=800), tee_dk, region='arm' + side, subdiv=0)
    c = el.lerp(hd, 0.8)
    r = 0.044 * H
    b.add('cuff' + side, tube([(c.x, c.y, c.z - 0.022 * H, r, r), (c.x, c.y, c.z + 0.022 * H, r, r)], 16), leather, region='e' + side, subdiv=0)
    sp = []
    for i in range(9):
        a = i / 9 * TAU
        d = Vector((math.cos(a), math.sin(a), 0))
        base = Vector((c.x, c.y, c.z)) + d * r
        sp.append(cone(base, base + d * 0.024 * H, 0.006 * H, 5))
    b.add('cuffSpikes' + side, merge(*sp), metal, region='e' + side, subdiv=0)
    cb = el.lerp(hd, 0.9)  # as CONTAS vermelhas logo abaixo
    beads = [ellipsoid((cb.x + math.cos(i / 12 * TAU) * 0.04 * H, cb.y + math.sin(i / 12 * TAU) * 0.04 * H, cb.z), (0.009 * H, 0.009 * H, 0.009 * H), 6, 4) for i in range(12)]
    b.add('beads' + side, merge(*beads), red, region='e' + side, subdiv=0)

# ================================================================ o CABELO PRETO REPICADO (wolf cut) até o meio das costas
# MÉTODO DO GUIZO/CALISTO (memória "Lições de cabelo"): calota contínua + mechas em LÂMINA achatada nascendo na pele da
# cabeça por raycast (calisto_hair.shaggy, versão longa) e, por cima, as mechas COMPRIDAS do Caíto descendo retas pelas
# costas (até o meio) e pela frente dos ombros, com as pontas repicadas — nada de metaball (virava bolha lisa).
from calisto_hair import shaggy
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))
HCc, hp = shaggy(b, hc, H, hairm, hairm, long=True, seed=2019, fringe=0.3, part=1)  # risca à direita dele: a franja varre para a esquerda e a testa aparece
long_strands = []
for i in range(96):
    phi = random.uniform(-math.pi, math.pi)
    front = math.cos(phi)
    if front > 0.45:
        continue  # o rosto fica livre (a franja é a do shaggy)
    sx = 1 if math.sin(phi) >= 0 else -1
    back = front < -0.3
    th0 = random.uniform(0.25, 0.7)
    th1 = (4.3 if back else 3.3) + random.uniform(-0.5, 0.2)  # repicado: comprimentos desencontrados
    pts, rad = [], []
    for k in range(11):
        t = k / 10
        th = th0 + (th1 - th0) * t
        off = (0.03 + 0.012 * math.sin(t * math.pi)) * H
        q = hp(phi + 0.08 * math.sin(i + t * 4) * t, th, off)
        if not back:  # os lados caem por FORA do ombro, à frente do braço
            q = q + Vector((sx * 0.05 * H * max(0.0, t - 0.45), -0.02 * H * max(0.0, t - 0.5), 0))
        else:
            q = q + Vector((0, 0.03 * H * max(0.0, t - 0.4), 0))  # as costas descolam do pescoço por cima da camiseta
        pts.append(q)
        rad.append(0.046 * H * (1 - 0.8 * t ** 1.5))
    long_strands.append(rod(pts, rad, 6, flat=(lambda p: (p - HCc).normalized(), 0.32)))  # lâmina chata, não bastão
b.add('hairLong', merge(*long_strands), hairm, region='head', subdiv=0)
HAIR = part('hair')

# o GRAMPO verde do lado direito (a arte), preso no alto da mecha
gp = Vh(0.1, -0.08, 0.12)
b.add('hairClip', box(tuple(gp), (0.012 * H, 0.05 * H, 0.012 * H), bevel=0.002), clip, region='head', subdiv=0)

# ================================================================ os BRINCOS (argola e a lâmina de barbear pendurada)
for s in (1, -1):
    e = Vh(s * 0.14, 0.0, -0.035)
    b.add(f'earRing{s}', ellipsoid(tuple(e), (0.004 * H, 0.004 * H, 0.008 * H), 6, 4), metal, region='head', subdiv=0)
    b.add(f'razor{s}', box(tuple(e + Vector((s * 0.004 * H, 0, -0.03 * H))), (0.003 * H, 0.03 * H, 0.018 * H), bevel=0.001), metal, region='head', subdiv=0)

# ================================================================ prop_ears: as ORELHAS PONTUDAS do Ódio Suprimido
ears = [cone(Vh(s * 0.135, 0.01, 0.0), Vh(s * 0.2, 0.04, 0.07), 0.03 * H, 6) for s in (1, -1)]
b.add('prop_ears', merge(*ears), skin, region='head', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'caito.blend'), check_existing=False)
