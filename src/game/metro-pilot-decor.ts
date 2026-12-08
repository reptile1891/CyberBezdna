import Phaser from 'phaser';
import { center, solid, TILE, Tile } from './world';
import type { Facility } from './facilities';
import type { Metro, Room } from './world';

const columns = 11;
const cyan = 0x4fe9fa;
const pink = 0xff548c;
const amber = 0xffc579;
const props = 'metro-pilot-props';
const architecture = 'metro-pilot-architecture';

export type MetroProp = Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite;

function layout(room: Room, eventTrain: boolean) {
  if (room.kind === 'boss') return 'warden';
  if (room.safe || room.kind === 'entry') return 'safe';
  if (eventTrain || room.style === 2) return 'depot';
  if ([0, 5, 8].includes(room.style)) return 'platform';
  return 'service';
}

function bounds(room: Room) {
  const rx = Math.floor(room.width / 2);
  const ry = Math.floor(room.height / 2);
  return { left: room.x - rx, right: room.x + rx, top: room.y - ry, bottom: room.y + ry };
}

const tileAt = (metro: Metro, x: number, y: number) => metro.tiles[y]?.[x] ?? Tile.Void;

function spans(first: number, last: number, available: (tile: number) => boolean) {
  const runs: { first: number; last: number; size: number }[] = [];
  let start = first;
  for (let tile = first; tile <= last + 1; tile++) {
    if (tile <= last && available(tile)) continue;
    if (tile > start) runs.push({ first: start, last: tile - 1, size: tile - start });
    start = tile + 1;
  }
  return runs;
}

export function metroPilotTrainBay(metro: Metro, room: Room) {
  const { left, right, top } = bounds(room);
  const run = spans(left, right, x => tileAt(metro, x, top - 1) === Tile.Wall &&
    [2, 3].every(dy => solid(tileAt(metro, x, top - dy))))
    .sort((a, b) => b.size - a.size)[0];
  if (!run || run.size < 5) return;
  const scale = Math.min(.5, (run.size * TILE - 6) / 260);
  return { ...run, x: (run.first + run.last + 1) * TILE / 2, y: top * TILE - 18, scale };
}

export function metroPilotSurface(tile: Tile, displayed: number, x: number, y: number, room: Room, variant: number, eventTrain: boolean) {
  if (solid(tile)) return displayed;
  const type = layout(room, eventTrain);
  const dx = x - room.x, dy = y - room.y;
  const half = Math.floor(room.width / 2);
  const rail = 2 - Math.floor(room.height / 2);
  const lane = Math.abs(dx) <= half - 2;
  if ((type === 'depot' || type === 'platform') && dy === rail && lane) {
    return Tile.TrackX + Number((x & 3) === 0) * columns;
  }
  if (type === 'depot' && dy === -rail && lane) return Tile.Grate + 2 * columns;
  if (type === 'service' && Math.abs(dx) > 2 && (dy === rail || dy === -rail)) {
    return Tile.Grate + ((x & 1) + 2) * columns;
  }
  if (type === 'warden' && Math.abs(dx) === 5 && Math.abs(dy) < 6) return Tile.Cable + 2 * columns;
  // Broad material changes mark functions without introducing fake walkability boundaries.
  const material = type === 'depot' ? (dy <= rail ? 4 : 0) :
    type === 'platform' ? (dy <= rail ? 0 : 1) : type === 'safe' ? (Math.abs(dx) <= 2 ? 1 : 3) :
    type === 'service' ? (Math.abs(dx) <= 2 ? 3 : 5) : Math.abs(dx) > 5 ? 3 : 2;
  return 4 * columns + 8 * material + ((x & 1) + 2 * (y & 1)) + 4 * Number(variant === 3);
}

