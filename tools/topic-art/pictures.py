"""The pictures. Each takes lo=True for the simple drawing (44 and 56) and returns the inside of a 160 x 160 square."""
import math
from parts import *
RED,RED2,RED3='#e2583e','#b83f2c','#f58a70'
YEL,YEL2,YEL3='#ffd83d','#e0c42c','#fff0a3'
BLU,BLU2,BLU3='#6b8bb5','#506e98','#a9c0dd'
GRN,GRN2,GRN3='#6f8f35','#4f621a','#a6bf5f'
TEA='#d9774a'
JUICE,JUICE2='#f08c36','#d06f22'
LEAF2='#587427'
floor=lambda y:R(0,y,160,160-y,V('g2'))
def wheel(x,y,r,lo):
    return C(x,y,r,V('k'))+C(x,y,r*.6,V('rim'))+C(x,y,r*.6-3.2,V('b2'))+('' if lo else ''.join(R(-1.6,-r*.5,3.2,r,V('rim'),1.6,f' transform="translate({x} {y}) rotate({a})"') for a in(20,80,140)))+C(x,y,r*.2,V('w2'))
def cup(x,y,s=1):
    "iced milk tea to go: clear cup, flat lid, straw, hung from the hook by its carry strap"
    return T(f'translate({x} {y}) scale({s})',P('M4 -2L8 -17L11.500 -16L7.500 -1Z',V('w')),S('M-9.500 1L-1 -15H1L9.500 1',GRN,2.6),P('M-11 3H11L9 26C8.700 28 7.500 29 5.500 29H-5.500C-7.500 29 -8.700 28 -9 26Z',V('w2')),P('M-10.500 8.500H10.500L9 26C8.700 28 7.500 29 5.500 29H-5.500C-7.500 29 -8.700 28 -9 26Z','#d9713c'),R(-7,11,6.500,6.500,'#f3b48c',2,' transform="rotate(-14 -3 14)"'),R(1,16,6,6,'#f3b48c',2,' transform="rotate(16 4 19)"'),R(-12.500,-1,25,5,V('w'),2.5))
def getting_around(lo=False):
    w=20
    o=floor(126)+E(80,137,66,5,V('sh'))
    o+=S('M57 45L65 27',V('k2'),3 if not lo else 5)+E(67,22,8.5 if not lo else 10,6 if not lo else 7,V('k'),-24)
    o+=S('M53 56L37 116',V('b2'),6)
    o+=wheel(36,117,w,lo)+wheel(126,117,w,lo)
    # engine and belt cover, ending at the rear hub
    o+=P('M92 108C100 101 114 103 121 108C130 108 136 112 136 118C136 125 129 128 122 127L100 124C93 123 88 113 92 108Z',V('k2'))+('' if lo else E(124,117.500,6,5.500,V('b'))+S('M101 110L113 112M101 115L113 117',V('b2'),2.2))
    o+=S('M92 121L85 137',V('k2'),3.6)
    # body behind the seat
    o+=P('M96 88C100 80 112 80 126 79L150 71C156 72 154 82 149 89C140 100 126 99 115 106C110 111 108 116 100 118L92 117C97 107 94 98 96 88Z',RED)
    o+=P('M115 106C126 99 140 100 149 89C151 86 152.500 83 153 80C140 88 118 89 107 98C101 103 100 111 100 118C108 116 110 111 115 106Z',RED2)
    o+=P('M58 112L102 111V122H70C63 122 59 118 58 112Z',V('k2'))
    # leg shield and front mudguard
    o+=P('M40 60C42 50 55 46 61 54C66 66 67 92 74 107C75 111 72 114 68 114H61C51 104 42 82 40 60Z',RED)
    o+=P('M61 54C66 66 67 92 74 107C75 111 72 114 68 114H65C59 98 58 72 54 50C57 50.500 59.500 52 61 54Z',RED2)
    o+=P('M13 112C14 95 28 86 43 91C50 94 54 100 55 105C45 97 28 98 13 112Z',RED)+('' if lo else S('M22 100C27 95.500 33 94 38 94.500',RED3,2.6))
    o+=P('M38 52C38 42 50 38 60 42L72 44V49L60 51C58 58 48 60 42 59C39 58 38 55 38 52Z',RED)+S('M64 46.500L77 47.500',V('k'),6)
    o+=E(42.500,51.500,5,6.500,YEL3)+('' if lo else S('M47 45C51 43 55 43.500 58 45',RED3,2.6)+P('M43 67L53 72L48 76C45 74 44 71 43 67Z',YEL3))
    # seat, helmet
    o+=P('M93 81C94 74 102 72 112 73C124 75 136 68 149 66C155 67 153 74 148 77C134 83 118 83 106 86C98 88 92 87 93 81Z',V('k'))
    o+=T('translate(120 57) rotate(-4) scale(%s)'%('.94' if not lo else '1.1'),P('M-21 14C-24 -8 -10 -20 3 -19C17 -18 24 -6 21 12C20 16 14 17 8 17H-14C-18 17 -21 17 -21 14Z',YEL),P('M3 -19C17 -18 24 -6 21 12C20 16 14 17 8 17H2C14 8 14 -10 3 -19Z',YEL2),P('M-23 11C-23 2 -20 -4 -15 -6C-8 -5 -1 -3 0 2C0 7 -2 10 -5 12C-11 12 -19 13 -23 11Z','#35506f'),'' if lo else S('M-19 3C-18 0 -16 -2 -14 -2.500','#ffffff',2.4)+S('M-9 -12C-6 -14.500 -3 -15 0 -15',YEL3,3))
    if not lo:o+=S('M66 63H77C80 63 80 67 78 67.500',V('k2'),3.2)+cup(79.500,81,.92)
    return o,'blue'
def pineapple(lo):
    leaf=((-58,24,-3,GRN2),(58,24,3,GRN2),(-36,32,-3,GRN),(36,32,3,GRN),(-15,40,-2,GRN3),(17,38,2,GRN),(0,30,0,GRN3))
    o=''.join(P(f'M0 5C-8 -5 -7 -{l*.6:g} {b} -{l}C7 -{l*.55:g} 8 -5 0 5Z',c,f' transform="rotate({a})"') for a,l,b,c in leaf)
    b=P('M-23 24C-23 4 -14 -2 0 -2C14 -2 23 4 23 24C24 48 16 62 0 62C-16 62 -24 48 -23 24Z','#a75a2c')
    # packed, rounded scales, narrower toward the edge, never past the outline
    half=lambda y:22.6*max(0,1-abs((y-28)/36)**2.6)**.5
    rows=[(7,(-6.700,6.700)),(17,(-13.400,0,13.400)),(27,(-19.500,-6.700,6.700,19.500)),(37,(-13.400,0,13.400)),(47,(-6.700,6.700)),(56,(0,))] if not lo else [(11,(-8.5,8.5)),(24,(-15,0,15)),(37,(-8.5,8.5)),(50,(-10,4))]
    for y,xs in rows:
        for x in xs:
            w0=6.1 if not lo else 6.8;h=6 if not lo else 6.6;lim=half(y)-1;a=max(x-w0,-lim);e=min(x+w0,lim)
            if e-a<4:continue
            m=(a+e)/2;w=(e-a)/2;c='#e79a4c' if x<9 else '#cf7c3c'
            b+=P(f'M{a:.1f} {y}Q{m-w*.75:.1f} {y-h:.1f} {m:.1f} {y-h:.1f}Q{m+w*.75:.1f} {y-h:.1f} {e:.1f} {y}Q{m+w*.75:.1f} {y+h:.1f} {m:.1f} {y+h:.1f}Q{m-w*.75:.1f} {y+h:.1f} {a:.1f} {y}Z',c)
            t=1 if not lo else 1.3
            if not lo:b+=P(f'M{m-2*t:.1f} {y+1}L{m:.1f} {y-3*t:.1f}L{m+2*t:.1f} {y+1}Z','#f7dda0')
    return b+o
def bananas(lo):
    "a hand of short, plump Thai bananas, tips apart"
    one=lambda a,c,c2,l=1:T(f'rotate({a}) scale(1 {l})',P('M-5 2C-15 14 -16 36 -4 52C0 56 5 55 5 50C1 38 5 18 6 3Z',c),P('M1 3C-5 16 -6 36 2 53.500C4 53 5 52 5 50C1 38 5 18 6 3Z',c2),P('M-4 52C-1 56 4 55.500 5 51L4 48L-2 49Z','#5b4326'))
    return one(-57,YEL2,YEL2,.84)+one(-38,YEL,YEL2,.98)+one(-14,YEL,YEL2)+one(10,YEL,YEL2,.98)+('' if lo else one(33,YEL,YEL2,.9))+P('M-7 -8C-3 -10.500 2 -10.500 5 -8L8.500 5C3 9 -5 9 -9.500 5Z',GRN2)
def melon(lo):
    s=((-20,6),(-7,15),(7,7),(19,14),(0,-1)) if not lo else((-14,9),(2,14),(16,7))
    o=P('M-46 -8C-42 26 -20 40 2 40C26 40 44 22 46 -10Z',GRN2)+P('M-41 -8C-37 21 -18 34 2 34C23 34 38 19 41 -10Z','#eaf0c4')+P('M-36 -8.500C-32 17 -16 28.500 2 28.500C20 28.500 33 16 36 -10Z','#ee5257')
    return o+''.join(E(x,y,2.1 if not lo else 3,3.4 if not lo else 4.6,'#3a1a1c',x*-1.4) for x,y in s)
def mangosteen(lo):
    "cut round the middle: thick rind, fat white lobes pressed together, short notches at the rim, one lobe much wider"
    o=P('M-27 4C-27 -16 -14 -24 1 -24C18 -24 28 -13 27 5C26 20 14 27 0 27C-14 27 -27 20 -27 4Z',V('ri'))+P('M-22.500 3C-22.500 -13.500 -12 -19.500 1 -19.500C14 -19.500 23.500 -11 22.500 4C21.500 16.500 12 22.500 0 22.500C-12 22.500 -22.500 16.500 -22.500 3Z',V('ri2'))
    A=(-20,72,124,176,228,282,340);r=18.5
    p=lambda a,q:(q*math.sin(math.radians(a)),1.5-q*.95*math.cos(math.radians(a)))
    d=''
    for i,(a,b) in enumerate(zip(A,A[1:])):
        u=(b-a)*.12
        d+=('M' if not i else 'L')+'%.1f %.1f'%p(a,14 if not lo else 12.5)+'L%.1f %.1fC%.1f %.1f %.1f %.1f %.1f %.1f'%(*p(a+5,r-1.5),*p(a+u+7,r+1.8),*p(b-u-7,r+1.8),*p(b-5,r-1.5))
    return o+P(d+'Z','#fffdfb')+S(''.join('M%.1f %.1fL%.1f %.1f'%(*p(a,13.5),*p(a,3)) for a in A[:6]),'#e3cfd6',1.5 if not lo else 2)
def mangosteen_whole():
    return P('M-22 3C-22 -14 -11 -20 0 -20C12 -20 22 -13 22 3C22 16 12 22 0 22C-12 22 -22 16 -22 3Z',V('ri'))+P('M8 -18.500C17 -15 22 -8 22 3C22 16 12 22 0 22C13 14 15 -4 8 -18.500Z',V('ri3'))+P('M-1 -15C-14 -9 -18 -16 -15 -21C-11 -25 -5 -23 -1 -19C1 -24 10 -26 14 -22C17 -16 12 -9 -1 -15Z',GRN3)+P('M-1 -15C3 -12 13 -12 14 -22C10 -26 1 -24 -1 -19Z',GRN)+R(-3,-30,6,12,GRN2,2.500)
def fruit_set(lo=False):
    o=floor(118)
    if lo:return o+T('translate(53 58) scale(1.240)',pineapple(1))+T('translate(106 45) scale(1.120)',bananas(1))+T('translate(108 109) scale(1.300)',mangosteen(1)),'leaf'
    o+=P('M14 118H146C148 134 140 142 128 142H32C20 142 12 134 14 118Z',V('b'))+P('M14 118H146C146.600 122 146.500 125.500 145.500 128.500H14.500C13.500 125.500 13.400 122 14 118Z',V('b3'))
    return o+T('translate(55 57) scale(1.050)',pineapple(0))+T('translate(105 48)',bananas(0))+T('translate(55 103) rotate(-7) scale(.840)',melon(0))+T('translate(130 104) scale(.820)',mangosteen_whole())+T('translate(107 110) scale(.940)',mangosteen(0)),'leaf'
def greens(x,y,a,s=1,f=GRN,f2=GRN2):
    "pak choi leaf: wavy edge, one side folded into shade, thick white stem"
    return T(f'translate({x} {y}) rotate({a}) scale({s})',P('M-3.500 10C-5 0 -4.500 -8 -3 -16H3C4.500 -8 5 0 3.500 10Z','#eaf0d2'),P('M0 -9C-7 -7 -10 -11 -10 -14C-15 -16 -15 -22 -12 -25C-14 -31 -9 -36 -5 -36C-2 -41 5 -40 7 -36C12 -35 14 -30 12 -26C15 -22 14 -16 10 -14C10 -10 6 -7 0 -9Z',f),P('M0 -9C-7 -7 -10 -11 -10 -14C-15 -16 -15 -22 -12 -25C-14 -31 -9 -36 -5 -36C-3.500 -38.500 -1 -39.500 1 -39.500C-3 -30 -3 -18 0 -9Z',f2),P('M-1.500 -9L-.4 -32H.9L1.700 -9Z','#eaf0d2'))
def shopping(lo=False):
    o=floor(120)+E(78,140,64,5,V('sh'))
    o+=S('M40 62C38 30 80 30 80 62',RED2,5)
    o+=('' if lo else greens(34,60,-22,1.02,GRN3,GRN))+greens(48,58,-4,1.12 if not lo else 1.35)
    o+=T('translate(80 50) rotate(24)',P('M-10 16C-16 2 -12 -16 -1 -20C8 -20 14 -6 11 8C9 17 5 24 1 27C-3 25 -8 21 -10 16Z',YEL),P('M4 -18C12 -12 14 -2 11 8C9 17 5 24 1 27C6 12 9 -4 4 -18Z',YEL2),P('M-3 -18C-3 -23 -1 -25 2 -26L4 -23C2 -22 1 -20.500 1 -18Z',GRN2))
    o+=P('M13 64C36 60 82 60 106 64C107 84 111 112 108 131C107 137 103 139 97 140C74 143 46 143 23 140C17 139 13 137 12 131C8 112 12 84 13 64Z',V('w'))
    B=((22,34,'b2'),(37,40,'Y'),(44,47,'G'),(54,66,'b2'),(72,75,'G'),(79,82,'Y'),(87,99,'b2')) if not lo else ((24,42,'b2'),(76,94,'b2'))
    for a,b,c in B:
        f=lambda x:x+(x-60)*.07
        o+=P(f'M{a} 62.500H{b}C{f(b)+(b-60)*.05:.1f} 90 {f(b):.1f} 118 {b} {142.2-abs((b-60)/40)**2*2:.1f}L{a} {142.2-abs((a-60)/40)**2*2:.1f}C{f(a):.1f} 118 {f(a)+(a-60)*.05:.1f} 90 {a} 62.500Z',{'b2':BLU,'Y':YEL,'G':GRN3}[c])
    o+=P('M12 63C12 59 14 58 18 58C42 55 78 55 101 58C105 58 107 60 107 63C107 66 105 67 102 67C78 64 42 64 17 67C14 67 12 66 12 63Z',RED)
    o+=S('M42 65L44 89C45 97 74 97 75 89L77 65',RED,5)
    # the phone leans on the bag and says: paid
    q=P('M7 0H41C46 0 48 2 48 7V77C48 82 46 84 41 84H7C2 84 0 82 0 77V7C0 2 2 0 7 0Z',V('k'))+R(4,5,40,74,V('w'),4)
    q+=R(6.500,23,35,35,GRN,11)+P('M14 41L18 37L22.300 41.300L31 31.500L35 35.500L22.300 49.500Z','#ffffff')
    o+=T('translate(100 76) rotate(-6) scale(.770)',q)
    return floor(120)+T('translate(4 0)',o.replace(floor(120),'',1)),'lilac'
def stool(x,y,w,h):
    "a moulded plastic stool: a deep rim, broad legs that grow out of it and spread, the back legs in shade"
    a=w/2
    o=P(f'M{x-a+16} {y+8}H{x-a+30}L{x-a+25} {y+h-5}H{x-a+17}ZM{x+a-30} {y+8}H{x+a-16}L{x+a-17} {y+h-5}H{x+a-25}Z','#8f2f20')
    o+=P(f'M{x-a+3} {y+6}H{x+a-3}L{x+a+4} {y+h}H{x+a-8}L{x+a-16} {y+20}C{x+a-17} {y+17} {x+a-19} {y+16} {x+a-22} {y+16}H{x-a+22}C{x-a+19} {y+16} {x-a+17} {y+17} {x-a+16} {y+20}L{x-a+8} {y+h}H{x-a-4}Z',RED2)
    return o+P(f'M{x-a} {y+4}C{x-a} {y+1} {x-a+2} {y} {x-a+5} {y}H{x+a-5}C{x+a-2} {y} {x+a} {y+1} {x+a} {y+4}L{x+a+.5} {y+10}H{x-a-.5}Z',RED)+R(x-a+5,y+2,w-10,2.4,RED3,1.2)
def first_days(lo=False):
    "a backpack with a map and a sun hat waits on a plastic stool, beside an iced tea"
    LID='#7f9dc4'
    o=E(80,147,50,4.500,V('sh'))+stool(80,112,88,35)
    b=S('M70 34C70 20 90 20 90 34',BLU2,4.5) if not lo else ''
    b+=P('M46 56C46 40 58 32 80 32S114 40 114 56V100C114 107 110 111 103 111H57C50 111 46 107 46 100Z',BLU)
    b+=P('M99 35.500C108 39.500 114 46 114 56V100C114 107 110 111 103 111H94C100 108 102 104 102 98V52C102 45 101 40 99 35.500Z',BLU2)
    b+=P('M44 58C44 40 58 31 80 31S116 40 116 58C116 63 113 65 108 65H52C47 65 44 63 44 58Z',LID)+P('M100 35C110 39.500 116 47 116 58C116 63 113 65 108 65H98C104 60 104 46 100 35Z',BLU)
    # the map stands in the pocket and rises over the lid
    m=P('M0 4L13 0L26 4L39 0V40H0Z',V('w'))+P('M13 0L26 4V40H13Z',V('w2'))+P('M0 17C8 13 11 23 19 19S31 10 39 14V22C31 18 26 27 18 28S6 23 0 27Z','#a9d3e0')+P('M26 4L39 0V10C34 8 29 9 26 13Z',GRN3)
    b+=T('translate(59 46) rotate(-7)',m)
    b+=P('M53 78C53 75 55 74 58 74H100C103 74 105 75 105 78V101C105 105 103 107 99 107H59C55 107 53 105 53 101Z',LID)+P('M94 74H100C103 74 105 75 105 78V101C105 105 103 107 99 107H91C94 104 95 101 95 97Z',BLU)
    if not lo:b+=S('M61 82H93',BLU2,2)+S('M87 82V87.500',YEL,2.8)
    # sun hat, tipped over the top corner
    hat=P('M-17 0C-17 -17 -11 -21 0 -21S17 -17 17 0Z',YEL)+P('M7 -20C15 -18 17 -12 17 0H8C10 -7 10 -14 7 -20Z',YEL2)+P('M-17.300 -7C-8 -3.500 8 -3.500 17.300 -7V1H-17.300Z',RED)+E(0,1.500,31,5.600,YEL)+P('M-31 1.500C-22 5 22 5 31 1.500C31 5 17 7.100 0 7.100S-31 5 -31 1.500Z',YEL2)
    b+=T('translate(88 32) rotate(9)',hat)
    b=T('translate(25.500 13) rotate(2 80 111) scale(.9)',b)
    return floor(128)+(T('translate(-4 -5) scale(1.050)',o+b+cup(49,83,1.050)) if lo else o+b+cup(49,84.500,1.050)),'leaf'
def introducing(lo=False):
    "a name badge on a neck strap, and two speech bubbles: one speaks, one answers"
    # neck strap, clip, badge
    b=P('M22 -8H33L61 47H51Z',RED2)+P('M100 -8H89L61 47H71Z',RED)+R(54,42,14,13,V('k2'),3)
    c=P('M-33 0H33C37 0 40 3 40 7V79C40 83 37 86 33 86H-33C-37 86 -40 83 -40 79V7C-40 3 -37 0 -33 0Z',V('w'))+P('M-33 0H33C37 0 40 3 40 7V19H-40V7C-40 3 -37 0 -33 0Z',BLU)+R(-9,5,18,5.500,V('g0'),2.700)
    c+=P('M33 0C37 0 40 3 40 7V79C40 83 37 86 33 86H26C31 86 33 83 33 79V0Z',V('w2'))+P('M33 0C37 0 40 3 40 7V19H33Z',BLU2)
    # portrait without a face, and lines where the name stands
    c+=R(-31,27,30,36,YEL,4)+C(-16,40,7,BLU2)+P('M-28 63C-28 53 -23 49.500 -16 49.500S-4 53 -4 63Z',BLU2)
    c+=R(6,31,21,6.500,BLU3,3.200)+R(6,43,15,5,V('w2'),2.500)+('' if lo else R(6,53,18,5,V('w2'),2.500)+R(-31,71,56,5,V('w2'),2.500))
    b+=T('translate(61 52) rotate(-4)',c)
    # the answer comes from the other side
    q=P('M99 57H140C147 57 151 61 151 68V88C151 95 147 99 140 99H121C117 106 110 110 101 112C105 107 107 103 106.500 99H99C92 99 88 95 88 88V68C88 61 92 57 99 57Z',BLU2)
    q+=''.join(C(x,78,4.600 if not lo else 5.600,'#ffffff') for x in(104.500,119.500,134.500))
    p=P('M112 111H139C144 111 147 114 147 119V130C147 135 144 138 139 138H138C138.500 142 140.500 145 144 148C137 147 131 143.500 128.500 138H112C107 138 104 135 104 130V119C104 114 107 111 112 111Z','#e9836b')
    p+=S('M116 122C120 129 131 129 135 122','#ffffff',4)
    return b+q+p,'lilac'
