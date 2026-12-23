"""
ZUMBI DE TINTA — O Segredo na Ilha (wiki "Zumbi de Tinta"). REFEITO em 2026-12-23 pelas miniaturas oficiais, em DUAS versões de
morador (PROPOSTA: gente comum da ilha com a roupa das miniaturas, não os personagens):
  camisa — o cabelo castanho desgrenhado caindo na cara, colete sobre a camisa cinza-azulada ensanguentada, gravata, as mangas
           e a barra da calça rasgadas em pontas, descalço, as mãos vermelhas de garras;
  regata — o corpo largo e curvado, a regata branca manchada, os braços grossos cobertos de VEIAS vermelhas em relevo e
           escurecendo até as garras, o cabelo preto curto, cinto, calça cinza e botas.
Nas duas: SEM ROSTO (o dono, 2026-11-19): um buraco de mordida em carne viva, sangrando, meio escondido pelo cabelo.

JUNTAS nas posições de sempre (src/combat/npcs.js → InkZombie): J_body, J_chest, J_neck, J_jaw, J_sh*/el*/hand*, J_hip*/knee*.
Modelado em pé, olhando para +z.
"""
import sys
import math
import random

from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import rod, joint, add, finish
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, b2g, white_vcols
from npc_fera_lib import pal, clamp01, smooth, radii, claw, drips
from npc_tinta_lib import juntar, veia, raio

HIP, UPL, FOREL, THL, SHL = 1.0, 0.34, 0.31, 0.5, 0.48


