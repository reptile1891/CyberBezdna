"""Draw the Russian shop signs and modular fittings for the slum night scenes."""
from pathlib import Path
import json

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / 'src/art/architecture'
GLYPHS = {
    'А': '01110 11011 10001 11111 10001 10001 10001',
    'Б': '11111 10000 10000 11110 10001 10001 11110',
    'В': '11110 10001 10001 11110 10001 10001 11110',
    'Д': '00110 01010 01010 01010 01010 11111 10001',
    'Й': '01110 10001 10011 10101 11001 10001 10001',
    'У': '10001 10001 01010 00100 00100 01000 10000',
    'Е': '11111 10000 10000 11110 10000 10000 11111',
    'Г': '11111 10000 10000 10000 10000 10000 10000',
    'И': '10001 10011 10101 10101 11001 10001 10001',
    'К': '10001 10010 10100 11000 10100 10010 10001',
    'Л': '00111 01001 01001 01001 01001 11001 10001',
    'М': '10001 11011 10101 10101 10001 10001 10001',
    'Н': '10001 10001 10001 11111 10001 10001 10001',
    'О': '01110 10001 10001 10001 10001 10001 01110',
    'П': '11111 10001 10001 10001 10001 10001 10001',
    'Р': '11110 10001 10001 11110 10000 10000 10000',
    'С': '01111 10000 10000 10000 10000 10000 01111',
    'Т': '11111 00100 00100 00100 00100 00100 00100',
    'Х': '10001 10001 01010 00100 01010 10001 10001',
    'Ч': '10001 10001 10001 01111 00001 00001 00001',
    'Ш': '10101 10101 10101 10101 10101 10101 11111',
    'Ы': '10001 10001 10001 11001 10101 10101 11001',
    '2': '01110 10001 00001 00010 00100 01000 11111',
    '4': '00110 01010 10010 10010 11111 00010 00010',
}
FRAMES = {}


def text(ink, word, x, y, scale=1, vertical=False):
    for char in word:
        for dy, row in enumerate(GLYPHS.get(char, '').split()):
            for dx, dot in enumerate(row):
                if dot != '0':
                    px, py = x + dx * scale, y + dy * scale
                    ink.rectangle((px, py, px + scale - 1, py + scale - 1), fill=255)
        if vertical:
            y += 9 * scale
        else:
            x += 6 * scale


