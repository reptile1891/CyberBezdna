import Phaser from 'phaser';
import type { ActorLight } from './neon-surface';
import { canSee } from './motion';
import type { Metro, Point } from './world';

type Image = Phaser.GameObjects.Image;

// Project the articulated pose as a single silhouette about the boot line.
// No extra camera or render target. The original ground contact stays put.
export class DiverShadow {
  private readonly cast: Phaser.GameObjects.Container;
  private readonly copies: Image[];
  private dx = 0;
  private dy = 0;
  constructor(scene: Phaser.Scene, private readonly world: Metro, private readonly parts: Image[]) {
    this.copies = parts.map(p => scene.add.image(0,0,p.texture.key,p.frame.name).setTintFill(0x020515));
    this.cast = scene.add.container(0,0,this.copies).setDepth(6.7).setVisible(false);
  }

  hide() { this.cast.setVisible(false); }

  draw(actor: Point, light: ActorLight | undefined, dt: number) {
    const mix = 1 - Math.exp(-dt * 17);
    this.dx += ((light?.dx ?? 0) - this.dx)*mix;
    this.dy += ((light?.dy ?? 0) - this.dy)*mix;
    const power = Math.min(1,Math.hypot(this.dx,this.dy));
    if (power < .07) return this.hide();
    const x = Math.round(actor.x), y = Math.round(actor.y)+13;
    const angle = Math.atan2(this.dy,this.dx);
    const reach = 8 + 17*power;
    let length = reach;
    while (length > 5 && !canSee(this.world,actor,{x:x+Math.cos(angle)*length,y:y+Math.sin(angle)*length})) length -= 4;
    if (length <= 5) return this.hide();
    this.cast.setVisible(true).setPosition(x,y).setRotation(angle+Math.PI/2)
      .setScale(.86,length/28).setAlpha(.12+power*.33);
    for (let i=0;i<this.parts.length;i++) {
      const p=this.parts[i], copy=this.copies[i];
      if (p.frame !== copy.frame) copy.setTexture(p.texture.key,p.frame.name);
      copy.setPosition(p.x-x,p.y-y).setScale(p.scaleX,p.scaleY)
        .setRotation(p.rotation).setFlip(p.flipX,p.flipY);
    }
  }
}
