"""
SANTO BERÇO — CAMPO DE BATALHA — public/arenas/santo_berco_campo.glb

O vilarejo inteiro de Santo Berço como campo de batalha aberto (70 x 80 m), no layout do mapa oficial (wiki
"Santo Berço": o Labirinto Infinito no centro; Fazenda ao norte, Ferraria a noroeste, Minas a oeste, Taverna a
nordeste, Hotel a leste, a entrada com a Torre do Porteiro a leste, o Bosque da Provação ao sul e a Casa do Doutor a
sudoeste).

UMA FONTE SÓ: as posições, medidas e alturas vêm de tools/blender/santo_berco_campo.json, gravado do layout do jogo
(src/arena/santoBercoCampo.js) por `node tools/export-campo-layout.mjs`. O jogo usa os MESMOS números para a colisão
(telhados pisáveis, rochedos, sacadas), então o que se vê aqui é onde se pisa lá.

Casas, telhados, torre, sebes, árvores, tocos, pedras, cercas, carroças, barracas e lampiões são PEÇAS PRONTAS dos
kits gratuitos do Kenney (CC0): Fantasy Town Kit, Nature Kit e Castle Kit (tools/blender/kenney.py). Feitos aqui só os
elementos do lugar: o chão com relevo, o Símbolo Espiral, a névoa do Labirinto, as estátuas dos Cinco Guardiões, os
cristais, o Lodo Preto, o rochedo das Minas, as sacadas, o andaime e as placas.
Coordenadas do JOGO: x direita, y cima, z na direção da câmera inicial (norte = -z).
"""
import sys, os, math, random, json
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import bmesh
from mathutils import Vector
from arena_lib import *
from arena_lib import _obj_from_bmesh
from lib import material, TAU
from kenney import put, tower, join_pieces, _load

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'santo_berco_campo.glb'
L = json.load(open(os.path.join(os.path.dirname(__file__), 'santo_berco_campo.json'), encoding='utf8'))
random.seed(8)
start()

M = {
    'dirt': material('dirt', '#7a5a3a', 1),
    'grass': material('grass_lush', '#4a6a2a', 1),
    'grass_out': material('irish_grass', '#3e5a26', 1),
    'cobble': material('cobble_street', '#8a8070', 0.95),
    'stone': material('stone_block', '#8a8478', 0.95),
    'field': material('field_stone', '#7a7268', 0.95),
    'statue': material('statue_stone', '#9a968c', 0.95),
    'wood': material('wood_plank', '#6a4a30', 0.9),
    'oak': material('oak_timber', '#5a3e26', 0.9),
    'hay': material('hay', '#d8b860', 1),
    'barrel': material('barrel_wood', '#7a5434', 0.9),
    'rock': material('canyon_rock', '#7a726a', 0.95),
    'rock2': material('canyon_rock_dark', '#5a544e', 0.95),
    'cave': material('cave_dark', '#0a080c', 1),
    'forge': material('forge_fire', '#ff7a2a', 0.3, emission='#ff6a1a', strength=6),
    'symbol': material('spiral_symbol', '#ffffff', 0.9, alpha=0.99),
    'lodo': material('lodo_black', '#060508', 0.15),
    'mist': material('mist_spiral', '#d8d4e0', 0.9, alpha=0.32),
    'carve': material('sign_carve', '#2a1a10', 0.9),
    'crop': material('crop_leaf', '#3e5a2a', 1),
    'soil': material('village_mud', '#5a4330', 1),
}
CRYSTAL = {
    'verde': material('crystal_green', '#3aff8a', 0.2, emission='#2aff7a', strength=0.8),
    'vermelho': material('crystal_red', '#ff3a4a', 0.2, emission='#ff2a3a', strength=0.8),
    'azul': material('crystal_blue', '#3a8aff', 0.2, emission='#2a7aff', strength=0.8),
    'preto': material('crystal_black', '#14101a', 0.15, metal=0.4),
}
# as folhas de cores estranhas do Santo Berço (a vegetação muda): tingem as árvores do Nature Kit
STRANGE = [(0.42, 0.24, 0.55), (0.78, 0.62, 0.22), (0.18, 0.48, 0.42), (0.66, 0.3, 0.42), (0.3, 0.45, 0.2)]
TREES = ['tree_oak', 'tree_fat', 'tree_default', 'tree_detailed', 'tree_plateau', 'tree_tall', 'tree_thin']
PINES = ['tree_pineTallA_detailed', 'tree_pineTallB_detailed', 'tree_pineTallC_detailed', 'tree_pineRoundA', 'tree_pineRoundC']

