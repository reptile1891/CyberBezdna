import { capacity, interval, reach, reloadTime, type Variant } from './variants';
import { weaponFeel } from './weapon-feel';
import Phaser from 'phaser';
import { implants, weapons } from './catalog';
import type { EnemyId, ImplantId, WeaponId, WeaponPayload } from './catalog';
import { livingArms } from './data/rot-gear';
import { cyberProfile } from './cybernetics';
import type { Gang } from './data/slum-gear';
import { blocked, canSee } from './motion';
import { solid, TILE, Tile } from './world';
import type { Metro, Point } from './world';

export interface Gun { id: WeaponId; variant?: Variant; rounds: number; ready: number; reloadAt: number; heat: number }

export const isBeamWeapon = (id: WeaponId) => id === 'rail' || id === 'cutter' || id === 'disintegrator' || id === 'absolute';

export interface Target extends Point {
  id: number;
  hp: number;
  radius: number;
  slowUntil: number;
  weakenedUntil?: number;
  silencedUntil?: number;
  boostUntil?: number;
  gang?: Gang;
}

export type DamageSource = 'shot' | 'echo' | 'chain' | 'blast' | 'dash' | 'ability' | 'infection' | 'gravity' | 'plasma' | 'support' | 'melee' | 'rival' | 'machine' | 'magnetic' | 'beam' | 'biotic' | 'acid' | 'bone';
export type FieldPayload = Extract<WeaponPayload, 'gravity' | 'magnetic' | 'plasma' | 'acid' | 'horizon' | 'fracture' | 'chrono'>;

export interface ShotSpec {
  angle: number;
  speed: number;
  range: number;
  damage: number;
  tint: number;
  pierce?: number;
  bounce?: number;
  hostile?: boolean;
  large?: boolean;
  payload?: WeaponPayload;
  biotic?: boolean;
  weapon?: WeaponId;
  shooter?: EnemyId;
  ownerId?: number;
  module?: ImplantId;
  flight?: 'homing' | 'return' | 'zigzag';
  phase?: number;
  bend?: number;
  turnAt?: number;
  returning?: boolean;
  gang?: Gang;
  charged?: boolean;
  secondary?: 'echo' | 'support';
}

interface Projectile extends Point {
  readonly sprite: Phaser.GameObjects.Image;
  readonly hit: number[];
  left: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  bounce: number;
  tint: number;
  hostile: boolean;
  radius: number;
  payload?: WeaponPayload;
  biotic?: boolean;
  weapon?: WeaponId;
  shooter?: EnemyId;
  ownerId?: number;
  module?: ImplantId;
  flight?: 'homing' | 'return' | 'zigzag';
  phase?: number;
  bend?: number;
  turnAt?: number;
  returning?: boolean;
  gang?: Gang;
  charged?: boolean;
  secondary?: 'echo' | 'support';
}

export type ProjectileCheckpoint = Omit<Projectile, 'sprite'>;

interface ProjectileHandlers {
  discharge: (enemy: Target) => void;
  intercept: (point: Point, damage: number) => boolean;
  hit: (target: Target, amount: number, x: number, y: number, payload?: WeaponPayload, secondary?: ShotSpec['secondary'], rival?: boolean, biotic?: boolean, weapon?: WeaponId, module?: ImplantId) => void;
  hurt: (amount: number, payload?: WeaponPayload, shooter?: EnemyId, ownerId?: number) => void;
  cell: (x: number, y: number, damage: number) => boolean;
  lure: () => Point | undefined;
  impact: (x: number, y: number, tint: number, hostile: boolean, angle: number, weapon?: WeaponId) => void;
  field: (point: Point, payload: FieldPayload, hostile: boolean) => void;
}

export class Projectiles {
  private readonly free: Projectile[];
  private readonly flying = new Set<Projectile>();
  private secondaryCount = 0;
  private readonly trails: Phaser.GameObjects.Graphics;
  private painted = false;
  showTrails = true;

  constructor(scene: Phaser.Scene, private readonly handlers: ProjectileHandlers) {
    this.trails = scene.add.graphics().setDepth(9);
    this.free = Array.from({ length: 164 }, () => ({
      sprite: scene.add.image(0, 0, 'effects', 'slug').setVisible(false).setDepth(14),
      hit: [], x: 0, y: 0, left: 0, vx: 0, vy: 0, damage: 0, pierce: 0,
      bounce: 0, tint: 0, hostile: false, radius: 2
    }));
  }

  spawn(origin: Point, spec: ShotSpec) {
    if (spec.secondary && this.secondaryCount >= 24) return;
    const shot = this.free.pop();
    if (!shot) return;
    this.flying.add(shot);
    if (spec.secondary) this.secondaryCount++;
    shot.hit.length = 0;
    shot.x = origin.x;
    shot.y = origin.y;
    shot.left = spec.range;
    shot.vx = Math.cos(spec.angle) * spec.speed;
    shot.vy = Math.sin(spec.angle) * spec.speed;
    shot.damage = spec.damage;
    shot.pierce = spec.pierce ?? 0;
    shot.bounce = spec.bounce ?? 0;
    shot.tint = spec.tint;
    shot.charged = spec.charged;
    shot.hostile = spec.hostile ?? false;
    shot.radius = spec.large ? 4 : 2;
    shot.payload = spec.payload;
    shot.biotic = spec.biotic;
    shot.weapon = spec.weapon;
    shot.shooter = spec.shooter;
    shot.ownerId = spec.ownerId;
    shot.module = spec.module;
    shot.flight = spec.flight;
    shot.phase = spec.phase;
    shot.bend = spec.bend ?? (spec.flight === 'zigzag' ? -.53 : undefined);
    shot.turnAt = spec.turnAt ?? (spec.flight === 'zigzag' ? spec.range - 46 : undefined);
    shot.returning = spec.returning;
    shot.gang = spec.gang;
    shot.secondary = spec.secondary;
    const frame = spec.hostile ? 'hostile' : spec.flight === 'return' ? 'orb' : (shot.payload === 'plasma' || shot.payload === 'acid') ? 'hotbolt' : (shot.payload === 'gravity' || shot.payload === 'magnetic' || shot.payload === 'horizon') ? 'orb' :
      spec.large ? 'beam-dart' : 'slug';
    shot.sprite.setTexture('effects', frame).setDepth(spec.hostile ? 17 : 14)
      .setPosition(shot.x, shot.y).setRotation(spec.angle).setVisible(true)
      .setTint(spec.hostile && !shot.payload ? 0xffffff : spec.tint).setScale(spec.hostile && spec.large ? 1.25 : 1);
    return shot;
  }

  checkpoint(): ProjectileCheckpoint[] {
    return [...this.flying].map(({ sprite: _sprite, hit, ...values }) =>
      ({ ...values, hit: [...hit] }));
  }

  restore(projectiles: ProjectileCheckpoint[]) {
    for (const shot of projectiles) {
      this.spawn(shot, {
        angle: Math.atan2(shot.vy, shot.vx), speed: Math.hypot(shot.vx, shot.vy), range: shot.left,
        damage: shot.damage, pierce: shot.pierce, bounce: shot.bounce, tint: shot.tint,
        charged: shot.charged, hostile: shot.hostile, large: shot.radius === 4, payload: shot.payload, biotic: shot.biotic, weapon: shot.weapon, shooter: shot.shooter, ownerId: shot.ownerId, module: shot.module, secondary: shot.secondary,
        flight: shot.flight, phase: shot.phase, bend: shot.bend, turnAt: shot.turnAt, returning: shot.returning, gang: shot.gang
      })?.hit.push(...shot.hit);
    }
  }

