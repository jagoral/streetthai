"""StreetThai meal pictures, seen from above (drinks from the side). Plain inline SVG, viewBox 0 0 200 200.
Every part is a <g data-n="..."> so it can move. lo = the simpler drawing for sizes under 76px."""
import math,random
f1=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def pal(dark):
    d=dict(bg='#060607',plate='#6a6a73',plate2='#4d4d55',well='#2f2f34',white='#ffffff',white2='#dcdce4',rice='#f6f6f9',rice2='#cfcfd9',
     pork='#ad6246',pork2='#8a4234',pork3='#cf9068',mince='#bb7860',sauce='#4a1c1c',pmd='#642b22',gloss='#e0a68a',bas='#55702a',bas2='#384c1c',bas3='#7c9440',
     chili='#ee3b2f',chili2='#ffb0a6',crisp='#b8643a',crisp2='#eec07c',yolk='#ffd83d',yolk2='#fff3b0',yolk3='#e6ca2f',
     egg='#f6d85e',egg2='#a9552f',egg3='#dca256',egg4='#fdf0b4',egg5='#c27a40',
     pap='#eff3d3',pap2='#d9e3ac',pap3='#aebd74',tom='#e8402f',tom2='#ff8b78',tom3='#b92a22',seed='#ffd9a8',bean='#6d8a2c',bean2='#4f6820',nut='#e0b27a',nut2='#a9713f',shr='#ef7d5a',shr2='#b94a33',dress='#c9744f',
     pt='#e3a06f',pt2='#c67a4c',pt3='#f2bf97',pt4='#a4583a',scr='#f6da6a',tofu='#f0d79a',tofu2='#b9743f',spr='#f7f6e6',spr2='#d9dcb4',sprh='#e9d65a',lime='#8fa336',lime2='#e8f0b4',lime3='#bccb5c',
     skin='#c0703c',skin2='#94402c',skin3='#dd9a62',char='#3f1614',meat='#f4dfc9',meat2='#d9b79a',jaew='#6d2422',
     broth='#7e4032',broth2='#9c5a47',oil='#c98a6a',stick='#b88a66',stick2='#8d6246',noo='#f3eee4',noo2='#cbbfb0',ball='#9a705a',ball2='#cfa98f',ball3='#613c2e',beef='#b8705f',beef2='#e0a796',beef3='#4f211b',mg='#648a2f',mg2='#a4bd5c',gar='#e3b271',
     se='#a9633f',se4='#b8734c',se2='#5e2a22',se3='#c98a63',se5='#dcaa86',pp1='#e3bda9',pp2='#8f4a3c',pp3='#c48f79',kale='#5b7a24',kale2='#3d541a',kale3='#b9cf82',porky='#f0cdb8',porky2='#a0604c',soi='#cb7444',soi2='#eab083',leg='#dfa877',leg2='#9a4433',leg3='#f6d3ae',egn3='#e3bf74',egn='#f3d98a',egn2='#c99a55',crn='#ecc877',crn2='#b5793f',shl='#b8506a',pick='#a3a550',pmeat='#ad6248',pan='#c9512f',pan2='#dd8a68',
     pk1='#cf977e',pk2='#86342d',pk3='#ecc4ad',fat='#f8dfcd',crm='#fff3e8',crm2='#efb394',
     n1='#d39b62',n2='#bd8049',n3='#eec795',nd='#6d2a24',pks='#a5613f',pkh='#d9a582',pkd='#5a2220',cu='#cf6a3c',cuh='#eda078',mt='#bd7d58',mth='#f0cba6',mtd='#5f1f1c',
     crk='#d08a44',crk2='#f0c078',cfat='#f8e2cc',cmt='#b06a4e',cmtd='#5a2220',bf='#7d4636',bf2='#41161a',bf3='#b77f69',gck='#ecc8a4',gck2='#8f4a3a',gck3='#c99a72',fsh='#f2d9b4',fsh2='#a8623a',fsh3='#d9a468',sq='#f6ece6',sq2='#b59a92',tf='#f4e2b4',tf2='#b9783f',tf3='#e0b06a',
     psp='#c98f74',psh='#a5613f',spn='#e6e9f0',eggs='#e2dedb',cut='#fff0b0',cut2='#eed270',gc='#b7c886',gc2='#dbe5b8',gc3='#7f9a45',ap='#f0f2d6',ap2='#8ea64a',ap3='#c9b27a',mango='#ffd640',mango2='#fff0ad',mango3='#ff9440',mango4='#d9702f',mred='#e2513a',mgrn='#93a83a',mskin='#a9b545',stick3='#f7f5f8',mung='#e8cf5e',cream='#ffffff',
     sat='#e6bb68',sat2='#a85e2c',sat3='#f8dfa0',psauce='#b4714a',psauce2='#d39a72',cuke='#cfe0a0',cuke2='#6f9138',cuke3='#eef5d2',coco='#fbf7f1',coco2='#ddd3c8',ck='#f7dcc6',ck2='#c1977b',mush='#d8cbc0',mush2='#a08c80',mush3='#f2eae3',gal='#f0dfae',gal2='#c2a262',lg='#d3dd9a',lg2='#93a850',tomb='#d9623c',tomb2='#b93a22',prw='#ffb39a',prw2='#fff0e8',prw3='#f0704e',prw4='#9c3320',stk='#c4976f',
     cup='#8c8c96',cupo='.42',slush='#f0525a',slush2='#ff9a98',slush3='#ffd0cd',straw='#f3f3f6',straw2='#d8443f',rind='#7f9a30')
    if not dark:d.update(bg='#f9f7f7',plate='#a3b5d0',plate2='#8197b8',well='#dfe7f2',white2='#a9bad3',rice='#ffffff',rice2='#a9bad3',cup='#8fa3c0',cupo='.38',straw='#e6ebf3',spr='#fffef2',spr2='#c3c78e',pap3='#9dae5e')
    return d
def C(x,y,r,f,k=''):return f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{f1(r)}" fill="{f}"{k}/>'
def E(x,y,a,b,f,r=0):return f'<ellipse cx="{f1(x)}" cy="{f1(y)}" rx="{f1(a)}" ry="{f1(b)}" fill="{f}"'+(f' transform="rotate({f1(r)} {f1(x)} {f1(y)})"' if r else '')+'/>'
def P(d,f,k=''):return f'<path d="{d}" fill="{f}"{k}/>'
def S(d,c,w,k=''):return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f1(w)}" stroke-linecap="round" stroke-linejoin="round"{k}/>'
def G(n,*k):return f'<g data-n="{n}">'+''.join(k)+'</g>'
def T(x,y,a,body,s=1):return f'<g transform="translate({f1(x)} {f1(y)}) rotate({f1(a)})'+(f' scale({s:g})' if s!=1 else '')+f'">{body}</g>'
def wob(cx,cy,rx,ry,seed,n=12,j=.08,alt=0):
    "a closed uneven shape; alt pushes every second point out, for frilly edges"
    R=random.Random(seed);pt=[]
    for i in range(n):
        t=2*math.pi*(i+R.uniform(-.25,.25))/n;q=1+(alt if i%2 else -alt)+R.uniform(-j,j);pt.append((cx+rx*q*math.cos(t),cy+ry*q*math.sin(t)))
    m=[((pt[i][0]+pt[(i+1)%n][0])/2,(pt[i][1]+pt[(i+1)%n][1])/2) for i in range(n)]
    return f'M{f1(m[-1][0])} {f1(m[-1][1])}'+''.join(f'Q{f1(pt[i][0])} {f1(pt[i][1])} {f1(m[i][0])} {f1(m[i][1])}' for i in range(n))+'Z'
def spread(seed,cx,cy,rx,ry,gap,n):
    "n points inside an ellipse, never closer than gap"
    R=random.Random(seed);o=[]
    for _ in range(4000):
        a=R.uniform(0,6.283);q=math.sqrt(R.random());x=cx+rx*q*math.cos(a);y=cy+ry*q*math.sin(a)
        if all((x-u)**2+(y-v)**2>=gap*gap for u,v in o):o.append((x,y))
        if len(o)>=n:break
    return o
def ball(x,y,r,p,shade,main,hi):return C(x,y,r,p[shade])+C(x-r*.09,y-r*.09,r*.88,p[main])+S(f'M{f1(x-r*.52)} {f1(y-r*.2)}Q{f1(x-r*.42)} {f1(y-r*.54)} {f1(x-r*.06)} {f1(y-r*.6)}',p[hi],max(2.6,r*.24))
def plate(p,r=79):return G('Plate',C(100,100,95,p['plate']),C(100,100,r,p['well']))
def dip(p,lo,x,y,sauce,hi,bits):
    "a small white dish with the hot sauce that comes with the plate; `bits` are the pieces of chili and garlic in it: colour and place"
    r=25.5 if not lo else 28
    o=C(x+1,y+3,r,p['plate2'])+C(x,y,r,p['white'])+C(x,y+1,r*.79,sauce)+S(f'M{f1(x-r*.51)} {f1(y-r*.2)}Q{f1(x-r*.31)} {f1(y-r*.5)} {f1(x)} {f1(y-r*.54)}',hi,3 if not lo else 4)
    return G('Sauce',o,*(P(wob(x+u,y+v,(3.4 if not lo else 5),(2.8 if not lo else 4.2),i+1,7,.15),c) for i,(c,u,v) in enumerate(bits if not lo else bits[:3])))
def cooked(x,y,a,p,lo,s=1):
    "a fried basil leaf: dark, folded over itself"
    return T(x,y,a,P('M-17 3C-13 -9 2 -13 12 -6C19 -1 20 7 14 12C10 6 5 5 -1 7C-7 10 -14 9 -17 3Z',p['bas'])+P('M12 -6C19 -1 20 7 14 12C10 6 5 5 -1 7C5 3 10 -1 12 -6Z',p['bas2'])+('' if lo else S('M-11 2Q-3 -4 6 -4',p['bas3'],2)),s)
def leaf(x,y,a,p,lo,s=1):
    "a fried basil leaf, flat: pointed, with its rib"
    return T(x,y,a,P('M-18 3C-12 -10 5 -12 19 -1C8 11 -9 13 -18 3Z',p['bas2'])+P('M-17 1.500C-11 -10 5 -11.500 18 -1.500C7 8 -8 10 -17 1.500Z',p['bas'])+S('M-13 1Q0 -4 13 -2'+('' if lo else 'M-4 -1.500L0 -6M3 -2.500L7 -6M-2 -1.500L3 3'),p['bas3'],1.700 if not lo else 2.600),s)
