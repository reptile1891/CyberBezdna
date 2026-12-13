import type { Enemy } from './enemies';
import { enemyMaterial, hovers } from './enemy-look';
import { rotEnemies } from './data/rot-gear';

const tau = Math.PI * 2;
const response = { metal: 0xffc583, flight: 0x9beaff, organic: 0xff9892, signal: 0xe59eff };

// Animate around the simulation position. Grounded actors keep their feet on
// the floor. Floating actors move independently of their shadow.
export function poseEnemy(enemy: Enemy, time: number, locomotion: boolean, tint: number) {
  const { sprite, visual, kind, radius } = enemy;
  const material = enemyMaterial(kind);
  const clock = time + enemy.id * .71;
  const step = visual.stride * tau;
  const moving = locomotion && visual.moving;
  const weight = Math.min(1, 10 / radius);
  const side = Math.cos(visual.heading);
  let dx = 0, dy = 0, tilt = 0;
  if (hovers(kind)) {
    const rotor = material === 'flight';
    dy = -2 + Math.sin(clock * (rotor ? 5.2 : 2.8)) * (rotor ? 1.2 : 1.8);
    if (moving) tilt = side * (rotor ? 7 : 2.5);
    if (rotor) tilt += 1.6 * Math.sin(clock * 4);
  } else if (moving) {
    const swing = Math.sin(step);
    const lift = swing * swing;
    if (Object.hasOwn(rotEnemies, kind)) {
      // A low scuttle, with more lateral movement for the small crawlers.
      dx = Math.sin(visual.heading) * swing * weight;
      tilt = swing * weight * (kind === 'rotMite' || kind === 'takeover' ? 6 : 2.4);
      dy = -.85 * lift;
    } else {
      dy = -lift * (radius >= 10 ? .75 : 1.2);
      tilt = (side * 1.6 + swing * 1.3) * weight;
    }
  }

  const remaining = enemy.flashUntil + .065 - time;
  sprite.setTint(tint);
  if (remaining > 0 && enemy.flashUntil > 0) {
    const t = Math.max(0, 1 - remaining / .16);
    const guarded = time - (visual.guardAt ?? -Infinity) < .16;
    const kick = Math.sin(t * Math.PI) * (1 - t) * weight * (guarded ? .48 : 1);
    const angle = visual.impact ?? enemy.angle;
    dx -= Math.cos(angle) * kick * 2.8;
    dy -= Math.sin(angle) * kick * 1.8;
    tilt -= Math.cos(angle) * kick * (material === 'metal' ? 3 : 6);
    if (material === 'signal') dx += Math.sin(t * tau * 2) * kick * 3;
    if (t < .45) {
      const color = guarded ? 0xffe399 : response[material];
      if (Math.cos(angle) < 0) sprite.setTint(color, tint, color, tint);
      else sprite.setTint(tint, color, tint, color);
    }
  }
  sprite.setPosition(Math.round(enemy.x + dx), Math.round(enemy.y + dy)).setAngle(tilt);
}
