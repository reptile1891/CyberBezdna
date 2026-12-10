import Phaser from 'phaser';
import sheet from '../art/architecture/slum-night.png';
import frames from '../art/architecture/slum-night.json';
import type { MetroProp } from './metro-pilot-decor';
import type { Metro, Room, Point } from './world';
import { TILE } from './world';
import { colorChannels } from './neon-surface';
import { loadSlumStreet, paintAnnexes, paintFrontages, paintStreet, rooftopsOf, streetPlan } from './slum-frontage';
import type { SlumTheme } from './slum-frontage';

export const NIGHT_ATLAS = 'slum-night';
export function loadSlumNight(scene: Phaser.Scene) {
  scene.load.atlas(NIGHT_ATLAS, sheet, frames);
  loadSlumStreet(scene);
}

export type { SlumTheme } from './slum-frontage';
type Image = Phaser.GameObjects.Image;
type NightLamp = { x: number; y: number; foot: Point; hue: number; reach: number };
const signColors: Record<string, number> = {
  soup: 0xff8447, 'service-board': 0x52e0d0, inn: 0x34e9ee, bar: 0xff2590, noodles: 0xff8528, repair: 0xffac36, implants: 0x8677ff
};
const replaced = /^(slum-(tenement|apartments|bar-front|stall)|station-partition|metro-(counter|pallet))$/;

export function slumNight(room: Room) {
  const family = room.architecture?.family;
  if (!room.architecture?.plan || room.kind === 'entry') return;
  if (family === 'alley' || family === 'housing') return 'alley';
  if (family === 'market' || room.architecture.blueprint === 'slum-market-office') return 'market';
  if (family === 'bar') return 'bar-wall';
}

