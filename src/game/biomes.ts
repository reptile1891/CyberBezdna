import type { EnemyId } from './catalog';

export type BiomeId = 'metro' | 'slums';
interface Biome { name: string; depth: string; boss: EnemyId; next?: BiomeId }
export const biomes: Record<BiomeId, Biome> = {
  metro: { name: 'Мёртвое метро', depth: '−01', boss: 'warden', next: 'slums' },
  slums: { name: 'Неоновые трущобы', depth: '−02', boss: 'butcher' }
};
