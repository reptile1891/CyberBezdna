import type { StoryLine } from './story';
import type { ExpeditionProgress } from '../expedition';
import type { CrewId } from './shelter-story';

export const lines = {
  kira: {
    name:'Северное кольцо', layout:'Много обходов и коротких связей', rooms:13, loops:.85, salt:0x72a1e,
    title:'Конец смены', speaker:'Кира', goal:'Включи оба реле в метро', count:2,
    request:'На двух реле остались половинки одной записи. Я узнаю голос диспетчера. Он учил меня работать в эфире.',
    received:'Обе дорожки на месте. Дома послушаем вместе, ладно?',
    talk:[
      ['Кира','Слышишь, как он стучит карандашом? Три раза. Значит, сейчас будет ругаться.'],
      ['Риф','А я слышу, как он просит оставить двери открытыми.'],
      ['Кира','Да. За поездом бежала женщина с коляской. Он из-за неё задержал всю линию. А мне столько лет казалось, что я уже забыла его голос.']
    ]
  },
  vera: {
    name:'Санитарная ветка', layout:'Боковые ветки, мало сквозных путей', rooms:14, loops:.08, salt:0xb7309,
    title:'По обе стороны', speaker:'Вера', goal:'Заверши два разных события в метро', count:2,
    request:'У меня пропал маршрут санитарного поезда. На местах вызовов сохранились метки времени. С двух точек я смогу восстановить его путь.',
    received:'Есть вторая отметка. Привези журнал, хочу сверить время.',
    talk:[
      ['Вера','В три двенадцать поезд прошёл наш пост. А в три двадцать уже шёл назад.'],
      ['Риф','Кого-то забыли?'],
      ['Вера','Нас. Мы остались с лежачими. Я была уверена, что за нами никто не вернулся. Теперь хотя бы знаю, что они пытались.']
    ]
  },
  mark: {
    name:'Грузовое депо', layout:'Компактная сеть с запасными выходами', rooms:12, loops:.52, salt:0xcd498,
    title:'Цеховой снимок', speaker:'Марк', goal:'Найди тайный проход и забери ядро в скрытом секторе метро', count:1,
    request:'Мы раньше хранили фотографии смены на том же диске, что и накладные. Найдёшь архив депо — принеси копию.',
    received:'Вот он, старый каталог! Дома покажу, где тут я.',
    talk:[
      ['Марк','Второй слева. В таком же комбинезоне, как сейчас.'],
      ['Риф','Такой же? Даже заплатка на локте.'],
      ['Марк','Ладно, в том же. А маленькая на переднем плане — моя сестрёнка. Весь цех два часа искал её под вагоном. Она у машиниста чай пила.']
    ]
  }
} as const satisfies Record<CrewId,{name:string;layout:string;rooms:number;loops:number;salt:number;
  title:string;speaker:string;goal:string;count:number;request:string;received:string;talk:readonly StoryLine[]}>;

export const lineIds=Object.keys(lines) as CrewId[];
export const isLine=(id:unknown):id is CrewId=>typeof id==='string' && Object.hasOwn(lines,id);

export function lineProgress(p:ExpeditionProgress) {
  switch(p.plan.line) {
    case 'kira': return p.relays;
    case 'vera': return p.events;
    case 'mark': return p.archives;
    default: return 0;
  }
}
