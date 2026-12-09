import city from '../art/story/intro/city.webp';
import station from '../art/story/intro/station.webp';
import isolation from '../art/story/intro/isolation.webp';
import workbench from '../art/story/intro/workbench.webp';
import receiver from '../art/story/intro/receiver.webp';
import airlock from '../art/story/intro/airlock.webp';
import score from '../audio/story-intro.mp3';
import { signal, stairs } from '../game/data/story';
import type { Settings } from './storage';

const shots = [
  { start: 0, image: city, alt: 'Поезд идёт между башнями ночного Эребуса', caption: '2186 год. Эребус. Город, который давно перестал расти вширь.' },
  { start: 8, image: station, alt: 'Гаснущие огни покинутой станции', caption: 'Двадцать семь лет назад связь с нижними районами оборвалась.' },
  { start: 17, image: isolation, alt: 'Опечатанный шлюз и вещи у ограждения', caption: 'Нам сказали, что там больше никого нет.' },
  { start: 25, image: workbench, alt: 'Руки дайвера готовят оружие у приёмника', caption: 'Мы спускаемся за тем, что город предпочёл забыть.' },
  { start: 34, image: receiver, alt: 'Закрытая частота на экране приёмника', caption: '' },
  { start: 47, image: airlock, alt: 'Дайвер перед открытым шлюзом в нижний город', caption: '' }
] as const;
const END = 55;

export function showOpening(root: HTMLElement, settings: Settings, close: (seen: boolean) => void) {
  const view = document.createElement('dialog');
  view.className = 'story-opening';
  view.classList.toggle('story-still', settings.quality === 'light' || settings.effects === 'reduced');
  view.setAttribute('aria-label', 'Вступление NEON DIVE');
  view.innerHTML = `
    <div class="opening-frame" data-shot="0">
      <img class="opening-illustration" alt="">
      <div class="opening-rain" aria-hidden="true"></div>
      <div class="opening-scan" aria-hidden="true"></div>
      <div class="opening-caption" role="status"><small></small><p></p></div>
      <div class="opening-title" hidden><div class="wordmark" aria-label="NEON DIVE"><span>NEON</span><em>DIVE<span class="title-dot">.</span></em></div></div>
    </div>
    <div class="opening-transport">
      <progress max="${END}" value="0" aria-label="Время вступления"></progress>
      <div class="opening-buttons"><button class="btn quiet" type="button" data-opening="exit">В меню</button>
        <button class="btn quiet" type="button" data-opening="pause">Пауза</button>
        <button class="btn" type="button" data-opening="skip">Пропустить</button></div>
    </div>`;
  root.append(view);
  const frame = view.querySelector<HTMLElement>('.opening-frame')!;
  const image = view.querySelector<HTMLImageElement>('img')!;
  const title = view.querySelector<HTMLElement>('.opening-title')!;
  const voice = view.querySelector<HTMLElement>('.opening-caption small')!;
  const subtitle = view.querySelector<HTMLElement>('.opening-caption p')!;
  const pause = view.querySelector<HTMLButtonElement>('[data-opening="pause"]')!;
  const progress = view.querySelector<HTMLProgressElement>('progress')!;
  const media = new window.Audio(score);
  media.volume = settings.music * .8;
  media.preload = 'auto';
  view.append(media);
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let elapsed = 0, last = 0, raf = 0, beat = -1;
  let manual = false, disposed = false;

  function finish(seen: boolean) {
    if (disposed) return;
    disposed = true;
    listeners.abort();
    cancelAnimationFrame(raf);
    media.pause();
    media.removeAttribute('src');
    media.load();
    view.close();
    view.remove();
    close(seen);
  }

  function render() {
    let next = 0;
    while (next + 1 < shots.length && elapsed >= shots[next + 1].start) next++;
    if (next !== beat) {
      beat = next;
      const shot = shots[beat];
      image.src = shot.image;
      image.alt = shot.alt;
      frame.dataset.shot = String(beat);
      title.hidden = beat !== 5;
    }
    const label = beat === 4 ? (elapsed < 42 ? 'НЕИЗВЕСТНЫЙ КАНАЛ' : 'ГОЛОС СКВОЗЬ ПОМЕХИ') : '';
    const line = beat === 4 ? elapsed < 35 ? '' : elapsed < 41 ? signal + '.' :
      elapsed < 42 ? '' : stairs + '.' : shots[beat].caption;
    if (voice.textContent !== label) voice.textContent = label;
    if (subtitle.textContent !== line) subtitle.textContent = line;
    progress.value = elapsed;
  }

  function tick(now: number) {
    if (last) elapsed += (now - last) / 1000;
    last = now;
    if (elapsed >= END) { finish(true); return; }
    render();
    raf = requestAnimationFrame(tick);
  }

  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    const stopped = manual || document.hidden;
    frame.classList.toggle('opening-paused', stopped);
    pause.textContent = stopped ? 'Продолжить' : 'Пауза';
    if (stopped) media.pause();
    else {
      if (media.readyState && Math.abs(media.currentTime - elapsed) > .3) media.currentTime = elapsed;
      void media.play().catch(() => undefined);
      raf = requestAnimationFrame(tick);
    }
  }

  view.addEventListener('cancel', event => { event.preventDefault(); finish(false); }, options);
  view.addEventListener('click', event => {
    const action = (event.target as Element).closest<HTMLElement>('[data-opening]')?.dataset.opening;
    if (action === 'skip') finish(true);
    if (action === 'exit') finish(false);
    if (action === 'pause') { manual = !manual; playback(); }
  }, options);
  view.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    manual = !manual;
    playback();
  }, options);
  document.addEventListener('visibilitychange', playback, options);
  window.addEventListener('pagehide', () => finish(false), options);
  // Start loading the six small stills only when the viewer opens.
  for (const shot of shots) { const preload = new Image(); preload.src = shot.image; }
  view.showModal();
  pause.focus({ preventScroll: true });
  render();
  playback();
}
