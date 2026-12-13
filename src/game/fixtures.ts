import type { District } from './city';
import Phaser from 'phaser';
import type { Effects } from './fx';
import type { Sound } from './audio';
import type { MetroProp } from './metro-pilot-decor';
import { MAP_H, MAP_W, TILE, Tile, solid, type Metro, type Point, type Room } from './world';

// Small sacrificial faceplates. Routes, business signs and usable devices are never targets.
const plates = {
  monitor: [
    '011111111110','012222222210','012444244210','012424442210','012222222210','011111111310','000011110000'
  ],
  lamp: [
    '....0000....','.0111111110.','014444444410','013333333310','.0000000000.'
  ],
  pipe: [
    '..00....00..','001100001100','115511115511','553355553355','115511115511','001100001100','..00....00..'
  ],
  cable: [
    '00.......000','510.....0150','.1000000150.','.011553510..','..0000000...'
  ],
  bottles: [
    '..3....2....','..3....2..4.','.333..222.4.','.343..242.2.','.333..222.2.','555555555555','011111111110'
  ],
  window: [
    '055555555550','012241224210','012411241210','014211411210','012211222210','013313313310','055555555550'
  ],
  advert: [
    '006666666600','062226222260','062262662260','062666626260','062226222260','006666666600'
  ]
};
type Kind = keyof typeof plates;
const broken = {
  monitor: ['011111111110','010000010010','010001100010','010010100010','010000010010','011101111010','000011110000'],
  lamp: ['....0000....','.0111111110.','0110...00110','010......010','.0........0.'],
  pipe: ['..00....00..','001100..1100','115510.01511','55331...1355','115510.01511','001100..1100','..00....00..'],
  cable: ['00.......000','510.....0150','.10.....150.','.010....30..','..30........'],
  bottles: ['............','............','............','..3.....2...','.331..12..2.','555555555555','011111111110'],
  window: ['055555555550','011000001010','010000010010','010100000010','010000000110','011300100010','055555555550'],
  advert: ['001111111100','010001000010','010010100010','010110010010','010001000010','001111111100']
} satisfies Record<Kind, string[]>;
const palette = { ...Phaser.Create.Palettes.ARNE16, 0:'#090e1b',1:'#3b465c',2:'#197d99',3:'#ffa851',4:'#affeef',5:'#8195ab',6:'#ff518f'};
interface Mount extends Point {
  id: number;
  kind: Kind;
  style: number;
  sprite: Phaser.GameObjects.Image;
  room: number;
  next: number;
  light?: Phaser.GameObjects.Image;
  debris?: Phaser.GameObjects.Image;
}

// Furniture keeps its solid base after a hit. It never replaces pickups or terminals.
const wrecks = { cargo:'scrap', bench:'torn', case:'shards' } as const;
type Furnishing = { id:number; kind:keyof typeof wrecks; sprite:Phaser.GameObjects.Image; width:number };

export class Fixtures {
  private furniture = new Map<number, Furnishing>();
  private mounts = new Map<number, Mount>();
  private damaged = new Set<number>();
  private next = 0;

