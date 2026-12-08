import { zeroEvents } from './zero-events';
import { dataEvents } from './necropolis-events';
import { rotEvents } from './rot-events';
import { ironEvents } from './iron-events';
import { slumEvents } from './slum-events';
import type { ConsumableId, EnemyId, ImplantId, WeaponId } from '../catalog';
import type { RecordId } from './records';

export type EventSprite = 'beacon' | 'robot' | 'terminal' | 'suit' | 'crate';

export type EventReward =
  | { kind: 'credits' | 'cores' | 'damage' | 'threat' | 'heal'; amount: number }
  | { kind: 'weapon'; id: WeaponId }
  | { kind: 'implant'; id: ImplantId }
  | { kind: 'consumable'; id: ConsumableId };

export interface EventCost {
  credits?: number;
  item?: ConsumableId;
}

export interface EventOutcome {
  notice: string;
  weight?: number;
  wait?: number;
  foes?: readonly EnemyId[];
  rewards: readonly EventReward[];
}

export interface EventChoice {
  label: string;
  cost?: EventCost;
  outcomes: readonly EventOutcome[];
}

export interface EventDefinition {
  title: string;
  prompt: string;
  sprite: EventSprite;
  instant?: boolean;
  records: readonly RecordId[];
  choices: readonly EventChoice[];
}

