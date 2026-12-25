"""StreetThai meal pictures: the one function the screens call.

    from art import dish_art
    dish_art('holy-basil',88,dark=True)                                                       # the dish list
    dish_art('holy-basil',104,True,meat='shrimp',spice='no chili',extras=['a fried egg'])     # an order

Returns one inline <svg> (inline attributes only: no classes, filters, masks, ids or files), or '' when no true picture exists.
'' is an answer, not an error: show the row or the order without a picture. Never show another dish instead.
Drawings live in food.py, words and tips in traits.py, sizes and motion in README.md."""
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import food,more,traits,dishes

NAMES={'holy-basil':'basil','omelette-rice':'omelette','papaya-salad':'papaya','pad-thai':'padthai','grilled-chicken':'chicken','boat-noodles':'noodle','chicken-satay':'satay','tom-kha':'tomkha',
 'tom-yum':'tomyum','green-curry':'curry','panang-curry':'panang','khao-soi':'khaosoi','pad-see-ew':'padseeew','mango-sticky-rice':'stickyrice','watermelon-shake':'shake','mango-smoothie':'mangoshake'}
# Drawn only as the app orders them: no choices, words or tips yet, and no picture with any card or diet (more.py).
PLAIN={'massaman-curry':'massaman','chicken-rice':'mangai','boat-noodles-pork':'boatpork','fried-rice':'friedrice','pork-leg-rice':'khamoo','grilled-pork-sticks':'mooping','chicken-biryani':'mokgai','rice-porridge':'jok','tom-yum-noodles':'tomyumnoodles','iced-tea':'icedtea',
 'larb':'larb','nam-tok':'namtok','rad-na':'radna','hoi-tod':'hoitod','sticky-rice':'stickypacket','morning-glory':'boong','kale-crispy-pork':'kanakrob','isan-sausage':'saikrok'}
SPICE={'no chili':0,'less spicy':1,'medium spicy':2,'very spicy':3}
MEAT=('minced pork','crispy pork','chicken','beef','shrimp','seafood','fish','tofu')
USUAL={'chicken':'chicken','noodle':'beef','satay':'chicken','tomkha':'chicken','tomyum':'shrimp','curry':'chicken','panang':'pork','khaosoi':'chicken','padseeew':'pork'}   # the only meat drawn in these dishes
SPICY={'basil':2,'papaya':2,'tomkha':1,'tomyum':2,'curry':2,'panang':1,'khaosoi':1}   # drawn when the order says nothing about spice
CHILI_ALWAYS={'chicken'}                                          # chili is in the dip
INVISIBLE={'extra large','no coriander','no MSG','less sweet','no sugar','eat here','takeaway'}   # true, but nothing to see
CORIANDER={'tomkha','tomyum','khaosoi'}
ICE={'no ice':0,'less ice':1,'normal ice':2}

PEANUT='Severe peanut allergy';SHELL='Shellfish, seafood or shrimp allergy';NUTS='Tree nut and cashew allergy'
VEGGIE={'Vegetarian, or jee (strict Thai vegan)','Vegetarian','vegetarian','jee','Jee (strict Thai vegan)'}
JEE={'jee','Jee (strict Thai vegan)'}   # no dairy: a shake may hold condensed milk
# An allergy card hides every dish whose usual recipe has it, seen or not (oyster sauce, shrimp paste). To be checked by the owner and a Thai cook.
USUALLY_HAS={PEANUT:{'papaya','padthai','satay','panang'},SHELL:{'basil','papaya','padthai','tomyum','curry','panang','khaosoi','padseeew'},NUTS:set()}
# Rule (owner, 2026-12-23): when a dish's tip names an ingredient, the card for it hides the picture. check_art.py tests this.
NEUTRAL={'High protein, for the gym','Lighter food, often healthier'}

