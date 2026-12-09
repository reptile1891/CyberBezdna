"""Build the small pixel atlas used by the 0.9.7 effect pool."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parents[1] / "src/art/metro/living-effects"
sheet = Image.new("RGBA", (256, 96))
frames = {}
white = (255, 255, 255, 255)
mid = (210, 216, 226, 190)
dim = (190, 208, 222, 92)


def frame(name, paint):
    i = len(frames)
    x, y = i % 8 * 32, i // 8 * 32
    chip = Image.new("RGBA", (32, 32))
    paint(ImageDraw.Draw(chip))
    sheet.paste(chip, (x, y))
    frames[name] = {"frame": {"x": x, "y": y, "w": 32, "h": 32}}


def rails(d):
    d.polygon([(3, 16), (11, 12), (31, 16), (11, 20)], fill=mid)
    d.rectangle((8, 15, 29, 17), fill=white)
    for y in (10, 22):
        d.line([(6, y), (16, y), (23, 16)], fill=dim, width=1)


def halo(d):
    d.ellipse((9, 4, 23, 27), outline=mid, width=2)
    d.rectangle((2, 15, 29, 16), fill=white)
    d.line([(23, 5), (26, 8), (26, 23), (23, 26)], fill=dim)


def inward(d):
    d.ellipse((5, 6, 25, 26), outline=dim, width=3)
    d.arc((10, 7, 22, 25), -80, 95, white, width=2)
    d.polygon([(15, 12), (22, 16), (15, 20), (17, 16)], fill=white)


def vent(d):
    for y in (9, 16, 23):
        d.polygon([(6, 14), (22, y-3), (28, y), (18, y+2), (6, 18)], fill=mid)
        d.line([(10, 16), (19, y), (24, y)], fill=white, width=2)


def spit(d):
    for x, y, w in [(14, 14, 3), (19, 9, 2), (24, 16, 4), (19, 20, 2), (28, 12, 1)]:
        d.ellipse((x-w, y-w, x+w, y+w), fill=mid)
        d.point((x, y), fill=white)


def arc(d, heavy=False):
    d.arc((-13, -1, 25, 32), -69, 68, dim, width=5 if heavy else 3)
    d.arc((-8, 1, 28, 31), -63, 66, white, width=3 if heavy else 1)
    if heavy:
        d.arc((-2, 7, 31, 25), -68, 43, mid, width=2)


def split(d):
    d.line([(2, 15), (10, 15), (15, 7), (22, 7), (18, 12), (30, 12)], fill=white, width=2)
    d.line([(2, 17), (9, 17), (14, 24), (25, 24), (24, 20), (30, 20)], fill=mid, width=2)


def steam(d):
    d.polygon([(8, 19), (9, 14), (14, 12), (14, 7), (21, 6), (24, 10), (23, 16), (27, 21), (23, 26), (14, 25)], fill=dim)
    d.line([(11, 19), (13, 16), (20, 16), (23, 13), (22, 10)], fill=mid, width=2)


def motes(d):
    for x, y, size in [(10, 18, 1), (12, 12, 2), (19, 21, 2), (20, 9, 1), (24, 17, 1)]:
        d.rectangle((x, y, x + size, y + size), fill=white if size == 2 else mid)


def casing(d):
    d.rectangle((12, 14, 20, 17), fill=mid)
    d.line((13, 14, 19, 14), fill=white)
    d.line((12, 14, 12, 17), fill=white)
    d.line((20, 14, 20, 17), fill=dim)


for name, paint in [
    ('rails', rails), ('halo', halo), ('inward', inward), ('vent', vent), ('spit', spit),
    ('lash', arc), ('cleave', lambda d: arc(d, True)), ('split', split),
    ('steam', steam), ('motes', motes), ('casing', casing),
]:
    frame(name, paint)

sheet.save(out.with_suffix(".png"), optimize=True)
out.with_suffix(".json").write_text(json.dumps({"frames": frames, "meta": {"size": {"w": 256, "h": 96}}}, indent=2) + "\n")
