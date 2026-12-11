import type { EnemyId } from './catalog';
import { rotEnemies } from './data/rot-gear';
import { zeroEnemies } from './data/zero-gear';

export const MAX_SUMMONED_REMAINS = 32;

export type EnemyMaterial = 'metal' | 'organic' | 'signal' | 'flight';
const flyers = new Set<EnemyId>(['drone', 'repair', 'ironMite', 'rotMite', 'dataClone', 'chorusVoice', 'zeroSegment']);
const living = new Set<EnemyId>(['cyborg', 'samurai', 'bandit', 'runner', 'smuggler', 'psycho', 'merc']);
const signals = new Set<EnemyId>(['dataGhost', 'phantom', 'dataVirus', 'projector', 'singular', 'avatar', 'chorus']);

export function enemyMaterial(id: EnemyId): EnemyMaterial {
  if (flyers.has(id)) return 'flight';
  if (Object.hasOwn(zeroEnemies, id) || signals.has(id)) return 'signal';
  if (Object.hasOwn(rotEnemies, id) || living.has(id)) return 'organic';
  return 'metal';
}
