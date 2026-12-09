"""Bake the directional diver poses and architectural trim for the metro pilot."""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

ART = Path(__file__).resolve().parents[1] / 'src/art/metro-pilot'
INK = '#0a121f'
DARK = '#213347'
STEEL = '#46627a'
EDGE = '#8faeba'
LIGHT = '#c9e6ea'
CYAN = '#68e6f4'
PINK = '#f085ac'


def atlas(name, frames, width):
    positions, placed = {}, []
    x = y = 1
    row = 0
    for key, frame in frames.items():
        w, h = frame.size
        if x + w >= width:
            x, y, row = 1, y + row + 2, 0
        positions[key] = {'frame': dict(x=x, y=y, w=w, h=h)}
        placed.append((frame, x, y))
        x += w + 2
        row = max(row, h)
    sheet = Image.new('RGBA', (width, y + row + 1))
    for frame, x, y in placed:
        sheet.alpha_composite(frame, (x, y))
    sheet.save(ART / f'{name}.png', optimize=True)
    layout = {'frames': positions, 'meta': {'size': {'w': width, 'h': sheet.height}}}
    (ART / f'{name}.json').write_text(json.dumps(layout, separators=(',', ':')) + '\n')


def polygon(draw, points, fill, outline=None):
    draw.polygon([tuple(map(round, point)) for point in points], fill=fill, outline=outline)


def limb(draw, a, b, wide, narrow, fill):
    ax, ay = a
    bx, by = b
    length = max(1, math.hypot(bx - ax, by - ay))
    nx, ny = (ay - by) / length, (bx - ax) / length
    polygon(draw, [(ax+wide*nx, ay+wide*ny), (bx+narrow*nx, by+narrow*ny),
                   (bx-narrow*nx, by-narrow*ny), (ax-wide*nx, ay-wide*ny)], fill, INK)


def legs(dx, dy, pose, frame):
    image = Image.new('RGBA', (64, 64))
    draw = ImageDraw.Draw(image)
    # Opposite phases for the two legs. The planted foot moves opposite the world travel.
    travel = (15, 8, 0, -8, -15, -11, 0, 11)
    lift = (0, 0, 0, 0, 1, 5, 7, 4)
    feet = []
    for side in (-1, 1):
        phase = (frame + (4 if side > 0 else 0)) % 8
        stride = travel[phase] if pose == 'run' else (7 - frame*2) * side if pose == 'dash' else side
        raise_foot = lift[phase] if pose == 'run' else (2 + frame) * (side > 0) if pose == 'dash' else 0
        # The hips stay under the torso and turn slightly into the direction of travel.
        hip = (32 + side*(3 + abs(dy)*2), 34 - side*dx*2)
        stance = side*(4 + abs(dy)*2 + .75 * abs(dx))
        foot = (32 + stance + dx*stride, 51 - side*dx*2 + dy*stride - raise_foot)
        knee = ((hip[0] + foot[0])/2 + dx*(raise_foot*.43 + 2),
                (hip[1] + foot[1])/2 - raise_foot*.35 + dy*2)
        feet.append((hip, knee, foot, raise_foot))
    for order, (hip, knee, foot, airborne) in enumerate(sorted(feet, key=lambda pose: pose[2][1])):
        x, y = map(round, foot)
        if not airborne:
            draw.ellipse((x-5, y+1, x+5, y+4), fill=(7, 14, 24, 150))
        limb(draw, hip, knee, 4, 3.5, DARK if order == 0 else STEEL)
        limb(draw, knee, (x, y-2), 3.5, 2.5, '#263d53' if order == 0 else '#38556d')
        kx, ky = map(round, knee)
        polygon(draw, [(kx-3,ky-3),(kx+2,ky-3),(kx+3,ky),(kx,ky+3),(kx-3,ky+1)],
                '#4e6d80' if order == 0 else EDGE, INK)
        toe = round(dx * (3 + airborne * .18))
        polygon(draw, [(x-3,y-5),(x+3,y-5),(x+4+toe,y-1),(x+4+toe,y+2),
                       (x-4+toe,y+2),(x-4+toe,y-1)], '#182635' if order == 0 else '#314c61', INK)
        draw.line((x-2+toe, y, x+2+toe, y), fill='#688da3' if order == 0 else LIGHT)
    return image


