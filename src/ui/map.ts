import { inRoom, SECTOR_H, SECTOR_W, TILE } from '../game/world';
import type { Metro, Point, Room } from '../game/world';
import { sameTarget, type MapSite, type MapTarget } from '../game/survey-route';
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

interface CameraMap { zoom: number; x: number; y: number }
const viewDefault = (): CameraMap => ({ zoom: 1, x: 0, y: 0 });

function layout(canvas: HTMLCanvasElement) {
  const large = canvas.classList.contains('full-map');
  const scale = large ? 2 : 1;
  const width = canvas.width / scale, height = canvas.height / scale;
  const cell = height / (large ? 4.12 : 4.65);
  const step = large ? width / 4.17 : cell;
  const ox = (width - step * 3) / 2, oy = (height - cell * 3) / 2;
  const box = (room: Room) => large ? { w: 148, h: 78 } : { w: cell * room.width / 38, h: cell * room.height / 26 };
  return { width, height, scale, cell, step, large, box, position: (x: number, y: number) => [ox + x * step, oy + y * cell] as const };
}

function worldPosition(metro: Metro, point: Point, position: ReturnType<typeof layout>['position'], large = true) {
  const start = metro.entry;
  const gx = start.gx + (point.x / TILE - start.x - .5) / SECTOR_W;
  const gy = start.gy + (point.y / TILE - start.y - .5) / SECTOR_H;
  if (!large) return position(gx, gy);
  // Compress the walkable portion of each row above its caption, keeping links continuous.
  const row = Math.round(gy);
  const offset = gy - row;
  const dy = offset * .32 + Math.sign(offset) * Math.max(0, Math.abs(offset) - .35) * (.34 / .15);
  return position(gx, row + dy - .065);
}

function marker(ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = '#09111e';
  ctx.strokeStyle = color;
  ctx.lineWidth = size > 5 ? 2 : 1;
  ctx.beginPath();
  if (shape === 'relay') {
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
  } else if (shape === 'event') ctx.arc(x, y, size, 0, Math.PI * 2);
  else if (shape === 'merchant' || shape === 'pin') {
    const direction = shape === 'merchant' ? 1 : -1;
    ctx.moveTo(x, y - size * direction);
    ctx.lineTo(x - size, y + size * direction);
    ctx.lineTo(x + size, y + size * direction);
    ctx.closePath();
  } else ctx.rect(x - size, y - size, size * 2, size * 2);
  ctx.fill();
  ctx.stroke();
  if (shape === 'med' || size <= 5 && (shape === 'service' || shape === 'spent' || shape === 'offline')) {
    ctx.fillStyle = color;
    const m = size * .72, t = size * .23;
    ctx.fillRect(x - m, y - t, 2 * m, 2 * t);
    if (shape === 'med' || shape === 'service') ctx.fillRect(x - t, y - m, 2 * t, 2 * m);
  } else if (size > 5 && shape !== 'pin') {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + Math.round(size * 1.5) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(({ relay: 'Р', event: '!', landmark:'Ш', service: 'Т+', spent: 'Т−', offline: 'Т×', clinic: '+', exit: '↥', entry: '↧' })[shape] ?? '', x, y, size * 1.8);
    ctx.textBaseline = 'alphabetic';
  }
}

function currentRoom(metro: Metro, player: Point) {
  return metro.rooms.find(room => room.discovered && inRoom(room, player.x, player.y));
}

function visibleExits(metro: Metro, room: Room) {
  return metro.rooms.filter(next => room.neighbors.includes(next.id) && (next.discovered || next.kind !== 'secret'));
}

export function mapExits(metro: Metro, player: Point) {
  const room = currentRoom(metro, player);
  if (!room) return '';
  const exits = visibleExits(metro, room).map(next => {
    const direction = next.gx > room.gx ? '→ На восток' : next.gx < room.gx ? '← На запад' :
      next.gy > room.gy ? '↓ На юг' : '↑ На север';
    return direction + (next.discovered ? ' · ' + next.name : ' · Дальше туман');
  });
  return exits.length ? 'Выходы из сектора · ' + exits.join(' / ') : '';
}

