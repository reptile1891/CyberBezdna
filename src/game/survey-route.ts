import { center, MAP_W, MAP_H, solid, TILE } from './world';
import type { Metro, Point } from './world';

export const destinations = ['evac', 'exit', 'service', 'med', 'relay', 'merchant', 'clinic', 'event'] as const;
export interface MapTarget { kind: typeof destinations[number]; roomId: number }
export interface MapSite extends MapTarget, Point {
  label: string;
  spent?: boolean;
  offline?: boolean;
  canHeal?: boolean;
}

export function sameTarget(a?: MapTarget, b?: MapTarget) {
  return a?.kind === b?.kind && a?.roomId === b?.roomId;
}

// The map is paused while panning. Reuse its return paths as the player walks
// until exploration or a change to the floor opens a different route.
export class SurveyRoute {
  private key = '';
  private readonly next = new Int16Array(MAP_W * MAP_H);

  path(metro: Metro, surveyed: ReadonlySet<number>, revision: number, from: Point, gate: Point) {
    const index = (p: Point) => Math.floor(p.y / TILE) * MAP_W + Math.floor(p.x / TILE);
    const goal = index(gate);
    const known = metro.rooms.reduce((mask, room) => room.discovered ? mask | (1 << room.id) : mask, 0);
    const key = [goal, surveyed.size, revision, known].join('/');
    if (key !== this.key) {
      this.key = key;
      this.next.fill(-1);
      const open = new Uint8Array(this.next.length);
      for (const tile of surveyed) open[tile] = Number(!solid(metro.tiles[Math.floor(tile / MAP_W)][tile % MAP_W]));
      // A neighbouring room's fringe can be surveyed from outside.
      for (const room of metro.rooms) {
        if (room.discovered) continue;
        const w = Math.floor(room.width / 2), h = Math.floor(room.height / 2);
        for (let y = room.y - h; y <= room.y + h; y++) open.fill(0, y * MAP_W + room.x - w, y * MAP_W + room.x + w + 1);
      }
      if (open[goal]) {
        const queue = [goal];
        this.next[goal] = goal;
        for (const tile of queue) {
          for (const step of [-MAP_W, MAP_W, -1, 1]) {
            const n = tile + step;
            if (!open[n] || this.next[n] !== -1) continue;
            this.next[n] = tile;
            queue.push(n);
          }
        }
      }
    }
    const path: Point[] = [];
    let tile = index(from);
    if (this.next[tile] < 0) return path;
    for (;;) {
      path.push(center({ x: tile % MAP_W, y: Math.floor(tile / MAP_W) }));
      if (tile === goal) return path;
      tile = this.next[tile];
    }
  }
}
