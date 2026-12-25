import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob, spread

PAL = {'bn_soup': '#57271c', 'bn_soup2': '#874d3d', 'bn_drop': '#c94a2c',
       'bn_noo': '#fbf6ea', 'bn_noo2': '#d9c9b0', 'bn_gap': '#8d6a56',
       'bn_pork': '#b8937c', 'bn_pork2': '#5e3d31', 'bn_pork3': '#8a6757', 'bn_fat': '#e2cdb9',
       'bn_ball': '#b79a87', 'bn_ball2': '#5f4034', 'bn_ball3': '#d6bfae', 'bn_ball4': '#8e6e5e',
       'bn_leaf': '#7fae3c', 'bn_leaf2': '#4d7420', 'bn_leaf3': '#cfe39a',
       'bn_gar': '#dc9647', 'bn_gar2': '#9a5638', 'bn_gar3': '#fadda0'}


def pork(x, y, a, p, lo, s=1):
    "a thin slice of boiled pork: broad, uneven, a pale fat edge on top"
    d = 'M-27 5L-25 -7Q-23 -12 -17 -12L-6 -15L5 -13L18 -15Q25 -14 26 -7L28 3Q27 10 19 11L7 14L-6 12L-19 14Q-27 13 -27 5Z'
    o = T(1, 4, 0, P(d, p['bn_pork2'])) + S(d, p['bn_pork2'], 2.4 if not lo else 3.4) + P(d, p['bn_pork'])
    o += S('M-24.500 -4Q-23 -10 -17 -10L-6 -12.500L5 -10.500L17 -12.500Q23 -12 24 -6', p['bn_fat'], 4.5 if not lo else 6)
    o += S('M-17 1Q-4 -5 6 -2T20 -2M-14 8Q-2 3 14 6' if not lo else 'M-15 4Q-2 -3 16 2', p['bn_pork3'], 2.4 if not lo else 3.6)
    return T(x, y, a, o, s)


def ball(x, y, r, p, lo, i=0):
    "a pork ball: grey-brown, not quite round, a rough skin with small pits"
    o = P(wob(x, y, r * 1.03, r, i + 3, 13, .03, .025), p['bn_ball2']) + P(wob(x - r * .07, y - r * .11, r * .92, r * .88, i + 3, 13, .03, .025), p['bn_ball'])
    o += P(wob(x - r * .26, y - r * .36, r * .46, r * .32, i + 5, 7, .12), p['bn_ball3'])
    L = ((.5, -.3, .13), (.62, .12, .1), (.3, .02, .08), (-.62, .12, .1), (-.3, .62, .13), (.16, .5, .09)) if not lo else ((.52, -.1, .16), (-.4, .46, .16))
    return o + ''.join(E(x + r * a, y + r * b, r * q * 1.25, r * q * .9, p['bn_ball4'], 40 * k) for k, (a, b, q) in enumerate(L))


def crackling(x, y, p, lo, s=1):
    "one small heap of crisp pork crackling and fried garlic"
    L = ((-9, 2, 10, 7.5), (9, 3, 10, 7.5), (0, -5, 10, 8)) if not lo else ((-9, 2, 12, 9), (9, 0, 12, 10))
    o = ''.join(P(wob(a + .8, b + 2.6, u, v, k + 2, 10, .1, .13), p['bn_gar2']) + P(wob(a, b, u, v, k + 2, 10, .1, .13), p['bn_gar'])
                + S(f'M{a - 4} {b - 1}Q{a - 1} {b - 4} {a + 3} {b - 3}', p['bn_gar3'], 2.2 if not lo else 3) for k, (a, b, u, v) in enumerate(L))
    return G('Fried garlic', T(x, y, 0, o, s))


def onion(L, p, lo):
    "chopped spring onion: small green rings"
    w, r = (2.6, 3.2) if not lo else (3.6, 4)
    o = lambda c, d: ''.join(f'<ellipse cx="{x}" cy="{y + d}" rx="{r}" ry="{f1(r * .75)}" fill="none" stroke="{p[c]}" stroke-width="{w}"/>' for x, y in L)
    return G('Spring onion', o('bn_leaf2', 1.4), o('bn_leaf', 0))


def leaf(x, y, a, p, lo, s=1):
    d = 'M0 0C6 -12 24 -14 40 -2C28 11 8 11 0 0Z'
    return T(x, y, a, T(.5, 3, 0, P(d, p['bn_leaf2'])) + P(d, p['bn_leaf'])
             + S('M3 0Q18 -3 33 -2' + ('' if lo else 'M12 -1L17 -6M20 -2L25 -6M14 -1L20 4M22 -2L28 2'), p['bn_leaf3'], 1.8 if not lo else 2.6), s)


