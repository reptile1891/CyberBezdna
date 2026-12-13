import { readLook } from '../game/identity';
import { emptyLeads, validLeads, type Leads } from '../game/data/leads';
import { readRoom, type RoomStyle } from '../game/data/room';
import { validCity, type City } from '../game/city';
import { lineIds } from '../game/data/metro-lines';
import type { CrewId } from '../game/data/shelter-story';
import { readResidents, type ResidentsLog } from '../game/data/residents';
import { lessonLength } from '../game/entry-guide';
import { isTip } from '../game/mechanics-guide';
import type { TipId } from '../game/mechanics-guide';
import { bounded, defaultKeys, defaultTouch, readKeys, readTouch } from '../game/input-settings';
import type { KeyBindings, TouchOptions } from '../game/input-settings';
import { emptyCareer, readCareer } from './career';
import type { Career } from './career';
import { isEndingId } from '../game/data/finales';
import type { EndingId } from '../game/data/finales';
import { emptyStory, readStory } from './story-state';
import type { StoryState } from './story-state';
import { DEFAULT_MIX } from '../game/audio';
import type { Mix } from '../game/audio';
import type { EffectsLevel } from '../game/fx';
import { isRecordId } from '../game/data/records';
import type { RecordId } from '../game/data/records';
import { isRunRecord, readCheckpoint } from '../game/checkpoint';
import type { RunCheckpoint, RunRecord } from '../game/checkpoint';
import { isUnlockableStarter, starterCosts } from '../game/catalog';
import type { Starter, UnlockableStarter } from '../game/catalog';

export interface Settings extends Mix {
  hints: boolean; shake: boolean; flashes: boolean; vibration: boolean; effects: EffectsLevel;
  quality: 'full' | 'light'; art: 'authored' | 'classic'; debug: boolean;
  uiScale: number; textSize: number; keys: KeyBindings; touch: TouchOptions;
}
export interface Stats {
  look: number;
  leads: Leads;
  playerName?: string;
  profileId?: string;
  savedAt?: number;
  runs: number;
  wins: number;
  evacuations: number;
  cores: number;
  kills: number;
  best: number;
  starter: Starter;
  unlockedStarters: UnlockableStarter[];
  activeRun: RunCheckpoint | null;
  city?: City;
  history: RunRecord[];
  records: RecordId[];
  story: StoryState;
  endings: EndingId[];
  nextLine: boolean;
  tipsSeen: TipId[];
  lessonProgress: number;
  career: Career;
  residents: ResidentsLog;
  room:RoomStyle;
  pinnedPhoto?: string;
  errands:Partial<Record<CrewId,'waiting'|'read'>>;
}

export const HISTORY_LIMIT = 20;

const settings: Settings = {
  ...DEFAULT_MIX, hints: true, shake: true, flashes: true, vibration: false, effects: 'balanced',
  quality: 'full', art: 'authored', debug: false, uiScale: 100, textSize: 100, keys: defaultKeys(), touch: defaultTouch()
};
const initialStats: Stats = {
  look: 1,
  leads:emptyLeads(),
  room:readRoom(null,0),
  runs: 0, wins: 0, evacuations: 0, cores: 0, kills: 0, best: 0,
  starter: 'standard', unlockedStarters: [], activeRun: null, history: [], records: [], story: emptyStory(), endings: [], nextLine: false, tipsSeen: [], lessonProgress: 0, career: emptyCareer, residents: {}, errands: {}
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function merge<T extends object>(saved: unknown, defaults: T): T {
  const result = { ...defaults };
  if (!isObject(saved)) return result;
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    const value = saved[key];
    if (typeof value === typeof defaults[key]) result[key] = value as T[typeof key];
  }
  return result;
}

export const slotNumbers = [1,2,3] as const;
export type Slot = typeof slotNumbers[number];
// Keep the original key for the first player, including older single-file builds.
const statsKey = (slot:Slot) => slot === 1 ? 'neon-dive.stats' : 'neon-dive.stats.' + slot;
function lastSlot(): Slot {
  try {
    const last = Number(localStorage.getItem('neon-dive.slot'));
    if ((last === 2 || last === 3) && localStorage.getItem(statsKey(last))) return last;
  } catch { /* readValue reports the storage error */ }
  return 1;
}
// Bind to this tab until an explicit selection. Another tab can use another player.
let activeSlot = lastSlot();
export const currentSlot = () => activeSlot;
type StorageKey = 'settings' | 'stats';
const storageKey = (key:StorageKey, slot = activeSlot) => key === 'stats' ? statsKey(slot) : 'neon-dive.settings';
type StorageIssue = 'blocked' | 'quota' | 'corrupt' | 'replaced';
const readIssues = new Map<StorageKey, StorageIssue>();
const writeIssues = new Map<StorageKey, StorageIssue>();
export const storageEvents = new EventTarget();

