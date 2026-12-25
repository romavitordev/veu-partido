"""O que os irmãos LUKIC (Boris e Damir) têm em comum: o BROCHE da família (o círculo atravessado pelo L e pelo 7) e a ESCRITA
sérvia tatuada na pele (textura escrita_lukic). Artes: "Miniatura Boris Lukic em Calamidade" e "Miniatura Damir Lukic em Calamidade"."""
from corpo_lib import *


def broche(C, nome, T, a, z, r, cor='#b9bcc2', off=0.016):
    H = C.H
    c = C.sup(T, a, z, off)
    n = (D(a) + UP * 0.25).normalized()
    u = UP.cross(n).normalized()  # a esquerda do personagem
    v = n.cross(u)
    q = lambda x, y: c + (u * x + v * y) * r * H
    f = (lambda p: n, 0.55)
    C.vc(nome, merge(rod([q(math.cos(t), math.sin(t)) for t in [i / 22 * TAU for i in range(23)]], 0.17 * r * H, 6, caps=False, flat=f),
                     rod([q(-0.3, 1.25), q(-0.3, -0.42), q(0.55, -0.42)], 0.16 * r * H, 5, flat=f),
                     rod([q(-0.62, 0.42), q(0.34, 0.42), q(0.06, -1.3)], 0.16 * r * H, 5, flat=f)), cor, 'metal', C.WC, var=0.0, forte=0.3)


def escrita(C, nome, side, t0, t1, mat, a0=0.0, a1=TAU, mao=False, off=0.0016):
    """a pele escrita: uma luva finíssima por cima do antebraço (t0..t1, 0,5 = cotovelo, 1 = punho) ou das costas da mão"""
    H, sk = C.H, C.sk
    e, h = sk['e' + side], sk['hand' + side]
    tem = lambda n: any(o.name == n for o in C.b.parts)
    T = arvores(*[C.part(n) for n in ('hand' + side, *(() if mao else ('pele' + side, 'arm' + side))) if tem(n)])
    rows = []
    for i in range(9):
        t = t0 + (t1 - t0) * i / 8
        q = h - UP * t * H if mao else e.lerp(h, t * 2 - 1)
        r_ = (0.05 if mao else 0.049) * H  # o raio que não acha pele fica no raio do punho
        c_ = Vector((q.x, q.y, q.z))
        rows.append([(lambda v, a: v if 0.02 * H < (v - c_).length < 0.075 * H else c_ + D(a) * r_)(C.sup(T, a0 + (a1 - a0) * j / 20, (q.z - C.hz) / H, off, (q.x, q.y)), a0 + (a1 - a0) * j / 20) for j in range(21)])
    return C.b.add(nome, shell_grid(rows, 0.0015 * H), mat, region='body', subdiv=0, weight_fn=lambda p, k='arm' + side: auto_weights(sk, p, k))
