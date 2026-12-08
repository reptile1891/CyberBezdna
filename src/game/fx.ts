import Phaser from 'phaser';
import type { Point } from './world';

interface Particle {
  sprite: Phaser.GameObjects.Image;
  left: number;
  duration: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
}

export class Effects {
  private readonly pool: Particle[];
  light = false;

  constructor(scene: Phaser.Scene) {
    this.pool = Array.from({ length: 108 }, () => ({
      sprite: scene.add.image(0, 0, 'effects', 'spark').setVisible(false).setDepth(15),
      left: 0, duration: 0, vx: 0, vy: 0, size: 1, endSize: 1
    }));
  }

  private add(point: Point, texture: string, color: number, duration: number, size: number, endSize = size) {
    const particle = this.pool.find(item => item.left <= 0);
    if (!particle) return;
    Object.assign(particle, { left: duration, duration, size, endSize, vx: 0, vy: 0 });
    (texture === 'actors' ? particle.sprite.setTexture('actors', 'pilot') :
      particle.sprite.setTexture('effects', texture)).setPosition(point.x, point.y).setTint(color)
      .setAlpha(1).setRotation(0).setScale(size).setVisible(true);
    return particle;
  }

  burst(point: Point, color: number, count: number, speed = 62) {
    if (this.light) count = Math.ceil(count / 2);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rate = (0.25 + Math.random() * 0.75) * speed;
      const spark = this.add(point, 'spark', color, 0.12 + Math.random() * 0.18, 0.6 + Math.random() * 0.4, 0.3);
      if (!spark) return;
      spark.vx = Math.cos(angle) * rate;
      spark.vy = Math.sin(angle) * rate;
    }
  }

  beam(from: Point, to: Point, color: number, duration = 0.13, width = 1.4) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const beam = this.add({ x: from.x + dx / 2, y: from.y + dy / 2 }, 'spark', color, duration, width);
    if (!beam) return;
    beam.sprite.setTexture('__WHITE').setRotation(Math.atan2(dy, dx)).setDisplaySize(Math.hypot(dx, dy), width);
    beam.size = -1;
  }

  ring(point: Point, color: number, radius: number, duration = 0.30) {
    this.add(point, 'ripple', color, duration, Math.min(0.7, radius / 37), radius / 22);
  }

  field(point: Point, color: number, radius: number, duration: number) {
    this.add(point, 'ripple', color, duration, radius / 22);
    this.add(point, 'orb', color, duration, 1.3, 0.5);
  }

  afterimage(point: Point, angle: number, scale: number) {
    if (this.light) return;
    this.add(point, 'actors', 0x28cfe8, 0.15, scale)?.sprite.setRotation(angle);
  }

  update(dt: number) {
    for (const particle of this.pool) {
      if (particle.left <= 0) continue;
      particle.left -= dt;
      const sprite = particle.sprite;
      if (particle.left <= 0) { sprite.setVisible(false); continue; }
      const fraction = particle.left / particle.duration;
      sprite.setAlpha(fraction * 0.95);
      sprite.x += particle.vx * dt;
      sprite.y += particle.vy * dt;
      if (particle.size >= 0) sprite.setScale(particle.endSize + (particle.size - particle.endSize) * fraction);
    }
  }

  get count() {
    return this.pool.reduce((count, item) => count + Number(item.left > 0), 0);
  }
}
