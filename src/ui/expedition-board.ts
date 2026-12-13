import { objective } from '../game/data/leads';
import { shift, shiftKey } from '../game/data/second-shift';
import type { BiomeId } from '../game/biomes';
import { lines, lineIds, lineProgress } from '../game/data/metro-lines';
import type { ExpeditionProgress } from '../game/expedition';
import { biomes } from '../game/biomes';
import { weapons } from '../game/catalog';
import { conditions, conditionIds, contractBonus, contractText, contractTitle, depths, diveKits } from '../game/expedition';
import type { ContractOffer, ExpeditionPlan } from '../game/expedition';
import type { CrewId } from '../game/data/shelter-story';
import { achievements, badges, favorite, hasEnding, hasReturned } from './career';
import type { Stats } from './storage';

export function errandStatus(stats:Stats,p:ExpeditionProgress,biome:BiomeId) {
  if (p.plan.extended) {
    const chapter = shift[biome];
    const received = chapter.messages.filter((_, i) => p.signals?.includes(shiftKey(biome,i)));
    const decision = chapter.offers.find((_, i) => p.signals?.includes(shiftKey(biome,i+3)));
    const task = decision ? decision[0] : received.length === 3 ? 'Прими вызов у шлюза спуска' : 'Зачисти узлы ◉ в любом порядке';
    return `<p class="map-exits">Вторая смена · ${chapter.title} · ${received.length}/3 · ${task}</p>
      ${received.length ? `<details class="dispatch-note"><summary>Прослушано · ${chapter.speaker}</summary>
        ${received.map(text=>`<p>${text}</p>`).join('')}</details>` : ''}`;
  }
  const metro = biome === 'metro';
  const id=p.plan.line;
  if(!id || stats.errands[id]) return '';
  const line=lines[id];
  const status=p.parcel ? 'Запись получена. Вернись живым.' : !metro ? 'Метро пройдено без записи' :
    line.goal+' · '+lineProgress(p)+'/'+line.count;
  return `<p class="map-exits">${line.name} · ${line.speaker} · ${status}</p>`;
}

export function boardMarkup(stats: Stats, plan: ExpeditionPlan, offers: ContractOffer[], portrait: string, tip: string) {
  const graduated = hasEnding(stats);
  const veteran = hasReturned(stats);
  const condition = plan.condition && conditions[plan.condition];
  const kit = diveKits[plan.biome];
  const line=plan.line && lines[plan.line];
  return `<div class="dispatch-header">
      <div><div class="dialog-kicker">УБЕЖИЩЕ · ЧАСТОТА КИРЫ</div><h2>Подготовка экспедиции</h2>
      <p>«Выбери маршрут. Если хочешь, возьми ещё и контракт».</p></div>
      <img src="${portrait}" alt="Кира" width="72" height="72">
    </div>
    <div class="dispatch-selects">
      <label>Маршрут <select name="expedition-route">
        <option value="campaign" ${plan.mode === 'campaign' && !plan.extended ? 'selected' : ''}>Кампания</option>
        <option value="extended" ${plan.extended ? 'selected' : ''}>Вторая смена · длинная</option>
        <optgroup label="Глубинные вылазки">
        ${depths.map(id => `<option value="${id}" ${plan.mode === 'dive' && plan.biome === id ? 'selected' : ''} ${graduated ? '' : 'disabled'}>
          ${biomes[id].depth} · ${biomes[id].name}</option>`).join('')}
        </optgroup>
      </select></label>
      <label>Особое условие <select name="expedition-condition" ${veteran ? '' : 'disabled'}>
        <option value="">Обычные условия</option>
        ${conditionIds.map(id => `<option value="${id}" ${plan.condition === id ? 'selected' : ''}>${conditions[id].name}</option>`).join('')}
      </select></label>
      ${plan.mode==='campaign' && !plan.extended ? `<label class="line-select">Ветка метро
        <select name="metro-line"><option value="">Обычный спуск</option>
          ${lineIds.map(id=>`<option value="${id}" ${plan.line===id?'selected':''}>${lines[id].name} · ${lines[id].speaker}${stats.errands[id]?' ✓':''}</option>`).join('')}
        </select></label>` : ''}
    </div>
    ${plan.extended ? `<div class="line-job"><strong>Вторая смена · 6 глубин по 15 секторов</strong>
      <p>В день Обрыва двенадцать железнодорожников вернулись на станцию за детьми. Помоги Кире выяснить, куда ушёл их поезд.</p>
      Помимо двух реле и босса, на каждом этаже зачисти три узла ◉ на карте. У шлюза реши, кому помочь. Записи останутся в архиве даже после гибели.</div>` : ''}
    ${plan.mode==='campaign' && stats.leads.active!==undefined ? '<p class="line-job">Личное дело · '+objective(stats.leads)+'</p>' : ''}
    ${line && plan.line ? `<div class="line-job"><strong>${line.name} · ${line.layout}</strong>
      ${stats.errands[plan.line] ? `<p>«${line.title}» · запись доставлена${stats.errands[plan.line]==='waiting'?' · поговори в убежище':''}.</p>` :
        `<p>${line.speaker} · «${line.request}»</p><b>${line.goal} и вернись живым.</b> Поговори в убежище, чтобы получить снимок.`}
      </div>` : ''}
    ${plan.mode === 'dive' ? `<p class="dispatch-note">Отдельная вылазка на один этаж. Для сдачи контракта нужны два реле, победа над боссом и эвакуация.
      Стартовый комплект — «Осколок», «${weapons[kit.gun].name}», импланты ${kit.implants.length} · аптечки ${kit.medkit} · глушилки ${kit.jammer}.</p>` :
      !graduated ? '<p class="dispatch-note">Глубинные вылазки откроются после сюжетного решения у ядра.</p>' : ''}
    ${condition ? `<p class="dispatch-note dispatch-risk">${condition.risk} <b>+${condition.bonus} ядра</b> за возвращение после победы над боссом и активации обоих реле на текущей глубине.</p>` :
      !veteran ? '<p class="dispatch-note">Особые условия откроются после первого успешного возвращения.</p>' : ''}
    <div class="contract-heading"><h3>Контракты</h3>
      <button class="btn quiet" data-action="contract/none" aria-pressed="${!plan.contract}">${plan.contract ? 'Снять контракт' : '✓ Без контракта'}</button>
    </div>
    ${tip}
    <div class="dispatch-papers" role="group" aria-label="Контракт экспедиции">
      ${offers.map((offer, index) => {
        const selected = plan.contract?.id === offer.id;
        return `<button type="button" class="dispatch-paper" data-action="contract/${index}" aria-pressed="${selected}">
          <strong>${selected ? '✓ ' : ''}${contractTitle(offer)}</strong><span>${contractText(offer)}</span>
          <b>+${contractBonus(offer)} ядра · при возвращении</b>
        </button>`;
      }).join('')}
    </div>
    <div class="dialog-actions dispatch-actions">
      <button class="btn primary" data-action="dispatch">${plan.mode === 'dive' ? 'Начать вылазку' : 'Начать экспедицию'}</button>
      ${plan.mode === 'campaign' ? '<button class="btn" data-action="loadout">Снаряжение</button>' : ''}
      <button class="btn quiet" data-action="close">Назад</button>
    </div>`;
}

