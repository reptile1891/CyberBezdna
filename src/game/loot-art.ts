import type Phaser from 'phaser';
import { animate, hasClip } from './animation';
import type { WeaponId } from './catalog';
import type { Point, Room } from './world';

export type LootKind = 'cache' | 'tech' | 'med' | 'gate' | 'relay' | 'core' | 'evac' | 'service' | 'merchant' | 'clinic' | 'event' | 'exit';

export interface Loot extends Point {
  kind: LootKind;
  room?: Room;
  weapon?: WeaponId;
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

export function animateLoot(item: Loot, time: number, dt: number, distance: number, enabled: boolean) {
  const { kind, sprite } = item;
  if (item.openedAt !== undefined) {
    const age = time - item.openedAt;
    animate(sprite, item.frame + '-open', age / OPEN_DURATION);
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
    if (age < 1.15) animate(sprite, kind + '-work', age / 0.61, true);
    else if (item.nearAt !== undefined) animate(sprite, kind + '-greet', (time - item.nearAt) / 0.56);
    else if (time % 4.8 > 3.45) animate(sprite, kind + '-work', (time % 4.8 - 3.45) / 0.95);
    else animate(sprite, kind + '-idle', time * 0.53, true);
    return;
  }
  if (kind === 'evac' || kind === 'exit') {
    const step = dt / 0.33;
    item.travel = enabled && distance < 41 ? Math.min(1, item.travel + step) : Math.max(0, item.travel - step);
    animate(sprite, kind + '-open', item.travel);
    return;
  }
  const clip = item.frame + '-loop';
  if (hasClip(clip)) animate(sprite, clip, time * 0.91, true);
}
