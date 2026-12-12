import { lines } from './data/metro-lines';
import type { CrewId } from './data/shelter-story';
import type { RoomArchitecture } from './architecture';
import type { StationVariant } from './data/metro-station';
import { zeroPlans } from './data/zero-rooms';
import { dataPlans } from './data/necropolis-rooms';
import type { BiomeId } from './biomes';
import { rotPlans } from './data/rot-rooms';
import { ironPlans } from './data/iron-rooms';
import { slumPlans } from './data/slum-rooms';

export const TILE = 16;
export const SECTOR_W = 23;
export const SECTOR_H = 18;
const GRID = 4;
export const MAP_W = GRID * SECTOR_W + 2;
export const MAP_H = GRID * SECTOR_H + 2;

export const enum Tile { Void, Panel, Plate, Grate, TrackX, TrackY, Wall, Block, Door, Cable, Stripe }
export const solid = (tile: Tile) => tile === Tile.Void || tile === Tile.Wall || tile === Tile.Block || tile === Tile.Door;

export interface Point { x: number; y: number }
export interface Room extends Point {
  id: number;
  gx: number;
  gy: number;
  width: number;
  height: number;
  name: string;
  style: number;
  kind: 'entry' | 'combat' | 'boss' | 'secret';
  distance: number;
  neighbors: number[];
  spawns: Point[];
  cleared: boolean;
  safe?: boolean;
  station?: StationVariant;
  architecture?: RoomArchitecture;
  relay?: 'offline' | 'online';
  discovered: boolean;
  beacon?: string;
  shiftNode?: number;
  rescue?: string;
  landmark?: string;
}

export interface Metro {
  biome: BiomeId;
  seed: number;
  line?: CrewId;
  tiles: Tile[][];
  rooms: Room[];
  entry: Room;
  boss: Room;
  secret: Room;
  gate: Point[];
  relays: Room[];
}

export function randomFrom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mix = Math.imul(state ^ state >>> 15, 1 | state);
    mix ^= mix + Math.imul(mix ^ mix >>> 7, 61 | mix);
    return ((mix ^ mix >>> 14) >>> 0) / 4294967296;
  };
}

export function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export const inRoom = (room: Room, x: number, y: number, margin = 0) =>
  Math.abs(x / TILE - room.x - 0.5) <= room.width / 2 + margin &&
  Math.abs(y / TILE - room.y - 0.5) <= room.height / 2 + margin;

export const center = (point: Point): Point => ({ x: (point.x + 0.5) * TILE, y: (point.y + 0.5) * TILE });

const plans = [
  { name: 'Платформа «Глубина»', w: 21, h: 13, floor: Tile.TrackX, blocks: [[-6, -4], [6, 4]] },
  { name: 'Кабельный коллектор', w: 15, h: 13, floor: Tile.Cable, blocks: [[-4, -3], [4, 3], [4, -4]] },
  { name: 'Ремонтное депо', w: 21, h: 15, floor: Tile.TrackY, blocks: [[-7, -4], [-6, -4], [7, 4], [6, 4]] },
  { name: 'Подстанция', w: 17, h: 13, floor: Tile.Stripe, blocks: [[-5, -4], [5, -4], [-5, 4], [5, 4]] },
  { name: 'Вентиляционный узел', w: 15, h: 11, floor: Tile.Grate, blocks: [[-4, 3], [4, -3]] },
  { name: 'Зал эскалаторов', w: 17, h: 15, floor: Tile.TrackY, blocks: [[-5, -5], [5, 5], [-5, 5]] },
  { name: 'Пункт досмотра', w: 19, h: 11, floor: Tile.Stripe, blocks: [[-5, 3], [-4, 3], [4, -3], [5, -3]] },
  { name: 'Коммутатор', w: 15, h: 15, floor: Tile.Cable, blocks: [[-5, -4], [5, -4], [4, 4], [-4, 4]] },
  { name: 'Зал ожидания', w: 19, h: 13, floor: Tile.Plate, blocks: [[-5, -4], [5, -4], [-5, 4], [5, 4]] },
  { name: 'Холодный склад', w: 17, h: 13, floor: Tile.Grate, blocks: [[-5, -3], [-5, -4], [5, 3], [5, 4]] },
  { name: 'Дренажный зал', w: 19, h: 15, floor: Tile.Grate, blocks: [[-6, 5], [6, -5], [6, 5]] },
  { name: 'Сигнальный пост', w: 15, h: 11, floor: Tile.Cable, blocks: [[-4, -3], [4, 3]] }
];

