import type { EventDefinition } from './events';

export const slumEvents = {
  'gang-truce': {
    title: 'Две стороны решётки', sprite: 'beacon',
    prompt: 'Шипы заняли одну половину склада, Первая рама — другую. Ворота закрыла барменша, когда началась стрельба. По рации обе стороны теперь предлагают долю за помощь.',
    records: ['slum-thorns', 'slum-frame', 'slum-truce'],
    choices: [
      { label: 'Удержать склад для Шипов', outcomes: [{ notice: 'Шипы удержали склад и выплатили 60 кредитов.', foes: ['bandit','merc'], rewards: [{kind:'credits',amount:60}] }] },
      { label: 'Провести бойцов Рамы', outcomes: [{ notice: 'Рама расплатилась «Бумерангом».', foes: ['samurai','runner'], rewards: [{kind:'weapon',id:'boomer'}] }] },
      { label: 'Открыть обе решётки', outcomes: [{ notice: 'Пока банды дрались, в шкафу осталось ядро.', foes: ['psycho','bandit'], rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'street-exchange': {
    title: 'Последняя сделка', sprite: 'crate',
    prompt: 'Брокер продаёт Мононить из-за перегородки. Говорит, что расчёт по сети его однажды уже подвёл. На тайнике закреплена турель, которая смотрит на крышку.',
    records: ['slum-wallet','slum-market'],
    choices: [
      { label: 'Купить Мононить за 32 кр.', cost: { credits: 32 }, outcomes: [{ notice: 'Мононить выдана после оплаты.', rewards: [{kind:'weapon',id:'mono'}] }] },
      { label: 'Вскрыть тайник', outcomes: [{ notice: 'Турель отключена. В кассе осталось 46 кредитов.', foes: ['turret'], rewards: [{kind:'credits',amount:46}] }] }
    ]
  },
  'incubator': {
    title: 'Живые пробы', sprite: 'terminal',
    prompt: 'В клинике пусто, но инкубатор греет последнюю партию проб. Ассистент оставил на стойке инструкцию по едкому катализатору. К разъёму подключена местная охрана.',
    records: ['slum-samples','slum-nanites','slum-butcher'],
    choices: [
      { label: 'Снять формулу катализатора', outcomes: [{ notice: 'Доступ к «Едкому катализатору» получен.', foes: ['runner'], rewards: [{kind:'implant',id:'sterile'}] }] },
      { label: 'Отключить питание инкубатора', outcomes: [{ notice: 'В аварийном блоке уцелело ядро.', rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'tenant-radio': {
    title: 'Квартирная перекличка', sprite: 'beacon',
    prompt: 'Женщина из шестнадцатой квартиры проводит перекличку. Просит оставить аптечку в лифте: у соседа разошёлся шов, а ключ от лестницы забрали кредиторы.',
    records: ['slum-tenants','slum-water'],
    choices: [
      { label: 'Оставить свою аптечку', cost: { item:'medkit' }, outcomes: [{ notice: 'Жильцы ответили через лифт. В тайнике ядро и 26 кредитов.', rewards: [{kind:'cores',amount:1},{kind:'credits',amount:26}] }] },
      { label: 'Записать перекличку', outcomes: [{ notice: 'Запись переклички добавлена в журнал.', rewards: [] }] }
    ]
  },
  'repossessed': {
    title: 'Мастерская должника', sprite: 'robot',
    prompt: 'Кредиторы опечатали мастерскую. На верстаке остался «Шершень», который мастер собирал для ученицы. Провод охраны уже под током, но аварийный комплект ещё открыт.',
    records: ['slum-auction','slum-machines'],
    choices: [
      { label: 'Забрать «Шершень»', outcomes: [{ notice: 'Охрана отключена. «Шершень» взят с верстака.', foes: ['merc','turret'], rewards: [{kind:'weapon',id:'hornet'}] }] },
      { label: 'Взять глушилку из комплекта', outcomes: [{ notice: 'В аварийном комплекте нашлась глушилка.', rewards: [{kind:'consumable',id:'jammer'}] }] }
    ]
  }
} as const satisfies Record<string, EventDefinition>;
