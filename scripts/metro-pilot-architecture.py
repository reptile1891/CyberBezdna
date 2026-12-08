"""Bake the wall sections, thresholds and cover skins for the metro pilot."""
from pathlib import Path
import json

from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parents[1] / 'src/art/metro-pilot'
frames = {}


def frame(name, w=32, h=32):
    image = Image.new('RGBA', (w, h))
    frames[name] = image
    return ImageDraw.Draw(image)


for i in range(4):
    d = frame(f'wall-north-{i}', 32, 54)
    d.rectangle((0, 0, 31, 53), fill='#202d3f')
    d.rectangle((0, 0, 31, 6), fill='#141e2e')
    d.line((0, 1, 31, 1), fill='#4e5e71', width=2)
    d.rectangle((0, 9, 31, 44), fill=('#273747', '#263546', '#2c3748', '#273747')[i])
    d.line((0, 9, 31, 9), fill='#4a6074')
    d.line((0, 43, 31, 43), fill='#0b1623')
    d.line((0, 45, 31, 45), fill='#56697a', width=2)
    d.rectangle((0, 48, 31, 53), fill='#111c29')
    if i == 0:
        d.rectangle((2, 14, 29, 38), fill='#2d4052', outline='#192738')
        d.line((4, 15, 26, 15), fill='#3c5365')
        d.point((5, 35), fill='#688092')
        d.point((26, 35), fill='#688092')
    if i == 1:
        for y in (17, 24):
            d.line((0, y, 31, y), fill='#131f31', width=5)
            d.line((0, y-1, 31, y-1), fill='#546b7d', width=2)
        d.rectangle((13, 14, 17, 26), fill='#384c5f', outline='#596b7d')
        d.line((0, 36, 31, 36), fill='#4b3b58', width=2)
    if i == 2:
        d.rectangle((3, 10, 28, 42), fill='#182739', outline='#4f6277')
        for x in range(6, 27, 4):
            d.line((x, 13, x, 39), fill='#374a58', width=2)
        d.line((5, 14, 26, 14), fill='#6d858f')
    if i == 3:
        d.rectangle((5, 0, 26, 50), fill='#415469', outline='#0e1a29')
        d.line((7, 2, 7, 48), fill='#7c8f9b', width=2)
        for y in (12, 24, 37):
            d.rectangle((9, y, 22, y+5), fill='#26394b', outline='#587183')
        d.rectangle((9, 43, 23, 47), fill='#756044')
        d.line((10, 46, 13, 43, 19, 46, 22, 43), fill='#a78b5e', width=2)

d = frame('wall-flank')
d.rectangle((0, 0, 31, 31), fill='#1b2839')
d.rectangle((5, 0, 23, 31), fill='#3a4b60')
d.line((5, 0, 5, 31), fill='#52657a', width=2)
d.line((21, 0, 21, 31), fill='#617689')
d.rectangle((25, 0, 31, 31), fill='#101d2c')
d.line((5, 0, 22, 0), fill='#1e2b3e')
d.line((8, 24, 19, 24), fill='#2f3e50')

d = frame('wall-toe')
d.rectangle((0, 0, 31, 31), fill='#243245')
d.rectangle((0, 3, 31, 17), fill='#3d5164')
d.line((0, 3, 31, 3), fill='#657989', width=2)
d.line((0, 17, 31, 17), fill='#121e2c', width=3)
d.line((0, 30, 31, 30), fill='#111e2c', width=2)
d.line((7, 6, 7, 15), fill='#28384b')
d.line((24, 6, 24, 15), fill='#28384b')

d = frame('seal-post', 32, 54)
d.rectangle((3, 3, 27, 52), fill='#152330', outline='#090f1a')
d.rectangle((5, 4, 24, 45), fill='#516474')
d.rectangle((10, 9, 19, 39), fill='#253846')
d.line((7, 7, 7, 42), fill='#a2aab3')
d.rectangle((9, 16, 20, 23), fill='#624453')
d.line((11, 19, 18, 19), fill='#ee91af', width=2)
d.rectangle((8, 43, 21, 50), fill='#292a31')
for x in (8, 14):
    d.line((x, 48, x+5, 44), fill='#987a56', width=2)

for name, tone, glint in [('seat', '#463752', '#93758c'),
                           ('junction', '#354c5d', '#70d0eb'),
                           ('desk', '#40515a', '#a8ddc1'),
                           ('battery', '#465167', '#df91a5')]:
    d = frame(name, 32, 43)
    d.rectangle((2, 20, 29, 41), fill='#111a27')
    d.line((4, 41, 28, 41), fill='#0d1724', width=3)
    d.polygon([(2, 6), (7, 2), (25, 2), (29, 6), (29, 34),
               (25, 38), (3, 38), (1, 34)], fill=tone, outline='#101b2a')
    d.line((5, 6, 24, 6, 26, 9), fill='#9a9cab')
    d.rectangle((4, 23, 26, 34), fill='#223142', outline='#4b6375')
    if name == 'seat':
        d.rectangle((5, 9, 25, 20), fill=glint, outline='#30283c')
        d.line((6, 12, 24, 12), fill='#b092a7')
        d.rectangle((5, 23, 25, 27), fill='#7e687f')
    else:
        d.rectangle((7, 9, 23, 19), fill='#142433', outline='#647784')
        d.line((9, 12, 19, 12), fill=glint, width=2)
        d.line((10, 16, 15, 16), fill=glint)
        for y in (26, 29, 32):
            d.line((8, y, 22, y), fill='#101d2a')
    d.point((5, 30), fill='#a1aeb5')
    d.point((25, 30), fill='#a1aeb5')

