"""
KIAN (o Desconjurado, no corpo do Luciano Carvalho) — public/models/kian.glb
Refeito DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki: "Miniatura Kian marcado em Desconjuração", "Miniatura Kian em Calamidade" e
a de combate:
  · tronco nu e forte, ESCULPIDO: trapézio que desce do pescoço, peitoral, gomos, oblíquos, dorsais e escápulas; o UV é gravado por
    (ângulo, altura) para o desenho das marcas (skin_torso_kian) cair no lugar certo;
  · os ombros e os braços cobertos de escrita branca (arms_kian), os pés de escrita preta;
  · cabelo crespo curto, redondo e liso, com a linha em bico na testa;
  · calça cinza-escura de cós largo, justa, franzida no tornozelo;
  · peças da Transformação (Calamidade), desligadas até lá: prop_beard_m / prop_beard_f (barba) e prop_wraps (as faixas do antebraço).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *
from lib import bare_foot_part

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kian.glb'
random.seed(66)
PELE, CINZA, CINZA_D = '#5a3a28', '#38383b', '#1e1e21'
C = Traje('kian', (1.06, 1.16, 0.99), PELE, None, [(-0.05, 0.168, 0.12), (0.12, 0.155, 0.112), (0.34, 0.2, 0.14), (0.5, 0.21, 0.13), (0.6, 0.12, 0.09), (0.66, 0.08, 0.07)], nu=True,
          arm_r=(0.082, 0.07, 0.054), leg_r=(0.09, 0.07, 0.054), head_r=(0.136, 0.147, 0.158), neck_r=0.074, maos={'L': 'escrita', 'R': 'escrita'},
          mats=lambda: {'skin': material('skin_kian', PELE, 0.75), 'face': material('face_desconjurado', '#ffffff', 0.8), 'tronco': material('skin_torso_kian', '#ffffff', 0.75), 'escrita': material('arms_kian', '#ffffff', 0.75), 'pes': material('feet_kian', '#ffffff', 0.75)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P

# ================================================================ o TRONCO
C.tira_peca('shirt')
J = Clay(0.05)
E = lambda x, y, z, rx, ry, rz, **k: J.ell(tuple(P(x, y, z)), (rx * H, ry * H, rz * H), **k)
E(0, 0.0, -0.03, 0.17, 0.124, 0.1)
E(0, -0.004, 0.12, 0.158, 0.112, 0.17)
E(0, 0.006, 0.36, 0.2, 0.138, 0.2)
J.chain([P(-0.27, 0.012, 0.565), P(-0.1, 0.0, 0.575), P(0.1, 0.0, 0.575), P(0.27, 0.012, 0.565)], [0.062 * H, 0.076 * H, 0.076 * H, 0.062 * H])
J.chain([P(0, 0.01, 0.56), P(0, 0.004, 0.66), P(0, -0.004, 0.76)], [0.088 * H, 0.08 * H, 0.077 * H], k=0.03)
for s in (1, -1):
    E(s * 0.168, 0.03, 0.36, 0.07, 0.088, 0.18, k=0.05)       # dorsal
    E(s * 0.102, -0.092, 0.458, 0.112, 0.066, 0.083, k=0.02)  # peitoral
    E(s * 0.1, 0.1, 0.46, 0.085, 0.046, 0.105, k=0.03)        # escápula
    E(s * 0.045, 0.085, 0.2, 0.045, 0.05, 0.17, k=0.03)       # a massa ao lado da coluna
    E(s * 0.13, -0.045, 0.06, 0.05, 0.075, 0.085, k=0.03)     # oblíquo, por cima do cós
    J.chain([P(s * 0.03, 0.03, 0.72), P(s * 0.12, 0.022, 0.655), P(s * 0.25, 0.012, 0.605)], [0.05 * H, 0.052 * H, 0.05 * H], k=0.04)
    J.chain([P(s * 0.022, -0.082, 0.572), P(s * 0.11, -0.076, 0.592), P(s * 0.23, -0.03, 0.612)], [0.016 * H, 0.0165 * H, 0.014 * H], k=0.03)  # clavícula (fundida: a dobra cortava os fios brancos)
    J.chain([P(s * 0.075, 0.0, 0.76), P(s * 0.05, -0.05, 0.66), P(s * 0.016, -0.082, 0.575)], [0.018 * H, 0.0165 * H, 0.012 * H], k=0.015)    # o cordão do pescoço


def musculo(p):
    x, z, v = abs(p.x) / H, (p.z - hz) / H, 0.0
    g = lambda q, w: math.exp(-(q / w) ** 2)
    if p.y < 0:
        for zz in (0.112, 0.188, 0.262, 0.335):  # os gomos
            v += 0.0115 * g(x - 0.044, 0.034) * g(z - zz, 0.028)
        v -= 0.007 * g(x, 0.009) * smoothstep(0.03, 0.09, z) * smoothstep(0.52, 0.44, z)      # a linha do meio
        v -= 0.007 * g(z - (0.375 + 0.35 * max(0, x - 0.11) ** 1.5), 0.011) * smoothstep(0.2, 0.15, x)  # embaixo do peitoral
        for k in range(4):  # o serrátil
            v += 0.006 * g(x - 0.168, 0.02) * g(z - (0.335 - 0.045 * k), 0.014)
        v -= 0.006 * g(x - (0.06 + max(0, z + 0.05) * 0.75), 0.012) * smoothstep(0.12, 0.05, z)  # o V da virilha
    else:
        v -= 0.011 * g(x, 0.013) * smoothstep(0.6, 0.5, z)
        v -= 0.007 * g(x - (0.035 + max(0, 0.5 - z) * 0.35), 0.014) * smoothstep(0.28, 0.36, z) * smoothstep(0.58, 0.52, z)
    return v * H


C.tronco_nu(J, m['tronco'], musculo)

# ================================================================ BRAÇOS: deltoide, bíceps, tríceps e antebraço; a escrita começa no ombro
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    S, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    o = C.braco(side, (0.094, 0.082, 0.066, 0.05), nome='braco', ate=0.985, junta=0.05)
    o.data.materials.clear(); o.data.materials.append(m['escrita'])
    M_ = [(S + Vector((s * 0.03, -0.01, -0.03)) * H, 0.085, 0.016), (S.lerp(e, 0.58) + Vector((0, -0.055, 0)) * H, 0.062, 0.017), (S.lerp(e, 0.5) + Vector((s * 0.01, 0.055, 0)) * H, 0.07, 0.013), (e.lerp(h, 0.24) + Vector((s * 0.03, -0.02, 0)) * H, 0.06, 0.015), (e.lerp(h, 0.24) + Vector((-s * 0.03, 0.0, 0)) * H, 0.055, 0.009)]
    V_ = [(S.lerp(e, 0.3) + Vector((s * 0.07, -0.02, 0)) * H, 0.03, -0.007), (e + Vector((0, -0.05, 0)) * H, 0.035, -0.007)]
    relief(o, lambda p: sum(k * H * math.exp(-((p - c).length / (r * H)) ** 2) for c, r, k in M_ + V_))
    C.uv_braco(o, side)
    C.uv_braco(C.part('hand' + side), side)  # a escrita continua na mão
    C.corta(o, lambda c: c.x * s < 0.225 * H)
    TA = arvores(o)
    # as FAIXAS da Calamidade: voltas do meio do antebraço à mão e as duas pontas compridas soltas
    C.faixas('prop_wraps' + side, side, 0.56, 1.0, 9, [(0.55, 0.075), (0.68, 0.075), (0.8, 0.066), (1.0, 0.056)], '#a8a49a', '#6a675f', seed=5 + s, incl=0.012)
    TH = arvores(C.part('hand' + side))
    wf = lambda p, g='arm' + side: auto_weights(sk, p, g)
    C.vc('prop_wrapsM' + side, merge(*[rod([C.sup(TH, q / 20 * TAU, (h.z - hz) / H - 0.014 - 0.018 * i + 0.006 * math.sin(q / 20 * TAU + i * 2), 0.002, (h.x, h.y), 0.12) for q in range(21)], 0.0105 * H, 6, caps=False, flat=(outward((h.x, h.y)), 0.35)) for i in range(3)]), '#a8a49a', 'pano', wf, var=0.12)
    for i, (a, L) in enumerate(((s * 2.0, 0.2), (s * 2.5, 0.25))):
        q0 = C.braco_t(side, 0.9) + D(a) * 0.056 * H
        C.vc(f'prop_wrapsP{side}{i}', rod([catmull([q0, q0 + D(a) * 0.022 * H - UP * L * 0.3 * H, q0 + D(a - 0.3) * 0.02 * H - UP * L * 0.7 * H, q0 + D(a) * 0.034 * H - UP * L * H], k / 10) for k in range(11)], [0.011 * H] * 9 + [0.008 * H, 0.002 * H], 6, flat=(outward((h.x, h.y)), 0.2)), '#a8a49a', 'pano', wf, var=0.12)
b.group('prop_wraps')

# ================================================================ a CALÇA: cós largo, justa na coxa, franzida na canela
FR = C.CALCA + [([(1.8, 0.72), (0.4, 0.745), (-1.2, 0.73)], 0.01, 0.012), ([(-1.8, 0.86), (-0.2, 0.885), (1.4, 0.87)], 0.01, 0.013), ([(2.2, 0.76), (3.2, 0.79), (4.3, 0.77)], 0.01, 0.012), ([(2.0, 0.89), (3.1, 0.905), (4.2, 0.885)], 0.01, 0.013)]
C.jeans(CINZA, CINZA_D, r=(0.107, 0.099, 0.08, 0.073, 0.058), quadril=(0.182, 0.142, 0.112), bum=0.092, fim=0.86, cos=None, barra=False, dobras=1.35, tracos=FR, tras=False)
TQ = arvores(C.quadril)
z0, z1 = -0.012, 0.034
C.solda(C.vc('cos', shell_grid([[C.sup(TQ, i / 60 * TAU, min(z, 0.0), o_) + UP * max(0, z) * H for i in range(61)] for z, o_ in ((z0, 0.003), (z0 + 0.008, 0.008), (z1 - 0.008, 0.006), (z1, -0.004))], 0.008 * H), CINZA_D, 'pano', C.WT, var=0.05))
C.vc('cosF', merge(*[rod([C.sup(TQ, i / 60 * TAU, min(z, 0.0), o_) + UP * max(0, z) * H for i in range(61)], 0.0026 * H, 4, caps=False) for z, o_ in ((z0 + 0.003, 0.0085), (z1 - 0.004, 0.0065))]), '#55555a', 'pano', C.WT)
for side in ('L', 'R'):
    c = C.eixo_perna(side, 0.932)
    wf = lambda p, g='leg' + side: auto_weights(sk, p, g)
    C.vc('punhoC' + side, merge(*[rod([c + UP * dz * H + D(q / 26 * TAU) * (r + 0.0025 * math.sin(q * 1.9 + dz * 90)) * H + UP * 0.004 * H * math.sin(q / 26 * TAU * 2 + dz * 50) for q in range(27)], 0.0095 * H, 6, caps=False) for dz, r in ((0.013, 0.0585), (-0.004, 0.0565))]), CINZA_D, 'pano', wf, forte=1.2)
    f = sk['foot' + side]
    v, fc, _ = bare_foot_part(sk, side, 1.06)
    b.add('pe' + side, (v, fc, [((p[0] - f.x) / (0.1 * H) + 0.5, (p[1] - f.y) / (0.1 * H)) for p in v]), m['pes'], region='body', subdiv=0, weight_fn=lambda p, g='k' + side: auto_weights(sk, p, g))
    b.add('tornozelo' + side, tube([(f.x, f.y + 0.004 * H, f.z + z * H, r * H, r * H * 1.06) for z, r in ((0.0, 0.04), (0.035, 0.04), (0.075, 0.045), (0.12, 0.05))], 16), m['pes'], region='body', subdiv=0, weight_fn=wf)

# ================================================================ o CABELO crespo curto: redondo, liso, com o bico na testa
C.hair_tools((180, 60))
low = lambda a: lk(abs(a), [(0, 40), (14, 47), (30, 49), (42, 42), (49, 28), (58, 22), (68, 16), (76, 2), (82, 0), (90, 14), (104, 10), (118, -8), (140, -26), (180, -34)])
C.calota(low, '#131110', 0.036)
o = C.part('hair_cap')
relief(o, lambda p: 0.0022 * H * (n3(p, 120) - 0.3) + 0.004 * H * (n3(p, 14) - 0.5))
C.pinta(o, '#141211', 1.6, 0.14)

# ================================================================ a BARBA da Transformação: crescendo (m) e cheia (f)
C.barba('#15110f', comp=0.004, vol=0.006, lat=88, bigode=True, nome='prop_beard_m', r=0.008, passo=8)
C.barba('#1a1613', comp=0.02, vol=0.02, lat=90, bigode=True, nome='prop_beard_f', r=0.0125, passo=7)
b.group('prop_beard_m')
b.group('prop_beard_f')
C.fim(OUT, {'shirt': 6400, 'hair_cap': 3600, 'handL': 2400, 'handR': 2400})