  private tag?: Phaser.GameObjects.Image;
  private readonly scan: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, world: Metro, saved: number[] = [], past?: District,
    private remember?: (scar: NonNullable<District['scar']>) => void) {
    this.scan=scene.add.graphics().setDepth(6.7);
    if (!scene.textures.exists('reef-tag')) {
      scene.textures.generate('reef-tag', { pixelWidth: 1, palette, data: [
        '....................4.......',
        '..66666...6...66..44444.....',
        '..66..66..6..666.44.4.44....',
        '..66..66..6.6.66.44.4.44....',
        '.666666..666..6..44.4.44....',
        '.66......66...6...44444.....',
        '.6.......6....6.....4....44.',
        '......666666666644444444....',
        '666666..........4...4.......',
        '.....6..........4...........'
      ]});
      scene.textures.generate('shattered', { pixelWidth: 1, palette, data: [
        '..25....5...','..5...4.....','.....2....55','4..55....2..','......2.....'
      ]});
    }
    let oldScar = past?.scar;
    for (const [prefix, set] of [['on-', plates], ['off-', broken]] as const) {
      for (const [kind, data] of Object.entries(set)) {
        const key = 'fixture-' + prefix + kind;
        if (!scene.textures.exists(key)) scene.textures.generate(key, { data, palette, pixelWidth: 1 });
      }
    }
    for (const room of world.rooms) {
      const rx = room.width >> 1, ry = room.height >> 1;
      const kinds: Kind[] = world.biome !== 'slums' ? ['monitor', 'lamp', 'pipe', 'cable'] :
        /Бар|Рынок|пассаж|Витрины/i.test(room.name) ? ['bottles', 'window', 'advert', 'lamp', 'cable'] :
        ['advert', 'lamp', 'window', 'pipe', 'cable'];
      const spots: Point[] = [];
      // Work along closed wall runs only, leaving passage centre lines clear.
      for (let x = room.x - rx + 1; x < room.x + rx; x++) {
        if (Math.abs(x - room.x) < 2) continue;
        for (let y = room.y - ry - 1; y < room.y - 1; y++) {
          const row = world.tiles[y];
          if (row?.[x] !== Tile.Wall || solid(world.tiles[y + 1][x]) ||
            row[x - 1] !== Tile.Wall || row[x + 1] !== Tile.Wall) continue;
          spots.push({x, y});
          break;
        }
      }
      const offset = (world.seed + room.id) % kinds.length;
      const count = Math.min(3, Math.ceil(spots.length / 3));
      const mounts = Array.from({length: count}, (_, i) => spots[Math.floor((i + .5) * spots.length / count)]);
      for (const sign of [-1, 1]) {
        const x = room.x + sign * (rx + 1);
        for (const dy of [ry - 2, 2 - ry, 2, -2]) {
          const y = room.y + dy;
          if (world.tiles[y]?.[x] !== Tile.Wall || solid(world.tiles[y][x - sign])) continue;
          mounts.push({ x, y });
          break;
        }
      }
      mounts.forEach(({x, y}, i) => {
        const id = y * MAP_W + x;
        if (this.mounts.has(id)) return;
        const kind = kinds[(offset + i) % kinds.length];
        const at = { x: x * TILE + 8, y: y * TILE + (i < count ? 12 : 8) };
        if (room.kind === 'combat' && !room.safe && oldScar?.style === room.style && oldScar.fixture === kind) {
          this.damaged.add(id);
          oldScar = undefined;
        }
        if (saved.includes(id)) this.damaged.add(id);
        const sprite = scene.add.image(at.x, at.y, 'fixture-' + (this.damaged.has(id) ? 'off-' : 'on-') + kind)
          .setDepth(6.6).setVisible(false);
        const light = kind === 'lamp' || kind === 'monitor' || kind === 'advert'
          ? scene.add.image(at.x, at.y, 'effects', 'local-light').setDisplaySize(36,24).setDepth(6.5)
            .setBlendMode(Phaser.BlendModes.ADD).setTint(kind === 'advert' ? 0xff368a : 0x4bddff)
            .setAlpha(.54).setVisible(false) : undefined;
        const debris = kind === 'lamp' || kind === 'monitor' || kind === 'window' || kind === 'bottles'
          ? scene.add.image(at.x - Math.sign(x-room.x)*(i<count ? 0 : 13), at.y+(i<count ? 11 : 0),
            'shattered').setDepth(5.2).setVisible(false) : undefined;
        this.mounts.set(id, { ...at, id, sprite, light, debris, room: room.id, kind, next: 0, style: room.style });
      });
      if (past && !this.tag && room.kind === 'combat' && !room.safe && room.relay) {
        // Fit a complete stencil to two unused wall tiles, including side walls.
        const position = (x: number, y: number, vertical: boolean) => {
          const second = { x: x + Number(!vertical), y: y + Number(vertical) };
          if (world.tiles[y]?.[x] !== Tile.Wall || world.tiles[second.y]?.[second.x] !== Tile.Wall ||
              this.mounts.has(y*MAP_W+x) || this.mounts.has(second.y*MAP_W+second.x)) return false;
          this.tag = scene.add.image((x+second.x+1)*8, (y+second.y+1)*8, 'reef-tag')
            .setDepth(6.4).setVisible(false).setAngle(vertical ? -84 : -5).setAlpha(.88)
            .setTint(past.boss ? 0xffec94 : 0xffffff);
          return true;
        };
        if (!spots.some(({x,y}) => position(x,y,false))) {
          for (let dy = -ry; dy < ry && !this.tag; dy++) {
            for (const sign of [-1,1]) {
              const x = room.x + sign*(rx+1), y = room.y+dy;
              if (!solid(world.tiles[y][x-sign]) && !solid(world.tiles[y+1][x-sign]) && position(x,y,true)) break;
            }
          }
        }
      }
    }
  }

  dress(world:Metro, props:readonly MetroProp[], saved?:number[]) {
    for (const sprite of props) {
      if (!(sprite instanceof Phaser.GameObjects.Image) || sprite.originY !== 1) continue;
      const frame = String(sprite.frame.name);
      const kind = frame==='bench' || frame==='station-bench' || frame==='seat' ? 'bench' :
        frame==='clinic-storage' || world.biome==='slums' && frame==='metro-pallet' ? 'case' :
        frame==='metro-pallet' || frame==='mill-cover' || frame==='slum-wall' || frame==='battery' ? 'cargo' : undefined;
      if (!kind || sprite.displayWidth>52) continue;
      const col=Math.floor(sprite.x/TILE), row=Math.floor((sprite.y-1)/TILE);
      if (!solid(world.tiles[row]?.[col])) continue;
      const id=MAP_W*MAP_H + row*MAP_W + col;
      const width=Math.round(sprite.displayWidth);
      const piece:Furnishing={id,kind,sprite,width};
      if (saved?.includes(id)) this.damaged.add(id);
      this.skin(piece);
      const left=Math.floor((sprite.x-width/2+1)/TILE), right=Math.floor((sprite.x+width/2-1)/TILE);
      for (let x=left;x<=right;x++) {
        for(let y=row;y>=row-Math.floor(width/32);y--) {
          if (!solid(world.tiles[y]?.[x])) break;
          this.furniture.set(y*MAP_W+x,piece);
        }
      }
    }
  }

  private skin({id,kind,sprite,width}:Furnishing) {
    if (!this.damaged.has(id)) return;
    sprite.setTexture('streetlife', wrecks[kind]);
    sprite.setScale(width/sprite.width);
  }

  canProject(point: Point) {
    return !this.tag || Math.abs(this.tag.x-point.x) > 22 || Math.abs(this.tag.y-point.y) > 22;
  }

  servicePoint(room: number, point: Point) {
    for (const at of this.mounts.values()) {
      if (at.room === room && !this.damaged.has(at.id) && Math.hypot(point.x - at.x, point.y - at.y) < 45) return at;
    }
  }

  checkpoint() { return [...this.damaged]; }

  hit(point: Point, outward: number, fx: Effects, sound: (sound: Sound, point: Point) => void) {
    // Projectile contact is up to one simulation sub-step outside the solid tile.
    for (const distance of [0, 3, 6, 9, 12]) {
      const col = Math.floor((point.x - Math.cos(outward) * distance) / TILE);
      const row = Math.floor((point.y - Math.sin(outward) * distance) / TILE);
      const key = row * MAP_W + col;
      const piece = this.furniture.get(key);
      if (piece?.sprite.visible && piece.sprite.active) {
        if (this.damaged.has(piece.id)) return;
        this.damaged.add(piece.id);
        this.skin(piece);
        const glass=piece.kind==='case';
        fx.burst(point,glass ? 0x8ffaff : piece.kind==='cargo' ? 0xffba57 : 0xe9aa94,8,66,outward);
        if (!fx.light) fx.atmosphere(point,'motes',glass ? 0x99ddff : 0xcda988,outward);
        sound(glass ? 'rot-glass' : 'crate',point);
        return;
      }
      const at = this.mounts.get(key);
      if (!at || !at.sprite.visible || Math.hypot(at.x - point.x, at.y - point.y) > 15) continue;
      if (this.damaged.has(at.id)) return;
      this.damaged.add(at.id);
      this.remember?.({ style: at.style, fixture: at.kind });
      at.light?.setVisible(false);
      at.debris?.setVisible(true);
      at.sprite.setTexture('fixture-off-' + at.kind);
      if (at.kind==='pipe' || at.kind==='cable') {
        fx.atmosphere(at,at.kind==='pipe' ? 'steam' : 'spark',at.kind==='pipe' ? 0xe7fbff : 0xff984d,outward);
        at.next=0;
      }
      else if (!fx.light) {
        fx.atmosphere(at,'motes',0xb7d2ef,outward);
        if(at.kind==='monitor' || at.kind==='lamp' || at.kind==='advert') fx.armorPlate(at,outward);
      }
      const glass = at.kind === 'bottles' || at.kind === 'window' || at.kind === 'lamp';
      fx.burst(at, glass ? 0x9feafa : 0xffc167, 6, 62, outward);
      sound(glass ? 'rot-glass' : at.kind === 'pipe' ? 'slum-steam' : 'electric', at);
      return;
    }
  }

  tick(room: Room, elapsed: number, fx: Effects, surveyed: (at: Point) => boolean) {
    if (elapsed < this.next) return;
    this.next = elapsed + .16;
    this.scan.clear();
    if (this.tag && !this.tag.visible && surveyed(this.tag)) this.tag.setVisible(true);
    let budget = fx.light ? 1 : 3;
    for (const at of this.mounts.values()) {
      if (!at.sprite.visible && surveyed(at)) at.sprite.setVisible(true);
      if (at.light) at.light.visible = at.sprite.visible && at.room === room.id && !fx.light && !this.damaged.has(at.id);
      if (at.debris) at.debris.visible = at.sprite.visible && this.damaged.has(at.id);
      if (at.room !== room.id || !at.sprite.visible) continue;
      const phase = elapsed + (at.id%13)*.38;
      if (!this.damaged.has(at.id)) {
        if(fx.light) continue;
        if(at.kind==='monitor' || at.kind==='advert') {
          const line = Math.floor(phase*4)%4;
          this.scan.fillStyle(at.kind==='monitor'?0xb3ffff:0xff9ebe,.62)
            .fillRect(at.x-4,at.y-2+line,8,1);
        } else if(at.kind==='pipe' && phase%3.8<1.1) {
          const drop=phase%3.8;
          if(drop<.76) this.scan.fillStyle(0x9fe5ff,.8).fillRect(at.x,at.y+3+Math.floor(drop*drop*19),1,2);
          else this.scan.lineStyle(1,0x9fe5ff,1.1-drop).strokeEllipse(at.x,at.y+15,(drop-.76)*29,3,8);
        }
        continue;
      }
      if (!budget || elapsed < at.next) continue;
      if (at.kind !== 'pipe' && at.kind !== 'cable') continue;
      const steam = at.kind === 'pipe';
      at.next = elapsed + (steam ? 1.4 : 2.7) + (at.id % 5) * .19;
      fx.atmosphere(at, steam ? 'steam' : 'spark', steam ? 0xa2bfcd : 0xffb565, steam ? -1.3 : 1.6);
      budget--;
    }
  }
}
