"""
ESCARLATA (Camila Perez), a líder dos COURAÇAS (Hexatombe) — public/models/escarlata.glb
Feita do zero com a roupa_lib. Artes da galeria da wiki "Escarlata", vistas de perto antes de modelar:
  · "Arte Escarlata em Hexatombe" (corpo inteiro, 3/4 de frente): a principal, para silhueta, cores e rosto;
  · "Arte Escarlata de costas em Hexatombe": cabelo atrás, placas do quadril, aros da gaiola, saltos;
  · "Arte Conceitual Escarlata": braços abertos, as garras de perfil, a gaiola inteira;
  · "Arte Eloy e Escarlata em Arquivos Secretos": a gaiola vista de baixo.
Peças: cabelo vermelho-escuro repartido no meio, franja aberta, por dentro da gola, com as mechas saindo embaixo dela no peito e nas costas;
coroa de espinhos num arco inclinado; gola de metal com as hastes douradas; corselete de aço com costelas douradas; placas de três lâminas nos
dois lados do quadril; gaiola aberta na frente com elos de verdade; perna direita de armadura e bota de salto fino, esquerda com a canela
costurada, meia de malha e botim; braçadeiras de lâminas e as GARRAS (a arma) presas nos ossos das mãos.
PROPOSTA: altura 1,75 m de salto (a wiki não dá). DIFERENTE DA ARTE, de propósito: a cota fecha o peito até a gola e desce até perto do joelho.
Rosto e tecido da cota são imagens pintadas aqui e levadas dentro do .glb (o jogo usa a do código se existir uma com o mesmo nome).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *
import numpy as np

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'escarlata.glb'
random.seed(666)
R_ = random.uniform
PELE, COURO, COURO_C, ACO, ACO_L, OURO, OURO_D, RUBRO = '#b98b77', '#19171a', '#322e33', '#4a4341', '#7b716b', '#73521f', '#432c13', '#4e0d10'


# ================================================================ TELA: pintura em numpy (sRGB), nas mesmas contas dos rostos do jogo
class Tela:
    def __init__(s, w, h, k):
        s.k, s.A = k, np.zeros((h * k, w * k, 3), np.float32)
        s.Y, s.X = np.mgrid[0:h * k, 0:w * k].astype(np.float32)
        s.X, s.Y = (s.X + 0.5) / k, (s.Y + 0.5) / k

    def cor(s, c):
        return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)

    def poe(s, m, c, a=1.0):
        m = np.clip(m, 0, 1)[..., None] * a
        s.A[:] = s.A * (1 - m) + s.cor(c) * m

    def dist(s, pts, r):
        d = np.full(s.X.shape, 1e9, np.float32)
        r = r if isinstance(r, (list, tuple)) else [r] * len(pts)
        for (x0, y0), (x1, y1), r0, r1 in zip(pts, pts[1:], r, r[1:]):
            dx, dy = x1 - x0, y1 - y0
            t = np.clip(((s.X - x0) * dx + (s.Y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(s.X - x0 - dx * t, s.Y - y0 - dy * t) - (r0 + (r1 - r0) * t))
        return d

    def linha(s, pts, larg, c, a=1.0, tex=None, mole=1.0):
        r = [q / 2 for q in larg] if isinstance(larg, (list, tuple)) else larg / 2
        m = np.clip(0.5 - s.dist(pts, r) * s.k / mole, 0, 1)
        s.poe(m if tex is None else m * tex, c, a)

    def forma(s, pts, c, a=1.0, clip=None):
        m = np.zeros(s.X.shape, bool)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            if y0 != y1:
                m ^= ((y0 > s.Y) != (y1 > s.Y)) & (s.X < (x1 - x0) * (s.Y - y0) / (y1 - y0) + x0)
        m = m.astype(np.float32)
        m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5
        if clip is not None:
            m = m * clip
        s.poe(m, c, a)
        return m

    def mancha(s, x, y, rx, ry, c, a, clip=None):
        d = np.hypot((s.X - x) / rx, (s.Y - y) / ry)
        m = np.clip(1 - d, 0, 1) ** 1.3
        s.poe(m if clip is None else m * clip, c, a)

    def imagem(s, nome):
        h, w = s.A.shape[:2]
        im = bpy.data.images.new(nome, w, h, alpha=False)
        px = np.ones((h, w, 4), np.float32)
        px[..., :3] = np.clip(s.A[::-1], 0, 1)
        im.pixels.foreach_set(px.ravel())
        im.update(); im.pack()
        return im


def curva(p0, c, p1, n=12):
    return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p1[1]) for t in [i / n for i in range(n + 1)]]


def pinta_rosto():
    T, CX, EY, NY, MY = Tela(512, 256, 2), 256, 120, 146, 170
    T.A[:] = T.cor(PELE)
    T.poe(np.clip((np.hypot(T.X - CX, T.Y - 135) - 40) / 130, 0, 1), '#281410', 0.3)
    rn = np.random.default_rng(5)
    f = rn.random((64, 128)).astype(np.float32)
    f = np.kron(f, np.ones((8, 8), np.float32))
    for _ in range(3):
        f = (f + np.roll(f, 3, 0) + np.roll(f, -3, 0) + np.roll(f, 3, 1) + np.roll(f, -3, 1)) / 5
    seco = np.clip(0.45 + 1.1 * f, 0, 1)  # a tinta falha onde a mão passou seca
    for s in (1, -1):
        T.mancha(CX + s * 47, 154, 20, 22, '#8a4038', 0.3)
        T.mancha(CX + s * 55, 190, 26, 34, '#5e1013', 0.55, seco)                # o sangue na mandíbula
        T.mancha(CX + s * 33, EY - 5, 25, 15, '#7a1216', 0.85)                   # a sombra vermelha da pálpebra
        T.mancha(CX + s * 32, EY + 9, 20, 9, '#5a1a1c', 0.6)
    # as CRUZES: a grande desce da testa ao nariz e volta no queixo; uma embaixo de cada olho
    tinta, viva = '#7d0d14', '#9c1a20'
    T.linha([(CX - 1, 58), (CX + 1, 88), (CX - 2, 118), (CX - 1, 141)], [11, 12.5, 10, 6], tinta, 0.95, seco)
    T.linha([(CX - 25, 84), (CX, 81), (CX + 24, 83)], [7, 11, 7], tinta, 0.95, seco)
    T.linha([(CX + 1, 62), (CX + 2, 112)], [3, 3.5], viva, 0.6, seco)
    T.linha([(CX, 180), (CX - 1, 203)], [7, 4.5], tinta, 0.85, seco)
    for s in (1, -1):
        T.linha([(CX + s * 34, 129), (CX + s * 35, 146), (CX + s * 34, 165)], [8.5, 8, 3.5], tinta, 0.95, seco)
        T.linha([(CX + s * 20, 141), (CX + s * 34, 139.5), (CX + s * 49, 142)], [5, 7.5, 4], tinta, 0.95, seco)
        T.linha([(CX + s * 36, 132), (CX + s * 36, 156)], [2.5, 2], viva, 0.55, seco)
    # olhos MEL, amendoados, com o canto de fora subindo
    for s in (1, -1):
        x, y, w, h, tl = CX + s * 32, EY, 17, 7.6, 0.15
        R = lambda q: (x + s * (q[0] * math.cos(tl) + q[1] * math.sin(tl)), y - q[0] * math.sin(tl) + q[1] * math.cos(tl))
        cima, baixo = curva((-w, 1.5), (0, -h * 1.3), (w, -0.5)), curva((w, -0.5), (0, h * 0.95), (-w, 1.5))
        m = T.forma([R(q) for q in cima + baixo[1:-1]], '#e6dccf')
        T.poe(m * (np.hypot(T.X - x, T.Y - y + 0.8) < 6.6), '#34290e')
        T.poe(m * np.clip(5.6 - np.hypot(T.X - x, T.Y - y - 0.6), 0, 1), '#7a6420')
        T.poe(m * np.clip(3.4 - np.hypot(T.X - x, T.Y - y - 2.2), 0, 1), '#a8923c', 0.8)
        T.poe(m * np.clip(3.1 - np.hypot(T.X - x, T.Y - y + 0.6), 0, 1), '#0a0506')
        T.poe(m * np.clip((y - 2.2 - T.Y) / 2, 0, 1), '#2a0c0e', 0.55)
        T.poe(np.clip(2.1 - np.hypot(T.X - x - 2.4, T.Y - y + 3.2), 0, 1), '#fff6e8')
        T.linha([R(q) for q in cima] + [R((w + 7, -4.5))], [2.2] + [4.6] * 11 + [4.4, 0.8], '#12080a')
        T.linha([R(q) for q in baixo], [2.4] + [1.7] * 11 + [1.0], '#2a1012', 0.85)
        T.linha([R(q) for q in curva((-w + 1, -4.5), (0, -h * 1.75), (w + 1, -6.5))], 1.3, '#4a1a1a', 0.7)
        # a sobrancelha: fina, arqueada, a ponta de dentro baixa (mandona)
        T.linha([(CX + s * a, b_) for a, b_ in ((15, EY - 11), (29, EY - 16), (43, EY - 19.5), (57, EY - 14.5))], [5.4, 5.6, 4.2, 1.2], '#2b1210', 0.95)
    # nariz e boca
    T.linha([(CX - 5, NY - 24), (CX - 7, NY - 8), (CX - 5.5, NY)], [1.2, 1.8, 1.4], '#6e3a30', 0.55)
    for s in (1, -1):
        T.mancha(CX + s * 5.5, NY + 2.5, 3.8, 2.6, '#3e1a16', 1.0)
        T.linha([(CX + s * 9, NY - 3), (CX + s * 10, NY + 1), (CX + s * 8, NY + 3)], 1.2, '#6e3a30', 0.6)
    T.mancha(CX, NY - 5, 5, 6, '#f0cdb8', 0.5)
    lab = [(CX - 19, MY), (CX - 9, MY - 5.2), (CX - 3, MY - 6.8), (CX, MY - 5.2), (CX + 3, MY - 6.8), (CX + 9, MY - 5.2), (CX + 20, MY - 1.2)]
    T.forma(lab + [(CX + 11, MY + 5.6), (CX, MY + 7.8), (CX - 11, MY + 5.8)], '#8a2f30', 0.95)
    T.mancha(CX, MY + 4, 9, 3, '#c46a62', 0.75)
    T.linha([(CX - 19, MY), (CX - 7, MY + 0.8), (CX, MY - 0.4), (CX + 7, MY + 0.6), (CX + 21, MY - 2.4)], [1.4, 2.2, 2, 2.2, 1.2], '#2c0a0c')
    T.mancha(CX, MY + 13, 10, 3.5, '#6e3a30', 0.4)
    # os cortes COSTURADOS: na testa, na bochecha e no queixo
    for a, b_, n in (((CX + 6, 76), (CX + 37, 60), 6), ((CX - 34, 74), (CX - 14, 95), 5), ((CX - 62, 150), (CX - 44, 176), 5), ((CX + 48, 168), (CX + 62, 188), 4)):
        T.linha([a, b_], [1.6, 2.2], '#4a1014', 0.95)
        dx, dy = b_[0] - a[0], b_[1] - a[1]
        L = math.hypot(dx, dy)
        for i in range(n):
            t = (i + 0.5) / n
            px, py = a[0] + dx * t, a[1] + dy * t
            T.linha([(px - dy / L * 4, py + dx / L * 4), (px + dy / L * 4, py - dx / L * 4)], 1.2, '#230a0c', 0.95)
    return T.imagem('rosto_escarlata')


def pinta_cota():
    """um quadrado que se repete: 4 colunas × 6 fileiras de elos, meio passo desencontradas"""
    T = Tela(128, 128, 1)
    T.A[:] = T.cor('#1a1112')
    for j in range(-1, 7):
        for i in range(-1, 5):
            cx, cy = (i + 0.5 * (j % 2)) * 32 + 8, j * 21.33 + 10
            arco = lambda a0, a1, r: [(cx + math.cos(a0 + (a1 - a0) * k / 12) * r, cy + math.sin(a0 + (a1 - a0) * k / 12) * r * 0.92) for k in range(13)]
            T.linha(arco(0, TAU, 14.5), 9, '#0e0809', 0.9)
            T.linha(arco(0, TAU, 14.5), 5.4, '#5d5551')
            T.linha(arco(-2.9, -0.5, 14.9), [1.5, 3, 3.4, 3.6, 3.4, 3, 2.6, 2.2, 2, 1.6, 1.2, 1, 0.6], '#b3aaa1', 0.95)
            T.linha(arco(0.4, 2.4, 14.2), 2.2, '#382c2b', 0.8)
    return T.imagem('cota_escarlata')


def com_imagem(m, im, vcol=False):
    """liga a imagem na cor base (× a cor por vértice, se vcol)"""
    nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
    if vcol:
        at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
        mx.inputs[0].default_value = 1.0
        ent = [i for i in mx.inputs if i.type == 'RGBA']
        nt.links.new(tx.outputs['Color'], ent[0]); nt.links.new(at.outputs['Color'], ent[1])
        nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), bs.inputs['Base Color'])
    else:
        nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
    return m


def mats():
    cota = bpy.data.materials.new('cota_escarlata'); cota.use_nodes = True
    return {'skin': material('skin_escarlata', PELE, 0.8), 'face': com_imagem(material('face_escarlata', '#ffffff', 0.8), pinta_rosto()),
            'cota': com_imagem(cota, pinta_cota(), True), 'pele': vcol_material('MAT_SKIN_pele_escarlata', 0.8), 'aco': vcol_material('armor_escarlata', 0.45),
            'elos': vcol_material('fine_elos_escarlata', 0.5)}


PERFIL = [(-0.06, 0.15, 0.116), (0.0, 0.147, 0.112), (0.08, 0.128, 0.1), (0.18, 0.111, 0.089), (0.27, 0.125, 0.097), (0.36, 0.149, 0.107), (0.44, 0.161, 0.109), (0.52, 0.154, 0.099), (0.565, 0.116, 0.085), (0.605, 0.068, 0.066), (0.62, 0.058, 0.057)]
C = Traje('escarlata', (0.9, 0.86, 0.97), PELE, 'cota', PERFIL, arm_r=(0.05, 0.042, 0.035), leg_r=(0.08, 0.06, 0.047), head_r=(0.123, 0.137, 0.152), peito=0.022, dobra=0.0, neck_r=0.047, pernas=False, mats=mats)
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
W1 = lambda osso: (lambda p: {osso: 1.0})
wA = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))
wL = lambda side: (lambda p, g='leg' + side: auto_weights(sk, p, g))
wK = lambda side: (lambda p, g='k' + side: auto_weights(sk, p, g))
cil = lambda a, r, z, ry=None: P(math.sin(a) * r, -math.cos(a) * (ry or r), z)


def curvo(x, ks):
    """interpola liso por (x, valor), sem os degraus do lk"""
    ks = sorted(ks)
    n = len(ks) - 1
    x = max(ks[0][0], min(ks[-1][0], x))
    i = next((k for k in range(n) if x <= ks[k + 1][0]), n - 1)
    (x0, v0), (x1, v1) = ks[i], ks[i + 1]
    inc = lambda j: 0.0 if j in (0, n) and False else (ks[min(n, j + 1)][1] - ks[max(0, j - 1)][1]) / (ks[min(n, j + 1)][0] - ks[max(0, j - 1)][0])
    h = x1 - x0
    t = (x - x0) / h
    return (2 * t ** 3 - 3 * t ** 2 + 1) * v0 + (t ** 3 - 2 * t * t + t) * h * inc(i) + (3 * t * t - 2 * t ** 3) * v1 + (t ** 3 - t * t) * h * inc(i + 1)


def mancha(base, sangue=RUBRO, luz=None, seed=0.0, quanto=0.5, esc=9.0):
    """aço vivido: riscos claros e as manchas de sangue seco e ferrugem da arte"""
    c0, c1, c2 = lin(base), lin(sangue), lin(luz or base)

    def f(p):
        q = Vector((p.x, p.y, p.z)) / H
        n = n3(q + Vector((seed, 1.7 * seed, 0)), esc) + 0.45 * n3(q + Vector((0, seed, seed)), esc * 2.7)
        k = smoothstep(0.32 - 0.5 * quanto, 0.62 - 0.4 * quanto, n)
        r = smoothstep(0.1, 0.5, n3(q * 1.0 + Vector((3 + seed, 0, 0)), 16))
        return c0.lerp(c2, 0.45 * r).lerp(c1, 0.8 * k)
    return f


def enfia(nome, part, cor, mat='metal', wf=None, region='body', forte=0.5, var=0.1):
    return C.vc(nome, part, cor, mat, wf, region, var, 0, forte)


def espinho(p, d, comp, r=0.0075, seg=5):
    d = Vector(d).normalized()
    return cone(tuple(Vector(p) - d * 0.004 * H), tuple(Vector(p) + d * comp * H), r * H, seg)


def vara(pts, rs, n=14, seg=6):
    """haste curva que afina: pts passam pela Catmull; rs = [(t, raio H)]"""
    return rod([catmull(pts, i / n) for i in range(n + 1)], [lk(i / n, rs) * H for i in range(n + 1)], seg)


def lamina(rows, esp):
    return shell_grid(rows, esp * H)


# ================================================================ TRONCO: a cota fecha do quadril até dentro da gola
for l in C.shirt.data.uv_layers.active.data:
    l.uv = (l.uv[0] * 9, l.uv[1] * 7)
sg = mancha('#cfc8c2', '#a04040', '#ffffff', 2.0, 0.45)
C.pinta(C.shirt, sg, 0.6)
C.corta(C.shirt, lambda c: (c.z - hz) / H < -0.04)
bpy.context.view_layer.update()
TT = arvores(C.shirt)

# ================================================================ PERNAS: calção de cota até perto do joelho; a direita de couro por baixo do aço, a esquerda costurada
RP = [(0.0, 0.092), (0.12, 0.088), (0.3, 0.076), (0.44, 0.06), (0.5, 0.0565), (0.56, 0.0525), (0.68, 0.0575), (0.8, 0.047), (0.93, 0.036), (1.0, 0.036)]
for side in 'LR':
    linhas = []
    for i in range(30):
        t = 0.06 + 0.9 * i / 29
        c, r = C.eixo_perna(side, t), curvo(t, RP)
        tras = 0.012 * math.exp(-((t - 0.67) / 0.09) ** 2)      # a panturrilha
        jo = 0.006 * math.exp(-((t - 0.495) / 0.03) ** 2)       # o joelho
        linhas.append((c.x, c.y + (tras - jo) * 0.6 * H, c.z, r * H, (r + (tras + jo) * 0.5) * H))
    sang = mancha(PELE, '#6e1e1e', None, 4.0, 0.42, 6.0)
    o = b.add('perna' + side, tube(linhas, 22), m['pele'], region='body', subdiv=0, weight_fn=wL(side))
    c_b = lin('#5e1a1c')
    C.pinta(o, (lambda p: sang(p).lerp(c_b, 0.75 * smoothstep(0.33 * H, 0.12 * H, p.z))) if side == 'L' else COURO, 0.7, 0.05)
    C.corta(o, lambda c: c.z < 0.135 * H)   # dentro da bota não há perna: a pele furava o couro
J = Clay(0.035)
J.ell((0, 0.004 * H, hz - 0.018 * H), (0.158 * H, 0.124 * H, 0.1 * H)).ell((0, -0.004 * H, hz - 0.1 * H), (0.07 * H, 0.096 * H, 0.055 * H))
for s, side in ((1, 'L'), (-1, 'R')):
    J.ell((s * 0.066 * H, 0.046 * H, hz - 0.085 * H), (0.078 * H, 0.076 * H, 0.076 * H))
    J.chain([C.eixo_perna(side, t) for t in (0.09, 0.22, 0.34)], [0.097 * H, 0.09 * H, 0.081 * H], k=0.02)
calcao = b.add('calcao', J.mesh(res=0.0095, smooth=3, target=4200), m['cota'], region='body', subdiv=0, weight_fn=lambda p: body_weights(sk, p))
C.fatia(calcao, Vector((0, 0, C.eixo_perna('L', 0.37).z)), -UP)
uv = (calcao.data.uv_layers.active or calcao.data.uv_layers.new(name='UVMap')).data
for f in calcao.data.polygons:
    s = 1 if f.center.x > 0 else -1
    Q = [calcao.data.vertices[calcao.data.loops[i].vertex_index].co for i in f.loop_indices]
    cx = lambda q: 0.0 if q.z > hz - 0.06 * H else s * sk['lL'].x
    U = [math.atan2(q.x - cx(q), -q.y) / TAU * (6 if f.center.z < hz - 0.06 * H else 9) for q in Q]
    per = 6 if f.center.z < hz - 0.06 * H else 9
    for i, q, u in zip(f.loop_indices, Q, U):
        uv[i].uv = (u + per * round((U[0] - u) / per), q.z / H * 10.5)
C.pinta(calcao, mancha('#a8a09b', '#8a3434', '#d8d0ca', 7.0, 0.4), 0.5)
C.quadril, C.calcas = calcao, {'L': calcao, 'R': calcao}
bpy.context.view_layer.update()
C.TJ = arvores(calcao, C.part('pernaL'), C.part('pernaR'))
per = C.perna

# as costuras da perna esquerda: um corte comprido e os pontos atravessados
cortes = []
for (t0, a0), (t1, a1) in (((0.42, -0.8), (0.47, 0.5)), ((0.55, 0.9), (0.62, -0.5)), ((0.64, -1.4), (0.71, -0.2)), ((0.68, 0.3), (0.655, 1.7)), ((0.75, 0.9), (0.81, -0.5)), ((0.6, 2.2), (0.7, 3.4)), ((0.76, 2.4), (0.72, 3.9)), ((0.83, 0.1), (0.8, 1.6)), ((0.44, 2.0), (0.46, 3.6))):
    L_ = [per('L', t0 + (t1 - t0) * i / 8, a0 + (a1 - a0) * i / 8, 0.0008) for i in range(9)]
    cortes.append(rod(L_, 0.0021 * H, 4))
    for i in range(1, 8):
        d = (L_[i + 1] - L_[i - 1]).normalized()
        n = (L_[i] - C.eixo_perna('L', t0 + (t1 - t0) * i / 8)).normalized()
        x = d.cross(n)
        cortes.append(rod([L_[i] - x * 0.0085 * H, L_[i] + n * 0.0012 * H, L_[i] + x * 0.0085 * H], 0.0014 * H, 3))
enfia('costuras', merge(*cortes), '#3a0c10', 'elos', wL('L'))   # material fine_: sem contorno, senão o ponto vira risco

# tiras de couro na coxa, com a argola dourada
tiras, argolas = {'L': [], 'R': []}, {'L': [], 'R': []}
for side, ts in (('L', (0.365, 0.415, 0.465)), ('R', (0.25, 0.4))):
    s = 1 if side == 'L' else -1
    for t in ts:
        an = lambda dt, o: [per(side, t + dt + 0.006 * math.sin(q / 26 * TAU + s), q / 26 * TAU, o) for q in range(27)]
        tiras[side].append(lamina([an(-0.013, 0.003), an(-0.01, 0.006), an(0.01, 0.006), an(0.013, 0.003)], 0.005))
        c = per(side, t, s * 0.7, 0.011)
        n = D(s * 0.7); u = n.cross(UP)
        argolas[side].append(rod([c + (u * math.cos(k / 12 * TAU) + UP * math.sin(k / 12 * TAU)) * 0.0145 * H for k in range(13)], 0.0036 * H, 5, caps=False))
    enfia('tiras' + side, merge(*tiras[side]), COURO, 'couro', wL(side))
    enfia('argolas' + side, merge(*argolas[side]), OURO, 'metal', wL(side))

# ================================================================ CORSELETE de aço: bico no peito, bico no ventre, as costelas douradas
topo = lambda a: curvo(abs(RI(a)), [(0, 0.41), (0.14, 0.396), (0.5, 0.348), (1.0, 0.338), (1.7, 0.352), (2.5, 0.372), (3.1416, 0.405)])
base = lambda a: curvo(abs(RI(a)), [(0, 0.022), (0.3, 0.05), (0.75, 0.098), (1.3, 0.122), (1.9, 0.115), (2.6, 0.062), (3.1416, 0.022)])
NC = 64


def cors(a, z, off=0.0):
    abre = 0.022 * smoothstep(0.15, 0.03, z) + 0.01 * smoothstep(0.05, 0.0, z)
    return C.sup(TT, a, z, 0.011 + abre + off)


rows = [[cors(q / NC * TAU, topo(q / NC * TAU) * (1 - t) + base(q / NC * TAU) * t, -0.006 if t in (0, 1) else 0.0) for q in range(NC + 1)] for t in [i / 16 for i in range(17)]]
rows = [[(rows[i][j] * 2 + rows[max(0, i - 1)][j] + rows[min(16, i + 1)][j]) / 4 if 0 < i < 16 else rows[i][j] for j in range(NC + 1)] for i in range(17)]
COSTELAS = [0.17, 0.48, 0.84, 1.3, 1.85, 2.4, 2.9]
c_aco = mancha(ACO, RUBRO, ACO_L, 1.0, 0.42)


def cor_cors(p):  # cada gomo entre as costelas tem o meio claro e a emenda escura
    a = abs(math.atan2(p.x, -p.y))
    d = min(abs(a - k) for k in COSTELAS)
    return c_aco(p) * (0.62 + 0.5 * smoothstep(0.0, 0.13, d))


C.solda(enfia('corselete', lamina(rows, 0.008), cor_cors, 'aco', C.WC, forte=0.8))
C.pinta(C.part('corselete'), cor_cors, 0.8, 0.08)
bpy.context.view_layer.update()
TK = arvores(C.part('corselete'), C.shirt)
enfia('corsDebrum', merge(rod([r + (r - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.004 * H for r in rows[0]], 0.0052 * H, 6, caps=False), rod([r + (r - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.004 * H for r in rows[-1]], 0.0052 * H, 6, caps=False)), OURO, 'metal', C.WC)

# ================================================================ GAIOLA: o sino (raio por altura), aberta na frente
RX = [(-0.13, 0.15), (-0.05, 0.176), (0.03, 0.215), (0.12, 0.258), (0.22, 0.292), (0.34, 0.32), (0.5, 0.336), (0.64, 0.332), (0.8, 0.31)]
RY = [(-0.13, 0.122), (-0.05, 0.145), (0.03, 0.18), (0.12, 0.219), (0.22, 0.25), (0.34, 0.275), (0.5, 0.292), (0.64, 0.29), (0.8, 0.27)]
gai = lambda a, z, off=0.0: P(math.sin(a) * (curvo(-z, RX) + off), -math.cos(a) * (curvo(-z, RY) + off), z)
boca = lambda z: curvo(-z, [(-0.1, 0.3), (0.0, 0.42), (0.12, 0.58), (0.25, 0.7), (0.4, 0.78), (0.6, 0.82), (0.8, 0.84)])


def WG(p):
    """a gaiola presa ao quadril em segmentos: quanto mais baixo e mais na frente, mais ela vai com a coxa do seu lado"""
    z, a = (p[2] - hz) / H, abs(math.atan2(p[0], -p[1]))
    k = smoothstep(0.07, -0.34, z) * curvo(a, [(0, 0.86), (0.9, 0.84), (1.5, 0.66), (2.2, 0.42), (3.1416, 0.3)])
    l = smoothstep(-0.13 * H, 0.13 * H, p[0])
    return {'hips': 1 - k, 'lL': k * l, 'lR': k * (1 - l)}


def fita_g(a_, zs, larg, off=0.0, ponta=0.0, esp=0.0068):
    """barra chata em pé, no ângulo a_(z)"""
    g = []
    for i, z in enumerate(zs):
        t = i / (len(zs) - 1)
        w = larg * (1 - ponta * smoothstep(0.86, 1.0, t))
        a, r = a_(z), curvo(-z, RX) + off
        g.append([gai(a + u * w / r, z - 0.012 * u * smoothstep(0.9, 1, t), off) for u in (-1, 0, 1)])
    return lamina(g, esp)


barras, agulhas = [], []
BAR = [(0.8, -0.62), (1.3, -0.7), (1.85, -0.61), (2.4, -0.68), (2.92, -0.63)]
for s in (1, -1):
    for i, (a0, zf) in enumerate(BAR):
        zf = zf + 0.035 * math.sin(3.1 * i + s)
        an = (lambda z, s=s: s * boca(z)) if i == 0 else (lambda z, a=s * a0: a)
        z0 = (base(s * a0) + 0.006) if i else -0.02
        barras.append(fita_g(an, [z0 + (zf - z0) * k / 15 for k in range(16)], 0.0135, 0.003, 0.8))
    # as varas finas de fora, as mais compridas, afinando como espinho
    for a0, zf in ((1.57, -0.8), (2.12, -0.76)):
        agulhas.append(rod([gai(s * a0, 0.1 + (zf - 0.1) * k / 18, 0.006) for k in range(19)], [lk(k / 18, [(0, 0.006), (0.6, 0.0075), (1, 0.0008)]) * H for k in range(19)], 6))
c_br = mancha('#5c431b', '#35110c', '#84662f', 3.0, 0.5)
enfia('barras', merge(*barras), c_br, 'metal', WG)
enfia('agulhas', merge(*agulhas), c_br, 'metal', WG)
aros, pontas = [], []
for z, a0, larg in ((-0.15, 1.95, 0.009), (-0.335, None, 0.0115), (-0.515, None, 0.0115)):
    g0 = a0 or boca(z) - 0.2
    n = 56
    A = [g0 + (TAU - 2 * g0) * i / n for i in range(n + 1)]
    inc = lambda a: 0.012 * math.sin(a * 2 + z * 9)
    aros.append(lamina([[gai(a, z + dz * (0.35 if i in (0, n) else 1) + inc(a), 0.0095) for i, a in enumerate(A)] for dz in (larg, 0, -larg)], 0.0065))
    if a0:
        continue
    for s in (1, -1):
        for a1, cp in ((boca(z), 0.062), (1.3, 0.085), (1.57, 0.1), (1.85, 0.08), (2.4, 0.06), (2.92, 0.05)):
            q = gai(s * a1, z + inc(s * a1), 0.012)
            pontas.append(espinho(q, D(s * a1) + UP * R_(-0.08, 0.12), cp, 0.0105, 6))
enfia('aros', merge(*aros), c_br, 'metal', WG)


def cor_ponta(centro, r0, r1, c0=OURO, c1='#4a1410'):
    a, z = lin(c0), lin(c1)
    return lambda p: a.lerp(z, smoothstep(r0 * H, r1 * H, centro(p)))


enfia('pontasG', merge(*pontas), OURO, 'metal', WG)
C.pinta(C.part('pontasG'), cor_ponta(lambda p: Vector((p.x, p.y)).length, 0.33, 0.44), 0.3)

# as costelas: sobem do cinto ao peito e, embaixo, abrem por cima das placas em ponta
cost = []
for s in (1, -1):
    for i, a0 in enumerate(COSTELAS):
        zt = (0.335, 0.305, 0.27, 0.3, 0.31, 0.32, 0.335)[i]
        a = s * a0
        cima = [C.sup(TK, a, zt + (base(a) - zt) * k / 7, 0.004) for k in range(8)]
        sai = 0.1 if i < 3 else 0.075
        fim = [gai(a * (1 + 0.1 * k), base(a) - sai * k / 3, 0.03 + 0.012 * k) for k in (1, 2, 3)]
        cost.append(vara(cima + fim, [(0, 0.0012), (0.2, 0.005), (0.7, 0.0062), (1, 0.0009)], 20, 6))
enfia('costelas', merge(*cost), OURO, 'metal', lambda p: C.WC(p) if (p[2] - hz) / H > 0.09 else {q: C.WC(p).get(q, 0) * smoothstep(0.03, 0.09, (p[2] - hz) / H) + WG(p).get(q, 0) * (1 - smoothstep(0.03, 0.09, (p[2] - hz) / H)) for q in ('hips', 'sp', 'chest', 'lL', 'lR', 'sL', 'sR')})

# ================================================================ PLACAS do quadril: três lâminas de cada lado, a de baixo por cima
esp_pl = []
for s in (1, -1):
    pl, fio = [], []
    for k, (z0, z1, a0, a1, o) in enumerate(((0.115, -0.045, (0.44, 0.52), (2.02, 2.0), 0.018), (-0.012, -0.145, (0.5, 0.6), (2.04, 1.98), 0.031), (-0.108, -0.262, (0.58, 0.7), (2.02, 1.9), 0.045))):
        nu, nv = 14, 6
        g = []
        for i in range(nv + 1):
            v = i / nv
            ln = []
            for j in range(nu + 1):
                u = j / nu
                a = (a0[0] + (a0[1] - a0[0]) * v) * (1 - u) + (a1[0] + (a1[1] - a1[0]) * v) * u
                z = z0 + (z1 - z0) * v - 0.014 * math.sin(math.pi * u) * (0.4 + v) + 0.012 * (u - 0.5)
                ln.append(gai(s * a, z, o + 0.008 * math.sin(math.pi * v) + 0.01 * v))
            g.append(ln if s > 0 else ln[::-1])
        pl.append(lamina(g, 0.0095))
        fio.append(rod(g[0], 0.0046 * H, 5)); fio.append(rod([r[0 if s > 0 else -1] for r in g], 0.0046 * H, 5)); fio.append(rod(g[-1], 0.0052 * H, 5))
        for i, j in ((1, 1), (1, 5), (2, 9), (1, 13), (4, 2), (4, 7), (5, 12)) if k else ((2, 2), (3, 6), (2, 10), (4, 13)):
            q = g[i][j if s > 0 else nu - j]
            d = Vector((q.x, q.y, 0)).normalized()
            esp_pl.append(espinho(q + d * 0.004 * H, d - UP * 0.35, 0.032, 0.0066))
    c_pl = mancha(ACO, '#48100f', ACO_L, 5.0 + s, 0.62, 7.0)
    # logo acima da beira da lâmina de baixo fica a sombra do encaixe
    emenda = lambda p, c_pl=c_pl: c_pl(p) * (1 - 0.6 * max(math.exp(-max(0, (p.z - hz) / H - z_) / 0.014) * ((p.z - hz) / H > z_ - 0.012) for z_ in (-0.012, -0.108)))
    enfia(f'placa{s}', merge(*pl), emenda, 'aco', WG, forte=0.4)
    C.pinta(C.part(f'placa{s}'), emenda, 0.4)
    enfia(f'placaF{s}', merge(*fio), '#857b74', 'aco', WG)
enfia('placaE', merge(*esp_pl), OURO, 'metal', WG)

# ================================================================ ELOS de verdade na saia: fileiras desencontradas, a barra rasgada, mais comprida atrás
elos_ = []
PX, PZ = 0.0345, 0.0265
fundo = lambda a: -0.5 - 0.1 * math.exp(-((abs(RI(a)) - 2.85) / 0.35) ** 2) + 0.07 * math.sin(a * 5 + 1) + 0.045 * math.sin(a * 11)
j, z = 0, 0.075
while z > -0.68:
    r = (curvo(-z, RX) + curvo(-z, RY)) / 2
    n = max(8, round(TAU * r / PX))
    for i in range(n):
        a = (i + 0.5 * (j % 2)) / n * TAU
        q = abs(RI(a))
        if q < boca(z) - 0.05 or z < fundo(a) + R_(-0.02, 0.02) or (0.75 < q < 1.85 and z > -0.21):
            continue
        c, d = gai(a, z, -0.007 + 0.0035 * (1 if j % 2 else -1)), D(a)
        u = d.cross(UP)
        g = 0.25 * (1 if (i + j) % 2 else -1)
        u, w = (u * math.cos(g) + d * math.sin(g)), UP
        ang = [k / 7 * TAU + 0.2 for k in range(7)]
        V = [tuple(c + (u * math.cos(t) * e * 0.92 + w * math.sin(t) * e * 1.05) * H) for e in (0.0212, 0.0142) for t in ang]
        elos_.append((V, [(k, (k + 1) % 7, 7 + (k + 1) % 7, 7 + k) for k in range(7)], [(0.0, 0.0)] * 14))
    z -= PZ; j += 1
print('ELOS', len(elos_))
enfia('elos', merge(*elos_), mancha('#6c645f', '#4a1a18', '#857b74', 8.0, 0.35, 12.0), 'elos', WG, forte=0.0, var=0.2)

# o avental de cota na frente: três fileiras por cima do calção, com a barra rasgada
av = []
TV = arvores(calcao, C.shirt)
for j in range(6):
    z = 0.045 - 0.024 * j
    for i in range(-7, 8):
        a = (i + 0.5 * (j % 2)) * 0.105
        if abs(a) > boca(z) + 0.15 or (j > 3 and R_(0, 1) < 0.35 * (j - 3)):
            continue
        c, d = C.sup(TV, a, z, 0.016 + 0.003 * (j % 2)), D(a)
        u = d.cross(UP)
        V = [tuple(c + (u * math.cos(t) * e * 0.9 + UP * math.sin(t) * e) * H) for e in (0.0195, 0.0125) for t in [k / 7 * TAU for k in range(7)]]
        av.append((V, [(k, (k + 1) % 7, 7 + (k + 1) % 7, 7 + k) for k in range(7)], [(0.0, 0.0)] * 14))
enfia('avental', merge(*av), '#6c645f', 'elos', C.WT, forte=0.0, var=0.2)

# ================================================================ CINTOS de couro com a argola
C.correia('cinto', 0.196, 0.036, COURO, TK, off=0.008, fio=COURO_C)
bpy.context.view_layer.update()
TB = arvores(C.part('cinto'))
aro_ = lambda T, a, z, w, h, o: [C.sup(T, a + w * math.cos(k / 16 * TAU), z + h * math.sin(k / 16 * TAU), o) for k in range(17)]
fv = [rod(aro_(TB, 0.0, 0.196, 0.2, 0.029, 0.005), 0.0052 * H, 6, caps=False), rod([C.sup(TB, 0, 0.168, 0.008), C.sup(TB, 0, 0.225, 0.008)], 0.005 * H, 5)]
cb = [[C.sup(TV, a, -0.004 + dz, 0.024 + (0.003 if abs(dz) < 0.01 else 0)) for a in [-0.62 + 1.24 * i / 18 for i in range(19)]] for dz in (0.0145, 0.008, -0.008, -0.0145)]
enfia('cintoB', lamina(cb, 0.006), COURO, 'couro', C.WT)
fv.append(rod([P(x, cb[1][9].y / H - 0.008, z) for x, z in ((-0.02, -0.028), (0.02, -0.028), (0.02, 0.02), (-0.02, 0.02), (-0.02, -0.028))], 0.0045 * H, 5))
enfia('fivelas', merge(*fv), '#a37b38', 'metal', C.WT)

# ================================================================ BRAÇOS: ombro nu e costurado, a manga de cota frouxa, a tira com argola
for side in 'LR':
    s = 1 if side == 'L' else -1
    o = C.braco(side, (0.05, 0.046, 0.043, 0.034), junta=0.044)
    C.tira_peca('arm' + side, 'hand' + side)
    o.data.materials.clear(); o.data.materials.append(m['pele'])
    C.pinta(o, mancha(PELE, '#641719', None, 1.0 + s, 0.55, 7.0), 0.7, 0.05)
    C.corta(o, lambda c: c.z < C.braco_t(side, 0.3).z)
    ts = [0.2, 0.225, 0.27, 0.33, 0.4, 0.46, 0.52, 0.565, 0.6, 0.63]
    rs = [0.0535, 0.0585, 0.061, 0.063, 0.0675, 0.074, 0.076, 0.071, 0.06, 0.05]
    V, F, U = [], [], []
    n = 28
    for i, (t, r) in enumerate(zip(ts, rs)):
        c = C.braco_t(side, t)
        for q in range(n + 1):
            a = q / n * TAU + math.pi
            w = 0.004 * math.sin(a * 5 + t * 40) * (t > 0.3)
            inc = 0.03 * math.sin(a) * s * smoothstep(0.34, 0.2, t)   # em cima a manga cai para fora do ombro
            V.append(tuple(c + D(a) * (r + w) * H - UP * (inc - 0.012 * math.cos(a + math.pi) * (t > 0.5)) * H)); U.append((q / n * 4, -i / 9 * 3))
    F = [(i * (n + 1) + q, i * (n + 1) + q + 1, (i + 1) * (n + 1) + q + 1, (i + 1) * (n + 1) + q) for i in range(9) for q in range(n)]
    o = b.add('mangaC' + side, (V, F, U), m['cota'], region='body', subdiv=1, weight_fn=wA(side))
    C.pinta(o, mancha('#c4bcb6', '#8c3030', '#f4eee8', 3.0 + s, 0.55), 0.7)
    bpy.context.view_layer.update()
    TM = arvores(o, C.part('pele' + side))
    # a tira de couro que segura a manga: em volta do braço, subindo por cima do ombro até a gola
    c = C.braco_t(side, 0.2)
    laco = [C.sup(TM, q / 24 * TAU, (c.z - hz) / H - 0.03 * math.sin(q / 24 * TAU) * s, 0.004, (c.x, c.y)) for q in range(25)]
    enfia('laco' + side, rod(laco, 0.0135 * H, 6, caps=False, flat=(outward((c.x, c.y)), 0.35)), COURO, 'couro', wA(side))
    q = laco[6 if s > 0 else 18]
    enfia('lacoA' + side, rod([q + Vector((s * 0.006 * H, 0, 0)) + (Vector((0, 1, 0)) * math.cos(k / 12 * TAU) + UP * 1.25 * math.sin(k / 12 * TAU)) * 0.02 * H for k in range(13)], 0.005 * H, 6, caps=False), OURO, 'metal', wA(side))
    for f, y in ((0, -1), (1, 1)):
        ps = [P(s * 0.105, y * 0.075, 0.585), P(s * 0.15, y * 0.082, 0.545), laco[(3 if s > 0 else 21) if y < 0 else (9 if s > 0 else 15)] + Vector((0, y * 0.003 * H, 0))]
        C.fita(f'alca{side}{f}', ps, 0.0125, COURO, wf=C.WC, n=10, nf=lambda p, y=y: Vector((0, y, 0.25)))

    # ------------------------------------------------ BRAÇADEIRA: luva de couro, três lâminas por fora, tiras e espinhos
    fora = s * math.pi / 2
    lin_b = lambda t: lk(t, [(0.56, 0.056), (0.7, 0.052), (0.86, 0.044), (1.0, 0.04)])
    tb = [C.braco_t(side, t) for t in (0.57, 0.66, 0.76, 0.86, 0.95, 1.0)]
    enfia('luvaA' + side, tube([(c.x, c.y, c.z, lin_b(t) * 0.93 * H, lin_b(t) * 0.93 * H) for c, t in zip(tb, (0.57, 0.66, 0.76, 0.86, 0.95, 1.0))], 16), COURO, 'couro', wA(side))
    lm, fi, ep, cr = [], [], [], []
    for k, (t0, t1, o_) in enumerate(((0.545, 0.7, 0.012), (0.675, 0.815, 0.0085), (0.79, 0.93, 0.006))):
        g = []
        for i in range(6):
            v = i / 5
            t = t0 + (t1 - t0) * v
            c = C.braco_t(side, t)
            g.append([c + D(fora + u * 1.75) * (lin_b(t) + o_ + 0.012 * (1 - v) ** 2 * (k == 0) + 0.004 * math.sin(math.pi * v)) * H + UP * 0.02 * H * (1 - abs(u)) * (1 - v) * (k == 0) for u in [-1 + 2 * j / 12 for j in range(13)]])
        lm.append(lamina(g, 0.007))
        fi += [rod(g[0], 0.0042 * H, 5), rod(g[-1], 0.0036 * H, 5)]
        for j, i in ((2, 2), (6, 3), (10, 2), (4, 4), (8, 1)):
            q = g[i][j]
            c = C.braco_t(side, t0 + (t1 - t0) * i / 5)
            d = (q - c).normalized()
            ep.append(espinho(q, d + UP * 0.3, 0.036, 0.0075))
    for t in (0.63, 0.75, 0.88):
        c = C.braco_t(side, t)
        cr.append(rod([c + D(q / 20 * TAU) * (lin_b(t) + 0.003) * H for q in range(21)], 0.0115 * H, 6, caps=False, flat=(outward((c.x, c.y)), 0.35)))
        for u in (2.5, -2.5):
            ep.append(espinho(c + D(fora + u) * (lin_b(t) + 0.004) * H, D(fora + u) + UP * 0.2, 0.03, 0.007))
    enfia('lames' + side, merge(*lm), mancha(ACO, RUBRO, ACO_L, 9.0 + s, 0.45), 'aco', W1('e' + side))
    enfia('lamesF' + side, merge(*fi), '#857b74', 'aco', W1('e' + side))
    enfia('corr' + side, merge(*cr), COURO_C, 'couro', W1('e' + side))
    enfia('espB' + side, merge(*ep), OURO, 'metal', W1('e' + side))

    # ------------------------------------------------ MÃO e GARRAS: palma aberta, a lâmina sai do nó do dedo na direção do antebraço
    r = 0.043
    c0 = sk['hand' + side] + Vector((0, 0, -0.035 * H))
    G = lambda x, y, z: Vector((c0.x - s * x * r, c0.y + y * r, c0.z + z * r))   # x = para a palma, y = − na frente (indicador), z = − para a ponta
    M_ = Clay(0.012)
    M_.ell(G(0, 0, 0.9), (0.56 * r, 0.68 * r, 0.6 * r)).ell(G(0, 0, 0.05), (0.42 * r, 0.92 * r, 0.9 * r)).ell(G(0.22, -0.55, 0.15), (0.32 * r, 0.36 * r, 0.55 * r))
    dedos = [(-0.72, -1.18, 1.0), (-0.24, -0.4, 1.12), (0.24, 0.4, 1.06), (0.7, 1.2, 0.9)]
    for y0, y1, L in dedos:
        M_.chain([G(0.0, y0, -0.55), G(-0.16, (y0 + y1) / 2, -1.15), G(-0.12, y1, -1.62 * L)], [0.25 * r, 0.245 * r, 0.235 * r])
    M_.chain([G(0.3, -0.62, 0.1), G(0.55, -1.15, -0.4), G(0.72, -1.5, -0.85)], [0.29 * r, 0.27 * r, 0.24 * r])
    wm = lambda p: {'hand' + side: 1.0}
    enfia('mao' + side, M_.mesh(res=0.0042, smooth=1, target=1500), '#231f22', 'couro', wm, forte=0.8)
    gr, an_, ch = [], [], []
    for y0, y1, L in dedos:  # abrem em leque e fecham em foice para o lado da palma
        ps = [G(-0.13, y1 * 0.97, -1.3 * L), G(-0.42, y1 * 1.25, -2.4 * L), G(-0.4, y1 * 1.5, -3.7 * L), G(0.1, y1 * 1.55, -4.9 * L), G(1.0, y1 * 1.4, -5.75 * L)]
        gr.append(rod([catmull(ps, i / 13) for i in range(14)], [lk(i / 13, [(0, 0.0125), (0.16, 0.0172), (0.5, 0.0128), (1, 0.0008)]) * H for i in range(14)], 8, flat=(lambda p: Vector((0, 1, 0)), 0.72)))
        for z in (-0.95, -1.32 * L):
            c = G(-0.12, y0 + (y1 - y0) * (0.4 if z > -1 else 0.85), z)
            an_.append(rod([c + D(q / 10 * TAU) * 0.27 * r for q in range(11)], 0.0036 * H, 5, caps=False))
        ch.append(box(tuple(G(-0.42, y0 + (y1 - y0) * 0.3, -0.82)), (0.0095 * H, 0.017 * H, 0.026 * H)))
    ps = [G(0.62, -1.38, -0.65), G(0.95, -2.0, -1.35), G(1.15, -2.35, -2.3), G(1.5, -2.3, -3.2), G(2.05, -2.0, -3.85)]
    gr.append(rod([catmull(ps, i / 12) for i in range(13)], [lk(i / 12, [(0, 0.0115), (0.18, 0.0158), (0.5, 0.0115), (1, 0.0008)]) * H for i in range(13)], 8, flat=(lambda p: Vector((0.3, 1, 0)), 0.72)))
    enfia('garras' + side, merge(*gr), OURO, 'metal', wm)
    ouro_, meio_, fim_ = lin('#8a6229'), lin('#5c2612'), lin('#3f090b')
    gc = lambda p: (c0.z - p.z) / r + 0.35 * abs(p.y - c0.y) / r
    C.pinta(C.part('garras' + side), lambda p: ouro_.lerp(meio_, smoothstep(2.0, 3.9, gc(p))).lerp(fim_, smoothstep(3.6, 5.4, gc(p))), 0.5)
    for i in range(3):
        ch.append(box(tuple(G(-0.52, 0, 0.6 - 0.48 * i)), (0.0085 * H, (0.052 - 0.002 * i) * H, 0.0205 * H)))
    enfia('chapas' + side, merge(*ch), mancha('#6c6663', RUBRO, ACO_L, 2.0, 0.4), 'aco', wm)
    enfia('aneis' + side, merge(*an_, rod([G(0, 0, 1.15) + Vector((math.sin(q / 16 * TAU) * 0.62, -math.cos(q / 16 * TAU) * 0.74, 0)) * r for q in range(17)], 0.0052 * H, 5, caps=False)), OURO, 'metal', wm)

# ================================================================ PERNA DIREITA: coxote, joelheira em bico, greva com a quina e a panturrilha em lâminas
g_ = lambda t0, t1, a0, a1, off, nu=10, nv=6: [[per('R', t0(u) + (t1(u) - t0(u)) * i / nv, a0 + (a1 - a0) * u, off(i / nv, u)) for u in [j / nu for j in range(nu + 1)]] for i in range(nv + 1)]
aco_p, aco_f, esp_p = [], [], []


def chapa_p(nome, g, wf, esp=0.0075):
    enfia(nome, lamina(g, esp), mancha(ACO, RUBRO, ACO_L, len(nome) * 1.3, 0.42), 'aco', wf)
    enfia(nome + 'F', merge(rod(g[0], 0.004 * H, 5), rod(g[-1], 0.004 * H, 5), rod([r[0] for r in g], 0.0036 * H, 4), rod([r[-1] for r in g], 0.0036 * H, 4)), '#857b74', 'aco', wf)


chapa_p('coxoteA', g_(lambda u: 0.265, lambda u: 0.36, -2.5, -0.25, lambda v, u: 0.012 + 0.005 * math.sin(math.pi * v)), W1('lR'))
chapa_p('coxoteB', g_(lambda u: 0.34, lambda u: 0.435, -2.45, -0.15, lambda v, u: 0.018 + 0.004 * math.sin(math.pi * v)), W1('lR'))
wj = lambda p: {'lR': 0.5, 'kR': 0.5}
chapa_p('joelheira', g_(lambda u: 0.415 + 0.03 * abs(2 * u - 1), lambda u: 0.565 - 0.045 * abs(2 * u - 1), -1.25, 1.25, lambda v, u: 0.014 + 0.018 * math.sin(math.pi * v) * (1 - 0.6 * abs(2 * u - 1)), 12, 8), wj)
quina = lambda v, u: 0.011 + 0.013 * max(0, 1 - abs(2 * u - 1) * 3)
chapa_p('greva', g_(lambda u: 0.525 + 0.025 * abs(2 * u - 1), lambda u: 0.915, -1.2, 1.2, quina, 14, 10), W1('kR'))
for i in range(4):
    t = 0.545 + 0.088 * i
    chapa_p('pantur' + 'x' * i, g_(lambda u: t, lambda u: t + 0.098, 1.15, TAU - 1.15, lambda v, u: 0.006 + 0.006 * v, 12, 3), W1('kR'), 0.006)
enfia('grevaT', merge(*[rod([per('R', t, 1.1 + (TAU - 2.2) * q / 14, 0.016) for q in range(15)], 0.0085 * H, 6, flat=(outward((sk['kR'].x, 0)), 0.4)) for t in (0.6, 0.69, 0.78, 0.865)]), COURO, 'couro', W1('kR'))
for t in (0.565, 0.625, 0.685, 0.745, 0.805, 0.865):
    for a in (-1.25, 1.25, 2.4, -2.4):
        q = per('R', t, a, 0.013)
        esp_p.append(espinho(q, D(a) + UP * R_(0.1, 0.5), R_(0.03, 0.042), 0.007))
enfia('grevaE', merge(*esp_p), OURO, 'metal', W1('kR'))
enfia('coxoteE', merge(*[espinho(per('R', t, a, 0.02), D(a) + UP * 0.1, 0.032, 0.007) for t in (0.3, 0.385) for a in (-2.0, -1.2, -0.5)]), OURO, 'metal', W1('lR'))

# ================================================================ BOTAS de salto: a direita de salto fino e tira em Y; a esquerda, botim com a meia de malha e salto grosso
for side in 'LR':
    s = 1 if side == 'L' else -1
    f = sk['foot' + side]
    Q = lambda x, y, z: Vector((f.x + s * x * H, y * H, z * H))   # z a partir do CHÃO
    wf = wK(side)
    B = Clay(0.018)
    B.chain([Q(0, 0.036, 0.094), Q(0, -0.012, 0.082), Q(0.002, -0.068, 0.05), Q(0.003, -0.118, 0.036)], [0.034 * H, 0.0345 * H, 0.036 * H, 0.03 * H])
    B.chain([Q(0, 0.016, 0.1), Q(0, 0.004, 0.175 if side == 'R' else 0.15)], [0.036 * H, 0.041 * H])
    o = enfia('bota' + side, B.mesh(res=0.006, smooth=2, target=1500), COURO, 'couro', wf, forte=0.8)
    # o aço do peito do pé e a biqueira por cima do couro
    bpy.context.view_layer.update()
    TF = arvores(o)
    alto = lambda x, y, d=0.005: next((h[0] + UP * d * H for h in [TF[0].ray_cast(Q(x, y, 0.3), -UP)] if h[0] is not None), Q(x, y, 0.03))
    peito = [[alto(u * lk(-y, [(-0.03, 0.03), (0.02, 0.031), (0.085, 0.034)]), y, 0.004) for u in (-1, -0.66, -0.33, 0, 0.33, 0.66, 1)] for y in (-0.034, -0.046, -0.058, -0.07, -0.082, -0.094)]
    biq = [[alto(u * lk(-y, [(0.1, 0.033), (0.13, 0.026), (0.146, 0.014)]), y, 0.006) for u in (-1, -0.66, -0.33, 0, 0.33, 0.66, 1)] for y in (-0.105, -0.116, -0.127, -0.137, -0.145)]
    enfia('botaA' + side, merge(lamina(peito, 0.006), lamina(biq, 0.007)), mancha('#544c49', RUBRO, ACO_L, 3.0 + s, 0.5), 'aco', wf)
    # a plataforma da frente com a beira aberta e a ponta, e o arco que sobe até o salto
    pl = []
    for z, k in ((0.0, 1.16), (0.006, 1.2), (0.016, 1.0), (0.03, 0.94), (0.03, 0.0)):
        an = []
        for q in range(25):
            a = q / 24 * TAU
            x, y = math.sin(a), -math.cos(a)
            an.append(Q(0.003 + x * 0.04 * k * (1 - 0.25 * max(0, -y) ** 3), -0.096 + y * 0.062 * k - 0.014 * max(0, -y) ** 6 * (k > 1), z))
        pl.append(an)
    pl = [[Q(0.003, -0.096, 0.0)] * 25] + pl
    arco = [[Q(u * w, y, z) for u in (-1, 0, 1)] for y, z, w in ((-0.05, 0.024, 0.032), (-0.02, 0.04, 0.026), (0.012, 0.058, 0.026), (0.045, 0.066, 0.03), (0.066, 0.068, 0.02))]
    enfia('sola' + side, merge(lamina(pl, 0.002), lamina(arco, 0.011)), mancha('#523a19', '#40100c', '#73561f', 2.0, 0.6, 14.0), 'metal', wf)
    if side == 'R':
        salto = rod([Q(0, 0.045, 0.076), Q(0, 0.05, 0.05), Q(0, 0.053, 0.02), Q(0, 0.055, 0.0)], [0.0265 * H, 0.0165 * H, 0.0108 * H, 0.0125 * H], 10)
        Y = [Q(0, -0.04, 0.108), Q(0.02, -0.02, 0.1), Q(0.034, 0.01, 0.085), Q(0.03, 0.045, 0.07)]
        Yb = lambda q: [Vector((f.x + (p.x - f.x) * q, p.y, p.z)) for p in Y]
        ty = [rod([catmull(Yb(q), i / 10) for i in range(11)], 0.0105 * H, 6, flat=(outward((f.x, f.y)), 0.45)) for q in (1, -1)]
        T1 = arvores(o, C.part('greva'))
        ty.append(rod([C.sup(T1, q / 22 * TAU, (0.155 * H + 0.016 * H * math.cos(q / 22 * TAU) - hz) / H, 0.004, (f.x, f.y)) for q in range(23)], 0.011 * H, 6, caps=False, flat=(outward((f.x, f.y)), 0.45)))
        ty.append(rod([Q(0, -0.046, 0.165), Q(0, -0.052, 0.135), Q(0, -0.05, 0.11)], 0.011 * H, 6, flat=(lambda p: Vector((0, -1, 0.3)), 0.45)))
        enfia('botaY', merge(*ty), mancha('#43200f', '#380b0b', OURO, 4.0, 0.4, 14.0), 'metal', wf)
    else:
        salto = rod([Q(0, 0.044, 0.076), Q(0, 0.046, 0.045), Q(0, 0.047, 0.0)], [0.029 * H, 0.0235 * H, 0.0195 * H], 10)
        c = Vector((f.x, f.y + 0.004 * H, 0))
        gola = [[Q(0, 0.006, z) + D(q / 22 * TAU) * r_ * H for q in range(23)] for z, r_ in ((0.105, 0.042), (0.125, 0.0465), (0.15, 0.052), (0.156, 0.053))]
        enfia('botimC', lamina(gola, 0.007), mancha('#6c6663', RUBRO, ACO_L, 6.0, 0.4), 'aco', wf)
        meia = [[Q(0, 0.004, z) + D(q / 22 * TAU) * (r_ + 0.0035 * math.sin(q / 22 * TAU * 6 + z * 90)) * H for q in range(23)] for z, r_ in ((0.14, 0.044), (0.158, 0.054), (0.178, 0.0475), (0.196, 0.056), (0.214, 0.047), (0.226, 0.051))]
        V, F, U = [], [], []
        for i, l_ in enumerate(meia):
            V += [tuple(p) for p in l_]; U += [(q / 22 * 4, i / 5) for q in range(23)]
        F = [(i * 23 + q, i * 23 + q + 1, (i + 1) * 23 + q + 1, (i + 1) * 23 + q) for i in range(5) for q in range(22)]
        x_ = b.add('meia', (V, F, U), m['cota'], region='body', subdiv=1, weight_fn=wf)
        C.pinta(x_, '#c8c0ba', 0.8)
    enfia('salto' + side, salto, mancha('#523a19', '#400e0c', '#73561f', 5.0, 0.7, 16.0), 'metal', wf)
    eb = [(alto(x, y, 0.004), (x * 9, -0.25, 1)) for x, y in ((0.0, -0.05), (-0.017, -0.066), (0.017, -0.066), (-0.026, -0.112), (0.026, -0.112))]
    pes = [espinho(p, (s * d[0], d[1], d[2]), 0.036, 0.0072) for p, d in eb]
    if side == 'L':
        pes += [espinho(Q(0, 0.006, 0.136) + D(a) * 0.05 * H, D(a) + UP * 0.35, 0.036, 0.0072) for a in (0, 0.8, -0.8, 1.7, -1.7, 2.7, -2.7)]
    enfia('botaE' + side, merge(*pes), OURO, 'metal', wf)

# ================================================================ GOLA de metal: ampulheta, com a quina e o bico na frente; o couro por baixo
NG = 48
Wg = lambda p: {'chest': 1.0}
prof = lambda a, t: (curvo(t, [(0, 0.162), (0.18, 0.13), (0.4, 0.102), (0.7, 0.097), (1, 0.12)]), curvo(t, [(0, 0.13), (0.18, 0.11), (0.4, 0.094), (0.7, 0.093), (1, 0.118)]))
zg0 = lambda a: 0.575 - 0.085 * smoothstep(0.95, 0.0, abs(RI(a))) - 0.045 * smoothstep(2.2, 3.14, abs(RI(a)))
zg1 = lambda a: curvo(abs(RI(a)), [(0, 0.7), (0.5, 0.71), (1.2, 0.745), (2.2, 0.785), (3.1416, 0.795)])


def gola_p(a, t, o=0.0):
    rx, ry = prof(a, t)
    z = zg0(a) + (zg1(a) - zg0(a)) * t
    q = 0.01 * math.exp(-(RI(a) / 0.12) ** 2) * (1 - 0.5 * t)
    p = P(math.sin(a) * (rx + o + q), -math.cos(a) * (ry + o + q), z)
    if t < 0.35:   # embaixo assenta no peito
        c = P(0, 0, z)
        r = (C.sup(TT, a, min(z, 0.56), 0.012 + o) - P(0, 0, min(z, 0.56))).length if z < 0.57 else 0
        if (p - c).length < r:
            p = c + (p - c).normalized() * r
    return p


couro_g = [[gola_p(q / NG * TAU, t, -0.004 + 0.02 * max(0, 0.14 - t) / 0.14) - UP * 0.026 * H * max(0, 0.14 - t) / 0.14 for q in range(NG + 1)] for t in (0.0, 0.07, 0.14, 0.24)]
C.solda(enfia('golaC', lamina(couro_g, 0.006), '#25262b', 'couro', Wg))
gg = [[gola_p(q / NG * TAU, 0.05 + 0.95 * i / 10) for q in range(NG + 1)] for i in range(11)]
c_g = mancha('#6b6663', '#7a1416', ACO_L, 6.0, 0.45, 8.0)
sangra = lin('#7a1216')
C.solda(enfia('gola', lamina(gg, 0.0085), c_g, 'aco', Wg))
C.pinta(C.part('gola'), lambda p: c_g(p).lerp(sangra, 0.7 * math.exp(-(p.x / (0.05 * H)) ** 2) * smoothstep(0.64, 0.52, (p.z - hz) / H) * (p.y < 0)), 0.8)
enfia('golaF', merge(rod(gg[-1], 0.0055 * H, 6, caps=False), rod(gg[0], 0.0055 * H, 6, caps=False)), '#857b74', 'aco', Wg)
# as HASTES: seguem a gola e abrem em ponta embaixo (por cima do ombro) e em cima (atrás da cabeça)
hs = []
for s in (1, -1):
    for a0, baixo, cimo in ((0.3, ((0.17, 0.52, -0.02), (0.185, 0.45, -0.04)), None),
                            (0.82, ((0.185, 0.6, 0), (0.285, 0.545, 0.05)), ((0.155, 0.76), (0.185, 0.81))),
                            (1.35, ((0.2, 0.638, 0), (0.335, 0.6, 0.03)), ((0.17, 0.815), (0.235, 0.92))),
                            (1.9, ((0.2, 0.638, 0), (0.335, 0.59, 0)), ((0.18, 0.85), (0.265, 0.99))),
                            (2.42, ((0.185, 0.608, 0), (0.285, 0.55, 0)), ((0.183, 0.86), (0.27, 1.03))),
                            (2.92, ((0.165, 0.585, 0), (0.23, 0.5, 0)), ((0.18, 0.86), (0.245, 1.0)))):
        a = s * a0
        ps = [cil(a + s * da, r, z, r * 0.92) for r, z, da in reversed(baixo)] + [gola_p(a, t, 0.009) for t in ((0.36, 0.66, 0.97) if cimo else (0.1, 0.35, 0.65, 0.97))] + ([cil(a, r, z, r * 1.0) for r, z in cimo] if cimo else [])
        if cimo is None:
            ps[0] = C.sup(TT, a * 1.15, 0.42, 0.03); ps[1] = C.sup(TT, a * 1.08, 0.475, 0.026)
        hs.append(vara(ps, [(0, 0.0008), (0.2, 0.0062), (0.72, 0.0064), (1, 0.0008 if cimo else 0.005)], 20, 6))
enfia('hastes', merge(*hs), OURO, 'metal', Wg)
enfia('golaE', merge(*[espinho(gola_p(s * a, 0.1, 0.004), D(s * a) + UP * 0.9, 0.046, 0.008) for s in (1, -1) for a in (0.55, 1.08, 1.62, 2.15, 2.66)]), OURO, 'metal', Wg)

# ================================================================ ROSTO: queixo fino, maçã alta, lábio (a pintura vem na textura)
for x in [o for o in b.parts if o.name in ('ear1', 'ear-1')]:
    C.tira_peca(x.name)
hm = C.head.data
for v in hm.vertices:
    x, y, z = (v.co.x - hc.x) / H, (v.co.y - hc.y) / H, (v.co.z - hc.z) / H
    fr = smoothstep(0.02, -0.06, y)
    k = 1 - 0.2 * smoothstep(-0.02, -0.14, z) - 0.05 * smoothstep(0.02, -0.05, z)
    nx, ny = x * k, y
    ny -= fr * 0.011 * math.exp(-(x / 0.03) ** 2) * math.exp(-((z + 0.128) / 0.02) ** 2)                    # o queixo
    ny -= fr * 0.0045 * math.exp(-(x / 0.022) ** 2) * math.exp(-((z + 0.078) / 0.0095) ** 2)                # os lábios
    ny += fr * 0.006 * math.exp(-((abs(x) - 0.062) / 0.02) ** 2) * math.exp(-((z + 0.075) / 0.03) ** 2)     # a bochecha funda
    ny -= fr * 0.005 * math.exp(-((abs(x) - 0.066) / 0.02) ** 2) * math.exp(-((z + 0.022) / 0.016) ** 2)    # a maçã
    ny += fr * 0.007 * math.exp(-(x / 0.016) ** 2) * math.exp(-((z + 0.034) / 0.018) ** 2)                    # a ponta do nariz, curta
    v.co = (hc.x + nx * H, hc.y + ny * H, v.co.z)
hm.update()

# ================================================================ CABELO: risca no meio, volume redondo que entra na gola, a franja aberta em duas cortinas
CAB, RAIZ, LUZ, FUNDO = '#381c1a', '#1c0c0b', '#472823', '#2a1514'   # no jogo o vermelho sobe: aqui ele é quase marrom
bpy.context.view_layer.update()
C.hair_tools((0, 66))
low = lambda a: lk(abs(a), [(0, 45), (16, 43), (34, 34), (50, 18), (62, 0), (74, -20), (95, -38), (130, -50), (180, -52)])
C.calota(low, FUNDO, 0.026)
M, K, S = [], [], []


def tom(k=0.2, s=0.24):
    u = R_(0, 1)
    return K if u < k else S if u > 1 - s else M


# o manto: mechas largas da risca até dentro da gola
for camada, (passo, off, r) in enumerate(((9.5, 0.022, 0.024), (11.5, 0.034, 0.0215))):
    a = 58 + 3 * camada
    while a <= 302 - 3 * camada:
        q = (a if a <= 180 else a - 360) + R_(-2, 2)
        s_ = abs(q)
        zf = -0.17 + 0.02 * camada + R_(-0.012, 0.012)
        rx = lk(s_, [(58, 0.112), (90, 0.1), (130, 0.088), (180, 0.084)])
        P0 = [C.from_part(q, 26, 0.1, off * 0.75), C.from_part(q, 26, 0.5, off + 0.016), C.on(q, 20, off + 0.015), C.on(q, -10, off + 0.006)]
        d = C.dir(q, 0)
        P0 += [hc + Vector((d.x * (rx + 0.02) * H, d.y * (rx + 0.02) * H, -0.095 * H)), hc + Vector((d.x * rx * 0.78 * H, d.y * rx * 0.78 * H, zf * H))]
        tom().append(C.lock(P0, r * R_(0.85, 1.2), 6, 0.46, r0=0.45, tip=0.3, m=12, full=0.8))
        a += passo * R_(0.85, 1.15)
# fios finos por cima, para quebrar os gomos largos
for i in range(24):
    q = 62 + (298 - 62) * (i + R_(0.1, 0.9)) / 24
    q = q if q <= 180 else q - 360
    o_, e = R_(0.046, 0.053), R_(0, 1)
    r_ = 0.112 if abs(q) < 90 else 0.1
    d = C.dir(q, 0)
    (K if e < 0.45 else S if e < 0.8 else M).append(C.lock([C.from_part(q, 26, 0.35, o_ - 0.024), C.on(q, 40, o_ - 0.006), C.on(q, 22, o_ - 0.002), C.on(q + R_(-4, 4), -6, o_ - 0.012), hc + Vector((d.x * (r_ + 0.03) * H, d.y * (r_ + 0.03) * H, -0.1 * H))], R_(0.006, 0.01), 5, 0.5, r0=0.3, tip=0.05, m=11, full=0.7))
# a franja: cortinas que saem da risca, passam pela sobrancelha e abrem para a têmpora
for s in (1, -1):
    for a1, a2, e2, a3, e3, r, o_ in ((13, 21, 24, 20, 10, 0.0125, 0.024), (18, 28, 25, 29, 7, 0.0145, 0.03), (24, 36, 24, 38, 5, 0.016, 0.034), (31, 44, 22, 47, 1, 0.0165, 0.036), (39, 52, 18, 56, -8, 0.017, 0.034), (9, 14, 30, 13, 17, 0.009, 0.02), (15, 24, 30, 24, 14, 0.0085, 0.036)):
        j_ = R_(-1.5, 1.5)
        tom(0.35, 0.15).append(C.tufo([(s * 2, 62, 0.018), (s * a1, 53, o_ + 0.012), (s * a2 + j_, (53 + e2) / 2 + 3, o_ + 0.01), (s * a3 + j_, e2, o_), (s * a3 + j_, e3, o_ * 0.55)], r, tip=0.04, m=13, chato=0.5, full=0.62, r0=0.5))
    # os fios que emolduram o rosto até o queixo
    for a0, e1, r, o_ in ((58, -52, 0.0105, 0.022), (65, -44, 0.0135, 0.026), (52, -40, 0.0065, 0.02), (47, -24, 0.005, 0.018)):
        tom(0.3, 0.2).append(C.tufo([(s * 6, 62, 0.02), (s * (a0 - 12), 42, 0.038), (s * a0, 18, o_ + 0.008), (s * (a0 + 3), -6, o_), (s * (a0 - 2), e1 * 0.65, o_), (s * (a0 - 10), e1, o_ + 0.004)], r, tip=0.04, m=16, chato=0.5, full=0.66, r0=0.45))
C.cabelo(M, CAB, raiz=RAIZ); C.cabelo(K, LUZ, nome='cabeloC', raiz='#280e0d'); C.cabelo(S, FUNDO, nome='cabeloS', raiz='#1a0808')
# as pontas compridas que saem POR BAIXO da gola: duas mechas grossas no peito e o rabo largo até o meio das costas
for nome, lista, cor in (('A', [], CAB), ('B', [], LUZ), ('C', [], FUNDO)):
    rn = random.Random(ord(nome))
    pecas = []
    k0 = 'ABC'.index(nome)
    front = [(0.48, 0.335), (0.58, 0.29), (0.68, 0.275), (0.79, 0.3), (0.9, 0.345), (1.01, 0.4), (0.53, 0.38), (0.74, 0.355), (0.85, 0.385)]
    for s in (1, -1):
        for i, (a, zf) in enumerate(front):
            if i % 3 != k0:
                continue
            o_ = 0.018 + 0.008 * (i % 2) + (0.006 if i > 5 else 0)
            zf += rn.uniform(-0.015, 0.015) + 0.02 * (s < 0)
            z0 = 0.6
            ps = [cil(s * a, 0.112, z0, 0.1)] + [C.sup(TK, s * (a + 0.05 * math.sin(3 * t + i)), z0 - 0.07 + (zf - z0 + 0.07) * t, o_ + 0.004 * math.sin(4 * t + i)) for t in (0, 0.33, 0.66, 1.0)]
            pecas.append(rod([catmull(ps, q / 13) for q in range(14)], [lk(q / 13, [(0, 0.012), (0.35, 0.019), (0.7, 0.014), (1, 0.001)]) * H for q in range(14)], 6, flat=(outward((0, 0)), 0.5)))
    for i in range(17):
        if i % 3 != k0:
            continue
        a = math.pi + (-0.95 + 1.9 * i / 16)
        cai = 0.2 + 0.13 * abs(i / 8 - 1) ** 1.5 + rn.uniform(-0.03, 0.03)
        o_ = 0.02 + 0.01 * (i % 2)
        ps = [cil(a, 0.115, 0.605, 0.115)] + [C.sup(TK, a + (math.pi - a) * 0.25 * t, 0.53 + (cai - 0.53) * t, o_ + 0.006 * math.sin(3 * t + i)) for t in (0, 0.33, 0.66, 1.0)]
        pecas.append(rod([catmull(ps, q / 14) for q in range(15)], [lk(q / 14, [(0, 0.014), (0.3, 0.023), (0.7, 0.017), (1, 0.001)]) * H for q in range(15)], 6, flat=(outward((0, 0)), 0.5)))
    enfia('pontas' + nome, merge(*pecas), cor, 'pelo', C.WC, forte=1.0)

# ================================================================ COROA DE ESPINHOS: o arco inclinado, das têmporas ao alto da nuca, solto da cabeça
def arco_c(u):
    """u de -1 (têmpora direita) a 1 (têmpora esquerda); 0 = atrás, no alto"""
    a = math.pi - u * (math.pi - 0.98)
    q = abs(u)
    r = curvo(q, [(0, 0.214), (0.4, 0.21), (0.75, 0.192), (1, 0.158)])
    return hc + Vector((math.sin(a) * r * 0.96, -math.cos(a) * r + 0.012, curvo(q, [(0, 0.178), (0.35, 0.155), (0.7, 0.062), (1, -0.035)]) + 0.012 * math.asin(math.sin(u * 23)) / 1.57)) * H


UC = [-1 + 2 * i / 44 for i in range(45)]
co = [rod([arco_c(u) for u in UC], [lk(abs(u), [(0, 0.0155), (0.7, 0.0145), (0.9, 0.011), (1, 0.001)]) * (1 + 0.18 * math.sin(u * 31)) * H for u in UC], 7, flat=(lambda p: Vector((p.x - hc.x, p.y - hc.y, 0)), 0.55))]
c_h = lambda p: Vector((p.x - hc.x, p.y - hc.y - 0.0, 0)).normalized()
for u, L, bx in ((0.0, 0.15, 0.055), (0.15, 0.1, 0.04), (-0.17, 0.125, 0.05), (0.3, 0.16, 0.05), (-0.34, 0.15, 0.04), (0.47, 0.105, 0.055), (-0.5, 0.115, 0.045), (0.62, 0.13, 0.04), (-0.65, 0.12, 0.05), (0.79, 0.075, 0.03), (-0.79, 0.075, 0.03), (0.9, 0.05, 0.02), (-0.9, 0.05, 0.02)):
    p = arco_c(u)
    t = (arco_c(min(1, u + 0.02)) - arco_c(max(-1, u - 0.02))).normalized() * (1 if u >= 0 else -1)
    d = (UP * 1.0 + c_h(p) * 0.42 - t * 0.35).normalized()
    co.append(rod([p - d * 0.005 * H, p + d * L * 0.45 * H, p + (d + c_h(p) * 0.12).normalized() * L * H], [0.0165 * H, 0.009 * H, 0.0006 * H], 6))
    d2 = (-UP * 0.8 + c_h(p) * 0.6 + t * 0.4).normalized()
    co.append(rod([p, p + d2 * bx * H], [0.0095 * H, 0.0006 * H], 5))
for s in (1, -1):  # os suportes: da nuca até o arco
    co.append(vara([hc + Vector((s * 0.05, 0.135, 0.02)) * H, hc + Vector((s * 0.07, 0.19, 0.06)) * H, arco_c(s * 0.25)], [(0, 0.005), (1, 0.006)], 8, 5))
co = merge(*co)
enfia('coroa', co, OURO, 'metal', region='head')
o1, o2, o3 = lin('#6e5122'), lin('#5a2a13'), lin('#54100f')
C.pinta(C.part('coroa'), lambda p: o1.lerp(o2, smoothstep(-0.2, 0.45, n3(p / H, 11))).lerp(o3, 0.75 * smoothstep(0.13, 0.25, (p.z - hc.z) / H)), 0.7)

C.corta(C.shirt, lambda c: base(math.atan2(c.x, -c.y)) + 0.035 < (c.z - hz) / H < topo(math.atan2(c.x, -c.y)) - 0.035)
C.fim(OUT, {'hair_cap': 1500, 'shirt': 1900, 'calcao': 2700, 'corselete': 3300, 'corsDebrum': 900, 'costelas': 2500, 'hastes': 2300, 'coroa': 1500, 'maoL': 1050, 'maoR': 1050, 'botaL': 950, 'botaR': 950, 'gola': 1500, 'mangaCL': 1300, 'mangaCR': 1300, 'pernaL': 900, 'pernaR': 500, 'cinto': 700})
