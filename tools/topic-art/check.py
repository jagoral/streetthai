"""python3 check.py: the rules that every picture keeps. It ends with 1 when one is broken."""
import re,sys,math,gzip
from export import file
from parts import colours,whole
from pictures import TOPICS,WAYS_IN,WORD_SETS
T={1:dict(low='#87a9ff',falling='#fbb53f',high='#7ae399',rising='#da85c9'),0:dict(low='#384da9',falling='#643404',high='#2a753f',rising='#9e478f')}
def lab(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];c=[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
    x=(.4124*c[0]+.3576*c[1]+.1805*c[2])/.95047;y=.2126*c[0]+.7152*c[1]+.0722*c[2];z=(.0193*c[0]+.1192*c[1]+.9505*c[2])/1.08883
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return 116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))
LARGEST=dict(raw=12_500,gzip=2_600)   # as in apps/web/tests/precache-size.test.ts
bad=[];drawn={**TOPICS,**WORD_SETS,**WAYS_IN}
for name,picture in drawn.items():
    s=file(picture).encode();size=dict(raw=len(s),gzip=len(gzip.compress(s,9)))
    print(f"{name:16} {size['raw']:6} bytes, {size['gzip']} compressed")
    bad+=[f'{name}: {size[k]} bytes {k}, more than {most}' for k,most in LARGEST.items() if size[k]>most]
    for small in(False,True):
        body=whole(picture,small);shapes=len(re.findall('<(path|circle|ellipse|rect)',body))
        bad+=[f'{name}: {x}' for x in re.findall(r'<text|<image|<filter|<mask|<style|class=|url\(| id=|NaN|None|nan',body)]
        if small and shapes>45:bad.append(f'{name}: {shapes} shapes in the small drawing')
        if body.count('<g')!=body.count('</g>'):bad.append(f'{name}: a group is not closed')
        for dark in(0,1):
            c=colours(dark);painted=re.sub(r'var\(--picture-(\w+)\)',lambda m:c[m[1]],body)
            for h in set(re.findall(r'#[0-9a-f]{6}',painted)):
                for tone,t in T[dark].items():
                    if math.dist(lab(h),lab(t))<18:bad.append(f'{name}, {"dark" if dark else "light"}: {h} looks like the {tone} tone')
print('\n'.join(sorted(set(bad))) or f'OK, {len(drawn)} pictures');sys.exit(bool(bad))
