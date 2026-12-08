import Phaser from 'phaser';
import tiles from '../art/metro-pilot/tiles.png';
import actors from '../art/metro-pilot/actors.png';
import actorFrames from '../art/metro-pilot/actors.json';
import motion from '../art/metro-pilot/motion.png';
import motionFrames from '../art/metro-pilot/motion.json';
import props from '../art/metro-pilot/props.png';
import propFrames from '../art/metro-pilot/props.json';

export const metroPilotMotion = motionFrames;

const sources = [
  ['metro-pilot-tiles', tiles],
  ['metro-pilot-actors', actors, actorFrames],
  ['metro-pilot-motion', motion, motionFrames],
  ['metro-pilot-props', props, propFrames]
] as const;

export function loadMetroPilot(scene: Phaser.Scene) {
  for (const [key, file, atlas] of sources) {
    if (atlas) scene.load.atlas(key, file, atlas);
    else scene.load.image(key, file);
  }
}

export function filterMetroPilot(scene: Phaser.Scene) {
  for (const [key] of sources) {
    if (scene.textures.exists(key)) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
