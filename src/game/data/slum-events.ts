import type { EventDefinition } from './events';

export const slumEvents = {
  'gang-truce': {
    title: 'Две стороны решётки', sprite: 'beacon',
    prompt: 'Шипы и Первая рама делят склад. Обе рации требуют, чтобы ты отключил охрану другой стороны.',
    records: ['slum-thorns', 'slum-frame', 'slum-truce'],
    choices: [
      { label: 'Прикрыть Шипы', outcomes: [{ notice: 'Шипы выдали долю. +60 кр.', foes: ['bandit','merc'], rewards: [{kind:'credits',amount:60}] }] },
      { label: 'Ударить по Шипам', outcomes: [{ notice: 'Первая рама оплатила дело дискомётом.', foes: ['samurai','runner'], rewards: [{kind:'weapon',id:'boomer'}] }] },
      { label: 'Открыть обе решётки', outcomes: [{ notice: 'Банды столкнулись. В шкафу осталось ядро.', foes: ['psycho','bandit'], rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'street-exchange': {
    title: 'Последняя сделка', sprite: 'crate',
    prompt: 'В тайнике заложена Мононить. Брокер за перегородкой принимает только живые кредиты.',
    records: ['slum-wallet','slum-market'],
    choices: [
      { label: 'Выкупить Мононить', cost: { credits: 32 }, outcomes: [{ notice: 'Сделка закрыта. Мононить в снаряжении.', rewards: [{kind:'weapon',id:'mono'}] }] },
      { label: 'Взломать тайник', outcomes: [{ notice: 'Турель замолчала. В кассе 46 кр.', foes: ['turret'], rewards: [{kind:'credits',amount:46}] }] }
    ]
  },
  'incubator': {
    title: 'Живые пробы', sprite: 'terminal',
    prompt: 'Инкубатор клиники продолжает греть пробирки. Архив содержит формулу едкого катализатора.',
    records: ['slum-samples','slum-nanites','slum-butcher'],
    choices: [
      { label: 'Скопировать формулу', outcomes: [{ notice: 'Скопирован «Едкий катализатор».', foes: ['runner'], rewards: [{kind:'implant',id:'sterile'}] }] },
      { label: 'Обесточить стойку', outcomes: [{ notice: 'Аварийный модуль извлечён. +1 ядро.', rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'tenant-radio': {
    title: 'Квартирная перекличка', sprite: 'beacon',
    prompt: 'Радио шепчет номера квартир. Чей-то голос просит оставить припасы в лифте.',
    records: ['slum-tenants','slum-water'],
    choices: [
      { label: 'Оставить аптечку', cost: { item:'medkit' }, outcomes: [{ notice: 'Жильцы оставили тайник. +1 ядро и 26 кр.', rewards: [{kind:'cores',amount:1},{kind:'credits',amount:26}] }] },
      { label: 'Сохранить запись', outcomes: [{ notice: 'Голос и список квартир сохранены в журнале.', rewards: [] }] }
    ]
  },
  'repossessed': {
    title: 'Мастерская должника', sprite: 'robot',
    prompt: 'На верстаке лежит умный ПП. Кредиторы уже подали питание на охранный контур.',
    records: ['slum-auction','slum-machines'],
    choices: [
      { label: 'Забрать «Шершень»', outcomes: [{ notice: 'Охрана отключена. «Шершень» в снаряжении.', foes: ['merc','turret'], rewards: [{kind:'weapon',id:'hornet'}] }] },
      { label: 'Изъять глушилку', outcomes: [{ notice: 'Снята глушилка из аварийного комплекта.', rewards: [{kind:'consumable',id:'jammer'}] }] }
    ]
  }
} as const satisfies Record<string, EventDefinition>;