def build(kind):
    forte = kind == 'regata'
    random.seed(41 if forte else 7)
    reset()
    npc_sculpt_lib.BUDGET = 0.8
    M = {
        'skin': vcol_material(f'pele_zt_{kind}', 0.6),
        'pano': vcol_material(f'pano_zt_{kind}', 0.9),
        'h1': material(f'cabelo_a_{kind}', '#231d19' if forte else '#402b1b', 0.85),
        'h2': material(f'cabelo_b_{kind}', '#3a3129' if forte else '#644529', 0.85),
        'vein': material(f'vein_zt_{kind}', '#6e2c20', 0.45),
        'tooth': material(f'tooth_zt_{kind}', '#c9b48c', 0.4),
        'claw': material(f'claw_zt_{kind}', '#3a1a12', 0.4),
        'ink': material(f'ink_zt_{kind}', '#3a0d08', 0.2),
        'couro': material(f'couro_{kind}', '#33241a', 0.6),
        'metal': material(f'metal_{kind}', '#6e685c', 0.4),
        'gravata': material(f'gravata_{kind}', '#4a2018', 0.8),
    }
    C = pal(skin='#7c5a49' if forte else '#6a5042', skinD='#38231b', mao='#542017', maoD='#280c08', blood='#4e0f0b', bloodD='#230505',
            gore='#7a1c14', pano='#a39784' if forte else '#68727e', panoD='#5e5344' if forte else '#454d57', colete='#525e6b', coleteD='#333c46',
            calca='#5c5e64' if forte else '#4a4a50', calcaD='#383a3f' if forte else '#2c2c31', bota='#4a3a26', botaD='#241a10')
    W = 1.24 if forte else 1.0  # a largura do corpo

    def sangue(p, base, k=1.0):
        """o sangue ESCORRIDO em listras verticais, mais forte no peito e nos ombros (as miniaturas)"""
        a = ridge(math.atan2(p.x, p.z + 0.001) * 7 + n3(p, 4) * 1.5, 2) * clamp01(0.7 + n3(Vector((p.x, p.y * 0.35, p.z)), 6) * 1.6)
        return base.lerp(C['blood'].lerp(C['bloodD'], clamp01(n3(p, 9) + 0.2)), clamp01(a * 1.25 * k))

    def pele(p, k=0.0):
        """k 0..1 = da pele suja ao vermelho escuro das mãos"""
        a = C['skin'].lerp(C['skinD'], clamp01(0.25 + n3(p, 7) * 1.1))
        b = C['mao'].lerp(C['maoD'], clamp01(0.3 + n3(p, 11) * 1.2))
        return a.lerp(b, clamp01(k + n3(p, 9) * 0.35))

    def dobra(p):
        return 0.0045 * (ridge((p.y + p.x * 0.5) * 24 + n3(p, 5) * 2.4, 2) - 0.4)

    body = joint('J_body', (0, 0, 0))
    chest = joint('J_chest', (0, HIP, 0), body)

    # ================================================================ TRONCO
    S = Sculpt(f'torso_{kind}')
    S.chain([(0, -0.02, 0.0), (0, 0.16, 0.015), (0, 0.34, 0.035), (0, 0.5, 0.055)], [0.115 * W, 0.12 * W, 0.135 * W, 0.135 * W], 'pano', step=0.35)
    for s in (1, -1):
        S.ell((s * 0.075 * W, -0.01, 0), (0.09, 0.1, 0.1), 'pano')
        S.ell((s * 0.09 * W, 0.42, 0.075), (0.1 * W, 0.12, 0.085), 'pano')  # peito
        S.ell((s * 0.12 * W, 0.44, -0.02), (0.1 * W, 0.15, 0.08), 'pano')  # as costas largas
        S.chain([(s * 0.06, 0.64, 0.09), (s * 0.19 * (1.08 if forte else 1), 0.585, 0.09)], [0.062, 0.078 if not forte else 0.09], 'skin' if forte else 'pano', step=0.4)  # trapézio
    S.ell((0, 0.6, 0.1), (0.1, 0.07, 0.09), 'skin' if forte else 'pano')

    def tronco_c(p, sc):
        f = sc.field(p)
        if forte:
            alca = abs(abs(p.x) - 0.105) < 0.032 and p.y > 0.5
            decote = p.y > 0.52 + (p.x * 2.4) ** 2 * 0.5 - (0.05 if p.z > 0.1 else 0) and not alca
            if (decote or abs(p.x) > 0.2) and p.y > 0.42:
                return sangue(p, pele(p, 0.05), 0.55)
            c = C['pano'].lerp(C['panoD'], clamp01(0.1 + n3(p, 4) * 0.9 - dobra(p) * 60))
            return sangue(p, c, 1.0)
        v = p.z > 0.03 and abs(p.x) < (p.y - 0.36) * 0.42  # o V do colete: a camisa por baixo
        c = C['pano'].lerp(C['panoD'], clamp01(0.2 + n3(p, 4))) if v or p.y < -0.04 else C['colete'].lerp(C['coleteD'], clamp01(0.3 + n3(p, 4) - dobra(p) * 50))
        return sangue(p, c, 0.95 if p.y > 0.2 else 0.5)

    tr = S.build(chest, M['pano'], 2600, res=0.0085, smooth=3, disp=dobra, color=tronco_c)

    def trapos(jnt, name, n, r, y, zc, L, c, bias=0.0):
        """a barra RASGADA: pontas chatas de pano em volta, com a cor do pano"""
        mm = material(f'trapo_{kind}_{name}', c, 0.9)
        for i in range(n):
            a = i / n * math.tau + random.uniform(-0.15, 0.15)
            d = Vector((math.sin(a), 0, math.cos(a)))
            b = Vector((0, y, zc)) + Vector((d.x * r[0], 0, d.z * r[1]))
            ln = random.uniform(*L)
            w = math.tau * max(r) / n * 0.62
            add(jnt, f'{name}{i}', rod([tuple(b + Vector((0, 0.025, 0))), tuple(b + d * 0.008 - Vector((0, ln * 0.5, 0))), tuple(b + d * (0.014 + bias) - Vector((0, ln, 0)))], [w, w * 0.8, 0.001], seg=5, flat=0.3), mm)

    if forte:
        add(chest, 'cinto', rod([(math.sin(a) * 0.158, -0.03, math.cos(a) * 0.128) for a in [k / 16 * math.tau for k in range(17)]], 0.02, seg=6), M['couro'])
        add(chest, 'fivela', rod([(-0.028, -0.03, 0.15), (0.028, -0.03, 0.15)], 0.022, seg=4), M['metal'])
        for s in (1, -1):
            for k in range(2):
                veia(chest, f'veia{s}{k}', tr, [(s * (0.12 + k * 0.06), 0.62 - k * 0.03, 0.2), (s * (0.15 + k * 0.04), 0.55, 0.2), (s * (0.1 + k * 0.05), 0.48, 0.2)], 0.007, M['vein'], 9, 0.012, lado=False)
    else:
        trapos(chest, 'fralda', 13, (0.128, 0.112), -0.08, 0.0, (0.07, 0.17), '#525e6b')
        gp = raio(tr, [(0, 0.55, 1), (0.004, 0.47, 1), (-0.004, 0.38, 1)], (0, 0, -1), 0.012)
        add(chest, 'no', rod([gp[0], tuple(Vector(gp[0]) - Vector((0, 0.035, 0)))], [0.024, 0.016], seg=6), M['gravata'])
        add(chest, 'gravata', rod([tuple(Vector(gp[0]) - Vector((0, 0.03, -0.002))), gp[1], gp[2]], [0.015, 0.027, 0.018], seg=6, flat=0.35), M['gravata'])
        for s in (1, -1):  # o colarinho
            add(chest, f'gola{s}', rod(raio(tr, [(s * 0.075, 0.63, 1), (s * 0.045, 0.57, 1), (s * 0.055, 0.52, 1)], (0, 0, -1), 0.012), [0.016, 0.026, 0.004], seg=5, flat=0.35), material(f'gola_{kind}', '#66707a', 0.9))
    drips(chest, [(0.09, 0.3, 0.16), (-0.06, 0.24, 0.15), (0.02, 0.4, 0.19), (-0.12, 0.38, 0.14)], M['ink'], 0.06, 0.16, 0.008)

    # ================================================================ CABEÇA: sem rosto, o cabelo pendendo na frente
    neck = joint('J_neck', (0, 0.67, 0.2), chest)
    HO = Vector((0, 0.1, 0.085))  # o centro do buraco da mordida
    H = Sculpt(f'cabeca_{kind}')
    H.chain([(0, -0.07, -0.05), (0, 0.02, -0.01), (0, 0.06, 0.0)], [0.075 if forte else 0.06, 0.062 if forte else 0.052, 0.06], step=0.4)
    H.ell((0, 0.19, 0.0), (0.103, 0.12, 0.118))
    H.ell((0, 0.1, 0.045), (0.082, 0.09, 0.075))
    H.ell((0, 0.03, 0.065), (0.055, 0.035, 0.05))  # o queixo que sobrou
    for s in (1, -1):
        H.ell((s * 0.098, 0.13, 0.0), (0.016, 0.036, 0.026))  # a orelha
    H.ell(HO, (0.056, 0.07, 0.055), neg=True)
    for k in range(8):  # as marcas dos dentes na borda
        a = k / 8 * math.tau
        H.ell(HO + Vector((math.cos(a) * 0.058, math.sin(a) * 0.072, 0.02)), (0.016, 0.016, 0.03), neg=True)

    def cara_c(p, _):
        d = Vector(((p.x - HO.x) / 0.062, (p.y - HO.y) / 0.078, (p.z - HO.z) / 0.075)).length
        if p.z > 0.02 and d < 1.6:
            fibra = ridge(math.atan2(p.x - HO.x, p.y - HO.y) * 9 + n3(p, 12), 2)
            g = C['bloodD'].lerp(C['gore'], clamp01(fibra * 0.9 + (p.z - 0.07) * 9))
            return g.lerp(pele(p, 0.2), clamp01((d - 1.15) * 2.6))
        return pele(p, clamp01(0.5 - p.y * 2.5) * 0.6)

    hd = H.build(neck, M['skin'], 1700, res=0.006, smooth=2, color=cara_c)
    for k in range(9):  # os cacos de dente e os fios de carne atravessando o buraco
        a = -2.5 + k * 0.62
        b = HO + Vector((math.sin(a) * 0.045, -math.cos(a) * 0.056, -0.005))
        claw(neck, f'dente{k}', [b, b + Vector((-math.sin(a) * 0.012, math.cos(a) * 0.016, 0.012)), b + Vector((-math.sin(a) * 0.02, math.cos(a) * 0.028, 0.008))], 0.007, M['tooth'], n=4, seg=5)
    for k in range(4):
        x = -0.036 + k * 0.024
        add(neck, f'fibra{k}', rod([(x, 0.165, 0.09), (x * 0.7, 0.1, 0.072 + 0.01 * (k % 2)), (x * 1.1, 0.038, 0.09)], [0.007, 0.0035, 0.007], seg=5), M['vein'])
    for s in (1, -1):  # as veias saindo da ferida
        for k in range(3):
            veia(neck, f'veia{s}{k}', hd, [(s * 0.066, 0.13 - k * 0.045, 0.09), (s * 0.12, 0.13 - k * 0.055, 0.05), (s * 0.12, 0.11 - k * 0.06, -0.02)], 0.0055, M['vein'], 8, 0.01, lado=False)
    drips(neck, [(0.02, 0.035, 0.12), (-0.03, 0.045, 0.115), (0.0, 0.03, 0.12), (0.04, 0.05, 0.1)], M['ink'], 0.07, 0.17, 0.008)

    # o CABELO: a base justa e as mechas chatas nascendo do redemoinho, em camadas, caindo para onde a cabeça pende
    Hc = Sculpt(f'cabelo_{kind}')
    Hc.ell((0, 0.21, -0.012), (0.113, 0.118, 0.125))
    Hc.ell((0, 0.13, -0.055), (0.1, 0.1, 0.085))
    Hc.ell((0, 0.07, 0.11), (0.14, 0.13, 0.115), neg=True)
    hb = Hc.build(neck, M['h1'], 700, res=0.008, smooth=2)
    CR = Vector((0, 0.3, -0.045))
    camadas = ((5, 0.06, 0.06), (14, 0.35, 0.065), (22, 0.7, 0.07), (30, 1.1, 0.075), (32, 1.5, 0.075)) if forte else ((6, 0.06, 0.1), (13, 0.35, 0.13), (20, 0.75, 0.15), (26, 1.15, 0.16), (28, 1.55, 0.16))
    for li, (n, el, ln0) in enumerate(camadas):
        for i in range(n):
            a = i / n * math.tau + li * 0.4 + random.uniform(-0.12, 0.12)
            front = math.cos(a)
            if el > 1.4 and front > 0.72 and forte:
                continue  # a testa da versão de cabelo curto fica à mostra
            d = Vector((math.sin(a) * math.sin(el), math.cos(el), math.cos(a) * math.sin(el)))
            b = Vector(raio(hb, [Vector((0, 0.19, -0.015)) + d * 0.5], tuple(-d), -0.006)[0])
            out = Vector((math.sin(a), 0, math.cos(a)))
            ln = ln0 * random.uniform(0.75, 1.2) * (1.0 if forte else (1.25 if front > 0.3 else 0.9))
            dn = (d * 0.12 + out * (0.8 - el * 0.45) + Vector((math.cos(a), 0, -math.sin(a))) * 0.3 * math.sin(i * 2.3 + li) - Vector((0, 0.35 + el * 0.55, 0))).normalized()
            if not forte and front > 0.3:
                dn = (dn + Vector((0, 0.1, 0.5))).normalized()  # a franja pende PARA A FRENTE (a cabeça baixa a vira para o chão)
            jit = Vector((random.uniform(-0.3, 0.3), random.uniform(-0.15, 0.15), random.uniform(-0.3, 0.3)))
            P = [b, b + d * 0.022 + dn * ln * 0.45, b + d * (0.03 if forte else 0.022) + (dn + jit * 0.5) * ln]
            r = 0.019 if forte else 0.025
            add(neck, f'mecha{li}_{i}', rod(smooth(P, 4), [r * 0.8, r, r * 0.65, 0.001], seg=4, flat=0.5), M['h1' if random.random() < 0.55 else 'h2'])

    jaw = joint('J_jaw', (0, 0.05, 0.05), neck)  # o maxilar arrancado, pendurado (o jogo o mexe)
    J = Sculpt(f'mandibula_{kind}')
    J.chain([(-0.05, 0.005, 0.0), (-0.036, -0.022, 0.05), (0, -0.032, 0.07), (0.036, -0.022, 0.05), (0.05, 0.005, 0.0)], 0.02, step=0.5)
    J.build(jaw, M['skin'], 350, res=0.006, smooth=2, color=lambda p, _: C['gore'].lerp(C['bloodD'], clamp01(n3(p, 14) + 0.3)))
    for k in range(6):
        a = (k - 2.5) * 0.42
        b = Vector((math.sin(a) * 0.043, -0.02, 0.012 + math.cos(a) * 0.052))
        claw(jaw, f'dente{k}', [b, b + Vector((0, 0.014, 0.002)), b + Vector((0, 0.025, 0))], 0.007, M['tooth'], n=3, seg=5)
    drips(jaw, [(0.01, -0.03, 0.07), (-0.02, -0.03, 0.06)], M['ink'], 0.05, 0.12, 0.007)

    # ================================================================ BRAÇOS: escurecendo em vermelho até as garras
    for s, nm in ((1, 'L'), (-1, 'R')):
        sh = joint(f'J_sh{nm}', (s * 0.21, 0.58, 0.11), chest)
        k = 1.42 if forte else 1.0
        U = Sculpt(f'braco{nm}_{kind}')
        U.ell((s * 0.012, -0.01, 0), (0.07 * k, 0.075 * k, 0.072 * k))
        U.chain([(0, -0.05, 0), (s * 0.004, -0.17, 0.006), (0, -UPL, 0)], [0.056 * k, 0.056 * k, 0.044 * k], step=0.4)
        if forte:
            up = U.build(sh, M['skin'], 700, res=0.0085, smooth=2, disp=lambda p: 0.003 * n3(p, 14), color=lambda p, _: sangue(p, pele(p, -p.y * 0.9), 0.5))
        else:
            up = U.build(sh, M['pano'], 700, res=0.0075, smooth=2, disp=dobra, color=lambda p, _: sangue(p, C['pano'].lerp(C['panoD'], clamp01(0.2 + n3(p, 5) - dobra(p) * 60)), 0.55 if p.y > -0.12 else 0.25))
        el = joint(f'J_el{nm}', (0, -UPL, 0), sh)
        F = Sculpt(f'antebraco{nm}_{kind}')
        F.chain([(0, 0.015, 0), (0, -0.1, 0.006), (0, -FOREL + 0.01, 0)], [0.046 * k, 0.05 * k, 0.03 * (1.25 if forte else 1)], step=0.4)
        fo = F.build(el, M['skin'], 600, res=0.007, smooth=2, disp=lambda p: 0.0025 * n3(p, 16), color=lambda p, _: pele(p, (0.35 if forte else 0.5) - p.y * 1.9))
        if forte:
            for j in range(3):
                a = j * 2.0 + 0.3
                veia(sh, f'veia{j}', up, [(math.sin(a + t) * 0.12, y, math.cos(a + t) * 0.12) for t, y in ((0, 0.0), (0.5, -0.12), (-0.3, -0.22), (0.2, -0.33))], 0.009, M['vein'], 12, 0.014, lado=False)
        else:  # a manga acaba RASGADA no meio do antebraço
            Mg = Sculpt(f'manga{nm}_{kind}')
            L = 0.17 if s > 0 else 0.1
            Mg.chain([(0, 0.02, 0), (0, -L, 0.004)], [0.058, 0.054], step=0.4)
            Mg.build(el, M['pano'], 380, res=0.008, smooth=2, disp=dobra, color=lambda p, _: sangue(p, C['pano'].lerp(C['panoD'], clamp01(0.25 + n3(p, 5) - dobra(p) * 60)), 0.35))
            trapos(el, 'manga', 9, (0.05, 0.05), -L - 0.02, 0.004, (0.04, 0.1), '#5e6873', 0.012)
        for j in range(4 if forte else 2):
            a = j * 1.6 + 0.8
            y0 = 0.0 if forte else -0.18
            veia(el, f'veia{j}', fo, [(math.sin(a + t) * 0.1, y0 + (-FOREL - y0) * y, math.cos(a + t) * 0.1) for t, y in ((0, 0), (0.6, 0.35), (-0.2, 0.65), (0.3, 1))], 0.0085 if forte else 0.006, M['vein'], 11, 0.012, lado=False)
        hand = joint(f'J_hand{nm}', (0, -FOREL, 0), el)
        q = 1.25 if forte else 1.08
        G = Sculpt(f'mao{nm}_{kind}')
        G.chain([(0, 0.01, 0), (0, -0.03 * q, 0.004)], [0.03 * q, 0.034 * q], step=0.5)
        G.ell((0, -0.055 * q, 0.008), (0.05 * q, 0.05 * q, 0.026 * q))
        dedos = []
        for i in range(4):
            x = (i - 1.5) * 0.026 * q
            sp = (i - 1.5) * 0.02 * q
            ln = (0.9, 1.05, 1.0, 0.82)[i]
            P = [(x, -0.085 * q, 0.01), (x + sp, -(0.085 + 0.05 * ln) * q, 0.03 * q), (x + sp * 1.5, -(0.085 + 0.088 * ln) * q, 0.022 * q), (x + sp * 1.7, -(0.085 + 0.112 * ln) * q, 0.004)]
            dedos.append((P, 0.0145 * q))
        dedos.append(([(-s * 0.035 * q, -0.035 * q, 0.012), (-s * 0.07 * q, -0.07 * q, 0.035 * q), (-s * 0.074 * q, -0.115 * q, 0.045 * q), (-s * 0.062 * q, -0.14 * q, 0.04 * q)], 0.016 * q))
        for P, r in dedos:
            G.chain(P, [r, r * 1.05, r * 0.9, r * 0.8], step=0.55)
        G.build(hand, M['skin'], 750, res=0.0058, smooth=2, color=lambda p, _: pele(p, 0.95))
        for i, (P, r) in enumerate(dedos):  # as unhas viradas GARRAS, continuando o dedo
            a, b = Vector(P[-2]), Vector(P[-1])
            d = (b - a).normalized()
            claw(hand, f'claw{i}', [b - d * 0.006, b + d * 0.026 * q, b + d * 0.05 * q - Vector((0, 0, 0.012))], r * 0.72, M['claw'], n=5, seg=5)
        drips(hand, [(0.02, -0.15 * q, 0.02), (-0.02, -0.14 * q, 0.02)], M['ink'], 0.05, 0.11, 0.006)

    # ================================================================ PERNAS
    calca = lambda p: sangue(p, C['calca'].lerp(C['calcaD'], clamp01(0.25 + n3(p, 5) - dobra(p) * 60)), 0.35)
    for s, nm in ((1, 'L'), (-1, 'R')):
        hip = joint(f'J_hip{nm}', (s * 0.11, 0, 0), chest)
        k = 1.15 if forte else 1.0
        T = Sculpt(f'coxa{nm}_{kind}')
        T.chain([(0, 0.02, 0), (0, -0.2, 0.012), (0, -THL + 0.01, 0.018)], [0.1 * k, 0.088 * k, 0.066 * k], step=0.4)
        T.build(hip, M['pano'], 700, res=0.0095, smooth=2, disp=dobra, color=lambda p, _: calca(p))
        knee = joint(f'J_knee{nm}', (0, -THL, 0.02), hip)
        Sh = Sculpt(f'canela{nm}_{kind}')
        if forte:  # a calça enfiada na bota
            Sh.chain([(0, 0.015, 0), (0, -0.16, -0.012)], [0.072, 0.074], step=0.4)
            Sh.build(knee, M['pano'], 450, res=0.009, smooth=2, disp=dobra, color=lambda p, _: calca(p))
            B = Sculpt(f'bota{nm}_{kind}')
            B.chain([(0, -0.19, -0.012), (0, -0.33, -0.006), (0, -SHL + 0.06, 0.0)], [0.066, 0.052, 0.052], step=0.4)
            B.chain([(0, -SHL + 0.042, -0.012), (0, -SHL + 0.04, 0.07), (0, -SHL + 0.032, 0.14)], [0.046, 0.047, 0.036], step=0.4)
            B.build(knee, M['pano'], 700, res=0.0085, smooth=2, disp=lambda p: 0.003 * ridge(p.y * 40 + n3(p, 6) * 2, 2), color=lambda p, _: C['bota'].lerp(C['botaD'], clamp01(0.2 + n3(p, 7) + clamp01((-p.y - SHL + 0.04) * 60))))
            add(knee, 'cano', rod([(math.sin(a) * 0.068, -0.175, -0.012 + math.cos(a) * 0.068) for a in [i / 10 * math.tau for i in range(11)]], 0.013, seg=5), M['couro'])
        else:
            Lc = 0.3 if s > 0 else 0.35
            Sh.chain([(0, 0.015, 0), (0, -0.15, -0.012), (0, -Lc, -0.008)], [0.066, 0.064, 0.06], step=0.4)
            Sh.build(knee, M['pano'], 500, res=0.009, smooth=2, disp=dobra, color=lambda p, _: calca(p))
            trapos(knee, 'barra', 11, (0.058, 0.058), -Lc - 0.02, -0.006, (0.04, 0.11), '#434348', 0.01)
            Pe = Sculpt(f'pe{nm}_{kind}')
            Pe.chain([(0, -Lc + 0.02, -0.006), (0, -SHL + 0.07, -0.004), (0, -SHL + 0.035, -0.015)], [0.04, 0.032, 0.034], step=0.45)
            Pe.chain([(0, -SHL + 0.045, 0.01), (0, -SHL + 0.028, 0.085)], [0.034, 0.028], step=0.4)
            for i in range(5):
                x = (i - 2) * 0.0175
                Pe.chain([(x * 0.8, -SHL + 0.024, 0.085), (x * 1.15, -SHL + 0.016, 0.128 - abs(i - (1 if s < 0 else 3)) * 0.007)], [0.017, 0.0135], step=0.5)
            Pe.build(knee, M['skin'], 650, res=0.0065, smooth=2, color=lambda p, _: pele(p, 0.45 - p.y * 0.5))
        drips(knee, [(0.03, -0.12, 0.05), (-0.03, -0.2, 0.05)], M['ink'], 0.05, 0.12, 0.007)

    juntar(kind)
    white_vcols()
    finish()
    export_glb(sys.argv[sys.argv.index('--') + 1])
