import type { WeaponId } from './catalog';

export const mechanisms = {
  slide: { flash: 'cross', reload: 'slide', tracer: 'bolt', casing: 'brass', shake: 52 },
  pump: { flash: 'cone', reload: 'pump', tracer: 'bolt', casing: 'shell', shake: 86 },
  auto: { flash: 'cross', reload: 'slide', tracer: 'bolt', casing: 'brass', shake: 44 },
  coil: { flash: 'rails', reload: 'cell', tracer: 'pulse', casing: '', shake: 72 },
  lens: { flash: 'halo', reload: 'cell', tracer: 'pulse', casing: '', shake: 55 },
  mass: { flash: 'inward', reload: 'chamber', tracer: 'orbit', casing: '', shake: 92 },
  plasma: { flash: 'vent', reload: 'chamber', tracer: 'ember', casing: '', shake: 64 },
  organic: { flash: 'spit', reload: 'membrane', tracer: 'spore', casing: '', shake: 56 },
  disk: { flash: 'halo', reload: 'spool', tracer: 'disk', casing: '', shake: 62 },
  whip: { flash: 'lash', reload: 'spool', tracer: 'none', casing: '', shake: 60 },
  crush: { flash: 'cleave', reload: 'spool', tracer: 'none', casing: '', shake: 85 },
  beam: { flash: 'rails', reload: 'cell', tracer: 'none', casing: '', shake: 65 },
  rail: { flash: 'rails', reload: 'chamber', tracer: 'none', casing: '', shake: 96 },
  rotor: { flash: 'cone', reload: 'chamber', tracer: 'bolt', casing: 'brass', shake: 48 },
  phase: { flash: 'split', reload: 'phase', tracer: 'pulse', casing: '', shake: 65 },
  arc: { flash: 'split', reload: 'cell', tracer: 'zigzag', casing: '', shake: 59 },
  annihilate: { flash: 'inward', reload: 'phase', tracer: 'pulse', casing: '', shake: 92 }
} as const;

type Mechanism = keyof typeof mechanisms;
export type ReloadGesture = typeof mechanisms[Mechanism]['reload'];

function feel(kind: Mechanism, settle: number, lift: number, reach: number, report: number) {
  return { ...mechanisms[kind], settle, lift, reach, report };
}

export const weaponFeel = {
  verdict: feel('slide', .24, .39, 17, .75), lullaby: feel('coil', .16, .19, 20, 1.24),
  mincer: feel('disk', .32, .37, 22, .72), fault: feel('phase', .13, .14, 18, 1.35),
  shard: feel('slide', .105, .17, 15, 1.02), grave: feel('pump', .245, .33, 12, .95),
  nerve: feel('auto', .073, .09, 11, 1.04), prism: feel('lens', .13, .12, 21, 1.01),
  pulse: feel('coil', .175, .20, 27, .99), parasite: feel('organic', .14, .20, 13, .95),
  collapse: feel('mass', .29, .41, 21, .94), thermite: feel('plasma', .17, .24, 19, 1.02),
  mono: feel('whip', .16, .94, 31, 1.09), hornet: feel('auto', .085, .11, 16, 1.07),
  rift: feel('mass', .245, .34, 24, 1.02), corrosion: feel('organic', .12, .18, 19, 1.02),
  boomer: feel('disk', .168, .23, 18, 1.04), forge: feel('plasma', .23, .28, 24, .93),
  rail: feel('rail', .30, .38, 35, .97), cyclone: feel('rotor', .096, .095, 19, 1.05),
  magnetar: feel('mass', .164, .20, 18, 1.10), cutter: feel('beam', .066, .04, 13, 1.04),
  overloader: feel('plasma', .19, .27, 24, .98), symbiont: feel('organic', .115, .12, 14, 1.06),
  spore: feel('organic', .15, .16, 17, .92), acid: feel('plasma', .18, .24, 21, 1.07),
  neuro: feel('coil', .125, .14, 20, 1.12), bone: feel('crush', .26, .68, 34, .94),
  hydra: feel('organic', .18, .22, 23, 1.09), phaser: feel('phase', .14, .14, 22, .97),
  zero: feel('lens', .112, .11, 15, 1.08), recursion: feel('arc', .13, .18, 19, 1.04),
  glitchGun: feel('arc', .15, .22, 25, .97), horizon: feel('mass', .25, .30, 25, .91),
  echoGun: feel('phase', .12, .12, 17, 1.02), disintegrator: feel('beam', .19, .25, 26, .94),
  protocol: feel('coil', .12, .13, 17, 1.07), omega: feel('rail', .27, .33, 31, .96),
  boundary: feel('phase', .23, .30, 26, .96), paradoxGun: feel('phase', .155, .19, 23, 1.02),
  chronos: feel('lens', .105, .09, 18, .99), antimatter: feel('annihilate', .27, .36, 27, .96),
  absolute: feel('rail', .29, .34, 38, .92), zeroPoint: feel('mass', .198, .27, 23, 1.04)
} satisfies Record<WeaponId, ReturnType<typeof feel>>;

export const reloadCue: Record<ReloadGesture, 'reload-out' | 'reload-pump' | 'reload-cell' | 'reload-chamber' | 'reload-spool' | 'reload-organic' | 'reload-phase'> = {
  slide: 'reload-out', pump: 'reload-pump', cell: 'reload-cell', chamber: 'reload-chamber',
  spool: 'reload-spool', membrane: 'reload-organic', phase: 'reload-phase'
};

export function reloadPose(kind: ReloadGesture, progress: number) {
  const phase = Math.max(0, Math.min(1, progress));
  const dip = Math.sin(Math.PI * phase);
  switch (kind) {
    case 'slide': return { back: 3 * dip, side: 5 * dip, twist: .68 * dip };
    case 'pump': return { back: 7 * dip, side: 2 * dip, twist: -.42 * dip };
    case 'cell': return { back: 4 * dip, side: -4 * dip, twist: -.64 * dip };
    case 'chamber': return { back: 5 * dip, side: 4 * dip, twist: 1.02 * dip };
    case 'membrane': return { back: 3 * dip, side: 3 * dip, twist: Math.sin(phase * Math.PI * 4) * .19 * dip };
    case 'spool': return { back: 5 * dip, side: 5 * dip, twist: Math.sin(phase * Math.PI * 2) * .7 };
    case 'phase': return { back: 2 * dip, side: -5 * dip, twist: -.18 * dip };
  }
}
