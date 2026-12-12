import { terminalDurations } from './mechanics-guide';
import type Phaser from 'phaser';
import { animate } from './animation';
import type { Sound } from './audio';
import { dataPlans } from './data/necropolis-rooms';
import type { NodeKind } from './data/necropolis-rooms';
import type { Enemy } from './enemies';
import { blocked, canSee } from './motion';
import { center, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

type Device = Point & {
  kind: NodeKind;
  sprite: Phaser.GameObjects.Image;
  next: number;
  firesAt: number;
  expires: number;
  end: Point;
  cells: { x: number; y: number; original: Tile }[];
  cycle: number;
};
export interface NetworkCheckpoint { captured: number[]; arenaUntil: number }

const tint = { laser: 0xff687f, field: 0xd094ff, barrier: 0x9ec5ff, relay: 0x81efff, decoy: 0xb9ccff };
const spacing = { laser: 3.45, field: 4.65, barrier: 5.4, relay: 5.2, decoy: 7.2 };
const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function networkNodeSpecs(room: Room) {
  return room.kind === 'boss'
    ? [['laser', -6, -3], ['relay', 5, -4], ['field', -5, 4], ['barrier', 4, 2], ['decoy', 6, 4], ['barrier', -4, -2]] as const
    : dataPlans[room.style].nodes.map((kind, index) => {
      const side = index ? 1 : -1;
      return [kind, (kind === 'barrier' ? 4 : 2) * side, kind === 'barrier' ? 2 * side : 3 * side] as const;
    });
}

export class NetworkGrid {
  private readonly sectors = new Map<number, Device[]>();
  private readonly consoles = new Map<number, Phaser.GameObjects.Image>();
  private readonly captured = new Set<number>();
  private readonly marks: Phaser.GameObjects.Graphics;
  private active: Device[] = [];
  private room?: Room;
  private arenaUntil = 0;
  private time = 0;

  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly hooks: {
    hurt: (amount: number) => void;
    damage: (enemy: Enemy, amount: number) => void;
    damp: (seconds: number) => void;
    spawn: (point: Point) => void;
    sound: (sound: Sound, at?: Point) => void;
    beam: (a: Point, b: Point, tint: number) => void;
  }, private readonly spacing = 1) {
    this.marks = scene.add.graphics().setDepth(5);
    for (const room of world.rooms) {
      if (room.safe || room.kind === 'entry' || room.kind === 'secret') continue;
      const specs = networkNodeSpecs(room);
      const devices = specs.map(([kind, dx, dy]): Device => {
        const at = center({ x: room.x + dx, y: room.y + dy });
        const cells = kind === 'barrier' ? [0, Math.sign(dy)].flatMap(step => {
          const x = room.x + dx, y = room.y + dy + step;
          const original = world.tiles[y][x];
          return original === Tile.Void || original === Tile.Block || original === Tile.Wall ||
            original === Tile.Door ? [] : [{ x, y, original }];
        }) : [];
        const sprite = scene.add.image(at.x, at.y, 'data-motion', `data-node-${kind}/0`).setDepth(4).setVisible(false);
        return { ...at, end: at, kind, sprite, cells, next: 0, expires: 0, firesAt: 0, cycle: 0 };
      });
      this.sectors.set(room.id, devices);
      const at = center({ x: room.x, y: room.y + (room.kind === 'boss' ? -5 : 1) });
      this.consoles.set(room.id, scene.add.image(at.x, at.y, 'data-props', 'data-terminal').setDepth(6).setVisible(false));
    }
  }

  private barrier(device: Device, closed: boolean) {
    for (const tile of device.cells) this.world.tiles[tile.y][tile.x] = closed ? Tile.Door : tile.original;
  }

  enter(room: Room, time: number) {
    this.faulty=false;
    for (const node of this.active) {
      node.sprite.setVisible(false);
      if (node.kind === 'barrier' && node.expires) this.barrier(node, false);
    }
    this.consoles.get(this.room?.id ?? -1)?.setVisible(false);
    this.room = room;
    this.time = time;
    this.active = this.sectors.get(room.id) ?? [];
    this.consoles.get(room.id)?.setVisible(true);
    for (const [index, node] of this.active.entries()) {
      node.sprite.setVisible(true);
      node.next = time + 1.15 + index * .83;
      node.firesAt = node.expires = 0;
    }
    this.marks.clear();
  }

  get terminalRemaining() { return this.room?.kind === 'boss' ? Math.max(0, this.arenaUntil - this.time) : 0; }

  terminalPosition(includeUsed = false) {
    const room = this.room;
    if (!room || !includeUsed && (this.captured.has(room.id) || this.terminalRemaining > 0)) return;
    return this.consoles.get(room.id);
  }

  near(player: Point) {
    const terminal = this.terminalPosition();
    return terminal && range(player, terminal) <= 23;
  }

  private faulty = false;
  fault(active:boolean) {
    if (this.faulty === active) return;
    this.faulty=active;
    // Drop old target locks and give a full telegraph when the network recovers.
    this.resetLocks();
  }

  capture() {
    const room = this.room;
    if (!room || !this.terminalPosition()) return;
    if (room.kind === 'boss') this.arenaUntil = this.time + terminalDurations.network;
    else this.captured.add(room.id);
    this.resetLocks();
    this.consoles.get(room.id)?.setTint(0x9df5ff);
    this.hooks.sound('data-capture');
  }

  private resetLocks() {
    for (const node of this.active) {
      if (node.kind === 'barrier') this.barrier(node, false);
      node.expires = node.firesAt = 0;
      node.next = this.time + .7;
    }
  }

  private trace(node: Device, target: Point) {
    const angle = Math.atan2(target.y - node.y, target.x - node.x);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const reach = 184;
    for (let distance = 6; distance < reach; distance += 4) {
      const x = node.x + dx * distance, y = node.y + dy * distance;
      if (blocked(this.world, x, y)) return { x: x - dx * 4, y: y - dy * 4 };
    }
    return { x: node.x + dx * reach, y: node.y + dy * reach };
  }

  private laserHit(device: Device, target: Point) {
    const dx = device.end.x - device.x, dy = device.end.y - device.y;
    const px = target.x - device.x, py = target.y - device.y;
    const denominator = dx * dx + dy * dy;
    const fraction = (px * dx + py * dy) / denominator;
    return fraction >= 0 && fraction <= 1 && Math.hypot(px - dx * fraction, py - dy * fraction) < 11;
  }

  update(player: Point, targets: readonly Enemy[], time: number, bossPhase: number, light: boolean) {
    this.time = time;
    this.marks.clear();
    const room = this.room;
    if (!room) return;
    const arena = room.kind === 'boss';
    const captured = this.faulty || this.captured.has(room.id) || arena && time < this.arenaUntil;
    if (arena && !captured) this.consoles.get(room.id)?.clearTint();
    for (const node of this.active) {
      const { kind, x, y, sprite } = node;
      const color = captured ? 0x92f6ff : tint[kind];
      if (node.expires && time >= node.expires) {
        if (kind === 'barrier') this.barrier(node, false);
        node.expires = 0;
      }
      const online = arena ? bossPhase >= 0 && (bossPhase > 0 || kind === 'laser' || kind === 'decoy') : true;
      if (!online || captured && (kind === 'barrier' || kind === 'field' || kind === 'decoy')) {
        node.firesAt = 0;
        animate(sprite, 'data-node-' + kind, 0);
        continue;
      }

      if (!node.firesAt && time >= node.next) {
        const target = kind === 'laser' && captured ? targets.find(enemy => enemy.hp > 0 &&
          enemy.kind !== 'dataClone' && range(node, enemy) < 166 && canSee(this.world, node, enemy)) : player;
        if (!target || kind === 'laser' && (range(node, target) > 176 || !canSee(this.world, node, target))) continue;
        if (kind === 'laser') node.end = this.trace(node, target);
        node.firesAt = time + .88;
        this.hooks.sound('data-warning', node);
      }

      const warning = node.firesAt > time;
      const radius = kind === 'field' ? 48 : kind === 'relay' ? 64 : 24;
      if (warning && kind === 'laser') {
        this.marks.lineStyle(15, color, .18).lineBetween(x, y, node.end.x, node.end.y);
        this.marks.lineStyle(2, color, .95).lineBetween(x, y, node.end.x, node.end.y);
      } else if (kind === 'barrier' && (warning || node.expires)) {
        for (const tile of node.cells) {
          this.marks.fillStyle(color, node.expires ? .49 : .12).fillRect(tile.x * TILE, tile.y * TILE, TILE, TILE);
          this.marks.lineStyle(2, color, .87).strokeRect(tile.x * TILE, tile.y * TILE, TILE, TILE);
        }
      } else if (warning || node.expires) {
        this.marks.fillStyle(color, light ? .11 : .18).fillCircle(x, y, radius);
        this.marks.lineStyle(warning ? 2 : 1, color, warning ? .83 : .53).strokeCircle(x, y, radius);
      }

      if (node.firesAt && !warning) {
        node.firesAt = 0;
        node.cycle++;
        node.next = time + spacing[kind] * (arena && bossPhase === 2 ? .72 : 1) * this.spacing;
        switch (kind) {
          case 'laser':
            this.hooks.sound('data-laser', node);
            this.hooks.beam(node, node.end, color);
            if (!captured && this.laserHit(node, player)) this.hooks.hurt(20);
            for (const enemy of targets) if (enemy.hp > 0 && (captured || enemy.kind !== 'chorus') && this.laserHit(node, enemy)) {
              this.hooks.damage(enemy, captured ? 47 : 23);
            }
            break;
          case 'field':
            node.expires = time + 1.6;
            this.hooks.sound('data-field', node);
            if (!captured && range(node, player) < radius && canSee(this.world, node, player)) this.hooks.hurt(11);
            for (const enemy of targets) if (enemy.hp > 0 && enemy.kind !== 'chorus' && range(node, enemy) < radius) {
              enemy.slowUntil = Math.max(enemy.slowUntil, time + 1.6);
              this.hooks.damage(enemy, 15);
            }
            break;
          case 'barrier':
            if (node.cells.every(tile => [player, ...targets].every(point => range(point, center(tile)) > 22))) {
              this.barrier(node, true);
              node.expires = time + 1.58;
              this.hooks.sound('data-barrier', node);
            }
            break;
          case 'relay':
            node.expires = time + 2.45;
            this.hooks.sound('data-relay', node);
            for (const enemy of targets) if (enemy.hp > 0 && range(node, enemy) < radius) {
              if (captured) {
                enemy.boostUntil = time;
                enemy.silencedUntil = Math.max(enemy.silencedUntil ?? 0, time + 2.2);
              } else enemy.boostUntil = time + 2.45;
            }
            break;
          case 'decoy':
            this.hooks.spawn(node);
            this.hooks.sound('data-projection', node);
            break;
        }
      }
      if (kind === 'field' && node.expires && !captured && range(node, player) < radius && canSee(this.world, node, player)) this.hooks.damp(1.05);
      animate(sprite, 'data-node-' + kind, warning ? .56 : node.expires || node.next - time > spacing[kind] - .2 ? .91 : (time * .65 + node.cycle * .21) % .42);
    }
  }

  checkpoint(): NetworkCheckpoint { return { captured: [...this.captured], arenaUntil: this.arenaUntil }; }

  restore(state: NetworkCheckpoint) {
    this.arenaUntil = state.arenaUntil;
    for (const id of state.captured) {
      this.captured.add(id);
      this.consoles.get(id)?.setTint(0x9df5ff);
    }
  }
}
