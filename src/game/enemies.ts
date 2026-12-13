import type { BiomeId } from './biomes';
import { collapseDuration } from './last-stand';
import { findCover, patrol, type Post } from './patrol';
import type { Report } from './data/airwaves';
import { finishPose, type Finish } from './finishes';
import { enemyMaterial, enemyScale, hovers, MAX_SUMMONED_REMAINS } from './enemy-look';
import { poseEnemy } from './enemy-motion';
import { drawEnemyDetails } from './enemy-details';
import type { ActorLight } from './neon-surface';
import Phaser from 'phaser';
import { drawEnemyFrame, facingOctant } from './enemy-art';
import { biomes } from './biomes';
import { zeroEnemies } from './data/zero-gear';
import { dataEnemies } from './data/necropolis-gear';
import { rotEnemies } from './data/rot-gear';
import { ironEnemies } from './data/iron-gear';
import { gangs } from './data/slum-gear';
import { enemies } from './catalog';
import type { EnemyId } from './catalog';
import type { ShotSpec, Target } from './combat';
import type { Sound } from './audio';
import { blocked, canSee, FlowField, move } from './motion';
import { center, inRoom, MAP_W, TILE } from './world';
import type { Metro, Point, Room } from './world';

type State = 'idle' | 'chase' | 'windup' | 'attack' | 'recover' | 'dead';

export interface Enemy extends Target {
  kind: EnemyId;
  elite?: boolean;
  room: Room;
  sprite: Phaser.GameObjects.Image;
  visual: { post?: Post; strikeAt: number; strike: number; phaseAt: number; stride: number; heading: number; facing: number; moving: boolean; deathAt?: number; finish?: Finish; guardAt?: number; muzzleAt?: number; plateAt?: number; contactAt?: number; impact?: number };
  state: State;
  until: number;
  phase: number;
  attack: number;
  attackHit?: boolean;
  split?: boolean;
  expiresAt?: number;
  lastContact?: Point;
  trackUntil?: number;
  searched?: boolean;
  inspected?: boolean;
  called?: boolean;
  retreatUntil?: number;
  shelterAt?: Point;
  peekFrom?: Point;
  exposedUntil?: number;
  angle: number;
  lockAt: number;
  attackPhase: number;
  laserEnd: Point;
  flashUntil: number;
  knockX: number;
  knockY: number;
}

export type EnemyCheckpoint = Omit<Enemy, 'room' | 'sprite' | 'visual'>;
export interface RemainsCheckpoint extends Point {
  kind: EnemyId;
  facing: number;
  finish?: Finish;
  summoned?: boolean;
}

export interface ForceCheckpoint {
  nextId: number;
  remains?: RemainsCheckpoint[];
  sectors: { roomId: number; enemies: EnemyCheckpoint[] }[];
}

const TAU = Math.PI * 2;
// Less than half a world pixel of radial error even on the large fields.
const ring = Array.from({ length: 40 }, (_, i) => ({ x: Math.cos(i * TAU / 40), y: Math.sin(i * TAU / 40) }));
const crown = ({ sprite, kind }: Enemy) => Math.floor(sprite.y + (sprite.frame.y - sprite.displayOriginY) * sprite.scaleY)
  - (kind === 'disposer' ? 5 : kind === 'breaker' ? 2 : 0);
const zeroLineup: readonly EnemyId[] = ['zeroGuard', 'fragment', 'singularity', 'reflection', 'chronograph', 'riftmaker', 'executor', 'seraph'];
const zeroAngles = [-.78, -.52, -.26, 0, .26, .52, .78];
const zeroClips = ['', 'fan-', 'ring-', 'storm-'];
const dataLineup: readonly EnemyId[] = ['dataGhost', 'phantom', 'archivist', 'dataVirus', 'projector', 'interceptor', 'singular', 'avatar'];
const rotLineup: readonly EnemyId[] = ['infectedDiver', 'sporebearer', 'stalker', 'takeover', 'spitter', 'incubator', 'regenerator', 'chimera'];
const ironLineup: readonly EnemyId[] = ['welder', 'breaker', 'repair', 'assembler', 'magnetGuard', 'laserDeck', 'disposer', 'replicator'];
const slumLineup: readonly EnemyId[] = ['samurai', 'bandit', 'runner', 'smuggler', 'psycho', 'merc'];
const gangOf = (kind: EnemyId) => kind in gangs ? gangs[kind as keyof typeof gangs] : undefined;
const butcherArc = (phase: number) => 70 + 11 * phase;
const butcherFan = (phase: number) => Array.from({ length: 5 + phase * 2 }, (_, index) => (index - 2 - phase) * 0.22);
const lineup: EnemyId[] = ['cyborg', 'gunner', 'drone', 'sniper', 'guard', 'brute'];
const reinforcementTypes: readonly (readonly EnemyId[])[] = [
  ['cyborg', 'drone'], ['gunner', 'guard'], ['brute', 'drone']
];
const previousBossHealth: Partial<Record<EnemyId, number>> = {
  warden: 780, butcher: 950, architect: 1320, matriarch: 1390, chorus: 1600, zeroCore: 1710
};
const aimedThreats = new Set<EnemyId>([
  'sniper', 'runner', 'welder', 'laserDeck', 'sporebearer', 'interceptor', 'singularity', 'riftmaker', 'seraph', 'zeroSegment'
]);

export const bossBraced = (boss: Enemy) => boss.state === 'windup' || boss.state === 'attack';
export const bossExposed = (boss: Enemy, time: number) =>
  boss.state === 'recover' && time < (boss.exposedUntil ?? 0);

const eliteHealth = (base: number, elite?: boolean) => elite ? Math.ceil(base * 1.35) : base;
const summonedKinds = new Set<EnemyId>(['drone', 'turret', 'ironSentry', 'ironMite', 'rotMite', 'dataClone', 'chorusVoice', 'zeroSegment']);

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const gaitRate: Record<EnemyId, number> = { cyborg: 2.8, gunner: 2.3, sniper: 1.65, guard: 1.35, brute: 1.45, drone: 3.2, warden: 1.45, samurai: 2.8, bandit: 1.8, runner: 2, smuggler: 1.7, psycho: 3.2, merc: 1.35, turret: 1.2, butcher: 1.4, welder: 1.6, breaker: 1.3, repair: 2.8, assembler: 2.3, magnetGuard: 1.4,
  laserDeck: 1.1, disposer: 2.4, replicator: 1.8, ironMite: 3.1, ironSentry: 1, architect: 1.18, infectedDiver: 2.7, sporebearer: 1.1, stalker: 3.2, takeover: 2.65,
  spitter: 1.6, incubator: 1.08, regenerator: 1.95, chimera: 1.42, rotMite: 3.3, rotTurret: 1.0, matriarch: .72, dataGhost: 2.45, phantom: 2.5, archivist: 1.4, dataVirus: 2.7,
  projector: 1.3, interceptor: 2.6, singular: 1.5, avatar: 1.55, dataClone: 2.3, chorusVoice: 1.85, chorus: .72, zeroGuard: 1.65, fragment: 2.85, singularity: 1.35, reflection: 2.45, chronograph: 1.50,
  riftmaker: 1.9, executor: 3.1, seraph: 1.26, zeroSegment: 1.18, zeroCore: .65 };
const collapseTime = (enemy: Enemy, biome: BiomeId) =>
  enemy.kind === biomes[biome].boss ? collapseDuration(biome) : .55;
const coastRadius = (enemy: Enemy) => enemy.kind === 'architect' ? 78 : enemy.kind === 'breaker' ? 58 : 48;
const ironRay = (enemy: Enemy) => enemy.kind === 'welder' || enemy.kind === 'laserDeck' ||
  (enemy.kind === 'architect' && enemy.attack === 0);
const surgeRadius = 47;
const tentacleRange = 190;
const tentacleWidth = 28;
const chorusClip = ['', 'split-', 'merge-'];
const rotClip = ['', 'pool-', 'brood-'];
const bossFan = (phase: number) => phase === 2 ? [-.94, -.70, -.46, -.23, 0, .23, .46, .70, .94] : [-.62, -.31, 0, .31, .62];
const containsArc = (source: Enemy, target: Point, length: number, width: number) => {
  const x = target.x - source.x, y = target.y - source.y;
  const dx = Math.cos(source.angle), dy = Math.sin(source.angle);
  const ahead = x * dx + y * dy;
  return ahead >= -6 && ahead <= length && Math.abs(x * dy - y * dx) <= width;
};

const wardenAttacks = ['', 'laser-', 'drone-'];
const shotSounds = {
  gunner: 'enemy-carbine', guard: 'enemy-carbine', brute: 'enemy-cannon',
  bandit: 'enemy-shotgun', merc: 'enemy-cannon', turret: 'enemy-turret'
} as const satisfies Partial<Record<EnemyId, Sound>>;
const wardenFan = [
  [-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54],
  [-0.88, -0.704, -0.528, -0.352, -0.176, 0, 0.176, 0.352, 0.528, 0.704, 0.88]
];
const dronePorts = [[-36, 24], [36, 24], [0, -34]];

export class EnemyForce {
  readonly active: Enemy[] = [];
  private readonly sectors = new Map<number, Enemy[]>();
  private readonly remains: { record: RemainsCheckpoint; sprite: Phaser.GameObjects.Image }[] = [];
  private readonly encounters: Room[];
  private readonly flow = new FlowField();
  private readonly heavyFlow = new FlowField(12);
  private readonly shadows: Phaser.GameObjects.Image[];
  private shadowCount = 0;
  private readonly tell: Phaser.GameObjects.Graphics;
  private readonly details: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;
  private nextId = 0;
  private time = 0;
  private nextSight = 0;
  private smokeAt = 0;
  bloodAt(point: Point) {
    return this.remains.some(({record}) => Math.abs(record.x-point.x) < 12 &&
      distance(record, point) < 12 && enemyMaterial(record.kind) === 'organic');
  }

  private readonly awakeUntil = new Map<Enemy, number>();
  private readonly glimpsed = new WeakMap<Enemy, number>();
  private sector?: Room;

  constructor(private readonly scene: Phaser.Scene, private readonly metro: Metro, private readonly hooks: {
    smoke: (point: Point) => void;
    panel: (unit: Enemy) => Point | undefined;
    report: (unit: Enemy, type: Report) => void;
    launch: (origin: Point, spec: ShotSpec) => void;
    hurt: (amount: number, source: EnemyId, ownerId:number) => void;
    pullPlayer: (dx: number, dy: number) => void;
    collapseCover: (at: Point, radius: number) => void;
    cloud: (at: Point, radius: number, duration: number, warning?: number) => void;
    occupy: (point: Point) => boolean;
    damp: (seconds: number) => void;
    anomaly: (at: Point, type: 'rift' | 'slow' | 'gravity') => void;
    pilotAction: () => 'dash' | 'shot' | undefined;
    lure: () => Point | undefined;
    guest: () => Point | undefined;
    hurtGuest: (amount: number) => void;
    rivalHit: (target: Target, amount: number) => void;
    infected: (enemyId: number) => boolean;
    light?: (point: Point) => ActorLight | undefined;
    surveyed: (point: Point) => boolean;
    beam: (a: Point, b: Point, tint: number) => void;
    hostileRay: (a: Point, b: Point, width: number, barrel: Point) => void;
    ring: (a: Point, tint: number, radius: number) => void;
    muzzle: (point: Point, angle: number, heavy: boolean) => void;
    sound: (sound: Sound, rate: number, at: Enemy) => void;
  }, private readonly elitePatrol = false) {
    this.encounters = metro.rooms.filter(room => room.kind === 'combat' && !room.safe).sort((a, b) => a.distance - b.distance);
    this.shadows = Array.from({ length: 22 }, () =>
      scene.add.image(0, 0, 'effects', 'ground-shadow').setDepth(7).setAlpha(.68).setVisible(false));
    // Ground forecasts sit below actors. Active fire stays above them at depths 17–19.
    this.tell = scene.add.graphics().setDepth(9.5);
    this.details = scene.add.graphics().setDepth(10.03);
    this.bars = scene.add.graphics().setDepth(12);
  }

