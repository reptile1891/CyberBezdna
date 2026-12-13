import Phaser from 'phaser';
import type { WeaponId } from './catalog';
import { facingOctant } from './enemy-art';

type Sprite = Phaser.GameObjects.Image;
export type CarryAction = 'run' | 'idle' | 'dash' | 'shoot' | 'hurt' | 'reload';
const atlasKey = 'reef-pose';
const tau = Math.PI * 2;

// Attachment points are pixel coordinates in the game's 44 × 24 gear frames.
// The third coordinate is the second glove, absent for single-hand poses.
type Pose = readonly [number, number, number?];
const poses: Partial<Record<WeaponId, Pose>> = {
  shard: [10, 14], verdict: [12, 15], fault: [11, 15], mono: [10, 11],
  grave: [6, 14, 25], nerve: [16, 13, 26], pulse: [13, 14, 26],
  prism: [12, 14, 26], parasite: [12, 14, 26], collapse: [12, 15, 25],
  thermite: [11, 14, 26], hornet: [13, 13, 24], boomer: [6, 14, 24],
  bone: [10, 14, 23], mincer: [12, 15, 26], lullaby: [11, 15, 27]
};
const paired: Pose = [14, 15, 27];

function prepare(scene: Phaser.Scene) {
  if (scene.textures.exists(atlasKey)) return;
  const atlas = scene.textures.createCanvas(atlasKey, 512, 96)!;
  const c = atlas.getContext();
  c.imageSmoothingEnabled = false;
  for (let i = 0; i < 8; i++) {
    // Reuse the unarmed jacket, shoulders and scarf. The long sleeves of
    // the shelter pose stop at the shoulders in the articulated version.
    const frame = scene.textures.getFrame('metro-pilot-diver', 'diver-body-' + i + '-rest/0');
    const x = i * 64;
    const source = frame.source.image as HTMLImageElement;
    const side = i === 0 || i === 4;
    const half = side ? 6 : 8;
    c.drawImage(source, frame.cutX, frame.cutY, 64, 20, x, 0, 64, 20);
    c.drawImage(source, frame.cutX + 32 - half, frame.cutY + 20, half * 2, 17,
      x + 32 - half, 20, half * 2, 17);
    atlas.add('jacket-' + i, 0, x, 0, 64, 64);
  }
  // Classic top-down frames animate a single painted forearm. Keep the
  // common helmet and shoulder pads and replace the forearm with both arms.
  const top = scene.textures.getFrame('motion', 'pilot-idle/0');
  c.drawImage(top.source.image as HTMLImageElement, top.cutX, top.cutY, 32, 32, 64, 64, 32, 32);
  c.clearRect(64 + 17, 64 + 19, 15, 13);
  atlas.add('top', 0, 64, 64, 32, 32);

  // The sleeve, bracer and glove all have an independent depth and pivot.
  const palette: Record<string, string> = {
    k:'#090f1d', d:'#1a2234', b:'#2b3849', s:'#46596a', l:'#8298a1',
    c:'#42c4d2', h:'#abf7ff', w:'#9a7259'
  };
  function part(name: string, x: number, rows: string[]) {
    rows.forEach((row, j) => [...row].forEach((value, i) => {
      if (!palette[value]) return;
      c.fillStyle = palette[value];
      c.fillRect(x + i, 64 + j, 1, 1);
    }));
    atlas.add(name, 0, x, 64, rows[0].length, rows.length);
  }
  part('sleeve', 0, [
    '..kkkkkkkkkk..','.kccclllssssk.','khlsbsssbsssdk','klsbdsbbdsbbdk',
    'ksbbdbbbdbbdkk','kbbdddddddwdkk','.kddddkkddkkk.','..kkkkkkkkkk..'
  ]);
  part('bracer', 18, [
    '..kkkkkkkkkk..','.klhhllsllcck.','kscbsbssbslcdk','kscbbdddbsbcdk',
    'kbsdwwbdbbdddk','kdddbbddddwdkk','.kddddddddkkk.','..kkkkkkkkkk..'
  ]);
  part('glove', 36, [
    '..kkkk..','.kllsskk','kcsbdbsk','kssbdbdk','kdbwwbdk',
    '.kbdddk.','..kkkk..'
  ]);
  // Keep the luminous rail on the moving forearm through turns and reloads.
  c.drawImage(c.canvas, 18, 64, 14, 8, 44, 64, 14, 8);
  c.fillStyle = '#471c65';
  c.fillRect(46,66,10,4);
  c.fillStyle = '#f442da';
  c.fillRect(46,66,9,2);
  c.fillRect(54,65,2,6);
  c.fillStyle = '#ffe2fd';
  c.fillRect(49,66,5,1);
  atlas.add('charged', 0, 44, 64, 14, 8);
  atlas.setFilter(Phaser.Textures.FilterMode.NEAREST);
  atlas.refresh();
}

export class CarryPose {
  readonly sprites: Sprite[];
  private readonly primary: Sprite[];
  private readonly secondary: Sprite[];

