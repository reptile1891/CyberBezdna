import { terminalDurations } from './mechanics-guide';
import type Phaser from 'phaser';
import { animate } from './animation';
import { deviceAtlas } from './device-art';
import type { Sound } from './audio';
import { zeroPlans } from './data/zero-rooms';
import type { AnomalyKind } from './data/zero-rooms';
import type { Enemy } from './enemies';
import { blocked, canSee, move } from './motion';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

type Switch = 'barrier' | 'phase' | 'platform';
type Cell = Point & { original: Tile };
type Zone = Point & {
  kind: AnomalyKind; radius: number; tell: number; end: number; next: number;
  cell?: Cell; closed: boolean; cycle: number; sprite?: Phaser.GameObjects.Image;
};
export interface AnomalyCheckpoint {
  stabilized: number[];
  arenaUntil: number;
  transient: { x: number; y: number; kind: 'rift' | 'slow' | 'gravity'; left: number; warning: number }[];
}

const style = {
  rift: { color: 0xff547f, radius: 25, duration: 1.24 },
  barrier: { color: 0xff8ad1, radius: 11, duration: 2.16 },
  gravity: { color: 0xb385ff, radius: 39, duration: 1.53 },
  phase: { color: 0xf1dfab, radius: 11, duration: 2.26 },
  platform: { color: 0xff794d, radius: 11, duration: 1.74 },
  slow: { color: 0xace1ff, radius: 37, duration: 1.81 },
  turn: { color: 0xe7a9ff, radius: 32, duration: 1.65 }
};
const isSwitch = (kind: AnomalyKind): kind is Switch => kind === 'barrier' || kind === 'phase' || kind === 'platform';
const contains = (zone: Zone, p: Point) => (zone.x - p.x) ** 2 + (zone.y - p.y) ** 2 <= zone.radius ** 2;
const arena = [
  ['rift', -4, -2], ['slow', 3, 3], ['phase', 4, -2],
  ['gravity', -4, 3], ['turn', 2, -3], ['platform', -3, 2], ['barrier', 5, 2]
] as const;

export const anomalySpecs = (room: Room) => room.kind === 'boss' ? arena : zeroPlans[room.style].zones;

