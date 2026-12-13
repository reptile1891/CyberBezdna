import Phaser from 'phaser';
import { clothes, doorway, nightShade } from './room-art';
import room from '../art/shelter/quarters.webp';
import { earnedRelics } from '../ui/shelter-wall';
import { pinned } from '../ui/album';
import casual from '../art/shelter/rif-home.png';
import { buildWidth } from './identity';
import { facingOctant } from './enemy-art';
import { keyName } from './input-settings';
import type { Options } from './shelter';
import type { Point } from './world';

// South, southeast, east, northeast, north. Mirror the three westward views.
const viewRows=[2,1,0,1,2,3,4,3];
const breath=[0,0,1,2,2,2,1,0];
const strideLength=57;
const stops=[
  {id:'lamp',label:'Свет',x:76,y:165,pin:48},
  {id:'things',label:'Наши вещи',x:143,y:165,pin:68},
  {id:'diary',label:'Дневник',x:225,y:168,pin:43},
  {id:'album',label:'Снимки',x:312,y:169,pin:42},
  {id:'trophies',label:'Трофеи',x:445,y:166,pin:62},
  {id:'cassette',label:'Кассеты и эфир',x:96,y:204,pin:218},
  {id:'wardrobe',label:'Одежда',x:415,y:187,pin:213},
] as const;
type Spot=typeof stops[number];

