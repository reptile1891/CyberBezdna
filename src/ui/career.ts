import { implants, weapons } from '../game/catalog';
import type { ImplantId, WeaponId } from '../game/catalog';
import type { BiomeId } from '../game/biomes';
import { depthOf, depths, isCondition } from '../game/expedition';
import type { ConditionId, ExpeditionProgress } from '../game/expedition';
import type { RunRecord, RunOutcome } from '../game/checkpoint';
import type { Stats } from './storage';

const achievements = {
  return: ['Первый возврат', 'Успешно вернуться на поверхность.'],
  archive: ['Между стенами', 'Забрать ядро из тайного сектора.'],
  sectors: ['За рамкой карты', 'Исследовать четыре необязательных сектора за одну экспедицию.'],
  events: ['Частота бедствия', 'Разрешить два события за экспедицию.'],
  elite: ['Снять дозор', 'Уничтожить элитную цель.'],
  warden: ['Последний пост', 'Победить Смотрителя.'],
  butcher: ['Чистая операционная', 'Победить Мясника.'],
  architect: ['Конец смены', 'Победить Архитектора.'],
  matriarch: ['Обрыв пищевой цепи', 'Победить Матриарха.'],
  chorus: ['Мёртвый эфир', 'Победить ХОР.'],
  core: ['У сердца', 'Отключить стража Нулевого уровня.'],
  archiveVoice: ['Не только помехи', 'Собрать шесть сюжетных находок.'],
  ending: ['Ответ Лиде', 'Дойти до решения у ядра.'],
  everyEnding: ['Три линии', 'Увидеть все три сюжетных финала.'],
  contract: ['Печать Киры', 'Сдать первый контракт.'],
  clean: ['Без помех', 'Победить босса с тремя имплантами или больше, сохранив стабильный контур, и вернуться.'],
  overload: ['На красной черте', 'Победить босса, дойти до критической перегрузки и вернуться за один забег.'],
  condition: ['Осложнения приняты', 'Завершить усложнённую экспедицию.'],
  storm: ['Громоотвод', 'Пройти «Кибернетическую бурю» с нестабильной или критической нагрузкой.'],
  dive: ['Срез маршрута', 'Выиграть глубинную вылазку.'],
  deepRisk: ['Здесь остаются немногие', 'Выиграть вылазку на −06 с контрактом и особым условием.']
} as const;
type Achievement = keyof typeof achievements;
export { achievements };

export type Career = {
  bestKills: number;
  bestHaul: number;
  boardSeed: number;
  deepest: number;
  bosses: number;
  grossCores: number;
  contracts: number;
  conditions: Partial<Record<ConditionId, number>>;
  testedImplants: ImplantId[];
  shots: Partial<Record<WeaponId, number>>;
  bestReturn: number;
  bestCampaign: number;
  bestDives: Partial<Record<BiomeId, number>>;
  badges: Achievement[];
};

export const emptyCareer: Career = {
  bestKills: 0, bestHaul: 0,
  boardSeed: 0, deepest: 0, bosses: 0, grossCores: 0, contracts: 0,
  conditions: {}, testedImplants: [], shots: {}, bestReturn: 0, bestCampaign: 0, bestDives: {}, badges: []
};

const known = (obj: object, key: unknown) => typeof key === 'string' && Object.hasOwn(obj, key);
const count = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : 0;
const time = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const best = (a: number, b: number) => !a ? b : b ? Math.min(a, b) : a;
const entries = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];

