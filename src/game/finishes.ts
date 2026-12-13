import type Phaser from 'phaser';
import type { DamageSource } from './combat';
import type { WeaponId } from './catalog';
import type { Effects } from './fx';
import type { Point } from './world';

const stains = { arc: 0x85c7ee, plasma: 0x93523e, acid: 0x92ce61, gravity: 0x9b7cdb, wire: 0xf3a4cb };
export type Finish = keyof typeof stains;
export const validFinish = (key: Finish) => typeof key === 'string' && Object.hasOwn(stains, key);

export function finishFor(source: DamageSource, gun?: WeaponId): Finish | undefined {
  if (source === 'chain' || source === 'ability') return 'arc';
  if (source === 'plasma' || gun === 'thermite' || gun === 'forge') return 'plasma';
  if (source === 'acid' || gun === 'acid' || gun === 'corrosion') return 'acid';
  if (source === 'gravity' || gun === 'collapse' || gun === 'horizon' || gun === 'rift') return 'gravity';
  if (gun === 'mono') return 'wire';
}

export function collapse(fx: Effects, point: Point, cause: Finish) {
  const { x, y } = point;
  switch (cause) {
    case 'arc':
      fx.arc({ x: x - 8, y: y - 11 }, { x: x + 7, y: y + 3 });
      break;
    case 'plasma':
      fx.burst(point, 0xff8234, 7, 42, -Math.PI / 2);
      fx.atmosphere(point, 'steam', 0x857173, -1.6);
      break;
    case 'acid':
      fx.burst(point, 0xd7ff64, 5, 37);
      fx.atmosphere(point, 'motes', 0xd8ff6a, -1.2);
      break;
    case 'gravity':
      fx.implode(point);
      break;
    case 'wire':
      fx.beam({ x: x - 15, y: y + 5 }, { x: x + 15, y: y - 8 }, 0xff8cdf, .16, 1.5);
      fx.armorPlate(point, -.4);
      fx.armorPlate(point, 2.74);
      break;
  }
}

// Applied over each enemy's own collapse frames. The last pose is also used on load.
export function finishPose(sprite: Phaser.GameObjects.Image, cause: Finish, fraction: number, x: number, y: number, scale = 1) {
  const motion = Math.sin(fraction * Math.PI);
  const step = Math.floor(fraction * 12);
  sprite.setTint(stains[cause]);
  switch (cause) {
    case 'arc':
      sprite.x += Math.round((step % 2 ? 2 : -2) * motion);
      sprite.y -= Math.round(motion * (step % 3));
      break;
    case 'plasma':
      if (fraction < .46) sprite.setTint(0xffdf83, 0xff9137, 0xf36322, 0xab4830);
      else sprite.setTint(0x754f45, 0x552f42, 0xbd6746, 0xff954d);
      break;
    case 'acid':
      sprite.setScale(scale * (1 + fraction * .16), scale * (1 - fraction * .46));
      sprite.y += Math.round(fraction * 2);
      break;
    case 'gravity':
      sprite.setScale(scale * (1 - .45 * motion - fraction * .16), scale * (1 + .35 * motion - fraction * .16));
      sprite.setPosition(Math.round(x + motion * Math.cos(step) * 3), Math.round(y - motion * 5));
      break;
    case 'wire':
      sprite.setAngle(14 * motion * (sprite.flipX ? 1 : -1));
      break;
  }
}