  private remove(shot: Projectile, resolvePayload = true, wall = false) {
    if (!this.flying.delete(shot)) return;
    if (shot.secondary) this.secondaryCount--;
    shot.left = 0;
    shot.sprite.setVisible(false);
    if (resolvePayload) {
      const payload = shot.payload;
      if (payload === 'gravity' || payload === 'magnetic' || payload === 'plasma' || payload === 'acid' || payload === 'horizon' || payload === 'fracture' || payload === 'chrono') {
        this.handlers.field(shot, payload, shot.hostile);
      } else if (payload === 'hydra' && !shot.secondary) {
        const angle = Math.atan2(shot.vy, shot.vx);
        for (const sign of [-1, 1]) {
          const splinter = this.spawn(shot, { angle: angle + sign * (wall ? 2.12 : .61), speed: 476, range: 128,
            damage: Math.ceil(shot.damage * .55), tint: 0xbbbbff, biotic: true, secondary: 'echo' });
          if (splinter) splinter.hit.push(...shot.hit);
        }
      }
    }
    this.free.push(shot);
  }

  private steer(shot: Projectile, metro: Metro, player: Point, targets: readonly Target[], dt: number) {
    if (!shot.flight) return;
    if (shot.flight === 'return' && !shot.returning && shot.left <= 120) this.beginReturn(shot);
    const angle = Math.atan2(shot.vy, shot.vx);
    if (shot.flight === 'zigzag' && shot.turnAt !== undefined && shot.left <= shot.turnAt) {
      this.turn(shot, angle + (shot.bend ?? -.53));
      shot.bend = (shot.bend ?? -.53) < 0 ? 1.06 : -1.06;
      shot.turnAt -= 53;
      return;
    }
    let goal: Point | undefined = shot.returning ? player : undefined;
    if (shot.flight === 'homing') {
      let range = 155;
      for (const candidate of targets) {
        if (candidate.hp <= 0 || shot.hit.includes(candidate.id)) continue;
        const dx = candidate.x - shot.x;
        const dy = candidate.y - shot.y;
        const gap = Math.hypot(dx, dy);
        if (gap >= range || Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angle)) > 1.03 ||
            !canSee(metro, shot, candidate)) continue;
        goal = candidate;
        range = gap;
      }
    }
    if (!goal) return;
    const goalAngle = Math.atan2(goal.y - shot.y, goal.x - shot.x);
    const turn = Phaser.Math.Angle.Wrap(goalAngle - angle);
    const next = shot.returning ? goalAngle : angle + Phaser.Math.Clamp(turn, -dt * 8, dt * 8);
    const speed = Math.hypot(shot.vx, shot.vy);
    shot.vx = Math.cos(next) * speed;
    shot.vy = Math.sin(next) * speed;
    shot.sprite.setRotation(next);
  }

  private turn(shot: Projectile, angle: number, scale = 1) {
    const speed = Math.hypot(shot.vx, shot.vy) * scale;
    shot.vx = Math.cos(angle) * speed;
    shot.vy = Math.sin(angle) * speed;
    shot.sprite.setRotation(angle);
  }

  private phaseThrough(metro: Metro, x: number, y: number) {
    let cover = false;
    for (const ox of [-1, 1]) for (const oy of [-1, 1]) {
      const tile = metro.tiles[Math.floor((y + oy) / TILE)]?.[Math.floor((x + ox) / TILE)] ?? Tile.Void;
      if (tile === Tile.Block) cover = true;
      else if (solid(tile)) return false;
    }
    return cover;
  }

  slowNear(point: Point, radius = 91) {
    for (const shot of this.flying) {
      if (shot.hostile && Math.hypot(shot.x - point.x, shot.y - point.y) < radius) {
        const speed = Math.hypot(shot.vx, shot.vy);
        if (speed > 76) this.turn(shot, Math.atan2(shot.vy, shot.vx), Math.max(.56, 76 / speed));
      }
    }
  }

  reflectNear(point: Point, radius: number) {
    const near = [...this.flying].filter(shot => shot.hostile && Math.hypot(shot.x - point.x, shot.y - point.y) < radius)
      .sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y));
    for (const shot of near.slice(0, 4)) {
      if (!shot.secondary && this.secondaryCount >= 24) break;
      this.turn(shot, Math.atan2(shot.y - point.y, shot.x - point.x), 1.3);
      shot.hostile = false;
      shot.gang = undefined;
      shot.weapon = undefined;
      // Reflections use the secondary hit path, regardless of the initial side of the shot.
      this.secondaryCount += Number(!shot.secondary);
      shot.secondary = 'echo';
      shot.payload = undefined;
      shot.tint = 0xaaefff;
      shot.left = Math.min(205, shot.left);
      shot.hit.length = 0;
      shot.sprite.setTexture('effects', shot.radius === 4 ? 'beam-dart' : 'slug')
        .setTint(shot.tint).setScale(1).setDepth(14);
    }
  }

  private beginReturn(shot: Projectile, turnaround?: number) {
    shot.returning = true;
    shot.left = Math.max(260, shot.left);
    shot.hit.length = 0;
    if (turnaround !== undefined) shot.hit.push(turnaround);
    shot.pierce = Math.max(2, shot.pierce);
  }

  private drawTrail(shot: Projectile, x: number, y: number) {
    if (!shot.weapon || shot.hostile || shot.secondary) return false;
    const feel = weaponFeel[shot.weapon];
    const dx = shot.x - x;
    const dy = shot.y - y;
    const length = Math.hypot(dx, dy);
    if (length < 1 || feel.tracer === 'none') return false;
    const ratio = Math.min(1, feel.reach / length);
    const sx = shot.x - dx * ratio;
    const sy = shot.y - dy * ratio;
    const width = feel.tracer === 'pulse' ? 2 : feel.tracer === 'ember' || feel.tracer === 'orbit' ? 3 : 1;
    this.trails.lineStyle(width, shot.tint, .48).lineBetween(sx, sy, shot.x, shot.y);
    if (feel.tracer === 'spore' || feel.tracer === 'ember' || feel.tracer === 'orbit' || feel.tracer === 'disk') {
      const shift = feel.tracer === 'disk' ? (shot.returning ? 3 : -3) : 1.8;
      this.trails.fillStyle(shot.tint, .55).fillRect(Math.round(sx - dy / length * shift), Math.round(sy + dx / length * shift), width, width);
    }
    return true;
  }

  update(metro: Metro, player: Point, targets: readonly Target[], dt: number, distort?: (point: Point) => { drag: number; turn: number }) {
    const lure = this.handlers.lure();
    if (this.painted) this.trails.clear();
    let trailCount = 0;
    nextShot: for (const shot of this.flying) {
      const px = shot.x - player.x, py = shot.y - player.y;
      const playerGap = px * px + py * py;
      if (playerGap > 250000) { this.remove(shot, false); continue; }
      this.steer(shot, metro, player, targets, dt);
      if (shot.returning && playerGap < 121) { this.remove(shot, false); continue; }
      let trailX = shot.x, trailY = shot.y;
      const zone = distort?.(shot);
      if (zone?.turn) this.turn(shot, Math.atan2(shot.vy, shot.vx) + zone.turn * dt);
      const speed = Math.hypot(shot.vx, shot.vy);
      const stepDuration = dt * (zone?.drag ?? 1);
      const travel = Math.min(shot.left, speed * stepDuration);
      const steps = Math.max(1, Math.ceil(travel / 5));
      let stepTime = stepDuration / steps;
      if (travel === shot.left) stepTime = travel / (steps * speed);
      travelSteps: for (let step = 0; step < steps && shot.left > 0; step++) {
        const nextX = shot.x + shot.vx * stepTime;
        const nextY = shot.y + shot.vy * stepTime;
        if (this.handlers.cell(nextX, nextY, shot.damage)) {
          shot.x = nextX;
          shot.y = nextY;
          this.remove(shot);
          break;
        }
        const terrain = blocked(metro, nextX, nextY, 1);
        const phase = terrain && (shot.phase ?? 0) > 0 && this.phaseThrough(metro, nextX, nextY);
        if (phase) shot.phase = Math.max(0, shot.phase! - speed * stepTime);
        if (terrain && !phase) {
          this.handlers.impact(shot.x, shot.y, shot.tint, shot.hostile, Math.atan2(-shot.vy, -shot.vx), shot.weapon);
          trailX = shot.x;
          trailY = shot.y;
          if (shot.bounce <= 0) {
            if (shot.flight === 'return' && !shot.returning) this.beginReturn(shot);
            else this.remove(shot, true, true);
            break;
          }
          const wallX = blocked(metro, nextX, shot.y, 1);
          const wallY = blocked(metro, shot.x, nextY, 1);
          if (wallX || !wallY) shot.vx *= -1;
          if (wallY || !wallX) shot.vy *= -1;
          shot.bounce--;
          if (shot.flight === 'zigzag') shot.bend = -(shot.bend ?? -.53);
          shot.sprite.setRotation(Math.atan2(shot.vy, shot.vx));
          continue;
        }
        shot.x = nextX;
        shot.y = nextY;
        if (shot.hostile) {
          if (this.handlers.intercept(shot, shot.damage)) {
            this.remove(shot, false);
            continue nextShot;
          }
          if (lure && Math.hypot(shot.x - lure.x, shot.y - lure.y) < 11) {
            this.remove(shot, false);
            break;
          }
          const dx = shot.x - player.x, dy = shot.y - player.y;
          const radius = 7 + shot.radius;
          if (dx * dx + dy * dy <= radius * radius) {
            const { damage, payload, shooter, ownerId } = shot;
            // The impact has already happened, so damage-triggered reflection cannot redirect this shot.
            this.remove(shot);
            this.handlers.hurt(damage, payload, shooter, ownerId);
            continue nextShot;
          }
          if (!shot.gang) continue;
        }
        for (const target of targets) {
          if (target.hp <= 0 || (shot.hostile && (!target.gang || target.gang === shot.gang))) continue;
          const dx = shot.x - target.x, dy = shot.y - target.y;
          const radius = target.radius + shot.radius;
          if (dx * dx + dy * dy > radius * radius || shot.hit.includes(target.id)) continue;
          if (shot.charged) {
            shot.charged = false;
            this.handlers.discharge(target);
          }
          this.handlers.hit(target, shot.damage, -shot.vx, -shot.vy, shot.payload, shot.secondary, shot.hostile, shot.biotic, shot.weapon, shot.module);
          shot.hit.push(target.id);
          if ((shot.payload === 'recursive' || shot.weapon === 'lullaby') && !shot.secondary) {
            const next = targets.find(other => other.hp > 0 && !shot.hit.includes(other.id) &&
              Math.hypot(other.x - shot.x, other.y - shot.y) < 164 && canSee(metro, shot, other));
            if (next) {
              const angle = Math.atan2(next.y - shot.y, next.x - shot.x);
              this.spawn(shot, { angle, speed: 467, range: 170, damage: Math.ceil(shot.damage * .62),
                tint: 0xe7a1ff, flight: 'homing', secondary: 'echo' })?.hit.push(...shot.hit);
            }
          }
          if (shot.pierce > 0) shot.pierce--;
          else if (shot.flight === 'return' && !shot.returning) {
            this.beginReturn(shot, target.id);
            break travelSteps;
          }
          else this.remove(shot);
          break;
        }
      }
      if (shot.left <= travel) this.remove(shot);
      else {
        shot.left -= travel;
        shot.sprite.setPosition(shot.x, shot.y);
        if (this.showTrails && trailCount < 18 && this.drawTrail(shot, trailX, trailY)) trailCount++;
      }
    }
    this.painted = trailCount > 0;
  }

  clearHostile() {
    for (const shot of this.flying) {
      if (shot.hostile) this.remove(shot, false);
    }
  }

  get hasHostile() {
    for (const shot of this.flying) if (shot.hostile) return true;
    return false;
  }

  get count() {
    return this.flying.size;
  }
}

