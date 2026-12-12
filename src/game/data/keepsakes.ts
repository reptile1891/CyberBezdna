import type { StoryLine } from './story';
import type { Stats } from '../../ui/storage';
import { badges } from '../../ui/career';

type Piece = {
  frame:number; title:string; origin:string; voice:StoryLine;
  // Position of the centre of each atlas cell in the 512 × 288 shelter.
  x:number; y:number; width:number; height:number;
};

export const keepsakes = {
  kettle: {
    frame:0, title:'Чайник с двумя кружками', origin:'Первое возвращение живым',
    x:354, y:236, width:31, height:30,
    voice:['Кира','Знаешь, как я узнала, что ты уже в лифте? Лампочки потускнели. Он у нас на одной линии с чайником. Держи, я успела вскипятить.']
  },
  cart: {
    frame:1, title:'Чистая смена', origin:'Первое восстановление',
    x:91, y:104, width:33, height:37,
    voice:['Вера','Риф, я положила сюда твою рубашку. Пуговицу на рукаве пришила. Знаю, каково это — проснуться в больничной палате и не найти ни одной знакомой вещи.']
  },
  radio: {
    frame:2, title:'Приёмник Киры', origin:'Первая запись в архиве',
    x:333, y:77, width:23, height:23,
    voice:['Кира','Я слушаю твои находки по ночам. Вчера случайно нажала на поиск. Представляешь, у нас ещё есть станция, где крутят пластинки!']
  },
  rug: {
    frame:3, title:'Ковёр из дежурки', origin:'Победа над Смотрителем',
    x:253, y:195, width:141, height:101,
    voice:['Марк','Как охрану сняли, путейцы открыли старую дежурку. За починку замка отдали ковёр. Вытряхивал его у шахты, аж датчик дыма сработал.']
  },
  cat: {
    frame:4, title:'Шпала', origin:'Три возвращения живым',
    x:312, y:221, width:33, height:31,
    voice:['Вера','Она трижды приезжала с тобой в лифте. Первые два раза я выносила её обратно. Сегодня принесла ей блюдце.']
  },
  drone: {
    frame:5, title:'Подмастерье', origin:'Победа над Архитектором',
    x:163, y:236, width:39, height:41,
    voice:['Марк','Дал ему старую схему с завода. Утром прихожу, все винты по размеру разложены. Даже те четыре, на которых полка держалась.']
  },
  bloom: {
    frame:6, title:'Цветок под лампой', origin:'Победа над Матерью',
    x:41, y:149, width:37, height:43,
    voice:['Вера','Я три раза проверила семена из оранжереи. Чистые. Посадила в банку из-под персиков, а теперь каждый вечер хожу смотреть, как раскрываются бутоны.']
  },
  skyline: {
    frame:7, title:'Эребус до Обрыва', origin:'Победа над Хором',
    x:422, y:100, width:45, height:46,
    voice:['Кира','Собрала панораму из снимков в хранилище. Видишь дом с башенкой у поворота? Мы там жили. Из окна кухни было видно, как по утрам разводят мост.']
  },
  photos: {
    frame:8, title:'Снимки на проводе', origin:'Первый сданный контракт',
    x:414, y:46, width:87, height:70,
    voice:['Марк','Заказчик прислал плёнку в придачу к оплате. На последнем кадре Вера смеётся. Она говорит, снимок смазанный, а мне он больше всех нравится.']
  }
} as const satisfies Record<string,Piece>;

export type Keepsake = keyof typeof keepsakes;

// Lifetime milestones survive rolling the expedition journal and spending cores.
export function furnished(stats:Stats):Keepsake[] {
  const won=badges(stats);
  const items:Keepsake[]=[];
  if (won.has('return')) items.push('kettle');
  if (stats.story.flags.includes('recovery-explained') || stats.story.flags.includes('recovery-pending') ||
      stats.history.some(r=>r.outcome==='death')) items.push('cart');
  if (stats.records.length) items.push('radio');
  if (won.has('warden')) items.push('rug');
  if (won.has('contract')) items.push('photos');
  if (stats.wins+stats.evacuations>=3) items.push('cat');
  if (won.has('architect')) items.push('drone');
  if (won.has('matriarch')) items.push('bloom');
  if (won.has('chorus')) items.push('skyline');
  return items;
}
