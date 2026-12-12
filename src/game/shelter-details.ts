import type Phaser from 'phaser';
import { keepsakes, type Keepsake } from './data/keepsakes';
import type { Point } from './world';

const heart = ['0110110','1111111','1111111','0111110','0011100','0001000'];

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
