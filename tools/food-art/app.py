"""python3 app.py: writes the picture of each dish that the app loads, both drawings in one file, the list of them, and their colours in both themes."""
import itertools,pathlib,re
import food
from art import dish_art
APP=pathlib.Path(__file__).resolve().parents[2]/'apps/web/src/features/food/pictures'
# The dish of the app, the drawing, and what the order of the app names. The app orders boat noodles with pork, so it does not use the older drawing with beef (boat-noodles).
# Larb moo, nam tok moo and pad pak boong are below the bar (average 9.0, no score below 8.5) and are here on the owner's word, 2026-12-25: averages 8.83, 8.82 and 8.70, newcomers 8.2, 8.15 and 8.1.
# So are sticky rice, joke and hoi tod, on the owner's word of the same day: averages 8.79, 8.76 and 8.75, newcomers 8.08, 7.98 and 8.25.
# Rad na is drawn but missing: average 8.47, newcomers 7.42, because its noodles read as onion or squid at 72 px. The owner took the dish off the list on 27 December 2026.
# The bar stays the same for every later picture.
# Pad kra pao is the usual plate, which has no egg.
DISHES={'pad-kra-pao':('holy-basil',{'spice':'medium spicy','extras':[]}),'khao-soi':('khao-soi',{}),'som-tam':('papaya-salad',{}),'pad-thai':('pad-thai',{'shrimp':True}),'tom-yum-goong':('tom-yum',{}),'tom-kha-gai':('tom-kha',{}),
 'green-curry':('green-curry',{}),'panang-curry':('panang-curry',{}),'gai-yang':('grilled-chicken',{}),'pad-see-ew':('pad-see-ew',{}),'khao-kai-jiao':('omelette-rice',{}),'mango-sticky-rice':('mango-sticky-rice',{}),
 'massaman-curry':('massaman-curry',{}),'khao-pad':('fried-rice',{}),'khao-kha-moo':('pork-leg-rice',{}),'moo-ping':('grilled-pork-sticks',{}),'khao-mok-gai':('chicken-biryani',{}),
 'tom-yum-noodles':('tom-yum-noodles',{}),'thai-iced-tea':('iced-tea',{}),'kana-moo-krob':('kale-crispy-pork',{}),'sai-krok-isan':('isan-sausage',{}),
 'larb-moo':('larb',{}),'nam-tok-moo':('nam-tok',{}),'pad-pak-boong':('morning-glory',{}),'khao-man-gai':('chicken-rice',{}),'boat-noodles':('boat-noodles-pork',{}),
 'sticky-rice':('sticky-rice',{}),'joke':('rice-porridge',{}),'hoi-tod':('hoi-tod',{}),'mango-smoothie':('mango-smoothie',{})}
COLOURS={'rim':('#a3b5d0','#6a6a73'),'plate':('#dfe7f2','#2f2f34'),'bowl':('#8197b8','#4d4d55'),'spoon':('#a9bad3','#dcdce4'),'white':('#ffffff','#f6f6f9'),'rice':('#a9bad3','#cfcfd9'),
 'rice2':('#e6ebf3','#f3f3f6'),'herb':('#9dae5e','#aebd74'),'sprout':('#fffef2','#f7f6e6'),'sprout2':('#c3c78e','#d9dcb4'),'gap':('#c9d5e6','#bdbdc9'),'glass':('#8fa3c0','#b9b9c6'),
 'bag':('#8d9bb0','#a3abb8'),'film':('#c0c5cc','#a9b0ba'),'cup':('#8fa3c0','#8c8c96'),'cup-clear':('#8fa3c061','#8c8c966b'),'film-clear':('#c0c5cccc','#a9b0ba73')}   # light, dark
