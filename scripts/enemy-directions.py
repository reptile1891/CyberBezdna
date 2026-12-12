"""Bake upright, orthographic pixel animation atlases for the six enemy rosters."""
from paint.armor import costume
from collections import defaultdict
from itertools import pairwise
import json
from math import atan2, cos, sin, pi, tau, sqrt
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw
from PIL.ImageFilter import MaxFilter

ART = Path(__file__).resolve().parents[1] / 'src/art'
OUT = ART / 'enemy-directions'
# Each model has its own hull, equipment, palette, and apparent size in world pixels.
ROSTERS = {
    'metro': {
        'gunner': ('person', 'rifle', '80604e', 'ffc05c', 27),
        'drone': ('drone', 'disk', '6a526b', 'ff467e', 23),
        'guard': ('person', 'shield', '493d68', 'd983fb', 30),
        'brute': ('walker', 'cannon', '653a55', 'ff467f', 35),
        'cyborg': ('person', 'claw', '61647c', 'e78cac', 27),
        'sniper': ('person', 'sniper', '354877', '6ac8ff', 28),
        'warden': ('walker', 'warden', '7b7f9c', 'f56a9a', 53),
    },
    'slums': {
        'bandit': ('person', 'shotgun', '885143', 'ffa453', 27),
        'butcher': ('walker', 'butcher', '79525b', 'ff697e', 52),
        'merc': ('person', 'heavy', '595049', 'ffae53', 32),
        'psycho': ('person', 'blades', '583c54', 'ff5292', 30),
        'runner': ('person', 'caster', '553d79', 'dd61ff', 27),
        'samurai': ('person', 'sword', '55394f', 'fc597c', 29),
        'smuggler': ('person', 'pack', '3b5752', 'eabc68', 28),
        'turret': ('mount', 'tripod', '3d5459', 'f86be9', 21),
    },
    'iron': {
        'welder': ('walker', 'welder', '68636a', 'ff973e', 28),
        'breaker': ('walker', 'hammer', '66616a', 'fbb250', 36),
        'repair': ('drone', 'medic', '517178', '7cf7e9', 24),
        'assembler': ('walker', 'spider', '594c49', 'ef8a40', 31),
        'magnetGuard': ('walker', 'magnet', '5c506b', '78ebf5', 30),
        'laserDeck': ('mount', 'beam', '55565f', 'ff7068', 30),
        'disposer': ('walker', 'saw', '684f48', 'ff6943', 32),
        'replicator': ('walker', 'factory', '635b66', '47d6fb', 35),
        'architect': ('walker', 'crane', '656068', 'ff9746', 58),
        'ironSentry': ('mount', 'sentry', '447079', '70dbdd', 21),
        'ironMite': ('drone', 'needle', '617179', '80edee', 16),
    },
    'rot': {
        'infectedDiver': ('person', 'infected', '654960', 'd1e758', 28),
        'sporebearer': ('beast', 'spores', '6a4c65', 'd2f362', 33),
        'stalker': ('beast', 'talons', '614169', 'dd62ac', 34),
        'takeover': ('beast', 'mite', '764e69', 'f39e82', 23),
        'spitter': ('beast', 'spitter', '6e4b75', 'bafa55', 29),
        'incubator': ('beast', 'eggs', '685075', '96ee65', 33),
        'regenerator': ('beast', 'regen', '553e6b', 'b5e46d', 33),
        'chimera': ('beast', 'chimera', '66446d', 'd9f36c', 41),
        'matriarch': ('beast', 'mother', '67355c', 'b6f247', 73),
        'rotMite': ('beast', 'mite', '714970', 'ff8f88', 16),
        'rotTurret': ('mount', 'spore', '616b4a', 'e1f86e', 23),
    },
    'data': {
        'dataGhost': ('drone', 'veil', '3a5380', '8fe2ff', 29),
        'phantom': ('drone', 'phantom', '433e75', '917aff', 30),
        'archivist': ('walker', 'archive', '3b527c', '609cff', 36),
        'dataVirus': ('core', 'virus', '623d77', 'f475e8', 24),
        'projector': ('mount', 'beam', '47577e', '96d7ff', 28),
        'interceptor': ('drone', 'intercept', '483e78', '60b8ff', 31),
        'singular': ('core', 'gravity', '514379', 'ad7aff', 35),
        'avatar': ('person', 'avatar', '504881', '9dbdff', 36),
        'chorus': ('core', 'choir', '4e5890', '8fcbff', 72),
        'dataClone': ('drone', 'phantom', '3f3c76', '7777e8', 20),
        'chorusVoice': ('core', 'voice', '3d4d8c', '68beff', 29),
    },
    'zero': {
        'zeroGuard': ('walker', 'lance', '645575', 'e794c8', 38),
        'fragment': ('drone', 'needle', '7a4c73', 'ff9fc6', 24),
        'singularity': ('core', 'gravity', '6b3b67', 'f9a4c2', 33),
        'reflection': ('drone', 'mirror', '646287', 'd7a2f9', 30),
        'chronograph': ('core', 'clock', '805e81', 'ffd2ad', 34),
        'riftmaker': ('walker', 'rift', '6c4273', 'ee83da', 39),
        'executor': ('drone', 'scythe', '633766', 'ff80b5', 34),
        'seraph': ('core', 'seraph', '796589', 'ffc4d8', 42),
        'zeroSegment': ('drone', 'segment', '705181', 'ed89dc', 29),
        'zeroCore': ('core', 'zero', '755080', 'ffd1e8', 98),
    },
}

