import { isPlace, type PlaceId } from './data/places';
import { hunters } from './data/outcasts';
import type { WeaponId } from './catalog';
import { consumables, implants, weapons } from './catalog';
import { biomes, isBiome, type BiomeId } from './biomes';
import type { RunRecord } from './checkpoint';
import type { Gang } from './data/slum-gear';
import type { StoryLine } from './data/story';
import type { MerchantOffer } from './facilities';

const goods = { weapon: weapons, implant: implants, consumable: consumables };
type Sale = Pick<MerchantOffer,'kind' | 'id'>;
export interface District {
  sale?: Sale;
  boss?: boolean;
  scar?: { style: number; fixture: string };
}
export interface Rival { index:number; gun:WeaponId; biome:BiomeId; escaped?:boolean; meetings?:number }
export function validRival(value:Rival) {
  return !!value && (value.escaped===undefined || typeof value.escaped==='boolean') &&
    (value.meetings===undefined || Number.isSafeInteger(value.meetings) && value.meetings>=1) && Number.isInteger(value.index) && value.index>=0 && value.index<hunters.length &&
    typeof value.gun==='string' && Object.hasOwn(weapons,value.gun) && isBiome(value.biome);
}

export interface City {
  places?:Partial<Record<PlaceId,0|1>>;
  rival?:Rival;
  districts: Partial<Record<BiomeId, District>>;
  gangs: Gang[];
  contacts?: number[];
  bonds?: number[];
  rep?: Record<Gang, number>;
}

export function validCity(c: City) {
  return !!c && (c.rival===undefined || validRival(c.rival)) &&
    (c.places===undefined || !!c.places && typeof c.places==='object' && !Array.isArray(c.places) &&
      Object.entries(c.places).every(([key,v])=>isPlace(key) && (v===0 || v===1))) &&
    (c.contacts === undefined || Array.isArray(c.contacts) && c.contacts.length <= 4 &&
      c.contacts.every(id => Number.isInteger(id) && id >= 0 && id < 4)) &&
    (c.bonds === undefined || Array.isArray(c.bonds) && c.bonds.length === 4 &&
      c.bonds.every(v => Number.isInteger(v) && v >= -2 && v <= 3)) &&
    (c.rep === undefined || !!c.rep && [c.rep.frame, c.rep.thorns].every(v => Number.isInteger(v) && Math.abs(v) <= 2)) &&
    Array.isArray(c.gangs) && c.gangs.length <= 2 && c.gangs.every(g => g === 'frame' || g === 'thorns') &&
    !!c.districts && typeof c.districts === 'object' && !Array.isArray(c.districts) &&
    Object.entries(c.districts).every(([id,d]) => isBiome(id) && d && typeof d === 'object' && !Array.isArray(d) &&
      (d.boss === undefined || typeof d.boss === 'boolean') &&
      (d.sale === undefined || d.sale && typeof d.sale.kind === 'string' && Object.hasOwn(goods,d.sale.kind) &&
        typeof d.sale.id === 'string' && Object.hasOwn(goods[d.sale.kind], d.sale.id)) &&
      (d.scar === undefined || d.scar && Number.isInteger(d.scar.style) && typeof d.scar.fixture === 'string' &&
        ['monitor','lamp','pipe','cable','bottles','window','advert'].includes(d.scar.fixture)));
}

// A new story line has its own witnesses. Dives never overwrite campaign memories.
export function remembered(history: RunRecord[]): City {
  const past: City = { districts: {}, gangs: [] };
  for (const log of history) {
    if (log.finale) break;
    if (log.mode !== 'campaign' || log.outcome === 'abandoned') continue;
    if (log.city) return log.city;
    // Old journals only tell us which floors were reached. Don't invent sales or kills.
    if (log.biome) {
      past.districts[log.biome] ??= {};
      let current: BiomeId | undefined = 'metro';
      while (current && current !== log.biome) {
        past.districts[current] = { boss: true };
        current = biomes[current].next;
      }
    }
  }
  return past;
}

export function shopTalk(sale?: Sale) {
  if (!sale) return;
  const stock: Record<string, { name: string }> = goods[sale.kind];
  const name = stock[sale.id].name;
  if (sale.kind === 'weapon') return 'Риф! С тех пор как ты взял «' + name + '», ещё двое спрашивали такую же модель.';
  if (sale.kind === 'implant') return 'Как прижился «' + name + '»? Если шов тянет, могу дать адрес хирурга.';
  return 'Помню твой заказ, Риф. В прошлый раз в чеке было «' + name + '».';
}

export const localNews: Record<BiomeId, StoryLine> = {
  metro: ['Дежурный', 'После Рифа на третьем пути целую ночь разбирали Смотрителя. Откуда взялся второй?'],
  slums: ['Рынок', 'С тех пор как Риф добрался до Мясника, люди сами приходят за своими картами. С утра очередь.'],
  iron: ['Частота цеха', 'Когда Риф остановил Архитектора, у нас было одиннадцать минут. Мы успели открыть раздевалку.'],
  rot: ['Санитар', 'После отключения МАТЕРИ двери отпустило. На третьем этаже нашлись двое живых.'],
  data: ['Архивист', 'В паузе после отключения ХОРА я впервые за много лет услышал один голос. Свой.'],
  zero: ['Отклик', 'Мы помним, как Риф добрался до пульта. На этот раз мы успели предупредить остальных.']
};
