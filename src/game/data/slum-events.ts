import type { EventDefinition } from './events';

export const slumEvents = {
  'gang-truce': {
    title: 'Две стороны решётки', sprite: 'beacon',
    prompt: 'Шипы заняли один конец склада, Первая рама — другой. Барменша опустила решётки после первого выстрела. Теперь обе банды торгуются с тобой по рации.',
    records: ['slum-thorns', 'slum-frame', 'slum-truce'],
    choices: [
      { label: 'Отбить склад для Шипов', outcomes: [{ notice: 'Шипы удержали склад и выплатили 60 кредитов.', foes: ['bandit','merc'], rewards: [{kind:'credits',amount:60}] }] },
      { label: 'Провести Первую раму на склад', outcomes: [{ notice: 'Рама расплатилась «Бумерангом».', foes: ['samurai','runner'], rewards: [{kind:'weapon',id:'boomer'}] }] },
      { label: 'Поднять обе решётки', outcomes: [{ notice: 'Пока банды дрались, в шкафу осталось ядро.', foes: ['psycho','bandit'], rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'street-exchange': {
    title: 'Последняя сделка', sprite: 'crate',
    prompt: 'Брокер держит «Мононить» за перегородкой. После последней сделки по сети он берёт только кредиты. На крышку тайника наведена турель.',
    records: ['slum-wallet','slum-market'],
    choices: [
      { label: 'Купить «Мононить»', cost: { credits: 32 }, outcomes: [{ notice: 'Мононить выдана после оплаты.', rewards: [{kind:'weapon',id:'mono'}] }] },
      { label: 'Вскрыть кассу под турелью', outcomes: [{ notice: 'Турель отключена. В кассе осталось 46 кредитов.', foes: ['turret'], rewards: [{kind:'credits',amount:46}] }] }
    ]
  },
  'incubator': {
    title: 'Живые пробы', sprite: 'terminal',
    prompt: 'Клиника опустела, но инкубатор греет последнюю партию. Ассистент оставил на стойке инструкцию к катализатору. К разъёму подключена охрана.',
    records: ['slum-samples','slum-nanites','slum-butcher'],
    choices: [
      { label: 'Извлечь «Едкий катализатор»', outcomes: [{ notice: 'Доступ к «Едкому катализатору» получен.', foes: ['runner'], rewards: [{kind:'implant',id:'sterile'}] }] },
      { label: 'Обесточить инкубатор и разобрать блок', outcomes: [{ notice: 'В аварийном блоке уцелело ядро.', rewards: [{kind:'cores',amount:1}] }] }
    ]
  },
  'tenant-radio': {
    title: 'Квартирная перекличка', sprite: 'beacon',
    prompt: 'Женщина из шестнадцатой квартиры проводит перекличку. У соседа разошёлся шов, а ключ от лестницы забрали кредиторы. Аптечку просят оставить в лифте.',
    records: ['slum-tenants','slum-water'],
    choices: [
      { label: 'Передать аптечку жильцам', cost: { item:'medkit' }, outcomes: [{ notice: 'Жильцы ответили через лифт. В тайнике ядро и 26 кредитов.', rewards: [{kind:'cores',amount:1},{kind:'credits',amount:26}] }] },
      { label: 'Сохранить запись переклички', outcomes: [{ notice: 'Запись переклички добавлена в журнал.', rewards: [] }] }
    ]
  },
  'repossessed': {
    title: 'Мастерская должника', sprite: 'robot',
    prompt: 'Кредиторы опечатали мастерскую. На верстаке остался «Шершень», который мастер собирал для ученицы. Аварийный комплект на соседней полке не опечатан.',
    records: ['slum-auction','slum-machines'],
    choices: [
      { label: 'Забрать «Шершень» с верстака', outcomes: [{ notice: 'Охрана отключена. «Шершень» взят с верстака.', foes: ['merc','turret'], rewards: [{kind:'weapon',id:'hornet'}] }] },
      { label: 'Взять глушилку с полки', outcomes: [{ notice: 'В аварийном комплекте нашлась глушилка.', rewards: [{kind:'consumable',id:'jammer'}] }] }
    ]
  }
} as const satisfies Record<string, EventDefinition>;
