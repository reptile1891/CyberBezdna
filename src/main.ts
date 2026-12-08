import Phaser from 'phaser';
import './style.css';
import { preloadArt, usePixelFiltering } from './game/art';
import { Audio } from './game/audio';
import { Controls } from './game/controls';
import type { Command } from './game/controls';
import { Run } from './game/run';
import { newSeed } from './game/world';
import { View } from './ui/view';
import { MobileDisplay } from './ui/mobile';

const app = document.querySelector<HTMLElement>('#app')!;
const view = new View(document.querySelector<HTMLElement>('#ui')!);
const audio = new Audio();

const command = (action: Command) => {
  if (['pause', 'map', 'inventory', 'debug'].includes(action)) view.toggle(action);
  else if (!view.panel) controls.queue(action);
};
const controls = new Controls(app, command);
let mobile: MobileDisplay;
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() { preloadArt(this); }
  create() {
    usePixelFiltering(this);
    mobile = new MobileDisplay(app, this.game.canvas, (width, height) => this.scale.resize(width, height), () => controls.reset());
    view.ready();
  }
}
export const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  transparent: false,
  backgroundColor: '#090b14',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: 440, height: 248 },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  scene: [Boot, Run]
});
view.bind((seed, checkpoint) => {
  if (view.run) {
    view.showMenu();
    game.scene.stop('run');
  }
  audio.volume = view.settings.volume;
  audio.unlock();
  void mobile.enter();
  game.scene.start('run', { seed: checkpoint?.seed ?? seed ?? newSeed(), checkpoint, view, controls, audio, mobile });
}, () => {
  view.showMenu();
  game.scene.stop('run');
}, command);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !view.run) return;
  if (view.panel) view.saveActive();
  else view.show('pause');
});
window.addEventListener('pagehide', () => view.saveActive());
app.addEventListener('contextmenu', event => event.preventDefault());
