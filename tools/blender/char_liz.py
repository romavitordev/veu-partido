"""
ELIZABETH WEBBER (LIZ) em Santo Berço (Equipe E; O Segredo na Floresta) — public/models/liz.glb
Referências (wiki "Elizabeth Webber"), vistas lado a lado:
 - Miniatura "Elizabeth Santo Berço" (corpo inteiro): a ROUPA do Tecelão — túnica verde-acinzentada de manga curta (com a
   costura tracejada), decote em V com debrum creme e três presilhas vermelhas; por baixo a blusa branca de manga bufante;
   a FAIXA MARROM que sobe pelo ombro direito dela e desce no SAIOTE ASSIMÉTRICO (longo à direita, curto à esquerda, com
   a barra creme); faixa preta na cintura; correia marrom com argola; punhos enfaixados de marrom; ataduras brancas nas
   canelas e sapatos marrons.
 - Arte promocional de O Segredo na Floresta: o rosto — franja reta desfiada até a sobrancelha, duas mechas compridas dos
   lados, o COQUE alto atrás com fios soltos, olhos grandes de pálpebra pesada com olheiras, a PINTA embaixo do canto
   esquerdo da boca (textures.js: face_liz).
 - Arte de corpo de O Segredo na Floresta e o retrato da Pt.2: proporções (1,70 m, esguia) e as duas foices (weapons.js).
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from sculpt_lib import Clay, rod, shell_grid, hug, ridge, n3, relief, cloth_pass, outward, surface_strip, catmull

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'liz.glb'
random.seed(2828)
b = Builder(width=0.88, bulk=0.85, height=0.943)
sk = b.sk
H = sk.h
hz = sk['hips'].z
D2R = math.pi / 180

skin = material('skin_liz', '#ecccb6', 0.8)
tunic = material('tunic_liz', '#93a898', 0.85)
trim = material('trim_liz', '#dccb9c', 0.85)
brown = material('panel_liz', '#5a3f30', 0.85)
leather = material('leather_liz', '#6a4530', 0.7)
wrapm = material('wrist_liz', '#4e3226', 0.85)
blouse = material('blouse_liz', '#eceae4', 0.9)
sash = material('sash_liz', '#1b1a1d', 0.85)
frog = material('frog_liz', '#c4593a', 0.7)
band = material('bandage_liz', '#dcdad2', 0.95)
linen = material('linen_liz', '#a79f8e', 0.95)
shoe = material('shoe_liz', '#5e3d2a', 0.65)
sole = material('sole_liz', '#2c1c14', 0.8)
stitch = material('stitch_liz', '#3c4a42', 0.9)
iron = material('iron_liz', '#9a9ca2', 0.35, metal=0.8)
hair = material('hair_liz', '#1d1b22', 0.6)
hair_hi = material('hair_liz_mecha', '#34313d', 0.55)

M = {'skin': skin, 'face': material('face_liz', '#ffffff', 0.85), 'torso': sash, 'arm': tunic, 'hand': skin, 'legs': linen, 'feet': shoe}
TP = [(-0.11, 0.152), (0.0, 0.15), (0.17, 0.122), (0.36, 0.168), (0.47, 0.178), (0.57, 0.1), (0.63, 0.06)]
hc = b.body(M, TP, arm_r=(0.052, 0.043, 0.036), leg_r=(0.074, 0.058, 0.044), head_r=(0.134, 0.145, 0.157))
head = next(o for o in b.parts if o.name == 'head')
WT = lambda p: auto_weights(sk, p, 'torso')


def WS(p):
    """o saiote: a barra acompanha as coxas"""
    lz = sk['lL'].z
    k = (1 - smoothstep(lz - 0.1 * H, lz + 0.04 * H, p[2]) * 0.5) * smoothstep(hz + 0.04 * H, hz - 0.01 * H, p[2])
    sl = smoothstep(-0.08 * H, 0.08 * H, p[0])
    return {'hips': 1 - k, 'lL': k * sl, 'lR': k * (1 - sl)}


def lk(x, keys):
    for (x0, v0), (x1, v1) in zip(keys, keys[1:]):
        if x <= x1:
            k = max(0.0, min(1.0, (x - x0) / (x1 - x0)))
            return v0 + (v1 - v0) * k * k * (3 - 2 * k)
    return keys[-1][1]


# ---------------------------------------------------------------- A TÚNICA: cintura fina, folga no busto
up = [(hz + 0.0, 0.158, 0.122), (hz + 0.07 * H, 0.142, 0.112), (hz + 0.17 * H, 0.138, 0.11), (hz + 0.3 * H, 0.162, 0.122),
      (hz + 0.4 * H, 0.18, 0.13), (hz + 0.48 * H, 0.184, 0.128), (hz + 0.56 * H, 0.142, 0.106), (hz + 0.605 * H, 0.082, 0.078)]
tun = b.add('tunic', tube([(0, 0, z, rx * H, ry * H) for z, rx, ry in up], 40), tunic, region='torso', subdiv=2)


def chest(p):
    x, z = p.x, p.z - hz
    if p.y > -0.02:
        return 0.0
    bust = 0.02 * H * math.exp(-((abs(x) - 0.07 * H) / (0.058 * H)) ** 2) * math.exp(-((z - 0.41 * H) / (0.062 * H)) ** 2)
    # o pano puxa do busto para a cintura
    fold = 0.0035 * H * (ridge(x / H * 26 + z / H * 6 + n3(p, 5), 2) - 0.4) * smoothstep(0.38 * H, 0.2 * H, z)
    return bust + fold


bpy.context.view_layer.update()
relief(tun, chest)
bpy.context.view_layer.update()
# o OMBRO e a manga curta numa peça só (barro), caindo e abrindo em sino
CAPS = []
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    s, e = sk['s' + side], sk['e' + side]
    C = Clay(0.03)
    C.chain([Vector((sx * 0.085 * H, 0, s.z - 0.018 * H)), Vector((s.x - sx * 0.02 * H, 0, s.z - 0.012 * H)), s.lerp(e, 0.25), s.lerp(e, 0.53)], [0.05 * H, 0.066 * H, 0.071 * H, 0.08 * H])
    C.ell(s.lerp(e, 0.86), (0.2 * H, 0.2 * H, 0.105 * H), neg=True, k=0.012)
    CAPS.append(b.add('tunic_sleeve' + side, C.mesh(res=0.007, smooth=3, target=1500, disp=lambda p: 0.003 * H * (ridge(p.x / H * 20 + p.y / H * 34 + n3(p, 6) * 1.5, 2) - 0.4)), tunic, region='arm' + side, subdiv=0))
bpy.context.view_layer.update()


def WC(p):
    """o que passa pelo ombro acompanha um pouco o braço"""
    w = dict(WT(p))
    k = smoothstep(0.09 * H, 0.2 * H, abs(p[0])) * smoothstep(hz + 0.4 * H, hz + 0.5 * H, p[2]) * 0.6
    for q in w:
        w[q] *= 1 - k
    w['sL' if p[0] > 0 else 'sR'] = k
    return w


TBS = [BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in (tun, *CAPS)]


def cast(o, d):
    hs = [h for h in (t.ray_cast(o, d) for t in TBS) if h[0] is not None]
    return min(hs, key=lambda h: h[3]) if hs else (None, None)


def on(x, z, off=0.0, back=False):
    """ponto na túnica à altura z (acima do quadril, em H), na frente ou nas costas"""
    s = 1 if back else -1
    h = cast(Vector((x * H, s * H, hz + z * H)), Vector((0, -s, 0)))
    return (h[0] + h[1] * off * H) if h[0] is not None else Vector((x * H, s * 0.1 * H, hz + z * H))


def over(x, y, off=0.0):
    h = cast(Vector((x * H, y * H, hz + H)), Vector((0, 0, -1)))
    return (h[0] + h[1] * off * H) if h[0] is not None else Vector((x * H, y * H, hz + 0.56 * H))


# o DECOTE em V: a pele aparece no alto e o debrum creme desce até a faixa
V0, V1 = 0.555, 0.375
vs, fs = [], []
nz = 9
for i in range(nz + 1):
    z = V0 + (V1 - V0) * i / nz
    hw = 0.058 * (1 - i / nz) + 0.001
    for j in range(7):
        vs.append(tuple(on((j / 6 * 2 - 1) * hw, z, 0.003)))
for i in range(nz):
    for j in range(6):
        a = i * 7 + j
        fs.append((a, a + 7, a + 8, a + 1))
b.add('neck_skin', (vs, fs, None), skin, region='body', subdiv=0, weight_fn=WT)


def ribbon(pts, r, flatk=0.35):
    return rod(pts, r * H, 7, flat=(lambda p: Vector((p.x, p.y * 1.4, max(0, p.z - hz - 0.5 * H) * 5)), flatk))


edge = [on(s_ * x, z, 0.005) for s_, x, z in ((1, 0.066, 0.565), (1, 0.045, 0.51), (1, 0.022, 0.44), (1, 0.0, 0.37))]
b.add('neck_trimL', ribbon([catmull(edge, i / 10) for i in range(11)], 0.0095), trim, region='body', subdiv=0, weight_fn=WT)
fr = []
for z, hw in ((0.5, 0.05), (0.445, 0.04), (0.39, 0.034)):  # as três presilhas vermelhas atravessadas no V
    p0, p1 = on(-hw, z - 0.004, 0.011), on(hw, z + 0.006, 0.011)
    mid = on(0, z, 0.013)
    fr.append(rod([p0, mid, p1], 0.0062 * H, 6))
    fr += [ellipsoid(tuple(q), (0.0105 * H, 0.0075 * H, 0.0085 * H), 8, 6) for q in (p0, p1)]
b.add('frogs', merge(*fr), frog, region='body', subdiv=0, weight_fn=WT)
col = [Vector((math.sin(a) * 0.08 * H, -math.cos(a) * 0.076 * H + 0.004 * H, hz + (0.606 - 0.03 * max(0, math.cos(a))) * H)) for a in [k / 26 * (TAU - 1.5) + 0.75 for k in range(27)]]
b.add('neck_collar', rod(col, 0.012 * H, 7), trim, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- A FAIXA MARROM que sobe pelo ombro DIREITO dela (−x)
ZF = [0.03, 0.12, 0.22, 0.32, 0.42, 0.5]
inner = [-0.004, -0.004, -0.008, -0.018, -0.036, -0.052]  # borda de dentro: a linha do V
outer = [-0.138, -0.128, -0.126, -0.132, -0.138, -0.14]
rows = []
NW = 8
front = [[on(inner[i] + (outer[i] - inner[i]) * j / NW, ZF[i], 0.009) for j in range(NW + 1)] for i in range(len(ZF))]
top = [[over(-0.062 - 0.075 * j / NW, y, 0.011) for j in range(NW + 1)] for y in (-0.06, -0.02, 0.025, 0.06)]
back = [[on(inner[i] * 0.4 - 0.03 + (outer[i] + 0.03 - inner[i] * 0.4) * j / NW, ZF[i], 0.009, True) for j in range(NW + 1)] for i in reversed(range(len(ZF)))]
ctrl = front + top + back
NL = 60
for i in range(NL + 1):
    rows.append([catmull([r[j] for r in ctrl], i / NL) for j in range(NW + 1)])
for r in rows:  # nunca por dentro da túnica
    for j, q in enumerate(r):
        for t_ in TBS:
            loc, nn, _, d = t_.find_nearest(r[j])
            if (r[j] - loc).dot(nn) < 0.007 * H and d < 0.05 * H:
                r[j] = loc + nn * 0.007 * H
b.add('panel', shell_grid(rows, 0.006 * H), brown, region='body', subdiv=0, weight_fn=WC)
cut = [i for i in range(NL + 1)]
b.add('panel_trim', ribbon([rows[i][0] + Vector((0, -0.003 * H if rows[i][0].y < 0 else 0.003 * H, 0)) for i in cut], 0.0105), trim, region='body', subdiv=0, weight_fn=WC)

# ---------------------------------------------------------------- A CORREIA marrom: do ombro ESQUERDO dela ao quadril direito
sf = [over(0.1, 0.045, 0.012), over(0.1, 0.0, 0.012), over(0.1, -0.045, 0.012)] + [on(0.105 - 0.2 * t, 0.52 - 0.42 * t, 0.017) for t in [k / 10 for k in range(11)]]
sb = [on(0.105 - 0.2 * t, 0.52 - 0.42 * t, 0.014, True) for t in [k / 10 for k in range(11)]]
sidep = Vector((-0.15 * H, 0, hz + 0.075 * H))
loop = sf + [sidep] + list(reversed(sb)) + [sf[0].copy()]
for _ in range(3):
    n_ = len(loop) - 1
    loop = [loop[i % n_] * 0.6 + (loop[(i - 1) % n_] + loop[(i + 1) % n_]) * 0.2 for i in range(n_)] + [None]
    loop[-1] = loop[0].copy()
b.add('strap', rod(loop, 0.0165 * H, 8, flat=(lambda p: Vector((p.x, p.y * 1.5, max(0.0, p.z - hz - 0.5 * H) * 6)), 0.3), caps=False), leather, region='body', subdiv=0, weight_fn=WC)
rc = on(0.066, 0.445, 0.024)
b.add('strap_ring', rod([rc + Vector((math.cos(a) * 0.02 * H, -0.002 * H, math.sin(a) * 0.02 * H)) for a in [k / 16 * TAU for k in range(17)]], 0.0045 * H, 6, caps=False), iron, region='body', subdiv=0, weight_fn=WT)

# ---------------------------------------------------------------- A FAIXA PRETA da cintura, em três voltas de pano
turns = []
for k, (z, t, r) in enumerate(((0.108, 0.006, 0.02), (0.078, -0.008, 0.023), (0.046, 0.005, 0.021))):
    turns.append(rod([Vector((math.sin(a) * (0.151 + 0.004 * k) * H, -math.cos(a) * (0.121 + 0.004 * k) * H, hz + (z + t * math.sin(a + k)) * H)) for a in [q / 44 * TAU for q in range(45)]],
                     r * H, 7, flat=(outward((0, 0)), 0.5), caps=False))
b.add('sash', merge(*turns), sash, region='torso', subdiv=0)
kn = Vector((0.135 * H, -0.09 * H, hz + 0.075 * H))
b.add('sash_knot', merge(ellipsoid(tuple(kn), (0.026 * H, 0.022 * H, 0.03 * H), 12, 8),
                         rod([kn, kn + Vector((0.03, -0.02, -0.07)) * H, kn + Vector((0.034, -0.012, -0.17)) * H], [0.014 * H, 0.02 * H, 0.016 * H], 7, flat=(outward((0, 0)), 0.3)),
                         rod([kn, kn + Vector((0.012, -0.026, -0.06)) * H, kn + Vector((0.008, -0.03, -0.13)) * H], [0.013 * H, 0.018 * H, 0.014 * H], 7, flat=(outward((0, 0)), 0.3))), sash, region='torso', subdiv=0, weight_fn=WS)

# ---------------------------------------------------------------- O SAIOTE ASSIMÉTRICO: abre na frente; longo à direita dela
NS, NT = 110, 12
A0, A1 = 0.02, TAU + 0.05  # a fenda fica na frente, um pouco para a esquerda dela
rows = []
for i in range(NT + 1):
    t = i / NT
    row = []
    for j in range(NS + 1):
        a = A0 + (A1 - A0) * j / NS  # 0 = frente; + = esquerda dela (+x)
        # comprimento: esquerda curta (meio da coxa), sobe na frente; direita longa, quase no joelho
        drop = lk(a, [(0.0, 0.2), (0.7, 0.27), (1.6, 0.31), (math.pi, 0.4), (4.4, 0.47), (TAU, 0.5)])
        fold = (ridge(a * 4.5 + 0.7 * math.sin(a * 2) + 0.5, 2) - 0.45) * (0.5 + 0.5 * math.sin(a * 0.5) ** 2)
        k = t ** 0.8
        lap = 0.012 * smoothstep(TAU - 0.5, TAU, a)  # o lado longo passa por cima
        rx = (0.158 + lap + 0.062 * k * (drop / 0.4) + fold * 0.036 * k) * H
        ry = (0.126 + lap + 0.07 * k * (drop / 0.4) + fold * 0.036 * k) * H
        row.append(Vector((math.sin(a) * rx, -math.cos(a) * ry, hz + 0.05 * H - drop * t * H)))
    rows.append(row)
b.add('skirt', shell_grid(rows, 0.008 * H), brown, region='skirt', subdiv=0, weight_fn=WS)


def border(line, inward, wd):
    """o debrum creme: uma fita da largura wd por cima da borda, dos dois lados do pano"""
    out = []
    for s in (1.004, 1.05):
        out.append([Vector((p.x * s, p.y * s, p.z)) for p in line])
    return out


def lerp_row(i0, i1):
    """tira do pano entre duas frações da altura, afastada para fora"""
    R = []
    for q in range(4):
        f = (i0 + (i1 - i0) * q / 3) * NT
        i = min(NT - 1, int(f))
        R.append([(rows[i][j].lerp(rows[i + 1][j], f - i)) for j in range(NS + 1)])
    return R


def puff(R, d):
    return [[p + Vector((p.x, p.y, 0)).normalized() * d * H for p in r] for r in R]


hem = [[None] * (NS + 1) for _ in range(4)]
for j in range(NS + 1):
    L = (rows[-1][j] - rows[0][j]).length
    f0 = 1 - 0.036 * H / L
    for q in range(4):
        f = (f0 + (1.006 - f0) * q / 3) * NT
        i = min(NT - 1, int(f))
        hem[q][j] = rows[i][j].lerp(rows[i + 1][j], f - i)
b.add('skirt_hem', shell_grid(puff(hem, 0.004), 0.012 * H), trim, region='skirt', subdiv=0, weight_fn=WS)
for nm, js in (('A', range(0, 4)), ('B', range(NS - 4, NS + 1))):
    strip = [[rows[i][j] + Vector((rows[i][j].x, rows[i][j].y, 0)).normalized() * 0.004 * H for j in js] for i in range(NT + 1)]
    b.add('skirt_edge' + nm, shell_grid(strip, 0.012 * H), trim, region='skirt', subdiv=0, weight_fn=WS)

# ---------------------------------------------------------------- MANGAS: a curta da túnica (com a costura) e a branca bufante
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    ax = (e - s).normalized()
    u = ax.cross(Vector((0, 1, 0))).normalized()
    v = ax.cross(u)
    st = []
    c0 = s.lerp(e, 0.47)
    for k in range(9):
        a0 = k / 9 * TAU
        st.append(rod([c0 + (u * math.cos(a0 + d) + v * math.sin(a0 + d)) * 0.082 * H for d in (0, 0.2, 0.4)], 0.0034 * H, 5))
    b.add('stitch' + side, merge(*st), stitch, region='arm' + side, subdiv=0)
    # a blusa branca: bufante no cotovelo, franzida no punho
    pp = [s.lerp(e, 0.5), s.lerp(e, 0.72), e + Vector((0, 0.004 * H, 0)), e.lerp(h, 0.2), e.lerp(h, 0.4), e.lerp(h, 0.5)]
    bl = b.add('blouse_puff' + side, rod(pp, [0.062 * H, 0.074 * H, 0.08 * H, 0.081 * H, 0.066 * H, 0.043 * H], 24), blouse, region='arm' + side, subdiv=1)
    bpy.context.view_layer.update()
    relief(bl, lambda p, e=e: 0.011 * H * (ridge(math.atan2(p.y - e.y, p.x - e.x) * 3.5 + (p.z - e.z) / H * 9 + n3(p, 7), 2) - 0.45))
    # as ataduras marrons do punho
    wr = [rod([e.lerp(h, 0.45), e.lerp(h, 0.7), e.lerp(h, 0.95)], [0.043 * H, 0.041 * H, 0.038 * H], 14)]
    for w in range(6):
        c1 = e.lerp(h, 0.48 + w * 0.088)
        wr.append(rod([c1 + Vector((math.cos(a) * (0.045 - w * 0.0012) * H, math.sin(a) * (0.045 - w * 0.0012) * H, math.sin(a + w * 1.7) * 0.007 * H)) for a in [q / 16 * TAU for q in range(17)]], 0.0085 * H, 6,
                      flat=(lambda p, c=c1: p - c, 0.5), caps=False))
    b.add('wrist' + side, merge(*wr), wrapm, region='e' + side, subdiv=0)

# ---------------------------------------------------------------- PERNAS: ataduras brancas em espiral; sapato de cano curto
for side in ('L', 'R'):
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    wr = []
    for w in range(13):
        t = w / 12
        c1 = k.lerp(f, -0.12 + t * 0.92)
        r = lk(t, [(0, 0.06), (0.35, 0.064), (1, 0.046)])
        wr.append(rod([c1 + Vector((math.cos(a) * r * H, math.sin(a) * r * H + 0.004 * H, math.sin(a + (w % 2) * 2.6) * 0.016 * H)) for a in [q / 18 * TAU for q in range(19)]], 0.021 * H, 6,
                      flat=(lambda p, c=c1: p - c, 0.26), caps=False))
    b.add('legwrap' + side, merge(*wr), band, region='leg' + side, subdiv=0)
    b.add('shoe_shaft' + side, rod([k.lerp(f, 0.76), k.lerp(f, 0.9), f + Vector((0, 0, 0.02))], [0.063 * H, 0.06 * H, 0.06 * H], 16), shoe, region='k' + side, subdiv=0)
    b.add('shoe_cuff' + side, rod([k.lerp(f, 0.735), k.lerp(f, 0.765), k.lerp(f, 0.8)], [0.064 * H, 0.069 * H, 0.066 * H], 16), leather, region='k' + side, subdiv=0)
    b.add('shoe_strap' + side, rod([k.lerp(f, 0.895), k.lerp(f, 0.94)], 0.0635 * H, 16), leather, region='k' + side, subdiv=0)
    b.add('shoe_sole' + side, sole_part((f.x, f.y - 0.045, f.z - 0.022), (0.092 * H, 0.235 * H, 0.022)), sole, region='k' + side, subdiv=0)

# ---------------------------------------------------------------- O CABELO: calota penteada para o coque, franja reta, mechas
bpy.context.view_layer.update()


def on_head(a, el, off):
    """ponto na cabeça: a em graus (0 = frente, + = esquerda dela), el em graus; off em H"""
    ar, er = a * D2R, el * D2R
    d = Vector((math.sin(ar) * math.cos(er), -math.cos(ar) * math.cos(er), math.sin(er)))
    return hug(head, [Vector(hc) + d * 0.1], off * H, center=hc)[0]


BUN = on_head(180, 44, 0.055)
BD = (BUN - Vector(hc)).normalized()
Rh = 0.15 * H
# a calota: linhas do contorno do cabelo até o coque; os sulcos dos fios seguem essas linhas
rows = []
NA, NE = 132, 20
for i in range(NE + 1):
    t = i / NE
    row = []
    for j in range(NA + 1):
        a = j / NA * 360 - 180
        aa = abs(a)
        low = lk(aa, [(0, 36.0), (40, 32.0), (58, 20.0), (74, 2.0), (92, 6.0), (106, 0.0), (128, -22.0), (180, -34.0)])
        p0 = Vector((math.sin(a * D2R) * math.cos(low * D2R), -math.cos(a * D2R) * math.cos(low * D2R), math.sin(low * D2R)))
        q = p0.slerp(BD, t * 0.93) if p0.angle(BD) < math.pi - 0.01 else p0.lerp(BD, t * 0.93)
        d = q.normalized()
        aq = math.degrees(math.atan2(d.x, -d.y))
        el = math.degrees(math.asin(max(-1, min(1, d.z))))
        strand = ridge(j * TAU / NA * 33 + 1.4 * n3((math.sin(a * D2R) * 3, math.cos(a * D2R) * 3, 0), 2), 1)
        vol = 0.012 + 0.03 * math.sin(min(1, t * 1.5) * math.pi / 2) * max(0, math.sin(max(0, el) * D2R)) ** 0.7
        off = vol + 0.0075 * (strand - 0.5) * (0.4 + 0.6 * math.sin(math.pi * min(1, t + 0.15)))
        row.append((aq, el, off))
    rows.append(row)
pts = [on for on in rows]
flat_ = [q for r in rows for q in r]
dirs = []
for a, el, off in flat_:
    ar, er = a * D2R, el * D2R
    dirs.append(Vector(hc) + Vector((math.sin(ar) * math.cos(er), -math.cos(ar) * math.cos(er), math.sin(er))) * 0.1)
hit = hug(head, dirs, 0.0, center=hc)
gr = []
for i in range(NE + 1):
    r = []
    for j in range(NA + 1):
        k = i * (NA + 1) + j
        r.append(hit[k] + (hit[k] - Vector(hc)).normalized() * flat_[k][2] * H)
    r[-1] = r[0].copy()
    gr.append(r)
b.add('hair_cap', shell_grid(gr, 0.005 * H), hair, region='head', subdiv=0)

CAP = BVHTree.FromObject(next(o for o in b.parts if o.name == 'hair_cap'), bpy.context.evaluated_depsgraph_get())
rad = lambda p: Vector(p) - Vector(hc)


def lock(path, r, seg=7, fl=0.42, r0=0.75):
    P = [Vector(p) for p in path]
    m = 9
    return rod([catmull(P, i / m) for i in range(m + 1)], [lk(i / m, [(0, r * r0), (0.4, r), (0.8, r * 0.72), (1, r * 0.06)]) * H for i in range(m + 1)], seg, flat=(rad, fl))


# a FRANJA: mechas largas lado a lado, do alto da testa até a sobrancelha, com as pontas em alturas diferentes
fr, fh = [], []
ends_ = [17, 13.5, 16, 12, 15.5, 18.5, 13, 16.5, 12.5, 15, 12, 16.5, 10]
for i, a in enumerate([-51, -43, -34.5, -26, -17.5, -9, -0.5, 8, 16.5, 25, 34, 43, 51]):
    e_ = ends_[i] - (3 if abs(a) > 45 else 0)
    p = [on_head(a * 0.72, 62, 0.04), on_head(a * 0.88, 47, 0.036), on_head(a * 0.97, 32, 0.028), on_head(a + random.uniform(-1.5, 1.5), e_, 0.016)]
    fr.append(lock(p, 0.026 + random.uniform(-0.002, 0.003)))
for a, e_ in ((-39, 11), (-13, 12), (-5, 14.5), (12, 11.5), (29.5, 13), (38, 10)):  # os fios da frente que separam a franja
    p = [on_head(a * 0.76, 58, 0.046), on_head(a * 0.9, 44, 0.042), on_head(a, 29, 0.034), on_head(a + 2.5, e_, 0.021)]
    fh.append(lock(p, 0.0125))
b.add('hair_fringe', merge(*fr), hair, region='head', subdiv=0)
# as DUAS MECHAS compridas dos lados do rosto, até abaixo do queixo
sd_ = []
for s_ in (1, -1):
    for a, el0, ln, r, fw in ((60, 34, 0.300, 0.026, 0.0), (68, 30, 0.335, 0.027, 0.004), (77, 27, 0.27, 0.024, 0.006), (54, 32, 0.22, 0.018, -0.004)):
        p0 = on_head(s_ * a * 0.88, el0 + 16, 0.03)
        p1 = on_head(s_ * a, el0 - 14, 0.026)
        p2 = on_head(s_ * a, -14, 0.022)
        end = Vector((p2.x * (0.93 + random.uniform(-0.02, 0.02)), p2.y - 0.01 * H + fw * H, p1.z - ln * H))
        mid = p2.lerp(end, 0.5) + Vector((s_ * 0.006 * H, -0.004 * H, 0))
        sd_.append(lock([p0, p1, p2, mid, end], r, 7, 0.45))
    a = 64
    p2 = on_head(s_ * a, -10, 0.036)
    fh.append(lock([on_head(s_ * a * 0.9, 44, 0.04), on_head(s_ * a, 18, 0.038), p2, Vector((p2.x * 0.95, p2.y - 0.012 * H, p2.z - 0.15 * H))], 0.0105))
b.add('hair_sides', merge(*sd_), hair, region='head', subdiv=0)
# a nuca: o cabelo solto que escapa do coque, até o ombro (a miniatura e a arte)
np_ = []
for i in range(11):
    a = 108 + i * 14.4
    p0 = on_head(a, 8, 0.004)
    p1 = on_head(a, -16, 0.018)
    ln = 0.13 + 0.03 * math.sin(i * 2.3)
    out = Vector((p1.x, p1.y - hc[1], 0)).normalized()
    np_.append(lock([p0, p1, p1 + Vector((0, 0, -0.07 * H)) - out * 0.012 * H, p1 + Vector((0, 0, -ln * H)) + out * (0.006 + 0.008 * math.sin(i * 1.7)) * H], 0.03, 7, 0.45, 0.3))
b.add('hair_nape', merge(*np_), hair, region='head', subdiv=0)
# o COQUE: um rolo torcido, com voltas, e as pontas que escapam
side1 = BD.cross(Vector((1, 0, 0))).normalized()
side0 = side1.cross(BD).normalized()
C0 = BUN + BD * 0.018 * H
coil = []
for k in range(7):  # gomos do rolo, cada um uma mecha grossa que dá a volta e entra no meio
    a0 = k / 7 * TAU
    P = []
    for q in range(8):
        a = a0 + q / 7 * 2.1
        rr = lk(q / 7, [(0, 0.03), (0.35, 0.058), (0.75, 0.05), (1, 0.014)]) * H
        hh = lk(q / 7, [(0, -0.03), (0.35, 0.0), (0.75, 0.035), (1, 0.046)]) * H
        P.append(C0 + side0 * math.cos(a) * rr + side1 * math.sin(a) * rr + BD * hh)
    coil.append(rod(P, [lk(q / 7, [(0, 0.02), (0.4, 0.03), (1, 0.013)]) * H for q in range(8)], 8))
coil.append(ellipsoid(tuple(C0), (0.055 * H, 0.05 * H, 0.05 * H), 14, 10))
b.add('hair_bun', merge(*coil), hair, region='head', subdiv=0)
ti = []
for a, l_ in ((0.4, 0.075), (1.5, 0.06), (2.6, 0.08), (4.2, 0.07), (5.3, 0.055)):
    o_ = side0 * math.cos(a) + side1 * math.sin(a)
    q0 = C0 + o_ * 0.045 * H + BD * 0.02 * H
    ti.append(rod([q0, q0 + (o_ * 0.6 + BD * 0.4) * l_ * 0.5 * H, q0 + (o_ + BD * 0.15 + Vector((0, 0, -0.2))) * l_ * H], [0.011 * H, 0.008 * H, 0.001 * H], 6))
b.add('hair_wisps', merge(*ti), hair, region='head', subdiv=0)
b.add('hair_lights', merge(*fh), hair_hi, region='head', subdiv=0)

cloth_pass([o for o in b.parts if o.name.startswith('blouse_puff')], ['blouse_liz'], H, amp=0.006, freq=13)
b.export(OUT)
