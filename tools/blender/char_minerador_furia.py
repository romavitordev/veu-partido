"""
O MINERADOR EM FÚRIA (ep. 13, "A Caverna") — public/models/minerador_furia.glb
A forma de COMBATE do chefe das Minas (pve/minasFights.js troca o guia por este modelo na cena da fúria).
Cânone (wiki "O Minerador" e o resumo do ep. 13, vistos em 2026-12-22): quando a equipe ameaça o segredo, "as piadas
dão lugar a um homem tomado pela fúria"; o "gigante Luzidio" arranca o braço de Arthur com a picareta, leva um cristal
vermelho no olho (a funda de Cesar), se cura e arrasta Cesar até o cristal preto. A wiki e as artes NÃO mostram um corpo
diferente: é o mesmo Minerador (char_minerador.py). PROPOSTA (o que muda, tudo tirado do texto):
  - maior e mais inchado (o "gigante"): braços e ombros mais grossos;
  - o CRISTAL do capacete vermelho-sangue, aceso de verdade;
  - as VEIAS vermelhas acesas nos braços, no pescoço e na barriga (a fúria do Santo correndo por dentro);
  - o CACO DE CRISTAL VERMELHO cravado no olho direito (a pedrada da funda);
  - o rosto sem o sorriso: sobrancelhas fechadas e a boca torta (textura face_minerador_furia);
  - a cabeça da picareta suja de sangue.
Reaproveita o script do Minerador inteiro (troca só os números e os materiais) e acrescenta as peças da fúria.
Pelo MCP: exec(open(r"C:/Users/Vitor/veu-partido/tools/blender/mcp_build.py", encoding="utf-8").read()); mcp_build("minerador_furia")
"""
import os, sys, math, random

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else r"C:/Users/Vitor/veu-partido/tools/blender"
SRC = os.path.join(HERE, 'char_minerador.py')
src = open(SRC, encoding='utf-8').read()

PATCH = [
    ("else 'minerador.glb'", "else 'minerador_furia.glb'"),
    ("b = Builder(width=1.14, bulk=1.36, height=1.16)", "b = Builder(width=1.2, bulk=1.46, height=1.18)"),
    ("crystal = material('crystal_minerador', '#a00806', 0.2, emission='#d00804', strength=0.8)",
     "crystal = material('crystal_minerador_furia', '#d00804', 0.15, emission='#ff1408', strength=3.0)"),
    ("'face': material('face_minerador', '#ffffff', 0.85)", "'face': material('face_minerador_furia', '#ffffff', 0.85)"),
    ("iron = material('iron_picareta', '#3a3a40', 0.45, metal=0.8)", "iron = material('iron_picareta_sangue', '#4a2220', 0.5, metal=0.6)"),
    # os braços: mais grossos no bíceps e no antebraço
    ("r = 0.106 + 0.034 * math.sin(t * math.pi * 0.95) - 0.024 * t", "r = 0.114 + 0.044 * math.sin(t * math.pi * 0.95) - 0.024 * t"),
    ("r = 0.082 + 0.03 * math.sin(min(1.0, t * 2.2) * math.pi * 0.5) * (1 - t)", "r = 0.088 + 0.036 * math.sin(min(1.0, t * 2.2) * math.pi * 0.5) * (1 - t)"),
    ("(0.11 * H, 0.116 * H, 0.1 * H), 16, 12), skin, region='arm' + side", "(0.122 * H, 0.126 * H, 0.11 * H), 16, 12), skin, region='arm' + side"),
    ("PREVIEW = {'skin_chest_minerador': '#8e9096', 'face_minerador': '#8e9096'", "PREVIEW = {'skin_chest_minerador': '#8e9096', 'face_minerador_furia': '#8e9096'"),
]
for a, b_ in PATCH:
    assert a in src, a
    src = src.replace(a, b_)