# Eastern poses plus north and south. Horizontal mirrors supply the three western poses.
DIRECTIONS = (0, 1, 2, 6, 7)
OUTLINE = MaxFilter(3)


def rgb(hex_code):
    return tuple(bytes.fromhex(hex_code))


def shade(color, amount):
    return tuple(max(0, min(255, round(channel * amount))) for channel in color)


def mix(a, b, weight):
    return tuple(round(x + (y - x) * weight) for x, y in zip(a, b))


def centered(x, y, z, length, width, height, bevel=.24):
    a, b = length / 2, width / 2
    c = min(a, b) * bevel
    plan = [(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c),(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c)]
    low = [(x+u,y+v,z) for u,v in plan]
    high = [(x+u,y+v,z+height*.81) for u,v in plan]
    cap = [(x+u*.88,y+v*.88,z+height) for u,v in plan]
    return low, high, cap


class PixelModel:
    def __init__(self, base, accent):
        self.base = rgb(base)
        self.glow = rgb(accent)
        self.dark = mix(shade(self.base, .55), (16,18,29), .36)
        self.steel = mix(self.base, (146,168,184), .27)
        self.glass = mix(self.glow,(245,255,255),.3)
        self.faces = []

    def box(self, x, y, z, length, width, height, color, *, turn=0, glow=False, bevel=.64):
        low, high, cap = centered(x,y,z,length,width,height,bevel)
        if turn:
            ca, sa = cos(turn), sin(turn)
            def rotated(ring):
                return [(x+ca*(u-x)-sa*(v-y),y+sa*(u-x)+ca*(v-y),w) for u,v,w in ring]
            low, high, cap = map(rotated, (low, high, cap))
        for a,b in ((low,high),(high,cap)):
            for i,j in pairwise([*range(8),0]):
                self.faces.append(([a[i],a[j],b[j],b[i]],color,glow))
        self.faces.append((cap,color,glow))

    def gem(self, x,y,z, length,width,height,color, glow=False):
        # A six-sided optical element, with dark facets instead of a uniform disk.
        ring=[(x+cos(i*tau/6)*length/2, y+sin(i*tau/6)*width/2,z+height*.34) for i in range(6)]
        top=(x+length*.08,y,z+height)
        bottom=(x,y,z)
        for i,j in pairwise([*range(6),0]):
            self.faces += [([ring[i],ring[j],top],color,glow),([ring[j],ring[i],bottom],color,glow)]

    def leg(self, x, side, travel, foot, height, breadth):
        y = side * breadth
        self.box(x+travel,y,foot,5.6,3.8,2.4,self.steel)
        self.box(x+travel*.70-.5,y,foot+1.7,3.6,3.1,height*.53,self.dark)
        self.box(x+travel*.30-.7,y,foot+height*.48,4.0,3.7,height*.56,self.base)
        self.box(x+travel*.59+1.0,y,foot+height*.56,1.9,3.15,2.1,self.steel)


