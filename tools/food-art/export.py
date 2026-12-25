"""python3 export.py: writes drawings/<dish>-<theme>.svg, the usual version of every dish."""
import os
from art import NAMES,PLAIN,dish_art
here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'drawings')
for name in (*NAMES,*PLAIN):
    for theme,dark in(('light',False),('dark',True)):
        with open(os.path.join(here,f'{name}-{theme}.svg'),'w') as f:
            f.write(dish_art(name,200,dark).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1)+'\n')
