import Phaser from 'phaser';
import { implants, weapons } from './catalog';
import type { ImplantId, WeaponId, WeaponPayload } from './catalog';
import { cyberProfile } from './cybernetics';
import { blocked } from './motion';
import type { Metro, Point } from './world';

export interface Gun { id: WeaponId; rounds: number; ready: number; reloadAt: number; heat: number }

export interface Target extends Point {
  id: number;
  hp: number;
  radius: number;
  slowUntil: number;
}

export type DamageSource = 'shot' | 'chain' | 'blast' | 'dash' | 'ability' | 'infection' | 'gravity' | 'plasma' | 'support';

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
  secondary?: 'echo' | 'support';
}

export type ProjectileCheckpoint = Omit<Projectile, 'sprite'>;

interface ProjectileHandlers {
  hit: (target: Target, amount: number, x: number, y: number, payload?: WeaponPayload, secondary?: ShotSpec['secondary']) => void;
  hurt: (amount: number) => void;
  impact: (x: number, y: number, tint: number) => void;
  field: (point: Point, payload: Exclude<WeaponPayload, 'infection'>) => void;
}

export class Projectiles {
  private readonly pool: Projectile[];

  constructor(scene: Phaser.Scene, private readonly handlers: ProjectileHandlers) {
    this.pool = Array.from({ length: 164 }, () => ({
      sprite: scene.add.image(0, 0, 'effects', 'slug').setVisible(false).setDepth(14),
      hit: [], x: 0, y: 0, left: 0, vx: 0, vy: 0, damage: 0, pierce: 0,
      bounce: 0, tint: 0, hostile: false, radius: 2
    }));
  }

  spawn(origin: Point, spec: ShotSpec) {
    if (spec.secondary) {
      let active = 0;
      for (const shot of this.pool) {
        if (shot.left > 0 && shot.secondary && ++active >= 24) return;
      }
    }
    const shot = this.pool.find(item => item.left <= 0);
    if (!shot) return;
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
    shot.hostile = spec.hostile ?? false;
    shot.radius = spec.large ? 4 : 2;
    shot.payload = spec.payload;
    shot.secondary = spec.secondary;
    const frame = spec.hostile ? 'hostile' : shot.payload === 'plasma' ? 'hotbolt' : shot.payload === 'gravity' ? 'orb' :
      spec.large ? 'beam-dart' : 'slug';
    shot.sprite.setTexture('effects', frame).setDepth(spec.hostile ? 17 : 14)
      .setPosition(shot.x, shot.y).setRotation(spec.angle).setVisible(true)
      .setTint(spec.hostile ? 0xffffff : spec.tint).setScale(spec.hostile && spec.large ? 1.25 : 1);
    return shot;
  }

  checkpoint(): ProjectileCheckpoint[] {
    return this.pool.filter(shot => shot.left > 0).map(({ sprite: _sprite, hit, ...values }) =>
      ({ ...values, hit: [...hit] }));
  }

  restore(projectiles: ProjectileCheckpoint[]) {
    for (const shot of projectiles) {
      this.spawn(shot, {
        angle: Math.atan2(shot.vy, shot.vx), speed: Math.hypot(shot.vx, shot.vy), range: shot.left,
        damage: shot.damage, pierce: shot.pierce, bounce: shot.bounce, tint: shot.tint,
        hostile: shot.hostile, large: shot.radius === 4, payload: shot.payload, secondary: shot.secondary
      })?.hit.push(...shot.hit);
    }
  }

  private remove(shot: Projectile, resolvePayload = true) {
    if (shot.left <= 0) return;
    shot.left = 0;
    shot.sprite.setVisible(false);
    if (resolvePayload && shot.payload && shot.payload !== 'infection') this.handlers.field(shot, shot.payload);
  }

