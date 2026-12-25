import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob, spread
PAL = {'sk': '#f3dc8c', 'mt': '#fff8f2', 'mts': '#c08d74', 'mtl': '#e6bfab',
       'cg': '#4f7a22', 'cg2': '#dcecb0', 'cg3': '#a9c56c', 'sc': '#5a2a20', 'sc2': '#a8654a', 'gg': '#f3dc94', 'gr': '#7fa03a', 'rg': '#d3bc84', 'rw': '#fbf0d0', 'sh': '#a67f4a'}


def slice_(x, y, a, k, p, lo, i=0):
    "one thick cut of poached breast: plump at one end, narrow at the other; a broad pale face, a thin yellow skin along its upper side"
    top = 'M-43 4C-42 -14 -26 -25 -4 -25C18 -25 36 -14 45 3'
    face = top + 'C46 11 38 14 28 14C16 15 8 20 -8 20C-28 21 -43 18 -43 4Z'
    w = 6 if not lo else 7.5
    skin = f'M-43 1C-41 -15 -26 -27 -4 -27C18 -27 37 -15 46 2C34 {f1(-13+w*.7)} 17 {f1(-27+w)} -4 {f1(-27+w)}C-23 {f1(-27+w)} -36 {f1(-15+w*.7)} -43 1Z'
    o = T(1, 6, 0, P(face, p['mts'])) + P(face, p['mt'])
    o += S(top, p['sh'], 4 if not lo else 6) + P(skin, p['sk'])
    o += S('M-28 7Q-20 -4 -8 -7M-10 12Q0 1 12 -3M12 9Q20 4 27 3' if not lo else 'M-24 8Q-14 -3 0 -5M4 10Q14 3 24 3', p['mtl'], 2.6 if not lo else 4)
    return T(x, y, a, o, k)


def cuke(x, y, a, k, p, lo):
    o = C(0, 0, 19, p['cg']) + C(0, 0, 14.8 if not lo else 13.5, p['cg2'])
    if not lo:
        o += ''.join(E(7*math.cos(t), 7*math.sin(t), 1.5, 3, p['cg3'], math.degrees(t)+90) for t in (0, 1.05, 2.1, 3.14, 4.19, 5.24))
    else:
        o += C(0, 0, 5, p['cg3'])
    return T(x, y, a, o, k)


def draw(p, lo):
    rice = more.loose(p, lo, 98, 93, 70, 63, 'rg', ('rw',), 4)
    L = [(45, 127, 0), (60, 147, 20), (84, 159, 40)] if not lo else [(51, 133, 0), (76, 154, 0)]
    cu = G('Cucumber', *(cuke(x, y, a, .92 if not lo else 1.1, p, lo) for x, y, a in L))
    F = [(112, 58, -16, .8), (115, 81, -15, .92), (111, 106, -13, .98), (98, 130, -10, .94)]
    if lo: F = [(111, 62, -14, .92), (113, 93, -13, 1.02), (99, 125, -10, 1.02)]
    ch = G('Chicken', *(slice_(x, y, a, k, p, lo, i) for i, (x, y, a, k) in enumerate(F)))
    x, y, r = 139, 139, 25.5
    sa = G('Sauce', C(x+1, y+3, r, p['plate2']), C(x, y, r, p['white']), C(x, y+1, r*.79, p['sc']),
           S(f'M{x-13} {y-6}Q{x-8} {y-13} {x} {y-14}', p['sc2'], 3 if not lo else 4))
    bits = [(-6, 3, 'gg'), (5, -4, 'chili'), (3, 9, 'gr'), (11, 4, 'gg'), (-9, 10, 'chili')] if not lo else [(-6, 6, 'gg'), (7, -3, 'chili'), (6, 10, 'gg')]
    sa += G('Bits', *(P(wob(x+u, y+v, 3 if not lo else 4.4, 2.6 if not lo else 3.8, i+1, 7, .15), p[c]) for i, (u, v, c) in enumerate(bits)))
    co = food.coriander([(98, 72, -20), (107, 66, 15), (110, 76, 60)] if not lo else [(100, 70, -10)], p, lo)
    return food.plate(p) + rice + cu + ch + sa + co