def slices(L,p,lo,n):
    "chopped red chili; n pieces"
    o=''
    for i,(x,y,a) in enumerate(L[:n]):o+=T(x,y,a,P('M-8 -3.500C-3 -6 4 -5.500 8 -2C9 1 7 4 3 4C-2 5 -7 4 -8.500 1Z',p['chili'])+('' if lo else S('M-4 -1.500Q0 -3 4 -1.500',p['chili2'],1.8)),1.7 if lo else 1.15)
    return G('Chili',o) if n else ''
HEAT=(0,2,4,7);FEW=(0,2,3,5);SMALL=76   # chili pieces per spice level; FEW at small sizes, never two levels alike
PORTION=set()   # what an order changes in the size of a part: 'less-rice', 'fewer' noodles, 'more' of the meat. Every part stays on the plate
ONE={'basil','papaya'}   # the plates that follow the order: with less spicy one chili stays, because two still look hot to somebody who sees only this plate
def chilies(d,lo,spice):return 1 if d in ONE and spice==1 else (FEW if lo else HEAT)[spice]
def fried_egg(p,lo,x,y,s=1):
    b=wob(0,0,47,42,5,17,.05,.07)
    o=P(b,p['crisp'])+T(0,0,0,P(wob(0,0,43.500,38.500,5,17,.05,.065),p['crisp2']))+P(wob(-.5,-.5,40,35,5,17,.05,.045),p['white'])
    if not lo:o+=''.join(C(u,v,r,p['crisp']) for u,v,r in((-39,10,2.4),(36,-17,2.6),(12,36,2.4),(-22,-32,2.2),(39,12,2)))+S('M-33 -2Q-32 10 -25 17',p['eggs'],3.5)
    return G('Egg',T(x,y,-8,o+G('Yolk',ball(3,-3,18.500 if not lo else 21,p,'yolk3','yolk','yolk2')),s))
def rice(p,lo,cx,cy,rx,ry,seed=2):
    R=random.Random(seed);g=''
    for x,y in spread(seed,cx,cy,rx*.82,ry*.82,17 if not lo else 30,40 if not lo else 9):a=R.uniform(0,3.14);g+=S(f'M{f1(x-3*math.cos(a))} {f1(y-3*math.sin(a))}L{f1(x+3*math.cos(a))} {f1(y+3*math.sin(a))}',p['rice2'],3 if not lo else 5)
    return G('Rice',P(wob(cx,cy+3,rx,ry,seed,20,.03,.02),p['rice2']),P(wob(cx,cy,rx-2,ry-2,seed,20,.03,.02),p['rice']),g)
# ---------- dishes ----------
def crispy(x,y,a,p,lo,s=1):
    "crispy pork belly: crackling on top, a pale fat layer, meat"
    r=lambda y0,h,c:P(f'M-15 {y0}Q0 {y0-1.5} 15 {y0}V{y0+h}Q0 {y0+h+1.5} -15 {y0+h}Z',p[c])
    return T(x,y,a,T(1,3,0,r(-11,23,'cmtd'))+r(-11,23,'cmt')+r(-7,8,'cfat')+r(-12,6,'crk')+('' if lo else S('M-10 -10.500L-6 -9M-1 -11L3 -9.500M8 -10.500L11 -9.500',p['crk2'],2)+S('M-12 6Q0 4.500 12 6',p['cfat'],2)),s)
def fishbit(x,y,a,p,lo,s=1,i=0):
    "a piece of fried fish: golden outside, white flakes where it broke"
    return T(x,y,a,P(wob(1,3.5,21,13,i+2,9,.12),p['fsh2'])+P(wob(0,0,21,13,i+2,9,.12),p['fsh3'])+P(wob(1,-1,16,8.500,i+6,8,.14),p['fsh'])+('' if lo else S('M-7 -6Q-3 -1 -7 5M1 -7Q5 -1 1 5M9 -6Q12 -1 9 4',p['fsh3'],1.8)),s)
def tofubit(x,y,a,p,lo,s=1):
    return T(x,y,a,P('M-14 -9Q0 -11 14 -9V12Q0 14 -14 12Z',p['tf2'])+P('M-14 -11Q0 -13 14 -11V6Q0 8 -14 6Z',p['tf'])+('' if lo else S('M-14 -11Q0 -13 14 -11M-9 1Q-2 3 5 1',p['tf3'],2.4)),s)
def squid(x,y,a,p,lo,s=1):
    return T(x,y,a,'<g fill="none" stroke-width="7">'+f'<ellipse cx="1" cy="2.5" rx="12" ry="8.500" stroke="{p["sq2"]}"/><ellipse cx="0" cy="0" rx="12" ry="8.500" stroke="{p["sq"]}"/></g>',s)
def piece(p,lo,meat,i,x,y,a,z):
    if meat=='crispy pork':return crispy(x,y,a,p,lo,1.05*z)
    if meat=='chicken':return slab(x,y,a,p,30,18,z,i+4,('gck','gck2','gck3','gck3'))
    if meat=='beef':return slab(x,y,a,p,34,18,z,i+4,('bf','bf2','bf3','bf3'))
    if meat=='fish':return fishbit(x,y,a,p,lo,z,i) if i%4!=3 or lo else ''
    if meat=='tofu':return tofubit(x,y,a,p,lo,z)
    if meat=='shrimp':return bigprawn(x,y,a,p,lo,.8*z if not lo else .68*z) if lo or i%2==0 else ''
    if meat=='seafood':return (bigprawn(x,y,a,p,lo,.8*z if not lo else .68*z) if i%2==0 else squid(x,y,a,p,lo,z)) if lo or i!=8 else ''
    raise ValueError('no drawing for '+meat)
def pieces(p,lo,meat,cx,cy,k=1):
    "the pieces of a stir-fry for every meat but minced pork"
    L=[(-40,-26,-20),(0,-42,8),(40,-24,24),(-46,12,14),(-8,-4,-16),(34,12,-10),(-22,38,-8),(18,42,18),(50,34,-30)] if not lo else [(-34,-20,-18),(20,-30,12),(-24,28,10),(28,22,-16)]
    z=1 if not lo else 1.45;o=[]
    for i,(x,y,a) in enumerate(L):
        x,y=cx+x*k,cy+y*k
        if meat=='crispy pork':o.append(crispy(x,y,a,p,lo,1.05*z))
        elif meat=='chicken':o.append(slab(x,y,a,p,30,18,z,i+4,('gck','gck2','gck3','gck3')))
        elif meat=='beef':o.append(slab(x,y,a,p,34,18,z,i+4,('bf','bf2','bf3','bf3')))
        elif meat=='fish':
            if i%4!=3 or lo:o.append(fishbit(x,y,a,p,lo,z,i))
        elif meat=='tofu':o.append(tofubit(x,y,a,p,lo,z))
        elif meat=='shrimp':
            if i in(0,2,4,6,7) or lo and i<3:o.append(bigprawn(x,y,a,p,lo,.72 if not lo else 1))
        elif meat=='seafood':o.append(bigprawn(x,y,a,p,lo,.72 if not lo else 1) if (i in(1,2) if lo else i%3==0) else squid(x,y,a,p,lo,z))
        else:raise ValueError('no drawing for '+meat)
    return ''.join(o)
def mound(p,lo,cx,cy,rx,ry,covered):
    "a heap of rice with small grains and an edge of its own, so that it stands out from the plate; no grains where something covers them"
    from more import pal2
    l=1.700 if not lo else 2.400;R=random.Random(7);n=46 if not lo else 24;q=pal2(p)
    L=[(cx+rx*.93*math.cos(6.283*k/n)*R.uniform(.97,1.02),cy+ry*.93*math.sin(6.283*k/n)*R.uniform(.97,1.02)) for k in range(n)]+spread(9,cx,cy,rx*.84,ry*.84,5.700 if not lo else 8.600,300 if not lo else 110)
    L=[v for v in L if not covered(*v)]
    return G('Rice',P(wob(cx,cy+1.500,rx+(3 if not lo else 4.500),ry+(3 if not lo else 4.500),7,20,.02,.02),p['rice2']),P(wob(cx,cy,rx,ry,7,20,.02,.02),q['gap']),S(''.join(f'M{f1(x-u)} {f1(y-v)}l{f1(2*u)} {f1(2*v)}' for x,y,u,v in ((x,y,l*math.cos(a),l*math.sin(a)) for x,y in L for a in [R.uniform(0,3.14)])),p['white'],5 if not lo else 7.600))
def birdseye(x,y,a,p,lo,s=1):
    "a small red chili, whole and thin, with its green stem; a short slice reads as a tomato or a bean"
    d='M-13 -2.800C-7 -6.200 5 -5 17 3.500C6 5.400 -7 5.200 -13 2.200Z'
    return T(x,y,a,P(d,p['tom3'],' transform="translate(.6 2)"')+P(d,p['chili'])+('' if lo else S('M-8 -1.800Q0 -2.600 7 .600',p['chili2'],1.500))+S('M-14 -.400Q-18 -1 -20 -4',p['bas3'],2.600)+P('M-10.500 -4.200L-15.500 -2.600V2.200L-10.500 3.200L-12 -.400Z',p['bas3']),s*(1 if not lo else 1.6))
def mince(p,lo,cx,cy,wide=0):
    "fried mince: small rough crumbs that stick together, each colour one path; one smooth oval reads as a bean. Six shapes come again in whole numbers at half the size, so that the file stays small"
    R=random.Random(11);k=2 if not lo else 3.8;c=('mince','minced','pork','mpork4');o=''
    def shape(q):
        t=R.uniform(0,6.283);L=[(round(q*R.uniform(.7,1.2)*math.cos(t+1.047*i)),round(q*.86*R.uniform(.7,1.2)*math.sin(t+1.047*i))) for i in range(6)]
        return L[0],'l'+' '.join(f'{m-u} {n-v}' for (u,v),(m,n) in zip(L,L[1:])).replace(' -','-')+'z'
    big=[shape(3.700*k) for _ in range(6)];tip=shape(1.300*k)
    def put(x,y,s):(u,v),d=s;return f'M{round(x*2)+u} {round(y*2)+v}{d}'
    L=sorted(spread(3,cx,cy,37+wide,54+wide*.3,6.400 if not lo else 13,(120 if not wide else 165) if not lo else 26),key=lambda q:q[1]);band=30 if not lo else 9
    for i in range(0,len(L),band):
        by={};tips=''
        for j,(x,y) in enumerate(L[i:i+band]):
            r=1.700*k;t=R.uniform(0,3.142);u,v=r*.7*math.cos(t),r*.6*math.sin(t);q=c[j%4]
            by[q]=by.get(q,'')+put(x+u,y+v,big[(i+j)%6])+put(x-u,y-v,big[(i+j*5+3)%6])
            if j%3==0:tips+=put(x-r*.3,y-r*.4,tip)
        o+=P(''.join(by.values()),p['sauce'],' transform="translate(0 3)"')+''.join(P(d,p[q]) for q,d in by.items())+P(tips,p['pk1'])
    return '<g transform="scale(.5)">'+o+'</g>'
