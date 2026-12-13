import { validRival, type Rival } from './city';
import { isPlace, type PlaceId } from './data/places';
import { isResident, type ResidentId, type Destination } from './data/residents';
import { center, inRoom, randomFrom, TILE, type Metro, type Point, type Room } from './world';
import { blocked } from './motion';
import { curseIds, divers, enclaves, hunters, legendIds } from './data/outcasts';
import type { Gang } from './data/slum-gear';

export type Site = Point & { roomId: number };
export type Guest = Site & {
  index: number; hp: number; state: 'waiting' | 'ally' | 'down' | 'gone';
  call?: 'pending' | 'marked' | 'contact' | 'sold' | 'declined';
  job?: 'relay' | 'exit' | 'done';
  distress?:boolean; aided?:boolean;
  betrayed?: boolean;
  ready: number; met: boolean; familiar: boolean; robbed: number; escape?: number;
};
export interface Outing {
  recorder?: Site & { heard: boolean };
  landmark?:Site & {id:PlaceId; done:boolean; inside?:Point};
  rival?:Rival;
  guest?: Guest;
  rescue?: Site & { id:ResidentId; called?:boolean; destination?:Destination };
  flood?:{roomId:number; age:number};
  surge?: {roomId:number; age:number; stage:number; marks?:Point[]; hits?:number[]};
  cache?: Site & { index: number; prize: number; done: boolean };
  post?: Site & { sided: boolean; rested: boolean; bought: boolean };
  rep: Record<Gang, number>;
  hunter: number;
  hunterId?: number;
  withdrawAt?:number;
  escaped?:boolean;
  hunterFire?: number;
  trophy?: Site & { done: boolean };
  pursuit?: Gang;
  wave?: Site & { when: number; gang?: Gang };
  evacuation?: Point & { end: number; next: number; strike?: Point };
}

export const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function planOuting(world: Metro, loot: readonly Point[], recovered: boolean, rescue?:ResidentId): Outing {
  const rand = randomFrom(world.seed ^ 0x94ea40);
  const roll = (n: number) => Math.floor(rand() * n);
  const floor = (room: Room, space: number) => {
    const origin = center(room);
    // Search outwards from the interior, avoiding interaction zones and scenery.
    for (let distance = 3; distance <= 8; distance++) {
      const first = roll(8);
      for (let i = 0; i < 8; i++) {
        const a = (first + i) * Math.PI / 4;
        const x = origin.x + Math.round(Math.cos(a) * distance) * TILE;
        const y = origin.y + Math.round(Math.sin(a) * distance) * TILE;
        if (inRoom(room, x, y, -1) && !blocked(world, x, y, space) && loot.every(item => gap(item, { x,y }) > 37))
          return { x, y, roomId: room.id };
      }
    }
  };
  const state: Outing = { hunter: roll(hunters.length), rep: { frame: 0, thorns: 0 } };
  if (rand() < .72) {
    const rooms = world.rooms.filter(r => r.kind === 'combat' && !r.safe && !r.cleared)
      .sort((a,b) => a.distance - b.distance);
    const start = roll(Math.min(4, rooms.length));
    for (const room of rooms.slice(start).concat(rooms.slice(0, start))) {
      const pos = floor(room, 9);
      if (!pos || room.spawns.some(p => gap(p, pos) < 21)) continue;
      state.guest = { ...pos, index: roll(divers.length), hp: 72, state: 'waiting', ready: 0, robbed: 0, met: false, familiar: false };
      break;
    }
  }
  if (rand() < .54) {
    const room = world.secret;
    const pos = floor(room, 13) ?? floor(room, 7);
    const index = roll(enclaves.length);
    if (pos) state.cache = { ...pos, index: !recovered && index === 3 ? 5 : index, prize: roll(legendIds.length), done: false };
  }
  if (world.biome === 'slums') {
    const pos = floor(world.entry, 13) ?? floor(world.entry, 7);
    if (pos) state.post = { ...pos, sided: false, rested: false, bought: false };
  }
  // Plan last so that the survivor never shifts any existing encounter or reward rolls.
  if (rescue) {
    const rooms = world.rooms.filter(r=>r.kind==='combat' && !r.safe && !r.relay && r.id!==state.guest?.roomId);
    const start=roll(rooms.length);
    for(const room of rooms.slice(start).concat(rooms.slice(0,start))) {
      const choices:Point[]=[];
      for(let dx=-7;dx<=7;dx++) for(let dy=-6;dy<=6;dy++) {
        const p=center({x:room.x+dx,y:room.y+dy});
        if (!inRoom(room,p.x,p.y,-1) || blocked(world,p.x,p.y,11)) continue;
        if (room.spawns.some(spawn=>gap(spawn,p)<24) || loot.some(site=>gap(site,p)<38)) continue;
        choices.push(p);
      }
      if(choices.length) {
        state.rescue={...choices[roll(choices.length)],roomId:room.id,id:rescue};
        break;
      }
    }
  }
  return state;
}