export class Anomalies {
  private readonly sectors = new Map<number, Zone[]>();
  private readonly terminals = new Map<number, Phaser.GameObjects.Image>();
  private readonly stabilized = new Set<number>();
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly transient: Zone[] = [];
  private readonly distortions: Zone[] = [];
  private readonly trajectory = { drag: 1, turn: 0 };
  private active: Zone[] = [];
  private room?: Room;
  private time = 0;
  private arenaUntil = 0;
  private nextHurt = 0;
  private warningFrame = -1;
  private changed = true;
  private lightMode?: boolean;

  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly hooks: {
    hurt: (amount: number) => void; hit: (enemy: Enemy, amount: number) => void; sound: (sound: Sound, at?: Point) => void;
  }, private readonly spacing = 1) {
    this.marks = scene.add.graphics().setDepth(6);
    for (const room of world.rooms) {
      if (room.safe || room.kind === 'entry' || room.kind === 'secret') continue;
      const specs = anomalySpecs(room);
      this.sectors.set(room.id, specs.map(([kind, dx, dy], index) => {
        const x = room.x + dx, y = room.y + dy;
        const transition = isSwitch(kind);
        const point = [dy, dy + Math.sign(dy), -dy, dy * 2].map(offset => ({ x, y: room.y + offset }))
          .find(tile => !solid(world.tiles[tile.y][tile.x])) ?? { x, y };
        const original = world.tiles[point.y][point.x];
        const at = center(!solid(original) || transition ? point : { x, y: room.y + Math.sign(dy) });
        const cell = transition && !solid(original) ? { ...point, original } : undefined;
        const sprite = scene.add.image(at.x, at.y, 'zero-motion', `zero-zone-${kind}/0`).setDepth(4).setVisible(false);
        return { ...at, kind, cell, sprite, radius: style[kind].radius, closed: false, cycle: index, tell: 0, end: 0, next: 0 };
      }));
      const at = center({ x: room.x, y: room.y + (room.kind === 'boss' ? -5 : 1) });
      this.terminals.set(room.id, scene.add.image(at.x, at.y, 'zero-props', 'zero-stabilizer').setDepth(6).setVisible(false));
    }
  }

  private switch(zone: Zone, closed: boolean) {
    if (!zone.cell || zone.closed === closed) return;
    this.world.tiles[zone.cell.y][zone.cell.x] = closed ? Tile.Door : zone.cell.original;
    zone.closed = closed;
    this.changed = true;
  }

  enter(room: Room, time: number) {
    for (const zone of this.active) {
      this.switch(zone, false);
      zone.sprite?.setVisible(false);
    }
    this.terminals.get(this.room?.id ?? -1)?.setVisible(false);
    this.room = room;
    this.time = time;
    this.active = this.sectors.get(room.id) ?? [];
    this.transient.length = this.distortions.length = 0;
    this.terminals.get(room.id)?.setVisible(true);
    for (const [index, zone] of this.active.entries()) {
      zone.sprite?.setVisible(true);
      zone.tell = zone.end = 0;
      zone.next = time + 1.30 + index * .67;
    }
    this.marks.clear();
    this.changed = true;
  }

  get terminalRemaining() { return this.room?.kind === 'boss' ? Math.max(0, this.arenaUntil - this.time) : 0; }

  terminalPosition(includeUsed = false) {
    const room = this.room;
    if (!room || !includeUsed && (this.stabilized.has(room.id) || this.terminalRemaining > 0)) return;
    return this.terminals.get(room.id);
  }

  near(player: Point) {
    const terminal = this.terminalPosition();
    return terminal && Math.hypot(player.x - terminal.x, player.y - terminal.y) < 24;
  }

  stabilize() {
    if (!this.room || !this.terminalPosition()) return;
    if (this.room.kind === 'boss') this.arenaUntil = this.time + terminalDurations.anomalies;
    else this.stabilized.add(this.room.id);
    for (const zone of this.active) {
      this.switch(zone, false);
      zone.tell = zone.end = 0;
      zone.next = Math.max(zone.next, this.arenaUntil + 1);
    }
    this.distortions.length = 0;
    this.changed = true;
    this.hooks.sound('zero-stable');
  }

  add(point: Point, kind: 'rift' | 'slow' | 'gravity') {
    if (this.transient.length >= 3 || blocked(this.world, point.x, point.y, 3)) return;
    this.transient.push({ ...point, kind, radius: style[kind].radius, tell: this.time + .80,
      end: this.time + .80 + style[kind].duration, next: Infinity, cycle: 0, closed: false });
    this.changed = true;
    this.hooks.sound('zero-warning', point);
  }

  update(player: Point, foes: readonly Enemy[], time: number, dt: number, bossPhase: number, light: boolean) {
    const previous = this.time;
    this.time = time;
    const room = this.room;
    if (!room) return;
    const arena = room.kind === 'boss';
    const off = this.stabilized.has(room.id) || arena && (bossPhase < 0 || time < this.arenaUntil);
    this.distortions.length = 0;
    const terminal = this.terminals.get(room.id);
    if (terminal && terminal.texture.key !== deviceAtlas) animate(terminal, 'zero-stabilizer', time * (off ? .32 : .88), true);
    for (const [index, zone] of this.active.entries()) {
      const limit = bossPhase === 0 ? 2 : bossPhase === 1 ? 3 : bossPhase === 2 ? 6 : this.active.length;
      const scheduled = !off && (!arena || index < limit);
      const flash = scheduled && time >= zone.next && (light || time % .22 < .14);
      if (zone.sprite) animate(zone.sprite, `zero-zone-${zone.kind}`, flash ? time * 2.6 : .12, flash);
      if (!scheduled) {
        this.switch(zone, false);
        if (zone.end) this.changed = true;
        zone.tell = zone.end = 0;
        continue;
      }
      if (!zone.end && time >= zone.next) {
        zone.tell = time + (bossPhase === 3 ? .75 : .90);
        zone.end = zone.tell + style[zone.kind].duration;
        zone.cycle++;
        this.changed = true;
        this.hooks.sound('zero-warning', zone);
      } else if (zone.end && time >= zone.end) {
        this.switch(zone, false);
        zone.tell = zone.end = 0;
        this.changed = true;
        zone.next = time + ((arena ? 3.65 - Math.max(0, bossPhase) * .64 : 3.55) + index * .21) * this.spacing;
      }
      if (zone.end) this.process(zone, player, foes, dt, previous);
      else if (zone.kind === 'phase' && zone.cell) {
        if (!this.occupied(zone, player, foes)) this.switch(zone, true);
      }
    }
    for (let i = this.transient.length - 1; i >= 0; i--) {
      const zone = this.transient[i];
      if (time >= zone.end || arena && bossPhase < 0) {
        this.transient.splice(i, 1);
        this.changed = true;
      } else this.process(zone, player, foes, dt, previous);
    }
    const warning = (zone: Zone) => zone.end > 0 && time < zone.tell;
    const frame = this.active.some(warning) || this.transient.some(warning) ? Math.floor(time * 30) : -1;
    if (this.changed || frame !== this.warningFrame || light !== this.lightMode) {
      this.changed = false;
      this.lightMode = light;
      this.warningFrame = frame;
      this.marks.clear();
      for (const zone of this.active) this.paint(zone, light);
      for (const zone of this.transient) this.paint(zone, light);
    }
  }

  private occupied(zone: Zone, player: Point, foes: readonly Enemy[]) {
    const overlap = (at: Point, radius: number) =>
      Math.abs(at.x - zone.x) < TILE / 2 + radius + 1 && Math.abs(at.y - zone.y) < TILE / 2 + radius + 1;
    return overlap(player, 7) || foes.some(foe => foe.hp > 0 && overlap(foe, foe.radius));
  }

  private paint(zone: Zone, light: boolean) {
    const { x, y, kind, radius } = zone;
    if (!zone.end) {
      if (kind === 'phase' && zone.closed) this.marks.fillStyle(style.phase.color, .55).fillRect(x - 6, y - 8, 12, 16);
      return;
    }
    const active = this.time >= zone.tell;
    const color = isSwitch(kind) && !active ? 0xffbd81 : style[kind].color;
    const opacity = active ? .90 : .58 + Math.sin(this.time * 17) * .17;
    this.marks.lineStyle(active ? 2 : 1, color, opacity);
    if (isSwitch(kind)) {
      this.marks.strokeRect(x - 8, y - 8, 16, 16);
      if (zone.closed) this.marks.fillStyle(kind === 'platform' ? 0x090617 : color, .86).fillRect(x - 6, y - 8, 12, 16);
      return;
    }
    this.marks.strokeCircle(x, y, radius);
    if (kind === 'gravity') this.marks.strokeCircle(x, y, 16);
    if (!light) this.marks.fillStyle(color, active ? .20 : .07).fillCircle(x, y, radius);
    if (kind === 'turn') {
      const way = zone.cycle % 2 ? 1 : -1;
      this.marks.lineBetween(x - 10 * way, y - 5, x + 8 * way, y + 3);
      this.marks.lineBetween(x + 8 * way, y + 3, x + 2 * way, y + 5);
    }
  }

  private process(zone: Zone, player: Point, foes: readonly Enemy[], dt: number, previous: number) {
    const { x, y, kind } = zone;
    const active = this.time >= zone.tell;
    if (active && previous < zone.tell) this.changed = true;
    if (isSwitch(kind)) {
      if (active && (kind === 'phase' || !this.occupied(zone, player, foes))) this.switch(zone, kind !== 'phase');
      return;
    }
    if (!active) return;
    if (kind === 'slow' || kind === 'turn' || kind === 'gravity') this.distortions.push(zone);
    const gravityCore = kind === 'gravity' && Math.hypot(player.x - x, player.y - y) < 16;
    if ((gravityCore || kind === 'rift' && contains(zone, player)) && this.time >= this.nextHurt && canSee(this.world, zone, player)) {
      this.nextHurt = this.time + .65;
      this.hooks.hurt(gravityCore ? 13 : 17);
      this.hooks.sound(gravityCore ? 'zero-gravity' : 'zero-rift', zone);
    }
    const riftTick = zone.sprite && kind === 'rift' && Math.floor(this.time * 3) !== Math.floor((this.time - dt) * 3);
    if (!riftTick && kind !== 'gravity') return;
    for (const foe of foes) {
      if (foe.hp <= 0 || foe.kind === 'zeroCore' || !contains(zone, foe) || !canSee(this.world, zone, foe)) continue;
      if (riftTick) this.hooks.hit(foe, 10);
      else move(this.world, foe, (x - foe.x) * dt * 2.6, (y - foe.y) * dt * 2.6, foe.radius);
    }
  }

  get projectileWarp() { return this.distortions.length ? this.projectile : undefined; }

  private readonly projectile = (point: Point) => {
    let drag = 1, turn = 0;
    for (const zone of this.distortions) {
      if (!contains(zone, point)) continue;
      if (zone.kind === 'slow') drag = .48;
      if (zone.kind === 'turn') turn += zone.cycle % 2 ? 3.5 : -3.5;
      if (zone.kind === 'gravity') turn += 4.7;
    }
    this.trajectory.drag = drag;
    this.trajectory.turn = turn;
    return this.trajectory;
  };

  checkpoint(): AnomalyCheckpoint {
    return { stabilized: [...this.stabilized], arenaUntil: this.arenaUntil, transient: this.transient.map(zone => ({
      x: zone.x, y: zone.y, kind: zone.kind as AnomalyCheckpoint['transient'][number]['kind'],
      left: zone.end - this.time, warning: Math.max(0, zone.tell - this.time)
    })) };
  }

  restore(state: AnomalyCheckpoint) {
    for (const id of state.stabilized) this.stabilized.add(id);
    this.arenaUntil = state.arenaUntil;
    for (const zone of state.transient) this.transient.push({ ...zone, radius: style[zone.kind].radius,
      next: Infinity, tell: this.time + Math.max(.32, zone.warning), end: this.time + Math.max(.32, zone.warning) + zone.left - zone.warning, closed: false, cycle: 0 });
  }
}
