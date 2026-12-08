"""Repaint existing animation frames in the art direction of the new rooms."""
from pathlib import Path
import json

from PIL import Image

root=Path(__file__).resolve().parents[1]/'src/art'
out=root/'architecture'
palettes={
    'metro': (4,8,13), 'metro-pilot': (5,8,14), 'slums': (11,4,10),
    'iron': (9,6,3), 'rot': (4,9,7), 'data': (4,8,16), 'zero': (11,6,17)
}
for biome,cast in palettes.items():
    source=Image.open(root/biome/'motion.png').convert('RGBA')
    animated=json.loads((root/biome/'motion.json').read_text())['frames']
    result=source.copy()
    src=source.load()
    dst=result.load()
    for name,value in animated.items():
        frame=value['frame']
        lo_x,lo_y,w,h=(frame[key] for key in ('x','y','w','h'))
        # Keep readability of timed attacks, transformation flashes and UI markers.
        flare=any(key in name for key in ('windup','/attack','death','hurt','phase'))
        for y in range(lo_y,lo_y+h):
            for x in range(lo_x,lo_x+w):
                r,g,b,a=src[x,y]
                if a<36:
                    continue
                high,low=max(r,g,b),min(r,g,b)
                l=(r*3+g*6+b)//10
                chroma=high-low
                if flare and high>=205:
                    continue
                if l<32:
                    gain=.87
                elif l<=116:
                    gain=1.025
                else:
                    gain=.94 if chroma>58 else .86
                edge=(y==lo_y or src[x,y-1][3]<32) and 26<l<145 and a>=200
                front=2 if edge and (x+y)%5 else 0
                channels=[min(255,max(0,round(c*gain+(l-c)*(.12 if l>100 else .025)
                       +t*(.55 if l<132 else .15)+front))) for c,t in zip((r,g,b),cast)]
                dst[x,y]=(*channels,a)
    result.save(out/f'actors-{biome}.png',optimize=True)