def street_food(lo=False):
    "a food cart from the side: umbrella, glass case with skewers, steaming pot, two wheels"
    o=E(80,146,60,4.500,V('sh'))
    # umbrella pole and umbrella
    o+=R(77,40,5,60,V('k2'))
    o+=P('M14 46C18 20 46 10 80 10S142 20 146 46C140 41 131 41 124 46C117 41 105 41 97 46C91 41 69 41 63 46C55 41 43 41 36 46C29 41 20 41 14 46Z',GRN)
    o+=P('M80 10C60 14 40 24 36 46C43 41 55 41 63 46C63 28 70 15 80 10Z','#f1f5d8')+P('M80 10C100 14 120 24 124 46C117 41 105 41 97 46C97 28 90 15 80 10Z','#f1f5d8')+P('M80 10C114 10 142 20 146 46C140 41 131 41 124 46C120 24 100 14 80 10Z',GRN2)+C(80,9.500,3,GRN2)
    # glass case with grilled skewers
    o+=R(18,62,56,36,V('b3'),3)+R(22,66,48,28,'#d3e8ef',2)
    for x in(29,40.500,52,63.500) if not lo else (31,46,61):
        w=1 if not lo else 1.35
        o+=S(f'M{x} 66V93','#c98f4e',1.8*w)+''.join(R(x-3.800*w,y,7.600*w,6.400,c,2.600) for y,c in((70,'#b8623a'),(77.500,'#d08a4c'),(85,'#b8623a')))
    # pot with steam
    o+=P('M94 80H134V94C134 98 131 100 127 100H101C97 100 94 98 94 94Z',V('b'))+P('M121 80H134V94C134 98 131 100 127 100H116C120 97 121 92 121 88Z',V('b2'))+R(90,76,48,6.500,V('w2'),3)
    if not lo:o+=''.join(P('M0 0C-6 -6 4 -9 1 -17C8 -10 -1 -6 0 0Z',V('w2'),f' transform="translate({x} 72) scale(1.150)"') for x in(105,113,121))
    # counter, body, wheels
    o+=R(12,98,136,8,YEL,3)+P('M18 106H142L139 132H21Z',RED)+P('M124 106H142L139 132H121Z',RED2)
    o+=('' if lo else R(30,112,40,14,RED3,2.500)+R(82,112,32,14,RED3,2.500))
    o+=S('M146 101H152',V('k2'),4.500)
    for x in(44,116):o+=C(x,132,14,V('k'))+C(x,132,8.500,V('rim'))+C(x,132,3,V('k2'))
    return floor(128)+o,'rose'
def out_and_about(lo=False):
    "the front of a temple hall: a steep gable on white columns, orange roofs that step down on both sides; a camera waits at the side"
    TI,TI2='#d9643f','#b84c2e'
    cx=80;o=floor(124)
    def both(d,f,f2):
        "a shape drawn left of the middle, and its mirror image on the right in shade"
        return P(d,f)+T(f'translate({2*cx} 0) scale(-1 1)',P(d,f2))
    # the side halls: white walls, then two steps of tiled roof with a green border
    o+=both('M20 90H46V122H20Z',V('w'),V('w2'))+both('M36 74H60V122H36Z',V('w'),V('w2'))
    o+=both('M23 66H52V94H12C17 86 20 76 23 66Z',TI,TI2)+both('M13.800 90H52V95.500H11Z',GRN,GRN2)
    o+=both('M41 44H72V68H33C36.500 60 39.500 52 41 44Z',TI,TI2)
    if not lo:o+=R(47.500,95.500,3.500,26,V('w2'))
    # slim points at the ends of the ridges
    o+=both('M22 69C23.500 63 23 58 20.500 53C25.500 56 27.500 62 26 69Z',YEL2,YEL2)+both('M40 47C41.500 41 41 36 38.500 31C43.500 34 45.500 40 44 47Z',YEL2,YEL2)
    if not lo:o+=both('M26 122V109C26 106 29.500 103 29.500 103S33 106 33 109V122Z',YEL2,YEL2)+both('M27.700 122V110.500H31.300V122Z','#8f3a2a','#8f3a2a')
    # the porch in shade, a door and four white columns with golden tops
    o+=R(52,80,56,42,V('b2'))+P('M73 122V101C73 97 80 91 80 91S87 97 87 101V122Z',YEL)+R(75.500,103,9,19,'#8f3a2a')
    for x in(51,63.500,90.500,103) if not lo else (51,102):o+=R(x,82,6 if not lo else 7,40,'#ffffff')+R(x-.8,82,7.600 if not lo else 8.600,4,YEL)
    # two gables, one in front of the other: tiles, thin golden boards that turn up at the ends
    edge=lambda t,w,b:both(f'M{cx} {t-4}L{cx-w} {b-5}C{cx-w-2} {b-2} {cx-w-5} {b-2} {cx-w-7} {b-6}C{cx-w-8} {b} {cx-w-4} {b+3} {cx-w+2} {b+1}L{cx} {t+3.500}Z',YEL,YEL2)
    o+=P(f'M{cx} 20L{cx+37} 78H{cx-37}Z',TI)+edge(20,36,75)
    o+=P(f'M{cx} 33L{cx+30} 82H{cx-30}Z',BLU2)+edge(33,30,81)+R(cx-31,80,62,4,YEL2)
    # a golden leaf in the blue field
    o+=P(f'M{cx} 47C{cx+7} 56 {cx+8} 64 {cx} 74C{cx-8} 64 {cx-7} 56 {cx} 47Z',YEL)
    if not lo:o+=both(f'M{cx-4} 74C{cx-12} 75 {cx-17} 72 {cx-19} 67C{cx-12} 66 {cx-7} 68 {cx-4} 74Z',YEL,YEL)
    o+=P(f'M{cx-1.800} 19C{cx-2.300} 14 {cx-1} 10 {cx+2.500} 7C{cx+1.500} 11 {cx+2.200} 15 {cx+1.800} 19Z',YEL2)
    # steps
    o+=R(14,121,132,5,V('w2'))+R(44,126,72,5,V('b'))
    c=P('M6 12H22L27 3H47L52 12H68C72 12 75 15 75 19V50C75 54 72 57 68 57H6C2 57 -1 54 -1 50V19C-1 15 2 12 6 12Z',BLU2)+R(-1,24,76,20,'#e9836b')+P('M30 3H44L46 8H28Z',BLU)
    c+=C(37,34,18.500,V('w2'))+C(37,34,14.500,'#1d3350')+C(37,34,8.500,BLU)+C(33,30,3.200,'#ffffff')+R(58,16,10,5,YEL,1.500)
    o+=E(121,147,23,3,V('sh') if not lo else V('g2'))+T('translate(103 119) scale(.48)' if not lo else 'translate(93 108.500) scale(.66)',c)
    return o,'leaf'
def home(lo=False):
    "a delivery at the front door: food in a bag on the handle, a parcel on the mat"
    D,D1,D2='#5f9ea0','#4b8486','#7db8b8'
    o=floor(126)+R(26,14,74,116,V('w'))+R(32,20,62,108,D)+P('M84 20H94V128H84Z',D1)
    o+=''.join(R(40,y,38,h,D1,2)+R(42,y+2,34,h-2,D2,2) for y,h in((28,34),(72,44)))
    if not lo:o+=R(108,40,20,26,V('w2'),3)+C(118,48,3.600,V('k2'))+R(112.500,56,11,3,V('b2'),1.500)
    # mat
    o+=P('M20 131H104L112 143H12Z','#8a6a86')+('' if lo else P('M25 134H99L103 140H21Z','#a585a0'))
    # a take-away bag on the handle, with a fork and a spoon on it
    b=S('M-9 4C-9 -10 -5 -18 0 -18S9 -10 9 4',GRN,3.200)+P('M-19 2H19L22 42C22 45 20 47 17 47H-17C-20 47 -22 45 -22 42Z',GRN3)+P('M10 2H19L22 42C22 45 20 47 17 47H8C12 42 12 18 10 2Z',GRN)
    b+=S('M-7 24V38','#ffffff',3.200)+E(-7,18,4.200,6,'#ffffff')+S('M5 23V38','#ffffff',3.200)+P('M0 12H2.200V18H3.900V12H6.100V18H7.800V12H10V20C10 23 8 25 5 25S0 23 0 20Z','#ffffff')
    o+=T('translate(70 83.500) scale(.880)' if not lo else 'translate(68 85) scale(1)',b)+S('M86 70H66',YEL,4.600)+C(87,70,4,YEL2)
    o+=E(125,144,30,3.500,V('sh'))
    # parcel
    p=P('M0 14L10 0H58L48 14Z','#e0b07a')+R(0,14,48,40,'#cf9a62',1.500)+P('M48 14L58 0V40L48 54Z','#a97744')+P('M19 14L29 0H37L29 14V28L24 25L19 28Z','#f3dfc0')+('' if lo else R(6,42,14,7,'#f7ead6',1.200))
    o+=T('translate(101 101) scale(.8)' if not lo else 'translate(96 94) scale(.940)',p)
    return o,'lilac'
def muay_thai(lo=False):
    "a pair of blue gloves hangs by its laces from the rope of a boxing ring"
    G,G1,G2=BLU2,'#3d5779',BLU
    o=R(0,124,160,36,V('g2'))
    # corner post with its pad, and three ropes
    for y,c in((36,RED),(74,V('b2')),(112,RED)):o+=R(0,y,160,6,c)+R(0,y+4,160,2,{RED:RED2,YEL:YEL2}.get(c,V('b2')))
    o+=E(138,143,20,3.600,V('sh'))+R(124,134,28,8,V('b2'),2)+R(128,16,20,120,V('b'),3)+R(140,16,8,120,V('b2'),3)+R(124,26,28,30,YEL,5)+P('M143 26H147C150 26 152 28 152 31V51C152 54 150 56 147 56H143Z',YEL2)
    glove=P('M-13 -30H13V-12H-13Z',YEL)+P('M5 -30H13V-12H5Z',YEL2)+S('M-13 -21H13',RED,3.500)
    glove+=P('M-15 -13H15C22 -4 25 8 23 20C21 34 11 41 -1 41C-14 41 -22 33 -23 20C-24 8 -21 -4 -15 -13Z',G)+P('M8 -13H15C22 -4 25 8 23 20C21 34 11 41 -1 41C10 36 16 28 16 14C16 2 13 -6 8 -13Z',G1)
    glove+=P('M-17 -9C-27 -7 -33 2 -32 13C-31 21 -24 24 -19 20C-14 16 -15 8 -14 2Z',G2)+S('M-14 1C-14 9 -14 16 -19 20.500',G1,2.400)
    if not lo:glove+=S('M-9 28C-4 32 4 32 9 28',G2,2.600)+S('M-8 -5C-3 -3 3 -3 8 -5',G2,2.400)
    # laces over the top rope
    o+=S('M49 62C54 50 61 41 68 36M80 66C79 54 75 43 70 36',V('k2'),3.200)
    o+=T('translate(88 97) rotate(-13) scale(-1.02 1.02)',glove)+T('translate(42 92) rotate(11) scale(1.02)',glove)
    o+=R(61,33,17,11,V('k2'),3)+('' if lo else S('M64 44L60 53M76 43L84 51',V('k2'),2.800))
    return o,'rose'
def greetings(lo=False):
    "two birds chat on a wire; one lifts a wing to say hello"
    def bird(x,y,s,flip,c,c1,c2,wave):
        b=P('M-20 10L-41 19L-37 9L-43 4Z' if not lo else 'M-18 10L-33 18L-30 9L-35 3Z',c1)+S('M-3 24V32M6 24V32M-5 33H1M4 33H10','#c9703a',2.800)
        b+=P('M-26 8C-24 -8 -10 -12 -2 -22C4 -32 20 -34 27 -24C32 -16 28 -6 26 4C23 20 10 28 -3 27C-16 26 -26 20 -26 8Z',c)+P('M26.500 0C24 20 10 28 -3 27C-10 26.500 -15 25 -18.500 22C0 26 12 14 14 -4C18 -4 24 -4 26.500 0Z',c2)
        b+=(P('M27 -24L41 -24L29 -16Z',YEL2)+P('M28 -17L38 -13L27 -10Z',YEL2) if wave else P('M28 -22L41 -16L28 -11Z',YEL2))+E(18,-20,3 if not lo else 4,3.400 if not lo else 4.400,'#33201c')+('' if lo else C(19,-21.300,1.100,'#ffffff')+E(13,-11,3.600,2.400,c2))
        b+=P('M5 0C-6 9 -23 3 -27 -8L-21 -9C-29 -12 -33 -18 -34 -25L-27 -25C-33 -30 -35 -36 -34 -43C-13 -39 5 -23 5 0Z',c1) if wave else P('M4 -4C6 8 -4 18 -24 14C-20 4 -8 -6 4 -4Z',c1)
        return T(f'translate({x} {y}) scale({-s if flip else s} {s})',b)
    o=R(0,131,160,3.400 if not lo else 5,V('k2'))
    o+=bird(43 if not lo else 38,101.500 if not lo else 98.500,.9 if not lo else 1,False,'#e9836b','#cf654e','#f4ab95',True)+bird(119 if not lo else 123,102.500 if not lo else 100,.87 if not lo else .95,True,BLU,BLU2,BLU3,False)
    o+=P('M78 9H120C126 9 129 12 129 18V33C129 39 126 42 120 42H92C88 47 83 50 75 51C78 48 79 46 78.500 42H78C72 42 69 39 69 33V18C69 12 72 9 78 9Z',V('w'))+''.join(C(x,25.500,4 if not lo else 5,BLU2) for x in(85,99,113))
    return o,'blue'
def reactions(lo=False):
    "a friend's phone shows a puppy photo; a heart and a surprised bubble answer it"
    F,F1,F2='#e0a15e','#b9783c','#f6e3c4'
    p=P('M-15 2C-27 -4 -30 10 -27 26C-25 35 -17 33 -15 24Z',F1)+P('M15 2C27 -4 30 10 27 26C25 35 17 33 15 24Z',F1)
    p+=P('M-20 14C-20 -6 -10 -12 0 -12S20 -6 20 14C20 30 12 38 0 38S-20 30 -20 14Z',F)+P('M0 -12C5 -12 6 4 6 12C12 14 15 20 13 27C11 35 5 38 0 38S-11 35 -13 27C-15 20 -12 14 -6 12C-6 4 -5 -12 0 -12Z',F2)
    p+=E(-10.500,9,3.200,3.800,'#33201c')+E(10.500,9,3.200,3.800,'#33201c')+C(-9.500,7.500,1.200,'#ffffff')+C(11.500,7.500,1.200,'#ffffff')+E(0,18.500,5,3.600,'#33201c')
    p+=P('M-5 25H5C5 33 3 36 0 36S-5 33 -5 25Z','#e9836b')
    q=R(0,0,72,124,V('k'),11)+R(5,6,62,112,'#a9d3e0',6)+P('M5 78H67V112C67 115 65 118 61 118H11C7 118 5 115 5 112Z',GRN3)+R(28,9,16,3.500,V('k'),1.700)
    q+=P('M12 118C12 98 22 92 36 92S60 98 60 118Z',F1)+T('translate(36 58) scale(1.120)',p)
    o=T('translate(16 34) rotate(-6 36 62) scale(.92)' if not lo else 'translate(12 40) rotate(-6 36 62) scale(.86)',q)
    face=C(0,0,17,YEL)+P('M7 -15.500C15 -12 18.500 -4 16.500 4C14 12 8 16.500 0 17C7 13 11 7 11 -1C11 -7 10 -12 7 -15.500Z',YEL2)+E(-5.500,-4.500,2.500,3.600,'#33201c')+E(5.500,-4.500,2.500,3.600,'#33201c')+E(0,7.500,4,5.200,'#7a2b2a')
    b=P('M9 0H41C47 0 50 3 50 9V37C50 43 47 46 41 46H22C18 52 12 55 4 56C8 52 9 49 9 46C3 46 0 43 0 37V9C0 3 3 0 9 0Z',BLU2)+T('translate(25 23)',face)
    o+=T('translate(72 12) scale(1.500)' if not lo else 'translate(62 10) scale(1.820)',b)
    if not lo:o+=T('translate(100 101)',P('M7 0H31C35 0 38 3 38 7V25C38 29 35 32 31 32H16C13 36 9 38 3 39C5 36 6 34 6 32C2 31 0 28 0 25V7C0 3 3 0 7 0Z','#e9836b')+P('M19 26C11 20 8 16 8 12C8 8.500 10.500 6.500 13.500 6.500C16 6.500 18 8 19 10C20 8 22 6.500 24.500 6.500C27.500 6.500 30 8.500 30 12C30 16 27 20 19 26Z','#ffffff'))
    return o,'rose'
def mango(x,y,a,s=1,green=False,front=False):
    "a long mango: broad at the stalk, bent, with a point at the other end; ripe or green"
    c,c1,c2=(GRN3,'#8aa548','#c9da8f') if green else (YEL,YEL2,YEL3)
    d='M-27 -2C-27 -12 -17 -17 -5 -16C11 -15 25 -8 34 6C35 8 34 10 31 9.500C27 9 24 10 18 12C8 15.500 -6 17 -16 13C-24 10 -27 5 -27 -2Z'
    return T(f'translate({x} {y}) rotate({a}) scale({s})',P(d,c),P('M34 6C35 8 34 10 31 9.500C27 9 24 10 18 12C8 15.500 -6 17 -16 13C-20 11.500 -23 9 -25 6C-10 11 10 8 22 -4C27 -1 31 2 34 6Z',c1),S('M-26 -6L-30 -10','#b07c4c',3) if front else '',E(-3,-10,9,2.300,c2,8))
def fruit_topic(lo=False):
    "a pile of ripe fruit in the pan of a market scale: bananas, a mango and a mangosteen"
    o=floor(128)+E(80,148,48,4.500,V('sh'))
    o+=T('translate(84 21) rotate(8) scale(1.120)' if not lo else 'translate(82 21) rotate(8) scale(1.180)',bananas(lo))
    o+=T('translate(119 57) scale(1.060)' if not lo else 'translate(119 55) scale(1.180)',mangosteen(lo))
    o+=T('translate(57 63) rotate(6)',mango(0,0,0,1.350,True,True))
    o+=R(70,96,20,12,V('b2'))
    o+=P('M14 80H146C143 92 124 99 80 99S17 92 14 80Z',V('w2'))+P('M126 80H146C143 90 131 95.500 110 97.500C120 93 125 88 126 80Z',V('b'))+R(9,76,142,7,V('w'),3.500)
    o+=P('M45 102H115C119 102 122 104 123 108L128 141C129 146 126 149 122 149H38C34 149 31 146 32 141L37 108C38 104 41 102 45 102Z',RED)+P('M108 102H115C119 102 122 104 123 108L128 141C129 146 126 149 122 149H112C116 145 116 141 115 137Z',RED2)
    o+=C(78,125.500,21,V('w2'))+C(78,125.500,18,'#ffffff')
    o+=''.join(R(-1.200,-16,2.400,4.500 if not lo else 6,'#506e98',1,f' transform="translate(78 125.500) rotate({a})"') for a in(range(-120,121,40) if not lo else (-90,0,90)))
    o+=T('translate(78 125.500) rotate(48)',P('M-2.300 1L0 -14L2.300 1Z','#1d3350'))+C(78,125.500,3.400,'#1d3350')
    return o,'leaf'
def tee(x,y,s,c,c1,mark=''):
    return T(f'translate({x} {y}) scale({s})',P('M-11 0C-6 6 6 6 11 0L22 4L34 22L23 30L19 24V62C19 64 18 65 16 65H-16C-18 65 -19 64 -19 62V24L-23 30L-34 22L-22 4Z',c),P('M11 0L22 4L34 22L23 30L19 24V62C19 64 18 65 16 65H7C11 60 12 44 11 28Z',c1),S('M-11 0C-6 6 6 6 11 0',c1,2.600),mark)