export function metroPilotRoom(scene: Phaser.Scene, metro: Metro, room: Room, eventTrain: boolean, facilities: readonly Facility[]) {
  const type = layout(room, eventTrain);
  const { left, right, top, bottom } = bounds(room);
  const pos = center(room);
  const facing = (metro.seed + room.id + room.style) & 1;
  const items: MetroProp[] = [];
  const lights: { sprite: Phaser.GameObjects.Image; alpha: number }[] = [];
  const place = (frame: string, x: number, y: number, depth: number, texture = architecture) => {
    const sprite = scene.add.image(x, y, texture, frame).setScale(.5).setDepth(depth).setVisible(false);
    items.push(sprite);
    return sprite;
  };
  const strip = (frame: string, x: number, y: number, width: number, height: number, depth: number) => {
    const sprite = scene.add.tileSprite(x, y, width * 2, height * 2, architecture, frame)
      .setOrigin(0, 0).setScale(.5).setDepth(depth).setVisible(false);
    items.push(sprite);
  };
  const lamp = (x: number, y: number, color: number) => {
    place('tube-light', x, y, 3, props).setTint(color);
    const alpha = .62;
    const sprite = scene.add.image(x, y + 22, props, 'splash').setScale(.5).setAlpha(alpha).setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setVisible(false);
    lights.push({ sprite, alpha });
  };
  const north = spans(left, right, x => tileAt(metro, x, top - 1) === Tile.Wall &&
    solid(tileAt(metro, x, top - 2)));
  const wallY = top * TILE;
  const bay = (type === 'depot' || type === 'platform') ? metroPilotTrainBay(metro, room) : undefined;

  for (const run of north) {
    const x = run.first * TILE;
    const width = run.size * TILE;
    strip(type === 'service' ? 'wall-north-1' : 'wall-north-0', x, wallY - 27, width, 27, 1);
    strip('procedural-shadow', x, wallY, width, 6, 1);
    for (let col = run.first; col <= run.last; col += 4) {
      place('wall-north-' + (col === run.first ? '3' : '2'), (col + .5) * TILE, wallY, 1.1).setOrigin(.5, 1);
    }
    if (bay && run.first === bay.first && !eventTrain) {
      strip('track-siding', x, bay.y + 8, width, 10.5, 1.2);
      place('railcar', bay.x, bay.y, 1.5, props).setScale(bay.scale);
    } else if (bay && run.first === bay.first) {
      strip('track-siding', x, bay.y + 8, width, 10.5, 1.2);
    }
    if (run.size < 4) continue;
    const mid = x + width / 2;
    const parked = bay && run.first === bay.first;
    if (!parked) {
      const fixture = type === 'warden' ? 'panopticon' : type === 'service' ? 'relay-bank' :
        type === 'safe' ? 'monitor-bank' : 'bench-housing';
      const position = mid + (facing ? -14 : 14);
      // Equipment mounts to the facade and fits within the solid band.
      const unit = place(fixture, position, wallY - 1, 2.8, type === 'safe' ? architecture : props).setOrigin(.5, 1);
      unit.setScale(Math.min(.5, 29 / unit.height, (width - 10) / unit.width));
    }
    const tone = type === 'service' ? amber : type === 'warden' ? pink : cyan;
    lamp(parked ? x + 17 : mid - (facing ? -22 : 22), wallY - (parked ? 28 : 15), tone);
    if (run.size >= 9) lamp(x + width - 18, wallY - 12, type === 'safe' ? amber : pink);
  }

  for (const x of [left - 1, right + 1]) {
    const inner = x < room.x ? x + 1 : x - 1;
    for (const run of spans(top, bottom, y => tileAt(metro, x, y) === Tile.Wall &&
        !solid(tileAt(metro, inner, y)))) {
      strip('wall-flank', x * TILE, run.first * TILE, TILE, run.size * TILE, 1);
    }
  }
  for (const run of spans(left, right, x => tileAt(metro, x, bottom + 1) === Tile.Wall)) {
    strip('wall-toe', run.first * TILE, (bottom + 1) * TILE, run.size * TILE, TILE, 1);
  }

  // Real connections get jambs on the blocking tiles and a flat stripe in the passage.
  for (const neighbor of metro.rooms.filter(candidate => room.neighbors.includes(candidate.id))) {
    const alongX = neighbor.y === room.y;
    const far = alongX ? neighbor.x > room.x : neighbor.y > room.y;
    const edge = alongX ? (far ? right + 1 : left - 1) : (far ? bottom + 1 : top - 1);
    const axis = alongX ? room.y : room.x;
    for (const side of [-2, 2]) {
      const point = alongX ? { x: edge, y: axis + side } : { x: axis + side, y: edge };
      if (tileAt(metro, point.x, point.y) !== Tile.Wall) continue;
      const at = center(point);
      const sprite = place('seal-post', at.x, at.y, 3);
      if (alongX || far) sprite.setDisplaySize(16, 16);
      else sprite.setOrigin(.5, .7);
    }
    for (let step = -1; step <= 1; step++) {
      const point = alongX ? { x: edge, y: axis + step } : { x: axis + step, y: edge };
      if (solid(tileAt(metro, point.x, point.y))) continue;
      const at = center(point);
      place('platform-lip', at.x, at.y, 1).setRotation(alongX ? Math.PI / 2 : 0);
    }
  }

  // Skins are based on the original physical cover. Floor accents are always walkable.
  const rail = top + 2;
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (tileAt(metro, x, y) !== Tile.Block) continue;
      const at = center({ x, y });
      const skin = type === 'service' ? 'junction' : type === 'safe' ? 'desk' : type === 'platform' ? 'seat' : 'battery';
      place(skin, at.x, at.y + 8, 4).setOrigin(.5, 1);
    }
  }
  if (type === 'depot' || type === 'platform') {
    // The accessible platform and the staff strip occupy different elevations visually.
    for (const y of [rail + 2, bottom - 1]) {
      for (const run of spans(left + 1, right - 1, x => !solid(tileAt(metro, x, y)))) {
        strip(y === bottom - 1 ? 'marked-deck' : 'safety-landing',
          run.first * TILE, y * TILE, run.size * TILE, TILE, 1);
      }
    }
    for (const run of spans(left + 2, right - 2, x => !solid(tileAt(metro, x, rail + 1)))) {
      strip('platform-lip', run.first * TILE, (rail + 1) * TILE - 3, run.size * TILE, TILE, 1);
    }
    for (const x of [left + 2, right - 2]) {
      if (!solid(tileAt(metro, x, rail))) {
        const at = center({ x, y: rail });
        place('rail-stop', at.x, at.y, 1);
      }
    }
  }
  if (type === 'service' || type === 'safe' || type === 'warden') {
    const y = top + 2;
    for (const run of spans(left + 1, right - 1, x => Math.abs(x - room.x) > 2 && !solid(tileAt(metro, x, y)))) {
      strip('conduit', run.first * TILE, y * TILE, run.size * TILE, TILE, 1.1);
    }
  }
  if (type === 'service' || type === 'safe') {
    const row = bottom - 1;
    for (const run of spans(left + 1, right - 1, x => !solid(tileAt(metro, x, row)))) {
      strip('marked-deck', run.first * TILE, row * TILE, run.size * TILE, TILE, 1);
    }
  }
  for (const facility of facilities) {
    const offset = facility.kind === 'merchant' ? -3 : 3;
    const floor = center({ x: room.x + offset, y: room.y });
    // The fixture is the existing interactive NPC, with a work mat beneath it.
    place('fitted-mat', floor.x, floor.y + 3, 1.1).setTint(facility.kind === 'clinic' ? 0xf0c4eb : 0xf0dbc4);
  }
  if (type === 'warden') {
    place('warden-pad', pos.x, pos.y, 1, props).setScale(.73);
    const bank = north.filter(run => run.size >= 8).sort((a, b) => b.size - a.size)[0];
    if (bank) place('blast-doors', (bank.first + bank.last + 1) * TILE / 2, wallY - 1, 2.9, props)
      .setOrigin(.5, 1).setScale(.32);
  }

  const sign = north.filter(run => run.size >= 5).sort((a, b) => b.size - a.size).find(run => run.first !== bay?.first)
    ?? north.find(run => run.size >= 4);
  return { items, lights, depot: type === 'depot' && room.style === 2, signX: sign ? (sign.first + sign.last + 1) * TILE / 2 - pos.x : 0,
    signY: wallY - pos.y - (sign?.first === bay?.first ? 38 : 28) };
}
