import Phaser from 'phaser';
import { neonFixtures, neonPalettes, neonPilot, neonProfiles } from './data/neon';
import type { Channel } from './data/neon';
import { bakeMotion, lightMotion } from './neon-activity';
import type { MetroProp } from './metro-pilot-decor';
import { bakeSpill, colorChannels, colorHex } from './neon-surface';
import type { Spill } from './neon-surface';
import { signTexture } from './signs';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { GameLanguage, SignId } from '../ui/sign-text';

type Sprite = Phaser.GameObjects.Image;
type Fixture = typeof neonFixtures[string];
type Palette = typeof neonPalettes['metro'];
type Emitter = Point & { kind: NonNullable<Fixture['activity']>[0]; hue: number; scale: number };
type Circuit = {
  sources: Spill[];
  fault?: Sprite;
  floor?: Sprite;
  emitter?: Emitter;
};

const damagedSigns = new Set(['outage', 'metro-depot-sidings', 'slum-backstreet', 'slum-bar-backroom', 'slum-drain-landing']);

export class NeonLighting {
  private readonly rooms = new Map<number, Circuit>();
  private readonly textures = new Set<string>();
  private readonly colors: Palette;
  private flickering?: Sprite;
  private pulse?: Sprite;

  constructor(private readonly scene: Phaser.Scene, private readonly world: Metro, private readonly language: GameLanguage) {
    this.colors = neonPalettes[world.biome];
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const key of this.textures) if (scene.textures.exists(key)) scene.textures.remove(key);
    });
  }

  mount(room: Room, items: MetroProp[], board: Sprite, label: SignId) {
    const biome = this.world.biome;
    const plan = room.architecture?.blueprint;
    const slums = biome === 'slums';
    const pilot = biome === 'metro' || slums;
    if (pilot && !room.station && (!plan || !neonPilot.has(plan))) return false;
    const profile = neonProfiles[biome];
    const family = room.architecture?.family;
    const signHue = family === 'depot' || family === 'market' ? this.colors.warm :
      biome === 'zero' ? this.colors.accent : this.colors.main;
    const ceiling = Math.max(board.displayWidth, slums ? 70 : 62);
    const boardSkin = signTexture(this.scene, label, this.world.biome, signHue, this.language, 2, true);
    board.setTexture(boardSkin).setScale(Math.min(.52, ceiling / board.width));

    const sources: Spill[] = [];
    let advertisement: Sprite | undefined;
    let emitter: Emitter | undefined;
    const mountPoints = items.filter((item): item is Sprite => item.type === 'Image' && !!neonFixtures[String(item.frame.name)]);
    // Fitters mount lights on the visible faces. Keep the facades ahead of secondary equipment.
    mountPoints.sort((a, b) => Number(String(b.frame.name).startsWith('slum-')) -
      Number(String(a.frame.name).startsWith('slum-')) || b.displayWidth - a.displayWidth);
    for (const item of mountPoints) {
      const name = String(item.frame.name);
      const fixture = neonFixtures[name];
      const x = item.x + (.5 - item.originX) * item.displayWidth;
      const top = item.y - item.originY * item.displayHeight;
      const y = top + item.displayHeight;
      const stallHue = name === 'slum-stall' ?
        y >= (room.y + 1.5) * TILE ? 'warm' : x < (room.x + .5) * TILE ? 'main' : 'accent' : undefined;
      const powerHue = name === 'station-power' && x > (room.x + .5) * TILE ? 'warm' : undefined;
      const channel = stallHue ?? powerHue ?? 'main';
      const spill = stallHue ?? powerHue ?? fixture.spill;
      if (spill && sources.length < profile.sources) {
        this.connect(room, { x, y }, this.colors[spill], profile.reach, sources);
      }
      if (!emitter && fixture.activity) {
        const [kind, u, v, color] = fixture.activity;
        emitter = { kind, x: Math.round(x + (u - .5) * item.displayWidth), y: Math.round(top + v * item.displayHeight),
          hue: this.colors[color], scale: Math.min(1, item.displayWidth / (kind === 'scan' ? 42 : 53)) };
      }
      if (!advertisement && fixture.ad) {
        const [sign, u, v] = fixture.ad;
        const skin = signTexture(this.scene, sign, this.world.biome, this.colors.accent, this.language, 2, true);
        advertisement = this.scene.add.image(Math.round(x + (u - .5) * item.displayWidth),
          Math.round(top + v * item.displayHeight), skin).setDepth(5.7).setVisible(false);
        advertisement.setScale(Math.min(.38, item.displayWidth * .66 / advertisement.width));
        items.push(advertisement);
      }
      this.energize(item, fixture, channel);
    }
    if (sources.length < profile.sources) this.connect(room, { x: board.x, y: board.y + board.displayHeight / 2 },
      signHue, slums ? 62 : 54, sources);
    if (!pilot && sources.length < profile.sources) {
      const { x, y } = center(room);
      for (const [dx, dy, color] of room.architecture?.plan?.definition.lights ?? []) {
        if (sources.length === profile.sources) break;
        this.connect(room, { x: x + dx * TILE, y: y + dy * TILE - 8 },
          this.colors[color === 0 ? 'main' : biome === 'zero' ? 'accent' : 'warm'], profile.reach * .84, sources);
      }
    }
    for (const item of items) {
      if (item.type === 'Image' && /^(station-)?wet$/.test(String(item.frame.name))) this.reflect(item as Sprite, sources);
    }
    this.rooms.set(room.id, { sources, emitter,
      fault: damagedSigns.has(room.station ?? plan ?? '') ? advertisement ?? board : undefined });
    return true;
  }

  private connect(room: Room, contact: Point, hue: number, reach: number, sources: Spill[]) {
    const column = Math.floor(contact.x / TILE), row = Math.floor(contact.y / TILE);
    let best: Spill | undefined;
    let distance = 55;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) {
      const cx = column + dx, cy = row + dy;
      if (Math.abs(cx - room.x) > (room.width >> 1) || Math.abs(cy - room.y) > (room.height >> 1) ||
          solid(this.world.tiles[cy]?.[cx] ?? Tile.Void)) continue;
      const x = cx * TILE + Math.max(2, Math.min(TILE - 2, contact.x - cx * TILE));
      const y = cy * TILE + Math.max(2, Math.min(TILE - 2, contact.y + 8 - cy * TILE));
      const gap = Math.hypot((x - contact.x) * 1.65, y - contact.y - 8) + (y < contact.y ? 9 : 0);
      if (gap >= distance || sources.some(lamp => Math.hypot(x - lamp.x, y - lamp.y) < TILE * 1.4)) continue;
      distance = gap;
      best = { x, y, hue, reach, direction: y >= contact.y ? 1 : -1 };
    }
    if (best) sources.push(best);
  }

  private reflect(item: Sprite, sources: readonly Spill[]) {
    let nearest: Spill | undefined;
    let range = 118;
    for (const source of sources) {
      const gap = Math.hypot(source.x - item.x, source.y - item.y);
      if (gap < range) { range = gap; nearest = source; }
    }
    if (!nearest) return;
    const hue = nearest.hue;
    this.repaint(item, String(hue), (ctx, w, h) => {
      const art = ctx.getImageData(0, 0, w, h);
      const colors = colorChannels(hue);
      const accent = colorChannels(this.colors.accent);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const index = (y * w + x) * 4;
        if (!art.data[index + 3]) continue;
        const base = (art.data[index] + art.data[index + 1] + art.data[index + 2]) / 3;
        // Tint the real ripple shapes from the sprite, leaving its dark water intact.
        const energy = Math.max(0, (base - 43) / 135) * (.52 + .16 * ((x >> 3) % 3));
        for (let i = 0; i < 3; i++) art.data[index + i] += (x < w * .67 ? colors : accent)[i] * energy;
      }
      ctx.putImageData(art, 0, 0);
    });
  }

  private energize(item: Sprite, fixture: Fixture, alternate: Channel) {
    const hue = (channel: Channel) => this.colors[channel === 'main' ? alternate : channel];
    this.repaint(item, alternate, (ctx, w, h) => {
      const art = ctx.getImageData(0, 0, w, h);
      for (const [u, v, length, channel, kind] of fixture.bulbs) {
        const x = Math.round(u * w), y = Math.round(v * h);
        const [r, g, b] = colorChannels(hue(channel));
        const wide = w * (kind === 'blade' ? .17 : length * .68 + .095);
        const tall = h * (kind === 'blade' ? length * .72 : kind === 'vessel' ? .31 : .17);
        for (let py = Math.max(0, Math.floor(y - tall)); py < Math.min(h, y + tall); py++) {
          for (let px = Math.max(0, Math.floor(x - wide)); px < Math.min(w, x + wide); px++) {
            const index = (py * w + px) * 4;
            if (!art.data[index + 3]) continue;
            const d = Math.hypot((px - x) / wide, (py - y) / tall);
            const level = Math.max(0, Math.floor((1 - d) * 5) / 5);
            const surface = (art.data[index] + art.data[index + 1] + art.data[index + 2]) / (3 * 255);
            const energy = level * (.15 + surface * .38);
            art.data[index] += r * energy;
            art.data[index + 1] += g * energy;
            art.data[index + 2] += b * energy;
          }
        }
      }
      ctx.putImageData(art, 0, 0);
      ctx.globalCompositeOperation = 'source-atop';
      for (const [u, v, length, channel, kind] of fixture.bulbs) {
        if (kind === 'vessel') {
          const x = Math.round((u - length / 2) * w), y = Math.round(v * h);
          const width = Math.round(w * length), lift = Math.round(h * .14);
          ctx.fillStyle = colorHex(hue(channel));
          ctx.globalAlpha = .19;
          ctx.fillRect(x, y - lift, width, lift * 2);
          ctx.globalAlpha = .52;
          ctx.fillRect(x + 1, y + lift - 2, width - 2, 2);
          ctx.fillRect(x + 1, y - lift + 2, 1, lift + 3);
          ctx.globalAlpha = .66;
          ctx.fillStyle = '#effffc';
          ctx.fillRect(x + 2, y - lift + 2, Math.floor(width * .32), 1);
          ctx.fillRect(x + width - 4, y - 2, 1, 3);
          ctx.globalAlpha = 1;
          continue;
        }
        const horizontal = kind !== 'blade';
        const width = horizontal ? Math.max(5, Math.round(w * length)) : 5;
        const height = horizontal ? (kind === 'screen' ? 8 : 4) : Math.max(7, Math.round(h * length));
        const x = Math.round(u * w - width / 2), y = Math.round(v * h - height / 2);
        ctx.fillStyle = '#171724';
        ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
        ctx.fillStyle = colorHex(hue(channel));
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#f9f4ff';
        if (kind === 'screen') {
          ctx.fillRect(x + 2, y + 2, Math.ceil(width * .6), 1);
          ctx.fillRect(x + 2, y + 5, Math.ceil(width * .36), 1);
        } else if (horizontal) {
          ctx.fillRect(x + 1, y + 1, width - 2, 1);
        } else {
          ctx.fillRect(x + 2, y + 1, 1, height - 2);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    });
  }

  private repaint(item: Sprite, variant: string, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
    const frame = item.frame;
    const name = String(frame.name);
    const key = `neon-fixture:${this.world.biome}:${item.texture.key}:${name}:${variant}`;
    if (!this.scene.textures.exists(key)) {
      const source = frame.source.image;
      if (source instanceof Uint8Array) return;
      const { cutX, cutY, cutWidth: w, cutHeight: h } = frame;
      const texture = this.scene.textures.createCanvas(key, w, h)! as Phaser.Textures.CanvasTexture;
      const ctx = texture.getContext();
      ctx.drawImage(source, cutX, cutY, w, h, 0, 0, w, h);
      draw(ctx, w, h);
      texture.add(name, 0, 0, 0, w, h);
      texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      texture.refresh();
      this.textures.add(key);
    }
    item.setTexture(key, name);
  }

  reveal(room: Room, light: boolean) {
    const circuit = this.rooms.get(room.id);
    if (!circuit) return;
    const key = `neon-spill:${this.world.seed}:${room.id}:${Number(light)}`;
    if (!this.scene.textures.exists(key)) {
      bakeSpill(this.scene, key, this.world, room, circuit.sources, light);
      this.textures.add(key);
    }
    circuit.floor ??= this.scene.add.image((room.x - (room.width >> 1)) * TILE,
      (room.y - (room.height >> 1)) * TILE, key).setOrigin(0).setDepth(2.15);
    circuit.floor.setTexture(key).setDisplaySize(room.width * TILE, room.height * TILE);
  }

  tick(room: Room, elapsed: number, animate: boolean) {
    const circuit = this.rooms.get(room.id);
    const fault = circuit?.fault;
    if (this.flickering && this.flickering !== fault) this.flickering.setAlpha(1);
    this.flickering = fault;
    const phase = (elapsed + room.id * .83) % 8.6;
    fault?.setAlpha(!animate ? 1 : phase < .16 ? .70 : phase > .26 && phase < .39 ? .88 : 1);
    const emitter = circuit?.emitter;
    const motion = animate && emitter && lightMotion(emitter.kind, elapsed, room.id);
    if (emitter && motion) {
      const key = `neon-motion:${emitter.kind}`;
      if (!this.scene.textures.exists(key)) {
        bakeMotion(this.scene, key, emitter.kind);
        this.textures.add(key);
      }
      this.pulse ??= this.scene.add.image(0, 0, key).setDepth(4.76);
      this.pulse.setTexture(key, String(motion.frame)).setPosition(emitter.x, emitter.y)
        .setScale(emitter.scale).setTint(emitter.hue).setAlpha(motion.alpha).setVisible(true);
    } else if (this.pulse?.visible) this.pulse.setVisible(false);
    return !!circuit;
  }
}
