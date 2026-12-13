import type { Audio, Sound } from './audio';
import type { Enemy } from './enemies';
import { rotEnemies } from './data/rot-gear';
import { enemyMaterial } from './enemy-look';
import type { Point } from './world';

function gait(e: Enemy): Sound {
  if (e.kind === 'assembler' || e.kind === 'rotMite') return 'skitter';
  if (e.kind === 'breaker' || e.kind === 'brute' || e.kind === 'merc') return 'servo-heavy';
  switch (enemyMaterial(e.kind)) {
    case 'flight': return 'rotor-pass';
    case 'signal': return 'phase-slip';
    case 'organic': return Object.hasOwn(rotEnemies, e.kind) ? 'wet-step' : 'patrol-boot';
    case 'metal': return e.radius >= 10 ? 'servo-heavy' : 'servo-leg';
  }
}

// Sample only at the existing audio tick. A crowd shares one movement channel.
export class Soundscape {
  private beat = 0;
  private movement = 0;
  private hum = 0;
  private online = true;

  constructor(private readonly audio: Audio) {}

  update(time: number, listener: Point, enemies: readonly Enemy[], health: number, tier: number, heat: number, online: boolean) {
    if (health <= 0) return;
    if (this.online !== online) {
      this.online = online;
      this.audio.play(online ? 'tech-surge' : 'tech-cut', 1, .42);
    }
    if (health < .28 && time >= this.beat) {
      this.audio.play('pulse-heart', 1.1 - health, .53 - health);
      this.beat = time + .54 + health * 1.35;
    }
    if (online && (tier || heat >= 70) && time >= this.hum) {
      this.audio.play('load-hum', .84 + tier * .07 + heat * .002, .14 + tier * .043);
      this.hum = time + 6 - tier - heat * .009;
    }
    if (time < this.movement) return;
    let closest: Enemy | undefined, distance = 144;
    for (const e of enemies) {
      if (e.hp <= 0 || !e.visual.moving) continue;
      const d = Math.hypot(listener.x - e.x, listener.y - e.y);
      if (d < distance) { distance = d; closest = e; }
    }
    if (!closest) return;
    const step = gait(closest);
    this.audio.at(step, closest, 1.08 - closest.radius * .012 + .04 * Math.sin(time * 6), false, .42);
    this.movement = time + (step === 'servo-heavy' ? .61 : step === 'rotor-pass' ? .92 : .37);
  }
}
