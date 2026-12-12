import { isShiftKey, type ShiftKey } from './data/second-shift';
import { isLine } from './data/metro-lines';
import type { CrewId } from './data/shelter-story';
import { biomes, isBiome } from './biomes';
import type { BiomeId } from './biomes';
import { enemies, weapons } from './catalog';
import type { EnemyId, ImplantId, WeaponId } from './catalog';
import { randomFrom } from './world';

export const depths = ['metro', 'slums', 'iron', 'rot', 'data', 'zero'] as const;
export const depthOf = (biome: BiomeId) => depths.indexOf(biome) + 1;

export const conditions = {
  hunt: { name: 'Охота', risk: 'В первых двух боевых секторах ждут элитные цели. Шум быстрее вызывает подкрепления.', bonus: 3 },
  blackout: { name: 'Энергетический кризис', risk: 'Полевой сервис работает через раз. ЭМИ восстанавливается на 40% дольше.', bonus: 3 },
  scavenged: { name: 'Разграбленные глубины', risk: 'В боевых секторах вдвое меньше аптечек, а за обычных врагов платят меньше кредитов.', bonus: 3 },
  market: { name: 'Чёрный рынок', risk: 'Редкое оружие продаётся со скидкой. Импланты и припасы дороже. Ценное оружие из контейнеров приносит кредиты.', bonus: 2 },
  storm: { name: 'Кибернетическая буря', risk: 'Безопасный предел нагрузки снижен на 22. Перегрузочные импланты срабатывают раньше.', bonus: 3 },
  alarm: { name: 'Аварийный протокол', risk: 'Угроза растёт при запуске реле. Прессы, споры, защитные узлы и аномалии срабатывают чаще.', bonus: 4 }
} as const;
export type ConditionId = keyof typeof conditions;
export const conditionIds = Object.keys(conditions) as ConditionId[];

const contractNames = {
  elite: 'Снять дозор', archive: 'Тайный архив', cores: 'Чистые данные', sectors: 'За пределами схемы',
  events: 'Проверить сигнал', enemy: 'Розыск', boss: 'Тяжёлая цель', depth: 'Маршрут вниз',
  load: 'Тихий контур', arms: 'Испытание оружия', rare: 'Пломба на заказ', cargo: 'Доля убежища'
} as const;
type ContractId = keyof typeof contractNames;
export const isContractOffer = (value: unknown): value is ContractOffer => {
  if (!object(value)) return false;
  const offer = value as ContractOffer;
  return keyOf(contractNames, offer.id) && isBiome(offer.biome) && (offer.variant === 0 || offer.variant === 1);
};
const contractIds = Object.keys(contractNames) as ContractId[];

export const diveKits: Record<BiomeId, { gun: WeaponId; implants: ImplantId[]; medkit: number; jammer: number }> = {
  metro: { gun: 'grave', implants: ['loader'], medkit: 1, jammer: 0 },
  slums: { gun: 'hornet', implants: ['frost', 'arc', 'loader'], medkit: 1, jammer: 1 },
  iron: { gun: 'rail', implants: ['lanceCoil', 'magneticBoot', 'forgePlate'], medkit: 2, jammer: 1 },
  rot: { gun: 'neuro', implants: ['feeder', 'bloodMesh', 'softShell', 'brood'], medkit: 2, jammer: 1 },
  data: { gun: 'phaser', implants: ['skipFrame', 'deadPort', 'cacheArmor', 'quietKernel'], medkit: 2, jammer: 1 },
  zero: { gun: 'chronos', implants: ['conductor', 'inertiaLoop', 'grounding', 'slipAnchor', 'coldBus'], medkit: 2, jammer: 1 }
};
export const rareWeapons = {
  metro: 'collapse', slums: 'rift', iron: 'overloader', rot: 'hydra', data: 'horizon', zero: 'absolute'
} as const satisfies Record<BiomeId, WeaponId>;

export function expeditionBossReward(biome: BiomeId, dive: boolean) {
  return dive ? [2, 2, 2, 3, 3, 4][depthOf(biome) - 1] : depthOf(biome) + 1;
}
const arms = {
  pistol: { title: 'Пистолеты', guns: ['shard'] },
  rifle: { title: 'Винтовки', guns: ['pulse', 'rift', 'rail', 'phaser', 'protocol'] }
} satisfies Record<string, { title: string; guns: WeaponId[] }>;
type Arms = keyof typeof arms;
// Both targets are guaranteed by EnemyForce's introductions on the first two combat sectors.
const targetEnemies: Record<BiomeId, readonly [EnemyId, EnemyId]> = {
  metro: ['cyborg', 'gunner'], slums: ['samurai', 'bandit'], iron: ['welder', 'breaker'],
  rot: ['infectedDiver', 'sporebearer'], data: ['dataGhost', 'phantom'], zero: ['zeroGuard', 'fragment']
};