export interface MapRun {
  metro: Metro;
  player: Point;
  facilities: readonly Facility[];
  eventSites: readonly ExpeditionEvent[];
  readonly mapSites: MapSite[];
  readonly mapTarget?: MapTarget;
  setMapTarget: (target?: MapTarget) => void;
  mapPath: (site: MapSite) => Point[];
  mapPin?: number;
  pinRoom: (id?: number) => void;
}

function grid(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const bg = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * .62);
  bg.addColorStop(0, '#102636');
  bg.addColorStop(1, '#060e1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#40657b36';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0.5; x < width; x += 22) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = 0.5; y < height; y += 22) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.stroke();
  ctx.fillStyle = '#75bbd44a';
  for (let x = 44; x < width; x += 88) for (let y = 44; y < height; y += 88) {
    ctx.fillRect(x - 3, y, 7, 1);
    ctx.fillRect(x, y - 3, 1, 7);
  }
  ctx.fillStyle = '#46ccdf';
  for (const x of [0, width]) for (const y of [0, height]) {
    ctx.fillRect(x, y, x ? -17 : 17, y ? -2 : 2);
    ctx.fillRect(x, y, x ? -2 : 2, y ? -17 : 17);
  }
}

function sector(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, active: boolean) {
  const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(l + 10, t); ctx.lineTo(r, t); ctx.lineTo(r, b - 10);
  ctx.lineTo(r - 10, b); ctx.lineTo(l, b); ctx.lineTo(l, t + 10);
  ctx.closePath();
  ctx.fillStyle = '#081320';
  ctx.fill();
  const fill = ctx.createLinearGradient(0, t, 0, b);
  fill.addColorStop(0, color + (active ? '52' : '2b'));
  fill.addColorStop(1, color + '0a');
  ctx.fillStyle = fill;
  ctx.fill();
  if (active) { ctx.shadowBlur = 17; ctx.shadowColor = '#46ecff'; }
  ctx.lineWidth = active ? 2.5 : 1.4;
  ctx.strokeStyle = active ? '#d2fcff' : color;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(l + 11, t - 1, 27, 3);
  ctx.restore();
}

