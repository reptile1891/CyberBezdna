import type { BiomeId } from '../biomes';
import type { SignId } from '../../ui/sign-text';

export type Channel = 'main' | 'warm' | 'accent';
type Palette = Record<Channel | 'shadow', number>;

export const neonPalettes: Record<BiomeId, Palette> = {
  metro: { main: 0x49ddff, warm: 0xffb95d, accent: 0xa595ff, shadow: 0x0b121e },
  slums: { main: 0xff42b0, warm: 0xffb25e, accent: 0x9860ff, shadow: 0x170e20 },
  iron: { main: 0xff923f, warm: 0xff654b, accent: 0x72ddf0, shadow: 0x15141a },
  rot: { main: 0x98f669, warm: 0xe9ce63, accent: 0xb97ae9, shadow: 0x101a19 },
  data: { main: 0x598bff, warm: 0xbd99ff, accent: 0x79f5e1, shadow: 0x0d1528 },
  zero: { main: 0xb990ff, warm: 0xec86bc, accent: 0xd7e9ff, shadow: 0x070811 }
};

// Each mounting point is a fraction of the existing sprite's rectangle.
type Bulb = readonly [u: number, v: number, length: number, channel: Channel, kind: 'rail' | 'blade' | 'screen' | 'vessel'];
export type Activity = 'weld' | 'fluid' | 'scan' | 'phase';
type Fixture = {
  bulbs: readonly Bulb[];
  ad?: readonly [SignId, number, number];
  spill?: Channel;
  activity?: readonly [Activity, number, number, Channel];
};

export const neonProfiles = {
  metro: { reach: 67, sources: 4, shadow: 63, gain: .63, peak: 128 },
  slums: { reach: 82, sources: 4, shadow: 63, gain: .77, peak: 128 },
  iron: { reach: 72, sources: 4, shadow: 86, gain: .75, peak: 130 },
  rot: { reach: 69, sources: 4, shadow: 94, gain: .70, peak: 115 },
  data: { reach: 65, sources: 4, shadow: 93, gain: .72, peak: 118 },
  zero: { reach: 56, sources: 2, shadow: 165, gain: .88, peak: 144 }
} satisfies Record<BiomeId, { reach: number; sources: number; shadow: number; gain: number; peak: number }>;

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
  'tube-light': { bulbs: [[.51,.47,.65,'main','rail']], spill: 'main' },
  'iron-press': {
    bulbs: [[.49,.78,.32,'warm','vessel'],[.82,.33,.13,'main','blade']],
    spill: 'warm', activity: ['weld', .48, .73, 'main']
  },
  'iron-arm': {
    bulbs: [[.29,.83,.20,'main','screen'],[.76,.75,.13,'accent','screen']],
    spill: 'main', activity: ['weld', .86, .51, 'accent']
  },
  'iron-reactor': {
    bulbs: [[.49,.51,.23,'accent','vessel'],[.26,.32,.16,'main','rail'],[.76,.65,.14,'warm','rail']], spill: 'main'
  },
  'foundry-turbine': {
    bulbs: [[.23,.54,.24,'warm','blade'],[.71,.56,.25,'main','blade'],[.53,.81,.24,'main','rail']],
    spill: 'warm', activity: ['weld', .72, .58, 'main']
  },
  'factory-belt': {
    bulbs: [[.32,.16,.35,'main','rail'],[.76,.85,.23,'warm','rail']], spill: 'main'
  },
  'rot-incubators': {
    bulbs: [[.25,.59,.19,'main','vessel'],[.50,.59,.19,'warm','vessel'],[.75,.59,.18,'main','vessel']],
    spill: 'main', activity: ['fluid', .50, .59, 'warm']
  },
  'rot-vat-wall': {
    bulbs: [[.22,.55,.16,'main','vessel'],[.43,.57,.17,'warm','vessel'],[.63,.57,.16,'main','vessel'],
      [.83,.54,.14,'main','vessel'],[.51,.16,.15,'accent','screen']],
    spill: 'main', activity: ['fluid', .63, .57, 'main']
  },
  'rot-bench': {
    bulbs: [[.44,.68,.34,'main','rail'],[.70,.47,.14,'warm','screen']], spill: 'warm', activity: ['fluid', .56, .64, 'main']
  },
  'rot-nest': {
    bulbs: [[.58,.78,.32,'main','vessel'],[.32,.40,.16,'warm','vessel']],
    spill: 'warm', activity: ['fluid', .58, .77, 'main']
  },
  'rot-console': { bulbs: [[.52,.40,.37,'warm','screen']], spill: 'warm' },
  'rot-attachment': { bulbs: [[.37,.43,.14,'warm','rail'],[.56,.51,.20,'main','rail']] },
  'data-rack-tall': {
    bulbs: [[.70,.40,.15,'accent','blade'],[.40,.63,.36,'main','rail'],[.47,.79,.27,'warm','rail']],
    spill: 'main', activity: ['scan', .48, .58, 'main']
  },
  'data-rack-short': {
    bulbs: [[.69,.41,.16,'main','blade'],[.46,.60,.27,'warm','rail']], spill: 'main'
  },
  'data-hologram': {
    bulbs: [[.50,.25,.55,'main','rail'],[.52,.76,.53,'warm','rail'],[.47,.59,.39,'main','vessel']],
    spill: 'warm', activity: ['scan', .50, .49, 'main']
  },
  'data-mainframe': {
    bulbs: [[.50,.46,.24,'warm','vessel'],[.23,.61,.23,'main','blade'],[.77,.61,.19,'accent','blade']],
    spill: 'warm', activity: ['scan', .50, .47, 'warm']
  },
  'data-chiller': {
    bulbs: [[.26,.59,.31,'main','rail'],[.74,.59,.30,'main','rail'],[.50,.65,.20,'accent','blade']], spill: 'main'
  },
  'data-terminal': { bulbs: [[.50,.35,.38,'main','screen'],[.60,.66,.16,'accent','rail']], spill: 'main' },
  'data-dock': { bulbs: [[.32,.24,.14,'main','rail'],[.73,.69,.18,'accent','rail']] },
  'zero-broken-ring': {
    bulbs: [[.50,.13,.16,'accent','rail'],[.22,.36,.15,'main','blade'],[.79,.36,.12,'main','blade']],
    spill: 'main', activity: ['phase', .49, .15, 'accent']
  },
  'zero-altar': {
    bulbs: [[.24,.47,.24,'main','blade'],[.76,.42,.18,'main','blade'],[.49,.82,.16,'accent','rail']],
    spill: 'main', activity: ['phase', .49, .43, 'main']
  },
  'zero-buttress': { bulbs: [[.50,.19,.46,'accent','rail'],[.50,.48,.26,'main','blade']], spill: 'main' },
  'zero-columns': {
    bulbs: [[.49,.43,.26,'accent','blade'],[.52,.79,.23,'main','rail']],
    spill: 'main', activity: ['phase', .50, .39, 'accent']
  },
  'zero-pillars': { bulbs: [[.20,.32,.23,'main','blade'],[.79,.31,.23,'main','blade']], spill: 'main' }
};

export const neonPilot = new Set([
  'metro-concourse', 'metro-concourse-transfer', 'metro-depot-pit', 'metro-depot-sidings', 'metro-depot-arrival',
  'metro-substation-bays', 'metro-substation-bus',
  'slum-duplex', 'slum-backstreet', 'slum-market-stalls', 'slum-market-yard', 'slum-market-office',
  'slum-drain-landing', 'slum-bar-dry-dock', 'slum-bar-backroom'
]);
