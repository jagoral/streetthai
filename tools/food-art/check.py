"""python3 check.py : honesty, Paper-safe SVG and tone-colour distance for every drawing. Exit 1 on a failure."""
import re,sys,math
import food as A
bad=[];T={1:dict(low='#87a9ff',falling='#fbb53f',high='#7ae399',rising='#da85c9'),0:dict(low='#384da9',falling='#643404',high='#2a753f',rising='#9e478f')}
def lab(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];c=[v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4 for v in c]
    x=(.4124*c[0]+.3576*c[1]+.1805*c[2])/.95047;y=.2126*c[0]+.7152*c[1]+.0722*c[2];z=(.0193*c[0]+.1192*c[1]+.9505*c[2])/1.08883
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return 116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))
def parts(s):return set(re.findall(r'data-n="([^"]+)"',s))
D=dict(basil=[dict(spice=i,egg=e,on_rice=r) for i in range(4) for e in(0,1) for r in(0,1)],papaya=[dict(spice=i,nuts=n,shrimp=h) for i in range(4) for n in(0,1) for h in(0,1)],shake=[dict(ice=i) for i in(0,1,2)],omelette=[{}],padthai=[dict(shrimp=h,egg=e,nuts=n) for h in(0,1) for e in(0,1) for n in(0,1)],chicken=[{}],noodle=[{}],satay=[dict(satnuts=n) for n in(0,1)],curry=[dict(spice=i) for i in range(4)],panang=[dict(spice=i) for i in range(4)],khaosoi=[dict(spice=i) for i in range(4)],padseeew=[dict(egg=e) for e in(0,1)],stickyrice=[{}],mangoshake=[dict(ice=i) for i in(0,1,2)],tomkha=[dict(spice=i) for i in range(4)],tomyum=[dict(spice=i,shrimp=h) for i in range(4) for h in(0,1)])
near={}
for st in ['']:
  for d,V in D.items():
    for k in V:
      for size in(56,88,120):
        for dk in(1,0):
          s=A.art(d,size,dk,**{('nuts' if a=='satnuts' else a):b for a,b in k.items()});w=f'{st} {d} {size} {k}';p=A.pal(dk);n=parts(s)
          for x in re.findall(r'class=|filter|mask|clip-path|<image|url\(|<style| id=',s):bad.append(f'{w}: {x}')
          if s.count('<g')!=s.count('</g>'):bad.append(w+': unbalanced g')
          if 'spice' in k:
              g=re.search(r'<g data-n="Chili">(.*?)(?=<g data-n)',s+'<g data-n',re.S);body=g[1] if g else ''
              red=p['chili'] in body or (d=='basil' and p['chili'] in s)
              if bool(k['spice'])!=red:bad.append(w+': chili does not match the order')
              c=body.count('<g transform')
              if c!=(A.HEAT if size>=A.SMALL else A.FEW)[k['spice']]:bad.append(f'{w}: {c} chilies')
          for key,name in(('egg','Egg'),('satnuts','Peanut sauce'),('nuts','Peanuts'),('shrimp','Dried shrimp' if d=='papaya' else 'Shrimp')):
              if key in k and k[key]==0 and name in n:bad.append(f'{w}: {name} drawn')
              if key in k and k[key] and name not in n and not(size<A.SMALL and name=='Dried shrimp'):bad.append(f'{w}: {name} missing')
          for h in set(re.findall(r'#[0-9a-f]{6}',s)):
              for t,c in T[dk].items():
                  e=math.dist(lab(h),lab(c));k2=(dk,h,t)
                  if e<30:near[k2]=(math.floor(e*10)/10,next((a for a,b in p.items() if b==h),'?'))
for (dk,h,t),(e,n) in sorted(near.items(),key=lambda x:x[1]):print('dark ' if dk else 'light',n,h,'is',e,'from',t);bad+= [f'{n} {h} too close to {t}'] if e<18 else []
print('\n'.join(sorted(set(bad))) or 'OK');sys.exit(bool(bad))
