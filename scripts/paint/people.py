"""Pack the painted poses offline. Coordinates are relative to the diver's belt."""
import json
from pathlib import Path
from math import sin, cos, pi, tau
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw

HERE = Path(__file__).parent
ART = HERE.parents[1] / 'src/art'
blank = lambda w=64, h=64: Image.new('RGBA',(w,h))
suit = Image.open(HERE/'divers.png')
home = Image.open(ART/'shelter/rif-home.png').convert('RGBA')
staff = Image.open(HERE/'neighbors.png')


def pixel(im, dims):
    im=im.resize(dims,Image.Resampling.LANCZOS)
    im.putalpha(im.getchannel('A').point(lambda a: 255 if a>112 else 0))
    return im


def outline(im):
    a=im.getchannel('A')
    ink=Image.new('RGBA',im.size,(9,10,23))
    ink.putalpha(a.filter(ImageFilter.MaxFilter(3)))
    ink.alpha_composite(im)
    return ink


def rif(d, action, i, lower=False):
    col=[2,1,0,1,2,3,4,3][d]
    walk=action in ('walk','run')
    angle=d*pi/4
    dx,dy=cos(angle),sin(angle)
    out=blank()
    if lower:
        f=3+i if walk else (3,4,6,7)[i] if action=='dash' else 0
        # The same boots and stride as in the cabin. Cover the hip seam with armour.
        boots=home.crop((80*f,130*col+59,80*f+80,130*col+121))
        # Remove the hanging hands of the off-duty pose before layering gloves.
        for yy in range(19):
            for xx in range(80):
                if abs(xx-40)>(12 if yy<14 else 15):boots.putpixel((xx,yy),(0,0,0,0))
        boots=ImageEnhance.Brightness(boots).enhance(1.27)
        out.alpha_composite(pixel(boots,(40,30)),(12,31))
    else:
        lowered=action in ('rest','walk','dash','hurt')
        y=0 if lowered else 128
        a=suit.crop((84*col,y,84*col+84,y+128))
        x0=42 if lowered else (42,31,26,34,42)[col]
        # Hold the hips fixed even with both arms extended.
        shoulder=a.crop((0,0,84,76 if lowered else 69))
        torso=pixel(shoulder,(42,38 if lowered else 35))
        if d in (3,4,5):torso=torso.transpose(Image.Transpose.FLIP_LEFT_RIGHT);x0=84-x0
        x=32-round(x0/2)
        y=1
        if walk:
            y+=int(i%4 in (0,3))
            if lowered:
                swing=round(2*cos(i*pi/4))
                # Shoulder swings oppose the planted foot.
                for side in (-1,1):
                    l=0 if side<0 else round(x0/2)+6
                    r=round(x0/2)-6 if side<0 else 42
                    if col==2:l,r=15,27
                    arm=torso.crop((l,17,r,38))
                    torso.paste((0,0,0,0),(l,20,r,38))
                    torso.alpha_composite(arm,(l+round(dx*swing)*side,17+round(dy*swing)*side))
                    if col==2:break
        elif action=='dash':
            x+=round(dx*(2,4,3,1)[i]);y+=(2,4,3,1)[i]
            torso=torso.rotate(-12*dx,center=(x0/2,30))
        elif action in ('shoot','hurt'):
            j=(3,2,1,0)[i] if action=='shoot' else (3,1,0)[i]
            x-=round(dx*j);y+=round(1-dy*j*.5)
        elif action=='reload':
            # Bring arms inward and dip the head to the magazine.
            k=(0,2,4,2,0)[i]
            forearms=torso.crop((0,14,42,28))
            torso.alpha_composite(forearms,(-round(k*dx),14+k))
            y+=k//2
        else:y+=int(i==1)
        out.alpha_composite(torso,(x,y))
        # Keep the visor and dorsal breathing light legible at half scale.
        if col<=2:
            q=x+round(x0/2)+round(dx*4)
            w=(5,4,2)[col]
            ImageDraw.Draw(out).line((q-w,y+7,q+w,y+7),fill='#79ffff',width=2)
        else:
            ImageDraw.Draw(out).line((x+round(x0/2)-2,y+5,x+round(x0/2)+2,y+5),fill='#32e6ff',width=1)
    if not lower:
        # Camera-side rim on the helmet and shoulder guards for dark rooms.
        lit=out.copy()
        for yy in range(1,24):
            for xx in range(1,63):
                r,g,b,a=out.getpixel((xx,yy))
                if not a:continue
                if not out.getpixel((xx,yy-1))[3] or not out.getpixel((xx-1,yy))[3]:
                    lit.putpixel((xx,yy),(103,224,255,255))
                elif g>r and b>=r:
                    lit.putpixel((xx,yy),(r,min(255,g+42),min(255,b+56),255))
        if action not in ('rest','walk'):
            # Preserve the helmet rim and warm neck wrap when sampled at half size.
            for yy in range(1,23):
                for xx in range(2,62):
                    r,g,b,a=out.getpixel((xx,yy))
                    if not a:continue
                    if r>g*1.14 and g>b*1.25 and r>90 and yy>10:
                        lit.putpixel((xx,yy),(min(255,r+70),min(206,g+48),b,255))
                    elif not out.getpixel((xx,yy-2))[3] or not out.getpixel((xx-2,yy))[3]:
                        lit.putpixel((xx,yy),(105,233,255,255))
            if col>2:
                cx=x+round(x0/2)
                ImageDraw.Draw(lit).rectangle((cx-3,y+5,cx+3,y+6),fill='#83ffff')
        out=lit
    return outline(out)


