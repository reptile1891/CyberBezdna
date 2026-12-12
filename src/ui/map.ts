import { inRoom, SECTOR_H, SECTOR_W, TILE } from '../game/world';
import type { Metro, Point, Room } from '../game/world';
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
  const { width, height } = canvas;
  const cell = Math.min(width, height) / 4.65;
  const ox = (width - cell * 3) / 2, oy = (height - cell * 3) / 2;
  return { cell, position: (x: number, y: number) => [ox + x * cell, oy + y * cell] as const };
}

function worldPosition(metro: Metro, point: Point, position: ReturnType<typeof layout>['position']) {
  const start = metro.entry;
  return position(start.gx + (point.x / TILE - start.x - .5) / SECTOR_W,
    start.gy + (point.y / TILE - start.y - .5) / SECTOR_H);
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
  if (size > 5 && shape !== 'pin') {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + Math.round(size * 1.5) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(({ relay: 'Р', event: '!', landmark:'Ш', service: 'Т', clinic: '+', exit: '↥', entry: '↧' })[shape] ?? '', x, y);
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

export function drawMap(canvas: HTMLCanvasElement, metro: Metro, player: Point, large = false,
  serviceRooms: readonly number[] = [], facilities: readonly Facility[] = [], events: readonly ExpeditionEvent[] = [], pin?: number, view = viewDefault(), path: readonly Point[] = []) {
  const ctx = canvas.getContext('2d')!;
  const width = canvas.width;
  const height = canvas.height;
  const { cell, position } = layout(canvas);
  const rooms = metro.rooms.filter(room => room.discovered);
  const mapPoint = (p: Point) => worldPosition(metro, p, position);
  const current = currentRoom(metro, player);
  const exits = current ? visibleExits(metro, current) : [];
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width * (1 - view.zoom) / 2 + view.x, height * (1 - view.zoom) / 2 + view.y);
  ctx.scale(view.zoom, view.zoom);
  ctx.lineWidth = large ? 2 : 1;
  for (const room of rooms) {
    for (const nextId of room.neighbors) {
      const next = metro.rooms.find(candidate => candidate.id === nextId)!;
      if (next.discovered ? next.id < room.id : next.kind === 'secret') continue;
      const reach = next.discovered ? 1 : 0.52;
      const highlighted = room === current || next === current;
      ctx.strokeStyle = highlighted ? '#83e7f2' : next.discovered ? '#3d5267' : '#8195aa';
      ctx.lineWidth = highlighted ? (large ? 3 : 1.5) : (large ? 2 : 1);
      ctx.setLineDash(next.discovered ? [] : large ? [5, 4] : [2, 1]);
      ctx.beginPath();
      ctx.moveTo(...position(room.gx, room.gy));
      ctx.lineTo(...position(room.gx + (next.gx - room.gx) * reach, room.gy + (next.gy - room.gy) * reach));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.lineWidth = large ? 2 : 1;
  for (const room of rooms) {
    const [x, y] = position(room.gx, room.gy);
    const w = cell * room.width / 38;
    const h = cell * room.height / 26;
    const color = room.kind === 'entry' ? '#46ff91' : room.kind === 'boss' ? '#ff438e' :
      room.kind === 'secret' ? '#b689ff' : room.cleared ? (metro.biome === 'zero' ? '#e5bcff' : metro.biome === 'data' ? '#b7afff' : metro.biome === 'rot' ? '#a4f674' : metro.biome === 'iron' ? '#f5ae60' : metro.biome === 'slums' ? '#b18bff' : '#00cde1') : '#ffb629';
    ctx.fillStyle = color + '30';
    ctx.strokeStyle = color;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    if (large) {
      ctx.fillStyle = color;
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(room.id.toString().padStart(2, '0'), x - w / 2 + 4, y + h / 2 - 5);
    }
    const mark = large ? 8 : 2.8;
    if (room.kind === 'entry' || room.kind === 'boss') {
      marker(ctx, room.kind === 'entry' ? 'entry' : 'exit', x - w / 2 + mark, y + h / 2 - mark, mark,
        room.kind === 'entry' ? '#83fec3' : '#f392b4');
    }
    if (serviceRooms.includes(room.id)) marker(ctx, 'service', x + w / 2 - mark, y - h / 2 + mark, mark, '#69a5ff');
    for (const [index, site] of facilities.filter(site => site.roomId === room.id).entries()) {
      marker(ctx, site.kind, x - w / 2 + mark + index * (mark * 2 + 3), y - h / 2 + mark, mark,
        site.kind === 'merchant' ? '#ffd670' : '#ff84bd');
    }
    if (events.some(site => site.roomId === room.id && site.phase !== 'done')) {
      marker(ctx, 'event', x + w / 2 - mark, y + h / 2 - mark, mark, '#dbb9ff');
    }
    if (room.landmark) marker(ctx,'landmark',x-w/2+mark,y-h/2+mark,mark,'#ffd3a0');
    if (pin === room.id) marker(ctx, 'pin', x, y - h / 2 - mark * .6, mark, '#f2feff');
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
  // The beacon gives one position, never the floor plan or links of an unseen room.
  for(const room of metro.rooms) {
    if (!room.rescue) continue;
    const [x,y]=position(room.gx,room.gy);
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
    const [x,y] = position(signal.gx, signal.gy);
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
      const px = x + dx * (cell * current.width / 76 + size);
      const py = y + dy * (cell * current.height / 52 + size);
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
    marker(ctx, 'relay', x, y, large ? 9 : 3.4, room.relay === 'online' ? '#46ff91' : '#ffb629');
  }
  for (const room of metro.rooms) {
    if (room.shiftNode === undefined) continue;
    const [cx, cy] = position(room.gx, room.gy);
    const radius = large ? 7 : 3.2;
    const x = cx + cell * .24, y = cy - cell * .21;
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
  const [x, y] = mapPoint(player);
  ctx.fillStyle = '#f2feff';
  ctx.fillRect(x - 2, y - 2, 4, 4);
  ctx.restore();
}

interface MapRun {
  metro: Metro;
  player: Point;
  serviceRooms: readonly number[];
  facilities: readonly Facility[];
  eventSites: readonly ExpeditionEvent[];
  routeGate?: 'entry' | 'boss';
  setGateRoute: (gate?: 'entry' | 'boss') => void;
  gatePath: () => Point[];
  mapPin?: number;
  pinRoom: (id?: number) => void;
}

export function linkMap(container: HTMLElement, run: MapRun, updateMini: () => void) {
  const canvas = container.querySelector<HTMLCanvasElement>('.full-map')!;
  const view = viewDefault();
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
    const path = run.gatePath();
    const gateName = run.routeGate === 'entry' ? 'эвакуации' : 'спуска';
    routeStatus.textContent = !run.routeGate ? 'Выбери шлюз на карте для прокладки пути.' :
      !path.length ? 'Путь к шлюзу ' + gateName + ' не разведан.' :
      path.length < 2 ? 'Ты у шлюза ' + gateName + '.' : 'Золотая линия ведёт к шлюзу ' + gateName + '.';
    for (const control of gateButtons) control.setAttribute('aria-pressed', String(control.dataset.routeGate === run.routeGate));
    drawMap(canvas, run.metro, run.player, true, run.serviceRooms, run.facilities, run.eventSites, run.mapPin, view, path);
    canvas.dataset.zoom = String(view.zoom);
  };
  const constrain = () => {
    const guard = (value: number, size: number) => Math.max(-size * view.zoom * .47, Math.min(size * view.zoom * .47, value));
    view.x = guard(view.x, canvas.width);
    view.y = guard(view.y, canvas.height);
  };
  function zoom(factor: number, at: Point) {
    const before = view.zoom;
    view.zoom = Math.max(.85, Math.min(3.2, view.zoom * factor));
    const dx = at.x - canvas.width / 2, dy = at.y - canvas.height / 2;
    view.x = dx - (dx - view.x) * view.zoom / before;
    view.y = dy - (dy - view.y) * view.zoom / before;
    constrain();
    paint();
  }
  const position = (event: PointerEvent | WheelEvent) => {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height };
  };
  const roomAt = (p: Point) => {
    const { cell, position } = layout(canvas);
    const ox = canvas.width * (1 - view.zoom) / 2 + view.x, oy = canvas.height * (1 - view.zoom) / 2 + view.y;
    const x = (p.x - ox) / view.zoom, y = (p.y - oy) / view.zoom;
    return run.metro.rooms.find(room => {
      if (!room.discovered) return false;
      const [rx, ry] = position(room.gx, room.gy);
      return Math.abs(x - rx) <= cell * room.width / 76 && Math.abs(y - ry) <= cell * room.height / 52;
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
    const path = run.gatePath();
    if (!path.length || canvas.clientWidth >= 500) return;
    const { position, cell } = layout(canvas);
    const points = path.map(p => worldPosition(run.metro, p, position));
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    view.zoom = Math.max(1, Math.min(3.2, canvas.width / (right - left + cell), canvas.height / (bottom - top + cell)));
    view.x = (canvas.width - left - right) * view.zoom / 2;
    view.y = (canvas.height - top - bottom) * view.zoom / 2;
    constrain();
  };
  const toggleRoute = (gate: 'entry' | 'boss') => {
    resetPinMode();
    run.setGateRoute(run.routeGate === gate ? undefined : gate);
    frameRoute();
    updateMini();
    paint();
  };
  for (const control of gateButtons) control.addEventListener('click', () =>
    toggleRoute(control.dataset.routeGate === 'entry' ? 'entry' : 'boss'));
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
      else {
        const room = roomAt(p);
        if (room?.kind === 'entry' || room?.kind === 'boss') toggleRoute(room.kind);
      }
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
      else zoom(control.dataset.mapZoom === 'in' ? 1.25 : .8, { x: canvas.width / 2, y: canvas.height / 2 });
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
