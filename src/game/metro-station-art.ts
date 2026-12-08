import Phaser from 'phaser';
import { stations } from './data/metro-station';
import { inStationRect, stationDoors, stationFloor, stationPoint } from './metro-station';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Room } from './world';
import type { MetroProp } from './metro-pilot-decor';
import { signTexture } from './signs';
import type { GameLanguage } from '../ui/sign-text';

const texture = 'metro-station-props';
export const STATION_TILE_GID = 99; // Follows the 11 × 9 legacy pilot tileset.
const shades = { track: 0, trackbed: 1, lip: 2, crossing: 3, platform: 4, concourse: 5, service: 6 };
const tint = { cyan: 0x55e4f6, pink: 0xff6fa9, amber: 0xffc475 };

export function stationSurface(room: Room, x: number, y: number, crossing: boolean, tile: Tile, displayed: number) {
  if (solid(tile)) return displayed;
  const dx = x - room.x, dy = y - room.y;
  const material = stationFloor(room.station!, dx, dy, crossing);
  const pattern = (Math.imul(x, 0x119de1f3) ^ Math.imul(y, 0x3f57) ^ (x * y * 31)) >>> 5 & 7;
  return STATION_TILE_GID + 8 * shades[material] + pattern;
}

export function stationDecor(scene: Phaser.Scene, metro: Metro, room: Room, language: GameLanguage) {
  const plan = stations[room.station!];
  const items: MetroProp[] = [];
  const lights: { sprite: Phaser.GameObjects.Image; alpha: number }[] = [];
  const rx = Math.floor(room.width / 2), ry = Math.floor(room.height / 2);
  const [north, east, south, west] = stationDoors(metro, room);
  const origin = center(room);
  const at = (x: number, y: number) => metro.tiles[room.y + y]?.[room.x + x] ?? Tile.Void;
  const art = (frame: string, x: number, y: number, depth: number, atlas = texture) => {
    const sprite = scene.add.image(x, y, atlas, frame).setScale(.5).setDepth(depth).setVisible(false);
    items.push(sprite);
    return sprite;
  };
  const cellArt = (frame: string, x: number, y: number, depth: number) =>
    art(frame, origin.x + x * TILE, origin.y + y * TILE, depth);
  const shadow = (x: number, y: number, width: number) =>
    art('shadow', x, y, 1.05).setOrigin(.5, 0).setDisplaySize(width, 10);

  for (let x = -rx; x <= rx; x++) {
    if (at(x, -ry - 1) === Tile.Wall && solid(at(x, -ry - 2))) {
      const wall = x % 5 === 0 ? 'pylon' : x < 0 ? 'pipes' : 'front';
      cellArt('wall-' + wall, x, -ry - .5, 1).setOrigin(.5, 1);
    }
    if (at(x, ry + 1) === Tile.Wall) {
      cellArt('side', x, ry + 1, 2).setAngle(90);
    }
    if (at(x, ry) === Tile.Wall) cellArt('partition', x, ry + .5, 3).setOrigin(.5, 1);
  }
  for (const x of [-rx - 1, rx + 1]) {
    const face = x < 0 ? 'east' : 'west';
    for (let y = -ry; y <= ry; y++) {
      if (at(x, y) === Tile.Wall) cellArt('side', x, y, 2).setFlipX(face === 'west');
    }
  }

  for (const [present, x, y, side] of [
    [north, 0, -ry, false], [east, rx, 0, true], [south, 0, ry, false], [west, -rx, 0, true]
  ] as const) {
    if (!present) continue;
    for (let i = -1; i <= 1; i++) {
      cellArt('platform-ramp', x + (side ? 0 : i), y + (side ? i : 0), 1.07).setAngle(side ? 90 : 0);
    }
    for (const offset of [-2, 2]) {
      const px = x + (side ? Math.sign(x) : offset);
      const py = y + (side ? offset : Math.sign(y));
      if (at(px, py) !== Tile.Wall) continue;
      const jamb = cellArt('column', px, py + .45, 4).setOrigin(.5, 1);
      if (side || y > 0) jamb.setDisplaySize(16, 22);
    }
  }
  // Routes between the tracks and the higher passenger platform.
  for (const x of north ? [-1, 0, 1, -8, 8] : [-8, 2, 3, 8]) {
    if (!solid(at(x, -3))) cellArt('platform-ramp', x, -3, 1.05);
  }
  // Mark the approach to the ticket barriers and the open platform crossings.
  for (const [fixture, x, y, w] of plan.fixtures) {
    if (fixture !== 'gates') continue;
    for (const dy of [-1, 1]) for (let dx = x; dx < x + w; dx++) {
      if (!solid(at(dx, y + dy))) cellArt('platform-ramp', dx, y + dy, 1.04).setAlpha(.68);
    }
  }
  if (north) {
    for (const x of [-1, 1]) for (const y of [-2, -1]) {
      if (!solid(at(x, y))) cellArt('grate', x, y, 1.04).setAlpha(.54);
    }
  }
  for (const [frame, point] of plan.traces) {
    const { x, y } = stationPoint(room, point);
    art(frame, x, y, 1).setAlpha(frame === 'wet' ? .86 : 1);
  }

  for (const x of [-rx + 2, rx - 2]) {
    const y = Math.min(ry - 1, 5);
    if (!solid(at(x, y))) cellArt('rubble', x, y, 1).setAlpha(.73);
    if (!solid(at(x, -2))) cellArt('wet', x, -2.35, 1).setFlipX(x > 0).setAlpha(.54);
  }
  if (!solid(at(0, -4))) cellArt('grate', 0, -4, 1).setScale(.36).setTint(0x9ca5af);
  for (const [fixture, x, y, w, h] of plan.fixtures) {
    if (fixture === 'partition') {
      for (let dy = y; dy < y + h; dy++) {
        for (let dx = x; dx < x + w; dx++) {
          cellArt('partition', dx, dy + .5, 4).setOrigin(.5, 1);
        }
      }
      continue;
    }
    const px = origin.x + (x + (w - 1) / 2) * TILE;
    const foot = origin.y + (y + h - .5) * TILE;
    const isTrain = fixture === 'car' || fixture === 'wreck';
    shadow(px, foot - 4, w * TILE + 4);
    const object = art(fixture, px, foot - 1, isTrain ? 3.2 : 5).setOrigin(.5, 1);
    object.setDisplaySize(w * TILE - 1, (isTrain ? 41 : object.height * .5));
    if (fixture === 'ticket' || fixture === 'power') {
      const type = fixture === 'ticket' ? 'sign-ticket' : 'sign-staff';
      const board = signTexture(scene, type, 'metro', tint[fixture === 'ticket' ? 'amber' : 'cyan'], language, 2);
      items.push(scene.add.image(px, foot - 39, board).setDepth(5).setScale(.42).setVisible(false));
    }
  }

  for (const [[dx, dy], color] of plan.light) {
    const x = origin.x + dx * TILE;
    const y = origin.y + (dy - .65) * TILE;
    const alpha = .78;
    art('tube-light', x, y, 5, 'metro-pilot-props').setTint(tint[color]);
    const sprite = scene.add.image(x, y + 20, 'metro-pilot-props', 'splash').setScale(.78)
      .setAlpha(alpha).setTint(tint[color]).setBlendMode(Phaser.BlendModes.ADD).setDepth(3).setVisible(false);
    lights.push({ sprite, alpha });
  }

  const signX = origin.x + (room.station === 'crossing' ? -5.3 : 5.3) * TILE;
  const signY = origin.y - (ry + .55) * TILE;
  const board = scene.add.image(signX, signY, signTexture(scene, 'sign-station', 'metro', tint.cyan, language, 2))
    .setDepth(5).setScale(.5).setVisible(false);
  items.push(board);
  return { items, lights, board };
}
