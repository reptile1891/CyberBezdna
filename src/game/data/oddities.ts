import type { BiomeId } from '../biomes';
import type { StoryLine } from './story';
import { randomFrom } from '../world';

export const transmissions = {
  passengers: ['Диспетчерская', 'На борту 218 человек. Просьба встречающим… Уточнение. Состав пуст.'],
  double: ['Риф', 'Кира, не отвечай ему. Это я, я ещё внизу. Слышишь? Он говорит моим голосом.'],
  date: ['Терминал морга', 'Риф · Смерть зарегистрирована 17.11.2189. Ошибка часов. До указанной даты ещё три года.'],
  ward: ['Вера', 'За стеклом… У всех на левом рукаве одна и та же заплатка. Риф, у тебя такая же.'],
  phone: ['Лида', 'Риф? Тут на телефоне даже гудка нет. Ты всё ещё считаешь ступени, когда гаснет свет?']
} as const satisfies Record<string,StoryLine>;
export type Oddity = keyof typeof transmissions;
export const oddSounds = { passengers:'train', double:'data-carrier', date:'terminal', ward:'rot-breath', phone:'zero-reflection' } as const;

export function oddity(biome: BiomeId, seed: number, recovered: boolean, knows: boolean): Oddity | undefined {
  // Private random stream, independent of loot and combat. One opportunity per floor.
  const roll = randomFrom(seed ^ 0x7d1422c9);
  if (roll() >= .16) return;
  switch (biome) {
    case 'metro': return 'passengers';
    case 'slums': return recovered && roll() < .5 ? 'double' : 'date';
    case 'iron': return 'date';
    case 'rot': return recovered ? 'ward' : undefined;
    case 'data': return recovered ? (roll() < .5 ? 'double' : 'ward') : 'date';
    case 'zero': return knows ? 'phone' : undefined;
  }
}
