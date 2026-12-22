"""
O DIABO — O PORTADOR DO TRONO (Juan no fim de Hexatombe) — public/models/diabo.glb
Referência: wiki (Juan / O Diabo / Trono do Diabo) e a arte do trono. O que precisa ler de longe:
  - a COROA DE ESPINHOS dourada atrás da cabeça, como um halo de espinhos;
  - as ASAS DE BRAÇOS: galhos de braços vermelhos que saem das costas, se ramificam e terminam em mãos abertas;
  - chifres GROSSOS: um par subindo e um par que entorta para baixo como foices;
  - QUATRO braços com garras (o par de baixo sai das costelas, bem visível);
  - pernas de BODE (coxa de pelo, jarrete dobrado para trás, canela fina, casco fendido) com bocas dentadas na tíbia;
  - rosto do Juan com o sorriso enorme, piercings e o olho faltando; capuz vermelho rasgado e correntes no torso;
  - BOCA VERTICAL em relevo do peito ao ventre (malha); símbolo de Sangue e Sigilos dourados na textura skin_torso_diabo.
Todas as espessuras em frações de H (o construtor NÃO escala arm_r/leg_r sozinho).
REVISÃO (2026-10-31) pela "Arte Completa Cinematic O Portador do Trono" e a descrição da wiki ("O Diabo" → Aparência):
  - os CHIFRES pelo cânone (saiu a galhada clara): um par grosso e anelado subindo e um segundo par que entorta para
    BAIXO como foices, escuros, esculpidos (metaballs);
  - a COROA DE ESPINHOS em leque atrás da cabeça: o anel dourado com dezenas de espinhos radiais (o sol de espinhos);
  - as ASAS DE BRAÇOS mais densas e irregulares (mais braços por fileira e braços menores brotando dos cotovelos);
  - o tronco com os MÚSCULOS em relevo (peitoral, abdômen) e as coxas de bode com o PELO em relevo e cor de pelo.
REFEITO (2026-12-22, pedido do dono: "refaça a skin do portador do trono") pela arte completa ampliada na figura:
  - CAPUZ roxo-escuro rasgado, com a fileira de ESPINHOS DE OSSO na borda da testa (a coroa dele) e as tiras do manto
    caindo dos ombros; o cabelo preto longo em duas cortinas saindo do capuz;
  - chifres cor de OSSO: o par de cima abrindo em lira e o par das FOICES, meias-luas grandes ao lado da cabeça;
  - as ASAS são BRAÇOS FUNDIDOS NUMA MEMBRANA de carne: cada asa é uma peça só, esculpida, com as mãos nas pontas;
  - o arco dourado de espinhos saiu do corpo (na arte ele é do TRONO, gigante, atrás dele);
  - os braços com o músculo em relevo na própria malha (os Sigilos da textura não somem mais sob bolas de carne);
  - espinhos de osso no ombro e no antebraço esquerdos, corrente de elos de verdade caindo do ombro ao braço.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from mathutils import Vector
from lib import _smooth_path
from sculpt_lib import Sculpt, relief, ridge, n3, chain_mesh, shell_grid

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'diabo.glb'
b = Builder(width=1.12, bulk=1.3, height=1.34)  # 2026-11-08: maior que O Diabo (a forma final)
sk = b.sk
H = sk.h
hz = sk['hips'].z
top = 1.55 * H

skin = material('skin_diabo', '#8c1c1e', 0.62)
M = {
    'skin': skin,
    'face': material('face_diabo', '#ffffff', 0.7),
    'torso': material('skin_torso_diabo', '#ffffff', 0.7),  # símbolo de Sangue, boca vertical, sigilos dourados
    'arm': skin,
    'armR': material('arms_diabo', '#ffffff', 0.7),  # Sigilos de Conhecimento dourados (onde o Juan tinha tatuagens)
    'legs': material('goat_fur', '#5a1c14', 0.95),
    'feet': material('hoof', '#141010', 0.5),
}
horn = material('horn_diabo', '#b89a68', 0.5)
red = material('mantle_red', '#8a1a1e', 0.85)
red_dk = material('mantle_red_dark', '#42202c', 0.92)
chainm = material('chain_juan', '#8a8a90', 0.35, metal=0.9)
spike = horn
claw = material('claw_black', '#2a1412', 0.4)
wing = material('wing_flesh', '#9c1420', 0.55)

hc = b.body(M, [(-0.12, 0.17), (0.0, 0.17), (0.17, 0.155), (0.36, 0.235), (0.48, 0.262), (0.57, 0.16), (0.65, 0.07)],
            arm_r=(0.056 * H, 0.048 * H, 0.04 * H), leg_r=(0.085 * H, 0.05 * H, 0.04 * H), head_r=(0.14, 0.15, 0.164), legs=False)  # as pernas de bode esculpidas abaixo


def curve_tube(base, d1, d2, ln, r0, r1=0.003, n=10, seg=8):
    pts = []
    for k in range(n + 1):
        t = k / n
        p = base + d1 * (ln * t) + d2 * (ln * t * t)
        r = r0 * (1 - t) + r1 * t
        pts.append((p.x, p.y, p.z, r, r))
    return tube(pts, seg)


# ---------------- CHIFRES de osso (arte): o par de cima sai da testa e abre em LIRA; o par das FOICES sai das têmporas,
# desce para fora e a ponta volta para cima, uma meia-lua grande de cada lado
def horn_mesh(pts, r0, target):
    S = Sculpt()
    n = len(pts)
    S.chain(pts, [(r0 * (1 - k / (n - 1)) ** 0.8 + 0.004) * H for k in range(n)], step=0.32)
    return S.mesh(res=0.004, smooth=2, disp=lambda q: 0.0035 * H * (ridge(q.length / H * 70, 3) - 0.3), target=target)


def spline(ps, n=14):
    """Catmull-Rom pelos pontos dados (em frações de H)"""
    P = [Vector(p) * H for p in ps]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(n + 1):
        u = i / n * (len(P) - 3)
        k = min(int(u), len(P) - 4)
        t = u - k
        a, c, d, e = P[k:k + 4]
        out.append(0.5 * ((2 * c) + (d - a) * t + (2 * a - 5 * c + 4 * d - e) * t * t + (3 * c - a - 3 * d + e) * t ** 3))
    return out


HC = Vector((hc.x, hc.y, hc.z))
hh = HC / H
for s in (1, -1):
    up = spline([(hh.x + s * 0.07, hh.y - 0.07, hh.z + 0.1), (hh.x + s * 0.13, hh.y - 0.07, hh.z + 0.2), (hh.x + s * 0.16, hh.y - 0.05, hh.z + 0.32), (hh.x + s * 0.22, hh.y - 0.02, hh.z + 0.45)])
    b.add(f'horn_up{s}', horn_mesh(up, 0.03, 900), horn, region='head', subdiv=0)
    sc = spline([(hh.x + s * 0.13, hh.y + 0.0, hh.z + 0.03), (hh.x + s * 0.19, hh.y - 0.02, hh.z - 0.06), (hh.x + s * 0.27, hh.y - 0.05, hh.z - 0.075), (hh.x + s * 0.345, hh.y - 0.06, hh.z + 0.03), (hh.x + s * 0.36, hh.y - 0.05, hh.z + 0.2)])
    b.add(f'horn_sickle{s}', horn_mesh(sc, 0.042, 1300), horn, region='head', subdiv=0)

# o CAPUZ rasgado: casca em volta da cabeça, aberta na frente, descendo até os ombros
def hood_pt(u, v, k=1.0):
    a = (u - 0.5) * 1.54 * math.pi + math.pi
    beta = 1.5 - v * 2.35
    r = (1.25 + 0.12 * max(0, v - 0.5)) * k
    p = HC + Vector((math.sin(a) * math.cos(beta) * 0.146 * H * r, -math.cos(a) * math.cos(beta) * 0.16 * H * r + 0.0 * H, math.sin(beta) * 0.172 * H * r * 1.05))
    f = max(0.0, math.cos(a))  # atrás da cabeça: o capuz faz bico e cai
    p += Vector((0, 0.05 * H * f * max(0.0, math.sin(beta)), 0.015 * H * f * max(0.0, math.sin(beta))))
    fold = ridge(a * 7 + v * 2.5 + n3(p, 5) * 2.5, 2) - 0.4
    return p + (p - HC).normalized() * H * (0.012 * fold * smoothstep(0.1, 0.5, v) + 0.006 * n3(p, 9))


hood = [[hood_pt(i / 48, j / 18) for i in range(49)] for j in range(19)]
b.add('hood', shell_grid(hood, 0.012 * H), red_dk, region='head', subdiv=0)
# a COROA: a fileira de espinhos de osso na borda do capuz, os do meio mais altos
crown = []
for i in range(9):
    q = (i - 4) / 4
    base = HC + Vector((q * 0.1 * H, (-0.13 + 0.05 * q * q) * H, (0.17 - 0.03 * q * q) * H))
    crown.append(cone(tuple(base), tuple(base + Vector((q * 0.035 * H, -0.02 * H, (0.12 - 0.05 * abs(q)) * H))), 0.013 * H, 6))
b.add('crown', merge(*crown), horn, region='head', subdiv=0)
# orelhas pontudas
ears = [cone((s * 0.13 * H, hc.y - 0.02 * H, hc.z), (s * 0.23 * H, hc.y + 0.0 * H, hc.z + 0.05 * H), 0.03, 6) for s in (1, -1)]
b.add('ears', merge(*ears), skin, region='head', subdiv=0)
# o cabelo preto longo: duas cortinas de mechas saindo do capuz, uma de cada lado do rosto, até o peito
hairm = material('hair_diabo', '#100c10', 0.5)
random.seed(12)
for s in (1, -1):
    S = Sculpt()
    for i in range(9):
        q = i / 8
        top_ = HC + Vector((s * (0.088 + 0.04 * q) * H, (-0.142 + 0.05 * q) * H, (0.1 - 0.03 * q) * H))
        ln = (0.5 + 0.16 * random.random() - 0.12 * abs(q - 0.4)) * H
        out_ = 0.02 + 0.05 * random.random()
        pts, rs = [], []
        for k in range(9):
            t = k / 8
            pts.append(top_ + Vector((s * (0.04 * math.sin(t * 2.4) + out_ * t * t) * H, (-0.05 * math.sin(t * 1.8) - 0.02 * t + 0.012 * math.sin(t * 7 + i)) * H, -ln * t)))
            rs.append((0.017 * math.sin(math.pi * min(1, 0.3 + t * 0.7)) + 0.003) * H)
        S.chain(pts, rs, step=0.5)
    V, F, _ = S.mesh(res=0.006, smooth=1, disp=lambda q: 0.004 * H * (ridge((q.x * 1.0 + q.y * 0.8) / H * 260 + n3(q, 6) * 5, 2) - 0.45), target=2600)
    b.add(f'hair_long{s}', (V, F, None), hairm, region='head', subdiv=0)

# o MANTO: a gola rasgada sobre os ombros e as tiras que caem no peito e nas costas
nzz = sk['neck'].z
random.seed(21)
strips = []
for i in range(26):
    a = i / 26 * TAU
    fr = math.cos(a)  # 1 = frente
    if fr > 0.8:
        continue  # o peito fica aberto (o símbolo e os Sigilos aparecem)
    r1 = Vector((math.sin(a) * 0.12 * H, -math.cos(a) * 0.1 * H, nzz + 0.09 * H))
    r2 = Vector((math.sin(a) * 0.3 * H, -math.cos(a) * 0.16 * H, nzz - 0.01 * H))
    ln = (0.2 + 0.24 * random.random()) * (0.55 if abs(math.sin(a)) > 0.8 else 1.0) * H
    r3 = r2 + Vector((math.sin(a) * 0.035 * H, -math.cos(a) * 0.05 * H, -ln))
    w = Vector((math.cos(a), math.sin(a), 0)) * 0.045 * H
    rows = []
    for k in range(9):
        t = k / 8
        c = r1.lerp(r2, min(1, t * 2.5)) if t < 0.4 else r2.lerp(r3, (t - 0.4) / 0.6)
        ww = w * (1.15 if t < 0.5 else 1.15 * (1 - (t - 0.5) / 0.5) ** 0.7 + 0.04)
        j_ = Vector((0, 0, (random.random() - 0.5) * 0.02 * H))
        rows.append([c - ww + j_, c + Vector((math.sin(a), -math.cos(a), 0)) * 0.012 * H, c + ww - j_])
    strips.append(shell_grid(rows, 0.01 * H))
b.add('mantle', merge(*strips), red_dk, region='chest', subdiv=0)

# ---------------- ASAS DE BRAÇOS (arte do trono): de cada lado, um "osso de asa" grosso de carne vermelha sobe das
# costas e abre para fora (ombro → cotovelo → punho, como a asa de um pássaro); dele pendem DEZENAS de braços em
# leque, como penas — os de perto das costas caem para baixo, os da ponta apontam para fora —, cada um com cotovelo
# dobrado e terminando numa mão aberta de dedos compridos. Três fileiras (cada uma menor e mais à frente), para dar volume.
def rod(pts, radii, seg=7, cap_start=False):
    """Tubo com anéis PERPENDICULARES ao caminho (o `tube` da lib deixa os anéis deitados e achata o que é horizontal).
    Sem tampa no começo por padrão: todo começo fica enterrado em outra peça."""
    pts = [Vector(p) for p in pts]
    verts, faces, uvs = [], [], []
    n = len(pts)
    prev_side = None
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        side = (prev_side - t * prev_side.dot(t)) if prev_side is not None else t.orthogonal()
        side.normalize()
        prev_side = side
        up = t.cross(side)
        for s in range(seg + 1):
            a = s / seg * TAU
            verts.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * radii[i]))
            uvs.append((s / seg, i / (n - 1)))
    row = seg + 1
    for i in range(n - 1):
        for s in range(seg):
            a = i * row + s
            faces.append((a, a + row, a + 1 + row, a + 1))
    for k, flip in (((0, True),) if cap_start else ()) + ((n - 1, False),):
        c = len(verts)
        verts.append(tuple(pts[k]))
        uvs.append((0.5, k / (n - 1)))
        for s in range(seg):
            f = (c, k * row + s + 1, k * row + s) if flip else (c, k * row + s, k * row + s + 1)
            faces.append(f)
    return verts, faces, uvs


def open_hand(p, d, sz, spread, fingers=4, thumb=True):
    """Mão aberta: palma, dedos em leque de duas falanges e o polegar para o lado (as fileiras de trás vêm mais simples)."""
    d = d.normalized()
    side = spread.normalized()
    normal = d.cross(side).normalized()
    parts = [ellipsoid(tuple(p + d * sz * 0.5), (sz * 0.9, sz * 0.9, sz * 0.9), 6, 4)]
    c = (fingers - 1) / 2
    for f in range(fingers):
        fd = (d + side * ((f - c) * 0.28)).normalized()
        k0 = p + d * sz * 0.9 + side * ((f - c) * sz * 0.42)
        ln = sz * (2.0 - abs(f - c) * 0.35)
        k1 = k0 + fd * ln * 0.55
        k2 = k1 + (fd + normal * 0.35).normalized() * ln * 0.5  # ponta levemente curvada, como garra
        parts.append(rod([k0, k1, k2], [sz * 0.24, sz * 0.2, sz * 0.06], 4))
    if not thumb:
        return parts
    th = (side * 1.0 + d * 0.4).normalized()
    t0 = p + d * sz * 0.4 + side * sz * 0.7
    parts.append(rod([t0, t0 + th * sz * 1.1, t0 + (th + d * 0.6).normalized() * sz * 1.9], [sz * 0.26, sz * 0.2, sz * 0.06], 4))
    return parts


def feather_arm(root, d, ln, r0, bend, spread, out, front=True):
    """Um braço-pena: braço → cotovelo dobrado → antebraço → mão aberta."""
    d = d.normalized()
    elbow = root + d * ln * 0.48
    d2 = (d + bend).normalized()
    wrist = elbow + d2 * ln * 0.46
    mid1 = root.lerp(elbow, 0.5) + bend * ln * -0.04
    mid2 = elbow.lerp(wrist, 0.45)
    out.append(rod([root, mid1, elbow, mid2, wrist], [r0, r0 * 1.08, r0 * 0.82, r0 * 0.86, r0 * 0.58], 6))
    if front:
        out.append(ellipsoid(tuple(elbow), (r0 * 0.9,) * 3, 5, 3))
    out.extend(open_hand(wrist, d2, r0 * 0.95, spread, 4 if front else 3, front))


def bez(a, b, c, t):
    return a * ((1 - t) ** 2) + b * (2 * (1 - t) * t) + c * (t * t)


random.seed(66)
# a ASA, traçada braço por braço em cima da arte (px do recorte da asa esquerda; raiz em 880,500): 15 braços que nascem
# de um tronco de carne, se ramificam e terminam em mãos; a membrana só preenche o miolo, a borda fica aberta.
# Escala: na arte a asa tem 8 cabeças de largura; no jogo ela vai a 1,2 H para caber na câmera de luta (desvio assumido).
KW = 0.00148
WING = [
    [(905, 440), (830, 370), (770, 310), (725, 265), (690, 252)],
    [(890, 465), (760, 385), (660, 310), (600, 262), (490, 262), (420, 248), (365, 208), (325, 182)],
    [(870, 485), (680, 420), (540, 340), (400, 330), (310, 298), (240, 250), (222, 215)],
    [(870, 495), (700, 450), (560, 390), (430, 358), (330, 343), (225, 346), (192, 354)],
    [(870, 505), (680, 460), (520, 440), (390, 440), (270, 410), (180, 375), (105, 352)],
    [(870, 520), (690, 500), (520, 492), (400, 482), (300, 492), (215, 495), (182, 500)],
    [(870, 530), (700, 530), (560, 548), (440, 556), (340, 545), (270, 560), (245, 582)],
    [(870, 540), (720, 560), (590, 598), (480, 580), (400, 605), (335, 632), (318, 646)],
    [(870, 550), (740, 590), (620, 620), (510, 630), (450, 655), (415, 682), (405, 702)],
    [(870, 552), (760, 600), (650, 640), (540, 645), (470, 700), (438, 738)],
    [(870, 560), (775, 612), (690, 650), (620, 664), (565, 686), (542, 698)],
    [(875, 565), (790, 612), (720, 655), (655, 692), (622, 728)],
    [(880, 570), (810, 622), (750, 672), (705, 722), (690, 758)],
    [(885, 575), (830, 632), (780, 692), (745, 752), (730, 784)],
    [(890, 580), (858, 635), (830, 695), (816, 768)],
]


def along(P, t):
    ls = [(P[i + 1] - P[i]).length for i in range(len(P) - 1)]
    d = t * sum(ls)
    for i, l_ in enumerate(ls):
        if d <= l_:
            return P[i].lerp(P[i + 1], d / l_)
        d -= l_
    return P[-1].copy()


for s in (1, -1):
    root = Vector((s * 0.1 * H, 0.13 * H, top - 0.1 * H))

    def at(px, py, lay):
        u, w = (880 - px) * KW, (500 - py) * KW
        return root + Vector((s * u * H, (0.26 * math.sin(min(1.3, max(0, u)) * 1.5) + lay) * H, w * H))
    W = Sculpt()
    W.ell(root + Vector((s * 0.03 * H, 0.03 * H, 0)), (0.11 * H, 0.07 * H, 0.13 * H))
    lines, hands = [], []
    for i, P in enumerate(WING):
        lay = (0.022, -0.012, 0.012, -0.02)[i % 4]
        pts = [at(px, py, lay) for px, py in P]
        path = _smooth_path(pts, 4)
        n = len(path)
        # ombro grosso → bíceps → cotovelo fino → antebraço cheio → punho
        rad = lambda t: (0.036 - 0.015 * t + 0.005 * math.sin(t * math.pi * 4) - 0.008 * max(0, t - 0.8) / 0.2) * H
        W.chain(path, [rad(k / (n - 1)) for k in range(n)], step=0.55)
        lines.append(pts)
        dd = (path[-1] - path[-2]).normalized()
        side = Vector((dd.z, 0, -dd.x))
        hands.extend(open_hand(path[-1] - dd * 0.012 * H, dd, 0.026 * H, side, 4, True))
    for i in range(len(lines) - 1):
        for k in range(1, 12):
            t = 0.05 * k + 0.02
            p, q = along(lines[i], t), along(lines[i + 1], t)
            g = (q - p).length
            if t > 0.52 or i == 0 and t > 0.3 or g > 0.17 * H:
                continue  # o braço de cima fica solto, como na arte
            c = p.lerp(q, 0.5)
            r = max(0.028 * H, g * 0.5)
            W.ell(c, (r, 0.02 * H, r))
    def fibers(q, root=root):
        v_ = q - root
        ang = math.atan2(v_.z, abs(v_.x))
        return 0.006 * H * (ridge(ang * 40 + n3(q, 4) * 5, 2) - 0.4) * smoothstep(0.1 * H, 0.35 * H, v_.length)
    b.add(f'arm_wing{s}', W.mesh(res=0.011, smooth=1, disp=fibers, target=11000), wing, region='chest', subdiv=0)
    b.add(f'arm_wing_hands{s}', merge(*hands), wing, region='chest', subdiv=0)

# ---------------- tanga vermelha rasgada na cintura
loin = [tube([(0, 0.0, hz + 0.06 * H, 0.17 * H, 0.125 * H), (0, 0.0, hz - 0.1 * H, 0.19 * H, 0.14 * H)], 20, cap_start=False, cap_end=False)]
random.seed(9)
for i in range(16):
    a = i / 16 * TAU
    p0 = Vector((math.sin(a) * 0.19 * H, -math.cos(a) * 0.14 * H, hz - 0.1 * H))
    loin.append(cone(tuple(p0), tuple(p0 + Vector((math.sin(a) * 0.01, -math.cos(a) * 0.01, -(0.06 + random.random() * 0.1) * H))), 0.035, 4))
b.add('loincloth', merge(*loin), red_dk, region='skirt', subdiv=0)
# espinhos da Armadura de Sangue: um feixe de osso no ombro ESQUERDO e uma fileira no antebraço
random.seed(4)
spikes = []
sL, eL_, hL_ = sk['sL'], sk['eL'], sk['handL']
for k in range(13):
    a = random.random() * TAU
    base = sL + Vector((math.sin(a) * 0.05 * H, math.cos(a) * 0.05 * H, (0.03 + random.random() * 0.03) * H))
    tip = base + Vector(((0.05 + random.random() * 0.1) * H, (random.random() - 0.5) * 0.12 * H, (0.08 + random.random() * 0.14) * H))
    spikes.append(cone(tuple(base), tuple(tip), 0.019 * H, 6))
b.add('shoulder_spikes', merge(*spikes), spike, region='sL', subdiv=0)
fs = []
for k in range(5):
    p = eL_.lerp(hL_, 0.15 + 0.17 * k) + Vector((0.035 * H, 0, 0))
    fs.append(cone(tuple(p), tuple(p + Vector(((0.1 - 0.01 * k) * H, 0.01 * H, 0.05 * H))), 0.016 * H, 6))
b.add('forearm_spikes', merge(*fs), spike, region='eL', subdiv=0)
# a CORRENTE do Juan: duas voltas caindo do manto direito, pela frente do peito, até o ombro esquerdo
for i, (z0, z1, dip) in enumerate(((0.5, 0.47, 0.07), (0.49, 0.42, 0.15))):
    path = []
    for k in range(25):
        t = k / 24
        x = (-0.2 + 0.44 * t) * H
        path.append(Vector((x, -(0.142 + 0.055 * math.cos((t - 0.5) * 2.4)) * H, hz + (z0 + (z1 - z0) * t - dip * math.sin(t * math.pi)) * H)))
    b.add(f'chains{i}', chain_mesh(path, link=0.036 * H, r=0.005 * H), chainm, region='chest', subdiv=0)
# BOCA VERTICAL do peito ao ventre (wiki: a boca que se abre do peito ao umbigo; na arte, a costura com dentes de osso):
# lábios grossos em relevo, o fundo escuro e duas fileiras de dentes que se cruzam no meio
def belly_front(z, out=0.0):
    """y da frente do tronco na altura z (mesmo perfil do b.body: meia-largura × 0,62)."""
    prof = [(-0.12, 0.17), (0.0, 0.17), (0.17, 0.155), (0.36, 0.215), (0.48, 0.24)]
    dz = (z - hz) / H
    for (z0, w0), (z1, w1) in zip(prof, prof[1:]):
        if dz <= z1:
            w = w0 + (w1 - w0) * max(0.0, (dz - z0) / (z1 - z0))
            break
    else:
        w = prof[-1][1]
    return -(w * 0.62 + out) * H


mz0, mz1 = hz + 0.03 * H, hz + 0.33 * H  # do ventre à boca do estômago (o Símbolo fica acima, no esterno)
lips, teeth = [], []
for sx in (1, -1):
    pts, rad = [], []
    for k in range(13):
        t = k / 12
        z = mz0 + (mz1 - mz0) * t
        pts.append((sx * math.sin(t * math.pi) * 0.042 * H, belly_front(z, 0.004), z))
        rad.append((0.007 + 0.009 * math.sin(t * math.pi)) * H)
    lips.append(rod(pts, rad, 6, cap_start=True))
    for k in range(1, 12):
        t = k / 12
        z = mz0 + (mz1 - mz0) * t
        x = sx * math.sin(t * math.pi) * 0.04 * H
        y = belly_front(z, 0.006)
        ln = (0.03 + 0.036 * math.sin(t * math.pi)) * H  # dentes compridos como costelas, os dos dois lados se cruzam
        teeth.append(cone((x, y, z + sx * 0.004 * H), (x - sx * ln, y - 0.014 * H, z + 0.012 * H - sx * 0.006 * H), 0.0095 * H, 5))
gap = ellipsoid((0, belly_front((mz0 + mz1) / 2, -0.006), (mz0 + mz1) / 2), (0.04 * H, 0.012 * H, (mz1 - mz0) * 0.48), 10, 8)
b.add('belly_mouth_gap', gap, material('mouth_dark', '#120304', 0.8), region='torso', subdiv=0)
b.add('belly_mouth_lips', merge(*lips), material('lips_diabo', '#6e0a10', 0.55), region='torso', subdiv=0)
b.add('belly_mouth_teeth', merge(*teeth), material('teeth_bone', '#e8dcc0', 0.5), region='torso', subdiv=0)
# garras compridas nas mãos
for side in ('L', 'R'):
    h = sk['hand' + side]
    cl = [cone((h.x, h.y + (i - 1.5) * 0.024 * H, h.z - 0.09 * H), (h.x * 0.985, h.y + (i - 1.5) * 0.028 * H - 0.02 * H, h.z - 0.135 * H), 0.01 * H, 5) for i in range(4)]
    b.add('claws' + side, merge(*cl), claw, region='hand' + side, subdiv=0)


# ---------------- QUATRO BRAÇOS: o par de baixo sai das COSTELAS e fica aberto para os lados, garras à mostra
def extra_arm_weights(side):
    e = sk['e' + side]

    def fn(p):
        w_fore = smoothstep(e.z + 0.02 * H, e.z - 0.1 * H, p.z)
        return {'e' + side: w_fore, 's' + side: 1 - w_fore}
    return fn


for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    root = Vector((sx * 0.16 * H, 0.09 * H, hz + 0.36 * H))
    elbow = Vector((root.x + sx * 0.27 * H, 0.1 * H, root.z - 0.16 * H))
    wrist = Vector((elbow.x + sx * 0.14 * H, -0.12 * H, elbow.z + 0.05 * H))
    # ESCULPIDO (2026-11-08): um braço só, liso, com o bíceps e o antebraço inchados (antes 3 tubos colados)
    A = Sculpt()
    A.chain([root, root.lerp(elbow, 0.45) + Vector((0, -0.01 * H, 0.015 * H)), elbow], [0.06 * H, 0.068 * H, 0.046 * H])
    A.chain([elbow, elbow.lerp(wrist, 0.35) + Vector((0, 0, 0.01 * H)), wrist], [0.046 * H, 0.05 * H, 0.034 * H])
    A.ell(elbow + Vector((0, 0.03 * H, 0)), (0.03 * H, 0.03 * H, 0.03 * H))  # a ponta do cotovelo
    arm = A.mesh(res=0.006, smooth=2, disp=lambda q: 0.002 * H * n3(q, 60), target=2400)
    b.add('extra_arm' + side, arm, skin, region='extra', weight_fn=extra_arm_weights(side), subdiv=0)
    d = (wrist - elbow).normalized()
    hand = [ellipsoid(tuple(wrist + d * 0.035 * H), (0.044 * H, 0.032 * H, 0.044 * H), 8, 6)]
    for i in range(4):
        o = Vector(((i - 1.5) * 0.018 * H, 0, (i - 1.5) * 0.006 * H))
        bse = wrist + d * 0.06 * H + o
        hand.append(cone(tuple(bse), tuple(bse + d * 0.13 * H + Vector((0, 0, -0.04 * H))), 0.01 * H, 4))
    b.add('extra_hand' + side, merge(*hand), skin, region='extra', weight_fn=lambda p, side=side: {'e' + side: 1.0}, subdiv=0)

# ---------------- pernas de BODE: coxa grossa de pelo, jarrete dobrado para trás, canela fina, casco fendido;
# boca dentada no meio da tíbia
# ESCULPIDAS (2026-11-08): cada perna é UMA forma contínua (coxa de pelo inchada → joelho → jarrete para trás →
# canela fina), com o pelo em mechas no relevo e os tufos caindo do jarrete; o casco fendido em duas unhas curvas.
fur = lambda q: 0.007 * H * (ridge(q.z / H * 38 + n3(q, 22) * 3.0, 2) - 0.35)
for side in ('L', 'R'):
    sx = 1 if side == 'L' else -1
    l, k, f = sk['l' + side], sk['k' + side], sk['foot' + side]
    hock = k.lerp(f, 0.6) + Vector((0, 0.14 * H, 0))  # o jarrete bem para trás (a perna de bode)
    fet = f + Vector((0, -0.03 * H, 0.04 * H))
    L = Sculpt()
    L.chain([l + Vector((0, 0, 0.03 * H)), l.lerp(k, 0.4) + Vector((sx * 0.012 * H, -0.03 * H, 0)), l.lerp(k, 0.75) + Vector((0, -0.02 * H, 0)), k + Vector((0, -0.015 * H, 0))],
            [0.082 * H, 0.09 * H, 0.074 * H, 0.054 * H])
    L.ell(l.lerp(k, 0.45) + Vector((0, 0.04 * H, 0)), (0.066 * H, 0.066 * H, 0.11 * H))  # o posterior da coxa (o pernil)
    L.chain([k + Vector((0, -0.015 * H, 0)), k.lerp(hock, 0.5) + Vector((0, -0.01 * H, 0)), hock], [0.052 * H, 0.044 * H, 0.04 * H])
    L.ell(hock + Vector((0, 0.012 * H, 0)), (0.042 * H, 0.046 * H, 0.042 * H))
    L.chain([hock, hock.lerp(fet, 0.5), fet], [0.036 * H, 0.029 * H, 0.032 * H])
    b.add('goat_leg' + side, L.mesh(res=0.007, smooth=2, disp=lambda q, l=l, k=k: fur(q) if q.z > k.z - 0.06 * H else 0.0015 * H * n3(q, 70), target=5200),
          M['legs'], region='leg' + side, subdiv=0)
    # tufos de pelo caindo atrás do jarrete e em volta do casco
    tufts = []
    random.seed(11 + sx)
    for i in range(7):
        a = (i / 6 - 0.5) * 2.2
        bp = hock + Vector((math.sin(a) * 0.04 * H, 0.03 * H, 0.01 * H))
        tufts.append(cone(tuple(bp), tuple(bp + Vector((math.sin(a) * 0.03 * H, (0.04 + 0.03 * random.random()) * H, -(0.08 + 0.05 * random.random()) * H))), 0.016 * H, 4))
    for i in range(8):
        a = i / 8 * TAU
        bp = fet + Vector((math.sin(a) * 0.036 * H, -math.cos(a) * 0.036 * H, 0.02 * H))
        tufts.append(cone(tuple(bp), tuple(bp + Vector((math.sin(a) * 0.025 * H, -math.cos(a) * 0.025 * H, -0.05 * H))), 0.013 * H, 4))
    b.add('goat_tufts' + side, merge(*tufts), M['legs'], region='k' + side, subdiv=0)
    # o casco FENDIDO: duas unhas curvas e lisas
    Hf = Sculpt()
    for u in (1, -1):
        c0 = f + Vector((u * 0.02 * H, -0.02 * H, 0.025 * H))
        Hf.chain([c0, c0 + Vector((u * 0.004 * H, -0.04 * H, -0.012 * H)), c0 + Vector((u * 0.002 * H, -0.075 * H, -0.022 * H))], [0.03 * H, 0.026 * H, 0.012 * H])
    b.add('hoof' + side, Hf.mesh(res=0.004, smooth=2, target=1600), M['feet'], region='foot' + side, subdiv=0)
    mo = k.lerp(hock, 0.5) + Vector((0, -0.066 * H, 0))  # a boca dentada no meio da tíbia (wiki)
    teeth = [cone((mo.x + (i - 3) * 0.012 * H, mo.y - 0.012 * H, mo.z + sz * 0.024 * H), (mo.x + (i - 3) * 0.012 * H, mo.y - 0.02 * H, mo.z - sz * 0.008 * H), 0.0065 * H, 4) for i in range(7) for sz in (1, -1)]
    b.add('shin_teeth' + side, merge(*teeth), horn, region='k' + side, subdiv=0)
    b.add('shin_mouth' + side, merge(ellipsoid(tuple(mo), (0.046 * H, 0.018 * H, 0.028 * H), 10, 6)), claw, region='k' + side, subdiv=0)

# ---------------- MASSA DE MONSTRO (2026-11-08): trapézio e dorsais inchados (o pescoço some entre os ombros) e a
# COLUNA de espinhos de osso nas costas — ele lê como a forma final, mais bruta que O Diabo
T = Sculpt()
nz = sk['neck'].z
for s in (1, -1):
    T.chain([Vector((s * 0.05 * H, 0.03 * H, nz + 0.02 * H)), Vector((s * 0.13 * H, 0.04 * H, nz - 0.02 * H)), Vector((s * 0.2 * H, 0.03 * H, nz - 0.05 * H))],
            [0.06 * H, 0.07 * H, 0.055 * H])
    T.ell(Vector((s * 0.12 * H, 0.1 * H, hz + 0.33 * H)), (0.08 * H, 0.04 * H, 0.15 * H))  # dorsal
T.ell(Vector((0, 0.06 * H, nz - 0.01 * H)), (0.09 * H, 0.06 * H, 0.06 * H))
for side in ('L', 'R'):
    sh = sk['s' + side]
    sx = 1 if side == 'L' else -1
    T.chain([Vector((sx * 0.17 * H, 0.03 * H, sh.z + 0.0 * H)), sh + Vector((-sx * 0.02 * H, 0.0, 0.0))], [0.07 * H, 0.062 * H])
    T.ell(Vector((sx * 0.15 * H, -0.05 * H, hz + 0.43 * H)), (0.075 * H, 0.05 * H, 0.055 * H))  # o peitoral de fora
    T.ell(Vector((sx * 0.2 * H, 0.03 * H, hz + 0.36 * H)), (0.045 * H, 0.06 * H, 0.09 * H))  # a axila / o dorsal
# os DELTOIDES, bíceps e antebraços em RELEVO na própria malha do braço (mantém o UV: os Sigilos aparecem inteiros)
g2 = lambda x, s: math.exp(-(x / s) ** 2)
for side in ('L', 'R'):
    sh, el, ha = sk['s' + side], sk['e' + side], sk['hand' + side]
    def swell(q, sh=sh, el=el, ha=ha):
        return H * (0.028 * g2((q.z - sh.z + 0.03 * H) / H, 0.06) + 0.02 * g2((q.z - (sh.z + el.z) / 2 + 0.02 * H) / H, 0.06) * (1.3 if q.y < sh.y else 0.8)
                    + 0.018 * g2((q.z - el.z + 0.07 * H) / H, 0.05) - 0.006 * g2((q.z - el.z) / H, 0.03) + 0.002 * n3(q, 40))
    relief(next(o for o in b.parts if o.name == 'arm' + side), swell)
b.add('brute_mass', T.mesh(res=0.008, smooth=3, disp=lambda q: 0.004 * H * (ridge(q.x / H * 40, 3) - 0.3), target=3600), skin, region='chest', subdiv=0)
bone_spikes = []
for i in range(7):
    z = hz + (0.12 + i * 0.065) * H
    ln = (0.08 + 0.05 * math.sin(i / 6 * math.pi)) * H
    y0 = belly_front(z) * -1.0 + 0.0 * H
    bone_spikes.append(cone((0, y0 - 0.01 * H, z), (0, y0 + ln, z + ln * 0.5), 0.026 * H, 6))
b.add('spine_spikes', merge(*bone_spikes), horn, region='chest', subdiv=0)

# o tronco com os MÚSCULOS em relevo (mantém o UV da textura do Símbolo e dos Sigilos): peitorais, os gomos do abdômen
g2 = lambda x, s: math.exp(-(x / s) ** 2)
def muscles(q):
    zz = (q.z - hz) / H
    if q.y > 0:
        return 0.0
    d = 0.0
    for s in (1, -1):
        d += 0.016 * H * g2(q.x / H - s * 0.085, 0.07) * g2(zz - 0.42, 0.06)  # peitorais
        for r in range(3):
            d += 0.006 * H * g2(q.x / H - s * 0.035, 0.025) * g2(zz - (0.27 - 0.08 * r), 0.03)  # gomos
    return d
relief(next(o for o in b.parts if o.name == 'torso'), muscles)

b.export(OUT)