export function validOuting(s: Outing, position: (p: unknown) => boolean) {
  const count = (n: number, limit = Infinity) => Number.isSafeInteger(n) && n >= 0 && n < limit;
  const time = (n: number) => Number.isFinite(n) && n >= 0;
  const site = (p: Site) => position(p) && count(p.roomId, 16);
  const flag = (b: boolean) => typeof b === 'boolean';
  if (s?.recorder !== undefined && (!s.recorder || !site(s.recorder) || !flag(s.recorder.heard))) return false;
  const gang = (g?: Gang) => g === undefined || g === 'frame' || g === 'thorns';
  if (!s || !s.rep || ![s.rep.frame, s.rep.thorns].every(v => Number.isInteger(v) && Math.abs(v) <= 2)) return false;
  if (s.rival!==undefined && (!validRival(s.rival) || s.rival.index!==s.hunter)) return false;
  const place=s.landmark;
  if (place!==undefined && (!place || !site(place) || !isPlace(place.id) || !flag(place.done) ||
      place.inside!==undefined && (!position(place.inside) || place.inside.x<45 || place.inside.x>467 ||
        place.inside.y<160 || place.inside.y>252))) return false;
  const { guest, cache, post, wave, evacuation, trophy, surge, rescue } = s;
  if (rescue!==undefined && (!rescue || !site(rescue) || !isResident(rescue.id) ||
      rescue.called!==undefined && !flag(rescue.called) ||
      rescue.destination!==undefined && rescue.destination!=='station' && rescue.destination!=='home')) return false;
  if (s.flood!==undefined && (!s.flood || !count(s.flood.roomId,16) || !time(s.flood.age) || s.flood.age>10)) return false;
  if (surge !== undefined && (!surge || !count(surge.roomId,16) || !time(surge.age) || surge.age > 12 ||
      !count(surge.stage,4) || surge.marks !== undefined && (!Array.isArray(surge.marks) || surge.marks.length > 2 ||
      !surge.marks.every(position)) || surge.hits !== undefined && (!Array.isArray(surge.hits) ||
      surge.hits.length > 64 || !surge.hits.every(id=>id===-1 || count(id))))) return false;
  return (s.withdrawAt===undefined || time(s.withdrawAt) && s.hunterId!==undefined) &&
    (s.escaped===undefined || flag(s.escaped)) && (s.hunterFire === undefined || time(s.hunterFire)) && count(s.hunter, hunters.length) && (s.hunterId === undefined || count(s.hunterId)) && gang(s.pursuit) &&
    (guest === undefined || site(guest) && count(guest.index, divers.length) && time(guest.hp) && guest.hp <= 72 &&
      ['waiting','ally','down','gone'].includes(guest.state) && time(guest.ready) && count(guest.robbed, 16) &&
      (guest.call === undefined || ['pending','marked','contact','sold','declined'].includes(guest.call)) &&
      (guest.job === undefined || ['relay','exit','done'].includes(guest.job)) &&
      (guest.distress===undefined || flag(guest.distress)) && (guest.aided===undefined || flag(guest.aided)) &&
      (guest.betrayed === undefined || flag(guest.betrayed)) && flag(guest.met) && flag(guest.familiar) && (guest.escape === undefined || time(guest.escape))) &&
    (cache === undefined || site(cache) && count(cache.index, enclaves.length) && flag(cache.done) &&
      count(cache.prize, Math.min(legendIds.length, curseIds.length))) &&
    (post === undefined || site(post) && flag(post.rested) && flag(post.bought) && flag(post.sided)) &&
    (wave === undefined || site(wave) && time(wave.when) && gang(wave.gang)) &&
    (trophy === undefined || site(trophy) && flag(trophy.done)) &&
    (evacuation === undefined || position(evacuation) && time(evacuation.end) && time(evacuation.next) &&
      (evacuation.strike === undefined || position(evacuation.strike)));
}
