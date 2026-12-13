import { implants } from './catalog';
import type { ImplantId } from './catalog';

export const CALIBRATION_COST = 40;
export const CALIBRATION_CAPACITY = 15;

const tiers = [
  { title: 'Стабильно', ability: 1, dash: 1, healing: 1, heat: 0 },
  { title: 'Умеренная перегрузка', ability: 1.10, dash: 1.04, healing: 0.95, heat: 19 },
  { title: 'Нестабильно', ability: 1.24, dash: 1.10, healing: 0.84, heat: 33 },
  { title: 'Критическая перегрузка', ability: 1.39, dash: 1.19, healing: 0.72, heat: 49 }
] as const;

export function loadTier(load: number, capacity = 100): 0 | 1 | 2 | 3 {
  const excess = load - capacity;
  return excess <= 0 ? 0 : excess <= 25 ? 1 : excess <= 50 ? 2 : 3;
}

const defaults = {
  capacity: 0, shunt: 0, chain: 0, chainDamage: 0, dashDamage: 0, dashRange: 0, dashHaste: 0,
  hitHealing: 0, killHealing: 0, nanites: 0, infectionDamage: 0, infectionSpread: 0, infectionReach: 0,
  drones: 0, droneDamage: 0, droneShots: 0, abilityDamage: 0, fields: 0, fieldRadius: 0,
  fieldPull: 0, fieldDamage: 0, dashShot: 0, heatReduction: 0, cooling: 0, heatBonus: 0
};
export type CyberModifiers = typeof defaults;
type Boost = Partial<CyberModifiers>;

const effects: Partial<Record<ImplantId, { base?: Boost; overloaded?: Boost }>> = {
  arc: { base: { chain: 1, chainDamage: 5 } },
  harvest: { base: { killHealing: 4 } },
  ram: { base: { dashDamage: 36 } },
  relayCoil: { base: { chain: 1 } },
  stormLens: { overloaded: { chain: 1, chainDamage: 7 } },
  edge: { base: { dashDamage: 24, dashRange: 3 } },
  redSheath: { overloaded: { dashDamage: 26, dashRange: 7, dashHaste: 15 } },
  siphon: { base: { hitHealing: 2 } },
  hematite: { overloaded: { killHealing: 7 } },
  brood: { base: { nanites: 1 } },
  nanospore: { base: { infectionDamage: 2 }, overloaded: { infectionDamage: 2, infectionSpread: 1 } },
  relayDrone: { base: { drones: 1 } },
  swarm: { overloaded: { drones: 1 } },
  choirMind: { base: { droneDamage: 9 } },
  droneLens: { base: { droneDamage: 8, droneShots: 1, abilityDamage: 8 } },
  gravityWell: { base: { fieldRadius: 20, fieldPull: 35 } },
  orbitChip: { base: { fields: 1 }, overloaded: { fieldDamage: 14 } },
  mirrorStep: { base: { dashShot: 1 } },
  frame: { base: { capacity: 18 } },
  coldBus: { base: { shunt: 3 } },
  heatSink: { base: { heatReduction: 45, cooling: 7 } },
  furnace: { overloaded: { heatBonus: 10 } },
  glitch: { overloaded: {} },
  anchorBus: { base: { capacity: 14 }, overloaded: { fieldRadius: 16, fieldPull: 28 } },
  quench: { base: { cooling: 4 } },
  boilerHeart: { overloaded: {} },
  kilovolt: { overloaded: {} },
  weldSwarm: { overloaded: {} },
  chainFuse: { overloaded: {} },
  sporeNet: { base: { infectionSpread: 1, infectionReach: 22 } },
  greenCircuit: { overloaded: {} },
  adrenalSac: { overloaded: {} },
  quietKernel: { base: { capacity: 10 } },
  paradox: { overloaded: {} },
  lensCoil: { overloaded: { fieldPull: 29 } },
  gravityShear: { base: { fieldRadius: 12, fieldPull: 22 }, overloaded: { fieldDamage: 14 } },
  grounding: { base: { capacity: 10 } },
  limitBurn: { overloaded: {} },
  blackCore: { overloaded: {} },
  redline: { overloaded: { abilityDamage: 23, heatBonus: 8 } }
};

export interface CyberProfile {
  raw: number;
  load: number;
  capacity: number;
  tier: 0 | 1 | 2 | 3;
  title: string;
  abilityFactor: number;
  dashFactor: number;
  healingFactor: number;
  heatGain: number;
  benefits: ImplantId[];
  modifiers: CyberModifiers;
}

function apply(modifiers: CyberModifiers, boost?: Boost) {
  if (!boost) return;
  for (const [key, value] of Object.entries(boost) as [keyof CyberModifiers, number][]) modifiers[key] += value;
}

export function cyberProfile(installed: Iterable<ImplantId>, calibrated = false, interference = 0, drones = 0): CyberProfile {
  const ids = [...new Set(installed)];
  const modifiers = { ...defaults };
  let raw = ids.includes('choirMind') ? 12 * drones : 0;
  let electronics = 0;
  for (const id of ids) {
    raw += implants[id].load;
    electronics += Number(implants[id].family === 'Электроника');
    apply(modifiers, effects[id]?.base);
  }
  const load = Math.max(0, raw - Math.min(18, electronics * modifiers.shunt));
  const capacity = 100 - interference + modifiers.capacity + (calibrated ? CALIBRATION_CAPACITY : 0);
  const tier = loadTier(load, capacity);
  const benefits = tier > 0 ? ids.filter(id => effects[id]?.overloaded) : [];
  for (const id of benefits) apply(modifiers, effects[id]?.overloaded);
  const band = tiers[tier];
  // Even after the last unlock, surplus hardware competes for cooling.
  const stress = Math.min(10, Math.floor(Math.max(0, load - capacity - 50) / 20));
  return {
    raw, load, capacity, tier, title: band.title, abilityFactor: band.ability + stress * .035,
    dashFactor: band.dash * (1 - modifiers.dashHaste / 100),
    healingFactor: (Math.round(band.healing * 100) - stress * 2) / 100,
    heatGain: Math.round((band.heat + modifiers.heatBonus) * (1 - modifiers.heatReduction / 100)),
    benefits, modifiers
  };
}