export const metroEvents = {
  'last-train': {
    title: 'Последний поезд',
    prompt: 'Табло ожило. К пустой станции подходит состав без номера.',
    sprite: 'beacon',
    records: ['metro-last-run', 'metro-signals', 'metro-bypass'],
    choices: [
      { label: 'Встретить поезд', outcomes: [
        { notice: 'Пустой состав привёз груз · +36 кр. и аптечка', weight: 3, wait: 0.95,
          rewards: [{ kind: 'credits', amount: 36 }, { kind: 'consumable', id: 'medkit' }] },
        { notice: 'Охрана состава уничтожена · +22 кр.', weight: 2, wait: 0.95, foes: ['drone', 'gunner'],
          rewards: [{ kind: 'credits', amount: 22 }] }
      ] }
    ]
  },
  distress: {
    title: 'Сигнал бедствия',
    prompt: 'Кто-то просит помощи на аварийной частоте. В паузах слышен скрежет металла.',
    sprite: 'beacon',
    records: ['diver-kira', 'diver-copy', 'diver-first-aid'],
    choices: [
      { label: 'Пойти на сигнал', outcomes: [
        { notice: 'Раненый дайвер передал координаты выхода · +1 ядро', weight: 3, rewards: [{ kind: 'cores', amount: 1 }] },
        { notice: 'Ложный маяк отключён · +24 кр.', weight: 2, foes: ['cyborg', 'drone'],
          rewards: [{ kind: 'credits', amount: 24 }] }
      ] },
      { label: 'Передать аптечку по дрон-каналу', cost: { item: 'medkit' }, outcomes: [
        { notice: 'Дайвер ушёл к входному шлюзу · +1 ядро и 18 кр.',
          rewards: [{ kind: 'cores', amount: 1 }, { kind: 'credits', amount: 18 }] }
      ] }
    ]
  },
  'sleeping-giant': {
    title: 'Спящий гигант',
    prompt: 'Тяжёлый робот сидит у стены. На аккумуляторе ещё горит индикатор.',
    sprite: 'robot',
    records: ['warden-protocol', 'warden-shift', 'warden-deep'],
    choices: [
      { label: 'Запустить старый протокол', outcomes: [
        { notice: 'Робот распознал ремонтника · +52 кр.', rewards: [{ kind: 'credits', amount: 52 }] },
        { notice: 'Гигант отключён · +32 кр. и ядро', foes: ['brute'],
          rewards: [{ kind: 'credits', amount: 32 }, { kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Изъять энергоблок', outcomes: [
        { notice: 'Энергоблок извлечён · +1 ядро', rewards: [{ kind: 'cores', amount: 1 }] }
      ] }
    ]
  },
  'forbidden-terminal': {
    title: 'Запрещённый терминал',
    prompt: 'Корпоративный терминал предлагает одну операцию до блокировки доступа.',
    sprite: 'terminal',
    records: ['contour-funding', 'synapse-vault', 'vector-log'],
    choices: [
      { label: 'Перевести 48 кредитов', outcomes: [
        { notice: 'Служебный счёт списан · +48 кр.', rewards: [{ kind: 'credits', amount: 48 }] }
      ] },
      { label: 'Скопировать ядро данных', outcomes: [
        { notice: 'Данные извлечены · +1 ядро', rewards: [{ kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Извлечь экспериментальный привод', outcomes: [
        { notice: 'Данные фазового привода извлечены · угроза +16', foes: ['guard'],
          rewards: [{ kind: 'implant', id: 'phase' }, { kind: 'threat', amount: 16 }] }
      ] }
    ]
  },
  'other-expedition': {
    title: 'Чужая экспедиция',
    prompt: 'На полу разгерметизированный скафандр. Рюкзак отстёгнут, оружие лежит рядом.',
    sprite: 'suit',
    records: ['rig-inscription', 'rig-route', 'rig-list'],
    choices: [
      { label: 'Забрать оружие в текущий слот', outcomes: [
        { notice: 'Оружие дайвера получено · «Призма»', rewards: [{ kind: 'weapon', id: 'prism' }] },
        { notice: 'Оружие дайвера получено · «Нерв»', rewards: [{ kind: 'weapon', id: 'nerve' }] }
      ] },
      { label: 'Снять аптечку и глушилку', outcomes: [
        { notice: 'Расходники экспедиции подобраны',
          rewards: [{ kind: 'consumable', id: 'medkit' }, { kind: 'consumable', id: 'jammer' }] }
      ] }
    ]
  },
  'emergency-vault': {
    title: 'Аварийное хранилище',
    prompt: 'За бронедверью гудят накопители. Панель ещё принимает сервисную оплату.',
    sprite: 'terminal',
    records: ['vault-door', 'vault-clock', 'vault-map'],
    choices: [
      { label: 'Оплатить доступ · 16 кр.', cost: { credits: 16 }, outcomes: [
        { notice: 'Из хранилища извлечено ядро', rewards: [{ kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Вскрыть затвор', outcomes: [
        { notice: 'Охрана уничтожена · +2 ядра, угроза +12', foes: ['guard', 'gunner'],
          rewards: [{ kind: 'cores', amount: 2 }, { kind: 'threat', amount: 12 }] }
      ] }
    ]
  },
  'suspicious-crate': {
    title: 'Подозрительный контейнер',
    prompt: 'На пломбе стоит твой позывной. Из корпуса идёт слабое тепло.',
    sprite: 'crate',
    records: ['crate-tag', 'crate-traces', 'crate-test'],
    choices: [
      { label: 'Вскрыть пломбу', outcomes: [
        { notice: 'Внутри был аварийный запас · +42 кр.', rewards: [{ kind: 'credits', amount: 42 }] },
        { notice: 'Пломба оказалась ловушкой · −18 HP', rewards: [{ kind: 'damage', amount: 18 }] }
      ] },
      { label: 'Просканировать · 12 кр.', cost: { credits: 12 }, outcomes: [
        { notice: 'Ловушка снята · +1 ядро', rewards: [{ kind: 'cores', amount: 1 }] }
      ] }
    ]
  },
  'unknown-signal': {
    title: 'Неизвестный сигнал',
    prompt: 'Канал закрыт шифром твоего импланта. Ты ни разу не передавал этот ключ.',
    sprite: 'beacon',
    instant: true,
    records: ['deep-person', 'deep-names', 'deep-breath'],
    choices: [
      { label: 'Принять сообщение', outcomes: [{ notice: 'Запись сигнала добавлена в архив', rewards: [] }] }
    ]
  }
} as const satisfies Record<string, EventDefinition>;

export const eventDefinitions = { ...metroEvents, ...slumEvents, ...ironEvents, ...rotEvents, ...dataEvents, ...zeroEvents };
export type EventId = keyof typeof eventDefinitions;
