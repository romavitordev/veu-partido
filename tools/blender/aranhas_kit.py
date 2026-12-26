"""
AS ARANHAS da Floresta (O Segredo na Floresta, parte 1), modelos NOVOS (2026-12-25): as peças que a Aracnasita e as filhas dividem, porque no
cânone as pequenas são cópias dela. Nada do molde antigo (npc_aranha_lib.py) foi aproveitado.
Artes vistas na galeria da wiki antes de modelar: a do Livro de Regras, a página da graphic novel, a miniatura colossal, a do Salão Imortal
e o esboço da Cobaia 02.

Cada bicho é um conjunto de peças rígidas em juntas (empties J_*), animadas em src/models/aranhaRig.js:
  J_body › J_head › J_jaw; J_body › J_belly › J_sac; J_body › J_leg{L,R}{0..3} › J_knee… › J_foot… (o PUNHO: a mão fica chapada no chão
  enquanto o corpo passa por cima dela).
Medidas no espaço do jogo (x = esquerda do bicho, y = cima, z = frente); 1 = o corpo a 1 m do chão. O material `entalhe_*` ganha as espirais
entalhadas no jogo (src/models/entalhe.js): aqui a peça só tem a forma e a luz e sombra por vértice.
"""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

from lib import reset, material, export_glb, hex_rgb, TAU
from npc_lib import joint
from npc_sculpt_lib import vcol_material
import sculpt_lib as SL

LOTE = {}   # (junta, material) → [junta, material, verts, faces, cores]
MAT = {}
COR = {}
PALETA = dict(pele='#4a5236', funda='#0d0f0a', clara='#98a06c', casca='#2b3021', fibra='#6f7850', espinho='#12140f', osso='#8e835c',
              osso_esc='#4a3b24', boca='#4a1216', boca_esc='#12050a', lodo='#08080b', brasa='#7a1a12', gengiva='#5a2a26')


