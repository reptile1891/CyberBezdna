import Phaser from 'phaser';
import type { Facility } from './facilities';
import type { Sound } from './audio';
import type { PlatformStyle } from './metro-decor';
import type { GameLanguage, SignId } from '../ui/sign-text';
import { familySigns } from './architecture-art';
import { signTexture } from './signs';
import { center, TILE } from './world';
import type { Metro, Point, Room } from './world';

const ambience = { metro: 'metro-vent', slums: 'slum-steam', iron: 'iron-press', rot: 'rot-fluid', data: 'data-carrier', zero: 'zero-drift' } as const;

export class PassageSigns {
  private readonly fixtures = new Map<number, { board: Phaser.GameObjects.Image; trim: Phaser.GameObjects.Graphics; sound: Sound; vertical: boolean }[]>();
  private nextSound = 0;

  constructor(scene: Phaser.Scene, metro: Metro, sites: readonly Facility[], language: GameLanguage,
    styleFor: (metro: Metro, room: Room) => PlatformStyle) {
    for (const room of metro.rooms) {
      if (room.kind === 'secret') continue;
      const fixtures = [];
      for (const id of room.neighbors) {
        const next = metro.rooms.find(other => other.id === id)!;
        if (next.kind === 'secret') continue;
        const dx = next.gx - room.gx, dy = next.gy - room.gy;
        const style = styleFor(metro, next);
        const services = sites.filter(site => site.roomId === id);
        let sign: SignId = next.architecture?.plan ? familySigns[next.architecture.family] ?? style.sign : style.sign;
        if (sign === 'sign-entry' || sign === 'sign-arrow') sign = 'sign-staff';
        let hue = style.hue;
        let sound: Sound = ambience[metro.biome];
        if (next.kind === 'entry') { sign = 'sign-entry'; hue = 0x75dcb1; }
        else if (next.kind === 'boss') { sign = 'sign-restricted'; hue = 0xff9a62; }
        else if (services.some(site => site.kind === 'clinic')) { sign = 'sign-clinic'; hue = 0x6aebbb; sound = 'data-cooling'; }
        else if (services.length || sign === 'slum-market') { sign = 'slum-market'; hue = 0xf6aa65; sound = 'data-cooling'; }
        else if (next.station) sign = 'sign-rail';
        if (metro.biome === 'metro' && next.kind === 'combat' && !next.safe && !next.architecture?.plan && !next.station && next.style !== 3 && sign === 'sign-power') sign = 'sign-staff';
        if (sign === 'sign-power') { hue = 0xffba57; sound = 'metro-contact'; }
        const edge = (dx ? room.width : room.height) * TILE / 2 - 11;
        const origin = center(room);
        const board = scene.add.image(0, 0, signTexture(scene, sign, metro.biome, hue, language, 2))
          .setScale(.40).setDepth(5.3).setVisible(false);
        const half = Math.round(board.displayWidth / 2);
        const x = Math.round(origin.x + dx * (edge - half) - dy * (half + 16));
        const y = Math.round(origin.y + dy * edge + dx * 24);
        board.setPosition(x, y);
        const trim = scene.add.graphics().setPosition(x, y + board.displayHeight / 2 + 2).setDepth(5.25).setVisible(false);
        // Lit sill and a direction cut into the bracket below the lettering.
        trim.fillStyle(hue, .18).fillRect(-half, 0, half * 2, 4)
          .fillStyle(0x101923).fillRect(-5, 0, 10, 8).fillStyle(hue)
          .fillTriangle(dx * 4, 4 + dy * 4, -dx * 2 - dy * 3, 4 - dy * 2 + dx * 3,
            -dx * 2 + dy * 3, 4 - dy * 2 - dx * 3);
        if (sign === 'sign-clinic') trim.fillRect(-half, -5, 6, 2).fillRect(-half + 2, -7, 2, 6);
        fixtures.push({ board, trim, sound, vertical: !!dy });
      }
      this.fixtures.set(room.id, fixtures);
    }
  }

  clearLabel(room: Room, label: Phaser.GameObjects.Image) {
    const origin = center(room);
    for (const { board, trim, vertical } of this.fixtures.get(room.id) ?? []) {
      if (Math.abs(label.x - board.x) > (label.displayWidth + board.displayWidth) / 2 + 3 ||
          Math.abs(label.y - board.y) > (label.displayHeight + board.displayHeight) / 2 + 9) continue;
      // Move the entire bracket across the same opening, including its arrow.
      if (vertical) {
        board.x = trim.x = 2 * origin.x - board.x;
      } else {
        const dy = 2 * (origin.y - board.y);
        board.y += dy;
        trim.y += dy;
      }
    }
  }

  labels(room: Room) {
    return this.fixtures.get(room.id)?.map(({ board }) => board.getBounds()) ?? [];
  }

  reveal(room: Room) {
    for (const { board, trim } of this.fixtures.get(room.id) ?? []) { board.setVisible(true); trim.setVisible(true); }
  }

  listen(room: Room, player: Point, elapsed: number, hear: (cue: Sound, point: Point) => void) {
    if (elapsed < this.nextSound) return;
    this.nextSound = elapsed + .45;
    for (const { board, sound } of this.fixtures.get(room.id) ?? []) {
      if (Math.hypot(board.x - player.x, board.y - player.y) > 46) continue;
      hear(sound, board);
      this.nextSound = elapsed + 9;
      break;
    }
  }
}

// Two independent circuits and a separate security seal, mounted on the device.
export function paintAccess(panel: Phaser.GameObjects.Graphics, relays: readonly Room[], gate: boolean, guarded: boolean) {
  panel.clear().fillStyle(0x0b111c).fillRect(-8, -3, gate ? 24 : 16, 8);
  relays.forEach((relay, i) => {
    const x = -6 + 7 * i;
    const online = relay.relay === 'online';
    panel.fillStyle(online ? 0x65ffbd : 0x877456).fillRect(x, -1, 4, 4);
    if (online) panel.fillStyle(0xdcfff5).fillRect(x, -1, 4, 1);
    else panel.fillStyle(0x192331).fillRect(x + 1, 0, 2, 2);
  });
  if (gate && guarded) {
    panel.fillStyle(0xff9a64).fillTriangle(8, -1, 14, -1, 11, 4)
      .fillStyle(0x49282a).fillRect(11, 0, 1, 2);
  } else if (gate) panel.lineStyle(1, 0x81dcbc).lineBetween(8, 1, 10, 3).lineBetween(10, 3, 14, -1);
}
