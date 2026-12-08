import Phaser from 'phaser';
import { enemies } from './catalog';
import type { EnemyId } from './catalog';
import type { ShotSpec, Target } from './combat';
import { blocked, canSee, FlowField, move } from './motion';
import { center, inRoom } from './world';
import type { Metro, Point, Room } from './world';

type State = 'idle' | 'chase' | 'windup' | 'attack' | 'recover' | 'dead';

export interface Enemy extends Target {
  kind: EnemyId;
  room: Room;
  sprite: Phaser.GameObjects.Image;
  state: State;
  until: number;
  phase: number;
  attack: number;
  angle: number;
  aim: Point;
  laserEnd: Point;
  flashUntil: number;
  knockX: number;
  knockY: number;
}

const TAU = Math.PI * 2;
const lineup: EnemyId[] = ['cyborg', 'gunner', 'drone', 'sniper', 'guard', 'brute'];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class EnemyForce {
  readonly active: Enemy[] = [];
  private readonly sectors = new Map<number, Enemy[]>();
  private readonly encounters: Room[];
  private readonly flow = new FlowField();
  private readonly tell: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;
  private nextId = 0;
  private sector?: Room;

  constructor(private readonly scene: Phaser.Scene, private readonly metro: Metro, private readonly hooks: {
    launch: (origin: Point, spec: ShotSpec) => void;
    hurt: (amount: number) => void;
    beam: (a: Point, b: Point, tint: number) => void;
    ring: (a: Point, tint: number, radius: number) => void;
  }) {
    this.encounters = metro.rooms.filter(room => room.kind === 'combat').sort((a, b) => a.distance - b.distance);
    this.tell = scene.add.graphics().setDepth(9);
    this.bars = scene.add.graphics().setDepth(12);
  }

  enter(room: Room) {
    if (this.sector === room) return;
    if (this.sector) {
      for (const enemy of this.active) {
        enemy.sprite.setVisible(false);
        if (enemy.hp > 0) enemy.state = 'idle';
      }
    }
    const sector = this.sectors.get(room.id) ?? this.populate(room);
    this.sector = room;
    this.active.length = 0;
    this.active.push(...sector);
    for (const enemy of this.active) enemy.sprite.setVisible(enemy.hp > 0);
    this.tell.clear();
    this.bars.clear();
  }

  private spawn(kind: EnemyId, point: Point, room: Room) {
    const def = enemies[kind];
    const sprite = this.scene.add.image(point.x, point.y, 'actors', kind)
      .setScale(kind === 'warden' ? 1.6 : kind === 'brute' ? 1.12 : 0.94).setDepth(10);
    const enemy: Enemy = {
      id: this.nextId++, kind, room, x: point.x, y: point.y, hp: def.hp, radius: def.radius,
      sprite, state: 'idle', until: 0, phase: 0, attack: 0, angle: Math.PI,
      aim: { ...point }, laserEnd: { ...point }, slowUntil: 0, flashUntil: 0, knockX: 0, knockY: 0
    };
    return enemy;
  }

  private populate(room: Room) {
    const composition: EnemyId[] = [];
    if (room.kind === 'boss') composition.push('warden');
    if (room.kind === 'combat') {
      const size = room.distance > 3 ? 5 : room.distance > 1 ? 4 : 3;
      for (let i = 0; i < size; i++) {
        const tier = room.distance > 2 ? 6 : room.distance > 1 ? 5 : 3;
        composition.push(lineup[(room.style + i * (i + 1) / 2) % tier]);
      }
      const introduction = this.encounters.indexOf(room);
      if (introduction < lineup.length) composition[0] = lineup[introduction];
    }
    const sector = composition.map((kind, i) => this.spawn(kind,
      room.kind === 'boss' ? center(room) : room.spawns[i], room));
    this.sectors.set(room.id, sector);
    return sector;
  }

  get boss() { return this.active.find(enemy => enemy.kind === 'warden' && enemy.hp > 0); }
  get alive() { return this.active.reduce((count, enemy) => count + Number(enemy.hp > 0), 0); }

  damage(enemy: Enemy, amount: number, time: number, knock?: Point) {
    if (enemy.hp <= 0) return 0;
    let applied = amount;
    if (enemy.kind === 'guard' && knock && enemy.state !== 'recover') {
      const attackAngle = Math.atan2(knock.y, knock.x);
      if (Math.cos(attackAngle - enemy.angle) > 0.52) applied = Math.ceil(amount * 0.23);
    }
    enemy.hp = Math.max(0, enemy.hp - applied);
    enemy.flashUntil = time + 0.095;
    if (knock) {
      const power = enemy.kind === 'warden' ? 20 : 88;
      const length = Math.hypot(knock.x, knock.y) || 1;
      enemy.knockX = -knock.x / length * power;
      enemy.knockY = -knock.y / length * power;
    }
    if (enemy.hp <= 0) {
      enemy.state = 'dead';
      enemy.sprite.setVisible(false);
    }
    return applied;
  }

  private fire(enemy: Enemy, angle: number, damage: number, speed = 181, large = false) {
    const origin = { x: enemy.x + Math.cos(angle) * 8, y: enemy.y + Math.sin(angle) * 8 };
    this.hooks.launch(origin, { angle, damage, speed, range: 450, tint: 0xff794d, hostile: true, large });
  }

  private laser(enemy: Enemy, player: Point, damage: number, width: number) {
    const end = enemy.laserEnd;
    this.hooks.beam(enemy, end, 0xff238c);
    const dx = end.x - enemy.x;
    const dy = end.y - enemy.y;
    const t = ((player.x - enemy.x) * dx + (player.y - enemy.y) * dy) / (dx * dx + dy * dy);
    if (t >= 0 && t <= 1 && Math.hypot(player.x - enemy.x - dx * t, player.y - enemy.y - dy * t) < width) {
      this.hooks.hurt(damage);
    }
  }

  private trace(enemy: Enemy, angle: number, range: number) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let travel = 8;
    for (; travel < range; travel += 5) {
      if (blocked(this.metro, enemy.x + travel * dx, enemy.y + travel * dy)) break;
    }
    enemy.laserEnd.x = enemy.x + (travel - 5) * dx;
    enemy.laserEnd.y = enemy.y + (travel - 5) * dy;
  }

  private strike(enemy: Enemy, player: Point, dt: number) {
    const def = enemies[enemy.kind];
    const angle = enemy.angle;
    switch (enemy.kind) {
      case 'cyborg':
        this.hooks.ring(enemy, def.tint, def.range);
        if (distance(enemy, player) < def.range + 5 && canSee(this.metro, enemy, player)) this.hooks.hurt(def.damage);
        break;
      case 'gunner':
        this.fire(enemy, angle, def.damage, 211);
        break;
      case 'sniper':
        this.laser(enemy, player, def.damage, 9);
        break;
      case 'drone':
        if (enemy.attack !== 0) break;
        move(this.metro, enemy, Math.cos(angle) * 265 * dt, Math.sin(angle) * 265 * dt, 7);
        if (distance(enemy, player) < 16) {
          this.hooks.hurt(def.damage);
          enemy.attack = 1;
        }
        break;
      case 'guard':
        for (const offset of [-0.24, 0, 0.24]) this.fire(enemy, angle + offset, def.damage, 180);
        break;
      case 'brute':
        for (let i = 0; i < 10; i++) this.fire(enemy, angle + i * TAU / 10, def.damage, 135, true);
        break;
      case 'warden':
        this.hooks.ring(enemy, 0xff238c, 28);
        if (enemy.attack === 1) {
          this.laser(enemy, player, enemy.phase ? 30 : 24, 11);
        } else if (enemy.attack === 2) {
          for (const offset of [-36, 36]) {
            if (this.alive >= 7) break;
            const candidate = { x: enemy.x + offset, y: enemy.y + 24 };
            if (blocked(this.metro, candidate.x, candidate.y, 8)) continue;
            const drone = this.spawn('drone', candidate, enemy.room);
            this.active.push(drone);
            this.sectors.get(enemy.room.id)!.push(drone);
          }
        } else {
          const count = enemy.phase ? 11 : 7;
          for (let i = 0; i < count; i++) this.fire(enemy, angle + (i - (count - 1) / 2) * 0.18,
            def.damage, enemy.phase ? 216 : 171, true);
          if (enemy.phase) {
            for (const offset of [-0.75, -0.4, 0.4, 0.75]) this.fire(enemy, angle + offset, 12, 118);
          }
        }
        enemy.attack = (enemy.attack + 1) % 3;
        break;
    }
  }

  update(player: Point, time: number, dt: number) {
    this.tell.clear();
    this.bars.clear();
    if (this.sector?.kind === 'boss') this.removeDestroyedDrones(this.sector);
    if (!this.alive) return;
    this.flow.update(this.metro, player, time);

    for (const enemy of this.active) {
      if (enemy.state === 'dead') continue;
      const def = enemies[enemy.kind];
      const range = distance(enemy, player);
      const phase = enemy.kind === 'warden' && enemy.hp < def.hp * 0.45 ? 1 : 0;
      const seen = range < 268 && canSee(this.metro, enemy, player);
      if (phase > enemy.phase) {
        this.hooks.ring(enemy, 0xff238c, 90);
        enemy.phase = phase;
      }
      if (enemy.knockX || enemy.knockY) {
        move(this.metro, enemy, enemy.knockX * dt, enemy.knockY * dt, enemy.radius);
        const friction = Math.max(0, 1 - dt * 13);
        enemy.knockX = Math.abs(enemy.knockX) < 2 ? 0 : enemy.knockX * friction;
        enemy.knockY = Math.abs(enemy.knockY) < 2 ? 0 : enemy.knockY * friction;
      }
      if (enemy.state === 'idle' && (seen || range < 115)) enemy.state = 'chase';
      if (enemy.state === 'recover' && time >= enemy.until) enemy.state = 'chase';
      if (enemy.state === 'chase') {
        enemy.angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        if (range <= def.range && seen) {
          enemy.state = 'windup';
          enemy.until = time + def.windup * (phase ? 0.72 : 1);
          enemy.aim.x = player.x;
          enemy.aim.y = player.y;
          if (enemy.kind === 'sniper' || (enemy.kind === 'warden' && enemy.attack === 1)) this.trace(enemy, enemy.angle, 330);
        } else {
          const target = !inRoom(enemy.room, enemy.x, enemy.y, 1.5) ? center(enemy.room) :
            seen ? player : this.flow.next(enemy);
          if (target) {
            const direction = Math.atan2(target.y - enemy.y, target.x - enemy.x);
            const speed = def.speed * (enemy.slowUntil > time ? 0.58 : 1) * (phase ? 1.25 : 1);
            move(this.metro, enemy, Math.cos(direction) * speed * dt, Math.sin(direction) * speed * dt, enemy.radius);
          }
        }
      }
      if (enemy.state === 'windup') {
        if (time >= enemy.until) {
          enemy.state = 'attack';
          enemy.until = time + (enemy.kind === 'drone' ? 0.29 : 0);
          if (enemy.kind === 'drone') enemy.attack = 0;
        } else {
          this.drawWarning(enemy, time);
        }
      }
      if (enemy.state === 'attack') {
        this.strike(enemy, player, dt);
        if (time >= enemy.until) {
          enemy.state = 'recover';
          enemy.until = time + def.recovery * (phase ? 0.60 : 1);
        }
      }
      this.separate(enemy, dt);
      const moving = enemy.state === 'chase' || enemy.state === 'attack';
      enemy.sprite.setPosition(enemy.x, enemy.y + (moving ? Math.round(Math.sin(time * 22 + enemy.id)) : 0))
        .setRotation(enemy.angle).setTint(enemy.flashUntil > time ? 0xffffff : enemy.slowUntil > time ? 0x8be4ff :
          enemy.state === 'windup' ? 0xffb7ca : 0xffffff);
      if (enemy.flashUntil > time) enemy.sprite.setTintFill(0xffdae5);
      if (enemy.hp < def.hp && enemy.kind !== 'warden') {
        this.bars.fillStyle(0x0b0d17, 0.85).fillRect(enemy.x - 9, enemy.y - 17, 18, 3);
        this.bars.fillStyle(def.tint, 0.9).fillRect(enemy.x - 8, enemy.y - 16, 16 * enemy.hp / def.hp, 1);
      }
    }
  }

  private removeDestroyedDrones(room: Room) {
    const sector = this.sectors.get(room.id)!;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const enemy = this.active[i];
      if (enemy.kind !== 'drone' || enemy.state !== 'dead') continue;
      enemy.sprite.destroy();
      this.active.splice(i, 1);
      sector.splice(sector.indexOf(enemy), 1);
    }
  }

  private separate(enemy: Enemy, dt: number) {
    for (const other of this.active) {
      if (other.id >= enemy.id || other.state === 'dead') continue;
      const dx = enemy.x - other.x;
      const dy = enemy.y - other.y;
      const gap = Math.hypot(dx, dy);
      if (gap >= enemy.radius + other.radius || gap < 0.1) continue;
      move(this.metro, enemy, dx / gap * dt * 45, dy / gap * dt * 45, enemy.radius);
    }
  }

  private drawWarning(enemy: Enemy, time: number) {
    const alpha = 0.52 + Math.sin(time * 30) * 0.18;
    const color = 0xff405d;
    const tell = this.tell;
    if (enemy.kind === 'sniper' || (enemy.kind === 'warden' && enemy.attack === 1)) {
      tell.lineStyle(9, color, 0.16).lineBetween(enemy.x, enemy.y, enemy.laserEnd.x, enemy.laserEnd.y);
      tell.lineStyle(1, color, alpha + 0.15).lineBetween(enemy.x, enemy.y, enemy.laserEnd.x, enemy.laserEnd.y);
    } else if (enemy.kind === 'cyborg' || enemy.kind === 'brute' || (enemy.kind === 'warden' && enemy.attack === 2)) {
      const radius = enemy.kind === 'cyborg' ? 27 : 36;
      tell.fillStyle(color, 0.12).fillCircle(enemy.x, enemy.y, radius);
      tell.lineStyle(1, color, alpha).strokeCircle(enemy.x, enemy.y, radius);
    } else {
      const radius = enemy.kind === 'warden' ? 76 : 45;
      const spread = enemy.kind === 'warden' ? 0.73 : enemy.kind === 'guard' ? 0.3 : 0.13;
      const a = enemy.angle;
      const ax = enemy.x + Math.cos(a - spread) * radius;
      const ay = enemy.y + Math.sin(a - spread) * radius;
      const bx = enemy.x + Math.cos(a + spread) * radius;
      const by = enemy.y + Math.sin(a + spread) * radius;
      tell.fillStyle(color, 0.22).fillTriangle(enemy.x, enemy.y, ax, ay, bx, by);
      tell.lineStyle(1, color, alpha).strokeTriangle(enemy.x, enemy.y, ax, ay, bx, by);
    }
  }
}
