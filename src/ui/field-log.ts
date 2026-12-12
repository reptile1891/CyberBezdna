import { enemies, implants, weapons } from '../game/catalog';
import type { EnemyId, ImplantId } from '../game/catalog';
import { livingArms } from '../game/data/rot-gear';
import { hazards, type Attacker } from '../game/telemetry';
import type { RunView } from './view';

function combinations(run: RunView) {
  const has = (id: ImplantId) => run.implants.has(id);
  const m = run.cyber.modifiers;
  const list: string[] = [];
  if (m.chain > 1) list.push('Дуга достаёт до ' + Math.min(3, m.chain) + ' соседних целей');
  if (m.chain && has('coolant')) list.push('Молния отводит тепло');
  if (has('frost') && has('conductor')) list.push('Замедление проводит молнию');
  if (has('frost') && has('inertiaLoop')) list.push('Убийства замедленных целей чинят броню');
  const infection = m.nanites || has('wire') && run.gunIds.includes('mono') || m.drones && has('coilShot');
  if (infection && has('bloodMesh')) list.push('Гибель заражённых лечит');
  if (infection && (has('hive') || has('broodSkin'))) list.push('Из заражённых выходят дроны');
  if (infection && (m.infectionSpread || m.infectionDamage)) list.push('Усиленное заражение нанитами');
  if (m.drones || has('hive') || has('broodSkin') || run.cyber.tier && has('weldSwarm')) {
    if (has('coilShot')) list.push('Дроны заражают цели');
    if (has('droneMagnet')) list.push('Дроны стягивают врагов');
    if (has('droneLens')) list.push('Дополнительный выстрел дронов');
  }
  if (m.fields && m.fieldRadius) list.push('ЭМИ создаёт расширенное поле');
  if (has('mirrorGhost') && has('doubleExposure')) list.push('Ложная цель замедляет пули');
  if (has('skipFrame') && has('phaseLattice')) list.push('Фазовый рывок оставляет копию');
  if (has('deadPort') && has('cacheArmor')) list.push('Убийство подавленной цели чинит броню');
  if ((m.dashDamage || has('arcBoots')) && has('bloodRush')) list.push('Убийство рывком ускоряет следующий');
  if (has('siphon') && has('feeder') && run.gunIds.some(livingArms)) list.push('Живое оружие лечит до 3 HP');
  if (run.cyber.tier && has('redline') && has('heatSink')) list.push('Охлаждение усиленного ЭМИ');
  return list.join(' · ');
}

export function fieldLog(run: RunView) {
  const t = run.telemetry;
  const links = combinations(run);
  return `<section class="field-log">
    <div class="reef-model"><canvas width="768" height="64" aria-label="Риф с установленными имплантами"></canvas></div>
    <div><strong>РИФ / ЗА ЭКСПЕДИЦИЮ</strong>
    <div>Вампиризм <b>+${t.vampire} HP</b></div>
    <div>Уничтожено дронами <b>${t.droneKills}</b></div>
    <div>Урон цепной молнии <b>${Math.round(t.chain)}</b></div></div>
    ${run.assignment ? '<p><strong>Напарник</strong> · ' + run.assignment + '</p>' : ''}
    ${links ? '<p><strong>Связки</strong> · ' + links + '</p>' : ''}
  </section>`;
}

export function medicDebrief(from: Attacker) {
  switch (from) {
    case 'sniper': case 'laserDeck':
      return 'Риф, я видела, как по тебе прошёл луч. Если заметишь прицел, сразу уходи вбок.';
    case 'warden': case 'architect': case 'chorus': case 'zeroCore':
      return 'Я не смогла разобрать твоих последних слов за грохотом. Скажи ещё раз, я слушаю.';
    case 'network': case 'industry': case 'anomaly': case 'trap':
      return 'Знаешь, что меня пугает? Даже в пустом зале я могу тебя потерять.';
    case 'colony': case 'matriarch':
      return 'На последней записи ты кашлял. Сейчас дышишь ровно. Дай мне минуту, я ещё раз проверю лёгкие.';
    case 'cyborg': case 'butcher': case 'guard':
      return 'Он подошёл вплотную. Если опять прижмут к стене, попробуй отбиться импульсом.';
    default: return 'Слышу, как ты просишь меня убрать боль. Риф, посмотри на меня. Ты уже здесь.';
  }
}

export function attackerName(id: Attacker) {
  return Object.hasOwn(enemies, id) ? enemies[id as EnemyId].name : hazards[id as keyof typeof hazards];
}

function leader<T extends string>(scores: Partial<Record<T, number>>) {
  return (Object.keys(scores) as T[]).sort((a, b) => scores[b]! - scores[a]!)[0];
}

export function postmortem(run: RunView, records: string[]) {
  const { incoming, guns, modules } = run.telemetry;
  const last = incoming.at(-1);
  const gun = leader(guns), implant = leader(modules);
  const hits = incoming.map(h => {
    const age = Math.max(0, Math.round(run.elapsed - h.time));
    return `${attackerName(h.from)} −${Math.ceil(h.loss)} HP${age ? ' (' + age + ' с назад)' : ''}`;
  }).join(' → ');
  return `<section class="last-signal">
    ${last ? `<strong>Последний удар · ${attackerName(last.from)}</strong>
      <div>${hits}</div>` : ''}
    ${gun ? `<div>Больше всего прямого урона · <b>${weapons[gun].name} / ${Math.round(guns[gun]!)}</b></div>` : ''}
    ${implant ? `<div>Самый результативный имплант · <b>${implants[implant].name} / ${Math.round(modules[implant]!)}</b>
      <small>Лидер по сумме учтённого урона, лечения и ремонта брони. Совместные эффекты делятся поровну.</small></div>` : ''}
    <div>На глубине остались · ${run.gunIds.map(id => weapons[id].name).join(', ')} · импланты ×${run.implants.size} · аптечки ×${run.supplies.medkit} · глушилки ×${run.supplies.jammer}</div>
    ${records.length ? '<strong>Личный рекорд · ' + records.join(' · ') + '</strong>' : ''}
  </section>`;
}
