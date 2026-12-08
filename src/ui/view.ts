import { version } from '../../package.json';
import { implants, isUnlockableStarter, starterCosts, weapons } from '../game/catalog';
import type { ImplantId, Starter, WeaponId } from '../game/catalog';
import type { Command } from '../game/controls';
import { loadSettings, loadStats, saveSettings, selectStarter, updateStats } from './storage';
import { drawMap } from './map';
import { text } from './ru';
import type { Metro, Point } from '../game/world';

export interface Hud {
  hp: number; weapon: WeaponId; ammo: number; magazine: number; reload: boolean;
  dash: number; ability: number; credits: number; cores: number; room: string; progress: string;
  objective: string; interaction: string; boss: number; bossAttack: string; debug: string;
}

export type RunOutcome = 'victory' | 'evacuation' | 'death';
export type Panel = 'pause' | 'map' | 'inventory' | 'implants' | 'settings' | 'controls' | 'evacuation' | 'shelter' | 'result';

export interface RunView {
  metro: Metro;
  player: Point;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  implants: ReadonlySet<ImplantId>;
  cyberLoad: number;
  gunIds: WeaponId[];
  equip: (id: WeaponId) => void;
  elapsed: number;
  credits: number;
  cores: number;
  kills: number;
}

const arrow = '<svg width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true"><path d="M1 7h18m-6-5 6 5-6 5" stroke="currentColor" stroke-width="1.5"/></svg>';
const gear = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10 3h4l1 3 3 1 3 2-1 3 1 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 1-3-1-3 3-2 3-1 1-3Z" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.4"/></svg>';
const logo = '<svg viewBox="0 0 36 36" width="36" height="36" fill="none" aria-hidden="true"><path d="M18 1 35 18 18 35 1 18 18 1Z" stroke="currentColor" stroke-opacity=".68"/><path d="M12 24V12l12 12V12m-7 15 3-3" stroke="currentColor" stroke-width="2"/></svg>';
const asset = import.meta.env.BASE_URL + 'art/';
const button = (label: string, id: string, className = '') => '<button class="btn ' + className + '" data-action="' + id + '">' + label + '</button>';
const timeString = (seconds: number) =>
  String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

export class View {
  readonly settings = loadSettings();
  readonly stats = loadStats();
  run?: RunView;
  panel?: Panel;
  private cumulativeSaved = false;
  private lastHUD?: Hud;
  private shownMessage = '';
  private messageTimer?: number;
  private result = false;
  private settingsFromPause = false;
  private modal: HTMLElement;
  private menu: HTMLElement;
  private hud: HTMLElement;
  private mini: HTMLCanvasElement;
  private fields: Record<string, HTMLElement>;
  private launch = (_seed?: number) => {};
  private leave = () => {};
  private safeSeed?: number;

