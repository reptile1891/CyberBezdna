import type { EnemyId } from './catalog';
import { rotEnemies } from './data/rot-gear';
import { zeroEnemies } from './data/zero-gear';

export const MAX_SUMMONED_REMAINS = 32;

export type EnemyMaterial = 'metal' | 'organic' | 'signal' | 'flight';
const flyers = new Set<EnemyId>(['drone', 'repair', 'ironMite']);
const living = new Set<EnemyId>(['cyborg', 'samurai', 'bandit', 'runner', 'smuggler', 'psycho', 'merc', 'butcher']);
const signals = new Set<EnemyId>(['dataGhost', 'phantom', 'dataVirus', 'projector', 'singular', 'avatar', 'chorus', 'dataClone', 'chorusVoice']);
const floating = new Set<EnemyId>(['dataGhost', 'phantom', 'dataVirus', 'singular', 'chorus', 'dataClone', 'chorusVoice',
  'interceptor', 'zeroSegment', 'zeroCore', 'seraph', 'executor', 'reflection', 'fragment', 'singularity', 'chronograph']);

export function hovers(id: EnemyId) { return flyers.has(id) || floating.has(id); }

// Keep the big silhouettes inside the arena, including their head ornaments.
const scales: Partial<Record<EnemyId, number>> = {
  warden: .92, butcher: 1, architect: 1, matriarch: .94, chorus: .94, zeroCore: .83,
  breaker: 1.04, disposer: .93
};
export function enemyScale(id: EnemyId) { return scales[id] ?? 1; }

export function enemyMaterial(id: EnemyId): EnemyMaterial {
  if (flyers.has(id)) return 'flight';
  if (Object.hasOwn(zeroEnemies, id) || signals.has(id)) return 'signal';
  if (Object.hasOwn(rotEnemies, id) || living.has(id)) return 'organic';
  return 'metal';
}
