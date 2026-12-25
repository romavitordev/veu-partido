"""
TORRE DA TV VARMINHO — public/arenas/torre.glb (OUTRO LADO: a 3ª dungeon, o território do Estrangeiro)
Pedido do dono (2026-11-13): "a nova fase do Outro Lado: Torre de Transmissão, onde o boss será o Estrangeiro".
Estudo completo e fontes: docs/TORRE-TRANSMISSAO.md (wiki "Torre da TV Varminho" + prints dos episódios 6 e 7 de Sinais
do Outro Lado em Referencias visuais/Mapas/torre-tv-varminho/).
Cânone: a RECEPÇÃO (balcão da Regina e o símbolo enorme da emissora), a SALA DE SEGURANÇA (grade 4 × 4 de monitores), o
ESCRITÓRIO EDITORIAL, o ESTÚDIO DO APRESENTADOR, o LABORATÓRIO do 4º andar (Doppelgangers de cabeça baixa nas paredes,
gosma verde, cápsulas com gente), OS BECOS do 5º (corredores amarelo-esverdeados; as salas dos casulos, dos armários de
ponta-cabeça, do Fusca Azul e a dos buracos), o CORREDOR DE CABOS do 6º até a porta verde e a SALA DO SINO (dois
terminais, o sino ornamentado sobre o fosso e seis cápsulas, uma com a Dara).
PROPOSTA: a disposição de cada sala, os móveis e as medidas; a sala dos buracos virou a SALA DAS PILASTRAS (o precipício
do pedido do dono): aqui só as bordas, o fosso e as paredes — as pilastras são do jogo (src/pve/pillars.js), porque
mudam de lugar depois de cada queda.

Cada sala é um MÓDULO solto, como na Escola: o jogo leva o jogador de uma para a outra pelas portas (src/pve/Dungeon.js).
Sem teto; as paredes que tampam a luta ficam transparentes (OCC_). Coordenadas iguais às de src/pve/dungeons.js
(DUNGEONS.estrangeiro).
"""
import sys, os, math, random
import bpy
sys.path.insert(0, os.path.dirname(__file__))
from arena_lib import *
from lib import material, TAU

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'torre.glb'
random.seed(1997)  # Sinais do Outro Lado
start()

M = {
    'wall': material('wall_torre', '#a89c80', 0.9),          # o bege de escritório dos anos 90
    'wall_dark': material('wall_torre_dark', '#3a3a36', 0.95),
    'carpet': material('carpet_torre', '#4a4e52', 1.0),
    'floor': material('floor_torre', '#6a665e', 0.7),
    'becos': material('wall_becos', '#b8b070', 0.9),          # os Becos: o papel de parede amarelo-esverdeado
    'becos_floor': material('carpet_becos', '#8a8048', 1.0),
    'lab': material('wall_lab_verde', '#2e4a2a', 0.8),
    'slime': material('slime_alheio', '#3a7a18', 0.2, emission='#4aaa20', strength=0.8),
    'wood': material('wood_torre', '#5a3e28', 0.7),
    'steel': material('steel_torre', '#6a6e72', 0.4, metal=0.7),
    'black': material('void_torre', '#030304', 1.0),
    'crt': material('crt_torre', '#1a1c1e', 0.5),
    'screen': material('screen_verde', '#2a5a2a', 0.3, emission='#5aff6a', strength=2.2),
    'screen_red': material('screen_vermelha', '#5a1a1a', 0.3, emission='#ff4a3a', strength=2.0),
    'lamp': material('lamp_torre', '#f0f0d8', 0.3, emission='#f8f0c8', strength=4),
    'logo': material('logo_varminho', '#2a8a3a', 0.4, emission='#3aff5a', strength=1.4),
    'paper': material('paper_torre', '#d8d0bc', 0.9),
    'red': material('extinguisher', '#a01a1a', 0.5),
    'sofa': material('sofa_torre', '#5a3a3a', 0.9),
    'blue': material('fusca_azul', '#2a5ab0', 0.35, metal=0.5),
    'glass': material('glass_torre', '#9ab0a8', 0.05, metal=0.8),
    'capsule': material('capsule_liquid', '#3a9a3a', 0.1, emission='#3aff4a', strength=1.0),
    'cable': material('cable_torre', '#151515', 0.6),
    'bell': material('bell_ornate', '#8a7a4a', 0.35, metal=0.9),
    'concrete': material('concrete_torre', '#4e4e4a', 0.95),
    'pit': material('pit_torre', '#000000', 1.0),
    'shadow': material('doppel_shadow', '#1e1e1a', 0.9),
    # v7.6.0: a mobília de verdade (prints dos ep. 6 e 7)
    'trim': material('rodape_torre', '#3e3428', 0.8),
    'trim_b': material('rodape_becos', '#4a4630', 0.85),
    'trim_l': material('rodape_lab', '#16241a', 0.8),
    'cab': material('arquivo_torre', '#8a8a80', 0.5, metal=0.4),
    'cab_f': material('arquivo_frente_torre', '#a09f92', 0.5, metal=0.3),
    'black2': material('plastico_torre', '#1c1d1f', 0.5),
    'beige': material('plastico_bege_torre', '#b4a98c', 0.6),
    'card': material('papelao_torre', '#8a6a44', 0.95),
    'cork': material('cortica_torre', '#7a5836', 1.0),
    'book_r': material('livro_r_torre', '#6a2a22', 0.8),
    'book_g': material('livro_g_torre', '#2c4434', 0.8),
    'book_y': material('livro_y_torre', '#8a6c30', 0.8),
    'book_b': material('livro_b_torre', '#2e3c56', 0.8),
    'leaf': material('folha_torre', '#2c5a2a', 0.8),
    'pot': material('vaso_torre', '#7a4a30', 0.85),
    'chrome': material('cromado_torre', '#a8acae', 0.25, metal=0.8),
    'water': material('agua_torre', '#7ab0c8', 0.1),
    'fabric': material('divisoria_torre', '#6c7468', 1.0),
    'curtain': material('cortina_torre', '#5a1e1a', 0.95),
    'pod': material('casulo_torre', '#56683a', 0.6),
    'pod_d': material('casulo_borda_torre', '#39432a', 0.75),
    'root': material('raiz_torre', '#1c2a1c', 0.6),
    'exit': material('exit_sign_torre', '#20a050', 0.4, emission='#30ff70', strength=3),
}

HH = 3.2   # altura das paredes
HA = 5.6   # a sala dos armários: os arquivos pendurados ficam acima da câmera (dono, 2026-12-25)
T = 0.22   # espessura


def wall(name, x0, x1, z0, z1, mat=None, h=HH):
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    w = max(abs(x1 - x0), T)
    d = max(abs(z1 - z0), T)
    box(f'OCC_{name}', (cx, h / 2, cz), (w, h, d), mat or M['wall'])
    col_box(name, (cx, h / 2, cz), (w, h, d))


def closed_room(name, x0, x1, z0, z1, floor='carpet', wmat=None, gaps=(), hh=HH):
    """sala fechada; gaps = vãos nas paredes laterais (lado 'L'|'R', meia largura) centrados em z=0"""
    if floor:
        box(f'FLOOR_{name}', ((x0 + x1) / 2, -0.05, (z0 + z1) / 2), (x1 - x0, 0.1, z1 - z0), M[floor])
    wall(f'{name}_back', x0 - T / 2, x1 + T / 2, z0 - T / 2, z0 - T / 2, wmat, hh)
    wall(f'{name}_front', x0 - T / 2, x1 + T / 2, z1 + T / 2, z1 + T / 2, wmat, hh)
    g = dict(gaps)
    for side, x in (('L', x0 - T / 2), ('R', x1 + T / 2)):
        if side in g:
            h = g[side]
            wall(f'{name}_{side}a', x, x, z0, -h, wmat)
            wall(f'{name}_{side}b', x, x, h, z1, wmat)
        else:
            wall(f'{name}_{side}', x, x, z0, z1, wmat, hh)


def lamp(name, x, z, flicker=False, w=1.3, y=2.95):
    box(f'{name}_housing', (x, y, z), (w + 0.1, 0.06, 0.32), M['steel'])
    box(f'{"FLICKER_" if flicker else ""}{name}_tube', (x, y - 0.05, z), (w, 0.05, 0.12), M['lamp'])


def crt(name, x, y, z, rot_y=0.0, s=0.45, mat=None):
    """o monitor de tubo: a caixa cinza e a tela acesa na frente"""
    fx, fz = math.sin(rot_y), math.cos(rot_y)
    box(f'{name}_case', (x, y, z), (s, s * 0.85, s * 0.9), M['crt'], rot_y=rot_y)
    box(f'{name}_screen', (x + fx * s * 0.46, y + 0.02, z + fz * s * 0.46), (s * 0.8, s * 0.62, 0.01), mat or M['screen'], rot_y=rot_y)


def office_desk(name, x, z, rot_y=0.0, monitor=True):
    """mesa de escritório com o monitor de tubo virado para a cadeira (rot_y = para onde a pessoa olha)"""
    box(f'{name}_top', (x, 0.74, z), (1.4, 0.05, 0.75), M['wood'], rot_y=rot_y)
    box(f'{name}_side', (x - 0.55 * math.cos(rot_y), 0.37, z + 0.55 * math.sin(rot_y)), (0.3, 0.72, 0.7), M['wood'], rot_y=rot_y)
    if monitor:
        fx, fz = math.sin(rot_y), math.cos(rot_y)
        crt(f'{name}_crt', x + fx * 0.15, 0.98, z + fz * 0.15, rot_y + math.pi, 0.42)
    col_box(name, (x, 0.4, z), (1.4, 0.8, 0.75) if abs(math.cos(rot_y)) > 0.5 else (0.75, 0.8, 1.4))


def filing(name, x, z, rot_y=0.0):
    box(f'{name}', (x, 0.66, z), (0.5, 1.32, 0.6), M['steel'], rot_y=rot_y)
    fx, fz = math.sin(rot_y), math.cos(rot_y)
    for k in range(4):
        box(f'{name}_h{k}', (x + fx * 0.31, 0.25 + k * 0.32, z + fz * 0.31), (0.16, 0.03, 0.02), M['black'], rot_y=rot_y)
    col_box(name, (x, 0.66, z), (0.55, 1.32, 0.65) if abs(fz) > 0.5 else (0.65, 1.32, 0.55))


def extinguisher(name, x, z):
    cyl(name, (x, 0.9, z), 0.08, 0.5, M['red'], seg=8)


def scatter_papers(name, cx, cz, n, spread):
    for k in range(n):
        box(f'{name}{k}', (cx + random.uniform(-spread, spread), 0.004 + k * 0.0004, cz + random.uniform(-spread, spread)), (0.21, 0.004, 0.29), M['paper'], rot_y=random.uniform(0, TAU))


def floor_number(name, x, z, n, rot_y):
    """o número do andar pintado grande na parede (os prints do ep. 6)"""
    text(f'DECAL_{name}', str(n), (x, 1.9, z), 0.9, M['paper'], rot_y=rot_y)


def capsule(name, x, z, h=2.4, person=True, broken=False):
    """a cápsula de vidro com o líquido verde e alguém dentro (o laboratório do 4º e a Sala do Sino)"""
    cyl(f'{name}_base', (x, 0, z), 0.55, 0.3, M['steel'], seg=14)
    if not broken:
        cyl(f'{name}_liquid', (x, 0.3, z), 0.45, h - 0.6, M['capsule'], seg=14)
    else:
        cyl(f'{name}_shard', (x, 0.3, z), 0.46, 0.5, M['glass'], seg=14)
    cyl(f'{name}_cap', (x, h - 0.3, z), 0.55, 0.3, M['steel'], seg=14)
    if person:
        box(f'{name}_body', (x, 1.2, z), (0.36, 1.3, 0.22), M['shadow'])
        sphere(f'{name}_head', (x, 1.98, z), (0.13, 0.15, 0.13), M['shadow'])
    col_cyl(name, (x, 0, z), 0.6, h)


# =============================================================== PEÇAS DETALHADAS (v7.6.0)
# Pedido do dono (2026-12-22): "você melhorou e muito o porão, veja quais outras partes do outro lado precisam dessa
# melhoria". A Torre era a pior: paredes lisas e móveis de caixa. Tudo aqui é medido em metros, direto na sala.
from mathutils import Vector, Matrix
_n = 0
R = random.uniform


def nm(p):
    global _n
    _n += 1
    return f'{p}_{_n}'


def bx(m, pos, size, ry=0.0, bevel=0.0, rx=0.0, rz=0.0):
    return box(nm('t'), pos, size, M[m], rot_y=ry, bevel=bevel, rot_x=rx, rot_z=rz)


def cy(m, pos, r, h, seg=12, r_top=None, **k):
    return cyl(nm('c'), pos, r, h, M[m], seg=seg, r_top=r_top, **k)


def mesh(m, verts, faces, smooth=False, name=None):
    me = bpy.data.meshes.new(name or nm('m'))
    me.from_pydata([B(*v) for v in verts], [], faces)
    me.validate()
    me.update()
    o = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(o)
    me.materials.append(M[m])
    bmesh_recalc(o)
    for f in me.polygons:
        f.use_smooth = smooth
    return o


