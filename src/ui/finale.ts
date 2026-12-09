import { coreSummary, diverSummary, endings, finalChoices, finalConversation } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import type { StoryLine } from '../game/data/story';

type FinaleOptions = {
  art: string;
  knowsCore: boolean;
  knowsDiver: boolean;
  show: (markup: string) => HTMLElement;
  close: () => void;
  confirm: (id: EndingId) => void;
};

export class FinaleScene {
  private stage: 'dialogue' | 'choices' | 'confirm' = 'dialogue';
  private index = 0;
  private aside?: EndingId;
  private hold?: number;
  private readonly lines: readonly StoryLine[];

  constructor(private readonly options: FinaleOptions) {
    this.lines = [...finalConversation.slice(0, 1),
      ...(options.knowsCore ? [] : [coreSummary]),
      ...(options.knowsDiver ? [] : [diverSummary]),
      ...finalConversation.slice(1)];
    this.dialogue();
  }

  back() {
    window.clearTimeout(this.hold);
    if (this.stage === 'confirm') this.choices();
    else this.options.close();
  }

  private dialogue() {
    this.stage = 'dialogue';
    const modal = this.options.show(`
      <div class="core-dialogue">
        <header><span class="dialog-kicker">−06 · РУЧНОЙ КОНТУР</span><h2>Последняя связь</h2></header>
        <figure class="core-portrait"><img src="${this.options.art}" alt="Контур цифровой личности среди помех"></figure>
        <div class="core-transcript" aria-live="polite"><small></small><p></p></div>
        <div class="dialog-actions core-actions">
          <button type="button" class="btn quiet" data-core-close>Вернуться к шлюзу</button>
          <button type="button" class="btn quiet" data-core-skip>Перейти к выбору</button>
          <button type="button" class="btn primary" data-core-next>Далее</button>
        </div>
      </div>`);
    const words = modal.querySelector<HTMLElement>('.core-transcript p')!;
    const speaker = modal.querySelector<HTMLElement>('.core-transcript small')!;
    const portrait = modal.querySelector<HTMLElement>('.core-portrait')!;
    const next = modal.querySelector<HTMLButtonElement>('[data-core-next]')!;

    const show = () => {
      const [voice, text] = this.lines[this.index];
      const memory = voice === 'Лида' && text.startsWith('Я помню, как держала');
      speaker.textContent = voice;
      words.textContent = text;
      portrait.classList.toggle('is-signal', voice === 'Лида' || voice === 'Отклик');
      next.textContent = this.index + 1 === this.lines.length ? 'Открыть панель' : 'Далее';
      next.disabled = memory;
      next.focus({ preventScroll: true });
      if (memory) {
        this.hold = window.setTimeout(() => {
          next.disabled = false;
          next.focus({ preventScroll: true });
        }, 2600);
      }
    };
    next.addEventListener('click', () => {
      if (next.disabled) return;
      if (++this.index === this.lines.length) this.choices();
      else show();
    });
    modal.querySelector('[data-core-close]')!.addEventListener('click', () => this.back(), { once: true });
    modal.querySelector('[data-core-skip]')!.addEventListener('click', () => this.choices(), { once: true });
    show();
  }

  private choices() {
    window.clearTimeout(this.hold);
    const recap = this.index === this.lines.length ? '' : (!this.options.knowsCore ?
      '<p class="core-context">В ночь Обрыва Резерв отдал питание больниц, вентиляции и шлюзов архиву. Подтверждённая копия считалась спасённым человеком.</p>' : '');
    this.stage = 'choices';
    const modal = this.options.show(`
      <div class="dialog-kicker">−06 · РУЧНОЙ КОНТУР</div>
      <h2>Кому отвечать ядру?</h2>
      ${recap}
      <div class="core-choices">${finalChoices.map(id => {
        const { title, action, benefit, cost } = endings[id];
        return `<article class="core-choice">
          <h3>${title}</h3><p class="core-action">${action}</p>
          <p>${benefit}</p><p class="core-cost">${cost}</p>
          <button type="button" class="btn" data-core-choice="${id}">Выбрать</button>
        </article>`;
      }).join('')}</div>
      <div class="dialog-actions core-actions"><button type="button" class="btn quiet" data-core-close>Вернуться к шлюзу</button>
        <button type="button" class="btn quiet" data-core-read>Перечитать разговор</button></div>`);
    for (const [index, control] of [...modal.querySelectorAll<HTMLButtonElement>('[data-core-choice]')].entries()) {
      control.setAttribute('aria-label', 'Выбрать «' + endings[finalChoices[index]].title + '»');
      control.addEventListener('click', () => this.confirmation(finalChoices[index]), { once: true });
    }
    modal.querySelector('[data-core-close]')!.addEventListener('click', () => this.back(), { once: true });
    modal.querySelector('[data-core-read]')!.addEventListener('click', () => { this.index = 0; this.dialogue(); }, { once: true });
    modal.querySelector<HTMLButtonElement>('[data-core-close]')!.focus({ preventScroll: true });
  }

  private confirmation(id: EndingId) {
    this.stage = 'confirm';
    this.aside = id;
    const { title, action, benefit, cost } = endings[id];
    const modal = this.options.show(`
      <div class="dialog-kicker">РУЧНОЙ КОНТУР · ПОДТВЕРЖДЕНИЕ</div>
      <h2>${title}</h2><p class="core-action">${action}.</p>
      <p>${benefit}</p><p class="core-cost">${cost}</p>
      <details class="core-preview"><summary>Что говорят на линии</summary>
        ${endings[id].response.slice(0, id === 'boundary' ? 1 : -1).map(([voice, text]) =>
          `<p><b>${voice}</b> · ${text}</p>`).join('')}</details>
      <p>После подтверждения ядро исполнит решение. В этой линии экспедиции его нельзя отменить.</p>
      <div class="dialog-actions core-actions">
        <button type="button" class="btn quiet" data-core-cancel>Вернуться к выбору</button>
        <button type="button" class="btn" data-core-confirm disabled>Подтвердить решение</button>
      </div>`);
    const confirm = modal.querySelector<HTMLButtonElement>('[data-core-confirm]')!;
    this.hold = window.setTimeout(() => { confirm.disabled = false; }, 420);
    confirm.addEventListener('click', () => {
      if (this.stage !== 'confirm' || this.aside !== id || confirm.disabled) return;
      this.aside = undefined;
      confirm.disabled = true;
      this.options.confirm(id);
    });
    modal.querySelector('[data-core-cancel]')!.addEventListener('click', () => this.back(), { once: true });
  }
}
