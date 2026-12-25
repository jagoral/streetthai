import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob, spread

PAL = {'sph': '#cdd7e6', 'pg': '#faf4e8', 'pg2': '#dfccab', 'pg3': '#cbb48e', 'gr': '#fffefa',
       'mb': '#c39b7a', 'mb2': '#946c50', 'mb3': '#e2c8ab', 'mb4': '#a57c5f',
       'gi': '#fbf0bd', 'gi2': '#c4a050', 'gi3': '#f1dc8c',
       'so': '#6f9a34', 'so2': '#48691c', 'so4': '#93b84e'}


def bowl(p, food_):
    "food.bowl with porridge that fills it"
    whole = food.bowl(p, 'pg2', 'pg2', '', '')
    return whole[:whole.index('<g data-n="Broth">')] + food_


def lump(x, y, rx, ry, a, p, lo, seed):
    "a hand-pinched lump of minced pork: a few knobs pressed together, its foot under the porridge"
    R = random.Random(seed)
    K = [(-.55, .1, .5), (.5, .12, .52), (-.12, -.32, .56), (.32, -.3, .46), (-.02, .3, .6)]
    K = K[:4]
    K = [(u * rx + R.uniform(-1.5, 1.5), v * ry + R.uniform(-1.5, 1.5), k * R.uniform(.9, 1.15)) for u, v, k in K]
    blob = lambda dx, dy, m, c: P(''.join(wob(u + dx, v + dy, k * rx * m, k * ry * 1.12 * m, seed + i, 6, .2) for i, (u, v, k) in enumerate(K)), p[c])
    o = blob(.6, 1.8, 1.02, 'mb2') + blob(0, 0, 1, 'mb')
    if lo:
        for i, (u, v, k) in enumerate([(-.5, -.12, 4.6), (-.08, -.5, 5), (.42, -.3, 4.4), (.12, .02, 4.4)]):
            o += P(wob(u * rx, v * ry, k * 1.25, k * .8, seed + i, 5, .25), p['mb3'])
        o += ''.join(P(wob(u * rx, v * ry, 4, 2.6, seed + i, 5, .25), p['mb4']) for i, (u, v) in enumerate([(-.25, .14), (.55, .1)]))
    else:
        D = ['', '']
        for i, (u, v) in enumerate(spread(seed, 0, -ry * .16, rx * .8, ry * .6, 8, 7)):
            D[i % 5 in (1, 3)] += wob(u, v, R.uniform(2.6, 4.8), R.uniform(1.8, 2.8), i, 5, .3)
        o += P(D[0], p['mb3']) + P(D[1], p['mb4'])
    k = rx * 1.08
    lip = P(f'M{f1(-k)} {f1(ry*.62)}Q{f1(-k*.7)} {f1(ry*.4)} {f1(-k*.4)} {f1(ry*.7)}T{f1(k*.2)} {f1(ry*.66)}T{f1(k)} {f1(ry*.55)}Q{f1(k*.8)} {f1(ry*1.4)} 0 {f1(ry*1.4)}T{f1(-k)} {f1(ry*.62)}Z', p['pg'])
    return T(x, y, 0, T(0, 0, a, o) + lip)


def soft(L, p, w, top='gr', sh='pg3'):
    "swollen, broken grains, half dissolved: a soft light shape with a shade only below it"
    d = ''.join(f'M{f1(x-l*math.cos(a))} {f1(y-l*math.sin(a))}q{f1(l*math.cos(a)+w*.2*math.sin(a))} {f1(l*math.sin(a)-w*.25)} {f1(2*l*math.cos(a))} {f1(2*l*math.sin(a))}' for x, y, a, l in L)
    return T(.6, w * .24, 0, S(d, p[sh], w)) + S(d, p[top], w)


def ring(x, y, a, p, s=1, lo=0):
    "a thin hollow ring of spring onion"
    w = 2.6 if not lo else 3
    return T(x, y, a, f'<g fill="none" stroke-width="{w}"><ellipse cy="1" rx="5" ry="3.8" stroke="{p["so2"]}"/><ellipse rx="5" ry="3.6" stroke="{p["so4"]}"/></g>', s)


def cut(x, y, a, p, s=1, c='so'):
    "a short slanted cut of the green leaf"
    return T(x, y, a, P('M-8 -2L5 -3.600L9 1.600L-4 4Z', p['so2']) + P('M-8 -2L5 -3.600L7 -.4L-6 1.800Z', p[c]), s)


def stick(x, y, a, l, w, p, c):
    "a matchstick of ginger, cut square"
    return T(x, y, a, P(f'M{f1(-l)} {f1(-w/2)}H{f1(l)}V{f1(w/2+1.4)}H{f1(-l)}Z', p['gi2']) + P(f'M{f1(-l)} {f1(-w/2)}H{f1(l)}V{f1(w/2)}H{f1(-l)}Z', p[c]))


