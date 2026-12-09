import type { DamageSource, FieldPayload, Target } from './combat';
import type { CyberModifiers } from './cybernetics';
import type { Point } from './world';

interface Infection {
  enemyId: number;
  delay: number;
  ticks: number;
  spreads: boolean;
  acid?: number;
  spores?: boolean;
  nanites?: boolean;
}

interface Well extends Point { left: number; radius?: number; damage?: number; pull?: number; magnetic?: boolean; horizon?: boolean; fracture?: boolean }
interface Plasma extends Point { left: number; nextTick: number; acid?: boolean; seeded?: boolean }

export interface WeaponEffectsCheckpoint {
  infections: Infection[];
  wells: Well[];
  plasma?: Plasma[];
}

const withNanites = (infection: Infection) => infection.nanites ?? (!infection.acid || infection.spreads);

const INFECTION_TICK = 0.55;
const WELL_DURATION = 1.05;
const WELL_RADIUS = 74;
const PLASMA_DURATION = 1.75;
const PLASMA_RADIUS = 42;
const PLASMA_TICK = 0.25;
export const MAX_WELLS = 3;
export const MAX_PLASMA = 5;

export class WeaponEffects {
  private readonly infections = new Map<number, Infection>();
  private readonly wells: Well[] = [];
  private readonly plasma: Plasma[] = [];
  private readonly exposure = new WeakMap<Target, { acid: number; plasma: number }>();

  constructor(private readonly hooks: {
    targets: () => readonly Target[];
    modifiers: () => CyberModifiers;
    visible: (a: Point, b: Point) => boolean;
    damage: (target: Target, amount: number, source: DamageSource) => void;
    pull: (target: Target, dx: number, dy: number) => void;
    field: (point: Point, radius: number, duration: number, payload: FieldPayload) => void;
    time: () => number;
    catalyst: () => boolean;
    burst: (point: Point, radius: number, fracture: boolean) => void;
    spread: (from: Point, to: Point) => void;
    acidSpread: () => boolean;
  }) {}

  hasInfection(enemyId: number) {
    const infection = this.infections.get(enemyId);
    return !!infection && withNanites(infection);
  }

  infect(target: Target, spreads = true, spores = false) {
    if (target.hp <= 0) return;
    const existing = this.infections.get(target.id);
    if (existing && !spreads && withNanites(existing)) return;
    this.infections.set(target.id, {
      enemyId: target.id,
      delay: existing?.delay ?? INFECTION_TICK,
      ticks: spreads ? 4 : 2,
      spreads, nanites: true, acid: existing?.acid, spores: spores || existing?.spores
    });
  }

  corrode(target: Target) {
    if (target.hp <= 0) return;
    const existing = this.infections.get(target.id);
    this.infections.set(target.id, { enemyId: target.id, delay: existing?.delay ?? 0.39, ticks: 4,
      spreads: existing?.spreads ?? false, nanites: !!existing && withNanites(existing), spores: existing?.spores, acid: Math.min(3, (existing?.acid ?? 0) + 1) });
  }

  onKill(target: Target, spread = true) {
    const infection = this.infections.get(target.id);
    this.infections.delete(target.id);
    if (!spread || !infection || (!infection.spreads && !(infection.acid && this.hooks.acidSpread()))) return;
    const neighbors = this.hooks.targets().filter(other => other.hp > 0 &&
      (infection.spreads ? !this.hasInfection(other.id) : !this.infections.get(other.id)?.acid))
      .map(other => ({ other, distance: Math.hypot(other.x - target.x, other.y - target.y) }))
      .filter(({ distance }) => distance <= 65 + this.hooks.modifiers().infectionReach)
      .sort((a, b) => a.distance - b.distance);
    let remaining = Math.min(4, (infection.spores ? 3 : 2) + this.hooks.modifiers().infectionSpread);
    for (const { other } of neighbors) {
      if (!this.hooks.visible(target, other)) continue;
      if (infection.spreads) {
        this.infect(other, false, infection.spores);
        if (infection.spores) other.slowUntil = Math.max(other.slowUntil, this.hooks.time() + 1.55);
      }
      else {
        this.corrode(other);
        this.hooks.spread(target, other);
        break;
      }
      this.hooks.spread(target, other);
      if (--remaining === 0) break;
    }
  }

