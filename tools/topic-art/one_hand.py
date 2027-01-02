"""Pictures in the hand of the moving pictures: one thing happens before one plain wall and one strip of ground."""
import pathlib,re
from cast import *
from parts import *
WOOD,WOOD2='#c9814a','#a5652f'
NAVY2='#506e98'
CREAM='#fdf0d8'
PINK,PINK2='#f29aae','#dc7c93'
YEL,YEL2='#ffd83d','#e0c42c'
COAT,COAT2='#f0b368','#d9924a'
at=lambda x,y,k,*d,turn=0:T(f'translate({x} {y})'+(f' rotate({turn})' if turn else '')+f' scale({k})',*d)
ground=lambda y,*shadows:R(0,y,160,160-y,V('g2'))+''.join(E(x,at_y,a,4,V('sh')) for x,at_y,a in shadows)
def about_me(lo=False):
    "the cat takes a picture of itself, and it has the same face there. Never a framed portrait before a chest: so one carries the dead in Thailand"
    o=ground(126,(62,146,46))
    o+=P('M22 146C22 104 36 92 60 92S98 104 98 146Z',COAT)+P('M44 146C44 116 50 106 60 106S76 116 76 146Z',CREAM)
    o+=S('M84 112Q104 124 116 104',COAT2,13)
    o+=at(60,64,1.95,CAT_FACE)
    o+=at(125,70,1,R(-24,-40,48,84,V('k'),8)+R(-19,-34,38,68,'#a9c0dd',3)+R(-19,16,38,18,'#86a0c6',3)+at(0,4,.82,CAT_FACE)+C(0,26,4,'#ffffff'),turn=8)
    return o+E(108,104,10,8,COAT),'lilac'
def badge(mark):
    "a name badge without a name, 40 wide, hung from the middle of its top"
    return R(-20,0,40,48,V('w'),5)+P('M-15 0H15Q20 0 20 5V12H-20V5Q-20 0 -15 0Z',NAVY2)+mark
ANT_COLOUR,ANT_COLOUR2='#9a5648','#b56e5c'
def introducing(lo=False):
    "the cat and an ant meet, and both wear a name badge of the same size"
    o=ground(118,(40,144,28),(114,144,40))+at(40,144,1.6,CAT)
    face=C(0,30,9.500,COAT)+P('M-9 28L-9 17L-2 21ZM9 28L9 17L2 21Z',COAT2)
    o+=S('M31 91L40 100L49 91',V('k2'),3)+at(40,99,.78,badge(face))
    ant=S('M-14 0L-27 22M-3 2L-10 23M4 2L7 23M14 0L25 22' if lo else 'M-14 0L-28 22M-8 1L-18 23M-3 2L-8 23M3 2L4 23M9 2L15 23M14 0L26 22',ANT_COLOUR,5 if lo else 3.400)+E(20,-5,17,13,ANT_COLOUR)+E(0,-3,12,8.500,ANT_COLOUR2)+C(-22,-10,12.500,ANT_COLOUR)
    ant+=S('M-27 -20Q-30 -32 -40 -31M-20 -22Q-20 -35 -29 -39',ANT_COLOUR,3)+C(-26,-12,4,'#ffffff')+C(-27,-11.500,2.200,'#33201c')
    ant_face=C(0,32,9.500,ANT_COLOUR)+S('M-4 24L-9 17M4 24L9 17',ANT_COLOUR,2.800)+('' if lo else C(-3.500,31,2.200,'#ffffff')+C(3.500,31,2.200,'#ffffff'))
    o+=at(117,120,1,ant)+at(127,64,.98,badge(ant_face),turn=8)
    return o,'lilac'
def street_food(lo=False):
    "a steel cart under its umbrella, with a full wok that steams"
    o=ground(122,(80,147,60))
    o+=at(80,82,1.28,UMBRELLA)+at(42,100,1.2,CABINET)+at(88,100,1.55,WOK)+at(126,100,1.1,BOWL.replace(PINK,'#5b9bd0'))+at(80,98,1.15,CART)
    return o+S('M110 74Q106 69 110 64T110 55M121 78Q117 73 121 68T121 59','#ffffff',3),'rose'
