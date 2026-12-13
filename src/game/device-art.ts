import Phaser from 'phaser';
import type { Loot } from './loot-art';

// One atlas for the entire expedition. Pixel steps are half a world unit,
// matching the architecture and diver. Each row is one mechanism or state.
const controls = { industry: '#ffac50', colony: '#94ff74', network: '#7acbff', anomalies: '#e296ff',
  terminal: '#d49cff', disabled: '#8aadae' };
const rows = ['evac','exit','relay','online','service','spent','offline','med','tech','cache','core',
  'industry','colony','network','anomalies','terminal','disabled'] as const;
type Row = typeof rows[number];
const frames = 7, size = 64;
export const deviceAtlas = 'field-equipment';
const ink = '#060b17', shadow = '#101829', iron = '#233047', plate = '#405470';
const edge = '#7189a2', rim = '#adbdcb', white = '#edffff';

function machine(c: CanvasRenderingContext2D, row: Row, step: number) {
  function box(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function shell(x: number, y: number, w: number, h: number, light = edge, body = plate) {
    box(ink, x + 2, y, w - 4, h);
    box(ink, x, y + 2, w, h - 4);
    box(iron, x + 1, y + 2, w - 2, h - 5);
    box(body, x + 2, y + 2, w - 5, h - 7);
    box(light, x + 3, y + 1, w - 6, 2);
    box(light, x + 1, y + 3, 1, h - 7);
    box(shadow, x + 2, y + h - 5, w - 4, 3);
    box(rim, x + 4, y + 2, Math.min(7, w - 6), 1);
    box('#0a16334a', x + 2, y + Math.floor(h * .6), w - 4, Math.floor(h * .32));
    box('#060916aa', x + w - 4, y + 4, 1, h - 7);
    if (w >= 14) {
      box(white + 'a0', x + 3, y + 3, 1, 1);
      box(ink, x + w - 6, y + 3, 2, 1);
      box(light, x + w - 5, y + 4, 1, 1);
    }
  }
  function grille(x: number, y: number, w: number, n: number) {
    for (let i = 0; i < n; i++) {
      box(ink, x, y + i * 3, w, 2);
      box(edge, x + 1, y + 2 + i * 3, w - 2, 1);
    }
  }
  function led(x: number, y: number, w: number, color: string) {
    box(ink, x - 1, y - 1, w + 2, 5);
    box(color + '25', x - 2, y - 3, w + 4, 9);
    box(color, x, y, w, 3);
    box(white, x + 1, y, w - 2, 1);
  }
  const hatch = row === 'evac' || row === 'exit';
  const service = row === 'service' || row === 'spent' || row === 'offline';
  const relay = row === 'relay' || row === 'online';
  const control = row in controls;
  const w = hatch ? 30 : service || relay || control ? 25 : 22;
  const spill = control ? controls[row as keyof typeof controls] : service ? '#53cfff' :
    row === 'relay' || row === 'exit' || row === 'cache' ? '#ffa951' : row === 'tech' ? '#da86ff' : '#52ffcb';
  if (row !== 'offline' && row !== 'disabled') {
    const glow = c.createRadialGradient(32, 38, 6, 32, 38, 26);
    glow.addColorStop(0, spill + '50');
    glow.addColorStop(1, spill + '00');
    c.fillStyle = glow;
    c.fillRect(0, 0, size, size);
  }
  box('#02061770', 32-w, 44, w*2, 11);
  box('#02061788', 36-w, 53, w*2-8, 4);
  if (hatch || relay || service || control) {
    shell(33-w, 40, 2*w-2, 14, plate, iron);
    for (const x of [34-w, 24+w]) {
      box(edge, x, 47, 6, 2);
      box(shadow, x, 50, 6, 2);
    }
  }
  if (control) {
    shell(15, 26, 34, 24);
    shell(11, 6, 42, 29, edge, iron);
    box(ink, 15, 10, 34, 19);
    box(spill + '19', 16, 11, 32, 17);
    grille(20, 38, 12, 2);
    led(36, 39, 8, spill);
    if (row === 'industry') {
      for (let i = 0; i < 3; i++) {
        const x = 20 + i * 10, y = 12 + (step + i * 4) % 10;
        box(plate, x + 2, 12, 2, 15);
        box(spill, x, y, 6, 5);
      }
    } else if (row === 'colony') {
      for (let i = 0; i < 14; i++) {
        const d = Math.round(7 * Math.sin((i + step * 2) * Math.PI / 7));
        if (i % 3 === 0) box(plate, 32 - Math.abs(d), 12 + i, 2 * Math.abs(d), 1);
        for (const sign of [-1,1]) box(spill, 30 + sign*d, 12 + i, 4, 1);
      }
    } else if (row === 'network') {
      box(spill, 20, 19, 24, 1);
      box(spill, 31, 14, 2, 11);
      for (const [x, y] of [[18,17],[29,12],[29,22],[40,17]]) box(spill, x, y, 5, 5);
      box(white, 20 + step*3, 18, 4, 3);
    } else if (row === 'anomalies') {
      for (let i = -7; i <= 7; i++) for (const side of [-1,1]) box(spill, 31 + side * (7 - Math.abs(i)), 19+i, 3, 1);
      box(white, 30, 18, 4, 3);
    } else if (row === 'terminal') {
      for (let i=0; i<5; i++) box(spill, 19, 13 + i * 3, 12 + i * 5 % 13, 1);
      box(white, 35, 25, 4, 1);
    } else {
      for (let i = 0; i < 6; i++) box(spill, 24 + i, 18 + i, 3, 2);
      for (let i = 0; i < 10; i++) box(spill, 29 + i, 23 - i, 3, 2);
    }
    return;
  }
  if (hatch) {
    const color = row === 'evac' ? '#4bfac3' : '#f29856';
    shell(8, 9, 48, 41);
    shell(11, 6, 42, 12, rim);
    box(ink, 15, 16, 34, 29);
    for (let i = 0; i < 5; i++) {
      box('#112433', 17 + i, 19 + i, 30 - i * 2, 1);
      box('#112433', 17 + i, 19 + i, 1, 21 - i);
      box('#112433', 46 - i, 19 + i, 1, 21 - i);
    }
    const slide = Math.round(14 * step / (frames - 1));
    for (const side of [0, 1]) {
      c.save();
      if (side) { c.translate(64, 0); c.scale(-1, 1); }
      c.beginPath(); c.rect(16, 16, 16, 28); c.clip();
      const x = 16 - slide;
      shell(x, 16, 16, 30, edge, '#34445a');
      box('#202d40', x + 3, 21, 8, 12);
      box(plate, x + 4, 22, 6, 10);
      box(ink, x + 12, 21, 2, 16);
      box(color, x + 12, 23, 1, 11);
      box(edge, x + 4, 36, 5, 1);
      c.restore();
    }
    for (const x of [6, 48]) {
      shell(x, 15, 10, 31);
      led(x + 2, 19, 6, color);
      grille(x + 2, 26, 6, 3);
      box(edge, x + 2, 38, 6, 2);
    }
    led(23, 10, 18, color);
    if (row === 'evac') {
      box(ink, 15, 44, 34, 7);
      box(plate, 16, 44, 32, 2);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) box('#deb269', 16+j*6+i, 49-i, 3, 1);
    }
    return;
  }
  if (service) {
    const off = row === 'offline';
    const color = off ? '#e19d47' : '#40d4ff';
    shell(15, 24, 34, 26);
    for (const x of [10, 44]) {
      shell(x, 23, 10, 25);
      grille(x + 2, 30, 6, 3);
    }
    shell(12, 8, 40, 24, rim);
    box(ink, 15, 12, 34, 16);
    box(off ? '#281d21' : '#073248', 17, 13, 30, 14);
    if (off) {
      for (let i = 0; i < 9; i++) {
        box(color, 26 + i, 15 + i, 3, 2);
        box(color, 34 - i, 15 + i, 3, 2);
      }
    } else {
      box(color, 19, 18, 12, 4);
      if (row === 'service') box(color, 23, 14, 4, 12);
      for (let i = 0; i < 4; i++) box('#57b7d0', 34, 15 + i * 3, 4 + (i*3)%7, 1);
      box('#a2fffe66', 17, 13 + step*2, 30, 2);
    }
    box(ink, 21, 32, 22, 5);
    for (let i=0; i<5; i++) box(i === 4 ? color : edge, 22 + i*4, 33, 3, 2);
    box(shadow, 22, 38, 20, 7);
    if (row === 'service') led(25, 40, 14, '#6dffb6');
    else box(ink, 25, 40, 14, 3);
    return;
  }
  if (relay) {
    const color = row === 'online' ? '#47f3b2' : '#ffae4d';
    for (const x of [10, 44]) {
      box(ink, x+3, 4, 4, 24);
      box(rim, x+4, 5, 1, 19);
      led(x + 2, 6, 6, color);
      shell(x, 21, 10, 27);
      grille(x + 2, 25, 6, 4);
    }
    shell(17, 10, 30, 35, rim);
    box(ink, 20, 14, 24, 19);
    for (let i = 0; i < 9; i++) {
      const h = 2 + Math.round(6 * (1 + Math.cos(i * 1.3 + step * Math.PI * 2 / frames)));
      box(color, 23 + i*2, 31-h, 1, h);
    }
    return;
  }
  if (row === 'core') {
    shell(16, 39, 32, 11);
    led(23, 42, 18, '#65ebff');
    const y = 24 + Math.round(2 * Math.sin(step * Math.PI * 2 / frames));
    for (let i = -11; i <= 11; i++) {
      const span = 12 - Math.abs(i);
      box('#49c5e7', 32-span, y+i, span*2, 1);
      box('#266092', 32, y+i, span, 1);
      box('#dcffff', 32-span, y+i, 2, 1);
    }
    return;
  }
  // Lid rises on its hinges. A dark inner well remains until the pickup completes.
  const medical = row === 'med', tech = row === 'tech';
  const color = medical ? '#57f5a1' : tech ? '#cd8cff' : '#ffb959';
  const lid = 21 - step * 2;
  shell(12, 26, 40, 23, edge, iron);
  box(ink, 15, 28, 34, 10);
  box(color + '50', 17, 30, 30, 6);
  shell(11, lid, 42, 17, medical ? '#bae9d9' : edge, medical ? '#5d878a' : plate);
  for (const x of [16, 43]) {
    box(shadow, x, lid+1, 5, 13); box(edge, x+1, lid+3, 2, 8);
    box(ink, x, 38, 5, 7); box(rim, x+1, 39, 3, 3);
  }
  box(ink, 23, lid+2, 18, 12);
  if (medical) {
    box(color, 30, lid+3, 4, 10);
    box(color, 26, lid+6, 12, 4);
  } else if (tech) {
    box(color, 27, lid+4, 10, 8); box(iron, 29, lid+6, 6, 4);
    for (let j=0; j<3; j++) box(color, 25, lid+5+j*3, 14, 1);
  } else for (let i=0; i<3; i++) for (let j=0; j<7; j++) box(color, 24+i*4+(j>>1), lid+11-j, 2, 1);
  led(27, 40, 10, color);
}

