"""Bake stronger enemy poses into the recolored pixel-art atlases."""
from pathlib import Path
import json
import re

from PIL import Image

root=Path(__file__).resolve().parents[1]/'src/art'
out=root/'architecture'
palettes={
    'metro': (4,8,13), 'metro-pilot': (5,8,14), 'slums': (11,4,10),
    'iron': (9,6,3), 'rot': (4,9,7), 'data': (4,8,16), 'zero': (11,6,17)
}
styles = {
    'legs': 'cyborg gunner sniper guard samurai bandit runner smuggler psycho merc infectedDiver avatar',
    'wings': 'drone repair ironMite dataGhost phantom interceptor dataClone chorusVoice fragment reflection zeroSegment',
    'organic': 'sporebearer stalker takeover spitter incubator regenerator chimera rotMite matriarch',
    'field': 'dataVirus singular singularity chronograph riftmaker executor seraph zeroCore chorus',
    'walker': 'brute warden butcher breaker assembler disposer architect zeroGuard archivist',
    'mount': 'turret laserDeck ironSentry rotTurret projector welder replicator magnetGuard',
}
metro_overhang = {'cyborg': 54, 'sniper': 55, 'warden': 97}
style_for = {name: style for style, names in styles.items() for name in names.split()}
enemy_pose = re.compile(r'^([^-]+)-(?:hot-?|laser-|drone-|sweep-|tech-|pool-|brood-|split-|merge-|fan-|ring-|storm-)?'
                        r'(move|idle|windup|attack|hurt)/(\d+)$')


def ramp(value, start, end):
    p = max(0, min(1, (value - start) / (end - start)))
    return p * p * (3 - 2 * p)


def pose_pixels(image, reference, style, stage, frame, last):
    """Keep joints anchored and move the pixels further from each joint."""
    x0, y0, x1, y1 = reference
    wide, tall = max(1, x1 - x0), max(1, y1 - y0)
    w, h = image.size
    step = (1, .53, -.44, -1, -.53, .44)[frame % 6] if stage == 'move' else 0
    progress = frame / max(1, last)
    charge = progress if stage == 'windup' else 0
    strike = (1, -.72, -.36, .12, 0, 0)[frame % 6] if stage == 'attack' else 0
    flinch = (1 - progress) if stage == 'hurt' else 0
    breath = ((-1, .4, 1, -.4)[frame % 4] if stage == 'idle' else 0)
    pixels = image.load()
    result = Image.new('RGBA', image.size)
    out_pixels = result.load()
    for y in range(h):
        v = (y - y0) / tall
        upper = 1 - ramp(v, .12, .48)
        lower = ramp(v, .48, .93)
        side = -1 if v < .5 else 1
        rim = ramp(abs(v - .5), .1, .47)
        for x in range(w):
            u = (x - x0) / wide
            front = ramp(u, .52, .94)
            rear = 1 - ramp(u, .06, .48)
            at_tip = max(front, rear)
            dx = .115 * front * (strike - .72 * charge) - .055 * (1 - rear) * flinch
            dy = -.065 * upper * flinch
            if style == 'legs':
                split = 2 * ramp(u, .31, .56) - 1
                pace = step * split
                dx += .16 * pace * lower - .030 * pace * upper
                dy += lower * (.062 * charge - .095 * max(0, pace)) - .038 * front * strike
            elif style == 'walker':
                dx += .12 * step * side * rim + .049 * strike * lower
                dy += side * rim * (.065 * step + .10 * charge - .095 * strike + .027 * breath)
            elif style == 'wings':
                dx += .089 * step * rim - .038 * rear * strike
                dy += side * rim * (.16 * step + .09 * charge - .14 * strike + .075 * breath)
            elif style == 'organic':
                dx += .14 * step * lower + .068 * (strike + .5 * breath) * at_tip
                dy += side * rim * (.083 * step + .091 * charge - .13 * strike + .06 * breath)
            elif style == 'field':
                dx += .076 * (front - rear) * (step + strike - .72 * charge + .6 * breath)
                dy += .115 * (front - rear) * step + side * rim * (.13 * charge - .14 * strike + .08 * breath)
            else:
                dx += .06 * step * rim - .068 * charge * front + .042 * rear * strike
                dy += side * rim * (.08 * step + .06 * charge - .08 * strike)
            sx, sy = round(x - dx * wide), round(y - dy * tall)
            if 0 <= sx < w and 0 <= sy < h:
                out_pixels[x, y] = pixels[sx, sy]
    return result


for biome,cast in palettes.items():
    source=Image.open(root/biome/'motion.png').convert('RGBA')
    animated=json.loads((root/biome/'motion.json').read_text())['frames']
    result=source.copy()
    src=source.load()
    dst=result.load()
    for name,value in animated.items():
        frame=value['frame']
        lo_x,lo_y,w,h=(frame[key] for key in ('x','y','w','h'))
        # Keep readability of timed attacks, transformation flashes and UI markers.
        flare=any(key in name for key in ('windup','/attack','death','hurt','phase'))
        for y in range(lo_y,lo_y+h):
            for x in range(lo_x,lo_x+w):
                r,g,b,a=src[x,y]
                if a<36:
                    continue
                high,low=max(r,g,b),min(r,g,b)
                l=(r*3+g*6+b)//10
                chroma=high-low
                if flare and high>=205:
                    continue
                if l<32:
                    gain=.87
                elif l<=116:
                    gain=1.025
                else:
                    gain=.94 if chroma>58 else .86
                edge=(y==lo_y or src[x,y-1][3]<32) and 26<l<145 and a>=200
                front=2 if edge and (x+y)%5 else 0
                channels=[min(255,max(0,round(c*gain+(l-c)*(.12 if l>100 else .025)
                       +t*(.55 if l<132 else .15)+front))) for c,t in zip((r,g,b),cast)]
                dst[x,y]=(*channels,a)
    # Work from the recolored frames each time. The source atlases stay editable.
    colored = result.copy()
    def rectangle(name):
        f = animated[name]['frame']
        return f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']

    if biome == 'metro-pilot':
        for name in animated:
            enemy = name.split('-', 1)[0]
            if enemy in metro_overhang:
                x, y, right, bottom = rectangle(name)
                edge = x + metro_overhang[enemy]
                # The original sheet crops carried pieces of neighbouring silhouettes.
                if edge < right and '-death/' not in name:
                    colored.paste((0, 0, 0, 0), (edge, y, right, bottom))
        result = colored.copy()

    for name in animated:
        match = enemy_pose.fullmatch(name)
        if not match or match[1] not in style_for:
            continue
        enemy, stage, index = match.groups()
        frame = int(index)
        clip = name.rsplit('/', 1)[0]
        last = frame
        while f'{clip}/{last + 1}' in animated:
            last += 1
        box = rectangle(name)
        base = f'{enemy}-idle/0'
        reference = colored.crop(rectangle(base)).getbbox() if base in animated else None
        use_rest_pose = biome == 'metro-pilot' and stage == 'move' and enemy in {
            'cyborg', 'sniper', 'gunner', 'guard', 'brute', 'warden'
        }
        original = colored.crop(rectangle(base) if use_rest_pose else box)
        if reference:
            result.paste(pose_pixels(original, reference, style_for[enemy], stage, frame, last), box)
    result.save(out/f'actors-{biome}.png',optimize=True)
