import type Phaser from 'phaser';
import sheet from '../art/architecture/slum-street.png';
import frames from '../art/architecture/slum-street.json';
import { blueprintSurface } from './room-blueprints';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Room } from './world';

export const STREET_ATLAS = 'slum-street';
export const loadSlumStreet = (scene: Phaser.Scene) => scene.load.atlas(STREET_ATLAS, sheet, frames);
export type SlumTheme = 'alley' | 'market' | 'bar-wall';
type Role = 'housing' | 'trade' | 'bar' | 'service' | 'wall';
type Bay = { x: number; width: number; frame: string; sign?: string };
type Front = { x: number; foot: number; width: number; depth: number; role: Role; bays: Bay[] };
const open = (tile: Tile) => tile === Tile.Door || !solid(tile);

function roleFor(theme: SlumTheme, frame: string | undefined, width: number): Role {
  if (theme === 'alley' && (frame === 'slum-tenement' || frame === 'slum-apartments')) return 'housing';
  if (theme === 'market' && width >= 3 && (frame === 'slum-stall' || frame === 'metro-counter')) return 'trade';
  if (theme === 'bar-wall' && frame === 'slum-bar-front') return 'bar';
  return frame && frame !== 'wall' && frame !== 'void' ? 'service' : 'wall';
}

export function streetPlan(world: Metro, room: Room, theme: SlumTheme) {
  const plan = room.architecture!.plan!;
  const left = room.x - (room.width >> 1) - 1, right = room.x + (room.width >> 1) + 1;
  const top = room.y - (room.height >> 1) - 1, bottom = room.y + (room.height >> 1) + 1;
  const at = (x: number, y: number) => world.tiles[y]?.[x] ?? Tile.Void;
  const fronts: Front[] = [];
  for (let y = top; y <= bottom; y++) {
    let line: Front | undefined;
    for (let x = left; x <= right; x++) {
      if (at(x, y) !== Tile.Wall || !open(at(x, y + 1))) { line = undefined; continue; }
      const dx = x - room.x, dy = y - room.y;
      const mass = plan.definition.mass.find(([mx, my, w, h]) => dx >= mx && dy >= my && dx < mx + w && dy < my + h);
      const role = roleFor(theme, mass?.[4], mass?.[2] ?? 0);
      let depth = 1;
      while (depth < 3 && (at(x, y - depth) === Tile.Wall || at(x, y - depth) === Tile.Void)) depth++;
      if (line && role === line.role && depth === line.depth) line.width += TILE;
      else {
        line = { x: x * TILE, foot: (y + 1) * TILE, width: TILE, depth, role, bays: [] };
        fronts.push(line);
      }
    }
  }

  // Allocate at street scale. A narrow footing can take a closed utility bay,
  // while a wide frontage is divided into connected, full-size shop sections.
  const sorted = [...fronts].sort((a, b) => a.foot - b.foot || a.x - b.x);
  let trade = 0, housing = 0, bar = 0;
  let closed = false;
  for (const front of sorted) {
    if (front.depth < 2 || front.width < 32) continue;
    const available = front.width;
    const count = front.role !== 'bar' && front.role !== 'wall' && available >= 89 ? 2 : 1;
    const width = Math.floor(available / count + (count > 1 && front.role === 'housing' ? 8 : 0));
    for (let i = 0; i < count; i++) {
      const x = front.x + width * i;
      const size = i === count - 1 ? front.x + available - x : width;
      let frame = 'service';
      let sign: string | undefined;
      if (front.role === 'housing') {
        const profile = (housing++ + (world.seed >>> 4)) % 4;
        frame = ['entrance','masonry','stairs','entrance'][profile];
        if (housing === 1) sign = 'inn';
      } else if (front.role === 'trade') {
        const profile = trade % 3;
        frame = i ? ['shutter', 'electronics', 'service'][profile] : ['noodle', 'electronics', 'shutter'][profile];
        if (!i && profile === 0 && trade === 0) sign = 'noodles';
        if (!i && profile === 1 && trade === 1) sign = 'repair';
        if (i && profile === 1 && trade === 1) sign = 'implants';
      } else if (front.role === 'bar') {
        frame = bar++ === 0 ? (size >= 64 ? 'bar-combined' : 'bar-door') : 'bar-window';
        if (bar === 1) sign = 'bar';
      } else if (front.role === 'wall') {
        if (theme !== 'alley' || size < 48) continue;
        frame = 'masonry';
      } else if (theme === 'market' && !closed) {
        frame = 'shutter';
        closed = true;
      }
      front.bays.push({ x, width: size, frame, sign });
    }
    if (front.role === 'trade') trade++;
  }
  return { left, right, top, bottom, at, fronts, plan };
}

