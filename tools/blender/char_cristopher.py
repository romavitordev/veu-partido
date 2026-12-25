"""
CRISTOPHER "CRIS" COHEN — Ordo Realitas, Equipe E / O Segredo na Floresta — public/models/cristopher.glb (~2 m, "um armário")
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Cristopher Cohen": a "Miniatura Cristopher em O Segredo na
Floresta" e o retrato "Cristopher Cohen em Desconjuração":
  · cabelo GRISALHO curto, a franja em pontas para a frente e o lado baixo mais escuro; barba por fazer;
  · a QUEIMADURA em faixas na metade ESQUERDA do rosto (textura + relevo);
  · o pescoço e os ombros enormes; regata BRANCA larga e caída, encardida; TRIBAIS pretos nos braços e as ESCAMAS verdes
    tatuadas nas costas, subindo pelo ombro esquerdo (texturas);
  · calça e sapatos pretos. Luta de punhos fechados.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'cristopher.glb'
random.seed(1960)
PELE, REGATA, REG_D, CAL, COURO, PRETO, GRIS, GRIS_D = '#d8a080', '#cfcac0', '#a59f93', '#25252b', '#1a181a', '#161619', '#c3c2be', '#6d6d70'
C = Corpo('cristopher', (1.16, 1.2, 1.1), PELE, None,
          [(-0.06, 0.186, 0.138), (0.0, 0.182, 0.136), (0.08, 0.182, 0.136), (0.18, 0.194, 0.139), (0.3, 0.226, 0.152), (0.39, 0.25, 0.163), (0.47, 0.256, 0.158), (0.545, 0.222, 0.138), (0.59, 0.165, 0.117), (0.63, 0.118, 0.103), (0.66, 0.1, 0.098)],
          nu=True, arm_r=(0.088, 0.074, 0.058), leg_r=(0.092, 0.073, 0.057), head_r=(0.137, 0.147, 0.158), peito=0.024, neck_r=0.087,
          mats=lambda: {'tronco': material('skin_torso_cristopher', '#ffffff', 0.75), 'bracoL': material('arms_cristopher_e', '#ffffff', 0.75), 'bracoR': material('arms_cristopher', '#ffffff', 0.75)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
g2 = lambda d, s: math.exp(-(d / s) ** 2)


def musculo(p):  # o tronco do dublê: clavículas, a linha do peito, o abdômen de gomos, os dorsais e a coluna
    x, z, ax = p.x / H, (p.z - hz) / H, abs(p.x) / H
    if p.y < 0:
        d = -0.008 * g2(z - 0.375, 0.012) * smoothstep(0.19, 0.13, ax) - 0.006 * g2(x, 0.009) * smoothstep(0.1, 0.4, z) * smoothstep(0.56, 0.5, z)
        d += 0.006 * g2(z - 0.565 + 0.16 * ax, 0.012) * smoothstep(0.01, 0.05, ax) * smoothstep(0.2, 0.14, ax)
        for zk in (0.31, 0.235, 0.16):
            d -= 0.0045 * g2(z - zk, 0.009) * smoothstep(0.09, 0.05, ax)
        d -= 0.004 * g2(ax - 0.095, 0.011) * smoothstep(0.08, 0.15, z) * smoothstep(0.36, 0.3, z)
        return d * H
    return H * (0.011 * g2(ax - 0.13, 0.06) * g2(z - 0.4, 0.12) - 0.008 * g2(x, 0.014) * smoothstep(0.5, 0.4, z) + 0.008 * g2(ax - 0.07, 0.04) * g2(z - 0.53, 0.05))


relief(C.shirt, musculo)
C.shirt.data.materials.clear(); C.shirt.data.materials.append(m['tronco'])
bpy.context.view_layer.update()
T0 = arvores(C.shirt)
for side in ('L', 'R'):  # os braços: trapézio, deltoide, bíceps, tríceps e o antebraço grosso, numa peça só
    o = C.braco(side, (0.093, 0.09, 0.075, 0.057), junta=0.06)
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    M_ = [(s.lerp(e, 0.24) + Vector((sx * 0.055 * H, 0, 0)), 0.016, 0.07), (s.lerp(e, 0.62) + Vector((0, -0.06 * H, 0)), 0.023, 0.055), (s.lerp(e, 0.58) + Vector((sx * 0.02 * H, 0.06 * H, 0)), 0.019, 0.06),
          (e.lerp(h, 0.24) + Vector((sx * 0.04 * H, -0.02 * H, 0)), 0.018, 0.055), (e.lerp(h, 0.26) + Vector((-sx * 0.03 * H, -0.03 * H, 0)), 0.013, 0.05), (Vector((sx * 0.12 * H, 0.02 * H, s.z + 0.05 * H)), 0.016, 0.06)]
    relief(o, lambda p, M_=M_: H * sum(k * g2((p - c).length, r * H) for c, k, r in M_) - 0.009 * H * g2((p - s.lerp(e, 0.36) - Vector((sx * 0.07 * H, 0, 0))).length, 0.03 * H))
    o.data.materials.clear(); o.data.materials.append(m['braco' + side])
bpy.context.view_layer.update()
TP_ = arvores(C.shirt, C.part('peleL'), C.part('peleR'))

# ================================================================ CALÇA preta, cinto e SAPATOS pretos
C.vinco = 1.15
C.calca(CAL, r=(0.108, 0.104, 0.089, 0.074), quadril=(0.194, 0.146, 0.118), barra=0.9, embola=1.35, dobras=1.3)
C.calcado(PRETO, '#0d0d0f', cano=0.03, r_cano=0.06, cadarco='#33333a', biqueira='#1f1f23', boca='#26262b', larg=1.06, alto_sola=0.028)

# ================================================================ REGATA branca larga: decote fundo, cavas até a costela, alças largas
ab = lambda a: abs(math.atan2(math.sin(a), math.cos(a)))
alto = lambda a: lk(ab(a), [(0, 0.448), (0.15, 0.452), (0.3, 0.47), (0.42, 0.498), (0.55, 0.51), (0.85, 0.505), (1.0, 0.475), (1.2, 0.41), (1.6, 0.37), (2.0, 0.41), (2.25, 0.49), (2.4, 0.52), (2.7, 0.53), (3.14, 0.525)])
rows, NA = [], 120
A = [math.pi + j / NA * TAU for j in range(NA + 1)]


TQ = arvores(C.shirt, C.quadril, *C.calcas.values())


def corpo_r(z):  # o raio do corpo já ESTICADO: o pano passa reto de um peitoral ao outro e entre as escápulas
    r = [(C.sup(T0 if z > 0.1 else TQ, a, z, 0.0) - P(0, 0, z)).length for a in A[:-1]]
    k = 14
    e_ = [max(r[(j + d) % NA] * math.cos(d / NA * TAU) for d in range(-k, k + 1)) for j in range(NA)]
    e_ = [sum(e_[(j + d) % NA] for d in range(-3, 4)) / 7 for j in range(NA)]
    return e_ + e_[:1]


ZT = [-0.05 + 0.62 * i / 24 for i in range(25)]
RT = [corpo_r(max(z, -0.02)) for z in ZT]
for j in range(NA + 1):  # e pende do peito para baixo, afinando pouco na cintura
    for i in range(22, -1, -1):
        RT[i][j] = max(RT[i][j], RT[i + 1][j] - (0.0045 if ZT[i] < 0.4 else 0.03) * H)


def raio(j, z):
    f = max(0.0, min(23.999, (z + 0.05) / 0.62 * 24))
    i = int(f)
    return RT[i][j] + (RT[i + 1][j] - RT[i][j]) * (f - i)


for i in range(29):
    t = i / 28
    r = []
    for j, a in enumerate(A):
        z = alto(a) + (-0.05 + 0.01 * math.sin(a * 3 + 1) - alto(a)) * t
        ex = 0.009 + 0.005 * smoothstep(0.35, 0.05, z) * (1 + math.sin(a * 6 + 2.4 * n3((math.sin(a) * 2, math.cos(a) * 2, z * 3), 1.2)))
        r.append(P(0, 0, z) + D(a) * (raio(j, z) + ex * H))
    rows.append(r)
C.solda(C.vc('regata', shell_grid(rows, 0.008 * H), REGATA, 'pano', C.WC, forte=1.5))
C.amassa(C.part('regata'), lambda p: lin(REGATA).lerp(lin('#a89c88'), 0.55 * smoothstep(0.12, -0.05, (p.z - hz) / H) + 0.3 * max(0, n3(p, 5))), amp=0.0085, per=0.09, puxa=0.8, fase=0.3, forte=1.6, cuts=0, zona=lambda x, z, a: smoothstep(0.46, 0.34, z))
C.vc('regataB', rod([rows[0][j] for j in range(NA + 1)], 0.0058 * H, 6, caps=False), REG_D, 'pano', C.WC)
C.vc('regataH', rod([rows[-2][j] for j in range(NA + 1)], 0.0035 * H, 5, caps=False), REG_D, 'pano', C.WT)
for q in (1, -1):  # as alças largas: um arco por cima do trapézio, assentado no corpo
    g = []
    for i in range(19):
        th = math.radians(6 + 152 * i / 18)
        w = max(smoothstep(0.95, 0.2, th), smoothstep(2.2, 2.7, th))  # abre para emendar no corpo da regata
        d = Vector((0, -math.cos(th), math.sin(th)))
        r = []
        for k in range(6):
            x = q * (0.09 - 0.03 * w + (0.064 + 0.056 * w) * k / 5) * H
            o_ = Vector((x, 0.004 * H, hz + 0.46 * H))
            hits = [t.ray_cast(o_ + d * 0.6 * H, -d)[0] for t in TP_]
            v = max((h_ for h_ in hits if h_), key=lambda h_: (h_ - o_).dot(d))
            r.append(v + d * 0.011 * H)
        g.append(r)
    g = [g[0]] + [[(g[i - 1][k] + g[i][k] * 2 + g[i + 1][k]) / 4 for k in range(6)] for i in range(1, 18)] + [g[-1]]
    C.vc(f'alca{q}', shell_grid(g if q < 0 else [r[::-1] for r in g], 0.008 * H), REGATA, 'pano', C.WC, forte=1.2)
    C.vc(f'alcaF{q}', merge(rod([r[0] for r in g], 0.0052 * H, 5), rod([r[-1] for r in g], 0.0052 * H, 5)), REG_D, 'pano', C.WC)

# ================================================================ CABELO grisalho: a franja em pontas para a frente, o topo cheio e o lado baixo
C.hair_tools((165, 62))
low = lambda a: lk(abs(a), [(0, 41), (26, 40), (44, 33), (58, 18), (72, 6), (90, 3), (106, -10), (128, -26), (180, -34)])
C.calota(low, GRIS_D, 0.002)
M, S = [], []
for t0, vol, n, r, sobe_ in ((0.5, 0.024, 30, 0.0165, 0), (0.26, 0.036, 24, 0.018, 13), (0.06, 0.044, 18, 0.018, 27)):  # do redemoinho para a frente e os lados
    for k in range(n):
        a = -118 + 236 * (k + random.uniform(-0.3, 0.3)) / (n - 1)
        e_ = max(low(a), 22) + sobe_ + random.uniform(-3, 3)
        fr = smoothstep(75, 30, abs(a))
        M.append(C.lock([C.from_part(a, e_, t0, vol * 0.8), C.from_part(a, e_, (t0 + 1) / 2, vol + 0.008), C.on(a + 3, e_ + 5, vol), C.on(a + random.uniform(-8, 10), e_ - (9 + 5 * fr) + random.uniform(-3, 3), 0.012 + 0.014 * fr)], r * random.uniform(0.85, 1.12), 6, 0.5, r0=0.6, tip=0.03, full=0.6))
for a, e1, da, v in ((-34, 27, 7, 0.022), (-22, 25, 9, 0.026), (-11, 28, 7, 0.028), (1, 24, 10, 0.028), (12, 28, 8, 0.026), (24, 24, 9, 0.024), (35, 25, 7, 0.02), (45, 20, 6, 0.016)):  # as pontas da franja
    M.append(C.lock([C.on(a - 6, 58, 0.036), C.on(a - 2, 47, 0.045), C.on(a + 2, 38, 0.036), C.on(a + da, e1, v * 0.7)], 0.0155 * random.uniform(0.9, 1.1), 6, 0.5, r0=0.6, tip=0.02, full=0.5))
for c_ in range(5):  # os lados e a nuca, curtos e escuros
    n = 38
    for k in range(n):
        a = 60 + 240 * (k + random.uniform(-0.4, 0.4)) / (n - 1)
        a = a if a <= 180 else a - 360
        e_ = low(a) + 33 - c_ * 7 + random.uniform(-2, 2)
        s_ = random.uniform(5, 12) * (1 if a > 0 else -1) * smoothstep(180, 130, abs(a))
        S.append(C.lock([C.on(a, e_, 0.005), C.on(a + s_ * 0.45, e_ - 8, 0.0135 - 0.001 * c_), C.on(a + s_, max(e_ - 18, low(a + s_) - 3), 0.004)], 0.0098 * random.uniform(0.85, 1.15), 5, 0.5, r0=0.5, m=7, tip=0.04))
random.shuffle(M); random.shuffle(S)
for i, t_ in enumerate((GRIS, '#d9d8d4', '#9c9b99')):
    C.cabelo(M[i::3], t_, nome=f'cabelo{i}', raiz='#77767a', forte=1.3)
for i, t_ in enumerate((GRIS_D, '#828184')):
    C.cabelo(S[i::2], t_, nome=f'lado{i}', raiz='#4c4c50', forte=1.0)

# a sobrancelha direita (a esquerda queimou) e as faixas de pele repuxada em relevo
F = []
for j in range(6):
    a = 9 + 4.6 * j
    F.append(C.lock([C.on(-a, 12 + 1.2 * min(j, 3) - (3 if j == 5 else 0), 0.004), C.on(-(a + 4), 14 + 1.2 * min(j, 3) - (3 if j == 5 else 0), 0.0115), C.on(-(a + 9), 13 + 1.2 * min(j, 3) - (6 if j >= 4 else 0), 0.004)], 0.0088, 5, 0.6, r0=0.7, m=7, tip=0.12))
C.cabelo(F, '#77757a', nome='sobr', forte=0.8)


def burn(p):
    q = p - hc
    if q.x < 0.03 * H or q.y > 0.03 * H or q.z < -0.13 * H:
        return 0.0
    return 0.0034 * H * smoothstep(0.03, 0.06, q.x / H) * smoothstep(0.03, -0.02, q.y / H) * (ridge((q.z + q.x * 0.5) / H * 105 + n3(p, 40) * 2, 2) - 0.35)


relief(C.head, burn)
C.fim(OUT, {'shirt': 5200, 'regata': 5200, 'peleL': 2600, 'peleR': 2600})