  update(metro: Metro, player: Point, targets: readonly Target[], dt: number) {
    for (const shot of this.pool) {
      if (shot.left <= 0) continue;
      if (Math.hypot(shot.x - player.x, shot.y - player.y) > 500) { this.remove(shot, false); continue; }
      const travel = Math.min(shot.left, Math.hypot(shot.vx, shot.vy) * dt);
      const steps = Math.max(1, Math.ceil(travel / 5));
      let stepTime = dt / steps;
      if (travel === shot.left) stepTime = travel / (steps * Math.hypot(shot.vx, shot.vy));
      for (let step = 0; step < steps && shot.left > 0; step++) {
        const nextX = shot.x + shot.vx * stepTime;
        const nextY = shot.y + shot.vy * stepTime;
        if (blocked(metro, nextX, nextY, 1)) {
          this.handlers.impact(shot.x, shot.y, shot.tint);
          if (shot.bounce <= 0) { this.remove(shot); break; }
          const wallX = blocked(metro, nextX, shot.y, 1);
          const wallY = blocked(metro, shot.x, nextY, 1);
          if (wallX || !wallY) shot.vx *= -1;
          if (wallY || !wallX) shot.vy *= -1;
          shot.bounce--;
          shot.sprite.setRotation(Math.atan2(shot.vy, shot.vx));
          continue;
        }
        shot.x = nextX;
        shot.y = nextY;
        if (shot.hostile) {
          if (Math.hypot(shot.x - player.x, shot.y - player.y) <= 7 + shot.radius) {
            this.handlers.hurt(shot.damage);
            this.remove(shot);
          }
          continue;
        }
        for (const target of targets) {
          if (target.hp <= 0 || shot.hit.includes(target.id) ||
              Math.hypot(shot.x - target.x, shot.y - target.y) > target.radius + shot.radius) continue;
          this.handlers.hit(target, shot.damage, -shot.vx, -shot.vy, shot.payload, shot.secondary);
          shot.hit.push(target.id);
          if (shot.pierce <= 0) this.remove(shot);
          else shot.pierce--;
          break;
        }
      }
      if (shot.left <= travel) this.remove(shot);
      else {
        shot.left -= travel;
        shot.sprite.setPosition(shot.x, shot.y);
      }
    }
  }

  clearHostile() {
    for (const shot of this.pool) {
      if (shot.hostile && shot.left > 0) this.remove(shot, false);
    }
  }

  get count() {
    return this.pool.reduce((count, item) => count + Number(item.left > 0), 0);
  }
}

interface CombatEvents {
  shot: { origin: Point; spec: ShotSpec; serial: number };
  hit: { target: Target; source: DamageSource };
  kill: { target: Target; source: DamageSource };
  dash: { from: Point; to: Point };
  damage: { amount: number };
  reload: { gun: Gun };
}

interface Drone { slot: number; next: number; shots: number; damage: number }

export interface CombatCheckpoint {
  implants: ImplantId[];
  serial: number;
  rammed: number[];
  calibrated?: boolean;
  heat?: number;
  hitSerial?: number;
  siphonAt?: number;
  drones?: Drone[];
}

export class Combat {
  private readonly installed = new Set<ImplantId>();
  private cyber = cyberProfile(this.installed);
  private calibrated = false;
  private temperature = 0;
  private hitSerial = 0;
  private siphonAt = 0;
  private readonly drones: Drone[] = [];
  private readonly listeners: { [K in keyof CombatEvents]: Array<(event: CombatEvents[K]) => void> } = {
    shot: [], hit: [], kill: [], dash: [], damage: [], reload: []
  };
  private serial = 0;
  private time = 0;
  private readonly rammed = new Set<number>();

