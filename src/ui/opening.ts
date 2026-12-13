import { heroText } from '../game/identity';
import city from '../art/story/intro/city.webp';
import station from '../art/story/intro/station.webp';
import isolation from '../art/story/intro/isolation.webp';
import workbench from '../art/story/intro/workbench.webp';
import receiver from '../art/story/intro/receiver.webp';
import airlock from '../art/story/intro/airlock.webp';
import score from '../audio/story-intro.mp3';
import { signal, stairs } from '../game/data/story';
import { showCinematic } from './cinematic';
import type { Settings } from './storage';

const shots = [
  {
    start: 0, image: city, alt: 'Поезд идёт между башнями ночного Эребуса', label: 'ЭРЕБУС · 2186 ГОД',
    caption: 'За две станции до дома Лида всегда меня будила. Мы прижимались носами к стеклу. Поезд выходил на мост, и весь город оказывался у нас под ногами.'
  },
  {
    start: 9, image: station, alt: 'Гаснущие огни покинутой станции', label: 'ОБРЫВ · 2159 ГОД',
    caption: 'Двадцать семь лет назад в Эребусе погас свет. Поезда встали в тоннелях. К утру власти заперли все шлюзы, и нижние районы остались отрезаны от города.'
  },
  {
    start: 18, image: isolation, alt: 'Опечатанный шлюз и детская варежка у ограждения',
    caption: 'В ту ночь моя старшая сестра Лида отвела соседских ребят на станцию и вернулась за остальными. Её так и не нашли. Я ещё год оставлял ей свет в прихожей.'
  },
  {
    start: 28, image: workbench, alt: 'Руки дайвера у верстака в убежище', label: 'УБЕЖИЩЕ · 2186 ГОД',
    caption: 'Среди дайверов меня знают как Рифа. Мы тайком ходим за шлюзы. Найденную технику я продаю, а в списках эвакуированных ищу нашу фамилию.'
  },
  {
    start: 37, image: receiver, alt: 'Сигнал на экране приёмника', label: 'СЕГОДНЯ НОЧЬЮ · ЛИЧНАЯ ЧАСТОТА',
    caption: '«' + signal + '». А потом кто-то шёпотом повторил то, что Лида говорила мне в детстве. «' + stairs + '».'
  },
  {
    start: 46, image: airlock, alt: 'Риф у лестницы за открытым шлюзом', treatment: 'logo',
    caption: 'Кира отследила сигнал до старого метро. На первой ступеньке я нажал кнопку передатчика. «Лид, ты меня слышишь? Теперь моя очередь тебя искать».'
  }
] as const;

export function showOpening(root: HTMLElement, settings: Settings, look: number, startsCampaign: boolean, close: (seen: boolean) => void) {
  showCinematic(root, settings, {
    label: 'Вступление NEON DIVE',
    score,
    duration: 55,
    shots: shots.map(shot => ({...shot, caption: heroText(shot.caption,look)})),
    lastSlideLabel: startsCampaign ? 'Начать' : 'Готово',
    exitLabel: startsCampaign ? 'Назад' : 'В меню'
  }, close);
}