function noteStorage(issues: Map<StorageKey, StorageIssue>, key: StorageKey, issue?: StorageIssue) {
  if (issues.get(key) === issue) return;
  if (issue) issues.set(key, issue);
  else issues.delete(key);
  storageEvents.dispatchEvent(new Event('change'));
}

export function storageMessage() {
  const writeIssue = writeIssues.get('stats') ?? writeIssues.get('settings');
  if (writeIssue === 'replaced') return 'Слот заменён в другой вкладке. Сохрани свою игру в файл и перезагрузи страницу.';
  if (writeIssue) {
    const subject = writeIssues.has('stats') ? 'Прогресс' : 'Настройки';
    return (writeIssue === 'quota' ? 'Хранилище браузера заполнено. ' : 'Запись в хранилище браузера недоступна. ') +
      subject + ' пока есть в открытой вкладке. Можно выгрузить копию в «Настройки → Сохранения».';
  }
  if ([...readIssues.values()].includes('blocked')) return 'Браузер заблокировал чтение сохранения. Проверь разрешения сайта.';
  if (readIssues.has('stats')) return 'Часть сохранения повреждена. Загружен доступный прогресс. Резервную копию можно импортировать в настройках.';
  if (readIssues.has('settings')) return 'Настройки повреждены. Загружены стандартные значения.';
  return '';
}

function readValue(key: StorageKey) {
  let raw: string | null;
  try {
    raw = localStorage.getItem(storageKey(key));
  } catch {
    noteStorage(readIssues, key, 'blocked');
    return undefined;
  }
  try {
    const value: unknown = raw === null ? {} : JSON.parse(raw);
    if (!isObject(value)) throw new TypeError('Invalid storage value');
    noteStorage(readIssues, key, undefined);
    return value;
  } catch {
    noteStorage(readIssues, key, 'corrupt');
    return undefined;
  }
}

function write(key: StorageKey, value: Settings | Stats, slot = activeSlot) {
  try {
    if (key === 'stats') (value as Stats).savedAt = Date.now();
    localStorage.setItem(storageKey(key,slot), JSON.stringify(value));
  } catch (error) {
    noteStorage(writeIssues, key, error instanceof DOMException && error.name === 'QuotaExceededError' ? 'quota' : 'blocked');
    return false;
  }
  noteStorage(readIssues, key, undefined);
  noteStorage(writeIssues, key, undefined);
  return true;
}

// Keep the live profile coherent when storage can be read but temporarily refuses writes.
const unsaved = new WeakSet<Stats>();

function settingsFrom(value: unknown): Settings {
  const { volume, ...saved } = merge(value, { ...settings, volume: NaN, sfx: NaN, music: NaN, ambience: NaN });
  for (const bus of ['music', 'sfx', 'ambience'] as const) {
    const fallback = volume === 0 ? 0 : bus === 'sfx' && Number.isFinite(volume) ? volume : DEFAULT_MIX[bus];
    const value = Number.isFinite(saved[bus]) ? saved[bus] : fallback;
    saved[bus] = Math.max(0, Math.min(1, value));
  }
  if (saved.output !== 'headphones' && saved.output !== 'phone') saved.output = 'speakers';
  if (saved.effects !== 'reduced' && saved.effects !== 'full') saved.effects = 'balanced';
  if (saved.art !== 'classic') saved.art = 'authored';
  if (saved.quality !== 'light') saved.quality = 'full';
  saved.uiScale = bounded(saved.uiScale, 85, 125, 100);
  saved.textSize = bounded(saved.textSize, 90, 130, 100);
  saved.keys = readKeys(saved.keys);
  saved.touch = readTouch(saved.touch);
  return saved;
}
export function loadSettings() { return settingsFrom(readValue('settings')); }

export function loadStats(fallback = initialStats): Stats {
  const pending = unsaved.has(fallback);
  const stored = readValue('stats');
  const value = pending ? fallback : stored;
  if (fallback !== initialStats && stored && stored.profileId !== fallback.profileId) {
    noteStorage(writeIssues, 'stats', 'replaced');
    unsaved.add(fallback);
    return statsFrom(fallback);
  }
  const profile = statsFrom(value, fallback);
  if (!pending && value?.activeRun && !profile.activeRun) noteStorage(readIssues, 'stats', 'corrupt');
  return profile;
}

