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
  { start: 0, image: city, alt: 'Поезд идёт между башнями ночного Эребуса', caption: 'Эребус, 2186 год. Наверху до сих пор горят окна. Под ними старые станции, жилые кварталы и заводы, на которых держался город.' },
  { start: 9, image: station, alt: 'Гаснущие огни покинутой станции', caption: 'В 2159 году в нижних районах погас свет. Поезда встали, аварийные шлюзы закрылись. Власти назвали это Обрывом и запретили спуск.' },
  { start: 18, image: isolation, alt: 'Опечатанный шлюз и вещи у ограждения', caption: 'В тот день пропала моя старшая сестра Лида. Она довела соседских детей до станции и вернулась за другими. Домой она так и не пришла.' },
  { start: 28, image: workbench, alt: 'Руки дайвера готовят оружие у приёмника', caption: 'Меня зовут Риф. Я дайвер. Мы ходим через закрытые туннели за техникой и данными. Обычно я продаю находки, чтобы оплатить следующий спуск.' },
  { start: 37, image: receiver, alt: 'Закрытая частота на экране приёмника', label: 'ЗАКРЫТАЯ ЧАСТОТА', caption: '«' + signal + '». А следом я услышал то, что Лида говорила в детстве: «' + stairs + '».' },
  { start: 46, image: airlock, alt: 'Дайвер перед открытым шлюзом в нижний город', caption: 'Кира отследила передачу до старого метро. Двадцать семь лет я не знал, что стало с Лидой. Сегодня у меня впервые есть куда идти.', treatment: 'logo' }
] as const;

export function showOpening(root: HTMLElement, settings: Settings, startsCampaign: boolean, close: (seen: boolean) => void) {
  showCinematic(root, settings, {
    label: 'Вступление NEON DIVE',
    score,
    duration: 55,
    shots,
    lastSlideLabel: startsCampaign ? 'Начать' : 'Готово',
    exitLabel: startsCampaign ? 'Назад' : 'В меню'
  }, close);
}
