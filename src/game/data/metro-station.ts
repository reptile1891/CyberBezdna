/** Room-local tile coordinates. A fixture's footprint is also its collision box. */
export type StationFixture = 'car' | 'wreck' | 'bench' | 'ticket' | 'power' | 'column' | 'gates' | 'partition' | 'barrier';
export type StationRect = readonly [x: number, y: number, width: number, height: number];
export type StationPoint = readonly [x: number, y: number];
type StationPortal = 'north' | 'east' | 'south' | 'west';

export interface StationPlan {
  missing: readonly StationPortal[];
  fixtures: readonly (readonly [StationFixture, ...StationRect])[];
  service: StationRect;
  terrazzo: StationRect;
  light: readonly (readonly [StationPoint, 'cyan' | 'pink' | 'amber'])[];
  traces: readonly (readonly ['wet' | 'rubble' | 'grate' | 'queue' | 'conduit', StationPoint])[];
  spawns: readonly StationPoint[];
  loot: Readonly<Record<'cache' | 'tech' | 'med' | 'relay' | 'service' | 'event', StationPoint>>;
}

export const stations = {
  concourse: {
    missing: ['north'],
    fixtures: [
      ['car', -8, -6, 10, 2], ['column', -9, -3, 1, 1], ['bench', -7, -3, 3, 1],
      ['column', -3, -3, 1, 1], ['bench', 4, -3, 3, 1], ['column', 8, -3, 1, 1],
      ['ticket', -8, 3, 2, 1], ['gates', -4, 3, 3, 1], ['barrier', 1, 4, 2, 1],
      ['partition', 4, 3, 1, 3], ['partition', 5, 5, 4, 1], ['power', 6, 3, 2, 1]
    ],
    service: [4, 2, 5, 4], terrazzo: [-8, 1, 12, 5],
    light: [[[-7, -3], 'cyan'], [[5, -3], 'pink'], [[-6, 3], 'amber'], [[6, 4], 'cyan']],
    traces: [['wet', [2, -4]], ['wet', [6, -2]], ['queue', [-3, 2]], ['grate', [-8, 4]], ['rubble', [8, 1]], ['conduit', [7, 4]]],
    spawns: [[-6, -1], [6, -1], [0, -2], [4, 1], [-4, 1], [-6, 2], [0, 2], [7, 1], [2, -2]],
    loot: { cache: [6, -2], tech: [-3, 5], med: [-7, 4], relay: [6, 4], service: [8, 2], event: [3, 2] }
  },
  crossing: {
    missing: [],
    fixtures: [
      ['car', 2, -6, 7, 2], ['column', -8, -3, 1, 1], ['bench', -6, -3, 3, 1],
      ['column', 3, -3, 1, 1], ['bench', 5, -3, 3, 1], ['gates', 2, 3, 3, 1],
      ['ticket', 6, 3, 2, 1], ['partition', -5, 3, 1, 3], ['partition', -8, 5, 3, 1],
      ['power', -8, 3, 2, 1], ['barrier', -3, 4, 2, 1]
    ],
    service: [-9, 2, 5, 4], terrazzo: [-4, 1, 13, 5],
    light: [[[-5, -3], 'cyan'], [[6, -3], 'pink'], [[5, 3], 'amber'], [[-7, 4], 'cyan']],
    traces: [['wet', [-5, -4]], ['wet', [4, -2]], ['queue', [3, 2]], ['grate', [7, 4]], ['rubble', [-8, -2]], ['conduit', [-7, 4]]],
    spawns: [[-6, -1], [6, -1], [0, -2], [4, 1], [-4, 1], [0, 2], [7, 1], [-7, 1], [-2, -2]],
    loot: { cache: [6, -2], tech: [3, 5], med: [7, 4], relay: [-7, 4], service: [-9, 2], event: [-3, 2] }
  },
  outage: {
    missing: [],
    fixtures: [
      ['wreck', -8, -6, 7, 2], ['column', -8, -3, 1, 1], ['bench', -6, -3, 3, 1],
      ['column', 5, -3, 1, 1], ['ticket', 7, -3, 2, 1], ['barrier', 3, -3, 1, 1],
      ['partition', 6, 3, 1, 3], ['partition', 7, 5, 1, 1], ['power', 7, 3, 2, 1],
      ['gates', -5, 4, 3, 1], ['barrier', -8, 3, 2, 1]
    ],
    service: [6, 2, 3, 4], terrazzo: [-9, 1, 15, 5],
    light: [[[-5, -3], 'pink'], [[6, -3], 'cyan'], [[-6, 3], 'amber'], [[7, 4], 'pink']],
    traces: [['wet', [-6, -4]], ['wet', [4, -2]], ['queue', [-4, 3]], ['grate', [8, 4]], ['rubble', [-8, -2]], ['rubble', [-6, -2]], ['conduit', [8, 4]]],
    spawns: [[-6, -1], [6, -1], [0, -2], [4, 1], [-4, 1], [-6, 2], [0, 2], [7, 1], [2, -2]],
    loot: { cache: [7, -2], tech: [-4, 5], med: [-7, 4], relay: [8, 4], service: [5, 3], event: [-2, 2] }
  }
} as const satisfies Record<string, StationPlan>;

export type StationVariant = keyof typeof stations;
export type StationPlacement = { roomId: number; variant: StationVariant };
export const stationVariants = Object.keys(stations) as StationVariant[];
