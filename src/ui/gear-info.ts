import { implants, weapons } from '../game/catalog';
import type { ImplantId, WeaponId } from '../game/catalog';
import { weaponPartners } from '../game/gear-pools';

export function weaponInfo(id: WeaponId, installed?: ReadonlySet<ImplantId>) {
  const weapon = weapons[id];
  const range = Math.round((id === 'boomer' ? weapon.range - 120 : weapon.range) / 16);
  const magazine = Math.ceil(weapon.magazine * (installed?.has('chamber') ? 1.35 : 1));
  const reload = (weapon.reload * (installed?.has('loader') ? .7 : 1)).toFixed(1).replace('.', ',');
  const pierce = weapon.pierce + Number(installed?.has('needle') ?? false);
  const penetrates = id === 'mono' || id === 'bone' ? 'Целей за взмах' : 'Целей по линии';
  const damage = installed?.has('cascade') ? Math.ceil(weapon.damage * 1.25) : weapon.damage;
  const partners = weaponPartners(id);
  const suggested = partners.find(implant => installed?.has(implant)) ?? partners[0];
  return `<div class="weapon-spec">Урон <b>${damage}${weapon.pellets > 1 ? ' × ' + weapon.pellets : ''}</b> · Магазин <b>${magazine}</b> · Перезарядка <b>${reload} с</b></div>
    <div class="weapon-spec">Дальность <b>≈ ${range} клеток</b>${pierce > 0 ? ' · ' + penetrates + ' <b>' + (pierce + 1) + '</b>' : ''}
    · Сочетание <b>${implants[suggested].name}</b></div>`;
}
