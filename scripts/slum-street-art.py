"""Pack the original NEON DIVE ImageGen sheet and draw matching street materials."""
from pathlib import Path
import json
import sys

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1] / 'src/art/architecture'
source = Image.open(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'source/slum-street.png').convert('RGBA')
modules = ('entrance', 'masonry', 'stairs', 'noodle', 'electronics', 'shutter', 'bar-door', 'bar-window', 'service')
frames = {}


def extract(sheet, index, rows, size):
    x, y = index % 3, index // 3
    box = (sheet.width * x // 3, sheet.height * y // rows,
           sheet.width * (x + 1) // 3, sheet.height * (y + 1) // rows)
    sprite = sheet.crop(box)
    # Use the keyed alpha during resampling so the backdrop never leaks into the outlines.
    read_pixels = getattr(sprite, 'get_flattened_data', sprite.getdata)
    sprite.putdata([(r, g, b, 0) if r > 154 and b > 140 and min(r, b) - g > 115 else (r, g, b, 255)
                    for r, g, b, _ in read_pixels()])
    sprite = sprite.crop(sprite.getbbox()).resize(size, Image.Resampling.BOX)
    rgb = sprite.convert('RGB')
    art = ImageOps.autocontrast(rgb, cutoff=.35)
    result = Image.blend(rgb, art, .17).convert('RGBA')
    result.putalpha(sprite.getchannel('A').point(lambda p: 255 if p > 130 else 0))
    return result


for index, name in enumerate(modules):
    frames[name] = extract(source, index, 3, (64, 42))

# The Dry Dock entrance and window share the same jamb and bottom course.
bar = Image.new('RGBA', (80, 42))
bar.alpha_composite(frames['bar-door'].crop((8, 0, 46, 42)), (0, 0))
bar.alpha_composite(frames['bar-window'].crop((14, 0, 56, 42)), (38, 0))
frames['bar-combined'] = bar

annex = Image.open(ROOT / 'source/slum-annex.png').convert('RGBA')
for index, name in enumerate(('laundry', 'fans', 'delivery', 'counter', 'booth', 'loading')):
    frames[name] = extract(annex, index, 2, (56, 27))

# Small material tiles bridge the larger authored details without changing their scale.
def surface(name, size, base):
    sprite = Image.new('RGBA', size, base)
    frames[name] = sprite
    return ImageDraw.Draw(sprite)

for variant in range(3):
    d = surface(f'roof-{variant}', (16, 16), ('#28252f', '#292633', '#252532')[variant])
    if variant != 1:
        d.line((0, 3, 15, 3), '#302b36')
        d.line((0, 4, 15, 4), '#181721')
        d.line((6, 5, 6, 15), '#211e2a')
    if variant == 1:
        d.line((0, 12, 12, 12), '#383443')
        d.line((12, 12, 12, 16), '#383443')
        d.line((0, 13, 11, 13), '#1f1b28')
    d.point([(2, 8), (9, 10), (13, 5), (11, 14)], '#34303c')

for name, wall, edge in [('brick', '#523344', '#67505b'), ('metal', '#493e50', '#6a5964')]:
    d = surface(name, (16, 46), wall)
    for y in range(5, 46, 6 if name == 'brick' else 17):
        d.line((0, y, 15, y), '#291f2c')
        d.line((0, y + 1, 15, y + 1), edge)
        if name == 'brick':
            for x in range(y % 4, 16, 8):
                d.line((x, y + 2, x, y + 5), '#352433')
    for x, y in [(2, 13), (11, 23), (7, 37), (14, 43)]:
        d.line((x, y, min(15, x + 3), y), '#7a6268')
    d.line((0, 44, 15, 44), '#332330')

for name, colors in [('side-left', ('#262230', '#57505b')), ('side-right', ('#302637', '#403143'))]:
    d = surface(name, (6, 16), colors[0])
    d.line((1, 0, 1, 15), colors[1])
    d.line((3, 7, 5, 7), '#1b1924')
    d.line((3, 14, 5, 14), '#1b1924')

d = surface('joint', (5, 16), '#332834')
d.line((1, 0, 1, 15), '#6f585c')
d.line((4, 0, 4, 15), '#231c26')
d.line((1, 4, 3, 4), '#97716b')
d.line((1, 13, 3, 13), '#97716b')
d = surface('cornice', (16, 4), '#29232f')
d.line((0, 0, 15, 0), '#7a6171')
d.line((0, 1, 15, 1), '#604c58')
d.line((0, 3, 15, 3), '#1a1621')
d = surface('sill', (16, 4), '#342631')
d.line((0, 0, 15, 0), '#70505a')
d.line((0, 2, 15, 2), '#2c212b')
d.line((0, 3, 15, 3), '#160f17')
d = surface('contact', (16, 7), (0, 0, 0, 0))
for i, a in enumerate((193, 159, 119, 90, 61, 40, 24)):
    d.line((0, i, 15 - (i == 6), i), fill=(14, 9, 19, a))

for variant, pigment in enumerate(('#252333', '#272535', '#292634')):
    d = surface(f'asphalt-{variant}', (16, 16), pigment)
    for i, x, y in [(1, 1, 12), (3, 2, 2), (2, 11, 9), (3, 9, 13), (2, 12, 4), (1, 6, 6)]:
        x = (x + variant * 3) & 15
        d.line((x, y, min(15, x + i - 1), y), '#302b3e' if i < 3 else '#212030')
    if variant == 2:
        d.line([(0, 7), (3, 7), (6, 9), (8, 8)], '#1a1827')

for name, tint in [('curb', '#4b414b'), ('market-paver', '#4e3e49'), ('bar-paver', '#4a394a')]:
    d = surface(name, (16, 16), tint)
    for y in (5, 11):
        d.line((0, y, 15, y), '#342b37')
        start = 6 if y == 5 else 11
        d.line((start, y - 5, start, y - 1), '#37303d')
        d.line((1, y + 1, 11, y + 1), '#69515b')
    d.line((0, 13, 15, 13), '#74606d')
    d.line((0, 14, 15, 14), '#2a2330')
    d.point([(1, 3), (10, 4), (14, 8), (3, 10)], '#80646b')
d = surface('drain', (12, 4), '#221c2a')
d.line((0, 0, 11, 0), '#736372')
for x in range(2, 11, 2):
    d.line((x, 1, x, 2), '#544853')

d = surface('ridge', (16, 5), '#332d39')
d.line((0, 0, 15, 0), '#766372')
d.line((0, 3, 15, 3), '#22212b')
d.line((0, 4, 15, 4), '#141523')
d = surface('gutter', (16, 3), '#302834')
d.line((0, 0, 15, 0), '#1f1a28')
d.line((0, 2, 15, 2), '#75646a')

positions = {}
width, x, y, row = 256, 1, 1, 0
for name, sprite in frames.items():
    w, h = sprite.size
    if x + w >= width:
        x, y, row = 1, y + row + 2, 0
    positions[name] = {'frame': dict(x=x, y=y, w=w, h=h)}
    x += w + 2
    row = max(row, h)
sheet = Image.new('RGBA', (width, y + row + 1))
for name, sprite in frames.items():
    info = positions[name]['frame']
    sheet.alpha_composite(sprite, (info['x'], info['y']))
sheet.save(ROOT / 'slum-street.png', optimize=True)
(ROOT / 'slum-street.json').write_text(json.dumps({'frames': positions}, separators=(',', ':')) + '\n')
