"""More dishes for the Food list, built from the parts in food.py. Each takes the palette and lo, the simpler drawing for sizes under 76px.
These have no choices, tips or traits yet: dish_art shows them only as the app orders them, and never with an allergy card or a diet."""
import math,random,re
import food
from food import C,E,P,S,G,T,f1,wob,spread,plate,bowl,rice,swirl,across,slab,slices,spoon,wholeleg,lime,oil,coriander,baton,crispy,bunch
def pal2(p):
    return {**p,'gls':'#8fa3c0' if p['bg']!='#060607' else '#b9b9c6','gap':'#c9d5e6' if p['bg']!='#060607' else '#bdbdc9','mas':'#a05432','mas2':'#cf8a5c','oni':'#fbeedd','oni2':'#d3a988','legm':'#dd9a66','mas3':'#913b22','pot':'#efc76c','pot2':'#c08a3c','pot3':'#fae3a4','oilr':'#f3e4bd','oilr2':'#c9a96c','oilr3':'#fbf1d6','hen':'#fffaf2','hen2':'#cda27c','hskin':'#edcb90','hskin2':'#f1dcc2','sauce2':'#6b3a2e',
     'fr':'#f6dda9','fr2':'#cf9f5e','fr3':'#fff3d6','fr4':'#eac68b','bits':'#b4694c','bits2':'#7f3f34','kha':'#9c4a30','kha2':'#5e241c','kha3':'#cf7e58','ksau':'#d9ab7c','kskin':'#7b3026','khaf':'#eab796','yr':'#efcd3b','yr2':'#b98a06','yr4':'#cead12','yr3':'#ffe48c',
     'bir':'#d58933','bir2':'#9b5020','bir3':'#f7be6e','shal':'#a8562c','shal2':'#d38a4c','mint':'#86a544','mint2':'#b3c878','jok':'#fbf7ef','jok2':'#e9dcc4','jok3':'#dccfb5','mpork':'#c98f78','mpork2':'#8d5a49','mpork3':'#e3baa6','mpork4':'#ad725c','gin':'#f3e3a0','gin2':'#c7ad5a',
     'ping':'#c4653c','ping2':'#6e2820','ping3':'#efb079','tynd':'#b98f78','tyb':'#d8582c','tyb2':'#ee8a55','tea':'#cb6530','tea2':'#e39159','tea3':'#fbd5b0',
     'shi':'#f7dbe3','mnt':'#7fae3c','mnt2':'#4d7420','mnt3':'#cfe39a','lar':'#d3a588','lar2':'#8f5a48','lar3':'#e2bfa2','lar4':'#c08d70','cab':'#edf3cf','cab2':'#a9be6a','cab3':'#c3d392','let':'#c4d87e','ntm':'#c68a69','ntm2':'#6b352a','ntm3':'#f0ccb0','ntm4':'#8f5240',
     'grv':'#b87f4c','grv3':'#e3b27a','rn':'#f7e6c6','rn2':'#8a5446','rn3':'#ffffff','rn4':'#eed6ae','pbs':'#7c9f36','pbs2':'#95b54a','pbl':'#56782a','pbd':'#34501a','pbh':'#c4da86','gar2':'#c9a660','gar3':'#f7e9c0','skr':'#bf5c36','skr2':'#8f3b26','trp':'#f0c56c','ging':'#fbf3d2','cab4':'#f7f9e6','rnb':'#cf9a62','ntm5':'#d8a180','rpk':'#b9785f','pbs3':'#b3cc6c','bel':'#a8674c','bel2':'#5a2a24','bel3':'#cf9478'}
def cucumber(L,p,lo,s=1):
    return G('Cucumber',*(T(x,y,a,E(0,0,14,13,p['cuke2'])+E(0,0,11.600,10.600,p['cuke3'])+('' if lo else ''.join(E(5*math.cos(t),4.700*math.sin(t),1.300,2.100,p['cuke'],math.degrees(t)+90) for t in(0,1.26,2.51,3.77,5.03))),s) for x,y,a in L))
def cup(x,y,r,c,p,c2='gloss'):return G('Sauce',C(x,y+1,r,p['plate2']),C(x,y,r*.88,p['white']),C(x,y+.6,r*.72,p[c]),S(f'M{f1(x-r*.4)} {f1(y-r*.2)}Q{f1(x-r*.25)} {f1(y-r*.45)} {f1(x+r*.05)} {f1(y-r*.45)}',p[c2],2.600))
def grains(L,c,w,seed,l=3.4):
    "rice grains of one colour in one path"
    R=random.Random(seed);d=''
    for x,y in L:a=R.uniform(0,3.14);u,v=l*math.cos(a),l*math.sin(a);d+=f'M{f1(x-u)} {f1(y-v)}L{f1(x+u)} {f1(y+v)}'
    return S(d,c,w)
def loose(p,lo,cx,cy,rx,ry,base,tones,seed=5):
    "a heap of cooked rice with a bumpy edge: every grain shows, also at the small size. One path per tone"
    R=random.Random(seed);n=36 if not lo else 19;L=[(cx+rx*.93*math.cos(6.283*k/n)*R.uniform(.95,1.03),cy+ry*.93*math.sin(6.283*k/n)*R.uniform(.95,1.03)) for k in range(n)]+spread(seed+2,cx,cy,rx*.84,ry*.84,7.600 if not lo else 12.500,170 if not lo else 60)
    return G('Rice',P(wob(cx,cy+1.500,rx,ry,seed,20,.03,.03),p[base]),*(grains(L[k::len(tones)],p[c],6 if not lo else 9.500,seed+k,2.300 if not lo else 3.600) for k,c in enumerate(tones)))