export type ContractOffer = { id: ContractId; biome: BiomeId; variant: 0 | 1 };
export type ExpeditionPlan = { mode: 'campaign' | 'dive'; biome: BiomeId; extended?: boolean; line?: CrewId; contract?: ContractOffer; condition?: ConditionId };
export const campaign: ExpeditionPlan = { mode: 'campaign', biome: 'metro' };

export const contractTitle = (offer: ContractOffer) => contractNames[offer.id];
export const contractBonus = ({id, variant}: ContractOffer) =>
  id === 'load' || id === 'arms' ? 4 : id === 'boss' || id === 'depth' ? 3 : id === 'cargo' || id === 'events' || id === 'cores' ? 2 + variant : 2;
export const contractEnemy = (offer: ContractOffer) => targetEnemies[offer.biome][offer.variant];
const weaponClass = (offer: ContractOffer): Arms => offer.variant ? 'rifle' : 'pistol';
export const contractSupply = (offer: ContractOffer) => weaponClass(offer) === 'rifle' ? 'pulse' : undefined;
const coreTarget = (offer: ContractOffer) => 2 + offer.variant;
const cargoTarget = (offer: ContractOffer) => 36 + offer.variant * 16;
export const loadTarget = (offer: ContractOffer) => 85 + offer.variant * 10;

export function contractText(offer: ContractOffer) {
  const biome = biomes[offer.biome];
  switch (offer.id) {
    case 'elite': return 'Уничтожь ' + (offer.variant ? 'две элитные цели' : 'одну элитную цель') + ' и вернись. Дозор отмечен по первым боевым секторам.';
    case 'archive': return 'Открой тайный проход и забери ядро из скрытого сектора.';
    case 'cores': return `Доставь в убежище не менее ${coreTarget(offer)} ядер данных.`;
    case 'sectors': return 'Исследуй любой необязательный сектор в стороне от пути к реле и боссу. Скрытый сектор тоже считается.';
    case 'events': return 'Разреши ' + (offer.variant ? 'два события' : 'одно событие') + ' на глубине и вернись.';
    case 'enemy': return `Устрани цель «${enemies[contractEnemy(offer)].name}» и вернись. Подойдёт и огонь противников друг по другу.`;
    case 'boss': return `Уничтожь цель «${enemies[biome.boss].name}» и вернись.`;
    case 'depth': return `Активируй оба реле на глубине ${biome.depth} и эвакуируйся с неё.`;
    case 'load': return `Победи босса и вернись. Нагрузка за весь забег должна оставаться не выше ${loadTarget(offer)}.`;
    case 'arms': return `Класс «${arms[weaponClass(offer)].title}». Сделай не менее 20 выстрелов, победи босса и вернись с оружием этого класса. ${offer.variant ? '«Импульс» лежит в первом боевом контейнере.' : '«Осколок» уже в твоём комплекте.'}`;
    case 'rare': return `Забери оружие «${weapons[rareWeapons[offer.biome]].name}» из опечатанного контейнера в тайнике и вернись.`;
    case 'cargo': return `Вернись хотя бы с одним ядром и ${cargoTarget(offer)} кредитами в сумке. Кредиты уйдут на снабжение убежища.`;
  }
}

export function boardOffers(seed: number, runs: number, plan: ExpeditionPlan, reached: number): ContractOffer[] {
  const random = randomFrom(seed ^ Math.imul(runs + 1, 0x7d46821) ^ Math.imul(depthOf(plan.biome), 0x3e31f43b));
  const available = [...contractIds];
  return Array.from({ length: 3 }, () => {
    const [id] = available.splice(Math.floor(random() * available.length), 1);
    const variant = random() < .5 ? 0 : 1;
    const biome = id === 'depth' && plan.mode === 'campaign'
      ? depths[Math.floor(random() * Math.max(1, Math.min(reached, depths.length)))] : plan.biome;
    return { id, biome, variant };
  });
}

