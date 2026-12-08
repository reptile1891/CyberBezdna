import Phaser from 'phaser';
import { signText } from '../ui/sign-text';
import type { GameLanguage, SignId } from '../ui/sign-text';
import type { BiomeId } from './biomes';

const FONT = 'bold 9px monospace';
const MAX_WIDTH = 106;

export function signTexture(scene: Phaser.Scene, sign: SignId, biome: BiomeId, hue: number, language: GameLanguage) {
  const key = `sign:${language}:${biome}:${sign}:${hue}`;
  if (scene.textures.exists(key)) return key;

  const label = signText[language][sign];
  const stamp = document.createElement('canvas');
  const lettering = stamp.getContext('2d', { willReadFrequently: true })!;
  lettering.font = FONT;
  const inkWidth = Math.min(MAX_WIDTH - 22, Math.ceil(lettering.measureText(label).width));
  stamp.width = inkWidth + 2;
  stamp.height = 12;
  lettering.font = FONT;
  lettering.textBaseline = 'middle';
  lettering.fillStyle = '#fff';
  lettering.fillText(label, 1, 6, inkWidth);

  const width = Math.max(43, inkWidth + 22);
  const height = biome === 'slums' ? 21 : 18;
  const texture = scene.textures.createCanvas(key, width, height)! as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  const color = '#' + hue.toString(16).padStart(6, '0');
  ctx.fillStyle = '#0a0c15';
  ctx.fillRect(1, 1, width - 2, height - 2);
  ctx.strokeStyle = '#39475a';
  ctx.strokeRect(1.5, 1.5, width - 3, height - 3);
  ctx.fillStyle = '#141e2c';
  ctx.fillRect(4, 4, width - 8, height - 8);

  ctx.fillStyle = color;
  ctx.globalAlpha = .68;
  ctx.fillRect(4, 3, width - 8, 1);
  ctx.fillRect(4, height - 4, width - 8, 1);
  ctx.globalAlpha = 1;
  if (biome === 'iron') {
    for (const x of [4, width - 9]) {
      ctx.fillRect(x, 6, 3, 2);
      ctx.fillRect(x + 2, 9, 3, 2);
    }
  } else if (biome === 'slums') {
    ctx.fillRect(4, 6, 3, 7);
    ctx.fillRect(width - 7, 8, 2, 7);
  } else {
    ctx.fillRect(5, 7, 2, 4);
    ctx.fillRect(width - 7, 7, 2, 4);
  }

  // Quantize the text mask to the same pixel grid as the surrounding sprites.
  const pixels = lettering.getImageData(0, 0, stamp.width, stamp.height).data;
  const left = Math.floor((width - stamp.width) / 2);
  const top = Math.floor((height - stamp.height) / 2);
  ctx.fillStyle = '#eefbff';
  for (let y = 0; y < stamp.height; y++) {
    for (let x = 0; x < stamp.width; x++) {
      if (pixels[(y * stamp.width + x) * 4 + 3] >= 100) ctx.fillRect(left + x, top + y, 1, 1);
    }
  }
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  texture.refresh();
  return key;
}
