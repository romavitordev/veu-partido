"""
O HOTELEIRO (Luzidio de Santo Berço, o dono do Hotel) — public/models/hoteleiro.glb
NPC da vila: atrás do balcão do Hotel (pve/hotel.js). ~42 anos, simpático, distraído e bagunceiro.
Pelas artes da wiki (a miniatura de O Segredo na Floresta e a HQ Parte 2):
  · pele cinza, orelhas pontudas, olhos todo pretos; uma listra curva sai de cada sobrancelha testa acima e uma faixa
    horizontal passa embaixo dos olhos, de bochecha a bochecha, por cima do nariz (textura face_hoteleiro);
  · cabelo BRANCO comprido e liso até o ombro, a franja no meio da testa; cavanhaque branco;
  · colete verde-sálvia sem manga, ACABANDO NO CINTO, por cima da camisa branca de manga bufante; lenço escuro no pescoço;
  · bandoleira marrom com a bolsinha de botão do lado esquerdo do peito; cinto com bolsas e a cabaça laranja;
  · braçadeiras de couro no antebraço inteiro; calça marrom fofa até a canela, faixa clara enrolada e bota baixa;
  · corpo magro, ombro estreito; orelhas LONGAS e abertas (HQ).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from corpo_lib import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'hoteleiro.glb'
random.seed(106)
PELE, CAMISA, VERDE, VERDE_D, COURO, COURO_D, CALCA, BRANCO = '#8b9190', '#e4ddcb', '#8fa27e', '#5f7053', '#7a4d2c', '#4a2d1a', '#66482f', '#dedbcf'
C = Corpo('hoteleiro', (1.0, 1.0, 1.01), PELE, CAMISA,
          [(-0.06, 0.158, 0.118), (0.03, 0.15, 0.114), (0.13, 0.15, 0.113), (0.27, 0.168, 0.124), (0.39, 0.186, 0.132), (0.47, 0.182, 0.124), (0.555, 0.132, 0.1), (0.6, 0.086, 0.08), (0.625, 0.074, 0.07)])
b, sk, H, hz, hc, m, P = C.b, C.sk, C.H, C.hz, Vector(C.hc), C.m, C.P
C.pinta(C.shirt, CAMISA, 1.3)
C.calca(CALCA, r=(0.1, 0.1, 0.09, 0.076), barra=0.42, dobras=1.35, embola=1.6)
C.calcado(COURO, '#241811', cano=0.075, r_cano=0.05, boca=COURO_D, larg=1.0)
for side in ('L', 'R'):  # a faixa clara enrolada na canela, entre a calça e a bota
    for i, t in enumerate((0.735, 0.765, 0.795, 0.825, 0.855, 0.885)):
        C.anel_osso(f'faixa{i}' + side, side, t, 0.05 - 0.001 * i, 0.0185, '#cfc8b4' if i % 2 else '#ddd6c4', 'leg', 'pano', 0.5, 0.012 * (1 if i % 2 else -1))

# ================================================================ a camisa de manga bufante, presa na munhequeira
for side in ('L', 'R'):
    C.manga(side, CAMISA, ate=0.6, r=(0.064, 0.07, 0.072, 0.066), dobras=2.0, junta=0.036)
    C.anel_osso('punhoC' + side, side, 0.615, 0.056, 0.019, '#f0eadb', mat='pano', fl=0.7, incl=0.008)  # a barra dobrada, logo abaixo do cotovelo
    e, h = sk['e' + side], sk['hand' + side]
    C.corta(C.part('arm' + side), lambda c, z=e.lerp(h, 0.93).z: c.z > z)  # a pele some dentro da braçadeira
    C.corta(C.part('leg' + side), lambda c: True)  # e a canela, dentro da faixa
    wr = lambda p, g='arm' + side: auto_weights(sk, p, g)
    b.add('munheca' + side, tube([(q.x, q.y, q.z, r * H, r * H) for q, r in ((e.lerp(h, 0.2), 0.05), (e.lerp(h, 0.45), 0.051), (e.lerp(h, 0.75), 0.046), (e.lerp(h, 0.98), 0.043))][::-1], 20), m['couro'], region='body', subdiv=0, weight_fn=wr)
    C.pinta(C.part('munheca' + side), COURO, 1.1, 0.16)
    for t, r in ((0.7, 0.0525), (0.82, 0.0495), (0.95, 0.0455)):
        C.anel_osso(f'tiraM{t}' + side, side, t, r, 0.0075, COURO_D)

# ================================================================ o COLETE verde: do ombro até logo abaixo do cinto
T0 = arvores(C.shirt)
C.solta('tunica', VERDE, [(0.575, 0.128, 0.104), (0.53, 0.17, 0.12), (0.45, 0.19, 0.134), (0.36, 0.188, 0.138), (0.2, 0.166, 0.13), (0.06, 0.176, 0.136), (0.0, 0.196, 0.148), (-0.06, 0.208, 0.158)],
        fim=lambda a: -0.045 - 0.006 * math.cos(2 * a), dobra=0.006, nd=9, thick=0.011, wf=C.WS, barra=(-0.02, -0.06, VERDE_D))
TT = arvores(C.part('tunica'))
C.cinto('cinto', 0.035, 0.042, COURO, objs=TT, off=0.006)
C.cinto('cinto2', -0.012, 0.022, COURO_D, objs=TT, off=0.008, incl=0.022)
TC = arvores(C.part('tunica'), C.part('cinto'))
C.vc('fivela', gira(C.bloco(0.05, 0.016, 0.042), 0, C.sup(TC, 0, 0.035, 0.008)), '#b8a070', 'metal', C.WT)
C.vc('gola', rod([Vector((math.sin(a) * 0.098 * H, -math.cos(a) * 0.09 * H + 0.004 * H, hz + (0.585 - 0.03 * max(0, math.cos(a))) * H)) for a in [i / 30 * TAU for i in range(31)]], 0.014 * H, 7, caps=False), VERDE_D, 'pano', C.WC)
C.vc('costura', rod([C.sup(TT, 0.02 * math.sin(i), 0.53 - 0.48 * i / 12, 0.002) for i in range(13)], 0.0042 * H, 5), VERDE_D, 'pano', C.WC)
# o LENÇO escuro, enrolado no pescoço, com as duas pontas
C.vc('lenco', merge(*[rod([Vector((math.sin(a) * (0.082 + 0.006 * k) * H, (-math.cos(a) * (0.078 + 0.006 * k) + 0.002) * H, hz + (0.618 + dz - 0.022 * max(0, math.cos(a + ph))) * H)) for a in [i / 26 * TAU for i in range(27)]], 0.0165 * H, 7, caps=False) for k, dz, ph in ((0, 0.018, 0.4), (1, 0.0, -0.3))]), '#2f3436', 'pano', C.WC, forte=1.1)
C.vc('lencoP', merge(*[rod([C.sup(TT, q * 0.1, 0.585, 0.018), C.sup(TT, q * 0.17, 0.53, 0.016), C.sup(TT, q * 0.2, 0.45 - 0.02 * q, 0.01)], [0.017 * H, 0.024 * H, 0.012 * H], 6, flat=(lambda p: Vector((p.x, p.y, 0)), 0.35)) for q in (1, -1)]), '#2f3436', 'pano', C.WC)

# ================================================================ a BANDOLEIRA com a bolsinha no peito esquerdo; o cinto cheio
pts = [C.sup(TC, a, z, 0.011) for a, z in ((-0.95, 0.53), (-0.55, 0.45), (-0.12, 0.35), (0.35, 0.24), (0.85, 0.14), (1.4, 0.075))]
C.fita('bandF', pts, 0.021, COURO)
C.fita('bandT', [P(-0.13, 0.0, 0.595), C.sup(TC, -2.3, 0.53, 0.011), C.sup(TC, math.pi, 0.36, 0.011), C.sup(TC, 2.4, 0.2, 0.011), C.sup(TC, 1.5, 0.07, 0.011)], 0.021, COURO)
C.fita('bandO', [C.sup(TC, -0.95, 0.53, 0.011), P(-0.145, -0.05, 0.585), P(-0.13, 0.0, 0.602), C.sup(TC, -2.3, 0.53, 0.011)], 0.021, COURO, n=16)
C.bolsa('peito', 0.55, C.sup(TC, 0.55, 0.405, 0.004), 0.078, 0.082, 0.036, COURO, COURO_D, None, wf=C.WC)
C.bolsa('cintoE', 1.35, C.sup(TC, 1.35, -0.03, 0.004), 0.09, 0.105, 0.05, COURO, COURO_D, None)
C.bolsa('cintoE2', 0.72, C.sup(TC, 0.72, -0.012, 0.004), 0.06, 0.07, 0.036, '#8a6a3e', COURO_D, None)
g0 = C.sup(TC, -1.15, -0.05, 0.05)  # a CABAÇA laranja, com a rolha, amarrada no cinto
C.vc('cabaca', ellipsoid(tuple(g0 - UP * 0.03 * H), (0.05 * H, 0.046 * H, 0.052 * H), 16, 12), '#cf7a2c', 'couro', C.WT, forte=0.3)
C.vc('cabacaT', merge(ellipsoid(tuple(g0 + UP * 0.034 * H), (0.028 * H, 0.027 * H, 0.03 * H), 12, 9), rod([g0 + UP * 0.05 * H, g0 + UP * 0.085 * H], [0.015 * H, 0.012 * H], 8)), '#d98a3a', 'couro', C.WT, forte=0.3)
C.vc('cabacaC', merge(rod([g0 + D(a) * 0.027 * H + UP * 0.012 * H for a in [i / 14 * TAU for i in range(15)]], 0.006 * H, 5), rod([g0 + UP * 0.012 * H, C.sup(TC, -1.15, 0.035, 0.012)], 0.006 * H, 5)), COURO_D, 'couro', C.WT)
# o MOLHO DE CHAVES do hotel (PROPOSTA: ele cuida das portas)
k0 = C.sup(TC, -0.62, 0.0, 0.018)
argola = [k0 + Vector((math.cos(a) * 0.024 * H, 0, math.sin(a) * 0.024 * H - 0.03 * H)) for a in [i / 14 * TAU for i in range(15)]]
chaves = []
for i, dx in enumerate((-0.016, 0.0, 0.017)):
    t = k0 + Vector((dx * H, -0.004 * H * i, -0.052 * H))
    f = t + Vector((dx * 0.8 * H, 0, -0.062 * H))
    chaves += [rod([t, f], 0.0045 * H, 5), box(tuple(f + Vector((0.008 * H, 0, 0.006 * H))), (0.018 * H, 0.005 * H, 0.012 * H))]
C.vc('chaves', merge(rod(argola, 0.004 * H, 5, caps=False), *chaves), '#c2a25a', 'metal', C.WT)

# ================================================================ ORELHAS pontudas
ears = []
for s in (1, -1):
    q = Vector(C.on(s * 86, 0, -0.004))
    d = Vector((s * 0.72, 0.3, 0.74)).normalized()  # a folha sai reta, para fora e para cima (curvada ela virava chifre)
    pts = [q + d * k * H + Vector((0, 0.012 * H * k * k * 60, 0)) for k in (-0.012, 0.03, 0.07, 0.115, 0.158)]
    ears.append(rod(pts, [0.02 * H, 0.032 * H, 0.03 * H, 0.017 * H, 0.0015 * H], 10, flat=(lambda p, s=s: Vector((s * 0.45, -1, 0.0)), 0.24)))
b.add('ears_pointy', merge(*ears), m['skin'], region='head', subdiv=0)

# ================================================================ CABELO branco, liso, até o ombro, a franja no meio da testa
C.hair_tools((180, 38))
low = lambda a: lk(abs((a + 180) % 360 - 180), [(0, 50), (18, 46), (40, 36), (62, 14), (78, 6), (96, 2), (120, -26), (180, -38)])
C.calota(low, '#cfd0cc', 0.026)
M = []
i = 0
for a in list(range(58, 181, 8)) + list(range(-180, -57, 8)):  # o comprido, na frente e atrás da orelha
    i += 1
    M.append(C.mecha(a, -0.235 - 0.035 * smoothstep(80, 150, abs(a)) + random.uniform(-0.03, 0.02), 0.026, onda=0.003, fase=i * 1.7, off=0.026, rx=0.146, ry=0.15, el=16, t0=0.25, da=random.uniform(-5, 5), tip=0.08))
for a in list(range(100, 181, 12)) + list(range(-176, -99, 12)):  # segunda camada, por cima
    i += 1
    M.append(C.mecha(a, -0.2 + random.uniform(-0.035, 0.03), 0.024, onda=0.003, fase=i * 2.3, off=0.042, rx=0.156, ry=0.166, el=34, t0=0.05, da=random.uniform(-6, 6), tip=0.06))
for q in (1, -1):  # do meio para os lados do rosto
    for a0, a1, zf, r in ((20, 50, -0.15 - 0.03 * q, 0.021), (32, 60, -0.225 - 0.03 * q, 0.0225), (46, 68, -0.245, 0.023)):
        d = C.dir(q * a1, 0)
        M.append(C.lock([C.from_part(q * a0, 40, 0.05, 0.03), C.on(q * a0, 58, 0.036), C.on(q * (a0 + a1) / 2, 34, 0.034), C.on(q * a1, 4, 0.022), hc + Vector((d.x * 0.142, d.y * 0.142, zf * 0.55)) * H, hc + Vector((d.x * 0.15, d.y * 0.15, zf)) * H], r, 6, 0.45, r0=0.5, tip=0.08))
for q in (1, -1):  # a RISCA no meio: duas cortinas que abrem num V e deixam as listras da testa à mostra
    for a1, e1, a2, r in ((13, 47, 40, 0.0165), (19, 42, 47, 0.018), (27, 38, 54, 0.019)):
        d = C.dir(q * (a2 + 8), 0)
        M.append(C.lock([C.from_part(q * 3, 58, 0.1, 0.028), C.on(q * a1 * 0.45, 66, 0.032), C.on(q * a1, e1, 0.026), C.on(q * (a1 + a2) / 2, 24, 0.022), C.on(q * a2, 2, 0.02), hc + Vector((d.x * 0.146, d.y * 0.146, -0.11)) * H], r, 6, 0.42, r0=0.7, tip=0.08))
C.cabelo(M, BRANCO, raiz='#b4b6b2', forte=1.2)
# sobrancelhas grossas e o CAVANHAQUE
sob = [rod([C.on(s * a, el, 0.003) for a, el in ((9, 18), (17, 22.5), (27, 22), (36, 15))], [0.0085 * H, 0.0105 * H, 0.009 * H, 0.003 * H], 6, flat=(C.fan, 0.45)) for s in (1, -1)]
C.vc('sobrancelhas', merge(*sob), BRANCO, 'pelo', region='head')
gt = []  # o cavanhaque é PEQUENO: um tufo que nasce no queixo e afina numa ponta
for a, dz, r in ((-9, 0.03, 0.0125), (9, 0.03, 0.0125), (-5, 0.043, 0.014), (5, 0.043, 0.014), (0, 0.054, 0.0155)):
    p0, p1 = C.on(a * 1.15, -36, 0.0), C.on(a * 0.95, -46, 0.011)
    gt.append(C.lock([p0, p1, Vector((p1.x * 0.45, p1.y + 0.004 * H, p1.z - dz * H))], r, 7, 0.75, r0=0.35, m=9, tip=0.05))
C.vc('cavanhaque', merge(*gt), BRANCO, 'pelo', region='head')
C.fim(OUT)
