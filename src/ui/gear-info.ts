import { gearIcon } from './gear-art';
import type { Stats } from './storage';
import { variants, capacity, reloadTime, interval, reach, type Variant } from '../game/variants';
import { implants, weapons } from '../game/catalog';
import type { ImplantId, WeaponId } from '../game/catalog';
import { weaponPartners } from '../game/gear-pools';

export function weaponInfo(id: WeaponId, installed?: ReadonlySet<ImplantId>, variant?: Variant) {
  const weapon = weapons[id];
  const range = Math.round((id === 'boomer' || id === 'mincer' ? weapon.range - 120 : reach(id, variant)) / 16);
  const magazine = capacity(id, !!installed?.has('chamber'), variant);
  const reload = reloadTime(id, !!installed?.has('loader'), variant).toFixed(1).replace('.', ',');
  const pierce = weapon.pierce + Number(variant === 'sabot') + Number(installed?.has('needle') ?? false);
  const rebounds = weapon.bounce + Number(variant === 'rebound') + Number(installed?.has('mirror') ?? false);
  const pace = (1 / interval(id, variant)).toFixed(1).replace('.', ',');
  const penetrates = id === 'mono' || id === 'bone' ? 'Целей за взмах' : 'Целей по линии';
  const damage = installed?.has('cascade') ? Math.ceil(weapon.damage * 1.25) : weapon.damage;
  const partners = weaponPartners(id);
  const suggested = partners.find(implant => installed?.has(implant)) ?? partners[0];
  const badge = variant ? `<div class="weapon-spec"><b>◆ ${variants[variant][0]}</b> · ${variants[variant][1]}</div>` : '';
  return `${badge}<div class="weapon-spec">Урон <b>${damage}${weapon.pellets > 1 ? ' × ' + weapon.pellets : ''}</b> · Магазин <b>${magazine}</b> · Перезарядка <b>${reload} с</b></div>
    <div class="weapon-spec">Дальность <b>≈ ${range} клеток</b>${pierce > 0 ? ' · ' + penetrates + ' <b>' + (pierce + 1) + '</b>' : ''}
    ${rebounds ? ' · Рикошеты <b>' + rebounds + '</b>' : ''}</div>
    <div class="weapon-spec">${id === 'cyclone' ? 'Стартовый темп' : 'Темп'} <b>${pace}/с</b> · Сочетание <b>${implants[suggested].name}</b></div>`;
}

export function weaponComparison(incoming: WeaponId, slots: readonly WeaponId[], active: number, installed: ReadonlySet<ImplantId>, mods: (Variant | undefined)[], incomingMod?: Variant) {
  const card = (id: WeaponId, label: string, mod?: Variant) => `<small>${label} · ${weapons[id].type}</small><h3>${weapons[id].name}</h3>
    <p>${weapons[id].description}</p>${weaponInfo(id, installed, mod)}`;
  return `<div class="weapon-compare">
    <article class="starter-card selected">${card(incoming, 'Новое оружие', incomingMod)}</article>
    ${slots.map((id, index) => `<article class="starter-card">${card(id, `Слот ${index + 1}${index === active ? ' · в руках' : ''}`, mods[index])}
      <button class="btn" type="button" data-replace-slot="${index}" ${slots.includes(incoming) && id !== incoming ? "disabled" : ""}>Заменить «${weapons[id].name}»</button></article>`).join('')}
  </div>`;
}

