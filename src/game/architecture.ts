import { architecture } from './data/architecture';
import type { ArchitectureFamily, ArchitecturePlacement } from './data/architecture';
import { stationDoors, stationLoot } from './metro-station';
import { ironPlans } from './data/iron-rooms';
import { rotPlans } from './data/rot-rooms';
import { slumPlans } from './data/slum-rooms';
import { dataPlans } from './data/necropolis-rooms';
import { zeroPlans } from './data/zero-rooms';
import { applyBlueprint, fitBlueprint, roomBlueprints } from './room-blueprints';
import type { RoomBlueprint } from './room-blueprints';
import type { Facility } from './facilities';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

type Loot = 'cache' | 'tech' | 'med' | 'relay' | 'service' | 'event';
type Fixture = { frame: string; x: number; y: number; width: number; height: number };
export type RoomArchitecture = ArchitecturePlacement & { fixtures: Fixture[]; points: Partial<Record<Loot, Point>>; plan?: RoomBlueprint };
const offsets = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const normal: Record<Loot, readonly [number, number]> = {
  cache: [2, -2], tech: [-2, 2], med: [-2, -2], relay: [2, 2], service: [3, 3], event: [-3, 2]
};

function pickFamily(world: Metro, room: Room, facilities: readonly Facility[], trainRoom?: number): ArchitectureFamily {
  const boss = room.kind === 'boss';
  const site = facilities.find(facility => facility.roomId === room.id);
  if (world.biome === 'metro') {
    if (boss) return 'warden';
    if (site) return site.kind === 'clinic' ? 'clinic' : 'trade';
    if (room.kind === 'secret') return 'archive';
    if (room.kind === 'entry') return 'metroSupply';
    if (room.id === trainRoom || room.style === 2) return 'depot';
    if (world.line && room.style % 2===1)
      return world.line==='kira' ? 'platform' : world.line==='mark' ? 'depot' : 'metroSupply';
    return ([ 'platform', 'substation', 'depot', 'substation', 'substation', 'platform',
      'metroSupply', 'substation', 'platform', 'metroSupply', 'depot', 'substation' ] as const)[room.style];
  }
  if (world.biome === 'slums') {
    if (boss || site?.kind === 'clinic' || room.style === 3 && room.kind === 'combat') return 'operating';
    if (site || room.kind === 'entry') return 'market';
    if (room.kind === 'secret') return 'workshop';
    if (room.style === 4) return 'bar';
    return ({ street: 'alley', market: 'market', housing: 'housing', industry: 'workshop' } as const)[slumPlans[room.style].style];
  }
  if (world.biome === 'iron') {
    if (boss) return 'ironControl';
    if (room.safe || room.kind !== 'combat') return 'gantry';
    if (room.style === 5 || room.style === 13) return 'reactor';
    return ({ assembly: 'assembly', foundry: 'forge', control: 'ironControl', cargo: 'gantry' } as const)[ironPlans[room.style].style];
  }
  if (world.biome === 'rot') {
    if (boss) return 'brood';
    if (room.safe || room.kind !== 'combat') return 'quarantine';
    return ({ lab: 'incubator', quarantine: 'quarantine', nest: 'growth', flood: 'vivarium' } as const)[rotPlans[room.style].style];
  }
  if (world.biome === 'data') {
    if (boss) return 'choir';
    if (room.safe || room.kind !== 'combat') return 'memorial';
    return ({ server: 'server', archive: 'memorial', coolant: 'cooling', link: 'operator' } as const)[dataPlans[room.style].style];
  }
  if (boss) return 'origin';
  if (room.safe || room.kind !== 'combat') return 'monument';
  return ({ bridge: 'bridge', rings: 'rings', lab: 'prism', monolith: 'monument' } as const)[zeroPlans[room.style].style];
}

function reachable(at: (x: number, y: number) => Tile) {
  const key = (x: number, y: number) => x + y * 32;
  const seen = new Set<number>();
  const queue: Point[] = [];
  if (!solid(at(0, 0))) {
    seen.add(0);
    queue.push({ x: 0, y: 0 });
  }
  for (const { x, y } of queue) for (const [dx, dy] of offsets) {
    if (solid(at(x + dx, y + dy))) continue;
    const id = key(x + dx, y + dy);
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push({ x: x + dx, y: y + dy });
  }
  return (x: number, y: number) => seen.has(key(x, y));
}

