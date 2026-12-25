"""
DAMIR LUKIC — Escriptas (os Marcados do Kian, Calamidade) — public/models/damir.glb (~1,75 m)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Damir Lukic": a "Miniatura Damir Lukic em Calamidade", a
"… em Combate" e o "Banner de Damir em Calamidade":
  · careca; o FEDORA ROXO de copa vincada e aba larga, com a faixa escura; o TAPA-OLHO no olho ESQUERDO dele, com o cordão;
  · a camisa VINHO de gola alta drapeada, amassada, por cima da calça;
  · o blazer ROXO-ÍNDIGO aberto: o broche dos Lukic na lapela direita, os dois riscos na esquerda, o lenço lilás no bolso e
    as mangas dobradas;
  · a escrita sérvia nas costas da mão direita; calça e sapatos pretos.
A bengala e o caderninho são de código (models/props.js → addDamirProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *
from lukic_common import broche, escrita

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'damir.glb'
random.seed(1975)
PELE, VINHO, VINHO_D, ROXO, ROXO_L, ROXO_D, FORRO, CAL, PRETO, LILAS, CHAPEU, FAIXA = '#dcb9a2', '#4d1027', '#300819', '#3b3570', '#544c93', '#211d44', '#17142c', '#232326', '#141416', '#9a8fdc', '#46367c', '#1b1822'
C = Corpo('damir', (0.98, 1.0, 0.972), PELE, VINHO,
          [(-0.05, 0.158, 0.124), (0.03, 0.156, 0.124), (0.13, 0.156, 0.126), (0.28, 0.168, 0.13), (0.4, 0.184, 0.134), (0.48, 0.181, 0.127), (0.555, 0.135, 0.102), (0.6, 0.088, 0.084), (0.62, 0.08, 0.077)],
          arm_r=(0.056, 0.047, 0.039), leg_r=(0.082, 0.065, 0.051), head_r=(0.131, 0.145, 0.158), peito=0.004, barriga=0.012, dobra=1.7,
          mats=lambda: {'escrita': material('escrita_lukic', '#ffffff', 0.8)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
C.amassa(C.shirt, VINHO, amp=0.0095, per=0.066, puxa=0.6, fase=0.4)
C.vinco = 1.0
T0 = arvores(C.shirt)

# ================================================================ a GOLA ALTA drapeada: dobras em diagonal que descem no peito
gl, NG = [], 96
for i in range(19):
    t = i / 18
    z = 0.735 - 0.235 * t
    r = lk(t, [(0.0, 0.077), (0.08, 0.087), (0.35, 0.088), (0.6, 0.1), (0.8, 0.122), (1.0, 0.13)])
    row = []
    for q in range(NG + 1):
        a = math.pi + q / NG * TAU
        f = max(0.0, math.cos(a))
        zz = z - (0.02 + 0.05 * t) * f
        dob = 0.011 * (ridge((zz * 52 + 1.9 * math.sin(a + 0.5) + 0.8 * n3((math.sin(a) * 2, math.cos(a) * 2, zz * 5), 1.0)), 2) - 0.35) * smoothstep(0.02, 0.25, t)
        c = P(0, 0.004, zz)
        rr = r + dob
        if t > 0.55:  # embaixo assenta na camisa
            s_ = (C.sup(T0, a, min(zz, 0.6), 0.004) - P(0, 0, min(zz, 0.6))).length / H
            rr = rr * (1 - smoothstep(0.55, 0.95, t)) + (s_ + max(0.0, dob) * (1 - smoothstep(0.75, 1.0, t)) - 0.008 * smoothstep(0.85, 1.0, t)) * smoothstep(0.55, 0.95, t)
        row.append(c + Vector((math.sin(a) * rr, -math.cos(a) * rr, 0)) * H)
    gl.append(row)
C.vc('golaAlta', shell_grid(gl, 0.006 * H), VINHO, 'pano', lambda p: {'neck': smoothstep(0.58, 0.68, (p.z - hz) / H), 'chest': 1 - smoothstep(0.58, 0.68, (p.z - hz) / H)}, forte=1.5)

# ================================================================ CALÇA e SAPATOS pretos; a barra da camisa solta por cima
C.calca(CAL, r=(0.09, 0.086, 0.076, 0.067), quadril=(0.165, 0.13, 0.106), barra=0.9, embola=1.2, dobras=1.15)
C.calcado(PRETO, '#0c0c0e', cano=0.012, r_cano=0.052, biqueira='#1d1d21', boca='#232328', larg=0.95, alto_sola=0.02)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())


def cai_(a, z, off):  # cai reta do quadril, sem colar na virilha
    rr = max((C.sup(TQ, a, zz, 0.0) - P(0, 0, zz)).length for zz in (0.08, 0.04, 0.0, -0.02))
    return P(0, 0, z) + D(a) * (rr + (off + 0.006 * math.sin(a * 7 + 1) * smoothstep(0.05, -0.05, z)) * H)


AA = [math.pi + i / 80 * TAU for i in range(81)]
C.vc('barraC', shell_grid([[cai_(a, z + 0.006 * math.sin(a * 3), o_) for a in AA] for z, o_ in ((0.12, -0.004), (0.08, 0.004), (0.03, 0.008), (-0.03, 0.01), (-0.078, 0.009), (-0.084, 0.0))], 0.006 * H), '#5d112f', 'pano', C.WT, forte=1.3)
C.vc('barraCf', rod([cai_(a, -0.066 + 0.006 * math.sin(a * 3), 0.0115) for a in AA], 0.003 * H, 5, caps=False), VINHO_D, 'pano', C.WT)

# ================================================================ BLAZER roxo aberto
C.coat(0.2, 0.17, [(-0.2, 0.98), (0.0, 0.8), (0.2, 0.7), (0.38, 0.66), (0.5, 0.72), (0.6, 0.95)], m['pano'], m['pano'], lap=0.62, thick=0.013, mangas=False, solto=0.02, folds=1.5)
o = C.part('coat')
C.amassa(o, None, amp=0.0062, per=0.085, puxa=0.7, fase=1.4, zona=lambda x, z, a: smoothstep(-0.02, 0.1, z) * (0.35 + 0.65 * smoothstep(0.6, 1.4, abs(a))) + 0.3 * smoothstep(-0.02, -0.1, z), cuts=1)
C.pinta(o, ROXO, 1.7, 0.08)
f0 = lin(FORRO)
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = list(f0) + [1]
for n in ('coatEdge1', 'coatEdge-1', 'coatHem'):
    C.pinta(C.part(n), ROXO_L, 0.6)
TC = arvores(o)
C.lapel(0.585, 0.16, 0.7, m['pano'], m['pano'])
C.collar(m['pano'], m['pano'], a0=0.86, up=-0.01)
for n, c_ in (('lapel1', '#332e63'), ('lapel-1', '#332e63'), ('lapelEdge1', ROXO_L), ('lapelEdge-1', ROXO_L)):
    C.pinta(C.part(n), c_, 0.9)
for o_ in [x for x in b.parts if x.name.startswith('coatCollar')]:
    C.pinta(o_, '#332e63' if 'dge' not in o_.name else ROXO_L, 0.9)
TL = arvores(o, C.part('lapel1'), C.part('lapel-1'))
broche(C, 'broche', TL, -0.95, 0.5, 0.0245)
for i in range(2):  # os dois riscos da lapela esquerda
    C.vc(f'risco{i}', rod([C.sup(TL, 0.86 + 0.036 * i + 0.2 * k / 4, 0.482 - 0.02 * i + 0.012 * k / 4, 0.006) for k in range(5)], 0.0042 * H, 5), '#8a9a92', 'pano', C.WC)
g = [[C.sup(TC, 1.02 + 0.36 * u / 5, 0.372 - 0.011 * v + 0.004 * u / 5, 0.006) for u in range(6)] for v in range(3)]
C.vc('bolsoP', shell_grid(g, 0.006 * H), ROXO_D, 'pano', C.WC)
C.vc('lenco', shell_grid([[C.sup(TC, 1.05 + 0.3 * u / 5, 0.374 + 0.026 * v * (1 - 0.25 * (u % 2)), 0.009) for u in range(6)] for v in (0, 0.5, 1)], 0.005 * H), LILAS, 'pano', C.WC)
for q in (1, -1):  # as abas dos bolsos
    g = [[C.sup(TC, q * (1.28 + 0.5 * (u / 6 - 0.5)), 0.045 - 0.043 * j / 3 - 0.004 * abs(u - 3) / 3, 0.006 + 0.004 * math.sin(math.pi * j / 3)) for u in range(7)] for j in range(4)]
    C.vc(f'aba{q}', shell_grid(g if q > 0 else [r[::-1] for r in g], 0.007 * H), '#332e63', 'pano', C.WC)
    C.vc(f'abaf{q}', rod(g[-1], 0.003 * H, 5), ROXO_L, 'pano', C.WC)
C.vc('botoes', merge(*[ellipsoid(tuple(C.sup(TC, C.gap(z) + 0.09, z, 0.004)), (0.0105 * H, 0.006 * H, 0.0105 * H), 12, 6) for z in (0.13, 0.035)]), PRETO, 'metal', C.WC)
C.vc('costas', rod([C.sup(TC, math.pi, 0.55 - 0.7 * i / 20, 0.003) for i in range(21)], 0.0032 * H, 5), ROXO_D, 'pano', C.WC)
for side in ('L', 'R'):
    e, h = sk['e' + side], sk['hand' + side]
    C.manga(side, ROXO, ate=0.88, r=(0.07, 0.071, 0.067, 0.06), dobras=1.9, target=2600, ombro=0.025, junta=0.037)
    at = lambda t: e.lerp(h, t * 2 - 1)
    ring = lambda t, r, f=0.0: [at(t) + D(q / 26 * TAU) * r * H + UP * 0.006 * H * math.sin(q / 26 * TAU * 2 + f) for q in range(27)]
    C.vc('dobraM' + side, shell_grid([ring(0.79, 0.061), ring(0.795, 0.0685), ring(0.88, 0.069), ring(0.905, 0.066), ring(0.91, 0.052)], 0.008 * H), '#332e63', 'pano', arma(side), forte=1.2)
    C.vc('dobraMf' + side, merge(rod(ring(0.793, 0.069), 0.0036 * H, 5, caps=False), rod(ring(0.895, 0.069), 0.0036 * H, 5, caps=False)), ROXO_L, 'pano', arma(side))
    C.vc('camisaM' + side, shell_grid([ring(0.88, 0.051), ring(0.955, 0.0485), ring(0.96, 0.044)], 0.005 * H), VINHO, 'pano', arma(side))
escrita(C, 'escritaM', 'R', -0.012, 0.075, m['escrita'], a0=-math.pi / 2 - 1.5, a1=-math.pi / 2 + 1.5, mao=True)

# ================================================================ o TAPA-OLHO do olho esquerdo dele
C.hair_tools((0, 90))
c0 = (23, 5)
C.vc('tapaolho', shell_grid([[C.on(c0[0] + math.cos(t) * 13.5 * k, c0[1] - 1 + math.sin(t) * (12.5 if math.sin(t) > 0 else 14.5) * k, o_) for t in [q / 24 * TAU for q in range(25)]] for k, o_ in ((1.0, 0.004), (0.96, 0.011), (0.7, 0.018), (0.35, 0.021), (0.02, 0.0215))], 0.005 * H), '#17171a', 'couro', region='head', var=0.05, forte=0.8)
C.vc('tapaolhoF', rod([C.on(c0[0] + math.cos(t) * 13.7, c0[1] - 1 + math.sin(t) * (12.7 if math.sin(t) > 0 else 14.7), 0.007) for t in [q / 24 * TAU for q in range(25)]], 0.003 * H, 5, caps=False), '#2c2c31', 'couro', region='head')
cord = [(34, 1), (52, -4), (76, -8), (98, -4), (120, 3), (150, 12), (180, 17), (-150, 21), (-120, 25), (-80, 29), (-50, 30), (-20, 25), (4, 16), (13, 12)]
C.vc('tapaolhoC', rod([C.on(*catmull([Vector((a if a > -21 or i < 6 else a, e_, 0)) for i, (a, e_) in enumerate([(a if a >= 0 and i < 7 else a + 360, e_) for i, (a, e_) in enumerate(cord)])], k / 60)[:2], 0.006) for k in range(61)], 0.0042 * H, 5), '#17171a', 'couro', region='head')

# ================================================================ o FEDORA roxo: copa vincada com o belisco, aba larga e a faixa
R_ = Matrix.Rotation(math.radians(-7), 3, 'X') @ Matrix.Rotation(math.radians(5), 3, 'Y')
hat = lambda x, y, z: hc + R_ @ Vector((x * H, y * H, z * H)) + UP * 0.062 * H


def copa(a, t):  # t: 0 = base, 1 = a quina do alto
    k = 1 + 0.025 * math.sin(math.pi * t) - 0.09 * t
    x, y, z = math.sin(a) * 0.141 * k, -math.cos(a) * 0.155 * k, 0.17 * t
    f = math.exp(-((abs(math.atan2(math.sin(a), math.cos(a))) - 0.75) / 0.42) ** 2) * smoothstep(0.25, 1.0, t)
    x *= 1 - 0.3 * f; y *= 1 - 0.13 * f  # o belisco dos dois lados da frente
    z += 0.022 * t * math.cos(a)  # a frente mais alta
    return x, y, z


NH, rows = 72, []
AH = [q / NH * TAU for q in range(NH + 1)]
for t in (0.0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.97, 1.0):
    rows.append([hat(*copa(a, t)) for a in AH])
for k in (0.96, 0.86, 0.7, 0.5, 0.28, 0.06):  # o alto, com o vinco no meio
    r = []
    for a in AH:
        x, y, z = copa(a, 1.0)
        x *= k; y *= k
        z += 0.012 * smoothstep(1.0, 0.8, k) - 0.05 * math.exp(-(x / 0.036) ** 2) * smoothstep(1.0, 0.75, k) * smoothstep(-0.2, -0.06, y) + 0.004
        r.append(hat(x, y, z))
    rows.append(r)
CH = lambda p: lin(CHAPEU).lerp(lin('#261d49'), 0.75 * smoothstep(0.17 * H, 0.06 * H, (R_.inverted() @ (p - hc)).z))
C.vc('copa', shell_grid(rows, 0.006 * H), CH, 'pano', region='head', forte=1.0, var=0.05)
ab = []
for t in (0.0, 0.2, 0.45, 0.7, 0.88, 1.0):
    r = []
    for a in AH:
        w = 0.098 + 0.012 * abs(math.cos(a))
        z = 0.002 - 0.014 * t - 0.016 * t * t * max(0, math.cos(a)) + 0.03 * t * t * math.sin(a) ** 2 + 0.014 * t * t * max(0, -math.cos(a))
        r.append(hat(math.sin(a) * (0.139 + w * t), -math.cos(a) * (0.153 + w * t), z))
    ab.append(r)
C.vc('aba', shell_grid(ab, 0.007 * H), lambda p: lin(CHAPEU).lerp(lin('#2c2256'), 0.5), 'pano', region='head', forte=1.0, var=0.05)
C.vc('abaF', rod(ab[-1], 0.006 * H, 6, caps=False), '#5a4a9a', 'pano', region='head')
fx = [[hat(*[q * s for q, s in zip(copa(a, t), (1.018, 1.018, 1))]) for a in AH] for t in (0.02, 0.05, 0.24, 0.27)]
C.vc('faixaH', shell_grid(fx, 0.004 * H), FAIXA, 'couro', region='head')
C.vc('faixaHf', merge(rod(fx[1], 0.0024 * H, 4, caps=False), rod(fx[2], 0.0024 * H, 4, caps=False)), '#3a3448', 'couro', region='head')
laco = [hat(*[q * s for q, s in zip(copa(1.35 + d, t), (1.045, 1.045, 1))]) for d, t in ((-0.2, 0.05), (-0.2, 0.27), (0.2, 0.27), (0.2, 0.05))]
C.vc('laco', shell_grid([[laco[0], laco[3]], [laco[0].lerp(laco[1], 0.5) + D(1.35) * 0.006 * H, laco[3].lerp(laco[2], 0.5) + D(1.35) * 0.006 * H], [laco[1], laco[2]]], 0.007 * H), '#262230', 'couro', region='head')
cb = hat(*[q * s for q, s in zip(copa(-0.62, 0.15), (1.04, 1.04, 1))])
C.vc('ilhos', C.disco(cb, D(-0.62) + UP * 0.1, 0.014 * H, [(0.45, 0.003), (0.55, 0.006), (0.95, 0.006), (1.0, 0.0)], 18), '#8d8f98', 'metal', region='head', var=0.0)
C.fim(OUT, {'shirt': 7000, 'coat': 9000, 'copa': 3000, 'aba': 2400, 'golaAlta': 4200})
