"""
O TAVERNEIRO (Luzidio de Santo Berço, o dono da Taverna) — public/models/taverneiro.glb
NPC da vila de Santo Berço: fica atrás do balcão da Taverna e serve os pratos (pve/vila.js, pveHud.openTavern).

BRIEF (2026-12-21, refeito pelas skills scenario-blender-expert + scenario-blender-sculpting: silhueta → formas →
detalhe, com folha de revisão em 4 vistas e o rosto comparado com o busto na mesma câmera de frente)
Referências (wiki, página "O Taverneiro"; prioridade à graphic novel):
  - "Taverneiro em O Segredo na Floresta - Pt.2" (o BUSTO colorido da HQ) — a principal;
  - "Manteiga na Manteiga em OSNF Parte 2" (ele servindo o prato, debruçado no balcão): corpo largo, avental por cima;
  - a miniatura de O Segredo na Floresta: corpulento, avental na frente.
Medidas tiradas do busto (em larguras de cabeça, W):
  - cabeça larga e redonda, careca; a parte de baixo do rosto é a mais larga (bochechas gordas + PAPADA): o queixo some
    na papada, que encosta na gola — o pescoço não aparece;
  - ombros ≈ 2,6 W; orelhas pontudas na altura dos olhos, a ponta sobe acima da sobrancelha e sai ~0,35 W de cada lado;
  - o BIGODÃO é o traço que define o personagem: branco, cheio, vai de bochecha a bochecha (≈ 1,05 W), cobre a boca e
    as pontas enrolam para cima até a altura do nariz;
  - sobrancelhas brancas grossas, caídas para fora;
  - a FAIXA PRETA em arco atravessa a testa de têmpora a têmpora (é a do Luzidio dele: o "oval no alto da cabeça" da
    wiki) e uma faixa sai de cada olho descendo para a bochecha (as duas são da textura face_taverneiro / do modelo);
  - gola da camisa bege em pé, alta, contornando o pescoço; colete marrom-claro CRUZADO (a aba esquerda por cima) com
    um botão no peito e as costuras aparentes; avental marrom-chocolate por cima, preso por cintos duplos;
  - corpo (miniatura + manteiga): barrigudo, ~1,72 m, calça marrom-oliva para dentro das botas marrons de cano médio.
Exagero do estilo (um só, como pede a sculpting): a MASSA de baixo do rosto + o bigode; o resto segue o elenco.
Orçamento: o dos NPCs do elenco (Minerador 41k, Porteiro 57k, Doutor 76k triângulos): alvo 40–60k; toon com contorno.
Inferido (as artes não mostram): as costas do colete e do avental, a calça e as botas (só a miniatura, pequena).
Pelo MCP: import runpy; runpy.run_path(r'C:/Users/Vitor/veu-partido/tools/blender/mcp_run.py', run_name='__main__',
init_globals={'CHAR': 'taverneiro'})
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from mathutils import Vector
from sculpt_lib import rod, Sculpt

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'taverneiro.glb'
random.seed(911)  # o episódio 9, "A Taverna"
b = Builder(width=0.98, bulk=1.05, height=0.96)  # baixo e barrigudo (~1,72 m); bulk baixo: gordo, não musculoso (o volume vem da barriga e da papada)
sk = b.sk
H = sk.h
hz = sk['hips'].z

skin = material('skin_taverneiro', '#7f8a84', 0.85)
shirt = material('shirt_taverneiro', '#d8c9a6', 0.9)
vest = material('vest_taverneiro', '#a87a4e', 0.75)
vest_dk = material('vest_taverneiro_dk', '#6a4628', 0.8)
apron = material('apron_taverneiro', '#4a2a16', 0.85)
belt = material('belt_taverneiro', '#2a180c', 0.7)
metal = material('buckle_taverneiro', '#b09060', 0.35, metal=0.7)
pants = material('pants_taverneiro', '#5e5636', 0.9)
boot = material('boot_taverneiro', '#5a3a22', 0.7)
sole = material('sole_taverneiro', '#1e140c', 0.85)
white = material('mustache_taverneiro', '#ece6d6', 0.7)       # bigode e sobrancelhas (fios pelo hair_pass)
stripe = material('stripe_taverneiro', '#0c0c0e', 0.6)        # a faixa em arco da testa
button = material('button_taverneiro', '#3a2414', 0.5)

M = {
    'skin': skin,
    'face': material('face_taverneiro', '#ffffff', 0.85),
    'torso': shirt,
    'arm': shirt,
    'hand': skin,
    'legs': pants,
    'feet': boot,
}
for m in bpy.data.materials:  # o rosto é textura do jogo: no Blender, só a cor da pele
    if m.name.endswith('face_taverneiro'):
        m['preview'] = '#7f8a84'

# ---------------------------------------------------------------- BLOCKOUT: o tronco largo e a BARRIGA
# perfil do tronco (meia-largura por altura); a barriga é empurrada para a FRENTE depois (belly), não só alargada
TP = [(-0.11, 0.166), (0.0, 0.176), (0.1, 0.188), (0.2, 0.194), (0.31, 0.19), (0.42, 0.188), (0.5, 0.182), (0.57, 0.116), (0.63, 0.07)]
hc = b.body(M, TP, arm_r=(0.058, 0.05, 0.043), leg_r=(0.1, 0.08, 0.06), head_r=(0.152, 0.154, 0.156))
BZ, BR, BD = hz + 0.17 * H, 0.2 * H, 0.06 * H  # centro, alcance e quanto a barriga sai para a frente


def belly(p):
    """empurra para a frente o que está na frente da barriga (corpo e TODAS as roupas usam a mesma função)"""
    p = Vector(p)
    if p.y < 0:
        k = math.exp(-((p.z - BZ) / BR) ** 2) * max(0.0, -p.y / (0.13 * H)) ** 0.7 * math.exp(-(p.x / (0.17 * H)) ** 2)
        p.y -= BD * min(1.0, k)
    return p


def bellied(part):
    v, f, u = part
    return [tuple(belly(p)) for p in v], f, u


for o in b.parts:  # o tronco do corpo, já pesado no esqueleto: só move os vértices
    if o.name.startswith('torso'):
        mw = o.matrix_world
        for vv in o.data.vertices:
            vv.co = mw.inverted() @ belly(mw @ vv.co)


def front_y(z, x=0.0):
    """a frente do tronco (o tubo é achatado: profundidade 0,62 × a meia-largura × o engrossamento) com a barriga"""
    dz = (z - hz) / H
    w = TP[0][1] if dz < TP[0][0] else TP[-1][1]
    for (a, wa), (c, wc) in zip(TP, TP[1:]):
        if a <= dz <= c:
            w = wa + (wc - wa) * (dz - a) / (c - a)
    return belly(Vector((x, -w * 0.62 * b.k_ty * H, z))).y


# ---------------------------------------------------------------- CAMISA: mangas compridas que seguem o cotovelo
for side in ('L', 'R'):
    s, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    top = s + Vector((0, 0, 0.01 * H))
    rings = limb_rings(top, e, 0.066, 0.058, n=5, bulge=0.04)[:-1] + limb_rings(e, e.lerp(h, 0.72), 0.058, 0.054, n=4, bulge=0.05)
    b.add('sleeve' + side, tube(rings, 14), shirt, region='arm' + side)
    b.add('cuff' + side, tube(limb_rings(e.lerp(h, 0.66), e.lerp(h, 0.76), 0.06, 0.058, n=1), 12), shirt, region='e' + side, subdiv=0)
# a GOLA em pé, alta, contornando o pescoço (no busto ela some por baixo da papada)
b.add('collar', tube([(0, 0.006 * H, hz + 0.56 * H, 0.09 * H, 0.074 * H), (0, 0.004 * H, hz + 0.62 * H, 0.074 * H, 0.064 * H),
                      (0, 0.004 * H, hz + 0.665 * H, 0.068 * H, 0.06 * H)], 20), shirt, region='torso', subdiv=0)

# ---------------------------------------------------------------- COLETE CRUZADO: a aba esquerda por cima até o lado
# direito do peito, com o botão; costuras aparentes; vai até o quadril
vt = [(hz - 0.03 * H, 0.182 * H, 0.124 * H), (hz + 0.1 * H, 0.196 * H, 0.132 * H), (hz + 0.2 * H, 0.203 * H, 0.136 * H),
      (hz + 0.31 * H, 0.199 * H, 0.134 * H), (hz + 0.42 * H, 0.196 * H, 0.13 * H), (hz + 0.5 * H, 0.19 * H, 0.124 * H),
      (hz + 0.565 * H, 0.134 * H, 0.098 * H)]
b.add('vest', bellied(open_tube(vt, gap=0.02, seg=28)), vest, region='torso')
over = []  # a borda da aba de cima: do ombro esquerdo desce em diagonal até o lado direito
for k in range(7):
    t = k / 6
    z = hz + (0.56 - 0.34 * t) * H
    x0 = (0.07 - 0.16 * t) * H
    over.append(Vector((x0, front_y(z, x0) - 0.014 * H, z)))
b.add('vest_lap', rod(over, [0.011 * H] * 7, 6, flat=(lambda p: Vector((0, -1, 0)), 0.45)), vest_dk, region='torso', subdiv=0)
bz = hz + 0.42 * H
b.add('vest_button', ellipsoid((-0.055 * H, front_y(bz, -0.055 * H) - 0.012 * H, bz), (0.016 * H, 0.008 * H, 0.016 * H), 10, 6), button, region='torso', subdiv=0)
seams = []
for a in (math.pi - 0.8, math.pi + 0.8, 1.05, -1.05):  # as costuras verticais (costas e lados)
    pts = [belly(Vector((math.sin(a) * (rx + 0.003 * H), -math.cos(a) * (ry + 0.003 * H), z))) for z, rx, ry in vt[:-1]]
    seams.append(rod(pts, 0.0035 * H, 4))
b.add('vest_seams', merge(*seams), vest_dk, region='torso', subdiv=0)

# ---------------------------------------------------------------- AVENTAL marrom-chocolate: do meio do peito até abaixo
# do joelho, por cima da barriga, preso pelos CINTOS DUPLOS
AW, ATOP, ALEN = 0.17 * H, hz + 0.36 * H, 0.74 * H


def apron_pt(u, v):
    z = ATOP - v * ALEN
    x = (u - 0.5) * 2 * AW * (1 + 0.2 * v)
    zl = hz - 0.1 * H
    fy = front_y(z, x) if z > zl else front_y(zl, x) + (zl - z) * 0.08
    y = fy - 0.022 * H + (abs(u - 0.5) * 2) ** 2 * 0.05 * H  # as bordas dobram para os lados
    return Vector((x, y, z))


verts, faces, uvs = [], [], []
NU, NV = 10, 16
for j in range(NV + 1):
    for i in range(NU + 1):
        verts.append(tuple(apron_pt(i / NU, j / NV)))
        uvs.append((i / NU, 1 - j / NV))
for j in range(NV):
    for i in range(NU):
        a = j * (NU + 1) + i
        faces.append((a, a + NU + 1, a + NU + 2, a + 1))
b.add('apron', (verts, faces, uvs), apron, region='torso', weight_fn=lambda p: body_weights(sk, p))
# a mancha de cerveja (a miniatura: "meio molhado de cerveja")
sv = 0.42
sp = apron_pt(0.62, sv)
b.add('apron_stain', ellipsoid((sp.x, sp.y - 0.004 * H, sp.z), (0.06 * H, 0.004 * H, 0.05 * H), 12, 5), vest_dk, region='torso', subdiv=0)
straps = []  # as alças do avental até a nuca
for s_ in (1, -1):
    z1 = hz + 0.5 * H
    straps.append(rod([apron_pt(0.5 + s_ * 0.45, 0), Vector((s_ * 0.1 * H, front_y(z1, s_ * 0.1 * H) - 0.008 * H, z1)),
                       Vector((s_ * 0.085 * H, -0.03 * H, hz + 0.59 * H)), Vector((s_ * 0.05 * H, 0.05 * H, hz + 0.61 * H))], 0.008 * H, 5))
b.add('apron_straps', merge(*straps), apron, region='torso', subdiv=0)
# os dois cintos: em volta do colete atrás e por cima do avental na frente
belts = []
for z in (hz + 0.02 * H, hz + 0.075 * H):
    v = (ATOP - z) / ALEN
    ring = []
    for i in range(33):
        a = i / 32 * TAU
        p = belly(Vector((math.sin(a) * 0.19 * H, -math.cos(a) * 0.126 * H, z)))
        if math.cos(a) > 0 and abs(p.x) < AW * 0.98:
            p.y = min(p.y, apron_pt(0.5 + p.x / (2 * AW * (1 + 0.2 * v)), v).y - 0.01 * H)
        ring.append(p)
    belts.append(rod(ring, 0.013 * H, 6))
b.add('belts', merge(*belts), belt, region='torso', subdiv=0)
bk = [box((p.x, p.y - 0.026 * H, p.z), (0.036 * H, 0.008, 0.032 * H), bevel=0.003)
      for p in (apron_pt(0.5 + 0.06 * H / (2 * AW), (ATOP - z) / ALEN) for z in (hz + 0.02 * H, hz + 0.075 * H))]
b.add('buckles', merge(*bk), metal, region='torso', subdiv=0)
b.add('pants_seat', tube([(0, 0.004 * H, hz - 0.115 * H, 0.17 * H, 0.114 * H), (0, 0, hz - 0.005 * H, 0.174 * H, 0.114 * H)], 22), pants, region='torso', subdiv=0)

# ---------------------------------------------------------------- BOTAS marrons de cano médio, a calça por dentro
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    b.add('bootshaft' + side, tube(limb_rings(k.lerp(f, 0.4), k.lerp(f, 0.95), 0.078, 0.072, n=3), 14), boot, region='k' + side, subdiv=0)
    b.add('bootrim' + side, tube(limb_rings(k.lerp(f, 0.37), k.lerp(f, 0.44), 0.083, 0.083, n=1), 14), vest_dk, region='k' + side, subdiv=0)
    b.add('bootsole' + side, sole_part((f.x, f.y - 0.05, f.z - 0.02), (0.11 * H, 0.27 * H, 0.024)), sole, region='k' + side, subdiv=0)

# ---------------------------------------------------------------- CABEÇA careca
HR = (0.152 * H, 0.154 * H, 0.156 * H)
HC = Vector((hc.x, hc.y - 0.006 * H, hc.z + 0.01))


def hp(phi, th, r=1.0):
    """ponto na cabeça: phi = 0 na frente (girando para a esquerda do boneco), th = 0 no alto"""
    return HC + Vector((math.sin(th) * math.sin(phi) * HR[0] * r, -math.sin(th) * math.cos(phi) * HR[1] * r, math.cos(th) * HR[2] * r))


# o rosto MEDIDO: raios disparados de frente contra a cabeça do Builder (assim o bigode e as sobrancelhas assentam na pele
# em vez de flutuar; a 1ª versão chutava coordenadas e o bigode saía da cara no perfil)
from mathutils.bvhtree import BVHTree
_hd = next(o for o in b.parts if o.name == 'head')
_bvh = BVHTree.FromPolygons([tuple(_hd.matrix_world @ v.co) for v in _hd.data.vertices], [tuple(p.vertices) for p in _hd.data.polygons])


def skin_at(x, z, back=0.0):
    """o ponto da pele do rosto em (x, z), visto de frente; back > 0 entra na cabeça"""
    hit = _bvh.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))[0]
    if hit is None:  # fora do contorno: o lado da cabeça na mesma altura
        hit = Vector((x, HC.y, z))
    return hit + Vector((0, back, 0))


ZC = HC.z - 0.01  # o centro da cabeça (a esfera do Builder)
ZM = ZC - 0.055 * H  # a altura da boca
ZN = ZC - 0.025 * H  # a base do nariz

# BOCHECHAS GORDAS, PAPADA e o PESCOÇO GROSSO (o exagero dele): uma massa só, do canto da boca até a gola, que esconde o
# pescoço fino do esqueleto (no busto o queixo some na papada e ela encosta na gola)
jw = Sculpt()
jw.ell(Vector((0, HC.y - 0.035 * H, ZC - 0.115 * H)), (0.112 * H, 0.1 * H, 0.055 * H))   # papada
jw.ell(Vector((0, HC.y + 0.01 * H, ZC - 0.15 * H)), (0.095 * H, 0.09 * H, 0.06 * H))     # o pescoço grosso até a gola
jw.ell(Vector((0, HC.y + 0.01 * H, ZC - 0.2 * H)), (0.08 * H, 0.075 * H, 0.05 * H))
for s_ in (1, -1):
    c = skin_at(s_ * 0.085 * H, ZM - 0.01 * H, back=0.05 * H)
    jw.ell(c, (0.058 * H, 0.055 * H, 0.062 * H))                                     # as bochechas caídas
b.add('jowls', jw.mesh(res=0.006 * H, smooth=5, target=2400), skin, region='head', subdiv=0)

# orelhas pontudas de Luzidio, na altura dos olhos, a ponta subindo acima da sobrancelha
ears = []
for s_ in (1, -1):
    base = Vector((s_ * 0.135 * H, 0.012 * H, hc.z - 0.005 * H))
    pts = [base, base + Vector((s_ * 0.045 * H, 0.012 * H, 0.02 * H)), base + Vector((s_ * 0.085 * H, 0.026 * H, 0.05 * H)), base + Vector((s_ * 0.115 * H, 0.04 * H, 0.08 * H))]
    ears.append(rod(pts, [0.03 * H, 0.03 * H, 0.017 * H, 0.003 * H], 8, flat=(lambda p, s_=s_: Vector((s_, 0, 0.5)), 0.35)))
b.add('ears_pointy', merge(*ears), skin, region='head', subdiv=0)

# a FAIXA PRETA em arco: de uma têmpora à outra passando alto na testa, rente à pele
arch = [hp(-1.4 + 2.8 * t, (0.5 - 0.22 * math.sin(t * math.pi)) * math.pi, 0.998) for t in [i / 18 for i in range(19)]]
b.add('stripe_arch', rod(arch, [0.02 * H if 0 < i < 18 else 0.008 * H for i in range(19)], 6, flat=(lambda p: (p - HC).normalized(), 0.22)), stripe, region='head', subdiv=0)

# SOBRANCELHAS brancas grossas, caídas para fora: tufos achatados rentes à testa
br = Sculpt()
for s_ in (1, -1):
    pts = [skin_at(s_ * x, ZC + dz, back=-0.004 * H) for x, dz in ((0.02 * H, 0.05 * H), (0.05 * H, 0.056 * H), (0.08 * H, 0.046 * H), (0.1 * H, 0.03 * H))]
    br.chain(pts, [0.012 * H, 0.015 * H, 0.012 * H, 0.007 * H], step=0.25)
b.add('brows', br.mesh(res=0.003 * H, smooth=5, target=900), white, region='head', subdiv=0)

# o BIGODÃO: nasce sob o nariz, cobre a boca, desce largo até os cantos e as pontas enrolam para cima até a altura do
# nariz, já do lado do rosto (no busto ele passa de bochecha a bochecha, ~1,05 × a largura da cabeça)
mu = Sculpt()
for s_ in (1, -1):
    path = [(0.006, ZN - 0.01 * H, 0.008, 0.017), (0.035, ZM + 0.004 * H, 0.011, 0.022), (0.068, ZM - 0.008 * H, 0.011, 0.021),
            (0.1, ZM - 0.006 * H, 0.009, 0.016), (0.128, ZM + 0.01 * H, 0.008, 0.011), (0.148, ZN + 0.004 * H, 0.008, 0.008),
            (0.15, ZN + 0.026 * H, 0.006, 0.0085), (0.136, ZN + 0.03 * H, 0.004, 0.0068), (0.128, ZN + 0.016 * H, 0.002, 0.005)]
    pts = [skin_at(s_ * x * H, z, back=-off * H) for x, z, off, _ in path]
    mu.chain(pts, [r * H for *_, r in path], step=0.2)
b.add('mustache', mu.mesh(res=0.003 * H, smooth=6, target=3000), white, region='head', subdiv=0)

import sculpt_lib
sculpt_lib.cloth_pass(b.parts, ['shirt_taverneiro', 'apron_taverneiro', 'pants_taverneiro'], H)
sculpt_lib.hair_pass(b.parts, ['mustache_taverneiro'], H, (HC.x, HC.y, HC.z))
b.export(OUT)
