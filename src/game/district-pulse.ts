import type Phaser from 'phaser';
import type { Audio } from './audio';
import type { View } from '../ui/view';
import type { Enemy, EnemyForce } from './enemies';
import type { Effects } from './fx';
import type { NetworkGrid } from './network-grid';
import type { Colony } from './colony';
import type { Anomalies } from './anomalies';
import type { Industry } from './industry';
import { blocked, move } from './motion';
import { gap, type Outing } from './outings';
import { inRoom, randomFrom, TILE, Tile, solid, type Metro, type Point, type Room } from './world';

interface Systems {
  view: View; audio: Audio; fx: Effects; force: EnemyForce;
  network?: NetworkGrid; colony?: Colony; anomalies?: Anomalies; industry?: Industry;
  hurt: () => void; crush: (enemy:Enemy)=>void;
}

const warnings = {
  metro:'Грузовой на пути! Сойди с подсвеченных рельсов. Патруль тоже попадёт под колёса.',
  slums:'На перекрёстке «Шипы» и «Рама». Сейчас сцепятся. Дай им разобраться между собой.',
  iron:'Аварийный пуск сборочной линии. На метках выйдут машины. Терминал ещё может их остановить.',
  rot:'Лопнули фильтры. Три выброса спор подряд. Двигайся или отключи вентиляцию на пульте.',
  data:'Архив принял нас за своих. Двенадцать секунд защита будет на нашей стороне.',
  zero:'Пространство плывёт! Смотри под ноги. Стабилизатор остановит новые разломы.'
} as const;

// Only a real, uninterrupted straight section of railway can carry the freight train.
function railway(metro: Metro, r: Room) {
  let best;
  for (const vertical of [false,true]) {
    const mid = vertical ? r.y : r.x, span = (vertical ? r.height : r.width) >> 1;
    const cross = vertical ? r.x : r.y, half = (vertical ? r.width : r.height) >> 1;
    for (let lane=cross-half;lane<=cross+half;lane++) {
      let count = 0;
      for (let i=mid-span; i<=mid+span; i++) {
        const tile = vertical ? metro.tiles[i]?.[lane] : metro.tiles[lane]?.[i];
        count = tile === (vertical ? Tile.TrackY : Tile.TrackX) ? count+1 : 0;
        if (count>=5 && (!best || count*TILE>best.length)) {
          best = {vertical, across:lane*TILE+8, start:(i-count+1)*TILE, length:count*TILE};
        }
      }
    }
  }
  return best;
}

export class DistrictPulse {
  private ink: Phaser.GameObjects.Graphics;
  private rail?: ReturnType<typeof railway>;
  private active = false;
  private flooded = false;
  private waterFrame = -1;
  constructor(scene:Phaser.Scene, private metro:Metro, private outing:Outing, private h:Systems, passengerStop?:number) {
    this.ink = scene.add.graphics().setDepth(5.36);
    const rand = randomFrom(metro.seed ^ 0x4abc845);
    if (!outing.surge && rand() < .58) {
      const choices = metro.rooms.filter(r=>r.kind==='combat' && !r.safe && !r.cleared &&
        r.id!==passengerStop && (metro.biome==='metro' ? !!railway(metro,r) : r.id!==outing.guest?.roomId));
      const room = choices[Math.floor(rand()*choices.length)];
      if (room) outing.surge = { roomId:room.id, age:0, stage:0 };
    }
    if (!outing.flood && ['metro','slums','iron'].includes(metro.biome) && rand()<.48) {
      const pipe=metro.rooms.filter(r=>r.kind==='combat' && !r.safe && !r.cleared && r.id!==outing.surge?.roomId &&
        r.id!==passengerStop && r.id!==outing.guest?.roomId && r.id!==outing.rescue?.roomId &&
        (metro.biome==='metro' ? [1,2,4,9,10].includes(r.style) : /цех|тоннел|шахт|дренаж|ремонт|мастерск|конвейер|склад|коллектор/i.test(r.name)));
      const room=pipe[Math.floor(rand()*pipe.length)];
      if(room) outing.flood={roomId:room.id,age:0};
    }
    const room = metro.rooms.find(r=>r.id===outing.surge?.roomId);
    if (room && metro.biome === 'metro') this.rail = railway(metro,room);
  }

