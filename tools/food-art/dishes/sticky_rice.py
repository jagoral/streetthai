import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob, spread
PAL = {'rc': '#fffaf1', 'rhi': '#ffffff', 'rc2': '#faeedb', 'rsh': '#dfc59c', 'rs2': '#e8d3b0', 'rdeep': '#bd9560', 'band': '#e5402f', 'band2': '#a82a20'}
LUMP = [(29, 150), (30, 128), (41, 113), (57, 107), (72, 97), (91, 93), (110, 97), (127, 96), (145, 105), (160, 115), (170, 131), (171, 152), (165, 170), (148, 178), (122, 179), (98, 180), (72, 179), (48, 178), (34, 168)]

def bag_colours(p):
    "outline, film, and the film with its own transparency, because it lets more through on a dark page"
    return ('#959ca6', '#a9b0ba', '#a9b0ba73') if p['bg'] == '#060607' else ('#667282', '#c0c5cc', '#c0c5cccc')

def smooth(pts):
    "a closed soft shape through the middles of the given corners"
    m = [((x+u)/2, (y+v)/2) for (x, y), (u, v) in zip(pts, pts[1:] + pts[:1])]
    return f'M{f1(m[-1][0])} {f1(m[-1][1])}' + ''.join(f'Q{f1(x)} {f1(y)} {f1(u)} {f1(v)}' for (x, y), (u, v) in zip(pts, m)) + 'Z'

def about(k, dx=0, dy=0): return [(100 + (x-100)*k + dx, 138 + (y-138)*k + dy) for x, y in LUMP]

def grains(L, col, w, half):
    "small thin grains as one path"
    d = ''
    for x, y, a in L:
        c, s = half*math.cos(a), half*math.sin(a)
        d += f'M{f1(x-c)} {f1(y-s)}l{f1(2*c)} {f1(2*s)}'
    return S(d, col, w)

def lump(p, lo):
    "one dense, soft lump: calm in the middle, single thin grains along the edge and in a few places on top"
    R = random.Random(5); w, h, e = (6.4, 4, 2) if lo else (4.9, 3.5, 1.4)
    pts = about(.985); L = []; run = 0; step = 11.5 if lo else 8.6
    for (x, y), (u, v) in zip(pts, pts[1:] + pts[:1]):
        n = 40
        for i in range(n):
            run += math.dist((x, y), (u, v))/n
            if run >= step:
                run = R.uniform(-.25, .15)*step; t = i/n
                L.append((x+(u-x)*t, y+(v-y)*t, math.atan2(v-y, u-x) + R.choice((-1, 1))*R.uniform(.15, .95)))
    ins = lambda x, y: 1 - ((abs(x-100)/72)**2.8 + (abs(y-138)/42)**2.8)**(1/2.8)
    M = []; near = 11.4 if lo else 8.3
    for _ in range(9000):
        x, y = R.uniform(28, 172), R.uniform(94, 180); q = ins(x, y)
        calm = min(math.hypot((x-84)/(30 if lo else 33), (y-125)/(13 if lo else 16)), math.hypot((x-126)/(21 if lo else 25), (y-143)/(10 if lo else 13)))
        if q > (.03 if y > 120 else .12) and calm > 1 and all((x-u)**2 + (y-v)**2 > near*near for u, v, _ in M): M.append((x, y, R.uniform(-1.45, 1.45)))
    deep = [q for q in M if q[1] > 165 - ((q[0]-88)/19)**2]; low = [q for q in M if q not in deep and (q[1] > 148 or ins(*q[:2]) < .14)]; top = [q for q in M if q not in low + deep]
    g = P(smooth(about(1, 0, 2)), p['rdeep']) + grains([(x, y+e*.3, a) for x, y, a in L], p['rdeep'], w+e*1.7, h)
    g += P(smooth(about(1)), p['rc2']) + grains(L, p['rc2'], w, h)
    g += P(smooth(about(.86, -2, -8)), p['rc'])
    g += grains([(x, y+e, a) for x, y, a in deep], p['rsh'], w, h) + grains(deep, p['rc2'], w, h)
    g += grains([(x, y+e, a) for x, y, a in low], p['rsh'], w, h) + grains(low, p['rc'], w, h)
    g += grains([(x, y+e*.9, a) for x, y, a in top], p['rs2'], w, h) + grains(top, p['rhi'], w, h)
    return g + S('M66 121Q74 114 88 113', p['rhi'], 7 if lo else 5.5)

def draw(p, lo):
    edge, film, clear = bag_colours(p)
    ew = 6 if lo else 4.2; fw = 4.5 if lo else 3
    body = 'M89 64C84 78 62 86 42 99C25 109 21 122 23 136C19 146 20 160 25 172C31 184 42 185 56 185C86 188 116 188 146 185C160 185 171 182 176 172C181 160 181 146 177 137C179 122 174 109 158 99C138 86 116 78 111 64Z'
    ruff = 'M90 62C84 50 72 40 60 32C68 24 76 31 83 25C91 20 96 28 103 23C110 18 117 28 124 24C132 21 137 27 142 33C130 41 117 50 110 62Z'
    bag = P(body, clear)
    front = S(body, edge, ew) + S('M94 70Q88 84 72 92M106 70Q112 84 130 92', edge, fw)
    front += S('M25 138Q34 137 40 129M175 138Q166 137 160 129' + ('' if lo else 'M27 147Q34 148 38 153M173 147Q166 148 162 153'), film, fw)
    front += S('M37 128Q37 113 57 102', film, 12 if lo else 9.5) + S('M37 128Q37 113 57 102', '#ffffff', 7 if lo else 5.5)
    top = P(ruff, film, ' fill-opacity=".6"') + S(ruff, edge, ew) + S('M96 56L88 38M105 56L113 36', edge, fw) + ('' if lo else S('M84 47Q79 40 73 35', '#ffffff', 4))
    band = S('M89 65Q100 69 111 65', p['band2'], 10) + S('M89 63Q100 67 111 63', p['band'], 7)
    return G('Bag', bag) + G('Rice', lump(p, lo)) + G('Folds', front) + G('Neck', top) + G('Band', band)
