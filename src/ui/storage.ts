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
  shake: boolean; flashes: boolean; vibration: boolean; effects: EffectsLevel;
  quality: 'full' | 'light'; art: 'authored' | 'classic'; debug: boolean;
  uiScale: number; textSize: number; keys: KeyBindings; touch: TouchOptions;
}
export interface Stats {
  runs: number;
  wins: number;
  evacuations: number;
  cores: number;
  kills: number;
  best: number;
  starter: Starter;
  unlockedStarters: UnlockableStarter[];
  activeRun: RunCheckpoint | null;
  history: RunRecord[];
  records: RecordId[];
  story: StoryState;
  endings: EndingId[];
  nextLine: boolean;
  career: Career;
}

export const HISTORY_LIMIT = 20;

const settings: Settings = {
  ...DEFAULT_MIX, shake: true, flashes: true, vibration: false, effects: 'balanced',
  quality: 'full', art: 'authored', debug: false, uiScale: 100, textSize: 100, keys: defaultKeys(), touch: defaultTouch()
};
const initialStats: Stats = {
  runs: 0, wins: 0, evacuations: 0, cores: 0, kills: 0, best: 0,
  starter: 'standard', unlockedStarters: [], activeRun: null, history: [], records: [], story: emptyStory(), endings: [], nextLine: false, career: emptyCareer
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

function readValue(key: string) {
  try {
    const raw = localStorage.getItem('neon-dive.' + key);
    return raw ? JSON.parse(raw) as unknown : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: Settings | Stats) {
  try {
    localStorage.setItem('neon-dive.' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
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
  return statsFrom(unsaved.has(fallback) ? fallback : readValue('stats'), fallback);
}

function statsFrom(value: unknown, fallback = initialStats): Stats {
  const saved = merge(value, fallback);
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
  return { ...saved, cores, starter, unlockedStarters, history, records, endings,
    career: readCareer(saved.career, history), story: readStory(saved.story), activeRun: readCheckpoint(saved.activeRun) };
}

export const saveSettings = (value: Settings) => write('settings', value);

export function updateStats<T>(profile: Stats, change: (latest: Stats) => T) {
  const latest = loadStats(profile);
  if (!latest.career.boardSeed) latest.career.boardSeed = (Math.random() * 0xffffffff) >>> 0 || 1;
  const value = change(latest);
  const saved = write('stats', latest);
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
        !Array.isArray(profile.history) || profile.history.length > HISTORY_LIMIT || !profile.history.every(isRunRecord) ||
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
    localStorage.setItem('neon-dive.settings', JSON.stringify(backup.settings));
  } catch {
    return false;
  }
  if (!write('stats', backup.stats)) {
    try {
      if (previous === null) localStorage.removeItem('neon-dive.settings');
      else localStorage.setItem('neon-dive.settings', previous);
    } catch { /* The browser may have disabled writes during import. */ }
    return false;
  }
  unsaved.delete(profile);
  Object.assign(profile, backup.stats);
  Object.assign(prefs, backup.settings);
  return true;
}