def person(model, gear, walk, lean, lift, recoil, hot):
    broad = 1.24 if gear in ('shield','heavy','avatar') else .84 if gear in ('sniper','sword','caster') else 1
    steps = 3.65 * walk
    for side in (-1,1):
        model.leg(-1.1, side, -side*steps, max(0,side*walk)*1.5, 9.8, 2.8*broad)
    shift=lean*.6
    model.box(shift-.6,0,9.3+lift,7.7,8.0*broad,4.5,model.dark)
    model.box(shift,0,13+lift,8,11*broad,8.9,model.base)
    model.box(shift+4.0,0,16.3+lift,1.6,6*broad,4.0,model.steel)
    model.box(shift+4.7,0,17.1+lift,1.15,4,1.4,model.glow,glow=True)
    model.box(shift-4.9,0,13.8+lift,3.7,7*broad,8.0,model.dark)
    model.box(shift-6.64,-1.7,16.2+lift,1.0,1.6,3.8,model.glow,glow=True)
    for i in (-1,0,1):
        model.box(shift-5.7,i*2.35,20.9+lift,2.1,1.0,.74,model.steel)
    helmet = model.steel if gear in ('sniper','heavy','infected') else model.base
    model.box(shift+1.3,0,21+lift,7.5,7.1,7.0,helmet)
    model.box(shift+4.4,0,23.1+lift,1.7,6.1,2.7,model.dark)
    model.box(shift+5.25,0,24.07+lift,.9,5.25,1.17,model.glass,glow=True)
    if gear in ('sniper','caster','sword'):
        model.box(shift-1.6,-2.4,26.5+lift,.9,1.1,3.5,model.steel)
        model.gem(shift-1.6,-2.4,29.4+lift,1.2,1.2,1.15,model.glow,True)
    if gear in ('rifle','heavy'):
        model.box(shift-1.2,0,26.8+lift,3.8,6.4,1.62,model.dark)
    for side in (-1,1):
        y=side*6.05*broad
        model.box(shift-.2,y,16.8+lift,5.8,4.8,4.7,model.steel)
        hand = 2.25 + .71*side*walk + lean - recoil
        model.box(shift+hand,y,12.4+lift,4.75,3.45,6.0,model.base,turn=.14*side)
        model.box(shift+hand+2.6,y*.90,12.0+lift,4.4,3.2,3.3,model.dark)
        model.box(shift-.9,y+side*2.2,18.1+lift,2.1,.92,1.0,model.glow,glow=True)
    # Torso, boots and helmet are painted. Project only the carried equipment.
    model.faces.clear()
    reach=lean-recoil
    for side in (-1,1):
        if gear in ('rifle','sniper','heavy','shotgun','pack') and side<0: continue
        model.box(4.4+reach*.6,side*4.4,13+lift,6.8,2.4,2.6,model.dark,turn=side*.16)
        model.box(6+reach*.8,side*4.8,15.6+lift,2.5,2.3,.8,model.steel)
    if gear in ('rifle','sniper','shotgun','heavy','pack'):
        length={'rifle':12,'sniper':18,'shotgun':13,'heavy':15,'pack':10}[gear]
        model.box(10+reach,4,14+lift,length,3.8 if gear=='heavy' else 2.9,3.25,model.dark)
        model.box(10+reach,4,16.75+lift,length*.86,2.4,1.0,model.steel)
        model.box(6+length*.69+reach,4,14.4+lift,2.2,3.0,2.25,model.base)
        if gear=='sniper':
            model.box(8+reach,4,17.65+lift,4,1.45,1.3,model.glow,glow=True)
        if gear=='pack':
            model.box(shift-7,0,12.1+lift,4,9,10.5,model.steel)
            model.box(shift-9.2,0,14.2+lift,1,6.5,1.7,model.glow,glow=True)
    elif gear=='shield':
        model.box(8.7+reach,-4.0,5.6+lift,3.1,11.4,17,model.steel,turn=.15)
        model.box(10.3+reach,-4.0,6.8+lift,1.3,8.9,13,model.base,turn=.15)
        model.box(11+reach,-4.0,14.8+lift,.9,6.4,1.4,model.glass,glow=True)
    elif gear in ('sword','blades','claw','infected'):
        length=12 if gear=='sword' else 6.7
        for side in ((1,) if gear=='sword' else (-1,1)):
            angle=(.66 if gear=='sword' else .18)*side - min(.5,lean*.12)
            model.box(8.1+reach,side*6.9,12.1+lift,length,1.7,1.8,model.glass,turn=angle,glow=True)
        if gear=='infected':
            for x,y,z in ((-3,-4,19),(-6,1,21),(-5,3,14)):
                model.gem(shift+x,y,z+lift,5.5,4.5,5,model.glow)
    else:
        model.gem(7.5+reach,6.1,13.3+lift,6.8,4.5,5,model.glass,True)
        if gear=='avatar':
            for side in (-1,1):
                model.gem(-4,side*7.7,15+lift,8,3.4,10,model.glow)
    if hot:
        model.box(shift-2,0,28.1+lift,1.7,4.3,.8,model.glow,glow=True)


