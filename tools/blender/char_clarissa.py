"""
CLARISSA LEÃO, A ESPIÃ (Ordo Realitas, Desconjuração) — public/models/clarissa.glb
Arte do trio, miniatura e busto: loira de cabelo repicado até o queixo, repartido no meio, pontas viradas para fora e a mecha comprida
do lado esquerdo do rosto dela; macacão VERMELHO de gola alta com o zíper preto. O uniforme vem de espias_common.py.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from espias_common import *

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'clarissa.glb'
random.seed(31)
C = uniforme('clarissa', (0.9, 0.9, 0.945), '#e6bca4', '#9c1c30', '#ff4a3c')
H, hc, P = C.H, Vector(C.hc), C.P
R_ = random.uniform

# ================================================================ CABELO loiro repicado: risca no meio, pontas para fora
C.hair_tools((3, 64))
LOIRO, RAIZ, CLARO = '#bd9450', '#7a5a2c', '#cfae6a'
C.calota(lambda a: lk(abs(a), [(0, 50), (18, 46), (40, 28), (60, 10), (80, -2), (100, -12), (130, -26), (180, -34)]), '#9c7a3e', 0.034)


def repica(a, zf, r, sai, el=30, off=0.03, bojo=0.16, da=0.0, m=15):
    """da risca à ponta: assenta na cabeça, desce colada ao maxilar e abre aos poucos no último palmo (dobrar de uma vez vira agulha)"""
    d0, d1 = C.dir(a, 0), C.dir(a + da, 0)
    q = [C.from_part(a - da * 0.5, el, 0.12, off), C.from_part(a - da * 0.3, el, 0.55, off + 0.012 + R_(0, 0.008)), C.on(a, el - 4, off + 0.012 + R_(-0.004, 0.006)), C.on(a, 0, off + 0.004)]
    pe = lambda k, z, d=d0: Vector((hc.x + d.x * k * H, hc.y + d.y * (k + 0.004) * H, hc.z + z * H))
    q += [pe(bojo + 0.004 + off * 0.4, min(-0.03, zf + 0.085)), pe(bojo - 0.01 + off * 0.3 + sai * 0.3, zf + 0.035, d1), pe(bojo - 0.004 + off * 0.3 + sai, zf, d1)]
    return C.lock(q, r, 6, 0.5, r0=0.45, tip=0.05, m=m, full=0.7)


M, K, S = [], [], []
# três comprimentos, um por baixo do outro: a nuca, o maxilar e a camada de cima, que se espalha e não fecha numa linha
for a0, a1, passo, zf, dz, r, sai, off in ((62, 298, 9, -0.21, 0.022, 0.022, 0.016, 0.008), (58, 302, 8, -0.165, 0.03, 0.021, 0.024, 0.019), (60, 300, 8.5, -0.105, 0.05, 0.0195, 0.024, 0.03)):
    a = a0
    while a <= a1:
        q = a if a <= 180 else a - 360
        u = R_(0, 1)
        (K if u < 0.27 else S if u > 0.76 else M).append(repica(q, zf + R_(-dz, dz), r * R_(0.75, 1.3), sai * R_(0.3, 1.5), el=lk(abs(q), [(50, 34), (90, 26), (180, 22)]), off=off, da=R_(-11, 11)))
        a += passo * R_(0.8, 1.2)
# a frente: do lado direito dela, jogada para trás em onda; do esquerdo, a mecha comprida que cruza até a bochecha
for k in range(6):
    u = k / 5
    (S if k == 3 else M).append(C.lock([C.on(-1 - 4 * u, 62 - 3 * u, 0.028), C.on(-12 - 10 * u, 54 - 6 * u, 0.056), C.on(-30 - 14 * u, 36 - 8 * u, 0.052), C.on(-46 - 12 * u, 10 - 8 * u, 0.04), C.on(-54 - 10 * u, -22 - 6 * u, 0.044 + 0.02 * u)], 0.0255, 7, 0.4, r0=0.55, tip=0.04, m=14))
    (S if k == 2 else M).append(C.lock([C.on(4 + 3 * u, 62 - 3 * u, 0.028), C.on(13 + 9 * u, 52 - 5 * u, 0.054), C.on(27 + 14 * u, 30 - 6 * u, 0.05), C.on(40 + 14 * u, 2 - 6 * u, 0.036), C.on(47 + 14 * u, -26 - 6 * u, 0.034 + 0.024 * u), C.on(52 + 15 * u, -42 - 4 * u, 0.05 + 0.03 * u)], 0.0255, 7, 0.4, r0=0.55, tip=0.04, m=16))
for a, e, w in ((-24, 20, 0.0085), (-34, 14, 0.0095), (-17, 30, 0.0075)):  # os laços soltos que caem na testa, do lado direito
    M.append(C.lock([C.on(-3, 60, 0.05), C.on(a * 0.6, 50, 0.07), C.on(a, 36, 0.066), C.on(a - 9, e, 0.045), C.on(a - 4, e - 8, 0.03)], w, 6, 0.55, r0=0.6, tip=0.06, m=12))
for a0, a1, e1, w in ((6, 25, -14, 0.0115), (8, 34, -30, 0.014), (5, 18, 2, 0.0085)):  # a mecha da esquerda, por cima da sobrancelha e da bochecha
    K.append(C.lock([C.on(3, 62, 0.04), C.on(a0 + 5, 48, 0.062), C.on((a0 + a1) / 2 + 4, 24, 0.05), C.on(a1, (24 + e1) / 2, 0.036), C.on(a1 + 7, e1, 0.03), C.on(a1 + 14, e1 - 9, 0.04)], w, 6, 0.5, r0=0.6, tip=0.04, m=14))
C.cabelo(M, LOIRO, raiz=RAIZ)
C.cabelo(K, CLARO, nome='cabeloC', raiz='#94703a')
C.cabelo(S, '#9a7638', nome='cabeloS', raiz='#7a5a2c')
C.fim(OUT, {'colete': 2600})