  enter(room: Room) {
    if (this.sector === room) return;
    if (!this.sector) {
      // Initial residents exist before the first frame, even when their sector is asleep.
      for (const candidate of this.metro.rooms) {
        if (!this.sectors.has(candidate.id)) this.populate(candidate);
      }
    }
    this.sector = room;
    this.nextSight = 0;
  }

  private onScreen(enemy: Point & { radius?: number }, margin = 0) {
    const camera = this.scene.cameras.main;
    const pad = (enemy.radius ?? 0) + margin;
    return Math.abs(enemy.x - camera.midPoint.x) <= camera.displayWidth / 2 + pad &&
      Math.abs(enemy.y - camera.midPoint.y) <= camera.displayHeight / 2 + pad;
  }

  prepare(player: Point, time: number) {
    if (time < this.nextSight) return;
    this.nextSight = time + .1;
    this.active.length = 0;
    for (const sector of this.sectors.values()) {
      let kept = 0;
      for (const enemy of sector) {
        if (enemy.hp <= 0 && time - (enemy.visual.deathAt ?? -Infinity) >= collapseTime(enemy, this.metro.biome)) {
          this.settleDeath(enemy);
          continue;
        }
        sector[kept++] = enemy;
        if (enemy.hp <= 0) {
          this.active.push(enemy);
          continue;
        }
        if (enemy.room === this.sector && distance(enemy, player) < 300 || this.onScreen(enemy, 56) ||
            distance(enemy, player) < 225 && (enemy.trackUntil ?? 0) > time) {
          this.awakeUntil.set(enemy, time + .75);
        }
        if ((this.awakeUntil.get(enemy) ?? 0) >= time) this.active.push(enemy);
        else {
          if (enemy.sprite.visible) enemy.sprite.setVisible(false);
          this.awakeUntil.delete(enemy);
        }
      }
      sector.length = kept;
    }
  }

  drawPresence(player: Point, time: number, glimpse: (point: Point) => void, rich = true) {
    this.details.clear();
    let shadows = 0, close = false;
    for (const enemy of this.active) {
      const alive = enemy.hp > 0;
      const visible = this.onScreen(enemy) && canSee(this.metro, player, enemy);
      enemy.sprite.setVisible(visible);
      if (!visible) continue;
      if (alive) {
        enemy.sprite.setAlpha(enemy.kind === 'dataClone' || this.phased(enemy, time) ? .47 : 1);
        drawEnemyDetails(this.details, enemy, time, rich);
        if (!close && distance(player, enemy) < 70 + enemy.radius) close = true;
        this.drawStatus(enemy, time);
        const shadow = this.shadows[shadows];
        if (shadow) {
          const floating = hovers(enemy.kind);
          const rim = (enemy.radius + 3) * (floating ? .86 : 1);
          const foot = floating ? 6 : Math.max(6, Math.round(enemy.radius * .7));
          const light = rich && this.hooks.light?.(enemy);
          const dx = light ? light.dx * rim * .52 : 0, dy = light ? light.dy * rim * .41 : 0;
          shadow.setPosition(Math.round(enemy.x + dx), Math.round(enemy.y + foot + dy))
            .setDisplaySize(rim * 2 + Math.abs(dx), rim * .77 + Math.abs(dy)).setAlpha(floating ? .42 : .68);
          if (!shadow.visible) shadow.setVisible(true);
          shadows++;
        }
      } else {
        const age = (time - (enemy.visual.deathAt ?? time)) / collapseTime(enemy, this.metro.biome);
        enemy.sprite.setAlpha(enemy.kind === 'dataClone' ? Phaser.Math.Clamp((1 - age) * 3, 0, 1) : 1);
      }
      if (!enemy.room.discovered) {
        const key = Math.floor(enemy.x / TILE) + MAP_W * Math.floor(enemy.y / TILE);
        if (key !== this.glimpsed.get(enemy)) {
          glimpse(enemy);
          this.glimpsed.set(enemy, key);
        }
      }
    }
    for (const { record, sprite } of this.remains) {
      const visible = this.onScreen(record, enemies[record.kind].radius + 18) && this.hooks.surveyed(record);
      if (sprite.visible !== visible) sprite.setVisible(visible);
      if (visible && time >= this.smokeAt && !record.summoned && enemyMaterial(record.kind) === 'metal' &&
          canSee(this.metro, player, record)) {
        this.smokeAt = time + 1.8;
        this.hooks.smoke(record);
      }
    }
    for (let i = shadows; i < this.shadowCount; i++) this.shadows[i].setVisible(false);
    this.shadowCount = shadows;
    if (close) {
      // Open at the centre so the feet and incoming shots remain visible.
      const x = Math.round(player.x), y = Math.round(player.y) + 10;
      this.bars.lineStyle(3, 0x061124, .96);
      this.footMarks(x, y);
      this.bars.lineStyle(1.5, 0x6efbff, 1);
      this.footMarks(x, y);
    }
  }

  private footMarks(x: number, y: number) {
    this.bars.beginPath().moveTo(x - 9, y - 3).lineTo(x - 13, y).lineTo(x - 8, y + 3)
      .moveTo(x + 9, y - 3).lineTo(x + 13, y).lineTo(x + 8, y + 3).strokePath();
  }

  private drawStatus(enemy: Enemy, time: number) {
    const { x, y, radius } = enemy;
    const px = Math.round(x + radius + 3);
    const py = Math.round(y - radius);
    if (time - (enemy.visual.guardAt ?? -Infinity) < .16) {
      this.bars.lineStyle(1, 0xffd98f, .9).strokeCircle(x, y, radius + 2.5);
    }
    if (this.silenced(enemy)) {
      this.bars.fillStyle(0xd7b5ff, .89).fillRect(px, py - 4, 3, 5).fillRect(px, py + 2, 3, 1);
    }
    if (this.hooks.infected(enemy.id)) {
      this.bars.fillStyle(0x9feea1, .9).fillRect(px - 4, py, 3, 3).fillRect(px - 6, py + 4, 2, 2);
    }
    if (enemy.slowUntil > time) {
      this.bars.lineStyle(1, 0xa2e6ff, .66).lineBetween(px - 7, py + 8, px - 2, py + 8);
    }
    if ((enemy.weakenedUntil ?? 0) > time) {
      this.bars.lineStyle(1, 0xc3e6ba, .63).lineBetween(px + 1, py + 8, px + 6, py + 8);
    }
  }

  private sound(enemy: Enemy, sound: Sound, rate = 1) { this.hooks.sound(sound, rate, enemy); }

  private fitSpawn(point: Point, room: Room, radius: number, occupied: readonly Enemy[] = []) {
    if (!blocked(this.metro, point.x, point.y, radius) && !occupied.some(e => e.hp > 0 && distance(point, e) < radius + e.radius)) return point;
    return room.spawns.filter(p => !blocked(this.metro, p.x, p.y, radius) &&
      !occupied.some(e => e.hp > 0 && distance(p, e) < radius + e.radius))
      .sort((a, b) => distance(a, point) - distance(b, point))[0] ?? center(room);
  }

  // Detached targets stay outside the sector AI and reuse the projection's sprite.
  hologram(kind: 'gunner' | 'brute', point: Point, sprite?: Phaser.GameObjects.Image) {
    return this.spawn(kind,point,this.metro.entry,false,sprite);
  }

  private spawn(kind: EnemyId, point: Point, room: Room, elite = false, reuse?: Phaser.GameObjects.Image) {
    const def = enemies[kind];
    const sprite = reuse ?? this.scene.add.image(point.x, point.y, '__MISSING')
      .setDepth(10).setOrigin(.5, .61).setAlpha(0).setVisible(false);
    drawEnemyFrame(sprite, kind + '-idle', 4, 0, false);
    sprite.setScale(enemyScale(kind)).setAngle(0);
    const enemy: Enemy = {
      id: this.nextId++, kind, room, elite, gang: gangOf(kind), x: point.x, y: point.y, hp: eliteHealth(def.hp, elite), radius: def.radius,
      sprite, visual: { strikeAt: -Infinity, strike: 0, phaseAt: -Infinity, stride: 0, heading: Math.PI, facing: 4, moving: false }, state: 'idle', until: 0, phase: 0, attack: 0, angle: Math.PI,
      lockAt: 0, attackPhase: 0, laserEnd: { ...point }, slowUntil: 0, flashUntil: 0, knockX: 0, knockY: 0
    };
    return enemy;
  }

  private populate(room: Room) {
    const composition: EnemyId[] = [];
    if (room.kind === 'boss') composition.push(biomes[this.metro.biome].boss);
    if (room.kind === 'combat' && !room.safe) {
      const size = room.distance > 3 ? 5 : room.distance > 1 ? 4 : 3;
      const table = this.metro.biome === 'zero' ? zeroLineup : this.metro.biome === 'data' ? dataLineup : this.metro.biome === 'rot' ? rotLineup : this.metro.biome === 'iron' ? ironLineup : this.metro.biome === 'slums' ? slumLineup : lineup;
      for (let i = 0; i < size; i++) {
        const tier = room.distance > 2 ? table.length : room.distance > 1 ? 5 : 3;
        composition.push(table[(room.style + i * (i + 1) / 2) % tier]);
      }
      const introduction = this.encounters.indexOf(room);
      if (introduction < table.length) composition[0] = table[introduction];
      if (this.metro.biome === 'slums' && room.style % 3 === 1) {
        composition[1] = 'samurai';
        composition[2] = 'bandit';
      }
    }
    const sector: Enemy[] = [];
    for (const [i, kind] of composition.entries()) {
      const preferred = room.kind === 'boss' ? center(room) : room.spawns[i] ?? center(room);
      const point = this.fitSpawn(preferred, room, enemies[kind].radius, sector);
      const elite = this.elitePatrol && i === 0 && this.encounters.indexOf(room) >= 0 && this.encounters.indexOf(room) < 2;
      sector.push(this.spawn(kind, point, room, elite));
    }
    this.sectors.set(room.id, sector);
    return sector;
  }

  reinforce(points: readonly Point[], stage: number) {
    const lineup = this.metro.biome === 'zero' ? [zeroLineup[stage + 2], zeroLineup[stage + 5]] :
      this.metro.biome === 'data' ? [dataLineup[stage + 2], dataLineup[stage + 5]] : this.metro.biome === 'rot' ? [rotLineup[stage + 3], rotLineup[stage + 5]] : this.metro.biome === 'iron' ? [ironLineup[stage + 2], ironLineup[stage + 5]] : this.metro.biome === 'slums' ? [slumLineup[stage], slumLineup[stage + 3]] : reinforcementTypes[stage];
    if (lineup) this.deploy(points, lineup, stage === 2);
  }

  deploy(points: readonly Point[], lineup: readonly EnemyId[], eliteFirst = false) {
    if (!this.sector || this.sector.kind !== 'combat' || this.sector.safe) return [];
    const sector = this.sectors.get(this.sector.id)!;
    const ids: number[] = [];
    for (const [index, point] of points.entries()) {
      if (this.alive >= 8 || index >= lineup.length) break;
      const kind = lineup[index];
      const position = this.fitSpawn(point, this.sector, enemies[kind].radius, this.active);
      const enemy = this.spawn(kind, position, this.sector, eliteFirst && index === 0);
      sector.push(enemy);
      this.active.push(enemy);
      ids.push(enemy.id);
    }
    return ids;
  }

  checkpoint(): ForceCheckpoint {
    const remains = this.remains.map(({ record }) => record);
    const sectors = [...this.sectors].map(([roomId, enemies]) => ({
      roomId, enemies: enemies.flatMap(({ room, sprite: _sprite, visual, laserEnd, ...state }) => {
        if (state.hp <= 0) {
          if (state.kind !== 'dataClone') remains.push(this.deathPose(state, room, visual.facing, visual.finish));
          return [];
        }
        return [{ ...state, laserEnd: { ...laserEnd }, lastContact: state.lastContact && { ...state.lastContact } }];
      })
    }));
    const settled = remains.filter(record => !record.summoned);
    const summoned = remains.filter(record => record.summoned).slice(-MAX_SUMMONED_REMAINS);
    return { nextId: this.nextId, sectors, remains: [...settled, ...summoned] };
  }

