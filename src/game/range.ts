import Phaser from 'phaser';
import hall from '../art/shelter/range.webp';
import type { ImplantId, WeaponId } from './catalog';
import { drawEnemyFrame, facingOctant } from './enemy-art';
import type { Enemy, EnemyForce } from './enemies';
import { Tile, type Metro, type Point, type Room } from './world';
import { move } from './motion';

export const layouts = { pack:'Группа', line:'В ряд', moving:'В движении', heavy:'Тяжёлая цель' };
export interface Trial {
  guns:[WeaponId,WeaponId];
  mods:ImplantId[];
  layout:keyof typeof layouts;
}
export interface Results { total:number; peak:number; kills:number; shots:number }

export function preloadRange(scene:Phaser.Scene) {
  scene.load.image('home-range',hall);
}

// Training is a single closed room. It never needs a campaign seed or a checkpoint.
export function rangeMap():Metro {
  const room:Room={id:0,gx:0,gy:0,x:1,y:3,width:30,height:14,name:'Стрельбище',kind:'entry',style:0,
    safe:true,discovered:true,cleared:true,distance:0,neighbors:[],spawns:[]};
  const tiles=Array.from({length:18},(_,y)=>Array.from({length:32},(_,x)=>
    x===0 || x===31 || y<3 || y===17 ? Tile.Wall : Tile.Plate));
  return {seed:0,biome:'metro',entry:room,boss:room,secret:room,rooms:[room],relays:[],gate:[],tiles};
}

const positions = {
  pack:[[270,157],[312,126],[313,185],[350,157]],
  line:[[242,157],[292,157],[342,157],[392,157]],
  moving:[[265,157],[328,157],[390,157]],
  heavy:[[310,157]]
};

export class Range {
  readonly results:Results={total:0,peak:0,kills:0,shots:0};
  private readonly bars:Phaser.GameObjects.Graphics;
  private readonly labels:Phaser.GameObjects.Text[];
  private readonly slots:Point[];
  private readonly motion:number[];
  // Fifty 100 ms buckets bound the memory cost even during a long burst.
  private readonly buckets=new Float64Array(50);
  private tick=0;
  private recent=0;
  get rate() { return Math.round(this.recent/5); }

  constructor(scene:Phaser.Scene,private metro:Metro,private force:EnemyForce,private layout:Trial['layout']) {
    scene.add.image(256,144,'home-range').setDisplaySize(512,288).setDepth(-1);
    this.bars=scene.add.graphics().setDepth(11);
    this.slots=positions[layout].map(([x,y])=>({x,y}));
    this.motion=this.slots.map((_,i)=>i*2);
    this.labels=this.slots.map((point,i)=>{
      force.active.push(this.project(i));
      return scene.add.text(point.x,point.y,'',{fontFamily:'monospace',fontSize:12,
        fontStyle:'bold',color:'#fff4b6',stroke:'#090b14',strokeThickness:3})
        .setOrigin(.5,1).setDepth(15).setVisible(false);
    });
  }

  private project(index:number,old?:Enemy) {
    const heavy=this.layout==='heavy';
    const target=this.force.hologram(heavy?'brute':'gunner',this.slots[index],old?.sprite);
    target.hp=heavy?2000:160;
    return target;
  }

  score(enemy:Enemy,loss:number) {
    this.results.total+=loss;
    if (!enemy.hp) this.results.kills++;
    this.buckets[this.tick%50]+=loss;
    this.recent+=loss;
    this.results.peak=Math.max(this.results.peak,this.rate);
    this.labels[this.force.active.indexOf(enemy)].setText(String(Math.round(loss)));
  }

  update(time:number,dt:number,player:Point) {
    while (this.tick<Math.floor(time*10)) {
      const bucket=++this.tick%50;
      this.recent-=this.buckets[bucket];
      this.buckets[bucket]=0;
    }
    const g=this.bars.clear();
    this.force.active.forEach((unit,i)=>{
      const home=this.slots[i], sprite=unit.sprite;
      const label=this.labels[i];
      if (!unit.hp) {
        const age=time-unit.visual.deathAt!;
        sprite.setAlpha(Math.max(0,.88-age*2.7));
        drawEnemyFrame(sprite,unit.kind+'-death',4,age*3,false);
        g.lineStyle(1,0x6ffaff,.65).strokeCircle(home.x,home.y,Math.max(1,12*(1-age/.9)));
        if (age>.9 && Math.hypot(home.x-player.x,home.y-player.y)>21) {
          this.force.active[i]=this.project(i,unit);
        }
      } else {
        const moving=this.layout==='moving';
        if (moving) this.motion[i]+=dt*(unit.slowUntil > time ? .65 : 1.75);
        const y=home.y+(moving ? 56*Math.sin(this.motion[i]) : 0);
        const ease=1-Math.exp(-dt*5);
        move(this.metro,unit,unit.knockX*dt+(home.x-unit.x)*ease,unit.knockY*dt+(y-unit.y)*ease,unit.radius);
        unit.knockX*=1-ease; unit.knockY*=1-ease;
        const facing=facingOctant(Math.atan2(player.y-unit.y,player.x-unit.x));
        drawEnemyFrame(sprite,unit.kind+(moving?'-move':'-idle'),facing,time*(moving?1.65:.8),true);
        sprite.setPosition(Math.round(unit.x),Math.round(unit.y)).setVisible(true)
          .setAlpha(time < unit.flashUntil ? 1 : .86).setTint(time<unit.flashUntil?0xffb378:0x84faff);
        const top=unit.y-(unit.kind==='brute'?28:21);
        g.lineStyle(1,0x00eeff,.8).strokeEllipse(unit.x,unit.y+9,27,7,16);
        g.fillStyle(0x040717).fillRect(unit.x-14,top,28,4)
          .fillStyle(0x69fcff).fillRect(unit.x-13,top+1,26*unit.hp/(unit.kind==='brute'?2000:160),2);
      }
      const age=time-unit.flashUntil+.095;
      label.setVisible(unit.flashUntil>0 && age<.45).setPosition(Math.round(unit.x),Math.round(unit.y-28-age*22));
    });
  }
}
