import Phaser from 'phaser';

interface DirectionLayout {
  pages: { frames: Record<string, object> }[];
  clips: Record<string, number[][]>;
}

const layouts = import.meta.glob<DirectionLayout>('../art/enemy-directions/*.json', { eager: true, import: 'default' });
const images = import.meta.glob<string>('../art/enemy-directions/*.png', { eager: true, import: 'default' });
const atlases: { key: string; url: string; layout: DirectionLayout['pages'][number] }[] = [];
const clips: Record<string, { frames: number[][]; pages: string[] }> = {};

for (const [path, layout] of Object.entries(layouts)) {
  const stem = path.slice(0, -5);
  const name = stem.slice(stem.lastIndexOf('/') + 1);
  const framePages: string[] = [];
  for (const [index, page] of layout.pages.entries()) {
    const key = `enemy-faces-${name}-${index}`;
    for (const frame of Object.keys(page.frames)) framePages[Number(frame)] = key;
    atlases.push({ key, url: images[`${stem}-${index}.png`], layout: page });
  }
  for (const [clip, frames] of Object.entries(layout.clips)) clips[clip] = { frames, pages: framePages };
}

export function loadEnemyArt(scene: Phaser.Scene) {
  for (const { key, url, layout } of atlases) scene.load.atlas(key, url, layout);
}

export function filterEnemyArt(scene: Phaser.Scene) {
  for (const { key } of atlases) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
}

export const facingOctant = (angle: number) => (Math.round(angle / (Math.PI / 4)) % 8 + 8) % 8;

// The three western silhouettes mirror the eastern sheets, with the same ground anchor.
const angles = [0, 1, 2, 1, 0, 4, 3, 4];

export function enemyPortrait(textures: Phaser.Textures.TextureManager, kind: string) {
  const { frames, pages } = clips[kind + '-idle'];
  const id = frames[angles[2]][0];
  return textures.getFrame(pages[id], String(id));
}

export function drawEnemyFrame(sprite: Phaser.GameObjects.Image, clip: string, facing: number, phase: number, repeat: boolean) {
  const { frames, pages } = clips[clip];
  const sequence = frames[angles[facing]];
  const progress = repeat ? phase - Math.floor(phase) : Phaser.Math.Clamp(phase, 0, 1);
  const id = sequence[Math.min(sequence.length - 1, Math.floor(progress * sequence.length))];
  const frame = String(id), texture = pages[id];
  if (sprite.texture.key !== texture || sprite.frame.name !== frame) sprite.setTexture(texture, frame);
  sprite.setFlipX(facing >= 3 && facing <= 5);
}
