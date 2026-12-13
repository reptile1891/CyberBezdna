import Phaser from 'phaser';
import { depthsArt } from './data/descent';
import { MAP_H, MAP_W, randomFrom, TILE, type Metro, type Point } from './world';

type Ink = CanvasRenderingContext2D;
const W = 1024, H = 768;

function glow(c: Ink, x: number, y: number, r: number, color: string, alpha: number) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color + '00');
  c.globalAlpha = alpha;
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = 1;
}

// These two planes are drawn once, without consuming the expedition's random stream.
function skyline(c: Ink, world: Metro) {
  const b = world.biome;
  const { light, accent } = depthsArt[b];
  const rand = randomFrom(world.seed ^ 0x1742db1);
  const roll = (n: number) => Math.floor(rand() * n);
  c.fillStyle = '#050915';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 36; i++) glow(c, roll(W), roll(H), 75 + roll(96), light, .14);
  if (b === 'zero') {
    // Portions of huge concentric structures suspended below the broken platforms.
    for (let i = 0; i < 7; i++) {
      const x = 170 + roll(W - 340), y = 110 + roll(H - 220), r = 43 + roll(96);
      glow(c, x, y, r, light, .27);
      for (let j = 0; j < 5; j++) {
        c.strokeStyle = j % 2 ? '#070920' : light + '61';
        c.lineWidth = j % 2 ? 5 : 1;
        c.setLineDash(j === 4 ? [2, 5] : [60 + roll(78), 6 + roll(21)]);
        c.beginPath();
        c.ellipse(x, y, r + j * 4, (r + j * 4) * .68, -.3, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.setLineDash([]);
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = i % 5 ? '#b293fe55' : '#f5cbef99';
      c.fillRect(roll(W), roll(H), 1, 1);
    }
    return;
  }
  for (let x = 0; x < W;) {
    const w = 12 + roll(34);
    const tone = rand() < .72 ? light : accent;
    const floor = 6 + roll(9);
    for (let y = -roll(60); y < H;) {
      const h = 36 + roll(108);
      c.fillStyle = '#060b17c9';
      c.fillRect(x, y, w, h);
      c.fillStyle = tone + '48';
      c.fillRect(x, y, 1, h);
      c.fillRect(x + 2, y + 1, w - 4, 1);
      if (b === 'slums' || b === 'data') {
        // Apartment windows become dense, cold rows of server lights below the city.
        const stride = b === 'slums' ? floor : 4;
        for (let j = y + 5; j < y + h - 4; j += stride) {
          for (let k = x + 3; k < x + w - 4; k += 5) {
            if (rand() > (b === 'slums' ? .37 : .17)) continue;
            c.fillStyle = tone + (rand() < .17 ? 'b8' : '5c');
            c.fillRect(k, j, 3, b === 'slums' ? 3 : 1);
          }
        }
        if (b === 'data') {
          c.fillStyle = tone + '72';
          c.fillRect(x + w - 3, y + 4, 1, h - 9);
        }
        if (b === 'slums' && rand() < .45) {
          glow(c, x + 4, y + 14, 21, tone, .48);
          c.fillStyle = tone + '80';
          c.fillRect(x + 2, y + 6, 4, 18);
        }
      } else {
        for (let k = x + 4; k < x + w - 4; k += 6) {
          c.fillStyle = '#172133';
          c.fillRect(k, y + 2, 2, h - 6);
        }
        for (let j = y + 7; j < y + h - 4; j += floor) {
          c.fillStyle = '#030818';
          c.fillRect(x, j, w, 3);
        }
        if (b === 'iron') {
          glow(c, x + w / 2, y + h, w, light, .55);
          c.fillStyle = accent + '7a';
          c.fillRect(x + 2, y + h - 2, w - 4, 2);
        }
      }
      y += h + 4 + roll(12);
    }
    x += w + 3 + roll(12);
  }
  for (let i = 0; i < 16; i++) {
    const x = roll(W), y = roll(H);
    glow(c, x, y, 90 + roll(74), i % 3 ? light : accent, .18);
  }
}

function infrastructure(c: Ink, world: Metro) {
  const b = world.biome;
  const { light, accent } = depthsArt[b];
  const rand = randomFrom(world.seed ^ 0x23a47c8);
  const roll = (n: number) => Math.floor(rand() * n);
  if (b === 'zero') {
    for (let i = 0; i < 215; i++) {
      const x = roll(W), y = roll(H), s = 2 + roll(12);
      c.fillStyle = '#09091b';
      c.fillRect(x, y, s, s * 2);
      c.fillStyle = light + 'a0';
      c.fillRect(x, y, 1, s * 2);
      c.fillStyle = accent + '70';
      c.fillRect(x, y, s, 1);
    }
    return;
  }
  for (let y = 10; y < H; y += 86 + roll(48)) {
    c.fillStyle = '#040814';
    c.fillRect(0, y, W, 8);
    c.fillStyle = light + '50';
    c.fillRect(0, y, W, 1);
    for (let x = 0; x < W; x += 16) {
      c.fillStyle = '#142031';
      c.fillRect(x, y + 2, 3, 5);
      if (b === 'metro') {
        c.fillStyle = '#020612';
        c.fillRect(x, y + 8, 3, 14);
        c.fillStyle = '#243347';
        c.fillRect(x, y + 18, 16, 2);
      }
    }
    for (let x = roll(65); x < W; x += 68 + roll(95)) {
      glow(c, x, y + 6, 15, light, .43);
      c.fillStyle = accent + 'cc';
      c.fillRect(x, y + 5, 6, 1);
    }
  }
  const span = b === 'data' ? 68 : 98;
  for (let x = roll(40); x < W; x += span + roll(75)) {
    const width = 8 + roll(18);
    c.fillStyle = '#040914';
    c.fillRect(x, 0, width, H);
    c.fillStyle = light + '43';
    c.fillRect(x, 0, 1, H);
    c.fillRect(x + width - 3, 0, 1, H);
    for (let y = 0; y < H; y += 28) {
      c.fillStyle = '#121a2a';
      c.fillRect(x - 2, y, width + 4, 4);
      if (b === 'data' || b === 'iron') {
        c.fillStyle = light + '80';
        c.fillRect(x + 3, y + 5, 1, 21);
      }
    }
    for (let y = roll(75); y < H; y += 92 + roll(53)) {
      const d = 13 + roll(50);
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(x, y + i * 2);
        c.quadraticCurveTo(x + span / 2, y + d + i * 9, x + span + 68, y - 15);
        c.strokeStyle = b === 'rot' ? '#082523' : '#030613';
        c.lineWidth = i + 1;
        c.stroke();
      }
    }
  }
  if (b === 'rot') {
    for (let i = 0; i < 130; i++) {
      const x = roll(W), y = roll(H);
      glow(c, x, y, 22 + roll(29), light, .22);
      for (let j = 0; j < 8; j++) {
        const u = x + roll(17), v = y + roll(22);
        c.fillStyle = '#071a1c';
        c.beginPath(); c.ellipse(u, v, 3, 7, .3, 0, 2 * Math.PI); c.fill();
        c.fillStyle = accent + '8a';
        c.fillRect(u, v - 4, 2, 2);
      }
    }
  }
}

