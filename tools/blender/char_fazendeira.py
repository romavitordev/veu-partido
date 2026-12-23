"""
A FAZENDEIRA (Luzidia de Santo Berço; a dona da vaca Jennifer) — public/models/fazendeira.glb
NPC de conversa do Ato 1 da fase de Santo Berço (docs/SANTO-BERCO-FASE.md, D30): quem pede à equipe a guarda da vaca.
Referências vistas na wiki em 2026-12-13 (página "A Fazendeira"): a miniatura de O Segredo na Floresta, a arte da
graphic novel Parte 2 e a "Antiga Fazendeira" (o flashback da graphic novel).
Aparência (wiki): mulher MAGRA de ~2,10 m, cabelo LOIRO (preto na graphic novel; aqui o da campanha); como todo
habitante de Santo Berço, pele CINZA, olhos todo PRETOS, orelhas PONTIAGUDAS e uma FAIXA PRETA cruzando o rosto na
horizontal (face_fazendeira em src/models/textures.js); CHAPÉU DE PALHA de aba larga com a fita vermelha, MACACÃO
AZUL-ESCURO (o peitilho com bolso e as alças com fivelas) sobre a camiseta BEGE de mangas dobradas, cinto e BOTAS
MARRONS. Na miniatura ela segura um FORCADO de madeira na mão direita. Rabugenta (a boca fechada e caída).
TÉCNICA (a do Boris/Ivete): corpo pelo Builder; macacão, mangas, botas, cabelo e chapéu por ESCULTURA de metaballs com
relevo; peitilho e aba do chapéu como CASCA (shell_grid).
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("fazendeira")
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, ring_pts, shell_grid, relief
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'fazendeira.glb'
random.seed(210)

b = Builder(width=0.9, bulk=0.84, height=1.17)  # ~2,10 m e magra
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_fazendeira', '#8a9088', 0.85)
M = {
    'skin': skin,
    'face': material('face_fazendeira', '#ffffff', 0.85),
    'torso': material('shirt_fazendeira', '#d6cca8', 0.9),  # a camiseta bege
    'hand': skin,
    'legs': material('denim_fazendeira', '#2a3852', 0.9),  # o macacão azul-escuro
    'feet': material('boot_fazendeira', '#5e3c22', 0.7),
}
shirt = M['torso']
denim = M['legs']
denim_dk = material('denim_fazendeira_dk', '#1c2638', 0.9)
seam = material('seam_fazendeira', '#c89a4a', 0.7)  # a costura cor de cobre
metal = material('buckle_fazendeira', '#b8b4a8', 0.35, metal=0.85)
beltm = material('belt_fazendeira', '#3a2616', 0.7)
boot_dk = material('boot_fazendeira_dk', '#3a2414', 0.7)
sole = material('sole_fazendeira', '#1a120c', 0.8)
hairm = material('hair_fazendeira', '#d8c48a', 0.7)  # o loiro da campanha
straw = material('straw_fazendeira', '#d6bc84', 0.9)
straw_dk = material('straw_fazendeira_dk', '#b89a62', 0.9)
band = material('band_fazendeira', '#b8463e', 0.8)  # a fita vermelha do chapéu
wood = material('wood_forcado', '#7a5230', 0.8)
wood_dk = material('wood_forcado_dk', '#5a3a20', 0.8)

PREVIEW = {'face_fazendeira': '#8a9088'}
for m in bpy.data.materials:
    for k, c in PREVIEW.items():
        if m.name.endswith(k):
            m['preview'] = c

# o tronco magro: ombros estreitos, cintura fina, o quadril um pouco mais largo
TP = [(-0.11, 0.158), (0.0, 0.158), (0.17, 0.136), (0.36, 0.172), (0.47, 0.19), (0.57, 0.112), (0.63, 0.064)]
hc = b.body(M, TP, arm_r=(0.05, 0.042, 0.036), leg_r=(0.078, 0.06, 0.046), head_r=(0.128, 0.138, 0.152), neck_r=0.06)

# ================================================================ as MANGAS da camiseta, dobradas logo acima do cotovelo
for side in ('L', 'R'):
    s_, e = sk['s' + side], sk['e' + side]
    S = Sculpt()
    S.chain([s_ + Vector((0, 0, 0.018 * H)), s_.lerp(e, 0.5), s_.lerp(e, 0.86)], [0.042 * H, 0.039 * H, 0.038 * H], step=0.4)
    S.ell(s_ + Vector((0, 0, 0.014 * H)), (0.046 * H, 0.044 * H, 0.04 * H))
    ax = (e - s_).normalized()
    fold = lambda p, a=s_, ax=ax: 0.003 * H * (ridge((p - a).dot(ax) / H * 50 + n3(p, 12) * 2, 2) - 0.4)
    b.add('sleeve' + side, S.mesh(res=0.007, smooth=3, disp=fold, target=900), shirt, region='arm' + side, subdiv=0)
    c = s_.lerp(e, 0.86)
    b.add('sleeveRoll' + side, tube(limb_rings(c - ax * 0.016 * H, c + ax * 0.018 * H, 0.044 * H, 0.045 * H, n=1), 14), shirt, region='arm' + side, subdiv=0)

# a GOLA da camiseta em volta do pescoço
gola = [ring_pts(1.55 * H + k * 0.014 * H, (0.074 - k * 0.006) * H, (0.068 - k * 0.006) * H, 0.0, TAU, 20) for k in range(2)]
b.add('shirtCollar', shell_grid(gola, 0.006), shirt, region='neck', subdiv=1)

# ================================================================ o MACACÃO: pernas largas, o quadril, o PEITILHO com o bolso e as ALÇAS
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    P = Sculpt()
    P.chain([l + Vector((0, 0, 0.07 * H)), l.lerp(k, 0.5), k + Vector((0, -0.003 * H, 0)), k.lerp(f, 0.62)],
            [0.088 * H, 0.076 * H, 0.068 * H, 0.066 * H], step=0.45)  # largas, de trabalho
    c2 = (l.x, l.y)
    fold = lambda p, c=c2, kz=k.z: 0.003 * H * (ridge(math.atan2(p.x - c[0], p.y - c[1]) * 4 + p.z / H * 30 + n3(p, 16), 2) - 0.35) * (1.6 if abs(p.z - kz) < 0.06 * H else 1)
    b.add('overallLeg' + side, P.mesh(res=0.009, smooth=3, disp=fold, target=1300), denim, region='leg' + side, subdiv=0)
    # a barra dobrada por cima da bota
    hem_c = k.lerp(f, 0.6)
    b.add('overallCuff' + side, tube(limb_rings(hem_c + Vector((0, 0, 0.018 * H)), hem_c - Vector((0, 0, 0.012 * H)), 0.07 * H, 0.072 * H, n=1), 14), denim_dk, region='leg' + side, subdiv=0)
    # as BOTAS marrons
    B = Sculpt()
    B.chain([k.lerp(f, 0.6), k.lerp(f, 0.84), f + Vector((0, 0.005 * H, 0.06 * H))], [0.058 * H, 0.054 * H, 0.052 * H], step=0.4)
    B.ell(f + Vector((0, -0.05 * H, 0.03 * H)), (0.056 * H, 0.115 * H, 0.046 * H))
    B.ell(f + Vector((0, -0.125 * H, 0.025 * H)), (0.05 * H, 0.05 * H, 0.036 * H))
    B.ell(f + Vector((0, 0.035 * H, 0.04 * H)), (0.052 * H, 0.05 * H, 0.05 * H))
    b.add('boot' + side, B.mesh(res=0.007, smooth=3, disp=lambda p: 0.0016 * H * (ridge(p.z / H * 40 + n3(p, 10), 2) - 0.4), target=1000), M['feet'], region='k' + side, subdiv=0)
    b.add('bootSole' + side, sole_part((f.x, f.y - 0.045 * H, f.z - 0.014 * H), (0.104 * H, 0.25 * H, 0.032 * H), bevel=0.006), sole, region='k' + side, subdiv=0)
Hp = Sculpt()
Hp.ell(Vector((0, 0.0, hz - 0.02 * H)), (0.172 * H, 0.128 * H, 0.1 * H))
Hp.ell(Vector((0, 0.012 * H, hz - 0.055 * H)), (0.156 * H, 0.11 * H, 0.075 * H))
Hp.ell(Vector((0, 0.0, hz + 0.05 * H)), (0.16 * H, 0.12 * H, 0.06 * H))  # a cintura do macacão
b.add('overallHip', Hp.mesh(res=0.011, smooth=3, disp=lambda p: 0.0015 * H * n3(p, 14), target=800), denim, region='body', weight_fn=lambda p: body_weights(sk, p), subdiv=0)
belt_ring = [(math.sin(a) * 0.168 * H, -math.cos(a) * 0.126 * H, hz + 0.07 * H) for a in [i / 28 * TAU for i in range(29)]]
b.add('belt', rod(belt_ring, 0.016 * H, 6, caps=False, flat=(outward((0, 0)), 0.3)), beltm, region='torso', subdiv=0)
b.add('beltBuckle', sole_part((0, -0.13 * H, hz + 0.07 * H), (0.04 * H, 0.01 * H, 0.03 * H), bevel=0.002), metal, region='torso', subdiv=0)

# o PEITILHO: a casca na frente do peito, da cintura até a altura do peito, com o bolso
BIB = [(0.07, 0.118, 0.142, 0.62), (0.18, 0.11, 0.142, 0.6), (0.3, 0.116, 0.158, 0.56), (0.4, 0.112, 0.17, 0.52)]
rows = [[Vector((math.sin(a) * (rx + 0.008) * H, -math.cos(a) * (ry + 0.008) * H, hz + dz * H)) for a in [-am + 2 * am * i / 14 for i in range(15)]] for dz, rx, ry, am in BIB]
bib = b.add('bib', shell_grid(rows, 0.007), denim, region='torso', subdiv=1)
relief(bib, lambda p: 0.0015 * H * (ridge(p.z / H * 60 + n3(p, 10), 2) - 0.4))
for s in (1, -1):  # a costura dos lados do peitilho
    a = s * BIB[0][3]
    pts = [Vector((math.sin(s * am) * (rx + 0.012) * H, -math.cos(am) * (ry + 0.012) * H, hz + dz * H)) for dz, rx, ry, am in BIB]
    b.add(f'bibSeam{s}', rod(pts, 0.004 * H, 4), seam, region='torso', subdiv=0)
# o BOLSO do peitilho (a arte da graphic novel)
pk = Vector((0, -0.17 * H, hz + 0.3 * H))
b.add('bibPocket', sole_part((pk.x, pk.y - 0.004 * H, pk.z), (0.13 * H, 0.012 * H, 0.09 * H), bevel=0.003), denim_dk, region='torso', subdiv=0)
b.add('bibPocketSeam', rod([pk + Vector((-0.064 * H, -0.012 * H, 0.044 * H)), pk + Vector((0.064 * H, -0.012 * H, 0.044 * H))], 0.003 * H, 4), seam, region='torso', subdiv=0)
# as ALÇAS: do alto do peitilho por cima dos ombros, cruzando nas costas, com as FIVELAS na frente
for s in (1, -1):
    top = Vector((s * 0.085 * H, -0.168 * H, hz + 0.4 * H))
    sh = sk['sL' if s > 0 else 'sR']
    pts = [top, Vector((s * 0.09 * H, -0.15 * H, hz + 0.5 * H)), Vector((s * 0.1 * H, -0.06 * H, sh.z + 0.05 * H)),
           Vector((s * 0.1 * H, 0.08 * H, sh.z + 0.035 * H)), Vector((s * 0.06 * H, 0.15 * H, hz + 0.42 * H)), Vector((-s * 0.04 * H, 0.14 * H, hz + 0.18 * H))]
    b.add(f'strap{s}', rod(pts, 0.016 * H, 6, flat=(outward((0, 0)), 0.3)), denim, region='chest', subdiv=0)
    b.add(f'strapBuckle{s}', sole_part((top.x, top.y - 0.006 * H, top.z + 0.01 * H), (0.038 * H, 0.01 * H, 0.03 * H), bevel=0.002), metal, region='chest', subdiv=0)

# ================================================================ a CABEÇA: orelhas pontudas de Luzidia, cabelo comprido e o chapéu
HC = Vector((hc.x, hc.y, hc.z))
Vh = lambda x, y, z: HC + Vector((x * H, y * H, z * H))
ears = []
for s_ in (1, -1):  # a folha longa e fina apontando para cima e para trás (como as do Ferreiro), saindo por entre o cabelo
    base = Vector((s_ * 0.122 * H, 0.004 * H, hc.z - 0.01 * H))
    # mais deitadas para trás que as do Ferreiro: a ponta fica debaixo da aba do chapéu
    pts = [base, base + Vector((s_ * 0.035 * H, 0.02 * H, 0.025 * H)), base + Vector((s_ * 0.06 * H, 0.05 * H, 0.05 * H)), base + Vector((s_ * 0.075 * H, 0.08 * H, 0.068 * H))]
    ears.append(rod(pts, [0.026 * H, 0.026 * H, 0.016 * H, 0.004 * H], 8, flat=(lambda p, s_=s_: Vector((s_, 0, 0)), 0.35)))
b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)

# o CABELO comprido e liso: a calota rente e as mechas caindo retas até os ombros (nas costas, um pouco abaixo)
Hr = Sculpt()
Hr.ell(Vh(0, 0.012, 0.04), (0.14 * H, 0.15 * H, 0.15 * H))
Hr.ell(Vh(0, 0.05, -0.03), (0.13 * H, 0.12 * H, 0.13 * H))
for i in range(70):
    th = random.uniform(-math.pi, math.pi)
    if abs(th) < 0.75:  # o rosto fica livre
        continue
    d = Vector((math.sin(th), -math.cos(th), 0))
    base = HC + Vector((d.x * 0.128 * H, d.y * 0.138 * H + 0.008 * H, 0.03 * H))
    ln = (0.3 if abs(th) > 2.2 else 0.22) * random.uniform(0.85, 1.1) * H  # mais comprido atrás
    mid = base + d * 0.03 * H + Vector((0, 0, -ln * 0.45))
    tp = base + d * 0.045 * H + Vector((random.uniform(-0.01, 0.01) * H, 0, -ln))
    Hr.chain([base, mid, tp], [0.026 * H, 0.022 * H, 0.008 * H], step=0.45)
Hr.ell(Vh(0, -0.12, -0.03), (0.1 * H, 0.09 * H, 0.14 * H), neg=True)  # abre o rosto
Hr.ell(Vh(0, 0.0, -0.26), (0.13 * H, 0.11 * H, 0.1 * H), neg=True)  # o pescoço livre


def strands(p):
    return 0.003 * H * (ridge(math.atan2(p.x - HC.x, p.y - HC.y) * 22 + n3(p, 30) * 1.5, 2) - 0.4)


b.add('hair', Hr.mesh(res=0.0055, smooth=2, disp=strands, target=5000), hairm, region='head', subdiv=0)

# o CHAPÉU DE PALHA: a copa redonda, a aba LARGA caindo um pouco nas bordas e a fita vermelha
Cp = Sculpt()
Cp.ell(Vh(0, 0.0, 0.07), (0.15 * H, 0.155 * H, 0.12 * H))
Cp.ell(Vh(0, 0.0, -0.03), (0.132 * H, 0.142 * H, 0.1 * H), neg=True)
weave = lambda p: 0.0018 * H * (ridge(p.z / H * 90 + n3(p, 20), 2) - 0.4)
b.add('hatCrown', Cp.mesh(res=0.006, smooth=3, disp=weave, target=1500), straw, region='head', subdiv=0)
brim = []
for k_ in range(4):  # do pé da copa até a borda, caindo um pouco (a aba larga das artes)
    r = 0.15 + k_ * 0.075
    brim.append(ring_pts(hc.z + 0.035 * H - (k_ * k_) * 0.007 * H, r * H, (r + 0.012) * H, 0.0, TAU, 36))
br = b.add('hatBrim', shell_grid(brim, 0.006), straw, region='head', subdiv=1)
relief(br, lambda p: 0.0016 * H * (ridge(math.atan2(p.x - HC.x, p.y - HC.y) * 40 + n3(p, 14), 2) - 0.4))
edge = [Vector((math.sin(a) * 0.375 * H, HC.y - math.cos(a) * 0.387 * H, hc.z + 0.035 * H - 0.063 * H)) for a in [i / 36 * TAU for i in range(37)]]
b.add('hatEdge', rod(edge, 0.008 * H, 5, caps=False), straw_dk, region='head', subdiv=0)
fita = [ring_pts(hc.z + 0.045 * H + k_ * 0.03 * H, (0.152 - k_ * 0.004) * H, (0.158 - k_ * 0.004) * H, 0.0, TAU, 30) for k_ in range(2)]
b.add('hatBand', shell_grid(fita, 0.005), band, region='head', subdiv=1)

# ================================================================ o FORCADO de madeira na mão direita (a miniatura)
hd = sk['handR']
g0 = hd + Vector((-0.045 * H, -0.06 * H, -0.03 * H))  # o punho fechado em volta do cabo
bottom = g0 + Vector((0.03 * H, 0.0, -0.55 * H))
top = g0 + Vector((-0.04 * H, -0.02 * H, 0.55 * H))  # inclinado para fora, como na miniatura
b.add('forcadoCabo', rod([bottom, g0, top], 0.017 * H, 8), wood, region='handR', subdiv=0)
cross = [top + Vector((-0.07 * H, 0, 0.01 * H)), top + Vector((0.07 * H, 0, 0.01 * H))]
b.add('forcadoTravessa', rod(cross, 0.013 * H, 6), wood_dk, region='handR', subdiv=0)
for i, dx in enumerate((-0.06, 0.0, 0.06)):  # os três dentes curvos
    a = top + Vector((dx * H, 0, 0.01 * H))
    pts = [a, a + Vector((dx * 0.15 * H, -0.006 * H, 0.08 * H)), a + Vector((dx * 0.1 * H, -0.02 * H, 0.17 * H)), a + Vector((0, -0.035 * H, 0.22 * H))]
    b.add(f'forcadoDente{i}', rod(pts, [0.011 * H, 0.01 * H, 0.008 * H, 0.002 * H], 6), wood, region='handR', subdiv=0)

b.export(OUT)

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'fazendeira.blend'), check_existing=False)
