import { MAP_H, MAP_W, TILE, Tile, solid } from './world';
import type { Metro, Point } from './world';

export function blocked(metro: Metro, x: number, y: number, radius = 0) {
  if (!radius) return solid(metro.tiles[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? Tile.Void);
  const x1 = Math.floor((x - radius) / TILE);
  const x2 = Math.ceil((x + radius) / TILE) - 1;
  const y2 = Math.ceil((y + radius) / TILE) - 1;
  for (let row = Math.floor((y - radius) / TILE); row <= y2; row++) {
    for (let col = x1; col <= x2; col++) {
      if (solid(metro.tiles[row]?.[col] ?? Tile.Void)) return true;
    }
  }
  return false;
}

export function move(metro: Metro, point: Point, dx: number, dy: number, radius: number) {
  if (!blocked(metro, point.x + dx, point.y, radius)) point.x += dx;
  if (!blocked(metro, point.x, point.y + dy, radius)) point.y += dy;
}

export function canSee(metro: Metro, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const steps = Math.ceil(Math.hypot(dx, dy) / 8);
  for (let i = 1; i < steps; i++) {
    if (blocked(metro, a.x + dx * i / steps, a.y + dy * i / steps)) return false;
  }
  return true;
}

const offsets = [-MAP_W, MAP_W, -1, 1];

export class FlowField {
  private readonly distances = new Int16Array(MAP_W * MAP_H);
  private readonly queue = new Int16Array(MAP_W * MAP_H);
  private x = -1;
  private y = -1;
  private refreshAt = 0;

  constructor(private readonly clearance = 8) {}

  update(metro: Metro, player: Point, time: number) {
    const x = Math.floor(player.x / TILE);
    const y = Math.floor(player.y / TILE);
    if (time < this.refreshAt) return;
    this.refreshAt = time + (x === this.x && y === this.y ? 0.36 : 0.20);
    this.x = x;
    this.y = y;
    const origin = y * MAP_W + x;
    this.distances.fill(-1);
    let end = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = x + dx, row = y + dy;
      if (blocked(metro, (col + .5) * TILE, (row + .5) * TILE, this.clearance)) continue;
      const tile = dy * MAP_W + dx + origin;
      this.distances[tile] = 0;
      this.queue[end++] = tile;
      if (tile === origin) break;
    }
    for (let read = 0; read < end; read++) {
      const current = this.queue[read];
      const distance = this.distances[current];
      if (distance >= 34) continue;
      const cx = current % MAP_W;
      const cy = Math.floor(current / MAP_W);
      for (const offset of offsets) {
        const next = current + offset;
        if ((offset === -1 && cx === 0) || (offset === 1 && cx === MAP_W - 1)) continue;
        const nx = cx + (Math.abs(offset) === 1 ? offset : 0);
        const ny = cy + (Math.abs(offset) === 1 ? 0 : offset / MAP_W);
        if (this.distances[next] !== -1 || blocked(metro, (nx + .5) * TILE, (ny + .5) * TILE, this.clearance)) continue;
        this.distances[next] = distance + 1;
        this.queue[end++] = next;
      }
    }
  }

  next(point: Point): Point | undefined {
    const x = Math.floor(point.x / TILE);
    const y = Math.floor(point.y / TILE);
    const tile = y * MAP_W + x;
    const distance = this.distances[tile];
    if (distance === 0) return { x: (x + .5) * TILE, y: (y + .5) * TILE };
    for (const offset of offsets) {
      const next = tile + offset;
      if (x + offset < 0 && offset === -1 || x + offset >= MAP_W && offset === 1) continue;
      if (distance > 0 ? this.distances[next] !== distance - 1 : !(this.distances[next] >= 0)) continue;
      return { x: (next % MAP_W + 0.5) * TILE, y: (Math.floor(next / MAP_W) + 0.5) * TILE };
    }
  }
}
