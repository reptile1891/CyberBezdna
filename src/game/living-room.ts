import type Phaser from 'phaser';
import { ELEVATIONS } from './erebus-walls';
import { animate } from './animation';
import { SectorLife } from './sector-life';
import type { MetroProp } from './metro-pilot-decor';
import type { Sound } from './audio';
import type { BiomeId } from './biomes';
import { TILE, solid, type Metro, type Point, type Room } from './world';

type Shape = 'spark' | 'steam' | 'motes' | 'pulse';
interface Device {
  match: RegExp;
  shape: Shape;
  color: number;
  sound?: Sound;
  period: number;
}

const installation: Record<BiomeId, Sound> = {
  metro: 'rail-joints', slums: 'shutter', iron: 'chain-drive',
  rot: 'bio-vat', data: 'disk-seek', zero: 'void-wake'
};

const devices = {
  metro: [
    { match: /vent|duct|fan|filter/, shape: 'motes', color: 0xb7d2c8, sound: 'metro-vent', period: 3.8 },
    { match: /cable|transform|relay|tube-light|lamp/, shape: 'spark', color: 0x92e3ff, period: 6.1 }
  ],
  slums: [
    { match: /pipe|vent|duct|slum-heap|slum-radiator|slum-tenement/, shape: 'steam', color: 0xcfb6dc, sound: 'slum-steam', period: 3.2 },
    { match: /slum-(shop|flat|stall|panel)|sign|tube-light/, shape: 'pulse', color: 0xeb8ac6, period: 6.8 }
  ],
  iron: [
    { match: /forge|foundry|smelt|iron-(press|arm)|factory-(belt|press|arm|pad)|heater|mill-gears/, shape: 'spark', color: 0xffc28a, sound: 'iron-weld', period: 2.8 },
    { match: /mill-pipe|pipes|boiler|vessel|reactor/, shape: 'steam', color: 0xe9aa78, sound: 'iron-press', period: 4.7 }
  ],
  rot: [
    { match: /capsule|tank|tube|rot-pod|vat|incubator|bioreactor/, shape: 'pulse', color: 0xa2e588, sound: 'rot-fluid', period: 2.4 },
    { match: /rot-(root|fung|myc|nest)|growth|spore/, shape: 'motes', color: 0xd5ff9a, sound: 'rot-breath', period: 3.8 }
  ],
  data: [
    { match: /cool|chiller|vent|duct|filter/, shape: 'steam', color: 0xb2d9f9, sound: 'data-cooling', period: 4.2 },
    { match: /server|rack|monitor|data-(dock|screen|relay|core)|conduit/, shape: 'pulse', color: 0x9fe5ff, sound: 'data-carrier', period: 2.9 }
  ],
  zero: [
    { match: /zero-(rift|mandala|field|ring|core|gate|monolith|altar|column|pillar|broken-ring)|stabili/, shape: 'pulse', color: 0xd9b7fd, sound: 'zero-interval', period: 5.3 },
    { match: /shards|refract|lattice|data-dock|zero-anchor/, shape: 'motes', color: 0xe7d2fe, sound: 'zero-drift', period: 7.2 }
  ]
} satisfies Record<BiomeId, Device[]>;

type Prop = MetroProp;
interface Emitter extends Device {
  sprite: Prop;
  point: Point;
  bearing: number;
  next: number;
  base: number;
}

