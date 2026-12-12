import { actionLabels, defaultLayout, inputActions, keyName, padParts, touchRanges } from '../game/input-settings';
import type { PadPart, TouchOptions } from '../game/input-settings';
import type { Settings } from './storage';

const padLabels: Record<PadPart, string> = { left: 'Движение', right: 'Прицел и огонь', dash: 'Рывок', ability: 'ЭМИ', interact: 'Действие', swap: 'Оружие', reload: 'Перезарядить' };
const symbols: Record<Exclude<PadPart, 'left' | 'right'>, string> = { dash: '↯', ability: '◉', interact: '↵', swap: '⇄', reload: '↻' };
const layoutStyle = (x: number, y: number) => `--px:${x * 100}%;--py:${y * 100}%`;
export const padStyle = (settings: TouchOptions) =>
  `--pad-stick:${settings.stick / 100};--pad-button:${settings.button / 100};--pad-opacity:${settings.opacity / 100}`;

export function livePad(settings: TouchOptions) {
  return `<div class="touch-controls" aria-label="Сенсорное управление" style="${padStyle(settings)}" data-floating="${settings.floating}">
    ${(['left', 'right'] as const).map(id => {
      const {x,y} = settings.layout[id];
      return `<div class="stick-zone" data-zone="${id}" style="${layoutStyle(x,y)}"><div class="floating-capture"></div>
        <div class="stick pad-stick" data-stick="${id}" aria-label="${padLabels[id]}"><i></i></div></div>`;
    }).join('')}
    ${(['dash', 'ability', 'swap', 'interact', 'reload'] as const).map(id => {
      const {x,y} = settings.layout[id];
      return `<button type="button" class="pad-command" data-touch-command="${id}" aria-label="${padLabels[id]}"
        ${id === 'interact' ? 'hidden' : ''} style="${layoutStyle(x,y)}">${symbols[id]}${id === 'reload' ? '<i aria-hidden="true"></i>' : ''}</button>`;
    }).join('')}
  </div>`;
}

export function applyPad(root: HTMLElement, options: TouchOptions) {
  const pad = root.querySelector<HTMLElement>('.touch-controls')!;
  pad.style.cssText = padStyle(options);
  const preset = defaultLayout();
  pad.toggleAttribute('data-preset', padParts.every(id =>
    preset[id].x === options.layout[id].x && preset[id].y === options.layout[id].y));
  // Reserve the gap between the lower action buttons, including mirrored layouts.
  let left = .18, right = .82;
  for (const id of padParts) {
    if (id === 'left' || id === 'right') continue;
    const { x, y } = options.layout[id];
    if (y < .6) continue;
    if (x < .5) left = Math.max(left, x);
    else right = Math.min(right, x);
  }
  const prompt = root.querySelector<HTMLElement>('.interact-prompt')!;
  prompt.style.setProperty('--pad-button', String(options.button / 100));
  prompt.style.setProperty('--gap-start', String(left));
  prompt.style.setProperty('--gap-end', String(1 - right));
  pad.dataset.floating = String(options.floating);
  for (const part of padParts) {
    const point = options.layout[part];
    pad.querySelector<HTMLElement>(`[data-zone="${part}"],[data-touch-command="${part}"]`)!.style.cssText = layoutStyle(point.x, point.y);
  }
  const preview = root.querySelector<HTMLElement>('.pad-preview');
  if (preview) {
    preview.style.cssText = padStyle(options);
    for (const part of padParts) {
      const point = options.layout[part];
      preview.querySelector<HTMLElement>(`[data-edit-pad="${part}"]`)!.style.cssText = layoutStyle(point.x, point.y);
    }
  }
}