def draw(p, lo):
    rice = P(wob(100, 88, 82, 59, 3, 18 if not lo else 11, .012), p['pg2']) + P(wob(99, 85.5, 78, 55, 3, 18 if not lo else 11, .012), p['pg'])
    w = 4 if not lo else 5.5
    # thick soft folds, as the porridge keeps them after the spoon went round
    fold = 'M30 84C44 72 60 92 82 86S112 94 118 101S152 108 168 90' if lo else 'M30 84C44 72 60 92 82 86S112 94 118 101S152 108 168 90M34 116C52 134 72 134 88 138M110 136C132 136 150 126 160 116'
    rice += T(0, 4, 0, S(fold, p['pg2'], 7)) + S(fold, p['pg'], 9)
    rice += soft([(57, 61, -.4, 4), (103, 91, .3, 4), (71, 130, .3, 4), (116, 134, -.2, 3.5)] if lo else [(48, 60, -.4, 3.4), (62, 70, .5, 2.6), (106, 82, .3, 3.4), (74, 130, .3, 3.4), (128, 129, -.3, 3), (96, 47, -.2, 3)], p, 7.5 if lo else 6, 'gr', 'pg2')
    L = [(50, 97, 22, 18, -8, 3), (95, 119, 23, 18, 6, 12), (143, 113, 20, 16, -10, 8)] if not lo else [(48, 96, 24, 21, -8, 3), (94, 116, 25, 21, 6, 12), (142, 113, 21, 17, -10, 8)]
    meat = G('Meat', *(lump(*l[:5], p, lo, l[5]) for l in L))
    A = [(0, 6, 8, 13), (-6, 3, -34, 12), (7, 2, 38, 12), (-2, 0, 66, 10), (1, -4, -14, 12)]
    if lo:
        A = [(0, 5, 6, 14), (-3, 1, -42, 13), (5, 0, 44, 13), (0, -4, -8, 12)]
    g = ''.join(stick((80 if not lo else 84) + x, (58 if not lo else 54) + y, a, l, 2.8 if not lo else 4.6, p, 'gi' if k % 2 else 'gi3') for k, (x, y, a, l) in enumerate(A))
    ginger = G('Ginger', g)
    if lo:
        o = [ring(76, 82, 10, p, 1.4, 1), cut(108, 42, 28, p, 1.15), cut(99, 78, -24, p, 1.2, 'so4'), cut(164, 91, -14, p, 1.1), ring(43, 72, 20, p, 1.2, 1), cut(132, 131, -14, p, 1.05, 'so4')]
    else:
        o = [ring(103, 66, 10, p, 1), ring(74, 86, 0, p, 1), ring(123, 129, 0, p, .85), ring(40, 74, 0, p, .85),
             cut(110, 44, 28, p, .9), cut(95, 80, 24, p, .8, 'so4'), cut(163, 90, -16, p, .75), cut(58, 124, -10, p, .7), cut(56, 64, -36, p, .75), cut(112, 98, -30, p, .7)]
    onion = G('Spring onion', *o)
    h = 'M150 64L179 11C183 4 195 10 191 18L166 70Z'
    # the spoon lies in the porridge and lifts a thick heap of it
    sp = G('Spoon', P(wob(141, 80, 35, 19, 6, 12, .03), p['pg2']), S(h, p['white2'], 3), T(142, 74, -10, E(0, 0, 31, 18, p['white2']) + E(0, -.5, 29, 16, p['white'])),
           P(h, p['white']), S('M165 58L184 20', p['sph'], 4.5),
           P('M113 75C112 65 122 60 128 53C135 44 151 44 157 53C168 56 174 66 169 74C164 82 154 84 146 85C136 86 135 90 133 94C131 99 124 99 124 93C124 89 124 87 122 85C118 84 114 81 113 75Z', p['pg3']),
           P('M114 72C113 64 123 59 129 52C136 43 150 43 156 52C167 55 172 64 168 70C163 78 153 80 145 81C134 82 133.500 87 131.500 91C130 95 126 95 126 90C126 85 125 82 122 81C118 79 115 77 114 72Z', p['pg']),
           soft([(137, 54, -.3, 4), (127, 67, .3, 4), (145, 67, -.4, 4.5), (158, 63, .5, 3.5)] if lo else [(138, 53, -.3, 3.6), (149, 57, .5, 2.6), (127, 65, .3, 3.4), (141, 69, -.4, 3.8), (157, 66, .5, 3.2)], p, 8 if lo else 5.8))
    return bowl(p, G('Rice', rice) + sp + ginger + meat + onion)