// Leave room for the open trunk and the radio table at the foot of the screen.
const threshold=271;
const inDoor=(x:number)=>Math.abs(x-256)<=39;
const floorEnd=(x:number)=>inDoor(x) ? threshold : Math.min(224,205+Math.max(0,x-128),179+Math.max(0,425-x));
const facingStop=(s:Spot)=>s.id==='cassette'?3:s.id==='wardrobe'?1:6;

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
    const shade=nightShade(this);
    const arrows=doorway(this);
    const led=this.add.rectangle(57,229,3,2,0x82ffff);
    const shadow=this.add.ellipse(0,0,41,10,0x080a1e,.57);
    // The boots meet the floor on row 119. Bed length is 110 world units.
    const rif=this.add.image(0,0,'rif-home',0).setOrigin(.5,119/130).setScale(.79*buildWidth(stats.look),.79);
    ui.innerHTML=`<div class="home-banner room-title"><b>ЛИЧНАЯ КОМНАТА</b></div>
      <div class="room-layer"><img class="pinned" alt="" src="${pinned(view.stats).src}">
        ${available.map(s=>`<button class="home-pin" data-room="${s.id}" style="left:${s.x/5.12}%;top:max(var(--pin-limit),${s.pin/2.88}%);--ink:#ffdfaa"><span>${s.label}</span></button>`).join('')}
        <span class="threshold">В УБЕЖИЩЕ</span>
      </div><div class="home-instructions"><button data-use hidden></button></div>`;
    const layer=ui.querySelector<HTMLElement>('.room-layer')!;
    const use=ui.querySelector<HTMLButtonElement>('[data-use]')!;
    const sign=layer.querySelector<HTMLElement>('.threshold')!;
    let shirt=-1;
    const styleRoom=()=>{
      const {room}=stats;
      if(shirt!==room.shirt) {
        shirt=room.shirt;
        rif.setTexture(clothes(this,shirt,stats.look),0);
      }
      layer.classList.toggle('night',room.night);
      shade.visible=room.night;
      if(room.night) rif.setTint(0x9cafea); else rif.clearTint();
      led.visible=room.tape!=='off' && view.settings.music>0;
      audio.scene(room.tape==='off'?undefined:room.tape,'safe',true);
    };
    styleRoom();
    const fit=()=>{
      const {width,height}=this.scale,zoom=Math.min(width/476,height/240,Math.max(width/512,height/288));
      // Keep the sill in view even on a wide phone.
      const offset=Math.min(13,Math.max(0,144-height/(2*zoom)));
      this.cameras.main.setZoom(zoom).centerOn(256,144+offset);
      layer.style.top=50-offset*zoom/height*100+'%';
      const cropped=Math.max(0,144+offset-height/(2*zoom));
      const minPin=cropped+20*height/(canvas.clientHeight*zoom);
      layer.style.setProperty('--pin-limit',minPin/2.88+'%');
      ui.querySelector<HTMLElement>('.room-title')!.hidden=minPin+26>48;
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
    let x=256,y=211,facing=1,stride=0,clock=0,paused=false;
    let goal:Point|undefined, target:Spot|undefined;
    let leaving=false;
    const nearest=()=>{
      let best=34, found:Spot|undefined;
      for(const s of available) {
        const d=Math.hypot(s.x-x,s.y-y);
        if(d<best) {best=d;found=s;}
      }
      return found;
    };
    const open=(s?:Spot)=>{
      if(!s || view.panel) return;
      target=goal=undefined;
      leaving=false;
      facing=facingStop(s);
      controls.reset();
      audio.play(s.id==='wardrobe'?'crate':s.id==='cassette'?'terminal':'ui',.85,.56);
      view.roomPanel(s.id);
      if(s.id==='lamp') styleRoom();
      else paused=true;
    };
    use.onclick=()=>open(nearest());
    const visit=(s:Spot)=>{leaving=false; if(nearest()===s) open(s); else goal=target=s;};
    for(const s of available) ui.querySelector<HTMLButtonElement>('[data-room='+s.id+']')!.onclick=()=>visit(s);
    const tap=(e:MouseEvent)=>{
      if(e.button!==0 || view.panel || mobile.waitingForLandscape) return;
      const cursor=mobile.toCanvas({x:e.clientX,y:e.clientY});
      const p=this.cameras.main.getWorldPoint(cursor.x,cursor.y);
      if(p.y>=225 && Math.abs(p.x-256)<65) {
        target=undefined;
        leaving=true;
        goal={x:256,y:inDoor(x)?threshold:219};
        return;
      }
      leaving=false;
      const s=available.find(s=>{
        if(s.id==='cassette') return p.y>=213 && p.x<123;
        if(s.id==='wardrobe') return p.y>=188 && p.x>384;
        if(p.y>=141) return false;
        if(s.id==='lamp') return p.x<115;
        if(s.id==='things') return p.x<175;
        if(s.id==='diary') return p.x>=175 && p.x<294;
        return s.id==='album'?p.x>=294 && p.x<383:p.x>=383;
      });
      if(s) return visit(s);
      target=undefined;
      const destX=Phaser.Math.Clamp(p.x,32,478);
      goal={x:destX,y:Phaser.Math.Clamp(p.y,165,floorEnd(destX))};
    };
    canvas.addEventListener('click',tap);
    this.tick=dt=>{
      if(!view.atHome || view.panel || mobile.waitingForLandscape || document.hidden) {
        if(!paused) {leaving=false;goal=target=undefined;controls.reset();paused=true;}
        return;
      }
      if(paused) {
        layer.querySelector('img')!.src=pinned(view.stats).src;
        styleRoom();
        paused=false;
      }
      const input=controls.movement, mag=Math.hypot(input.x,input.y);
      const step=115*dt, px=x,py=y;
      let arrived:Spot|undefined;
      if(mag>.01) {
        leaving=false;
        goal=target=undefined;
        // Face the intended direction, even when furniture absorbs the vertical step.
        const againstDesk=y<=165.01 && input.y<0 && -input.y>=Math.abs(input.x);
        const dx=againstDesk && Math.abs(input.x)<mag*.3 ? 0 : input.x;
        x=Phaser.Math.Clamp(x+step*dx/Math.max(1,mag),y>224?217:32,y>224?295:478);
        y=Phaser.Math.Clamp(y+step*input.y/Math.max(1,mag),165,floorEnd(x));
        facing=againstDesk ? 6 : facingOctant(Math.atan2(input.y,dx));
      } else if(goal) {
        const d=Math.hypot(goal.x-x,goal.y-y);
        if(d<=step) {x=goal.x;y=goal.y;arrived=target;goal=target=undefined;}
        else {x+=step*(goal.x-x)/d;y+=step*(goal.y-y)/d;}
      }
      y=Math.min(y,floorEnd(x));
      if(y>=threshold) {back();return;}
      if(leaving && !goal) goal={x:256,y:threshold};
      clock+=dt;
      const travel=Math.hypot(x-px,y-py);
      if(travel>.01) {
        if(mag<=.01) facing=facingOctant(Math.atan2(y-py,x-px));
        const count=Math.floor(stride*2);
        stride+=travel/strideLength;
        if(Math.floor(stride*2)!==count) audio.play('step-metal',.94,.22);
      }
      if(arrived) facing=facingStop(arrived);
      else if(travel<=.01 && y<=165.01 && mag<=.01) facing=6;
      if(view.settings.effects!=='reduced' && view.settings.quality!=='light') {
        arrows.alpha=.84+.16*Math.sin(clock*3);
        led.alpha=.77+.23*Math.sin(clock*9);
      }
      const crossing=inDoor(x) && y>221;
      if(sign.hidden!==crossing) sign.hidden=crossing;
      shadow.setPosition(x,y-2);
      const moving=!arrived && travel>.01;
      const pose=moving ? 3+Math.floor(stride*8)%8 : breath[Math.floor(clock*2.7)%8];
      rif.setFrame(viewRows[facing]*11+pose).setFlipX(facing>=3 && facing<=5)
        .setPosition(Math.round(x),Math.round(y));
      const near=goal?undefined:nearest();
      use.hidden=!near;
      if(near) {
        const action=near.id==='lamp' ? (stats.room.night?'Включить свет':'Выключить свет') : near.label;
        const label=(controls.touch?'':keyName(view.settings.keys.interact[0])+' · ')+action;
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
