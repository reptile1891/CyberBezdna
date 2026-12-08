import Phaser from 'phaser';
import tiles from '../art/metro/tiles.png';
import actors from '../art/metro/actors.png';
import actorFrames from '../art/metro/actors.json';
import motion from '../art/metro/motion.png';
import motionFrames from '../art/metro/motion.json';
import props from '../art/metro/props.png';
import propFrames from '../art/metro/props.json';
import gear from '../art/metro/gear.png';
import gearFrames from '../art/metro/gear.json';
import effects from '../art/metro/effects.png';
import effectFrames from '../art/metro/effects.json';

export function preloadArt(scene: Phaser.Scene) {
  scene.load.image('metro-tiles', tiles);
  scene.load.atlas('actors', actors, actorFrames);
  scene.load.atlas('motion', motion, motionFrames);
  scene.load.atlas('props', props, propFrames);
  scene.load.atlas('gear', gear, gearFrames);
  scene.load.atlas('effects', effects, effectFrames);
}

export function usePixelFiltering(scene: Phaser.Scene) {
  for (const key of ['metro-tiles', 'actors', 'motion', 'props', 'gear', 'effects']) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

export { gear as gearImage, gearFrames };