# ---------------------------------------------------------------- o chão (mapa de altura do JSON)
G = L['grid']
GO = L['outer']


def gdim(g):
    return int(round((g['maxX'] - g['minX']) / g['step'])) + 1, int(round((g['maxZ'] - g['minZ']) / g['step'])) + 1


NX, NZ = gdim(G)
HT = G['heights']


def sample(g, x, z):
    nx, nz = gdim(g)
    ht = g['heights']
    fx = min(max((x - g['minX']) / g['step'], 0), nx - 1.0001)
    fz = min(max((z - g['minZ']) / g['step'], 0), nz - 1.0001)
    i, j = int(fx), int(fz)
    tx, tz = fx - i, fz - j
    a, b = ht[j * nx + i], ht[j * nx + i + 1]
    c, d = ht[(j + 1) * nx + i], ht[(j + 1) * nx + i + 1]
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz


def height(x, z):
    """o chão em qualquer ponto: a grade fina (área de luta + folga) ou a grossa (os morros de fora)"""
    if G['minX'] <= x <= G['maxX'] and G['minZ'] <= z <= G['maxZ']:
        return sample(G, x, z)
    return sample(GO, x, z)


R = L['roads']


def seg_dist(x, z, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    t = max(0.0, min(1.0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
    return math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)


def on_road(x, z, pad=0.0):
    r = math.hypot(x, z)
    if R['ring']['inner'] - pad < r < R['ring']['outer'] + pad:
        return True
    return any(seg_dist(x, z, p[k], p[k + 1]) < R['width'] + pad for p in R['paths'] for k in range(len(p) - 1))


def terrain():
    """A grade inteira vira uma malha; cada quadrado vai para a terra (estradas) ou para a grama."""
    for mat_key, want_road in (('dirt', True), ('grass', False)):
        bm = bmesh.new()
        verts = {}

        def v(i, j):
            if (i, j) not in verts:
                x = G['minX'] + i * G['step']
                z = G['minZ'] + j * G['step']
                verts[(i, j)] = bm.verts.new(B(x, HT[j * NX + i], z))
            return verts[(i, j)]
        for j in range(NZ - 1):
            for i in range(NX - 1):
                cx = G['minX'] + (i + 0.5) * G['step']
                cz = G['minZ'] + (j + 0.5) * G['step']
                if on_road(cx, cz) != want_road:
                    continue
                f = bm.faces.new([v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)])
                f.smooth = True
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces:
            if f.normal.z < 0:
                f.normal_flip()
        _obj_from_bmesh(f'GROUND_campo_{mat_key}', bm, M[mat_key])
    # os MORROS de fora (debaixo da mata), na grade grossa; por baixo da fina na faixa de folga (sem frestas)
    bm = bmesh.new()
    verts = {}
    nx, nz = gdim(GO)
    st = GO['step']
    inner = (G['minX'] + 3, G['maxX'] - 3, G['minZ'] + 3, G['maxZ'] - 3)

    def vo(i, j):
        if (i, j) not in verts:
            x = GO['minX'] + i * st
            z = GO['minZ'] + j * st
            verts[(i, j)] = bm.verts.new(B(x, GO['heights'][j * nx + i] - 0.12, z))
        return verts[(i, j)]
    for j in range(nz - 1):
        for i in range(nx - 1):
            x0, z0 = GO['minX'] + i * st, GO['minZ'] + j * st
            if x0 >= inner[0] and x0 + st <= inner[1] and z0 >= inner[2] and z0 + st <= inner[3]:
                continue
            f = bm.faces.new([vo(i, j), vo(i, j + 1), vo(i + 1, j + 1), vo(i + 1, j)])
            f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    _obj_from_bmesh('GROUND_morros', bm, M['grass_out'])


terrain()

# ---------------------------------------------------------------- utilidades


def local(s, u, v):
    """ponto local (u ao longo de hw, v ao longo de hd) da peça s → mundo do jogo"""
    c, sn = math.cos(s['rot']), math.sin(s['rot'])
    return (s['cx'] + u * c + v * sn, s['cz'] - u * sn + v * c)


def piece_dims(kit, name):
    """tamanho da peça do Kenney em unidades do kit: (largura x, fundo, altura)"""
    o = _load(kit, name)
    xs = [p[0] for p in o.bound_box]
    ys = [p[1] for p in o.bound_box]
    zs = [p[2] for p in o.bound_box]
    return max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs), min(zs)


