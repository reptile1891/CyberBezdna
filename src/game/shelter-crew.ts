import type Phaser from 'phaser';
import type { CrewId } from './data/shelter-story';
import type { Point } from './world';

export const team: CrewId[] = ['kira','mark','vera'];
// Each route stays beside the actual equipment, outside the player's central aisle.
const shifts = {
  kira: { x:355, y:123, stations:[385,323,355], delay:3.3, work:6.8 },
  mark: { x:99, y:173, stations:[61,99], delay:1.6, work:7.8 },
  vera: { x:151, y:121, stations:[183,130,151], delay:5.7, work:6.2 }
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

export function updateResident(actor:Residents[CrewId],dt:number,feet:Point,called:boolean) {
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
  if (actor.waiting>0) {
    actor.waiting-=dt;
    const remaining=actor.waiting;
    if (remaining>1 && remaining%3.1<1.3) frame=9;
  } else {
    const diff=shift.stations[actor.index]-actor.x;
    const step=Math.min(Math.abs(diff),dt*29);
    actor.left=diff<0;
    actor.x+=Math.sign(diff)*step;
    actor.stride+=step;
    frame=Math.floor(actor.stride/4)%8;
    sprite.x=shadow.x=Math.round(actor.x);
    if (step>=Math.abs(diff)) {
      actor.index=(actor.index+1)%shift.stations.length;
      actor.waiting=shift.work;
      actor.stride=0;
    }
  }
  if (actor.pose!==frame) {
    actor.pose=frame;
    sprite.setTexture('home-shift',row*10+frame).setDisplaySize(36,48).setFlipX(actor.left);
  }
}
