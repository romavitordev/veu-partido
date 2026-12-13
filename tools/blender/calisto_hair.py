"""
Cabelo e barba do CALISTO (as duas versões) — o método do Guizo (char_guizo.py): cada mecha é uma lâmina achatada
(`rod(..., flat=(normal, 0.65))`) que nasce perto do topo, desce acompanhando o crânio e afina na ponta, por cima de
uma calota contínua; nada de touca lisa nem tufos de metaball (memória "Lições de cabelo").
  SDOL (miniatura de SDOL): desgrenhado, cobre as orelhas e chega na mandíbula, a franja bagunçada na testa, e uma
        trancinha curta com CONTAS AZUIS do lado esquerdo, junto da orelha.
  Enigma do Medo (concept da Carolina Sá, retratos de diálogo, splash e sprite): CURTO e ESPETADO, mais escuro embaixo
        (a sombra castanha), as orelhas à mostra; a barba curta por toda a mandíbula com o bigode.
"""
import math, random
from mathutils import Vector
from lib import merge
from sculpt_lib import rod, Sculpt


def shaggy(b, hc, H, mat, mat_under, *, long, seed, fringe=1.0, part=None):
    """fringe: fração das mechas da franja que ficam (Caíto: poucas, a testa aparece); part: +1/-1 varre a franja
    toda para um lado só (risca de lado). Os padrões mantêm o Calisto como era."""
    import bpy
    from mathutils.bvhtree import BVHTree
    random.seed(seed)
    head = next(o for o in b.parts if o.name == 'head')
    bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    mw, mwi = head.matrix_world, head.matrix_world.inverted()
    HC = Vector((hc.x, hc.y + 0.005 * H, hc.z + 0.005 * H))
    R = 0.16 * H

    def surf(phi, th):
        """ponto na pele da cabeça na direção (phi a partir da frente, + = esquerda dele; th a partir do topo)"""
        d = Vector((math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th)))
        o = mwi @ (HC + d * 0.5 * H)
        hit = bvh.ray_cast(o, (mwi.to_3x3() @ -d).normalized())
        if hit[0] is None:
            return HC + d * R, d
        return mw @ hit[0], (mw.to_3x3() @ hit[1]).normalized()

    def hp(phi, th, off=0.0):
        # abaixo do equador a mecha não acompanha a curva do queixo: desce reta a partir da lateral
        tc = min(th, 1.5)
        p, n = surf(phi, tc)
        p = p + n * off
        if th > tc:
            p = p + Vector((0, 0, -(th - tc) * R * 1.05)) + n * 0.004 * H * (th - tc)
        return p

    # a calota colada no crânio por baixo (o castanho escuro aparece entre as mechas)
    C = Sculpt()
    for i in range(28):
        phi = (i / 28 - 0.5) * math.tau
        tmax = (1.3 if long else 1.2) if math.cos(phi) > -0.35 else (1.6 if long else 1.85)  # a nuca vai mais baixo
        for j in range(10):
            th = 0.05 + j * tmax / 9
            if math.cos(phi) > 0.25 and th > 0.85:
                continue  # a testa, as têmporas e o rosto
            C.ell(hp(phi, th, 0.0), (0.024 * H, 0.024 * H, 0.02 * H))
    b.add('hairCap', C.mesh(res=0.006, smooth=2, target=2500), mat_under, region='head', subdiv=0)

    top = []
    N = 110 if long else 95
    for i in range(N):
        phi = random.uniform(-math.pi, math.pi)
        front = math.cos(phi)
        sx = 1 if math.sin(phi) >= 0 else -1
        th0 = random.uniform(0.0, 0.45)
        skip = front > 0.55 and random.random() > fringe
        if front > 0.55 and part:
            sx = part
        if long:
            # a franja até o meio da testa; os lados cobrindo a orelha até a mandíbula; a nuca até a gola
            th1 = (1.18 + random.uniform(-0.2, 0.15) if front > 0.55 else 2.15 + random.uniform(-0.4, 0.15) if front > -0.3 else 2.25 + random.uniform(-0.35, 0.1))
            lift = random.uniform(0.0, 0.5)
        else:
            # curto e espetado: franja curta, os lados acima da orelha, a nuca curta
            th1 = (1.2 + random.uniform(-0.15, 0.08) if front > 0.55 else 1.28 + random.uniform(-0.12, 0.06) if front > -0.3 else 1.95 + random.uniform(-0.15, 0.06))
            lift = random.uniform(0.1, 0.6)
        n = 9
        pts, rad = [], []
        flick = random.uniform(-1, 1)
        for k in range(n + 1):
            t = k / n
            th = th0 + (th1 - th0) * t
            if long:
                # a mecha ondula (S) e a ponta vira para um lado; volume no alto, rente embaixo
                ph = phi + 0.16 * math.sin(t * 5 + i) * t + 0.12 * flick * t ** 3
                off = (0.026 + 0.03 * math.sin(min(t * 1.6, 1.0) * math.pi * 0.5) * (1 - t) * (1.3 - th0) + 0.03 * max(0.0, flick) * t ** 4) * H
            else:
                ph = phi + 0.1 * math.sin(i * 1.7) * t
                off = (0.016 + 0.014 * math.sin(t * math.pi) + 0.03 * t ** 3 * lift) * H
            pts.append(hp(ph, th, off))
            rad.append(((0.04 if long else 0.036) * (1 - (0.65 if long else 0.8) * t ** 1.6)) * H)
        if front > 0.55:  # a franja na frente da testa, varrida para um lado e para o outro
            for k in range(2, n + 1):
                pts[k] = pts[k] + Vector((sx * 0.03 * H * ((k - 1) / n) ** 1.5, -0.012 * H * (k - 1) / n, 0))
        if long and abs(math.sin(phi)) > 0.6:  # as pontas dos lados abrem um pouco (desgrenhado)
            for k in range(4, n + 1):
                pts[k] = pts[k] + Vector((sx * 0.012 * H * (k - 3) / 4, 0, 0))
        if not skip:
            top.append(rod(pts, rad, 6, flat=(lambda p: (p - HC).normalized(), 0.7)))
    # as pontas soltas no alto: poucas e curtas no SDOL; o topo espetado do Enigma
    for i in range(0 if long else 34):
        phi = random.uniform(-math.pi, math.pi)
        th = random.uniform(0.0, 0.8)
        p0 = hp(phi, th, 0.03 * H)
        nn = (p0 - HC).normalized()
        tip = p0 + (nn * 0.45 + Vector((math.sin(phi) * 0.35, 0.6 + 0.3 * math.cos(phi), 0.1))).normalized() * random.uniform(0.04, 0.075) * H
        top.append(rod([p0, p0.lerp(tip, 0.5), tip], [0.032 * H, 0.02 * H, 0.004 * H], 6, flat=(lambda p: (p - HC).normalized(), 0.5)))
    b.add('hair', merge(*top), mat, region='head', subdiv=0)
    return HC, hp


def braid_beads(b, hp, H, mat, bead):
    """a trancinha de SDOL: do lado ESQUERDO dele (x > 0), junto da orelha, com contas azuis"""
    p0 = hp(1.25, 1.5, 0.05 * H)
    path = [p0 + Vector((0.004 * H, -0.004 * H, -k * 0.03 * H)) for k in range(5)]
    S = Sculpt()
    for j in range(25):
        t = j / 24
        c = path[0].lerp(path[-1], t)
        for s3 in range(3):
            ang = t * 4 * math.tau + s3 * math.tau / 3
            S.ell(c + Vector((0, math.cos(ang) * 0.004 * H, 0)) + Vector((math.sin(ang) * 0.004 * H, 0, 0)), 0.0055 * H * (1 - 0.3 * t))
    b.add('braid', S.mesh(res=0.0025, smooth=1, target=900), mat, region='head', subdiv=0)
    from lib import ellipsoid
    for k, z in enumerate((0.04, 0.075, 0.11)):
        c = path[0] + Vector((0.004 * H, -0.004 * H, -z * H))
        b.add(f'bead{k}', ellipsoid(tuple(c), (0.009 * H, 0.009 * H, 0.008 * H), 10, 6), bead, region='head', subdiv=0)
