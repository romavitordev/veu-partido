"""
A ARMADURA DO FERREIRO (chefe da Caverna Central, pve/cavernaFights.js) — public/npcs/armadura_ferreiro.glb.
Cânone (wiki, "O Ferreiro"): peitoral e braceletes de metal, feitos por ele. PROPOSTA: o resto do conjunto para a luta —
ombreiras de três lâminas, gola, escarcelas e grevas, no mesmo ferro batido, com rebite e filete de latão. Nenhum Símbolo do
lado de fora: ele esconde a espiral debaixo do peitoral.
Medidas no corpo dele em repouso (2,2 m, pés na origem): o jogo prende cada junta J_* no osso certo e ela sai voando ao quebrar.
"""
import sys, os, math
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, noise
from lib import reset, material, export_glb
from npc_lib import joint, finish, add, rod, blob, T
reset()
iron = material('ferro_batido', '#565b62', 0.45, metal=0.7)
dark = material('ferro_escuro', '#33363b', 0.5, metal=0.6)
brass = material('latao_filete', '#9a7436', 0.4, metal=0.6)
strap = material('tira_armadura', '#3a2416', 0.8)
root = joint('J_body', (0, 0, 0))
J = {k: joint('J_' + k, (0, 0, 0), root) for k in ('chest', 'shL', 'shR', 'armL', 'armR', 'legL', 'legR', 'hips')}


def lerp(a, b, t):
    return a + (b - a) * t