def skein(pts, n, w, gap, p):
    "n noodles side by side along one smooth line, dark between them"
    L = []
    m = len(pts)
    for k in range(-1, m):                  # a smooth line through the points
        a, b, c, d = (pts[max(0, min(m - 1, k + q))] for q in (-1, 0, 1, 2))
        for t in range(2):
            t /= 2
            L.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    L = [v for k, v in enumerate(L) if not k or math.dist(v, L[k - 1]) > 1] + [pts[-1]]

    def line(o):
        Q = []
        for k, (x, y) in enumerate(L):
            (a, b), (c, d) = L[max(0, k - 1)], L[min(len(L) - 1, k + 1)]
            h = math.hypot(c - a, d - b) or 1
            Q.append((x - (d - b) / h * o, y + (c - a) / h * o))
        M = [((Q[k][0] + Q[k + 1][0]) / 2, (Q[k][1] + Q[k + 1][1]) / 2) for k in range(len(Q) - 1)]
        return f'M{f1(Q[0][0])} {f1(Q[0][1])}L{f1(M[0][0])} {f1(M[0][1])}' + ''.join(f'Q{f1(Q[k][0])} {f1(Q[k][1])} {f1(M[k][0])} {f1(M[k][1])}' for k in range(1, len(M))) + f'L{f1(Q[-1][0])} {f1(Q[-1][1])}'
    o = S(line(0), p['bn_gap'], n * (w + gap) + gap * 1.2)
    return o + ''.join(S(line((k - (n - 1) / 2) * (w + gap)), p['bn_noo2' if k == n - 1 and n > 3 else 'bn_noo'], w) for k in range(n))


def nest(p, lo):
    "thin rice noodles, folded over in a few big, loose bends"
    w, g = (4.3, 1.5) if not lo else (6.6, 2.2)
    o = P(wob(76, 100, 39, 24, 3, 12, .04), p['bn_gap'])
    for n, q in (((4, [(66, 84), (86, 92), (106, 96), (122, 112)]),
                  (4, [(36, 86), (36, 102), (50, 118), (74, 126), (100, 116), (110, 98), (98, 78)]),
                  (4, [(56, 84), (60, 98), (74, 109), (94, 117), (124, 122)])) if not lo else
                 ((3, [(37, 88), (41, 106), (60, 120), (88, 122), (110, 110), (116, 92)]),
                  (3, [(60, 78), (76, 92), (98, 95), (118, 104)]),
                  (3, [(52, 80), (60, 99), (84, 112), (122, 118)]))):
        o += skein(q, n, w, g, p)
    return o


def draw(p, lo):
    z = 1 if not lo else 1.5
    drops = ''.join(C(x, y, r, p['bn_drop']) for x, y, r in ([(158, 62, 3.4), (166, 72, 2.2), (104, 139, 3), (34, 78, 2.6), (166, 98, 2.6)] if not lo else [(163, 70, 4.5)]))
    st = G('Chopsticks', *(P(f'M{x} {y}L{u} {v}A4 4 0 0 1 {f1(u+4*z)} {f1(v+7*z)}L{f1(x+1.5*z)} {f1(y+3*z)}A1.7 1.7 0 0 1 {x} {y}Z', p[c])
                             for x, y, u, v, c in ((108, 54, 178, 4, 'stick2'), (120, 60, 190, 17, 'stick'))))
    if not lo:
        lv = G('Leaves', leaf(104, 74, -30, p, lo, .95), leaf(112, 82, 2, p, lo, 1), leaf(106, 78, -14, p, lo, .8))
        mt = G('Pork', pork(50, 74, -32, p, lo), pork(74, 58, -14, p, lo), pork(82, 75, -6, p, lo))
        bl = G('Pork balls', ball(149, 103, 15.5, p, lo), ball(127, 121, 15.5, p, lo, 4))
        ga = crackling(78, 95, p, lo) + onion([(58, 101), (98, 101), (70, 112), (92, 113)], p, lo)
    else:
        lv = G('Leaves', leaf(106, 76, -26, p, lo, 1.1), leaf(110, 84, 6, p, lo, 1.15))
        mt = G('Pork', pork(54, 73, -28, p, lo, 1.15), pork(84, 64, -6, p, lo, 1.2))
        bl = G('Pork balls', ball(150, 106, 18, p, lo), ball(122, 121, 18, p, lo, 4))
        ga = crackling(77, 98, p, lo) + onion([(55, 101), (95, 108)], p, lo)
    sh = S('M120 137A74 52 0 0 0 171 104', p['bn_soup2'], 4 if not lo else 6) + S('M118 34A74 52 0 0 1 134 38', p['bn_soup2'], 4 if not lo else 6)
    return food.bowl(p, 'bn_soup', 'bn_soup', '', sh + drops + st + T(5, 2, 0, G('Noodles', nest(p, lo)), .95) + lv + T(5, 1, 0, mt, .96) + bl + ga, lo)
