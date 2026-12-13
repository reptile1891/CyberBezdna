import type Phaser from 'phaser';
import type { MetroProp } from './metro-pilot-decor';
import { neonPalettes } from './data/neon';
import type { Metro, Room } from './world';

type Ink = Phaser.GameObjects.Graphics;
type Prop = MetroProp;
const fixtures: Record<Metro['biome'], RegExp> = {
  metro: /^(station-power|power|metro-transformer|metro-gate|metro-bay-2)$/,
  slums: /^(noodles|bar|soup|inn|repair|service-board|implants)$/,
  iron: /^(foundry-turbine|iron-reactor|iron-arm|iron-bay-2|iron-press)$/,
  rot: /^rot-(nest|incubators|vat-wall|bay-0|bay-2|installation)$/,
  data: /^data-(hologram|mainframe|racks|bay-2|bay-0)$/,
  zero: /^zero-(altar|broken-ring|pillars|buttress|bay-2|installation)$/
};
const dark = 0x09101b;

// The same small set of display objects follows the current sector. All
// attachment points come from existing decorations, outside the collision map.
export class SectorLife {
  private readonly ground: Ink;
  private readonly bands: Phaser.GameObjects.Image[];
  private pool?: Prop;
  private source?: Prop;
  private rubble?: Prop;
  private panel?: Prop;
  private machine?: Prop;
  private offset = 0;
  private nextSpark = 0;

  constructor(scene: Phaser.Scene, private world: Metro) {
    this.ground = scene.add.graphics().setDepth(2.26);
    this.bands = Array.from({length: 6}, () =>
      scene.add.image(0, 0, '__WHITE').setFlipY(true).setDepth(2.25).setVisible(false));
  }

  prepare(room: Room, items: readonly Prop[], sign?: Prop) {
    const biome = this.world.biome;
    this.offset = room.id * .83;
    this.nextSpark = 0;
    const find = (re: RegExp) => items.find(p => re.test(String(p.frame.name)));
    this.machine = biome === 'data' ? find(/^(data-hologram|data-bay-2)$/) ?? find(fixtures.data) : find(fixtures[biome]);
    this.panel = biome === 'metro' ? this.machine :
      biome === 'zero' || biome === 'rot' ? undefined : find(/^(station-power|data-chiller|foundry-turbine|metro-transformer)$/);
    this.rubble = room.kind !== 'boss' ? find(/^(station-)?rubble$/) : undefined;
    this.source = this.pool = undefined;
    const signs = items.filter(p => p === sign || p.texture.key === 'slum-night' && p.depth >= 6);
    let best = Infinity;
    for (const pool of items) {
      if (!/^(station-)?wet$/.test(String(pool.frame.name))) continue;
      for (const src of signs) {
        const dx = Math.abs(pool.x-src.x), dy = pool.y-src.y;
        if (dy < 6 || dy > 138 || dx > pool.displayWidth*.6 + src.displayWidth*.55 || src.alpha === 0) continue;
        const distance = dx*2+dy;
        if (distance < best) {
          this.pool = pool;
          this.source = src;
          best = distance;
        }
      }
    }
    const src = this.source, pool = this.pool;
    if (src && pool) {
      const w = Math.min(pool.displayWidth*.78, src.displayWidth*.86);
      const h = Math.min(pool.displayHeight*.74, src.displayHeight*.76);
      this.bands.forEach((s,i) => {
        const a = Math.floor(i*src.height/6), b = Math.floor((i+1)*src.height/6);
        s.setTexture(src.texture.key,src.frame.name).setDisplaySize(w,h)
          .setCrop(0,a,src.width,b-a).setY(pool.y);
      });
    }
  }

