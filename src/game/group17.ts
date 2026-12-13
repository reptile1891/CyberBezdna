import type Phaser from 'phaser';
import { anomalySpecs } from './anomalies';
import { colonyNodeSpecs } from './colony';
import { industryMachineSpecs } from './industry';
import type { Loot } from './loot-art';
import { networkNodeSpecs } from './network-grid';
import { blocked, canSee } from './motion';
import { gap, type Outing } from './outings';
import { center, inRoom, TILE, type Metro, type Point, type Room } from './world';

type Recorder = NonNullable<Outing['recorder']>;

// Leave a small scene in a relay sector, clear of the terminal and other props.
// Its position is saved, so moving NPCs and broken cover cannot relocate it.
export function leaveRecorder(world: Metro, outing: Outing, loot: readonly Loot[], echo?: Point): Recorder | undefined {
  const occupied = [...loot, echo, outing.guest, outing.landmark, outing.rescue, outing.post, outing.cache];
  for (const room of world.relays) {
    const specs = world.biome === 'iron' ? industryMachineSpecs(room) : world.biome === 'rot' ? colonyNodeSpecs(room) :
      world.biome === 'data' ? networkNodeSpecs(room) : world.biome === 'zero' ? anomalySpecs(room) : [];
    const machines = specs.map(([, x, y]) => center({ x: room.x + x, y: room.y + y }));
    const terminal = center({ x: room.x, y: room.y + 1 });
    const origin = center(room);
    const relay = loot.find(p => p.kind === 'relay' && p.room === room);
    if (!relay) continue;
    const options: Point[] = [];
    for (let dy = -4; dy <= 4; dy++) for (let dx = -5; dx <= 5; dx++) {
      const p = { x: origin.x + dx * TILE, y: origin.y + dy * TILE };
      if (!inRoom(room, p.x, p.y, -1) || blocked(world, p.x, p.y, 13) || gap(p, terminal) < 33 ||
          machines.some(m => gap(m, p) < 32) || occupied.some(m => m && gap(m, p) < 31) ||
          gap(p, relay) > 80 || !canSee(world, relay, p)) continue;
      options.push(p);
    }
    const spot = options.sort((a, b) => Math.abs(gap(a, relay) - 48) - Math.abs(gap(b, relay) - 48))[0];
    if (spot) return { ...spot, roomId: room.id, heard: false };
  }
}

export class LostRecorder {
  private readonly pack: Phaser.GameObjects.Graphics;
  private readonly lamp: Phaser.GameObjects.Graphics;
  private readonly room?: Room;

  constructor(scene: Phaser.Scene, private readonly world: Metro, readonly site: Recorder) {
    this.room = world.relays.find(r => r.id === site.roomId && inRoom(r, site.x, site.y));
    const bag = scene.add.graphics().setPosition(site.x, site.y).setDepth(3.9).setVisible(false);
    this.pack = bag;
    this.lamp = scene.add.graphics().setPosition(site.x, site.y).setDepth(3.95).setVisible(false);
    // Faded heel prints lead to a weathered canvas pack and a cracked receiver.
    if (!this.room) return;
    const origin = center(this.room);
    const angle = Math.atan2(origin.y - site.y, origin.x - site.x);
    for (let i = 0; i < 6; i++) {
      const d = 13 + 6 * i, side = i % 2 ? 3 : -3;
      const x = Math.round(d * Math.cos(angle) - side * Math.sin(angle));
      const y = Math.round(d * Math.sin(angle) + side * Math.cos(angle));
      if (blocked(world, site.x + x, site.y + y, 3)) break;
      bag.fillStyle(0xc69b74, .55 - i * .07).fillRect(x, y, 3, 3).fillRect(x, y + 4, 3, 1);
    }
    bag.fillStyle(0x050915, .78).fillEllipse(0, 5, 28, 12, 12)
      .fillStyle(0x080f1c).fillRect(-10, -6, 14, 14).fillRect(-7, -9, 8, 4)
      .fillStyle(0x775345).fillRect(-9, -5, 12, 10).fillRect(-6, -8, 6, 2)
      .fillStyle(0xb28154).fillRect(-8, -5, 10, 4)
      .fillStyle(0x342c36).fillRect(-8, 1, 10, 4).fillRect(-7, -6, 2, 12).fillRect(0, -6, 2, 12)
      .fillStyle(0x261d28).fillRect(-9, -6, 11, 10)
      .fillStyle(0xffcb42).fillRect(-8, -5, 3, 8).fillRect(-3, -5, 3, 8)
      .fillStyle(0xfff3a5).fillRect(-8, -5, 3, 2).fillRect(-3, -5, 3, 2)
      .lineStyle(1, 0xaaa19b).strokePoints([{x:0,y:5},{x:4,y:9},{x:9,y:8},{x:9,y:4}])
      .fillStyle(0x090d18).fillRect(5, -4, 8, 10).fillRect(11, -9, 1, 6)
      .fillStyle(0x52667c).fillRect(6, -3, 6, 7)
      .fillStyle(0x152436).fillRect(7, 0, 4, 3);
    if (world.biome === 'slums') {
      for (const x of [-10, -4]) bag.fillStyle(0xcf947d).fillRect(x, 6, 4, 4).fillStyle(0xe4c4a4).fillRect(x - 1, 5, 6, 2);
    } else if (world.biome === 'rot') {
      bag.fillStyle(0x81b777).fillRect(-10, 4, 6, 2).fillRect(-11, 0, 2, 6).fillRect(-7, 3, 4, 1);
    }
    this.lamp.fillStyle(0xffb358, .1).fillCircle(9, -2, 10).fillStyle(0xffbd63, .28).fillCircle(9, -2, 5)
      .fillStyle(0xffea95).fillRect(7, -3, 4, 2);
  }

  update(time: number, animate: boolean) {
    if (!this.room?.discovered) return;
    this.pack.setVisible(true);
    this.lamp.setVisible(!this.site.heard).setAlpha(animate ? .78 + .22 * Math.sin(time * 2) : 1);
  }

  audible(room: Room, player: Point) {
    return !this.site.heard && room === this.room && room.cleared && gap(player, this.site) <= 68 &&
      canSee(this.world, player, this.site);
  }
}
