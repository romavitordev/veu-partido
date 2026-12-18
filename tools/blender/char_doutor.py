"""
O DOUTOR de Santo Berço (Luzidio, ~50 anos; o pai do Ajudante) — public/models/doutor.glb
1ª versão (dono, 2026-12-18: "Doutor precisa de modelo"). Referências (wiki, galeria de O Doutor), vistas lado a lado:
 - "Doutor em O Segredo na Floresta - Pt.2" (a graphic novel, o visual do resto da vila): o manto verde-musgo até os pés,
   aberto embaixo e mostrando a roupa marrom; a gola-cachecol verde-escura de gola alta caída em U; o cinto largo preto
   de fivela grande com a ponta solta; óculos pequenos; cabelo curto escuro com entradas; orelhas pontudas.
 - Miniatura do Doutor em O Segredo na Floresta: as mechas bagunçadas, os arcos pretos no rosto, as luvas e as botas.
Texto da wiki: pele acinzentada, olhos pretos, dois arcos de baixo dos olhos e a faixa no queixo (textures.js
face_doutor), luvas escuras, botas pretas e, na Pt.2, a BOLSA TRANSVERSAL com os cristais verdes.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector
from sculpt_lib import rod, shell_grid, hug, ridge, n3, cloth_pass, outward

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'doutor.glb'
random.seed(909)
b = Builder(width=0.95, bulk=0.9, height=1.0)  # alto e empertigado (a arte da Pt.2)
sk = b.sk
H = sk.h
hz = sk['hips'].z
D2R = math.pi / 180

skin = material('skin_doutor', '#9aa0a0', 0.85)
robe = material('robe_doutor', '#59653a', 0.92)          # o verde-musgo da Pt.2
cowl = material('cowl_doutor', '#36422b', 0.92)          # a gola-cachecol, mais escura
under = material('under_doutor', '#5a3a2c', 0.9)         # a roupa marrom por baixo
belt_m = material('belt_doutor', '#26261e', 0.6)
iron = material('iron_doutor', '#a8aca8', 0.35, metal=0.8)
glove = material('glove_doutor', '#2a2420', 0.7)
boot = material('boot_doutor', '#1c1a1a', 0.6)
bag = material('bag_doutor', '#5c4030', 0.8)
bag_dk = material('bag_doutor_dk', '#38251a', 0.8)
frame = material('fine_glasses_doutor', '#6e7474', 0.35, metal=0.4)  # 'fine_': sem contorno no jogo (o traço fechava a lente)
crystal = material('crystal_verde', '#1a8a3a', 0.2, emission='#2fd862', strength=0.8)
hair = material('hair_doutor', '#241f1c', 0.6)

M = {'skin': skin, 'face': material('face_doutor', '#ffffff', 0.85), 'torso': under, 'arm': robe, 'hand': glove, 'legs': under, 'feet': boot}
TP = [(-0.11, 0.15), (0.0, 0.148), (0.17, 0.132), (0.36, 0.17), (0.47, 0.182), (0.57, 0.11), (0.63, 0.064)]
hc = b.body(M, TP, arm_r=(0.06, 0.05, 0.04), leg_r=(0.08, 0.062, 0.05), head_r=(0.126, 0.142, 0.162))
head = next(o for o in b.parts if o.name == 'head')
WT = lambda p: auto_weights(sk, p, 'torso')


def WC(p):
    """o capuz deitado no ombro: perto do braço ele acompanha um pouco o braço (senão a manga atravessa o pano ao andar)"""
    w = dict(WT(p))
    k = smoothstep(0.15 * H, 0.27 * H, abs(p[0])) * 0.55
    for q in w:
        w[q] *= 1 - k
    w['sL' if p[0] > 0 else 'sR'] = k
    return w


def WR(p):
    """o manto até os pés: quase todo no quadril, a barra vai um pouco com as pernas"""
    k = smoothstep(hz, sk['kL'].z, p[2]) * 0.45
    sl = smoothstep(-0.1 * H, 0.1 * H, p[0])
    return {'hips': 1 - k, 'lL': k * sl, 'lR': k * (1 - sl)}


def lerp_keys(x, keys):
    for (x0, v0), (x1, v1) in zip(keys, keys[1:]):
        if x <= x1:
            k = max(0.0, min(1.0, (x - x0) / (x1 - x0)))
            k = k * k * (3 - 2 * k)
            return tuple(a + (c - a) * k for a, c in zip(v0, v1)) if isinstance(v0, tuple) else v0 + (v1 - v0) * k
    return keys[-1][1]


# ---------------------------------------------------------------- O MANTO: justo no cinto, fofo por cima dele
up = [(hz + 0.0, 0.16 * H, 0.124 * H), (hz + 0.06 * H, 0.15 * H, 0.118 * H), (hz + 0.12 * H, 0.166 * H, 0.132 * H), (hz + 0.2 * H, 0.164 * H, 0.13 * H),
      (hz + 0.36 * H, 0.186 * H, 0.136 * H), (hz + 0.47 * H, 0.194 * H, 0.138 * H), (hz + 0.56 * H, 0.16 * H, 0.118 * H), (hz + 0.61 * H, 0.1 * H, 0.09 * H)]
tun = b.add('robe_top', tube([(0, 0, z, rx, ry) for z, rx, ry in up], 32), robe, region='torso')
zf = sk['footL'].z + 0.03 * H


def robe_rows(n, seg, gap_of, r0, r1, drop_end, amp, phase):
    """a saia comprida: pregas fundas que nascem no cinto; gap_of(t) = meia abertura da frente (rad)"""
    rs = []
    for i in range(n):
        t = i / (n - 1)
        g_ = gap_of(t)
        row = []
        for j in range(seg + 1):
            a = -0.16 + g_ + (TAU - 2 * g_) * j / seg  # a fenda um pouco para a direita dele (a arte)
            aw = a + 0.3 * math.sin(a * 2 + phase) + 0.2 * math.sin(a * 3 - phase)
            fold = ridge(aw * 7 + phase, 2) * 1.6 - 0.7 + math.sin(a * 11 + 2 * phase) * 0.25
            k = t ** 0.85
            rx = (r0[0] + (r1[0] - r0[0]) * k + fold * 0.014 * min(1, t * 2.5)) * H
            ry = (r0[1] + (r1[1] - r0[1]) * k + fold * 0.014 * min(1, t * 2.5)) * H
            z = hz + 0.035 * H + (drop_end - hz - 0.035 * H) * t + amp * math.sin(a * 5 + phase) * t * H
            row.append(Vector((math.sin(a) * rx, -math.cos(a) * ry, z)))
        rs.append(row)
    return rs


b.add('robe_skirt', shell_grid(robe_rows(20, 120, lambda t: 0.02 + 0.5 * max(0, t - 0.1) ** 1.3, (0.155, 0.12), (0.225, 0.185), zf, 0.006, 0.7), 0.009 * H), robe, region='skirt', subdiv=0, weight_fn=WR)
b.add('under_skirt', shell_grid(robe_rows(14, 80, lambda t: 0.0, (0.145, 0.11), (0.185, 0.15), zf + 0.05 * H, 0.0, 2.1), 0.006 * H), under, region='skirt', subdiv=0, weight_fn=WR)
# as MANGAS compridas, folgadas e abrindo até o punho
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    path = [Vector((sx * 0.09 * H, 0.0, s.z - 0.03 * H)), Vector((s.x - sx * 0.025 * H, 0, s.z - 0.008 * H)), s.lerp(e, 0.15), s.lerp(e, 0.6), e, e.lerp(h, 0.45), e.lerp(h, 0.86)]
    b.add('robe_sleeve' + side, rod(path, [0.062 * H, 0.078 * H, 0.077 * H, 0.068 * H, 0.07 * H, 0.07 * H, 0.078 * H], 20), robe, region='arm' + side)
    b.add('robe_cap' + side, ellipsoid((s.x - sx * 0.012 * H, s.y, s.z - 0.026 * H), (0.08 * H, 0.084 * H, 0.072 * H), 20, 12), robe, region='arm' + side, subdiv=0)
    b.add('robe_cuff' + side, rod([e.lerp(h, 0.82), e.lerp(h, 0.9)], [0.0795 * H, 0.081 * H], 20), cowl, region='e' + side, subdiv=0)
    f = sk['foot' + side]
    b.add('bootsole' + side, sole_part((f.x, f.y - 0.05, f.z - 0.022), (0.1 * H, 0.25 * H, 0.024)), belt_m, region='k' + side, subdiv=0)
bpy.context.view_layer.update()
seam = hug(tun, [Vector((-0.02 * H, -0.2 * H, hz + z * H)) for z in (0.42, 0.34, 0.26, 0.18, 0.1)], 0.002 * H)
b.add('robe_seam', rod(seam, 0.0035 * H, 4), cowl, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- O CAPUZ-CACHECOL: uma peça só, em voltas. Colarinho alto
# em volta do pescoço (mais alto atrás), um rolo no meio e a aba que cai nos ombros e em U no peito, com dobras em diagonal
PROF = [(0.0, (0.66, 0.085, 0.09)), (0.1, (0.73, 0.1, 0.108)), (0.2, (0.752, 0.122, 0.13)), (0.34, (0.69, 0.152, 0.152)),
        (0.46, (0.645, 0.15, 0.146)), (0.58, (0.62, 0.188, 0.168)), (0.74, (0.588, 0.262, 0.184)), (1.0, (0.505, 0.312, 0.185))]
NC, NR = 84, 34
rows = []
for i in range(NR + 1):
    v = i / NR
    z0, rx0, ry0 = lerp_keys(v, PROF)
    row = []
    for j in range(NC + 1):
        a = j / NC * TAU + math.pi  # 0 = frente; a emenda da volta fica nas costas
        fr = max(0.0, math.cos(a)) ** 1.5
        bk = max(0.0, -math.cos(a))
        z = z0 - fr * (0.03 * (1 - v) + 0.115 * max(0, v - 0.45) / 0.55) - bk * 0.03 * v + bk * 0.02 * (1 - v)
        z += (0.098 - 0.036 * max(0.0, v - 0.74) / 0.26) * math.sin(a) ** 2 * max(0.0, min(1.0, (v - 0.44) / 0.2))  # de lado ele deita por cima do ombro
        # as voltas do pano: rugas que descem na diagonal, uma para cada lado, mais fundas no meio
        w1 = math.sin(v * 15 + math.sin(a - 0.5) * 2.6 + n3((math.sin(a), math.cos(a), v * 2), 1.6) * 1.4)
        w2 = math.sin(a * 5 + v * 7 + 1.2)
        amp = math.sin(min(1.0, v * 1.15) * math.pi) ** 0.6 if v < 0.87 else 0.35
        off = (w1 * 0.02 + w2 * 0.009) * amp
        # a barra cai em pontas moles
        z += 0.012 * math.sin(a * 6 + 0.7) * max(0, v - 0.8) / 0.2
        row.append(Vector((math.sin(a) * (rx0 + off) * H, -math.cos(a) * (ry0 + off) * H - 0.004 * H, hz + z * H)))
    row[-1] = row[0].copy()
    rows.append(row)
bpy.context.view_layer.update()
caps = [o for o in b.parts if o.name.startswith('robe_cap')]
# nunca para dentro da túnica: onde o pano pediria menos que ela, encosta por fora
for i, row in enumerate(rows):
    if i / NR < 0.5:
        continue
    sur = hug([tun, *caps] if i / NR > 0.66 else tun, row, 0.024 * H)
    for j, q in enumerate(sur):
        if Vector((q.x, q.y, 0)).length > Vector((row[j].x, row[j].y, 0)).length:
            row[j] = q
b.add('cowl', shell_grid(rows, 0.011 * H), cowl, region='body', subdiv=0, weight_fn=WC)
# ---------------------------------------------------------------- O CINTO largo, a fivela grande e a ponta solta
b.add('belt', tube([(0, 0, hz + 0.012 * H, 0.163 * H, 0.129 * H), (0, 0, hz + 0.02 * H, 0.169 * H, 0.135 * H), (0, 0, hz + 0.07 * H, 0.169 * H, 0.135 * H), (0, 0, hz + 0.078 * H, 0.163 * H, 0.129 * H)], 36), belt_m, region='torso', subdiv=0)
bu = Vector((-0.012 * H, -0.142 * H, hz + 0.045 * H))
fr = [bu + Vector((x * H, 0, z * H)) for x, z in ((-0.034, -0.032), (0.034, -0.032), (0.034, 0.032), (-0.034, 0.032), (-0.034, -0.032))]
b.add('belt_buckle', merge(rod(fr, 0.0075 * H, 6), rod([bu, bu + Vector((0.036 * H, -0.004 * H, 0))], 0.005 * H, 5)), iron, region='torso', subdiv=0)
te = [Vector((0.068 * H, -0.138 * H, hz + 0.05 * H)), Vector((0.07 * H, -0.15 * H, hz + 0.0 * H)), Vector((0.072 * H, -0.153 * H, hz - 0.06 * H))]
b.add('belt_tail', rod(te, 0.017 * H, 8, flat=(lambda p: Vector((0, 1, 0)), 0.25)), belt_m, region='torso', subdiv=0)

# ---------------------------------------------------------------- A BOLSA TRANSVERSAL dos cristais verdes (wiki, Pt.2)
bpy.context.view_layer.update()
cw = next(o for o in b.parts if o.name == 'cowl')
pts = [Vector((lerp_keys(k / 20, [(0, -0.13), (1, 0.165)]) * H, -0.3 * H, hz + (0.5 - 0.42 * k / 20) * H)) for k in range(21)]
fr_ = hug([tun, cw], pts, 0.009 * H)
bk_ = hug([tun, cw], [Vector((q.x, 0.3 * H, q.z)) for q in reversed(pts)], 0.009 * H)
strap = fr_ + [Vector((0.19 * H, 0.0, hz + 0.05 * H))] + bk_
for _ in range(5):
    strap = [strap[0]] + [strap[i] * 0.5 + (strap[i - 1] + strap[i + 1]) * 0.25 for i in range(1, len(strap) - 1)] + [strap[-1]]
b.add('bag_strap', rod([q + Vector((q.x, q.y, 0)).normalized() * 0.004 * H for q in strap], 0.016 * H, 8, flat=(outward((0, 0)), 0.3)), bag_dk, region='body', subdiv=0, weight_fn=WT)
pc = Vector((0.135 * H, -0.15 * H, hz - 0.06 * H))
# virada para fora do quadril, na frente da mão
rot = lambda p: pc + Vector((math.cos(0.75) * (p[0] - pc.x) - math.sin(0.75) * (p[1] - pc.y), math.sin(0.75) * (p[0] - pc.x) + math.cos(0.75) * (p[1] - pc.y), p[2] - pc.z))
b.add('bag_body', xform(box(tuple(pc), (0.13 * H, 0.05 * H, 0.115 * H), bevel=0.014 * H), rot), bag, region='torso', subdiv=0)
b.add('bag_flap', xform(box(tuple(pc + Vector((0, -0.009 * H, 0.03 * H))), (0.137 * H, 0.046 * H, 0.06 * H), bevel=0.012 * H), rot), bag_dk, region='torso', subdiv=0)
b.add('bag_clasp', xform(ellipsoid(tuple(pc + Vector((0, -0.034 * H, 0.004 * H))), (0.011 * H, 0.006 * H, 0.011 * H), 10, 6), rot), iron, region='torso', subdiv=0)
b.add('cristais', xform(merge(*[cone((pc.x + dx * H, pc.y + 0.006 * H, pc.z + 0.045 * H), (pc.x + dx * 1.4 * H, pc.y, pc.z + h * H), 0.012 * H, 5)
                                for dx, h in ((-0.036, 0.094), (-0.014, 0.112), (0.034, 0.096))]), rot), crystal, region='torso', subdiv=0)

# ---------------------------------------------------------------- CABEÇA: orelhas pontudas, óculos pequenos, cabelo com entradas
ears = []
for s_ in (1, -1):
    base = Vector((s_ * 0.118 * H, 0.008 * H, hc.z - 0.01 * H))
    q = [base, base + Vector((s_ * 0.034 * H, 0.014 * H, 0.02 * H)), base + Vector((s_ * 0.062 * H, 0.03 * H, 0.05 * H)), base + Vector((s_ * 0.08 * H, 0.044 * H, 0.085 * H))]
    ears.append(rod(q, [0.026 * H, 0.027 * H, 0.015 * H, 0.002 * H], 8, flat=(lambda p, s_=s_: Vector((s_, 0, 0.5)), 0.35)))
b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)


def on_head(a, el, off):
    """ponto na pele: a = ângulo em graus (0 = frente, + = esquerda dele), el = altura em graus"""
    ar, er = a * D2R, el * D2R
    d = Vector((math.sin(ar) * math.cos(er), -math.cos(ar) * math.cos(er), math.sin(er)))
    return hug(head, [Vector(hc) + d * 0.1], off, center=hc)[0]


bpy.context.view_layer.update()
gl = []
for s_ in (1, -1):  # dois aros pequenos e baixos, na ponta do nariz (a arte)
    ce = on_head(s_ * 22, 2.0, 0.02 * H)
    rt = Vector((-ce.y, ce.x, 0)).normalized() if ce.y < 0 else Vector((1, 0, 0))
    gl.append(rod([ce + rt * math.cos(a) * 0.034 * H + Vector((0, 0, math.sin(a) * 0.023 * H)) for a in [k / 20 * TAU for k in range(21)]], 0.0042 * H, 6))
    gl.append(rod([on_head(s_ * 38, 3, 0.02 * H), on_head(s_ * 60, 4, 0.01 * H), on_head(s_ * 84, 4, 0.008 * H)], 0.0036 * H, 5))
gl.append(rod([on_head(a, 3.5, 0.016 * H) for a in (9, 4, 0, -4, -9)], 0.004 * H, 5))
b.add('glasses', merge(*gl), frame, region='head', subdiv=0)

rows = []
NA, NE = 96, 14
for i in range(NE + 1):
    t = i / NE
    row = []
    for j in range(NA + 1):
        a = (j / NA * 360 - 180)
        aa = abs(a)
        # a linha: um bico no meio da testa, as ENTRADAS dos lados, a costeleta curta e a nuca
        low = lerp_keys(aa, [(0, 44.0), (10, 48.0), (30, 60.0), (48, 46.0), (62, 24.0), (76, 2.0), (90, 2.0), (102, 6.0), (122, -14.0), (180, -32.0)])
        low += 2.4 * math.sin(j * 2.1) * (1 - t)
        el = low + (90 - low) * t ** 0.9
        strand = 0.5 + 0.5 * math.sin(j * 2.1 + t * 2.0)
        tuft = max(0.0, n3((math.sin(a * D2R) * 3, math.cos(a * D2R) * 3, t * 4), 1.5))
        off = (0.004 + 0.02 * min(1, t * 4) + 0.006 * strand * (1 - t) + 0.016 * tuft * min(1, t * 3) * (1 - t * 0.6)) * H
        row.append(on_head(a, min(89.5, el), off))
    row[-1] = row[0].copy()
    rows.append(row)
b.add('hair_top', shell_grid(rows, 0.004 * H), hair, region='head', subdiv=0)
# mechas penteadas para trás que soltam: o topete do bico, as pontas na nuca e atrás das orelhas (a miniatura)
locks = []
for a, el, da, de, ln in [(0, 47, 4, 26, 0.03), (-9, 50, -4, 24, 0.03), (10, 50, 8, 22, 0.034), (-34, 60, -10, 16, 0.026), (34, 60, 10, 16, 0.026), (-20, 64, -6, 16, 0.034), (20, 66, 8, 14, 0.036),
                          (-58, 42, -18, 8, 0.03), (58, 42, 18, 8, 0.03), (-84, 26, -22, -2, 0.032), (84, 26, 22, -2, 0.032)]:
    p0, p1, p2 = on_head(a, el, 0.01 * H), on_head(a + da * 0.5, min(88, el + de * 0.5), 0.03 * H), on_head(a + da, min(88, el + de), (0.012 + ln) * H)
    locks.append(rod([p0, p1, p2], [0.014 * H, 0.019 * H, 0.002 * H], 6))
b.add('hair_locks', merge(*locks), hair, region='head', subdiv=0)

cloth_pass([o for o in b.parts if o.name.startswith(('robe_top', 'robe_sleeve'))], ['robe_doutor'], H, amp=0.005, freq=11)
b.export(OUT)