def walker(model, gear, walk, lean, lift, recoil, hot):
    quadruped = gear in ('spider','factory','crane','archive','rift')
    for side in (-1,1):
        for axis in ((-4.6,4.9) if quadruped else (0,)):
            step=side*walk*(1 if axis>=0 else -1)
            model.leg(axis, side, step*2.35, max(0,step)*1.2, 10.1 if quadruped else 12, 6.6)
    x=lean*.5
    tall=14 if gear in ('warden','hammer','butcher') else 8.6 if gear in ('spider','cannon','saw') else 10.5
    hull=12.4 if gear in ('magnet','rift','welder') else 18.5 if gear in ('cannon','crane','spider') else 16.5
    model.box(x-1,0,8+lift,14,hull-.5,5.65,model.dark)
    model.box(x,0,12+lift,17,hull,tall,model.base)
    model.box(x-.8,0,12+tall+lift,13.1,hull-1.1,2.3,model.steel)
    model.box(x+7.7,0,14.2+lift,2.6,12.2,5.0,model.dark)
    model.box(x+9.0,0,16.9+lift,.9,8.4,1.35,model.glass,glow=True)
    model.box(x-8.3,0,13.2+lift,2.0,10.2,8.0,model.dark)
    for i in (-1,0,1):
        model.box(x-8.7,i*2.5,13.1+lift,1.3,1.15,6.15,model.steel)
    for side in (-1,1):
        y=side*8.15
        model.box(x-2,y,17+lift,9.2,4.25,6.7,model.steel)
        model.box(x+1.3,y,11.2+lift,8.0,4.6,8.9,model.base)
        model.box(x-9.45,side*3.1,16.5+lift,.9,2.0,2.3,model.glow,glow=True)
        model.box(x+3.1,y+side*2.0,14.4+lift,4.1,.74,3.8,model.dark)
        model.box(x+1.8,y+side*2.43,15.1+lift,1.15,.84,1.9,model.glow,glow=True)
        tip=lean-recoil
        if gear in ('warden','cannon','lance','welder','crane','archive','rift'):
            length={'warden':12,'cannon':10,'lance':16,'welder':7,'crane':14,'archive':6,'rift':11}[gear]
            model.box(7.2+tip,y,14.4+lift,length,4.0,4.8,model.dark,turn=side*(.21 if gear=='crane' else .04))
            model.box(7.8+tip,y,18.3+lift,length*.68,2.55,1.0,model.steel)
            if hot or gear in ('rift','welder','archive'):
                model.gem(8+length*.42+tip,y,15+lift,3.7,3,4,model.glow,True)
        elif gear in ('saw','butcher','hammer','magnet'):
            if gear in ('saw','butcher'):
                model.gem(11+tip,y,11.2+lift,8.3,3.35,8.5,model.steel)
                model.box(11+tip,y+side*1.1,13.7+lift,3.0,1.8,2.9,model.glow,glow=True)
            else:
                model.box(9+tip,y,12+lift,6.3,4.4,8.6,model.steel)
                model.box(12.1+tip,y,14+lift,2.2,4.8,4,model.glow,glow=True)
        else:
            model.box(6.7+tip,y,10.2+lift,7,3,3.9,model.dark,turn=side*.37)
    if gear in ('factory','crane'):
        model.gem(-2.2,0,14+tall+lift,9,9,5.1,model.glow,hot)
    if gear=='warden':
        model.box(-2,0,15+tall+lift,9.3,10.4,3.7,model.base)
        model.box(2.4,0,16.1+tall+lift,1.2,6.5,1.8,model.glass,glow=True)
        model.box(-8.1,0,19+lift,2.1,10.2,6.55,model.dark)
        for side in (-1,1):
            model.box(-1.6,side*7.1,13.3+tall+lift,7.9,3.1,2.2,model.dark)
            model.box(-1.8,side*7.1,15.38+tall+lift,5.2,1.85,.72,model.glow,glow=True)
            model.box(-8.2,side*4.9,20.0+lift,2.0,1.6,4.3,model.steel)
            model.box(-9.2,side*2.75,22.0+lift,.9,2.5,2.25,model.glow,glow=True)
        for i in (-2,-1,0,1,2):
            model.box(9.2,i*1.95,13.1+lift,.65,1.02,3.4,model.steel)
    if gear=='butcher':
        model.box(3.9,0,13+tall+lift,6.1,6.5,5.7,rgb('b38785'))
        model.box(7.05,0,14.55+tall+lift,.8,4.85,1.18,model.glow,glow=True)
        model.gem(-5.3,-4.5,13+tall+lift,7,5.7,5.3,model.glow,hot)


