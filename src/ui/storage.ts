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

export interface Settings extends Mix { shake: boolean; effects: EffectsLevel; quality: 'full' | 'light'; art: 'authored' | 'classic'; debug: boolean }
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

const settings: Settings = { ...DEFAULT_MIX, shake: true, effects: 'balanced', quality: 'full', art: 'authored', debug: false };
const initialStats: Stats = {
  runs: 0, wins: 0, evacuations: 0, cores: 0, kills: 0, best: 0,
  starter: 'standard', unlockedStarters: [], activeRun: null, history: [], records: [], story: emptyStory(), endings: [], nextLine: false, career: emptyCareer
};

function read<T extends object>(key: string, defaults: T): T {
  try {
    const raw = localStorage.getItem('neon-dive.' + key);
    if (!raw) return { ...defaults };
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return { ...defaults };
    const result = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      const value = (saved as T)[key];
      if (typeof value === typeof defaults[key]) result[key] = value;
    }
    return result;
  } catch {
    return { ...defaults };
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

export function loadSettings() {
  const { volume, ...saved } = read('settings', { ...settings, volume: NaN, sfx: NaN, music: NaN, ambience: NaN });
  for (const bus of ['music', 'sfx', 'ambience'] as const) {
    const fallback = volume === 0 ? 0 : bus === 'sfx' && Number.isFinite(volume) ? volume : DEFAULT_MIX[bus];
    const value = Number.isFinite(saved[bus]) ? saved[bus] : fallback;
    saved[bus] = Math.max(0, Math.min(1, value));
  }
  if (saved.effects !== 'reduced' && saved.effects !== 'full') saved.effects = 'balanced';
  if (saved.art !== 'classic') saved.art = 'authored';
  if (saved.quality !== 'light') saved.quality = 'full';
  return saved;
}
export function loadStats(fallback = initialStats): Stats {
  const saved = unsaved.has(fallback) ? fallback : read('stats', fallback);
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
