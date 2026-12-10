import type Phaser from 'phaser';
import type { Metro, Room } from './world';
import { Tile, TILE, solid } from './world';
import type { MetroProp } from './metro-pilot-decor';
import { neonPalettes } from './data/neon';
import picture from '../art/architecture/erebus-bays.png';
import frames from '../art/architecture/erebus-bays.json';

const atlas = 'erebus-bays';
export function loadErebusWalls(scene: Phaser.Scene) { scene.load.atlas(atlas, picture, frames); }

// Choose a primary architectural use and its supporting service bays.
function primary(world: Metro, room: Room) {
  const role = room.architecture?.blueprint ?? room.architecture?.family ?? room.station ?? '';
  switch (world.biome) {
    case 'metro': return /depot|train|sidings/.test(role) ? 1 : /power|substation|warden/.test(role) ? 2 : 0;
    case 'slums': return room.kind === 'boss' ? 2 : /clinic|operating|surgery/.test(role) ? 0 : 1;
    case 'iron': return /reactor|control|architect/.test(role) ? 2 : /forge|foundry/.test(role) ? 0 : 1;
    case 'rot': return /growth|mother|brood/.test(role) ? 2 : /quarantine|ward/.test(role) ? 1 : 0;
    case 'data': return /cool/.test(role) ? 1 : /archive|memorial|choir|operator/.test(role) ? 2 : 0;
    case 'zero': return room.kind === 'boss' ? 2 : /prism|ring|rift/.test(role) ? 1 : 0;
  }
}

export function mountErebusWalls(scene: Phaser.Scene, world: Metro, room: Room, items: MetroProp[]) {
  const rx = room.width >> 1, ry = room.height >> 1;
  const at = (x: number, y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const foundation = (tile: Tile) => tile === Tile.Wall || tile === Tile.Void;
  const face = (x: number, y: number) => foundation(at(x,y)) && !solid(at(x,y+1));
  const palette = neonPalettes[world.biome];
  const lamps: { x: number; y: number; hue: number; reach: number }[] = [];
  const fixtures: { sprite: Phaser.GameObjects.Image; name: string; phase: number }[] = [];
  const main = primary(world, room);
  let bay = 0;
  for (let y = room.y - ry - 1; y <= room.y + ry; y++) {
    for (let x = room.x - rx - 1; x <= room.x + rx;) {
      if (!face(x,y)) { x++; continue; }
      const start = x;
      let depth = 3;
      while (x <= room.x + rx && face(x,y) && x-start < 5) {
        let back = 1;
        while (back < 3 && foundation(at(x,y-back))) back++;
        depth = Math.min(depth,back);
        x++;
      }
      const width = (x-start)*TILE;
      if (width < 2*TILE) continue;
      const footing = (y+1)*TILE, left = start*TILE;
      const seed = (Math.imul(world.seed ^ left, 2654435761) + y*73) >>> 0;
      const signature = bay % 3 === 0 || (room.kind === 'boss' && bay % 2 === 0);
      const kind = world.biome === 'slums' ? (signature ? main : 1) : signature ? main : (main + 1 + (seed >>> 8) % 2) % 3;
      bay++;
      const name = world.biome + '-' + kind;
      const height = Math.min(44, depth * TILE);
      // Crop narrow bays at native pixel density; the masonry ends at the doorway.
      const sprite = scene.add.image(left, footing - 44, atlas, name + '-0').setOrigin(0)
        .setCrop(0, 44 - height, width, height).setDepth(4.85).setVisible(false);
      items.push(sprite);
      const apron = scene.add.image(left, footing, atlas, world.biome + '-threshold')
        .setOrigin(0).setCrop(0, 0, width, 8).setDepth(1.16).setVisible(false);
      items.push(apron);
      if (!fixtures.length && height >= 28) fixtures.push({sprite,name,phase:seed%4});
      if (lamps.length < 4 && height >= 28) {
        lamps.push({x:left+width*.48,y:footing,hue: kind === main ? palette.main : palette.accent,reach:58+width*.32});
      }
    }
  }
  const quays: { x: number; y: number; width: number; height: number }[] = [];
  // The near bank faces away from the diver: show its working top instead of another front wall.
  for (let y = room.y - ry; y <= room.y + ry + 1; y++) {
    for (let x = room.x - rx; x <= room.x + rx;) {
      const quay = (col: number) => foundation(at(col, y)) && !solid(at(col, y - 1));
      if (!quay(x)) { x++; continue; }
      const start = x;
      let rows = 3;
      while (x <= room.x + rx && x - start < 5 && quay(x)) {
        let span = 1;
        while (span < 3 && foundation(at(x, y + span))) span++;
        rows = Math.min(rows, span);
        x++;
      }
      const width = (x - start) * TILE;
      if (width < 32) continue;
      const height = Math.min(38, rows * TILE);
      quays.push({ x: start * TILE, y: y * TILE, width, height });
    }
  }
  // Anchor one installation per bank. Keep the remaining spans as the
  // original parapet or open abyss instead of repeating an entire machine.
  const middle = (room.x + .5) * TILE;
  const priority = (q: typeof quays[number]) => q.height * 2 + q.width -
    Math.abs(q.x + q.width / 2 - middle) * .17;
  quays.sort((a,b) => priority(b) - priority(a));
  const anchors: typeof quays = [];
  for (const q of quays) {
    if (anchors.some(a => Math.abs(a.x-q.x) < 96 && Math.abs(a.y-q.y) < 48)) continue;
    const image = scene.add.image(q.x, q.y, atlas, world.biome + '-quay').setOrigin(0)
      .setCrop(0, 0, q.width, q.height).setDepth(4.84).setVisible(false);
    items.push(image);
    anchors.push(q);
    if (anchors.length >= (world.biome === 'zero' ? 1 : 2)) break;
  }
  return {lamps, fixtures};
}
