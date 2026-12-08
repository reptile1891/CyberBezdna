import zeroAtlas from '../art/zero/motion.json';
import type Phaser from 'phaser';
import atlas from '../art/metro/motion.json';
import dataAtlas from '../art/data/motion.json';
import rotAtlas from '../art/rot/motion.json';
import ironAtlas from '../art/iron/motion.json';
import slumAtlas from '../art/slums/motion.json';

const clips: Record<string, { atlas: string; frames: string[] }> = {};
for (const [texture, layout] of [['motion', atlas], ['slum-motion', slumAtlas], ['iron-motion', ironAtlas], ['rot-motion', rotAtlas], ['data-motion', dataAtlas], ['zero-motion', zeroAtlas]] as const) {
  for (const name of Object.keys(layout.frames)) {
    const slash = name.lastIndexOf('/');
    const clip = name.slice(0, slash);
    (clips[clip] ??= { atlas: texture, frames: [] }).frames[Number(name.slice(slash + 1))] = name;
  }
}

export function hasClip(clip: string) {
  return Object.hasOwn(clips, clip);
}

// A phase of 0–1 plays one sequence. Repeating sequences wrap at whole phases.
export function animate(sprite: Phaser.GameObjects.Image, clip: string, phase: number, repeat = false) {
  const { frames, atlas: texture } = clips[clip];
  const progress = repeat ? phase - Math.floor(phase) : Math.max(0, Math.min(1, phase));
  const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
  if (sprite.texture.key !== texture || sprite.frame.name !== frame) {
    sprite.setTexture(texture, frame);
  }
}
