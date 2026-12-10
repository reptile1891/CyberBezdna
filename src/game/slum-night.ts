import Phaser from 'phaser';
import sheet from '../art/architecture/slum-night.png';
import frames from '../art/architecture/slum-night.json';
import type { MetroProp } from './metro-pilot-decor';
import type { Metro, Room, Point } from './world';
import { center, solid, TILE, Tile } from './world';
import { colorChannels } from './neon-surface';

export const NIGHT_ATLAS = 'slum-night';
export const loadSlumNight = (scene: Phaser.Scene) => scene.load.atlas(NIGHT_ATLAS, sheet, frames);

type Image = Phaser.GameObjects.Image;
export type SlumTheme = 'alley' | 'market' | 'bar-wall';
type Block = { x: number; top: number; foot: number; width: number; name: string };
export type NightLamp = { x: number; y: number; foot: Point; hue: number; reach: number };
const signThemes: Record<SlumTheme, readonly string[]> = {
  alley: ['inn', 'implants', 'repair'],
  market: ['noodles', 'day', 'repair'],
  'bar-wall': ['bar', 'day', 'repair']
};
const glow: Record<string, number> = {
  inn: 0x34e9ee, bar: 0xff2590, noodles: 0xff8528, day: 0x6f69ff,
  repair: 0xffac36, implants: 0x8677ff, clinic: 0x915cff
};
const SPRITES = /^(slum-(tenement|apartments|bar-front|stall)|station-partition|metro-(counter|pallet))$/;

export function slumNight(room: Room) {
  const family = room.architecture?.family;
  if (!room.architecture?.plan || room.kind === 'entry') return;
  if (family === 'alley' || family === 'housing') return 'alley';
  if (family === 'market') return 'market';
  if (family === 'bar') return 'bar-wall';
}

