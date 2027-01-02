"""Shared parts of the pictures: the colours that differ by theme, the four grounds and short names for SVG shapes."""
THEME={ # light, dark
 'rim':('#a3b5d0','#b4c3da'),'sh':('#a3b5d0','#1f2126'),   # wheel rims, shadow of what stands on no ground
 'ri':('#6a2632','#8f3848'),'ri2':('#a8434f','#c05864'),'ri3':('#4e1a26','#6e2837'),   # mangosteen rind, inside, shade
 'b':('#a3b5d0','#8197b8'),   # built things, as the plates of Food
 'b2':('#8197b8','#5f7597'),  # their shade
 'b3':('#f1f5fa','#a9bad3'),  # their light side
 'w':('#ffffff','#f4f7fb'),   # white things
 'w2':('#c3cfe0','#c3cfe0'),  # shade on white
 'k':('#1d3350','#587093'),   # darkest: tyres and screens
 'k2':('#35506f','#8fa5c4'),  # light on darkest
}
def P(d,f,k=''):return f'<path d="{d}" fill="{f}"{k}/>'
def S(d,c,w,k=''):return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"{k}/>'
def C(x,y,r,f):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
def E(x,y,a,b,f,r=0):return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}"'+(f' transform="rotate({r} {x} {y})"' if r else '')+'/>'
def R(x,y,w,h,f,r=0,k=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}"'+(f' rx="{r}"' if r else '')+k+'/>'
def T(t,*b):return f'<g transform="{t}">'+''.join(b)+'</g>'
V=lambda n:f'var(--{n})'
# quiet grounds, so neighbours in a list differ: the ground, its floor and the shadow on it, by day and in the evening
GROUND={'blue':(('#e0e9f5','#c9d7ea','#a3b5d0'),('#173e55','#28566b','#0f2a3c')),'leaf':(('#e3eddf','#cbdcc4','#a6bf9e'),('#23402f','#395c44','#172c20')),
 'rose':(('#f8e3e2','#edcbc8','#d6a5a2'),('#4b2739','#6c3d4f','#331827')),'lilac':(('#e9e5f5','#d5cdea','#b3a7d3'),('#352c57','#4e4478','#231c3e'))}
def whole(picture,small):
    """One drawing with its ground. The colours stay variables: --picture-<name>, set for both themes."""
    body,tint=picture(small)
    return (R(0,0,160,160,f'var(--{tint})')+body.replace('var(--sh)',f'var(--{tint}3)').replace('var(--g2)',f'var(--{tint}2)').replace('var(--g0)',f'var(--{tint})')).replace('var(--','var(--picture-')
def colours(dark):
    c={k:v[dark] for k,v in THEME.items()}
    for n,g in GROUND.items():c[n],c[n+'2'],c[n+'3']=g[dark]
    return c