function undercroft(c: Ink, world: Metro, art: number[][]) {
  // Solid backing keeps distant light out of dim, unexplored tiles.
  const unit = TILE / 2;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (art[y][x] < 0) continue;
    const u = x * unit, v = y * unit;
    c.fillStyle = '#070a14';
    c.fillRect(u, v, unit, unit);
    if (art[y + 1]?.[x] >= 0) continue;
    const drop = unit + (x % 5 === 0 ? 8 : 3);
    c.fillStyle = '#050819ed';
    c.fillRect(u, v + unit, unit, drop);
    c.fillStyle = '#182033';
    c.fillRect(u + 1, v + unit, 2, drop - 2);
    c.fillStyle = depthsArt[world.biome].light + '38';
    c.fillRect(u, v + unit + 1, unit - 1, 1);
  }
}

export class Descent {
  private readonly far: Phaser.GameObjects.Image;
  private readonly near: Phaser.GameObjects.Image;
  private readonly shade: Phaser.GameObjects.Image;
  private readonly drift: Phaser.GameObjects.Graphics;
  private lastTick = -1;

  constructor(scene: Phaser.Scene, private readonly world: Metro, tiles: number[][]) {
    const keys: string[] = [];
    const plane = (name: string, depth: number, width: number, height: number, paint: (c: Ink, world: Metro) => void) => {
      const key = 'descent:' + name;
      const tex = scene.textures.createCanvas(key, width, height)!;
      paint(tex.getContext(), world);
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      tex.refresh();
      keys.push(key);
      return scene.add.image(0, 0, key).setDepth(depth).setScale(2);
    };
    this.far = plane('sky', -4, W, H, skyline);
    this.near = plane('span', -3, W, H, infrastructure);
    this.drift = scene.add.graphics().setDepth(-2);
    plane('rim', -1, MAP_W * TILE / 2, MAP_H * TILE / 2, c => undercroft(c, world, tiles)).setOrigin(0);
    const art = depthsArt[world.biome];
    // Shade the floor and scenery only. Actors, warnings, signs and items render above it.
    this.shade = plane('falloff', 3.8, 320, 320, c => {
      const gradient = c.createRadialGradient(160, 160, 0, 160, 160, 160);
      gradient.addColorStop(0, '#9edcff1c');
      gradient.addColorStop(.055, '#68c6ff0b');
      gradient.addColorStop(.105, '#07102300');
      gradient.addColorStop(art.reach / 520, 'rgba(3,5,20,' + art.shade + ')');
      c.fillStyle = gradient;
      c.fillRect(0, 0, 320, 320);
    }).setDisplaySize(1040, 1040);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const key of keys) scene.textures.remove(key);
    });
  }

  update(player: Point, time: number, reduced: boolean) {
    const cx = MAP_W * TILE / 2, cy = MAP_H * TILE / 2;
    const dx = reduced ? 0 : player.x - cx, dy = reduced ? 0 : player.y - cy;
    const camera = this.shade.scene.cameras.main;
    const span = camera.width / camera.zoom;
    // Let distant windows read as points of light even on a zoomed-in phone.
    const scale = Math.max(1, (span + 340) / W);
    this.far.setScale(reduced ? 2 : scale);
    this.near.setScale(reduced ? 2 : Math.max(1.5, (span + 900) / W));
    this.far.setPosition(Math.round(cx + dx * .78), Math.round(cy + dy * .78));
    this.near.setPosition(Math.round(cx + dx * .41), Math.round(cy + dy * .41));
    this.shade.setPosition(player.x, player.y).setAlpha(reduced ? .55 : 1);
    const ink = this.drift;
    ink.setVisible(!reduced);
    const tick = Math.floor(time * 12);
    if (reduced || tick === this.lastTick) return;
    this.lastTick = tick;
    const biome = this.world.biome;
    const color = parseInt(depthsArt[biome].accent.slice(1), 16);
    const upward = biome === 'iron' || biome === 'rot' || biome === 'zero';
    ink.clear().setPosition(this.near.x - W, this.near.y - H);
    const speed = biome === 'slums' ? 8 : biome === 'data' ? 5 : 1;
    for (let i = 0; i < 540; i++) {
      const x = (i * 193 + (i % 7) * 31) % (2 * W);
      const offset = (i * 83 + tick * speed * (1 + i % 3)) % (2 * H);
      const y = upward ? 2 * H - offset : offset;
      if (Math.abs(x + ink.x - player.x) > 540 || Math.abs(y + ink.y - player.y) > 310) continue;
      ink.fillStyle(color, .2 + (i % 4) * .1).fillRect(x, y, 1, speed);
    }
  }
}
