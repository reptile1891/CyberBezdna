import type Phaser from 'phaser';
import { animate } from './animation';
import type { Sound } from './audio';
import type { ShotSpec } from './combat';
import { rotPlans } from './data/rot-rooms';
import type { ColonyKind } from './data/rot-rooms';
import type { Enemy } from './enemies';
import { canSee } from './motion';
import { center } from './world';
import type { Metro, Point, Room } from './world';

interface Node extends Point {
  id: number;
  kind: ColonyKind;
  sprite: Phaser.GameObjects.Image;
  hp: number;
  next: number;
  strike: number;
  aim: number;
  brood: number;
  captured: boolean;
}

interface Cloud extends Point {
  radius: number;
  left: number;
  warning: number;
  tick: number;
}

export interface ColonyCheckpoint {
  off: number[];
  nodes: {id: number; hp: number; brood: number; captured: boolean}[];
  clouds: Cloud[];
}

const traits: Record<ColonyKind, { radius: number; hp: number; period: number; tell: number; color: number }> = {
  pool: { radius: 32, hp: 0, period: 3.2, tell: .80, color: 0xadee58 },
  spores: { radius: 39, hp: 0, period: 5.3, tell: 1.01, color: 0xc3eb78 },
  growth: { radius: 47, hp: 0, period: 4.8, tell: .87, color: 0xe9a2ff },
  pod: { radius: 16, hp: 40, period: 0, tell: .62, color: 0x98f1c8 },
  turret: { radius: 105, hp: 46, period: 2.7, tell: .72, color: 0xea80b0 },
  nest: { radius: 20, hp: 64, period: 6.5, tell: 1.10, color: 0xd8b4ff }
};

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const MAX_CLOUDS = 6;
const MAX_BROODS = 2;

export function colonyNodeSpecs(room: Room) {
  return room.kind === 'boss'
    ? [['growth', -5, -4], ['spores', 5, 3], ['pool', 5, -4], ['growth', -5, 3]] as const
    : rotPlans[room.style].colony.map((kind, index) => [kind, index ? 1 : -1, index ? 3 : -3] as const);
}

