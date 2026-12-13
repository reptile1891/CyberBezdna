import { warrants } from '../game/data/outcasts';
import { cases, objective } from '../game/data/leads';
import { shirts, tapes, tapeName } from '../game/data/room';
import { locals } from '../game/data/interiors';
import { isPlace, places, rescued } from '../game/data/places';
import { lines as metroLines, isLine } from '../game/data/metro-lines';
import { isResident, readyToTalk, residentSpeaker, residents, type ResidentId } from '../game/data/residents';
import { residentCards } from './residents';
import { Workshop } from './workshop';
import type { Trial, Results } from '../game/range';
import type { Arrival, Stop } from '../game/shelter';
import { remembered } from '../game/city';
import { attitude, bond, voices } from '../game/data/contacts';
import { divers, hunters } from '../game/data/outcasts';
import type { Variant } from '../game/variants';
import { notebook, tapeTitle } from '../game/data/home';
import { furnished, keepsakes, type Keepsake } from '../game/data/keepsakes';
import { album, photos, trophyCase } from './album';
import { shelterWall } from './shelter-wall';
import { bossTitles } from '../game/data/airwaves';
import { attackerName, fieldLog, medicDebrief, postmortem } from './field-log';
import type { Telemetry } from '../game/telemetry';
import { lessonLength } from '../game/entry-guide';
import type { LessonAction } from '../game/entry-guide';
import { depthTip, terminalGuide, tips } from '../game/mechanics-guide';
import type { TipId } from '../game/mechanics-guide';
import { fieldBook, implantSynergies, weaponComparison, weaponInfo } from './gear-info';
import { boardOffers, campaign, conditions, contractBonus, contractStatus, contractTitle, depthOf, isCondition } from '../game/expedition';
import type { ExpeditionPlan, ExpeditionProgress } from '../game/expedition';
import { isBiome } from '../game/biomes';
import { hasEnding, hasReturned, recordCareer } from './career';
import { errandStatus, boardMarkup, careerMarkup, replayTalk } from './expedition-board';
import kiraPortrait from '../art/story/portraits/kira.webp';
import { creditsMarkup, titleMenu, nameMarkup, slotsMarkup } from './title-menu';
import { heroText, readLook, voiceFor } from '../game/identity';
import { heroImage, refreshTitle, selectLook } from './identity';
import veraPortrait from '../art/story/portraits/vera.webp';
import markPortrait from '../art/story/portraits/mark.webp';
import { briefing, crew, crewForSpeaker, firstRecovery, isCrewId, recoveryTalk, shelterBriefing, shelterTalk } from '../game/data/shelter-story';
import type { CrewId } from '../game/data/shelter-story';
import { StoryRadio } from './story-radio';
import { showOpening } from './opening';
import { chapterGoals, chapters, isStoryId, storyBeats } from '../game/data/story';
import type { StoryId, StoryLine } from '../game/data/story';
import { debriefFlags, readEntryMarkup } from './story-state';
import type { StoryFlag } from './story-state';
import { endings, finales, isEndingId } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import { FinaleScene } from './finale';
import { showEpilogue, coreArt } from './epilogues';
import { defaultLanguage } from './sign-text';
import { biomes, type BiomeId } from '../game/biomes';
import { stations, tune } from '../game/data/broadcasts';
import type { Mix } from '../game/audio';
import { version } from '../../package.json';
import { consumables, enemies, implants, isUnlockableStarter, starterCosts, supplies, weapons } from '../game/catalog';
import type { EnemyId, ClinicImplantId, ImplantId, Pouch, Starter, SupplyService, WeaponId } from '../game/catalog';
import type { Command } from '../game/controls';
import { BACKUP_LIMIT, HISTORY_LIMIT, loadSettings, loadStats, makeBackup, parseBackup, replaceBackup, saveSettings, selectStarter, storageEvents, storageMessage, updateStats } from './storage';
import { currentSlot, slotNumbers, canLeaveProfile, inspectSlot, selectProfile, playerLabel } from './storage';
import type { Backup, SlotEntry } from './storage';
import { applyPad, connectPadEditor, keysEditor, livePad, padEditor } from './input-panel';
import { preferenceMarkup, preferenceTabs } from './preferences';
import type { PreferenceTab } from './preferences';
import { actionLabels, bounded, defaultKeys, defaultTouch, inputActions, isBindable, keyName, touchRanges } from '../game/input-settings';
import type { InputAction } from '../game/input-settings';
import { drawMap, linkMap, mapExits, type MapRun } from './map';
import { text } from './ru';
import type { DeathSignal, RunCheckpoint, RunOutcome, RunRecord } from '../game/checkpoint';
import { clinicMarkup, merchantMarkup } from './facilities';
import { eventOptions } from './event-options';
import type { ClinicStatus, MerchantStatus } from './facilities';
import type { EventCost, EventDefinition } from '../game/data/events';
import { records } from '../game/data/records';
import { shiftRecords, isShiftKey } from '../game/data/second-shift';
import type { RecordId } from '../game/data/records';
import type { CyberProfile } from '../game/cybernetics';
import { cyberSummary, loadPreview } from './cybernetics';
import { gearIcon, gearStyle } from './gear-art';

export interface Hud {
  hp: number; maxHp: number; pouch: Pouch; weapon: WeaponId; ammo: number; magazine: number; reload: boolean; reloadPhase: number; effects: string;
  dash: number; ability: number; cyber: CyberProfile; armor: number; heat: number; credits: number; cores: number; room: string; progress: string;
  objective: string; interaction: string; interactionDetail: string; interactionReady: boolean; interactionTerminal?: 'service' | 'relay' | 'control'; terminalTimer: string; boss: number; bossPhase: number; bossAttack: string; threat: number; threatLevel: number; debug: string;
}

export interface FieldChoice {
  label: string;
  detail: string;
  disabled?: boolean;
  gun?: WeaponId;
  implant?: ImplantId;
  action: () => void;
}

type LoadStage = 'shelter' | 'expedition';
export type Panel = 'loading' | 'cassette' | 'wardrobe' | 'create-profile' | 'load-profile' | 'name-profile' | 'exit' | 'offline' | 'echo' | 'credits' | 'guidebook' | 'pause' | 'map' | 'inventory' | 'implants' | 'settings' | 'controls' | 'evacuation' | 'loadout' | 'workshop' | 'trial-pause' | 'bunk' | 'album' | 'trophies' | 'keepsakes' | 'commons' | 'history' | 'replace-run' | 'service' | 'merchant' | 'clinic' | 'expedition-event' | 'archive' | 'story' | 'dialogue' | 'finale' | 'endings' | 'new-line' | 'result' | 'expeditions' | 'statistics' | 'keys' | 'pad' | 'backup-confirm' | 'weapon-compare';

export interface RunView extends MapRun {
  readonly trial?: Trial;
  readonly results?: Results;
  readonly textures: Phaser.Textures.TextureManager;
  telemetry: Telemetry;
  supplies: Pouch;
  portrait: (canvas: HTMLCanvasElement) => void;
  lessonAction: (action: LessonAction) => void;
  expeditionId: string;
  expedition: ExpeditionProgress;
  seed: number;
  checkpoint: () => RunCheckpoint | null;
  selectedSlot: number;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  implants: ReadonlySet<ImplantId>;
  cyber: CyberProfile;
  implantPreview: (id?: ImplantId, calibrate?: boolean) => CyberProfile;
  gunIds: WeaponId[];
  gunVariants: (Variant | undefined)[];
  assignment: string;
  equip: (id: WeaponId) => void;
  elapsed: number;
  credits: number;
  cores: number;
  kills: number;
}

interface ServiceStatus { spent: boolean; credits: number; hp: number; maxHp: number; healAmount: number; threat: number }
const threatNames = ['Тихо', 'Поиск', 'Тревога', 'Блокировка'] as const;

const arrow = '<svg width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true"><path d="M1 7h18m-6-5 6 5-6 5" stroke="currentColor" stroke-width="1.5"/></svg>';
const button = (label: string, id: string, className = '') => '<button class="btn ' + className + '" data-action="' + id + '">' + label + '</button>';
const terminalScreen = (tube: 'service' | 'field', channel: string, content: string) => `
  <div class="terminal-screen" data-tube="${tube}">
    <header class="terminal-masthead"><span>${channel}</span><span class="terminal-online">${tube === 'service' ? 'В СЕТИ' : 'АКТИВЕН'}</span></header>
    ${content}
  </div>`;
const timeString = (seconds: number) =>
  String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

const outcomeTitle = {
  victory: 'Победа', evacuation: 'Эвакуация', death: 'Гибель', abandoned: 'Прерван'
} as const;
const portraits: Record<CrewId, string> = { kira: kiraPortrait, vera: veraPortrait, mark: markPortrait };
const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'short', timeStyle: 'short' });

export class View {
  readonly language = defaultLanguage;
  readonly settings = loadSettings();
  readonly stats = loadStats();
  things = furnished(this.stats);
  readonly newThings = new Set<Keepsake>();
  run?: RunView;
  panel?: Panel;
  private lastHUD?: Hud;
  private shownMessage = '';
  private messageTimer?: number;
  private result = false;
  // Only nested menu links go here. Story, trade and campaign confirmations
  // keep their own callbacks and never replay a transaction on Back.
  private trail: { panel: Panel; scroll: number; focus: string; expanded: boolean[] }[] = [];
  private diaryPage = 0;
  private modal: HTMLElement;
  private menu: HTMLElement;
  private hud: HTMLElement;
  private mini: HTMLCanvasElement;
  private fields: Record<string, HTMLElement>;
  private workshop = new Workshop();
  private selectedProfile?:SlotEntry;
  private setExited = (_exited:boolean)=>{};
  private launch = (_seed?: number, _checkpoint?: RunCheckpoint, _plan?: ExpeditionPlan, _trial?: Trial) => {};
  atHome = false;
  readonly shelterHud: HTMLElement;
  readonly passageHud: HTMLElement;
  private enterHome = (_arrival: Arrival) => {};
  private draft: ExpeditionPlan = { ...campaign };
  private pendingLaunch?: ExpeditionPlan;
  private leave = () => {};
  private safeSeed?: number;
  private openingAudio = (_active: boolean, _resume?: boolean) => {};
  private finaleScene?: FinaleScene;
  private requestingGuide = false;
  private replayGuide = false;
  private tipUntil = 0;
  private nextTip = 0;
  private readonly reloadControl: HTMLButtonElement;
  private dismissingGuide = false;
  private dialogueEnd?: (read: boolean) => void;
  private dialogueRequired = false;
  private readonly radio: StoryRadio;
  private scenePrompt?: StoryId;
  private preferenceTab: PreferenceTab = 'graphics';
  private backup?: Backup;
  private backupStatus = '';
  private waitingKey?: InputAction;
  private bindingsChanged = () => {};
  private cancelComparison?: () => void;
  private focusBeforePanel?: HTMLElement;
  private readonly modalPresses = new Map<number, Element>();

  private readonly tuning = stations.map(() => 0);

