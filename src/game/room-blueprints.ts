import { industryMachineSpecs } from './industry';
import { networkNodeSpecs } from './network-grid';
import { colonyNodeSpecs } from './colony';
import { anomalySpecs } from './anomalies';
import { stationDoors } from './metro-station';
import { architecture } from './data/architecture';
import type { ArchitectureFamily } from './data/architecture';
import { archive, clinic, concourse, depot, substation, supply, trade, train, warden } from './data/rooms/metro';
import * as slums from './data/rooms/slums';
import * as iron from './data/rooms/iron';
import * as rot from './data/rooms/rot';
import * as data from './data/rooms/data';
import * as zero from './data/rooms/zero';
import type { Blueprint, Site, Surface } from './data/rooms/blueprint';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Room } from './world';
import type { Facility } from './facilities';

const catalog: Partial<Record<ArchitectureFamily, readonly Blueprint[]>> = {
  platform: concourse, depot, substation, clinic: [clinic], trade: [trade], archive: [archive],
  metroSupply: [supply], warden: [warden],
  alley: slums.courtyard, housing: slums.courtyard, market: slums.bazaar, bar: slums.bar,
  workshop: slums.workshop, operating: slums.surgery, assembly: iron.assembly,
  forge: iron.forge, reactor: iron.reactor, gantry: iron.cargo, ironControl: iron.control,
  incubator: rot.lab, quarantine: rot.quarantine, growth: rot.reactor, vivarium: rot.vivarium, brood: [rot.mother],
  server: data.server, memorial: data.archive, cooling: data.cooling, operator: data.intercept, choir: [data.choir],
  bridge: zero.bridge, rings: zero.rings, prism: zero.rift, monument: zero.sanctuary, origin: [zero.core]
};

export function roomBlueprints(family: ArchitectureFamily, room: Room, site?: Facility, trainRoom?: number) {
  const biome = architecture[family].biome;
  if (biome === 'slums') {
    if (room.kind === 'boss') return [slums.butcher];
    if (site?.kind === 'merchant') return [slums.business];
    if (room.kind === 'entry') return [slums.landing];
    if (room.kind === 'secret') return [slums.cache];
  }
  if (biome === 'iron') {
    if (room.kind === 'boss') return [iron.architect];
    if (room.kind === 'entry') return [iron.landing];
    if (room.kind === 'secret') return [iron.reserve];
    if (site) return [site.kind === 'clinic' ? iron.clinic : iron.merchant];
  }
  if (biome === 'rot') {
    if (room.kind === 'entry') return [rot.landing];
    if (room.kind === 'secret') return [rot.cold];
    if (site) return [site.kind === 'clinic' ? rot.surgery : rot.merchant];
  }
  if (biome === 'data') {
    if (room.kind === 'entry') return [data.port];
    if (room.kind === 'secret') return [data.crypt];
    if (site) return [site.kind === 'clinic' ? data.clinic : data.merchant];
  }
  if (biome === 'zero') {
    if (room.kind === 'entry') return [zero.port];
    if (room.kind === 'secret') return [zero.cache];
    if (site) return [site.kind === 'clinic' ? zero.clinic : zero.merchant];
  }
  return family === 'depot' && room.id === trainRoom ? [train] : catalog[family] ?? [];
}

const step = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const floorTiles: Record<Surface, Tile> = {
  hall: Tile.Panel, work: Tile.Plate, grate: Tile.Grate, edge: Tile.Stripe,
  apron: Tile.Cable, track: Tile.TrackX, wet: Tile.Panel
};
const key = (x: number, y: number) => x + 24 + (y + 24) * 48;
const cells = ([x, y, w, h]: readonly [number, number, number, number]) =>
  Array.from({ length: w * h }, (_, i) => [x + i % w, y + Math.floor(i / w)] as const);