export function readCareer(value: Career | null, history: RunRecord[]): Career {
  const historical = !value || !value.boardSeed;
  const prior = historical ? history : [];
  return {
    bestKills: Math.max(count(value?.bestKills), ...history.map(run => run.kills)),
    bestHaul: count(value?.bestHaul),
    boardSeed: count(value?.boardSeed) >>> 0,
    deepest: Math.min(depths.length, Math.max(count(value?.deepest), ...prior.map(r => depthOf(r.biome ?? 'metro')))),
    bosses: historical ? prior.reduce((total, r) => total + Math.max(0, depthOf(r.biome ?? 'metro') - 1) + Number(r.outcome === 'victory'), 0) : count(value?.bosses),
    grossCores: historical ? prior.reduce((total, r) => total + r.secured, 0) : count(value?.grossCores),
    contracts: count(value?.contracts),
    conditions: Object.fromEntries(entries(value?.conditions).filter(([id]) => isCondition(id)).map(([id, n]) => [id, count(n)])),
    testedImplants: Array.isArray(value?.testedImplants)
      ? [...new Set(value.testedImplants.filter(key => known(implants, key)))] : [],
    shots: Object.fromEntries(entries(value?.shots).filter(([id]) => known(weapons, id)).map(([id, n]) => [id, count(n)])),
    bestReturn: prior.filter(r => r.secured > 0 && (r.outcome === 'evacuation' || r.outcome === 'victory')).reduce((n, r) => best(n, r.elapsed), time(value?.bestReturn)),
    bestCampaign: prior.filter(r => r.finale && r.finale !== 'surface-return').reduce((n, r) => best(n, r.elapsed), time(value?.bestCampaign)),
    bestDives: Object.fromEntries(entries(value?.bestDives).filter(([id]) => depths.some(biome => biome === id)).map(([id, n]) => [id, time(n)])),
    badges: Array.isArray(value?.badges) ? [...new Set(value.badges.filter(id => known(achievements, id)))] : []
  };
}

export const hasReturned = (stats: Stats) => stats.evacuations > 0 || stats.wins > 0;
export const hasEnding = (stats: Stats) => stats.endings.length > 0;
const bossBadges = ['warden', 'butcher', 'architect', 'matriarch', 'chorus', 'core'] as const;

export function badges(stats: Stats) {
  const earned = new Set(stats.career.badges);
  if (hasReturned(stats)) earned.add('return');
  if (hasEnding(stats)) {
    earned.add('ending');
    for (const id of bossBadges) earned.add(id);
  }
  if (stats.endings.length === 3) earned.add('everyEnding');
  if (stats.records.length >= 6) earned.add('archiveVoice');
  if (stats.career.contracts) earned.add('contract');
  if (Object.values(stats.career.conditions).some(Boolean)) earned.add('condition');
  if (Object.values(stats.career.bestDives).some(Boolean)) earned.add('dive');
  return earned;
}

export function recordCareer(stats: Stats, biome: BiomeId, p: ExpeditionProgress | undefined, cores: number,
  elapsed: number, outcome: RunOutcome | 'abandoned', complete: boolean, contracted: boolean, modified: boolean, finale: boolean) {
  const c = stats.career;
  const level = depthOf(biome);
  c.deepest = Math.max(c.deepest, level);
  c.grossCores += cores;
  const earned = badges(stats);
  if ((outcome === 'victory' || outcome === 'evacuation') && cores > 0) c.bestReturn = best(c.bestReturn, elapsed);
  if (finale) c.bestCampaign = best(c.bestCampaign, elapsed);
  if (p) {
    for (const [id, shots] of Object.entries(p.shots) as [WeaponId, number][]) c.shots[id] = (c.shots[id] ?? 0) + shots;
    c.bosses += p.bosses.length;
    for (const id of p.bosses) earned.add(bossBadges[depthOf(id) - 1]);
    if (p.archives) earned.add('archive');
    if (p.sectors >= 4) earned.add('sectors');
    if (p.events >= 2) earned.add('events');
    if (p.elites) earned.add('elite');
    const returned = outcome === 'victory' || outcome === 'evacuation';
    if (returned && p.bosses.length && p.peakImplants >= 3 && p.peakTier === 0) earned.add('clean');
    if (returned && p.bosses.length && p.peakTier === 3) earned.add('overload');
    if (contracted) { c.contracts++; earned.add('contract'); }
    const condition = p.plan.condition;
    if (modified && condition) {
      c.conditions[condition] = (c.conditions[condition] ?? 0) + 1;
      earned.add('condition');
      if (condition === 'storm' && p.peakTier >= 2) earned.add('storm');
    }
    if (complete && outcome === 'victory' && p.plan.mode === 'dive') {
      c.bestDives[biome] = best(c.bestDives[biome] ?? 0, elapsed);
      earned.add('dive');
      if (biome === 'zero' && contracted && modified) earned.add('deepRisk');
    }
  } else c.bosses += Math.max(0, level - 1) + Number(outcome === 'victory');
  c.badges = [...earned];
}

export function favorite(career: Career) {
  const [entry] = (Object.entries(career.shots) as [WeaponId, number][]).sort((a, b) => b[1] - a[1]);
  return entry && entry[1] > 0 ? { name: weapons[entry[0]].name, shots: entry[1] } : undefined;
}
