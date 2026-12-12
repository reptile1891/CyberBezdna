import type Phaser from 'phaser';
import type { BiomeId } from './biomes';
import type { Point } from './world';
import type { Effects } from './fx';
import type { Audio, Sound } from './audio';

const duration = { metro: 3.1, slums: 3.25, iron: 3.6, rot: 3.65, data: 4, zero: 4.7 };
export function collapseDuration(biome: BiomeId) { return duration[biome]; }
const releases: Record<BiomeId, Sound> = {
  metro:'electric', slums:'armor-chip', iron:'iron-press', rot:'rot-breath', data:'data-carrier', zero:'zero-interval'
};

// The unit has already been defeated. Only the death atlas and local scenery keep moving.
export class LastStand {
  private ink: Phaser.GameObjects.Graphics;
  private frame = -1;
  private beat = -1;
  readonly origin: Point;

  constructor(scene: Phaser.Scene, private biome: BiomeId, at: Point, private start: number) {
    this.origin = {x: at.x, y: at.y};
    this.ink = scene.add.graphics().setPosition(at.x, at.y).setDepth(10.1);
  }

  update(time: number, fx: Effects, audio: Audio, inView: boolean) {
    const t = (time-this.start)/duration[this.biome];
    const g = this.ink;
    if (t >= 1) { g.destroy(); return true; }
    if (!inView) { g.setVisible(false); return false; }
    g.setVisible(true);
    const frame = Math.floor((time-this.start)*(fx.light ? 10 : 20));
    if (this.frame === frame) return false;
    this.frame = frame;
    g.clear().setAlpha(Math.min(1, (1-t)*5));
    const at = this.origin, beat = Math.floor(t*5);
    const strike = beat !== this.beat;
    this.beat = beat;
    if (strike && (beat === 1 || beat === 3 && this.biome !== 'zero'))
      audio.at(releases[this.biome], at, beat === 1 ? .9 : .72);
    const debris = (x: number,y: number, color: number) => {
      if (strike && fx.flashes && !fx.light && fx.level !== 'reduced')
        fx.burst({x:at.x+x,y:at.y+y},color,5,46);
    };
    if (this.biome === 'metro') {
      // The visor scans down, the two gun locks shear off in opposite directions.
      for (const side of [-1,1]) {
        const f = Math.max(0, Math.min(1, (t-(side === 1 ? .16 : .35))*2.4));
        const x = side*(14+17*f), y = -6+f*f*19;
        g.fillStyle(0x282f48).fillRect(x-4,y-6,9,13).fillStyle(0x788c9a).fillRect(x-3,y-5,6,2);
        if (f < .7) g.fillStyle(0xff975a).fillRect(x-2,y,4,2);
        debris(x,y,0xffcb82);
      }
      if (beat < 3) g.fillStyle(0xff947f).fillRect(-9,-12+23*t,18,2);
    } else if (this.biome === 'slums') {
      // Surgical clamps snap open. Severed tubes uncoil and settle on the floor.
      for (const side of [-1,1]) {
        const x = side*(11+24*t), y = 16*t-9*Math.sin(t*4);
        g.lineStyle(2,0x621736).lineBetween(side*4,2,side*14,y-7).lineBetween(side*14,y-7,x,y);
        for (const jaw of [-1,1]) {
          const tip = y+jaw*(2+9*t);
          g.lineStyle(2,0xa2a6b0).lineBetween(x,y,x+side*7,tip).lineBetween(x+side*7,tip,x+side*11,tip-jaw*3);
        }
        debris(x,y,0xce4562);
      }
    } else if (this.biome === 'iron') {
      // Pneumatic rams buckle one by one as the furnace cools.
      for (let i=0;i<4;i++) {
        const side = i%2 ? 1 : -1;
        const f = Math.min(1,Math.max(0,t*3-i*.55));
        const x = side*(27-10*f), y = i<2 ? -14+23*f : 9+8*f;
        g.lineStyle(5,0x414659).lineBetween(side*8,0,x,y).lineStyle(2,0x8c92a2).lineBetween(side*8,-1,x,y-1);
        g.fillStyle(0x2c3041).fillRect(x-5,y-4,10,9).fillStyle(f<.6 ? 0xff9f40 : 0x844635).fillRect(x-4,y-2,8,2);
        if (i===beat) debris(x,y,0xff9b3b);
      }
      if (strike && !fx.light) fx.atmosphere(at,'steam',0xa79a8c,-1.7);
    } else if (this.biome === 'rot') {
      // A final weak pulse travels out through the tendrils, then they retract.
      for (let i=0;i<7;i++) {
        const a = i*.9, r = (38+5*Math.sin(i+t*13))*(1-t);
        const x = r*Math.cos(a), y = r*.62*Math.sin(a);
        const bend = Math.cos(i+t*11)*5;
        g.lineStyle(3,0x43532b).lineBetween(0,0,x*.6+bend,y*.4).lineBetween(x*.6+bend,y*.4,x,y);
        const p = (t*3+i*.14)%1;
        g.fillStyle(0xbde478,1-t).fillRect(x*p,y*p,3,2);
      }
      if (strike && !fx.light) fx.atmosphere(at,'motes',0xc7ef77,beat*1.27);
    } else if (this.biome === 'data') {
      // Small spectral portraits separate into rows of missing pixels.
      for (let i=0;i<5;i++) {
        const age = Math.max(0,t-i*.085), x = (i-2)*(5+18*age), y = -age*(30+(i%2)*18);
        for (let j=0;j<10;j++) {
          if ((i*11+j*7)%13 < age*14) continue;
          const w = j>7 || j===0 ? 6 : 10;
          g.fillStyle(i%2 ? 0xb683ff : 0x77ddff,.8).fillRect(x-w/2,y-j,w,1);
          if (j===5) g.fillStyle(0x071832).fillRect(x-3,y-j,2,1).fillRect(x+1,y-j,2,1);
        }
      }
    } else {
      const power = Math.max(0,1-t*1.45);
      for (let j=0;j<3;j++) {
        const r = 22+j*17;
        g.fillStyle(0x030417,.19).fillEllipse(0,0,2*r,r*1.25,32);
        for (let i=0;i<12;i++) {
          const a = i*Math.PI/6+t*(j%2 ? -1 : 1);
          if (i+12*(2-j) < t*46) continue;
          g.lineStyle(2,j%2 ? 0xbf7cff : 0x80eaff,.88)
            .lineBetween(r*Math.cos(a),.62*r*Math.sin(a),r*Math.cos(a+.40),.62*r*Math.sin(a+.40));
        }
      }
      if (power) g.fillStyle(0xd2fcff).fillRect(-power*4,-power*32,8*power,48*power);
    }
    return false;
  }
}