  get timer() {
    if(this.flooded && this.outing.flood) return 'Прорыв трубы · '+Math.ceil(10-this.outing.flood.age)+' с';
    const s = this.outing.surge;
    if (!this.active || !s || s.age>=12) return '';
    const name = {metro:'Грузовой',slums:'Столкновение банд',iron:'Аварийный пуск',rot:'Споры',data:'Сбой опознавания',zero:'Искажение'}[this.metro.biome];
    const duration=this.rail ? 2.6+(this.rail.length+154)/116 : this.metro.biome==='iron' ? 2.5 : 12;
    return name+' · '+Math.max(1, Math.ceil(duration-s.age))+' с';
  }

  // The flow follows the service channel. Raised side strips remain dry.
  private flood(room:Room, player:Point, dt:number) {
    const f=this.outing.flood;
    if (!f || f.age>=10 || room.id!==f.roomId || !inRoom(room,player.x,player.y) ||
        room.safe || room.kind!=='combat') return false;
    const h=this.h, dir=room.id%2 ? 1 : -1;
    if (h.industry?.terminalPosition(true) && !h.industry.terminalPosition()) { f.age=10; return false; }
    if (!f.age) {
      h.view.transmit(['Кира','Прорвало трубу! Вода снесёт и тебя, и патруль. По краям прохода сухо.'],'urgent');
      h.audio.play('mill-steam',.74,.65);
    }
    const last=f.age;
    f.age=Math.min(10,last+dt);
    const mid=room.y*TILE+8;
    if(f.age>=2 && f.age<9) {
      const flow=dir*dt*(20+9*Math.sin(f.age*4));
      if(Math.abs(player.y-mid)<39) move(this.metro,player,flow,0,7);
      for(const e of h.force.active) if(e.hp>0 && e.room===room && Math.abs(e.y-mid)<39 && inRoom(room,e.x,e.y))
        move(this.metro,e,flow,0,e.radius);
      if(Math.floor(last)!==Math.floor(f.age)) h.audio.play('step-wet',.63,.37);
    }
    const frame=Math.floor(f.age*(h.fx.light ? 5 : 12));
    if(this.waterFrame===frame) return true;
    this.waterFrame=frame;
    const g=this.ink.clear(), span=Math.floor(room.width/2);
    const strength=Math.min(1,f.age/2,10-f.age);
    for(let i=-span;i<=span;i++) for(let j=-2;j<=2;j++){
      if (solid(this.metro.tiles[room.y+j][room.x+i])) continue;
      const x=(room.x+i)*TILE,y=(room.y+j)*TILE;
      const k=(i*17+j*31+200)%13;
      g.fillStyle(0x1b8cbb,(.16+k*.009)*strength).fillRect(x,y,16,16);
      if(j===0 && !(i%3)) g.lineStyle(1,0x93f1ff,.75*strength)
        .strokePoints([{x:x+8-dir*3,y:y+4},{x:x+8+dir*2,y:y+8},{x:x+8-dir*3,y:y+12}]);
      const offset=(Math.floor(f.age*23)+k)%12;
      g.fillStyle(0xb1faff,(.26+k*.022)*strength).fillRect(x+(dir===1 ? offset : 11-offset),y+k,5,1);
    }
    return true;
  }