function fitRoom(world: Metro, room: Room, placement: ArchitecturePlacement, facilities: readonly Facility[], trainRoom?: number) {
  const rx = room.width >> 1, ry = room.height >> 1;
  const old = (x: number, y: number) => world.tiles[room.y + y]?.[room.x + x] ?? Tile.Void;
  const doors = stationDoors(world, room);
  const family = architecture[placement.family];
  const fixtures: Fixture[] = [];
  const footprint = new Set<number>();
  const key = (x: number, y: number) => x + y * 32;
  const at = (x: number, y: number) => Math.abs(x) > rx || Math.abs(y) > ry ? Tile.Void :
    footprint.has(key(x, y)) ? Tile.Wall : old(x, y);
  // On hazard floors the generated partitions and hazard footprints both remain live.
  const movable = world.biome === 'metro' || world.biome === 'slums';
  const fixedItems = new Set(room.spawns.map(point => key(Math.floor(point.x / TILE) - room.x, Math.floor(point.y / TILE) - room.y)));
  for (const [x, y] of Object.values(normal)) fixedItems.add(key(x, y));
  for (const site of facilities) if (site.roomId === room.id) fixedItems.add(key(site.kind === 'clinic' ? 3 : -3, 0));
  if (room.kind === 'entry') fixedItems.add(key(-3, 3));
  if (room.kind === 'secret') {
    fixedItems.add(key(3, 0));
    fixedItems.add(key(0, -3));
  }
  if (room.kind === 'boss') fixedItems.add(key(0, 4));
  const ports = offsets.flatMap(([dx, dy], index) => doors[index] ? [-1, 0, 1].map(across =>
    [dx * rx + dy * across, dy * ry + dx * across] as const) : []);
  const checks = [...ports.map(([x, y]) => key(x, y)), ...fixedItems];
  const originallyOpen = reachable((x, y) => Math.abs(x) > rx || Math.abs(y) > ry ? Tile.Void : old(x, y));

  const keepFixture = (fixture: Fixture) => {
    const cells = Array.from({ length: fixture.width }, (_, i) => fixture.x + i);
    if (!cells.every(x => !solid(at(x, fixture.y)) && !fixedItems.has(key(x, fixture.y)) &&
        !ports.some(([px, py]) => px === x && py === fixture.y))) return false;
    for (const x of cells) footprint.add(key(x, fixture.y));
    const reached = reachable(at);
    const intact = checks.every(id => {
      const row = Math.round(id / 32), col = id - row * 32;
      return !originallyOpen(col, row) || reached(col, row);
    });
    if (intact) fixtures.push(fixture);
    else for (const x of cells) footprint.delete(key(x, fixture.y));
    return intact;
  };

  const side = placement.variant === 0 ? -1 : 1;
  const site = facilities.find(facility => facility.roomId === room.id);
  if (site && movable) {
    const wing = site.kind === 'clinic' ? 1 : -1;
    const frame = site.kind === 'clinic' ? 'metro-surgery' : family.landmark;
    const x = wing > 0 ? 4 : -rx + 1;
    keepFixture({ frame, x, y: -1, width: Math.min(4, rx - 3), height: 1 });
    keepFixture({ frame: site.kind === 'clinic' ? 'station-power' : 'metro-pallet',
      x: wing > 0 ? rx - 2 : -rx, y: 1, width: 2, height: 1 });
    keepFixture({ frame: site.kind === 'clinic' ? 'station-partition' : 'station-barrier',
      x: wing > 0 ? rx - 2 : -rx + 1, y: 3, width: 3, height: 1 });
  }
  if (movable && !site && room.id !== trainRoom) {
    const w = Math.min(family.wings[0], rx - 2);
    const x = side === 1 ? rx - w - 1 : -rx + 1;
    const special = family.use === 'passenger' ? 'station-gates' : family.landmark;
    for (const y of family.use === 'defense' ? [-ry + 2, -ry + 1] : family.use === 'passenger' ? [2, 3] : [-ry + 2, ry - 2]) {
      if (keepFixture({ frame: special, x, y, width: w, height: 1 })) break;
    }
  }
  for (const [index, frame] of [family.landmark, family.support].entries()) {
    if (room.id === trainRoom && frame === 'station-car' || fixtures.some(fixture => fixture.frame === frame)) continue;
    const wing = index ? -side : side;
    const targetWidth = Math.min(family.wings[index], rx - 1);
    // Find a mounting surface without filling a doorway or covering a console.
    const bottom = movable && index && family.use !== 'passenger' && family.use !== 'defense';
    const edge = bottom ? ry : -ry;
    let placed = false;
    for (const width of [targetWidth, targetWidth - 1, Math.min(2, targetWidth)]) {
      if (width < 2) continue;
      for (let distance = 1; distance + width - 1 <= rx && !placed; distance++) {
        const x = wing === 1 ? distance : -distance - width + 1;
        const perch = edge + (bottom ? 1 : -1);
        const wall = Array.from({ length: width }, (_, i) => old(x + i, perch) === Tile.Wall &&
          solid(old(x + i, perch + (bottom ? 1 : -1)))).every(Boolean);
        if (!wall && world.biome !== 'zero') continue;
        const apron = Array.from({ length: width }, (_, i) => [x + i, edge] as const);
        if (!apron.every(([ax, ay]) => !solid(old(ax, ay)))) continue;
        if (movable && room.id !== trainRoom && keepFixture({ frame, x, y: edge, width, height: 1 })) {
          placed = true;
          break;
        }
        // An existing rear wall or the platform edge can support a recessed installation.
        if (wall && !bottom && apron.every(([ax]) => solid(old(ax, perch - 2)))) {
          fixtures.push({ frame, x, y: perch, width, height: 1 });
          placed = true;
        }
      }
      if (placed) break;
    }
  }

  if (!movable && world.biome !== 'iron') {
    for (const [index, frame] of [family.landmark, family.support].entries()) {
      if (fixtures.some(fixture => fixture.frame === frame)) continue;
      const direction = index ? -side : side;
      let added = false;
      for (let y = -ry + 1; y <= ry - 1 && !added; y++) {
        for (let x = -rx + 1; x <= rx - 2; x++) {
          if (Math.sign(x) !== direction || old(x, y) !== Tile.Block || old(x + 1, y) !== Tile.Block) continue;
          let width = 2;
          while (width < family.wings[index] && old(x + width, y) === Tile.Block) width++;
          fixtures.push({ frame, x, y, width, height: 1 });
          added = true;
          break;
        }
      }
    }
  }
  if (movable && room.kind === 'combat' && !room.safe && family.use !== 'passenger' && room.id !== trainRoom) {
    const left = side < 0 ? -rx + 2 : rx - 3;
    keepFixture({ frame: family.use === 'work' ? 'station-power' : 'metro-pallet', x: left, y: 2,
      width: 2, height: 1 });
  }
  const points: RoomArchitecture['points'] = {};
  if (room.kind === 'combat' && !room.safe && movable && room.id !== trainRoom) {
    const walk = reachable(at);
    const assigned = new Set(fixedItems);
    // Put supplies along the workbench and concourse lanes, with a clear approach.
    for (const [index, label] of (['cache', 'tech', 'med', 'relay', 'service', 'event'] as const).entries()) {
      const dx = (index % 2 ? -side : side) * (rx - 2 - index % 3);
      const dy = index < 3 ? -ry + 2 : ry - 2;
      if (!walk(dx, dy) || assigned.has(key(dx, dy))) continue;
      if (offsets.filter(([x, y]) => !solid(at(dx + x, dy + y))).length < 2) continue;
      assigned.add(key(dx, dy));
      points[label] = center({ x: room.x + dx, y: room.y + dy });
    }
  }

  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    if (footprint.has(key(x, y))) world.tiles[room.y + y][room.x + x] = Tile.Wall;
  }
  return { ...placement, fixtures, points };
}