function statsFrom(value: unknown, fallback = initialStats): Stats {
  const saved = merge(value, fallback);
  // Optional fields are not present in the default profile used by merge().
  const city=isObject(value) ? value.city as City|undefined : undefined;
  const unlockedStarters = Array.isArray(saved.unlockedStarters)
    ? [...new Set(saved.unlockedStarters.filter(isUnlockableStarter))]
    : [];
  const starter = isUnlockableStarter(saved.starter) && unlockedStarters.includes(saved.starter)
    ? saved.starter : 'standard';
  const cores = Number.isFinite(saved.cores) ? Math.max(0, Math.floor(saved.cores)) : 0;
  const history = Array.isArray(saved.history) ? saved.history.filter(isRunRecord).slice(0, HISTORY_LIMIT) : [];
  const records = Array.isArray(saved.records) ? [...new Set(saved.records.filter(isRecordId))] : [];
  const endings = [...new Set([...(Array.isArray(saved.endings) ? saved.endings : []), ...history.map(run => run.finale)]
    .filter(isEndingId))];
  for (const key of ['runs', 'wins', 'evacuations', 'kills'] as const) {
    if (!count(saved[key])) saved[key] = 0;
  }
  if (!Number.isFinite(saved.best) || saved.best < 0) saved.best = 0;
  // 0.9.20 counted emptying an entire magazine as lesson step five.
  const legacyStep = isObject(value) && typeof value.lessonProgress !== 'number'
    ? Math.floor(bounded(value.lessonStep, -1, lessonLength + 1, 0)) : undefined;
  const lessonProgress = legacyStep === undefined ? saved.lessonProgress : legacyStep > 4 ? legacyStep - 1 : legacyStep;
  const activeRun = readCheckpoint(saved.activeRun);
  const career = readCareer(saved.career, history);
  if (activeRun) career.testedImplants = [...new Set([...career.testedImplants, ...activeRun.combat.implants])];
  const source = isObject(value) ? value : fallback;
  return { ...saved,
    look: readLook(source.look),
    leads:validLeads(saved.leads) ? structuredClone(saved.leads) : emptyLeads(),
    playerName: cleanName(source.playerName),
    profileId: typeof source.profileId === 'string' ? source.profileId : undefined,
    savedAt: count(source.savedAt) && source.savedAt < 8640000000000000 ? source.savedAt : undefined,
    city:city && validCity(city) ? city : undefined, cores, starter, unlockedStarters, history, records, endings,
    lessonProgress: Math.floor(bounded(lessonProgress, -1, lessonLength, 0)),
    tipsSeen: Array.isArray(saved.tipsSeen) ? [...new Set(saved.tipsSeen.filter(isTip))] : [],
    errands: Object.fromEntries(lineIds.filter(id=>saved.errands?.[id]==='waiting' || saved.errands?.[id]==='read')
      .map(id=>[id,saved.errands[id]])),
    room:readRoom(saved.room,career.deepest),
    pinnedPhoto: typeof saved.pinnedPhoto==='string' && saved.pinnedPhoto.length<32 ? saved.pinnedPhoto : undefined,
    residents: readResidents(saved.residents,saved.wins+saved.evacuations),
    career, story: readStory(saved.story), activeRun };
}

function cleanName(value:unknown) {
  return typeof value === 'string' ? value.replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,16) : '';
}

export function playerLabel(stats:Stats,slot:Slot) {
  return stats.playerName || 'Игрок ' + slot;
}

export function inspectSlot(slot:Slot) {
  let raw:string|null;
  try { raw = localStorage.getItem(statsKey(slot)); }
  catch { return {slot,raw:undefined}; }
  if (raw === null) return {slot,raw};
  try {
    const data:unknown = JSON.parse(raw);
    if (isObject(data)) {
      const stats = statsFrom(data);
      if (!data.activeRun || stats.activeRun) return {slot,raw,stats};
    }
  } catch { /* A broken slot is occupied. Never silently replace it. */ }
  return {slot,raw};
}
export type SlotEntry = ReturnType<typeof inspectSlot>;

export function canLeaveProfile(profile:Stats) {
  return !unsaved.has(profile) || updateStats(profile,()=>{}).saved;
}

function freshId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