export class LivingRoom {
  private room = -1;
  private walls: Prop[] = [];
  private struck?: { panel:Prop; end:number };
  private nextHit = 0;
  private nextSound = 6;
  private exhaust = 0;
  private emitters: Emitter[] = [];
  private readonly highlights: Phaser.GameObjects.Graphics;
  private readonly detail: Phaser.GameObjects.Image;
  private rain: Point[] = [];
  private focus?: Prop;
  private near = false;
  private trainBeat = -1;
  private readonly vent: Phaser.GameObjects.Image;
  private readonly life?: SectorLife;

  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly observer: () => Point,
    private readonly powered: () => boolean, private readonly emit: (point: Point, shape: Shape, color: number, bearing: number) => void,
    private readonly hear: (sound: Sound, point: Point, rate?: number) => void, authored = false) {
    if (authored) this.life = new SectorLife(scene, world);
    this.highlights = scene.add.graphics().setDepth(5);
    this.detail = scene.add.image(0,0,'streetlife','bloom').setOrigin(.5,1).setVisible(false).setDepth(4.85);
    this.vent = scene.add.image(0, 0, 'motion', 'vent-loop/0').setScale(.62).setDepth(4.5).setVisible(false);
  }

  private get biome() { return this.world.biome; }

  private prepare(room: Room, items: readonly Prop[]) {
    this.detail.setVisible(false).clearTint().setAlpha(1);
    this.near=false;
    this.rain=[];
    if (this.biome==='slums' && !room.safe) {
      // Only open pavement under the leaking mains, never through an interior wall.
      for (let i=0;i<36;i++) {
        const col=room.x+((i*13+room.id)% (room.width-2))-(room.width-3)/2;
        const row=room.y+((i*7+Math.floor(i/4))%(room.height-2))-(room.height-3)/2;
        const x=Math.floor(col), y=Math.floor(row);
        if ([0,1,2].some(d=>solid(this.world.tiles[y-d][x]))) continue;
        this.rain.push({x:x*TILE+2+i*11%13,y:y*TILE+3+i*3%11});
      }
    }
    const model=this.biome==='rot'?0:this.biome==='iron'?2:1;
    this.focus=this.walls.find(p=>Number(p.frame.name)%3===model);
    if (!this.focus && (this.biome==='iron'||this.biome==='rot')) {
      this.focus=items.find(p=>p.visible && p.displayWidth>=30 && p.depth>2 &&
        /^(iron-(press|arm|bay-1)|rot-(incubators|nest|bay-2))$/.test(String(p.frame.name)));
    }
  }

  private district(t: number, light: boolean, flashes: boolean) {
    const p=this.focus, d=this.detail, g=this.highlights;
    d.setVisible(false);
    if (this.biome==='slums') {
      for (let i=0;i<this.rain.length;i+=light?4:1) {
        const {x,y}=this.rain[i], a=(t*(1.6+i%4*.11)+i*.387)%1;
        if(a<.8) g.fillStyle(i%4 ? 0x9ed3fa : 0xe9a9ff,.38).fillRect(x+Math.floor(3-a*4),y-32+Math.round(40*a),1,5);
        else if(!light) g.lineStyle(1,0x9fcfff,.36).strokeEllipse(x,y+3,3+(a-.8)*36,3,8);
      }
    }
    if (!p?.visible) return;
    const x=Math.round(p.x), y=Math.round(p.y+(1-p.originY)*p.displayHeight)-(p.texture.key===ELEVATIONS?16:0);
    const dist=Math.hypot(this.observer().x-x,this.observer().y-y);
    if (this.biome==='iron' || this.biome==='rot') {
      const organic=this.biome==='rot', start=dist<61;
      if (!this.near && start && organic && this.powered()) {
        this.hear('rot-breath',p,.82);
        if (!light) this.emit({x,y:y-12},'motes',0xb7ff77,-1.62);
      }
      if (dist>86 || start) this.near=start;
      const active=this.powered() && (!organic || this.near);
      const cycle=(t+x)%3.5;
      // Free-standing machinery already includes its arm or growth. Only animate
      // the extra foreground sprite in a recessed facade with room for it.
      if (p.texture.key === ELEVATIONS) {
        d.setTexture('streetlife',organic?'bloom':'welder').setPosition(x,y).setDisplaySize(29,20).setVisible(true);
      }
      if (!active) d.setTint(organic ? 0x739c84 : 0x797886);
      else {
        d.clearTint();
        if (organic) {
          const breathe=.5+.38*Math.sin(t*5);
          g.fillStyle(0xc5ff73,breathe*.26).fillEllipse(x,y-11,28,17,14);
          for(let j=0;j<4;j++) g.fillStyle(0xddff8c,.78).fillRect(x-9+6*j,y-13-Math.floor((t*8+j*4)%15),1,2);
        } else {
          const shift=Math.round(cycle*9);
          for (let j=0;j<3;j++) {
            const cx=x-17+(shift+j*11)%33;
            g.fillStyle(0x171731).fillRect(cx,y-3,6,4).fillStyle(0xd68637).fillRect(cx+1,y-3,4,1);
          }
          if (cycle<.53 && flashes && !light) g.fillStyle(0xcfffff,.45).fillEllipse(x-9,y-9,9,7,10);
        }
      }
      return;
    }
    const phase=(t+x*.13)%11;
    if (this.biome==='metro') {
      // Headlamps on the far track sweep along the closed station doors.
      if (phase<2.6) {
        const head=x+Math.round(phase*16)-20;
        g.fillStyle(0x71edff,.25).fillRect(head-1,y-19,3,16).fillRect(head-3,y+1,6,3);
        if (phase<.28 && t-this.trainBeat>9) {
          this.hear('train',p,.86);
          this.trainBeat=t;
        }
      }
    }
    if (phase>4) return;
    const ghost=this.biome==='data'||this.biome==='zero';
    const offset=Math.round((phase-2)*(ghost?6:3));
    const opacity=Math.min(1,phase*2,(4-phase)*2)*(ghost?.54:.77);
    const pose=Math.floor(t*9)%8;
    d.setTexture('home-shift',10+pose).setPosition(x+offset,y-(ghost?4:5))
      .setDisplaySize(13,17).setTintFill(ghost?0x84b9ff:0x100e23).setAlpha(opacity).setVisible(true);
    if (!ghost) g.fillStyle(0xafdfed,.34).fillRect(x-10,y-13,20,1).fillRect(x-1,y-21,2,17);
    else g.fillStyle(0xabeaff,.62).fillRect(d.x-5,y-21+Math.floor(t*12)%16,10,1);
  }

  // A transient power dip on the actual struck bay, separate from breakable fixtures.
  contact(point: Point, time: number) {
    if (time < this.nextHit) return;
    const panel = this.walls.find(p => Math.abs(point.x-p.x)<24 && Math.abs(point.y-p.y+8)<18);
    if (!panel) return;
    this.nextHit = time + .65;
    this.struck = { panel, end:time+.36 };
    this.emit(point, this.biome==='rot' ? 'motes' : 'steam', 0x9ca7ba, -1.6);
  }

  private activity(time: number, flashes: boolean) {
    const g = this.highlights;
    for (const p of this.walls) {
      const t = time + p.x*.037;
      const model = Number(p.frame.name)%3;
      const {x,y}=p;
      if (this.struck?.panel===p && time<this.struck.end) {
        g.fillStyle(0x040418,flashes ? .35 : .14).fillRect(x-24,y-31,48,31);
      }
      switch(this.biome) {
        case 'metro': {
          const phase = t%4;
          for(let i=0;i<5;i++) {
            g.fillStyle(0xa6ebff,.35).fillRect(x-20+(i*11+Math.floor(t))%41,y-1+Math.floor((i*3+t*4)%18),1,1);
          }
          if(model===1) g.fillStyle(0xffcc77,phase<.26?.89:.28).fillRect(x-11,y-21,8,1);
          break;
        }
        case 'slums':
          if(model===2) g.fillStyle(0xffabe5,.58).fillRect(x-9,y-22+Math.floor(t*4)%11,8,1);
          break;
        case 'iron':
          if(model===2) for(let j=0;j<3;j++) {
            const h=Math.round(Math.sin(t*3+j)*2);
            g.fillStyle(0x453531).fillRect(x-16+j*12,y-17+h,8,3);
            g.fillStyle(0xffb564,.9).fillRect(x-15+j*12,y-17+h,5,1);
          }
          if(model===1) g.fillStyle(0xffac37,.2+.12*Math.sin(t*5)).fillRect(x-10,y-12,19,4);
          break;
        case 'rot':
          if(model===1) for(let j=0;j<7;j++) {
            const rise=(t*7+j*3)%15;
            g.fillStyle(0xe4ff92,.78).fillRect(x-14+j%3*13+Math.round(2*Math.sin(j+rise)),y-6-Math.floor(rise),1,1);
          }
          break;
        case 'data':
          for(let j=0;j<3;j++) {
            g.fillStyle(0x85eaff,.88).fillRect(x-16+j*13,y-23+(j*7+Math.floor(t*3))%16,3,1);
          }
          break;
        case 'zero': {
          const k=Math.round(3*Math.sin(t*1.6));
          g.fillStyle(0xff91d6,.58).fillTriangle(x+6,y-6+k,x+4,y-8+k,x+8,y-10+k);
          g.fillStyle(0xffcd74,.65).fillRect(x-19,y-27-k,1,6);
        }
      }
      if(time>=this.exhaust && (this.biome==='iron' && model!==2 || this.biome==='slums' && model===1)) {
        this.exhaust=time+1.85;
        this.emit({x:x-5,y:y-12},'steam',0xedd1ae,-1.7);
      }
    }
  }

  update(sector: Room, items: readonly Prop[], elapsed: number, light: boolean, sign?: Prop, flashes=true, reduced=false) {
    const room=sector.id;
    if (room !== this.room) {
      for (const emitter of this.emitters) emitter.sprite.setAlpha(emitter.base);
      this.room = room;
      this.struck = undefined;
      this.walls = items.filter(p => p.texture.key===ELEVATIONS).slice(0,4);
      this.prepare(sector, items);
      this.life?.prepare(sector, items, sign);
      this.emitters = [];
      for (const [index, device] of devices[this.biome].entries()) {
        const fixture = items.find(item => device.match.test(String(item.frame.name)) &&
          (item.depth >= 2 || this.biome === 'iron' && String(item.frame.name).startsWith('factory-')));
        const sprite = fixture ?? (device.shape === 'pulse' ? sign : undefined);
        if (!sprite || this.emitters.some(emitter => emitter.sprite === sprite)) continue;
        const x = sprite.x + (index === 0 ? 1 : -1) * sprite.displayWidth * .19;
        const y = sprite.y + (.58 - sprite.originY) * sprite.displayHeight;
        this.emitters.push({ ...device, sprite, point: { x, y }, bearing: index ? -.89 : -1.84,
          next: elapsed + .52 + index * 1.56, base: sprite.alpha });
      }
    }
    this.highlights.clear();
    const power = this.powered();
    const spark = this.life?.update(this.highlights, elapsed, sector.discovered, power, light || reduced, flashes);
    if (spark) this.emit(spark,'spark',0x91e7ff,1.3);
    this.vent.setVisible(false);
    if (!sector.discovered) { this.detail.setVisible(false); return; }
    this.district(elapsed,light,flashes);
    if ((this.biome==='iron' || this.biome==='rot') && !power) return;
    if (sector.discovered && elapsed >= this.nextSound) {
      const fixture = this.emitters[0]?.point ?? this.walls[0];
      if (fixture) this.hear(installation[this.biome], fixture, .92 + .16 * Math.abs(Math.sin(room)));
      this.nextSound = elapsed + 12 + room % 7;
    }
    if (!light) this.activity(elapsed,flashes);
    const fan = this.biome === 'metro' ? this.emitters.find(emitter => emitter.shape === 'motes'
      && !String(emitter.sprite.frame.name).startsWith('vent-loop/')) : undefined;
    this.vent.setVisible(!!fan);
    if (fan) {
      this.vent.setPosition(Math.round(fan.point.x), Math.round(fan.point.y - 3));
      animate(this.vent, 'vent-loop', elapsed * 1.8, true);
    }
    for (const emitter of this.emitters) {
      const remaining = emitter.next - elapsed;
      if (emitter.shape === 'pulse' && emitter.sprite !== sign) {
        const brightness = remaining < .22 ? .82 : .96 + .04 * Math.sin(elapsed * 3);
        emitter.sprite.setAlpha(emitter.base * brightness);
        const x = Math.round(emitter.point.x), y = Math.round(emitter.point.y);
        const climb = Math.floor(elapsed * (light ? .9 : 1.9)) % 5;
        if (!light && this.biome === 'rot') this.highlights.fillStyle(emitter.color, .55).fillRect(x + 2, y + 3 - climb, 2, 2);
        else if (!light && this.biome === 'data') {
          for (let i = 0; i < 4; i++) this.highlights.fillStyle(emitter.color, i === climb % 4 ? .84 : .28).fillRect(x + i * 3, y, 2, 1);
        } else if (!light && this.biome === 'zero') {
          this.highlights.lineStyle(1, emitter.color, .35).lineBetween(x - 5, y - climb, x + 7, y - climb + 1);
        }
      }
      if (remaining > 0) continue;
      emitter.next += emitter.period * (light ? 1.6 : 1);
      const visibleShape = light && emitter.shape === 'steam' ? 'motes' : emitter.shape;
      this.emit(emitter.point, visibleShape, emitter.color, emitter.bearing);
      if (emitter.sound) this.hear(emitter.sound, emitter.point, .96 + .06 * Math.sin(elapsed));
    }
  }
}