export function installArchitecture(world: Metro, facilities: readonly Facility[], trainRoom?: number, saved?: readonly ArchitecturePlacement[]) {
  const placements: readonly ArchitecturePlacement[] = saved ?? world.rooms.map(room => ({
    roomId: room.id, family: pickFamily(world, room, facilities, trainRoom),
    variant: ((Math.imul(world.seed ^ room.id, 0x7feb352d) >>> 16) & 1) as 0 | 1
  }));
  const built: ArchitecturePlacement[] = [];
  for (const placement of placements) {
    const room = world.rooms.find(candidate => candidate.id === placement.roomId);
    if (!room || room.station || architecture[placement.family]?.biome !== world.biome) continue;
    const site = facilities.find(facility => facility.roomId === room.id);
    const candidates = roomBlueprints(placement.family, room, site, trainRoom);
    const first = candidates.length ? placement.variant % candidates.length : 0;
    const ordered = saved ? candidates.filter(plan => plan.id === placement.blueprint) :
      [...candidates.slice(first), ...candidates.slice(0, first)];
    for (const definition of ordered) {
      const fitted = fitBlueprint(world, room, placement.family, definition, site);
      if (!fitted) continue;
      const plan = applyBlueprint(world, room, definition, fitted);
      const points: RoomArchitecture['points'] = {};
      for (const [loot, [x, y]] of Object.entries(definition.loot)) {
        points[loot as Loot] = center({ x: room.x + x, y: room.y + y });
      }
      room.architecture = { ...placement, blueprint: definition.id, plan, points,
        fixtures: definition.mass.flatMap(([x, y, width, height, frame]) =>
          ['cover', 'void', 'wall'].includes(frame) ? [] : [{ frame, x, y, width, height }]) };
      break;
    }
    room.architecture ??= fitRoom(world, room, { ...placement, blueprint: undefined }, facilities, trainRoom);
    built.push({ roomId: room.id, family: placement.family, variant: placement.variant, blueprint: room.architecture.blueprint });
  }
  return built;
}

export function roomLoot(room: Room, kind: Loot, dx: number, dy: number) {
  return room.architecture?.points[kind] ?? stationLoot(room, kind, dx, dy);
}
