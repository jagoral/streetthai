"""Shared parts of the pictures: the colours that differ by theme, the four grounds and short names for SVG shapes."""
THEME={ # light, dark
 'wa':('#a3b5d0','#85757e'),'wa2':('#8197b8','#64565e'),'wa3':('#c3d1e6','#a08e98'),   # garden wall
 'hr':('#33262b','#110c0f'),   # hair
 'rim':('#a3b5d0','#c2c2cc'),'sh':('#a3b5d0','#1f2126'),   # wheel rims, shadow on the floor
 'bub':('#506e98','#f1f1f5'),   # speech bubble
 'ri':('#6a2632','#8f3848'),'ri2':('#a8434f','#c05864'),'ri3':('#4e1a26','#6e2837'),   # mangosteen rind, inside, shade
 'b':('#a3b5d0','#8a8a96'),   # built things, as the plates of Food
 'b2':('#8197b8','#686874'),  # their shade
 'b3':('#f1f5fa','#a0a0ac'),  # their light side
 'w':('#ffffff','#f1f1f5'),   # white things
 'w2':('#c3cfe0','#c3c3cd'),  # shade on white
 'k':('#1d3350','#74747f'),   # darkest: tyres, hair, screens
 'k2':('#35506f','#9a9aa6'),  # light on darkest
}
def P(d,f,k=''):return f'<path d="{d}" fill="{f}"{k}/>'
def S(d,c,w,k=''):return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"{k}/>'
def C(x,y,r,f):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
def E(x,y,a,b,f,r=0):return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}"'+(f' transform="rotate({r} {x} {y})"' if r else '')+'/>'
def R(x,y,w,h,f,r=0,k=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}"'+(f' rx="{r}"' if r else '')+k+'/>'
def T(t,*b):return f'<g transform="{t}">'+''.join(b)+'</g>'
V=lambda n:f'var(--{n})'
# quiet grounds, so neighbours in a list differ: (light ground, light floor, dark ground, dark floor)
GROUND={'blue':('#e0e9f5','#c9d7ea','#2e3138','#3f434c'),'leaf':('#e3eddf','#cbdcc4','#2f342e','#40473e'),'rose':('#f8e3e2','#edcbc8','#372f34','#493f46'),'lilac':('#e9e5f5','#d5cdea','#322f39','#45404e')}
def whole(picture,small):
    """One drawing with its ground. The colours stay variables: --picture-<name>, set for both themes."""
    body,tint=picture(small)
    return (R(0,0,160,160,f'var(--{tint})')+body.replace('var(--g2)',f'var(--{tint}2)').replace('var(--g0)',f'var(--{tint})')).replace('var(--','var(--picture-')
def colours(dark):
    c={k:v[dark] for k,v in THEME.items()}
    for n,g in GROUND.items():c[n],c[n+'2']=g[2*dark],g[2*dark+1]
    return c
