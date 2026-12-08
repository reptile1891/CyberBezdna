import type Phaser from 'phaser';
import type { Point } from './world';

export type EffectsLevel = 'reduced' | 'balanced' | 'full';

interface Particle {
  sprite: Phaser.GameObjects.Image;
  left: number;
  duration: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  turn: number;
  opacity: number;
}

const DECORATIVE_LIMITS = { reduced: 37, balanced: 70, full: 92 };
const DECORATIVE_COUNT = DECORATIVE_LIMITS.full;

export class Effects {
  private readonly pool: Particle[];
  level: EffectsLevel = 'balanced';
  light = false;

  constructor(scene: Phaser.Scene, private readonly metroPilot = false) {
    // Reserve slots for hostile lasers and large warning markers.
    this.pool = Array.from({ length: 108 }, () => ({
      sprite: scene.add.image(0, 0, 'effects', 'spark').setVisible(false).setDepth(11),
      left: 0, duration: 0, vx: 0, vy: 0, size: 1, endSize: 1, turn: 0, opacity: 1
    }));
  }

  get strength() {
    return this.light || this.level === 'reduced' ? 0.4 : this.level === 'full' ? 1 : 0.72;
  }

  private add(point: Point, frame: string, color: number, duration: number, size: number,
    endSize = size, priority = false, atlas = 'effects') {
    const start = priority ? DECORATIVE_COUNT : 0;
    const end = priority ? this.pool.length : DECORATIVE_LIMITS[this.light ? 'reduced' : this.level];
    for (let i = start; i < end; i++) {
      const particle = this.pool[i];
      if (particle.left > 0) continue;
      particle.left = particle.duration = duration;
      particle.size = size;
      particle.endSize = endSize;
      particle.turn = particle.vx = particle.vy = 0;
      particle.opacity = 1;
      particle.sprite.setTexture(atlas, frame).setPosition(Math.round(point.x), Math.round(point.y)).setTint(color)
        .setAlpha(1).setRotation(0).setScale(size).setDepth(priority ? 16 : 11).setVisible(true);
      return particle;
    }
  }

  burst(point: Point, color: number, count: number, speed = 62, direction?: number) {
    count = Math.ceil(count * this.strength);
    for (let i = 0; i < count; i++) {
      const angle = direction === undefined ? Math.random() * Math.PI * 2 : direction + (Math.random() - 0.5) * 1.6;
      const rate = (0.25 + Math.random() * 0.75) * speed;
      const spark = this.add(point, 'spark', color, 0.10 + Math.random() * 0.17, 0.7 + Math.random() * 0.45, 0.3);
      if (!spark) return;
      spark.vx = Math.cos(angle) * rate;
      spark.vy = Math.sin(angle) * rate;
    }
  }

  muzzle(point: Point, angle: number, flash: string, color: number, scale: number, sparks: number) {
    const flare = this.add(point, flash, color, 0.082, scale, scale * 0.65);
    if (flare) {
      flare.sprite.setRotation(angle).setDepth(15);
      flare.opacity = 0.68 + this.strength * 0.32;
    }
    this.burst(point, color, sparks, 95, angle);
  }

  impact(point: Point, color: number, direction?: number) {
    this.add(point, 'flash-cross', color, 0.105, 0.67, 0.42)?.sprite.setRotation(direction ?? 0);
    this.burst(point, color, 6, 90, direction);
  }

  beam(from: Point, to: Point, color: number, duration = 0.13, width = 1.4, priority = false) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const beam = this.add({ x: from.x + dx / 2, y: from.y + dy / 2 }, 'spark', color, duration, width, width, priority);
    if (!beam) return;
    beam.sprite.setTexture('__WHITE').setRotation(Math.atan2(dy, dx)).setDisplaySize(Math.hypot(dx, dy), width);
    beam.size = -1;
  }

  arc(from: Point, to: Point) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const zap = { x: from.x + dx * 0.47 - dy * 0.13, y: from.y + dy * 0.47 + dx * 0.13 };
    this.beam(from, zap, 0xacffff, 0.15, 1.6);
    this.beam(zap, to, 0x53cfff, 0.18, 1.5);
    this.burst(to, 0xa4ffff, 5);
  }

  ring(point: Point, color: number, radius: number, duration = 0.30) {
    this.add(point, 'ripple', color, duration, Math.min(0.7, radius / 37), radius / 22);
  }

  field(point: Point, color: number, radius: number, duration: number, priority = false) {
    this.add(point, 'ripple', color, duration, radius / 22, radius / 22, priority);
    this.add(point, 'orb', color, duration, 1.3, 0.5);
  }

  wreck(point: Point, angle: number, color: number, heavy: boolean) {
    this.add(point, 'flash-plasma', color, 0.24, heavy ? 1.1 : 0.75, heavy ? 2.7 : 1.35);
    this.ring(point, color, heavy ? 42 : 22);
    this.burst(point, color, heavy ? 19 : 10, heavy ? 125 : 96);
    for (let i = 0; i < Math.floor((heavy ? 7 : 4) * this.strength); i++) {
      const fling = angle + i * 2.4;
      const metal = this.add(point, 'fragment', color, 0.44, 1, 0.55);
      if (!metal) break;
      metal.vx = Math.cos(fling) * 52;
      metal.vy = Math.sin(fling) * 52;
      metal.turn = 5 * (i % 2 ? 1 : -1);
    }
  }

  afterimage(point: Point, angle: number, scale: number) {
    const density = this.metroPilot ? .5 : 1;
    const facing = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    const frame = this.metroPilot ? `diver-body-${facing}-dash/1` : 'pilot';
    const trail = this.add(point, frame, 0x57dbf4, this.strength > 0.5 ? 0.18 : 0.11,
      scale * density, scale * density, false, this.metroPilot ? 'metro-pilot-diver' : 'actors');
    if (trail) {
      trail.sprite.setRotation(this.metroPilot ? 0 : angle).setDepth(8);
      trail.opacity = 0.44 * this.strength;
    }
  }

  update(dt: number) {
    for (const particle of this.pool) {
      if (particle.left <= 0) continue;
      particle.left -= dt;
      const sprite = particle.sprite;
      if (particle.left <= 0) { sprite.setVisible(false); continue; }
      const fraction = particle.left / particle.duration;
      sprite.setAlpha(fraction * 0.96 * particle.opacity);
      sprite.x += particle.vx * dt;
      sprite.y += particle.vy * dt;
      sprite.rotation += particle.turn * dt;
      if (particle.size >= 0) sprite.setScale(particle.endSize + (particle.size - particle.endSize) * fraction);
    }
  }

  get count() {
    return this.pool.reduce((count, item) => count + Number(item.left > 0), 0);
  }
}
