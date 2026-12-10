import type Phaser from 'phaser';
import { animate } from './animation';
import type { Sound } from './audio';
import { ironPlans } from './data/iron-rooms';
import type { MachineKind } from './data/iron-rooms';
import type { Enemy } from './enemies';
import { canSee, move } from './motion';
import { center, MAP_H, MAP_W, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

type HazardKind = Exclude<MachineKind, 'belt' | 'cell'>;
interface Machine extends Point {
  id: number;
  kind: MachineKind;
  width: number;
  height: number;
  phase: number;
  sprite: Phaser.GameObjects.Image;
  beat: number;
  hit: Set<number>;
  spent?: boolean;
  armed?: number;
}
export interface IndustryCheckpoint {
  off: number[];
  cells: number[];
  cover: number[];
  charge: { id: number; left: number }[];
}

const damage: Record<HazardKind, number> = { press: 27, laser: 21, steam: 15, grid: 18 };
const colors = { belt: 0xe7a360, press: 0xff5446, laser: 0xff7c65, steam: 0xffce80, grid: 0x7be6ff, cell: 0xff7648 };
const sounds = { press: 'mill-press', laser: 'mill-laser', steam: 'mill-steam', grid: 'mill-grid' } as const;
const phaseLength = 4;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function industryMachineSpecs(room: Room) {
  const kinds = ironPlans[room.style].machines;
  const pairedCells = kinds.every(kind => kind === 'cell');
  return room.kind === 'boss'
    ? [['press', -5, -4], ['laser', 0, 4], ['grid', 5, -4], ['steam', -5, 4]] as const
    : kinds.map((kind, index) => [kind, index ? 1 : pairedCells ? -2 : -1, index && !pairedCells ? 3 : -3] as const);
}

export class Industry {
  private readonly sectors = new Map<number, Machine[]>();
  private readonly terminals = new Map<number, Phaser.GameObjects.Image>();
  private readonly off = new Set<number>();
  private readonly broken = new Set<number>();
  private readonly field: Phaser.GameObjects.Graphics;
  private active: Machine[] = [];
  private room?: Room;
  private joinedAt = 0;

  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly hooks: {
    hurt: (amount: number) => void;
    damage: (enemy: Enemy, amount: number) => void;
    sound: (sound: Sound, at?: Point) => void;
    blast: (point: Point, radius: number) => void;
    cover: (x: number, y: number) => void;
    anchored: () => boolean;
    amplified: () => boolean;
  }, private readonly spacing = 1) {
    this.field = scene.add.graphics().setDepth(5);
    for (const room of world.rooms) {
      if (room.safe || room.kind === 'entry' || room.kind === 'secret') continue;
      const specs = industryMachineSpecs(room);
      const machines = specs.map(([kind, dx, dy], index): Machine => {
        const point = center({ x: room.x + dx, y: room.y + dy });
        const width = kind === 'laser' ? 100 : kind === 'belt' ? 76 : kind === 'press' ? 34 : 43;
        const height = kind === 'laser' ? 9 : kind === 'belt' ? 19 : kind === 'press' ? 31 : 31;
        const sprite = scene.add.image(point.x, point.y, 'iron-motion', 'mill-' + kind + '/0')
          .setVisible(false).setDepth(4);
        return { ...point, id: room.id * 4 + index, kind, width, height, phase: index * 1.45 + room.style * .26, sprite, beat: -1, hit: new Set() };
      });
      this.sectors.set(room.id, machines);
      if (room.kind === 'boss') continue;
      const point = center({ x: room.x, y: room.y + 1 });
      this.terminals.set(room.id, scene.add.image(point.x, point.y, 'iron-props', 'mill-terminal').setVisible(false).setDepth(6));
    }
  }

  enter(room: Room, time: number, resumed = false) {
    for (const machine of this.active) machine.sprite.setVisible(false);
    this.terminals.get(this.room?.id ?? -1)?.setVisible(false);
    this.active = this.sectors.get(room.id) ?? [];
    this.room = room;
    this.joinedAt = time;
    for (const machine of this.active) {
      if (!resumed && machine.armed !== undefined) machine.armed = time + .7;
      machine.beat = -1;
      machine.sprite.setVisible(!machine.spent);
    }
    this.terminals.get(room.id)?.setVisible(true);
    this.field.clear();
  }

  terminalPosition(includeUsed = false) {
    const id = this.room?.id ?? -1;
    return !includeUsed && this.off.has(id) ? undefined : this.terminals.get(id);
  }

  near(player: Point) {
    const id = this.room?.id ?? -1;
    const terminal = this.terminals.get(id);
    return terminal && !this.off.has(id) && gap(player, terminal) <= 23;
  }

  stop() {
    if (!this.room || this.off.has(this.room.id)) return;
    this.off.add(this.room.id);
    this.terminals.get(this.room.id)?.setTint(0x71a39e);
    this.hooks.sound('mill-grid');
  }

  private cellAt(x: number, y: number) {
    return this.active.find(item => item.kind === 'cell' && !item.spent && Math.hypot(item.x - x, item.y - y) < 11);
  }

  blocksBeam(x: number, y: number) {
    return this.cellAt(x, y) !== undefined;
  }

  hitCell(x: number, y: number, elapsed: number) {
    const cell = this.cellAt(x, y);
    if (!cell) return false;
    this.arm(cell, elapsed);
    return true;
  }

  private arm(cell: Machine, elapsed: number) {
    if (cell.armed !== undefined) return;
    cell.armed = elapsed + .7;
    this.hooks.sound('mill-alarm', cell);
  }

  shatter(at: Point, radius: number) {
    const cx = Math.floor(at.x / TILE);
    const cy = Math.floor(at.y / TILE);
    const steps = Math.ceil(radius / TILE);
    for (let y = Math.max(1, cy - steps); y <= Math.min(MAP_H - 2, cy + steps); y++) {
      for (let x = Math.max(1, cx - steps); x <= Math.min(MAP_W - 2, cx + steps); x++) {
        if (this.world.tiles[y][x] !== Tile.Block || gap(at, center({ x, y })) > radius) continue;
        this.breakTile(x, y);
      }
    }
  }

  private breakTile(x: number, y: number) {
    if (this.world.tiles[y][x] !== Tile.Block) return;
    this.broken.add(y * MAP_W + x);
    this.world.tiles[y][x] = Tile.Grate;
    this.hooks.cover(x, y);
  }

  private blast(cell: Machine, player: Point, targets: readonly Enemy[], elapsed: number) {
    cell.spent = true;
    delete cell.armed;
    cell.sprite.setVisible(false);
    const amplified = this.hooks.amplified();
    const radius = amplified ? 65 : 52;
    this.hooks.blast(cell, radius);
    if (gap(player, cell) < radius && canSee(this.world, cell, player)) this.hooks.hurt(22);
    for (const enemy of targets) {
      if (enemy.hp > 0 && gap(enemy, cell) < radius && canSee(this.world, cell, enemy)) this.hooks.damage(enemy, amplified ? 83 : 62);
    }
    for (const other of this.active) {
      if (other.kind === 'cell' && !other.spent && gap(cell, other) < radius && canSee(this.world, cell, other)) this.arm(other, elapsed);
    }
    this.shatter(cell, radius * .55);
  }

  update(player: Point, targets: readonly Enemy[], elapsed: number, dt: number, bossPhase: number) {
    this.field.clear();
    if (!this.room) return;
    const arena = this.room.kind === 'boss';
    const powered = !this.off.has(this.room.id);
    for (const machine of this.active) {
      if (machine.spent) continue;
      const { x, y, kind, width, height } = machine;
      const color = colors[kind];
      if (kind === 'cell') {
        if (machine.armed !== undefined) {
          if (elapsed >= machine.armed) { this.blast(machine, player, targets, elapsed); continue; }
          const radius = this.hooks.amplified() ? 65 : 52;
          this.field.fillStyle(color, .12).fillCircle(x, y, radius);
          this.field.lineStyle(2, color, .86).strokeCircle(x, y, radius);
        }
        animate(machine.sprite, 'mill-cell', machine.armed === undefined ? 0 : elapsed * 6, true);
        continue;
      }
      const allowed = powered && (!arena || (bossPhase === 1 ? machine.id % 4 < 2 : bossPhase === 2));
      if (!allowed) {
        machine.beat = -1;
        animate(machine.sprite, 'mill-' + kind, 0);
        continue;
      }
      const contains = (point: Point) => Math.abs(point.x - x) <= width / 2 && Math.abs(point.y - y) <= height / 2;
      if (kind === 'belt') {
        const direction = machine.id % 2 ? -1 : 1;
        this.field.lineStyle(1, color, .5).strokeRect(x - width / 2, y - height / 2, width, height);
        machine.sprite.setFlipX(direction < 0);
        animate(machine.sprite, 'mill-belt', elapsed * 3, true);
        if (!this.hooks.anchored() && contains(player)) move(this.world, player, 67 * direction * dt, 0, 7);
        for (const enemy of targets) {
          if (enemy.hp > 0 && contains(enemy)) move(this.world, enemy, 61 * direction * dt, 0, enemy.radius);
        }
        continue;
      }
      const period = (arena && bossPhase === 2 ? 3.1 : phaseLength) * this.spacing;
      const cycle = elapsed - this.joinedAt + machine.phase;
      const beat = Math.floor(cycle / period);
      const countdown = cycle % period;
      const warning = countdown >= period - 1.47;
      const live = countdown >= period - .52;
      if (warning && !live && machine.beat !== beat) {
        machine.beat = beat;
        this.hooks.sound('mill-alarm', machine);
      }
      const ready = live && machine.beat === beat;
      if (ready) {
        machine.beat = -2 - beat;
        machine.hit.clear();
        this.hooks.sound(sounds[kind], machine);
      }
      const fired = live && machine.beat === -2 - beat;
      if (ready || fired && (kind === 'steam' || kind === 'grid')) {
        if (contains(player) && canSee(this.world, machine, player)) this.hooks.hurt(damage[kind]);
        for (const enemy of targets) {
          if (enemy.hp <= 0 || enemy.kind === 'architect' || machine.hit.has(enemy.id) || !contains(enemy)) continue;
          machine.hit.add(enemy.id);
          this.hooks.damage(enemy, damage[kind] + 10);
        }
      }
      const left = x - width / 2, top = y - height / 2;
      this.field.fillStyle(color, fired ? .46 : warning ? .19 : .05).fillRect(left, top, width, height);
      this.field.lineStyle(warning ? 2 : 1, color, warning ? .9 : .36).strokeRect(left, top, width, height);
      animate(machine.sprite, 'mill-' + kind, fired ? 1 : warning ? .58 : 0);
    }
  }

  checkpoint(elapsed: number): IndustryCheckpoint {
    const machines = [...this.sectors.values()].flat();
    return { off: [...this.off], cover: [...this.broken], cells: machines.filter(item => item.spent).map(item => item.id),
      charge: machines.flatMap(item => item.armed === undefined ? [] : [{ id: item.id, left: Math.max(0, item.armed - elapsed) }]) };
  }

  restore(state: IndustryCheckpoint, time: number) {
    for (const id of state.off) {
      this.off.add(id);
      this.terminals.get(id)?.setTint(0x71a39e);
    }
    for (const index of state.cover) this.breakTile(index % MAP_W, Math.floor(index / MAP_W));
    for (const machines of this.sectors.values()) {
      for (const machine of machines) {
        machine.spent = state.cells.includes(machine.id);
        const charge = state.charge.find(item => item.id === machine.id);
        if (charge && !machine.spent) machine.armed = time + charge.left;
      }
    }
  }
}