  constructor(private readonly root: HTMLElement, private readonly onAir: (speaker: string, enemy: boolean) => void) {
    const seed = new URLSearchParams(location.search).get('seed');
    if (seed && /^\d{1,10}$/.test(seed) && Number(seed) <= 0xffffffff) this.safeSeed = Number(seed);
    root.innerHTML = `
      ${titleMenu()}
      <section id="hud" class="hud" hidden aria-label="Игровой интерфейс">
        <div class="hud-vitals">
          <div class="hud-kicker"><span class="status-pip"></span> БИОСИГНАЛ <strong data-field="health"></strong></div>
          <div class="meter"><i data-field="healthbar"></i></div><small class="vital-armor" data-field="armor"></small>
          <div class="hud-kicker depth">ГЛУБИНА <b data-field="depth">−01</b><span data-field="room"></span></div>
          <div class="hud-mission">
            <strong data-field="objective"></strong><small data-field="progress"></small><small class="hud-contract" data-field="contract" hidden></small><small class="hud-status" data-field="effects" hidden></small>
            <div class="security-status" data-field="security" hidden>
              <span>Угроза <b data-field="threat"></b></span>
              <i aria-hidden="true"><em data-field="threatbar"></em></i>
            </div>
          </div>
          <div class="hud-weapon">
            <button data-command="swap" aria-label="Сменить оружие"><span class="hud-loadout"><span class="gear-art" data-field="weapon-art" aria-hidden="true"></span><span data-field="weapon"></span></span><span class="hud-ammunition"><strong data-field="ammo"></strong><small data-field="reload"></small></span></button>
            <div class="hud-skills">
              <span><kbd data-key="dash"></kbd> Рывок <b data-field="dash-state"></b><i data-field="dash"></i></span>
              <span><kbd data-key="ability"></kbd> ЭМИ <b data-field="ability-state"></b><i data-field="ability"></i></span>
            </div>
            <div class="hud-pouch" data-field="pouch" hidden>
              <button type="button" data-command="medkit" title="${consumables.medkit.description}" aria-label="Использовать аптечку">
                <kbd data-key="medkit"></kbd><span aria-hidden="true">✚</span><b data-field="medkit">0</b>
              </button>
              <button type="button" data-command="jammer" title="${consumables.jammer.description}" aria-label="Использовать глушилку">
                <kbd data-key="jammer"></kbd><span aria-hidden="true">⌁</span><b data-field="jammer">0</b>
              </button>
            </div>
          </div>
        </div>
        <div class="hud-nav">
          <div class="nav-buttons"><button data-command="map" aria-label="Карта">⌗</button><button data-command="inventory" aria-label="Инвентарь">▤</button><button data-command="pause" aria-label="Пауза">Ⅱ</button></div>
          <button type="button" class="range-stop" data-command="pause">Тир · Пауза</button>
          <canvas width="112" height="104" aria-label="Мини-карта"></canvas>
          <div class="hud-kicker credits">КРЕДИТЫ <strong data-field="credits"></strong></div>
          <div class="hud-kicker cargo">ЯДРА <strong data-field="cores"></strong></div>
          <div class="hud-cyber" data-field="cyber">
            <div>НАГРУЗКА <b data-field="load-value"></b></div>
            <span data-field="load-band"></span><span class="heat" data-field="heat" hidden></span>
          </div>
        </div>
        <div class="interact-prompt" data-field="interaction-block" hidden><kbd data-key="interact"></kbd><span data-field="interaction"></span><small data-field="interaction-detail" hidden></small></div>
        <div class="notification" data-field="notice" hidden role="status"></div>
        <div class="story-hud">
          <div data-field="boss" class="boss-hud" hidden><div class="hud-kicker"><span data-field="boss-name">WARDEN-09</span><b data-field="boss-title">СМОТРИТЕЛЬ</b></div><div class="meter"><i data-field="bossbar"></i></div><div class="boss-attack" data-field="bossAttack"></div></div>
          <div class="terminal-timer" data-field="terminal-timer" hidden></div>
          <aside class="story-radio radio-card" data-field="radio" hidden aria-label="Радиопереговоры" aria-live="polite" aria-atomic="true"></aside>
          <aside class="mechanic-tip" data-field="mechanic-tip" role="status" hidden></aside>
          <aside class="story-guide" data-field="guide" hidden aria-label="Обучение">
            <span data-field="guide-text" role="status"></span><button class="btn quiet" data-action="guide-done" hidden>Готово</button>${button('Пропустить', 'guide-skip', 'quiet')}
          </aside>
          <button type="button" class="btn quiet story-recap" data-field="scene-offer" data-action="story-recap" hidden>Открыть запись</button>
        </div>
        <pre class="debug" data-field="debug" hidden></pre>
        <section class="home-ui" aria-label="Убежище"></section>
        <section class="home-ui passage" aria-label="За шлюзом"></section>
        ${livePad(this.settings.touch)}
      </section>
      <section class="modal-layer" hidden><div class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title"></div></section>
      <p class="storage-banner" data-storage-banner role="status" hidden></p>
    `;
    this.menu = root.querySelector('#menu')!;
    this.hud = root.querySelector('#hud')!;
    this.shelterHud = this.hud.querySelector('.home-ui')!;
    this.passageHud = this.hud.querySelector('.passage')!;
    this.modal = root.querySelector('.modal')!;
    const activationTarget = (target: EventTarget | null) => target instanceof Element
      ? target.closest('button, a, summary') ?? target.closest('label') ?? target.closest('select') ?? target : undefined;
    root.addEventListener('pointerdown', event => {
      this.modalPresses.delete(event.pointerId);
      const target = activationTarget(event.target);
      if (target && this.modal.contains(target)) this.modalPresses.set(event.pointerId, target);
    }, true);
    root.addEventListener('pointercancel', event => this.modalPresses.delete(event.pointerId), true);
    this.modal.addEventListener('click', event => {
      // Touch release can open a panel before Chromium dispatches that contact's click.
      // Only a gesture started on this panel's current controls may activate them.
      const pointer = event instanceof PointerEvent ? event : undefined;
      if (!event.detail && !pointer?.pointerType) return; // Keyboard and assistive activation.
      const target = activationTarget(event.target);
      const started = pointer && pointer.pointerId > 0 ? this.modalPresses.get(pointer.pointerId) :
        [...this.modalPresses.values()].find(element => element === target);
      if (started && started === target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    this.reloadControl = root.querySelector('[data-touch-command="reload"]')!;
    this.mini = root.querySelector('.hud-nav canvas')!;
    this.fields = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-field]')]
      .map(node => [node.dataset.field!, node]));
    this.radio = new StoryRadio(this.fields.radio, portraits, () => this.run?.textures, onAir, () => this.stats.look);
    const warning = root.querySelector<HTMLElement>('[data-storage-banner]')!;
    const showStorageIssue = () => {
      const message = storageMessage();
      warning.textContent = message;
      warning.hidden = !message;
    };
    storageEvents.addEventListener('change', showStorageIssue);
    showStorageIssue();
    this.syncContinue();
    this.applyPreferences();
  }

  bind(launch: (seed?: number, checkpoint?: RunCheckpoint, plan?: ExpeditionPlan, trial?: Trial) => void, leave: () => void, command: (command: Command) => void,
    setMix: (settings: Mix) => void, openingAudio: (active: boolean, resume?: boolean) => void,
    bindingsChanged: () => void, fullscreen: () => Promise<boolean>, enterHome: (arrival:Arrival)=>void, setExited:(exited:boolean)=>void) {
    this.setExited = setExited;
    this.enterHome = enterHome;
    this.bindingsChanged = bindingsChanged;
    window.addEventListener('keydown', event => {
      this.captureBinding(event);
      if (event.defaultPrevented || !this.panel || event.target instanceof Element && event.target.closest('.story-opening')) return;
      if (!this.result && event.code === 'Escape') {
        event.preventDefault();
        if (event.repeat) return;
        const skip = this.modal.querySelector<HTMLButtonElement>('.depth-transfer button');
        if (skip) { skip.click(); return; }
        this.close();
      }
    }, true);
    this.root.addEventListener('change', event => {
      const field = event.target as HTMLInputElement;
      if (this.panel==='workshop' && field.dataset.bench) {
        this.workshop.change(field.dataset.bench,field.value);
        this.show('workshop');
        this.modal.querySelector<HTMLElement>('[data-bench="'+field.dataset.bench+'"]')?.focus({preventScroll:true});
      }
      if (field.name === 'save-file' && field.files?.[0]) void this.readBackup(field.files[0]);
    });
    this.launch = (...args) => {
      if (!this.waitFor('expedition', () => launch(...args))) launch(...args);
    };
    this.leave = leave;
    this.openingAudio = openingAudio;
    this.root.addEventListener('click', event => {
      const element = (event.target as HTMLElement).closest<HTMLElement>('[data-action], [data-command]');
      if (!element) return;
      if (element.dataset.command) { command(element.dataset.command as Command); return; }
      switch (element.dataset.action) {
        case 'reload-game':
          if (canLeaveProfile(this.stats)) window.location.reload();
          else this.modal.querySelector('p')!.textContent = 'Прогресс пока не записан. Сохрани копию в настройках перед обновлением.';
          break;
        case 'start': this.show('create-profile'); break;
        case 'load': this.show('load-profile'); break;
        case 'home':
          this.refreshProfile();
          this.resumeProfile(true);
          break;
        case 'pick-slot': {
          const slot = slotNumbers.find(n => String(n) === element.dataset.slot);
          if (!slot || this.menu.hidden) break;
          const entry = inspectSlot(slot);
          if (this.panel === 'create-profile') {
            this.selectedProfile = entry;
            this.open('name-profile',nameMarkup(entry));
          } else if (this.panel === 'load-profile') this.chooseProfile(entry);
          break;
        }
        case 'pick-look':
          if (this.panel === 'name-profile') selectLook(this.modal,readLook(Number(element.dataset.look)));
          break;
        case 'create-slot':
          if (this.panel === 'name-profile' && this.selectedProfile) {
            this.chooseProfile(this.selectedProfile,this.modal.querySelector<HTMLInputElement>('[name=player-name]')!.value);
          }
          break;
        case 'exit':
          this.open('exit',`<h2>Выйти из игры?</h2>
            <p>Если браузер не разрешит закрыть вкладку, игра отключит звук и выйдет из полноэкранного режима.</p>
            <p data-slot-error hidden role="alert"></p>
            <div class="dialog-actions">${button('Остаться','close','quiet')}${button('Выйти','exit-confirm','primary')}</div>`);
          break;
        case 'exit-confirm':
          if (this.panel !== 'exit') break;
          if (!canLeaveProfile(this.stats)) {
            this.slotError('Прогресс пока не записан. Сохрани копию в настройках перед выходом.');
            break;
          }
          this.open('offline',`<h2>Связь завершена</h2><p>Теперь можно закрыть вкладку.</p>
            <div class="dialog-actions">${button('Вернуться в меню','close','primary')}</div>`);
          this.setExited(true);
          break;
        case 'keepsakes':
          if (this.atHome) {
            if (this.panel === 'bunk') this.remember('keepsakes');
            this.inspectHome();
          }
          break;
        case 'workshop':
          if (this.atHome || this.run?.trial) this.navigate('workshop');
          break;
        case 'trial-clear':
          if (this.panel==='workshop') {
            this.workshop.change('clear','');
            this.show('workshop');
          }
          break;
        case 'trial-start':
          if (this.panel==='workshop' || this.panel==='trial-pause') {
            const trial=this.panel==='trial-pause' ? this.run?.trial : this.workshop.draft;
            if (trial) this.launch(undefined,undefined,undefined,structuredClone(trial));
          }
          break;
        case 'trial-leave':
          if (this.run?.trial) this.goHome('bench');
          break;
        case 'loadout': this.navigate('loadout'); break;
        case 'credits': this.show('credits'); break;
        case 'opening': this.playOpening(false); break;
        case 'endings':
          this.refreshProfile();
          this.navigate('endings');
          break;
        case 'confirm-line':
          if (this.panel === 'new-line' && !this.stats.activeRun) this.playOpening(true);
          break;
        case 'expeditions':
          if (this.run) this.goHome('return');
          this.refreshProfile();
          this.navigate('expeditions');
          break;
        case 'dispatch':
          if (this.panel !== 'expeditions') break;
          this.refreshProfile();
          if (this.draft.mode === 'dive' && !hasEnding(this.stats) || this.draft.condition && !hasReturned(this.stats)) {
            this.show('expeditions');
            break;
          }
          if (this.draft.contract && !this.offers().some(offer =>
            offer.id === this.draft.contract?.id && offer.biome === this.draft.contract.biome &&
            offer.variant === this.draft.contract.variant)) {
            this.draft.contract = undefined;
            this.show('expeditions');
            break;
          }
          this.pendingLaunch = { ...this.draft };
          if (this.stats.activeRun) this.show('replace-run');
          else this.startNew();
          break;
        case 'statistics':
          this.refreshProfile();
          this.navigate('statistics');
          break;
        case 'guide':
          if (!this.menu.hidden && !this.hasProfile()) { this.hidePanel(); this.show('create-profile'); break; }
          if (!this.menu.hidden && this.stats.story.flags.includes('recovery-pending')) {
            this.hidePanel(); this.resumeProfile(); break;
          }
          this.replayGuide = this.requestingGuide = true;
          this.dismissingGuide = false;
          this.hidePanel();
          if (this.run) this.notice('Повторное обучение запустится во входном секторе.');
          else if (this.stats.activeRun) this.launch(undefined, this.stats.activeRun);
          else this.startNew();
          break;
        case 'guidebook': this.navigate('guidebook'); break;
        case 'guide-done': this.run?.lessonAction('goal'); break;
        case 'guide-skip':
          this.requestingGuide = false;
          this.dismissingGuide = true;
          this.saveLessonProgress(-1);
          this.guide('');
          break;
        case 'replace':
          if (this.panel === 'replace-run') this.startNew();
          break;
        case 'continue':
          this.refreshProfile();
          this.resumeProfile();
          break;
        case 'archive':
          this.refreshProfile();
          this.navigate('archive');
          break;
        case 'briefing':
          if (this.atHome) this.briefing();
          break;
        case 'story-recap':
          if (!this.panel && this.scenePrompt) this.storyScene(this.scenePrompt, () => this.hidePanel());
          break;
        case 'story':
          this.refreshProfile();
          this.navigate('story');
          break;
        case 'history':
          this.refreshProfile();
          this.navigate('history');
          break;
        case 'menu': this.leave(); break;
        case 'shelter':
          this.goHome(this.stats.history[0]?.outcome === 'death' ? 'recovery' : 'return');
          break;
        case 'settings': case 'controls': case 'keys': case 'pad':
        case 'inventory': case 'map':
          this.navigate(element.dataset.action);
          break;
        case 'keys-reset':
          this.settings.keys = defaultKeys();
          this.keysChanged();
          this.show('keys');
          this.bindingMessage('Стандартная раскладка восстановлена.');
          break;
        case 'pad-reset':
          this.settings.touch = defaultTouch();
          this.storePreferences();
          this.show('pad');
          break;
        case 'fullscreen':
          void fullscreen().then(done => {
            const status = this.modal.querySelector('[data-display-status]');
            if (status) status.textContent = done ? '' : 'Браузер не открыл полноэкранный режим.';
          });
          break;
        case 'save-export': this.exportBackup(); break;
        case 'save-open': this.modal.querySelector<HTMLInputElement>('[name="save-file"]')?.click(); break;
        case 'save-import':
          if (this.panel === 'backup-confirm' && this.backup) {
            const backup = this.backup;
            this.backup = undefined;
            this.saveActive();
            if (replaceBackup(backup, this.stats, this.settings)) {
              this.run = undefined;
              this.leave();
              this.resetProfileUI();
              this.bindingsChanged();
              this.applyPreferences();
              setMix(this.settings);
              this.syncContinue();
              this.backupStatus = 'Прогресс восстановлен из файла.';
            } else this.backupStatus = 'Браузер не сохранил файл. Проверь доступное место.';
            this.show('settings');
          }
          break;
        case 'close': this.close(); break;
        default: {
          const [action, choice, chapter] = element.dataset.action?.split('/') ?? [];
          if (action==='shirt' && this.panel==='wardrobe' && shirts[Number(choice)]) {
            updateStats(this.stats,s=>s.room.shirt=Number(choice));
            this.hidePanel();
          } else if (action==='lead' && this.atHome && this.panel==='commons' && cases[Number(choice)]) {
            const id=Number(choice);
            updateStats(this.stats,s=>{
              const book=s.leads;
              if (s.activeRun || !s.history.length || book.endings[id]!==-1) return;
              if (chapter===undefined) book.active=id;
              else if (cases[id].choices[Number(chapter)] && book.stages[id]===cases[id].steps.length) {
                book.endings[id]=Number(chapter);
                if (book.active===id) delete book.active;
                s.cores+=2;
              }
            });
            this.commons();
            const file=this.modal.querySelector<HTMLDetailsElement>('[data-case="'+id+'"]')!;
            file.open=true;
            file.scrollIntoView({block:'nearest'});
          } else if (action==='tune' && this.panel==='cassette' && stations[Number(choice)]) {
            const channel = Number(choice);
            const line = tune(channel, this.tuning[channel]++, this.stats.city);
            const card = this.modal.querySelector<HTMLElement>('[data-receiver]')!;
            for (const station of this.modal.querySelectorAll('.stations button')) {
              station.setAttribute('aria-current', String(station === element));
            }
            card.hidden = false;
            this.radio.display(card, line);
            this.onAir(line[0], false);
            card.scrollIntoView({ block: 'nearest' });
          } else if (action==='tape' && this.panel==='cassette') {
            const tape=tapes(this.stats.career.deepest).find(t=>t===choice);
            if(tape) updateStats(this.stats,s=>s.room.tape=tape);
            this.hidePanel();
          } else if (this.atHome && this.panel==='commons' && isResident(choice) && (action==='invite' || action==='resident')) {
            if (action==='invite') {
              updateStats(this.stats,latest=>{
                const row=latest.residents[choice];
                if(row?.place==='station') row.place='home';
              });
              this.commons(choice);
            } else this.residentTalk(choice,chapter===undefined ? undefined : Number(chapter));
          } else if (action==='trial-toggle' && this.panel==='workshop') {
            this.workshop.change('toggle',choice);
            this.show('workshop');
          } else if ((action==='photo' || action==='pin-photo') && this.panel==='album') {
            if (action==='pin-photo' && photos(this.stats).some(p=>p.id===choice))
              updateStats(this.stats,s=>s.pinnedPhoto=choice);
            this.roomPanel('album',choice);
          } else if (action==='replay-job' && this.panel==='album' && isLine(choice) && this.stats.errands[choice]==='read') {
            this.personalStory(choice,true);
          } else if (action === 'thing' && this.panel==='keepsakes') {
            this.inspectHome(this.things.find(id=>id===choice));
          } else if (action === 'page' && this.panel === 'bunk') {
            this.bunk(Number(choice));
          } else if (action === 'preferences' && Object.hasOwn(preferenceTabs, choice)) {
            this.preferenceTab = choice as PreferenceTab;
            this.scrollArea.scrollTop = 0;
            this.show('settings');
            this.modal.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
          } else if (action === 'bind' && this.panel === 'keys' && inputActions.includes(choice as InputAction)) {
            this.waitingKey = choice as InputAction;
            this.bindingMessage(actionLabels[this.waitingKey] + ' · нажми клавишу. Esc отменяет выбор.');
          } else if (action === 'contract' && this.panel === 'expeditions') {
            this.draft.contract = choice === 'none' ? undefined : this.offers()[Number(choice)];
            this.show('expeditions');
            this.modal.querySelector<HTMLElement>('[data-action="contract/'+choice+'"]')?.focus({preventScroll:true});
          } else if (action === 'epilogue' && isEndingId(choice) && this.stats.endings.includes(choice)) {
            const panel = this.panel;
            this.playFinale(choice, () => {
              if (panel === 'history' || panel === 'endings') this.show(panel);
            });
          } else if (action === 'starter' && this.panel === 'loadout' && (choice === 'standard' || isUnlockableStarter(choice))) {
            selectStarter(this.stats, choice);
            this.syncContinue();
            this.show('loadout');
          } else if (action === 'equip' && choice && Object.hasOwn(weapons, choice)) {
            this.run?.equip(choice as WeaponId);
            this.close();
          }
        }
      }
    });
    this.root.addEventListener('input', event => {
      const input = event.target as HTMLInputElement | HTMLSelectElement;
      const name = input.name;
      if (name === 'settings-section' && this.panel === 'settings' && Object.hasOwn(preferenceTabs, input.value)) {
        this.preferenceTab = input.value as PreferenceTab;
        this.scrollArea.scrollTop = 0;
        this.show('settings');
        this.modal.querySelector<HTMLElement>('[name="settings-section"]')?.focus({ preventScroll: true });
        return;
      }
      if (name === 'expedition-route' && this.panel === 'expeditions') {
        if (input.value === 'campaign' || input.value === 'extended') this.draft = { ...campaign, extended: input.value === 'extended' || undefined, condition: this.draft.condition };
        else if (isBiome(input.value) && hasEnding(this.stats)) this.draft = { mode: 'dive', biome: input.value, condition: this.draft.condition };
        this.show('expeditions');
        this.modal.querySelector<HTMLSelectElement>('[name="expedition-route"]')?.focus({ preventScroll: true });
        return;
      }
      if (name==='metro-line' && this.panel==='expeditions' && this.draft.mode==='campaign') {
        this.draft.line=isLine(input.value) ? input.value : undefined;
        this.show('expeditions');
        this.modal.querySelector<HTMLSelectElement>('[name="metro-line"]')?.focus({preventScroll:true});
        return;
      }
      if (name === 'expedition-condition' && this.panel === 'expeditions') {
        this.draft.condition = isCondition(input.value) && hasReturned(this.stats) ? input.value : undefined;
        this.show('expeditions');
        this.modal.querySelector<HTMLSelectElement>('[name="expedition-condition"]')?.focus({ preventScroll: true });
        return;
      }
      if (name === 'output') {
        this.settings.output = input.value === 'headphones' || input.value === 'phone' ? input.value : 'speakers';
        setMix(this.settings);
      } else if (name === 'music' || name === 'sfx' || name === 'ambience') {
        this.settings[name] = Number(input.value) / 100;
        input.parentElement!.querySelector('output')!.textContent = input.value + '%';
        setMix(this.settings);
      } else if ((name === 'shake' || name === 'flashes' || name === 'vibration' || name === 'hints' || name === 'debug') && input instanceof HTMLInputElement) {
        this.settings[name] = input.checked;
      } else if (name === 'uiScale' || name === 'textSize') {
        this.settings[name] = bounded(Number(input.value), name === 'uiScale' ? 85 : 90, name === 'uiScale' ? 125 : 130, 100);
        input.parentElement!.querySelector('output')!.textContent = input.value + '%';
        this.storePreferences();
        return;
      } else if (name === 'touch-assist' && input instanceof HTMLInputElement) {
        this.settings.touch.assist = input.checked;
      } else if (name === 'touch-floating') {
        this.settings.touch.floating = input.value === 'true';
        this.storePreferences();
        return;
      } else if (name.startsWith('touch-') && Object.hasOwn(touchRanges, name.slice(6))) {
        const part = name.slice(6) as keyof typeof touchRanges;
        const [min, max] = touchRanges[part];
        this.settings.touch[part] = bounded(Number(input.value), min, max, this.settings.touch[part]);
        input.parentElement!.querySelector('output')!.textContent = input.value + '%';
        this.storePreferences();
        return;
      } else if (input.name === 'effects') {
        this.settings.effects = input.value === 'full' || input.value === 'reduced' ? input.value : 'balanced';
      } else if (input.name === 'art') {
        this.settings.art = input.value === 'classic' ? 'classic' : 'authored';
      } else if (input.name === 'quality') {
        this.settings.quality = input.value === 'light' ? 'light' : 'full';
      } else return;
      this.applyTitleEffects();
      saveSettings(this.settings);
    });
  }

  private applyTitleEffects() {
    const { effects, flashes, quality } = this.settings;
    this.menu.classList.toggle('title-still', effects === 'reduced' || quality === 'light');
    this.menu.classList.toggle('title-no-flashes', !flashes);
  }

  private applyPreferences() {
    this.applyTitleEffects();
    this.root.style.setProperty('--ui-scale', String(this.settings.uiScale / 100));
    this.root.style.setProperty('--text-scale', String(this.settings.textSize / 100));
    for (const element of this.root.querySelectorAll<HTMLElement>('[data-key]')) {
      element.textContent = keyName(this.settings.keys[element.dataset.key as InputAction][0]);
    }
    applyPad(this.root, this.settings.touch);
  }

  private storePreferences() {
    this.applyPreferences();
    saveSettings(this.settings);
  }

  private keysChanged() {
    this.bindingsChanged();
    this.storePreferences();
  }

  private bindingMessage(message: string) {
    const node = this.modal.querySelector('[data-binding-message]');
    if (node) node.textContent = message;
  }

  private captureBinding(event: KeyboardEvent) {
    const action = this.waitingKey;
    if (this.panel !== 'keys' || !action) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (event.code === 'Escape') {
      this.waitingKey = undefined;
      this.bindingMessage('Переназначение отменено.');
      return;
    }
    if (!isBindable(event.code)) {
      this.bindingMessage('Выбери другую клавишу.');
      return;
    }
    const conflict = inputActions.find(id => id !== action && this.settings.keys[id].includes(event.code));
    if (conflict) {
      this.bindingMessage(keyName(event.code) + ' уже используется · ' + actionLabels[conflict] + '.');
      return;
    }
    this.settings.keys = { ...this.settings.keys, [action]: [event.code] };
    this.keysChanged();
    this.show('keys');
    this.modal.querySelector<HTMLElement>('[data-action="bind/' + action + '"]')?.focus({ preventScroll: true });
    this.bindingMessage(actionLabels[action] + ' · ' + keyName(event.code));
  }

  private reportBackup(message: string) {
    this.backupStatus = message;
    const field = this.modal.querySelector('[data-backup-status]');
    if (field) field.textContent = message;
  }

  private exportBackup() {
    this.saveActive();
    this.refreshProfile();
    const backup = makeBackup(this.stats, this.settings);
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'neon-dive-slot-' + currentSlot() + '-' + new Date(backup.savedAt).toISOString().slice(0, 10) + '.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.reportBackup('Резервная копия подготовлена.');
  }

  private async readBackup(file: File) {
    if (file.size > BACKUP_LIMIT) {
      this.reportBackup('Файл больше 4 МБ.');
      return;
    }
    const source = this.modal.querySelector('[name="save-file"]');
    let parsed: Backup | null = null;
    try { parsed = parseBackup(await file.text()); } catch { /* the browser could not read the file */ }
    if (this.panel !== 'settings' || source !== this.modal.querySelector('[name="save-file"]')) return;
    if (!parsed) {
      this.reportBackup('Файл не распознан или содержит повреждённое сохранение.');
      (source as HTMLInputElement).value = '';
      return;
    }
    this.backup = parsed;
    this.show('backup-confirm');
  }

  private loadingStage?: LoadStage = 'shelter';
  private loadPercent = 0;
  private failed = false;
  private pendingScene?: { stage: LoadStage; start: () => void };
  private slowTimer?: number;

  loading(value: number) {
    this.loadPercent = Math.min(99, Math.floor(value * 100));
    clearTimeout(this.slowTimer);
    this.renderLoading();
    if (this.loadingStage && !this.failed) {
      this.slowTimer = window.setTimeout(() => this.renderLoading(true), 30000);
    }
  }

  loadFailed() {
    this.failed = true;
    clearTimeout(this.slowTimer);
    this.renderLoading();
  }

  private renderLoading(slow = false) {
    const status = this.menu.querySelector<HTMLElement>('.boot-status')!;
    status.hidden = !this.loadingStage;
    const target = this.loadingStage === 'shelter' ? 'убежища' : 'экспедиции';
    const text = this.failed ? 'Ошибка загрузки ' + target : 'Загрузка ' + target + ' · ' + this.loadPercent + '%';
    status.textContent = text;
    if (this.panel !== 'loading') return;
    this.modal.querySelector('progress')!.value = this.loadPercent;
    this.modal.querySelector('h2')!.textContent = text;
    this.modal.querySelector('p')!.textContent = this.failed ? 'Не все файлы скачались. Обнови страницу, чтобы повторить.' :
      slow ? 'Скачивание затянулось. Можно подождать или обновить страницу.' : 'Игра продолжится автоматически.';
    this.modal.querySelector<HTMLElement>('[data-action="reload-game"]')!.hidden = !(slow || this.failed);
  }

  private waitFor(stage: LoadStage, start: () => void) {
    if (!this.loadingStage || (stage === 'shelter' && this.loadingStage === 'expedition')) return false;
    this.pendingScene = {stage, start};
    this.open('loading', `<h2></h2><progress max="100" aria-label="Загрузка"></progress><p role="status"></p>
      <div class="dialog-actions">${button('Назад','close','quiet')}${button('Обновить страницу','reload-game','primary')}</div>`);
    this.loading(this.loadPercent);
    return true;
  }

  ready(stage: LoadStage) {
    this.loadingStage = stage === 'shelter' ? 'expedition' : undefined;
    this.loading(0);
    const pending = this.pendingScene;
    if (pending?.stage === stage && this.panel === 'loading') {
      this.hidePanel();
      pending.start();
    }
  }

  private hasProfile() {
    return !!(this.stats.profileId || this.stats.runs || this.stats.activeRun || this.stats.story.flags.includes('intro'));
  }

  private resumeProfile(home = false) {
    if (this.stats.story.flags.includes('recovery-pending')) this.showRecovery(() => this.goHome('recovery'));
    else if (!home && this.stats.activeRun) this.launch(undefined, this.stats.activeRun);
    else if (!this.stats.story.flags.includes('intro') && !this.stats.runs) this.playOpening(true,true);
    else this.goHome();
  }

  private slotError(message:string) {
    const field = this.modal.querySelector<HTMLElement>('[data-slot-error]')!;
    field.textContent = message;
    field.hidden = false;
  }

  private resetProfileUI() {
    this.pendingLaunch = undefined;
    this.draft = {...campaign};
    this.things = furnished(this.stats);
    this.newThings.clear();
    this.workshop = new Workshop();
    this.diaryPage = 0;
    this.requestingGuide = this.replayGuide = this.dismissingGuide = false;
    this.backupStatus = '';
    this.syncContinue();
  }

  private chooseProfile(entry:SlotEntry,name?:string) {
    const selected = this.modal.querySelector<HTMLElement>('[data-look][aria-pressed=true]');
    const error = selectProfile(this.stats,entry,name,readLook(Number(selected?.dataset.look)));
    if (error) { this.slotError(error); return; }
    this.hidePanel();
    this.resetProfileUI();
    this.resumeProfile();
  }

  private startNew() {
    if (this.pendingLaunch?.mode === 'dive') { this.launchPlan(); return; }
    if (this.stats.nextLine && !this.stats.activeRun) { this.show('new-line'); return; }
    if (!this.stats.story.flags.includes('intro')) this.playOpening(true);
    else this.launchPlan();
  }

  private goHome(arrival: Arrival = 'start') {
    if (this.atHome) return;
    if (this.waitFor('shelter', () => this.goHome(arrival))) return;
    if (this.run) this.leave();
    this.refreshProfile();
    this.pendingLaunch = undefined;
    this.draft = { ...campaign };
    this.hidePanel();
    this.clearNotice();
    this.clearTip();
    this.menu.hidden = true;
    this.hud.hidden = false;
    this.atHome = true;
    const items=furnished(this.stats);
    for(const id of this.newThings) if(!items.includes(id)) this.newThings.delete(id);
    for(const id of items) if(!this.things.includes(id)) this.newThings.add(id);
    this.things=items;
    this.root.parentElement!.classList.add('in-shelter');
    this.enterHome(arrival);
  }

  leaveRoom?:()=>void;

  roomPanel(kind:'album'|'trophies'|'diary'|'things'|'lamp'|'cassette'|'wardrobe',photo?:string) {
    if (!this.atHome) return;
    if (kind==='lamp') updateStats(this.stats,s=>s.room.night=!s.room.night);
    else if (kind==='wardrobe' || kind==='cassette') {
      const radio=kind==='cassette', {room,career}=this.stats;
      const options=radio ? tapes(career.deepest).map(id=>
        `<button class="btn" data-action="tape/${id}" aria-pressed="${room.tape===id}">
          <span class="reel">${id==='off'?'■':'◉◉'}</span>${tapeName(id)}</button>`) :
        shirts.map((shirt,i)=>`<button class="btn" data-action="shirt/${i}" aria-pressed="${room.shirt===i}">
          <i class="shirt" style="background:${shirt.ink}"></i>${shirt.name}</button>`);
      this.open(kind,`<div class="dialog-kicker">КОМНАТА РИФА</div>
        <h2>${radio?'Кассеты и эфир':'Сундук с одеждой'}</h2>
        ${radio ? `<div class="room-choices stations">${stations.map((name,i) => button(name,'tune/'+i,'quiet')).join('')}</div>
          <div class="radio-card" data-receiver hidden aria-live="polite"></div>
          <p>Нажми ещё раз для следующей передачи. Эфир не прерывает кассету.</p>` : ''}
        <p>${radio ? 'Кассеты с посещённых глубин. «Шум станции» выключает музыку.' :
          'Выбери футболку для комнаты. Перед выходом Риф наденет костюм дайвера.'}</p>
        <div class="room-choices">${options.join('')}</div>
        <div class="dialog-actions">${button('Закрыть','close','quiet')}</div>`);
    }
    else if (kind==='diary') this.bunk(0);
    else if (kind==='things') this.inspectHome();
    else this.open(kind==='album' ? 'album':'trophies',
      (kind==='album' ? album(this.stats,photo) : trophyCase(this.stats))+
      '<div class="dialog-actions">'+button('Закрыть','close','primary')+'</div>',false);
  }

  homeCommand(action: Command) {
    if (action === 'pause') {
      if (this.panel) this.close();
      else if(this.leaveRoom) this.leaveRoom();
      else this.leave();
    } else if (!this.leaveRoom && !this.panel && (action === 'inventory' || action === 'map')) {
      this.visit(action === 'inventory' ? 'gear' : 'lift');
    }
  }

  private briefing() {
    const fromTable = this.panel === 'commons';
    this.converse('Перед спуском', shelterBriefing, read => {
      if (read) { this.storyFlag('briefing'); this.storyFlag('campaign-briefing'); }
      if (fromTable) this.commons();
      else this.hidePanel();
    },{portrait:'kira'});
  }

  visit(place: Stop) {
    if (!this.atHome || this.panel) return;
    this.refreshProfile();
    if (isCrewId(place)) {
      if (place==='kira' && !this.stats.story.flags.includes('campaign-briefing')) { this.briefing(); return; }
      if (this.stats.errands[place]==='waiting') {
        this.personalStory(place);
        return;
      }
      const lines = shelterTalk(place,this.stats.story.discovered,this.stats.history[0]?.outcome);
      this.converse(crew[place].name,[...lines,[crew[place].name,replayTalk(place,this.stats)]],
        ()=>this.hidePanel(),{portrait:place});
    } else if (place==='bunk') this.bunk(0);
    else this.show(place==='gear' ? 'loadout' : place==='table' ? 'commons' : place==='lift' ? 'expeditions' : 'archive');
  }

  private personalStory(id:CrewId,replay=false) {
    const job=metroLines[id];
    this.converse(job.title,job.talk,read=>{
      if(read && !replay) updateStats(this.stats,s=>s.errands[id]='read');
      if(replay) this.roomPanel('album',id);
      else this.hidePanel();
    },{portrait:id});
  }

  private launchPlan() {
    const seed = this.safeSeed;
    const plan = this.pendingLaunch;
    this.safeSeed = undefined;
    this.pendingLaunch = undefined;
    this.draft.contract = undefined;
    this.launch(seed, undefined, plan);
  }

  private offers() {
    return boardOffers(this.stats.career.boardSeed, this.stats.runs, this.draft, this.stats.career.deepest);
  }

  private contractProgress(run: RunView) {
    return contractStatus(run.expedition, run.metro.biome, run.cores, run.credits, run.gunIds);
  }


  private playOpening(startCampaign: boolean, toHome=false) {
    this.openingAudio(true);
    showOpening(this.root, this.settings, this.stats.look, startCampaign, seen => {
      this.openingAudio(false, toHome || !(seen && startCampaign));
      if (!seen || !startCampaign) return;
      this.storyFlag('intro');
      this.discoverStory('signal');
      if (toHome) this.goHome();
      else if (startCampaign) this.launchPlan();
    });
  }

  campaignBriefing() {
    if (this.panel || this.stats.story.flags.includes('campaign-briefing')) return;
    this.converse('Проверка связи перед спуском', briefing, () => {
      this.storyFlag('campaign-briefing');
      this.storyFlag('briefing');
      this.hidePanel();
    }, { portrait: 'kira', required: true });
  }

  private showRecovery(exit: () => void) {
    const first = !this.stats.story.flags.includes('recovery-explained');
    const knowsPast = this.stats.story.read.includes('data.victory') || hasEnding(this.stats);
    this.converse(first ? 'Пробуждение в убежище' : 'После восстановления',
      first ? firstRecovery : recoveryTalk(this.stats.runs, knowsPast), () => {
        if (first) updateStats(this.stats, latest => {
          latest.story.flags = latest.story.flags.filter(flag => flag !== 'recovery-pending');
          if (!latest.story.flags.includes('recovery-explained')) latest.story.flags.push('recovery-explained');
        });
        exit();
      }, { portrait: 'vera', required: first });
  }

  prepareGuide() {
    if (this.stats.story.flags.includes('intro') && !this.stats.story.flags.includes('tutorial') &&
        this.stats.lessonProgress >= 0 && this.stats.lessonProgress < lessonLength) this.requestingGuide = true;
  }

  takeGuide() {
    if (!this.requestingGuide) return;
    this.requestingGuide = this.dismissingGuide = false;
    const replay = this.replayGuide;
    this.replayGuide = false;
    return { replay, step: replay ? 0 : Math.max(0, this.stats.lessonProgress) };
  }

  get guideSkipped() { return this.dismissingGuide; }

  saveLessonProgress(step: number) {
    if (this.stats.lessonProgress === step) return;
    updateStats(this.stats, latest => { latest.lessonProgress = step; });
  }

  guide(instruction: string, goal = false) {
    this.fields.guide.hidden = !instruction;
    if (instruction !== this.fields['guide-text'].textContent) this.fields['guide-text'].textContent = instruction;
    this.fields.guide.querySelector<HTMLButtonElement>('[data-action="guide-done"]')!.hidden = !goal;
  }

  private rememberTips(ids: TipId[]) {
    updateStats(this.stats, latest => {
      latest.tipsSeen = [...new Set([...latest.tipsSeen, ...ids])];
    });
  }

  private tipsMarkup(...ids: TipId[]) {
    const unseen = this.settings.hints ? ids.filter(id => !this.stats.tipsSeen.includes(id)) : [];
    if (!unseen.length) return '';
    this.rememberTips(unseen);
    return '<aside class="mechanic-notes">' + unseen.map(id => '<p>' + tips[id][1] + '</p>').join('') + '</aside>';
  }

  contextTip(ids: TipId[]) {
    const now = performance.now();
    if (this.tipUntil && this.tipUntil <= now) this.clearTip();
    if (now < this.nextTip || this.panel || this.radio.busy || !this.fields.notice.hidden) return;
    const id = ids.find(candidate => !this.stats.tipsSeen.includes(candidate));
    if (!id) return;
    const [, text, speaker] = tips[id];
    if (speaker) this.transmit([speaker, text]);
    else {
      this.fields['mechanic-tip'].textContent = text;
      this.fields['mechanic-tip'].hidden = false;
      this.tipUntil = now + 7400;
    }
    this.nextTip = now + 14000;
    this.rememberTips([id]);
  }

  clearTip() {
    this.fields['mechanic-tip'].hidden = true;
    this.tipUntil = 0;
  }

  private refreshProfile() {
    Object.assign(this.stats, loadStats(this.stats));
    this.syncContinue();
  }

  private syncContinue() {
    refreshTitle(this.menu, this.stats);
    const slot = currentSlot();
    this.menu.querySelector<HTMLElement>('[data-profile]')!.textContent = '0'+slot+' · '+playerLabel(this.stats,slot);
    this.menu.querySelector<HTMLButtonElement>('[data-action="continue"]')!.hidden = !this.hasProfile();
    this.menu.querySelector<HTMLButtonElement>('[data-action="home"]')!.hidden = !this.stats.activeRun;
  }

  begin(run: RunView, resumed: boolean) {
    this.run = run;
    const biome = biomes[run.metro.biome];
    this.fields.depth.textContent = biome.depth;
    this.fields['boss-name'].textContent = enemies[biome.boss].name;
    this.fields['boss-title'].textContent = biome.boss === 'warden' ? 'СМОТРИТЕЛЬ' : '';
    this.result = false;
    this.guide('');
    this.clearTip();
    this.nextTip = 0;
    this.radio.clear();
    this.offerRecap();
    this.lastHUD = undefined;
    this.menu.hidden = true;
    this.hud.hidden = false;
    this.root.parentElement!.classList.add('in-run');
    if (run.trial) this.root.parentElement!.classList.add('in-range');
    if (!resumed && !run.trial) {
      const current = run.checkpoint();
      updateStats(this.stats, latest => {
        if (latest.activeRun) {
          const { id, seed, elapsed, kills } = latest.activeRun;
          latest.kills += kills;
          const previous = latest.activeRun;
          const plan = previous.expedition?.plan;
          recordCareer(latest, previous.biome ?? 'metro', previous.expedition, previous.cores, elapsed, 'abandoned', false, false, false, false);
          const abandoned: RunRecord = { id, seed, elapsed, kills, biome: latest.activeRun.biome, secured: 0, outcome: 'abandoned', finishedAt: Date.now(), mode: plan?.mode, condition: plan?.condition,
            contract: plan?.contract && { offer: plan.contract, done: false } };
          latest.history = [abandoned, ...latest.history].slice(0, HISTORY_LIMIT);
        }
        latest.runs++;
        if (run.expedition.plan.mode === 'campaign') latest.nextLine = false;
        latest.career.deepest = Math.max(latest.career.deepest, depthOf(run.metro.biome));
        latest.activeRun = current;
      });
    }
    this.hidePanel();
    this.clearNotice();
    if (!run.trial) this.updateMap();
  }

  saveActive(record?: RecordId) {
    const current = this.run?.checkpoint();
    if (!current) return;
    updateStats(this.stats, latest => {
      if (latest.activeRun?.id !== current.id) return;
      const active = latest.activeRun;
      if (biomes[active.biome ?? 'metro'].depth > biomes[current.biome ?? 'metro'].depth || active.elapsed > current.elapsed) return;
      latest.activeRun = current;
      latest.career.deepest = Math.max(latest.career.deepest, depthOf(current.biome ?? 'metro'));
      for (const id of current.expedition?.signals ?? []) if (!latest.records.includes(id)) latest.records.push(id);
      if (record && !latest.records.includes(record)) latest.records.push(record);
      // The guide leaves immediately. Commit both sides of the rescue in this checkpoint.
      const place=current.outing?.landmark;
      if(place?.done && current.expedition?.plan.mode==='campaign' && current.telemetry?.city?.places) {
        // Even if the next dispatch replaces this run, a rescued resident cannot
        // still be trapped downstairs. Keep unrelated run rewards provisional.
        latest.city??=structuredClone(remembered(latest.history));
        latest.city.places={...current.telemetry.city.places};
        const id=rescued(place.id);
        if(id && latest.city.places[place.id]===0) latest.residents[id] ??= {place:'home',read:0,nextAt:0};
      }
      const rescue=current.outing?.rescue;
      if(rescue?.destination && current.expedition?.plan.mode==='campaign') {
        latest.residents[rescue.id] ??= {place:rescue.destination,read:0,nextAt:0};
      }
    });
  }

  discoverStory(id: StoryId) {
    if (this.stats.story.discovered.includes(id)) return false;
    let first = false;
    updateStats(this.stats, latest => {
      if (latest.story.discovered.includes(id)) return;
      latest.story.discovered.push(id);
      first = true;
    });
    return first;
  }

  readEcho(signal: DeathSignal, first: boolean, salvage:{cores:number;credits:number}) {
    const gun = weapons[signal.gun];
    this.open('echo', `<div class="dialog-kicker">БИОСИГНАЛ · ПРЕДЫДУЩИЙ СПУСК</div>
      <h2>Здесь остался Риф</h2>
      <div class="last-signal"><strong>Конец записи · ${timeString(signal.elapsed)}</strong>
        <div>${attackerName(signal.from)} · −${Math.ceil(signal.loss)} HP · Пульс потерян</div>
        <div class="gear-label">${gearIcon(signal.gun, true)} ${gun.name} · повреждено</div>
        <small>В прошлом спуске потеряно ядер · ${signal.cores}</small></div>
      <p>${first ? salvage.cores || salvage.credits ?
        'Из целого кармана забрано в этот спуск · '+[salvage.cores ? '1 ядро' : '',salvage.credits ? salvage.credits+' кр.' : ''].filter(Boolean).join(' · ') :
        'Память уцелела. Оба кармана пусты.' : 'Запись уже считана. Больше здесь ничего не осталось.'}</p>
      <p>На внутренней стороне перчатки три стежка синей ниткой. Я сам её зашивал. Помню, как у Марка сломалась иголка.</p>
      <div class="dialog-actions">${button('Отключить запись', 'close', 'primary')}</div>`);
    if (first) this.radio.afterSilence(['Вера', this.stats.story.read.includes('data.victory')
      ? 'Риф, я знала про тот первый спуск. И всё равно не подготовилась к тому, что ты увидишь себя. Отойди, пожалуйста.'
      : 'Это запись с прошлого спуска, Риф. Отойди от него, пожалуйста. Я побуду с тобой на линии.']);
  }

  transmit(line: StoryLine, priority: 'normal' | 'urgent' = 'normal') {
    this.clearTip();
    if (priority === 'urgent') this.radio.urgent(line);
    else this.radio.push(line);
  }

  relayStory(id: StoryId) { this.transmit(storyBeats[id].radio); }
  lidaCall() {
    this.transmit(['Лида', 'Риф? Как же тихо стало. Я слышу, как ты дышишь. Подойди к пульту, я здесь.']);
  }

  bossCall(biome: BiomeId) {
    this.clearTip();
    this.radio.boss(storyBeats[`${biome}.contact`].radio, bossTitles[biome]);
  }

  broadcast(line: StoryLine, enemy?: EnemyId) {
    if (this.panel || !this.fields.guide.hidden || !this.fields['mechanic-tip'].hidden || !this.fields.boss.hidden) return false;
    return this.radio.broadcast(line, enemy);
  }

  crewCall(name: string, text: string) {
    if (this.panel || !this.fields.notice.hidden || !this.fields.guide.hidden || !this.fields['mechanic-tip'].hidden || this.radio.busy) return false;
    this.transmit([name, text]);
    return true;
  }
  tickRadio(dt: number) { this.radio.tick(dt, !this.fields.guide.hidden); }

  private freshScene(id: StoryId) {
    const { discovered, read, scenes } = this.stats.story;
    return !!storyBeats[id].scene && discovered.includes(id) && !read.includes(id) && !scenes.includes(id);
  }

  offerRecap(id?: StoryId) {
    const offered = id && this.freshScene(id) ? id : undefined;
    if (this.scenePrompt === offered) return;
    this.scenePrompt = offered;
    this.fields['scene-offer'].hidden = !offered;
  }

  private storyScene(id: StoryId, exit: () => void, required = false) {
    const { title, radio, scene } = storyBeats[id];
    const biome = this.run?.metro.biome;
    const debrief = biome && id === `${biome}.victory` ? debriefFlags[biome] : undefined;
    this.converse(title, scene ?? [radio], read => {
      updateStats(this.stats, latest => {
        if (!latest.story.scenes.includes(id)) latest.story.scenes.push(id);
        if (read && !latest.story.read.includes(id)) latest.story.read.push(id);
        if (read && debrief && !latest.story.flags.includes(debrief)) latest.story.flags.push(debrief);
      });
      this.offerRecap();
      exit();
    }, { required });
  }

  placeTalk(title:string,lines:StoryLine[]) {
    if(!this.panel && this.run) this.converse(title,lines,()=>this.hidePanel(),{location:true});
  }

  private converse(title: string, lines: readonly StoryLine[], exit: (read: boolean) => void,
    { portrait, required = false, location }: { portrait?: CrewId | ResidentId; required?: boolean; location?:boolean } = {}) {
    this.dialogueRequired = required;
    this.dialogueEnd = read => {
      this.dialogueEnd = undefined;
      this.dialogueRequired = false;
      exit(read);
    };
    this.open('dialogue', `<div class="dialog-kicker">${location ? 'ЗА ШЛЮЗОМ' : portrait ? 'УБЕЖИЩЕ' : 'ЗАПИСЬ КАНАЛА'}</div><h2>${title}</h2>
      <div class="story-conversation">
        <figure class="story-portrait" hidden><img alt=""><figcaption></figcaption></figure>
        <div class="story-turn" aria-live="polite"><small></small><p></p></div>
      </div>
      <div class="dialog-actions"><button type="button" class="btn primary" data-line-next>Далее</button>
        ${required ? '' : button('Пропустить', 'close', 'quiet')}</div>`);
    const face = this.modal.querySelector<HTMLElement>('.story-portrait')!;
    const image = face.querySelector('img')!;
    const label = face.querySelector('figcaption')!;
    const speaker = this.modal.querySelector<HTMLElement>('.story-turn small')!;
    const words = this.modal.querySelector<HTMLElement>('.story-turn p')!;
    const next = this.modal.querySelector<HTMLButtonElement>('[data-line-next]')!;
    let index = 0;
    const show = () => {
      const [voice, text] = lines[index];
      const shown = crewForSpeaker(voice);
      const reef = voice === 'Риф';
      const faceData=reef ? {portrait:'',role:this.stats.playerName || 'Дайвер'} :
        shown ? {portrait:portraits[shown],role:crew[shown].role} : residentSpeaker(voice) || locals.find(actor=>actor.name===voice);
      face.hidden=!faceData;
      if(faceData && image.alt!==voice) {
        face.querySelector('.reef-image')?.remove();
        image.hidden = reef;
        image.alt=voice;
        if (reef) face.insertAdjacentHTML('afterbegin',heroImage(this.stats.look));
        else image.src=faceData.portrait;
        label.textContent=faceData.role;
      }
      speaker.textContent = voice;
      words.dataset.speaker = voiceFor(voice,this.stats.look);
      words.textContent = heroText(text,this.stats.look);
      next.textContent = index + 1 === lines.length ? 'Готово' : 'Далее';
      this.modal.scrollTop = 0;
    };
    next.addEventListener('click', () => {
      if (++index >= lines.length) this.dialogueEnd?.(true);
      else show();
    });
    show();
  }

  markStoryRead(id: StoryId) {
    if (this.stats.story.read.includes(id)) return;
    updateStats(this.stats, latest => {
      if (latest.story.discovered.includes(id) && !latest.story.read.includes(id)) latest.story.read.push(id);
    });
  }

  storyFlag(flag: StoryFlag) {
    if (this.stats.story.flags.includes(flag)) return;
    updateStats(this.stats, latest => {
      if (!latest.story.flags.includes(flag)) latest.story.flags.push(flag);
    });
  }

  showMenu() {
    this.atHome = false;
    this.root.parentElement!.classList.remove('in-shelter');
    this.saveActive();
    this.hidePanel();
    this.clearNotice();
    this.radio.clear();
    this.offerRecap();
    this.run = undefined;
    this.result = false;
    this.menu.hidden = false;
    this.hud.hidden = true;
    this.root.parentElement!.classList.remove('in-run','in-range');
    this.syncContinue();
  }

  openFinale(confirm: (id: EndingId) => void) {
    if (!this.run || this.panel || this.result) return;
    this.radio.clear();
    this.offerRecap();
    this.clearNotice();
    this.openingAudio(true);
    this.finaleScene = new FinaleScene({
      art: coreArt,
      look: this.stats.look,
      name: this.stats.playerName || 'Дайвер',
      portraits,
      show: markup => { this.open('finale', markup, false); return this.modal; },
      close: () => {
        this.finaleScene = undefined;
        this.openingAudio(false);
        this.hidePanel();
      },
      confirm: id => {
        this.finaleScene = undefined;
        this.openingAudio(false, false);
        confirm(id);
      }
    });
  }

  private playFinale(id: EndingId, close: () => void) {
    this.openingAudio(true);
    showEpilogue(this.root, this.settings, this.stats.look, id, () => {
      this.openingAudio(false);
      close();
    });
  }

  private returnReward(run: RunView, outcome: RunOutcome) {
    const { plan, bosses, relays } = run.expedition;
    const returned = outcome === 'victory' || outcome === 'evacuation';
    const complete = returned && relays === 2 && bosses.includes(run.metro.biome);
    const status = this.contractProgress(run);
    const contracted = !!status?.ready && returned && (plan.mode === 'campaign' || complete);
    const modified = complete && !!plan.condition;
    const contract = contracted && status ? contractBonus(status.offer) : 0;
    const condition = modified && plan.condition ? conditions[plan.condition].bonus : 0;
    const secured = returned ? run.cores + contract + condition : 0;
    return { complete, status, contracted, modified, contract, condition, secured };
  }

  private evacuationReward(run: RunView) {
    const { contract, condition, secured } = this.returnReward(run, 'evacuation');
    return errandStatus(this.stats,run.expedition,run.metro.biome)+`<ul class="dispatch-receipt" aria-label="Ядра к сохранению">
      <li><strong>Найдено ядер</strong><span>${run.cores}</span></li>
      <li><strong>Премия за контракт</strong><span>+${contract}</span></li>
      ${run.expedition.plan.condition ? `<li><strong>Премия за особое условие</strong><span>+${condition}</span></li>` : ''}
      <li><strong>Итого ядер к сохранению</strong><span>${secured}</span></li>
    </ul>`;
  }

  private record(outcome: RunOutcome, finale?: EndingId) {
    const run = this.run;
    if (!run) return;
    const { value, saved } = updateStats(this.stats, latest => {
      if (latest.activeRun?.id !== run.expeditionId ||
          (latest.activeRun.biome ?? 'metro') !== run.metro.biome || latest.activeRun.elapsed > run.elapsed) return;
      latest.career.testedImplants = [...new Set([...latest.career.testedImplants, ...run.implants])];
      const { plan } = run.expedition;
      const { complete, status, contracted, modified, contract, condition, secured } = this.returnReward(run, outcome);
      const delivery=plan.line && run.expedition.parcel && (outcome==='victory' || outcome==='evacuation') &&
        !latest.errands[plan.line] ? plan.line : undefined;
      if(delivery) latest.errands[delivery]='waiting';
      latest.cores += secured;
      latest.kills += run.kills;
      const records: string[] = [];
      if (run.kills > latest.career.bestKills) {
        records.push('целей за выход ' + run.kills);
        latest.career.bestKills = run.kills;
      }
      if (run.cores > latest.career.bestHaul) {
        records.push('ядер найдено ' + run.cores);
        latest.career.bestHaul = run.cores;
      }
      if (outcome === 'victory') {
        latest.wins++;
        if (!latest.best || run.elapsed < latest.best) latest.best = run.elapsed;
      }
      if (outcome === 'evacuation') latest.evacuations++;
      if (outcome === 'death' && !latest.story.flags.includes('recovery-explained') &&
          !latest.story.flags.includes('recovery-pending')) latest.story.flags.push('recovery-pending');
      if (finale) {
        if (!latest.endings.includes(finale)) latest.endings.push(finale);
        latest.nextLine = true;
      }
      const clue=run.telemetry.evidence;
      // Kira already received this transmission, even if the carrier died.
      if (plan.mode==='campaign' && clue && latest.leads.active===clue.id &&
          latest.leads.stages[clue.id]===clue.stage) latest.leads.stages[clue.id]++;
      const fatal = run.telemetry.incoming.at(-1);
      const record: RunRecord = {
        city: plan.mode === 'campaign' ? run.telemetry.city : undefined,
        signal: outcome === 'death' && fatal && plan.mode === 'campaign'
          ? { credits:run.credits, gun: run.gunIds[run.selectedSlot], from: fatal.from, loss: fatal.loss, elapsed: run.elapsed, cores: run.cores } : undefined,
        id: run.expeditionId, seed: run.seed, biome: run.metro.biome, elapsed: run.elapsed, kills: run.kills, secured,
        outcome, finishedAt: Date.now(), finale, mode: plan.mode, condition: plan.condition,
        contract: status && { offer: status.offer, done: contracted }
      };
      recordCareer(latest, run.metro.biome, run.expedition, run.cores, run.elapsed, outcome, complete, contracted, modified, !!finale);
      if(record.mode==='campaign') latest.city=finale ? undefined : record.city;
      latest.history = [record, ...latest.history].slice(0, HISTORY_LIMIT);
      latest.activeRun = null;
      return { secured, contract, condition, records, delivery };
    });
    return value && { saved, ...value };
  }

  chooseDescent(next: string, evacuate: () => void, descend: () => void, exchange?: StoryId) {
    if (!this.run || this.panel) return;
    const biome = this.run.metro.biome;
    const report: StoryId = `${biome}.victory`;
    if (storyBeats[report].scene && !this.stats.story.flags.includes(debriefFlags[biome])) {
      this.radio.clear();
      this.storyScene(report, () => {
        this.hidePanel();
        this.chooseDescent(next, evacuate, descend, exchange);
      }, true);
      return;
    }
    const line = exchange && storyBeats[exchange].radio;
    this.open('evacuation', `<div class="dialog-kicker">ШЛЮЗ ОТКРЫТ</div><h2>Маршрут экспедиции</h2>${this.tipsMarkup('evac')}
      ${line ? `<aside class="radio-card"></aside>` : ''}
      <p>Эвакуация вернёт тебя живым в убежище вместе с ядрами. Если спустишься в «${next}», сохранишь и всё снаряжение этой экспедиции.</p>
      ${this.evacuationReward(this.run)}
      <div class="dialog-actions"><button class="btn primary" data-descend>Спуститься глубже</button>
      <button class="btn" data-evacuate>Эвакуироваться</button>
      ${storyBeats[report].scene ? '<button class="btn quiet" type="button" data-read-report>Перечитать разговор</button>' : ''}${button('Остаться', 'close', 'quiet')}</div>`);
    if (line) this.radio.display(this.modal.querySelector<HTMLElement>('.radio-card')!, line);
    this.modal.querySelector('[data-read-report]')?.addEventListener('click', () => {
      this.storyScene(report, () => { this.hidePanel(); this.chooseDescent(next, evacuate, descend, exchange); });
    }, { once: true });
    const choose = (action: () => void) => {
      for (const button of this.modal.querySelectorAll('button')) button.disabled = true;
      action();
    };
    this.modal.querySelector('[data-descend]')!.addEventListener('click', () => choose(() => {
      const target = biomes[biome].next;
      if (!target || this.settings.quality === 'light' || this.settings.effects === 'reduced' ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches) return descend();
      this.transfer(biome, target, descend);
    }), { once: true });
    this.modal.querySelector('[data-evacuate]')!.addEventListener('click', () => choose(evacuate), { once: true });
  }

  encounter(title: string, context: string, story: string, choices: FieldChoice[], speaker?: string, place?: {art:string;access:string}) {
    const run = this.run;
    if (!run || this.panel) return;
    this.open('expedition-event', `
      <div class="dialog-kicker">${context}</div><h2>${title}</h2>
      ${place ? `<div class="side-room"><img src="${place.art}" alt=""><div><p>${place.access}</p><p>${story}</p></div></div>` :
        speaker ? '<aside class="radio-card"></aside>' : `<p class="event-prompt">${story}</p>`}
      <div class="event-options">${choices.map(({ label, detail, gun, implant, disabled }, i) => `
        <button type="button" class="btn event-choice" data-field="${i}" ${disabled ? 'disabled' : ''}>
          <strong class="event-action">${gun ? gearIcon(gun, true) : implant ? gearIcon(`implant-${implant}`, true) : ''} ${label}</strong>
          <span>${detail}</span>
          ${implant && !disabled ? loadPreview(run.cyber, run.implantPreview(implant)) : ''}
        </button>`).join('')}</div>
      <div class="event-footer">${button(speaker === 'Кира' ? 'Ответить позже' : 'Уйти', 'close', 'quiet')}</div>`, false);
    if (speaker) this.radio.display(this.modal.querySelector<HTMLElement>('.radio-card')!, [speaker,story]);
    for (const option of this.modal.querySelectorAll<HTMLButtonElement>('[data-field]')) {
      option.addEventListener('click', () => {
        if (this.panel !== 'expedition-event' || option.disabled || !this.modal.contains(option)) return;
        this.hidePanel();
        choices[Number(option.dataset.field)].action();
      }, { once: true });
    }
  }

  confirmEvacuation(evacuate: () => void, underFire = false) {
    if (!this.run || this.panel) return;
    this.open('evacuation', `
      <div class="dialog-kicker">ВХОДНОЙ ШЛЮЗ</div>
      <h2>Завершить экспедицию?</h2>${this.tipsMarkup('evac')}
      <p>Ты вернёшься живым через входной шлюз. Полевой комплект сдаётся при выходе.</p>
      ${underFire ? '<p class="event-risk">Тревога · шлюзу нужно 12 секунд. Отходи от красных меток в пределах сектора, затем вернись к шлюзу. Попадание наносит 12 урона. Снизь угрозу ниже 53 для тихого выхода.</p>' : ''}
      ${this.evacuationReward(this.run)}
      <div class="dialog-actions">
        <button class="btn primary" data-evacuate>${underFire ? 'Вызвать транспорт' : 'Эвакуироваться'}${arrow}</button>
        ${button('Продолжить забег', 'close', 'quiet')}
      </div>
    `);
    this.modal.querySelector('[data-evacuate]')!.addEventListener('click', () => {
      if (this.panel !== 'evacuation') return;
      this.hidePanel();
      evacuate();
    }, { once: true });
  }

  resultScreen(outcome: RunOutcome, beforeReveal?: (reveal: () => void) => void, finale?: EndingId) {
    if (!this.run || this.result) return;
    const run = this.run;
    this.result = true;
    this.radio.clear();
    this.offerRecap();
    const receipt = this.record(outcome, finale);
    if (!receipt) {
      this.open('result', `<h2>Состояние экспедиции изменилось</h2>
        <p>Проверь журнал экспедиций и активное сохранение.</p>
        <div class="dialog-actions">${button('В меню', 'menu', 'primary')}</div>`);
      return;
    }
    const secured = receipt?.secured ?? 0;
    const { elapsed, credits, kills, cores, seed } = this.run;
    const messages = {
      victory: ['Выход найден', 'Ты прошёл выходной шлюз и живым вернулся в убежище. Марк принял ядра данных.'],
      evacuation: ['Эвакуация завершена', 'Ты вернулся живым. Марк принял ядра данных, которые ты доставил в убежище.'],
      death: ['Риф погиб', 'Вера восстановила тебя по последней дошедшей копии памяти. Снаряжение и ядра из этой экспедиции остались на глубине.']
    } as const;
    const dive = run.expedition.plan.mode === 'dive';
    const progress = this.contractProgress(run);
    const condition = run.expedition.plan.condition;
    const [title, description] = finale ? [finales[finale].title, finales[finale].message] :
      dive && outcome === 'victory' ? ['Вылазка завершена', 'Марк встретил тебя у выхода. Ядра в убежище, снаряжение вылазки осталось на глубине.'] : messages[outcome];
    const died = outcome === 'death';
    const lastHit = died ? run.telemetry.incoming.at(-1) : undefined;
    const lineId=run.expedition.plan.line;
    const missed=lineId && !this.stats.errands[lineId] ? metroLines[lineId] : undefined;
    const markup = `
      <div class="dialog-kicker ${died ? 'danger' : ''}">${died ? 'СИГНАЛ ПОТЕРЯН' : finale ? 'ГЛУБИНА −06 · ВОЗВРАЩЕНИЕ' : 'СИГНАЛ СТАБИЛЕН'}</div>
      <h2>${title}</h2><p>${description}</p>
      ${missed ? `<p>«${missed.title}» · ${run.expedition.parcel ? 'запись потеряна' : 'запись не собрана'}. Можно повторить маршрут «${missed.name}».</p>` : ''}
      ${receipt?.saved === false ? '<p class="storage-warning" role="status">Браузер не записал результат. В этой вкладке он доступен до её закрытия.</p>' : ''}
      <div class="result-grid">
        <span>ВРЕМЯ<b>${timeString(elapsed)}</b></span><span>ЦЕЛИ<b>${kills}</b></span>
        <span>КРЕДИТЫ<b>${credits}</b></span><span>${died ? 'ЯДЕР ПОТЕРЯНО' : receipt?.saved === false ? 'ЯДЕР В ЭТОЙ ВКЛАДКЕ' : 'ЯДЕР СОХРАНЕНО'}<b>${died ? cores : secured}</b></span>
      </div>
      ${run.telemetry.evidence ? '<p class="line-job">Зацепка у Киры. Продолжение за столом дайверов · '+cases[run.telemetry.evidence.id].title+'</p>' : ''}
      ${receipt.delivery ? `<p class="line-job">«${metroLines[receipt.delivery].title}» · запись доставлена. В убежище тебя ждёт ${metroLines[receipt.delivery].speaker}.</p>` : ''}
      ${died ? postmortem(run, receipt.records) : ''}
      ${lastHit ? '<aside class="radio-card"></aside>' : ''}
      ${progress || condition ? `<ul class="dispatch-receipt">
        ${progress ? `<li><strong>${progress.title}</strong><span>${receipt?.contract ? 'Выполнен · +' + receipt.contract + ' ядра' : 'Не выполнен'}</span></li>` : ''}
        ${condition ? `<li><strong>${conditions[condition].name}</strong><span>${receipt?.condition ? 'Пройдено · +' + receipt.condition + ' ядра' : 'Бонус не получен'}</span></li>` : ''}
      </ul>` : ''}
      <p class="seed">SEED ${seed}${outcome === 'victory' && !finale ? ' · РЕКОРД ' + timeString(this.stats.best) : ''}</p>
      <div class="dialog-actions">
        ${button('В убежище' + arrow, 'shelter', 'primary')}${button(dive ? 'К доске контрактов' : 'Сразу к лифту', 'expeditions')}${button(text.menu, 'menu', 'quiet')}
      </div>
    `;
    const reveal = () => {
      if (this.run !== run || !this.result) return;
      this.open('result', markup);
      if (lastHit) this.radio.display(this.modal.querySelector<HTMLElement>('.radio-card')!, ['Вера', medicDebrief(lastHit.from)]);
    };
    if (finale && receipt?.saved === false) {
      this.open('result', `<h2>Браузер не записал результат</h2>
        <p>Решение и награда сейчас доступны только в этой вкладке.</p>
        <div class="dialog-actions"><button type="button" class="btn primary" data-watch-unsaved>Смотреть эпилог</button></div>`);
      this.modal.querySelector('[data-watch-unsaved]')!.addEventListener('click', () => this.playFinale(finale, reveal), { once: true });
    } else if (finale) this.playFinale(finale, reveal);
    else if (died && beforeReveal) beforeReveal(() => {
      if (this.run === run && this.result) this.showRecovery(reveal);
    });
    else reveal();
  }

  notice(message: string, duration = 2600) {
    if (this.shownMessage === message) return;
    this.clearNotice();
    this.shownMessage = message;
    this.fields.notice.hidden = false;
    this.fields.notice.textContent = heroText(message,this.stats.look);
    this.messageTimer = window.setTimeout(() => this.clearNotice(), duration);
  }

  private clearNotice() {
    this.shownMessage = '';
    window.clearTimeout(this.messageTimer);
    this.fields.notice.hidden = true;
  }

  updateMap() {
    if (this.run) drawMap(this.mini, this.run);
  }

  update(hud: Hud) {
    const old = this.lastHUD;
    const set = (key: string, value: string) => {
      if (this.fields[key].textContent !== value) this.fields[key].textContent = value;
    };
    if (old?.hp !== hud.hp || old?.maxHp !== hud.maxHp) {
      set('health', hud.hp + ' / ' + hud.maxHp);
      this.fields.healthbar.style.width = 100 * hud.hp / hud.maxHp + '%';
      this.fields.healthbar.classList.toggle('low', hud.hp / hud.maxHp < 0.32);
    }
    if (old?.pouch.medkit !== hud.pouch.medkit || old?.pouch.jammer !== hud.pouch.jammer) {
      this.fields.pouch.hidden = !hud.pouch.medkit && !hud.pouch.jammer;
      for (const item of ['medkit', 'jammer'] as const) {
        const count = hud.pouch[item];
        set(item, String(count));
        (this.fields[item].parentElement as HTMLButtonElement).disabled = count === 0;
      }
    }
    if (old?.cyber !== hud.cyber) {
      this.fields.cyber.dataset.tier = String(hud.cyber.tier);
      set('load-value', hud.cyber.load + ' / ' + hud.cyber.capacity);
      set('load-band', hud.cyber.title);
      const medkit = this.fields.medkit.parentElement!;
      medkit.title = 'Лечение до ' + Math.floor(consumables.medkit.amount * hud.cyber.healingFactor) + ' HP';
    }
    if (old?.heat !== hud.heat) {
      this.fields.heat.hidden = hud.heat === 0;
      set('heat', 'НАГРЕВ ' + hud.heat + '%');
    }
    if (old?.armor !== hud.armor) {
      set('armor', 'Броня · ' + hud.armor);
    }
    if (old?.weapon !== hud.weapon) {
      set('weapon', weapons[hud.weapon].name);
      this.fields['weapon-art'].setAttribute('style', gearStyle(hud.weapon));
    }
    if (old?.ammo !== hud.ammo || old.magazine !== hud.magazine) set('ammo', hud.ammo + ' / ' + hud.magazine);
    if (old?.reload !== hud.reload || old?.reloadPhase !== hud.reloadPhase || old?.ammo !== hud.ammo) {
      this.reloadControl.style.setProperty('--reloading', hud.reload ? hud.reloadPhase + '%' : '0%');
      this.reloadControl.toggleAttribute('data-reloading', hud.reload);
      this.reloadControl.setAttribute('aria-label', hud.reload ? 'Перезарядка идёт' : 'Перезарядить');
      set('reload', hud.reload ? '↻ ' + hud.reloadPhase + '%' : hud.ammo === 0 ? 'Пусто' : '');
      this.fields.reload.title = hud.reload ? 'Перезарядка · ' + hud.reloadPhase + '%' : '';
    }
    set('dash-state', hud.dash === 100 ? 'Готов' : hud.dash + '%');
    set('ability-state', hud.ability === 100 ? 'Готов' : hud.ability + '%');
    set('effects', hud.effects);
    this.fields.effects.hidden = !hud.effects;
    if (this.run?.expedition.plan.contract) {
      const status = this.contractProgress(this.run);
      if (status) {
        set('contract', 'Контракт · ' + (status.ready ? 'Готов к сдаче' : status.text));
        if (this.fields.contract.title !== status.title) this.fields.contract.title = status.title;
      }
      this.fields.contract.hidden = !status;
    } else this.fields.contract.hidden = true;
    if (old?.dash !== hud.dash) this.fields.dash.style.width = hud.dash + '%';
    if (old?.ability !== hud.ability) this.fields.ability.style.width = hud.ability + '%';
    if (old?.credits !== hud.credits) set('credits', String(hud.credits).padStart(3, '0'));
    if (old?.cores !== hud.cores) set('cores', String(hud.cores).padStart(2, '0'));
    if (old?.interaction !== hud.interaction || old?.interactionReady !== hud.interactionReady) {
      this.fields['interaction-block'].hidden = !hud.interaction;
      set('interaction', hud.interaction);
      this.fields['interaction-block'].querySelector('kbd')!.hidden = !hud.interactionReady;
      this.root.querySelector<HTMLElement>('[data-touch-command="interact"]')!.hidden = !hud.interactionReady;
    }
    if (!old || old.interactionTerminal !== hud.interactionTerminal) {
      const prompt = this.fields['interaction-block'];
      if (hud.interactionTerminal) prompt.dataset.terminal = hud.interactionTerminal;
      else delete prompt.dataset.terminal;
    }
    set('interaction-detail', hud.interactionDetail);
    this.fields['interaction-detail'].hidden = !hud.interactionDetail;
    set('terminal-timer', hud.terminalTimer);
    this.fields['terminal-timer'].hidden = !hud.terminalTimer;
    if (old?.boss !== hud.boss) {
      this.fields.boss.hidden = hud.boss < 0;
      this.fields.bossbar.style.width = Math.max(0, hud.boss) + '%';
    }
    this.fields.debug.hidden = !hud.debug;
    set('debug', hud.debug);
    if (old?.threat !== hud.threat || old?.threatLevel !== hud.threatLevel) {
      this.fields.security.hidden = hud.threat < 0;
      this.fields.security.dataset.level = String(hud.threatLevel);
      set('threat', Math.max(0, hud.threat) + '% · ' + threatNames[hud.threatLevel]);
      this.fields.threatbar.style.width = Math.max(0, hud.threat) + '%';
    }
    if (old?.bossPhase !== hud.bossPhase) set('boss-title', hud.bossPhase ? 'ФАЗА ' + hud.bossPhase + (this.run?.metro.biome === 'zero' ? ' / 4' : ' / 3') : 'СМОТРИТЕЛЬ');
    set('bossAttack', hud.bossAttack);
    set('room', hud.room);
    if (old?.room !== hud.room) this.fields.room.title = hud.room;
    set('progress', hud.progress);
    set('objective', hud.objective);
    this.lastHUD = hud;
  }

  serviceTerminal(status: () => ServiceStatus, buy: (service: SupplyService) => string | undefined, receipt?: string) {
    if (!this.run || (this.panel && this.panel !== 'service')) return;
    const { credits, hp, maxHp, healAmount, threat, spent } = status();
    const available = { heal: !spent && hp < maxHp, jam: threat > 0 };
    const services: SupplyService[] = ['heal', 'jam'];
    this.open('service', terminalScreen('service', 'ПОЛЕВАЯ СЕТЬ ЭРЕБУСА', `
      <h2>Сервисный терминал</h2>
      <dl class="terminal-readouts">
        <div><dt>Кредиты</dt><dd>${credits}</dd></div>
        <div><dt>Здоровье</dt><dd>${hp} / ${maxHp}</dd></div>
        <div><dt>Угроза</dt><dd>${threat}%</dd></div>
      </dl>
      ${threat > 0 ? this.tipsMarkup('threatControl') : ''}
      ${receipt ? '<p class="terminal-receipt" role="status">' + receipt + '</p>' : ''}
      <div class="service-list">
        ${services.map(id => {
          const service = supplies[id];
          return `<article>
            <div><h3>${service.title}</h3><p>${id === 'heal' ? (spent ? 'Медкассета израсходована. Ищи другой терминал.' : 'Одна кассета на терминал. Восстановит до ' + healAmount + ' HP.') : service.description}</p></div>
            <button type="button" class="btn primary" data-service="${id}" aria-label="${service.title} за ${service.cost} кредитов"
              ${credits < service.cost || !available[id] ? 'disabled' : ''}>${service.cost} кр.</button>
          </article>`;
        }).join('')}
      </div>
      ${button('Отключиться', 'close', 'quiet')}
    `));
    for (const id of services) {
      this.modal.querySelector('[data-service="' + id + '"]')!.addEventListener('click', () => {
        if (this.panel !== 'service') return;
        this.serviceTerminal(status, buy, buy(id));
      }, { once: true });
    }
  }

  merchant(status: () => MerchantStatus, transact: (action: number | 'restock', slot?: number) => void) {
    if (!this.run || (this.panel && this.panel !== 'merchant')) return;
    this.open('merchant', merchantMarkup(status(), this.tipsMarkup('merchant')));
    for (const offer of this.modal.querySelectorAll<HTMLButtonElement>('[data-offer]')) {
      offer.addEventListener('click', () => {
        if (this.panel !== 'merchant') return;
        const index = Number(offer.dataset.offer);
        const item = status().stock[index];
        if (item?.kind === 'weapon') {
          this.compareWeapon(item.id, slot => transact(index, slot), () => this.merchant(status, transact), item.price);
        } else {
          transact(index);
          this.merchant(status, transact);
        }
      });
    }
    this.modal.querySelector('[data-restock]')!.addEventListener('click', () => {
      if (this.panel !== 'merchant') return;
      transact('restock');
      this.merchant(status, transact);
    }, { once: true });
  }

  compareWeapon(id: WeaponId, receive: (slot: number) => void, back?: () => void, price?: number, variant?: Variant) {
    const run = this.run;
    if (!run || (this.panel && this.panel !== 'merchant')) return;
    if (back) {
      const restore = back, scroll = this.scrollArea.scrollTop;
      back = () => { restore(); this.scrollArea.scrollTop = scroll; };
    }
    this.cancelComparison = back;
    this.open('weapon-compare', `<h2>Сравнение оружия</h2>
      <p>${price === undefined ? 'Выбери слот для найденного оружия.' : 'Цена · ' + price + ' кр. Выбери слот для замены.'} Прежнее оружие можно забрать с пола до выхода из комнаты.</p>
      ${!this.stats.career.shots[id] && !run.expedition.shots[id] ? '<small>Ещё не испытано в экспедиции</small>' : ''}
      ${weaponComparison(id, run.gunIds, run.selectedSlot, run.implants, run.gunVariants, variant)}
      ${button('Отмена', 'close', 'quiet')}`);
    this.modal.querySelector<HTMLElement>('[data-action="close"]')?.focus({ preventScroll: true });
    for (const option of this.modal.querySelectorAll<HTMLButtonElement>('[data-replace-slot]')) {
      option.addEventListener('click', () => {
        if (this.panel !== 'weapon-compare') return;
        this.cancelComparison = undefined;
        if (!back) this.hidePanel();
        receive(Number(option.dataset.replaceSlot));
        if (back) {
          this.panel = undefined;
          back();
        }
      }, { once: true });
    }
  }

  clinic(status: () => ClinicStatus, install: (implant: ClinicImplantId) => void, calibrate: () => void) {
    if (!this.run || (this.panel && this.panel !== 'clinic')) return;
    this.open('clinic', clinicMarkup(status(), this.tipsMarkup('clinic', 'calibration')));
    this.modal.querySelector<HTMLElement>('[data-action="close"]')?.focus({ preventScroll: true });
    for (const option of this.modal.querySelectorAll<HTMLButtonElement>('[data-treatment]')) {
      option.addEventListener('click', () => {
        if (this.panel !== 'clinic') return;
        install(option.dataset.treatment as ClinicImplantId);
        this.clinic(status, install, calibrate);
      }, { once: true });
    }
    this.modal.querySelector('[data-calibrate]')!.addEventListener('click', () => {
      if (this.panel !== 'clinic') return;
      calibrate();
      this.clinic(status, install, calibrate);
    }, { once: true });
  }

  expeditionEvent(definition: EventDefinition, canPay: (cost?: EventCost) => boolean, choose: (index: number) => void,
    healing: (amount: number) => number, hasSecurity: boolean) {
    if (!this.run || this.panel) return;
    const run = this.run;
    const content = `
      <h2>${definition.title}</h2>
      <p class="event-prompt">${definition.prompt}</p>
      ${eventOptions(definition, { run, canPay, healing, hasSecurity })}
      <div class="event-footer">${button('Уйти', 'close', 'quiet')}
        ${definition.choices.length > 1 ? '<span>Можно выполнить одно действие.</span>' : ''}</div>
    `;
    this.open('expedition-event', definition.sprite === 'terminal' ? terminalScreen('field', 'ЛОКАЛЬНЫЙ СЕАНС', content) : content);
    for (const option of this.modal.querySelectorAll<HTMLButtonElement>('[data-event-choice]')) {
      option.addEventListener('click', () => {
        if (this.panel !== 'expedition-event') return;
        this.hidePanel();
        choose(Number(option.dataset.eventChoice));
      }, { once: true });
    }
  }

  chooseImplant(options: ImplantId[], receive: (id: ImplantId) => void, price = 0) {
    const run = this.run;
    if (!run || !options.length) return;
    this.open('implants', `
      <div class="dialog-kicker">${price ? 'СТЕРИЛЬНЫЙ НАБОР · ' + price + ' КР. · У ТЕБЯ ' + run.credits + ' КР.' : 'НАБОР В КОМПЛЕКТЕ · БЕСПЛАТНО'}</div>
      <h2>${run.credits < price ? 'Не хватает кредитов. Вернись позже' : 'Выбери имплант'}</h2>${this.tipsMarkup('implants', 'load')}
      ${cyberSummary(run.cyber)}
      <div class="implant-grid" aria-label="Доступные импланты">${options.map(id => {
        const item = implants[id];
        return `<button class="implant" data-implant="${id}" ${run.credits < price ? 'disabled' : ''} style="--implant:${item.color}"><small>${gearIcon(`implant-${id}`, true)}${item.family}${!this.stats.career.testedImplants.includes(id) ? ' · Новый' : ''}</small>
          <b>${item.name}</b><span>${item.text}</span><em>+${item.load} к исходной нагрузке</em>
          ${loadPreview(run.cyber, run.implantPreview(id))}${implantSynergies(id, run.implants)}</button>`;
      }).join('')}</div>
      ${button('Отложить', 'close', 'quiet')}
    `);
    this.modal.querySelector<HTMLElement>('[data-action="close"]')?.focus({ preventScroll: true });
    for (const button of this.modal.querySelectorAll<HTMLButtonElement>('[data-implant]')) {
      button.addEventListener('click', () => {
        if (this.panel !== 'implants') return;
        this.hidePanel();
        receive(button.dataset.implant as ImplantId);
      });
    }
  }

  private showLoadout() {
    const choices: Starter[] = ['standard', ...Object.keys(starterCosts).filter(isUnlockableStarter)];
    this.open('loadout', `
      <div class="shelter-header">
        <h2>Верстак Марка</h2>
        <div class="shelter-balance">ЯДРА ДАННЫХ <strong>${this.stats.cores}</strong></div>
      </div>
      <button class="range-door" data-action="workshop">
        <b>Стрельбище</b><span>Испытай оружие и импланты бесплатно</span>${arrow}
      </button>
      <p>Выбери оружие для следующего спуска. «Осколок» входит в каждый комплект.</p>
      <div class="starter-grid">${choices.map(id => {
        const weapon = id === 'standard' ? undefined : weapons[id];
        const unlocked = id === 'standard' || this.stats.unlockedStarters.includes(id);
        const selected = this.stats.starter === id;
        const price = id === 'standard' ? 0 : starterCosts[id];
        const label = selected ? 'Выбрано' : unlocked ? 'Взять в забег' :
          price === 4 ? 'Открыть за 4 ядра' : 'Открыть за ' + price + ' ядер';
        return `<article class="starter-card ${selected ? 'selected' : ''}">
          <small class="gear-label">${gearIcon(weapon ? id as WeaponId : 'shard', true)}${weapon?.type ?? 'Пистолет и запасной ствол'}</small>
          <h3>${weapon?.name ?? 'Стандарт'}</h3>
          <p>${weapon?.description ?? '«Осколок» и один случайный ствол — «Могильщик» или «Нерв».'}</p>
          ${id !== 'standard' ? weaponInfo(id) : ''}
          <button class="btn ${selected ? '' : 'primary'}" data-action="starter/${id}"
            ${selected || (!unlocked && this.stats.cores < price) ? 'disabled' : ''}>${label}</button>
        </article>`;
      }).join('')}</div>
      <div class="dialog-actions shelter-footer">
        ${this.trail.at(-1)?.panel === 'expeditions' ? button('К подготовке', 'close', 'primary') :
          button('К подготовке', 'expeditions', 'primary') + button('Назад', 'close', 'quiet')}
      </div>`);
  }

  sayAtHome(card:HTMLElement,line:StoryLine) {
    this.radio.display(card,line);
    card.querySelector('small')!.textContent='Убежище';
  }

  inspectHome(id:Keepsake=this.newThings.values().next().value ?? this.things[this.things.length-1]) {
    if (!this.atHome || !this.things.includes(id)) return;
    const item=keepsakes[id];
    const icon=(key:Keepsake)=>{
      const frame=keepsakes[key].frame;
      return `<i aria-hidden="true" style="background-position:${frame%3*50}% ${Math.floor(frame/3)*50}%"></i>`;
    };
    this.newThings.delete(id);
    if (!this.newThings.size) this.shelterHud.querySelector('[data-action=keepsakes]')?.classList.remove('unseen');
    this.open('keepsakes',`
      <div class="dialog-kicker">УБЕЖИЩЕ · НАШИ ВЕЩИ</div>
      <section class="house-story">${icon(id)}
        <div><h2>${item.title}</h2><p>${item.origin}</p>
          ${id==='cat'?'<small>Коснись Шпалы в убежище, чтобы погладить её.</small>':''}</div>
      </section>
      <aside class="radio-card" aria-live="polite"></aside>
      <div class="house-album">${this.things.map(key=>`
        <button data-action="thing/${key}" aria-label="${keepsakes[key].title}" title="${keepsakes[key].title}"
          aria-pressed="${key===id}" class="${this.newThings.has(key)?'unseen':''}">${icon(key)}</button>`).join('')}
      </div>
      <div class="dialog-actions">${button('Закрыть','close','primary')}</div>`);
    this.sayAtHome(this.modal.querySelector<HTMLElement>('.radio-card')!,item.voice);
    this.modal.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true});
  }

  private bunk(index:number) {
    // Similar returns share one page. Keep the latest occurrence and the opening entry.
    const pages = new Map<string,string>();
    for (const entry of this.stats.history) {
      if (entry.outcome==='abandoned') continue;
      const note=notebook(entry);
      if (!pages.has(note)) pages.set(note,tapeTitle(entry));
    }
    pages.set(notebook(),tapeTitle());
    if (!Number.isInteger(index) || index<0 || index>=pages.size) return;
    this.diaryPage = index;
    const [note,title]=[...pages][index];
    this.open('bunk',`
      <div class="bunk-picture">
        <h2>Дневник Рифа</h2>
      </div>
      <article aria-live="polite">
        <div class="bunk-date"><strong>${title}</strong><span>${index+1} / ${pages.size}</span></div>
        <p>${note}</p>
      </article>
      ${shelterWall(this.stats)}
      <div class="dialog-actions">
        ${index+1<pages.size ? button('← Раньше','page/'+(index+1)) : ''}
        ${index>0 ? button('Позже →','page/'+(index-1)) : ''}
        ${this.things.length ? button('Наши вещи','keepsakes') : ''}
        ${button('Встать','close','primary')}
      </div>`,false);
  }

  private residentTalk(id:ResidentId,index?:number) {
    const row=this.stats.residents[id], who=residents[id];
    if(!row || row.place!=='home') return;
    const page=index ?? row.read;
    const chapter=who.chapters[page];
    if (!chapter || page>row.read || (page===row.read && row.nextAt>this.stats.evacuations+this.stats.wins)) return;
    this.converse(chapter.title,chapter.lines,finished=>{
      if(finished && page===row.read) updateStats(this.stats,latest=>{
        const current=latest.residents[id], returns=latest.evacuations+latest.wins;
        if(current?.place==='home' && current.read===page && current.nextAt<=returns) {
          current.read++;
          current.nextAt=returns+1;
        }
      });
      this.commons(id);
    },{portrait:id});
  }

  visitResident(id:ResidentId) {
    if(!this.atHome || this.panel) return;
    const {wins,evacuations,residents}=this.stats;
    if(readyToTalk(id,residents,wins+evacuations)) this.residentTalk(id);
    else this.commons(id);
  }

  private caseFiles() {
    const {leads:book,activeRun,history}=this.stats;
    if (!history.length) return '<p>После первого спуска здесь появятся просьбы жителей.</p>';
    return '<p>Личные дела · одна зацепка за экспедицию в кампании. Передачи сохраняются даже при гибели.</p>'+
      cases.map((c,id)=>{
        const stage=book.stages[id], end=book.endings[id];
        const action=end>=0 ? '<p><b>'+c.choices[end][0]+' · +2 ядра</b></p><p>'+c.choices[end][1]+'</p>' :
          activeRun ? '<p>Заверши текущую экспедицию, чтобы изменить дело.</p>' :
          stage===c.steps.length ? '<p>За помощь ты получишь 2 ядра.</p>'+c.choices.map(([label],i)=>button(label,'lead/'+id+'/'+i)).join('') :
          '<p>'+objective(book,id)+'</p>'+(book.active===id ? '<b>Дело выбрано</b>' : button('Следить за делом','lead/'+id));
        return `<details class="city-news" data-case="${id}"><summary>${book.active===id?'◆ ':''}${c.title} · ${end>=0?'закрыто':stage+'/'+c.steps.length}</summary>
          <p>${c.opening}</p>${c.steps.slice(0,stage).map(({line})=>'<p><b>'+line[0]+'</b> · '+line[1]+'</p>').join('')}${action}</details>`;
      }).join('');
  }

  private commons(first?:ResidentId) {
    if(!this.atHome) return;
    const city = this.stats.city ?? remembered(this.stats.history);
    const guests = city.contacts ?? [];
    this.open('commons',`
      <div class="dialog-kicker">УБЕЖИЩЕ · ЗОНА ОТДЫХА</div><h2>Стол дайверов</h2>
      ${city.rival ? `<aside class="radio-card" data-rival></aside><p>Розыск · ${hunters[city.rival.index].name} · ${biomes[city.rival.biome].name} · встреч: ${city.rival.meetings ?? 1}<br>${city.rival.escaped ? 'После отступления у охотника' : 'У охотника твой'} «${weapons[city.rival.gun].name}». Жди его при угрозе 40.</p>` : ''}
      ${city.places && Object.keys(city.places).length ? `<details class="city-news"><summary>Вести из районов</summary>
        ${Object.keys(city.places).filter(isPlace).map(id=>`<p><b>${places[id].name}</b> · ${places[id].news[city.places![id]!]}</p>`).join('')}</details>` : ''}
      ${this.caseFiles()}
      ${residentCards(this.stats,first)}
      ${guests.length ? guests.map(id => `<aside class="radio-card" data-guest="${id}"></aside>`).join('') :
        ''}
      <div class="dialog-actions">
        ${button('Журнал экспедиций', 'history')}${button('Досье', 'statistics')}
        ${button('Первый разговор', 'briefing', 'quiet')}${button('Встать', 'close', 'quiet')}
      </div>`,false);
    if (city.rival) {
      const card=this.modal.querySelector<HTMLElement>('[data-rival]')!;
      this.radio.display(card,[hunters[city.rival.index].name,warrants[city.rival.index].story]);
      card.querySelector('small')!.textContent='Розыск';
    }
    for (const id of guests) {
      const rep = bond(city,id);
      const card = this.modal.querySelector<HTMLElement>(`[data-guest="${id}"]`)!;
      this.radio.display(card, [divers[id].name, rep < 0 ? voices[id].hostile : voices[id].shelter]);
      card.querySelector('small')!.textContent = attitude(rep);
    }
  }

  show(panel: Panel) {
    if (panel==='workshop') {
      this.open(panel,this.workshop.markup());
      return;
    }
    if (this.run?.trial && this.run.results) {
      const {trial, results}=this.run;
      this.workshop.remember(results,trial);
      this.open('trial-pause',`
        <div class="dialog-kicker">МАСТЕРСКАЯ МАРКА · ПАУЗА</div><h2>Итоги серии</h2>
        <p>${trial.guns.map(key=>weapons[key].name).join(' / ')} · ${timeString(this.run.elapsed)}</p>
        ${this.workshop.summary(results)}
        <p>Пик — лучший средний урон в секунду за пять секунд по всем целям. Учитывается снятое здоровье.</p>
        <div class="dialog-actions">
          ${button('Продолжить','close','primary')}${button('Изменить сборку','workshop')}
          ${button('Заново','trial-start')}${button('В убежище','trial-leave','quiet')}
        </div>`);
      return;
    }
    if (this.result && panel === 'pause') return;
    const close = button(text.back, 'close', 'quiet');
    if (panel === 'create-profile' || panel === 'load-profile') {
      this.selectedProfile = undefined;
      this.open(panel,slotsMarkup(slotNumbers.map(inspectSlot),panel==='create-profile'));
    } else if (panel === 'credits') {
      this.open(panel, creditsMarkup(version));
    } else if (panel === 'loadout') {
      this.showLoadout();
    } else if (panel === 'commons') {
      this.commons();
    } else if (panel === 'expeditions') {
      if (!this.stats.career.boardSeed) updateStats(this.stats, () => {});
      const offers = this.offers();
      this.draft.contract = offers.find(offer => offer.id === this.draft.contract?.id);
      this.open(panel, boardMarkup(this.stats, this.draft, offers, portraits.kira, this.tipsMarkup('contracts')));
    } else if (panel === 'statistics') {
      this.open(panel, careerMarkup(this.stats, timeString));
    } else if (panel === 'archive') {
      const owned = this.stats.records;
      const entries = (ids: RecordId[]) => ids.map(id => {
        const record = records[id];
        return `<article><small>${record.source}</small><h3>${record.title}</h3><p>${record.text}</p></article>`;
      }).join('');
      const heard = owned.filter(isShiftKey);
      const notes = owned.filter(id => !isShiftKey(id)).reverse();
      this.open(panel, `<div class="shelter-header">
        <h2>Архив Эребуса</h2><div class="shelter-balance">НАЙДЕНО <strong>${owned.length} / ${Object.keys(records).length}</strong></div>
        </div>
        ${fieldBook(this.stats)}
        ${heard.length ? `<details class="field-notes"><summary>Вторая смена · ${heard.length} / ${Object.keys(shiftRecords).length}</summary>
          <div class="record-list">${entries(heard.slice().reverse())}</div></details>` : ''}
        ${notes.length ? `<details class="field-notes" open><summary>Записи из экспедиций · ${notes.length}</summary>
          <div class="record-list">${entries(notes)}</div></details>` : !heard.length ? '<p>Здесь появятся записи, найденные в экспедициях.</p>' : ''}
        <div class="dialog-actions">${button('История', 'story')}${this.stats.endings.length ? button('Концовки', 'endings') : ''}${button('Смотреть вступление', 'opening')}${close}</div>`);
    } else if (panel === 'story') {
      const owned = this.stats.story.discovered;
      const signal = owned.includes('signal') ? readEntryMarkup('signal') : '';
      const revealed = Object.entries(chapters).flatMap(([biome, title]) => {
        const ids = owned.filter(id => id.startsWith(biome + '.'));
        return ids.length ? [`<section class="story-chapter"><small>${biomes[biome as keyof typeof biomes].depth}</small>
          <h3>${title}</h3>${ids.map(readEntryMarkup).join('')}</section>`] : [];
      }).join('');
      this.open(panel, `<h2>История</h2><div class="story-journal">${signal}${revealed || (signal ? '' : '<p>Сообщения появятся после первого выхода на связь.</p>')}</div>
        <div class="dialog-actions">${button('К архиву находок', 'close', 'quiet')}</div>`);
      for (const entry of this.modal.querySelectorAll<HTMLDetailsElement>('[data-story-entry]')) {
        entry.addEventListener('toggle', () => {
          const id = entry.dataset.storyEntry;
          if (entry.open && isStoryId(id)) this.markStoryRead(id);
        });
      }
    } else if (panel === 'history') {
      const rows = this.stats.history.map(entry => `<li>
        <div><strong>${outcomeTitle[entry.outcome]}</strong><small>${dateFormat.format(entry.finishedAt)}</small>
        ${entry.finale ? `<small>${finales[entry.finale].title}</small>` : ''}
        ${entry.mode === 'dive' ? '<small>Глубинная вылазка</small>' : ''}
        ${entry.contract?.offer ? `<small>${contractTitle(entry.contract.offer)} · ${entry.contract.done ? 'сдан' : 'не сдан'}</small>` : ''}
        ${entry.condition ? `<small>${conditions[entry.condition].name}</small>` : ''}</div>
        <span>${timeString(entry.elapsed)}</span><span>ЦЕЛИ <b>${entry.kills}</b></span>
        <span>ЯДРА <b>${entry.secured}</b></span><small>${biomes[entry.biome ?? 'metro'].depth} · SEED ${entry.seed}</small>
      </li>`).join('');
      this.open(panel, `<h2>Журнал экспедиций</h2>
        ${rows ? '<ul class="run-history">' + rows + '</ul>' : '<p>Здесь появятся итоги завершённых экспедиций.</p>'}
        <div class="dialog-actions">${button('Статистика и достижения', 'statistics')}${this.stats.endings.length ? button('Концовки', 'endings') : ''}${close}</div>`);
    } else if (panel === 'endings') {
      this.open(panel, `<h2>Полученные концовки</h2><div class="ending-library">
        ${this.stats.endings.map(id => `<article><h3>${endings[id].title}</h3>
          ${button('Смотреть эпилог', 'epilogue/' + id)}</article>`).join('')}
        </div><div class="dialog-actions">${button('К журналу экспедиций', 'history', 'quiet')}${close}</div>`);
    } else if (panel === 'new-line') {
      this.open(panel, `<div class="dialog-kicker">ТЕРМИНАЛ ДАЙВЕРА</div><h2>Новая линия экспедиции</h2>
        <p>Ты начнёшь другую линию кампании с первого спуска. Судьбы людей в уже увиденном финале остаются такими, какими ты их оставил. Ядра, арсенал и архив доступны в новой линии.</p>
        <div class="dialog-actions">${button('Начать спуск', 'confirm-line', 'primary')}${close}</div>`);
    } else if (panel === 'replace-run') {
      const active = this.stats.activeRun;
      this.open(panel, `<h2>Прервать текущую экспедицию?</h2>
        ${active ? `<div class="dialog-kicker">${biomes[active.biome ?? 'metro'].name} · ${timeString(active.elapsed)} · Ядра ×${active.cores}</div>` : ''}
        <p>Если начать заново, вернуться в этот забег уже не получится. Оружие, импланты и ядра из сумки останутся на глубине.</p>
        <div class="dialog-actions">${button('Отмена', 'close', 'primary')}${button('Прервать и начать заново', 'replace', 'quiet')}</div>`);
    } else if (panel === 'pause') {
      const progress = this.run && this.contractProgress(this.run);
      const condition = this.run?.expedition.plan.condition;
      const goal = this.run?.expedition.plan.mode === 'campaign' ? chapterGoals[this.run.metro.biome] : undefined;
      this.open(panel, `<section class="pause-brief"><div class="dialog-kicker">СЛОТ 0${currentSlot()} · ${this.run ? biomes[this.run.metro.biome].name : text.biome}</div><h2>Пауза</h2>
        ${goal && this.stats.leads.active!==undefined ? '<p>'+(this.run?.telemetry.evidence ? 'Зацепка передана · продолжение в убежище' : objective(this.stats.leads))+'</p>' : ''}
        ${this.run ? errandStatus(this.stats,this.run.expedition,this.run.metro.biome) : ''}
        ${goal ? `<div class="chapter-objective"><strong>${this.lastHUD?.objective ?? 'Цель экспедиции'}</strong><p>${goal}</p></div>` : ''}
        ${progress || condition ? `<ul class="dispatch-receipt">
          ${progress ? `<li><strong>${progress.title}</strong><span>${progress.ready ? 'Готов к сдаче' : progress.text}</span></li>` : ''}
          ${condition ? `<li><strong>${conditions[condition].name}</strong><span>+${conditions[condition].bonus} ядра при завершении</span></li>` : ''}
        </ul>` : ''}</section><div class="pause-actions">
        ${button(text.resume + arrow, 'close', 'primary')}${button('Карта','map')}${button('Снаряжение','inventory')}
        ${button(text.settings, 'settings')}${button(text.controls, 'controls')}${button('Справочник дайвера', 'guidebook')}${button('Сохранить и выйти в меню', 'menu', 'quiet')}</div>`);
    } else if (panel === 'guidebook' && this.run) {
      const current = depthTip(this.run.metro.biome);
      const knownDepths = new Set([current, ...this.stats.history.map(entry => depthTip(entry.biome ?? 'metro')),
        ...(Object.keys(biomes) as (keyof typeof biomes)[]).filter(biome =>
          this.stats.story.discovered.includes(biome + '.arrival' as StoryId)).map(depthTip)]);
      const terminalKey = { iron: 'industry', rot: 'colony', data: 'network', zero: 'anomalies' } as const;
      const fieldTips: TipId[] = ['rayWarning', 'retreat', 'threatControl', 'loot'];
      const entries = [...new Set([current, ...fieldTips, ...this.stats.tipsSeen, ...knownDepths])].map(id => {
        const biome = id.slice(6) as keyof typeof terminalKey;
        const terminal = id.startsWith('depth-') && terminalKey[biome];
        return '<article><h3>' + tips[id][0] + '</h3><p>' + tips[id][1] + '</p>' +
          (terminal ? '<p><b>' + terminalGuide[terminal].name + '.</b> ' + terminalGuide[terminal].detail + '</p>' : '') + '</article>';
      }).join('');
      this.open(panel, `<h2>Справочник дайвера</h2><div class="record-list">
        <article><h3>Оружие и способности</h3><p>Пустой магазин перезаряжается сам. Между боями можно перезарядить неполный.
        Рывок позволяет избежать большинства попаданий. ЭМИ поражает цели поблизости.</p></article>
        <article><h3>Карта и ресурсы</h3><p>■ Зачищено · □ Угроза · ◇ Реле · ↧ Эвакуация · ↥ Босс и шлюз.
        Т+ Сервис с кассетой · Т− Кассета потрачена · ✚ Аптечка · △ Торговец · + Клиника · ○ Событие.
        Кредиты тратятся в экспедиции. Ядра сохраняются при живом возвращении.
        «К лечению» ищет ближайшую доступную помощь по разведанным проходам с учётом кредитов и питания.</p></article>
        <article><h3>Реле и сервис</h3><p>Реле выдаёт ядро и открывает часть доступа к выходу.
        Сервис за кредиты лечит и снижает угрозу. Его меню можно открыть бесплатно.</p></article>
        ${entries}</div><div class="dialog-actions">${close}</div>`);
    } else if (panel === 'settings') {
      this.open(panel, preferenceMarkup(this.settings, this.preferenceTab, this.backupStatus, currentSlot()));
    } else if (panel === 'keys') {
      this.open(panel, keysEditor(this.settings));
    } else if (panel === 'pad') {
      this.open(panel, padEditor(this.settings.touch));
      connectPadEditor(this.modal, this.settings.touch, () => this.storePreferences());
    } else if (panel === 'backup-confirm' && this.backup) {
      const { stats, savedAt } = this.backup;
      this.open(panel, `<h2>Заменить слот 0${currentSlot()}?</h2>
        <p>Копия от ${dateFormat.format(savedAt)} · экспедиций ${stats.runs}, ядер ${stats.cores}.
        ${stats.activeRun ? 'В копии есть активная экспедиция.' : 'В копии сохранён прогресс между экспедициями.'}</p>
        <p>Будут заменены прогресс этого игрока и общие настройки устройства. Остальные слоты сохранятся.</p>
        <div class="dialog-actions">${button('Отмена', 'close', 'quiet')}${button('Заменить прогресс', 'save-import', 'primary')}</div>`);
    } else if (panel === 'controls') {
      this.open(panel, `<h2>${text.controls}</h2><p>Левая кнопка мыши стреляет. Колёсико переключает оружие. На смартфоне левый стик двигает дайвера, правый прицеливается и стреляет.</p>
        <p>${tips.rayWarning[1]}</p>
        <div class="dialog-actions">${button('Клавиатура и мышь', 'keys')}${button('Сенсорные стики и кнопки', 'pad')}
        ${button('Повторить обучение', 'guide')}${close}</div>`);
    } else if (panel === 'map' && this.run) {
      const run = this.run;
      const biome = biomes[run.metro.biome];
      const discovered = run.metro.rooms.filter(room => room.discovered);
      const contract = this.contractProgress(run);
      this.open(panel, `<div class="map-info"><div class="map-heading"><span>ГЛУБИНА ${biome.depth}</span><span>${discovered.length} СЕКТ. · ${run.credits} КР.</span></div><h2>${biome.name}</h2>
        <div class="map-objective">${this.lastHUD?.objective ?? ''}${contract ? ' · ' + contract.title + ' · ' + (contract.ready ? 'Готов к сдаче' : contract.text) : ''}</div>
        <section class="map-route" aria-label="Навигация">
          <div class="map-tools">
            <button type="button" class="btn quiet" data-route-heal>✚ К лечению</button>
            <button type="button" class="btn quiet" data-route-gate="evac">К эвакуации</button>
            ${run.metro.boss.discovered ? '<button type="button" class="btn quiet" data-route-gate="exit">К спуску</button>' : ''}
          </div>
          <select data-route-site aria-label="Цель маршрута"></select>
          <small data-route-status role="status"></small>
        </section>
        ${errandStatus(this.stats,run.expedition,run.metro.biome)}
        <p class="map-exits">${mapExits(run.metro, run.player)}</p>
        ${run.metro.rooms.filter(r=>r.beacon).map(r=>`<p class="map-exits">Маяк «!» · ${r.beacon} · сектор ${r.id}</p>`).join('')}
        ${discovered.filter(r=>r.landmark).map(r=>`<p class="map-exits">Боковой шлюз «Ш» · ${r.landmark} · сектор ${r.id}</p>`).join('')}
        ${run.metro.rooms.filter(r=>r.rescue).map(r=>`<p class="map-exits">SOS · ${r.rescue} · сектор ${r.id} · ${r.cleared?'Подойди и поговори':'Зачисти сектор'}</p>`).join('')}
        <div class="map-tools" aria-label="Управление картой">
          <button type="button" class="btn quiet" data-map-pin aria-pressed="false">Поставить отметку</button>
          <button type="button" class="btn quiet" data-map-clear>Убрать отметку</button>
        </div><small data-map-status role="status"></small>
        <div class="map-legend"><span>■ Зачищено</span><span>□ Угроза</span><span>◇ Реле</span>
          <span>▶ Выход из текущего сектора</span><span>┄ Проход в туман</span><span>↥ Босс и шлюз</span><span>↧ Вход и эвакуация</span>
          <span class="legend-med">✚ Аптечка</span><span class="legend-service">Т+ Кассета</span><span>Т− Потрачена</span>
          <span>Т× Нет питания</span><span class="legend-merchant">△ Торговец</span><span class="legend-clinic">+ Клиника</span><span class="event-legend">○ Событие</span><span>▽ Отметка</span>
          ${run.expedition.plan.extended ? '<span>◉ Узел связи</span>' : ''}</div>
        <details class="map-directory"><summary>Названия секторов</summary><ul>${discovered.map(room =>
          `<li><button type="button" class="btn quiet" data-room-pin="${room.id}"><b>${room.id.toString().padStart(2, '0')}</b> ${room.name}</button></li>`).join('')}</ul></details>
        <small class="seed">SEED ${run.seed}</small></div>
        <div class="map-area">
        <canvas tabindex="0" width="1536" height="940" class="full-map" aria-label="Карта открытых секторов. Выберите сектор для маршрута. Стрелки перемещают карту."></canvas>
          <div class="map-tools">
          <button type="button" class="btn quiet" data-map-zoom="out" aria-label="Уменьшить карту">−</button>
          <button type="button" class="btn quiet" data-map-zoom="in" aria-label="Увеличить карту">+</button>
          <button type="button" class="btn quiet" data-map-zoom="reset">Обзор</button>
            ${close}
          </div>
        </div>`);
      linkMap(this.modal, run, () => this.updateMap());
      run.lessonAction('map');
    } else if (panel === 'inventory' && this.run) {
      const run = this.run;
      this.open(panel, `<h2>Снаряжение</h2>
        <nav class="preferences-tabs" aria-label="Снаряжение">
          <button class="btn quiet" data-gear="guns" aria-pressed="true">Оружие</button>
          <button class="btn quiet" data-gear="mods" aria-pressed="false">Импланты · ${run.implants.size}</button>
          <button class="btn quiet" data-gear="diver" aria-pressed="false">Риф</button>
        </nav>
        <div class="gear-list" data-sheet="guns">${this.run.gunIds.map((id, i) => {
          const gun = weapons[id];
          const chosen = run.selectedSlot === i;
          return `<div class="starter-card ${chosen ? 'selected' : ''}">
            <button type="button" class="btn gear-label" aria-pressed="${chosen}" data-action="equip/${id}">
              ${gearIcon(id, true)}<span>${i + 1} · ${gun.name}</span></button>
            ${weaponInfo(id, this.run?.implants, this.run?.gunVariants[i])}
            <p>${gun.description}</p></div>`;
        }).join('')}</div>
        <section data-sheet="mods" hidden>${cyberSummary(run.cyber)}
        <div class="inventory-list">${[...this.run.implants].map(id => `<div><b class="gear-label" style="color:${implants[id].color}">${gearIcon(`implant-${id}`)}${implants[id].name}</b><span>${implants[id].text}</span></div>`).join('') || '<p>Импланты пока не установлены.</p>'}</div></section>
        <section data-sheet="diver" hidden>${fieldLog(run)}</section>${close}`);
      const tabs = this.modal.querySelectorAll<HTMLButtonElement>('[data-gear]');
      for (const tab of tabs) tab.addEventListener('click', () => {
        tabs.forEach(option => option.setAttribute('aria-pressed', String(option === tab)));
        this.modal.querySelectorAll<HTMLElement>('[data-sheet]').forEach(sheet => sheet.hidden = sheet.dataset.sheet !== tab.dataset.gear);
        this.scrollArea.scrollTop = 0;
      });
      this.run.portrait(this.modal.querySelector<HTMLCanvasElement>('.reef-model canvas')!);
    }
  }

  toggle(command: Command) {
    if (command === 'debug') {
      this.settings.debug = !this.settings.debug;
      saveSettings(this.settings);
      return;
    }
    if (this.result) return;
    if (command === 'pause') {
      if (this.panel) this.close();
      else this.show('pause');
    }
    if (command === 'map' || command === 'inventory') {
      if (this.panel === command) this.close();
      else if (!this.panel) this.show(command);
    }
  }

  private close() {
    if (this.panel === 'loading') { this.hidePanel(); return; }
    if (this.panel === 'offline') this.setExited(false);
    if (this.panel === 'name-profile') { this.show('create-profile'); return; }
    if (this.panel === 'weapon-compare' && this.cancelComparison) {
      const back = this.cancelComparison;
      this.cancelComparison = undefined;
      this.panel = undefined;
      back();
      return;
    }
    if (this.panel === 'backup-confirm') {
      this.backup = undefined;
      this.preferenceTab = 'files';
      this.show('settings');
      return;
    }
    if (this.panel === 'replace-run' || this.panel === 'new-line') {
      const planned = this.pendingLaunch;
      this.pendingLaunch = undefined;
      if (planned) { this.show('expeditions'); return; }
    }
    if (this.panel === 'finale' && this.finaleScene) { this.finaleScene.back(); return; }
    if (this.panel === 'dialogue' && this.dialogueEnd) {
      if (!this.dialogueRequired) this.dialogueEnd(false);
      return;
    }
    if (this.trail.length) this.restoreParent();
    else this.hidePanel();
  }

  private get scrollArea() {
    return this.modal.querySelector<HTMLElement>(':scope > .panel-body') ?? this.modal;
  }

  private remember(focus: string) {
    if (!this.panel) return;
    this.trail.push({ panel: this.panel, focus, scroll: this.scrollArea.scrollTop,
      expanded: Array.from(this.modal.querySelectorAll('details'), d => d.open) });
  }

  private navigate(target: Panel) {
    if (target === this.panel) return;
    const at = this.trail.findIndex(entry => entry.panel === target);
    if (at >= 0) {
      this.trail.length = at + 1;
      this.restoreParent();
      return;
    }
    if (this.panel && this.panel !== 'result') this.remember(target);
    this.show(target);
  }

  private restoreParent() {
    const parent = this.trail.pop()!;
    if (parent.panel === 'bunk') this.bunk(this.diaryPage);
    else this.show(parent.panel);
    this.modal.querySelectorAll('details').forEach((el,i) => el.open = parent.expanded[i] ?? el.open);
    this.scrollArea.scrollTop = parent.scroll;
    this.modal.querySelector<HTMLElement>('[data-action="'+parent.focus+'"]')?.focus({ preventScroll:true });
  }

  // Keep the action row outside the scrollport, even on a short landscape phone.
  private dockActions(panel: Panel) {
    const footer = this.modal.lastElementChild;
    const dock: Panel[] = ['cassette','wardrobe','create-profile','load-profile','name-profile','statistics','history','endings','archive','story','credits','commons','loadout',
      'workshop','expeditions','settings','keys','pad','guidebook','inventory','merchant','evacuation','result','replace-run','backup-confirm','new-line',
      'clinic','implants','weapon-compare','expedition-event','bunk','album','trophies','keepsakes'];
    const enabled = dock.includes(panel) && !!footer?.matches('.dialog-actions,.event-footer,button[data-action="close"]');
    this.modal.classList.toggle('docked', enabled);
    if (!enabled || !footer) return;
    const body = document.createElement('div');
    body.className = 'panel-body';
    while (this.modal.firstChild && this.modal.firstChild !== footer) body.append(this.modal.firstChild);
    this.modal.prepend(body);
    if (panel === 'settings') this.modal.prepend(body.querySelector('.settings-head')!);
    if (panel === 'inventory') this.modal.prepend(body.querySelector('h2')!, body.querySelector('nav')!);
    footer.classList.add('panel-footer');
  }

  private open(panel: Panel, markup: string, preserveScroll = this.panel === panel) {
    if (this.modal.parentElement!.hidden && document.activeElement instanceof HTMLElement) {
      this.focusBeforePanel = document.activeElement;
    }
    const scroll = preserveScroll ? this.scrollArea.scrollTop : 0;
    this.modalPresses.clear();
    this.waitingKey = undefined;
    this.panel = panel;
    this.clearTip();
    this.run?.setPaused(true);
    this.menu.inert = true;
    this.hud.inert = true;
    this.modal.dataset.panel = panel;
    this.modal.classList.toggle('title-panel', !this.menu.hidden || this.atHome || !!this.run?.trial);
    this.modal.innerHTML = markup;
    if (this.stats.look > 5 && !['create-profile','load-profile','name-profile'].includes(panel)) {
      // Only authored text nodes. Profile names, links and data attributes stay untouched.
      const nodes = document.createTreeWalker(this.modal, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode as Text;
        const adapted = heroText(node.data,this.stats.look);
        if (adapted !== node.data) node.data = adapted;
      }
    }
    this.dockActions(panel);
    this.modal.querySelector('h2')!.id = 'dialog-title';
    this.modal.parentElement!.hidden = false;
    this.root.classList.add('panel-open');
    const focus = [...this.modal.querySelectorAll<HTMLElement>('button:enabled, select:enabled, summary')]
      .find(control => control.getClientRects().length);
    const safe = panel === 'exit' || panel === 'name-profile' || panel === 'evacuation' || panel === 'new-line' || panel === 'replace-run' || panel === 'merchant';
    (safe ? this.modal.querySelector<HTMLElement>('[data-action="close"]') : focus)?.focus({ preventScroll: true });
    this.scrollArea.scrollTop = scroll;
  }

  private transfer(from: BiomeId, to: BiomeId, descend: () => void) {
    // Keep the existing evacuation pause and save until the transfer finishes.
    const target = biomes[to];
    this.modal.innerHTML = `<section class="depth-transfer" data-destination="${to}">
      <div class="lift-shaft" aria-hidden="true"></div>
      <div class="lift-readout">
        <div class="lift-route">${biomes[from].name} &nbsp; ${biomes[from].depth} &nbsp; ↓</div>
        <strong>${target.depth}</strong>
        <h2 id="dialog-title">${target.name}</h2>
        <div class="lift-rail" aria-hidden="true">${Object.values(biomes).map(b =>
          `<i class="${b === target ? 'destination' : b === biomes[from] ? 'departing' : ''}"></i>`).join('')}</div>
      </div>
      <button type="button">Пропустить</button>
    </section>`;
    const overlay = this.modal.querySelector<HTMLElement>('.depth-transfer')!;
    const skip = overlay.querySelector('button')!;
    const finish = () => {
      window.clearTimeout(timer);
      if (!overlay.isConnected || this.modal.parentElement!.hidden || skip.disabled) return;
      skip.disabled = true;
      descend();
    };
    const timer = window.setTimeout(finish, 1950);
    skip.addEventListener('click', finish, {once:true});
    skip.focus({preventScroll:true});
  }

  private hidePanel() {
    this.pendingScene = undefined;
    this.selectedProfile = undefined;
    this.trail.length = 0;
    this.modalPresses.clear();
    this.waitingKey = undefined;
    this.cancelComparison = undefined;
    this.panel = undefined;
    this.modal.parentElement!.hidden = true;
    this.root.classList.remove('panel-open');
    this.menu.inert = false;
    this.hud.inert = false;
    this.run?.setPaused(false);
    this.focusBeforePanel?.focus({ preventScroll: true });
    this.focusBeforePanel = undefined;
  }
}