def clothes(lo=False):
    "three shirts of different colours and sizes on a rail"
    o=floor(134)+E(80,147,62,4,V('sh'))+S('M20 30V146M140 30V146',V('b'),5)+S('M8 146H24M136 146H152',V('b2'),5)+R(8,26,144,6,V('k2'),3)
    hang=lambda x,y:S(f'M{x} 30C{x+6} 24 {x+7} 34 {x} 37V{y}',V('w2'),2.600)+S(f'M{x-13} {y+5}L{x} {y-2}L{x+13} {y+5}','#b07c4c',3.200)
    flower=lambda x,y,k:T(f'translate({x} {y}) scale({k})',''.join(E(0,-3.600,2.300,3.400,'#ffffff').replace('/>',f' transform="rotate({a})"/>') for a in range(0,360,72)),C(0,0,1.900,RED2))
    dots=''.join(flower(*q) for q in(((-9,20,1),(8,29,1.150),(-8,42,1.150),(9,54,1)) if not lo else ((0,34,2.300),)))
    stripes=''.join(R(-19,y,38,5,'#ffffff') for y in((30,42,54) if not lo else (32,48)))
    o+=hang(48,46)+hang(107.500,46)+hang(80,42)
    o+=tee(107.500,47,.82,BLU,BLU2,stripes)+tee(48,47,.72,GRN3,'#8aa548')+tee(80,43,1.120,RED,RED2,dots)
    return o,'rose'
def plans(lo=False):
    "a wall calendar whose days carry plans: a tick, a heart and a sun; a pencil lies ready"
    o=E(80,146,60,4.500,V('sh'))
    c=R(0,8,120,116,V('w2'),10)+R(0,4,120,114,'#ffffff',10)+P('M10 4H110C116 4 120 8 120 14V33H0V14C0 8 4 4 10 4Z',RED)
    c+=''.join(R(x,-4,7,17,V('k2'),3.500) for x in(23,56.500,90))
    k,rows,w,h,g=(4,3,22,20,6) if not lo else (3,2,31,32,6)
    x0=(120-k*w-(k-1)*g)/2;marks={(1,0):'heart',(2,1):'tick',(0,2):'sun'} if not lo else {(0,0):'heart',(1,1):'tick'}
    for m in range(rows):
        for n in range(k):
            x,y=x0+n*(w+g),40+m*(h+5);on=marks.get((n,m))
            c+=R(x,y,w,h,{'tick':YEL,'heart':'#f9d9d1','sun':'#d3e8ef'}.get(on,'#d5e0ee'),4)
            q=T(f'translate({x+w/2} {y+h/2}) scale({1 if not lo else 1.550})',{'tick':S('M-5.500 .5L-1.500 4.500L6 -4','#35506f',3.200),'heart':P('M0 7C-6 3 -7.500 0 -7.500 -2.500C-7.500 -5.500 -5.500 -7 -3.500 -7C-2 -7 -.5 -6 0 -4.500C.5 -6 2 -7 3.500 -7C5.500 -7 7.500 -5.500 7.500 -2.500C7.500 0 6 3 0 7Z','#e2583e'),'sun':C(0,0,4,YEL2)+''.join(R(-.8,-8,1.600,2.800,YEL2,.8,f' transform="rotate({a})"') for a in range(0,360,45))}[on]) if on else ''
            c+=q
    o+=T('translate(16 17) rotate(-2 60 60)',c)
    p=P('M0 -5.500H46V5.500H0Z',GRN)+P('M0 1.500H46V5.500H0Z',GRN2)+P('M46 -5.500L58 0L46 5.500Z','#f0cf8a')+P('M53 -2.300L58 0L53 2.300Z','#506e98')+R(-9,-5.500,9,11,'#e9836b',2.500)+R(-3,-5.500,4,11,V('w2'))
    o+=T('translate(98 146) rotate(-38)' if not lo else 'translate(94 146) rotate(-38) scale(1.150)',p)
    return floor(130)+o,'leaf'
def health(lo=False):
    "a green pharmacy bag, a strip of tablets and a thermometer"
    o=floor(124)+E(80,146,58,4.500,V('sh'))
    # paper bag with the green cross of a pharmacy
    o+=P('M30 38L38 30H92L100 38V144H30Z',V('w'))+P('M88 38L92 30L100 38V144H88Z',V('w2'))+P('M30 38L38 30H92L100 38L94 44L86 38L78 44L70 38L62 44L54 38L46 44L38 38Z',V('w2'))
    o+=P('M51 56H67V70H81V86H67V100H51V86H37V70H51Z','#5c9c3f')
    # a strip of tablets
    t=R(0,0,38,62,V('b'),5)+R(2.500,2.500,33,57,V('w2'),3)
    for n,y in enumerate((10,24,38,52) if not lo else (13,31,49)):
        for m,x in enumerate((11.500,26.500)):t+=E(x,y,5.200 if not lo else 6,4.600 if not lo else 6.400,'#e9836b' if (n+m)%2 else BLU)
    o+=T('translate(104 80) rotate(9)',t)
    # a thermometer lies in front
    m=R(-5,-46,10,62,'#ffffff',5)+C(0,20,9,'#ffffff')+R(-2,-20,4,40,'#e9836b',2)+C(0,20,5.800,'#e9836b')+('' if lo else ''.join(R(1.500,y,3,1.600,'#8197b8') for y in(-36,-30,-24)))
    o+=T('translate(62 139) rotate(83) scale(.9)' if not lo else 'translate(66 134) rotate(80) scale(1.150)',P('M-7.500 -42C-7.500 -51 7.500 -51 7.500 -42V11C13 16 13 32 0 32S-13 16 -7.500 11Z',V('b2')),m)
    return o,'blue'
# By the id of the Topic or the Word Set.
INK='#1d3350'
def bubble(w,h,f,tail='left'):
    "a chat bubble with its tail at the lower left or right corner"
    d=P(f'M12 0H{w-12}C{w-4} 0 {w} 4 {w} 12V{h-12}C{w} {h-4} {w-4} {h} {w-12} {h}H26C22 {h+9} 14 {h+13} 4 {h+14}C9 {h+9} 11 {h+4} 11 {h}C4 {h} 0 {h-4} 0 {h-12}V12C0 4 4 0 12 0Z',f)
    return d if tail=='left' else T(f'translate({w} 0) scale(-1 1)',d)
def cat_head(lo=False):
    F,F1,F2='#93a2b8','#76869f','#d3dbe6'
    ear=P('M-29 4C-33 -11 -34 -21 -32 -28C-31.500 -30.500 -29 -31 -27 -29.500C-20 -26 -11 -22 -5 -17Z',F)+P('M-26 -8C-28 -14 -28.500 -19 -28 -22.500C-23 -20.500 -18 -18 -14 -15.500Z','#e8aca0')
    o=ear+T('scale(-1 1)',ear)+P('M-29 2C-29 -13 -17 -20 0 -20S29 -13 29 2C29 17 15 26 0 26S-29 17 -29 2Z',F)+P('M9 -19.200C22 -16.500 29 -9 29 2C29 17 15 26 0 26C13 21 19 12 18.500 0C18 -9 14 -15 9 -19.200Z',F1)
    o+=E(-6,13.500,8.500,7,F2)+E(6,13.500,8.500,7,F2)
    for x in(-13,13):o+=(C(x,0,9.200,'#ffffff')+C(x,0,6.600,'#b9d36a') if not lo else C(x,0,8.500,'#d9ec9f'))+E(x+.5,0,3.500,5.200,'#1d2430')+(C(x-1.200,-2.300,1.500,'#ffffff') if not lo else '')
    glass=''.join(C(x,0,9.400,'none').replace('/>',' stroke="#35506f" stroke-width="2.800"/>') for x in(-13,13))
    return o+glass+S('M-4 -1.500C-2 -3.500 2 -3.500 4 -1.500','#35506f',2.800)+P('M-4 8.500H4C5 10.500 2 13 0 13S-5 10.500 -4 8.500Z','#d9705c')+S('M0 13V15M-5.500 15C-4.500 18 -1 18 0 15C1 18 4.500 18 5.500 15','#5d6b82',1.600)
def about_me(lo=False):
    "a cat with glasses thinks of the facts of its life: a home, a flight and a birthday"
    o=P('M24 160C27 139 48 131 80 131S133 139 136 160Z',RED)+P('M104 133C124 137 134 145 136 160H116C118 150 114 140 104 133Z',RED2)+P('M64 133L80 150L96 133L90 128H70Z','#ffffff')+P('M80 150L96 133L90 128L80 135Z',V('w2'))
    cloud=lambda f:P('M26 66C11 66 4 56 8 45C3 32 13 21 26 21C32 9 48 4 62 8C74 1 94 2 102 9C116 5 131 11 135 22C148 23 156 34 152 45C156 56 149 66 134 66Z',f)
    o+=T('translate(0 3.500)',cloud(V('w2')))+cloud('#ffffff')+E(132,78,6.500,5.500,'#ffffff')+E(126,90,4,3.500,'#ffffff')
    o+=T('translate(78 109) scale(1.200)',cat_head(lo))
    house=P('M0 -20L23 1H17V18H-17V1H-23Z',GRN)+P('M0 -20L23 1H-23Z',RED)+R(-5.500,4,11,14,'#f6e3c4')
    cake=P('M-20 4C-20 0 -18 -2 -14 -2H14C18 -2 20 0 20 4V18H-20Z','#f4ab95')+P('M-20 6C-15 12 -12 6 -7 10C-2 13 2 6 7 10C12 13 15 6 20 6V4C20 0 18 -2 14 -2H-14C-18 -2 -20 0 -20 4Z',RED)+''.join(R(x-1.700,-12,3.400,10,BLU2,1)+P(f'M{x} -21C{x+4} -17 {x+3.500} -12.500 {x} -12.500S{x-3.500} -17 {x} -21Z',YEL) for x in(-8,8))
    plane=T('rotate(-35)',P('M-20 -3.500H8C15 -3.500 21 -1.500 21 0S15 3.500 8 3.500H-20C-22 3.500 -22 -3.500 -20 -3.500Z',BLU2)+P('M0 0L-9 -19H-3L10 0L-3 19H-9Z',BLU)+P('M-17 0L-22 -9H-17.500L-11.500 0L-17.500 9H-22Z',BLU))
    at=lambda x,y,k,d:T(f'translate({x} {y}) scale({k})',d)
    if lo:return o+at(44,42,1.180,house)+at(114,43,1.180,cake),'lilac'
    return o+at(37,42,.900,house)+at(80,34,.920,plane)+at(123,43,.900,cake),'lilac'
def special_days(lo=False):
    "two presents with bows, and three balloons tied to the large one"
    o=floor(124)+E(80,147,68,5,V('sh'))
    o+=S('M101 60C101 68 95 72 86 73M121 76C114 84 98 82 86 75M139 58C140 88 104 92 86 77',V('b2'),1.800)
    ball=lambda x,y,k,c,c1,c2:T(f'translate({x} {y}) scale({k})',P('M0 24L-4.500 29H4.500Z',c1),E(0,0,19,24,c),P('M8 -21.700C15 -17 19 -9 19 0C19 13 11 24 0 24C9 17 13 8 13 -3C13 -11 11 -17 8 -21.700Z',c1),'' if lo else E(-7,-10,3,6,c2,20))
    o+=ball(139,32,.900,BLU,BLU2,BLU3)+ball(101,35,.950,YEL,YEL2,YEL3)+ball(121,50,.950,GRN3,'#8aa548','#c9da8f')
    bow=lambda c,c1:P('M59 60C44 62 24 56 26 42C28 28 48 36 59 58Z',c)+P('M59 60C74 62 94 56 92 42C90 28 70 36 59 58Z',c)+P('M56 55C46 54 33 51 34 43C36 37 48 43 56 55ZM62 55C72 54 85 51 84 43C82 37 70 43 62 55Z',c1)+R(51,51,16,14,c,5)
    o+=R(12,80,72,66,'#e9836b',5)+P('M72 80H79C82 80 84 82 84 85V141C84 144 82 146 79 146H72Z','#cf6650')+R(7,65,82,19,'#f4ab95',5)+P('M77 65H84C87 65 89 67 89 70V79C89 82 87 84 84 84H77Z','#e9836b')
    o+=R(40,65,16,81,YEL)+P('M50 65H56V146H50Z',YEL2)+T('translate(-11 4)',bow(YEL,YEL2))
    o+=R(97,111,50,35,BLU,4)+P('M138 111H143C146 111 147 113 147 115V142C147 145 145 146 143 146H138Z',BLU2)+R(93,100,58,14,BLU3,4)+P('M142 100H147C150 100 151 102 151 104V110C151 113 149 114 147 114H142Z',BLU)
    o+=R(116,100,12,46,'#ffffff')+P('M124 100H128V146H124Z',V('w2'))+T('translate(84.500 61.500) scale(.635)',bow('#ffffff',V('w2')))
    return o,'lilac'
def sea(lo=False):
    "a wooden long-tail boat on clear water under a limestone rock"
    o=C(30,32,13,YEL)
    r='M52 104C54 84 60 78 60 62C60 44 66 24 82 20C92 12 108 14 114 24C128 28 132 44 132 58C140 66 142 84 146 104Z'
    o+=P(r,'#b9b3a8')+P('M114 24C128 28 132 44 132 58C140 66 142 84 146 104H116C122 78 108 52 114 24Z','#968f86')
    o+=P('M60 56C62 38 68 23 82 20C92 12 108 14 114 24C124 26 129 34 131 46C124 42 120 48 113 42C106 50 98 40 92 46C84 40 78 50 72 46C68 48 64 50 60 56Z',GRN)+P('M114 24C124 26 129 34 131 46C124 42 120 48 113 42C115 36 113 30 114 24Z',GRN2)
    if not lo:o+=S('M80 60V74M94 56V80M106 62V72','#968f86',3)
    o+=P('M0 102H160V160H0Z','#6fb7c4')+P('M0 102H160V108H0Z','#a5d6dc')
    # hull with a high front on the left
    o+=S('M132 116L156 128',INK,3)+E(80,142,64,5,'#4f98a8')
    o+=P('M4 70C2 100 14 142 48 142H116C130 142 138 132 140 118H40C24 114 16 96 14 71Z','#a8633a')+P('M4.500 92C8 116 26 127 44 127H138.500C136 135 128 142 116 142H48C22 142 8 118 4.500 92Z',RED)+P('M4 70L14 71C16 96 24 114 40 118H140L139.500 122.500H40C18 118 8 98 4 70Z','#e0a15e')
    o+=R(58,88,3.500,31,'#6b4a3e')+R(88,88,3.500,31,'#6b4a3e')+R(118,88,3.500,31,'#6b4a3e')+P('M50 90C52 82 58 80 64 80H116C122 80 128 82 130 90Z',BLU)+P('M50 90H130L131 94H49Z',BLU2)
    o+=R(128,108,12,10,INK,2.500)
    if not lo:o+=R(18,150,26,3,'#a5d6dc',1.500)+R(96,152,34,3,'#a5d6dc',1.500)
    return o,'blue'
def weather(lo=False):
    "a frog keeps dry under a big umbrella in the rain"
    c,c1,c2='#e9836b','#cf654e','#f4ab95'
    o=floor(132)+E(80,143,56,8 if not lo else 9,'#7fb4d8')+('' if lo else E(80,142,40,4.500,'#a9cfe8'))
    drop=lambda x,y,k:T(f'translate({x} {y}) scale({k})',P('M0 -9C5 -2 7 2 7 5.500C7 9.500 4 12 0 12S-7 9.500 -7 5.500C-7 2 -5 -2 0 -9Z','#5f9fd0'))
    o+=''.join(drop(*d) for d in(((20,30,.900),(140,30,.900),(19,106,1),(141,106,1),(40,14,.700),(120,14,.700)) if not lo else ((21,28,1.250),(139,28,1.250),(20,110,1.350),(140,110,1.350))))
    # shaft with a hook, behind the canopy
    w=4.500 if not lo else 6.500
    o+=S('M80 60V128C80 138 66 138 66 128','#a8633a',w)
    # canopy: five panels from the tip to the rim
    x=(14,36,64,96,124,146)
    o+=P('M80 24C40 26 19 46 16 68H144C141 46 120 26 80 24Z',c)
    for k,f in enumerate((c1,c,c2,c,c1)):
        a,b=x[k],x[k+1];bend=lambda e:(80+(e-80)*.860)
        o+=P(f'M80 24C{bend(a):.1f} 28 {a} 50 {a} 80Q{(a+b)/2} {69} {b} 80C{b} 50 {bend(b):.1f} 28 80 24Z',f)
    o+=R(77.500,13,5,14,'#a8633a',2.500)
    # frog
    G,G1,G2='#8fb04a',GRN,'#e3eccb'
    f=E(-17,24,10,7,G1,-18)+E(17,24,10,7,G1,18)+P('M-19 12C-19 -4 -11 -10 0 -10S19 -4 19 12C19 24 11 29 0 29S-19 24 -19 12Z',G)+E(0,16,11.500,11.500,G2)
    f+=P('M-22 -12C-22 -22 -12 -26 0 -26S22 -22 22 -12C22 -2 12 3 0 3S-22 -2 -22 -12Z',G)+C(-12,-25,7.500,G)+C(12,-25,7.500,G)+C(-12,-25.500,5,'#ffffff')+C(12,-25.500,5,'#ffffff')+C(-11.500,-25,3,'#33201c')+C(12.500,-25,3,'#33201c')
    f+=S('M-9 -9C-5 -4 5 -4 9 -9','#4f621a',2.400 if not lo else 3.200)
    o+=T('translate(106 113) scale(%s)'%(.860 if not lo else 1),f)+S('M92 119L82 113',G,6 if not lo else 7)+E(80,112,5.500,4.600,G)
    return o,'blue'
def transport(lo=False):
    "a city bus at a pier, a river boat beside it and a train on a high track behind"
    o=R(0,108,160,52,'#6fb7c4')+R(0,108,160,5,'#a5d6dc')
    o+=R(118,50,12,60,V('b2'))+R(0,46,160,9,V('b'))
    t=P('M0 16H132C146 16 154 26 156 46H0Z','#ffffff')+P('M0 34H154.500L156 46H0Z',BLU)
    t+=''.join(R(x,21,14,11,INK,2) for x in((4,22,40,58,76,94,112) if not lo else (4,102)))+P('M135 21C142 22 146 26 148 32H135Z',INK)
    o+=t
    k=P('M60 100H158C156 116 148 124 134 124H60Z','#ffffff')+P('M60 112H153.500C149 120 143 124 134 124H60Z',GRN2)+R(60,80,78,20,'#f6e8cd')+P('M56 72H140C144 72 147 75 148 80H56Z',GRN)
    k+=''.join(R(x,84,11,12,INK,2) for x in((94,109,124) if not lo else (102,120)))
    o+=E(112,125,46,3.500,'#4f98a8')+k
    if not lo:o+=R(122,134,26,3,'#a5d6dc',1.500)+R(110,146,18,3,'#a5d6dc',1.500)
    o+=P('M0 136H98V160H0Z','#c9b79c')+P('M0 136H98V142H0Z','#e3d3b8')+E(50,145,46,4,'#a8916f')
    c='#f6e8cd'
    b=R(18,130,16,14,V('k'),4)+R(76,130,16,14,V('k'),4)
    b+=P('M12 34C12 22 18 16 30 16H80C92 16 98 22 98 34V126C98 132 95 135 89 135H21C15 135 12 132 12 126Z',YEL)+P('M80 16C92 16 98 22 98 34V126C98 132 95 135 89 135H81C86 131 88 126 88 120V34C88 26 85 20 80 16Z',YEL2)
    b=b.replace(YEL2,RED2).replace(YEL,RED)
    b+=P('M12 86H98V110H12Z',c)+P('M88 86H98V110H88Z','#e0cba2')+R(20,38,70,42,INK,7)+P('M56 38H83C87 38 90 41 90 45V73C90 77 87 80 83 80H40Z','#35506f')+R(31,22,48,10,'#f9d58a',4)
    b+=C(25,98,7,YEL3)+C(77,98,7,YEL3)+R(33,116,38,5,RED2,2.500)+R(14,124,82,8,V('b2'),4)
    if not lo:b+=S('M44 72L54 58M70 72L80 58','#8197b8',2.600)+R(37,94,28,8,'#ffffff',2)
    b=S('M7 48L16 42M103 48L94 42',V('k2'),3)+b+R(3,46,8,20,V('k2'),3.500)+R(99,46,8,20,V('k2'),3.500)
    return o+T('translate(1 24) scale(.880)',b),'leaf'
def hotel(lo=False):
    "a made bed with two pillows and a swan folded from a towel"
    o=floor(124)
    o+=P('M14 62C14 40 28 30 50 30H110C132 30 146 40 146 62V120H14Z','#b07c4c')+P('M110 30C132 30 146 40 146 62V120H134V60C134 44 126 34 110 30Z','#8f6038')
    o+=R(24,56,52,34,'#f9dc9c',12)+R(84,56,52,34,'#f9dc9c',12)+P('M24 78C40 84 60 84 76 78C76 86 71 90 64 90H36C29 90 24 86 24 78ZM84 78C100 84 120 84 136 78C136 86 131 90 124 90H96C89 90 84 86 84 78Z','#e6bf74')
    o+=P('M8 96C8 88 14 84 22 84H138C146 84 152 88 152 96V140H8Z',BLU)+P('M8 120H152V140H8Z',BLU2)+R(12,138,10,12,'#8f6038',2)+R(138,138,10,12,'#8f6038',2)
    # swan
    s=P('M-30 22C-38 8 -30 -2 -18 -2C-4 -2 6 0 16 -4C26 -8 34 -14 40 -22C46 0 38 24 14 27H-18C-25 27 -28 26 -30 22Z','#ffffff')+P('M40 -22C46 0 38 24 14 27H-18C-25 27 -28 26 -30 22C0 24 30 12 40 -22Z',V('w2'))
    s+=P('M-32 16C-42 2 -36 -10 -28 -18C-22 -24 -20 -30 -24 -34C-27 -37 -32 -36 -34 -32L-46 -27C-46 -38 -38 -46 -27 -45C-14 -44 -8 -32 -14 -20C-18 -12 -20 -6 -14 2Z','#ffffff')
    if not lo:s+=S('M0 12C12 11 22 6 28 -2',V('w2'),2.600)
    o+=T('translate(84 93) scale(.980)',s)
    return o,'lilac'
