import { center, inRoom, randomFrom, TILE, Tile, type Metro, type Point } from './world';
import { blocked } from './motion';
import { gap, type Outing } from './outings';
import { gifts, places, reports, rescued, routes } from './data/places';
import type { Run } from './run';
import type { FieldChoice, View } from '../ui/view';

type Landmark = NonNullable<Outing['landmark']>;

// A threshold occupies a complete stretch of wall. Its interaction point is on the
// surveyed side. Neither the street nor the refuge behind the airlock is a shortcut.
export function planLandmark(world:Metro, outing:Outing, loot:readonly Point[], busy:number[], extended=false):Landmark|undefined {
  const pool=routes[world.biome];
  const roll=randomFrom(world.seed ^ 0x7d13ace4);
  if (!pool.length || roll()>(extended ? .82 : .56)) return;
  const id=pool[Math.floor(roll()*pool.length)];
  // Some floors have an event in every side sector. Prefer a quiet wall,
  // then allow shared rooms while keeping the two interaction zones apart.
  const rooms=world.rooms.filter(r=>r.kind==='combat' && !r.safe && !r.relay)
    .map(room=>({room,score:roll()+Number(busy.includes(room.id))+
        2*Number(room.id===outing.guest?.roomId || room.id===outing.rescue?.roomId)}))
    .sort((a,b)=>a.score-b.score);
  const items=[...loot];
  if(outing.rescue) items.push(outing.rescue);
  if(outing.guest) items.push(outing.guest);
  for(const {room} of rooms) {
    for(let y=room.y-Math.floor(room.height/2);y<room.y;y++) {
      for(const offset of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7,-8,8]) {
        const x=room.x+offset;
        if(Math.abs(offset)+1>Math.floor(room.width/2)) continue;
        if(![-1,0,1].every(dx=>world.tiles[y-1]?.[x+dx]===Tile.Wall &&
          [Tile.Void,Tile.Wall].includes(world.tiles[y-2]?.[x+dx] ?? Tile.Void))) continue;
        const p=center({x,y});
        if(!inRoom(room,p.x,p.y) || ![0,1].every(i=>!blocked(world,p.x,p.y+TILE*i,7)) ||
           items.some(a=>gap(a,p)<40) || room.spawns.some(a=>gap(a,p)<24)) continue;
        return {...p,id,roomId:room.id,done:false};
      }
    }
  }
}

export function visitPlace(run:Run, view:View, site:Landmark, commit:(text:string)=>void) {
  const city=run.telemetry.city;
  if (!city || site.done) return;
  const id=site.id, place=places[id], old=city.places?.[id];
  const friend=rescued(id), invite=friend && !view.stats.residents[friend];
  const gift=gifts[place.gift];
  // Residents stay home across story lines, even when district history resets.
  const legacy=friend && !invite && old===undefined;
  const scene=legacy ? (id==='cinema' ?
    'Лев попросил помочь поисковикам открыть зал для семей с платформы. Заряда хватит на привод дверей или на копию хроники.' :
    'Сменщица Аси просит подключить клуб к передатчику в убежище. Банды готовы выкупить коды частоты.') : place.scene;
  const choose=(result:0|1)=>{
    if (site.done || (old===1 && run.credits<35)) return;
    site.done=true;
    (city.places??={})[id]=result;
    if(result===1) run.cores+=2;
    else {
      if(old===1) run.credits-=35;
      if(place.gift==='credits') run.credits+=20;
      else run.supplies[place.gift]++;
    }
    if(result===0 && old!==0) {
      if(friend && !invite) view.transmit(['Кира','Приняла сигнал. Передам хорошую новость дома.']);
      else if(old===1 && id==='cinema') view.transmit(['Лев','Мы с поисковиками уже у подъёмника. Спасибо, что помог вернуть зал.']);
      else view.transmit(reports[id]);
    }
    commit(place.name+' · '+(result===1 ? '+2 ядра' : gift+(invite?' · В убежище новый жилец':'')));
  };
  const choices:FieldChoice[]=[{
    label:old===0 ? 'Забрать посылку' : old===1 ? place.repair : legacy ? (id==='cinema'?'Открыть зал':'Подключить клуб') : place.restore,
    detail:(old===1?'Цена 35 кр. · ':'')+gift+(old===0?'': ' сейчас и при следующих встречах')+
      (invite?' · В убежище поселится '+(friend==='lev'?'Лев':'Ася'):''),
    disabled:old===1 && run.credits<35,action:()=>choose(0)
  }];
  if(old===undefined) choices.push({label:place.salvage,detail:'+2 ядра до эвакуации. Помощи отсюда не будет до восстановления.',action:()=>choose(1)});
  view.encounter(place.name,old===undefined?'БОКОВОЙ ШЛЮЗ · ВНЕ МАРШРУТА':'БОКОВОЙ ШЛЮЗ · СНОВА ЗДЕСЬ',
    old===undefined ? scene : place.news[old],choices,undefined,
    {...place,access:old===undefined ? place.access : old===0 ? 'Путь к шлюзу свободен. На двери твоя старая метка.' : 'У шлюза горит аварийная лампа. Здесь ещё можно помочь.'});
}
