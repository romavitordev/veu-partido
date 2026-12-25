"""
AS ARANHAS da Floresta (O Segredo na Floresta, parte 1): a ARACNASITA, a adulta e a DESOVADA saem do mesmo molde, porque no
cânone as pequenas são cópias dela. Referências vistas na wiki (2026-12-24): a arte da Aracnasita no Livro de Regras, a miniatura
de Vendeta Oculta 2, a página da graphic novel Parte 1 (a Equipe E encontrando a Aracnasita), as miniaturas de O Segredo na
Floresta e a arte da Aranha Desovada.
  - as OITO PATAS são braços humanos compridos, cobertos de espirais entalhadas, com o cotovelo bem acima do corpo, e acabam em
    MÃOS de dedos longos com garras;
  - a cabeça pequena e baixa: o cacho de olhos vermelhos por cima e a boca aberta cheia de presas finas, pingando Lodo;
  - a BOLSA translúcida amarelada nas costas, logo atrás da cabeça (é onde a vítima fica); o abdômen enorme e erguido atrás
    dela, coberto de cerdas, com o SÍMBOLO vermelho aceso.
Escala: 1 = o corpo a ~1 m do chão (a adulta, do tamanho de uma pessoa). O jogo aumenta a Aracnasita e encolhe a Desovada.
Juntas: J_body › J_head › J_jaw; J_body › J_belly; J_body › J_sac; J_body › J_leg{L,R}{0..3} › J_knee{L,R}{0..3}.
PROPOSTA: as medidas; a adulta (a do tamanho de gente) sem bolsa e sem símbolo.
"""
import math
import random

import bpy
from mathutils import Vector, noise

from lib import reset, material, export_glb, hex_rgb
from npc_lib import rod, joint, add, finish, parts
from npc_fera_lib import clamp01, smooth, radii, claw, on_surface, drips
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, white_vcols

BODY_Y = 1.0


def espiral(p, s=6.0, volta=52.0):
    """as espirais entalhadas: em volta do centro de cada célula, o sulco abre girando"""
    q = Vector(p) * s
    d, c = noise.voronoi(q)
    v = (q - c[0]) / s
    return ridge(v.length * volta * 1.6 - math.atan2(v.y, v.x + v.z * 0.7) + 1.2, 2)


