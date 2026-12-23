"""
KENAN VELHO (O Segredo na Floresta, ep. 15 e 16) — public/models/kenan.glb. NPC da Caverna Central (Santo Berço, Ato 4).
Artes vistas na wiki: a miniatura do Kenan velho, a HQ Parte 2 (a cela branca, o corpo inteiro) e a capa do volume.
  - uns 65 anos, magro e CURVADO; o cabelo grisalho, liso, até o peito, repartido no meio; a barba comprida, cinza, até o
    esterno, com o bigode por cima da boca; os olhos arregalados e cansados (textura face_kenan);
  - uma TÚNICA comprida de pano cru verde-oliva, rasgada na barra e nas mangas, amarrada com uma corda; por baixo, a calça
    em trapos; pés descalços. A mochila de explosivos é outra peça (npcs/mochila_kenan.glb), presa às costas pelo jogo.
"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, outward, relief, clothe
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kenan.glb'
random.seed(36)
b = Builder(width=0.9, bulk=0.8, height=0.97)
sk = b.sk
H = sk.h
hz = sk['hips'].z
skin = material('skin_kenan', '#cdb7a0', 0.85)
tunic = material('tunic_kenan', '#6e6a48', 0.95)
tunic_dk = material('tunic_kenan_dk', '#48452e', 0.95)
pants = material('pants_kenan', '#3c342a', 0.95)
rope = material('rope_kenan', '#a08a60', 0.95)
nail = material('nail_kenan', '#8a7a5e', 0.6)
hairm = material('hair_kenan', '#a19d95', 0.7)
hair_dk = material('hair_kenan_root', '#6f6b65', 0.75)
beardm = material('hair_kenan_beard', '#8e8a83', 0.75)
M = {'skin': skin, 'face': material('face_kenan', '#ffffff', 0.8), 'torso': tunic, 'arm': skin, 'hand': skin, 'legs': skin, 'feet': skin}
for m in bpy.data.materials:
    if m.name.endswith('face_kenan'):
        m['preview'] = '#cdb7a0'
TP = [(-0.12, 0.15), (0.0, 0.15), (0.18, 0.136), (0.38, 0.168), (0.5, 0.176), (0.6, 0.1), (0.66, 0.062)]
hc = b.body(M, TP, arm_r=(0.054, 0.044, 0.036), leg_r=(0.07, 0.054, 0.042), head_r=(0.128, 0.14, 0.156), neck_r=0.05, feet='bare')


def part(name):
    return next(o for o in b.parts if o.name == name)


def W(reg):
    return lambda p: auto_weights(sk, p, reg)


HEAD = lambda p: {'hd': 1.0}
_bvh = {}


def bvh(name):
    if name not in _bvh:
        o = part(name)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(me)
        _bvh[name] = BVHTree.FromBMesh(bm)
        bm.free()
        bpy.data.meshes.remove(me)
    return _bvh[name]


def surf(name, origin, direction, off=0.0):
    hit = bvh(name).ray_cast(Vector(origin), Vector(direction).normalized())
    return None if hit[0] is None else hit[0] + hit[1] * off


def densify(o, levels=1):
    md = o.modifiers.new('dens', 'SUBSURF')
    md.levels = levels
    md.render_levels = levels
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects:
        x.select_set(False)
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)
    _bvh.pop(o.name, None)


def bump(p, c, r, amp):
    d2 = ((p.x - c[0]) / r[0]) ** 2 + ((p.y - c[1]) / r[1]) ** 2 + ((p.z - c[2]) / r[2]) ** 2
    return amp * math.exp(-d2 * 2.2)


tor = part('torso')
# ================================================================ a CALÇA em trapos (aparece da barra da túnica até a canela)
for side in ('L', 'R'):
    k_ = sk['k' + side]
    f_ = sk['foot' + side]
    leg = part('leg' + side)
    o = b.add('pants' + side, clothe(leg, lambda p, k_=k_, f_=f_: p.z < hz - 0.13 * H and p.z > f_.z + 0.42 * (k_.z - f_.z) + 0.03 * H * math.sin(p.x * 160 + p.y * 90), 0.014 * H, cuts=1), pants, region='body', weight_fn=W('k' + side), subdiv=0)
    relief(o, lambda p: 0.006 * H * (ridge(p.z / H * 46 + n3(p, 7) * 3, 2) - 0.4))

# ================================================================ a TÚNICA: o tronco em pano, a gola aberta em V, a saia até o joelho
fold = lambda p: ridge(math.atan2(p.x, -p.y) * 11 + n3(p, 5) * 2.2, 2) - 0.4
top_ = b.add('tunic', clothe(tor, lambda p: not (p.y < 0 and p.z > hz + 0.46 * H and abs(p.x) < (p.z - (hz + 0.46 * H)) * 0.42), 0.02 * H, cuts=1), tunic, region='body', weight_fn=W('torso'), subdiv=0)
relief(top_, lambda p: 0.008 * H * (ridge(p.x / H * 34 + n3(p, 6) * 3 + p.z / H * 9, 2) - 0.4) + 0.004 * H * n3(p, 11))
# a saia: um cone aberto, ondulado, com a barra rasgada em pontas
SEG, ROW = 64, 12
kz = sk['kL'].z
z0, z1 = hz + 0.05 * H, kz - 0.05 * H
V, F, U = [], [], []
for r in range(ROW + 1):
    t = r / ROW
    for i in range(SEG):
        a = i / SEG * TAU
        tear = (0.05 * H * abs(math.sin(a * 6.5 + 0.6)) + 0.05 * H * max(0, math.sin(a * 11 + 2))) * t ** 3
        rx, ry = (0.178 + 0.056 * t + 0.03 * math.sin(math.pi * min(1, t * 1.6)) ** 2) * H, (0.158 + 0.066 * t + 0.045 * math.sin(math.pi * min(1, t * 1.6)) ** 2) * H
        w = 1 + (0.02 + 0.06 * t) * math.cos(a * 9 + 1.3 * math.sin(a * 2))
        V.append((math.sin(a) * rx * w, -math.cos(a) * ry * w + 0.004 * H, z0 + (z1 - z0) * t + tear))
        U.append((i / SEG, 1 - t))
for r in range(ROW):
    for i in range(SEG):
        q = (i + 1) % SEG
        F.append((r * SEG + i, (r + 1) * SEG + i, (r + 1) * SEG + q, r * SEG + q))


sw = W('torso')(Vector((0, 0, hz)))
lw = W('kL')(Vector((sk['kL'].x, 0, (hz + kz) / 2)))
rw = W('kR')(Vector((sk['kR'].x, 0, (hz + kz) / 2)))


def mixw(p):
    t = max(0.0, min(1.0, (hz - 0.02 * H - p.z) / (hz - kz)))
    s = max(0.0, min(1.0, 0.5 + p.x / (0.18 * H)))
    k = 0.98 * min(1, t * 1.35)
    out = {}
    for src, f in ((sw, 1 - k), (lw, k * s), (rw, k * (1 - s))):
        for n_, v in src.items():
            out[n_] = out.get(n_, 0) + v * f
    return out


sk_o = b.add('tunicSkirt', (V, F, U), tunic, region='body', weight_fn=mixw, subdiv=0)
relief(sk_o, lambda p: 0.004 * H * n3(p, 10))
md = sk_o.modifiers.new('sol', 'SOLIDIFY')
md.thickness = 0.008 * H
bpy.context.view_layer.objects.active = sk_o
bpy.ops.object.modifier_apply(modifier=md.name)
# a corda na cintura, com o nó e as duas pontas
def ringpts(z, rx, ry, n=30):
    return [Vector((math.sin(i / n * TAU) * rx, -math.cos(i / n * TAU) * ry, z + 0.004 * H * math.sin(i * 1.3))) for i in range(n + 1)]


kn = Vector((0.03 * H, -0.168 * H, hz + 0.055 * H))
b.add('rope', merge(rod(ringpts(hz + 0.055 * H, 0.184 * H, 0.156 * H), 0.009 * H, 6), rod(ringpts(hz + 0.072 * H, 0.183 * H, 0.155 * H), 0.008 * H, 6),
                    rod([kn + Vector((-0.014 * H, 0, 0.012 * H)), kn, kn + Vector((0.014 * H, -0.004 * H, 0.004 * H))], 0.016 * H, 7),
                    rod([kn, kn + Vector((0.01 * H, -0.012 * H, -0.09 * H)), kn + Vector((0.0, -0.01 * H, -0.19 * H))], [0.008 * H, 0.008 * H, 0.012 * H], 6),
                    rod([kn, kn + Vector((0.03 * H, -0.006 * H, -0.07 * H)), kn + Vector((0.035 * H, -0.006 * H, -0.14 * H))], [0.008 * H, 0.008 * H, 0.011 * H], 6)), rope, region='body', weight_fn=W('torso'), subdiv=0)
# mangas largas até o meio do antebraço, rasgadas
for side in ('L', 'R'):
    s_, e_, h_ = sk['s' + side], sk['e' + side], sk['hand' + side]
    ax = (h_ - e_).normalized()
    o = b.add('sleeve' + side, clothe(part('arm' + side), lambda p, e_=e_, h_=h_, ax=ax: (p - e_).dot(ax) < (0.55 + 0.07 * math.sin(math.atan2(p.x - e_.x, p.y - e_.y) * 5)) * (h_ - e_).length, 0.022 * H, cuts=1), tunic, region='body', weight_fn=W('arm' + side), subdiv=0)
    relief(o, lambda p: 0.008 * H * (ridge((p - s_).length / H * 48 + n3(p, 7) * 3, 2) - 0.35))
    b.add('sleeveHem' + side, tube(limb_rings(e_.lerp(h_, 0.5), e_.lerp(h_, 0.58), 0.052, 0.056, n=1), 14), tunic_dk, region='e' + side, subdiv=0)
    # trapos enrolados no punho (as marcas das grades)
    w0, w1 = e_.lerp(h_, 0.84), e_.lerp(h_, 1.06)
    b.add('wrap' + side, tube(limb_rings(w0, w1, 0.043, 0.041, n=3), 12), tunic_dk, region='e' + side, subdiv=0)
# ================================================================ as mãos ossudas de velho e os pés descalços
for side in ('L', 'R'):
    e_, h_ = sk['e' + side], sk['hand' + side]
    sx = 1 if side == 'L' else -1
    ax = (h_ - e_).normalized()
    Fg = Sculpt()
    Nl = Sculpt()
    for k in range(5):
        off = Vector((sx * (k - 2) * 0.012 * H, (k - 2) * 0.005 * H, 0))
        if k == 0:
            off += Vector((sx * -0.008 * H, -0.018 * H, 0.016 * H))
        base = h_ + ax * 0.04 * H + off
        mid = base + ax * 0.055 * H + Vector((0, -0.006 * H, 0))
        tip = mid + ax * 0.045 * H + Vector((0, -0.012 * H, 0))
        Fg.chain([base, mid, tip], [0.0085 * H, 0.007 * H, 0.0055 * H], step=0.4)
        Nl.chain([tip, tip + ax * 0.016 * H + Vector((0, -0.006 * H, 0))], [0.005 * H, 0.002 * H], step=0.35)
    b.add('fingers' + side, Fg.mesh(res=0.0026, smooth=2, target=900), skin, region='e' + side, subdiv=0)
    b.add('nails' + side, Nl.mesh(res=0.0022, smooth=1, target=400), nail, region='e' + side, subdiv=0)
for side in ('L', 'R'):
    f = sk['foot' + side]
    Tg = Sculpt()
    Tn = Sculpt()
    Tg.chain([Vector((f.x, f.y + 0.02 * H, f.z + 0.02 * H)), Vector((f.x, f.y - 0.1 * H, f.z + 0.014 * H))], [0.038 * H, 0.032 * H], step=0.4)
    for t in (-1.5, -0.5, 0.5, 1.5):
        base = Vector((f.x + t * 0.017 * H, f.y - 0.105 * H, f.z + 0.014 * H))
        tip = base + Vector((t * 0.006 * H, -0.04 * H, -0.006 * H))
        Tg.chain([base, tip], [0.01 * H, 0.008 * H], step=0.4)
        Tn.chain([tip, tip + Vector((0, -0.014 * H, -0.004 * H))], [0.005 * H, 0.002 * H], step=0.35)
    b.add('footBones' + side, Tg.mesh(res=0.003, smooth=2, target=700), skin, region='body', weight_fn=W('k' + side), subdiv=0)
    b.add('toeNails' + side, Tn.mesh(res=0.0022, smooth=1, target=300), nail, region='body', weight_fn=W('k' + side), subdiv=0)

# ================================================================ a CABEÇA: rosto chupado, nariz grande, cabelo comprido repartido e a barba
HCv = Vector((hc.x, hc.y, hc.z))


def on_head(a, el, off):
    d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
    return surf('head', HCv + d * 0.6 * H, -d, off)


relief(part('head'), lambda p: -0.005 * H * sum(math.exp(-((p.x - s * 0.062 * H) ** 2 + (p.z - (hc.z - 0.045 * H)) ** 2) / (0.03 * H) ** 2) for s in (1, -1)) * (1.0 if p.y < hc.y else 0.0))
_bvh.pop('head', None)
C = Sculpt()
for i in range(24):
    a = i / 24 * TAU
    for el in (0.2, 0.42, 0.65, 0.9, 1.15, 1.35):
        if math.cos(a) > 0.45 and el < 0.95:
            continue  # a testa alta de velho
        q = on_head(a, el, -0.012 * H)
        if q:
            C.ell(q, (0.036 * H, 0.036 * H, 0.032 * H))
C.ell(HCv + Vector((0, 0.012 * H, 0.1 * H)), (0.098 * H, 0.11 * H, 0.058 * H))
b.add('hair_cap', C.mesh(res=0.004, smooth=2, disp=lambda p: 0.002 * H * (ridge(math.atan2(p.x, p.y) * 34, 2) - 0.4), target=2200), hairm, region='body', weight_fn=HEAD, subdiv=0)


def hair_w(p):
    """perto da cabeça, a cabeça; o comprimento solto acompanha também o peito"""
    t = max(0.0, min(1.0, (hc.z - 0.1 * H - p.z) / (0.24 * H)))
    out = {'hd': 1 - 0.6 * t}
    for n_, v in W('torso')(Vector((p.x * 0.6, p.y * 0.6, min(p.z, hz + 0.5 * H)))).items():
        out[n_] = out.get(n_, 0) + v * 0.6 * t
    return out


L = Sculpt()
# as mechas nascem da risca no alto e descem coladas até a nuca, os ombros e o peito
for i in range(52):
    s = 1 if i % 2 else -1
    u = (i // 2) / 25  # 0 na frente (do lado do rosto) → 1 atrás
    a = s * (0.62 + u * 2.4)
    q = on_head(s * (0.25 + u * 2.6), 1.22, 0.004 * H)
    m1 = on_head(a, 0.62, 0.012 * H)
    m2 = on_head(a, 0.05, 0.016 * H)
    if not (q and m1 and m2):
        continue
    d = Vector((math.sin(a), -math.cos(a), 0))
    front_ = max(0.0, 1 - u * 2.4)
    ln = random.uniform(0.3, 0.42) * H * (0.95 + 0.2 * front_)
    p3 = m2 + d * 0.012 * H + Vector((0, -0.012 * H * front_, -0.15 * H))
    p4 = p3 + Vector((d.x * 0.035 * H, d.y * 0.03 * H - 0.04 * H * front_, -ln * 0.5))
    p5 = p4 + Vector((random.uniform(-0.02, 0.02) * H, random.uniform(-0.012, 0.012) * H, -ln * 0.5))
    L.chain([q, m1, m2, p3, p4, p5], [0.016 * H, 0.019 * H, 0.019 * H, 0.017 * H, 0.013 * H, 0.003 * H], step=0.42)
b.add('hair_locks', L.mesh(res=0.0036, smooth=2, disp=lambda p: 0.0026 * H * (ridge(math.atan2(p.x, p.y) * 46 + p.z * 6, 2) - 0.4), target=6500), hairm, region='body', weight_fn=hair_w, subdiv=0)

# a BARBA: das costeletas e do queixo, em mechas compridas que se juntam numa ponta no esterno; o bigode caído
Bd = Sculpt()
for i in range(30):
    u = i / 29 * 2 - 1  # de uma orelha à outra
    a = u * 1.32
    q = on_head(a, -0.42 - 0.2 * (1 - abs(u)), 0.0)
    if not q:
        continue
    ln = (0.36 - 0.24 * abs(u) ** 1.5) * H * random.uniform(0.85, 1.1)
    end = Vector((q.x * 0.42 + random.uniform(-0.01, 0.01) * H, q.y - 0.035 * H * (1 - abs(u)), q.z - ln))
    mid = q.lerp(end, 0.45) + Vector((q.x * 0.1, -0.02 * H, 0))
    Bd.chain([q, mid, end], [0.021 * H, 0.019 * H, 0.003 * H], step=0.4)
for s in (1, -1):
    for k in range(3):
        q = on_head(s * (0.06 + 0.1 * k), -0.3 - 0.02 * k, 0.004 * H)
        if q:
            Bd.chain([q, q + Vector((s * 0.022 * H, -0.004 * H, -0.02 * H)), q + Vector((s * 0.036 * H, 0.004 * H, -0.075 * H))], [0.009 * H, 0.011 * H, 0.003 * H], step=0.35)
b.add('hair_beard', Bd.mesh(res=0.0034, smooth=2, disp=lambda p: 0.0028 * H * (ridge(p.x / H * 150 + math.sin(p.z * 40) * 0.5, 2) - 0.4), target=3600), beardm, region='body', weight_fn=hair_w, subdiv=0)
# as sobrancelhas grossas de velho
Br = Sculpt()
for s in (1, -1):
    P = [on_head(s * t, 0.2 + 0.06 * math.sin((t - 0.12) * 5), 0.002 * H) for t in (0.14, 0.3, 0.46, 0.6)]
    if all(P):
        Br.chain(P, [0.007 * H, 0.009 * H, 0.0075 * H, 0.003 * H], step=0.35)
b.add('hair_brows', Br.mesh(res=0.0022, smooth=1, target=500), hairm, region='body', weight_fn=HEAD, subdiv=0)

b.export(OUT)
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
os.makedirs(src, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, 'kenan.blend'), check_existing=False)
