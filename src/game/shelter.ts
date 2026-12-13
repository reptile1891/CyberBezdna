import patient from '../art/shelter/patient.png';
import { buildWidth, SuitTrim } from './identity';
import neighbors from '../art/shelter/residents.webp';
import { readyToTalk, residentIds, residents, type ResidentId } from './data/residents';
import Phaser from 'phaser';
import things from '../art/shelter/keepsakes.webp';
import { residentStation, ShelterDetails } from './shelter-details';
import shift from '../art/shelter/shift.webp';
import { nightOperator, shelterCrew, team, updateResident, type Duty, type Residents } from './shelter-crew';
import { commonRoom, houseTalk, nightWatch, neighborTalk, radioCheck, rounds, settledTalk } from './data/home';
import type { StoryLine } from './data/story';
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
import { crew, crewForSpeaker, isCrewId, type CrewId } from './data/shelter-story';

export function preloadShelter(scene: Phaser.Scene) {
  scene.load.image('home-station', refuge);
  scene.load.image('home-patient',patient);
  scene.load.spritesheet('home-residents', neighbors, {frameWidth:96, frameHeight:128});
  scene.load.spritesheet('home-things', things, {frameWidth:256, frameHeight:256});
  scene.load.spritesheet('home-shift', shift, {frameWidth:96, frameHeight:128});
  scene.load.spritesheet('home-crew', people, {frameWidth:64, frameHeight:128});
}

// Foot positions, destination on the floor, and label anchor are in the same 512 × 288 room.
const places = {
  bunk:    { x:56, y:137, label:'Моя комната', action:'Войти в комнату', pin:[48,77], color:'#ffe0ad' },
  lift:    { x:256, y:100, label:'В экспедицию', action:'Выбрать маршрут', pin:[256,59], color:'#ffca60' },
  vera:    { x:182, y:136, label:'Вера', action:'Поговорить с Верой', pin:[151,66], color:'#7affbc' },
  kira:    { x:324, y:138, label:'Кира', action:'Поговорить с Кирой', pin:[355,68], color:'#71f4ff' },
  archive: { x:448, y:131, label:'Архив', action:'Открыть архив', pin:[473,82], color:'#bfa2ff' },
  mark:    { x:130, y:156, label:'Марк', action:'Поговорить с Марком', pin:[99,119], color:'#ffb26b' },
  gear:    { x:149, y:184, label:'Мастерская', action:'Открыть верстак', pin:[132,225], color:'#ffbf69' },
  table:   { x:349, y:194, label:'Стол дайверов', action:'Присесть за стол', pin:[395,222], color:'#ff91bf' }
} as const;
export type Stop = keyof typeof places;
export type Arrival = 'start' | 'recovery' | 'return' | 'bench' | 'bunk';
const ids = Object.keys(places) as Stop[];
const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y);
const clamp = Phaser.Math.Clamp;

function closestStop(feet:Point,staff:Residents) {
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
    (x>111 && x<202 || x>298 && x<406) ? 137 : 115;
  const bottom = x<118 ? 157 :
    x<165 ? 192 : x>412 ? 176 : x>351 ? 196 : 254;
  return {top,bottom};
}

export interface Options { audio:Audio; controls:Controls; mobile:MobileDisplay; view:View; arrival:Arrival }