  constructor(private readonly root: HTMLElement) {
    const seed = new URLSearchParams(location.search).get('seed');
    if (seed && /^\d{1,10}$/.test(seed) && Number(seed) <= 0xffffffff) this.safeSeed = Number(seed);
    root.innerHTML = `
      <section class="menu" id="menu">
        <header class="menu-header">
          <div class="brand">${logo}<span>NEON DIVE<small>ТЕРМИНАЛ ДАЙВЕРА</small></span></div>
          <div class="header-right"><span class="online"><i></i> СИСТЕМА В СЕТИ</span><button class="icon-btn" data-action="settings" aria-label="Настройки">${gear}</button></div>
        </header>
        <div class="menu-stage">
          <div class="main-copy">
            <div class="eyebrow"><span></span>${text.location}</div>
            <h1 class="wordmark" aria-label="NEON DIVE"><span>NEON</span><em>DIVE<span class="title-dot">.</span></em></h1>
            <p class="menu-description">Под городом остались работающие машины.<br>И сигнал, который знает, кто ты.</p>
            <div class="menu-actions">
              <button class="btn primary" data-action="start" disabled><span>${text.start}</span>${arrow}</button>
              <div class="menu-secondary">
                ${button('Убежище', 'shelter', 'quiet')}
                <button class="btn quiet" data-action="controls"><span class="keyboard-icon">⌨</span>${text.controls}</button>
              </div>
            </div>
          </div>
          <figure class="key-art">
            <div class="art-image"><img src="${asset}metro.webp" alt="Дайвер на заброшенной подземной платформе" width="1280" height="960"></div>
            <span class="art-corner top-left"></span><span class="art-corner top-right"></span>
            <span class="art-corner bottom-left"></span><span class="art-corner bottom-right"></span>
            <span class="art-live"><i></i> ПРИЁМ СИГНАЛА</span>
            <span class="art-cross">+</span>
            <figcaption><span>ТОЧКА СПУСКА<strong>${text.biome}</strong></span><b>ГЛУБИНА <strong>−01</strong></b></figcaption>
          </figure>
        </div>
        <footer class="menu-footer">
          <div class="stats-strip">
            <span>ЗАБЕГИ <b data-stat="runs">0</b></span><span>ПОБЕДЫ <b data-stat="wins">0</b></span>
            <span>ЭВАКУАЦИИ <b data-stat="evacuations">0</b></span><span>ЯДРА <b data-stat="cores">0</b></span>
          </div>
          <div class="version"><i></i> ВЕРСИЯ ${version}</div>
        </footer>
      </section>
      <section id="hud" class="hud" hidden aria-label="Игровой интерфейс">
        <div class="hud-vitals">
          <div class="hud-kicker"><span class="status-pip"></span> БИОСИГНАЛ <strong data-field="health"></strong></div>
          <div class="meter"><i data-field="healthbar"></i></div>
          <div class="hud-kicker depth">ГЛУБИНА <b>−01</b><span data-field="room"></span></div>
        </div>
        <div class="hud-mission"><span class="hud-kicker">ЗАДАЧА</span><strong data-field="objective"></strong><small data-field="progress"></small></div>
        <div class="hud-nav">
          <div class="nav-buttons"><button data-command="map" aria-label="Карта">⌗</button><button data-command="inventory" aria-label="Инвентарь">▤</button><button data-command="pause" aria-label="Пауза">Ⅱ</button></div>
          <canvas width="112" height="104" aria-label="Мини-карта"></canvas>
          <div class="hud-kicker credits">КРЕДИТЫ <strong data-field="credits"></strong></div>
          <div class="hud-kicker cargo">ЯДРА <strong data-field="cores"></strong></div>
        </div>
        <div data-field="boss" class="boss-hud" hidden><div class="hud-kicker"><span>WARDEN-09</span><b>СМОТРИТЕЛЬ</b></div><div class="meter"><i data-field="bossbar"></i></div><div class="boss-attack" data-field="bossAttack"></div></div>
        <div class="hud-weapon">
          <button data-command="swap" aria-label="Сменить оружие"><span data-field="weapon"></span><strong data-field="ammo"></strong><small data-field="reload"></small></button>
          <div class="hud-skills">
            <span><kbd>ПРОБЕЛ</kbd> РЫВОК<i data-field="dash"></i></span>
            <span><kbd>Q</kbd> ЭМИ<i data-field="ability"></i></span>
          </div>
        </div>
        <div class="interact-prompt" data-field="interaction" hidden></div>
        <div class="notification" data-field="notice" hidden role="status"></div>
        <pre class="debug" data-field="debug" hidden></pre>
        <div class="touch-controls" aria-label="Сенсорное управление">
          <div class="stick" data-stick="left" aria-label="Движение"><i></i></div>
          <div class="stick" data-stick="right" aria-label="Прицел и огонь"><i></i></div>
          <div class="touch-actions">
            <button data-touch-command="dash" aria-label="Рывок">↯</button>
            <button data-touch-command="ability" aria-label="Импульс ЭМИ">◉</button>
            <button data-touch-command="interact" aria-label="Взаимодействие" hidden>↵</button>
          </div>
        </div>
      </section>
      <section class="modal-layer" hidden><div class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title"></div></section>
      <div class="rotate"><span>↻</span><strong>Поверни устройство</strong><small>Экспедиция продолжится в альбомном режиме.</small></div>
    `;
    this.menu = root.querySelector('#menu')!;
    this.hud = root.querySelector('#hud')!;
    this.modal = root.querySelector('.modal')!;
    this.mini = root.querySelector('.hud-nav canvas')!;
    this.fields = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-field]')]
      .map(node => [node.dataset.field!, node]));
    this.fillStats();
  }

  bind(launch: (seed?: number) => void, leave: () => void, command: (command: Command) => void) {
    this.launch = launch;
    this.leave = leave;
    this.root.addEventListener('click', event => {
      const element = (event.target as HTMLElement).closest<HTMLElement>('[data-action], [data-command]');
      if (!element) return;
      if (element.dataset.command) { command(element.dataset.command as Command); return; }
      switch (element.dataset.action) {
        case 'start': {
          const seed = this.safeSeed;
          this.safeSeed = undefined;
          this.launch(seed);
          break;
        }
        case 'restart': this.launch(); break;
        case 'menu': this.leave(); break;
        case 'shelter':
          if (this.run) this.leave();
          this.show('shelter');
          break;
        case 'settings': this.settingsFromPause = this.panel === 'pause'; this.show('settings'); break;
        case 'controls': this.settingsFromPause = this.panel === 'pause'; this.show('controls'); break;
        case 'close': this.close(); break;
        default: {
          const [action, choice] = element.dataset.action?.split('/') ?? [];
          if (action === 'starter' && this.panel === 'shelter' && (choice === 'standard' || isUnlockableStarter(choice))) {
            selectStarter(this.stats, choice);
            this.fillStats();
            this.show('shelter');
          } else if (action === 'equip' && choice && Object.hasOwn(weapons, choice)) {
            this.run?.equip(choice as WeaponId);
            this.hidePanel();
          }
        }
      }
    });
    this.root.addEventListener('input', event => {
      const input = event.target as HTMLInputElement | HTMLSelectElement;
      if (input.name === 'volume') {
        this.settings.volume = Number(input.value) / 100;
        this.modal.querySelector('output')!.textContent = input.value + '%';
      } else if (input.name === 'shake' && input instanceof HTMLInputElement) {
        this.settings.shake = input.checked;
      } else if (input.name === 'quality') {
        this.settings.quality = input.value === 'light' ? 'light' : 'full';
      } else if (input.name === 'debug' && input instanceof HTMLInputElement) {
        this.settings.debug = input.checked;
      } else return;
      saveSettings(this.settings);
    });
  }

  ready() { this.root.querySelector<HTMLButtonElement>('[data-action="start"]')!.disabled = false; }

  private fillStats() {
    for (const key of ['runs', 'wins', 'evacuations', 'cores'] as const) {
      this.menu.querySelector('[data-stat="' + key + '"]')!.textContent = String(this.stats[key]).padStart(2, '0');
    }
  }

  begin(run: RunView) {
    this.run = run;
    this.cumulativeSaved = false;
    this.result = false;
    this.lastHUD = undefined;
    this.settingsFromPause = false;
    this.menu.hidden = true;
    this.hud.hidden = false;
    this.root.parentElement!.classList.add('in-run');
    updateStats(this.stats, latest => latest.runs++);
    this.hidePanel();
    this.clearNotice();
    this.updateMap();
  }

  showMenu() {
    this.record();
    this.hidePanel();
    this.clearNotice();
    this.run = undefined;
    this.result = false;
    this.menu.hidden = false;
    this.hud.hidden = true;
    this.root.parentElement!.classList.remove('in-run');
    this.fillStats();
  }

  private record(outcome?: RunOutcome) {
    if (!this.run || this.cumulativeSaved) return 0;
    this.cumulativeSaved = true;
    const secured = outcome === 'victory' || outcome === 'evacuation' ? this.run.cores : 0;
    const { kills, elapsed } = this.run;
    updateStats(this.stats, latest => {
      latest.cores += secured;
      latest.kills += kills;
      if (outcome === 'victory') {
        latest.wins++;
        if (!latest.best || elapsed < latest.best) latest.best = elapsed;
      }
      if (outcome === 'evacuation') latest.evacuations++;
    });
    return secured;
  }

  confirmEvacuation(evacuate: () => void) {
    if (!this.run || this.panel) return;
    this.open('evacuation', `
      <div class="dialog-kicker">ВХОДНОЙ ШЛЮЗ</div>
      <h2>Завершить экспедицию?</h2>
      <p>Ты вернёшься на поверхность. Ядер к сохранению — <strong>${this.run.cores}</strong>. Оружие и импланты останутся в метро.</p>
      <div class="dialog-actions">
        <button class="btn primary" data-evacuate>Эвакуироваться${arrow}</button>
        ${button('Продолжить забег', 'close', 'quiet')}
      </div>
    `);
    this.modal.querySelector('[data-evacuate]')!.addEventListener('click', evacuate, { once: true });
  }

  resultScreen(outcome: RunOutcome) {
    if (!this.run || this.result) return;
    this.result = true;
    const secured = this.record(outcome);
    const { elapsed, credits, kills, cores, metro } = this.run;
    const messages = {
      victory: ['Выход найден', 'WARDEN-09 отключён. Ты вышел через шлюз Мёртвого метро.'],
      evacuation: ['Эвакуация завершена', 'Ты вернулся на поверхность через входной шлюз.'],
      death: ['Связь оборвалась', 'Твоё снаряжение осталось на глубине.']
    } as const;
    const [title, description] = messages[outcome];
    const died = outcome === 'death';
    this.open('result', `
      <div class="dialog-kicker ${died ? 'danger' : ''}">${died ? 'СИГНАЛ ПОТЕРЯН' : 'СИГНАЛ СТАБИЛЕН'}</div>
      <h2>${title}</h2><p>${description}</p>
      <div class="result-grid">
        <span>ВРЕМЯ<b>${timeString(elapsed)}</b></span><span>ЦЕЛИ<b>${kills}</b></span>
        <span>КРЕДИТЫ<b>${credits}</b></span><span>${died ? 'ЯДЕР ПОТЕРЯНО' : 'ЯДЕР СОХРАНЕНО'}<b>${died ? cores : secured}</b></span>
      </div>
      <p class="seed">SEED ${metro.seed}${outcome === 'victory' ? ' · РЕКОРД ' + timeString(this.stats.best) : ''}</p>
      <div class="dialog-actions">
        ${button(text.restart + arrow, 'restart', 'primary')}${button('Убежище', 'shelter')}${button(text.menu, 'menu', 'quiet')}
      </div>
    `);
  }

  notice(message: string, duration = 2600) {
    if (this.shownMessage === message) return;
    this.clearNotice();
    this.shownMessage = message;
    this.fields.notice.hidden = false;
    this.fields.notice.textContent = message;
    this.messageTimer = window.setTimeout(() => this.clearNotice(), duration);
  }

  private clearNotice() {
    this.shownMessage = '';
    window.clearTimeout(this.messageTimer);
    this.fields.notice.hidden = true;
  }

  updateMap() {
    if (this.run) drawMap(this.mini, this.run.metro, this.run.player);
  }

  update(hud: Hud) {
    const old = this.lastHUD;
    const set = (key: string, value: string) => {
      if (this.fields[key].textContent !== value) this.fields[key].textContent = value;
    };
    if (old?.hp !== hud.hp) {
      set('health', hud.hp + ' / 100');
      this.fields.healthbar.style.width = hud.hp + '%';
      this.fields.healthbar.classList.toggle('low', hud.hp < 32);
    }
    if (old?.weapon !== hud.weapon) set('weapon', weapons[hud.weapon].name);
    if (old?.ammo !== hud.ammo || old.magazine !== hud.magazine) set('ammo', hud.ammo + ' / ' + hud.magazine);
    if (old?.reload !== hud.reload) set('reload', hud.reload ? 'ПЕРЕЗАРЯДКА' : '');
    if (old?.dash !== hud.dash) this.fields.dash.style.width = hud.dash + '%';
    if (old?.ability !== hud.ability) this.fields.ability.style.width = hud.ability + '%';
    if (old?.credits !== hud.credits) set('credits', String(hud.credits).padStart(3, '0'));
    if (old?.cores !== hud.cores) set('cores', String(hud.cores).padStart(2, '0'));
    if (old?.interaction !== hud.interaction) {
      this.fields.interaction.hidden = !hud.interaction;
      set('interaction', hud.interaction ? 'ВЗАИМОДЕЙСТВИЕ  ·  ' + hud.interaction : '');
      this.root.querySelector<HTMLElement>('[data-touch-command="interact"]')!.hidden = !hud.interaction;
    }
    if (old?.boss !== hud.boss) {
      this.fields.boss.hidden = hud.boss < 0;
      this.fields.bossbar.style.width = Math.max(0, hud.boss) + '%';
    }
    this.fields.debug.hidden = !hud.debug;
    set('debug', hud.debug);
    set('bossAttack', hud.bossAttack);
    set('room', hud.room);
    set('progress', hud.progress);
    set('objective', hud.objective);
    this.lastHUD = hud;
  }

  chooseImplant(options: ImplantId[], receive: (id: ImplantId) => void) {
    if (!options.length) return;
    this.open('implants', `
      <div class="dialog-kicker">ТЕХНОЛОГИЯ ОБНАРУЖЕНА</div><h2>Выбери имплант</h2>
      <div class="implant-grid" aria-label="Три доступных импланта">${options.map(id => {
        const item = implants[id];
        return `<button class="implant" data-implant="${id}" style="--implant:${item.color}"><small>${item.family}</small>
          <b>${item.name}</b><span>${item.text}</span><em>+${item.load} к нагрузке</em></button>`;
      }).join('')}</div>
    `);
    for (const button of this.modal.querySelectorAll<HTMLButtonElement>('[data-implant]')) {
      button.addEventListener('click', () => {
        if (this.panel !== 'implants') return;
        this.hidePanel();
        receive(button.dataset.implant as ImplantId);
      });
    }
  }

  private showShelter() {
    const choices: Starter[] = ['standard', ...Object.keys(starterCosts).filter(isUnlockableStarter)];
    this.open('shelter', `
      <div class="shelter-header">
        <h2>Убежище</h2>
        <div class="shelter-balance">ЯДРА ДАННЫХ <strong>${this.stats.cores}</strong></div>
      </div>
      <p>Выбери оружие для следующего спуска. «Осколок» входит в каждый комплект.</p>
      <div class="starter-grid">${choices.map(id => {
        const weapon = id === 'standard' ? undefined : weapons[id];
        const unlocked = id === 'standard' || this.stats.unlockedStarters.includes(id);
        const selected = this.stats.starter === id;
        const price = id === 'standard' ? 0 : starterCosts[id];
        const label = selected ? 'Выбрано' : unlocked ? 'Взять в забег' :
          price === 4 ? 'Открыть за 4 ядра' : 'Открыть за ' + price + ' ядер';
        return `<article class="starter-card ${selected ? 'selected' : ''}">
          <small>${weapon?.type ?? 'Пистолет и запасной ствол'}</small>
          <h3>${weapon?.name ?? 'Стандарт'}</h3>
          <p>${weapon?.description ?? '«Осколок» и один случайный ствол — «Могильщик» или «Нерв».'}</p>
          <button class="btn ${selected ? '' : 'primary'}" data-action="starter/${id}"
            ${selected || (!unlocked && this.stats.cores < price) ? 'disabled' : ''}>${label}</button>
        </article>`;
      }).join('')}</div>
      <div class="dialog-actions shelter-footer">${button(text.back, 'close', 'quiet')}</div>
    `);
  }

  show(panel: Panel) {
    const close = button(text.back, 'close', 'quiet');
    if (panel === 'shelter') {
      this.showShelter();
    } else if (panel === 'pause') {
      this.open(panel, `<div class="dialog-kicker">${text.biome}</div><h2>Пауза</h2><div class="dialog-actions stack">
        ${button(text.resume + arrow, 'close', 'primary')}${button(text.settings, 'settings')}${button(text.controls, 'controls')}${button(text.menu, 'menu', 'quiet')}</div>`);
    } else if (panel === 'settings') {
      const { volume, shake, quality, debug } = this.settings;
      this.open(panel, `<h2>${text.settings}</h2>
        <div class="settings-grid"><label>Громкость<output>${Math.round(volume * 100)}%</output><input name="volume" type="range" min="0" max="100" value="${Math.round(volume * 100)}"></label>
        <label>Тряска камеры<input name="shake" type="checkbox" ${shake ? 'checked' : ''}></label>
        <label>Графика<select name="quality"><option value="full" ${quality === 'full' ? 'selected' : ''}>Полная</option><option value="light" ${quality === 'light' ? 'selected' : ''}>Облегчённая</option></select></label>
        <label>Диагностика<input name="debug" type="checkbox" ${debug ? 'checked' : ''}></label></div>${close}`);
    } else if (panel === 'controls') {
      this.open(panel, `<h2>${text.controls}</h2><div class="controls-grid">${text.actions.map(([key, description]) =>
        `<div><kbd>${key}</kbd><span>${description}</span></div>`).join('')}</div>
        <p>На смартфоне левый стик отвечает за движение, правый — за прицел и огонь. Оружие перезаряжается автоматически.</p>${close}`);
    } else if (panel === 'map' && this.run) {
      this.open(panel, `<div class="dialog-kicker">ГЛУБИНА −01</div><h2>${text.biome}</h2><canvas width="768" height="470" class="full-map" aria-label="Карта открытых секторов"></canvas>
        <div class="map-legend"><span>■ Зачищено</span><span>■ Угроза</span><span>■ Смотритель</span><span>■ Тайник</span><span>◆ Реле</span><span>┄ Новый проход</span><span>□ Эвакуация</span></div>
        <div class="map-footer">${close}<small class="seed">SEED ${this.run.metro.seed}</small></div>`);
      drawMap(this.modal.querySelector('canvas')!, this.run.metro, this.run.player, true);
    } else if (panel === 'inventory' && this.run) {
      this.open(panel, `<div class="dialog-kicker">НАГРУЗКА ${this.run.cyberLoad}</div><h2>Снаряжение</h2>
        <div class="gear-list">${this.run.gunIds.map((id, i) => button(String(i + 1) + ' · ' + weapons[id].name, 'equip/' + id)).join('')}</div>
        <div class="inventory-list">${[...this.run.implants].map(id => `<div><b style="color:${implants[id].color}">${implants[id].name}</b><span>${implants[id].text}</span></div>`).join('') || '<p>Импланты пока не установлены.</p>'}</div>${close}`);
    }
  }

  toggle(command: Command) {
    if (command === 'debug') {
      this.settings.debug = !this.settings.debug;
      saveSettings(this.settings);
      return;
    }
    if (this.panel === 'implants' || this.panel === 'result') return;
    if (command === 'pause') {
      if (this.panel) this.close();
      else this.show('pause');
    }
    if (command === 'map' || command === 'inventory') {
      if (this.panel === command) this.hidePanel();
      else if (!this.panel) this.show(command);
    }
  }

  private close() {
    if (this.settingsFromPause && (this.panel === 'settings' || this.panel === 'controls')) {
      this.settingsFromPause = false;
      this.show('pause');
    } else {
      this.hidePanel();
    }
  }

  private open(panel: Panel, markup: string) {
    this.panel = panel;
    this.run?.setPaused(true);
    this.menu.inert = true;
    this.hud.inert = true;
    this.modal.dataset.panel = panel;
    this.modal.innerHTML = markup;
    this.modal.querySelector('h2')!.id = 'dialog-title';
    this.modal.parentElement!.hidden = false;
    this.root.classList.add('panel-open');
    this.modal.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  }

  private hidePanel() {
    this.panel = undefined;
    this.modal.parentElement!.hidden = true;
    this.root.classList.remove('panel-open');
    this.menu.inert = false;
    this.hud.inert = false;
    this.run?.setPaused(false);
  }
}