  field(point: Point, payload: FieldPayload) {
    if (payload === 'chrono') {
      this.hooks.field(point, 38, .36, payload);
      return;
    }
    if (payload === 'fracture') {
      if (this.wells.length >= MAX_WELLS) return;
      this.wells.push({ x: point.x, y: point.y, left: .40, radius: 34, fracture: true, damage: 31 });
      this.hooks.field(point, 34, .40, payload);
      return;
    }
    if (payload === 'gravity' || payload === 'magnetic' || payload === 'horizon') {
      if (this.wells.length >= MAX_WELLS) return;
      const mods = this.hooks.modifiers();
      const magnetic = payload === 'magnetic';
      const horizon = payload === 'horizon';
      const duration = magnetic ? .68 : horizon ? .52 : WELL_DURATION;
      const radius = Math.min(120, (magnetic ? 59 : horizon ? 53 : WELL_RADIUS) + mods.fieldRadius);
      this.wells.push({ x: point.x, y: point.y, left: duration, radius, magnetic, horizon,
        damage: (magnetic ? 13 : horizon ? 37 : 29) + mods.fieldDamage, pull: (magnetic ? 1.75 : horizon ? 2.6 : 1) + mods.fieldPull / 100 });
      this.hooks.field(point, radius, duration, payload);
    } else {
      if (this.plasma.length >= MAX_PLASMA) return;
      const acid = payload === 'acid';
      const duration = acid ? 2.2 : PLASMA_DURATION;
      this.plasma.push({ x: point.x, y: point.y, left: duration, nextTick: PLASMA_TICK, acid });
      this.hooks.field(point, acid ? 37 : PLASMA_RADIUS, duration, payload);
    }
  }

  update(dt: number) {
    const targets = this.hooks.targets();
    const infectionDamage = 7 + this.hooks.modifiers().infectionDamage;
    for (const target of targets) {
      const infection = this.infections.get(target.id);
      if (!infection || target.hp <= 0) continue;
      infection.delay -= dt;
      if (infection.delay > 0) continue;
      infection.ticks--;
      infection.delay += INFECTION_TICK;
      const acid = infection.acid ? 4 + 4 * infection.acid : 0;
      const nanites = withNanites(infection) ? infectionDamage : 0;
      this.hooks.damage(target, acid + nanites, acid ? 'acid' : 'infection');
      if (infection.ticks <= 0) this.infections.delete(target.id);
    }

    for (let i = this.wells.length - 1; i >= 0; i--) {
      const well = this.wells[i];
      well.left -= dt;
      const radius = well.radius ?? WELL_RADIUS;
      for (const target of targets) {
        const dx = well.x - target.x;
        const dy = well.y - target.y;
        const distance = Math.hypot(dx, dy);
        if (target.hp <= 0 || distance > radius || !this.hooks.visible(well, target)) continue;
        if (well.left <= 0) {
          this.hooks.damage(target, well.damage ?? 25, well.fracture ? 'blast' : well.magnetic ? 'magnetic' : 'gravity');
        } else if (!well.fracture && distance > 3) {
          const pull = Math.min(distance - 3, (49 + distance * 0.88) * dt * (well.pull ?? 1)) / distance;
          this.hooks.pull(target, dx * pull, dy * pull);
        }
      }
      if (well.left <= 0) {
        this.hooks.burst(well, radius, well.fracture === true);
        this.wells.splice(i, 1);
      }
    }
    for (let i = this.plasma.length - 1; i >= 0; i--) {
      const pool = this.plasma[i];
      pool.left -= dt;
      pool.nextTick -= dt;
      if (pool.nextTick <= 0) {
        pool.nextTick += PLASMA_TICK;
        for (const target of targets) {
          if (target.hp <= 0 || Math.hypot(target.x - pool.x, target.y - pool.y) > (pool.acid ? 37 : PLASMA_RADIUS) ||
              !this.hooks.visible(pool, target)) continue;
          const kind = pool.acid ? 'acid' : 'plasma';
          const now = this.hooks.time();
          const exposure = this.exposure.get(target) ?? { acid: 0, plasma: 0 };
          if (exposure[kind] > now + .005) continue;
          exposure[kind] = now + PLASMA_TICK;
          this.exposure.set(target, exposure);
          this.hooks.damage(target, pool.acid ? 5 : 6, kind);
          if (!pool.acid || pool.seeded || target.hp > 0 || !this.hooks.catalyst()) continue;
          pool.seeded = true;
          const neighbor = targets.find(other => other.hp > 0 && !this.hasInfection(other.id) &&
            Math.hypot(other.x - target.x, other.y - target.y) <= 65 && this.hooks.visible(target, other));
          if (neighbor) {
            this.infect(neighbor, false);
            this.hooks.spread(target, neighbor);
          }
        }
      }
      if (pool.left <= 0) this.plasma.splice(i, 1);
    }
  }

  checkpoint(): WeaponEffectsCheckpoint {
    return {
      infections: [...this.infections.values()].map(item => ({ ...item })),
      wells: this.wells.map(item => ({ ...item })),
      plasma: this.plasma.map(item => ({ ...item }))
    };
  }

  restore(saved: WeaponEffectsCheckpoint) {
    for (const item of saved.infections) this.infections.set(item.enemyId, { ...item });
    for (const item of saved.wells) {
      this.wells.push({ ...item });
      this.hooks.field(item, item.radius ?? WELL_RADIUS, item.left, item.fracture ? 'fracture' : item.horizon ? 'horizon' : item.magnetic ? 'magnetic' : 'gravity');
    }
    for (const item of saved.plasma ?? []) {
      this.plasma.push({ ...item });
      this.hooks.field(item, item.acid ? 37 : PLASMA_RADIUS, item.left, item.acid ? 'acid' : 'plasma');
    }
  }
}
