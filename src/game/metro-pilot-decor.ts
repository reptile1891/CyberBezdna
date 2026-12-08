import Phaser from 'phaser';
import { center, TILE, Tile } from './world';
import type { Room } from './world';

const columns = 11;
const cyan = 0x4fe9fa;
const pink = 0xff548c;
const amber = 0xffc579;

function layout(room: Room, eventTrain: boolean) {
  if (room.kind === 'boss') return 'warden';
  if (eventTrain) return 'depot';
  if (room.safe || room.kind === 'entry') return 'station';
  return room.style === 0 || room.style === 2 || room.style === 5 || room.style === 8 ? 'depot' : 'service';
}

export const metroPilotTrackOffset = (room: Room) => (Math.floor(room.height / 2) - 3) * TILE;

export function metroPilotSurface(tile: Tile, displayed: number, x: number, y: number, room: Room, variant: number, eventTrain: boolean) {
  if (tile === Tile.Void || tile === Tile.Wall || tile === Tile.Block || tile === Tile.Door) return displayed;
  const type = layout(room, eventTrain);
  const dx = x - room.x, dy = y - room.y;
  const lip = Math.floor(room.height / 2) - 3;
  const length = Math.floor(room.width / 2) - 1;
  if (type === 'depot' && (dy === -lip || dy === lip) && Math.abs(dx) <= length) {
    return Tile.TrackX + Number((x & 3) === 0) * columns;
  }
  if (type === 'depot' && (dy === 1 - lip || dy === lip - 1) && Math.abs(dx) <= length) {
    return Tile.Stripe + columns;
  }
  if (type === 'service' && (dy === -lip || dy === lip) && Math.abs(dx) <= length) {
    return Tile.Grate + ((x & 1) + 2) * columns;
  }
  if (type === 'warden' && Math.abs(dx) === 5 && Math.abs(dy) < 6) return Tile.Cable + 2 * columns;
  // Large slabs use 2×2 tiles. Most of the panels have no visible cross-seam.
  const material = type === 'depot' ? (Math.abs(dy) > lip ? 4 : 0) :
    type === 'station' ? 1 : type === 'service' ? (Math.abs(dy) > lip ? 5 : 3) : 2;
  return 4 * columns + 8 * material + ((x & 1) + 2 * (y & 1)) + 4 * Number(variant === 3);
}

export function metroPilotRoom(scene: Phaser.Scene, room: Room, eventTrain: boolean) {
  const pos = center(room);
  const rx = Math.floor(room.width / 2) * TILE;
  const ry = Math.floor(room.height / 2) * TILE;
  const texture = 'metro-pilot-props';
  const items: Phaser.GameObjects.Image[] = [];
  const lights: { sprite: Phaser.GameObjects.Image; alpha: number }[] = [];
  const place = (frame: string, dx: number, dy: number, depth = 1) => {
    const sprite = scene.add.image(pos.x + dx, pos.y + dy, texture, frame).setScale(.5).setDepth(depth).setVisible(false);
    items.push(sprite);
    return sprite;
  };
  const lamp = (dx: number, dy: number, color: number) => {
    place('tube-light', dx, dy, 3).setTint(color);
    const alpha = .62;
    const sprite = scene.add.image(pos.x + dx, pos.y + dy + 17, texture, 'splash')
      .setScale(.5).setAlpha(alpha).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setVisible(false);
    lights.push({ sprite, alpha });
  };

  const type = layout(room, eventTrain);
  if (type === 'depot') {
    place('depot-fascia', -rx + 51, -ry - 15);
    place('depot-fascia', rx - 51, -ry - 15);
    if (!eventTrain) place('railcar', rx - 89, -metroPilotTrackOffset(room) - 4, 3);
    place('panopticon', -rx + 23, -29, 3).setScale(.36);
    place('bench-housing', -rx + 30, ry - 2, 3);
    place('service-cabinet', rx - 24, ry + 2, 3);
    place('raised-deck', -rx + 35, ry - 7);
    place('wet-floor', -rx + 56, -ry + 40);
    place('wet-floor', rx - 59, ry - 25).setFlipX(true);
    lamp(-rx + 39, -ry - 3, cyan);
    lamp(rx - 37, -ry - 4, pink);
  } else if (type === 'service') {
    place('pipe-manifold', -rx + 51, -ry - 9);
    place('pipe-manifold', rx - 51, -ry - 9).setFlipX(true);
    place('transformer', -rx + 29, -ry + 4, 3);
    place('service-cabinet', rx - 24, -ry + 2, 3);
    place('raised-deck', -rx + 32, ry - 8);
    place('relay-bank', -rx + 30, ry - 7, 3);
    place('crates', -rx + 28, ry - 30, 3).setScale(.40);
    place('hose-reel', rx - 31, ry - 1, 3);
    lamp(-rx + 27, -ry - 8, cyan);
    lamp(rx - 32, -ry - 8, amber);
  } else if (type === 'warden') {
    place('warden-pad', 0, 0);
    place('blast-doors', 0, -ry + 17, 3);
    place('panopticon', -rx + 35, -ry - 9, 3);
    place('panopticon', rx - 35, -ry - 9, 3).setFlipX(true);
    place('pillar', -rx + 5, -31, 3);
    place('pillar', rx - 5, -31, 3).setFlipX(true);
    place('service-cabinet', -rx + 21, ry - 4, 3);
    place('service-cabinet', rx - 21, ry - 4, 3).setFlipX(true);
    lamp(-rx + 34, -ry + 9, pink);
    lamp(rx - 34, -ry + 9, cyan);
    lamp(-rx + 18, ry + 6, pink);
  } else {
    place('depot-fascia', -rx + 48, -ry - 14);
    place('depot-fascia', rx - 48, -ry - 14);
    place('bench-housing', -rx + 29, -ry + 5, 3);
    place('service-cabinet', rx - 24, -ry + 2, 3);
    place('raised-deck', rx - 38, ry - 7);
    place('crates', rx - 26, ry - 6, 3);
    place('wet-floor', -rx + 36, ry - 24);
    lamp(-rx + 31, -ry - 4, cyan);
    lamp(rx - 31, -ry - 4, pink);
  }

  return { items, lights, signX: type === 'warden' ? -rx + 46 : -rx + 61, signY: -ry - 24 };
}