# as peças da FÚRIA entram antes do acabamento e da exportação
FURY = '''
# ---------------------------------------------------------------- A FÚRIA (char_minerador_furia.py)
veins_m = material('veins_minerador_furia', '#7a0a06', 0.5, emission='#ff2a10', strength=1.6)
random.seed(2217)
V = []
def arm_pt(side, t, a, k=1.0):
    s_, e_, h_ = sk['s' + side], sk['e' + side], sk['hand' + side]
    if t < 0.5:
        u = t / 0.5
        c = s_.lerp(e_, u)
        r = 0.114 + 0.044 * math.sin(u * math.pi * 0.95) - 0.024 * u
        ax = (e_ - s_).normalized()
    else:
        u = (t - 0.5) / 0.5 * 0.94
        c = e_.lerp(h_, u)
        r = 0.088 + 0.036 * math.sin(min(1.0, u * 2.2) * math.pi * 0.5) * (1 - u) - 0.016 * u + 0.006 * (1 - u)
        ax = (h_ - e_).normalized()
    ref = Vector((0, -1, 0)) if abs(ax.dot(Vector((0, -1, 0)))) < 0.9 else Vector((1, 0, 0))
    n1 = (ref - ax * ref.dot(ax)).normalized()
    n2 = ax.cross(n1)
    return c + (n1 * math.cos(a) + n2 * math.sin(a)) * r * 1.03 * k
for side in ('L', 'R'):
    for j in range(5):
        a0 = j / 5 * TAU + random.uniform(-0.3, 0.3)
        t0 = random.uniform(0.08, 0.3)
        t1 = random.uniform(0.62, 0.78) if j % 2 else random.uniform(0.38, 0.48)
        pts, rad = [], []
        for k in range(9):
            t = t0 + (t1 - t0) * k / 8
            pts.append(arm_pt(side, t, a0 + math.sin(k * 1.3 + j) * 0.28))
            rad.append(0.0075 * H * (1 - 0.5 * k / 8))
        V.append((side, rod(pts, rad, 5)))
for side in ('L', 'R'):
    b.add('veins_arm' + side, merge(*[g for s_, g in V if s_ == side]), veins_m, region='arm' + side, subdiv=0)
# a barriga e os lados do peito (abaixo da barba, entre os suspensórios) e o pescoço
tv = []
for j, a0 in enumerate((-0.95, -0.62, 0.62, 0.95, -1.35, 1.35)):
    pts = [torso_pt(a0 + math.sin(k * 1.1 + j) * 0.06, 0.2 + 0.36 * k / 7, 1.0, 0.006) for k in range(8)]
    tv.append(rod(pts, [0.007 * H * (1 - 0.4 * k / 7) for k in range(8)], 5))
b.add('veins_torso', merge(*tv), veins_m, region='torso', subdiv=0)
nv = []
for s_ in (1, -1):
    nb = Vector((s_ * 0.07 * H, hc.y - 0.03 * H, hc.z - 0.2 * H))
    pts = [nb + Vector((s_ * 0.008 * H * math.sin(k), -0.012 * H * k / 5, 0.022 * H * k)) for k in range(6)]
    nv.append(rod(pts, [0.006 * H] * 6, 5))
b.add('veins_neck', merge(*nv), veins_m, region='head', subdiv=0)
# o CACO de cristal vermelho no olho direito (do jogador: x < 0), espetado para fora e para cima
eye = Vector((-0.046 * H, hc.y - HR[1] * 0.9, hc.z + 0.012 * H))
d = Vector((-0.35, -1.0, 0.4)).normalized()
q = Vector((0, 0, 1)).rotation_difference(d).to_matrix()
shard = [xform(ellipsoid(tuple(eye + d * 0.03 * H), (0.014 * H, 0.012 * H, 0.04 * H), 6, 4), q, eye + d * 0.03 * H),
         xform(ellipsoid(tuple(eye + d * 0.02 * H + Vector((0.01 * H, 0, -0.008 * H))), (0.009 * H, 0.008 * H, 0.024 * H), 6, 4), q, eye)]
b.add('eye_shard', merge(*shard), crystal, region='head', subdiv=0)
'''
marker = "# acabamento (sculpt_lib)"
assert marker in src
src = src.replace(marker, FURY + "\n" + marker)

exec(compile(src, SRC, 'exec'), {'__name__': '__main__', '__file__': SRC})