def body(dx, dy, pose, frame):
    image = Image.new('RGBA', (64, 64))
    draw = ImageDraw.Draw(image)
    recoil = (0, 3, 1, 0)[frame] if pose == 'shoot' else 0
    dip = int(pose == 'run' and frame in (1, 4, 5)) + (2 if pose in ('hurt', 'dash') else 0)
    head_x = 32 + round(dx * (3 - recoil/2))
    head_y = 17 + dip + round(dy * 2)
    # Arms, shoulder plates and belt remain anchored even when the head turns.
    grip = (32 + dx*(16-recoil) - dy*5, 31 + dy*(16-recoil) + dx*5)
    if pose == 'reload':
        grip = (32 + dx*(12-frame) - dy*5, 35 + dy*9 + abs(frame-2))
    shoulder_y = 26 + dip
    for side in (-1, 1):
        shoulder = (32 + side*(9 - abs(dx)*2), shoulder_y + side*dx*3)
        elbow = (shoulder[0] + dx*4 + side*2, shoulder[1] + 8 + dy*3)
        hand = (grip[0] + side*1, grip[1] + side*2)
        limb(draw, shoulder, elbow, 4.5, 3.5, DARK)
        limb(draw, elbow, hand, 3.5, 2.5, STEEL if side == 1 else DARK)
    polygon(draw, [(23,23+dip),(39,23+dip),(43,28+dip),(40,36),(38,41),
                   (26,41),(23,37),(21,28+dip)], DARK, INK)
    polygon(draw, [(24,25+dip),(39,25+dip),(40,29+dip),(37,35),(27,35),(23,30)], STEEL, INK)
    draw.line((24,29+dip,27,34,37,34), fill='#68899e', width=2)
    draw.rectangle((27,37,37,40), fill='#192738')
    draw.line((27,37,36,37), fill='#8a9fac')
    draw.point((34,39), fill=CYAN)
    if dy < -.35:
        polygon(draw, [(26,24),(36,24),(39,31),(36,38),(27,37),(24,30)], '#283f54', INK)
        draw.line((28,26,34,26,35,34), fill=EDGE, width=2)
        draw.line((28,34,32,34), fill=PINK, width=2)
    else:
        draw.line((29,27+dip,31,32,33,32), fill=CYAN, width=2)
    for side in (-1, 1):
        x = round(32 + side*(10-abs(dx)*2))
        y = round(25 + dip + side*dx*3)
        polygon(draw, [(x-4,y),(x-2,y-3),(x+3,y-3),(x+5,y+2),(x+2,y+5),(x-3,y+4)], STEEL, INK)
        draw.line((x-2,y-2,x+2,y-2), fill=EDGE)
    x, y = head_x, head_y
    polygon(draw, [(x-9,y-4),(x-5,y-9),(x+3,y-10),(x+8,y-6),(x+9,y+2),
                   (x+5,y+8),(x-5,y+8),(x-9,y+3)], STEEL, INK)
    draw.line((x-7,y-4,x-4,y-8,x+3,y-8,x+6,y-6), fill=LIGHT, width=2)
    if dy >= -.35:
        face = round(dx*4)
        width = 6 - round(abs(dx)*2)
        polygon(draw, [(x+face-width,y-3),(x+face+width,y-4),(x+face+width+1,y+1),
                       (x+face+width-1,y+4),(x+face-width,y+4)], '#102c41', INK)
        draw.line((x+face-width+1,y-1,x+face+width,y-1), fill=CYAN, width=2)
        draw.point((x+face+width-1,y-2), fill=LIGHT)
    else:
        draw.line((x-5,y+2,x+5,y+2), fill='#233a4e', width=2)
        draw.line((x-2,y+4,x+2,y+4), fill=EDGE if frame % 2 else '#a7cdd3')
    if dy > -.35 or pose == 'reload':
        hand = tuple(map(round, grip))
        elbow = (32 + dx*11 - dy*8, 33 + dy*8 + dx*4)
        limb(draw, elbow, hand, 3, 2.5, STEEL)
        draw.line((*map(round, elbow), *hand), fill=EDGE)
    if pose == 'hurt':
        draw.line((x-10,y+6,x-13,y+8+frame), fill=PINK)
    return image


frames = {}
for direction in range(8):
    angle = direction * math.pi / 4
    dx, dy = math.cos(angle), math.sin(angle)
    for pose, count in (('idle', 2), ('run', 8), ('dash', 4)):
        for frame in range(count):
            frames[f'diver-legs-{direction}-{pose}/{frame}'] = legs(dx, dy, pose, frame)
    for pose, count in (('idle', 3), ('run', 8), ('dash', 4), ('shoot', 4), ('reload', 5), ('hurt', 3)):
        for frame in range(count):
            frames[f'diver-body-{direction}-{pose}/{frame}'] = body(dx, dy, pose, frame)
for frame in range(7):
    canvas = Image.new('RGBA', (64, 64))
    lower = legs(1, 0, 'dash', 2)
    upper = body(1, 0, 'hurt', min(frame, 2))
    canvas.alpha_composite(lower)
    canvas.alpha_composite(upper)
    if frame:
        canvas = canvas.rotate(-frame*13, resample=Image.Resampling.NEAREST, center=(32, 45))
    frames[f'diver-down/{frame}'] = canvas
atlas('diver', frames, 1536)
