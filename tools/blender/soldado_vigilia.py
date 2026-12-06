"""
OS TRÊS SOLDADOS DO EXÉRCITO REAL (A Vigília; Treb Ciach, Irlanda, 890) — AED, CATHAL e TADG, um lutador só no jogo com
três fichas (characters/aed.js). As três artes da wiki (de frente) mostram o MESMO UNIFORME:
  - o MANTO AMARELO-MOSTARDA por cima dos ombros, com a borda e o forro AZUIS (as FRANJAS azuis na barra no Aed e no
    Cathal; no Tadg o forro é de PELE BRANCA, com a gola de pele), longo atrás até a canela, preso por um broche de argola;
  - a COTA DE MALHA de anéis até o alto da coxa, de manga curta;
  - o GAMBESÃO creme ACOLCHOADO em losangos por baixo — as mangas compridas e a saia até o meio da coxa;
  - o CINTO de couro com a fivela e a correia diagonal (a da aljava no Aed, o boldrié da espada no Tadg);
  - a CALÇA marrom, as perneiras (verde-escuras no Cathal e no Tadg; o couro marrom cruzado no Aed) e os sapatos de couro;
  - o ELMO de metal redondo com as abas das bochechas.
Cada um: AED — jovem, magro, LOIRO (a franja aparece por baixo do elmo), o bigodinho fino (textura) e a ALJAVA de
flechas nas costas; CATHAL — CORPULENTO e barrigudo, careca, o CAVANHAQUE ruivo e o BIGODE de pontas curvadas, a
BOLSINHA no cinto; TADG — a BARBA CHEIA escura, sério, o forro de pele no manto. As armas na mão ficam em código
(models/vigiliaProps.js: o arco, o cutelo, a espada e a bainha do Tadg).
Uso (Blender MCP): mcp_build("aed") / mcp_build("cathal") / mcp_build("tadg") — os char_*.py chamam build() daqui.
"""
import sys, os, math, random
from lib import *
from sculpt_lib import Sculpt, ridge, n3, rod, relief, clothe
from ordo_lib import Ordo, grid
from mathutils import Vector

V = {
    'aed': dict(builder=(0.97, 0.95, 1.0), skin='#f0c8aa', TP=[(-0.11, 0.15), (0.0, 0.148), (0.17, 0.136), (0.36, 0.16), (0.47, 0.172), (0.57, 0.11), (0.63, 0.06)],
                arm_r=(0.056, 0.048, 0.04), leg_r=(0.084, 0.066, 0.05), HR=(0.128, 0.138, 0.152), wraps='#5a3a24', fringe=True, fur=False, seed=2501),
    'cathal': dict(builder=(1.1, 1.18, 0.98), skin='#ecb898', TP=[(-0.11, 0.19), (0.0, 0.205), (0.1, 0.235), (0.22, 0.232), (0.36, 0.205), (0.47, 0.198), (0.57, 0.124), (0.63, 0.068)],
                   arm_r=(0.07, 0.06, 0.05), leg_r=(0.1, 0.08, 0.06), HR=(0.138, 0.144, 0.154), wraps='#2e3a2a', fringe=True, fur=False, seed=2502),
    'tadg': dict(builder=(1.02, 1.04, 1.01), skin='#d8a888', TP=[(-0.11, 0.158), (0.0, 0.156), (0.17, 0.148), (0.36, 0.172), (0.47, 0.184), (0.57, 0.114), (0.63, 0.062)],
                 arm_r=(0.062, 0.052, 0.044), leg_r=(0.09, 0.07, 0.054), HR=(0.132, 0.142, 0.156), wraps='#2e3a2a', fringe=False, fur=True, seed=2503),
}