function equipment(world: Metro, room: Room) {
  const anchors: Site[] = [];
  const clear: Site[] = [];
  const switches = new Set<number>();
  const boss = room.kind === 'boss';
  if (room.safe || !boss && room.kind !== 'combat') return { anchors, clear, switches };
  if (world.biome === 'iron') {
    for (const [kind, x, y] of industryMachineSpecs(room)) {
      const w = kind === 'laser' ? 3 : kind === 'belt' ? 2 : 1;
      const h = kind === 'laser' ? 0 : 1;
      clear.push(...cells([x - w, y - h, 2 * w + 1, 2 * h + 1]));
      anchors.push([x, y]);
    }
    if (!boss) anchors.push([0, 1]);
  }
  if (world.biome === 'rot') {
    for (const [, x, y] of colonyNodeSpecs(room)) {
      anchors.push([x, y]);
      clear.push(...cells([x - 1, y - 1, 3, 3]));
    }
    if (!boss) anchors.push([0, 1]);
  }
  if (world.biome === 'data') {
    anchors.push([0, boss ? -5 : 1]);
    for (const [kind, x, y] of networkNodeSpecs(room)) {
      anchors.push([x, y]);
      clear.push([x, y]);
      if (kind === 'barrier') {
        clear.push([x, y + Math.sign(y)]);
        switches.add(key(x, y));
        switches.add(key(x, y + Math.sign(y)));
      }
    }
  }
  if (world.biome === 'zero') {
    anchors.push([0, boss ? -5 : 1]);
    for (const [kind, x, y] of anomalySpecs(room)) {
      anchors.push([x, y]);
      clear.push([x, y]);
      if (kind === 'phase' || kind === 'platform' || kind === 'barrier') switches.add(key(x, y));
    }
  }
  return { anchors, clear, switches };
}

export type RoomBlueprint = {
  definition: Blueprint;
  surfaces: ReadonlyMap<number, Surface>;
};

export const blueprintSurface = (plan: RoomBlueprint, x: number, y: number) => plan.surfaces.get(key(x, y)) ?? 'hall';