def drone(model, gear, walk, lean, lift, recoil, hot):
    disk = gear=='disk'
    blade = gear in ('scythe','mirror','segment','intercept')
    hull = 14.8 if disk else 17.2
    z=10 + lift
    model.box(lean*.3,0,z,hull,11 if disk else 8.6,5.3,model.base)
    model.gem(2.4,0,z+4,10.1,7.8,5.5,model.steel)
    model.box(7.9+lean*.4,0,z+1.35,2.1,5,2.0,model.glass,glow=True)
    for side in (-1,1):
        offset=side*walk*1.2
        w=7.8 if blade or disk else 5.2
        model.box(-2.7,side*6,z+offset,11.2 if blade else 7.3,w,2.4,model.steel,turn=side*(.46 if blade else .19))
        model.box(-3.9,side*(8.9 if blade else 6.9),z+offset-.9,4.8,3.9,3.1,model.dark,turn=side*.28)
        model.gem(-6.3,side*(8.9 if blade else 6.9),z+offset-.25,3.3,2.5,3.6,model.glow,True)
        if disk or gear=='medic':
            model.box(1.0,side*8.1,z+offset+2.6,7.2,6.4,1.7,model.base,turn=walk*.38)
        if gear in ('needle','intercept','segment'):
            model.box(8.7+lean-recoil,side*3.9,z,5.7,2.1,2.2,model.dark)
    if gear in ('veil','phantom','mirror'):
        model.gem(-8+walk,0,z-.9,9.5,6.6,4.9,model.glow,hot)


def mount(model, gear, walk, lean, lift, recoil, hot):
    for i in range(3):
        angle=i*tau/3 + .3
        model.box(5.5*cos(angle),5.5*sin(angle),0,8,3.5,3.2,model.dark,turn=angle)
    model.box(0,0,2.7,11,11,4.5,model.steel)
    model.box(-1.2,0,6.8,9.2,10,7.0,model.base)
    model.box(-2.4,0,13.3,7.2,8,2.2,model.steel)
    if gear=='spore':
        model.gem(2.9+lean,0,7,11,8.4,10.2,model.glow,hot)
        model.gem(-3.8,0,12.8,6,6,6.5,model.base)
    else:
        length=15 if gear=='beam' else 9.7
        model.box(5.7+lean-recoil,0,9.8,length,4.5,4,model.dark)
        model.box(5.4+lean-recoil,0,13.3,length*.70,2.8,1.1,model.steel)
        model.box(6+length*.42+lean-recoil,0,10.1,2.75,5.3,4.1,model.base)
        model.box(6.5+length*.53+lean-recoil,0,11.4,.85,3.4,1.55,model.glow,glow=True)


