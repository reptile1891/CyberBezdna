import type Phaser from 'phaser';
import metro from '../art/architecture/actors-metro.png';
import metroFrames from '../art/metro/motion.json';

// The original color atlas still supplies classic props and NPC animations.
export function loadActorColors(scene: Phaser.Scene) {
  scene.load.atlas('motion-color', metro, metroFrames);
}