def rattan(lo):
    "the woven rattan ball that Thai players kick over a net: six cane bands round a sphere, with small holes between them"
    g=(1+5**.5)/2;n=(1+g*g)**.5;d=''
    turn=lambda v,a,b:(lambda x,y,z:(x*math.cos(b)-y*math.sin(b),x*math.sin(b)+y*math.cos(b),z))(v[0],v[1]*math.cos(a)-v[2]*math.sin(a),v[1]*math.sin(a)+v[2]*math.cos(a))
    for v in((0,1,g),(0,1,-g),(1,g,0),(1,-g,0),(g,0,1),(g,0,-1)):
        x,y,z=turn([c/n for c in v],.32,.35)
        if z<0:x,y,z=-x,-y,-z
        w=math.hypot(x,y);a=math.degrees(math.atan2(y,x))
        if w<.05:continue
        r=19.200;p=(y/w*r,-x/w*r);q=(-p[0],-p[1])
        d+='M%.1f %.1fA%.1f %.1f %.1f 0 0 %.1f %.1f'%(*p,r*z,r,a,*q)
    d=d.replace(' 0 0 ',' 0 1 ')
    rim=C(0,0,20,'none').replace('/>',' stroke="#c98f45" stroke-width="4"/>')
    if lo:return C(0,0,21,'#6b4a3e')+S(d,'#e6b566',4.600)+rim
    return C(0,0,21,'#6b4a3e')+S(d,'#a8763a',6)+S(d,'#efc67c',4.600)+S(d,'#c98f45',.9)+rim
def free_time(lo=False):
    "a guitar, headphones and a box of popcorn"
    o=floor(126)+E(84,146,68,5,V('sh'))
    g=R(-5,-92,10,60,'#8f6038',2)+P('M-8 -112H8L10 -92H-10Z','#a8633a')
    g+=P('M0 -42C14 -42 21 -34 20 -22C19 -12 24 -8 28 2C34 20 22 36 0 36S-34 20 -28 2C-24 -8 -19 -12 -20 -22C-21 -34 -14 -42 0 -42Z','#e0944a')+P('M8 -41C17 -39 21 -32 20 -22C19 -12 24 -8 28 2C34 20 22 36 0 36C20 28 22 12 14 0C8 -10 14 -26 8 -41Z','#c4773a')
    g+=C(0,-8,9.500,'#4a2f2a')+R(-11,14,22,5,'#4a2f2a',2)+S('M-2.600 -90V15M2.600 -90V15','#f6e3c4',1.400)
    if not lo:g+=''.join(C(x,y,2.200,V('w2')) for x in(-11.500,11.500) for y in(-108,-99))
    o+=T('translate(48 110) rotate(-7) scale(.900)',g)
    k=P('M98 92H146L139 142C138.500 145 137 146 134 146H110C107 146 105.500 145 105 142Z','#ffffff')+P('M98 92H108L113 146H110C107 146 105.500 145 105 142ZM118 92H127L125 146H119ZM137 92H146L139 142C138.500 145 137 146 134 146H132Z',RED)
    pop=''.join(C(x,y,r,'#fff3cf') for x,y,r in((104,88,9),(117,82,10),(131,83,10),(141,89,8),(111,76,8),(125,72,9),(136,77,7)))+C(120,80,3,YEL)+C(134,86,3,YEL)+C(108,86,3,YEL)
    o+=T('translate(-2 -14) scale(1.060)',R(100,86,44,10,'#fff3cf')+pop+k)
    o+=T('translate(85 125) scale(.980)',rattan(lo))
    return o,'lilac'
def sandals(c,c1):
    "a pair of flip-flops from above"
    one=P('M0 -19C8 -19 11 -12 10 -4C9 4 8 8 8 13C8 19 5 22 0 22S-8 19 -8 13C-8 8 -9 4 -10 -4C-11 -12 -8 -19 0 -19Z',c)+S('M-7.500 3C-5 -5 -2 -9 0 -12C2 -9 5 -5 7.500 3',c1,3.600)
    return T('translate(-12 0) rotate(-5)',one)+T('translate(12 0) rotate(5)',one)
def visiting(lo=False):
    "an open door with warm light, a table laid for a shared meal, and sandals left outside"
    o=floor(116)+P('M15 12H113C116 12 118 14 118 17V117H10V17C10 14 12 12 15 12Z','#8f6038')+R(18,20,92,97,'#ffe9b0')+P('M18 98H110V117H18Z','#e6bf74')
    if not lo:o+=R(24,27,27,25,'#ffffff',3)+R(27,30,9.200,19,'#a9d3e0')+R(38.800,30,9.200,19,'#a9d3e0')
    m=P('M47 68C47 55 54 50 64 50S81 55 81 68Z','#ffffff')+P('M43 67H85C85 80 78 87 64 87S43 80 43 67Z',BLU)
    m+=P('M23 77C25 66 41 66 43 77Z',GRN)+P('M20 76H45C45 83 41 87 32.500 87S20 83 20 76Z','#ffffff')+P('M85 77C87 66 103 66 105 77Z',RED)+P('M83 76H108C108 83 104 87 95.500 87S83 83 83 76Z','#ffffff')
    o+=m if not lo else T('translate(-3.200 -4.350) scale(1.050)',m)
    o+=R(20,86,88,8,'#a8633a',3.500)+R(29,94,7,16,'#6b4a3e')+R(92,94,7,16,'#6b4a3e')
    o+=P('M110 20L143 11V130L110 117Z','#b07c4c')+P('M116 27L137 21V64L116 64ZM116 72H137V118L116 110Z','#8f6038')+C(118.500,68,3.200,YEL)
    o+=T('translate(38 135) scale(1)',sandals(BLU2,'#ffffff'))+T('translate(92 135) scale(1)',sandals(RED,'#ffffff'))
    return o,'leaf'
def errands(lo=False):
    "three shophouses side by side: a phone shop, a bank and a hairdresser's, each with its sign and awning"
    o=floor(134)+R(6,140,148,5,V('sh'),2.500)
    phone=R(-8,-15,16,30,INK,3.500)+R(-5.500,-11,11,21,'#a9d3e0',1)
    card=R(-15,-10,30,20,GRN,3.500)+R(-15,-6,30,4.500,INK)+R(-11,2,8,4.500,YEL,1)
    blade=P('M-2 1L2.500 -17C5 -13 5 -9 4 -6L2 2Z',V('b2'))
    ring=lambda x:E(x,10,4.300,5,'none').replace('/>',f' stroke="{RED}" stroke-width="3.200"/>')
    scis=T('rotate(20)',blade)+T('scale(-1 1) rotate(20)',blade)+S('M0 0L4.500 6M0 0L-4.500 6',RED,3.200)+ring(-6)+ring(6)
    def shop(x,top,wall,wall2,aw,aw2,sign):
        w=48;d=R(x,top,w,140-top,wall)+R(x+w-7,top,7,140-top,wall2)+R(x-1.500,top-5,w+3,7,'#ffffff',2)
        d+=R(x+4,top+8,w-8,42,'#ffffff',6)+T(f'translate({x+w/2} {top+29}) scale({1.120 if not lo else 1.250})',sign)
        y=92;n=4;q=w/n
        d+=R(x+5,y+12,w-10,140-y-12,INK,2)+R(x+9,y+17,w-18,18,'#ffe9b0',1.500)
        for m in range(n):
            c=aw if m%2==0 else '#ffffff';l=x+m*q
            d+=P(f'M{l:.1f} {y-4}H{l+q:.1f}V{y+11}C{l+q:.1f} {y+18} {l:.1f} {y+18} {l:.1f} {y+11}Z',c)
        return d
    o+=shop(8,34,'#f2b59f','#dd9780',RED,RED2,phone)+shop(56,22,'#a9c7de','#8bacc6',BLU2,BLU,card)+shop(104,34,'#f6d98a','#dfbd67',GRN,GRN2,scis)
    return o,'rose'