export function fitBlueprint(world: Metro, room: Room, family: ArchitectureFamily, definition: Blueprint, site?: Facility) {
  if (architecture[family].biome !== world.biome || definition.size[0] > room.width || definition.size[1] > room.height) return;
  const rx = room.width >> 1, ry = room.height >> 1;
  const hx = definition.size[0] >> 1, hy = definition.size[1] >> 1;
  const boss = room.kind === 'boss';
  const zero = world.biome === 'zero';
  const original = (x: number, y: number) => world.tiles[room.y + y]?.[room.x + x] ?? Tile.Void;
  const doors = stationDoors(world, room);
  const local = new Map<number, Tile>();
  const surfaces = new Map<number, Surface>();
  const at = (x: number, y: number) => local.get(key(x, y)) ?? original(x, y);
  for (const [x, y] of cells([-rx, -ry, room.width, room.height])) {
    const core = Math.abs(x) <= hx && Math.abs(y) <= hy;
    local.set(key(x, y), core ? Tile.Panel : zero ? Tile.Void : Tile.Wall);
    if (!core) surfaces.set(key(x, y), 'apron');
  }
  for (const [x, y, w, h, surface] of definition.floor) {
    for (const [cx, cy] of cells([x, y, w, h])) {
      if (Math.abs(cx) > hx || Math.abs(cy) > hy) return;
      local.set(key(cx, cy), floorTiles[surface]);
      surfaces.set(key(cx, cy), surface);
    }
  }

  const mouth = (x: number, y: number) => Math.abs(x) <= 1 && (doors[0] && y <= -hy || doors[2] && y >= hy) ||
    Math.abs(y) <= 1 && (doors[1] && x >= hx || doors[3] && x <= -hx);
  const { anchors, clear, switches } = equipment(world, room);
  const reserved = new Set(clear.map(([x, y]) => key(x, y)));
  const taken = new Set<number>();
  for (const [x, y, w, h, frame] of definition.mass) {
    for (const [cx, cy] of cells([x, y, w, h])) {
      const id = key(cx, cy);
      if (Math.abs(cx) > hx || Math.abs(cy) > hy || mouth(cx, cy) || reserved.has(id) || taken.has(id)) return;
      local.set(id, frame === 'cover' ? Tile.Block : frame === 'void' && zero ? Tile.Void : Tile.Wall);
      taken.add(id);
    }
  }
  const ports: Site[] = [];
  for (const [i, [dx, dy]] of step.entries()) {
    if (!doors[i]) continue;
    const edge = dx ? rx : ry;
    ports.push([dx * edge, dy * edge]);
    for (let distance = dx ? hx : hy; distance <= edge; distance++) {
      for (let side = -1; side <= 1; side++) {
        const x = dx * distance + dy * side, y = dy * distance + dx * side;
        local.set(key(x, y), original(x, y) === Tile.Door ? Tile.Door : Tile.Grate);
        surfaces.set(key(x, y), 'grate');
      }
    }
  }

  // Check real collider extents at tile centers including the apron outside each room.
  const walkable = (x: number, y: number, closed: boolean) =>
    (at(x, y) === Tile.Door || !solid(at(x, y))) && (!closed || !switches.has(key(x, y)));
  const fits = (x: number, y: number, radius: number, closed: boolean) => {
    const pad = Math.max(0, Math.ceil((radius - TILE / 2) / TILE));
    for (let cy = y - pad; cy <= y + pad; cy++) for (let cx = x - pad; cx <= x + pad; cx++) {
      if (!walkable(cx, cy, closed)) return false;
    }
    return true;
  };
  const flood = (radius: number, closed = false) => {
    const visited = new Set<number>();
    if (!fits(0, 0, radius, closed)) return visited;
    const next: Site[] = [[0, 0]];
    visited.add(key(0, 0));
    for (const [x, y] of next) for (const [dx, dy] of step) {
      const cx = x + dx, cy = y + dy, id = key(cx, cy);
      if (Math.abs(cx) > rx || Math.abs(cy) > ry || visited.has(id) || !fits(cx, cy, radius, closed)) continue;
      visited.add(id);
      next.push([cx, cy]);
    }
    return visited;
  };
  const needs: Site[] = [...ports, ...(room.kind === 'combat' && !room.safe ? Object.values(definition.loot) : [])];
  if (room.kind === 'entry') needs.push([-3, 3], [0, -2], definition.loot.service);
  if (room.kind === 'secret') needs.push([3, 0], [0, -3]);
  if (boss) needs.push([0, 4]);
  if (site) needs.push([site.kind === 'clinic' ? 3 : -3, 0]);
  const check = (set: Set<number>, points: readonly Site[]) => points.every(([x, y]) => set.has(key(x, y)));
  const pedestrian = flood(7);
  if (!check(pedestrian, [...needs, ...anchors]) || switches.size && !check(flood(7, true), needs)) return;
  // Don't leave inaccessible slivers of walkable floor behind a facade.
  for (const [id, tile] of local) if (!solid(tile) && !pedestrian.has(id)) return;
  const wide = flood(12);
  if (!check(wide, ports) || boss && !fits(0, 0, 28, false)) return;
  const avoid = new Set([...Object.values(definition.loot), ...anchors].map(([x, y]) => key(x, y)));
  const spawns = definition.spawn.filter(([x, y]) => wide.has(key(x, y)) && !avoid.has(key(x, y)));
  if (!room.safe && (room.kind === 'combat' || boss) && spawns.length < 3) return;
  return { local, surfaces, spawns };
}

export function applyBlueprint(world: Metro, room: Room, definition: Blueprint, built: NonNullable<ReturnType<typeof fitBlueprint>>) {
  const rx = room.width >> 1, ry = room.height >> 1;
  for (const [x, y] of cells([-rx, -ry, room.width, room.height])) {
    world.tiles[room.y + y][room.x + x] = built.local.get(key(x, y))!;
  }
  if (built.spawns.length) {
    const offset = (world.seed + room.id) % built.spawns.length;
    room.spawns = [...built.spawns.slice(offset), ...built.spawns.slice(0, offset)]
      .map(([x, y]) => center({ x: room.x + x, y: room.y + y }));
  }
  room.name = definition.name;
  return { definition, surfaces: built.surfaces };
}
