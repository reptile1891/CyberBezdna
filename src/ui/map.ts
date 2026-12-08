import { SECTOR_H, SECTOR_W, TILE } from '../game/world';
import type { Metro, Point } from '../game/world';

export function drawMap(canvas: HTMLCanvasElement, metro: Metro, player: Point, large = false) {
  const ctx = canvas.getContext('2d')!;
  const width = canvas.width;
  const height = canvas.height;
  const cell = Math.min(width, height) / 4.65;
  const ox = (width - cell * 3) / 2;
  const oy = (height - cell * 3) / 2;
  const rooms = metro.rooms.filter(room => room.discovered);
  const position = (x: number, y: number) => [ox + x * cell, oy + y * cell] as const;
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = '#29364c';
  ctx.lineWidth = large ? 2 : 1;
  for (const room of rooms) {
    for (const next of rooms) {
      if (next.id < room.id || !room.neighbors.includes(next.id)) continue;
      ctx.beginPath();
      ctx.moveTo(...position(room.gx, room.gy));
      ctx.lineTo(...position(next.gx, next.gy));
      ctx.stroke();
    }
  }
  for (const room of rooms) {
    const [x, y] = position(room.gx, room.gy);
    const w = cell * room.width / 38;
    const h = cell * room.height / 26;
    const color = room.kind === 'boss' ? '#ff438e' : room.kind === 'secret' ? '#b689ff' :
      room.cleared ? '#00cde1' : '#ffb629';
    ctx.fillStyle = color + '23';
    ctx.strokeStyle = color;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    if (large) {
      ctx.fillStyle = '#d6dbe9';
      ctx.font = '13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(room.name, x, y + h / 2 + 13, cell + 9);
    }
  }
  const start = metro.entry;
  const [x, y] = position(start.gx + (player.x / TILE - start.x - 0.5) / SECTOR_W,
    start.gy + (player.y / TILE - start.y - 0.5) / SECTOR_H);
  ctx.fillStyle = '#f2feff';
  ctx.fillRect(x - 2, y - 2, 4, 4);
}
