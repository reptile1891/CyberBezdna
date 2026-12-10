import stationArt from '../art/title/station.webp';
import wordmark from '../art/title/wordmark.png';

const actions = [
  ['continue', 'Продолжить экспедицию'], ['start', 'Новая экспедиция'], ['shelter', 'Убежище'],
  ['archive', 'Архив Эребуса'], ['statistics', 'Досье дайвера'], ['settings', 'Настройки'], ['credits', 'Авторы']
] as const;

export function titleMenu() {
  return `<section class="menu" id="menu" aria-label="Главное меню">
    <div class="title-world" aria-hidden="true">
      <div class="title-station">
        <img class="title-illustration" src="${stationArt}" alt="" fetchpriority="high">
        <div class="title-animated">
          <img class="title-diver title-motion" src="${stationArt}" alt="">
          <i class="title-lamp title-motion"></i><i class="title-indicator title-motion"></i>
          <i class="title-drip title-motion"></i><i class="title-drip title-drip-second title-motion"></i>
          <i class="title-steam title-motion"></i><i class="title-spark title-motion"></i>
          <i class="title-reflection title-motion"></i>
        </div>
      </div>
    </div>
    <div class="title-scroll">
      <div class="title-content">
        <h1 class="title-logo"><img src="${wordmark}" alt="NEON DIVE" width="248" height="112"></h1>
        <nav class="title-actions" aria-label="Разделы игры">
          ${actions.map(([id, label], index) => `<button type="button" class="title-choice" data-action="${id}" style="--glyph:${index}"
            ${id === 'continue' || id === 'start' ? 'disabled' : ''}${id === 'continue' ? ' hidden' : ''}>
            <i aria-hidden="true"></i><span>${label}</span>
          </button>`).join('')}
        </nav>
      </div>
    </div>
  </section>`;
}

export function creditsMarkup(version: string) {
  return `<h2>Авторы</h2>
    <img class="credits-mark" src="${wordmark}" alt="NEON DIVE" width="248" height="112">
    <dl class="title-credits">
      <div><dt>Разработка и мир</dt><dd>Проект CyberBezdna</dd></div>
      <div><dt>Иллюстрация станции</dt><dd>ImageGen и обработка для NEON DIVE</dd></div>
      <div><dt>Музыка и звуки</dt><dd>Оригинальный синтез для NEON DIVE</dd></div>
    </dl>
    <div class="dialog-actions"><button class="btn quiet" data-action="close">Назад</button><small>Версия ${version}</small></div>`;
}