def beast(model, gear, walk, lean, lift, recoil, hot):
    mother=gear=='mother'
    low=gear=='mite'
    tall=8.5 if low else 12+lift
    for side in (-1,1):
        for index,x in enumerate((-5.7,0,5.8) if mother else (-4.2,4.5)):
            stride=side*walk*(-1)**index
            y=side*(8.2 if mother else 6.5)
            model.box(x+stride*2.7,y,2,7,3.4,3.3,model.dark,turn=.52*side)
            model.gem(x+stride,y*.79,1.3,5.8,5.1,7.8,model.base)
            model.gem(x+3.1+stride*2.7,y*1.17,1.4,4.1,2.2,2.6,model.steel)
    model.gem(-3.5,0,3.2,18.5,15, tall,model.base)
    model.gem(5.5+lean*.6,0,3.8,14,11.2,tall*.92,model.steel)
    model.gem(10.3+lean,0,4.6,8.2,6.4,5.7,model.dark)
    for side in (-1,1):
        model.gem(9.4+lean,side*3.0,8.6,3.7,1.3,2.1,model.glow,True)
        model.gem(11.9+lean,side*2.5,4.4,5,1.9,3.2,model.steel)
    if gear in ('spores','eggs','regen','mother','spitter'):
        for i,(x,y) in enumerate(((-7,-3.3),(-7,3.3),(-3,0),(2,-3.5),(2,3.5))):
            size=6.9 if gear in ('eggs','mother') else 4.7
            model.gem(x,y,8.2+lift,size,size,4.8+(i%2)+walk*.3,model.glow,hot or i==2)
    else:
        for i in range(4):
            model.gem(-7+i*3.1,(-1)**i*2.5,8.8+lift,4.3,3.7,6.2,model.base)
    if gear in ('chimera','talons','mother'):
        for side in (-1,1):
            model.box(4.8+lean,side*8.5,9.2+lift,10,3.5,3.45,model.base,turn=.53*side)
            model.gem(10.8+lean+walk,side*11,8.3+lift,10,4.5,5.5,model.glow,hot)
            if mother:
                model.gem(-6.9,side*9.6,8.3+lift,12,8.4,11.3,model.base)
                model.gem(-6.6,side*10.6,12.6+lift,6.3,6.6,6.6,model.glow,hot)
    if mother:
        model.gem(.5,0,12.3+lift,11.5,10,9.7,model.steel)
        model.gem(4.0,0,16.2+lift,7,6.6,5.7,model.glass,True)
    model.gem(-11.1,walk*3,3.3,11.5,3.9,5.4,model.base)


def core(model, gear, walk, lean, lift, recoil, hot):
    z=7.5+lift
    count=8 if gear in ('zero','choir','seraph') else 6 if gear!='virus' else 5
    reach=11.4 if gear in ('zero','seraph','clock') else 9.5
    for i in range(count):
        theta=i*tau/count+.18*walk
        raised = 3.5 + 2.5*cos(theta+walk)
        x,y=reach*cos(theta),reach*sin(theta)
        model.box(x,y,z+raised,8.2,2.8,3.0,model.dark,turn=theta)
        model.gem(x,y,z+raised+1.5,5,4.9,7.5+(3.0 if gear=='seraph' else 0),model.steel)
        model.gem(x*1.15,y*1.15,z+raised+2.3,4.3,2.3,3.25,model.glow,hot or i%2==0)
        if gear=='clock':
            model.box(x*.68,y*.68,z+raised+4,5.3,1.5,.9,model.glass,turn=theta,glow=True)
    model.box(-1.0,0,z,12.3,12.3,4.4,model.dark)
    model.gem(0,0,z+2,12.8,12.8,13.3,model.steel)
    model.gem(1.4+lean*.58,0,z+5.7,10.5,9.0,9.1,model.glow,True)
    model.gem(2.1+lean*.58,0,z+9,6.4,5.9,7.8,model.glass,True)
    if gear in ('zero','choir','voice'):
        for side in (-1,1):
            model.gem(-4,side*5.7,z+3.5,7.8,4.1,16.0,model.base)
            model.gem(-4,side*5.7,z+11,4.5,3,7.5,model.glow,True)
        model.box(6.5,0,z+7.8,3.3,6.4,2.3,model.dark)
        model.box(8.2,0,z+8.8,1.1,5.4,1.5,model.glass,glow=True)


BUILDERS={'person':person,'walker':walker,'drone':drone,'mount':mount,'beast':beast,'core':core}


def silhouette(model, kind, gear, size, direction, clip, index, length):
    progress=index/max(length-1,1)
    locomotion=clip.endswith('move')
    hot=clip.startswith('hot') or clip=='phase'
    gait = sin(tau*index/length) if locomotion else 0
    bob=(.62*abs(gait) if locomotion else .44*sin(tau*index/length))
    if kind in ('drone','core'):
        bob *= 2.4
    charge = progress if clip.endswith('windup') else 0
    strike = max(0,1-progress*1.45) if clip.endswith('attack') else 0
    hurt = 1-progress if clip=='hurt' else 0
    # Separate moves for telegraphed variants of the same boss.
    spread = .66 if any(tag in clip for tag in ('sweep','fan','ring','brood')) else 1
    tech = any(tag in clip for tag in ('laser','drone','pool','split','merge','tech','storm'))
    BUILDERS[kind](model,gear,gait,spread*(4.2*strike-3*charge-4*hurt),
                   bob + (1.8*charge if tech else -.9*charge) - hurt, strike*(3 if tech else 2.1), hot or tech)
    fall=progress if clip=='death' else -1
    rig=render(model,kind,size,direction,fall)
    return costume(rig,model,kind,gear,size,direction,gait,bob,charge,strike,hurt,fall,hot)


