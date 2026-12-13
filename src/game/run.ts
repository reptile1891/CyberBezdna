import { rotEnemies } from './data/rot-gear';
import { cases, type Evidence } from './data/leads';
import { planLandmark, visitPlace } from './landmarks';
import { shift, shiftKey, shiftRewards } from './data/second-shift';
import { lines, lineProgress } from './data/metro-lines';
import { distress } from './data/residents';
import { Range, rangeMap, type Trial } from './range';
import { DistrictPulse } from './district-pulse';
import { CarryPose, type CarryAction } from './carry-pose';
import { DiverShadow } from './diver-shadow';
import { buildWidth, SuitTrim } from './identity';
import { bond, voices } from './data/contacts';
import { divers, hunters } from './data/outcasts';
import { variants, findVariant, type Variant } from './variants';
import { Encounters } from './encounters';
import { planOuting, gap } from './outings';
import { oddity, type Oddity } from './data/oddities';
import { LastStand } from './last-stand';
import { remembered, localNews, shopTalk, type City } from './city';
import { Incidents } from './incidents';
import { intercept, type Report } from './data/airwaves';
import { Echo, locateEcho } from './echo';
import { Fixtures } from './fixtures';
import { collapse, finishFor } from './finishes';
import { DiverTech, hasCuffs } from './diver-tech';
import { credit, telemetry, type Attacker } from './telemetry';
import { paintAccess } from './wayfinding';
import { reloadCue, reloadPose, weaponFeel } from './weapon-feel';
import { BattleTraces } from './battle-traces';
import { LivingRoom } from './living-room';
import { leaveRecorder, LostRecorder } from './group17';
import { lostLine } from './data/descent';
import { Soundscape } from './soundscape';
import { enemyMaterial } from './enemy-look';
import type { Ambience, Music } from './audio';
import Phaser from 'phaser';
import { campaign, depthOf, depths, expeditionBossReward, contractEnemy, contractSupply, diveKits, expeditionProgress, rareWeapons } from './expedition';
import type { ExpeditionPlan, ExpeditionProgress } from './expedition';
import { EntryGuide, lessonLength } from './entry-guide';
import type { LessonAction } from './entry-guide';
import { depthTip, terminalDurations, terminalGuide } from './mechanics-guide';
import type { TipId } from './mechanics-guide';
import type { EndingId } from './data/finales';
import type { Moment } from './data/story';
import type { Audio, Sound } from './audio';
import { animate } from './animation';
import { biomes } from './biomes';
import type { BiomeId } from './biomes';
import { Anomalies } from './anomalies';
import { NetworkGrid } from './network-grid';
import { Colony } from './colony';
import { Industry } from './industry';
import { animateLoot, opening, startOpening } from './loot-art';
import { deviceFrame, deviceState, paintControl, paintDevice } from './device-art';
import type { Loot, LootKind } from './loot-art';
import { classicWeapons, clinicCosts, consumables, enemies, implants, supplies, weapons } from './catalog';
import type { EnemyId, ClinicImplantId, ConsumableId, ImplantId, Pouch, SupplyService, WeaponId } from './catalog';
import { availableImplants, biomeGear, weaponPartners } from './gear-pools';
import { Combat, Projectiles } from './combat';
import type { DamageSource, Gun, Target } from './combat';
import { shotArt } from './combat-art';
import type { Controls } from './controls';
import { bossBraced, bossExposed, EnemyForce } from './enemies';
import type { Enemy } from './enemies';
import { facingOctant } from './enemy-art';
import { Effects } from './fx';
import { blocked, canSee, move } from './motion';
import { Scenery } from './scenery';
import { center, generateMetro, shiftSites, inRoom, randomFrom, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { Hud, RunView, View } from '../ui/view';
import type { RunCheckpoint, RunOutcome } from './checkpoint';
import { sameTarget, type MapSite, type MapTarget } from './survey-route';
import { WeaponEffects } from './weapon-effects';
import { Security } from './security';
import { copyFacilities, makeStock, planFacilities, prepareFacilityRoom, restockPrice, retainsRoute } from './facilities';
import type { Clinic, Facility, Merchant, MerchantOffer } from './facilities';
import { copyEvents, DUPLICATE_EVENT_IMPLANT_CREDITS, eventDefinition, EventFlow, planEvents } from './expedition-events';
import type { ExpeditionEvent } from './expedition-events';
import type { EventCost, EventOutcome, EventReward, EventSprite } from './data/events';
import { CALIBRATION_COST } from './cybernetics';
import { records } from './data/records';
import type { MobileDisplay } from '../ui/mobile';
import { classicArtRequested, metroPilotRequested, worldArtRequested } from '../ui/mobile';
import { metroPilotTrainBay } from './metro-pilot-decor';
import { installStation } from './metro-station';
import type { StationPlacement } from './data/metro-station';
import { installArchitecture, roomLoot } from './architecture';
import { architectureBiomes } from './data/architecture';
import type { ArchitecturePlacement } from './data/architecture';

export interface RunOptions {
  trial?: Trial;
  seed: number;
  checkpoint?: RunCheckpoint;
  biome?: BiomeId;
  plan?: ExpeditionPlan;
  carry?: Pick<RunCheckpoint, 'telemetry' | 'id' | 'hp' | 'maxHp' | 'pouch' | 'credits' | 'cores' | 'kills' |
    'elapsed' | 'expedition' | 'guns' | 'activeSlot' | 'combat' | 'abilityAt' | 'dashAt' | 'abilityDuration' | 'dashDuration'>;
  view: View;
  controls: Controls;
  audio: Audio;
  mobile: MobileDisplay;
}

const DASH_TIME = 0.20;
const DEATH_ANIMATION = 0.65;
const MAX_HEALTH = 100;
const SAVE_INTERVAL = 8;
const TECHNICAL_STYLES = [1, 3, 4, 7, 9, 10, 11];
const DISTANCE = gap;
const bloodCost = (id: WeaponId) => Math.min(5, Math.max(1, Math.round(weapons[id].interval * 7)));
const ready = (time: number, when: number, cooldown: number) =>
  Math.round(100 * Phaser.Math.Clamp(1 - (when - time) / cooldown, 0, 1));

function bossMove(boss: Enemy) {
  const phase = boss.attackPhase;
  switch (boss.kind) {
    case 'zeroCore': return ['Луч ядра', 'Развёртка залпа', 'Сдвиг пространства', 'Аварийный сброс'][boss.attack];
    case 'chorus': return ['Луч ХОРА', 'Залп проекций', 'Слияние процессов'][boss.attack];
    case 'matriarch': return ['Удар щупальцами', 'Выброс кислоты', phase ? 'Выводок и залп' : 'Органический залп'][boss.attack];
    case 'architect': return ['Лазерный рез', 'Удар манипуляторов', phase === 1 ? 'Печать дронов' : 'Аварийный сброс'][boss.attack];
    case 'butcher': return ['Кинжальный рывок', 'Хирургический разрез', 'Шов разрыва'][boss.attack];
    default: return ['Веерный залп', 'Лазер', 'Вызов дронов'][boss.attack];
  }
}

export class Run extends Phaser.Scene implements RunView {
  expeditionId = '';
  mapPin?: number;
  private destination?: MapTarget;
  expedition!: ExpeditionProgress;
  private get dive() { return this.expedition.plan.mode === 'dive'; }
  private get condition() { return this.expedition.plan.condition; }
  telemetry = telemetry();
  get supplies() { return this.pouch; }
  surveyed(p:Point) { return this.scenery.hasSurveyed(p); }
  get seed() { return this.options.seed; }
  metro!: Metro;
  player!: Point;
  private readonly spentMedStations = new Set<number>();
  facilities: Facility[] = [];
  paused = false;
  credits = 0;
  cores = 0;
  kills = 0;
  elapsed = 0;
  private options!: RunOptions;
  private sceneReady = false;
  private room!: Room;
  private nextHud = 0;
  private nextSave = 0;
  private nextAudio = 0;
  private stepDistance = 0;
  private foot = 0;
  private battleUntil = 0;
  private threatAudio = 0;
  private random!: () => number;
  private rig!: DiverTech;
  private pilot!: Phaser.GameObjects.Image;
  private pilotLegs!: Phaser.GameObjects.Image;
  private walkAngle = 0;
  private stride = 0;
  private walking = false;
  private resting = 0;
  private restAim = 0;
  private firedAt = -Infinity;
  private hurtAt = -Infinity;
  private death?: { clock: number; reveal: () => void };
  private pilotShadow!: Phaser.GameObjects.Image;
  private cast?: DiverShadow;
  private trim?: SuitTrim;
  private heldWeapon!: Phaser.GameObjects.Image;
  private hands!: CarryPose;
  private lootMarker!: Phaser.GameObjects.Image;
  private firedWeapon?: WeaponId;
  private aimMark!: Phaser.GameObjects.Graphics;
  private scenery!: Scenery;
  private living!: LivingRoom;
  private recorder?: LostRecorder;
  private soundscape!: Soundscape;
  private projectiles!: Projectiles;
  private force!: EnemyForce;
  private fx!: Effects;
  private past!: City;
  private fixtures!: Fixtures;
  private traces!: BattleTraces;
  private combat!: Combat;
  private weaponEffects!: WeaponEffects;
  private security?: Security;
  private encounters!: Encounters;
  private pulse!: DistrictPulse;
  private industry?: Industry;
  private colony?: Colony;
  private network?: NetworkGrid;
  private anomalies?: Anomalies;
  private pilotEcho!: Phaser.GameObjects.Image;
  private markers = new Map<Loot, Phaser.GameObjects.Image>();
  private terminalMarker!: Phaser.GameObjects.Image;
  private exploration!: EventFlow;
  private readonly trains = new Map<number, {
    sprite: Phaser.GameObjects.Image;
    bay?: ReturnType<typeof metroPilotTrainBay>;
  }>();
  private droneSprites: Phaser.GameObjects.Image[] = [];
  private guns!: Gun[];
  private loot: Loot[] = [];
  private activeSlot = 0;
  private hp = MAX_HEALTH;
  private maxHp = MAX_HEALTH;
  private pouch: Pouch = { medkit: 0, jammer: 0 };
  private aim = 0;
  private dashAt = 0;
  private dashDuration = 1.3;
  private dashEnd = 0;
  private dashDirection = 0;
  private dashTrailAt = 0;
  private abilityAt = 0;
  private abilityDuration = 8.5;
  private protectedUntil = 0;
  private diagnostic = '';
  private diagnosticAt = 0;
  private echo?: Echo;
  private strange?: Oddity;
  private incidents!: Incidents;
  private nextIntercept = 0;
  private lastReport?: Report;
  private nearby?: Loot;
  private farewell?: LastStand;
  private bossDown = false;
  private lesson?: EntryGuide;
  private lessonAim = 0;
  private sawAutomaticReload = false;
  private sawHostileRay = false;
  private touchCamera = false;
  private ended = false;
  private metroPilot = false;
  private station?: StationPlacement;
  private architecture?: ArchitecturePlacement[];

  private range?: Range;
  get results() { return this.range?.results; }
  get trial() { return this.options.trial; }

  constructor(key='run') { super(key); }

  init(options: RunOptions) {
    this.options = options;
    this.range = undefined;
    this.recorder = undefined;
    this.mapPin = options.checkpoint?.mapPin;
    this.destination = options.checkpoint?.routeSite;
    this.expeditionId = options.checkpoint?.id ?? options.carry?.id ?? crypto.randomUUID?.() ??
      (Date.now().toString(36) + '-' + options.seed.toString(36) + '-' + Math.random().toString(36).slice(2));
    this.telemetry = structuredClone(options.checkpoint?.telemetry ?? options.carry?.telemetry ?? telemetry());
    this.expedition = options.checkpoint?.expedition ?? options.carry?.expedition ?? expeditionProgress(options.plan ?? campaign);
    if (options.carry) this.expedition.relays = 0;
    this.past = this.dive ? remembered([]) : options.view.stats.city ?? remembered(options.view.stats.history);
    this.metro = options.trial ? rangeMap() : generateMetro(options.seed, options.checkpoint?.biome ?? options.biome ?? this.expedition.plan.biome, this.expedition.plan.line, this.expedition.plan.extended);
    const oldGate = options.checkpoint?.routeGate;
    if (oldGate && !this.destination) this.destination = { kind: oldGate === 'entry' ? 'evac' : 'exit', roomId: this.metro[oldGate].id };
    if (!this.dive) {
      this.telemetry.city ??= structuredClone(this.past);
      this.telemetry.city.districts[this.metro.biome] ??= {};
    }
    if (options.checkpoint && !options.checkpoint.expedition) {
      this.expedition.relays = options.checkpoint.rooms.filter(room => room.relay === 'online').length;
      this.expedition.bosses = depths.slice(0, depths.indexOf(this.metro.biome) + Number(options.checkpoint.bossDown));
    }
    const savedStation = options.checkpoint?.station;
    const requested = worldArtRequested || (metroPilotRequested ? this.metro.biome === 'metro' :
      !classicArtRequested && options.view.settings.art === 'authored');
    const newArt = !options.trial && architectureBiomes.includes(this.metro.biome) && requested;
    const savedArt = !!savedStation || !!options.checkpoint?.architecture;
    this.metroPilot = !!options.trial || savedArt || newArt && (!options.checkpoint || metroPilotRequested || worldArtRequested);
    options.mobile.useMetroPilot(this.metroPilot);
    this.facilities = options.trial ? [] : options.checkpoint ? copyFacilities(options.checkpoint.facilities ?? []) : planFacilities(this.metro);
    for (const room of this.metro.rooms) prepareFacilityRoom(room, this.facilities);
    if (this.expedition.plan.extended) {
      const known = this.expedition.signals ??= [];
      shiftSites(this.metro).forEach((room,i) => {
        if (!known.includes(shiftKey(this.metro.biome, i))) room.shiftNode = i;
      });
    }
    this.trains.clear();
    const sites = options.trial ? [] : options.checkpoint ? copyEvents(options.checkpoint.events ?? []) : planEvents(this.metro);
    const trainRoom = sites.find(site => site.id === 'last-train')?.roomId;
    this.station = savedStation || this.metroPilot && !options.trial && !options.checkpoint && this.metro.biome === 'metro'
      ? installStation(this.metro, trainRoom, savedStation) : undefined;
    this.architecture = options.checkpoint?.architecture || newArt && !options.checkpoint
      ? installArchitecture(this.metro, this.facilities, trainRoom, options.checkpoint?.architecture) : undefined;
    this.exploration = new EventFlow(sites, this.metro.seed, {
      canPay: cost => this.canPayEvent(cost),
      pay: cost => this.payEvent(cost),
      deploy: foes => this.deployEvent(foes),
      alive: ids => this.force.hasLiving(ids),
      started: site => {
        this.options.view.notice(site.id === 'last-train' ? 'Состав входит на станцию' : 'В секторе движение');
        this.options.audio.play(site.id === 'last-train' ? 'train' : 'terminal');
      },
      ambush: () => {
        this.options.view.notice('Засада · Враги в секторе');
        this.options.audio.play('alarm');
      },
      finish: (site, outcome) => this.finishEvent(site, outcome),
      save: () => this.options.view.saveActive()
    });
    this.random = randomFrom(options.seed ^ 0x889f3553);
    this.room = this.metro.entry;
    this.player = options.trial ? {x:146,y:157} : center(this.room);
    this.paused = false;
    this.elapsed = 0;
    this.credits = 0;
    this.cores = 0;
    this.kills = 0;
    this.nextHud = 0;
    this.nextAudio = 0;
    this.stepDistance = 0;
    this.foot = 0;
    this.battleUntil = 0;
    this.threatAudio = 0;
    this.diagnostic = '';
    this.diagnosticAt = 0;
    this.hp = MAX_HEALTH;
    this.maxHp = MAX_HEALTH;
    this.pouch = { medkit: 0, jammer: 0 };
    this.activeSlot = 0;
    this.aim = this.resting = this.restAim = 0;
    this.firedWeapon = undefined;
    this.walkAngle = this.stride = 0;
    this.walking = false;
    this.firedAt = this.hurtAt = -Infinity;
    this.death = undefined;
    this.dashAt = 0;
    this.dashDuration = 1.3;
    this.dashEnd = 0;
    this.dashDirection = 0;
    this.dashTrailAt = 0;
    this.abilityAt = 0;
    this.abilityDuration = 8.5;
    this.protectedUntil = 0;
    this.nearby = undefined;
    this.loot = [];
    this.markers.clear();
    this.spentMedStations.clear();
    this.farewell = undefined;
    this.bossDown = false;
    this.lesson = undefined;
    this.sawAutomaticReload = false;
    this.sawHostileRay = false;
    this.ended = false;
  }

  create() {
    if (!this.options.trial) this.createScenery();
    this.traces = new BattleTraces(this);
    this.createCombat();
    const { trial, view, audio } = this.options;
    if (trial) {
      for (const id of trial.mods) this.combat.add(id);
      if (this.combat.has('secondHeart')) this.hp=this.maxHp=82;
      this.guns=trial.guns.map(id=>this.combat.makeGun(id));
      this.range=new Range(this,this.metro,this.force,trial.layout);
    } else this.createExpedition();
    this.createPilot();
    if (this.range) {
      view.begin(this,true);
      audio.scene('menu','safe',true);
      this.syncHud();
    } else {
      this.startFloor();
      if(this.encounters.state.landmark?.inside) this.enterPassage();
    }
  }

  private createScenery() {
    this.scenery = new Scenery(this, this.metro, this.facilities, this.options.view.language, this.metroPilot,
      this.eventSites.find(site => site.id === 'last-train')?.roomId);
    this.fixtures = new Fixtures(this, this.metro, this.options.checkpoint?.broken,
      this.past.districts[this.metro.biome], scar => {
        const district = this.telemetry.city?.districts[this.metro.biome];
        if (district) district.scar = scar;
      });
    for (const room of this.metro.rooms) this.fixtures.dress(this.metro, this.scenery.props(room), this.options.checkpoint?.broken);
  }

  private createCombat() {
    this.fx = new Effects(this, this.metroPilot);
    this.fx.level = this.options.view.settings.effects;
    this.fx.flashes = this.options.view.settings.flashes;
    this.fx.light = this.options.view.settings.quality === 'light';
    if (!this.options.trial) {
      this.scenery.quality(this.fx.light);
      this.scenery.reveal(this.room);
    }
    const audio = this.options.audio;
    this.soundscape = new Soundscape(audio);
    this.living = new LivingRoom(this, this.metro, () => this.player, () => {
      const system=this.industry ?? this.colony;
      return !system?.terminalPosition(true) || !!system.terminalPosition();
    }, (point, shape, color, bearing) => this.fx.atmosphere(point, shape, color, bearing),
      (sound, point, rate) => audio.at(sound, point, rate, true), this.metroPilot);
    const emitSound = (sound: Sound, point?: Point) => {
      if (!point) audio.play(sound);
      else if (this.inCombatView(point)) audio.at(sound, point);
    };
    const hazardSpacing = this.condition === 'alarm' ? .72 : 1;
    this.industry = this.metro.biome === 'iron' ? new Industry(this, this.metro, {
      hurt: amount => {
        if (this.combat.has('slagLining')) {
          if (this.elapsed >= this.protectedUntil && this.elapsed >= this.dashEnd) this.combat.changeHeat(5);
          amount = Math.ceil(amount * .5);
        }
        this.hurt(amount, 'industry');
      },
      damage: (enemy, amount) => this.damage(enemy, amount, 'machine'),
      sound: emitSound,
      blast: (point, radius) => {
        this.scorch(point,radius);
        this.fx.ring(point, 0xff8d4e, radius, .42);
        this.fx.burst(point, 0xffbf6e, 22, 157);
        emitSound('mill-explode', point);
        this.shake(95, .004);
        if (this.combat.has('chainFuse')) this.abilityAt = Math.max(this.elapsed, this.abilityAt - 1.15);
      },
      cover: (x, y) => this.scenery.removeCover(x, y),
      anchored: () => this.combat.has('magneticBoot'),
      amplified: () => this.combat.has('chainFuse') && this.combat.profile.tier > 0
    }, hazardSpacing) : undefined;
    this.colony = this.metro.biome === 'rot' ? new Colony(this, this.metro, {
      hurt: amount => this.hurt(this.combat.has('softShell') ? Math.ceil(amount * .5) : amount, 'colony'),
      damage: (enemy, amount) => this.damage(enemy, amount, 'machine'),
      spawn: point => this.force.releaseLarva(point),
      fire: (point, spec) => {
        this.projectiles.spawn({ x: point.x + Math.cos(spec.angle) * 13, y: point.y + Math.sin(spec.angle) * 13 }, spec);
      },
      burst: (point, color) => {
        this.fx.ring(point, color, 31, .30);
        this.fx.burst(point, color, 8, 77);
      },
      sound: emitSound
    }, hazardSpacing) : undefined;
    this.network = this.metro.biome === 'data' ? new NetworkGrid(this, this.metro, {
      hurt: amount => this.hurt(amount, 'network'),
      damage: (enemy, amount) => this.damage(enemy, amount, 'machine'),
      damp: seconds => this.suppressTech(seconds),
      spawn: point => { this.force.projectCopy(point); },
      beam: (start, end, tint) => this.fx.beam(start, end, tint, .22, 5, true),
      sound: emitSound
    }, hazardSpacing) : undefined;
    this.anomalies = this.metro.biome === 'zero' ? new Anomalies(this, this.metro, {
      hurt: amount => this.hurt(this.combat.has('grounding') ? Math.ceil(amount * .5) : amount, 'anomaly'),
      hit: (enemy, amount) => this.damage(enemy, amount, 'machine'),
      sound: emitSound
    }, hazardSpacing) : undefined;
    this.security = !this.options.trial && (!this.options.checkpoint || this.options.checkpoint.security)
      ? new Security((points, duration) => {
        for (const point of points) this.fx.field(point, 0xffb629, 23, duration, true);
        if (this.sceneReady) {
          const caller = this.force.active.find(unit => unit.hp > 0 && unit.room === this.room);
          if (caller) this.intercept(caller, 'backup');
        }
        this.options.view.notice('Подкрепление приближается', 1800);
        if (this.sceneReady) this.options.audio.play('alarm');
      }, this.condition === 'hunt') : undefined;
    this.projectiles = new Projectiles(this, {
      discharge: target => {
        target.slowUntil = Math.max(target.slowUntil, this.elapsed + 1);
        this.fx.burst(target, 0x66ffff, 4, 48);
        const other = this.force.active.find(e => e !== target && e.hp > 0 && DISTANCE(e,target) <= 68 && canSee(this.metro,target,e));
        if (other) {
          this.fx.arc(target, other);
          this.damage(other, 12, 'chain');
        }
        audio.at('electric',target);
      },
      intercept: (point, damage) => {
        const guest = this.encounters?.target;
        if (!guest || gap(guest, point) > 8) return false;
        this.encounters.wound(damage);
        return true;
      },
      hit: (target, amount, x, y, payload, secondary, rival, biotic, weapon, module) => {
        if (payload === 'silence') this.combat.silence(target);
        if (payload === 'chrono') target.slowUntil = Math.max(target.slowUntil, this.elapsed + 2.4);
        if (payload === 'spore') this.weaponEffects.infect(target, true, true);
        if (payload === 'neuro') {
          target.weakenedUntil = Math.max(target.weakenedUntil ?? 0, this.elapsed + 2.8);
          target.slowUntil = Math.max(target.slowUntil, this.elapsed + 2.8);
        }
        if (payload === 'infection') this.weaponEffects.infect(target);
        if (payload === 'corrosion') this.weaponEffects.corrode(target);
        this.damage(target, amount, rival ? 'rival' : secondary === 'support' ? 'support' : secondary === 'echo' ? 'echo' : biotic ? 'biotic' : 'shot', { x, y }, weapon, module ? [module] : undefined);
        if (payload === 'annihilate' && !secondary) this.combat.annihilate(target);
      },
      hurt: (amount, payload, shooter, ownerId) => {
        if (payload === 'silence' && this.elapsed >= this.dashEnd && this.elapsed >= this.protectedUntil) this.suppressTech(1.75);
        this.hurt((payload === 'acid' || payload === 'neuro') && this.combat.has('softShell') ? Math.ceil(amount * .62) : amount, shooter ?? (payload === 'neuro' ? 'colony' : 'projectile'), false, ownerId);
      },
      lure: () => this.combat.lure,
      cell: (x, y, amount) => this.colony?.hit(x, y, amount, this.elapsed) || this.industry?.hitCell(x, y, this.elapsed) || false,
      impact: (x, y, tint, hostile, angle, weapon) => {
        const point = { x, y };
        if (!this.inCombatView(point)) return;
        if (hostile) {
          if (!this.fx.light) this.living.contact(point, this.elapsed);
          this.fixtures?.hit(point, angle, this.fx, (sound, at) => audio.at(sound, at));
          if (this.scenery.hasSurveyed(point)) this.traces.stamp({x,y,kind:'chip',angle},this.fx.light || this.options.controls.touch);
          this.fx.impact(point, tint, angle);
          audio.at('wall', point);
        } else this.wallContact(point, angle, weapon);
      },
      field: (point, payload, hostile) => {
        if (hostile && payload === 'acid') this.colony?.cloud(point, 26, 1.65, .56);
        else if (!hostile) this.weaponEffects.field(point, payload);
      }
    });
    this.force = new EnemyForce(this, this.metro, {
      guest: () => this.encounters.target,
      hurtGuest: amount => this.encounters.wound(amount),
      smoke: point => {
        if (this.fx.light || this.fx.level === 'reduced') return;
        this.fx.atmosphere(point, 'steam', 0x8e8094, -1.65);
        if (this.fx.flashes) this.fx.atmosphere(point,'spark',0xffaf55,-.84);
      },
      panel: unit => this.fixtures.servicePoint(unit.room.id, unit),
      report: (unit, report) => this.intercept(unit, report),
      launch: (origin, spec) => this.projectiles.spawn(origin, spec),
      hurt: (amount, source, ownerId) => this.hurt(amount, source, false, ownerId),
      pullPlayer: (dx, dy) => {
        if (this.combat.has('magneticBoot') || this.elapsed < this.dashEnd) return;
        for (let i = 0; i < 10; i++) move(this.metro, this.player, dx / 10, dy / 10, 7);
      },
      collapseCover: (at, radius) => this.industry?.shatter(at, radius),
      cloud: (at, radius, duration, warning) => this.colony?.cloud(at, radius, duration, warning),
      occupy: point => this.colony?.capture(point, this.elapsed) ?? false,
      damp: seconds => this.suppressTech(seconds),
      anomaly: (point, type) => this.anomalies?.add(point, type),
      pilotAction: () => this.elapsed < this.dashEnd ? 'dash' : this.elapsed - this.firedAt < .32 ? 'shot' : undefined,
      lure: () => this.combat.lure,
      rivalHit: (target, amount) => this.damage(target, amount, 'rival'),
      infected: enemyId => this.weaponEffects.hasInfection(enemyId),
      surveyed: point => this.scenery.hasSurveyed(point),
      light: this.metroPilot && !this.range ? point => this.scenery.lightAt(point) : undefined,
      ring: (point, tint, radius) => this.fx.ring(point, tint, radius),
      muzzle: (point, angle, heavy) => {
        if (this.inCombatView(point)) this.fx.muzzle(point, angle, 'flash-cone', 0xffaf73, heavy ? 1.2 : .86, heavy ? 4 : 2);
      },
      sound: (sound, rate, at) => {
        if (this.inCombatView(at, at.radius)) audio.at(sound, at, rate);
      },
      beam: (a, b, tint) => this.fx.beam(a, b, tint, 0.20, 3, true),
      hostileRay: (a, b, width, barrel) => {
        if (!this.sawHostileRay && canSee(this.metro, this.player, a)) this.sawHostileRay = true;
        this.fx.hostileRay(a, b, width, this.inCombatView(a) ? barrel : undefined);
      }
    }, this.condition === 'hunt' || this.expedition.plan.contract?.id === 'elite');
    this.combat = new Combat({
      targets: () => this.force.active,
      damage: (target, amount, source, knock, weapon, modules) => this.damage(target, amount, source, knock, weapon, modules),
      repair: (amount, id) => credit(this.telemetry, amount, [id]),
      heal: (amount, modules, vampire) => {
        const before = this.hp;
        this.heal(amount);
        const restored = this.hp - before;
        if (vampire) this.telemetry.vampire += restored;
        credit(this.telemetry, restored, modules);
      },
      damaged: () => this.hp < this.maxHp * .6,
      position: () => this.player,
      blink: angle => this.blink(angle),
      slowShots: origin => this.projectiles.slowNear(origin),
      redirectShots: (origin, radius) => this.projectiles.reflectNear(origin, radius),
      infect: target => this.weaponEffects.infect(target),
      corrode: target => this.weaponEffects.corrode(target),
      gravity: origin => this.weaponEffects.field(origin, 'gravity'),
      field: (origin, payload) => this.weaponEffects.field(origin, payload),
      trace: (origin, angle, range) => {
        const dx = Math.cos(angle), dy = Math.sin(angle);
        let travel = 0;
        for (; travel < range; travel += 4) {
          const x = origin.x + dx * travel, y = origin.y + dy * travel;
          if (this.industry?.blocksBeam(x, y) || this.colony?.blocksBeam(x, y) || blocked(this.metro, x, y, 1)) break;
        }
        return { x: origin.x + dx * Math.min(travel, range), y: origin.y + dy * Math.min(travel, range), wall: travel < range };
      },
      wallHit: (point, outward) => this.wallContact(point, outward),
      beam: (start, end, color, heavy, damage, weapon) => {
        this.industry?.hitCell(end.x, end.y, this.elapsed);
        this.colony?.hit(end.x, end.y, damage, this.elapsed);
        const broad = weapon === 'absolute' ? 6 : weapon === 'rail' ? 4 : weapon === 'disintegrator' ? 3 : 2;
        this.fx.beam(start, end, color, heavy ? .19 : .082, broad);
        this.fx.beam(start, end, 0xf5fbff, heavy ? .105 : .05, heavy ? 1.5 : 1);
      },
      launch: (origin, spec) => {
        const point = spec.secondary === 'support' && blocked(this.metro, origin.x, origin.y, 1) ? this.player : origin;
        this.projectiles.spawn(point, spec);
        if (spec.secondary === 'support') audio.at('tech-surge', point, 1.24, false, .23);
      },
      arc: (from, to) => {
        this.fx.arc(from, to);
        audio.at('electric', to);
      },
      burst: (point, radius, tint, sound) => {
        this.fx.ring(point, tint, radius);
        this.fx.burst(point, tint, 14, radius * 2);
        if (this.inCombatView(point, radius)) audio.at(sound, point);
      },
      visible: (a, b) => canSee(this.metro, a, b)
    }, this.condition === 'storm' ? 22 : 0);
    this.weaponEffects = new WeaponEffects({
      targets: () => this.force.active,
      modifiers: () => this.combat.profile.modifiers,
      visible: (a, b) => canSee(this.metro, a, b),
      damage: (target, amount, source) => this.damage(target, amount, source),
      pull: (target, dx, dy) => {
        const enemy = target as Enemy;
        if (enemy.kind === biomes[this.metro.biome].boss) return;
        const weight = enemy.kind === 'brute' ? 0.5 : 1;
        move(this.metro, enemy, dx * weight, dy * weight, enemy.radius);
      },
      field: (point, radius, duration, payload) => {
        if (payload === 'chrono') this.projectiles.slowNear(point, radius);
        this.fx.field(point, payload === 'fracture' ? 0xff82d7 : payload === 'chrono' ? 0xabddff : payload === 'horizon' ? weapons.horizon.tint : payload === 'acid' ? 0xb8fd53 : payload === 'plasma' ? weapons.thermite.tint : payload === 'magnetic' ? weapons.magnetar.tint : weapons.collapse.tint, radius, duration);
        if (payload === 'fracture' && this.sceneReady) audio.at('zero-rift', point);
        if (payload === 'acid' && this.sceneReady) audio.at('rot-acid', point);
        if (payload === 'plasma' && this.sceneReady) audio.at('plasma-ignite', point);
      },
      burst: (point, radius, fracture) => {
        const color = fracture ? weapons.boundary.tint : weapons.collapse.tint;
        this.fx.ring(point, color, radius);
        this.fx.burst(point, color, 8, 92);
        audio.at(fracture ? 'zero-rift' : 'explosion', point, .82);
      },
      time: () => this.elapsed,
      catalyst: () => this.combat.has('toxicReservoir'),
      acidSpread: () => this.combat.has('sterile'),
      spread: (from, to) => this.fx.beam(from, to, weapons.parasite.tint, 0.22, 1)
    });
    this.combat.on('shot', ({ spec }) => {
      if (this.room.kind === 'combat' && !this.room.cleared && this.force.alive) {
        this.security?.shot(this.elapsed, spec.large === true);
      }
    });
    this.combat.on('reload', ({ gun }) => {
      if (gun === this.guns[this.activeSlot]) {
        const feel = weaponFeel[gun.id];
        audio.play(feel.reload === 'slide' || feel.reload === 'pump' ? 'reload-in' : 'reload-seat', feel.report);
      }
    });
  }

  private createExpedition() {
    const audio = this.options.audio;
    const standardBackup = this.random() > 0.5 ? 'grave' : 'nerve';
    const { starter } = this.options.view.stats;
    this.guns = [this.combat.makeGun('shard'), this.combat.makeGun(starter === 'standard' ? standardBackup : starter)];
    this.activeSlot = starter === 'standard' ? 0 : 1;
    if (this.dive && !this.options.checkpoint) {
      const kit = diveKits[this.metro.biome];
      this.guns[1] = this.combat.makeGun(kit.gun);
      this.activeSlot = 1;
      this.pouch = { medkit: kit.medkit, jammer: kit.jammer };
      for (const implant of kit.implants) this.combat.add(implant);
    }
    if (!this.options.checkpoint && this.options.carry) {
      const cargo = this.options.carry;
      this.hp = cargo.hp;
      this.maxHp = cargo.maxHp ?? MAX_HEALTH;
      if (cargo.pouch) this.pouch = { ...cargo.pouch };
      this.credits = cargo.credits;
      this.cores = cargo.cores;
      this.kills = cargo.kills;
      this.elapsed = cargo.elapsed;
      this.guns = cargo.guns.map(gun => ({ ...gun }));
      this.activeSlot = cargo.activeSlot;
      this.abilityAt = cargo.abilityAt;
      this.dashAt = cargo.dashAt;
      this.combat.restore({ ...cargo.combat, rammed: [], drones: [], delayed: [], lure: undefined, lastFire: undefined, paradoxOrigin: undefined });
      this.combat.setTime(this.elapsed);
      this.abilityDuration = cargo.abilityDuration ?? this.combat.abilityCooldown;
      this.dashDuration = cargo.dashDuration ?? this.combat.dashCooldown;
    }
    if (!this.options.checkpoint) {
      for (const site of this.facilities) {
        if (site.kind === 'merchant') site.stock = this.marketStock(site.roomId, 0);
      }
    }
    this.populateLoot();
    if (this.options.checkpoint) this.restore(this.options.checkpoint);
    const { stats } = this.options.view;
    const site = this.options.checkpoint ? this.options.checkpoint.echo :
      !this.dive && (!stats.activeRun || !!this.options.carry) && stats.story.flags.includes('recovery-explained')
        ? locateEcho(this.metro, stats.history[0], this.loot) : undefined;
    this.strange = this.dive || this.telemetry.strange ? undefined : oddity(this.metro.biome, this.metro.seed,
      stats.story.flags.includes('recovery-explained'), stats.story.read.includes('data.victory'));
    this.incidents = new Incidents(this, this.metro, this.elapsed);
    this.echo = site ? new Echo(this, structuredClone(site), this.metro) : undefined;
    const person=distress[this.metro.biome];
    const outing = this.options.checkpoint?.outing ? structuredClone(this.options.checkpoint.outing) :
      planOuting(this.metro, site ? [...this.loot, site] : this.loot, stats.story.flags.includes('recovery-explained'),
        this.dive || this.options.checkpoint || stats.residents[person] ? undefined : person);
    if (!this.options.checkpoint && !this.trial && !this.dive) {
      outing.landmark=planLandmark(this.metro,outing,site ? [...this.loot,site] : this.loot,
        [...this.eventSites,...this.facilities].map(item=>item.roomId),this.expedition.plan.extended);
      const rival=this.telemetry.city?.rival;
      if(rival?.biome===this.metro.biome) {
        outing.hunter=rival.index;
        outing.rival={...rival};
      } else if(rival && outing.hunter===rival.index) {
        outing.hunter=(outing.hunter+1)%hunters.length;
      }
    }
    if (this.telemetry.city?.rep) outing.rep = { ...this.telemetry.city.rep };
    outing.recorder ??= leaveRecorder(this.metro, outing, this.loot, site);
    if (outing.recorder) this.recorder = new LostRecorder(this, this.metro, outing.recorder);
    this.encounters = new Encounters(this, outing, {
      view: this.options.view, audio, force: this.force, shots: this.projectiles, fx: this.fx,
      seen: p => this.inCombatView(p, 18) && this.scenery.hasSurveyed(p),
      safeToTalk: () => this.quiet(),
      hit: () => this.hurt(12, 'trap'), evacuate: () => this.finish('evacuation'),
      maxHp: () => this.maxHp, heal: n => this.heal(n),
      alarm: n => this.security?.add(n), quiet: n => this.security?.reduce(n), equip: (id, slot) => this.takeWeapon(id, slot),
      install: id => {
        if (id === 'secondHeart') {
          this.maxHp -= 18;
          this.hp = Math.min(this.hp, this.maxHp);
        }
        this.combat.add(id);
      },
      commit: message => {
        this.options.view.saveActive();
        this.options.view.notice(message);
        this.syncHud();
        audio.play('pickup');
      }
    });
    this.pulse = new DistrictPulse(this,this.metro,outing,{
      view:this.options.view, audio, force:this.force, fx:this.fx, network:this.network,
      industry:this.industry, colony:this.colony, anomalies:this.anomalies,
      hurt:()=>this.hurt(14,'trap'), crush:e=>this.damage(e,48,'machine')
    },this.eventSites.find(site=>site.id==='last-train')?.roomId);

    this.nextIntercept = this.elapsed + 8;
    this.lastReport = undefined;
    this.threatAudio = this.security?.level ?? 0;
    this.nextSave = this.elapsed + SAVE_INTERVAL;
    this.force.enter(this.room);
    this.force.prepare(this.player, this.elapsed);
    this.industry?.enter(this.room, this.elapsed, true);
    this.network?.enter(this.room, this.elapsed);
    this.anomalies?.enter(this.room, this.elapsed);
    if (this.options.checkpoint?.anomalies) this.anomalies?.restore(this.options.checkpoint.anomalies);
    if (this.options.checkpoint?.network) this.network?.restore(this.options.checkpoint.network);
    this.colony?.enter(this.room, this.elapsed);
    if (this.options.checkpoint?.colony) this.colony?.restore(this.options.checkpoint.colony);
    this.drawTrains();
  }

  private createPilot() {
    const audio = this.options.audio;
    audio.hearFrom(this.player, point => canSee(this.metro, this.player, point));
    const actorAtlas = this.metroPilot ? 'metro-pilot-actors' : 'actors';
    const pilotScale = this.metroPilot ? .5 : 1;
    const gun = this.guns[this.activeSlot].id;
    this.pilotShadow = this.add.image(this.player.x, this.player.y + 4, this.metroPilot ? 'metro-pilot-props' : 'effects',
      'ground-shadow').setDepth(7).setScale(pilotScale);
    this.pilotLegs = this.add.image(this.player.x, this.player.y + 4, this.metroPilot ? 'metro-pilot-diver' : 'motion',
      this.metroPilot ? 'diver-legs-0-idle/0' : 'pilot-legs-idle/0').setDepth(12).setScale(pilotScale);
    this.pilotEcho = this.add.image(0, 0, this.metroPilot ? 'metro-pilot-diver' : actorAtlas, this.metroPilot ? 'diver-body-0-idle/0' : 'pilot').setDepth(11).setScale(pilotScale).setAlpha(.54).setTint(0x9edbff).setVisible(false);
    this.rig = new DiverTech(this);
    this.pilot = this.add.image(this.player.x, this.player.y, this.metroPilot ? 'metro-pilot-diver' : actorAtlas,
      this.metroPilot ? 'diver-body-0-idle/0' : 'pilot').setRotation(this.metroPilot ? 0 : this.aim).setDepth(13).setScale(pilotScale);
    this.heldWeapon = this.add.image(this.player.x, this.player.y, 'gear', gun);
    this.hands = new CarryPose(this, this.metroPilot, buildWidth(this.options.view.stats.look));
    this.hands.draw(this.pilot, this.heldWeapon, gun, this.aim, this.aim, 0, 0, 'idle', 0);
    this.trim = this.metroPilot ? new SuitTrim(this,this.options.view.stats.look) : undefined;
    this.trim?.follow(this.pilot,facingOctant(this.aim));
    this.cast = this.metroPilot && !this.range && this.game.renderer.type === Phaser.WEBGL ?
      new DiverShadow(this, this.metro, [this.pilotLegs, this.pilot, ...this.hands.sprites, this.heldWeapon]) : undefined;
    this.lootMarker = this.add.image(0, 0, 'effects', 'charge').setDepth(7).setTint(0x86ebff).setVisible(false);
    this.terminalMarker = this.add.image(0, 0, 'rot-props', 'mark-service').setDepth(8).setVisible(false);
    this.aimMark = this.add.graphics().setDepth(18);
    this.droneSprites = Array.from({ length: 2 }, () => this.add.image(0, 0, 'actors', 'drone')
      .setScale(0.65).setTint(0x79ffdb).setDepth(12).setVisible(false));
    const camera = this.cameras.main;
    const zoom = () => this.fitCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, zoom);
    zoom();
    camera.setRoundPixels(true).setBackgroundColor('#090b14');
    if (!this.range) {
      camera.startFollow(this.player, true, 0.16, 0.16);
      camera.centerOn(this.player.x, this.player.y);
    }
    this.sceneReady = true;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.sceneReady = false;
      this.scale.off(Phaser.Scale.Events.RESIZE, zoom);
      this.loot.length = 0;
      this.markers.clear();
      this.trains.clear();
      this.droneSprites.length = 0;
      this.options.controls.enable(false);
      audio.hearFrom();
    });
    this.options.controls.enable(true);
  }

  private startFloor() {
    this.scenery.descent.update(this.player, this.elapsed, this.fx.light || this.fx.level === 'reduced');
    this.options.view.begin(this, !!(this.options.checkpoint || this.options.carry));
    if (!this.options.checkpoint && !this.dive) {
      if (this.metro.biome === 'metro') {
        this.options.view.discoverStory('signal');
      }
      this.story('arrival');
    }
    if (!this.dive && this.metro.biome === 'metro') this.options.view.prepareGuide();
    if (this.options.carry) this.options.view.saveActive();
    this.syncAudio();
    this.options.view.notice(this.options.checkpoint ? 'Экспедиция продолжена' : this.options.carry ?
      'Глубина ' + biomes[this.metro.biome].depth + ' · ' + biomes[this.metro.biome].name : 'Два реле доступа отмечены на карте.', 3300);
    this.syncHud();
    if (!this.dive && this.metro.biome === 'metro' && this.room === this.metro.entry) {
      this.options.view.campaignBriefing();
    }
  }

  enterPassage() {
    const site=this.encounters.state.landmark;
    if(!site || this.ended || this.trial) return;
    const {view,controls,mobile,audio}=this.options;
    site.inside??={x:256,y:222};
    controls.reset();
    this.scene.launch('passage',{view,controls,mobile,audio,site,
      decide:(leave:()=>void)=>visitPlace(this,view,site,message=>{
        leave();
        view.notice(message);
        this.syncHud();
        audio.play('pickup');
      })
    });
    this.scene.sleep();
  }

  checkpoint(): RunCheckpoint | null {
    if (this.range || !this.sceneReady || this.ended) return null;
    this.sampleExpedition();
    return {
      format: 1, balance: 1, expedition: { ...this.expedition, signals: this.expedition.signals?.slice(), bosses: [...this.expedition.bosses], shots: { ...this.expedition.shots } }, id: this.expeditionId, seed: this.options.seed, biome: this.metro.biome, station: this.station, architecture: this.architecture, player: { ...this.player },
      roomId: this.room.id, mapPin: this.mapPin, routeSite: this.mapTarget, hp: this.hp, maxHp: this.maxHp, pouch: { ...this.pouch },
      facilities: copyFacilities(this.facilities), events: copyEvents(this.eventSites), elapsed: this.elapsed, credits: this.credits, cores: this.cores,
      kills: this.kills, aim: this.aim, abilityAt: this.abilityAt, abilityDuration: this.abilityDuration,
      dashAt: this.dashAt, dashDuration: this.dashDuration, dashEnd: this.dashEnd,
      dashDirection: this.dashDirection, protectedUntil: this.protectedUntil,
      activeSlot: this.activeSlot === 1 ? 1 : 0, bossDown: this.bossDown, guns: this.guns.map(gun => ({ ...gun })),
      rooms: this.metro.rooms.map(({ id, cleared, discovered, relay }) => ({ id, cleared, discovered, relay })),
      spentMedStations: [...this.spentMedStations],
      lootUsed: this.loot.flatMap((item, index) => item.used ? [index] : []),
      telemetry: structuredClone(this.telemetry), echo: this.echo && structuredClone(this.echo.site),
      outing: structuredClone(this.encounters.state),
      battleTraces: this.traces.checkpoint(), broken: this.fixtures.checkpoint(),
      groundGuns: this.loot.flatMap(item => item.gun ? [{ x: item.x, y: item.y, gun: { ...item.gun } }] : []),
      cacheDrops: this.loot.flatMap(item => item.kind === 'cache' && item.weapon && item.room
        ? [{ roomId: item.room.id, weapon: item.weapon, variant: item.variant }] : []),
      weaponEffects: this.weaponEffects.checkpoint(), industry: this.industry?.checkpoint(this.elapsed), colony: this.colony?.checkpoint(), network: this.network?.checkpoint(), anomalies: this.anomalies?.checkpoint(), security: this.security?.checkpoint(),
      revealedTiles: this.scenery.revealedTiles(), combat: this.combat.checkpoint(),
      force: this.force.checkpoint(), projectiles: this.projectiles.checkpoint()
    };
  }

  private restore(saved: RunCheckpoint) {
    this.elapsed = saved.elapsed;
    if (saved.industry) this.industry?.restore(saved.industry, this.elapsed);
    this.hp = saved.hp;
    this.maxHp = saved.maxHp ?? MAX_HEALTH;
    if (saved.pouch) this.pouch = { ...saved.pouch };
    this.credits = saved.credits;
    this.cores = saved.cores;
    this.kills = saved.kills;
    this.aim = saved.aim;
    this.abilityAt = saved.abilityAt;
    this.dashAt = saved.dashAt;
    this.dashEnd = saved.dashEnd;
    this.dashDirection = saved.dashDirection;
    this.protectedUntil = saved.protectedUntil;
    this.bossDown = saved.bossDown;
    this.activeSlot = saved.activeSlot;
    this.guns = saved.guns.map(gun => ({ ...gun }));
    for (const progress of saved.rooms) {
      const room = this.metro.rooms.find(candidate => candidate.id === progress.id);
      if (!room) continue;
      room.discovered = progress.discovered;
      room.cleared = room.safe === true || progress.cleared;
      if (room.relay && progress.relay) room.relay = progress.relay;
      if (room.discovered) this.scenery.reveal(room);
    }
    for (const id of saved.spentMedStations ?? []) this.spentMedStations.add(id);
    for (const index of saved.lootUsed) {
      const item = this.loot[index];
      if (!item) continue;
      item.used = true;
      if (item.kind === 'gate') this.scenery.openGate();
      if (item.kind === 'relay') {
        item.frame = 'relay-online';
        item.sprite.setTexture('props', item.frame);
      }
    }
    this.scenery.restoreTiles(saved.revealedTiles);
    this.room = this.metro.rooms.find(room => room.id === saved.roomId) ?? this.metro.entry;
    this.player = blocked(this.metro, saved.player.x, saved.player.y, 7) ? center(this.room) : { ...saved.player };
    for (const drop of saved.groundGuns ?? []) this.dropGun(drop.gun, drop);
    for (const trace of saved.battleTraces ?? []) {
      if (this.scenery.hasSurveyed(trace)) this.traces.stamp(trace, this.fx.light || this.options.controls.touch);
    }
    this.combat.restore(saved.combat);
    this.combat.setTime(this.elapsed);
    this.abilityDuration = saved.abilityDuration ?? this.combat.abilityCooldown;
    this.dashDuration = saved.dashDuration ?? this.combat.dashCooldown;
    this.force.restore(saved.force, saved.balance !== 1);
    this.projectiles.restore(saved.projectiles);
    if (saved.weaponEffects) this.weaponEffects.restore(saved.weaponEffects);
    if (saved.security) this.security?.restore(saved.security);
    this.refreshLoot();
  }

  private populateLoot() {
    const combatRooms = this.metro.rooms.filter(room => room.kind === 'combat' && !room.safe).sort((a, b) => a.distance - b.distance);
    const shift = Math.floor(this.random() * classicWeapons.length);
    const offer = this.expedition.plan.contract;
    const savedDrops = this.options.checkpoint?.cacheDrops;
    const drops = new Map<number, WeaponId>();
    if (savedDrops) {
      for (const drop of savedDrops) drops.set(drop.roomId, drop.weapon);
    } else if (this.metro.biome !== 'metro') {
      const arms = [...biomeGear(this.metro.biome).weapons];
      const usable = arms.filter(id => !this.guns.some(gun => gun.id === id));
      for (const [index, room] of combatRooms.entries()) {
        if (this.options.checkpoint) {
          drops.set(room.id, arms[(index + shift) % arms.length]);
          continue;
        }
        if (index >= 2 && index % 3 === 2) continue;
        const pool = usable.length ? usable : arms;
        const at = Math.floor(this.random() * pool.length);
        drops.set(room.id, pool[at]);
        if (pool === usable) usable.splice(at, 1);
      }
    } else {
      for (const [index, room] of combatRooms.entries()) {
        if (index % 2 !== 0 && index !== 1) continue;
        drops.set(room.id, classicWeapons[(shift + Math.floor(index / 2) + Number(index === 1)) % classicWeapons.length]);
      }
      if (!this.options.checkpoint) {
        drops.set(combatRooms.at(-3)!.id, 'thermite');
        drops.set(combatRooms.at(-2)!.id, 'parasite');
        drops.set(combatRooms.at(-1)!.id, 'collapse');
      }
    }
    if (!savedDrops && offer?.id === 'arms' && offer.biome === this.metro.biome && combatRooms.length) {
      const supply = contractSupply(offer);
      if (supply) drops.set(combatRooms[0].id, supply);
    }
    for (const [index, room] of combatRooms.entries()) {
      const weapon = drops.get(room.id);
      if (weapon) this.addLoot('cache', roomLoot(room, 'cache', 2, -2), room, weapon);
      if ([0, 2, 4, 7, 9].includes(index)) this.addLoot('tech', roomLoot(room, 'tech', -2, 2), room);
      if (index % 3 !== 2 && (this.condition !== 'scavenged' || index % 2 === 0)) this.addLoot('med', roomLoot(room, 'med', -2, -2), room);
    }
    for (const room of this.metro.relays) {
      this.addLoot('relay', roomLoot(room, 'relay', 2, 2), room);
    }
    const gate = this.metro.gate[1];
    this.addLoot('gate', center(gate));
    this.addLoot('tech', center(this.metro.secret), this.metro.secret);
    this.addLoot('med', center({ x: this.metro.secret.x + 3, y: this.metro.secret.y }), this.metro.secret);
    this.addLoot('core', center({ x: this.metro.secret.x, y: this.metro.secret.y - 3 }), this.metro.secret);
    this.addLoot('evac', center({ x: this.metro.entry.x - 3, y: this.metro.entry.y + 3 }), this.metro.entry);
    this.addLoot('exit', center({ x: this.metro.boss.x, y: this.metro.boss.y + 4 }), this.metro.boss);
    if (this.security) {
      const fieldRoom = combatRooms[Math.floor(combatRooms.length * 0.55)];
      for (const room of [this.metro.entry, fieldRoom]) {
        this.addLoot('service', roomLoot(room, 'service', 3, 3), room);
      }
    }
    for (const facility of this.facilities) {
      const room = this.metro.rooms.find(candidate => candidate.id === facility.roomId && candidate.safe);
      if (!room) continue;
      const offset = facility.kind === 'merchant' ? -3 : 3;
      this.addLoot(facility.kind, center({ x: room.x + offset, y: room.y }), room);
    }
    for (const site of this.eventSites) {
      const room = this.metro.rooms.find(candidate => candidate.id === site.roomId);
      if (!room || room.safe || room.kind !== 'combat') continue;
      this.addLoot('event', roomLoot(room, 'event', -3, 2), room, undefined, eventDefinition(site).sprite);
      if (site.id === 'last-train') {
        const bay = this.metroPilot ? metroPilotTrainBay(this.metro, room) : undefined;
        if (this.metroPilot && !bay) continue;
        const sprite = this.add.image(0, 0, bay ? 'metro-pilot-props' : 'props', bay ? 'railcar' : 'last-train')
          .setScale(bay?.scale ?? 1).setDepth(bay ? 1.5 : 4).setVisible(false);
        this.trains.set(room.id, { sprite, bay });
      }
    }
    // Append to keep pickup indices from existing checkpoint files stable.
    const { entry } = this.metro;
    if (this.metro.biome !== 'metro') this.addLoot('med', center({ x: entry.x, y: entry.y - 2 }), entry);
    if (this.condition === 'market' || offer?.id === 'rare' && offer.biome === this.metro.biome) {
      const secret = this.metro.secret;
      this.addLoot('cache', roomLoot(secret, 'cache', 2, 1), secret, rareWeapons[this.metro.biome]);
    }
    this.refreshLoot();
  }

  private addLoot(kind: LootKind, point: Point, room?: Room, weapon?: WeaponId, eventSprite?: EventSprite) {
    if (this.metro.biome === 'zero' && kind !== 'gate' && blocked(this.metro, point.x, point.y, 8)) {
      const roomCenter = center(room ?? this.room);
      const offsets = [0, -16, 16, -32, 32];
      const nearby = offsets.flatMap(x => offsets.map(y => ({ x: point.x + x, y: point.y + y })))
        .filter(at => !blocked(this.metro, at.x, at.y, 8)).sort((a, b) => DISTANCE(a, point) - DISTANCE(b, point))[0];
      point = nearby ?? roomCenter;
    }
    const frame = eventSprite ?? (kind === 'exit' ? 'gate' : kind);
    const sprite = this.add.image(point.x, point.y, 'props', frame).setDepth(6);
    const item: Loot = { ...point, kind, room, weapon, sprite, frame, used: false, travel: 0 };
    if (kind === 'relay' || kind === 'exit') {
      item.accessPanel = this.add.graphics().setPosition(point.x, point.y + 5).setDepth(6.5);
    }
    if (kind === 'cache' && weapon && room) {
      item.variant = this.options.checkpoint
        ? this.options.checkpoint.cacheDrops?.find(drop => drop.roomId === room.id)?.variant
        : findVariant(weapon, this.metro.seed, room.id);
    }
    this.loot.push(item);
    const icon = kind === 'exit' || kind === 'evac' || kind === 'gate' ? 'route' : kind;
    this.markers.set(item, this.add.image(point.x, point.y - 20, 'rot-props', 'mark-' + icon).setDepth(8).setVisible(false));
  }

  get eventSites() { return this.exploration.sites; }

  private eventIn(roomId?: number) { return this.eventSites.find(site => site.roomId === roomId); }

  private drawTrains() {
    for (const [roomId, { sprite, bay }] of this.trains) {
      const room = this.metro.rooms.find(candidate => candidate.id === roomId)!;
      const site = this.eventIn(roomId)!;
      sprite.setVisible(room.discovered && site.phase !== 'ready');
      if (!sprite.visible) continue;
      const point = center(room);
      const duration = eventDefinition(site).choices[site.choice ?? 0]?.outcomes[site.outcome ?? 0]?.wait ?? 0.95;
      const progress = site.phase === 'pending' ? 1 - (site.left ?? 0) / duration : 1;
      if (bay) {
        const travel = (bay.size * TILE - 260 * bay.scale) / 2;
        sprite.setPosition(bay.x + (progress - .5) * travel * 2, bay.y);
      } else sprite.setPosition(point.x - 104 + 117 * progress, point.y - 46);
    }
  }

  private get relaysOnline() {
    return this.metro.relays.reduce((count, room) => count + Number(room.relay === 'online'), 0);
  }

  private get pendingSignals() {
    return this.expedition.plan.extended ? this.metro.rooms.reduce((n,r) => n + Number(r.shiftNode !== undefined), 0) : 0;
  }

  private receiveSignal() {
    const room = this.room;
    if (room.shiftNode === undefined || !room.cleared || !room.discovered || this.ended ||
        !inRoom(room, this.player.x, this.player.y)) return;
    const chapter = shift[this.metro.biome];
    const index = room.shiftNode;
    const id = shiftKey(this.metro.biome, index);
    room.shiftNode = undefined;
    this.expedition.signals!.push(id);
    const view = this.options.view;
    view.transmit([chapter.speaker, chapter.messages[index]]);
    view.notice(chapter.title + ' · В архиве ' + (3 - this.pendingSignals) + '/3');
    this.options.audio.play('terminal');
    this.refreshLoot();
    view.updateMap();
    view.saveActive();
  }

  private shiftDecision() {
    const known = this.expedition.signals;
    const biome = this.metro.biome;
    if (!known || known.includes(shiftKey(biome, 3)) || known.includes(shiftKey(biome, 4))) return false;
    const chapter = shift[biome], view = this.options.view;
    view.encounter(chapter.title, 'ВТОРАЯ СМЕНА · СВЯЗЬ СО ШЛЮЗОМ', chapter.question,
      chapter.offers.map(([label, reward, reply], i) => ({
        label, detail: shiftRewards[reward],
        action: () => {
          known.push(shiftKey(biome, 3 + i));
          if (reward === 'cores') this.cores += 2;
          else if (reward === 'credits') this.credits += 45;
          else this.pouch[reward]++;
          view.saveActive();
          view.encounter('Ответ принят', 'ВТОРАЯ СМЕНА · ' + shiftRewards[reward], reply,
            [{ label: 'К управлению шлюзом', detail: 'Ответ сохранён в архиве', action: () => this.openRoute() }], chapter.speaker);
        }
      })), chapter.speaker);
    return true;
  }

  private get exitReady() {
    return this.bossDown && this.relaysOnline === this.metro.relays.length && !this.pendingSignals;
  }

  private refreshLoot() {
    for (const item of this.loot) {
      const isOpening = opening(item, this.elapsed);
      const visible = (!item.used || item.kind === 'relay' || item.kind === 'event' || isOpening) &&
        (!item.room || item.room.discovered) && (item.kind !== 'exit' || this.metro.boss.discovered);
      const enabled = item.kind === 'exit' ? this.exitReady : !item.room || item.room.cleared;
      item.sprite.setVisible(visible).setAlpha(enabled && (isOpening || item.kind !== 'event' || !item.used) ? 1 : 0.42);
      if (this.metroPilot && visible) {
        this.setDeviceState(item);
        if (item.device && !isOpening) paintDevice(item, item.travel ? deviceFrame(item.travel) : 0);
      }
      if (item.accessPanel) {
        item.accessPanel.setVisible(visible);
        if (visible) paintAccess(item.accessPanel, this.metro.relays, item.kind === 'exit', !this.bossDown);
      }
      if (visible && this.metro.biome === 'slums') item.sprite.setTint(this.scenery.tintAt(item));
    }
  }

  private setDeviceState(item: Loot) {
    const station = item.kind === 'service' ? item.room : undefined;
    item.device = deviceState(item, !!station && this.spentMedStations.has(station.id), !!station && this.serviceOffline(station));
  }

  private locateInteraction() {
    const field = this.encounters.nearby();
    let best = field?.distance ?? 31;
    this.nearby = undefined;
    for (const item of this.loot) {
      if (item.used || !item.sprite.visible) continue;
      if (field && item.room?.kind === 'combat' && !item.room.cleared && !item.gun) continue;
      if (item.kind === 'event' && this.eventIn(item.room?.id)?.phase !== 'ready') continue;
      const distance = DISTANCE(item, this.player);
      if (distance > best || (item.kind !== 'gate' && !canSee(this.metro, this.player, item))) continue;
      this.nearby = item;
      best = distance;
    }
  }

  private drawInteractionMarkers() {
    for (const [item, sprite] of this.markers) {
      const current = item.room === this.room || !item.room;
      const seen = current && !item.used && item.sprite.visible && DISTANCE(this.player, item) < 154 &&
        (item.kind !== 'event' || this.eventIn(item.room?.id)?.phase === 'ready');
      sprite.setVisible(seen);
      if (!seen) continue;
      const near = this.nearby === item;
      const height = item.device && ['tech', 'med', 'cache'].includes(item.kind) ? 16 : item.sprite.displayHeight;
      sprite.setPosition(Math.round(item.x), Math.round(item.y - height * .44 - (this.metroPilot ? 6 : 10)))
        .setAlpha(near ? 1 : item.sprite.alpha > .5 ? .93 : .57)
        .setScale(this.metroPilot ? (near ? .96 : .76) : (near ? 1.16 : 1));
    }
    const terminal = this.environmentTerminal;
    if (terminal && this.metroPilot) paintControl(terminal.point, terminal.kind, terminal.ready,
      this.fx.flashes && this.fx.level !== 'reduced' ? this.elapsed * .65 : 0);
    this.terminalMarker.setVisible(!!terminal && DISTANCE(this.player, terminal.point) < 145);
    if (terminal && this.terminalMarker.visible) this.terminalMarker
      .setPosition(terminal.point.x, terminal.point.y - 23).setAlpha(terminal.ready ? 1 : .55);
  }

  private get environmentTerminal() {
    const systems = [
      ['anomalies', this.anomalies], ['network', this.network], ['colony', this.colony], ['industry', this.industry]
    ] as const;
    for (const [kind, system] of systems) {
      const point = system?.terminalPosition(true);
      if (!system || !point) continue;
      return {
        kind, point, guide: terminalGuide[kind], ready: !!system.terminalPosition(),
        remaining: 'terminalRemaining' in system ? Math.ceil(system.terminalRemaining) : 0
      };
    }
  }

  // Only ordinary field installations consume this floor's sterile supply.
  // Derive usage from the saved containers, including in older active runs.
  private installCost(item: Loot) {
    if (this.dive || item.room === this.metro.secret) return 0;
    let used = 0;
    for (const l of this.loot) if (l.kind === 'tech' && l.used && l.room !== this.metro.secret) used++;
    return used ? Math.min(64, 16 + used * 16) : 0;
  }

  private get fieldHealing() { return this.dive ? 28 : 22; }

  private interactionLabel() {
    const item = this.nearby;
    if (!item) return '';
    if (item.gun) return 'Поднять «' + weapons[item.gun.id].name + '»';
    if (item.kind === 'exit') return this.exitReady ? (biomes[this.metro.biome].next ? 'Выбрать маршрут' : 'Открыть ручное управление') : 'Выход заблокирован';
    if (item.kind === 'relay') return item.room?.cleared ? 'Активировать реле' : 'Реле под охраной';
    if (item.kind === 'gate') return 'Вскрыть скрытую дверь';
    if (item.kind === 'evac') return 'Эвакуация';
    if (item.kind === 'service') return item.room?.cleared ? 'Сервисный терминал' : 'Терминал под охраной';
    if (item.kind === 'merchant') return 'Поговорить с торговцем';
    if (item.kind === 'clinic') return 'Нелегальная клиника';
    if (item.kind === 'core') return 'Подобрать ядро данных';
    if (item.kind === 'event') {
      const site = this.eventIn(item.room?.id);
      return site && item.room?.cleared ? eventDefinition(site).title : 'Событие после зачистки';
    }
    if (!item.room?.cleared) return item.kind === 'med' ? 'Аптечка заблокирована' : 'Контейнер заблокирован';
    if (item.kind === 'cache' && item.weapon) return 'Подобрать «' + weapons[item.weapon].name + '»';
    if (item.kind === 'med') return this.hp === this.maxHp ? 'Аптечка · HP полное' :
      'Аптечка · +' + this.combat.healing(this.fieldHealing) + ' HP';
    const price = this.installCost(item);
    return price ? 'Установка · ' + price + ' кр.' : 'Установить имплант';
  }

  private get canAnswer() {
    return this.encounters.pending && !(this.lesson && this.insideEntry) &&
      !this.encounters.state.evacuation && (this.room.safe || this.room.kind === 'entry' || this.room.cleared) &&
      this.elapsed >= this.battleUntil && this.quiet();
  }

  private evidence(on:Evidence) {
    if (this.dive || this.trial || this.telemetry.evidence) return;
    const book=this.options.view.stats.leads, id=book.active;
    if (id===undefined) return;
    const stage=book.stages[id], step=cases[id].steps[stage];
    if (step?.biome!==this.metro.biome || step.on!==on) return;
    this.telemetry.evidence={id,stage};
    this.options.view.transmit(step.line);
  }

  private interact() {
    const field = this.encounters.nearby();
    if (field && !this.nearby) { field.action(); return; }
    if (this.echo?.near && !this.nearby) {
      const first = !this.echo.site.read;
      const salvage=this.echo.salvage;
      const signal=this.echo.inspect();
      if (first) {
        this.credits+=salvage.credits;
        this.cores+=salvage.cores;
        this.telemetry.nextCall = this.elapsed + 15;
        this.options.view.saveActive();
        this.options.audio.play('pickup',.76);
      }
      this.options.view.readEcho(signal, first, salvage);
      return;
    }
    if (!this.nearby) {
      const terminal = this.environmentTerminal;
      if (this.canAnswer && (!terminal || DISTANCE(this.player, terminal.point) >= (terminal.kind === 'anomalies' ? 24 : 23))) {
        this.encounters.answer();
        return;
      }
      if (!terminal?.ready) return;
      if (terminal.kind === 'anomalies' && this.anomalies?.near(this.player)) this.anomalies.stabilize();
      else if (terminal.kind === 'network' && this.network?.near(this.player)) {
        this.network.capture();
        if (this.combat.onCapture()) this.abilityAt = Math.max(this.elapsed, this.abilityAt - 1.4);
      } else if (terminal.kind === 'colony' && this.colony?.near(this.player)) this.colony.clean();
      else if (terminal.kind === 'industry' && this.industry?.near(this.player)) this.industry.stop();
      else return;
      this.options.view.notice(terminal.guide.done, 4300);
      this.options.view.saveActive();
      this.syncHud();
      return;
    }
    const loot = this.nearby;
    if (!loot || loot.used) return;
    const { audio } = this.options;
    if (loot.gun) {
      const gun = loot.gun;
      if (this.guns.some(other => other.id === gun.id && other.variant === gun.variant)) {
        this.options.view.notice('Такое оружие уже в снаряжении.');
        return;
      }
      this.options.view.compareWeapon(gun.id, slot => {
        if (loot.gun !== gun || this.ended) return;
        const previous = this.guns[slot];
        this.guns[slot] = gun;
        this.setGroundGun(loot, previous);
        audio.play('pickup');
        this.syncHud();
        this.options.view.saveActive();
      }, undefined, undefined, gun.variant);
      return;
    }
    if (loot.kind === 'gate') {
      loot.used = true;
      this.scenery.openGate(this.elapsed);
      this.options.view.notice('Тайный проход открыт');
      audio.at('seals', loot);
    } else if (loot.kind === 'evac') {
      audio.play('terminal');
      if (this.encounters.state.evacuation) return;
      const underFire = !this.bossDown && !this.lesson && this.options.view.stats.runs > 1 && (this.security?.score ?? 0) >= 53;
      this.options.view.confirmEvacuation(() => {
        if (underFire) this.encounters.startEvac(loot);
        else this.finish('evacuation');
      }, underFire);
      if (this.options.view.panel === 'evacuation') this.lessonAction('interact');
    } else if (loot.kind === 'exit') {
      if (this.exitReady) {
        if (this.encounters.complete('exit')) {
          this.options.view.notice('Задание дайвера выполнено · Ядро +1');
          this.options.view.saveActive();
        }
        if (this.dive) { this.finish('victory'); return; }
        const next = biomes[this.metro.biome].next;
        if (!this.quiet() || !next && (this.room !== this.metro.boss || !this.room.cleared)) {
          this.options.view.notice('Открой управление, когда сектор затихнет.');
          return;
        }
        if (!this.shiftDecision()) this.openRoute();
      } else this.options.view.notice(this.gateStatus());
    } else if (!loot.room?.cleared) {
      this.options.view.notice('Устрани угрозу в секторе');
    } else if (loot.kind === 'event') {
      const site = this.eventIn(loot.room.id);
      if (site && site.phase === 'ready') {
        const definition = eventDefinition(site);
        audio.play(definition.sprite === 'crate' ? 'crate' : 'terminal');
        if (definition.instant) this.exploration.choose(site, 0);
        else this.options.view.expeditionEvent(definition, cost => this.canPayEvent(cost),
          choice => this.exploration.choose(site, choice), amount => this.combat.healing(amount), !!this.security);
      }
      return;
    } else if (loot.kind === 'service') {
      if (this.serviceOffline(loot.room)) {
        this.options.view.notice('Полевой сервис обесточен · питание через ' + Math.ceil(10 - this.elapsed % 20) + ' с');
        return;
      }
      audio.play('terminal');
      const roomId = loot.room.id;
      this.options.view.serviceTerminal(() => this.serviceStatus(roomId), service => this.buyService(service, roomId));
      if (this.options.view.panel === 'service') this.lessonAction('interact');
    } else if (loot.kind === 'merchant' || loot.kind === 'clinic') {
      audio.play('terminal', loot.kind === 'clinic' ? 0.9 : 1.17);
      const site = this.facilities.find(candidate => candidate.kind === loot.kind && candidate.roomId === loot.room?.id);
      if (site?.kind === 'merchant') this.openMerchant(site, loot);
      if (site?.kind === 'clinic') this.openClinic(site, loot);
    } else if (loot.kind === 'relay') {
      loot.used = true;
      loot.room.relay = 'online';
      loot.frame = 'relay-online';
      loot.sprite.setTexture('props', loot.frame);
      this.credits += 20;
      this.cores++;
      this.expedition.relays++;
      this.evidence('relay');
      if (this.expedition.relays===2) this.evidence('pair');
      this.collectParcel();
      const bonus = this.encounters.complete('relay');
      this.security?.add(this.condition === 'alarm' ? 29 : 9);
      this.fx.ring(loot, 0x46ff91, 38);
      this.options.view.updateMap();
      this.options.view.notice(bonus ? 'Реле работает · 20 кр. · Ядро за реле и ещё одно за помощь дайверу' :
        this.exitReady ? 'Выход открыт. Получено ядро и 20 кредитов.' :
        'Реле работает. Получено ядро и 20 кредитов. Угроза возросла.');
      audio.at('relay-online', loot, 1 + .11 * this.expedition.relays);
    } else if (loot.kind === 'core') {
      this.cores++;
      if (loot.room === this.metro.secret) {
        this.expedition.archives++;
        this.evidence('secret');
        this.collectParcel();
      }
      loot.used = true;
      this.fx.ring(loot, 0x00e5ff, 32);
      this.options.view.notice('Ядро данных найдено · Эвакуация на входе');
      audio.play('pickup', 0.92);
    } else if (loot.kind === 'cache' && loot.weapon) {
      const weapon = loot.weapon;
      const duplicate = this.guns.some(gun => gun.id === weapon && gun.variant === loot.variant);
      const collect = (slot: number) => {
        if (loot.used || this.ended) return;
        this.takeWeapon(weapon, slot, loot.variant, true);
        if (duplicate) this.credits += 9;
        const rare = weapon === rareWeapons[this.metro.biome];
        if (rare && loot.room === this.metro.secret) this.expedition.rare = true;
        if (rare && this.condition === 'market') this.credits += 14;
        startOpening(loot, this.elapsed);
        this.options.view.notice(weapons[weapon].name + ' · ' + (duplicate ? 'Боезапас и разбор комплекта +9 кр.' : weapons[weapon].type));
        audio.at('crate', loot);
        audio.play('pickup');
        this.refreshLoot();
        this.locateInteraction();
        this.syncHud();
        this.options.view.saveActive();
      };
      if (duplicate) collect(this.activeSlot);
      else this.options.view.compareWeapon(weapon, collect, undefined, undefined, loot.variant);
      return;
    } else if (loot.kind === 'med' && this.hp < this.maxHp) {
      this.heal(this.fieldHealing);
      startOpening(loot, this.elapsed);
      this.options.view.updateMap();
      this.fx.ring(this.player, 0x46ff91, 24);
      audio.play('pickup', 1.08);
    } else if (loot.kind === 'tech') {
      const biome = this.metro.biome;
      const available = availableImplants(biome).filter(id => !this.combat.has(id));
      const options: ImplantId[] = [];
      const offer = randomFrom(this.metro.seed ^ Math.imul(loot.room.id + 1, 0x5cae2847));
      const compatible = this.guns.flatMap(gun => weaponPartners(gun.id));
      for (let index = 0; index < 3 && available.length; index++) {
        const preferred = index === 0 && biome !== 'metro' ? available.filter(id => biomeGear(biome).implants.includes(id))
          : index === 1 && offer() < .63 ? available.filter(id => compatible.includes(id)) : [];
        const pool = preferred.length ? preferred : available;
        const id = pool[Math.floor(offer() * pool.length)];
        options.push(id);
        available.splice(available.indexOf(id), 1);
      }
      if (options.length) audio.at('seals', loot);
      const price = this.installCost(loot);
      this.options.view.chooseImplant(options, id => {
        if (loot.used || this.ended || this.credits < price || !options.includes(id)) return;
        this.credits -= price;
        startOpening(loot, this.elapsed);
        this.combat.add(id);
        this.refreshLoot();
        this.options.view.saveActive();
        this.options.view.notice(implants[id].name + ' установлен');
        audio.play('implant');
      }, price);
    }
    this.refreshLoot();
    this.locateInteraction();
    this.syncHud();
    if (loot.used) this.options.view.saveActive();
  }

  private canPayEvent(cost?: EventCost) {
    return (cost?.credits ?? 0) <= this.credits && (!cost?.item || this.pouch[cost.item] > 0);
  }

  private payEvent(cost?: EventCost) {
    this.credits -= cost?.credits ?? 0;
    if (cost?.item) this.pouch[cost.item]--;
  }

  private deployEvent(foes: readonly EnemyId[]) {
    const points = this.room.spawns.filter(point => DISTANCE(point, this.player) >= 34 &&
      !blocked(this.metro, point.x, point.y, 12)).slice(0, foes.length);
    return points.length === foes.length && this.force.alive + foes.length <= 8
      ? this.force.deploy(points, foes) : [];
  }

  private gunDropPoint(): Point {
    let best = this.player;
    let space = -1;
    for (let i = 0; i < 8; i++) {
      const angle = this.aim + Math.PI + i * Math.PI / 4;
      const p = { x: this.player.x + Math.cos(angle) * 21, y: this.player.y + Math.sin(angle) * 21 };
      if (!inRoom(this.room, p.x, p.y) || blocked(this.metro, p.x, p.y, 7) || !canSee(this.metro, this.player, p)) continue;
      const clearance = Math.min(42, ...this.loot.filter(item => !item.used && item.room === this.room).map(item => DISTANCE(item, p)));
      if (clearance > space) { space = clearance; best = p; }
    }
    return best;
  }

  private setGroundGun(item: Loot, gun: Gun) {
    item.gun = gun;
    item.sprite.setTexture('gear', gun.id).setScale(.56);
  }

  private dropGun(gun: Gun, point: Point) {
    const sprite = this.add.image(point.x, point.y, 'gear', gun.id).setDepth(6);
    const item: Loot = { x: point.x, y: point.y, kind: 'groundGun', room: this.room, sprite, frame: '', used: false, travel: 0 };
    this.setGroundGun(item, gun);
    this.loot.push(item);
    this.markers.set(item, this.add.image(point.x, point.y, 'rot-props', 'mark-cache').setDepth(8).setVisible(false));
  }

  private takeWeapon(weapon: WeaponId, slot = this.activeSlot, variant?: Variant, fromCache = false) {
    const equipped = this.guns.find(gun => gun.id === weapon && (!fromCache || gun.variant === variant));
    if (equipped) {
      equipped.rounds = this.combat.magazine(weapon, equipped.variant);
      equipped.reloadAt = 0;
    }
    else {
      this.dropGun(this.guns[slot], this.gunDropPoint());
      this.guns[slot] = this.combat.makeGun(weapon, variant);
    }
  }

  private eventReward(reward: EventReward) {
    switch (reward.kind) {
      case 'credits': this.credits += reward.amount; break;
      case 'cores': this.cores += reward.amount; break;
      case 'damage': this.hurt(reward.amount, 'trap', true); break;
      case 'threat': this.security?.add(reward.amount); break;
      case 'heal': this.heal(reward.amount); break;
      case 'weapon': {
        const equipped = this.guns.some(gun => gun.id === reward.id);
        this.takeWeapon(reward.id);
        if (equipped) return `Магазин оружия «${weapons[reward.id].name}» пополнен.`;
        break;
      }
      case 'implant':
        if (this.combat.has(reward.id)) {
          this.credits += DUPLICATE_EVENT_IMPLANT_CREDITS;
          return `Имплант «${implants[reward.id].name}» уже в сборке. Получено ${DUPLICATE_EVENT_IMPLANT_CREDITS} кр.`;
        }
        this.combat.add(reward.id);
        this.options.audio.play('implant');
        break;
      case 'consumable': this.pouch[reward.id]++; break;
    }
  }

  private collectParcel() {
    const id=this.metro.line;
    if(!id || this.expedition.parcel || this.options.view.stats.errands[id]) return;
    if(lineProgress(this.expedition)<lines[id].count) return;
    this.expedition.parcel=true;
    this.options.view.transmit([lines[id].speaker,lines[id].received]);
  }

  private finishEvent(site: ExpeditionEvent, outcome: EventOutcome) {
    this.expedition.events++;
    this.collectParcel();
    let receipt = outcome.notice;
    for (const reward of outcome.rewards) receipt = this.eventReward(reward) ?? receipt;
    if (this.ended) return;
    if (site.id === 'gang-truce') {
      receipt += ' ' + this.encounters.deals.side(site.choice === 0 ? 'thorns' : site.choice === 1 ? 'frame' : undefined);
    }
    const prop = this.loot.find(item => item.kind === 'event' && item.room?.id === site.roomId);
    if (prop) startOpening(prop, this.elapsed);
    this.refreshLoot();
    this.syncHud();
    this.options.view.updateMap();
    this.options.view.saveActive(site.record);
    if (site.id === 'unknown-signal') {
      const { source, text } = records[site.record];
      this.options.view.transmit([source, text]);
    }
    this.options.view.notice(receipt, 3700);
    this.options.audio.play(site.id === 'unknown-signal' ? 'terminal' : 'pickup');
  }

  private heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + this.combat.healing(amount));
  }

  private serviceOffline(room: Room) {
    return this.condition === 'blackout' && room !== this.metro.entry && this.elapsed % 20 < 10;
  }

  private serviceStatus(roomId: number) {
    return { spent: this.spentMedStations.has(roomId), credits: this.credits, hp: this.hp, maxHp: this.maxHp, healAmount: this.combat.healing(supplies.heal.amount), threat: Math.floor(this.security?.score ?? 0) };
  }

  private buyService(service: SupplyService, roomId: number) {
    const { cost, amount } = supplies[service];
    if (this.credits < cost || this.ended) return;
    let receipt: string;
    if (service === 'heal') {
      if (this.hp >= this.maxHp || this.spentMedStations.has(roomId)) return;
      this.spentMedStations.add(roomId);
      this.refreshLoot();
      if (this.destination?.kind === 'service' && this.destination.roomId === roomId) this.destination = undefined;
      this.options.view.updateMap();
      const before = this.hp;
      this.heal(amount);
      receipt = 'Восстановлено ' + (this.hp - before) + ' HP. Потрачено ' + cost + ' кр.';
      this.fx.ring(this.player, 0x46ff91, 24);
    } else {
      if (!this.security || this.security.score < 1) return;
      this.security.reduce(amount);
      receipt = 'Угроза снижена до ' + Math.floor(this.security.score) + '%. Потрачено ' + cost + ' кр.';
      this.fx.ring(this.player, 0x69a5ff, 32);
    }
    this.credits -= cost;
    this.options.audio.play('terminal');
    this.syncHud();
    this.options.view.saveActive();
    return receipt;
  }

  private marketStock(roomId: number, rotation: number, previous?: WeaponId) {
    const biome = this.metro.biome;
    const stock = makeStock(this.metro.seed, roomId, rotation, previous, biome, this.gunIds, this.combat.augments);
    if (this.condition === 'market') {
      return stock.map(offer => {
        if (offer.kind === 'weapon') {
          const id = rareWeapons[biome];
          return { ...offer, id: previous === id || this.gunIds.includes(id) ? offer.id : id, price: offer.price - 9 };
        }
        return { ...offer, price: offer.price + (offer.kind === 'implant' ? 12 : 7) };
      });
    }
    return stock;
  }

  private marketBlock(offer: MerchantOffer) {
    if (offer.sold) return 'Продано';
    if ((offer.kind === 'implant' && this.combat.has(offer.id)) ||
        (offer.kind === 'weapon' && this.guns.some(gun => gun.id === offer.id))) return 'Уже есть';
    return this.credits < offer.price ? 'Не хватает кредитов' : '';
  }

  private openMerchant(site: Merchant, npc: Loot) {
    const greeting=shopTalk(this.past.districts[this.metro.biome]?.sale);
    const refresh=()=>restockPrice(site)-(greeting && !site.rotation ? 6 : 0);
    this.options.view.merchant(() => ({
      greeting: greeting ? greeting+(!site.rotation ? ' Для своих первая смена товара вдвое дешевле.' : '') :
        this.metro.biome==='slums' ? 'Поставки идут дворами, под охраной рынка. На улицу за товаром никто не выходит.' :
        'Пост заперт снаружи. Товар приходит в грузовых капсулах по служебной линии.',
      stock: site.stock, credits: this.credits, refresh: refresh(),
      rotation: site.rotation, installed: this.combat.augments,
      blocked: site.stock.map(offer => this.marketBlock(offer)),
      cyber: this.cyber, previews: site.stock.map(offer => offer.kind === 'implant' ? this.implantPreview(offer.id) : undefined)
    }), (action, slot) => {
      if (action === 'restock') {
        const cost = refresh();
        if (this.credits < cost) return;
        const oldWeapon = site.stock.find(offer => offer.kind === 'weapon')?.id;
        site.stock = this.marketStock(site.roomId, site.rotation + 1, oldWeapon);
        site.rotation++;
        this.credits -= cost;
      } else {
        const offer = site.stock[action];
        if (!offer || this.marketBlock(offer)) return;
        if (offer.kind === 'weapon') this.takeWeapon(offer.id, slot ?? this.activeSlot);
        else if (offer.kind === 'implant') this.combat.add(offer.id);
        else this.pouch[offer.id]++;
        this.credits -= offer.price;
        offer.sold = true;
        const district = this.telemetry.city?.districts[this.metro.biome];
        if (district) district.sale = { kind: offer.kind, id: offer.id };
        if (offer.kind === 'implant') this.options.audio.play('implant');
      }
      npc.workAt = this.elapsed;
      this.finishTransaction('trade');
    });
  }

  private clinicBlock(site: Clinic, implant: ClinicImplantId) {
    if (site.installed) return 'Операция завершена';
    if (this.combat.has(implant)) return 'Уже установлен';
    return this.maxHp - clinicCosts[implant] < 40 ? 'Недостаточно максимального HP' : '';
  }

  private openClinic(site: Clinic, npc: Loot) {
    this.options.view.clinic(() => ({
      offers: site.offers, installed: site.installed, maxHp: this.maxHp, augments: this.combat.augments,
      blocked: site.offers.map(implant => this.clinicBlock(site, implant)),
      cyber: this.cyber, previews: site.offers.map(implant => this.implantPreview(implant)),
      calibration: { done: this.combat.isCalibrated, available: this.credits >= CALIBRATION_COST,
        preview: this.implantPreview(undefined, true) }
    }), implant => {
      if (!site.offers.includes(implant) || this.clinicBlock(site, implant)) return;
      this.maxHp -= clinicCosts[implant];
      this.hp = Math.min(this.hp, this.maxHp);
      this.combat.add(implant);
      site.installed = implant;
      npc.workAt = this.elapsed;
      this.finishTransaction('clinic');
    }, () => {
      if (this.combat.isCalibrated || this.credits < CALIBRATION_COST) return;
      this.combat.calibrate();
      this.credits -= CALIBRATION_COST;
      npc.workAt = this.elapsed;
      this.finishTransaction('clinic');
    });
  }

  private finishTransaction(sound: Sound) {
    this.options.audio.play(sound);
    this.syncHud();
    this.options.view.saveActive();
  }

  private useConsumable(item: ConsumableId) {
    if (this.pouch[item] === 0) return;
    if (item === 'medkit') {
      if (this.hp >= this.maxHp) return;
      this.heal(consumables[item].amount);
    } else {
      if (!this.security || this.security.score <= 0) return;
      this.security.reduce(consumables[item].amount);
    }
    this.pouch[item]--;
    this.fx.ring(this.player, item === 'medkit' ? 0x46ff91 : 0x69a5ff, 30);
    this.finishTransaction(item === 'medkit' ? 'pickup' : 'terminal');
  }

  private updateSecurity(dt: number) {
    const security = this.security;
    if (!security) return;
    const level = security.level;
    if (level > this.threatAudio) this.options.audio.play('threat', 0.91 + 0.09 * level);
    this.threatAudio = level;
    const eligible = this.room.kind === 'combat' && !this.room.safe && !this.room.cleared &&
      (this.force.alive > 0 || security.warningIn(this.room.id));
    security.update(dt, eligible ? this.room.id : undefined, () => {
      if (this.force.alive > 6) return [];
      return this.room.spawns.filter(point => DISTANCE(point, this.player) >= 56 &&
        !blocked(this.metro, point.x, point.y, 12) &&
        this.force.active.every(enemy => enemy.hp <= 0 || DISTANCE(point, enemy) > enemy.radius + 13)).slice(0, 2);
    }, (points, stage) => {
      this.force.reinforce(points, stage);
      this.options.audio.play('reinforce', stage === 2 ? 0.85 : 1.08);
      this.options.view.notice(stage === 2 ? 'Элитное подкрепление · Дополнительное ядро' : 'Подкрепление прибыло');
      this.options.view.saveActive();
    });
  }

  private enterRoom() {
    const found = this.metro.rooms.find(room => inRoom(room, this.player.x, this.player.y));
    if (found === this.room) return;
    for (let i = this.loot.length - 1; i >= 0 && this.loot[i].gun; i--) {
      const item = this.loot.pop()!;
      this.markers.get(item)?.destroy();
      this.markers.delete(item);
      item.sprite.destroy();
    }
    if (!found) return;
    this.room = found;
    if (found.kind === 'boss' && !this.bossDown && !found.discovered) {
      this.story('contact', false);
      this.options.view.bossCall(this.metro.biome);
      this.options.audio.encounter(this.metro.biome);
    }
    if (found.safe) this.projectiles.clearHostile();
    if (!found.discovered) {
      found.discovered = true;
      if (found.kind === 'secret' || found.kind === 'combat' && !found.relay && retainsRoute(this.metro, [found.id])) {
        this.expedition.sectors++;
      }
      this.scenery.reveal(found);
      if (found.kind === 'combat' && !found.safe && (found.id + this.seed) % 3 === 1) {
        const spot = found.spawns.find(p => this.scenery.hasSurveyed(p) && !blocked(this.metro,p.x,p.y,11));
        if (spot) {
          this.traces.stamp({ ...spot, kind:found.style%2 ? 'blood':'oil', angle:.37 },this.fx.light);
          for (let i=0;i<3;i++) this.traces.stamp({ x:spot.x-7+i*7,y:spot.y+(i%2 ? 9 : 6),
            kind:i===1 ? 'chip':'brass',angle:i*2.35 },this.fx.light);
        }
      }
      if (found.kind === 'boss' && !this.bossDown) this.options.audio.play(this.metro.biome === 'zero' ? 'zero-entry' : this.metro.biome === 'data' ? 'chorus-entry' : this.metro.biome === 'rot' ? 'matriarch-entry' : this.metro.biome === 'iron' ? 'architect-entry' : this.metro.biome === 'slums' ? 'butcher' : 'warden-entry');
      this.options.view.updateMap();
      this.refreshLoot();
    }
    this.force.enter(found);
    this.force.prepare(this.player, this.elapsed);
    this.industry?.enter(found, this.elapsed);
    this.colony?.enter(found, this.elapsed);
    this.network?.enter(found, this.elapsed);
    this.anomalies?.enter(found, this.elapsed);
    this.combat.enterSector();
  }

  private scorch(at: Point, radius: number) {
    if (!this.scenery.hasSurveyed(at)) return;
    const light = this.fx.light || this.options.controls.touch;
    this.traces.stamp({x:at.x,y:at.y+3,angle:0,kind:'burn'},light);
    // Mark only the first solid face reached by the blast, never the room behind it.
    for (const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1]]) {
      for (let n = 4; n <= radius; n += 4) {
        const x=at.x+dx*n, y=at.y+dy*n;
        const tile=this.metro.tiles[Math.floor(y/TILE)]?.[Math.floor(x/TILE)] ?? Tile.Void;
        if (!solid(tile)) continue;
        if (tile!==Tile.Void && this.scenery.hasSurveyed({x,y})) {
          const outward=Math.atan2(-dy,-dx);
          this.fixtures.hit({x,y},outward,this.fx,(sound,p)=>this.options.audio.at(sound,p));
          this.traces.stamp({x,y,angle:outward,kind:'burn'},light);
        }
        break;
      }
    }
  }

  private wallContact(point: Point, outward: number, weapon?: WeaponId) {
    const face = { x: point.x + Math.cos(outward) * 3, y: point.y + Math.sin(outward) * 3 };
    if (!this.range && !this.scenery.hasSurveyed(face)) return;
    if (!this.fx.light) this.living.contact(point, this.elapsed);
    this.fixtures?.hit(point, outward, this.fx, (sound, at) => this.options.audio.at(sound, at));
    this.fx.impact(face, 0xd8b38a, outward);
    this.options.audio.at('wall', face, 1.16);
    this.traces.stamp({ ...face, kind: finishFor('shot', weapon) === 'plasma' ? 'burn' : 'chip', angle: outward }, this.fx.light || this.options.controls.touch);
  }

  private damage(target: Target, amount: number, source: DamageSource, knock?: Point, weapon?: WeaponId, modules?: ImplantId[]) {
    if (this.ended) return;
    const enemy = target as Enemy;
    const material = enemyMaterial(enemy.kind);
    const audio = this.options.audio;
    const before = enemy.hp;
    const hit = this.force.damage(enemy, amount, this.elapsed, knock, source !== 'beam');
    if (!hit) return;
    const loss = before - enemy.hp;
    this.range?.score(enemy,loss);
    const t = this.telemetry;
    if (weapon && source !== 'echo' && source !== 'chain') t.guns[weapon] = (t.guns[weapon] ?? 0) + loss;
    if (modules) {
      credit(t, loss, modules);
      if (source === 'chain') t.chain += loss;
      if (source === 'support' && modules[0] !== 'mirrorStep' && enemy.hp <= 0) t.droneKills++;
    }
    const audible = source !== 'rival' && source !== 'machine' || this.inCombatView(enemy, enemy.radius);
    if (enemy.hp > 0 || weapon) {
      const direction = knock ? Math.atan2(knock.y, knock.x) : weapon ? Math.atan2(this.player.y - enemy.y, this.player.x - enemy.x) : undefined;
      const contact = direction === undefined ? enemy : {
        x: enemy.x + Math.cos(direction) * enemy.radius * 0.72,
        y: enemy.y + Math.sin(direction) * enemy.radius * 0.72
      };
      if (source !== 'infection' && source !== 'plasma' && source !== 'acid' && this.inCombatView(enemy, enemy.radius) &&
          this.elapsed - (enemy.visual.contactAt ?? -Infinity) >= .055) {
        enemy.visual.contactAt = this.elapsed;
        const guarded = hit < amount;
        this.fx.shotImpact(contact, direction, material, weapon, guarded);
        const armor = enemy.kind === 'guard' || enemy.kind === 'merc' || enemy.kind === 'archivist' || enemy.kind === 'zeroGuard';
        if (weapon && armor && !guarded && direction !== undefined && this.elapsed - (enemy.visual.plateAt ?? -Infinity) > .6) {
          enemy.visual.plateAt = this.elapsed;
          this.fx.armorPlate(contact, direction);
        }
        if (audible) audio.at(guarded ? 'armor-chip' : material === 'organic' ? 'hit-flesh' : material === 'signal' ? 'hit-phase' : 'hit-chassis', contact);
      }
    }
    if (enemy.hp <= 0) {
      this.encounters?.slain(enemy);
      const boss = enemy.kind === biomes[this.metro.biome].boss;
      const heavy = boss || enemy.kind === 'brute' || enemy.kind === 'merc' || enemy.kind === 'breaker';
      const finish = enemy.visual.finish = finishFor(source, weapon);
      if (finish && this.inCombatView(enemy, enemy.radius)) collapse(this.fx, enemy, finish);
      if (!this.range && this.inCombatView(enemy) && this.scenery.hasSurveyed(enemy)) {
        if (finish === 'plasma' || heavy && material === 'metal') this.scorch(enemy,heavy ? 44 : 24);
        if (material !== 'signal') this.traces.stamp({x:enemy.x+4,y:enemy.y+5,angle:enemy.angle*.32,
          kind:material === 'organic' ? 'blood' : 'oil'},this.fx.light || this.options.controls.touch);
      }
      if (this.inCombatView(enemy, enemy.radius)) {
        this.fx.wreck(enemy, enemy.angle, enemies[enemy.kind].tint, heavy, material, Object.hasOwn(rotEnemies, enemy.kind));
      }
      if (audible) audio.at(enemy.kind === 'zeroCore' ? 'zero-break' : enemy.kind === 'chorus' ? 'chorus-break' : enemy.kind === 'matriarch' ? 'matriarch-break' : enemy.kind === 'architect' ? 'architect-break' : boss ? 'warden-break' : material === 'organic' ? 'organic-collapse' : material === 'signal' ? 'signal-collapse' :
        material === 'flight' ? 'drone-fall' : 'destroy', enemy, enemy.kind === 'brute' ? .79 : 1);
      if (heavy) this.shake(100, boss ? 0.006 : 0.0035);
      const offer = this.expedition.plan.contract;
      if (offer?.id === 'enemy' && offer.biome === this.metro.biome && enemy.kind === contractEnemy(offer)) {
        this.expedition.targetKills++;
      }
      if (source === 'rival' || enemy.room.kind === 'boss' && !boss || enemy.kind === 'turret' || enemy.kind === 'rotTurret' || enemy.kind === 'ironMite' || enemy.kind === 'ironSentry' || enemy.kind === 'rotMite' || enemy.kind === 'dataClone' || enemy.kind === 'chorusVoice' || enemy.kind === 'zeroSegment') {
        this.weaponEffects.onKill(target, false);
        return;
      }
      const infected = this.weaponEffects.hasInfection(target.id);
      if (source !== 'machine' && this.combat.has('hive') && infected) this.combat.deployDrones(1, 2, 'hive');
      if (this.combat.has('bloodRush') && (source === 'melee' || source === 'dash')) {
        this.dashAt = Math.max(this.elapsed, this.dashAt - .48);
      }
      if (source !== 'machine' && this.combat.has('paradox') && this.combat.profile.tier === 3) this.dashAt = Math.max(this.elapsed, this.dashAt - .35);
      if (source === 'bone' && this.combat.has('boneLatch')) this.dashAt = Math.max(this.elapsed, this.dashAt - .42);
      const city = t.city;
      if (city && source !== 'machine' && enemy.gang && !city.gangs.includes(enemy.gang)) city.gangs.push(enemy.gang);
      if (city && boss) city.districts[this.metro.biome]!.boss = true;
      if (source !== 'machine' && this.combat.has('borrowed') && !t.memory) {
        t.echoes = (t.echoes ?? 0) + 1;
        if (!(t.echoes % 3)) {
          t.memory = material === 'flight' ? 'drone' : material === 'signal' || heavy ? 'pulse' : 'volley';
          this.options.view.notice('Чужая память · ' + ({ drone:'Дрон', pulse:'Импульс', volley:'Залп' }[t.memory]) + ' на следующем выстреле');
        }
      }
      this.kills++;
      if (boss && !this.expedition.bosses.includes(this.metro.biome)) this.expedition.bosses.push(this.metro.biome);
      if (!this.range) {
        const bounty = 30 + 5 * depths.indexOf(this.metro.biome);
        this.credits += boss ? bounty : this.condition === 'scavenged' ? 2 : enemy.kind === 'brute' ? 6 : 3;
      }
      if (this.room.kind === 'combat') this.security?.add(enemy.elite ? 6 : 2.4);
      if (enemy.elite) {
        this.expedition.elites++;
        this.cores++;
        this.credits += 10;
        this.options.view.notice('Элитная цель уничтожена · Ядро данных +1');
      }
      if (boss) {
        this.bossDown = true;
        this.battleUntil = this.elapsed;
        this.farewell = new LastStand(this, this.metro.biome, enemy, this.elapsed);
        if (this.metro.biome === 'zero') audio.scene();
        else audio.score(`score-${this.metro.biome}`);
        this.story('contact');
        this.story('victory');
        this.evidence('boss');
        const cores = expeditionBossReward(this.metro.biome, this.dive);
        this.cores += cores;

        this.options.view.notice(this.exitReady ? 'Выход открыт · Ядра данных +' + cores :
          enemies[enemy.kind].name + ' повержен · Ядра данных +' + cores, 5500);
        this.refreshLoot();
      }
      this.weaponEffects.onKill(target);
      this.combat.emit('kill', { target, source, infected });
    }
    if (source !== 'rival') this.combat.emit('hit', { target, source });
  }

  private suppressTech(seconds: number) {
    if (!this.ended && this.combat.damp(seconds)) this.options.view.notice('Подавление · Повторы, цепи и фазовые усиления', 1400);
  }

  private blink(angle: number) {
    const source = { ...this.player };
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let landing = source;
    let entered = false, left = false;
    for (let distance = 4; distance <= 48; distance += 4) {
      const x = source.x + dx * distance, y = source.y + dy * distance;
      if (blocked(this.metro, x, y, 7)) {
        const tiles = [[-7, -7], [7, -7], [-7, 7], [7, 7]].map(([ox, oy]) =>
          this.metro.tiles[Math.floor((y + oy) / TILE)]?.[Math.floor((x + ox) / TILE)] ?? Tile.Void);
        if (left || tiles.some(tile => solid(tile) && tile !== Tile.Block)) break;
        entered = true;
      } else {
        if (entered) left = true;
        landing = { x, y };
      }
    }
    if (DISTANCE(landing, source) < 12) return;
    Object.assign(this.player, landing);
    this.fx.afterimage(source, angle, .75);
    this.options.audio.play('data-ghost');
  }

  private bloodDrop() {
    this.traces.stamp({ x: this.player.x, y: this.player.y + 4, kind: 'drop', angle: this.foot * 2.4 },
      this.fx.light || this.options.controls.touch);
  }

  private get suitIntegrity() {
    return Math.min(this.hp / this.maxHp,1-(this.telemetry.wear ?? 0)/100);
  }

  private hurt(amount: number, from: Attacker, triggeredTrap = false, ownerId?:number) {
    if (this.ended || this.room.safe ||
        (!triggeredTrap && (this.elapsed < this.protectedUntil || this.elapsed < this.dashEnd))) return;
    const suffered = this.combat.absorb(amount);
    if (from==='colony' || Object.hasOwn(rotEnemies,from))
      this.telemetry.spores=Math.min(3,(this.telemetry.spores ?? 0)+1);
    this.telemetry.wear = Math.min(100,(this.telemetry.wear ?? 0)+amount*.68);
    if (suffered > 0) {
      this.telemetry.incoming.push({ from, loss: Math.min(this.hp, suffered), time: this.elapsed });
      if (this.telemetry.incoming.length > 4) this.telemetry.incoming.shift();
    }
    this.hp = Math.max(0, this.hp - suffered);
    if (suffered > 0 && this.hp < this.maxHp * .55) this.bloodDrop();
    this.hurtAt = this.elapsed;
    this.protectedUntil = this.elapsed + 0.50;
    this.fx.burst(this.player, 0xff394d, 10, 87);
    this.options.audio.play('hurt');
    this.shake(95, 0.005);
    if (suffered > 0) this.options.controls.feedback(30);
    if (suffered > 0) this.combat.emit('damage', { amount: suffered });
    if (suffered > 0 && this.combat.has('emergencyNano')) {
      for (const enemy of this.force.active) {
        if (DISTANCE(enemy, this.player) < 55 && canSee(this.metro, enemy, this.player)) this.weaponEffects.infect(enemy, false);
      }
    }
    if (this.hp === 0 && this.combat.has('secondHeart') && !this.telemetry.revived) {
      this.telemetry.revived = true;
      this.hp = Math.min(35, this.maxHp);
      this.protectedUntil = this.elapsed + 1.6;
      this.fx.burst(this.player, 0xff7992, 14, 68);
      this.options.view.notice('Второе сердце запущено · Резерв исчерпан');
      this.options.audio.play('electric');
      this.nextSave = this.elapsed;
    }
    if (this.hp === 0) {
      const hunt=this.encounters.state;
      if (ownerId!==undefined && ownerId===hunt.hunterId && !hunt.escaped && !hunt.trophy && this.telemetry.city) {
        this.telemetry.city.rival={index:hunt.hunter,meetings:this.telemetry.city.rival?.meetings ?? 1,gun:this.guns[this.activeSlot].id,biome:this.metro.biome};
      }
      this.finish('death');
    }
  }

  private shake(duration: number, amount: number) {
    if (!this.options.view.settings.shake) return;
    this.cameras.main.shake(duration, amount * (0.65 + this.fx.strength * 0.35), amount >= 0.005);
  }

  private get insideEntry() {
    return this.room === this.metro.entry && inRoom(this.room, this.player.x, this.player.y);
  }

  lessonAction(action: LessonAction) {
    if (this.insideEntry) this.lesson?.record(action);
  }

  private trainAtEntry() {
    const { view, controls } = this.options;
    const inside = this.insideEntry;
    const request = inside ? view.takeGuide() : undefined;
    if (request) {
      this.lessonAim = this.aim;
      this.lesson = new EntryGuide(request.step, (text, goal) => view.guide(text, goal), index => {
        if (!request.replay) view.saveLessonProgress(index);
        if (index >= lessonLength) {
          view.storyFlag('tutorial');
          view.guide('');
          this.lesson = undefined;
        }
      });
    }
    if (view.guideSkipped) { this.lesson = undefined; return; }
    this.lesson?.update(inside, controls.touch, view.settings.keys, this.combat.abilityRadius, !!this.security);
    if (!inside || !this.lesson) return;
    if (this.lesson.step === 'aim' && Math.abs(Phaser.Math.Angle.Wrap(this.aim - this.lessonAim)) > .2) {
      this.lessonAction('aim');
    }
    if (this.walking && this.lesson.step === 'move') {
      this.lessonAim = this.aim;
      this.lessonAction('move');
    }
  }

  private contextGuide() {
    const { view } = this.options;
    if (!view.settings.hints || this.lesson && this.insideEntry || this.elapsed < this.battleUntil ||
        this.elapsed - this.hurtAt < 1.4 || (this.room.kind === 'boss' && !this.bossDown) || !this.quiet() || this.security?.warningIn(this.room.id)) {
      view.clearTip();
      return;
    }
    const kind = this.nearby?.kind;
    const nearby: Partial<Record<Loot['kind'], TipId>> = {
      cache: 'loot', tech: 'implants', med: 'loot', merchant: 'merchant',
      clinic: 'clinic', event: 'event', gate: 'secret', evac: 'evac'
    };
    const candidates = [
      this.sawHostileRay && 'rayWarning', this.hurtAt !== -Infinity && 'retreat', this.sawAutomaticReload && 'autoReload',
      this.security?.level && 'threatControl', depthTip(this.metro.biome), kind && nearby[kind], this.exitReady && this.room.kind === 'boss' && 'evac',
      this.combat.augments.size > 0 && 'load', (this.pouch.medkit > 0 || this.pouch.jammer > 0) && 'supplies',
      (this.security?.score ?? 0) > 0 && 'threat'
    ].filter((tip): tip is TipId => !!tip);
    view.contextTip(candidates);
  }

  private story(moment: Moment, radio = true) {
    if (this.dive) return;
    const id = `${this.metro.biome}.${moment}` as const;
    const view = this.options.view;
    if (view.discoverStory(id) && radio) view.relayStory(id);
    return id;
  }

  private quiet() {
    return !this.projectiles.hasHostile && !this.force.active.some(enemy => enemy.hp > 0 &&
      DISTANCE(enemy, this.player) < 150 && canSee(this.metro, this.player, enemy));
  }

  private openRoute() {
    const next = biomes[this.metro.biome].next;
    if (next) {
      this.story('victory', false);
      const airlock = this.story('airlock', false);
      this.options.view.chooseDescent(biomes[next].name, () => this.finish('evacuation'), () => this.descend(next), airlock);
    } else {
      this.options.view.discoverStory('zero.victory');
      this.story('airlock', false);
      this.options.view.openFinale(id => this.finish('victory', id));
    }
  }

  private descend(biome: BiomeId) {
    if (!this.exitReady || biomes[this.metro.biome].next !== biome) return;
    const carry = this.checkpoint();
    if (!carry) return;
    this.options.audio.play('door');
    this.scene.restart({ ...this.options, biome, carry, checkpoint: undefined });
  }

  private sampleExpedition() {
    const p = this.expedition;
    p.peakLoad = Math.max(p.peakLoad, this.combat.profile.load);
    p.peakTier = Math.max(p.peakTier, this.combat.profile.tier);
    p.peakImplants = Math.max(p.peakImplants, this.combat.augments.size);
  }

  private finish(outcome: RunOutcome, finale?: EndingId) {
    if (this.ended) return;
    this.sampleExpedition();
    this.ended = true;
    this.options.audio.scene('menu');
    if (outcome !== 'death') {
      this.options.audio.play('door');
      this.options.audio.score('score-extract');
    }
    this.syncHud();
    if (outcome === 'death') {
      this.options.controls.enable(false);
      this.aimMark.clear();
      this.heldWeapon.setVisible(false);
      this.hands.hide();
      this.cast?.hide();
      this.trim?.hide();
      this.options.view.resultScreen(outcome, reveal => { this.death = { clock: 0, reveal }; });
    } else if (finale) {
      this.options.controls.enable(false);
      this.aimMark.clear();
      this.options.audio.play('zero-return');
      this.options.view.resultScreen(outcome, undefined, finale);
    } else {
      this.options.view.resultScreen(outcome);
    }
  }

  private animateDeath(dt: number) {
    const death = this.death;
    if (!death) return;
    death.clock += dt;
    const phase = death.clock / DEATH_ANIMATION;
    this.rig.hide();
    this.pilot.clearTint().setAlpha(1);
    if (this.metroPilot) {
      this.pilotLegs.setVisible(false);
      animate(this.pilot, 'diver-down', phase, false, true);
    } else {
      animate(this.pilot, 'pilot-death', phase);
      animate(this.pilotLegs, 'pilot-legs-death', phase);
    }
    this.fx.update(dt);
    if (phase >= 1) {
      this.death = undefined;
      death.reveal();
    }
  }

  setPaused(paused: boolean) {
    if (paused === this.paused) return;
    this.paused = paused;
    this.options.audio.setPaused(paused);
    this.options.controls.reset();
    if (paused) this.options.view.saveActive();
  }

  portrait(canvas: HTMLCanvasElement) {
    this.rig.portrait(canvas, this.implants, this.cyber, !!this.combat.droneCount, this.suitIntegrity, this.telemetry.spores);
  }
  get implants() { return this.combat.augments; }
  get cyber() { return this.combat.profile; }
  implantPreview(id?: ImplantId, calibrate = false) { return this.combat.preview(id, calibrate); }
  get mapSites(): MapSite[] {
    const sites: MapSite[] = [];
    for (const { kind, room, x, y, used } of this.loot) {
      const sector = kind === 'evac' ? this.metro.entry : kind === 'exit' ? this.metro.boss : room;
      if (used || !sector?.discovered) continue;
      const base = { roomId: sector.id, x, y };
      if (kind === 'service') {
        const { spent, healAmount, credits } = this.serviceStatus(sector.id);
        const offline = this.serviceOffline(sector);
        const cost = supplies.heal.cost;
        const detail = spent ? 'кассета израсходована' : '+' + healAmount + ' HP · ' + cost + ' кр.';
        sites.push({ ...base, kind, spent, offline, canHeal: !spent && !offline && sector.cleared && credits >= cost,
          label: 'Сервис · ' + detail + (offline ? ' · нет питания' : !sector.cleared ? ' · под охраной' : '') });
      } else if (kind === 'med' && sector.cleared) {
        sites.push({ ...base, kind, canHeal: true, label: 'Аптечка · +' + this.combat.healing(this.fieldHealing) + ' HP' });
      } else if (kind === 'event' && this.eventIn(sector.id)?.phase === 'ready') {
        sites.push({ ...base, kind, label: 'Событие' });
      } else if (kind === 'evac' || kind === 'exit' || kind === 'merchant' || kind === 'clinic' || kind === 'relay') {
        const label = { evac: 'Эвакуация', exit: 'Спуск', merchant: 'Торговец', clinic: 'Клиника', relay: 'Реле' }[kind];
        sites.push({ ...base, kind, label });
      }
    }
    return sites;
  }

  get mapTarget() {
    return this.destination && this.mapSites.some(site => sameTarget(site, this.destination)) ? this.destination : undefined;
  }

  setMapTarget(target?: MapTarget) {
    if (target && !this.mapSites.some(site => sameTarget(site, target))) return;
    this.destination = target && { kind: target.kind, roomId: target.roomId };
    this.options.view.saveActive();
  }

  mapPath(site: MapSite): Point[] {
    return this.scenery.routeTo(this.player, site);
  }

  pinRoom(id?: number) {
    if (id !== undefined && !this.metro.rooms.some(room => room.id === id && room.discovered)) return;
    this.mapPin = id;
    this.options.view.saveActive();
  }

  get selectedSlot() { return this.activeSlot; }
  get assignment() { return this.encounters.assignment; }
  get gunVariants() { return this.guns.map(gun => gun.variant); }
  get gunIds() { return this.guns.map(gun => gun.id); }

  equip(id: WeaponId) {
    const index = this.guns.findIndex(gun => gun.id === id);
    if (index >= 0) this.activeSlot = index;
  }

  private mouseTarget(): Point | undefined {
    const controls = this.options.controls;
    if (!controls.touch && controls.mouse.moved) {
      const cursor = this.options.mobile.toCanvas(controls.mouse);
      return this.cameras.main.getWorldPoint(cursor.x, cursor.y);
    }
  }

  private angleToTarget(point: Point) {
    const dx = point.x - this.player.x;
    const dy = point.y - this.player.y;
    return dx || dy ? Math.atan2(dy, dx) : this.aim;
  }

  private stickAim() {
    const controls = this.options.controls;
    const stick = controls.right;
    if (controls.touch && Math.hypot(stick.x, stick.y) > .12) {
      const angle = Math.atan2(stick.y, stick.x);
      if (!this.options.view.settings.touch.assist) return angle;
      let best = .145;
      let adjusted = angle;
      for (const enemy of this.force.active) {
        if (enemy.hp <= 0 || !enemy.sprite.visible || DISTANCE(enemy, this.player) > 170) continue;
        const direction = Math.atan2(enemy.y - this.player.y, enemy.x - this.player.x);
        const delta = Phaser.Math.Angle.Wrap(direction - angle);
        if (Math.abs(delta) >= best || !canSee(this.metro, this.player, enemy)) continue;
        best = Math.abs(delta);
        adjusted = angle + delta * .34;
      }
      return adjusted;
    }
    return this.aim;
  }

  private movePilot(dt: number) {
    const controls = this.options.controls;
    const input = controls.movement;
    const magnitude = Math.hypot(input.x, input.y);
    const direction = magnitude > 0.12 ? Math.atan2(input.y, input.x) : this.aim;
    this.walking = false;
    if (controls.take('dash') && this.elapsed >= this.dashAt) {
      this.dashDuration = this.combat.dashCooldown;
      this.dashAt = this.elapsed + this.dashDuration;
      this.dashEnd = this.elapsed + DASH_TIME;
      this.dashDirection = direction;
      this.walkAngle = direction;
      this.dashTrailAt = this.elapsed;
      this.stepDistance = 0;
      this.combat.startDash(this.player, direction);
      this.lessonAction('dash');
      this.fx.ring(this.player, 0x00e5ff, 22, 0.18);
      this.options.audio.play('dash');
      this.options.audio.play('breath', this.hp < this.maxHp * .28 ? 1.12 : 1, .25);
      controls.feedback(18);
    }
    if (this.elapsed < this.dashEnd) {
      const from = { ...this.player };
      move(this.metro, this.player, Math.cos(this.dashDirection) * 359 * dt, Math.sin(this.dashDirection) * 359 * dt, 7);
      this.combat.emit('dash', { from, to: this.player });
      if (this.elapsed >= this.dashTrailAt) {
        this.dashTrailAt = this.elapsed + 0.034;
        this.fx.afterimage(from, this.aim, 1);
      }
    } else if (magnitude > 0.12) {
      const speed = this.combat.speed * Math.min(magnitude, 1);
      const { x, y } = this.player;
      move(this.metro, this.player, Math.cos(direction) * speed * dt, Math.sin(direction) * speed * dt, 7);
      const travelled = Math.hypot(this.player.x - x, this.player.y - y);
      this.stepDistance += travelled;
      if (travelled > 0.01) {
        this.walking = true;
        this.walkAngle = this.metroPilot ? Math.atan2(this.player.y - y, this.player.x - x) : direction;
        this.stride = (this.stride + travelled / (this.metroPilot ? 34 : 43)) % 1;
      }
      const step = this.metroPilot ? 17 : 21.5;
      if (this.stepDistance >= step) {
        this.stepDistance -= step;
        const tile = this.metro.tiles[Math.floor(this.player.y / TILE)]?.[Math.floor(this.player.x / TILE)];
        const metal = tile === Tile.TrackX || tile === Tile.TrackY || tile === Tile.Plate;
        const surface = tile === Tile.Grate ? 'step-grate' : metal ? 'step-metal' : this.metro.biome === 'rot' ? 'step-wet' :
          this.metro.biome === 'zero' ? 'step-fracture' : 'step';
        const soundStep = this.foot++;
        if (this.hp < this.maxHp * .28 && soundStep % 5 === 0) this.bloodDrop();
        this.traces.step(this.player, this.walkAngle, soundStep,
          this.force.bloodAt(this.player) || this.traces.inBlood(this.player),
          surface === 'step-wet' || (!this.range && this.scenery.puddle(this.room, this.player)), this.fx.light || this.options.controls.touch);
        this.options.audio.play(surface, soundStep % 2 ? 1.058 : .96);
        if (soundStep % 4 === 1) this.options.audio.play('harness', .98 + .07 * Math.sin(this.elapsed), .21);
        if (soundStep % 4 === 3 && this.implants.size && this.combat.techOnline)
          this.options.audio.play('prosthetic', 1 + .04 * this.cyber.tier, .18);
        if (!this.fx.light && soundStep % 2 === 0 && (surface === 'step-wet' || surface === 'step-fracture')) {
          this.fx.atmosphere(this.player, 'motes', surface === 'step-wet' ? 0xa2cc8e : 0xa4a3f1, direction + Math.PI);
        }
      }
    }

    for (const enemy of this.force.active) {
      if (enemy.hp <= 0 || enemy.kind === 'dataClone') continue;
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const gap = Math.hypot(dx, dy);
      const overlap = enemy.radius + 6 - gap;
      if (overlap > 0 && gap > 0.1 && this.elapsed >= this.dashEnd) {
        move(this.metro, this.player, dx / gap * overlap, dy / gap * overlap, 7);
      }
    }

  }

  private drawPilot(reload: number, fireSpan: number, inspect: number) {
    const dashing = this.elapsed < this.dashEnd;
    const dash = 1 - (this.dashEnd - this.elapsed) / DASH_TIME;
    const hurt = this.elapsed - this.hurtAt;
    const fired = fireSpan > 0 ? this.elapsed - this.firedAt : Infinity;
    const legClip = dashing ? 'dash' : this.walking ? 'run' : 'idle';
    // A shorter weight transfer on the injured side. Input, speed and hitbox are unchanged.
    const limp = this.walking && !dashing && this.hp < this.maxHp*.28;
    const stride = limp ? this.stride + .069*Math.sin(this.stride*Math.PI*2) : this.stride;
    const legs = dashing ? dash : this.walking ? stride : this.elapsed * 0.76;
    const body: CarryAction = hurt < 0.21 ? 'hurt' : dashing ? 'dash' : fired < fireSpan ? 'shoot' : reload >= 0 || inspect > 0 ? 'reload' :
      this.walking ? 'run' : 'idle';
    const bodyPhase = body === 'hurt' ? hurt / 0.21 : body === 'shoot' ? fired / fireSpan : body === 'reload' ? (reload >= 0 ? reload : inspect) : legs;
    const { x, y } = this.player;
    this.pilotShadow.setPosition(Math.round(x), Math.round(y + (this.metroPilot ? 13 : 5)));
    const dip = limp ? Math.round(2*Math.max(0, Math.sin(this.stride*Math.PI*2))) : 0;
    this.pilot.setPosition(Math.round(x), Math.round(y)+dip);
    if (this.metroPilot) {
      const travel = facingOctant(this.walkAngle);
      animate(this.pilotLegs, `diver-legs-${travel}-${legClip}`, legs, !dashing, true);
      this.pilotLegs.scaleX = .5 * buildWidth(this.options.view.stats.look);
      const bob = this.walking ? .65 * Math.sin(stride * Math.PI * 4) : .35 * Math.sin(this.elapsed * 4);
      const tuck = body === 'dash' || body === 'hurt' ? 2 : body === 'reload' ? 1 : 0;
      if (body === 'shoot') this.pilot.x -= Math.cos(this.aim) * (1 - bodyPhase);
      this.pilot.y += bob + tuck * Math.sin(bodyPhase * Math.PI);
      this.pilotLegs.setPosition(Math.round(x), Math.round(y));
    } else {
      animate(this.pilotLegs, 'pilot-legs-' + legClip, legs, !dashing);
      const direction = Math.round(this.walkAngle / (Math.PI / 4)) * (Math.PI / 4);
      this.pilotLegs.setPosition(Math.round(x - 5 * Math.cos(direction)), Math.round(y + 4 - 5 * Math.sin(direction)))
        .setRotation(direction);
      this.pilot.setRotation(this.aim);
    }
    this.hands.cuffs(hasCuffs(this.implants, this.cyber));
    const source = this.range ? undefined : this.scenery.lightAt(this.player);
    const light = source?.tint ?? 0xffffff;
    if (hurt < .055) this.pilot.setTint(0xffbdcb);
    else if (source && Math.abs(source.dx) > .16) {
      const rim = source.dx > 0;
      this.pilot.setTint(rim ? 0xffffff : light, rim ? light : 0xffffff, light, light);
    } else this.pilot.setTint(light);
    this.pilotLegs.setTint(light);
    this.pilotLegs.setAlpha(this.elapsed < this.protectedUntil ? 0.82 : 1);
    this.pilot.setAlpha(this.pilotLegs.alpha);
    this.trim?.follow(this.pilot,facingOctant(this.aim));
    this.rig.draw(this.pilot, this.implants, this.cyber, facingOctant(this.aim), this.elapsed, !!this.combat.droneCount, this.fx, this.suitIntegrity, this.telemetry.spores);
    return { action: body, phase: bodyPhase, source };
  }

  private shoot(dt: number, mouseTarget?: Point) {
    const { controls, audio } = this.options;
    const previousSlot = this.activeSlot;
    if (controls.take('slot1')) this.activeSlot = 0;
    if (controls.take('slot2')) this.activeSlot = 1;
    if (controls.take('swap')) this.activeSlot = 1 - this.activeSlot;
    if (this.activeSlot !== previousSlot) {
      this.lessonAction('swap');
      audio.play('swap-weapon', this.activeSlot ? .91 : 1);
    }
    for (const gun of this.guns) this.combat.tickGun(gun, dt);
    const gun = this.guns[this.activeSlot];
    const art = shotArt[gun.id];
    const feel = weaponFeel[gun.id];
    const manualReload = controls.take('reload');
    if ((manualReload || gun.rounds === 0) && this.combat.reload(gun)) {
      if (gun.rounds > 0 && manualReload) this.lessonAction('reload');
      else if (!manualReload) this.sawAutomaticReload = true;
      audio.play(reloadCue[feel.reload], feel.report);
    }
    const firing = controls.touch ? Math.hypot(controls.right.x, controls.right.y) > 0.27 : controls.mouseDown;
    if (firing) {
      const muzzle = { x: this.player.x + Math.cos(this.aim) * 14, y: this.player.y + Math.sin(this.aim) * 14 };
      const nose = this.force.active.some(target => target.hp > 0 &&
        DISTANCE(muzzle, target) < target.radius + 3 && DISTANCE(this.player, target) < target.radius + 16);
      const insideBarrel = mouseTarget && DISTANCE(this.player, mouseTarget) < DISTANCE(this.player, muzzle);
      const origin = insideBarrel || nose || blocked(this.metro, muzzle.x, muzzle.y, 1) ? this.player : muzzle;
      const cost = bloodCost(gun.id);
      const blood = this.combat.has('bloodPact') && this.hp > cost;
      const memory = this.telemetry.memory;
      if (this.combat.fire(gun, gun.id === 'mono' || gun.id === 'bone' ? this.player : origin, this.aim, blood, (this.expedition.shots[gun.id] ?? 0) + 1)) {
        if (blood) this.hp = Math.max(1, this.hp - cost);
        if (memory) {
          this.telemetry.memory = undefined;
          this.combat.changeHeat(16);
          if (memory === 'drone') this.combat.deployDrones(1, 3, 'borrowed');
          if (memory === 'pulse') {
            this.fx.field(this.player, 0xc59aff, 82, .25);
            for (const enemy of this.force.active) {
              if (enemy.hp > 0 && DISTANCE(enemy, this.player) < 82 && canSee(this.metro, enemy, this.player))
                this.damage(enemy, 28, 'support', undefined, undefined, ['borrowed']);
            }
          }
          if (memory === 'volley') for (const offset of [-.21, 0, .21])
            this.projectiles.spawn(origin, { angle: this.aim + offset, speed: 441, range: 202, damage: 15,
              tint: 0xc59aff, secondary: 'support', module: 'borrowed' });
        }
        this.expedition.shots[gun.id] = (this.expedition.shots[gun.id] ?? 0) + 1;
        if (this.range) this.range.results.shots++;
        this.firedWeapon = gun.id;
        this.firedAt = this.elapsed;
        this.lessonAction('fire');
        this.fx.shot(origin, this.aim, gun.id, this.expedition.shots[gun.id] ?? 0);
        if (feel.casing) {
          const eject = this.aim + 1.8;
          const point = { x: this.player.x + Math.cos(eject) * 12, y: this.player.y + Math.sin(eject) * 12 };
          if (!blocked(this.metro, point.x, point.y, 1) && (this.range || this.scenery.hasSurveyed(point))) {
            this.options.audio.at(feel.casing === 'shell' ? 'hull-drop' : 'brass-drop', point, .98 + .09 * Math.sin(this.elapsed * 5), false, .28);
            this.traces.stamp({ ...point, kind: feel.casing === 'shell' ? 'shell' : 'brass', angle: eject }, this.fx.light || this.options.controls.touch);
          }
        }
        const shots = this.expedition.shots[gun.id] ?? 0;
        const report = gun.id === 'verdict' ? 'shard' : gun.id === 'mincer' ? 'grave' :
          gun.id === 'lullaby' ? 'prism' : gun.id === 'fault' ? 'pulse' : gun.id;
        if (gun.id === 'lullaby' || gun.id === 'fault') audio.play('electric', gun.id === 'fault' ? .69 : 1.38, .32);
        if (gun.id === 'mincer' || gun.id === 'verdict') audio.play('armor-chip', gun.id === 'mincer' ? 1.2 : .73, .42);
        audio.play(`gun-${report}`, feel.report * (1 + (shots % 3 - 1) * .026));
        this.shake(feel.shake, art.kick * .78);
      }
    }
    const reload = gun.reloadAt ? 1 - (gun.reloadAt - this.elapsed) / this.combat.reloadDuration(gun.id, gun.variant) : -1;
    const firingAge = this.elapsed - this.firedAt;
    const fireSpan = this.firedWeapon === gun.id ? feel.settle : 0;
    if (this.walking || firing || reload>=0 || previousSlot!==this.activeSlot || this.elapsed<this.battleUntil ||
        this.elapsed<this.dashEnd || Math.abs(this.aim-this.restAim)>.02 || this.projectiles.hasHostile) {
      this.resting=0;
      this.restAim=this.aim;
    } else this.resting+=dt;
    const inspect = Phaser.Math.Clamp((this.resting%16-7)/1.55,0,1);
    const checking = inspect<1 ? inspect : 0;
    const pose = this.drawPilot(reload, fireSpan, checking);
    const kick = fireSpan && firingAge < fireSpan ? Math.pow(1 - firingAge / fireSpan, 2) : 0;
    const action = reload >= 0 ? reloadPose(feel.reload, reload) : undefined;
    const lift = Math.sin(Math.PI*checking);
    const rotation = this.aim - Math.sign(Math.cos(this.aim))*lift*(.84+.13*Math.sin(checking*15)) + (action?.twist ?? feel.lift * kick * (feel.reload === 'spool' ? -1 : 1));
    this.hands.draw(this.pilot, this.heldWeapon, gun.id, this.aim, rotation,
      art.recoil * kick + (action?.back ?? 0) + 4 * lift, action?.side ?? 0, pose.action, pose.phase);
    if (this.fx.strength > .4) this.cast?.draw(this.player, pose.source, dt);
    else this.cast?.hide();
    if (controls.take('ability') && this.elapsed >= this.abilityAt) {
      this.abilityDuration = this.combat.ability(this.player) * (this.condition === 'blackout' ? 1.40 : 1);
      this.abilityAt = this.elapsed + this.abilityDuration;
      this.options.audio.play('tech-surge', .81, .38);
      controls.feedback(25);
      this.lessonAction('emp');
    }
  }

  private intercept(unit: Enemy, type: Report) {
    if (unit.room.kind !== 'combat' || this.room.kind === 'boss' || this.room.safe ||
        this.elapsed < this.nextIntercept + (this.lastReport === type ? 22 : 0)) return;
    if (type === 'spot' && !this.inCombatView(unit, unit.radius)) return;
    if (type === 'watch' && (this.elapsed < this.battleUntil || this.projectiles.hasHostile)) return;
    const line = intercept(this.metro.biome, unit, type);
    const known = type === 'spot' && unit.gang && this.past.gangs.includes(unit.gang);
    if (this.options.view.broadcast(known ? [line[0], unit.gang === 'thorns'
      ? 'Это Риф. Я был там, когда он положил наших. Один не лезь!'
      : 'Риф вернулся! Узнаю этот шлем. Кто у нас остался после прошлой встречи?'] : line, unit.kind)) {
      this.nextIntercept = this.elapsed + (type === 'spot' ? 4 : 19);
      this.lastReport = type;
    }
  }

  private crewCall() {
    const t = this.telemetry;
    if (this.elapsed < t.nextCall || this.ended || this.elapsed - this.hurtAt < 7) return;
    const call = (flag: number, name: string, text: string) => {
      if (!this.options.view.crewCall(name, text)) return;
      t.radio |= flag;
      t.nextCall = this.elapsed + 55;
    };
    if (!(t.radio & 8) && this.echo?.site.read) {
      call(8, 'Марк', 'Риф, оставь снаряжение там. Я потом сам за ним схожу. Ты только отметь место.');
    } else if (!(t.radio & 1) && this.cyber.tier === 3) {
      call(1, 'Вера', 'Риф, датчик на шее зашкаливает. Если найдёшь клинику, попроси калибровку. Аптечки сейчас действуют слабее.');
    } else if (!(t.radio & 16) && this.security && this.security.level >= 2) {
      call(16, 'Кира', 'Риф, у меня весь канал забит вызовами охраны. Если увидишь сервисный терминал, сбрось тревогу.');
    } else if (!(t.radio & 32) && t.droneKills >= 3) {
      call(32, 'Марк', 'Твои дроны уже троих сняли. Скажи им, что за ремонт я всё равно беру с тебя.');
    } else if (!(t.radio & 64) && t.vampire >= 25) {
      call(64, 'Вера', 'У тебя после боя пульс ровнее, чем до него. Я дважды проверила датчики.');
    } else if (!(t.radio & 128) && this.expedition.relays === 1 && this.room.kind === 'secret') {
      call(128, 'Кира', 'Стой, я запишу, где ты свернул. У меня на плане здесь сплошная стена.');
    } else if (!(t.radio & 2) && this.cores >= 3 && this.room.kind === 'entry') {
      call(2, 'Марк', 'Столько ядер за один рейс! Давай я уже открою шлюз, пока ты не передумал возвращаться.');
    } else if (!(t.radio & 4) && this.hp < this.maxHp * .3 && !this.pouch.medkit) {
      call(4, 'Кира', 'Риф, я вижу твой пульс. И аптечек у тебя нет. Проверь по карте путь к шлюзу.');
    }
  }

  private syncAudio() {
    this.nextAudio = this.elapsed + .20;
    const inside = inRoom(this.room, this.player.x, this.player.y);
    const safe = this.room.safe || this.room.kind === 'entry';
    const boss = this.room.kind === 'boss' ? this.force.boss : undefined;
    const bossFight = !!boss && (!!boss.lastContact || this.inCombatView(boss, boss.radius));
    const engaged = !safe && this.force.active.some(enemy => enemy.hp > 0 && enemy.state !== 'idle' &&
      DISTANCE(enemy, this.player) < 225 && canSee(this.metro, enemy, this.player));
    if (inside && !engaged && !bossFight && !this.projectiles.hasHostile && this.elapsed >= this.battleUntil) {
      if (this.elapsed > 4 && !(this.lesson && this.insideEntry) && !this.encounters.state.evacuation &&
          (safe || this.room.cleared)) this.encounters.hail();
      const flag = 256 << (depthOf(this.metro.biome) - 1);
      const t = this.telemetry;
      if (this.recorder?.audible(this.room, this.player) && this.quiet() && this.options.view.broadcast(lostLine[this.metro.biome])) {
        this.recorder.site.heard = true;
        t.nextCall = Math.max(t.nextCall, this.elapsed + 12);
        this.options.view.saveActive();
      } else if (this.past.districts[this.metro.biome]?.boss && !(t.radio & flag) && this.elapsed >= t.nextCall &&
          this.options.view.broadcast(localNews[this.metro.biome])) {
        t.radio |= flag;
        t.nextCall = this.elapsed + 28;
      } else this.crewCall();
      if (this.incidents.quiet(this.room, this.player, this.elapsed, at => this.scenery.hasSurveyed(at) && this.fixtures.canProject(at),
          line => this.options.view.broadcast(line), this.options.audio, this.strange)) {
        this.strange = undefined;
        t.strange = true;
        t.nextCall = this.elapsed + 22;
        this.options.view.saveActive();
      }
      if (!safe && this.elapsed >= this.nextIntercept && !this.encounters.pending) {
        const voice = this.force.active.find(e => e.state === 'idle' && e.hp > 0 && DISTANCE(e,this.player)<96 &&
          !canSee(this.metro,this.player,e) && this.force.active.some(other => other !== e && other.hp > 0 &&
            other.state === 'idle' && other.gang === e.gang && DISTANCE(other,e)<92));
        if (voice) this.intercept(voice,'murmur');
      }
      this.scenery.passages.listen(this.room, this.player, this.elapsed,
        (cue, point) => this.options.audio.at(cue, point, .9, true));
    }
    if (this.hp > 0 && this.hp < this.maxHp * .35 && !this.telemetry.assisted) {
      const friend = this.past.bonds?.findIndex((level,i) => level >= 2 && this.telemetry.city?.contacts?.includes(i) && bond(this.telemetry.city,i) >= 2) ?? -1;
      if (friend >= 0) {
        this.telemetry.assisted = true;
        this.supplies.medkit++;
        this.options.view.transmit([divers[friend].name,voices[friend].aid],'urgent');
        this.options.view.notice('Запас друга · Аптечка +1');
        this.nextSave = this.elapsed;
      }
    }
    if (engaged) this.battleUntil = this.elapsed + 6.4;
    const technical = TECHNICAL_STYLES.includes(this.room.style) || this.room.kind === 'secret';
    const biome = this.metro.biome;
    const ambience: Ambience = safe && inside ? 'safe' : biome === 'zero' ? 'zero-air' : biome === 'data' ? 'data-air' :
      biome === 'rot' ? 'rot-air' : biome === 'iron' ? 'foundry' : biome === 'slums' ? 'slum-air' :
      !inside || technical ? 'tunnel' : bossFight ? 'danger' : 'platform';
    const sheltered = safe && inside && (biome !== 'metro' || this.room.kind !== 'entry');
    this.options.audio.acoustics(!inside ? 'tunnel' : safe ? 'quiet' : this.room.kind === 'boss' ? 'hall' :
      technical || biome === 'iron' ? 'metal' : this.room.width * this.room.height >= 210 ? 'hall' : 'open');
    this.soundscape.update(this.elapsed, this.player, safe && inside ? [] : this.force.active,
      this.hp / this.maxHp, this.cyber.tier, this.combat.heat, this.combat.techOnline);
    const score: Music = bossFight ? (biome === 'zero' ? 'final-boss' : 'boss') : biome;
    if (!this.farewell || biome !== 'zero') this.options.audio.scene(score, ambience, sheltered);
  }

  private inCombatView(point: Point, radius = 0) {
    const camera = this.cameras.main;
    return Math.abs(point.x - camera.midPoint.x) <= camera.displayWidth / 2 + radius &&
      Math.abs(point.y - camera.midPoint.y) <= camera.displayHeight / 2 + radius && canSee(this.metro, this.player, point);
  }

  private fitCamera() {
    const camera = this.cameras.main;
    const zoom = this.options.mobile.cameraZoom;
    this.touchCamera = this.options.controls.touch;
    if (this.range) {
      camera.setZoom(Math.min(camera.width/512,camera.height/288)).centerOn(256,144);
      return;
    }
    // Allow the camera to follow near the edge instead of pushing the diver under the pad.
    const extraX = this.touchCamera ? Math.ceil(camera.width / (2 * zoom)) : 0;
    const extraY = this.touchCamera ? Math.ceil(camera.height / (2 * zoom)) : 0;
    camera.setZoom(zoom).setBounds(-extraX, -extraY, Scenery.width + 2 * extraX, Scenery.height + 2 * extraY);
  }

  update(_time: number, delta: number) {
    if (!this.sceneReady || this.paused || document.hidden || this.options.mobile.waitingForLandscape) return;
    const dt = Math.min(delta / 1000, 0.033);
    if (this.ended) {
      this.animateDeath(dt);
      return;
    }
    if (this.touchCamera !== this.options.controls.touch) this.fitCamera();
    this.elapsed += dt;
    this.combat.setTime(this.elapsed);
    this.fx.level = this.options.view.settings.effects;
    this.fx.flashes = this.options.view.settings.flashes;
    this.fx.light = this.options.view.settings.quality === 'light';
    this.projectiles.showTrails = !this.fx.light && this.fx.level !== 'reduced';
    if (!this.range) this.scenery.quality(this.fx.light);
    const mouseTarget = this.mouseTarget();
    this.aim = mouseTarget ? this.angleToTarget(mouseTarget) : this.stickAim();
    this.movePilot(dt);
    if (mouseTarget) this.aim = this.angleToTarget(mouseTarget);
    if (this.range) {
      this.range.update(this.elapsed,dt,this.player);
      this.updateFiring(dt,mouseTarget);
      this.projectiles.update(this.metro,this.player,this.force.active,dt);
      this.weaponEffects.update(dt);
      this.fx.update(dt);
      this.drawReticle();
      if (this.elapsed>=this.nextHud) {
        this.nextHud=this.elapsed+.067;
        this.syncHud();
      }
      return;
    }
    this.enterRoom();
    this.scenery.descent.update(this.player, this.elapsed, this.fx.light || this.fx.level === 'reduced');
    this.force.prepare(this.player, this.elapsed);
    this.recorder?.update(this.elapsed, this.fx.flashes && !this.fx.light && this.fx.level !== 'reduced');
    this.fixtures.tick(this.room, this.elapsed, this.fx, at => this.scenery.hasSurveyed(at));
    this.incidents.power(this.room,this.player,this.elapsed,this.fx,this.options.audio,
      p=>this.scenery.hasSurveyed(p) && this.fixtures.canProject(p));
    this.incidents.tick(this.room, this.elapsed, this.fx, this.projectiles.hasHostile || this.elapsed < this.battleUntil);
    this.scenery.animateDecor(this.room, this.elapsed, this.fx.strength, this.living, this.fx.flashes);
    const exitReady = this.exitReady;
    for (const item of this.loot) {
      if (item.room !== this.room) continue;
      animateLoot(item, this.elapsed, dt, DISTANCE(item, this.player), item.kind !== 'exit' || exitReady,
        this.metroPilot, this.fx.flashes && this.fx.level !== 'reduced');
    }
    this.locateInteraction();
    this.echo?.update(this.metro, this.player, this.room, this.elapsed,
      !this.nearby && this.echo.site.roomId === this.room.id && this.room.cleared && this.quiet());
    const nearby = this.nearby;
    this.lootMarker.setVisible(!!nearby && nearby.sprite.alpha > 0.5);
    if (nearby && this.lootMarker.visible) this.lootMarker.setPosition(nearby.x, nearby.y + nearby.sprite.displayHeight * .42)
      .setAlpha(0.7 + Math.sin(this.elapsed * 5) * 0.13);
    const interacting = this.options.controls.take('interact');
    if (interacting) this.interact();
    this.trainAtEntry();
    if (this.paused || this.ended || this.encounters.state.landmark?.inside) return;
    if (this.options.controls.take('medkit')) this.useConsumable('medkit');
    if (this.options.controls.take('jammer')) this.useConsumable('jammer');

    this.updateFiring(dt,mouseTarget);
    this.pulse.tick(this.room,this.player,dt);
    if (this.ended) return;
    this.encounters.update(this.room, this.security?.score ?? 0, dt);
    if (this.ended) return;
    this.force.update(this.player, this.elapsed, dt);
    if (!this.ended && this.farewell?.update(this.elapsed, this.fx, this.options.audio,
        this.inCombatView(this.farewell.origin, 40))) {
      this.farewell = undefined;
      if (this.metro.biome === 'zero') {
        this.options.audio.score('score-zero');
        if (!this.dive) this.options.view.lidaCall();
      }
    }
    this.force.drawPresence(this.player, this.elapsed, point => this.scenery.glimpse(this.player, point),
      this.fx.flashes && this.fx.strength > .4);
    const anomalies = this.anomalies;
    anomalies?.update(this.player, this.force.active, this.elapsed, dt, this.force.boss?.phase ?? -1, this.fx.light);
    if (!this.ended) this.projectiles.update(this.metro, this.player, this.force.active, dt, anomalies?.projectileWarp);
    if (!this.ended) this.network?.update(this.player, this.force.active, this.elapsed, this.force.boss?.phase ?? -1, this.fx.light);
    if (!this.ended) this.colony?.update(this.player, this.force.active, this.elapsed, dt, this.force.boss?.phase ?? 0, this.fx.light);
    if (!this.ended) this.industry?.update(this.player, this.force.active, this.elapsed, dt, this.force.boss?.phase ?? 0);
    if (!this.ended) {
      this.weaponEffects.update(dt);
      this.updateSecurity(dt);
      this.exploration.update(this.room.id, dt);
      this.drawTrains();
    }
    this.fx.update(dt);
    const powerChanged = this.condition === 'blackout' && Math.floor(this.elapsed / 10) !== Math.floor((this.elapsed - dt) / 10);
    if (powerChanged && this.metroPilot) this.refreshLoot();
    if (this.scenery.update(this.player) || powerChanged) this.options.view.updateMap();

    if (this.room.kind !== 'entry' && this.room.kind !== 'secret' && !this.room.cleared && !this.force.alive &&
        !this.security?.warningIn(this.room.id)) {
      this.room.cleared = true;
      this.refreshLoot();
      this.options.view.updateMap();
      if (this.room.kind === 'combat' && this.loot.some(item => item.room === this.room && !item.used)) {
        const event = this.eventIn(this.room.id);
        this.options.view.notice(event ? 'Сектор зачищен · ' + eventDefinition(event).title : 'Сектор зачищен · Добыча доступна');
      }
    }
    if (this.room.shiftNode !== undefined) this.receiveSignal();
    this.drawReticle();
    if (this.elapsed >= this.nextSave) {
      this.nextSave = this.elapsed + SAVE_INTERVAL;
      this.options.view.saveActive();
    }
    if (this.elapsed >= this.nextHud) {
      this.nextHud = this.elapsed + 0.067;
      this.syncHud();
      if (!this.ended) this.contextGuide();
    }
    if (!this.ended) {
      this.options.view.tickRadio(dt);
      if (!this.dive) {
        const calm = (this.room.safe || this.room.kind === 'entry' || this.room.kind === 'boss' && this.room.cleared)
          && this.bossDown && this.quiet();
        this.options.view.offerRecap(calm ? `${this.metro.biome}.victory` : undefined);
      }
      if (this.elapsed >= this.nextAudio) this.syncAudio();
    }
  }

  private updateFiring(dt:number,mouseTarget?:Point) {
    this.combat.tickSupport(this.player, dt);
    const lure = this.combat.lure;
    this.pilotEcho.setVisible(!!lure);
    if (lure) {
      this.pilotEcho.setPosition(Math.round(lure.x), Math.round(lure.y));
      if (this.metroPilot) animate(this.pilotEcho, 'diver-body-' + facingOctant(this.aim) + '-idle', this.elapsed, true, true);
      else this.pilotEcho.setRotation(this.aim);
    }
    this.shoot(dt, mouseTarget);
    for (const [slot, sprite] of this.droneSprites.entries()) {
      const point = this.combat.dronePosition(slot, this.player);
      sprite.setVisible(!!point);
      if (point) {
        animate(sprite, this.combat.has('broodSkin') ? 'rotMite-move' : 'drone-move', this.elapsed * 3.2 + slot * 0.5, true);
        sprite.setPosition(point.x, point.y).setRotation(this.aim);
      }
    }
  }

  private drawReticle() {
    const touch = this.options.controls.touch;
    this.aimMark.setVisible(touch);
    if (!touch) return;
    const x = this.player.x + Math.cos(this.aim) * 33;
    const y = this.player.y + Math.sin(this.aim) * 33;
    this.aimMark.clear().lineStyle(1, 0x9feef5, 0.83)
      .lineBetween(x - 5, y, x - 2, y).lineBetween(x + 2, y, x + 5, y)
      .lineBetween(x, y - 5, x, y - 2).lineBetween(x, y + 2, x, y + 5);
  }

  private gateStatus() {
    const count = this.relaysOnline;
    const power = count === 2 ? 'Оба реле в сети.' : count === 1 ? 'В сети одно реле. Включи второе.' : 'Включи два реле доступа.';
    const security = this.bossDown ? 'Охрана снята.' : 'Блокировку держит ' + enemies[biomes[this.metro.biome].boss].name + '.';
    return power + ' ' + security + (this.pendingSignals ? ' Сигналов осталось ' + this.pendingSignals + '.' : '');
  }

  private interactionPrompt(): { label: string; ready: boolean; detail: string; terminal?: Hud['interactionTerminal'] } {
    const terminal = this.environmentTerminal;
    if (this.echo?.near && !this.nearby) {
      const {credits,cores}=this.echo.salvage;
      const items=[cores ? '1 ядро' : '',credits ? credits+' кр.' : ''].filter(Boolean).join(' · ');
      return { label: this.echo.site.read ? 'Перечитать запись' : 'Осмотреть тело', ready: true,
        detail: 'Позывной «Риф» · '+(!this.echo.site.read && items ? 'Вернуть '+items : 'Прошлый спуск') };
    }
    const label = this.interactionLabel();
    const item = this.nearby;
    const field = this.encounters.nearby();
    if (field && !item) return field;
    if (item?.kind === 'evac' && this.encounters.timer)
      return { label:'Уходи от меток', detail:'Когда шлюз откроется, вернись к двери', ready:false };
    if (item?.gun) return { label, ready: true, detail: (item.gun.variant ? variants[item.gun.variant][0] + ' · ' : 'До выхода из комнаты · ') + 'Патроны ' + item.gun.rounds };
    if (item?.kind === 'exit') return { label, ready: this.exitReady, detail: this.gateStatus(), terminal: 'relay' };
    if (item?.kind === 'relay') {
      return { label, ready: !!item.room?.cleared, terminal: 'relay',
        detail: item.room?.cleared ? 'Зажжёт такую же лампу на шлюзе спуска. Ядро и 20 кредитов. Угроза вырастет.' :
          'Зачисти сектор, чтобы включить реле.' };
    }
    if (item?.kind === 'service') {
      const offline = this.condition === 'blackout' && item.room !== this.metro.entry && this.elapsed % 20 < 10;
      return { label: offline ? 'Сервис обесточен · ' + Math.ceil(10 - this.elapsed % 20) + ' с' : label,
        ready: !!item.room?.cleared && !offline, terminal: 'service',
        detail: (item.room && this.spentMedStations.has(item.room.id) ? 'Медкассета израсходована' :
          'Лечение один раз · ' + supplies.heal.cost + ' кр.') + ' · Сброс тревоги ' + supplies.jam.cost + ' кр.' };
    }
    if (item?.kind === 'event' && item.room?.cleared) {
      const event = this.eventIn(item.room.id);
      if (event && eventDefinition(event).instant) return { label, ready: true, detail: 'Передача сохранится в архиве убежища. Бесплатно.' };
    }
    if (label) {
      const lockedSupplies = !item?.room?.cleared && (item?.kind === 'med' || item?.kind === 'cache' || item?.kind === 'tech');
      return { label, ready: true, detail: lockedSupplies ? 'Откроется после зачистки сектора.' : item?.variant ? variants[item.variant][0] : '' };
    }
    if (terminal && DISTANCE(this.player, terminal.point) < (terminal.kind === 'anomalies' ? 24 : 23)) {
      const duration = this.room.kind === 'boss' &&
        (terminal.kind === 'network' || terminal.kind === 'anomalies') ? terminalDurations[terminal.kind] : 0;
      const title = terminal.guide.name + ' · ';
      return { label: title + (terminal.ready ? terminal.guide.action : terminal.guide.state),
        ready: terminal.ready, terminal: 'control',
        detail: terminal.ready ? terminal.guide.detail + (duration ? ' На ' + duration + ' с.' : ' В этом секторе до конца забега.') + ' Бесплатно.' : terminal.remaining ? 'Осталось ' + terminal.remaining + ' с.' : 'Уже использован в этой экспедиции.' };
    }
    if (this.canAnswer) return { label:'Ответить Кире', ready:true, detail:'Аварийный маяк дайвера' };
    const relay = this.loot.find(loot => loot.kind === 'relay' && loot.used && loot.room === this.room &&
      DISTANCE(this.player, loot) <= 31 && canSee(this.metro, this.player, loot));
    return { label: relay ? 'Реле доступа · в сети' : '', ready: false, detail: relay ? this.gateStatus() : '', terminal: relay ? 'relay' : undefined };
  }

  private syncHud() {
    if (!this.range) this.drawInteractionMarkers();
    const gun = this.guns[this.activeSlot];
    const boss = this.force.boss;
    const shield = boss && this.force.shieldSource(boss);
    const shieldHint = shield === 'zeroSegment' ? 'Сбей сегменты НУЛЯ' : shield ? 'Уничтожь голоса ХОРА' : '';
    const relaysOnline = this.relaysOnline;
    const allRelaysOnline = relaysOnline === this.metro.relays.length;
    const debug = this.options.view.settings.debug;
    if (debug && this.elapsed >= this.diagnosticAt) {
      this.diagnosticAt = this.elapsed + 0.4;
      this.diagnostic = Math.round(this.game.loop.actualFps) + ' FPS  ·  Враги ' + this.force.liveCount +
        '  ·  Снаряды ' + this.projectiles.count + '  ·  Частицы ' + this.fx.count;
    }
    const interaction = this.range ? {label:'',ready:false,detail:'',terminal:undefined} : this.interactionPrompt();
    const terminal = this.range ? undefined : this.environmentTerminal;
    this.options.view.update({
      hp: this.hp, maxHp: this.maxHp, pouch: { ...this.pouch }, weapon: gun.id, ammo: gun.rounds, magazine: this.combat.magazine(gun.id, gun.variant), reload: !!gun.reloadAt,
      reloadPhase: gun.reloadAt ? ready(this.elapsed, gun.reloadAt, this.combat.reloadDuration(gun.id, gun.variant)) : 0,
      effects: [this.combat.has('bloodPact') ? (this.hp > bloodCost(gun.id) ? 'Выстрел · −' + bloodCost(gun.id) + ' HP' : 'Расход патронов') : '',
        this.telemetry.memory ? 'Чужая память заряжена' : '', !this.combat.techOnline ? 'Технологии подавлены' : '',
        this.combat.droneCount ? 'Дроны ×' + this.combat.droneCount : '', this.combat.lure ? 'Обманка активна' : '',
        this.elapsed < this.dashEnd ? 'Фаза рывка' : ''].filter(Boolean).join(' · '),
      dash: ready(this.elapsed, this.dashAt, this.dashDuration), ability: ready(this.elapsed, this.abilityAt, this.abilityDuration),
      cyber: this.combat.profile, armor: this.combat.armor, heat: Math.floor(this.combat.heat),
      credits: this.credits, cores: this.cores, room: this.room.name, interaction: interaction.label,
      interactionDetail: interaction.detail, interactionReady: interaction.ready, interactionTerminal: interaction.terminal,
      terminalTimer: this.range ? '' : this.encounters.timer || this.pulse.timer || (terminal?.remaining ? terminal.guide.state + ' · ' + terminal.remaining + ' с' : ''),
      boss: boss ? Math.round(boss.hp * 100 / enemies[boss.kind].hp) : -1,
      bossPhase: boss && boss.kind !== 'warden' ? boss.phase + 1 : 0,
      bossAttack: boss && bossBraced(boss) ? (shield ? 'Щит · ' : 'Броня · ') + bossMove(boss) :
        shield ? 'Щит · целей ' + this.force.active.filter(e => e.kind === shield && e.hp > 0).length :
        boss && bossExposed(boss, this.elapsed) ? 'Контратака · Урон +22%' : '',
      objective: this.range ? 'Урон '+Math.round(this.range.results.total)+' · Сбито '+this.range.results.kills :
        shieldHint ? shieldHint : this.room.shiftNode !== undefined ? 'Зачисти узел связи' :
        !allRelaysOnline ? 'Активируй реле доступа' : this.pendingSignals ? 'Зачисти узлы ◉ на карте' :
        this.bossDown ? (!this.dive && biomes[this.metro.biome].next ? 'Выбери маршрут у шлюза' : 'Эвакуируйся через шлюз') :
          'Найди и отключи ' + enemies[biomes[this.metro.biome].boss].name,
      progress: this.range ? 'За 5 с · '+this.range.rate+' урона/с' : this.expedition.plan.extended ? `РЕЛЕ ${relaysOnline}/2 · ◉ ${3-this.pendingSignals}/3` : 'РЕЛЕ ' + relaysOnline + ' / ' + this.metro.relays.length,
      threat: this.security ? Math.floor(this.security.score) : -1,
      threatLevel: this.security?.level ?? 0,
      debug: debug ? this.diagnostic : ''
    });
  }
}
