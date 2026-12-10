import type Phaser from 'phaser';
import type { Mass } from './data/rooms/blueprint';
import type { Metro, Room } from './world';
import { center, inRoom, solid, TILE, Tile } from './world';
import picture from '../art/architecture/erebus-bays.png';
import frames from '../art/architecture/erebus-bays.json';
import tiles from '../art/architecture/erebus-tiles.png';

export const EREBUS_ATLAS = 'erebus-bays';
const atlas = EREBUS_ATLAS;
export const EREBUS_TILES = 'erebus-construction';
export const EREBUS_GID = 704;
const TILE_COLUMNS = 26;
const bands = { metro: 0, slums: 1, iron: 2, rot: 3, data: 4, zero: 5 };
const directions = [[0,-1],[1,0],[0,1],[-1,0]] as const;

export function loadErebusWalls(scene: Phaser.Scene) {
  scene.load.atlas(atlas, picture, frames);
  scene.load.image(EREBUS_TILES, tiles);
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
  return scene.add.image((room.x+x+width/2)*TILE, (room.y+y+height)*TILE-3, atlas, name)
    .setOrigin(.5,1).setDepth(4.5).setVisible(false);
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
  const band = EREBUS_GID + 2*TILE_COLUMNS*bands[world.biome];
  const at = (x: number,y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const preserved = (x: number,y: number) => preservedRooms.some(room => inRoom(room,(x+.5)*TILE,(y+.5)*TILE,1));
  const open = (tile: Tile) => !solid(tile) || tile === Tile.Door;
  // Resolve caps, ends, turns and through sections by the exposed tile edges.
  for (let y=1; y<data.length-1; y++) for (let x=1; x<data[y].length-1; x++) {
    if (at(x,y) !== Tile.Wall || preserved(x,y)) continue;
    const mask = directions.reduce((value,[dx,dy],i) => value | (open(at(x+dx,y+dy)) ? 1<<i : 0),0);
    if (!mask) continue;
    const detail = (world.seed+x*13+y*7 & 7) < 2;
    data[y][x] = band + mask + (detail ? TILE_COLUMNS : 0);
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
        data[y][x] = band+16+(horizontal ? 0 : 5)+kind;
      }
    }
  }
}
