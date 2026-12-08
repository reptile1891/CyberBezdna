export interface Settings { volume: number; shake: boolean; quality: 'full' | 'light'; debug: boolean }
export interface Stats {
  runs: number;
  wins: number;
  evacuations: number;
  cores: number;
  kills: number;
  best: number;
}

const settings: Settings = { volume: 0.45, shake: true, quality: 'full', debug: false };
const stats: Stats = { runs: 0, wins: 0, evacuations: 0, cores: 0, kills: 0, best: 0 };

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
  if (saved.quality !== 'light') saved.quality = 'full';
  return saved;
}
export const loadStats = () => read('stats', stats);
export const saveSettings = (value: Settings) => write('settings', value);
export const saveStats = (value: Stats) => write('stats', value);
