"""Offline paint layer for the projected enemy rigs. No textures generated in game."""
from functools import lru_cache
from math import cos, sin, pi
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageDraw, ImageFilter

here = Path(__file__).parent
humans = Image.open(here/'divers.png')
crews = Image.open(here/'crews.png')
uniforms = {'sword':0, 'heavy':1, 'caster':2, 'blades':2, 'pack':3, 'shotgun':3}
machines = Image.open(here/'monsters.png')
profiles = Image.open(here/'profiles.png')
rear = Image.open(here/'backs.png')
bosses = Image.open(here/'boss-turns.png')
# Index in the painted source. Model-specific weapons and legs stay on the rig.
shells = {
    'warden':0,'butcher':1,'crane':2,'mother':3,'choir':4,'zero':5,
    'disk':6,'medic':6,'needle':6,'cannon':7,'spider':8,'hammer':9,
    'tripod':10,'beam':10,'sentry':10,'welder':11,'saw':9,'magnet':19,
    'factory':11,'talons':12,'spores':13,'mite':14,'eggs':15,'spitter':16,
    'regen':12,'chimera':17,'spore':15,'veil':18,'phantom':18,'archive':19,
    'virus':20,'intercept':19,'gravity':20,'voice':21,'lance':21,'mirror':21,
    'clock':23,'rift':20,'scythe':22,'seraph':22,'segment':23
}


@lru_cache(None)
def layer(gear, direction, size, glow, base):
    human=gear not in shells
    if human:
        row=3 if gear in ('caster','sword','pack','shotgun','blades','sniper','infected') else 2
        col={0:2,1:1,2:0,6:4,7:3}[direction]
        atlas=humans
        if gear in uniforms:
            atlas=crews
            row=uniforms[gear]
        src=atlas.crop((84*col,128*row,84*col+84,128*row+128))
    else:
        row,col=divmod(shells[gear],6)
        atlas=machines
        if row==0 and direction in (6,7,0):
            atlas=bosses
            row=int(direction!=0)
        elif row and direction in (0,6,7):
            atlas=profiles if direction==0 else rear
            row-=1
        src=atlas.crop((108*col,108*row,108*col+108,108*row+108))
    src=src.crop(src.getbbox())
    ratio=size/(src.height if human else max(src.size))
    width=round(src.width*ratio)
    if human and gear in ('shield','heavy','avatar'):width=round(width*1.22)
    src=src.resize((width,round(src.height*ratio)),Image.Resampling.LANCZOS)
    src=ImageEnhance.Brightness(src).enhance(1 if human else .87)
    src=ImageEnhance.Sharpness(src).enhance(1.36)
    for y in range(src.height):
        for x in range(width):
            r,g,b,a=src.getpixel((x,y))
            if a<125:
                src.putpixel((x,y),(0,0,0,0))
                continue
            lum=max(r,g,b)
            if shells.get(gear,10)>=6:
                weight=.58 if lum-min(r,g,b)>55 else .16
                ink=glow if lum>130 else base
                rgb=tuple(min(255,round(v*(1-weight)+lum*ink[i]*weight/221)) for i,v in enumerate((r,g,b)))
                src.putpixel((x,y),rgb+(255,))
            else:src.putpixel((x,y),(r,g,b,255))
    if human and direction<=2:
        eye=round((.88,.69,.5)[direction]*width)
        ImageDraw.Draw(src).line((eye-1,round(size*.11),eye+1,round(size*.11)),glow)
    return src


def costume(rig, model, kind, gear, size, direction, gait, bob, windup, attack, hurt, fall, hot):
    person=kind=='person'
    boss=shells.get(gear,10)<6
    scale=size/30
    heading=direction*pi/4
    dx,dy=cos(heading),sin(heading)
    flying=kind in ('drone','core')
    stride=scale*gait
    push=scale*(attack*3.4-2*windup-2.7*hurt)
    center=round(rig.width/2+dx*push)
    ground=round(rig.height*.61)
    y=ground+round(size*(.13 if flying else .22)+dy*push*.55)
    source=layer(gear,direction,size,model.glow,model.base)
    im=Image.new('RGBA',rig.size)
    w,h=source.size
    x=center-w//2
    top=y-h
    if person:
        # Plant one foot, lift and advance the other. The rig carries the gear.
        for side in (-1,1):
            l,r=(0,w//2+1) if side<0 else (w//2,w)
            a=int(h*.58)
            # Keep each hip attached while the ankle travels. Only the free foot lifts.
            step=side*stride
            length=h-a
            advance=round(step*dx*4)
            reach=length+round(step*dy*2-max(0,step)*1.5)
            pad=abs(advance)
            leg=source.crop((l,a,r,h)).transform((r-l+2*pad,reach),Image.Transform.AFFINE,
                (1,-advance/reach,-pad,0,length/reach,0),Image.Resampling.NEAREST)
            im.alpha_composite(leg,(x+l-pad,top+a))
        im.alpha_composite(source.crop((0,0,w,int(h*.68))),(x,top-round(bob*scale)))
    else:
        # Near/far manipulators open independently of the heart or cockpit.
        motion=round((bob+windup*1.5-attack)*scale)
        cut=max(2,w//4)
        for side in (-1,1):
            l,r=(0,cut+1) if side<0 else (w-cut-1,w)
            panel=source.crop((l,0,r,h))
            lift=round(side*stride*1.8-scale*(3*windup-attack*2))
            if boss or flying:
                panel=panel.rotate(side*(windup*12-attack*7+gait*3),center=(cut if side<0 else 0,h//2))
            im.alpha_composite(panel,(x+l,top+lift-(motion if flying else 0)))
        yaw=round(dx*size*.024)
        # Shift the centre seam towards the aim direction, keeping the base upright.
        im.alpha_composite(source.crop((cut-2,0,w-cut+2,h)),(x+cut-2+yaw,top-motion))
    if not person:
        # Keep projected tools, legs and thrusters close to the tailored shell.
        # Remove the old boxy chassis behind its head and between open claws.
        margin=2 if boss else 3
        silhouette=im.getchannel('A')
        scope=silhouette.filter(ImageFilter.MaxFilter(1+margin*2))
        if boss:
            scope=ImageChops.subtract(scope,silhouette)
        rig.putalpha(ImageChops.multiply(rig.getchannel('A'),scope))
    if windup or attack or hot:
        im=ImageEnhance.Brightness(im).enhance(1+.15*windup+.12*attack+.07*hot)
    if fall>0:
        im=im.rotate(-76*fall if person else -15*fall,center=(center,y-h//2))
        sh=max(1,round(im.height*(1-.59*fall)))
        im=ImageEnhance.Brightness(im.resize((im.width,sh),Image.Resampling.NEAREST)).enhance(1-.48*fall)
        low=Image.new('RGBA',rig.size)
        low.alpha_composite(im,(round(-dx*size*.18*fall),round(y*(1-sh/rig.height))))
        im=low
    # In a side or front pose, draw the weapon over the hands.
    if person and direction<=2:
        im.alpha_composite(rig)
    else:
        im=Image.alpha_composite(rig,im)
    border=Image.new('RGBA',rig.size,(9,10,22))
    border.putalpha(im.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    border.alpha_composite(im)
    return border