def comeca(nome, seed=5, olho='#b90a05', sinal=False, bolsa=None, alfa=0.4, **cores):
    """o que acende (olhos, símbolo) tem a cor própria quase preta: a lanterna somada ao brilho virava salmão (relatório de
    2026-12-25). O .glb leva cor × 1.4, e o jogo multiplica por 1.4 de novo (npcRig.js): por isso as cores daqui são escuras"""
    random.seed(seed)
    reset()
    LOTE.clear()
    COR.clear()
    COR.update({k: Vector(hex_rgb(v)) for k, v in {**PALETA, **cores}.items()})
    MAT.clear()
    MAT.update(entalhe=vcol_material(f'entalhe_{nome}', 0.55), pele=vcol_material(f'pele_{nome}', 0.5),
               olho=material(f'glow_olho_{nome}', '#160504', 0.2, emission=olho, strength=1.4))
    if sinal:
        MAT['sinal'] = material(f'glow_simbolo_{nome}', '#1c0503', 0.4, emission='#b40e09', strength=1.4)
    if bolsa:
        MAT['bolsa'] = material(f'bolsa_{nome}', bolsa, 0.08, alpha=alfa)
        MAT['veia'] = material(f'bolsa_veia_{nome}', '#3a1006', 0.4)
        MAT['veu'] = v = vcol_material(f'bolsa_veia_veu_{nome}', 0.4)      # a gelatina que engrossa na beira: a transparência vai por vértice
        nt = v.node_tree
        nt.links.new(next(n for n in nt.nodes if n.type == 'VERTEX_COLOR').outputs['Alpha'], next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Alpha'])
        if hasattr(v, 'blend_method'):
            v.blend_method = 'BLEND'


# ------------------------------------------------------------------ contas
def B(p):
    return Vector((p[0], -p[2], p[1]))


def G(p):
    return Vector((p.x, p.z, -p.y))


def lim(x):
    return max(0.0, min(1.0, x))


def degrau(a, b, x):
    t = lim((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a.lerp(b, lim(t))


def crista(x, n=2):
    return (0.5 + 0.5 * math.cos(x)) ** n


def ru(p, s=1.0, d=0.0):
    return noise.noise(Vector(p) * s + Vector((d, d * 1.7, d * 0.6)))


R = random.uniform


def curva(P, n):
    P = [Vector(p) for p in P]
    return [SL.catmull(P, i / (n - 1)) for i in range(n)]


def raios(rs, n):
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(rs) - 1)
        k = min(int(t), len(rs) - 2)
        out.append(rs[k] + (rs[k + 1] - rs[k]) * (t - k))
    return out


# ------------------------------------------------------------------ peças
def bota(jnt, geo, mat, cor):
    """guarda uma peça (medidas do mundo, eixos do Blender) no lote da junta; cor = função do ponto (eixos do jogo) ou uma cor"""
    V, F = geo[0], geo[1]
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in V]
    for f in F:
        if len(set(f)) == len(f):
            try:
                bm.faces.new([vs[i] for i in f])
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:  # do avesso fica preta de perto (docs/APRENDIZADO-PHOTOPHOBIA.md)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.verts.index_update()
    V2 = [v.co.copy() for v in bm.verts]
    F2 = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    L = LOTE.setdefault((jnt.name, mat), [jnt, MAT[mat], [], [], []])
    o = len(L[2])
    L[2] += V2
    L[3] += [tuple(i + o for i in f) for f in F2]
    L[4] += [cor(G(v)) if callable(cor) else cor for v in V2]
    return V2, F2


def fecha(nome, out, escala=None):
    """escala: { junta: fator } — a cabeça ou o abdômen inteiros maiores, com o que está pendurado neles"""
    bpy.context.view_layer.update()
    tot = 0
    for (jn, mk), (jnt, mat, V, F, C) in LOTE.items():
        o0 = jnt.matrix_world.translation
        me = bpy.data.meshes.new(f'P_{jn[2:]}_{mk}')
        me.from_pydata([v - o0 for v in V], [], F)
        me.update()
        me.shade_smooth()
        me.materials.append(mat)
        if mk in ('entalhe', 'pele', 'veu'):
            ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            for i, c in enumerate(C):
                ca.data[i].color = (c[0], c[1], c[2], c[3] if len(c) > 3 else 1)
            me.color_attributes.active_color = ca
        ob = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = jnt
        tot += sum(len(p.vertices) - 2 for p in me.polygons)
    for j, k in (escala or {}).items():
        j.scale = (k, k, k)
    print('PEÇA', nome, 'tris', tot, 'lotes', len(LOTE))
    export_glb(out)


def tubo(jnt, P, rs, cor, n=10, seg=7, mat='pele'):
    return bota(jnt, SL.rod([B(p) for p in curva(P, n)], raios(rs, n), seg=seg), mat, cor)


def garra(jnt, P, r, cor=None, n=6, seg=5, mat='pele'):
    """presa, garra ou espinho: grosso na base, fino na ponta; cor = (base, ponta)"""
    a, b = cor or (COR['espinho'], COR['espinho'])
    Q = curva(P, n)
    a0, L = Q[0], max(1e-6, (Q[-1] - Q[0]).length)
    return bota(jnt, SL.rod([B(p) for p in Q], [max(0.0006, r * (1 - (i / (n - 1)) ** 1.5)) for i in range(n)], seg=seg), mat, lambda p: mix(a, b, (p - a0).length / L))


def bola(jnt, c, r, mat, cor=None, seg=8, rings=6):
    from npc_lib import blob
    return bota(jnt, blob(c, r if isinstance(r, tuple) else (r, r, r), seg=seg, rings=rings), mat, cor or COR['espinho'])


def arvore(geo):
    return BVHTree.FromPolygons(geo[0], geo[1])


def colado(bvh, p, off=0.0):
    """o ponto (eixos do jogo) mais perto na superfície, afastado `off`; e a normal"""
    co, nn, _, _ = bvh.find_nearest(B(p))
    return G(co + nn * off), G(nn)


def raio(bvh, c, d):
    """de dentro para fora: onde a direção d sai da peça"""
    co, nn, _, _ = bvh.ray_cast(B(c) + B(d) * 3, -B(d))
    return (G(co), G(nn)) if co else (None, None)


def pele(p, k=0.5, ao=1.0):
    """a pele: k = relevo (0 no fundo, 1 no alto); ao escurece as dobras"""
    c = mix(COR['funda'], COR['pele'], 0.3 + k * 0.9)
    c = mix(c, COR['clara'], degrau(0.62, 1.0, k + 0.25 * ru(p, 4.0)) * 0.6)
    return mix(COR['funda'], c, ao * (0.88 + 0.25 * ru(p, 7.0, 3)))


# ------------------------------------------------------------------ A PATA: um braço comprido que acaba em mão
def pata(body, L, i, hip_p, az, alc, alto, r=0.085, y0=1.0, mao=1.0, espinhos=5, t_braco=820, t_ante=760, t_mao=1250, dedos=5, meio=0.44, mat='entalhe', garras=None, fino=0.52, res=1.0, juntas=3, liso=False,
         ombro=1.0, claro=0.0, ergue=None):
    """L: 'L' | 'R'; az: o rumo (0 = para a frente); alc: até onde a mão pisa; alto: quanto o cotovelo passa do ombro;
    juntas: 3 = ombro, cotovelo e punho; 2 = sem o punho; 1 = a pata inteira numa peça (as que vêm em bando: menos desenhos por quadro);
    ombro: engrossa o braço perto do corpo; claro: clareia a pele da pata; ergue: (altura do punho, ângulo) = a mão no ar, de palma para a frente"""
    s = 1 if L == 'L' else -1
    d = Vector((math.sin(az) * s, 0, math.cos(az)))
    lado = Vector((d.z, 0, -d.x))
    hip_p = Vector(hip_p)
    w0 = Vector((0, y0, 0)) + hip_p                      # o ombro, no mundo
    hy = 0.055 * mao + 0.02                              # a altura do punho parado
    wk = w0 + d * (alc * meio) + Vector((0, alto, 0))    # o cotovelo
    wf = Vector((w0.x, ergue[0] if ergue else hy, w0.z)) + d * alc   # o punho
    chao = wf.y - hy                                     # onde a palma assenta (0 = o chão)
    giro = Matrix.Rotation(-ergue[1], 3, lado) if ergue else Matrix.Identity(3)
    vira = lambda p: wf + giro @ (Vector(p) - wf)
    hip = joint(f'J_leg{L}{i}', tuple(hip_p), body)
    knee = joint(f'J_knee{L}{i}', tuple(wk - w0), hip) if juntas > 1 else hip
    foot = joint(f'J_foot{L}{i}', tuple(wf - wk), knee) if juntas > 2 else knee
    ax = (wk - w0).normalized()
    cima = (Vector((0, 1, 0)) - ax * ax.y).normalized()

    def cor(a, b, dobra=0.0):
        a, b = Vector(a), Vector(b)
        v = b - a

        def f(p):
            t = lim((p - a).dot(v) / v.length_squared)
            q = p - (a + v * t)
            sob = 0.5 + 0.5 * (q.normalized().y if q.length > 1e-6 else 0)   # luz de cima
            junta = 1 - 0.45 * dobra * max(degrau(0.12, 0.0, t), degrau(0.88, 1.0, t))
            return pele(p, claro + 0.28 + 0.5 * sob + 0.25 * ru(p, 9), junta)
        return f

    def tendao(a, b, n):
        a, b = Vector(a), Vector(b)
        v = (b - a).normalized()
        e = v.orthogonal().normalized()
        f = v.cross(e)

        def g(q):
            p = G(q)
            t = (p - a).dot(v)
            o = p - a - v * t
            return r * (0.13 * (crista(n * math.atan2(o.dot(f), o.dot(e)) + t * 7 + 1.2 * ru(p, 7), 1) - 0.5) + 0.1 * ru(p, 13 * 0.085 / r))
        return g

    # o BRAÇO: ombro cheio, um aperto, o músculo, e o cotovelo
    S = SL.Clay(0.035)
    m1, m2 = w0.lerp(wk, 0.34) + cima * r * 0.55, w0.lerp(wk, 0.7) + cima * r * 0.45
    S.chain([B(x) for x in curva([w0, m1, m2, wk], 9)], raios([r * 1.22 * ombro, r * 1.12 * ombro, r * 0.8 * (1 + ombro) / 2, r * 1.1, r * 0.86, r * 0.78], 9))
    S.ell(B(wk), r * 0.98, k=0.03)
    S.ell(B(w0.lerp(wk, 0.45) - cima * r * 0.3 + lado * r * 0.2), (r * 0.7, r * 0.7, r * 1.3), dir=B(ax), k=0.05)
    braco = bota(hip, S.mesh(res=0.0135 * res, smooth=1, disp=tendao(w0, wk, 5), target=t_braco), mat, cor(w0, wk, 1))
    # o ANTEBRAÇO: grosso perto do cotovelo, fino no punho
    fx = (wf - wk).normalized()
    fora = (d - fx * d.dot(fx)).normalized()
    S = SL.Clay(0.03)
    S.chain([B(x) for x in curva([wk, wk.lerp(wf, 0.3) + fora * r * 0.8, wk.lerp(wf, 0.72) + fora * r * 0.35, wf + Vector((0, 0.012 * mao, 0))], 9)], raios([r * 0.88, r * 1.14, r * 1.0, r * 0.72, r * fino, r * fino * 0.92], 9))
    S.ell(B(wk + fora * r * 0.35 + Vector((0, r * 0.25, 0))), r * 0.7, k=0.03)   # o osso do cotovelo
    ante = bota(knee, S.mesh(res=0.0125 * res, smooth=1, disp=tendao(wk, wf, 4), target=t_ante), mat, cor(wk, wf, 1))
    # os ESPINHOS do cotovelo, para cima e para trás (a silhueta da arte)
    for q in range(espinhos):
        a = (q - (espinhos - 1) / 2) * 0.55
        g = (Vector((0, 1, 0)) * 1.0 + d * 0.5 + lado * math.sin(a) * 1.1 + Vector((R(-0.15, 0.15), 0, R(-0.15, 0.15)))).normalized()
        b = wk + g * r * 0.55 - ax * r * 0.4 * q
        Lh = R(2.4, 4.4) * r * (1.25 if q == espinhos // 2 else 0.8)
        garra(knee if q % 2 else hip, [b, b + g * Lh * 0.5 + d * 0.01, b + g * Lh - d * Lh * 0.25], r * 0.32, (COR['casca'], COR['espinho']), n=5, seg=4)
    for q in range(max(0, espinhos - 1) if not liso else 0):   # e os miúdos, ao longo do antebraço
        t = 0.2 + 0.62 * q / max(1, espinhos - 1)
        b = wk.lerp(wf, t) + fora * r * 0.85
        g = (fora + Vector((0, 0.55, 0)) + lado * R(-0.6, 0.6)).normalized()
        garra(knee, [b, b + g * r * 0.8, b + g * r * R(1.2, 2.2) + Vector((0, r * 0.4, 0))], r * 0.2, (COR['casca'], COR['espinho']), n=4, seg=4)
    # a MÃO, aberta no chão: palma, dedos com nós e garras
    k = 0.085 * mao
    S = SL.Clay(0.02 * mao)
    palma = wf + d * k * 0.62 + Vector((0, -0.012 * mao, 0))
    S.ell(B(wf), k * 0.52)
    S.ell(B(palma), (k * 0.92, k * 0.92, k * 0.42), k=0.03 * mao)
    pontas = []
    for q in range(dedos):
        u = (q - (dedos - 1) / 2) / ((dedos - 1) / 2)
        pol = dedos >= 5 and q == (0 if s > 0 else dedos - 1)      # o polegar, para dentro
        dd = (d * math.cos(u * 0.78) + lado * math.sin(u * 0.78)).normalized()
        if pol:
            dd = (d * 0.12 + lado * math.copysign(1, u)).normalized()
        Lq = mao * (0.17 if pol else 0.31 - 0.07 * abs(u) ** 2)
        a = palma + dd * k * 0.55
        n1 = a + dd * Lq * 0.4 + Vector((0, 0.062 * mao * (0.7 if pol else 1), 0))
        n2 = a + dd * Lq * 0.78 + Vector((0, 0.012 * mao, 0))
        e = Vector((a.x, chao + 0.016 * mao, a.z)) + dd * Lq
        S.chain([B(palma + dd * k * 0.2), B(a), B(n1), B(n2), B(e)], [k * 0.34, k * 0.29, k * 0.27, k * 0.21, k * 0.15], k=0.014 * mao)
        S.ell(B(n1), k * 0.31, k=0.012 * mao)
        S.ell(B(n2), k * 0.245, k=0.012 * mao)
        pontas.append((e, dd))
    volta = giro.transposed()

    def cor_mao(p):
        h = lim(((wf + volta @ (p - wf)).y - chao - 0.01) / (hy + 0.03))
        c = pele(p, claro + 0.15 + 0.6 * h + 0.2 * ru(p, 12), 0.7 + 0.3 * h)
        return mix(c, COR['mao'] * (0.35 + 0.35 * h), 0.5) if 'mao' in COR else c
    V, F = S.mesh(res=0.0092 * mao * res, smooth=1, disp=lambda v: 0.0035 * mao * ru(G(v), 26 / mao), target=t_mao)[:2]
    bota(foot, ([B(vira(G(Vector(v)))) for v in V], F), mat, cor_mao)
    gc = garras or (COR['osso_esc'], COR['osso'])
    for e, dd in pontas:
        garra(foot, [vira(p) for p in (e - dd * 0.012 * mao, e + dd * 0.035 * mao + Vector((0, 0.012 * mao, 0)), e + dd * 0.085 * mao + Vector((0, -0.012 * mao, 0)))], 0.0135 * mao, gc, n=5, seg=5)
    return dict(hip=hip, knee=knee, foot=foot, w0=w0, wk=wk, wf=wf, d=d, braco=braco, ante=ante)


# ------------------------------------------------------------------ os dentes e o Lodo
def dentes(jnt, arco, n, baixo, compr, grosso, cor=None, torto=0.012, para=None, seg=5):
    """uma fileira de presas ao longo de `arco` (pontos); baixo = a direção em que crescem"""
    Q = curva(arco, n)
    baixo = Vector(baixo).normalized()
    for i, b in enumerate(Q):
        t = i / (n - 1) * 2 - 1
        Lh = compr * (0.55 + 0.6 * (1 - t * t)) * (1.0 if i % 3 == 0 else 0.62 if i % 3 == 1 else 0.8) * R(0.85, 1.15)
        g = (baixo + Vector((R(-1, 1), 0, R(-1, 1))) * torto * 12).normalized()
        dentro = (Vector(para) - b).normalized() * Lh * 0.22 if para else Vector((0, 0, 0))
        garra(jnt, [b - g * grosso * 0.8, b + g * Lh * 0.5 - dentro * 0.4, b + g * Lh + dentro], grosso * (0.7 + 0.4 * Lh / compr), cor or (COR['osso_esc'], COR['osso']), n=6 if seg > 4 else 4, seg=seg)


def pinga(jnt, P, lo=0.05, hi=0.16, r=0.009):
    """fios de Lodo com a gota na ponta: a base se espalha na pele, o fio afina, e quase todos são curtos (um ou outro escorre até embaixo)"""
    for i, p in enumerate(P):
        p, q = Vector(p), r * R(0.75, 1.5)
        Lh, w = 0.6 * (lo + (hi - lo) * (1.0 if i % 4 == 0 else R(0, 0.75) ** 2)), R(-0.02, 0.02)
        tubo(jnt, [p + Vector((0, q * 1.2, 0)), p + Vector((w * 0.3, -Lh * 0.18, 0)), p + Vector((w, -Lh * 0.55, 0)), p + Vector((w * 1.2, -Lh * 0.86, 0)), p + Vector((w * 1.2, -Lh, 0)), p + Vector((w * 1.2, -Lh - q * 1.5, 0))],
             [q * 2.0, q * 0.85, q * 0.34, q * 0.42, q * 1.05, 0.0006], COR['lodo'], n=9, seg=5)


# ------------------------------------------------------------------ AS FILHAS: cópias menores dela, cada uma com um jeito
AZ = (0.42, 1.12, 1.98, 2.68)   # os rumos que o jogo supõe para as que não têm cotovelo (src/models/aranhaRig.js)


def cabeca(head, jaw, H, k, olhos, nd=13, dl=0.075, q=1.0, palpo=1.0, boca=1.0, mat='pele', sobra=None):
    """a cabeça de família: baixa e larga, boca aberta de presas; olhos = [(x, y, z, raio)] de um lado (vazio: cega)"""
    p = lambda x, y, z: H + Vector((x, y, z)) * k
    S = SL.Clay(0.04 * k)
    S.ell(B(p(0, 0.02, 0.075)), (0.175 * k, 0.17 * k, 0.108 * k))
    S.ell(B(p(0, 0.055, 0.17)), (0.122 * k, 0.1 * k, 0.07 * k))
    S.ell(B(p(0, -0.004, 0.225)), (0.1 * k * boca, 0.055 * k, 0.042 * k))
    for s in (1, -1):
        S.chain([B(p(s * 0.04, 0.072, 0.255)), B(p(s * 0.105, 0.1, 0.205)), B(p(s * 0.165, 0.125, 0.09))], [0.02 * k, 0.024 * k, 0.014 * k], k=0.024 * k)
        S.ell(B(p(s * 0.15 * boca, -0.03, 0.1)), 0.055 * k, k=0.03 * k)
        for x, y, z, r in olhos:
            S.ell(B(p(s * x, y, z + 0.003)), r * k * 1.4, neg=True, k=0.01 * k)
    if sobra:
        sobra(S, p)
    S.ell(B(p(0, -0.095, 0.165)), (0.135 * k * boca, 0.15 * k, 0.07 * k), neg=True, k=0.024 * k)

    def cor(v):
        e = (v - H) / k
        c = pele(v, 0.25 + 0.65 * degrau(-0.02, 0.14, e.y) + 0.25 * ru(v, 10 / k), 0.55 + 0.45 * degrau(-0.07, 0.04, e.y))
        c = mix(c, mix(COR['boca'], COR['boca_esc'], degrau(0.2, 0.06, e.z)), degrau(-0.016, -0.045, e.y) * degrau(0.0, 0.07, e.z) * degrau(0.165 * boca, 0.12 * boca, abs(e.x)))
        for x, y, z, r in olhos:
            c = mix(c, COR['funda'], degrau(2.4, 1.1, (e - Vector((math.copysign(x, e.x), y, z))).length / r) * 0.8)
        return c
    bota(head, S.mesh(res=0.0092 * k * (1.0 if q > 0.6 else 1.5), smooth=1, disp=lambda v: 0.005 * k * ru(G(v), 20 / k), target=int(2300 * q)), mat, cor)
    for s in (1, -1):
        for x, y, z, r in olhos:
            bola(head, p(s * x, y, z), (r * k, r * k * 0.86, r * k), 'olho', seg=8 if q > 0.6 else 6, rings=6 if q > 0.6 else 4)
    ns, a = 5 if q > 0.6 else 3, 1.4
    arc = lambda y, w, z, n=9: [p(w * boca * math.sin(t), y, z * math.cos(t) + 0.04) for t in [(-1 + 2 * i / (n - 1)) * a for i in range(n)]]
    dentes(head, arc(-0.042, 0.142, 0.205), nd, (0, -1, 0.08), dl * k, 0.0078 * k, para=p(0, -0.17, 0.1), seg=ns)
    if q > 0.6:
        dentes(head, arc(-0.04, 0.112, 0.162), nd * 2 // 3, (0, -1, 0), dl * k * 0.7, 0.007 * k, para=p(0, -0.17, 0.07), seg=ns)
    S = SL.Clay(0.024 * k)
    w = boca
    S.chain([B(p(*v)) for v in ((0.152 * w, -0.05, 0.035), (0.14 * w, -0.1, 0.13), (0.08 * w, -0.125, 0.205), (0, -0.132, 0.228), (-0.08 * w, -0.125, 0.205), (-0.14 * w, -0.1, 0.13), (-0.152 * w, -0.05, 0.035))], 0.028 * k)
    S.ell(B(p(0, -0.124, 0.115)), (0.112 * k * w, 0.105 * k, 0.021 * k))
    if q > 0.6:
        S.chain([B(p(0, -0.102, 0.065)), B(p(0.008, -0.092, 0.135)), B(p(0, -0.102, 0.2))], [0.036 * k, 0.032 * k, 0.016 * k], k=0.01 * k)
    bota(jaw, S.mesh(res=0.0095 * k * (1.0 if q > 0.6 else 1.4), smooth=1, target=int(850 * q)), mat,
         lambda v: mix(pele(v, 0.45, 0.7), COR['boca'], degrau(-0.128, -0.108, ((v - H) / k).y) * degrau(0.12 * w, 0.1 * w, abs(((v - H) / k).x)) * degrau(0.215, 0.185, ((v - H) / k).z)))
    dentes(jaw, [p(0.141 * w * math.sin(t), -0.104, 0.188 * math.cos(t) + 0.04) for t in [(-1 + 2 * i / 8) * a for i in range(9)]], nd - 2, (0, 1, 0.08), dl * k * 0.85, 0.0074 * k, para=p(0, 0.02, 0.08), seg=ns)
    for s in (1, -1) if palpo else ():
        P = [p(s * x, y, z) for x, y, z in ((0.15 * w, -0.035, 0.1), (0.215 * w, 0.005, 0.2), (0.215 * w, -0.08, 0.3), (0.13 * w, -0.08 - 0.13 * palpo, 0.31))]
        tubo(head, P[:4], [0.034 * k, 0.032 * k, 0.024 * k, 0.012 * k], lambda v: pele(v, 0.45 + 0.3 * ru(v, 14 / k)), n=8 if q > 0.6 else 6, seg=7 if q > 0.6 else 5, mat=mat)
        garra(head, [P[3] + (P[2] - P[3]) * 0.05, P[3] + Vector((-s * 0.02, -0.04, 0)) * k * palpo, P[3] + Vector((-s * 0.055, -0.075, -0.03)) * k * palpo], 0.013 * k, (COR['espinho'], COR['osso_esc']), n=5, seg=ns)


def tronco(body, q, ombros, r=(0.2, 0.3, 0.13), y0=1.0, fim=Vector((0, 1.09, -0.4)), espinhos=9, mat='entalhe'):
    """a couraça: os ombros (onde nascem as patas) e o fio de carne até o abdômen"""
    S = SL.Clay(0.07)
    S.ell(B((0, y0, 0)), r)
    S.ell(B((0, y0 + r[2] * 0.45, r[1] * 0.1)), (r[0] * 0.66, r[1] * 0.7, r[2] * 0.8))
    S.ell(B((0, y0, r[1] * 0.85)), (r[0] * 0.62, r[1] * 0.35, r[2] * 0.75))
    S.chain([B((0, y0 + 0.01, -r[1] * 0.75)), B(fim)], [r[2] * 0.85, r[2] * 0.7])
    for x, y, z, rr in ombros:
        for s in (1, -1):
            S.ell(B((x * s, y0 + y, z)), rr, k=0.04)
    geo = bota(body, S.mesh(res=0.0135 if q > 0.6 else 0.02, smooth=1, disp=lambda v: 0.008 * ru(G(v), 13), target=int(1700 * q)), mat, lambda p: pele(p, 0.3 + 0.55 * degrau(y0 - 0.1, y0 + r[2], p.y) + 0.2 * ru(p, 8), 0.6 + 0.4 * degrau(y0 - r[2], y0, p.y)))
    T = arvore(geo)
    for i in range(espinhos):
        a = (i - (espinhos - 1) / 2) / max(1, espinhos) * 2.3
        d = Vector((math.sin(a) * 0.8, 0.75, -math.cos(a) * 0.55)).normalized()
        b, n = raio(T, Vector((0, y0 + 0.02, -0.04)), d)
        if b:
            Lh = R(0.08, 0.19)
            garra(body, [b - d * 0.02, b + d * Lh * 0.5, b + d * Lh + Vector((0, 0.01, -Lh * 0.35))], 0.014, (COR['casca'], COR['espinho']), n=5, seg=4)
    return T


def abdomen(belly, C, r, q, giros=8, roda=5.0, eixo=(0, 0.35, 0.94), fundo=0.03, espinhos=20, comp=(0.12, 0.32), mat='entalhe', extra=None, cor=None, liga=None, lodo=0.8, liso=None):
    """o abdômen, com as dobras que rodam em volta do eixo; extra(S) soma formas; liso(p) = 0..1 apaga as dobras ali; devolve a superfície"""
    C, E = Vector(C), Vector(eixo).normalized()
    l = Vector((1, 0, 0))
    u = E.cross(l) if E.cross(l).y > 0 else l.cross(E)

    def dob(p):
        d = (p - C).normalized()
        th, ph = math.acos(max(-1, min(1, d.dot(E)))), math.atan2(d.dot(u), d.dot(l))
        k = crista(ph * giros + th * roda + 0.7 * ru(p, 3.5), 1) * degrau(0.25, 0.6, th)
        return (k + (0.5 - k) * liso(p) if liso else k), th
    S = SL.Clay(0.1)
    S.ell(B(C), (r[0], r[2], r[1]))
    if liga:
        S.chain([B(liga[0]), B(liga[1])], [0.075, 0.13])
    if extra:
        extra(S)

    def cor_(p):
        d, th = dob(p)
        c = pele(p, 0.08 + 0.7 * d + 0.25 * degrau(C.y - r[1], C.y + r[1], p.y), 0.6 + 0.4 * degrau(C.y - r[1], C.y, p.y))
        c = mix(c, COR['lodo'], lodo * lim(1.6 * ru(p, 3.0, 5) - 0.15 + 0.4 * degrau(C.y, C.y - r[1], p.y)))
        return cor(p, c) if cor else c
    geo = bota(belly, S.mesh(res=0.016 if q > 0.6 else 0.026, smooth=1, disp=lambda v: fundo * (dob(G(v))[0] - 0.45) + 0.006 * ru(G(v), 11), target=int(2600 * q)), mat, cor_)
    T = arvore(geo)
    for i in range(espinhos):
        a, th = R(-0.15, math.pi + 0.15), R(0.75, 2.2)
        d = (E * math.cos(th) + (l * math.cos(a) + u * math.sin(a)) * math.sin(th)).normalized()
        b, n = raio(T, C, d)
        if not b or n.y < -0.1:
            continue
        Lh = R(*comp)
        g = (n + Vector((0, 0.3, -0.4))).normalized()
        garra(belly, [b - g * 0.02, b + g * Lh * 0.5, b + g * Lh + Vector((0, -Lh * 0.08, -Lh * 0.2))], 0.009 + 0.02 * Lh, (COR['casca'], COR['espinho']), n=5, seg=4)
    return T
