import type { WeaponId } from './catalog';

export const shotArt = {
  shard:    { flash: 'flash-cross',  scale: 0.75, recoil: 2, kick: 0.0010, sparks: 4, color: 0xc3f9ff },
  grave:    { flash: 'flash-cone',   scale: 1.05, recoil: 5, kick: 0.0040, sparks: 8, color: 0xffc183 },
  nerve:    { flash: 'flash-cross',  scale: 0.54, recoil: 1.3, kick: 0.0007, sparks: 3, color: 0xd1ffe5 },
  prism:    { flash: 'flash-pulse',  scale: 0.92, recoil: 2.4, kick: 0.0014, sparks: 4, color: 0xff93df },
  pulse:    { flash: 'flash-pulse',  scale: 1.14, recoil: 3.8, kick: 0.0026, sparks: 5, color: 0xdcc8ff },
  parasite: { flash: 'flash-plasma', scale: 0.69, recoil: 1.8, kick: 0.0010, sparks: 4, color: 0xaaffcb },
  collapse: { flash: 'flash-plasma', scale: 1.17, recoil: 4.7, kick: 0.0035, sparks: 6, color: 0xd0a6ff },
  thermite: { flash: 'flash-plasma', scale: 0.88, recoil: 3, kick: 0.0020, sparks: 6, color: 0xffae76 }
} satisfies Record<WeaponId, { flash: string; scale: number; recoil: number; kick: number; sparks: number; color: number }>;
