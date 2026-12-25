"""The pictures. Each takes lo=True for the simple drawing (44 and 56) and returns the inside of a 160 x 160 square."""
import math
from parts import *
RED,RED2,RED3='#e2583e','#b83f2c','#f58a70'
YEL,YEL2,YEL3='#ffd83d','#e0c42c','#fff0a3'
HAIR=V('hr')
BLU,BLU2,BLU3='#6b8bb5','#506e98','#a9c0dd'
GRN,GRN2,GRN3='#6f8f35','#4f621a','#a6bf5f'
SK,SK1,SK2='#d99b72','#cb8b63','#bd7a54'
TEA='#d9774a'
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
    return one(-57,YEL2,'#b98a35',.84)+one(-38,YEL,YEL2,.98)+one(-14,YEL,YEL2)+one(10,YEL,YEL2,.98)+('' if lo else one(33,YEL,YEL2,.9))+P('M-9 -9C-4 -12 3 -12 7 -9L10 6C4 11 -6 11 -11 6Z',GRN2)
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
def hand(x,y,a,s=1):
    "an open right palm that waves, one outline, thumb toward the head"
    return T(f'translate({x} {y}) rotate({a}) scale({s})',P('M-10 9C-14 2 -14 -4 -15 -10L-19 -24C-20 -29 -14 -31 -12.500 -26L-8.500 -14C-8 -12.500 -7 -13 -7 -14.500L-8 -31C-8 -36 -1.800 -36 -1.500 -31L-.5 -15C-.3 -13.500 .8 -13.500 1 -15L3 -30C3.800 -35 9.500 -34 9 -29L7 -13C7 -11.500 8 -11 8.800 -12.500L13 -23C15 -27.500 20 -25 18.500 -20.500L14 -5C13.500 -2 14 0 16 -2L22 -8C26 -11.500 30 -7.500 27 -4L16 8C11 13 8.500 17 8 24H-7.500C-7.500 17 -8 13 -10 9Z',SK),P('M14 0C9 2 6 6 5.500 12C8.500 9 12 6 14 0Z',SK2),P('M-10 -4C-5 -1 2 -2 7 -6C3 0 -6 1 -10 -4Z',SK1))
def greetings(lo=False):
    "a neighbour of any age waves over a low wall; the bubble says that this is about talking"
    o=R(50,22 if not lo else 28,78,110,V('g2'))
    o+=P('M125 26H146C150.500 26 153 28.500 153 33V46C153 50.500 150.500 53 146 53H133C131 59 126 64 118 67C122 62 123 57 122.500 52.500C120 51.500 118.500 49 118.500 46V33C118.500 28.500 121 26 125 26Z',V('bub'))
    b=P('M46 134C44 128 54 112 75 107H99C123 111 136 122 137 134Z','#94b04c')+P('M104 108.500C124 112 136 122 137 134H120C120 124 114 114 104 108.500Z',GRN)
    b+=P('M30.700 98C31 104 32 111 36 119L45 110C42 105 41.600 101 41.800 96Z',SK)+P('M58 141C44 137 35 128 30.500 118L45 106.500C49 112 57 115.500 66 117Z','#94b04c')+P('M30.500 118L45 106.500L47.300 109.300L33 122Z',GRN)
    b+=P('M78 92H98V107C98 115 78 115 78 107Z',SK2)+P('M74 107.500C78 118 97 118 101 107.500L97 106C94 112.500 82 112.500 79 106Z','#dfe8b8')
    h=P('M61 66C57 44 69 30 88 29C108 28 119 43 115 66C114 76 113 83 109 88L103 80H73L67 88C63 82 61.500 75 61 66Z',HAIR)
    h+=E(65.500,73,3.6,5.600,SK)+E(111,73,3.6,5.600,SK2)
    h+=P('M66 62C65 84 75 98 88.500 98C102 98 112 84 111 62C109 48 68 48 66 62Z',SK)
    h+=P('M102 54C108 65 106 86 92.500 97.700C105 95 111.500 80 111 62C110.500 57 107 54.500 102 54Z',SK1)
    h+=P('M62 72C67 67 70 62 71 56C80 58 92 55 98 48C100 56 106 63 114 70C120 48 109 30 89 29.500C68 29 57 47 62 72Z',HAIR)+('' if lo else S('M72 45C75 40 80 37 86 36.500','#5d4850',3))
    e='#33201c'
    h+=E(79.500,70.500,2.200 if not lo else 3,2.900 if not lo else 3.900,e)+E(97.500,70.500,2.200 if not lo else 3,2.900 if not lo else 3.900,e)
    if not lo:h+=S('M75.500 65C77.500 63.300 80.500 63.300 82.500 64.300M94.500 64.300C96.500 63 99.500 63 101.500 64.500',HAIR,1.7)+S('M88 73L86.500 78C87 79 88.500 79 89.500 78.600',SK2,1.9)+E(73.500,79.500,4,2.700,'#e29272')+E(103,79.500,3.600,2.700,'#d8805f')
    h+=P('M77.500 81.500C84 84.500 92 84 99.500 80.500C99 88 95 92 89 92C83 92 78.500 88 77.500 81.500Z','#7a2b2a')+P('M79 82.200C85 84.800 92 84.300 98.200 81.500C98 85 94.500 87.300 89 87.300C84 87.300 80.500 85.500 79 82.200Z','#ffffff')
    o+=T('translate(8 5) scale(.944)',b+T('rotate(-5 88 98)',h)+hand(32,82,-12,.76 if not lo else .8))
    # a low garden wall with a plant on it
    if lo:o=T('translate(-4 -5.200) scale(1.040)',o)
    o+=R(0,134,160,26,V('wa'))+R(0,128,160,8,V('wa3'))
    if lo:return o+R(52,136,4,24,V('wa2'))+R(112,136,4,24,V('wa2')),'rose'
    o+=''.join(R(x,y,2.4,h,V('wa2')) for x,y,h in((38,136,11),(96,136,11),(66,149,11),(126,149,11)))+R(0,147,160,2.2,V('wa2'))
    leaf=lambda x,y,r,c:P('M0 0C-5 -3 -6 -10 0 -16C6 -10 5 -3 0 0Z',c,f' transform="translate({x} {y}) rotate({r})"')
    chili=lambda x,y,r:P('M-2.200 0H2.200C3 5 2 9.500 -.5 12.500C-2.500 9 -3 4 -2.200 0Z',RED,f' transform="translate({x} {y}) rotate({r})"')+R(x-2.200,y-2,4.4,2.6,GRN2,1)
    o+=P('M134.500 112L135 84H137L137.500 112Z',GRN2)+leaf(136,88,0,'#94b04c')+leaf(136,92,-48,GRN)+leaf(136,92,50,GRN)+leaf(135,103,-78,GRN2)+leaf(137,103,78,GRN2)+leaf(136,99,-24,'#94b04c')+leaf(136,99,28,GRN)+chili(126,97,10)+chili(146,91,-12)+chili(141,87,172)
    o+=P('M125 111H147L144 129H128Z','#c4694a')+P('M139 111H147L144 129H138Z','#a5523a')+R(123,107.500,26,5.5,'#d9805f',2)
    return o,'rose'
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
# By the id of the Topic or the Word Set.
TOPICS={'greetings':greetings,'getting-around':getting_around,'shopping':shopping,'first-days':first_days,'introducing-yourself':introducing}
WORD_SETS={'fruits':fruit_set}
