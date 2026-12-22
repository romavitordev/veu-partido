"""
O BUNKER DOS CINCO GUARDIÕES — public/arenas/santo_berco_bunker.glb (Santo Berço, depois da Porta das Minas)
Cânone (wiki, "O Segredo na Floresta - Episódio 14"): a escadaria desce a um bunker semicoberto de LODO; a MAQUETE antiga
da vila no centro (só cinco prédios em volta do Labirinto); GABINETES DE METAL e documentos por toda parte; a escrivaninha
com as FITAS e o GRAVADOR; a ESCOTILHA com o documento do Eric Jour ao lado. A mesa dos cristais vem do guia da fase.
PROPOSTA: a planta, os canos, as estantes, o quadro de avisos e o quadro de luz.

As medidas são as de src/pve/bunker.js (HW 8, HD 6,5, H 3,4; SPOTS), em coordenadas LOCAIS da sala: o jogo põe o .glb no
lugar. A tampa da escotilha, os carretéis do gravador, as luzes e a colisão são do jogo.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from arena_lib import *
from lib import material, TAU
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'santo_berco_bunker.glb'
random.seed(14)
start()
R = random.uniform
HW, HD, H = 8.0, 6.5, 3.4

M = {
    'wall': material('wall_bunker', '#4e4e4a', 0.95),
    'floor': material('concrete_floor', '#5a5a56', 0.9),
    'beam': material('concreto_bunker', '#3c403c', 0.95),
    'lip': material('faixa_bunker', '#8a7a30', 0.8),
    'dark': material('escuro_bunker', '#060806', 1.0),
    'steel': material('steel_escola', '#6a6e72', 0.45, metal=0.6),
    'cab': material('gabinete_bunker', '#4c5a50', 0.55, metal=0.4),
    'cab2': material('gabinete_frente_bunker', '#5c6c60', 0.5, metal=0.4),
    'rust': material('rust_bunker', '#5a3a26', 0.7, metal=0.5),
    'lodo': material('lodo_bunker', '#0b1009', 0.12),
    'wood': material('wood_dark', '#4a3020', 0.8),
    'plank': material('rough_wood', '#6a4a30', 0.85),
    'felt': material('grama_maquete', '#33512a', 1.0),
    'hill': material('morro_maquete', '#4a4a34', 1.0),
    'path': material('terra_maquete', '#8a7450', 1.0),
    'hedge': material('sebe_maquete', '#1c3a1c', 1.0),
    'house': material('parede_maquete', '#c8b890', 0.9),
    'timber': material('viga_maquete', '#4a3020', 0.9),
    'roof': material('telhado_maquete', '#7a3020', 0.9),
    'thatch': material('palha_maquete', '#a88a48', 1.0),
    'stone': material('pedra_maquete', '#7a7870', 0.95),
    'paper': material('papel_bunker', '#cfc3a0', 0.95),
    'paper2': material('papel_velho_bunker', '#a8976c', 0.95),
    'card': material('papelao_bunker', '#7a5c38', 0.95),
    'cork': material('cortica_bunker', '#6a4c2c', 1.0),
    'photo': material('foto_bunker', '#2c2a26', 0.6),
    'string': material('barbante_bunker', '#8a1a1a', 0.9),
    'black': material('plastico_bunker', '#17181a', 0.45),
    'chrome': material('metal_bunker', '#9aa0a0', 0.3, metal=0.7),
    'yellow': material('fita_amarela_bunker', '#d8b430', 0.5),
    'red': material('fita_vermelha_bunker', '#b82a2a', 0.5),
    'blue': material('fita_azul_bunker', '#2c58b8', 0.5),
    'lamp': material('glow_abajur_bunker', '#ffd8a0', 0.4, emission='#ffc070', strength=2.2),
    'led': material('glow_led_bunker', '#40ff80', 0.4, emission='#40ff80', strength=2.5),
    'glass': material('vidro_bunker', '#5c7a68', 0.15),
    'cr_g': material('glow_cristal_verde', '#3adf7a', 0.2, emission='#1fae55', strength=1.1),
    'cr_r': material('glow_cristal_vermelho', '#e04040', 0.2, emission='#a81c1c', strength=1.1),
    'cr_b': material('glow_cristal_azul', '#4aa8ff', 0.2, emission='#1c6ac0', strength=1.1),
    'cr_k': material('cristal_preto', '#101014', 0.08),
}
n = 0


def nm(p):
    global n
    n += 1
    return f'{p}_{n}'


def bx(m, pos, size, ry=0.0, bevel=0.0, rx=0.0, rz=0.0):
    return box(nm('bk'), pos, size, M[m], rot_y=ry, bevel=bevel, rot_x=rx, rot_z=rz)


def tube(m, p, q, r, seg=8):
    """cano entre dois pontos do jogo"""
    a, b = Vector(B(*p)), Vector(B(*q))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=(b - a).length)
    o = bpy.data.objects.new(nm('tubo'), bpy.data.meshes.new('tubo'))
    bm.to_mesh(o.data)
    bm.free()
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(M[m])
    for f in o.data.polygons:
        f.use_smooth = True
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    o.location = (a + b) / 2
    bpy.context.view_layer.update()
    o.rotation_mode = 'XYZ'
    return o


def mesh(m, verts, faces, smooth=False):
    me = bpy.data.meshes.new(nm('m'))
    me.from_pydata([B(*v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(M[m])
    bmesh_recalc(o)
    for f in me.polygons:
        f.use_smooth = smooth
    return o


# ================================================================ a casca: chão, paredes, vigas
bx('floor', (0, -0.1, 0), (HW * 2, 0.2, HD * 2)).name = 'FLOOR_bunker'
bx('beam', (0, H + 0.1, 0), (HW * 2, 0.2, HD * 2)).name = 'GROUND_teto'
# a parede norte tem o vão do poço da escotilha no TETO; a sul, o vão da escada
bx('wall', (0, H / 2, -HD - 0.15), (HW * 2 + 0.6, H, 0.3))
bx('wall', (-HW - 0.15, H / 2, 0), (0.3, H, HD * 2))
bx('wall', (HW + 0.15, H / 2, 0), (0.3, H, HD * 2))
for s in (-1, 1):
    bx('wall', (s * (HW + 1.3) / 2, H / 2, HD + 0.15), (HW - 1.3, H, 0.3))
    bx('beam', (s * 1.42, 1.4, HD + 0.02), (0.24, 2.8, 0.4), bevel=0.03)  # o batente do vão
bx('beam', (0, 3.05, HD + 0.02), (3.1, 0.72, 0.4), bevel=0.03)
# pilares embutidos e vigas do teto: a sala deixa de ser uma caixa lisa
for x in (-4.6, 4.6):
    bx('beam', (x, H - 0.16, 0), (0.42, 0.32, HD * 2), bevel=0.03)
    for s in (-1, 1):
        bx('beam', (x, H / 2, s * (HD - 0.1)), (0.5, H, 0.22), bevel=0.03)
bx('beam', (0, H - 0.12, 0.4), (HW * 2, 0.24, 0.36), bevel=0.03)
# o rodapé de concreto mais escuro
bx('beam', (0, 0.12, -HD + 0.03), (HW * 2, 0.24, 0.08))
for s in (-1, 1):
    bx('beam', (s * (HW - 0.03), 0.12, 0), (0.08, 0.24, HD * 2))
    bx('beam', (s * (HW + 1.5) / 2, 0.12, HD - 0.03), (HW - 1.5, 0.24, 0.08))

# ================================================================ a escada que desce da Porta (sobe para +z)
for k in range(11):
    y = 0.26 * (k + 1)
    z = HD + 0.35 + k * 0.34
    bx('beam', (0, y / 2, z), (2.6, y, 0.36))
    bx('lip', (0, y + 0.006, z - 0.14), (2.5, 0.012, 0.06))
for s in (-1, 1):
    bx('wall', (s * 1.45, 2.9, HD + 2.3), (0.3, 5.8, 4.2))
    tube('rust', (s * 1.2, 1.15, HD + 0.3), (s * 1.2, 3.85, HD + 3.9), 0.03)  # o corrimão
    for k in (0, 3, 6, 9):
        z, y = HD + 0.4 + k * 0.34, 0.26 * (k + 1)
        tube('rust', (s * 1.2, y, z), (s * 1.2, y + 0.92, z), 0.022, 6)
mesh('beam', [(-1.6, 3.35, HD + 0.2), (1.6, 3.35, HD + 0.2), (1.6, 6.2, HD + 4.2), (-1.6, 6.2, HD + 4.2)], [(0, 1, 2, 3)])
bx('dark', (0, 4.4, HD + 4.3), (3.0, 4.0, 0.1))

# ================================================================ canos, conduíte e quadro de luz
for (y, z, r, m) in ((3.02, -HD + 0.28, 0.09, 'rust'), (2.78, -HD + 0.22, 0.05, 'steel')):
    tube(m, (-HW + 0.1, y, z), (-0.95, y, z), r, 10)
    tube(m, (0.95, y, z), (HW - 0.1, y, z), r, 10)
    for x in (-6.4, -3.2, 3.2, 6.4):
        bx('steel', (x, y, z), (0.09, r * 2.6, r * 2.6))
tube('rust', (HW - 0.25, 0.0, -HD + 0.3), (HW - 0.25, 3.02, -HD + 0.3), 0.09, 10)
tube('rust', (-HW + 0.3, 3.05, -HD + 0.2), (-HW + 0.3, 3.05, HD - 0.1), 0.08, 10)
tube('steel', (HW - 0.2, 3.1, -HD + 0.2), (HW - 0.2, 3.1, HD - 0.1), 0.05, 8)
# o registro no cano que vaza lodo
o = cyl(nm('reg'), (HW - 0.42, 1.3, -HD + 0.3), 0.16, 0.03, M['rust'], seg=12, rot_z=math.pi / 2)
# o quadro de luz na parede norte, ao lado da escotilha
bx('cab', (-1.75, 1.55, -HD + 0.1), (0.62, 0.86, 0.18), bevel=0.02)
bx('cab2', (-1.75, 1.55, -HD + 0.2), (0.54, 0.78, 0.02), bevel=0.008)
for i in range(6):
    bx('black', (-1.95 + (i % 3) * 0.2, 1.68 - (i // 3) * 0.24, -HD + 0.23), (0.07, 0.13, 0.04), bevel=0.01)
bx('led', (-1.55, 1.88, -HD + 0.22), (0.04, 0.04, 0.02))
tube('steel', (-1.75, 1.98, -HD + 0.08), (-1.75, 2.78, -HD + 0.12), 0.025, 6)

# ================================================================ a escotilha: escada de ferro e a gola do alçapão
for s in (-1, 1):
    tube('rust', (s * 0.42, 0.0, -HD + 0.2), (s * 0.42, H, -HD + 0.2), 0.032)
    for y in (0.5, 2.0):
        tube('rust', (s * 0.42, y, -HD + 0.2), (s * 0.42, y, -HD), 0.02, 6)
for k in range(8):
    tube('rust', (-0.42, 0.34 + k * 0.4, -HD + 0.2), (0.42, 0.34 + k * 0.4, -HD + 0.2), 0.024)
for s in (-1, 1):
    bx('steel', (s * 0.62, H - 0.06, -HD + 0.65), (0.12, 0.14, 1.36), bevel=0.02)
    bx('steel', (0, H - 0.06, -HD + 0.65 + s * 0.62), (1.36, 0.14, 0.12), bevel=0.02)
# a prateleira com o documento do Eric Jour (a página é do jogo)
bx('plank', (2.6, 1.2, -HD + 0.2), (1.1, 0.05, 0.36), bevel=0.01)
for s in (-1, 1):
    bx('rust', (2.6 + s * 0.42, 1.08, -HD + 0.12), (0.04, 0.2, 0.2))
cyl(nm('vela'), (2.22, 1.225, -HD + 0.2), 0.035, 0.12, M['paper'], seg=10)
for k in range(4):
    bx(['wood', 'cab', 'string', 'card'][k], (2.86 + k * 0.07, 1.225 + 0.13, -HD + 0.18), (0.05, 0.26, 0.2), rz=0.06 * (k == 3))

# ================================================================ A MAQUETE: a vila antiga, cinco prédios e o Labirinto
MZ = 0.4
bx('wood', (0, 0.86, MZ), (3.4, 0.1, 2.4), bevel=0.02)
for sx in (-1, 1):
    for sz in (-1, 1):
        bx('wood', (sx * 1.55, 0.42, MZ + sz * 1.05), (0.14, 0.84, 0.14), bevel=0.015)
    bx('wood', (sx * 1.55, 0.25, MZ), (0.08, 0.1, 2.0))
bx('wood', (0, 0.25, MZ), (3.0, 0.1, 0.1))
for s in (-1, 1):
    bx('plank', (0, 0.95, MZ + s * 1.17), (3.4, 0.12, 0.06), bevel=0.01)
    bx('plank', (s * 1.67, 0.95, MZ), (0.06, 0.12, 2.3), bevel=0.01)
# o terreno em relevo: plano no meio, morros na beira (o lado das minas mais alto)
NX, NZ = 34, 24
vs, fs = [], []


def ground(x, z):
    ex = max(0, abs(x) / 1.62 - 0.62) / 0.38
    ez = max(0, abs(z) / 1.12 - 0.62) / 0.38
    e = max(ex, ez)
    return 0.925 + e * e * (0.10 + 0.05 * math.sin(x * 5 + z * 3)) + max(0, e - 0.3) * (0.22 if x < -0.9 and z < 0 else 0.0)


for j in range(NZ + 1):
    for i in range(NX + 1):
        x, z = (i / NX - 0.5) * 3.26, (j / NZ - 0.5) * 2.26
        vs.append((x, ground(x, z), MZ + z))
for j in range(NZ):
    for i in range(NX):
        a = j * (NX + 1) + i
        fs.append((a, a + 1, a + NX + 2, a + NX + 1))
mesh('felt', vs, fs, smooth=True)
# a borda do terreno desce até o tampo (sem ela o morro da beira fica oco)
rim = [i for i in range(NX + 1)] + [j * (NX + 1) + NX for j in range(1, NZ + 1)] + [NZ * (NX + 1) + i for i in range(NX - 1, -1, -1)] + [j * (NX + 1) for j in range(NZ - 1, 0, -1)]
sv = [vs[i] for i in rim] + [(vs[i][0], 0.9, vs[i][2]) for i in rim]
K = len(rim)
mesh('hill', sv, [(i, (i + 1) % K, K + (i + 1) % K, K + i) for i in range(K)])
# o Labirinto: três anéis de sebe com vãos, e o vazio no centro
for ring, (r, gaps) in enumerate(((0.50, (0.3,)), (0.35, (2.6,)), (0.20, (4.9,)))):
    k = int(r * 52)
    for i in range(k):
        a = i / k * TAU
        if any(abs((a - g + math.pi) % TAU - math.pi) < 0.09 / r for g in gaps):
            continue
        bx('hedge', (math.sin(a) * r, 0.975, MZ + math.cos(a) * r), (TAU * r / k * 1.12, 0.1, 0.045), ry=a)
for a, r0, r1 in ((1.4, 0.35, 0.5), (3.9, 0.2, 0.35), (5.6, 0.35, 0.5)):
    r = (r0 + r1) / 2
    bx('hedge', (math.sin(a) * r, 0.975, MZ + math.cos(a) * r), (0.045, 0.1, r1 - r0), ry=a)
cyl(nm('poco'), (0, 0.926, MZ), 0.07, 0.02, M['dark'], seg=14)
# o caminho em volta e os cinco ramais
for i in range(40):
    a = i / 40 * TAU
    bx('path', (math.sin(a) * 0.62, 0.93, MZ + math.cos(a) * 0.62), (0.11, 0.008, 0.07), ry=a)


def house(x, z, a, w, d, h, roof, kind):
    """casinha com telhado de duas águas; kind muda a silhueta de cada Guardião"""
    y0 = ground(x, z - 0) - 0.01
    ca, sa = math.cos(a), math.sin(a)
    P = lambda lx, y, lz: (x + lx * ca + lz * sa, y0 + y, MZ + z - lx * sa + lz * ca)
    bx('house', P(0, h / 2, 0), (w, h, d), ry=a)
    for sx in (-1, 1):
        for sz in (-1, 1):
            bx('timber', P(sx * w / 2, h / 2, sz * d / 2), (0.022, h, 0.022), ry=a)
    bx('timber', P(0, 0.05, d / 2 + 0.004), (0.05, 0.1, 0.012), ry=a)
    e = 0.035
    q = [P(sx * (w / 2 + e), h - 0.01, sz * (d / 2 + e)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    t = [P(-(w / 2 + e), h + d * 0.62, 0), P(w / 2 + e, h + d * 0.62, 0)]
    mesh(roof, q + t, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)])
    if kind == 'forja':
        bx('stone', P(w * 0.38, h * 0.9, 0), (0.075, h * 2.1, 0.075), ry=a)
        bx('stone', P(-w * 0.75, 0.03, d * 0.2), (0.08, 0.05, 0.05), ry=a)
    elif kind == 'taverna':
        bx('timber', P(w * 0.3, h * 0.8, d / 2 + 0.06), (0.014, 0.014, 0.1), ry=a)
        bx('roof', P(w * 0.3, h * 0.62, d / 2 + 0.1), (0.07, 0.05, 0.01), ry=a)
        for k in (-1, 1):
            cyl(nm('barril'), P(k * 0.05 - w * 0.62, 0, d * 0.3), 0.022, 0.05, M['timber'], seg=8)
    elif kind == 'fazenda':
        cyl(nm('silo'), P(w * 0.8, 0, 0), 0.055, h * 1.8, M['stone'], seg=12)
        cyl(nm('silo_t'), P(w * 0.8, h * 1.8, 0), 0.066, 0.06, M['roof'], seg=12, r_top=0.004)
        for k in range(7):
            bx('timber', P(-0.2 + k * 0.066, 0.03, d * 0.5 + 0.16), (0.01, 0.06, 0.01), ry=a)
        bx('timber', P(0, 0.045, d * 0.5 + 0.16), (0.42, 0.008, 0.008), ry=a)
    elif kind == 'mina':
        for sx in (-1, 1):
            bx('timber', P(sx * 0.06, 0.08, d / 2 + 0.07), (0.02, 0.16, 0.02), ry=a)
        bx('timber', P(0, 0.165, d / 2 + 0.07), (0.16, 0.02, 0.03), ry=a)
        bx('dark', P(0, 0.075, d / 2 + 0.05), (0.1, 0.14, 0.02), ry=a)
    elif kind == 'portao':
        bx('stone', P(0, h * 0.85, 0), (w * 0.42, h * 1.9, w * 0.42), ry=a)
        cyl(nm('torre'), P(0, h * 1.8, 0), w * 0.33, 0.12, M['roof'], seg=4, r_top=0.004, rot_y=a + math.pi / 4)
    # o ramal do caminho
    L = math.hypot(x, z)
    for k in range(5):
        r = 0.66 + (L - d / 2 - 0.7) * k / 4
        bx('path', (x / L * r, 0.93, MZ + z / L * r), (0.06, 0.008, 0.06), ry=math.atan2(x, z))


for x, z, w, d, h, rf, kind in ((-1.12, -0.52, 0.22, 0.2, 0.13, 'thatch', 'mina'), (0.95, -0.66, 0.26, 0.2, 0.15, 'roof', 'forja'),
                                (1.15, 0.46, 0.30, 0.2, 0.17, 'roof', 'taverna'), (-0.95, 0.62, 0.32, 0.22, 0.17, 'thatch', 'fazenda'),
                                (0.12, 0.9, 0.2, 0.14, 0.12, 'roof', 'portao')):
    house(x, z, math.atan2(-x, -z), w, d, h, rf, kind)
# o bosque em volta: pinheirinhos de maquete
for k in range(74):
    a = R(0, TAU)
    x, z = math.sin(a) * R(1.2, 1.56), math.cos(a) * R(0.78, 1.06)
    if any(math.hypot(x - p[0], z - p[1]) < 0.3 for p in ((-1.12, -0.52), (0.95, -0.66), (1.15, 0.46), (-0.95, 0.62), (0.12, 0.9))) or math.hypot(x, z) < 0.74:
        continue
    y, s = ground(x, z) - 0.005, R(0.7, 1.2)
    cyl(nm('tronco'), (x, y, MZ + z), 0.008, 0.04 * s, M['timber'], seg=5)
    cyl(nm('copa'), (x, y + 0.03 * s, MZ + z), 0.042 * s, 0.12 * s, M['hedge'], seg=6, r_top=0.002)
# alfinetes vermelhos com barbante: alguém andou estudando a vila
pins = [(-1.12, -0.52), (0.95, -0.66), (1.15, 0.46), (-0.95, 0.62), (0.12, 0.9)]
for i, (x, z) in enumerate(pins):
    tube('chrome', (x + 0.1, 1.0, MZ + z + 0.06), (x + 0.1, 1.24, MZ + z + 0.06), 0.004, 5)
    sphere(nm('alf'), (x + 0.1, 1.25, MZ + z + 0.06), (0.016,) * 3, M['string'], seg=8, rings=6)
    tube('string', (x + 0.1, 1.24, MZ + z + 0.06), (0, 1.12, MZ), 0.003, 4)
tube('chrome', (0, 0.93, MZ), (0, 1.12, MZ), 0.005, 5)

# ================================================================ OS GABINETES na parede oeste
CX = -HW + 0.4
for ci, z in enumerate((-3.2, -1.6, 0.3, 2.2, 3.8)):
    bx('cab', (CX, 0.96, z), (0.7, 1.84, 1.2), bevel=0.015)
    bx('black', (CX, 0.03, z), (0.62, 0.06, 1.1))
    for r, y in enumerate((0.34, 0.8, 1.26, 1.68)):
        hh = 0.42 if r < 3 else 0.32
        out = {(1, 1): 0.42, (3, 1): 0.40, (0, 0): 0.22, (4, 2): 0.3}.get((ci, r), 0.0)
        fx = CX + 0.36 + out
        bx('cab2', (fx, y, z), (0.03, hh, 1.1), bevel=0.008)
        tube('chrome', (fx + 0.045, y + 0.02, z - 0.14), (fx + 0.045, y + 0.02, z + 0.14), 0.012, 6)
        bx('paper', (fx + 0.018, y + 0.12, z), (0.004, 0.07, 0.18))
        if out:  # a gaveta aberta: laterais, fundo e pastas em pé
            for s in (-1, 1):
                bx('cab', (fx - out / 2, y - 0.03, z + s * 0.52), (out, hh - 0.08, 0.015))
            bx('cab', (fx - out / 2, y - hh / 2 + 0.05, z), (out, 0.015, 1.04))
            for k in range(int(out / 0.045)):
                bx(['paper2', 'card', 'paper'][k % 3], (fx - 0.04 - k * 0.045, y - 0.01 + R(0, 0.05), z + R(-0.05, 0.05)), (0.012, hh - 0.1, 0.84), rz=R(-0.12, 0.12))
    for k in range(random.randint(1, 3)):  # caixas e pilhas em cima
        bx('card' if k % 2 else 'paper2', (CX + R(-0.08, 0.08), 1.88 + 0.09, z - 0.35 + k * 0.33), (R(0.32, 0.46), 0.18, R(0.24, 0.3)), ry=R(-0.2, 0.2), bevel=0.006)

# ================================================================ A ESCRIVANINHA na parede leste
DX = HW - 0.72
bx('wood', (DX, 0.79, 0.4), (1.05, 0.06, 3.1), bevel=0.015)
for z in (-0.85, 1.65):
    bx('wood', (DX + 0.02, 0.38, z), (0.9, 0.76, 0.52), bevel=0.01)
    for y in (0.2, 0.42, 0.63):
        bx('plank', (DX - 0.44, y, z), (0.03, 0.18, 0.44), bevel=0.008)
        sphere(nm('pux'), (DX - 0.47, y, z), (0.018,) * 3, M['chrome'], seg=8, rings=6)
bx('wood', (HW - 0.24, 0.5, 0.4), (0.04, 0.6, 2.0))
# o gravador de fita (os carretéis giram: são do jogo)
bx('black', (DX - 0.05, 0.9, -0.95), (0.42, 0.13, 0.6), bevel=0.02)
bx('chrome', (DX - 0.05, 0.968, -0.95), (0.36, 0.012, 0.54), bevel=0.004)
for k in range(5):
    bx('string' if k == 0 else 'black', (DX - 0.235, 0.985, -1.13 + k * 0.09), (0.04, 0.025, 0.06), bevel=0.006)
bx('led', (DX - 0.25, 0.93, -0.72), (0.012, 0.02, 0.03))
tube('black', (DX - 0.05, 0.86, -0.66), (DX + 0.4, 0.83, -0.4), 0.01, 5)
# o microfone de mesa
cyl(nm('mic_b'), (DX - 0.02, 0.82, -0.42), 0.06, 0.02, M['black'], seg=14)
tube('chrome', (DX - 0.02, 0.83, -0.42), (DX - 0.1, 1.05, -0.42), 0.009, 6)
sphere(nm('mic'), (DX - 0.11, 1.08, -0.42), (0.032, 0.042, 0.032), M['black'], seg=10, rings=8)
# as três fitas, com janelinha e etiqueta
for m, z in (('yellow', -0.12), ('red', 0.45), ('blue', 1.02)):
    bx(m, (DX - 0.26, 0.838, z), (0.13, 0.03, 0.2), ry=R(-0.25, 0.25), bevel=0.006)
    bx('paper', (DX - 0.27, 0.8545, z), (0.05, 0.003, 0.13))
    for s in (-1, 1):
        cyl(nm('fur'), (DX - 0.245, 0.853, z + s * 0.032), 0.012, 0.004, M['black'], seg=10)
# o abajur
cyl(nm('ab_b'), (DX + 0.18, 0.82, 1.55), 0.1, 0.03, M['rust'], seg=16)
tube('rust', (DX + 0.18, 0.84, 1.55), (DX + 0.14, 1.22, 1.55), 0.013)
cyl(nm('ab_c'), (DX + 0.08, 1.18, 1.55), 0.15, 0.14, M['cab2'], seg=16, r_top=0.06, cap=False)
sphere(nm('ab_l'), (DX + 0.08, 1.2, 1.55), (0.05,) * 3, M['lamp'], seg=10, rings=8)
for k in range(6):
    bx('paper' if k % 2 else 'paper2', (DX + 0.2, 0.823 + k * 0.004, 0.55 + R(-0.05, 0.05)), (0.24, 0.004, 0.32), ry=R(-0.5, 0.5))
# a cadeira afastada, como quem levantou com pressa
CXX, CZZ = 6.15, 2.75
bx('plank', (CXX, 0.46, CZZ), (0.42, 0.04, 0.42), ry=0.5, bevel=0.01)
for sx in (-1, 1):
    for sz in (-1, 1):
        lx, lz = sx * 0.18, sz * 0.18
        x, z = CXX + lx * math.cos(0.5) + lz * math.sin(0.5), CZZ - lx * math.sin(0.5) + lz * math.cos(0.5)
        bx('wood', (x, 0.23 if sx > 0 else 0.48, z), (0.04, 0.46 if sx > 0 else 0.96, 0.04), ry=0.5)
bx('plank', (CXX - 0.18 * math.cos(0.5), 0.84, CZZ + 0.18 * math.sin(0.5)), (0.03, 0.2, 0.4), ry=0.5, bevel=0.01)
# o quadro de cortiça acima da mesa: fotos, papéis e o barbante
bx('wood', (HW - 0.03, 1.95, 0.4), (0.06, 1.1, 2.3), bevel=0.01)
bx('cork', (HW - 0.065, 1.95, 0.4), (0.02, 1.0, 2.2))
pts = []
for k in range(15):
    z, y = -0.52 + (k % 5) * 0.46 + R(-0.07, 0.07), 1.62 + (k // 5) * 0.32 + R(-0.04, 0.04)
    ph = k % 3 == 1
    a = R(-0.18, 0.18)
    box(nm('nota'), (HW - 0.08, y, z), (0.006, 0.2, 0.17 if ph else 0.15), M['paper'], rot_x=a)
    if ph:
        box(nm('foto'), (HW - 0.0845, y + 0.012, z), (0.005, 0.14, 0.13), M['photo'], rot_x=a)
    sphere(nm('tacha'), (HW - 0.095, y + 0.085, z), (0.01,) * 3, M['string'], seg=6, rings=5)
    if ph:
        pts.append((HW - 0.098, y + 0.085, z))
for a, b in zip(pts, pts[1:]):
    tube('string', a, b, 0.004, 4)

# ================================================================ a estante de amostras (parede norte, canto leste)
SX, SZ = 5.75, -HD + 0.36
for sx in (-1, 1):
    for sz in (-1, 1):
        bx('steel', (SX + sx * 1.1, 1.05, SZ + sz * 0.22), (0.05, 2.1, 0.05))
for y in (0.2, 0.8, 1.4, 2.0):
    bx('steel', (SX, y, SZ), (2.24, 0.04, 0.5), bevel=0.006)
for r, y in enumerate((0.22, 0.82, 1.42)):
    x = SX - 0.9
    while x < SX + 0.95:
        k = random.random()
        if k < 0.45:  # pote com lodo dentro
            cyl(nm('pote'), (x, y, SZ), 0.09, 0.22, M['glass'], seg=12)
            cyl(nm('lodo_p'), (x, y + 0.004, SZ + 0.006), 0.093, R(0.06, 0.15), M['lodo'], seg=12)
            cyl(nm('tampa'), (x, y + 0.22, SZ), 0.094, 0.03, M['rust'], seg=12)
            x += 0.26
        elif k < 0.75:
            w = R(0.3, 0.42)
            bx('card', (x + w / 2 - 0.1, y + 0.13, SZ), (w, 0.26, 0.36), ry=R(-0.1, 0.1), bevel=0.008)
            bx('paper', (x + w / 2 - 0.1, y + 0.15, SZ + 0.188), (0.14, 0.08, 0.004))
            x += w + 0.08
        else:
            for j in range(4):
                bx(['wood', 'cab', 'card', 'string'][j], (x + j * 0.06 - 0.05, y + 0.15, SZ), (0.05, 0.3, 0.24))
            x += 0.32

# ================================================================ a mesa dos cristais (canto sudeste)
TX, TZ = 5.2, HD - 0.75
bx('steel', (TX, 0.84, TZ), (2.0, 0.05, 0.8), bevel=0.01)
for sx in (-1, 1):
    for sz in (-1, 1):
        bx('steel', (TX + sx * 0.92, 0.41, TZ + sz * 0.33), (0.05, 0.82, 0.05))
bx('steel', (TX, 0.3, TZ), (1.85, 0.03, 0.66))
for i, m in enumerate(('cr_g', 'cr_r', 'cr_b', 'cr_k')):
    x = TX - 0.72 + i * 0.48
    bx('wood', (x, 0.88, TZ), (0.3, 0.04, 0.3), bevel=0.008)
    for k in range(5):
        a = k / 5 * TAU
        r = 0.0 if k == 0 else 0.06
        hgt = 0.3 if k == 0 else R(0.13, 0.2)
        o = cyl(nm('cristal'), (x + math.sin(a) * r, 0.89, TZ + math.cos(a) * r), 0.045, hgt, M[m], seg=5, r_top=0.012,
                rot_x=0 if k == 0 else -math.cos(a) * 0.4, rot_z=0 if k == 0 else math.sin(a) * 0.4)
        for f in o.data.polygons:
            f.use_smooth = False
    bx('paper', (x, 0.868, TZ - 0.24), (0.16, 0.006, 0.08))
bx('card', (TX + 0.5, 0.5, TZ), (0.5, 0.36, 0.44), ry=0.1, bevel=0.01)
bx('card', (TX - 0.4, 0.46, TZ), (0.6, 0.28, 0.4), ry=-0.08, bevel=0.01)

# ================================================================ caixas de arquivo (canto sudoeste)
for x, y, z, a in ((-7.2, 0.2, 5.85, 0.05), (-6.5, 0.2, 5.8, -0.12), (-5.8, 0.2, 5.9, 0.2), (-6.9, 0.6, 5.85, 0.14), (-6.2, 0.6, 5.82, -0.06), (-6.6, 1.0, 5.86, 0.3)):
    bx('card', (x, y, z), (0.6, 0.38, 0.5), ry=a, bevel=0.012)
    bx('paper2', (x, y + 0.195, z), (0.62, 0.05, 0.52), ry=a, bevel=0.008)
    bx('paper', (x, y, z - 0.255), (0.2, 0.12, 0.012), ry=a)

# papéis pelo chão, em montinhos perto dos gabinetes e da escrivaninha
for k in range(46):
    cx, cz = random.choice(((-6.0, -1.4), (-5.8, 2.4), (5.7, 0.6), (3.0, -4.8), (-1.5, 4.0)))
    o = bx('paper' if k % 3 else 'paper2', (cx + random.gauss(0, 0.55), 0.008 + k * 0.0004, cz + random.gauss(0, 0.7)), (0.21, 0.003, 0.29), ry=R(0, TAU))

# ================================================================ O LODO: poças com volume, cortinas e gotas


def puddle(cx, cz, rx, rz, h=0.05, seed=0):
    vs, fs, N = [(cx, h, cz)], [], 36
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, TAU) for _ in range(4)]
    for ring, (k, y) in enumerate(((0.55, h * 0.95), (0.86, h * 0.7), (1.0, 0.004))):
        for i in range(N):
            a = i / N * TAU
            w = 1 + 0.16 * math.sin(3 * a + ph[0]) + 0.10 * math.sin(5 * a + ph[1]) + 0.07 * math.sin(9 * a + ph[2])
            vs.append((cx + math.sin(a) * rx * k * w, y, cz + math.cos(a) * rz * k * w))
    for i in range(N):
        j = (i + 1) % N
        fs.append((0, 1 + i, 1 + j))
        for r in range(2):
            fs.append((1 + r * N + i, 1 + (r + 1) * N + i, 1 + (r + 1) * N + j, 1 + r * N + j))
    mesh('lodo', vs, fs, smooth=True)


for i, (x, z, a, b, h) in enumerate(((-4.4, 4.7, 1.7, 1.2, 0.05), (3.9, 3.2, 1.3, 0.8, 0.045), (-3.9, -4.9, 2.2, 1.2, 0.07), (6.3, -4.1, 1.3, 1.5, 0.07),
                                     (1.4, -2.7, 0.8, 0.5, 0.035), (-1.2, 2.6, 0.6, 0.4, 0.03))):
    puddle(x, z, a, b, h, seed=i + 3)


def curtain(axis, fixed, s, c, w, drop, seed):
    """lodo que escorre pela parede: borda de baixo em dedos, com espessura; axis 'z' = parede norte, 'x' = leste/oeste"""
    rnd = random.Random(seed)
    N, K = 30, 9
    vs, fs = [], []
    ph = [rnd.uniform(0, TAU) for _ in range(3)]
    for i in range(N + 1):
        u = i / N
        env = math.sin(u * math.pi) ** 0.5
        L = drop * env * (0.62 + 0.24 * math.sin(u * 17 + ph[0]) + 0.16 * math.sin(u * 31 + ph[1]))
        L = max(L, 0.05)
        for k in range(K + 1):
            v = k / K
            t = 0.012 + 0.07 * env * (0.5 + 0.5 * math.sin(u * 24 + ph[2])) * (0.5 + v * 0.9) * (1 if k < K else 0.2)
            p, y = c + (u - 0.5) * w, H - L * v
            vs.append((p, y, fixed + s * t) if axis == 'z' else (fixed + s * t, y, p))
    for i in range(N):
        for k in range(K):
            a = i * (K + 1) + k
            fs.append((a, a + 1, a + K + 2, a + K + 1))
    o = mesh('lodo', vs, fs, smooth=True)
    # a normal para dentro da sala
    want = Vector((0, -s, 0)) if axis == 'z' else Vector((s, 0, 0))
    if sum((f.normal.dot(want) for f in o.data.polygons)) < 0:
        o.data.flip_normals()


curtain('z', -HD, 1, -4.0, 3.6, 3.3, 1)
curtain('z', -HD, 1, 4.0, 1.5, 1.7, 2)
curtain('x', -HW, 1, 5.2, 2.2, 2.3, 3)
curtain('x', HW, -1, -4.2, 3.0, 3.3, 4)
curtain('x', HW, -1, 3.6, 1.8, 1.3, 5)
curtain('x', -HW, 1, -5.2, 2.0, 2.9, 6)
# gotas penduradas no teto
for k in range(22):
    x, z = random.choice(((-4, -4.8), (6.2, -4.2), (-5, 4.8), (3.8, 3.2)))
    x, z = x + random.gauss(0, 0.7), z + random.gauss(0, 0.6)
    x, z = max(-7.7, min(7.7, x)), max(-6.2, min(6.2, z))
    L = R(0.12, 0.5)
    cyl(nm('gota'), (x, H - L, z), 0.012, L, M['lodo'], seg=7, r_top=0.05)
    sphere(nm('gota_p'), (x, H - L, z), (0.022, 0.035, 0.022), M['lodo'], seg=8, rings=6)

# o ralo entupido no meio do corredor
bx('rust', (2.6, 0.008, -0.9), (0.6, 0.012, 0.6))
for k in range(6):
    bx('dark', (2.38 + k * 0.088, 0.016, -0.9), (0.035, 0.004, 0.5))

# as calhas dos tubos do teto (a luz e o tubo são do jogo)
for x in (-2.6, 2.6):
    for z in (-2.6, 3.4):
        bx('steel', (x, H - 0.05, z), (1.6, 0.08, 0.24), bevel=0.01)
        for s in (-1, 1):
            bx('black', (x + s * 0.74, H - 0.1, z), (0.05, 0.08, 0.1))

finalize(OUT)