export class Shelter extends Phaser.Scene {
  constructor() { super('shelter'); }
  private opt!: Options;
  private panel!: HTMLElement;
  private legs!: Phaser.GameObjects.Image;
  private body!: Phaser.GameObjects.Image;
  private trim!: SuitTrim;
  private shadow!: Phaser.GameObjects.Ellipse;
  private reflection!: Phaser.GameObjects.Image;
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
  private staff!:Residents;
  private sleeper!:Phaser.GameObjects.Graphics;
  private sleepUntil=0;
  private settled=new Set<string>();
  private details!:ShelterDetails;
  private atCat=false;
  private approachingCat=false;
  private talk!:HTMLElement;
  private pins!:Record<Stop,HTMLButtonElement>;
  private lines:readonly StoryLine[]=[];
  private line=0;
  private exchange=0;
  private household=0;
  private visitor=0;
  private welcome=false;
  private speaker?:string;
  private receiver!: Phaser.GameObjects.Image;
  private quiet=0;
  private desk!: Phaser.GameObjects.Graphics;
  private guests:Phaser.GameObjects.Image[]=[];
  private neighbor?:ResidentId;
  private tenants=new Map<ResidentId,Phaser.GameObjects.Image>();
  private stations=new Map<ResidentId,ReturnType<typeof residentStation>>();

