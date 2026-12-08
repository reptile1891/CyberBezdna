"""Pack NEON DIVE's original station sprites and bake the station's pixel tiles.

Pass the original six-sprite art sheet when rebuilding. The running game only
uses the resulting PNGs and frame metadata.
"""
import json
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

OUT = Path(__file__).resolve().parents[1] / 'src/art/metro-pilot'
rng = random.Random(2186)
frames = {}


def add(key, width, height):
    frames[key] = Image.new('RGBA', (width, height))
    return ImageDraw.Draw(frames[key])


def keyed(cell):
    px = cell.load()
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, _ = px[x, y]
            if r > 135 and b > 125 and min(r,b) - g > 85:
                px[x, y] = (0, 0, 0, 0)
    return cell.crop(cell.getbbox())


sheet = Image.open(sys.argv[1]).convert('RGBA')
cuts = {
    'car': (0, 0, 570, 480), 'gates': (570, 0, 1061, 480), 'bench': (1061, 0, 1536, 480),
    'ticket': (0, 480, 530, 1024), 'power': (530, 480, 1030, 1024), 'column': (1030, 480, 1536, 1024)
}
sizes = {'car': (318, 95), 'gates': (93, 46), 'bench': (94, 49), 'ticket': (63, 63), 'power': (63, 63), 'column': (30, 65)}
for key, crop in cuts.items():
    img = keyed(sheet.crop(crop)).resize(sizes[key], Image.Resampling.LANCZOS)
    img.putalpha(img.getchannel('A').point(lambda alpha: 255 if alpha >= 138 else 0))
    frames[key] = img
frames['wreck'] = ImageEnhance.Color(frames['car']).enhance(.50)
frames['wreck'] = ImageEnhance.Brightness(frames['wreck']).enhance(.75)
d = ImageDraw.Draw(frames['wreck'])
d.polygon([(200, 21), (235, 21), (243, 29), (237, 58), (207, 54)], fill='#181e29', outline='#59424a')
d.line((232, 24, 224, 34, 226, 42, 211, 52), fill='#9a6781', width=2)
d.line((207, 28, 211, 33, 215, 30, 219, 34), fill='#f692bb')

d = add('barrier', 64, 46)
d.polygon([(0, 13), (11, 6), (57, 6), (63, 13), (63, 43), (0, 43)],
          fill='#3c4554', outline='#0e1a27')
d.line((2, 13, 61, 13), fill='#84919a', width=2)
d.rectangle((5, 18, 58, 31), fill='#2c323b', outline='#141b25')
for x in range(5, 54, 11):
    d.line((x, 30, x+8, 19), fill='#ba9362', width=4)
d.line((5, 35, 57, 35), fill='#637788')

for mode in ('front', 'pipes', 'pylon', 'base'):
    d = add('wall-' + mode, 32, 63)
    d.rectangle((0, 0, 31, 62), fill='#263346')
    d.rectangle((0, 3, 31, 12), fill='#36475b')
    d.line((0, 4, 31, 4), fill='#637489', width=2)
    d.line((0, 13, 31, 13), fill='#0b1626', width=4)
    d.rectangle((0, 18, 31, 50), fill='#344253', outline='#172233')
    d.line((0, 18, 31, 18), fill='#516477')
    if mode == 'pylon':
        d.rectangle((5, 1, 26, 58), fill='#4e5e70', outline='#131e2d')
        d.line((7, 3, 7, 56), fill='#83949d', width=2)
        d.line((24, 5, 24, 56), fill='#2a3649', width=2)
        for y in (10,25,40):
            d.rectangle((10, y, 20, y+5), fill='#303f51', outline='#596b7d')
    elif mode == 'pipes':
        for y,v in ((23,'#735969'),(34,'#567282')):
            d.line((0, y, 31, y), fill='#131b2b', width=8)
            d.line((0, y-1, 31, y-1), fill=v, width=4)
            d.line((0, y-2, 31, y-2), fill='#8298a7')
        d.rectangle((16, 20, 19, 38), fill='#506577', outline='#6b8090')
    else:
        d.rectangle((3, 21, 28, 45), fill='#2d3d4d', outline='#202b3d')
        d.line((6, 22, 24, 22), fill='#536475')
        for x,y in [(8,25),(24,26),(8,40),(24,41)]:
            d.point((x,y), fill='#8393a0')
    if mode != 'pylon':
        d.rectangle((0, 52, 31, 60), fill='#162537')
        d.line((0, 52, 31, 52), fill='#4c6176', width=2)
    d.line((0, 62, 31, 62), fill='#0b131e')

