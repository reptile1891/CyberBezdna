import Phaser from 'phaser';
import { neonPalettes, neonProfiles } from './data/neon';
import { industryMachineSpecs } from './industry';
import { colonyNodeSpecs } from './colony';
import { networkNodeSpecs } from './network-grid';
import { anomalySpecs } from './anomalies';
import { canSee } from './motion';
import { blueprintSurface } from './room-blueprints';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

export type Spill = Point & { hue: number; reach: number; direction: 1 | -1 };

export const colorChannels = (hue: number) => [hue >> 16 & 255, hue >> 8 & 255, hue & 255] as const;
export const colorHex = (hue: number) => '#' + hue.toString(16).padStart(6, '0');

function dangerBuffers(world: Metro, room: Room) {
  if (room.safe || room.kind !== 'combat' && room.kind !== 'boss') return [];
  const { biome } = world;
  const devices = biome === 'iron' ? industryMachineSpecs(room).filter(([kind]) => kind !== 'belt') :
    biome === 'rot' ? colonyNodeSpecs(room) : biome === 'data' ? networkNodeSpecs(room) :
    biome === 'zero' ? anomalySpecs(room) : [];
  return devices.map(([kind, x, y]) => ({
    x: room.x + x, y: room.y + y,
    rx: biome === 'iron' && kind === 'laser' ? 3.6 : kind === 'growth' || kind === 'spores' ? 2.4 : 1.65,
    ry: biome === 'iron' && kind === 'laser' ? .95 : kind === 'growth' || kind === 'spores' ? 2.4 : 1.65
  }));
}

export function bakeSpill(scene: Phaser.Scene, key: string, world: Metro, room: Room, lamps: readonly Spill[], light: boolean) {
  const left = room.x - (room.width >> 1), top = room.y - (room.height >> 1);
  const size = light ? 2 : 1;
  const width = room.width * TILE / size, height = room.height * TILE / size;
  const texture = scene.textures.createCanvas(key, width, height)! as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  const image = ctx.createImageData(width, height);
  const { biome } = world;
  const palette = neonPalettes[biome], profile = neonProfiles[biome];
  const shadow = colorChannels(palette.shadow);
  const trace = colorChannels(biome === 'zero' ? palette.accent : palette.main);
  const buffers = dangerBuffers(world, room);
  const plan = room.architecture?.plan;
  const sources = lamps.map(lamp => ({ ...lamp, color: colorChannels(lamp.hue) }));
  const at = (x: number, y: number) => world.tiles[y]?.[x] ?? Tile.Void;

  for (let ty = 0; ty < room.height; ty++) for (let tx = 0; tx < room.width; tx++) {
    const wx = left + tx, wy = top + ty;
    const tile = at(wx, wy);
    if (solid(tile)) continue;
    const point = center({ x: wx, y: wy });
    const visible = sources.filter(lamp => Math.hypot(lamp.x - point.x, lamp.y - point.y) < lamp.reach + TILE &&
      canSee(world, lamp, point));
    const material = plan && blueprintSurface(plan, wx - room.x, wy - room.y);
    const wet = material === 'wet' || biome === 'slums' && material === 'apron';
    const metal = tile === Tile.Plate || tile === Tile.TrackX || tile === Tile.TrackY || tile === Tile.Grate;
    const muted = buffers.some(box => Math.abs(wx - box.x) <= box.rx && Math.abs(wy - box.y) <= box.ry);
    const cable = biome === 'data' && tile === Tile.Cable;
    const cableAcross = cable && (at(wx + 1, wy) === Tile.Cable || at(wx - 1, wy) === Tile.Cable);
    const cableDown = cable && (at(wx, wy + 1) === Tile.Cable || at(wx, wy - 1) === Tile.Cable);
    const edges = biome === 'zero' && !muted && (wx + wy) % 4 !== 0 ? [
      at(wx, wy - 1) === Tile.Void, at(wx + 1, wy) === Tile.Void,
      at(wx, wy + 1) === Tile.Void, at(wx - 1, wy) === Tile.Void
    ] : [];
    const unit = TILE / size;
    for (let py = 0; py < unit; py++) for (let px = 0; px < unit; px++) {
      const x = wx * TILE + px * size, y = wy * TILE + py * size;
      const offset = ((ty * unit + py) * width + tx * unit + px) * 4;
      let strength = 0, red = 0, green = 0, blue = 0;
      for (const lamp of visible) {
        const dx = x - lamp.x, dy = (y - lamp.y) * lamp.direction;
        const spread = lamp.reach * (dy < 0 ? .50 : .90);
        const opening = lamp.reach * (dy < 0 ? .74 : .77 + Math.min(.23, dy / 175));
        const distance = Math.hypot(dx / opening, dy / spread);
        if (distance >= 1) continue;
        const dither = ((x >> 1 & 1) * 2 + (y >> 1 & 1)) * .2;
        const falloff = Math.floor((1 - distance) * 15 + dither) / 15;
        let weight = falloff * falloff * profile.gain;
        if (wet && dy > 2) {
          // Broken horizontal streaks narrow and separate down the reflected image.
          const row = y >> 1;
          const width = lamp.reach * (.11 + (row * 13 & 15) / 61);
          const streak = (row * 7 & 15) < (light ? 5 : 6) &&
            Math.abs(dx + (row * 7 % 13 - 6)) < width * (1 - distance * .62);
          const notch = light || ((x >> 2) + row * 3) % 13 > 2;
          if (streak && notch) weight += falloff * (light ? .24 : .50);
        } else if (metal && !light && (py === 1 || tile === Tile.Grate && py % 4 === 2) && (x + (y >> 2)) % 12 < 7) {
          weight += falloff * .20;
        }
        strength += weight;
        red += lamp.color[0] * weight;
        green += lamp.color[1] * weight;
        blue += lamp.color[2] * weight;
      }
      const gap = light ? 1 : 2;
      const conductor = cableAcross && py === gap && px > 0 && px < unit - 1 ||
        cableDown && px === gap && py > 0 && py < unit - 1;
      // Broken edge markers sit inside existing ledges and never cross a playable lane.
      const rim = (edges[0] && py === gap || edges[2] && py === unit - gap - 1) && px >= gap && px < unit - gap ||
        (edges[3] && px === gap || edges[1] && px === unit - gap - 1) && py >= gap && py < unit - gap;
      if (rim || conductor && !muted) {
        const segment = rim ? .60 : .31;
        strength += segment;
        red += trace[0] * segment;
        green += trace[1] * segment;
        blue += trace[2] * segment;
      }
      if (strength > .04) {
        image.data[offset] = red / strength;
        image.data[offset + 1] = green / strength;
        image.data[offset + 2] = blue / strength;
        image.data[offset + 3] = Math.min(muted ? profile.peak * .54 : profile.peak, strength * 159);
      } else {
        image.data[offset] = shadow[0];
        image.data[offset + 1] = shadow[1];
        image.data[offset + 2] = shadow[2];
        image.data[offset + 3] = Math.round(profile.shadow * (1 - strength / .04));
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  texture.refresh();
  return texture;
}
