"""
ARARA DEVORADA e ARARA INFERNAL (Sobrevivendo ao Horror: Hexatombe, ep. 5 — o bestiário da Coroa de Espinhos; artes em
Referencias visuais/Personagens/sertao-hexatombe-bestiario/). REFEITAS em 2026-12-23 (dono: os mobs do Sertão são os
principais a melhorar): eram um papagaio com bracinhos. Como nas artes:
  - DEVORADA: um corpo de gente encurvado e emplumado; as ASAS são braços enormes em arco que terminam em MÃOS de garras, com
    três fileiras de penas bem separadas (vermelhas curtas, ocre no meio, roxo-escuras compridas); a cabeça baixa, de cara
    pálida enrugada e bico grande em gancho com a boca de dentes; dois braços compridos sem pele saindo do peito, com
    esporões de osso; pernas compridas de escama e a cauda de fitas arrastando;
  - INFERNAL: esfolada: os braços das asas são só músculo, com a mão no punho e as primárias muito compridas; as costelas à
    mostra, os braços do peito cruzados em X, uma BOCA REDONDA de dentes na barriga; e nos quadris um segundo par de
    asas, só os dedos de osso com teias.
Pose de modelagem: em pé, asas ABERTAS na horizontal com as penas para trás (quem bate e arma o arco é o jogo:
src/combat/sertaoBeasts.js, AraraBeast.pose). Juntas: body, torso, head, jaw, wingL/R + wingtipL/R, armL/R + forearmL/R,
legL/R + kneeL/R, tail; a infernal tem também batL/R.
"""
import sys
import math
import random

from mathutils import Vector

from lib import reset, material, export_glb
from npc_lib import rod, ribbon, joint, add, finish
import npc_sculpt_lib
from npc_sculpt_lib import Sculpt, vcol_material, ridge, n3, limb_fibers, white_vcols, b2g
from npc_fera_lib import pal, clamp01, smooth, radii, tube, claw, vein, drips

npc_sculpt_lib.BUDGET = 0.62  # vem em bando: malha mais leve

UP = Vector((0, 1, 0))