const adjacent = (cell: number) => {
  const x = cell % GRID;
  const y = Math.floor(cell / GRID);
  return [x > 0 ? cell - 1 : -1, x < GRID - 1 ? cell + 1 : -1,
    y > 0 ? cell - GRID : -1, y < GRID - 1 ? cell + GRID : -1].filter(next => next >= 0);
};

function shuffle<T>(values: T[], random: () => number) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function roomDistances(links: Map<number, number[]>, start: number) {
  const distances = new Map([[start, 0]]);
  const queue = [start];
  for (const cell of queue) {
    for (const next of links.get(cell)!) {
      if (distances.has(next)) continue;
      distances.set(next, distances.get(cell)! + 1);
      queue.push(next);
    }
  }
  return distances;
}

// Spread receivers away from the mandatory route and each other. Use only
// immutable level data here: revisiting a saved floor must yield the same trio.
export function shiftSites(metro: Metro): Room[] {
  const links = new Map(metro.rooms.map(room => [room.id, room.neighbors]));
  const sources = [metro.entry, ...metro.relays, metro.boss].map(r => roomDistances(links, r.id));
  const candidates = metro.rooms.filter(r => r.kind === 'combat' && !r.safe && !r.relay);
  const separation = (room:Room) => Math.min(...sources.map(d => d.get(room.id)!));
  const selected: Room[] = [];
  while (selected.length < 3 && candidates.length) {
    candidates.sort((a,b) => separation(b) - separation(a) || a.neighbors.length - b.neighbors.length || a.id - b.id);
    const next = candidates.shift()!;
    selected.push(next);
    sources.push(roomDistances(links, next.id));
  }
  return selected.sort((a,b) => a.distance - b.distance);
}