export function careerMarkup(stats: Stats, formatTime: (time: number) => string) {
  const c = stats.career;
  const earned = badges(stats);
  const gun = favorite(c);
  const displayTime = (time?: number) => time ? formatTime(time) : '—';
  return `<div class="dialog-kicker">УБЕЖИЩЕ · ЛИЧНЫЙ АРХИВ</div><h2>Досье дайвера</h2>
    <div class="result-grid dispatch-metrics">
      ${[
        ['Экспедиции', stats.runs], ['Победы', stats.wins], ['Эвакуации', stats.evacuations],
        ['Противники', stats.kills], ['Боссы', c.bosses], ['Добыто ядер', c.grossCores],
        ['Глубина', c.deepest ? biomes[depths[c.deepest - 1]].depth : '—'], ['Сдано контрактов', c.contracts],
        ['Особые условия', Object.values(c.conditions).reduce((sum, value) => sum + value, 0)], ['Лучший возврат с ядрами', displayTime(c.bestReturn)],
        ['Лучшая кампания', displayTime(c.bestCampaign)], ['Любимое оружие', gun ? `${gun.name} · ${gun.shots}` : '—']
      ].map(([label, value]) => `<span>${label}<b>${value}</b></span>`).join('')}
    </div>
    ${hasReturned(stats) ? `<details class="dispatch-details"><summary>Особые условия по отдельности</summary>
      <ul>${conditionIds.map(id => `<li>${conditions[id].name}<b>${c.conditions[id] ?? 0}</b></li>`).join('')}</ul></details>` : ''}
    ${hasEnding(stats) ? `<details class="dispatch-details"><summary>Лучшее время глубинных вылазок</summary>
      <ul>${depths.map(id => `<li>${biomes[id].depth} · ${biomes[id].name}<b>${displayTime(c.bestDives[id])}</b></li>`).join('')}</ul></details>` : ''}
    <details class="dispatch-details" open><summary>Достижения · ${earned.size} / ${Object.keys(achievements).length}</summary>
      <ul class="dispatch-badges">${(Object.keys(achievements) as Array<keyof typeof achievements>).map(id => `<li data-earned="${earned.has(id)}">
        <div><strong>${achievements[id][0]}</strong><small>${achievements[id][1]}</small></div>
        <span aria-label="${earned.has(id) ? 'Получено' : 'Закрыто'}">${earned.has(id) ? '◆' : '◇'}</span>
      </li>`).join('')}</ul>
    </details><div class="dialog-actions"><button class="btn" data-action="history">К журналу экспедиций</button>
    <button class="btn quiet" data-action="close">Назад</button></div>`;
}

export function replayTalk(id: CrewId, stats: Stats): string {
  const recent = stats.history[0];
  switch (id) {
    case 'kira': return recent?.contract?.done
      ? 'Я получила подтверждение. Ядра от заказчика уже в хранилище. Можешь снять заявку с доски.'
      : 'Я оставила на доске три заявки. Посмотри, какая идёт по твоему маршруту.';
    case 'vera': return hasReturned(stats)
      ? 'В бурю импланты перегружаются раньше. Сверь допустимую нагрузку до спуска и реши, какие модули брать.'
      : 'После первого возвращения в терминале откроются маршруты с особыми условиями. Пока проверь щиток у входа и держи связь.';
    case 'mark': return recent?.mode === 'dive' && recent.outcome === 'victory'
      ? 'Я уже собирался идти к выходному шлюзу с запасным приводом. Хорошо, что ты успел выйти на связь.'
      : hasEnding(stats) ? 'Соберу комплект под выбранный этаж. На глубине проверь оба реле, чтобы было куда возвращаться.'
        : 'Для грузового контракта оставь кредиты в запасе. Завтра мне закупать фильтры для убежища.';
  }
}