def cable(m, pts, r, seg=6, sub=5, r_end=None):
    """tubo liso que passa pelos pontos (Catmull-Rom); r_end afina a ponta"""
    P = [Vector(p) for p in pts]
    if len(P) > 2:
        E = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
        path = []
        for i in range(1, len(E) - 2):
            a, b, c, d = E[i - 1:i + 3]
            for k in range(sub):
                t = k / sub
                path.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        path.append(P[-1])
    else:
        path = P
    vs, fs = [], []
    n = len(path)
    side = None
    for i, p in enumerate(path):
        d = (path[min(n - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        if side is None:
            side = d.cross(Vector((0, 1, 0) if abs(d.y) < 0.9 else (1, 0, 0))).normalized()
        side = (side - d * side.dot(d)).normalized()
        up = d.cross(side)
        rr = r if r_end is None else r + (r_end - r) * i / (n - 1)
        for k in range(seg):
            a = k / seg * TAU
            vs.append(tuple(p + side * math.cos(a) * rr + up * math.sin(a) * rr))
    for i in range(n - 1):
        for k in range(seg):
            fs.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    fs += [tuple(range(seg)), tuple(range((n - 1) * seg, n * seg))]
    return mesh(m, vs, fs, smooth=True)


def blob(m, x, z, rad, y=0.008, wall=None):
    """poça irregular; wall = 'N' cola na parede do norte (y vira a altura do centro) e escorre"""
    n = 18
    ph = [R(0, TAU) for _ in range(3)]
    pts = []
    for i in range(n):
        a = i / n * TAU
        r = rad * (0.8 + 0.18 * math.sin(2 * a + ph[0]) + 0.12 * math.sin(3 * a + ph[1]) + 0.07 * math.sin(5 * a + ph[2]))
        u, v = math.cos(a) * r, math.sin(a) * r
        if wall:
            if v < 0:
                v *= 1.0 + 1.3 * max(0, math.sin(4 * a + ph[0]))  # os escorridos
            pts.append((x + u, y + v, z))
        else:
            pts.append((x + u, y, z + v * 0.75))
    c = (x, y if wall else y + 0.012, z + (0.03 if wall else 0))
    return mesh(m, pts + [c], [(i, (i + 1) % n, n) for i in range(n)], smooth=True)


def loc(x, z, ry):
    """função local → mundo: (lx para a direita, ly, lz para a frente) de um móvel virado para ry"""
    ca, sa = math.cos(ry), math.sin(ry)
    return lambda lx, y, lz: (x + lx * ca + lz * sa, y, z - lx * sa + lz * ca)


def col(name, x, z, w, d, h, ry=0.0):
    if abs(math.sin(ry)) > 0.7:
        w, d = d, w
    col_box(nm(name), (x, h / 2, z), (w, h, d))


def trims(x0, x1, z0, z1, m='trim', doors=None, h=0.16, top=True, hh=HH):
    """rodapé e a sanca no alto, com o vão das portas: doors = {'N'|'S'|'W'|'E': [(centro, largura)]}"""
    doors = doors or {}
    for side in 'NSWE':
        a, b = (x0, x1) if side in 'NS' else (z0, z1)
        cuts = sorted(doors.get(side, ()))
        segs, cur = [], a
        for c, w in cuts:
            segs.append((cur, c - w / 2))
            cur = c + w / 2
        segs.append((cur, b))
        for s0, s1 in segs:
            if s1 - s0 < 0.05:
                continue
            mid, L = (s0 + s1) / 2, s1 - s0
            fix = {'N': z0 + 0.025, 'S': z1 - 0.025, 'W': x0 + 0.025, 'E': x1 - 0.025}[side]
            if side in 'NS':
                bx(m, (mid, h / 2, fix), (L, h, 0.05))
            else:
                bx(m, (fix, h / 2, mid), (0.05, h, L))
        if top:
            fix = {'N': z0 + 0.04, 'S': z1 - 0.04, 'W': x0 + 0.04, 'E': x1 - 0.04}[side]
            if side in 'NS':
                bx(m, ((a + b) / 2, hh - 0.05, fix), (b - a, 0.1, 0.08))
            else:
                bx(m, (fix, hh - 0.05, (a + b) / 2), (0.08, 0.1, b - a))


def pc(x, y, z, ry, on=True, tower=False, mat=None):
    """o computador bege dos anos 90: gabinete deitado, tubo com a caixa afunilada, teclado e mouse"""
    P = loc(x, z, ry)
    if tower:
        bx('beige', P(0.46, y + 0.22, -0.05), (0.2, 0.44, 0.42), ry=ry, bevel=0.012)
        bx('black2', P(0.46, y + 0.34, 0.165), (0.15, 0.03, 0.01), ry=ry)
        base = y
    else:
        bx('beige', P(0, y + 0.06, -0.05), (0.44, 0.12, 0.4), ry=ry, bevel=0.012)
        bx('black2', P(0.1, y + 0.07, 0.155), (0.16, 0.02, 0.01), ry=ry)
        base = y + 0.12
    cy('beige', P(0, base, -0.03), 0.1, 0.05, seg=12)
    bx('beige', P(0, base + 0.23, 0.03), (0.42, 0.36, 0.2), ry=ry, bevel=0.02)
    bx('beige', P(0, base + 0.22, -0.16), (0.32, 0.28, 0.22), ry=ry, bevel=0.05)
    m = M['black'] if not on else (mat or M['screen'])
    box(nm('tela'), P(0, base + 0.24, 0.128), (0.33, 0.26, 0.012), m, rot_y=ry)
    bx('beige', P(0, y + 0.018, 0.33), (0.44, 0.03, 0.16), ry=ry, bevel=0.008)
    for k in range(4):
        bx('paper', P(0, y + 0.036, 0.275 + k * 0.034), (0.4, 0.008, 0.024), ry=ry)
    bx('beige', P(0.3, y + 0.016, 0.33), (0.06, 0.028, 0.1), ry=ry, bevel=0.01)


def tv(x, y, z, ry, s=0.5, on=True, mat=None, rz=0.0):
    """televisor de tubo: caixa de madeira/plástico, a tela funda, botões e o alto-falante"""
    P = loc(x, z, ry)
    bx('black2', P(0, y + s * 0.4, 0), (s, s * 0.8, s * 0.5), ry=ry, bevel=s * 0.03, rz=rz)
    bx('black2', P(0, y + s * 0.4, -s * 0.36), (s * 0.66, s * 0.55, s * 0.32), ry=ry, bevel=s * 0.08, rz=rz)
    bx('beige', P(-s * 0.1, y + s * 0.4, s * 0.25), (s * 0.74, s * 0.68, 0.02), ry=ry, bevel=0.006, rz=rz)
    box(nm('tela'), P(-s * 0.1, y + s * 0.4, s * 0.262), (s * 0.64, s * 0.54, 0.012), (mat or M['screen']) if on else M['black'], rot_y=ry, rot_z=rz)
    if not rz:
        for k in range(2):
            cy('chrome', P(s * 0.38, y + s * (0.6 - k * 0.16), s * 0.25), s * 0.045, 0.02, seg=8, rot_x=math.pi / 2, rot_y=ry)
        for k in range(4):
            bx('black', P(s * 0.38, y + s * (0.12 + k * 0.06), s * 0.255), (s * 0.14, s * 0.018, 0.006), ry=ry)


def chair(x, z, ry, tip=False):
    """cadeira de escritório: base em estrela com rodízios, pistão, assento e encosto curvo"""
    P = loc(x, z, ry)
    for k in range(5):
        a = k / 5 * TAU + ry
        cable('black2', [(x, 0.1, z), (x + math.sin(a) * 0.28, 0.06, z + math.cos(a) * 0.28)], 0.022, 5)
        sphere(nm('rod'), (x + math.sin(a) * 0.28, 0.03, z + math.cos(a) * 0.28), (0.03, 0.03, 0.03), M['black'], seg=8, rings=5)
    cy('chrome', (x, 0.1, z), 0.03, 0.34, seg=8)
    bx('sofa', P(0, 0.48, 0), (0.48, 0.09, 0.46), ry=ry, bevel=0.03)
    bx('black2', P(0, 0.62, -0.23), (0.06, 0.34, 0.03), ry=ry)
    bx('sofa', P(0, 0.88, -0.22), (0.44, 0.46, 0.08), ry=ry, bevel=0.03, rx=0.0)
    for s in (-1, 1):
        bx('black2', P(s * 0.27, 0.68, -0.02), (0.05, 0.03, 0.26), ry=ry, bevel=0.01)
        bx('black2', P(s * 0.27, 0.58, -0.02), (0.03, 0.2, 0.03), ry=ry)


def desk(x, z, ry, on=True, w=1.5, computer=True, seat=True, mess=True):
    """mesa de escritório completa; ry = para onde a FRENTE (o lado da cadeira) olha"""
    P = loc(x, z, ry)
    bx('wood', P(0, 0.74, 0), (w, 0.045, 0.76), ry=ry, bevel=0.01)
    bx('wood', P(0, 0.42, -0.34), (w - 0.1, 0.56, 0.03), ry=ry)
    bx('wood', P(-w / 2 + 0.04, 0.36, 0), (0.04, 0.72, 0.7), ry=ry)
    bx('wood', P(w / 2 - 0.24, 0.36, 0), (0.44, 0.72, 0.7), ry=ry, bevel=0.008)
    for k in range(3):
        bx('trim', P(w / 2 - 0.24, 0.13 + k * 0.23, 0.355), (0.38, 0.2, 0.02), ry=ry, bevel=0.006)
        bx('chrome', P(w / 2 - 0.24, 0.16 + k * 0.23, 0.375), (0.12, 0.018, 0.02), ry=ry)
    if computer:
        pc(*[P(-0.12, 0, -0.06)[0], 0.763, P(-0.12, 0, -0.06)[2]], ry, on=on)
    if mess:
        for k in range(5):
            bx('paper', P(w / 2 - 0.3 + R(-0.03, 0.03), 0.766 + k * 0.006, 0.02 + R(-0.03, 0.03)), (0.21, 0.005, 0.29), ry=ry + R(-0.3, 0.3))
        cy(random.choice(('book_r', 'book_g', 'paper')), P(-w / 2 + 0.14, 0.763, 0.18), 0.036, 0.09, seg=10)
        # o telefone
        bx('black2', P(-w / 2 + 0.2, 0.79, -0.2), (0.2, 0.05, 0.2), ry=ry, bevel=0.015)
        bx('black2', P(-w / 2 + 0.14, 0.835, -0.2), (0.055, 0.04, 0.22), ry=ry, bevel=0.015)
    if seat:
        q = P(R(-0.15, 0.1), 0, 0.72)
        chair(q[0], q[2], ry + math.pi + R(-0.6, 0.6))
    col('mesa', x, z, w, 0.78, 0.8, ry)


def cabinet(x, z, ry, n=4, y=0.0, open_=None, flip=False, w=0.5, papers=True):
    """arquivo de aço com n gavetas, puxador e etiqueta; open_ = índice da gaveta aberta; flip = de ponta-cabeça"""
    P = loc(x, z, ry)
    H_ = 0.33 * n + 0.06
    bx('cab', P(0, y + H_ / 2, 0), (w, H_, 0.58), ry=ry, bevel=0.012)
    for k in range(n):
        yy = y + 0.05 + 0.33 * (k + 0.5)
        out = 0.34 if open_ == k else 0.0
        bx('cab_f', P(0, yy, 0.3 + out), (w - 0.05, 0.29, 0.025), ry=ry, bevel=0.006)
        s = 1 if flip else -1
        bx('chrome', P(0, yy + s * 0.03, 0.325 + out), (0.16, 0.022, 0.03), ry=ry, bevel=0.005)
        bx('paper', P(0, yy - s * 0.07, 0.314 + out), (0.12, 0.055, 0.004), ry=ry)
        if out:
            for q in (-1, 1):
                bx('cab', P(q * (w / 2 - 0.04), yy - 0.02, 0.3 + out / 2), (0.012, 0.22, out), ry=ry)
            bx('cab', P(0, yy - 0.12, 0.3 + out / 2), (w - 0.08, 0.012, out), ry=ry)
            if papers:
                for j in range(6):
                    bx(('card', 'paper', 'book_y')[j % 3], P(R(-0.02, 0.02), yy + R(-0.01, 0.05), 0.32 + j * 0.05), (w - 0.12, 0.22, 0.01), ry=ry)
    return H_


def cabinets(x, z, ry, count, **k):
    """fileira de arquivos ao longo da parede (x, z = o centro)"""
    P = loc(x, z, ry)
    for i in range(count):
        q = P((i - (count - 1) / 2) * 0.52, 0, 0)
        H_ = cabinet(q[0], q[2], ry, open_=(random.choice((None, None, 1, 2, 3)) if k.get('mess', True) else None))
        if random.random() < 0.55:
            box_(q[0], H_, q[2], ry)
    col('arquivos', x, z, count * 0.52, 0.62, 1.4, ry)


def box_(x, y, z, ry=0.0, s=1.0):
    """caixa de papelão com a fita e a etiqueta"""
    w, h, d = 0.4 * s, 0.26 * s, 0.32 * s
    a = ry + R(-0.2, 0.2)
    P = loc(x, z, a)
    bx('card', P(0, y + h / 2, 0), (w, h, d), ry=a, bevel=0.006)
    bx('paper', P(0, y + h + 0.001, 0), (w, 0.003, 0.05), ry=a)
    bx('paper', P(0, y + h * 0.55, d / 2 + 0.002), (0.14, 0.08, 0.004), ry=a)


def bookcase(x, z, ry, w=1.6, h=2.1, full=0.85, tapes=False):
    """estante com pastas, livros e caixas (ou fitas de vídeo com lombada branca)"""
    P = loc(x, z, ry)
    for s in (-1, 1):
        bx('wood', P(s * (w / 2 - 0.02), h / 2, 0), (0.04, h, 0.36), ry=ry)
    bx('trim', P(0, h / 2, -0.17), (w, h, 0.02), ry=ry)
    n = int(h / 0.4)
    for r in range(n + 1):
        y = 0.08 + r * (h - 0.1) / n
        bx('wood', P(0, y, 0), (w - 0.04, 0.035, 0.36), ry=ry)
        if r == n:
            break
        u = -w / 2 + 0.07
        while u < w / 2 - 0.1:
            t = random.random()
            if t > full:
                u += R(0.1, 0.3)
                continue
            if tapes:
                bx('black2', P(u + 0.014, y + 0.12, 0.02), (0.027, 0.2, 0.12), ry=ry)
                bx('paper', P(u + 0.014, y + 0.12, 0.082), (0.02, 0.13, 0.003), ry=ry)
                u += 0.031
            elif t < 0.1 and u < w / 2 - 0.45:
                q = P(u + 0.2, 0, 0)
                box_(q[0], y + 0.02, q[2], ry, 0.85)
                u += 0.42
            else:
                bw, bh = R(0.035, 0.07), R(0.2, 0.3)
                bx(random.choice(('book_r', 'book_g', 'book_y', 'book_b', 'black2', 'card')), P(u + bw / 2, y + 0.018 + bh / 2, 0.03), (bw * 0.94, bh, 0.22), ry=ry)
                u += bw
    col('estante', x, z, w, 0.4, h, ry)


def shelf(x, z, ry, w=1.8, h=2.0):
    """estante de aço de depósito com caixas e equipamento"""
    P = loc(x, z, ry)
    for sx in (-1, 1):
        for sz in (-1, 1):
            bx('steel', P(sx * (w / 2 - 0.02), h / 2, sz * 0.2), (0.04, h, 0.04), ry=ry)
    for r in range(4):
        y = 0.14 + r * (h - 0.2) / 3
        bx('steel', P(0, y, 0), (w, 0.03, 0.46), ry=ry)
        if r == 3:
            continue
        u = -w / 2 + 0.25
        while u < w / 2 - 0.2:
            q = P(u, 0, 0)
            if random.random() < 0.6:
                box_(q[0], y + 0.015, q[2], ry, R(0.8, 1.1))
            elif random.random() < 0.6:
                tv(q[0], y + 0.015, q[2], ry, 0.38, on=False)
            u += 0.5
    col('prateleira', x, z, w, 0.5, h, ry)


def plant(x, z, h=1.0):
    cy('pot', (x, 0, z), 0.17, 0.36, seg=14, r_top=0.23)
    cy('pot', (x, 0.34, z), 0.25, 0.05, seg=14)
    cy('trim', (x, 0.36, z), 0.21, 0.015, seg=12)
    for k in range(13):  # folhas longas em arco
        a = k / 13 * TAU + R(-0.2, 0.2)
        L, up = R(0.35, 0.6), h * R(0.6, 1.0)
        dx, dz = math.sin(a), math.cos(a)
        px, pz = dz, -dx
        vs = []
        for i, (t, w) in enumerate(((0, 0.02), (0.35, 0.05), (0.7, 0.06), (1, 0.004))):
            r = L * t ** 1.4
            y = 0.36 + up * math.sin(t * 2.0)
            for s in (-1, 1):
                vs.append((x + dx * r + px * w * s, y, z + dz * r + pz * w * s))
        f = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(3)]
        # as folhas têm espessura (o jogo só desenha a face da frente)
        n = len(vs)
        vs += [(a_, b_ - 0.012, c_) for a_, b_, c_ in vs]
        mesh('leaf', vs, f + [tuple(n + i for i in reversed(q)) for q in f], smooth=True)
    col_cyl(nm('planta'), (x, 0, z), 0.26, 1.0)


def noticeboard(x, y, z, ry, w=1.6, h=1.0, n=10, strings=False):
    """quadro de cortiça com papéis, fotos e tachinhas; ry = para onde olha"""
    P = loc(x, z, ry)
    bx('wood', P(0, y, 0.02), (w + 0.1, h + 0.1, 0.04), ry=ry, bevel=0.008)
    bx('cork', P(0, y, 0.045), (w, h, 0.012), ry=ry)
    cols = max(2, int(w / 0.32))
    pins = []
    for k in range(n):
        u = -w / 2 + (k % cols + 0.5) * w / cols + R(-0.05, 0.05)
        v = y + h / 2 - (k // cols + 0.5) * h / math.ceil(n / cols) + R(-0.03, 0.03)
        ph = k % 3 == 1
        bx('paper', P(u, v, 0.055 + k * 0.0005), (0.2 if ph else 0.17, 0.17 if ph else 0.23, 0.004), ry=ry, rz=R(-0.12, 0.12))
        if ph:
            bx(random.choice(('book_b', 'black2', 'lab')), P(u, v + 0.012, 0.059 + k * 0.0005), (0.17, 0.12, 0.004), ry=ry)
        sphere(nm('ta'), P(u, v + 0.075, 0.07), (0.012,) * 3, M['red'], seg=6, rings=4)
        pins.append(P(u, v + 0.075, 0.072))
    if strings:
        for a, b in zip(pins, pins[1:] + pins[2:3]):
            cable('red', [a, b], 0.004, 4)


def clock(x, y, z, ry):
    P = loc(x, z, ry)
    cy('black2', P(0, y, 0), 0.17, 0.05, seg=18, rot_x=math.pi / 2, rot_y=ry)
    P0 = P(0, y, 0.052)
    cy('paper', P0, 0.15, 0.006, seg=18, rot_x=math.pi / 2, rot_y=ry)
    bx('black', P(0.03, y + 0.02, 0.062), (0.09, 0.012, 0.004), ry=ry, rz=0.6)
    bx('black', P(0, y + 0.055, 0.064), (0.01, 0.12, 0.004), ry=ry)


def ext(x, z, ry):
    """extintor no suporte com a placa"""
    P = loc(x, z, ry)
    cy('red', P(0, 0.75, 0.1), 0.08, 0.42, seg=12)
    sphere(nm('exc'), P(0, 1.17, 0.1), (0.08, 0.06, 0.08), M['red'], seg=12, rings=6)
    bx('black2', P(0, 1.26, 0.1), (0.05, 0.08, 0.05), ry=ry)
    bx('black2', P(0, 1.31, 0.14), (0.03, 0.02, 0.14), ry=ry)
    cable('black', [P(0.03, 1.24, 0.12), P(0.14, 1.15, 0.14), P(0.12, 0.9, 0.16), P(0.09, 0.8, 0.17)], 0.014, 5)
    bx('red', P(0, 1.75, 0.02), (0.24, 0.24, 0.012), ry=ry)
    bx('paper', P(0, 1.75, 0.028), (0.06, 0.15, 0.006), ry=ry)


def cooler(x, z, ry):
    """bebedouro de garrafão"""
    P = loc(x, z, ry)
    bx('beige', P(0, 0.48, 0), (0.32, 0.96, 0.32), ry=ry, bevel=0.02)
    bx('black2', P(0, 0.78, 0.15), (0.22, 0.16, 0.04), ry=ry)
    for s in (-1, 1):
        bx(('book_b', 'red')[s > 0], P(s * 0.05, 0.82, 0.18), (0.03, 0.04, 0.03), ry=ry)
    cy('water', P(0, 0.98, 0), 0.07, 0.06, seg=10, r_top=0.13)
    cy('water', P(0, 1.04, 0), 0.135, 0.3, seg=14)
    col('bebedouro', x, z, 0.34, 0.34, 1.3, ry)


def bin_(x, z):
    cy('black2', (x, 0, z), 0.12, 0.3, seg=12, r_top=0.15, cap=False)
    cy('black', (x, 0.01, z), 0.115, 0.12, seg=12)
    for k in range(5):
        sphere(nm('bola'), (x + R(-0.07, 0.07), 0.2 + R(-0.03, 0.06), z + R(-0.07, 0.07)), (0.05, 0.045, 0.05), M['paper'], seg=6, rings=4)


def conduit(pts, m='steel', r=0.03, boxat=None):
    """eletroduto aparente com abraçadeiras"""
    for a, b in zip(pts, pts[1:]):
        cable(m, [a, b], r, 8)
        sphere(nm('cot'), b, (r * 1.25,) * 3, M[m], seg=8, rings=5)
    if boxat:
        bx('steel', boxat, (0.2, 0.26, 0.2), bevel=0.01)


def vent(x, y, z, ry, w=0.7):
    P = loc(x, z, ry)
    bx('steel', P(0, y, 0.015), (w, 0.34, 0.03), ry=ry, bevel=0.006)
    bx('black', P(0, y, 0.032), (w - 0.08, 0.27, 0.004), ry=ry)
    for k in range(6):
        bx('steel', P(0, y - 0.11 + k * 0.044, 0.04), (w - 0.08, 0.02, 0.016), ry=ry, rx=0.0)


def hangers(m, x0, x1, z0, z1, n, r=(0.03, 0.09), y=(2.6, 3.2)):
    """raízes/cabos orgânicos escorrendo das paredes até o chão (as paredes do laboratório e da Sala do Sino)"""
    for k in range(n):
        side = 'NSWE'[k % 4]
        t = R(0.03, 0.97)
        a = {'N': (x0 + (x1 - x0) * t, z0 + 0.1, 1, 0, 0, 1), 'S': (x0 + (x1 - x0) * t, z1 - 0.1, 1, 0, 0, -1),
             'W': (x0 + 0.1, z0 + (z1 - z0) * t, 0, 1, 1, 0), 'E': (x1 - 0.1, z0 + (z1 - z0) * t, 0, 1, -1, 0)}[side]
        x, z, tx, tz, nx, nz = a
        yy, d = R(*y), R(0.25, 0.7)
        w = R(-0.5, 0.5)
        cable(m, [(x, yy, z), (x + tx * w * 0.4 + nx * 0.05, yy * 0.62, z + tz * w * 0.4 + nz * 0.05),
                  (x + tx * w * 0.2, yy * 0.28, z + tz * w * 0.2), (x + tx * w + nx * d * 0.5, 0.05, z + tz * w + nz * d * 0.5),
                  (x + tx * w * 1.8 + nx * d, 0.03, z + tz * w * 1.8 + nz * d)], R(*r), 5, 3, r_end=0.012)


def bench(x, z, ry, w=2.4):
    """bancada de laboratório com vidraria, microscópio e tubos de ensaio"""
    P = loc(x, z, ry)
    bx('steel', P(0, 0.88, 0), (w, 0.05, 0.8), ry=ry, bevel=0.008)
    bx('steel', P(0, 0.2, 0), (w - 0.1, 0.03, 0.66), ry=ry)
    for sx in (-1, 1):
        for sz in (-1, 1):
            bx('steel', P(sx * (w / 2 - 0.05), 0.43, sz * 0.34), (0.05, 0.86, 0.05), ry=ry)
    for k in range(int(w / 0.3)):
        u = -w / 2 + 0.2 + k * 0.3
        t = k % 4
        q = P(u, 0.905, R(-0.2, 0.2))
        if t == 0:  # erlenmeyer com gosma
            cy('slime', q, 0.075, 0.08, seg=12, r_top=0.05)
            cy('glass', (q[0], q[1] + 0.08, q[2]), 0.05, 0.1, seg=12, r_top=0.022)
        elif t == 1:  # suporte com tubos
            bx('wood', (q[0], q[1] + 0.06, q[2]), (0.22, 0.02, 0.06), ry=ry)
            for j in range(5):
                qq = P(u - 0.08 + j * 0.04, 0, 0)
                cy('capsule' if j % 2 else 'glass', (qq[0], q[1] + 0.005, q[2]), 0.012, 0.14, seg=6)
        elif t == 2:  # microscópio
            bx('black2', (q[0], q[1] + 0.015, q[2]), (0.14, 0.03, 0.2), ry=ry, bevel=0.008)
            cable('black2', [(q[0], q[1] + 0.03, q[2] - 0.06), (q[0], q[1] + 0.2, q[2] - 0.09), (q[0], q[1] + 0.27, q[2])], 0.018, 6)
            cy('chrome', (q[0], q[1] + 0.13, q[2] + 0.01), 0.022, 0.2, seg=8)
        else:
            for j in range(3):
                bx('paper', (q[0] + R(-0.02, 0.02), q[1] + 0.003 + j * 0.005, q[2]), (0.2, 0.004, 0.28), ry=ry + R(-0.4, 0.4))
    for k in range(3):
        q = P(-w / 2 + 0.4 + k * 0.7, 0.215, 0)
        box_(q[0], q[1], q[2], ry, 0.9)
    col('bancada', x, z, w, 0.82, 0.95, ry)


def pod(x, z, ry, tilt=0.42, s=1.0, term=False):
    """o CASULO alienígena (ep. 7, 2h07 e 2h10): concha oval de ~2 m tombada para trás, a borda nervurada e as raízes que
    a seguram no chão; pela fresta vaza o líquido verde"""
    A, H_ = 0.62 * s, 1.12 * s
    rot = Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(-tilt, 3, 'X')
    base = Vector((x, H_ * math.cos(tilt) * 0.93, z))

    def W(u, v, w):
        return tuple(base + rot @ Vector((u, v, w)))
    N_, K_ = 26, 5

    def dome(m, a, h, depth, w0, sign, crease=0.0):
        vs = [W(0, 0, w0 + sign * depth)]
        for k in range(1, K_ + 1):
            t = k / K_
            for i in range(N_):
                an = i / N_ * TAU
                u, v = math.cos(an) * a * t, math.sin(an) * h * t
                w = depth * math.sqrt(max(0, 1 - t * t))
                w -= crease * math.exp(-(u / (0.10 * a)) ** 2) * (1 - t)  # o vinco do meio
                vs.append(W(u, v, w0 + sign * w))
        fs = [(0, 1 + i, 1 + (i + 1) % N_) for i in range(N_)]
        for k in range(K_ - 1):
            for i in range(N_):
                a0, a1 = 1 + k * N_ + i, 1 + k * N_ + (i + 1) % N_
                fs.append((a0, a1, a1 + N_, a0 + N_))
        mesh(m, vs, fs, smooth=True)
    dome('pod_d', A, H_, 0.42 * s, 0, -1)
    dome('pod', A * 0.9, H_ * 0.93, 0.2 * s, 0.05 * s, 1, crease=0.07 * s)
    ring = [W(math.cos(i / N_ * TAU) * A * 0.96, math.sin(i / N_ * TAU) * H_ * 0.97, 0.02) for i in range(N_ + 1)]
    cable('capsule', ring, 0.022 * s, 5, 1)
    ring = [W(math.cos(i / N_ * TAU) * A * 1.03, math.sin(i / N_ * TAU) * H_ * 1.02, 0.0) for i in range(N_ + 1)]
    cable('pod_d', ring, 0.06 * s, 6, 1)
    for i in range(34):  # as nervuras da borda
        an = i / 34 * TAU
        cable('pod', [W(math.cos(an) * A * 0.93, math.sin(an) * H_ * 0.94, 0.09 * s), W(math.cos(an) * A * 1.1, math.sin(an) * H_ * 1.07, 0.03 * s),
                      W(math.cos(an) * A * 1.05, math.sin(an) * H_ * 1.04, -0.09 * s)], 0.02 * s, 4, 2)
    fwd = rot @ Vector((0, 0, 1))
    side = rot @ Vector((1, 0, 0))
    for k in range(7):  # as raízes
        u = (k - 3) / 3
        p0 = Vector(W(u * A * 0.8, -H_ * 0.15 + 0.5 * abs(u) * s, -0.24 * s))
        p2 = Vector((x, 0.02, z)) + side * u * 0.95 * s - Vector((fwd.x, 0, fwd.z)) * R(0.55, 1.0) * s
        mid = (p0 + p2) / 2 + Vector((0, 0.16, 0)) - Vector((fwd.x, 0, fwd.z)) * 0.12
        cable('root', [tuple(p0), tuple(mid), tuple(p2)], 0.075 * s, 6, 4, r_end=0.025)
    blob('slime', x + fwd.x * 0.4, z + fwd.z * 0.4, 0.55 * s)
    if term:  # o teclado orgânico ao lado
        q = Vector((x, 0, z)) + side * 0.98 * s + Vector((fwd.x, 0, fwd.z)) * 0.25
        for j in range(4):
            cable('root', [(q.x + R(-0.18, 0.18), 0.0, q.z + R(-0.18, 0.18)), (q.x + R(-0.05, 0.05), 0.35, q.z + R(-0.05, 0.05)), (q.x, 0.68, q.z)], 0.045, 5, 3)
        bx('pod_d', (q.x, 0.72, q.z), (0.36, 0.06, 0.26), ry=ry, rx=0.0, bevel=0.015)
        PP = loc(q.x, q.z, ry)
        for j in range(3):
            bx('capsule', PP(0, 0.754, -0.07 + j * 0.06), (0.28, 0.01, 0.03), ry=ry)
        box(nm('tela'), PP(0, 0.95, -0.12), (0.34, 0.26, 0.03), M['screen'], rot_y=ry)
        bx('pod_d', PP(0, 0.95, -0.15), (0.4, 0.32, 0.04), ry=ry, bevel=0.012)
    col_cyl(nm('casulo'), (x, 0, z), 0.62 * s, 2.0)


def tank(x, z, h=2.5, person=True, broken=False, lines=True):
    """a cápsula de vidro: base com degraus e luz, colunas, líquido com bolhas, a tampa com mangueiras e a pessoa"""
    cy('steel', (x, 0, z), 0.62, 0.14, seg=20)
    cy('black2', (x, 0.14, z), 0.56, 0.16, seg=20)
    cy('logo', (x, 0.2, z), 0.567, 0.03, seg=20)
    for k in range(6):
        a = k / 6 * TAU
        cable('steel', [(x + math.cos(a) * 0.5, 0.28, z + math.sin(a) * 0.5), (x + math.cos(a) * 0.5, h - 0.3, z + math.sin(a) * 0.5)], 0.022, 6)
    if broken:
        for k in range(11):  # os cacos em pé
            a = k / 11 * TAU
            hh = R(0.12, 0.65)
            b = a + 0.5
            p = lambda q, y: (x + math.cos(q) * 0.45, y, z + math.sin(q) * 0.45)
            mesh('glass', [p(a, 0.3), p(b, 0.3), p((a + b) / 2 + R(-0.12, 0.12), 0.3 + hh)], [(0, 1, 2), (2, 1, 0)])
        blob('slime', x + 0.5, z, 1.1)
    else:
        cy('capsule', (x, 0.3, z), 0.44, h - 0.6, seg=18)
        for y in (0.8, h - 0.75):
            cy('steel', (x, y, z), 0.52, 0.05, seg=20)
        for k in range(8):
            a = R(0, TAU)
            sphere(nm('bolha'), (x + math.cos(a) * 0.445, R(0.5, h - 0.5), z + math.sin(a) * 0.445), (0.025,) * 3, M['glass'], seg=6, rings=4)
    cy('steel', (x, h - 0.3, z), 0.56, 0.2, seg=20)
    cy('black2', (x, h - 0.1, z), 0.44, 0.12, seg=20, r_top=0.26)
    if lines:
        for k in range(4):
            a = k / 4 * TAU + 0.5
            cable('cable', [(x + math.cos(a) * 0.2, h, z + math.sin(a) * 0.2), (x + math.cos(a) * 0.4, h + 0.32, z + math.sin(a) * 0.4),
                            (x + math.cos(a) * 0.75, h + 0.1, z + math.sin(a) * 0.75), (x + math.cos(a) * 0.72, 0.6, z + math.sin(a) * 0.72), (x + math.cos(a) * 0.85, 0.03, z + math.sin(a) * 0.85)], 0.03, 5, 4)
    if person:  # a silhueta encolhida, encostada no vidro (mais escura que o líquido)
        for q in (0.0, math.pi):
            P = loc(x, z, q)
            sphere(nm('pe'), P(0, h * 0.68, 0.33), (0.12, 0.15, 0.13), M['shadow'], seg=12, rings=8)
            sphere(nm('pe'), P(0, h * 0.49, 0.3), (0.2, 0.32, 0.16), M['shadow'], seg=12, rings=8)
            for s in (-1, 1):
                cable('shadow', [P(s * 0.17, h * 0.58, 0.32), P(s * 0.24, h * 0.46, 0.36), P(s * 0.05, h * 0.42, 0.42)], 0.05, 6, 3)
                cable('shadow', [P(s * 0.09, h * 0.4, 0.3), P(s * 0.12, h * 0.3, 0.41), P(s * 0.09, h * 0.18, 0.33)], 0.07, 6, 3, r_end=0.04)
    col_cyl(nm('capsula'), (x, 0, z), 0.62, h)


def doppel(x, z, ry):
    """Doppelganger parado de cabeça baixa, terno e chapéu (só a silhueta)"""
    P = loc(x, z, ry)
    for s in (-1, 1):
        cable('shadow', [P(s * 0.09, 0.9, 0), P(s * 0.1, 0.05, 0)], 0.075, 7)
        bx('black', P(s * 0.1, 0.04, 0.05), (0.1, 0.08, 0.26), ry=ry, bevel=0.02)
        cable('shadow', [P(s * 0.21, 1.42, 0), P(s * 0.27, 1.05, 0.02), P(s * 0.25, 0.74, 0.06)], 0.06, 6, 3, r_end=0.04)
    sphere(nm('dp'), P(0, 1.18, 0), (0.24, 0.42, 0.15), M['shadow'], seg=14, rings=9)
    bx('paper', P(0, 1.36, 0.135), (0.07, 0.16, 0.02), ry=ry)
    sphere(nm('dp'), P(0, 1.62, 0.1), (0.1, 0.13, 0.12), M['beige'], seg=12, rings=8)
    cy('black', P(0, 1.68, 0.1), 0.19, 0.02, seg=16)
    cy('black', P(0, 1.69, 0.1), 0.12, 0.13, seg=14, r_top=0.1)


def scatter(cx, cz, n, sp):
    for k in range(n):
        bx('paper', (cx + R(-sp, sp), 0.006 + k * 0.0006, cz + R(-sp, sp)), (0.21, 0.003, 0.29), ry=R(0, TAU))


# =============================================================== A RECEPÇÃO (x −22…0, z −6…6): onde a tentativa começa
closed_room('recepcao', -22, 0, -6, 6, floor='floor')
trims(-22, 0, -6, 6, doors={'N': [(-4, 1.7)], 'E': [(0, 2.3)], 'S': [(-14, 1.7)], 'W': [(0, 3.2)]})
# a porta de vidro da rua, com caixilho e puxadores
bx('black2', (-21.93, 2.66, 0), (0.12, 0.12, 3.1))
for z in (-1.5, -0.03, 0.03, 1.5):
    bx('black2', (-21.93, 1.3, z), (0.12, 2.6, 0.07))
for s in (-1, 1):
    bx('glass', (-21.95, 1.33, s * 0.76), (0.03, 2.5, 1.4))
    bx('chrome', (-21.86, 1.1, s * 0.16), (0.04, 0.7, 0.04))
bx('trim', (-20.9, 0.008, 0), (1.5, 0.016, 2.4))
# o balcão curvo da Regina: tampo, frente em ripas e o rodapé recuado
RCX, RCZ = -9.5, -1.2
for k in range(15):
    a = -0.98 + k * 0.14
    for r, y, w, h, d, m in ((2.6, 0.58, 0.4, 0.96, 0.4, 'wood'), (2.62, 0.05, 0.36, 0.1, 0.3, 'black2'), (2.6, 1.09, 0.42, 0.06, 0.6, 'trim'), (2.35, 0.76, 0.36, 0.04, 0.5, 'wood')):
        bx(m, (RCX + math.sin(a) * r, y, RCZ + math.cos(a) * r), (w, h, d), ry=a)
    bx('trim', (RCX + math.sin(a) * 2.81, 0.58, RCZ + math.cos(a) * 2.81), (0.05, 0.94, 0.03), ry=a)
for k in range(7):
    a = -0.9 + k * 0.3
    col_box(f'recepcao_counter{k}', (RCX + math.sin(a) * 2.6, 0.55, RCZ + math.cos(a) * 2.6), (0.8, 1.1, 0.8))
pc(-8.4, 0.78, 0.72, math.pi + 0.45)
cy('book_g', (-10.6, 0.78, 0.75), 0.04, 0.1, seg=10)  # a caneca verde
for k in range(6):
    bx('paper', (-9.6, 0.785 + k * 0.006, 0.95), (0.21, 0.005, 0.29), ry=R(-0.4, 0.4))
cable('black2', [(-10.9, 0.8, 0.55), (-10.95, 1.0, 0.5), (-10.8, 1.18, 0.55)], 0.012, 6)
cy('book_g', (-10.8, 1.1, 0.55), 0.09, 0.1, seg=12, r_top=0.04)
chair(-9.4, 0.0, 0.3)
# o símbolo ENORME da emissora (ep. 6, 1h25): o anel, o triângulo e os dois círculos de dentro
SY = 1.95
for r, th in ((1.12, 0.055), (0.42, 0.045), (0.2, 0.04)):
    cable('logo', [(-9.5 + math.cos(i / 40 * TAU) * r, SY + math.sin(i / 40 * TAU) * r, -5.92) for i in range(41)], th, 6, 1)
tri = [(-9.5 + math.cos(math.pi / 2 + k * TAU / 3) * 1.1, SY + math.sin(math.pi / 2 + k * TAU / 3) * 1.1, -5.92) for k in range(4)]
for a, b in zip(tri, tri[1:]):
    cable('logo', [a, b], 0.05, 6)
text('DECAL_recepcao_tv', 'TV VARMINHO', (-9.5, 0.42, -5.93), 0.34, M['logo'], rot_y=0.0)
# a sala de espera
for z in (-3.7, 3.7):
    ry = 0.0 if z < 0 else math.pi
    P = loc(-17.5, z, ry)
    bx('sofa', P(0, 0.26, 0), (2.3, 0.3, 0.9), ry=ry, bevel=0.05)
    bx('sofa', P(0, 0.72, -0.36), (2.3, 0.6, 0.22), ry=ry, bevel=0.08)
    for s in (-1, 1):
        bx('sofa', P(s * 1.12, 0.48, 0.02), (0.22, 0.5, 0.88), ry=ry, bevel=0.07)
        bx('sofa', P(s * 0.51, 0.47, 0.05), (0.98, 0.16, 0.7), ry=ry, bevel=0.05)
        for q in (-1, 1):
            cy('trim', P(s * 1.05, 0, q * 0.36), 0.03, 0.12, seg=8)
    col_box(nm('sofa'), (-17.5, 0.5, z), (2.3, 1.0, 0.95))
bx('wood', (-17.5, 0.28, -0.1), (1.1, 0.5, 0.55), bevel=0.012)
bx('black', (-17.5, 0.3, 0.18), (0.9, 0.28, 0.02))
bx('black2', (-17.5, 0.25, 0.19), (0.44, 0.1, 0.04), bevel=0.006)  # o videocassete
tv(-17.5, 0.53, -0.1, 0.0, 0.7, mat=M['screen_red'])
for s in (-1, 1):
    cable('chrome', [(-17.5, 1.09, -0.15), (-17.5 + s * 0.28, 1.55, -0.15)], 0.007, 4)
col_box('recepcao_tvstand', (-17.5, 0.4, -0.1), (1.1, 0.8, 0.6))
bx('wood', (-14.9, 0.38, -3.9), (0.6, 0.04, 0.6), bevel=0.01)
cy('trim', (-14.9, 0, -3.9), 0.05, 0.38, seg=8)
for k in range(5):
    bx(('book_r', 'paper', 'book_b', 'book_y', 'paper')[k], (-14.9 + R(-0.06, 0.06), 0.41 + k * 0.008, -3.9 + R(-0.06, 0.06)), (0.2, 0.007, 0.27), ry=R(0, TAU))
for x, z in ((-21.4, -5.4), (-21.4, 5.4), (-0.6, -5.4), (-12.6, -5.45)):
    plant(x, z, 1.1)
floor_number('recepcao_n1', -0.13, -3.2, 1, -math.pi / 2)
ext(-0.03, 3.4, -math.pi / 2)
clock(-6.4, 2.5, -5.97, 0.0)
noticeboard(-18.6, 1.7, -5.97, 0.0, 1.8, 1.0, 11)
noticeboard(-7.8, 1.7, 5.97, math.pi, 1.5, 0.9, 8)
cooler(-11.6, 5.7, math.pi)
bin_(-10.9, 5.65)
vent(-3.0, 2.7, 5.97, math.pi)
bx('beige', (-5.6, 1.35, 5.86), (0.5, 0.6, 0.24), bevel=0.02)  # o telefone público
bx('black2', (-5.72, 1.35, 5.71), (0.09, 0.34, 0.08), bevel=0.02)
cable('chrome', [(-5.72, 1.2, 5.7), (-5.62, 0.85, 5.66), (-5.45, 1.12, 5.72)], 0.012, 5)
for i, x in enumerate((-18, -12, -6)):
    lamp(f'recepcao_lamp{i}', x, -2.5, flicker=(i == 1))
    lamp(f'recepcao_lampb{i}', x, 2.5)
scatter(-10, 3.2, 6, 1.6)


# =============================================================== AS SALAS DE LUTA (17 × 14, entrada no oeste)
# Portas (src/pve/dungeons.js torreRoom): oeste z+3,5 · norte x+9,4 · sul x+7,6 · leste z+7 (ou `east`); baús nos cantos
# (1,1; 13) e (15,9; 1); cápsulas de loot em (1,4; 1,4) e (15,6; 12,6). O meio fica livre: é onde se luta.
RW, RD = 17, 14


def dress(name, x0, z0, trim='trim', east=7.0, hh=HH):
    trims(x0, x0 + RW, z0, z0 + RD, trim, {'W': [(z0 + 3.5, 1.7)], 'N': [(x0 + 9.4, 1.7)], 'S': [(x0 + 7.6, 1.7)], 'E': [(z0 + east, 1.7)]}, hh=hh)


def fight_room(name, x0, z0, floor='carpet', wmat=None, trim='trim', east=7.0):
    closed_room(name, x0, x0 + RW, z0, z0 + RD, floor=floor, wmat=wmat)
    for i, (lx, lz) in enumerate(((4.5, 4.5), (12.5, 4.5), (4.5, 9.5), (12.5, 9.5))):
        lamp(f'{name}_lamp{i}', x0 + lx, z0 + lz, flicker=(i % 3 == 0))
    dress(name, x0, z0, trim, east)


W_, E_, N_F, S_F = math.pi / 2, -math.pi / 2, 0.0, math.pi  # para onde olha quem está encostado em cada parede

# a SALA DE SEGURANÇA (0, 30): a grade 4 × 4 de monitores na parede leste, o 1º Ponto de Transmissão
X, Z = 0, 30
fight_room('seguranca', X, Z, wmat=M['wall_dark'], trim='trim_l', east=11.2)
bx('black2', (16.62, 1.2, Z + 5.6), (0.7, 2.4, 4.0), bevel=0.02)
for i in range(4):
    for j in range(4):
        tv(16.35, 0.62 + j * 0.44, Z + 4.35 + i * 0.84, E_, 0.52, mat=M['screen'] if (i + j) % 3 else M['screen_red'])
for i in range(5):
    bx('steel', (16.22, 1.45, Z + 3.93 + i * 0.84), (0.05, 1.9, 0.05))
col_box('seguranca_rack', (16.5, 1.2, Z + 5.6), (1.0, 2.4, 4.0))
# o console inclinado com botões, chaves e microfone
bx('steel', (14.2, 0.4, Z + 5.6), (0.8, 0.8, 3.6), bevel=0.02)
bx('black2', (14.15, 0.86, Z + 5.6), (0.84, 0.08, 3.6), rz=0.18, bevel=0.01)
for i in range(18):
    for j in range(3):
        bx(('screen', 'screen_red', 'beige', 'chrome')[(i * 3 + j * 5) % 4], (13.92 + j * 0.2, 0.875 + j * 0.036, Z + 4.05 + i * 0.18), (0.05, 0.03, 0.07))
cable('black2', [(14.3, 0.9, Z + 4.2), (14.25, 1.15, Z + 4.25), (14.0, 1.25, Z + 4.35)], 0.012, 6)
sphere(nm('mic'), (13.98, 1.25, Z + 4.36), (0.03, 0.03, 0.045), M['black'], seg=8, rings=6)
col_box('seguranca_console', (14.2, 0.42, Z + 5.6), (0.9, 0.84, 3.6))
chair(13.2, Z + 4.8, W_ + 0.3)
chair(13.1, Z + 6.6, W_ - 0.5)
cabinets(4.6, Z + 13.6, S_F, 4)
shelf(12.0, Z + 13.6, S_F, 2.2)
bookcase(5.0, Z + 0.3, N_F, 2.0, tapes=True)
bx('wood', (12.6, 1.6, Z + 0.06), (1.7, 1.1, 0.06))  # o claviculário e a planta do prédio
for k in range(24):
    bx('chrome', (11.98 + (k % 8) * 0.18, 1.95 - (k // 8) * 0.32, Z + 0.11), (0.025, 0.11, 0.02))
desk(1.0, Z + 8.0, W_, on=False)
noticeboard(0.03, 1.75, Z + 10.4, W_, 1.5, 0.9, 8)
conduit([(16.8, 2.9, Z + 1.2), (16.8, 2.9, Z + 10.0), (16.8, 0.1, Z + 10.0)], boxat=(16.8, 1.4, Z + 10.0))
for k in range(5):  # os cabos dos monitores até o console
    cable('cable', [(16.1, 0.1, Z + 4.4 + k * 0.6), (15.6, 0.03, Z + 4.6 + k * 0.5), (15.0, 0.03, Z + 4.9 + k * 0.35), (14.6, 0.1, Z + 5.0 + k * 0.3)], 0.025, 5, 4)
floor_number('seguranca_n1', 14.9, Z + 0.13, 1, 0.0)
bin_(2.6, Z + 0.4)
scatter(6, Z + 8, 5, 2.4)

# o ESCRITÓRIO EDITORIAL (20, 30): baias com mesas e monitores, estantes de arquivo, o 2º Ponto de Transmissão
X, Z = 20, 30
fight_room('editorial', X, Z)
for k, (lx, on) in enumerate(((3.6, True), (5.9, False))):
    desk(X + lx, Z + 0.95, N_F, on=on)
for lx in (2.5, 4.75, 7.0):  # as divisórias das baias
    bx('fabric', (X + lx, 0.75, Z + 0.95), (0.06, 1.3, 1.7), bevel=0.01)
    bx('chrome', (X + lx, 1.42, Z + 0.95), (0.08, 0.04, 1.72))
    col_box(nm('baia'), (X + lx, 0.7, Z + 0.95), (0.1, 1.4, 1.7))
desk(X + 12.2, Z + 0.95, N_F, on=True)
bookcase(X + 14.0, Z + 0.25, N_F, 1.3)
for lx, on in ((10.6, True), (12.9, True)):
    desk(X + lx, Z + 13.05, S_F, on=on)
bookcase(X + 3.6, Z + 13.75, S_F, 2.2)
box_(X + 5.3, 0, Z + 13.5)
box_(X + 5.35, 0.27, Z + 13.5, s=0.85)
cabinets(X + 16.65, Z + 3.7, E_, 4)
cabinets(X + 16.65, Z + 10.0, E_, 3)
noticeboard(X + 0.03, 1.75, Z + 8.6, W_, 2.8, 1.1, 20)
cooler(X + 0.3, Z + 11.0, W_)
bin_(X + 8.0, Z + 0.4)
clock(X + 4.7, 2.6, Z + 0.03, N_F)
floor_number('editorial_n2', X + 10.95, Z + 0.13, 2, 0.0)
ext(X + 0.03, Z + 5.4, W_)
vent(X + 0.03, 2.75, Z + 6.6, W_)
# a máquina de escrever e a mesa de luz com as provas do jornal
bx('beige', (X + 1.0, 0.45, Z + 9.0), (0.9, 0.9, 1.6), bevel=0.02)
bx('lamp', (X + 1.0, 0.905, Z + 9.0), (0.7, 0.012, 1.3))
for k in range(6):
    bx('paper', (X + 1.0 + R(-0.2, 0.2), 0.915, Z + 8.5 + k * 0.2), (0.2, 0.004, 0.28), ry=R(-0.6, 0.6))
col_box(nm('luz'), (X + 1.0, 0.45, Z + 9.0), (0.9, 0.9, 1.6))
scatter(X + 8.5, Z + 7, 12, 3.2)

# o ESTÚDIO DO APRESENTADOR (40, 30): a bancada do jornal, o fundo do cenário, as câmeras de estúdio
X, Z = 40, 30
fight_room('estudio', X, Z, floor='floor', wmat=M['wall_dark'], trim='trim_l', east=12.32)
# o tablado e o cenário: painéis ripados, o símbolo e a janela falsa da cidade
bx('trim', (X + 14.6, 0.06, Z + 6.2), (4.0, 0.12, 7.0), bevel=0.02)
for k in range(17):
    bx('wood', (X + 16.62, 1.65, Z + 3.0 + k * 0.4), (0.16, 3.1, 0.3), bevel=0.02)
for r, th in ((0.8, 0.05), (0.3, 0.04)):
    cable('logo', [(X + 16.48, 2.0 + math.sin(i / 32 * TAU) * r, Z + 6.2 + math.cos(i / 32 * TAU) * r) for i in range(33)], th, 6, 1)
tri = [(X + 16.48, 2.0 + math.sin(math.pi / 2 + k * TAU / 3) * 0.78, Z + 6.2 + math.cos(math.pi / 2 + k * TAU / 3) * 0.78) for k in range(4)]
for a, b in zip(tri, tri[1:]):
    cable('logo', [a, b], 0.04, 6)
for s in (-1, 1):
    tv(X + 16.2, 1.95, Z + 6.2 + s * 2.3, E_, 0.95, mat=M['screen'])
    bx('black2', (X + 16.4, 1.88, Z + 6.2 + s * 2.3), (0.6, 0.06, 1.1))
# a bancada em curva do telejornal
for k in range(11):
    a = -0.75 + k * 0.15
    q = (X + 16.6 - math.cos(a) * 2.6, 0, Z + 6.2 + math.sin(a) * 2.6)
    bx('wood', (q[0], 0.58, q[2]), (0.5, 0.92, 0.42), ry=a, bevel=0.01)
    bx('black2', (q[0], 1.07, q[2]), (0.72, 0.06, 0.44), ry=a)
    bx('logo', (q[0] - math.cos(a) * 0.26, 0.85, q[2] + math.sin(a) * 0.26), (0.02, 0.04, 0.42), ry=a)
col_box('estudio_desk', (X + 14.25, 0.55, Z + 6.2), (0.95, 1.1, 3.9))
for z in (5.6, 6.8):
    chair(X + 15.3, Z + z, E_)
    cable('black2', [(X + 14.35, 1.1, Z + z), (X + 14.3, 1.3, Z + z), (X + 14.42, 1.4, Z + z)], 0.01, 5)
for k in range(5):
    bx('paper', (X + 14.2, 1.105 + k * 0.005, Z + 6.1), (0.21, 0.004, 0.29), ry=R(-0.5, 0.5))


def studio_cam(x, z, ry):
    """câmera de estúdio no pedestal pneumático (ep. 6, 2h30): anel, coluna, teleprompter e o cabo no chão"""
    P = loc(x, z, ry)
    for k in range(3):
        a = k / 3 * TAU + ry
        cable('steel', [(x, 0.22, z), (x + math.sin(a) * 0.46, 0.1, z + math.cos(a) * 0.46)], 0.05, 6)
        cy('black', (x + math.sin(a) * 0.46 - 0.03, 0.07, z + math.cos(a) * 0.46), 0.07, 0.06, seg=10, rot_z=math.pi / 2)
    cy('steel', (x, 0.15, z), 0.13, 0.45, seg=14)
    cy('chrome', (x, 0.6, z), 0.08, 0.5, seg=12)
    ringp = [(x + math.cos(i / 20 * TAU) * 0.36, 1.02, z + math.sin(i / 20 * TAU) * 0.36) for i in range(21)]
    cable('steel', ringp, 0.025, 6, 1)
    for k in range(3):
        a = k / 3 * TAU
        cable('steel', [(x, 1.02, z), (x + math.cos(a) * 0.36, 1.02, z + math.sin(a) * 0.36)], 0.015, 5)
    bx('beige', P(0, 1.36, -0.08), (0.34, 0.36, 0.72), ry=ry, bevel=0.03)
    bx('black2', P(0, 1.62, -0.2), (0.2, 0.16, 0.26), ry=ry, bevel=0.02)
    cy('black2', P(0, 1.36, 0.26), 0.11, 0.2, seg=14, rot_x=math.pi / 2, rot_y=ry)
    bx('black2', P(0, 1.36, 0.58), (0.46, 0.36, 0.03), ry=ry, bevel=0.01)
    box(nm('tela'), P(0, 1.36, 0.6), (0.4, 0.3, 0.012), M['screen'], rot_y=ry)
    bx('screen_red', P(0.12, 1.72, -0.08), (0.04, 0.03, 0.04), ry=ry)
    for s in (-1, 1):
        cable('black2', [P(s * 0.15, 1.24, -0.4), P(s * 0.22, 1.1, -0.72)], 0.014, 5)
    q = P(0, 0.05, -0.3)
    cable('cable', [q, (q[0] - 0.5, 0.025, q[2] + 0.5), (q[0] - 1.4, 0.025, q[2] - 0.2), (q[0] - 2.2, 0.025, q[2] + 0.4)], 0.022, 5, 5)
    col_cyl(nm('cam'), (x, 0, z), 0.45, 1.7)


studio_cam(X + 5.2, Z + 2.2, W_ - 0.45)
studio_cam(X + 5.2, Z + 10.6, W_ + 0.45)


def spot(x, z, ry, y=2.6):
    """refletor no tripé, com as bandeiras"""
    P = loc(x, z, ry)
    for k in range(3):
        a = k / 3 * TAU
        cable('steel', [(x, 0.8, z), (x + math.sin(a) * 0.42, 0.02, z + math.cos(a) * 0.42)], 0.016, 5)
    cable('steel', [(x, 0.5, z), (x, y, z)], 0.022, 6)
    bx('black2', P(0, y + 0.05, 0), (0.36, 0.36, 0.3), ry=ry, bevel=0.03)
    bx('lamp', P(0, y + 0.05, 0.155), (0.28, 0.28, 0.02), ry=ry)
    for s in (-1, 1):
        bx('black2', P(s * 0.23, y + 0.05, 0.24), (0.02, 0.32, 0.2), ry=ry + s * 0.5)
        bx('black2', P(0, y + 0.05 + s * 0.22, 0.24), (0.32, 0.02, 0.2), ry=ry)
    col_cyl(nm('ref'), (x, 0, z), 0.25, 2.0)


spot(X + 12.0, Z + 1.3, W_ - 0.5)
spot(X + 11.6, Z + 11.8, W_ + 0.6)
# a mesa de corte ao lado do fundo verde, os cases e os cabos enrolados
bx('steel', (X + 3.8, 0.42, Z + 13.35), (2.6, 0.84, 0.8), bevel=0.015)
for i in range(16):
    for j in range(3):
        bx(('beige', 'screen_red', 'screen', 'chrome')[(i + j * 3) % 4], (X + 2.65 + i * 0.15, 0.86, Z + 13.12 + j * 0.13), (0.06, 0.03, 0.04))
for k in range(4):
    tv(X + 2.85 + k * 0.62, 1.0, Z + 13.65, S_F, 0.5, mat=M['screen'] if k != 2 else M['screen_red'])
col_box(nm('mesa_corte'), (X + 3.8, 0.7, Z + 13.35), (2.6, 1.4, 0.9))
chair(X + 3.8, Z + 12.4, N_F)
for k, (lx, lz, s) in enumerate(((3.4, 0.5, 1.0), (4.4, 0.5, 0.8), (3.5, 0.5, 0.8))):
    y = 0.6 if k == 2 else 0
    bx('black2', (X + lx, y + 0.3 * s, Z + lz), (0.9 * s, 0.58 * s, 0.6 * s), bevel=0.02)
    for q in (-1, 1):
        bx('chrome', (X + lx + q * 0.44 * s, y + 0.3 * s, Z + lz), (0.03, 0.6 * s, 0.62 * s))
col_box(nm('cases'), (X + 3.9, 0.5, Z + 0.5), (1.9, 1.0, 0.7))
for k in range(4):
    cable('cable', [(X + 6.4 + math.cos(i / 16 * TAU) * (0.24 + k * 0.03), 0.03 + k * 0.035, Z + 0.7 + math.sin(i / 16 * TAU) * (0.24 + k * 0.03)) for i in range(17)], 0.02, 5, 1)
for z in (5.6, 7.0, 8.4, 9.8):  # a cortina preta/vinho da parede oeste
    for k in range(6):
        cy('curtain', (X + 0.16, 0.05, Z + z + k * 0.22), 0.11, 2.9, seg=8)
bx('steel', (X + 0.16, 2.98, Z + 8.3), (0.05, 0.05, 5.8))
bx('screen_red', (X + 9.4, 2.62, Z + 0.1), (0.9, 0.26, 0.1), bevel=0.02)  # NO AR
floor_number('estudio_n3', X + 14.6, Z + 0.13, 3, 0.0)

# o LABORATÓRIO DE ANÁLISES (0, 50) — 4º andar: tudo verde, gosma nas paredes, cápsulas com gente e Doppelgangers de
# cabeça baixa encostados nas paredes
X, Z = 0, 50
fight_room('laboratorio', X, Z, floor='floor', wmat=M['lab'], trim='trim_l')
for lx, lz in ((3.6, 1.1), (6.2, 1.1), (12.6, 1.1), (3.6, 12.9), (12.6, 12.9)):
    tank(X + lx, Z + lz, person=(lx != 6.2))
for lz in (2.6, 3.8, 9.3, 10.5):
    doppel(X + 16.6, Z + lz, E_)
col_box('laboratorio_doppels0', (X + 16.5, 1, Z + 3.2), (0.7, 2, 2.0))
col_box('laboratorio_doppels1', (X + 16.5, 1, Z + 9.9), (0.7, 2, 2.0))
bench(X + 8.0, Z + 7.0, N_F, 2.6)
bench(X + 0.6, Z + 8.2, W_, 3.0)
hangers('root', X, X + RW, Z, Z + RD, 34)
for k in range(9):
    blob('slime', X + R(2, 15), Z + R(2, 12), R(0.35, 0.8))
for k in range(9):
    blob('slime', X + R(1.5, 15.5), Z + 0.03, R(0.25, 0.6), y=R(1.4, 2.7), wall='N')
conduit([(X + 0.25, 3.0, Z + 0.25), (X + 16.7, 3.0, Z + 0.25)], r=0.07)
conduit([(X + 0.25, 2.8, Z + 0.2), (X + 16.7, 2.8, Z + 0.2)], m='logo', r=0.03)
floor_number('laboratorio_n4', X + 0.13, Z + 11.0, 4, math.pi / 2)
scatter(X + 8, Z + 8.6, 6, 1.4)


# OS BECOS (5º andar): o papel de parede amarelo-esverdeado e as fluorescentes que zumbem
def becos_room(name, x0, z0, w=RW, d=RD, lamps=True, doors=None, hh=HH, ly=2.95):
    closed_room(name, x0, x0 + w, z0, z0 + d, floor='becos_floor', wmat=M['becos'], hh=hh)
    if lamps:
        for i in range(int(w // 4)):
            for j, lz in enumerate((d * 0.3, d * 0.7)):
                lamp(f'{name}_lamp{i}{j}', x0 + 2 + i * 4, z0 + lz, flicker=((i + j) % 2 == 1), y=ly)
    if doors:
        trims(x0, x0 + w, z0, z0 + d, 'trim_b', doors, hh=hh)
    else:
        dress(name, x0, z0, 'trim_b', hh=hh)


# a SALA DOS CASULOS (20, 50): fileiras de casulos em concha encostados nas paredes (os Interflorados saem daqui)
X, Z = 20, 50
becos_room('casulos', X, Z)
for k, (lx, lz, ry) in enumerate(((3.4, 1.5, 0.25), (5.3, 1.4, -0.1), (7.3, 1.5, 0.15), (12.0, 1.5, -0.2), (13.9, 1.6, -0.35),
                                  (3.2, 12.5, math.pi - 0.3), (5.4, 12.6, math.pi + 0.1), (10.4, 12.6, math.pi - 0.1), (12.6, 12.5, math.pi + 0.3),
                                  (15.6, 4.3, E_ + 0.1), (15.6, 9.7, E_ - 0.1), (1.5, 7.2, W_ - 0.1), (1.5, 9.4, W_ + 0.15))):
    pod(X + lx, Z + lz, ry, tilt=R(0.36, 0.5), s=R(0.88, 1.06), term=(k in (1, 7, 11)))
for k in range(8):
    blob('slime', X + R(4, 13), Z + R(4, 10), R(0.3, 0.75))
for k in range(7):  # os cabos que ligam os casulos pelo chão
    a = (X + R(3, 14), 0.04, Z + 2.4)
    b = (X + R(3, 14), 0.04, Z + 11.6)
    cable('root', [a, (a[0] + R(-1.5, 1.5), 0.04, Z + 5), (b[0] + R(-1.5, 1.5), 0.04, Z + 9), b], 0.05, 6, 6)

# a SALA DOS ARMÁRIOS (40, 50): arquivos de aço de ponta-cabeça pendurados no teto, em fileiras (cânone: 7 × 6)
X, Z = 40, 50
becos_room('armarios', X, Z, hh=HA, ly=3.95)
for i in range(4):  # as lâmpadas descem por hastes, abaixo dos arquivos
    for q in (0.3, 0.7):
        for s in (-1, 1):
            bx('steel', (X + 2 + i * 4 + s * 0.55, (3.98 + HA) / 2, Z + RD * q), (0.025, HA - 3.98, 0.025))
for i in range(7):  # os trilhos em que os arquivos estão presos: de longe se vê que é um teto
    bx('steel', (X + 2.0 + i * 2.15, HA - 0.03, Z + RD / 2), (0.12, 0.06, RD))
for i in range(7):
    for j in range(6):
        x, z = X + 2.0 + i * 2.15, Z + 1.7 + j * 2.12
        n = 3 if (i * 5 + j * 3) % 4 else 4
        # colados no teto; as gavetas de um ou outro caíram abertas
        cabinet(x, z, (0, math.pi)[j % 2] + R(-0.05, 0.05), n=n, y=HA - 0.06 - (0.33 * n + 0.06), flip=True, open_=(1 if (i * 3 + j) % 9 == 0 else None), papers=False)
for k, (lx, lz) in enumerate(((4.2, 3.0), (12.6, 9.4), (6.6, 11.0), (13.4, 4.4))):
    scatter(X + lx, Z + lz, 7, 0.8)
# um que caiu
P = loc(X + 12.4, Z + 12.6, 0.4)
bx('cab', P(0, 0.29, 0), (1.38, 0.5, 0.58), ry=0.4, bevel=0.012)
for k in range(4):
    bx('cab_f', P(-0.5 + k * 0.33, 0.29, 0.3), (0.29, 0.45, 0.025), ry=0.4, bevel=0.006)
col_box(nm('caido'), (X + 12.4, 0.3, Z + 12.6), (1.5, 0.6, 0.8))

# OS BECOS: o corredor (60, 29) — sala de espreita; a pilha de TVs vem da sala das TVs (ep. 7, 1h38)
becos_room('becos', 60, 29, w=18, d=12, doors={'W': [(35, 1.7)], 'E': [(35, 1.7)], 'N': [(68, 1.7)], 'S': [(67, 1.7)]})
for k, x in enumerate((66.0, 73.7)):
    wall(f'becos_spur{k}', x, x, 29, 31.4, M['becos'])  # as bifurcações que não levam a lugar nenhum
    for s in (-1, 1):
        bx('trim_b', (x + s * 0.135, 0.08, 30.2), (0.05, 0.16, 2.4))
    bx('trim_b', (x, 0.08, 31.43), (0.3, 0.16, 0.05))
for k, (x, y, z, ry, s, rz) in enumerate(((72.6, 0, 30.0, 0.2, 0.8, 0), (71.7, 0, 29.8, -0.3, 0.7, 0), (72.4, 0.64, 29.95, 0.1, 0.65, 0), (71.8, 0.56, 29.75, -0.1, 0.55, 0.12),
                                          (70.9, 0, 29.7, 0.1, 0.6, 0), (72.1, 1.16, 29.8, 0.3, 0.5, -0.1), (70.7, 0, 30.6, 0.9, 0.5, 0.0), (72.9, 0, 31.0, -0.6, 0.55, 0.0))):
    tv(x, y, z, ry, s, on=(k % 3 != 1), mat=M['screen_red'] if k % 2 else M['screen'], rz=rz)
col_box(nm('tvs'), (71.8, 0.8, 30.0), (2.8, 1.6, 1.6))
# a mesa largada no meio do nada, com a cadeira caída (ep. 7, 1h29)
desk(63.6, 39.9, S_F, on=True, seat=False)
chair(64.6, 38.8, 2.2)
scatter(69, 36, 5, 3)

# a SALA DO FUSCA AZUL (60, 49): o fusca batido na parede com o alarme tocando — sala de espreita
becos_room('fusca', 60, 49, w=16, d=12, doors={'W': [(55, 1.7)], 'E': [(59, 1.7)], 'N': [(67, 1.7)], 'S': [(64, 1.7)]})


def fusca(cx, cz, ry):
    """o Fusca por seções: carroceria com o capô e a traseira caídos, para-lamas, rodas com calota, vidros, faróis e a
    frente amassada na parede; a frente aponta para +z local"""
    rot = Matrix.Rotation(ry, 3, 'Y')

    def W(p):
        return tuple(Vector((cx, 0, cz)) + rot @ Vector(p))
    # (z, meia-largura, y de baixo, y de cima): do para-choque de trás ao capô
    SEC = [(-1.98, 0.42, 0.42, 0.62), (-1.8, 0.6, 0.32, 0.86), (-1.4, 0.68, 0.28, 1.04), (-0.9, 0.72, 0.26, 1.08), (0.0, 0.73, 0.26, 1.0), (0.6, 0.72, 0.26, 0.98),
           (1.0, 0.68, 0.28, 0.95), (1.45, 0.6, 0.32, 0.86), (1.75, 0.46, 0.4, 0.68), (1.86, 0.3, 0.46, 0.58)]
    n = 16

    def loft(m, secs, p=2.6):
        vs = []
        for z, hw, y0, y1 in secs:
            for i in range(n):
                a = i / n * TAU
                c, s = math.cos(a), math.sin(a)
                vs.append(W((math.copysign(abs(c) ** (2 / p), c) * hw, (y0 + y1) / 2 + math.copysign(abs(s) ** (2 / p), s) * (y1 - y0) / 2, z)))
        fs = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(secs) - 1) for i in range(n)]
        fs += [tuple(range(n)), tuple(range((len(secs) - 1) * n, len(secs) * n))]
        return mesh(m, vs, fs, smooth=True)
    loft('blue', SEC)
    # a cabine arredondada: os vidros por dentro e o teto e as colunas por fora
    loft('black', [(-1.25, 0.5, 0.95, 1.08), (-0.95, 0.6, 0.9, 1.34), (-0.4, 0.63, 0.9, 1.47), (0.15, 0.62, 0.9, 1.44), (0.55, 0.58, 0.9, 1.12), (0.7, 0.55, 0.9, 1.0)])
    loft('blue', [(-1.3, 0.42, 1.0, 1.12), (-1.0, 0.54, 1.3, 1.4), (-0.4, 0.58, 1.36, 1.53), (0.12, 0.56, 1.36, 1.49), (0.3, 0.5, 1.34, 1.42)], 2.2)
    for s in (-1, 1):
        for pts in (((0.6, 0.98, 0.66), (0.57, 1.4, 0.16)), ((0.65, 0.98, -0.3), (0.6, 1.44, -0.34)), ((0.58, 1.02, -1.15), (0.55, 1.38, -0.85))):
            cable('blue', [W((s * a, b, c)) for a, b, c in pts], 0.035, 6)
        for z in (-1.28, 1.2):  # para-lamas e rodas
            arc = [W((s * 0.76, 0.3 + math.sin(t) * 0.4, z + math.cos(t) * 0.42)) for t in [i / 10 * math.pi for i in range(11)]]
            cable('blue', arc, 0.1, 8, 1)
            for m, r, w, off in (('black', 0.3, 0.17, 0.0), ('chrome', 0.17, 0.02, 0.09), ('blue', 0.08, 0.03, 0.1)):
                cable(m, [W((s * (0.72 + off - (w / 2 if m == 'black' else 0)), 0.3, z)), W((s * (0.72 + off + (w / 2 if m == 'black' else w)), 0.3, z))], r, 16)
        cable('black2', [W((s * 0.74, 0.27, -0.85)), W((s * 0.76, 0.27, 0.78))], 0.045, 6)  # o estribo
        q = W((s * 0.5, 0.68, 1.62))
        sphere(nm('farol'), q, (0.13, 0.13, 0.13), M['chrome'], seg=12, rings=8)
        sphere(nm('farol'), W((s * 0.5, 0.69, 1.69)), (0.1, 0.1, 0.1), M['screen_red' if s > 0 else 'lamp'], seg=12, rings=8)
        sphere(nm('lant'), W((s * 0.52, 0.62, -1.84)), (0.06, 0.09, 0.05), M['screen_red'], seg=10, rings=6)
        cable('chrome', [W((s * 0.745, 0.86, -0.05)), W((s * 0.745, 0.86, 0.12))], 0.014, 5)
    for z, b in ((-2.05, 0.0), (1.93, 0.14)):  # os para-choques (o da frente entortou na batida)
        cable('chrome', [W((-0.72, 0.42, z * 0.93)), W((-0.3, 0.42 + b, z)), W((0.3, 0.42 - b, z * 0.97)), W((0.72, 0.42, z * 0.92))], 0.04, 6, 4)
    cable('blue', [W((-0.5, 0.9, 1.3)), W((-0.1, 1.12, 1.45)), W((0.45, 0.95, 1.36))], 0.05, 6, 3)  # o capô dobrado
    bx('paper', W((0, 0.55, -2.03)), (0.34, 0.12, 0.02), ry=ry)


fusca(73.85, 54.9, math.pi / 2 - 0.2)
col_box('fusca', (73.8, 0.8, 54.9), (4.2, 1.6, 2.1))
# a parede rachada, os tijolos e o reboco no chão
for k in range(9):
    a = k / 9 * TAU + 0.2
    L = R(0.6, 1.4)
    p = [(75.97, 1.0, 54.6)]
    for i in range(3):
        p.append((75.97, max(0.1, p[-1][1] + math.sin(a) * L / 3 + R(-0.08, 0.08)), p[-1][2] + math.cos(a) * L / 3 + R(-0.08, 0.08)))
    cable('black', p, 0.022, 4, 2, r_end=0.004)
for k in range(22):
    bx(('concrete', 'becos', 'pot')[k % 3], (75.6 - R(0, 1.5), 0.05, 54.8 + R(-1.7, 1.7)), (R(0.08, 0.28), R(0.05, 0.13), R(0.08, 0.2)), ry=R(0, TAU), rx=R(-0.4, 0.4))
for z0 in (-0.55, 0.55):  # as marcas de pneu
    cable('black', [(62.8, 0.004, 57.0 + z0), (66.5, 0.004, 56.4 + z0), (70.0, 0.004, 55.5 + z0), (72.0, 0.004, 55.2 + z0)], 0.012, 4, 5)
for k in range(14):
    bx('glass', (74.8 + R(-0.9, 0.6), 0.008, 53.4 + R(-0.5, 0.3)), (R(0.02, 0.07), 0.01, R(0.02, 0.06)), ry=R(0, TAU))

# o ESCRITÓRIO DE ANÁLISE (0, 70) — 4º andar: a sala do RASTROPODA (miniboss sorteado). Cânone: armários de arquivo e o
# quadro de investigação com os resultados das pesquisas; gosma verde. Os sacos de farinha são do jogo (pve/Dungeon.js).
X, Z = 0, 70
fight_room('analise', X, Z, floor='floor', wmat=M['lab'], trim='trim_l')
cabinets(X + 0.4, Z + 7.0, W_, 5)
cabinets(X + 0.4, Z + 10.3, W_, 3)
noticeboard(X + 16.97, 1.75, Z + 3.7, E_, 3.4, 1.4, 27, strings=True)
desk(X + 5.4, Z + 1.0, N_F, on=True)
desk(X + 12.4, Z + 13.0, S_F, on=False)
bookcase(X + 3.4, Z + 13.75, S_F, 2.0)
shelf(X + 12.4, Z + 0.4, N_F, 2.2)
bench(X + 16.4, Z + 9.7, E_, 2.2)
# o negatoscópio com as chapas de crânio (o documento do projeto, ep. 7 0h23)
bx('steel', (X + 3.0, 1.75, Z + 0.06), (1.5, 0.8, 0.1), bevel=0.01)
for k in range(2):
    bx('lamp', (X + 2.65 + k * 0.7, 1.75, Z + 0.115), (0.62, 0.66, 0.01))
    bx('black2', (X + 2.65 + k * 0.7, 1.75, Z + 0.122), (0.5, 0.58, 0.006))
    sphere(nm('cr'), (X + 2.65 + k * 0.7, 1.8, Z + 0.127), (0.15, 0.19, 0.008), M['paper'], seg=14, rings=8)
    sphere(nm('cr'), (X + 2.65 + k * 0.7, 1.82, Z + 0.133), (0.11, 0.13, 0.008), M['capsule'], seg=12, rings=8)
hangers('root', X, X + RW, Z, Z + RD, 18, r=(0.02, 0.06))
for k in range(9):
    blob('slime', X + R(2, 15), Z + R(2, 12), R(0.25, 0.65))
# as marcas no alto (ele PULA DO TETO): gosma escorrendo das paredes
for k in range(8):
    blob('slime', X + R(1.5, 15.5), Z + 0.03, R(0.2, 0.42), y=R(2.4, 2.85), wall='N')
floor_number('analise_n4', X + 0.13, Z + 12.0, 4, math.pi / 2)
scatter(X + 8, Z + 7, 14, 3.6)

# o QUARTO ESCURO (20, 70) — Os Becos: o BILU. Sem luz (só uma fluorescente morta piscando), o papel de parede dos Becos.
X, Z = 20, 70
becos_room('escuro', X, Z, lamps=False)
bx('steel', (X + 8.5, 2.95, Z + 7), (1.4, 0.06, 0.32))
box('FLICKER_escuro_tube', (X + 8.5, 2.9, Z + 7), (1.3, 0.05, 0.12), M['lamp'])
for k in range(4):
    px, pz = X + 4.96 + (k % 2) * 7.08, Z + 3.92 + (k // 2) * 6.16
    bx('becos', (px, 1.6, pz), (0.6, 3.2, 0.6)).name = f'escuro_pillar{k}'
    bx('trim_b', (px, 0.08, pz), (0.68, 0.16, 0.68))
    bx('trim_b', (px, 3.14, pz), (0.68, 0.12, 0.68))
    col_box(f'escuro_pillar{k}', (px, 1.6, pz), (0.6, 3.2, 0.6))
    for j in range(3):  # os riscos de unha: quatro cortes juntos nas pilastras
        for q in range(4):
            yy = 0.9 + j * 0.55
            cable('black', [(px - 0.2 + q * 0.09, yy + 0.24, pz + 0.303), (px - 0.24 + q * 0.09, yy, pz + 0.303)], 0.007, 4)
for k in range(9):
    x, y = X + R(1.5, 15.5), R(0.8, 2.3)
    for q in range(4):
        cable('black', [(x + q * 0.09, y + 0.3, Z + 0.012), (x - 0.12 + q * 0.09, y - 0.1, Z + 0.012)], 0.008, 4)
# os restos de quem passou por aqui
chair(X + 13.6, Z + 5.4, 0.8)
box_(X + 4.0, 0, Z + 13.4)
box_(X + 4.55, 0, Z + 13.3, s=0.8)
tv(X + 14.0, 0, Z + 13.2, S_F + 0.3, 0.7, on=False)
scatter(X + 8, Z + 6, 9, 3.5)

# =============================================================== O LABIRINTO DOS BECOS (x 110…146, z 50…86)
# só o piso, as paredes de fora e as fluorescentes: as paredes de dentro são SORTEADAS pelo jogo a cada visita
# (src/pve/maze.js; pedido do dono, 2026-11-13: "um labirinto aleatório de corredores como uma backrooms")
LX0, LX1, LZ0, LZ1 = 110, 146, 50, 86
closed_room('labirinto', LX0, LX1, LZ0, LZ1, floor='becos_floor', wmat=M['becos'])
trims(LX0, LX1, LZ0, LZ1, 'trim_b', {'W': [(52, 1.7)], 'E': [(60, 1.7), (72, 1.7), (84, 1.7)]})
for i in range(6):
    for j in range(6):
        lamp(f'labirinto_lamp{i}{j}', LX0 + 3 + i * 6, LZ0 + 4 + j * 6, flicker=((i * 7 + j * 3) % 5 == 0))
for k in range(12):
    blob('slime', random.uniform(LX0 + 1, LX1 - 1), random.uniform(LZ0 + 1, LZ1 - 1), random.uniform(0.25, 0.6))

# =============================================================== A SALA DAS PILASTRAS (x 80…104, z 28…40)
# a sala dos buracos do 5º virou precipício: só a borda da entrada (x 80…83), a da saída (x 100…104) e o fosso escuro.
# As pilastras (que mudam de lugar) são do jogo: src/pve/pillars.js
PX0, PX1, PZ0, PZ1 = 80, 104, 28, 40
for name, x0, x1 in (('pil_entry', PX0, 83), ('pil_exit', 100, PX1)):
    box(f'FLOOR_{name}', ((x0 + x1) / 2, -3.0, (PZ0 + PZ1) / 2), (x1 - x0, 6.0, PZ1 - PZ0), M['becos_floor'])
    box(f'{name}_lip', (x1 - 0.06 if name == 'pil_entry' else x0 + 0.06, -0.02, (PZ0 + PZ1) / 2), (0.12, 0.06, PZ1 - PZ0), M['paper'])
box('pil_pit', ((PX0 + PX1) / 2, -14, (PZ0 + PZ1) / 2), (PX1 - PX0, 0.2, PZ1 - PZ0), M['pit'])
# as paredes descem até o fundo do fosso (de cima se vê o abismo)
wall('pil_back', PX0 - T / 2, PX1 + T / 2, PZ0 - T / 2, PZ0 - T / 2, M['becos'])
wall('pil_front', PX0 - T / 2, PX1 + T / 2, PZ1 + T / 2, PZ1 + T / 2, M['becos'])
wall('pil_L', PX0 - T / 2, PX0 - T / 2, PZ0, PZ1, M['becos'])
wall('pil_R', PX1 + T / 2, PX1 + T / 2, PZ0, PZ1, M['becos'])
for k, (x0, x1, z0, z1) in enumerate(((PX0, PX1, PZ0 - 0.2, PZ0), (PX0, PX1, PZ1, PZ1 + 0.2))):
    box(f'pil_shaft{k}', ((x0 + x1) / 2, -7, (z0 + z1) / 2), (x1 - x0, 14, z1 - z0), M['becos'])
box('pil_shaftL', (PX0 - 0.1, -7, (PZ0 + PZ1) / 2), (0.2, 14, PZ1 - PZ0), M['becos'])
box('pil_shaftR', (PX1 + 0.1, -7, (PZ0 + PZ1) / 2), (0.2, 14, PZ1 - PZ0), M['becos'])
for i in range(6):
    lamp(f'pil_lamp{i}', 82 + i * 4, 34, flicker=(i % 2 == 0))

# =============================================================== 6º ANDAR: O CORREDOR DE CABOS (x 38…70) e a SALA DO SINO
closed_room('cabos', 38, 70, -1.8, 1.8, floor='floor', wmat=M['lab'], gaps=(('R', 1.6),))
trims(38, 70, -1.8, 1.8, 'trim_l', {'W': [(0, 2.5)], 'E': [(0, 3.4)]}, top=False)
for k in range(30):
    # os cabos entrelaçados nas paredes: ondulam de um lado ao outro e uns descem até o chão
    s_ = -1 if k % 2 else 1
    y0, L = R(0.3, 3.0), R(5, 12)
    xa = R(38.5, 69 - L)
    cable('cable' if k % 3 else 'root', [(xa + L * t / 5, max(0.06, min(3.1, y0 + R(-0.5, 0.5))), s_ * (1.72 - R(0, 0.1))) for t in range(6)], R(0.025, 0.07), 6, 4)
for k in range(16):
    x, s_ = 39 + k * 1.95, (-1 if k % 2 else 1)
    cable('root', [(x, 3.15, s_ * 1.7), (x + 0.3, 1.8, s_ * 1.66), (x - 0.2, 0.5, s_ * 1.68), (x + 0.4, 0.05, s_ * 1.45), (x + 1.2, 0.03, s_ * 1.25)], 0.06, 6, 4, r_end=0.015)
for k in range(7):  # os que cruzam o teto
    x = 40 + k * 4.4
    cable('cable', [(x, 3.0, -1.7), (x + 0.3, 2.75, -0.5), (x + 0.5, 2.7, 0.6), (x + 0.2, 3.05, 1.7)], 0.05, 6, 4)
for k in range(4):
    lamp(f'cabos_lamp{k}', 42 + k * 7, 0, flicker=True, w=0.9)
for s_ in (-1, 1):  # a porta verde (escancarada para dentro da sala): folha de aço com almofadas, rebites e a barra
    bx('lab', (70.75, 1.35, s_ * 2.0), (1.3, 2.7, 0.12), bevel=0.02)
    for y in (0.75, 1.95):
        bx('logo', (70.75, y, s_ * 1.93), (1.0, 0.95, 0.03), bevel=0.02)
        bx('lab', (70.75, y, s_ * 1.91), (0.84, 0.8, 0.03), bevel=0.02)
    bx('steel', (70.75, 1.35, s_ * 1.9), (0.9, 0.06, 0.05), bevel=0.01)
floor_number('cabos_n6', 38.13, 0, 6, math.pi / 2)

# a SALA DO SINO (x 70…94, z −11…11): o sino ornamentado sobre o fosso, os dois terminais, as seis cápsulas
# SEM PORTA NO FUNDO (dono, 2026-11-14: "devia ser uma sala sem portas além da porta do corredor onde entra"): a saída
# depois do Estrangeiro é deitar numa cápsula; o vão leste e o corredor da saída (x 94…104) saíram
closed_room('sino', 70, 94, -11, 11, floor='concrete', wmat=M['lab'], gaps=(('L', 1.6),))
trims(70, 94, -11, 11, 'trim_l', {'W': [(0, 3.4)]}, top=False)
# o fosso circular: a mureta de placas com luz, e o sino ORNAMENTADO (a nave) pendurado em cima
cyl('sino_pit', (82, 0.01, 0), 2.62, 0.05, M['pit'], seg=40)
for k in range(24):
    a = k / 24 * TAU
    bx('steel', (82 + math.cos(a) * 2.82, 0.12, math.sin(a) * 2.82), (0.34, 0.24, 0.66), ry=-a, bevel=0.03)
    if k % 2 == 0:
        bx('logo', (82 + math.cos(a) * 2.9, 0.245, math.sin(a) * 2.9), (0.1, 0.012, 0.3), ry=-a)
PROF = [(1.52, 4.2), (1.5, 4.34), (1.36, 4.42), (1.3, 4.7), (1.16, 5.1), (1.02, 5.55), (0.93, 6.0), (0.8, 6.35), (0.5, 6.62), (0.34, 6.7), (0.3, 7.0)]
vs = [(82 + math.cos(i / 40 * TAU) * r, y, math.sin(i / 40 * TAU) * r) for r, y in PROF for i in range(40)]
fs = [(k * 40 + i, k * 40 + (i + 1) % 40, (k + 1) * 40 + (i + 1) % 40, (k + 1) * 40 + i) for k in range(len(PROF) - 1) for i in range(40)]
mesh('bell', vs, fs + [tuple(range(40))], smooth=True)
for r, y, th in ((1.53, 4.27, 0.07), (1.33, 4.62, 0.035), (1.02, 5.6, 0.045), (0.95, 5.95, 0.03), (0.6, 6.58, 0.06)):
    cable('bell', [(82 + math.cos(i / 40 * TAU) * r, y, math.sin(i / 40 * TAU) * r) for i in range(41)], th, 6, 1)
for k in range(12):  # as pedras verdes e os arcos em relevo do bojo
    a = k / 12 * TAU
    sphere(nm('gema'), (82 + math.cos(a) * 1.22, 5.0, math.sin(a) * 1.22), (0.1, 0.17, 0.1), M['capsule'], seg=10, rings=7)
    b = a + TAU / 24
    cable('bell', [(82 + math.cos(a + t * TAU / 12) * (1.34 - 0.2 * math.sin(t * math.pi)), 4.66 + 0.75 * math.sin(t * math.pi), math.sin(a + t * TAU / 12) * (1.34 - 0.2 * math.sin(t * math.pi))) for t in (0, 0.25, 0.5, 0.75, 1)], 0.028, 5, 3)
    sphere(nm('gema'), (82 + math.cos(b) * 1.0, 5.78, math.sin(b) * 1.0), (0.05, 0.05, 0.05), M['logo'], seg=8, rings=6)
sphere('sino_badalo', (82, 4.12, 0), (0.24, 0.3, 0.24), M['bell'], seg=14, rings=10)
for k in range(10):  # os tentáculos que seguram o sino e descem para as paredes
    a = k / 10 * TAU + 0.15
    c, s_ = math.cos(a), math.sin(a)
    far = 9.6
    cable('root', [(82 + c * 0.3, 6.9, s_ * 0.3), (82 + c * 1.6, 7.6, s_ * 1.6), (82 + c * 5, 6.3, s_ * 5), (82 + c * far, 3.6, s_ * far), (82 + c * (far + 0.8), 0.1, s_ * (far + 0.8))], 0.16, 8, 6, r_end=0.07)
col_cyl('sino_pit', (82, 0, 0), 2.6, 1.0)
# as seis cápsulas (quatro vazias, uma quebrada com a silhueta de cabos, uma com a Dara)
for k in range(6):
    side = -1 if k < 3 else 1
    tank(76 + (k % 3) * 6, side * 9.8, h=2.6, person=(k == 2), broken=(k == 4))
# os dois terminais: a mesa em arco de pedra e carne, com os monitores tortos em volta (ep. 7, 2h56)
for k, z in enumerate((-6.5, 6.5)):
    for i in range(9):
        a = -0.9 + i * 0.225
        q = (94.2 - math.cos(a) * 1.9, z + math.sin(a) * 1.9)
        bx('root', (q[0], 0.42, q[1]), (0.75, 0.84, 0.46), ry=a, bevel=0.05)
        bx('pod_d', (q[0], 0.87, q[1]), (0.86, 0.07, 0.48), ry=a, bevel=0.02)
        for j in range(2):
            bx('logo', (q[0] - math.cos(a) * 0.44, 0.3 + j * 0.3, q[1] + math.sin(a) * 0.44), (0.015, 0.05, 0.24), ry=a)
        if i % 2 == 0:
            tv(q[0] + 0.1, 0.9, q[1], E_ + a, 0.56, rz=0.0)
        else:
            bx('beige', (q[0] - 0.15, 0.925, q[1]), (0.18, 0.03, 0.42), ry=a, bevel=0.008)
            for j in range(3):
                bx('capsule', (q[0] - 0.2 + j * 0.05, 0.945, q[1]), (0.03, 0.01, 0.36), ry=a)
    for i in range(4):
        tv(93.4, 1.45 + (i % 2) * 0.16, z - 1.35 + i * 0.9, E_, 0.62, rz=(-0.12, 0.08, -0.06, 0.12)[i])
        cable('root', [(93.7, 0.5, z - 1.35 + i * 0.9), (93.5, 1.0, z - 1.3 + i * 0.9), (93.55, 1.5, z - 1.35 + i * 0.9)], 0.06, 6, 3)
    col_box(f'sino_terminal{k}', (92.9, 1.2, z), (1.4, 2.4, 3.6))
hangers('root', 70, 94, -11, 11, 64, r=(0.05, 0.14), y=(2.9, 3.25))
for k in range(9):  # os tubos grossos que saem do fosso e correm pelo chão até as cápsulas e os terminais
    a = k / 9 * TAU + 0.35
    c, s_ = math.cos(a), math.sin(a)
    j = R(-0.35, 0.35)
    cable('root', [(82 + c * 2.5, 0.05, s_ * 2.5), (82 + c * 3.1, 0.34, s_ * 3.1), (82 + c * 4.4, 0.06, s_ * 4.4), (82 + math.cos(a + j) * 7, 0.05, math.sin(a + j) * 7), (82 + math.cos(a + j * 0.4) * 9.6, 0.08, math.sin(a + j * 0.4) * 9.6)], 0.13, 7, 6, r_end=0.07)
for k in range(11):
    blob('slime', R(72, 91), R(-9, 9), R(0.4, 0.95))
for k in range(8):
    blob('slime', R(71, 93), -10.97, R(0.3, 0.6), y=R(1.4, 2.6), wall='N')

# onde era a saída: o painel de TRANSMISSÃO na parede do fundo (os tubos sobem do chão ao teto e os cabos descem para o
# fosso do sino)
bx('black2', (93.7, 1.6, 0), (0.5, 3.2, 3.2), bevel=0.03)
col_box('sino_txpanel', (93.7, 1.6, 0), (0.6, 3.2, 3.4))
for j in range(4):
    tv(93.4, 0.95 + (j // 2) * 0.72, -0.42 + (j % 2) * 0.84, E_, 0.78)
for k in range(12):
    bx(('logo', 'screen_red', 'chrome')[k % 3], (93.43, 0.6 + (k // 6) * 0.14, -0.75 + (k % 6) * 0.3), (0.03, 0.06, 0.14))
for z in (-1.45, -1.1, 1.1, 1.45):
    cable('logo' if abs(z) < 1.2 else 'steel', [(93.4, 0, z), (93.4, 3.2, z)], 0.1, 10)
    for y in (0.5, 1.6, 2.7):
        cable('steel', [(93.4, y, z), (93.4, y + 0.08, z)], 0.13, 10)

finalize(OUT)
