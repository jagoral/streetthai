"sketch only: the plates of a lighter meal, each wish alone and together"
import itertools,pathlib,app,food
out=app.APP/'sketch';out.mkdir(exist_ok=True)
def subsets(w):return [c for n in range(len(w)+1) for c in itertools.combinations(w,n)]
for meat in('minced pork','chicken','crispy pork','beef','shrimp'):
    for ask in subsets(('less-rice','more')):
        food.ASK.clear();food.ASK.update(ask)
        (out/('-'.join(['pad-kra-pao',meat.replace(' ','-'),*ask])+'.svg')).write_text(app.file(app.layers('holy-basil',True,meat=meat)))
for ask in subsets(('fewer','greens','more')):
    food.ASK.clear();food.ASK.update(ask)
    (out/('-'.join(['pad-thai',*ask])+'.svg')).write_text(app.file({'always':app.drawing('pad-thai',88,{'shrimp':True})}))
