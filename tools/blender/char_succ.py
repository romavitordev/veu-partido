"""
O SUCC (lutador jogável, equipe Outro Lado) — public/models/succ.glb. Pedido do dono (2026-12-18: "pode adicionar os
personagens que falei, no modo de luta"). NÃO remodela: usa a MESMA escultura do mini chefe das Minas (npc_succ.py, pela
arte do Livro de Regras) e prende cada peça a um ESQUELETO DE LUTADOR, como o Quibungo (char_quibungo.py).
  - as patas da FRENTE vão nos ossos dos braços e as de TRÁS nos das pernas (o joelho alto = cotovelo/joelho);
  - o PESCOÇO é a coluna: `sp` na base, `neck` no meio e `hd` perto da cabeça — a pose curva o pescoço sem mexer nas patas
    (aqui os ombros são filhos do QUADRIL, o corpo pequeno, e não do peito);
  - a LÍNGUA-TUBO com o funil fica separada (prop_tongue): some enquanto a corda do golpe à distância está esticada.
  mcp_build("succ")  → public/models/succ.glb
PROPOSTA: a escala (0,74 do mini chefe, para caber na arena) e o corpo recuado 0,5 m (o centro da luta fica sob o pescoço).
"""
import sys, os, runpy
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector, Matrix
import lib
import npc_lib
from lib import Skeleton, build_armature, skin, Builder, smoothstep

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'succ.glb'
S, BACK = 0.74, 0.5

# 1) a escultura do NPC, sem exportar, com a língua-tubo fora da malha da cabeça
TONGUE = ('lingua_tubo', 'garganta_funil', 'funil_', 'gosma')
tongue = []
_fin, _exp = npc_lib.finish, lib.export_glb


def finish():
    head = npc_lib.parts['J_head']
    tongue.extend(o for o in head if o.name.startswith(TONGUE))
    npc_lib.parts['J_head'] = [o for o in head if not o.name.startswith(TONGUE)]
    npc_lib.parts['J_tongue'] = tongue
    _fin()


npc_lib.finish, lib.export_glb = finish, (lambda path: None)
try:
    runpy.run_path(os.path.join(HERE, 'npc_succ.py'), run_name='npc_succ')
finally:
    npc_lib.finish, lib.export_glb = _fin, _exp
bpy.context.view_layer.update()


def P(x, y, z):  # espaço do jogo (y para cima, +z para a frente) → Blender, na escala do lutador
    return Vector((x, -(z - BACK), y)) * S


# 2) o esqueleto
j = {
    'root': Vector((0, 0, 0)), 'rootTip': Vector((0, 0, 0.1 * S)),
    'hips': P(0, 0.72, 0.0), 'sp': P(0, 0.9, 0.12), 'chest': P(0, 1.35, 0.0), 'neck': P(0, 1.75, -0.02),
    'hd': P(0, 2.36, 0.26), 'top': P(0, 2.5, 0.9),
}
for s, k in (('L', 1), ('R', -1)):
    j['s' + s], j['e' + s], j['hand' + s] = P(k * 0.16, 0.68, 0.12), P(k * 0.64, 1.26, 0.4), P(k * 1.12, 0.14, 0.76)
    j['handTip' + s] = P(k * 1.19, 0.0, 0.82)
    j['l' + s], j['k' + s], j['foot' + s] = P(k * 0.16, 0.68, -0.2), P(k * 0.64, 1.26, -0.48), P(k * 1.12, 0.14, -0.85)
    j['toe' + s] = P(k * 1.19, 0.0, -0.9)
sk = Skeleton(1.0, 1.0, 1.0)
sk.h = S
sk.j = j
_bones = lib.BONES
lib.BONES = [(n, h, t, 'hips' if n in ('sL', 'sR') else p) for n, h, t, p in _bones]
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    mw = o.matrix_world.copy()
    o.parent = None
    o.data.transform(Matrix.Scale(S, 4) @ Matrix.Translation((0, BACK, 0)) @ mw)
    o.matrix_world = Matrix.Identity(4)
for e in [o for o in bpy.data.objects if o.type == 'EMPTY']:
    bpy.data.objects.remove(e, do_unlink=True)
arm = build_armature(sk)
lib.BONES = _bones

# 3) os pesos
b = Builder.__new__(Builder)
b.sk, b.arm, b.parts = sk, arm, []


def neck_w(p):
    """o pescoço: quadril → sp → neck → hd, pela altura; a cabeça (à frente) toda no hd"""
    y, z = p.z / S, -p.y / S + BACK
    if z > 0.62:
        return {'hd': 1.0}
    a = smoothstep(0.82, 1.12, y)
    c = smoothstep(1.45, 1.95, y)
    d = smoothstep(2.1, 2.5, y)
    return {'hips': 1 - a, 'sp': a * (1 - c), 'neck': c * (1 - d), 'hd': d}



LEG = {'legFL': 'sL', 'legFR': 'sR', 'legBL': 'lL', 'legBR': 'lR', 'kneeFL': 'eL', 'kneeFR': 'eR', 'kneeBL': 'kL', 'kneeBR': 'kR'}
for o in meshes:
    key = o.name[2:].split('.')[0]
    if key == 'head':
        wf = neck_w
    elif key in ('jaw', 'tongue'):
        wf = lambda p: {'hd': 1.0}
    elif key in LEG:
        wf = (lambda bn: lambda p: {bn: 1.0})(LEG[key])
    else:
        wf = lambda p: {'hips': 1.0}
    skin(o, arm, sk, weight_fn=wf)
    o.name = 'prop_tongue' if key == 'tongue' else 's_' + key
    b.parts.append(o)
print('SUCC', [(o.name, len(o.data.polygons)) for o in b.parts])
b.export(OUT)
