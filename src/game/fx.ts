import Phaser from 'phaser';
import { shotArt } from './combat-art';
import type { WeaponId } from './catalog';
import type { EnemyMaterial } from './enemy-look';
import { weaponFeel } from './weapon-feel';
import type { Point } from './world';

export type EffectsLevel = 'reduced' | 'balanced' | 'full';

interface Particle {
  sprite: Phaser.GameObjects.Image;
  left: number;
  duration: number;
  vx: number;
  vy: number;
  gravity: number;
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
  flashes = true;

  constructor(scene: Phaser.Scene, private readonly metroPilot = false) {
    // Reserve slots for hostile lasers and large warning markers.
    this.pool = Array.from({ length: 108 }, () => ({
      sprite: scene.add.image(0, 0, 'effects', 'spark').setVisible(false).setDepth(11),
      left: 0, duration: 0, vx: 0, vy: 0, gravity: 0, size: 1, endSize: 1, turn: 0, opacity: 1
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
      particle.turn = particle.vx = particle.vy = particle.gravity = 0;
      particle.opacity = 1;
      particle.sprite.setTexture(atlas, frame).setPosition(Math.round(point.x), Math.round(point.y)).setTint(color)
        .setAlpha(1).setBlendMode(Phaser.BlendModes.NORMAL).setRotation(0).setScale(size).setDepth(priority ? 16 : 11).setVisible(true);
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
    if (!this.flashes) { this.burst(point, color, 2, 65, angle); return; }
    const flare = this.add(point, flash, color, 0.082, scale, scale * 0.65);
    if (flare) {
      flare.sprite.setRotation(angle).setDepth(15);
      flare.opacity = 0.68 + this.strength * 0.32;
    }
    this.burst(point, color, sparks, 95, angle);
  }

  shot(point: Point, angle: number, gun: WeaponId, serial: number) {
    const art = shotArt[gun];
    const feel = weaponFeel[gun];
    const duration = Math.min(.13, .045 + feel.settle * .28);
    if (!this.flashes) this.burst(point, art.color, 2, 64, angle);
    else if (feel.flash === 'cone' || feel.flash === 'cross') {
      this.muzzle(point, angle, art.flash, art.color, art.scale, art.sparks);
    } else {
      const size = .66 * art.scale;
      const retract = feel.flash === 'inward';
      const flare = this.add(point, feel.flash, art.color, duration, retract ? size * 1.32 : size,
        retract ? size * .35 : size * 1.25, false, 'living-effects');
      if (flare) {
        flare.sprite.setRotation(angle).setDepth(14);
        flare.opacity = .85;
      }
      if (art.sparks >= 4) this.burst(point, art.color, art.sparks - 2, feel.flash === 'spit' ? 45 : 78, angle);
    }
    const fast = feel.settle < .105;
    if (this.flashes && !this.light && this.level !== 'reduced' && (!fast || serial % 3 === 1)) {
      this.glow(point, art.color, art.scale, duration * 1.55, .50);
    }
    if (feel.casing && (!fast || serial % 2 === 1) && this.level !== 'reduced') {
      const shell = feel.casing === 'shell';
      const barrel = { x: point.x - Math.cos(angle) * 7, y: point.y - Math.sin(angle) * 7 };
      const casing = this.add(barrel, 'casing', shell ? 0xf38f73 : 0xe9c27d, shell ? .48 : .34,
        shell ? .77 : .49, .43, false, 'living-effects');
      if (casing) {
        casing.vx = Math.cos(angle + 1.8) * 68;
        casing.vy = Math.sin(angle + 1.8) * 68;
        casing.turn = shell ? 12 : 19;
        casing.sprite.setRotation(angle).setDepth(8);
      }
    }
  }

  private glow(point: Point, color: number, size: number, duration: number, opacity: number) {
    const glow = this.add(point, 'local-light', color, duration, size, size * 1.15);
    if (!glow) return;
    glow.opacity = opacity;
    glow.sprite.setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setAlpha(opacity);
  }

  shotImpact(point: Point, direction: number | undefined, material: EnemyMaterial, gun?: WeaponId, guarded = false) {
    const art = gun && shotArt[gun];
    const style = gun && weaponFeel[gun].tracer;
    const color = guarded ? 0xffdc84 : material === 'organic' ? 0xd96d89 :
      material === 'signal' ? 0xaa9bff : material === 'flight' ? 0x9fe5ed : 0xe7c394;
    if (guarded) {
      this.add(point, 'halo', color, .17, .50, .92, false, 'living-effects')?.sprite.setRotation(direction ?? 0);
    } else if (material === 'organic') {
      this.add(point, 'spit', color, .18, .48, .82, false, 'living-effects')?.sprite.setRotation(direction ?? 0);
    } else if (material === 'signal') {
      this.add(point, 'split', color, .20, .52, .94, false, 'living-effects')?.sprite.setRotation(direction ?? 0);
    } else if (this.flashes) {
      this.add(point, 'flash-cross', color, .09, material === 'flight' ? .48 : .67, .30);
    }
    const accent = style === 'orbit' || style === 'disk' ? 'halo' : style === 'zigzag' || style === 'pulse' ? 'split' :
      style === 'spore' || style === 'ember' ? 'spit' : undefined;
    if (!guarded && accent && art && !this.light && this.level !== 'reduced') {
      this.add(point, accent, art.color, .10, .25, .48, false, 'living-effects')?.sprite.setRotation(direction ?? 0);
    }
    this.burst(point, color, guarded ? 7 : material === 'organic' ? 3 : 5, guarded ? 116 : 74, direction);
  }

  armorPlate(point: Point, outward: number) {
    const plate = this.add(point, 'fragment', 0xacc4d4, .36, 1.35, .68);
    if (!plate) return;
    plate.vx = 57 * Math.cos(outward);
    plate.vy = 57 * Math.sin(outward) - 13;
    plate.turn = 10;
  }

  atmosphere(point: Point, shape: 'spark' | 'steam' | 'motes' | 'pulse', color: number, bearing: number) {
    if (shape === 'spark') {
      if (!this.flashes) return;
      this.burst(point, color, this.light ? 2 : 5, 43, bearing);
      return;
    }
    if (shape === 'pulse') {
      const pulse = this.add(point, 'halo', color, .44, .26, .76, false, 'living-effects');
      if (pulse) { pulse.opacity = .36; pulse.sprite.setDepth(5).setRotation(bearing); }
      return;
    }
    const steam = shape === 'steam';
    const puff = this.add(point, shape, color, steam ? .78 : 1.0, steam ? .40 : .68, steam ? 1.1 : .91, false, 'living-effects');
    if (!puff) return;
    puff.opacity = steam ? .38 : .49;
    puff.vx = Math.cos(bearing) * (steam ? 27 : 10);
    puff.vy = Math.sin(bearing) * (steam ? 27 : 10);
    puff.sprite.setDepth(5);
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
    return beam;
  }

  hostileRay(from: Point, to: Point, width: number, barrel?: Point) {
    this.beam(from, to, 0xff3d53, .24, Math.min(12, width * .74), true)?.sprite.setDepth(17);
    this.beam(from, to, 0xffeadf, .17, 2, true)?.sprite.setDepth(18);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    // Keep an emitter at the locked barrel even when the decorative pool is full.
    this.burst(to, 0xffac73, 4, 66, angle + Math.PI);
    if (!barrel) return;
    const emitter = this.add(barrel, this.flashes ? 'flash-cone' : 'halo', this.flashes ? 0xffb77e : 0xe59a75,
      .18, this.flashes ? 1.12 : .52, .45, true, this.flashes ? 'effects' : 'living-effects');
    emitter?.sprite.setRotation(angle).setDepth(19);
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

  implode(point: Point) {
    const wave = this.add(point, 'ripple', 0xb798ff, .32, .94, .08);
    wave?.sprite.setDepth(9);
    for (let i = 0; i < (this.light ? 2 : 5); i++) {
      const dx = Math.cos(i * 2.4), dy = Math.sin(i * 2.4);
      const shard = this.add({ x: point.x + dx * 14, y: point.y + dy * 14 }, 'fragment', 0xc499ff, .3, 1, .14);
      if (!shard) break;
      shard.vx = -dx * 54;
      shard.vy = -dy * 54;
      shard.turn = 9;
    }
  }

  wreck(point: Point, angle: number, color: number, heavy: boolean, material: EnemyMaterial, spores: boolean) {
    if (material === 'metal' || material === 'flight') {
      if (this.flashes) this.add(point, 'flash-plasma', color, .20, heavy ? 1.0 : .65, heavy ? 1.9 : 1.05);
      this.burst(point, material === 'metal' ? 0xffda92 : 0xc3e7ff, heavy ? 12 : 6, heavy ? 128 : 96, material === 'flight' ? angle : undefined);
      for (let i = 0; i < Math.floor((heavy ? 7 : 4) * this.strength); i++) {
        const fling = angle + i * 2.4;
        const metal = this.add(point, 'fragment', i % 2 ? color : 0xc2d0df, .46, 1.25, .6);
        if (!metal) break;
        metal.vx = Math.cos(fling) * 57;
        metal.vy = Math.sin(fling) * 18 - 54;
        metal.gravity = 254;
        metal.turn = 8 * (i % 2 ? 1 : -1);
        metal.sprite.setDepth(11);
      }
    } else if (material === 'organic') {
      this.atmosphere(point, 'motes', color, angle + Math.PI);
      this.add(point, 'spit', color, .30, .65, heavy ? 1.62 : .95, false, 'living-effects')?.sprite.setRotation(angle);
      if (spores) {
        // Little clusters lift away from the collapsing mutant.
        const count = Math.ceil((heavy ? 12 : 7) * this.strength);
        for (let i=0; i<count; i++) {
          const dx = Math.cos(i * 2.4) * (heavy ? 17 : 8);
          const fleck = this.add({ x: point.x + dx, y: point.y - i%4*3 }, 'spark',
            i%2 ? color : 0xd5ff85, .55 + i%3*.13, .85, .24);
          if (!fleck) break;
          fleck.vx = dx * 1.35;
          fleck.vy = -18 - i%4*7;
          fleck.gravity = -14;
        }
      } else this.burst(point, color, heavy ? 10 : 4, 57, angle);
    } else {
      this.atmosphere(point, 'pulse', color, angle);
      const flash = this.flashes && this.add(point, 'split', color, .29, heavy ? 1.1 : .5, heavy ? 1.2 : .8, false, 'living-effects');
      if (flash) {
        flash.turn = -6;
        flash.opacity = .71;
      }
      const count = Math.ceil((heavy ? 12 : 7) * this.strength);
      for (let i=0; i<count; i++) {
        const side = i%2 ? -1 : 1;
        const x = point.x + side * (i%3)*3;
        const y = point.y + 3 - ((i*5)%count) * (heavy ? 4 : 3);
        const slice = this.beam({ x, y }, { x: x + side*(4+i%4*2), y },
          i%3 ? color : 0xb9edff, .28 + i%4*.08, i%3 === 0 ? 2 : 1);
        if (!slice) break;
        slice.vx = side * (18 + i%4*12);
        slice.vy = -i%3*5;
        slice.opacity = .8;
      }
    }
    if (heavy) {
      this.ring(point, color, 48, .42);
      if (this.flashes && !this.light) this.glow(point, color, 1.2, .34, .29);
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
      sprite.y += (particle.vy + .5 * particle.gravity * dt) * dt;
      particle.vy += particle.gravity * dt;
      sprite.rotation += particle.turn * dt;
      if (particle.size >= 0) sprite.setScale(particle.endSize + (particle.size - particle.endSize) * fraction);
    }
  }

  get count() {
    return this.pool.reduce((count, item) => count + Number(item.left > 0), 0);
  }
}