  tick(room:Room, player:Point, dt:number) {
    const wet=this.flooded;
    this.flooded=this.flood(room,player,dt);
    if(this.flooded) { this.active=false; return; }
    if(wet) {this.ink.clear(); this.waterFrame=-1;}
    const s=this.outing.surge, h=this.h, biome=this.metro.biome;
    if (!s || s.age>=12 && !this.active) return;
    if (this.active) this.ink.clear();
    this.active = false;
    if (s.age>=12 || room.id!==s.roomId || room.kind!=='combat' || room.safe ||
        !inRoom(room,player.x,player.y)) {
      h.network?.fault(false);
      if (biome==='slums') h.force.gangWar = false;
      return;
    }
    const system=h.industry ?? h.colony ?? h.network ?? h.anomalies;
    if ((system && !system.terminalPosition()) || (biome==='metro' && !this.rail)) {
      s.age=12;
      h.network?.fault(false);
      return;
    }
    if (!s.age) {
      if ((biome==='slums' || biome==='iron') && (room.cleared || !h.force.alive)) {s.age=12;return;}
      if (biome==='slums' || biome==='iron') {
        s.marks = room.spawns.filter(p=>gap(player,p)>65 && !blocked(this.metro,p.x,p.y,12) &&
          h.force.active.every(e=>e.hp<=0 || gap(e,p)>20)).slice(0,2);
        // Fallback when patrols still occupy every spawn pad.
        for (const dx of [-3,3,-4,4]) {
          if (s.marks.length===2) break;
          const p={x:(room.x+dx)*TILE+8,y:room.y*TILE+8};
          if (inRoom(room,p.x,p.y,-1) && gap(player,p)>60 && !blocked(this.metro,p.x,p.y,12) &&
              s.marks.every(mark=>gap(mark,p)>32) && h.force.active.every(e=>e.hp<=0 || gap(e,p)>22)) s.marks.push(p);
        }
        if (!s.marks.length) { s.age=12; return; }
      }
      h.view.transmit(['Кира',warnings[biome]],'urgent');
      h.audio.play(({metro:'train',slums:'reinforce',iron:'iron-press',rot:'rot-breath',data:'data-carrier',zero:'zero-drift'} as const)[biome]);
    }
    this.active=true;
    s.age=Math.min(12,s.age+dt);
    if (biome==='metro') {
      this.freight(player,s);
    } else if (biome==='slums' || biome==='iron') {
      h.force.gangWar = biome==='slums' && s.age<12;
      if (!s.stage && s.marks) {
        for (const p of s.marks) {
          this.ink.lineStyle(1,0xffb629).strokeCircle(p.x,p.y,15)
            .strokeCircle(p.x,p.y,Math.max(1,15*(1-s.age/2.5)));
        }
        if (s.age>=2.5) {
          s.stage++;
          const free = s.marks.filter(p=>gap(p,player)>42 && !blocked(this.metro,p.x,p.y,12) &&
            h.force.active.every(e=>e.hp<=0 || gap(p,e)>e.radius+10));
          if (free.length && !room.cleared && h.force.alive) {
            const frame = h.force.active.some(e=>e.room===room && e.hp>0 && e.gang==='frame');
            h.force.deploy(free,biome==='iron' ? ['welder','ironMite'] :
              frame ? ['samurai','bandit'] : ['bandit','samurai']);
          }
          if (biome==='iron') s.age=12;
        }
      }
    } else if (biome==='data') h.network?.fault(s.age<12);
    else if (s.stage<3 && s.age>=1+s.stage*3.35) {
      const at = {x:player.x,y:player.y};
      if (biome==='rot') h.colony?.cloud(at,30,2.1,1.15);
      else h.anomalies?.add(at,(['gravity','slow','rift'] as const)[s.stage]);
      s.stage++;
    }
  }

  private freight(player:Point,s:NonNullable<Outing['surge']>) {
    const {across,start,length,vertical}=this.rail!;
    const head=Math.round((s.age-2.6)*116), tail=head-154;
    if (tail>=length) {s.age=12;return;}
    const g=this.ink;
    const rect=(x:number,y:number,w:number,h:number,tint:number,a=1)=>{
      const left=Math.max(x,0), right=Math.min(length,x+w);
      if (left>=right) return;
      g.fillStyle(tint,a);
      if (vertical) g.fillRect(across+y,start+left,h,right-left);
      else g.fillRect(start+left,across+y,right-left,h);
    };
    rect(0,-8,length,16,0xff5d27,.2);
    for (const y of [-8,7]) rect(0,y,length,1,0xffb62a);
    for (let i=0;i<length;i+=14) rect(i,-2,7,3,0xffd953,.74);
    if (head<0) return;
    for (let i=0;i<3;i++) {
      const x=head-50-i*52;
      rect(x,-7,50,14,0x101324);
      rect(x+1,-6,48,11,i ? 0x943e36 : 0x895431);
      rect(x+1,-6,48,2,0xf5a052);
      for(let rib=4;rib<42;rib+=6) {
        rect(x+rib,-4,2,8,0x412235);
        rect(x+rib+2,-4,1,7,0xce7046);
      }
      rect(x+42,-5,6,9,0x262540);
      rect(x+43,-4,4,7,i ? 0xb44e45 : 0x68ebff);
      for(const y of [-5,3]) rect(x+48,y,2,2,0xfff8a7);
    }
    const contact=(p:Point,id:number)=>{
      const d=(vertical?p.y:p.x)-start, side=(vertical?p.x:p.y)-across;
      if (Math.abs(side)>10 || d<Math.max(0,tail) || d>Math.min(head,length) || s.hits?.includes(id)) return false;
      (s.hits??=[]).push(id);
      this.h.fx.burst(p,0xffaf55,6,100);
      return true;
    };
    if (contact(player,-1)) this.h.hurt();
    for (const e of this.h.force.active) if (e.hp>0 && contact(e,e.id)) this.h.crush(e);
  }
}
