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
  { start: 0, image: city, alt: 'Поезд идёт между башнями ночного Эребуса', caption: '2186 год. Эребус. Город, который давно перестал расти вширь.' },
  { start: 8, image: station, alt: 'Гаснущие огни покинутой станции', caption: 'Двадцать семь лет назад связь с нижними районами оборвалась.' },
  { start: 17, image: isolation, alt: 'Опечатанный шлюз и вещи у ограждения', caption: 'Нам сказали, что там больше никого нет.' },
  { start: 25, image: workbench, alt: 'Руки дайвера готовят оружие у приёмника', caption: 'Мы спускаемся за тем, что город предпочёл забыть.' },
  { start: 34, image: receiver, alt: 'Закрытая частота на экране приёмника', caption: '' },
  { start: 47, image: airlock, alt: 'Дайвер перед открытым шлюзом в нижний город', caption: '', treatment: 'logo' }
] as const;
const END = 55;

export function showOpening(root: HTMLElement, settings: Settings, startsCampaign: boolean, close: (seen: boolean) => void) {
  showCinematic(root, settings, {
    label: 'Вступление NEON DIVE',
    score,
    duration: END,
    shots,
    lastSlideLabel: startsCampaign ? 'Начать' : 'Готово',
    exitLabel: startsCampaign ? 'Назад' : 'В меню',
    caption: (beat, elapsed, advanced) => {
      if (beat !== 4) return ['', shots[beat].caption];
      if (advanced) return ['НЕИЗВЕСТНЫЙ КАНАЛ', signal + '. ' + stairs + '.'];
      return [
        elapsed < 42 ? 'НЕИЗВЕСТНЫЙ КАНАЛ' : 'ГОЛОС СКВОЗЬ ПОМЕХИ',
        elapsed < 35 ? '' : elapsed < 41 ? signal + '.' : elapsed < 42 ? '' : stairs + '.'
      ];
    }
  }, close);
}
