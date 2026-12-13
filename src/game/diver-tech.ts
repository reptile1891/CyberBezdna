import type Phaser from 'phaser';
import { implants, type ImplantId } from './catalog';
import type { CyberProfile } from './cybernetics';
import type { Effects } from './fx';

type Ink = (x: number, y: number, w: number, h: number, color: number) => void;

// Same 64 px rig as the diver atlas. Coordinates are relative to the spine.
export function hasCuffs(gear: ReadonlySet<ImplantId>, profile: CyberProfile) {
  return !!profile.modifiers.dashDamage || gear.has('wire') || gear.has('ionFangs') || gear.has('bloodRush') || gear.has('arcBoots');
}

function paint(ink: Ink, gear: ReadonlySet<ImplantId>, profile: CyberProfile, facing: number, tick: number, active: boolean, integrity: number, spores=0, portrait=false) {
  const pulse = tick % 6;
  const side = facing === 0 || facing === 4;
  const back = facing >= 5;
  const m = profile.modifiers;
  const electric = m.chain || gear.has('conductor') || gear.has('ionFangs') || gear.has('arcBoots');
  const drone = m.drones || gear.has('broodSkin') || gear.has('hive') || gear.has('weldSwarm');
  // Silhouette upgrades occupy different attachment points on the same atlas rig.
  const coils = m.chain + Number(gear.has('conductor')) + Number(gear.has('arcBoots'));
  const tanks = Number(m.hitHealing > 0) + Number(m.killHealing > 0) + Number(gear.has('bloodMesh') || gear.has('feeder'));
  const rack = drone && (m.droneDamage || gear.has('hive') || gear.has('swarm'));
  // Socket colours follow the installed modules, including passive ones.
  let slot = 0;
  for (const id of gear) {
    const color = parseInt(implants[id].color.slice(1),16);
    const x = side ? (facing === 0 ? -6 : 3) : -5 + slot*4;
    const y = side ? -7 + slot*3 : 0;
    ink(x-1,y-1,4,4,0x0b1626);
    ink(x,y,2,2,color);
    if (++slot === 3) break;
  }
  for (const sign of [-1, 1]) {
    const pixel: Ink = (x, y, w, h, color) => ink(sign > 0 ? x : -x - w, y, w, h, color);
    const shoulder = side ? 7 : 10;
    if (m.hitHealing || m.killHealing || gear.has('feeder') || gear.has('bloodMesh')) {
      pixel(shoulder - 3, -6, 4, 10, 0x300f2c);
      pixel(shoulder - 2, -6, 2, 10, 0xc01855);
      pixel(shoulder - 5, 3, 5, 2, 0xff3262);
      pixel(shoulder - 2, pulse - 5, 2, 3, 0xffbab5);
      pixel(shoulder - 3, -7, 4, 2, 0x9a8da4);
    }
    if (portrait && hasCuffs(gear,profile)) {
      const wrist = side ? (facing === 0 ? sign : -sign) > 0 ? 13 : 6 : back ? 11 : 9;
      pixel(wrist, -1, 5, 7, 0x281945);
      pixel(wrist, 4, 4, 3, 0xb245fc);
      pixel(wrist + 3, -3, 2, 8, 0xff4cf6);
      pixel(wrist + 3, pulse - 3, 1, 4, 0xffeeff);
    }
    if (m.capacity || gear.has('chamber') || gear.has('loader')) {
      // Reinforced collar and slotted ceramic shoulder plates.
      if (!side || sign === (facing === 0 ? -1 : 1)) {
        pixel(shoulder-4,-17,7,9,0x101827);
        pixel(shoulder-3,-18,5,8,0x53677e);
        pixel(shoulder-3,-18,4,2,0xaec6d5);
        pixel(shoulder-2,-15,4,4,0x233145);
        pixel(shoulder-2,-15,3,1,0x79e8ff);
        pixel(shoulder-2,-13,3,1,0x658193);
      }
    }
    if (gear.has('frost') || gear.has('mirror') || gear.has('phase')) {
      const tint = gear.has('frost') ? 0x7fefff : 0xd192ff;
      const ear = side ? (facing === 0 ? -1 : 1)*sign : 1;
      if (ear > 0) {
        pixel(5,-25,3,6,0x201c3c);
        pixel(6,-25,1,4,tint);
        pixel(6,-26,1,1,0xefe6ff);
        pixel(7,-23,2,2,tint);
      }
    }
    if (drone || active) {
      const y = -16 - Number(pulse === 1 || pulse === 2) - (active ? 3 : 0);
      pixel(shoulder - 1, y + 3, 4, -y - 9, 0x3e5770);
      pixel(shoulder - 2, y + 1, 9, 6, 0x071325);
      pixel(shoulder, y, 5, 2, 0x88afba);
      pixel(shoulder, y + 3, 4, 2, active ? 0xf6ffff : 0x43f4be);
      pixel(shoulder + 6, y + 2, 2, 3, 0x537392);
      if (active) pixel(shoulder, y + 7, 3, 1 + pulse % 3, 0x28ebff);
    }
    if (electric) {
      pixel(shoulder, -9, 5, 3, 0x237fec);
      pixel(shoulder + 1, -9, 3, 2, 0xb8ffff);
      if ((pulse + sign + 1) % 6 < 3) {
        const d = pulse % 3;
        pixel(shoulder + 4, -9, 3 + d, 1, 0x30ebff);
        pixel(shoulder + 6 + d, -8, 1, 3, 0x93ffff);
        pixel(shoulder + 5 + d, -6, 2, 1, 0x30ebff);
        pixel(shoulder + 5 + d, -5, 1, 2 + d, 0xc8ffff);
      }
    }
    if (coils >= 2 && (!side || (facing === 0 ? -1 : 1) === sign)) {
      // Forked induction poles behind the helmet.
      pixel(shoulder, -20, 3, 11, 0x15233c);
      pixel(shoulder+1, -22, 1, 12, 0x95c6ed);
      for (let i=0; i<3; i++)
        pixel(shoulder-1, -14-i*3, 5, 2, i===pulse%3 ? 0xbefaff : 0x2876be);
      pixel(shoulder, -23, 3, 3, 0x55eaff);
    }
    if (tanks >= 2) {
      // External reservoirs, with a moving meniscus and return line.
      pixel(shoulder+2, -6, 6, 13, 0x261834);
      pixel(shoulder+3, -4, 4, 9, 0x922344);
      pixel(shoulder+3, -4+Math.floor(pulse/3), 4, 2, 0xff8290);
      pixel(shoulder+4, 6, 2, 4, 0xb92f54);
      pixel(shoulder, 9, 5, 2, 0x762341);
    }
    if (rack) {
      pixel(shoulder+5, -12, 4, 9, 0x2d4754);
      pixel(shoulder+8, -15, 5, 13, 0x132335);
      pixel(shoulder+10, -17, 2, 3, 0xadb9b8);
      for (let i=0;i<3;i++) pixel(shoulder+9, -13+i*4, 3, 2, i===pulse%3 ? 0xc3fffb : 0x40b697);
    }
    if (m.fields || m.fieldPull || m.fieldRadius) {
      // Counter-rotating purple vanes outside the belt.
      const k = [0,1,2,2,1,0][(pulse + (sign>0 ? 3 : 0))%6];
      pixel(8+k, 6, 3, 7, 0x221b45);
      pixel(9+k, 7, 2, 4, 0xb273ff);
      pixel(8+k, 8, 1, 2, 0xf2cfff);
    }
    if (m.nanites || m.infectionDamage || gear.has('emergencyNano')) {
      pixel(4, 4, 4, 8, 0x172b32);
      for (let i=0;i<3;i++) pixel(5, 5+i*2, 2, 1, pulse%3===i ? 0xe9ffab : 0x59d890);
    }
    if (m.cooling || m.heatBonus || m.heatReduction) {
      for (let i=0;i<3;i++) pixel(3+i*2, -13+i, 1, 4, pulse===i ? 0xffe684 : 0xbb6348);
    }
    // Pressure gauge on the harness. First two bands remain visible below critical.
    if (profile.tier && !side) {
      for (let i=0;i<profile.tier;i++)
        pixel(3, -3+i*3, 3, 2, i===0 ? 0xffdf7e : i===1 ? 0xff9857 : 0xff4a5d);
    }
    if (gear.has('magneticBoot') || gear.has('arcBoots')) {
      pixel(5,10,5,4,0x13182e);
      pixel(6,11,4,1,gear.has('magneticBoot') ? 0x7dc7ff : 0xff59c9);
    }
    if (profile.tier === 3) {
      for (let i=0;i<3;i++) {
        pixel(shoulder+4+i*3, -9+i*2, 4, 6, 0x593140);
        pixel(shoulder+5+i*3, -10+i*2, 2, 5, pulse%3===i ? 0xffcb70 : 0xff5727);
      }
      pixel(2, -4, 3, 1, 0xff5620);
      pixel(4, -3, 1, 5, pulse < 3 ? 0xffde80 : 0xff742a);
      pixel(2, 2, 3, 2, 0xff7832);
      pixel(shoulder, -6, 4, 2, 0xff9233);
    }
  }
  // Residue accumulated in the labs. Cosmetic only, stays on this suit after descent.
  for(let n=0;n<spores;n++) {
    const x=(facing===4 ? -1 : 1)*[7,-9,2][n], y=[-7,1,6][n];
    ink(x-1,y,5,4,0x183a38);
    ink(x,y-2,3,7,0x4a872b);
    ink(x+2,y+4,2,3,0x8bc93d);
    ink(x,y-1,2,2,pulse===n ? 0xeeff99 : 0xb6ed56);
    ink(x-2,y+3,2,2,0x8ec753);
  }
  if (integrity < .8) {
    const seam = side && facing === 4 ? -7 : 6;
    ink(seam,-4,3,2,0x211c2c);
    ink(seam+1,-2,2,3,0x9996a3);
    ink(seam,1,2,1,0xd78e55);
  }
  if (integrity < .55) {
    // Split shoulder plate, exposed copper and torn lining.
    const x = side ? (facing === 0 ? -8 : 3) : -11;
    ink(x, -8, 8, 4, 0x191528);
    ink(x, -9, 4, 2, 0x908292);
    ink(x + 5, -8, 3, 2, 0xb9acaf);
    ink(x + 3, -6, 2, 4, 0xcf532d);
    ink(x + 2, -3, 2, 5, 0x51132c);
    if (integrity < .28) {
      ink(-4, 1, 8, 4, 0x44112c);
      ink(-3, 2, 4, 2, 0xb02c42);
      ink(0, 3, 2, 5, 0x841d37);
      ink(x + 2, -7, 2, 2, pulse === 2 ? 0xffe491 : 0xe36c3a);
    }
  }
}

