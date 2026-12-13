import { installErebusEquipment, paintErebusArena } from './erebus-walls';
import { slumNight } from './slum-night';
import Phaser from 'phaser';
import fixtures from '../art/architecture/fixtures.png';
import frames from '../art/architecture/fixtures.json';
import materials from '../art/architecture/materials.png';
import { contains, furnishMass } from './architecture-assemblies';
import { blueprintSurface } from './room-blueprints';
import { architecture } from './data/architecture';
import type { ArchitectureFamily } from './data/architecture';
import { colonyNodeSpecs } from './colony';
import { networkNodeSpecs } from './network-grid';
import { industryMachineSpecs } from './industry';
import { stationDoors } from './metro-station';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Room } from './world';
import type { MetroProp } from './metro-pilot-decor';
import type { Facility } from './facilities';
import { signTexture } from './signs';
import type { GameLanguage, SignId } from '../ui/sign-text';

const atlas = 'architecture-fixtures';
export const ARCHITECTURE_TILES = 'architecture-materials';
export const ARCHITECTURE_GID = 160;
const materialsByUse = { hall: 0, work: 1, grate: 2, edge: 3, apron: 4, track: 0, wet: 1 };
const FOUNDATION_GID = ARCHITECTURE_GID + 248;
const ABYSS_LEDGE_GID = FOUNDATION_GID + 96;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const bands = { metro: 0, slums: 1, iron: 2, rot: 3, data: 4, zero: 5 };

export function preloadArchitecture(scene: Phaser.Scene) {
  scene.load.atlas(atlas, fixtures, frames);
  scene.load.image(ARCHITECTURE_TILES, materials);
}