def aranha(nome, out, bolsa=False, simbolo=False, orc=1.0, fina=1.0, joelho=True, cerdas=40, cor=None, seed=5, res=0.011):
    random.seed(seed)
    reset()
    parts.clear()
    npc_sculpt_lib.BUDGET = orc
    P = {'skin': '#3b3f30', 'fold': '#8d9270', 'deep': '#14150f', 'belly': '#2a2c20', **(cor or {})}
    C = {k: Vector(hex_rgb(v)) for k, v in P.items()}
    M = {
        'skin': vcol_material(f'skin_{nome}', 0.5),
        'maw': material(f'maw_{nome}', '#1a0d10', 0.5),
        'tooth': material(f'tooth_{nome}', '#d9d0b0', 0.35),
        'claw': material(f'claw_{nome}', '#b9a878', 0.4),
        'hair': material(f'hair_{nome}', '#1c1d14', 0.7),
        'goo': material(f'goo_{nome}', '#0b0b0d', 0.12),
        'eye': material(f'glow_olho_{nome}', '#c01820', 0.2, emission='#ff2a2a', strength=2.2),
        'sig': material(f'glow_simbolo_{nome}', '#d8242a', 0.4, emission='#ff3030', strength=2.4),
        'sac': material(f'bolsa_{nome}', '#c9c56a', 0.08, alpha=0.42),
    }

    def relevo(p):
        return 0.012 * (espiral(p) - 0.3) + 0.005 * n3(p, 11)

    def pele(p, S):
        k = espiral(p)
        c = C['skin'].lerp(C['fold'], clamp01(k * 0.75 + n3(p, 5) * 0.25))
        return c.lerp(C['deep'], clamp01(0.55 - k * 1.1 + n3(p, 3) * 0.5))

    def gomo(p):  # os sulcos correm de trás para a frente, torcendo
        return math.atan2(p.x, p.y + 0.1) * 11 + n3(p, 2.4) * 6 + p.z * 7

    def casca(p):  # o abdômen: gomos compridos, sem espiral
        return 0.03 * (ridge(gomo(p), 2) - 0.4) + 0.012 * n3(p, 9)

    def casca_cor(p, S):
        k = ridge(gomo(p), 2)
        c = C['belly'].lerp(C['fold'], clamp01(k * 0.62 + n3(p, 7) * 0.3 - 0.05)).lerp(C['deep'], clamp01(0.35 - k * 0.6 - p.y * 0.9))
        if simbolo:  # a pele acesa em volta do símbolo
            d = (p - c0).normalized().dot(Vector((0, 0.86, 0.5)).normalized())
            c = c.lerp(Vector(hex_rgb('#6a1512')), clamp01((d - 0.8) * 4.5) * 0.75)
        return c

    c0 = Vector((0, 0.26, -0.3))  # o meio do abdômen (na junta dele)
    body = joint('J_body', (0, BODY_Y, 0))

    # ---------------- o TRONCO (onde nascem as patas)
    T_ = Sculpt(f'tronco_{nome}')
    T_.ell((0, 0, 0.0), (0.27 * fina, 0.17, 0.36))
    T_.ell((0, 0.0, 0.26), (0.19 * fina, 0.14, 0.18))
    T_.ell((0, 0.07, -0.34), (0.13 * fina, 0.12, 0.16))
    for i in range(4):
        for s in (1, -1):
            T_.ell((s * 0.2 * fina, 0.03, 0.25 - i * 0.17), (0.11, 0.1, 0.09))  # os ombros das oito patas
    T_.build(body, M['skin'], 2600, res=res, smooth=3, disp=relevo, color=pele)

    # ---------------- a CABEÇA: baixa, com a boca aberta para a frente
    head = joint('J_head', (0, -0.05, 0.36), body)
    H = Sculpt(f'cabeca_{nome}')
    H.ell((0, 0.05, 0.08), (0.17, 0.13, 0.18))
    H.ell((0, 0.085, 0.2), (0.12, 0.08, 0.1))
    for s in (1, -1):
        H.ell((s * 0.115, -0.01, 0.14), (0.06, 0.09, 0.09))
        H.chain([(s * 0.12, -0.03, 0.14), (s * 0.14, -0.05, 0.26), (s * 0.1, -0.12, 0.33)], [0.055, 0.045, 0.02])  # as quelíceras
    H.ell((0, -0.075, 0.24), (0.1, 0.095, 0.13), neg=True)
    H.build(head, M['skin'], 1900, res=res * 0.75, smooth=2, disp=lambda p: relevo(p) * 0.55, color=pele)
    add(head, 'garganta', rod([(0, -0.035, 0.12), (0, -0.05, 0.215)], [0.05, 0.085], seg=12), M['maw'])
    for k in range(13):  # as presas de cima: compridas, tortas, de tamanhos bem diferentes
        a = (k / 12 - 0.5) * 2.7 + random.uniform(-0.05, 0.05)
        b = Vector((math.sin(a) * 0.108, 0.012 + math.cos(a) * 0.012, 0.17 + math.cos(a) * 0.09 - 0.02 * (k % 2)))
        L = (0.17 if k % 3 == 0 else 0.11 if k % 3 == 1 else 0.075) * (0.75 + 0.35 * math.cos(a)) + random.uniform(-0.01, 0.015)
        claw(head, f'presa{k}', [b, b + Vector((random.uniform(-0.008, 0.008), -L * 0.5, 0.022)), b + Vector((-math.sin(a) * 0.03 + random.uniform(-0.012, 0.012), -L, 0.002))], 0.0088 + L * 0.02, M['tooth'], n=5, seg=5)
    for s in (1, -1):
        claw(head, f'quelicera{s}', [(s * 0.1, -0.11, 0.33), (s * 0.075, -0.19, 0.345), (s * 0.03, -0.245, 0.31)], 0.026, M['claw'], n=6)
    olhos = [(0.035, 0.15, 0.275, 0.021), (0.098, 0.135, 0.24, 0.017), (0.06, 0.185, 0.235, 0.015), (0.13, 0.095, 0.215, 0.012), (0.022, 0.2, 0.2, 0.01)]
    from npc_lib import blob
    for k, (x, y, z, r) in enumerate(olhos):
        for s in (1, -1):
            add(head, f'olho{k}{s}', blob((s * x, y, z), (r, r, r), seg=8, rings=6), M['eye'])
    if cerdas:
        for k in range(8):
            a = random.uniform(-1.2, 1.2)
            b = Vector((math.sin(a) * 0.14, 0.13, 0.02 + random.uniform(-0.05, 0.05)))
            claw(head, f'cerda_c{k}', [b, b + Vector((math.sin(a) * 0.04, 0.07, -0.03)), b + Vector((math.sin(a) * 0.07, 0.12, -0.09))], 0.007, M['hair'], n=4, seg=4)
        drips(head, [(0.03, -0.12, 0.27), (-0.05, -0.1, 0.25), (0.0, -0.13, 0.29)], M['goo'], lo=0.05, hi=0.16, r=0.009)
    jaw = joint('J_jaw', (0, -0.115, 0.08), head)
    J_ = Sculpt(f'queixo_{nome}')
    J_.chain([(0, 0, 0), (0, -0.04, 0.1), (0, -0.04, 0.17)], [0.075, 0.062, 0.035])
    J_.build(jaw, M['skin'], 420, res=res * 0.8, smooth=2, disp=lambda p: relevo(p) * 0.4, color=pele)
    for k in range(9):
        a = (k / 8 - 0.5) * 2.4
        b = Vector((math.sin(a) * 0.066, -0.012, 0.1 + math.cos(a) * 0.08))
        L = 0.105 if k % 2 else 0.06
        claw(jaw, f'dente{k}', [b, b + Vector((0, L * 0.5, 0.018)), b + Vector((-math.sin(a) * 0.01, L, 0.004))], 0.0095, M['tooth'], n=4, seg=5)

    # ---------------- o ABDÔMEN enorme, erguido atrás
    belly = joint('J_belly', (0, 0.1, -0.42), body)
    B = Sculpt(f'abdomen_{nome}')
    B.ell((0, 0.04, -0.02), (0.16, 0.16, 0.18))
    B.ell(tuple(c0), (0.44 * fina, 0.42, 0.5))
    B.ell(tuple(c0 + Vector((0, 0.1, -0.16))), (0.36 * fina, 0.34, 0.36))
    B.ell(tuple(c0 + Vector((0, -0.1, -0.44))), (0.15, 0.15, 0.18))
    ob = B.build(belly, M['skin'], 5200, res=res * 1.1, smooth=3, disp=casca, color=casca_cor)
    for k in range(3):  # as fiandeiras
        a = (k - 1) * 0.6
        claw(belly, f'fiandeira{k}', [c0 + Vector((math.sin(a) * 0.05, -0.16, -0.54)), c0 + Vector((math.sin(a) * 0.08, -0.22, -0.61)), c0 + Vector((math.sin(a) * 0.07, -0.29, -0.63))], 0.028, M['claw'], n=5)
    k = 0
    while k < cerdas:  # as cerdas: em pé, viradas para trás
        d = Vector((random.uniform(-1, 1), random.uniform(-0.25, 1), random.uniform(-1, 0.55)))
        if d.length < 0.3 or (simbolo and d.normalized().dot(Vector((0, 0.86, 0.5))) > 0.82):
            continue
        d.normalize()
        s0 = Vector(on_surface(ob, [c0 + Vector((d.x * 0.5, d.y * 0.5, d.z * 0.56))], -0.01)[0])
        L = random.uniform(0.12, 0.34)
        claw(belly, f'cerda{k}', [s0, s0 + d * L * 0.5 + Vector((0, 0.01, 0)), s0 + d * L * 0.95 + Vector((random.uniform(-0.03, 0.03), 0.02, -L * 0.5))], 0.017, M['hair'], n=5, seg=5)
        k += 1
    if simbolo:  # o SÍMBOLO: dois anéis, a espiral quebrada por dentro e as marcas entre os anéis, colado no alto do abdômen
        ax = Vector((0, 0.86, 0.5)).normalized()
        sd = Vector((1, 0, 0))
        up = ax.cross(sd).normalized()
        cc = c0 + ax * 0.42

        def linha(nm, pts, r):
            Q = on_surface(ob, [cc + sd * x + up * y for x, y in pts], 0.012)
            add(belly, nm, rod(Q, [r] * len(Q), seg=5), M['sig'])
        for rr, w in ((0.215, 0.0085), (0.168, 0.006)):
            linha(f'anel{rr}', [(math.cos(a / 30 * math.tau) * rr, math.sin(a / 30 * math.tau) * rr) for a in range(31)], w)
        for q in range(5):
            a0 = q / 5 * math.tau
            linha(f'giro{q}', [(math.cos(a0 + t * 0.27) * (0.165 - t * 0.0125), math.sin(a0 + t * 0.27) * (0.165 - t * 0.0125)) for t in range(11)], 0.006)
        linha('miolo', [(math.cos(t * 0.7) * (0.012 + t * 0.0045), math.sin(t * 0.7) * (0.012 + t * 0.0045)) for t in range(13)], 0.0055)
        for q in range(12):
            a = q / 12 * math.tau
            linha(f'marca{q}', [(math.cos(a) * 0.178, math.sin(a) * 0.178), (math.cos(a + 0.09) * 0.192, math.sin(a + 0.09) * 0.192), (math.cos(a) * 0.206, math.sin(a) * 0.206)], 0.0045)

    # ---------------- a BOLSA translúcida, nas costas, logo atrás da cabeça (o jogo põe a vítima dentro)
    if bolsa:
        sac = joint('J_sac', (0, 0.25, 0.1), body)
        add(sac, 'bolsa', blob((0, 0, 0), (0.25, 0.29, 0.33), seg=26, rings=18), M['sac'])
        gola = Sculpt(f'gola_{nome}')  # a carne que segura a bolsa por baixo, em gomos
        for q in range(18):
            a = q / 18 * math.tau
            gola.ell((math.cos(a) * 0.225, -0.16 + 0.03 * math.sin(q * 2.1), math.sin(a) * 0.3), (0.062, 0.075 + 0.03 * (q % 3), 0.062))
        gola.build(sac, M['skin'], 1300, res=res, smooth=3, disp=lambda p: relevo(p) * 0.6, color=pele)
        for q in range(7):  # os fios que sobem pela bolsa
            a = q / 7 * math.tau + 0.3
            R = [(math.cos(a) * 0.255 * math.cos(t), 0.3 * math.sin(t), math.sin(a) * 0.335 * math.cos(t)) for t in (-0.35, 0.0, 0.35, 0.7 + 0.2 * (q % 3))]
            add(sac, f'fio{q}', rod(smooth(R, 9), radii([0.017, 0.011, 0.003], 9), seg=5), M['goo'])

    # ---------------- as OITO PATAS: braços com o cotovelo alto e a mão aberta no chão
    AZ = [0.42, 1.12, 1.98, 2.68]  # o rumo de cada par (0 = para a frente)
    ALC = [1.42, 1.3, 1.3, 1.5]
    for i in range(4):
        for s, L in ((1, 'L'), (-1, 'R')):
            az = AZ[i] + (0.05 if s < 0 else 0)
            d = Vector((math.sin(az) * s, 0, math.cos(az)))
            hip_p = Vector((s * 0.2 * fina, 0.03, 0.25 - i * 0.17))
            hip = joint(f'J_leg{L}{i}', tuple(hip_p), body)
            alto = 0.5 + 0.07 * (i % 2)
            kn = d * (ALC[i] * 0.42) + Vector((0, alto, 0))
            f = fina
            U = Sculpt(f'braco{L}{i}_{nome}')
            U.chain([(0, 0, 0), tuple(kn * 0.3 + Vector((0, 0.05, 0))), tuple(kn * 0.68 + Vector((0, 0.06, 0))), tuple(kn)], [0.085 * f, 0.092 * f, 0.074 * f, 0.07 * f], step=0.4)
            U.build(hip, M['skin'], 820, res=res * 0.85, smooth=2, disp=relevo, color=pele)
            j2 = joint(f'J_knee{L}{i}', tuple(kn), hip) if joelho else hip
            o = Vector((0, 0, 0)) if joelho else kn
            chao = -(BODY_Y + hip_p.y + kn.y)
            pul = d * (ALC[i] * 0.53) + Vector((0, chao + 0.07, 0))
            F = Sculpt(f'antebraco{L}{i}_{nome}')
            F.chain([tuple(o), tuple(o + pul * 0.35 + d * 0.05), tuple(o + pul * 0.75 + d * 0.03), tuple(o + pul)], [0.07 * f, 0.074 * f, 0.05 * f, 0.036 * f], step=0.4)
            lado = Vector((d.z, 0, -d.x))
            palma = pul + d * 0.07 + Vector((0, -0.025, 0))
            F.ell(tuple(o + palma), (0.07 * f, 0.038, 0.07 * f))
            dedos = []
            for q in range(5):
                w = (q - 2) * 0.36
                dd = (d * math.cos(w) + lado * math.sin(w)).normalized()
                if q == 0:
                    dd = (d * 0.25 - lado).normalized()  # o polegar
                Lq = (0.15, 0.255, 0.285, 0.265, 0.21)[q]
                b = palma + dd * 0.035
                m1 = b + dd * Lq * 0.45 + Vector((0, 0.03, 0))
                e1 = b + dd * Lq + Vector((0, chao - palma.y + 0.012, 0))
                F.chain([tuple(o + b), tuple(o + m1), tuple(o + e1)], [0.021 * f, 0.019 * f, 0.012 * f], step=0.5)
                dedos.append((o + e1, dd, Lq))
            F.build(j2, M['skin'], 1150, res=res * 0.72, smooth=2, disp=lambda p: relevo(p) * 0.7, color=pele)
            for q, (e1, dd, Lq) in enumerate(dedos):
                claw(j2, f'garra{L}{i}{q}', [e1 - dd * 0.01, e1 + dd * 0.035 + Vector((0, 0.004, 0)), e1 + dd * 0.07 + Vector((0, -0.012, 0))], 0.0125, M['claw'], n=4, seg=5)
    white_vcols()
    finish()
    export_glb(out)
