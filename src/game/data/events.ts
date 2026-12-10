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
    prompt: 'На пыльном табло вспыхивает «06:12». Из тоннеля доносится стук колёс. Кто-то всё ещё отправляет поезда по этому маршруту.',
    sprite: 'beacon',
    records: ['metro-last-run', 'metro-signals', 'metro-bypass'],
    choices: [
      { label: 'Дождаться поезда', outcomes: [
        { notice: 'В вагоне остались аварийные припасы. Получено 36 кредитов и аптечка.', weight: 3, wait: 0.95,
          rewards: [{ kind: 'credits', amount: 36 }, { kind: 'consumable', id: 'medkit' }] },
        { notice: 'Состав привёз охрану. В пустом вагоне найдено 22 кредита.', weight: 2, wait: 0.95, foes: ['drone', 'gunner'],
          rewards: [{ kind: 'credits', amount: 22 }] }
      ] }
    ]
  },
  distress: {
    title: 'Сигнал бедствия',
    prompt: '«Я в служебном проходе. Нога не держит». В паузах между вызовами на аварийной частоте слышен скрежет по настилу.',
    sprite: 'beacon',
    records: ['diver-kira', 'diver-copy', 'diver-first-aid'],
    choices: [
      { label: 'Пойти на сигнал', outcomes: [
        { notice: 'Дайвер отметил путь к выходу и отдал ядро в благодарность.', weight: 3, rewards: [{ kind: 'cores', amount: 1 }] },
        { notice: 'Маяк проигрывал запись. У засады найдено 24 кредита.', weight: 2, foes: ['cyborg', 'drone'],
          rewards: [{ kind: 'credits', amount: 24 }] }
      ] },
      { label: 'Передать аптечку дроном', cost: { item: 'medkit' }, outcomes: [
        { notice: 'Дайвер перевязал ногу и вышел к шлюзу. Он оставил ядро и 18 кредитов.',
          rewards: [{ kind: 'cores', amount: 1 }, { kind: 'credits', amount: 18 }] }
      ] }
    ]
  },
  'sleeping-giant': {
    title: 'Спящий гигант',
    prompt: 'Тяжёлая машина осела у стены. На раскрытом щитке висит бирка ремонтной бригады, а индикатор питания всё ещё горит.',
    sprite: 'robot',
    records: ['warden-protocol', 'warden-shift', 'warden-deep'],
    choices: [
      { label: 'Запустить робота кодом ремонтников', outcomes: [
        { notice: 'Машина вспомнила пропуск ремонтника и открыла кассу. Получено 52 кредита.', rewards: [{ kind: 'credits', amount: 52 }] },
        { notice: 'Робот поднял тревогу. После боя из щитка извлечены ядро и 32 кредита.', foes: ['brute'],
          rewards: [{ kind: 'credits', amount: 32 }, { kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Снять энергоблок без запуска', outcomes: [
        { notice: 'В энергоблоке уцелело одно ядро.', rewards: [{ kind: 'cores', amount: 1 }] }
      ] }
    ]
  },
  'forbidden-terminal': {
    title: 'Запрещённый терминал',
    prompt: 'Терминал «Арк-Синапс» принимает служебный ключ. На экране три операции: перевод со счёта, выгрузка журнала и вскрытие сейфа. Сеанс закроется после первой.',
    sprite: 'terminal',
    records: ['contour-funding', 'synapse-vault', 'vector-log'],
    choices: [
      { label: 'Снять деньги со счёта', outcomes: [
        { notice: 'Со служебного счёта переведено 48 кредитов.', rewards: [{ kind: 'credits', amount: 48 }] }
      ] },
      { label: 'Скопировать журнал на ядро', outcomes: [
        { notice: 'Журнал записан на одно ядро данных.', rewards: [{ kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Вскрыть сейф с фазовым приводом', outcomes: [
        { notice: 'Фазовый привод извлечён. Камера отметила доступ, угроза выросла на 16.', foes: ['guard'],
          rewards: [{ kind: 'implant', id: 'phase' }, { kind: 'threat', amount: 16 }] }
      ] }
    ]
  },
  'other-expedition': {
    title: 'Чужая экспедиция',
    prompt: 'Дайвер успел сбросить рюкзак, прежде чем разошлось уплотнение скафандра. У стены лежит оружейный чехол, рядом — запасной магазин.',
    sprite: 'suit',
    records: ['rig-inscription', 'rig-route', 'rig-list'],
    choices: [
      { label: 'Проверить оружейный чехол', outcomes: [
        { notice: 'В чехле уцелела «Призма».', rewards: [{ kind: 'weapon', id: 'prism' }] },
        { notice: 'В чехле уцелел «Нерв».', rewards: [{ kind: 'weapon', id: 'nerve' }] }
      ] },
      { label: 'Обыскать рюкзак', outcomes: [
        { notice: 'Из рюкзака взяты аптечка и глушилка.',
          rewards: [{ kind: 'consumable', id: 'medkit' }, { kind: 'consumable', id: 'jammer' }] }
      ] }
    ]
  },
  'emergency-vault': {
    title: 'Аварийное хранилище',
    prompt: 'За бронедверью гудят накопители. Пульт предлагает штатный доступ. На ручном затворе пломба дежурной охраны.',
    sprite: 'terminal',
    records: ['vault-door', 'vault-clock', 'vault-map'],
    choices: [
      { label: 'Оплатить штатный доступ', cost: { credits: 16 }, outcomes: [
        { notice: 'Пульт выдал одно ядро и закрыл дверь.', rewards: [{ kind: 'cores', amount: 1 }] }
      ] },
      { label: 'Вскрыть затвор вручную', outcomes: [
        { notice: 'После боя сняты два ядра. Система повысила угрозу на 12.', foes: ['guard', 'gunner'],
          rewards: [{ kind: 'cores', amount: 2 }, { kind: 'threat', amount: 12 }] }
      ] }
    ]
  },
  'suspicious-crate': {
    title: 'Подозрительный контейнер',
    prompt: 'На тёплой крышке контейнера твой позывной напечатан поверх старой накладной. Из-под пломбы тянется провод.',
    sprite: 'crate',
    records: ['crate-tag', 'crate-traces', 'crate-test'],
    choices: [
      { label: 'Сорвать пломбу', outcomes: [
        { notice: 'В ящике был аварийный запас. Получено 42 кредита.', rewards: [{ kind: 'credits', amount: 42 }] },
        { notice: 'Под пломбой сработала ловушка. Потеряно 18 HP.', rewards: [{ kind: 'damage', amount: 18 }] }
      ] },
      { label: 'Оплатить проверку пломбы', cost: { credits: 12 }, outcomes: [
        { notice: 'Ловушка снята. В ящике уцелело одно ядро.', rewards: [{ kind: 'cores', amount: 1 }] }
      ] }
    ]
  },
  'unknown-signal': {
    title: 'Неизвестный сигнал',
    prompt: 'Приёмник узнал частный ключ твоего импланта. Этот канал уже выходил на связь наверху. Поле отправителя пустое.',
    sprite: 'beacon',
    instant: true,
    records: ['deep-person', 'deep-names', 'deep-breath'],
    choices: [
      { label: 'Сохранить передачу в архив', outcomes: [{ notice: 'Передача сохранена в архиве убежища.', rewards: [] }] }
    ]
  }
} as const satisfies Record<string, EventDefinition>;

export const eventDefinitions = { ...metroEvents, ...slumEvents, ...ironEvents, ...rotEvents, ...dataEvents, ...zeroEvents };
export type EventId = keyof typeof eventDefinitions;
