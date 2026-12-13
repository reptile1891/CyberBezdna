import { validVariant, type Variant } from './variants';
import { destinations, type MapTarget } from './survey-route';
import { validOuting, type Outing } from './outings';
import { validCity, type City } from './city';
import { validFinish } from './finishes';
import { hazards, validTelemetry, type Attacker, type Telemetry } from './telemetry';
import { TRACE_LIMIT, type BattleTrace } from './battle-traces';
import { isCondition, isContractOffer, readExpedition } from './expedition';
import type { ExpeditionProgress } from './expedition';
import type { AnomalyCheckpoint } from './anomalies';
import { finales } from './data/finales';
import type { FinaleId } from './data/finales';
import type { NetworkCheckpoint } from './network-grid';
import type { ColonyCheckpoint } from './colony';
import { isBiome } from './biomes';
import type { IndustryCheckpoint } from './industry';
import type { BiomeId } from './biomes';
import { clinicCosts, consumables, enemies, implantIds, implants, weapons } from './catalog';
import type { ImplantId, Pouch, WeaponId } from './catalog';
import type { Gun, ProjectileCheckpoint, CombatCheckpoint } from './combat';
import { MAX_SUMMONED_REMAINS } from './enemy-look';
import type { EnemyCheckpoint, ForceCheckpoint, RemainsCheckpoint } from './enemies';
import { MAP_H, MAP_W, TILE } from './world';
import type { Point, Room } from './world';
import { MAX_PLASMA, MAX_WELLS } from './weapon-effects';
import type { WeaponEffectsCheckpoint } from './weapon-effects';
import { WAVE_THRESHOLDS } from './security';
import type { SecurityCheckpoint } from './security';
import type { Facility, MerchantOffer } from './facilities';
import { EVENTS_PER_DIVE, isExpeditionEvent } from './expedition-events';
import type { ExpeditionEvent } from './expedition-events';

import { architecture, architectureFamilies } from './data/architecture';
import type { ArchitecturePlacement } from './data/architecture';
import { stationVariants } from './data/metro-station';
import type { StationPlacement } from './data/metro-station';

export type RunOutcome = 'victory' | 'evacuation' | 'death';
export interface DeathSignal { credits?: number; gun: WeaponId; from: Attacker; loss: number; elapsed: number; cores: number }
export interface EchoSite extends Point { signal: DeathSignal; roomId: number; read: boolean }
export type RunRecord = {
  city?: City;
  signal?: DeathSignal;
  id: string;
  seed: number;
  biome?: BiomeId;
  elapsed: number;
  kills: number;
  secured: number;
  outcome: RunOutcome | 'abandoned';
  finishedAt: number;
  finale?: FinaleId;
  mode?: 'campaign' | 'dive';
  contract?: { offer: ExpeditionProgress['plan']['contract']; done: boolean };
  condition?: ExpeditionProgress['plan']['condition'];
};

