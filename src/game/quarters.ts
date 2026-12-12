import Phaser from 'phaser';
import room from '../art/shelter/quarters.webp';
import { earnedRelics, relicIcon } from '../ui/shelter-wall';
import { pinned } from '../ui/album';
import { animate } from './animation';
import { facingOctant } from './enemy-art';
import { keyName } from './input-settings';
import type { Options } from './shelter';
import type { Point } from './world';

const stops=[
  {id:'things',label:'Наши вещи',x:84,y:152,pin:68},
  {id:'diary',label:'Дневник',x:225,y:155,pin:54},
  {id:'album',label:'Снимки',x:345,y:148,pin:100},
  {id:'trophies',label:'Трофеи',x:445,y:150,pin:63},
] as const;
type Spot=typeof stops[number];

export class Quarters extends Phaser.Scene {
  constructor() {super('quarters');}
  preload() {if(!this.textures.exists('quarters')) this.load.image('quarters',room);}
  private tick?: (dt:number)=>void;
  update(_time:number,delta:number) {this.tick?.(Math.min(.05,delta/1000));}

  create(options:Options) {
    const {view,controls,mobile,audio}=options;
    const ui=view.shelterHud, canvas=this.game.canvas;
    const available=stops.filter(s=>s.id!=='things'||view.things.length);
    controls.enable(true);
    this.add.image(256,144,'quarters').setDisplaySize(512,288);
    const shadow=this.add.ellipse(0,0,39,11,0x080a1e,.62);
    const parts=['legs','body'].map(name=>({name,sprite:this.add.image(0,0,'metro-pilot-diver','diver-'+name+'-6-idle/0')}));
    ui.innerHTML=`<div class="home-banner"><b>КОМНАТА РИФА</b></div>
      <nav class="home-nav"><button data-return>← В убежище</button></nav>
      <div class="room-layer"><img class="pinned" alt="" src="${pinned(view.stats).src}">
        <div class="shelf">${earnedRelics(view.stats).map(relicIcon).join('')}</div>
        ${available.map(s=>`<button class="home-pin" data-room="${s.id}" style="left:${s.x/5.12}%;top:${s.pin/2.88}%;--ink:#ffdfaa"><span>${s.label}</span></button>`).join('')}
      </div><div class="home-instructions"><button data-use hidden></button></div>`;
    const layer=ui.querySelector<HTMLElement>('.room-layer')!;
    const use=ui.querySelector<HTMLButtonElement>('[data-use]')!;
    const fit=()=>{
      const {width,height}=this.scale,zoom=Math.min(width/476,height/240,Math.max(width/512,height/288));
      this.cameras.main.setZoom(zoom).centerOn(256,144);
      layer.style.width=512*zoom/width*100+'%';
      layer.style.height=288*zoom/height*100+'%';
    };
    fit();
    this.scale.on(Phaser.Scale.Events.RESIZE,fit);
    const back=view.leaveRoom=()=>{
      if(view.panel) return;
      audio.play('door');
      this.scene.start('shelter',{...options,arrival:'bunk'});
    };
    ui.querySelector<HTMLButtonElement>('[data-return]')!.onclick=back;
    let x=256,y=213,facing=6,stride=0,clock=0,paused=false;
    let goal:Point|undefined, target:Spot|undefined;
    const nearest=()=>available.find(s=>Math.hypot(s.x-x,s.y-y)<34);
    const open=(s?:Spot)=>{
      if(!s || view.panel) return;
      target=goal=undefined;
      controls.reset();
      view.roomPanel(s.id);
    };
    use.onclick=()=>open(nearest());
    const visit=(s:Spot)=>{if(nearest()===s) open(s); else goal=target=s;};
    for(const s of available) ui.querySelector<HTMLButtonElement>('[data-room='+s.id+']')!.onclick=()=>visit(s);
    const tap=(e:MouseEvent)=>{
      if(e.button!==0 || view.panel || mobile.waitingForLandscape) return;
      const cursor=mobile.toCanvas({x:e.clientX,y:e.clientY});
      const p=this.cameras.main.getWorldPoint(cursor.x,cursor.y);
      if(p.y>260 && Math.abs(p.x-256)<65) return back();
      const s=available.find(s=>p.y<139 && Math.abs(p.x-s.x)<(s.id==='album'?38:56));
      if(s) return visit(s);
      target=undefined;
      goal={x:Phaser.Math.Clamp(p.x,32,478),y:Phaser.Math.Clamp(p.y,146,224)};
    };
    canvas.addEventListener('click',tap);
    this.tick=dt=>{
      if(!view.atHome || view.panel || mobile.waitingForLandscape || document.hidden) {
        if(!paused) {goal=target=undefined;controls.reset();paused=true;}
        return;
      }
      if(paused) {
        layer.querySelector('img')!.src=pinned(view.stats).src;
        paused=false;
      }
      const input=controls.movement, mag=Math.hypot(input.x,input.y);
      const step=115*dt, px=x,py=y;
      let arrived:Spot|undefined;
      if(mag>.01) {
        goal=target=undefined;
        x=Phaser.Math.Clamp(x+step*input.x/Math.max(1,mag),32,478);
        y=Phaser.Math.Clamp(y+step*input.y/Math.max(1,mag),146,224);
      } else if(goal) {
        const d=Math.hypot(goal.x-x,goal.y-y);
        if(d<=step) {x=goal.x;y=goal.y;arrived=target;goal=target=undefined;}
        else {x+=step*(goal.x-x)/d;y+=step*(goal.y-y)/d;}
      }
      clock+=dt;
      const travel=Math.hypot(x-px,y-py);
      if(travel>.01) {
        facing=facingOctant(Math.atan2(y-py,x-px));
        const count=Math.floor(stride*2);
        stride+=travel/53;
        if(Math.floor(stride*2)!==count) audio.play('step-metal',.94,.22);
      }
      if(arrived) facing=6;
      shadow.setPosition(x,y);
      const moving=!arrived && travel>.01;
      for(const {name,sprite} of parts) {
        animate(sprite,'diver-'+name+'-'+facing+(moving?'-run':'-idle'),moving?stride:clock*.68,true,true);
        sprite.setScale(1.04).setPosition(Math.round(x),Math.round(y)-25);
      }
      const near=nearest();
      use.hidden=!near;
      if(near) {
        const label=(controls.touch?'':keyName(view.settings.keys.interact[0])+' · ')+near.label;
        if(use.textContent!==label) use.textContent=label;
      }
      if(controls.take('interact') || arrived) open(arrived??near);
    };
    this.tick(0);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.tick=view.leaveRoom=undefined;
      controls.enable(false);
      canvas.removeEventListener('click',tap);
      this.scale.off(Phaser.Scale.Events.RESIZE,fit);
      ui.replaceChildren();
    });
  }
}
