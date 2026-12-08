import { SECTOR_H, SECTOR_W, TILE } from '../game/world';
import type { Metro, Point } from '../game/world';
import type { Facility } from '../game/facilities';
import type { ExpeditionEvent } from '../game/expedition-events';

function labelLines(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const words = value.split(' ');
  const lines: string[] = [];
  let row = words.shift() ?? '';
  while (words.length && lines.length < 1) {
    if (ctx.measureText(row + ' ' + words[0]).width <= width) row += ' ' + words.shift();
    else {
      lines.push(row);
      row = words.shift()!;
    }
  }
  if (lines.length < 2) {
    row += words.map(word => ' ' + word).join('');
    if (ctx.measureText(row).width > width) {
      while (row && ctx.measureText(row + '…').width > width) row = row.slice(0, -1);
      row = row.trimEnd() + '…';
    }
    lines.push(row);
  }
  return lines;
}

export function drawMap(canvas: HTMLCanvasElement, metro: Metro, player: Point, large = false,
  serviceRooms: readonly number[] = [], facilities: readonly Facility[] = [], events: readonly ExpeditionEvent[] = []) {
  const ctx = canvas.getContext('2d')!;
  const width = canvas.width;
  const height = canvas.height;
  const cell = Math.min(width, height) / 4.65;
  const ox = (width - cell * 3) / 2;
  const oy = (height - cell * 3) / 2;
  const rooms = metro.rooms.filter(room => room.discovered);
  const position = (x: number, y: number) => [ox + x * cell, oy + y * cell] as const;
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = large ? 2 : 1;
  for (const room of rooms) {
    for (const nextId of room.neighbors) {
      const next = metro.rooms.find(candidate => candidate.id === nextId)!;
      if (next.discovered ? next.id < room.id : next.kind === 'secret') continue;
      const reach = next.discovered ? 1 : 0.52;
      ctx.strokeStyle = next.discovered ? '#3d5267' : '#8195aa';
      ctx.setLineDash(next.discovered ? [] : large ? [5, 4] : [2, 1]);
      ctx.beginPath();
      ctx.moveTo(...position(room.gx, room.gy));
      ctx.lineTo(...position(room.gx + (next.gx - room.gx) * reach, room.gy + (next.gy - room.gy) * reach));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const room of rooms) {
    const [x, y] = position(room.gx, room.gy);
    const w = cell * room.width / 38;
    const h = cell * room.height / 26;
    const color = room.kind === 'entry' ? '#46ff91' : room.kind === 'boss' ? '#ff438e' :
      room.kind === 'secret' ? '#b689ff' : room.cleared ? (metro.biome === 'zero' ? '#e5bcff' : metro.biome === 'data' ? '#b7afff' : metro.biome === 'rot' ? '#a4f674' : metro.biome === 'iron' ? '#f5ae60' : metro.biome === 'slums' ? '#b18bff' : '#00cde1') : '#ffb629';
    ctx.fillStyle = color + '23';
    ctx.strokeStyle = color;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    if (large) {
      ctx.fillStyle = color;
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(room.id.toString().padStart(2, '0'), x - w / 2 + 4, y + h / 2 - 5);
    }
    if (serviceRooms.includes(room.id)) {
      const size = large ? 8 : 3;
      ctx.fillStyle = '#69a5ff';
      ctx.fillRect(x + w / 2 - size, y - h / 2, size, size);
    }
    const sites = facilities.filter(site => site.roomId === room.id);
    for (const [index, site] of sites.entries()) {
      const size = large ? 9 : 3.5;
      ctx.fillStyle = site.kind === 'merchant' ? '#ffd670' : '#ff84bd';
      ctx.fillRect(x - w / 2 + index * (size + 2), y - h / 2, size, size);
    }
    if (events.some(site => site.roomId === room.id && site.phase !== 'done')) {
      ctx.fillStyle = '#dbb9ff';
      ctx.beginPath();
      ctx.arc(x + w / 2 - (large ? 5 : 2), y + h / 2 - (large ? 5 : 2), large ? 4 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (large) {
      ctx.fillStyle = '#d6dbe9';
      ctx.font = '13px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0c111d';
      const lines = labelLines(ctx, room.name, cell - 8);
      for (const [index, line] of lines.entries()) {
        const row = y + h / 2 + 13 + index * 13;
        ctx.strokeText(line, x, row, cell - 8);
        ctx.fillText(line, x, row, cell - 8);
      }
      ctx.lineWidth = 2;
    }
  }
  for (const room of metro.relays) {
    const [x, y] = position(room.gx, room.gy);
    const size = large ? 8 : 3.4;
    ctx.fillStyle = room.relay === 'online' ? '#46ff91' : '#ffb629';
    ctx.strokeStyle = '#090b14';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  const start = metro.entry;
  const [x, y] = position(start.gx + (player.x / TILE - start.x - 0.5) / SECTOR_W,
    start.gy + (player.y / TILE - start.y - 0.5) / SECTOR_H);
  ctx.fillStyle = '#f2feff';
  ctx.fillRect(x - 2, y - 2, 4, 4);
}
