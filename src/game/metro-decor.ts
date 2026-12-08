import type { SignId } from '../ui/sign-text';

type Fixture = readonly [frame: string, light?: number];

export interface PlatformStyle {
  material: number;
  hue: number;
  sign: SignId;
  northern: readonly [Fixture, Fixture];
  southern: readonly [Fixture, Fixture];
  mark: string;
}

const blue = 0x4bddff;
const pink = 0xff579b;
const purple = 0xb185ff;
const amber = 0xffbb60;
const mint = 0x5de9c3;

export const roomStyles: readonly PlatformStyle[] = [
  { material: 0, hue: blue, sign: 'sign-rail', northern: [['train-wreck', amber], ['timetable', purple]],
    southern: [['bench'], ['ticket-kiosk', blue]], mark: 'deck-arrow' },
  { material: 3, hue: purple, sign: 'sign-power', northern: [['pressure-pipes', purple], ['duct']],
    southern: [['robot-wreck'], ['scrap']], mark: 'deck-x' },
  { material: 1, hue: amber, sign: 'sign-rail', northern: [['train-wreck', amber], ['pressure-pipes', blue]],
    southern: [['robot-wreck'], ['scrap']], mark: 'deck-check' },
  { material: 5, hue: amber, sign: 'sign-power', northern: [['emergency-post', amber], ['pressure-pipes', purple]],
    southern: [['duct'], ['loose-cable', purple]], mark: 'deck-x' },
  { material: 3, hue: blue, sign: 'sign-vent', northern: [['duct'], ['pressure-pipes', blue]],
    southern: [['scrap'], ['duct']], mark: 'deck-check' },
  { material: 4, hue: purple, sign: 'sign-rail', northern: [['timetable', purple], ['ticket-kiosk', blue]],
    southern: [['bench'], ['emergency-post', amber]], mark: 'deck-arrow' },
  { material: 1, hue: amber, sign: 'sign-arrow', northern: [['emergency-post', amber], ['ticket-kiosk', blue]],
    southern: [['cabinet'], ['scrap']], mark: 'deck-check' },
  { material: 1, hue: purple, sign: 'sign-power', northern: [['pressure-pipes', purple], ['timetable', purple]],
    southern: [['robot-wreck'], ['loose-cable']], mark: 'deck-x' },
  { material: 4, hue: blue, sign: 'sign-arrow', northern: [['timetable', purple], ['snack-machine', mint]],
    southern: [['bench'], ['bench']], mark: 'deck-arrow' },
  { material: 5, hue: blue, sign: 'sign-vent', northern: [['cabinet'], ['pressure-pipes', blue]],
    southern: [['scrap'], ['duct']], mark: 'deck-check' },
  { material: 3, hue: mint, sign: 'sign-vent', northern: [['pressure-pipes', mint], ['duct']],
    southern: [['robot-wreck'], ['loose-cable']], mark: 'deck-x' },
  { material: 0, hue: amber, sign: 'sign-arrow', northern: [['ticket-kiosk', blue], ['emergency-post', amber]],
    southern: [['bench'], ['robot-wreck']], mark: 'deck-arrow' }
];

export const platformStyles = {
  entry: { material: 4, hue: blue, sign: 'sign-entry', northern: [['ticket-kiosk', blue], ['timetable', purple]],
    southern: [['bench'], ['snack-machine', mint]], mark: 'deck-arrow' },
  boss: { material: 2, hue: pink, sign: 'sign-warden', northern: [['pressure-pipes', purple], ['emergency-post', pink]],
    southern: [['robot-wreck'], ['scrap']], mark: 'deck-x' },
  secret: { material: 2, hue: purple, sign: 'sign-archive', northern: [['pressure-pipes', purple], ['timetable', purple]],
    southern: [['scrap'], ['loose-cable']], mark: 'deck-x' },
  safe: { material: 5, hue: mint, sign: 'sign-safe', northern: [['timetable', purple], ['snack-machine', mint]],
    southern: [['bench'], ['ticket-kiosk', blue]], mark: 'deck-arrow' }
} as const satisfies Record<string, PlatformStyle>;
