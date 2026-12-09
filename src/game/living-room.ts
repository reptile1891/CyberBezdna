import type Phaser from 'phaser';
import { animate } from './animation';
import type { MetroProp } from './metro-pilot-decor';
import type { Sound } from './audio';
import type { BiomeId } from './biomes';
import type { Point } from './world';

type Shape = 'spark' | 'steam' | 'motes' | 'pulse';
interface Device {
  match: RegExp;
  shape: Shape;
  color: number;
  sound: Sound;
  period: number;
}

const devices = {
  metro: [
    { match: /vent|duct|fan|filter/, shape: 'motes', color: 0xb7d2c8, sound: 'metro-vent', period: 3.8 },
    { match: /cable|transform|relay|tube-light|lamp/, shape: 'spark', color: 0x92e3ff, sound: 'metro-contact', period: 6.1 }
  ],
  slums: [
    { match: /pipe|vent|duct|slum-heap|slum-radiator|slum-tenement/, shape: 'steam', color: 0xcfb6dc, sound: 'slum-steam', period: 3.2 },
    { match: /slum-(shop|flat|stall|panel)|sign|tube-light/, shape: 'pulse', color: 0xeb8ac6, sound: 'slum-distant', period: 6.8 }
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
  private emitters: Emitter[] = [];
  private readonly highlights: Phaser.GameObjects.Graphics;
  private readonly vent: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private readonly biome: BiomeId, private readonly emit: (point: Point, shape: Shape, color: number, bearing: number) => void,
    private readonly hear: (sound: Sound, point: Point, rate?: number) => void) {
    this.highlights = scene.add.graphics().setDepth(5);
    this.vent = scene.add.image(0, 0, 'motion', 'vent-loop/0').setScale(.62).setDepth(4.5).setVisible(false);
  }

  update(room: number, items: readonly Prop[], elapsed: number, light: boolean, sign?: Prop) {
    if (room !== this.room) {
      for (const emitter of this.emitters) emitter.sprite.setAlpha(emitter.base);
      this.room = room;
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
    if (this.highlights.visible) this.highlights.clear();
    this.highlights.setVisible(!light);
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
      this.hear(emitter.sound, emitter.point, .96 + .06 * Math.sin(elapsed));
    }
  }
}
