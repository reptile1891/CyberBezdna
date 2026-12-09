import type { EventDefinition } from './events';

export const rotEvents = {
  'rot-scientist': {title:'Последний учёный',sprite:'suit',prompt:'У переговорного блока лежит человек в больничном халате. Из-за стекла окликает выжившая ассистентка: её перевязочный ящик пуст, а дверь заклинило.',
    records:['rot-shift','rot-voice'],choices:[
      {label:'Передать ассистентке аптечку',cost:{item:'medkit'},outcomes:[{notice:'Ассистентка открыла личный сейф. Получено два ядра.',rewards:[{kind:'cores',amount:2}]}]},
      {label:'Забрать копию дежурного журнала',outcomes:[{notice:'Дежурный журнал добавлен в архив.',rewards:[]}]}
    ]},
  'rot-incubator': {title:'Разбитый инкубатор',sprite:'robot',prompt:'Стекло инкубатора разбито. В раме осталась одна живая капсула, а из тёмного отсека слышно, как что-то дышит. Выключатель нагревателя с твоей стороны.',
    records:['rot-pods','rot-echo'],choices:[
      {label:'Снять покров с капсулы',outcomes:[{notice:'«Кожа выводка» прижилась после схватки.',foes:['rotMite','incubator'],rewards:[{kind:'implant',id:'broodSkin'}]}]},
      {label:'Отключить подогрев',outcomes:[{notice:'Из резервного блока извлечена глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]}
    ]},
  'rot-symbiont': {title:'Экспериментальный симбионт',sprite:'crate',prompt:'На стойке растёт живой карабин. К стволу присох больничный браслет. В журнале испытатель написал, что рукоять сжимает руку раньше, чем он сам сжимает её.',
    records:['rot-latch','rot-repair'],choices:[
      {label:'Взять карабин за рукоять',outcomes:[{notice:'«Симбионт» остался в руках. При контакте потеряно 9 HP.',rewards:[{kind:'weapon',id:'symbiont'},{kind:'damage',amount:9}]}]},
      {label:'Извлечь накопитель из стойки',outcomes:[{notice:'За данные со стойки получено 42 кредита.',rewards:[{kind:'credits',amount:42}]}]}
    ]},
  'rot-quarantine': {title:'Карантинный протокол',sprite:'terminal',prompt:'Пульт показывает выброс у разгерметизированной двери. Автоматика просит оплатить питание гермозатвора. Без питания пропуск можно подделать вручную.',
    records:['rot-doors','rot-after'],choices:[
      {label:'Запитать гермодвери за 22 кр.',cost:{credits:22},outcomes:[{notice:'Карантин закрыт. Получено одно ядро, тревога снизилась.',rewards:[{kind:'threat',amount:-30},{kind:'cores',amount:1}]}]},
      {label:'Переопределить пропуск',outcomes:[{notice:'Пропуск сработал, но из удержания вышла охрана. Получено 55 кредитов.',foes:['stalker'],rewards:[{kind:'credits',amount:55}]}]}
    ]},
  'rot-thinker': {title:'Разумный организм',sprite:'beacon',prompt:'На стекле выросла колония. Она повторяет числа из тетради лаборанта и останавливается перед последней строкой. Пульт предлагает передать верный результат.',
    records:['rot-signal','rot-work','rot-pull'],choices:[
      {label:'Отправить результат расчёта',outcomes:[{notice:'Колония отпустила носитель с ядром.',rewards:[{kind:'cores',amount:1}]}]},
      {label:'Записать расчёт целиком',outcomes:[{notice:'Последовательность передана в архив.',rewards:[]}]}
    ]},
  'rot-operation': {title:'Запрещённая операция',sprite:'terminal',prompt:'Манипулятор принял тебя за пациента. На каталке есть свежий перевязочный комплект, а экран предлагает платную установку «Зелёного шва».',
    records:['rot-trial','rot-repair'],choices:[
      {label:'Установить «Зелёный шов» за 38 кр.',cost:{credits:38},outcomes:[{notice:'«Зелёный шов» прижился и реагирует на пульс.',rewards:[{kind:'implant',id:'regenVein'}]}]},
      {label:'Забрать перевязочный комплект',outcomes:[{notice:'С каталки взята аптечка.',rewards:[{kind:'consumable',id:'medkit'}]}]}
    ]},
  'rot-vault': {title:'Биологический архив',sprite:'terminal',prompt:'В холодильной стойке уцелели журналы МАТЕРИ. В ночь Обрыва она продолжала принимать карточки, хотя персонал уже не мог открыть палаты.',
    records:['rot-bridge','rot-mother','rot-after'],choices:[
      {label:'Извлечь ядро журнала',outcomes:[{notice:'Ядро извлечено. Автоматика отметила вскрытие и подняла тревогу.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:16}]}]},
      {label:'Скопировать доступную выписку',outcomes:[{notice:'Выписка отправлена в убежище.',rewards:[]}]}
    ]},
  'rot-failure': {title:'Неудачный эксперимент',sprite:'crate',prompt:'Ложе помечено «Несовместимо». Внутри пациент сросся с креплениями. У него в руках Костолом. С внешней полки можно снять запечатанный реагент.',
    records:['rot-reject','rot-pods'],choices:[
      {label:'Снять оружие с крепления',outcomes:[{notice:'После схватки Костолом снят с крепления.',foes:['chimera','infectedDiver'],rewards:[{kind:'weapon',id:'bone'}]}]},
      {label:'Взять запечатанный реагент',outcomes:[{notice:'Реагент принят на обмен за 34 кредита.',rewards:[{kind:'credits',amount:34}]}]}
    ]}
} as const satisfies Record<string, EventDefinition>;