export function architectureTile(world: Metro, x: number, y: number, tile: Tile, displayed: number, room?: Room) {
  const plan = room?.architecture?.plan;
  const at = (ox: number, oy: number) => world.tiles[y + oy]?.[x + ox] ?? Tile.Void;
  if (world.biome === 'zero' && tile === Tile.Void) {
    if (plan && at(0, -1) !== Tile.Void) return ABYSS_LEDGE_GID + ((x + 3 * y) & 7);
    // The ledge stays attached to the floor. The abyss now moves below it.
    return -1;
  }
  if (plan && tile === Tile.Wall && room) {
    const mask = directions.reduce((bits, [ox, oy], index) => {
      const neighbor = at(ox, oy);
      return !solid(neighbor) || neighbor === Tile.Door || world.biome === 'zero' && neighbor === Tile.Void ?
        bits | (1 << index) : bits;
    }, 0);
    const built = plan.definition.mass.some(mass => contains(mass, x - room.x, y - room.y));
    return mask || built ? FOUNDATION_GID + 16 * bands[world.biome] + mask : -1;
  }
  if (solid(tile)) return displayed;
  const dx = x - (room?.x ?? x), dy = y - (room?.y ?? y);
  const family = room?.architecture ? architecture[room.architecture.family] : undefined;
  const side = room?.architecture?.variant === 0 ? -1 : 1;
  let zone = 0;
  if (plan) {
    const surface = blueprintSurface(plan, dx, dy);
    if (surface === 'track') return Tile.TrackX + 11 * Number(x % 4 === 0);
    zone = materialsByUse[surface];
    if (world.biome === 'zero' && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([ox, oy]) =>
      world.tiles[y + oy]?.[x + ox] === Tile.Void)) zone = 3;
  } else if (!room) {
    zone = tile === Tile.Grate ? 2 : 0;
  } else if (family) {
    const nearRim = Math.abs(dx) >= (room.width >> 1) - 2 || Math.abs(dy) >= (room.height >> 1) - 2;
    const edge = (ox: number, oy: number) => world.tiles[y + oy]?.[x + ox] ?? Tile.Void;
    const exposed = solid(edge(0, -1)) || solid(edge(0, 1));
    if (family.use === 'passenger') {
      zone = dy === -(room.height >> 1) + 2 && Math.abs(dx) > 1 ? 2 : dy === -(room.height >> 1) + 3 && Math.abs(dx) > 1 ? 3 :
        dy >= 2 && Math.abs(dx) > 2 ? 1 : nearRim ? 4 : 0;
    } else if (family.use === 'work') {
      zone = Math.abs(dy) === 3 && Math.abs(dx) > 2 ? 2 : dx * side >= 3 && dy < -1 ? 1 :
        Math.abs(dx) === 3 && dy < -2 ? 3 : nearRim ? 4 : 0;
    } else if (family.use === 'storage') {
      zone = dx * side > 2 && dy < 3 || dx * side < -4 && dy > 2 ? 1 : Math.abs(dx) === 2 ? 3 :
        nearRim && Math.abs(dy) % 2 === 0 ? 2 : nearRim ? 4 : 0;
    } else if (family.use === 'medical') {
      zone = dx * side > 1 && dy < 2 ? 1 : dx * side === 1 && dy < 2 ? 3 :
        dx * side < -3 && dy >= 1 ? 2 : nearRim ? 4 : 0;
    } else if (family.use === 'defense') {
      const core = Math.abs(dx) + Math.abs(dy);
      zone = core <= 4 ? 1 : core === 5 || (exposed && nearRim) ? 3 : (Math.abs(dx) === 5 ? 2 : nearRim ? 4 : 0);
    } else {
      zone = Math.abs(dx) <= 2 ? (Math.abs(dx) === 2 ? 3 : 1) :
        (Math.abs(dy) >= 3 && Math.abs(dx) > 2 ? 2 : nearRim ? 4 : 0);
    }
    if (world.biome === 'metro' && zone === 2 && (room.architecture?.family === 'depot' ||
        room.architecture?.family === 'platform') && dy < 0) return Tile.TrackX + 11 * Number(x % 4 === 0);
    if (world.biome === 'zero' && (exposed || solid(edge(-1, 0)) && solid(edge(1, 0)))) zone = 3;
  }
  if (plan && room && !(world.biome === 'slums' && slumNight(room))) {
    // Let long grates and stripes meet maintenance panels in short sections.
    const across = Math.abs(dx) < Math.abs(dy) ? y : x;
    const seam = (across + (world.seed & 7)) & 7;
    if (zone === 2 && seam >= 4) zone = seam === 4 ? 4 : 1;
    else if (zone === 3 && seam >= 3) zone = seam === 3 ? 1 : 0;
  }
  const pattern = (Math.imul(x, 0x119de1f3) ^ Math.imul(y, 0x3f57) ^ (x * y * 31)) >>> 5 & 7;
  return ARCHITECTURE_GID + 40 * bands[world.biome] + 8 * zone + pattern;
}

export const familySigns: Partial<Record<ArchitectureFamily, SignId>> = {
  platform: 'sign-rail', depot: 'sign-depot', substation: 'sign-power', metroSupply: 'sign-entry',
  alley: 'slum-street', housing: 'slum-housing', market: 'slum-market', bar: 'slum-bar',
  workshop: 'slum-utility', operating: 'slum-surgery', assembly: 'mill-sign-assembly',
  forge: 'mill-sign-foundry', gantry: 'mill-sign-cargo', reactor: 'mill-sign-reactor',
  incubator: 'rot-sign-lab', quarantine: 'rot-sign-quarantine', growth: 'rot-sign-reactor',
  vivarium: 'rot-sign-vivarium', server: 'data-sign-server', memorial: 'data-sign-archive',
  cooling: 'data-sign-coolant', operator: 'data-sign-link', bridge: 'zero-sign-bridge',
  rings: 'zero-sign-rings', prism: 'zero-sign-lab', monument: 'zero-sign-monolith'
};

