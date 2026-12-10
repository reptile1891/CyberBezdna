"""Pack the six-row original Erebus architecture sheet, retaining the scale of its doors."""
from pathlib import Path
import json
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parents[1] / 'src/art/architecture'
src = Image.open(root/'source/erebus-bays.png').convert('RGB')
sheet = Image.new('RGBA',(3*82*4+164,6*46))
frames = {}
for row, biome in enumerate(('metro','slums','iron','rot','data','zero')):
    top, bottom = round(src.height*row/6)+3, round(src.height*(row+1)/6)-3
    def divider(x):
        return sum(1 for y in range(top,bottom,2) if (lambda c:c[0]>165 and c[2]>150 and c[1]<85)(src.getpixel((x,y))))
    edges = [0]+[max(range(int(src.width*(i/3-.07)),int(src.width*(i/3+.07))),key=divider) for i in (1,2)]+[src.width]
    for col in range(3):
        tile = src.crop((edges[col]+3,top,edges[col+1]-3,bottom)).resize((54,44),Image.Resampling.BOX)
        bay = Image.new('RGB',(80,44))
        bay.paste(tile,(13,0))
        bay.paste(tile.crop((0,0,13,44)).transpose(Image.Transpose.FLIP_LEFT_RIGHT),(0,0))
        bay.paste(tile.crop((41,0,54,44)).transpose(Image.Transpose.FLIP_LEFT_RIGHT),(67,0))
        for phase in range(4):
            art=bay.copy()
            for y in range(44):
                for x in range(80):
                    r,g,b=bay.getpixel((x,y))
                    if r>155 and b>150 and g<70:
                        art.putpixel((x,y),(46,33,57))
                    elif max(r,g,b)>130 and max(r,g,b)-min(r,g,b)>45 and (x//9+y//6+phase)%4==0:
                        art.putpixel((x,y),tuple(min(255,int(c*1.14)+4) for c in (r,g,b)))
            x=(col*4+phase)*82+1
            y=row*46+1
            sheet.paste(art,(x,y))
            frames[f'{biome}-{col}-{phase}']={'frame':dict(x=x,y=y,w=80,h=44)}
quays = Image.open(root/'source/erebus-quays.png').convert('RGB')
for i,biome in enumerate(('metro','slums','iron','rot','data','zero')):
    col,row = i%2,i//2
    box = (col*quays.width//2+5,row*quays.height//3+4,
           (col+1)*quays.width//2-5,(row+1)*quays.height//3-4)
    ledge=quays.crop(box).resize((80,38),Image.Resampling.BOX)
    x,y=3*82*4+1,i*46+1
    sheet.paste(ledge,(x,y))
    frames[biome+'-quay']={'frame':dict(x=x,y=y,w=80,h=38)}
    # Different receiving materials directly below the architecture.
    walk=Image.new('RGBA',(80,8))
    ink=ImageDraw.Draw(walk)
    ink.rectangle((0,0,79,2),fill=(14,11,24,155))
    if biome=='metro':
        ink.rectangle((0,3,79,5),fill='#685d46')
        for u in range(1,80,4):ink.point((u,4),fill='#b9a065')
    elif biome=='slums':
        ink.line((0,6,79,6),fill='#564455')
        for u in range(0,80,16):ink.line((u,3,u+1,6),fill='#292332')
    elif biome=='iron':
        for u in range(0,80,9):ink.polygon([(u,2),(u+4,2),(u+1,6),(u-2,6)], fill='#7f5a37')
    elif biome=='rot':
        for u in range(4,80,11):
            ink.line([(u,0),(u+3,3),(u+8,4),(u+10,7)],fill='#525636',width=2)
            ink.line([(u+3,3),(u+1,6)],fill='#778248')
    elif biome=='data':
        for u in range(0,80,20):
            ink.line([(u,3),(u+9,3),(u+12,6),(u+17,6)],fill='#345667')
            ink.point((u+17,6),fill='#73b5ab')
    else:
        for u in range(1,80,17):ink.line([(u,1),(u+4,2),(u+8,5)],fill='#655672')
    x+=82
    sheet.paste(walk,(x,y))
    frames[biome+'-threshold']={'frame':dict(x=x,y=y,w=80,h=8)}
sheet.save(root/'erebus-bays.png',optimize=True)
(root/'erebus-bays.json').write_text(json.dumps({'frames':frames},separators=(',',':'))+'\n')