function showFrame(sprite: Phaser.GameObjects.Image, name: Row, step: number) {
  const textures = sprite.scene.textures;
  if (!textures.exists(deviceAtlas)) {
    const atlas = textures.createCanvas(deviceAtlas, size * frames, size * rows.length)!;
    const c = atlas.getContext();
    rows.forEach((row, i) => {
      for (let j = 0; j < frames; j++) {
        const x = j * size, y = i * size;
        c.setTransform(1, 0, 0, 1, x, y);
        machine(c, row, j);
        atlas.add(row + j, 0, x, y, size, size);
      }
    });
    atlas.setFilter(Phaser.Textures.FilterMode.NEAREST);
    atlas.refresh();
  }
  const frame = name + step;
  if (sprite.texture.key !== deviceAtlas || sprite.frame.name !== frame) {
    sprite.setTexture(deviceAtlas, frame).setScale(.5);
  }
}

export function paintDevice(item: Loot, step = 0) {
  if (item.device) showFrame(item.sprite, item.device, step);
}

export function paintControl(sprite: Phaser.GameObjects.Image, kind: 'industry' | 'colony' | 'network' | 'anomalies',
    ready: boolean, phase: number) {
  showFrame(sprite, ready ? kind : 'disabled', ready ? deviceFrame(phase % 1) : 0);
}

export function deviceState(item: Loot, spent: boolean, offline: boolean): Row | undefined {
  switch (item.kind) {
    case 'event':
      if (item.frame === 'terminal') return item.used ? 'disabled' : 'terminal';
      break;
    case 'service': return offline ? 'offline' : spent ? 'spent' : 'service';
    case 'relay': return item.used ? 'online' : 'relay';
    case 'exit': case 'evac': case 'cache': case 'tech': case 'med': case 'core': return item.kind;
  }
}

export const deviceFrame = (progress: number) => Math.min(frames - 1, Math.max(0, Math.floor(progress * frames)));
export type DeviceState = Row;