def bite(x,y,a,p,s,sd):
    "a torn bite of fried chicken breast: pale meat, browned at the edge and in one patch, sauce along its foot. Curved lines on it read as fish, and even blocks as tofu"
    R=random.Random(sd+20);k=[(-16,-2),(-9,-9),(1,-7),(8,-11),(16,-4),(12,3),(13,9),(2,8),(-5,11),(-12,7)];k=[(u+R.uniform(-2.600,2.600),v+R.uniform(-2.200,2.200)) for u,v in k]
    j=lambda f,w,q:f'<path d="M{"L".join(f"{f1(u*q)} {f1(v*q)}" for u,v in k)}Z" fill="{f}" stroke="{f}" stroke-width="{w}" stroke-linejoin="round"/>'
    return T(x,y,a,T(.4,3,0,j(p['pp2'],4,1))+j('#c8824c',4,1)+T(0,-.8,0,j('#f2d3aa',3,.78))+P(wob(6,3,5,3,sd,7,.3),'#dca06a')+S('M-9 -3L-3 -1.500M-1 -4.500L5 -3.500',p['gck'],1.500)+S('M-10 -8.500Q-7 -10 -3 -8.500',p['gloss'],1.300),s)
def basil_rice(p,lo,meat,spice,egg,omelette):
    "holy basil the way a stall plates it: rice on one side, the stir-fry beside it, the egg on the rice; the mince is pink-brown and never tan, because pale lumps read as peanuts"
    from more import belly,clove,pal2
    p={**pal2(p),'minced':'#c68872'}
    cx,cy=134,103
    more='more' in PORTION;wide=11 if more else 0
    m=P(wob(cx-wide*.9,cy+2,41+wide,59+wide*.3,6,15,.07,.06),'#b5745c' if meat=='beef' else p['pmd'])   # dark meat needs a lighter sauce, or both run together
    if meat=='minced pork':m+=mince(p,lo,cx-wide*.9,cy,wide)
    else:
        m+=S('M104 128Q110 148 126 155M160 74Q169 90 167 108',p['pp2'] if meat!='beef' else '#cf957a',5)
        few=dict(shrimp=[(120,68,-24),(151,78,38),(125,98,8),(152,113,64),(117,126,-34),(144,144,16)],beef=[(133,60,10),(115,79,-24),(150,80,30),(131,99,-12),(155,106,64),(113,116,20),(142,125,-22),(121,145,-8),(148,150,34)])
        few['crispy pork']=[(130,60,-16),(153,82,26),(116,88,-34),(140,104,10),(114,122,18),(153,124,-24),(132,146,-8)]
        few['chicken']=[(134,58,14),(114,78,-26),(150,80,34),(130,98,-10),(158,106,68),(112,116,24),(142,124,-20),(120,144,-8),(149,148,30)]
        L=few[meat] if not lo and meat in few else [(134,62,8),(116,80,-18),(152,84,20),(132,102,-14),(112,122,14),(156,116,-12),(136,134,12),(120,152,-10),(150,148,24)] if not lo else [(132,68,-10),(148,104,16),(118,122,-12),(142,146,12)]
        if more:L=[(96,64,20),(92,92,-24),(95,120,16),(101,146,-14)]+L
        for i,(x,y,a) in enumerate(L):
            y-=5
            if lo or meat not in few:m+=piece(p,lo,meat,i,x-(7 if meat in('shrimp','seafood') and x>130 else 0),y,a,.86 if not lo else 1.2)
            elif meat=='shrimp':m+=bigprawn(x-4,y,a,p,lo,.68)
            elif meat=='beef':m+=slab(x,y,a,{**p,'bf2':'#4f211b'},(31,24,28)[i%3],(15,17,13)[i%3],1,i+4,('bf','bf2','bf3','bel3'),1)
            elif meat=='crispy pork':m+=belly(x,y,a,p,lo,(.92,.8,.86)[i%3],i)
            else:m+=bite(x,y,a,p,(1,.84,.94)[i%3],i)
    ga=G('Garlic',*(clove(x,y,a,p,.68) for x,y,a in((143,68,30),(121,112,-40),(140,140,70)))) if not lo else ''
    lv=G('Basil',*(leaf(x,y-5,a,p,lo,.86 if not lo else 1.4) for x,y,a in ([(112,64,-30),(159,70,44),(150,99,-16),(104,102,70),(162,130,-60),(112,150,36),(140,162,-8)] if not lo else [(118,86,-40),(156,84,50),(134,128,8)])))
    ch=G('Chili',*(birdseye(x,y-5,a,p,lo,.88 if not lo else 1) for x,y,a in([(124,94,24),(143,122,-28),(136,60,-12),(126,142,30),(156,106,70),(150,146,-40),(116,82,-60)] if not lo else [(136,96,-20),(126,150,20),(154,126,60),(136,66,10),(114,112,70)])[:chilies('basil',lo,spice)])) if spice else ''
    om=G('Omelette',T(66 if not egg else 60,98 if not egg else 132,-10,'<g transform="'+('scale(.58) ' if not egg else 'scale(.46) ')+'translate(-106 -88)">'+P(sheet_(1.02,lo),p['egg2'])+P(sheet_(1,lo,seed=3,fr=.03,grow=-5.5,ph=2.6),p['egg'])+''.join(T(x,y,r,P(wob(0,0,u,v,x,9,.2),p['egg3'])) for x,y,u,v,r in((66,76,15,8,-30),(118,60,18,7,8),(142,108,18,8,-18),(92,112,18,7,14)))+''.join(blister(x,y,r,p,x) for x,y,r in((86,86,8),(112,82,7),(132,86,7),(108,106,8)))+'</g>')) if omelette else ''
    return plate(p)+mound(p,lo,*((70,103,43,57) if 'less-rice' not in PORTION else (76,104,31,40)),lambda x,y:((x-cx+wide)/(38+wide))**2+((y-cy)/56)**2<1 or egg and not omelette and ((x-63)/33)**2+((y-98)/31)**2<1)+G('Meat',m)+ga+lv+ch+(fried_egg(p,lo,64,98 if not omelette else 80,.86 if not omelette else .74) if egg else '')+om
def basil(p,lo,meat='minced pork',spice=1,egg=1,on_rice=1,omelette=0):
    if on_rice:return basil_rice(p,lo,meat,spice,egg,omelette)
    cx,cy=(100,102) if not on_rice else (108,92)
    R=random.Random(11);c=('pork','pork2','pork3','pork');pts=sorted(spread(3,cx,cy,64 if not on_rice else 56,58 if not on_rice else 48,9.800 if not lo else 21,120 if not lo else 24),key=lambda q:q[1])
    m=P(wob(cx,cy+2,70 if not on_rice else 62,64 if not on_rice else 54,6,14,.05,.03),p['sauce'])
    if meat!='minced pork':m+=pieces(p,lo,meat,cx,cy+2,1 if not on_rice else .86);pts=[]
    for i,(x,y) in enumerate(pts):
        r=R.uniform(5.2,8.6)*(1 if not lo else 2);m+=P(wob(x,y,r*1.05,r*R.uniform(.62,.95),i,7,.34),p[c[R.randrange(4)]])
        if not lo and i%5==0:m+=S(f'M{f1(x-2.500)} {f1(y-2)}L{f1(x+1.500)} {f1(y-3)}',p['gloss'],1.8)
    L=[(52,84,-30),(66,140,20),(104,154,-10),(142,134,50),(40,112,80),(150,104,-60),(84,118,160),(118,122,30)]
    if on_rice:L=[(66,76,-30),(80,126,10),(118,136,-14),(150,112,50),(56,100,80),(92,106,150),(126,112,30)]
    if not egg:L+=[(112,72,-20),(82,58,30)]
    if lo:L=L[1:7:2]+L[8:10]
    lv=G('Basil',*(cooked(x,y,a,p,lo,1.05 if not lo else 1.5) for x,y,a in L))
    ch=slices([(76,150,-20),(136,150,24),(58,122,60),(108,136,-40),(46,96,10),(154,120,80),(90,134,30)] if not on_rice else [(96,130,-20),(138,126,24),(70,110,60),(112,118,-40),(60,86,10),(156,98,80),(84,112,30)],p,lo,chilies('basil',lo,spice))
    return plate(p)+(rice(p,lo,92,108,74,68) if on_rice else '')+G('Meat',m)+lv+ch+(fried_egg(p,lo,cx+16,cy-26,1.08 if not on_rice else 1) if egg else '')+(G('Omelette',T(cx-22 if egg else cx+8,cy+34 if egg else cy-28,-10,P(sheet_(1.02,lo),p['egg2'])+P(sheet_(1,lo,seed=3,fr=.03,grow=-5.5,ph=2.6),p['egg'])+''.join(T(x,y,r,P(wob(0,0,u,v,x,9,.2),p['egg3'])) for x,y,u,v,r in((66,76,15,8,-30),(118,60,18,7,8),(142,108,18,8,-18),(92,112,18,7,14)))+''.join(blister(x,y,r,p,x) for x,y,r in((86,86,8),(112,82,7),(132,86,7),(108,106,8))),1).replace('scale(1)','').replace('">','"><g transform="scale(.6) translate(-106 -88)">',1).replace('</g>','</g>')+'</g>') if omelette else '')
def blister(x,y,r,p,sd=1):
    "a puffed bubble: browned underneath, pale on top"
    return P(wob(x+r*.1,y+r*.22,r*1.08,r*.9,sd,8,.12),p['egg5'])+P(wob(x-r*.04,y-r*.06,r*.9,r*.7,sd,8,.1),p['egg'])+S(f'M{f1(x-r*.45)} {f1(y-r*.1)}Q{f1(x-r*.3)} {f1(y-r*.48)} {f1(x+r*.1)} {f1(y-r*.48)}',p['egg4'],max(1.8,r*.24))
