"""Pack original environment art and paint the shared 32-pixel material tiles."""
import json
import random
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
folder = root / 'src/art/architecture'
folder.mkdir(exist_ok=True)
sources = {
    'metro': ['metro-surgery','metro-counter','metro-lift','metro-transformer','metro-gate','metro-pallet'],
    'slums-iron': ['slum-apartments','slum-stall','slum-bar-front','iron-press','iron-arm','iron-reactor'],
    'rot-data': ['rot-incubators','rot-bench','rot-nest','data-racks','data-hologram','data-mainframe'],
    'zero': ['zero-portal','zero-columns','zero-buttress','zero-pillars','zero-shards','zero-altar'],
    'room-modules': ['depot-carriage','foundry-turbine','slum-tenement','rot-vat-wall','data-chiller','zero-broken-ring']
}


def extract(sheet, index):
    w, h = sheet.size
    col, row = index % 3, index // 3
    panel = sheet.crop((col*w//3, row*h//2, (col+1)*w//3, (row+1)*h//2)).convert('RGBA')
    px = panel.load()
    w, h = panel.size
    marked = set()
    variants = [(x,0) for x in range(w)] + [(x,h-1) for x in range(w)] + [(0,y) for y in range(h)] + [(w-1,y) for y in range(h)]
    queue = deque(variants)
    while queue:
        x,y = queue.popleft()
        if not (0 <= x < w and 0 <= y < h) or (x,y) in marked:
            continue
        marked.add((x,y))
        r,g,b,_ = px[x,y]
        if r < 142 or b < 107 or g > min(r,b)-69:
            continue
        px[x,y] = (0,0,0,0)
        queue.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
    # Eliminate thin key halos and disconnected fragments from the next cell.
    for y in range(h):
        for x in range(w):
            r,g,b,a = px[x,y]
            if a and r > 216 and b > 163 and g < 75:
                px[x,y]=(0,0,0,0)
    mask=panel.getchannel('A')
    open_pixels={(x,y) for y in range(h) for x in range(w) if mask.getpixel((x,y))}
    groups=[]
    while open_pixels:
        todo=[open_pixels.pop()]
        for x,y in todo:
            for point in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if point in open_pixels:
                    open_pixels.remove(point)
                    todo.append(point)
        if len(todo)>35:
            groups.append(todo)
    if not groups:
        return
    keep=Image.new('L',(w,h))
    points=ImageDraw.Draw(keep)
    largest=max(groups,key=len)
    bounds=Image.new('L',(w,h))
    ImageDraw.Draw(bounds).point(largest,fill=255)
    left,top,right,bottom=bounds.getbbox()
    for part in groups:
        if len(part) >= len(largest)*.055 or any(left+4<x<right-4 and top+4<y<bottom-4 for x,y in part):
            points.point(part,fill=255)
    panel.putalpha(keep)
    return panel.crop(keep.getbbox())


sprites={}
for file, names in sources.items():
    source = folder / 'source' / f'{file}.png'
    if not source.exists():
        continue
    sheet=Image.open(source)
    for i,name in enumerate(names):
        art=extract(sheet,i)
        if art is None:
            continue
        w,h=art.size
        scale=min(176/w,140/h) if file == 'room-modules' else min(144/w,114/h)
        img=art.resize((round(w*scale),round(h*scale)),Image.Resampling.LANCZOS)
        img.putalpha(img.getchannel('A').point(lambda alpha: 255 if alpha >= 145 else 0))
        sprites[name]=img

station=root/'src/art/metro-pilot'
existing=json.loads((station/'station-props.json').read_text())['frames']
atlas=Image.open(station/'station-props.png')
for name in ('bench','power','car','ticket','gates','barrier','partition','wet','rubble','queue','conduit','shadow','side','wall-front','wall-pipes','wall-pylon','platform-ramp','grate'):
    frame=existing[name]['frame']; x,y,w,h=(frame[key] for key in ('x','y','w','h'))
    sprites['station-'+name]=atlas.crop((x,y,x+w,y+h))

lights=Image.new('RGBA',(144,108))
for y in range(108):
    for x in range(144):
        v=((x-72)/72)**2+((y-37)/70)**2
        if v<1:
            lights.putpixel((x,y),(255,255,255,round(104*(1-v)**2)))
sprites['lamp-glow']=lights

def hardware(frame, w, h):
    image=Image.new('RGBA',(w,h))
    sprites[frame]=image
    draw=ImageDraw.Draw(image)
    draw.rectangle((0,0,w-1,h-1),fill='#1d2531',outline='#0c1522',width=2)
    draw.rectangle((2,2,w-3,h-3),fill='#343d4a',outline='#686b72')
    return draw

d=hardware('factory-belt',160,44)
d.rectangle((5,9,154,35),fill='#201f2b',outline='#141926')
for x in range(7,154,10):
    d.rectangle((x,10,x+5,33),fill='#606169',outline='#2d313c')
    d.line((x+1,12,x+1,30),fill='#7c7265')
d.line((3,4,155,4),fill='#d09457',width=2)
d.line((3,38,155,38),fill='#7d553d',width=2)
for x in range(9,154,20):
    d.line((x,6,x+5,1),fill='#523d37',width=2)
    d.point((x,40),fill='#ffe4b2')

d=hardware('factory-laser',208,27)
d.line((3,13,204,13),fill='#713c52',width=4)
for x in range(7,202,15):
    d.line((x,21,x+7,17),fill='#a5825a',width=2)
for x in (4,197):
    d.rectangle((x,3,x+6,21),fill='#5a5766',outline='#25242a')
    d.line((x+2,4,x+2,17),fill='#dc8b9b',width=2)

d=hardware('factory-pad',96,70)
d.rectangle((7,7,88,62),fill='#283942',outline='#69747a')
for x in (9,83):
    d.line((x,11,x,57),fill='#6b777d',width=2)
for x in range(8,80,11):
    d.line((x,59,x+6,54),fill='#bd8c55',width=3)

roots=Image.new('RGBA',(126,100))
sprites['rot-roots']=roots
d=ImageDraw.Draw(roots)
rng=random.Random(137)
for index in range(25):
    x,y=rng.randint(9,115),rng.randint(11,95)
    end=(x,y)
    middle=(x//2+16,y//2+21)
    curve=[(59,50),(41+index%7*3,40+index%9*2),middle,end]
    width=rng.randint(2,7)
    d.line(curve,fill='#18232f',width=width+3,joint='curve')
    d.line(curve,fill=rng.choice(('#63435d','#724960','#725449','#4d3c54')),width=width,joint='curve')
    if width>3:
        d.line([(a-1,b-1) for a,b in curve[1:]],fill='#a96d78',width=1)
    if index%4==0:
        d.ellipse((x-2,y-2,x+2,y+2),fill='#b59972',outline='#634763')
for _ in range(11):
    x,y=rng.randint(43,70),rng.randint(40,66)
    d.ellipse((x,y,x+8,y+7),fill=rng.choice(('#514154','#7a5762','#986a7b')),outline='#32313d')

d=hardware('data-dock',76,59)
for x,y in ((8,11),(51,11),(8,40),(51,40)):
    d.line((x,y,x+13,y,x+17,y+4),fill='#6ba9ce',width=2)
    d.point((x+3,y-1),fill='#c0d8e2')

d=hardware('data-gate-pad',37,67)
d.rectangle((5,5,31,61),fill='#2b2944',outline='#4a6381')
for y in range(7,62,7):
    d.line((8,y,28,y),fill='#75588f')
    d.point((18,y+1),fill='#a78ec8')
d.line((3,4,3,62),fill='#76accb')
d.line((32,4,32,62),fill='#76accb')

circle=Image.new('RGBA',(220,198))
sprites['zero-mandala']=circle
d=ImageDraw.Draw(circle)
for p,color in ((8,'#67688c'),(14,'#897368'),(25,'#4d4a75'),(44,'#837474')):
    d.ellipse((p,p,219-p,197-p),outline=color,width=2)
d.polygon([(110,57),(157,128),(65,128)],outline='#9b826b',width=2)
d.line((110,36,110,162),fill='#645578')
d.line((44,99,176,99),fill='#645578')
for x,y in ((110,24),(26,99),(194,99),(110,174)):
    d.rectangle((x-5,y-3,x+5,y+3),outline='#a18b68')

# Fixed-scale furniture for clinical partitions, benches and server banks.
def module_art(name, size):
    image = Image.new('RGBA', size)
    sprites[name] = image
    return ImageDraw.Draw(image)

d = module_art('clinic-screen', (32, 54))
d.polygon([(2, 8), (9, 2), (25, 2), (30, 8), (30, 41), (4, 41)], fill='#182431')
d.line((3, 9, 29, 9), fill='#99b2b7', width=3)
d.polygon([(6, 11), (27, 11), (27, 36), (22, 38), (8, 37)], fill='#698b92')
for x, shade in [(8, '#455f6a'), (12, '#7b9da0'), (17, '#536d77'), (22, '#83a4aa'), (26, '#506a74')]:
    d.line((x, 12, x, 35), fill=shade, width=2)
d.line((4, 10, 4, 49), fill='#445164', width=3)
d.line((28, 10, 28, 49), fill='#495765', width=3)
d.line((1, 49, 8, 49), fill='#677982', width=3)
d.line((24, 49, 31, 49), fill='#677982', width=3)

d = module_art('clinic-storage', (54, 60))
d.rounded_rectangle((4, 1, 50, 56), radius=3, fill='#172632', outline='#626c7c', width=2)
d.rectangle((7, 5, 47, 16), fill='#708491')
d.line((8, 5, 46, 5), fill='#adb8bd', width=2)
for y in (18, 30, 42):
    d.rectangle((8, y, 46, y + 9), fill='#343f4e', outline='#586a79')
    d.rectangle((21, y + 2, 32, y + 4), fill='#90a2ad')
d.rectangle((11, 8, 18, 13), fill='#242f40')
d.point((14, 10), fill='#76e3ca')
d.rectangle((7, 56, 13, 59), fill='#343e4a')
d.rectangle((41, 56, 47, 59), fill='#343e4a')

d = module_art('clinic-trolley', (49, 40))
d.polygon([(4, 8), (11, 1), (44, 1), (48, 8), (44, 20), (4, 20)], fill='#293e49', outline='#8ca1a5', width=2)
d.rectangle((9, 9, 22, 15), fill='#85a7b0')
d.rectangle((11, 9, 20, 10), fill='#bac8c9')
d.rectangle((27, 8, 41, 16), fill='#466267')
for x in (29, 33, 37):
    d.line((x, 10, x, 13), fill='#b7d6cf')
d.rectangle((4, 20, 44, 29), fill='#475560', outline='#182232', width=2)
d.line((9, 28, 9, 37), fill='#777f87', width=3)
d.line((41, 28, 41, 37), fill='#777f87', width=3)
d.rectangle((6, 35, 13, 39), fill='#202531')
d.rectangle((38, 35, 45, 39), fill='#202531')

rack = sprites['data-racks']
rack_span = rack.width // 3
sprites['data-rack-tall'] = rack.crop((0, 0, rack_span + 1, rack.height))
sprites['data-rack-short'] = rack.crop((rack_span + 1, 0, rack_span * 2 + 1, rack.height))

d = module_art('slum-pilaster', (26, 74))
d.polygon([(2, 8), (9, 2), (25, 2), (25, 71), (2, 71)], fill='#2c2735', outline='#171927', width=2)
d.rectangle((7, 9, 23, 63), fill='#443448')
for y in (16, 29, 42, 55):
    d.line((6, y, 24, y), fill='#64535e')
    d.point((10 if y % 2 else 16, y + 3), fill='#78616b')
d.rectangle((3, 62, 25, 68), fill='#54434c', outline='#252834')
d.line((4, 67, 24, 67), fill='#786769')
d.line((4, 10, 4, 60), fill='#71808a', width=2)

d = module_art('rot-attachment', (100, 34))
for points in [[(3, 23), (25, 14), (44, 12), (56, 17), (78, 20), (96, 27)],
               [(15, 5), (24, 10), (40, 13), (55, 24), (63, 31)],
               [(57, 14), (77, 9), (82, 4)],
               [(30, 15), (30, 20), (19, 28), (12, 30)]]:
    d.line(points, fill='#242031', width=8, joint='curve')
    d.line(points, fill='#7b4c6e', width=4, joint='curve')
    d.line([(x, y-1) for x, y in points], fill='#a6758a', width=1)

atlas=Image.new('RGBA',(1024,1024))
frames={}
x=y=1
row=0
for name,img in sprites.items():
    w,h=img.size
    if x+w>=atlas.width:
        x,y,row=1,y+row+2,0
    frames[name]={'frame':dict(x=x,y=y,w=w,h=h)}
    atlas.alpha_composite(img,(x,y))
    x+=w+2
    row=max(row,h)
atlas=atlas.crop((0,0,atlas.width,y+row+1))
atlas.save(folder/'fixtures.png',optimize=True)
(folder/'fixtures.json').write_text(json.dumps({'frames':frames},separators=(',',':'))+'\n')

# A whole row of each material uses variations of the same slab, rather than checkerboard colors.
tones = [
    [(36,45,57),(51,53,60),(34,45,53),(48,50,62),(41,47,55)],
    [(45,38,53),(55,44,55),(36,39,49),(55,46,63),(47,36,49)],
    [(37,43,53),(54,46,40),(38,45,53),(49,47,50),(49,43,42)],
    [(33,47,51),(42,52,55),(37,46,50),(50,47,60),(47,43,54)],
    [(32,39,58),(43,44,66),(33,46,60),(47,43,65),(42,42,58)],
    [(38,35,59),(52,45,69),(43,37,62),(58,45,72),(47,39,61)]
]
def adjusted(base, n):
    return tuple(c+n for c in base)
def tile(seed, biome, group, variant, base):
    rng=random.Random(seed)
    img=Image.new('RGB',(32,32),base)
    d=ImageDraw.Draw(img)
    for _ in range(140 if biome!=3 else 90):
        d.point((rng.randrange(32),rng.randrange(32)),fill=adjusted(base,rng.choice((-7,-4,-1,2,5,8))))
    if group in (0,1,4):
        if variant % 3 in (0,1) or group == 1:
            d.line((0,0,31,0),fill=adjusted(base,11))
            d.line((0,1,31,1),fill=adjusted(base,-11))
        if variant in (3,6) or group==4:
            d.line((2,18,8,17,14,20,20,17,30,18),fill=adjusted(base,-11))
            d.line((2,19,7,18,13,21,19,18),fill=adjusted(base,10))
        if group==4:
            for _ in range(10):
                x,y=rng.randint(2,29),rng.randint(4,29)
                d.line((x,y,x+2,y),fill=adjusted(base,rng.randint(-10,14)))
        if biome==5 and group==1:
            d.line((0,7,23,7,31,15),fill='#735e5a',width=2)
            d.line((0,9,23,9,30,16),fill='#453b54')
        if biome==3 and group==4:
            d.line((0,22,6,25,11,17,16,19,31,8),fill='#625261',width=2)
            d.line((9,20,14,10,26,10),fill='#675b57')
    elif group==2:
        if biome in (0,1,2,3):
            d.rectangle((1,1,30,30), fill=adjusted(base,-7),outline=adjusted(base,23))
            for y in range(5,30,4):
                d.line((4,y,27,y),fill=adjusted(base,14))
                d.line((4,y+1,27,y+1),fill=adjusted(base,-15))
            for x in (3,28):
                d.point((x,7),fill=adjusted(base,27))
        else:
            d.line((0,10,31,10),fill=adjusted(base,-16),width=6)
            d.line((0,10,31,10),fill='#5595ac' if biome==4 else '#9c77bb')
            d.line((0,20,31,20),fill='#504d87' if biome==4 else '#73678e')
            if variant % 2:
                d.rectangle((4,5,8,15),fill='#2b3f53',outline='#51778b')
    else:
        d.line((0,8,31,8),fill=adjusted(base,-17),width=3)
        d.line((0,21,31,21),fill=adjusted(base,15))
        accent=['#a88c69','#9b6b82','#aa8155','#918761','#5b8296','#8c709f'][biome]
        for x in range(-4,32,8):
            d.line((x,18,x+7,10),fill=accent,width=2)
    return img
tiles=Image.new('RGB',(8*32,44*32))
for biome,colors in enumerate(tones):
    for g,base in enumerate(colors):
        for v in range(8):
            tiles.paste(tile(biome*10000+g*893+v*73,biome,g,v,base),(v*32,(biome*5+g)*32))
for v in range(8):
    depth=Image.new('RGB',(32,32),(13+v//3,11+v//4,27+v))
    d=ImageDraw.Draw(depth)
    rng=random.Random(9124+v)
    for x in range(3,30,7):
        y=rng.randint(0,20)
        d.line((x,y,x,31),fill=(28+v,18+v,46+v),width=rng.choice((1,2,3)))
        if v>3 and x%3!=0:
            d.line((x,y+6,x,min(y+14,31)),fill=(56+v,25,65+v))
    tiles.paste(depth,(v*32,30*32))
# Raised deck tops, toe-kicks and corner seams follow the four edges of the real wall.
foundation = [(31, 39, 49), (49, 39, 50), (36, 36, 42), (37, 47, 46), (31, 38, 57), (43, 35, 64)]
for biome, base in enumerate(foundation):
    for mask in range(16):
        slab = Image.new('RGB', (32, 32), base)
        d = ImageDraw.Draw(slab)
        d.line((0, 0, 31, 0), fill=adjusted(base, -9))
        d.line((0, 2, 31, 2), fill=adjusted(base, 6))
        d.line((0, 3, 0, 31), fill=adjusted(base, -8))
        for x, y in ((4, 5), (27, 5), (4, 26), (27, 26)):
            d.point((x, y), fill=adjusted(base, 15))
        if mask & 1:
            d.rectangle((0, 0, 31, 4), fill=adjusted(base, -11))
            d.line((0, 4, 31, 4), fill=adjusted(base, 20))
        if mask & 2:
            d.rectangle((27, 0, 31, 31), fill=adjusted(base, -9))
            d.line((27, 0, 27, 31), fill=adjusted(base, 15))
        if mask & 8:
            d.rectangle((0, 0, 4, 31), fill=adjusted(base, -9))
            d.line((4, 0, 4, 31), fill=adjusted(base, 15))
        if mask & 4:
            d.rectangle((0, 21, 31, 31), fill=adjusted(base, -9))
            d.line((0, 21, 31, 21), fill=adjusted(base, 22), width=2)
            d.line((0, 25, 31, 25), fill=adjusted(base, 5))
            d.line((0, 30, 31, 30), fill=adjusted(base, -13), width=2)
            d.rectangle((5, 24, 8, 27), fill=adjusted(base, -14))
            d.rectangle((23, 24, 26, 27), fill=adjusted(base, -14))
        i = 248 + biome * 16 + mask
        tiles.paste(slab, (i % 8 * 32, i // 8 * 32))

for v in range(8):
    slab = Image.new('RGB', (32, 32), (14, 11, 31))
    d = ImageDraw.Draw(slab)
    cut = 12 + v % 3 * 3
    d.polygon([(0, 0), (31, 0), (31, 9), (27, 9), (27, cut), (18, cut),
               (18, cut + 4), (7, cut + 4), (7, 9), (0, 9)], fill='#29223c')
    d.rectangle((0, 0, 31, 3), fill='#5a4b70')
    d.rectangle((0, 4, 31, 8), fill='#392f50')
    d.line((7, 9, 7, cut + 3), fill='#4e4265')
    d.line((18, 9, 18, cut), fill='#423751')
    d.point((6, 5), fill='#998ab1')
    d.point((24, 5), fill='#998ab1')
    tiles.paste(slab, (v * 32, 43 * 32))
tiles.save(folder/'materials.png',optimize=True)