type StreetPlan = ReturnType<typeof streetPlan>;

function stamp(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, atlas: string, key: string,
  x: number, y: number, width?: number, height?: number) {
  const f = scene.textures.get(atlas).get(key);
  ctx.drawImage(f.source.image as HTMLImageElement, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
    Math.round(x), Math.round(y), width ?? f.cutWidth, height ?? f.cutHeight);
}

export function paintFrontages(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, layout: StreetPlan, theme: SlumTheme) {
  const { at, left, right, top, bottom, fronts } = layout;
  const wall = (x: number, y: number) => at(x, y) === Tile.Wall;
  for (let ty = top; ty <= bottom; ty++) for (let tx = left; tx <= right; tx++) {
    if (!wall(tx, ty)) continue;
    const x = tx * TILE, y = ty * TILE;
    const exposedLeft = open(at(tx - 1, ty)), exposedRight = open(at(tx + 1, ty));
    // The top plane follows the actual masonry footprint. Side returns end at the passage.
    stamp(scene, ctx, STREET_ATLAS, 'roof-' + ((tx + ty * 2) % 3), x, y);
    if (exposedLeft || exposedRight) {
      const edgeX = exposedLeft ? x : x + TILE - 6;
      stamp(scene, ctx, STREET_ATLAS, exposedLeft ? 'side-left' : 'side-right', edgeX, y);
    }
    if (open(at(tx, ty - 1))) stamp(scene, ctx, STREET_ATLAS, 'ridge', x, y);
  }

  for (const { x, foot, width, depth, bays } of [...fronts].sort((a, b) => a.foot - b.foot)) {
    const height = depth === 1 ? 14 : depth === 2 ? 32 : 46;
    const y = foot - height;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    for (let sx = x; sx < x + width; sx += TILE) {
      stamp(scene, ctx, STREET_ATLAS, theme === 'market' ? 'metal' : 'brick', sx, y, TILE, height);
    }
    for (const bay of bays) {
      const f = scene.textures.get(STREET_ATLAS).get(bay.frame);
      const scale = Math.min(1, (bay.width - 4) / f.width, (height - 5) / f.height);
      const wide = Math.round(f.width * scale), tall = Math.round(f.height * scale);
      stamp(scene, ctx, STREET_ATLAS, bay.frame, bay.x + (bay.width - wide) / 2, foot - tall - 3, wide, tall);
      // Pilasters and the shared lintel make neighbouring bays one structure.
      stamp(scene, ctx, STREET_ATLAS, 'joint', bay.x, y + 2, 5, height - 3);
    }
    ctx.restore();
    stamp(scene, ctx, STREET_ATLAS, 'joint', x + width - 4, y + 2, 4, height - 3);
    for (let sx = x; sx < x + width; sx += TILE) {
      stamp(scene, ctx, STREET_ATLAS, 'sill', sx, foot - 4);
      if (depth > 1) stamp(scene, ctx, STREET_ATLAS, 'cornice', sx, y);
    }
  }
}

