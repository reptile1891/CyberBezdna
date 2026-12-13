import Phaser from 'phaser';
import { neonPalettes } from './data/neon';
import { canSee } from './motion';
import { blueprintSurface } from './room-blueprints';
import { center, MAP_W, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { SlumTheme } from './slum-night';

export type Spill = Point & { hue: number; reach: number; direction: 1 | -1 };
export interface ActorLight { tint: number; dx: number; dy: number }

export const colorChannels = (hue: number) => [hue >> 16 & 255, hue >> 8 & 255, hue & 255] as const;
export const colorHex = (hue: number) => '#' + hue.toString(16).padStart(6, '0');
export const lightCell = (x: number, y: number) => Math.floor(x / 8) + MAP_W * 2 * Math.floor(y / 8);

export function bakeSpill(scene: Phaser.Scene, key: string, world: Metro, room: Room, lamps: readonly Spill[], light: boolean,
  actorCells: Map<number, ActorLight>, night?: SlumTheme) {
  const left = room.x - (room.width >> 1), top = room.y - (room.height >> 1);
  const size = light ? 2 : 1;
  const width = room.width * TILE / size, height = room.height * TILE / size;
  const texture = scene.textures.createCanvas(key, width, height)! as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  const image = ctx.createImageData(width, height);
  const shadow = colorChannels(night ? 0x151024 : neonPalettes[world.biome].shadow);
  const plan = room.architecture?.plan;
  const biome = world.biome;
  const relit = biome === 'iron' || biome === 'rot' || biome === 'data';
  const core = biome === 'zero' && room.kind === 'boss';
  const energy = night ? 1.36 : relit ? 1.02 : core ? .9 : biome === 'slums' ? .77 : .63;
  const peak = relit || core ? 150 : 128;
  const sources = lamps.map(lamp => ({ ...lamp, color: colorChannels(lamp.hue) }));
  // Light through a broken ceiling grille. Bake it into the existing floor mask,
  // so walls, voids, actors and danger indicators never receive the projection.
  const grille = !light && !night && (room.kind === 'entry' || room.kind === 'combat' && (world.seed + room.id) % 3 === 0);
  const sky = colorChannels(neonPalettes[biome][biome === 'iron' ? 'warm' : biome === 'data' ? 'accent' : 'main']);
  const side = (room.id + world.seed) & 1 ? 1 : -1;
  const origin = center(room);

  for (let ty = 0; ty < room.height; ty++) for (let tx = 0; tx < room.width; tx++) {
    const wx = left + tx, wy = top + ty;
    const tile = world.tiles[wy]?.[wx] ?? Tile.Void;
    if (solid(tile)) continue;
    const point = center({ x: wx, y: wy });
    const visible = sources.filter(lamp => Math.hypot(lamp.x - point.x, lamp.y - point.y) < lamp.reach + TILE &&
      canSee(world, lamp, point));
    const material = plan && blueprintSurface(plan, wx - room.x, wy - room.y);
    const wet = material === 'wet' || world.biome === 'slums' && material === 'apron' && (!night || ((wx + wy + world.seed) & 3) === 0);
    const metal = tile === Tile.Plate || tile === Tile.TrackX || tile === Tile.TrackY || tile === Tile.Grate;
    const unit = TILE / size;
    const north = solid(world.tiles[wy-1]?.[wx] ?? Tile.Void);
    const west = solid(world.tiles[wy]?.[wx-1] ?? Tile.Void);
    for (let py = 0; py < unit; py++) for (let px = 0; px < unit; px++) {
      const x = wx * TILE + px * size, y = wy * TILE + py * size;
      const offset = ((ty * unit + py) * width + tx * unit + px) * 4;
      let strength = 0, red = 0, green = 0, blue = 0;
      if (grille) {
        const along = (y - origin.y) / (room.height * TILE) + .19;
        const across = (x - origin.x) * side + along * 96 - 31;
        const falloff = 1 - (across / 62) ** 2 - (along / .52) ** 2;
        if (falloff > 0) {
          const slat = (across + 72) % 18;
          const gap = Math.min(1, Math.max(0, Math.min(slat, 14 - slat) / 2));
          strength = falloff * falloff * (.06 + .24 * gap);
          red = sky[0] * strength;
          green = sky[1] * strength;
          blue = sky[2] * strength;
        }
      }
      for (const lamp of visible) {
        const dx = x - lamp.x, dy = (y - lamp.y) * lamp.direction;
        const spread = lamp.reach * (dy < 0 ? .50 : .90);
        const opening = lamp.reach * (night ? .36 + Math.min(.32, Math.max(0, dy) * .006) :
          dy < 0 ? .74 : .77 + Math.min(.23, dy / 175));
        const lateral = Math.abs(dx) / opening, length = Math.abs(dy) / spread;
        const distance = night ? Math.max(lateral, length) * .62 + Math.hypot(lateral, length) * .38 :
          Math.hypot(lateral, length);
        if (distance >= 1) continue;
        const dither = ((x >> 1 & 1) * 2 + (y >> 1 & 1)) * .2;
        const falloff = Math.floor((1 - distance) * 15 + dither) / 15;
        let weight = falloff * falloff * energy;
        if (wet && dy > 2) {
          // Broken horizontal streaks narrow and separate down the reflected image.
          const row = y >> 1;
          const width = lamp.reach * (.11 + (row * 13 & 15) / 61);
          const streak = (row * 7 & 15) < (light ? 5 : 6) &&
            Math.abs(dx + (row * 7 % 13 - 6)) < width * (1 - distance * .62);
          const notch = light || ((x >> 2) + row * 3) % 13 > 2;
          if (streak && notch) weight += falloff * (light ? .24 : .50);
        } else if (metal && !light && (py === 1 || tile === Tile.Grate && py % 4 === 2) && (x + (y >> 2)) % 12 < 7) {
          weight += falloff * (night ? .46 : .20);
        }
        strength += weight;
        red += lamp.color[0] * weight;
        green += lamp.color[1] * weight;
        blue += lamp.color[2] * weight;
      }
      // Reuse the floor's occlusion test and colour mix for moving actors.
      if ((x & 7) === 4 && (y & 7) === 4) {
        let tint = night ? 0xe7d9ec : 0xffffff;
        if (strength > .04) {
          const gain = Math.min(1, strength * 1.5);
          const base = night ? 193 : 255 - 64 * gain;
          const channel = (v: number) => Math.min(255, Math.round(base + v / strength * gain * .35));
          tint = channel(red) << 16 | channel(green) << 8 | channel(blue);
        }
        let dx = 0, dy = 0;
        for (const lamp of visible) {
          const u = x-lamp.x, v = y-lamp.y;
          const d = Math.hypot(u,v);
          const k = Math.max(0, 1-d/lamp.reach) / Math.max(12,d);
          dx += u*k;
          dy += v*k;
        }
        if (grille && strength > .04 && Math.hypot(dx,dy) < .1) {
          dx = -side * strength;
          dy = strength * 1.5;
        }
        if (night || strength > .04 || dx || dy) actorCells.set(lightCell(x,y), {tint,dx,dy});
      }
      if (night) {
        const soot = (tile === Tile.Grate ? .60 : .73) * (1 - Math.min(1, strength * 1.31));
        const bounce = Math.min(.65, strength * .61);
        const mix = soot * (1 - bounce) + bounce;
        const gain = strength > 0 ? bounce / strength : 0;
        // Paving has a purpose: short masonry courses run along the market stalls,
        // a worn border runs under the bar's frontage, and the alley uses metal drains.
        const seam = night === 'market' && material === 'work' && ((y & 7) === 0 || (x + (y >> 3 & 1) * 7) % 14 === 0) ?
          0.81 : night === 'bar-wall' && material === 'apron' && (x & 15) === 2 ? 1.16 :
          night === 'alley' && metal && (y & 15) === 1 ? 1.18 : 1;
        image.data[offset] = (shadow[0] * soot * (1 - bounce) + red * gain) / mix * seam;
        image.data[offset + 1] = (shadow[1] * soot * (1 - bounce) + green * gain) / mix * seam;
        image.data[offset + 2] = (shadow[2] * soot * (1 - bounce) + blue * gain) / mix * seam;
        image.data[offset + 3] = 255 * mix;
      } else if (strength > .04) {
        image.data[offset] = red / strength;
        image.data[offset + 1] = green / strength;
        image.data[offset + 2] = blue / strength;
        image.data[offset + 3] = Math.min(peak, strength * 159);
      } else {
        image.data[offset] = shadow[0];
        image.data[offset + 1] = shadow[1];
        image.data[offset + 2] = shadow[2];
        image.data[offset + 3] = Math.round(63 * (1 - strength / .04));
      }
      if (!night && (north || west)) {
        const contact = Math.max(0, north ? 1 - py*size/10 : 0, west ? .62 - px*size/8 : 0);
        const shade = Math.round(138*contact);
        const light = image.data[offset+3] * (1 - shade/255);
        if (shade) {
          for (let c=0;c<3;c++) image.data[offset+c] = (image.data[offset+c]*light+shadow[c]*shade)/(light+shade);
          image.data[offset+3] = light + shade;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  texture.refresh();
  return texture;
}