def massaman(p,lo):
    "chicken leg and big pieces of potato in a mild red-brown curry, peanuts on top"
    def pot(x,y,a,k,i):return T(x,y,a,P(wob(1,4,19,16,i+2,7,.09),p['pot2'])+P(wob(0,0,19,15.500,i+2,7,.09),p['pot'])+S('M-9 -5Q-2 -9 6 -7',p['pot3'],3.4),k)
    ol=oil([(40,112,4.500),(52,144,3),(122,166,4),(160,112,4),(150,66,3),(64,60,3.500)] if not lo else [(46,128,7),(154,128,6)],p,'mas2')
    po=G('Potato',*(pot(x,y,a,k,i) for i,(x,y,a,k) in enumerate([(66,74,-14,1.1),(52,116,20,1.05),(92,144,-24,1.15),(140,140,12,1)] if not lo else [(58,88,-14,1.4),(94,140,16,1.45)])))
    leg=G('Chicken',wholeleg(118,96,-20,{**p,'leg':p['legm'],'leg2':p['mas3'],'leg3':p['pot3']},lo,1.05 if not lo else 1.14))
    on=G('Onion',*(T(x,y,a,S('M-13 4Q0 -9 13 4',p['oni2'],6)+S('M-13 3Q0 -10 13 3',p['oni'],3.600)) for x,y,a in((100,58,-10),(118,138,160),(76,108,60)))) if not lo else ''
    nt=G('Peanuts',*(T(x,y,a,E(0,0,8.500,6,p['nut2'])+E(-.6,-.9,7.400,4.800,p['nut'])+S('M-4 -2Q-1 -4 2 -3.500',p['seed'],1.600),1 if not lo else 1.45) for x,y,a in((86,120,20),(114,124,-30),(60,142,50),(44,94,10),(118,156,-20))[:5 if not lo else 2]))
    return bowl(p,'mas','mas2',ol+on+po+leg+nt,'',lo)
def mangai(p,lo):
    "poached chicken, sliced, on rice cooked in its broth: white meat with a thin yellow edge of skin; cucumber and a bowl of sauce"
    H=lambda x:34*max(.14,1-((x+6)/66)**2)**.5;X=[-66,-44,-23,-3,17,36,55] if not lo else [-66,-34,-3,27,55];n=len(X)-1;o=''
    for i in range(n-1,-1,-1):
        a,b=X[i],X[i+1];u,v=H(a),H(b);m=(a+b)/2;w=max(u,v)
        d=f'M{f1(a+5)} {f1(-u)}Q{f1(m+5)} {f1(-w-4)} {f1(b+7)} {f1(-v+1)}Q{f1(b+9)} 0 {f1(b-2)} {f1(v)}Q{f1(m-4)} {f1(w+4)} {f1(a-5)} {f1(u-1)}Q{f1(a-(10 if i==0 else 2))} 0 {f1(a+5)} {f1(-u)}Z'
        o+=T(2.200 if not lo else 3,4,0,P(d,p['hen2']))+P(d,p['hen'])+S(f'M{f1(a+5)} {f1(-u+5)}Q{f1(m+5)} {f1(-w+2)} {f1(b+3)} {f1(-v+5)}',p['hskin'],9.500 if not lo else 13)
        o+=S(f'M{f1(m+2)} {f1(-w*.35)}Q{f1(m+5)} 0 {f1(m-1)} {f1(w*.5)}',p['hskin2'],3 if not lo else 5)
    return plate(p)+loose(p,lo,97,102,67,56,'oilr2',('oilr','oilr3','oilr'),6)+G('Chicken',T(91,76,-14,o,.95))+cucumber([(52,146,0),(74,158,20),(98,161,-10)] if not lo else [(58,150,0),(88,160,10)],p,lo,1.05 if not lo else 1.3)+cup(145,142,28 if not lo else 31,'sauce2',p)+('' if lo else ''.join(C(x,y,2.100,p[c]) for x,y,c in((139,148,'gin'),(149,151,'chili'),(152,142,'gin'),(144,154,'gin'),(155,148,'chili'))))+coriander([(86,70,0),(96,76,40),(77,78,-30)] if not lo else [(88,74,0)],p,lo)
def friedrice(p,lo):
    "fried rice with pork and egg, loose grains all over, cucumber and lime at the side"
    R=random.Random(5)
    def grain(x,y,a,c,k=1):return f'<ellipse cx="{f1(x)}" cy="{f1(y)}" rx="{f1((4.6 if not lo else 7.4)*k)}" ry="{f1((2.8 if not lo else 4.8)*k)}" fill="{p[c]}" transform="rotate({int(a)} {f1(x)} {f1(y)})"/>'
    o=P(wob(98,94,60,50,4,22 if not lo else 16,.06,.06),p['fr2'])
    rim=[(98+62*math.cos(k*6.283/(34 if not lo else 17))*R.uniform(.9,.98),94+52*math.sin(k*6.283/(34 if not lo else 17))*R.uniform(.9,.98)) for k in range(34 if not lo else 17)]
    o+=''.join(grain(x,y,R.uniform(0,180),'fr' if i%2 else 'fr3') for i,(x,y) in enumerate(rim))
    pt=spread(7,98,93,57,47,7.800 if not lo else 13,120 if not lo else 40)
    o+=''.join(grain(x,y,R.uniform(0,180),('fr3','fr','fr3','fr4')[i%4]) for i,(x,y) in enumerate(pt))
    eg=G('Egg',*(P(wob(x,y+2,r,r*.6,i,8,.25),p['egg5'])+P(wob(x,y,r,r*.58,i,8,.25),p['scr']) for i,(x,y,r) in enumerate([(68,74,12),(126,78,13),(88,126,11)] if not lo else [(76,70,17),(102,98,13)])))
    mt=G('Meat',*(slab(x,y,a,p,30,16,1 if not lo else 1.35,i,('psp','pkd','fat','psh'),1) for i,(x,y,a) in enumerate([(96,66,-16),(134,106,20),(62,106,24),(100,108,-20)] if not lo else [(116,74,-12),(78,108,20),(124,118,-24)])))
    top=''.join(grain(x,y,a,c) for x,y,a,c in(((110,76,30,'fr3'),(84,75,-40,'fr'),(126,115,10,'fr3'),(138,114,70,'fr'),(58,112,-20,'fr3'),(70,113,50,'fr'),(114,108,0,'fr3'),(102,107,60,'fr'),(76,79,20,'fr3'),(118,87,-30,'fr3')) if not lo else ((104,85,30,'fr3'),(122,84,-30,'fr'),(68,120,20,'fr3'),(86,120,-40,'fr'))))
    on=G('Spring onion',*(T(x,y,a,P('M-6 -2.600Q0 -4 6 -2.600V2.600Q0 4 -6 2.600Z',p['mg'])+P('M-6 -2.600Q0 -4 6 -2.600V0Q0 1.500 -6 0Z',p['mg2']),1 if not lo else 1.5) for x,y,a in(((104,58,20),(80,94,-40),(142,92,60),(112,124,10),(52,90,70),(120,66,-20)) if not lo else ((92,58,20),(134,102,-40),(98,102,60)))))
    return plate(p)+G('Rice',o)+eg+mt+top+on+cucumber([(56,150,0),(78,160,20),(102,163,-10)] if not lo else [(62,154,0),(94,162,10)],p,lo,1.02 if not lo else 1.25)+G('Lime',lime(144,146,-30,p,1.05 if not lo else 1.3))