export function generateMetro(seed: number, biome: BiomeId = 'metro', line?:CrewId, extended = false): Metro {
  if (extended) seed = (seed ^ 0x531ae094) >>> 0;
  const branch=biome==='metro' && line ? lines[line] : undefined;
  if (branch) seed=(seed ^ branch.salt) >>> 0;
  const slums = biome === 'slums';
  const zero = biome === 'zero';
  if (zero) seed = (seed ^ 0x593be6fd) >>> 0;
  const data = biome === 'data';
  if (data) seed = (seed ^ 0x924df03c) >>> 0;
  const rot = biome === 'rot';
  if (rot) seed = (seed ^ 0x7d4079a1) >>> 0;
  const iron = biome === 'iron';
  if (iron) seed = (seed ^ 0x9d37b0ce) >>> 0;
  if (slums) seed = (seed ^ 0xa82d15bf) >>> 0;
  const random = randomFrom(seed);
  const tileNoise = randomFrom(seed ^ 0x1e35a7bd);
  const tiles = Array.from({ length: MAP_H }, () => Array<Tile>(MAP_W).fill(Tile.Void));
  const corner = Math.floor(random() * 3) + GRID * Math.floor(random() * 3);
  const square = [corner, corner + 1, corner + GRID, corner + GRID + 1];
  const cells = new Map(square.map(cell => [cell, adjacent(cell).filter(next => square.includes(next))]));
  const roomCount = extended ? 15 : branch?.rooms ?? 12 + Math.floor(random() * 3);
  while (cells.size < roomCount - 1) {
    const frontier = [...cells.keys()].flatMap(parent => adjacent(parent)
      .filter(next => !cells.has(next)).map(next => ({ parent, next })));
    const { parent, next } = frontier[Math.floor(random() * frontier.length)];
    cells.set(next, [parent]);
    cells.get(parent)!.push(next);
    for (const neighbor of adjacent(next)) {
      if (neighbor !== parent && cells.has(neighbor) && random() < (branch?.loops ?? (extended ? 0.16 : 0.35))) {
        cells.get(next)!.push(neighbor);
        cells.get(neighbor)!.push(next);
      }
    }
  }

  const perimeter = [...cells.keys()].filter(cell => [0, GRID - 1].includes(cell % GRID) ||
    [0, GRID - 1].includes(Math.floor(cell / GRID)));
  const start = shuffle(perimeter, random)[0];
  const distances = roomDistances(cells, start);
  const bossCell = [...distances.keys()].at(-1)!;
  const frontier = [...cells.keys()].filter(cell => cell !== bossCell).flatMap(parent =>
    adjacent(parent).filter(next => !cells.has(next)).map(next => ({ parent, next })));
  const { parent, next: secretCell } = shuffle(frontier, random)[0];
  cells.set(secretCell, [parent]);
  cells.get(parent)!.push(secretCell);
  distances.set(secretCell, distances.get(parent)! + 1);

  const templates = shuffle((zero ? zeroPlans : data ? dataPlans : rot ? rotPlans : iron ? ironPlans : slums ? slumPlans : plans).map((_, index) => index), random);
  let combatIndex = 0;
  const rooms = [...cells].map(([cell, neighbors]): Room => {
    const gx = cell % GRID;
    const gy = Math.floor(cell / GRID);
    const kind = cell === start ? 'entry' : cell === bossCell ? 'boss' : cell === secretCell ? 'secret' : 'combat';
    const style = kind === 'combat' ? templates[combatIndex++ % templates.length] : kind === 'boss' ? 0 : kind === 'secret' ? 7 : 6;
    const plan = plans[style % plans.length];
    const street = zero ? zeroPlans[style] : data ? dataPlans[style] : rot ? rotPlans[style] : iron ? ironPlans[style] : slums ? slumPlans[style] : undefined;
    const room: Room = {
      id: cell, gx, gy, x: 1 + gx * SECTOR_W + Math.floor(SECTOR_W / 2),
      y: 1 + gy * SECTOR_H + Math.floor(SECTOR_H / 2),
      width: kind === 'boss' ? 21 : street?.w ?? plan.w, height: kind === 'boss' ? 15 : street?.h ?? plan.h,
      name: kind === 'entry' ? (zero ? 'Шлюз за пределом карты' : data ? 'Порт нижнего спуска' : rot ? 'Карантинный спуск' : iron ? 'Грузовой спуск' : slums ? 'Затопленный спуск' : branch?.name ?? 'Шлюз экспедиции') :
        kind === 'boss' ? (zero ? 'Центральное ядро' : data ? 'Платформа ХОРА' : rot ? 'Ложе MATRIARCH-07' : iron ? 'Ядро ARCHITECT-01' : slums ? 'Операционная Мясника' : 'Пост WARDEN-09') :
        kind === 'secret' ? (zero ? 'Глухой архив' : data ? 'Цифровой склеп' : rot ? 'Мёртвый холодильник' : iron ? 'Запас реактора' : slums ? 'Запечатанный тайник' : 'Архив Смотрителя') : street?.name ?? plan.name,
      kind, style, distance: distances.get(cell)!, neighbors, spawns: [],
      cleared: kind === 'entry' || kind === 'secret', discovered: kind === 'entry'
    };
    const halfW = Math.floor(room.width / 2);
    const halfH = Math.floor(room.height / 2);
    for (let dy = -halfH; dy <= halfH; dy++) {
      for (let dx = -halfW; dx <= halfW; dx++) {
        if (street) {
          const cut = street.cut[(dy < 0 ? 0 : 2) + (dy < 0 ? Number(dx >= 0) : Number(dx < 0))];
          if (halfW - Math.abs(dx) + halfH - Math.abs(dy) < cut) continue;
          if (zero && Math.abs(dx) > 1 && Math.abs(dy) > 1 && (kind === 'boss'
            ? Math.abs(dx) >= 7 && Math.abs(dy) >= 4
            : zeroPlans[style].voids.some(([x1, y1, x2, y2]) => dx >= x1 && dx <= x2 && dy >= y1 && dy <= y2))) continue;
          const variant = tileNoise();
          tiles[room.y + dy][room.x + dx] = Math.abs(dx) === halfW - 1 ? Tile.Cable :
            iron && (Math.abs(dy) === 2 || Math.abs(dy) === halfH - 1) ? Tile.Stripe :
            (zero || rot || data) && variant < (zero ? .26 : data ? .19 : .08) ? Tile.Cable : variant < 0.13 ? Tile.Plate : variant < 0.19 ? Tile.Grate : Tile.Panel;
          continue;
        }
        const axis = plan.floor === Tile.TrackY || plan.floor === Tile.Cable ? dx : dy;
        const accent = Math.abs(axis) === 2 || (Math.abs(dx) === halfW - 1 && Math.abs(dy) > 2);
        tiles[room.y + dy][room.x + dx] = accent ? plan.floor : tileNoise() < 0.17 ? Tile.Plate : Tile.Panel;
      }
    }
    if (kind === 'combat') {
      if (street) {
        for (const [x1, y1, x2, y2] of street.partitions) {
          for (let dy = y1; dy <= y2; dy++) {
            for (let dx = x1; dx <= x2; dx++) {
              if (Math.abs(dx) < 3 || Math.abs(dy) < 3 || tiles[room.y + dy][room.x + dx] === Tile.Void ||
                  (Math.abs(dx) === 3 && Math.abs(dy) === 3)) continue;
              tiles[room.y + dy][room.x + dx] = Tile.Block;
            }
          }
        }
      } else {
        for (const [dx, dy] of plan.blocks) tiles[room.y + dy][room.x + dx] = Tile.Block;
      }
    }
    const positions = [[-4, -3], [0, -4], [4, -3], [-4, 3], [0, 4], [4, 3], [-5, 0], [5, 0]];
    if (zero || data || rot || iron || slums) positions.push([-6, 1], [6, -1], [1, -5], [-1, 5], [-2, 4], [2, -4]);
    room.spawns = shuffle(positions.filter(([dx, dy]) => !solid(tiles[room.y + dy][room.x + dx])), random)
      .map(([dx, dy]) => center({ x: room.x + dx, y: room.y + dy }));
    return room;
  });

  const relayCandidates = rooms.filter(room => room.kind === 'combat' && room.distance >= 2);
  const midDive = Math.round(distances.get(bossCell)! / 2);
  relayCandidates.sort((a, b) => Math.abs(a.distance - midDive) - Math.abs(b.distance - midDive));
  const firstRelay = relayCandidates.shift()!;
  const fromRelay = roomDistances(cells, firstRelay.id);
  const fromBoss = roomDistances(cells, bossCell);
  const preferredRoute = distances.get(bossCell)! + 3;
  const routeLength = (room: Room) => fromRelay.get(room.id)! + Math.min(
    firstRelay.distance + fromBoss.get(room.id)!, room.distance + fromBoss.get(firstRelay.id)!
  );
  relayCandidates.sort((a, b) => Math.abs(routeLength(a) - preferredRoute) -
    Math.abs(routeLength(b) - preferredRoute));
  const relays = [firstRelay, relayCandidates[0]];
  for (const room of relays) room.relay = 'offline';

  const gate: Point[] = [];
  for (const room of rooms) {
    for (const neighbor of room.neighbors) {
      if (neighbor < room.id) continue;
      const other = rooms.find(candidate => candidate.id === neighbor)!;
      const horizontal = room.y === other.y;
      const length = horizontal ? other.x - room.x : other.y - room.y;
      const sharedX = room.x + Math.floor(length / 2);
      const sharedY = room.y + Math.floor(length / 2);
      for (let step = 0; step <= length; step++) {
        for (let across = -1; across <= 1; across++) {
          const x = horizontal ? room.x + step : room.x + across;
          const y = horizontal ? room.y + across : room.y + step;
          if (tiles[y][x] === Tile.Void) tiles[y][x] = across === -1 ? Tile.Grate : Tile.Panel;
          if ((room.kind === 'secret' || other.kind === 'secret') &&
              (horizontal ? x === sharedX : y === sharedY)) {
            tiles[y][x] = Tile.Door;
            gate.push({ x, y });
          }
        }
      }
    }
  }

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      if (tiles[y][x] === Tile.Void && [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .some(([dx, dy]) => !solid(tiles[y + dy][x + dx]) || tiles[y + dy][x + dx] === Tile.Door)) {
        tiles[y][x] = Tile.Wall;
      }
    }
  }
  return {
    biome, seed, line:branch ? line : undefined, tiles, rooms, gate, relays,
    entry: rooms.find(room => room.kind === 'entry')!,
    boss: rooms.find(room => room.kind === 'boss')!,
    secret: rooms.find(room => room.kind === 'secret')!
  };
}