  create(options:Options) {
    this.opt=options;
    const {view,mobile,controls,audio,arrival}=options;
    this.clock=this.stride=0;
    this.frame=-1;
    this.wasTouch=undefined;
    this.near=this.goal=undefined;
    this.route=[];
    this.guests=[];
    this.feet=arrival==='bunk' ? {x:56,y:137} : arrival==='bench' ? {x:149,y:184} : arrival==='recovery' ? {x:178,y:148} : arrival==='return' ? {x:256,y:131} : {x:256,y:205};
    this.facing=arrival==='start' ? 6 : 2;
    mobile.useMetroPilot(true);
    controls.enable(true);
    audio.scene('menu','safe',true);
    this.add.image(256,144,'home-station').setDisplaySize(512,288);
    this.glow=this.add.graphics().setDepth(1);
    this.details=new ShelterDetails(this,view.things,view.stats.evacuations+view.stats.wins);
    this.atCat=this.approachingCat=false;
    this.staff=shelterCrew(this);
    this.sleeper=nightOperator(this);
    this.settled.clear();
    this.sleepUntil=!view.stats.activeRun && view.stats.runs%3===2 && arrival==='start' ? 23 : 0;
    const returns=view.stats.wins+view.stats.evacuations;
    if(returns) this.add.image(79,222,'streetlife',returns%2?'pack':'books').setDisplaySize(16,12).setDepth(222);
    // Props sit on the bed, console and workbench of the painted station.
    // Match the visible height of the crew. The lower quarter of the frame is transparent.
    this.add.ellipse(124,82,45,4,0x081722,.63).setDepth(2);
    this.add.image(124,82,'home-patient').setOrigin(.5,.75).setDisplaySize(48,20).setDepth(2);
    this.add.image(172,77,'streetlife','ecg').setDisplaySize(18,14).setDepth(2);
    this.add.image(66,219,'streetlife','tools').setDisplaySize(26,20).setDepth(220);
    this.add.image(98,219,'streetlife','scout').setDisplaySize(27,19).setDepth(220);
    this.add.image(395,76,'streetlife','receiver').setDisplaySize(18,16).setDepth(2);
    this.receiver=this.add.image(95,213,'streetlife','receiver').setDisplaySize(10,9).setDepth(221).setVisible(false);
    this.desk=this.add.graphics().setDepth(221);
    this.tenants.clear();
    this.stations.clear();
    this.neighbor=undefined;
    this.syncResidents();
    this.speaker=undefined;
    // Let established households lead a shift too, rather than always opening on the crew.
    const changeover=this.tenants.size && view.stats.runs%4>=2;
    this.exchange=arrival==='bench' ? 2 : arrival==='bunk' ? 5 : changeover ? 1 : view.stats.runs%2 ? 3 : 0;
    this.household=this.visitor=view.stats.runs;
    const last=arrival==='return' || arrival==='recovery' ? view.stats.history[0] : undefined;
    this.welcome=!!last && !view.stats.activeRun;
    this.lines=this.welcome ? houseTalk(view.stats.runs,last,view.things) : this.sleepUntil ? nightWatch : this.nextTalk();
    this.line=0;
    this.quiet=this.welcome ? .7 : 2;
    // Returning contacts gather by the table. The other names remain in the table log.
    const contacts=(view.stats.city ?? remembered(view.stats.history)).contacts ?? [];
    for(const [i,index] of contacts.slice(-2).entries()) {
      const x=378+i*39, y=195-i*9;
      this.add.ellipse(x,y,24,6,0x10091d,.56).setDepth(y-1);
      for(const part of ['legs','body']) this.guests.push(this.add.image(x,y-20,'metro-pilot-diver',
        'diver-'+part+'-2-idle/0').setTint(divers[index].tint).setDepth(y));
    }
    this.shadow=this.add.ellipse(0,0,26,7,0x080a1e,.68);
    this.reflection=this.add.image(0,0,'metro-pilot-diver','diver-legs-6-idle/0')
      .setOrigin(.5,.05).setFlipY(true).setScale(.84,.5).setDepth(2).setAlpha(.18);
    this.legs=this.add.image(0,0,'metro-pilot-diver','diver-legs-6-idle/0');
    this.body=this.add.image(0,0,'metro-pilot-diver','diver-body-6-idle/0');
    this.trim=new SuitTrim(this,view.stats.look);
    this.flash=this.add.circle(0,0,5).setStrokeStyle(1,0x88ffff,.9).setDepth(4).setVisible(false);

    const ui=this.panel=view.shelterHud;
    ui.innerHTML=`
      <div class="home-banner">${view.things.length ?
        '<button data-action="keepsakes" aria-label="Осмотреть вещи в убежище" class="'+(view.newThings.size?'unseen':'')+'">УБЕЖИЩЕ ›</button>' :
        '<b>УБЕЖИЩЕ</b>'}<span>Ядра <strong data-cores></strong></span></div>
      <nav class="home-nav">${view.stats.activeRun ? '<button data-action="continue">Продолжить</button>' : ''}
        <button data-action="menu">Меню</button></nav>
      ${ids.map(id=>`<button type="button" class="home-pin" data-place="${id}" style="--ink:${places[id].color}"><span>${id==='table' && view.stats.history.length ? 'Стол · Дела' : places[id].label}</span></button>`).join('')}
      <aside class="home-talk radio-card" role="status" hidden></aside>
      <div class="home-instructions"><span data-help></span><button type="button" data-use hidden></button></div>`;
    this.talk=ui.querySelector('.home-talk')!;
    this.pins=Object.fromEntries([...ui.querySelectorAll<HTMLButtonElement>('[data-place]')]
      .map(button=>[button.dataset.place,button])) as Record<Stop,HTMLButtonElement>;
    for(const id of ids) this.pins[id].onclick=()=>this.visit(id);
    ui.querySelector<HTMLElement>('[data-use]')!.onclick=()=>this.use();
    const canvas=this.game.canvas;
    const tap=(event: MouseEvent)=>{
      if (view.panel || !view.atHome || mobile.waitingForLandscape || event.button!==0) return;
      const cursor=mobile.toCanvas({x:event.clientX,y:event.clientY});
      const p=this.cameras.main.getWorldPoint(cursor.x,cursor.y);
      for(const id of team) {
        const a=this.staff[id];
        if(Math.abs(p.x-a.x)<19 && p.y>a.y-48 && p.y<=a.y+4) { this.visit(id);return; }
      }
      for(const [id,sprite] of this.tenants) {
        const byEquipment=this.stations.has(id) && Math.abs(p.x-sprite.x+19)<=11 && p.y>sprite.y-30;
        if((byEquipment || Math.abs(p.x-sprite.x)<14 && p.y>sprite.y-59) && p.y<=sprite.y+3) {
          this.cancelWalk();
          this.hints();
          view.visitResident(id);
          return;
        }
      }
      const item=this.details.inspect(p);
      if (item) {
        this.cancelWalk();
        if (item==='cat') {
          const cat=this.details.cat!;
          if (this.atCat) this.pet();
          else {
            this.walkTo({x:cat.x+(cat.x<256 ? 21 : -21),y:cat.y+3});
            this.approachingCat=true;
          }
        } else view.inspectHome(item);
        this.hints();
        return;
      }
      if(p.x>215 && p.x<295 && p.y<110) this.visit('lift');
      else if (p.x<76 && p.y<121) this.visit('bunk');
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
        const x=isCrewId(id) ? this.staff[id].x : places[id].pin[0];
        const y=isCrewId(id) ? this.staff[id].y-54 : places[id].pin[1];
        const el=this.pins[id];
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
      this.tenants.clear();
      this.stations.clear();
      ui.replaceChildren();
    });
    this.near=closestStop(this.feet,this.staff);
    this.paintPilot(false);
    this.hints();
  }

  private syncResidents() {
    const stats=this.opt.view.stats;
    // Objects from completed cases appear on the next visit to the room, or as soon as the table closes.
    const props=['books','receiver','pack','tools','books','orchid'];
    const shelves=[[373,78],[384,239],[147,84]];
    stats.leads.endings.forEach((choice,i)=>{
      if(choice<0 || this.settled.has('case'+i)) return;
      const [x,y]=shelves[i];
      this.add.image(x,y,'streetlife',props[i*2+choice]).setDisplaySize(16,12).setDepth(y);
      this.settled.add('case'+i);
    });
    for(const id of residentIds) {
      if(stats.residents[id]?.place!=='home') continue;
      const {x,y,frame}=residents[id];
      if (!this.tenants.has(id)) {
        this.add.ellipse(x,y,25,6,0x080716,.62).setDepth(y-1);
        const sprite=this.add.image(x,y+1,'home-residents',frame).setOrigin(.5,1).setDisplaySize(36,48).setDepth(y);
        this.tenants.set(id,sprite);
        const item=({inga:'tools',rustam:'pack',lev:'books',asya:'receiver',nika:'receiver'} as const)[id];
        this.add.image(x+13,y,'streetlife',item).setOrigin(.5,1).setDisplaySize(16,13).setDepth(y+.1);
      }
      if (stats.residents[id]!.read && !this.stations.has(id)) {
        this.stations.set(id,residentStation(this,id,x-19,y-2));
      }
    }
  }

  private visit(id:Stop) {
    if(this.opt.view.panel) return;
    if(this.near===id) {this.use();return;}
    if (isCrewId(id)) {
      const actor=this.staff[id];
      const byRadio=id==='mark' && actor.x>260;
      this.walkTo({x:actor.x+(id==='kira' || byRadio ? -30 : 30),y:actor.y+(id==='mark' && !byRadio ? -20 : 16)},id);
    } else this.walkTo(places[id],id);
  }

  private walkTo(p:Point,id?:Stop) {
    const x=clamp(p.x,39,472), bounds=floor(x);
    const end={x,y:clamp(p.y,bounds.top,bounds.bottom)};
    const a=this.feet;
    this.approachingCat=false;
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
    this.approachingCat=false;
    this.goal=undefined;
    this.route.length=0;
    this.flash?.setVisible(false);
  }

  private pet() {
    this.facing=this.details.cat!.x<this.feet.x ? 4 : 0;
    if(this.details.stroke(this.clock)) this.opt.audio.play('ui',.68,.37);
  }

  private use() {
    if(this.neighbor && !this.opt.view.panel) {
      this.cancelWalk();
      this.opt.controls.reset();
      this.opt.view.visitResident(this.neighbor);
      return;
    }
    if (!this.near && this.atCat && !this.opt.view.panel) {this.pet();return;}
    if(!this.near || this.opt.view.panel) return;
    this.cancelWalk();
    this.opt.controls.reset();
    this.opt.audio.play(this.near==='lift' ? 'door' : 'ui');
    if(this.near==='bunk') this.scene.start('quarters',this.opt);
    else this.opt.view.visit(this.near);
  }

  private hints() {
    const {controls,view}=this.opt, keys=view.settings.keys;
    this.wasTouch=controls.touch;
    const ui=this.panel, near=this.near;
    for(const id of ids) {
      const label=this.pins[id];
      const pending=id==='table' && view.stats.leads.stages.some((stage,i)=>stage===3 && view.stats.leads.endings[i]<0);
      label.classList.toggle('has-story',pending || isCrewId(id) && view.stats.errands[id]==='waiting');
      label.classList.toggle('selected',id===(this.goal ?? near));
    }
    ui.querySelector<HTMLElement>('[data-cores]')!.textContent=String(view.stats.cores);
    const help=ui.querySelector<HTMLElement>('[data-help]')!;
    const use=ui.querySelector<HTMLButtonElement>('[data-use]')!;
    use.hidden=(!near && !this.atCat && !this.neighbor) || !!this.route.length;
    help.hidden=!use.hidden;
    if(!use.hidden) use.textContent=(controls.touch?'':keyName(keys.interact[0])+' · ')+
      (this.neighbor ? residents[this.neighbor].name+' · Поговорить' : near ? places[near].action : 'Погладить Шпалу');
    help.textContent=this.approachingCat ? 'Идём к Шпале' : this.goal ? 'Идём · '+places[this.goal].label : controls.touch ? 'Левый стик или касание места' :
      [keys.up,keys.left,keys.down,keys.right].map(k=>keyName(k[0])).join('')+' · идти    '+keyName(keys.interact[0])+' · действие';
  }

  private paintPilot(walking:boolean) {
    const {x,y}=this.feet;
    const phase=walking ? this.stride : this.clock*.68;
    const clip=this.facing+(walking ? '-run':'-idle');
    animate(this.legs,'diver-legs-'+clip,phase,true,true);
    animate(this.body,'diver-body-'+this.facing+(walking ? '-walk':'-rest'),phase,true,true);
    const light=x<195 && y<158 ? 0xbfffe9 : x>315 && y<158 ? 0xb8edff : y<140 ? 0xffddaa : 0xffffff;
    this.shadow.setPosition(x,y).setDepth(y-1);
    const lit=this.opt.view.settings.quality!=='light' && y<193;
    this.reflection.setVisible(lit);
    if(lit) this.reflection.setFrame(this.legs.frame.name).setPosition(Math.round(x),Math.round(y))
      .setTint(light).setAlpha(.18*Math.min(1,(193-y)/38));
    const width=buildWidth(this.opt.view.stats.look);
    this.reflection.scaleX=.84*width;
    for(const sprite of [this.legs,this.body]) sprite.setScale(.84*width,.84).setTint(light)
      .setPosition(Math.round(x),Math.round(y)-24).setDepth(y);
    this.trim.follow(this.body,this.facing);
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
    if (this.wasTouch===undefined) this.syncResidents();
    const dt=Math.min(.05,delta/1000);
    this.clock+=dt;
    const a=this.feet, before={...a};
    const input=controls.movement, magnitude=Math.hypot(input.x,input.y);
    const step=115*dt;
    let arrived:Stop|undefined;
    let petOnArrival=false;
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
        if(!this.route.length) {
          arrived=this.goal;
          petOnArrival=this.approachingCat;
          this.cancelWalk();
        }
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
    for(const id of team) {
      const actor=this.staff[id], old=actor.x, oldY=actor.y;
      const pin=this.pins[id];
      const called=id===this.goal || id===arrived || pin.matches(':active');
      if(id==='kira') {
        if(called || distance(a,actor)<46) this.sleepUntil=0;
        const asleep=this.clock<this.sleepUntil;
        this.sleeper.setVisible(asleep);
        actor.sprite.setVisible(!asleep);
        if(asleep) continue;
      }
      updateResident(actor,dt,a,called,this.duty(id));
      if (Math.round(actor.x)!==Math.round(old)) {
        pin.style.left=(50+(actor.sprite.x-256)*this.cameras.main.zoom*100/this.scale.width)+'%';
      }
      if (actor.y!==oldY) pin.style.top=(50+(actor.y-54-144)*this.cameras.main.zoom*100/this.scale.height)+'%';
    }
    let near=arrived ?? closestStop(a,this.staff);
    // Keep an explicitly selected destination ahead of nearby residents.
    let neighbor:ResidentId|undefined;
    if(!arrived && !this.route.length) {
      for(const [id,sprite] of this.tenants) {
        const d=distance(a,sprite);
        if(d>24 || near && distance(a,isCrewId(near) ? this.staff[near] : places[near])<=d) continue;
        near=undefined;
        neighbor=id;
        break;
      }
    }
    const atCat=this.details.nearCat(a);
    if(neighbor!==this.neighbor || atCat!==this.atCat || near!==this.near || this.wasTouch!==controls.touch || movingTo!==!!this.route.length) {
      this.neighbor=neighbor;
      this.atCat=atCat;
      this.near=near;
      this.hints();
    }
    if(arrived) {
      const target=isCrewId(arrived) ? this.staff[arrived] : {x:places[arrived].pin[0],y:places[arrived].pin[1]};
      this.facing=facingOctant(Math.atan2(target.y-a.y,target.x-a.x));
    }
    if(petOnArrival) this.pet();
    this.paintPilot(!arrived && !petOnArrival && travel>.01);
    if(controls.take('interact') || arrived) this.use();
    this.conversation(dt, travel>0 || !!this.route.length);
    const frame=Math.floor(this.clock*(view.settings.quality==='light' ? 6 : 12));
    if(this.frame!==frame) {this.frame=frame;this.ambient();}
  }

  private nextTalk() {
    const slot=this.exchange++%6;
    if(slot===0) return radioCheck;
    if(slot===3) return rounds;
    const home=[...this.tenants.keys()];
    if(slot===5 && home.length>1) {
      const visits=commonRoom.filter(({pair})=>pair.every(id=>this.tenants.has(id)));
      if(visits.length) return visits[(this.opt.view.stats.runs+Math.floor((this.exchange-1)/6))%visits.length].lines;
    }
    if (home.length && slot%3===1) {
      const id=home[this.visitor++%home.length];
      return this.opt.view.stats.residents[id]?.read===residents[id].chapters.length ? settledTalk[id] : neighborTalk[id];
    }
    return houseTalk(this.household++,undefined,this.opt.view.things);
  }

  private partner(name:string) {
    if(!this.speaker || !this.lines.some(([who])=>who===name)) return;
    const other=this.lines.find(([who])=>who!==name)?.[0];
    if (!other) return;
    const colleague=crewForSpeaker(other);
    if (colleague) return this.staff[colleague];
    for (const [id,sprite] of this.tenants) if (residents[id].name===other) return sprite;
  }

  private duty(id:CrewId):Duty|undefined {
    if (!this.speaker && this.quiet>3) return;
    if (this.welcome) {
      if(id==='vera' && this.opt.arrival==='recovery') return {x:153,face:this.feet.x};
      if(id==='kira') return {x:308,face:this.feet.x};
      if(id==='mark' && this.opt.arrival==='return') return {x:158,face:this.feet.x};
    }
    if (this.lines===radioCheck) {
      if(id==='mark') return {x:314,face:355};
      if(id==='kira') return {x:355,face:314,work:this.line===3};
    }
    if (this.lines===rounds) {
      if(id==='vera') return {x:134,face:124,work:this.line>0};
      if(id==='kira') return {x:351,face:385,work:this.line===2};
    }
    const other=this.partner(crew[id].name);
    if(other) return {x:this.staff[id].x,face:other.x};
  }

  private endTalk(delay:number) {
    this.talk.hidden=true;
    this.talk.classList.remove('above-prompt');
    this.speaker=undefined;
    for(const id of team) this.pins[id].classList.remove('speaking');
    this.welcome=false;
    this.lines=this.nextTalk();
    this.line=0;
    this.quiet=delay;
  }

  private conversation(dt:number,moving:boolean) {
    // Recovery starts beside Vera. Keep her interaction button available during the greeting.
    const prompt=this.near || this.neighbor || this.atCat;
    if (this.lines===nightWatch && this.clock>=this.sleepUntil) this.endTalk(5);
    if (this.opt.view.panel || !this.welcome && (moving || prompt || this.feet.y>215)) {
      if (this.speaker || this.welcome || this.lines===radioCheck && this.staff.mark.x>110) this.endTalk(10);
      this.quiet=Math.max(this.quiet,4);
      return;
    }
    if(this.welcome) this.talk.classList.toggle('above-prompt',!!prompt);
    this.quiet-=dt;
    if (this.quiet>0) return;
    if (this.line===this.lines.length) {
      this.endTalk(this.welcome ? 7 : 16);
      return;
    }
    const line=this.lines[this.line++];
    this.speaker=line[0];
    for(const id of team) this.pins[id].classList.toggle('speaking',crew[id].name===this.speaker);
    this.opt.view.sayAtHome(this.talk,line);
    this.talk.hidden=false;
    this.quiet=Math.max(3.5,1.3+line[1].length*.055);
  }

  private ambient() {
    const t=this.clock,g=this.glow.clear();
    const {quality,flashes,effects}=this.opt.view.settings;
    const low=quality==='light' || effects==='reduced';
    for(const [id,sprite] of this.tenants) {
      const {wins,evacuations,residents:neighbors}=this.opt.view.stats;
      const partner=this.partner(residents[id].name);
      const dx=(partner ?? this.feet).x-sprite.x;
      const frame=residents[id].frame;
      if(Math.abs(dx)>10) sprite.setFlipX(dx<0);
      const working=!partner && Math.hypot(dx,this.feet.y-sprite.y)>52 && (t+frame*2)%7<4;
      this.stations.get(id)?.(neighbors[id]!.read,low ? 0 : t,working);
      const pose=frame+(working ? residentIds.length : 0);
      if(Number(sprite.frame.name)!==pose) sprite.setFrame(pose);
      if(this.speaker===residents[id].name || readyToTalk(id,neighbors,wins+evacuations)) {
        const x=sprite.x,y=sprite.y-53;
        const speaking=this.speaker===residents[id].name;
        g.fillStyle(0x0b1524).fillRoundedRect(x-9,y-5,18,10,3).fillTriangle(x-3,y+4,x,y+8,x+3,y+4)
          .fillStyle(speaking ? 0x7affdd : 0xffcc79);
        for(let i=-1;i<=1;i++) {
          const h=speaking ? low ? 4 : 2+Math.round(4*Math.abs(Math.sin(t*8+i))) : 2;
          g.fillRect(x+4*i-1,y-Math.floor(h/2),2,h);
        }
      }
    }
    this.guests.forEach((sprite,i)=>{
      const part=i%2 ? 'body' : 'legs';
      animate(sprite,'diver-'+part+'-'+(i<2 ? 1 : 3)+(part==='body' ? '-rest':'-idle'),t*.55+i*.01,true,true);
      sprite.setScale(.72);
    });
    const desk=this.desk.clear();
    const {mark}=this.staff;
    this.receiver.setVisible(mark.x>110 && mark.pose!==-1);
    if(this.receiver.visible) {
      const side=mark.sprite.flipX ? -1 : 1;
      this.receiver.setPosition(mark.sprite.x+side*(mark.pose<8 ? 6 : 4),mark.y-(mark.pose<8 ? 23 : 29)).setDepth(mark.y+1);
    }
    if(this.sleeper.visible) {
      for(let i=0;i<2;i++){
        const phase=(t*.55+i*.5)%1;
        g.fillStyle(0xffe6c6,.7*(1-phase)).fillRect(365+Math.round(Math.sin(phase*6)),99-Math.floor(phase*9),2,2);
      }
    }
    const reading=this.staff.vera.pose>=8 && this.staff.vera.x<154;
    if (this.lines===rounds && this.speaker) {
      g.fillStyle(0x7affbc,.13).fillEllipse(126,79,56,20);
      desk.fillStyle(0x050c21,.8).fillRect(164,73,16,9);
      const trace=[0,0,1,0,0,0,-1,3,-2,0,0,1,0,0,0,0];
      for(let i=0;i<16;i++) {
        const x=low ? i : (i+Math.floor(t*13))%16;
        desk.fillStyle(0x96ffd0,.24+i*.05).fillRect(164+x,77-trace[x],1,1);
      }
    }
    const cursor=low ? 4 : Math.floor(t*13)%10;
    desk.fillStyle(0x9dffbd,.85).fillRect(166+cursor,77-(cursor===4?3:0),1,cursor===4?4:1);
    if(reading) {
      g.fillStyle(0x71edbf,.14).fillEllipse(132,85,32,12,12);
      const scan=low ? 122 : 106+Math.round(t*14)%36;
      g.fillStyle(0x89ffd2,.63).fillRect(scan,69,1,13).fillStyle(0x55ffbb,.25).fillRect(scan-3,69,3,13);
    }
    if(this.staff.kira.pose===9) {
      for(let i=0;i<7;i++) {
        const h=low ? 3 : 1+Math.round(5*Math.abs(Math.sin(t*8+i*2)));
        g.fillStyle(0x95fffd,.83).fillRect(355+i*2,71-h,1,h);
      }
      g.fillStyle(0xffc66a,.95).fillRect(401,76,2,2);
    }
    if(this.staff.mark.pose===9) {
      desk.fillStyle(0x7dffff,.84).fillRect(94,215,3,2);
      if(!low && flashes) for(let j=0;j<4;j++) {
        const s=(t*2+j*.24)%1;
        desk.fillStyle(0xffcf70,1-s).fillRect(101+Math.round((j-2)*9*s),210-Math.round(10*Math.sin(s*3.1)),2,1);
      }
    }
    const beat=flashes && !low ? .6+.35*Math.sin(t*3) : .74;
    for(let i=0;i<3;i++) {
      const y=10+i*4;
      g.lineStyle(1.5,0xffed86,(Math.floor(t*4)%4===i ? .98:.25))
        .lineBetween(252,y,257,y+4).lineBetween(257,y+4,262,y);
    }
    g.fillStyle(0x5cfdb3,beat*.17).fillEllipse(128,52,48,37,12)
      .fillStyle(0xa6fdff,.45).fillRect(354,58+Math.floor(t*20)%17,22,1)
      .fillStyle(0xffcc66,beat*.14).fillEllipse(256,100,75,15,12);
    this.details.animate(g,t,low,beat);
    for(const id of team) {
      const {sprite,x,y,pose}=this.staff[id];
      const hue=id==='kira' ? 0x7deaff : id==='mark' ? 0xffaf59 : 0x80ffc2;
      if(pose>=8 && !low) {
        const toolX=x+(sprite.flipX ? -5 : 5);
        if(id==='mark') {
          const weld=t%2.6;
          if(flashes && weld<.32) for(let j=0;j<4;j++) {
            g.fillStyle(hue,1-weld*3).fillRect(Math.round(toolX+Math.sin(j*4)*weld*32),Math.round(y-30+weld*weld*120+j),1,1);
          }
        } else g.fillStyle(hue,beat*.22).fillEllipse(toolX,y-30,14,9,10);
      }
    }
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
