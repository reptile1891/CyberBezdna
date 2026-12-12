import { implants } from '../game/catalog';
import type { CyberProfile } from '../game/cybernetics';

function percentDelta(factor: number) {
  const change = Math.round((factor - 1) * 100);
  return change >= 0 ? '+' + change + '%' : '−' + Math.abs(change) + '%';
}

function consequences(profile: CyberProfile) {
  const healing = Math.round(profile.healingFactor * 100);
  return 'Восстановление ЭМИ ' + percentDelta(profile.abilityFactor) + ' · рывок ' + percentDelta(profile.dashFactor) +
    ' · лечение ' + healing + '% · тепло от ЭМИ +' + profile.heatGain;
}

export function cyberSummary(profile: CyberProfile, heat = 0) {
  const compression = profile.raw - profile.load;
  return `<div class="cyber-readout" data-tier="${profile.tier}">
    <b>Нагрузка ${profile.load} / ${profile.capacity} · ${profile.title}</b>
    <span>${consequences(profile)}</span>
    ${profile.tier ? '<span>Нагрев дополнительно замедляет восстановление ЭМИ до 30%.</span>' : ''}
    ${compression || heat ? `<span>${compression ? 'Шина снимает ' + compression + ' ед.' : ''}
      ${compression && heat ? ' · ' : ''}${heat ? 'Текущий нагрев ' + heat + '%' : ''}</span>` : ''}
  </div>`;
}

export function loadPreview(before: CyberProfile, after: CyberProfile) {
  const unlocks = after.benefits.filter(id => !before.benefits.includes(id));
  const drops = before.benefits.filter(id => !after.benefits.includes(id));
  const difference = (value: number) => value > 0 ? '+' + value : '−' + Math.abs(value);
  const delta = after.load - before.load, capacity = after.capacity - before.capacity;
  const change = [delta && 'Нагрузка ' + difference(delta), capacity && 'Предел ' + difference(capacity)]
    .filter(Boolean).join(' · ') || 'Нагрузка без изменений';
  return `<span class="cyber-readout load-preview" data-tier="${after.tier}">
    <b>${before.load} / ${before.capacity} → ${after.load} / ${after.capacity} · ${change}</b>
    <span>${before.tier === after.tier ? after.title : before.title + ' → ' + after.title}</span>
    ${consequences(before) !== consequences(after) ? `<span>${consequences(after)}</span>` : ''}
    ${unlocks.length ? '<span>Усилятся · ' + unlocks.map(id => implants[id].name).join(', ') + '</span>' : ''}
    ${drops.length ? '<span>Потеряют усиление · ' + drops.map(id => implants[id].name).join(', ') + '</span>' : ''}
  </span>`;
}

export function compactLoadPreview(before: CyberProfile, after: CyberProfile) {
  const load = before.load === after.load && before.capacity === after.capacity ? 'Нагрузка без изменений'
    : 'Нагрузка ' + before.load + '/' + before.capacity + ' → ' + after.load + '/' + after.capacity;
  const changes = [
    before.tier !== after.tier && after.title,
    before.abilityFactor !== after.abilityFactor && 'Время ЭМИ ' + percentDelta(after.abilityFactor),
    before.dashFactor !== after.dashFactor && 'Время рывка ' + percentDelta(after.dashFactor),
    before.healingFactor !== after.healingFactor && 'Лечение ' + Math.round(after.healingFactor * 100) + '%',
    before.heatGain !== after.heatGain && 'Нагрев от ЭМИ ' + after.heatGain
  ].filter(Boolean);
  return `<span class="event-load" data-tier="${after.tier}">${[load, ...changes].join(' · ')}</span>`;
}