def slab(x,y,a,p,l=30,h=16,s=1,sd=0,c=('pk1','pk2','pk3','fat'),g=2):
    "a thin flat slice of cooked meat: uneven corners, a pale fat edge, two grain lines"
    k=[(-.50,-.22),(-.22,-.50),(.16,-.42),(.46,-.50),(.52,.10),(.22,.50),(-.12,.38),(-.44,.50)]
    R=random.Random(sd);k=[(u+R.uniform(-.05,.05),v+R.uniform(-.09,.09)) for u,v in k];d='M'+'L'.join(f'{f1(u*l)} {f1(v*h)}' for u,v in k)+'Z'
    j=lambda f:f'<path d="{d}" fill="{f}" stroke="{f}" stroke-width="4" stroke-linejoin="round"/>'
    return T(x,y,a,T(1,3,0,j(p[c[1]]))+j(p[c[0]])+S(f'M{f1(k[0][0]*l)} {f1(k[0][1]*h)}L{f1(k[1][0]*l)} {f1(k[1][1]*h)}L{f1(k[2][0]*l)} {f1(k[2][1]*h)}L{f1(k[3][0]*l)} {f1(k[3][1]*h)}',p[c[3]],3)+S(f'M{f1(-l*.3)} {f1(h*.06)}Q0 {f1(-h*.14)} {f1(l*.32)} {f1(h*.02)}'+(f'M{f1(-l*.24)} {f1(h*.32)}Q0 {f1(h*.14)} {f1(l*.2)} {f1(h*.26)}' if g>1 else ''),p[c[2]],1.8),s)
def sheet_(k,lo,cx=106,cy=88,rx=72,ry=52,seed=5,fr=.045,grow=0,ph=0):
    "one uneven outline: big soft lobes first, then a crisp frill; ph moves the lobes, so two sheets never run parallel"
    R=random.Random(seed);n=40 if not lo else 22;pt=[]
    for i in range(n):
        t=2*math.pi*i/n;q=1+.075*math.sin(2*t+.6)+.065*math.sin(3*t+2.1)+.045*math.sin(5*t+.4)+(.045*math.sin(4*t+ph)+.035*math.sin(7*t+ph*2) if ph else 0)+(fr if i%2 else -fr)*(.4+1.1*R.random());pt.append((cx+(rx*k+grow)*q*math.cos(t),cy+(ry*k+grow)*q*math.sin(t)))
    m=[((pt[i][0]+pt[(i+1)%n][0])/2,(pt[i][1]+pt[(i+1)%n][1])/2) for i in range(n)]
    return f'M{f1(m[-1][0])} {f1(m[-1][1])}'+''.join(f'Q{f1(pt[i][0])} {f1(pt[i][1])} {f1(m[i][0])} {f1(m[i][1])}' for i in range(n))+'Z'
def omelette(p,lo):
    "deep-fried in a wok: one uneven, puffed sheet, browned in patches all over, crisp here and there at the edge"
    o=P(sheet_(1.01,lo),p['egg2'])+P(sheet_(1.01,lo,seed=5,grow=-2.200),p['egg3'])+P(sheet_(1,lo,seed=3,fr=.05,grow=-5,ph=2.6),p['egg'])
    A=[(60,82,15,8,-30),(84,60,16,6,-12),(122,54,15,6,8),(156,76,10,12,20),(148,112,17,7,-18),(112,126,18,6,4),(78,112,15,7,24),(108,90,15,7,-14),(132,86,9,6,30)] if not lo else [(62,84,19,11,-30),(116,58,22,9,4),(146,108,20,10,-18),(100,108,20,9,10)]
    for i,(x,y,u,v,r) in enumerate(A):
        o+=T(x,y,r,P(wob(0,0,u,v,i+3,9,.2),p['egg3']))
    folds=[('M52 92Q70 78 92 84T134 72',5),('M84 118Q108 104 130 112T162 96',5),('M98 58Q114 66 134 58',4)] if not lo else [('M54 94Q82 78 128 78',7),('M88 118Q118 102 158 98',7)]
    o+=''.join(T(0,2.200,0,S(d,p['egg3'],w))+S(d,p['egg4'],w*.62) for d,w in folds)
    from more import loose,pal2
    return plate(p)+loose(pal2(p),lo,94,120,64,58,'gap',('rice','rice','rice'),3)+G('Omelette','<g transform="rotate(-10 108 88) translate(9 5) scale(.92)">'+o+'</g>')+dip(p,lo,150,150,'#d8351f','#ff9a7d',[('#8e1b12',-7,4),('#ffe3a3',6,-3),('#8e1b12',6,9),('#ffe3a3',-3,12),('#8e1b12',-1,-4),('#ffe3a3',11,3)])
def swirl(cx,cy,r0,r1,step,a0,sweep,w,cols,k=.8):
    "a twist of noodles curling round one centre"
    o='';r=r1;i=0
    while r>=r0:
        q0=math.radians(a0+i*23);q1=math.radians(a0+i*23+sweep);x=lambda t:(cx+r*math.cos(t),cy+r*k*math.sin(t));u,v=x(q0);m,n=x(q1)
        o+=S(f'M{f1(u)} {f1(v)}A{f1(r)} {f1(r*k)} 0 {int(sweep>180)} 1 {f1(m)} {f1(n)}',cols[i%len(cols)],w);r-=step;i+=1
    return o
def across(L,w,cols):return ''.join(S(d,cols[i%len(cols)],w) for i,d in enumerate(L))
def strand(R,x,y,l,bend,c,w):
    a=R.uniform(0,180);b=R.uniform(-bend,bend);d=R.uniform(-bend,bend)
    return T(x,y,a,S(f'M{f1(-l/2)} 0C{f1(-l/5)} {f1(b)} {f1(l/5)} {f1(d)} {f1(l/2)} {f1((b-d)*.2)}',c,w))
def wedge(x,y,a,p,s=1):
    "tomato wedge, cut side up, seeds showing"
    return T(x,y,a,P('M-21 -3C-15 13 15 13 21 -3C12 -13 -12 -13 -21 -3Z',p['tom3'])+P('M-19 -4C-13 8 13 8 19 -4C11 -12 -11 -12 -19 -4Z',p['tom'])+P('M-12 -4C-9 2 -3 2 -2 -4C-4 -8 -10 -8 -12 -4ZM3 -4C4 2 10 2 12 -4C10 -8 5 -8 3 -4Z',p['tom2'])+''.join(E(u,-4,1.3,2,p['seed']) for u in(-8.5,-5.5,6,9)),s)
def peanut(x,y,a,p,s=1):return T(x,y,a,E(0,0,6.500,4.400,p['nut2'])+E(-.6,-.7,5.600,3.500,p['nut'])+S('M-3 -1.200Q-1 -2.800 1.500 -2.400',p['seed'],1.3),s)
def dried(x,y,a,p,s=1):return T(x,y,a,S('M-5 4C-7 -4 1 -8 6 -2',p['shr'],5.4)+S('M6 -2L8 3',p['shr2'],2.8),s)
def baton(x,y,a,l,p,c='bean',d='bean2',w=8,lo=0):return T(x,y,a,P(f'M{f1(-l/2)} {f1(-w/2)}H{f1(l/2)}V{f1(w/2)}H{f1(-l/2)}Z',p[c])+('' if lo else E(l/2,0,1.8,w/2,p[d])))
def tiny(x,y,a,p,s=1):
    "a dried shrimp: small, curled tight, wrinkled, tail on"
    return T(x,y,a,S('M-6 5C-10 -5 0 -10 7 -4',p['shr2'],7)+S('M-6 4.500C-9 -4 0 -9 6.500 -4',p['shr'],4.600)+S('M-9.500 -.500L-5 0M-5.500 -7L-3 -3M1.500 -9L1 -4.500',p['shr2'],1.500)+P('M5 -5L12 -5L9 -1.500L11 2L4.500 -1.500Z',p['shr2']),s)
def papaya(p,lo,spice=1,nuts=1,shrimp=1):
    "one loose heap of thin shreds that lie mostly the same way, and on it what the stall pounds in"
    R=random.Random(8);cs=('pap3','pap2','pap','pap2','pap')
    def shred(x,y,l,c,w,lean):return T(x,y,lean+R.uniform(-24,24),S(f'M{f1(-l/2)} {f1(R.uniform(-3,3))}Q0 {f1(R.uniform(-11,11))} {f1(l/2)} {f1(R.uniform(-3,3))}',c,w))
    pts=spread(12,100,102,47,43,7.600 if not lo else 17,84 if not lo else 20)
    s=P(wob(100,103,58,52,9,17,.05,.03),p['pap3'])+''.join(shred(x,y,R.uniform(36,54),p[cs[i%5]],3.400 if not lo else 7,(-28,22,-8)[i%3]) for i,(x,y) in enumerate(pts))
    top=''.join(shred(x,y,R.uniform(36,50),p[cs[1+i%4]],3.400 if not lo else 7,-20+i*9) for i,(x,y) in enumerate([(92,80),(112,98),(92,116),(122,82),(80,100)] if not lo else [(104,100)]))
    be=G('Beans',*(baton(x,y,a,25 if not lo else 36,p,lo=lo,w=6.500 if not lo else 10) for x,y,a in((60,80,-34),(145,100,66),(96,146,8),(112,58,18))[:4 if not lo else 2]))
    tm=G('Tomato',*(wedge(x,y,a,p,.96 if not lo else 1.35) for x,y,a in((66,120,-24),(130,132,28),(138,68,-38))[:3 if not lo else 2]))
    half=lambda x,y,a:T(x,y,a,P('M-6 1.500C-5 -6 5 -6 6 1.500Z',p['nut2'])+P('M-5 .500C-4 -4.500 4 -4.500 5 .500Z',p['seed']))
    nu=G('Peanuts',*(peanut(x,y,a,p,1.100 if not lo else 1.700) for x,y,a in((98,86,20),(114,96,-30),(96,108,60),(118,114,15))[:4 if not lo else 3]),*([] if lo else [half(*v) for v in((86,94,-20),(106,106,40),(108,122,10),(126,104,-50))])) if nuts else ''
    sh=G('Dried shrimp',*(tiny(x,y,a,p,1.250 if not lo else 2) for x,y,a in((132,92,0),(84,136,40),(76,86,-30),(108,72,16))[:4 if not lo else 1])) if shrimp else ''
    ch=slices([(88,70,20),(120,124,-30),(70,102,70),(112,142,10),(146,84,50),(106,60,-60),(94,122,30)],p,lo,chilies('papaya',lo,spice))
    return plate(p)+G('Papaya',s)+tm+be+G('Papaya on top',top)+nu+sh+ch
