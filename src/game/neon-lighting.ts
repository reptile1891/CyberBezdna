import { ELEVATIONS, EREBUS_ATLAS } from './erebus-walls';
import Phaser from 'phaser';
import { neonFixtures, neonPalettes, neonPilot } from './data/neon';
import type { MetroProp } from './metro-pilot-decor';
import { bakeSpill, colorChannels, colorHex, lightCell } from './neon-surface';
import type { ActorLight, Spill } from './neon-surface';
import { signTexture } from './signs';
import { center, solid, TILE, Tile } from './world';
import type { Metro, Point, Room } from './world';
import type { GameLanguage, SignId } from '../ui/sign-text';
import { buildNight, slumNight } from './slum-night';
import type { SlumTheme } from './slum-night';

type Sprite = Phaser.GameObjects.Image;
type Fixture = typeof neonFixtures[string];
type Palette = typeof neonPalettes['metro'];
type Channel = keyof Omit<Palette, 'shadow'>;
type Circuit = {
  fixtures?: ReturnType<typeof buildNight>['fixtures'];
  sources: Spill[];
  fault?: Sprite;
  floor?: Sprite;
  night?: SlumTheme;
};

const damagedSigns = new Set(['outage', 'metro-depot-sidings']);

export class NeonLighting {
  private readonly rooms = new Map<number, Circuit>();
  private readonly textures = new Set<string>();
  private readonly colors: Palette;
  private flickering?: Sprite;
  private readonly actorCells = [new Map<number, ActorLight>(), new Map<number, ActorLight>()];
  private quality = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly world: Metro, private readonly language: GameLanguage) {
    this.colors = neonPalettes[world.biome];
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const key of this.textures) if (scene.textures.exists(key)) scene.textures.remove(key);
    });
  }

  mount(room: Room, items: MetroProp[], board: Sprite, label: SignId) {
    const plan = room.architecture?.blueprint;
    const theme = this.world.biome === 'slums' && slumNight(room);
    if (theme) {
      const key = `night-frontage:${this.world.seed}:${room.id}`;
      const night = buildNight(this.scene, key, this.world, room, theme, items, board);
      const sources: Spill[] = [];
      for (const texture of night.textures) this.textures.add(texture);
      for (const lamp of night.lamps) this.connect(room, lamp.foot, lamp.hue, lamp.reach, sources);
      for (const item of items) {
        if (item.type === 'Image' && String(item.frame.name) === 'station-wet') this.reflect(item as Sprite, sources);
      }
      this.rooms.set(room.id, { sources, night: theme, fixtures: night.fixtures, fault: night.fault });
      return true;
    }
    const biome = this.world.biome;
    const relit = biome === 'iron' || biome === 'rot' || biome === 'data';
    const core = biome === 'zero' && room.kind === 'boss';
    const equipment = items.filter(item => item.type === 'Image' &&
      (item.texture.key === EREBUS_ATLAS || item.texture.key === ELEVATIONS));
    if (!room.station && (equipment.length || relit || core)) {
      const sources: Spill[] = [];
      const reach = core ? 114 : relit ? 90 : 68;
      if (core) {
        const { x, y } = center(room);
        this.connect(room, { x: x - TILE * 5, y: y - TILE * 4 }, this.colors.accent, reach, sources);
        this.connect(room, { x: x + TILE * 5, y: y + TILE * 2 }, this.colors.main, reach, sources);
      }
      for (const lamp of equipment) {
        if (sources.length === 4) break;
        this.connect(room, { x: lamp.x, y: lamp.y + 5 },
          this.colors[sources.length % 2 ? 'accent' : 'main'], reach, sources);
      }
      if (relit || core) {
        const origin = center(room);
        for (const [x, y, color] of room.architecture?.plan?.definition.lights ?? []) {
          if (sources.length === 4) break;
          this.connect(room, { x: origin.x + x * TILE, y: origin.y + y * TILE - 8 },
            this.colors[color ? 'accent' : 'main'], reach - 12, sources);
        }
      }
      if (sources.length) {
        this.rooms.set(room.id, { sources });
        return true;
      }
    }
    if (!room.station && (!plan || !neonPilot.has(plan))) return false;
    const family = room.architecture?.family;
    const signHue = family === 'depot' ? this.colors.warm : this.colors.main;
    const ceiling = Math.max(board.displayWidth, 62);
    const boardSkin = signTexture(this.scene, label, this.world.biome, signHue, this.language, 2, true);
    board.setTexture(boardSkin).setScale(Math.min(.52, ceiling / board.width));

    const sources: Spill[] = [];
    const mountPoints = items.filter((item): item is Sprite => item.type === 'Image' && !!neonFixtures[String(item.frame.name)]);
    mountPoints.sort((a, b) => b.displayWidth - a.displayWidth);
    for (const item of mountPoints) {
      const name = String(item.frame.name);
      const fixture = neonFixtures[name];
      const x = item.x + (.5 - item.originX) * item.displayWidth;
      const top = item.y - item.originY * item.displayHeight;
      const y = top + item.displayHeight;
      const powerHue = name === 'station-power' && x > (room.x + .5) * TILE ? 'warm' : undefined;
      const channel = powerHue ?? 'main';
      const spill = powerHue ?? fixture.spill;
      if (spill && sources.length < 4) {
        this.connect(room, { x, y }, this.colors[spill], 67, sources);
      }
      this.energize(item, fixture, channel);
    }
    if (sources.length < 4) this.connect(room, { x: board.x, y: board.y + board.displayHeight / 2 },
      signHue, 54, sources);
    for (const item of items) {
      if (item.type === 'Image' && /^(station-)?wet$/.test(String(item.frame.name))) this.reflect(item as Sprite, sources);
    }
    this.rooms.set(room.id, { sources, fault: damagedSigns.has(room.station ?? plan ?? '') ? board : undefined });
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
        const tall = h * (kind === 'blade' ? length * .72 : .17);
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
    this.quality = Number(light);
    const circuit = this.rooms.get(room.id);
    if (!circuit) return;
    const key = `neon-spill:${this.world.seed}:${room.id}:${Number(light)}`;
    if (!this.scene.textures.exists(key)) {
      bakeSpill(this.scene, key, this.world, room, circuit.sources, light, this.actorCells[this.quality], circuit.night);
      this.textures.add(key);
    }
    circuit.floor ??= this.scene.add.image((room.x - (room.width >> 1)) * TILE,
      (room.y - (room.height >> 1)) * TILE, key).setOrigin(0).setDepth(2.15);
    circuit.floor.setTexture(key).setDisplaySize(room.width * TILE, room.height * TILE);
  }

  lightAt(position: Point) {
    return this.actorCells[this.quality].get(lightCell(position.x, position.y));
  }

  tick(room: Room, elapsed: number, animate: boolean) {
    const circuit = this.rooms.get(room.id);
    for (const fixture of circuit?.fixtures ?? []) {
      const rate = fixture.name === 'menu' || fixture.name === 'display' ? .65 : 5;
      const frame = fixture.name + '-' + (animate ? (Math.floor(elapsed * rate) + fixture.phase) % 4 : 0);
      if (fixture.sprite.frame.name !== frame) fixture.sprite.setFrame(frame);
    }
    const fault = circuit?.fault;
    if (this.flickering && this.flickering !== fault) this.flickering.setAlpha(1);
    this.flickering = fault;
    const phase = (elapsed + room.id * .83) % 8.6;
    fault?.setAlpha(!animate ? 1 : phase < .16 ? .70 : phase > .26 && phase < .39 ? .88 : 1);
    return !!circuit;
  }
}