export function drawMap(canvas: HTMLCanvasElement, run: MapRun, view = viewDefault(), sites = run.mapSites) {
  const { metro, player, facilities, eventSites: events, mapPin: pin, mapTarget } = run;
  const target = sites.find(site => sameTarget(site, mapTarget));
  const path = target ? run.mapPath(target) : [];
  const ctx = canvas.getContext('2d')!;
  const { width, height, scale, large, cell, position, box } = layout(canvas);
  const rooms = metro.rooms.filter(room => room.discovered);
  const mapPoint = (p: Point) => worldPosition(metro, p, position, large);
  const current = currentRoom(metro, player);
  const exits = current ? visibleExits(metro, current) : [];
  ctx.save();
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, width, height);
  if (large) grid(ctx, width, height);
  ctx.translate(width * (1 - view.zoom) / 2 + view.x, height * (1 - view.zoom) / 2 + view.y);
  ctx.scale(view.zoom, view.zoom);
  for (const room of rooms) {
    for (const nextId of room.neighbors) {
      const next = metro.rooms.find(candidate => candidate.id === nextId)!;
      if (next.discovered ? next.id < room.id : next.kind === 'secret') continue;
      const reach = next.discovered ? 1 : .53;
      const highlighted = room === current || next === current;
      ctx.beginPath();
      ctx.moveTo(...position(room.gx, room.gy));
      ctx.lineTo(...position(room.gx + (next.gx - room.gx) * reach, room.gy + (next.gy - room.gy) * reach));
      if (large && next.discovered) {
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#07121b';
        ctx.stroke();
      }
      ctx.strokeStyle = highlighted ? '#83e7f2' : next.discovered ? '#50748c' : '#8195aa';
      ctx.lineWidth = highlighted ? (large ? 4 : 1.5) : (large ? 3 : 1);
      ctx.setLineDash(next.discovered ? [] : large ? [5, 4] : [2, 1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const accents = { metro: '#39cddb', slums: '#b18bff', iron: '#f5ae60', rot: '#a4f674', data: '#b7afff', zero: '#e5bcff' };
  for (const room of rooms) {
    const [x, y] = position(room.gx, room.gy);
    const { w, h } = box(room);
    const color = room.kind === 'entry' ? '#46ff91' : room.kind === 'boss' ? '#ff438e' :
      room.kind === 'secret' ? '#b689ff' : room.cleared ? accents[metro.biome] : '#ffb629';
    if (large) {
      sector(ctx, x, y, w, h, color, current === room);
      ctx.fillStyle = color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(room.id.toString().padStart(2, '0'), x - w / 2 + 10, y - h / 2 + 16);
      if (target?.roomId === room.id) {
        ctx.fillStyle = '#ffdb84';
        ctx.fillRect(x - 19, y - h / 2 - 2, 38, 4);
      }
    } else {
      ctx.lineWidth = 1;
      ctx.fillStyle = color + '30';
      ctx.strokeStyle = current === room ? '#fff' : color;
      ctx.fillRect(x - w / 2, y - h / 2, w, h);
      ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    }
    const mark = large ? 8 : 2.5;
    let slot = 0;
    const badge = (shape: string, tint: string) => {
      const bx = large ? x + w / 2 - 12 - slot * 21 : x + (slot % 2 ? -1 : 1) * (w / 2 - mark);
      const by = large ? y - h / 2 + 12 : y + (slot < 2 ? -1 : 1) * (h / 2 - mark);
      marker(ctx, shape, bx, by, mark, tint);
      slot++;
    };
    const station = sites.find(site => site.roomId === room.id && site.kind === 'service');
    if (station) badge(station.spent ? 'spent' : station.offline ? 'offline' : 'service', station.spent ? '#91a0b5' : station.offline ? '#ffbd72' : '#7fbaff');
    if (sites.some(site => site.roomId === room.id && site.kind === 'med')) badge('med', '#60ffae');
    if (room.kind === 'entry' || room.kind === 'boss') badge(room.kind === 'entry' ? 'entry' : 'exit', color);
    for (const site of facilities) if (site.roomId === room.id) badge(site.kind, site.kind === 'merchant' ? '#ffd670' : '#ff84bd');
    if (events.some(site => site.roomId === room.id && site.phase !== 'done')) badge('event', '#dbb9ff');
    if (room.landmark) badge('landmark', '#ffd3a0');
    if (pin === room.id) marker(ctx, 'pin', x, y - h / 2 - mark * .6, mark, '#f2feff');
  }
  // The beacon gives one position, never the floor plan or links of an unseen room.
  for(const room of metro.rooms) {
    if (!room.rescue) continue;
    const [cx,cy]=position(room.gx,room.gy);
    const x = large && room.discovered ? cx - 23 : cx, y = large && room.discovered ? cy - 25 : cy;
    const w=large?15:5, h=large?8:4;
    ctx.fillStyle='#1b1018';
    ctx.fillRect(x-w,y-h,w*2,h*2);
    ctx.strokeStyle='#ffcb71';
    ctx.strokeRect(x-w,y-h,w*2,h*2);
    ctx.fillStyle='#ffcb71';
    ctx.textAlign='center';
    ctx.font=large?'bold 12px monospace':'bold 8px monospace';
    ctx.fillText(large?'SOS':'S',x,y+(large?4:3));
  }
  const signal = metro.rooms.find(r => r.beacon);
  if (signal) {
    const [cx,cy] = position(signal.gx, signal.gy);
    const x = large && signal.discovered ? cx - 42 : cx, y = large && signal.discovered ? cy - 8 : cy;
    const radius = large ? 9 : 4;
    ctx.fillStyle = '#09111e';
    ctx.strokeStyle = '#63ffd6';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#63ffd6';
    ctx.fillRect(x-1, y-radius*.65, 2, radius*.86);
    ctx.fillRect(x-1, y+radius*.42, 2, 2);
  }
  if (path.length) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...mapPoint(player));
    for (const point of path) ctx.lineTo(...mapPoint(point));
    ctx.strokeStyle = '#181a23';
    ctx.lineWidth = large ? 5 : 2.8;
    ctx.stroke();
    ctx.strokeStyle = '#ffdb84';
    ctx.lineWidth = large ? 2.6 : 1.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(...mapPoint(path[path.length - 1]), large ? 4 : 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (current) {
    const [x, y] = position(current.gx, current.gy);
    const size = large ? 5 : 2;
    ctx.fillStyle = '#bafdff';
    for (const exit of exits) {
      const dx = Math.sign(exit.gx - current.gx), dy = Math.sign(exit.gy - current.gy);
      const { w, h } = box(current);
      const px = x + dx * (w / 2 + size);
      const py = y + dy * (h / 2 + size);
      ctx.beginPath();
      ctx.moveTo(px + dx * size, py + dy * size);
      ctx.lineTo(px - dx * size - dy * size, py - dy * size + dx * size);
      ctx.lineTo(px - dx * size + dy * size, py - dy * size - dx * size);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const room of metro.relays) {
    const [x, y] = position(room.gx, room.gy);
    marker(ctx, 'relay', large && room.discovered ? x - 53 : x, large && room.discovered ? y - 6 : y,
      large ? 9 : 3.4, room.relay === 'online' ? '#46ff91' : '#ffb629');
  }
  for (const room of metro.rooms) {
    if (room.shiftNode === undefined) continue;
    const [cx, cy] = position(room.gx, room.gy);
    const radius = large ? 7 : 3.2;
    const x = cx + cell * (large ? .43 : .24), y = cy - cell * (large ? .035 : .21);
    ctx.fillStyle = '#190c26';
    ctx.strokeStyle = '#ff86d9';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb1e6';
    ctx.beginPath();
    ctx.arc(x, y, radius * .44, 0, Math.PI * 2);
    ctx.fill();
  }
  if (large) {
    const compact = canvas.clientWidth * view.zoom < 560;
    for (const room of rooms) {
      const [x, y] = position(room.gx, room.gy);
      const { w } = box(room);
      ctx.fillStyle = '#081320eb';
      ctx.fillRect(x - w / 2 + 3, y + 3, w - 6, 30);
      ctx.fillStyle = target?.roomId === room.id ? '#ffdb84' : '#eaf7ff';
      ctx.textAlign = 'center';
      const name = compact ? room.name.split(' · ')[0] : room.name;
      ctx.font = compact ? 'bold 16px system-ui, sans-serif' : '600 13px system-ui, sans-serif';
      if (compact && ctx.measureText(name).width > w - 12) ctx.font = 'bold 14px system-ui, sans-serif';
      const lines = labelLines(ctx, name, w - 12);
      lines.forEach((line, i) => ctx.fillText(line, x, y + (lines.length === 1 ? 23 : 15) + i * 14, w - 12));
    }
  }
  const [x, y] = mapPoint(player);
  ctx.fillStyle = '#f2feff';
  if (large) {
    ctx.shadowColor = '#54e8ff';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#0b1528';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.stroke(); ctx.fill();
    ctx.strokeStyle = '#adf9ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else ctx.fillRect(x - 2, y - 2, 4, 4);
  ctx.restore();
}

export function linkMap(container: HTMLElement, run: MapRun, updateMini: () => void) {
  const canvas = container.querySelector<HTMLCanvasElement>('.full-map')!;
  const view = viewDefault();
  const { width, height, box, cell, step, position: sectorPosition } = layout(canvas);
  // The scene stays paused until the map closes.
  const sites = run.mapSites;
  const saved = run.mapTarget;
  let activeSite = sites.find(site => sameTarget(site, saved));
  const selector = container.querySelector<HTMLSelectElement>('[data-route-site]')!;
  const heal = container.querySelector<HTMLButtonElement>('[data-route-heal]')!;
  const sector = (site: MapSite) => run.metro.rooms.find(room => room.id === site.roomId)!;
  selector.add(new Option('Выбрать цель на карте', ''));
  sites.sort((a, b) => a.roomId - b.roomId);
  sites.forEach((site, index) => selector.add(new Option(
    site.roomId.toString().padStart(2, '0') + ' · ' + site.label, String(index))));
  const pointers = new Map<number, Point>();
  let pinMode = false, dragged = false;
  const button = container.querySelector<HTMLButtonElement>('[data-map-pin]')!;
  const status = container.querySelector<HTMLElement>('[data-map-status]')!;
  const resetPinMode = () => {
    pinMode = false;
    button.setAttribute('aria-pressed', 'false');
    canvas.classList.remove('pin-mode');
  };
  const gateButtons = container.querySelectorAll<HTMLButtonElement>('[data-route-gate]');
  const routeStatus = container.querySelector<HTMLElement>('[data-route-status]')!;
  const paint = () => {
    const site = activeSite;
    const path = site ? run.mapPath(site) : [];
    selector.selectedIndex = site ? sites.indexOf(site) + 1 : 0;
    selector.options[0].text = site ? 'Снять маршрут' : 'Выбрать цель на карте';
    routeStatus.textContent = !site ? 'Коснись сектора или выбери цель из списка.' :
      sector(site).name + ' · ' + (!path.length ? 'Путь не разведан' :
        path.length < 2 ? 'Ты у цели' : 'Путь по разведанным проходам');
    for (const control of gateButtons) control.setAttribute('aria-pressed', String(control.dataset.routeGate === site?.kind));
    heal.setAttribute('aria-pressed', String(!!site?.canHeal));
    drawMap(canvas, run, view, sites);
    canvas.dataset.zoom = String(view.zoom);
  };
  const constrain = () => {
    const guard = (value: number, size: number) => Math.max(-size * view.zoom * .47, Math.min(size * view.zoom * .47, value));
    view.x = guard(view.x, width);
    view.y = guard(view.y, height);
  };
  function zoom(factor: number, at: Point) {
    const before = view.zoom;
    view.zoom = Math.max(.85, Math.min(3.2, view.zoom * factor));
    const dx = at.x - width / 2, dy = at.y - height / 2;
    view.x = dx - (dx - view.x) * view.zoom / before;
    view.y = dy - (dy - view.y) * view.zoom / before;
    constrain();
    paint();
  }
  const position = (event: PointerEvent | WheelEvent) => {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * width / bounds.width,
      y: (event.clientY - bounds.top) * height / bounds.height };
  };
  const roomAt = (p: Point) => {
    const ox = width * (1 - view.zoom) / 2 + view.x, oy = height * (1 - view.zoom) / 2 + view.y;
    const x = (p.x - ox) / view.zoom, y = (p.y - oy) / view.zoom;
    return run.metro.rooms.find(room => {
      if (!room.discovered) return false;
      const [rx, ry] = sectorPosition(room.gx, room.gy);
      const { w, h } = box(room);
      return Math.abs(x - rx) <= w / 2 && Math.abs(y - ry) <= h / 2;
    });
  };
  const mark = (p: Point) => {
    const room = roomAt(p);
    if (!room) {
      status.textContent = 'Выбери открытый сектор.';
      return;
    }
    run.pinRoom(room.id);
    status.textContent = 'Отметка · ' + room.name;
    resetPinMode();
    updateMini();
    paint();
  };
  const frameRoute = () => {
    const site = activeSite;
    const path = site ? run.mapPath(site) : [];
    if (!path.length || canvas.clientWidth >= 500) return;
    const points = path.map(p => worldPosition(run.metro, p, sectorPosition));
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    view.zoom = Math.max(1, Math.min(2.15, width / (right - left + step), height / (bottom - top + cell)));
    view.x = (width - left - right) * view.zoom / 2;
    view.y = (height - top - bottom) * view.zoom / 2;
    constrain();
  };
  const route = (site?: MapSite) => {
    resetPinMode();
    run.setMapTarget(site);
    activeSite = site;
    Object.assign(view, viewDefault());
    frameRoute();
    updateMini();
    paint();
  };
  selector.addEventListener('change', () => route(sites[selector.selectedIndex - 1]));
  for (const control of gateButtons) control.addEventListener('click', () => {
    const site = sites.find(s => s.kind === control.dataset.routeGate);
    route(site === activeSite ? undefined : site);
  });
  heal.addEventListener('click', () => {
    const available = sites.filter(site => site.canHeal);
    const nearest = available.map(site => ({ site, distance: run.mapPath(site).length }))
      .filter(item => item.distance)
      .sort((a, b) => a.distance - b.distance || Number(a.site.kind === 'service') - Number(b.site.kind === 'service'))[0];
    if (nearest) route(nearest.site);
    else routeStatus.textContent = available.length ? 'Путь к лечению ещё не разведан.' :
      sites.some(s => s.kind === 'service' && !s.spent) ? 'Проверь кредиты, питание и охрану сервиса.' : 'В открытых секторах нет доступного лечения.';
  });
  const chooseSector = (p: Point) => {
    const room = roomAt(p);
    if (!room) return;
    const options = sites.filter(site => site.roomId === room.id);
    if (!options.length) {
      routeStatus.textContent = room.name + ' · Нет активных целей';
      return;
    }
    const [cx, cy] = sectorPosition(room.gx, room.gy);
    const x = (p.x - width * (1 - view.zoom) / 2 - view.x) / view.zoom;
    const y = (p.y - height * (1 - view.zoom) / 2 - view.y) / view.zoom;
    const { w, h } = box(room);
    // Badges run right to left. Tapping the body cycles through co-located sites.
    const order = ['service', 'med', 'evac', 'exit', 'merchant', 'clinic', 'event'];
    const badges = options.filter(s => order.includes(s.kind)).sort((a,b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    const badge = y < cy - h / 2 + 23 ? badges[Math.round((cx + w / 2 - 12 - x) / 21)] : undefined;
    const next = badge ?? options[activeSite ? options.indexOf(activeSite) + 1 : 0];
    route(next === activeSite ? undefined : next);
  };
  let contact: Point = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) { dragged = false; contact = { x: event.clientX, y: event.clientY }; }
    else dragged = true;
    pointers.set(event.pointerId, position(event));
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const before = pointers.get(event.pointerId);
    if (!before) return;
    const current = position(event);
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (Math.hypot(event.clientX - contact.x, event.clientY - contact.y) > 4) dragged = true;
    if (other) {
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      if (was > 3) zoom(Math.hypot(current.x - other.x, current.y - other.y) / was,
        { x: (other.x + current.x) / 2, y: (other.y + current.y) / 2 });
    } else if (dragged) {
      view.x += current.x - before.x;
      view.y += current.y - before.y;
      constrain();paint();
    }
    pointers.set(event.pointerId, current);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(name, raw => {
      const event = raw as PointerEvent;
      if (!pointers.delete(event.pointerId)) return;
      if (name !== 'pointerup' || dragged) return;
      const p = position(event);
      if (pinMode) mark(p);
      else chooseSector(p);
    });
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1 / 1.18 : 1.18, position(event));
  }, { passive: false });
  canvas.addEventListener('contextmenu', event => { event.preventDefault(); mark(position(event as PointerEvent)); });
  for (const control of container.querySelectorAll<HTMLButtonElement>('[data-map-zoom]')) {
    control.addEventListener('click', () => {
      if (control.dataset.mapZoom === 'reset') { Object.assign(view, viewDefault()); paint(); }
      else zoom(control.dataset.mapZoom === 'in' ? 1.25 : .8, { x: width / 2, y: height / 2 });
    });
  }
  button.addEventListener('click', () => {
    if (pinMode) resetPinMode();
    else {
      pinMode = true;
      button.setAttribute('aria-pressed', 'true');
      canvas.classList.add('pin-mode');
    }
    status.textContent = pinMode ? 'Коснись открытого сектора.' : 'Установка отметки отменена.';
  });
  container.querySelector('[data-map-clear]')!.addEventListener('click', () => {
    resetPinMode();
    run.pinRoom();
    status.textContent = 'Отметка снята.';
    updateMini();
    paint();
  });
  for (const control of container.querySelectorAll<HTMLButtonElement>('[data-room-pin]')) {
    control.addEventListener('click', () => {
      const room = run.metro.rooms.find(room => room.id === Number(control.dataset.roomPin) && room.discovered);
      if (!room) return;
      run.pinRoom(room.id);
      status.textContent = 'Отметка · ' + room.name;
      resetPinMode();
      updateMini();
      paint();
    });
  }
  canvas.addEventListener('keydown', event => {
    const delta = {ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]}[event.key];
    if (!delta) return;
    event.preventDefault();
    view.x += delta[0];view.y += delta[1];constrain();paint();
  });
  const pinned = run.metro.rooms.find(room => room.id === run.mapPin && room.discovered);
  if (pinned) status.textContent = 'Отметка · ' + pinned.name;
  frameRoute();
  paint();
}
