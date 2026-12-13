import type Phaser from 'phaser';
import { keepsakes, type Keepsake } from './data/keepsakes';
import type { Point } from './world';
import type { ResidentId } from './data/residents';

const heart = ['0110110','1111111','1111111','0111110','0011100','0001000'];

// Fit each addition to the painted crate, radio or stack of books beneath it.
export function residentStation(scene:Phaser.Scene,id:ResidentId,x:number,y:number) {
  const film=id==='lev', sound=id==='nika' || id==='asya';
  const base=sound ? (id==='nika' ? 'books' : 'receiver') : 'cargo';
  scene.add.image(x,y,'streetlife',base).setDisplaySize(20,15).setOrigin(.5,1).setDepth(y);
  if(id==='inga') scene.add.image(x,y-13,'streetlife','scout').setOrigin(.5,1).setDisplaySize(17,12).setDepth(y+.1);
  if(id==='nika') scene.add.image(x,y-12,'streetlife','receiver').setOrigin(.5,1).setDisplaySize(15,13).setDepth(y+.1);
  const g=scene.add.graphics().setPosition(x,y).setDepth(y+.2).setScale(.5);
  const ink=0x100e20, steel=0x586579, edge=0xb9c7bc, gold=0xffad43;
  const box=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
  return (stage:number,time:number,working:boolean)=>{
    const t=stage>=2 ? time : 0;
    g.clear().fillStyle(0x040418,.4).fillEllipse(0,0,45,5);
    if(id==='rustam') {
      // The hot plate stands next to his bag. Steam drifts towards the lamp.
      box(-14,-29,28,5,ink);
      box(-11,-28,22,2,stage>=2 ? 0xff8024 : steel);
      box(-12,-40,24,12,ink);
      box(-11,-39,22,9,0x563732);
      box(-9,-38,15,7,0x98644a);
      box(-7,-38,5,7,0xd99051);
      box(8,-38,2,6,gold);
      box(-15,-39,30,2,0xf5c996);
      box(-9,-42,18,3,steel);
      box(-8,-42,12,1,edge);
      box(-3,-44,6,2,ink);
      if(t) for(let i=0;i<4;i++) {
        const a=(t*.58+i/4)%1;
        g.fillStyle(0xffefda,(1-a)*.64).fillRect(i*4-7+Math.round(Math.sin(a*7)*3), -44-Math.floor(a*21),3,4);
      }
    } else if(film) {
      box(-12,-39,24,12,ink);
      box(-10,-37,20,8,0x75463b);
      box(-9,-37,18,1,gold);
      box(9,-36,8,6,ink);
      box(14,-36,2,5,steel);
      box(16,-35,2,4,stage>=2 ? 0xffeda4 : edge);
      for(const x of [-7,6]) {
        g.fillStyle(ink).fillCircle(x,-43,7).fillStyle(steel).fillCircle(x,-43,6)
          .fillStyle(0x282535).fillCircle(x,-43,5);
        for(let i=0;i<5;i++) {
          const a=t*2+i*Math.PI*.4;
          box(x-1+Math.round(Math.cos(a)*3),-44+Math.round(Math.sin(a)*3),2,2,edge);
        }
        box(x,-43,1,1,gold);
      }
      if(stage>=3) g.fillStyle(0xffdf8c,.16).fillTriangle(18,-33,34,-39,34,-28);
    } else if(id==='asya') {
      g.fillStyle(ink).fillEllipse(-2,-24,26,8).fillStyle(0xaa7691).fillEllipse(-2,-25,24,7)
        .fillStyle(ink).fillEllipse(-2,-25,20,6).fillStyle(0xff59ae).fillEllipse(-2,-25,7,3);
      if(stage>=2) for(let i=0;i<4;i++) {
        const h=t ? 2+Math.round(Math.abs(Math.sin(t*4+i))*6) : 3;
        box(-13+i*3,-8-h,2,h,i===0 ? gold : 0xff59ae);
      }
    } else if(stage>=2) {
      const scan=working && t ? Math.round(3*Math.sin(t*4)) : 0;
      if(id==='inga') {
        box(-3+scan,-36,5,2,0x89ffbe);
        g.fillStyle(0x86ffcb,.14).fillEllipse(scan,-36,16,10);
      } else box(3+scan,-36,2,3,0x56f8ce);
    }
    if(stage>=3 && !film) {
      box(-17,-6,9,5,ink);
      box(-16,-5,7,3,0xe6c398);
      box(-15,-4,4,1,0x754447);
    }
  };
}

