import { editor, heroImage } from './identity';
import wordmark from '../art/title/wordmark.png';

import { biomes } from '../game/biomes';
import { playerLabel, currentSlot, type SlotEntry } from './storage';

const actions = [
  ['continue', 'Продолжить', 0], ['start', 'Новая игра', 1], ['load', 'Загрузить игру', 3],
  ['home', 'Войти в убежище', 2], ['archive', 'Архив Эребуса', 3],
  ['statistics', 'Досье дайвера', 4], ['settings', 'Настройки', 5]
] as const;

export function titleMenu() {
  return `<section class="menu" id="menu" aria-label="Главное меню">
    <div class="title-world" aria-hidden="true"></div>
    <div class="title-scroll">
      <div class="title-content">
        <h1 class="title-logo"><img src="${wordmark}" alt="NEON DIVE" width="248" height="112"></h1>
        <nav class="title-actions" aria-label="Разделы игры">
          ${actions.map(([id, label, glyph]) => `<button type="button" class="title-choice" data-action="${id}" style="--glyph:${glyph}"
            ${id === 'continue' || id === 'home' ? 'hidden' : ''}>
            <i aria-hidden="true"></i><span>${label}</span>${id==='continue'?'<small data-profile></small>':''}
          </button>`).join('')}
        </nav>
        <div class="boot-status" role="status">Загрузка убежища…</div>
        <nav class="title-footer">
          <button data-action="credits">Авторы</button>
          <button data-action="exit"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M7 2H2v12h5M5 8h9m-4-4 4 4-4 4"/></svg>Выход</button>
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
      <div><dt>Станция и убежище</dt><dd>ImageGen и обработка для NEON DIVE</dd></div>
      <div><dt>Музыка и звуки</dt><dd>Оригинальный синтез для NEON DIVE</dd></div>
    </dl>
    <div class="dialog-actions"><button class="btn quiet" data-action="close">Назад</button><small>Версия ${version}</small></div>`;
}

const date = new Intl.DateTimeFormat('ru', { dateStyle: 'short', timeStyle: 'short' });
export function slotsMarkup(entries:SlotEntry[], creating:boolean) {
  const rows = entries.map(({slot,stats,raw})=>{
    const active = stats && currentSlot()===slot;
    const run = stats?.activeRun;
    const location = run ? biomes[run.biome ?? 'metro'].name :
      stats?.story.flags.includes('recovery-pending') ? 'Восстановление' :
      stats?.story.flags.includes('intro') || stats?.runs ? 'Убежище' : 'Вступление';
    const empty = raw === null;
    const disabled = raw === undefined || !creating && !stats;
    const label = stats ? playerLabel(stats,slot) : empty ? 'Свободно' :
      raw === undefined ? 'Хранилище недоступно' : 'Повреждённая запись';
    const detail = stats ? location+' · Ядра '+stats.cores+' · Экспедиции '+stats.runs :
      empty && creating ? 'Начать здесь' : '';
    return `<button class="save-slot${active?' current':''}" data-action="pick-slot" data-slot="${slot}" ${disabled?'disabled':''}>
      <b>0${slot}</b>
      <span><strong>${label}</strong>${active?'<em>Выбран</em>':''}<small>${detail}</small></span>
      <span class="slot-end">${creating && !empty && !disabled ? '<em>Заменить</em>':''}
        ${stats?.savedAt?'<small>'+date.format(stats.savedAt)+'</small>':''}</span>
      ${stats?heroImage(stats.look):''}
    </button>`;
  }).join('');
  return `<h2>${creating?'Новая игра':'Загрузить игру'}</h2>
    <div class="slot-list">${rows}</div>
    <p class="slot-note">${creating?'Выбери слот для своего дайвера. Каждый слот хранит отдельную историю и одну экспедицию.' :
      entries.some(e=>e.stats)?'Автосохранение в убежище и на глубине. После гибели забег заканчивается.':'Сохранений пока нет. Выбери «Новая игра» в меню.'}</p>
    <p role="alert" data-slot-error hidden></p>
    <div class="dialog-actions"><button class="btn quiet" data-action="close">Назад</button></div>`;
}

export function nameMarkup({slot,raw,stats}:SlotEntry) {
  const replacing = raw !== null;
  return `<div class="dialog-kicker">СЛОТ 0${slot} · НОВАЯ ИГРА</div>
    <h2>${replacing?'Заменить сохранение?':'Биометрический профиль'}</h2>
    ${replacing?`<p class="slot-warning">Весь прогресс ${stats?'«'+playerLabel(stats,slot)+'»':'в этом слоте'}${stats?.activeRun?', включая текущую экспедицию,':''} будет удалён. Отменить это действие нельзя.</p>`:''}
    ${editor()}
    <p class="slot-note">В эфире тебя будут звать Риф. Внешность не влияет на характеристики.</p>
    <p role="alert" data-slot-error hidden></p>
    <div class="dialog-actions"><button class="btn quiet" data-action="close">Назад</button>
      <button class="btn ${replacing?'danger':'primary'}" data-action="create-slot">${replacing?'Стереть и начать заново':'Начать игру'}</button></div>`;
}