def lime(x,y,a,p,s=1):return T(x,y,a,P('M-22 -5C-20 15 20 15 22 -5C12 -9 -12 -9 -22 -5Z',p['lime'])+P('M-19 -5C-16 10 16 10 19 -5C10 -8 -10 -8 -19 -5Z',p['lime2'])+S('M0 -4V5M-4 -4L-10 3M4 -4L10 3',p['lime3'],2.4),s)
def prawn(x,y,a,p,s=1):return T(x,y,a,S('M-13 9C-18 -8 2 -19 14 -6',p['shr'],11)+S('M-13 -3L-8 0M-4 -11L-2 -5M6 -12L5 -6',p['shr2'],2.2)+P('M12 -8L25 -3L20 1L23 7L10 -1Z',p['shr2']),s)
def padthai(p,lo,shrimp=0,egg=1,nuts=1):
    w=4.3 if not lo else 7.5;st=5.1 if not lo else 8.6;A=[p['pt'],p['pt3'],p['pt2'],p['pt'],p['pt3']]
    n=P(wob(114,110,57,52,3,16,.03),p['pt4'])
    for x,y,r,a0,sw in((92,92,34,150,310),(140,94,33,-60,315),(138,130,33,20,310),(94,132,33,80,315),(116,110,34,200,330)):n+=E(x,y,r+w/2,r*.8+w/2,p['pt4'])+swirl(x,y,6 if not lo else 9,r,st,a0,sw,w,A)
    n+=across(['M66 104C84 84 104 124 128 100S156 88 170 108','M84 74C100 92 124 66 140 86S162 112 158 136','M70 128C92 112 100 144 126 128S152 134 164 126','M92 158C98 138 122 150 128 122S116 92 134 74','M62 116C60 100 72 84 88 82M146 152C158 152 170 146 172 134','M112 62C126 56 142 62 152 72'] if not lo else ['M68 110C88 88 108 126 130 102S156 96 168 112','M88 80C106 94 124 70 146 90','M76 138C98 122 120 148 154 132'],w,[p['pt3'],p['pt']])
    eg=G('Egg',*(P(wob(x,y+1.5,r,r*.7,i,7,.2),p['egg5'])+P(wob(x,y,r,r*.68,i,7,.2),p['scr']) for i,(x,y,r) in enumerate([(92,104,12),(142,112,13),(112,142,11)] if not lo else [(92,106,17),(140,126,16)]))) if egg else ''
    tf=G('Tofu',*(T(x,y,a,P('M-11 -8H11V8.500H-11Z',p['tofu2'])+P('M-9.500 -8H11V5H-9.500Z',p['tofu']),1 if not lo else 1.4) for x,y,a in((118,96,24),(100,124,-20),(134,136,14))[:3 if not lo else 1]))
    cv=G('Chives',*(baton(x,y,a,28 if not lo else 38,p,w=6 if not lo else 9.5,lo=1) for x,y,a in((118,78,-24),(84,122,58),(150,96,64),(120,120,-10))[:4 if not lo else 2]))
    sp=''
    for i,(x,y) in enumerate(spread(2,54,70,21,22,9 if not lo else 17,16 if not lo else 6)):
        a=R_(i,-55,35);sp+=T(x,y,a,S('M-14 3Q0 -7 14 1',p['spr2'],6 if not lo else 9.5)+S('M-14 2Q0 -8 14 0',p['spr'],4.2 if not lo else 7)+(C(-15,2.500,3,p['sprh']) if not lo else ''))
    pts=sorted(spread(6,58,140,17,13,4.6 if not lo else 11,34 if not lo else 6),key=lambda t:t[1])+([(80,130),(40,150),(74,158)] if not lo else [])
    pn=G('Peanuts',P(wob(58,141,17,12,4,12,.12),p['nut2']),*(P(wob(x+.6,y+1,r,r*.8,i,6,.22),p['nut2'])+P(wob(x,y,r,r*.78,i,6,.22),p['nut']) for i,(x,y) in enumerate(pts) for r in[2.5+(i%3)*.7 if not lo else 6.5])) if nuts else ''
    if 'fewer' in PORTION:n=T(17,18,0,n,.85)
    pr=[prawn(108,92,-10,p,1.15 if not lo else 1.5),prawn(134,124,40,p,1.1 if not lo else 1.4)]+([prawn(146,86,70,p,1.05),prawn(100,130,-40,p,1.05)] if 'more' in PORTION else [])
    return plate(p)+G('Noodles',n)+eg+tf+cv+(G('Shrimp',*pr) if shrimp else '')+G('Bean sprouts',sp)+pn+G('Lime',lime(122,44,14,p,1.05 if not lo else 1.35))
def R_(i,a,b):return random.Random(i*7+1).uniform(a,b)
def chicken(p,lo):
    "half a leg quarter, flattened, grilled and chopped across: it still reads as a chicken leg"
    # x0,x1 and the outline at each cut (top,bottom)
    X=[-74,-50,-24,2,26,48];U=[14,35,43,40,29,18];D=[16,38,45,41,30,19];g=2.6 if not lo else 3.6;o=''
    o+=T(0,0,0,P('M50 -15C62 -12 68 -7 76 -7C82 -13 90 -8 87 -1C92 4 86 13 79 9C70 10 62 14 50 17Z',p['skin2'])+P('M70 -5C78 -5 79 -11 84 -9C89 -6 85 -1 85 0C89 4 84 10 79 7C76 5 73 6 70 6Z',p['meat']))
    for i in range(5):
        a,b=X[i]+g,X[i+1]-g if i<4 else X[i+1]+4;t,u,e,f=U[i],U[i+1],D[i],D[i+1]
        if i==0:d=f'M{f1(b)} {f1(-u)}C{f1(a+8)} {f1(-u+2)} {f1(a-6)} {f1(-t-2)} {f1(a-5)} 2C{f1(a-4)} {f1(e+6)} {f1(a+10)} {f1(f)} {f1(b)} {f1(f)}Z'
        else:d=f'M{f1(a+2)} {f1(-t-1)}Q{f1((a+b)/2)} {f1(-max(t,u)-3)} {f1(b-2)} {f1(-u)}Q{f1(b)} {f1(-u)} {f1(b)} {f1(-u+4)}V{f1(f-4)}Q{f1(b)} {f1(f)} {f1(b-2)} {f1(f)}Q{f1((a+b)/2)} {f1(max(e,f)+3)} {f1(a+2)} {f1(e+1)}Q{f1(a)} {f1(e+1)} {f1(a)} {f1(e-3)}V{f1(-t+3)}Q{f1(a)} {f1(-t-1)} {f1(a+2)} {f1(-t-1)}Z'
        m=(a+b)/2;h=min(t,u) if i else 28
        o+=T(4,3.5,0,P(d,p['meat2']))+T(2.6,2,0,P(d,p['meat']))+P(d,p['skin'])
        o+=P(wob(m-1,-h*.42,8,h*.34,i+1,8,.2),p['skin3'])+P(wob(m,h*.55,8.5,h*.26,i+9,8,.2),p['skin2'])
        if not lo or i%2==0:o+=P(wob(m,(-h-1 if i%2 else h-1)*.88,7,4.500,i+4,7,.28),p['char'])
        if not lo:o+=P(wob(m+3,h*.08,2.6,2,i,5,.2),p['char'])+S(f'M{f1(m-5)} {f1(-h*.55)}L{f1(m-5)} {f1(-h*.25)}',p['gloss'],2.4)
    dip=G('Dip',C(148,146,30,p['plate2']),C(148,145,26,p['white']),C(148,146,21,p['jaew']),*([] if lo else [*(C(x,y,1.900,p['chili']) for x,y in((140,142),(152,152),(156,140),(145,154))),*(C(x,y,1.500,p['nut']) for x,y in((149,144),(139,150),(158,148),(151,136)))]),S('M135 140Q138 133 145 131',p['gloss'],2.6))
    return plate(p)+G('Chicken',T(98,86,-22,o,.98))+dip
def noodle(p,lo,egg=0):
    w=4.4 if not lo else 7.6;st=5.1 if not lo else 8.8;A=[p['noo'],p['noo'],p['noo2']]
    o=P(wob(88,118,54,45,6,14,.03),p['noo2'])
    for x,y,r,a0,sw in((68,106,31,120,315),(106,118,33,-70,320),(78,134,31,40,315)):o+=E(x,y,r+w/2,r*.8+w/2,p['noo2'])+swirl(x,y,5 if not lo else 8,r,st,a0,sw,w,A)
    o+=across(['M42 122C62 104 84 140 104 116S124 100 134 112','M56 146C76 126 92 152 116 134','M60 98C80 112 96 90 122 106','M46 134C68 118 90 134 112 124','M88 152C92 132 104 128 104 104'] if not lo else ['M46 126C68 106 88 140 128 112','M60 146C82 128 98 146 118 132'],w,[p['noo']])
    be=G('Beef',*(T(x,y,a,P(wob(1,3,23,14,i+2,10,.1),p['beef3'])+P(wob(0,0,23,14,i+2,10,.1),p['beef'])+('' if lo else S('M-13 -3Q0 -9 13 -3M-14 3Q0 -2 14 3',p['beef2'],2.6)),1 if not lo else 1.2) for i,(x,y,a) in enumerate([(58,78,-28),(84,66,-8),(72,88,-18)][:3 if not lo else 2])))
    r=15.500 if not lo else 19
    mb=G('Meatballs',ball(144,112,r,p,'ball3','ball','ball2'),ball(126,140,r,p,'ball3','ball','ball2'),*([] if lo else [T(152,142,-20,E(0,0,14,12,p['ball3'])+E(-1,-1.5,12.4,10,p['ball2'])+''.join(C(u,v,1.4,p['ball']) for u,v in((-5,-3),(3,-4),(5,2),(-2,3))))]))
    lf='M0 0C8 -8 26 -8 38 0C26 7 8 7 0 0Z'
    mg=G('Morning glory',*(T(x,y,a,P(lf,p['mg'])+('' if lo else S('M5 0H29',p['mg2'],1.8)),s*(1 if not lo else 1.2)) for x,y,a,s in((110,84,8,1),(112,94,30,.95),(106,76,-16,.9))[:3 if not lo else 2]))
    ga='' if lo else G('Fried garlic',*(P(wob(x,y,3.4,2.700,i,5,.25),p['gar']) for i,(x,y) in enumerate([(92,104),(76,118),(104,128),(62,124),(88,140)])))
    on=G('Spring onion',*(C(x,y,4.800 if not lo else 7,p['mg2'])+C(x,y,2 if not lo else 3,p['mg']) for x,y in((98,116),(70,134),(84,98),(112,152),(48,122))[:5 if not lo else 2]))
    oil='' if lo else ''.join(C(x,y,r,p['oil'],' fill-opacity=".55"') for x,y,r in((166,92,4),(158,80,2.6),(42,152,3),(104,168,3.6),(116,172,2),(36,92,2.4)))
    z=1 if not lo else 1.5;cs=G('Chopsticks',*(P(f'M{x} {y}L{u} {v}A4 4 0 0 1 {f1(u+4*z)} {f1(v+7*z)}L{f1(x+1.500*z)} {f1(y+3*z)}A1.700 1.700 0 0 1 {x} {y}Z',p[c]) for x,y,u,v,c in((100,52,176,4,'stick2'),(112,58,188,16,'stick'))))
    return bowl(p,'broth','broth2',oil+G('Noodles',o)+be+mg+mb+ga+on,cs,lo)
