"""
KAISER (Cesar Oliveira Cohen, Desconjuração) — public/models/kaiser.glb (1,75 m)
Refeito em 2026-12-25 com o Corpo (corpo_lib), pelas artes da wiki "Cesar Oliveira Cohen" (as miniaturas "Kaiser 50%" parado e
em combate, a do Livro de Regras e a promocional):
  · cabelo preto bagunçado e espetado, a franja comprida caindo sobre o olho DIREITO dele; argola na orelha direita; cigarro;
  · a metade ESQUERDA do rosto e o alto do braço esquerdo queimados (texturas face_cineraria e skin_burn_kaiser);
  · gola alta preta CANELADA e amassada; o casaco cinza-claro DO AVESSO, aberto e curto, de capuz caído, bolsos com aba e botão de
    pressão, buracos queimados e a barra desfiada; a manga esquerda foi embora (sobrou a cava esfiapada);
  · mangote e luva pretos do meio do braço esquerdo para baixo; a manga direita embolada no cotovelo e as FAIXAS do antebraço à mão;
  · a alça marrom em diagonal com a Polaroid no quadril direito; mochila preta de alças ROXAS;
  · calça preta com as canelas enfaixadas; tênis pretos de cadarço, com a faixa roxa.
A M4, a Desert Eagle, a karambit e a câmera das mãos são de código (models/props.js → addKaiserProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kaiser.glb'
random.seed(1750)
PELE, CASACO, CASACO_D, FORRO, MALHA, MALHA_D, CAL, PRETO, ROXO, ROXO_D, FAIXA, FAIXA_D, COURO, ACO = '#c49478', '#a5a296', '#77746a', '#4d4b46', '#26262b', '#18181c', '#28282e', '#1b1b1f', '#5b3590', '#3d2463', '#d9d4c6', '#a39c8b', '#7a5a36', '#a9abb2'
C = Corpo('kaiser', (1.0, 1.05, 0.97), PELE, MALHA,
          [(-0.05, 0.158, 0.12), (0.03, 0.154, 0.118), (0.13, 0.152, 0.116), (0.28, 0.166, 0.122), (0.4, 0.184, 0.13), (0.48, 0.182, 0.124), (0.555, 0.136, 0.1), (0.6, 0.088, 0.083), (0.62, 0.079, 0.075)],
          arm_r=(0.056, 0.047, 0.039), leg_r=(0.082, 0.065, 0.052), head_r=(0.131, 0.143, 0.156), peito=0.006, maos={'L': 'luva', 'R': 'faixa'},
          mats=lambda: {'skin': material('skin_cineraria', PELE, 0.8), 'face': material('face_cineraria', '#ffffff', 0.8), 'queima': material('skin_burn_kaiser', '#a5583f', 0.85),
                        'luva': vcol_material('gloves_kaiser', 0.8), 'faixa': vcol_material('mask_kaiser', 0.9),
                        'papel': material('cigarette', '#f2efe8', 0.8), 'brasa': material('ember', '#ff6a20', 0.5, emission='#ff5a10', strength=4)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
rnd = random.Random(71)


def trilho(T, az, n, off):  # correia que segue a superfície: interpola (ângulo, altura) e encosta em cada ponto
    q = [catmull([Vector((a, z, 0)) for a, z in az], i / n) for i in range(n + 1)]
    return [C.sup(T, v.x, v.y, off) for v in q]


arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
perna = lambda side: (lambda p, k='leg' + side: auto_weights(sk, p, k))

# ================================================================ MALHA canelada: o tronco e a gola alta amassada
T0 = arvores(C.shirt)
C.vc('canelado', merge(*[rod([C.sup(T0, a, z, 0.001) for z in [0.56 - 0.5 * k / 16 for k in range(17)]], 0.0034 * H, 4) for a in [-0.8 + 1.6 * i / 28 for i in range(29)]]), '#34343a', 'pano', C.WC, var=0.12)
gl, NG = [], 88
for z, r in ((0.58, 0.098), (0.6, 0.094), (0.622, 0.097), (0.64, 0.088), (0.662, 0.092), (0.684, 0.084), (0.704, 0.085), (0.712, 0.08), (0.7, 0.074)):
    gl.append([P(math.sin(a) * r * k, -math.cos(a) * r * k + 0.002, z - 0.016 * max(0, math.cos(a)) + 0.004 * math.sin(a * 2 + z * 40)) for a, k in [(q / NG * TAU, 1.0 if q % 2 else 1.045) for q in range(NG + 1)]])
C.vc('golaAlta', shell_grid(gl, 0.004 * H), MALHA, 'pano', lambda p: {'neck': 0.7, 'chest': 0.3}, forte=1.5)

# ================================================================ CALÇA preta, as canelas enfaixadas e os tênis
C.calca(CAL, r=(0.097, 0.094, 0.08, 0.066), quadril=(0.17, 0.132, 0.1), barra=0.36, embola=1.0, dobras=1.3)
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    N, V, giro = 170, 9.5, rnd.uniform(0, 3)
    C.corta(C.part('leg' + side), lambda c: True)
    r_ = lambda t: lk(t, [(0.0, 0.0665), (0.4, 0.0605), (1.0, 0.052)]) * H
    C.vc('canela' + side, shell_grid([[k.lerp(f, 0.3 + 0.5 * t) + D(q / 24 * TAU) * (r_(t) - 0.001 * H) for q in range(25)] for t in (0, 0.25, 0.5, 0.75, 1.0)], 0.003 * H), FAIXA_D, 'pano', perna(side))
    pts = []
    for i in range(N + 1):
        t, a = i / N, i / N * V * TAU + giro
        pts.append(k.lerp(f, 0.3 + 0.48 * t) + D(a) * r_(t) * (1.03 + 0.025 * math.sin(i * 0.9)) + UP * 0.012 * H * math.sin(a + i * 0.045))
    C.vc('faixaC' + side, rod(pts, 0.0135 * H, 6, flat=(outward((k.x, k.y)), 0.32)), FAIXA, 'pano', perna(side), var=0.2, forte=0.7)
TQ = arvores(C.quadril, C.shirt, *C.calcas.values())
def cai_(a, z, off):  # cai reta do quadril, sem colar na virilha
    rr = max((C.sup(TQ, a, zz, 0.0) - P(0, 0, zz)).length for zz in (0.06, 0.02, -0.02))
    return P(0, 0, z) + D(a) * (rr + (off + 0.004 * math.sin(a * 11 + 1) * smoothstep(0.04, -0.05, z)) * H)


C.vc('barraM', shell_grid([[C.sup(TQ, a, z, o_) if z > 0.06 else cai_(a, z, o_) for a in [-1.1 + 2.2 * i / 90 for i in range(91)]] for z, o_ in ((0.1, 0.001), (0.05, 0.003), (0.0, 0.004), (-0.05, 0.005), (-0.09, 0.005), (-0.096, 0.0))], 0.005 * H), MALHA, 'pano', C.WT, forte=1.2)
C.vc('barraMc', merge(*[rod([cai_(a, z, 0.007) for z in (-0.06, -0.092)], 0.0036 * H, 4) for a in [-1.05 + 2.1 * i / 36 for i in range(37)]]), '#34343a', 'pano', C.WT, var=0.12)
C.calcado(PRETO, '#3a3a40', cano=0.062, biqueira='#26262b', cadarco='#5a5a62', r_cano=0.057, boca='#26262b', alto_sola=0.03)
for side in ('L', 'R'):
    f, TB = sk['foot' + side], arvores(C.part('bota' + side))
    for q in (1, -1):  # a faixa roxa do lado do tênis
        pts = [C.sup(TB, q * a, (f.z + z * H - hz) / H, 0.0015, (f.x, f.y - y * H)) for a, z, y in ((1.5, -0.006, 0.07), (1.5, 0.014, 0.035), (1.6, 0.034, 0.002))]
        C.vc(f'listra{side}{q}', rod(pts, [0.0045 * H, 0.0075 * H, 0.0085 * H], 6, flat=(outward((f.x, f.y - 0.03 * H)), 0.35)), ROXO, 'couro', lambda p, g='k' + side: auto_weights(sk, p, g))

# ================================================================ CASACO do avesso: corpo curto e aberto, barra desfiada, costuras
sorte = [rnd.random() for _ in range(200)]


def rasgo_(a):  # o lado esquerdo é o que pegou fogo: a barra sobe em dentes
    a = math.atan2(math.sin(a), math.cos(a))
    q = (a + 7) / 0.085
    f = 1 - abs((q % 1) * 2 - 1)
    lado = smoothstep(-0.3, 0.9, a) * smoothstep(3.0, 2.2, a)
    return 1.0 - 0.1 * f * sorte[int(q) % 200] - lado * (0.16 + 0.5 * f * sorte[int(q * 1.3) % 200])


C.coat(0.135, 0.16, [(-0.14, 0.78), (0.0, 0.62), (0.2, 0.52), (0.38, 0.5), (0.5, 0.56), (0.6, 0.75)], m['pano'], m['pano'], lap=0.6, thick=0.014, mangas=False, solto=0.014, folds=1.5, barra=rasgo_)


def cinza(p):  # fuligem: mais suja na barra e do lado esquerdo
    s = 0.55 * smoothstep(0.15, -0.14, (p.z - hz) / H) * (0.5 + 0.5 * smoothstep(-0.05, 0.12, p.x / H)) + 0.4 * max(0, n3(p, 7 / H) - 0.15)
    return lin(CASACO).lerp(lin('#57504a'), min(0.75, s))


o = C.part('coat')
C.pinta(o, cinza, 1.7, 0.08)
for v, c in zip(o.data.vertices, o.data.color_attributes['Col'].data):  # o forro, no escuro
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [q * 0.42 for q in c.color[:3]] + [1]
for n in ('coatEdge1', 'coatEdge-1'):
    C.pinta(C.part(n), CASACO_D, 0.5)
C.tira_peca('coatHem')
TC = arvores(C.part('coat'))
gr = C.grid
nB = len(gr[-1]) - 1
fi = []
for j in range(nB * 3):  # os fios soltos da barra
    u = j / 3
    p = gr[-1][int(u)].lerp(gr[-1][min(nB, int(u) + 1)], u % 1)
    d = Vector((p.x, p.y, 0)).normalized()
    L = rnd.uniform(0.008, 0.03) * (1.5 if p.x > 0 else 1.0) * H
    fi.append(cone(tuple(p + d * 0.004 * H + UP * 0.004 * H), tuple(p + d * rnd.uniform(-0.002, 0.012) * H - UP * L + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)) * 0.007 * H), 0.0055 * H, 4))
C.vc('fiosB', merge(*fi), CASACO_D, 'pano', C.WS, var=0.2)
cost = []
for a in (1.62, -1.62, 2.55, -2.55):  # as costuras para fora (o casaco está do avesso)
    pts = [C.sup(TC, a, z, 0.004) for z in [0.52 - 0.6 * k / 16 for k in range(17)]]
    cost.append(rod(pts, 0.0052 * H, 5))
    for i in range(1, 16):  # o overloque
        t = D(a).cross(UP)
        cost.append(rod([pts[i] - t * 0.012 * H, pts[i] + D(a) * 0.003 * H + UP * 0.006 * H, pts[i] + t * 0.012 * H], 0.0022 * H, 4))
C.vc('costuras', merge(*cost), CASACO_D, 'pano', C.WC)
C.vc('pala', rod([C.sup(TC, 1.75 + (TAU - 3.5) * q / 30, 0.44, 0.004) for q in range(31)], 0.0048 * H, 5), CASACO_D, 'pano', C.WC)
for q in (1, -1):  # os painéis ROXOS dos lados, por dentro da cava
    C.vc(f'painel{q}', shell_grid([[C.sup(TC, q * (1.32 + 0.42 * j / 4) if q > 0 else q * (1.32 + 0.42 * (4 - j) / 4), z, 0.0035) for j in range(5)] for z in [0.47 - 0.4 * i / 9 for i in range(10)]], 0.004 * H), ROXO, 'pano', C.WC, var=0.14, forte=1.0)


def furo(nome, T, a, z, r, wf, eixo=None):  # buraco queimado: a borda marrom e o fundo preto da malha
    s = [rnd.uniform(0.7, 1.25) for _ in range(12)]
    esc = 1 / 0.17 if eixo is None else 1 / 0.07
    disco = lambda k, o_: [C.sup(T, a + math.sin(q / 12 * TAU) * r * k * s[q % 12] * esc, z + math.cos(q / 12 * TAU) * r * k * s[q % 12] * 1.15, o_, eixo) for q in range(13)]
    C.vc(nome + 'a', shell_grid([disco(1.45, 0.0005), disco(1.15, 0.0045), disco(0.95, 0.004)], 0.002 * H), '#6b4a34', 'pano', wf, var=0.3)
    C.vc(nome + 'b', shell_grid([disco(1.0, 0.0035), disco(0.5, 0.0025), disco(0.02, 0.0025)], 0.002 * H), '#19181b', 'pano', wf)


for i, (a, z, r) in enumerate(((0.95, 0.07, 0.017), (1.15, 0.0, 0.021), (2.1, 0.26, 0.019), (-0.85, 0.035, 0.013), (2.75, 0.12, 0.022), (-2.3, 0.04, 0.016), (0.82, 0.24, 0.011))):
    furo(f'furo{i}', TC, a, z, r, C.WC)

# bolsos com aba e botão de pressão
OC = [C.part('coat')]


def bolso(nome, q, a0, z, w, h):
    pt = lambda u, v, off: C.sup(TC, q * (a0 + u * w / 0.17), z + v, off)
    ordem = lambda g: g if q > 0 else [r[::-1] for r in g]
    C.vc(nome, shell_grid(ordem([[pt(u, h / 2 - h * i / 6, 0.004 + 0.012 * math.sin(math.pi * min(1, i / 6 * 0.9 + 0.1)) * (1 - (2 * u) ** 4)) for u in (-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5)] for i in range(7)]), 0.004 * H), '#989589', 'pano', C.WC, forte=1.2)
    borda = [pt(-0.5, h / 2, 0.006)] + [pt(u, -h / 2, 0.006) for u in (-0.5, 0, 0.5)] + [pt(0.5, h / 2, 0.006)]
    C.vc(nome + 'S', rod(borda, 0.003 * H, 4), CASACO_D, 'pano', C.WC)
    aba = [[pt(u * 1.08, h / 2 + 0.012 - 0.05 * t * (1 - 0.35 * abs(2 * u)), 0.011 + 0.007 * math.sin(math.pi * (0.15 + t * 0.6))) for u in (-0.5, -0.3, 0, 0.3, 0.5)] for t in (0, 0.3, 0.7, 1.0)]
    C.vc(nome + 'A', shell_grid(ordem(aba), 0.006 * H), CASACO, 'pano', C.WC, forte=1.1)
    C.vc(nome + 'C', rod(aba[-1], 0.0034 * H, 5), CASACO_D, 'pano', C.WC)
    C.vc(nome + 'B', ellipsoid(tuple(pt(0, h / 2 - 0.022, 0.022)), (0.0085 * H, 0.006 * H, 0.0085 * H), 10, 6), ACO, 'metal', C.WC)


for q in (1, -1):
    bolso(f'bolsoA{q}', q, 0.88, 0.375, 0.088, 0.094)
    bolso(f'bolsoB{q}', q, 1.04, 0.03, 0.1, 0.105)
C.vc('pressao', merge(*[ellipsoid(tuple(C.sup(TC, q * (C.gap(z) + 0.085), z, 0.004)), (0.0072 * H, 0.0052 * H, 0.0072 * H), 9, 5) for q in (1, -1) for z in (0.27, 0.19, 0.11, 0.03, -0.05)]), ACO, 'metal', C.WC)

# ================================================================ MANGA direita embolada no cotovelo; a cava esquerda desfiada
C.manga('R', CASACO, ate=0.47, r=(0.072, 0.074, 0.076, 0.077), dobras=1.6, target=1900, ombro=0.024, junta=0.038)
eR, hR = sk['eR'], sk['handR']
for i, (t, r, w) in enumerate(((-0.05, 0.079, 0.0175), (0.02, 0.08, 0.0185), (0.085, 0.076, 0.016))):
    q0 = eR.lerp(hR, t) if t >= 0 else eR.lerp(sk['sR'], -t)
    C.vc(f'embola{i}', rod([q0 + D(a) * (r + 0.004 * math.sin(a * 3 + i * 2)) * H + UP * 0.008 * H * math.sin(a * 2 + i) for a in [q / 24 * TAU for q in range(25)]], w * H, 7, caps=False), '#959286', 'pano', arma('R'), var=0.14, forte=1.0)
TR = arvores(C.part('mangaR'))
sR = sk['sR']
furo('furoR', TR, -1.35, (sR.lerp(eR, 0.62).z - hz) / H, 0.015, arma('R'), (sR.lerp(eR, 0.62).x, sR.y))
C.manga('L', CASACO, ate=0.215, r=(0.072, 0.074, 0.074, 0.074), dobras=1.3, target=1200, ombro=0.024, junta=0.038)
sL, eL, hL = sk['sL'], sk['eL'], sk['handL']
bL = C.part('armL')
bL.data.materials.clear(); bL.data.materials.append(m['queima'])
C.corta(bL, lambda c: c.z > sL.lerp(eL, 0.4).z)
z0 = sL.lerp(eL, 0.43)
fi = []
for i in range(46):
    a = i / 46 * TAU
    p = z0 + D(a) * 0.0715 * H
    fi.append(cone(tuple(p + UP * 0.006 * H), tuple(p + D(a) * rnd.uniform(0.0, 0.014) * H - UP * rnd.uniform(0.012, 0.042) * H), 0.0068 * H, 4))
C.vc('cavaF', merge(rod([z0 + D(q / 24 * TAU) * 0.072 * H + UP * 0.004 * H * math.sin(q * 1.7) for q in range(25)], 0.0085 * H, 6, caps=False), *fi), CASACO_D, 'pano', arma('L'), var=0.25)

# o mangote preto do braço esquerdo, de boca desfiada, e a luva
C.manga('L', MALHA, ate=0.97, r=(0.06, 0.06, 0.056, 0.047), dobras=1.25, de=0.315, nome='mangote', target=1900)
z1 = sL.lerp(eL, 0.6)
fi = [rod([z1 + D(q / 22 * TAU) * 0.0585 * H for q in range(23)], 0.0062 * H, 6, caps=False)]
for i in range(30):
    a = i / 30 * TAU
    p = z1 + D(a) * 0.059 * H
    fi.append(cone(tuple(p - UP * 0.004 * H), tuple(p + D(a) * rnd.uniform(0, 0.007) * H + UP * rnd.uniform(0.008, 0.024) * H), 0.0052 * H, 4))
C.vc('mangoteF', merge(*fi), '#1f1f24', 'pano', arma('L'), var=0.2)
C.pinta(C.part('handL'), '#1f1f23', 1.0)
C.vc('punhoL', merge(*[rod([hL + UP * (0.05 - 0.013 * i) * H + D(q / 18 * TAU) * 0.0445 * H for q in range(19)], 0.0075 * H, 6, caps=False) for i in range(3)]), '#303036', 'pano', arma('L'))

# ================================================================ FAIXAS do antebraço e da mão direitos
cp, cf = lin(PELE), lin(FAIXA)
C.pinta(C.part('handR'), lambda p, z=hR.z: cf if (p.z - z) / H > -0.058 else cp, 1.0)
C.corta(C.part('armR'), lambda c: c.z > hR.z + 0.03 * H)
rf = lambda t: lk(t, [(0.0, 0.056), (0.5, 0.051), (1.0, 0.0435)]) * H
C.vc('faixaBase', shell_grid([[eR.lerp(hR, 0.1 + 0.88 * t) + D(q / 22 * TAU) * rf(t) for q in range(23)] for t in (0, 0.25, 0.5, 0.75, 1)], 0.003 * H), FAIXA_D, 'pano', arma('R'))
N, V, pts = 190, 11, []
for i in range(N + 1):
    t, a = i / N, i / N * V * TAU
    pts.append(eR.lerp(hR, 0.1 + 0.88 * t) + D(a) * rf(t) * (1.035 + 0.02 * math.sin(i * 1.1)) + UP * 0.011 * H * math.sin(a + i * 0.04))
C.vc('faixaR', rod(pts, 0.0125 * H, 6, flat=(outward((eR.x, eR.y)), 0.32)), FAIXA, 'pano', arma('R'), var=0.2, forte=0.7)
TH = arvores(C.part('handR'))
voltas = [rod([C.sup(TH, q / 20 * TAU, (hR.z - hz) / H - 0.012 - 0.017 * i + 0.006 * math.sin(q / 20 * TAU + i * 2), 0.0015, (hR.x, hR.y), 0.1) for q in range(21)], 0.0098 * H, 6, caps=False, flat=(outward((hR.x, hR.y)), 0.35)) for i in range(3)]
C.vc('faixaMao', merge(*voltas), FAIXA, 'pano', arma('R'), var=0.2)
q0 = eR.lerp(hR, 0.75) + D(-2.2) * 0.05 * H  # a ponta solta
C.vc('faixaPonta', rod([catmull([q0, q0 + D(-2.2) * 0.02 * H - UP * 0.03 * H, q0 + D(-2.5) * 0.026 * H - UP * 0.075 * H, q0 + D(-2.1) * 0.018 * H - UP * 0.115 * H], i / 12) for i in range(13)], 0.0125 * H, 6, flat=(outward((eR.x, eR.y)), 0.22)), FAIXA, 'pano', arma('R'), var=0.2)

# ================================================================ CAPUZ caído: a boca larga que vira lapela no peito e o saco nas costas
K = Clay(0.035)
boca = [P(0.066, -0.158, 0.405), P(0.084, -0.146, 0.47), P(0.106, -0.102, 0.556), P(0.128, -0.02, 0.612), P(0.115, 0.066, 0.64), P(0.062, 0.12, 0.652), P(0.0, 0.136, 0.654)]
for q in (1, -1):
    K.chain([Vector((p.x * q, p.y, p.z)) for p in boca], [r * H for r in (0.012, 0.024, 0.033, 0.037, 0.039, 0.04, 0.04)])
    K.chain([P(q * 0.105, 0.075, 0.615), P(q * 0.08, 0.135, 0.56), P(0, 0.168, 0.52)], [0.042 * H, 0.052 * H, 0.055 * H])
K.chain([P(0, 0.14, 0.63), P(0, 0.17, 0.565), P(0, 0.175, 0.505)], [0.036 * H, 0.052 * H, 0.044 * H])
o = b.add('capuz', K.mesh(res=0.0085, smooth=2, target=3800, disp=lambda p: 0.01 * H * (ridge(p.z / H * 14 + abs(p.x) / H * 13 + n3(p, 6) * 1.7, 2) - 0.4)), m['pano'], region='body', subdiv=0, weight_fn=C.WC)
C.pinta(o, cinza, 1.5)
C.vc('capuzB', merge(*[rod([catmull([Vector((p.x * q * 0.86, p.y * 1.0 - 0.012 * H * (p.y < 0), p.z + 0.026 * H)) for p in boca], i / 26) for i in range(27)], 0.0055 * H, 5) for q in (1, -1)]), CASACO_D, 'pano', C.WC)
C.vc('forroC', shell_grid([[P(math.sin(a) * r, -math.cos(a) * r + 0.006, z - 0.02 * max(0, math.cos(a))) for a in [1.0 + (TAU - 2.0) * q / 30 for q in range(31)]] for z, r in ((0.648, 0.118), (0.618, 0.106), (0.586, 0.1))], 0.003 * H), FORRO, 'pano', C.WC)

# ================================================================ ALÇA marrom em diagonal e a Polaroid no quadril direito
TA = arvores(C.part('coat'), C.shirt, *[C.part(f'bolso{k}{q}{x}') for k in 'AB' for q in (1, -1) for x in ('', 'A')])
al = [P(0.125, 0.0, 0.632), P(0.118, -0.05, 0.605)] + trilho(TA, ((0.62, 0.52), (0.45, 0.45), (0.22, 0.38), (-0.1, 0.3), (-0.42, 0.22), (-0.72, 0.13), (-0.92, 0.04), (-0.98, -0.06)), 44, 0.0065)
cd = C.sup(TA, -0.98, -0.1, 0.034)
C.vc('alcaP', rod(al, 0.0125 * H, 6, flat=(outward((0, 0)), 0.32)), COURO, 'couro', C.WC, forte=0.8)
C.vc('alcaPc', rod([P(0.125, 0.0, 0.632), P(0.105, 0.075, 0.61)] + trilho(TA, ((2.7, 0.46), (TAU - 2.9, 0.34), (TAU - 2.2, 0.2), (TAU - 1.6, 0.06), (TAU - 1.1, -0.06)), 36, 0.0065), 0.0125 * H, 6, flat=(outward((0, 0)), 0.32)), COURO, 'couro', C.WC)
cam = lambda part: gira(part, -0.98, cd)
C.vc('polaroid', cam(box((0, 0, 0), (0.115 * H, 0.062 * H, 0.085 * H), bevel=0.012)), '#cfcabb', 'couro', C.WS, var=0.06)
C.vc('polaroidF', merge(cam(box((0, -0.034 * H, -0.032 * H), (0.105 * H, 0.012 * H, 0.016 * H), bevel=0.002)), cam(box((0.036 * H, -0.031 * H, 0.03 * H), (0.026 * H, 0.012 * H, 0.016 * H), bevel=0.002))), '#26252a', 'couro', C.WS)
C.vc('polaroidA', cam(box((0, -0.033 * H, -0.017 * H), (0.114 * H, 0.004 * H, 0.008 * H))), '#c9a13a', 'couro', C.WS)
v_, f_, u_ = ellipsoid((0, 0, 0), (0.027 * H, 0.018 * H, 0.027 * H), 18, 8)
C.vc('polaroidL', cam((([tuple(Vector(p) + Vector((-0.012 * H, -0.031 * H, 0.012 * H))) for p in v_]), f_, u_)), '#17181d', 'metal', C.WS)

# ================================================================ MOCHILA preta de alças roxas
G = C.mochila('mochila', '#26252c', '#1c1b21', z=0.3, w=0.25, h=0.33, d=0.125, debrum='#131217', alca=ROXO, objs=arvores(C.part('coat'), C.part('capuz'), *[C.part(f'bolso{k}{q}{x}') for k in 'AB' for q in (1, -1) for x in ('', 'A', 'B')]))
C.vc('mochilaZ', merge(rod([G(math.sin(a) * 0.125, -0.071 - 0.004 * math.cos(a), 0.03 - math.cos(a) * 0.1) for a in [-2.3 + 4.6 * i / 20 for i in range(21)]], 0.0038 * H, 5)), ROXO_D, 'metal', C.WC)

# ================================================================ CABELO preto espetado, a franja para a direita dele
C.hair_tools((20, 70))
CAB, CAB_R = '#24242a', '#0c0c0f'
low = lambda a: lk(a, [(-180, -40), (-128, -26), (-108, -8), (-88, 6), (-66, 6), (-50, 24), (-30, 42), (0, 48), (28, 44), (48, 34), (66, 18), (86, 10), (108, -8), (128, -26), (180, -40)])
C.calota(low, '#141418', 0.036)
M = []
for t0, base, n, r, desce, sai in ((0.62, 0.016, 32, 0.0185, 0.045, 0.03), (0.36, 0.033, 26, 0.0205, 0.04, 0.045), (0.1, 0.044, 20, 0.021, 0.03, 0.055)):
    for k in range(n):
        a = -180 + 360 * (k + random.uniform(-0.3, 0.3)) / n
        if -62 < a < 46:
            continue
        curto = 0.6 if a > 0 and abs(a) < 120 else 1.0  # o lado queimado é mais curto
        e_ = low(a) + (0 if t0 > 0.5 else 16 if t0 > 0.3 else 32) + random.uniform(-6, 6)
        p1, p2, p3 = C.from_part(a, e_, t0, base), C.from_part(a, e_, (t0 + 1) / 2, base + 0.016), C.on(a, e_, base + 0.01)
        M.append(C.lock([p1, p2, p3, p3 + C.dir(a + random.uniform(-20, 20), -14) * random.uniform(0.5, 1.2) * sai * H - UP * desce * curto * (1.5 if abs(a) > 125 else 1.0) * random.uniform(0.6, 1.5) * H], r * random.uniform(0.85, 1.12), 6, 0.45, r0=0.6, tip=0.03))
for a, el, L, g in ((30, 66, 0.055, 18), (-10, 74, 0.06, -8), (62, 60, 0.05, 34), (120, 62, 0.055, 10), (-60, 64, 0.06, -20), (-120, 60, 0.055, 0), (175, 58, 0.055, 12), (5, 58, 0.05, 30)):  # as pontas levantadas do alto
    p = C.on(a, el, 0.04)
    d = (C.dir(a + g, el - 26) + UP * 0.25).normalized()
    M.append(C.lock([C.from_part(a, el, 0.2, 0.034), p, p + d * L * 0.6 * H, p + d * L * H - UP * 0.012 * H], 0.0185, 6, 0.5, r0=0.7, tip=0.03))
for a0, a1, e1, r, vol in ((18, 34, 20, 0.0165, 0.0), (24, 48, 10, 0.0165, 0.0), (12, 18, 24, 0.0145, 0.004), (4, 4, 14, 0.0155, 0.01), (0, -9, 2, 0.017, 0.014), (-6, -20, -12, 0.0185, 0.018), (-12, -30, -26, 0.0195, 0.016), (-18, -41, -32, 0.0195, 0.012), (-26, -53, -30, 0.019, 0.006), (-34, -64, -20, 0.018, 0.002), (-42, -74, -10, 0.017, 0.0), (6, -14, 12, 0.0135, 0.026), (-2, -26, -4, 0.014, 0.028)):
    M.append(C.lock([C.on(20 + (a0 - 20) * 0.4, 68, 0.038), C.on(a0, 58, 0.066 + vol), C.on((a0 + a1) / 2, (54 + e1) / 2 + 7, 0.06 + vol), C.on(a1 * 0.98, e1 + 13, 0.046 + vol), C.on(a1 * 0.93, e1, 0.03 + vol)], r, 6, 0.42, r0=0.65, tip=0.03))
C.cabelo(M, CAB, raiz=CAB_R)

# ================================================================ ARGOLA na orelha direita e o CIGARRO (prop_: o jogo sabe esconder)
ear = C.part('ear-1')
ec = ear.matrix_world @ (sum((v.co for v in ear.data.vertices), Vector()) / len(ear.data.vertices))
lobo = ec + Vector((-0.012 * H, -0.004 * H, -0.03 * H))
C.vc('argola', rod([lobo + Vector((0, math.sin(a) * 0.011 * H, -math.cos(a) * 0.011 * H + 0.01 * H)) for a in [i / 14 * TAU for i in range(15)]], 0.0026 * H, 5, caps=False), ACO, 'metal', region='head')
bo = Vector((-0.04 * H, hc.y - 0.15 * H, hc.z - 0.075 * H))
b.add('prop_cigarette', tube([(bo.x, bo.y, bo.z, 0.007, 0.007), (bo.x - 0.05, bo.y - 0.035, bo.z - 0.012, 0.007, 0.007)], 6), m['papel'], region='head', subdiv=0)
b.add('prop_cigaretteEmber', ellipsoid((bo.x - 0.052, bo.y - 0.037, bo.z - 0.013), (0.008, 0.008, 0.008), 6, 4), m['brasa'], region='head', subdiv=0)
C.fim(OUT, {'capuz': 3400})
