"""Draw the original pixel wordmark and title-screen pictograms."""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'src' / 'art' / 'title'

# Letter outlines on a 44 by 38 pixel grid, with separate cutouts.
GLYPHS = {
    'N': ([(0, 0), (12, 0), (31, 22), (31, 0), (44, 0), (44, 38), (31, 38), (13, 16), (13, 38), (0, 38)], []),
    'E': ([(0, 0), (44, 0), (36, 9), (13, 9), (13, 14), (35, 14), (29, 23), (13, 23), (13, 29), (44, 29), (37, 38), (0, 38)], []),
    'O': ([(9, 0), (38, 0), (44, 6), (44, 30), (36, 38), (7, 38), (0, 31), (0, 8)],
          [[(16, 10), (29, 10), (31, 13), (31, 24), (28, 27), (15, 27), (13, 25), (13, 13)]]),
    'D': ([(0, 0), (32, 0), (44, 11), (44, 26), (32, 38), (0, 38)],
          [[(13, 10), (26, 10), (31, 15), (31, 23), (26, 28), (13, 28)]]),
    'I': ([(0, 0), (24, 0), (24, 8), (18, 8), (18, 30), (24, 30), (24, 38), (0, 38), (0, 30), (6, 30), (6, 8), (0, 8)], []),
    'V': ([(0, 0), (14, 0), (23, 24), (34, 0), (48, 0), (30, 38), (16, 38)], []),
}


def letters(word, x, y, stretch=1):
    mask = Image.new('L', (248, 112))
    pen = ImageDraw.Draw(mask)
    for char in word:
        shape, cuts = GLYPHS[char]

        def points(vertices):
            return [(round(x + px * stretch + (38 - py) * .26), y + py) for px, py in vertices]

        pen.polygon(points(shape), fill=255)
        for cut in cuts:
            pen.polygon(points(cut), fill=0)
        x += round((max(px for px, _ in shape) + 5) * stretch)
    return mask


def wordmark():
    logo = Image.new('RGBA', (248, 112))
    upper, lower = letters('NEON', 17, 8), letters('DIVE', 7, 57, 1.18)
    for mask, depth, edge in [(upper, '#692758', '#f775ab'), (lower, '#145f79', '#53f2de')]:
        for x, y, tint in ((0, 6, '#070c18'), (0, 4, depth), (-2, 0, depth), (0, -1, edge)):
            logo.paste(tint, (x, y, x + mask.width, y + mask.height), mask)
    colors = Image.new('RGBA', logo.size)
    pen = ImageDraw.Draw(colors)
    for y in range(112):
        color = ('#fdf4ed' if y < 25 else '#eddae7' if y < 35 else '#ff95b7') if y < 53 \
            else ('#d4fff0' if y < 72 else '#87f4db' if y < 83 else '#4fcdbf')
        pen.line((0, y, 247, y), fill=color)
    logo.paste(colors, (0, 0), upper)
    logo.paste(colors, (0, 0), lower)
    pen = ImageDraw.Draw(logo)
    rng = Random(2186)
    for mask, y0, y1, color in [(upper, 8, 46, '#a3557e'), (lower, 57, 95, '#367e8e')]:
        for _ in range(81):
            x, y = rng.randrange(15, 222), rng.randrange(y0, y1)
            if mask.getpixel((x, y)) and mask.getpixel((x + 2, y)):
                pen.line((x, y, x + rng.randrange(1, 3), y), fill=color)
    for i, tone in enumerate(('#f775ab', '#bc547f', '#69445d')):
        pen.line((212 + i * 7, 40, 221 + i * 7, 32), fill=tone, width=2)
    pen.line((13, 105, 176, 105, 184, 100, 218, 100), fill='#368e95', width=1)
    pen.rectangle((187, 104, 210, 105), fill='#e681ab')
    pen.rectangle((214, 104, 221, 105), fill='#843654')
    logo.save(OUT / 'wordmark.png', optimize=True)


def pictograms():
    sheet = Image.new('RGBA', (112, 16))
    ink = '#97e5d7'
    for i in range(7):
        icon = Image.new('RGBA', (16, 16))
        pen = ImageDraw.Draw(icon)
        if i == 0:  # Continue
            pen.line((2, 3, 10, 3, 14, 7, 10, 11, 2, 11), fill=ink, width=2)
            pen.line((2, 1, 2, 13), fill=ink)
        elif i == 1:  # Descent
            pen.line((7, 1, 7, 11), fill=ink, width=2)
            pen.line((2, 6, 7, 11, 12, 6), fill=ink, width=2)
            pen.line((2, 14, 12, 14), fill=ink)
        elif i == 2:  # Shelter hatch
            pen.polygon(((2, 5), (7, 1), (13, 5), (13, 13), (2, 13)), outline=ink)
            pen.rectangle((5, 6, 10, 13), outline=ink)
            pen.point((9, 10), fill=ink)
        elif i == 3:  # Archive box
            pen.rectangle((2, 5, 13, 13), outline=ink)
            pen.rectangle((1, 2, 14, 5), outline=ink)
            pen.line((6, 8, 9, 8), fill=ink, width=2)
        elif i == 4:  # Personnel badge
            pen.rectangle((2, 1, 13, 14), outline=ink)
            pen.ellipse((6, 3, 9, 6), fill=ink)
            pen.line((5, 9, 10, 9), fill=ink)
            pen.line((5, 11, 10, 11), fill=ink)
        elif i == 5:  # Equalizer switches
            for x, y in ((2, 9), (7, 4), (12, 7)):
                pen.line((x, 2, x, 13), fill=ink)
                pen.rectangle((x - 1, y - 1, x + 1, y + 1), fill=ink)
        else:  # Crew
            pen.rectangle((3, 3, 6, 6), fill=ink)
            pen.rectangle((10, 3, 13, 6), fill=ink)
            pen.line((1, 12, 1, 9, 8, 9, 8, 12, 14, 12, 14, 9, 11, 9), fill=ink)
        sheet.paste(icon, (i * 16, 0))
    sheet.save(OUT / 'icons.png', optimize=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    wordmark()
    pictograms()