interface Synergy { ids: readonly ImplantId[]; description: string }
const synergies: readonly Synergy[] = [
  { ids: ['arc', 'relayCoil', 'stormLens'], description: 'Цепь поражает больше целей, а «Штормовая линза» усиливает её при перегрузке.' },
  { ids: ['arc', 'relayCoil', 'coolant'], description: 'Попадания цепной молнии отводят тепло.' },
  { ids: ['frost', 'conductor'], description: 'Замедление подготавливает врага к следующей цепной молнии.' },
  { ids: ['frost', 'inertiaLoop'], description: 'Уничтожение замедленного врага возвращает броню.' },
  { ids: ['brood', 'nanospore', 'sporeNet'], description: 'Наниты заражают цели, а усилители повышают урон или распространение.' },
  { ids: ['brood', 'bloodMesh', 'hive', 'broodSkin'], description: 'Заражённые цели после гибели дают лечение или вызывают поддержку.' },
  { ids: ['choirMind', 'relayDrone', 'swarm', 'droneLens', 'coilShot', 'droneMagnet'], description: 'Дроны получают дополнительный выстрел, заражение или магнитный импульс в зависимости от модулей.' },
  { ids: ['orbitChip', 'gravityWell', 'gravityShear', 'lensCoil'], description: 'Поле ЭМИ можно усилить по радиусу, притяжению или замедлению.' },
  { ids: ['ram', 'redSheath', 'edge', 'arcBoots', 'phase'], description: 'Рывок наносит больше урона или восстанавливается быстрее.' },
  { ids: ['wire', 'hive', 'bloodMesh'], description: 'Мононить заражает цели перед эффектами, которые срабатывают при убийстве.' },
  { ids: ['skipFrame', 'phaseLattice', 'doubleExposure'], description: 'Фазовый рывок может оставить ложную цель, которую продлевает «Двойная экспозиция».' },
  { ids: ['mirrorGhost', 'doubleExposure'], description: 'Ложная цель держится дольше и замедляет снаряды.' },
  { ids: ['redline', 'heatSink', 'quench'], description: 'Отвод тепла помогает чаще использовать усиленный импульс.' },
  { ids: ['deadPort', 'cacheArmor'], description: 'Уничтожение целей с подавленной технологией восстанавливает броню.' },
  { ids: ['siphon', 'feeder'], description: 'Живое оружие восстанавливает до 3 HP за срабатывание.' }
];

export function implantSynergies(id: ImplantId, installed: ReadonlySet<ImplantId>) {
  const matches = synergies.flatMap(rule => {
    if (!rule.ids.includes(id)) return [];
    const peers = rule.ids.filter(peer => peer !== id && installed.has(peer));
    return peers.length ? [`<span class="implant-pair"><b>С ${peers.map(peer => implants[peer].name).join(', ')}</b> · ${rule.description}</span>`] : [];
  });
  return matches.slice(0, 2).join('');
}

// Only real expeditions contribute. The practice range has no active checkpoint.
export function fieldBook({ career, activeRun }: Stats) {
  const weaponsList = Object.keys(weapons) as WeaponId[];
  const fired = weaponsList.filter(id => career.shots[id] || activeRun?.expedition?.shots[id]);
  const installed = career.testedImplants;
  const entry = (title:string, contents:string) =>
    `<details class="field-notes"><summary>${title}</summary><div class="record-list">${contents}</div></details>`;
  return entry(`Оружие в деле · ${fired.length} / ${weaponsList.length}`, fired.map(id =>
    `<article><small>${weapons[id].type}</small><h3>${gearIcon(id)} ${weapons[id].name}</h3>
      <p>${weapons[id].description}</p>${weaponInfo(id)}</article>`).join('') || '<p>Здесь появится оружие, из которого ты стрелял в экспедициях.</p>') +
    entry(`Испытанные импланты · ${installed.length} / ${Object.keys(implants).length}`,
      [...installed].reverse().map(id => {
        const part = implants[id];
        const partners = fired.filter(gun => weaponPartners(gun).includes(id)).map(gun => weapons[gun].name);
        return `<article><small>${part.family} · нагрузка ${part.load}</small>
          <h3>${gearIcon(`implant-${id}`)} ${part.name}</h3><p>${part.text}</p>
          ${partners.length ? `<small>Попробуй вместе с «${partners.slice(0,3).join('», «')}»</small>` : ''}</article>`;
      }).join('') || '<p>Установи имплант в экспедиции, чтобы сохранить его описание.</p>');
}
