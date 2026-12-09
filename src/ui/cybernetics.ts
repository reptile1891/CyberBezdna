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
  const delta = after.load - before.load;
  const change = delta > 0 ? '+' + delta : delta < 0 ? '−' + Math.abs(delta) : 'без изменения';
  return `<span class="cyber-readout load-preview" data-tier="${after.tier}">
    <b>${before.load} / ${before.capacity} → ${after.load} / ${after.capacity} · ${change}</b>
    <span>${before.tier === after.tier ? after.title : before.title + ' → ' + after.title}</span>
    <span>${consequences(after)}</span>
    ${unlocks.length ? '<span>Усилятся · ' + unlocks.map(id => implants[id].name).join(', ') + '</span>' : ''}
    ${drops.length ? '<span>Потеряют усиление · ' + drops.map(id => implants[id].name).join(', ') + '</span>' : ''}
  </span>`;
}