  private wet(t: number, light: boolean) {
    const pool = this.pool, src = this.source;
    if (!pool?.visible || !src?.visible) return;
    const g = this.ground;
    const x = Math.round(pool.x + (src.x-pool.x)*.12), y = Math.round(pool.y);
    const color = this.world.biome === 'slums' && /noodles|soup|repair/.test(String(src.frame.name)) ?
      0xff9358 : neonPalettes[this.world.biome].main;
    this.bands.forEach((s,i) => {
      const wave = light ? 0 : Math.round(Math.sin(t*3+i*1.72)*(1+i*.18));
      s.setVisible(true).setX(x+wave).setAlpha(src.alpha*(.43-.046*i));
      const crest = Math.round(Math.sin(t*1.8+i*3)*pool.displayWidth*.23);
      g.fillStyle(color,.36).fillRect(x+crest-4,y-5+i*2,4+(i*7)%11,1);
    });
    if (light) return;
    const age = (t*.73)%1;
    g.lineStyle(1,color,.46*(1-age)).strokeEllipse(x+6,y+1,2+age*18,1+age*5,12);
  }

  private remains(p: Prop) {
    const g = this.ground, x = Math.round(p.x), y = Math.round(p.y);
    // A crushed visor and a torn strip of expedition fabric on the rubble.
    g.fillStyle(0x040a11,.6).fillEllipse(x,y+2,24,7,10);
    for (let i=0;i<3;i++) g.lineStyle(1,0x15141c,.78).lineBetween(x-14,y-5+i*2,x-4,y+i);
    g.fillStyle(0x81402d).fillTriangle(x-12,y+4,x+2,y-2,x+1,y+3);
    g.fillStyle(0xc78235).fillRect(x-8,y+1,6,1).fillRect(x-11,y+2,3,1);
    g.fillStyle(dark).fillRect(x-3,y-3,10,7).fillRect(x-1,y-5,6,3);
    g.fillStyle(0x465163).fillRect(x-2,y-3,8,5).fillRect(x-1,y-4,5,2);
    g.fillStyle(0x80939e).fillRect(x-1,y-4,4,1).fillRect(x-2,y-3,1,3);
    g.fillStyle(0x152334).fillRect(x+1,y-2,6,3);
    g.fillStyle(0x518898).fillRect(x+2,y-2,2,1).fillRect(x+5,y-1,1,1);
    g.fillStyle(0x535f68).fillRect(x+8,y+2,3,1).fillRect(x+11,y-1,1,1);
  }

  private service(g: Ink, p: Prop, t: number, live: boolean, rich: boolean) {
    const b = p.getBounds(), x = Math.round(b.centerX), top = Math.round(b.top)+2;
    const half = Math.floor(Math.min(25,b.width*.41));
    const drop = Math.min(14,b.height*.29);
    for (let wire=0; wire<2; wire++) {
      const dip = drop*(wire ? 1 : .58)+Math.sin(t*1.3)*.65;
      const y = top + wire*2;
      for (let j=0;j<=2*half;j+=2) {
        const dy = Math.round(dip*(1-(j/half-1)**2));
        g.fillStyle(dark).fillRect(x-half+j,y+dy,2,3);
        if (j%10!==0) g.fillStyle(wire ? 0x64473f : 0x41586c).fillRect(x-half+j,y+dy+1,2,1);
      }
    }
    const bx = x+half-4, by = top+4;
    g.fillStyle(dark).fillRect(bx-1,top-1,7,12).fillRect(x-half-1,top-1,4,5);
    g.fillStyle(0x455665).fillRect(bx,by-4,5,9).fillRect(x-half,top,2,3);
    g.fillStyle(0x92a3ae).fillRect(bx,by-4,5,1);
    g.fillStyle(0x1c2536).fillRect(bx+1,by-2,3,5);
    g.fillStyle(live ? 0xffb354 : 0x6a5246).fillRect(bx+1,by+1,2,1);
    if (!this.nextSpark) this.nextSpark = t + 1.6 + (x%5)*.51;
    if (!live || !rich || t < this.nextSpark) return;
    this.nextSpark = t + 5.3 + (x%13)*.25;
    return {x:bx+2,y:by+2};
  }