def sign(name, size, hue, paint):
    surface = Image.new('RGBA', size)
    housing = ImageDraw.Draw(surface)
    mask = Image.new('L', size)
    paint(housing, ImageDraw.Draw(mask))
    for reach, strength in [(9, 23), (5, 65), (3, 134)]:
        glow = Image.new('RGBA', size, hue)
        glow.putalpha(mask.filter(ImageFilter.MaxFilter(reach)).point(lambda p: p * strength // 255))
        surface.alpha_composite(glow)
    core = Image.new('RGBA', size, tuple((c + 255 * 2) // 3 for c in hue))
    core.putalpha(mask)
    surface.alpha_composite(core)
    FRAMES[name] = surface


def bar(base, tube):
    base.polygon([(6,20),(11,12),(69,12),(77,20),(74,33),(10,33),(6,28)], fill='#201323', outline='#604055')
    tube.line([(8,22),(12,15),(67,15),(74,21),(72,30),(11,30),(8,27)], fill=255)
    text(tube, 'СУХОЙ ДОК', 14, 19)
    tube.line([(58,6),(71,6),(66,12),(66,15),(63,15),(63,12),(58,6)], fill=255)
    tube.line([(61,8),(68,8)], fill=255)



def inn(base, tube):
    base.polygon([(6,4),(22,7),(22,67),(18,73),(6,69)], fill='#132833', outline='#3e5855')
    tube.line([(8,7),(8,65),(12,70),(20,67)], fill=255)
    tube.line([(17,8),(20,11),(20,61)], fill=255)
    text(tube, 'НОЧЛЕГ', 11, 12, vertical=True)
    tube.line([(10,67),(13,64),(17,67)], fill=255)


def noodles(base, tube):
    base.rounded_rectangle((7,13,61,42), radius=7, fill='#3c211f', outline='#785441')
    tube.arc((14,6,36,25), 0, 180, fill=255)
    tube.line([(15,15),(35,15),(30,24),(20,24),(15,15)], fill=255)
    tube.line([(20,12),(29,6),(31,6)], fill=255)
    tube.line([(24,12),(34,5)], fill=255)
    text(tube, 'ЛАПША', 13, 30)
    tube.line([(48,23),(59,23),(55,19),(59,23),(55,27)], fill=255)


def day(base, tube):
    base.ellipse((6,5,39,39), fill='#16223b', outline='#365376')
    tube.arc((8,7,37,37), 9, 310, fill=255)
    text(tube, '24', 17, 12)
    text(tube, 'ЧАСА', 11, 24)
    tube.line([(36,13),(37,17),(33,16)], fill=255)


def repair(base, tube):
    base.polygon([(5,13),(13,7),(60,7),(65,16),(60,25),(5,25)], fill='#30312b', outline='#605746')
    tube.line([(9,16),(14,12),(17,13),(13,16),(16,19),(20,16),(20,20),(16,22),(10,22)], fill=255)
    text(tube, 'РЕМОНТ', 23, 13)
    tube.line([(23,22),(58,22)], fill=255)


def implants(base, tube):
    base.polygon([(7,8),(58,8),(66,14),(66,33),(7,33)], fill='#172645', outline='#57628c')
    tube.line([(9,24),(16,24),(19,15),(24,27),(28,21),(32,24),(60,24)], fill=255)
    tube.line([(8,14),(8,30),(57,30)], fill=255)
    text(tube, 'ИМПЛАНТЫ', 12, 12)


def clinic(base, tube):
    base.polygon([(7,9),(16,6),(65,6),(65,28),(58,32),(7,32)], fill='#282040', outline='#504563')
    tube.line([(14,12),(14,26)], fill=255, width=2)
    tube.line([(7,19),(21,19)], fill=255, width=2)
    text(tube, 'КЛИНИКА', 23, 15)
    tube.line([(23,26),(54,26)], fill=255)


sign('bar', (84,39), (255,37,136), bar)
sign('inn', (29,79), (52,233,238), inn)
sign('noodles', (68,48), (255,133,40), noodles)
sign('day', (46,45), (111,105,255), day)
sign('repair', (71,33), (255,172,54), repair)
sign('implants', (74,41), (134,119,255), implants)
sign('clinic', (74,39), (145,92,255), clinic)

# Fascia modules are drawn at one texel per world pixel. Repeating units share
# the same mortar lines and each front projects across its solid foundation.
for name, wall, edge, roof in [
    ('alley', '#291e30', '#473243', '#1d2434'),
    ('market', '#3a2930', '#65404e', '#301d2d'),
    ('bar-wall', '#422439', '#623145', '#252039'),
]:
    panel = Image.new('RGBA', (16,32), wall)
    ink = ImageDraw.Draw(panel)
    ink.rectangle((0,0,15,8), fill=roof)
    ink.line((0,9,15,9), fill=edge)
    ink.line((0,10,15,10), fill='#110f19')
    for y in (16,22,28):
        ink.line((0,y,15,y), fill='#170f1c')
        for x in range(y % 4,16,6):
            ink.line((x,y-4,x,y-1), fill=edge)
    ink.line((0,30,15,30), fill=edge)
    ink.line((0,31,15,31), fill='#110d18')
    for x in (2,7,13):
        ink.point((x,(x * 3) % 7), fill=edge)
    FRAMES[name] = panel

awning = Image.new('RGBA', (20,13))
d = ImageDraw.Draw(awning)
d.polygon([(2,1),(18,1),(19,10),(17,12),(2,12),(0,10)], fill='#552438', outline='#271525')
d.line((3,2,17,2), fill='#ad596a')
for x in (4,10,16):
    d.line((x,3,x-1,9), fill='#904258', width=2)
d.line((2,10,17,10), fill='#381829')
d.line((3,11,16,11), fill='#bc584a')
FRAMES['awning'] = awning

duct = Image.new('RGBA', (17,12))
d = ImageDraw.Draw(duct)
d.rectangle((0,0,16,10), fill='#233043', outline='#131521')
d.line((2,1,15,1), fill='#556678')
for y in (3,5,7,9):
    d.line((3,y,13,y), fill='#131421')
d.point((1,2), fill='#f59a51')
d.point((15,8), fill='#788ba1')
FRAMES['vent'] = duct

def soup(base, tube):
    base.polygon([(3,12),(9,4),(43,4),(49,12),(45,27),(8,27)], fill='#372223', outline='#805450')
    tube.arc((5,9,24,21), 0, 180, fill=255, width=2)
    tube.line((6,14,23,14), fill=255)
    tube.line([(12,12),(14,9),(12,7)], fill=255)
    text(tube, 'СУП', 25, 12)


def service(base, tube):
    base.polygon([(4,8),(10,3),(50,3),(50,22),(6,22)], fill='#18313a', outline='#47757a')
    text(tube, 'СЕРВИС', 10, 9)
    tube.line([(6,16),(6,19),(30,19)], fill=255)


sign('soup', (53,31), (255,132,71), soup)
sign('service-board', (55,26), (82,224,208), service)

# Compact luminous fittings, with four poses for the few moving parts.
icons = {
    'address': ('24', '#75edef'), 'arrow': ('>', '#ffae59'),
    'apothecary': ('+', '#7df5ab'), 'window': ('window', '#ffc177'),
    'blinds': ('window', '#dd93cf'), 'lantern': ('lamp', '#ffa258'),
    'sconce': ('lamp', '#77cdd5'), 'vent': ('vent', '#8dcad1'),
    'fan': ('fan', '#90ced7'), 'steam': ('steam', '#a8bbce'),
    'bus': ('bus', '#79d9ab'), 'display': ('screen', '#e396ef'),
    'menu': ('screen', '#ffbc69'), 'vertical': ('vertical', '#74ebda'),
    'bottles': ('bottles', '#f593aa'), 'speaker': ('speaker', '#ba93ef')
}
for name, (motif, tube) in icons.items():
    for pose in range(4):
        sprite = Image.new('RGBA', (25, 19))
        d = ImageDraw.Draw(sprite)
        if motif == 'steam':
            d.rectangle((4,14,20,17), fill='#403846', outline='#9d8297')
            for n in range(3):
                x = 7 + 4*n
                y = 11 - (pose + n) % 4
                d.line([(x,y+3),(x+1,y),(x-1,y-2),(x,y-5)], fill=(171,159,187,115))
        else:
            d.rounded_rectangle((2,3,22,16),radius=2,fill='#23202f',outline='#695460')
            if motif == 'fan':
                import math
                d.ellipse((6,3,19,16),outline=tube)
                for k in range(4):
                    a = k*math.pi/2 + pose*math.pi/8
                    d.polygon([(12,10),(round(12+5*math.cos(a)),round(10+5*math.sin(a))),
                               (round(12+4*math.cos(a+.7)),round(10+4*math.sin(a+.7)))],fill=tube)
            elif motif == 'window':
                d.rectangle((4,5,20,14),fill=tube)
                for x in (8,16): d.line((x,5,x,14),fill='#513c50')
                d.polygon([(4,5),(9,5),(4,12)], fill='#865365')
                if name == 'blinds':
                    for y in (6,9,12): d.line((4,y,20,y),fill='#695164')
            elif motif == 'lamp':
                d.polygon([(7,10),(9,5),(16,5),(18,10)],fill='#99785f',outline=tube)
                d.rectangle((7,11,18,12),fill=tube)
            elif motif == 'vertical':
                d.rectangle((8,0,16,18),fill='#173c40',outline=tube)
                for y in (3,8,13): d.line([(10,y),(14,y),(12,y+2),(10,y)],fill=tube)
            elif motif == 'vent':
                for y in (6,9,12): d.line((5,y,18,y),fill=tube)
            elif motif == 'bus':
                d.line([(1,12),(7,12),(11,7),(23,7)],fill='#918080',width=2)
                d.rectangle((6+pose*3,8,8+pose*3,10),fill=tube)
            elif motif == 'screen':
                d.rectangle((4,5,20,13),fill='#58364e',outline=tube)
                for i in range(3): d.line((6,7+2*i,9+(i*3+pose*2)%9,7+2*i),fill=tube)
            elif motif == 'bottles':
                for x,h in ((6,4),(12,6),(17,3)):
                    d.rectangle((x,13-h,x+2,13),fill=tube)
                    d.point((x+1,12-h),fill=tube)
            elif motif == 'speaker':
                for x in (8,16): d.ellipse((x-3,6,x+3,12),outline=tube)
            elif motif == '+':
                d.line((12,5,12,14),fill=tube,width=3)
                d.line((7,9,17,9),fill=tube,width=3)
            elif motif == '>':
                d.line([(6,10),(18,10),(14,6),(18,10),(14,14)],fill=tube,width=2)
            else:
                d.text((6,2),motif,fill=tube)
        FRAMES[f'{name}-{pose}'] = sprite

frames = {}
width = 256
x = y = 1
row = 0
for name, image in FRAMES.items():
    w, h = image.size
    if x + w >= width:
        x, y, row = 1, y + row + 2, 0
    frames[name] = {'frame': dict(x=x, y=y, w=w, h=h)}
    x += w + 2
    row = max(row, h)
sheet = Image.new('RGBA', (width, y + row + 1))
for name, image in FRAMES.items():
    box = frames[name]['frame']
    sheet.alpha_composite(image, (box['x'],box['y']))
sheet.save(ROOT / 'slum-night.png', optimize=True)
(ROOT / 'slum-night.json').write_text(json.dumps({'frames': frames}, separators=(',', ':')) + '\n')
