import { metroPilotDiver, metroPilotMotion } from './metro-pilot-art';
import zeroAtlas from '../art/zero/motion.json';
import type Phaser from 'phaser';
import atlas from '../art/metro/motion.json';
import dataAtlas from '../art/data/motion.json';
import rotAtlas from '../art/rot/motion.json';
import ironAtlas from '../art/iron/motion.json';
import slumAtlas from '../art/slums/motion.json';

const clips: Record<string, { atlas: string; frames: string[] }> = {};
const pilotClips: typeof clips = {};
for (const [texture, layout] of [['motion', atlas], ['slum-motion', slumAtlas], ['iron-motion', ironAtlas], ['rot-motion', rotAtlas], ['data-motion', dataAtlas], ['zero-motion', zeroAtlas], ['metro-pilot-motion', metroPilotMotion], ['metro-pilot-diver', metroPilotDiver]] as const) {
  for (const name of Object.keys(layout.frames)) {
    const slash = name.lastIndexOf('/');
    const clip = name.slice(0, slash);
    const target = texture.startsWith('metro-pilot-') ? pilotClips : clips;
    (target[clip] ??= { atlas: texture, frames: [] }).frames[Number(name.slice(slash + 1))] = name;
  }
}

export function hasClip(clip: string) {
  return Object.hasOwn(clips, clip);
}

// A phase of 0–1 plays one sequence. Repeating sequences wrap at whole phases.
export function animate(sprite: Phaser.GameObjects.Image, clip: string, phase: number, repeat = false,
  metroPilot = false, useColors = metroPilot) {
  const pilot = metroPilot ? pilotClips[clip] : undefined;
  const { frames, atlas } = pilot ?? clips[clip];
  const colors = atlas + '-color';
  const texture = useColors && sprite.scene.textures.exists(colors) ? colors : atlas;
  const progress = repeat ? phase - Math.floor(phase) : Math.max(0, Math.min(1, phase));
  const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
  if (sprite.texture.key !== texture || sprite.frame.name !== frame) {
    sprite.setTexture(texture, frame);
    if (pilot) sprite.setScale(.5);
  }
}
