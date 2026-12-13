import { oddSounds, transmissions, type Oddity } from './data/oddities';
import type Phaser from 'phaser';
import type { Effects } from './fx';
import { solid, TILE, Tile, type Metro, type Point, type Room } from './world';
import { announcements } from './data/airwaves';
import type { StoryLine } from './data/story';
import type { Audio } from './audio';

const sounds = { metro: 'train', slums: 'slum-steam', iron: 'iron-press', rot: 'rot-breath', data: 'data-carrier', zero: 'zero-drift' } as const;

// Fit the effect to a real stretch of surveyed wall. Never paint across an exit.
function frontage(world: Metro, room: Room, player: Point, known: (at: Point) => boolean) {
  const w = Math.floor(room.width / 2);
  let best, score = -Infinity;
  for (let y = room.y - Math.floor(room.height / 2) - 1; y <= room.y; y++) {
    let count = 0;
    for (let x = room.x - w; x <= room.x + w; x++) {
      const wall = world.tiles[y]?.[x] === Tile.Wall && !solid(world.tiles[y+1][x]);
      count = wall && known({ x: x*TILE+8, y: y*TILE+8 }) ? Math.min(5, count+1) : 0;
      if (count < 2) continue;
      const at = { x: (x+1-count/2)*TILE, y: y*TILE+8, width: count*TILE };
      const rank = count*18 - Math.hypot(at.x-player.x, at.y-player.y);
      if (rank > score) { best = at; score = rank; }
    }
  }
  return best;
}

export class Incidents {
  private ink: Phaser.GameObjects.Graphics;
  private active?: Room;
  private next: number;
  private start = 0;
  private frame = -1;
  private width = 0;
  private announced = false;
  private strange?: Oddity;
  private empty = false;
  private listener?: Point;
  private emergency: Phaser.GameObjects.Graphics;
  private failure?: { room:Room; at:Point; start:number; frame:number };
  private powerAt: number;

  constructor(scene: Phaser.Scene, private world: Metro, elapsed: number) {
    this.ink = scene.add.graphics().setDepth(5.04);
    this.emergency = scene.add.graphics().setDepth(5.02);
    this.powerAt = elapsed + 9 + world.seed % 19;
    this.next = elapsed + 15 + world.seed % 13;
  }

  quiet(room: Room, player: Point, time: number, known: (at: Point) => boolean,
    broadcast: (line: StoryLine) => boolean, audio: Audio, strange?: Oddity) {
    if (time < this.next || room.kind === 'boss') return;
    this.next = time + 3;
    const at = frontage(this.world, room, player, known);
    if (!at) return;
    const biome = this.world.biome;
    if (strange && (room.kind === 'entry' || room.safe || !room.cleared)) return;
    if (strange ? !broadcast(transmissions[strange]) : !this.announced && !broadcast(announcements[biome])) return;
    this.strange = strange;
    this.listener = player;
    this.empty = false;
    this.announced = true;
    audio.at(strange ? oddSounds[strange] : sounds[biome], at, strange ? .72 : .94, true);
    this.active = room;
    this.width = at.width;
    this.start = time;
    this.frame = -1;
    this.ink.setPosition(at.x, at.y);
    this.next = time + 53 + (room.id * 17 + this.world.seed) % 29;
    return !!strange;
  }

  power(room:Room, player:Point, time:number, fx:Effects, audio:Audio, known:(p:Point)=>boolean) {
    const g = this.emergency;
    if (!this.failure && time >= this.powerAt && room.kind === 'combat' && !room.safe) {
      this.powerAt = time + 3;
      const at = frontage(this.world,room,player,known);
      if (!at) return;
      this.failure = {room,at,start:time,frame:-1};
      this.powerAt = time + 31 + (room.id*13+this.world.seed)%23;
      audio.at('electric',at,.68,true);
    }
    const cut = this.failure;
    if (!cut) return;
    const t=time-cut.start, frame=Math.floor(t*(fx.light ? 6 : 12));
    if (room!==cut.room || t>4.5) { g.clear(); this.failure=undefined; return; }
    if (frame===cut.frame) return;
    cut.frame=frame;
    const {x,y}=cut.at, cx=room.x*TILE+8, cy=room.y*TILE+8;
    const width=room.width*TILE, height=room.height*TILE;
    const power=fx.flashes ? .65+.32*Math.sin(5*t) : .8;
    g.clear().setAlpha(Math.min(1,t*3,(4.5-t)*2)).fillStyle(0x04031b,fx.light ? .22 : .35)
      .fillRect(cx-width/2,cy-height/2,width,height);
    if (!fx.light) {
      // The shutter sweeps over the floor, below actors, decals and attack warnings.
      const shift=Math.round(Math.sin(t*1.6)*23);
      for (let n=-1;n<=1;n++) {
        const dx=n*11;
        g.fillStyle(0x02041a,.26).fillTriangle(x+dx,y+9,x+shift+dx*2-5,y+70,x+shift+dx*2+5,y+70);
      }
    }
    for (const dx of [-10,10]) {
      g.fillStyle(0xff492b,.11*power).fillEllipse(x+dx,y+5,40,27,10)
        .fillStyle(0xff4222,power).fillRect(x+dx-4,y,8,4)
        .fillStyle(0xffdc83).fillRect(x+dx-2,y+1,4,1);
    }
    if (fx.flashes && frame%13===1) fx.atmosphere(cut.at,'spark',0xffcc88,1.3);
  }

