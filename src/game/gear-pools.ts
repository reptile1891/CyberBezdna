import { legends } from './data/outcasts';
import { implantIds, weapons } from './catalog';
import type { ImplantId, WeaponId } from './catalog';
import type { BiomeId } from './biomes';
import { slumImplants, slumWeapons } from './data/slum-gear';
import { ironImplants, ironWeapons } from './data/iron-gear';
import { rotImplants, rotWeapons } from './data/rot-gear';
import { dataImplants, dataWeapons } from './data/necropolis-gear';
import { zeroImplants, zeroWeapons } from './data/zero-gear';

type GearPool = { weapons: readonly WeaponId[]; implants: readonly ImplantId[] };
const regionalGear = (arms: Partial<Record<WeaponId, unknown>>, mods: Partial<Record<ImplantId, unknown>>): GearPool =>
  ({ weapons: Object.keys(arms) as WeaponId[], implants: Object.keys(mods) as ImplantId[] });
const regional = {
  slums: regionalGear(slumWeapons, slumImplants),
  iron: regionalGear(ironWeapons, ironImplants),
  rot: regionalGear(rotWeapons, rotImplants),
  data: regionalGear(dataWeapons, dataImplants),
  zero: regionalGear(zeroWeapons, zeroImplants)
};
const added = Object.values(regional);
const pools = {
  metro: {
    weapons: (Object.keys(weapons) as WeaponId[]).filter(id => !Object.hasOwn(legends, id) && !added.some(pool => pool.weapons.includes(id))),
    implants: implantIds.filter(id => !added.some(pool => pool.implants.includes(id)))
  },
  ...regional
};
const order = ['metro', 'slums', 'iron', 'rot', 'data', 'zero'] as const;
export const biomeGear = (biome: BiomeId): GearPool => pools[biome];
export const availableImplants = (biome: BiomeId) => order.slice(0, order.indexOf(biome) + 1).flatMap(id => pools[id].implants);

const partners: Partial<Record<WeaponId, readonly ImplantId[]>> = {
  verdict: ['loader', 'needle'], lullaby: ['cacheArmor', 'needle'],
  mincer: ['chamber', 'loader'], fault: ['needle', 'frost'],
  grave: ['loader', 'chamber'], prism: ['mirror', 'tailcall'], pulse: ['chamber', 'loader'],
  parasite: ['nanospore', 'hive'], collapse: ['gravityWell', 'orbitChip'],
  mono: ['wire', 'ionFangs'], rift: ['gravityWell', 'lensCoil'], corrosion: ['sterile', 'mycoArmor'],
  forge: ['slagFall', 'kilovolt'], rail: ['lanceCoil', 'loader'], cyclone: ['chamber', 'frost'],
  magnetar: ['induction', 'gravityWell'], cutter: ['quench', 'lanceCoil'], overloader: ['boilerHeart', 'heatSink'],
  symbiont: ['symbioticChamber', 'feeder'], spore: ['sporeNet', 'bloodMesh'], acid: ['toxicReservoir', 'mycoArmor'],
  neuro: ['feeder', 'conductor'], bone: ['boneLatch', 'ionFangs'], hydra: ['feeder', 'mycoArmor'],
  phaser: ['frost', 'needle'], zero: ['cacheArmor', 'deadPort'], recursion: ['needle', 'loader'],
  horizon: ['lensCoil', 'gravityShear'], disintegrator: ['tailcall', 'needle'], protocol: ['deadPort', 'gravityWell'],
  boundary: ['chamber', 'loader'], paradoxGun: ['afterimage', 'chamber'], chronos: ['conductor', 'inertiaLoop'],
  antimatter: ['loader', 'chamber'], absolute: ['tailcall', 'needle'], zeroPoint: ['heatSink', 'gravityShear']
};
export const weaponPartners = (id: WeaponId): readonly ImplantId[] => partners[id] ?? ['frost', 'loader'];
