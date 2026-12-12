import Phaser from 'phaser';
import type { Point } from './world';

export interface BattleTrace extends Point {
  kind: 'chip' | 'brass' | 'shell' | 'drop' | 'burn' | 'wet' | 'red' | 'oil' | 'blood';
  angle: number;
}

export const TRACE_LIMIT = 48;

export class BattleTraces {
  private marks: { trace: BattleTrace; sprite: Phaser.GameObjects.Image }[] = [];

  private soles = 0;
  private fluid: 'wet' | 'red' = 'wet';

  constructor(private readonly scene: Phaser.Scene) {
    if (!scene.textures.exists('boot-print')) {
      scene.textures.generate('boot-print', { data: ['.FF.','FFFF','.FF.','FFFF','....','.FF.','FFFF'], pixelWidth: 1 });
      for (const kind of ['blood','oil']) {
        const [dark,body,glint] = kind === 'blood' ? ['#320f25','#7e1934','#cb4044'] : ['#06091a','#10152e','#387180'];
        scene.textures.generate(kind+'-spill', {
          data:['......1.......2..','...0.10...11.....','....0110000110...','..01011111110..1.',
            '00111111001110...','..01221111111100.','0..011111112110..','.....001110000..0','..1....011..1....'],
          palette:{...Phaser.Create.Palettes.ARNE16,0:dark,1:body,2:glint}, pixelWidth:1
        });
      }
      scene.textures.generate('impact-crack', {
        data:['...........1.','..2...1..11..','...1.0011....','..1000002..1.','11000000111..',
          '..2000000....','..10002101...','.1...1...01..','....1......2.'],
        palette:{...Phaser.Create.Palettes.ARNE16,0:'#0a0a17',1:'#313047',2:'#938688'}, pixelWidth:1
      });
      scene.textures.generate('plasma-burn', {
        data: ['.....0....','..10000...','..0100100.','.00122100.','0012332100','..0012210.','...01010..','....00....'],
        palette: { ...Phaser.Create.Palettes.ARNE16, 0:'#170f1c',1:'#522835',2:'#b55138',3:'#e88449' }, pixelWidth: 1
      });
    }
  }

  step(at: Point, angle: number, foot: number, blood: boolean, wet: boolean, light: boolean) {
    if (blood) { this.fluid = 'red'; this.soles = 5; }
    else if (wet && (!this.soles || this.fluid === 'wet')) { this.fluid = 'wet'; this.soles = 3; }
    if (!this.soles) return;
    this.soles--;
    const side = foot % 2 ? 3 : -3;
    this.stamp({ kind: this.fluid, x: at.x - Math.sin(angle)*side, y: at.y + Math.cos(angle)*side + 4,
      angle: angle + Math.PI/2 }, light);
  }

  inBlood(at: Point) {
    return this.marks.some(({trace}) => (trace.kind === 'drop' || trace.kind === 'blood') && Math.hypot(trace.x-at.x, trace.y-at.y)<10);
  }

  stamp(trace: BattleTrace, light: boolean) {
    // Repeated fire at the same spot should leave one readable mark.
    if (this.marks.some(({ trace: old }) => old.kind === trace.kind && Math.hypot(old.x - trace.x, old.y - trace.y) < 6)) return;
    const limit = light ? TRACE_LIMIT / 2 : TRACE_LIMIT;
    while (this.marks.length > limit) this.marks.shift()!.sprite.destroy();
    const sprite = this.marks.length === limit ? this.marks.shift()!.sprite : this.scene.add.image(0, 0, '__WHITE');
    sprite.clearTint().setPosition(Math.round(trace.x), Math.round(trace.y)).setRotation(trace.angle)
      .setScale(1).setDepth(5.1).setAlpha(.88);
    this.marks.push({ trace, sprite });
    if (trace.kind === 'oil' || trace.kind === 'blood') {
      const width=1.2+(Math.floor(trace.x+trace.y)&3)*.14;
      sprite.setTexture(trace.kind+'-spill').setScale(width,1.15).setDepth(4.95);
      return;
    }
    if (trace.kind === 'chip') {
      sprite.setTexture('impact-crack').setDepth(6.35).setScale(.78);
      return;
    }
    if (trace.kind === 'burn') {
      sprite.setTexture('plasma-burn');
      return;
    }
    if (trace.kind === 'wet' || trace.kind === 'red') {
      sprite.setTexture('boot-print').setTint(trace.kind === 'wet' ? 0x7ad4dc : 0xb42748).setAlpha(.62);
      return;
    }
    const blood = trace.kind === 'drop';
    sprite.setTexture(blood ? 'effects' : 'living-effects', blood ? 'fragment' : 'casing')
      .setScale(blood ? .48 : .62).setDepth(5.1).setAlpha(.88)
      .setTint(blood ? 0xa62240 : trace.kind === 'shell' ? 0xd7805e : 0xcfad67);
  }

  checkpoint() { return this.marks.map(mark => mark.trace); }
}
