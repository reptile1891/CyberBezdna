import type Phaser from 'phaser';
import atlas from '../art/metro/motion.json';

const clips: Record<string, string[]> = {};
for (const name of Object.keys(atlas.frames)) {
  const slash = name.lastIndexOf('/');
  const clip = name.slice(0, slash);
  (clips[clip] ??= [])[Number(name.slice(slash + 1))] = name;
}

export function hasClip(clip: string) {
  return Object.hasOwn(clips, clip);
}

// A phase of 0–1 plays one sequence. Repeating sequences wrap at whole phases.
export function animate(sprite: Phaser.GameObjects.Image, clip: string, phase: number, repeat = false) {
  const frames = clips[clip];
  const progress = repeat ? phase - Math.floor(phase) : Math.max(0, Math.min(1, phase));
  const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
  if (sprite.texture.key !== 'motion' || sprite.frame.name !== frame) {
    sprite.setTexture('motion', frame);
  }
}
