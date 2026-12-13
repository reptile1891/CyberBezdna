import floor from '../art/architecture/districts.webp';
import elevations from '../art/architecture/elevations.png';
import type { MetroProp } from './metro-pilot-decor';
import type Phaser from 'phaser';
import type { Mass } from './data/rooms/blueprint';
import type { Metro, Room } from './world';
import { center, inRoom, solid, TILE, Tile } from './world';
import picture from '../art/architecture/erebus-bays.png';
import frames from '../art/architecture/erebus-bays.json';
import { HULL_GID, WALKWAY } from './hull';
import type { ArchitectureFamily } from './data/architecture';

export const EREBUS_ATLAS = 'erebus-bays';
const atlas = EREBUS_ATLAS;
const bands = { metro: 0, slums: 1, iron: 2, rot: 3, data: 4, zero: 5 };
const directions = [[0,-1],[1,0],[0,1],[-1,0]] as const;

export function loadErebusWalls(scene: Phaser.Scene) {
  scene.load.atlas(atlas, picture, frames);
  scene.load.image(DISTRICT_TILES, floor);
  scene.load.spritesheet(ELEVATIONS, elevations, { frameWidth: 96, frameHeight: 96, margin: 2, spacing: 4 });
}

// Each entry is a complete artwork with a matching architectural function.
// Unlisted masses keep their original fixtures, including narrow components.
const installations: Record<Metro['biome'], Record<string, string>> = {
  metro: { 'depot-carriage':'bay-1', 'metro-lift':'installation', 'metro-transformer':'bay-2' },
  slums: { 'metro-surgery':'bay-0', 'clinic-storage':'installation', 'iron-arm':'bay-1' },
  iron: { 'foundry-turbine':'bay-2', 'iron-arm':'bay-1', 'iron-press':'installation' },
  rot: { 'rot-vat-wall':'bay-0', 'rot-bench':'bay-1', 'rot-nest':'bay-2', 'rot-incubators':'installation' },
  data: { 'data-mainframe':'bay-0', 'data-chiller':'bay-1', 'data-hologram':'bay-2' },
  zero: { 'zero-buttress':'bay-0', 'zero-pillars':'bay-1', 'zero-altar':'bay-2', 'zero-broken-ring':'installation' }
};

export function installErebusEquipment(scene: Phaser.Scene, world: Metro, room: Room, mass: Mass) {
  const [x,y,width,height,style] = mass;
  let module = installations[world.biome][style];
  if (!module) return;
  if (world.biome === 'slums' && room.kind === 'boss' && style === 'metro-surgery') module = 'bay-2';
  const name = world.biome + '-' + module;
  const frame = scene.textures.getFrame(atlas, name);
  if (frame.width + 4 > width * TILE || frame.height + 4 > height * TILE) return;
  for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) {
    if (world.tiles[room.y+y+dy]?.[room.x+x+dx] !== Tile.Wall) return;
  }
  const scale = Math.min(1.25, (width * TILE - 6) / frame.width, (height * TILE - 4) / frame.height);
  return scene.add.image((room.x+x+width/2)*TILE, (room.y+y+height)*TILE-3, atlas, name)
    .setOrigin(.5,1).setScale(scale).setDepth(4.5).setVisible(false);
}

export function paintErebusArena(scene: Phaser.Scene, world: Metro, room: Room) {
  const frame = scene.textures.getFrame(atlas, world.biome+'-arena');
  const origin = center(room);
  const x = origin.x - frame.width/2, y = origin.y - frame.height/2;
  const key = 'erebus-arena:' + world.biome + ':' + world.seed;
  const texture = scene.textures.createCanvas(key, frame.width, frame.height)!;
  const ctx = texture.getContext();
  ctx.beginPath();
  const tileX = Math.floor(x/TILE), tileY = Math.floor(y/TILE);
  for (let ty = tileY; ty*TILE < y+frame.height; ty++) {
    for (let tx = tileX; tx*TILE < x+frame.width; tx++) {
      if (inRoom(room,(tx+.5)*TILE,(ty+.5)*TILE) && !solid(world.tiles[ty]?.[tx] ?? Tile.Void)) {
        ctx.rect(tx*TILE-x, ty*TILE-y, TILE, TILE);
      }
    }
  }
  ctx.clip();
  ctx.drawImage(frame.source.image as HTMLImageElement, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
    0, 0, frame.width, frame.height);
  texture.refresh();
  scene.events.once('shutdown', () => scene.textures.remove(key));
  return scene.add.image(x,y,key).setOrigin(0).setAlpha(.68).setDepth(.85).setVisible(false);
}

