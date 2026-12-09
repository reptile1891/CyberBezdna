import Phaser from 'phaser';
import type { Activity } from './data/neon';

const MOTION = {
  weld: { period: 5.8, duration: .32, alpha: .9 },
  fluid: { period: 3.7, duration: 3.7, alpha: .54 },
  scan: { period: 3.2, duration: 1.14, alpha: .68 },
  phase: { period: 6.2, duration: 1.22, alpha: .68 }
};

export function lightMotion(kind: Activity, elapsed: number, room: number) {
  const { period, duration, alpha } = MOTION[kind];
  const phase = ((elapsed + room * .67) % period) / duration;
  return phase >= 1 ? undefined : {
    frame: Math.floor(phase * 4),
    alpha: alpha * (kind === 'fluid' ? .74 + Math.sin(phase * Math.PI * 2) * .25 : 1 - phase * .64)
  };
}

export function bakeMotion(scene: Phaser.Scene, key: string, kind: Activity) {
  const width = 24, height = 20;
  const texture = scene.textures.createCanvas(key, width * 4, height)! as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  ctx.fillStyle = '#fff';
  for (let frame = 0; frame < 4; frame++) {
    ctx.save();
    ctx.translate(frame * width, 0);
    if (kind === 'weld') {
      ctx.globalAlpha = .57;
      ctx.fillRect(7 - frame, 8, 10 + frame * 2, 4);
      ctx.globalAlpha = 1;
      ctx.fillRect(10, 4 + frame, 4, 14 - 2 * frame);
      ctx.fillRect(5, 9, 14, 2);
      ctx.fillRect(3 - (frame % 2), 5 - frame, 2, 1);
      ctx.fillRect(19 + frame, 13 + frame, 1, 2);
    } else if (kind === 'fluid') {
      ctx.globalAlpha = .22;
      ctx.fillRect(5, 11 - frame, 14, 5 + frame);
      ctx.globalAlpha = .60;
      ctx.fillRect(6, 11 - frame, 12, 1);
      ctx.fillRect(8, 8 - frame * 2, 2, 2);
      ctx.fillRect(15, 13 - frame * 2, 1, 2);
    } else if (kind === 'scan') {
      ctx.globalAlpha = .27;
      ctx.fillRect(2, 4 + frame * 3, 20, 3);
      ctx.globalAlpha = .93;
      ctx.fillRect(2, 5 + frame * 3, 5 + frame * 3, 1);
      ctx.fillRect(19, 5 + frame * 3, 3, 1);
    } else {
      ctx.fillRect(2 + frame, 13, 5, 1);
      ctx.fillRect(7 + frame, 9, 1, 4);
      ctx.fillRect(8 + frame, 8, 5, 1);
      ctx.fillRect(13 + frame, 5, 1, 3);
      ctx.fillRect(15 + frame, 4, 6 - frame, 1);
      ctx.globalAlpha = .45;
      ctx.fillRect(12 - frame, 15, 4, 1);
    }
    ctx.restore();
    texture.add(String(frame), 0, frame * width, 0, width, height);
  }
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  texture.refresh();
}