def khamoo(p,lo):
    "pork leg stewed in sweet soy sauce, in slices over rice: a broad shiny band of skin, white fat, soft brown meat; greens beside it"
    def cut(x,y,a,k,i):
        R=random.Random(i*7+1);q=lambda u,v:f'{f1(u+R.uniform(-2,2))} {f1(v+R.uniform(-1.500,1.500))}';top=[q(-32,-8),q(-12,-14),q(12,-13),q(32,-7)]
        d=f'M{top[0]}L{top[1]}L{top[2]}L{top[3]}L{q(34,5)}L{q(22,12)}L{q(8,10)}L{q(-6,15)}L{q(-20,11)}L{q(-33,7)}Z';j=lambda f:f'<path d="{d}" fill="{f}" stroke="{f}" stroke-width="4" stroke-linejoin="round"/>';e='M'+'L'.join(top)
        return T(x,y,a,T(1,4.500,0,j(p['kha2']))+j(p['kha'])+T(0,6.500,0,S(e,p['khaf'],6.500))+S(e,p['kskin'],8)+T(0,-1.500,0,S(f'M{top[1]}L{top[2]}',p['gloss'],2.600))+S('M-20 6L-4 4M6 5L22 3',p['kha3'],2.400 if not lo else 3.200),k)
    mt=G('Meat',P(wob(118,96,50,46,3,14,.09),p['ksau']),*(cut(x,y,a,k,i) for i,(x,y,a,k) in enumerate([(116,54,-12,.95),(136,72,12,.92),(104,84,-20,.98),(128,98,6,.98),(108,116,-10,.95)] if not lo else [(114,60,-16,1.1),(130,88,12,1.08),(110,114,-10,1.14)])))
    def stem(x,y,a,l):return T(x,y,a,S(f'M{f1(-l/2)} 2Q0 -2 {f1(l/2)} 1',p['kale'],9 if not lo else 13)+S(f'M{f1(-l/2)} 0Q0 -4 {f1(l/2)} -1',p['kale3'],5.500 if not lo else 8))
    wilt=lambda x,y,a,k,i:T(x,y,a,P(wob(1,3,20,12,i+3,11,.16,.08),p['kale2'])+P(wob(0,0,20,12,i+3,11,.16,.08),p['kale'])+S('M-11 -2Q-2 -8 9 -4M-5 5Q3 1 11 3',p['mg2'],2.200 if not lo else 3),k)
    gr=G('Greens',*(stem(*v) for v in([(46,62,-62,30),(56,70,-50,28),(38,112,70,30)] if not lo else [(48,68,-58,34)])),*(wilt(x,y,a,k,i) for i,(x,y,a,k) in enumerate([(50,88,20,1),(46,108,-24,1.05),(56,126,14,1)] if not lo else [(48,96,10,1.35),(54,122,-16,1.3)])),*(stem(*v) for v in([(60,104,-30,26),(48,136,24,28)] if not lo else [(58,108,-28,32)])))
    return plate(p)+loose(p,lo,106,108,66,58,'gap',('rice','rice','rice'),3)+mt+gr
def mooping(p,lo):
    "five sticks of sweet grilled pork, as many as the order asks for: thin strips folded onto the stick, glossy, charred at the edges"
    o='';Y=[-48,-24,0,24,48] if not lo else [-52,-26,0,26,52]
    for i,y in enumerate(Y):
        R=random.Random(i*5+3);x0=-68+(i%2)*8;L=98;n=11 if not lo else 7;h=7.600 if not lo else 8.600
        e=lambda k,s:(x0+L*k/n+R.uniform(-2,2),y+s*h*(R.uniform(.95,1.250) if k%2 else R.uniform(.55,.8))*(1 if 0<k<n else .6))
        pt=[e(k,-1) for k in range(n+1)]+[e(k,1) for k in range(n,-1,-1)];d='M'+'L'.join(f'{f1(u)} {f1(v)}' for u,v in pt)+'Z';j=lambda f:f'<path d="{d}" fill="{f}" stroke="{f}" stroke-width="4" stroke-linejoin="round"/>'
        F=[k*L/n+x0 for k in((2,4.500,7,9) if not lo else (2.200,4.700))]
        b=P(f'M{x0-9} {f1(y-1.800)}L84 {f1(y-2.400)}V{f1(y+2.400)}L{x0-9} {f1(y+1.800)}Z',p['stk'])+T(1,3,0,j(p['ping2']))+j(p['ping'])
        b+=S(''.join(f'M{f1(f+R.uniform(1,4))} {f1(y-h*.9)}L{f1(f-3)} {f1(y+h*.1)}L{f1(f+R.uniform(-1,3))} {f1(y+h*.9)}' for f in F),p['ping2'],2.200 if not lo else 3.200)
        b+=S(''.join(f'M{f1(f-11)} {f1(y-h*.3)}L{f1(f-5)} {f1(y-h*.52)}' for f in F+[F[-1]+(17 if not lo else 30)]),p['ping3'],3.200 if not lo else 4.400)
        b+=''.join(P(wob(f+6,y+(h*.7 if (k+i)%2 else -h*.75),4.800 if not lo else 6.500,2.200 if not lo else 3,k+i,7,.3),p['char']) for k,f in enumerate(F) if not lo or (k+i)%2)
        o+=G('Skewer',b)
    return plate(p)+f'<g transform="translate(99 101) rotate(-24)">{o}</g>'