def normal(a,b,c):
    u=[b[i]-a[i] for i in range(3)]
    v=[c[i]-a[i] for i in range(3)]
    cross=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
    mag=sqrt(sum(n*n for n in cross)) or 1
    return tuple(n/mag for n in cross)


def plate_detail(draw, pixels, color, upper):
    area = abs(sum(x*q-y*p for (x,y),(p,q) in pairwise([*pixels,pixels[0]]))) / 2
    if area < (34 if upper else 48):
        return
    if upper:
        center = tuple(sum(point[i] for point in pixels)/len(pixels) for i in range(2))
        lip = [tuple(round(c + (v-c)*.69) for c,v in zip(center,point)) for point in pixels]
        draw.line([*lip,lip[0]], fill=shade(color,.74))
        edge=min(pairwise([*lip,lip[0]]),key=lambda p:p[0][1]+p[1][1])
        draw.line(edge,fill=shade(color,1.22))
    elif len(pixels)==4:
        # A recessed cooling seam within the visible side of the panel.
        a,b,c,d=pixels
        def part(u,v):
            return tuple(round(((1-u)*a[i]+u*b[i])*(1-v)+((1-u)*d[i]+u*c[i])*v) for i in range(2))
        corners = [part(.23,.29),part(.77,.29),part(.77,.52),part(.23,.52)]
        draw.polygon(corners,fill=shade(color,.64))
        if area>=105:
            for u in (.34,.49,.64):
                draw.line((part(u,.32),part(u,.48)),fill=shade(color,1.10))


def render(model, kind, size, direction, collapse):
    # Yaw only in the ground plane. The camera and the vertical axis stay fixed.
    width, height = round(size*2.1)+12, round(size*1.9)+12
    scale=size/(27.5 if kind in ('person','core') else 29 if kind=='walker' else 28 if kind=='beast' else 25)
    pitch=0.56
    bearing=direction*pi/4
    yaw=atan2(sin(bearing)/pitch,cos(bearing))
    cy,sy=cos(yaw),sin(yaw)
    image=Image.new('RGBA',(width,height))
    draw=ImageDraw.Draw(image)
    faces=[]
    settle=max(0,collapse)
    fall=settle**1.24
    for vertices, color, emissive in model.faces:
        pos=[]
        for x,y,z in vertices:
            if collapse>=0:
                tilt=fall*(.9 if kind in ('person','walker') else .35)
                x,z=x*cos(tilt)-z*sin(tilt), max(0,(z*cos(tilt)+x*sin(tilt)*.64)*(1-.68*fall))
            pos.append((cy*x-sy*y, sy*x+cy*y,z))
        nx,ny,nz=normal(*pos[:3]); facing=ny*.83+nz*pitch
        if facing<=.015:
            continue
        light=max(0,-nx*.38-ny*.34+.86*nz)
        amount=(.70+.39*light+.10*max(ny,0)) if not emissive else (.90+.25*light)
        fill=shade(color,amount*(1-.38*settle))
        pixels=[(round(width*.50+x*scale),round(height*.61+size*.12+(y*pitch-z*.82)*scale)) for x,y,z in pos]
        depth=sum(y*.83+z*pitch for x,y,z in pos)/len(pos)
        faces.append((depth,pixels,fill,nz,emissive))
    for _, pixels, fill, nz, emissive in sorted(faces,key=lambda item:item[0]):
        draw.polygon(pixels,fill=fill)
        if not emissive and kind in ('person','walker','drone','mount'):
            plate_detail(draw,pixels,fill,nz>.63)
        if nz > .63 and min(p[0] for p in pixels)+3 < max(p[0] for p in pixels):
            pair=min(pairwise([*pixels,pixels[0]]),key=lambda p:p[0][1]+p[1][1])
            draw.line(pair,fill=shade(fill,1.16))
    bounds = image.getbbox()
    if not bounds or min(bounds[0],bounds[1],width-bounds[2],height-bounds[3]) <= 1:
        raise ValueError(f'empty or clipped render: {kind}, {size}, {direction}, {collapse}, {bounds}')
    border=ImageChops.subtract(image.getchannel('A').filter(OUTLINE),image.getchannel('A'))
    outline=Image.new('RGBA',image.size,(12,15,26,255));outline.putalpha(border)
    return Image.alpha_composite(outline,image)


