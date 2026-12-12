import Phaser from 'phaser';
import room from '../art/shelter/quarters.webp';
import { earnedRelics } from '../ui/shelter-wall';
import { pinned } from '../ui/album';
import casual from '../art/shelter/rif-home.png';
import { facingOctant } from './enemy-art';
import { keyName } from './input-settings';
import type { Options } from './shelter';
import type { Point } from './world';

// South, southeast, east, northeast, north. Mirror the three westward views.
const viewRows=[2,1,0,1,2,3,4,3];
const breath=[0,0,1,2,2,2,1,0];
const strideLength=57;
const stops=[
  {id:'things',label:'Наши вещи',x:84,y:167,pin:61},
  {id:'diary',label:'Дневник',x:225,y:168,pin:43},
  {id:'album',label:'Снимки',x:312,y:169,pin:42},
  {id:'trophies',label:'Трофеи',x:445,y:166,pin:62},
] as const;
type Spot=typeof stops[number];

// Leave room for the open trunk and the radio table at the foot of the screen.
const floorEnd=(x:number)=>Math.min(224,205+Math.max(0,x-128),179+Math.max(0,425-x));

export class Quarters extends Phaser.Scene {
  constructor() {super('quarters');}
  preload() {
    if(!this.textures.exists('quarters')) this.load.image('quarters',room);
    if(!this.textures.exists('rif-home')) this.load.spritesheet('rif-home',casual,{frameWidth:80,frameHeight:130});
  }
  private tick?: (dt:number)=>void;
  update(_time:number,delta:number) {this.tick?.(Math.min(.05,delta/1000));}

  create(options:Options) {
    const {view,controls,mobile,audio}=options;
    const ui=view.shelterHud, canvas=this.game.canvas;
    const available=stops.filter(s=>s.id!=='things'||view.things.length);
    controls.enable(true);
    this.add.image(256,144,'quarters').setDisplaySize(512,288);
    const memory=(frame:string,x:number,y:number,width:number)=>{
      const item=this.add.image(x,y,'streetlife',frame).setOrigin(.5,1);
      item.setScale(width/item.width);
    };
    const stats=view.stats;
    if(stats.evacuations+stats.wins) memory('pack',121,168,39);
    if(stats.records.length) memory('books',264,95,24);
    if(stats.errands.kira || stats.residents.nika?.read) memory('receiver',329,111,20);
    if(stats.errands.mark || stats.residents.inga?.read) memory('tools',422,225,33);
    if(stats.errands.vera || stats.residents.rustam?.read) memory('orchid',145,96,23);
    // Reuse the diary silhouettes in the scene so Riff can walk in front of the shelf.
    earnedRelics(view.stats).forEach(([id,,light,base,edge,core],i)=>{
      const key='home-relic-'+id;
      if(!this.textures.exists(key)) {
        const texture=this.textures.createCanvas(key,24,24)!;
        const ctx=texture.getContext();
        for(const [color,path] of [['#465676',base],['#abbdd0',edge],[light,core],
          ['#132037','M11 11h3v3h-3z'],[light,'M4 23h16v1H4z']]) {
          ctx.fillStyle=color;
          ctx.fill(new Path2D(path));
        }
        texture.refresh();
      }
      this.add.image(411+i%3*34,97+Math.floor(i/3)*22,key).setScale(.79);
    });
    const shadow=this.add.ellipse(0,0,41,10,0x080a1e,.57);
    // The boots meet the floor on row 119. Bed length is 110 world units.
    const rif=this.add.image(0,0,'rif-home',0).setOrigin(.5,119/130).setScale(.79);
    ui.innerHTML=`<div class="home-banner"><b>КОМНАТА РИФА</b></div>
      <nav class="home-nav"><button data-return>← В убежище</button></nav>
      <div class="room-layer"><img class="pinned" alt="" src="${pinned(view.stats).src}">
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
    let x=256,y=211,facing=1,stride=0,clock=0,paused=false;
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
      const s=available.find(s=>p.y<139 && Math.abs(p.x-(s.id==='album'?345:s.x))<(s.id==='album'?39:56));
      if(s) return visit(s);
      target=undefined;
      const destX=Phaser.Math.Clamp(p.x,32,478);
      goal={x:destX,y:Phaser.Math.Clamp(p.y,165,floorEnd(destX))};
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
        y=Phaser.Math.Clamp(y+step*input.y/Math.max(1,mag),165,floorEnd(x));
      } else if(goal) {
        const d=Math.hypot(goal.x-x,goal.y-y);
        if(d<=step) {x=goal.x;y=goal.y;arrived=target;goal=target=undefined;}
        else {x+=step*(goal.x-x)/d;y+=step*(goal.y-y)/d;}
      }
      y=Math.min(y,floorEnd(x));
      clock+=dt;
      const travel=Math.hypot(x-px,y-py);
      if(travel>.01) {
        facing=facingOctant(Math.atan2(y-py,x-px));
        const count=Math.floor(stride*2);
        stride+=travel/strideLength;
        if(Math.floor(stride*2)!==count) audio.play('step-metal',.94,.22);
      }
      if(arrived) facing=6;
      shadow.setPosition(x,y-2);
      const moving=!arrived && travel>.01;
      const pose=moving ? 3+Math.floor(stride*8)%8 : breath[Math.floor(clock*2.7)%8];
      rif.setFrame(viewRows[facing]*11+pose).setFlipX(facing>=3 && facing<=5)
        .setPosition(Math.round(x),Math.round(y));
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