def mokgai(p,lo):
    "yellow spiced rice with a chicken leg, fried shallots, cucumber and a green sauce"
    o=loose(p,lo,96,100,64,55,'yr4',('yr','yr3','yr'),8)
    leg=G('Chicken',T(2,5,0,wholeleg(98,76,-16,{**p,'leg':p['bir2'],'leg2':p['bir2'],'leg3':p['bir2']},1,.96))+wholeleg(98,76,-16,{**p,'leg':p['bir'],'leg2':p['bir2'],'leg3':p['bir3']},lo,.96 if not lo else 1.02))
    R=random.Random(2);sh=G('Fried shallots',*(T(x,y,R.uniform(-80,80),S('M-8 2Q0 -6 8 2',p['shal' if i%2 else 'shal2'],3.800 if not lo else 7)) for i,(x,y) in enumerate(spread(5,88,120,28,11,8 if not lo else 15,13 if not lo else 5))))
    return plate(p)+o+leg+sh+cucumber([(50,146,0),(70,158,20)] if not lo else [(56,150,0)],p,lo,1.08 if not lo else 1.35)+cup(142,142,26 if not lo else 29,'mint',p,'mint2')
def jok(p,lo):
    "thick rice porridge with balls of minced pork, soft grains, ginger and spring onion"
    def mb(x,y,k,i):return T(x,y,0,P(wob(1,3.500,17,15,i+3,11,.1,.05),p['mpork2'])+P(wob(0,0,17,15,i+3,11,.1,.05),p['mpork'])+S('M-10 -3Q-7 -10 1 -10',p['mpork3'],4.500)+S('M-2 1Q2 -3 7 0M-6 7Q-1 5 3 8',p['mpork4'],2.600),k)
    dots=lambda L,w:S(''.join(f'M{f1(x)} {f1(y)}l{f1(1.6 if k%2 else -1.2)} 1' for k,(x,y) in enumerate(L)),p['jok3'],w)
    R=random.Random(8);gr=G('Rice',S('M48 112C44 134 62 158 92 162',p['jok2'],6),S('M150 84C160 98 160 116 152 128',p['jok2'],5),dots(spread(4,100,106,64,58,8.500 if not lo else 15,95 if not lo else 28),3.400 if not lo else 5.400))
    sp='M50 58L19 8C15 2 5 7 8 14L36 66Z';hp=P(wob(52,63,24,15,3,12,.06),p['jok3'])+P(wob(52,60,23,14,3,12,.06),p['jok'])+dots(spread(5,52,60,16,8,6.500 if not lo else 11,9 if not lo else 4),3.400 if not lo else 5.400)+C(58,58,4.500 if not lo else 6,p['mg'])+C(58,58,2 if not lo else 2.800,p['mg2'])
    spn=G('Spoon',S(sp,p['white2'],3)+T(52,68,30,E(0,0,28,17.500,p['white2'])+E(0,0,25.500,14.500,p['white']))+P(sp,p['white'])+hp)
    mt=G('Meat',*(mb(x,y,k,i) for i,(x,y,k) in enumerate([(66,120,1.05),(104,86,1),(100,136,1.1),(140,112,1.08)] if not lo else [(76,126,1.25),(114,140,1.2),(140,104,1.25)])))
    gi=G('Ginger',*(T(x,y,R.uniform(-70,70),S('M-11 1Q0 -5 11 1',p['gin2'],5 if not lo else 8.500)+S('M-11 0Q0 -6 11 0',p['gin'],3.200 if not lo else 5.500)) for x,y in(((112,100),(122,104),(106,96),(120,92),(114,108),(126,98),(108,106)) if not lo else ((106,84),(114,94),(102,96)))))
    on=G('Spring onion',*(C(x,y,5.200 if not lo else 8,p['mg'])+C(x,y,2.400 if not lo else 3.700,p['mg2']) for x,y in(((84,104),(120,126),(82,134),(120,148),(48,112),(82,152),(146,134),(126,78),(156,96)) if not lo else ((96,112),(48,122),(134,78),(128,128)))))
    return bowl(p,'jok','jok3',gr+mt+gi+on,spn,lo)
def tomyumnoodles(p,lo):
    "rice noodles in hot and sour soup with slices of pork, crushed peanuts and lime"
    w=4.600 if not lo else 6.500;A=[p['noo'],p['noo'],p['noo2']]
    ol=oil([(40,108,5),(54,150,4),(126,164,4.500),(162,112,4),(146,62,4)] if not lo else [(46,136,7),(154,126,7)],p,'tyb2')
    n=P(wob(88,120,52,42,6,14,.03),p['noo2' if not lo else 'tynd'])+''.join(swirl(x,y,6 if not lo else 24,r,5.400 if not lo else 10.500,a0,sw,w,A if not lo else A[:1]) for x,y,r,a0,sw in((68,114,30,120,315),(106,126,31,-70,320))[:2 if not lo else 2])+across(['M44 124C64 106 84 142 106 120S124 106 134 116','M58 146C78 130 96 152 120 136'] if not lo else ['M40 108C60 88 78 124 98 104S126 92 138 106','M40 122C60 102 78 138 98 118S126 106 138 120','M44 136C62 116 80 152 100 132S124 120 134 134','M54 151C72 135 90 161 116 145'],w*1.150 if lo else w,[p['noo']])
    mt=G('Meat',*(slab(x,y,a,p,38,22,1 if not lo else 1.4,i+3,('psp','pkd','fat','psh')) for i,(x,y,a) in enumerate([(64,76,-24),(92,66,-10),(78,92,-16)] if not lo else [(74,80,-20)])))
    pn=G('Peanuts',*(T(x,y,a,E(0,0,8,5.600,p['nut2'])+E(-.6,-.9,7,4.500,p['nut'])+S('M-4 -2Q-1 -4 2 -3.500',p['seed'],1.600),1 if not lo else 1.45) for x,y,a in((124,78,20),(136,88,-30),(120,94,50),(146,76,10),(108,150,-20))[:5 if not lo else 2]))
    ch=slices([(104,104,20),(60,132,-30),(136,112,50),(84,152,10)] if not lo else [(122,104,20),(56,144,-30)],p,lo,4)
    cs=G('Lime',lime(142,132,-24,p,1.05 if not lo else 1.4))
    return bowl(p,'tyb','tyb2',ol+G('Noodles',n)+mt+pn+ch+cs+coriander([(108,84,0),(90,112,30),(120,108,-20)] if not lo else [(112,76,0)],p,lo),G('Chopsticks',*(P(f'M{x} {y}L{u} {v}A4 4 0 0 1 {f1(u+4*z)} {f1(v+7*z)}L{f1(x+1.500*z)} {f1(y+3*z)}A1.700 1.700 0 0 1 {x} {y}Z',p[c]) for x,y,u,v,c in((112,50,180,2,'stick2'),(124,56,192,14,'stick')) for z in[1 if not lo else 1.5])),lo)
