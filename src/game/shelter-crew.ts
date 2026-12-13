import type Phaser from 'phaser';
import type { CrewId } from './data/shelter-story';
import type { Point } from './world';

export const team: CrewId[] = ['kira','mark','vera'];
// Each route stays beside the actual equipment, outside the player's central aisle.
const shifts = {
  kira: { x:355, y:123, stations:[385,323,355], delay:3.3, work:6.8 },
  mark: { x:99, y:173, stations:[61,99], delay:1.6, work:7.8 },
  vera: { x:151, y:121, stations:[123,153,181,137], delay:5.7, work:6.2 }
};

export function shelterCrew(scene:Phaser.Scene) {
  function resident(id:CrewId) {
    const shift=shifts[id], row=team.indexOf(id);
    const shadow=scene.add.ellipse(shift.x,shift.y,27,6,0x080716,.62).setDepth(shift.y-1);
    const sprite=scene.add.image(shift.x,shift.y+1,'home-crew',row)
      .setOrigin(.5,1).setDisplaySize(24,48).setDepth(shift.y);
    return {x:shift.x,y:shift.y,shadow,sprite,shift,row,pose:-1,index:0,waiting:shift.delay,stride:0,left:false};
  }
  return {kira:resident('kira'),mark:resident('mark'),vera:resident('vera')};
}
export type Residents = ReturnType<typeof shelterCrew>;

export type Duty = { x:number; face:number; work?:boolean };

export function updateResident(actor:Residents[CrewId],dt:number,feet:Point,called:boolean,duty?:Duty) {
  const {shift,row,sprite,shadow}=actor;
  const dx=feet.x-actor.x;
  if (called || Math.hypot(dx,feet.y-actor.y)<42) {
    // Face the speaker and hold the destination still, even on a long approach.
    if (actor.pose!==-1) sprite.setTexture('home-crew',row).setDisplaySize(24,48);
    actor.pose=-1;
    sprite.setFlipX((dx<0)!==(row===0));
    return;
  }
  let frame=8;
  if (duty) actor.waiting=0;
  if (duty && actor.x===duty.x) {
    actor.left=duty.face<actor.x;
    frame=duty.work ? 9 : 8;
  } else if (actor.waiting>0) {
    actor.waiting-=dt;
    const remaining=actor.waiting;
    const busy = row===0 ? remaining%2.1<1.55 : row===1 ? remaining%1.15<.54 : remaining%3.6<2.1;
    if (remaining>.6 && busy) frame=9;
    actor.left=row===2 ? actor.x<154 : row===1 ? actor.x>68 : actor.x>369;
  } else {
    const diff=(duty?.x ?? shift.stations[actor.index])-actor.x;
    const step=Math.min(Math.abs(diff),dt*(duty ? 44 : 29));
    actor.left=diff<0;
    actor.x+=Math.sign(diff)*step;
    actor.stride+=step;
    frame=Math.floor(actor.stride/4)%8;
    sprite.x=shadow.x=Math.round(actor.x);
    // Mark crosses the open aisle above the rug on his way to the radio desk.
    if (row===1) {
      actor.y=shift.y-Math.round(Math.min(23,Math.max(0,actor.x-145)*.16));
      sprite.setY(actor.y+1).setDepth(actor.y);
      shadow.setY(actor.y).setDepth(actor.y-1);
    }
    if (step>=Math.abs(diff)) {
      if (!duty) {
        actor.index=(actor.index+1)%shift.stations.length;
        actor.waiting=shift.work;
      } else actor.x=duty.x;
      actor.stride=0;
    }
  }
  if (actor.pose!==frame) {
    actor.pose=frame;
    sprite.setTexture('home-shift',row*10+frame).setDisplaySize(36,48);
  }
  sprite.setFlipX(actor.left);
}

// Side view at the radio desk. The same interactive spot wakes Kira.
export function nightOperator(scene:Phaser.Scene) {
  const ink=scene.add.graphics().setPosition(339,87).setDepth(123).setVisible(false);
  const colors:Record<string,number>={k:0x100f22,h:0x252039,l:0x485071,
    s:0xbc7355,f:0xffbb78,v:0x522974,p:0xb9599c,j:0x403258,b:0x24213d};
  const rows=[
    '             kkkkkk','           kkllhhhhkk','          klhhhhhkhhhk','         khhhkhhhkkhhhk',
    '         khhkkhhkkphhhk','        kkhkffkkshpkhhk','        khkkfffsshhkhhk','       kkhkfkffsshkkhhk',
    '      kkvkkffssskkphhkk','     kjjvpvkskkvvphkkjk','    kljjjvvppppvvvkjjjk','   kljjjjjkkvvvvkkjjlljk',
    '  kjjjjbjjjjkkkkjjjlljjk','  kjjjbbbjlljjjjjjjjjbk',' kbjjjbbkkklllljjjbbkkk',' kjjjbbkssskskkkkkkkkkk',
    ' kjjjbbkffffffffsk',' kbbbbkksssssssskk',' kjjjbbkkkkkkkkkkk',' kjjjjbbk  kjjjjbbk',
    '  kbbbbbk  kjjjbbk','  kbbbbbkkkkbbbbbk','  kjbbbbbbbbbbbbbk','  kjbbbbbkkkkbbbk',
    '  kjbbbbk   kbbbk','   kbbbbk   kbbbk','   kbbbbk   kbbbk','   kbbbbk   kbbbk',
    '    khhhk   khhhk','    khhhk   khhhk','    khhhk   khhhk','    khhhk   khhhk',
    '    khhhkk  khhhkk','    khhhhhk khhhhhk','    kkkkkkk kkkkkkk'
  ];
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v]) ink.fillStyle(colors[v]).fillRect(x,y,1,1);}));
  ink.fillStyle(0x19192a).fillRect(0,22,10,3).fillRect(2,25,2,10)
    .fillStyle(0x354360).fillRect(7,18,26,3).fillRect(28,21,3,14)
    .fillStyle(0x82c4c6).fillRect(7,18,26,1).fillStyle(0xff9a5c).fillRect(25,13,4,5)
    .fillStyle(0xfdeac0).fillRect(25,13,4,1).fillStyle(0x64dedb).fillRect(19,5,2,3);
  return ink;
}