def plate(j, name, fn, nu, nv, mat, th=0.014, trim=None, rivets=0):
    """placa grossa pela superfície fn(u, v): frente martelada, verso, borda; filete na barra de baixo (v = 1) e rebites"""
    P = [[Vector(fn(u / nu, v / nv)) for v in range(nv + 1)] for u in range(nu + 1)]
    V, F, U = [], [], []
    N = {}
    for u in range(nu + 1):
        for v in range(nv + 1):
            a = P[min(u + 1, nu)][v] - P[max(u - 1, 0)][v]
            b = P[u][min(v + 1, nv)] - P[u][max(v - 1, 0)]
            n = a.cross(b)
            N[u, v] = n.normalized() if n.length > 1e-9 else Vector((0, 1, 0))
    mid = P[nu // 2][nv // 2]
    axis = fn.axis if hasattr(fn, 'axis') else Vector((0, mid.y, 0))
    s = 1 if N[nu // 2, nv // 2].dot(mid - Vector(axis)) > 0 else -1
    for side in (1, 0):
        for u in range(nu + 1):
            for v in range(nv + 1):
                p = P[u][v] + N[u, v] * s * th * side
                if side and 0 < u < nu and 0 < v < nv:
                    p += N[u, v] * s * 0.006 * noise.noise(p * 26)
                V.append(tuple(T(*p)))
                U.append((u / nu, v / nv))
    W = nv + 1
    O = (nu + 1) * W
    q = lambda *f: F.append(f if s > 0 else f[::-1])
    for u in range(nu):
        for v in range(nv):
            a = u * W + v
            q(a, a + W, a + W + 1, a + 1)
            q(O + a, O + a + 1, O + a + W + 1, O + a + W)
    rim = [(u, 0) for u in range(nu)] + [(nu, v) for v in range(nv)] + [(u, nv) for u in range(nu, 0, -1)] + [(0, v) for v in range(nv, 0, -1)]
    for i in range(len(rim)):
        a, b = rim[i], rim[(i + 1) % len(rim)]
        ia, ib = a[0] * W + a[1], b[0] * W + b[1]
        q(ia, O + ia, O + ib, ib)
    add(j, name, (V, F, U), mat)
    out = lambda u, v, k=th: tuple(P[u][v] + N[u, v] * s * k)
    if trim:
        add(j, name + '_filete', rod([out(u, nv) for u in range(nu + 1)], 0.011, seg=6), trim)
    for i in range(rivets):
        u = round(lerp(1, nu - 1, i / max(1, rivets - 1)))
        add(j, f'{name}_reb{i}', blob(out(u, max(1, nv - 2), th + 0.002), (0.014, 0.014, 0.014), 7, 5), brass)


def cyl(cx, cz, y0, y1, r0, r1, a0, a1, flat=1.0, ridge=0.0, ax=0.0):
    """pedaço de tronco de cone em volta de (cx, cz): a em graus, 0 = frente; ridge: quina no meio"""
    def f(u, v):
        a = math.radians(lerp(a0, a1, u))
        r = lerp(r0, r1, v) + ridge * max(0, 1 - abs(u - 0.5) * 5)
        return (cx + math.sin(a) * r, lerp(y0, y1, v), cz + math.cos(a) * r * flat)
    f.axis = (cx, (y0 + y1) / 2, cz)
    return f


# ---------------------------------------------------------------- o peito: a placa por cima do peitoral, três cintas e a gola
def breast(u, v):
    a = math.radians(lerp(-72, 72, u))
    y = lerp(1.95, 1.36, v)
    w = 1 + 0.07 * math.sin(math.pi * min(1, v * 1.15)) - 0.13 * v
    cut = 0.055 * max(0, 1 - abs(u - 0.5) * 3.4) * (1 - v)  # o decote
    return (math.sin(a) * 0.375 * w, y - cut, math.cos(a) * 0.375 * w + 0.03 * max(0, 1 - abs(u - 0.5) * 6) + 0.01)


breast.axis = (0, 1.65, 0)
plate(J['chest'], 'peito', breast, 26, 14, iron, 0.02, brass, 7)
back = cyl(0, 0, 1.95, 1.38, 0.365, 0.33, 108, 252, 0.98)
plate(J['chest'], 'costas', back, 22, 10, dark, 0.018, brass, 6)
for k, y in enumerate((1.62, 1.5, 1.4)):
    r = 0.408 - k * 0.012
    plate(J['chest'], f'cinta{k}', cyl(0, 0.01, y + 0.028, y - 0.028, r, r - 0.006, -66, 66, 1.0, 0.024), 24, 2, dark, 0.012)
    for s in (-1, 1):
        for a in (22, 48):
            t = math.radians(a) * s
            add(J['chest'], f'cr{k}{s}{a}', blob((math.sin(t) * (r + 0.013), y, math.cos(t) * (r + 0.013) + 0.01), (0.013, 0.013, 0.013), 7, 5), brass)
for s in (-1, 1):
    add(J['chest'], f'tira{s}', rod([(s * 0.3, 1.9, 0.24), (s * 0.31, 1.98, 0.08), (s * 0.31, 1.98, -0.08), (s * 0.29, 1.9, -0.24)], 0.034, seg=8, flat=0.3), strap)
    add(J['chest'], f'lado{s}', rod([(s * 0.36, 1.56, 0.12), (s * 0.375, 1.56, 0), (s * 0.35, 1.56, -0.12)], 0.03, seg=8, flat=0.3), strap)
plate(J['chest'], 'gola', cyl(0, -0.01, 2.09, 1.95, 0.225, 0.3, 62, 298), 26, 4, iron, 0.016, brass, 0)

# ---------------------------------------------------------------- por lado
for s, L in ((1, 'L'), (-1, 'R')):
    c = Vector((s * 0.455, 1.86, 0))

    def lame(p0, p1, R, drop):
        def f(u, v):  # em volta do ombro: u anda da frente para trás, v desce
            az = math.radians(lerp(-98, 98, u))
            po = math.radians(lerp(p0, p1, v))
            return (c.x + s * (math.sin(po) * math.cos(az) * R * 1.0 - 0.03), c.y - drop + math.cos(po) * R * 0.92, c.z + math.sin(po) * math.sin(az) * R * 1.06)
        f.axis = tuple(c)
        return f
    plate(J['sh' + L], 'ombro2', lame(74, 108, 0.235, 0.085), 20, 4, dark, 0.014, brass, 5)
    plate(J['sh' + L], 'ombro1', lame(48, 88, 0.25, 0.04), 20, 5, iron, 0.015, brass, 5)
    plate(J['sh' + L], 'ombro0', lame(6, 66, 0.268, 0.0), 20, 8, iron, 0.018, brass, 0)
    add(J['sh' + L], 'crista', rod([(c.x - s * 0.12, c.y + 0.2, 0.2), (c.x - s * 0.1, c.y + 0.31, 0.08), (c.x - s * 0.1, c.y + 0.33, -0.05), (c.x - s * 0.12, c.y + 0.22, -0.2)], [0.02, 0.05, 0.05, 0.02], seg=8, flat=0.35), iron)
    add(J['sh' + L], 'boss', blob((c.x + s * 0.17, c.y + 0.17, 0), (0.045, 0.045, 0.045), 12, 8), brass)

    ax = s * 0.451  # a manopla: o punho largo no cotovelo e três cintas
    plate(J['arm' + L], 'manopla', cyl(ax, 0, 1.49, 1.2, 0.158, 0.118, -178, 178), 26, 8, iron, 0.014, brass, 0)
    plate(J['arm' + L], 'punho', cyl(ax, 0, 1.55, 1.45, 0.2, 0.16, -178, 178), 26, 3, dark, 0.014, None, 0)
    for k in range(3):
        y = 1.41 - k * 0.075
        r = lerp(0.158, 0.118, (1.49 - y) / 0.29) + 0.014
        add(J['arm' + L], f'cinta{k}', rod([(ax + math.sin(i / 20 * math.tau) * r, y, math.cos(i / 20 * math.tau) * r) for i in range(21)], 0.012, seg=6), dark)
    for k in range(4):
        a = math.radians(-60 + k * 40) * s
        add(J['arm' + L], f'r{k}', blob((ax + s * math.cos(a) * 0.196, 1.5, math.sin(a) * 0.196), (0.013, 0.013, 0.013), 7, 5), brass)

    lx = s * 0.137  # a greva e a joelheira
    plate(J['leg' + L], 'greva', cyl(lx, 0.0, 0.56, 0.13, 0.165, 0.128, -88, 88, 1.0, 0.016), 18, 9, iron, 0.014, brass, 3)
    add(J['leg' + L], 'joelho', blob((lx, 0.6, 0.12), (0.115, 0.105, 0.075), 16, 10), dark)
    add(J['leg' + L], 'joelhob', blob((lx, 0.6, 0.19), (0.03, 0.03, 0.02), 10, 6), brass)

for k, a in enumerate((28, -28, 78, -78, 180)):  # as escarcelas: abertas embaixo para a perna andar
    w = 23 if abs(a) < 170 else 34
    for q in range(2):
        r = 0.345 + q * 0.035
        plate(J['hips'], f'esc{k}{q}', cyl(0, 0, 1.17 - q * 0.13, 1.02 - q * 0.13, r + 0.012, r + 0.042, a - w, a + w), 9, 4, dark if q else iron, 0.013, brass, 3 if q else 0)
finish()
export_glb(sys.argv[sys.argv.index('--') + 1])