def build(v, OUT):
    C = V[v]
    random.seed(C['seed'])
    b = Builder(width=C['builder'][0], bulk=C['builder'][1], height=C['builder'][2])
    sk = b.sk
    H = sk.h
    hz = sk['hips'].z
    top = 1.55 * H

    skin = material('skin_' + v, C['skin'], 0.72)
    gamb = material('gambeson_' + v, '#e2d2a4', 0.92)     # o gambesão creme acolchoado
    gamb_in = material('gambeson_in_' + v, '#b8a882', 0.95)
    pants = material('pants_' + v, '#3a3a30' if v == 'aed' else '#5a3a26', 0.92)
    shoe = material('shoe_' + v, '#4a3020', 0.65)
    sole = material('sole_' + v, '#1e140e', 0.8)
    mail = material('mail_' + v, '#7a7e84', 0.42, metal=0.7)  # a cota de malha
    mail_d = material('mail_in_' + v, '#3a3c40', 0.55, metal=0.4)
    steel = material('helm_' + v, '#9a9ea4', 0.3, metal=0.8)  # o elmo
    steel_d = material('helm_dk_' + v, '#6a6e74', 0.38, metal=0.7)
    gold = material('mantle_' + v, '#c89a2a', 0.88)          # o manto amarelo-mostarda
    blue = material('mantle_blue_' + v, '#3a8ab0', 0.85)      # a borda e o forro azuis
    fur = material('fur_' + v, '#e8e2d4', 0.98)               # a pele branca do Tadg
    leather = material('belt_' + v, '#5a3420', 0.6)
    iron = material('iron_' + v, '#8a8a88', 0.4, metal=0.75)
    wraps = material('wraps_' + v, C['wraps'], 0.9)
    M = {'skin': skin, 'face': material('face_' + v, '#ffffff', 0.75), 'torso': gamb, 'arm': gamb, 'hand': skin, 'legs': pants, 'feet': shoe}
    for m in bpy.data.materials:
        if m.name.endswith('face_' + v):
            m['preview'] = C['skin']

    hc = b.body(M, C['TP'], arm_r=C['arm_r'], leg_r=C['leg_r'], head_r=C['HR'])
    O = Ordo(b, hc, C['HR'])
    W = O.W

    def quilt(p):  # o acolchoado em LOSANGOS do gambesão
        u, w = (p.x + p.z) / H * 26, (p.x - p.z) / H * 26
        return 0.0035 * H * (ridge(u, 2) + ridge(w, 2) - 0.7)
    relief(O.part('torso'), quilt)
    for side in ('L', 'R'):
        relief(O.part('arm' + side), quilt)

    # ============================================================ a SAIA DO GAMBESÃO até o meio da coxa (acolchoada)
    r0 = C['TP'][0][1] * 1.08 + C['leg_r'][0] * 0.55  # por fora do volume das coxas

    def gskirt(u, w, out=1.0):
        a = (u - 0.5) * TAU + math.pi
        z = hz - 0.02 * H - w * 0.3 * H
        r = (r0 + 0.035 * w) * H
        return Vector((math.sin(a) * r * 1.05 * out, -math.cos(a) * r * 0.86 * out, z))
    gs = b.add('gambSkirt', grid(gskirt, 40, 8), gamb, region='body', weight_fn=O.hang_w(hz), subdiv=0)
    b.add('gambSkirtIn', grid(lambda u, w: gskirt(u, w, 0.985), 40, 8, flip=True), gamb_in, region='body', weight_fn=O.hang_w(hz), subdiv=0)
    relief(gs, quilt)

    # ============================================================ a COTA DE MALHA: o corpo até o quadril, a saia curta de
    # malha por cima do gambesão e as mangas curtas
    def rings(p):  # as fileiras de anéis
        return 0.004 * H * (ridge(p.z / H * 110, 3) - 0.3) + 0.0015 * H * math.sin(math.atan2(p.x, -p.y) * 70 + p.z / H * 55)
    cu = O.cuirass(mail, lo=-0.1, hi=-0.005, bands=0, thick=0.022)
    relief(cu, rings)

    def mskirt(u, w, out=1.0):
        a = (u - 0.5) * TAU + math.pi
        z = hz - 0.08 * H - w * 0.14 * H
        r = (r0 + 0.014 + 0.03 * w) * H
        return Vector((math.sin(a) * r * 1.05 * out, -math.cos(a) * r * 0.86 * out, z))
    ms = b.add('mailSkirt', grid(mskirt, 40, 4), mail, region='body', weight_fn=O.hang_w(hz), subdiv=0)
    b.add('mailSkirtIn', grid(lambda u, w: mskirt(u, w, 0.98), 40, 4, flip=True), mail_d, region='body', weight_fn=O.hang_w(hz), subdiv=0)
    relief(ms, rings)
    for side in ('L', 'R'):
        s_ = sk['s' + side]
        lim = s_.z - 0.13 * H
        sl = b.add('mailSleeve' + side, clothe(O.part('arm' + side), lambda p, lim=lim, top_=s_.z - 0.035 * H: lim < p.z < top_,  # a ponta do ombro fica sob a capeleta
 0.018 * H, cuts=1), mail, region='body', weight_fn=W('arm' + side), subdiv=0)
        relief(sl, rings)

    # ============================================================ o CINTO com a fivela e a CORREIA DIAGONAL (do ombro
    # direito dele, −x, até o quadril esquerdo, +x)
    O.belt(leather, buckle=iron, z0=0.02, z1=0.06, thick=0.03)
    strap = []
    for i in range(13):
        t = i / 12
        x = (-0.12 + 0.25 * t) * H
        z = top - 0.02 * H - t * (top - hz - 0.06 * H)
        q = O.front('cuirass', x, z, 0.006 * H)
        if q:
            strap.append(q)
    for i in range(10):
        t = i / 9
        x = (0.13 - 0.25 * t) * H
        z = hz + 0.06 * H + t * (top - hz - 0.08 * H)
        q = O.surf('cuirass', Vector((x, 0.6 * H, z)), Vector((0, -1, 0)), 0.006 * H)
        if q:
            strap.append(q)
    if len(strap) > 3:
        b.add('strap', rod(strap, 0.011 * H, 4, flat=((lambda p: Vector((p.x, p.y, 0)).normalized()), 0.3)), leather, region='body', weight_fn=W('torso'), subdiv=0)

    # ============================================================ as PERNAS: a calça marrom fofa até o joelho, as perneiras
    # do joelho ao tornozelo (enroladas: verde no Cathal e no Tadg; o couro marrom cruzado no Aed)
    for side in ('L', 'R'):
        k, f = sk['k' + side], sk['foot' + side]
        top_leg = Vector((k.x, k.y, hz - 0.26 * H))  # a calça só aparece abaixo da saia do gambesão
        P = Sculpt()
        P.chain([top_leg, top_leg.lerp(k, 0.55), k + Vector((0, -0.004 * H, 0.0))], [C['leg_r'][0] * 1.08 * H, C['leg_r'][0] * 1.06 * H, C['leg_r'][1] * 1.2 * H], step=0.35)
        b.add('pantsPuff' + side, P.mesh(res=0.008, smooth=3, disp=lambda p: 0.004 * H * (ridge(p.z / H * 22 + n3(p, 6) * 2, 2) - 0.4), target=2200), pants, region='leg' + side, subdiv=0)
        wr = b.add('legWrap' + side, rod([k.lerp(f, 0.08), k.lerp(f, 0.5), k.lerp(f, 0.9)], [C['leg_r'][1] * 1.12 * H, C['leg_r'][2] * 1.18 * H, C['leg_r'][2] * 1.02 * H], 12), wraps, region='k' + side, subdiv=0)
        if v == 'aed':  # as tiras de couro cruzadas
            relief(wr, lambda p, k=k: 0.004 * H * (ridge((p.z - k.z) / H * 30 + math.atan2(p.x - k.x, p.y - k.y) * 1.2, 2) + ridge((p.z - k.z) / H * 30 - math.atan2(p.x - k.x, p.y - k.y) * 1.2, 2) - 0.6))
        else:
            relief(wr, lambda p: 0.004 * H * (ridge(p.z / H * 36 + n3(p, 8), 2) - 0.4))

    # ============================================================ o MANTO amarelo com a borda azul: a capa longa atrás
    # (até a canela) e a CAPELETA por cima dos ombros e do peito
    inner = fur if C['fur'] else blue
    O.cape(gold, inner, length=0.66 if v != 'cathal' else 0.6, gap=0.34, w0=0.25 if v != 'cathal' else 0.29, d0=0.16 if v != 'cathal' else 0.2, spread=0.1, name='mantle')
    relief(O.part('mantle'), lambda p: 0.006 * H * (ridge(math.atan2(p.x, p.y) * 7 + n3(p, 7) * 1.4, 2) - 0.35))
    cw0, cd0 = (0.37, 0.21) if v != 'cathal' else (0.42, 0.27)  # larga o bastante para cobrir a ponta do ombro (a malha da manga)

    def capelet(u, w, out=1.0):
        a = (0.04 + u * 0.92) * TAU  # quase fechada na frente: a abertura do pescoço
        zt = top + 0.06 * H
        z = zt - w * 0.2 * H - 0.03 * H * math.sin(a / 2) ** 2 * w
        r_w = cw0 * H * (0.66 + 0.34 * min(1.0, w * 2.2)) + 0.03 * H * w
        r_d = cd0 * H * (0.6 + 0.4 * min(1.0, w * 2.5)) + 0.02 * H * w
        fold = 1 + 0.05 * w * (ridge(a * 5 + n3(Vector((a, w, 0)), 3), 2) - 0.4)
        return Vector((math.sin(a) * r_w * fold * out, -math.cos(a) * r_d * fold * out + 0.01 * H, z))
    b.add('capelet', grid(capelet, 48, 8), gold, region='body', weight_fn=O.cape_w, subdiv=0)
    b.add('capeletIn', grid(lambda u, w: capelet(u, w, 0.985), 48, 8, flip=True), inner, region='body', weight_fn=O.cape_w, subdiv=0)
    hem = [capelet(u, 1.0, 1.01) for u in [i / 48 for i in range(49)]]
    if C['fur']:  # a GOLA DE PELE branca na borda da capeleta (o Tadg)
        F = Sculpt()
        F.chain(hem, [0.026 * H] * len(hem), step=0.4)
        b.add('furCollar', F.mesh(res=0.005, smooth=2, disp=lambda p: 0.006 * H * n3(p, 60), target=2600), fur, region='body', weight_fn=O.cape_w, subdiv=0)
    else:
        b.add('capeletTrim', rod(hem, 0.012 * H, 6, caps=False), blue, region='body', weight_fn=O.cape_w, subdiv=0)
    if C['fringe']:
        mo = O.part('mantle')
        zs = [ (mo.matrix_world @ vv.co) for vv in mo.data.vertices]
        zmin = min(q.z for q in zs)
        fr2 = []
        for q in zs:
            if q.z < zmin + 0.004 * H and random.random() < 0.6:
                fr2.append(rod([q, q + Vector((0, 0, -0.04 * H))], [0.006 * H, 0.003 * H], 4))
        b.add('mantleHemFringe', merge(*fr2), blue, region='body', weight_fn=O.cape_w, subdiv=0)
    if C['fringe']:  # as FRANJAS azuis na barra da capa longa e nas bordas da capeleta
        fr = []
        for j in range(30):
            u = (j + 0.5) / 30
            p0 = capelet(u, 1.0, 1.01)
            fr.append(rod([p0, p0 + Vector((0, 0, -0.03 * H))], [0.005 * H, 0.0025 * H], 4))
        b.add('mantleFringe', merge(*fr), blue, region='body', weight_fn=O.cape_w, subdiv=0)
    # o BROCHE de argola no ombro direito dele (−x)
    bc = capelet(0.86, 0.15, 1.04)
    b.add('brooch', rod([bc + Vector((math.cos(a) * 0.022 * H, -0.004 * H, math.sin(a) * 0.022 * H)) for a in [j / 20 * TAU for j in range(21)]], 0.005 * H, 6, caps=False), iron, region='body', weight_fn=O.cape_w, subdiv=0)

    # ============================================================ o ELMO redondo de metal com as abas das bochechas (o elmo
    # "galea" do Ordo, sem a crista)
    hr = [x * H * 1.13 for x in C['HR']]
    hcen = O.hc + Vector((0, 0.006 * H, 0.03 * H))
    EL0 = 0.1
    Ph = O._shell('prop_helmetShell', steel, hcen, hr, EL0)
    rim = [Ph(a, EL0, 1.03) for a in [-math.pi + TAU * i / 48 for i in range(49)]]
    b.add('prop_helmetRim', rod(rim, 0.012 * H, 6, caps=False), steel_d, region='head', subdiv=0)
    flaps = []
    for s_ in (1, -1):  # as ABAS DAS BOCHECHAS: placas que descem rentes ao rosto dos lados, até a mandíbula
        def flap(u, w, s_=s_, k=1.0):
            a = s_ * (1.05 + 0.55 * u)
            p = Ph(a, EL0, k)
            d = Vector((p.x - hcen.x, p.y - hcen.y, 0)).normalized()
            return p - d * (0.016 * H * w * w) - Vector((0, 0, w * 0.1 * H))
        flaps += [grid(flap, 6, 5, flip=s_ < 0), grid(lambda u, w, f=flap: f(u, w, k=0.96), 6, 5, flip=s_ > 0)]
    b.add('prop_helmetFlaps', merge(*flaps), steel, region='head', subdiv=0)
    b.group('prop_helmet', 'prop_helmet')

    # ============================================================ o cabelo, a barba e as peças de cada um
    if v == 'aed':
        # a FRANJA LOIRA por baixo da aba do elmo e os fios nas têmporas e na nuca
        hairm = material('hair_aed', '#d8b464', 0.75)
        S = Sculpt()
        for i in range(17):
            a = (i / 16 - 0.5) * 2.6
            el = 0.5 if abs(a) < 0.7 else 0.25
            q = O.on_head(a, el, 0.004 * H)
            if q:
                S.chain([q, q + Vector((a * 0.004 * H, -0.01 * H, -0.04 * H))], [0.014 * H, 0.006 * H], step=0.4)
        for i in range(12):
            a = math.pi + (i / 11 - 0.5) * 2.2
            q = O.on_head(a, 0.1, 0.002 * H)
            if q:
                S.chain([q, q + Vector((0, 0.008 * H, -0.06 * H))], [0.016 * H, 0.008 * H], step=0.4)
        b.add('prop_hair', S.mesh(res=0.004, smooth=2, disp=lambda p: 0.0015 * H * (ridge(p.x / H * 90 + p.z / H * 30, 2) - 0.4), target=2600), hairm, region='body', weight_fn=lambda p: {'hd': 1.0}, subdiv=0)
        # a ALJAVA nas costas, do lado direito dele (−x), as penas das flechas saindo por cima do ombro
        qm = material('quiver_aed', '#6a4428', 0.7)
        feath = material('fletch_aed', '#e8e0d0', 0.85)
        q0 = Vector((-0.12 * H, 0.17 * H, hz - 0.05 * H))
        q1 = Vector((-0.2 * H, 0.2 * H, hz + 0.34 * H))
        b.add('quiver', rod([q0, q0.lerp(q1, 0.5), q1], [0.045 * H, 0.05 * H, 0.054 * H], 10), qm, region='body', weight_fn=W('torso'), subdiv=0)
        fl = []
        d = (q1 - q0).normalized()
        for k in range(6):
            a = k / 6 * TAU
            off = Vector((math.cos(a) * 0.028 * H, math.sin(a) * 0.028 * H, 0))
            s0 = q1 + off
            fl.append(rod([s0, s0 + d * 0.07 * H], 0.003 * H, 4))
            fl.append(rod([s0 + d * 0.05 * H, s0 + d * 0.11 * H], [0.014 * H, 0.004 * H], 4, flat=((lambda p: Vector((1, 0, 0))), 0.25)))
        b.add('arrowsShaft', merge(*fl[0::2]), qm, region='body', weight_fn=W('torso'), subdiv=0)
        b.add('arrowsFletch', merge(*fl[1::2]), feath, region='body', weight_fn=W('torso'), subdiv=0)
    elif v == 'cathal':
        # careca (sem cabelo; o elmo cobre) — o CAVANHAQUE ruivo e o BIGODE de pontas curvadas para cima
        beardm = material('beard_cathal', '#a8502a', 0.8)
        B = Sculpt()
        for (a, el, r) in [(0.0, -0.82, 0.026), (0.18, -0.78, 0.02), (-0.18, -0.78, 0.02), (0.0, -1.0, 0.024), (0.0, -0.66, 0.016)]:
            q = O.on_head(a, el, -0.006 * H)
            if q:
                B.ell(q, (r * H, r * 0.8 * H, r * 1.1 * H))
        for s in (1, -1):
            q0 = O.on_head(0.0, -0.32, 0.004 * H)
            q1 = O.on_head(s * 0.32, -0.36, 0.006 * H)
            if q0 and q1:
                q2 = q1 + Vector((s * 0.03 * H, -0.006 * H, 0.03 * H))
                B.chain([q0, q1, q2], [0.013 * H, 0.011 * H, 0.004 * H], step=0.35)
        b.add('prop_beard', B.mesh(res=0.0035, smooth=2, disp=lambda p: 0.0018 * H * (ridge(p.x / H * 70 + p.z / H * 90, 2) - 0.4), target=2400), beardm, region='body', weight_fn=lambda p: {'hd': 1.0}, subdiv=0)
        # a BOLSINHA de couro pendurada no cinto, do lado esquerdo dele (+x)
        pq = O.front('belt', 0.11 * H, hz + 0.02 * H, 0.03 * H)
        if pq:
            Pz = Sculpt()
            Pz.ell(pq + Vector((0, 0, -0.04 * H)), (0.034 * H, 0.024 * H, 0.045 * H))
            Pz.ell(pq + Vector((0, 0, -0.005 * H)), (0.02 * H, 0.016 * H, 0.012 * H))
            b.add('pouch', Pz.mesh(res=0.004, smooth=2, target=700), leather, region='body', weight_fn=O.hang_w(hz), subdiv=0)
    else:
        # a BARBA CHEIA escura e o cabelo curto escuro por baixo do elmo
        hairm = material('hair_tadg', '#2a2018', 0.78)
        O.hair_short(hairm, forehead=0.7, name='prop_hair')
        O.beard(hairm, full=True, mustache=True, name='prop_beard')

    b.export(OUT)
    src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonte')
    os.makedirs(src, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(src, v + '.blend'), check_existing=False)