export function dressErebusTiles(world: Metro, data: number[][], preservedRooms: readonly Room[]) {
  const at = (x: number,y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const preserved = (x: number,y: number) => preservedRooms.some(room => inRoom(room,(x+.5)*TILE,(y+.5)*TILE,1));
  const open = (tile: Tile) => !solid(tile) || tile === Tile.Door;
  // Resolve caps, ends, turns and through sections by the exposed tile edges.
  for (let y=1; y<data.length-1; y++) for (let x=1; x<data[y].length-1; x++) {
    if (world.biome === 'zero' && at(x,y) === Tile.Void && data[y - 1][x] < 0) data[y][x] = -1;
    if (at(x,y) !== Tile.Wall || preserved(x,y)) continue;
    const mask = directions.reduce((value,[dx,dy],i) => value | (open(at(x+dx,y+dy)) ? 1<<i : 0),0);
    if (!mask) {
      const corner = [-1, 1].some(dx => [-1, 1].some(dy =>
        open(at(x + dx, y + dy)) && at(x + dx, y) === Tile.Wall && at(x, y + dy) === Tile.Wall));
      const bay = world.rooms.some(room => room.architecture?.plan?.definition.mass.some(([u,v,w,h,kind]) =>
        kind !== 'void' && x >= room.x + u && x < room.x + u + w && y >= room.y + v && y < room.y + v + h));
      if (!corner && !bay) { data[y][x] = -1; continue; }
    }
    const along = mask & 5 ? x : y;
    data[y][x] = HULL_GID + mask + 16 * (along & 3);
  }

  for (const room of world.rooms) for (const id of room.neighbors) {
    if (id <= room.id) continue;
    const other = world.rooms.find(candidate => candidate.id === id);
    if (!other) continue;
    const horizontal = room.y === other.y;
    const [start,end] = (horizontal ? room.x < other.x : room.y < other.y) ? [room,other] : [other,room];
    const axisStart = horizontal ? start.x : start.y;
    const axisEnd = horizontal ? end.x : end.y;
    const first = axisStart + ((horizontal ? start.width : start.height) >> 1);
    const last = axisEnd - ((horizontal ? end.width : end.height) >> 1);
    for (let step=first; step<=last; step++) {
      const door = step-first === 1 || last-step === 1;
      for (let side=-1; side<=1; side++) {
        const x = horizontal ? step : start.x+side;
        const y = horizontal ? start.y+side : step;
        if (solid(at(x,y)) || preserved(x,y)) continue;
        const lamp = (step+world.seed)%5 === 0;
        const kind = side === 0 ? (door ? 4 : 2) : (door ? 3 : lamp ? 1 : 0);
        data[y][x] = WALKWAY + (horizontal ? 0 : 5) + kind;
      }
    }
  }
}

// One continuous material per district. Sample in world space so adjacent
// rooms meet at the same seam. Rail beds, service markings and exits stay intact.
export const DISTRICT_TILES = 'district-surfaces';
export const DISTRICT_GID = 1024;
export const ELEVATIONS = 'district-elevations';

export function districtSurface(world: Metro, x: number, y: number) {
  const band = bands[world.biome];
  const u = (x + (world.seed >>> 4)) % 12 + 12 * (band % 2);
  const v = (y + (world.seed >>> 12)) % 12 + 12 * (band >> 1);
  return DISTRICT_GID + v * 24 + u;
}

// One recognizable installation per function, including repeat visits.
const facade: Record<ArchitectureFamily, number> = {
  platform: 0, depot: 2, substation: 1, clinic: 1, trade: 2, archive: 0, warden: 1, metroSupply: 2,
  alley: 0, market: 2, housing: 0, bar: 1, workshop: 0, operating: 2,
  forge: 1, assembly: 2, reactor: 0, gantry: 0, ironControl: 2,
  incubator: 1, quarantine: 0, growth: 2, vivarium: 1, brood: 2,
  server: 1, memorial: 2, cooling: 0, operator: 2, choir: 1,
  bridge: 0, rings: 1, prism: 1, monument: 2, origin: 2
};

// The facade includes the wall's raised lip, its contact shadow and the
// broken reflection on the pavement. Only one tile of the latter is walkable.
export function frontages(scene: Phaser.Scene, world: Metro, room: Room, items: MetroProp[], labels: Phaser.Geom.Rectangle[]) {
  const rx = room.width >> 1, ry = room.height >> 1;
  const row = bands[world.biome];
  const wall = (x: number, y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const left = room.x - rx, right = room.x + rx;
  const face = (x: number) => {
    for (let y = room.y - ry - 1; y < room.y - 1; y++) {
      if (!solid(wall(x,y))) break;
      if (wall(x,y) !== Tile.Wall || solid(wall(x,y+1))) continue;
      if (wall(x,y-1) !== Tile.Void && wall(x,y-1) !== Tile.Wall) break;
      return y;
    }
  };
  const occupied = items.filter(item => item.depth >= 2 && item.texture.key !== 'effects' &&
    !String(item.frame.name).startsWith('station-wall')).map(item => item.getBounds());
  occupied.push(...labels);
  const style = room.architecture ? facade[room.architecture.family] : 0;
  const north = world.rooms.some(other => other.gy < room.gy && room.neighbors.includes(other.id));
  for (let x = left; x <= right-2; x++) {
    const y = face(x);
    if (y === undefined || face(x+1) !== y || face(x+2) !== y) continue;
    const px = x*TILE, py = (y+1)*TILE;
    if (occupied.some(b => b.right > px+2 && b.left < px+46 && b.bottom > py-31 && b.top < py-1)) continue;
    // Leave clearance to both sides of the installation and the entrance.
    if (north && Math.abs(x + 1 - room.x) < 3) continue;
    const sprite = scene.add.image(px+24, py, ELEVATIONS, row*3+style)
      .setOrigin(.5,2/3).setScale(.5).setDepth(3.9).setVisible(false);
    items.push(sprite);
    break;
  }
}
