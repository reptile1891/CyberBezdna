import type Phaser from 'phaser';
import type { Point } from './world';

export interface BattleTrace extends Point {
  kind: 'chip' | 'brass' | 'shell' | 'drop';
  angle: number;
}

export const TRACE_LIMIT = 48;

export class BattleTraces {
  private marks: { trace: BattleTrace; sprite: Phaser.GameObjects.Image }[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  stamp(trace: BattleTrace, light: boolean) {
    // Repeated fire at the same spot should leave one readable mark.
    if (this.marks.some(({ trace: old }) => old.kind === trace.kind && Math.hypot(old.x - trace.x, old.y - trace.y) < 6)) return;
    const limit = light ? TRACE_LIMIT / 2 : TRACE_LIMIT;
    while (this.marks.length > limit) this.marks.shift()!.sprite.destroy();
    const sprite = this.marks.length === limit ? this.marks.shift()!.sprite : this.scene.add.image(0, 0, '__WHITE');
    const blood = trace.kind === 'drop';
    const chip = trace.kind === 'chip' || blood;
    sprite.setTexture(chip ? 'effects' : 'living-effects', chip ? 'fragment' : 'casing')
      .setPosition(Math.round(trace.x), Math.round(trace.y)).setRotation(trace.angle)
      .setScale(blood ? .48 : chip ? .68 : .53).setDepth(5.1).setAlpha(.88)
      .setTint(blood ? 0xa62240 : chip ? 0x494654 : trace.kind === 'shell' ? 0xd7805e : 0xcfad67);
    this.marks.push({ trace, sprite });
  }

  checkpoint() { return this.marks.map(mark => mark.trace); }
}