interface CombatEvents {
  shot: { origin: Point; spec: ShotSpec; serial: number; gun: WeaponId };
  hit: { target: Target; source: DamageSource };
  kill: { target: Target; source: DamageSource; infected?: boolean };
  dash: { from: Point; to: Point };
  damage: { amount: number };
  reload: { gun: Gun };
}

type ReactiveCharge = { chainAt: number; hitUntil: number; reloadAt: number; regen: number };
const freshCharge = (): ReactiveCharge => ({ chainAt: 0, hitUntil: 0, reloadAt: 0, regen: 0 });

type DelayedShot = { at: number; origin: Point; spec: ShotSpec };

interface Drone { module?: ImplantId; slot: number; next: number; shots: number; damage: number }

export interface CombatCheckpoint {
  implants: ImplantId[];
  charge?: ReactiveCharge;
  serial: number;
  rammed: number[];
  calibrated?: boolean;
  heat?: number;
  armor?: number;
  hitSerial?: number;
  salvage?: { reset: number; health: number; armor: number };
  fractureAt?: number;
  siphonAt?: number;
  regenAt?: number;
  scarAt?: number;
  mutedUntil?: number;
  counterAt?: number;
  echoCharged?: boolean;
  lastFire?: { origin: Point; spec: ShotSpec };
  paradoxOrigin?: Point;
  phaseCharged?: boolean;
  tempoHits?: number;
  refractAt?: number;
  digitalHits?: number;
  delayed?: DelayedShot[];
  lure?: Point & { until: number };
  drones?: Drone[];
}

export class Combat {
  private charge = freshCharge();
  private readonly installed = new Set<ImplantId>();
  private cyber = cyberProfile(this.installed);
  private calibrated = false;
  private temperature = 0;
  private plating = 0;
  private hitSerial = 0;
  private salvage = { reset: 0, health: 0, armor: 0 };
  private fractureAt = 0;
  private siphonAt = 0;
  private regenAt = 0;
  private scarAt = 0;
  private counterAt = 0;
  private mutedUntil = 0;
  private digitalHits = 0;
  private echoCharged = false;
  private lastFire?: CombatCheckpoint['lastFire'];
  private paradoxOrigin?: Point;
  private phaseCharged = false;
  private tempoHits = 0;
  private refractAt = 0;
  private readonly delayed: DelayedShot[] = [];
  private hologram?: Point & { until: number };
  private readonly drones: Drone[] = [];
  private readonly listeners: { [K in keyof CombatEvents]: Array<(event: CombatEvents[K]) => void> } = {
    shot: [], hit: [], kill: [], dash: [], damage: [], reload: []
  };
  private serial = 0;
  private time = 0;
  private readonly rammed = new Set<number>();

