"""
MANSÃO ENDIABRADA — public/arenas/mansao.glb (OUTRO LADO: a primeira dungeon, o território do Espreitador)
Referências: wiki "O Espreitador" (aparições na Mansão Endiabrada: os ARMÁRIOS e as FRESTAS por onde ele corre, o relógio
parado nas 2:11, o som de goteira) e o TODO §5.2 (corredores estreitos, salas ligadas, frestas, pouca visibilidade, um
espaço final para a luta).
Mapa EM LINHA, da esquerda (x −18) para a direita (x 76), para a câmera de exploração ficar legível:
  hall (x −18…−10) → corredor A → sala de estar (−6…6) → corredor B (a fresta que observa) → biblioteca (16…30) →
  corredor C → quarto principal (38…62, a sala do chefe) → porta de saída → corredor escuro (62…76).
Sem teto (o alto fica no breu da névoa): a câmera passa por cima das paredes, que ficam transparentes quando tampam a
luta (OCC_). Os ARMÁRIOS do quarto, a fresta do corredor B, as portas trancadas e a porta de saída são do jogo
(src/pve/Dungeon.js): abrem, fecham e mudam durante a fase.
Tudo feito aqui com primitivas (sem kit pronto): papel de parede, tacos, estantes, sofá, lareira, cama de dossel.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
import bmesh
from arena_lib import *
from lib import material, TAU
from mansao_lib import Piece, turned, crest, panel_door

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mansao.glb'
random.seed(211)
start()

M = {
    'wall': material('wallpaper_mansao', '#4a3a34', 0.9),
    'wains': material('wood_dark', '#3a2618', 0.7),
    'floor': material('parquet_mansao', '#3e2a1c', 0.8),
    'rug': material('rug_mansao', '#4a1414', 1.0),
    'book1': material('book_a_mansao', '#3c2a16', 0.8),
    'book2': material('book_b_mansao', '#20243c', 0.8),
    'book3': material('book_c_mansao', '#5a4826', 0.8),
    'books': material('books_mansao', '#2a1a10', 0.9),
    'wood': material('wood_mansao', '#4a3020', 0.65),
    'woodlt': material('wood_light_mansao', '#6a4a30', 0.6),
    'woodv': material('wood_v_mansao', '#4a3020', 0.6),       # o mesmo mogno com o veio em pé (portas, pernas, colunas)
    'panel': material('wood_panel_mansao', '#3a2618', 0.6),    # o lambri e as molduras das paredes
    'marble': material('marble_mansao', '#5c5852', 0.35),
    'soot': material('soot_mansao', '#0c0a09', 1.0),
    'ash': material('ash_mansao', '#4a4642', 1.0),
    'carpet': material('carpet_persa_mansao', '#4a1414', 1.0),
    'carpetg': material('carpet_verde_mansao', '#1e3226', 1.0),
    'curtain': material('curtain_mansao', '#4a1018', 0.95),
    'dust': material('dust_sheet_mansao', '#9a9488', 1.0),
    'silver': material('silver_mansao', '#8e8c86', 0.35, metal=0.4),
    'velvet': material('velvet_mansao', '#4a1a22', 1.0),
    'velvet2': material('velvet_green_mansao', '#1e3226', 1.0),
    'linen': material('linen_mansao', '#a8a090', 0.9),
    'brass': material('brass_mansao', '#9a7a3a', 0.35, metal=0.7),
    'iron': material('iron_mansao', '#2a2a2c', 0.5, metal=0.6),
    'stone': material('stone_trim', '#8a8478', 0.85),
    'black': material('void_mansao', '#050405', 1.0),
    'candle': material('candle_mansao', '#f0e0c0', 0.5, emission='#ffb860', strength=3),
    'flame': material('flame_mansao', '#ffb040', 0.4, emission='#ff9a30', strength=8),
    'fire': material('fire_mansao', '#ff6a20', 0.4, emission='#ff5a10', strength=6),
    'moon': material('moon_window_mansao', '#4a5a8a', 0.2, emission='#6a80c0', strength=1.6),
    'globe': material('globe_mansao', '#6a5a34', 0.6),
    'glass': material('mirror_mansao', '#8a9aa0', 0.05, metal=0.9),
    'water': material('water_stain_mansao', '#1a1814', 0.08, metal=0.2),
    'eye': material('eye_yellow_mansao', '#f2c230', 0.3, emission='#f2c230', strength=4),
    'clock': material('clock_211', '#d8ccb0', 0.6),
    'portrait': material('portrait_mansao', '#3a2a1a', 0.8),
    # rodada 3: cada sala solta com a sua cara (as texturas são do jogo: arena/arenaTextures.js, pelo nome)
    'wall_jantar': material('wallpaper_jantar', '#4a1a1a', 0.9),
    'wall_inf': material('wallpaper_infantil', '#5a6a5a', 0.9),
    'wall_olhos': material('wallpaper_olhos', '#2a2030', 0.9),
    'boards': material('boards_infantil', '#5a4030', 0.8),
    'porcelain': material('porcelain_mansao', '#d8d0c0', 0.3),
    'doll': material('doll_face_mansao', '#e0c8b0', 0.6),
    'cloth': material('cloth_faded_mansao', '#7a8aa0', 1.0),
    'cat': material('cat_black_mansao', '#141214', 0.7),
    'wine': material('wine_mansao', '#3a0a14', 0.15),
}

HH = 3.2   # altura das paredes
T = 0.22   # espessura
DOOR = 1.45  # meia largura das portas entre salas


def wall(name, x0, x1, z0, z1, mat=None, inn=0):
    """parede de (x0,z0) a (x1,z1) alinhada a um eixo: o papel, o lambri almofadado, o rodapé e o roda-teto do lado de dentro
    (inn = +1/-1: o lado que se vê; 0 = os dois)"""
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    w = max(abs(x1 - x0), T)
    d = max(abs(z1 - z0), T)
    box(f'OCC_{name}', (cx, HH / 2, cz), (w, HH, d), mat or M['wall'])
    L = max(w, d)
    P = Piece(f'{name}_wains', (cx, 0, cz), 0.0 if w > d else math.pi / 2)
    P.box((0, 0.5, 0), (L, 1.0, T + 0.04), M['panel'])
    n = max(1, round(L / 0.85))
    for s in ((inn,) if inn else (-1, 1)):
        zf = s * (T / 2 + 0.02)
        P.box((0, 0.09, zf), (L, 0.18, 0.07), M['panel'], 0.015)      # rodapé
        P.box((0, 1.02, zf), (L, 0.07, 0.10), M['panel'], 0.018)      # o corrimão do lambri
        P.box((0, HH - 0.07, zf), (L, 0.14, 0.12), M['panel'], 0.03)  # roda-teto
        P.box((0, HH - 0.2, zf - s * 0.01), (L, 0.05, 0.06), M['panel'], 0.012)
        for i in range(n):                                            # as almofadas em relevo
            P.box((-L / 2 + (i + 0.5) * L / n, 0.58, zf), (L / n - 0.16, 0.6, 0.045), M['panel'], 0.02)
    for o in P.emit():
        o.name = f'OCC_{name}_wains'
    col_box(name, (cx, HH / 2, cz), (w, HH, d))


def room(name, x0, x1, z0, z1, left_door=True, right_door=True, door=DOOR, floor='floor'):
    box(f'FLOOR_{name}', ((x0 + x1) / 2, -0.05, (z0 + z1) / 2), (x1 - x0, 0.1, z1 - z0), M[floor])
    wall(f'{name}_back', x0 - T / 2, x1 + T / 2, z0 - T / 2, z0 - T / 2, inn=1)
    wall(f'{name}_front', x0 - T / 2, x1 + T / 2, z1 + T / 2, z1 + T / 2, inn=-1)
    for side, x, has in (('L', x0 - T / 2, left_door), ('R', x1 + T / 2, right_door)):
        if has:
            wall(f'{name}_{side}a', x, x, z0, -door, inn=1 if side == 'L' else -1)
            wall(f'{name}_{side}b', x, x, door, z1, inn=1 if side == 'L' else -1)
            box(f'{name}_{side}lintel', (x, HH - 0.25, 0), (T + 0.06, 0.5, door * 2), M['wains'])
            for s in (-1, 1):  # batentes
                box(f'{name}_{side}jamb{s}', (x, HH / 2 - 0.25, s * door), (T + 0.1, HH - 0.5, 0.12), M['wood'])
        else:
            wall(f'{name}_{side}', x, x, z0, z1, inn=1 if side == 'L' else -1)


def corridor(name, x0, x1, half):
    box(f'FLOOR_{name}', ((x0 + x1) / 2, -0.05, 0), (x1 - x0, 0.1, half * 2), M['floor'])
    wall(f'{name}_back', x0, x1, -half - T / 2, -half - T / 2, inn=1)
    wall(f'{name}_front', x0, x1, half + T / 2, half + T / 2, inn=-1)
    # passadeira: peças de 2,6 m emendadas (o medalhão não estica)
    n = max(1, round((x1 - x0 - 0.5) / 2.6))
    L = (x1 - x0 - 0.5) / n
    for k in range(n):
        rug(f'{name}_runner{k}', x0 + 0.25 + (k + 0.5) * L, 0, L - 0.12, half * 0.95)


def rug(name, x, z, w, d, mat=None, y=0.012):
    """tapete INTEIRO (a borda e o medalhão no lugar, sem repetir) com a franja nas pontas"""
    turn = d > w
    plane(f'DECAL_{name}', (x, y, z), (d, w) if turn else (w, d), mat or M['carpet'], rot_y=math.pi / 2 if turn else 0.0, facing='up')
    P = Piece(f'{name}_fringe', (x, 0, z), math.pi / 2 if turn else 0.0)
    L, W = max(w, d), min(w, d)
    for s in (-1, 1):
        for k in range(int(W / 0.16)):
            P.box((s * (L / 2 + 0.05), 0.006, -W / 2 + 0.08 + k * 0.16), (0.1, 0.008, 0.05), M['linen'])
    P.emit()


def candle(name, pos, flicker=True, flames=None):
    """vela derretida; flames = lista que junta as chamas do lustre numa peça só (uma chamada de desenho)"""
    x, y, z = pos
    h = 0.1 + (sum(map(ord, name)) % 7) * 0.012
    P = Piece(name, pos)
    P.lathe((0, 0, 0), [(0, 0.05), (0.008, 0.065), (0.018, 0.06), (0.02, 0.03)], M['brass'], 10)
    P.lathe((0, 0.018, 0), [(0, 0.034), (0.02, 0.028), (h * .6, 0.025), (h, 0.024), (h + .006, 0.016)], M['candle'], 8)
    P.emit()
    f = sphere(f'{"FLICKER_" if flicker else ""}{name}_flame', (x, y + h + 0.06, z), (0.016, 0.042, 0.016), M['flame'], seg=6, rings=4)
    if flames is not None:
        flames.append(f)


def sconce(name, pos, rot_y=0.0):
    """arandela de latão: espelho recortado, dois braços e o pingente"""
    P = Piece(f'{name}_arm', pos, rot_y)
    P.slab((0, 0, 0.01), [(-.05, -.2), (.05, -.2), (.09, -.05), (.07, .1), (.1, .2), (0, .27), (-.1, .2), (-.07, .1), (-.09, -.05)], 0.02, M['brass'])
    P.lathe((0, -0.2, 0.03), [(-.07, .004), (-.04, .025), (0, .012)], M['brass'], 8)
    flames = []
    for s in (-1, 1):
        for k in range(5):
            t = k / 4
            P.box((s * 0.13 * t, -0.06 - 0.05 * math.sin(t * math.pi), 0.03 + 0.11 * t), (0.05, 0.02, 0.04), M['brass'], 0.006)
    P.emit()
    fx, fz = math.sin(rot_y), math.cos(rot_y)
    for s in (-1, 1):
        candle(f'{name}{s}', (pos[0] + fx * .14 + fz * s * .13, pos[1] - 0.05, pos[2] + fz * .14 - fx * s * .13), flames=flames)
    join_objs(flames, f'FLICKER_{name}_flames')


def wardrobe(name, pos, rot_y=0.0, w=1.2, h=2.3, d=0.62, ajar=0.25):
    """armário antigo: base com pés, corpo, cornija recortada e duas portas almofadadas, uma ENTREABERTA (a fresta escura)"""
    x, _, z = pos
    P = Piece(name, pos, rot_y)
    P.box((0, 0.17, 0), (w + 0.06, 0.12, d + 0.05), M['wood'], 0.02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.lathe((sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07)), [(0, .035), (.03, .06), (.08, .055), (.12, .035)], M['wood'], 8)
    P.box((0, h / 2 + 0.16, -0.02), (w, h - 0.12, d - 0.04), M['woodv'])
    P.box((0, h / 2 + 0.16, d / 2 - 0.035), (w - 0.1, h - 0.24, 0.012), M['black'])
    for s in (-1, 1):  # as colunas das quinas
        P.lathe((s * (w / 2 - 0.035), 0.24, d / 2 - 0.02), [(0, .035), (.04, .045), (.08, .026), (h * .5, .034), (h - .3, .026), (h - .26, .045), (h - .2, .035)], M['woodv'], 8)
    dw = (w - 0.14) / 2
    panel_door(P, (-dw / 2 - 0.002, h / 2 + 0.16, d / 2 + 0.005), dw, h - 0.26, M['woodv'], M['wood'], n=3)
    panel_door(P, (dw / 2 + 0.002, h / 2 + 0.16, d / 2 + 0.005), dw, h - 0.26, M['woodv'], M['wood'], n=3, turn=ajar, hinge=dw + 0.004)
    P.lathe((-0.045, h / 2 + 0.1, d / 2 + 0.03), [(0, .012), (.02, .026), (.04, .014)], M['brass'], 8, axis='z')
    P.lathe((dw + 0.004 - (dw - 0.045) * math.cos(ajar), h / 2 + 0.1, d / 2 + 0.03 + (dw - 0.045) * math.sin(ajar)), [(0, .012), (.02, .026), (.04, .014)], M['brass'], 8, axis='z')
    P.box((0, h + 0.13, 0), (w + 0.08, 0.07, d + 0.06), M['wood'], 0.018)
    P.box((0, h + 0.19, 0), (w + 0.16, 0.06, d + 0.12), M['wood'], 0.02)
    P.slab((0, h + 0.21, d / 2 - 0.02), crest(w * 0.8, 0.03, 0.2), 0.04, M['wood'])
    P.emit()
    fz = math.cos(rot_y)
    col_box(name, (x, h / 2, z), (w if abs(fz) > 0.5 else d, h, d if abs(fz) > 0.5 else w))


def frame(name, pos, size, rot_y=0.0, mat=None):
    """quadro de moldura entalhada, com o cordão que o segura"""
    x, y, z = pos
    w, h = size
    P = Piece(name, pos, rot_y)
    for s in (-1, 1):
        P.box((s * (w / 2 + 0.03), 0, 0), (0.09, h + 0.15, 0.05), M['brass'], 0.018)
        P.box((0, s * (h / 2 + 0.03), 0), (w - 0.03, 0.09, 0.05), M['brass'], 0.018)
        for t in (-1, 1):
            P.box((s * (w / 2 + 0.03), t * (h / 2 + 0.03), 0.012), (0.12, 0.12, 0.05), M['brass'], 0.025, roll=math.pi / 4)
    P.emit()
    plane(f'DECAL_{name}', (x + math.sin(rot_y) * 0.012, y, z + math.cos(rot_y) * 0.012), (w, h), mat or M['portrait'], rot_y=rot_y)


def chandelier(name, pos, n=6, r=0.55):
    x, y, z = pos
    P = Piece(f'{name.replace("FLICKER_", "")}_frame', pos)
    P.lathe((0, 0, 0), [(-.22, .01), (-.18, .05), (-.12, .02), (-.05, .1), (.06, .12), (.12, .05), (.2, .03), (.28, .07), (.33, .02)], M['brass'], 12)
    for k in range(int((HH - y - 0.33) / 0.09)):
        P.box((0, 0.36 + k * 0.09, 0), (0.05, 0.075, 0.016), M['iron'], 0.006, turn=(k % 2) * math.pi / 2)
    flames = []
    for i in range(n):
        a = i / n * TAU
        for k in range(6):  # o braço em S
            t = (k + .5) / 6
            q = 0.08 + (r - 0.08) * t
            P.box((math.cos(a) * q, 0.02 - 0.13 * math.sin(t * math.pi) + 0.05 * t, math.sin(a) * q), (r / 6 + 0.02, 0.024, 0.024), M['brass'], 0.006, turn=-a, roll=(-1 if t < .5 else 1) * 0.55 * abs(math.cos(t * math.pi)))
        P.lathe((math.cos(a) * r, 0.03, math.sin(a) * r), [(0, .015), (.02, .03), (.05, .05), (.06, .055)], M['brass'], 8)
        P.lathe((math.cos(a) * r, -0.05, math.sin(a) * r), [(-.05, .003), (-.02, .016), (.02, .006), (.07, .006)], M['glass'], 6)
        candle(f'{name.replace("FLICKER_", "")}_c{i}', (x + math.cos(a) * r, y + 0.09, z + math.sin(a) * r), flames=flames)
    P.emit()
    join_objs(flames, f'{name}_flames')


BOOKC = None


def bookshelf(name, pos, rot_y=0.0, w=2.2, h=2.8, d=0.42):
    """estante de verdade: prateleiras, livros de alturas diferentes, vãos vazios e a cornija"""
    global BOOKC
    x, _, z = pos
    fz = math.cos(rot_y)
    if BOOKC is None:
        BOOKC = [M['velvet'], M['velvet2'], M['book1'], M['book2'], M['book3']]
    P = Piece(name, pos, rot_y)
    P.box((0, h / 2, -d / 2 + 0.02), (w, h, 0.04), M['woodv'])
    for s in (-1, 1):
        P.box((s * (w / 2 - 0.035), h / 2, 0), (0.07, h, d), M['woodv'], 0.01)
        P.lathe((s * (w / 2 - 0.035), 0.16, d / 2), [(0, .03), (.05, .04), (.1, .022), (h / 2, .03), (h - .5, .022), (h - .45, .04), (h - .4, .03)], M['woodv'], 6)
    P.box((0, 0.08, 0.01), (w + 0.04, 0.16, d + 0.04), M['wood'], 0.02)
    P.box((0, h - 0.04, 0.01), (w + 0.08, 0.1, d + 0.08), M['wood'], 0.025)
    P.slab((0, h, d / 2 - 0.03), crest(w * .7, .02, .16), .04, M['wood'])
    rows = 6
    rh = (h - 0.3) / rows
    for r in range(rows):
        y0 = 0.16 + r * rh
        if r:
            P.box((0, y0 - 0.015, 0), (w - 0.12, 0.03, d - 0.04), M['wood'])
        u = -w / 2 + 0.09
        while u < w / 2 - 0.12:
            q = random.random()
            if q < 0.1:
                u += random.uniform(.12, .3)
                continue
            if q < 0.16 and u < w / 2 - 0.45:  # uma pilha deitada
                for k in range(3):
                    P.box((u + .13, y0 + .02 + k * .042, .02), (.25, .036, .2), random.choice(BOOKC), turn=random.uniform(-.2, .2))
                u += .3
                continue
            n = random.randint(2, 5)
            bh, bc = random.uniform(.6, .86) * rh, random.choice(BOOKC)
            for k in range(n):  # coleção: a mesma cor, quase a mesma altura
                bw = random.uniform(.03, .055)
                if u + bw > w / 2 - 0.09:
                    break
                hh = bh * random.uniform(.95, 1.02)
                P.book((u + bw / 2, y0 + hh / 2, .03 + random.uniform(-.015, .02)), (bw - .004, hh, .24), bc, roll=random.uniform(-.02, .02))
                u += bw
            if random.random() < .3:
                P.book((u + .05, y0 + bh * .47, .03), (.035, bh, .22), bc, roll=.28)
                u += .12
    P.emit()
    col_box(name, (x, h / 2, z), (w if abs(fz) > 0.5 else d, h, d if abs(fz) > 0.5 else w))


def table(name, pos, size, top=None, h=0.78, round_=False):
    x, _, z = pos
    w, d = size
    P = Piece(name, pos)
    if round_:
        P.lathe((0, h - 0.06, 0), [(0, w / 2 - .05), (.015, w / 2 - .01), (.03, w / 2), (.05, w / 2), (.06, w / 2 - .012)], top or M['wood'], 20)
        P.lathe((0, 0.12, 0), [(0, .09), (.05, .11), (.1, .05), (h * .4, .075), (h * .62, .04), (h - .18, .09)], M['woodv'], 10)
        for k in range(3):
            a = k / 3 * TAU
            for t in range(4):
                q = .06 + t * .07
                P.box((math.cos(a) * q, .16 - t * .042, math.sin(a) * q), (.09, .055, .05), M['wood'], .012, turn=-a, roll=-.5)
        P.emit()
        col_cyl(name, (x, 0, z), w / 2, h)
        return
    P.box((0, h - 0.02, 0), (w, 0.04, d), top or M['wood'], 0.012)
    P.box((0, h - 0.05, 0), (w - .06, 0.02, d - .06), top or M['wood'])
    P.box((0, h - 0.11, 0), (w - .16, 0.1, d - .16), M['wood'])
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.lathe((sx * (w / 2 - .09), 0, sz * (d / 2 - .09)), turned(h - .06, .045), M['woodv'], 8)
    P.emit()
    col_box(name, (x, h / 2, z), (w, h, d))


def chair_piece(P, m, y=0.0, tilt=0.0):
    """cadeira de jantar: assento estofado, encosto recortado com a travessa e pernas torneadas"""
    P.cushion((0, .47, 0), (.46, .09, .44), m, .025)
    P.box((0, .41, 0), (.47, .06, .45), M['wood'], .012)
    for s in (-1, 1):
        P.lathe((s * .19, 0, .18), turned(.4, .028), M['woodv'], 7)
        P.box((s * .19, .2, -.2), (.04, .42, .04), M['woodv'], .008, tilt=.06)
        P.box((s * .2, .73, -.235), (.04, .68, .035), M['woodv'], .008, tilt=.1)
    P.slab((0, 1.0, -.262), crest(.46, .05, .16), .035, M['wood'])
    P.slab((0, .56, -.232), [(-.05, 0), (.05, 0), (.03, .1), (.08, .22), (.05, .34), (.07, .46), (-.07, .46), (-.05, .34), (-.08, .22), (-.03, .1)], .02, M['wood'])
    P.box((0, .57, -.222), (.38, .05, .025), M['wood'], .006)


def chair(name, pos, rot_y=0.0, mat=None):
    x, _, z = pos
    P = Piece(name, pos, rot_y)
    chair_piece(P, mat or M['velvet'])
    P.emit()
    col_cyl(name, (x, 0, z), 0.32, 1.0)


def fallen_chair(name, pos, rot_y=0.0, mat=None):
    """a cadeira derrubada: a mesma peça deitada sobre o encosto"""
    P = Piece(name, pos, rot_y)
    chair_piece(P, mat or M['velvet'])
    c, k = math.cos(rot_y), math.sin(rot_y)
    for _, bm in P.bm.values():
        for v in bm.verts:
            dx, dz, y = v.co.x - pos[0], -v.co.y - pos[2], v.co.z
            lx, lz = c * dx - k * dz, k * dx + c * dz
            # tomba de lado: o que era altura vira comprimento e a largura vira altura
            lx, y = y - .5, lx + .235
            v.co = Vector((pos[0] + c * lx + k * lz, -(pos[2] - k * lx + c * lz), max(.004, y)))
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    P.emit()


def armchair(name, pos, rot_y=0.0, mat=None):
    """poltrona de orelhas: braços enrolados, capitonê no encosto e pés de bola"""
    x, _, z = pos
    m = mat or M['velvet']
    P = Piece(name, pos, rot_y)
    P.box((0, .24, 0), (.84, .2, .8), m, .04)
    P.cushion((0, .43, .06), (.6, .18, .68), m, .03)
    P.cushion((0, .82, -.32), (.72, .86, .2), m, .05, tilt=.12)
    P.slab((0, 1.16, -.4), crest(.72, .02, .14), .12, M['wood'])
    for s in (-1, 1):
        P.box((s * .37, .46, .04), (.15, .34, .76), m, .03)
        P.lathe((s * .38, .65, -.34), [(0, .06), (.02, .09), (.72, .09), (.75, .06)], m, 10, axis='z')
        P.lathe((s * .38, .65, .405), [(0, .07), (.02, .05), (.03, .02)], M['wood'], 10, axis='z')
        P.cushion((s * .37, .94, -.22), (.1, .5, .3), m, .01, tilt=.12)
        for f in (-1, 1):
            P.lathe((s * .34, 0, f * .32), [(0, .03), (.03, .05), (.08, .045), (.14, .03)], M['wood'], 8)
    for r in range(3):
        for k in range(3 - r % 2):
            P.lathe(((k - (2 - r % 2) / 2) * .2, .7 + r * .18, -.205 - r * .022), [(0, .018), (.012, .01)], M['brass'], 6, axis='z')
    P.emit()
    col_box(name, (x, 0.5, z), (0.95, 1.0, 0.95))


def sofa(name, pos, rot_y=0.0, w=2.2, mat=None):
    """sofá vitoriano: a crista de madeira entalhada, capitonê, três almofadas e braços enrolados"""
    x, _, z = pos
    fz = math.cos(rot_y)
    m = mat or M['velvet']
    P = Piece(name, pos, rot_y)
    P.box((0, .25, 0), (w - .06, .18, .82), m, .04)
    P.box((0, .15, .41), (w - .1, .06, .04), M['wood'], .012)
    n = 3
    cw = (w - .4) / n
    for k in range(n):
        P.cushion(((k - 1) * cw, .43, .07), (cw - .01, .17, .7), m, .03)
        P.cushion(((k - 1) * cw, .8, -.33), (cw, .72, .2), m, .05, tilt=.12)
        for r in range(2):
            for q in (-1, 1):
                P.lathe(((k - 1) * cw + q * cw * .22, .74 + r * .2, -.21 - r * .024), [(0, .018), (.012, .01)], M['brass'], 6, axis='z')
    P.slab((0, 1.1, -.4), crest(w - .3, .03, .22, 14), .09, M['wood'])
    for s in (-1, 1):
        P.box((s * (w / 2 - .11), .46, .02), (.17, .34, .8), m, .03)
        P.lathe((s * (w / 2 - .11), .66, -.4), [(0, .07), (.02, .11), (.8, .11), (.83, .07)], m, 10, axis='z')
        P.lathe((s * (w / 2 - .11), .66, .43), [(0, .08), (.02, .05), (.03, .02)], M['wood'], 10, axis='z')
        for f in (-1, 1):
            P.lathe((s * (w / 2 - .12), 0, f * .33), [(0, .03), (.03, .055), (.09, .05), (.16, .03)], M['wood'], 8)
    P.emit()
    col_box(name, (x, 0.5, z), (w if abs(fz) > 0.5 else 0.95, 1.0, 0.95 if abs(fz) > 0.5 else w))


def cabinet(name, pos, size, rot_y=0.0, doors=2, drawers=0, top=None):
    """cômoda/aparador: tampo moldurado, portas almofadadas ou gavetas, colunas e saia. pos = centro no chão"""
    w, h, d = size
    P = Piece(name, pos, rot_y)
    P.box((0, h / 2, -.01), (w - .06, h - .08, d - .06), M['woodv'])
    P.box((0, h - .02, 0), (w + .04, .05, d + .03), top or M['wood'], .015)
    P.box((0, h - .065, 0), (w - .01, .04, d - .01), M['wood'], .012)
    P.box((0, .07, 0), (w, .14, d), M['wood'], .02)
    for s in (-1, 1):
        P.lathe((s * (w / 2 - .04), .14, d / 2 - .04), [(0, .03), (.04, .042), (.08, .024), (h * .5, .034), (h - .32, .024), (h - .28, .042), (h - .22, .03)], M['woodv'], 8)
    iw, ih = w - .18, h - .26
    if drawers:
        for r in range(drawers):
            y = .15 + (r + .5) * ih / drawers + .01
            P.box((0, y, d / 2 - .02), (iw, ih / drawers - .025, .03), M['wood'], .012)
            for s in (-1, 1):
                P.lathe((s * iw * .28, y, d / 2 - .005), [(0, .01), (.015, .022), (.03, .012)], M['brass'], 8, axis='z')
    else:
        for k in range(doors):
            panel_door(P, ((k + .5) / doors * iw - iw / 2, .15 + ih / 2, d / 2 - .035), iw / doors - .02, ih, M['woodv'], M['wood'], n=1)
    P.emit()


def fireplace(name, pos, w=2.6, rot_y=0.0, lit=True, cold=False):
    """lareira de mármore: pilastras, verga entalhada, a boca funda com fuligem, a grelha e a lenha. pos = parede, no chão"""
    P = Piece(name, pos, rot_y)
    bw, bh = w * .54, .92
    P.box((0, .04, .55), (w + .1, .08, 1.0), M['marble'], .015)
    for s in (-1, 1):
        x = s * (bw / 2 + (w - bw) / 4)
        pw = (w - bw) / 2
        P.box((x, .75, .3), (pw, 1.42, .6), M['marble'], .012)
        P.box((x, .16, .34), (pw + .05, .2, .62), M['marble'], .02)
        P.box((x, .72, .61), (pw * .62, .8, .03), M['marble'], .012)
        P.lathe((x, 1.2, .62), [(-.02, .02), (0, .1), (.03, .08), (.04, .03)], M['marble'], 12, axis='z')
    P.box((0, 1.22, .3), (bw + .04, .48, .6), M['marble'])
    P.slab((0, bh + .02, .62), [(-bw / 2, 0), (-bw * .28, .07), (0, .1), (bw * .28, .07), (bw / 2, 0), (bw / 2, .2), (-bw / 2, .2)], .05, M['marble'])
    P.slab((0, 1.18, .63), [(-.13, 0), (.13, 0), (.2, .24), (-.2, .24)], .08, M['marble'])
    P.box((0, 1.49, .34), (w + .14, .06, .74), M['marble'], .02)
    P.box((0, 1.56, .36), (w + .3, .08, .84), M['wood'], .025)
    P.box((0, bh / 2, .06), (bw, bh, .04), M['soot'])
    for s in (-1, 1):
        P.box((s * (bw / 2 - .03), bh / 2, .28), (.06, bh, .44), M['soot'])
    P.box((0, .1, .3), (bw, .04, .5), M['ash'])
    for s in (-1, 1):  # os cães de lareira
        P.lathe((s * bw * .36, .1, .5), [(0, .05), (.03, .02), (.2, .02), (.24, .05), (.3, .02)], M['brass'], 8)
        P.box((s * bw * .36, .2, .3), (.03, .03, .4), M['iron'])
    for k, (dy, dz, a) in enumerate(((0, .22, .1), (0, .38, -.12), (.1, .3, .25))):
        P.lathe((-bw * .3, .25 + dy, dz), [(0, .05), (.02, .055), (bw * .58, .05), (bw * .6, .045)], M['wood'] if lit else M['soot'], 7, axis='x')
    P.emit()
    if lit:
        c, s = math.cos(rot_y), math.sin(rot_y)
        fl = []
        for k in range(9):
            lx, lz = (k / 8 - .5) * bw * .62, .26 + (k % 3) * .06
            hh = .15 + .12 * math.sin((k + 1) / 10 * math.pi) + (k % 2) * .05
            fl.append(cyl(f'fl{k}', (pos[0] + c * lx + s * lz, .3, pos[2] - s * lx + c * lz), .06, hh, M['fire'], seg=6, r_top=.004, rot_z=((k * 37) % 7 - 3) * .05))
        join_objs(fl, f'FLICKER_{name}_fire')


def canopy_bed(name, x, z, w=2.4, d=2.6, h=2.75):
    """a cama de dossel: cabeceira entalhada, colunas torneadas, sanefa e cortinas amarradas nos quatro cantos"""
    P = Piece(name, (x, 0, z))
    P.box((0, .34, 0), (w, .22, d), M['wood'], .02)
    P.box((0, .34, d / 2), (w + .06, .3, .07), M['wood'], .02)
    P.cushion((0, .6, .02), (w - .14, .34, d - .12), M['linen'], .03)
    P.cushion((0, .72, .4), (w - .02, .2, d - .75), M['velvet'], .05)          # a coberta caída dos lados
    P.box((0, .5, .42), (w + .03, .34, d - .82), M['velvet'], .05)
    P.box((0, .83, -.42), (w - .06, .05, .3), M['linen'], .02)                  # a dobra do lençol
    for k, s in enumerate((-1, 1)):
        P.cushion((s * w * .24, .88, -d / 2 + .38), (w * .42, .2, .46), M['linen'], .06, tilt=-.35, turn=s * .06)
    P.box((0, .9, -d / 2 + .05), (w, 1.1, .08), M['wood'], .02)
    P.slab((0, 1.42, -d / 2 + .05), crest(w, .06, .42, 14), .08, M['wood'])
    for k in range(3):
        P.box(((k - 1) * w * .31, 1.12, -d / 2 + .1), (w * .27, .42, .03), M['wood'], .02)
    for sx in (-1, 1):
        for sz in (-1, 1):
            P.lathe((sx * (w / 2 - .02), 0, sz * (d / 2 - .03)), [(0, .07), (.05, .09), (.12, .06), (.2, .08), (.55, .08), (.6, .05), (.7, .09), (.95, .06), (1.5, .042), (h - .45, .05), (h - .35, .08), (h - .25, .05), (h, .06)], M['woodv'], 9)
            P.drape((sx * (w / 2 - .2), h - .06, sz * (d / 2 + .02)), .55, h - .16, M['curtain'], 4, .035, .62, .6)
            P.box((sx * (w / 2 - .2), (h - .06) - (h - .16) * .6, sz * (d / 2 + .02)), (.24, .05, .12), M['brass'], .015)
    P.box((0, h + .03, 0), (w + .14, .08, d + .14), M['wood'], .02)
    P.box((0, h - .01, 0), (w - .02, .02, d - .02), M['curtain'])
    for sz in (-1, 1):
        n = 6
        for k in range(n):
            q = (w + .1) / n
            P.slab(((k + .5) * q - (w + .1) / 2, h - .28, sz * (d / 2 + .06)), [(-q / 2, .3), (-q / 2, .1), (-q * .3, .02), (0, -.02), (q * .3, .02), (q / 2, .1), (q / 2, .3)], .02, M['curtain'])
    P.emit()
    S = Piece(f'{name}_val', (x, 0, z), math.pi / 2)
    for sz in (-1, 1):
        n = 7
        for k in range(n):
            q = (d + .1) / n
            S.slab(((k + .5) * q - (d + .1) / 2, h - .28, sz * (w / 2 + .06)), [(-q / 2, .3), (-q / 2, .1), (-q * .3, .02), (0, -.02), (q * .3, .02), (q / 2, .1), (q / 2, .3)], .02, M['curtain'])
    S.emit()


def small_bed(name, x, z, w, d, blanket, rot_y=0.0, bare=False):
    """cama de ferro (quartos de cima): grades de tubo, colchão e a coberta amarrotada. A cabeceira fica em −z"""
    P = Piece(name, (x, 0, z), rot_y)
    for sz, hh in ((-1, 1.05), (1, .7)):
        for s in (-1, 1):
            P.lathe((s * w / 2, 0, sz * d / 2), [(0, .03), (.02, .022), (hh, .022), (hh + .02, .04), (hh + .06, .03), (hh + .08, .005)], M['iron'], 7)
        P.lathe((-w / 2, hh - .04, sz * d / 2), [(0, .017), (w, .017)], M['iron'], 6, axis='x')
        P.lathe((-w / 2, .36, sz * d / 2), [(0, .015), (w, .015)], M['iron'], 6, axis='x')
        for k in range(1, 6):
            P.lathe((-w / 2 + k * w / 6, .36, sz * d / 2), [(0, .01), (hh - .4, .01)], M['iron'], 5)
    P.box((0, .32, 0), (w - .02, .06, d - .04), M['iron'])
    P.cushion((0, .46, 0), (w - .04, .22, d - .06), M['linen'], .03)
    P.cushion((0, .6, -d / 2 + .24), (w * .7, .13, .32), M['linen'], .04, turn=.12)
    if not bare:
        P.cushion((.02, .52, .2), (w + .03, .2, d * .62), blanket, .04, turn=.03)
        P.cushion((-.06, .6, -d * .13), (w * .9, .12, .22), blanket, .03, turn=-.1)
    P.emit()


def window_piece(name, x, y, z, w, h, rot_y=0.0, curtains=True):
    """janela alta com caixilhos, peitoril e cortinas pesadas presas de lado"""
    P = Piece(name, (x, y, z), rot_y)
    P.box((0, 0, 0), (w, h, .03), M['moon'])
    for s in (-1, 1):
        P.box((s * (w / 2 + .05), 0, .03), (.12, h + .2, .1), M['wood'], .02)
        P.box((0, s * (h / 2 + .05), .03), (w + .1, .12, .1), M['wood'], .02)
    P.box((0, -h / 2 - .1, .08), (w + .34, .06, .22), M['wood'], .015)
    P.box((0, 0, .03), (.05, h, .04), M['wood'])
    for k in (-1, 1):
        P.box((0, k * h / 6, .03), (w, .035, .035), M['wood'])
    if curtains:
        P.lathe((-w / 2 - .4, h / 2 + .24, .17), [(0, .03), (.03, .045), (.06, .018), (w + .74, .018), (w + .77, .045), (w + .8, .03)], M['brass'], 8, axis='x')
        for s in (-1, 1):
            P.drape((s * (w / 2 + .12), h / 2 + .22, .17), .62, h + .75, M['curtain'], 4, .04, .5, .58)
    P.emit()


# =============================================================== HALL DE ENTRADA (x −18…−10): onde a tentativa começa
room('hall', -18, -10, -5, 5, left_door=False)
rug('hall_rug', -14, -0.4, 5, 7)
# o RELÓGIO DE PÊNDULO parado nas 2:11
CX, CZ = -17.55, -3.2
P = Piece('clock', (CX, 0, CZ), math.pi / 2)
P.box((0, .14, 0), (.66, .28, .52), M['wood'], .03)
P.box((0, 1.05, -.02), (.46, 1.6, .4), M['woodv'], .01)
P.box((0, 1.12, .185), (.3, 1.2, .02), M['black'])
for sx in (-1, 1):
    P.box((sx * .19, 1.12, .2), (.07, 1.34, .04), M['wood'], .012)
    P.lathe((sx * .25, 2.06, .2), [(0, .03), (.04, .04), (.08, .022), (.42, .026), (.46, .04), (.5, .03)], M['woodv'], 8)
P.box((0, .5, .2), (.4, .08, .04), M['wood'], .012)
P.box((0, 1.76, .2), (.4, .08, .04), M['wood'], .012)
P.box((0, 1.93, 0), (.62, .1, .5), M['wood'], .025)
P.box((0, 2.32, -.02), (.52, .66, .4), M['woodv'], .01)
P.box((0, 2.66, 0), (.64, .07, .5), M['wood'], .02)
P.slab((0, 2.68, .2), crest(.6, .04, .26), .05, M['wood'])
P.lathe((0, 2.94, .2), [(0, .02), (.03, .045), (.07, .02), (.14, .004)], M['brass'], 8)
P.lathe((.03, .72, .2), [(0, .1), (.012, .1)], M['brass'], 16, axis='z')
P.box((.02, 1.2, .2), (.015, .86, .01), M['brass'], roll=.03)
for sx in (-.08, .1):
    P.lathe((sx, 1.05 + sx, .2), [(0, .03), (.2, .03)], M['brass'], 8)
P.emit()
plane('DECAL_clock_face', (CX + 0.2, 2.32, CZ), (0.42, 0.42), M['clock'], rot_y=math.pi / 2)
col_box('clock', (CX, 1.2, CZ), (0.6, 2.4, 0.6))
# escada que sobe para o escuro (decoração, não se sobe)
P = Piece('hall_stairs', (0, 0, 4.15))
for k in range(9):  # degraus com espelho e bocel, a passadeira vermelha e os balaústres torneados
    x, y = -15.8 + k * .38, .2 * (k + 1)
    P.box((x, y / 2, 0), (.38, y, 1.46), M['panel'])
    P.box((x - .02, y, 0), (.43, .045, 1.52), M['wood'], .012)
    P.box((x - .02, y + .026, 0), (.42, .012, .8), M['velvet'])
    P.box((x - .195, y - .1, 0), (.012, .2, .8), M['velvet'])
    for q in (-.09, .1):
        P.lathe((x + q, y + .02, -.7), [(0, .02), (.05, .035), (.1, .016), (.35, .028), (.6, .015), (.68, .026), (.76, .018)], M['woodv'], 6)
    P.box((x, y + .82 , -.7), (.46, .07, .1), M['wood'], .02, roll=.484)
P.lathe((-16.08, 0, -.7), [(0, .1), (.2, .1), (.24, .07), (.7, .085), (.95, .06), (1.05, .09), (1.12, .05), (1.2, .1), (1.3, .08), (1.34, .01)], M['woodv'], 10)
P.emit()
col_box('hall_stairs', (-14.3, 1.0, 4.15), (3.5, 2.0, 1.5))
for k, x in enumerate((-15.5, -12.8)):
    frame(f'hall_portrait{k}', (x, 1.9, -4.88), (0.9, 1.2))
cabinet('hall_console', (-11.6, 0, -4.6), (1.4, 0.84, 0.5), drawers=2)
col_box('hall_console', (-11.6, 0.42, -4.6), (1.4, 0.84, 0.5))
candle('hall_console_candle', (-11.9, 0.85, -4.6))
P = Piece('hall_vase', (-11.2, .84, -4.6))  # o vaso com as flores secas
P.lathe((0, 0, 0), [(0, .06), (.02, .08), (.05, .05), (.16, .12), (.24, .11), (.34, .05), (.4, .075)], M['porcelain'], 12)
for k in range(9):
    a = k * 2.4
    P.box((math.cos(a) * .06, .54 + (k % 3) * .05, math.sin(a) * .06), (.008, .34, .008), M['woodv'], tilt=math.sin(a) * .35, roll=-math.cos(a) * .35)
    P.box((math.cos(a) * .13, .7 + (k % 3) * .05, math.sin(a) * .13), (.05, .05, .05), M['velvet'], .02, tilt=a, roll=a)
P.emit()
chandelier('FLICKER_hall_chand', (-14, 2.4, 0))
# porta de entrada (fechada atrás de quem entrou)
P = Piece('hall_entry', (-17.93, 0, .5), math.pi / 2)  # a porta dupla de entrada, com a corrente que não estava ali antes
for s in (-1, 1):
    panel_door(P, (s * .46, 1.2, .02), .9, 2.36, M['woodv'], M['wood'], n=3)
    P.lathe((s * .08, 1.1, .05), [(0, .02), (.03, .045), (.06, .02)], M['brass'], 8, axis='z')
    P.box((s * 1.0, 1.28, .03), (.18, 2.56, .14), M['wood'], .03)
P.box((0, 2.52, .03), (2.3, .22, .16), M['wood'], .03)
P.slab((0, 2.62, .05), crest(2.1, .03, .3, 14), .08, M['wood'])
for k in range(11):
    P.box((-.42 + k * .084, 1.14 - .1 * math.sin(k / 10 * math.pi), .1), (.095, .045, .02), M['iron'], .008, tilt=(k % 2) * 1.57)
P.emit()

# =============================================================== CORREDOR A (x −10…−6)
corridor('corrA', -10, -6, 1.6)
wardrobe('corrA_wardrobe', (-8, 0, -1.25), 0.0, w=1.1, d=0.5, ajar=0.18)
sconce('corrA_sconce', (-8, 1.9, 1.67), math.pi)

# =============================================================== SALA DE ESTAR (x −6…6): 1º encontro
room('sala', -6, 6, -6, 6)
rug('sala_rug', 0, 0.4, 6.5, 5)
# lareira no fundo, com fogo baixo
fireplace('sala_fireplace', (0, 0, -6.0))
col_box('sala_fireplace', (0, 0.8, -5.6), (2.9, 1.6, 0.9))
candle('sala_mantel_c1', (-1.1, 1.6, -5.6))
candle('sala_mantel_c2', (1.1, 1.6, -5.6))
frame('sala_portrait', (0, 2.45, -5.88), (1.1, 0.8))
sofa('sala_sofa', (0, 0, 2.6), math.pi, w=2.6)
armchair('sala_arm1', (-3.2, 0, 0.3), math.pi / 2)
armchair('sala_arm2', (3.2, 0, 0.3), -math.pi / 2, mat=M['velvet2'])
table('sala_coffee', (0, 0, 0.6), (1.4, 0.7), h=0.45)
candle('sala_coffee_candle', (0.3, 0.46, 0.6))
wardrobe('sala_wardrobe', (-5.3, 0, -4.4), math.pi / 2, w=1.2, d=0.6)
cabinet('sala_cabinet', (5.55, 0, -3.8), (1.6, 1.1, 0.5), -math.pi / 2)
col_box('sala_cabinet', (5.55, 0.55, -3.8), (0.5, 1.1, 1.6))
P = Piece('sala_gramofone', (5.55, 1.1, -3.7), -math.pi / 2)  # o gramofone parado e os livros
P.box((0, .1, 0), (.36, .2, .34), M['wood'], .02)
P.lathe((0, .2, 0), [(0, .15), (.012, .15)], M['black'], 16)
for k in range(4):
    P.box((-.14, .24 + k * .055, -.12 + k * .02), (.035, .07, .035), M['brass'], .01)
for r0, r1, y0, y1 in ((.03, .06, .46, .56), (.06, .13, .56, .68), (.13, .27, .68, .78)):
    P.lathe((-.1, 0, 0), [(y0, r0), (y1, r1), (y1 - .012, r1 - .02), (y0, r0 - .012)], M['brass'], 12)
for k in range(5):
    P.box((.5 + k * .045, .12, 0), (.04, .22 + (k % 2) * .03, .18), M['velvet' if k % 2 else 'velvet2'])
P.emit()
sconce('sala_sconce1', (-5.88, 1.9, 2.5), math.pi / 2)
sconce('sala_sconce2', (5.88, 1.9, 2.5), -math.pi / 2)
# um quadro torto e uma cadeira caída (algo passou aqui)
frame('sala_portrait2', (-5.88, 1.8, -1.2), (0.7, 0.9), math.pi / 2)
fallen_chair('sala_fallen_chair', (2.3, 0, -3.0), 0.6)
P = Piece('sala_piano', (-3.4, 0, 5.62), math.pi)  # o piano de armário, com teclas faltando
P.box((0, .62, -.06), (1.5, 1.22, .34), M['woodv'], .015)
P.box((0, 1.25, -.05), (1.6, .05, .42), M['wood'], .015)
P.box((0, .66, .2), (1.5, .1, .3), M['wood'], .015)
for k in range(28):
    if k not in (9, 17, 18):
        P.box((-.66 + k * .049, .725, .24), (.044, .02, .17), M['porcelain'])
    if k % 7 not in (2, 6):
        P.box((-.635 + k * .049, .745, .2), (.022, .025, .1), M['black'])
P.box((0, .95, .125), (1.3, .36, .02), M['wood'], .01)
for s in (-1, 1):
    P.lathe((s * .68, 0, .3), turned(.62, .045), M['woodv'], 8)
P.emit()
col_box('sala_piano', (-3.4, .6, 5.6), (1.6, 1.2, .7))
candle('sala_piano_c', (-3.9, 1.28, 5.68))

# =============================================================== CORREDOR B (x 6…16): a fresta que observa (x 12, no fundo)
corridor('corrB', 6, 16, 1.8)
P = Piece('corrB_closet', (12, 0, -1.85))  # o armário embutido (a porta é do jogo)
P.box((0, 1.2, .0), (1.0, 2.2, .02), M['black'])
for s in (-1, 1):
    P.box((s * .575, 1.2, .0), (.15, 2.4, .1), M['wood'], .02)
P.box((0, 2.38, .0), (1.32, .16, .12), M['wood'], .025)
P.slab((0, 2.45, .02), crest(1.2, .02, .2), .06, M['wood'])
P.emit()
table('corrB_side', (8.6, 0, 1.45), (0.9, 0.42))
candle('corrB_side_candle', (8.6, 0.79, 1.45))
frame('corrB_portrait', (14.6, 1.9, -1.88), (0.7, 0.9))
sconce('corrB_sconce', (10, 1.9, 1.87), math.pi)

# =============================================================== BIBLIOTECA (x 16…30): 2º encontro
room('biblio', 16, 30, -6.5, 6.5)
# sem a estante do meio (x 23): ali fica a porta da esquerda (as portas são do jogo, pve/Dungeon.js)
for k, x in enumerate((18.2, 20.6, 25.4, 27.8)):
    bookshelf(f'biblio_shelf_back{k}', (x, 0, -6.25), 0.0)
for k, z in enumerate((-4.2, 3.6)):
    bookshelf(f'biblio_shelf_L{k}', (16.25, 0, z), math.pi / 2, w=2.0)
    bookshelf(f'biblio_shelf_R{k}', (29.75, 0, z), -math.pi / 2, w=2.0)
table('biblio_table1', (21, 0, 0.3), (2.4, 1.1))
table('biblio_table2', (26.5, 0, 2.6), (1.2, 1.2), round_=True)
chair('biblio_chair1', (21, 0, 1.25), math.pi)
chair('biblio_chair2', (20.2, 0, -0.65), 0.0)
candle('biblio_t1_candle', (21.6, 0.79, 0.2))
for k in range(5):
    box(f'biblio_tbook{k}', (20.4 + k * 0.18, 0.8 + (k % 2) * 0.03, 0.4), (0.16, 0.05 + (k % 3) * 0.02, 0.24), M['velvet2' if k % 2 else 'velvet'], rot_y=random.uniform(-0.4, 0.4))
# globo e livros caídos
P = Piece('biblio_globe', (24.2, 0, -3.6))
for k in range(3):
    a = k / 3 * TAU
    P.lathe((math.cos(a) * .22, 0, math.sin(a) * .22), turned(.78, .03), M['woodv'], 7)
P.lathe((0, .76, 0), [(0, .32), (.02, .37), (.06, .37), (.08, .33)], M['wood'], 20)
P.lathe((0, 1.02, 0), [(-.3, .02)] + [(-.3 * math.cos(k / 8 * math.pi), .3 * math.sin(k / 8 * math.pi)) for k in range(1, 8)] + [(.3, .02)], M['globe'], 16)
P.lathe((0, 1.02, 0), [(-.36, .008), (.38, .008)], M['brass'], 6)
P.emit()
col_cyl('biblio_globe', (24.2, 0, -3.6), 0.35, 1.4)
for k in range(9):
    box(f'biblio_floorbook{k}', (18 + random.uniform(-0.6, 0.6), 0.03 + k * 0.0, 4.2 + random.uniform(-0.6, 0.6)), (0.22, 0.05, 0.3), M['velvet' if k % 2 else 'wood'], rot_y=random.uniform(0, TAU))
chandelier('FLICKER_biblio_chand', (23, 2.4, 0), n=8, r=0.7)
armchair('biblio_arm', (27.6, 0, -1.4), -math.pi / 2 - 0.4, mat=M['velvet2'])
wardrobe('biblio_wardrobe', (17.0, 0, 5.85), math.pi, w=1.2, d=0.6)

# =============================================================== CORREDOR C (x 30…38)
corridor('corrC', 30, 38, 1.8)
for k, x in enumerate((32, 35.6)):
    frame(f'corrC_portrait{k}', (x, 1.9, -1.88), (0.7, 0.9))
sconce('corrC_sconce', (34, 1.9, 1.87), math.pi)
wardrobe('corrC_wardrobe', (36.4, 0, 1.45), math.pi, w=1.1, d=0.5, ajar=0.3)

# =============================================================== QUARTO PRINCIPAL (x 38…62): a luta contra o Espreitador
room('quarto', 38, 62, -10.5, 10.5, door=1.25)
rug('quarto_rug', 50, 0.6, 11, 7.2)
# a cama de dossel no fundo, entre os armários (os 4 armários são do jogo: x 44 e 56 no fundo; um em cada lateral)
BX, BZ = 50, -8.6
canopy_bed('quarto_bed', BX, BZ)
col_box('quarto_bed', (BX, 0.5, BZ), (2.5, 1.0, 2.7))
# janelas com a lua (a única luz fria)
for k, x in enumerate((41.2, 58.8)):
    window_piece(f'quarto_window{k}', x, 1.95, -10.46, 1.4, 1.8)
# cômoda com espelho, mesas de cabeceira
cabinet('quarto_dresser', (61.5, 0, 6.5), (2.0, 1.0, 0.7), -math.pi / 2, drawers=3)
col_box('quarto_dresser', (61.5, 0.5, 6.5), (0.7, 1.0, 2.0))
P = Piece('quarto_mirror', (61.78, 1.0, 6.5), -math.pi / 2)  # o espelho da penteadeira, trincado
P.box((0, .7, 0), (.9, 1.1, .02), M['glass'])
for s in (-1, 1):
    P.box((s * .48, .68, .01), (.1, 1.24, .06), M['wood'], .02)
P.box((0, .1, .01), (1.0, .1, .06), M['wood'], .02)
P.slab((0, 1.24, .01), crest(1.06, .05, .34), .06, M['wood'])
for k, a in enumerate((.4, 1.1, -.5, -1.2, 2.2)):
    P.box((.1 + math.sin(a) * .2, .85 - math.cos(a) * .2, .014), (.008, .44, .006), M['black'], roll=a)
for k in range(4):
    P.lathe((-.6 + k * .1, .03, .2), [(0, .03), (.05, .035), (.08, .012), (.12, .015)], M['silver' if k % 2 else 'glass'], 8)
P.emit()
for s in (-1, 1):
    cabinet(f'quarto_nightstand{s}', (BX + s * 1.75, 0, BZ - 0.9), (0.55, 0.6, 0.5), drawers=2)
    col_box(f'quarto_nightstand{s}', (BX + s * 1.75, 0.3, BZ - 0.9), (0.55, 0.6, 0.5))
    candle(f'quarto_ns_candle{s}', (BX + s * 1.75, 0.61, BZ - 0.9))
armchair('quarto_arm', (40.4, 0, 7.6), math.pi * 0.75)
table('quarto_table', (42.0, 0, 8.6), (0.8, 0.8), round_=True, h=0.7)
candle('quarto_t_candle', (42.0, 0.71, 8.6))
chandelier('FLICKER_quarto_chand1', (45, 2.5, 0))
chandelier('FLICKER_quarto_chand2', (55, 2.5, 0))
sconce('quarto_sconce1', (38.12, 1.9, 6.0), math.pi / 2)
sconce('quarto_sconce2', (61.88, 1.9, -7.5), -math.pi / 2)
frame('quarto_portrait', (38.12, 1.9, 2.5), (1.0, 1.3), math.pi / 2)
# o que enche as bordas do quarto (o meio fica livre para a luta): o biombo, a mala, o divã coberto pelo lençol e a penteadeira
P = Piece('quarto_biombo', (43.6, 0, 9.3), math.pi)
for k in range(4):
    a = .45 if k % 2 else -.45
    P.box((-.96 + k * .64, .98, 0), (.62, 1.7, .025), M['carpetg'], turn=a)
    for s in (-1, 1):
        P.box((-.96 + k * .64 + s * .3 * math.cos(a), .98, -s * .3 * math.sin(a)), (.05, 1.9, .045), M['woodv'], .01, turn=a)
    for y in (.14, 1.84):
        P.box((-.96 + k * .64, y, 0), (.6, .06, .04), M['wood'], .01, turn=a)
P.emit()
col_box('quarto_biombo', (43.6, .9, 9.3), (2.6, 1.9, .6))
P = Piece('quarto_bau', (50, 0, -6.75))  # o baú aos pés da cama
P.box((0, .26, 0), (1.3, .44, .5), M['woodv'], .02)
P.lathe((-.66, .46, 0), [(0, .25), (.02, .27), (1.3, .27), (1.32, .25)], M['woodv'], 14, axis='x')
for x in (-.45, .45):
    P.lathe((x - .04, .46, 0), [(0, .276), (.08, .276)], M['iron'], 14, axis='x')
    P.box((x, .26, .255), (.08, .44, .015), M['iron'])
P.box((0, .46, .27), (.14, .14, .03), M['brass'], .012)
P.emit()
col_box('quarto_bau', (50, .35, -6.75), (1.35, .7, .55))
P = Piece('quarto_diva', (56.2, 0, 9.2), math.pi)  # o divã debaixo do lençol: quem o cobriu nunca voltou
P.box((0, .3, 0), (2.0, .4, .8), M['dust'], .1)
P.cushion((0, .5, 0), (1.95, .2, .78), M['dust'], .04)
P.cushion((-.82, .82, 0), (.4, .6, .74), M['dust'], .06)
P.drape((0, .5, .42), 2.0, .48, M['dust'], 7, .035)
P.drape((0, .5, -.42), 2.0, .48, M['dust'], 7, .035)
P.emit()
col_box('quarto_diva', (56.2, .5, 9.2), (2.1, 1.0, .95))
# os arranhões que saem dos armários e a tábua solta (PROPOSTA: por onde ele passa)
P = Piece('quarto_marcas', (0, 0, 0))
for cx_, cz_, ang in ((44, -9.2, 0), (56, -9.2, .1), (39.8, -6, 1.5), (60.2, 6, 1.6)):
    for k in range(4):
        q = (k - 1.5) * .11
        P.box((cx_ + q * math.cos(ang), .004, cz_ + q * math.sin(ang)), (.018, .004, 1.1 - abs(k - 1.5) * .2), M['black'], turn=ang + .12)
P.emit()

# =============================================================== CORREDOR DE SAÍDA (x 62…76): a passagem escura
corridor('corrD', 62, 76, 1.5)
wall('corrD_end', 76.1, 76.1, -1.6, 1.6)
box('corrD_endglow', (75.95, 1.4, 0), (0.04, 2.4, 1.6), M['moon'])  # a luz lá no fim
for k, x in enumerate((66, 71)):
    sconce(f'corrD_sconce{k}', (x, 1.9, -1.57), 0.0)


# =============================================================== AS SALAS SOLTAS (rodada 3, pedido do dono, 2026-11-05)
# Os caminhos se ramificam (porta à esquerda, à frente, à direita e a escada do hall): cada sala é um MÓDULO e o jogo
# leva o jogador de uma para a outra (a tela escurece). Estas ficam numa faixa à parte (z 34…46), fechadas por paredes
# lisas; as portas são do jogo. O 2º andar (Quarto Infantil e Quarto dos Olhos de Gatos) é o destino da escada do hall.
def closed_room(name, x0, x1, z0, z1, floor='floor', wmat=None):
    box(f'FLOOR_{name}', ((x0 + x1) / 2, -0.05, (z0 + z1) / 2), (x1 - x0, 0.1, z1 - z0), M[floor])
    wall(f'{name}_back', x0 - T / 2, x1 + T / 2, z0 - T / 2, z0 - T / 2, wmat, 1)
    wall(f'{name}_front', x0 - T / 2, x1 + T / 2, z1 + T / 2, z1 + T / 2, wmat, -1)
    wall(f'{name}_L', x0 - T / 2, x0 - T / 2, z0, z1, wmat, 1)
    wall(f'{name}_R', x1 + T / 2, x1 + T / 2, z0, z1, wmat, -1)


# ---- SALA DE JANTAR (x 0…14, z 34…46) — PROPOSTA: a mesa posta para ninguém
closed_room('jantar', 0, 14, 34, 46, wmat=M['wall_jantar'])
rug('jantar_rug', 7, 40, 9, 4.6)
P = Piece('jantar_table', (7, 0, 40))  # a mesa comprida: a toalha manchada, o caminho de mesa e os pés torneados
P.box((0, .76, 0), (6.4, .07, 1.6), M['wood'], .02)
P.box((0, .68, 0), (6.0, .1, 1.3), M['wood'], .01)
for x in (-2.8, 0, 2.8):
    for s in (-1, 1):
        P.lathe((x, 0, s * .52), turned(.7, .075), M['woodv'], 9)
P.box((0, .8, 0), (5.9, .012, 1.0), M['linen'])
P.box((0, .808, 0), (6.44, .012, .34), M['velvet'])
P.emit()
col_box('jantar_table', (7, 0.4, 40), (6.5, 0.8, 1.7))
for k in range(5):
    x = 4.6 + k * 1.2
    chair(f'jantar_chairN{k}', (x, 0, 38.75), 0.0)
    if k != 2:
        chair(f'jantar_chairS{k}', (x, 0, 41.25), math.pi)
fallen_chair('jantar_fallen_chair', (7.0, 0, 42.3), 1.1)
P = Piece('jantar_louca', (7, .82, 40))  # a mesa posta para dez, um jantar que esfriou: pratos, talheres, taças e o assado
for k in range(5):
    for s in (-1, 1):
        x, z = -2.4 + k * 1.2, s * .56
        P.lathe((x, 0, z), [(0, .1), (.008, .15), (.02, .17), (.014, .13), (.01, .02)], M['porcelain'], 14)
        P.box((x + .22, .004, z), (.018, .006, .2), M['silver'])
        P.box((x - .22, .004, z), (.024, .006, .2), M['silver'])
        P.lathe((x + .24, 0, z - s * .2), [(0, .04), (.006, .04), (.012, .008), (.09, .008), (.12, .035), (.19, .04)], M['glass'], 8)
P.lathe((0, 0, 0), [(0, .1), (.02, .12), (.03, .32), (.045, .34), (.04, .3)], M['silver'], 18)
P.lathe((0, .04, 0), [(0, .24), (.06, .25), (.14, .2), (.2, .1), (.23, .02)], M['silver'], 16)
P.lathe((0, .27, 0), [(0, .012), (.03, .03), (.05, .01)], M['silver'], 8)
P.emit()
for k, x in enumerate((5.2, 8.8)):
    P = Piece(f'jantar_candelabra{k}', (x, .82, 40))
    P.lathe((0, 0, 0), [(0, .09), (.015, .09), (.03, .03), (.1, .035), (.14, .015), (.26, .022), (.34, .04)], M['silver'], 10)
    for s in (-1, 1):
        for t in range(3):
            P.box((s * (.04 + t * .045), .27 - .03 * math.sin(t / 2 * math.pi) + t * .02, 0), (.06, .018, .02), M['silver'], .005)
    P.emit()
    fl = []
    for j in (-1, 0, 1):
        candle(f'jantar_cand{k}{j}', (x + j * 0.14, 1.12 + (0 if j else .05), 40), flames=fl)
    join_objs(fl, f'FLICKER_jantar_candelabra{k}')
cabinet('jantar_sideboard', (7, 0, 34.4), (3.2, 1.0, 0.6), doors=4)
col_box('jantar_sideboard', (7, 0.5, 34.4), (3.2, 1.0, 0.6))
frame('jantar_portrait', (7, 2.2, 34.12), (1.4, 0.9))
frame('jantar_portrait2', (13.88, 1.9, 37.5), (0.7, 0.9), -math.pi / 2)
wardrobe('jantar_wardrobe', (0.45, 0, 44.6), math.pi / 2, w=1.2, d=0.6, ajar=0.3)
chandelier('FLICKER_jantar_chand1', (4.8, 2.4, 40))
chandelier('FLICKER_jantar_chand2', (9.2, 2.4, 40))
sconce('jantar_sconce1', (0.12, 1.9, 37.0), math.pi / 2)
sconce('jantar_sconce2', (13.88, 1.9, 43.0), -math.pi / 2)
# a cristaleira com a louça (parede da frente)
P = Piece('jantar_china', (4.0, 0, 45.62), math.pi)  # a cristaleira
P.box((0, 1.1, -.24), (2.0, 2.2, .05), M['woodv'])
for s in (-1, 1):
    P.box((s * .97, 1.1, 0), (.07, 2.2, .52), M['woodv'], .01)
    panel_door(P, (s * .47, .4, .25), .9, .62, M['woodv'], M['wood'], n=1)
P.box((0, .74, .01), (2.04, .05, .58), M['wood'], .015)
P.box((0, .05, .01), (2.04, .1, .56), M['wood'], .015)
P.box((0, 2.22, .01), (2.14, .1, .62), M['wood'], .025)
P.slab((0, 2.25, .2), crest(1.7, .03, .26, 14), .05, M['wood'])
for r in range(3):
    P.box((0, .8 + r * .46, 0), (1.88, .025, .44), M['wood'])
    for k in range(5):
        P.lathe((-.72 + k * .36, .97 + r * .46, -.12), [(0, .13), (.012, .14), (.02, .1)], M['porcelain'], 12, axis='z')
        if (k + r) % 2:
            P.lathe((-.6 + k * .3, .815 + r * .46, .1), [(0, .03), (.05, .05), (.07, .045)], M['porcelain'], 8)
for x in (-.93, -.02, .02, .93):
    P.box((x, 1.47, .25), (.045, 1.4, .03), M['wood'], .008)
P.emit()
col_box('jantar_china', (4.0, 1.1, 45.62), (2.0, 2.2, 0.6))
# a lareira apagada, fria, com cinza (parede lateral)
fireplace('jantar_fireplace', (14.0, 0, 37.0), 2.0, -math.pi / 2, lit=False)
col_box('jantar_fireplace', (13.6, 0.75, 37.0), (0.8, 1.5, 2.2))
candle('jantar_mantel_c', (13.6, 1.6, 36.3))
# a taça caída e o vinho no chão, perto da cadeira derrubada
cyl('jantar_spill', (7.6, 0.004, 42.9), 0.5, 0.008, M['wine'], seg=16)
cyl('jantar_glass_fallen', (7.3, 0.05, 42.6), 0.04, 0.16, M['glass'], seg=8, rot_z=math.pi / 2)
# o espelho rachado sobre o aparador
P = Piece('jantar_mirror', (3.0, 1.9, 34.13))
P.box((0, 0, 0), (.9, 1.1, .02), M['glass'])
for s in (-1, 1):
    P.box((s * .48, 0, .01), (.1, 1.26, .06), M['brass'], .02)
    P.box((0, s * .58, .01), (.94, .1, .06), M['brass'], .02)
P.slab((0, .62, .01), crest(.9, .02, .24), .05, M['brass'])
for a in (.5, -.7, 1.3, -1.6, 2.6):
    P.box((-.05 + math.sin(a) * .22, .1 - math.cos(a) * .22, .014), (.01, .46, .006), M['black'], roll=a)
P.emit()
for k in range(3):
    candle(f'jantar_side_c{k}', (6.2 + k * 0.8, 1.01, 34.4))

# ---- 2º ANDAR: QUARTO INFANTIL (x 20…32, z 34…44) — o quarto das crianças da casa (wiki: os cômodos de cima)
closed_room('infantil', 20, 32, 34, 44, floor='boards', wmat=M['wall_inf'])
rug('infantil_rug', 26, 39, 5, 4, M['carpetg'])
for k, x in enumerate((22.4, 29.6)):  # duas camas pequenas
    small_bed(f'infantil_bed{k}', x, 35.2, 1.1, 1.9, M['velvet'], bare=False)
    col_box(f'infantil_bed{k}', (x, 0.4, 35.2), (1.2, 0.8, 2.0))
# o cavalinho de balanço, o baú de brinquedos, os blocos e a bola
P = Piece('infantil_horse', (25.0, 0, 41.8), .15)  # o cavalinho de balanço: corpo, pescoço, crina, sela e os balancins
P.lathe((-.34, .64, 0), [(0, .06), (.06, .13), (.2, .15), (.42, .14), (.6, .15), (.68, .08)], M['woodlt'], 10, axis='x')
P.box((.36, .86, 0), (.16, .44, .13), M['woodlt'], .04, roll=-.5)
P.box((.54, 1.04, 0), (.3, .15, .12), M['woodlt'], .04, roll=-.35)
for s in (-1, 1):
    P.box((.42, 1.15, s * .04), (.05, .1, .03), M['woodlt'], .01, roll=-.2)
    P.box((.52, 1.07, s * .062), (.03, .03, .01), M['black'])
    for k in range(7):
        t = k / 6 - .5
        P.box((t * 1.15, .06 + t * t * .5, s * .17), (.21, .06, .05), M['wood'], .012, roll=t * .95)
    for x, r in ((-.26, .16), (.3, -.16)):
        P.box((x - r * .25, .34, s * .15), (.06, .54, .055), M['woodlt'], .012, roll=-r)
for k in range(6):
    P.box((.24 + k * .045, .84 + k * .07, 0), (.1, .1, .03), M['velvet'], .01, roll=-.6)
P.box((-.02, .79, 0), (.3, .05, .3), M['velvet'], .02)
P.box((-.42, .62, 0), (.05, .4, .05), M['velvet'], .02, roll=-.3)
P.emit()
col_cyl('infantil_horse', (25.0, 0, 41.8), 0.5, 1.0)
cabinet('infantil_toychest', (31.4, 0, 42.6), (1.1, 0.6, 0.6), -math.pi / 2, doors=2)
col_box('infantil_toychest', (31.4, 0.3, 42.6), (0.6, 0.6, 1.1))
for k in range(7):
    box(f'infantil_block{k}', (27.2 + random.uniform(-0.8, 0.8), 0.07, 40.6 + random.uniform(-0.6, 0.6)), (0.14, 0.14, 0.14), M['velvet' if k % 3 == 0 else 'velvet2' if k % 3 == 1 else 'woodlt'], rot_y=random.uniform(0, TAU))
sphere('infantil_ball', (23.6, 0.16, 39.8), (0.16, 0.16, 0.16), M['velvet'], seg=12, rings=8)
wardrobe('infantil_wardrobe', (20.45, 0, 42.2), math.pi / 2, w=1.1, d=0.55, ajar=0.35)
window_piece('infantil_window', 26, 1.95, 34.06, 1.3, 1.5)
frame('infantil_drawing', (31.88, 1.6, 37.0), (0.5, 0.4), -math.pi / 2, mat=M['linen'])
sconce('infantil_sconce', (31.88, 1.9, 40.0), -math.pi / 2)
candle('infantil_floorcandle', (24.0, 0.0, 38.0))
rug('infantil_rug2', 29.7, 37.9, 2.2, 1.4)
# o berço vazio (a grade de varetas)
box('infantil_crib_base', (30.8, 0.45, 40.6), (0.9, 0.08, 1.4), M['woodlt'])
for k in range(8):
    for sx in (-1, 1):
        cyl(f'infantil_crib_bar{k}{sx}', (30.8 + sx * 0.43, 0.45, 40.0 + k * 0.17), 0.015, 0.5, M['woodlt'], seg=6)
box('infantil_crib_rail', (30.8, 0.97, 40.6), (0.92, 0.04, 1.42), M['woodlt'])
col_box('infantil_crib', (30.8, 0.5, 40.6), (1.0, 1.0, 1.5))
# a estante com as bonecas olhando para a porta
box('infantil_shelf', (20.35, 1.2, 37.0), (0.4, 2.0, 1.5), M['wood'])
col_box('infantil_shelf', (20.35, 1.0, 37.0), (0.45, 2.0, 1.5))
for r in range(3):
    box(f'infantil_shelf_board{r}', (20.5, 0.55 + r * 0.6, 37.0), (0.36, 0.03, 1.45), M['woodlt'])
    for k in range(3):
        z = 36.5 + k * 0.5
        y = 0.57 + r * 0.6
        box(f'infantil_doll_body{r}{k}', (20.55, y + 0.12, z), (0.12, 0.2, 0.14), M['velvet' if (r + k) % 2 else 'cloth'])
        sphere(f'infantil_doll_head{r}{k}', (20.55, y + 0.3, z), (0.08, 0.08, 0.08), M['doll'], seg=10, rings=8)
        sphere(f'infantil_doll_eye{r}{k}a', (20.62, y + 0.31, z - 0.025), (0.012, 0.012, 0.012), M['black'], seg=6, rings=4)
        sphere(f'infantil_doll_eye{r}{k}b', (20.62, y + 0.31, z + 0.025), (0.012, 0.012, 0.012), M['black'], seg=6, rings=4)
# a mesinha de chá posta para as bonecas
table('infantil_teatable', (27.4, 0, 37.6), (0.8, 0.8), round_=True, h=0.45)
for k in range(4):
    a = k / 4 * TAU
    cyl(f'infantil_cup{k}', (27.4 + math.cos(a) * 0.25, 0.46, 37.6 + math.sin(a) * 0.25), 0.04, 0.05, M['porcelain'], seg=10)
    box(f'infantil_stool{k}', (27.4 + math.cos(a) * 0.75, 0.15, 37.6 + math.sin(a) * 0.75), (0.25, 0.3, 0.25), M['woodlt'])
# o móbile pendurado sobre o berço
cyl('infantil_mobile_string', (30.8, 2.0, 40.6), 0.005, 1.2, M['iron'], seg=4)
for k in range(5):
    a = k / 5 * TAU
    sphere(f'infantil_mobile{k}', (30.8 + math.cos(a) * 0.3, 1.95, 40.6 + math.sin(a) * 0.3), (0.06, 0.06, 0.06), M['velvet2' if k % 2 else 'eye'], seg=8, rings=6)
# os desenhos de criança presos na parede (um deles: muitos olhos)
for k, z in enumerate((41.2, 42.2, 43.0)):
    frame(f'infantil_drawing{k + 2}', (31.88, 1.4 + (k % 2) * 0.25, z), (0.4, 0.32), -math.pi / 2, mat=M['linen'])
for k in range(6):
    sphere(f'infantil_drawn_eye{k}', (31.85, 1.36 + (k % 3) * 0.08, 41.05 + (k // 3) * 0.12 + (k % 3) * 0.06), (0.012, 0.012, 0.012), M['eye'], seg=6, rings=4)

# ---- 2º ANDAR: QUARTO DOS OLHOS DE GATOS (x 38…48, z 35…43) — a porta emperrada no fundo, cheia de olhos (a fresta é do
# jogo: pve/espreitador.js PeekingCrack)
closed_room('olhos', 38, 48, 35, 43, wmat=M['wall_olhos'])
small_bed('olhos_bed', 46.7, 41.6, 1.6, 2.0, M['velvet2'], -math.pi / 2)
col_box('olhos_bed', (46.6, 0.4, 41.6), (2.1, 0.8, 1.7))
cabinet('olhos_dresser', (39.0, 0, 41.8), (1.4, 0.9, 0.6), math.pi / 2, drawers=3)
col_box('olhos_dresser', (39.0, 0.45, 41.8), (0.6, 0.9, 1.4))
candle('olhos_dresser_candle', (39.0, 0.9, 41.6))
for k in range(9):  # os arranhões nas paredes
    box(f'olhos_scratch{k}', (39.0 + k * 1.05, 1.0 + random.uniform(0, 1.2), 35.02), (0.03, random.uniform(0.4, 0.9), 0.01), M['black'], rot_z=random.uniform(-0.3, 0.3))
for k in range(4):  # os retratos de gatos, tortos
    frame(f'olhos_cat{k}', (39.6 + k * 2.6, 2.3, 42.88), (0.45, 0.55), math.pi)
for k in range(14):  # olhinhos amarelos no escuro dos cantos
    sphere(f'olhos_eye{k}', (38.15 if k % 2 else 47.85, 0.3 + random.uniform(0, 2.4), 36 + random.uniform(0, 6)), (0.025, 0.02, 0.025), M['eye'], seg=6, rings=4)
window_piece('olhos_window', 47.94, 1.95, 37.6, 1.1, 1.3, -math.pi / 2)
rug('olhos_rug', 43, 39, 4.5, 3.2)
# os gatos pretos (estatuetas) com os olhos acesos, em cima dos móveis e no chão
CATS = ((39.0, .92, 42.2, 1.3, 1), (46.0, .6, 41.5, -2.2, 0), (42.0, 0, 41.8, 2.8, 1), (47.0, 0, 39.9, -1.9, 1), (38.9, 0, 36.2, .9, 1), (40.7, 0, 42.3, 2.6, 0),
        (45.3, 0, 42.3, -2.7, 1), (38.75, 1.75, 38.1, 1.57, 1), (38.75, 1.4, 37.2, 1.57, 0), (47.1, .0, 36.0, -.8, 1), (43.2, .47, 38.0, .3, 0))
for k, (x, y, z, ry, sit) in enumerate(CATS):  # onze gatos pretos, todos olhando para o meio do quarto
    P = Piece(f'olhos_cat{k}b', (x, y, z), ry)
    if sit:  # sentado: o corpo em pera, o peito, as patas da frente e o rabo em volta
        P.lathe((0, 0, -.03), [(0, .1), (.04, .125), (.12, .12), (.22, .085), (.3, .055)], M['cat'], 10)
        for s in (-1, 1):
            P.box((s * .035, .1, .075), (.032, .2, .035), M['cat'], .01, tilt=-.1)
            P.box((s * .035, .015, .1), (.036, .03, .06), M['cat'], .01)
        for t in range(6):
            P.box((.1 * math.cos(t * .42 - .6) + .02, .018, -.05 + .13 * math.sin(t * .42 - .6) + t * .012), (.05, .032, .032), M['cat'], .01, turn=-(t * .42 - .6) + 1.57)
        hy, hz = .36, .02
    else:  # deitado como um pão
        P.lathe((0, .08, -.17), [(0, .05), (.05, .09), (.2, .095), (.3, .07)], M['cat'], 10, axis='z')
        P.box((.09, .02, .0), (.035, .035, .3), M['cat'], .012, turn=.15)
        hy, hz = .16, .17
    P.lathe((0, hy, hz - .055), [(0, .045), (.03, .07), (.07, .068), (.1, .04), (.115, .02)], M['cat'], 10, axis='z')
    for s in (-1, 1):
        P.slab((s * .042, hy + .045, hz), [(-.026, 0), (.026, 0), (s * .008, .065)], .016, M['cat'])
        P.lathe((s * .027, hy + .012, hz + .042), [(0, .015), (.006, .012)], M['eye'], 8, axis='z')
        P.box((s * .027, hy + .012, hz + .049), (.004, .022, .003), M['black'])
    P.emit()
P = Piece('olhos_prateleiras', (38.6, 0, 37.65), math.pi / 2)  # as prateleiras onde eles sobem
for x, y in ((-.45, 1.72), (.45, 1.37)):
    P.box((x, y, -.36), (.7, .04, .3), M['wood'], .012)
    for s in (-1, 1):
        P.slab((x + s * .26, y - .2, -.42), [(-.015, 0), (.015, 0), (.015, .18), (-.015, .18)], .2, M['wood'])
P.emit()
P = Piece('olhos_tigelas', (44.4, 0, 42.2))  # as tigelas de leite azedo, uma para cada
for k in range(6):
    P.lathe((-.9 + k * .3, 0, (k % 2) * .16), [(0, .05), (.03, .09), (.045, .095), (.035, .075), (.02, .03)], M['porcelain'], 10)
P.emit()
# a cadeira de balanço virada para a porta emperrada
P = Piece('olhos_rocker', (43.2, 0, 38.0), math.pi + .3)
P.box((0, .42, 0), (.54, .05, .5), M['wood'], .015)
P.slab((0, 1.16, -.33), crest(.56, .05, .16), .035, M['wood'])
for k in range(6):
    P.lathe((-.21 + k * .084, .44, -.24 - .0), [(0, .012), (.36, .016), (.74, .01)], M['woodv'], 6)
for s in (-1, 1):
    P.box((s * .27, .8, -.26), (.04, .8, .04), M['woodv'], .01, tilt=.1)
    P.box((s * .28, .64, -.02), (.05, .03, .5), M['wood'], .01)
    P.lathe((s * .27, .44, .2), [(0, .018), (.1, .026), (.2, .016)], M['woodv'], 7)
    for z in (-.2, .2):
        P.lathe((s * .25, .06, z), [(0, .018), (.18, .026), (.36, .018)], M['woodv'], 7)
    for k in range(7):
        t = k / 6 - .5
        P.box((s * .25, .04 + t * t * .42, t * .95), (.04, .045, .18), M['wood'], .01, tilt=-t * .8)
P.emit()
col_cyl('olhos_rocker', (43.2, 0, 38.0), 0.4, 1.0)
# as almofadas e os novelos
for k in range(4):
    box(f'olhos_cushion{k}', (40.4 + k * 0.5, 0.08, 39.9 + (k % 2) * 0.3), (0.45, 0.14, 0.45), M['velvet2' if k % 2 else 'velvet'], rot_y=random.uniform(0, 1))
for k in range(3):
    sphere(f'olhos_yarn{k}', (44.5 + k * 0.4, 0.07, 40.6), (0.07, 0.07, 0.07), M['linen'], seg=8, rings=6)
# mais arranhões em volta da porta emperrada (a fresta é do jogo, em x 45.2)
for k in range(10):
    box(f'olhos_scratch_door{k}', (44.2 + k * 0.22, 0.6 + random.uniform(0, 1.6), 35.025), (0.025, random.uniform(0.3, 0.7), 0.01), M['black'], rot_z=random.uniform(-0.4, 0.4))

# cada cômodo com as suas malhas: a câmera descarta os outros
def comodo(o):
    b = [o.matrix_world @ Vector(c) for c in o.bound_box]
    x, z = sum(v.x for v in b) / 8, -sum(v.y for v in b) / 8
    if z > 25:
        return 'jantar' if x < 17 else 'infantil' if x < 35 else 'olhos'
    return next(n for lim, n in ((-10, 'hall'), (-6, 'corrA'), (6, 'sala'), (16, 'corrB'), (30, 'biblio'), (38, 'corrC'), (62, 'quarto'), (999, 'corrD')) if x < lim)


finalize(OUT, cell=comodo)