d = add('side', 32, 32)
d.rectangle((0, 0, 31, 31), fill='#132237')
d.rectangle((2, 0, 24, 31), fill='#3a4b61')
d.line((3, 0, 3, 31), fill='#657788', width=2)
d.line((24, 0, 24, 31), fill='#728595', width=2)
d.line((4, 2, 23, 2), fill='#253445', width=2)
d.point((20, 26), fill='#91a5a9')

d = add('partition', 32, 44)
d.rectangle((0, 0, 31, 43), fill='#1a2a3d', outline='#0e1724')
d.rectangle((1, 1, 30, 11), fill='#5a6c7d')
d.line((2, 3, 29, 3), fill='#84949f')
d.line((0, 12, 31, 12), fill='#131f2d', width=2)
d.rectangle((3, 14, 28, 38), fill='#303f52', outline='#4f6273')
d.rectangle((6, 18, 25, 30), fill='#263444')
d.line((7, 21, 24, 21), fill='#617988')
d.line((5, 38, 26, 38), fill='#111d2a', width=3)
d.point((7, 33), fill='#d9976f')

d = add('platform-ramp', 32, 32)
d.rectangle((1, 2, 30, 30), fill='#344451', outline='#182232')
for y in range(5,31,5):
    d.line((4, y, 27, y), fill='#1b2c3a', width=2)
    d.line((4, y-1, 27, y-1), fill='#6b8089')
d.rectangle((0, 0, 3, 31), fill='#6e685a')
d.rectangle((28, 0, 31, 31), fill='#6e685a')

d = add('wet', 110, 53)
outline = [(1,25),(9,14),(24,13),(37,5),(54,8),(80,1),(107,10),(109,25),(98,37),
           (72,41),(62,48),(36,52),(13,42)]
d.polygon(outline, fill=(9, 21, 33, 160), outline=(81,105,126,150))
for k in range(28):
    y=rng.randrange(12,43)
    x=rng.randrange(17,79)
    d.line((x,y,x+rng.randrange(2,13),y),fill=rng.choice(((69,141,175,125),(122,119,164,85),(157,81,138,86))))
d.line((26,31,49,31,66,33,83,33), fill=(92,168,194,104), width=2)

d = add('rubble', 61, 35)
for _ in range(13):
    x,y=rng.randint(3,56),rng.randint(2,30)
    col=rng.choice(['#69747e','#6d6171','#4b5a68','#444b55','#8b7c73'])
    d.polygon([(x-2,y+2),(x,y-1),(x+3,y),(x+3,y+3),(x+1,y+4)], fill=col, outline='#1b2835')
    d.point((x,y),fill='#89929a')

d = add('queue', 96, 25)
for x in (4,36,68):
    d.line((x, 20, x+22, 20), fill='#806d58', width=2)
    d.polygon([(x+7,2),(x+15,2),(x+15,8),(x+19,8),(x+11,16),(x+3,8),(x+7,8)], fill='#9d8261')

d = add('grate', 49, 47)
d.rectangle((1, 1, 47, 45), fill='#1f2c3e', outline='#566c7f')
for x in (4, 27):
    for y in range(4,44,5):
        d.line((x,y,x+17,y), fill='#4a6074', width=2)
        d.line((x,y+2,x+17,y+2), fill='#121e2c', width=2)
d.line((24, 3, 24, 43), fill='#607685')

d = add('conduit', 88, 52)
for y,tone in ((13,'#537282'),(21,'#85646d'),(29,'#536782')):
    coords=[(1, y+4),(19,y+4),(25,y),(62,y),(70,y+8),(86,y+8)]
    d.line(coords, fill='#111929', width=6)
    d.line(coords, fill=tone, width=3)
for x in (27,55,76):
    d.rectangle((x, 10, x+3, 37), fill='#43576b', outline='#687f91')
    d.point((x+1, 12), fill='#c2a8b8')

d = add('shadow', 96, 25)
for y in range(19):
    d.line((0,y,95,y),fill=(6,10,19,136-round(y*6.4)))

