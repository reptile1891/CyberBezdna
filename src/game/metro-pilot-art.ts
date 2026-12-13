import Phaser from 'phaser';
import tiles from '../art/metro-pilot/tiles.png';
import actors from '../art/metro-pilot/actors.png';
import actorFrames from '../art/metro-pilot/actors.json';
import motion from '../art/metro-pilot/motion.png';
import motionFrames from '../art/metro-pilot/motion.json';
import props from '../art/metro-pilot/props.png';
import propFrames from '../art/metro-pilot/props.json';

import architecture from '../art/metro-pilot/architecture.png';
import architectureFrames from '../art/metro-pilot/architecture.json';
import diver from '../art/metro-pilot/diver.png';
import diverFrames from '../art/metro-pilot/diver.json';

import stationTiles from '../art/metro-pilot/station-tiles.png';
import stationProps from '../art/metro-pilot/station-props.png';
import stationFrames from '../art/metro-pilot/station-props.json';

export const metroPilotMotion = motionFrames;
export const metroPilotDiver = diverFrames;

const sources = [
  ['metro-pilot-tiles', tiles],
  ['metro-station-tiles', stationTiles],
  ['metro-station-props', stationProps, stationFrames],
  ['metro-pilot-architecture', architecture, architectureFrames],
  ['metro-pilot-actors', actors, actorFrames],
  ['metro-pilot-motion', motion, motionFrames],
  ['metro-pilot-props', props, propFrames]
] as const;

export function loadDiver(scene: Phaser.Scene) {
  scene.load.atlas('metro-pilot-diver', diver, diverFrames);
}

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
