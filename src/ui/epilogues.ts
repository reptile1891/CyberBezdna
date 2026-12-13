import { heroText } from '../game/identity';
import core from '../art/story/epilogues/core.webp';
import shutdown from '../art/story/epilogues/silence-1.webp';
import evacuation from '../art/story/epilogues/silence-2.webp';
import receiver from '../art/story/epilogues/open-line-1.webp';
import city from '../art/story/epilogues/open-line-2.webp';
import split from '../art/story/epilogues/boundary-1.webp';
import dawn from '../art/story/epilogues/boundary-2.webp';
import score from '../audio/soundtrack/epilogue.mp3';
import { endings } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import { showCinematic } from './cinematic';
import type { Shot } from './cinematic';
import type { Settings } from './storage';

export const coreArt = core;

const film = {
  silence: { first: shutdown, firstAlt: 'Серверные стойки гаснут одна за другой', second: evacuation,
    secondAlt: 'Люди идут к освещённому эвакуационному шлюзу', firstAt: 7, cut: 18, credits: 34,
    farewell: [0] },
  'open-line': { first: receiver, firstAlt: 'Жители верхних районов слышат голоса из приёмника', second: city,
    secondAlt: 'Над ночным городом загораются линии связи', firstAt: 8, cut: 21, credits: 34,
    farewell: [0] },
  boundary: { first: split, firstAlt: 'Разделённые магистрали у запертого архива', second: dawn,
    secondAlt: 'Дайвер уходит по коридору к утреннему свету', firstAt: 19, cut: 29, credits: 41,
    farewell: [0, 7, 12] }
} as const;

export function showEpilogue(root: HTMLElement, settings: Settings, look: number, id: EndingId, close: () => void) {
  const { first, firstAlt, second, secondAlt, firstAt, cut, credits, farewell } = film[id];
  const ending = endings[id];
  const goodbye = ending.response.slice(-farewell.length);
  const shots: Shot[] = farewell.map((start, index) => ({
    start, image: core, alt: 'Цифровой контур в ядре Эребуса', caption: goodbye[index][1], label: goodbye[index][0]
  }));
  shots.push(
    { start: firstAt, image: first, alt: firstAlt, caption: ending.captions[0] },
    { start: cut, image: second, alt: secondAlt, caption: ending.captions[1] },
    { start: credits, treatment: 'credits', caption: '' }
  );
  showCinematic(root, settings, {
    label: `Эпилог «${ending.title}»`, duration: credits + 7, score,
    shots: shots.map(shot => ({...shot, caption: heroText(shot.caption,look)})),
    epilogue: true, lastSlideLabel: 'Готово', exitLabel: 'Выйти из просмотра'
  }, close);
}