  restore(saved: ForceCheckpoint, oldBalance = false) {
    for (const record of saved.remains ?? []) this.leaveRemains(record);
    for (const sector of saved.sectors) {
      const room = this.metro.rooms.find(candidate => candidate.id === sector.roomId);
      if (!room || room.safe || this.sectors.has(room.id)) continue;
      const restored = sector.enemies.flatMap(state => {
        if (state.hp <= 0) {
          if (state.kind !== 'dataClone') this.leaveRemains(this.deathPose(state, room, facingOctant(state.angle)));
          return [];
        }
        const point = this.fitSpawn(state, room, state.radius);
        const enemy = this.spawn(state.kind, point, room, state.elite);
        Object.assign(enemy, state, { x: point.x, y: point.y, laserEnd: { ...state.laserEnd } });
        const previous = oldBalance ? previousBossHealth[state.kind] : undefined;
        if (previous) enemy.hp = Math.max(1, Math.floor(enemy.hp * enemies[state.kind].hp / previous));
        enemy.visual.facing = facingOctant(state.angle);
        return [enemy];
      });
      this.sectors.set(room.id, restored);
    }
    this.nextId = saved.nextId;
  }

  get boss() { return this.residents.find(enemy => enemy.kind === biomes[this.metro.biome].boss && enemy.hp > 0); }
  private get residents() { return this.sector ? this.sectors.get(this.sector.id)! : []; }
  private countResidents(room: Room) {
    return (this.sectors.get(room.id) ?? []).reduce((count, enemy) => count + Number(enemy.hp > 0), 0);
  }
  get alive() { return this.sector ? this.countResidents(this.sector) : 0; }
  hasLiving(ids: readonly number[]) {
    for (const sector of this.sectors.values()) if (sector.some(enemy => enemy.hp > 0 && ids.includes(enemy.id))) return true;
    return false;
  }
  // Winch extraction is not a death. Remove the active and dormant references together.
  withdraw(id:number) {
    for (const units of this.sectors.values()) {
      const index=units.findIndex(e=>e.id===id && e.hp>0);
      if (index<0) continue;
      const [enemy]=units.splice(index,1);
      const slot=this.active.indexOf(enemy);
      if (slot>=0) this.active.splice(slot,1);
      this.awakeUntil.delete(enemy);
      enemy.sprite.destroy();
      return enemy;
    }
  }
  get liveCount() { return this.active.reduce((count, enemy) => count + Number(enemy.hp > 0), 0); }

  shieldSource(boss: Enemy) {
    if (boss.phase !== 1) return;
    const source = boss.kind === 'zeroCore' ? 'zeroSegment' : boss.kind === 'chorus' ? 'chorusVoice' : undefined;
    if (source && this.active.some(unit => unit.kind === source && unit.hp > 0)) return source;
  }

  damage(enemy: Enemy, amount: number, time: number, knock?: Point, push = true) {
    if (enemy.hp <= 0 || this.phased(enemy, time)) return 0;
    let applied = amount;
    if (enemy.kind === biomes[this.metro.biome].boss) {
      // Projection shields replace the stance bonus, never multiply it.
      const source = this.shieldSource(enemy);
      if (bossExposed(enemy, time)) applied = Math.round(amount * 1.22);
      if (source) applied = Math.ceil(applied * (source === 'zeroSegment' ? .28 : .56));
      else if (bossBraced(enemy)) applied = Math.ceil(amount * .65);
      if (enemy.kind === 'zeroCore') {
        const minimum = [.74, .48, .23, 0][enemy.phase] * enemies.zeroCore.hp;
        applied = Math.min(applied, Math.max(0, enemy.hp - Math.floor(minimum)));
      }
    }
    if ((enemy.kind === 'zeroGuard' && !this.silenced(enemy) || enemy.kind === 'guard' || enemy.kind === 'merc' || enemy.kind === 'archivist' && !this.silenced(enemy)) &&
        knock && enemy.state !== 'recover') {
      const attackAngle = Math.atan2(knock.y, knock.x);
      if (Math.cos(attackAngle - enemy.angle) > 0.52) applied = Math.ceil(amount * 0.23);
    }
    if (applied < amount) enemy.visual.guardAt = time;
    enemy.visual.impact = knock ? Math.atan2(knock.y, knock.x) : undefined;
    enemy.hp = Math.max(0, enemy.hp - applied);
    enemy.flashUntil = time + 0.095;
    if (knock && push && enemy.kind !== biomes[this.metro.biome].boss) {
      const power = 88;
      const length = Math.hypot(knock.x, knock.y) || 1;
      enemy.knockX = -knock.x / length * power;
      enemy.knockY = -knock.y / length * power;
    }
    if (enemy.hp <= 0) {
      enemy.state = 'dead';
      enemy.visual.deathAt = time;
      enemy.sprite.clearTint().setAngle(0);
      drawEnemyFrame(enemy.sprite, enemy.kind + '-death', enemy.visual.facing, 0, false);
    }
    return applied;
  }

  private silenced(enemy: Enemy) { return (enemy.silencedUntil ?? 0) > this.time; }

  private phased(enemy: Enemy, time: number) {
    return enemy.kind === 'dataGhost' && (enemy.silencedUntil ?? 0) <= time &&
      enemy.state !== 'windup' && enemy.state !== 'attack' && (time + enemy.id * .61) % 4.1 >= 3.14;
  }

  private fire(enemy: Enemy, angle: number, damage: number, speed = 181, large = false, payload?: ShotSpec['payload'], bounce = 0) {
    const origin = { x: enemy.x + Math.cos(angle) * 8, y: enemy.y + Math.sin(angle) * 8 };
    if (enemy.visual.muzzleAt !== this.time) {
      enemy.visual.muzzleAt = this.time;
      const barrel = enemy.radius + 3;
      this.hooks.muzzle({ x: enemy.x + Math.cos(enemy.angle) * barrel, y: enemy.y + Math.sin(enemy.angle) * barrel },
        enemy.angle, large || enemy.radius >= 14);
    }
    this.hooks.launch(origin, { angle, damage: this.attackDamage(enemy, damage), speed, range: payload === 'acid' ? 225 : 450,
      tint: payload ? 0xb9fb68 : 0xff794d, hostile: true, shooter: enemy.kind, ownerId:enemy.id, gang: gangOf(enemy.kind), large, payload, bounce });
  }

  private laser(enemy: Enemy, player: Point, damage: number, width: number) {
    const end = enemy.laserEnd;
    const bearing = Math.atan2(end.y - enemy.y, end.x - enemy.x);
    const barrel = Math.min(enemy.radius + 2, distance(enemy, end) * .5);
    this.hooks.hostileRay(enemy, end, width, { x: enemy.x + Math.cos(bearing) * barrel, y: enemy.y + Math.sin(bearing) * barrel });
    const dx = end.x - enemy.x;
    const dy = end.y - enemy.y;
    const t = ((player.x - enemy.x) * dx + (player.y - enemy.y) * dy) / (dx * dx + dy * dy);
    if (t >= 0 && t <= 1 && Math.hypot(player.x - enemy.x - dx * t, player.y - enemy.y - dy * t) < width &&
        canSee(this.metro, enemy, player)) {
      this.harm(player, damage, enemy);
    }
  }

  private attackDamage(enemy: Enemy, amount: number) {
    const boost = (enemy.boostUntil ?? 0) > this.time && !this.silenced(enemy) ? 1.25 : 1;
    return Math.ceil(amount * boost * ((enemy.weakenedUntil ?? 0) > this.time ? .75 : 1));
  }

  private harm(target: Point, amount: number, source: Enemy) {
    amount = this.attackDamage(source, amount);
    if (target === this.hooks.guest()) return this.hooks.hurtGuest(amount);
    if ('kind' in target) this.hooks.rivalHit(target as Enemy, amount);
    else if (target !== this.hooks.lure() && !this.sector?.safe) this.hooks.hurt(amount, source.kind, source.id);
  }

  followPlayer(at: Point, player: Point, time: number) {
    this.flow.update(this.metro, player, time);
    return this.flow.next(at);
  }

