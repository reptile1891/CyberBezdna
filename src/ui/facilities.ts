import { implantSynergies, weaponInfo } from './gear-info';
import { clinicCosts, consumables, implants, weapons } from '../game/catalog';
import type { ClinicImplantId, ImplantId } from '../game/catalog';
import type { MerchantOffer } from '../game/facilities';
import { CALIBRATION_COST } from '../game/cybernetics';
import type { CyberProfile } from '../game/cybernetics';
import { cyberSummary, loadPreview } from './cybernetics';
import { gearIcon } from './gear-art';

export interface MerchantStatus {
  greeting?: string;
  credits: number;
  stock: MerchantOffer[];
  refresh: number;
  rotation: number;
  installed: ReadonlySet<ImplantId>;
  blocked: string[];
  cyber: CyberProfile;
  previews: (CyberProfile | undefined)[];
}

export interface ClinicStatus {
  maxHp: number;
  augments: ReadonlySet<ImplantId>;
  offers: ClinicImplantId[];
  installed?: ClinicImplantId;
  blocked: string[];
  cyber: CyberProfile;
  previews: CyberProfile[];
  calibration: { done: boolean; available: boolean; preview: CyberProfile };
}

function merchandise(offer: MerchantOffer) {
  switch (offer.kind) {
    case 'weapon': {
      const item = weapons[offer.id];
      return { title: item.name, group: item.type, description: item.description };
    }
    case 'implant':
      return { title: implants[offer.id].name, group: 'Имплант', description: implants[offer.id].text };
    case 'consumable':
      return { title: consumables[offer.id].name, group: 'Расходник', description: consumables[offer.id].description };
  }
}

export function merchantMarkup(state: MerchantStatus, tip: string) {
  return `
    <div class="shelter-header">
      <h2>Торговый пост</h2>
      <div class="shelter-balance">КРЕДИТЫ <strong data-wallet>${state.credits}</strong></div>
    </div>
    ${tip}
    ${state.greeting ? `<p class="shop-memory">${state.greeting}</p>` : ''}
    <p>Оружие можно сравнить и выбрать слот перед покупкой.</p>
    <div class="starter-grid facility-stock">${state.stock.map((offer, index) => {
      const item = merchandise(offer);
      const blocked = state.blocked[index];
      const preview = state.previews[index];
      const icon = offer.kind === 'weapon' ? gearIcon(offer.id, true) :
        offer.kind === 'implant' ? gearIcon(`implant-${offer.id}`, true) : '';
      return `<article class="starter-card" data-stock-kind="${offer.kind}" data-stock-id="${offer.id}">
        <small class="gear-label">${icon}${item.group}</small><h3>${item.title}</h3><p>${item.description}</p>
        ${offer.kind === 'weapon' ? weaponInfo(offer.id) : ''}
        ${preview ? loadPreview(state.cyber, preview) : ''}
        ${offer.kind === 'implant' ? implantSynergies(offer.id, state.installed) : ''}
        <button type="button" class="btn primary" data-offer="${index}" ${blocked ? 'disabled' : ''}>
          ${blocked || (offer.kind === 'weapon' ? 'Сравнить' : 'Купить')} <span>${offer.sold ? '' : offer.price + ' кр.'}</span>
        </button>
      </article>`;
    }).join('')}</div>
    <div class="dialog-actions facility-footer">
      <button type="button" class="btn" data-restock ${state.credits < state.refresh ? 'disabled' : ''}>
        Обновить витрину <span>${state.refresh} кр.</span>
      </button>
      <button type="button" class="btn quiet" data-action="close">Уйти</button>
    </div>
  `;
}

export function clinicMarkup(state: ClinicStatus, tip: string) {
  return `
    <div class="shelter-header">
      <h2>Нелегальная клиника</h2>
      <div class="shelter-balance">МАКС. HP <strong data-max-hp>${state.maxHp}</strong></div>
    </div>
    ${tip}
    <p>${state.installed ? 'Установлен имплант «' + implants[state.installed].name + '».' :
      'Врач выполнит одну операцию. Цена — часть максимального здоровья до конца экспедиции.'}</p>
    ${cyberSummary(state.cyber)}
    <div class="starter-grid clinic-stock">${state.offers.map((id, index) => `<article class="starter-card ${state.installed === id ? 'selected' : ''}">
      <small class="gear-label">${gearIcon(`implant-${id}`, true)}ЭКСПЕРИМЕНТАЛЬНЫЙ ИМПЛАНТ</small><h3>${implants[id].name}</h3><p>${implants[id].text}</p>
      ${state.installed ? '' : loadPreview(state.cyber, state.previews[index])}
      ${state.installed ? '' : implantSynergies(id, state.augments)}
      <button type="button" class="btn clinic-buy" data-treatment="${id}" ${state.blocked[index] ? 'disabled' : ''}>
        ${state.installed === id ? 'Установлен' : state.blocked[index] || 'Установить'}
        ${state.installed ? '' : '<span>−' + clinicCosts[id] + ' макс. HP</span>'}
      </button>
    </article>`).join('')}</div>
    <div class="clinic-calibration">
      <div>
        <h3>Калибровка</h3>
        ${state.calibration.done ? '<p>Безопасный предел уже повышен в этой экспедиции.</p>' :
          loadPreview(state.cyber, state.calibration.preview)}
      </div>
      <button type="button" class="btn" data-calibrate ${state.calibration.done || !state.calibration.available ? 'disabled' : ''}>
        ${state.calibration.done ? 'Выполнено' : 'Калибровать · ' + CALIBRATION_COST + ' кр.'}
      </button>
    </div>
    <div class="dialog-actions facility-footer">
      <button type="button" class="btn quiet" data-action="close">${state.installed ? 'Уйти' : 'Отказаться'}</button>
    </div>
  `;
}
