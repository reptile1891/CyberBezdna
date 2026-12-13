import Phaser from 'phaser';
import crowd from '../art/places/locals.webp';
import { interiors, type Stop } from './data/interiors';
import { buildWidth, SuitTrim } from './identity';
import { places } from './data/places';
import { residents, residentIds } from './data/residents';
import { animate } from './animation';
import { facingOctant } from './enemy-art';
import { keyName } from './input-settings';
import type { RunOptions } from './run';
import type { Outing } from './outings';
import type { Point } from './world';

type Site=NonNullable<Outing['landmark']>;
interface Visit extends Pick<RunOptions,'audio'|'view'|'controls'|'mobile'> {
  site: Site;
  decide:(leave:()=>void)=>void;
}
const clamp=Phaser.Math.Clamp;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const exit:Stop={label:'К шлюзу',x:256,y:251};

export function preloadPassages(scene:Phaser.Scene) {
  for(const [id,room] of Object.entries(interiors)) scene.load.image('interior-'+id,room.art);
  scene.load.spritesheet('locals',crowd,{frameWidth:96,frameHeight:144});
}

// This scene only owns the room view. The sleeping expedition owns all items,
// decisions, and the checkpoint, including the visitor's indoor position.
export class Passage extends Phaser.Scene {
  constructor(){super('passage');}
  private visit!:Visit;
  private feet!:Point;
  private stops!:Stop[];
  private target?:Point;
  private destination?:Stop;
  private near?:Stop;
  private pins!:HTMLButtonElement[];
  private use!:HTMLButtonElement;
  private hint!:HTMLElement;
  private body!:Phaser.GameObjects.Image;
  private trim!:SuitTrim;
  private legs!:Phaser.GameObjects.Image;
  private shadow!:Phaser.GameObjects.Ellipse;
  private reflection!:Phaser.GameObjects.Image;
  private glow!:Phaser.GameObjects.Graphics;
  private dancers:Phaser.GameObjects.Image[]=[];
  private clock=0;
  private stride=0;
  private facing=6;
  private lastFrame=-1;
  private lastHint='';

