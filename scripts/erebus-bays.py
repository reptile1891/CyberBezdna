"""Pack complete installations from the original sheets and draw their connecting tilework."""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parents[1] / 'src/art/architecture'
BIOMES = {
    # Shadow, cladding, worn edge, inset light, conduit.
    'metro': ('#1a2333', '#374c5b', '#607384', '#9ec8d3', '#a88a54'),
    'slums': ('#211727', '#4b3644', '#74556b', '#bf7b93', '#966f61'),
    'iron': ('#252129', '#504748', '#7a6457', '#d99961', '#af7047'),
    'rot': ('#222b2c', '#404f48', '#637760', '#a4bb69', '#7c8760'),
    'data': ('#151d31', '#34445d', '#526d87', '#87bfe7', '#597aaf'),
    'zero': ('#19182c', '#352f4d', '#685c82', '#af93d8', '#877ca5'),
}

bays = Image.open(ROOT / 'source/erebus-bays.png').convert('RGB')
quays = Image.open(ROOT / 'source/erebus-quays.png').convert('RGB')
materials = Image.open(ROOT / 'materials.png').convert('RGBA')
fixtures = Image.open(ROOT / 'fixtures.png').convert('RGBA')
fixture_frames = json.loads((ROOT / 'fixtures.json').read_text())['frames']
sheet = Image.new('RGBA', (512, 770))
frames = {}


def gutter(image, axis, low, high, guess, slack):
    """Find a separator in a narrow window around the authored cell boundary."""
    def count(pos):
        line = ((pos, t) if axis == 'x' else (t, pos) for t in range(low, high, 2))
        return sum(r > 150 and b > 140 and min(r,b) - g > 115 for r,g,b in map(image.getpixel, line))
    return max(range(guess-slack, guess+slack+1), key=lambda p: (count(p), -abs(p-guess)))


def store(name, art, x, y):
    sheet.paste(art, (x, y))
    frames[name] = {'frame': dict(x=x, y=y, w=art.width, h=art.height)}


def installation(source, bounds, size, colors):
    shadow, cladding, edge, _, _ = colors
    width, height = size
    # Inset the complete cell in a socket. The edge pixels belong to the
    # socket, so they can end cleanly against existing tilework.
    insert = source.crop(bounds).resize((width-6,height-6), Image.Resampling.BOX)
    insert = ImageEnhance.Color(insert).enhance(.84)
    insert = ImageEnhance.Brightness(insert).enhance(.79)
    art = Image.new('RGBA', size)
    ink = ImageDraw.Draw(art)
    ink.polygon([(3,0),(width-4,0),(width-1,3),(width-1,height-4),(width-4,height-1),
                 (3,height-1),(0,height-4),(0,3)], fill=shadow, outline=cladding)
    for y in range(insert.height):
        for x in range(insert.width):
            r,g,b = insert.getpixel((x,y))
            if r > 115 and b > 100 and min(r,b) - g > 100:
                insert.putpixel((x,y),tuple(bytes.fromhex(cladding[1:])))
    art.paste(insert,(3,2))
    ink.line((3,1,width-4,1), fill=edge)
    ink.line((3,height-3,width-4,height-3),fill=cladding)
    ink.line((5,height-2,width-6,height-2),fill=shadow)
    for x in (2,width-3):
        ink.point((x,4),fill=edge)
        ink.point((x,height-5),fill=edge)
    return art



def zero_fixture(name, bounds):
    frame = fixture_frames[name]['frame']
    x,y = frame['x'],frame['y']
    art = fixtures.crop((x,y,x+frame['w'],y+frame['h']))
    art = art.crop(art.getbbox())
    art.thumbnail(bounds, Image.Resampling.BOX)
    return art

