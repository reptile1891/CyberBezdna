import { consumables, implants, weapons } from '../game/catalog';
import type { EventChoice, EventCost, EventDefinition, EventOutcome } from '../game/data/events';
import { DUPLICATE_EVENT_IMPLANT_CREDITS } from '../game/expedition-events';
import { compactLoadPreview } from './cybernetics';
import type { RunView } from './view';

interface EventContext {
  run: Pick<RunView, 'cyber' | 'gunIds' | 'implants' | 'implantPreview' | 'selectedSlot'>;
  canPay: (cost?: EventCost) => boolean;
  healing: (amount: number) => number;
  hasSecurity: boolean;
}

function coreReward(amount: number) {
  const lastDigit = amount % 10;
  const form = amount % 100 >= 11 && amount % 100 <= 14 ? 'ядер'
    : lastDigit === 1 ? 'ядро' : lastDigit >= 2 && lastDigit <= 4 ? 'ядра' : 'ядер';
  return `${amount} ${form} данных`;
}

function outcomeMarkup(outcome: EventOutcome, { run, healing, hasSecurity }: EventContext) {
  const supplies: string[] = [];
  const gear: string[] = [];
  const risks: string[] = [];
  if (outcome.foes?.length) risks.push('Бой · награда после победы');
  else if (outcome.wait) risks.push('Награда после короткого ожидания');

  for (const reward of outcome.rewards) {
    switch (reward.kind) {
      case 'credits': supplies.push(`${reward.amount} кр.`); break;
      case 'cores': supplies.push(coreReward(reward.amount)); break;
      case 'consumable': supplies.push(consumables[reward.id].name); break;
      case 'heal': supplies.push(`Лечение до ${healing(reward.amount)} HP`); break;
      case 'damage': risks.push(`${reward.amount} урона до учёта брони`); break;
      case 'threat':
        if (hasSecurity && reward.amount) {
          const change = `Угроза ${reward.amount > 0 ? '+' : '−'}${Math.abs(reward.amount)} п.`;
          (reward.amount > 0 ? risks : supplies).push(change);
        }
        break;
      case 'implant': {
        const implant = implants[reward.id];
        if (run.implants.has(reward.id)) {
          supplies.push(`${DUPLICATE_EVENT_IMPLANT_CREDITS} кр. за уже установленный имплант «${implant.name}»`);
        } else {
          gear.push(`<span class="event-gear"><strong>Имплант «${implant.name}»</strong><span>${implant.text}</span>
            ${compactLoadPreview(run.cyber, run.implantPreview(reward.id))}</span>`);
        }
        break;
      }
      case 'weapon': {
        const weapon = weapons[reward.id];
        const equipped = run.gunIds.includes(reward.id);
        const current = weapons[run.gunIds[run.selectedSlot]];
        const replacement = current ? `Заменит оружие в активном слоте (сейчас «${current.name}»).` : 'Займёт активный слот.';
        gear.push(`<span class="event-gear"><strong>${weapon.type} «${weapon.name}»</strong>
          <span>${equipped ? 'Пополнит магазин уже имеющегося оружия.' : `${weapon.description} ${replacement}`}</span></span>`);
        break;
      }
    }
  }

  if (!supplies.length && !gear.length) {
    supplies.push(outcome.rewards.some(reward => reward.kind === 'damage') ? 'Добычи нет' : 'Запись в архив убежища');
  }
  return `<span class="event-outcome">
    ${supplies.length ? `<strong class="event-reward">${supplies.join(' · ')}</strong>` : ''}
    ${gear.join('')}
    ${risks.length ? `<span class="event-risk">${risks.join(' · ')}</span>` : ''}
  </span>`;
}

function choicePrice({ cost }: EventChoice) {
  const parts: string[] = [];
  if (cost?.credits) parts.push(`${cost.credits} кр.`);
  if (cost?.item) parts.push(`1 ${consumables[cost.item].name.toLowerCase()}`);
  return parts.join(' + ') || 'Без оплаты';
}

export function eventOptions(definition: EventDefinition, context: EventContext) {
  return `<div class="event-options" aria-label="Варианты действий">${definition.choices.map((choice, index) => {
    const available = context.canPay(choice.cost);
    return `<button type="button" class="btn event-choice" data-event-choice="${index}" ${available ? '' : 'disabled'}>
      <strong class="event-action">${choice.label}</strong>
      <span class="event-cost">${choicePrice(choice)}${available ? '' : ' · Не хватает ресурсов'}</span>
      ${choice.outcomes.length > 1 ? '<span class="event-chance">Возможные исходы</span>' : ''}
      ${choice.outcomes.map(outcome => outcomeMarkup(outcome, context)).join('<span class="event-or">или</span>')}
    </button>`;
  }).join('')}</div>`;
}
