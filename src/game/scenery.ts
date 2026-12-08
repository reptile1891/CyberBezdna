import Phaser from 'phaser';
import { center, MAP_H, MAP_W, randomFrom, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { Facility } from './facilities';

const TILE_COLUMNS = 11;
const ROOM_SIGNS = [
  'sign-rail', 'sign-power', 'sign-rail', 'sign-power', 'sign-vent', 'sign-rail',
  'sign-arrow', 'sign-power', 'sign-arrow', 'sign-vent', 'sign-vent', 'sign-arrow'
];
const ROOM_FIXTURES = [
  'bench', 'duct', 'cabinet', 'duct', 'duct', 'bench',
  'cabinet', 'duct', 'bench', 'cabinet', 'duct', 'cabinet'
];
const ROOM_MATERIAL = [0, 1, 0, 1, 1, 4, 4, 2, 3, 0, 1, 3];

function tileVariant(seed: number, x: number, y: number) {
  const hash = Math.imul(x + 33, 73856093) ^ Math.imul(y + 17, 19349663) ^ seed;
  return Math.imul(hash ^ (hash >>> 16), 0x7feb352d) >>> 30;
}

function displayTile(metro: Metro, tile: Tile, x: number, y: number) {
  if (tile === Tile.Void) return -1;
  const variant = tileVariant(metro.seed, x, y);
  const at = (dx: number, dy: number) => metro.tiles[y + dy]?.[x + dx] ?? Tile.Void;
  const walkable = (value: Tile) => value !== Tile.Void && value !== Tile.Wall && value !== Tile.Block;
  if (tile === Tile.Wall) {
    if (walkable(at(0, 1))) return tile + (variant === 3 ? 3 : 0) * TILE_COLUMNS;
    return tile + (walkable(at(0, -1)) ? 1 : 2) * TILE_COLUMNS;
  }
  if (tile === Tile.Door) return tile + (at(1, 0) === Tile.Door || at(-1, 0) === Tile.Door ? 0 : 1) * TILE_COLUMNS;
  if (tile === Tile.TrackX && at(1, 0) !== tile && at(-1, 0) !== tile) return Tile.Grate + variant * TILE_COLUMNS;
  if ((tile === Tile.TrackY || tile === Tile.Cable) && at(0, 1) !== tile && at(0, -1) !== tile) {
    return Tile.Grate + variant * TILE_COLUMNS;
  }
  return tile + variant * TILE_COLUMNS;
}

export class Scenery {
  private readonly layer: Phaser.Tilemaps.TilemapLayer;
  private readonly decor = new Map<number, Phaser.GameObjects.Image[]>();
  private readonly lights = new Map<number, Phaser.GameObjects.Image[]>();
  private lastX = -1;
  private lastY = -1;
  private lightMode = false;

  constructor(scene: Phaser.Scene, private readonly metro: Metro, facilities: readonly Facility[]) {
    const data = metro.tiles.map((row, y) => row.map((tile, x) => displayTile(metro, tile, x, y)));
    for (const room of metro.rooms) {
      const rx = Math.floor(room.width / 2);
      const ry = Math.floor(room.height / 2);
      const material = room.kind === 'boss' || room.kind === 'secret' ? 2 : room.safe ? 1 : ROOM_MATERIAL[room.style];
      for (let y = room.y - ry; y <= room.y + ry; y++) {
        for (let x = room.x - rx; x <= room.x + rx; x++) {
          if (metro.tiles[y][x] === Tile.Panel) {
            data[y][x] = 4 * TILE_COLUMNS + 4 * material + tileVariant(metro.seed, x, y);
          }
        }
      }
    }
    const map = scene.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const set = map.addTilesetImage('metro-tiles', 'metro-tiles', TILE, TILE, 0, 0, 0)!;
    this.layer = map.createLayer(0, set, 0, 0)!.setDepth(0);
    this.layer.forEachTile(tile => { tile.alpha = 0.18; });
    const random = randomFrom(metro.seed ^ 18);
    for (const room of metro.rooms) {
      const roomColor = room.safe ? 0x85e9be : room.kind === 'boss' ? 0xff238c : room.kind === 'secret' ? 0x9655ff :
        [0x00e5ff, 0xff238c, 0x9655ff, 0x518dff, 0xffb629][room.style % 5];
      const origin = center(room);
      const halfWidth = Math.floor(room.width / 2);
      const halfHeight = Math.floor(room.height / 2);
      const businesses = facilities.filter(site => site.roomId === room.id);
      const sign = room.kind === 'entry' ? 'sign-entry' : room.kind === 'boss' ? 'sign-warden' :
        room.kind === 'secret' ? 'sign-archive' : businesses.length > 1 ? 'sign-safe' :
        businesses[0]?.kind === 'merchant' ? 'sign-trade' : businesses[0]?.kind === 'clinic' ? 'sign-clinic' : ROOM_SIGNS[room.style];
      const place = (frame: string, dx: number, dy: number, depth = 1) =>
        scene.add.image(origin.x + dx, origin.y + dy, 'props', frame).setDepth(depth).setVisible(false);
      const items = [place(sign, -Math.min(72, halfWidth * 11), -(halfHeight + 0.75) * TILE, 2)];
      const lights: Phaser.GameObjects.Image[] = [];
      for (const side of [-1, 1]) {
        const dx = side * (halfWidth - 1) * TILE;
        const dy = -(halfHeight + 0.9) * TILE;
        items.push(place('fixture', dx, dy, 2).setTint(roomColor));
        lights.push(scene.add.image(origin.x + dx, origin.y + dy + 8, 'effects', 'light')
          .setScale(1.35).setTint(roomColor).setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setVisible(false));
        items.push(place(ROOM_FIXTURES[room.style], side * (halfWidth - 1.15) * TILE, (halfHeight - 0.12) * TILE)
          .setAlpha(0.82).setFlipX(side > 0));
      }
      for (let i = 0; i < 9; i++) {
        const dx = Math.round((random() - 0.5) * (room.width - 3));
        const dy = Math.round((random() - 0.5) * (room.height - 2));
        if (metro.tiles[room.y + dy][room.x + dx] !== Tile.Panel) continue;
        items.push(place('debris-' + (i % 5), dx * TILE, dy * TILE)
          .setFlipX(i % 2 === 0));
      }
      for (let y = -halfHeight; y <= halfHeight; y++) {
        for (let x = -halfWidth; x <= halfWidth; x++) {
          if (metro.tiles[room.y + y][room.x + x] !== Tile.Block) continue;
          items.push(place('duct', x * TILE, y * TILE).setScale(0.52).setAlpha(0.95));
        }
      }
      this.decor.set(room.id, items);
      this.lights.set(room.id, lights);
    }
  }

  private revealTile(x: number, y: number) {
    const tile = this.layer.getTileAt(x, y);
    if (tile) tile.alpha = 1;
  }

  update(player: Point) {
    const x = Math.floor(player.x / TILE);
    const y = Math.floor(player.y / TILE);
    if (this.lastX === x && this.lastY === y) return false;
    this.lastX = x;
    this.lastY = y;
    for (let row = y - 3; row <= y + 3; row++) {
      for (let col = x - 3; col <= x + 3; col++) this.revealTile(col, row);
    }
    return true;
  }

  reveal(room: Room) {
    const rx = Math.floor(room.width / 2) + 1;
    const ry = Math.floor(room.height / 2) + 1;
    for (let y = room.y - ry; y <= room.y + ry; y++) {
      for (let x = room.x - rx; x <= room.x + rx; x++) this.revealTile(x, y);
    }
    for (const item of this.decor.get(room.id) ?? []) item.setVisible(true);
    for (const light of this.lights.get(room.id) ?? []) light.setVisible(!this.lightMode);
  }

  revealedTiles() {
    const known: number[] = [];
    this.layer.forEachTile(tile => {
      if (tile.alpha === 1 && tile.index >= 0) known.push(tile.y * MAP_W + tile.x);
    });
    return known;
  }

  restoreTiles(known: number[]) {
    for (const index of known) this.revealTile(index % MAP_W, Math.floor(index / MAP_W));
  }

  quality(light: boolean) {
    if (light === this.lightMode) return;
    this.lightMode = light;
    for (const room of this.metro.rooms) {
      for (const item of this.lights.get(room.id) ?? []) item.setVisible(!light && room.discovered);
    }
  }

  openGate() {
    for (const { x, y } of this.metro.gate) {
      this.metro.tiles[y][x] = Tile.Panel;
      this.layer.putTileAt(displayTile(this.metro, Tile.Panel, x, y), x, y);
      this.revealTile(x, y);
    }
  }

  static width = MAP_W * TILE;
  static height = MAP_H * TILE;
}
