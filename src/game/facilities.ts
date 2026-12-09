import { zeroWeapons, zeroImplants } from './data/zero-gear';
import { dataWeapons, dataImplants } from './data/necropolis-gear';
import { rotWeapons, rotImplants } from './data/rot-gear';
import type { BiomeId } from './biomes';
import { ironWeapons, ironImplants } from './data/iron-gear';
import { slumWeapons, slumImplants } from './data/slum-gear';
import { clinicCosts, consumables, implantIds, weapons } from './catalog';
import type { ClinicImplantId, ConsumableId, ImplantId, WeaponId } from './catalog';
import { randomFrom } from './world';
import type { Metro, Room } from './world';

type OfferDetails =
  | { kind: 'weapon'; id: WeaponId }
  | { kind: 'implant'; id: ImplantId }
  | { kind: 'consumable'; id: ConsumableId };

export type MerchantOffer = OfferDetails & { price: number; sold: boolean };
export interface Merchant {
  kind: 'merchant';
  roomId: number;
  rotation: number;
  stock: MerchantOffer[];
}

export interface Clinic {
  kind: 'clinic';
  roomId: number;
  offers: ClinicImplantId[];
  installed?: ClinicImplantId;
}

export type Facility = Merchant | Clinic;
const arms = Object.keys(weapons) as WeaponId[];
const treatments = Object.keys(clinicCosts) as ClinicImplantId[];

function pick<T>(items: readonly T[], random: () => number) {
  return items[Math.floor(random() * items.length)];
}

export function makeStock(seed: number, roomId: number, rotation: number, previousWeapon?: WeaponId, biome: BiomeId = 'metro'): MerchantOffer[] {
  const random = randomFrom(seed ^ Math.imul(roomId + 1, 0x6da7155d) ^ Math.imul(rotation + 1, 0x7d46821));
  const local = (id: string, iron: object, slums: object, rot: object, data: object, zero: object) => biome === 'zero' ? Object.hasOwn(zero, id) : biome === 'data' ? Object.hasOwn(data, id) : biome === 'rot' ? Object.hasOwn(rot, id) : biome === 'iron' ? Object.hasOwn(iron, id) :
    biome === 'slums' ? Object.hasOwn(slums, id) : !Object.hasOwn(iron, id) && !Object.hasOwn(slums, id) && !Object.hasOwn(rot, id) && !Object.hasOwn(data, id) && !Object.hasOwn(zero, id);
  const weapon = pick(arms.filter(id => id !== previousWeapon && local(id, ironWeapons, slumWeapons, rotWeapons, dataWeapons, zeroWeapons)), random);
  const implant = pick(implantIds.filter(id => local(id, ironImplants, slumImplants, rotImplants, dataImplants, zeroImplants)), random);
  const item: ConsumableId = random() < 0.5 ? 'medkit' : 'jammer';
  return [
    { kind: 'weapon', id: weapon, price: 34 + Math.floor(random() * 12), sold: false },
    { kind: 'implant', id: implant, price: 44 + Math.floor(random() * 10), sold: false },
    { kind: 'consumable', id: item, price: consumables[item].price, sold: false }
  ];
}

export const restockPrice = (merchant: Merchant) => 16 + Math.min(42, merchant.rotation * 7);

export function retainsRoute(metro: Metro, blocked: readonly number[]) {
  const known = new Set([metro.entry.id]);
  for (const id of known) {
    for (const next of metro.rooms.find(room => room.id === id)!.neighbors) {
      if (!blocked.includes(next)) known.add(next);
    }
  }
  return known.has(metro.boss.id) && metro.relays.every(room => known.has(room.id));
}

export function planFacilities(metro: Metro): Facility[] {
  const random = randomFrom(metro.seed ^ 0x5cae20cf);
  const candidates = metro.rooms.filter(room => room.kind === 'combat' && !room.relay).map(room => room.id);
  const pairs = candidates.flatMap(merchant => candidates.filter(clinic => clinic !== merchant &&
    retainsRoute(metro, [merchant, clinic])).map(clinic => [merchant, clinic] as const));
  const shared = pairs.length ? undefined : pick(candidates.filter(id => retainsRoute(metro, [id])), random);
  const [merchant, clinic] = pairs.length ? pick(pairs, random) : [shared, shared];
  if (merchant === undefined || clinic === undefined) return [];

  const first = pick(treatments, random);
  return [
    { kind: 'merchant', roomId: merchant, rotation: 0, stock: makeStock(metro.seed, merchant, 0, undefined, metro.biome) },
    { kind: 'clinic', roomId: clinic, offers: [first, pick(treatments.filter(id => id !== first), random)] }
  ];
}

export function copyFacilities(facilities: readonly Facility[]): Facility[] {
  return facilities.map(site => site.kind === 'merchant'
    ? { ...site, stock: site.stock.map(offer => ({ ...offer })) }
    : { ...site, offers: [...site.offers] });
}

export function prepareFacilityRoom(room: Room, facilities: readonly Facility[]) {
  const sites = facilities.filter(site => site.roomId === room.id);
  if (!sites.length || room.kind !== 'combat' || room.relay) return;
  room.safe = true;
  room.cleared = true;
  room.name = sites.length > 1 ? 'Подпольный узел' :
    sites[0].kind === 'merchant' ? 'Торговый пост' : 'Нелегальная клиника';
}