const coverFrames = {
  metro: ['metro-pilot-props', 'cover'], slums: ['slum-props', 'slum-wall'], iron: ['iron-props', 'mill-cover'],
  rot: ['rot-props', 'rot-cover'], data: ['data-props', 'data-cover'], zero: ['zero-props', 'zero-cover']
} as const;

export function architectureDecor(scene: Phaser.Scene, world: Metro, room: Room, language: GameLanguage,
  sign: SignId, businesses: readonly Facility[]) {
  const layout = room.architecture!;
  const family = architecture[layout.family];
  const plan = layout.plan?.definition;
  const origin = center(room);
  const rx = room.width >> 1, ry = room.height >> 1;
  const at = (x: number, y: number) => world.tiles[room.y + y]?.[room.x + x] ?? Tile.Void;
  const north = stationDoors(world, room)[0];
  const side = layout.variant === 0 ? -1 : 1;
  const items: MetroProp[] = [];
  const covers: { x: number; y: number; image: Phaser.GameObjects.Image }[] = [];
  const lights: { sprite: Phaser.GameObjects.Image; alpha: number }[] = [];
  const art = (frame: string, x: number, y: number, depth: number, source = atlas) => {
    const sprite = scene.add.image(x, y, source, frame).setScale(.5).setDepth(depth).setVisible(false);
    items.push(sprite);
    return sprite;
  };
  const cell = (frame: string, x: number, y: number, depth: number, source = atlas) =>
    art(frame, origin.x + x * TILE, origin.y + y * TILE, depth, source);
  const wallTint = family.biome === 'slums' ? 0xb093be : family.biome === 'iron' ? 0xadb4b5 :
    family.biome === 'rot' ? 0xa2baa4 : family.biome === 'data' ? 0x94a9d8 : family.biome === 'zero' ? 0xbca3e8 : 0xd1d7de;

  if (!plan) for (let x = -rx; x <= rx; x++) {
    // Follow the real wall around irregular corners rather than occupying the door slot.
    for (let y = -ry - 1; y <= -2; y++) {
      if (at(x, y) !== Tile.Wall || solid(at(x, y + 1))) continue;
      const back = solid(at(x, y - 1));
      const frame = world.biome === 'zero' || x % 4 === 0 ? 'station-wall-pylon' :
        family.use === 'work' || family.use === 'medical' ? 'station-wall-pipes' : 'station-wall-front';
      cell(frame, x, y + .5, 1.4).setOrigin(.5, 1).setDisplaySize(TILE, back ? 25 : 16).setTint(wallTint);
      break;
    }
  }

  for (let y = -ry - 1; y <= ry + 1; y++) {
    for (let x = -rx - 1; x <= rx + 1; x++) {
      const tile = at(x, y);
      const occupied = layout.fixtures.some(f => y >= f.y && y < f.y + f.height && x >= f.x && x < f.x + f.width);
      if (tile === Tile.Block && !occupied) {
        const [source, frame] = coverFrames[world.biome];
        const image = cell(frame, x, y + .42, 4, source).setOrigin(.5, 1);
        image.setDisplaySize(16, 16 * image.height / image.width);
        covers.push({ x: room.x + x, y: room.y + y, image });
      }
      if (plan || occupied || tile !== Tile.Wall || x >= -2 && x <= 2 && y >= -2 && y <= 2) continue;
      const lower = !solid(at(x, y - 1)) && y > 0;
      const outer = Math.abs(x) >= rx - 1 && (!solid(at(x - 1, y)) || !solid(at(x + 1, y)));
      if (!lower && !outer) continue;
      const base = lower ? cell('station-side', x, y, 2).setAngle(90) : cell('station-side', x, y, 2);
      base.setTint(wallTint).setFlipX(x > 0 && !lower);
      if (world.biome === 'zero' && lower && at(x, y + 1) === Tile.Void) {
        const cliff = scene.textures.get(atlas).has('zero-buttress') && x % 3 === 0 ? 'zero-buttress' : 'station-wall-pylon';
        cell(cliff, x, y - .4, 1.25).setOrigin(.5, 0).setDisplaySize(17, 26).setTint(0x9f87bb);
      }
    }
  }
  if (!plan && world.biome === 'zero' && scene.textures.get(atlas).has('zero-shards')) {
    for (const [x, y] of [[-rx, ry], [rx, ry], [rx, -ry], [-rx, -ry]]) {
      if (at(x, y) !== Tile.Void || at(x, y + 1) !== Tile.Void) continue;
      cell('zero-shards', x, y, 1).setAlpha(.68).setTint(0xce9ad4);
    }
  }

  if (world.biome === 'iron' && !room.safe && (room.kind === 'combat' || room.kind === 'boss')) {
    for (const [kind, x, y] of industryMachineSpecs(room)) {
      const frame = kind === 'belt' ? 'factory-belt' : kind === 'laser' ? 'factory-laser' : 'factory-pad';
      const width = kind === 'belt' ? 77 : kind === 'laser' ? 101 : kind === 'press' ? 35 : 44;
      const height = kind === 'belt' ? 19 : kind === 'laser' ? 12 : kind === 'press' ? 32 : 32;
      cell(frame, x, y, 1.3).setDisplaySize(width + 4, height + 4);
    }
  }

  if (world.biome === 'rot' && !room.safe && (room.kind === 'combat' || room.kind === 'boss')) {
    for (const [kind, x, y] of colonyNodeSpecs(room)) {
      if (solid(at(x, y))) continue;
      const frame = kind === 'pod' ? 'factory-pad' : 'rot-roots';
      const size = kind === 'growth' || kind === 'nest' ? 1 : .68;
      cell(frame, x, y, 1.15).setScale(size * .66).setFlipX(x > 0);
    }
    if (!plan) for (const x of [-rx + 2, rx - 2]) {
      const y = ry - 2;
      if (!solid(at(x, y))) cell('rot-roots', x, y, 1.1).setFlipX(x > 0).setAlpha(.72);
    }
  }

  if (world.biome === 'data' && !room.safe && (room.kind === 'combat' || room.kind === 'boss')) {
    for (const [kind, x, y] of networkNodeSpecs(room)) {
      if (solid(at(x, y))) continue;
      const sprite = cell(kind === 'barrier' ? 'data-gate-pad' : 'data-dock', x, y, 1.1);
      if (kind === 'barrier') sprite.setPosition(sprite.x, sprite.y + Math.sign(y) * TILE / 2);
    }
  }

  if (!plan && world.biome === 'slums') {
    for (const side of [-1, 1]) {
      const x = side * Math.min(7, rx - 1);
      const y = -.4;
      if (!solid(at(x, 0))) cell('station-wet', x - side * .65, y, 1.08).setTint(family.colors[side > 0 ? 1 : 0]);
    }
  }
  if (room.kind === 'boss') items.push(paintErebusArena(scene, world, room));

  if (plan) {
    const preserveStreet = world.biome === 'slums' && slumNight(room);
    for (const mass of plan.mass) {
      const equipment = preserveStreet || mass[3] >= 3 ? undefined : installErebusEquipment(scene, world, room, mass);
      if (equipment) items.push(equipment);
      else furnishMass(mass, world.biome, cell);
    }
  } else for (const [index, fixture] of layout.fixtures.entries()) {
    if (!scene.textures.get(atlas).has(fixture.frame)) continue;
    const x = fixture.x + (fixture.width - 1) / 2;
    const y = fixture.y + fixture.height - .52;
    const image = cell(fixture.frame, x, y, 4.5).setOrigin(.5, 1);
    const wide = fixture.width * TILE - 1;
    const tall = Math.min(fixture.frame.startsWith('zero-') || room.kind === 'boss' ? 52 : 42, wide * image.height / image.width);
    image.setDisplaySize(wide, tall);
    cell('station-shadow', x, y - .12, 1.15).setOrigin(.5, 0).setDisplaySize(wide + 5, 11);
    const hue = family.colors[index % 2];
    if (!solid(at(Math.round(x), fixture.y + 1))) {
      const detail = world.biome === 'slums' || world.biome === 'metro' ? 'station-wet' :
        family.use === 'medical' || family.use === 'work' ? 'station-conduit' : 'station-grate';
      cell(detail, x, y + .7, 1.05).setTint(hue).setAlpha(.5);
    }
    const alpha = .7;
    const glow = scene.add.image(origin.x + x * TILE, origin.y + y * TILE + 4, atlas, 'lamp-glow')
      .setScale(.74).setTint(hue).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(3).setVisible(false);
    lights.push({ sprite: glow, alpha });
  }

  if (plan) {
    for (const [x, y, frame, width, height] of plan.traces ?? []) {
      if (solid(at(Math.round(x), Math.round(y)))) continue;
      if (!slumNight(room) && (frame === 'station-grate' || frame === 'station-conduit')) continue;
      const trace = cell(frame, x, y, 1.17);
      trace.setDisplaySize(width, height ?? width * trace.height / trace.width).setAlpha(.82);
    }
    for (const [x, y, color, size = .66] of plan.lights) {
      const hue = family.colors[color];
      const alpha = .62;
      const glow = cell('lamp-glow', x, y, 3).setScale(size).setTint(hue)
        .setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
      lights.push({ sprite: glow, alpha });
    }
  } else for (const [index, offset] of [-1, 1].entries()) {
    const dx = offset * Math.min(5, rx - 2);
    const y = -ry + 1.35;
    if (solid(at(dx, Math.floor(y)))) continue;
    const hue = family.colors[index];
    cell('tube-light', dx, y, 3.2, 'metro-pilot-props').setTint(hue);
    const alpha = .59;
    const glow = scene.add.image(origin.x + dx * TILE, origin.y + (y + .7) * TILE, atlas, 'lamp-glow')
      .setScale(.62).setTint(hue).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(3).setVisible(false);
    lights.push({ sprite: glow, alpha });
    const trace = family.use === 'medical' || world.biome === 'slums' ? 'station-wet' :
      family.use === 'work' || world.biome === 'data' ? 'station-conduit' : 'station-rubble';
    const dy = -ry + 3;
    if (!solid(at(dx, dy))) cell(trace, dx, dy, 1.15).setAlpha(.8).setTint(wallTint);
  }

  for (const site of businesses) {
    const x = site.kind === 'clinic' ? 3 : -3;
    cell('station-grate', x, .48, 1.15).setScale(.85).setTint(site.kind === 'clinic' ? 0x91e7cd : 0xf0af6d);
    for (const dx of [-1, 1]) {
      if (!solid(at(x + dx, 1))) cell('station-rubble', x + dx, 1, 1.07).setAlpha(.63);
    }
  }
  const [sx, sy] = plan?.sign ?? [side * Math.min(5, rx - 2) * (north ? 1 : .86), -ry + .55];
  const label = plan && room.kind === 'combat' && !room.safe ? familySigns[layout.family] ?? sign : sign;
  const mount = plan?.mass.find(mass => mass[2] >= 3 && !['void', 'cover'].includes(mass[4]) && contains(mass, sx, sy));
  const board = scene.add.image(origin.x + sx * TILE, origin.y + (mount ? mount[1] - .35 : sy) * TILE,
    signTexture(scene, label, world.biome, family.colors[0], language, 2)).setDepth(6).setScale(.5).setVisible(false);
  if (plan) {
    if (mount) board.setX(origin.x + (mount[0] + (mount[2] - 1) / 2) * TILE);
    const maxWidth = mount ? mount[2] * TILE - 6 : 58;
    board.setScale(Math.min(.35, maxWidth / board.width));
  }
  items.push(board);
  return { items, board, lights, covers, label };
}