  private advert(g: Ink, p: Prop, t: number) {
    const b = p.getBounds();
    const x = Math.round(b.right+13), y = Math.round(b.bottom+8);
    const inn = p.frame.name === 'inn';
    const food = /noodles|soup|bar/.test(String(p.frame.name));
    const hue = food ? 0xff548d : 0x55ffee;
    const v = y-17+Math.round(Math.sin(t*2)*1.5);
    // Project from a short bracket bolted to the lit frontage.
    g.fillStyle(dark).fillRect(x-18,y-2,27,4).fillRect(x-18,y-10,4,10);
    g.fillStyle(0x536076).fillRect(x-17,y-2,25,1).fillRect(x-17,y-9,1,7);
    g.fillStyle(0x273446).fillRect(x-15,y,20,1);
    g.fillStyle(hue).fillRect(x-5,y-2,10,1).fillRect(x-15,y-1,2,1);
    for (let r=17;r>=9;r-=2) g.fillStyle(hue,.042).fillCircle(x,v,r);
    g.fillStyle(hue,.13).fillTriangle(x,y-1,x-13,v-12,x+13,v-12);
    g.fillStyle(0x100d2b,.48).fillEllipse(x,v,22,22,16);
    for (let i=-9;i<=9;i+=2) {
      const span=Math.round(Math.sqrt(105-i*i));
      g.fillStyle(hue,.16).fillRect(x-span,v+i,span*2,1);
    }
    if (food) {
      g.fillStyle(hue).fillRect(x-8,v,16,2).fillRect(x-6,v+2,12,2).fillRect(x-4,v+4,8,2);
      g.fillStyle(0xffdf83).fillRect(x-7,v,14,1).fillRect(x-3,v+7,6,1);
      for (let i=0;i<3;i++) for (let j=0;j<6;j++) {
        const shift = Math.round(Math.sin(t*4+i+j*.85));
        g.fillStyle(0xffedb0,.95-j*.11).fillRect(x-4+i*4+shift,v-2-j,1,1);
      }
    } else if (inn) {
      for (let i=-7;i<=7;i++) {
        const left = Math.round(Math.sqrt(50-i*i));
        const cut = Math.sqrt(Math.max(0,39-(i+2)**2));
        const width = i>4 ? left*2 : Math.max(1,Math.round(left+2-cut));
        g.fillStyle(i%2 ? 0x7dfff8 : 0x2addde,.94).fillRect(x-left,v+i,width,1);
      }
      g.fillStyle(0xffdf96).fillRect(x+4,v-6,1,5).fillRect(x+3,v-4,3,1);
      g.fillStyle(0x99ecff).fillRect(x+7,v+1,1,1).fillRect(x+1,v,1,1);
    } else {
      g.fillStyle(hue).fillTriangle(x+4,v-9,x-7,v+1,x+1,v+1)
        .fillTriangle(x-4,v+9,x+7,v-2,x-1,v-2);
      g.fillStyle(0xdaffff).fillRect(x-3,v-1,6,1);
    }
    g.fillStyle(0xfdeeff,.32).fillRect(x-9,v-8+Math.floor(t*8)%17,18,1);
  }