  constructor(scene: Phaser.Scene, private readonly detailed: boolean, private readonly build: number) {
    prepare(scene);
    const arm = () => ['sleeve','bracer','glove'].map(part =>
      scene.add.image(0, 0, atlasKey, part).setScale(detailed ? .5 : .73));
    this.primary = arm();
    this.secondary = arm();
    this.sprites = [...this.primary, ...this.secondary];
  }

  hide() { for (const part of this.sprites) part.setVisible(false); }

  cuffs(active: boolean) {
    const frame = active ? 'charged' : 'bracer';
    if (this.primary[1].frame.name === frame) return;
    this.primary[1].setFrame(frame);
    this.secondary[1].setFrame(frame);
  }

  private segment(sprite: Sprite, x: number, y: number, endX: number, endY: number, depth: number) {
    const dx = endX - x, dy = endY - y;
    const angle = Math.atan2(dy, dx);
    sprite.setPosition((x + endX) / 2, (y + endY) / 2).setDepth(depth)
      .setRotation(angle).setFlipY(dx < 0).setDisplaySize(Math.hypot(dx, dy) + 1.4, this.detailed ? 3.7 : 5);
  }

  private arm(parts: Sprite[], sx: number, sy: number, ex: number, ey: number, x: number, y: number,
      depth: number, glove: number) {
    this.segment(parts[0], sx, sy, ex, ey, depth);
    this.segment(parts[1], ex, ey, x, y, depth + .01);
    parts[2].setPosition(x, y).setDepth(glove);
  }

  draw(body: Sprite, item: Sprite, id: WeaponId, aim: number, rotation: number,
      pull: number, sway: number, action: CarryAction, phase: number) {
    const [ax, ay, bx] = poses[id] ?? paired;
    const single = bx === undefined;
    const face = facingOctant(aim);
    const dx = Math.cos(aim), dy = Math.sin(aim);
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const stride = action === 'run' ? Math.sin(phase * tau) : 0;
    const crouch = action === 'dash' || action === 'hurt' ? Math.sin(phase * Math.PI) : 0;
    const side = Math.abs(dx);
    const scale = this.detailed ? (single ? .335 : .45) : (single ? .44 : .57);
    const length = this.detailed ? scale * (1 - .22 * dy * dy) : scale;
    // Rotate around the drawn glove instead of the centre of the icon.
    // Flip with the jacket so near-vertical pointer jitter cannot flip the image.
    const mirror = this.detailed && face >= 3 && face <= 5;
    const along = (22 - ax) * length;
    const normal = (12 - ay) * scale * (mirror ? -1 : 1);
    const extension = this.detailed ? (single ? 9 : 5) : (single ? 13 : 10);
    const reach = extension - Math.min(single ? 4 : 2.8, pull * .63) - 1.5 * crouch;
    const lateral = (this.detailed ? (single ? 3 : 1.8) : (single ? 7 : 4)) + sway * .38;
    const x = body.x + dx * reach - dy * lateral;
    const y = body.y + (this.detailed ? -6.2 + dy * reach * .51 + .9 * side : dy * reach + dx * lateral);
    const back = this.detailed && face >= 5;
    const z = back ? 12.64 : 13.14;
    if (item.frame.name !== id) item.setTexture('gear', id);
    item.setFlipY(mirror).setScale(length, scale).setRotation(rotation)
      .setPosition(x + cos * along - sin * normal, y + sin * along + cos * normal)
      .setAlpha(body.alpha).setDepth(z);

    const jacket = this.detailed ? 'jacket-' + face : 'top';
    if (body.frame.name !== jacket) body.setTexture(atlasKey, jacket);
    if (this.detailed) body.scaleX = .5 * this.build;
    const offset = ((bx ?? ax) - ax) * length;
    const secondX = x + cos * offset - sin * normal;
    const secondY = y + sin * offset + cos * normal;
    for (const part of this.sprites) part.setAlpha(body.alpha).setTint(body.tintTopLeft);
    for (const sign of [1, -1]) {
      const free = single && sign < 0;
      const arm = sign === 1 ? this.primary : this.secondary;
      const shoulder = sign * (this.detailed ? 4.7 * this.build : 10);
      const sx = body.x - dy * shoulder;
      const sy = body.y + (this.detailed ? -7.3 + sign * dx * .8 : dx * shoulder);
      const swing = stride * 2.4 + (this.detailed ? -3.2 : 6);
      const handX = free ? sx + dx * swing + dy : sign > 0 ? x : secondX;
      const handY = free ? sy + (this.detailed ? 8 + stride : dy * swing - dx) : sign > 0 ? y : secondY;
      const behind = this.detailed && sign * dx < -.35;
      const armZ = back || behind ? 12.52 : 13.06;
      const gloveZ = free ? armZ + .02 : z + .03;
      const elbowX = sx + (handX - sx) * .38 - sign * dy * (free ? 1 : 1.7);
      const elbowY = sy + (handY - sy) * .43 + (this.detailed ? 2.5 * side + (free ? 0 : 1.2) : sign * dx * 1.6);
      this.arm(arm, sx, sy, elbowX, elbowY, handX, handY, armZ, gloveZ);
    }
  }
}
