import { PassageSigns } from './wayfinding';
import { SurveyRoute } from './survey-route';
import { districtSurface, DISTRICT_GID, DISTRICT_TILES, frontages, dressErebusTiles } from './erebus-walls';
import { DECK, HULL_GID, hullTexture, wallRelief } from './hull';
import { Descent } from './descent';
import { slumNight } from './slum-night';
import type { LivingRoom } from './living-room';
import { zeroPlans } from './data/zero-rooms';
import { dataPlans } from './data/necropolis-rooms';
import { rotPlans } from './data/rot-rooms';
import Phaser from 'phaser';
import { center, MAP_H, MAP_W, randomFrom, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { Facility } from './facilities';
import type { PlatformStyle } from './metro-decor';
import { ironPlans } from './data/iron-rooms';
import { slumPlans } from './data/slum-rooms';
import { platformStyles, roomStyles } from './metro-decor';
import { animate, hasClip } from './animation';
import { metroPilotRoom, metroPilotSurface } from './metro-pilot-decor';
import type { MetroProp } from './metro-pilot-decor';
import { architectureDecor, architectureTile, ARCHITECTURE_GID, ARCHITECTURE_TILES } from './architecture-art';
import { stationDoors } from './metro-station';
import { stationDecor, stationSurface, STATION_TILE_GID } from './metro-station-art';
import { signTexture } from './signs';
import { NeonLighting } from './neon-lighting';
import type { GameLanguage, SignId } from '../ui/sign-text';

interface RoomLight {
  sprite: Phaser.GameObjects.Image;
  alpha: number;
}

interface DecorMotion {
  sprite: Phaser.GameObjects.Image;
  clip: string;
  rate: number;
  atmospheric: boolean;
}

const TILE_COLUMNS = 11;

const slumStyles: Record<string, PlatformStyle> = {
  street: { material: 2, hue: 0xff438e, sign: 'slum-street', northern: [['slum-shop', 0xff559e], ['slum-flat', 0xa184ff]],
    southern: [['slum-wall'], ['slum-cables', 0xcd63fa]], mark: 'deck-arrow' },
  market: { material: 4, hue: 0xff9467, sign: 'slum-market', northern: [['slum-stall', 0xffa05d], ['slum-shop', 0xff4489]],
    southern: [['slum-wall'], ['slum-heap', 0xfa926c]], mark: 'deck-check' },
  housing: { material: 5, hue: 0xac7bff, sign: 'slum-housing', northern: [['slum-flat', 0xad72fa], ['slum-cables', 0xff5599]],
    southern: [['slum-wall'], ['slum-heap']], mark: 'deck-x' },
  industry: { material: 1, hue: 0xffb565, sign: 'slum-utility', northern: [['slum-heap', 0xffa76d], ['slum-shop', 0xdb76fb]],
    southern: [['slum-wall'], ['slum-cables', 0xc36bfd]], mark: 'deck-check' }
};

const ironStyles: Record<string, PlatformStyle> = {
  assembly: { material: 2, hue: 0xff9a43, sign: 'mill-sign-assembly', northern: [['mill-arm', 0xffa753], ['mill-pipe', 0x7bdfff]],
    southern: [['mill-gears'], ['mill-arm', 0xe9933d]], mark: 'deck-arrow' },
  foundry: { material: 3, hue: 0xff7741, sign: 'mill-sign-foundry', northern: [['mill-smelter', 0xff8144], ['mill-pipe', 0xfa553b]],
    southern: [['mill-slag', 0xff6e3d], ['mill-vent']], mark: 'deck-x' },
  control: { material: 5, hue: 0x7bdfff, sign: 'mill-sign-control', northern: [['mill-terminal', 0x64d5fd], ['mill-pipe', 0xd98055]],
    southern: [['mill-vent'], ['mill-gears', 0xdd8835]], mark: 'deck-check' },
  cargo: { material: 4, hue: 0xf2bb56, sign: 'mill-sign-cargo', northern: [['mill-crates', 0xf2bb56], ['mill-arm', 0xefad50]],
    southern: [['mill-crates'], ['mill-gears']], mark: 'deck-arrow' }
};

const rotStyles: Record<string, PlatformStyle> = {
  lab: { material: 2, hue: 0x7cedda, sign: 'rot-sign-lab', northern: [['rot-pod', 0x8ef8db], ['rot-console', 0x6dddfb]],
    southern: [['rot-wall'], ['rot-pipes', 0xae74d9]], mark:'deck-check' },
  quarantine: { material: 4, hue: 0xff725e, sign: 'rot-sign-quarantine', northern: [['rot-broken', 0xff6b50], ['rot-console', 0x8ce8e7]],
    southern: [['rot-pipes'], ['rot-wall', 0x91ee73]], mark:'deck-x' },
  nest: { material: 1, hue: 0xaaff6b, sign: 'rot-sign-nest', northern: [['rot-wall', 0x9efd46], ['rot-ovary', 0xbe8ad7]],
    southern: [['rot-veins'], ['rot-broken', 0xc499f2]], mark:'deck-arrow' },
  flood: { material: 5, hue: 0x77d6e0, sign: 'rot-sign-flood', northern: [['rot-pipes', 0xe7a164], ['rot-pod', 0x7ee6d7]],
    southern: [['rot-wall'], ['rot-veins', 0x9bfd83]], mark:'deck-arrow' }
};

const dataStyles: Record<string, PlatformStyle> = {
  server: { material: 2, hue: 0x7d9dff, sign: 'data-sign-server', northern: [['data-rack', 0x7ca9ff], ['data-terminal', 0x9fe5ff]],
    southern: [['data-vault', 0xb5afff], ['data-cables']], mark: 'deck-arrow' },
  archive: { material: 3, hue: 0xb69bff, sign: 'data-sign-archive', northern: [['data-vault', 0xa595ff], ['data-panel', 0xbcafff]],
    southern: [['data-rack'], ['data-terminal', 0x93d9ff]], mark: 'deck-check' },
  coolant: { material: 5, hue: 0x96edff, sign: 'data-sign-coolant', northern: [['data-coolant', 0xb1faff], ['data-cables', 0x7daaff]],
    southern: [['data-panel'], ['data-coolant', 0x97eaff]], mark: 'deck-x' },
  link: { material: 4, hue: 0xff829d, sign: 'data-sign-link', northern: [['data-panel', 0xc3a3ff], ['data-rack', 0x94c3ff]],
    southern: [['data-cables'], ['data-terminal', 0xfb91ad]], mark: 'deck-check' }
};

const zeroStyles: Record<string, PlatformStyle> = {
  bridge: { material: 1, hue: 0xd7b5ff, sign: 'zero-sign-bridge', northern: [['zero-ring', 0x8056c4], ['zero-isle']],
    southern: [['zero-isle', 0x7d52b9], ['zero-fragments']], mark: 'deck-arrow' },
  rings: { material: 3, hue: 0xe9b7ff, sign: 'zero-sign-rings', northern: [['zero-ring', 0xb150a3], ['zero-ring', 0x855bd4]],
    southern: [['zero-stabilizer'], ['zero-isle']], mark: 'deck-check' },
  lab: { material: 4, hue: 0xf1d1b3, sign: 'zero-sign-lab', northern: [['zero-monolith', 0xa76cb0], ['zero-stabilizer', 0x917cbd]],
    southern: [['zero-isle'], ['zero-fragments']], mark: 'deck-x' },
  monolith: { material: 5, hue: 0xf4c6ff, sign: 'zero-sign-monolith', northern: [['zero-monolith', 0xa27af0], ['zero-monolith', 0xdd7180]],
    southern: [['zero-fragments'], ['zero-ring', 0xad69cf]], mark: 'deck-check' }
};

const styleFor = (metro: Metro, room: Room) => metro.biome === 'zero'
  ? zeroStyles[room.kind === 'boss' ? 'rings' : room.safe ? 'lab' : zeroPlans[room.style].style] : metro.biome === 'data'
  ? dataStyles[room.kind === 'boss' ? 'archive' : room.safe ? 'link' : dataPlans[room.style].style] : metro.biome === 'rot'
  ? rotStyles[room.kind === 'boss' ? 'nest' : room.safe ? 'lab' : rotPlans[room.style].style] : metro.biome === 'iron' ?
  ironStyles[room.kind === 'boss' ? 'foundry' : room.safe ? 'control' : ironPlans[room.style].style] : metro.biome === 'slums' ?
  slumStyles[room.safe ? 'market' : slumPlans[room.style].style] :
  room.kind !== 'combat' ? platformStyles[room.kind] : room.safe ? platformStyles.safe : roomStyles[room.style];

function tileVariant(seed: number, x: number, y: number) {
  const hash = Math.imul(x + 33, 73856093) ^ Math.imul(y + 17, 19349663) ^ seed;
  return Math.imul(hash ^ (hash >>> 16), 0x7feb352d) >>> 30;
}

function displayTile(metro: Metro, tile: Tile, x: number, y: number) {
  if (tile === Tile.Void) return -1;
  const variant = tileVariant(metro.seed, x, y);
  const at = (dx: number, dy: number) => metro.tiles[y + dy]?.[x + dx] ?? Tile.Void;
  const walkable = (value: Tile) => value !== Tile.Void && value !== Tile.Wall && value !== Tile.Block;
  if (tile === Tile.Wall) {
    if (walkable(at(0, 1))) return tile + (variant === 3 ? 3 : 0) * TILE_COLUMNS;
    return tile + (walkable(at(0, -1)) ? 1 : 2) * TILE_COLUMNS;
  }
  if (tile === Tile.Door) return tile + (at(1, 0) === Tile.Door || at(-1, 0) === Tile.Door ? 0 : 1) * TILE_COLUMNS;
  if (tile === Tile.TrackX && at(1, 0) !== tile && at(-1, 0) !== tile) return Tile.Grate + variant * TILE_COLUMNS;
  if ((tile === Tile.TrackY || tile === Tile.Cable) && at(0, 1) !== tile && at(0, -1) !== tile) {
    return Tile.Grate + variant * TILE_COLUMNS;
  }
  return tile + variant * TILE_COLUMNS;
}

export class Scenery {
  readonly descent: Descent;
  private readonly layer: Phaser.Tilemaps.TilemapLayer;
  private readonly relief?: Phaser.Tilemaps.TilemapLayer;
  readonly passages: PassageSigns;
  private readonly routes = new SurveyRoute();
  private topologyRevision = 0;
  private readonly surveyed = new Set<number>();
  private readonly ironCover = new Map<number, Phaser.GameObjects.Image>();
  private readonly signs = new Map<number, Phaser.GameObjects.Image>();
  private readonly decor = new Map<number, MetroProp[]>();
  private readonly lights = new Map<number, RoomLight[]>();
  private readonly cycles = new Map<number, DecorMotion[]>();
  private readonly neon?: NeonLighting;
  private readonly shutters: Phaser.GameObjects.Image[];
  private openingAt?: number;
  private animatedRoom?: number;
  private nextGlow = 0;
  private lastX = -1;
  private lastY = -1;
  private lightMode = false;

  constructor(scene: Phaser.Scene, private readonly metro: Metro, facilities: readonly Facility[], language: GameLanguage, metroPilot = false, trainRoom?: number) {
    this.passages = new PassageSigns(scene, metro, facilities, language, styleFor);
    if (metroPilot) this.neon = new NeonLighting(scene, metro, language);
    const authored = metroPilot && metro.rooms.some(room => room.architecture);
    const data = metro.tiles.map((row, y) => row.map((tile, x) => {
      const displayed = displayTile(metro, tile, x, y);
      return authored ? architectureTile(metro, x, y, tile, displayed) : displayed;
    }));
    for (const room of metro.rooms) {
      const rx = Math.floor(room.width / 2);
      const ry = Math.floor(room.height / 2);
      const style = styleFor(metro, room);
      const painted = metroPilot && !(metro.biome === 'slums' && slumNight(room));
      const stationCrossing = !!room.station && stationDoors(metro, room)[0];
      const rim = metroPilot && room.architecture?.plan ? 1 : 0;
      for (let y = room.y - ry - rim; y <= room.y + ry + rim; y++) {
        if (!metro.tiles[y]) continue;
        for (let x = room.x - rx - rim; x <= room.x + rx + rim; x++) {
          const tile = metro.tiles[y][x];
          if (tile === undefined) continue;
          const outside = Math.abs(x - room.x) > rx || Math.abs(y - room.y) > ry;
          if (outside && tile !== Tile.Wall && !(metro.biome === 'zero' && tile === Tile.Void)) continue;
          if (metroPilot) {
            data[y][x] = room.station ? stationSurface(room, x, y, stationCrossing, tile, data[y][x])
              : room.architecture ? architectureTile(metro, x, y, tile, data[y][x], room)
              : metroPilotSurface(tile, data[y][x], x, y, room, tileVariant(metro.seed, x >> 1, y >> 1), room.id === trainRoom);
            const gid = data[y][x];
            if (painted && room.architecture?.plan && !outside && (tile === Tile.Grate || tile === Tile.Stripe)) {
              // Narrow drains and paint follow the whole run. Broad aprons keep the room's floor.
              const horizontal = metro.tiles[y - 1]?.[x] !== tile && metro.tiles[y + 1]?.[x] !== tile;
              const vertical = metro.tiles[y][x - 1] !== tile && metro.tiles[y][x + 1] !== tile;
              data[y][x] = horizontal !== vertical ? DECK + (tile === Tile.Stripe ? 2 : 0) + Number(vertical)
                : districtSurface(metro, x, y);
              continue;
            }
            if (painted && !outside && (room.station
              ? gid >= STATION_TILE_GID + 32 && gid < STATION_TILE_GID + 56
              : gid >= ARCHITECTURE_GID && gid < ARCHITECTURE_GID + 240)) {
              data[y][x] = districtSurface(metro, x, y);
            }
            continue;
          }
          if (tile !== Tile.Panel && tile !== Tile.Plate) continue;
          const variant = tileVariant(metro.seed, x >> 1, y >> 1);
          if (tile === Tile.Plate && (variant === 3 || Math.abs(room.x - x) === rx)) continue;
          const quadrant = (x & 1) + 2 * (y & 1);
          data[y][x] = 4 * TILE_COLUMNS + 8 * style.material + 4 * Number(variant === 3) + quadrant;
        }
      }
    }
    if (metroPilot) {
      const preserved = metro.biome === 'slums' ? metro.rooms.filter(slumNight) : [];
      dressErebusTiles(metro, data, preserved);
    }
    const pixels = metroPilot ? TILE * 2 : TILE;
    this.descent = new Descent(scene, metro, data);
    const map = scene.make.tilemap({ data, tileWidth: pixels, tileHeight: pixels });
    const texture = metroPilot ? 'metro-pilot-tiles' : metro.biome === 'zero' ? 'zero-tiles' : metro.biome === 'data' ? 'data-tiles' : metro.biome === 'rot' ? 'rot-tiles' : metro.biome === 'iron' ? 'iron-tiles' : metro.biome === 'slums' ? 'slum-tiles' : 'metro-tiles';
    const set = map.addTilesetImage(texture, texture, pixels, pixels, 0, 0, 0)!;
    const stationSet = metroPilot && metro.rooms.some(room => room.station)
      ? map.addTilesetImage('metro-station-tiles', 'metro-station-tiles', pixels, pixels, 0, 0, STATION_TILE_GID) : null;
    const authoredSet = authored ? map.addTilesetImage(ARCHITECTURE_TILES, ARCHITECTURE_TILES,
      pixels, pixels, 0, 0, ARCHITECTURE_GID) : null;
    const sets = [set];
    if (stationSet) sets.push(stationSet);
    if (authoredSet) sets.push(authoredSet);
    let shell: Phaser.Tilemaps.Tileset | undefined;
    if (metroPilot) {
      const hull = hullTexture(scene, metro.biome);
      shell = map.addTilesetImage(hull, hull, pixels, pixels, 0, 0, HULL_GID)!;
      sets.push(shell);
    }
    if (metroPilot) sets.push(map.addTilesetImage(DISTRICT_TILES, DISTRICT_TILES, pixels, pixels, 0, 0, DISTRICT_GID)!);
    this.layer = map.createLayer(0, sets, 0, 0)!.setScale(metroPilot ? .5 : 1).setDepth(0);
    if (shell) this.relief = wallRelief(map, shell, metro, data);
    // A tile of overscan covers camera shake and rounding on the Zero level.
    if (metro.biome === 'zero') this.layer.setCullPadding(1, 1);
    this.layer.forEachTile(tile => { tile.alpha = 0.18; });
    const horizontal = metro.gate[0]?.y === metro.gate[1]?.y;
    this.shutters = metro.gate.map(tile => {
      const { x, y } = center(tile);
      return scene.add.image(x, y, 'motion', 'hatch-open/0').setRotation(horizontal ? 0 : Math.PI / 2)
        .setDepth(5).setVisible(false);
    });
    const random = randomFrom(metro.seed ^ 18);
    for (const room of metro.rooms) {
      const style = styleFor(metro, room);
      const origin = center(room);
      const halfWidth = Math.floor(room.width / 2);
      const halfHeight = Math.floor(room.height / 2);
      const businesses = facilities.filter(site => site.roomId === room.id);
      const bossSign = { metro: 'sign-warden', slums: 'slum-surgery', iron: 'mill-sign-core', rot: 'rot-sign-core', data: 'data-sign-chorus', zero: 'zero-sign-core' } as const;
      const sign = businesses.length > 1 ? 'sign-safe' : businesses[0]?.kind === 'merchant' ? 'sign-trade' :
        businesses[0]?.kind === 'clinic' ? 'sign-clinic' :
        room.kind === 'entry' ? 'sign-entry' : room.kind === 'boss' ? bossSign[metro.biome] :
        room.kind === 'secret' ? 'sign-archive' : style.sign;
      if (metroPilot && room.station) {
        const { items, lights, board } = stationDecor(scene, metro, room, language);
        this.furnish(room, items, lights, board, 'sign-station');
        continue;
      }
      if (metroPilot && room.architecture) {
        const { items, board, lights, covers, label } = architectureDecor(scene, metro, room, language, sign, businesses);
        this.furnish(room, items, lights, board, label);
        if (metro.biome === 'iron') {
          for (const cover of covers) this.ironCover.set(cover.y * MAP_W + cover.x, cover.image);
        }
        continue;
      }
      if (metroPilot) {
        const { items, lights, signX, signY, depot } = metroPilotRoom(scene, metro, room, room.id === trainRoom, businesses);
        const board = scene.add.image(origin.x + signX, origin.y + signY,
          signTexture(scene, depot ? 'sign-depot' : sign, metro.biome, style.hue, language, 2)).setDepth(3).setScale(.5).setVisible(false);
        items.push(board);
        this.furnish(room, items, lights, board, sign);
        continue;
      }
      const cycles: DecorMotion[] = [];
      const place = (frame: string, dx: number, dy: number, depth = 1) => {
        const sprite = scene.add.image(origin.x + Math.round(dx), origin.y + Math.round(dy), frame.startsWith('zero-') ? 'zero-props' : frame.startsWith('data-') ? 'data-props' : frame.startsWith('rot-') ? 'rot-props' : frame.startsWith('mill-') ? 'iron-props' : frame.startsWith('slum-') ? 'slum-props' : 'props', frame)
          .setDepth(depth).setVisible(false);
        const clip = frame + '-loop';
        if (hasClip(clip)) cycles.push({ sprite, clip, rate: 0.83, atmospheric: false });
        return sprite;
      };
      const device = (clip: string, dx: number, dy: number, rate: number, atmospheric: boolean) => {
        const sprite = scene.add.image(origin.x + Math.round(dx), origin.y + Math.round(dy), 'motion', clip + '/0')
          .setDepth(4).setVisible(false);
        cycles.push({ sprite, clip, rate, atmospheric });
        return sprite;
      };
      const items: Phaser.GameObjects.Image[] = [];
      const lights: RoomLight[] = [];
      const glow = (dx: number, dy: number, tint: number, alpha: number) => {
        const sprite = scene.add.image(origin.x + Math.round(dx), origin.y + Math.round(dy), 'effects', 'local-light')
          .setTint(tint).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setVisible(false);
        lights.push({ sprite, alpha });
      };
      const signX = -Math.min(56, halfWidth * 7);
      const beamY = -(halfHeight + 0.8) * TILE;
      const board = scene.add.image(origin.x + signX, origin.y + Math.round(beamY),
        signTexture(scene, sign, metro.biome, style.hue, language)).setDepth(3).setVisible(false);
      this.signs.set(room.id, board);
      items.push(board);
      if (metro.biome !== 'zero') items.push(device('vent-loop', 45, beamY, 2.3, false));
      glow(signX, beamY + 9, style.hue, 0.72);
      for (const [i, side] of [-1, 1].entries()) {
        const edgeX = side * (halfWidth - 1) * TILE;
        items.push(place('fixture', edgeX, beamY, 3).setTint(style.hue));
        glow(edgeX, beamY + 10, style.hue, 0.94);
        const objectX = side * (halfWidth - 1.75) * TILE;
        const upperY = -(halfHeight - 0.55) * TILE;
        const lowerY = (halfHeight - 0.3) * TILE;
        const [upper, upperLight] = style.northern[i];
        const [lower, lowerLight] = style.southern[i];
        items.push(place(upper, objectX, upperY, 3));
        items.push(place(lower, objectX, lowerY, 3).setAlpha(0.94));
        if (upperLight) glow(objectX, upperY + 7, upperLight, 0.77);
        if (lowerLight) glow(objectX, lowerY + 5, lowerLight, 0.64);
        if (upper === 'pressure-pipes' || upper === 'duct' || upper === 'slum-heap' || upper === 'mill-pipe' || upper === 'mill-smelter') device('steam-loop', objectX + 10, upperY - 1, 0.52, true);
        if (lower === 'loose-cable' || lower === 'robot-wreck' || lower === 'slum-cables' || lower === 'mill-gears') device('cable-loop', objectX + 1, lowerY, 0.57, true);
        items.push(place(style.mark, side * (halfWidth - 2) * TILE, side * TILE)
          .setTint(style.hue).setRotation(side * Math.PI / 2));
        items.push(place(metro.biome === 'zero' ? 'zero-fragments' : metro.biome === 'data' ? 'data-static' : metro.biome === 'rot' ? 'rot-water' : metro.biome === 'slums' ? 'slum-water' : 'oil', objectX - side * 8, side * (halfHeight - 2.2) * TILE)
          .setFlipX(side > 0));
      }
      for (let i = 0; i < 6; i++) {
        const dx = Math.round((random() - 0.5) * (room.width - 3));
        const dy = Math.round((random() - 0.5) * (room.height - 2));
        if (metro.tiles[room.y + dy][room.x + dx] !== Tile.Panel) continue;
        items.push(place('debris-' + (i % 5), dx * TILE, dy * TILE).setFlipX(i % 2 === 0));
      }
      for (let y = -halfHeight; y <= halfHeight; y++) {
        for (let x = -halfWidth; x <= halfWidth; x++) {
          if (metro.tiles[room.y + y][room.x + x] !== Tile.Block) continue;
          const cover = place(metro.biome === 'zero' ? 'zero-cover' : metro.biome === 'data' ? 'data-cover' : metro.biome === 'rot' ? 'rot-cover' : metro.biome === 'iron' ? 'mill-cover' : metro.biome === 'slums' ? 'slum-wall' : 'duct',
            x * TILE, y * TILE).setScale(metro.biome === 'zero' || metro.biome === 'data' || metro.biome === 'rot' || metro.biome === 'iron' ? 1 : .54).setAlpha(.95);
          items.push(cover);
          if (metro.biome === 'iron') this.ironCover.set((room.y + y) * MAP_W + room.x + x, cover);
        }
      }
      this.decor.set(room.id, items);
      this.lights.set(room.id, lights);
      this.cycles.set(room.id, cycles);
    }
  }

  props(room: Room): readonly MetroProp[] {
    return this.decor.get(room.id) ?? [];
  }

  private furnish(room: Room, items: MetroProp[], lights: RoomLight[], board: Phaser.GameObjects.Image,
    label: SignId) {
    this.signs.set(room.id, board);
    if (this.neon && !(this.metro.biome === 'slums' && slumNight(room))) {
      this.passages.clearLabel(room, board);
      frontages(board.scene, this.metro, room, items, this.passages.labels(room));
    }
    if (this.neon?.mount(room, items, board, label)) {
      const oldLights = new Set(lights.map(light => light.sprite));
      this.decor.set(room.id, items.filter(item => item.type !== 'Image' || !oldLights.has(item as Phaser.GameObjects.Image)));
      for (const { sprite } of lights) sprite.destroy();
    } else {
      this.decor.set(room.id, items);
      this.lights.set(room.id, lights);
    }
  }

  private revealTile(x: number, y: number) {
    const tile = this.layer.getTileAt(x, y);
    if (!tile || tile.index < 0) return;
    if (tile.alpha !== 1) {
      tile.alpha = 1;
      const shade = this.relief?.getTileAt(x, y);
      if (shade) shade.alpha = 1;
      if (this.relief && tile.index >= HULL_GID && tile.index < DECK) {
        for (const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) {
          if (this.layer.hasTileAt(x + dx, y + dy)) continue;
          const lip = this.relief.getTileAt(x + dx, y + dy);
          if (lip) lip.alpha = 1;
        }
      }
    }
    this.surveyed.add(y * MAP_W + x);
  }

  update(player: Point) {
    const x = Math.floor(player.x / TILE);
    const y = Math.floor(player.y / TILE);
    if (this.lastX === x && this.lastY === y) return false;
    this.lastX = x;
    this.lastY = y;
    for (let row = y - 3; row <= y + 3; row++) {
      for (let col = x - 3; col <= x + 3; col++) this.revealTile(col, row);
    }
    return true;
  }

  glimpse(from: Point, at: Point) {
    const dx = at.x - from.x, dy = at.y - from.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (TILE / 2)));
    for (let step = 1; step <= steps; step++) {
      const col = Math.floor((from.x + dx * step / steps) / TILE);
      const row = Math.floor((from.y + dy * step / steps) / TILE);
      this.revealTile(col, row);
    }
  }

  reveal(room: Room) {
    this.passages.reveal(room);
    const rx = Math.floor(room.width / 2) + 1;
    const ry = Math.floor(room.height / 2) + 1;
    for (let y = room.y - ry; y <= room.y + ry; y++) {
      for (let x = room.x - rx; x <= room.x + rx; x++) this.revealTile(x, y);
    }
    for (const item of this.decor.get(room.id) ?? []) item.setVisible(true);
    for (const light of this.lights.get(room.id) ?? []) light.sprite.setVisible(!this.lightMode);
    this.neon?.reveal(room, this.lightMode);
  }

  routeTo(from: Point, gate: Point) {
    return this.routes.path(this.metro, this.surveyed, this.topologyRevision, from, gate);
  }

  puddle(room: Room, point: Point) {
    return this.decor.get(room.id)?.some(item => item instanceof Phaser.GameObjects.Image &&
      (item.frame.name === 'wet' || item.frame.name === 'station-wet') &&
      Math.abs(item.x-point.x) < item.displayWidth*.4 && Math.abs(item.y-point.y) < item.displayHeight*.4) ?? false;
  }

  hasSurveyed(point: Point) {
    return this.surveyed.has(Math.floor(point.y / TILE) * MAP_W + Math.floor(point.x / TILE));
  }

  revealedTiles() {
    return [...this.surveyed];
  }

  restoreTiles(known: number[]) {
    for (const index of known) this.revealTile(index % MAP_W, Math.floor(index / MAP_W));
  }

  lightAt(position: Point) { return this.neon?.lightAt(position); }
  tintAt(position: Point) { return this.lightAt(position)?.tint ?? 0xffffff; }

  quality(light: boolean) {
    if (light === this.lightMode) return;
    this.lightMode = light;
    for (const room of this.metro.rooms) {
      for (const item of this.lights.get(room.id) ?? []) item.sprite.setVisible(!light && room.discovered);
      if (room.discovered) this.neon?.reveal(room, light);
    }
  }

  animateDecor(room: Room, elapsed: number, strength: number, living?: LivingRoom, flashes = true) {
    if (this.openingAt !== undefined) {
      const progress = (elapsed - this.openingAt) / 0.34;
      for (const shutter of this.shutters) {
        shutter.setVisible(progress < 1);
        if (shutter.visible) animate(shutter, 'hatch-open', progress);
      }
      if (progress >= 1) this.openingAt = undefined;
    }
    if (this.animatedRoom !== room.id) {
      for (const cycle of this.cycles.get(this.animatedRoom ?? -1) ?? []) {
        if (cycle.atmospheric) cycle.sprite.setVisible(false);
      }
      this.animatedRoom = room.id;
      this.nextGlow = 0;
    }
    if (elapsed < this.nextGlow) return;
    this.nextGlow = elapsed + (this.lightMode ? 0.22 : 0.072);
    const cycles = this.cycles.get(room.id) ?? [];
    for (const [i, cycle] of cycles.entries()) {
      if (cycle.atmospheric) cycle.sprite.setVisible(!this.lightMode);
      if (cycle.sprite.visible) animate(cycle.sprite, cycle.clip, elapsed * cycle.rate + i * 0.27, true);
    }
    const sign = this.signs.get(room.id);
    living?.update(room, this.decor.get(room.id) ?? [], elapsed, this.lightMode, sign, flashes, strength <= .4);
    if (this.neon?.tick(room, elapsed, flashes && !this.lightMode)) return;
    const beat = elapsed + room.id * .61;
    // Keep an electrical flutter on the actual sign in both graphics modes.
    const fault = beat % (this.metro.biome === 'slums' ? 4.4 : 7.9);
    const flicker = !flashes ? 1 : fault < .12 ? .78 : fault > .18 && fault < .26 ? .89 : .99;
    sign?.setAlpha(flicker);
    if (this.lightMode) return;
    const lamps = this.lights.get(room.id);
    if (!lamps) return;
    const pulse = flashes ? Math.sin(elapsed * 4 + room.id) * .12 : 0;
    for (const [i, lamp] of lamps.entries()) {
      lamp.sprite.setAlpha(lamp.alpha * (i % 2 ? 1 + pulse * strength : 1));
    }
  }

  removeCover(x: number, y: number) {
    this.topologyRevision++;
    const tile = this.layer.getTileAt(x, y);
    const alpha = tile?.alpha ?? .18;
    this.layer.putTileAt(displayTile(this.metro, Tile.Grate, x, y), x, y).alpha = alpha;
    const index = y * MAP_W + x;
    const cover = this.ironCover.get(index);
    if (!cover) return;
    this.ironCover.delete(index);
    for (const decor of this.decor.values()) {
      const index = decor.indexOf(cover);
      if (index >= 0) { decor.splice(index, 1); break; }
    }
    cover.destroy();
  }

  openGate(elapsed?: number) {
    this.topologyRevision++;
    this.openingAt = elapsed;
    for (const { x, y } of this.metro.gate) {
      this.metro.tiles[y][x] = Tile.Panel;
      this.layer.putTileAt(displayTile(this.metro, Tile.Panel, x, y), x, y);
      this.revealTile(x, y);
    }
  }

  static width = MAP_W * TILE;
  static height = MAP_H * TILE;
}
