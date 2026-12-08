import type { BiomeId } from '../biomes';

export type RoomUse = 'passenger' | 'work' | 'storage' | 'medical' | 'defense' | 'vault';
export type ArchitecturePlacement = { roomId: number; family: ArchitectureFamily; variant: 0 | 1; blueprint?: string };
type Palette = readonly [hue: number, lamp: number];
type Family = { biome: BiomeId; use: RoomUse; landmark: string; support: string; colors: Palette; wings: readonly [number, number] };
const family = (biome: BiomeId, use: RoomUse, landmark: string, support: string,
  colors: Palette, wings: readonly [number, number]): Family => ({ biome, use, landmark, support, colors, wings });

export const architecture = {
  platform: family('metro', 'passenger', 'metro-lift', 'station-bench', [0x67d9f4, 0xee749c], [4, 2]),
  depot: family('metro', 'work', 'metro-lift', 'station-car', [0xddad71, 0x66d4e4], [4, 3]),
  substation: family('metro', 'work', 'metro-transformer', 'station-power', [0x72ddf0, 0xffb064], [4, 2]),
  clinic: family('metro', 'medical', 'metro-surgery', 'station-power', [0x76ecd8, 0xdb76aa], [3, 2]),
  trade: family('metro', 'storage', 'metro-counter', 'metro-pallet', [0xefac65, 0x76d1ef], [3, 2]),
  archive: family('metro', 'vault', 'metro-pallet', 'station-power', [0xb398eb, 0x6bb2da], [3, 2]),
  warden: family('metro', 'defense', 'metro-gate', 'metro-transformer', [0xf4789a, 0x65d3ee], [4, 3]),
  metroSupply: family('metro', 'storage', 'metro-pallet', 'station-ticket', [0x8db6de, 0xda9b61], [4, 2]),
  alley: family('slums', 'passenger', 'slum-apartments', 'slum-stall', [0xe764ad, 0xffb776], [4, 2]),
  market: family('slums', 'storage', 'slum-stall', 'slum-apartments', [0xffaa64, 0xe977be], [4, 2]),
  housing: family('slums', 'vault', 'slum-apartments', 'slum-bar-front', [0xe87fba, 0xf3b371], [4, 2]),
  bar: family('slums', 'passenger', 'slum-bar-front', 'slum-stall', [0xff6bab, 0xffac66], [4, 3]),
  workshop: family('slums', 'work', 'slum-stall', 'metro-pallet', [0xfdb474, 0xcc77fc], [3, 2]),
  operating: family('slums', 'medical', 'metro-surgery', 'metro-transformer', [0xf96ca8, 0x70e2ed], [3, 2]),
  forge: family('iron', 'work', 'iron-press', 'iron-arm', [0xf49b53, 0x5cd2ee], [4, 3]),
  assembly: family('iron', 'passenger', 'iron-arm', 'iron-press', [0xd79c55, 0x63c6ec], [4, 3]),
  reactor: family('iron', 'vault', 'iron-reactor', 'iron-press', [0x6cdbf4, 0xf69b5a], [4, 2]),
  gantry: family('iron', 'storage', 'iron-arm', 'metro-pallet', [0xecaa61, 0x62cbea], [3, 3]),
  ironControl: family('iron', 'defense', 'iron-reactor', 'iron-arm', [0xfcb465, 0x6fe4f2], [4, 3]),
  incubator: family('rot', 'medical', 'rot-incubators', 'rot-bench', [0x91ed78, 0xbf6dbe], [4, 3]),
  quarantine: family('rot', 'defense', 'rot-bench', 'rot-incubators', [0xd972bc, 0x83efb8], [4, 2]),
  growth: family('rot', 'vault', 'rot-nest', 'rot-bench', [0x9fe06b, 0xad64a2], [4, 3]),
  vivarium: family('rot', 'passenger', 'rot-incubators', 'rot-nest', [0x79eaab, 0xb376b5], [4, 2]),
  brood: family('rot', 'work', 'rot-nest', 'rot-nest', [0xb6ed74, 0xd269c0], [5, 3]),
  server: family('data', 'storage', 'data-racks', 'data-racks', [0x83a6ff, 0xdb74ec], [4, 3]),
  memorial: family('data', 'vault', 'data-hologram', 'data-racks', [0x77d6ff, 0xc379ed], [4, 2]),
  cooling: family('data', 'work', 'data-mainframe', 'data-racks', [0x79dce9, 0x8ba9ff], [3, 3]),
  operator: family('data', 'passenger', 'data-hologram', 'data-mainframe', [0x747de8, 0xe284d2], [4, 2]),
  choir: family('data', 'defense', 'data-mainframe', 'data-hologram', [0xbd8af5, 0x6ce1f9], [4, 3]),
  bridge: family('zero', 'passenger', 'zero-buttress', 'zero-shards', [0xca97ff, 0xf7639e], [3, 2]),
  rings: family('zero', 'vault', 'zero-portal', 'zero-pillars', [0xd2aaff, 0xed73c0], [4, 2]),
  prism: family('zero', 'work', 'zero-columns', 'zero-altar', [0xecabfb, 0x927cfd], [3, 2]),
  monument: family('zero', 'storage', 'zero-altar', 'zero-buttress', [0xf0adfe, 0xe5b881], [4, 3]),
  origin: family('zero', 'defense', 'zero-portal', 'zero-columns', [0xd5a2ff, 0xff80b5], [5, 3])
} as const;
export type ArchitectureFamily = keyof typeof architecture;
export const architectureFamilies: readonly string[] = Object.keys(architecture);

export const architectureBiomes: readonly BiomeId[] = ['metro', 'slums', 'iron', 'rot', 'data', 'zero'];
