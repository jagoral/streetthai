import math, random
import food, more
from food import C, E, P, S, G, T, f1, wob, spread
PAL = dict(gx='#c08d58', gxd='#865a40', gxh='#fbe6c4', nx='#fffaf0', nxs='#e6d3b4', nxd='#80563a', stl='#8d97a8', stl2='#5c6577', stl3='#dfe5ee', pkx='#a8745a', pkxd='#5f3a2d', pkxh='#ecd9cb')

def ribbon(segs, w, p, lo):
    "one wide flat noodle with square ends; each new part folds flat over the one before, with a thin shade along the fold"
    ln = lambda d, c, z, k='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f1(z)}" stroke-linejoin="bevel"{k}/>'
    e, sh = (2.6, 2.6) if not lo else (3.6, 3.2)
    whole = 'M' + segs[0] + ''.join(q[q.index('C'):] for q in segs[1:])
    o = ln(whole, p['nxd'], w + e) + ln(whole, p['nx'], w)
    for i, q in enumerate(segs):
        o += (ln('M' + q, p['nxd'], w + e) if i else '') + ln('M' + q, p['nxs'], w) + ln('M' + q, p['nx'], w - sh, f' transform="translate(-.4 {f1(-sh / 2)})"')
    return o

def kana(x, y, a, p, lo, k=1, f=1):
    "Chinese broccoli lying down: a thick pale stem with a cut end, and a dark leaf"
    b = S('M-36 5Q-16 -2 8 0', p['kale2'], 15) + S('M-36 4Q-16 -3 8 -1', p['kale3'], 11) + E(-39, 4.5, 3.5, 5, '#e6efc4', 10)
    b += P('M-4 -2C2 -19 24 -22 38 -11C46 -6 50 -1 53 3C44 15 28 20 12 16C3 13 -4 7 -4 2Z', p['kale']) + P('M53 3C44 15 28 20 12 16C3 13 -2 9 -3 4C16 9 38 7 53 3Z', p['kale2'])
    b += S('M2 0Q20 -3 42 1' + ('' if lo else 'M14 -2L21 -12M26 -2L34 -9'), p['kale3'], 2.2 if not lo else 3.4)
    return f'<g transform="translate({x} {y}) rotate({a}) scale({k} {k * f})">{b}</g>'

def draw(p, lo):
    pool = G('Gravy', P(wob(100, 104, 76, 73, 9, 11, .035), p['gx'], ' fill-opacity=".68"'), P(wob(100, 104, 69, 67, 9, 11, .045), p['gx']), S('M38 132Q42 146 53 156' + ('' if lo else 'M143 158Q153 152 159 143'), p['gxh'], 3 if not lo else 4.6))
    w = 16 if not lo else 18.5
    N = [['46 84C60 42 100 60 144 46'],
         ['146 56C168 80 150 96 164 122'],
         ['58 88C72 116 96 98 122 112S148 134 166 118'],
         ['42 92C48 140 84 114 106 130S134 158 156 144'],
         ['36 116C46 158 82 136 100 150S118 170 136 168'],
         ['118 88C138 104 100 118 104 138S96 164 78 172']]
    nd = G('Noodles', '<g transform="translate(8 5) scale(.92)">', *(ribbon(d, w, p, lo) for d in N), '</g>')
    wash = G('Clear gravy', P('M78 84C98 76 134 80 146 94C156 106 142 114 132 118C126 126 130 140 116 140C102 140 100 126 88 124C68 120 64 94 78 84Z', p['gx'], ' fill-opacity=".4"'), S('M72 111Q82 113 90 110M109 122Q105 128 106 134', p['gxh'], 2.6 if not lo else 4))
    kv = G('Chinese broccoli', kana(66, 62, -30, p, lo, .8), kana(62, 86, -16, p, lo, .8))
    pk = G('Pork', *(food.slab(x, y, a, p, 41, 15, z, i + 2, ('pkx', 'pkxd', 'pkxh', 'pkxh'), 1) for i, (x, y, a, z) in enumerate([(120, 55, -26, .95), (140, 70, 14, .95), (116, 79, -10, .95)] if not lo else [(122, 54, -26, 1.1), (142, 72, 14, 1.1), (112, 82, -10, 1.1)])))
    return food.plate(p) + pool + nd + wash + kv + pk
