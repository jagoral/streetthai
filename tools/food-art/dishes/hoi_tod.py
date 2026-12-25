import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob

PAL = {'under': '#6a3a34', 'crisp1': '#b9692a', 'crisp3': '#d68a30', 'hgold': '#f6cf6e', 'hpale': '#fdebad', 'eggy': '#ffdf4f',
       'mus': '#f0802c', 'musd': '#b84e1c', 'mush1': '#ffcb94', 'frill': '#4a2530',
       'swt': '#dc4320', 'swtd': '#a82f16', 'swt2': '#ff9f7c', 'cseed': '#ffe2a0', 'sprt': '#fffdf0', 'sprt2': '#98a066', 'sprth': '#ecd04e'}

BODY = 'M-29 7C-25 1 -17 -12 1 -15C15 -17 26 -8 24 3C22 13 11 15 0 13C-11 11 -20 13 -29 7Z'
EDGE = 'M-28 6C-25 14 -21 11 -17 15C-13 19 -10 14 -5 17C0 21 3 15 8 18C13 20 15 14 19 14C25 13 22 8 26 5C29 1 25 -3 25 -6L10 0Z'
BIG = [(112, 25), (90, 21), (70, 30), (50, 34), (42, 52), (31, 66), (35, 86), (44, 98), (58, 104), (66, 120), (84, 126), (104, 119), (122, 124), (134, 112), (140, 96), (136, 80), (146, 66), (138, 48), (126, 40), (122, 28)]
TORN = [(116, 74), (130, 58), (140, 38), (156, 43), (168, 60), (175, 84), (169, 106), (153, 117), (142, 106), (130, 97), (127, 84)]
HOLES = [(54, 40, 3, -30), (37, 76, 3, 80), (92, 27, 3, 0), (74, 116, 2.8, 40), (112, 118, 2.8, 0), (47, 95, 2.6, 40)]


def mussel(x, y, a, p, lo, s=1, flip=1, sunk=0):
    "a shelled mussel: a plump orange drop with a long crease and a thin dark wavy edge along its belly; sunk: batter covers its pointed half"
    o = P(EDGE, p['frill']) + P(BODY, p['musd']) + T(0, -1.8, 0, P(BODY, p['mus']), .93)
    o += S('M-20 5Q-6 7 2 2T15 -3', p['musd'], 3.6 if lo else 2.8) + S('M-8 -7Q2 -11.500 11 -8.500', p['mush1'], 4.6 if lo else 3.6)
    if sunk:
        o += P('M-31 2C-27 -10 -14 -20 -4 -18C2 -14 -7 -9 -3 -3C1 3 -6 8 -1 14C-1 18 -14 17 -23 15C-30 13 -33 8 -31 2Z', p['hgold'])
        o += S('M-4 -17C1 -14 -7 -9 -3 -3C1 3 -6 8 -1 14', p['hpale'], 3)
    return f'<g transform="translate({f1(x)} {f1(y)}) rotate({a}) scale({s:g} {s * flip:g})">{o}</g>'


def sprout(x, y, a, l, b, p, lo):
    "a thick white stem, a yellow two-part head at one end, a thin tail at the other"
    w = 8.5 if lo else 7
    d = f'M0 0C{f1(l * .3)} {f1(b)} {f1(l * .7)} {f1(b)} {f1(l)} 0'
    t = f'M0 0Q-7 {f1(-b * .6)} -13 {f1(b * .3)}'
    h = T(l + 2, 0, -math.copysign(35, b), E(0, 0, w * .95, w * .66, p['sprt2']) + E(0, -.8, w * .85, w * .52, p['sprth']))
    return T(x, y, a, S(t, p['sprt2'], 4.4) + S(d, p['sprt2'], w + 3) + S(t, p['sprt'], 2.4) + S(d, p['sprt'], w) + h)


def lacy(V, seed, step, amp):
    "a ragged, lacy outline round the corners V"
    R = random.Random(seed)
    cx, cy = (sum(v[i] for v in V) / len(V) for i in (0, 1))
    pt = []
    for (x, y), (u, v) in zip(V, V[1:] + V[:1]):
        k = max(1, round(math.dist((x, y), (u, v)) / step))
        pt += [(x + (u - x) * i / k, y + (v - y) * i / k) for i in range(k)]
    o = []
    for i, (x, y) in enumerate(pt):
        r = math.dist((x, y), (cx, cy)) or 1
        q = (R.uniform(.3, 1.3) if i % 2 else -R.uniform(.1, .8)) * amp
        o.append((x + (x - cx) / r * q, y + (y - cy) / r * q))
    m = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(o, o[1:] + o[:1])]
    r = lambda v: f'{v:.0f}'
    return f'M{r(m[-1][0])} {r(m[-1][1])}' + ''.join(f'Q{r(a[0])} {r(a[1])} {r(b[0])} {r(b[1])}' for a, b in zip(o, m)) + 'Z'