  constructor(private readonly hooks: {
    targets: () => readonly Target[];
    damage: (target: Target, amount: number, source: DamageSource, knock?: Point, weapon?: WeaponId, modules?: ImplantId[]) => void;
    heal: (amount: number, sources: ImplantId[], vampire?: boolean) => void;
    repair: (amount: number, source: ImplantId) => void;
    damaged: () => boolean;
    position: () => Point;
    blink: (direction: number) => void;
    slowShots: (origin: Point) => void;
    redirectShots: (origin: Point, radius: number) => void;
    infect: (target: Target) => void;
    gravity: (origin: Point) => void;
    field: (origin: Point, type: 'plasma' | 'magnetic' | 'acid') => void;
    trace: (origin: Point, angle: number, range: number) => Point & { wall: boolean };
    wallHit: (point: Point, outward: number) => void;
    beam: (start: Point, end: Point, color: number, heavy: boolean, damage: number, weapon: WeaponId) => void;
    corrode: (target: Target) => void;
    launch: (origin: Point, spec: ShotSpec) => void;
    arc: (from: Point, to: Point) => void;
    burst: (point: Point, radius: number, color: number, sound: 'explosion' | 'emp') => void;
    visible: (from: Point, to: Point) => boolean;
  }, private readonly interference = 0) {
    this.cyber = this.preview();
    this.on('shot', ({ origin, spec, serial, gun }) => {
      if (gun === 'paradoxGun') {
        if (this.paradoxOrigin) this.queueEcho(this.paradoxOrigin, spec, .28);
        this.paradoxOrigin = { ...origin };
      }
      this.lastFire = { origin: { ...origin }, spec: { ...spec } };
      if (this.techOnline && this.cyber.tier === 3 && this.has('limitBurn') && serial % 4 === 0 && this.time >= this.fractureAt) {
        this.fractureAt = this.time + .75;
        this.hooks.launch(origin, { ...spec, angle: spec.angle + .15, range: 176, damage: 15,
          tint: 0xff8a9e, payload: 'fracture', module: 'limitBurn', secondary: 'echo' });
      }
      if (gun === 'echoGun' || (this.techOnline && this.echoCharged)) {
        this.echoCharged = false;
        if (this.delayed.length < 4) {
          const payload = spec.payload === 'recursive' || spec.payload === 'hydra' ? undefined : spec.payload;
          this.delayed.push({ at: this.time + .24, origin: { ...origin }, spec: {
            ...spec, module: gun === 'echoGun' ? undefined : 'delayCartridge', payload, damage: Math.ceil(spec.damage * .72), secondary: 'echo', tint: 0xc3ebff
          } });
        }
      }
      if (!this.techOnline) return;
      if (this.has('tailcall') && serial % 3 === 0 && (gun === 'prism' || isBeamWeapon(gun))) {
        this.hooks.launch(origin, { angle: spec.angle - .24, speed: 424, range: 160, damage: 24,
          flight: 'homing', tint: 0xd5a7ff, module: 'tailcall', secondary: 'echo' });
      }
      if (this.cyber.tier && this.has('kilovolt') && serial % 4 === 0 &&
          (gun === 'forge' || gun === 'rail' || gun === 'overloader')) {
        this.hooks.launch(origin, { ...spec, angle: spec.angle - .13, range: 170, damage: 22,
          tint: 0x7ae9ff, payload: 'magnetic', module: 'kilovolt', secondary: 'echo' });
      }
      if (livingArms(gun) && this.cyber.tier && this.has('greenCircuit') && serial % 4 === 0) {
        this.hooks.launch(origin, { ...spec, angle: spec.angle - .08, range: 169, damage: 16,
          tint: 0xbaff64, payload: 'acid', module: 'greenCircuit', secondary: 'echo' });
      }
      if (gun === 'symbiont' && this.has('symbioticChamber') && serial % 3 === 0) {
        this.hooks.launch(origin, { ...spec, angle: spec.angle - .16, damage: Math.ceil(spec.damage * .65), module: 'symbioticChamber', secondary: 'echo' });
      }
      if (this.has('echo') && serial % 3 === 0) {
        this.hooks.launch(origin, { ...spec, angle: spec.angle + 0.18, payload: spec.payload === 'hydra' ? undefined : spec.payload, damage: Math.ceil(spec.damage * 0.7), module: 'echo', secondary: 'echo' });
      }
    });
    this.on('hit', ({ target, source }) => {
      const mods = this.cyber.modifiers;
      const direct = source === 'shot' || source === 'melee' || source === 'beam' || source === 'biotic' || source === 'bone';
      if (direct) this.charge.hitUntil = this.time + 5;
      const wasSlow = target.slowUntil > this.time;
      if (direct && this.techOnline && this.has('timeLoan') && ++this.tempoHits % (this.has('slowClock') ? 3 : 5) === 0) {
        target.slowUntil = Math.max(target.slowUntil, this.time + 1.65);
      }
      if (source === 'ability' && this.has('repeal')) target.slowUntil = Math.max(target.slowUntil, this.time + 1.7);
      if (this.techOnline && this.has('deadPort') && direct && ++this.digitalHits % 5 === 0) this.silence(target, 1.65);
      if ((source === 'gravity' || source === 'magnetic') && this.has('lensCoil')) target.slowUntil = Math.max(target.slowUntil, this.time + 1.8);
      const feeding = (source === 'biotic' || source === 'bone') && this.has('feeder') ? 2 : 0;
      const healing = Math.min(3, (direct || source === 'dash' ? mods.hitHealing : 0) + feeding);
      if (healing && this.time >= this.siphonAt) {
        this.siphonAt = this.time + 1.4;
        const sources: ImplantId[] = [];
        if ((direct || source === 'dash') && mods.hitHealing) sources.push('siphon');
        if (feeding) sources.push('feeder');
        this.hooks.heal(healing, sources, true);
      }
      if (source === 'chain' && this.has('coolant')) this.temperature = Math.max(0, this.temperature - 3);
      if (source === 'ability' && this.cyber.tier && this.has('glitch')) target.slowUntil = this.time + 3;
      if (source === 'support' && this.has('droneMagnet')) this.hooks.field(target, 'magnetic');
      if (source === 'magnetic' && this.has('induction')) target.slowUntil = Math.max(target.slowUntil, this.time + 1.5);
      if (direct && this.has('frost')) target.slowUntil = this.time + 1.7;
      if (direct && mods.nanites && ++this.hitSerial % 4 === 0) this.hooks.infect(target);
      const chain = (direct && this.techOnline ? mods.chain + Number(wasSlow && this.has('conductor')) : 0) + (source === 'dash' && this.has('arcBoots') ? 1 : 0) +
        ((source === 'melee' || source === 'bone') && this.has('ionFangs') ? 2 : 0) +
        (source === 'magnetic' && this.has('induction') ? 1 : 0);
      if (!chain || this.time < this.charge.chainAt) return;
      const targets = this.hooks.targets().filter(other => other !== target && other.hp > 0 &&
        Math.hypot(target.x - other.x, target.y - other.y) < 70 && this.hooks.visible(target, other))
        .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y));
      if (!targets.length) return;
      this.charge.chainAt = this.time + .30;
      const modules: ImplantId[] = [];
      if (direct && this.techOnline) {
        if (this.has('arc')) modules.push('arc');
        if (this.has('relayCoil')) modules.push('relayCoil');
        if (this.cyber.tier && this.has('stormLens')) modules.push('stormLens');
        if (wasSlow && this.has('conductor')) modules.push('conductor');
      }
      if (source === 'dash' && this.has('arcBoots')) modules.push('arcBoots');
      if ((source === 'melee' || source === 'bone') && this.has('ionFangs')) modules.push('ionFangs');
      if (source === 'magnetic' && this.has('induction')) modules.push('induction');
      for (const next of targets.slice(0, Math.min(3, chain))) {
        if (next.hp <= 0) continue;
        this.hooks.arc(target, next);
        this.hooks.damage(next, 10 + mods.chainDamage, 'chain', undefined, undefined, modules);
      }
    });
    this.on('kill', ({ target, source, infected }) => {
      if (source === 'machine' || source === 'rival') return;
      // A single salvo may kill several targets, including nested explosions.
      // Spend the same recovery budget before any secondary kills are emitted.
      if (this.time >= this.salvage.reset) {
        this.salvage = { reset: this.time + 1.5, health: 8, armor: 6 };
      }
      if (this.has('inertiaLoop') && target.slowUntil > this.time) this.salvageArmor(4, 'inertiaLoop');
      if ((target.silencedUntil ?? 0) > this.time && this.has('cacheArmor')) this.salvageArmor(5, 'cacheArmor');
      if (this.cyber.tier && this.has('paradox')) this.changeHeat(-8);
      if (infected && this.has('broodSkin')) this.deployDrones(1, 2, 'broodSkin');
      if ((source === 'acid' || source === 'infection') && this.has('mycoArmor')) this.salvageArmor(5, 'mycoArmor');
      if (source === 'bone' && this.has('boneLatch')) this.salvageArmor(6, 'boneLatch');
      if (source === 'plasma' && this.has('slagFall')) this.hooks.field(target, 'magnetic');
      if (this.has('forgePlate')) this.salvageArmor(4, 'forgePlate');
      const healing = Math.min(this.salvage.health, this.cyber.modifiers.killHealing +
        (infected && this.has('bloodMesh') ? 4 : 0) + (this.has('bloodPact') ? 7 : 0));
      if (healing) {
        this.salvage.health -= healing;
        const sources: ImplantId[] = [];
        if (this.has('bloodPact')) sources.push('bloodPact');
        if (this.has('harvest')) sources.push('harvest');
        if (this.cyber.tier && this.has('hematite')) sources.push('hematite');
        if (infected && this.has('bloodMesh')) sources.push('bloodMesh');
        this.hooks.heal(healing, sources, true);
      }
      if (this.has('rupture') && source !== 'blast') {
        this.hooks.burst(target, 42, 0xff67b3, 'explosion');
        this.area(target, 42, 26, 'blast');
      }
    });
    this.on('damage', ({ amount }) => {
      if (this.has('regenVein')) this.charge.regen = Math.min(8, this.charge.regen + Math.ceil(amount * .33));
      this.regenAt = this.time + 5;
      if (this.techOnline && this.has('refraction') && this.time >= this.refractAt) {
        this.refractAt = this.time + 3;
        this.hooks.redirectShots(this.hooks.position(), 70);
      }
      if (this.techOnline && this.has('counterProcess') && this.time >= this.counterAt) {
        this.counterAt = this.time + 3;
        const origin = this.hooks.position();
        this.hooks.burst(origin, 67, 0xb9aafa, 'emp');
        for (const target of this.hooks.targets()) {
          if (target.hp > 0 && Math.hypot(origin.x - target.x, origin.y - target.y) < 67 && this.hooks.visible(origin, target)) this.silence(target, 1.7);
        }
      }
      if (amount >= 16 && this.has('scarTissue') && this.time >= this.scarAt) {
        this.scarAt = this.time + 4;
        this.repairArmor(5, 'scarTissue');
      }
    });
    this.on('reload', () => {
      if (this.techOnline && this.has('tempoBrake')) this.hooks.slowShots(this.hooks.position());
      if (this.techOnline && this.has('delayCartridge')) this.echoCharged = true;
      if (this.has('shedMembrane') && this.temperature >= 24) {
        this.changeHeat(-20);
        this.hooks.field(this.hooks.position(), 'acid');
      }
      if (this.time > this.charge.hitUntil || this.time < this.charge.reloadAt) return;
      const bunker = this.has('bunker');
      const swarm = this.cyber.tier > 0 && this.has('weldSwarm');
      const seed = this.techOnline && this.has('gravSeed');
      if (bunker || swarm || seed) {
        this.charge.hitUntil = 0;
        this.charge.reloadAt = this.time + 2.5;
        if (bunker) this.repairArmor(3, 'bunker');
        if (swarm) this.deployDrones(1, 2, 'weldSwarm');
        if (seed) this.hooks.gravity(this.hooks.position());
      }
    });
    this.on('dash', ({ from, to }) => {
      const { dashDamage, dashRange } = this.cyber.modifiers;
      const impact = dashDamage + (this.has('arcBoots') ? 16 : 0);
      if (!impact) return;
      for (const target of this.hooks.targets()) {
        if (target.hp <= 0 || this.rammed.has(target.id) ||
            Math.hypot(to.x - target.x, to.y - target.y) > target.radius + 12 + dashRange || !this.hooks.visible(from, target)) continue;
        this.rammed.add(target.id);
        const modules = (['ram', 'edge', 'arcBoots', 'redSheath'] as const)
          .filter(id => this.has(id) && (id !== 'redSheath' || this.cyber.tier));
        this.hooks.damage(target, impact, 'dash', undefined, undefined, modules);
      }
    });
  }

  on<K extends keyof CombatEvents>(key: K, handler: (event: CombatEvents[K]) => void) {
    this.listeners[key].push(handler);
  }

  emit<K extends keyof CombatEvents>(key: K, event: CombatEvents[K]) {
    for (const handler of this.listeners[key]) handler(event);
  }

  get augments(): ReadonlySet<ImplantId> { return this.installed; }
  get profile() { return this.cyber; }
  get heat() { return this.temperature; }
  get armor() { return this.plating; }
  get droneCount() { return this.drones.length; }
  get techOnline() { return this.time >= this.mutedUntil; }
  get lure() { return this.hologram && this.hologram.until > this.time ? this.hologram : undefined; }

  enterSector() {
    this.hologram = undefined;
    this.lastFire = this.paradoxOrigin = undefined;
  }

  private queueEcho(origin: Point, spec: ShotSpec, delay: number) {
    if (this.delayed.length >= 4) return;
    this.delayed.push({ at: this.time + delay, origin: { ...origin }, spec: {
      ...spec, payload: undefined, damage: Math.ceil(spec.damage * .62), secondary: 'echo', tint: 0xe9ccff
    } });
  }

  annihilate(first: Target) {
    let source = first;
    const visited = new Set([source]);
    for (let i = 0; i < 3; i++) {
      const current = source;
      const next = this.hooks.targets().find(target => !visited.has(target) && target.hp > 0 &&
        Math.hypot(target.x - current.x, target.y - current.y) <= 68 && this.hooks.visible(current, target));
      if (!next) break;
      visited.add(next);
      this.hooks.arc(current, next);
      this.hooks.burst(next, 21, 0xff819f, 'explosion');
      this.hooks.damage(next, 31 - i * 6, 'blast');
      source = next;
    }
  }

  damp(seconds: number) {
    if (this.has('quietKernel')) return false;
    const fresh = this.techOnline;
    this.mutedUntil = Math.max(this.mutedUntil, this.time + seconds);
    return fresh;
  }

  silence(target: Target, duration = 2.3) {
    target.silencedUntil = Math.max(target.silencedUntil ?? 0, this.time + duration + (this.has('deadPort') ? .65 : 0));
  }

  onCapture() {
    if (!this.has('watchdog')) return false;
    this.repairArmor(8, 'watchdog');
    return true;
  }
  changeHeat(amount: number) { this.temperature = Phaser.Math.Clamp(this.temperature + amount, 0, 100); }
  absorb(amount: number) {
    const blocked = Math.min(amount, this.plating);
    this.plating -= blocked;
    return amount - blocked;
  }
  private salvageArmor(amount: number, source: ImplantId) {
    const restored = Math.min(amount, this.salvage.armor);
    if (!restored) return;
    this.salvage.armor -= restored;
    this.repairArmor(restored, source);
  }

  private repairArmor(amount: number, source: ImplantId) {
    const before = this.plating;
    this.plating = Math.min(16 + (this.has('bunker') ? 8 : 0), this.plating + amount);
    this.hooks.repair(this.plating - before, source);
  }
  get isCalibrated() { return this.calibrated; }
  has(id: ImplantId) { return this.installed.has(id); }
  setTime(time: number) { this.time = time; }

  add(id: ImplantId) {
    if (id === 'choirMind' && !this.has(id)) {
      for (const drone of this.drones) drone.damage += 9;
    }
    this.installed.add(id);
    this.cyber = this.preview();
  }

  calibrate() {
    this.calibrated = true;
    this.cyber = this.preview();
  }

  preview(id?: ImplantId, calibrate = false) {
    return cyberProfile(id ? [...this.installed, id] : this.installed, this.calibrated || calibrate, this.interference, this.drones.length);
  }

  healing(amount: number) {
    return amount > 0 ? Math.max(1, Math.floor(amount * this.cyber.healingFactor)) : 0;
  }

  startDash(origin: Point, angle: number) {
    this.rammed.clear();
    if (this.techOnline) {
      const lattice = this.has('phaseLattice');
      const double = this.has('doubleExposure');
      if (this.has('mirrorGhost') || lattice && this.has('skipFrame')) {
        this.hologram = { ...origin, until: this.time + (double ? 2.5 : 1.5) };
        if (double) this.hooks.slowShots(origin);
      }
      if (this.has('slipAnchor')) this.hooks.gravity(origin);
      if (this.has('blinkCapacitor')) this.phaseCharged = true;
      if (this.has('afterimage') && this.lastFire) this.queueEcho(this.lastFire.origin, { ...this.lastFire.spec, module: 'afterimage' }, .14);
      if (this.has('slowClock')) this.hooks.slowShots(origin);
      if (this.has('skipFrame') || lattice) this.hooks.blink(angle);
    }
    if (this.has('rootStep')) this.hooks.field(origin, 'acid');
    if (this.has('heatValve')) {
      if (this.temperature >= 18) this.hooks.field(origin, 'plasma');
      this.changeHeat(-18);
    }
    if (this.has('magneticBoot')) {
      const target = this.hooks.targets().filter(other => other.hp > 0 && this.hooks.visible(origin, other))
        .map(other => ({ other, range: Math.hypot(origin.x - other.x, origin.y - other.y) }))
        .filter(({ range }) => range < 84).sort((a, b) => a.range - b.range)[0];
      if (target) this.hooks.field(origin, 'magnetic');
    }
    if (this.has('orbitStep')) this.hooks.gravity(origin);
    if (this.cyber.modifiers.dashShot) this.hooks.launch(origin, {
      angle, speed: 500, range: 235, damage: 24, tint: 0xc4a4ff, bounce: 1, module: 'mirrorStep', secondary: 'support'
    });
  }

  dronePosition(slot: number, player: Point) {
    if (!this.drones.some(drone => drone.slot === slot)) return;
    const orbit = this.time * 2.4 + slot * Math.PI;
    return { x: player.x + Math.cos(orbit) * 19, y: player.y + Math.sin(orbit) * 19 };
  }

  tickSupport(player: Point, dt: number) {
    for (let i = this.delayed.length - 1; i >= 0; i--) {
      const shot = this.delayed[i];
      if (shot.at > this.time) continue;
      this.delayed.splice(i, 1);
      if (Math.hypot(shot.origin.x - player.x, shot.origin.y - player.y) < 180) this.hooks.launch(shot.origin, shot.spec);
    }
    this.temperature = Math.max(0, this.temperature - (11 + this.cyber.modifiers.cooling) * dt);
    if (this.charge.regen > 0 && this.has('regenVein') && this.time >= Math.max(5, this.regenAt) && this.hooks.damaged()) {
      this.regenAt = this.time + 1;
      const amount = Math.min(2, this.charge.regen);
      this.charge.regen -= amount;
      this.hooks.heal(amount, ['regenVein']);
    }
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const drone = this.drones[i];
      if (drone.next > this.time) continue;
      const origin = this.dronePosition(drone.slot, player)!;
      const target = this.hooks.targets().find(enemy => enemy.hp > 0 &&
        Math.hypot(enemy.x - origin.x, enemy.y - origin.y) <= 165 && this.hooks.visible(origin, enemy));
      if (target) {
        const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
        this.hooks.launch(origin, { angle, speed: 520, range: 198, damage: drone.damage, tint: 0x79ffdb, module: drone.module, secondary: 'support', payload: this.has('coilShot') ? 'infection' : undefined });
      }
      drone.next += 0.68;
      if (--drone.shots === 0) {
        this.drones.splice(i, 1);
        if (this.has('choirMind')) this.cyber = this.preview();
      }
    }
  }

  checkpoint(): CombatCheckpoint {
    return {
      implants: [...this.installed], charge: { ...this.charge }, serial: this.serial, rammed: [...this.rammed],
      calibrated: this.calibrated, heat: this.temperature, armor: this.plating, hitSerial: this.hitSerial,
      salvage: { ...this.salvage }, fractureAt: this.fractureAt,
      siphonAt: this.siphonAt, regenAt: this.regenAt, scarAt: this.scarAt, drones: this.drones.map(drone => ({ ...drone })),
      mutedUntil: this.mutedUntil, counterAt: this.counterAt, digitalHits: this.digitalHits,
      echoCharged: this.echoCharged, delayed: this.delayed.map(shot => ({ at: shot.at, origin: { ...shot.origin }, spec: { ...shot.spec } })),
      lastFire: this.lastFire, paradoxOrigin: this.paradoxOrigin, phaseCharged: this.phaseCharged, tempoHits: this.tempoHits, refractAt: this.refractAt,
      lure: this.lure && { ...this.lure }
    };
  }

  restore(saved: CombatCheckpoint) {
    this.charge = saved.charge ? { ...saved.charge } : freshCharge();
    for (const implant of saved.implants) this.installed.add(implant);
    this.serial = saved.serial;
    for (const enemyId of saved.rammed) this.rammed.add(enemyId);
    this.calibrated = saved.calibrated ?? false;
    this.temperature = saved.heat ?? 0;
    this.plating = saved.armor ?? 0;
    this.hitSerial = saved.hitSerial ?? 0;
    if (saved.salvage) this.salvage = { ...saved.salvage };
    this.fractureAt = saved.fractureAt ?? 0;
    this.siphonAt = saved.siphonAt ?? 0;
    this.regenAt = saved.regenAt ?? 0;
    this.scarAt = saved.scarAt ?? 0;
    this.mutedUntil = saved.mutedUntil ?? 0;
    this.counterAt = saved.counterAt ?? 0;
    this.digitalHits = saved.digitalHits ?? 0;
    this.echoCharged = saved.echoCharged ?? false;
    this.delayed.push(...(saved.delayed ?? []));
    this.hologram = saved.lure;
    this.lastFire = saved.lastFire;
    this.paradoxOrigin = saved.paradoxOrigin;
    this.phaseCharged = saved.phaseCharged ?? false;
    this.tempoHits = saved.tempoHits ?? 0;
    this.refractAt = saved.refractAt ?? 0;
    this.drones.push(...(saved.drones ?? []).map(drone => ({ ...drone })));
    this.cyber = this.preview();
  }

  get speed() { return this.has('surge') ? 134 : 114; }
  get abilityCooldown() {
    const base = this.has('reactor') ? 5.2 : this.has('overdrive') ? 6.1 : 8;
    const heatAfterActivation = Math.min(100, this.temperature + this.cyber.heatGain);
    return base * this.cyber.abilityFactor * (1 + heatAfterActivation / 330);
  }
  get dashCooldown() { return (this.has('phase') ? 0.7 : 1.3) * this.cyber.dashFactor; }

  magazine(id: WeaponId, variant?: Variant) {
    return capacity(id, this.has('chamber'), variant);
  }

  makeGun(id: WeaponId, variant?: Variant): Gun {
    return { id, variant, rounds: this.magazine(id, variant), ready: 0, reloadAt: 0, heat: 0 };
  }

  reload(gun: Gun) {
    if (gun.reloadAt || gun.rounds >= this.magazine(gun.id, gun.variant)) return false;
    gun.reloadAt = this.time + this.reloadDuration(gun.id, gun.variant);
    return true;
  }

  reloadDuration(id: WeaponId, variant?: Variant) {
    return reloadTime(id, this.has('loader'), variant);
  }

  tickGun(gun: Gun, dt: number) {
    gun.heat = Math.max(0, gun.heat - dt * (gun.id === 'cyclone' ? .61 : 1.8));
    if (!gun.reloadAt || gun.reloadAt > this.time) return;
    gun.reloadAt = 0;
    gun.rounds = this.magazine(gun.id, gun.variant);
    this.emit('reload', { gun });
  }

  fire(gun: Gun, origin: Point, angle: number, blood = false, ordinal = 1) {
    if (gun.rounds <= 0 || gun.reloadAt || gun.ready > this.time) return false;
    const def = weapons[gun.id];
    const melee = gun.id === 'mono' || gun.id === 'bone';
    const beam = isBeamWeapon(gun.id);
    if (!blood) gun.rounds--;
    if (gun.variant === 'vent') this.changeHeat(-2);
    gun.ready = this.time + interval(gun.id, gun.variant) * (gun.id === 'cyclone' ? 1 - gun.heat * .66 : 1);
    gun.heat = Math.min(1, gun.heat + (gun.id === 'cyclone' ? .22 : .24));
    const spec: ShotSpec = {
      angle, speed: def.speed, damage: this.has('cascade') ? Math.ceil(def.damage * 1.25) : def.damage,
      range: reach(gun.id, gun.variant), tint: def.tint, weapon: gun.id,
      bounce: def.bounce + Number(this.has('mirror')) + Number(gun.variant === 'rebound'),
      pierce: def.pierce + Number(this.has('needle')) + Number(gun.variant === 'sabot'),
      flight: 'flight' in def ? def.flight : undefined,
      phase: 'phase' in def ? def.phase : undefined,
      large: gun.id === 'forge' || gun.id === 'magnetar' || gun.id === 'overloader' || gun.id === 'rift' || gun.id === 'pulse' || gun.id === 'prism' || gun.id === 'collapse' || gun.id === 'thermite',
      payload: 'payload' in def ? def.payload : undefined, biotic: livingArms(gun.id)
    };
    if (gun.id === 'verdict' && (blood ? ordinal % this.magazine(gun.id, gun.variant) === 0 : !gun.rounds)) {
      spec.damage *= 3;
      spec.pierce = (spec.pierce ?? 0) + 2;
      spec.large = true;
    }
    if (gun.id === 'lullaby' && ordinal % 3 === 0) spec.payload = 'silence';
    if (gun.id === 'fault') {
      // Only invert an unobstructed shot. Leave room for the projectile behind the target.
      const end = this.hooks.trace(origin, angle, def.range);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = Math.hypot(end.x - origin.x, end.y - origin.y);
      let nearest = Infinity, depth = 0;
      for (const target of this.hooks.targets()) {
        const x = target.x - origin.x, y = target.y - origin.y;
        const along = x * dx + y * dy;
        if (target.hp <= 0 || along <= 0 || along >= nearest || Math.abs(x * dy - y * dx) > target.radius ||
            !this.hooks.visible(origin, target)) continue;
        nearest = along;
        depth = along + target.radius + 7;
      }
      if (depth && depth + 5 < reach) {
        const behind = { x: origin.x + depth * dx, y: origin.y + depth * dy };
        this.hooks.arc(origin, behind);
        origin = behind;
        spec.angle = angle += Math.PI;
      }
    }
    if (!beam && !melee && this.techOnline && this.phaseCharged) {
      this.phaseCharged = false;
      spec.phase = Math.max(spec.phase ?? 0, 27);
    }
    if (gun.id === 'zeroPoint' && this.cyber.tier) {
      spec.pierce = (spec.pierce ?? 0) + this.cyber.tier;
      this.changeHeat(this.cyber.tier * 2.4);
      if (this.cyber.tier === 3) spec.payload = 'horizon';
    }
    if (this.techOnline && this.has('phaseSights') && (this.serial + 1) % 3 === 0) spec.phase = Math.max(spec.phase ?? 0, 26);
    if (gun.id === 'protocol' && this.techOnline) {
      if (this.cyber.tier) { spec.phase = Math.max(spec.phase ?? 0, 28); spec.tint = 0xdeaeff; }
      else if (this.cyber.modifiers.fieldPull || this.cyber.modifiers.fields || this.has('gravSeed')) spec.payload = 'magnetic';
      else if (this.cyber.modifiers.chain || this.has('deadPort')) spec.payload = 'silence';
    }
    if (gun.id === 'symbiont') {
      const count = [...this.installed].filter(id => implants[id].family === 'Бионика').length;
      spec.damage += Math.min(20, count * 4);
      if (count >= 3) spec.payload = 'infection';
    }
    if (gun.id === 'overloader') {
      const tier = this.cyber.tier;
      spec.damage += tier * 4;
      this.changeHeat(tier * 2.7);
      if (this.has('boilerHeart') && this.temperature >= 40) {
        spec.pierce = (spec.pierce ?? 0) + 1;
        this.changeHeat(-12);
      }
      if (tier === 3) this.hooks.launch(origin, { ...spec, angle: angle + .24, damage: Math.floor(spec.damage * .32), secondary: 'echo' });
    }
    if (beam) {
      const heavy = gun.id !== 'cutter';
      if (!heavy) this.changeHeat(2.4);
      const end = this.hooks.trace(origin, angle, spec.range);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = Math.hypot(end.x - origin.x, end.y - origin.y);
      const pierced = (spec.pierce ?? 0) + (heavy ? 0 : this.has('lanceCoil') ? 2 : 0);
      const seen = this.hooks.targets().filter(target => target.hp > 0).map(target => {
        const x = target.x - origin.x, y = target.y - origin.y;
        return { target, along: x * dx + y * dy, across: Math.abs(x * dy - y * dx) };
      }).filter(({ target, along, across }) => along >= 0 && along <= reach + target.radius * .3 && across <= target.radius + 3 &&
        this.hooks.visible(origin, target)).sort((a, b) => a.along - b.along);
      const hit = seen.slice(0, pierced + 1);
      if (!heavy && hit.length && this.has('quench')) this.changeHeat(-4);
      const last = hit[hit.length - 1];
      const tip = last && hit.length === pierced + 1 && last.along < reach && !heavy ? last.target : end;
      if (tip === end && end.wall) this.hooks.wallHit(end, angle + Math.PI);
      this.hooks.beam(origin, tip, def.tint, heavy, spec.damage, gun.id);
      for (const { target } of hit) {
        const sharpened = gun.id === 'absolute' && (target.weakenedUntil ?? 0) > this.time;
        if (gun.id === 'disintegrator' || gun.id === 'absolute') target.weakenedUntil = Math.max(target.weakenedUntil ?? 0, this.time + 2.4);
        this.hooks.damage(target, sharpened ? Math.ceil(spec.damage * 1.36) : spec.damage, gun.id === 'rail' ? 'shot' : 'beam', { x: -dx, y: -dy }, gun.id);
      }
      if (gun.id === 'rail' && hit.length) {
        const from = hit[0].target;
        const extended = this.has('lanceCoil');
        const neighbor = this.hooks.targets().filter(other => other !== from && other.hp > 0 &&
          Math.hypot(from.x - other.x, from.y - other.y) < (extended ? 104 : 61) && this.hooks.visible(from, other));
        for (const other of neighbor.slice(0, extended ? 2 : 1)) {
          this.hooks.arc(from, other);
          this.hooks.damage(other, 16, 'chain');
        }
      }
    }
    if (melee) {
      const covered = this.hooks.targets().filter(target => target.hp > 0 && this.hooks.visible(origin, target) &&
        Math.hypot(target.x - origin.x, target.y - origin.y) <= def.range + target.radius &&
        Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(target.y - origin.y, target.x - origin.x) - angle)) <= (gun.id === 'bone' ? .79 : .94));
      if (!covered.length) {
        const end = this.hooks.trace(origin, angle, def.range);
        if (end.wall) this.hooks.wallHit(end, angle + Math.PI);
      }
      covered.sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y));
      for (const target of covered.slice(0, (spec.pierce ?? 0) + 1)) {
        if (gun.id === 'bone') {
          target.weakenedUntil = Math.max(target.weakenedUntil ?? 0, this.time + 1.8);
          this.hooks.damage(target, spec.damage, 'bone', { x: origin.x - target.x, y: origin.y - target.y }, gun.id);
        } else {
          if (this.has('wire')) this.hooks.infect(target);
          this.hooks.damage(target, spec.damage, 'melee', undefined, gun.id);
        }
      }
    }
    for (let i = 0; i < (melee || beam ? 0 : def.pellets); i++) {
      const offset = def.pellets > 1 ? i / (def.pellets - 1) - 0.5 : Math.random() - 0.5;
      const spread = def.spread + (gun.id === 'nerve' ? gun.heat * 0.22 : gun.id === 'cyclone' ? gun.heat * .17 : 0);
      const charged = gun.variant === 'capacitor' && i === Math.floor(def.pellets / 2);
      this.hooks.launch(origin, { ...spec, charged, tint: charged ? 0x66ffff : spec.tint, angle: angle + offset * spread });
    }
    this.emit('shot', { origin, spec, serial: ++this.serial, gun: gun.id });
    return true;
  }

  private area(origin: Point, radius: number, amount: number, source: DamageSource) {
    for (const target of this.hooks.targets()) {
      if (target.hp <= 0) continue;
      const distance = Math.hypot(origin.x - target.x, origin.y - target.y);
      if (distance > radius || !this.hooks.visible(origin, target)) continue;
      // The stock EMP retains its full reach. Only boosted pulses lose power at the fringe.
      const fringe = source === 'ability' && radius > 72 ? Math.max(0, distance / radius - .5) : 0;
      const damage = Math.round(amount * (1 - fringe));
      this.hooks.damage(target, damage, source, undefined, undefined, source === 'blast' ? ['rupture'] : undefined);
    }
  }

  get abilityRadius() { return this.has('reactor') ? 120 : this.has('overdrive') ? 105 : 72; }

  ability(origin: Point) {
    const cooldown = this.abilityCooldown;
    const mods = this.cyber.modifiers;
    const black = this.cyber.tier === 3 && this.has('blackCore');
    this.temperature = Math.min(100, this.temperature + this.cyber.heatGain + (black ? 25 : 0));
    if (this.cyber.tier && this.has('adrenalSac')) {
      if (this.hooks.targets().some(t => t.hp > 0 && Math.hypot(t.x - origin.x, t.y - origin.y) <= this.abilityRadius &&
          this.hooks.visible(origin, t))) this.hooks.heal(11, ['adrenalSac']);
      this.hooks.field(origin, 'acid');
    }
    const experimental = this.has('reactor');
    const boosted = this.has('overdrive');
    const radius = this.abilityRadius;
    this.hooks.burst(origin, radius, 0x00e5ff, 'emp');
    if (this.techOnline && (this.has('returnPacket') || this.has('repeal'))) this.hooks.redirectShots(origin, radius);
    this.area(origin, radius, (experimental ? 84 : boosted ? 58 : 36) + mods.abilityDamage + (black ? 34 : 0), 'ability');
    if (mods.fields || black) this.hooks.gravity(origin);
    if (this.cyber.tier && this.has('furnace')) {
      for (const target of this.hooks.targets()) {
        if (target.hp > 0 && Math.hypot(target.x - origin.x, target.y - origin.y) <= radius && this.hooks.visible(origin, target)) {
          this.hooks.corrode(target);
        }
      }
    }

    if (this.has('choirMind')) this.deployDrones(1, 3, 'choirMind');
    if (this.has('relayDrone')) this.deployDrones(1, 3, 'relayDrone');
    if (this.cyber.tier && this.has('swarm')) this.deployDrones(1, 3, 'swarm');
    return cooldown;
  }

  deployDrones(count: number, shots: number, module: ImplantId) {
    const mods = this.cyber.modifiers;
    for (let slot = 0; slot < 2 && count > 0; slot++) {
      if (this.drones.some(drone => drone.slot === slot)) continue;
      this.drones.push({ module, slot, next: this.time + 0.32, shots: shots + mods.droneShots, damage: 14 + mods.droneDamage });
      count--;
    }
    if (this.has('choirMind')) this.cyber = this.preview();
  }
}