def wholeleg(x,y,a,p,lo,s=1):
    "a cooked chicken leg, bone in"
    o=S('M52 1H74',p['ck2'],10)+C(77,-4,6,p['ck2'])+C(77,6,6,p['ck2'])+S('M52 0H74',p['meat'],6.5)+C(77,-4,4.3,p['meat'])+C(77,5,4.3,p['meat'])
    o+=P('M-34 3C-36 -22 -15 -33 8 -29C29 -26 41 -11 59 -9C64 -6 64 8 59 10C41 14 25 29 4 30C-19 31 -33 21 -34 3Z',p['leg2'])+P('M-30 0C-32 -19 -13 -28 8 -24.500C26 -21 39 -9 57 -6C60 -4 60 3 56 5C38 8 22 20 4 22C-15 23 -29 15 -30 0Z',p['leg'])+S('M-20 -7Q-12 -18 6 -17',p['leg3'],6)+('' if lo else S('M-12 10Q4 14 18 6M22 -8Q30 -4 38 -1',p['leg2'],2.2,' stroke-opacity=".6"'))
    return T(x,y,a,o,s)
def band(d,p,c,w,lo):
    "one wide flat noodle: dark soy edge, square ends, a thin shine"
    k=lambda c,w,x='':f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f1(w)}" stroke-linecap="butt" stroke-linejoin="round"{x}/>'
    return k(p['nd'],w+2.8)+k(p[c],w)+('' if lo else k(p['n3'],1.8,' stroke-dasharray="34 46"'))
def bunch(d,n,dx,dy,p,w,lo,c=('n1','n2')):
    "wide noodles lying side by side, the way they fall off the wok spoon"
    return ''.join(T(dx*i+(5 if i%2 else 0),dy*i,0,band(d,p,c[i%len(c)],w,lo)) for i in range(n))
def padseeew(p,lo,egg=1,meat='pork'):
    "wide rice noodles fried in dark soy sauce, Chinese broccoli, egg, pork"
    w=11.500 if not lo else 13.500;st=12.6 if not lo else 15;k=3 if not lo else 2
    n=P(wob(102,104,60,50,3,14,.03),p['nd'])
    n+=bunch('M58 128C80 104 106 146 132 124S152 120 156 126',k,-2,st,p,w,lo)+bunch('M42 92C62 74 84 112 110 92S150 88 166 98',k+lo,0,st,p,w,lo,('n2','n1'))+bunch('M50 72C70 46 98 82 124 60S152 58 158 68',k,1,st,p,w,lo)+bunch('M72 58C54 84 88 100 70 146',2,st,1,p,w,lo)
    def kl(x,y,a,k):return T(x,y,a,S('M-36 3Q-18 -3 4 0',p['kale3'],7)+P('M-3 -2C4 -15 24 -18 38 -9C46 -5 50 -1 52 3C44 11 28 15 14 12C4 10 -2 5 -3 2Z',p['kale'])+P('M52 3C44 11 28 15 14 12C6 10 2 7 0 4C18 9 38 7 52 3Z',p['kale2'])+('' if lo else S('M0 0Q20 -3 42 1M13 -2L20 -10M24 -2L32 -8',p['kale3'],2)),k)
    n+=''.join(T(x,y,a,P(wob(0,0,5.500,2.600,i,7,.3),p['nd'])) for i,(x,y,a) in enumerate([(134,62,-24),(146,122,20),(96,142,30),(80,98,80)])) if not lo else ''
    kv=G('Chinese broccoli',*(kl(x,y,a,k) for x,y,a,k in([(74,58,-20,.9),(128,144,8,.95),(74,140,150,.85)] if not lo else [(122,142,8,1.15)])))
    pk=G('Meat',*(slab(x,y,a,p,24,12,1 if not lo else 1.5,i,('psp','pkd','fat','psh')) for i,(x,y,a) in enumerate([(132,76,-20),(108,124,14),(60,110,-24)] if not lo else [(136,74,-18)])))
    eg=G('Egg',*(P(wob(x,y+2,r,r*.68,i,8,.2),p['egg5'])+P(wob(x,y,r,r*.66,i,8,.2),p['scr']) for i,(x,y,r) in enumerate([(104,90,15),(148,106,12),(80,128,11)] if not lo else [(124,104,18)]))) if egg else ''
    return plate(p)+G('Noodles',n)+eg+pk+kv
def khaosoi(p,lo,spice=1):
    "northern curry noodle soup: chicken leg, soft egg noodles below, crisp noodles on top"
    R=random.Random(6);w=4.6 if not lo else 8
    ol=oil([(38,110,4),(56,152,4.500),(150,154,4),(164,96,4.500),(140,54,3.500),(88,38,3)] if not lo else [(48,140,7),(156,110,7)],p,'pan')
    n=P(wob(92,129,41,27,6,14,.03),p['egn2'])+swirl(70,126,6 if not lo else 9,29,5.4 if not lo else 9,120,315,w,[p['egn'],p['egn3']])+swirl(112,132,6 if not lo else 9,31,5.4 if not lo else 9,-70,320,w,[p['egn3'],p['egn']])+across(['M48 130C68 112 88 148 110 128S132 120 142 132','M62 148C84 134 104 158 128 144'],w,[p['egn']])
    c=''.join(strand(R,x,y,R.uniform(26,42),13,p['crn2'],4.6 if not lo else 8)+'' for x,y in spread(4,128,82,28,22,8 if not lo else 16,20 if not lo else 6))+''.join(strand(R,x,y,R.uniform(26,44),14,p['crn'],3.4 if not lo else 6.5) for x,y in spread(9,128,80,28,22,6.500 if not lo else 13,30 if not lo else 9))
    ch=slices([(62,100,20),(136,118,-30),(150,130,30),(96,156,10),(44,124,60),(152,72,-50),(78,58,20)],p,lo,(FEW if lo else HEAT)[spice])
    pg=G('Pickled greens',*(P(wob(x,y,8,5,i,7,.22),p['pick' if i%2 else 'bas3']) for i,(x,y) in enumerate(((146,118),(156,124),(148,130),(158,114))))) if not lo else ''
    sh=pg+G('Shallot',*(T(x,y,a,S('M-7 3Q0 -7 7 3',p['shl'],3.6)+S('M-4 4Q0 -1 4 4',p['straw'],1.6)) for x,y,a in((148,146,10),(134,154,-40)))) if not lo else ''
    return bowl(p,'soi','soi2',ol+G('Noodles',n)+G('Chicken',wholeleg(74,84,204,p,lo,.9 if not lo else 1.05))+G('Crisp noodles',c)+sh+ch+coriander([(100,112,0),(84,120,40),(120,112,-20)] if not lo else [(100,118,0)],p,lo),'',lo)
def panang(p,lo,spice=1,meat='pork'):
    "thick coconut red curry in a bowl: sliced meat in the sauce, coconut cream, fine shreds of lime leaf, chili"
    L=[(76,66,-20),(118,60,8),(144,84,26),(56,98,-34),(132,108,-16),(94,92,8),(74,130,16),(116,136,-10)] if not lo else [(70,78,-18),(122,70,14),(140,114,-14),(86,122,10)]
    sl=lambda i,x,y,a:slab(x,y,a,p,42,25,1 if not lo else 1.4,i+3,('mt','mtd','mth','mth'),1)
    m=G('Meat',*(sl(i,*v) for i,v in enumerate(L)))
    c=G('Coconut cream',P('M42 80C54 66 68 78 76 94C84 108 96 108 102 94C110 74 126 68 134 84C142 104 146 118 164 112C152 126 136 118 128 100C122 86 116 88 111 100C102 122 80 120 70 102C62 86 54 78 42 80Z',p['crm'])+('' if lo else E(44,122,5,3.500,p['crm'],30)+E(94,162,6,3.500,p['crm'],-10)))
    if not lo:c=G('Sauce over the meat',P('M56 142C66 135 84 147 98 143C94 152 66 154 56 142ZM102 150C114 143 130 151 140 144C136 155 112 159 102 150Z',p['cu']))+c+G('Meat on top',sl(9,120,108,-6))
    R=random.Random(4);lf=G('Lime leaves',*(T(106+R.uniform(-13,13),92+R.uniform(-9,9),R.uniform(-80,80),S('M-13 1Q0 -5 13 1',p['bas3' if i%3==0 else 'kale'],2.8 if not lo else 5)) for i in range(12 if not lo else 5)))
    ch=G('Chili',*(T(x,y,a,S('M-10 2Q0 -5 10 1',p['chili'],4.6 if not lo else 8)+('' if lo else S('M-6 0Q-1 -3 4 -2',p['chili2'],1.5))) for x,y,a in [(84,82,-24),(134,90,40),(104,120,-6),(70,120,40),(140,132,-30),(112,70,14),(60,88,60)][:(FEW if lo else HEAT)[spice]])) if spice else ''
    return bowl(p,'cu','cuh',m+c+lf+ch,'',lo)
def mangohalf(x,y,a,p,lo,s=1):
    "a ripe Thai mango: slim, golden, with a pointed tip and an orange shaded side; in front of it a cheek cut into cubes"
    edge=p['mango4' if lo else 'mango3']
    m='M-6 -50C-25 -50 -36 -32 -32 -10C-28 14 -11 34 13 44C20 46 26 42 28 35C33 21 35 6 33 -9C30 -34 13 -50 -6 -50Z'
    o=P('M-5 -49C-2 -64 13 -70 28 -65C23 -53 9 -46 -5 -49Z',p['mg'])+S('M-6 -48L-9 -57',p['pork2'],5)
    o+=P(m,edge)+P('M-7 -46C-22 -46 -32 -30 -28 -10C-24 12 -9 30 12 39C17 41 20 39 21 34C24 20 25 6 22 -10C19 -31 8 -46 -7 -46Z',p['mango'])+S('M-19 -28Q-22 -18 -18 -6' if not lo else 'M-18 -28Q-21 -18 -17 -8',p['mango2'],5 if not lo else 7)
    # the cut cheek
    c=P('M-31 4C-31 -10 -15 -17 3 -15C21 -13 32 -3 30 9C28 23 9 30 -9 27C-23 25 -31 17 -31 4Z',edge)+P('M-26 3C-26 -7 -13 -12.500 3 -11C18 -9.500 27 -2 25 7C23 17 8 23 -8 20.500C-19 18.500 -26 12 -26 3Z',p['mango'])
    c+=S('M-13 -9C-15 1 -13 11 -9 20M3 -11C1 0 3 11 7 21M16 -7C16 1 17 8 19 14M-25 5C-9 0 9 0 25 6' if not lo else 'M-6 -11C-8 0 -6 11 -2 21M12 -9C11 0 13 10 15 18M-26 5C-9 1 9 1 25 6',p['mango4'],2.2 if not lo else 3.6)
    return T(x,y,a,o+T(-21,25,-8,c,1.12 if lo else 1),s)
