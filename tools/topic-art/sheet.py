"""python3 sheet.py [name ...]: writes sheet.html, every picture at the sizes of the app in both themes, to compare them by eye."""
import pathlib,sys
from export import file
from parts import colours
from pictures import TOPICS,WAYS_IN,WORD_SETS
drawn={**TOPICS,**WORD_SETS,**WAYS_IN};names=sys.argv[1:] or list(drawn)
SIZES=((250,48,'large'),(112,28,'large'),(56,16,'small'),(44,12,'small'))
def one(name,size,round_,which):
    s=file(drawn[name]);inside=s.split(f'<symbol id="{which}" viewBox="0 0 160 160">')[1].split('</symbol>')[0]
    return f'<svg viewBox="0 0 160 160" width="{size}" style="border-radius:{round_}px">{inside}</svg>'
def theme(dark):
    look=';'.join(f'--picture-{k}:{v}' for k,v in colours(dark).items())
    row=lambda *sizes:'<p>'+''.join(one(n,*size) for n in names for size in sizes)+'</p>'
    return f'<section style="background:{"#060607" if dark else "#f9f7f7"};{look}">{row(SIZES[3])}{row(SIZES[2])}{row(*SIZES[:2])}</section>'
target=pathlib.Path(__file__).with_name('sheet.html')
target.write_text('<!doctype html><meta charset="utf-8"><style>body{margin:0}section{padding:20px}p{display:flex;flex-wrap:wrap;gap:14px;align-items:end;margin:0 0 20px}</style>'+theme(0)+theme(1))
print(target)
