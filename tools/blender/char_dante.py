"""
DANTE (Ordo Realitas, Calamidade) — public/models/dante.glb (1,78 m)
Feito DO ZERO em 2026-12-25 com a roupa_lib, pelas artes da wiki: "Miniatura de Dante em Calamidade", "… em combate", "… com Olhos Abertos",
a promocional de Calamidade e a do Livro de Regras. De cima a baixo:
  · cabelo loiro-cinza TODO PENTEADO PARA TRÁS, da linha reta da testa até o coque de pontas soltas no alto de trás; dois fios caem na testa e
    as mechas do coque descem pela nuca (não tem franja);
  · o MANTO branco é um pano só: a gola larga e caída em volta do pescoço, o peito atravessado na diagonal, o lado direito até o quadril em ponta e
    a aba esquerda comprida até o joelho; o broche de cristal azul prende tudo no peito esquerdo;
  · camiseta verde-oliva escura de manga curta; duas CORRENTES pretas na cintura, o cinto torto com as presilhas, o CARRETEL de linha preta e a
    faca branca curva no quadril;
  · calça escura larga que embola na canela; tornozelos e pés enfaixados, os dedos de fora.
OLHOS ABERTOS (forma dante_aberto): o mesmo modelo; o jogo troca face_dante, skin_dante, skin_dante_dir e skin_dante_esq (fórmulas no braço
direito, pintas e espirais no esquerdo) e liga as orelhas pontudas (prop_eartip).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'dante.glb'
random.seed(1265)
R_ = random.uniform
PELE, MANTO, MANTO_D, MANTO_I, CAMISA, CAMISA_D, CAL, CAL_D, FERRO, COURO, COURO_D, FAIXA, FAIXA_D, OSSO, AZUL = '#d9b9ac', '#dad8d1', '#a3a2a4', '#5d5c62', '#4b4c40', '#2f3028', '#3d3b35', '#1f1e1b', '#1b1b20', '#6d4526', '#3d2716', '#b9b2a2', '#7e776a', '#d8d2c2', '#7fc4e4'
C = Traje('dante', (0.94, 0.94, 0.99), PELE, CAMISA,
          [(-0.05, 0.15, 0.114), (0.03, 0.144, 0.11), (0.13, 0.142, 0.108), (0.28, 0.156, 0.114), (0.4, 0.172, 0.122), (0.48, 0.17, 0.117), (0.555, 0.13, 0.097), (0.6, 0.084, 0.079), (0.615, 0.074, 0.07)],
          arm_r=(0.05, 0.042, 0.036), leg_r=(0.078, 0.062, 0.05), head_r=(0.13, 0.143, 0.157), peito=0.004, dobra=0.3, neck_r=0.053,
          mats=lambda: {'dir': material('skin_dante_dir', PELE, 0.8), 'esq': material('skin_dante_esq', PELE, 0.8), 'gema': material('gem_dante', AZUL, 0.25, emission='#2f7fa8', strength=0.35)}, maos={'L': 'esq', 'R': 'dir'})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
zb = lambda side, t: (C.braco_t(side, t).z - hz) / H
for side, mt in (('L', 'esq'), ('R', 'dir')):
    o = C.part('arm' + side)
    o.data.materials.clear(); o.data.materials.append(m[mt])

# ================================================================ CAMISETA: as dobras do vão do manto e a manga curta
C.pregas(C.shirt, [([(-0.7, 0.33), (0.0, 0.27), (0.7, 0.3)], 0.013, 0.011), ([(0.8, 0.24), (0.1, 0.19), (-0.6, 0.22)], 0.013, 0.012), ([(-0.8, 0.17), (-0.1, 0.12), (0.6, 0.15)], 0.012, 0.011), ([(0.7, 0.1), (0.0, 0.06), (-0.5, 0.09)], 0.012, 0.01),
                  ([(-1.3, 0.3), (-0.9, 0.2), (-0.7, 0.08)], 0.012, 0.01), ([(1.3, 0.28), (0.9, 0.18), (0.7, 0.06)], 0.012, 0.01)], CAMISA, forte=1.4)
for side in 'LR':
    C.manga(side, CAMISA, ate=0.27, r=(0.0625, 0.0645, 0.0645, 0.064), dobras=0.5, target=1200, ombro=0.022, junta=0.038)
    an = [C.braco_t(side, 0.272) + D(q / 24 * TAU) * 0.063 * H for q in range(25)]
    C.vc('mangaB' + side, rod(an, 0.0055 * H, 6, caps=False), CAMISA_D, 'pano', arma(side))

# ================================================================ CALÇA larga que embola na canela
C.jeans(CAL, CAL_D, r=(0.1, 0.1, 0.09, 0.099, 0.078), quadril=(0.164, 0.128, 0.103), bum=0.084, fim=0.63, barra=False, tras=False, bolsos=True, cos=(-0.02, 0.05), dobras=1.35, forte=1.45, abre=0.006)
C.pregas_perna([([(-1.4, 0.61), (0.0, 0.645), (1.4, 0.615)], 0.013, 0.024), ([(1.7, 0.675), (0.3, 0.71), (-1.2, 0.685)], 0.013, 0.026), ([(-1.6, 0.74), (0.0, 0.765), (1.5, 0.745)], 0.012, 0.024),
                ([(1.8, 0.65), (3.0, 0.69), (4.4, 0.66)], 0.013, 0.023), ([(1.9, 0.725), (3.1, 0.755), (4.3, 0.73)], 0.012, 0.022), ([(0.9, 0.24), (0.55, 0.36), (0.35, 0.49)], 0.013, 0.016), ([(-0.9, 0.3), (-0.5, 0.4), (-0.3, 0.52)], 0.013, 0.015)], CAL, k=1.0, forte=1.6)

# ================================================================ PÉS: descalços, enfaixados da canela ao peito do pé (os dedos de fora)
for side in 'LR':
    s, f = (1 if side == 'L' else -1), sk['foot' + side]
    wk, wl = (lambda p, g='k' + side: auto_weights(sk, p, g)), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    alto = C.pe_nu(side, 0.97, 0.013)
    C.corta(C.part('leg' + side), lambda c: c.z < sk['k' + side].z)  # a canela de pele é mais grossa que as faixas
    C.corta(C.part('tornozelo' + side), lambda c: c.z > f.z + 0.03 * H)
    C.vc('barraAmarra' + side, rod([C.eixo_perna(side, 0.82) + D(q / 26 * TAU) * (0.0625 + 0.002 * math.sin(q * 1.9)) * H + UP * H * 0.004 * math.sin(q / 26 * TAU * 2) for q in range(27)], 0.0085 * H, 6, caps=False), CAL_D, 'pano', wl)
    C.faixas('fxCanela' + side, side, 0.815, 0.985, 7, [(0.8, 0.0575), (0.9, 0.0515), (0.96, 0.049), (1.0, 0.0505)], FAIXA, FAIXA_D, perna=True, seed=3 + s, incl=0.012)
    base, volta = f.z - 0.011 * H, []
    for i, (y, w) in enumerate(((-0.082, 0.045), (-0.064, 0.046), (-0.046, 0.046), (-0.028, 0.044), (-0.01, 0.042), (0.008, 0.041))):
        inc = 0.012 * (-1) ** i
        tp = [alto(f.x + (x * w - s * 0.004) * H, f.y + (y + inc * x) * H, 0.0035) for x in (-1, -0.75, -0.4, 0, 0.4, 0.75, 1)]
        pts = [Vector((tp[0].x, tp[0].y, base))] + tp + [Vector((tp[-1].x, tp[-1].y, base))]
        volta.append(rod([catmull(pts, k / 16) for k in range(17)], 0.0125 * H, 6, flat=(lambda p: UP, 0.34)))
    C.vc('fxPe' + side, merge(*volta), FAIXA, 'pano', wk, var=0.14)
    # a ponta solta da faixa, no tornozelo de fora
    q0 = C.eixo_perna(side, 0.93) + D(s * 1.9) * 0.053 * H
    C.vc('fxPonta' + side, rod([catmull([q0, q0 + D(s * 1.9) * 0.016 * H - UP * 0.02 * H, q0 + D(s * 2.2) * 0.02 * H - UP * 0.052 * H], k / 7) for k in range(8)], [0.0115 * H] * 7 + [0.006 * H], 6, flat=(outward((f.x, f.y)), 0.25)), FAIXA, 'pano', wk)

# ================================================================ CINTURA: o cinto torto, as presilhas do quadril esquerdo e as duas correntes
TC = arvores(C.quadril, C.shirt, C.part('cos'))
C.correia('cinto', 0.022, 0.036, COURO, TC, off=0.009, incl=-0.03, fio=COURO_D, wf=C.WS)  # com o peso do manto: com o da calça ele saía pelas costas na defesa
C.fivela('fivela', 0.12, 0.018, TC, w=0.022, h=0.02, cor='#8d7a55', off=0.017)
TB = arvores(C.quadril, C.shirt, C.part('cos'), C.part('cinto'))
for i, (z0, L) in enumerate(((-0.02, 0.5), (-0.055, 0.46), (-0.09, 0.42), (-0.124, 0.36))):  # as quatro tiras de couro empilhadas, cada uma com a presilha clara
    C.chapa(f'tira{i}', TB, 0.36 + 0.03 * i, 0.36 + 0.03 * i + L, z0, z0 - 0.028, COURO, off=0.008, gordo=0.007, torto=-0.02, fio=COURO_D, nv=3, var=0.16, wf=C.WS)
    C.vc(f'tiraP{i}', merge(*[rod([C.sup(TB, 0.36 + 0.03 * i + L * u, z0 + dz - 0.02 * (u - 0.5), 0.0175) for dz in (0.001, -0.029)], 0.0046 * H, 5) for u in (0.2, 0.72)]), OSSO, 'couro', C.WS, var=0.05)
C.vc('tiraV', rod([C.sup(TB, a, z, 0.012) for a, z in ((0.3, 0.0), (0.36, -0.05), (0.42, -0.1), (0.48, -0.158))], 0.0085 * H, 6, flat=(outward((0, 0)), 0.4)), COURO_D, 'couro', C.WS)
TK = arvores(C.quadril, C.shirt, C.part('cos'), C.part('cinto'))
for i, (z, inc, fr) in enumerate(((0.098, 0.012, 0.014), (0.048, -0.02, 0.02))):  # duas voltas de corrente preta, caídas na frente
    volta = [C.sup(TK, a, z + inc * math.sin(a) - fr * max(0, math.cos(a)) ** 2, 0.0125) for a in [q / 48 * TAU for q in range(49)]]
    C.vc(f'corrente{i}', elos(volta, 0.036 * H, 0.0068 * H), FERRO, 'metal', C.WS, var=0.05, forte=0.4)
C.vc('correnteP', elos([C.sup(TK, a, z, 0.02) for a, z in ((-0.42, 0.05), (-0.46, 0.0), (-0.5, -0.05), (-0.52, -0.085))], 0.034 * H, 0.0062 * H), FERRO, 'metal', C.WS, var=0.05, forte=0.4)

# o CARRETEL de linha preta pendurado no quadril esquerdo
cr = C.sup(TB, 0.92, -0.125, 0.03)
anel = lambda r, z: [cr + D(q / 18 * TAU) * r * H + UP * z * H for q in range(19)]
C.vc('carretel', shell_grid([anel(0.004, 0.048), anel(0.037, 0.047), anel(0.038, 0.037), anel(0.024, 0.034), anel(0.024, -0.034), anel(0.038, -0.037), anel(0.037, -0.047), anel(0.004, -0.048)], 0.002 * H), OSSO, 'couro', C.WS, forte=0.8)
C.vc('linha', merge(*[rod([p + UP * 0.0009 * H * math.sin(q) for q, p in enumerate(anel(0.0295 + 0.002 * math.sin(i * 1.7), z))], 0.0052 * H, 5, caps=False) for i, z in enumerate([-0.03 + 0.0075 * k for k in range(9)])]), '#17161a', 'pano', C.WS)
C.vc('linhaS', rod([catmull([cr + D(0.6) * 0.031 * H, cr + D(0.8) * 0.04 * H - UP * 0.05 * H, cr + D(1.1) * 0.034 * H - UP * 0.11 * H, cr + D(0.9) * 0.042 * H - UP * 0.16 * H], k / 12) for k in range(13)], 0.0022 * H, 4), '#17161a', 'pano', C.WS)
C.vc('carretelA', merge(rod([cr + UP * 0.046 * H, cr + UP * 0.07 * H, C.sup(TB, 1.05, 0.015, 0.014)], 0.005 * H, 5), ellipsoid(tuple(cr + UP * 0.056 * H), (0.013 * H, 0.013 * H, 0.012 * H), 8, 6)), COURO_D, 'couro', C.WS)

# a FACA branca de lâmina curva, na alça do lado direito
f0, f1 = C.sup(TB, -0.86, 0.03, 0.022), C.sup(TB, -1.02, -0.22, 0.034)
ed = (f1 - f0).normalized(); fo = D(-0.94); lado = ed.cross(fo).normalized()
g = []
for k in range(13):
    t = k / 12
    c = f0.lerp(f1, t) + lado * 0.026 * H * math.sin(math.pi * t * 0.9) + fo * 0.004 * H
    w = (0.0165 * (1 - t ** 2.2) + 0.001) * H
    g.append([c - lado * w, c - lado * w * 0.2 + fo * 0.0034 * H, c + lado * w])
C.vc('faca', shell_grid(g, 0.003 * H), '#dfe6ea', 'metal', C.WS, var=0.03)
cabo = [f0 - ed * 0.082 * H + lado * 0.008 * H, f0 - ed * 0.045 * H - lado * 0.002 * H, f0 + ed * 0.002 * H]
C.vc('facaC', rod([catmull(cabo, k / 8) for k in range(9)], [0.0125 * H, 0.011 * H, 0.0105 * H, 0.0115 * H, 0.0105 * H, 0.0115 * H, 0.011 * H, 0.012 * H, 0.0135 * H], 8), '#5a5347', 'couro', C.WS)
C.vc('facaA', merge(rod([f0 - ed * 0.004 * H - lado * 0.02 * H, f0 - ed * 0.004 * H + lado * 0.02 * H], 0.0055 * H, 6), rod([C.sup(TB, -0.86 + q * 0.1, z, 0.013) for q, z in ((-1, 0.04), (-0.6, -0.02), (0.6, -0.02), (1, 0.04))], 0.007 * H, 6)), COURO_D, 'couro', C.WS)

# ================================================================ o MANTO: um pano só, esticado da gola aos ombros e solto daí para baixo
OBJ = arvores(C.shirt, C.part('mangaL'), C.part('mangaR'), C.part('armL'), C.part('armR'), C.part('handL'), C.part('handR'), *[C.part(n) for n in ('cinto', 'corrente0', 'corrente1', 'carretel', 'faca', 'facaC', 'tira0', 'tira1', 'tira2')])
C.corta(C.shirt, lambda c: (c.z - hz) / H > 0.578)
C.decote(lambda z: 1.15, z0=0.46, z1=0.575)  # na gola aberta aparece a pele, não a camiseta
ZT, DZ = 0.6, 0.0125
NZ = int((ZT + 0.62) / DZ) + 1


def casco(z):
    """contorno convexo do corpo com os braços na altura z → raio por ângulo (0..359)"""
    pts, c = [], P(0, 0, z)
    for q in range(120):
        d = D(q / 120 * TAU)
        hs = [(h[0] - c).dot(d) for h in (t.ray_cast(c + d * 0.6 * H, -d) for t in OBJ) if h[0] is not None]
        if hs:
            r = max(hs)
            pts.append((d.x * r / H, d.y * r / H))
    if len(pts) < 3:
        return None
    pts = sorted(set(pts))
    def meia(ps):
        h = []
        for p in ps:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h[:-1]
    h = meia(pts) + meia(pts[::-1])
    out = []
    for q in range(360):
        d, best = D(q * D2R), 0.0
        for (x0, y0), (x1, y1) in zip(h, h[1:] + h[:1]):
            ex, ey = x1 - x0, y1 - y0
            det = d.x * ey - d.y * ex
            if abs(det) > 1e-12:
                t, u = (x0 * ey - y0 * ex) / det, (x0 * d.y - y0 * d.x) / det
                if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                    best = max(best, t)
        out.append(best)
    return out


CASCO = [casco(ZT - DZ * i) for i in range(NZ)]
raio_c = lambda a, i: (lambda L, q: L[int(q) % 360] * (1 - q % 1) + L[(int(q) + 1) % 360] * (q % 1) if L else 0.0)(CASCO[i], (a / D2R) % 360)
Y0, Y1 = 0.46, 0.34 - TAU  # do broche, dando a volta pela direita e pelas costas, até passar por baixo do broche
NA, NM = 168, 92
def reta(x, keys):  # sem arredondar: as pontas do pano são bicos
    for (x0, v0), (x1, v1) in zip(keys, keys[1:]):
        if x <= x1:
            return v0 + (v1 - v0) * max(0.0, (x - x0) / (x1 - x0))
    return keys[-1][1]


def barra_z(a):  # a barra: a diagonal do peito, a ponta do quadril direito, as costas e a aba esquerda até o joelho
    return reta(-a, [(-0.46, 0.4), (-0.2, 0.32), (0.15, 0.225), (0.6, 0.11), (1.0, -0.02), (1.3, -0.17), (1.42, -0.22), (1.56, -0.13), (1.8, -0.06), (2.3, -0.09), (2.8, -0.18), (2.95, -0.21), (3.2, -0.14), (3.7, -0.08), (4.2, -0.09), (4.6, -0.16), (5.0, -0.27), (5.4, -0.42), (5.62, -0.56), (5.72, -0.6), (5.95, -0.42)])


borda_z = lambda a: 0.664 - 0.066 * math.cos(a) + 0.006 * math.sin(a * 3 + 1)
borda_r = lambda a: 0.134 + 0.016 * math.cos(a) + 0.004 * math.sin(a * 2 + 0.6)


desvio = lambda z, u: 0.27 * smoothstep(0.42, -0.2, z) * smoothstep(0.8, 1.0, u)  # a beira da aba abre para fora e mostra o cinto


def coluna(a, u):
    zr, rr = borda_z(a), borda_r(a)
    baixo = smoothstep(0.93, 0.98, u)  # a ponta que passa por baixo do broche
    off = 0.034 - 0.018 * baixo
    pr = [(zr, rr - 0.01 * baixo)]
    for i in range(NZ):
        z = ZT - DZ * i
        if z < zr - 0.012:
            pr.append((z, max(pr[-1][1] if z < 0.5 else 0, raio_c(a + desvio(z, u), i) + off)))
    # estica: o contorno côncavo (o pano não entra no vão entre o pescoço e o ombro)
    kw = max(range(len(pr)), key=lambda i: (round(pr[i][1], 4), -i))
    h = []
    for p in pr[:kw + 1]:
        while len(h) > 1 and (h[-1][1] - h[-2][1]) * (h[-2][0] - p[0]) <= (p[1] - h[-2][1]) * (h[-2][0] - h[-1][0]):
            h.pop()
        h.append(p)
    pr = h + pr[kw + 1:]
    zf = barra_z(a)
    linha = [Vector((r, z, 0)) for z, r in pr]
    # corta na barra
    L2 = [linha[0]]
    for p, q in zip(linha, linha[1:]):
        if q.y > zf:
            L2.append(q)
        else:
            L2.append(p.lerp(q, (p.y - zf) / max(1e-6, p.y - q.y)))
            break
    # reamostra por comprimento
    ac = [0.0]
    for p, q in zip(L2, L2[1:]):
        ac.append(ac[-1] + (q - p).length)
    out = []
    for i in range(NM + 1):
        s = ac[-1] * i / NM
        k = next((j for j in range(1, len(ac)) if ac[j] >= s - 1e-9), len(ac) - 1)
        out.append(L2[k - 1].lerp(L2[k], (s - ac[k - 1]) / max(1e-9, ac[k] - ac[k - 1])))
    dentro = [Vector((rr - 0.03, zr - 0.085, 0)), Vector((rr - 0.02, zr - 0.04, 0)), Vector((rr - 0.007, zr - 0.006, 0))]
    return dentro + out


cols = [coluna(Y0 + (Y1 - Y0) * j / NA, j / NA) for j in range(NA + 1)]
for _ in range(3):  # amacia entre as colunas (o raio), sem mexer nas pontas
    cols = [[Vector(((cols[j - 1][i].x + cols[j][i].x * 2 + cols[j + 1][i].x) / 4, (cols[j - 1][i].y + cols[j][i].y * 6 + cols[j + 1][i].y) / 8, 0)) if 0 < j < NA else cols[j][i] for i in range(len(cols[0]))] for j in range(NA + 1)]
grade = []
for i in range(len(cols[0])):
    r = []
    for j in range(NA + 1):
        a = Y0 + (Y1 - Y0) * j / NA
        c = cols[j][i]
        k = smoothstep(0.35, -0.2, c.y) * smoothstep(0, 0.5, i / NM)
        w = 0.012 * k * (math.sin(a * 9 + 1.6 * math.sin(a * 2 + 1)) + 0.4 * math.sin(a * 17 + 2)) + (0.024 + 0.016 * max(0, -math.cos(a))) * k
        w += 0.022 * smoothstep(-0.34, -0.12, c.y) * smoothstep(0.34, 0.16, c.y) * smoothstep(-4.6, -5.1, a)  # folga para a mão e o cinto da esquerda
        w += 0.013 * smoothstep(-0.2, -0.08, c.y) * smoothstep(0.16, 0.04, c.y) * smoothstep(-0.9, -1.3, a)  # e para os ferros do cinto quando o corpo gira
        a += desvio(c.y, j / NA)
        r.append(P(math.sin(a) * (c.x + w), -math.cos(a) * (c.x + w) + 0.004, c.y))
    grade.append(r)


def peso_manto(p):
    x, z = abs(p.x) / H, (p.z - hz) / H
    w = dict(C.WS(p))
    k = smoothstep(0.155, 0.245, x) * smoothstep(-0.32, 0.12, z) * 0.78 * (1 - 0.35 * smoothstep(0.56, 0.62, z))
    k *= 1 - 0.75 * smoothstep(0.02, 0.13, p.y / H) * smoothstep(0.5, 0.3, z)  # as costas ficam no lugar quando o braço sobe
    k *= 1 - smoothstep(-0.02, 0.05, p.y / H) * smoothstep(0.22, 0.06, z)  # e a barra atrás do quadril não sobe com ele: a faca e as correntes furavam
    e = 0.0
    if p.x > 0 and p.y < 0.06 * H:  # a aba esquerda fica POR CIMA do antebraço dobrado (senão ele fura o pano): o trecho em volta dele o acompanha
        e = smoothstep(0.36, 0.22, z) * smoothstep(-0.3, 0.0, z) * smoothstep(0.1, 0.18, x) * smoothstep(0.06, 0.0, p.y / H)
        k = max(k, 0.94 * e)
    w = {q: v * (1 - k) for q, v in w.items()}
    s = 'sL' if p.x > 0 else 'sR'
    w[s] = w.get(s, 0) + k * (1 - e)
    if e:
        w['eL'] = w.get('eL', 0) + k * e
    return w


o = b.add('manto', shell_grid([r[::-1] for r in grade], 0.0165 * H), m['pano'], region='body', subdiv=0, weight_fn=peso_manto)
PREGAS = [  # (ângulo, altura): o leque que sai do broche e atravessa o peito, os U da gola, a ponta direita, as costas em V e a aba esquerda
    ([(0.44, 0.475), (0.0, 0.425), (-0.6, 0.42), (-1.2, 0.47)], 0.016, 0.022), ([(0.44, 0.44), (0.0, 0.365), (-0.6, 0.335), (-1.25, 0.37)], 0.017, 0.024), ([(0.4, 0.41), (0.0, 0.31), (-0.55, 0.255), (-1.2, 0.27)], 0.017, 0.024),
    ([(0.2, 0.345), (-0.2, 0.235), (-0.7, 0.165), (-1.25, 0.16)], 0.016, 0.022), ([(-0.05, 0.255), (-0.5, 0.115), (-0.95, 0.055), (-1.35, 0.06)], 0.015, 0.02), ([(-0.6, 0.09), (-1.0, -0.02), (-1.35, -0.09)], 0.014, 0.017),
    ([(0.75, 0.535), (0.3, 0.505), (-0.3, 0.5), (-0.9, 0.55)], 0.014, 0.02), ([(0.9, 0.575), (0.35, 0.538), (-0.35, 0.535), (-1.0, 0.585)], 0.012, 0.016),
    ([(-1.0, 0.56), (-1.45, 0.47), (-1.6, 0.32)], 0.017, 0.022), ([(-1.35, 0.55), (-1.8, 0.42), (-1.95, 0.22)], 0.018, 0.023), ([(-1.5, 0.3), (-1.55, 0.12), (-1.42, -0.1)], 0.017, 0.02), ([(-1.9, 0.18), (-1.85, 0.03), (-1.95, -0.07)], 0.016, 0.018),
    ([(-1.75, 0.57), (-2.4, 0.46), (-3.14, 0.42), (-3.9, 0.46), (-4.5, 0.57)], 0.018, 0.025), ([(-1.95, 0.48), (-2.5, 0.36), (-3.14, 0.31), (-3.8, 0.36), (-4.35, 0.48)], 0.019, 0.026), ([(-2.2, 0.36), (-2.7, 0.23), (-3.14, 0.19), (-3.6, 0.23), (-4.1, 0.36)], 0.019, 0.024),
    ([(-2.4, 0.2), (-2.5, 0.04), (-2.45, -0.1)], 0.018, 0.02), ([(-2.9, 0.12), (-2.85, 0.0), (-2.8, -0.14)], 0.018, 0.02), ([(-3.5, 0.12), (-3.55, -0.02), (-3.6, -0.15)], 0.018, 0.02), ([(-4.0, 0.2), (-4.05, 0.04), (-4.0, -0.08)], 0.018, 0.02),
    ([(-1.9, 0.625), (-2.5, 0.605), (-3.14, 0.59), (-3.8, 0.605), (-4.4, 0.625)], 0.013, 0.018),
    ([(-5.3, 0.565), (-5.0, 0.42), (-4.75, 0.25)], 0.017, 0.022), ([(-5.55, 0.52), (-5.35, 0.3), (-5.1, 0.05), (-4.95, -0.12)], 0.018, 0.024), ([(-5.72, 0.47), (-5.6, 0.25), (-5.4, 0.0), (-5.25, -0.22)], 0.017, 0.024), ([(-5.78, 0.36), (-5.76, 0.1), (-5.62, -0.15), (-5.55, -0.38)], 0.016, 0.022),
    ([(-4.7, 0.42), (-4.5, 0.2), (-4.5, 0.0)], 0.018, 0.022)]
C.pregas(o, PREGAS, None, k=1.0)
C.pinta(o, MANTO, 1.5, 0.05)
o.data.update()
ce, ci = lin(MANTO_D), lin(MANTO_I)
nd = len(o.data.vertices) // 2
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):  # o avesso na sombra (o hachurado das artes)
    q = v.co - Vector((0, 0, v.co.z))
    if v.normal.dot(q) < -0.15 * q.length:
        z = (v.co.z - hz) / H
        k = smoothstep(0.35, 0.62, z)
        cc = ci.lerp(ce, 0.25 + 0.2 * k)
        c.color = (cc[0], cc[1], cc[2], 1)
C.vc('mantoB', merge(rod(grade[-1], 0.0062 * H, 5), rod([r[0] for r in grade[3:]], 0.0055 * H, 5), rod([r[-1] for r in grade[3:]], 0.0055 * H, 5)), MANTO, 'pano', peso_manto, forte=0.3, var=0.04)
bpy.context.view_layer.update()

# o BROCHE: a lasca de cristal azul com o símbolo rabiscado
TM = arvores(o)
bc = C.sup(TM, 0.42, 0.455, 0.012)
bn = D(0.42); bu = bn.cross(UP).normalized() * -1
bp = lambda x, z, e=0.0: bc + bu * x * H + UP * z * H + bn * e * H
CONT = [(-0.03, 0.026), (-0.012, 0.03), (-0.004, 0.044), (0.006, 0.031), (0.03, 0.022), (0.032, -0.012), (0.014, -0.03), (-0.006, -0.036), (-0.022, -0.064), (-0.03, -0.03), (-0.034, -0.004)]
nC = len(CONT)
v = [tuple(bp(x, z, 0.0)) for x, z in CONT] + [tuple(bp(x * 0.74, z * 0.74 + 0.001, 0.0105)) for x, z in CONT] + [tuple(bp(0, 0, 0.0125)), tuple(bp(0, 0, -0.004))]
f = [(i, (i + 1) % nC, nC + (i + 1) % nC, nC + i) for i in range(nC)] + [(nC + i, nC + (i + 1) % nC, 2 * nC) for i in range(nC)] + [((i + 1) % nC, i, 2 * nC + 1) for i in range(nC)]
fr = Vector(tuple(bn))
A = Vector(v[nC]) - Vector(v[2 * nC]); B2 = Vector(v[nC + 1]) - Vector(v[2 * nC])
if A.cross(B2).dot(fr) < 0:
    f = [t[::-1] for t in f]
wb = lambda p: C.WC(p)
b.add('broche', (v, f, [(0.0, 0.0)] * len(v)), m['gema'], region='body', subdiv=0, weight_fn=peso_manto)
rab = [rod([bp(0.0165 * math.cos(q / 30 * TAU * 1) * (0.55 + 0.45 * math.cos(q / 30 * TAU * 5)), 0.0165 * math.sin(q / 30 * TAU) * (0.55 + 0.45 * math.cos(q / 30 * TAU * 5)) - 0.002, 0.0135) for q in range(31)], 0.0016 * H, 4, caps=False),
       rod([bp(0.0135 * math.cos(q / 14 * TAU), 0.0135 * math.sin(q / 14 * TAU) - 0.002, 0.0135) for q in range(15)], 0.0014 * H, 4, caps=False)]
C.vc('brocheR', merge(*rab), '#0d1a26', 'metal', peso_manto, var=0)
C.vc('brocheB', rod([bp(x * 1.02, z * 1.02, 0.001) for x, z in CONT + CONT[:1]], 0.0032 * H, 5, caps=False), '#c9ecfa', 'metal', peso_manto, var=0)

# ================================================================ CABELO: puxado da linha reta da testa até o coque no alto de trás
LOI, LOI_L, LOI_D, RAIZ = '#8c795c', '#b19d7f', '#5c4d3a', '#3d3226'
NO = (180, 52)  # o coque: atrás, bem no alto
C.hair_tools(NO)
low = lambda a: lk(abs(a), [(0, 47), (14, 46), (30, 47), (42, 43), (53, 31), (63, 12), (71, -3), (79, 10), (88, 24), (100, 22), (112, 2), (122, -18), (145, -34), (180, -38)])
C.calota(low, RAIZ, 0.022)
G, GL, GD = [], [], []
def poe(l, i):
    (GL if i % 5 in (1, 3) else GD if i % 5 == 4 else G).append(l)
i = 0
A0 = [-180 + 360 * k / 52 for k in range(52)]
for cam, (r, vol, des) in enumerate(((0.0205, 0.0, 0.0), (0.0165, 0.014, 0.5))):
    for k, a in enumerate(A0):
        a += des * 360 / 52
        e = low(a)
        fr = smoothstep(75, 30, abs(a))
        alto_ = (0.034 + 0.02 * fr + vol) * (0.82 if abs(a) > 120 else 1)
        ini = 0.006 + 0.4 * vol
        g = R_(-0.004, 0.004)
        pts = [C.from_part(a, e, 1.0, ini), C.from_part(a, e + 1, 0.9, alto_ * 0.72 + g), C.from_part(a + R_(-1.5, 1.5), e, 0.66, alto_ + 0.004 + g), C.from_part(a, e, 0.38, alto_ + 0.006), C.from_part(a, e, 0.12, 0.05)]
        rr = r * R_(0.86, 1.14) * (0.82 if 55 < abs(a) < 112 else 1.0)
        poe(C.lock(pts, rr, 6, 0.5, r0=0.5, tip=0.35, m=10, full=0.8), i); i += 1
# o coque: gomos enrolados e as pontas soltas para cima e para fora
K = C.at(C.pole, 0.055)
kn = (K - hc).normalized(); ku = Vector((1, 0, 0)); kv = kn.cross(ku).normalized()
kp = lambda x, y, z: K + (ku * x + kv * y + kn * z) * H
for k in range(7):
    t = k / 7 * TAU
    pts = [kp(0.012 * math.cos(t), 0.012 * math.sin(t), -0.01), kp(0.036 * math.cos(t + 0.5), 0.036 * math.sin(t + 0.5), 0.012), kp(0.034 * math.cos(t + 1.3), 0.034 * math.sin(t + 1.3), 0.036), kp(0.01 * math.cos(t + 2.2), 0.01 * math.sin(t + 2.2), 0.044)]
    poe(rod([catmull(pts, q / 9) for q in range(10)], [lk(q / 9, [(0, 0.012), (0.4, 0.0175), (0.8, 0.0155), (1, 0.008)]) * H for q in range(10)], 6), k)
C.vc('prende', rod([kp(0.03 * math.cos(q / 16 * TAU), 0.03 * math.sin(q / 16 * TAU), 0.001) for q in range(17)], 0.0075 * H, 6, caps=False), '#3a2c1e', 'couro', region='head')
for k, (x, y, z, cx, cy) in enumerate(((0.0, 0.05, 0.14, 0.014, -0.02), (-0.06, 0.03, 0.12, 0.0, 0.03), (0.065, 0.045, 0.108, -0.01, 0.02), (0.035, -0.07, 0.115, 0.02, -0.01), (-0.04, -0.075, 0.09, -0.02, 0.0), (0.1, -0.015, 0.07, 0.0, 0.02), (-0.1, -0.02, 0.066, 0.0, 0.03))):
    pts = [kp(x * 0.15, y * 0.15, 0.022), kp(x * 0.5 + cx, y * 0.5 + cy, z * 0.62), kp(x, y, z)]
    poe(rod([catmull(pts, q / 9) for q in range(10)], [lk(q / 9, [(0, 0.011), (0.3, 0.0135), (0.7, 0.009), (1, 0.0009)]) * H for q in range(10)], 5), k + 1)
# as mechas que sobram do coque e descem soltas pela nuca, com a ponta virada para fora
for k in range(13):
    a = 180 + (k - 6) * 6.2
    aa = a if a <= 180 else a - 360
    cx = (k % 3) * 0.012
    e1 = -44 - 7 * (k % 2) + abs(k - 6) * 1.8
    pts = [C.from_part(aa, 0, 0.06, 0.06), C.on(aa, 34, 0.066 + cx), C.on(aa, 6, 0.056 + cx), C.on(aa + R_(-4, 4), -22, 0.04 + cx), C.on(aa + R_(-7, 7), e1, 0.044 + cx), C.on(aa + R_(-14, 14), e1 - 9, 0.082 + cx)]
    poe(C.lock(pts, 0.0235 * R_(0.85, 1.12), 6, 0.46, r0=0.5, tip=0.03, m=16, full=0.62), k * 2 + 1)
# os dois fios finos que escaparam para a testa e um atrás de cada orelha
for a0, a1, e1, r in ((-17, -27, 15, 0.0056), (21, 31, 12, 0.006)):
    G.append(C.lock([C.on(a0, 50, 0.02), C.on(a0 * 1.05, 46, 0.045), C.on((a0 + a1) / 2, 34, 0.034), C.on(a1, e1 + 6, 0.016), C.on(a1 * 0.9, e1, 0.013)], r, 5, 0.6, r0=0.7, tip=0.05, m=13))
for s in (1, -1):
    GD.append(C.lock([C.on(s * 104, 12, 0.02), C.on(s * 110, -6, 0.032), C.on(s * 114, -28, 0.03), C.on(s * 108, -46, 0.045)], 0.0135, 5, 0.55, r0=0.6, tip=0.04, m=11))
C.cabelo(G, LOI, raiz=LOI_D, forte=1.1)
C.cabelo(GL, LOI_L, nome='cabeloL', raiz=LOI, forte=1.0)
C.cabelo(GD, LOI_D, nome='cabeloD', raiz=RAIZ, forte=1.0)

# ================================================================ ORELHAS PONTUDAS (prop_eartip: o jogo liga só nos Olhos Abertos)
for s, nome in ((1, 'L'), (-1, 'R')):
    ear = C.part(f'ear{s}')
    vs = [ear.matrix_world @ q.co for q in ear.data.vertices]
    tp = max(vs, key=lambda q: q.z)
    ce_ = sum(vs, Vector()) / len(vs)
    base = ce_.lerp(tp, 0.35)
    U = Clay(0.012).chain([base, tp + Vector((s * 0.012, 0.008, 0.004)) * H, tp + Vector((s * 0.036, 0.024, 0.032)) * H, tp + Vector((s * 0.056, 0.036, 0.064)) * H], [0.023 * H, 0.0195 * H, 0.0115 * H, 0.003 * H])
    b.add(f'prop_eartip_{nome}', U.mesh(res=0.0042, smooth=2, target=320), m['skin'], region='head', subdiv=0)
C.fim(OUT, {'shirt': 2600, 'manto': 15000, 'hair_cap': 1800, 'mantoB': 2400})
