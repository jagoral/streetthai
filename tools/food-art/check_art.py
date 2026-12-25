"""python3 check_art.py: dish_art never contradicts an order. Exit 1 on a failure."""
import re,sys,itertools,importlib.util
from art import *
bad=[];n=0
P=lambda s:set(re.findall(r'data-n="([^"]+)"',s))
def want(ok,w):
    global n;n+=1
    if not ok:bad.append(w)
for name in NAMES:
    for z in(72,88,104,120):
        for dk in(0,1):
            s=dish_art(name,z,dk);want(s.startswith('<svg aria-hidden') and not re.search(r'class=|filter|mask|clip-path|<image|url\(|<style| id=|NaN|None',s) and s.count('<g')==s.count('</g>'),f'{name} {z}: unsafe or empty')
for name in PLAIN:
    for z,dk in itertools.product((72,88),(0,1)):
        s=dish_art(name,z,dk);want(s.startswith('<svg aria-hidden') and not re.search(r'class=|filter|mask|clip-path|<image|url\(|<style| id=|NaN|None',s) and s.count('<g')==s.count('</g>'),f'{name} {z}: unsafe or empty')
    want(not any(dish_art(name,88,1,**k) for k in(dict(allergy=(PEANUT,)),dict(diet=('Vegetarian',)),dict(diet=('Lighter food, often healthier',)),dict(spice='no chili'),dict(meat='beef'))),name+': a picture with a card, a diet or a choice')
for dk,z in itertools.product((0,1),(72,104)):
    seen={}
    for m,sp,e in itertools.product(MEAT,SPICE,([],['a fried egg'],['Thai omelette'],['a fried egg','Thai omelette'])):
        s=dish_art('holy-basil',z,dk,meat=m,spice=sp,extras=e);p=P(s);w=f'basil {m} {sp} {e}';red=food.pal(dk)['chili'] in s
        want(red==(sp!='no chili'),w+': chili');want(f'data-meat="{m}"' in s and f'data-spice="{SPICE[sp]}"' in s,w+': motion cannot see the order');want(('Egg' in p)==('a fried egg' in e),w+': egg');want(('Omelette' in p)==('Thai omelette' in e),w+': omelette');want('Rice' in p,w+': no rice');seen[re.sub(r' data-(meat|spice)="[^"]*"','',s)]=w
    want(len(seen)==8*4*4,f'{z}: two orders share one picture')
for name in NAMES:
    s=dish_art(name,88,1,spice='no chili');want(not s or food.pal(1)['chili'] not in s,name+': chili on no chili')
    want(not dish_art(name,88,1,meat='choose') and not dish_art(name,88,1,meat='vegetarian') and not dish_art(name,88,1,allergy=('something new',)) and not dish_art(name,88,1,diet=('something new',)) and not dish_art(name,88,1,extras=['something new']) and not dish_art(name,88,1,colour='red'),name+': unknown word gave a picture')
    for a in(PEANUT,'No peanuts or beans'):
        s=dish_art(name,88,1,allergy=(a,));want(not P(s)&{'Peanuts','Peanut sauce'} and not(a!=PEANUT and 'Beans' in P(s)),f'{name}: peanuts or beans with {a}')
    want(not P(dish_art(name,88,1,allergy=(SHELL,)))&{'Shrimp','Dried shrimp'},name+': shrimp with the shellfish card')
    want(not P(dish_art(name,88,1,allergy=('No egg',)))&{'Egg','Omelette'},name+': egg with No egg')
    want(not P(dish_art(name,88,1,diet=VEGGIE))&{'Meat','Chicken','Beef','Shrimp','Dried shrimp','Egg','Omelette','Skewers'},name+': meat in a vegetarian profile')
    want(not dish_art(name,88,1,diet=('No spice',)) or food.pal(1)['chili'] not in dish_art(name,88,1,diet=('No spice',)),name+': chili for No spice')
for name in NAMES:
    for z in(56,72,88,104):
        L=[re.sub(r' data-(meat|spice)="[^"]*"','',x) for x in(dish_art(name,z,1,spice=k) for k in SPICE) if x];want(len(set(L))==len(L),f'{name} {z}: two spice levels share one picture')
for name in NAMES:
    t=tip(name)[0].lower()
    for w,cards in(('fish sauce',['No fish sauce']),('soy sauce',['No soy sauce']),('oyster sauce',['No oyster sauce',SHELL]),('shrimp',[SHELL]),('peanut',[PEANUT,'No peanuts or beans']),('beans',['No peanuts or beans']),('tofu',['No soy sauce','No peanuts or beans']),('egg',['No egg'])):
        for a in cards:want(w not in t or not dish_art(name,88,1,allergy=(a,)),f'{name}: tip names {w}, card "{a}" still shows the picture')
        want(w not in t or tip(name)[1]=='allergy cards',f'{name}: tip names {w} but does not lead to the allergy cards')
for name in NAMES:
    p=P(dish_art(name,120,1));t=tip(name)[0].lower()
    for part,w in(('Peanuts','peanut'),('Peanut sauce','peanut'),('Dried shrimp','dried shrimp')):want(part not in p or w in t,f'{name}: {part} drawn but not named in the tip')
for m in('shrimp','seafood'):want(not dish_art('holy-basil',88,1,meat=m,allergy=(SHELL,)),m+' with the shellfish card')
want('Ice' not in P(dish_art('watermelon-shake',120,1,ice='no ice')),'ice in no ice');want(dish_art('pad-see-ew',88,1,allergy=('No egg',)),'pad see ew without egg has a picture')
# tone colours: every colour of the protein and extra drawings too
src=open('check.py').read();i=src.index('T={1:');j=src.index('def parts');ns={'math':__import__('math')};exec('bad=[];'+src[i:j],ns)
for dk in(0,1):
    H=set()
    for name in (*NAMES,*PLAIN):H|=set(re.findall(r'#[0-9a-f]{6}',dish_art(name,120,dk)+dish_art(name,72,dk)))
    for m in MEAT:H|=set(re.findall(r'#[0-9a-f]{6}',dish_art('holy-basil',120,dk,meat=m,spice='very spicy',extras=['Thai omelette'])))
    for h in H:
        for t,c in ns['T'][dk].items():
            d=ns['math'].dist(ns['lab'](h),ns['lab'](c));want(d>=18,f'{"dark" if dk else "light"} {h} ({next((a for a,b in food.pal(dk).items() if b==h),"?")}) is {d:.0f} from {t}')
print(f'{n} checks, {len(bad)} failed');print('\n'.join(sorted(set(bad))[:30]));sys.exit(bool(bad))
