import Phaser from 'phaser';
import type { BiomeId } from './biomes';
import { depthsArt } from './data/descent';
import { randomFrom, solid, type Metro } from './world';

// The same folded metal profile wraps the rooms, service trenches and gangways.
// Rows 0–3 use N/E/S/W edge bits, 4–5 hold the deck and 6–8 the wall relief.
export const HULL_GID = 704;
export const DECK = HULL_GID + 64;
export const WALKWAY = DECK + 16;
const SHADE = HULL_GID + 96;
const OUTER = SHADE + 16;

const steel = {
  metro: ['#142134','#25384a','#43586b','#79929d'],
  slums: ['#21182c','#3c263c','#633c5a','#a46c81'],
  iron:  ['#201c24','#392e30','#64473c','#af8061'],
  rot:   ['#121f24','#223537','#405449','#798e69'],
  data:  ['#131b34','#202c4a','#3e4c70','#7488af'],
  zero:  ['#19132c','#302341','#53406a','#9173ae']
} satisfies Record<BiomeId, string[]>;

export function hullTexture(scene: Phaser.Scene, biome: BiomeId) {
  const key = 'hull-' + biome;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, 16 * 32, 9 * 32)!;
  const c = tex.getContext();
  const rnd = randomFrom(0x64178);
  const [base, plate, bevel, rim] = steel[biome];
  const { light, accent } = depthsArt[biome];
  const black = '#060b16';
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const bolt = (x: number, y: number) => {
    rect(black, x, y, 3, 3);
    rect(rim, x, y, 2, 1);
  };
  const pipe = (y: number) => {
    rect(black, 0, y, 32, 5);
    rect(bevel, 0, y + 1, 32, 2);
    rect(rim, 0, y + 1, 32, 1);
    rect(plate, 0, y + 3, 32, 1);
  };
  const vent = (x: number, y: number, w: number, count: number) => {
    rect(black, x, y, w, count * 3 + 1);
    for (let j = 0; j < count; j++) {
      rect(bevel, x + 1, y + j * 3 + 1, w - 2, 1);
      rect(base, x + 1, y + j * 3 + 2, w - 2, 1);
    }
  };
  const wear = () => {
    for (let i = 0; i < 114; i++) {
      rect(i % 3 ? '#00051239' : '#dbedff19', Math.floor(rnd() * 32), Math.floor(rnd() * 32), i % 4 ? 1 : 2, 1);
    }
  };
  const tile = (col: number, row: number, quarterTurns = 0) => {
    c.setTransform(1, 0, 0, 1, 32 * col + 16, 32 * row + 16);
    c.rotate(quarterTurns * Math.PI / 2);
    c.translate(-16, -16);
    if (row < 6) rect(black, 0, 0, 32, 32);
  };
  for (let v = 0; v < 4; v++) for (let mask = 0; mask < 16; mask++) {
    tile(mask, v);
    const north = mask & 1, east = mask & 2, south = mask & 4, west = mask & 8;
    // A continuous upper cap, a darker upright face towards the player.
    rect(base, 0, 0, 32, 32);
    if (!mask) {
      rect(black, 0, 0, 32, 32);
      rect(base, 1, 1, 30, 30);
      rect(plate, 1, 1, 30, 2);
      rect(plate, 3, 5, 2, 22);
      bolt(6, 5); bolt(24, 5);
      wear();
      continue;
    }
    rect(plate, 0, 0, 31, 30);
    rect(bevel, 0, 0, 31, 1);
    rect(base, 3, 3, 25, 12);
    rect(plate, 4, 4, 23, 10);
    if (v === 1) vent(6, 4, 19, 3);
    else {
      bolt(5, 5); bolt(23, 5);
      rect(base, 11, 10, 10, 2);
    }
    if (north) {
      rect(black, 0, 0, 32, 5);
      rect(rim, 0, 2, 32, 1);
      rect(bevel, 0, 3, 32, 2);
    }
    if (south) {
      rect(black, 0, 8, 32, 24);
      rect(rim, 0, 8, 32, 1);
      rect(bevel, 0, 9, 32, 2);
      rect(base, 0, 14, 32, 13);
      if (v === 0) {
        rect(plate, 1, 15, 30, 10);
        rect(black, 3, 16, 26, 7);
        rect(light + '48', 2, 14, 28, 12);
        rect(light, 5, 17, 22, 4);
        rect('#d5fbff', 6, 18, 20, 2);
      } else if (v === 2) vent(4, 15, 24, 3);
      else {
        pipe(15); pipe(21);
        rect(black, 11, 11, 10, 17);
        rect(bevel, 12, 12, 7, 15);
        rect(plate, 14, 12, 5, 15);
        bolt(14, 14); bolt(14, 22);
      }
      rect(bevel, 0, 27, 32, 1);
      rect(base, 0, 28, 32, 2);
    } else if (north) {
      rect(black, 0, 16, 32, 16);
      rect(base, 0, 17, 32, 10);
      rect(bevel, 0, 17, 32, 1);
      rect(plate, 2, 18, 28, 6);
      rect(black, 4, 19, 24, 4);
      rect(v === 2 ? light : base, 5, 20, 22, 2);
      rect(plate, 0, 27, 32, 1);
    } else {
      // Vertical wall runs share a recessed service channel.
      rect(base, 0, 0, 32, 32);
      rect(black, 8, 0, 16, 32);
      for (const x of [9, 17]) {
        rect(plate, x, 0, 6, 32);
        rect(bevel, x + 1, 0, 2, 32);
        rect(rim, x + 1, 0, 1, 32);
      }
      if (v % 2) {
        rect(black, 5, 9, 22, 13);
        rect(bevel, 6, 10, 20, 9);
        rect(plate, 7, 12, 18, 7);
        bolt(10, 13); bolt(20, 13);
      }
    }
    // Side rails meet the cap at both ends without crossing the passage.
    for (const flip of [false, true]) {
      if (!(flip ? east : west)) continue;
      c.save();
      if (flip) { c.translate(32, 0); c.scale(-1, 1); }
      rect(black, 0, 0, 8, 32);
      rect(bevel, 2, 0, 4, 32);
      rect(rim, 2, 0, 1, 32);
      rect(base, 4, 0, 2, 32);
      rect(plate, 1, 8, 6, 15);
      rect(!v ? light : black, 2, 10, 2, 11);
      bolt(2, 3); bolt(2, 26);
      c.restore();
    }
    wear();
  }

  for (let i = 0; i < 4; i++) {
    tile(i, 4, i & 1);
    rect(base, 0, 0, 32, 32);
    if (i < 2) {
      vent(1, 0, 30, 10);
      rect(plate, 15, 0, 2, 32);
    } else {
      // A continuous painted safety line, not a row of isolated hazard squares.
      rect(plate, 0, 3, 32, 25);
      rect(bevel, 0, 4, 32, 1);
      rect(black, 0, 13, 32, 6);
      for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) {
        if ((x + y) % 8 < 4) rect(accent + '90', x, y + 14, 1, 1);
      }
      bolt(2, 6); bolt(27, 23);
    }
    wear();
  }
  for (let i = 0; i < 10; i++) {
    tile(i, 5, i < 5 ? 0 : 1);
    const part = i % 5;
    rect(base, 0, 0, 32, 32);
    rect(plate, 1, 2, 30, 28);
    if (part === 2 || part === 4) {
      rect(base, 0, 0, 32, 4); rect(base, 0, 28, 32, 4);
      rect(bevel, 0, 4, 32, 1); rect(bevel, 0, 27, 32, 1);
      rect(black, 0, 15, 32, 2); rect(accent + 'b0', 2, 15, 14, 2);
    } else {
      vent(2, 6, 28, 6);
      if (part === 1) rect(light, 5, 13, 22, 2);
    }
    if (part >= 3) {
      rect(black, 11, 0, 10, 32);
      rect(bevel, 12, 0, 2, 32);
      rect(bevel, 18, 0, 2, 32);
      rect(light, 15, 3, 2, 26);
    }
    wear();
  }
  // Baked contact shadows fall away from the top-left light. A second,
  // transparent tile outside the hull gives the wall an actual raised lip.
  for (let mask = 1; mask < 16; mask++) {
    for (let i = 0; i < 4; i++) {
      if (!(mask & (1 << i))) continue;
      tile(mask, 6, i);
      const length = [22, 7, 5, 14][i];
      for (let j = 0; j < length; j++) {
        const opacity = (.78 - i % 3 * .13) * (1 - j / length) ** 2;
        rect('rgba(1,4,14,' + opacity + ')', 0, j, 32, 1);
      }
    }
    for (let v = 0; v < 2; v++) {
      tile(mask, 7 + v);
      if (mask & 1) {
        // Front skirt, lower flange and alternating structural ribs.
        rect(black, 0, 0, 32, 23);
        rect(base, 0, 1, 32, 14);
        rect(plate, 0, 2, 32, 2);
        rect(black, 0, 5, 32, 8);
        rect(bevel, 0, 7, 32, 1);
        rect(plate, 0, 10, 32, 2);
        rect(plate, 0, 15, 32, 1);
        rect(base, 1, 18, 30, 2);
        if (v) {
          rect(black, 8, 0, 16, 27);
          rect(plate, 10, 0, 11, 22);
          rect(bevel, 11, 0, 2, 21);
          rect(base, 14, 4, 6, 16);
          bolt(15, 6); bolt(15, 16);
        }
      }
      if (mask & 4) {
        rect(black, 0, 10, 32, 22);
        rect(bevel, 0, 12, 32, 2);
        rect(plate, 0, 14, 32, 16);
        rect(rim, 0, 14, 31, 1);
        rect(base, 2, 16, 27, 12);
        if (!v) vent(5, 17, 21, 3);
        else {
          rect(plate, 3, 17, 25, 10);
          bolt(5, 19); bolt(23, 19);
          rect(base, 11, 21, 9, 3);
        }
        rect(bevel, 0, 29, 32, 1);
      }
      for (const flip of [false, true]) {
        if (!(mask & (flip ? 2 : 8))) continue;
        c.save();
        if (flip) { c.translate(32, 0); c.scale(-1, 1); }
        rect(black, 0, 0, 9, 32);
        rect(plate, 0, 0, 5, 32);
        rect(flip ? rim : bevel, 3, 0, 1, 32);
        if (v) {
          rect(black, 0, 7, 13, 17);
          rect(bevel, 0, 8, 10, 2);
          rect(plate, 0, 10, 10, 10);
          bolt(5, 13);
        }
        c.restore();
      }
    }
  }
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  tex.refresh();
  return key;
}

// Keep all optical relief separate from the cells used for navigation and fog.
export function wallRelief(map: Phaser.Tilemaps.Tilemap, tileset: Phaser.Tilemaps.Tileset,
    world: Metro, data: number[][]) {
  const layer = map.createBlankLayer('wall-relief', tileset)!;
  layer.setScale(.5).setDepth(2.26).setCullPadding(1, 1);
  const wall = (x: number, y: number) => {
    const tile = data[y]?.[x];
    return tile >= HULL_GID && tile < DECK;
  };
  for (let y = 0; y < data.length; y++) for (let x = 0; x < data[y].length; x++) {
    const outside = data[y][x] < 0;
    if (!outside && solid(world.tiles[y][x])) continue;
    const mask = (wall(x, y-1) ? 1 : 0) | (wall(x+1, y) ? 2 : 0) |
      (wall(x, y+1) ? 4 : 0) | (wall(x-1, y) ? 8 : 0);
    if (!mask) continue;
    const tile = layer.putTileAt((outside ? OUTER + 16 * ((x+y) & 1) : SHADE) + mask, x, y, false);
    tile.alpha = .18;
  }
  return layer;
}