// These are furnishings of the existing stations. Only the rug lies on the walkable floor.
export class ShelterDetails {
  private sprites = new Map<Keepsake,Phaser.GameObjects.Image>();
  private petAt = -10;
  get cat() { return this.sprites.get('cat'); }
  private affection:Phaser.GameObjects.Graphics;

  constructor(scene:Phaser.Scene,items:Keepsake[],returns:number) {
    for (const id of items) {
      const {x,y,width,height,frame}=keepsakes[id];
      // The cat alternates between the rug and the warm pipe next to the workshop.
      const left=id==='cat' && returns%2===0;
      const cx=left ? 201 : x;
      // Each frame has different transparent padding below the feet.
      const floor=id==='rug';
      const bottom=y+height*({cat:.19,drone:.34,skyline:.39,cart:.4,kettle:.4,radio:.4,bloom:.43,photos:.25,rug:.21}[id]);
      const depth=floor ? .1 : bottom;
      if (id!=='photos') scene.add.ellipse(cx,floor ? y+2 : bottom,
        width*(floor ? .98 : .82),height*(floor ? .43 : .15),0x070416,.59).setDepth(depth-.05);
      const sprite=scene.add.image(cx,y,'home-things',frame)
        .setDisplaySize(width,height).setFlipX(left).setDepth(depth);
      if (floor) sprite.setTint(0xaca4ce);
      this.sprites.set(id,sprite);
    }
    this.affection=scene.add.graphics().setDepth(300);
  }

  inspect(p:Point) {
    // Preserve click-to-walk on the centre rug.
    for (const [id,img] of this.sprites) {
      if (id==='rug') continue;
      const width=img.displayWidth*.44;
      const height=img.displayHeight*(id==='photos' || id==='cat' ? .26 : .41);
      if (Math.abs(p.x-img.x)<width && Math.abs(p.y-img.y)<height) return id;
    }
  }

  nearCat(p:Point) {
    const cat=this.cat;
    return !!cat && Math.hypot(cat.x-p.x,cat.y-p.y)<29;
  }

  stroke(time:number) {
    if (time-this.petAt<1.2) return false;
    this.petAt=time;
    return true;
  }

  animate(g:Phaser.GameObjects.Graphics,t:number,low:boolean,beat:number) {
    const cat=this.cat;
    if (cat) {
      const age=t-this.petAt;
      const p=this.affection.clear();
      if (!low) cat.y=keepsakes.cat.y-Math.round(.55*Math.sin(t*2.7));
      else cat.y=keepsakes.cat.y;
      if (age<1.35) {
        const y=cat.y-16-Math.floor(age*13);
        p.fillStyle(0xff7098,Math.min(1,(1.35-age)*3));
        heart.forEach((row,i)=>{
          for(let j=0;j<row.length;j++) if(row[j]==='1') p.fillRect(cat.x+(j-3)*2,y+i*2,2,2);
        });
      }
    }
    if(this.sprites.has('skyline')) {
      g.fillStyle(0x44baff,.14*beat).fillEllipse(422,119,51,13,16);
      this.sprites.get('skyline')!.setAlpha(.77+.23*beat);
    }
    if(this.sprites.has('bloom')) g.fillStyle(0xff48ab,.14*beat).fillEllipse(keepsakes.bloom.x,keepsakes.bloom.y-4,47,37,12);
    if(this.sprites.has('photos')) g.fillStyle(0xffae33,.16*beat).fillEllipse(keepsakes.photos.x,keepsakes.photos.y+4,98,36,16);
    if(this.sprites.has('drone')) g.fillStyle(0x17edff,.22*beat).fillEllipse(keepsakes.drone.x,keepsakes.drone.y+14,30,8,12);
    if(low || !this.sprites.has('kettle')) return;
    for(let i=0;i<5;i++){
      const a=(t*.68+i/5)%1;
      g.fillStyle(0xffedcd,.48*(1-a)).fillRect(keepsakes.kettle.x-3+Math.round(Math.sin(a*7+t*2)*2),keepsakes.kettle.y-12-Math.floor(a*15),2,3);
    }
  }
}