def _picks(d,allergy,diet,c):
    "the drawing's own arguments, or None when no true picture exists"
    k={}
    meat=c.pop('meat',None);spice=c.pop('spice',None);extras=c.pop('extras',None);ice=c.pop('ice',None);k.update({x:int(bool(c.pop(x))) for x in('nuts','shrimp','egg','on_rice') if x in c})
    if c:return None
    if d=='basil':
        if meat is not None and meat not in MEAT:return None
        k['meat']=meat or 'minced pork';k.setdefault('on_rice',1)   # owner, 2026-12-23: holy basil shows rice
        if extras is None:k.setdefault('egg',int(meat is None and spice is None))
        else:k['egg']=int('a fried egg' in extras);k['omelette']=int('Thai omelette' in extras)
    elif meat is not None and meat!=USUAL.get(d):return None
    for x in extras or ():
        if x in INVISIBLE:
            if x=='no coriander' and d in CORIANDER:return None
        elif d!='basil' or x not in('a fried egg','Thai omelette'):return None
    if spice is not None:
        if spice not in SPICE:return None
        if d in SPICY:k['spice']=SPICE[spice]
        elif SPICE[spice] or d in CHILI_ALWAYS:return None
    elif d in SPICY:k['spice']=SPICY[d]
    if ice is not None:
        if d not in('shake','mangoshake') or ice not in ICE:return None
        k['ice']=ICE[ice]
    for a in allergy:
        if a in USUALLY_HAS:
            if d in USUALLY_HAS[a]:return None
        elif a=='No peanuts or beans':
            if d in('papaya','satay','stickyrice','panang') or k.get('meat')=='tofu':return None
            if d=='padthai':return None
        elif a=='No egg':
            if d in('omelette','khaosoi') or k.get('egg') or k.get('omelette'):return None
            if d=='padthai':return None
            if d=='padseeew':k['egg']=0
        elif a=='No soy sauce':
            if d in('padseeew','padthai','basil','noodle','omelette'):return None
        elif a=='No fish sauce':
            if d in('papaya','chicken','padthai','omelette','basil'):return None
        elif a=='No oyster sauce':
            if d in('padseeew','basil'):return None
        else:return None
    for x in diet:
        if x in VEGGIE:
            if d not in('shake','mangoshake','stickyrice') or (x in JEE and d!='stickyrice'):return None
        elif x=='No spice':
            if d in CHILI_ALWAYS:return None
            if d in SPICY:
                if spice not in(None,'no chili'):return None
                k['spice']=0
        elif x not in NEUTRAL:return None
    return k

def _accepts(d):
    v=getattr(food,d).__code__;return v.co_varnames[:v.co_argcount]

def dish_art(name,size,dark=True,allergy=(),diet=(),**choices):
    """name: a key of NAMES. size: px, plate included. dark: the theme.
    choices, in the words of the order: meat, spice ('no chili' | 'less spicy' | 'medium spicy' | 'very spicy'), extras (list), ice ('no ice' | 'less ice' | 'normal ice'),
    and True/False for nuts and shrimp (papaya salad, pad thai), egg (pad thai, pad see ew), on_rice (holy basil).
    allergy: names of the ticked cards. diet: what is ticked in What suits you. A word this file does not know returns ''."""
    if name in PLAIN:return '' if allergy or diet or choices else more.art(PLAIN[name],size,dark).replace('<svg ','<svg aria-hidden="true" ',1)
    d=NAMES.get(name)
    if not d:return ''
    k=_picks(d,(allergy,) if isinstance(allergy,str) else allergy,(diet,) if isinstance(diet,str) else diet,dict(choices))
    if k is None or any(x not in _accepts(d) for x in k):return ''
    said=''.join(f' data-{w}="{k[w]}"' for w in('meat','spice') if w in k)   # motion.js reads these to know what changed
    return food.art(d,size,dark,**k).replace('<svg ',f'<svg aria-hidden="true"{said} ',1)

def words(name):
    "(sentence, traits) for the list row"
    return traits.DISH[NAMES[name]]
def tip(name):
    "(tip, the order word or 'allergy cards' that answers it, or None)"
    return traits.TIP[NAMES[name]]