  gangWar = false;
  private opponent(enemy: Enemy, player: Point): Point {
    const guest = this.hooks.guest();
    if (guest && enemy.room.kind === 'combat' && distance(enemy, guest) < Math.min(150, distance(enemy, player)) &&
        this.onScreen(enemy) && canSee(this.metro, enemy, guest)) return guest;
    const gang = gangOf(enemy.kind);
    if (!gang) {
      const lure = this.hooks.lure();
      return lure && distance(enemy, lure) < distance(enemy, player) * 1.25 && canSee(this.metro, enemy, lure) ? lure : player;
    }
    let nearest: Point = player;
    const fighting = this.gangWar && enemy.room === this.sector;
    let range = fighting ? 180 : Math.min(115, distance(enemy, player) * 0.86);
    for (const other of this.active) {
      const rival = gangOf(other.kind);
      if (other.hp <= 0 || !rival || rival === gang || fighting && other.room !== enemy.room) continue;
      const gap = distance(enemy, other);
      if (gap < range && canSee(this.metro, enemy, other)) {
        range = gap;
        nearest = other;
      }
    }
    return nearest;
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

  private canDeployDrone(enemy: Enemy, port: number) {
    const [dx, dy] = dronePorts[port];
    return !blocked(this.metro, enemy.x + dx, enemy.y + dy, 8);
  }

  private repairTarget(source: Enemy) {
    return this.active.find(ally => ally !== source && ally.hp > 0 && ally.hp < eliteHealth(enemies[ally.kind].hp, ally.elite) - 7 &&
      ally.kind !== 'architect' && distance(source, ally) < 112 && canSee(this.metro, source, ally));
  }

  private manufacture(source: Enemy, kind: 'ironMite' | 'ironSentry', count: number) {
    let remaining = Math.min(count, 7 - this.countResidents(source.room), 3 - this.active.filter(other =>
      other.hp > 0 && (other.kind === 'ironMite' || other.kind === 'ironSentry')).length);
    let made = false;
    for (const [dx, dy] of dronePorts) {
      if (remaining <= 0) break;
      const point = { x: source.x + dx, y: source.y + dy };
      if (blocked(this.metro, point.x, point.y, 8) ||
          this.active.some(other => other.hp > 0 && distance(point, other) < 16)) continue;
      const unit = this.spawn(kind, point, source.room);
      this.active.push(unit);
      this.sectors.get(source.room.id)!.push(unit);
      remaining--;
      made = true;
    }
    return made;
  }

  releaseLarva(at: Point, room = this.sector) {
    if (!room || room.safe || this.countResidents(room) >= 8 ||
        this.active.filter(other => other.kind === 'rotMite' && other.hp > 0).length >= 3) return false;
    for (const [dx, dy] of [[0, 0], ...dronePorts]) {
      const point = { x: at.x + dx, y: at.y + dy };
      if (blocked(this.metro, point.x, point.y, 7) ||
          this.active.some(other => other.hp > 0 && distance(point, other) < other.radius + 8)) continue;
      const larva = this.spawn('rotMite', point, room);
      this.active.push(larva);
      this.sectors.get(room.id)!.push(larva);
      return true;
    }
    return false;
  }

  private organicStrike(enemy: Enemy, player: Point, dt: number) {
    const { angle, kind, attack, attackPhase } = enemy;
    const def = enemies[kind];
    const bite = (reach: number) => {
      if (!enemy.attackHit && distance(enemy, player) < reach && canSee(this.metro, enemy, player)) {
        enemy.attackHit = true;
        this.harm(player, def.damage, enemy);
        this.hooks.ring(enemy, def.tint, reach);
      }
    };
    switch (kind) {
      case 'infectedDiver':
      case 'stalker':
        if (enemy.visual.strikeAt === this.time) this.sound(enemy, kind === 'stalker' ? 'rot-claw' : 'rot-diver');
        move(this.metro, enemy, Math.cos(angle) * dt * (kind === 'stalker' ? 324 : 182),
          Math.sin(angle) * dt * (kind === 'stalker' ? 324 : 182), enemy.radius);
        bite(26);
        break;
      case 'sporebearer':
        this.sound(enemy, 'rot-spores');
        this.hooks.cloud(enemy.laserEnd, 37, 2.5);
        break;
      case 'takeover':
        this.sound(enemy, 'rot-leech');
        if (!this.hooks.occupy(enemy)) this.fire(enemy, angle, def.damage, 222, false, 'neuro');
        break;
      case 'spitter':
        this.sound(enemy, 'rot-spit');
        this.fire(enemy, angle, def.damage, 224, true, 'acid');
        break;
      case 'incubator':
        this.sound(enemy, 'rot-hatch');
        if (!this.releaseLarva(enemy, enemy.room)) this.fire(enemy, angle, def.damage, 209, false, 'neuro');
        break;
      case 'regenerator':
        this.sound(enemy, 'rot-mend');
        bite(59);
        break;
      case 'chimera':
        this.sound(enemy, 'rot-chimera');
        if (attack === 0) {
          this.hooks.ring(enemy, def.tint, 64);
          bite(64);
        } else {
          for (const offset of [-.40, -.20, 0, .20, .40]) this.fire(enemy, angle + offset, def.damage, 217, true, offset === 0 ? 'acid' : 'neuro');
        }
        break;
      case 'rotMite':
        this.sound(enemy, 'rot-claw', 1.45);
        bite(34);
        break;
      case 'rotTurret':
        this.sound(enemy, 'rot-spit', .91);
        this.fire(enemy, angle, def.damage, 212, false, 'neuro');
        break;
      case 'matriarch':
        if (attack === 0) {
          this.sound(enemy, 'matriarch-tentacles');
          const end = { x: enemy.x + Math.cos(angle) * tentacleRange, y: enemy.y + Math.sin(angle) * tentacleRange };
          this.hooks.beam(enemy, end, 0xd887e6);
          if (containsArc(enemy, player, tentacleRange, tentacleWidth) && canSee(this.metro, enemy, player)) this.harm(player, def.damage, enemy);
        } else if (attack === 1) {
          this.sound(enemy, 'matriarch-acid');
          this.hooks.cloud(enemy.laserEnd, attackPhase === 2 ? 49 : 40, 2.45, .34);
          if (attackPhase === 2) {
            for (const offset of [-.4, 0, .4]) this.fire(enemy, angle + offset, 14, 242, true, 'neuro');
          }
        } else {
          this.sound(enemy, attackPhase ? 'matriarch-brood' : 'rot-spit');
          if (attackPhase) {
            for (const [dx, dy] of dronePorts.slice(0, 2)) this.releaseLarva({ x: enemy.x + dx, y: enemy.y + dy }, enemy.room);
          }
          for (const offset of bossFan(attackPhase)) this.fire(enemy, angle + offset, def.damage - 6, 223, true, 'neuro');
        }
    }
  }

  projectCopy(at: Point, kind: 'dataClone' | 'chorusVoice' | 'zeroSegment' = 'dataClone', pattern = 0, room = this.sector) {
    if (!room || room.safe || this.countResidents(room) >= 8 ||
        this.active.filter(other => other.kind === kind && other.hp > 0).length >= (kind === 'zeroSegment' ? 3 : 2)) return false;
    for (const [dx, dy] of [[0, 0], ...dronePorts]) {
      const point = { x: at.x + dx, y: at.y + dy };
      const radius = enemies[kind].radius;
      if (blocked(this.metro, point.x, point.y, radius) ||
          this.active.some(other => other.hp > 0 && distance(point, other) < other.radius + radius)) continue;
      const copy = this.spawn(kind, point, room);
      copy.attack = pattern;
      if (kind === 'dataClone') copy.expiresAt = this.time + 5.2;
      this.active.push(copy);
      this.sectors.get(room.id)!.push(copy);
      return true;
    }
    return false;
  }

  private zeroStrike(enemy: Enemy, target: Point, dt: number) {
    const { angle, kind, attack, attackPhase } = enemy;
    const def = enemies[kind];
    const shot = (offset: number, damage: number = def.damage, speed = 234) => this.fire(enemy, angle + offset, damage, speed, kind === 'seraph' || kind === 'zeroCore');
    const first = enemy.visual.strikeAt === this.time;
    const hazard = (type: 'rift' | 'slow' | 'gravity', point = enemy.laserEnd) => this.hooks.anomaly(point, type);
    if (kind !== 'zeroCore' && kind !== 'zeroSegment' && this.silenced(enemy)) {
      if (first) shot(0, Math.ceil(def.damage * .72));
      return;
    }
    switch (kind) {
      case 'zeroGuard':
        this.sound(enemy, 'zero-guard');
        for (const offset of [-.32, 0, .32]) shot(offset, def.damage, 176);
        break;
      case 'fragment':
        this.sound(enemy, 'zero-fragment');
        for (const offset of [-.38, .38, 0]) this.fire(enemy, angle + offset, def.damage, 220, false, undefined, offset === 0 ? 1 : 0);
        break;
      case 'singularity':
        this.sound(enemy, 'zero-gravity');
        hazard('gravity');
        for (const offset of [-.16, .16]) shot(offset, def.damage, 164);
        break;
      case 'reflection':
      case 'executor':
        if (kind === 'reflection' && !attack) {
          this.sound(enemy, 'zero-reflection');
          shot(-.13, def.damage, 257);
          shot(.13, def.damage, 257);
          break;
        }
        if (first) this.sound(enemy, kind === 'executor' ? 'zero-executor' : 'zero-reflection');
        move(this.metro, enemy, Math.cos(angle) * dt * 346, Math.sin(angle) * dt * 346, enemy.radius);
        if (!enemy.attackHit && distance(enemy, target) < enemy.radius + 12 && canSee(this.metro, enemy, target)) {
          enemy.attackHit = true;
          this.harm(target, def.damage, enemy);
        }
        break;
      case 'chronograph':
        this.sound(enemy, 'zero-clock');
        hazard('slow');
        shot(0, def.damage, 192);
        break;
      case 'riftmaker':
        this.sound(enemy, 'zero-rift');
        hazard('rift');
        break;
      case 'seraph':
        this.sound(enemy, 'zero-seraph');
        if (attack) this.laser(enemy, target, def.damage + 4, 12);
        else for (const offset of [-.44, -.28, 0, .28, .44]) shot(offset);
        break;
      case 'zeroSegment':
        this.sound(enemy, 'zero-segment', .92 + attack * .12);
        if (attack === 0) this.laser(enemy, target, def.damage, 8);
        else if (attack === 1) for (const offset of [-.30, 0, .30]) shot(offset);
        else hazard('rift');
        break;
      case 'zeroCore':
        if (attack === 0) {
          this.sound(enemy, 'zero-ray');
          this.laser(enemy, target, def.damage, 15);
        } else if (attack === 1) {
          this.sound(enemy, 'zero-volley');
          for (const offset of zeroAngles) shot(offset, attackPhase === 1 ? 17 : 22, 234 + 18 * attackPhase);
        } else if (attack === 2) {
          this.sound(enemy, 'zero-gravity');
          hazard('gravity');
          hazard('rift', { x: enemy.laserEnd.x + Math.cos(angle + Math.PI / 2) * 55,
            y: enemy.laserEnd.y + Math.sin(angle + Math.PI / 2) * 55 });
          for (const offset of [-.36, 0, .36]) shot(offset, 23);
        } else {
          this.sound(enemy, 'zero-storm');
          this.hooks.ring(enemy, 0xff8ad1, 68);
          this.hooks.ring(enemy.laserEnd, 0xff647d, 39);
          if ((distance(enemy, target) < 68 || distance(enemy.laserEnd, target) < 39) && canSee(this.metro, enemy, target)) {
            this.harm(target, def.damage + 2, enemy);
          }
          for (let i = 0; i < 10; i++) shot((i + .5) * TAU / 10, 21, 264);
        }
    }
  }

  private digitalStrike(enemy: Enemy, target: Point, dt: number) {
    const { angle, kind, attack, attackPhase } = enemy;
    const def = enemies[kind];
    const shot = (offset: number, damage: number = def.damage, payload?: ShotSpec['payload']) =>
      this.fire(enemy, angle + offset, damage, 227, kind === 'chorus' || kind === 'avatar', payload);
    if (kind !== 'chorus' && kind !== 'dataClone' && this.silenced(enemy)) {
      this.sound(enemy, 'data-shot', .78);
      shot(0, Math.ceil(def.damage * .77));
      return;
    }
    switch (kind) {
      case 'dataGhost':
        this.sound(enemy, 'data-ghost');
        for (const offset of [-.24, .24]) shot(offset, def.damage, 'silence');
        break;
      case 'phantom':
        if (enemy.visual.strikeAt === this.time) {
          this.sound(enemy, 'data-phantom');
          shot(0);
        }
        if (attack === 1) move(this.metro, enemy, Math.cos(angle + Math.PI / 2) * dt * 247,
          Math.sin(angle + Math.PI / 2) * dt * 247, enemy.radius);
        break;
      case 'archivist':
        this.sound(enemy, 'data-guard');
        for (const offset of [-.25, 0, .25]) shot(offset);
        break;
      case 'dataVirus':
        this.sound(enemy, 'data-virus');
        for (const offset of [-.21, 0, .21]) shot(offset, def.damage, 'silence');
        break;
      case 'projector':
        this.sound(enemy, 'data-projection');
        if (!this.projectCopy(enemy, 'dataClone', 0, enemy.room)) shot(0);
        break;
      case 'interceptor':
        this.sound(enemy, 'data-jam');
        this.hooks.ring(enemy.laserEnd, 0xd8a0ff, 37);
        if (distance(enemy.laserEnd, target) < 37 && canSee(this.metro, enemy, target) && target !== this.hooks.lure()) {
          this.hooks.damp(2.4);
          this.harm(target, def.damage, enemy);
        }
        break;
      case 'singular':
        this.sound(enemy, 'data-gravity');
        this.hooks.ring(enemy, 0xdabaff, 102);
        if (distance(enemy, target) < 102 && canSee(this.metro, enemy, target) && target !== this.hooks.lure()) {
          const aim = Math.atan2(enemy.y - target.y, enemy.x - target.x);
          this.hooks.pullPlayer(Math.cos(aim) * 48, Math.sin(aim) * 48);
          if (distance(enemy, target) < 71) this.harm(target, def.damage, enemy);
        }
        shot(0);
        break;
      case 'avatar':
        this.sound(enemy, 'data-avatar');
        if (attack === 0) for (const offset of [-.37, -.19, 0, .19, .37]) shot(offset);
        else this.laser(enemy, target, def.damage + 3, 10);
        break;
      case 'dataClone':
        if (distance(enemy, target) < 31) {
          this.hooks.ring(enemy, 0xb9f9ff, 22);
          this.damage(enemy, enemy.hp, this.time);
        }
        break;
      case 'chorusVoice':
        this.sound(enemy, 'data-voice', attack ? 1.15 : .84);
        if (attack) this.laser(enemy, target, def.damage + 3, 9);
        else for (const offset of [-.28, 0, .28]) shot(offset, def.damage, 'silence');
        break;
      case 'chorus':
        if (attack === 0) {
          this.sound(enemy, 'chorus-beam');
          this.laser(enemy, target, def.damage, 14);
        } else if (attack === 1) {
          this.sound(enemy, attackPhase ? 'chorus-merge' : 'chorus-copy');
          if (attackPhase === 0) this.projectCopy(enemy, 'dataClone', 0, enemy.room);
          for (const offset of attackPhase === 2 ? [-.86, -.63, -.42, -.21, 0, .21, .42, .63, .86] : [-.62, -.31, 0, .31, .62]) {
            shot(offset, def.damage - 8, 'silence');
          }
        } else {
          this.sound(enemy, 'chorus-pulse');
          const radius = attackPhase === 2 ? 52 : 40;
          this.hooks.ring(enemy.laserEnd, 0xf3b5ff, radius);
          if (distance(enemy.laserEnd, target) < radius && target !== this.hooks.lure()) {
            this.harm(target, def.damage + 2, enemy);
            this.hooks.damp(1.7);
          }
          if (attackPhase === 2) for (const offset of [-.5, 0, .5]) shot(offset, 18);
        }
    }
  }

  private industrialStrike(enemy: Enemy, player: Point) {
    const { kind, angle, attack } = enemy;
    const def = enemies[kind];
    const hit = (radius: number, power = def.damage) => {
      if (distance(enemy, player) < radius && canSee(this.metro, enemy, player)) this.harm(player, power, enemy);
    };
    switch (kind) {
      case 'welder':
      case 'laserDeck':
        this.sound(enemy, kind === 'welder' ? 'mill-weld' : 'mill-laser');
        this.laser(enemy, player, def.damage, kind === 'welder' ? 16 : 11);
        return;
      case 'breaker':
      case 'disposer': {
        const radius = coastRadius(enemy);
        this.sound(enemy, kind === 'breaker' ? 'mill-press' : 'mill-crush');
        this.hooks.ring(enemy, def.tint, radius);
        if (kind === 'breaker') this.hooks.collapseCover(enemy, radius);
        hit(radius);
        return;
      }
      case 'repair': {
        const target = this.repairTarget(enemy);
        this.sound(enemy, 'mill-repair');
        if (target) {
          target.hp = Math.min(eliteHealth(enemies[target.kind].hp, target.elite), target.hp + 20);
          this.hooks.beam(enemy, target, 0x84f8d7);
          this.hooks.ring(target, 0x84f8d7, 18);
        } else this.fire(enemy, angle, def.damage, 175);
        return;
      }
      case 'assembler':
      case 'replicator':
        this.sound(enemy, kind === 'assembler' ? 'mill-servos' : 'mill-cast');
        if (!this.manufacture(enemy, kind === 'assembler' ? 'ironSentry' : 'ironMite', kind === 'assembler' ? 1 : 2)) {
          this.fire(enemy, angle, def.damage, 210, true);
        }
        return;
      case 'magnetGuard':
        this.sound(enemy, 'mill-magnet');
        this.hooks.ring(enemy, def.tint, def.range);
        if (distance(enemy, player) < def.range && canSee(this.metro, enemy, player)) {
          const direction = Math.atan2(enemy.y - player.y, enemy.x - player.x);
          this.hooks.pullPlayer(Math.cos(direction) * 47, Math.sin(direction) * 47);
          hit(49);
        }
        return;
      case 'ironSentry':
        this.sound(enemy, 'mill-servos', 1.25);
        this.fire(enemy, angle, def.damage, 246);
        return;
      case 'ironMite':
        this.sound(enemy, 'mill-crush', 1.61);
        hit(34);
        return;
      case 'architect':
        if (attack === 0) {
          this.sound(enemy, 'architect-ray');
          this.laser(enemy, player, def.damage + enemy.attackPhase * 3, 15);
        } else if (attack === 1) {
          this.sound(enemy, 'architect-slam');
          this.hooks.ring(enemy, def.tint, coastRadius(enemy));
          hit(coastRadius(enemy));
        } else if (enemy.attackPhase === 1) {
          this.sound(enemy, 'architect-build');
          this.manufacture(enemy, 'ironMite', 2);
          for (const offset of [-.35, 0, .35]) this.fire(enemy, angle + offset, 16, 175, true);
        } else {
          this.sound(enemy, 'architect-surge');
          this.hooks.ring(enemy.laserEnd, 0xff743e, surgeRadius);
          if (distance(enemy.laserEnd, player) < surgeRadius) this.harm(player, 34, enemy);
          for (let i = 0; i < 10; i++) this.fire(enemy, angle + i * TAU / 10, 15, 173, true);
        }
    }
  }

  private strike(enemy: Enemy, player: Point, dt: number) {
    if (Object.hasOwn(zeroEnemies, enemy.kind)) { this.zeroStrike(enemy, player, dt); return; }
    if (Object.hasOwn(dataEnemies, enemy.kind)) { this.digitalStrike(enemy, player, dt); return; }
    if (Object.hasOwn(rotEnemies, enemy.kind)) { this.organicStrike(enemy, player, dt); return; }
    if (Object.hasOwn(ironEnemies, enemy.kind)) { this.industrialStrike(enemy, player); return; }
    const def = enemies[enemy.kind];
    const angle = enemy.angle;
    const report = (shotSounds as Partial<Record<EnemyId, Sound>>)[enemy.kind];
    if (report) this.sound(enemy, report, enemy.kind === 'brute' ? .86 : enemy.kind === 'guard' ? .91 : 1);
    switch (enemy.kind) {
      case 'samurai':
      case 'butcher':
        if (enemy.kind === 'samurai' || enemy.attack === 0) {
          if (enemy.visual.strikeAt === this.time) this.sound(enemy, 'enemy-lunge', enemy.kind === 'samurai' ? 1.24 : .74);
          move(this.metro, enemy, Math.cos(angle) * 299 * dt, Math.sin(angle) * 299 * dt, enemy.radius);
          if (!enemy.attackHit && distance(enemy, player) < enemy.radius + 22 && canSee(this.metro, enemy, player)) {
            enemy.attackHit = true;
            this.harm(player, def.damage + enemy.attackPhase * 3, enemy);
            this.hooks.ring(enemy, def.tint, 26);
          }
          break;
        }
        if (enemy.attack === 1) {
          const radius = butcherArc(enemy.attackPhase);
          this.hooks.ring(enemy, def.tint, radius);
          this.sound(enemy, 'butcher-sweep');
          if (distance(enemy, player) < radius && canSee(this.metro, enemy, player)) this.harm(player, def.damage + 4, enemy);
        } else {
          this.sound(enemy, 'butcher-tech');
          for (const offset of butcherFan(enemy.attackPhase)) this.fire(enemy, angle + offset, def.damage - 3, 224, true);
        }
        break;
      case 'bandit':
        for (const offset of [-0.38, -0.19, 0, 0.19, 0.38]) this.fire(enemy, angle + offset, def.damage, 239);
        break;
      case 'runner':
        this.sound(enemy, 'runner-discharge');
        this.laser(enemy, player, def.damage, 11);
        break;
      case 'smuggler': {
        const point = { x: enemy.x + Math.cos(angle) * 22, y: enemy.y + Math.sin(angle) * 22 };
        this.sound(enemy, 'terminal', 0.85);
        if (!this.active.some(other => other.kind === 'turret' && other.hp > 0) &&
            this.countResidents(enemy.room) < 8 && !blocked(this.metro, point.x, point.y, 8)) {
          const turret = this.spawn('turret', point, enemy.room);
          this.active.push(turret);
          this.sectors.get(enemy.room.id)!.push(turret);
        } else this.fire(enemy, angle, def.damage, 213);
        break;
      }
      case 'turret':
        this.fire(enemy, angle, def.damage, 275);
        break;
      case 'merc':
        for (const offset of [-0.18, 0, 0.18]) this.fire(enemy, angle + offset, def.damage, 190, true);
        break;
      case 'psycho':
        this.hooks.ring(enemy, def.tint, 39);
        if (distance(enemy, player) < 39 && canSee(this.metro, enemy, player)) this.harm(player, def.damage, enemy);
        break;
      case 'cyborg':
        this.sound(enemy, 'enemy-lunge');
        this.hooks.ring(enemy, def.tint, def.range);
        if (distance(enemy, player) < def.range + 5 && canSee(this.metro, enemy, player)) this.harm(player, def.damage, enemy);
        break;
      case 'gunner':
        this.fire(enemy, angle, def.damage, 211);
        break;
      case 'sniper':
        this.sound(enemy, 'sniper-shot');
        this.laser(enemy, player, def.damage, 9);
        break;
      case 'drone':
        if (enemy.attack !== 0) break;
        if (enemy.visual.strikeAt === this.time) this.sound(enemy, 'enemy-rotor');
        move(this.metro, enemy, Math.cos(angle) * 265 * dt, Math.sin(angle) * 265 * dt, 7);
        if (distance(enemy, player) < 16) {
          this.harm(player, def.damage, enemy);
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
          this.sound(enemy, 'warden-laser');
          this.laser(enemy, player, enemy.attackPhase ? 30 : 24, 11);
        } else if (enemy.attack === 2) {
          this.sound(enemy, 'warden-drones');
          for (let port = 0; port < 2 + enemy.attackPhase && this.countResidents(enemy.room) < 7; port++) {
            if (!this.canDeployDrone(enemy, port)) continue;
            const [dx, dy] = dronePorts[port];
            const drone = this.spawn('drone', { x: enemy.x + dx, y: enemy.y + dy }, enemy.room);
            this.active.push(drone);
            this.sectors.get(enemy.room.id)!.push(drone);
          }
        } else {
          this.sound(enemy, 'warden-fan');
          for (const offset of wardenFan[enemy.attackPhase]) {
            this.fire(enemy, angle + offset, def.damage, enemy.attackPhase ? 216 : 171, true);
          }
        }
        enemy.attack = (enemy.attack + 1) % 3;
        break;
    }
  }

  update(player: Point, time: number, dt: number) {
    this.time = time;
    this.tell.clear();
    this.bars.clear();
    if (this.active.some(enemy => enemy.hp > 0 && enemy.radius <= 8 && enemies[enemy.kind].speed)) this.flow.update(this.metro, player, time);
    if (this.active.some(enemy => enemy.hp > 0 && enemy.radius > 8 && enemies[enemy.kind].speed)) this.heavyFlow.update(this.metro, player, time);

    let aimedAttacks = this.active.filter(unit => unit.hp > 0 && unit.state === 'windup' && unit.until > time && aimedThreats.has(unit.kind)).length;
    const aimedLimit = this.metro.biome === 'metro' || this.metro.biome === 'slums' ? 1 : 2;
    for (const enemy of this.active) {
      if (enemy.state === 'dead') {
        const age = time - (enemy.visual.deathAt ?? time);
        const fraction = Math.min(1, age / collapseTime(enemy, this.metro.biome));
        drawEnemyFrame(enemy.sprite, enemy.kind + '-death', enemy.visual.facing, fraction, false);
        const material = enemyMaterial(enemy.kind);
        enemy.sprite.setPosition(Math.round(enemy.x), Math.round(enemy.y)).setAngle(0);
        if (material === 'flight') {
          const landing = this.deathPose(enemy, enemy.room, enemy.visual.facing);
          const fall = Math.min(1, fraction / .75);
          const bounce = Math.sin(Math.max(0, fraction - .75) * Math.PI * 4);
          enemy.sprite.setPosition(Math.round(Phaser.Math.Linear(enemy.x, landing.x, fall)),
            Math.round(Phaser.Math.Linear(enemy.y - 2, landing.y, fall * fall) - 2 * bounce))
            .setAngle(Math.cos(enemy.angle) * Math.sin(fall * Math.PI) * 24);
        }
        if (material === 'signal') enemy.sprite.setPosition(Math.round(enemy.x + Math.sin(age * 76) * (1 - fraction) * 3), Math.round(enemy.y));
        if (enemy.visual.finish) finishPose(enemy.sprite, enemy.visual.finish, fraction, enemy.sprite.x, enemy.sprite.y, enemyScale(enemy.kind));
        continue;
      }
      const boss = enemy.kind === biomes[this.metro.biome].boss;
      if (enemy.kind === 'dataClone' && (time >= (enemy.expiresAt ?? time + 1) ||
          !this.active.some(other => other.kind !== 'dataClone' && other.hp > 0))) {
        this.damage(enemy, enemy.hp, time);
        continue;
      }
      const def = enemies[enemy.kind];
      const xBefore = enemy.x, yBefore = enemy.y;
      const target = this.opponent(enemy, player);
      const range = distance(enemy, target);
      if (enemy.kind === 'regenerator' && time > enemy.flashUntil + 2.35) {
        enemy.hp = Math.min(eliteHealth(def.hp, enemy.elite), enemy.hp + dt * 9);
      }
      const ratio = enemy.hp / def.hp;
      const zero = Object.hasOwn(zeroEnemies, enemy.kind);
      const phase = enemy.kind === 'zeroCore' ? (ratio <= .23 ? 3 : ratio <= .48 && !this.active.some(unit => unit.kind === 'zeroSegment' && unit.hp > 0) ? 2 : ratio <= .74 ? 1 : 0) : (enemy.kind === 'butcher' || enemy.kind === 'architect' || enemy.kind === 'matriarch' || enemy.kind === 'chorus') ? (ratio < .32 ? 2 : ratio < .67 ? 1 : 0) :
        enemy.kind === 'warden' && ratio < .45 ? 1 : 0;
      const playerVisible = this.onScreen(enemy) && canSee(this.metro, enemy, player);
      const seen = target === player ? playerVisible && !this.sector?.safe : canSee(this.metro, enemy, target);
      if (seen) {
        if (target === player) {
          const last = enemy.lastContact ??= { x: player.x, y: player.y };
          enemy.searched = false;
          last.x = player.x;
          last.y = player.y;
        }
        enemy.trackUntil = time + 2.4;
      } else if (target === player && (enemy.state === 'windup' || enemy.state === 'attack')) {
        enemy.state = 'recover';
        enemy.until = time + def.recovery;
      }
      if (phase > enemy.phase) {
        this.sound(enemy, enemy.kind === 'zeroCore' ? 'zero-transition' : enemy.kind === 'chorus' ? 'chorus-phase' : enemy.kind === 'matriarch' ? 'matriarch-phase' : enemy.kind === 'architect' ? 'architect-surge' : 'warden-phase', enemy.kind === 'butcher' ? 0.73 : 1);
        this.hooks.ring(enemy, enemy.kind === 'matriarch' ? 0x9bfb75 : 0xff238c, 90);
        enemy.phase = phase;
        enemy.visual.phaseAt = time;
        if (enemy.kind === 'zeroCore') {
          enemy.state = 'recover';
          enemy.until = time + .65;
          enemy.exposedUntil = 0;
          enemy.attack = phase === 1 ? 1 : phase;
          if (phase === 1 && !enemy.split) {
            enemy.split = true;
            const ports = [[-64, 31], [64, 31], [0, -49]];
            for (const [pattern, [x, y]] of ports.entries()) {
              this.projectCopy({ x: enemy.x + x, y: enemy.y + y }, 'zeroSegment', pattern, enemy.room);
            }
          }
        }
        if (enemy.kind === 'chorus' && phase === 1 && !enemy.split) {
          enemy.split = true;
          for (const position of [-60, 60]) this.projectCopy({ x: enemy.x + position, y: enemy.y + 32 }, 'chorusVoice', 0, enemy.room);
        }
        if (enemy.kind === 'chorus' && phase === 2) {
          for (const voice of this.active) if (voice.kind === 'chorusVoice' && voice.hp > 0) {
            this.hooks.beam(voice, enemy, 0xd5b5ff);
            this.damage(voice, voice.hp, time);
          }
        }
      }
      if (enemy.knockX || enemy.knockY) {
        move(this.metro, enemy, enemy.knockX * dt, enemy.knockY * dt, enemy.radius);
        const friction = Math.max(0, 1 - dt * 13);
        enemy.knockX = Math.abs(enemy.knockX) < 2 ? 0 : enemy.knockX * friction;
        enemy.knockY = Math.abs(enemy.knockY) < 2 ? 0 : enemy.knockY * friction;
      }
      if (enemy.state === 'idle' && seen && range < (boss ? 365 : 268)) {
        enemy.visual.post = undefined;
        enemy.state = 'chase';
        if (!boss && target === player) this.hooks.report(enemy, 'spot');
      }
      if (enemy.peekFrom && time >= (enemy.retreatUntil ?? 0) && (seen || time >= (enemy.retreatUntil ?? 0)+.92)) {
        enemy.peekFrom = enemy.shelterAt = undefined;
      }
      if (enemy.state === 'recover' && time >= enemy.until) enemy.state = 'chase';
      if (enemy.state === 'chase' && !seen && time >= (enemy.trackUntil ?? 0)) {
        enemy.state = 'idle';
        if (!boss && target === player && enemy.lastContact) this.hooks.report(enemy, 'lost');
      }
      if (enemy.state === 'idle' && def.speed && !boss && enemy.room.kind === 'combat' &&
          inRoom(enemy.room, enemy.x, enemy.y, -.5) && !enemy.knockX && !enemy.knockY) {
        const previous = enemy.visual.post;
        const duty = patrol(this.metro, enemy, time, dt, playerVisible, this.bars, this.hooks.panel, this.remains);
        if (duty === 'inspect' && previous !== enemy.visual.post) {
          enemy.inspected = true;
          if (range < 155) this.hooks.report(enemy, 'body');
          const body = enemy.visual.post?.focus;
          if (body) this.alertAlly(enemy, body, time);
        }
        if (duty === 'watch' && previous !== enemy.visual.post && enemy.room === this.sector &&
            range < 155 && target === player) this.hooks.report(enemy, 'watch');
      }
      if (enemy.state === 'chase') {
        const squad = !boss && enemy.room.kind === 'combat' && target === player && !this.sector?.safe;
        if (squad && seen && !enemy.called && enemy.hp <= eliteHealth(def.hp,enemy.elite)*.65 &&
            (enemy.silencedUntil ?? 0) <= time) {
          enemy.called = true;
          if (this.alertAlly(enemy,player,time)) this.hooks.report(enemy,'backup');
        }
        if (squad && def.speed && !seen && !enemy.searched && enemy.lastContact && distance(enemy,enemy.lastContact) < 12) {
          enemy.searched = true;
          // Sweep one side of the last sighting. No knowledge of the hidden player's new position.
          for (const turn of [1,-1,0]) {
            const a = enemy.angle + turn * (enemy.id%2 ? 1.15 : -1.15);
            const p = {x:enemy.x+Math.cos(a)*32, y:enemy.y+Math.sin(a)*32};
            if (inRoom(enemy.room,p.x,p.y,-.5) && !blocked(this.metro,p.x,p.y,enemy.radius) && canSee(this.metro,enemy,p)) {
              enemy.lastContact = p;
              enemy.trackUntil = time + 1.25;
              break;
            }
          }
        }
        const sight = seen ? target : enemy.lastContact ?? enemy;
        enemy.angle = Math.atan2(sight.y - enemy.y, sight.x - enemy.x);
        if (squad && seen && def.speed && enemy.retreatUntil === undefined && enemy.kind !== 'psycho') {
          const injured = enemy.hp < eliteHealth(def.hp,enemy.elite)*.28 && range < 78;
          const ranged = enemy.kind==='gunner' || enemy.kind==='sniper' || enemy.gang && def.range>100;
          if (injured || ranged && enemy.hp < eliteHealth(def.hp,enemy.elite)*.55 && range < def.range) {
            enemy.retreatUntil = time + .85;
            enemy.shelterAt = findCover(this.metro, enemy, target, this.active, Math.min(42, def.speed*.7));
            if (enemy.shelterAt) enemy.peekFrom = {x:enemy.x, y:enemy.y};
            else if (!injured) enemy.retreatUntil = time;
          }
        }
        const retreat = squad && (seen || !!enemy.shelterAt) && (enemy.retreatUntil ?? 0) > time;
        const breakerHit = enemy.kind === 'breaker' && range < 120 &&
          blocked(this.metro, enemy.x + Math.cos(enemy.angle) * 19, enemy.y + Math.sin(enemy.angle) * 19);
        const precision = aimedThreats.has(enemy.kind);
        if (!retreat && (seen && range <= def.range && (!precision || aimedAttacks < aimedLimit) ||
            breakerHit && !this.sector?.safe && this.onScreen(enemy))) {
          if (precision) aimedAttacks++;
          if (zero) {
            enemy.laserEnd = { x: target.x, y: target.y };
            if (enemy.kind === 'reflection') enemy.attack = this.hooks.pilotAction() === 'dash' ? 1 : 0;
            if (enemy.kind === 'zeroCore') {
              if (phase === 1) enemy.attack = 1;
              this.sound(enemy, 'zero-wind', 1 + phase * .09);
            }
          }
          enemy.state = 'windup';
          enemy.until = time + def.windup * (phase ? 0.85 : 1);
          enemy.attackPhase = phase;
          if (enemy.kind === 'chorus' || enemy.kind === 'interceptor') enemy.laserEnd = { x: target.x, y: target.y };
          if (enemy.kind === 'chorus') this.sound(enemy, 'chorus-wind', 1 + phase * .11);
          if (enemy.kind === 'chorusVoice') enemy.attack = enemy.id % 2;
          if (enemy.kind === 'chimera') enemy.attack = range < 58 ? 0 : 1;
          if (enemy.kind === 'matriarch' || enemy.kind === 'sporebearer') {
            enemy.laserEnd = { x: target.x, y: target.y };
            if (enemy.kind === 'matriarch') this.sound(enemy, 'matriarch-wind', 1 + phase * .1);
          }
          if (enemy.kind === 'architect' && phase > 0 && enemy.attack === 1) enemy.attack = 2;
          if (enemy.kind === 'architect') {
            enemy.laserEnd = { x: target.x, y: target.y };
            this.sound(enemy, 'architect-wind', 1 + phase * .11);
          }
          enemy.lockAt = enemy.until - (enemy.attack === 1 ? 0.40 : 0.30);
          if (this.rayAttack(enemy)) {
            this.sound(enemy, enemy.kind === 'sniper' ? 'sniper-lock' : 'ray-lock', ironRay(enemy) ? .82 : 1);
          } else if (enemy.kind === 'warden' || enemy.kind === 'butcher') {
            this.sound(enemy, 'warden-charge', enemy.kind === 'butcher' ? 0.76 + phase * 0.12 : phase ? 1.24 : 1);
          }
        } else {
          const speed = def.speed * (enemy.slowUntil > time ? 0.58 : 1) *
            (enemy.kind === 'psycho' && ratio < .45 ? 1.28 : phase ? 1 + .21 * phase : enemy.elite ? 1.12 : 1);
          if (speed && retreat && enemy.shelterAt) {
            this.chase(enemy,enemy.shelterAt,false,speed*dt,false);
          } else if (speed && retreat) {
            const back = enemy.angle + Math.PI + (enemy.id%2 ? .4 : -.4);
            move(this.metro,enemy,Math.cos(back)*speed*dt,Math.sin(back)*speed*dt,enemy.radius);
          } else if (speed && !seen && enemy.peekFrom && distance(enemy,enemy.peekFrom)>2 &&
              canSee(this.metro,enemy,enemy.peekFrom) && time < (enemy.retreatUntil ?? 0)+.92) {
            this.chase(enemy,enemy.peekFrom,false,speed*dt,false);
          } else if (speed && seen) {
            // One leads, another approaches on a tangent while both can see the target.
            const flank = squad && range > Math.max(48,def.range+12) && range < 165 &&
              this.active.some(e => e.id < enemy.id && e.room === enemy.room && e.gang === enemy.gang &&
                e.hp > 0 && e.state !== 'idle' && distance(e,enemy) < 85);
            const a = enemy.angle + (enemy.id%2 ? .65 : -.65);
            const side = flank && { x:enemy.x+Math.cos(a)*22, y:enemy.y+Math.sin(a)*22 };
            this.chase(enemy,side && !blocked(this.metro,side.x,side.y,enemy.radius) && canSee(this.metro,enemy,side) ?
              side : target, true, speed * dt, boss);
          } else if (speed && enemy.lastContact) this.chase(enemy,enemy.lastContact,false,speed*dt,boss);
        }
      }
      if (enemy.state === 'windup') {
        if ((enemy.kind === 'warden' && enemy.attack !== 2 || enemy.kind === 'architect' && enemy.attack === 0 || enemy.kind === 'chorus' && enemy.attack === 0) &&
            seen && time < enemy.lockAt) {
          enemy.angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
        }
        if (this.rayAttack(enemy)) {
          this.trace(enemy, enemy.angle, enemy.kind === 'welder' ? 110 : 330);
        }
        if (time >= enemy.until) {
          enemy.state = 'attack';
          enemy.until = time + (enemy.kind === 'drone' ? 0.29 : enemy.kind === 'samurai' ? 0.20 :
            (enemy.kind === 'executor' || enemy.kind === 'reflection' && enemy.attack) && !this.silenced(enemy) ? .26 :
            (enemy.kind === 'phantom' && enemy.attack && !this.silenced(enemy)) ? .23 : enemy.kind === 'stalker' ? .26 : enemy.kind === 'infectedDiver' ? .16 : enemy.kind === 'butcher' && enemy.attack === 0 ? 0.36 : 0);
          enemy.attackHit = false;
          if (enemy.kind === 'drone') enemy.attack = 0;
          enemy.visual.strikeAt = time;
          enemy.visual.strike = enemy.attack;
        } else if (playerVisible) {
          this.drawWarning(enemy, time);
        }
      }
      if (enemy.state === 'attack') {
        this.strike(enemy, target, dt);
        if (time >= enemy.until) {
          enemy.state = 'recover';
          if (enemy.kind === 'butcher') enemy.attack = (enemy.attack + 1) % (phase ? 3 : 2);
          if (enemy.kind === 'architect') enemy.attack = enemy.attack === 0 ? (phase ? 2 : 1) : 0;
          if (enemy.kind === 'phantom' || enemy.kind === 'avatar') enemy.attack = 1 - enemy.attack;
          if (enemy.kind === 'chorus') enemy.attack = (enemy.attack + 1) % (phase ? 3 : 2);
          if (enemy.kind === 'matriarch') enemy.attack = (enemy.attack + 1) % 3;
          if (enemy.kind === 'seraph') enemy.attack = 1 - enemy.attack;
          if (enemy.kind === 'zeroCore') {
            enemy.attack = phase === 2 ? (enemy.attack === 0 ? 2 : 0) : (enemy.attack + 1) % (phase === 3 ? 4 : 2);
          }
          enemy.until = time + def.recovery * (enemy.kind === 'zeroCore' ? [1,.99,.87,.70][phase] : enemy.kind === 'butcher' || enemy.kind === 'architect' || enemy.kind === 'matriarch' || enemy.kind === 'chorus' ? 1 - phase * 0.12 : phase ? 0.77 : 1);
          if (boss) enemy.exposedUntil = Math.min(enemy.until, time + .95);
        }
      }
      this.separate(enemy, dt);
      const travelled = Math.hypot(enemy.x - xBefore, enemy.y - yBefore);
      enemy.visual.moving = (enemy.state === 'chase' || enemy.state === 'idle' && !!enemy.visual.post) && def.speed > 0 && travelled > .07;
      if (enemy.visual.moving) {
        enemy.visual.stride = (enemy.visual.stride + travelled / Math.max(15, def.speed / gaitRate[enemy.kind])) % 1;
        enemy.visual.heading = Math.atan2(enemy.y - yBefore, enemy.x - xBefore);
      }
      this.render(enemy, time);
      if (!playerVisible) continue;
      const barY = crown(enemy) - 5;
      if (enemy.gang) this.bars.fillStyle(enemy.gang === 'thorns' ? 0xff63aa : 0xffc478, .88)
        .fillRect(enemy.x - 2, barY - 3, 4, 2);
      if (enemy.elite) this.bars.lineStyle(1, 0xffb629, 0.8).strokeCircle(enemy.x, enemy.y, enemy.radius + 3);
      const maximumHealth = eliteHealth(def.hp, enemy.elite);
      if (enemy.hp < maximumHealth && enemy.kind !== biomes[this.metro.biome].boss) {
        this.bars.fillStyle(0x0b0d17, 0.85).fillRect(enemy.x - 9, barY, 18, 3);
        this.bars.fillStyle(def.tint, 0.9).fillRect(enemy.x - 8, barY + 1, 16 * enemy.hp / maximumHealth, 1);
      }
    }
  }

  private alertAlly(source: Enemy, point: Point, time: number) {
    if ((source.silencedUntil ?? 0) > time || this.sector?.safe) return false;
    const ally = this.active.find(e => e !== source && e.hp > 0 && e.room === source.room && e.gang === source.gang &&
      e.state === 'idle' && enemies[e.kind].speed && distance(source,e) < 148 && canSee(this.metro,e,source));
    if (!ally) return false;
    ally.visual.post = undefined;
    ally.state = 'chase';
    const contact = canSee(this.metro,ally,point) ? point : source;
    ally.lastContact = {x:contact.x,y:contact.y};
    ally.trackUntil = time + 3;
    ally.searched = false;
    return true;
  }

  private chase(enemy: Enemy, target: Point, seen: boolean, step: number, confined: boolean) {
    const direct = (point: Point) => {
      const length = distance(enemy, point);
      if (length < .25) return 0;
      const stride = Math.min(step, length) / length;
      const { x, y } = enemy;
      move(this.metro, enemy, (point.x - x) * stride, (point.y - y) * stride, enemy.radius);
      return Math.hypot(enemy.x - x, enemy.y - y);
    };
    if (confined && !inRoom(enemy.room, target.x, target.y)) return;
    if (!seen) {
      if (canSee(this.metro,enemy,target)) direct(target);
      return;
    }
    const flow = enemy.radius > 8 ? this.heavyFlow : this.flow;
    // A clear shot can pass along edges that a large chassis cannot clear.
    if (direct(target) > .01) return;
    const next = flow.next(enemy);
    if (next && direct(next) > .01) return;
    // Recenter inside a tile to turn past the outside corner of an obstacle.
    direct(center({ x: Math.floor(enemy.x / TILE), y: Math.floor(enemy.y / TILE) }));
  }

  private render(enemy: Enemy, time: number) {
    const { kind, state, visual } = enemy;
    const flying = hovers(kind);
    const boss = kind === biomes[this.metro.biome].boss;
    const moving = visual.moving;
    const strikeAge = time - visual.strikeAt;
    const strikeDuration = boss ? 0.46 : 0.31;
    const hurt = enemy.flashUntil > 0 ? enemy.flashUntil + 0.065 - time : 0;
    const phaseAge = time - visual.phaseAt;
    let clip = moving ? 'move' : 'idle';
    let phase = moving ? visual.stride : time * (flying ? 1.65 : .78) + enemy.id * .17;
    let loop = true;
    if (boss && enemy.phase) clip = moving ? 'hot-move' : 'hot';
    if (boss && phaseAge < 0.54) {
      clip = 'phase';
      phase = phaseAge / 0.54;
      loop = false;
    } else if (state === 'windup') {
      clip = (kind === 'warden' ? wardenAttacks[enemy.attack] : kind === 'zeroCore' ? zeroClips[enemy.attack] : kind === 'chorus' ? chorusClip[enemy.attack] : kind === 'matriarch' ? rotClip[enemy.attack] : kind === 'butcher' || kind === 'architect' ? ['', 'sweep-', 'tech-'][enemy.attack] : '') + 'windup';
      phase = 1 - (enemy.until - time) / (enemies[kind].windup * (enemy.attackPhase ? .85 : 1));
      loop = false;
    } else if (strikeAge < strikeDuration) {
      clip = (kind === 'warden' ? wardenAttacks[visual.strike] : kind === 'zeroCore' ? zeroClips[visual.strike] : kind === 'chorus' ? chorusClip[visual.strike] : kind === 'matriarch' ? rotClip[visual.strike] : kind === 'butcher' || kind === 'architect' ? ['', 'sweep-', 'tech-'][visual.strike] : '') + 'attack';
      phase = strikeAge / strikeDuration;
      loop = false;
    } else if (hurt > 0) {
      clip = 'hurt';
      phase = 1 - hurt / 0.16;
      loop = false;
    }
    const heading = moving && state !== 'windup' && strikeAge >= strikeDuration ? visual.heading : enemy.angle;
    const delta = Phaser.Math.Angle.Wrap(heading - visual.facing * Math.PI / 4);
    if (state === 'windup' || strikeAge < strikeDuration || Math.abs(delta) > Math.PI / 8 + .045) visual.facing = facingOctant(heading);
    drawEnemyFrame(enemy.sprite, kind + '-' + clip, visual.facing, phase, loop);
    poseEnemy(enemy, time, loop, this.phased(enemy, time) ? 0x6786bb : this.silenced(enemy) ? 0xd5adff : enemy.slowUntil > time ? 0x98e7ff :
      this.hooks.infected(enemy.id) ? 0xaaffbc : this.hooks.light?.(enemy)?.tint ?? 0xffffff);
  }

  private deathPose(enemy: Pick<Enemy, 'kind' | 'angle' | 'x' | 'y'>, room: Room, facing: number, finish?: Finish): RemainsCheckpoint {
    const { kind } = enemy;
    let { x, y } = enemy;
    if (enemyMaterial(kind) === 'flight') {
      const landing = { x: x + Math.cos(enemy.angle) * 10, y: y + 5 };
      if (!blocked(this.metro, landing.x, landing.y, enemies[kind].radius)) ({ x, y } = landing);
    }
    const summoned = summonedKinds.has(kind) && (this.metro.biome !== 'metro' || room.kind === 'boss');
    return { kind, x, y, facing, finish, summoned: summoned || undefined };
  }

  private leaveRemains(record: RemainsCheckpoint, sprite?: Phaser.GameObjects.Image) {
    if (record.summoned && this.remains.filter(item => item.record.summoned).length >= MAX_SUMMONED_REMAINS) {
      const first = this.remains.findIndex(item => item.record.summoned);
      this.remains[first].sprite.destroy();
      this.remains.splice(first, 1);
    }
    const { x, y, kind, facing } = record;
    sprite ??= this.scene.add.image(x, y, '__MISSING');
    drawEnemyFrame(sprite, kind + '-death', facing, 1, false);
    sprite.setPosition(Math.round(x), Math.round(y)).setOrigin(.5, .61).setScale(enemyScale(kind)).setAngle(0)
      .setDepth(5.5).setAlpha(1).setVisible(false);
    sprite.setTint(this.hooks.light?.(record)?.tint ?? 0xffffff);
    if (record.finish) finishPose(sprite, record.finish, 1, sprite.x, sprite.y, enemyScale(kind));
    this.remains.push({ record, sprite });
  }

  private settleDeath(enemy: Enemy) {
    if (enemy.kind === 'dataClone') enemy.sprite.destroy();
    else this.leaveRemains(this.deathPose(enemy, enemy.room, enemy.visual.facing, enemy.visual.finish), enemy.sprite);
    this.awakeUntil.delete(enemy);
  }

  private separate(enemy: Enemy, dt: number) {
    if (enemy.kind === 'dataClone') return;
    for (const other of this.active) {
      if (other.kind === 'dataClone' || other.id >= enemy.id || other.state === 'dead') continue;
      const dx = enemy.x - other.x;
      const dy = enemy.y - other.y;
      const gap = Math.hypot(dx, dy);
      if (gap >= enemy.radius + other.radius || gap < 0.1) continue;
      move(this.metro, enemy, dx / gap * dt * 45, dy / gap * dt * 45, enemy.radius);
    }
  }

  private drawVector(enemy: Enemy, angle: number, length: number, width: number, alpha: number) {
    const x = enemy.x + Math.cos(angle) * length, y = enemy.y + Math.sin(angle) * length;
    if (width > 1) this.tell.lineStyle(width, 0xff5267, alpha * .24).lineBetween(enemy.x, enemy.y, x, y);
    this.tell.lineStyle(2, 0xff806f, alpha).lineBetween(enemy.x, enemy.y, x, y);
  }

  private digitalRay(enemy: Enemy) {
    return enemy.kind === 'zeroCore' && enemy.attack === 0 ||
      !this.silenced(enemy) && (enemy.kind === 'seraph' && enemy.attack === 1 || enemy.kind === 'zeroSegment' && enemy.attack === 0) ||
      enemy.kind === 'chorus' && enemy.attack === 0 ||
      !this.silenced(enemy) && (enemy.kind === 'avatar' || enemy.kind === 'chorusVoice') && enemy.attack !== 0;
  }

  private rayAttack(enemy: Enemy) {
    return this.digitalRay(enemy) || ironRay(enemy) || enemy.kind === 'sniper' || enemy.kind === 'runner' ||
      enemy.kind === 'warden' && enemy.attack === 1;
  }

  private drawRayWarning(enemy: Enemy, strength: number, width: number) {
    const { x, y } = enemy;
    const dx = enemy.laserEnd.x - x;
    const dy = enemy.laserEnd.y - y;
    const distance = Math.hypot(dx, dy);
    const tell = this.tell;
    if (distance > 1) {
      tell.lineStyle(width * 2, 0xffb629, .06 + strength * .07)
        .lineBetween(x, y, enemy.laserEnd.x, enemy.laserEnd.y);
      tell.lineStyle(2, 0xffcb71, strength).beginPath();
      const offset = Math.min(enemy.radius, distance / 2);
      for (let gap = offset; gap < distance; gap += 15) {
        const start = gap / distance;
        const end = Math.min(gap + 9, distance) / distance;
        tell.moveTo(x + dx * start, y + dy * start).lineTo(x + dx * end, y + dy * end);
      }
      tell.strokePath();
    }
    // The marker follows the shooter so the source is readable from the edge of a room.
    const py = Math.max(this.scene.cameras.main.worldView.top + 2, crown(enemy) - 22), px = Math.round(x);
    this.bars.fillStyle(0x151019, .95).fillTriangle(px, py - 1, px - 8, py + 12, px + 8, py + 12);
    this.bars.lineStyle(1, 0xffcb71, Math.max(.8, strength)).strokeTriangle(px, py - 1, px - 8, py + 12, px + 8, py + 12);
    this.bars.fillStyle(0xffe6ad, .98).fillRect(px - 1, py + 3, 2, 4).fillRect(px - 1, py + 9, 2, 1);
  }

  private field({ x, y }: Point, radius: number, edge: number, alpha: number, fill = edge, width = 2) {
    const path = this.tell.fillStyle(fill, .11).lineStyle(width, edge, alpha).beginPath().moveTo(x + radius, y);
    for (let i = 1; i < ring.length; i++) path.lineTo(x + ring[i].x * radius, y + ring[i].y * radius);
    path.closePath().fillPath().strokePath();
  }

  private drawWarning(enemy: Enemy, time: number) {
    const urgency = 1 - Math.min(1, (enemy.until - time) / enemies[enemy.kind].windup);
    const alpha = 0.48 + urgency * 0.39;
    const color = 0xff5267;
    const tell = this.tell;
    const locked = enemy.kind !== 'warden' || time >= enemy.lockAt;
    const muzzle = enemy.kind === 'warden' ? 25 : 14;
    const mx = Math.round(enemy.x + Math.cos(enemy.angle) * muzzle);
    const my = Math.round(enemy.y + Math.sin(enemy.angle) * muzzle);
    this.bars.fillStyle(0xffe6ad, alpha).fillRect(mx - 1, my - 1, 3, 3);
    if (this.rayAttack(enemy)) {
      const width = enemy.kind === 'welder' ? 16 : enemy.kind === 'architect' || enemy.kind === 'zeroCore' ||
        enemy.kind === 'chorus' ? 15 : enemy.kind === 'sniper' ? 9 : 11;
      this.drawRayWarning(enemy, locked ? alpha : alpha * .7, width);
    } else if (enemy.kind === 'zeroCore' || !this.silenced(enemy) && Object.hasOwn(zeroEnemies, enemy.kind)) {
      if (enemy.kind === 'executor' || enemy.kind === 'reflection' && enemy.attack === 1) {
        this.drawVector(enemy, enemy.angle, 95, 22, alpha);
      } else if (enemy.kind === 'zeroCore' && enemy.attack === 3) {
        this.field(enemy, 68, color, alpha);
        this.field(enemy.laserEnd, 39, color, alpha);
        for (let i = 0; i < 10; i++) this.drawVector(enemy, enemy.angle + (i + .5) * TAU / 10, 70, 1, alpha);
      } else if (enemy.kind === 'riftmaker' || enemy.kind === 'chronograph' || enemy.kind === 'singularity' ||
          enemy.kind === 'zeroSegment' && enemy.attack === 2 || enemy.kind === 'zeroCore' && enemy.attack === 2) {
        const radius = enemy.kind === 'riftmaker' || enemy.kind === 'zeroSegment' ? 25 : 39;
        this.field(enemy.laserEnd, radius, color, alpha);
        if (enemy.kind === 'zeroCore') for (const offset of [-.36, 0, .36]) this.drawVector(enemy, enemy.angle + offset, 74, 1, alpha);
      } else {
        const offsets = enemy.kind === 'zeroCore' ? zeroAngles : enemy.kind === 'reflection' ? [-.13,.13] : [-.33,0,.33];
        for (const offset of offsets) this.drawVector(enemy, enemy.angle + offset, 65, 1, alpha);
      }
    } else if (!this.silenced(enemy) && (enemy.kind === 'interceptor' || enemy.kind === 'singular') ||
        enemy.kind === 'chorus' && enemy.attack === 2) {
      const point = enemy.kind === 'singular' ? enemy : enemy.laserEnd;
      const radius = enemy.kind === 'singular' ? 102 : enemy.kind === 'interceptor' ? 37 : enemy.attackPhase === 2 ? 52 : 40;
      this.field(point, radius, color, alpha, 0xd29aff);
      if (enemy.kind === 'chorus' && enemy.attackPhase === 2) {
        for (const offset of [-.5, 0, .5]) this.drawVector(enemy, enemy.angle + offset, 74, 1, alpha);
      }
    } else if (enemy.kind === 'chorus' && enemy.attack === 1) {
      for (const offset of [-.63, -.31, 0, .31, .63]) this.drawVector(enemy, enemy.angle + offset, 77, 1, alpha);
    } else if (enemy.kind === 'sporebearer' || (enemy.kind === 'matriarch' && enemy.attack === 1)) {
      const point = enemy.laserEnd;
      const radius = enemy.kind === 'sporebearer' ? 37 : enemy.attackPhase === 2 ? 49 : 40;
      this.field(point, radius, 0xffab68, alpha, 0xc8fa66);
      if (enemy.kind === 'matriarch' && enemy.attackPhase === 2) {
        for (const offset of [-.4, 0, .4]) this.drawVector(enemy, enemy.angle + offset, 67, 1, alpha);
      }
    } else if (enemy.kind === 'stalker' || enemy.kind === 'infectedDiver' || (enemy.kind === 'matriarch' && enemy.attack === 0)) {
      const length = enemy.kind === 'matriarch' ? tentacleRange : enemy.kind === 'stalker' ? 103 : 50;
      this.drawVector(enemy, enemy.angle, length, enemy.kind === 'matriarch' ? tentacleWidth * 2 : 25, alpha);
    } else if (enemy.kind === 'matriarch' || (enemy.kind === 'chimera' && enemy.attack === 1)) {
      const fan = enemy.kind === 'chimera' ? [-.4, -.2, 0, .2, .4] : bossFan(enemy.attackPhase);
      for (const offset of fan) this.drawVector(enemy, enemy.angle + offset, 75, 1, alpha);
      if (enemy.kind === 'matriarch' && enemy.attackPhase) {
        for (const [dx, dy] of dronePorts.slice(0, 2)) tell.lineStyle(2, 0xb1ff83, alpha).strokeCircle(enemy.x + dx, enemy.y + dy, 13);
      }
    } else if (enemy.kind === 'regenerator' || enemy.kind === 'rotMite' || enemy.kind === 'chimera') {
      const radius = enemy.kind === 'regenerator' ? 59 : enemy.kind === 'rotMite' ? 34 : 64;
      this.field(enemy, radius, color, alpha);
    } else if (enemy.kind === 'architect' || enemy.kind === 'breaker' || enemy.kind === 'disposer' || enemy.kind === 'magnetGuard') {
      if (enemy.kind === 'architect' && enemy.attack === 2 && enemy.attackPhase === 1) {
        for (const [dx, dy] of dronePorts) {
          tell.lineStyle(2, 0xffc478, alpha).strokeCircle(enemy.x + dx, enemy.y + dy, 13);
        }
        for (const offset of [-.35, 0, .35]) {
          tell.lineStyle(2, color, alpha).lineBetween(enemy.x, enemy.y,
            enemy.x + Math.cos(enemy.angle + offset) * 65, enemy.y + Math.sin(enemy.angle + offset) * 65);
        }
      } else {
        const surge = enemy.kind === 'architect' && enemy.attack === 2;
        const point = surge ? enemy.laserEnd : enemy;
        const radius = surge ? surgeRadius : enemy.kind === 'magnetGuard' ? enemies.magnetGuard.range : coastRadius(enemy);
        this.field(point, radius, color, alpha);
        if (surge) {
          for (let i = 0; i < 10; i++) {
            const angle = enemy.angle + i * TAU / 10;
            tell.lineStyle(1, color, alpha).lineBetween(enemy.x, enemy.y,
              enemy.x + Math.cos(angle) * 52, enemy.y + Math.sin(angle) * 52);
          }
        }
      }
    } else if (enemy.kind === 'repair' && this.repairTarget(enemy)) {
      const target = this.repairTarget(enemy)!;
      tell.lineStyle(1, 0x77ffe4, alpha).lineBetween(enemy.x, enemy.y, target.x, target.y);
    } else if (enemy.kind === 'butcher' || enemy.kind === 'samurai') {
      if (enemy.kind === 'butcher' && enemy.attack === 1) {
        const radius = butcherArc(enemy.attackPhase);
        this.field(enemy, radius, color, alpha);
      } else {
        const offsets = enemy.kind === 'butcher' && enemy.attack === 2 ? butcherFan(enemy.attackPhase) : [0];
        for (const offset of offsets) {
          const angle = enemy.angle + offset;
          const range = enemy.kind === 'samurai' ? 78 : 130;
          const x = enemy.x + Math.cos(angle) * range;
          const y = enemy.y + Math.sin(angle) * range;
          if (offsets.length === 1) tell.lineStyle(2 * (enemy.radius + 22), color, alpha * .20).lineBetween(enemy.x, enemy.y, x, y);
          tell.lineStyle(2, color, alpha).lineBetween(enemy.x, enemy.y, x, y);
        }
      }
    } else if (enemy.kind === 'warden' && enemy.attack === 2) {
      let capacity = 7 - this.countResidents(enemy.room);
      for (let port = 0; port < 2 + enemy.attackPhase && capacity > 0; port++) {
        if (!this.canDeployDrone(enemy, port)) continue;
        const [dx, dy] = dronePorts[port];
        tell.fillStyle(0xffb629, 0.18).fillCircle(enemy.x + dx, enemy.y + dy, 11);
        tell.lineStyle(1, 0xffb629, alpha).strokeCircle(enemy.x + dx, enemy.y + dy, 11);
        capacity--;
      }
    } else if (enemy.kind === 'warden') {
      for (const offset of wardenFan[enemy.attackPhase]) {
        const angle = enemy.angle + offset;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        tell.lineStyle(locked ? 2 : 1, color, locked ? alpha : alpha * 0.55)
          .lineBetween(enemy.x + dx * 23, enemy.y + dy * 23, enemy.x + dx * 69, enemy.y + dy * 69);
        tell.lineStyle(1, 0xffb089, alpha).lineBetween(enemy.x + dx * 73, enemy.y + dy * 73,
          enemy.x + dx * 82, enemy.y + dy * 82);
      }
    } else if (enemy.kind === 'cyborg' || enemy.kind === 'brute' || enemy.kind === 'psycho') {
      const radius = enemy.kind === 'cyborg' ? 27 : enemy.kind === 'psycho' ? 39 : 36;
      this.field(enemy, radius, color, alpha, color, 1);
    }
  }
}