export class DiverTech {
  private layer: Phaser.GameObjects.Graphics;
  private next = 0;
  private direction = -1;
  private ventAt = 0;
  private sparkAt = 0;
  private painted = false;
  constructor(private scene: Phaser.Scene) {
    this.layer = scene.add.graphics().setDepth(13.05).setScale(.5);
  }
  hide() { this.layer.setVisible(false); }
  draw(pilot: Phaser.GameObjects.Image, gear: ReadonlySet<ImplantId>, profile: CyberProfile,
    facing: number, time: number, active: boolean, fx: Effects, integrity: number, spores=0) {
    if (!spores && !gear.size && integrity >= .8) {
      if (this.painted) this.layer.clear();
      this.painted = false;
      this.direction = -1;
      return;
    }
    this.layer.setPosition(pilot.x, pilot.y).setAlpha(pilot.alpha).setScale(pilot.scaleY === .5 ? pilot.scaleX : .5,.5);
    if (time < this.next && this.direction === facing) return;
    this.next = time + (fx.light ? .22 : .12);
    this.direction = facing;
    this.painted = true;
    this.layer.clear();
    paint((x, y, w, h, color) => this.layer.fillStyle(color).fillRect(x, y, w, h), gear, profile, facing, Math.floor(time * 7), active, integrity, spores);
    if (integrity < .55 && fx.flashes && !fx.light && time > this.sparkAt) {
      fx.atmosphere({x: pilot.x + (facing === 4 ? 3 : -4), y: pilot.y - 3}, 'spark', 0xffbc53, -2);
      this.sparkAt = time + (integrity < .28 ? 1.65 : 3.8);
    }
    if (!fx.light && profile.tier === 3 && time > this.ventAt) {
      fx.atmosphere({x: pilot.x - 6, y: pilot.y - 5}, 'steam', 0xffcdaa, -2);
      this.ventAt = time + 1.15;
    }
  }

  portrait(canvas: HTMLCanvasElement, gear: ReadonlySet<ImplantId>, profile: CyberProfile, active: boolean, integrity: number, spores=0) {
    const context = canvas.getContext('2d')!;
    const atlas = this.scene.textures.get('metro-pilot-diver');
    const source = atlas.getSourceImage() as HTMLImageElement;
    for (let i = 0; i < 12; i++) {
      const frame = Math.floor(i / 4);
      for (const part of ['legs', 'body']) {
        const f = atlas.get('diver-' + part + '-2-idle/' + (part === 'legs' ? Math.min(frame, 1) : frame));
        context.drawImage(source, f.cutX, f.cutY, f.cutWidth, f.cutHeight, i * 64, 0, 64, 64);
      }
      paint((x, y, w, h, color) => {
        context.fillStyle = '#' + color.toString(16).padStart(6, '0');
        context.fillRect(i * 64 + x + 32, y + 32, w, h);
      }, gear, profile, 2, i, active, integrity, spores, true);
    }
  }
}
