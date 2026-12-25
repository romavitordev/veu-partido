"""
KAISER (Cesar Oliveira Cohen, depois da queimadura) — public/models/kaiser.glb (1,75 m)
Refeito DO ZERO na v7.24 com a roupa_lib, pelas artes da wiki ("Miniatura Kaiser queimado" e "50%", a promocional) e pelas fanarts dele com
a cicatriz (pedido do dono). De cima a baixo:
  · cabelo preto alto e bagunçado, varrido para a DIREITA dele em mechas de ponta; a franja cai por cima do olho direito; do lado esquerdo a
    queimadura abre uma FALHA na têmpora; barba por fazer; argola na orelha direita; cigarro;
  · a metade ESQUERDA do rosto e o ombro esquerdo queimados (face_cineraria, skin_burn_kaiser);
  · gola alta preta canelada; o casaco cinza-claro aberto, de CAPUZ caído que vira lapela, carcela com botões de pressão, friso roxo
    atravessando o peito, bolsos de aba; a manga esquerda foi embora e a direita ficou só no ombro, as duas desfiadas;
  · braço direito todo ENFAIXADO até a mão, com a ponta solta no cotovelo; no esquerdo o mangote preto comprido de boca roxa, sem dedos;
  · a alça marrom em diagonal com a Polaroid no quadril direito; mochila preta de alças ROXAS largas;
  · calça preta rasgada: faixas no joelho, um pedaço de calça, faixas no tornozelo; tênis pretos de cano.
A M4, a Desert Eagle, a karambit e a câmera das mãos são de código (models/props.js → addKaiserProps).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from roupa_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'kaiser.glb'
random.seed(1750)
R_ = random.uniform
PELE, CASACO, CASACO_D, FORRO, MALHA, MALHA_L, CAL, CAL_D, ROXO, ROXO_D, FAIXA, FAIXA_D, COURO, ACO = '#c49478', '#a19f95', '#55524c', '#3f3a45', '#1d1d21', '#303036', '#26262b', '#121215', '#4a2a78', '#2c1748', '#c2bdb0', '#8f8a7e', '#6b4e31', '#8d8f94'
C = Traje('kaiser', (1.0, 1.05, 0.97), PELE, MALHA,
          [(-0.05, 0.156, 0.12), (0.03, 0.152, 0.117), (0.13, 0.15, 0.114), (0.28, 0.164, 0.12), (0.4, 0.18, 0.128), (0.48, 0.178, 0.122), (0.555, 0.136, 0.1), (0.6, 0.088, 0.083), (0.62, 0.079, 0.075)],
          arm_r=(0.056, 0.047, 0.039), leg_r=(0.082, 0.065, 0.052), head_r=(0.131, 0.143, 0.156), peito=0.006, dobra=0.2, maos={'L': 'luva', 'R': 'faixa'},
          mats=lambda: {'skin': material('skin_cineraria', PELE, 0.8), 'face': material('face_cineraria', '#ffffff', 0.8), 'queima': material('skin_burn_kaiser', '#a5583f', 0.85),
                        'luva': vcol_material('gloves_kaiser', 0.8), 'faixa': vcol_material('mask_kaiser', 0.9),
                        'papel': material('cigarette', '#f2efe8', 0.8), 'brasa': material('ember', '#ff6a20', 0.5, emission='#ff5a10', strength=4)})
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
arma = lambda side: (lambda p, k='arm' + side: auto_weights(sk, p, k))
zb = lambda side, t: (C.braco_t(side, t).z - hz) / H

# ================================================================ a MALHA canelada: as nervuras no vão do casaco e a gola alta
C.pregas(C.shirt, [([(-0.6, 0.34), (0.0, 0.29), (0.6, 0.33)], 0.012, 0.007), ([(0.6, 0.2), (0.1, 0.15), (-0.4, 0.17)], 0.012, 0.008), ([(-0.6, 0.12), (0.0, 0.07), (0.5, 0.1)], 0.012, 0.007)], MALHA, cuts=1)
T0 = arvores(C.shirt)
C.vc('canelado', merge(*[rod([C.sup(T0, a, z, 0.0005) for z in [0.56 - 0.56 * k / 11 for k in range(12)]], 0.0036 * H, 4, caps=False) for a in [-0.82 + 1.64 * i / 22 for i in range(23)]]), MALHA_L, 'pano', C.WC, var=0.08)
gl, NG = [], 72
for z, r in ((0.575, 0.1), (0.6, 0.095), (0.625, 0.098), (0.642, 0.089), (0.665, 0.092), (0.69, 0.085), (0.706, 0.086), (0.712, 0.08), (0.698, 0.074)):
    gl.append([P(math.sin(a) * r * k, -math.cos(a) * r * k + 0.002, z - 0.016 * max(0, math.cos(a)) + 0.003 * math.sin(a * 2 + z * 40)) for a, k in [(q / NG * TAU, 1.0 if q % 2 else 1.045) for q in range(NG + 1)]])
C.vc('golaAlta', shell_grid(gl, 0.004 * H), MALHA, 'pano', lambda p: {'neck': 0.7, 'chest': 0.3}, forte=1.6)

# ================================================================ CALÇA rasgada: faixas no joelho, o pedaço de calça, faixas no tornozelo
C.jeans(CAL, CAL_D, r=(0.094, 0.09, 0.071, 0.064, 0.058), quadril=(0.166, 0.13, 0.102), bum=0.082, fim=0.72, barra=False, tras=False, cos=(-0.035, 0.03), dobras=1.1, forte=1.4)
for side in ('L', 'R'):
    k, f = sk['k' + side], sk['foot' + side]
    wp = lambda p, g='leg' + side: auto_weights(sk, p, g)
    s0 = 0.02 if side == 'L' else -0.015
    C.faixas('fxJoelho' + side, side, 0.515 + s0, 0.625 + s0, 5, [(0.5, 0.0755), (0.6, 0.0725), (0.7, 0.069)], FAIXA, FAIXA_D, perna=True, seed=5 + len(side) + (side == 'L'), incl=0.012)
    C.faixas('fxTornozelo' + side, side, 0.77 + s0, 0.92, 6, [(0.75, 0.0675), (0.85, 0.063), (1.0, 0.058)], FAIXA, FAIXA_D, perna=True, seed=9 + (side == 'L'), incl=0.011)
    an = lambda t, r: [C.eixo_perna(side, t) + D(q / 26 * TAU) * (r + 0.002 * math.sin(q * 2.3)) * H + UP * H * 0.006 * math.sin(q / 26 * TAU * 2 + 1) for q in range(27)]
    C.solda(C.vc('retalho' + side, shell_grid([an(0.655 + s0, 0.07), an(0.67 + s0, 0.0755), an(0.74 + s0, 0.0755), an(0.775 + s0, 0.073)], 0.006 * H), CAL, 'pano', wp, forte=1.2))
    C.franja('retalhoF' + side, an(0.776 + s0, 0.0735), (0.01, 0.032), CAL, 'pano', wp, passo=0.016, larg=0.009, seed=4)
    C.franja('joelhoF' + side, an(0.515 + s0, 0.0755), (0.004, 0.02), CAL, 'pano', wp, passo=0.02, larg=0.009, seed=8)
C.calcado('#1b1b1f', '#33333a', cano=0.07, biqueira='#26262c', cadarco='#4c4c55', r_cano=0.057, boca='#26262b', alto_sola=0.03)
for side in ('L', 'R'):
    f, TB = sk['foot' + side], arvores(C.part('bota' + side))
    for q in (1, -1):  # as costuras claras do lado do tênis
        C.vc(f'pesponto{side}{q}', merge(*[rod([C.sup(TB, q * a, (f.z + z * H - hz) / H, 0.0012, (f.x, f.y - y * H)) for a, z, y in pts], 0.0024 * H, 4) for pts in (((1.1, -0.004, 0.08), (1.3, 0.018, 0.05), (1.5, 0.045, 0.02)), ((1.5, 0.0, 0.04), (1.6, 0.02, 0.01), (1.9, 0.03, -0.01)))]), '#5a5a63', 'couro', lambda p, g='k' + side: auto_weights(sk, p, g))

# ================================================================ o CASACO aberto até o quadril: dobras desenhadas, a barra do lado queimado desfiada
vao = lambda z: lk(z, [(-0.14, 0.72), (0.0, 0.6), (0.2, 0.5), (0.36, 0.48), (0.5, 0.58), (0.6, 0.8)])
fim = lambda a: -0.115 + 0.018 * math.cos(a) + (0.03 * smoothstep(0.3, 1.3, a) * smoothstep(3.0, 2.0, a))
PC = [(0.595, 0.1, 0.085), (0.56, 0.142, 0.106), (0.52, 0.176, 0.122), (0.44, 0.196, 0.142), (0.34, 0.194, 0.148), (0.2, 0.187, 0.146), (0.08, 0.192, 0.152), (0.0, 0.2, 0.16), (-0.13, 0.208, 0.17)]
grade = C.solta('coat', CASACO, PC, fim=fim, vao=vao, dobra=0.007, nd=8, rasga=0.012, dente=0.09, thick=0.011, n=120, m=34, wf=C.WC, seed=4)
J = C.part('coat')
C.pregas(J, [([(0.75, 0.3), (1.1, 0.24), (1.6, 0.25)], 0.013, 0.013), ([(-0.72, 0.27), (-1.15, 0.2), (-1.65, 0.22)], 0.013, 0.013), ([(1.65, 0.15), (1.2, 0.1), (0.72, 0.125)], 0.013, 0.013), ([(-1.65, 0.12), (-1.2, 0.065), (-0.75, 0.09)], 0.013, 0.013),
             ([(1.75, 0.45), (2.2, 0.36), (2.7, 0.37)], 0.014, 0.013), ([(-1.75, 0.43), (-2.2, 0.33), (-2.8, 0.34)], 0.014, 0.013), ([(1.7, 0.28), (2.3, 0.2), (3.0, 0.215)], 0.015, 0.014), ([(-1.7, 0.24), (-2.4, 0.15), (-3.1, 0.17)], 0.015, 0.014),
             ([(1.7, 0.08), (2.4, 0.02), (3.1, 0.045)], 0.014, 0.012), ([(-1.7, 0.04), (-2.3, -0.02), (-2.9, 0.0)], 0.014, 0.012), ([(1.6, 0.02), (1.15, -0.03), (0.85, -0.02)], 0.012, 0.01)], CASACO, forte=1.5)
for v, c in zip(J.data.vertices, J.data.color_attributes['Col'].data):  # o forro no escuro
    if v.normal.x * v.co.x + v.normal.y * v.co.y < 0:
        c.color = [*lin(FORRO), 1]
bpy.context.view_layer.update()
TJ = arvores(J)
R_J = lambda a, z, o=0.0: C.sup(TJ, a, z, o)
barra = grade[-1]
C.franja('barraF', [p + (p - P(0, 0, 0)).to_2d().to_3d().normalized() * 0.002 * H for p in barra[8:62]], (0.012, 0.042), CASACO, wf=C.WS, passo=0.0125, larg=0.0075, seed=12)
C.franja('barraG', [p for p in barra[62:]], (0.006, 0.018), CASACO_D, wf=C.WS, passo=0.02, larg=0.006, seed=15)
C.corta(C.shirt, lambda c: 0.0 < (c.z - hz) / H < 0.48 and abs(math.atan2(c.x, -c.y)) > vao((c.z - hz) / H) + 0.4)
C.corta(C.quadril, lambda c: (c.z - hz) / H > -0.06 and abs(math.atan2(c.x, -c.y)) > 1.05)
ZS = [-0.105 + 0.6 * i / 20 for i in range(21)]
for q in (1, -1):
    C.carcela(f'carcela{q}', TJ, vao, q, ZS, 0.13, '#85828a', CASACO_D, botoes=(0.3, 0.215, 0.13, 0.045, -0.04), metal=ACO)
    # o friso roxo: sai do ombro, desce pela lateral do peito e corre até a carcela por cima do bolso
    fr = [Vector((q * a, z, 0)) for a, z in ((1.45, 0.52), (1.42, 0.45), (1.32, 0.385), (1.0, 0.362), (vao(0.36) + 0.15, 0.366))]
    C.vc(f'friso{q}', rod([R_J(v.x, v.y, 0.0025) for v in [catmull(fr, i / 22) for i in range(23)]], 0.0046 * H, 5), ROXO, 'pano', C.WC)
    a0, a1 = (0.72, 1.24) if q > 0 else (-1.24, -0.72)
    C.chapa(f'bolso{q}', TJ, a0, a1, 0.348, 0.232, '#97958b', off=0.004, fio=CASACO_D, gordo=0.011, mat='pano')
    C.chapa(f'aba{q}', TJ, a0 - 0.025, a1 + 0.025, 0.356, 0.316, CASACO, off=0.0135, fio=CASACO_D, bico=0.022, gordo=0.004, mat='pano')
    C.vc(f'abaB{q}', C.botao([R_J((a0 + a1) / 2, 0.309, 0.0195)], 0.0078), ACO, 'metal', C.WC)
    # o bolso de baixo, enviesado, com a vista e a boca aberta
    b0, b1 = (0.92, 1.42) if q > 0 else (-1.42, -0.92)
    C.chapa(f'bolsoB{q}', TJ, b0, b1, 0.075, -0.045, '#97958b', off=0.004, fio=CASACO_D, gordo=0.008, torto=-q * 0.03, mat='pano')
    C.chapa(f'vista{q}', TJ, b0 - 0.02, b1 + 0.02, 0.085, 0.056, CASACO, off=0.012, fio=CASACO_D, torto=-q * 0.034, mat='pano', nv=2)
    C.vc(f'vistaB{q}', C.botao([R_J((b0 + b1) / 2, 0.066, 0.0185)], 0.007), ACO, 'metal', C.WC)
    C.vc(f'lado{q}', rod([R_J(q * a, z, 0.0012) for a, z in ((1.7, 0.42), (1.68, 0.3), (1.66, 0.15), (1.66, 0.0), (1.68, -0.1))], 0.0034 * H, 4), CASACO_D, 'pano', C.WC)
C.vc('pala', merge(rod([R_J(1.75 + (TAU - 3.5) * q / 30, 0.375, 0.0015) for q in range(31)], 0.0036 * H, 4), rod([R_J(math.pi, z, 0.0015) for z in (0.36, 0.2, 0.05, -0.09)], 0.0034 * H, 4)), CASACO_D, 'pano', C.WC)


def furo(nome, T, a, z, r, wf, eixo=None, esc=1 / 0.18):  # buraco queimado: a borda marrom que levanta e o fundo escuro
    s = [R_(0.7, 1.25) for _ in range(12)]
    disco = lambda k, o_: [C.sup(T, a + math.sin(q / 12 * TAU) * r * k * s[q % 12] * esc, z + math.cos(q / 12 * TAU) * r * k * s[q % 12] * 1.2, o_, eixo) for q in range(13)]
    C.vc(nome + 'a', shell_grid([disco(1.4, 0.0005), disco(1.12, 0.005), disco(0.92, 0.003)], 0.002 * H), '#4d3527', 'pano', wf, var=0.25)
    C.vc(nome + 'b', shell_grid([disco(0.98, 0.0025), disco(0.5, 0.0015), disco(0.02, 0.0015)], 0.002 * H), '#121114', 'pano', wf)


for i, (a, z, r) in enumerate(((1.2, 0.185, 0.013), (1.55, 0.03, 0.019), (2.15, 0.28, 0.018), (2.6, 0.1, 0.022), (-1.6, 0.16, 0.012), (-2.5, -0.02, 0.015))):
    furo(f'furo{i}', TJ, a, z, r, C.WC)

# ================================================================ OMBROS: as cavas desfiadas das duas mangas
for side, ate in (('L', 0.15), ('R', 0.225)):
    s = 1 if side == 'L' else -1
    o = C.manga(side, CASACO, ate=ate, r=(0.0705, 0.0735, 0.0735, 0.073), dobras=0.4, target=1500, ombro=0.026, junta=0.04)
    e_ = (sk['s' + side].x, sk['s' + side].y)
    C.pregas(o, [([(s * 0.2, zb(side, 0.04)), (s * 1.0, zb(side, 0.09)), (s * 1.9, zb(side, 0.05))], 0.011, 0.01), ([(s * 2.0, zb(side, 0.09)), (s * 2.9, zb(side, 0.13)), (s * 3.9, zb(side, 0.08))], 0.011, 0.01)], CASACO, eixo=e_, forte=1.4)
    an = [C.braco_t(side, ate + 0.006) + D(q / 26 * TAU) * (0.0735 + 0.0015 * math.sin(q * 3.1)) * H + UP * H * 0.009 * math.sin(q / 26 * TAU * 2 + s) for q in range(27)]
    C.vc('cava' + side, rod(an, 0.0085 * H, 6, caps=False), CASACO_D, 'pano', arma(side), var=0.2)
    C.franja('cavaF' + side, an, (0.014, 0.046) if side == 'L' else (0.01, 0.03), CASACO, wf=arma(side), passo=0.0125, larg=0.0085, sobe=0.006, seed=21 + s, fora=0.012)

# ================================================================ braço ESQUERDO: a pele queimada e o mangote preto comprido de boca roxa, sem dedos
bL = C.part('armL')
bL.data.materials.clear(); bL.data.materials.append(m['queima'])
C.corta(bL, lambda c: c.z > C.braco_t('L', 0.06).z or c.z < C.braco_t('L', 0.46).z)
o = C.manga('L', MALHA_L, ate=0.985, r=(0.0605, 0.0605, 0.0545, 0.0445), dobras=0.35, de=0.36, nome='mangote', target=2600)
eL, s_ = (sk['eL'].x, sk['eL'].y), 1
C.pregas(o, [([(0.2, zb('L', 0.44)), (1.0, zb('L', 0.475)), (2.0, zb('L', 0.455))], 0.0095, 0.011), ([(2.0, zb('L', 0.48)), (3.0, zb('L', 0.5)), (4.0, zb('L', 0.47))], 0.0095, 0.012), ([(-0.8, zb('L', 0.52)), (0.3, zb('L', 0.545)), (1.3, zb('L', 0.52))], 0.0095, 0.011),
             ([(1.2, zb('L', 0.57)), (2.3, zb('L', 0.6)), (3.4, zb('L', 0.57))], 0.0095, 0.01), ([(-1.0, zb('L', 0.7)), (0.1, zb('L', 0.735)), (1.2, zb('L', 0.71))], 0.009, 0.008), ([(1.5, zb('L', 0.8)), (2.6, zb('L', 0.83)), (3.6, zb('L', 0.8))], 0.009, 0.008)], MALHA_L, eixo=eL, forte=1.4)
C.dobra('L', 0.335, 0.375, 0.0645, ROXO, ROXO_D, grossa=0.007, nome='boca', onda=0.003)
C.pinta(C.part('handL'), lambda p, z=sk['handL'].z: lin(MALHA_L) if (p.z - z) / H > -0.062 else lin(PELE), 1.0)
C.vc('punhoL', merge(*[rod([sk['handL'] + UP * (0.012 - 0.013 * i) * H + D(q / 18 * TAU) * 0.043 * H for q in range(19)], 0.0062 * H, 5, caps=False) for i in range(2)]), '#3a3a42', 'pano', arma('L'))

# ================================================================ braço DIREITO: enfaixado do ombro à mão
C.corta(C.part('armR'), lambda c: c.z > sk['handR'].z + 0.03 * H)
C.faixas('fxBraco', 'R', 0.2, 0.965, 17, [(0.18, 0.0585), (0.35, 0.0575), (0.5, 0.054), (0.62, 0.0515), (0.8, 0.0465), (1.0, 0.0405)], FAIXA, FAIXA_D, seed=33, incl=0.013)
cf, cp = lin(FAIXA), lin(PELE)
C.pinta(C.part('handR'), lambda p, z=sk['handR'].z: cf if (p.z - z) / H > -0.05 else cp, 1.0)
TH, hR = arvores(C.part('handR')), sk['handR']
C.vc('fxMao', merge(*[rod([C.sup(TH, q / 20 * TAU, (hR.z - hz) / H - 0.01 - 0.017 * i + 0.007 * math.sin(q / 20 * TAU + i * 2), 0.0015, (hR.x, hR.y), 0.1) for q in range(21)], 0.0098 * H, 6, caps=False, flat=(outward((hR.x, hR.y)), 0.35)) for i in range(3)]), FAIXA, 'pano', arma('R'), var=0.12)
for i, (t, a, L) in enumerate(((0.36, -2.0, 0.085), (0.4, -2.4, 0.06))):  # as pontas soltas perto do cotovelo
    q0 = C.braco_t('R', t) + D(a) * 0.056 * H
    C.vc(f'fxPonta{i}', rod([catmull([q0, q0 + D(a) * 0.022 * H - UP * L * 0.3 * H, q0 + D(a - 0.4) * 0.026 * H - UP * L * 0.7 * H, q0 + D(a) * 0.036 * H - UP * L * H], k / 9) for k in range(10)], [0.012 * H] * 9 + [0.008 * H], 6, flat=(outward((C.braco_t('R', t).x, C.braco_t('R', t).y)), 0.22)), FAIXA, 'pano', arma('R'), var=0.12)

# ================================================================ o CAPUZ caído que vira lapela
TO = arvores(J, C.shirt, C.part('mangaL'), C.part('mangaR'))
C.capuz(CASACO, CASACO_D, arvores(J), a0=0.5, alto=0.655, frente=0.385, saco=0.4, forro=FORRO)

# ================================================================ MOCHILA preta, alças roxas largas; a alça marrom com a Polaroid
TM = arvores(J, C.part('capuz'))
C.mochila('mochila', '#212026', '#18171b', z=0.24, w=0.25, h=0.31, d=0.12, debrum='#0f0e12', alca='#212026', objs=TM)
C.tira_peca('mochilaA1', 'mochilaA-1')
for q in (1, -1):  # a alça roxa por cima da lapela, do ombro até debaixo do braço
    pts = [C.sup(TM, q * a, z, 0.008) for a, z in ((1.12, 0.5), (1.13, 0.44), (1.17, 0.37), (1.25, 0.3), (1.36, 0.22), (1.55, 0.15))]
    C.vc(f'alca{q}', rod([catmull(pts, i / 16) for i in range(17)], 0.0225 * H, 6, flat=(outward((0, 0)), 0.2)), ROXO, 'pano', C.WC, var=0.08, forte=0.8)
    C.vc(f'alcaF{q}', merge(*[rod([catmull(pts, i / 16) + Vector((-v.y, v.x, 0)).normalized() * e * 0.019 * H + v.normalized() * 0.005 * H for i, v in [(i, (lambda w: Vector((w.x, w.y, 0)))(catmull(pts, i / 16))) for i in range(17)]], 0.0026 * H, 4) for e in (1, -1)]), ROXO_D, 'pano', C.WC)
TA = arvores(J, C.shirt, C.part('capuz'), *[C.part(f'{k}{q}') for k in ('bolso', 'aba', 'bolsoB', 'vista', 'alca', 'carcela') for q in (1, -1)])
cam_az = ((0.78, 0.56), (0.62, 0.5), (0.42, 0.42), (0.15, 0.335), (-0.15, 0.27), (-0.5, 0.2), (-0.85, 0.12), (-1.15, 0.03))
C.vc('tiracolo', rod([C.sup(TA, v.x, v.y, 0.006) for v in [catmull([Vector((a, z, 0)) for a, z in cam_az], i / 40) for i in range(41)]], 0.0135 * H, 6, flat=(outward((0, 0)), 0.3)), COURO, 'couro', C.WC, forte=0.8)
cd = C.sup(TA, -1.22, -0.03, 0.036)
cam = lambda part: gira(part, -1.22, cd)
C.vc('polaroid', cam(C.bloco(0.118, 0.066, 0.09)), '#a8a496', 'couro', C.WS, var=0.05, sub=1)
C.vc('polaroidF', merge(cam(box((0, -0.035 * H, -0.032 * H), (0.1 * H, 0.012 * H, 0.014 * H), bevel=0.002)), cam(box((0.034 * H, -0.034 * H, 0.03 * H), (0.026 * H, 0.012 * H, 0.016 * H), bevel=0.002))), '#1d1c20', 'couro', C.WS)
C.vc('polaroidA', cam(box((0, -0.0345 * H, -0.017 * H), (0.112 * H, 0.004 * H, 0.008 * H))), '#a9822a', 'couro', C.WS)
an = lambda r, y: [Vector((-0.012 * H + math.cos(q / 18 * TAU) * r * H, y * H, 0.012 * H + math.sin(q / 18 * TAU) * r * H)) for q in range(19)]
C.vc('polaroidL', cam(shell_grid([an(0.03, -0.03), an(0.03, -0.052), an(0.022, -0.056), an(0.019, -0.046), an(0.001, -0.044)], 0.003 * H)), '#17181d', 'metal', C.WS)

# ================================================================ CABELO: alto, bagunçado, varrido para a direita; a franja no olho direito; a falha da queimadura
CAB, CAB_L, CAB_D = '#1b1b20', '#3d3d47', '#0a0a0c'
C.hair_tools((26, 64))
low = lambda a: lk(a, [(-180, -36), (-130, -28), (-108, -10), (-88, 4), (-66, 6), (-50, 24), (-30, 42), (0, 50), (18, 54), (34, 58), (52, 52), (70, 38), (84, 22), (98, 12), (112, -6), (130, -26), (180, -36)])
C.calota(low, CAB, 0.02)
M, L_ = [], []
def ad(l, i=0, cada=4):
    (L_ if i % cada == 1 else M).append(l)
for k in range(13):  # a camada de baixo da direita e de trás: desce rente e vira a ponta para fora
    a = -66 - (180 - 66 + 180 - 118) * k / 12
    a = a + 360 if a < -180 else a
    e1 = lk(abs(a), [(60, 2), (90, -6), (130, -30), (180, -38)])
    ad(C.tufo([(a * 0.6 if a < 0 else a, 52, 0.02), (a, 32, 0.034), (a + R_(-4, 4), (32 + e1) / 2, 0.034), (a + R_(-7, 7), e1 + 6, 0.028), (a + R_(-12, 12), e1 - 6, 0.04)], 0.022 * R_(0.9, 1.1), tip=0.03), k)
for k in range(15):  # a camada do meio, em leque a partir da risca, com as pontas saltando
    a = -52 - (180 - 52 + 180 - 104) * k / 14
    a = a + 360 if a < -180 else a
    g = R_(-10, 10)
    ad(C.tufo([(20 if a < 60 else 40, 66, 0.024), (a * 0.72 if a < 0 else a, 58, 0.052), (a + g * 0.4, 38, 0.06), (a + g, 20, 0.056), (a + g * 1.5, 8 + R_(-6, 6), 0.078)], 0.0235 * R_(0.85, 1.12), tip=0.025), k + 1)
for i, (a, e0, a1, e1, o1, r) in enumerate(((14, 60, -38, 60, 0.115, 0.022), (24, 62, -70, 62, 0.112, 0.022), (34, 62, -110, 66, 0.108, 0.022), (44, 60, 160, 66, 0.1, 0.021), (52, 56, 128, 58, 0.09, 0.02), (6, 58, -24, 48, 0.12, 0.0205), (30, 66, -84, 44, 0.118, 0.021), (40, 66, -140, 48, 0.105, 0.021), (48, 62, 172, 44, 0.095, 0.021), (20, 64, -54, 40, 0.12, 0.021))):  # o alto: ondas grossas para a direita e para trás, pontas no ar
    am = (a + a1) / 2 if abs(a - a1) < 180 else (a + a1 + 360) / 2
    ad(C.tufo([(a, e0, 0.02), (a, e0 + 6, 0.062), (am, max(e0, e1) + 12, 0.092), (a1, e1 + 8, 0.098), (a1 + R_(-8, 8), e1 - 6, o1)], r, tip=0.03, m=16), i)
for i, (a1, e1, r, vol) in enumerate(((14, 26, 0.0125, 0.0), (4, 8, 0.0165, 0.004), (-7, -8, 0.0185, 0.008), (-17, -24, 0.0195, 0.01), (-28, -36, 0.02, 0.008), (-39, -30, 0.02, 0.004), (-50, -18, 0.0195, 0.0), (-61, -6, 0.019, -0.002))):  # a franja, do alto até o nariz, por cima do olho direito
    ad(C.tufo([(24 - 1.5 * i, 63, 0.024), (17 - 5.5 * i, 58, 0.066 + vol), (a1 * 0.75 + 5, 42, 0.066 + vol), (a1 * 0.95, e1 * 0.5 + 16, 0.052 + vol), (a1, e1, 0.03 + vol)], r, tip=0.025, m=17), i + 2)
for p in (((30, 62, 0.022), (42, 58, 0.044), (56, 44, 0.04), (66, 30, 0.026)), ((36, 62, 0.022), (54, 56, 0.046), (72, 42, 0.04), (84, 26, 0.028)), ((44, 60, 0.024), (68, 52, 0.046), (88, 36, 0.038), (100, 18, 0.03)), ((26, 62, 0.022), (32, 56, 0.04), (42, 44, 0.032), (48, 34, 0.018)), ((90, 30, 0.02), (102, 14, 0.026), (112, -4, 0.024), (116, -20, 0.02))):  # o lado queimado: ralo e curto, sem cobrir a testa
    ad(C.tufo(p, 0.0165, tip=0.03, m=12), len(M))
C.cabelo(M, CAB, raiz=CAB_D, forte=1.15)
C.cabelo(L_, CAB_L, nome='cabeloL', raiz=CAB, forte=0.9)

# ================================================================ ARGOLA na orelha direita e o CIGARRO (prop_: o jogo sabe esconder)
ear = C.part('ear-1')
ec = ear.matrix_world @ (sum((v.co for v in ear.data.vertices), Vector()) / len(ear.data.vertices))
lobo = ec + Vector((-0.012 * H, -0.004 * H, -0.03 * H))
C.vc('argola', rod([lobo + Vector((0, math.sin(a) * 0.011 * H, -math.cos(a) * 0.011 * H + 0.01 * H)) for a in [i / 12 * TAU for i in range(13)]], 0.0028 * H, 4, caps=False), ACO, 'metal', region='head')
bo = Vector((-0.04 * H, hc.y - 0.15 * H, hc.z - 0.075 * H))
b.add('prop_cigarette', tube([(bo.x, bo.y, bo.z, 0.007, 0.007), (bo.x - 0.05, bo.y - 0.035, bo.z - 0.012, 0.007, 0.007)], 6), m['papel'], region='head', subdiv=0)
b.add('prop_cigaretteEmber', ellipsoid((bo.x - 0.052, bo.y - 0.037, bo.z - 0.013), (0.008, 0.008, 0.008), 6, 4), m['brasa'], region='head', subdiv=0)
C.fim(OUT, {'shirt': 2600, 'coat': 7000, 'capuz': 3200, 'hair_cap': 2200, 'golaAlta': 2200, 'fxBraco': 4200})