d = frame('conduit')
d.rectangle((0, 7, 31, 25), fill='#1c2938', outline='#52657a')
for y, color in [(11, '#537685'), (16, '#6c5664'), (21, '#436175')]:
    d.line((0, y, 31, y), fill='#0c1826', width=4)
    d.line((0, y, 31, y), fill=color, width=2)
d.rectangle((14, 8, 17, 24), fill='#364b60', outline='#768891')
d.point((15, 11), fill='#6be1e9')

d = frame('platform-lip')
d.rectangle((0, 10, 31, 24), fill='#323c4a')
d.line((0, 9, 31, 9), fill='#606f7c')
d.line((0, 21, 31, 21), fill='#141e29', width=2)
d.line((0, 23, 31, 23), fill='#596b7c')
for x in range(-5, 31, 8):
    d.line((x, 17, x+6, 11), fill='#96906b', width=2)
d.line((0, 24, 31, 29), fill=(7, 13, 23, 55))

d = frame('rail-stop')
d.rectangle((2, 5, 29, 26), fill='#223142', outline='#546b80')
d.rectangle((10, 5, 22, 26), fill='#373a44', outline='#121b29')
d.line((12, 22, 20, 15, 12, 12, 20, 6), fill='#aa8156', width=2)
d.line((13, 4, 19, 4), fill='#d38083', width=2)

d = frame('track-siding', 32, 21)
d.rectangle((0, 0, 31, 20), fill='#151f2a')
for x in (5, 15, 25):
    d.line((x, 3, x, 18), fill='#41515a', width=3)
for y in (3, 16):
    d.line((0, y, 31, y), fill='#607381', width=2)

d = frame('procedural-shadow')
for y in range(12):
    d.line((0, y, 31, y), fill=(4, 9, 16, 112 - y*9))

d = frame('marked-deck', 64, 32)
d.rectangle((0, 0, 63, 31), fill='#293744')
d.line((0, 2, 63, 2), fill='#4e606e')
d.line((0, 28, 63, 28), fill='#23303f', width=2)
d.line((0, 30, 63, 30), fill='#536475')
for x in (4, 17, 47, 60):
    d.line((x, 7, x+1, 25), fill='#354657')
    d.point((x, 5), fill='#777e82')
d.line((23, 16, 39, 16), fill='#536879', width=2)

d = frame('safety-landing')
d.rectangle((0, 0, 31, 31), fill='#394754')
d.line((0, 1, 31, 1), fill='#59717b', width=2)
d.line((0, 30, 31, 30), fill='#222e36', width=2)
for x in range(2, 29, 5):
    d.line((x, 6, x, 25), fill='#3c4d59')
d.rectangle((3, 5, 28, 26), outline='#456071')
d.point((3, 24), fill='#829ca5')
d.point((28, 8), fill='#829ca5')

d = frame('fitted-mat', 64, 64)
d.rectangle((0, 0, 63, 63), fill='#151f29')
d.rectangle((1, 1, 62, 62), fill='#353442', outline='#5b5b69')
d.rectangle((7, 7, 56, 56), outline='#566572')
for x in range(10, 55, 4):
    d.line((x, 8, x, 55), fill='#3e454f')
for x in (8, 24, 40):
    d.line((x, 4, x+11, 4), fill='#b78d72', width=2)
    d.line((x, 59, x+11, 59), fill='#c78b9d')

d = frame('monitor-bank', 108, 48)
d.rectangle((0, 4, 107, 47), fill='#253542', outline='#0e1a29')
d.line((2, 5, 106, 5), fill='#627483', width=2)
d.rectangle((5, 9, 102, 39), fill='#253c4a', outline='#61838d')
for x in (9, 40, 71):
    d.rectangle((x, 13, x+26, 34), fill='#122b39', outline='#405965')
    d.line((x+3, 25, x+8, 25, x+11, 19, x+14, 29, x+17, 22, x+23, 22),
           fill='#65bfc5')
    d.line((x+3, 30, x+9, 30), fill='#407987')
for x in (3, 104):
    d.line((x, 40, x, 46), fill='#73878e')

width = 512
sheet = Image.new('RGBA', (width, 256))
coords = {}
x = y = 1
row = 0
for key, image in frames.items():
    w, h = image.size
    if x + w >= width:
        x, y, row = 1, y + row + 2, 0
    coords[key] = {'frame': dict(x=x, y=y, w=w, h=h)}
    sheet.alpha_composite(image, (x, y))
    x += w+2
    row = max(row, h)
sheet = sheet.crop((0, 0, width, y+row+1))
sheet.save(ART / 'architecture.png', optimize=True)
(ART / 'architecture.json').write_text(json.dumps({'frames': coords}, separators=(',', ':'))+'\n')
