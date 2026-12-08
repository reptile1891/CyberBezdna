import type Phaser from 'phaser';
import metro from '../art/architecture/actors-metro.png';
import pilot from '../art/architecture/actors-metro-pilot.png';
import slums from '../art/architecture/actors-slums.png';
import iron from '../art/architecture/actors-iron.png';
import rot from '../art/architecture/actors-rot.png';
import data from '../art/architecture/actors-data.png';
import zero from '../art/architecture/actors-zero.png';
import metroFrames from '../art/metro/motion.json';
import pilotFrames from '../art/metro-pilot/motion.json';
import slumFrames from '../art/slums/motion.json';
import ironFrames from '../art/iron/motion.json';
import rotFrames from '../art/rot/motion.json';
import dataFrames from '../art/data/motion.json';
import zeroFrames from '../art/zero/motion.json';

export function loadActorColors(scene: Phaser.Scene) {
  for (const [texture, source, frames] of [
    ['motion', metro, metroFrames], ['metro-pilot-motion', pilot, pilotFrames], ['slum-motion', slums, slumFrames],
    ['iron-motion', iron, ironFrames], ['rot-motion', rot, rotFrames], ['data-motion', data, dataFrames],
    ['zero-motion', zero, zeroFrames]
  ] as const) {
    scene.load.atlas(texture + '-color', source, frames);
  }
  // The Phaser game already initializes every texture with nearest filtering.
}