def fit(kit, name, s, mode='box', prefix='OCC_'):
    """Peça do Kenney encaixada na caixa da colisão (largura 2hw, fundo 2hd, altura top)."""
    w, d, h, z0 = piece_dims(kit, name)
    sx, sy, sz = 2 * s['hw'] / max(w, 1e-3), 2 * s['hd'] / max(d, 1e-3), s['top'] / max(h, 1e-3)
    if mode == 'width':
        sy = sz = sx
    elif mode == 'uniform':
        sx = sy = sz = min(sx, sy)
    return put(kit, name, (s['cx'], s['base'] - z0 * sz, s['cz']), s['rot'], sy, prefix=prefix, sx=sx, up=sz, center=True)


def crystals(name, pos, kind, size=1.0):
    x, y, z = pos
    for k in range(5):
        a = k / 5 * TAU + random.uniform(-0.3, 0.3)
        hh = size * random.uniform(0.7, 1.6)
        cyl(f'{name}_{k}', (x + math.sin(a) * 0.25 * size, y, z + math.cos(a) * 0.25 * size), 0.18 * size, hh, CRYSTAL[kind], seg=6, r_top=0.0, rot_y=a, rot_x=random.uniform(0.15, 0.5))


def rock(name, pos, size, mat, rot_y=0.0, jit=0.12, layers=3):
    """bloco de pedra em estratos (o paredão do rochedo): o topo fica plano na altura da colisão"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.5], cuts=layers - 1, use_grid_fill=True)
    w, h, d = size
    shift = {}
    for v in bm.verts:
        lv = round((v.co.z + 0.5) * layers)
        if lv not in shift:
            k = 0 if lv >= layers else jit
            shift[lv] = (random.uniform(-k, k) * w, random.uniform(-k, k) * d, 1 + random.uniform(0, k) * 0.8)
        sx, sy, kk = shift[lv]
        v.co = Vector((v.co.x * w * kk + sx, v.co.y * d * kk + sy, (v.co.z + 0.5) * h))
    o = _obj_from_bmesh(name, bm, mat)
    return place(o, pos, rot_y)


# ---------------------------------------------------------------- cores: as peças do kit leem um atlas 8 x 8 (colormap);
# trocar a célula do UV troca a cor sem textura nova. Células (coluna, linha de cima para baixo):
# telhado vermelho (0, 6-7); tábuas (5, 6-7) e vigas (4, 6-7) da parede de madeira; pedra (1, 4-5).
def drape(name, x0, z0, w, dd, mat, lift=0.05, step=0.5):
    """retângulo de chão (canteiro) que segue o relevo: grade de `step` m na altura do terreno + `lift`"""
    bm = bmesh.new()
    nx = max(1, int(math.ceil(w / step)))
    nz = max(1, int(math.ceil(dd / step)))
    vs = []
    for j in range(nz + 1):
        for i in range(nx + 1):
            x = x0 - w / 2 + w * i / nx
            z = z0 - dd / 2 + dd * j / nz
            vs.append(bm.verts.new(B(x, height(x, z) + lift, z)))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            bm.faces.new((vs[a], vs[a + nx + 1], vs[a + nx + 2], vs[a + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    return _obj_from_bmesh(name, bm, mat)


def remap(o, mapping):
    """move os polígonos cujas UVs caem numa célula de `mapping` para a célula de destino (mesmo degradê)"""
    if not mapping:
        return o
    uv = o.data.uv_layers.active.data
    for p in o.data.polygons:
        li = list(p.loop_indices)
        u = sum(uv[i].uv[0] for i in li) / len(li)
        v = sum(uv[i].uv[1] for i in li) / len(li)
        cell = (int(u * 8), int((1 - v) * 8))
        to = mapping.get(cell)
        if not to:
            continue
        du, dv = (to[0] - cell[0]) / 8, -(to[1] - cell[1]) / 8
        for i in li:
            uv[i].uv[0] += du
            uv[i].uv[1] += dv
    return o


def rows(col_from, col_to, r_from=(6, 7), r_to=None):
    r_to = r_to or r_from
    return {(col_from, a): (col_to, b) for a, b in zip(r_from, r_to)}


ROOF = {
    'red': {},
    'slate': rows(0, 6),  # ardósia escura
    'bluegray': rows(0, 7),
    'brown': rows(0, 5),
    'green': rows(0, 3),  # musgo
    'blue': rows(0, 3, (6, 7), (2, 3)),
}
WALLS = {
    'wood': {},
    'plaster': {**rows(5, 2), **rows(4, 5)},  # ENXAIMEL: reboco claro entre vigas escuras
    'dark': {**rows(5, 6), **rows(4, 5)},  # o Hotel: tábuas quase pretas, vigas marrons
}
STONE_DARK = rows(1, 0, (4, 5), (4, 5))  # pedra cinza-escura (torre, ferraria)

# ---------------------------------------------------------------- casa do Fantasy Town Kit nas medidas do layout
ROOF_H = None


def campo_house(s):
    """Casa de enxaimel (ou pedra) do kit, com o telhado ESCALADO para subir `rise` m (o mesmo do jogo)."""
    global ROOF_H
    a = s['art']
    W, D = a['cells']
    floors = a['floors']
    wood = a.get('wood', True)
    sc = 3.0
    if ROOF_H is None:
        ROOF_H = piece_dims('town', 'roof-high')[2]  # altura da rampa do telhado (unidades do kit)
    x0, z0, y0 = s['cx'], s['cz'], s['base']
    ca, sa = math.cos(s['rot']), math.sin(s['rot'])

    def at(lx, ly, lz):
        return (x0 + (lx * ca + lz * sa) * sc, y0 + ly * sc, z0 + (-lx * sa + lz * ca) * sc)

    out = []
    cx, cz = (W - 1) / 2, (D - 1) / 2
    walls = WALLS.get(a.get('walls', 'wood'), {})
    roofmap = ROOF.get(a.get('roof', 'red'), {})
    detail = ['wall-wood-detail-cross', 'wall-wood-detail-diagonal', 'wall-wood-detail-horizontal']
    for fl in range(floors):
        stone = (not wood) or (floors > 1 and fl == 0)
        w_plain = 'wall' if stone else 'wall-wood'
        w_win = 'wall-window-shutters' if stone else 'wall-wood-window-shutters'
        w_door = 'wall-door' if stone else 'wall-wood-door'
        for i in range(W):
            for j in range(D):
                lx, lz = i - cx, j - cz
                faces = []
                if j == D - 1:
                    faces.append(-math.pi / 2)
                if j == 0:
                    faces.append(math.pi / 2)
                if i == W - 1:
                    faces.append(0.0)
                if i == 0:
                    faces.append(math.pi)
                for f in faces:
                    front = abs(f + math.pi / 2) < 1e-3
                    piece = w_plain
                    if front and fl == 0 and i == min(1, W - 1):
                        piece = w_door
                    elif front or (fl > 0 and (i + j) % 2 == 0) or (a.get('barn') is None and (i + j + fl) % 3 == 1):
                        piece = w_win
                    elif not stone and a.get('walls') in ('plaster', 'dark'):
                        piece = detail[(i + 2 * j + fl) % 3]  # o desenho das vigas do enxaimel
                    o = put('town', piece, at(lx, fl, lz), s['rot'] + f, sc, 'OCC_')
                    out.append(remap(o, STONE_DARK if stone and not wood else (walls if not stone else {})))
    up = a['rise'] / max(ROOF_H, 1e-3)  # escala vertical do telhado: sobe exatamente `rise`
    for i in range(W):
        lx = i - cx
        if D == 1:
            out.append(remap(put('town', 'roof-high-gable', at(lx, floors, 0), s['rot'], sc, 'OCC_', up=up), roofmap))
        else:
            for j in range(D):
                lz = j - cz
                # águas-furtadas (a janelinha no telhado) na frente das casas grandes
                piece = 'roof-high-window' if a.get('dormer') and lz > 0 and i % 2 == 1 and 0 < i < W - 1 else 'roof-high'
                out.append(remap(put('town', piece, at(lx, floors, lz), s['rot'] + (math.pi / 2 if lz > 0 else -math.pi / 2), sc, 'OCC_', up=up), roofmap))
    obj = join_pieces(out, f"OCC_KEN_house_{s['name']}")
    # alicerce de pedra: no terreno inclinado a casa não fica "flutuando"
    box(f"plinth_{s['name']}", (x0, y0 - 1.0, z0), (W * sc + 0.3, 2.4, D * sc + 0.3), M['field'], rot_y=s['rot'])
    return obj


# ---------------------------------------------------------------- as peças do layout
for s in L['surfaces']:
    a = s.get('art')
    if not a:
        continue
    t = a['type']
    n = s['name']
    base = s['base']
    top = s['top']
    bottom = s.get('bottom')
    if t == 'house':
        campo_house(s)
    elif t == 'tower':
        # a TORRE DO PORTEIRO (no mapa: clara, de telhado vermelho, num morrinho): uma janela por andar girando em volta, ameias de madeira e telhado de ardósia
        out = []
        fl_n = a.get('floors', 4)
        for fl in range(fl_n):
            for k, f in enumerate((0.0, math.pi / 2, math.pi, -math.pi / 2)):
                piece = 'wall'
                if fl == 0 and abs(f + math.pi / 2) < 1e-3:
                    piece = 'wall-door'
                elif k == fl % 4 or (fl == fl_n - 1):
                    piece = 'wall-window-small' if fl < fl_n - 1 else 'wall-window-stone'
                elif (fl + k) % 3 == 0:
                    piece = 'wall-detail-cross'
                out.append(remap(put('town', piece, (s['cx'], base + fl * 3.0, s['cz']), f, 3.0, 'OCC_'), {} if a.get('light') else STONE_DARK))
        out.append(remap(put('town', 'roof-high-point', (s['cx'], base + fl_n * 3.0, s['cz']), 0.0, 3.0, 'OCC_', up=1.25), ROOF['red' if a.get('light') else 'slate']))
        join_pieces(out, f'OCC_KEN_tower_{n}')
    elif t == 'block':
        stack = a.get('stack', 1)
        for k in range(stack):
            h = top / stack
            box(f'{n}_{k}', (s['cx'], base + h * (k + 0.5), s['cz']), (2 * s['hw'] - k * 0.1, h, 2 * s['hd'] - k * 0.1), M.get(a.get('mat'), M['stone']) if a.get('mat') not in ('hay', 'stone_block') else (M['hay'] if a['mat'] == 'hay' else M['stone']), rot_y=s['rot'] + k * 0.08, bevel=0.06)
    elif t == 'statue':
        # um dos CINCO GUARDIÕES: doutor de manto e capuz, com um livro (em cima do pedestal de 1,2 m)
        y = base + 1.2
        cx, cz = s['cx'], s['cz']
        cyl(f'robe_{n}', (cx, y, cz), 0.62, 2.6, M['statue'], seg=12, r_top=0.28)
        sphere(f'head_{n}', (cx, y + 2.95, cz), (0.3, 0.36, 0.32), M['statue'])
        cyl(f'hood_{n}', (cx, y + 2.65, cz), 0.42, 0.8, M['statue'], seg=10, r_top=0.1)
        fx, fz = local(s, 0, 0.5)
        box(f'book_{n}', (fx, y + 1.7, fz), (0.55, 0.45, 0.16), M['statue'], rot_y=s['rot'])
    elif t == 'fence':
        # cerca de tábuas do Nature Kit, em trechos de ~1,5 m ao longo da colisão
        fw, fd, fh, fz0 = piece_dims('nature', 'fence_planks')
        count = max(1, int(round(2 * s['hw'] / 1.5)))
        seg = 2 * s['hw'] / count
        for k in range(count):
            u = -s['hw'] + seg * (k + 0.5)
            x, z = local(s, u, 0)
            sx = seg / max(fw, 1e-3)
            put('nature', 'fence_planks', (x, height(x, z), z), s['rot'], sx, sx=sx, up=1.0 / max(fh, 1e-3), center=True)
    elif t == 'kenney':
        fit(a['kit'], a['piece'], s, mode=a.get('fitTo', 'box'))
    elif t == 'forge':
        cyl(f'{n}_hearth', (s['cx'], base, s['cz']), s['hw'], top, M['stone'], seg=10)
        cyl(f'FLICKER_{n}_fire', (s['cx'], base + top, s['cz']), s['hw'] * 0.65, 0.4, M['forge'], seg=10, r_top=0.15)
        x, z = local(s, -1.6, 0.6)
        put('town', 'blade', (x, height(x, z), z), s['rot'], 3.0)
    elif t == 'rock':
        # o paredão das Minas: pedra em estratos nas medidas do degrau (topo plano = onde se pisa), fundo no morro (2,5 m
        # abaixo do centro: no lado de baixo da encosta a pedra não fica flutuando); as peças de penhasco
        # do Nature Kit saíram brancas no atlas, então a pedra é nossa
        rock(f'{n}_rocha', (s['cx'], base - 2.5, s['cz']), (2 * s['hw'], top + 2.5, 2 * s['hd']), M['field'] if len(n) % 2 else M['stone'], rot_y=s['rot'], layers=4)
        for k in range(3):  # pedras soltas do kit em volta da base
            u, v = random.uniform(-1, 1) * s['hw'], (1 if k % 2 else -1) * (s['hd'] + 0.4)
            x, z = local(s, u, v)
            put('nature', random.choice(['rock_largeA', 'rock_largeB', 'rock_smallC', 'rock_tallA']), (x, height(x, z), z), random.uniform(0, TAU), random.uniform(1.5, 2.5))
    elif t == 'cave':
        # a boca da caverna das Minas: o paredão escuro com a gruta (um vão preto) virado para o rochedo
        rock(f'{n}_paredao', (s['cx'], base - 0.5, s['cz']), (2 * s['hw'] + 3.2, top + 0.5, 2 * s['hd'] + 2.0), M['rock2'], rot_y=s['rot'], layers=4)
        x, z = local(s, 0, s['hd'] + 1.0)
        rock(f'{n}_gruta', (x, height(x, z) - 0.2, z), (2.2, 2.6, 0.5), M['cave'], rot_y=s['rot'], jit=0.05, layers=2)
        x, z = local(s, 0, s['hd'] + 1.6)
        crystals(f'{n}_cr', (x + 1.2, height(x + 1.2, z + 0.5), z + 0.5), 'preto', 1.2)
    elif t == 'balcony':
        th = top - (bottom if bottom is not None else top - 0.25)
        box(f'{n}_piso', (s['cx'], top - th / 2, s['cz']), (2 * s['hw'], th, 2 * s['hd']), M['wood'], rot_y=s['rot'])
        for u in (-s['hw'] + 0.15, s['hw'] - 0.15):
            x, z = local(s, u, s['hd'] - 0.15)
            gy = height(x, z)
            box(f'{n}_pe{u:+.1f}', (x, (gy + top) / 2, z), (0.18, top - gy, 0.18), M['oak'], rot_y=s['rot'])
            box(f'{n}_grade{u:+.1f}', (x, top + 0.45, z), (0.1, 0.9, 0.1), M['oak'], rot_y=s['rot'])
        x, z = local(s, 0, s['hd'] - 0.08)
        box(f'{n}_corrimao', (x, top + 0.9, z), (2 * s['hw'], 0.08, 0.08), M['oak'], rot_y=s['rot'])
        if a.get('sign'):
            x, z = local(s, 0, s['hd'] + 0.05)
            box(f'{n}_placa', (x, top - 0.6, z), (2.4, 0.6, 0.08), M['wood'], rot_y=s['rot'])
            text(f'{n}_txt', a['sign'], (x + math.sin(s['rot']) * 0.06, top - 0.78, z + math.cos(s['rot']) * 0.06), 0.42, M['carve'], rot_y=s['rot'], depth=0.02)
    elif t == 'post':
        cyl(f'{n}', (s['cx'], base, s['cz']), s['hw'], top, M['oak'], seg=8)
    elif t == 'gateBeam':
        box(f'{n}', (s['cx'], (top + bottom) / 2, s['cz']), (2 * s['hw'], top - bottom, 2 * s['hd']), M['oak'], rot_y=s['rot'])
        if a.get('sign'):
            for side in (1, -1):
                x, z = local(s, 0, side * (s['hd'] + 0.06))
                box(f'{n}_placa{side}', (x, bottom - 0.5, z), (min(2 * s['hw'] - 0.6, 5.4), 0.9, 0.12), M['wood'], rot_y=s['rot'])
                tx, tz = local(s, 0, side * (s['hd'] + 0.14))
                text(f'{n}_txt{side}', a['sign'], (tx, bottom - 0.72, tz), 0.5, M['carve'], rot_y=s['rot'] + (0 if side > 0 else math.pi), depth=0.03)
    elif t in ('crate', 'scaffold'):
        if t == 'crate':
            box(f'{n}', (s['cx'], base + top / 2, s['cz']), (2 * s['hw'], top, 2 * s['hd']), M['wood'], rot_y=s['rot'], bevel=0.04)
        else:
            box(f'{n}_tampo', (s['cx'], base + top - 0.1, s['cz']), (2 * s['hw'], 0.2, 2 * s['hd']), M['wood'], rot_y=s['rot'])
            for u in (-1, 1):
                for v in (-1, 1):
                    x, z = local(s, u * (s['hw'] - 0.1), v * (s['hd'] - 0.1))
                    gy = height(x, z)
                    box(f'{n}_pe{u}{v}', (x, (gy + base + top) / 2, z), (0.14, base + top - gy, 0.14), M['oak'], rot_y=s['rot'])
    elif t == 'barrels':
        for k, (u, v) in enumerate(((-0.35, -0.3), (0.35, -0.25), (0, 0.38))):
            x, z = local(s, u, v)
            cyl(f'{n}_{k}', (x, base, z), 0.38, top, M['barrel'], seg=12)
    elif t == 'log':
        # as toras deitadas em volta dos campos de tocos do Bosque (o close do mapa oficial)
        fit('nature', 'log_large', {**s, 'base': base - 0.05, 'top': top + 0.05}, mode='box', prefix='')
    elif t == 'bench':
        fit('town', 'stall-bench', s, mode='box')
    elif t == 'tree':
        # as árvores do Bosque (os Luzidios são as árvores; cada um tem a sua): troncos altos de copa estranha
        if a.get('grove') and random.random() < 0.4:
            put('nature', random.choice(PINES), (s['cx'], base, s['cz']), s['rot'], random.uniform(8, 11))
        else:
            put('nature', random.choice(TREES), (s['cx'], base, s['cz']), s['rot'], random.uniform(7.5, 9.5), tint={'leafsGreen': random.choice(STRANGE)})

# ---------------------------------------------------------------- decoração (sem colisão)
SURF = [s for s in L['surfaces']]


def inside_any(x, z, pad=0.6):
    for s in SURF:
        dx, dz = x - s['cx'], z - s['cz']
        c, sn = math.cos(s['rot']), math.sin(s['rot'])
        u, v = dx * c - dz * sn, dx * sn + dz * c
        if abs(u) < s['hw'] + pad and abs(v) < s['hd'] + pad:
            return True
    return False


BD = L['bounds']
for d in L['decor']:
    t = d['type']
    if t == 'labyrinth':
        # o LABIRINTO INFINITO: anéis de sebe do kit (com passagens) e a névoa girando por cima
        HS = 5.0
        for ring, rad in enumerate(d['rings']):
            n = int(rad * TAU / HS) + 1
            gaps = (0.0,) if ring == 0 else ((ring * 1.3,) if ring == 1 else (0.4, 3.6))
            for k in range(n):
                a = (k + 0.5) / n * TAU
                if ring > 0 and any(abs(((a - g + math.pi) % TAU) - math.pi) < 0.32 for g in gaps):
                    continue
                x, z = math.sin(a) * rad, math.cos(a) * rad
                put('town', 'hedge-large', (x, 0, z), a - math.pi / 2, HS)
        cyl('FLOOR_labirinto', (0, 0.01, 0), d['r'], 0.04, M['soil'], seg=32)
        for k in range(4):
            cyl(f'SPIN_mist{k}', (0, 3.2 + k * 1.1, 0), d['r'] + 0.6 - k * 1.7, 0.5, M['mist'], seg=28, r_top=d['r'] - 0.4 - k * 1.7)
    elif t == 'kenney':
        put(d['kit'], d['piece'], (d['cx'], d['base'], d['cz']), d.get('rot', 0), d.get('s', 3.0))
    elif t == 'lodo':
        cyl(f"FLOOR_lodo_{d['cx']:.0f}_{d['cz']:.0f}", (d['cx'], d['base'] - 0.01, d['cz']), d['r'], 0.06, M['lodo'], seg=18)
    elif t == 'crystals':
        crystals(f"crys_{d['cx']:.0f}_{d['cz']:.0f}", (d['cx'], d['base'], d['cz']), d['kind'], d.get('size', 1.0))
        put('nature', random.choice(['rock_largeB', 'rock_smallA', 'rock_smallFlatA']), (d['cx'] + 0.8, d['base'], d['cz'] + 0.5), random.uniform(0, TAU), 2.6)
    elif t == 'crops':
        # a plantação: canteiro de terra e fileiras de folhas
        x0, z0, w, dd = d['cx'], d['cz'], d['w'], d['d']
        # o canteiro ACOMPANHA o chão (o retângulo reto ficava flutuando no degrau da Fazenda; print do dono, 2026-12-11)
        drape(f'FLOOR_canteiro_{x0:.0f}', x0, z0, w, dd, M['soil'], lift=0.05)
        kind = 'crops_cornStageD' if x0 < 0 else 'crops_wheatStageB'
        for j in range(int(dd / 1.5)):
            for i in range(int(w / 1.3)):
                x = x0 - w / 2 + 0.65 + i * 1.3
                z = z0 - dd / 2 + 0.75 + j * 1.5
                put('nature', kind, (x, height(x, z) + 0.06, z), random.uniform(-0.2, 0.2), 1.6)
    elif t == 'vegetation':
        DECOR = ['plant_bushLarge', 'plant_bush', 'grass_large', 'grass_large', 'mushroom_redGroup', 'mushroom_tanGroup', 'flower_purpleA', 'flower_yellowB', 'flower_redA']
        rnd = random.Random(d.get('seed', 3))
        placed = 0
        tries = 0
        while placed < d['count'] and tries < d['count'] * 20:
            tries += 1
            x = rnd.uniform(BD['minX'] + 1, BD['maxX'] - 1)
            z = rnd.uniform(BD['minZ'] + 1, BD['maxZ'] - 1)
            if math.hypot(x, z) < 10.5 or on_road(x, z, 0.4) or inside_any(x, z):
                continue
            put('nature', rnd.choice(DECOR), (x, height(x, z), z), rnd.uniform(0, TAU), rnd.uniform(2.5, 4.5))
            placed += 1
    elif t == 'forest':
        # a MATA FECHADA (o fim do mapa): colada no limite da área de luta, densa nos primeiros `near` m (pinheiros
        # escuros e árvores de folhas roxas e amarelas, com arbustos na frente tapando os vãos entre os troncos) e mais
        # rala e simples subindo os morros até `far` m, onde a névoa apaga tudo. Juntada em blocos (poucas chamadas).
        rnd = random.Random(d.get('seed', 8))
        near, far = d['near'], d['far']
        chunks = {}
        FAR_TREES = ['tree_fat', 'tree_simple', 'tree_tall', 'tree_pineTallA', 'tree_pineTallB', 'tree_simple_fall', 'tree_fat_fall', 'tree_fat_darkh']
        # (peças leves: a mata tem centenas de árvores — 100–230 vértices cada)
        NEAR_TREES = ['tree_fat', 'tree_tall', 'tree_default', 'tree_simple', 'tree_cone', 'tree_fat_fall', 'tree_tall_fall', 'tree_default_dark', 'tree_simple_fall', 'tree_pineTallA_detailed', 'tree_pineTallB_detailed', 'tree_pineTallA', 'tree_pineTallB', 'tree_pineSmallA']

        def keep(o, x, z, band):
            q = (band, 0 if x < 0 else 1, 0 if z < 0 else 1)
            chunks.setdefault(q, []).append(o)

        def edge(x, z):
            return max(BD['minX'] - x, x - BD['maxX'], BD['minZ'] - z, z - BD['maxZ'])
        # 1) a primeira fileira: arbustos grandes encostados no limite (ninguém vê o "fim" entre os troncos)
        for side in range(4):
            a0, a1 = (BD['minZ'], BD['maxZ']) if side < 2 else (BD['minX'], BD['maxX'])
            k = 0.0
            while k < a1 - a0 + 4:
                t_ = a0 - 2 + k
                off = rnd.uniform(0.5, 2.2)
                if side == 0:
                    x, z = BD['maxX'] + off, t_
                elif side == 1:
                    x, z = BD['minX'] - off, t_
                elif side == 2:
                    x, z = t_, BD['maxZ'] + off
                else:
                    x, z = t_, BD['minZ'] - off
                o = put('nature', rnd.choice(['plant_bushLarge', 'plant_bushLarge', 'plant_bushDetailed', 'plant_bush']), (x, height(x, z) - 0.1, z), rnd.uniform(0, TAU), rnd.uniform(4.5, 7))
                keep(o, x, z, 'bush')
                k += rnd.uniform(1.8, 2.6)
        # 2) a mata densa e 3) os morros
        for band, step, lo, hi, prob, names, sc in (('near', 2.7, 0.4, near, 0.8, NEAR_TREES, (10, 16)),
                                                    ('far', 5.0, near, far, 0.45, FAR_TREES, (12, 19))):
            gx = BD['minX'] - hi
            while gx <= BD['maxX'] + hi:
                gz = BD['minZ'] - hi
                while gz <= BD['maxZ'] + hi:
                    x = gx + rnd.uniform(-0.45, 0.45) * step
                    z = gz + rnd.uniform(-0.45, 0.45) * step
                    gz += step
                    e = edge(x, z)
                    if e < lo or e > hi or rnd.random() > prob:
                        continue
                    name = rnd.choice(names)
                    pine = 'pine' in name
                    tint = None if (pine or '_fall' in name or '_dark' in name) else {'leafsGreen': rnd.choice(STRANGE)}
                    o = put('nature', name, (x, height(x, z) - 0.15, z), rnd.uniform(0, TAU), rnd.uniform(*sc), tint=tint)
                    keep(o, x, z, band)
                gx += step
        for q, objs in chunks.items():
            join_pieces(objs, f'KEN_mata_{q[0]}_{q[1]}{q[2]}')
    elif t == 'mist':
        pass  # (a névoa animada é do jogo: config.mist)

# o Símbolo Espiral entalhado numa laje redonda no anel, diante da estátua do sul (onde a luta começa)
SX, SZ = 0.0, 14.5
cyl('FLOOR_symbol_slab', (SX, height(SX, SZ) - 0.04, SZ), 3.1, 0.08, M['cobble'], seg=40)
plane('DECAL_spiral', (SX, height(SX, SZ) + 0.05, SZ), (5.8, 5.8), M['symbol'], facing='up')

finalize(OUT)
