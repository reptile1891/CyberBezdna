import Phaser from 'phaser';
import { center, MAP_H, MAP_W, randomFrom, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';

export class Scenery {
  private readonly layer: Phaser.Tilemaps.TilemapLayer;
  private readonly lights: Phaser.GameObjects.Image[] = [];
  private readonly decoration: Array<Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text> = [];
  private lastX = -1;
  private lastY = -1;
  private lightMode = false;

  constructor(scene: Phaser.Scene, private readonly metro: Metro) {
    const map = scene.make.tilemap({ data: metro.tiles, tileWidth: TILE, tileHeight: TILE });
    const set = map.addTilesetImage('metro-tiles', 'metro-tiles', TILE, TILE, 0, 0, 0)!;
    this.layer = map.createLayer(0, set, 0, 0)!.setDepth(0);
    this.layer.forEachTile(tile => { tile.alpha = 0.19; });
    const random = randomFrom(metro.seed ^ 18);
    const marks = scene.add.graphics().setDepth(2);
    for (const room of metro.rooms) {
      const roomColor = room.safe ? 0x81d0a8 : room.kind === 'boss' ? 0xff238c : room.kind === 'secret' ? 0x9655ff :
        [0x00e5ff, 0xff238c, 0x9655ff, 0x2c97c8, 0xffb629][room.style % 5];
      const origin = center(room);
      const offsets = [-Math.floor(room.width / 2) + 1, Math.floor(room.width / 2) - 1];
      for (const offset of offsets) {
        const x = origin.x + offset * TILE;
        const y = origin.y - Math.floor(room.height / 2) * TILE - 7;
        this.lights.push(scene.add.image(x, y + 8, 'light').setScale(1.72).setTint(roomColor)
          .setBlendMode(Phaser.BlendModes.ADD).setDepth(3).setVisible(false).setData('sector', room.id));
        const lamp = scene.add.rectangle(x, y, 13, 2, roomColor, 0.8).setDepth(4).setVisible(false)
          .setData('sector', room.id);
        this.decoration.push(lamp);
      }
      const floorCode = scene.add.text(origin.x - room.width * 4.7, origin.y + (room.height / 2 - 1.6) * TILE,
        room.safe ? room.name.toUpperCase() : room.kind === 'entry' ? 'ПЛАТФОРМА  /  ВХОД' :
          room.kind === 'boss' ? 'ОХРАНА  /  WARDEN' : 'ERB — ' + String(room.id + 1).padStart(2, '0'), {
          fontFamily: 'monospace', fontSize: '7px', color: '#667389', resolution: 1
        }).setDepth(3).setVisible(false).setData('sector', room.id);
      this.decoration.push(floorCode);
      for (let i = 0; i < 13; i++) {
        const x = origin.x + Math.floor((random() - 0.5) * (room.width - 2) * TILE);
        const y = origin.y + Math.floor((random() - 0.5) * (room.height - 2) * TILE);
        const length = 2 + Math.floor(random() * 5);
        marks.fillStyle(random() > 0.72 ? 0x51314a : 0x101421, 0.53)
          .fillRect(x, y, length, 1).fillRect(x + 2, y + 1, length - 1, 1);
      }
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
    for (const item of this.decoration) {
      if (item.getData('sector') === room.id) item.setVisible(true);
    }
    for (const light of this.lights) {
      if (light.getData('sector') === room.id) light.setVisible(!this.lightMode);
    }
  }

  revealedTiles() {
    const known: number[] = [];
    this.layer.forEachTile(tile => {
      if (tile.alpha === 1 && tile.index !== Tile.Void) known.push(tile.y * MAP_W + tile.x);
    });
    return known;
  }

  restoreTiles(known: number[]) {
    for (const index of known) this.revealTile(index % MAP_W, Math.floor(index / MAP_W));
  }

  quality(light: boolean) {
    if (light === this.lightMode) return;
    this.lightMode = light;
    for (const item of this.lights) {
      item.setVisible(!light && !!this.metro.rooms.find(room => room.id === item.getData('sector'))?.discovered);
    }
  }

  openGate() {
    for (const { x, y } of this.metro.gate) {
      this.metro.tiles[y][x] = Tile.Panel;
      this.layer.putTileAt(Tile.Panel, x, y);
      this.revealTile(x, y);
    }
  }

  static width = MAP_W * TILE;
  static height = MAP_H * TILE;
}
