import type Phaser from 'phaser';
import { deviceFrame, paintDevice, type DeviceState } from './device-art';
import { animate, hasClip } from './animation';
import type { Gun } from './combat';
import type { WeaponId } from './catalog';
import type { Point, Room } from './world';

export type LootKind = 'groundGun' | 'cache' | 'tech' | 'med' | 'gate' | 'relay' | 'core' | 'evac' | 'service' | 'merchant' | 'clinic' | 'event' | 'exit';

export interface Loot extends Point {
  device?: DeviceState;
  kind: LootKind;
  room?: Room;
  weapon?: WeaponId;
  variant?: Gun['variant'];
  gun?: Gun;
  accessPanel?: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  frame: string;
  used: boolean;
  openedAt?: number;
  nearAt?: number;
  workAt?: number;
  travel: number;
}

const OPEN_DURATION = 0.44;

export function opening(item: Loot, time: number) {
  return item.openedAt !== undefined && time - item.openedAt < OPEN_DURATION;
}

export function startOpening(item: Loot, time: number) {
  item.used = true;
  if (hasClip(item.frame + '-open') && item.kind !== 'evac' && item.kind !== 'exit') item.openedAt = time;
}

export function animateLoot(item: Loot, time: number, dt: number, distance: number, enabled: boolean, detailed = false, animateSignal = true) {
  const { kind, sprite } = item;
  if (item.openedAt !== undefined) {
    const age = time - item.openedAt;
    if (item.device) paintDevice(item, deviceFrame(age / OPEN_DURATION));
    else animate(sprite, item.frame + '-open', age / OPEN_DURATION, false, detailed);
    if (age >= OPEN_DURATION) {
      item.openedAt = undefined;
      if (kind === 'event') sprite.setAlpha(0.42);
      else sprite.setVisible(false);
    }
    return;
  }
  if (!sprite.visible || (item.used && kind !== 'relay')) return;
  if (kind === 'merchant' || kind === 'clinic') {
    const near = distance < 49;
    item.nearAt = near ? item.nearAt ?? time : undefined;
    const age = time - (item.workAt ?? -Infinity);
    if (age < 1.15) animate(sprite, kind + '-work', age / 0.61, true, detailed);
    else if (item.nearAt !== undefined) animate(sprite, kind + '-greet', (time - item.nearAt) / 0.56, false, detailed);
    else if (time % 4.8 > 3.45) animate(sprite, kind + '-work', (time % 4.8 - 3.45) / 0.95, false, detailed);
    else animate(sprite, kind + '-idle', time * 0.53, true, detailed);
    return;
  }
  if (kind === 'evac' || kind === 'exit') {
    const step = dt / 0.33;
    item.travel = enabled && distance < 41 ? Math.min(1, item.travel + step) : Math.max(0, item.travel - step);
    if (item.device) paintDevice(item, deviceFrame(item.travel));
    else animate(sprite, kind + '-open', item.travel, false, detailed);
    return;
  }
  if (item.device) {
    const loop = animateSignal && (kind === 'service' || kind === 'relay' || kind === 'core');
    paintDevice(item, loop ? deviceFrame(time * .86 % 1) : 0);
    return;
  }
  const clip = item.frame + '-loop';
  if (hasClip(clip)) animate(sprite, clip, time * 0.91, true, detailed);
}