export function buildNight(scene: Phaser.Scene, key: string, world: Metro, room: Room, theme: SlumTheme, items: MetroProp[], board: Image) {
  const origin = center(room);
  const blocks: Block[] = [];
  for (const [x, y, w, h, name] of room.architecture!.plan!.definition.mass) {
    if (name === 'void' || name === 'cover') continue;
    blocks.push({ x: origin.x + (x - .5) * TILE, top: origin.y + (y - .5) * TILE,
      foot: origin.y + (y + h - .5) * TILE, width: w * TILE, name });
  }
  const main = (name: string) => theme === 'bar-wall' ? name === 'slum-bar-front' :
    theme === 'market' ? name === 'slum-stall' || name === 'metro-counter' : name.startsWith('slum-');
  const buildings = blocks.filter(b => main(b.name)).sort((a, b) => b.width - a.width || a.top - b.top);
  const supports = blocks.filter(b => !main(b.name) && b.width >= TILE * 3);
  const receivers = items.filter((item): item is Image => item.type === 'Image' && SPRITES.test(String(item.frame.name)));
  for (const block of buildings) {
    const facade = receivers.find(item => item.frame.name === block.name && item.x >= block.x &&
      item.x < block.x + block.width && Math.abs(item.y - block.foot) < 14);
    if (!facade) continue;
    facade.setPosition(Math.round(block.x + block.width / 2), Math.round(block.foot - 2));
    const width = block.width - (theme === 'market' ? 8 : 5);
    facade.setDisplaySize(width, Math.min(theme === 'market' ? 54 : 86, width * facade.height / facade.width));
  }

  const lamps: NightLamp[] = [];
  const signs = signThemes[theme];
  const placements = [...buildings, ...supports].slice(0, 3);
  for (const [index, block] of placements.entries()) {
    const name = signs[index];
    const sprite = index === 0 ? board : scene.add.image(0, 0, NIGHT_ATLAS, name).setVisible(false);
    const x = block.x + block.width * (name === 'inn' ? .19 : name === 'day' ? .74 : .53);
    const y = name === 'inn' ? block.foot - 34 : block.foot -
      (name === 'bar' ? 53 : name === 'noodles' ? 49 : name === 'day' ? 39 : 38);
    sprite.setTexture(NIGHT_ATLAS, name).setPosition(Math.round(x), Math.round(y)).setScale(
      name === 'bar' ? 1.08 : name === 'inn' ? .88 : Math.min(.95, (block.width - 6) / sprite.width))
      .setDepth(6.3);
    if (index) items.push(sprite);
    lamps.push({ x, y, foot: { x, y: block.foot }, hue: glow[name], reach: index === 0 ? 105 : 82 });
  }
  if (buildings[0]) {
    const b = buildings[0];
    const x = b.x + b.width * .76;
    // The shop window sends a warmer, shorter pool underneath the high signs.
    lamps.push({ x, y: b.foot - 12, foot: { x, y: b.foot }, hue: theme === 'bar-wall' ? 0x6f60ff : 0xffa447, reach: 63 });
  }

  const left = (room.x - (room.width >> 1) - 1) * TILE;
  const top = (room.y - (room.height >> 1)) * TILE - 66;
  const texture = scene.textures.createCanvas(key, room.width * TILE + 32, room.height * TILE + 82)! as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  ctx.translate(-left, -top);
  const atlas = scene.textures.get(NIGHT_ATLAS);
  const draw = (name: string, x: number, y: number, width?: number, height?: number) => {
    const f = atlas.get(name);
    ctx.drawImage(f.source.image as HTMLImageElement, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
      Math.round(x), Math.round(y), width ?? f.cutWidth, height ?? f.cutHeight);
  };
  // Return walls and shopfronts share a footing. Dress the existing boundary
  // one cell at a time so the architecture always breaks at a usable passage.
  const at = (x: number, y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const rx = room.width >> 1, ry = room.height >> 1;
  for (let ty = room.y - ry - 1; ty <= room.y + ry + 1; ty++) {
    for (let tx = room.x - rx - 1; tx <= room.x + rx + 1; tx++) {
      if (at(tx, ty) !== Tile.Wall) continue;
      const x = tx * TILE, y = ty * TILE;
      if (blocks.some(b => x + 8 > b.x && x + 8 < b.x + b.width && y + 8 > b.top && y + 8 < b.foot)) continue;
      if (!solid(at(tx, ty + 1))) {
        const height = solid(at(tx, ty - 1)) ? 28 : 16;
        const face = y + TILE - height;
        draw(theme, x, face, TILE, height);
        ctx.fillStyle = '#78616d';
        ctx.fillRect(x, face + 6, TILE, 1);
        ctx.fillStyle = '#322333';
        ctx.fillRect(x, y + 13, TILE, 2);
        if (height > 16 && (tx + ty) % 3 === 0) draw('vent', x + 2, face + 9, 12, 8);
        if (height > 16 && theme === 'market' && (tx + ty) % 3 !== 0) draw('awning', x, y + 2, TILE, 8);
      } else {
        const exposedWest = !solid(at(tx - 1, ty)), exposedEast = !solid(at(tx + 1, ty));
        if (!exposedWest && !exposedEast) continue;
        ctx.fillStyle = '#44364a';
        ctx.fillRect(x + (exposedEast ? 10 : 0), y, 6, TILE);
        ctx.fillStyle = '#69556a';
        ctx.fillRect(x + (exposedEast ? 11 : 4), y + 1, 1, TILE - 2);
        ctx.fillStyle = '#211829';
        ctx.fillRect(x + (exposedEast ? 9 : 6), y, 1, TILE);
      }
    }
  }
  for (const [index, block] of blocks.entries()) {
    const { x, top: roof, foot, width } = block;
    // Complete the footprint to the original collision edge, including the side returns.
    ctx.fillStyle = '#15121e';
    ctx.fillRect(x, roof + 2, width, foot - roof);
    ctx.fillStyle = '#282335';
    ctx.fillRect(x + 2, roof, width - 4, Math.max(12, foot - roof - 26));
    for (let col = 0; col < width; col += 16) {
      draw(theme, x + col, foot - (main(block.name) ? 41 : 31));
      ctx.fillStyle = col % 32 ? '#303148' : '#38354b';
      ctx.fillRect(x + col + 2, roof + 4, 12, 2);
    }
    ctx.fillStyle = '#100d18';
    ctx.fillRect(x, foot - 5, width, 5);
    ctx.fillStyle = '#6f4a54';
    ctx.fillRect(x + 3, foot - 4, width - 6, 1);
    ctx.fillStyle = '#251b29';
    ctx.fillRect(x + 2, foot - 3, width - 4, 1);
    if (theme === 'market' && main(block.name)) {
      for (let col = 0; col < width - 12; col += 20) draw('awning', x + col + 2, foot - 26);
    }
    if (!main(block.name) || index % 2 === 0) draw('vent', x + 5, roof + 6);
    // Mains conduit, elbows and clips follow the solid frontage.
    const pipe = theme === 'alley' ? '#87684d' : '#75516a';
    ctx.fillStyle = pipe;
    ctx.fillRect(x + 4, roof + 8, 2, foot - roof - 13);
    ctx.fillRect(x + 4, foot - 7, Math.floor(width * .29), 2);
    for (let y = roof + 12; y < foot - 9; y += 12) {
      ctx.fillStyle = '#a09183';
      ctx.fillRect(x + 3, y, 4, 1);
    }
  }
  const rooftops = blocks.filter(b => b.top <= origin.y - TILE * 2).sort((a, b) => a.x - b.x);
  if (theme === 'market' && rooftops.length > 1) {
    const first = rooftops[0], last = rooftops.at(-1)!;
    const roof = Math.min(first.top, last.top) - 13;
    const x = first.x + 5, end = last.x + last.width - 6;
    // Elevated truss: the stall blocks are its supports and the walkable aisle stays open underneath.
    ctx.fillStyle = '#211728';
    ctx.fillRect(x, roof, end - x, 6);
    ctx.fillStyle = '#765364';
    ctx.fillRect(x + 1, roof + 1, end - x - 2, 1);
    ctx.fillStyle = '#462f44';
    ctx.fillRect(x + 1, roof + 4, end - x - 2, 1);
    for (let col = x + 7; col < end - 3; col += 12) {
      ctx.fillStyle = '#18131e';
      ctx.fillRect(col, roof + 2, 7, 2);
      ctx.fillStyle = '#6e4a4b';
      ctx.fillRect(col, roof + 7, 2, 5);
      ctx.fillStyle = '#ba7d70';
      ctx.fillRect(col, roof + 11, 3, 1);
    }
    ctx.fillStyle = '#675063';
    ctx.fillRect(x, roof + 4, 3, first.top - roof);
    ctx.fillRect(end - 3, roof + 4, 3, last.top - roof);
  }
  for (let i = 1; i < rooftops.length; i++) {
    const a = rooftops[i - 1], b = rooftops[i];
    const first = a.x + a.width - 7, last = b.x + 7;
    const start = a.top + 6, end = b.top + 6;
    if (last - first < 8 || last - first > TILE * 9 || Math.abs(start - end) > 24) continue;
    for (let x = first; x < last; x++) {
      const t = (x - first) / (last - first);
      const y = Math.round(start * (1 - t) + end * t + 29 * t * (1 - t));
      ctx.fillStyle = '#100e1a';
      ctx.fillRect(x, y, 1, 3);
      if (x % 8 < 6) {
        ctx.fillStyle = '#665160';
        ctx.fillRect(x, y, 1, 1);
      }
      if (theme === 'market' && (x - first) % 13 === 4) {
        ctx.fillStyle = '#875467';
        ctx.fillRect(x, y + 2, 4, 2);
        ctx.fillRect(x + 1, y + 4, 2, 2);
      }
    }
  }
  ctx.resetTransform();
  washReceiver(ctx, texture.width, texture.height, { x: left, y: top, w: texture.width, h: texture.height }, lamps);
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  texture.refresh();
  items.push(scene.add.image(left, top, key).setOrigin(0).setDepth(2.8).setVisible(false));
  return { lamps, receivers };
}

export function washReceiver(ctx: CanvasRenderingContext2D, width: number, height: number,
  bounds: Point & { w: number; h: number }, lamps: readonly NightLamp[]) {
  const pixels = ctx.getImageData(0, 0, width, height);
  const colors = lamps.map(light => ({ ...light, rgb: colorChannels(light.hue) }));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (!pixels.data[i + 3]) continue;
    const px = bounds.x + x / width * bounds.w, py = bounds.y + y / height * bounds.h;
    let red = 0, green = 0, blue = 0;
    let ambient = .47;
    for (const light of colors) {
      const distance = Math.hypot((px - light.x) * .81, (py - light.y) * 1.28) / (light.reach * .57);
      if (distance >= 1) continue;
      const falloff = Math.floor((1 - distance) * 14) / 14;
      const energy = falloff * falloff;
      ambient += energy * .41;
      red += energy * light.rgb[0];
      green += energy * light.rgb[1];
      blue += energy * light.rgb[2];
    }
    const detail = .20 + (pixels.data[i] + pixels.data[i + 1] + pixels.data[i + 2]) / 880;
    const base = Math.min(.91, ambient);
    pixels.data[i] = Math.min(255, pixels.data[i] * base + red * detail);
    pixels.data[i + 1] = Math.min(255, pixels.data[i + 1] * base + green * detail);
    pixels.data[i + 2] = Math.min(255, pixels.data[i + 2] * base + blue * detail);
  }
  ctx.putImageData(pixels, 0, 0);
}
