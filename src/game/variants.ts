import { weapons, type WeaponId } from './catalog';
import { randomFrom } from './world';

export const variants = {
  capacitor: ['Экспериментальный конденсатор','Центральный заряд замедляет первую цель на секунду и бьёт током ещё одного врага рядом на 12 урона.'],
  worn: ['Сорванный ограничитель','Темп выше на 25%. Магазин меньше примерно на четверть.'],
  sabot: ['Плотный сердечник','Пробивает дополнительную цель. Перезарядка дольше на 15%.'],
  vent: ['Теплоотвод','Каждый выстрел снимает 2 ед. нагрева.'],
  rebound: ['Отражатель','Дополнительный рикошет. Дальность полёта меньше на 15%.']
} as const;
export type Variant = keyof typeof variants;
export const validVariant = (v: unknown) => v === undefined || typeof v === 'string' && Object.hasOwn(variants, v);

export function findVariant(id: WeaponId, seed: number, room: number): Variant | undefined {
  const rand = randomFrom(seed ^ Math.imul(room+1, 0x7a35af6));
  if (rand() > .43) return;
  const pool: Variant[] = ['vent','sabot'];
  if (weapons[id].magazine >= 4) pool.push('worn');
  if (weapons[id].speed && id !== 'mono' && id !== 'bone' && id !== 'rail' && id !== 'cutter' &&
      id !== 'disintegrator' && id !== 'absolute') {
    pool.push('capacitor');
    if (id !== 'boomer') pool.push('rebound');
  }
  return pool[Math.floor(rand()*pool.length)];
}

export const capacity = (id: WeaponId, chamber: boolean, v?: Variant) =>
  Math.ceil(weapons[id].magazine * (chamber ? 1.35 : 1) * (v === 'worn' ? .75 : 1));
export const reloadTime = (id: WeaponId, loader: boolean, v?: Variant) =>
  weapons[id].reload * (loader ? .7 : 1) * (v === 'sabot' ? 1.15 : 1);
export const interval = (id: WeaponId, v?: Variant) => weapons[id].interval * (v === 'worn' ? .8 : 1);
export const reach = (id: WeaponId, v?: Variant) => weapons[id].range * (v === 'rebound' ? .85 : 1);
