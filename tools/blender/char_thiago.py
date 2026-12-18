"""
THIAGO FRITZ em Santo Berço (Equipe E; O Segredo na Floresta, depois do ep. 10) — public/models/thiago.glb
2ª versão (dono, 2026-12-18: "Faça o modelo dele com as skills e com base nas referencias … ele virá para o modo de luta").
Referências (wiki, categoria de arquivos do Thiago), vistas lado a lado:
 - Thiago Luzidio OSNF Pt.2 (corpo inteiro): a ROUPA — capuz-cachecol escuro em voltas caindo nos ombros, túnica amarela
   curta de barra irregular, manga curta com borda escura, cinto preto fino com fivela, correia marrom cruzada no peito com
   a bainha nas costas (pomo dourado, punho preto), calça fofa presa abaixo do joelho, faixas nos punhos e nas mãos.
 - Arte do Thiago Luzidio: a argola de metal no capuz, a costura e os dois botões, a manga escura por baixo.
 - Miniatura Santo Berço (ainda humano): cabelo castanho curto, braçadeira marrom, a mão esquerda enfaixada.
 - Thiago em OSNF Pt.2 (retrato): cabelo raspado, barba curta aparada, a espada longa de lâmina reta.
Texto da wiki: 1,73 m, 65 kg; a cicatriz da orelha esquerda até a bochecha (no rosto, textures.js); bolsinho de Cristais
Verdes; nas costas um ESCUDO DE FERRO amarelo e preto.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector
from sculpt_lib import rod, shell_grid, hug, ridge, n3, cloth_pass, relief, _dense, outward

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'thiago.glb'
# A VERSÃO LUZIDIA (char_thiago_luzidio.py): o mesmo corpo e a mesma roupa, com o que a arte do Luzidio muda
LUZ = 'luzidio' in os.path.basename(OUT)
random.seed(1616)
b = Builder(width=0.98, bulk=0.9, height=0.96)  # 1,73 m, magro de ombro largo
sk = b.sk
H = sk.h
hz = sk['hips'].z
D2R = math.pi / 180

skin = material('skin_thiago_luzidio', '#8f988c', 0.85) if LUZ else material('skin_thiago', '#d6a482', 0.8)
under = material('under_thiago', '#3a3c42', 0.9)          # a manga escura por baixo
tunic = material('tunic_thiago', '#d8b03e', 0.75)         # o couro amarelo do Tecelão
trim = material('trim_thiago', '#2a2826', 0.8)            # a borda escura das mangas, costuras e botões
cowl = material('cowl_thiago', '#3f3f45', 0.9)            # o capuz-cachecol
belt_m = material('belt_thiago', '#1c1a1a', 0.6)
leather = material('leather_thiago', '#6a4128', 0.75)     # luva, braçadeiras, correia, botas
leather_dk = material('leather_thiago_dk', '#3e2617', 0.8)
bandage = material('bandage_thiago', '#d9d2c0', 0.95)
pants = material('pants_thiago', '#3a3936', 0.9)
iron = material('iron_thiago', '#8a8d94', 0.32, metal=0.85)
gold = material('gold_thiago', '#c89a3a', 0.4, metal=0.7)
shield_y = material('shield_yellow', '#d0a034', 0.5, metal=0.2)
shield_k = material('shield_black', '#1c1c1e', 0.5, metal=0.2)
crystal = material('crystal_verde', '#1a8a3a', 0.2, emission='#2fd862', strength=0.8)
hair = material('hair_thiago_luzidio', '#dedccf', 0.8) if LUZ else material('hair_thiago', '#6e4a30', 0.75)
beard = material('beard_thiago_luzidio', '#e6e4d8', 0.8) if LUZ else material('beard_thiago', '#5c3d28', 0.8)

M = {'skin': skin, 'face': material('face_thiago_luzidio' if LUZ else 'face_thiago', '#ffffff', 0.85), 'torso': under,
     'arm': skin if LUZ else under,  # a Pt.2: o Luzidio de braços à mostra e as DUAS mãos enfaixadas
     'handR': bandage if LUZ else leather, 'handL': bandage, 'legs': pants, 'feet': leather}
TP = [(-0.11, 0.15), (0.0, 0.148), (0.17, 0.132), (0.36, 0.176), (0.47, 0.19), (0.57, 0.11), (0.63, 0.064)]
hc = b.body(M, TP, arm_r=(0.062, 0.05, 0.041), leg_r=(0.072, 0.064, 0.052), head_r=(0.132, 0.144, 0.156))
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


def WS(p):
    """a saia curta: a barra vai com as coxas, e o meio dela divide entre as duas"""
    lz = sk['lL'].z  # os mesmos pesos da coxa (lib.auto_weights), senão ela atravessa o pano quando avança
    k = (1 - smoothstep(lz - 0.1 * H, lz + 0.04 * H, p[2]) * 0.5) * smoothstep(hz + 0.04 * H, hz - 0.01 * H, p[2])
    sl = smoothstep(-0.09 * H, 0.09 * H, p[0])
    return {'hips': 1 - k, 'lL': k * sl, 'lR': k * (1 - sl)}


def lerp_keys(x, keys):
    for (x0, v0), (x1, v1) in zip(keys, keys[1:]):
        if x <= x1:
            k = max(0.0, min(1.0, (x - x0) / (x1 - x0)))
            k = k * k * (3 - 2 * k)
            return tuple(a + (c - a) * k for a, c in zip(v0, v1)) if isinstance(v0, tuple) else v0 + (v1 - v0) * k
    return keys[-1][1]


# ---------------------------------------------------------------- A TÚNICA: justa na cintura, folgada no peito
up = [(hz + 0.0, 0.162 * H, 0.124 * H), (hz + 0.06 * H, 0.15 * H, 0.118 * H), (hz + 0.17 * H, 0.154 * H, 0.122 * H),
      (hz + 0.36 * H, 0.19 * H, 0.136 * H), (hz + 0.47 * H, 0.2 * H, 0.138 * H), (hz + 0.56 * H, 0.16 * H, 0.118 * H), (hz + 0.61 * H, 0.1 * H, 0.09 * H)]
tun = b.add('tunic', tube([(0, 0, z, rx, ry) for z, rx, ry in up], 32), tunic, region='torso')
# a SAIA curta (meio da coxa): pregas que nascem no cinto e se abrem, barra irregular em pontas (a arte da Pt.2)
rows = []
NS = 120
for i in range(10):
    t = i / 9
    row = []
    for j in range(NS + 1):
        a = j / NS * TAU + math.pi  # a emenda da volta fica nas costas
        # pregas de larguras diferentes (o ruído entorta a volta), com a crista viva; a barra cai mais de um lado
        aw = a + 0.35 * math.sin(a * 2 + 1.0) + 0.22 * math.sin(a * 3 - 0.7)
        fold = ridge(aw * 8 + 0.6, 2) * 1.7 - 0.75 + math.sin(a * 13 + 2.1) * 0.22
        drop = 0.27 + 0.028 * math.sin(a + 0.9) + 0.02 * math.sin(a * 3 + 2.0) + 0.016 * ridge(aw * 8 + 0.6, 2) + 0.012 * n3((math.sin(a) * 4, math.cos(a) * 4, 0), 1)
        k = t ** 0.75  # abre logo abaixo do cinto: a coxa não encosta no pano
        rx = (0.158 + 0.052 * k + fold * 0.013 * k) * H
        ry = (0.122 + 0.052 * k + fold * 0.013 * k) * H
        row.append(Vector((math.sin(a) * rx, -math.cos(a) * ry, hz + 0.035 * H - drop * t * H)))
    row[-1] = row[0].copy()
    rows.append(row)
b.add('tunic_skirt', shell_grid(rows, 0.008 * H), tunic, region='skirt', subdiv=0, weight_fn=WS)
# a MANGA curta: sai do ombro caída e abre em sino na ponta, com a borda escura
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    s, e = sk['s' + side], sk['e' + side]
    path = [Vector((sx * 0.09 * H, 0.0, s.z - 0.03 * H)), Vector((s.x - sx * 0.025 * H, 0, s.z - 0.008 * H)), s.lerp(e, 0.12), s.lerp(e, 0.3), s.lerp(e, 0.46)]
    b.add('tunic_sleeve' + side, rod(path, [0.066 * H, 0.084 * H, 0.083 * H, 0.074 * H, 0.08 * H], 20), tunic, region='arm' + side)
    b.add('tunic_cap' + side, ellipsoid((s.x - sx * 0.012 * H, s.y, s.z - 0.026 * H), (0.086 * H, 0.088 * H, 0.076 * H), 20, 12), tunic, region='arm' + side, subdiv=0)
    hemr = [s.lerp(e, 0.44), s.lerp(e, 0.47), s.lerp(e, 0.55)]
    b.add('trim_sleeve' + side, rod(hemr, [0.081 * H, 0.083 * H, 0.087 * H], 20), trim, region='arm' + side, subdiv=0)
# a costura que desce do capuz e o desvio para os dois botões, à esquerda dele (a arte do Luzidio)
bpy.context.view_layer.update()
seam = hug(tun, [Vector((0.1 * H, -0.2 * H, hz + z * H)) for z in (0.44, 0.39, 0.33, 0.25, 0.16, 0.08)], 0.002 * H)
seam2 = hug(tun, [Vector((x * H, -0.2 * H, hz + z * H)) for x, z in ((0.02, 0.385), (0.06, 0.375), (0.1, 0.36), (0.14, 0.35))], 0.002 * H)
btn = hug(tun, [Vector((0.125 * H, -0.2 * H, hz + z * H)) for z in (0.325, 0.295)], 0.004 * H)
b.add('trim_seam', merge(rod(seam, 0.0035 * H, 4), rod(seam2, 0.0035 * H, 4), *[ellipsoid(tuple(q), (0.009 * H, 0.006 * H, 0.009 * H), 8, 5) for q in btn]),
      trim, region='body', subdiv=0, weight_fn=WT)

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
caps = [o for o in b.parts if o.name.startswith('tunic_cap')]
# nunca para dentro da túnica: onde o pano pediria menos que ela, encosta por fora
for i, row in enumerate(rows):
    if i / NR < 0.5:
        continue
    sur = hug([tun, *caps] if i / NR > 0.66 else tun, row, 0.024 * H)
    for j, q in enumerate(sur):
        if Vector((q.x, q.y, 0)).length > Vector((row[j].x, row[j].y, 0)).length:
            row[j] = q
b.add('cowl', shell_grid(rows, 0.011 * H), cowl, region='body', subdiv=0, weight_fn=WC)
# a argola de metal no peito, pendurada na dobra
front = min((q for r in rows[int(NR * 0.72):int(NR * 0.86)] for q in r), key=lambda q: abs(q.x - 0.012 * H) * 3 + q.y)
rc = Vector((front.x, front.y - 0.012 * H, front.z))
b.add('cowl_ring', rod([rc + Vector((math.cos(a) * 0.021 * H, 0, math.sin(a) * 0.021 * H)) for a in [k / 18 * TAU for k in range(19)]], 0.0055 * H, 6),
      iron, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- O CINTO preto de duas voltas, com fivela, e o bolsinho
def belt_loop(z, tilt, r):
    return rod([Vector((math.sin(a) * 0.159 * H, -math.cos(a) * 0.126 * H, hz + (z + tilt * math.sin(a)) * H)) for a in [k / 44 * TAU for k in range(45)]], r * H, 6,
               flat=(outward((0, 0)), 0.4), caps=False)


b.add('belt', merge(belt_loop(0.045, 0.004, 0.015), belt_loop(0.022, -0.01, 0.012)), belt_m, region='torso', subdiv=0)
bu = Vector((-0.03 * H, -0.134 * H, hz + 0.044 * H))
b.add('belt_buckle', rod([bu + Vector((x * H, 0, z * H)) for x, z in ((-0.02, -0.018), (0.02, -0.018), (0.02, 0.018), (-0.02, 0.018), (-0.02, -0.018))], 0.0045 * H, 5),
      iron, region='torso', subdiv=0)
pc = Vector((0.142 * H, -0.075 * H, hz - 0.012 * H))
b.add('pouch', merge(ellipsoid(tuple(pc), (0.036 * H, 0.026 * H, 0.044 * H), 14, 9),
                     rod([pc + Vector((math.cos(a) * 0.024 * H, math.sin(a) * 0.018 * H, 0.036 * H)) for a in [k / 12 * TAU for k in range(13)]], 0.006 * H, 5)), leather, region='torso', subdiv=0)
b.add('cristais', merge(*[cone((pc.x + dx * H, pc.y + dy * H, pc.z + 0.03 * H), (pc.x + dx * 1.7 * H, pc.y + dy * H - 0.004 * H, pc.z + h * H), 0.0095 * H, 5)
                          for dx, dy, h in ((-0.013, 0, 0.075), (0.002, -0.006, 0.09), (0.014, 0.004, 0.07))]), crystal, region='torso', subdiv=0)

# ---------------------------------------------------------------- A CORREIA marrom: do ombro DIREITO dele à cintura esquerda
bpy.context.view_layer.update()
cw = next(o for o in b.parts if o.name == 'cowl')
pts = []
for k in range(25):  # frente: desce do ombro direito ao quadril esquerdo; costas: volta subindo
    t = k / 24
    pts.append(Vector((lerp_keys(t, [(0, -0.15), (1, 0.15)]) * H, -0.3 * H, hz + (0.53 - 0.45 * t) * H)))
fr_ = hug([tun, cw], pts, 0.009 * H)
bk_ = hug([tun, cw], [Vector((q.x, 0.3 * H, q.z)) for q in reversed(pts)], 0.009 * H)
over = []  # por cima do ombro: um raio de cima para baixo acha o pano
from mathutils.bvhtree import BVHTree
trees = [BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in (tun, cw)]
for q in range(7):
    t = (q + 1) / 8
    y = bk_[-1].y + (fr_[0].y - bk_[-1].y) * t
    x = -0.15 * H - 0.035 * H * math.sin(t * math.pi)
    zs = [h[0].z for h in (tr.ray_cast(Vector((x, y, hz + 0.9 * H)), Vector((0, 0, -1))) for tr in trees) if h[0] is not None]
    over.append(Vector((x, y, (max(zs) if zs else hz + 0.55 * H) + 0.008 * H)))
strap = fr_ + [Vector((0.185 * H, 0.0, hz + 0.085 * H))] + bk_ + over
for _ in range(6):  # o couro esticado não dobra em quina onde passa do capuz para a túnica
    n_ = len(strap)
    strap = [strap[i] * 0.5 + (strap[i - 1] + strap[(i + 1) % n_]) * 0.25 for i in range(n_)]
strap = [q + Vector((q.x, q.y, 0)).normalized() * 0.005 * H for q in strap]
strap.append(strap[0].copy())
b.add('strap', rod(strap, 0.022 * H, 8, flat=(lambda p: Vector((p.x, p.y, max(0.0, p.z - hz - 0.5 * H) * 6)), 0.32), caps=False), leather, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- PERNAS: calça fofa presa abaixo do joelho, bota de cano
for side in ('L', 'R'):
    k, f, l = sk['k' + side], sk['foot' + side], sk['l' + side]
    b.add('pants_puff' + side, rod([l.lerp(k, 0.3), l.lerp(k, 0.62), l.lerp(k, 0.88), k.lerp(f, 0.12), k.lerp(f, 0.26), k.lerp(f, 0.33)],
                                  [0.07 * H, 0.08 * H, 0.082 * H, 0.091 * H, 0.088 * H, 0.05 * H], 18), pants, region='leg' + side)
    b.add('bootshaft' + side, rod([k.lerp(f, 0.28), k.lerp(f, 0.5), k.lerp(f, 0.8), f + Vector((0, 0, 0.035))], [0.078 * H, 0.074 * H, 0.064 * H, 0.062 * H], 18), leather, region='k' + side)
    b.add('bootcuff' + side, rod([k.lerp(f, 0.27), k.lerp(f, 0.31), k.lerp(f, 0.37)], [0.081 * H, 0.087 * H, 0.083 * H], 18), leather_dk, region='k' + side, subdiv=0)
    b.add('bootstrap' + side, merge(*[rod([k.lerp(f, t), k.lerp(f, t + 0.045)], rr * H, 16) for t, rr in ((0.58, 0.0755), (0.8, 0.068))]), leather_dk, region='k' + side, subdiv=0)
    b.add('bootsole' + side, sole_part((f.x, f.y - 0.05, f.z - 0.022), (0.1 * H, 0.25 * H, 0.024)), leather_dk, region='k' + side, subdiv=0)

# ---------------------------------------------------------------- PUNHOS: braçadeira de couro com tiras; a mão esquerda enfaixada
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    b.add('bracer' + side, rod([e.lerp(h, 0.3), e.lerp(h, 0.36), e.lerp(h, 0.7), e.lerp(h, 0.92)], [0.05 * H, 0.055 * H, 0.05 * H, 0.046 * H], 16), leather, region='e' + side, subdiv=0)
    wraps = []
    for w in range(4):
        t = 0.42 + w * 0.13
        c0 = e.lerp(h, t)
        wraps.append(rod([c0 + Vector((math.cos(a) * 0.053 * H, math.sin(a) * 0.053 * H, math.sin(a + w) * 0.008 * H)) for a in [q / 16 * TAU for q in range(17)]], 0.0055 * H, 5, caps=False))
    b.add('bracer_wrap' + side, merge(*wraps), leather_dk, region='e' + side, subdiv=0)
turns = []
for hs, w in [(hs, w) for hs in (('L', 'R') if LUZ else ('L',)) for w in range(4)]:
    c0 = sk['hand' + hs] + Vector((0, 0, (0.018 - 0.027 * w) * H))
    turns.append(rod([c0 + Vector((math.cos(a) * 0.027 * H, math.sin(a) * 0.036 * H, math.sin(a * 1 + w * 1.3) * 0.008 * H)) for a in [q / 16 * TAU for q in range(17)]], 0.006 * H, 5, caps=False))
half = len(turns) // 2 if LUZ else len(turns)
b.add('bandage_turns', merge(*turns[:half]), bandage, region='eL', subdiv=0)
if LUZ:
    b.add('bandage_turnsR', merge(*turns[half:]), bandage, region='eR', subdiv=0)

# ---------------------------------------------------------------- CABEÇA: cabelo castanho curto e a barba aparada, as duas
# peças coladas na superfície da cabeça (raio a partir do centro), com a linha recortada em fios


def on_head(a, el, off):
    """ponto na pele: a = ângulo em graus (0 = frente, + = esquerda dele), el = altura em graus"""
    ar, er = a * D2R, el * D2R
    d = Vector((math.sin(ar) * math.cos(er), -math.cos(ar) * math.cos(er), math.sin(er)))
    return hug(head, [Vector(hc) + d * 0.1], off, center=hc)[0]


bpy.context.view_layer.update()
rows = []
NA, NE = 96, 14
for i in range(NE + 1):
    t = i / NE
    row = []
    for j in range(NA + 1):
        a = (j / NA * 360 - 180)
        aa = abs(a)
        low = lerp_keys(aa, [(0, 47.0), (28, 43.0), (46, 33.0), (62, 24.0), (76, -2.0), (92, -4.0), (102, 6.0), (122, -14.0), (180, -32.0)])
        low += 2.6 * math.sin(j * 2.1) * (1 - t) + 1.8 * n3((j * 0.31, 1.0, 0), 1)
        el = low + (90 - low) * t ** 0.9
        strand = 0.5 + 0.5 * math.sin(j * 2.1 + t * 3.0)
        tuft = max(0.0, n3((math.sin(a * D2R) * 3, math.cos(a * D2R) * 3, t * 5), 1.5))
        off = (0.004 + 0.016 * min(1, t * 4) + 0.006 * strand * (1 - t) + 0.02 * tuft * min(1, t * 3) * (1 - t * 0.6)) * H
        row.append(on_head(a, min(89.5, el), off))
    row[-1] = row[0].copy()
    rows.append(row)
b.add('hair_top', shell_grid(rows, 0.004 * H), hair, region='head', subdiv=0)
# mechas curtas na frente e no redemoinho (a silhueta da miniatura não é lisa)
tufts = []
for a, el, tilt in [(-34, 50, -14), (-20, 54, -8), (-7, 56, -4), (8, 55, 5), (22, 53, 10), (35, 49, 15), (-14, 68, -6), (12, 69, 7), (30, 66, 10), (-32, 65, -10), (170, 66, 0), (150, 60, -8), (-155, 58, 8)]:
    p0 = on_head(a, el, 0.008 * H)
    p1 = on_head(a + tilt, el + (6 if abs(a) < 60 else 10), 0.038 * H)
    tufts.append(rod([p0, p0.lerp(p1, 0.55) + Vector((0, 0, 0.004 * H)), p1], [0.022 * H, 0.015 * H, 0.002 * H], 6))
b.add('hair_tufts', merge(*tufts), hair, region='head', subdiv=0)
# a BARBA curta: costeleta → mandíbula → queixo, com a boca livre, e o bigode
rows = []
NB = 64
for i in range(11):
    t = i / 10
    row = []
    for j in range(NB + 1):
        a = (j / NB * 2 - 1) * 94
        aa = abs(a)
        top = lerp_keys(aa, [(0, -40.0), (12, -40.0), (24, -24.0), (48, -19.0), (70, -10.0), (82, 4.0), (94, 6.0)]) + 1.6 * math.sin(j * 2.4)
        bot = lerp_keys(aa, [(0, -70.0), (35, -64.0), (62, -48.0), (82, -26.0), (94, -14.0)])
        el = top + (bot - top) * t
        body = math.sin(min(1.0, t * 1.4 + 0.08) * math.pi * 0.62)
        off = (0.003 + (0.013 + 0.01 * max(0, 1 - aa / 40)) * body + 0.003 * math.sin(j * 2.4 + t * 5)) * H
        row.append(on_head(a, el, off))
    rows.append(row)
b.add('beard', shell_grid(rows, 0.004 * H), beard, region='head', subdiv=0)
must = []
for s_ in (1, -1):
    must.append(rod([on_head(s_ * a, el, 0.006 * H) for a, el in ((1, -20.5), (9, -21.5), (18, -25), (24, -31), (26, -37))], [0.011 * H, 0.0115 * H, 0.0105 * H, 0.009 * H, 0.006 * H], 7))
b.add('moustache', merge(*must), beard, region='head', subdiv=0)

if LUZ:  # as orelhas pontudas e finas, para cima e para trás, e as sobrancelhas brancas grossas
    ears, brows = [], []
    for s_ in (1, -1):
        base = Vector((s_ * 0.124 * H, 0.01 * H, hc.z - 0.012 * H))
        pts = [base, base + Vector((s_ * 0.036 * H, 0.016 * H, 0.026 * H)), base + Vector((s_ * 0.07 * H, 0.032 * H, 0.052 * H)), base + Vector((s_ * 0.104 * H, 0.048 * H, 0.076 * H))]
        ears.append(rod(pts, [0.03 * H, 0.036 * H, 0.026 * H, 0.002 * H], 8, flat=(lambda p, s_=s_: Vector((s_ * 0.5, -1, 0.2)), 0.3)))
        brows.append(rod([on_head(s_ * a, el, 0.003 * H) for a, el in ((11, 12.0), (20, 16.0), (33, 15.0))], [0.006 * H, 0.0075 * H, 0.002 * H], 6))
    b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)
    b.add('brows', merge(*brows), beard, region='head', subdiv=0)

# ---------------------------------------------------------------- AS COSTAS: a bainha na diagonal e o escudo por cima
top_s = Vector((-0.15 * H, 0.185 * H, hz + 0.52 * H))
bot_s = Vector((0.2 * H, 0.17 * H, hz - 0.1 * H))
b.add('sheath', rod([top_s, top_s.lerp(bot_s, 0.5), bot_s], [0.027 * H, 0.024 * H, 0.013 * H], 8, flat=(lambda p: Vector((0, 1, 0)), 0.45)), belt_m, region='body', subdiv=0, weight_fn=WT)
b.add('sheath_mouth', merge(rod([top_s, top_s.lerp(bot_s, 0.05)], 0.031 * H, 8, flat=(lambda p: Vector((0, 1, 0)), 0.5)),
                            rod([top_s.lerp(bot_s, 0.95), top_s.lerp(bot_s, 1.02)], 0.017 * H, 8, flat=(lambda p: Vector((0, 1, 0)), 0.6))), gold, region='body', subdiv=0, weight_fn=WT)
SC = Vector((0.0, 0.205 * H, hz + 0.33 * H))
R = 0.19 * H


def dome(a0, a1, r, h, seg=20, rings=6):
    """meia calota do escudo, abaulada para trás (+y)"""
    rs = []
    for i in range(rings + 1):
        q = i / rings
        rs.append([SC + Vector((math.cos(a0 + (a1 - a0) * j / seg) * r * q, h * (1 - q * q), math.sin(a0 + (a1 - a0) * j / seg) * r * q)) for j in range(seg + 1)])
    return shell_grid(rs, 0.008 * H)


b.add('shield_y', dome(0, math.pi, R, 0.045 * H), shield_y, region='body', subdiv=0, weight_fn=WT)
b.add('shield_k', dome(math.pi, TAU, R, 0.045 * H), shield_k, region='body', subdiv=0, weight_fn=WT)
rim = [SC + Vector((math.cos(a) * R, 0, math.sin(a) * R)) for a in [k / 44 * TAU for k in range(45)]]
riv = [ellipsoid(tuple(SC + Vector((math.cos(a) * R * 0.86, 0.045 * H * (1 - 0.74) + 0.005 * H, math.sin(a) * R * 0.86))), (0.008 * H,) * 3, 8, 5) for a in [k / 10 * TAU + 0.15 for k in range(10)]]
band = [SC + Vector((x * R, 0.045 * H * (1 - x * x) + 0.004 * H, 0)) for x in [k / 12 * 2 - 1 for k in range(13)]]
b.add('shield_rim', merge(rod(rim, 0.013 * H, 7, caps=False), *riv, rod(band, 0.013 * H, 6, flat=(lambda p: Vector((0, 1, 0)), 0.4)),
                          ellipsoid((SC.x, SC.y + 0.045 * H, SC.z), (0.05 * H, 0.034 * H, 0.05 * H), 16, 9)), iron, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- A ESPADA LONGA na mão direita: lâmina reta de seção em losango
hR = sk['handR'] + Vector((0, 0, -0.03 * H))
ax = Vector((0.02, -0.4, -0.92)).normalized()
side_ = Vector((0, -1, 0)) - ax * Vector((0, -1, 0)).dot(ax)  # o fio virado para a frente
side_.normalize()
nrm = ax.cross(side_).normalized()
g0 = hR + ax * 0.06 * H
verts, faces = [], []
L_ = 0.6 * H
prof = [(0.0, 0.026), (0.06, 0.026), (0.5, 0.023), (0.88, 0.018), (1.0, 0.001)]
for t, w in prof:
    c0 = g0 + ax * (t * L_)
    for d, r in ((side_, w), (nrm, 0.0065 if t < 1 else 0.0005), (-side_, w), (-nrm, 0.0065 if t < 1 else 0.0005)):
        verts.append(tuple(c0 + d * r * H))
for i in range(len(prof) - 1):
    for j in range(4):
        q = i * 4
        faces.append((q + j, q + (j + 1) % 4, q + 4 + (j + 1) % 4, q + 4 + j))
blade = b.add('prop_espadaLamina', (verts, faces, None), iron, region='handR', subdiv=0)
blade.data.polygons.foreach_set('use_smooth', [False] * len(blade.data.polygons))
b.add('prop_espadaPunho', rod([hR - ax * 0.085 * H, hR, g0], [0.013 * H, 0.016 * H, 0.015 * H], 8), belt_m, region='handR', subdiv=0)
gd = g0 + ax * 0.004 * H
b.add('prop_espadaOuro', merge(rod([gd - side_ * 0.085 * H + ax * 0.014 * H, gd - side_ * 0.04 * H, gd, gd + side_ * 0.04 * H, gd + side_ * 0.085 * H + ax * 0.014 * H],
                                [0.009 * H, 0.011 * H, 0.015 * H, 0.011 * H, 0.009 * H], 7),
                           ellipsoid(tuple(hR - ax * 0.1 * H), (0.021 * H, 0.021 * H, 0.025 * H), 10, 7)), gold, region='handR', subdiv=0)

cloth_pass(b.parts, ['under_thiago', 'pants_thiago'], H)
cloth_pass([o for o in b.parts if o.name == 'tunic' or o.name.startswith('tunic_sleeve')], ['tunic_thiago'], H, amp=0.005, freq=11)
b.export(OUT)
