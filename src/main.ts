import { Passage, preloadPassages } from './game/passage';
import Phaser from 'phaser';
import './style.css';
import './ui/shelter.css';
import './ui/workshop.css';
import { preloadRange } from './game/range';
import { Quarters } from './game/quarters';
import { preloadShelter, Shelter } from './game/shelter';
import './ui/title-menu.css';
import './ui/terminal.css';
import { preloadArt, preloadSharedArt, usePixelFiltering } from './game/art';
import { Audio } from './game/audio';
import { Controls } from './game/controls';
import type { Command } from './game/controls';
import { Run } from './game/run';
import { newSeed } from './game/world';
import { View } from './ui/view';
import { MobileDisplay, setupMobilePresentation } from './ui/mobile';

const app = document.querySelector<HTMLElement>('#app')!;
const fullscreen = setupMobilePresentation(app);
const audio = new Audio();
const view = new View(document.querySelector<HTMLElement>('#ui')!, (speaker, enemy) => audio.radio(speaker, enemy));
let exited = false;
audio.setMix(view.settings);

const command = (action: Command) => {
  if (view.atHome) {
    if (action === 'interact' && !view.panel) controls.queue(action);
    else view.homeCommand(action);
    return;
  }
  if (['pause', 'map', 'inventory', 'debug'].includes(action)) {
    view.toggle(action);
    if (action !== 'debug') audio.play('ui');
  }
  else if (!view.panel) controls.queue(action);
};
const controls = new Controls(app, command, view.settings);
let mobile: MobileDisplay;
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    preloadSharedArt(this);
    preloadShelter(this);
    this.load.on('progress', (value: number) => view.loading(value));
  }
  create() {
    if (this.load.totalFailed) return view.loadFailed();
    for (const key of ['streetlife', 'metro-pilot-diver']) {
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    mobile = new MobileDisplay(app, this.game.canvas, (width, height) => this.scale.resize(width, height), () => controls.reset());
    view.ready('shelter');

    // The shelter can run while the same loader fills the expedition texture cache.
    preloadArt(this);
    preloadPassages(this);
    preloadRange(this);
    this.load.once('complete', () => {
      if (this.load.totalFailed) return view.loadFailed();
      usePixelFiltering(this);
      view.ready('expedition');
    });
    this.load.start();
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
  audio: { noAudio: true },
  loader: { maxParallelDownloads: 4, timeout: 600000, maxRetries: 1 },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  scene: [Boot, Shelter, Quarters, Run, new Run('range'), Passage]
});
view.bind((seed, checkpoint, plan, trial) => {
  if (view.atHome) {
    game.scene.stop('shelter');
    view.showMenu();
  }
  if (view.run) {
    view.showMenu();
    game.scene.stop('passage');
    game.scene.stop('run');
    game.scene.stop('range');
  }
  if (trial) game.scene.start('range', {seed:0, trial, view, controls, audio, mobile});
  else game.scene.start('run', { seed: checkpoint?.seed ?? seed ?? newSeed(), checkpoint, plan, view, controls, audio, mobile });
}, () => {
  game.scene.stop('shelter');
  game.scene.stop('quarters');
  view.showMenu();
  game.scene.stop('passage');
  game.scene.stop('run');
  game.scene.stop('range');
  mobile?.useMetroPilot(false);
  audio.setPaused(false);
  audio.scene('menu');
}, command, settings => audio.setMix(settings), (active, resume = true) => {
  if (!active && !resume) audio.scene();
  audio.setCinematic(active);
}, () => controls.applyBindings(), fullscreen, arrival => {
  game.scene.start('shelter', { view, controls, audio, mobile, arrival });
}, closed => {
  exited = closed;
  audio.setHidden(closed || document.hidden);
  app.classList.toggle('exited',closed);
  if (closed) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
    try { screen.orientation?.unlock?.(); } catch { /* Some embedded browsers disallow orientation changes. */ }
    // Ordinary tabs often cannot be closed by a script. Leave a quiet, reversible exit screen.
    if (window.opener || history.length === 1) window.close();
  }
});

app.addEventListener('pointerdown', event => { if (event.isTrusted && event.pointerType === 'mouse') audio.unlock(); });
app.addEventListener('pointerup', event => { if (event.isTrusted && event.pointerType !== 'mouse') audio.unlock(); });
document.addEventListener('keydown', event => { if (event.isTrusted && !event.repeat) audio.unlock(); }, true);
app.addEventListener('click', event => {
  if (!event.isTrusted) return;
  audio.unlock();
  const button = (event.target as Element).closest('button');
  if (button && !button.disabled) {
    const sound = button.dataset.action === 'close' ? 'ui-back' : 'ui';
    const menu = !app.classList.contains('in-run');
    audio.play(sound, menu ? .86 : 1, menu ? .68 : 1);
  }
}, true);

document.addEventListener('visibilitychange', () => {
  audio.setHidden(exited || document.hidden);
  if (!document.hidden || !view.run) return;
  if (view.panel) view.saveActive();
  else view.show('pause');
});
window.addEventListener('blur', () => {
  if (!view.run) return;
  if (view.panel) view.saveActive();
  else view.show('pause');
});
window.addEventListener('pagehide', () => { audio.setHidden(true); view.saveActive(); });
window.addEventListener('pageshow', () => audio.setHidden(exited || document.hidden));
app.addEventListener('contextmenu', event => event.preventDefault());