def durian(lo):
    "a durian cut open: a spiky green husk and yellow flesh"
    pts=[]
    n=22 if not lo else 16
    for i in range(n*2):
        a=math.pi*i/n;r=1 if i%2 else (1.180,1.110,1.150)[i//2%3]
        pts.append('%.1f %.1f'%(46*r*math.sin(a),-36*r*math.cos(a)))
    o=R(-5,-54,10,18,'#8f6038',3)+P('M'+'L'.join(pts)+'Z',GRN)+E(0,1,36,27,'#f4ead0')
    pod=lambda x,a:T(f'translate({x} 1) rotate({a})',E(0,0,13,21,YEL)+P('M4 -20C12 -17 14 -8 13 2C12 12 7 20 0 21C7 12 9 -6 4 -20Z',YEL2)+E(-5,-8,2.600,5,YEL3))
    if not lo:o+=''.join(P('M-3 2L0 -4L3 2Z',GRN3,f' transform="translate({x} {y}) rotate({x*1.600})"') for x,y in((-24,-24),(-8,-31),(10,-30),(26,-22),(-40,-8),(41,-6),(-37,13),(38,14)))+''.join(P('M-3 -2L0 4L3 -2Z',GRN2,f' transform="translate({x} {y})"') for x,y in((-20,29),(0,33),(21,28)))
    return o+pod(-16,8)+pod(16,-8)
def opinions(lo=False):
    "a durian, and two opinions about it: one loves it, one is not sure"
    o=floor(122)+E(80,146,54,5,V('sh'))+T('translate(80 107) scale(1.060)',durian(lo))
    eye='#33201c'
    happy=C(0,0,19,YEL)+P('M8 -17.300C17 -13 20.500 -4 18.500 4C16 13 9 18.500 0 19C8 14 12.500 8 12.500 -1C12.500 -8 11 -13 8 -17.300Z',YEL2)+''.join(T(f'translate({x} -4) scale(.560)',P('M0 9C-8 3 -10 0 -10 -4C-10 -8 -7 -10 -4 -10C-2 -10 -.5 -8.500 0 -7C.5 -8.500 2 -10 4 -10C7 -10 10 -8 10 -4C10 0 8 3 0 9Z','#e2583e')) for x in(-7.500,7.500))+P('M-9 4H9C9 11 5 14 0 14S-9 11 -9 4Z','#7a2b2a')
    unsure=C(0,0,19,YEL)+P('M8 -17.300C17 -13 20.500 -4 18.500 4C16 13 9 18.500 0 19C8 14 12.500 8 12.500 -1C12.500 -8 11 -13 8 -17.300Z',YEL2)+C(-6.500,-4,2.700,eye)+C(6.500,-4,2.700,eye)+S('M-8 8C-5 5 -3 11 0 8S5 5 8 8',eye,3)+S('M-11 -11L-4 -9.500M4 -12L11 -13',eye,2.400)
    o+=T('translate(10 12)',bubble(60,48,BLU2,'right')+T('translate(30 24)',happy))+T('translate(90 12)',bubble(60,48,'#e9836b')+T('translate(30 24)',unsure))
    return o,'leaf'
def numbers_set(lo=False):
    "a counting frame: one, two, three and four beads are counted off, without a single digit"
    o=floor(132)+E(80,147,62,4.500,V('sh'))
    o+=R(18,18,124,126,'#b07c4c',9)+P('M133 18C138 18 142 22 142 27V135C142 140 138 144 133 144H130V18Z','#8f6038')+R(30,30,100,102,V('w'),4)
    rows=((RED,RED2),(YEL,YEL2),(BLU,BLU2),(GRN3,'#8aa548')) if not lo else((RED,RED2),(YEL,YEL2),(BLU,BLU2))
    n=5 if not lo else 4;w=16.500 if not lo else 19
    for m,(c,c1) in enumerate(rows):
        y=43+m*25.300 if not lo else 48+m*33
        o+=R(30,y-1.500,100,3,V('b2'))
        for k in range(n):
            x=32+k*w if k<=m else 128-(n-k)*w
            o+=E(x+w/2,y,w/2-.6,10 if not lo else 13.500,c)+('' if lo else P(f'M{x+w*.62:.1f} {y-9.600:.1f}C{x+w*1.050:.1f} {y-6:.1f} {x+w*1.050:.1f} {y+6:.1f} {x+w*.62:.1f} {y+9.600:.1f}C{x+w*.8:.1f} {y+4:.1f} {x+w*.8:.1f} {y-4:.1f} {x+w*.62:.1f} {y-9.600:.1f}Z',c1))
    return o,'blue'
def building_set(lo=False):
    "toy bricks: three towers of ten and five loose ones with a duckling on top: three tens and five"
    w,d,rise,n=22,6.500,4.200,10 if not lo else 6;h=114/n
    studs=lambda x,t,c,c1:''.join(R(x+u,t-rise-4.500,8.500,7,c,1.200)+('' if lo else R(x+u+6,t-rise-4.500,2.500,7,c1,1)) for u in(4,15.500))
    def brick(x,t,hh,c,c1,c2):
        return P(f'M{x} {t:.1f}l{d} {-rise}h{w}l{-d} {rise}Z',c2)+R(x,t,w,hh,c)+P(f'M{x+w} {t:.1f}l{d} {-rise}v{hh:.1f}l{-d} {rise}Z',c1)
    def ten(x,c,c1,c2,c3):
        g=1.600 if not lo else 2.600
        front=''.join(f'M{x} {145-k*h-.8:.1f}h{w}v{g}h{-w}Z' for k in range(1,n));side=''.join(f'M{x+w} {145-k*h-.8:.1f}l{d} {-rise}v{g}l{-d} {rise}Z' for k in range(1,n))
        return brick(x,31,114,c,c1,c2)+studs(x,31,c,c1)+P(front,c1)+P(side,c3)
    o=floor(130)+E(80,146,68,5,V('sh'))+ten(15,YEL,YEL2,'#fbe08f','#c4a91c')+ten(45,BLU,BLU2,BLU3,'#3f5a80')+ten(75,RED,RED2,'#f0988a','#9c3222')
    ones=((110,0),(112.500,1),(109.500,2),(112,3),(110.500,4)) if not lo else ((110,0),(111.500,1),(110,2))
    for x,k in ones:o+=brick(x,145-(k+1)*h,h,GRN3 if k%2==0 else '#b9cf7a','#8aa548' if k%2==0 else '#9db55a','#c6d98f')
    return o+studs(ones[-1][0],145-len(ones)*h,GRN3,'#8aa548')+T(f'translate({123 if not lo else 122} {68 if not lo else 66}) scale({.540 if not lo else .600})',duck(False,lo)),'lilac'
def countries_set(lo=False):
    "a globe on its stand, and a plane that flies round it"
    o=''
    o+=R(72,120,12,20,'#8f6038')+P('M50 148C50 140 60 137 78 137S106 140 106 148Z','#b07c4c')
    o+=S('M104 26C128 50 128 92 100 112C84 124 62 124 46 114','#b07c4c',7)
    o+=C(74,68,47,'#8fc3dc')+P('M92 24.500C112 33 121 50 121 68C121 95 100 115 74 115C98 104 108 88 107 64C106 46 101 34 92 24.500Z','#6aa7c6')
    o+=P('M40 36C52 24 68 20 78 24C84 30 74 36 76 44C70 52 60 48 58 58C50 64 44 56 34 60C28 54 34 42 40 36Z',GRN3)+P('M66 66C76 60 90 64 96 74C96 86 86 90 82 102C74 104 72 92 68 84C62 80 60 70 66 66Z',GRN3)+P('M98 40C106 40 113 48 114 56C108 60 100 56 98 50Z',GRN3)
    if not lo:o+=P('M34 86C42 84 48 92 46 100C40 98 34 92 34 86Z',GRN3)
    o=floor(134)+E(66,148,38,4,V('sh'))+T('translate(-4 14.800) scale(.900)',o)
    pl=P('M-20 -3.500H8C15 -3.500 21 -1.500 21 0S15 3.500 8 3.500H-20C-22 3.500 -22 -3.500 -20 -3.500Z',BLU2)+P('M0 0L-9 -19H-3L10 0L-3 19H-9Z',RED)+P('M-17 0L-22 -9H-17.500L-11.500 0L-17.500 9H-22Z',RED)
    return o+T(f'translate({130 if not lo else 127} {30 if not lo else 32}) rotate(-35) scale({1.080 if not lo else 1.250})',pl),'leaf'
def duck(big=True,lo=False):
    c,c1=('#ffffff',V('w2')) if big else(YEL,YEL2)
    d=P('M-34 4C-20 10 -6 2 0 -8C-8 -18 -4 -36 12 -36C27 -36 34 -24 30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4Z',c)+P('M30 -13C28 -6 32 0 32 8C32 22 18 28 2 28C-18 28 -32 20 -34 4C-26 22 18 22 22 2C22 -6 26 -10 30 -13Z',c1)
    d+=P('M29 -26L45 -21C45 -17 38 -15 30 -16Z','#e0944a')+C(18,-24,3 if not lo else 4,'#33201c')
    return d+('' if lo else P('M-18 6C-8 4 4 4 12 8C8 18 -10 20 -18 6Z',c1))
def family_set(lo=False):
    "two ducks and their ducklings on a pond"
    o=R(0,104,160,56,'#6fb7c4')+R(0,104,160,5,'#a5d6dc')
    o+=E(52,118,34,4,'#4f98a8')+T('translate(50 84) scale(1.150)',duck(True,lo).replace("#ffffff",'#d9b48a').replace(V('w2'),'#b98d60'))
    o+=E(100,127,40,5,'#4f98a8')+T('translate(98 90) scale(1.280)',duck(True,lo))
    if not lo:o+=E(118,150,17,2.500,'#4f98a8')+E(76,150,17,2.500,'#4f98a8')+E(34,150,17,2.500,'#4f98a8')+''.join(T(f'translate({x} 136) scale(.520)',duck(False)) for x in(118,76,34))
    else:o+=T('translate(36 126) scale(.780)',duck(False,True))+T('translate(100 134) scale(.780)',duck(False,True))
    return o,'blue'
def foods_set(lo=False):
    "a plate of rice with a fried egg on top, a shrimp and green vegetables"
    o=floor(118)+E(80,142,58,6,V('sh'))
    o+=E(80,112,70,29,BLU)+E(80,108,70,29,BLU3)+E(80,107,57,22,'#e3edf7')
    slice_=lambda x,y,k:T(f'translate({x} {y}) scale({k})',E(0,0,14,11,GRN),E(0,-1,11.500,8.800,'#dcebb4'),'' if lo else E(-4,-2,1.600,1.100,'#a6bf5f')+E(3.500,-3,1.600,1.100,'#a6bf5f')+E(0,2.500,1.600,1.100,'#a6bf5f'))
    o+=slice_(130,108,1)+slice_(116,116,1.050)+slice_(99,120,1.050) if not lo else slice_(126,111,1.250)+slice_(104,118,1.250)
    o+=P('M26 110C24 84 38 62 62 62S100 84 98 110C92 122 32 122 26 110Z','#ffffff')+P('M78 66C92 74 99 92 98 110C95 116 80 119 62 119C82 108 88 86 78 66Z',V('w2'))
    egg='M22 76C18 66 26 57 38 58C42 48 56 50 62 50C72 46 84 50 86 58C98 58 106 68 99 77C101 88 92 98 86 92C82 86 76 84 70 87C64 98 54 96 50 88C42 84 38 92 31 90C23 88 20 82 22 76Z'
    o+=T('translate(0 2.200)',P(egg,'#d9a650'))+P(egg,'#ffffff')+E(61,69,16,12.500,YEL2)+E(60,67.500,15.500,12,YEL)+E(54,63,4.500,2.800,YEL3,-20)
    sh=P('M97 70C91 48 98 30 115 28C130 26 140 37 138 50C131 45 123 43 119 49C115 56 118 64 121 71C124 81 101 84 97 70Z','#f58a70')+P('M138 50C131 45 123 43 119 49C115 56 118 64 121 71C122.500 77 116 80 110 79C114 72 108 62 109 53C110 40 126 36 138 50Z','#d9705c')+E(143,56,5,10,RED,-38)+E(133,61,5,10,RED,10)
    sh+='' if lo else S('M97 60L106 57M98 46L108 48M106 34L113 41M119 29L121 38','#fbd0c2',2.600)
    return o+T('translate(118 90) rotate(38) scale(.860) translate(-117 -54)',sh),'rose'
def coffee_set(lo=False):
    "a cup of coffee with a leaf in the foam, and a glass of iced Thai tea"
    o=floor(126)+E(80,146,64,5,V('sh'))
    g=P('M0 0H36L32 78C31.500 82 29 84 25 84H11C7 84 4.500 82 4 78Z',V('w2'))+P('M.900 18H35.100L32 78C31.500 82 29 84 25 84H11C7 84 4.500 82 4 78Z','#d9713c')+P('M.900 18H35.100L34 36C26 42 22 32 15 38C10 42 5 40 2 37Z','#fbe3cb')+P('M28 40C30 41 32.500 38.500 34 36L32 78C31.500 82 29 84 25 84H19C24 80 26.500 66 28 40Z','#c4603a')
    g+=R(6,24,11,11,'#ffffff',3,' transform="rotate(-12 11 29)" opacity=".75"')+R(18,42,11,11,'#f3b48c',3,' transform="rotate(14 23 47)"')+R(8,54,10,10,'#f3b48c',3,' transform="rotate(-10 13 59)"')+R(-2,-3,40,6,V('w'),3)
    o+=S('M134 58L142 22',GRN,5)+T('translate(113 58)',g)
    c=E(52,140,48,8,V('w2'))+E(52,137,48,8,V('w'))
    c+=S('M88 92C108 88 110 118 82 118',V('w'),9)+P('M8 78H96C96 112 84 136 66 136H38C20 136 8 112 8 78Z','#ffffff')+P('M80 78H96C96 112 84 136 66 136H52C70 130 80 110 80 78Z',V('w2'))
    c+=E(52,78,44,13,V('w2'))+E(52,78,39,10,'#a8633a')
    c+=P('M52 70C64 71 74 75 76 79C70 85 60 86 52 86S34 85 28 79C30 75 40 71 52 70Z','#f6e3c4')+('' if lo else S('M34 79H70M46 75L42 79L46 83M56 74.500L52 79L56 84M64 76L61 79L64 82','#a8633a',1.800))
    steam=P('M0 0C-8 -10 8 -16 0 -30C12 -18 -2 -12 4 0Z',V('w'))
    o+=T('translate(2 6) scale(.960)',c)+T('translate(42 64) scale(1.100)',steam)+T('translate(66 62) scale(1)',steam)
    return o,'lilac'
def drinks_set(lo=False):
    "a young green coconut, opened, with a bent straw, and a glass of orange juice with ice and a slice of orange"
    o=floor(122)+E(81,142,67,5,V('sh'))
    # the cut-off top leans behind the opening
    c=T('translate(35 52) rotate(-34)',E(0,0,22,17,LEAF2),E(2.500,2.500,18,12.500,'#f3f0d8'),'' if lo else E(3.500,3.500,10.500,6.500,'#ddd9b4'))
    c+=P('M23 74C15 82 13 92 14 102C16 126 34 142 56 142S96 126 98 102C99 92 97 82 89 74Z',GRN)+P('M80 74H89C97 82 99 92 98 102C96 126 78 142 56 142C80 130 88 100 80 74Z',LEAF2)+S('M25 94C24 106 28 116 35 123',GRN3,5 if not lo else 7)
    c+=E(56,75,35,14.500,'#f3f0d8')+E(56,75.500,24,9,'#c9c49a')+E(56,77.500,21,6.500,'#e6f3f6')
    c+=S('M58 77L69 31L88 22',RED,7 if not lo else 9)
    # the glass
    g=P('M106 62H147L143 136C142.700 140 140 142 136 142H117C113 142 110.300 140 110 136Z','#879fc3')+P('M109.300 79H143.900L141 132C140.800 135 139 136.500 136 136.500H117C114 136.500 112.200 135 112 132Z',JUICE)+P('M133.700 79H143.900L141 132C140.800 135 139 136.500 136 136.500H126C131 132 133.700 102 133.700 79Z',JUICE2)
    ice=lambda x,y,a,s:R(-s/2,-s/2,s,s,'#ffdcb8',3.500,f' transform="translate({x} {y}) rotate({a})"')
    g+=ice(124.500,91,-14,13)+ice(130.500,109,16,13)+S('M111.500 71L114.500 126','#ffffff',3 if not lo else 3.500)
    n=6 if not lo else 5
    s=C(0,0,17,JUICE2)+C(0,0,14.500,'#fff0d6')+''.join(P('M0 -2.200L-5.300 -9.200C-5.800 -10.500 -4.600 -12.700 0 -12.900C4.600 -12.700 5.800 -10.500 5.300 -9.200Z' if n==6 else 'M0 -2.200L-6.300 -8.800C-6.900 -10.300 -5.200 -12.800 0 -13C5.200 -12.800 6.900 -10.300 6.300 -8.800Z',JUICE,f' transform="rotate({360/n*i:g})"') for i in range(n))
    g+=R(104,59.500,45,5,BLU,2.500)+T('translate(130 58) scale(.970)',s)
    return o+T('translate(-.800 5.700) scale(.960)',c)+T('translate(-11.400 -11.400) scale(1.080)',g),'blue'
def colours_set(lo=False):
    "a painter's palette with six colours and a brush"
    o=T('translate(3 5)',P('M78 22C116 18 146 40 146 74C146 98 128 104 112 102C98 100 92 110 98 120C104 132 94 142 78 142C40 142 12 116 12 82C12 48 42 26 78 22Z','#b07c4c'))+P('M78 20C116 16 146 38 146 72C146 96 128 102 112 100C98 98 92 108 98 118C104 130 94 140 78 140C40 140 12 114 12 80C12 46 42 24 78 20Z','#efcf9c')
    o+=C(72,112,11.500,'#b07c4c')+C(73,113.500,9.500,'var(--g0)')
    blob=lambda x,y,k,a,c:T(f'translate({x} {y}) rotate({a}) scale({k})',P('M-11 -5C-8 -13 3 -13 8 -9C14 -6 13 3 10 7C5 13 -2 9 -7 10C-14 9 -14 1 -11 -5Z',c))
    dots=((34,90,1,0,'#ffffff'),(33,63,1,60,YEL),(50,41,1,130,'#eea268'),(76,33,1,20,RED),(103,36,1,200,'#8d7cc4'),(124,54,1,80,BLU),(127,81,1,300,GRN3),(44,115,.900,40,INK)) if not lo else((36,88,1.300,0,'#ffffff'),(38,54,1.300,60,YEL),(68,37,1.300,20,RED),(102,42,1.300,200,BLU),(122,72,1.300,300,GRN3))
    o+=''.join(blob(*q) for q in dots)
    b=R(-4,-58,8,62,RED,3)+R(-5,2,10,14,V('b2'))+P('M-6 16H6C9 28 4 38 0 44C-4 38 -9 28 -6 16Z',V('k2'))
    return o+T('translate(132 112) rotate(38) scale(1.050)',b),'rose'
def times_set(lo=False):
    "an alarm clock, between the sun and the moon"
    o=floor(130)+E(80,147,46,4.500,V('sh'))
    o+=S('M52 132L42 146M108 132L118 146',V('k2'),8)+S('M66 28C70 18 90 18 94 28',V('k2'),6)
    bell=P('M-20 10C-20 -6 -12 -14 0 -14S20 -6 20 10Z',YEL)+P('M8 -11.500C16 -8 20 0 20 10H10C12 2 12 -6 8 -11.500Z',YEL2)
    o+=T('translate(48 38) rotate(-38)',bell)+T('translate(112 38) rotate(38)',bell)
    o+=C(80,88,54,BLU)+P('M98 37C120 46 134 66 134 88C134 118 110 142 80 142C106 132 120 112 120 84C120 64 112 48 98 37Z',BLU2)+C(80,88,43,'#ffffff')
    o+=''.join(R(-2,-38,4,8,'#8197b8',1.500,f' transform="translate(80 88) rotate({a})"') for a in range(0,360,30 if not lo else 90))
    o+=S('M80 88L62 72M80 88L104 74',INK,6)+C(80,88,5.500,RED)
    return o,'lilac'
def days_set(lo=False):
    "a week on a desk calendar: seven days in seven colours, and today has a ring round it"
    o=floor(128)+E(80,146,66,5,V('sh'))
    o+=P('M30 40L14 144H40L52 40ZM130 40L146 144H120L108 40Z','#8f6038')
    o+=R(12,34,136,98,V('w2'),10)+R(12,30,136,96,'#ffffff',10)+P('M22 30H138C144 30 148 34 148 40V54H12V40C12 34 16 30 22 30Z',BLU)
    o+=''.join(R(x,20,6,20,V('k2'),3) for x in((34,56,78,100,122) if not lo else (40,77,114)))
    c=(YEL,'#f4a9b8',GRN3,'#eea268',BLU3,'#8d7cc4',RED)
    if lo:
        for k in range(7):
            x,y=(24+k*30,62) if k<4 else (39+(k-4)*30,93)
            o+=R(x,y,24,25,c[k],6)
        return o,'leaf'
    for k in range(7):
        x,y=(25+k*29,62) if k<4 else (39.500+(k-4)*29,93)
        o+=R(x,y,23,25,c[k],5)
    o+=S('M71 73L75.500 78L83 68' if False else 'M88.500 74.500L93 79.500L101 69','#ffffff',4)
    return o,'leaf'
def question_set(lo=False):
    "a question in a speech bubble, and a second bubble that waits for the answer"
    o=T('translate(66 88)',P('M14 0H68C77 0 82 5 82 14V40C82 49 77 54 68 54H64C64 60 66 65 72 69C60 69 50 63 44 54H14C5 54 0 49 0 40V14C0 5 5 0 14 0Z','#e9836b'),''.join(C(x,27,6 if not lo else 7.500,'#ffffff') for x in(21,41,61)))
    o+=T('translate(12 12)',P('M20 0H92C105 0 112 7 112 20V76C112 89 105 96 92 96H46C38 108 26 114 10 115C17 109 20 103 20 96C7 96 0 89 0 76V20C0 7 7 0 20 0Z',BLU2),P('M92 0C105 0 112 7 112 20V76C112 89 105 96 92 96H80C92 94 98 87 98 74V18C98 8 97 3 92 0Z','#40597f'))
    q='M34 36C34 22 44 14 57 14C71 14 80 23 80 34C80 44 74 49 68 54C64 57 63 60 63 66H50C50 56 53 51 59 46C64 42 67 39 67 34C67 29 63 26 57 26C51 26 47 30 47 36Z'
    return o+T('translate(12 12)',P(q,'#ffffff'),R(50,72,13,13,'#ffffff',2)),'lilac'
def joining_set(lo=False):
    "two puzzle pieces with friendly faces, about to join"
    a='M0 0H26C22 -12 28 -18 34 -18S46 -12 42 0H66V24C78 20 85 26 85 33S78 46 66 42V66H42C46 54 40 48 34 48S22 54 26 66H0Z'
    b='M0 0H66V66H42C46 78 40 84 34 84S22 78 26 66H0V42C12 46 19 40 19 33S12 20 0 24Z'
    left=P(a,'#e9836b')+P('M56 0H66V24C78 20 85 26 85 33S78 46 66 42V66H56Z','#cf6650')
    right=P(b,BLU)+P('M56 0H66V66H42C46 78 40 84 34 84C38 80 36 72 36 66H56Z',BLU2)
    face=lambda x:C(-9+x,0,4,'#33201c')+C(9+x,0,4,'#33201c')+('' if lo else C(-7.700+x,-1.500,1.400,'#ffffff')+C(10.300+x,-1.500,1.400,'#ffffff'))+P(f'M{x-7} 8H{x+7}C{x+7} 13 {x+4} 16 {x} 16S{x-7} 13 {x-7} 8Z','#ffffff')
    left+=T('translate(30 24)',face(2));right+=T('translate(42 24)',face(-1))
    return T('translate(6 52) rotate(-5 33 33) scale(1.060)',left)+T('translate(85 50) rotate(5 33 33) scale(1.060)',right),'leaf'
def face(kind,lo,asleep=False):
    "a small animal's face for the cards: a cat or a puppy"
    F,F1,F2=('#93a2b8','#76869f','#d3dbe6') if kind=='cat' else('#e0a15e','#b9783c','#f6e3c4')
    ear=P('M-19 2C-23 -10 -23 -17 -21 -21C-15 -20 -8 -15 -3 -11Z',F) if kind=='cat' else P('M-13 -11C-24 -15 -27 -3 -25 8C-23 15 -17 13 -15 6Z',F1)
    o=ear+T('scale(-1 1)',ear)+E(0,0,20,16,F)+E(0,6.500,9,7,F2)
    o+=S('M-12 -1C-10 2 -7 2 -5 -1M5 -1C7 2 10 2 12 -1','#33201c',2.600) if asleep else C(-8.500,-2,2.900,'#33201c')+C(8.500,-2,2.900,'#33201c')
    return o+E(0,3.500,3,2.200,'#d9705c' if kind=='cat' else '#33201c')
def useful_set(lo=False):
    "an open red toolbox with a friendly face, and in it a hammer, a screwdriver and a wrench: the things that help with everything"
    M,M2='#7594bf',BLU2
    ham=R(-6.500,-58,13,76,'#cf9a62',4)+('' if lo else P('M1.500 -56H6.500V18H1.500Z','#a97744'))
    ham+=P('M-20 -76H3C15 -76 23 -69 26 -54C19 -60 13 -59 8 -53H-20Z',M)+('' if lo else P('M-20 -60H16C13 -59 10 -56 8 -53H-20Z',M2))+R(-29,-79,12,29,'#8facd2',3)
    wr=P('M-9.500 -84V-69L0 -62.500L9.500 -69V-84C18 -80 22.500 -73 21.500 -64C20.500 -56 15 -50 8 -47.500V18H-8V-47.500C-15 -50 -20.500 -56 -21.500 -64C-22.500 -73 -18 -80 -9.500 -84Z',M)
    if not lo:wr+=P('M9.500 -84C18 -80 22.500 -73 21.500 -64C20.500 -56 15 -50 8 -47.500V18H2.500V-50C12 -53 16.500 -61 15.500 -69C15 -72 12.500 -74 9.500 -75Z',M2)
    drv=R(-4,-28,8,42,V('b'))+P('M-11 -62C-11 -69 -7 -72 0 -72S11 -69 11 -62V-41C11 -35 7.500 -33 7 -27H-7C-7.500 -33 -11 -35 -11 -41Z',YEL)+P('M4 -71.500C8.500 -70.500 11 -68 11 -62V-41C11 -35 7.500 -33 7 -27H1C5.500 -35 6 -60 4 -71.500Z',YEL2)
    lid=lambda c,c1:P('M34 106L12 82C10 80 10 78 11.500 76L20 67C21.500 65 24 65 26 67L50 92V106Z',c)+P('M34 106L12 82C10 80 10 78 11.500 76L15 72.300L46 106Z',c1)
    o=E(80,146,66,5,V('sh'))+lid(RED3,RED2)+T('translate(160 0) scale(-1 1)',lid('#e2705a','#a33626'))+P('M30 86H130V102H30Z','#6b2a20')
    o+=T('translate(47 98) rotate(-9)',ham)+T('translate(113 98) rotate(9)',wr)+T('translate(81 98)',drv)
    o+=R(24,90,112,54,RED,6)+P('M118 90H130C134 90 136 92 136 96V138C136 142 134 144 130 144H118Z',RED2)+P('M24 101V96C24 92 26 90 30 90H130C134 90 136 92 136 96V101Z',RED3)
    if not lo:o+=R(73,98,14,17,YEL,4)+R(73,109,14,6,YEL2,3)+C(56,115,5,'#33201c')+C(104,115,5,'#33201c')+C(57.600,113.200,1.700,'#ffffff')+C(105.600,113.200,1.700,'#ffffff')+P('M71 122H89C89 129 85.500 133 80 133S71 129 71 122Z','#ffffff')
    else:o+=R(73,100,14,15,YEL,4)+C(53,116,6.500,'#33201c')+C(107,116,6.500,'#33201c')+P('M68 122H92C92 131 87 136 80 136S68 131 68 122Z','#ffffff')
    return floor(126)+(o if lo else T('translate(4.800 7.500) scale(.940)',o)),'blue'
def actions_set(lo=False):
    "four fields, one for each thing done every day: a cat eats, a puppy drinks, a duckling walks and a cat sleeps"
    ginger=lambda x:x.replace('#93a2b8','#f0b368').replace('#76869f','#d2914a').replace('#d3dbe6','#fdf0d8')
    eat=P('M8 80C8 58 20 48 40 48S72 58 72 80Z',GRN3)+T('translate(43 31) scale(1.080)',ginger(face('cat',lo)))+E(43,43.500,4.200,3,'#7a2b2a')
    eat+=P('M22 63C25 49 61 49 64 63Z','#ffffff')+P('M15 61H71C70 72 64 80 55 80H31C22 80 16 72 15 61Z',RED)
    if not lo:eat+=P('M60 61H71C70 72 64 80 55 80H45C55 76 60 69 60 61Z',RED2)+P('M24 51C14 53 4 62 4 72C4 77 8 80 12 80H19C16 74 17 68 25 61Z','#7f9d42')
    eat+=S('M12 64L30 48',V('b2'),4.400)+E(33,45,5,7,V('b2'),42)+E(34,43.500,4,4.800,'#ffffff',42)+E(13,63,6,5.500,'#f0b368')
    drink=P('M2 80C2 60 12 48 30 48S58 60 58 80Z',BLU)+T('translate(30 30) scale(1.150)',face('puppy',lo))+('' if lo else E(32,43.500,3.600,2.600,'#7a2b2a'))
    drink+=S('M60 50L55 37L35 43',RED,4.400)+P('M42 46H77L72 76C71.500 79 70 80 67 80H52C49 80 47.500 79 47 76Z','#a9d3e0')+P('M43.500 55H75.500L72 76C71.500 79 70 80 67 80H52C49 80 47.500 79 47 76Z','#c9814a')
    if not lo:drink+=R(48,51,10,10,'#fbe3c6',2.500,' transform="rotate(-10 53 56)"')+R(61,52,10,10,'#fbe3c6',2.500,' transform="rotate(14 66 57)"')+P('M8 80C5 70 14 64 22 68L46 66V76L28 80Z',BLU2)+E(47,70.500,5.500,5.500,'#b9783c')
    else:drink+=R(52,51,14,10,'#fbe3c6',2.500)
    walk=P('M0 66H80V80H0Z',V('leaf2'))+('' if lo else E(42,71,24,3,V('sh')))+T('translate(41 40) scale(.800)',S('M-5 22L-19 33L-24 27M9 22L21 35H30','#e0944a',5.500),duck(False,lo))
    sleep=R(4,24,72,36,'#ffffff',13)+T('translate(40 38) scale(1.180)',face('cat',lo,True))+P('M0 80V62C16 55 30 58 44 52C58 46 70 50 80 58V80Z',BLU)+('' if lo else P('M60 49C70 49.500 76 54 80 58V80H68C73 68 70 57 60 49Z',BLU2))
    o=R(80,0,80,80,V('blue2'))+R(0,80,80,80,V('leaf'))+R(80,80,80,80,V('lilac2'))
    return o+eat+T('translate(81 0)',drink)+T('translate(0 80)',walk)+T('translate(80 80)',sleep),'rose'
def elephant(lo,shirt='#e9836b',shirt1='#cf6650'):
    g,g1,g2='#93a2b8','#76869f','#b3bfd0'
    ear=P('M-24 -30C-40 -48 -68 -40 -70 -12C-71 12 -54 30 -34 24C-28 22 -24 16 -24 8Z',g1)+P('M-30 -24C-42 -37 -60 -31 -61 -10C-62 7 -49 20 -36 16C-30 14 -28 8 -28 2Z','#e8aca0')
    o=(P('M-44 72C-42 40 -24 28 0 28S42 40 44 72Z',shirt)+('' if lo else P('M22 33C36 39 43 52 44 72H28C29 56 28 44 22 33Z',shirt1)) if shirt else '')+ear+T('scale(-1 1)',ear)
    o+=P('M-34 -10C-34 -36 -18 -48 0 -48S34 -36 34 -10C34 12 24 26 0 26S-34 12 -34 -10Z',g)+P('M12 -46.500C26 -42 34 -30 34 -10C34 12 24 26 0 26C16 18 25 4 24 -14C23.500 -30 19 -40 12 -46.500Z',g1)
    tusk=P('M-12 16L-21 15C-22 24 -18 32 -11 35C-13 29 -13 23 -12 16Z','#fff6e0')
    o+=tusk+T('scale(-1 1)',tusk)
    o+=P('M-12 0C-10 -7 10 -7 12 0C13 14 11 26 11 36C11 43 17 45 20 40C22 35 30 36 30 43C30 56 18 62 7 59C-5 56 -8 46 -9 34C-10 20 -13 12 -12 0Z',g2)+P('M12 0C13 14 11 26 11 36C11 43 17 45 20 40C22 35 30 36 30 43C30 56 18 62 7 59C14 57 7 46 6 36C5 24 8 12 6 -4C9 -3.500 11.500 -2 12 0Z',g)
    if not lo:o+=S('M-8 13H1M-7 23H1M-6 33H1',g,2.200)
    for x in(-19,19):o+=C(x,-9,4.600 if not lo else 5.500,'#1d2430')+('' if lo else C(x+1.500,-10.800,1.700,'#ffffff'))+('' if lo else E(x*1.250,3,5,3,'#e8aca0'))
    return o
def speaking_set(lo=False):
    "an elephant, which never forgets, says something in a speech bubble and has an idea in a thought cloud"
    bulb=P('M0 -26C13 -26 22 -17 22 -5C22 6 12 10 10 20H-10C-12 10 -22 6 -22 -5C-22 -17 -13 -26 0 -26Z',YEL)+P('M7 -25C16 -22 22 -14 22 -5C22 6 12 10 10 20H2C4 8 13 4 13 -8C13 -15 11 -21 7 -25Z',YEL2)+R(-9,22,18,5,V('b2'),2)+R(-6,28.500,12,4.500,V('b2'),2)
    say=P('M14 0H50C59 0 64 5 64 14V32C64 41 59 46 50 46H48C48 54 52 59 58 63C45 62 34 56 29 46H14C5 46 0 41 0 32V14C0 5 5 0 14 0Z',BLU)+''.join(C(x,23,5 if not lo else 6.500,'#ffffff') for x in(15,32,49))
    cloud=P('M24 66C10 68 1 58 5 47C-4 40 -2 26 9 22C8 8 24 0 36 6C46 -4 64 0 67 13C79 15 83 30 75 38C80 50 71 62 59 60C52 70 32 73 24 66Z','#ffffff')
    o=T('translate(64 112) scale(.740)',elephant(lo))
    return o+T('translate(7 9) scale(.920)',say)+T('translate(80 6)',T('translate(0 4)',cloud.replace('#ffffff',V('w2'))),cloud,T('translate(38 32) scale(.780)',bulb))+C(128,83,5.500,'#ffffff')+C(121,95,3.500,'#ffffff'),'blue'
def counting_set(lo=False):
    "one bottle of water, two glasses of iced tea and three bowls of rice on one table: how many of what"
    b=R(-7,-34,14,10,BLU,2.500)+P('M-7.500 -24H7.500V-17C7.500 -11 16 -10 16 -1V29C16 33 13 35 9 35H-9C-13 35 -16 33 -16 29V-1C-16 -10 -7.500 -11 -7.500 -17Z','#8fc3dc')+P('M7.500 -17C7.500 -11 16 -10 16 -1V29C16 33 13 35 9 35H3C8 32 9 30 9 25V2C9 -4 4 -7 4 -17Z','#6aa7c6')+R(-16,4,32,15,'#ffffff')
    g=P('M-17 -26H17L13 21C12.600 24 11 26 8 26H-8C-11 26 -12.600 24 -13 21Z',V('w2'))+P('M-16 -12H16L13 21C12.600 24 11 26 8 26H-8C-11 26 -12.600 24 -13 21Z','#e8934a')+P('M8 -12H16L13 21C12.600 24 11 26 8 26H2C6 22 7.500 4 8 -12Z','#cc7833')+('' if lo else R(-9,-18,10,10,'#fbe3c6',2.500,' transform="rotate(-12 -4 -13)"'))
    r=P('M-18 -2C-16 -18 16 -18 18 -2Z','#ffffff')+P('M-23 -3H23C22 12 15 20 7 20H-7C-15 20 -22 12 -23 -3Z',BLU)+P('M14 -3H23C22 12 15 20 7 20H0C9 15 13 8 14 -3Z',BLU2)
    o=P('M26 58H134L172 160H-12Z','#cf9f6b')+P('M26 58H134L136.600 65H23.400Z','#dfb685')
    o+=P('M51 66H109L112 84H48Z','#f1d9ae')+P('M27 95H133L137 118H23Z','#f1d9ae')+P('M3 132H157L160 154H0Z','#f1d9ae')
    o+=E(82,76,20,4,'#c99a5e')+T('translate(80 42)',b)
    o+=''.join(E(x+2,113,17,4,'#c99a5e')+T(f'translate({x} 88)',g) for x in(52,108))
    return o+''.join(E(x+1,149,15,3.500,'#c99a5e')+T(f'translate({x} 129)',r) for x in(30,80,130)),'lilac'
def tuk_set(lo=False):
    "a tuk-tuk from the side: one wheel in front, a bench behind the driver, a curved roof"
    o=floor(128)+E(80,147,68,5,V('sh'))
    o+=S('M24 42V90M72 44V114' if not lo else 'M24 42V90',V('k2'),4.500)+P('M110 44H127L134 82H110Z','#a9d3e0')+S('M110 44V84M127 42L135 84',V('k2'),4.500)
    o+=P('M10 40C10 28 18 20 32 20H110C126 20 136 28 142 42C98 36 50 36 10 40Z',YEL)+P('M10 40C50 36 98 36 142 42L142.500 46C98 41 50 41 10 45Z',YEL2)
    o+=R(18,62,12,36,RED,5)+R(18,86,46,14,RED,5)+R(18,94,46,6,RED2,3)
    o+=P('M80 100H102V116H80Z',BLU2)+R(78,74,8,24,RED,4)+R(78,91,26,10,RED,4)
    o+=P('M9 98H68V112H112V124H18C12 124 9 121 9 115Z',BLU)+P('M9 112H112V124H18C12 124 9 121 9 115Z',BLU2)+R(9,103,59,4.500,YEL)
    o+=P('M106 82H134C147 84 153 94 151 106C150 111 147 113 143 112C141 105 135 101 128 101C119 101 112 108 111 124H106Z',BLU)+P('M134 82C147 84 153 94 151 106C150 111 147 113 143 112C141 105 135 101 128 101C136 98 139 91 134 82Z',BLU2)+C(143,91,5.500,YEL3)
    o+=S('M108 88L99 76M94 77L104 73' if not lo else 'M108 88L98 75',INK,4)
    return o+wheel(38,127,18,lo)+wheel(128,130,15,lo),'leaf'
def pin(c,c1):
    return P('M0 0C-6 -14 -20 -22 -20 -38C-20 -50 -11 -58 0 -58S20 -50 20 -38C20 -22 6 -14 0 0Z',c)+P('M7 -56.500C15 -54 20 -47 20 -38C20 -22 6 -14 0 0C-1 -4 -3 -7 -5 -10C8 -20 13 -30 12 -42C12 -48 10 -53 7 -56.500Z',c1)+C(0,-38,8.500,'#ffffff')
def places_set(lo=False):
    "a folded town map with a river, streets, a park and three pins"
    o=floor(130)+E(80,143,62,5,V('sh'))
    p=lambda x,f,up:P(f'M{x} {60 if up else 48}L{x+34} {48 if up else 60}V{126 if up else 138}L{x} {138 if up else 126}Z',f)
    o+=p(12,'#f6efdc',False)+p(46,'#e2d6b8',True)+p(80,'#f6efdc',False)+p(114,'#e2d6b8',True)
    o+=P('M12 96L46 108L80 96L114 108L148 96V110L114 122L80 110L46 122L12 110Z','#8fc3dc')
    o+=P('M20 58L38 64.300V88L20 81.700Z',GRN3)+S('M58 57V103M58 119V133M98 56V102M98 117V131M118 82L144 72.800' if not lo else 'M60 57V103M100 56V102','#ffffff',4 if not lo else 6)
    if not lo:o+=P('M122 100L140 93.600V74L122 80Z','#e8b98f')+T('translate(130 92) scale(.620)',pin(BLU,BLU2))
    o+=T(f'translate(32 {84 if not lo else 88}) scale({.800 if not lo else 1.050})',pin(YEL,YEL2))
    return o+T(f'translate({82 if not lo else 100} {100 if not lo else 100}) scale({1.350 if not lo else 1.450})',pin(RED,RED2)),'blue'
def where_set(lo=False):
    "a cat inside a box, a duckling in front of it and a bird on top"
    o=floor(126)+E(80,147,62,5,V('sh'))
    o+=P('M34 78L20 60L52 66ZM126 78L142 58L108 66Z','#c08a55')+P('M34 74H126V92H34Z','#7d5a3e' if False else '#8f6038')
    o+=T('translate(80 66) scale(1.250)',cat_head(lo).replace('#35506f','#35506f'))
    o+=P('M34 88H126V138C126 142 124 144 120 144H40C36 144 34 142 34 138Z','#e0b07a')+P('M108 88H126V138C126 142 124 144 120 144H108Z','#c08a55')+P('M34 88L14 100L18 106L40 96ZM126 88L146 98L142 105L118 96Z','#efcf9c')
    if not lo:o+=E(62,90,7,5,'#d3dbe6')+E(96,90,7,5,'#d3dbe6')
    return o+T(f'translate({44 if not lo else 46} {130 if not lo else 126}) scale({.660 if not lo else .860})',duck(False,lo)),'rose'
def toiletries_set(lo=False):
    "a toothbrush and toothpaste in a glass, soap with bubbles and a bottle of sun cream"
    o=floor(124)+E(80,146,64,5,V('sh'))
    br=R(-3.500,-20,7,84,'#e9836b',3.500)+R(-3.500,-34,7,16,'#e9836b',2)+R(-14,-35,11,18,'#ffffff',2)
    tp=P('M-13 -34H13L10 30H-10Z','#ffffff')+P('M-12.500 -24H12.500L11.500 -4H-11.500Z',GRN3)+P('M4 -34H13L10 30H3Z',V('w2'))+R(-14,-40,28,7,BLU,2)
    o+=T('translate(30 62) rotate(-10)',br)+T('translate(54 74) rotate(10)',tp)
    o+=P('M14 84H70L65 138C64.500 143 62 145 58 145H26C22 145 19.500 143 19 138Z','#a9d3e0')+P('M56 84H70L65 138C64.500 143 62 145 58 145H46C52 142 54 138 54 132Z','#7fb9cc')+R(11,80,62,7,V('w'),3.500)
    sc=R(-10,-50,20,14,'#e9836b',3)+P('M-20 -30C-20 -35 -17 -37 -13 -37H13C17 -37 20 -35 20 -30V32C20 37 17 40 12 40H-12C-17 40 -20 37 -20 32Z',YEL)+P('M13 -37C17 -37 20 -35 20 -30V32C20 37 17 40 12 40H4C10 38 11 34 11 28V-30C11 -34 12 -36 13 -37Z',YEL2)+C(-1,0,9,'#ffffff')+(''.join(R(-2.500,-17,3,6,'#ffffff',1.500,f' transform="translate(-1 0) rotate({a}) translate(1 0)"') for a in range(0,360,45)) if not lo else '')
    o+=T('translate(122 82) scale(1.120)',sc)
    o+=P('M78 124H132C139 124 142 128 142 134S139 146 132 146H78C71 146 68 142 68 134S71 124 78 124Z','#f4a9b8')+P('M69 138H141C139.500 143 137 146 132 146H78C73 146 70.500 143 69 138Z','#d98a9c')
    if not lo:o+=C(84,118,7,'#ffffff')+C(94,120,5,'#ffffff')+C(90,110,4,'#ffffff')
    return o,'lilac'
def size_set(lo=False):
    "a seesaw: a big, heavy elephant sits low, and a small, light duckling is high up"
    o=floor(132)+E(84,149,62,4.500,V('sh'))+P('M20 132C22 106 40 92 60 92C78 92 91 96 97 104Z',BLU)+T('translate(61 67) scale(.780)',elephant(lo,None))+P('M84 106L102 148H66Z','#b07c4c')+P('M84 106L102 148H88Z','#8f6038')
    return o+T('translate(131 71) rotate(-20) scale(.440)' if not lo else 'translate(131 69) rotate(-20) scale(.500)',duck(False,lo))+T('rotate(-20 84 106)',R(8,101,146,10,RED,5),R(8,107,146,4,RED2,2)),'leaf'
def good_bad_set(lo=False):
    "a shiny red apple, and a brown bitten one with a worm"
    def apple(c,c1,leaf):
        a=P('M0 -24C-10 -34 -40 -30 -40 2C-40 28 -20 46 -8 44C-3 43 3 43 8 44C20 46 40 28 40 2C40 -30 10 -34 0 -24Z',c)+P('M22 -28.500C34 -24 40 -14 40 2C40 28 20 46 8 44C5 43.500 3 43.200 0 43.200C20 36 30 14 28 -8C27.500 -17 26 -23 22 -28.500Z',c1)
        return a+S('M0 -22C0 -32 2 -38 6 -42','#8f6038',5)+P('M4 -32C10 -44 24 -46 32 -40C26 -30 14 -28 4 -32Z',leaf)
    o=floor(124)+E(48,144,36,4.500,V('sh'))+E(116,146,34,4.500,V('sh'))
    good=apple(RED,RED2,GRN)+E(-22,-8,5,10,RED3,20)
    bad=apple('#b98d60','#94705c','#8f6038')+P('M40 -14C30 -14 26 -6 30 0C24 4 26 14 34 14L42 14V-14Z','var(--g0)')+('' if lo else C(-20,10,4,'#94705c')+C(-8,26,3,'#94705c')+C(-24,-10,2.500,'#94705c'))
    worm=S('M-6 -18C-12 -26 -6 -34 0 -30S10 -30 8 -40',GRN3,9)+C(8,-41,6.500,GRN3)+C(6,-43,1.500,'#33201c')+C(10.500,-43,1.500,'#33201c')
    o+=T('translate(114 104) scale(.900)',bad)+T('translate(48 98)',good)
    if not lo:o+=T('translate(104 104) scale(.850)',P('M-14 -26C-22 -34 -18 -48 -8 -46C0 -45 0 -36 -6 -34C-8 -33 -8 -30 -6 -26Z',GRN3)+C(-8,-46,7,GRN3)+C(-10.500,-48,1.600,'#33201c')+C(-5,-48,1.600,'#33201c'))
    spark=lambda x,y,k:P('M0 -10C1.500 -3 3 -1.500 10 0C3 1.500 1.500 3 0 10C-1.500 3 -3 1.500 -10 0C-3 -1.500 -1.500 -3 0 -10Z',YEL,f' transform="translate({x} {y}) scale({k})"')
    return o+spark(22,40,1.100)+spark(80,34,.800 if not lo else 1),'lilac'
def room_set(lo=False):
    "a standing fan beside a bed with a lamp on the night table"
    o=floor(118)+E(80,146,68,4.500,V('sh'))
    o+=R(90,84,58,58,'#b07c4c',5)+R(140,84,8,58,'#8f6038',4)+R(96,92,40,20,'#c99360',3)+R(96,117,40,20,'#c99360',3)+C(116,102,2.800,YEL)+C(116,127,2.800,YEL)
    o+=P('M106 26H130L142 56H94Z',YEL)+P('M124 26H130L142 56H132Z',YEL2)+R(115,56,6,20,V('b2'))+R(104,76,28,8,V('b2'),4)
    o+=R(40,78,8,58,V('b2'),3)+R(20,134,48,10,BLU,5)+R(35,96,18,12,BLU2,4)
    o+=C(44,52,36,BLU2)+C(44,52,31.500,'#e3edf7')
    o+=''.join(P('M0 0C-14 -6 -15 -24 -2 -27C10 -26 12 -12 0 0Z',BLU,f' transform="translate(44 52) rotate({a})"') for a in(0,120,240))+C(44,52,6.500,INK)
    return o,'leaf'
def when_set(lo=False):
    "a clock whose face is half day, with the sun, and half night, with the moon"
    o=C(80,84,68,V('sh'))+C(80,80,68,'#b07c4c')+C(80,80,59,'#bfe0ee')+P('M80 21A59 59 0 0 1 80 139Z','#35506f')
    sun=C(0,0,11,YEL)+''.join(R(-1.800,-20,3.600,6,YEL,1.800,f' transform="rotate({a})"') for a in range(0,360,45))
    moon=P('M6 -18C-8 -16 -16 -4 -13 8C-10 19 3 24 14 18C4 16 -2 8 -1 -2C-.500 -9 2 -14 6 -18Z',YEL)
    o+=T('translate(48 92)',sun)+T('translate(114 92) scale(.950)',moon)
    if not lo:o+=C(122,62,2.200,'#ffffff')+C(98,118,2.200,'#ffffff')+''.join(R(78,25,4,9,c,2,f' transform="rotate({a} 80 80)"') for a,c in((0,'#cf9f6b'),(90,'#ffffff'),(180,'#cf9f6b'),(270,'#8f6038')))
    return o+R(76,40,8,44,'#e9836b',4)+R(76.500,48,7,36,RED,3.500,' transform="rotate(-52 80 80)"')+C(80,80,7,'#ffffff'),'lilac'
def feelings_set(lo=False):
    "four faces: happy, sad, angry and sleepy"
    e='#33201c'
    f=lambda c,c1,d:C(0,0,33,c)+P('M13 -30.300C28 -23 35 -8 32 7C28 23 15 32.500 0 33C16 25 24 14 24 -2C24 -14 20 -23 13 -30.300Z',c1)+d
    eyes=E(-10.500,-7,4,5.500,e)+E(10.500,-7,4,5.500,e)
    happy=eyes+P('M-17 5H17C17 17 9 23 0 23S-17 17 -17 5Z','#7a2b2a')+P('M-10 19C-5 14 5 14 10 19C7 22 4 23 0 23S-7 22 -10 19Z','#e9836b')
    sad=eyes+S('M-10 18C-5 10 5 10 10 18',e,4)+P('M15 0C19 6 20 8 20 11C20 14 18 16 15 16S10 14 10 11C10 8 11 6 15 0Z','#ffffff')
    angry=eyes+S('M-18 -18L-5 -13M18 -18L5 -13',e,4)+P('M-11 18C-9 10 9 10 11 18Z','#7a2b2a')
    sleepy=S('M-17 -6C-14 -2 -8 -2 -5 -6M5 -6C8 -2 14 -2 17 -6',e,3.600)+E(0,12,5.500,7,'#7a2b2a')
    o=''
    for x,y,d in((43,43,f(YEL,YEL2,happy)),(117,43,f('#8fc3dc','#6aa7c6',sad)),(43,117,f('#f58a70','#d9705c',angry)),(117,117,f('#b9a9e0','#9a88c9',sleepy))):o+=T(f'translate({x} {y})',d)
    return o,'blue'
def activities_set(lo=False):
    "a book, a camera and a basketball"
    o=floor(122)+E(80,146,68,5,V('sh'))
    o+=P('M52 18H112C116 18 118 20 118 24V138H52C48 138 46 136 46 132V24C46 20 48 18 52 18Z','#e9836b')+R(46,18,11,120,RED2,4)+P('M112 18C116 18 118 20 118 24V138H108V18Z','#cf6650')+R(66,32,34,8,'#fbd0c2',4)+R(66,46,22,6,'#fbd0c2',3)
    c=R(-38,-20,76,50,V('k2'),8)+P('M-16 -20L-10 -32H10L16 -20Z',V('k2'))+P('M28 -20H30C35 -20 38 -17 38 -12V22C38 27 35 30 30 30H20C26 26 28 22 28 16Z',V('k'))+R(-38,-10,76,8,V('b2'))+C(0,6,19,V('w2'))+C(0,6,15,INK)+C(0,6,9,BLU)+C(-4,2,3.500,'#ffffff')+R(-32,-26,12,7,RED,2)+C(27,-15,3,YEL)
    line='#6d5139'
    b=C(0,0,29,'#e8934a')+P('M11 -26.800C22 -22 29 -12 29 0C29 16 16 29 0 29C14 21 21 10 20 -4C19 -14 16 -21 11 -26.800Z','#cc7833')+S('M0 -29V29M-29 0H29',line,2.600)+S('M-21 -20C-9 -10 -9 10 -21 20M21 -20C9 -10 9 10 21 20',line,2.600)
    return o+T('translate(49 113) scale(1.080)',c)+T('translate(122 117) rotate(18)',b),'rose'
def rabbit(lo,plain=False):
    F,F1,F2='#c9a98c','#a98a6d','#f3e6d8'
    ear=P('M-26 -24C-44 -52 -42 -76 -30 -78C-15 -79 -6 -54 -6 -30Z',F)+('' if plain else P('M-24 -30C-35 -52 -34 -68 -28 -69C-20 -69 -13 -50 -13 -32Z','#e8aca0'))
    h=ear+T('scale(-1 1)',ear)+P('M-48 4C-48 -22 -28 -36 0 -36S48 -22 48 4C48 28 28 42 0 42S-48 28 -48 4Z',F)+('' if plain else P('M18 -34C36 -29 48 -16 48 4C48 28 28 42 0 42C22 34 33 20 32 0C31 -16 26 -27 18 -34Z',F1))
    h+=(E(0,17,23,11.500,F2) if lo else E(-10,17,14,11.500,F2)+E(10,17,14,11.500,F2))+P('M-7.500 25H7.500V35C7.500 38 5 39 3.500 39H-3.500C-5 39 -7.500 38 -7.500 35Z','#ffffff')+('' if lo else R(-.900,25,1.800,13,V('w2')))+S('M0 14V20M-14 20C-12 27 -2 27 0 20C2 27 12 27 14 20','#6d5139',2.800)+P('M-7 6H7C9 9 4 15 0 15S-9 9 -7 6Z','#d9705c')
    for x in(-23,23):h+=E(x,-4,6.500,8.500,'#33201c')+('' if lo else C(x+2,-7.500,2.400,'#ffffff'))+('' if lo else E(x*1.420,13,6.500,4,'#e8aca0'))
    return h
def head_set(lo=False):
    "a rabbit's head from the front: ears, eyes, a nose, a mouth and two teeth"
    return T('translate(80 100) scale(1.200)',rabbit(lo)),'rose'
def frog_head(plain=False):
    "a frog's head from the front: it talks and looks to the right; plain is the simple head for the bubble"
    G,G1,e='#8fb04a','#7a9a3d','#33201c'
    o=C(-15,-17,11,G)+C(15,-17,11,G)+P('M-31 4C-31 -12 -18 -19 0 -19S31 -12 31 4C31 18 18 25 0 25S-31 18 -31 4Z',G)
    if plain:return o+''.join(C(x,-17,8,'#ffffff')+C(x,-16.500,5.400,e) for x in(-15,15))+S('M-12 6C-6 13 6 13 12 6',e,4)
    o+=P('M18 -16C26 -12 31 -6 31 4C31 18 18 25 0 25C15 20 23 12 23 1C23 -6 21 -12 18 -16Z',G1)+''.join(C(x,-17,7.500,'#ffffff')+C(x+2.500,-16.500,4.600,e) for x in(-15,15))
    return o+P('M-13 3H13C13 14 8 18.500 0 18.500S-13 14 -13 3Z','#7a2b2a')+P('M-9 14.500C-6 9.500 6 9.500 9 14.500C6.500 17.500 3.500 18.500 0 18.500S-6.500 17.500 -9 14.500Z','#f58a70')
def panda_head(plain=False):
    "a panda's head: it listens and turns to the left; plain is the simple head for the bubble, from the front"
    B,e='#66708a','#33201c';t=0 if plain else -4
    two=lambda x,y,w,c:S(f'M{t+x-11} {y}h.01M{t+x+11} {y}h.01',c,w)
    o=S('M-20 -19h.01M20 -19h.01',B,20)+P('M-30 2C-30 -16 -17 -24 0 -24S30 -16 30 2C30 17 17 25 0 25S-30 17 -30 2Z','#ffffff')
    if not plain:o+=P('M17 -21C25 -17 30 -9 30 2C30 17 17 25 0 25C15 20 22 12 22 0C22 -9 20 -16 17 -21Z','#dbe1ea')
    o+=E(t-12,-1,7.500,9.500,B,24)+E(t+12,-1,7.500,9.500,B,-24)
    o+=two(0,-2,9.200,'#ffffff')+two(0 if plain else -1.500,-2,6 if plain else 5.600,e)
    return o+E(t,8.500,5,3.600,e)+S(f'M{t-6} 15C{t-3} 19 {t+3} 19 {t+6} 15',e,3.600 if plain else 3)
def pronouns_set(lo=False):
    "a frog says something to a panda, and its speech bubble shows both of them together"
    chest=lambda c,c1:P('M-33 50C-33 30 -20 17 0 17S33 30 33 50Z',c)+P('M19 23C28.500 28 33 38 33 50H21C23 40 22.500 31 19 23Z',c1)
    o=R(0,0,160,160,V('g2'))+T('translate(45 114) scale(1.040)',chest(YEL,YEL2),frog_head())+T('translate(115 114) scale(1.040)',chest('#4f98a8','#3d7f8e'),panda_head())
    say=lambda f:P('M34 9H126C134 9 139 14 139 22V49C139 57 134 62 126 62H70C66 70 58 76 46 78C50 73 51 68 50 62H34C26 62 21 57 21 49V22C21 14 26 9 34 9Z',f)
    o+=T('translate(0 3)',say(BLU))+say(BLU3)
    return o+T('translate(55 38) scale(.680)',frog_head(True))+T('translate(105 36.500) scale(.680)',panda_head(True)),'lilac'
def people_set(lo=False):
    "three friends dressed for the day: an elephant in a sun hat, a cat with glasses and a small rabbit with a school bag"
    o=P('M34 160C34 118 52 100 80 100S126 118 126 160Z',GRN3)+T('translate(80 68) scale(.800)',elephant(lo,None))
    o+=E(80,34,41,8,'#e0b66c')+P('M56 33C56 6 104 6 104 33C94 39 66 39 56 33Z','#efc985')+P('M55.500 26C68 32 92 32 104.500 26V34C94 40 66 40 55.500 34Z','#e9836b')
    o+=P('M0 160C0 142 14 134 40 134S80 142 80 160Z',RED)+P('M86 160C86 146 98 140 118 140S150 146 150 160Z',BLU)+('' if lo else P('M66 138C76 142 80 149 80 160H68C70 151 70 144 66 138Z',RED2)+R(100,142,7,18,YEL,2)+R(129,142,7,18,YEL,2))
    r=rabbit(lo,lo)
    return o+T('translate(39 113) scale(1.060)',cat_head(lo).replace('#93a2b8','#f0b368').replace('#76869f','#d2914a').replace('#d3dbe6','#fdf0d8'))+T('translate(118 126) scale(.500)',r),'leaf'
def animals_set(lo=False):
    "an elephant walks through grass, and a monkey hangs from a branch above it"
    e='#33201c';g,g1='#93a2b8','#76869f'
    a=S('M132 82C147 82 151 93 148.500 106',g1,5)+E(148,110,4.200,7.500,'#4f5c74',8)
    a+=P('M84 106H99V137C99 139.500 97.500 141 95 141H88C85.500 141 84 139.500 84 137ZM108 106H123V137C123 139.500 121.500 141 119 141H112C109.500 141 108 139.500 108 137Z','#5f6d85')
    a+=P('M56 84C60 70 78 64 98 64C126 64 142 78 143 102V136C143 139 141 141 138 141H127C124 141 122 139 122 136V118C112 121 98 121 88 118V136C88 139 86 141 83 141H72C69 141 67 139 67 136V112C58 104 54 94 56 84Z',g)
    a+=P('M118 67.500C134 73 142.500 84 143 102V136C143 139 141 141 138 141H131C133 118 134 88 118 67.500Z',g1)
    a+=P('M30 84C30 70 40 62 53 62C67 62 76 72 75 87C74 101 64 109 52 109C46 109 44 112 43 118C42 128 37 136 28 137C20 138 13 132 13 125C13 120 19 118 22 121C25 125 29 124 30 118C31 108 30 96 30 84Z',g)
    a+=P('M44 103C42 112 35.500 116.500 26 116.500C32.500 112 35 108 35.500 102.500C37 98 44 98.500 44 103Z','#fff6e0')+S('M48 103.500C51 106 55 105.500 57.500 103','#5f6d85',2.200 if not lo else 3)
    a+=P('M57 72C68 60 87 66 89 83C91 100 80 112 69 109C59 105 52 84 57 72Z',g1)+P('M63 76C70 69 81 73 82 84C83 95 77 102 71 101C65 98 60 85 63 76Z','#d8a7a2')+C(43,83,3.600 if not lo else 4.800,e)
    F,F1,F2='#bd8450','#a06d45','#f0cfa4'
    # behind the head: the tail from the hip, both arms up to the branch, clear of the ears
    m=S('M9 21C15 35 27 33 28 24C29 17 34 16 35.500 20',F1,4.600 if not lo else 5.200)+S('M8 12C25 11 29 0 28 -24',F1,7.500)+S('M-8 12C-25 11 -29 0 -28 -24',F,7.500)
    m+=S('M-6 24C-14 24 -16 31 -9.500 33M6 24C13 25 13.500 32 7 34',F,7.500)+E(0,16,12,13,F)+P('M7 5.500C15 11 14 25 3 29C8 21 9 13 7 5.500Z',F1)+E(-2,17.500,7,8.500,F2)
    m+=C(-14.500,-4,5,F1)+C(14.500,-4,5,F1)+C(0,-5,15,F)+P('M6 -18.700C12 -16 15 -11 15 -5C15 4 8 10 0 10C8 6 12 0 12 -6C12 -11 10 -15 6 -18.700Z',F1)+P('M0 -10C4 -16 12 -12 11 -5C13 4 7 9 0 9S-13 4 -11 -5C-12 -12 -4 -16 0 -10Z',F2)
    m+=C(-5,-5,2.200 if not lo else 2.900,e)+C(5,-5,2.200 if not lo else 2.900,e)+S('M-4 3C-2 5.500 2 5.500 4 3',e,2 if not lo else 2.600)
    o=P('M0 120C40 110 110 110 160 122V160H0Z',GRN3)+P('M0 138C50 128 110 130 160 140V160H0Z',GRN)+T('translate(7 33.500) scale(.840)',a)
    o+=S('M164 11C130 15 90 9 58 14','#94643d',7)+E(60,11,12,6.500,GRN,-20)+E(48,19,10,6,GRN3,20)
    hand=lambda x,c:R(x-5.500,-29.500,11,10.500,c,5)
    return o+T('translate(103 37) scale(1.100)',m,hand(-28,F),hand(28,F)),'rose'
def weather_set(lo=False):
    "sun, a rain cloud, green hills and a palm tree"
    o=C(36,38,21,YEL)+''.join(R(-2.200,-32,4.400,8,YEL,2.200,f' transform="translate(36 38) rotate({a})"') for a in range(0,360,45))
    o+=P('M0 160V118C16 96 40 92 58 104C82 78 124 82 160 112V160Z',GRN3)+P('M0 160V136C34 118 84 120 110 134C130 128 148 128 160 132V160Z',GRN)
    o+=T('translate(-26 -11) scale(1.200)',P('M78 66C66 66 60 58 62 50C64 42 72 39 78 41C80 30 92 25 102 29C112 22 128 27 130 40C142 40 148 49 145 57C143 64 137 66 130 66Z','#ffffff')+P('M118 26.500C125 28 129 33 130 40C142 40 148 49 145 57C143 64 137 66 130 66H100C116 64 124 54 120 44C122 38 121 32 118 26.500Z',V('w2')))
    drop=lambda x,y,k:T(f'translate({x} {y}) scale({k})',P('M0 -8C5 -1 7 2 7 5.500C7 9.500 4 12 0 12S-7 9.500 -7 5.500C-7 2 -5 -1 0 -8Z','#5f9fd0'))
    o+=drop(68,88,1.300)+drop(94,94,1.300)+drop(120,87,1.300)
    trunk=P('M32 160C37 132 34 108 26 92L34 88C46 106 50 132 47 160Z','#8f6038')
    leaf=P('M0 0C8 -16 26 -20 40 -8C28 -10 14 -8 0 0Z',GRN2)
    palm=trunk+T('translate(30 92)',leaf,T('rotate(42)',leaf),T('scale(-1 1)',leaf),T('scale(-1 1) rotate(42)',leaf),T('rotate(-52)',leaf))
    return o+T('translate(12 52) scale(.720)',palm),'blue'
def clothes_set(lo=False):
    "things to wear for a warm day: a sun hat, a dress and a pair of sandals"
    o=P('M34 20C36 34 60 34 62 20L70 23C72 38 70 48 74 58L92 128C70 138 26 138 4 128L22 58C26 48 24 38 26 23Z',BLU)+P('M62 20L70 23C72 38 70 48 74 58L92 128C84 132 74 134 64 135C66 108 64 80 58 58C62 46 64 34 62 20Z',BLU2)+P('M22 58C38 64 58 64 74 58L76 66C58 72 38 72 20 66Z',YEL)
    dot=lambda x,y:C(x,y,3.400 if not lo else 5,'#ffffff')
    o+=''.join(dot(*q) for q in(((38,46),(52,40),(34,86),(52,96),(28,112),(46,118),(66,82),(70,112)) if not lo else ((44,44),(36,90),(58,104),(26,116))))
    o+=E(116,54,41,13,'#e0b66c')+P('M92 50C92 20 140 20 140 50C132 57 100 57 92 50Z','#efc985')+P('M126 30C136 34 140 42 140 50C137 53 131 55 125 56C128 46 128 38 126 30Z','#e0b66c')+P('M91.500 43C104 50 128 50 140.500 43V51C130 58 102 58 91.500 51Z','#e9836b')
    s=lambda x:T(f'translate({x} 116)',P('M-13 -18C-13 -30 13 -30 13 -18C13 -8 10 0 10 10C10 24 -10 24 -10 10C-10 0 -13 -8 -13 -18Z','#c08a55')+P('M-14 -7C-12 -19 -5 -21 0 -22C5 -21 12 -19 14 -7L8 -5C7 -12 4 -14 0 -15C-4 -14 -7 -12 -8 -5Z',RED))
    return o+s(104)+s(134),'lilac'
def bear(lo,back,F,F1,F2,shorts,shorts1):
    "a bear with its arms up, from the front or from behind"
    o=S('M-15 54L-31 34L-33 10M16 54L35 68L21 82',F,13)+S('M-11 96L-15 134M11 96L15 134',F,15)+E(-18,138,12,6.500,F)+E(18,138,12,6.500,F)
    o+=P('M0 42C16 42 23 54 23 72C23 90 18 102 0 102S-23 90 -23 72C-23 54 -16 42 0 42Z',F)+P('M-22 82H22C24 92 24 100 24 110H4L0 104L-4 110H-24C-24 100 -24 92 -22 82Z',shorts)+('' if lo else P('M12 82H22C24 92 24 100 24 110H12C15 100 15 90 12 82Z',shorts1))
    o+=C(-18,9,8.500,F)+C(18,9,8.500,F)+E(0,24,25,22,F)
    if back:return o+C(-18,9,4.500,F1)+C(18,9,4.500,F1)+(P('M10 44C19 49 23 58 23 72V82H12C16 70 16 56 10 44Z',F1) if not lo else '')+S('M0 52V76',F1,3.500)
    return o+C(-18,9,4.500,'#e8aca0')+C(18,9,4.500,'#e8aca0')+E(0,65,14,15,F2)+E(0,30,11,8.500,F2)+E(0,26.500,3.800,2.700,'#33201c')+S('M-5 31.500C-3 35 3 35 5 31.500','#33201c',2.200)+C(-10.500,20,2.900,'#33201c')+C(10.500,20,2.900,'#33201c')
def body_set(lo=False):
    "a bear does its exercises, from the front and from behind: arms, legs, stomach and back"
    fur=('#c08a55','#9d6c3e','#ecd2ad',BLU,BLU2);o=floor(128)+E(39,147,28,4,V('sh'))+E(121,147,28,4,V('sh'))
    return o+T('translate(39 17) scale(.900)',bear(lo,False,*fur))+T('translate(121 17) scale(-.900 .900)',bear(lo,True,*fur)),'leaf'
def tastes_set(lo=False):
    "a hot red chilli, half a sour lime and a sweet lollipop"
    o=floor(124)+E(80,146,64,4.500,V('sh'))
    lolly=R(-3,24,6,58,'#ffffff',3)+C(0,0,29,'#e98ba8')+P('M0 0C-4 -14 8 -27 20 -21C27 -16 30 -7 28.500 5C24 -6 10 -10 0 0ZM0 0C14 -4 26 8 21 20C16 27 7 30 -5 28.500C6 24 10 10 0 0ZM0 0C4 14 -8 27 -20 21C-27 16 -30 7 -28.500 -5C-24 6 -10 10 0 0ZM0 0C-14 4 -26 -8 -21 -20C-16 -27 -7 -30 5 -28.500C-6 -24 -10 -10 0 0Z','#ffffff')
    o+=T('translate(112 42) rotate(14)',lolly)
    ch=P('M-4 -44C14 -46 24 -34 22 -14C19 18 0 44 -34 54C-38 55 -39 51 -36 49C-18 36 -14 14 -16 -14C-17 -32 -14 -42 -4 -44Z',RED)+P('M12 -40C21 -36 24 -28 22 -14C19 18 0 44 -34 54C-8 38 8 12 11 -16C12 -26 13 -34 12 -40Z',RED2)+P('M-18 -34C-16 -47 -6 -52 4 -51C16 -50 22 -42 22 -32C16 -37 10 -36 6 -31C0 -37 -6 -37 -9 -30C-12 -34 -15 -35 -18 -34Z',GRN)+S('M4 -50C4 -58 8 -64 14 -66',GRN,6)+('' if lo else E(-7,-16,3,10,RED3,-4))
    o+=T('translate(54 78) rotate(-4)',ch)
    lime=C(0,0,29,GRN)+C(0,0,25,'#eef5cd')+''.join(P('M0 -4C-9 -10 -10 -20 -5 -22.500C-2 -23.700 2 -23.700 5 -22.500C10 -20 9 -10 0 -4Z',GRN3,f' transform="rotate({a})"') for a in range(0,360,60 if not lo else 72))
    return o+T('translate(112 117)',lime),'blue'
def dishes_set(lo=False):
    "a plate of pad thai with prawns and lime, and two sticks of satay"
    N,N1='#dd9a52','#c47e36'
    o=E(80,68,70,52,V('w2'))+E(80,64,70,52,V('w'))+E(80,64,60,43,V('b3'))
    d=''
    d+=P('M32 80C30 58 50 42 78 42S126 56 128 78C128 98 108 110 80 110S34 100 32 80Z',N)
    L='#f3cf98'
    # flat rice noodles: bundles of strands that run side by side, over the edge of the heap
    strand=lambda d,n,w,g:''.join(S(d,c,w,f' transform="translate({q*g} {q*g*.8:.1f})"') for q,c in zip(range(n),(L,N1,L,N1,L)))
    if not lo:d+=strand('M31 78C38 50 66 40 92 47',4,4,5)+strand('M84 104C104 106 118 96 126 74',3,4,-5.500)+strand('M46 98C54 106 70 110 86 106',2,4,-6)+strand('M54 86C60 74 74 72 82 80',3,4,5)
    else:d+=strand('M32 78C40 50 66 42 92 49',3,6,8)+strand('M88 106C106 106 120 94 126 76',2,6,-9)
    prawn=P('M-20 6C-20 -14 -2 -22 12 -14C22 -8 24 6 16 14C12 18 6 16 8 11C11 4 8 -2 1 -3C-7 -4 -11 2 -10 9C-10 14 -20 14 -20 6Z','#f58a70')+('' if lo else S('M-3 -16L-1 -5M8 -15L5 -4M17 -7L9 1','#d9705c',2.400))+P('M12 10L24 18L14 24L6 16Z','#d9705c')
    d+=T('translate(62 66) rotate(-14) scale(.880)',prawn)+T('translate(99 84) rotate(30) scale(.880)',prawn)
    d+=''.join(S(a,c,3.400) for a,c in(('M66 100L78 96',GRN),('M50 92L56 102',GRN)))
    d+=T('translate(116 48) rotate(20)',P('M-20 0C-20 26 20 26 20 0Z',GRN)+P('M-16 0C-16 20 16 20 16 0Z','#eef5cd')+P('M-13 2H-2V13C-8 12 -12 8 -13 2ZM2 2H13C12 8 8 12 2 13Z',GRN3))
    o+=T('translate(-2 -13) scale(1.030)',d)
    st=R(-24,-1.800,78,3.600,'#e3c08a',1.800)+P('M-64 -4C-56 -12 -46 -7 -36 -9S-14 -12 -4 -8S16 -10 24 -3C27 1 24 6 18 7C6 10 -4 6 -14 8S-36 10 -46 8S-68 6 -64 -4Z','#c4883a')+S('M-48 -7L-52 6M-30 -8L-34 7M-12 -8L-16 7M6 -8L2 6','#6d5139',3)
    return o+T('translate(55 139) rotate(-7) scale(-.860 .860)',st)+E(137,137,18,11,V('b2'))+E(137,133,18,10,BLU3)+E(137,133,13.500,7,'#b9783c'),'rose'
def table_set(lo=False):
    "a laid table from above: a fork on the left, a spoon on the right, a glass with ice and a small bowl of fish sauce"
    o=R(0,0,160,160,'#cf9f6b')+R(0,51,160,3,'#b98853')+R(0,106,160,3,'#b98853')
    o+=C(80,101,43,'#a87643')+C(80,97,43,V('w'))+C(80,97,31,V('w2'))+C(80,98.500,29.500,V('b3'))
    o+=T('translate(19 104) scale(1.350)',R(-3.500,-4,7,38,BLU2,3.500)+P('M-10 -34H-5.500V-18H-2.300V-34H2.300V-18H5.500V-34H10V-13C10 -6 6 -1 0 -1S-10 -6 -10 -13Z',BLU2))
    o+=T('translate(141 104) scale(1.350)',R(-3.500,-4,7,38,BLU2,3.500)+E(0,-19,10.500,16,BLU2)+('' if lo else E(-1,-20,7,12,BLU)))
    o+=C(46,33,22,'#a87643')+C(46,30,22,'#d3e8ef')+C(46,30,18,'#a9d3e0')+R(-9,-9,18,18,'#ffffff',4,' transform="translate(39 27) rotate(18)"')+R(-7.500,-7.500,15,15,'#e9f4f8',4,' transform="translate(54 35) rotate(-24)"')+S('M52 26L78 9',RED,5.500)
    o+=C(114,33,20,'#a87643')+C(114,30,20,RED)+C(114,30,15.500,'#9c5a24')
    return o+''.join(S(d,c,5) for d,c in(('M106 28L112 24',RED3),('M115 36L122 33',GRN3),('M108 37L110 38',GRN3),('M119 23L121 25',RED3))),'leaf'
def months_set(lo=False):
    "a year on one page, from January: cool, hot from March, rain from June, cool again from November"
    o=R(12,24,136,122,V('w2'),15)+R(12,20,136,122,V('w'),15)+P('M27 20H133C142 20 148 26 148 35V52H12V35C12 26 18 20 27 20Z','#e9836b')
    o+=''.join(R(x,10,8,24,BLU2,4) for x in(40,112))
    hot,rain,cool=YEL,'#7fb4d8','#b9a9e0'
    for k,c in enumerate((cool,cool,hot,hot,hot,rain,rain,rain,rain,rain,cool,cool)):o+=R(22+k%4*30,59+k//4*27,26,22,c,6)
    drop=lambda x,y:P(f'M{x} {y-7}C{x-5} {y} {x-4} {y+5} {x} {y+5}S{x+5} {y} {x} {y-7}Z','#ffffff')
    o+=C(125,70,6.500,'#ffffff')+T('translate(95 97.500) scale(1.300)',drop(0,0))+T('translate(125 97.500) scale(1.300)',drop(0,0))
    if not lo:o+=''.join(R(-.900,-10,1.800,3,'#ffffff',.900,f' transform="translate(125 70) rotate({a})"') for a in range(0,360,45))
    return o+T('translate(125 124) scale(1.350)',''.join(E(0,-4.200,3,4,'#ffffff').replace('/>',f' transform="rotate({a})"/>') for a in range(0,360,72)),C(0,0,2.300,YEL)),'lilac'
def jobs_set(lo=False):
    "a cook's hat, a builder's helmet and a laptop on a desk"
    o=R(0,98,160,62,'#cf9f6b')+R(0,98,160,6,'#dfb685')
    o+=R(40,14,92,74,V('k2'),8)+R(46,20,80,62,'#d3e8ef',4)+P('M34 88H138L143 96C145 100 143 102 140 102H32C29 102 27 100 29 96Z',V('b'))
    if not lo:o+=R(58,31,44,6,BLU,3)+R(58,43,30,6,'#e9836b',3)+R(58,55,38,6,GRN,3)
    else:o+=R(58,30,48,8,BLU,4)+R(58,45,34,8,'#e9836b',4)
    hat=P('M-22 34V8C-38 6 -40 -18 -24 -22C-20 -36 20 -36 24 -22C40 -18 38 6 22 8V34Z','#ffffff')+P('M24 -22C40 -18 38 6 22 8V34H8C12 22 14 10 14 2C24 -4 26 -14 24 -22Z',V('w2'))+R(-23,26,46,12,V('w2'),3)
    hel=P('M-34 14C-34 -14 -18 -26 0 -26S34 -14 34 14Z',YEL)+P('M12 -24C26 -20 34 -8 34 14H18C19 0 18 -14 12 -24Z',YEL2)+P('M-7 -28H7V6H-7Z',YEL2)+R(-42,11,84,10,YEL,5)+R(-42,16,84,5,YEL2,2.500)
    return o+T('translate(47 105) scale(1.120)',hat)+T('translate(111 127) scale(1.080)',hel),'blue'
def headphones():
    "the headphones that the thing to listen to wears"
    o=P('M19 92C17 44 44 9 80 9S143 44 141 92H129C130 52 110 21 80 21S30 52 31 92Z',BLU2)
    for x,k in((29,1),(131,-1)):o+=T(f'translate({x} 98) scale({k} 1)',R(-14,-25,17,50,BLU2,8)+R(-3,-29,16,58,BLU,8))
    return o
def prices_by_ear(lo=False):
    "a large price tag with a question mark on it wears headphones: listen to the price"
    q=T('translate(80 107) scale(.920) translate(-57 -49.500)',P('M34 36C34 22 44 14 57 14C71 14 80 23 80 34C80 44 74 49 68 54C64 57 63 60 63 66H50C50 56 53 51 59 46C64 42 67 39 67 34C67 29 63 26 57 26C51 26 47 30 47 36Z','#6d5139'),R(50,72,13,13,'#6d5139',2))
    o=P('M62 36H98L119 57V143C119 148 116 151 111 151H49C44 151 41 148 41 143V57Z',YEL)+P('M87 36H98L119 57V143C119 148 116 151 111 151H100C105 151 108 148 108 143V59Z',YEL2)+C(80,54,7.500,V('rose'))+q
    return o+headphones(),'rose'
def answers_by_ear(lo=False):
    "a speech bubble with the wave of a voice in it wears the headphones of the price tag: listen to the answer"
    o=P('M66 42H94C112 42 122 52 122 70V104C122 120 113 129 97 129H84C79 142 66 151 48 152C56 146 59 137 58 128C45 126 38 117 38 104V70C38 52 48 42 66 42Z','#e9836b')+P('M94 42C112 42 122 52 122 70V104C122 120 113 129 97 129H86C102 129 111 120 111 104V70C111 52 101 42 83 42Z','#cf6650')
    wave=((-17.500,27),(0,54),(17.500,33)) if lo else ((-23,18),(-11.500,38),(0,56),(11.500,32),(23,18))
    w=11 if lo else 7.800
    return o+''.join(R(80+x-w/2,86-h/2,w,h,'#ffffff',w/2) for x,h in wave)+headphones(),'leaf'
def words_way(lo=False):
    "three picture cards in a fan: a flower, a mango and a duckling"
    c=lambda a,x,y,f,g,*b:T(f'translate({x} {y}) rotate({a})',R(-32,-41,64,88,g,12),R(-32,-45,64,88,f,12),*b)
    m=P('M-4 -30C14 -36 28 -20 26 2C24 24 6 38 -14 32C-24 29 -26 20 -20 12C-12 0 -22 -22 -4 -30Z',YEL)+P('M14 -30C24 -24 27 -12 26 2C24 24 6 38 -14 32C4 26 14 14 16 -4C17 -14 16 -23 14 -30Z',YEL2)+S('M-1 -30L1 -37','#8f6038',4.500)+P('M1 -33C-5 -43 -17 -44 -24 -37C-18 -30 -7 -28 1 -33Z',GRN)
    flower=''.join(E(0,-9,6,8,YEL).replace('/>',f' transform="rotate({a})"/>') for a in range(0,360,72))+C(0,0,5.500,'#ffffff')
    return c(-15,44,72,'#e9836b','#cf6650',T('translate(-11 -22) scale(1.050)',flower))+c(15,116,72,BLU,BLU2,T('translate(8 -25) scale(.450)',duck(False,lo)))+c(0,80,92,V('w'),V('w2'),T('translate(1.500 2) rotate(-14) scale(.960)',m)),'blue'
def duration_set(lo=False):
    "an hourglass between a small sprout and a tall sunflower: how long something lasts"
    W,W1='#b5753a','#94643d'
    o=floor(128)+E(80,145,66,5,V('sh'))
    pot=lambda x,y,k:T(f'translate({x} {y}) scale({k})',P('M-13 0H13L10 20C9.700 22 8.500 23 7 23H-7C-8.500 23 -9.700 22 -10 20Z','#d9705c')+P('M5 0H13L10 20C9.700 22 8.500 23 7 23H1C4 18 5 10 5 0Z','#b9543f')+R(-15,-3,30,7,'#e9836b',3))
    leaf='M0 0C-2 -11 -10 -15 -18 -14C-17 -5 -9 1 0 0Z'
    sprout=S('M25 122V106',GRN,5)+T('translate(25 109)',P(leaf,GRN3),P(leaf,GRN,' transform="scale(-1 1)"'))+pot(25,121,.950)
    o+=sprout if not lo else T('translate(-.750 -28.400) scale(1.150 1.200)',sprout)
    o+=S('M129 122V60',GRN,5.500 if not lo else 8)+T('translate(129 102) scale(%s)'%(.8 if not lo else .95),P(leaf,GRN3),P(leaf,GRN,' transform="translate(0 -9) scale(-1 1)"'))+pot(129,121,.950)
    n=10 if not lo else 8
    o+=T('translate(129 43) scale(.850)',*(E(0,-13,5 if not lo else 6,7,YEL if i%2 else YEL2,0).replace('/>',f' transform="rotate({360/n*i:g})"/>') for i in range(n)),C(0,0,9.500,'#6b4a3e'))
    g=P('M59 34H101C102 58 95 69 85.500 77C83 79.500 83 82.500 85.500 85C95 93 102 104 101 128H59C58 104 65 93 74.500 85C77 82.500 77 79.500 74.500 77C65 69 58 58 59 34Z','#a9d3e0')
    g+=P('M61.500 54H98.500C96 64 89 70 82 76.500H78C71 70 64 64 61.500 54Z',YEL)+R(78,74,4,42,YEL)+P('M61 128C62 114 72 106 80 103C88 106 98 114 99 128Z',YEL)+P('M84 105C91 108.500 98 116 99 128H88C89 119 88 111 84 105ZM91 54H98.500C96 64 89 70 82 76.500C87 69 90 62 91 54Z',YEL2)
    g+=S('M66 41C66 45 66.500 48 67 50','#ffffff',4)
    g+=R(52,30,6,102,W,2)+R(102,30,6,102,W1,2)
    for y in(20,128):g+=R(47,y,66,14,W,5)+P(f'M98 {y}H108C111 {y} 113 {y+2} 113 {y+5}V{y+9}C113 {y+12} 111 {y+14} 108 {y+14}H98Z',W1)
    return o+T('translate(10.800 -5.700) scale(.840 1.040)',g),'blue'
def more_verbs_set(lo=False):
    "an octopus does four things at once: it calls, sends a letter, looks for something and plays ball"
    F,F1,F2,e='#e9836b','#cf654e','#f4ab95','#33201c'
    w=12
    o=S('M66 108C62 124 58 134 46 141M94 108C98 124 102 134 114 141',F1,w)+S('M75 110C74 124 74 134 68 143',F,w)+S('M86 110C87 124 87 134 93 143',F1,w)
    o+=S('M54 88C38 92 28 84 27 68M58 100C48 112 40 114 30 112',F,w)+S('M106 88C122 92 132 84 133 68M102 100C112 112 120 114 130 112',F1,w)
    o+=P('M80 30C104 30 116 46 115 64C114 78 108 84 106 94C104 108 96 114 80 114S56 108 54 94C52 84 46 78 45 64C44 46 56 30 80 30Z',F)+P('M92 32C108 37 116 49 115 64C114 78 108 84 106 94C104 108 96 114 80 114C96 104 96 92 99 78C103 60 102 44 92 32Z',F1)
    if not lo:o+=E(63,46,5,7,F2,30)+E(72,39,3,3.500,F2)
    for x in(68,92):o+=C(x,74,9,'#ffffff')+C(x,75,5.500 if not lo else 6,e)+('' if lo else C(x+1.800,73,1.800,'#ffffff'))
    o+=S('M73 92C76 96.500 84 96.500 87 92',e,3 if not lo else 4)
    # a magnifier, a phone, a letter and a ball
    lens=S('M0 14V33','#94643d',7)+C(0,0,16,BLU2)+C(0,0,11,'#c4e0ea')+S('M-5 -2C-4 -5 -2 -6 1 -6','#ffffff',3)
    phone=R(-12,-21,24,42,V('k'),5)+R(-8.500,-16,17,29,'#a9d3e0',2)+P('M-5 -8C-5 -10 -2 -11 -1 -9L1 -5L-1 -3C0 0 2 2 4 3L6 1L9 3C10 5 8 8 6 8C0 7 -5 0 -5 -8Z','#ffffff',' transform="translate(-1.500 0)"')
    mail=R(-20,-14,40,28,'#ffffff',4)+P('M-20 9L-5 -1H5L20 9V10C20 12.500 18 14 16 14H-16C-18 14 -20 12.500 -20 10Z','#a9b9d0')+S('M-17 -10L0 3L17 -10',BLU,3.600)
    ball=C(0,0,16,YEL)+P('M6 -14.800C12 -12 16 -6 16 0C16 9 9 16 0 16C8 10 11 -4 6 -14.800Z',YEL2)+P('M-15.500 -4C-6 -9 6 -9 15.500 -4C16.300 -1 16.300 1 15.500 4C6 -1 -6 -1 -15.500 4C-16.300 1 -16.300 -1 -15.500 -4Z',BLU)
    return o+T('translate(29 30)',lens)+T('translate(131 41) rotate(8)',phone)+T('translate(32 111) rotate(-8) scale(1.060)',mail)+T('translate(131 109)',ball)+S('M27 76C21 69 25 62 36 64',F,8.500)+S('M133 72C139 62 133 55 122 57',F1,8.500),'leaf'
def opposites_set(lo=False):
    "a big lion roars and a tiny mouse keeps quiet, each on its own side"
    F,F1,F2,M,M1,e='#e6ac63','#cc8c46','#f8e6c8','#b3693a','#9c5d3a','#33201c'
    o=P('M110 0H160V160H94Z',V('blue2'))
    tuft=lambda turns,c:S(''.join(f'M{38*math.sin(math.radians(a)):.1f} {-38*math.cos(math.radians(a)):.1f}h.01' for a in turns),c,26)
    l=T('translate(0 -1)',tuft(range(180,361,30),M),tuft(range(30,151,30),M1),C(0,0,38,M),P('M8 -37.200C26 -33 38 -18 38 0C38 14 31 26 20 32.500C26 23 29 12 29 0C29 -17 21 -31 8 -37.200Z',M1))
    h=C(-24,-24,9,F)+C(24,-24,9,F1)+C(-24,-24,4.500,'#d9705c')+C(24,-24,4.500,'#d9705c')
    h+=P('M-30 -2C-30 -20 -18 -28 0 -28S30 -20 30 -2C30 20 18 32 0 32S-30 20 -30 -2Z',F)+P('M14 -26C25 -21 30 -13 30 -2C30 20 18 32 0 32C16 24 22 12 22 -2C22 -12 19 -20 14 -26Z',F1)
    h+=E(-7,3,9,7,F2)+E(7,3,9,7,F2)+P('M-14 7H14C16 20 10 28 0 28S-16 20 -14 7Z','#7a2b2a')+P('M-9 23C-6 17 6 17 9 23C6 26.500 3 28 0 28S-6 26.500 -9 23Z','#f58a70')+P('M-11 7H-5L-8 14ZM5 7H11L8 14Z','#ffffff')
    h+=P('M-7 -5H7C8 -1 3 3 0 3S-8 -1 -7 -5Z','#6b3a34')+C(-13,-10,4.200 if not lo else 5,e)+C(13,-10,4.200 if not lo else 5,e)+('' if lo else C(-11.600,-11.600,1.400,'#ffffff')+C(14.400,-11.600,1.400,'#ffffff'))
    o+=E(54,143,44,4.500,V('sh'))+E(128,143,21,3.500,V('sh'))
    # the lion sits: haunches, chest, two front legs with paws
    o+=E(54,128,39,14.500,F1)+P('M30 138C28 112 36 92 54 92S80 112 78 138Z',F)+P('M64 94C75 102 79 120 78 138H67C70 120 70 106 64 94Z',F1)+P('M38 96H70C70 112 62 122 54 126C46 122 38 112 38 96Z',M)
    o+=R(33,112,15,28,F,6)+R(60,112,15,28,F1,6)+R(28,131,22,12,F2,6)+R(58,131,22,12,F2,6)+('' if lo else S('M36 138V141M42 138V141M66 138V141M72 138V141',F1,2.200))
    o+=T('translate(54 62) scale(.900)',l,h)
    g,g1,g2='#93a2b8','#76869f','#e8aca0'
    q=S('M12 22C20 24 21 14 18 10',g2,4)+P('M0 -4C12 -4 17 8 17 18C17 25 13 27 8 27H-8C-13 27 -17 25 -17 18C-17 8 -12 -4 0 -4Z',g)+P('M8 -1C14 3 17 11 17 18C17 25 13 27 8 27H3C10 20 11 9 8 -1Z',g1)+E(-1,18,8,8.500,'#d3dbe6')
    q+=C(-14,-19,10,g)+C(14,-19,10,g1)+C(-14,-19,6,g2)+C(14,-19,6,g2)+E(0,-6,14.500,12.500,g)+C(-5.500,-8,2.400 if not lo else 3,e)+C(5.500,-8,2.400 if not lo else 3,e)+E(0,-1,3,2.400,'#d9705c')
    return o+T('translate(128 115) scale(1.020)',q),'rose'
def cooking_set(lo=False):
    "a wok over a flame tosses a mushroom, a chilli and a piece of tofu"
    o=floor(136)
    fl=lambda x,y,k:T(f'translate({x} {y}) scale({k})',P('M0 0C-12 0 -15 -9 -11 -17C-9 -21 -5 -23 -4 -31C5 -27 13 -18 12 -9C11 -3 7 0 0 0Z',RED)+P('M0 0C-6 0 -8 -5 -6 -9C-4 -12 -1 -13 0 -17C5 -13 7 -9 6 -5C5 -2 3 0 0 0Z',YEL))
    o+=fl(44,146,.950)+fl(70,148,1.150)+fl(97,146,.950)+R(28,143,84,8,V('b2'),4)
    o+=S('M116 95L146 83','#94643d',10)+S('M110 97L121 93',V('b2'),8)
    # half a lime, a garlic bulb and a leaf in the wok
    k=E(72,86,46,8,GRN2)+T('translate(101 78) rotate(24)',P('M0 17C-15 8 -14 -12 1 -21C15 -11 15 8 0 17Z',GRN)+P('M1 -21C15 -11 15 8 0 17Z',GRN2)+S('M.5 -12V12',GRN3,2.600))
    k+=T('translate(43 77)',C(0,0,17,GRN)+C(0,0,14.200,'#eef5cd')+''.join(P('M0 -2C-5.500 -5.500 -6 -11 -3 -12.500C-1 -13.200 1 -13.200 3 -12.500C6 -11 5.500 -5.500 0 -2Z',GRN3,f' transform="rotate({a})"') for a in((-90,-30,30,90) if not lo else (-72,0,72))))
    k+=T('translate(73 76)',P('M-2.500 -19C-2.500 -22.700 3 -22.700 3 -19C3 -13 5 -10 10 -7C17 -2 18 6 14 14H-14C-18 6 -17 -2 -10 -7C-5 -10 -3 -13 -2.500 -19Z','#fbf1e2')+P('M3 -19C3 -13 5 -10 10 -7C17 -2 18 6 14 14H6C11 4 8 -4 3 -9C1 -12 1 -16 1 -21.600C2.300 -21.200 3 -20.300 3 -19Z','#d6bda0')+('' if lo else S('M-3 -8C-8 -2 -9 6 -7 12M1 -7C2 0 2 6 1 12','#d6bda0',1.800)))
    k+=P('M18 86H122C120 108 100 123 70 123S20 108 18 86Z',V('k2'))+P('M100 86H122C120 108 100 123 70 123C90 116 99 103 100 86Z',V('k'))+R(14,82,112,9,V('b2'),4.500)+('' if lo else S('M32 97C35 104 40 109 47 112.500',V('rim'),4.500))
    o+=T('translate(0 7)',k)
    mush=P('M-7 0H7C6 8 8 13 9 17C9 21 -9 21 -9 17C-8 13 -6 8 -7 0Z','#f8e6c8')+P('M2 0H7C6 8 8 13 9 17C9 19.500 5 20.500 1 20C4 13 3 7 2 0Z','#e0c39a')+P('M-22 2C-22 -12 -12 -20 0 -20S22 -12 22 2C22 6 -22 6 -22 2Z','#b9783c')+P('M9 -18C17 -14 22 -7 22 2C22 4 16 5 8 5C14 -2 14 -10 9 -18Z','#94643d')+E(-9,-9,4.500,3.200,'#e0a15e',-30)
    ch=P('M-16 -8C-12 -14 -3 -13 4 -7C11 -1 18 1 26 -3C24 9 10 14 -2 9C-12 5 -19 -1 -16 -8Z',RED)+P('M26 -3C24 9 10 14 -2 9C-6 7.500 -10 5 -12.500 2C2 9 16 6 26 -3Z',RED2)+S('M-15 -8C-19 -9 -22 -13 -22 -17',GRN,5)
    tofu=P('M0 -15L17 -7L0 1L-17 -7Z','#fff8e6')+P('M-17 -7L0 1V19L-17 10Z','#f3dfba')+P('M17 -7L0 1V19L17 10Z','#c49f6c')
    return o+T('translate(76 32)',mush)+T('translate(124 46) rotate(-24) scale(.880)',ch)+T('translate(34 40) rotate(-10)',tofu),'lilac'
TOPICS={'weather':weather,'about-me':about_me,'special-days':special_days,'sea':sea,'transport':transport,'hotel':hotel,'free-time':free_time,'visiting':visiting,'errands':errands,'opinions':opinions,'greetings':greetings,'getting-around':getting_around,'shopping':shopping,'first-days':first_days,'introducing-yourself':introducing,'street-food':street_food,'out-and-about':out_and_about,'home':home,'muay-thai':muay_thai,'reactions':reactions,'fruit':fruit_topic,'colours-clothes':clothes,'plans':plans,'health':health}
WORD_SETS={'fruits':fruit_set,'numbers':numbers_set,'building-numbers':building_set,'countries':countries_set,'family':family_set,'foods':foods_set,'coffee':coffee_set,'drinks':drinks_set,'colours':colours_set,'times':times_set,'days':days_set,'question-words':question_set,'joining-words':joining_set,'useful-verbs':useful_set,'everyday-actions':actions_set,'speaking-and-thinking':speaking_set,'counting-words':counting_set,'transport-words':tuk_set,'places-in-town':places_set,'where-things-are':where_set,'toiletries':toiletries_set,'size-weight-age-speed':size_set,'good-bad-easy-difficult':good_bad_set,'in-your-room':room_set,'when-and-how-often':when_set,'feelings':feelings_set,'free-time-activities':activities_set,'i-you-we':pronouns_set,'people':people_set,'animals':animals_set,'weather-and-nature':weather_set,'clothes':clothes_set,'head-and-face':head_set,'arms-legs-back':body_set,'tastes':tastes_set,'thai-dishes':dishes_set,'on-the-table':table_set,'months':months_set,'jobs':jobs_set,'minutes-hours-years':duration_set,'more-everyday-verbs':more_verbs_set,'opposites':opposites_set,'fried-grilled-boiled':cooking_set}
WAYS_IN={'prices-by-ear':prices_by_ear,'answers-by-ear':answers_by_ear,'words':words_way}