export function selectProfile(profile:Stats,entry:SlotEntry,newName?:string,look = 1) {
  if (!canLeaveProfile(profile)) return 'Сначала выгрузи копию текущей игры и освободи место в браузере.';
  const {slot,raw,stats} = inspectSlot(entry.slot);
  if (raw === undefined) return 'Нет доступа к хранилищу браузера.';
  let selected = stats;
  if (newName !== undefined) {
    // The slot could have been updated since the overwrite warning opened.
    if (raw !== entry.raw) return 'Слот изменился. Открой список заново.';
    selected = statsFrom({playerName:cleanName(newName) || 'Риф',profileId:freshId(),look:readLook(look)});
    if (!write('stats',selected,slot)) return 'Не удалось создать игру. Проверь свободное место.';
  }
  if (!selected) return 'Сохранение недоступно. Проверь резервную копию.';
  activeSlot = slot;
  try { localStorage.setItem('neon-dive.slot', String(slot)); }
  catch { /* Only the last selection is optional. The profile is already saved. */ }
  noteStorage(readIssues,'stats');
  Object.assign(profile,selected);
  return '';
}

export const saveSettings = (value: Settings) => write('settings', value);

export function updateStats<T>(profile: Stats, change: (latest: Stats) => T) {
  const latest = loadStats(profile);
  if (!latest.career.boardSeed) latest.career.boardSeed = (Math.random() * 0xffffffff) >>> 0 || 1;
  const value = change(latest);
  const saved = writeIssues.get('stats') !== 'replaced' && write('stats', latest);
  if (saved) unsaved.delete(profile);
  else unsaved.add(profile);
  Object.assign(profile, latest);
  return { value, saved };
}

export function selectStarter(profile: Stats, starter: Starter) {
  updateStats(profile, latest => {
    if (starter !== 'standard' && !latest.unlockedStarters.includes(starter)) {
      const cost = starterCosts[starter];
      if (latest.cores < cost) return;
      latest.cores -= cost;
      latest.unlockedStarters.push(starter);
    }
    latest.starter = starter;
  });
}

export type Backup = { game: 'neon-dive'; format: 1; savedAt: number; stats: Stats; settings: Settings };
export const BACKUP_LIMIT = 4 * 1024 * 1024;

export function makeBackup(profile: Stats, settings: Settings): Backup {
  return { game: 'neon-dive', format: 1, savedAt: Date.now(), stats: loadStats(profile), settings: settingsFrom(settings) };
}

export function parseBackup(text: string): Backup | null {
  try {
    if (text.length > BACKUP_LIMIT) return null;
    const value: unknown = JSON.parse(text);
    if (!isObject(value) || value.game !== 'neon-dive' || value.format !== 1 || !count(value.savedAt) ||
        value.savedAt >= 8640000000000000 || !isObject(value.stats) || !isObject(value.settings)) return null;
    const profile = value.stats;
    if (!['runs', 'wins', 'evacuations', 'cores', 'kills'].every(key => count(profile[key])) ||
        (profile.leads!==undefined && !validLeads(profile.leads as Leads)) || (profile.city!==undefined && !validCity(profile.city as City)) || !Array.isArray(profile.history) || profile.history.length > HISTORY_LIMIT || !profile.history.every(isRunRecord) ||
        !Array.isArray(profile.records) || !profile.records.every(isRecordId) ||
        !Array.isArray(profile.unlockedStarters) || !profile.unlockedStarters.every(isUnlockableStarter) ||
        !isObject(profile.story) || !Array.isArray(profile.endings) || !profile.endings.every(isEndingId) ||
        (profile.activeRun !== null && !readCheckpoint(profile.activeRun))) return null;
    return { game: 'neon-dive', format: 1, savedAt: value.savedAt,
      stats: statsFrom(profile), settings: settingsFrom(value.settings) };
  } catch {
    return null;
  }
}

export function replaceBackup(backup: Backup, profile: Stats, prefs: Settings) {
  // Save the settings first so a failure writing the larger profile can be rolled back.
  let previous: string | null;
  try {
    previous = localStorage.getItem('neon-dive.settings');
  } catch {
    noteStorage(writeIssues, 'settings', 'blocked');
    return false;
  }
  if (!write('settings', backup.settings)) return false;
  const restored = { ...backup.stats, profileId:freshId() };
  if (!write('stats', restored)) {
    try {
      if (previous === null) localStorage.removeItem('neon-dive.settings');
      else localStorage.setItem('neon-dive.settings', previous);
    } catch { /* The browser may have disabled writes during import. */ }
    return false;
  }
  unsaved.delete(profile);
  Object.assign(profile, restored);
  Object.assign(prefs, backup.settings);
  return true;
}
