import { zeroEvents } from './data/zero-events';
import { dataEvents } from './data/necropolis-events';
import { rotEvents } from './data/rot-events';
import { ironEvents } from './data/iron-events';
import { slumEvents } from './data/slum-events';
import { eventDefinitions, metroEvents } from './data/events';
import type { EventChoice, EventCost, EventDefinition, EventId, EventOutcome } from './data/events';
import { isRecordId } from './data/records';
import type { RecordId } from './data/records';
import type { EnemyId } from './catalog';
import { randomFrom } from './world';
import type { Metro } from './world';

export const EVENTS_PER_DIVE = 8;
export const DUPLICATE_EVENT_IMPLANT_CREDITS = 25;

export interface ExpeditionEvent {
  id: EventId;
  roomId: number;
  record: RecordId;
  phase: 'ready' | 'pending' | 'fight' | 'done';
  choice?: number;
  outcome?: number;
  left?: number;
  foes?: number[];
}

function shuffled<T>(items: readonly T[], random: () => number) {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const next = Math.floor(random() * (i + 1));
    [values[i], values[next]] = [values[next], values[i]];
  }
  return values;
}

export function planEvents(metro: Metro): ExpeditionEvent[] {
  const random = randomFrom(metro.seed ^ 0x3e31f43b);
  const rooms = shuffled(metro.rooms.filter(room => room.kind === 'combat' && !room.relay && !room.safe), random);
  const count = { metro: 3, slums: 5, iron: 6, rot: EVENTS_PER_DIVE, data: EVENTS_PER_DIVE, zero: EVENTS_PER_DIVE }[metro.biome];
  if ((metro.biome === 'iron' || metro.biome === 'rot' || metro.biome === 'data' || metro.biome === 'zero') && rooms.length < count) {
    rooms.push(...metro.relays.slice(0, count - rooms.length));
  }
  const pool = metro.biome === 'metro' ? Object.keys(metroEvents) : Object.keys(metro.biome === 'zero' ? zeroEvents : metro.biome === 'data' ? dataEvents : metro.biome === 'rot' ? rotEvents : metro.biome === 'iron' ? ironEvents : slumEvents);
  const ids = shuffled(pool as EventId[], random);
  return rooms.slice(0, count).map((room, index) => {
    const id = ids[index];
    const records = eventDefinitions[id].records;
    const record = records[Math.floor(random() * records.length)];
    return { id, roomId: room.id, record, phase: 'ready' };
  });
}

export function eventDefinition(site: ExpeditionEvent): EventDefinition {
  return eventDefinitions[site.id];
}

export function copyEvents(sites: readonly ExpeditionEvent[]) {
  return sites.map(site => ({ ...site, foes: site.foes && [...site.foes] }));
}

function outcomeFor(site: ExpeditionEvent) {
  return eventDefinition(site).choices[site.choice ?? -1]?.outcomes[site.outcome ?? -1];
}

const index = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function isExpeditionEvent(value: unknown): value is ExpeditionEvent {
  if (!value || typeof value !== 'object') return false;
  const site = value as Partial<ExpeditionEvent>;
  if (typeof site.id !== 'string' || !Object.hasOwn(eventDefinitions, site.id) ||
      !index(site.roomId) || site.roomId >= 16 || !isRecordId(site.record)) return false;
  const definition: EventDefinition = eventDefinitions[site.id];
  if (!definition.records.includes(site.record)) return false;
  if (site.phase === 'ready') return true;
  if (!index(site.choice) || !index(site.outcome) || !definition.choices[site.choice]?.outcomes[site.outcome]) return false;
  if (site.phase === 'done') return true;
  if (site.phase === 'pending') {
    return typeof site.left === 'number' && Number.isFinite(site.left) && site.left >= 0 && site.left <= 3;
  }
  return site.phase === 'fight' && Array.isArray(site.foes) &&
    site.foes.length > 0 && site.foes.length <= 8 && site.foes.every(index);
}

function rollOutcome(choice: EventChoice, random: () => number) {
  let draw = random() * choice.outcomes.reduce((total, outcome) => total + (outcome.weight ?? 1), 0);
  for (const [index, outcome] of choice.outcomes.entries()) {
    draw -= outcome.weight ?? 1;
    if (draw < 0) return index;
  }
  return choice.outcomes.length - 1;
}

export class EventFlow {
  constructor(readonly sites: ExpeditionEvent[], private readonly seed: number, private readonly hooks: {
    canPay: (cost?: EventCost) => boolean;
    pay: (cost?: EventCost) => void;
    deploy: (foes: readonly EnemyId[]) => number[];
    alive: (ids: readonly number[]) => boolean;
    started: (site: ExpeditionEvent) => void;
    ambush: () => void;
    finish: (site: ExpeditionEvent, outcome: EventOutcome) => void;
    save: () => void;
  }) {}

  choose(site: ExpeditionEvent, choiceIndex: number) {
    if (site.phase !== 'ready') return;
    const choice = eventDefinition(site).choices[choiceIndex];
    if (!choice || !this.hooks.canPay(choice.cost)) return;
    const random = randomFrom(this.seed ^ Math.imul(site.roomId + 1, 0x4253fef) ^ Math.imul(choiceIndex + 1, 0xb47c19));
    this.hooks.pay(choice.cost);
    site.choice = choiceIndex;
    site.outcome = rollOutcome(choice, random);
    const outcome = choice.outcomes[site.outcome];
    if (outcome.foes?.length || outcome.wait) {
      site.phase = 'pending';
      site.left = outcome.wait ?? 0.65;
      this.hooks.started(site);
      this.hooks.save();
    } else {
      this.finish(site, outcome);
    }
  }

  update(roomId: number, dt: number) {
    const site = this.sites.find(candidate => candidate.roomId === roomId &&
      (candidate.phase === 'pending' || candidate.phase === 'fight'));
    if (!site) return;
    const outcome = outcomeFor(site);
    if (!outcome) return;
    if (site.phase === 'fight') {
      if (!this.hooks.alive(site.foes ?? [])) this.finish(site, outcome);
      return;
    }
    site.left = Math.max(0, (site.left ?? 0) - dt);
    if (site.left > 0) return;
    if (outcome.foes?.length) {
      const foes = this.hooks.deploy(outcome.foes);
      if (!foes.length) return;
      site.phase = 'fight';
      site.foes = foes;
      this.hooks.ambush();
      this.hooks.save();
    } else {
      this.finish(site, outcome);
    }
  }

  private finish(site: ExpeditionEvent, outcome: EventOutcome) {
    site.phase = 'done';
    this.hooks.finish(site, outcome);
  }
}