def curry(p,lo,spice=2,meat='chicken'):
    "green curry: coconut milk, chicken, round eggplant, basil, red chili"
    R=random.Random(3)
    cr=G('Coconut cream',S('M54 80C76 66 92 86 112 74S146 72 154 88',p['gc2'],7),S('M52 128C70 142 92 128 110 142S140 150 152 132',p['gc2'],6),oil([(40,104,3.5),(62,156,4),(124,166,3.500),(164,110,4),(92,40,3.500),(140,52,3),(48,74,2.500)] if not lo else [(48,112,6),(150,124,6)],p,'gc3'))
    ck=G('Chicken',*(T(x,y,a,P(wob(1,2.8,20,13,i+3,9,.12),p['ck2'])+P(wob(0,0,20,13,i+3,9,.12),p['ck'])+('' if lo else S('M-10 -3Q0 -7 10 -3M-9 4Q0 1 8 4',p['ck2'],1.8)),1 if not lo else 1.3) for i,(x,y,a) in enumerate([(74,94,-20),(124,82,16),(104,124,-8),(142,122,30)][:4 if not lo else 3])))
    def eg(x,y,a,k):return T(x,y,a,P('M-15 0A15 15 0 0 1 15 0Q0 5 -15 0Z',p['ap2'])+P('M-12 -1A12 12 0 0 1 12 -1Q0 3 -12 -1Z',p['ap'])+('' if lo else ''.join(C(u,v,1.3,p['ap3']) for u,v in((-6,-3),(-2,-6),(3,-6),(7,-3),(0,-2.500)))),k)
    ep=G('Eggplant',*(eg(x,y,a,1.15 if not lo else 1.6) for x,y,a in((98,72,-14),(66,126,-40),(130,148,18),(150,98,70))[:4 if not lo else 2]))
    pe=G('Pea eggplant',*(ball(x,y,5.500,p,'mg','mg2','gc2') for x,y in((110,102),(86,146),(118,54)))) if not lo else ''
    lv=G('Basil',*(cooked(x,y,a,p,lo,1 if not lo else 1.45) for x,y,a in((56,104,-50),(112,152,14),(142,66,40),(88,112,150))[:4 if not lo else 2]))
    ch=slices([(94,92,30),(126,106,-30),(76,72,20),(120,136,50),(66,144,-20),(140,142,60),(104,56,10)],p,lo,(FEW if lo else HEAT)[spice])
    return bowl(p,'gc','gc2',cr+ck+ep+pe+lv+ch,'',lo)
def stickyrice(p,lo):
    "sliced ripe mango beside sweet sticky rice with coconut cream"
    R=random.Random(4);o=''
    X=[(-54,-38),(-35.500,-20),(-18,-2),(.5,15),(17,31),(33.500,48)] if not lo else [(-54,-31),(-27,-4),(0,22),(26,48)]
    H=lambda x:43*max(.08,1-((x+3)/56)**2)**.5;n=len(X)
    for i,(a,b) in enumerate(X):
        t,u=H(a),H(b);sl=6;L1=-9 if i==0 else 2;R1=10 if i==n-1 else 3
        d=f'M{f1(a+sl)} {f1(-t)}Q{f1((a+b)/2+sl)} {f1(-max(t,u)-2)} {f1(b+sl)} {f1(-u)}Q{f1(b+R1)} 0 {f1(b-sl)} {f1(u)}Q{f1((a+b)/2-sl)} {f1(max(t,u)+2)} {f1(a-sl)} {f1(t)}Q{f1(a+L1)} 0 {f1(a+sl)} {f1(-t)}Z'
        o+=T(0,0,(i-n/2)*1.6,T(2.4,2.4,0,P(d,p['mango4']))+P(d,p['mango3'])+T(1.200,-5,0,'<g transform="scale(.92 .86)">'+P(d,p['mango'])+'</g>')+(S(f'M{f1((a+b)/2+4)} {f1(-(t+u)*.3)}Q{f1((a+b)/2+3)} {f1(-(t+u)*.15)} {f1((a+b)/2+1)} 0',p['mango2'],4 if not lo else 6) if i in(1,3) else ''))
    m=G('Mango',T(80,100,-16,o,.98))
    r=P(wob(147,105,35,46,5,16,.05),p['rice2'])+P(wob(145,101,32,42,5,16,.05),p['stick3'])
    if not lo:r+=''.join(T(x,y,R.uniform(0,180),E(0,0,3.600,1.700,p['rice2'])) for x,y in spread(5,145,108,24,32,9,30))
    c=G('Coconut cream',T(6,0,0,P('M112 90C112 70 126 60 140 61C156 62 168 74 166 92C164 102 158 96 154 104C150 114 144 100 137 104C130 112 126 98 121 100C115 102 112 98 112 90Z',p['rice2'])+P('M112 87C112 68 126 58 140 59C156 60 168 72 166 89C164 99 158 93 154 101C150 111 144 97 137 101C130 109 126 95 121 97C115 99 112 95 112 87Z',p['cream'])))
    b=G('Mung beans',*(P(wob(x,y,3 if not lo else 5,2.200 if not lo else 3.600,i,5,.2),p['nut2']) for i,(x,y) in enumerate(spread(8,146,78,19,12,7.500 if not lo else 15,12 if not lo else 4))))
    return plate(p)+G('Sticky rice',r)+c+b+m
def mangoshake(p,lo,ice=2):return shake(p,lo,ice,'mango')
def shake(p,lo,ice=2,fruit='watermelon'):
    if fruit=='mango':p={**p,'slush':p['mango'],'slush2':'#ffe27a','slush3':'#fff6cf'}
    top={0:'M59 84Q100 90 141 84',1:'M58 72C64 60 78 64 88 57C98 51 108 60 120 58C134 58 140 64 142 72',2:'M57 72C52 54 66 50 76 46C82 36 98 34 106 39C118 36 130 44 134 52C146 56 146 66 143 72'}[ice]
    st=G('Straw',P('M106 96L122 6L135 8L119 98Z',p['straw'],f' stroke="{p["white2"]}" stroke-width="2"'),*(P(f'M{f1(122-1.45*k-.0)} {f1(8+8*k)}L{f1(135-1.45*k)} {f1(10+8*k)}L{f1(134.1-1.45*k)} {f1(15+8*k)}L{f1(121.1-1.45*k)} {f1(13+8*k)}Z',p['straw2']) for k in(0,1.3,2.6)))
    cup=G('Cup',P('M49 72H151L139 178C138 185 133 189 125 189H75C67 189 62 185 61 178Z',p['cup']+f'{round(float(p["cupo"])*255):02x}'))
    dr=G('Shake',P(top+'L132 175C131 180 127 183 122 183H78C73 183 69 180 68 175Z',p['slush']),('' if fruit=='mango' else ''),S('M72 98L78 166',p['slush2'],6))
    R=random.Random(9);g=''
    if ice:
        pts=spread(5,100,66 if ice==1 else 58,34,7 if ice==1 else 15,9 if not lo else 17,(9 if ice==1 else 22) if not lo else (3 if ice==1 else 6));g=G('Ice',P(top+('C120 82 84 74 58 82Z' if ice==1 else 'C130 92 76 82 60 94Z'),p['slush2']),*(P(wob(x,y,3.6 if not lo else 6,3 if not lo else 5,i,5,.25),p['slush3']) for i,(x,y) in enumerate(pts)))
    lid=G('Lid',P('M53 70C50 36 74 26 100 26S150 36 147 70Z',p['cup'],' fill-opacity=".1"')+S('M53 70C50 36 74 26 100 26S150 36 147 70',p['cup'],3,' stroke-opacity=".7"'),S('M64 54Q68 40 82 34',p['white'],4,' stroke-opacity=".75"'),P('M46 68H154Q157 68 157 72V75Q157 79 153 79H47Q43 79 43 75V72Q43 68 46 68Z',p['plate']))
    fr=G('Fruit',T(150,150,14,P('M-36 0A36 36 0 0 0 36 0Z',p['rind'])+P('M-31 0A31 31 0 0 0 31 0Z',p['lime2'])+P('M-27 0A27 27 0 0 0 27 0Z',p['slush'])+''.join(E(x,y,2.2,3.2,p['char']) for x,y in((-13,8),(1,15),(13,7)))) if fruit=='watermelon' else mangohalf(159 if lo else 156,140,6,p,lo,.86) if fruit=='mango' else '')
    return cup+st+dr+g+lid+fr
def bowl(p,b,hi,food,over='',lo=0):
    "a deep bowl seen a little from the front: the outside shows below the rim, the inside wall behind the soup. over = what sticks out (spoon, chopsticks)"
    side=P('M5 82C5 132 42 172 68 182H132C158 172 195 132 195 82Z',p['plate2'])+P('M66 178H134L131 192H69Z',p['plate2'])+S('M69 189H131',p['plate'],5)+S('M23 122C36 150 56 166 74 172',p['plate'],6)
    rim=E(100,82,95,72,p['plate'])+E(100,83,86,64,p['plate2'])
    soup=E(100,87,80,58,p[b])+S('M34 108A78 57 0 0 0 66 137',p[hi],5)
    return G('Bowl',side,rim)+G('Broth',soup)+f'<g transform="translate(0 8.500) scale(1 .76)">{food}</g>'+over
def spoon(p,lo,soup='coco'):
    "a Thai soup spoon standing in the soup"
    h='M150 58L181 8C185 2 195 7 192 14L164 66Z'
    return G('Spoon',S(h,p['white2'],3)+T(148,66,-42,E(0,0,21,14.500,p['white2'])+E(0,0,19.500,13,p['white'])+E(-1,1,14,8,p['spn']))+P(h,p['white'])+T(148,66,0,P('M-19 5C-8 1 8 4 19 -4C20 12 6 20 -6 18C-15 17 -20 12 -19 5Z',p[soup],' fill-opacity=".85"')))
