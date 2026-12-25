"""
TRISTAN MONTEIRO (Desconjuração) — public/models/tristan.glb
Refeito DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki ("Miniatura Tristan", "armado", a promocional e a da Pt. 1):
  · cabelo castanho em camadas, repartido no meio, em ondas que cobrem o alto das orelhas e viram a ponta na nuca; um fio solto de cada
    lado da testa; barba por fazer;
  · regata cinza CANELADA de V fundo, larga na cintura; peito, pescoço e braços com as queimaduras vermelhas (texturas);
  · a jaqueta de aviador só APOIADA nos ombros: couro castanho, gola larga de pelego creme que desce pelas duas beiradas, forro de pelego,
    mangas vazias penduradas por fora dos braços;
  · calça verde-oliva escura justa, amassada no tornozelo; sapato castanho de sola grossa.
A Glock, o molotov, a lança e os tanques do lança-chamas são de código (models/props.js → addTristanProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'tristan.glb'
random.seed(1987)
R_ = random.uniform
PELE, REGATA, REGATA_D, COURO, COURO_D, PELO, PELO_D, CAL, CAL_D = '#d0a088', '#4d5254', '#33373a', '#4e4030', '#261d15', '#c4b9a8', '#85786a', '#3a392b', '#211f17'
C = Traje('tristan', (1.05, 1.1, 1.05), PELE, None, [(-0.05, 0.16, 0.12), (0.12, 0.15, 0.11), (0.34, 0.18, 0.13), (0.5, 0.19, 0.12), (0.6, 0.11, 0.085), (0.66, 0.075, 0.066)], nu=True,
          arm_r=(0.07, 0.06, 0.047), leg_r=(0.086, 0.068, 0.053), head_r=(0.133, 0.146, 0.16), neck_r=0.066,
          mats=lambda: {'skin': material('skin_tristan', PELE, 0.8), 'face': material('face_tristan', '#ffffff', 0.8), 'tronco': material('skin_torso_tristan', '#ffffff', 0.8), 'bracos': material('arms_tristan', '#ffffff', 0.8)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P

# ================================================================ TRONCO magro e forte
C.tira_peca('shirt')
J = Clay(0.05)
E = lambda x, y, z, rx, ry, rz, **k: J.ell(tuple(P(x, y, z)), (rx * H, ry * H, rz * H), **k)
E(0, 0.0, -0.03, 0.158, 0.118, 0.1)
E(0, 0.0, 0.12, 0.158, 0.11, 0.19)
E(0, 0.004, 0.36, 0.178, 0.126, 0.2)
J.chain([P(-0.25, 0.01, 0.565), P(-0.1, 0.0, 0.57), P(0.1, 0.0, 0.57), P(0.25, 0.01, 0.565)], [0.054 * H, 0.066 * H, 0.066 * H, 0.054 * H])
J.chain([P(0, 0.008, 0.56), P(0, 0.003, 0.66), P(0, -0.004, 0.76)], [0.078 * H, 0.069 * H, 0.068 * H], k=0.03)
for s in (1, -1):
    E(s * 0.092, -0.07, 0.456, 0.1, 0.05, 0.08, k=0.03)  # peitoral
    E(s * 0.09, 0.088, 0.45, 0.08, 0.042, 0.1, k=0.03)         # escápula
    J.chain([P(s * 0.028, 0.026, 0.71), P(s * 0.11, 0.02, 0.638), P(s * 0.23, 0.01, 0.596)], [0.043 * H, 0.043 * H, 0.045 * H], k=0.04)
    J.chain([P(s * 0.02, -0.074, 0.563), P(s * 0.1, -0.07, 0.585), P(s * 0.21, -0.03, 0.604)], [0.0145 * H, 0.0145 * H, 0.013 * H], k=0.016)  # clavícula
    J.chain([P(s * 0.068, 0.0, 0.76), P(s * 0.045, -0.044, 0.655), P(s * 0.014, -0.072, 0.566)], [0.0165 * H, 0.015 * H, 0.011 * H], k=0.015)  # o cordão do pescoço


def musculo(p):
    x, z, v, g = abs(p.x) / H, (p.z - hz) / H, 0.0, lambda q, w: math.exp(-(q / w) ** 2)
    if p.y < 0:
        v -= 0.007 * g(x, 0.01) * smoothstep(0.3, 0.38, z) * smoothstep(0.55, 0.48, z)
        v -= 0.005 * g(z - 0.565, 0.016) * g(x, 0.02)
    return v * H


C.tronco_nu(J, m['tronco'], musculo, target=4800)

# ================================================================ BRAÇOS nus com as queimaduras
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    S, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    o = C.braco(side, (0.08, 0.069, 0.056, 0.043), nome='braco', ate=0.985, junta=0.043)
    o.data.materials.clear(); o.data.materials.append(m['bracos'])
    M_ = [(S + Vector((s * 0.028, -0.01, -0.03)) * H, 0.075, 0.012), (S.lerp(e, 0.58) + Vector((0, -0.05, 0)) * H, 0.058, 0.013), (S.lerp(e, 0.5) + Vector((s * 0.01, 0.05, 0)) * H, 0.065, 0.009), (e.lerp(h, 0.24) + Vector((s * 0.026, -0.02, 0)) * H, 0.055, 0.012),
          (S.lerp(e, 0.3) + Vector((s * 0.06, -0.02, 0)) * H, 0.03, -0.006), (e + Vector((0, -0.045, 0)) * H, 0.033, -0.006)]
    relief(o, lambda p: sum(k * H * math.exp(-((p - c).length / (r * H)) ** 2) for c, r, k in M_))
    C.uv_braco(o, side)
    C.corta(o, lambda c: c.x * s < 0.2 * H)

# ================================================================ CALÇA verde-oliva, amassada no tornozelo; o SAPATO de sola grossa
FR = C.CALCA + [([(1.8, 0.8), (0.4, 0.825), (-1.2, 0.81)], 0.01, 0.012), ([(-1.8, 0.875), (-0.2, 0.9), (1.4, 0.885)], 0.01, 0.012), ([(2.2, 0.83), (3.2, 0.86), (4.3, 0.84)], 0.01, 0.011)]
C.jeans(CAL, CAL_D, r=(0.098, 0.091, 0.0735, 0.067, 0.059), quadril=(0.17, 0.132, 0.106), bum=0.084, fim=0.925, dobras=1.2, tracos=FR, tras=False, bolsos=False, cos=(-0.035, 0.03))
C.calcado('#6e5b40', '#352a22', cano=0.035, biqueira='#7d684a', cadarco=None, r_cano=0.05, boca='#574733', alto_sola=0.032)
for side in ('L', 'R'):  # a costura em U no peito do sapato
    f, TB = sk['foot' + side], arvores(C.part('bota' + side))
    pts = [Vector((f.x + x * H, f.y + y * H, 0)) for x, y in ((0.034, -0.03), (0.036, -0.075), (0.026, -0.112), (0.0, -0.126), (-0.026, -0.112), (-0.036, -0.075), (-0.034, -0.03))]
    al = [(q, max((h_[0].z for h_ in (T.ray_cast(Vector((q.x, q.y, f.z + 0.3 * H)), -UP) for T in TB) if h_[0] is not None), default=f.z)) for q in [catmull(pts, i / 24) for i in range(25)]]
    C.vc('costura' + side, rod([Vector((q.x, q.y, z + 0.0015 * H)) for q, z in al], 0.0034 * H, 4), '#3d3128', 'couro', lambda p, g='k' + side: auto_weights(sk, p, g))

# ================================================================ a REGATA canelada: V fundo, cavas grandes, sobra na cintura
TT = arvores(C.shirt, C.quadril)
top = lambda a: lk(abs(a), [(0, 0.385), (0.1, 0.395), (0.4, 0.475), (0.68, 0.56), (0.76, 0.588), (0.94, 0.588), (1.05, 0.52), (1.25, 0.43), (1.57, 0.385), (1.85, 0.415), (2.08, 0.5), (2.24, 0.585), (2.5, 0.588), (2.75, 0.555), (3.15, 0.54)])
NA, NZ = 112, 26
_elip = lambda a, rx, ry: 1 / math.sqrt((math.sin(a) / rx) ** 2 + (math.cos(a) / ry) ** 2)


def fol(a, z):  # colada no peito; daí para baixo cai reta, sem acompanhar a cintura
    solto = _elip(a, 0.179, 0.139) - C.raio(TT, a, z)
    return 0.007 + max(0.0, solto) * smoothstep(0.4, 0.3, z) + 0.003 * math.sin(a * 5 + 1) * smoothstep(0.1, -0.06, z)


linha = lambda i: math.pi + TAU * i / NA
rows = []
for j in range(NZ + 1):
    t = j / NZ
    r = []
    for i in range(NA + 1):
        a = linha(i)
        z1 = top(math.atan2(math.sin(a), math.cos(a)))
        z = z1 + (-0.075 + 0.008 * math.sin(a * 3) - z1) * t
        r.append(C.sup(TT, a, z, fol(a, z)))
    rows.append(r)
C.vc('regata', shell_grid(rows, 0.006 * H), REGATA, 'pano', C.WS, forte=1.4, var=0.06)
RG = C.part('regata')
C.pregas(RG, [([(-0.9, 0.36), (-0.2, 0.31), (0.5, 0.33)], 0.012, 0.011), ([(1.1, 0.27), (0.4, 0.215), (-0.4, 0.24)], 0.013, 0.013), ([(-1.2, 0.22), (-0.5, 0.155), (0.4, 0.17)], 0.013, 0.013), ([(1.3, 0.16), (0.6, 0.095), (-0.2, 0.11)], 0.014, 0.014),
               ([(-1.3, 0.1), (-0.5, 0.035), (0.4, 0.05)], 0.014, 0.014), ([(1.2, 0.05), (0.5, -0.01), (-0.3, 0.0)], 0.013, 0.012), ([(1.7, 0.25), (2.4, 0.17), (3.2, 0.2)], 0.014, 0.013), ([(-1.7, 0.16), (-2.4, 0.08), (-3.2, 0.1)], 0.014, 0.013), ([(1.6, 0.05), (2.4, -0.01), (3.1, 0.01)], 0.014, 0.012)], REGATA, forte=1.5)
bpy.context.view_layer.update()
TR = arvores(RG)
nerv = [-math.pi + TAU * (i + 0.5) / 28 for i in range(28)]
C.vc('canelado', merge(*[rod([C.sup(TR, a, z, 0.0004) for z in [top(a) - 0.012 + (-0.066 - top(a) + 0.012) * k / 13 for k in range(14)]], 0.0022 * H, 3, caps=False) for a in nerv]), REGATA_D, 'pano', C.WS, var=0.05)
C.vc('vies', merge(rod([p + (p - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.001 * H for p in rows[0]], 0.0062 * H, 5, caps=False), rod(rows[-1], 0.0058 * H, 5, caps=False)), REGATA_D, 'pano', C.WS)
TS = arvores(C.shirt, C.part('bracoL'), C.part('bracoR'))
for s in (1, -1):  # a alça por cima do ombro
    g = []
    for x0, x1, x2 in ((0.094, 0.11, 0.084), (0.11, 0.124, 0.102), (0.128, 0.138, 0.124), (0.144, 0.15, 0.143)):
        fr, tr = Vector((s * x0, -0.13, 0)), Vector((s * x2, 0.13, 0))
        l = [C.sup(TT, math.atan2(s * x0, 0.094), zz, 0.009) for zz in (0.565, 0.59)]
        l += [P(s * (x1 + (x0 - x1) * abs(y) / 0.08), y, C.topo(TS, s * x1, y, 0.63) + 0.008) for y in (-0.06, -0.03, 0.0, 0.03, 0.06)]
        g.append(l + [C.sup(TT, math.atan2(s * x2, -0.1), zz, 0.009) for zz in (0.59, 0.565)])
    C.vc(f'alca{s}', shell_grid([[catmull(l, i / 18) for i in range(19)] for l in g], 0.006 * H), REGATA, 'pano', C.WC)
    C.vc(f'alcaV{s}', merge(*[rod([catmull(l, i / 18) for i in range(19)], 0.0055 * H, 4) for l in (g[0], g[-1])]), REGATA_D, 'pano', C.WC)
C.corta(C.shirt, lambda c: (c.z - hz) / H < min(top(math.atan2(c.x, -c.y)) - 0.05, 0.4))
C.corta(C.quadril, lambda c: (c.z - hz) / H > -0.03)

# ================================================================ a JAQUETA apoiada nos ombros
def pj(p):  # segue o peito; por cima do deltoide acompanha um pouco o braço, para ele não furar o couro
    w = dict(C.WC(p))
    k = 0.42 * smoothstep(0.2, 0.33, abs(p.x) / H) * smoothstep(0.3, 0.52, (p.z - hz) / H)
    if k > 0:
        w = {q: v * (1 - k) for q, v in w.items()}
        g = 's' + ('L' if p.x > 0 else 'R')
        w[g] = w.get(g, 0) + k
    return w


vao = lambda z: lk(z, [(-0.1, 1.98), (0.2, 1.95), (0.34, 1.82), (0.45, 1.45), (0.54, 1.05), (0.62, 0.8), (0.67, 0.62)])
PJ = [(0.68, 0.098, 0.1), (0.672, 0.15, 0.125), (0.655, 0.23, 0.15), (0.628, 0.31, 0.168), (0.585, 0.358, 0.178), (0.52, 0.376, 0.185), (0.43, 0.358, 0.19), (0.33, 0.318, 0.19), (0.2, 0.292, 0.19), (0.05, 0.282, 0.196), (-0.09, 0.276, 0.202)]
gr = C.solta('jaqueta', COURO, PJ, fim=lambda a: -0.085 + 0.012 * math.cos(a * 2), vao=vao, dobra=0.016, nd=9, thick=0.012, n=104, m=38, mat='couro', wf=pj, seed=6)
JQ = C.part('jaqueta')
for v in JQ.data.vertices:  # nada do ombro por cima do couro
    x, y, z = v.co.x / H, v.co.y / H, (v.co.z - hz) / H
    if z > 0.5 and abs(x) < 0.34:
        tp = C.topo(TS, x, y)
        if tp is not None and z < tp + 0.02:
            v.co.z = hz + (tp + 0.02) * H
C.pregas(JQ, [([(1.35, 0.52), (1.9, 0.43), (2.5, 0.42)], 0.015, 0.016), ([(-1.35, 0.5), (-1.9, 0.4), (-2.6, 0.4)], 0.015, 0.016), ([(1.6, 0.34), (2.2, 0.26), (2.9, 0.28)], 0.016, 0.016), ([(-1.6, 0.31), (-2.2, 0.22), (-3.0, 0.24)], 0.016, 0.016),
               ([(1.7, 0.16), (2.4, 0.09), (3.1, 0.11)], 0.016, 0.015), ([(-1.7, 0.13), (-2.4, 0.05), (-3.0, 0.08)], 0.016, 0.015), ([(2.7, 0.56), (2.95, 0.48), (3.05, 0.36)], 0.014, 0.012), ([(-2.6, 0.55), (-2.85, 0.45), (-2.95, 0.34)], 0.014, 0.012)], COURO, forte=1.5)
for v, c in zip(JQ.data.vertices, JQ.data.color_attributes['Col'].data):  # o forro é de pelego
    if v.normal.x * v.co.x + v.normal.y * (v.co.y - 0.0) < 0 and (v.co.z - hz) / H < 0.6:
        c.color = [q * (0.75 + 0.25 * n3(v.co * 60, 1.0)) for q in lin(PELO)[:3]] + [1]
bpy.context.view_layer.update()
TJ = arvores(JQ)
R_J = lambda a, z, o_=0.0015: C.sup(TJ, a, z, o_)
C.vc('jqCosturas', merge(rod([R_J(1.55 + (TAU - 3.1) * q / 34, 0.47 + 0.02 * math.cos(q / 34 * TAU)) for q in range(35)], 0.004 * H, 4), rod([R_J(math.pi, z) for z in (0.45, 0.3, 0.15, 0.02)], 0.0036 * H, 4),
                      *[rod([R_J(s * a, z) for a, z in ((2.35, 0.46), (2.45, 0.3), (2.5, 0.15), (2.52, 0.02))], 0.0034 * H, 4) for s in (1, -1)]), COURO_D, 'couro', pj)
hem = gr[-1]
C.vc('jqBarra', shell_grid([[p + (p - P(0, 0, 0)).to_2d().to_3d().normalized() * d_ * H + UP * z * H for p in hem] for d_, z in ((0.004, 0.045), (0.011, 0.036), (0.011, -0.012), (0.002, -0.02))], 0.006 * H), COURO_D, 'pano', pj, forte=1.3)
C.vc('jqBarraN', merge(*[rod([p + (p - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.0125 * H + UP * z * H for z in (0.032, -0.01)], 0.003 * H, 3) for p in hem[::3]]), COURO, 'pano', pj)

# o PELEGO: a gola larga deitada em volta do pescoço e as duas beiradas até a barra; ondulado e com tufos na borda
NG = 60
GA = [[] for _ in range(6)]
for i in range(NG + 1):
    u = -1 + 2 * i / NG
    a = math.pi + u * (math.pi - 0.66)
    f = smoothstep(0.62, 1.0, abs(u))
    for j, (r, z, dz) in enumerate(((0.094, 0.62, 0.035), (0.107, 0.7, 0.045), (0.135, 0.712, 0.045), (0.192, 0.69, 0.04), (0.252, 0.655, 0.045), (0.274, 0.628, 0.045))):
        rx, ry = r * (1.12 if j > 2 else 1.0), r * (0.92 if j > 2 else 1.0) * (0.86 if j == 5 else 1)
        x, y = math.sin(a) * rx, -math.cos(a) * ry
        zz = z - dz * f
        if j > 2:
            tp = C.topo(TJ + TS, x, y)
            zz = max(zz, tp + (0.03, 0.028, 0.012)[j - 3]) if tp is not None else zz
        GA[j].append(P(x, y, zz))
C.vc('golaP', shell_grid(GA, 0.02 * H), PELO, 'pano', C.WC, sub=1)
C.pelego('golaP', PELO, PELO_D)
for s, col in ((1, 0), (-1, -1)):
    beira = [r[col] for r in gr if (r[col].z - hz) / H < 0.625]
    beira = [catmull(beira, i / 30) for i in range(31)]
    larg = lambda t: lk(t, [(0, 0.085), (0.18, 0.078), (0.4, 0.044), (1, 0.03)])
    L_ = []
    for q in (-0.35, 0.1, 0.6, 1.0):  # vira por fora da jaqueta: da beirada para trás
        L_.append([Vector((p.x, p.y, p.z)) + Vector((s * math.cos(1.3) * 0.2, 1, 0)).normalized() * larg(i / 30) * q * 1.6 * H + Vector((s, -0.25, 0)).normalized() * (0.016 * math.sin(math.pi * min(1, max(0, (q + 0.35) / 1.35))) + 0.002) * H for i, p in enumerate(beira)])
    C.vc(f'beiraP{s}', shell_grid(L_[::-s], 0.016 * H), PELO, 'pano', pj, sub=1)
    C.pelego(f'beiraP{s}', PELO, PELO_D, 0.8)
    # a lapela de couro: a ponta que dobra por cima do pelego na altura do peito
    q0, q1, q2 = beira[5], beira[10], beira[13]
    fora = Vector((s, -0.55, 0)).normalized()
    C.vc(f'lapela{s}', shell_grid([[q0 + fora * 0.022 * H, q0 + fora * 0.03 * H + Vector((s * 0.05, 0.05, -0.01)) * H], [q1 + fora * 0.026 * H + Vector((-s * 0.006, -0.012, 0)) * H, q1 + fora * 0.032 * H + Vector((s * 0.035, 0.05, 0.012)) * H], [q2 + fora * 0.018 * H, q2 + fora * 0.026 * H + Vector((s * 0.03, 0.06, 0.03)) * H]], 0.008 * H), COURO, 'couro', pj, sub=1, forte=1.2)

# as MANGAS vazias, penduradas por fora
for s in (1, -1):
    pts = [P(s * 0.325, 0.035, 0.575), P(s * 0.37, 0.075, 0.48), P(s * 0.372, 0.105, 0.32), P(s * 0.358, 0.115, 0.15), P(s * 0.352, 0.105, -0.03)]
    ax = [catmull(pts, i / 22) for i in range(23)]
    RR = [lk(i / 22, [(0, 0.05), (0.2, 0.062), (0.55, 0.056), (0.8, 0.05), (1, 0.053)]) for i in range(23)]
    rg = [[c + Vector((math.cos(q / 20 * TAU) * r * 0.62, math.sin(q / 20 * TAU) * r * 1.12, 0)) * H + UP * H * 0.003 * math.sin(q / 20 * TAU * 2 + i) + Vector((1, 0, 0)) * H * 0.006 * math.sin(i * 0.95 + q / 20 * TAU) for q in range(21)] for i, (c, r) in enumerate(zip(ax, RR))]
    o = C.solda(C.vc(f'mangaV{s}', shell_grid(rg, 0.007 * H), COURO, 'couro', pj, forte=1.5))
    cv = rg[-1]
    C.vc(f'punhoP{s}', shell_grid([[p + UP * z * H + (p - ax[-1]).normalized() * d_ * H for p in cv] for z, d_ in ((0.035, 0.004), (0.028, 0.014), (-0.008, 0.015), (-0.016, 0.004), (-0.006, -0.012))], 0.008 * H), PELO, 'pano', pj)
    C.pelego(f'punhoP{s}', PELO, PELO_D, 0.6)

# ================================================================ CABELO: em camadas, repartido no meio, ondas para os dois lados
CAB, CAB_L, CAB_D = '#3b2a1e', '#5a4432', '#1b120c'
C.hair_tools((3, 60))
low = lambda a: lk(abs(a), [(0, 43), (16, 50), (34, 46), (48, 34), (60, 20), (74, 8), (90, 2), (110, -14), (140, -34), (180, -44)])
C.calota(low, CAB, 0.02)
M, L_ = [], []
def ad(l, i=0):
    (L_ if i % 3 == 1 else M).append(l)
fim_a = lambda p: lk(p, [(46, 58), (62, 70), (78, 84), (95, 102), (115, 124), (135, 146), (155, 168)])
k = 0
for s in (1, -1):
    for i, p in enumerate((48, 60, 72, 85, 98, 111, 124, 137, 150)):  # a camada comprida: da risca até a mandíbula e a nuca
        g, e1 = R_(-3, 3), lk(p, [(48, -20), (72, -30), (98, -42), (137, -54), (150, -56)]) + R_(-4, 4)
        a1 = s * fim_a(p)
        alto = 0.062 if p > 55 else 0.055
        ad(C.lock([C.sag(s * 3, p, 0.018), C.sag(s * 20, p + 2, alto), C.sag(s * 45, p + g, alto + 0.002), C.on(a1 * 0.98, 12 if p < 120 else 4, 0.05), C.on(a1, e1 * 0.55, 0.04), C.on(a1 + s * R_(2, 9), e1, 0.05 + R_(0, 0.014))], 0.0285 * R_(0.92, 1.08), 6, 0.48, r0=0.7, tip=0.03, m=17, full=0.72), k); k += 1
    for i, p in enumerate((52, 66, 80, 94, 108, 122, 136)):  # a camada de cima, mais curta: vira a ponta para fora na altura da orelha
        a1 = s * (fim_a(p) + 6)
        e1 = lk(p, [(52, 4), (80, -4), (108, -16), (136, -28)]) + R_(-5, 5)
        ad(C.lock([C.sag(s * 2, p + 3, 0.03), C.sag(s * 16, p + 5, 0.076), C.sag(s * 38, p + 3, 0.082), C.on(a1 * 0.94, 26, 0.076), C.on(a1, e1 + 9, 0.066), C.on(a1 + s * R_(6, 13), e1, 0.082)], 0.0245 * R_(0.9, 1.1), 6, 0.48, r0=0.7, tip=0.03, m=17, full=0.72), k); k += 1
    # a frente: a onda que nasce na risca, sobe e cai rente à têmpora; e o fio solto
    ad(C.lock([C.sag(s * 2, 50, 0.02), C.sag(s * 9, 50, 0.056), C.on(s * 30, 45, 0.056), C.on(s * 50, 26, 0.045), C.on(s * 60, 2, 0.032), C.on(s * 62, -18, 0.028)], 0.021, 6, 0.5, r0=0.7, tip=0.03, m=17), k); k += 1
    ad(C.lock([C.sag(s * 2, 52, 0.022), C.sag(s * 7, 48, 0.05), C.on(s * 21, 34, 0.044), C.on(s * 34, 10, 0.026), C.on(s * 41, -12, 0.018), C.on(s * 44, -26 - 4 * s, 0.02)], 0.0095, 5, 0.6, r0=0.7, tip=0.05, m=17), 0)
for i, a in enumerate((-172, -158, 160, 174)):  # o meio das costas
    ad(C.lock([C.sag(0, 104, 0.03), C.sag(0, 126, 0.06), C.on(a, 26, 0.062), C.on(a, -8, 0.052), C.on(a, -36, 0.036), C.on(a + R_(-6, 6), -56, 0.05)], 0.027, 6, 0.5, r0=0.6, tip=0.03, m=16), i)
C.cabelo(M, CAB, raiz=CAB_D, forte=1.4)
C.cabelo(L_, CAB_L, nome='cabeloL', raiz=CAB, forte=1.2)
C.fim(OUT, {'shirt': 4800, 'hair_cap': 2400, 'jaqueta': 7600, 'regata': 5400, 'golaP': 3000})
