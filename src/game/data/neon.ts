import type { BiomeId } from '../biomes';
import type { SignId } from '../../ui/sign-text';

type Channel = 'main' | 'warm' | 'accent';
type Palette = Record<Channel | 'shadow', number>;

export const neonPalettes: Record<BiomeId, Palette> = {
  metro: { main: 0x49ddff, warm: 0xffb95d, accent: 0xa595ff, shadow: 0x0b121e },
  slums: { main: 0xff42b0, warm: 0xffb25e, accent: 0x9860ff, shadow: 0x170e20 },
  iron: { main: 0xff923f, warm: 0xff654b, accent: 0x72ddf0, shadow: 0x15141a },
  rot: { main: 0x98f669, warm: 0xe9ce63, accent: 0xb97ae9, shadow: 0x101a19 },
  data: { main: 0x598bff, warm: 0xbd99ff, accent: 0x79f5e1, shadow: 0x0d1528 },
  zero: { main: 0xcb86ff, warm: 0xff79ad, accent: 0xc3e6f4, shadow: 0x160f25 }
};

// Each mounting point is a fraction of the existing sprite's rectangle.
type Bulb = readonly [u: number, v: number, length: number, channel: Channel, kind: 'rail' | 'blade' | 'screen'];
type Fixture = {
  bulbs: readonly Bulb[];
  ad?: readonly [SignId, number, number];
  spill?: Channel;
};

export const neonFixtures: Readonly<Record<string, Fixture>> = {
  'slum-tenement': {
    bulbs: [[.80,.62,.20,'main','blade'],[.47,.56,.27,'accent','rail'],[.42,.84,.30,'warm','rail']],
    ad: ['slum-inn', .51, .72], spill: 'main'
  },
  'slum-apartments': {
    bulbs: [[.51,.57,.53,'accent','rail'],[.23,.77,.15,'main','blade'],[.75,.71,.12,'warm','screen']],
    spill: 'accent'
  },
  'slum-stall': {
    bulbs: [[.49,.42,.67,'main','rail'],[.28,.53,.13,'warm','screen'],[.71,.53,.12,'warm','screen']],
    ad: ['slum-food', .66, .34], spill: 'warm'
  },
  'slum-bar-front': {
    bulbs: [[.53,.39,.66,'main','rail'],[.20,.57,.25,'accent','blade'],[.77,.62,.15,'warm','blade']],
    ad: ['slum-open', .53, .28], spill: 'main'
  },
  'metro-transformer': { bulbs: [[.50,.26,.56,'main','rail'],[.51,.68,.14,'warm','screen']], spill: 'main' },
  'metro-lift': { bulbs: [[.50,.31,.59,'warm','rail'],[.21,.67,.23,'main','blade']], spill: 'warm' },
  'metro-counter': { bulbs: [[.52,.42,.42,'warm','rail'],[.70,.57,.14,'accent','screen']], spill: 'warm' },
  'metro-gate': { bulbs: [[.50,.40,.48,'main','rail'],[.26,.62,.16,'warm','blade']], spill: 'main' },
  'station-power': { bulbs: [[.71,.37,.15,'main','screen'],[.27,.35,.17,'warm','rail']], spill: 'main' },
  'station-ticket': { bulbs: [[.28,.42,.18,'main','screen'],[.72,.38,.16,'accent','screen']], spill: 'main' },
  'station-gates': { bulbs: [[.18,.37,.13,'main','rail'],[.51,.37,.13,'main','rail'],[.82,.38,.13,'warm','rail']] },
  'depot-carriage': { bulbs: [[.36,.63,.54,'main','rail'],[.79,.65,.16,'accent','rail']], spill: 'main' },
  power: { bulbs: [[.71,.37,.15,'main','screen'],[.27,.35,.17,'warm','rail']], spill: 'main' },
  ticket: { bulbs: [[.28,.40,.18,'main','screen'],[.72,.38,.16,'accent','screen']], spill: 'main' },
  gates: { bulbs: [[.18,.37,.13,'main','rail'],[.51,.37,.13,'main','rail'],[.82,.38,.13,'warm','rail']] },
  car: { bulbs: [[.54,.56,.65,'main','rail'],[.78,.57,.17,'accent','rail']], spill: 'main' },
  'tube-light': { bulbs: [[.51,.47,.65,'main','rail']], spill: 'main' }
};

export const neonPilot = new Set([
  'metro-concourse', 'metro-concourse-transfer', 'metro-depot-pit', 'metro-depot-sidings', 'metro-depot-arrival',
  'metro-substation-bays', 'metro-substation-bus',
  'slum-duplex', 'slum-backstreet', 'slum-market-stalls', 'slum-market-yard', 'slum-market-office',
  'slum-drain-landing', 'slum-bar-dry-dock', 'slum-bar-backroom'
]);