  create(visit:Visit) {
    this.visit=visit;
    const {view,site,controls,mobile,audio}=visit;
    const {id}=site, room=interiors[id];
    this.feet=site.inside!;
    this.feet.y=Math.max(room.top,this.feet.y);
    this.clock=this.stride=0;
    this.facing=6;
    this.lastFrame=-1;
    this.lastHint='';
    this.near=this.destination=this.target=undefined;
    this.dancers=[];
    const prior=view.run?.telemetry.city?.places?.[id];
    const main={...room.stops[0]};
    if(site.done) main.label='Итог';
    else if(prior===0) main.label='Посылка';
    else if(prior===1) main.label='Восстановить';
    this.stops=[main,...room.stops.slice(1).map(s=>
      prior===1 && s.damagedLines ? {...s,lines:s.damagedLines} : s),exit];
    const art=this.add.image(256,144,'interior-'+id);
    if(prior===1) art.setTint(0x918caa);
    this.glow=this.add.graphics().setDepth(1);
    const local=(frame:number,x:number,y:number)=>{
      this.add.ellipse(x,y,25,6,0x050719,.65).setDepth(y-1);
      return this.add.image(x,y,'locals',frame).setOrigin(.5,1).setDisplaySize(39,59).setDepth(y);
    };
    for(const s of this.stops) if(s.actor!==undefined) local(s.actor,s.x,s.y);
    if(id==='club' && prior!==1) {
      this.dancers.push(local(3,154,176).setTint(0x9fe5ff),local(4,351,173).setFlipX(true));
    }
    const contact=id==='club'?'asya':id==='cinema'?'lev':undefined;
    if(contact && !view.stats.residents[contact] && prior===undefined) {
      const {frame}=residents[contact];
      const x=contact==='lev'?448:234,y=contact==='lev'?168:154;
      // Lev is behind the inspection hatch until the lock gets power.
      if(contact==='lev') {
        this.add.rectangle(x,122,22,18,0x100d17);
        this.add.image(x,122,'home-residents',frame).setCrop(16,0,64,43).setOrigin(.5,.17).setScale(.36);
      } else {
        this.add.image(x,y,'home-residents',frame+residentIds.length).setOrigin(.5,1).setDisplaySize(40,54);
      }
    }
    this.shadow=this.add.ellipse(0,0,28,7,0x050615,.7);
    this.reflection=this.add.image(0,0,'metro-pilot-diver','diver-legs-6-idle/0').setOrigin(.5,.07).setFlipY(true)
      .setAlpha(.2).setScale(1,.55).setDepth(2);
    this.legs=this.add.image(0,0,'metro-pilot-diver','diver-legs-6-idle/0');
    this.body=this.add.image(0,0,'metro-pilot-diver','diver-body-6-idle/0');
    this.trim=new SuitTrim(this,view.stats.look);
    this.paint(false);

    const ui=view.passageHud;
    ui.parentElement!.classList.add('visiting');
    ui.innerHTML=`<div class="home-banner"><b>${places[id].name}</b></div>
      <nav class="home-nav"><button data-leave>К шлюзу</button><button data-command="pause" aria-label="Пауза">Ⅱ</button></nav>
      ${this.stops.slice(0,3).map((s,i)=>`<button class="home-pin" data-stop="${i}" style="--ink:${i?'#baf5ff':'#ffce87'}"><span>${s.label}</span></button>`).join('')}
      <div class="home-instructions"><span data-hint></span><button data-visit hidden></button></div>`;
    this.pins=[...ui.querySelectorAll<HTMLButtonElement>('[data-stop]')];
    this.use=ui.querySelector('[data-visit]')!;
    this.hint=ui.querySelector('[data-hint]')!;
    this.pins.forEach((pin,i)=>pin.onclick=()=>this.walk(this.stops[i],this.stops[i]));
    ui.querySelector<HTMLButtonElement>('[data-leave]')!.onclick=()=>this.leave();
    this.use.onclick=()=>this.interact(this.near);
    const fit=()=>{
      const {width,height}=this.scale;
      const zoom=Math.min(width/480,height/250,Math.max(width/512,height/288));
      this.cameras.main.setZoom(zoom).centerOn(256,144);
      this.pins.forEach((pin,i)=>{
        const s=this.stops[i];
        pin.style.left=(50+(s.x-256)*zoom*100/width)+'%';
        pin.style.top=(50+(s.y-144-(s.actor!==undefined || i===0 && id==='club'?70:49))*zoom*100/height)+'%';
      });
    };
    const tap=(e:MouseEvent)=>{
      if(view.panel || mobile.waitingForLandscape || e.button!==0) return;
      const p=mobile.toCanvas({x:e.clientX,y:e.clientY});
      const at=this.cameras.main.getWorldPoint(p.x,p.y);
      const stop=this.stops.find(s=>Math.abs(at.x-s.x)<27 && at.y>s.y-(s===exit?7:52) && at.y<s.y+6);
      this.walk(stop??at,stop);
    };
    fit();
    this.scale.on(Phaser.Scale.Events.RESIZE,fit);
    this.game.canvas.addEventListener('click',tap);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.scale.off(Phaser.Scale.Events.RESIZE,fit);
      this.game.canvas.removeEventListener('click',tap);
      ui.parentElement!.classList.remove('visiting');
      ui.replaceChildren();
      controls.reset();
    });
    controls.reset();
    audio.scene(view.run!.metro.biome,'safe',id!=='club');
    audio.play('door');
    view.saveActive();
  }

  private walk(at:Point,stop?:Stop) {
    if(this.visit.view.panel) return;
    if(stop && this.near===stop) {this.interact(stop);return;}
    const top=interiors[this.visit.site.id].top;
    // Stop beside a resident so both silhouettes remain visible in conversation.
    const beside=stop?.actor!==undefined;
    const dx=beside?(at.x>256?-32:32):0;
    const dy=beside?10:stop && stop!==exit?22:0;
    this.target={x:clamp(at.x+dx,45,467),y:clamp(at.y+dy,top,252)};
    this.destination=stop;
  }

  private leave() {
    const {site,view,audio,controls}=this.visit;
    if(!site.inside || view.panel) return;
    delete site.inside;
    controls.reset();
    view.saveActive();
    audio.play('door');
    this.scene.wake('run');
    this.scene.stop();
  }

  private interact(s?:Stop) {
    const {view,controls,site,decide}=this.visit;
    this.target=this.destination=undefined;
    if(!s || view.panel) return;
    if(s===exit) {this.leave();return;}
    controls.reset();
    if(s.lines) view.placeTalk(s.label,s.lines);
    else if(site.done) {
      const result=view.run?.telemetry.city?.places?.[site.id];
      if(result!==undefined) view.placeTalk(places[site.id].name,[['Риф',places[site.id].news[result]]]);
    } else decide(()=>this.leave());
  }

  update(_time:number,delta:number) {
    const {controls,view,mobile,site,audio}=this.visit;
    if(!site.inside || document.hidden || mobile.waitingForLandscape || view.panel) {
      this.target=this.destination=undefined;
      return;
    }
    const dt=Math.min(.05,delta/1000), step=128*dt;
    this.clock+=dt;
    const a=this.feet,x=a.x,y=a.y,dir=controls.movement;
    const length=Math.hypot(dir.x,dir.y);
    let arrive:Stop|undefined;
    if(length>.01) {
      this.target=this.destination=undefined;
      a.x=clamp(x+step*dir.x/Math.max(1,length),45,467);
      a.y=clamp(y+step*dir.y/Math.max(1,length),interiors[site.id].top,252);
    } else if(this.target) {
      const d=distance(a,this.target);
      if(d<=step) {
        Object.assign(a,this.target);
        arrive=this.destination;
        this.target=this.destination=undefined;
      } else {
        a.x+=step*(this.target.x-x)/d;
        a.y+=step*(this.target.y-y)/d;
      }
    }
    const travel=Math.hypot(a.x-x,a.y-y);
    if(travel>.01) {
      this.facing=facingOctant(Math.atan2(a.y-y,a.x-x));
      const prev=Math.floor(this.stride*2);
      this.stride+=travel/57;
      if(prev!==Math.floor(this.stride*2)) audio.play('step-metal',prev%2?.92:1.04,.34);
    }
    if(arrive && arrive!==exit) this.facing=facingOctant(Math.atan2(arrive.y-a.y,arrive.x-a.x));
    this.paint(travel>.01 && !arrive);
    this.near=this.stops.find(s=>distance(a,s)<(s===exit?16:46));
    const key=keyName(view.settings.keys.interact[0]);
    const hint=this.target?'Идём'+(this.destination?' · '+this.destination.label:''):
      this.near?(controls.touch?'':key+' · ')+this.near.label:
      controls.touch?'Левый стик или касание места':'Выбери место или подойди и нажми '+key;
    if(this.lastHint!==hint){
      this.lastHint=hint;
      this.use.hidden=!this.near || !!this.target;
      this.hint.hidden=!this.use.hidden;
      (this.use.hidden?this.hint:this.use).textContent=hint;
      this.pins.forEach((pin,i)=>pin.classList.toggle('selected',this.stops[i]===(this.destination??this.near)));
    }
    if(controls.take('interact') || arrive) this.interact(arrive??this.near);
  }

  private paint(walking:boolean) {
    const {view,site}=this.visit;
    const light=view.settings.quality==='light';
    const {id}=site;
    const x=Math.round(this.feet.x),y=Math.round(this.feet.y);
    const phase=walking?this.stride:this.clock*.64;
    animate(this.legs,'diver-legs-'+this.facing+(walking?'-run':'-idle'),phase,true,true);
    animate(this.body,'diver-body-'+this.facing+(walking?'-walk':'-rest'),phase,true,true);
    const width=buildWidth(view.stats.look);
    this.reflection.scaleX=width;
    for(const sprite of [this.legs,this.body]) sprite.setScale(.96*width,.96).setPosition(x,y-27).setDepth(y);
    this.trim.follow(this.body,this.facing);
    this.shadow.setPosition(x,y).setDepth(y-1);
    this.reflection.setVisible(!light);
    if(!light) this.reflection.setFrame(this.legs.frame.name).setPosition(x,y);
    const frame=Math.floor(this.clock*(light?6:12));
    if(frame===this.lastFrame)return;
    this.lastFrame=frame;
    const t=this.clock,g=this.glow.clear(),color=places[id].tint;
    g.lineStyle(1,0x9feaff,.7).beginPath().moveTo(247,249).lineTo(256,254).lineTo(265,249).strokePath();
    if(view.run?.telemetry.city?.places?.[id]===1)return;
    for(let i=0;i<this.dancers.length;i++) {
      const beat=Math.floor(t*136/30+i);
      this.dancers[i].setFrame(3+[0,1,2,1][beat%4]);
    }
    if(light || view.settings.effects==='reduced' || !view.settings.flashes)return;
    const power=.10+.06*Math.sin(t*2);
    if(id==='club') {
      g.fillStyle(color,power).fillCircle(257,55,47);
      for(let i=0;i<5;i++) g.fillRect(141+(Math.floor(t*136/60+i*2)%9)*26,168+i*18,23,14);
    } else if(id==='lab'){
      for(const x of [115,195,275,353]) for(let i=0;i<7;i++)
        g.fillStyle(0xeeffae,.6).fillRect(x+Math.sin(i*18+t*2)*12,125-(t*15+i*11)%72,1,2);
    } else if(id==='cinema'){
      g.fillStyle(0xffc583,power*.57).fillTriangle(91,90,214,32,214,125)
        .fillRect(165,27,193,101);
    } else if(id==='ghost'){
      g.fillStyle(color,power).fillRect(0,78,512,42).fillRect(0,78+(t*22)%42,512,2);
    } else if(id==='ring'){
      for(const x of [141,254,376])g.fillStyle(color,power).fillTriangle(x,24,x-46,155,x+41,155);
    } else {
      for(let i=0;i<16;i++)g.fillStyle(0xd0eeff,.44).fillRect(40+i*29,87+(t*89+i*43)%136,1,4);
    }
  }
}