export function paintAnnexes(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, room: Room, layout: StreetPlan, theme: SlumTheme) {
  const { at, plan } = layout;
  const atlas = scene.textures.get(STREET_ATLAS);
  const south = plan.definition.mass.filter(([x, y, w, h]) => y >= 1 && w >= 3 && h >= 2 &&
    Array.from({ length: w }, (_, i) => at(room.x + x + i, room.y + y) === Tile.Wall &&
      at(room.x + x + i, room.y + y + 1) === Tile.Wall).every(Boolean));
  const profiles = theme === 'bar-wall' ? ['counter', 'booth'] : theme === 'market' ?
    ['loading', 'delivery'] : ['laundry', 'fans'];

  // Foreground frontage is seen from above. Its fittings stay inside the
  // existing wall footprint and leave a lip and gutter at the actual curb.
  for (const [index, [dx, dy, wide]] of south.entries()) {
    const frame = profiles[index % profiles.length];
    if (!atlas.has(frame)) continue;
    const x = (room.x + dx) * TILE, y = (room.y + dy) * TILE;
    const w = wide * TILE;
    const size = Math.min(64, w - 5);
    stamp(scene, ctx, STREET_ATLAS, frame, x + (w - size) / 2, y + 4, size, 27);
    for (let sx = x; sx < x + w; sx += TILE) stamp(scene, ctx, STREET_ATLAS, 'ridge', sx, y + 30);
  }
}

export function paintStreet(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, world: Metro, room: Room,
  layout: StreetPlan, theme: SlumTheme) {
  const { at, left, right, top, bottom } = layout;
  for (let ty = top; ty <= bottom; ty++) for (let tx = left; tx <= right; tx++) {
    const tile = at(tx, ty);
    if (solid(tile)) continue;
    const x = tx * TILE, y = ty * TILE;
    const southOfWall = at(tx, ty - 1) === Tile.Wall;
    const sideOfWall = at(tx - 1, ty) === Tile.Wall || at(tx + 1, ty) === Tile.Wall;
    const surface = blueprintSurface(layout.plan, tx - room.x, ty - room.y);
    const wear = (Math.imul(tx + world.seed, 73) ^ Math.imul(ty, 131)) >>> 0;
    if (tile === Tile.Grate && !southOfWall && (ty + (world.seed >>> 4)) % 4 !== 0) continue;
    const edge = southOfWall || sideOfWall;
    const surfaceArt = theme === 'market' && (surface === 'work' || edge) ? 'market-paver' :
      theme === 'bar-wall' && (surface === 'work' || edge) ? 'bar-paver' :
      edge || surface === 'apron' ? 'curb' : 'asphalt-' + ((tx * 7 + ty * 11) % 3);
    ctx.globalAlpha = edge ? .86 : surface === 'wet' ? .40 : .61;
    stamp(scene, ctx, STREET_ATLAS, surfaceArt, x, y);
    ctx.globalAlpha = 1;
    if (surface === 'wet' && wear % 4 === 1) {
      ctx.fillStyle = '#30364dbb';
      ctx.fillRect(x + 2, y + 9, 12, 2);
      ctx.fillStyle = '#67557799';
      ctx.fillRect(x + 5, y + 8, 6, 1);
    } else if (wear % 9 === 2) {
      ctx.fillStyle = '#231e2b';
      ctx.fillRect(x + 4, y + 4, 5, 1);
      ctx.fillRect(x + 8, y + 5, 3, 1);
      ctx.fillRect(x + 10, y + 6, 2, 2);
    }
    if (southOfWall) {
      stamp(scene, ctx, STREET_ATLAS, 'contact', x, y);
      stamp(scene, ctx, STREET_ATLAS, 'gutter', x, y + TILE - 3);
      if (theme === 'alley' && (tx + world.seed) % 4 === 0) stamp(scene, ctx, STREET_ATLAS, 'drain', x + 2, y + 9);
    } else if (sideOfWall) {
      ctx.fillStyle = '#100a1677';
      const west = at(tx - 1, ty) === Tile.Wall;
      ctx.fillRect(x + (west ? 0 : TILE - 2), y, 2, TILE);
    }
  }
}

export function rooftopsOf(room: Room) {
  const origin = center(room);
  return room.architecture!.plan!.definition.mass
    .filter(([,,width,,name]) => width >= 3 && name !== 'void' && name !== 'cover')
    .map(([x, y, width]) => ({ x: origin.x + (x - .5) * TILE, top: origin.y + (y - .5) * TILE, width: width * TILE }))
    .filter(roof => roof.top <= origin.y - TILE * 2)
    .sort((a, b) => a.x - b.x);
}