atlas = Image.new('RGBA',(768,512))
layout = {}
x=y=1
row=0
for name,img in frames.items():
    w,h=img.size
    if x+w>=atlas.width:
        x,y,row=1,y+row+2,0
    layout[name]={'frame':dict(x=x,y=y,w=w,h=h)}
    atlas.alpha_composite(img,(x,y))
    x+=w+2
    row=max(row,h)
atlas=atlas.crop((0,0,atlas.width,y+row+1))
atlas.save(OUT/'station-props.png',optimize=True)
(OUT/'station-props.json').write_text(json.dumps({'frames':layout},separators=(',',':'))+'\n')

def stone(base, variant, veining=True):
    im=Image.new('RGB',(32,32),base)
    d=ImageDraw.Draw(im)
    for _ in range(117):
        x,y=rng.randrange(32),rng.randrange(32)
        tone=rng.choice((-7,-4,-2,2,4,8))
        d.point((x,y),fill=tuple(c+tone for c in base))
    if veining and variant in (0,2):
        tone=tuple(c + (10 if variant==0 else -9) for c in base)
        d.line((0, 0, 31, 0),fill=tone)
        d.line((0, 1, 31, 1),fill=tuple(c-6 for c in base))
        if variant==2:
            d.line((5,26,10,25,14,20,20,20),fill='#54616b')
            d.line((5,27,10,26,14,21,20,21),fill='#253040')
    if variant in (3,6):
        d.line((4,6,9,7),fill=tuple(c+8 for c in base))
        d.line((25,22,28,21,31,22),fill=tuple(c-8 for c in base))
        d.point((13,26),fill='#796360')
    return im

palette = [(29,32,40),(23,29,39),(45,51,60),(45,48,57),(38,47,63),(52,50,59),(37,44,52)]
floor = Image.new('RGB',(32*8,32*7))
for group,base in enumerate(palette):
    for v in range(8):
        im=stone(base,v,group>=4)
        d=ImageDraw.Draw(im)
        if group==0:
            d.rectangle((0,2,31,30), fill='#242b33')
            for x in (2,18):
                d.rectangle((x,3,x+4,28),fill='#4e4848',outline='#30313b')
                d.line((x+1,7,x+1,25),fill='#5b5151')
            for y in (8,22):
                d.line((0,y,31,y),fill='#1d2534',width=7)
                d.line((0,y-1,31,y-1),fill='#778896',width=2)
                d.line((0,y+1,31,y+1),fill='#3b4e60',width=2)
            for x in (4,20):
                for y in (10,24):
                    d.point((x,y),fill='#a49381')
        if group==1:
            d.rectangle((0,27,31,31),fill='#1a2433')
            for x in (4,21):
                d.line((x,26,x+3,30),fill='#403f49')
        if group==2:
            d.line((0,1,31,1),fill='#202c3b',width=3)
            d.line((0,5,31,5),fill='#9a9190',width=2)
            for x in range(-5,32,8):
                d.line((x,15,x+7,7),fill='#b2946b' if v%4 else '#806f5a',width=3)
            d.line((0,18,31,18),fill='#151f2d',width=2)
            d.line((0,20,31,20),fill='#627081')
        if group==3:
            d.rectangle((1,0,30,31),fill='#404754',outline='#252d3b')
            d.line((0,0,31,0),fill='#687783')
            for y in (6,13,20,27):
                d.line((3,y,28,y),fill='#303b49')
                d.line((3,y+1,28,y+1),fill='#53616d')
            d.line((2,2,2,30),fill='#977c59')
            d.line((29,2,29,30),fill='#977c59')
        if group==5:
            d.line((0,31,31,31),fill='#292737')
            if v in (1,4,5):
                d.line((0,28,31,28),fill='#69606e')
                d.line((0,29,31,29),fill='#45404e')
        if group==6:
            d.rectangle((0,0,31,31),outline='#212f3d')
            d.line((1,1,30,1),fill='#576773')
            for y in range(5,30,5):
                d.line((2,y,29,y),fill='#2c3948')
                d.line((2,y+1,29,y+1),fill='#4c5860')
        floor.paste(im,(v*32,group*32))
floor.save(OUT/'station-tiles.png',optimize=True)
