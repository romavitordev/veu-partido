"""
REMUS, "O Cativante" (Ordo Calamitas, Calamidade) — public/models/remus.glb
Refeito DO ZERO na v7.24 com a roupa_lib, pelas miniaturas da wiki ("Miniatura Remus em Calamidade" e a de combate):
  · cabelo castanho quase preto, liso, até a cintura: repartido à esquerda dele, a massa da direita cobre meio rosto e cai na frente do peito;
    à esquerda vai para trás da orelha, preso pelo fio da tiara; três brincos de gota;
  · tiara de fio liso e contas com três losangos na testa; rosto liso, sem bigode (dono, 2026-12-25);
  · torso nu e definido, enrolado em fios de prata e fios de contas; dois braceletes de contas no braço esquerdo;
  · manto azul-acinzentado que sobe da cintura, passa no ombro DIREITO (com as pontas de pano arrepiadas) e cai até a coxa;
  · faixa torcida na cintura com o nó à esquerda, o pano do Símbolo na frente, saia de pregas verde-oliva até o joelho;
  · antebraços enfaixados e SANDÁLIAS de tiras até a canela.
As garras e a aura verde são de código (models/ordoProps.js → addRemusProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'remus.glb'
random.seed(1701)
R_ = random.uniform
PELE, MANTO, MANTO_D, FAIXA, FAIXA_D, SAIA, SAIA_D, COURO, COURO_D, PRATA, CONTA, PEDRA = '#bd9480', '#5f6c74', '#343d44', '#575b48', '#2e3126', '#4d573c', '#272d1e', '#4a3627', '#271b12', '#c3c7c4', '#8a8678', '#d3e4cf'
C = Traje('remus', (0.98, 0.96, 1.02), PELE, None, [(-0.05, 0.15, 0.112), (0.12, 0.14, 0.104), (0.34, 0.165, 0.12), (0.5, 0.17, 0.11), (0.6, 0.1, 0.08), (0.66, 0.07, 0.065)], nu=True,
          arm_r=(0.066, 0.056, 0.044), leg_r=(0.086, 0.066, 0.05), head_r=(0.13, 0.142, 0.157), neck_r=0.06,
          mats=lambda: {'skin': material('skin_remus', PELE, 0.75), 'face': material('face_remus', '#ffffff', 0.8), 'tronco': material('skin_torso_remus', '#ffffff', 0.75), 'simbolo': material('tabard_remus', '#ffffff', 0.9)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
wa = lambda side: (lambda p, g='arm' + side: auto_weights(sk, p, g))
zb = lambda side, t: (C.braco_t(side, t).z - hz) / H

# ================================================================ o TRONCO: magro e definido
C.tira_peca('shirt')
J = Clay(0.045)
E = lambda x, y, z, rx, ry, rz, **k: J.ell(tuple(P(x, y, z)), (rx * H, ry * H, rz * H), **k)
E(0, 0.0, -0.03, 0.148, 0.112, 0.1)
E(0, -0.002, 0.13, 0.132, 0.1, 0.17)
E(0, 0.006, 0.37, 0.16, 0.12, 0.19)
J.chain([P(-0.205, 0.01, 0.57), P(-0.08, 0.0, 0.575), P(0.08, 0.0, 0.575), P(0.205, 0.01, 0.57)], [0.052 * H, 0.062 * H, 0.062 * H, 0.052 * H])
J.chain([P(0, 0.01, 0.56), P(0, 0.004, 0.66), P(0, -0.004, 0.76)], [0.07 * H, 0.063 * H, 0.061 * H], k=0.03)
for s in (1, -1):
    E(s * 0.13, 0.026, 0.37, 0.056, 0.074, 0.165, k=0.045)
    E(s * 0.08, -0.076, 0.462, 0.09, 0.054, 0.072, k=0.018)
    E(s * 0.08, 0.086, 0.47, 0.07, 0.038, 0.1, k=0.03)
    E(s * 0.036, 0.072, 0.21, 0.036, 0.042, 0.17, k=0.03)
    E(s * 0.108, -0.036, 0.06, 0.044, 0.066, 0.085, k=0.03)
    J.chain([P(s * 0.026, 0.026, 0.72), P(s * 0.1, 0.018, 0.645), P(s * 0.195, 0.01, 0.6)], [0.04 * H, 0.04 * H, 0.04 * H], k=0.035)
    J.chain([P(s * 0.02, -0.07, 0.572), P(s * 0.09, -0.066, 0.592), P(s * 0.185, -0.024, 0.608)], [0.014 * H, 0.0145 * H, 0.012 * H], k=0.018)
    J.chain([P(s * 0.06, 0.0, 0.76), P(s * 0.04, -0.044, 0.66), P(s * 0.014, -0.068, 0.578)], [0.0145 * H, 0.0135 * H, 0.0105 * H], k=0.014)


def musculo(p):
    x, z, v = abs(p.x) / H, (p.z - hz) / H, 0.0
    g = lambda q, w: math.exp(-(q / w) ** 2)
    if p.y < 0:
        for zz in (0.118, 0.194, 0.268, 0.338):
            v += 0.0095 * g(x - 0.036, 0.028) * g(z - zz, 0.027)
        v -= 0.007 * g(x, 0.008) * smoothstep(0.03, 0.09, z) * smoothstep(0.53, 0.45, z)
        v -= 0.006 * g(z - (0.388 + 0.4 * max(0, x - 0.09) ** 1.5), 0.01) * smoothstep(0.16, 0.12, x)
        for k in range(4):
            v += 0.0055 * g(x - 0.134, 0.017) * g(z - (0.345 - 0.045 * k), 0.013)
        v -= 0.006 * g(x - (0.05 + max(0, z + 0.05) * 0.68), 0.011) * smoothstep(0.13, 0.05, z)
    else:
        v -= 0.01 * g(x, 0.011) * smoothstep(0.6, 0.5, z)
        v -= 0.006 * g(x - (0.03 + max(0, 0.5 - z) * 0.3), 0.012) * smoothstep(0.28, 0.36, z) * smoothstep(0.58, 0.52, z)
    return v * H


C.tronco_nu(J, m['tronco'], musculo, target=5600)
TT = arvores(C.shirt)

# ================================================================ BRAÇOS nus com bíceps, os braceletes de conta e o antebraço enfaixado
for side in ('L', 'R'):
    s = 1 if side == 'L' else -1
    S, e, h = sk['s' + side], sk['e' + side], sk['hand' + side]
    o = C.braco(side, (0.072, 0.061, 0.05, 0.039), nome='braco', ate=0.98, junta=0.046)
    M_ = [(S + Vector((s * 0.022, -0.008, -0.03)) * H, 0.07, 0.012), (S.lerp(e, 0.58) + Vector((0, -0.042, 0)) * H, 0.052, 0.013), (S.lerp(e, 0.5) + Vector((s * 0.008, 0.042, 0)) * H, 0.06, 0.01), (e.lerp(h, 0.24) + Vector((s * 0.022, -0.016, 0)) * H, 0.05, 0.011)]
    V_ = [(S.lerp(e, 0.3) + Vector((s * 0.055, -0.016, 0)) * H, 0.026, -0.006), (e + Vector((0, -0.04, 0)) * H, 0.03, -0.006)]
    relief(o, lambda p: sum(k * H * math.exp(-((p - c).length / (r * H)) ** 2) for c, r, k in M_ + V_))
    C.corta(o, lambda c: c.x * s < 0.165 * H)
    TB = arvores(o)
    C.faixas('faixaB' + side, side, 0.62, 0.96, 6, [(0.6, 0.058), (0.75, 0.055), (0.97, 0.046)], '#6b5642', '#3a2a1e', seed=3 + s, incl=0.012)
    for i, t in enumerate((0.585, 0.612)):
        C.anel_braco(f'argola{side}{i}', side, t, 0.0035, 0.0062, '#8f7b52', 'metal', T=TB, incl=0.004)
    if side == 'L':  # os fios que dão a volta no braço esquerdo
        c = lambda t: (C.braco_t('L', t).x, C.braco_t('L', t).y)
        volta = lambda t, inc, o_: [C.sup(TB, q / 28 * TAU, zb('L', t) + inc * math.sin(q / 28 * TAU + 0.6), o_, c(t)) for q in range(29)]
        C.vc('fioBraco', merge(rod(volta(0.16, 0.022, 0.004), 0.0042 * H, 5, caps=False), rod(volta(0.33, -0.018, 0.004), 0.0042 * H, 5, caps=False)), PRATA, 'metal', wa('L'))
        C.vc('contaBraco', merge(C.contas(volta(0.21, 0.03, 0.005), 0.0058), C.contas(volta(0.37, -0.026, 0.005), 0.0058)), CONTA, 'metal', wa('L'), forte=0)
        g0 = C.sup(TB, 0.5, zb('L', 0.245), 0.006, c(0.24))
        C.vc('gotaBraco', C.gota(g0, 0.0115, 0.036, D(0.5)), PEDRA, 'metal', wa('L'), var=0)

# ================================================================ os FIOS do peito: prata lisa, contas e os losangos
arco = lambda pts, off=0.0045, n=40: [C.sup(TT, v.x, v.y, off) for v in [catmull([Vector((a, z, 0)) for a, z in pts], i / n) for i in range(n + 1)]]
gola_ = lambda z0, q, off, n=44: [C.sup(TT, i / n * TAU, z0 - q * (0.5 + 0.5 * math.cos(i / n * TAU)) ** 1.6, off) for i in range(n + 1)]
C.vc('fios', merge(rod(gola_(0.61, 0.045, 0.005), 0.0046 * H, 5, caps=False), rod(gola_(0.6, 0.125, 0.005), 0.0042 * H, 5, caps=False),
                   *[rod(arco(l), 0.0046 * H, 5) for l in (((-1.5, 0.52), (-0.8, 0.45), (0.1, 0.4), (0.9, 0.42), (1.7, 0.47)), ((-1.6, 0.42), (-0.8, 0.345), (0.2, 0.315), (1.0, 0.345), (1.8, 0.41)), ((-1.4, 0.3), (-0.5, 0.25), (0.4, 0.255), (1.2, 0.31), (1.9, 0.37)))]), PRATA, 'metal', C.WC, var=0.03)
C.vc('contas', merge(C.contas(gola_(0.605, 0.085, 0.006), 0.0056), *[C.contas(arco(l, 0.0055), 0.0056) for l in (((-1.5, 0.49), (-0.7, 0.405), (0.2, 0.36), (1.0, 0.385), (1.75, 0.445)), ((-1.5, 0.36), (-0.6, 0.29), (0.3, 0.275), (1.1, 0.32), (1.85, 0.39)))]), CONTA, 'metal', C.WC, forte=0)
C.vc('gotas', merge(*[C.gota(C.sup(TT, a, z, 0.007), 0.0125, L, D(a)) for a, z, L in ((0.0, 0.515, 0.046), (0.33, 0.522, 0.034), (-0.33, 0.522, 0.034), (0.16, 0.37, 0.036))]), PEDRA, 'metal', C.WC, var=0)

# ================================================================ PERNAS nuas e as SANDÁLIAS de tiras
for side in ('L', 'R'):
    s, f, k_ = (1 if side == 'L' else -1), sk['foot' + side], sk['k' + side]
    wk, wf = (lambda p, g='k' + side: auto_weights(sk, p, g)), (lambda p, g='leg' + side: auto_weights(sk, p, g))
    alto = C.pe_nu(side, 1.0, 0.012)
    base = C.sola_rasa(side, COURO_D, 'sola')
    tiras = []
    for y, w in ((-0.112, 0.036), (-0.082, 0.045), (-0.05, 0.045), (-0.018, 0.041)):
        topo_ = [alto(f.x + (x * w - s * 0.004) * H, f.y + (y + 0.008 * x) * H, 0.003) for x in (-1, -0.7, -0.35, 0, 0.35, 0.7, 1)]
        pts = [Vector((topo_[0].x, topo_[0].y, base + 0.006 * H))] + topo_ + [Vector((topo_[-1].x, topo_[-1].y, base + 0.006 * H))]
        tiras.append(rod([catmull(pts, i / 16) for i in range(17)], 0.0095 * H, 6, flat=(lambda p: UP, 0.4)))
    tiras.append(rod([alto(f.x - s * 0.006 * H, f.y + y * H, 0.005) for y in (-0.112, -0.085, -0.06, -0.035, -0.012, 0.0)], 0.007 * H, 5))
    C.vc('tiras' + side, merge(*tiras), COURO, 'couro', wk)
    tp = arvores(C.part('leg' + side), C.part('tornozelo' + side))
    ax = lambda z: k_.lerp(f, (k_.z - z) / (k_.z - f.z))
    an = lambda z, inc, off: [C.sup(tp, q / 24 * TAU, (z - hz) / H + inc * math.sin(q / 24 * TAU), off, (ax(z).x, ax(z).y), 0.2) for q in range(25)]
    C.vc('canela' + side, merge(*[rod(an(f.z + dz * H, inc, 0.003), 0.0098 * H, 6, caps=False, flat=(outward((f.x, f.y)), 0.4)) for dz, inc in ((0.055, 0.0), (0.085, 0.01), (0.115, -0.01), (0.15, 0.012), (0.185, -0.012), (0.215, 0.0), (0.232, 0.0))]), COURO, 'couro', wf)

# ================================================================ a SAIA de pregas até o joelho, com a barra e a sombra das pregas
PS = [(0.05, 0.154, 0.12), (0.0, 0.176, 0.142), (-0.1, 0.203, 0.172), (-0.24, 0.215, 0.187), (-0.4, 0.228, 0.203)]
gs = C.solta('saia', SAIA, PS, fim=lambda a: -0.395 + 0.014 * math.sin(a * 3 + 1), dobra=0.017, nd=17, thick=0.008, n=136, m=11, seed=4, forte=1.7, rasga=0.012, dente=0.16)
C.vc('saiaBarra', rod(gs[-1], 0.0038 * H, 4, caps=False), SAIA_D, 'pano', C.WS)
for side in ('L', 'R'):  # a coxa some debaixo da saia (furava o pano no passo largo)
    C.corta(C.part('leg' + side), lambda c: c.z > hz - 0.22 * H)
bpy.context.view_layer.update()
TS = arvores(C.part('saia'), C.shirt)

# ================================================================ o PANO do Símbolo na frente, as cordas e a FAIXA torcida com o nó
a0, a1 = -0.82, 0.12
gp = [[C.sup(TS, a0 + (a1 - a0) * u / 14 * (1 + 0.1 * max(0, -z)), max(z, -0.38), 0.0095 + 0.004 * math.sin(u * 1.3 + z * 9) * smoothstep(0.05, -0.2, z)) for u in range(15)] for z in [0.06 - 0.37 * i / 20 for i in range(21)]]
b.add('simbolo', shell_grid(gp, 0.007 * H), m['simbolo'], region='body', subdiv=0, weight_fn=C.WS)
C.franja('simboloF', gp[-1], (0.016, 0.03), FAIXA_D, 'pano', C.WS, passo=0.0115, larg=0.006, seed=2)
TS = arvores(C.part('saia'), C.part('simbolo'), C.shirt)
faixa = []
for i, (z, r, inc) in enumerate(((0.018, 0.019, 0.012), (0.044, 0.021, -0.012), (0.074, 0.02, 0.014), (0.1, 0.017, -0.008))):
    faixa.append(rod([C.sup(TS, q / 60 * TAU, z + inc * math.sin(q / 60 * TAU + i), 0.006 + 0.0025 * math.sin(q * 0.9 + i * 2)) for q in range(61)], [r * H * (0.92 + 0.12 * math.sin(q * 0.55 + i * 1.7)) for q in range(61)], 8, caps=False, flat=(outward((0, 0)), 0.55)))
C.vc('faixa', merge(*faixa), FAIXA, 'pano', C.WT, forte=1.4, var=0.12)
TF = arvores(C.part('faixa'), C.part('saia'))
an_ = 0.62
q0 = C.sup(TF, an_, 0.055, 0.012)
C.vc('no', merge(ellipsoid(tuple(q0), (0.034 * H, 0.026 * H, 0.03 * H), 12, 8), rod([q0 + Vector((-0.02, 0.0, 0.034)) * H, q0 + D(an_) * 0.022 * H, q0 + Vector((0.022, 0.0, -0.034)) * H], 0.014 * H, 6)), FAIXA, 'pano', C.WT, forte=1.3)
for i, (da, L, w) in enumerate(((-0.06, 0.3, 0.05), (0.17, 0.25, 0.042))):
    rows = []
    for j in range(13):
        t = j / 12
        z = 0.045 - L * t
        c = C.sup(TF, an_ + da * (0.3 + t), max(z, -0.37), 0.016 + 0.005 * math.sin(t * 7 + i))
        lado = Vector((math.cos(an_ + da), math.sin(an_ + da), 0))
        rows.append([c + lado * (u - 0.5) * w * (0.35 + 0.9 * min(1, t * 1.7)) * H + D(an_) * 0.0055 * math.sin(u * 9 + i) * min(1, t * 3) * H for u in (0, 0.2, 0.4, 0.6, 0.8, 1)])
    C.vc(f'ponta{i}', shell_grid(rows, 0.007 * H), FAIXA, 'pano', C.WS, forte=1.5)
    C.franja(f'pontaF{i}', rows[-1], (0.014, 0.026), FAIXA_D, 'pano', C.WS, passo=0.011, larg=0.0055, seed=5 + i)
TF = arvores(C.part('faixa'), C.part('saia'), C.part('simbolo'))
corda = lambda x0, x1, z0, q, off: [C.sup(TF, x0 + (x1 - x0) * i / 20, z0 - q * math.sin(math.pi * i / 20), off) for i in range(21)]
C.vc('cordas', merge(*[rod(corda(*l, 0.011), 0.0055 * H, 5) for l in ((-1.35, -0.1, 0.03, 0.09), (-1.2, 0.35, 0.025, 0.15), (0.85, 2.0, 0.03, 0.08))]), '#7a6a45', 'pano', C.WS)
C.vc('lantejoulas', merge(*[C.contas(corda(*l, 0.013), 0.0068, 2.6) for l in ((-1.3, 0.1, 0.028, 0.12), (0.9, 2.1, 0.028, 0.115))]), '#a98d4e', 'metal', C.WS, forte=0)

# ================================================================ o MANTO: sobe da cintura pela frente, passa no ombro direito e cai pelas costas até a coxa
TM = arvores(C.shirt, C.part('bracoR'), C.part('faixa'))
TO = arvores(C.shirt, C.part('bracoR'))
NU, NV = 38, 46


def linha(u):  # u: 0 = perto do pescoço, 1 = por fora do ombro
    L = lambda p, q: p + (q - p) * u
    pts = [C.sup(TM, -L(0.12, 1.2), 0.07, 0.008), C.sup(TM, -L(0.34, 1.3), 0.22, 0.013), C.sup(TM, -L(0.52, 1.32), 0.37, 0.014), C.sup(TM, -L(0.62, 1.2), 0.5, 0.016)]
    x = -L(0.085, 0.298)
    for y in (-0.045, 0.03):
        pts.append(P(x, y, C.topo(TO, x, y, 0.55) + 0.016))
    pts += [C.sup(TM, -L(2.75, 1.95), 0.5, 0.022), P(-math.sin(L(2.95, 1.75)) * 0.185, -math.cos(L(2.95, 1.75)) * 0.158, 0.32), P(-math.sin(L(3.02, 1.62)) * 0.215, -math.cos(L(3.02, 1.62)) * 0.192, 0.1),
            P(-math.sin(L(3.05, 1.55)) * 0.245, -math.cos(L(3.05, 1.55)) * 0.222, -0.12), P(-math.sin(L(3.08, 1.5)) * 0.268, -math.cos(L(3.08, 1.5)) * 0.245, -0.3 - 0.03 * math.sin(u * 5))]
    return pts


cols = []
for i in range(NU + 1):
    u = i / NU
    pts = linha(u)
    cols.append([])
    for j in range(NV + 1):
        t = j / NV
        p = catmull(pts, t)
        d = Vector((p.x, p.y, 0)); d = d.normalized() if d.length > 1e-6 else Vector((0, -1, 0))
        onda = 0.0085 * math.sin(u * 21 + 1.6 * math.sin(t * 5)) + 0.004 * math.sin(u * 47 + t * 6)
        cai = smoothstep(0.55, 1.0, t)
        onda = onda * (0.75 + 1.7 * cai)
        n = d if not 0.36 < t < 0.56 else UP
        cols[-1].append(p + n * (onda + 0.004) * H)

def peso_manto(p):  # no ombro ele acompanha um pouco o braço; solto, segue o peito e o quadril
    z = (p.z - hz) / H
    w = dict(C.WC(p))
    k = 0.28 * smoothstep(-0.13, -0.24, p.x / H) * smoothstep(0.42, 0.56, z)
    w = {q: v * (1 - k) for q, v in w.items()}
    w['sR'] = w.get('sR', 0) + k
    return w


rows = [[cols[i][j] for i in range(NU + 1)] for j in range(NV + 1)]
C.vc('manto', shell_grid(rows, 0.009 * H), MANTO, 'pano', peso_manto, forte=1.5, var=0.1)
C.vc('mantoFio', merge(rod(rows[-1], 0.0042 * H, 5), rod([c[0] for c in rows], 0.0042 * H, 5), rod([c[-1] for c in rows], 0.0042 * H, 5)), MANTO_D, 'pano', peso_manto)
# as pontas arrepiadas do pano em cima do ombro
pontas = []
for i, (u, L, inc) in enumerate(((0.62, 0.075, 0.2), (0.8, 0.105, 0.5), (0.97, 0.12, 0.85), (0.9, 0.085, 1.2))):
    x, y = -(0.085 + 0.213 * u), (-0.03, 0.0, 0.02, 0.05)[i]
    q = P(x, y, C.topo(TO, x, y, 0.55) + 0.012)
    d = Vector((-math.sin(inc), (0.1, -0.05, 0.1, 0.35)[i], math.cos(inc))).normalized()
    pontas.append(rod([q - d * 0.01 * H, q + d * L * 0.45 * H + UP * 0.008 * H, q + d * L * H], [0.034 * H, 0.0215 * H, 0.002 * H], 7, flat=(lambda p: Vector((0, 1, 0)), 0.5)))
C.vc('mantoPontas', merge(*pontas), MANTO, 'pano', peso_manto, forte=1.2)

# ================================================================ CABELO liso até a cintura
CAB, CAB_L, CAB_D, FIO = '#1c1713', '#2a231d', '#0d0a08', '#41352a'
PX = 14  # a risca, para a esquerda dele
C.hair_tools((PX, 58))
low = lambda a: lk(abs(a - 8), [(0, 46), (16, 49), (34, 45), (48, 32), (60, 14), (74, 2), (92, -14), (120, -32), (150, -44), (180, -48)])
C.calota(low, CAB, 0.022)
cil = lambda a, r, z: P(math.sin(a * D2R) * r, -math.cos(a * D2R) * r, z)
M, L_, F_, k = [], [], [], 0
for s in (1, -1):
    for cam in (0, 1):
        for i, p in enumerate((52, 64, 77, 90, 103, 116, 130, 145) if cam == 0 else (58, 74, 90, 106, 122, 138)):
            # à esquerda o cabelo vai todo para trás da orelha; à direita cai também na frente do ombro
            a1 = lk(p, [(52, 92), (64, 104), (90, 126), (116, 146), (145, 172)]) if s > 0 else -lk(p, [(52, 44), (64, 54), (77, 74), (90, 98), (116, 134), (145, 170)])
            v = 0.016 * cam
            frente = s < 0 and p < 72
            zf = (0.2 if frente else lk(abs(a1), [(90, 0.32), (130, 0.24), (180, 0.2)])) + (0.07 if cam else 0) + R_(-0.02, 0.02)
            rb = 0.168 if frente else lk(abs(a1), [(74, 0.2), (110, 0.192), (180, 0.172)])
            pts = [C.sag(PX * 0.8 + s * 2, p, 0.016 + v * 0.4), C.sag(PX * 0.8 + s * 17, p + 2, 0.046 + v), C.sag(PX * 0.4 + s * 44, p + R_(-2, 2), 0.05 + v), C.on(a1 * 0.98, 16, 0.038 + v), C.on(a1, -12, 0.034 + v),
                   cil(a1, rb + v * 0.7, 0.72), cil(a1 + s * R_(-3, 3), rb + 0.012 + v * 0.6, 0.57), cil(a1 * 0.98 + s * R_(-4, 4), rb + 0.014 + v * 0.5, (0.57 + zf) / 2), cil(a1 * 0.97 + s * R_(-4, 4), rb + 0.006 + v * 0.5, zf)]
            l = C.lock(pts, (0.029 if cam == 0 else 0.0245) * R_(0.92, 1.08), 6, 0.42, r0=0.6, tip=0.04, m=26, full=0.8)
            (L_ if k % 4 == 1 else M).append(l)
            if k % 2 == 0:
                c0 = Vector(hc)
                F_.append(C.lock([q + (q - Vector((c0.x, c0.y, q.z if q.z < c0.z else c0.z))).normalized() * (0.0105 if j_ else 0.003) * H for j_, q in enumerate(pts[:-1])], 0.0034, 4, 0.7, r0=0.4, tip=0.1, m=22))
            k += 1
# a mecha que cruza a testa para a direita e desce pela frente do peito; os fios finos soltos
for a, r, z1, x1 in ((-30, 0.024, 0.24, -0.075), (-40, 0.026, 0.17, -0.12)):
    pts = [C.sag(PX * 0.8 - 2, 49, 0.018), C.sag(PX * 0.6 - 12, 50, 0.05), C.on(a, 38, 0.05), C.on(a - 16, 14, 0.036), C.on(a - 21, -14, 0.026), P(x1 * 1.55, -0.15, 0.68), P(x1 * 1.35, -0.168, 0.5), P(x1 * 1.15, -0.168, (0.5 + z1) / 2), P(x1, -0.15, z1)]
    M.append(C.lock(pts, r, 6, 0.42, r0=0.6, tip=0.04, m=26))
    F_.append(C.lock([q + (q - hc).normalized() * 0.0095 * H for q in pts[:-2]], 0.0034, 4, 0.7, r0=0.4, tip=0.1, m=20))
for pts in ([C.on(50, 30, 0.03), C.on(60, 4, 0.024), C.on(60, -26, 0.024), P(0.115, -0.1, 0.62), P(0.11, -0.152, 0.45), P(0.085, -0.15, 0.31)], [C.on(56, 24, 0.028), C.on(66, -4, 0.024), P(0.14, -0.075, 0.68), P(0.145, -0.11, 0.54), P(0.13, -0.125, 0.4)], [C.on(-30, 40, 0.056), C.on(-37, 10, 0.05), P(-0.085, -0.175, 0.7), P(-0.055, -0.175, 0.5), P(-0.045, -0.155, 0.34)]):
    M.append(C.lock(pts, 0.0085, 5, 0.6, r0=0.5, tip=0.08, m=22))
for i, a in enumerate((176, -174)):
    (L_ if i else M).append(C.lock([C.sag(PX * 0.8, 104, 0.024), C.sag(PX * 0.5, 130, 0.05), C.on(a, 22, 0.05), C.on(a, -10, 0.04), cil(a, 0.176, 0.7), cil(a, 0.188, 0.52), cil(a, 0.18, 0.36), cil(a, 0.17, 0.19 + 0.04 * i)], 0.03, 6, 0.45, r0=0.55, tip=0.04, m=22))
C.cabelo(M, CAB, raiz=CAB_D, forte=1.4)
C.cabelo(L_, CAB_L, nome='cabeloL', raiz=CAB, forte=1.2)
C.cabelo(F_, FIO, nome='cabeloF', raiz=CAB, forte=0.7)
bpy.context.view_layer.update()

# ================================================================ a TIARA: o fio duplo por cima do cabelo, as contas e os três losangos na testa; brincos
TH, TC = arvores(C.part('head')), arvores(C.part('head'), C.part('cabelo'), C.part('cabeloL'), C.part('cabeloF'), C.part('hair_cap'))
def tiara(el, off, a0_, a1_, n):
    out = []
    for i in range(n + 1):
        a = (a0_ + (a1_ - a0_) * i / n) * D2R
        d = Vector((math.sin(a) * math.cos(el * D2R), -math.cos(a) * math.cos(el * D2R), math.sin(el * D2R)))
        T = TH if abs(a) < 40 * D2R else TC
        h = min((q[0] for q in (t.ray_cast(hc + d * 0.6 * H, -d) for t in T) if q[0] is not None), key=lambda q: -(q - hc).length, default=hc + d * 0.17 * H)
        out.append(h + d * off * H)
    return out
wh = lambda p: {'head': 1.0}
t1, t2 = tiara(31, 0.004, -180, 180, 72), tiara(25, 0.004, -36, 36, 22)
b.add('tiara', merge(rod(t1, 0.005 * H, 5, caps=False), rod(tiara(27.5, 0.003, -38, 38, 22), 0.0034 * H, 4)), m['metal'], region='head', subdiv=0); C.pinta(C.part('tiara'), PRATA, 0.4)
b.add('tiaraC', merge(C.contas(t2, 0.0058), C.contas(tiara(28.6, 0.004, 40, 180, 34), 0.0052)), m['metal'], region='head', subdiv=0); C.pinta(C.part('tiaraC'), CONTA, 0)
gem = []
for a, L in ((0, 0.066), (17, 0.046), (-17, 0.046)):
    p0 = tiara(25 if a == 0 else 27, 0.007, a, a + 1, 1)[0]
    gem.append(C.gota(p0, 0.0135 if a == 0 else 0.011, L, D(a * D2R)))
b.add('tiaraG', merge(*gem), m['metal'], region='head', subdiv=0); C.pinta(C.part('tiaraG'), PEDRA, 0, 0)
br = []
for i, (a, z) in enumerate(((84, 0.012), (88, -0.006), (93, -0.02))):
    q = hc + Vector((0.142 * H * math.sin(a * D2R), -0.02 * H - 0.012 * H * i * -1, (z - 0.02) * H))
    br.append(C.gota(q, 0.0085, 0.034 + 0.008 * i, Vector((1, -0.3, 0)).normalized()))
    br.append(ellipsoid(tuple(q + UP * 0.003 * H), (0.0052 * H,) * 3, 6, 4))
b.add('brincos', merge(*br), m['metal'], region='head', subdiv=0); C.pinta(C.part('brincos'), PEDRA, 0, 0)
C.corta(C.shirt, lambda c: (c.z - hz) / H < 0.02)
C.fim(OUT, {'shirt': 5600, 'hair_cap': 1800, 'handL': 2300, 'handR': 2300})
