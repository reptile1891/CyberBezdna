import core from '../art/story/epilogues/core.webp';
import shutdown from '../art/story/epilogues/silence-1.webp';
import evacuation from '../art/story/epilogues/silence-2.webp';
import receiver from '../art/story/epilogues/open-line-1.webp';
import city from '../art/story/epilogues/open-line-2.webp';
import split from '../art/story/epilogues/boundary-1.webp';
import dawn from '../art/story/epilogues/boundary-2.webp';
import silenceScore from '../audio/epilogue-silence.mp3';
import openLineScore from '../audio/epilogue-open-line.mp3';
import boundaryScore from '../audio/epilogue-boundary.mp3';
import { endings } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import { showCinematic } from './cinematic';
import type { Shot } from './cinematic';
import type { Settings } from './storage';

export const coreArt = core;

const film = {
  silence: { first: shutdown, firstAlt: 'Серверные стойки гаснут одна за другой', second: evacuation,
    secondAlt: 'Люди идут к освещённому эвакуационному шлюзу', score: silenceScore, cut: 15, credits: 30,
    farewell: [0] },
  'open-line': { first: receiver, firstAlt: 'Жители верхних районов слышат голоса из приёмника', second: city,
    secondAlt: 'Над ночным городом загораются линии связи', score: openLineScore, cut: 16, credits: 30,
    farewell: [0] },
  boundary: { first: split, firstAlt: 'Разделённые магистрали у запертого архива', second: dawn,
    secondAlt: 'Дайвер уходит по коридору к утреннему свету', score: boundaryScore, cut: 20, credits: 33,
    farewell: [0, 5.3, 7.8] }
} as const;

export function showEpilogue(root: HTMLElement, settings: Settings, id: EndingId, close: () => void) {
  const { first, firstAlt, second, secondAlt, score, cut, credits, farewell } = film[id];
  const ending = endings[id];
  const goodbye = ending.response.slice(-farewell.length);
  const shots: Shot[] = farewell.map((start, index) => ({
    start, image: core, alt: 'Цифровой контур в ядре Эребуса', caption: goodbye[index][1], label: goodbye[index][0]
  }));
  shots.push(
    { start: id === 'boundary' ? 12.8 : 5.8, image: first, alt: firstAlt, caption: ending.captions[0] },
    { start: cut, image: second, alt: secondAlt, caption: ending.captions[1],
      label: id === 'open-line' ? 'ГОЛОСА НА ОТКРЫТОЙ ЧАСТОТЕ' : id === 'boundary' ? 'РИФ' : undefined },
    { start: credits, treatment: 'credits', caption: '' }
  );
  showCinematic(root, settings, {
    label: `Эпилог «${ending.title}»`, duration: credits + 7, score, shots, epilogue: true, exitLabel: 'Выйти из просмотра'
  }, close);
}
