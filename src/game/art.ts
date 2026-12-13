import entrances from '../art/places/doors.webp';
import streetlife from '../art/streetlife.png';
import streetFrames from '../art/streetlife.json';
import { EREBUS_ATLAS, DISTRICT_TILES, ELEVATIONS, loadErebusWalls } from './erebus-walls';
import livingEffects from '../art/metro/living-effects.png';
import livingEffectFrames from '../art/metro/living-effects.json';
import Phaser from 'phaser';
import { loadActorColors } from './architecture-actors';
import { filterEnemyArt, loadEnemyArt } from './enemy-art';
import { loadSlumNight } from './slum-night';
import { ARCHITECTURE_TILES, preloadArchitecture } from './architecture-art';
import { filterMetroPilot, loadDiver, loadMetroPilot } from './metro-pilot-art';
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

import slumTiles from '../art/slums/tiles.png';
import slumActors from '../art/slums/actors.png';
import slumActorFrames from '../art/slums/actors.json';
import slumProps from '../art/slums/props.png';
import slumPropFrames from '../art/slums/props.json';
import slumMotion from '../art/slums/motion.png';
import slumMotionFrames from '../art/slums/motion.json';

import ironTiles from '../art/iron/tiles.png';
import ironActors from '../art/iron/actors.png';
import ironActorFrames from '../art/iron/actors.json';
import ironProps from '../art/iron/props.png';
import ironPropFrames from '../art/iron/props.json';
import ironMotion from '../art/iron/motion.png';
import ironMotionFrames from '../art/iron/motion.json';

import rotTiles from '../art/rot/tiles.png';
import rotActors from '../art/rot/actors.png';
import rotActorFrames from '../art/rot/actors.json';
import rotProps from '../art/rot/props.png';
import rotPropFrames from '../art/rot/props.json';
import rotMotion from '../art/rot/motion.png';
import rotMotionFrames from '../art/rot/motion.json';

import zeroTiles from '../art/zero/tiles.png';
import zeroActors from '../art/zero/actors.png';
import zeroActorFrames from '../art/zero/actors.json';
import zeroProps from '../art/zero/props.png';
import zeroPropFrames from '../art/zero/props.json';
import zeroMotion from '../art/zero/motion.png';
import zeroMotionFrames from '../art/zero/motion.json';
import dataTiles from '../art/data/tiles.png';
import dataActors from '../art/data/actors.png';
import dataActorFrames from '../art/data/actors.json';
import dataProps from '../art/data/props.png';
import dataPropFrames from '../art/data/props.json';
import dataMotion from '../art/data/motion.png';
import dataMotionFrames from '../art/data/motion.json';

export function preloadSharedArt(scene: Phaser.Scene) {
  scene.load.atlas('streetlife', streetlife, streetFrames);
  loadDiver(scene);
}

export function preloadArt(scene: Phaser.Scene) {
  loadMetroPilot(scene);
  preloadArchitecture(scene);
  loadSlumNight(scene);
  loadErebusWalls(scene);
  loadEnemyArt(scene);
  loadActorColors(scene);
  scene.load.image('iron-tiles', ironTiles);
  scene.load.atlas('iron-actors', ironActors, ironActorFrames);
  scene.load.atlas('iron-props', ironProps, ironPropFrames);
  scene.load.atlas('iron-motion', ironMotion, ironMotionFrames);
  scene.load.image('rot-tiles', rotTiles);
  scene.load.atlas('rot-actors', rotActors, rotActorFrames);
  scene.load.atlas('rot-props', rotProps, rotPropFrames);
  scene.load.atlas('rot-motion', rotMotion, rotMotionFrames);
  scene.load.image('zero-tiles', zeroTiles);
  scene.load.atlas('zero-actors', zeroActors, zeroActorFrames);
  scene.load.atlas('zero-props', zeroProps, zeroPropFrames);
  scene.load.atlas('zero-motion', zeroMotion, zeroMotionFrames);
  scene.load.image('data-tiles', dataTiles);
  scene.load.atlas('data-actors', dataActors, dataActorFrames);
  scene.load.atlas('data-props', dataProps, dataPropFrames);
  scene.load.atlas('data-motion', dataMotion, dataMotionFrames);
  scene.load.image('metro-tiles', tiles);
  scene.load.image('slum-tiles', slumTiles);
  scene.load.atlas('slum-actors', slumActors, slumActorFrames);
  scene.load.atlas('slum-props', slumProps, slumPropFrames);
  scene.load.atlas('slum-motion', slumMotion, slumMotionFrames);
  scene.load.atlas('actors', actors, actorFrames);
  scene.load.atlas('motion', motion, motionFrames);
  scene.load.atlas('props', props, propFrames);
  scene.load.spritesheet('passages',entrances,{frameWidth:80,frameHeight:44});
  scene.load.atlas('gear', gear, gearFrames);
  scene.load.atlas('effects', effects, effectFrames);
  scene.load.atlas('living-effects', livingEffects, livingEffectFrames);
}

export function usePixelFiltering(scene: Phaser.Scene) {
  filterMetroPilot(scene);
  filterEnemyArt(scene);
  for (const texture of ['streetlife', ARCHITECTURE_TILES, 'architecture-fixtures', EREBUS_ATLAS, DISTRICT_TILES, ELEVATIONS]) {
    if (scene.textures.exists(texture)) scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const key of ['metro-tiles', 'actors', 'motion', 'motion-color', 'props', 'gear', 'effects', 'living-effects', 'slum-tiles', 'slum-actors', 'slum-props', 'slum-motion', 'iron-tiles', 'iron-actors', 'iron-props', 'iron-motion', 'rot-tiles', 'rot-actors', 'rot-props', 'rot-motion', 'data-tiles', 'data-actors', 'data-props', 'data-motion', 'zero-tiles', 'zero-actors', 'zero-props', 'zero-motion']) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

export { gear as gearImage, gearFrames };