export function buildNight(scene: Phaser.Scene, key: string, world: Metro, room: Room, theme: SlumTheme, items: MetroProp[], board: Image) {
  const layout = streetPlan(world, room, theme);
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.type !== 'Image' || !replaced.test(String(item.frame.name))) continue;
    item.destroy();
    items.splice(i, 1);
  }

  const lamps: NightLamp[] = [];
  const shops = layout.fronts.flatMap(front => front.bays.map(bay => ({ front, bay })));
  const signs = shops.filter(({ bay }) => bay.sign).slice(0, 3);
  for (const [index, { front, bay }] of signs.entries()) {
    const alternate = ((world.seed >>> 3) + room.id + index) % 2;
    const name = alternate && bay.sign === 'noodles' ? 'soup' :
      alternate && bay.sign === 'repair' ? 'service-board' : bay.sign!;
    const sprite = index === 0 ? board : scene.add.image(0, 0, NIGHT_ATLAS, name).setVisible(false);
    const x = bay.x + bay.width * (name === 'inn' ? .20 : .51);
    const y = front.foot - (name === 'inn' ? 39 : name === 'bar' ? 48 : front.depth === 3 ? 50 : 39);
    sprite.setTexture(NIGHT_ATLAS, name).setPosition(Math.round(x), Math.round(y)).setScale(
      name === 'inn' ? .74 : Math.min(1, (front.width - 4) / sprite.width)
    ).setDepth(6.3);
    if (index) items.push(sprite);
    lamps.push({ x, y, foot: { x, y: front.foot }, hue: signColors[name], reach: index === 0 ? 105 : 82 });
  }
  if (!signs.length) board.setAlpha(0);
  const window = shops.find(({ bay }) => bay.frame === 'bar-combined' || bay.frame === 'bar-window') ??
    shops.find(({ bay }) => bay.frame === 'electronics' || bay.frame === 'entrance' || bay.frame === 'bar-door');
  if (window) {
    const { front, bay } = window;
    const x = bay.x + bay.width * (bay.frame === 'bar-combined' ? .77 : .55);
    lamps.push({ x, y: front.foot - 12, foot: { x, y: front.foot }, hue: theme === 'market' ? 0x6ccec1 : 0xffa447, reach: 63 });
  }

  const fixtures: { sprite: Image; name: string; phase: number }[] = [];
  const palette = theme === 'bar-wall' ? [0xff965e, 0xcb78cc] :
    theme === 'market' ? [0x62dbbe, 0xf6ae65] : [0x78cadc, 0xf3b16d];
  const fixed: { name: string; x: number; y: number; scale: number }[] = [];
  const fittings: Record<string, string[]> = {
    entrance: ['address', 'sconce', 'lantern'], masonry: ['window', 'blinds', 'vertical'],
    stairs: ['bus', 'sconce'], electronics: ['display', 'apothecary', 'bus'],
    noodle: ['menu', 'lantern'], shutter: ['arrow', 'vent'], service: ['fan', 'steam', 'vent'],
    'bar-door': ['speaker', 'lantern'], 'bar-window': ['bottles', 'window'],
    'bar-combined': ['bottles', 'speaker']
  };
  for (const [i, { bay, front }] of shops.entries()) {
    if (i >= 12) break;
    const seed = (Math.imul(world.seed ^ bay.x, 2654435761) + front.foot * 97 + i) >>> 0;
    const variants = fittings[bay.frame] ?? fittings.service;
    const name = variants[(seed >>> 8) % variants.length];
    const x = bay.x + bay.width * (bay.sign === 'inn' ? .81 : .22);
    const y = front.foot - (front.depth === 3 ? 32 : 22);
    const scale = name === 'window' || name === 'blinds' ? .92 : .66;
    if (fixtures.length < 2 && ['fan', 'steam', 'display', 'menu', 'bus'].includes(name)) {
      const sprite = scene.add.image(Math.round(x), y, NIGHT_ATLAS, name + '-0').setDepth(3)
        .setScale(scale).setVisible(false);
      items.push(sprite);
      fixtures.push({ sprite, name, phase: seed % 4 });
    } else {
      fixed.push({ name, x, y, scale });
    }
    if (lamps.length < 4 && !bay.sign && name !== 'steam') {
      lamps.push({ x, y, foot: { x, y: front.foot }, hue: palette[(seed >>> 16) % 2], reach: 57 });
    }
  }

  const left = layout.left * TILE;
  const top = layout.top * TILE - 16;
  const width = (layout.right - layout.left + 1) * TILE;
  const height = (layout.bottom - layout.top + 2) * TILE;
  const canvas = (id: string) => {
    const texture = scene.textures.createCanvas(id, width, height)! as Phaser.Textures.CanvasTexture;
    const ctx = texture.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(-left, -top);
    return { texture, ctx };
  };
  const publish = (texture: Phaser.Textures.CanvasTexture, depth: number) => {
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    texture.refresh();
    items.push(scene.add.image(left, top, texture.key).setOrigin(0).setDepth(depth).setVisible(false));
  };
  const pavement = canvas(key + '-paving');
  paintStreet(scene, pavement.ctx, world, room, layout, theme);
  publish(pavement.texture, 1.14);

  const { texture, ctx } = canvas(key);
  paintFrontages(scene, ctx, layout, theme);
  paintAnnexes(scene, ctx, room, layout, theme);
  const rooftops = rooftopsOf(room);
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
  for (const fitting of fixed) {
    const f = scene.textures.get(NIGHT_ATLAS).get(fitting.name + '-0');
    const w = Math.round(f.cutWidth * fitting.scale), h = Math.round(f.cutHeight * fitting.scale);
    ctx.drawImage(f.source.image as HTMLImageElement, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
      Math.round(fitting.x - left - w / 2), Math.round(fitting.y - top - h / 2), w, h);
  }
  publish(texture, 2.8);
  return { lamps, fixtures, textures: [key, pavement.texture.key], fault: theme === 'bar-wall' && signs.length ? board : undefined };
}

function washReceiver(ctx: CanvasRenderingContext2D, width: number, height: number,
  bounds: Point & { w: number; h: number }, lamps: readonly NightLamp[]) {
  const pixels = ctx.getImageData(0, 0, width, height);
  const colors = lamps.map(light => ({ ...light, rgb: colorChannels(light.hue) }));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (!pixels.data[i + 3]) continue;
    const px = bounds.x + x / width * bounds.w, py = bounds.y + y / height * bounds.h;
    let red = 0, green = 0, blue = 0;
    let ambient = .73;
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
    pixels.data[i + 2] = Math.min(255, pixels.data[i + 2] * base * 1.035 + blue * detail);
  }
  ctx.putImageData(pixels, 0, 0);
}
