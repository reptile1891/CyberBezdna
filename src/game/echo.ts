import type Phaser from 'phaser';
import type { RunRecord, DeathSignal, EchoSite } from './checkpoint';
import { blocked, canSee } from './motion';
import { center, inRoom, type Metro, type Point, type Room } from './world';

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// Only a witnessed campaign death can leave a recorder. A switched route can reach
// the same district, but its old world coordinates need not be walkable anymore.
export function locateEcho(world: Metro, last: RunRecord | undefined, loot: readonly Point[]): EchoSite | undefined {
  if (!last?.signal || last.mode !== 'campaign' || last.outcome !== 'death' || last.biome !== world.biome) return;
  const rooms = world.rooms.filter(r => r.kind === 'combat' && !r.safe && !r.cleared)
    .sort((a, b) => Number(!!b.relay) - Number(!!a.relay) || a.distance - b.distance);
  for (const room of rooms) {
    const point = room.spawns.find(p => inRoom(room, p.x, p.y, -1) && !blocked(world, p.x, p.y, 9) &&
      distance(p, center(room)) > 36 && loot.every(item => distance(p, item) > 40));
    if (point) return { ...point, roomId: room.id, read: false, signal: { ...last.signal } };
  }
}

export class Echo {
  private body: Phaser.GameObjects.Image;
  private relic: Phaser.GameObjects.Image;
  private beacon: Phaser.GameObjects.Graphics;
  private revealed = false;
  near = false;
  constructor(scene: Phaser.Scene, readonly site: EchoSite) {
    this.body = scene.add.image(site.x, site.y, 'metro-pilot-diver', 'diver-down/6')
      .setScale(.5).setTint(0x9588a6).setDepth(5.6).setVisible(false);
    this.relic = scene.add.image(site.x + 7, site.y + 4, 'gear', site.signal.gun)
      .setScale(.36).setTint(0x997d77).setAngle(19).setDepth(5.7).setVisible(false);
    this.beacon = scene.add.graphics().setPosition(site.x, site.y - 14).setDepth(7);
    this.beacon.fillStyle(0x130f23).fillRect(-9, -5, 18, 11)
      .lineStyle(1, 0xff8eba).strokePoints([{x:-7,y:0},{x:-3,y:0},{x:-1,y:-3},{x:1,y:3},{x:3,y:0},{x:7,y:0}]);
    this.beacon.setVisible(false);
  }

  update(world: Metro, player: Point, room: Room, elapsed: number, free: boolean) {
    if (!this.revealed) {
      if (!world.rooms.find(r => r.id === this.site.roomId)?.discovered) return;
      this.revealed = true;
      this.body.setVisible(true);
      this.relic.setVisible(true);
    }
    const here = this.site.roomId === room.id && room.cleared;
    this.near = here && free && distance(this.site, player) < 27 && canSee(world, player, this.site);
    this.beacon.setVisible(here && !this.site.read).setAlpha(.8 + .2 * Math.sin(elapsed * 3));
  }

  inspect(): DeathSignal {
    this.site.read = true;
    this.beacon.setVisible(false);
    return this.site.signal;
  }
}
