"""
BORIS LUKIC — Escriptas (os Marcados do Kian, Calamidade) — public/models/boris.glb (~1,90 m, largo)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Boris Lukic": a "Miniatura Boris Lukic em Calamidade" e o
"Banner de Boris em Calamidade":
  · a BOINA marrom estufada, de gomos, com a pala curta; o cabelo grisalho curto aparecendo dos lados e na nuca;
  · a gola alta PRETA, amassada, com a barriga;
  · o sobretudo CINZA-ESVERDEADO aberto até o joelho: gola larga, o broche dos Lukic e os dois riscos na lapela esquerda; a
    manga esquerda enrolada no antebraço, com a ESCRITA sérvia tatuada do antebraço às costas da mão;
  · calça cáqui-marrom e sapatos pretos.
A gadanha, a Foice Amaldiçoada e o Elmo Sangrento são de código (models/props.js → addBorisProps); a boina é prop_boina para
o Elmo não ficar com ela por dentro.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *
from lukic_common import broche, escrita

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'boris.glb'
random.seed(41)
PELE, MALHA, CASACO, CASACO_L, CASACO_D, FORRO, CAL, PRETO, BOINA, BOINA_D, CINZA = '#d3a68c', '#1f1f23', '#5e645d', '#7d847a', '#3c413b', '#262a27', '#5f4a30', '#18181a', '#6a533a', '#3c2d20', '#b9b7b0'
C = Corpo('boris', (1.05, 1.12, 1.055), PELE, MALHA,
          [(-0.05, 0.176, 0.142), (0.03, 0.175, 0.145), (0.13, 0.176, 0.148), (0.28, 0.186, 0.146), (0.4, 0.2, 0.146), (0.48, 0.197, 0.137), (0.555, 0.148, 0.11), (0.6, 0.096, 0.09), (0.62, 0.086, 0.082)],
          arm_r=(0.064, 0.055, 0.045), leg_r=(0.09, 0.072, 0.056), head_r=(0.135, 0.147, 0.158), peito=0.006, barriga=0.02, dobra=1.7, neck_r=0.066,
          mats=lambda: {'escrita': material('escrita_boris', '#ffffff', 0.8)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
C.amassa(C.shirt, MALHA, amp=0.0095, per=0.066, puxa=0.6, fase=2.1)
C.vinco = 1.0
T0 = arvores(C.shirt)

# ================================================================ a GOLA ALTA preta dobrada
gl, NG = [], 72
for z, r in ((0.57, 0.108), (0.6, 0.1), (0.635, 0.096), (0.67, 0.09), (0.7, 0.087), (0.708, 0.092), (0.7, 0.1), (0.665, 0.103), (0.63, 0.104), (0.618, 0.097)):
    gl.append([P(math.sin(a) * r, -math.cos(a) * r + 0.004, z - 0.018 * max(0, math.cos(a)) + 0.004 * math.sin(a * 3 + z * 30)) for a in [math.pi + q / NG * TAU for q in range(NG + 1)]])
C.vc('golaAlta', shell_grid(gl, 0.005 * H), MALHA, 'pano', lambda p: {'neck': 0.7, 'chest': 0.3}, forte=1.5)

# ================================================================ CALÇA cáqui, SAPATOS pretos; a barra da malha por cima
C.calca(CAL, r=(0.098, 0.094, 0.084, 0.074), quadril=(0.184, 0.15, 0.116), barra=0.9, embola=1.3, dobras=1.3)
C.calcado(PRETO, '#0d0d0f', cano=0.014, r_cano=0.056, biqueira='#212124', boca='#29292d', larg=1.02, alto_sola=0.022)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())


def cai_(a, z, off):
    rr = max((C.sup(TQ, a, zz, 0.0) - P(0, 0, zz)).length for zz in (0.08, 0.04, 0.0, -0.02))
    return P(0, 0, z) + D(a) * (rr + (off + 0.006 * math.sin(a * 6 + 2) * smoothstep(0.05, -0.08, z)) * H)


AA = [math.pi + i / 80 * TAU for i in range(81)]
C.vc('barraC', shell_grid([[cai_(a, z + 0.006 * math.sin(a * 3 + 1), o_) for a in AA] for z, o_ in ((0.12, -0.004), (0.08, 0.004), (0.03, 0.008), (-0.03, 0.01), (-0.078, 0.009), (-0.084, 0.0))], 0.006 * H), '#1b1b1f', 'pano', C.WT, forte=1.3)
C.vc('barraCf', rod([cai_(a, -0.058 + 0.006 * math.sin(a * 3 + 1), 0.0115) for a in AA], 0.003 * H, 5, caps=False), '#34343a', 'pano', C.WT)

# ================================================================ SOBRETUDO cinza-esverdeado
C.coat(0.5, 0.36, [(-0.5, 0.8), (-0.2, 0.72), (0.0, 0.68), (0.2, 0.64), (0.38, 0.62), (0.5, 0.7), (0.6, 0.92)], m['pano'], m['pano'], lap=0.62, thick=0.014, mangas=False, solto=0.018, folds=1.7)
o = C.part('coat')
C.amassa(o, None, amp=0.0062, per=0.085, puxa=0.7, fase=3.1, zona=lambda x, z, a: smoothstep(-0.02, 0.1, z) * (0.35 + 0.65 * smoothstep(0.6, 1.4, abs(a))) + 0.3 * smoothstep(-0.02, -0.1, z), cuts=1)
C.pinta(o, CASACO, 1.7, 0.09, barra=(-0.2, -0.5, '#4d524b'))
f0 = lin(FORRO)
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = list(f0) + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), CASACO_D, 0.6)
TC = arvores(o)
C.lapel(0.585, 0.14, 0.8, m['pano'], m['pano'])
C.gola('golaC', '#6a7068', CASACO_L, [(0.6, 0.126, 0.118, 0.03), (0.655, 0.11, 0.11, 0.02), (0.676, 0.118, 0.12, 0.02), (0.655, 0.158, 0.154, 0.035), (0.59, 0.204, 0.186, 0.07)], a0=0.86, thick=0.011)
for q in (1, -1):
    C.pinta(C.part(f'lapel{q}'), '#6a7068', 1.0)
    C.pinta(C.part(f'lapelEdge{q}'), CASACO_L, 0.4)
TL = arvores(o, C.part('lapel1'), C.part('lapel-1'), C.part('golaC'))
broche(C, 'broche', TL, 0.92, 0.515, 0.026, off=0.012)
for i in range(2):
    C.vc(f'risco{i}', rod([C.sup(TL, 0.86 + 0.04 * i + 0.17 * k / 4, 0.4 - 0.022 * i + 0.014 * k / 4, 0.006) for k in range(5)], 0.0045 * H, 5), '#8fa05c', 'pano', C.WC)
C.vc('bolsoP', shell_grid([[C.sup(TC, 1.1 + 0.36 * u / 5, 0.33 - 0.013 * v + 0.004 * u / 5, 0.006) for u in range(6)] for v in range(3)], 0.006 * H), CASACO_D, 'pano', C.WC)
for q in (1, -1):
    g = [[C.sup(TC, q * (1.22 + 0.55 * (u / 6 - 0.5)), 0.05 - 0.05 * j / 3 - 0.004 * abs(u - 3) / 3, 0.006 + 0.004 * math.sin(math.pi * j / 3)) for u in range(7)] for j in range(4)]
    C.vc(f'aba{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.007 * H), '#6a7068', 'pano', C.WC)
    C.vc(f'abaf{q}', rod(g[-1], 0.0032 * H, 5), CASACO_L, 'pano', C.WC)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TC, C.gap(z) + 0.1, z, 0.004)), (0.0115 * H, 0.006 * H, 0.0115 * H), 12, 6) for z in (0.12, 0.02, -0.09)]), '#1f221f', 'metal', C.WC)
C.vc('costas', rod([C.sup(TC, math.pi, 0.55 - 0.66 * i / 20, 0.003) for i in range(21)], 0.0034 * H, 5), CASACO_D, 'pano', C.WC)
C.vc('fenda', rod([r[28] + D(math.pi) * 0.012 * H for r, z in zip(C.grid, C.gridz) if z < -0.12], 0.006 * H, 6), CASACO_D, 'pano', C.WS)
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    fim = 0.63 if side == 'L' else 0.9
    C.manga(side, CASACO, ate=fim, r=(0.079, 0.08, 0.075, 0.068), dobras=2.0, target=2600, ombro=0.026, junta=0.04)
    at = lambda t: e.lerp(h, t * 2 - 1)
    ring = lambda t, r, f=0.0: [at(t) + D(q / 26 * TAU) * r * H + UP * 0.008 * H * math.sin(q / 26 * TAU * 2 + f) for q in range(27)]
    voltas = ((fim - 0.05, 0.075), (fim + 0.01, 0.0765), (fim + 0.065, 0.073)) if side == 'L' else ((fim - 0.03, 0.0675),)
    for i, (t, r) in enumerate(voltas):  # as voltas da manga enrolada
        w = 0.055 if side == 'L' else 0.1
        C.vc(f'dobraM{side}{i}', shell_grid([ring(t - w / 2, r - 0.009, i), ring(t - w / 2 + 0.008, r, i), ring(t + w / 2 - 0.012, r + 0.001, i), ring(t + w / 2, r - 0.004, i), ring(t + w / 2 + 0.003, r - 0.014, i)], 0.008 * H), '#6a7068' if i % 2 == 0 else '#565c55', 'pano', arma(side), forte=1.2)
        C.vc(f'dobraMf{side}{i}', rod(ring(t + w / 2 - 0.006, r + 0.001, i), 0.0036 * H, 5, caps=False), CASACO_L, 'pano', arma(side))
escrita(C, 'escritaA', 'L', 0.68, 0.99, m['escrita'])
escrita(C, 'escritaM', 'L', -0.012, 0.07, m['escrita'], a0=math.pi / 2 - 1.5, a1=math.pi / 2 + 1.5, mao=True)

# ================================================================ CABELO grisalho curto embaixo da boina
C.hair_tools((180, 60))
low = lambda a: lk(abs(a), [(0, 40), (40, 34), (58, 14), (70, 2), (92, 0), (108, -14), (128, -26), (180, -34)])
C.calota(low, '#8f8d88', 0.004)
F = []
for c_ in range(5):  # fios curtos penteados para trás e para baixo, em camadas
    n = 46
    for k in range(n):
        a = 58 + 244 * (k + random.uniform(-0.4, 0.4)) / (n - 1)
        a = a if a <= 180 else a - 360
        e_ = low(a) + 34 - c_ * 7.5 + random.uniform(-3, 3)
        s_ = random.uniform(5, 13) * (1 if a > 0 else -1) * smoothstep(180, 120, abs(a))
        F.append(C.lock([C.on(a, e_, 0.005), C.on(a + s_ * 0.45, e_ - 9, 0.0135 - 0.0012 * c_), C.on(a + s_, max(e_ - 20, low(a + s_) - 3), 0.004)], 0.0086 * random.uniform(0.8, 1.2), 5, 0.5, r0=0.5, m=7, tip=0.03))
random.shuffle(F)
for i, t_ in enumerate((CINZA, '#94918a', '#cdcbc4')):
    C.cabelo(F[i::3], t_, nome=f'cabelo{i}', raiz='#6d6b67')

# ================================================================ a BOINA de gomos, estufada, com a pala
R_ = Matrix.Rotation(math.radians(-5), 3, 'X')
cap = lambda x, y, z: hc + R_ @ Vector((x * H, y * H, z * H)) + UP * 0.05 * H
NB = 96
AB = [q / NB * TAU for q in range(NB + 1)]
rows = []
for r, z, dy in ((0.0, -0.004, 0.0), (0.06, -0.002, 0.0), (0.24, 0.014, 0.0), (0.4, 0.042, 0.002), (0.45, 0.075, 0.004), (0.36, 0.108, 0.008), (0.16, 0.136, 0.01), (-0.16, 0.155, 0.01), (-0.5, 0.166, 0.008), (-0.8, 0.17, 0.006), (-0.985, 0.171, 0.004)):
    row = []
    for a in AB:
        k = 1 + r * (0.8 + 0.25 * max(0, -math.cos(a)) + 0.12 * math.sin(a) ** 2)
        gomo = 0.006 * (abs(math.sin(a * 4)) ** 0.5 - 0.6) * smoothstep(0.02, 0.07, z)
        cai = 0.03 * max(0, math.cos(a)) * smoothstep(0.05, 0.17, z) * max(0, k) if r > -0.9 else 0  # a frente deita na pala
        k *= 1 + gomo * 4
        row.append(cap(math.sin(a) * 0.138 * k, -math.cos(a) * 0.151 * k + dy, z - cai + 0.004 * n3((math.sin(a) * 2, math.cos(a) * 2, z * 9), 1.0)))
    rows.append(row)
BO = lambda p: lin(BOINA_D).lerp(lin(BOINA), smoothstep(0.05 * H, 0.17 * H, (p - hc).z))
ps = [shell_grid(rows, 0.006 * H)]
tg = lambda n, part, cor, mat='pano', **k: C.vc(n, part, cor, mat, region='head', **k)
partes = [('prop_boina', ps[0], BO)]
pala = []
for t in (0.0, 0.3, 0.65, 1.0):
    pala.append([cap(math.sin(a) * (0.143 + 0.02 * t), -math.cos(a) * (0.153 + 0.075 * t * max(0.0, math.cos(a * 1.05)) ** 0.7), 0.004 - 0.03 * t * max(0, math.cos(a))) for a in [-1.35 + 2.7 * i / 30 for i in range(31)]])
costura = [rod([rows[i][q] + (rows[i][q] - hc).normalized() * 0.004 * H for i in range(3, 11)], 0.0026 * H, 4) for q in range(0, NB, NB // 8)]
faixa = [[cap(math.sin(a) * 0.1435, -math.cos(a) * 0.1565, z) for a in AB] for z in (-0.012, 0.012)]
o = tg('prop_boina', merge(ps[0], shell_grid(faixa, 0.006 * H), shell_grid(pala, 0.008 * H), rod(pala[-1], 0.0052 * H, 6), *costura, ellipsoid(tuple(cap(0, 0.004, 0.175)), (0.014 * H, 0.014 * H, 0.006 * H), 10, 5)), BO, forte=1.0, var=0.08)
cor0 = [tuple(c.color) for c in o.data.color_attributes['Col'].data]
n0 = len(ps[0][0]) + len(shell_grid(faixa, 0.006 * H)[0])
for i, c in enumerate(o.data.color_attributes['Col'].data):  # a pala e as costuras, mais escuras
    if n0 <= i < n0 + len(shell_grid(pala, 0.008 * H)[0]) + 400 or i < n0 and i >= len(ps[0][0]):
        c.color = tuple(q * 0.62 for q in cor0[i][:3]) + (1,)
C.fim(OUT, {'shirt': 7000, 'coat': 9000, 'prop_boina': 5200, 'golaAlta': 2600})
