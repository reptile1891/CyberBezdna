import type { Settings } from './storage';

export const preferenceTabs = {
  graphics: 'Графика', sound: 'Звук', input: 'Управление', ui: 'Интерфейс', files: 'Сохранения'
} as const;
export type PreferenceTab = keyof typeof preferenceTabs;

export function preferenceMarkup(s: Settings, tab: PreferenceTab, status: string, slot: number) {
  const tabs = (Object.keys(preferenceTabs) as PreferenceTab[]).map(id => `<button class="btn quiet" type="button"
    data-action="preferences/${id}" aria-pressed="${id === tab}">${preferenceTabs[id]}</button>`).join('');
  const compact = (Object.keys(preferenceTabs) as PreferenceTab[]).map(id =>
    `<option value="${id}" ${tab === id ? 'selected' : ''}>${preferenceTabs[id]}</option>`).join('');
  const check = (name: string, label: string, checked: boolean) => `<label>${label}<input type="checkbox" name="${name}" ${checked ? 'checked' : ''}></label>`;
  const select = (name: string, label: string, value: string, options: [string, string][]) =>
    `<label>${label}<select name="${name}">${options.map(([id,text]) => `<option value="${id}" ${id === value ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`;
  const range = (name: string, label: string, value: number, min: number, max: number) =>
    `<label>${label}<output>${value}%</output><input name="${name}" type="range" min="${min}" max="${max}" value="${value}"></label>`;
  let content = '';
  switch (tab) {
    case 'graphics':
      content = select('quality', 'Качество графики', s.quality, [['full', 'Полное'], ['light', 'Облегчённое']]) +
        select('art', 'Оформление новых этажей', s.art, [['authored', 'Авторское'], ['classic', 'Классическое']]) +
        select('effects', 'Интенсивность эффектов', s.effects, [['reduced', 'Низкая'], ['balanced', 'Обычная'], ['full', 'Высокая']]) +
        check('shake', 'Тряска камеры', s.shake) + check('flashes', 'Декоративные вспышки', s.flashes) +
        check('debug', 'Диагностика', s.debug);
      break;
    case 'sound':
      content = select('output', 'Профиль эффектов', s.output, [
        ['speakers', 'Колонки'], ['headphones', 'Наушники'], ['phone', 'Телефон']
      ]) + range('music', 'Музыка', Math.round(s.music * 100), 0, 100) +
        range('sfx', 'Звуковые эффекты', Math.round(s.sfx * 100), 0, 100) +
        range('ambience', 'Окружение', Math.round(s.ambience * 100), 0, 100);
      break;
    case 'input':
      content = check('vibration', 'Вибрация на сенсорном экране', s.vibration) + `
        <div class="dialog-actions"><button class="btn" data-action="keys">Клавиатура и мышь</button>
        <button class="btn" data-action="pad">Сенсорные стики и кнопки</button>
        <button class="btn" data-action="guide">Повторить обучение</button>
        <button class="btn quiet" data-action="fullscreen">Полноэкранный режим</button></div><p data-display-status role="status"></p>`;
      break;
    case 'ui':
      content = range('uiScale', 'Масштаб интерфейса', s.uiScale, 85, 125) +
        range('textSize', 'Размер текста', s.textSize, 90, 130) +
        check('hints', 'Контекстные подсказки', s.hints) +
        '<p class="panel-note">Настройки действуют сразу. Размеры сенсорных кнопок задаются отдельно.</p>';
      break;
    case 'files':
      content = `<p>Слот 0${slot} · В файл попадут прогресс этого игрока, текущая экспедиция и общие настройки устройства. В игре сохранение автоматическое, в том числе при паузе и выходе в меню.</p>
        <div class="dialog-actions"><button class="btn" data-action="save-export">Экспортировать файл</button>
          <button class="btn" data-action="save-open">Выбрать файл для импорта</button>
          <input type="file" name="save-file" accept=".json,application/json" hidden></div>
        <p data-backup-status role="status">${status}</p>`;
      break;
  }
  return `<header class="settings-head"><h2>Настройки</h2><nav class="preferences-tabs" aria-label="Категории настроек">${tabs}</nav>
    <select name="settings-section" aria-label="Категория настроек">${compact}</select></header>
    <div class="settings-grid">${content}</div><button class="btn quiet" data-action="close">Назад</button>`;
}