export interface RunCheckpoint {
  format: 1;
  balance?: 1;
  id: string;
  seed: number;
  biome?: BiomeId;
  expedition?: ExpeditionProgress;
  station?: StationPlacement;
  architecture?: ArchitecturePlacement[];
  player: Point;
  roomId: number;
  mapPin?: number;
  routeGate?: 'entry' | 'boss';
  routeSite?: MapTarget;
  hp: number;
  maxHp?: number;
  pouch?: Pouch;
  facilities?: Facility[];
  events?: ExpeditionEvent[];
  elapsed: number;
  credits: number;
  cores: number;
  kills: number;
  aim: number;
  abilityAt: number;
  abilityDuration?: number;
  dashAt: number;
  dashDuration?: number;
  dashEnd: number;
  dashDirection: number;
  protectedUntil: number;
  activeSlot: 0 | 1;
  bossDown: boolean;
  guns: Gun[];
  rooms: Pick<Room, 'id' | 'cleared' | 'discovered' | 'relay'>[];
  lootUsed: number[];
  spentMedStations?: number[];
  telemetry?: Telemetry;
  echo?: EchoSite;
  broken?: number[];
  outing?: Outing;
  battleTraces?: BattleTrace[];
  groundGuns?: (Point & { gun: Gun })[];
  cacheDrops?: { roomId: number; weapon: WeaponId; variant?: Variant }[];
  weaponEffects?: WeaponEffectsCheckpoint;
  security?: SecurityCheckpoint;
  industry?: IndustryCheckpoint;
  colony?: ColonyCheckpoint;
  network?: NetworkCheckpoint;
  anomalies?: AnomalyCheckpoint;
  revealedTiles: number[];
  combat: CombatCheckpoint;
  force: ForceCheckpoint;
  projectiles: ProjectileCheckpoint[];
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const natural = (value: unknown): value is number => finite(value) && Number.isSafeInteger(value) && value >= 0;
const roomId = (value: unknown) => natural(value) && value < 16;
const seed = (value: unknown) => natural(value) && value <= 0xffffffff;
const id = (value: unknown) => typeof value === 'string' && /^[a-z0-9-]{1,70}$/i.test(value);
const inCatalog = (value: unknown, catalog: object) => typeof value === 'string' && Object.hasOwn(catalog, value);

function list(value: unknown, max: number, valid: (item: unknown) => boolean) {
  return Array.isArray(value) && value.length <= max && value.every(valid);
}

function asObject<T>(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Partial<T> : undefined;
}

function position(value: unknown) {
  const p = asObject<Point>(value);
  return !!p && finite(p.x) && finite(p.y) && p.x >= 0 && p.x < MAP_W * TILE && p.y >= 0 && p.y < MAP_H * TILE;
}

function isSignal(signal: DeathSignal) {
  return !!signal && (signal.credits===undefined || natural(signal.credits)) && inCatalog(signal.gun, weapons) && (inCatalog(signal.from, enemies) || inCatalog(signal.from, hazards)) &&
    finite(signal.loss) && signal.loss > 0 && finite(signal.elapsed) && signal.elapsed >= 0 && natural(signal.cores);
}

function isGun(value: unknown) {
  const g = asObject<Gun>(value);
  return !!g && inCatalog(g.id, weapons) && validVariant(g.variant) && natural(g.rounds) && g.rounds <= 40 &&
    [g.ready, g.reloadAt, g.heat].every(finite);
}

function isEnemy(value: unknown) {
  const e = asObject<EnemyCheckpoint>(value);
  const maxPhase = e?.kind === 'zeroCore' ? 3 : e?.kind === 'butcher' || e?.kind === 'architect' || e?.kind === 'matriarch' || e?.kind === 'chorus' ? 2 : 1;
  return !!e && position(e) && natural(e.id) && inCatalog(e.kind, enemies) &&
    (e.elite === undefined || typeof e.elite === 'boolean') &&
    ['idle', 'chase', 'windup', 'attack', 'recover', 'dead'].some(state => state === e.state) &&
    natural(e.phase) && e.phase <= maxPhase && natural(e.attackPhase) && e.attackPhase <= maxPhase &&
    [e.weakenedUntil, e.silencedUntil, e.boostUntil, e.expiresAt, e.trackUntil, e.retreatUntil].every(value => value === undefined || finite(value)) &&
    [e.searched, e.inspected, e.called].every(flag => flag === undefined || typeof flag === 'boolean') &&
    [e.lastContact, e.shelterAt, e.peekFrom].every(point => point === undefined || position(point)) &&
    (e.split === undefined || typeof e.split === 'boolean') &&
    (e.exposedUntil === undefined || finite(e.exposedUntil) && e.exposedUntil >= 0) &&
    (e.attackHit === undefined || typeof e.attackHit === 'boolean') &&
    natural(e.attack) && e.attack <= (e.kind === 'zeroCore' ? 3 : 2) && position(e.laserEnd) &&
    [e.hp, e.radius, e.until, e.angle, e.lockAt, e.flashUntil, e.slowUntil, e.knockX, e.knockY].every(finite);
}

function isRemains(value: unknown) {
  const body = asObject<RemainsCheckpoint>(value);
  return !!body && position(body) && inCatalog(body.kind, enemies) && body.kind !== 'dataClone' &&
    (body.finish === undefined || validFinish(body.finish)) && natural(body.facing) && body.facing < 8 && (body.summoned === undefined || body.summoned === true);
}

function isProjectile(value: unknown) {
  const p = asObject<ProjectileCheckpoint>(value);
  return !!p && position(p) && list(p.hit, 32, natural) && typeof p.hostile === 'boolean' &&
    (p.radius === 2 || p.radius === 4) && finite(p.left) && p.left > 0 &&
    (p.payload === undefined || p.payload === 'infection' || p.payload === 'gravity' || p.payload === 'plasma' || p.payload === 'corrosion' || p.payload === 'magnetic' || p.payload === 'acid' || p.payload === 'neuro' || p.payload === 'spore' || p.payload === 'hydra' || p.payload === 'horizon' || p.payload === 'recursive' || p.payload === 'silence' || p.payload === 'fracture' || p.payload === 'chrono' || p.payload === 'annihilate') &&
    (p.gang === undefined || p.gang === 'thorns' || p.gang === 'frame') &&
    (p.flight === undefined || p.flight === 'return' || p.flight === 'homing' || p.flight === 'zigzag') &&
    [p.phase, p.bend, p.turnAt].every(value => value === undefined || finite(value)) &&
    (p.charged === undefined || typeof p.charged === 'boolean') &&
    (p.biotic === undefined || typeof p.biotic === 'boolean') &&
    (p.ownerId === undefined || natural(p.ownerId)) &&
    (p.shooter === undefined || inCatalog(p.shooter, enemies)) &&
    (p.module === undefined || inCatalog(p.module, implants)) &&
    (p.weapon === undefined || inCatalog(p.weapon, weapons)) &&
    (p.returning === undefined || typeof p.returning === 'boolean') &&
    (p.secondary === undefined || p.secondary === 'echo' || p.secondary === 'support') &&
    [p.vx, p.vy, p.damage, p.pierce, p.bounce, p.tint].every(finite);
}

function isWeaponEffects(value: unknown) {
  const effects = asObject<WeaponEffectsCheckpoint>(value);
  return !!effects && list(effects.infections, 112, item => {
    const infection = asObject<WeaponEffectsCheckpoint['infections'][number]>(item);
    return !!infection && natural(infection.enemyId) && natural(infection.ticks) &&
      infection.ticks > 0 && infection.ticks <= 4 && finite(infection.delay) &&
      infection.delay >= 0 && infection.delay <= 10 && typeof infection.spreads === 'boolean' &&
      [infection.spores, infection.nanites].every(flag => flag === undefined || typeof flag === 'boolean') &&
      (infection.acid === undefined || natural(infection.acid) && infection.acid <= 3);
  }) && list(effects.wells, MAX_WELLS, item => {
    const well = asObject<WeaponEffectsCheckpoint['wells'][number]>(item);
    return !!well && position(well) && finite(well.left) && well.left > 0 && well.left <= 10 &&
      [well.magnetic, well.horizon, well.fracture].every(flag => flag === undefined || typeof flag === 'boolean') &&
      [well.radius, well.damage, well.pull].every(value => value === undefined || finite(value) && value > 0 && value <= 200);
  }) && (effects.plasma === undefined || list(effects.plasma, MAX_PLASMA, item => {
    const pool = asObject<NonNullable<WeaponEffectsCheckpoint['plasma']>[number]>(item);
    return !!pool && position(pool) && finite(pool.left) && pool.left > 0 && pool.left <= 10 &&
      [pool.acid, pool.seeded].every(flag => flag === undefined || typeof flag === 'boolean') && finite(pool.nextTick) && pool.nextTick >= 0 && pool.nextTick <= 1;
  }));
}

function isSecurity(value: unknown) {
  const security = asObject<SecurityCheckpoint>(value);
  if (!security || !finite(security.score) || security.score < -100 || security.score > 100 ||
      !natural(security.sent) || security.sent > WAVE_THRESHOLDS.length ||
      !finite(security.nextNoise) || security.nextNoise < 0) return false;
  if (security.warning === undefined) return true;
  const warning = asObject<NonNullable<SecurityCheckpoint['warning']>>(security.warning);
  return !!warning && roomId(warning.roomId) && finite(warning.left) && warning.left > 0 &&
    warning.left <= 2 && Array.isArray(warning.points) && warning.points.length > 0 &&
    warning.points.length <= 2 && warning.points.every(position);
}

function isMerchantOffer(value: unknown) {
  const offer = asObject<MerchantOffer>(value);
  if (!offer || !natural(offer.price) || offer.price < 1 || typeof offer.sold !== 'boolean') return false;
  if (offer.kind === 'weapon') return inCatalog(offer.id, weapons);
  if (offer.kind === 'implant') return implantIds.includes(offer.id as ImplantId);
  return offer.kind === 'consumable' && inCatalog(offer.id, consumables);
}

function isFacility(value: unknown) {
  const site = asObject<Facility>(value);
  if (!site || !roomId(site.roomId)) return false;
  if (site.kind === 'merchant') return natural(site.rotation) && list(site.stock, 3, isMerchantOffer);
  return site.kind === 'clinic' && list(site.offers, 3, item => inCatalog(item, clinicCosts)) &&
    (site.installed === undefined || (inCatalog(site.installed, clinicCosts) && site.offers?.includes(site.installed) === true));
}

export function readCheckpoint(value: unknown): RunCheckpoint | null {
  const c = asObject<RunCheckpoint>(value);
  if (!c || c.format !== 1 || c.balance !== undefined && c.balance !== 1 || (c.biome !== undefined && !isBiome(c.biome)) || !id(c.id) || !seed(c.seed) || !roomId(c.roomId) || !position(c.player) ||
      !finite(c.hp) || c.hp <= 0 || c.hp > 100 || !finite(c.elapsed) || c.elapsed < 0 ||
      ![c.credits, c.cores, c.kills].every(natural) ||
      ![c.aim, c.abilityAt, c.dashAt, c.dashEnd, c.dashDirection, c.protectedUntil].every(finite) ||
      (c.activeSlot !== 0 && c.activeSlot !== 1) || typeof c.bossDown !== 'boolean') return null;

  if (c.station !== undefined) {
    const station = asObject<StationPlacement>(c.station);
    if (!station || c.biome !== 'metro' || !roomId(station.roomId) || !station.variant || !stationVariants.includes(station.variant)) return null;
  }

  if (c.architecture !== undefined && (!list(c.architecture, 16, item => {
    const room = asObject<ArchitecturePlacement>(item);
    return !!room && roomId(room.roomId) && !!room.family && architectureFamilies.includes(room.family) &&
      architecture[room.family].biome === (c.biome ?? 'metro') && (room.variant === 0 || room.variant === 1) &&
      (room.blueprint === undefined || typeof room.blueprint === 'string' && /^[a-z0-9-]{1,48}$/.test(room.blueprint));
  }) || new Set(c.architecture.map(room => room.roomId)).size !== c.architecture.length)) return null;

  if (![c.abilityDuration, c.dashDuration].every(value => value === undefined || finite(value) && value > 0 && value < 60)) return null;
  if (c.maxHp !== undefined && (!natural(c.maxHp) || c.maxHp < 1 || c.maxHp > 100 || c.hp > c.maxHp)) return null;
  if (c.spentMedStations !== undefined && !list(c.spentMedStations, 2, roomId)) return null;
  if (c.pouch !== undefined && (!c.pouch || !natural(c.pouch.medkit) || !natural(c.pouch.jammer))) return null;
  if (c.facilities !== undefined &&
      (!list(c.facilities, 2, isFacility) || new Set(c.facilities.map(site => site.kind)).size !== c.facilities.length)) return null;
  if (c.industry !== undefined) {
    const field = asObject<IndustryCheckpoint>(c.industry);
    const machine = (id: unknown) => natural(id) && id < 64;
    if (c.biome !== 'iron' || !field || !list(field.off, 16, roomId) || !list(field.cells, 64, machine) ||
        !list(field.cover, MAP_W * MAP_H, n => natural(n) && n < MAP_W * MAP_H) ||
        !list(field.charge, 64, item => {
          const charge = asObject<IndustryCheckpoint['charge'][number]>(item);
          return !!charge && machine(charge.id) && finite(charge.left) && charge.left >= 0 && charge.left <= .701;
        })) return null;
  }
  if (c.colony !== undefined) {
    const field = asObject<ColonyCheckpoint>(c.colony);
    if (c.biome !== 'rot' || !field || !list(field.off, 16, roomId) ||
        !list(field.nodes, 64, item => {
          const node = asObject<ColonyCheckpoint['nodes'][number]>(item);
          return !!node && natural(node.id) && node.id < 64 && natural(node.hp) && node.hp <= 64 &&
            natural(node.brood) && node.brood <= 2 && typeof node.captured === 'boolean';
        }) || !list(field.clouds, 6, item => {
          const cloud = asObject<ColonyCheckpoint['clouds'][number]>(item);
          return !!cloud && position(cloud) && finite(cloud.radius) && cloud.radius > 0 && cloud.radius <= 60 &&
            finite(cloud.left) && cloud.left > 0 && cloud.left <= 4 && finite(cloud.warning) && cloud.warning >= 0 &&
            cloud.warning <= 1.5 && finite(cloud.tick) && cloud.tick >= 0 && cloud.tick <= 1.5;
        })) return null;
  }
  if (c.anomalies !== undefined) {
    const grid = asObject<AnomalyCheckpoint>(c.anomalies);
    if (!grid || c.biome !== 'zero' || !list(grid.stabilized, 16, roomId) ||
        !finite(grid.arenaUntil) || grid.arenaUntil < 0 ||
        !list(grid.transient, 3, item => {
          const zone = asObject<AnomalyCheckpoint['transient'][number]>(item);
          return !!zone && position(zone) && (zone.kind === 'rift' || zone.kind === 'slow' || zone.kind === 'gravity') &&
            finite(zone.left) && zone.left > 0 && zone.left < 4 && finite(zone.warning) && zone.warning >= 0 && zone.warning <= zone.left;
        })) return null;
  }
  if (c.network !== undefined) {
    const net = asObject<NetworkCheckpoint>(c.network);
    if (c.biome !== 'data' || !net || !list(net.captured, 16, roomId) || !finite(net.arenaUntil) || net.arenaUntil < 0) return null;
  }
  if (c.events !== undefined && (!list(c.events, EVENTS_PER_DIVE, isExpeditionEvent) ||
      new Set(c.events.map(site => site.roomId)).size !== c.events.length ||
      new Set(c.events.map(site => site.id)).size !== c.events.length)) return null;

  if (!list(c.guns, 2, isGun) || c.guns?.length !== 2 ||
      !list(c.lootUsed, 64, item => natural(item) && item < 64) ||
      !list(c.revealedTiles, MAP_W * MAP_H, item => natural(item) && item < MAP_W * MAP_H) ||
      !list(c.projectiles, 164, isProjectile)) return null;

  if (c.groundGuns !== undefined && !list(c.groundGuns, 128, value => {
    const item = asObject<{ gun: Gun }>(value);
    return position(value) && isGun(item?.gun);
  })) return null;
  if (c.echo !== undefined && (!c.echo || !position(c.echo) || !roomId(c.echo.roomId) ||
      typeof c.echo.read !== 'boolean' || !isSignal(c.echo.signal))) return null;
  if (c.outing !== undefined && !validOuting(c.outing, position)) return null;
  if (c.telemetry !== undefined && !validTelemetry(c.telemetry)) return null;
  if (c.broken !== undefined && !list(c.broken, MAP_W * MAP_H * 2, id => natural(id) && id < MAP_W * MAP_H * 2)) return null;
  if (c.battleTraces !== undefined && !list(c.battleTraces, TRACE_LIMIT, value => {
    const mark = asObject<BattleTrace>(value);
    return position(value) && finite(mark?.angle) && (mark?.opacity === undefined || finite(mark.opacity) && mark.opacity >= 0 && mark.opacity <= 1) && ['chip', 'brass', 'shell', 'drop', 'wet', 'red', 'burn', 'oil', 'blood'].some(kind => kind === mark?.kind);
  })) return null;
  if (c.cacheDrops !== undefined && !list(c.cacheDrops, 16, item => {
    const drop = asObject<NonNullable<RunCheckpoint['cacheDrops']>[number]>(item);
    return !!drop && roomId(drop.roomId) && validVariant(drop.variant) && inCatalog(drop.weapon, weapons);
  })) return null;
  if (c.weaponEffects !== undefined && !isWeaponEffects(c.weaponEffects)) return null;
  if (c.security !== undefined && !isSecurity(c.security)) return null;

  const combat = c.combat;
  const force = c.force;
  if (!combat || !natural(combat.serial) || !list(combat.rammed, 32, natural) ||
      !list(combat.implants, Object.keys(implants).length, item => inCatalog(item, implants)) ||
      !force || !natural(force.nextId) ||
      (force.remains !== undefined && !list(force.remains, 16 * 32 + MAX_SUMMONED_REMAINS, isRemains)) ||
      !list(force.sectors, 16, item => {
        const sector = asObject<ForceCheckpoint['sectors'][number]>(item);
        return !!sector && roomId(sector.roomId) && list(sector.enemies, 32, isEnemy);
      })) return null;

  if (combat.salvage !== undefined) {
    const pool = combat.salvage;
    if (!pool || !finite(pool.reset) || pool.reset < 0 || !natural(pool.health) || pool.health > 8 ||
        !natural(pool.armor) || pool.armor > 6) return null;
  }
  if (combat.charge !== undefined) {
    const charge = asObject<NonNullable<CombatCheckpoint['charge']>>(combat.charge);
    if (!charge || ![charge.chainAt, charge.hitUntil, charge.reloadAt].every(value => finite(value) && value >= 0) ||
        !natural(charge.regen) || charge.regen > 8) return null;
  }
  if (combat.calibrated !== undefined && typeof combat.calibrated !== 'boolean') return null;
  if (combat.heat !== undefined && (!finite(combat.heat) || combat.heat < 0 || combat.heat > 100)) return null;
  if (combat.armor !== undefined && (!natural(combat.armor) || combat.armor > 24)) return null;
  if (combat.hitSerial !== undefined && !natural(combat.hitSerial)) return null;
  if (![combat.fractureAt, combat.siphonAt, combat.regenAt, combat.scarAt, combat.mutedUntil, combat.counterAt, combat.refractAt].every(value => value === undefined || finite(value) && value >= 0)) return null;
  if (![combat.digitalHits, combat.tempoHits].every(value => value === undefined || natural(value))) return null;
  if (combat.phaseCharged !== undefined && typeof combat.phaseCharged !== 'boolean') return null;
  if (combat.paradoxOrigin !== undefined && !position(combat.paradoxOrigin)) return null;
  if (combat.lastFire !== undefined) {
    const shot = asObject<NonNullable<CombatCheckpoint['lastFire']>>(combat.lastFire);
    const spec = shot?.spec;
    if (!shot || !position(shot.origin) || !spec || typeof spec !== 'object' ||
        ![spec.angle, spec.speed, spec.range, spec.damage, spec.tint].every(finite) ||
        spec.speed <= 0 || spec.range <= 0 || spec.hostile) return null;
  }
  if (combat.echoCharged !== undefined && typeof combat.echoCharged !== 'boolean') return null;
  if (combat.lure !== undefined && (!position(combat.lure) || !finite(combat.lure.until))) return null;
  if (combat.delayed !== undefined && !list(combat.delayed, 4, item => {
    const shot = asObject<NonNullable<CombatCheckpoint['delayed']>[number]>(item);
    const spec = shot?.spec;
    return !!shot && finite(shot.at) && position(shot.origin) && !!spec && typeof spec === 'object' &&
      [spec.angle, spec.speed, spec.range, spec.damage, spec.tint].every(finite) && spec.speed > 0 && spec.range > 0 &&
      (spec.module === undefined || inCatalog(spec.module, implants)) && spec.secondary === 'echo' && spec.hostile !== true;
  })) return null;
  if (combat.drones !== undefined && !list(combat.drones, 2, item => {
    const drone = asObject<NonNullable<CombatCheckpoint['drones']>[number]>(item);
    return !!drone && (drone.module === undefined || inCatalog(drone.module, implants)) && (drone.slot === 0 || drone.slot === 1) && natural(drone.shots) && drone.shots > 0 &&
      drone.shots <= 4 && finite(drone.next) && drone.next >= 0 && finite(drone.damage) && drone.damage > 0;
  })) return null;

  if (!list(c.rooms, 16, item => {
    const room = asObject<RunCheckpoint['rooms'][number]>(item);
    return !!room && roomId(room.id) && typeof room.discovered === 'boolean' && typeof room.cleared === 'boolean' &&
      (room.relay === undefined || room.relay === 'offline' || room.relay === 'online');
  })) return null;
  if (c.routeGate !== undefined && c.routeGate !== 'entry' && c.routeGate !== 'boss') return null;
  if (c.routeSite !== undefined) {
    const site = asObject<MapTarget>(c.routeSite);
    if (!site || !site.kind || !destinations.includes(site.kind) || !roomId(site.roomId) ||
      !c.rooms?.some(room => room.id === site.roomId && room.discovered)) return null;
  }
  if (c.mapPin !== undefined && (!roomId(c.mapPin) || !c.rooms?.some(room => room.id === c.mapPin && room.discovered))) return null;
  const expedition = readExpedition(c.expedition);
  if (c.expedition !== undefined && (!expedition || expedition.plan.mode === 'dive' && expedition.plan.biome !== (c.biome ?? 'metro'))) return null;
  const checkpoint = { ...c, expedition } as RunCheckpoint;
  const security = checkpoint.security;
  // Versions before 0.5.1 could write a negative score after a peaceful event.
  return security && security.score < 0 ? { ...checkpoint, security: { ...security, score: 0, warning: undefined } } : checkpoint;
}

export function isRunRecord(value: unknown): value is RunRecord {
  const r = asObject<RunRecord>(value);
  return !!r && (r.city === undefined || validCity(r.city)) && (r.signal === undefined || isSignal(r.signal)) && id(r.id) && seed(r.seed) && finite(r.elapsed) && r.elapsed >= 0 &&
    (r.biome === undefined || isBiome(r.biome)) &&
    (r.finale === undefined || r.biome === 'zero' && r.outcome === 'victory' && inCatalog(r.finale, finales)) &&
    (r.mode === undefined || r.mode === 'campaign' || r.mode === 'dive') &&
    (r.condition === undefined || isCondition(r.condition)) &&
    (r.contract === undefined || !!r.contract && typeof r.contract.done === 'boolean' && isContractOffer(r.contract.offer)) &&
    natural(r.kills) && natural(r.secured) && natural(r.finishedAt) && r.finishedAt < 8640000000000000 &&
    ['victory', 'evacuation', 'death', 'abandoned'].some(outcome => outcome === r.outcome);
}