export class Colony {
  private readonly sectors = new Map<number, Node[]>();
  private readonly terminals = new Map<number, Phaser.GameObjects.Image>();
  private readonly off = new Set<number>();
  private readonly field: Phaser.GameObjects.Graphics;
  private active: Node[] = [];
  private clouds: Cloud[] = [];
  private room?: Room;

  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly hooks: {
    hurt: (amount: number) => void;
    damage: (enemy: Enemy, amount: number) => void;
    spawn: (point: Point) => boolean;
    fire: (point: Point, spec: ShotSpec) => void;
    burst: (point: Point, color: number) => void;
    sound: (sound: Sound, at?: Point) => void;
  }, private readonly spacing = 1) {
    this.field = scene.add.graphics().setDepth(5);
    for (const room of world.rooms) {
      if (room.safe || room.kind === 'entry' || room.kind === 'secret') continue;
      const specs = colonyNodeSpecs(room);
      const nodes = specs.map(([kind, dx, dy], index): Node => {
        const at = center({ x: room.x + dx, y: room.y + dy });
        const sprite = scene.add.image(at.x, at.y, 'rot-motion', 'rot-env-' + kind + '/0')
          .setDepth(4).setVisible(false);
        return { ...at, id: room.id * 4 + index, kind, sprite, hp: traits[kind].hp, next: 0, strike: 0,
          aim: 0, brood: 0, captured: false };
      });
      this.sectors.set(room.id, nodes);
      if (room.kind !== 'boss') {
        const at = center({ x: room.x, y: room.y + 1 });
        this.terminals.set(room.id, scene.add.image(at.x, at.y, 'rot-props', 'rot-console').setDepth(6).setVisible(false));
      }
    }
  }

  enter(room: Room, time: number) {
    if (this.room !== room) this.clouds = [];
    for (const node of this.active) node.sprite.setVisible(false);
    this.terminals.get(this.room?.id ?? -1)?.setVisible(false);
    this.room = room;
    this.active = this.sectors.get(room.id) ?? [];
    this.terminals.get(room.id)?.setVisible(true);
    for (const [i, node] of this.active.entries()) {
      node.sprite.setVisible(true);
      node.next = time + 1.25 + i * .79;
      node.strike = 0;
      if (node.kind === 'pod' && node.hp <= 0 && !node.brood) node.strike = time + .65;
    }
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

  clean() {
    if (!this.room || this.off.has(this.room.id)) return;
    this.off.add(this.room.id);
    this.clouds.length = 0;
    for (const node of this.active) {
      node.strike = 0;
      if (node.kind === 'pod' && node.hp <= 0) node.brood = 1;
    }
    this.terminals.get(this.room.id)?.setTint(0x75fab4);
    this.hooks.sound('rot-clean');
  }

  private objectAt(x: number, y: number) {
    return this.active.find(node => node.hp > 0 && Math.hypot(node.x - x, node.y - y) < 12);
  }

  blocksBeam(x: number, y: number) { return this.objectAt(x, y) !== undefined; }

  hit(x: number, y: number, amount: number, time: number) {
    const node = this.objectAt(x, y);
    if (!node) return false;
    node.hp = Math.max(0, node.hp - Math.ceil(amount));
    if (node.hp > 0) {
      node.sprite.setTint(0xffc9e6);
      return true;
    }
    this.hooks.sound(node.kind === 'pod' ? 'rot-glass' : 'rot-break', node);
    this.hooks.burst(node, traits[node.kind].color);
    node.sprite.clearTint();
    node.strike = node.kind === 'pod' && this.room && !this.off.has(this.room.id) ? time + .63 : 0;
    if (node.kind === 'pod' && !node.strike) node.brood = 1;
    return true;
  }

  capture(source: Point, time: number) {
    const node = this.active.find(item => item.kind === 'turret' && !item.captured && gap(source, item) < 155 &&
      canSee(this.world, source, item) && (item.hp <= 0 || !!this.room && this.off.has(this.room.id)));
    if (!node) return false;
    node.captured = true;
    node.hp = 34;
    node.next = time + 1;
    node.strike = 0;
    this.hooks.burst(node, 0xf0a2dd);
    return true;
  }

  cloud(at: Point, radius: number, duration: number, warning = .5) {
    if (this.clouds.length >= MAX_CLOUDS) return;
    this.clouds.push({ x: at.x, y: at.y, radius, left: duration + warning, warning, tick: warning });
  }

  private pulse(at: Point, radius: number, player: Point, targets: readonly Enemy[], damage: number) {
    if (gap(at, player) < radius && canSee(this.world, at, player)) this.hooks.hurt(damage);
    for (const enemy of targets) {
      if (enemy.hp > 0 && enemy.kind !== 'matriarch' && gap(at, enemy) < radius && canSee(this.world, at, enemy)) {
        this.hooks.damage(enemy, damage + 5);
      }
    }
  }

  private circle(at: Point, radius: number, color: number, warning: boolean, light: boolean) {
    this.field.fillStyle(color, warning ? .11 : light ? .16 : .22).fillCircle(at.x, at.y, radius);
    this.field.lineStyle(warning ? 2 : 1, color, warning ? .89 : .53).strokeCircle(at.x, at.y, radius);
  }

  update(player: Point, targets: readonly Enemy[], time: number, dt: number, bossPhase: number, light: boolean) {
    this.field.clear();
    if (!this.room) return;
    const arena = this.room.kind === 'boss';
    const powered = !this.off.has(this.room.id);
    for (const node of this.active) {
      const { kind } = node;
      const spec = traits[kind];
      const clip = 'rot-env-' + kind;
      node.sprite.clearTint();
      if (kind === 'pod' || kind === 'turret' || kind === 'nest') {
        if (node.hp <= 0) {
          animate(node.sprite, clip, 1);
          if (kind === 'pod' && node.strike) {
            if (time < node.strike) this.circle(node, 24, 0xffc878, true, light);
            else {
              this.hooks.spawn(node);
              this.cloud(node, 26, 1.2, .35);
              node.strike = 0;
              node.brood = 1;
            }
          }
          continue;
        }
      }
      const online = kind !== 'pod' && (powered || node.captured) &&
        (!arena || bossPhase >= 2 || (bossPhase === 1 && node.id % 4 < 2));
      if (!online || (kind === 'nest' && node.brood >= MAX_BROODS)) {
        if (kind !== 'pod') node.strike = 0;
        animate(node.sprite, clip, 0);
        continue;
      }
      if (!node.strike && time >= node.next) {
        if (kind === 'turret' && (gap(node, player) >= spec.radius + 32 || !canSee(this.world, node, player))) continue;
        node.strike = time + spec.tell;
        node.aim = Math.atan2(player.y - node.y, player.x - node.x);
        this.hooks.sound('rot-tell', node);
      }
      const warning = node.strike > time;
      if (kind === 'pool' || kind === 'growth' || kind === 'spores' || (warning && kind === 'nest')) {
        this.circle(node, warning || kind === 'pool' ? spec.radius : spec.radius * .72, spec.color, warning, light);
      }
      if (warning && kind === 'turret') {
        this.field.lineStyle(2, 0xff7270, .85).lineBetween(node.x, node.y,
          node.x + Math.cos(node.aim) * spec.radius, node.y + Math.sin(node.aim) * spec.radius);
      }
      if (node.strike && !warning) {
        node.strike = 0;
        node.next = time + spec.period * (arena && bossPhase === 2 ? .66 : 1) * this.spacing;
        switch (kind) {
          case 'pool':
          case 'growth':
            this.pulse(node, spec.radius, player, targets, kind === 'pool' ? 12 : 20);
            this.hooks.sound(kind === 'pool' ? 'rot-acid' : 'rot-growth', node);
            this.hooks.burst(node, spec.color);
            break;
          case 'spores':
            this.cloud(node, spec.radius, 2.4, .45);
            this.hooks.sound('rot-spores', node);
            break;
          case 'nest':
            if (this.hooks.spawn(node)) node.brood++;
            this.hooks.sound('rot-hatch', node);
            break;
          case 'turret':
            this.hooks.fire(node, { angle: node.aim, damage: 12, speed: 218, range: 228, tint: 0xb9ff6c, hostile: true, payload:'neuro' });
            this.hooks.sound('rot-spit', node);
            break;
        }
      }
      const phase = warning ? .54 : node.next - time > spec.period - .25 ? .82 : .21;
      animate(node.sprite, clip, phase);
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const cloud = this.clouds[i];
      cloud.left -= dt;
      cloud.warning = Math.max(0, cloud.warning - dt);
      cloud.tick -= dt;
      if (cloud.left <= 0) { this.clouds.splice(i, 1); continue; }
      this.circle(cloud, cloud.radius, 0xbaff69, cloud.warning > 0, light);
      if (cloud.tick <= 0) {
        cloud.tick = .65;
        this.pulse(cloud, cloud.radius, player, targets, 8);
      }
    }
  }

  checkpoint(): ColonyCheckpoint {
    const nodes = [...this.sectors.values()].flat()
      .filter(node => traits[node.kind].hp > 0 && (node.hp !== traits[node.kind].hp || node.brood || node.captured))
      .map(({ id, hp, brood, captured }) => ({ id, hp, brood, captured }));
    return { off: [...this.off], nodes, clouds: this.clouds.map(cloud => ({ ...cloud })) };
  }

  restore(state: ColonyCheckpoint) {
    for (const id of state.off) {
      this.off.add(id);
      this.terminals.get(id)?.setTint(0x75fab4);
    }
    for (const [room, nodes] of this.sectors) {
      for (const node of nodes) {
        const saved = state.nodes.find(item => item.id === node.id);
        if (!saved) continue;
        node.hp = saved.hp;
        node.brood = saved.brood;
        node.captured = saved.captured;
        if (this.off.has(room) && node.kind === 'pod' && node.hp <= 0) node.brood = 1;
      }
    }
    this.clouds = state.clouds.map(cloud => ({ ...cloud }));
  }
}
