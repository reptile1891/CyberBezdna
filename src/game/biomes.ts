import type { EnemyId } from './catalog';

export type BiomeId = 'metro' | 'slums' | 'iron' | 'rot';
interface Biome { name: string; depth: string; boss: EnemyId; next?: BiomeId }
export const biomes: Record<BiomeId, Biome> = {
  metro: { name: 'Мёртвое метро', depth: '−01', boss: 'warden', next: 'slums' },
  slums: { name: 'Неоновые трущобы', depth: '−02', boss: 'butcher', next: 'iron' },
  iron: { name: 'Железные недра', depth: '−03', boss: 'architect', next: 'rot' },
  rot: { name: 'Зелёная гниль', depth: '−04', boss: 'matriarch' }
};

export const isBiome = (value: unknown): value is BiomeId => typeof value === 'string' && Object.hasOwn(biomes, value);
