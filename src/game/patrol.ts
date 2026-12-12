import { gangs } from './data/slum-gear';
import type Phaser from 'phaser';
import type { Enemy, RemainsCheckpoint } from './enemies';
import { enemies } from './catalog';
import { canSee, move, blocked } from './motion';
import { inRoom, type Metro, type Point } from './world';

type Duty = 'inspect' | 'service' | 'scan' | 'walk' | 'watch';
export interface Post extends Point { until: number; duty: Duty; goal: Point; focus?: Point }

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// One short leg within the home room. Patrols never request a path to the player.
function assign(world: Metro, unit: Enemy, time: number, panel: Point | undefined,
  remains: readonly {record: RemainsCheckpoint}[]): Post {
  const home = unit.visual.post ?? unit;
  const phase = Math.floor(time / 4) + unit.id;
  const drone = unit.kind === 'drone' || unit.kind === 'repair' || unit.kind === 'ironMite';
  let duty: Duty = drone ? 'scan' : phase % 3 ? 'walk' : 'watch';
  const corpse = !unit.inspected && remains.find(({record}) => gap(unit, record) < 74 &&
    gangs[record.kind as keyof typeof gangs] === unit.gang && canSee(world, unit, record));
  let focus: Point | undefined;
  if (corpse) {
    focus = corpse.record;
    duty = 'inspect';
  } else if (panel && (unit.kind === 'repair' || phase % 3 === 1)) {
    focus = { x: panel.x, y: panel.y };
    duty = 'service';
  }
  const aim = focus ? Math.atan2(focus.y - unit.y, focus.x - unit.x) : phase * 2.4;
  const step = focus ? Math.max(0, gap(unit, focus) - (corpse ? 11 : unit.radius + 9)) : 23;
  const goal = { x: home.x, y: home.y };
  for (let i = 0; i < (focus ? 1 : 4); i++) {
    const angle = aim + i * 1.57;
    const dest = { x: unit.x + Math.cos(angle) * step, y: unit.y + Math.sin(angle) * step };
    if (gap(home, dest) > 40 || !inRoom(unit.room, dest.x, dest.y, duty === 'service' ? -.45 : -1) ||
        blocked(world, dest.x, dest.y, unit.radius) || !canSee(world, unit, dest)) continue;
    Object.assign(goal, dest);
    break;
  }
  return {x: home.x, y: home.y, duty, goal, focus, until: time + 3.4 + (unit.id % 5) * .27};
}

export function patrol(world: Metro, unit: Enemy, time: number, dt: number, seen: boolean,
  ink: Phaser.GameObjects.Graphics, panel: (unit: Enemy) => Point | undefined,
  remains: readonly {record: RemainsCheckpoint}[]) {
  let task = unit.visual.post;
  if (!task || task.until <= time) task = unit.visual.post = assign(world, unit, time, panel(unit), remains);
  const target = task.focus ?? task.goal;
  const working = task.focus && gap(unit, target) < unit.radius + 17 && canSee(world, unit, task.goal);
  const distance = gap(unit, task.goal);
  unit.angle = Math.atan2(target.y - unit.y, target.x - unit.x);
  if (!working && distance > 1 && task.duty !== 'watch') {
    const step = Math.min(distance, Math.min(20, enemies[unit.kind].speed * .38) * dt) / distance;
    move(world, unit, (task.goal.x - unit.x) * step, (task.goal.y - unit.y) * step, unit.radius);
  } else if (working) {
    unit.angle += Math.sin(time * 6) * .28;
    if (seen) {
      const repair = task.duty === 'service';
      const x = unit.x + Math.cos(unit.angle) * (unit.radius + 3);
      const y = unit.y + Math.sin(unit.angle) * (unit.radius + 3);
      ink.lineStyle(1, repair ? 0x8eeeff : 0xf3cb8b, .8).lineBetween(unit.x, unit.y, x, y);
      if (repair && time % .8 < .32) ink.fillStyle(0xffcc88, .8).fillRect(x + 2, y - 2, 2, 1).fillRect(x - 2, y - 3, 1, 2);
    }
  } else unit.angle = task.duty === 'scan' ? time * .65 + unit.id : unit.visual.heading + Math.sin(time*1.6) * .64;
  if (seen && task.duty === 'scan') {
    const y = unit.y + 6 + Math.sin(time * 3) * 4;
    ink.lineStyle(1, 0x73faff, .65).lineBetween(unit.x - 6, y, unit.x + 6, y);
  }
  return task.duty;
}