export function padEditor(options: TouchOptions) {
  return `<h2>Сенсорное управление</h2>
    <div class="pad-editor"><div class="pad-layout">
    <div class="pad-preview" style="${padStyle(options)}" aria-label="Предпросмотр расположения управления">
      ${padParts.map(part => {
        const {x,y} = options.layout[part];
        const stick = part === 'left' || part === 'right';
        return `<button type="button" data-edit-pad="${part}" class="${stick ? 'pad-stick' : 'pad-command'}"
          style="${layoutStyle(x,y)}" title="${padLabels[part]}" aria-label="${padLabels[part]}">${stick ? '<i></i>' : symbols[part]}</button>`;
      }).join('')}
    </div>
    <p class="panel-note">Перетащи элементы или передвинь их стрелками.</p></div>
    <div class="settings-grid pad-settings">${([
      ['stick', 'Размер стиков'], ['button', 'Размер кнопок'], ['opacity', 'Непрозрачность'],
      ['sensitivity', 'Чувствительность'], ['deadzone', 'Мёртвая зона']
    ] as const).map(([id,label]) => `<label>${label}<output>${options[id]}%</output>
      <input type="range" name="touch-${id}" min="${touchRanges[id][0]}" max="${touchRanges[id][1]}" value="${options[id]}"></label>`).join('')}
      <label>Положение стиков<select name="touch-floating"><option value="false">Фиксированное</option><option value="true" ${options.floating ? 'selected' : ''}>Плавающее</option></select></label>
      <label>Мягкая помощь с прицелом<input name="touch-assist" type="checkbox" ${options.assist ? 'checked' : ''}></label>
    </div></div><div class="dialog-actions"><button class="btn" data-action="pad-reset">Сбросить настройки касаний</button>
    <button class="btn quiet" data-action="close">Назад</button></div>`;
}

export function keysEditor(settings: Settings) {
  return `<h2>Клавиатура и мышь</h2><p class="panel-note" data-binding-message role="status">Выбери действие и нажми новую клавишу. Стрельба · левая кнопка мыши.</p>
    <div class="binding-grid">${inputActions.map(id => `<label>${actionLabels[id]}<button type="button" class="btn"
      data-action="bind/${id}">${settings.keys[id].map(keyName).join(' / ')}</button></label>`).join('')}</div>
    <div class="dialog-actions"><button class="btn" data-action="keys-reset">Стандартная раскладка</button>
    <button class="btn" data-action="guide">Повторить обучение</button><button class="btn quiet" data-action="close">Назад</button></div>`;
}

export function connectPadEditor(container: HTMLElement, options: TouchOptions, update: () => void) {
  const stage = container.querySelector<HTMLElement>('.pad-preview')!;
  for (const element of stage.querySelectorAll<HTMLButtonElement>('[data-edit-pad]')) {
    const part = element.dataset.editPad as PadPart;
    const position = options.layout[part];
    let pointer: number | undefined;
    let offsetX = 0, offsetY = 0;
    element.addEventListener('pointerdown', event => {
      if (pointer !== undefined || event.button !== 0) return;
      const rect = element.getBoundingClientRect();
      pointer = event.pointerId;
      offsetX = event.clientX - rect.left - rect.width / 2;
      offsetY = event.clientY - rect.top - rect.height / 2;
      element.setPointerCapture(pointer);
    });
    element.addEventListener('pointermove', event => {
      if (pointer !== event.pointerId) return;
      const rect = stage.getBoundingClientRect();
      const knob = element.getBoundingClientRect();
      const marginX = Math.min(.49, knob.width / rect.width / 2);
      const marginY = Math.min(.49, knob.height / rect.height / 2);
      position.x = Math.min(1 - marginX, Math.max(marginX, (event.clientX - rect.left - offsetX) / rect.width));
      position.y = Math.min(1 - marginY, Math.max(marginY, (event.clientY - rect.top - offsetY) / rect.height));
      applyPad(container.closest('#ui')!, options);
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      element.addEventListener(name, event => {
        if ((event as PointerEvent).pointerId !== pointer) return;
        pointer = undefined;
        update();
      });
    }
    element.addEventListener('keydown', event => {
      const delta = {ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[event.key];
      if (!delta) return;
      event.preventDefault();
      event.stopPropagation();
      position.x = Math.max(0, Math.min(1, position.x + delta[0]));
      position.y = Math.max(0, Math.min(1, position.y + delta[1]));
      update();
    });
  }
}
