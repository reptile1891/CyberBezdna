import Phaser from 'phaser';
import refuge from '../art/shelter/refuge.webp';
import people from '../art/shelter/crew.webp';
import { animate } from './animation';
import { facingOctant } from './enemy-art';
import type { Controls } from './controls';
import type { Audio } from './audio';
import type { View } from '../ui/view';
import type { MobileDisplay } from '../ui/mobile';
import type { Point } from './world';
import { keyName } from './input-settings';
import { remembered } from './city';
import { divers } from './data/outcasts';
import { isCrewId } from './data/shelter-story';

export function preloadShelter(scene: Phaser.Scene) {
  scene.load.image('home-station', refuge);
  scene.load.spritesheet('home-crew', people, {frameWidth:512, frameHeight:1024});
}

// Foot positions, destination on the floor, and label anchor are in the same 512 × 288 room.
const staff = {
  vera: { x:151, y:121, frame:2 },
  kira: { x:355, y:123, frame:0 },
  mark: { x:99, y:173, frame:1 }
};
const places = {
  lift:    { x:256, y:100, label:'В экспедицию', action:'Выбрать маршрут', pin:[256,59], color:'#ffca60' },
  vera:    { x:182, y:136, label:'Вера', action:'Поговорить с Верой', pin:[151,66], color:'#7affbc' },
  kira:    { x:324, y:138, label:'Кира', action:'Поговорить с Кирой', pin:[355,68], color:'#71f4ff' },
  archive: { x:448, y:131, label:'Архив', action:'Открыть архив', pin:[473,82], color:'#bfa2ff' },
  mark:    { x:130, y:156, label:'Марк', action:'Поговорить с Марком', pin:[99,119], color:'#ffb26b' },
  gear:    { x:149, y:184, label:'Снаряжение', action:'Выбрать снаряжение', pin:[132,225], color:'#ffbf69' },
  table:   { x:349, y:194, label:'Стол дайверов', action:'Присесть за стол', pin:[395,222], color:'#ff91bf' }
} as const;
export type Stop = keyof typeof places;
export type Arrival = 'start' | 'recovery' | 'return';
const ids = Object.keys(places) as Stop[];
const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = Phaser.Math.Clamp;

function closestStop(feet:Point) {
  let nearest:Stop|undefined;
  let best=1;
  for (const id of ids) {
    // Approach a speaker from either side. The automatic route stops beside them.
    const d=isCrewId(id) ? distance(feet,staff[id])/41 : distance(feet,places[id])/26;
    if (d<best) { best=d; nearest=id; }
  }
  return nearest;
}

// Every vertical strip of floor opens onto the same clear central aisle.
function floor(x:number) {
  const top = x>235 && x<279 ? 86 : x<70 || x>432 ? 126 :
    Math.abs(x-staff.vera.x)<17 || Math.abs(x-staff.kira.x)<17 ? 135 : x>367 && x<412 ? 123 : 115;
  const bottom = x<118 ? Math.abs(x-staff.mark.x)<17 ? 157 : 165 :
    x<165 ? 192 : x>412 ? 176 : x>351 ? 196 : 254;
  return {top,bottom};
}

interface Options { audio:Audio; controls:Controls; mobile:MobileDisplay; view:View; arrival:Arrival }

export class Shelter extends Phaser.Scene {
  constructor() { super('shelter'); }
  private opt!: Options;
  private panel!: HTMLElement;
  private legs!: Phaser.GameObjects.Image;
  private body!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Ellipse;
  private glow!: Phaser.GameObjects.Graphics;
  private feet:Point={x:256,y:198};
  private route:Point[]=[];
  private goal?: Stop;
  private near?: Stop;
  private facing=6;
  private clock=0;
  private stride=0;
  private frame=-1;
  private wasTouch?: boolean;
  private flash?: Phaser.GameObjects.Arc;
  private guests:Phaser.GameObjects.Image[]=[];