def icedtea(p,lo):
    "strong orange tea with ice, evaporated milk poured on top, in a tall glass with a straw"
    g='M52 34H148L136 180C135 188 130 192 122 192H78C70 192 65 188 64 180Z';t='M57 56C72 52 84 60 100 56S130 52 143 56L133 178C132 184 128 187 121 187H79C72 187 68 184 67 178Z'
    st=G('Straw',P('M104 70L128 -6L141 -2L117 74Z',p['straw'],f' stroke="{p["white2"]}" stroke-width="2"'))
    mid=P('M57 56C72 52 84 60 100 56S130 52 143 56L137 128C128 118 126 146 114 142S104 120 96 126S88 158 78 150S68 128 63 130Z',p['tea2'])
    ml=P('M57 56C72 52 84 60 100 56S130 52 143 56L140.500 86C132 80 130 102 120 100S112 80 104 84S96 112 86 108S80 84 72 88S62 92 60 92Z',p['tea3'])
    ic=G('Ice',*(T(x,y,a,cube(p),k) for x,y,a,k in([(77,66,-14,1),(110,70,18,1.05),(93,95,8,.95),(123,102,-20,.9)] if not lo else [(82,70,-12,1.3),(115,82,18,1.35)])))
    return G('Glass',P(g,p['gls'],' fill-opacity=".38"'))+st+G('Tea',P(t,p['tea']),mid,ml)+ic+S('M66 74L74 168',p['white'],5 if not lo else 7,' stroke-opacity=".45"')+S('M52 34H148',p['gls'],5 if not lo else 7)
def cube(p):return f'<rect x="-14" y="-13" width="28" height="26" fill="{p["white"]}" fill-opacity=".72" rx="6"/>'+S('M-8 -7H3',p['white'],3.500)
def shallot(x,y,a,p,lo,s=1):return T(x,y,a,S('M-11 5C-9 -8 9 -8 11 5',p['shl'],5)+S('M-9 6C-7 -4 7 -4 9 6',p['shi'],2.600),s*(1 if not lo else 1.4))
def mint(x,y,a,p,lo,s=1):
    "a mint leaf: broad, toothed, a pale vein"
    return T(x,y,a,P('M-17 1L-12 -6L-8 -6L-4 -10L1 -9L6 -9L10 -5L18 0L11 5L7 9L2 8L-3 10L-7 6L-12 6Z',p['mnt2'])+P('M-16 0L-11 -6L-7 -6L-3 -10L2 -9L6 -8L10 -5L17 0Z',p['mnt'])+S('M-14 0H11'+('' if lo else 'M-4 0L1 -5M3 0L7 -4M-3 0L1 5M4 0L7 4'),p['mnt3'],1.800 if not lo else 2.600),s*(1 if not lo else 1.4))
def onionbits(L,p,lo):return G('Spring onion',*(C(x,y,4.600 if not lo else 7,p['mg'])+C(x,y,2 if not lo else 3,p['mg2']) for x,y in L))
def turn(x,y,a):a=math.radians(a);return x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a)
def short(d,x,y,a):
    "a wob() shape moved and turned, in the shortest form for a filled path: its start, and relative curves where each control point mirrors the last one"
    n=[float(v) for v in re.findall(r'-?[0-9.]+',d)];pt=[turn(n[k],n[k+1],a) for k in range(0,len(n),2)]
    def join(L):
        o=''
        for v in L:t='0' if f1(v)=='-0' else re.sub(r'^(-?)0\.',r'\1.',f1(v));o+=('' if not o or t[0]=='-' or (t[0]=='.' and '.' in re.split('[ -]',o)[-1]) else ' ')+t
        return o
    X,Y=pt[0];q=[pt[1][0]-X,pt[1][1]-Y,round(pt[2][0]-X,1),round(pt[2][1]-Y,1)];X+=q[2];Y+=q[3];t=[]
    for m in pt[4::2]:u,v=round(m[0]-X,1),round(m[1]-Y,1);t+=[u,v];X+=u;Y+=v
    return (x+pt[0][0],y+pt[0][1]),'q'+join(q)+'t'+join(t)
