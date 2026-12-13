import { endings, finalChoices, finalConversation, finalFacts } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import { crew, crewForSpeaker } from '../game/data/shelter-story';
import type { CrewId } from '../game/data/shelter-story';
import { heroText, voiceFor } from '../game/identity';
import { heroImage } from './identity';

type FinaleOptions = {
  look: number;
  name: string;
  art: string;
  portraits: Record<CrewId, string>;
  show: (markup: string) => HTMLElement;
  close: () => void;
  confirm: (id: EndingId) => void;
};

export class FinaleScene {
  private stage: 'dialogue' | 'choices' | 'confirm' = 'dialogue';
  private index = 0;
  private aside?: EndingId;
  private hold?: number;

  constructor(private readonly options: FinaleOptions) {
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
        <figure class="core-portrait" hidden><img alt=""><figcaption hidden></figcaption></figure>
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
    const image = portrait.querySelector('img')!;
    const role = portrait.querySelector('figcaption')!;
    const next = modal.querySelector<HTMLButtonElement>('[data-core-next]')!;

    const show = () => {
      const [voice, text] = finalConversation[this.index];
      const memory = voice === 'Лида' && text.startsWith('Я помню, как держала');
      speaker.textContent = voice;
      words.textContent = heroText(text,this.options.look);
      words.dataset.speaker = voiceFor(voice,this.options.look);
      const person = crewForSpeaker(voice);
      const signal = voice === 'Лида' || voice === 'Отклик';
      const reef = voice === 'Риф';
      portrait.hidden = !person && !signal && !reef;
      portrait.querySelector('.reef-image')?.remove();
      image.hidden = reef;
      portrait.classList.toggle('is-signal', signal);
      if (reef) {
        portrait.insertAdjacentHTML('afterbegin',heroImage(this.options.look));
        role.textContent = this.options.name;
      } else if (person) {
        image.src = this.options.portraits[person];
        image.alt = crew[person].name;
        role.textContent = crew[person].role;
      } else if (signal) {
        image.src = this.options.art;
        image.alt = 'Сигнал из ядра Эребуса';
      }
      role.hidden = !person && !reef;
      next.textContent = this.index + 1 === finalConversation.length ? 'Открыть панель' : 'Далее';
      next.disabled = memory;
      modal.scrollTop = 0;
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
      if (++this.index === finalConversation.length) this.choices();
      else show();
    });
    modal.querySelector('[data-core-close]')!.addEventListener('click', () => this.back(), { once: true });
    modal.querySelector('[data-core-skip]')!.addEventListener('click', () => this.choices(), { once: true });
    show();
  }

  private choices() {
    window.clearTimeout(this.hold);
    this.stage = 'choices';
    const modal = this.options.show(`
      <div class="dialog-kicker">−06 · РУЧНОЙ КОНТУР</div>
      <h2>Кому отвечать ядру?</h2>
      <div class="core-context" aria-label="Что стало известно">${finalFacts.map(fact => `<p>${fact}</p>`).join('')}</div>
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
        ${endings[id].response.slice(0, -1).map(([voice, text]) =>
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
