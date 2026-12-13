import type { BiomeId } from '../biomes';
import type { StoryLine } from './story';
import { randomFrom } from '../world';

export const transmissions = {
  shadow: ['Кира','Риф, ты кого-то пропустил вперёд? Вижу, как дверь закрывается. Больше ничего.'],
  coffee: ['Риф','На столике кофе. Ещё пар идёт. Кира, когда ты в последний раз видела здесь пассажиров?'],
  dial: ['Риф','Звонит телефон в пустой квартире. Я снял трубку, а оттуда слышно, как я к нему подхожу.'],
  print: ['Марк','Не трогай лоток. Мой станок наверху сейчас напечатал вторую половину этого ключа.'],
  passengers: ['Диспетчерская', 'На борту 218 человек. Просьба встречающим… Уточнение. Состав пуст.'],
  double: ['Риф', 'Кира, не отвечай ему. Это я, я ещё внизу. Слышишь? Он говорит моим голосом.'],
  date: ['Терминал морга', 'Риф · Смерть зарегистрирована 17.11.2189. Ошибка часов. До указанной даты ещё три года.'],
  ward: ['Вера', 'За стеклом… У всех на левом рукаве одна и та же заплатка. Риф, у тебя такая же.'],
  phone: ['Лида', 'Риф? Тут на телефоне даже гудка нет. Ты всё ещё считаешь ступени, когда гаснет свет?']
} as const satisfies Record<string,StoryLine>;
export type Oddity = keyof typeof transmissions;
export const oddSounds = { shadow:'door', coffee:'metro-vent', dial:'com-scan', print:'chain-drive', passengers:'train', double:'data-carrier', date:'terminal', ward:'rot-breath', phone:'zero-reflection' } as const;

export function oddity(biome: BiomeId, seed: number, recovered: boolean, knows: boolean): Oddity | undefined {
  // Private random stream, independent of loot and combat. One opportunity per floor.
  const roll = randomFrom(seed ^ 0x7d1422c9);
  if (roll() >= .16) return;
  switch (biome) {
    case 'metro': return (['passengers','coffee','shadow'] as const)[Math.floor(roll()*3)];
    case 'slums': return recovered && roll() < .4 ? 'double' : roll()<.6 ? 'dial' : 'shadow';
    case 'iron': return roll()<.6 ? 'print' : 'date';
    case 'rot': return recovered ? 'ward' : undefined;
    case 'data': return recovered ? (roll() < .5 ? 'double' : 'ward') : 'date';
    case 'zero': return knows ? 'phone' : undefined;
  }
}
