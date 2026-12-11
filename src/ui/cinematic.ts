import type { Settings } from './storage';
import { portraitPhone } from './mobile';

export type Shot = {
  start: number;
  image?: string;
  alt?: string;
  caption: string;
  label?: string;
  treatment?: 'logo' | 'credits';
};

type Sequence = {
  label: string;
  score: string;
  duration: number;
  shots: readonly Shot[];
  lastSlideLabel?: string;
  epilogue?: boolean;
  exitLabel?: string;
};

export function showCinematic(root: HTMLElement, settings: Settings, film: Sequence, close: (seen: boolean) => void) {
  const { shots, duration, lastSlideLabel } = film;
  const view = document.createElement('dialog');
  view.className = 'story-opening';
  view.classList.toggle('story-still', settings.quality === 'light' || settings.effects === 'reduced');
  view.classList.toggle('story-epilogue', !!film.epilogue);
  view.classList.toggle('opening-can-advance', !!lastSlideLabel);
  view.setAttribute('aria-label', film.label);
  view.innerHTML = `
    <div class="opening-frame" data-shot="0">
      <img class="opening-illustration" alt="">
      <div class="opening-rain" aria-hidden="true"></div>
      <div class="opening-scan" aria-hidden="true"></div>
      <div class="opening-caption" role="status"><small></small><p></p></div>
      <div class="opening-title" hidden><div class="wordmark" aria-label="NEON DIVE"><span>NEON</span><em>DIVE<span class="title-dot">.</span></em></div></div>
      <section class="opening-credits" hidden aria-label="Титры">
        <h2>NEON DIVE</h2><p>Разработка и мир · проект CyberBezdna</p>
        <p>Пиксельные иллюстрации · ImageGen и обработка для игры<br>Музыка · оригинальный синтез для NEON DIVE</p>
        <p>Phaser 3 · TypeScript · Vite</p>
      </section>
    </div>
    <div class="opening-transport">
      <progress max="${duration}" value="0" aria-label="Ход просмотра"></progress>
      <div class="opening-buttons"><button class="btn quiet" type="button" data-opening="exit">${film.exitLabel ?? 'В меню'}</button>
        <button class="btn quiet" type="button" data-opening="pause">Пауза</button>
        <button class="btn${lastSlideLabel ? ' quiet' : ''}" type="button" data-opening="skip">Пропустить</button>
        ${lastSlideLabel ? '<button class="btn" type="button" data-opening="next" aria-keyshortcuts="ArrowRight">Далее</button>' : ''}</div>
    </div>`;
  root.append(view);
  const frame = view.querySelector<HTMLElement>('.opening-frame')!;
  const image = view.querySelector<HTMLImageElement>('img')!;
  const title = view.querySelector<HTMLElement>('.opening-title')!;
  const credits = view.querySelector<HTMLElement>('.opening-credits')!;
  const voice = view.querySelector<HTMLElement>('.opening-caption small')!;
  const subtitle = view.querySelector<HTMLElement>('.opening-caption p')!;
  const pause = view.querySelector<HTMLButtonElement>('[data-opening="pause"]')!;
  const advance = view.querySelector<HTMLButtonElement>('[data-opening="next"]');
  const progress = view.querySelector<HTMLProgressElement>('progress')!;
  const media = new window.Audio(film.score);
  media.volume = settings.music * .8;
  media.muted = settings.music === 0;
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
      image.hidden = !shot.image;
      if (shot.image) image.src = shot.image;
      image.alt = shot.alt ?? '';
      frame.dataset.shot = String(beat);
      title.hidden = shot.treatment !== 'logo';
      credits.hidden = shot.treatment !== 'credits';
      frame.classList.toggle('opening-end-credits', !credits.hidden);
      if (advance && lastSlideLabel) advance.textContent = beat === shots.length - 1 ? lastSlideLabel : 'Далее';
    }
    const { label = '', caption: line } = shots[beat];
    if (voice.textContent !== label) voice.textContent = label;
    if (subtitle.textContent !== line) subtitle.textContent = line;
    progress.value = elapsed;
  }

  function tick(now: number) {
    if (last) elapsed += (now - last) / 1000;
    last = now;
    if (elapsed >= duration) { finish(true); return; }
    render();
    raf = requestAnimationFrame(tick);
  }

  function syncScore() {
    if (media.readyState && Math.abs(media.currentTime - elapsed) > .3) {
      media.currentTime = Math.min(elapsed, media.duration);
    }
  }

  function nextSlide() {
    const next = shots[beat + 1];
    if (!next) { finish(true); return; }
    elapsed = next.start;
    last = 0;
    syncScore();
    if (elapsed >= media.duration) media.pause();
    render();
  }

  function playback() {
    cancelAnimationFrame(raf);
    last = 0;
    const stopped = manual || document.hidden || portraitPhone.matches;
    frame.classList.toggle('opening-paused', stopped);
    pause.textContent = stopped ? 'Продолжить' : 'Пауза';
    if (stopped) media.pause();
    else {
      syncScore();
      if (!(elapsed >= media.duration)) void media.play().catch(() => undefined);
      raf = requestAnimationFrame(tick);
    }
  }

  view.addEventListener('cancel', event => { event.preventDefault(); finish(false); }, options);
  view.addEventListener('click', event => {
    const action = (event.target as Element).closest<HTMLElement>('[data-opening]')?.dataset.opening;
    if (action === 'skip') finish(true);
    if (action === 'exit') finish(false);
    if (action === 'pause') { manual = !manual; playback(); }
    if (advance && (action === 'next' || !action && frame.contains(event.target as Node))) nextSlide();
  }, options);
  view.addEventListener('keydown', event => {
    if (advance && event.code === 'ArrowRight') {
      event.preventDefault();
      if (!event.repeat) nextSlide();
      return;
    }
    if (event.code !== 'Space' || event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    manual = !manual;
    playback();
  }, options);
  media.addEventListener('loadedmetadata', syncScore, options);
  document.addEventListener('visibilitychange', playback, options);
  portraitPhone.addEventListener('change', playback, options);
  window.addEventListener('pagehide', () => finish(false), options);
  // Start loading the six small stills only when the viewer opens.
  for (const shot of shots) {
    if (shot.image) { const preload = new Image(); preload.src = shot.image; }
  }
  view.showModal();
  (advance ?? pause).focus({ preventScroll: true });
  render();
  playback();
}