def bigprawn(x,y,a,p,lo,s=1):
    "a whole cooked prawn, curled, tail on"
    B='M-25 10C-32 -12 -12 -29 8 -25C18 -23 25 -16 26 -8L17 -3C13 -11 3 -13 -4 -8C-11 -3 -10 8 -4 14C-10 23 -22 21 -25 10Z';F='M20 -10C24 -22 36 -26 40 -18C40 -14 36 -12 33 -11C38 -10 44 -5 40 0C34 5 24 0 20 -5Z'
    o=T(1,3,0,P(B,p['prw4'])+P(F,p['prw4']))+P(F,p['prw3'])+S('M24 -8L32 -11',p['prw2'],2.2)+P(B,p['prw'])
    o+=''.join(S(d,p['prw3'],3 if not lo else 4.5) for d in(('M-24 -4L-12 0','M-15 -18L-7 -8','M1 -25L2 -13','M15 -21L11 -10') if not lo else ('M-21 -8L-11 -3','M-2 -24L0 -13')))
    return T(x,y,a,o,s)
def mushroom(x,y,a,p,s=1):
    "straw mushroom cut in half: round cap, short stem"
    return T(x,y,a,P('M-5 0H5L6.500 13Q0 17 -6.500 13Z',p['mush3'])+P('M-15 2C-16 -16 16 -16 15 2C9 6 -9 6 -15 2Z',p['mush2'])+P('M-11.500 1C-11 -11 11 -11 11.500 1C6 4 -6 4 -11.500 1Z',p['mush'])+S('M0 -5V8',p['mush2'],1.8),s)
def limeleaf(x,y,a,p,lo,s=1):
    "makrut lime leaf: two leaves in a row"
    return T(x,y,a,E(-9,0,10,6.500,p['mg'])+E(10,0,13,8.500,p['mg'])+('' if lo else S('M-16 0H20',p['mg2'],1.8)),s)
def lemongrass(x,y,a,p,lo,l=34):return T(x,y,a,P(f'M{f1(-l/2)} -4L{f1(l/2-4)} -4L{f1(l/2+3)} 4H{f1(-l/2+5)}Z',p['lg'])+('' if lo else S(f'M{f1(-l/2+5)} 0H{f1(l/2-4)}',p['lg2'],1.8)),1 if not lo else 1.5)
def coriander(L,p,lo):return G('Coriander',*(T(x,y,a,C(-3.500,1,3.300,p['mg'])+C(3.500,1,3.300,p['mg'])+C(0,-3.500,3.500,p['mg2'])+S('M0 0L1 8',p['mg'],1.8),1 if not lo else 1.6) for x,y,a in L))
def oil(L,p,c):return ''.join(C(x,y,r,p[c],' fill-opacity=".8"') for x,y,r in L)
def satay(p,lo,nuts=1):
    "grilled marinated chicken on sticks, peanut sauce, cucumber relish"
    o='';n=4 if not lo else 3;gp=25 if not lo else 32
    for i in range(n):
        y=(i-(n-1)/2)*gp;h=9.500 if not lo else 13;x0=-56+(i%2)*5
        st=P(f'M{x0-12} {f1(y-1.8)}L78 {f1(y-2.4)}V{f1(y+2.4)}L{x0-12} {f1(y+1.8)}Z',p['stk'])
        d='M%s'%f'{x0} {f1(y+1)}C{x0-2} {f1(y-h-3)} {x0+18} {f1(y-h-1)} {x0+27} {f1(y-h+2)}C{x0+38} {f1(y-h-4)} {x0+50} {f1(y-h)} {x0+59} {f1(y-h+1)}C{x0+72} {f1(y-h-4)} {x0+88} {f1(y-h+1)} {x0+90} {f1(y)}C{x0+90} {f1(y+h+2)} {x0+74} {f1(y+h-1)} {x0+64} {f1(y+h-1)}C{x0+52} {f1(y+h+4)} {x0+42} {f1(y+h-1)} {x0+30} {f1(y+h)}C{x0+16} {f1(y+h+4)} {x0+2} {f1(y+h)} {x0} {f1(y+1)}Z'
        b=T(0,2.4,0,P(d,p['sat2']))+P(d,p['sat'])
        for k,u in enumerate((12,40,70) if not lo else (18,60)):b+=P(wob(x0+u+(i%2)*6,y+(-h*.45 if (k+i)%2 else h*.5),8 if not lo else 11,3.200 if not lo else 4.500,k+i*3,8,.25),p['sat2'])
        if not lo:b+=S(f'M{x0+22} {f1(y-h*.4)}Q{x0+30} {f1(y-h*.6)} {x0+37} {f1(y-h*.35)}M{x0+52} {f1(y-h*.4)}H{x0+60}',p['sat3'],2.8)
        o+=G('Skewer',st+b)
    dip=G('Peanut sauce',C(146,142,29,p['plate2']),C(146,141,25,p['white']),C(146,142,20.500,p['psauce']),S('M133 137Q141 130 150 136T160 140',p['psauce2'],3.4),*([] if lo else [P(wob(x,y,3,2.400,i,5,.25),p['nut']) for i,(x,y) in enumerate([(140,146),(150,150),(153,143),(143,153)])])) if nuts else ''
    ck=G('Cucumber',*(T(x,y,a,E(0,0,13,12,p['cuke2'])+E(0,0,10.800,9.800,p['cuke3'])+('' if lo else ''.join(E(4.800*math.cos(t),4.500*math.sin(t),1.300,2.100,p['cuke'],math.degrees(t)+90) for t in(0,1.26,2.51,3.77,5.03))),1 if not lo else 1.25) for x,y,a in((60,154,0),(78,163,20),(94,153,-10))[:3 if not lo else 2]))
    return plate(p)+'<g transform="translate(97 80) rotate(-20)">'+o+'</g>'+ck+dip
def tomkha(p,lo,spice=1,meat='chicken'):
    "coconut milk soup with chicken"
    R=random.Random(2)
    ck=G('Chicken',*(T(x,y,a,P(wob(1,2.6,20,12.500,i+3,9,.12),p['ck2'])+P(wob(0,0,20,12.500,i+3,9,.12),p['ck'])+('' if lo else S('M-10 -3Q0 -7 10 -3M-9 4Q0 1 8 4',p['ck2'],1.8)),1 if not lo else 1.25) for i,(x,y,a) in enumerate([(70,92,-24),(100,78,8),(92,106,-10),(124,96,22)][:4 if not lo else 3])))
    ms=G('Mushrooms',*(mushroom(x,y,a,p,1.05 if not lo else 1.4) for x,y,a in((146,128,20),(82,142,-24),(118,148,14),(136,142,-50))[:3 if not lo else 2]))
    ga=G('Galangal',*(T(x,y,a,P(wob(0,0,12,9,i+5,9,.1),p['gal2'])+P(wob(0,-.600,9.800,7,i+5,9,.1),p['gal'])+S('M-4 -.500Q0 -3 4 -.500',p['gal2'],1.6)) for i,(x,y,a) in enumerate([(48,118,30),(146,70,60)]))) if not lo else ''
    lg=G('Lemongrass',*(lemongrass(x,y,a,p,lo) for x,y,a in((84,104,48),(116,154,-12))[:2 if not lo else 1]))
    lf=G('Lime leaves',*(limeleaf(x,y,a,p,lo,1 if not lo else 1.4) for x,y,a in((60,62,-34),(150,126,50))[:2 if not lo else 1]))
    ch=slices([(90,94,-20),(112,130,40),(80,140,20),(112,92,80),(56,112,-60),(122,148,30),(76,64,10)],p,lo,(FEW if lo else HEAT)[spice])
    return bowl(p,'coco','coco2',lg+ga+ck+ms+lf+ch+coriander([(100,84,0),(88,124,30),(124,108,-20)] if not lo else [(92,120,0)],p,lo),spoon(p,lo,'coco'),lo)
def tomyum(p,lo,spice=2,shrimp=1):
    "hot and sour soup with prawns"
    ol=G('Chili oil',oil([(44,96,5),(52,134,4),(70,158,5),(128,162,4),(158,120,5),(150,72,4),(92,42,4.500),(40,112,2.500),(140,152,2.500),(162,104,2.500)] if not lo else [(46,118,7),(134,156,7),(150,74,6)],p,'tomb2'))
    ms=G('Mushrooms',*(mushroom(x,y,a,p,1.05 if not lo else 1.4) for x,y,a in((60,104,-30),(134,132,40),(114,56,170))[:3 if not lo else 2]))
    lg=G('Lemongrass',*(lemongrass(x,y,a,p,lo) for x,y,a in((92,62,-28),(84,150,16))[:2 if not lo else 1]))
    tm=G('Tomato',wedge(148,132,-52,p,1 if not lo else 1.2),*([] if lo else [wedge(64,136,28,p,.95)]))
    lf=G('Lime leaves',*(limeleaf(x,y,a,p,lo,1 if not lo else 1.4) for x,y,a in((64,68,-36),(106,154,-14))[:2 if not lo else 1]))
    pr=G('Shrimp',*(bigprawn(x,y,a,p,lo,k) for x,y,a,k in(((78,88,-24,1.02),(112,90,26,.96),(104,130,176,1.08)) if not lo else ((92,88,-12,1.35),(112,128,158,1.35))))) if shrimp else ''
    ch=slices([(76,82,30),(134,70,-30),(94,136,50),(52,120,-50),(120,146,10),(108,68,80),(146,118,-70)],p,lo,(FEW if lo else HEAT)[spice])
    return bowl(p,'tomb','tomb2',ol+lg+ms+tm+lf+pr+ch+coriander([(104,106,0),(72,112,30),(126,112,-20)] if not lo else [(74,112,0)],p,lo),spoon(p,lo,'tomb'),lo)
DISH=dict(basil=basil,omelette=omelette,papaya=papaya,padthai=padthai,chicken=chicken,noodle=noodle,satay=satay,tomkha=tomkha,tomyum=tomyum,curry=curry,panang=panang,khaosoi=khaosoi,padseeew=padseeew,stickyrice=stickyrice,shake=shake,mangoshake=mangoshake)
def art(dish,size,dark,**k):return f'<svg width="{size}" height="{size}" viewBox="0 0 200 200" style="flex-shrink:0;overflow:visible">'+DISH[dish](pal(dark),size<SMALL,**k)+'</svg>'
