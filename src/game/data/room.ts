import { biomes, type BiomeId } from '../biomes';
import { depths } from '../expedition';

export const shirts = [
  {name:'Морская волна', ink:'#438694'},
  {name:'Киноварь', ink:'#d75545'},
  {name:'Шафран', ink:'#e1a34b'},
  {name:'Сирень', ink:'#a886ea'}
] as const;

export type Tape = 'menu' | 'off' | BiomeId;
export interface RoomStyle { night:boolean; shirt:number; tape:Tape }

export function tapes(deepest:number):Tape[] {
  return ['off','menu',...depths.slice(0,deepest)];
}

export function tapeName(id:Tape) {
  return id==='off' ? 'Шум станции' : id==='menu' ? 'Тема Эребуса' : biomes[id].name;
}

export function readRoom(input:unknown, deepest:number):RoomStyle {
  const raw=input as Partial<RoomStyle>|null;
  const shirt=raw?.shirt;
  return {
    night:raw?.night===true,
    shirt:typeof shirt==='number' && Number.isInteger(shirt) && shirts[shirt] ? shirt : 0,
    tape:raw?.tape && tapes(deepest).includes(raw.tape) ? raw.tape : 'menu'
  };
}
