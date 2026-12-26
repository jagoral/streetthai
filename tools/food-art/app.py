"""python3 app.py: writes the picture of each dish that the app loads, both drawings in one file, the list of them, and their colours in both themes."""
import pathlib,re
from art import dish_art
APP=pathlib.Path(__file__).resolve().parents[2]/'apps/web/src/features/food/pictures'
# The dish of the app, the drawing, and what the order of the app names. The app orders boat noodles with pork, so it does not use the older drawing with beef (boat-noodles).
# Larb moo, nam tok moo and pad pak boong are below the bar (average 9.0, no score below 8.5) and are here on the owner's word, 2026-12-25: averages 8.83, 8.82 and 8.70, newcomers 8.2, 8.15 and 8.1.
# So are sticky rice, joke and hoi tod, on the owner's word of the same day: averages 8.79, 8.76 and 8.75, newcomers 8.08, 7.98 and 8.25.
# Rad na is drawn but missing: average 8.47, newcomers 7.42, because its noodles read as onion or squid at 72 px. The owner agreed that it stays in the list without a picture.
# The bar stays the same for every later picture.
DISHES={'pad-kra-pao':('holy-basil',{}),'khao-soi':('khao-soi',{}),'som-tam':('papaya-salad',{}),'pad-thai':('pad-thai',{'shrimp':True}),'tom-yum-goong':('tom-yum',{}),'tom-kha-gai':('tom-kha',{}),
 'green-curry':('green-curry',{}),'panang-curry':('panang-curry',{}),'gai-yang':('grilled-chicken',{}),'pad-see-ew':('pad-see-ew',{}),'khao-kai-jiao':('omelette-rice',{}),'mango-sticky-rice':('mango-sticky-rice',{}),
 'massaman-curry':('massaman-curry',{}),'khao-pad':('fried-rice',{}),'khao-kha-moo':('pork-leg-rice',{}),'moo-ping':('grilled-pork-sticks',{}),'khao-mok-gai':('chicken-biryani',{}),
 'tom-yum-noodles':('tom-yum-noodles',{}),'thai-iced-tea':('iced-tea',{}),'kana-moo-krob':('kale-crispy-pork',{}),'sai-krok-isan':('isan-sausage',{}),
 'larb-moo':('larb',{}),'nam-tok-moo':('nam-tok',{}),'pad-pak-boong':('morning-glory',{}),'khao-man-gai':('chicken-rice',{}),'boat-noodles':('boat-noodles-pork',{}),
 'sticky-rice':('sticky-rice',{}),'joke':('rice-porridge',{}),'hoi-tod':('hoi-tod',{}),'mango-smoothie':('mango-smoothie',{})}
COLOURS={'rim':('#a3b5d0','#6a6a73'),'plate':('#dfe7f2','#2f2f34'),'bowl':('#8197b8','#4d4d55'),'spoon':('#a9bad3','#dcdce4'),'white':('#ffffff','#f6f6f9'),'rice':('#a9bad3','#cfcfd9'),
 'rice2':('#e6ebf3','#f3f3f6'),'herb':('#9dae5e','#aebd74'),'sprout':('#fffef2','#f7f6e6'),'sprout2':('#c3c78e','#d9dcb4'),'gap':('#c9d5e6','#bdbdc9'),'glass':('#8fa3c0','#b9b9c6'),
 'bag':('#8d9bb0','#a3abb8'),'film':('#c0c5cc','#a9b0ba'),'cup':('#8fa3c0','#8c8c96'),'cup-clear':('#8fa3c061','#8c8c966b'),'film-clear':('#c0c5cccc','#a9b0ba73')}   # light, dark
SIZES={'large':88,'small':72}   # px on the phone; from 76 down food.py draws the simpler one
HEX='#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?'   # the last two are the transparency
def drawing(name,size,choices):
    "the drawing with a variable for each colour that differs by theme"
    light,dark=(dish_art(name,size,d,**choices) for d in(False,True));assert light and dark,f'{name}: no true picture'
    parts,colours=re.split(HEX,light),list(zip(re.findall(HEX,light),re.findall(HEX,dark)));assert parts==re.split(HEX,dark),f'{name}: the themes differ in more than colour'
    names={pair:f'var(--dish-{k})' for k,pair in COLOURS.items()}
    body=parts[0]+''.join((a if a==b else names[a,b])+rest for (a,b),rest in zip(colours,parts[1:]))
    return re.sub(' data-n="[^"]*"','',re.sub('^<svg[^>]*>|</svg>$','',body))
def file(name,choices):
    return '<svg xmlns="http://www.w3.org/2000/svg">'+''.join(f'<symbol id="{k}" viewBox="0 0 200 200" overflow="visible">{drawing(name,size,choices)}</symbol>' for k,size in SIZES.items())+'</svg>\n'
def css():
    block=lambda who,dark:who+' {\n'+''.join(f'  --dish-{k}: {v[dark]};\n' for k,v in COLOURS.items())+'}\n'
    return '/* Written by tools/food-art/app.py. */\n'+block(':root',0)+'\n'+block('.dark',1)
def index():
    word=lambda n:re.sub('-(.)',lambda m:m[1].upper(),n)
    return '/** Written by tools/food-art/app.py: the file of each dish that has a picture. */\n'+''.join(f'import {word(n)} from "./{n}.svg?url&no-inline";\n' for n in sorted(DISHES))+'\nexport const dishPictureFiles: Readonly<Record<string, string>> = {\n'+''.join(f'  "{n}": {word(n)},\n' for n in sorted(DISHES))+'};\n'
if __name__=='__main__':
    APP.mkdir(exist_ok=True)
    for old in APP.glob('*.svg'):old.unlink()
    for dish,(name,choices) in DISHES.items():(APP/f'{dish}.svg').write_text(file(name,choices))
    (APP/'colours.css').write_text(css());(APP/'files.ts').write_text(index())