def shrink(V, d):
    mx, my = (sum(v[i] for v in V) / len(V) for i in (0, 1))
    return [(x - (x - mx) / math.dist((x, y), (mx, my)) * d, y - (y - my) / math.dist((x, y), (mx, my)) * d) for x, y in V]


def batter(V, i, p, lo, d=9):
    e = lacy(V, i + 3, 9 if lo else 6.5, 6)
    return (T(0, 5, 0, P(e, p['under'])) + P(e, p['crisp1']) + P(lacy(shrink(V, 4), i + 13, 13 if lo else 9, 4), p['crisp3'])
            + P(lacy(shrink(V, d), i + 23, 15 if lo else 11, 4), p['hgold']))


def egg(L, p):
    return ''.join(T(x, y, r, P(wob(0, 0, u, v, i + 3, 9, .2), p['eggy']) + P(wob(-1, -1, u * .55, v * .45, i + 5, 7, .1), p['hpale'])) for i, (x, y, u, v, r) in enumerate(L))


def bubbles(L, p):
    return ''.join(C(x, y, q, p['crisp1']) + C(x - q * .1, y - q * .25, q * .74, p['hpale']) for x, y, q in L)


def sauce(x, y, r, p, lo):
    o = C(x, y + 2, r, p['plate2']) + C(x, y, r * .95, p['white']) + C(x, y + .6, r * .72, p['swtd']) + E(x, y + 2, r * .68, r * .62, p['swt'])
    o += S(f'M{f1(x - r * .42)} {f1(y - r * .08)}Q{f1(x - r * .3)} {f1(y - r * .32)} {f1(x)} {f1(y - r * .34)}', p['swt2'], 2.6)
    L = [(.3, -.1), (-.1, .25), (.25, .42)] if lo else [(.3, -.18), (-.12, .1), (.2, .2), (-.3, .36), (.06, .5), (.44, .3)]
    for i, (u, v) in enumerate(L):
        o += E(x + u * r, y + v * r, 3 if lo else 2, 2.2 if lo else 1.4, p['cseed'], i * 50)
    return G('Sauce', o)


def draw(p, lo):
    L = [(92, 126, 168, 48, -8), (40, 98, 62, 46, 8), (68, 157, -10, 38, -8)] if lo else \
        [(94, 124, 170, 50, -7), (40, 94, 68, 46, 8), (96, 134, 158, 44, 8), (63, 160, -12, 43, -8), (84, 118, 66, 32, -6)]
    spr = G('Bean sprouts', *(sprout(*q, p, lo) for q in L))
    big = batter(BIG, 0, p, lo) + ''.join(E(x, y, q * 1.4, q, p['under'], a) for x, y, q, a in (HOLES[::3] if lo else HOLES))
    big += egg([(110, 46, 12, 10, 20), (98, 107, 15, 8, -5)] if lo else [(112, 86, 14, 9, 25), (60, 90, 14, 8, 25), (100, 37, 14, 7, 5)], p)
    big += bubbles([(92, 32, 4.5), (56, 82, 4.5)] if lo else [(76, 36, 3.6), (43, 70, 3.4), (100, 56, 3.4), (84, 90, 3.2), (124, 109, 3.4)], p)
    torn = batter(TORN, 5, p, lo, 6) + egg([(160, 94, 6, 8, -10)], p) + bubbles([] if lo else [(146, 50, 3.2), (134, 88, 3)], p)
    if lo:
        m1 = mussel(70, 53, -40, p, lo, .98) + mussel(84, 79, 10, p, lo, .98)
        m2 = mussel(151, 75, 64, p, lo, .92)
        on = [(118, 68), (70, 104)]
    else:
        m1 = mussel(66, 54, -28, p, lo, .8) + mussel(80, 71, 12, p, lo, .8) + mussel(113, 56, -66, p, lo, .8, 1, 1) + mussel(94, 107, 172, p, lo, .8, -1)
        m2 = mussel(152, 75, 62, p, lo, .78)
        on = [(103, 74), (88, 50), (48, 82), (66, 108), (158, 102)]
    return food.plate(p) + spr + T(6, 6, 0, G('Pancake', big) + G('Mussels', m1) + G('Torn piece', torn, m2) + more.onionbits(on, p, lo), .94) + sauce(141, 145, 21, p, lo)