rows = [0] + [gutter(bays,'y',0,bays.width,round(i*bays.height/6),16) for i in range(1,6)] + [bays.height]
for i,(biome,colors) in enumerate(BIOMES.items()):
    if biome == 'zero':
        for column,name in enumerate(('zero-buttress','zero-pillars','zero-altar')):
            store(f'zero-bay-{column}',zero_fixture(name,(52,28)),column*64,i*46)
        store('zero-installation',zero_fixture('zero-broken-ring',(68,44)),196,i*46)
        continue
    top,bottom = rows[i:i+2]
    cuts = [0]+[gutter(bays,'x',top,bottom,round(col*bays.width/3),52) for col in (1,2)]+[bays.width]
    for col in range(3):
        width = 60 if biome == 'metro' and col == 1 else 48
        bounds = (cuts[col]+3, top+3, cuts[col+1]-3, bottom-3)
        store(f'{biome}-bay-{col}',installation(bays,bounds,(width,34),colors),col*64,i*46)
    col,row = i%2,i//2
    bounds = (col*quays.width//2+5,row*quays.height//3+4,
              (col+1)*quays.width//2-5,(row+1)*quays.height//3-4)
    store(biome+'-installation',installation(quays,bounds,(64,28),colors),196,i*46)


def material(index):
    x,y = index%8*32,index//8*32
    return materials.crop((x,y,x+32,y+32)).resize((16,16),Image.Resampling.BOX)


def detail_tile(colors, mask, variant, masonry):
    shadow, cladding, edge, light, conduit = colors
    tile = Image.blend(Image.new('RGBA',(16,16),cladding),masonry,.63)
    draw = ImageDraw.Draw(tile)
    draw.line((0,12,15,12),fill=edge)
    for side, line in enumerate(((0,0,15,1),(14,0,15,15),(0,14,15,15),(0,0,1,15))):
        if mask & (1<<side):
            draw.rectangle(line,fill=edge)
    if mask & 4:
        draw.line((0,8,15,8),fill=edge)
        draw.line((0,9,15,9),fill=shadow)
        draw.line((0,11,15,11),fill=conduit)
        if variant:
            draw.rectangle((5,10,10,12),fill=shadow,outline=edge)
            draw.point([(6,11),(9,11)],fill=light)
    elif variant:
        draw.line((2,6,9,6),fill=shadow)
        draw.line((3,7,8,7),fill=edge)
    if mask in (2,8):
        tile = tile.transpose(Image.Transpose.FLIP_TOP_BOTTOM) if variant else tile
        draw = ImageDraw.Draw(tile)
        x = 14 if mask == 2 else 1
        draw.line((x,0,x,15),fill=edge)
        draw.line((x+(1 if mask == 8 else -1),0,x+(1 if mask == 8 else -1),15),fill=shadow)

    return tile



def corridor_detail(draw, biome, kind, colors):
    shadow, cladding, edge, light, conduit = colors
    side = kind in (0,1,3)
    if biome == 'metro':
        if side:
            for x in (2,8,14):
                draw.line((x,8,x+1,9),fill=conduit)
        else:
            draw.line((0,9,15,9),fill=edge)
            for x in (2,7,12):
                draw.rectangle((x,7,x+2,11),fill=cladding)
    elif biome == 'slums':
        if side:
            draw.line([(0,8),(5,8),(8,11),(15,11)],fill=conduit)
            draw.line([(6,7),(6,11)],fill=edge)
        else:
            draw.polygon([(3,3),(10,4),(12,8),(7,10),(2,8)],fill='#362536')
            draw.line((4,5,8,5),fill='#70485f')
    elif biome == 'iron':
        if side:
            draw.rectangle((0,7,15,10),fill='#704338')
            draw.line((0,7,15,7),fill=conduit)
            for x in (2,11):
                draw.rectangle((x,6,x+1,11),fill=edge)
            if kind == 1: draw.line((5,8,9,8),fill=light)
        else:
            for x in (3,8,13): draw.line((x,6,x,12),fill=edge)
    elif biome == 'rot':
        draw.line([(0,10),(5,9),(9,12),(15,11)],fill='#526349',width=2)
        draw.line([(5,9),(7,6),(10,6)],fill='#677d54')
        if side:
            draw.line((0,4,15,4),fill='#73905d')
            if kind == 1:
                draw.ellipse((6,7,10,11),fill='#496143')
                draw.point((8,8),fill=light)
    elif biome == 'data':
        if side:
            draw.line((0,8,15,8),fill='#458696')
            draw.line([(0,12),(5,12),(8,10),(15,10)],fill='#5c69a7')
            if kind == 1:
                for x in (4,8,12): draw.point((x,8),fill=light)
        else:
            draw.line((0,8,15,8),fill='#3a506b')
            draw.rectangle((5,6,9,10),outline=conduit)
    else:
        draw.line([(0,10),(6,10),(8,7),(15,7)],fill=conduit)
        if side:
            draw.polygon([(2,7),(6,5),(9,7),(7,10),(3,11)],fill=cladding,outline=edge)
            if kind == 1: draw.line((4,8,7,7),fill=light)
        else:
            draw.line([(2,13),(6,10),(9,12),(13,8)],fill='#8370a5')

# Reuse the painted pier casing and cross-ties at the joints between bays.
piers = Image.open(ROOT/'elevations.png').convert('RGBA')
def joint(tile, band, mask, variant):
    base = tile.resize((32,32),Image.Resampling.NEAREST)
    if band == 1: return base
    x, y = 2+100*variant, 2+100*band
    post = piers.crop((x,y,x+10,y+64)).resize((7,32), Image.Resampling.LANCZOS)
    rail = piers.crop((x+13,y,x+80,y+8)).resize((32,5), Image.Resampling.LANCZOS)
    if mask & 1: base.paste(rail,(0,0))
    if mask & 4: base.paste(rail,(0,25))
    if mask & 8: base.paste(post,(0,0))
    if mask & 2: base.paste(post,(25,0))
    if variant and not mask & 10: base.paste(post,(12,0))
    return base

tiles = Image.new('RGBA',(26*32,len(BIOMES)*2*32))
for i,(biome,colors) in enumerate(BIOMES.items()):
    for variant in range(2):
        for mask in range(16):
            masonry = material(i*40+(4 if variant else 1))
            if mask in (2,8):
                masonry = masonry.transpose(Image.Transpose.ROTATE_90)
            tile = detail_tile(colors,mask,variant,masonry)
            tiles.paste(joint(tile,i,mask,variant),(mask*32,(i*2+variant)*32))
    shadow,cladding,edge,light,conduit = colors
    for direction in range(2):
        for kind in range(5):
            tile = Image.blend(Image.new('RGBA',(16,16),shadow),material(i*40+8+kind),.7)
            draw = ImageDraw.Draw(tile)
            draw.line((0,6,15,6),fill=cladding)
            draw.line((0,14,15,14),fill=cladding)
            for x,y in ((3,2),(4,9),(12,7),(9,13)):
                draw.point((x,y),fill=edge)
            if kind in (0,1,3):
                draw.line((0,3,15,3),fill=conduit)
                draw.line((0,5,15,5),fill=cladding)
                if kind in (1,3):
                    draw.line((5,3,10,3),fill=light)
            if kind == 2:
                draw.line((2,11,14,11),fill=cladding)
                draw.point([(2,2),(13,12)],fill=edge)
            corridor_detail(draw,biome,kind,colors)
            if kind in (3,4):
                draw.rectangle((6,0,9,15),fill=edge)
                draw.line((7,0,7,15),fill=shadow)
                draw.point((9,8),fill=light)
            if direction:
                tile = tile.transpose(Image.Transpose.ROTATE_90)
            tiles.paste(tile.resize((32,32),Image.Resampling.NEAREST),((kind+5*direction+16)*32,i*2*32))
tiles.save(ROOT/'erebus-tiles.png',optimize=True)


def arena(biome, colors):
    _, cladding, edge, _, conduit = colors
    art = Image.new('RGBA',(208,144))
    draw = ImageDraw.Draw(art)
    if biome == 'metro':
        for inset in (0,4):
            draw.rectangle((24+inset,24+inset,183-inset,119-inset),outline=edge,width=1)
        for x in (24,183):
            for y in (40,68,96):
                draw.rectangle((x-8,y,x+8,y+7),fill=cladding,outline=edge)
        for x in range(71,138,10):
            draw.line((x,121,x+4,127), fill=conduit,width=2)
    elif biome == 'slums':
        for x in (37,127):
            draw.rectangle((x,22,x+43,117),outline=edge)
            for y in range(26,116,8):
                draw.line((x+1,y,x+42,y),fill=cladding)
        for y in (40,100):
            draw.line((97,y,111,y),fill=conduit,width=2)
            draw.line((104,y-7,104,y+7),fill=conduit,width=2)
    elif biome == 'iron':
        for y in (32,112):
            draw.line([(12,y),(60,y),(79,72),(129,72),(147,y),(194,y)],fill=cladding,width=5)
            draw.line([(12,y),(60,y),(79,72),(129,72),(147,y),(194,y)],fill=conduit,width=1)
            for x in (25,167):
                draw.rectangle((x,y-8,x+15,y+8),outline=edge,fill=cladding,width=2)
        draw.rectangle((85,53,123,91), outline=edge, width=2)
    elif biome == 'rot':
        for x,y in ((26,25),(183,32),(30,115),(168,118)):
            draw.line([(x,y),(x*.8+23,y*.8+13),(78 if x<104 else 132,64),(105,73)],fill=cladding,width=4)
            draw.line([(x,y),(x*.8+23,y*.8+13),(78 if x<104 else 132,64),(105,73)],fill=conduit,width=1)
            draw.arc((x-12,y-12,x+12,y+12),20,305,fill=edge,width=2)
        draw.arc((67,47,143,98),10,325,fill=edge,width=2)
    elif biome == 'data':
        for y in (38,54,90,106):
            for x in (18,130):
                draw.line([(x,y),(x+18,y),(x+26,y+5),(x+59,y+5)],fill=conduit,width=2)
                for pin in range(x+29,x+58,7):
                    draw.line((pin,y+3,pin,y+7),fill=edge)
        draw.rectangle((87,33,121,112),outline=edge)
        draw.line((104,33,104,112),fill=cladding)
    else:
        art = Image.new('RGBA',(284,192))
        draw = ImageDraw.Draw(art)
        for start in (12,102,192,282):
            draw.arc((8,4,276,188),start,start+65,fill=(48,40,67,180),width=10)
            draw.arc((12,8,272,184),start,start+65,fill=edge,width=2)
            draw.arc((18,14,266,178),start,start+65,fill=conduit,width=1)
            draw.arc((53,35,231,157),start,start+65,fill='#554869',width=2)
        for x,y in ((35,49),(249,49),(35,143),(249,143)):
            inner_x,inner_y = (104 if x<142 else 180),(78 if y<96 else 114)
            draw.line([(x,y),(inner_x,y),(inner_x,inner_y)],fill='#433957',width=8)
            draw.line([(x,y),(inner_x,y),(inner_x,inner_y)],fill=conduit,width=1)
            draw.rectangle((x-7,y-5,x+7,y+5), fill='#50415f',outline=edge)
            draw.line((x-4,y,x+4,y),fill='#c0a3dd')
        draw.arc((91,57,193,135),0,359,fill='#806b9b',width=2)
    return art


for i,(biome,colors) in enumerate(BIOMES.items()):
    store(biome+'-arena',arena(biome,colors),i%2*212,278+i//2*146)

sheet.save(ROOT / 'erebus-bays.png', optimize=True)
(ROOT / 'erebus-bays.json').write_text(json.dumps({'frames': frames}, separators=(',', ':'))+'\n')