  create(options:Options) {
    this.opt=options;
    const {view,mobile,controls,audio,arrival}=options;
    this.clock=this.stride=0;
    this.frame=-1;
    this.wasTouch=undefined;
    this.near=this.goal=undefined;
    this.route=[];
    this.guests=[];
    this.feet=arrival==='recovery' ? {x:182,y:150} : arrival==='return' ? {x:256,y:131} : {x:256,y:205};
    this.facing=arrival==='start' ? 6 : 2;
    mobile.useMetroPilot(true);
    controls.enable(true);
    audio.scene('menu','safe',true);
    this.add.image(256,144,'home-station').setDisplaySize(512,288);
    this.glow=this.add.graphics().setDepth(1);
    for(const {x,y,frame} of Object.values(staff)) {
      this.add.ellipse(x,y,30,7,0x080716,.62).setDepth(y-1);
      this.add.image(x,y+1,'home-crew',frame).setOrigin(.5,1).setDisplaySize(24,48).setDepth(y);
    }
    // Returning contacts gather by the table. The other names remain in the table log.
    const contacts=remembered(view.stats.history).contacts ?? [];
    for(const [i,index] of contacts.slice(-2).entries()) {
      const x=385+i*45, y=195-i*9;
      this.add.ellipse(x,y,24,6,0x10091d,.56).setDepth(y-1);
      for(const part of ['legs','body']) this.guests.push(this.add.image(x,y-17,'metro-pilot-diver',
        'diver-'+part+'-2-idle/0').setTint(divers[index].tint).setDepth(y));
    }
    this.shadow=this.add.ellipse(0,0,29,8,0x080a1e,.62);
    this.legs=this.add.image(0,0,'metro-pilot-diver','diver-legs-6-idle/0');
    this.body=this.add.image(0,0,'metro-pilot-diver','diver-body-6-idle/0');
    this.flash=this.add.circle(0,0,5).setStrokeStyle(1,0x88ffff,.9).setDepth(4).setVisible(false);

    const ui=this.panel=view.shelterHud;
    ui.innerHTML=`
      <div class="home-banner"><b>УБЕЖИЩЕ</b><span>Ядра <strong data-cores></strong></span></div>
      <nav class="home-nav">${view.stats.activeRun ? '<button data-action="continue">Продолжить</button>' : ''}
        <button data-action="menu">Меню</button></nav>
      ${ids.map(id=>`<button type="button" class="home-pin" data-place="${id}" style="--ink:${places[id].color}"><span>${places[id].label}</span></button>`).join('')}
      <div class="home-instructions"><span data-help></span><button type="button" data-use hidden></button></div>`;
    for(const id of ids) {
      ui.querySelector<HTMLElement>('[data-place="'+id+'"]')!.onclick=()=>this.visit(id);
    }
    ui.querySelector<HTMLElement>('[data-use]')!.onclick=()=>this.use();
    const canvas=this.game.canvas;
    const tap=(event: MouseEvent)=>{
      if (view.panel || !view.atHome || mobile.waitingForLandscape || event.button!==0) return;
      const cursor=mobile.toCanvas({x:event.clientX,y:event.clientY});
      const p=this.cameras.main.getWorldPoint(cursor.x,cursor.y);
      for(const id of ['mark','kira','vera'] as const) {
        const a=staff[id];
        if(Math.abs(p.x-a.x)<19 && p.y>a.y-48 && p.y<=a.y+4) { this.visit(id);return; }
      }
      if(p.x>215 && p.x<295 && p.y<110) this.visit('lift');
      else if (p.x>431 && p.y<121) this.visit('archive');
      else if (p.x<160 && p.y>=194) this.visit('gear');
      else if (p.x>352 && p.y>=190) this.visit('table');
      else this.walkTo(p);
    };
    canvas.addEventListener('click',tap);
    const fit=()=>{
      const {width,height}=this.scale;
      // Preserve the artwork's aspect ratio. Crop only unoccupied edges on wide phones.
      const zoom=Math.min(width/468,height/238,Math.max(width/512,height/288));
      this.cameras.main.setZoom(zoom).centerOn(256,144);
      for(const id of ids) {
        const [x,y]=places[id].pin;
        const el=ui.querySelector<HTMLElement>('[data-place="'+id+'"]')!;
        el.style.left=(50+(x-256)*zoom*100/width)+'%';
        el.style.top=(50+(y-144)*zoom*100/height)+'%';
      }
    };
    fit();
    this.scale.on(Phaser.Scale.Events.RESIZE,fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.scale.off(Phaser.Scale.Events.RESIZE,fit);
      canvas.removeEventListener('click',tap);
      controls.enable(false);
      ui.replaceChildren();
    });
    this.near=closestStop(this.feet);
    this.paintPilot(false);
    this.hints();
  }

  private visit(id:Stop) {
    if(this.opt.view.panel) return;
    if(this.near===id) {this.use();return;}
    this.walkTo(places[id],id);
  }

  private walkTo(p:Point,id?:Stop) {
    const x=clamp(p.x,39,472), bounds=floor(x);
    const end={x,y:clamp(p.y,bounds.top,bounds.bottom)};
    const a=this.feet;
    this.goal=id;
    this.route=[];
    // Use a direct line whenever it clears the furniture and people's feet.
    const steps=Math.ceil(distance(a,end)/3);
    for(let i=1;i<steps;i++) {
      const y=a.y+(end.y-a.y)*i/steps;
      const {top,bottom}=floor(a.x+(x-a.x)*i/steps);
      if(y<top || y>bottom) {
        this.route.push({x:a.x,y:147},{x,y:147});
        break;
      }
    }
    this.route.push(end);
    this.flash?.setVisible(true).setPosition(x,end.y);
    this.hints();
  }

  private cancelWalk() {
    this.goal=undefined;
    this.route.length=0;
    this.flash?.setVisible(false);
  }

  private use() {
    if(!this.near || this.opt.view.panel) return;
    this.cancelWalk();
    this.opt.controls.reset();
    this.opt.audio.play(this.near==='lift' ? 'door' : 'ui');
    this.opt.view.visit(this.near);
  }

  private hints() {
    const {controls,view}=this.opt, keys=view.settings.keys;
    this.wasTouch=controls.touch;
    const ui=this.panel, near=this.near;
    for(const id of ids) {
      const label=ui.querySelector<HTMLElement>('[data-place="'+id+'"]')!;
      label.classList.toggle('selected',id===(this.goal ?? near));
    }
    ui.querySelector<HTMLElement>('[data-cores]')!.textContent=String(view.stats.cores);
    const help=ui.querySelector<HTMLElement>('[data-help]')!;
    const use=ui.querySelector<HTMLButtonElement>('[data-use]')!;
    use.hidden=!near || !!this.route.length;
    help.hidden=!use.hidden;
    if(near) use.textContent=(controls.touch?'':keyName(keys.interact[0])+' · ')+places[near].action;
    help.textContent=this.goal ? 'Идём · '+places[this.goal].label : controls.touch ? 'Левый стик или касание места' :
      [keys.up,keys.left,keys.down,keys.right].map(k=>keyName(k[0])).join('')+' · идти    '+keyName(keys.interact[0])+' · действие';
  }

  private paintPilot(walking:boolean) {
    const {x,y}=this.feet;
    const phase=walking ? this.stride : this.clock*.68;
    const clip=this.facing+(walking ? '-run':'-idle');
    animate(this.legs,'diver-legs-'+clip,phase,true,true);
    animate(this.body,'diver-body-'+clip,phase,true,true);
    const light=x<195 && y<158 ? 0xbfffe9 : x>315 && y<158 ? 0xb8edff : y<140 ? 0xffddaa : 0xffffff;
    this.shadow.setPosition(x,y).setDepth(y-1);
    for(const sprite of [this.legs,this.body]) sprite.setScale(.96).setTint(light)
      .setPosition(Math.round(x),Math.round(y)-23).setDepth(y);
  }

  update(_time:number,delta:number) {
    const {mobile,controls,view,audio}=this.opt;
    if(!view.atHome || view.panel || mobile.waitingForLandscape || document.hidden) {
      if(this.wasTouch!==undefined) {
        this.cancelWalk();
        controls.reset();
        this.wasTouch=undefined;
      }
      return;
    }
    const dt=Math.min(.05,delta/1000);
    this.clock+=dt;
    const a=this.feet, before={...a};
    const input=controls.movement, magnitude=Math.hypot(input.x,input.y);
    const step=115*dt;
    let arrived:Stop|undefined;
    const movingTo=this.route.length>0;
    if(magnitude>.01) {
      this.cancelWalk();
      const dx=input.x*step/Math.max(1,magnitude), dy=input.y*step/Math.max(1,magnitude);
      const x=clamp(a.x+dx,39,472), b=floor(x);
      if(a.y>=b.top && a.y<=b.bottom) a.x=x;
      const {top,bottom}=floor(a.x);
      a.y=clamp(a.y+dy,top,bottom);
    } else if(this.route.length) {
      const p=this.route[0], d=distance(a,p);
      if(d<=step) {
        a.x=p.x; a.y=p.y;
        this.route.shift();
        if(!this.route.length) {arrived=this.goal;this.cancelWalk();}
      } else {
        a.x+=(p.x-a.x)*step/d;
        a.y+=(p.y-a.y)*step/d;
      }
    }
    const travel=distance(a,before);
    if(travel>0) {
      this.facing=facingOctant(Math.atan2(a.y-before.y,a.x-before.x));
      const last=Math.floor(this.stride*2);
      this.stride+=travel/53;
      if(Math.floor(this.stride*2)!==last) audio.play('step-metal',last%2 ? .93 : 1.04,.38);
    }
    const near=travel>0 ? closestStop(a) : this.near;
    if(near!==this.near || this.wasTouch!==controls.touch || movingTo!==!!this.route.length) {
      this.near=near;
      this.hints();
    }
    if(arrived) {
      const target=isCrewId(arrived) ? staff[arrived] : {x:places[arrived].pin[0],y:places[arrived].pin[1]};
      this.facing=facingOctant(Math.atan2(target.y-a.y,target.x-a.x));
    }
    this.paintPilot(!arrived && travel>.01);
    if(controls.take('interact') || arrived) this.use();
    const frame=Math.floor(this.clock*(view.settings.quality==='light' ? 6 : 12));
    if(this.frame!==frame) {this.frame=frame;this.ambient();}
  }

  private ambient() {
    const t=this.clock,g=this.glow.clear();
    const {quality,flashes,effects}=this.opt.view.settings;
    const low=quality==='light' || effects==='reduced';
    this.guests.forEach((sprite,i)=>{
      const part=i%2 ? 'body' : 'legs';
      animate(sprite,'diver-'+part+'-'+(i<2 ? 1 : 3)+'-idle',t*.55+i*.01,true,true);
      sprite.setScale(.72);
    });
    const beat=flashes && !low ? .6+.35*Math.sin(t*3) : .74;
    for(let i=0;i<3;i++) {
      const y=10+i*4;
      g.lineStyle(1.5,0xffed86,(Math.floor(t*4)%4===i ? .98:.25))
        .lineBetween(252,y,257,y+4).lineBetween(257,y+4,262,y);
    }
    g.fillStyle(0x5cfdb3,beat*.17).fillEllipse(128,52,48,37,12)
      .fillStyle(0xa6fdff,.45).fillRect(354,58+Math.floor(t*20)%17,22,1)
      .fillStyle(0xffcc66,beat*.14).fillEllipse(256,100,75,15,12);
    if(low) return;
    for(const [x,y] of [[47,183],[406,202],[481,169]]) {
      g.fillStyle(0xff8726,beat*.13).fillEllipse(x,y,42,37,10);
    }
    for(let i=0;i<12;i++) {
      const h=(t*.24+i*.283)%1;
      const x=Math.round(390+i%2*29+Math.sin(h*5+i)*2);
      g.fillStyle(0xffdcbe,.48*(1-h)).fillRect(x,Math.round(205-h*14),1,2);
    }
    for(let i=0;i<18;i++) {
      const y=(i*17+t*4)%100;
      g.fillStyle(0xffdf8e,.6*Math.sin(y*.0314)).fillRect(Math.round(225+(i*19)%58+Math.sin(i+t)),45+y,1,1);
    }
  }
}