export type ExpeditionProgress = {
  plan: ExpeditionPlan;
  parcel?: boolean;
  signals?: ShiftKey[];
  elites: number;
  targetKills: number;
  sectors: number;
  archives: number;
  events: number;
  rare: boolean;
  peakLoad: number;
  peakTier: number;
  peakImplants: number;
  bosses: BiomeId[];
  relays: number;
  shots: Partial<Record<WeaponId, number>>;
};
export const expeditionProgress = (plan: ExpeditionPlan): ExpeditionProgress => ({
  plan, elites: 0, targetKills: 0, sectors: 0, archives: 0, events: 0, rare: false,
  peakLoad: 0, peakTier: 0, peakImplants: 0, bosses: [], relays: 0, shots: {}
});

const object = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value);
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const keyOf = (table: object, key: unknown) => typeof key === 'string' && Object.hasOwn(table, key);
export const isCondition = (value: unknown): value is ConditionId => keyOf(conditions, value);

export function readExpedition(value: unknown): ExpeditionProgress | undefined {
  if (!object(value)) return;
  const p = value as ExpeditionProgress;
  const plan = p.plan;
  if (!object(plan) || !isBiome(plan.biome) ||
    !(plan.mode === 'dive' || plan.mode === 'campaign' && plan.biome === 'metro') ||
    plan.extended !== undefined && (typeof plan.extended !== 'boolean' || plan.mode !== 'campaign' || plan.line !== undefined) ||
    p.signals !== undefined && (!plan.extended || !Array.isArray(p.signals) || p.signals.length > 24 ||
      !p.signals.every(isShiftKey) || new Set(p.signals).size !== p.signals.length) ||
    plan.line !== undefined && (plan.mode !== 'campaign' || !isLine(plan.line)) ||
    p.parcel !== undefined && (!plan.line || typeof p.parcel !== 'boolean') ||
    plan.condition !== undefined && !isCondition(plan.condition)) return;
  const offer = plan.contract;
  if (offer !== undefined && (!isContractOffer(offer) || offer.biome !== plan.biome && (plan.mode === 'dive' || offer.id !== 'depth'))) return;
  if (![p.elites, p.targetKills, p.sectors, p.archives, p.events, p.peakLoad, p.peakTier, p.peakImplants, p.relays].every(natural) ||
    p.peakTier > 3 || typeof p.rare !== 'boolean' || !Array.isArray(p.bosses) || p.bosses.length > 6 ||
    !p.bosses.every(isBiome) || !object(p.shots) ||
    !Object.entries(p.shots).every(([gun, count]) => keyOf(weapons, gun) && natural(count))) return;
  return { ...p, signals: p.signals?.slice(), plan: { ...p.plan, contract: offer && { ...offer } }, bosses: [...new Set(p.bosses)], shots: { ...p.shots } };
}

export function contractStatus(p: ExpeditionProgress, biome: BiomeId, cores: number, credits: number, guns: readonly WeaponId[]) {
  const offer = p.plan.contract;
  if (!offer) return;
  const boss = p.bosses.includes(offer.biome);
  const title = contractTitle(offer);
  const counter = (count: number, target: number) => ({ ready: count >= target, text: `${Math.min(count, target)} / ${target}` });
  const result = () => {
    switch (offer.id) {
      case 'elite': return counter(p.elites, 1 + offer.variant);
      case 'archive': return counter(p.archives, 1);
      case 'cores': return counter(cores, coreTarget(offer));
      case 'sectors': return counter(p.sectors, 1);
      case 'events': return counter(p.events, 1 + offer.variant);
      case 'enemy': return counter(p.targetKills, 1);
      case 'boss': return counter(Number(boss), 1);
      case 'depth': return biome === offer.biome ? counter(p.relays, 2) : { ready: false, text: 'Точка возврата ' + biomes[offer.biome].depth };
      case 'load': return {
        ready: boss && p.peakLoad <= loadTarget(offer),
        text: `Пик ${p.peakLoad} / ${loadTarget(offer)} · ${boss ? 'босс побеждён' : 'босс активен'}`
      };
      case 'arms': {
        const eligible: readonly WeaponId[] = arms[weaponClass(offer)].guns;
        const count = eligible.reduce((sum, gun) => sum + (p.shots[gun] ?? 0), 0);
        const armed = guns.some(gun => eligible.includes(gun));
        return { ready: count >= 20 && armed && boss, text: `${Math.min(20, count)} / 20 · ${boss ? 'босс побеждён' : 'босс активен'}${armed ? '' : ' · оружие утеряно'}` };
      }
      case 'rare': return counter(Number(p.rare), 1);
      case 'cargo': return { ready: credits >= cargoTarget(offer) && cores >= 1, text: `${Math.min(credits, cargoTarget(offer))} / ${cargoTarget(offer)} кредитов · ${Math.min(cores, 1)} / 1 ядер` };
    }
  };
  return { ...result(), offer, title };
}