  tick(room: Room, time: number, fx: Effects, fighting: boolean) {
    if (!this.active) return;
    const t = time - this.start;
    const g = this.ink;
    if (room !== this.active || fighting || t >= 4) {
      this.active = undefined;
      g.clear();
      return;
    }
    const frame = Math.floor(t * (fx.light ? 8 : 16));
    if (this.frame === frame) return;
    this.frame = frame;
    g.clear().setAlpha(Math.min(1, t*3, (4-t)*2));
    const w = this.width, l = -w/2;
    const biome = this.world.biome;
    const pulse = fx.flashes ? .5 - .5*Math.cos(t*5) : .6;
    const pane = (x: number, y: number, width: number, h: number, color: number, alpha = 1) => {
      const left = Math.max(l, Math.round(x)), right = Math.min(-l, Math.round(x+width));
      if (right > left) g.fillStyle(color, alpha).fillRect(left, Math.round(y), right-left, h);
    };
    pane(l, -8, w, 26, 0x080622, .32);
    if (this.strange==='shadow') {
      pane(-13,-12,26,24,0x102432);
      pane(-11,-11,22,22,0x8ac6c5);
      const x=Math.floor(4-t*5);
      if(t<2.6){
        pane(x,-9,5,5,0x16112a);
        pane(x-2,-4,9,9,0x171628);
        for(const k of [-1,1]) pane(x+1+k*(2+Math.sin(t*7)),5,3,6,0x171628);
      }
      const close=Math.min(11,Math.max(0,Math.floor((t-1.6)*8)));
      for(const side of [-1,1]) pane(side<0?-11:11-close,-11,close,22,0x353351);
    } else if(this.strange==='coffee') {
      pane(l,-9,w,18,0x142538);
      for(const x of [-14,6]) pane(x,-7,8,11,0x206271);
      pane(-8,4,16,2,0xec946b);
      pane(-3,-1,6,5,0xffdbac);
      pane(-3,-1,6,1,0x894122);
      pane(3,0,2,3,0xffdbac);
      for(let i=0;i<7;i++) pane(Math.sin(i+t*5)*1.6,-2-i,2,1,0xffefcf,.6-i*.07);
    } else if(this.strange==='dial') {
      pane(-8,-2,16,9,0xad2449);
      pane(-4,-2,8,7,0x390e29);
      for(let i=0;i<6;i++) pane(-3+(i%3)*2,Math.floor(i/3)*3,1,2,0xffaf7b);
      const y=t>2 ? -10 : -6+frame%2;
      pane(-10,y,20,3,0xfa495a);
      for(const x of [-10,5]) pane(x,y,5,5,0xff7d72);
    } else if(this.strange==='print') {
      pane(-13,-7,26,15,0x343243);
      pane(-11,-4,22,8,0x100c1e);
      const x=Math.floor(Math.min(8,-10+t*7));
      pane(-10,0,x+10,2,0xe3934b);
      pane(x,-5,2,8,0xffeb93);
      if(t>2.6) pane(6,1,3,3,0xffba57);
    } else if (this.strange === 'ward') {
      // Four staggered rows reflected in an observation window.
      pane(l, -10, w, 23, 0x072433);
      for (let i=0; i<20; i++) {
        const x = l+(i%5+.5)*w/5, y = Math.floor(i/5)*5-8;
        pane(x-4,y,8,3,0x537485);
        pane(x-2,y-1,4,3,0xaacbcc);
        pane(x-4,y-1,2,2,0x162436);
        pane(x-2,y+1,1,1,0xef837f);
      }
      for (let x=l; x<-l; x+=18) pane(x, -10, 2, 23, 0x102032);
      pane(l, -10+t*6, w, 2, 0x8bf7ff,.27);
    } else if (this.strange === 'date') {
      pane(-15,-9,30,18,0x181325);
      pane(-14,-8,28,16,0x441d27);
      const digits = ['111001111100111','010110010010111','111101111101111','111101111001111'];
      digits.forEach((bits,i)=>{
        for (let j=0;j<bits.length;j++) if (bits[j]==='1') pane(i*7-13+j%3*2,-5+Math.floor(j/3)*2,2,2,0xffcb77);
      });
      pane(-14,-8+t*4,28,1,0xffef99,.58);
    } else if (this.strange === 'phone' || this.strange === 'double') {
      const silent = this.strange === 'phone';
      pane(l,-7,w,14,0x0b1021);
      for (let x=l+1; x<-l; x+=2) {
        const height = silent && t<1 ? 0 : Math.round(5*Math.sin(x*.48+t*8)*Math.cos(x*.17-t*4));
        pane(x,-Math.abs(height),1,Math.abs(height)*2+1,silent ? 0x8effed : 0xe9a0ff);
      }
    } else if (biome === 'metro') {
      // Lit carriage windows and paired doors sweep past the slats.
      pane(l, -6, w, 12, 0x080d21, this.strange ? .52 : .94);
      if (this.strange && (t > 2.85 || t > .75 && this.listener && Math.hypot(this.listener.x-g.x,this.listener.y-g.y)<55)) this.empty = true;
      for (let x = l - 48 + t*(this.strange ? 23 : 85) % 48; x < -l; x += 48) {
        pane(x, -5, 46, 10, this.strange ? 0x256079 : 0x394659, this.strange ? .45 : 1);
        pane(x, 3, 46, 2, this.strange ? 0x69edfa : 0xd3544e, this.strange ? .55 : 1);
        for (const dx of [2,16,30,38]) {
          const n = dx < 30 ? 11 : 6;
          pane(x+dx, -4, n, 5, 0x78dedc);
          pane(x+dx, -4, n, 1, 0xfffbc3);
          if (this.strange && !this.empty && n > 6) {
            for (const seat of [1,6]) {
              pane(x+dx+seat+1,-3,2,2,0x232339);
              pane(x+dx+seat,-1,4,2,0x141629);
            }
          }
          pane(x+dx, 9, n, 8, 0x70edee, .14);
        }
        pane(x+37, -5, 1, 10, 0x101324);
      }
      for (let x = l; x < -l; x += 22) pane(x, -6, 2, 12, 0x0b1021);
    } else if (biome === 'rot') {
      pane(-14, -8, 28, 16, 0x0c322f);
      pane(-12, -7, 24, 14, 0x6eed97, .68);
      const x = Math.round(7*Math.sin(t*1.6-2));
      pane(x-2, -5, 4, 5, 0x163733);
      pane(x-4, 0, 8, 7, 0x163733);
      pane(x+3, 2, 5, 2, 0x163733);
      pane(x+6, -2, 2, 5, 0x163733);
      pane(-9, -7, 2, 14, 0xf1ffbe, .42);
      pane(-12, 4, 24, 1, 0xd7fff6, .24);
    } else if (biome === 'zero') {
      for (let i=0; i<10; i++) {
        const d = Math.round(Math.sin(t*4+i*.6)*w*.15);
        pane(d-w*.24, i*2-8, w*.48, 2, 0x030219, .84);
        pane(d-w*.24, i*2-8, 2, 2, 0x9b66ff);
        pane(d+w*.24, i*2-8, 2, 2, 0x8bfaff);
      }
    } else {
      const data = biome === 'data', iron = biome === 'iron';
      const color = data ? 0x77d8ff : iron ? 0xff8234 : 0xff508b;
      pane(l, -8, w, 19, 0x0c0720, .38 + pulse*.22);
      for (let x=l+3; x < -l; x+=12) {
        const on = data ? (x-l)/w < t/4 : pulse > .32;
        pane(x, -4, 7, 4, 0x2a1325);
        if (on) {
          pane(x+1, -3, 5, 2, color);
          pane(x+2, -3, 3, 1, 0xfff5d4);
          pane(x, 2, 7, 15, color, .15);
        }
      }
      if (!fx.light && frame % 8 === 1) fx.atmosphere(g, iron ? 'spark' : data ? 'pulse' : 'steam', color, 1.4);
    }
  }
}