def larb(p,lo):
    "minced pork with lime, chili and toasted rice powder: a loose heap of small crumbs, mint, shallots; raw beans and cabbage beside it"
    R=random.Random(4);o=P(wob(110,100,60,56,6,22,.05,.06),p['lar2']);near=[];layers=[]   # a crumb lies one layer above the last crumb it touches; a layer has one path per colour
    for i,(x,y) in enumerate(sorted(spread(9,110,98,57,52,8 if not lo else 14.500,140 if not lo else 42),key=lambda q:q[1])):
        r=R.uniform(4.200,8.200)*(1 if not lo else 1.600);d=wob(0,0,r,r*R.uniform(.55,.8),i,7,.12,.24);a=R.uniform(-60,60);m,q=short(d,x,y,a);u,v=turn(.6,2.2,a);c=('lar','lar3','lar','lar4','lar3')[i%5]
        k=max((K+1 for X,Y,Z,K in near if math.hypot(x-X,y-Y)<1.37*(r+Z)+2.300),default=0);near.append((x,y,r,k))
        if k==len(layers):layers.append({'':''})
        layers[k]['']+=f'M{f1(m[0]+u)} {f1(m[1]+v)}{q}';layers[k][c]=layers[k].get(c,'')+f'M{f1(m[0])} {f1(m[1])}{q}'
    o+=''.join(P(d,p[c]) if c else f'<path d="{d}"/>' for l in layers for c,d in l.items())
    pw=ricepowder(110,98,52,48,p,lo,5)
    bn=G('Long beans',*(baton(x,y,a,66 if not lo else 70,p,lo=lo,w=8 if not lo else 11) for x,y,a in((42,88,-74),(52,86,-70),(36,100,-80))[:3 if not lo else 2]),*(T(x,y,a,S('M-28 -1.500H26',p['bas3'],2.200 if not lo else 3.200)) for x,y,a in((42,88,-74),(52,86,-70),(36,100,-80))[:3 if not lo else 2]))
    return plate(p)+bn+G('Cabbage',cabbage(62,146,-34,p,lo,.95 if not lo else 1.05))+'<g data-n="Pork" fill="'+p['lar2']+'">'+o+'</g>'+pw+G('Shallots',*(shallot(x,y,a,p,lo) for x,y,a in(((84,84,20),(134,72,-30),(106,130,160),(150,108,60),(82,118,-50),(108,64,10)) if not lo else ((88,116,20),(142,112,-40)))))+onionbits(((116,54),(152,88),(92,102),(128,136),(72,96),(140,124),(94,68)) if not lo else ((92,70),(112,138)),p,lo)+slices([(146,96,20),(92,142,-30),(74,76,40)] if not lo else [(146,86,20)],p,lo,3)+G('Mint',*(mint(x,y,a,p,lo,1.15) for x,y,a in(((108,86,-28),(128,94,28),(112,106,96),(124,76,-70)) if not lo else ((106,86,-24),(120,104,44)))))
def cabbage(x,y,a,p,lo,s=1):
    "a cupped raw cabbage leaf: a frilled edge, a broad white rib that branches"
    d='M-4 26C-16 24 -22 16 -29 14C-37 8 -33 0 -38 -7C-36 -16 -27 -15 -24 -23C-15 -30 -9 -24 -1 -29C8 -31 13 -24 22 -25C31 -21 28 -12 36 -7C38 2 32 6 31 13C24 19 17 22 6 26Z'
    o=P(d,p['cab2'])+T(0,-.500,0,P(d,p['cab']),.88)+S('M-1 6L-19 -9M2 4L19 -11M0 -4L0 -19'+('' if lo else 'M-3 14L-22 6M4 13L22 5M-12 -3L-13 -15M12 -5L11 -17'),p['cab3'],3.400 if not lo else 5)+P('M-7 25C-7 15 -4 8 -2 -4Q0 -8 2 -4C4 8 8 15 8 25Q0 28 -7 25Z',p['cab4'])
    return T(x,y,a,o,s)
def ricepowder(x,y,rx,ry,p,lo,seed):
    "toasted rice powder: fine golden specks"
    return G('Toasted rice',S(''.join(f'M{f1(u)} {f1(v)}l{f1(1.4 if i%2 else -1.2)} .8' for i,(u,v) in enumerate(spread(seed,x,y,rx,ry,9 if not lo else 17,44 if not lo else 13))),p['trp'],2.800 if not lo else 4.400))
def namtok(p,lo):
    "grilled pork in thin slices, pale inside with a charred edge, dressed with lime, chili and toasted rice; mint and shallots on top, cucumber beside it"
    def cut(x,y,a,k,i):
        R=random.Random(i*5+2);q=lambda u,v:f'{f1(u+R.uniform(-2,2))} {f1(v+R.uniform(-1.500,1.500))}';A=[q(-20,-8),q(-7,-11),q(9,-10),q(20,-6)];d='M'+'L'.join(A+[q(21,5),q(7,10),q(-8,9),q(-21,7)])+'Z';j=lambda f,w=4:f'<path d="{d}" fill="{f}" stroke="{f}" stroke-width="{w}" stroke-linejoin="round"/>'
        return T(x,y,a,T(1,4,0,j(p['ntm2']))+j(p['ntm'],5)+T(.500,1.500,0,j(p['ntm5'],1),.72)+S('M'+'L'.join(A),p['char'],3.200)+S('M-12 3L-2 1M3 5L12 3',p['ntm4'],2.200 if not lo else 2.800),k)
    R=random.Random(12);L=sorted(((x,y,R.choice((-36,-16,14,34,60))+R.uniform(-8,8)) for x,y in spread(21,110,98,48,46,21 if not lo else 31,17 if not lo else 8)),key=lambda v:v[1])
    return plate(p)+G('Dressing',P(wob(110,102,54,52,14,14,.07),p['ntm2']))+cucumber([(40,112,0),(46,136,14),(62,155,20)] if not lo else [(42,122,0),(60,150,20)],p,lo,1.1 if not lo else 1.35)+G('Pork',*(cut(x,y,a,1 if not lo else 1.3,i) for i,(x,y,a) in enumerate(L)))+ricepowder(110,98,48,46,p,lo,7)+G('Shallots',*(shallot(x,y,a,p,lo) for x,y,a in(((116,62,20),(152,112,-50),(82,92,160),(124,144,20)) if not lo else ((112,76,20),(146,108,-50)))))+slices([(82,70,20),(102,122,-30),(140,82,50)] if not lo else [(102,140,-20)],p,lo,3)+G('Mint',*(mint(x,y,a,p,lo,1.1) for x,y,a in(((104,94,-28),(126,98,28),(110,112,96)) if not lo else ((96,100,-28),(114,114,40)))))
def stemleaf(x,y,a,p,lo,k=1):
    "Chinese broccoli: a thick pale stem and a dark soft leaf"
    return T(x,y,a,S('M-38 4Q-18 -2 6 0',p['kale2'],11)+S('M-38 3Q-18 -3 6 -1',p['kale3'],7.500)+P('M-4 -2C4 -17 24 -20 38 -10C46 -6 50 -1 53 3C44 13 28 17 14 14C4 11 -3 6 -4 2Z',p['kale'])+P('M53 3C44 13 28 17 14 14C5 11 1 8 -1 4C18 9 38 7 53 3Z',p['kale2'])+('' if lo else S('M0 0Q20 -3 42 1M13 -2L20 -11M24 -2L32 -9',p['kale3'],2)),k)