  private machinery(g: Ink, p: Prop, t: number, light: boolean) {
    const biome = this.world.biome;
    const b = p.getBounds(), x = Math.round(b.centerX), y = Math.round(b.centerY);
    if (biome==='slums') return this.advert(g,p,t);
    if (biome==='metro' || biome==='iron') {
      // Recessed fan with a fixed grille. The rotation stops with the supply.
      const a = Math.round(b.left + b.width*.31), c = Math.round(b.bottom - b.height*.30);
      const r = Math.min(9, Math.floor(b.width*.17));
      g.fillStyle(dark).fillCircle(a,c,r+1).lineStyle(1,0x657785,.9).strokeCircle(a,c,r);
      for (let i=0;i<4;i++) {
        const k = t*2.7 + i*Math.PI/2;
        g.fillStyle(0x56707e).fillTriangle(a,c,a+Math.cos(k)*(r-1),c+Math.sin(k)*(r-1),
          a+Math.cos(k+.92)*(r-2),c+Math.sin(k+.92)*(r-2));
      }
      g.fillStyle(0x14202c,.85).fillRect(a-r,c-2,r*2,1).fillRect(a-r,c+2,r*2,1);
      g.fillStyle(0xada5a0).fillRect(a-1,c-1,2,2);
    } else if (biome==='rot') {
      for (let i=0;i<(light?3:8);i++) {
        const age=(t*.36+i*.38)%1;
        const u=x+Math.round(Math.sin(i*3.4+age)*b.width*.32);
        const v=Math.round(b.bottom-5-age*b.height*.85);
        g.fillStyle(0x96ed50,.18).fillCircle(u,v,3);
        g.fillStyle(0xe2ff91,.88-age*.6).fillRect(u,v,2,2);
      }
    } else if (biome==='data' && !/^(data-hologram|data-bay-2)$/.test(String(p.frame.name))) {
      for (let i=0;i<3;i++) {
        const a = x + Math.round((i-1)*b.width*.22);
        const row = Math.floor(t*3+i*1.6)%6;
        for (let j=0;j<6;j++) {
          g.fillStyle(j===row ? 0xceffff : 0x57b8ff,j===row ? .86 : .32)
            .fillRect(a-3,y-10+j*3,2+(j+i)%4,1);
        }
      }
    } else if (biome==='data') {
      // A rotating wireframe memory block, projected out of a server bay.
      const v = y+Math.round(2*Math.sin(t*2));
      g.fillStyle(0x0a1634,.74).fillEllipse(x,y,30,31,16);
      for (let i=-9;i<=9;i+=2) g.fillStyle(0x46ffff,.12).fillRect(x-9,v+i,18,1);
      g.fillStyle(0x59dfff,.12).fillTriangle(x,y+14,x-13,v-10,x+13,v-10);
      g.fillStyle(0x9feeff).fillRect(x-6,y+13,12,1);
      for (let i=0;i<4;i++) {
        const k=t*1.35+i*Math.PI/2;
        const a=x+Math.round(10*Math.cos(k)), c=v+Math.round(4*Math.sin(k));
        const d=x-Math.round(10*Math.sin(k)), e=v+Math.round(4*Math.cos(k));
        if (Math.sin(k) > 0) g.fillStyle(0x47fff1,.12).fillRect(Math.min(a,d),v-4,Math.abs(a-d),11);
        g.lineStyle(1,0x70fff8,Math.sin(k) > .01 ? .92 : .43).lineBetween(a,c-7,a,c+6)
          .lineBetween(a,c-7,d,e-7).lineBetween(a,c+6,d,e+6);
      }
    } else {
      // Fragments on the far side of the ring disappear behind it.
      for (let i=0;i<(light?3:7);i++) {
        const k=t*.88+i*2.4;
        if (Math.sin(k)<-.5) continue;
        const a=x+Math.round(Math.cos(k)*b.width*.37);
        const c=y+Math.round(Math.sin(k)*7+Math.sin(k*2)*6);
        g.fillStyle(i%2 ? 0xf2bcff : 0xffaf69,.82).fillTriangle(a-2,c,a,c-4,a+1,c+2);
        g.fillStyle(0xbc64fb,.46).fillTriangle(a-2,c,a+1,c+2,a,c+5);
      }
    }
  }

  update(g: Ink, elapsed: number, discovered: boolean, powered: boolean, light: boolean, flashes: boolean) {
    this.ground.clear();
    for (const band of this.bands) band.setVisible(false);
    if (!discovered) return;
    if (this.rubble?.visible) this.remains(this.rubble);
    const t = light ? 0 : elapsed + this.offset;
    if (powered) {
      this.wet(t,light);
      if (this.machine?.visible) this.machinery(g,this.machine,t,light);
    } else if (this.machine?.visible && this.world.biome==='iron') this.machinery(g,this.machine,0,true);
    if (this.panel?.visible) return this.service(g,this.panel,t,powered,!light && flashes);
  }
}
