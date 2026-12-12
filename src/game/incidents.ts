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

  constructor(scene: Phaser.Scene, private world: Metro, elapsed: number) {
    this.ink = scene.add.graphics().setDepth(5.04);
    this.next = elapsed + 15 + world.seed % 13;
  }

  quiet(room: Room, player: Point, time: number, known: (at: Point) => boolean,
    broadcast: (line: StoryLine) => boolean, audio: Audio) {
    if (time < this.next || room.kind === 'boss') return;
    this.next = time + 3;
    const at = frontage(this.world, room, player, known);
    if (!at) return;
    const biome = this.world.biome;
    if (!this.announced && !broadcast(announcements[biome])) return;
    this.announced = true;
    audio.at(sounds[biome], at, .94, true);
    this.active = room;
    this.width = at.width;
    this.start = time;
    this.frame = -1;
    this.ink.setPosition(at.x, at.y);
    this.next = time + 53 + (room.id * 17 + this.world.seed) % 29;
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
    if (biome === 'metro') {
      // Lit carriage windows and paired doors sweep past the slats.
      pane(l, -6, w, 12, 0x080d21, .94);
      for (let x = l - 48 + t*85 % 48; x < -l; x += 48) {
        pane(x, -5, 46, 10, 0x394659);
        pane(x, 3, 46, 2, 0xd3544e);
        for (const dx of [2,16,30,38]) {
          const n = dx < 30 ? 11 : 6;
          pane(x+dx, -4, n, 5, 0x78dedc);
          pane(x+dx, -4, n, 1, 0xfffbc3);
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
