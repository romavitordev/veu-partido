"""
MARIANA LARONA, 27 anos — public/models/mariana.glb (Equipe Kelvin, O Segredo na Floresta; 1,80 m)
Pelas artes da wiki (a miniatura, a foto do episódio 1, o Livro de Regras e o quadro da HQ):
  · black power médio, crespo e cheio, com a testa à mostra; pele negra, olhar sério, batom escuro;
  · a mais MUSCULOSA da equipe: ombros, trapézio e braços marcados; regata preta simples enfiada na calça;
  · a TATUAGEM tribal da equipe no braço direito; calça e botas pretas;
  · da HQ: duas pistolas (os dois coldres de coxa) e a faca de sobrevivência no cinto. A lança das costas é de código.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'mariana.glb'
random.seed(2715)
PELE, PRETO, CALCA, BOTA, COURO, ACO = '#84563f', '#26262a', '#2d2d32', '#1f1f22', '#34302d', '#9a9ca2'
C = Corpo('mariana', (1.0, 1.02, 1.0), PELE, None,
          [(-0.06, 0.168, 0.124), (0.0, 0.16, 0.12), (0.08, 0.148, 0.112), (0.18, 0.15, 0.113), (0.3, 0.174, 0.124), (0.39, 0.194, 0.134), (0.47, 0.202, 0.13), (0.545, 0.176, 0.113), (0.595, 0.12, 0.093), (0.63, 0.082, 0.076), (0.655, 0.069, 0.068)],
          nu=True, arm_r=(0.069, 0.056, 0.044), leg_r=(0.09, 0.071, 0.055), head_r=(0.13, 0.142, 0.155), peito=0.018, neck_r=0.06)
b, sk, H, hz, hc, m = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m
P = C.P
T0 = arvores(C.shirt)
ab = lambda a: abs(math.atan2(math.sin(a), math.cos(a)))
for side in ('L', 'R'):  # o trapézio, o ombro e o braço nus numa peça só; o deltoide e o bíceps marcados
    C.braco(side, (0.079, 0.07, 0.058, 0.045))
    s, e = sk['s' + side], sk['e' + side]
    sx = 1 if side == 'L' else -1
    c1, c2 = s.lerp(e, 0.2) + Vector((sx * 0.03 * H, 0, 0.0)), s.lerp(e, 0.62) + Vector((0, -0.04 * H, 0))
    relief(C.part('pele' + side), lambda p, c1=c1, c2=c2: 0.013 * H * math.exp(-((p - c1).length / (0.055 * H)) ** 2) + 0.012 * H * math.exp(-((p - c2).length / (0.045 * H)) ** 2))

# ================================================================ REGATA preta
alto = lambda a: lk(ab(a), [(0, 0.47), (0.32, 0.485), (0.62, 0.55), (0.9, 0.53), (1.25, 0.44), (1.65, 0.43), (2.1, 0.47), (2.5, 0.55), (3.14, 0.55)])
C.solta('regata', PRETO, [(0.55, 0.15, 0.11), (0.0, 0.16, 0.12)], fim=lambda a: 0.0, sobe=alto, dobra=0.0, junto=(T0, 0.009), thick=0.008, n=72, m=18, wf=C.WC, forte=1.2)
relief(C.part('regata'), lambda p: 0.0045 * H * (ridge((p.z - hz) / H * 13 - abs(p.x) / H * 12 + n3(p, 6) * 1.6, 2) - 0.45))
C.pinta(C.part('regata'), PRETO, 1.6)
C.vc('regataB', rod([C.sup(T0, a, alto(a), 0.013) for a in [i / 72 * TAU for i in range(73)]], 0.0052 * H, 6, caps=False), '#19191c', 'pano', C.WC)
for q in (1, -1):
    C.fita(f'alca{q}', [C.sup(T0, q * 0.68, 0.54, 0.01), C.sup(T0, q * 0.8, 0.575, 0.01), P(q * 0.112, -0.012, 0.622), P(q * 0.112, 0.03, 0.618), C.sup(T0, math.pi - q * 0.74, 0.575, 0.01), C.sup(T0, math.pi - q * 0.7, 0.53, 0.01)], 0.028, PRETO, 'pano')

# ================================================================ CALÇA preta, cinto, coldres, a faca, as BOTAS
C.calca(CALCA, r=(0.106, 0.104, 0.09, 0.076), quadril=(0.182, 0.138, 0.118), barra=0.6, embola=1.3, dobras=1.2)
C.calcado(BOTA, '#151517', cano=0.17, cadarco='#56565c', r_cano=0.063, boca='#2a2a2e', larg=1.0, alto_sola=0.032)
C.cinto('cinto', 0.03, 0.036, COURO, off=0.012)
TC = arvores(C.part('cinto'))
C.vc('fivela', gira(rod([Vector((x * H, 0, y * H)) for x, y in ((-0.024, -0.017), (0.024, -0.017), (0.024, 0.017), (-0.024, 0.017), (-0.024, -0.017))], 0.0052 * H, 6), 0, C.sup(TC, 0, 0.03, 0.007)), ACO, 'metal', C.WT)
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    T = arvores(C.calcas[side])
    l, k = sk['l' + side], sk['k' + side]
    wt = lambda p, s_=side: {'l' + s_: 1.0}
    for j, t in enumerate((0.2, 0.29)):
        C.anel_osso(f'tira{side}{j}', side, t, 0.004, 0.0115, COURO, 'leg', objs=T)
    c = C.sup(T, s * 1.5, -0.2, 0.012, (l.x, l.y))
    C.vc('coldre' + side, gira(C.bloco(0.062, 0.05, 0.16), s * 1.5, c), COURO, 'couro', wt, var=0.16)
    C.vc('coldreB' + side, gira(C.bloco(0.068, 0.058, 0.03), s * 1.5, c + UP * 0.035 * H), '#1c1a19', 'couro', wt)
    C.fita('coldreT' + side, [C.sup(TC, s * 1.5, 0.02, 0.008), C.sup(T, s * 1.5, -0.05, 0.014, (l.x, l.y)), c + UP * 0.08 * H], 0.017, COURO, wf=C.WS)
    kz = (k.z - hz) / H
    C.placa('joelho' + side, T, s * 0.08, kz, 1.7, 0.1, 3, '#1f1f23', '#2a2a2f', lambda p, g='leg' + side: auto_weights(sk, p, g), eixo=(k.x, k.y))
c = C.sup(TC, -1.0, -0.045, 0.02)  # a faca de sobrevivência na bainha
C.vc('bainha', rod([c + UP * 0.045 * H, c - UP * 0.075 * H], [0.017 * H, 0.011 * H], 8, flat=(outward((0, 0)), 0.5)), '#1c1a19', 'couro', C.WS)

# ================================================================ TATUAGEM da equipe no braço direito, a munhequeira
sR, e, h = sk['sR'], sk['eR'], sk['handR']
TA = arvores(C.part('peleR'))
wr = lambda p: auto_weights(sk, p, 'armR')


def lamina(t0, t1, a0, a1, larg, curva=0.0):  # t: 0 = ombro, 1 = cotovelo, 2 = punho
    pts, rr = [], []
    for i in range(15):
        u = i / 14
        t = t0 + (t1 - t0) * u
        q = sR.lerp(e, t) if t < 1 else e.lerp(h, t - 1)
        pts.append(C.sup(TA, a0 + (a1 - a0) * u + curva * math.sin(u * math.pi), (q.z - hz) / H, 0.0008, (q.x, q.y)))
        rr.append(larg * H * lk(u, [(0, 0.1), (0.3, 1.0), (0.6, 0.85), (1, 0.04)]))
    return rod(pts, rr, 6, flat=(outward((e.x, e.y)), 0.16))


tat = []
for k in range(3):
    a = k * TAU / 3
    tat += [lamina(1.15, 1.93, a, a + 1.5, 0.0185, 0.35), lamina(1.5, 1.2, a + 1.15, a + 1.75, 0.0125, -0.2), lamina(1.62, 1.9, a + 1.0, a + 0.35, 0.0105, -0.2),
            lamina(0.98, 0.45, a + 0.4, a + 1.5, 0.018, 0.3), lamina(0.72, 0.98, a + 1.5, a + 2.1, 0.012, -0.2)]
C.vc('tatuagem', merge(*tat), '#131215', 'pano', wr, var=0.0, forte=0.0)
C.anel_osso('munheq', 'L', 0.93, 0.046, 0.022, '#1c1c1f', mat='pano')

# ================================================================ BLACK POWER: o volume e os cachinhos por cima
C.hair_tools((0, 80))
CAB, CAB_R = '#1e1a1b', '#0c0a0b'
low = lambda a: lk(abs(a), [(0, 50), (30, 44), (52, 30), (68, 12), (84, 8), (104, 4), (125, -16), (180, -34)])
C.calota(low, '#141112', 0.03)
vol = lambda el: 0.05 + 0.05 * smoothstep(-20, 60, el)  # cheio no alto, mais curto na nuca
D_ = Sculpt()
for a in range(-180, 180, 15):
    for el in range(-34, 90, 12):
        if el < low(a) + 3:
            continue
        D_.ell(C.on(a, el, vol(el) * 0.52), (0.047 * H,) * 3)
D_.ell(C.on(0, 90, 0.05), (0.06 * H,) * 3)
o = b.add('afro', D_.mesh(res=0.009, smooth=3, disp=lambda p: 0.016 * H * (n3(p, 26) - 0.4), target=5200), m['pelo'], region='head', subdiv=0)
C.pinta(o, CAB_R, 1.5)
TF = arvores(o)
M = []
for k in range(620):  # os cachinhos: espirais curtas espalhadas (Fibonacci)
    z = 1 - 2 * (k + 0.5) / 620
    a, el = math.degrees((k * 2.39996) % TAU) - 180, math.degrees(math.asin(z))
    if el < low(a) + 1:
        continue
    d = C.dir(a, el)
    q = [t.ray_cast(hc + d * 0.5 * H, -d)[0] for t in TF][0]
    if q is None:
        continue
    t1 = d.orthogonal().normalized()
    t1 = (Matrix.Rotation(random.uniform(0, TAU), 3, d) @ t1).normalized()
    t2 = d.cross(t1)
    r = random.uniform(0.013, 0.019) * H
    M.append(rod([q + (t1 * math.cos(w) + t2 * math.sin(w)) * r * (1 - 0.12 * w) + d * (0.0 + 0.0042 * w) * H for w in [j * 0.85 for j in range(7)]], [0.0072 * H * x for x in (0.6, 1, 1, 1, 0.95, 0.8, 0.3)], 5))
C.cabelo(M, CAB, raiz=CAB_R)
C.vc('brinco', ellipsoid(tuple(C.on(92, -16, 0.018)), (0.0062 * H,) * 3, 7, 5), ACO, 'metal', region='head')
C.fim(OUT)