def diver():
    frames={}
    for d in range(8):
        for part,actions in [('legs',dict(idle=2,run=8,dash=4)),
                             ('body',dict(idle=3,run=8,dash=4,shoot=4,reload=5,hurt=3,rest=3,walk=8))]:
            for action,n in actions.items():
                for i in range(n):
                    frames[f'diver-{part}-{d}-{action}/{i}']=rif(d,action,i,part=='legs')
    for i in range(7):
        fallen=rif(1,'idle',0,True)
        fallen.alpha_composite(rif(1,'hurt',min(i,2)))
        q=blank()
        fall=i/6
        body=fallen.rotate(-92*fall)
        q.alpha_composite(pixel(body,(64,round(64-24*fall))),(0,round(24*fall)))
        frames[f'diver-down/{i}']=q
    atlas=blank(24*66,((len(frames)+23)//24)*66)
    layout={}
    for i,(name,frame) in enumerate(frames.items()):
        x,y=(i%24)*66+1,(i//24)*66+1
        atlas.alpha_composite(frame,(x,y))
        layout[name]={'frame':dict(x=x,y=y,w=64,h=64)}
    atlas.save(ART/'metro-pilot/diver.png',optimize=True)
    (ART/'metro-pilot/diver.json').write_text(json.dumps({'frames':layout},separators=(',',':'))+'\n')


def neighbors():
    crew=blank(3*64,128)
    residents=blank(3*96,2*128)
    shift=blank(10*96,3*128)
    for col in range(6):
        def pose(n):
            return staff.crop((col*96,n*132+2,col*96+96,n*132+130))
        if col>2:
            for i in range(2):residents.alpha_composite(pose(i),((col-3)*96,i*128))
            continue
        crew.alpha_composite(pose(0).crop((16,0,80,128)),(col*64,0))
        for i in range(10):
            im=pose(1 if i>=8 else 2)
            result=blank(96,128)
            if i>=8:
                result.alpha_composite(im,(0,0))
                if i==9:
                    result.alpha_composite(im.crop((0,0,96,59)),(0,2))
                    result.alpha_composite(im.crop((43,27,84,56)),(45,28))
            else:
                # Leg masks fan from hip to heel; feet cross twice per cycle.
                phase=tau*i/8
                for s in (-1,1):
                    leg=blank(96,128)
                    l=0 if s<0 else 48
                    leg.alpha_composite(im.crop((l,74,l+48,128)),(l,74))
                    move=s*(cos(phase)-1)*24
                    lift=max(0,s*sin(phase))*8
                    scale=53/(53-lift)
                    moving=leg.transform(leg.size,Image.Transform.AFFINE,
                        (1,-move*scale/53,move*scale*74/53,0,scale,74*(1-scale)),Image.Resampling.BILINEAR)
                    if s<0:moving=ImageEnhance.Brightness(moving).enhance(.76)
                    result.alpha_composite(moving)
                result.alpha_composite(im.crop((0,0,96,81)),(round(sin(phase)*2),round(1+cos(2*phase))))
            shift.alpha_composite(result,(i*96,col*128))
    for name,pic in [('crew',crew),('shift',shift),('residents',residents)]:
        pic.save(ART/f'shelter/{name}.webp',lossless=True)

if __name__=='__main__':
    diver()
    neighbors()
