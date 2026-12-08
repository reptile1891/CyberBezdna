import { stations, stationVariants } from './data/metro-station';
import type { StationPlacement, StationPlan, StationPoint, StationRect, StationVariant } from './data/metro-station';
import { center, randomFrom, solid, TILE, Tile } from './world';
import type { Metro, Room } from './world';

export const inStationRect = (rect: StationRect, x: number, y: number) =>
  x >= rect[0] && y >= rect[1] && x < rect[0] + rect[2] && y < rect[1] + rect[3];

const directions = ['north', 'east', 'south', 'west'] as const;
const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

export function stationDoors(metro: Metro, room: Room) {
  return steps.map(([dx, dy]) => room.neighbors.some(id => {
    const neighbor = metro.rooms.find(candidate => candidate.id === id);
    return neighbor?.gx === room.gx + dx && neighbor.gy === room.gy + dy;
  }));
}

export const stationPoint = (room: Room, point: StationPoint) => center({ x: room.x + point[0], y: room.y + point[1] });

export function stationLoot(room: Room, kind: keyof typeof stations.concourse.loot, dx: number, dy: number) {
  return stationPoint(room, room.station ? stations[room.station].loot[kind] : [dx, dy]);
}

export function stationFloor(variant: StationVariant, x: number, y: number, crossing: boolean) {
  const plan = stations[variant];
  if (y <= -4) return crossing && Math.abs(x) <= 1 ? 'crossing' : y === -5 ? 'track' : 'trackbed';
  if (y === -3) return 'lip';
  if (inStationRect(plan.service, x, y)) return 'service';
  if (inStationRect(plan.terrazzo, x, y)) return 'concourse';
  return 'platform';
}

function fitStation(metro: Metro, room: Room, variant: StationVariant) {
  const plan: StationPlan = stations[variant];
  const doors = stationDoors(metro, room);
  if (doors.some((open, i) => open && plan.missing.includes(directions[i]))) return;
  const rx = Math.floor(room.width / 2), ry = Math.floor(room.height / 2);
  const local = Array.from({ length: room.height }, (_, row) => Array.from({ length: room.width }, (_, col) => {
    const x = col - rx, y = row - ry;
    const inset = (x <= -rx + 1 && y >= ry - 1) || (x === rx && y >= ry - 2) ||
      (x === -rx && y === -ry);
    if (inset) return Tile.Wall;
    const fixture = plan.fixtures.find(([, ax, ay, width, height]) => inStationRect([ax, ay, width, height], x, y));
    if (fixture) return fixture[0] === 'partition' ? Tile.Wall : Tile.Block;
    const floor = stationFloor(variant, x, y, doors[0]);
    return floor === 'track' ? Tile.TrackX : floor === 'service' ? Tile.Cable : Tile.Panel;
  }));
  const at = (x: number, y: number) => local[y + ry]?.[x + rx] ?? Tile.Void;
  const mouths = steps.flatMap(([dx, dy], i) => doors[i] ? [-1, 0, 1].map(across =>
    [dx * rx + dy * across, dy * ry + dx * across] as const) : []);
  const known = new Set([0]);
  const queue: StationPoint[] = [[0, 0]];
  const key = (x: number, y: number) => x + y * room.width;
  for (const [x, y] of queue) for (const [dx, dy] of steps) {
    const px = x + dx, py = y + dy, id = key(px, py);
    if (known.has(id) || solid(at(px, py))) continue;
    known.add(id);
    queue.push([px, py]);
  }
  const access = [...mouths, ...Object.values(plan.loot), ...plan.spawns];
  if (solid(at(0, 0)) || access.some(([x, y]) => solid(at(x, y)) || !known.has(key(x, y)))) return;
  return local;
}

/** Preserve the generated graph, special sectors and template dimensions. */
export function installStation(metro: Metro, trainRoom: number | undefined, saved?: StationPlacement): StationPlacement | undefined {
  if (metro.biome !== 'metro') return;
  const random = randomFrom(metro.seed ^ 0x31c80b15);
  const candidates = metro.rooms.filter(room => room.kind === 'combat' && !room.safe &&
    room.width >= 19 && room.height >= 13 && room.id !== trainRoom);
  const ranked = candidates.map(room => ({ room, order: random() + (room.style === 0 ? 1 : 0) }))
    .sort((a, b) => b.order - a.order);
  for (const { room } of ranked) {
    if (saved && saved.roomId !== room.id) continue;
    const offset = Math.floor(random() * stationVariants.length);
    const variants = saved ? [saved.variant] : [...stationVariants.slice(offset), ...stationVariants.slice(0, offset)];
    for (const variant of variants) {
      const tiles = fitStation(metro, room, variant);
      if (!tiles) continue;
      const left = room.x - Math.floor(room.width / 2), top = room.y - Math.floor(room.height / 2);
      for (let y = 0; y < tiles.length; y++) {
        metro.tiles[top + y].splice(left, room.width, ...tiles[y]);
      }
      room.station = variant;
      room.name = 'Пассажирская станция «Глубина»';
      room.spawns = stations[variant].spawns.map(point => stationPoint(room, point));
      const first = (metro.seed + room.id) % room.spawns.length;
      room.spawns.push(...room.spawns.splice(0, first));
      return { roomId: room.id, variant };
    }
  }
}