def radna(p,lo):
    "wide flat rice noodles folded over each other, in an uneven pool of thick clear gravy; pork and Chinese broccoli lie across them, off centre"
    q={**p,'nd':p['rn2'],'n1':p['rn'],'n2':p['rn4'],'n3':p['rn3']};w=13 if not lo else 18;st=14.500 if not lo else 21;k=3 if not lo else 2
    gv=G('Gravy',P(wob(100,108,77,61,23,10,.06),p['grv']),S('M40 140C52 154 72 163 94 164M152 146C160 140 166 130 168 120',p['grv3'],4.500 if not lo else 6.500))
    n=bunch('M54 126C78 102 104 144 130 122S150 118 156 124',k,-2,st*.9,q,w,lo)+bunch('M42 92C62 74 84 112 110 92S148 88 162 98',k,0,st,q,w,lo,('n2','n1'))+bunch('M56 70C74 48 98 80 122 62S146 60 152 68',2,1,st,q,w,lo)+bunch('M126 74C146 96 112 118 134 150',2,st,-2,q,w,lo)
    gl=G('Gravy on top',P('M42 128C56 118 68 132 84 130C98 126 110 138 126 134C138 130 148 126 160 128C156 152 126 164 98 163C70 162 50 154 46 136Z',p['grv'],' fill-opacity=".72"')+S('M70 152Q86 157 102 156',p['grv3'],3.400 if not lo else 5))
    kv=G('Chinese broccoli',*(stemleaf(x,y,a,p,lo,z) for x,y,a,z in([(82,60,-26,.95),(62,98,-50,.85)] if not lo else [(78,66,-26,1.200)])))
    pk=G('Pork',*(slab(x,y,a,p,38,21,1 if not lo else 1.450,i+2,('rpk','pkd','fat','psh')) for i,(x,y,a) in enumerate([(98,82,-20),(116,100,14),(88,106,-8)] if not lo else [(100,92,-18),(112,116,10)])))
    return plate(p)+gv+n+gl+kv+pk
def boong(p,lo):
    "morning glory fried fast: long pale hollow stems with the open end showing, slim limp leaves, garlic, red chili, a thin pool of sauce"
    R=random.Random(6);o=G('Sauce',P(wob(100,108,66,54,14,14,.05),p['ksau']))+P(wob(100,100,58,46,5,16,.06,.05),p['pbd']);st=''
    def stem(x,y,a,l,b,i):
        w=7.400 if not lo else 12;d=f'M{f1(-l/2)} 0C{f1(-l/6)} {f1(b)} {f1(l/6)} {f1(-b)} {f1(l/2)} 0';t=math.degrees(math.atan2(b,l/3))
        return T(x,y,a,S(d,p['pbd'],w+2.600)+S(d,p[('pbs2','pbs3')[i%2]],w)+T(0,-w*.2,0,S(d,p['pbh'],1.800 if not lo else 2.800,' stroke-dasharray="22 24"'))+T(l/2+1,0,t,E(0,0,3.400 if not lo else 5.200,w*.62,p['pbh'])+E(.600,0,1.800 if not lo else 2.800,w*.36,p['pbd'])))
    def leaf(x,y,a,z,i):
        d='M-32 3C-22 -3 -16 -10 -4 -8C10 -6 18 4 38 1C28 10 16 12 4 6C-6 2 -14 8 -32 3Z';f=(-1)**i
        return T(x,y,a,f'<g transform="scale(1 {f})">'+T(.600,2.600*f,0,P(d,p['pbd']))+P(d,p[('pbl','kale')[i%2]])+S('M-26 2C-14 -2 -8 -4 2 -2S20 6 30 4',p['pbs2'],1.800 if not lo else 2.800)+'</g>',z)
    S_=[(70,72,-26,58),(112,60,-12,60),(140,80,-34,54),(64,98,-14,56),(100,86,-24,66),(134,106,-18,60),(76,124,-28,58),(112,116,-10,64),(142,130,-36,46),(96,146,-16,62),(120,96,48,48),(82,106,38,46)] if not lo else [(74,76,-26,64),(124,70,-14,60),(72,106,-14,62),(118,102,-28,70),(88,138,-18,66),(134,130,-30,50)]
    F=[(92,56,-20),(146,100,58),(56,84,-64),(56,122,30),(128,146,-14),(104,102,-34),(84,92,8),(126,78,14),(98,130,12)] if not lo else [(100,58,-18),(148,102,62),(58,94,70),(108,122,-10),(96,88,-24)]
    for i in range(max(len(S_),len(F))):
        if i<len(F):st+=leaf(*F[i],R.uniform(.9,1.1)*(1 if not lo else 1.2),i)
        if i<len(S_):st+=stem(*S_[i],R.uniform(6,11)*(-1)**i,i)
    def bent(x,y,a,z):
        d='M-20 2C-28 -7 -18 -13 -4 -11C12 -9 22 -2 30 10C33 16 28 18 23 14C14 8 4 9 -6 11C-16 13 -24 9 -20 2Z'
        return T(x,y,a,T(.600,3,0,P(d,p['pbd']))+P(d,p['pbl'])+S('M-18 1C-6 -2 12 0 25 12',p['pbh'],2.200 if not lo else 3.200),z)
    under=''.join(bent(*v) for v in([(72,86,-160,1),(130,72,-10,1),(138,126,20,1),(88,132,170,.95)] if not lo else [(128,112,6,1.350)]))
    st+=under+''.join(stem(x,y,a,l,8*(-1)**i,i) for i,(x,y,a,l) in enumerate([(84,80,-22,40),(124,86,-16,42),(122,128,-26,40),(98,122,-12,42)] if not lo else [(104,104,-20,54)]))
    ga=G('Garlic',*(T(x,y,a,P(wob(1,2,8,5.500,i,7,.12),p['gar2'])+P(wob(0,0,8,5.500,i,7,.12),p['gar3']),1 if not lo else 1.5) for i,(x,y,a) in enumerate(((84,80,20),(112,126,-30),(134,92,50),(78,138,0)) if not lo else ((86,92,20),(116,124,-30)))))
    return plate(p)+o+G('Morning glory',st)+ga+G('Chili',*(chilli(x,y,a,p,lo) for x,y,a in(((108,72,-20),(68,112,40),(136,118,70)) if not lo else ((106,80,-20),(80,126,30)))))
