"""python3 export.py: writes one file per picture of a Topic, a Word Set or a way in to Phrases into the app, the list of them, and the colours of both themes."""
import pathlib,re
from parts import *
from pictures import TOPICS,WAYS_IN,WORD_SETS
APP=pathlib.Path(__file__).resolve().parents[2]/'apps/web/src/features/topics/pictures'
def file(picture):
    draw=lambda name,small:f'<symbol id="{name}" viewBox="0 0 160 160">{whole(picture,small)}</symbol>'
    s='<svg xmlns="http://www.w3.org/2000/svg">'+draw('large',False)+draw('small',True)+'</svg>\n'
    return re.sub(r'(\.\d*?)0+(?=[^\d])',lambda m:'' if m[1]=='.' else m[1],s.replace('/2000/','/@/')).replace('/@/','/2000/')
def css():
    block=lambda who,dark:who+' {\n'+''.join(f'  --picture-{k}: {v};\n' for k,v in colours(dark).items())+'}\n'
    return '/* Written by tools/topic-art/export.py. */\n'+block(':root,\n.light',0)+'\n'+block('.dark',1)
def index(names):
    "the app imports each file by name, because Bun, which runs some tests, has no import.meta.glob"
    word=lambda n:re.sub('-(.)',lambda m:m[1].upper(),n)
    key=lambda n:word(n) if word(n)==n else f'"{n}": {word(n)}'
    lines=[f'import {word(n)} from "./{n}.svg?url&no-inline";' for n in sorted(names)]
    return '/** Written by tools/topic-art/export.py: the file of each Topic, Word Set and way in to Phrases that has a picture. */\n'+'\n'.join(lines)+'\n\nexport const pictureFiles: Readonly<Record<string, string>> = {\n'+''.join(f'  {key(n)},\n' for n in sorted(names))+'};\n'
if __name__=='__main__':
    for old in APP.glob('*.svg'):old.unlink()
    drawn={**TOPICS,**WORD_SETS,**WAYS_IN}
    for name,picture in drawn.items():(APP/f'{name}.svg').write_text(file(picture))
    (APP/'colours.css').write_text(css());(APP/'files.ts').write_text(index(drawn))