PLATE={'rim':'#ffffff','plate':'#e4eaf3','bowl':'#aebdd6','spoon':'#a9bad3','white':'#ffffff','rice':'#a9bad3','rice2':'#dfe6f0','gap':'#c9d5e6'}   # a dish has the same white plate everywhere, in both themes
SIZES={'large':88,'small':72}   # px on the phone; from 76 down food.py draws the simpler one
HEX='#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?'   # the last two are the transparency
# The dishes whose plate follows the order on their own page, and whether an order can add an egg to the plate.
# Only what somebody adds and the number of chilies change. With less spicy one chili stays, because two still look like a hot dish to people who see only this plate, and with no chili every loose slice leaves, because somebody who asks for none must see that the page understood. Nothing else that belongs to the dish ever leaves the plate.
# Pad thai has no loose chili on the plate, so only its portions change.
LIVING={'pad-kra-pao':('holy-basil',True),'som-tam':('papaya-salad',False),'pad-thai':('pad-thai',False)}
WITHOUT_CHILI={'pad-thai'}
# The five plates of pad kra pao are below the bar and are here on the coordinator's word, 2026-12-27, because the owner had seen the page with them: shrimp has 8.9 (the bar is 9.0), crispy pork 7.5, minced pork 6.8, chicken 6.5, beef 5.5.
# Side by side nobody took one for another. Alone, four of five judges took the minced pork for beef, so its name always stands in words beside the picture.
# The other meats that a dish can be ordered with, by the name that the short orders give them, once their plates are drawn. The dish offers no other, because a plate with the wrong meat is a lie.
MEATS={'pad-kra-pao':{'chicken':'chicken','crispy-pork':'crispy pork','beef':'beef','shrimp':'shrimp'}}
# What an order can change in the size of a part, by the names in food.PORTION. Each has a plate of its own, also together. No part ever leaves the plate.
PORTIONS={'pad-kra-pao':('less-rice','more'),'pad-thai':('fewer','more')}
def drawing(name,size,choices,named=False):
    "the drawing with a variable for each colour that differs by theme"
    light,dark=(dish_art(name,size,d,**choices) for d in(False,True));assert light and dark,f'{name}: no true picture'
    parts,colours=re.split(HEX,light),list(zip(re.findall(HEX,light),re.findall(HEX,dark)));assert parts==re.split(HEX,dark),f'{name}: the themes differ in more than colour'
    names={pair:f'var(--dish-{k})' for k,pair in COLOURS.items()}
    body=parts[0]+''.join((a if a==b else names[a,b])+rest for (a,b),rest in zip(colours,parts[1:]))
    body=re.sub('^<svg[^>]*>|</svg>$','',body)
    return body if named else unnamed(body)
def unnamed(body):return re.sub(' data-n="[^"]*"','',body)
def file(drawings):
    return '<svg xmlns="http://www.w3.org/2000/svg">'+''.join(f'<symbol id="{k}" viewBox="0 0 200 200" overflow="visible">{unnamed(v)}</symbol>' for k,v in drawings.items())+'</svg>\n'
def layers(name,has_egg,**meat):
    "the large drawing in parts that lie on each other: what always stays, the chilies that only no chili takes, those that less spicy takes too, and what an order adds"
    draw=lambda spice,extras:drawing(name,SIZES['large'],{'spice':spice,**({'extras':extras} if has_egg else {}),**meat},named=True)
    none,less,usual,chili,end=draw('no chili',[]),draw('less spicy',[]),draw('medium spicy',[]),'<g data-n="Chili">','</g>'
    assert less.rindex('<g data-n=')==less.index(chili) and usual.startswith(less.removesuffix(end)),f'{name}: the chilies do not lie on top'
    last=less.index(chili);assert none==less[:last],f'{name}: without chili more than the chilies is missing'
    parts={'always':none,'last-chili':less[last:],'more-chili':chili+usual[len(less)-len(end):]}
    if has_egg:egg=draw('medium spicy',['a fried egg']);parts['fried-egg']=egg[egg.index('<g data-n="Egg">'):]
    return parts
