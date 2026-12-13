import { cases } from './data/leads';
import { validCity, type City } from './city';
import { enemies, implants, weapons } from './catalog';
import type { EnemyId, ImplantId, WeaponId } from './catalog';

export const hazards = {
  industry: 'Промышленное оборудование', colony: 'Заражение', network: 'Сетевая защита',
  anomaly: 'Аномалия', trap: 'Ловушка', projectile: 'Вражеский снаряд'
};
export type Attacker = EnemyId | keyof typeof hazards;
type Scores<T extends string> = Partial<Record<T, number>>;
export interface Telemetry {
  city?: City;
  assisted?: boolean;
  evidence?: { id:number; stage:number };
  spores?: number;
  wear?: number;
  revived?: boolean;
  echoes?: number;
  memory?: 'volley' | 'pulse' | 'drone';
  strange?: boolean;
  incoming: { from: Attacker; loss: number; time: number }[];
  guns: Scores<WeaponId>;
  modules: Scores<ImplantId>;
  vampire: number;
  droneKills: number;
  chain: number;
  radio: number;
  nextCall: number;
}

export function telemetry(): Telemetry {
  return { incoming: [], guns: {}, modules: {}, vampire: 0, droneKills: 0, chain: 0, radio: 0, nextCall: 20 };
}

const valid = (value: number) => Number.isFinite(value) && value >= 0;
const scores = (map: Scores<string>, catalog: object) => map && typeof map === 'object' && !Array.isArray(map) &&
  Object.entries(map).every(([key, amount]) => Object.hasOwn(catalog, key) && valid(amount!));

export function validTelemetry(t: Telemetry) {
  return !!t && (t.evidence===undefined || !!t.evidence && Number.isInteger(t.evidence.id) &&
    Number.isInteger(t.evidence.stage) && !!cases[t.evidence.id]?.steps[t.evidence.stage]) &&
    (t.spores===undefined || valid(t.spores) && t.spores<=3) && (t.wear === undefined || valid(t.wear) && t.wear <= 100) && (t.assisted === undefined || typeof t.assisted === 'boolean') && (t.revived === undefined || typeof t.revived === 'boolean') &&
    (t.echoes === undefined || Number.isSafeInteger(t.echoes) && t.echoes >= 0) &&
    (t.memory === undefined || ['volley','pulse','drone'].includes(t.memory)) && (t.city === undefined || validCity(t.city)) &&
    (t.strange === undefined || typeof t.strange === 'boolean') && scores(t.guns, weapons) && scores(t.modules, implants) &&
    [t.vampire, t.droneKills, t.chain, t.radio, t.nextCall].every(valid) &&
    Array.isArray(t.incoming) && t.incoming.length <= 4 && t.incoming.every(hit => hit && valid(hit.time) &&
      valid(hit.loss) && typeof hit.from === 'string' && (Object.hasOwn(hazards, hit.from) || Object.hasOwn(enemies, hit.from)));
}

// A combined effect counts only once, even when several implants enabled it.
export function credit(t: Telemetry, amount: number, sources: ImplantId[]) {
  if (amount <= 0) return;
  for (const id of sources) t.modules[id] = (t.modules[id] ?? 0) + amount / sources.length;
}
