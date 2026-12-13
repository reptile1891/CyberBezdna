import { localNews, type City } from '../city';
import { isPlace, places } from './places';
import type { StoryLine } from './story';
import { isBiome } from '../biomes';

export const stations = ['Последняя линия', 'Свои', 'Белый шум'];
const bulletins: StoryLine[][] = [
  [
    ['Дежурный', 'Пересадку на кольцевую закрыли. Вода уже на ступеньках. С ночной смены идите через верхний вестибюль.'],
    ['Дежурный', 'На втором пути проверяют связь. Если услышите в вагоне своё имя, ответьте в переговорник. Вчера так нашли обходчика.']
  ], [
    ['Кира', 'Кто оставил кружку на передатчике, заберите. Когда я выхожу в эфир, у вас там чай закипает.'],
    ['Марк', 'Меняю два фильтра на целое стекло для маски. С трещиной не берите, я так однажды чуть глаза не лишился.'],
    ['Вера', 'За чистыми бинтами приходите до отбоя. А кто с порезом, приходите когда угодно. Я всё равно здесь сплю.']
  ], [
    ['Обрывок записи', '…ребёнка в жёлтой куртке ждут у часов. Повторяю, у часов. На них сейчас… [конец ленты]'],
    ['Слабый сигнал', '…слышите стук? Я на другой стороне. Постучите два раза, если… [помехи]'],
    ['Автоответчик', 'До прибытия поезда осталось три минуты. Запись сделана двадцать семь лет назад.']
  ]
];

// Only report outcomes already recorded in the current campaign.
export function tune(channel: number, index: number, city?: City): StoryLine {
  const lines: StoryLine[] = [];
  if (channel === 0 && city) {
    for (const [id, state] of Object.entries(city.places ?? {}))
      if (isPlace(id) && state !== undefined) lines.push([places[id].name, places[id].news[state]]);
    for (const [id, district] of Object.entries(city.districts))
      if (isBiome(id) && district?.boss) lines.push(localNews[id]);
  }
  lines.push(...bulletins[channel]);
  return lines[index % lines.length];
}