def living(dish,meat=None,portion=()):
    "the plate of a dish that follows the order, with another meat and other portions"
    name,has_egg=LIVING[dish];food.PORTION.clear();food.PORTION.update(portion)
    parts={'always':drawing(name,SIZES['large'],DISHES[dish][1])} if dish in WITHOUT_CHILI else layers(name,has_egg,**({'meat':meat} if meat else {}))
    food.PORTION.clear();return file(parts)
def portions():
    "every plate with other portions: the dish, the name of its meat in the app or nothing, how it is drawn, and the portions"
    for dish,asks in PORTIONS.items():
        for meat,drawn in [('',None),*MEATS.get(dish,{}).items()]:
            for n in range(1,len(asks)+1):
                for portion in itertools.combinations(asks,n):yield dish,meat,drawn,portion
def css():
    block=lambda who,dark:who+' {\n'+''.join(f'  --dish-{k}: {PLATE.get(k,v[dark])};\n' for k,v in COLOURS.items())+'}\n'
    return '/* Written by tools/food-art/app.py. */\n'+block(':root',0)+'\n'+block('.dark',1)
def index():
    word=lambda n:re.sub('-(.)',lambda m:m[1].upper(),n)
    imports=lambda dishes,end:''.join(f'import {word(n+end)} from "./{n+end}.svg?url&no-inline";\n' for n in sorted(dishes))
    table=lambda name,dishes,end:f'export const {name}: Readonly<Record<string, string>> = {{\n'+''.join(f'  "{n}": {word(n+end)},\n' for n in sorted(dishes))+'};\n'
    return '/** Written by tools/food-art/app.py: the file of each dish that has a picture, and of each plate that follows the order. */\n'+imports(DISHES,'')+imports(LIVING,'-layers')+imports([f'{n}-{m}' for n,meats in MEATS.items() for m in meats],'-layers')+imports(['-'.join(filter(None,[n,m,*p])) for n,m,_,p in portions()],'-layers')+'\n'+table('dishPictureFiles',DISHES,'')+'\n'+table('livingPlateFiles',LIVING,'-layers')+'\n/** The plates of a dish with its other meats. The one above shows the usual meat. */\nexport const meatPlateFiles: Readonly<Record<string, Readonly<Record<string, string>>>> = {\n'+''.join(f'  "{n}": {{ '+', '.join(f'{m if m.isalpha() else chr(34)+m+chr(34)}: {word(f"{n}-{m}-layers")}' for m in sorted(meats))+' },\n' for n,meats in sorted(MEATS.items()))+'};\n\n/** The plates of a dish with other portions, by its meat, when it is not the usual one, and the portions. */\nexport const portionPlateFiles: Readonly<Record<string, Readonly<Record<string, string>>>> = {\n'+''.join(f'  "{d}": {{ '+', '.join(f'"{" ".join(filter(None,[m,*p]))}": {word("-".join(filter(None,[n,m,*p]))+"-layers")}' for n,m,_,p in portions() if n==d)+' },\n' for d in sorted(PORTIONS))+'};\n'
if __name__=='__main__':
    APP.mkdir(exist_ok=True)
    for old in APP.glob('*.svg'):old.unlink()
    for dish,(name,choices) in DISHES.items():(APP/f'{dish}.svg').write_text(file({k:drawing(name,size,choices) for k,size in SIZES.items()}))
    for dish in LIVING:(APP/f'{dish}-layers.svg').write_text(living(dish))
    for dish,meats in MEATS.items():
        for meat,drawn in meats.items():(APP/f'{dish}-{meat}-layers.svg').write_text(living(dish,drawn))
    for dish,meat,drawn,portion in portions():(APP/('-'.join(filter(None,[dish,meat,*portion]))+'-layers.svg')).write_text(living(dish,drawn,portion))
    (APP/'colours.css').write_text(css());(APP/'files.ts').write_text(index())
