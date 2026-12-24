"""
LABIRINTO — public/models/labirinto.glb (os Mascarados de Santo Berço; o "???" do elmo do sorriso)
REFEITO na v7.16 pelas artes da wiki, sobre corpo_lib.py. O que as artes mostram:
  · magro, careca, a pele inteira riscada por linhas de labirinto;
  · túnica verde-oliva em farrapos: decote em V amarrado com cordão, gola larga rasgada, mangas compridas em tiras;
  · corda na cintura e na diagonal; a barra em camadas por cima da saia de retalhos com labirintos;
  · pés descalços sujos de sangue; o cesto trançado nas costas;
  · o elmo de ferro do sorriso é um prop (prop_helmetOn + prop_helmetOn_papers), que o jogo liga na transformação.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'labirinto.glb'
random.seed(777)
VERDE, VERDE_D, VERDE_C, CORDA, CORDA_D = '#363d2a', '#23291c', '#434a33', '#5e4a34', '#3c2c1e'
C = Corpo('labirinto', (0.92, 0.86, 1.085), '#ffffff', 'skin',
          [(0.0, 0.135, 0.1), (0.07, 0.124, 0.094), (0.17, 0.12, 0.09), (0.3, 0.14, 0.1), (0.4, 0.158, 0.108), (0.48, 0.162, 0.104), (0.56, 0.12, 0.088), (0.605, 0.075, 0.07), (0.62, 0.068, 0.066)],
          arm_r=(0.042, 0.036, 0.031), leg_r=(0.066, 0.052, 0.041), head_r=(0.128, 0.142, 0.16), peito=0.007, nu=True, neck_r=0.053,
          mats=lambda: {'retalho': material('patch_skirt', '#ffffff', 0.9), 'pe': material('feet_labirinto', '#8a5a4a', 0.9), 'elmo': material('helmet_labirinto', '#ffffff', 0.45, metal=0.5), 'papel': material('paper_maze', '#ffffff', 0.9)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P

# ================================================================ TÚNICA: decote em V, três camadas de barra em farrapos
sujo = (-0.28, -0.62, '#3a2a20')
vao = lambda z: 0.0 if z < 0.24 else 0.62 * smoothstep(0.24, 0.6, z) + 0.05
C.solta('saia', '#ffffff', [(0.02, 0.15, 0.118), (-0.2, 0.196, 0.16), (-0.8, 0.245, 0.21)], fim=lambda a: -0.76 + 0.03 * math.sin(a * 3 + 1), dobra=0.014, nd=13, rasga=0.07, dente=0.16, mat='pano')
C.pinta(C.part('saia'), lambda p: ('#8a5a48', '#b0906e', '#74423a', '#c0a482', '#96604e')[(int(p.z / H * 15 + 40) * 3 + int((math.atan2(p.x, -p.y) + 4) * 4.2)) % 5], 1.1, 0.2, (-0.42, -0.8, '#5a1814'))
for i, (z0, z1, k, cor) in enumerate(((0.12, -0.6, 1.0, VERDE_D), (0.12, -0.5, 1.07, VERDE), (0.1, -0.36, 1.12, VERDE))):
    C.solta(f'barra{i}', cor, [(z0, 0.146 * k, 0.114 * k), (-0.02, 0.172 * k, 0.138 * k), (-0.3, 0.22 * k, 0.188 * k), (-0.6, 0.25 * k, 0.215 * k)], fim=lambda a, i=i, z1=z1: z1 + 0.13 * math.exp(-((a - TAU * round(a / TAU) - 0.35) / 0.4) ** 2) + 0.05 * math.sin(a * 2 + i * 2.1) + 0.03 * math.sin(a * 5 + i),
            dobra=0.02, nd=9 + i * 2, rasga=0.2, dente=0.17 + 0.03 * i, seed=i + 5, barra=sujo if i < 2 else None, n=84, m=14)
T0 = arvores(C.shirt)
C.solta('tunica', VERDE, [(0.592, 0.115, 0.1), (0.54, 0.158, 0.118), (0.46, 0.182, 0.128), (0.34, 0.166, 0.124), (0.2, 0.15, 0.114), (0.06, 0.158, 0.124)], vao=vao, dobra=0.006, nd=15, thick=0.011, wf=C.WC, n=80, m=20, forte=1.3)
# remendos costurados na túnica
TT = arvores(C.part('tunica'))
for i, (a, z, w, h_) in enumerate(((-0.95, 0.33, 0.5, 0.09), (1.2, 0.2, 0.55, 0.1), (2.7, 0.36, 0.5, 0.12), (-2.2, 0.18, 0.5, 0.09))):
    g = [[C.sup(TT, a + (j / 5 - 0.5) * w * (1 + 0.12 * math.sin(r * 2)), z - (r / 4 - 0.5) * h_, 0.004) for j in range(6)] for r in range(5)]
    C.vc(f'rem{i}', shell_grid(g, 0.004 * H), VERDE_D if i % 2 else VERDE_C, 'pano', C.WC)
    C.vc(f'remC{i}', merge(*[rod([q + (q - c_).normalized() * 0.008 * H, q - (q - c_).normalized() * 0.012 * H], 0.0024 * H, 4) for c_ in [g[2][2]] for q in g[0][::1] + g[-1][::1]]), CORDA, 'couro', C.WC)
# o cordão cruzado no V
V = lambda q, z: C.sup(TT, q * (vao(z) + 0.07), z, 0.006)
C.vc('cordao', merge(*[rod([V(q, z), C.sup(T0, 0, z - 0.022, 0.012), V(-q, z - 0.045)], 0.0042 * H, 5) for z in (0.49, 0.445, 0.4, 0.355, 0.31) for q in (1, -1)]), CORDA, 'couro', C.WC)
C.vc('ilhos', merge(*[ellipsoid(tuple(V(q, z)), (0.0062 * H,) * 3, 6, 5) for z in (0.49, 0.445, 0.4, 0.355, 0.31, 0.265) for q in (1, -1)]), CORDA_D, 'couro', C.WC)
# GOLA larga em farrapos, caída nos ombros, em duas camadas
for i, (k, cor, rs) in enumerate(((1.0, VERDE_D, 0.12), (0.93, VERDE_C, 0.09))):
    C.solta(f'golaF{i}', cor, [(0.618, 0.092, 0.09), (0.6, 0.15 * k, 0.12), (0.565, 0.212 * k, 0.142), (0.52, 0.238 * k, 0.158), (0.4, 0.25 * k, 0.168)], vao=lambda z: 0.44 + 0.5 * smoothstep(0.44, 0.6, z) * 0.4, fim=lambda a, i=i: 0.5 + i * 0.022 - 0.035 * math.cos(a) ** 2, dobra=0.009, nd=12, rasga=rs, dente=0.17, seed=i + 11, wf=C.WC, thick=0.01, n=84, m=10)

# ================================================================ MANGAS até a mão, em tiras
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    C.manga(side, VERDE, ate=0.62, r=(0.064, 0.062, 0.062, 0.068), dobras=1.4, target=2200)
    wf = lambda p, k='arm' + side: auto_weights(sk, p, k)
    ax = (h - e).normalized()
    rnd = random.Random(3 if side == 'L' else 9)
    N = 13
    for lay, (cor, r1, fim_) in enumerate(((VERDE_D, 0.071, 1.2), (VERDE, 0.08, 1.02))):
        cols = []
        for j in range(N * 6 + 1):  # tiras: a boca da manga aberta em dentes compridos
            q = j / (N * 6) * TAU
            f = (j % 6) / 6
            corte = abs(f - 0.5) * 2
            L = fim_ - 0.34 * corte ** 2 - 0.09 * math.sin(j // 6 * 2.4 + lay)
            col = []
            for t in [i / 7 for i in range(8)]:
                c_ = e.lerp(h, 0.12 + (L - 0.12) * t)
                r = lk(t, [(0, 0.064), (0.5, 0.064 + 0.006 * lay), (1, r1)]) + 0.005 * math.sin(q * 6 + lay)
                col.append(c_ + D(q) * r * H - UP * 0.0 * H)
            cols.append(col)
        o = b.add(f'tiras{lay}{side}', shell_grid([list(r) for r in zip(*cols)], 0.008 * H), m['pano'], region='body', subdiv=0, weight_fn=wf)
        C.pinta(o, cor, 1.2)

# ================================================================ CORDAS trançadas
def corda(nome, pts, r, wf, n=60):
    ps = [catmull(pts, i / n) for i in range(n + 1)]
    L = sum((q - p).length for p, q in zip(ps, ps[1:]))
    fios = []
    for f in (0, 1, 2):
        out = []
        for i, p in enumerate(ps):
            t = (ps[min(i + 1, n)] - ps[max(i - 1, 0)]).normalized()
            u = t.cross(UP if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized()
            v = t.cross(u)
            q = i / n * L / (r * H) * 0.55 + f * TAU / 3
            out.append(p + (u * math.cos(q) + v * math.sin(q)) * r * 0.55 * H)
        fios.append(rod(out, r * 0.62 * H, 5))
    C.vc(nome, merge(*fios), CORDA, 'couro', wf, var=0.18)


TT = arvores(C.part('tunica'), C.part('barra2'))
for k, z in enumerate((0.1, 0.066)):
    corda(f'cinta{k}', [C.sup(TT, q / 26 * TAU, z + 0.008 * math.sin(q / 26 * TAU + k), 0.013) for q in range(27)], 0.0095, C.WT, 96)
kn = C.sup(TT, -0.22, 0.082, 0.026)
C.vc('no', ellipsoid(tuple(kn), (0.026 * H, 0.02 * H, 0.024 * H), 10, 8), CORDA, 'couro', C.WT)
for i, (dx, l) in enumerate(((-0.02, 0.24), (0.024, 0.19))):
    corda(f'ponta{i}', [kn, kn + Vector((dx * H, -0.026 * H, -l * 0.4 * H)), kn + Vector((dx * 1.5 * H, -0.04 * H, -l * H))], 0.0085, C.WS, 22)
corda('diag', [C.sup(TT, a, z, 0.013) for a, z in ((0.95, 0.5), (0.5, 0.38), (-0.1, 0.26), (-0.8, 0.14), (-1.5, 0.12), (-2.3, 0.2), (3.0, 0.34), (2.5, 0.48))] + [P(0.12, 0.01, 0.628), C.sup(TT, 0.95, 0.5, 0.015)], 0.0088, C.WC, 104)

# ================================================================ CESTO trançado nas costas
c0 = C.sup(TT, math.pi - 0.15, 0.36, 0.085)
ax = Vector((0.28, 0.12, 1)).normalized()
u = ax.cross(Vector((0, 1, 0))).normalized(); v = ax.cross(u)
R_ = lambda t: lk(t, [(0, 0.062), (0.45, 0.082), (1, 0.074)])
base = [c0 + ax * (t - 0.5) * 0.3 * H for t in (0, 0.25, 0.5, 0.75, 1)]
C.vc('cestoM', rod(base, [R_(t) * 0.96 * H for t in (0, 0.25, 0.5, 0.75, 1)], 16), CORDA_D, 'couro', C.WC)
tr = []
for i in range(13):
    t = i / 12
    tr.append(rod([c0 + ax * (t - 0.5) * 0.3 * H + (u * math.cos(q / 24 * TAU) + v * math.sin(q / 24 * TAU)) * (R_(t) + 0.0055 * (1 if (q + i) % 2 else -1)) * H for q in range(25)], 0.0105 * H, 5, caps=False))
C.vc('cestoT', merge(*tr), CORDA, 'couro', C.WC, var=0.2)
C.vc('cestoP', merge(*[rod([c0 + ax * 0.12 * H + (u * x + v * y) * H, c0 + ax * (0.2 + l) * H + (u * x * 1.7 + v * y * 1.6) * H], [0.006 * H, 0.0025 * H], 5) for x, y, l in ((0.03, 0.01, 0.05), (-0.03, 0.02, 0.07), (0.0, -0.035, 0.03), (0.012, 0.03, 0.09), (-0.02, -0.02, 0.05))]), '#c8b088', 'couro', C.WC)

# ================================================================ PÉS descalços, sujos de sangue
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    f = sk['foot' + side]
    wf = lambda p, r='k' + side: auto_weights(sk, p, r)
    U = Clay(0.02)
    U.chain([Vector((f.x, f.y + 0.03 * H, f.z + 0.004 * H)), Vector((f.x, f.y - 0.04 * H, f.z + 0.016 * H)), Vector((f.x + s * 0.004 * H, f.y - 0.11 * H, f.z - 0.004 * H))], [0.032 * H, 0.034 * H, 0.032 * H])
    U.chain([Vector((f.x, f.y + 0.008 * H, f.z + 0.02 * H)), Vector((f.x, f.y + 0.004 * H, f.z + 0.1 * H))], [0.036 * H, 0.036 * H])
    for i in range(5):
        x = f.x - s * (0.026 - 0.0145 * i) * H
        y = f.y - (0.142 - 0.006 * i * (i * 0.5)) * H
        U.chain([Vector((x, y + 0.02 * H, f.z - 0.012 * H)), Vector((x, y, f.z - 0.018 * H))], [0.0125 * H, (0.0125 if i == 0 else 0.0095) * H], k=0.008)
    o = C.vc('pe' + side, U.mesh(res=0.006, smooth=2, target=1300), '#a99f95', 'couro', wf, forte=1.2)
    C.pinta(o, lambda p, f=f: lin('#7a1c18').lerp(lin('#a99f95'), smoothstep(f.z - 0.015 * H, f.z + 0.06 * H, p.z + 0.02 * H * n3(p, 14 / H))), 1.2, 0.12)
    C.anel_osso('torn' + side, side, 0.9, 0.041, 0.0075, CORDA, 'leg')

# ================================================================ ELMO do sorriso (prop): ferro + os papéis colados
helmet = ellipsoid((hc.x, hc.y, hc.z + 0.005), (0.162 * H, 0.176 * H, 0.176 * H), 28, 18, theta_max=math.pi * 0.86)
papers = []
for i in range(11):
    a = math.pi * 0.35 + (i / 10) * math.pi * 1.3
    ln = (0.12 + random.random() * 0.14) * H
    g = [[Vector((math.sin(a + q * 0.13) * (0.152 + 0.012 * t) * H, -math.cos(a + q * 0.13) * (0.152 + 0.014 * t + 0.006 * math.sin(t * 5 + i)) * H, hc.z - 0.13 * H - t * ln)) for q in (-1, 0, 1)] for t in (0, 0.25, 0.5, 0.75, 1)]
    papers.append(shell_grid(g, 0.002 * H))
gorget = [tube([(0, 0, 1.57 * H, 0.1 * H, 0.095 * H), (0, 0, 1.63 * H, 0.092 * H, 0.088 * H), (0, 0, 1.66 * H, 0.08 * H, 0.078 * H)], 20)]
for i in range(14):
    a = i / 14 * TAU
    gorget.append(ellipsoid((math.sin(a) * 0.101 * H, -math.cos(a) * 0.096 * H, 1.595 * H), (0.008,) * 3, 5, 4))
b.add('prop_helmetOn', merge(helmet, *gorget), m['elmo'], region='head', subdiv=0)
b.add('prop_helmetOn_papers', merge(*papers), m['papel'], region='head', subdiv=0)
C.fim(OUT)