def foods_set(lo=False):
    "a fish much too long for the small bowl of rice that it lies on, and a fried egg on top"
    o=ground(112,(80,144,38))
    o+=P('M40 98C40 66 120 66 120 98Z',V('w'))+P('M96 80C112 82 120 88 120 98H102C104 90 102 84 96 80Z',V('w2'))
    o+=P('M36 96H124C122 122 106 138 94 138V144H66V138C54 138 38 122 36 96Z','#5b9bd0')+P('M104 96H124C122 122 106 138 94 138V144H84V138C98 130 104 114 104 96Z','#3f7fb8')
    f=P('M10 62C30 36 92 36 122 58L150 40C148 54 148 66 152 80L122 68C92 90 30 86 10 62Z','#d98a4a')+P('M26 74C56 78 92 74 122 58L150 40C148 54 148 66 152 80L122 68C92 90 46 88 26 74Z','#b56c34')+S('M42 48C50 56 50 68 42 77','#a5652f',3.500)+S('M58 74L66 60M76 76L84 60M96 73L103 60','#8c5a4e',4.500)+C(28,58,4,'#33201c')+C(29.200,56.800,1.300,'#ffffff')
    o+=at(4.500,4,.94,f)
    o+=P('M52 42C50 30 66 28 76 29C88 24 108 32 102 43C98 54 86 48 78 52C68 56 56 52 52 42Z',V('w'))+E(78,38,11,8,YEL)
    return o,'rose'
def getting_around(lo=False):
    "the tortoise rides a motorbike, and for once it is fast"
    o=ground(124,(80,140,60))
    o+=at(80,140,1.15,MOTORBIKE)+at(50,92,1.3,SHELL)+at(84,52,1,RIDER_HEAD)+S('M72 84L101 72','#b0a862',9)
    return o,'blue'
def worn_glove():
    "a boxing glove on a raised paw, 32 wide. Gloves never hang: in Thai that says that somebody stops boxing"
    return P('M-11 8C-20 -6 -18 -25 -2 -25C14 -25 19 -9 11 8Z','#e2583e')+P('M5 -24.500C16 -21 17 -8 11 8H2C8 -2 9 -15 5 -24.500Z','#b83f2c')+P('M9 -4C18 -3 19 -15 11 -15C6 -15 4 -6 9 -4Z','#e2583e')+R(-11,4,22,9,'#b83f2c',4)
def muay_thai(lo=False):
    "the cat stands in the ring with its gloves on, and they are almost as large as its head"
    o=ground(126,(80,144,34))+R(0,50,160,4,V('w'))+R(0,86,160,4,'#e2583e')
    o+=S('M66 101L40 110L29 88M94 101L120 110L131 88',COAT2,13)+S('M49 100L53 113M111 100L107 113',YEL,4)
    body=CAT[CAT.index('/>')+2:]
    for arm in re.findall(r'<g transform="translate\(-?10 -30\)">.*?</g>',body):body=body.replace(arm,'')
    o+=at(80,143,1.9,body,P('M-13 -18H13L12 -6H2L0 -11L-2 -6H-12Z','#2f9a78'),R(-13,-20,26,4,YEL,2))
    return o+at(27,84,1.1,worn_glove(),turn=-6)+T('translate(133 84) scale(-1.1 1.1) rotate(-6)',worn_glove()),'rose'
def where_set(lo=False):
    "the cat sits in a box that is just large enough"
    o=ground(124,(80,142,52))
    o+=P('M34 94L14 78L32 70L52 90Z','#e0b47c')+P('M126 94L146 78L128 70L108 90Z','#c99a60')+P('M34 92H126L122 100H38Z','#8c5a4e')+at(80,70,1.85,CAT_FACE)
    o+=P('M36 96H124V136Q124 142 118 142H42Q36 142 36 136Z','#d3a368')+P('M108 96H124V136Q124 142 118 142H108Z','#b98548')+P('M36 96H124L130 115H30Z','#e8c08c')+P('M36 115H124V119H36Z','#a87840')
    return o+E(56,97,12,8,COAT)+E(104,97,12,8,COAT),'leaf'
