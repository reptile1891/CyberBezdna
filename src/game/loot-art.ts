import type Phaser from 'phaser';
import { animate, hasClip } from './animation';
import type { Gun } from './combat';
import type { WeaponId } from './catalog';
import type { Point, Room } from './world';

export type LootKind = 'groundGun' | 'cache' | 'tech' | 'med' | 'gate' | 'relay' | 'core' | 'evac' | 'service' | 'merchant' | 'clinic' | 'event' | 'exit';

export interface Loot extends Point {
  socket?: Phaser.GameObjects.Graphics;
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

// Floor anchors tie the field equipment to the deck without changing interaction radii.
export function mountSocket(item: Loot) {
  const { kind, sprite } = item;
  if (kind !== 'service' && kind !== 'evac' && kind !== 'relay' && kind !== 'exit') return;
  const g = sprite.scene.add.graphics().setPosition(item.x, item.y + 6).setDepth(2.5).setVisible(false);
  const tint = kind === 'service' ? 0x71bfff : kind === 'relay' ? 0xffc167 : 0x62e8cf;
  const w = kind === 'service' ? 12 : 14;
  g.fillStyle(0x040814, .72).fillEllipse(0, 3, 2 * w + 6, 12, 12)
    .fillStyle(0x0b121e).fillRect(-w, -4, w * 2, 10)
    .fillStyle(0x405268).fillRect(1 - w, -3, 2 * w - 2, 7)
    .fillStyle(0x172437).fillRect(2 - w, -2, 2 * w - 4, 5);
  for (const edge of [-w, w - 3]) {
    g.fillStyle(0x152332).fillRect(edge, -5, 3, 10)
      .fillStyle(0x75849a).fillRect(edge, -5, 3, 2)
      .fillStyle(tint, .85).fillRect(edge, 1, 3, 2);
  }
  return g;
}

export function opening(item: Loot, time: number) {
  return item.openedAt !== undefined && time - item.openedAt < OPEN_DURATION;
}

export function startOpening(item: Loot, time: number) {
  item.used = true;
  if (hasClip(item.frame + '-open') && item.kind !== 'evac' && item.kind !== 'exit') item.openedAt = time;
}

export function animateLoot(item: Loot, time: number, dt: number, distance: number, enabled: boolean, detailed = false) {
  const { kind, sprite } = item;
  if (item.openedAt !== undefined) {
    const age = time - item.openedAt;
    animate(sprite, item.frame + '-open', age / OPEN_DURATION, false, detailed);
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
    animate(sprite, kind + '-open', item.travel, false, detailed);
    return;
  }
  const clip = item.frame + '-loop';
  if (hasClip(clip)) animate(sprite, clip, time * 0.91, true, detailed);
}