  constructor(private readonly hooks: {
    targets: () => readonly Target[];
    damage: (target: Target, amount: number, source: DamageSource) => void;
    heal: (amount: number) => void;
    infect: (target: Target) => void;
    gravity: (origin: Point) => void;
    launch: (origin: Point, spec: ShotSpec) => void;
    arc: (from: Point, to: Point) => void;
    burst: (point: Point, radius: number, color: number, sound: 'explosion' | 'emp') => void;
    visible: (from: Point, to: Point) => boolean;
  }) {
    this.on('shot', ({ origin, spec, serial }) => {
      if (this.has('echo') && serial % 3 === 0) {
        this.hooks.launch(origin, { ...spec, angle: spec.angle + 0.18, damage: Math.ceil(spec.damage * 0.7), secondary: 'echo' });
      }
    });
    this.on('hit', ({ target, source }) => {
      const mods = this.cyber.modifiers;
      if ((source === 'shot' || source === 'dash') && mods.hitHealing && this.time >= this.siphonAt) {
        this.siphonAt = this.time + 1;
        this.hooks.heal(mods.hitHealing);
      }
      if (source !== 'shot') return;
      if (this.has('frost')) target.slowUntil = this.time + 1.7;
      if (mods.nanites && ++this.hitSerial % 4 === 0) this.hooks.infect(target);
      if (!mods.chain) return;
      const targets = this.hooks.targets().filter(other => other !== target && other.hp > 0 &&
        Math.hypot(target.x - other.x, target.y - other.y) < 70 && this.hooks.visible(target, other));
      for (const next of targets.slice(0, Math.min(3, mods.chain))) {
        if (next.hp <= 0) continue;
        this.hooks.arc(target, next);
        this.hooks.damage(next, 10 + mods.chainDamage, 'chain');
      }
    });
    this.on('kill', ({ target, source }) => {
      const healing = this.cyber.modifiers.killHealing;
      if (healing) this.hooks.heal(healing);
      if (this.has('rupture') && source !== 'blast') {
        this.hooks.burst(target, 42, 0xff67b3, 'explosion');
        this.area(target, 42, 26, 'blast');
      }
    });
    this.on('dash', ({ from, to }) => {
      const { dashDamage, dashRange } = this.cyber.modifiers;
      if (!dashDamage) return;
      for (const target of this.hooks.targets()) {
        if (target.hp <= 0 || this.rammed.has(target.id) ||
            Math.hypot(to.x - target.x, to.y - target.y) > target.radius + 12 + dashRange || !this.hooks.visible(from, target)) continue;
        this.rammed.add(target.id);
        this.hooks.damage(target, dashDamage, 'dash');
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
  get isCalibrated() { return this.calibrated; }
  has(id: ImplantId) { return this.installed.has(id); }
  setTime(time: number) { this.time = time; }

  add(id: ImplantId) {
    this.installed.add(id);
    this.cyber = cyberProfile(this.installed, this.calibrated);
  }

  calibrate() {
    this.calibrated = true;
    this.cyber = cyberProfile(this.installed, true);
  }

  preview(id?: ImplantId, calibrate = false) {
    return cyberProfile(id ? [...this.installed, id] : this.installed, this.calibrated || calibrate);
  }

  healing(amount: number) {
    return amount > 0 ? Math.max(1, Math.floor(amount * this.cyber.healingFactor)) : 0;
  }

  startDash(origin: Point, angle: number) {
    this.rammed.clear();
    if (this.cyber.modifiers.dashShot) this.hooks.launch(origin, {
      angle, speed: 500, range: 235, damage: 24, tint: 0xc4a4ff, bounce: 1, secondary: 'support'
    });
  }

  dronePosition(slot: number, player: Point) {
    if (!this.drones.some(drone => drone.slot === slot)) return;
    const orbit = this.time * 2.4 + slot * Math.PI;
    return { x: player.x + Math.cos(orbit) * 19, y: player.y + Math.sin(orbit) * 19 };
  }

  tickSupport(player: Point, dt: number) {
    this.temperature = Math.max(0, this.temperature - (11 + this.cyber.modifiers.cooling) * dt);
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const drone = this.drones[i];
      if (drone.next > this.time) continue;
      const origin = this.dronePosition(drone.slot, player)!;
      const target = this.hooks.targets().find(enemy => enemy.hp > 0 &&
        Math.hypot(enemy.x - origin.x, enemy.y - origin.y) <= 165 && this.hooks.visible(origin, enemy));
      if (target) {
        const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
        this.hooks.launch(origin, { angle, speed: 520, range: 198, damage: drone.damage, tint: 0x79ffdb, secondary: 'support' });
      }
      drone.next += 0.68;
      if (--drone.shots === 0) this.drones.splice(i, 1);
    }
  }

  checkpoint(): CombatCheckpoint {
    return {
      implants: [...this.installed], serial: this.serial, rammed: [...this.rammed],
      calibrated: this.calibrated, heat: this.temperature, hitSerial: this.hitSerial,
      siphonAt: this.siphonAt, drones: this.drones.map(drone => ({ ...drone }))
    };
  }

  restore(saved: CombatCheckpoint) {
    for (const implant of saved.implants) this.installed.add(implant);
    this.serial = saved.serial;
    for (const enemyId of saved.rammed) this.rammed.add(enemyId);
    this.calibrated = saved.calibrated ?? false;
    this.temperature = saved.heat ?? 0;
    this.hitSerial = saved.hitSerial ?? 0;
    this.siphonAt = saved.siphonAt ?? 0;
    this.drones.push(...(saved.drones ?? []).map(drone => ({ ...drone })));
    this.cyber = cyberProfile(this.installed, this.calibrated);
  }

  get speed() { return this.has('surge') ? 134 : 114; }
  get abilityCooldown() {
    const base = this.has('reactor') ? 4 : this.has('overdrive') ? 5.5 : 8.5;
    const heatAfterActivation = Math.min(100, this.temperature + this.cyber.heatGain);
    return base * this.cyber.abilityFactor * (1 + heatAfterActivation / 250);
  }
  get dashCooldown() { return (this.has('phase') ? 0.7 : 1.3) * this.cyber.dashFactor; }

  magazine(id: WeaponId) {
    return Math.ceil(weapons[id].magazine * (this.has('chamber') ? 1.35 : 1));
  }

  makeGun(id: WeaponId): Gun {
    return { id, rounds: this.magazine(id), ready: 0, reloadAt: 0, heat: 0 };
  }

  reload(gun: Gun) {
    if (gun.reloadAt || gun.rounds >= this.magazine(gun.id)) return false;
    gun.reloadAt = this.time + this.reloadDuration(gun.id);
    return true;
  }

  reloadDuration(id: WeaponId) {
    return weapons[id].reload * (this.has('loader') ? 0.7 : 1);
  }

  tickGun(gun: Gun, dt: number) {
    gun.heat = Math.max(0, gun.heat - dt * 1.8);
    if (!gun.reloadAt || gun.reloadAt > this.time) return;
    gun.reloadAt = 0;
    gun.rounds = this.magazine(gun.id);
    this.emit('reload', { gun });
  }

  fire(gun: Gun, origin: Point, angle: number) {
    if (gun.rounds <= 0 || gun.reloadAt || gun.ready > this.time) return false;
    const def = weapons[gun.id];
    gun.rounds--;
    gun.ready = this.time + def.interval;
    gun.heat = Math.min(1, gun.heat + 0.24);
    const spec: ShotSpec = {
      angle, speed: def.speed, damage: this.has('cascade') ? Math.ceil(def.damage * 1.4) : def.damage,
      range: def.range, tint: def.tint,
      bounce: def.bounce + Number(this.has('mirror')), pierce: def.pierce + Number(this.has('needle')),
      large: gun.id === 'pulse' || gun.id === 'prism' || gun.id === 'collapse' || gun.id === 'thermite',
      payload: 'payload' in def ? def.payload : undefined
    };
    for (let i = 0; i < def.pellets; i++) {
      const offset = def.pellets > 1 ? i / (def.pellets - 1) - 0.5 : Math.random() - 0.5;
      const spread = def.spread + (gun.id === 'nerve' ? gun.heat * 0.36 : 0);
      this.hooks.launch(origin, { ...spec, angle: angle + offset * spread });
    }
    this.emit('shot', { origin, spec, serial: ++this.serial });
    return true;
  }

  private area(origin: Point, radius: number, amount: number, source: DamageSource) {
    for (const target of this.hooks.targets()) {
      if (target.hp > 0 && Math.hypot(origin.x - target.x, origin.y - target.y) <= radius &&
          this.hooks.visible(origin, target)) this.hooks.damage(target, amount, source);
    }
  }

  ability(origin: Point) {
    const cooldown = this.abilityCooldown;
    const mods = this.cyber.modifiers;
    this.temperature = Math.min(100, this.temperature + this.cyber.heatGain);
    const experimental = this.has('reactor');
    const boosted = this.has('overdrive');
    const radius = experimental ? 120 : boosted ? 105 : 72;
    this.hooks.burst(origin, radius, 0x00e5ff, 'emp');
    this.area(origin, radius, (experimental ? 96 : boosted ? 64 : 32) + mods.abilityDamage, 'ability');
    if (mods.fields) this.hooks.gravity(origin);

    let remaining = mods.drones;
    for (let slot = 0; slot < 2 && remaining > 0; slot++) {
      if (this.drones.some(drone => drone.slot === slot)) continue;
      this.drones.push({ slot, next: this.time + 0.32, shots: 3 + mods.droneShots, damage: 12 + mods.droneDamage });
      remaining--;
    }
    return cooldown;
  }
}