def bake(biome, roster):
    source=ART/('metro-pilot' if biome=='metro' else biome)/'motion.json'
    sizes=defaultdict(int)
    for key in json.loads(source.read_text())['frames']:
        clip, frame=key.split('/')
        if clip.split('-',1)[0] in roster:
            sizes[clip]=max(sizes[clip],int(frame)+1)
    for name in roster:
        for action, count in (('idle',3),('move',6),('windup',3),('attack',4),('hurt',3),('death',5)):
            sizes.setdefault(f'{name}-{action}',count)
    sprites=[]
    clips={}
    for clip, length in sorted(sizes.items()):
        name, action=clip.split('-',1)
        kind, gear, color, accent, size=roster[name]
        directions=[]
        for direction in DIRECTIONS:
            frames=[]
            for frame in range(length):
                image=silhouette(PixelModel(color,accent),kind,gear,size,direction,action,frame,length)
                box=image.getbbox()
                frames.append(len(sprites))
                sprites.append((box,image.size,image.crop(box)))
            directions.append(frames)
        clips[clip]=directions
    return sprites, clips


def pack(biome, sprites, clips):
    limit=1024
    pages=[]
    unique={}
    frames={}
    # Pack taller sprites first to keep the large boss silhouettes together.
    for ident,(box,size,sprite) in sorted(enumerate(sprites),key=lambda item:-item[1][2].height):
        signature=(box,size,sprite.tobytes())
        if signature in unique:
            frames[str(ident)] = unique[signature]
            continue
        if not pages:
            pages.append({'sheet':Image.new('RGBA',(limit,limit)), 'used':1, 'shelves':[], 'frames':{}})
        w,h=sprite.size
        shelf=None
        for page in pages:
            shelf=next((lane for lane in page['shelves'] if lane[2]>=h and lane[0]+w+1<=limit),None)
            if shelf is not None:
                break
        if shelf is None:
            page=next((page for page in pages if page['used']+h+1<=limit),None)
            if page is None:
                page={'sheet':Image.new('RGBA',(limit,limit)), 'used':1, 'shelves':[], 'frames':{}}
                pages.append(page)
            shelf=[1,page['used'],h]
            page['shelves'].append(shelf)
            page['used']+=h+1
        x,y=shelf[:2]
        shelf[0]+=w+1
        page['sheet'].paste(sprite,(x,y))
        page['frames'][str(ident)]={'frame':{'x':x,'y':y,'w':w,'h':h},'trimmed':True,
                                   'spriteSourceSize':{'x':box[0],'y':box[1],'w':w,'h':h},
                                   'sourceSize':{'w':size[0],'h':size[1]}}
        unique[signature]=ident
        frames[str(ident)]=ident
    remapped={clip:[[frames[str(n)] for n in sequence] for sequence in records] for clip,records in clips.items()}
    # Replace the biome's pages after all of its poses have been rendered and checked.
    for prior in OUT.glob(f'{biome}-*.png'):
        prior.unlink()
    layout={'pages':[],'clips':remapped}
    for index,page in enumerate(pages):
        image=page['sheet'].crop((0,0,limit,page['used']))
        # A local palette per page keeps download size down on phones.
        image.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(
            OUT/f'{biome}-{index}.png',optimize=True)
        layout['pages'].append({'frames':page['frames']})
    (OUT/f'{biome}.json').write_text(json.dumps(layout,separators=(',',':'))+'\n')
    print(f'{biome}: {len(sprites)} poses, {len(unique)} unique, {len(pages)} pages',flush=True)


if __name__=='__main__':
    import sys
    OUT.mkdir(exist_ok=True)
    for biome,roster in ROSTERS.items():
        if not sys.argv[1:] or biome in sys.argv[1:]:
            pack(biome,*bake(biome,roster))