def chilli(x,y,a,p,lo,s=1):
    "half a long red chili"
    return T(x,y,a,P('M-18 -3C-8 -9 10 -8 20 3C8 7 -8 8 -17 4Z',p['tom3'])+P('M-17 -3C-8 -8 9 -7 18 2C7 4 -8 5 -16 2Z',p['chili'])+('' if lo else S('M-11 -2Q0 -4 9 0',p['chili2'],2)),s*(1 if not lo else 1.4))
def belly(x,y,a,p,lo,s=1,i=0):
    "a chunk of crispy pork belly: thick bubbled golden skin, fat, browned meat with one pale streak"
    R=random.Random(i*3+1);u=lambda:R.uniform(-1.500,1.500);v=[f1(u()) for _ in range(4)]
    r=lambda y0,h,c:P(f'M-16 {y0}Q0 {y0-1.5} 16 {y0}V{y0+h}Q0 {y0+h+1.5} -16 {y0+h}Z',p[c])
    return T(x,y,a,T(1,3.500,0,r(-10,23,'cmtd'))+r(-10,23,'cmt')+r(-5,6,'cfat')+P(f'M-17.500 {v[0]}V-10Q-15 -15 -10 -13Q-5 -17 0 -13.500Q5 -16 10 -13Q16 -15 17.500 -10V{v[1]}Q8 -4 0 -3Q-8 -4 -17.500 {v[0]}Z',p['crk'])+S('M-12 -9.500L-7 -10.500M-1 -9.500L4 -10.500M9 -9L13 -10',p['crk2'],2.600 if not lo else 3.400)+S('M-11 7.500Q0 5.500 9 7.500',p['bel3'],2.200),s)
def kanakrob(p,lo):
    "Chinese broccoli fried with crispy pork belly, garlic and chili"
    ks=G('Chinese broccoli',*(stemleaf(x,y,a,p,lo,z) for x,y,a,z in([(74,66,-30,1),(126,62,24,.95),(146,104,70,.9),(56,112,60,.9),(118,146,-8,1.05),(74,142,18,1),(98,100,-14,1.1)] if not lo else [(80,66,-22,1.2),(130,84,62,.95),(66,116,40,1.2),(84,144,8,1.2),(120,130,-20,1)])))
    pk=G('Crispy pork',*(belly(x,y,a,p,lo,z,i) for i,(x,y,a,z) in enumerate([(92,74,-16,1),(130,86,18,1),(66,102,-10,1),(104,114,10,1.05),(136,124,-20,1),(82,140,14,1)] if not lo else [(90,78,-14,1.35),(128,102,18,1.35),(84,118,-8,1.35)])))
    ga=G('Garlic',*(T(x,y,a,P(wob(1,2,7,5,i,7,.12),p['gar2'])+P(wob(0,0,7,5,i,7,.12),p['gar3'])) for i,(x,y,a) in enumerate(((110,92,20),(84,120,-30),(116,134,50))))) if not lo else ''
    return plate(p)+G('Sauce',P(wob(101,110,50,46,14,14,.05),p['ksau']))+ks+pk+ga+G('Chili',*(chilli(x,y,a,p,lo,.95) for x,y,a in(((108,60,24),(58,82,-50),(122,106,-30)) if not lo else ((114,66,24),(108,142,-20)))))
def saikrok(p,lo):
    "one stick of plump sour sausages, grilled and shiny, tied into links; a cabbage leaf, young ginger and small chilies beside it"
    o=P('M-92 -2.600H98L102 0L98 2.600H-92Z',p['stk']);X=[(-54,28.500,19.500,-5),(0,29,21,3),(54,28.500,19.500,5)]
    for x in(-27,27):o+=P(f'M{x-6} -7L{x} -3L{x+6} -7V8L{x} 4L{x-6} 8Z',p['ping2'])
    for i,(x,u,v,a) in enumerate(X):
        c=lambda u,v:wob(0,0,u,v,i+2,12,.02)
        b=T(1,4,0,P(c(u+.5,v),p['ping2']))+P(c(u,v),p['skr'])+S('M-17 -6Q-10 -12 4 -12',p['ping3'],5 if not lo else 7)+S('M12 -10L15 -8',p['ping3'],3.600)+P(wob(*((7,9),(-9,9),(4,10))[i],*((11,3.200),(9,3.400),(13,3))[i],i,7,.25),p['skr2'])
        if not lo:b+=S(('M-7 3L1 -3M4 6L12 0','M4 4L13 -2','M-13 2L-6 -3M-3 5L5 -1M9 3L14 -1')[i],p['char'],2.600)
        o+=T(x,0,a,b)
    slice_=lambda k:P(wob(1,2.500,17,10,k,10,.07),p['gin2'])+P(wob(0,0,17,10,k,10,.07),p['gin2'])+P(wob(0,-.400,14.500,7.800,k,10,.07),p['ging'])+S('M-9 1Q0 -3 9 1M-5 4Q0 2 6 4',p['gin'],1.800 if not lo else 2.600)
    gi=G('Ginger',*(T(x,y,a,slice_(i+2)) for i,(x,y,a) in enumerate(((112,158,-34),(122,149,-12),(133,143,10)) if not lo else ((112,156,-30),(126,145,2)))))
    ch=G('Chili',*(chilli(x,y,a,p,lo,.85 if not lo else 1) for x,y,a in(((142,116,-34),(157,126,-20)) if not lo else ((146,124,-30),))))
    return plate(p)+G('Cabbage',cabbage(74,138,-14,p,lo,1.05 if not lo else 1.15))+gi+ch+G('Sausage',T(98,80,-14,o,1.02))
MORE=dict(massaman=massaman,mangai=mangai,friedrice=friedrice,khamoo=khamoo,mooping=mooping,mokgai=mokgai,jok=jok,tomyumnoodles=tomyumnoodles,icedtea=icedtea,
 larb=larb,namtok=namtok,radna=radna,boong=boong,kanakrob=kanakrob,saikrok=saikrok)
def art(dish,size,dark):return f'<svg width="{size}" height="{size}" viewBox="0 0 200 200" style="flex-shrink:0;overflow:visible">'+MORE[dish](pal2(food.pal(dark)),size<food.SMALL)+'</svg>'