def build(kind):
    inf = kind == 'infernal'
    random.seed(41 if inf else 31)
    reset()
    M = {
        'body': vcol_material('plume_arara', 0.8),
        'raw': vcol_material('raw_arara', 0.45),
        'beakv': vcol_material('beakv_arara', 0.45),
        'red': material('feather_red_arara', '#6a1214' if inf else '#8a1a1c', 0.85),
        'red2': material('feather_red2_arara', '#4c0b0e' if inf else '#6a1014', 0.85),
        'band': material('feather_band_arara', '#6b3810' if inf else '#7d4a14', 0.8),
        'band2': material('feather_band2_arara', '#54290e' if inf else '#603610', 0.8),
        'blue': material('feather_blue_arara', '#1a1426', 0.8),
        'blue2': material('feather_blue2_arara', '#1d2138', 0.8),
        'tooth': material('tooth_arara', '#d9c594', 0.35),
        'maw': material('maw_arara', '#170305', 0.8),
        'claw': material('claw_arara', '#231615', 0.35),
        'bone': material('bone_arara', '#bb9560', 0.5),
        'web': material('membrane_teia_arara', '#7a2434', 0.5),
        'vein': material('vein_arara', '#6b2752', 0.5),
        'blood': material('goo_blood_arara', '#5e0810', 0.3),
    }
    C = pal(red='#6c1214' if inf else '#8c1c1c', tip='#98241f' if inf else '#b43a2c', dark='#2a0608', raw='#7c2230', rawD='#33070f', rawL='#b04c50',
            purple='#5e2350', face='#93806a', faceD='#46282a', scale='#4c3a38', scaleD='#251a1a', beak='#8d6f4c', beakD='#33221a', bone='#b98f58')

    def plume_k(p):
        """escamas de pena caindo para trás"""
        row = (p.y * 1.2 - p.z * 0.9) * 22 + n3(p, 5) * 0.8
        i = math.floor(row)
        f = row - i  # 0 na ponta da pena, 1 na raiz (coberta pela de cima)
        c = abs(math.sin(math.atan2(p.x, p.z + 0.02) * 9 + p.x * 30 + (i % 2) * math.pi / 2))
        return clamp01((1 - f) * 0.7 + c * 0.45 - (0.45 if f < 0.25 and c < 0.5 else 0))

    def plume(p):
        return 0.011 * (plume_k(p) - 0.4) + 0.006 * n3(p, 14)

    def plume_c(p):
        k = plume_k(p)
        return C['dark'].lerp(C['red'], clamp01(0.45 + k * 0.7)).lerp(C['tip'], clamp01(k - 0.55 + n3(p, 5) * 0.4))

    def raw_c(k, p):
        return C['rawD'].lerp(C['raw'], clamp01(k * 1.4)).lerp(C['rawL'], clamp01(k - 0.6)).lerp(C['purple'], clamp01(n3(p, 5) * 1.5) * 0.5)

    def limb(jnt, name, P, rs, target, n=7, twist=2, amp=0.009):
        S = Sculpt(name)
        S.chain(P, rs, 'raw', step=0.45)
        f = limb_fibers(P[0], P[-1], n, twist, 1.0, 2)
        return S.build(jnt, M['raw'], target, res=0.009, smooth=2, disp=lambda p: amp * f(p) + 0.004 * n3(p, 15), color=lambda p, S_: raw_c(f(p) + 0.4, p))

    def scale_c(p):
        return C['scaleD'].lerp(C['scale'], ridge(p.y * 130 + n3(p, 9), 1))

    def feather(jnt, name, b, d, L, w, mat, nrm=(0, 1, 0), droop=0.06):
        """uma PENA: nasce estreita, alarga e termina em ponta; droop = quanto a ponta cai"""
        b, d = Vector(b), Vector(d).normalized()
        nn = Vector(nrm)
        pts = [tuple(b + d * L * t - nn * droop * L * t * t) for t in (0, 0.25, 0.6, 0.86, 1)]
        add(jnt, name, ribbon(pts, [w * 0.55, w, w, w * 0.62, w * 0.06], normal=tuple(nn)), mat)

    def plumage(jnt, obj, n, L, w, mats, ok, down=(0, -0.8, -0.6)):
        """penas soltas espetadas na superfície da peça, deitadas para trás e para baixo"""
        me = obj.data
        polys = [p for p in me.polygons if ok(b2g(p.center))]
        for i in range(n):
            f = random.choice(polys)
            c, nn = b2g(f.center), b2g(f.normal).normalized()
            d = Vector(down)
            d = (d - nn * d.dot(nn)).normalized() + nn * 0.3
            feather(jnt, f'pluma{i}', c - nn * 0.01, d, L * random.uniform(0.7, 1.25), w, mats[i % len(mats)], tuple(nn), 0.12)

    body = joint('J_body', (0, 0, 0))
    TY = 0.98
    torso = joint('J_torso', (0, TY, 0), body)

    # ================================================================ o TRONCO: gente encurvada, a corcova emplumada
    S = Sculpt('tronco_arara_' + kind)
    if inf:
        S.ell((0, -0.16, -0.04), (0.15, 0.13, 0.13), 'pl')
        S.chain([(0, -0.08, -0.04), (0, 0.06, -0.03), (0, 0.24, 0.0)], [0.14, 0.13, 0.17], 'raw')
        S.ell((0, 0.27, 0.02), (0.2, 0.18, 0.15), 'raw')
        S.chain([(0, 0.38, 0.0), (0, 0.5, 0.05)], [0.13, 0.1], 'pl')
        S.ell((0, 0.32, -0.12), (0.18, 0.14, 0.09), 'pl')
        S.ell((0, -0.02, 0.13), (0.1, 0.105, 0.07), 'raw', neg=True)  # a boca da barriga
        head_at = (0, 0.56, 0.1)
        shoulder = (0.2, 0.36, -0.03)
        chest_at = (0.14, 0.26, 0.12)
    else:
        S.ell((0, -0.1, -0.16), (0.16, 0.15, 0.15), 'pl')
        S.chain([(0, -0.02, -0.12), (0, 0.06, 0.0)], [0.15, 0.17], 'raw')
        S.ell((0, 0.15, 0.08), (0.235, 0.21, 0.22), 'pl')
        S.ell((0, 0.28, -0.02), (0.2, 0.16, 0.18), 'pl')  # a corcova
        S.ell((0, 0.03, 0.14), (0.15, 0.13, 0.15), 'raw')  # as costelas esfoladas embaixo
        S.chain([(0, 0.24, 0.16), (0, 0.24, 0.3), (0, 0.2, 0.38)], [0.17, 0.145, 0.12], 'pl')
        head_at = (0, 0.18, 0.42)
        shoulder = (0.2, 0.28, 0.02)
        chest_at = (0.15, 0.08, 0.2)
    for s in (1, -1):
        S.ell((s * shoulder[0], shoulder[1], shoulder[2]), (0.12, 0.115, 0.12), 'raw' if inf else 'pl')

    def raww(p, S_):
        f = S_.field(p)
        return clamp01((f.get('raw', 0) - f.get('pl', 0)) * 2.2 + 0.5)

    ribs = lambda p: ridge((p.y + 0.3 * abs(p.x) + (0.0 if inf else 0.45 * p.z)) * (105 if inf else 95), 1)

    def tcol(p, S_):
        w = raww(p, S_)
        k = ribs(p)
        meat = raw_c(k * 0.9 + 0.1, p).lerp(C['bone'], clamp01(k * 2 - 1.1) * (0.75 if inf and p.y > 0.12 else 0.25))
        return plume_c(p).lerp(meat, w)

    trunk = S.build(torso, M['body'], 3000, res=0.011, smooth=3, disp=lambda p: plume(p) * 0.8 + 0.008 * (ribs(p) - 0.5) * (1 if p.z > 0 else 0), color=tcol)
    plumage(torso, trunk, 170 if not inf else 90, 0.16, 0.06, [M['red'], M['red2'], M['red']],
            (lambda p: p.y > 0.12 or p.z < -0.1) if not inf else (lambda p: p.z < -0.02 or p.y > 0.42 or p.y < -0.14))
    if inf:
        add(torso, 'bocaFundo', rod([(0, -0.02, 0.02), (0, -0.02, 0.075)], [0.085, 0.095], seg=16), M['maw'])
        for r_, (R, n, z) in enumerate(((0.105, 18, 0.115), (0.075, 13, 0.08))):  # a BOCA REDONDA: anéis de dentes para o centro
            for i in range(n):
                a = i / n * math.tau + r_ * 0.2
                b = Vector((math.cos(a) * R, -0.02 + math.sin(a) * R, z))
                claw(torso, f'dBoca{r_}{i}', [b, b * 0.72 + Vector((0, -0.0056, 0.018)), Vector((math.cos(a) * R * 0.3, -0.02 + math.sin(a) * R * 0.3, z))], 0.0105, M['tooth'], n=4, seg=5)
        for i in range(6):  # as tripas roxas entre as coxas
            x = (i - 2.5) * 0.028
            tube(torso, f'tripa{i}', [(x, -0.12, 0.09), (x * 1.6 + 0.012 * math.sin(i * 2), -0.2, 0.11), (x * 0.8, -0.3, 0.07)], [0.017, 0.02, 0.01], M['vein'], n=7)
    else:
        drips(torso, [(x, -0.08, 0.2) for x in (-0.09, -0.02, 0.06, 0.11)], M['blood'], 0.08, 0.2, 0.01)

    # ================================================================ a CABEÇA: cara pálida, bico em gancho, boca de dentes
    head = joint('J_head', head_at, torso)
    H = Sculpt('cabeca_arara_' + kind)
    H.ell((0, 0.04, -0.02), (0.125, 0.12, 0.135), 'pl')
    H.ell((0, 0.05, 0.08), (0.105, 0.09, 0.09), 'face')
    for s in (1, -1):
        H.ell((s * 0.075, 0.0, 0.07), (0.05, 0.07, 0.075), 'face')
        H.ell((s * 0.098, 0.06, 0.1), (0.022, 0.02, 0.024), 'face', neg=True)
    H.ell((0, -0.035, 0.12), (0.07, 0.05, 0.09), 'face', neg=True)

    def hcol(p, S_):
        f = S_.field(p)
        k = clamp01((f.get('face', 0) - f.get('pl', 0)) * 2 + 0.5)
        wr = ridge(p.y * 150 + p.z * 60 + n3(p, 20) * 3, 1)
        return plume_c(p).lerp(C['faceD'].lerp(C['face'], clamp01(wr * 1.3)), k)

    hd = H.build(head, M['body'], 1500, res=0.007, smooth=2, disp=lambda p: plume(p) * 0.6 + 0.003 * ridge(p.y * 150 + p.z * 60 + n3(p, 20) * 3, 1) * (1 if p.z > 0.04 else 0), color=hcol)
    plumage(head, hd, 34, 0.13, 0.05, [M['red'], M['red2']], lambda p: p.z < 0.0 and p.y > -0.02, down=(0, -0.35, -1))
    for s in (1, -1):
        add(head, f'orbita{s}', rod([(s * 0.082, 0.06, 0.1), (s * 0.094, 0.06, 0.103)], 0.019, seg=8), M['maw'])
    B = Sculpt('bico_arara_' + kind)
    bk = smooth([(0, 0.07, 0.1), (0, 0.078, 0.185), (0, 0.028, 0.258), (0, -0.07, 0.275), (0, -0.16, 0.238)], 11)
    B.chain(bk, radii([0.06, 0.059, 0.046, 0.028, 0.008], 11), 'beak', step=0.4)
    B.build(head, M['beakv'], 700, res=0.007, smooth=2, disp=lambda p: 0.0025 * n3(p, 30), color=lambda p, S_: C['beakD'].lerp(C['beak'], clamp01(0.75 + n3(p, 16) * 0.8 + (p.y + 0.06) * 3)))
    add(head, 'bocaH', rod([(0, 0.0, 0.03), (0, 0.0, 0.17)], [0.07, 0.05], seg=10), M['maw'])
    for s in (1, -1):
        for i in range(8):  # dentes compridos do canto da boca até o bico
            t = i / 7
            b = Vector((s * (0.082 - t * 0.045), 0.02 + 0.012 * math.sin(t * 3), 0.07 + t * 0.15))
            L = 0.055 + 0.03 * math.sin(t * math.pi) + 0.014 * (i % 2)
            claw(head, f'denteC{s}{i}', [b, b + Vector((s * 0.008, -L * 0.5, 0.012)), b + Vector((-s * 0.006, -L, 0.006))], 0.0115, M['tooth'], n=4, seg=5)
    jaw = joint('J_jaw', (0, -0.035, 0.03), head)
    J = Sculpt('queixo_arara_' + kind)
    J.chain([(0, -0.03, 0.0), (0, -0.07, 0.09), (0, -0.065, 0.17), (0, -0.03, 0.215)], [0.07, 0.056, 0.04, 0.018], 'beak', step=0.4)
    J.build(jaw, M['beakv'], 500, res=0.007, smooth=2, color=lambda p, S_: C['faceD'].lerp(C['beak'], clamp01(p.z * 7 + n3(p, 18) * 0.6)))
    for s in (1, -1):
        for i in range(6):
            t = i / 5
            b = Vector((s * (0.058 - t * 0.036), -0.035 + 0.006 * math.sin(t * 3), 0.05 + t * 0.14))
            L = 0.05 + 0.014 * (i % 2)
            claw(jaw, f'denteB{s}{i}', [b, b + Vector((s * 0.008, L * 0.5, 0.012)), b + Vector((-s * 0.004, L, 0.006))], 0.0105, M['tooth'], n=4, seg=5)
    drips(jaw, [(0, -0.09, 0.13), (0.03, -0.09, 0.09)], M['blood'], 0.05, 0.14, 0.008)

    # ================================================================ as ASAS: braços enormes, três fileiras de penas e a MÃO
    W1, W2 = (0.62, 0.36) if inf else (0.78, 0.72)  # o braço e o antebraço da asa
    PRIM = 1.05 if inf else 0.62
    for side, s in (('L', 1), ('R', -1)):
        w = joint(f'J_wing{side}', (s * shoulder[0], shoulder[1], shoulder[2]), torso)
        P = [(0, 0, 0), (s * W1 * 0.45, 0.0, 0.0), (s * W1, 0, 0)]
        if inf:
            limb(w, f'asa{side}_arara_inf', P, [0.085, 0.062, 0.052], 800, 7, 4)
        else:
            A = Sculpt(f'asa{side}_arara_dev')
            A.chain(P, [0.115, 0.1, 0.085], 'pl', step=0.4)
            wo = A.build(w, M['body'], 700, res=0.011, smooth=2, disp=plume, color=lambda p, S_: plume_c(p))
            plumage(w, wo, 26, 0.15, 0.06, [M['red'], M['red2']], lambda p: True, down=(s * 0.3, -0.05, -1))
        tip = joint(f'J_wingtip{side}', (s * W1, 0, 0), w)
        P = [(0, 0, 0), (s * W2 * 0.5, 0, 0.0), (s * W2, 0, 0)]
        if inf:
            limb(tip, f'punho{side}_arara_inf', P, [0.055, 0.045, 0.048], 500, 7, 3)
        else:
            A = Sculpt(f'punho{side}_arara_dev')
            A.chain(P, [0.088, 0.074, 0.05], 'pl', step=0.4)
            wo = A.build(tip, M['body'], 600, res=0.01, smooth=2, disp=plume, color=lambda p, S_: plume_c(p).lerp(raw_c(0.4, p), clamp01((abs(p.x) - W2 * 0.75) * 7)))
            plumage(tip, wo, 24, 0.14, 0.055, [M['red'], M['red2']], lambda p: abs(p.x) < W2 * 0.8, down=(s * 0.4, -0.05, -1))
        # as fileiras: (junta, comprimento do osso, começo e fim do leque em rad a partir de "para trás")
        for jnt, L_, a0, a1, n, k0, k1 in ((w, W1, -0.12, 0.12, 9, 0.72, 0.95), (tip, W2, 0.16, 1.05 if not inf else 1.35, 11, 0.95, 1.25)):
            for i in range(n):
                t = i / (n - 1)
                a = a0 + (a1 - a0) * t ** 1.3
                d = (s * math.sin(a), 0, -math.cos(a))
                x = s * L_ * (0.02 + 0.96 * t)
                ln = PRIM * (k0 + (k1 - k0) * t)
                if inf and jnt is w:
                    ln *= 0.62
                jit = random.uniform(-0.04, 0.04)
                dd = (d[0] + jit, 0, d[2])
                far = inf and jnt is tip
                feather(jnt, f'voo{i}', (x, -0.004 * (i % 2), -0.02), dd, ln, 0.115 if not far else 0.13, M[('blue', 'blue2', 'blue')[i % 3]] if not far or i % 3 == 0 else M['red2'], droop=0.05)
                feather(jnt, f'voob{i}', (x + s * L_ * 0.045, -0.012, -0.02), dd, ln * 0.93, 0.1, M['blue2' if i % 2 else 'red2'], droop=0.05)
                feather(jnt, f'faixa{i}', (x, 0.018, -0.01), dd, ln * 0.6, 0.1, M['band' if i % 2 else 'band2'], droop=0.05)
                feather(jnt, f'faixaB{i}', (x, -0.026, -0.01), dd, ln * 0.58, 0.1, M['red' if inf else ('band2' if i % 2 else 'band')], droop=0.05)
                feather(jnt, f'cob{i}', (x, 0.034, 0.0), dd, ln * 0.34, 0.1, M['red' if i % 2 else 'red2'], droop=0.05)
                feather(jnt, f'cobB{i}', (x, -0.044, 0.0), dd, ln * 0.33, 0.1, M['red2' if i % 2 else 'red'], droop=0.05)
        # a MÃO na ponta: a palma nodosa e os dedos compridos em gancho
        k = 0.72 if inf else 1.0
        Hn = Sculpt(f'mao{side}_arara_{kind}')
        o = Vector((s * W2, 0, 0))
        Hn.chain([tuple(o - Vector((s * 0.05, 0, 0))), tuple(o + Vector((s * 0.09 * k, -0.005, 0.02)))], [0.05 * k, 0.058 * k], 'raw')
        ends = []
        for i in range(4):  # três dedos para a frente e o polegar oposto
            a = (-0.55, 0.0, 0.5, 2.3)[i]
            d = Vector((s * math.cos(a), -0.1, math.sin(a) if i < 3 else 0.9)).normalized()
            p0 = o + Vector((s * 0.07 * k, 0, 0.02)) if i < 3 else o + Vector((s * 0.0, 0, 0.03))
            p1 = p0 + d * 0.12 * k + UP * 0.03 * k
            p2 = p1 + (d - UP * 0.55).normalized() * 0.1 * k
            Hn.chain([tuple(p0), tuple(p1), tuple(p2)], [0.034 * k, 0.03 * k, 0.022 * k], 'raw', step=0.5)
            ends.append((p1, p2, d))
        Hn.build(tip, M['raw'], 900, res=0.009, smooth=2, disp=lambda p: 0.004 * n3(p, 20), color=lambda p, S_: raw_c(0.35 + n3(p, 12) * 0.8, p))
        for i, (p1, p2, d) in enumerate(ends):
            e = (p2 - p1).normalized()
            claw(tip, f'garraA{i}', [p2 - e * 0.012, p2 + e * 0.05 * k + d * 0.02 * k, p2 + e * 0.1 * k - d * 0.012 * k - UP * 0.03 * k], 0.025 * k, M['claw'], n=6)

        # ================================================================ os BRAÇOS do peito, sem pele, compridos
        cx, cy, cz = chest_at
        arm = joint(f'J_arm{side}', (s * cx, cy, cz), torso)
        if inf:  # cruzados em X no peito
            el_p, wr_p = (s * 0.13, -0.17, 0.08), (-s * 0.24, 0.17, 0.09)
        else:
            el_p, wr_p = (s * 0.09, -0.3, 0.05), (-s * 0.05, -0.33, 0.05)
        limb(arm, f'braco{side}_arara_{kind}', [(0, 0, 0), tuple(Vector(el_p) * 0.5 + Vector((s * 0.015, 0, 0.01))), el_p], [0.062, 0.055, 0.042], 600)
        fa = joint(f'J_forearm{side}', el_p, arm)
        fo = limb(fa, f'antebraco{side}_arara_{kind}', [(0, 0, 0), tuple(Vector(wr_p) * 0.35), wr_p], [0.044, 0.047, 0.027], 600, 7, 3)
        dn = Vector(wr_p).normalized()
        side_v = dn.cross(Vector((0, 0, 1))).normalized()
        for i in range(4):  # os esporões de osso do cotovelo para baixo
            b = Vector(wr_p) * (0.02 + i * 0.17)
            o2 = (Vector((s * 1, 0, -0.35)) if not inf else side_v * -s).normalized()
            claw(fa, f'esporao{i}', [b, b + o2 * 0.07 - dn * 0.02, b + o2 * (0.125 - i * 0.015) - dn * 0.07], 0.018, M['bone'], n=5)
        for i in range(3):
            a = (i - 1) * 0.42
            d = (dn + side_v * math.sin(a) + Vector((0, 0, 0.1))).normalized()
            b = Vector(wr_p)
            tube(fa, f'dedo{i}', [b, b + d * 0.055, b + d * 0.1 + dn * 0.01], [0.021, 0.016, 0.015], M['bone' if inf else 'vein'], n=5, seg=6)
            claw(fa, f'gancho{i}', [b + d * 0.09, b + d * 0.15 + Vector((0, 0, 0.012)), b + d * 0.18 + dn * 0.02 - Vector((0, 0, 0.045))], 0.0155, M['bone'], n=6)
        vein(fa, 'veia', fo, [(0.0, 0, 0.04), tuple(Vector(wr_p) * 0.5 + Vector((0.02, 0, 0.04))), tuple(Vector(wr_p) * 0.95 + Vector((0, 0, 0.03)))], 0.007, M['vein'], n=8, wob=0.01)

        # ================================================================ as PERNAS: coxa emplumada, canela de escama, garras
        lx, ly, lz = (0.1, -0.2, -0.02) if inf else (0.12, -0.14, -0.14)
        leg = joint(f'J_leg{side}', (s * lx, ly, lz), torso)
        Lg = Sculpt(f'coxa{side}_arara_{kind}')
        kp = (s * 0.05, -0.32, 0.13)
        Lg.chain([(0, 0.02, 0), (s * 0.03, -0.15, 0.07), kp], [0.12, 0.105, 0.06], 'pl', step=0.45)
        lo = Lg.build(leg, M['body'], 700, res=0.01, smooth=2, disp=plume, color=lambda p, S_: plume_c(p))
        plumage(leg, lo, 26, 0.15, 0.06, [M['red'], M['red2']], lambda p: p.y < 0, down=(0, -1, -0.1))
        kn = joint(f'J_knee{side}', kp, leg)
        fy = -(TY + ly + kp[1]) + 0.03
        K = Sculpt(f'canela{side}_arara_{kind}')
        K.chain([(0, 0.01, 0), (0, fy * 0.5, -0.05), (0, fy, -0.03)], [0.052, 0.036, 0.042], 'sc', step=0.45)
        toes = []
        for i, (a, L) in enumerate(((-0.5, 0.15), (0.05, 0.17), (0.6, 0.15), (math.pi - 0.25 * s, 0.12))):
            d = Vector((math.sin(a), 0, math.cos(a)))
            c = Vector((0, fy, -0.03))
            K.chain([tuple(c), tuple(c + d * L * 0.55 + UP * 0.018), tuple(c + d * L - UP * 0.008)], [0.034, 0.028, 0.024], 'sc', step=0.5)
            toes.append((c + d * L - UP * 0.006, d))
        K.build(kn, M['raw'], 900, res=0.009, smooth=2, disp=lambda p: 0.005 * ridge(p.y * 130 + n3(p, 9), 1), color=lambda p, S_: scale_c(p))
        for i, (c, d) in enumerate(toes):
            claw(kn, f'garraP{i}', [c - d * 0.01, c + d * 0.05 + UP * 0.012, c + d * 0.095 - UP * 0.022], 0.02, M['claw'], n=6)

        # ================================================================ as ASAS DE OSSO nos quadris: dedos e teias
        if inf:
            bat = joint(f'J_bat{side}', (s * 0.15, -0.06, -0.08), torso)
            limb(bat, f'bracoOsso{side}', [(0, 0, 0), (s * 0.17, -0.1, -0.02), (s * 0.4, 0.1, -0.04)], [0.04, 0.03, 0.024], 400, 5, 2, 0.006)
            claw(bat, 'polegar', [(s * 0.39, 0.09, -0.04), (s * 0.42, 0.17, -0.02), (s * 0.36, 0.21, 0.02)], 0.018, M['bone'], n=5)
            F_ = []
            for i in range(5):
                a = 0.12 - i * 0.42
                L = 0.72 - i * 0.05
                p0 = Vector((s * 0.4, 0.1, -0.04))
                q = smooth([p0, p0 + Vector((s * math.cos(a) * 0.5, math.sin(a) * 0.5 + 0.09, -0.02)) * L, p0 + Vector((s * math.cos(a - 0.25), math.sin(a - 0.25), -0.06)) * L], 10)
                add(bat, f'dedoAsa{i}', rod(q, radii([0.02, 0.015, 0.012, 0.0015], 10), seg=6), M['bone'])
                F_.append([Vector(x) for x in q])
            for i in range(4):  # as teias que ligam um dedo no outro (arcos frouxos)
                for j in (2, 4, 6, 8):
                    a_, b_ = F_[i][j], F_[i + 1][min(9, j + (i % 2))]
                    m_ = (a_ + b_) / 2 + (p0 - (a_ + b_) / 2) * 0.16
                    add(bat, f'teia{i}{j}', rod(smooth([a_, m_, b_], 6), radii([0.011, 0.0055, 0.011], 6), seg=5), M['web'])

    # ================================================================ a CAUDA de fitas compridas
    tail = joint('J_tail', (0, -0.18, -0.12) if inf else (0, -0.1, -0.28), torso)
    n = 11
    for i in range(n):
        a = (i - (n - 1) / 2) / ((n - 1) / 2)
        L = (1.25 if inf else 1.2) * (1 - 0.35 * abs(a)) * random.uniform(0.9, 1.08)
        sw = 0.0 if inf else 0.14 * math.sin(i * 2.1)
        dz, dy = (-0.42, -0.9) if inf else (-0.78, -0.62)
        Q = [Vector((a * 0.05, 0, 0)), Vector((a * 0.16 * L + sw * 0.3, dy * 0.35 * L, dz * 0.35 * L)), Vector((a * 0.3 * L + sw, dy * 0.7 * L, dz * 0.72 * L)), Vector((a * 0.36 * L + sw * 0.4, dy * (0.98 if inf else 0.8) * L, dz * 1.05 * L)), Vector((a * 0.4 * L - sw * 0.7, dy * (1.25 if inf else 0.74) * L, dz * 1.35 * L))]
        w = 0.085
        add(tail, f'cauda{i}', ribbon(smooth(Q, 9), [w * k for k in (0.5, 0.8, 1, 1, 0.92, 0.8, 0.62, 0.38, 0.05)], normal=(0, 0.75, -0.66)), M['blue2' if i in (4, 6) else 'blue' if i == 5 and not inf else 'red' if i % 2 else 'red2'])

    white_vcols()
    finish()
    export_glb(sys.argv[sys.argv.index('--') + 1])
