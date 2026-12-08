import type { EffectsLevel } from '../game/fx';
import { isRecordId } from '../game/data/records';
import type { RecordId } from '../game/data/records';
import { isRunRecord, readCheckpoint } from '../game/checkpoint';
import type { RunCheckpoint, RunRecord } from '../game/checkpoint';
import { isUnlockableStarter, starterCosts } from '../game/catalog';
import type { Starter, UnlockableStarter } from '../game/catalog';

export interface Settings { volume: number; shake: boolean; effects: EffectsLevel; quality: 'full' | 'light'; debug: boolean }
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
}

export const HISTORY_LIMIT = 20;

const settings: Settings = { volume: 0.45, shake: true, effects: 'balanced', quality: 'full', debug: false };
const initialStats: Stats = {
  runs: 0, wins: 0, evacuations: 0, cores: 0, kills: 0, best: 0,
  starter: 'standard', unlockedStarters: [], activeRun: null, history: [], records: []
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
  try { localStorage.setItem('neon-dive.' + key, JSON.stringify(value)); } catch {}
}

export function loadSettings() {
  const saved = read('settings', settings);
  saved.volume = Math.max(0, Math.min(1, saved.volume));
  if (saved.effects !== 'reduced' && saved.effects !== 'full') saved.effects = 'balanced';
  if (saved.quality !== 'light') saved.quality = 'full';
  return saved;
}
export function loadStats(fallback = initialStats): Stats {
  const saved = read('stats', fallback);
  const unlockedStarters = Array.isArray(saved.unlockedStarters)
    ? [...new Set(saved.unlockedStarters.filter(isUnlockableStarter))]
    : [];
  const starter = isUnlockableStarter(saved.starter) && unlockedStarters.includes(saved.starter)
    ? saved.starter : 'standard';
  const cores = Number.isFinite(saved.cores) ? Math.max(0, Math.floor(saved.cores)) : 0;
  const history = Array.isArray(saved.history) ? saved.history.filter(isRunRecord).slice(0, HISTORY_LIMIT) : [];
  const records = Array.isArray(saved.records) ? [...new Set(saved.records.filter(isRecordId))] : [];
  return { ...saved, cores, starter, unlockedStarters, history, records, activeRun: readCheckpoint(saved.activeRun) };
}

export const saveSettings = (value: Settings) => write('settings', value);

export function updateStats(profile: Stats, change: (latest: Stats) => void) {
  const latest = loadStats(profile);
  change(latest);
  write('stats', latest);
  Object.assign(profile, latest);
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
