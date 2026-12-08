import type { WeaponId } from './catalog';

export const shotArt = {
  shard:    { flash: 'flash-cross',  scale: 0.75, recoil: 2, kick: 0.0010, sparks: 4, color: 0xc3f9ff },
  grave:    { flash: 'flash-cone',   scale: 1.05, recoil: 5, kick: 0.0040, sparks: 8, color: 0xffc183 },
  nerve:    { flash: 'flash-cross',  scale: 0.54, recoil: 1.3, kick: 0.0007, sparks: 3, color: 0xd1ffe5 },
  prism:    { flash: 'flash-pulse',  scale: 0.92, recoil: 2.4, kick: 0.0014, sparks: 4, color: 0xff93df },
  pulse:    { flash: 'flash-pulse',  scale: 1.14, recoil: 3.8, kick: 0.0026, sparks: 5, color: 0xdcc8ff },
  parasite: { flash: 'flash-plasma', scale: 0.69, recoil: 1.8, kick: 0.0010, sparks: 4, color: 0xaaffcb },
  collapse: { flash: 'flash-plasma', scale: 1.17, recoil: 4.7, kick: 0.0035, sparks: 6, color: 0xd0a6ff },
  mono: { flash: 'flash-cone', scale: 1.33, recoil: 1, kick: .002, sparks: 7, color: 0xff80d2 },
  hornet: { flash: 'flash-cross', scale: .58, recoil: 1.4, kick: .001, sparks: 4, color: 0xffde86 },
  rift: { flash: 'flash-pulse', scale: 1.43, recoil: 5.2, kick: .004, sparks: 8, color: 0xdb9aff },
  corrosion: { flash: 'flash-plasma', scale: .83, recoil: 2, kick: .0015, sparks: 6, color: 0xb9ff61 },
  boomer: { flash: 'flash-cross', scale: .92, recoil: 2.7, kick: .0015, sparks: 5, color: 0x6eedff },
  forge: { flash: 'flash-plasma', scale: 1.38, recoil: 4, kick: .0029, sparks: 7, color: 0xff9b54 },
  rail: { flash: 'flash-pulse', scale: 1.6, recoil: 7, kick: .0048, sparks: 8, color: 0x9deaff },
  cyclone: { flash: 'flash-cone', scale: .75, recoil: 1.5, kick: .001, sparks: 4, color: 0xffd871 },
  magnetar: { flash: 'flash-cross', scale: 1.2, recoil: 3, kick: .0021, sparks: 5, color: 0x9da2ff },
  cutter: { flash: 'flash-cross', scale: .56, recoil: .8, kick: 0, sparks: 1, color: 0x92efff },
  overloader: { flash: 'flash-plasma', scale: 1.1, recoil: 3.8, kick: .0025, sparks: 5, color: 0xff7048 },
  symbiont: { flash: 'flash-cross', scale: .8, recoil: 1.8, kick: .0012, sparks: 4, color: 0xacff83 },
  spore: { flash: 'flash-plasma', scale: .8, recoil: 2.2, kick: .0014, sparks: 3, color: 0xbbff73 },
  acid: { flash: 'flash-plasma', scale: 1.12, recoil: 3.2, kick: .002, sparks: 6, color: 0x9dfa38 },
  neuro: { flash: 'flash-pulse', scale: .85, recoil: 2, kick: .0016, sparks: 4, color: 0x76fcdd },
  bone: { flash: 'flash-cone', scale: 1.6, recoil: 5, kick: .004, sparks: 6, color: 0xff9fce },
  hydra: { flash: 'flash-pulse', scale: 1.10, recoil: 3.3, kick: .0022, sparks: 5, color: 0xa4a3ff },
  thermite: { flash: 'flash-plasma', scale: 0.88, recoil: 3, kick: 0.0020, sparks: 6, color: 0xffae76 }
} satisfies Record<WeaponId, { flash: string; scale: number; recoil: number; kick: number; sparks: number; color: number }>;