def transport(lo=False):
    "the bus of My days rides on a boat"
    RED,RED2,GREEN='#e2583e','#b83f2c','#2f9a78'
    o=R(0,122,160,38,'#6fb7c4')+R(0,122,160,5,'#a5d6dc')
    w=lambda x:C(x,53,6.500,V('k'))+C(x,53,3.600,'#c3cfe0')+C(x,53,1.200,V('k'))
    pane='#a9d3e0'
    bus=P('M3 19Q4 12 11 12H63Q69 12 69 18V48Q69 53 64 53H3Z',RED)+P('M4 18H69V38H3Z',CREAM)+P('M3 48H69Q69 53 64 53H3Z',RED2)+R(66,42,3,5,'#ffb3a0',1)+R(64,49.500,7,3,'#93a2b8',1.500)+R(3,38,66,2.500,GREEN)+P('M6.500 21H14V36H5Z',pane)+R(17.500,21,9,15,pane,1.500)+R(56.500,21,9,15,pane,1.500)+R(29.500,16.500,24,21.500,pane,2)
    bus+=at(41.500,29,.47,CAT_FACE)+R(28.500,37,26,2.500,'#c3cfe0',1.200)+C(6.500,45,2,YEL)+w(18)+w(54)
    o+=at(20,10,1.68,bus)
    o+=P('M6 96Q8 92 13 94L26 108H152Q156 108 154 112L143 142Q141 147 135 147H36Q29 147 26 141Z','#3f7fb8')+P('M6 96Q8 92 13 94L26 108H152Q156 108 154 112L152 117H22Q16 117 13 110Z',CREAM)
    o+=C(50,131,9,V('w'))+S('M43.600 124.600L46.800 127.800M56.400 137.400L53.200 134.200M56.400 124.600L53.200 127.800M43.600 137.400L46.800 134.200','#e2583e',4.500)+C(50,131,4.200,'#3f7fb8')
    return o+S('M8 152Q16 147 24 152T40 152M112 153Q120 148 128 153T144 153','#a5d6dc',3.500),'blue'
def camera():
    "a camera, 40 wide, hung from the middle of its top"
    return R(-20,0,40,28,NAVY2,5)+R(-9,-5,18,8,NAVY2,3)+R(-20,8,40,12,'#e9836b')+C(0,14,10.500,'#e4ebf5')+C(0,14,7.500,'#263b55')+C(-2,12,2.200,'#ffffff')+R(10,2.500,6,3.500,YEL,1)
def out_and_about(lo=False):
    "a day out: the dachshund has a camera round its neck, and its coffee stands on its long back"
    o=ground(128,(72,148,58))
    o+=at(-58,147,1.32,DACHSHUND)+at(46,104,1.45,ICED_COFFEE.replace('#c3cfe0','#93a2b8'))
    o+=S('M81 103Q88 111 97 110M82 105L87 117M97 110L107 117','#263b55',3.200)+at(97,115,.74,camera())
    return o,'leaf'
DISHES=pathlib.Path(__file__).resolve().parents[2]/'apps/web/src/features/food/pictures'
PLATE={'rim':'w','plate':'b3','bowl':'b','spoon':'b'}
def dish(name):
    "a dish of the Food page as it is drawn for a small place, 200 wide"
    s=re.search(r'<symbol id="small"[^>]*>(.*?)</symbol>',(DISHES/f'{name}.svg').read_text(),re.S)[1]
    return re.sub(r'var\(--dish-(\w+)\)',lambda m:V(PLATE[m[1]]),s)
def dishes_set(lo=False):
    "a bowl of green curry, the same as on the Food page"
    return ground(118,(80,146,40))+at(8,8,.72,dish('green-curry')),'rose'
