import type { EventDefinition } from './events';

export const rotEvents = {
  'rot-scientist': {title:'Последний учёный',sprite:'suit',prompt:'У переговорного блока лежит человек в больничном халате. Сквозь стекло машет ассистентка: дверь заклинило, а перевязочный ящик пуст.',
    records:['rot-shift','rot-voice'],choices:[
      {label:'Передать ассистентке аптечку',cost:{item:'medkit'},outcomes:[{notice:'Ассистентка открыла личный сейф. Получено два ядра.',rewards:[{kind:'cores',amount:2}]}]},
      {label:'Скопировать дежурный журнал',outcomes:[{notice:'Дежурный журнал добавлен в архив.',rewards:[]}]}
    ]},
  'rot-incubator': {title:'Разбитый инкубатор',sprite:'robot',prompt:'В разбитом инкубаторе осталась одна живая капсула. Из соседнего отсека слышно тяжёлое дыхание. Выключатель нагревателя с твоей стороны.',
    records:['rot-pods','rot-echo'],choices:[
      {label:'Вскрыть живую капсулу',outcomes:[{notice:'«Кожа выводка» прижилась после схватки.',foes:['rotMite','incubator'],rewards:[{kind:'implant',id:'broodSkin'}]}]},
      {label:'Выключить подогрев и разобрать блок',outcomes:[{notice:'Из резервного блока извлечена глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]}
    ]},
  'rot-symbiont': {title:'Экспериментальный симбионт',sprite:'crate',prompt:'На стойке растёт живой карабин. К стволу присох больничный браслет. Испытатель записал в журнале: «Рукоять сжимает пальцы первой».',
    records:['rot-latch','rot-repair'],choices:[
      {label:'Взять карабин за рукоять',outcomes:[{notice:'«Симбионт» остался в руках. При контакте потеряно 9 HP.',rewards:[{kind:'weapon',id:'symbiont'},{kind:'damage',amount:9}]}]},
      {label:'Извлечь накопитель из стойки',outcomes:[{notice:'За данные со стойки получено 42 кредита.',rewards:[{kind:'credits',amount:42}]}]}
    ]},
  'rot-quarantine': {title:'Карантинный протокол',sprite:'terminal',prompt:'У негерметичной двери прибор фиксирует выброс. Пульт просит оплатить питание затвора. Без питания остаётся вручную подменить пропуск.',
    records:['rot-doors','rot-after'],choices:[
      {label:'Оплатить питание гермозатвора',cost:{credits:22},outcomes:[{notice:'Карантин закрыт. Получено одно ядро, тревога снизилась.',rewards:[{kind:'threat',amount:-30},{kind:'cores',amount:1}]}]},
      {label:'Подменить пропуск вручную',outcomes:[{notice:'Пропуск сработал, но из удержания вышла охрана. Получено 55 кредитов.',foes:['stalker'],rewards:[{kind:'credits',amount:55}]}]}
    ]},
  'rot-thinker': {title:'Разумный организм',sprite:'beacon',prompt:'Колония на стекле выводит числа из тетради лаборанта. На последней строке она каждый раз останавливается и ждёт ввода с пульта.',
    records:['rot-signal','rot-work','rot-pull'],choices:[
      {label:'Отправить колонии результат расчёта',outcomes:[{notice:'Колония отпустила носитель с ядром.',rewards:[{kind:'cores',amount:1}]}]},
      {label:'Сохранить расчёт в архиве',outcomes:[{notice:'Последовательность передана в архив.',rewards:[]}]}
    ]},
  'rot-operation': {title:'Запрещённая операция',sprite:'terminal',prompt:'Манипулятор принял тебя за пациента. На каталке лежит перевязочный комплект, а экран предлагает установку «Зелёного шва».',
    records:['rot-trial','rot-repair'],choices:[
      {label:'Оплатить установку «Зелёного шва»',cost:{credits:38},outcomes:[{notice:'«Зелёный шов» прижился и реагирует на пульс.',rewards:[{kind:'implant',id:'regenVein'}]}]},
      {label:'Забрать перевязочный комплект',outcomes:[{notice:'С каталки взята аптечка.',rewards:[{kind:'consumable',id:'medkit'}]}]}
    ]},
  'rot-vault': {title:'Биологический архив',sprite:'terminal',prompt:'В холодильной стойке уцелели журналы МАТЕРИ. В ночь Обрыва она продолжала принимать карточки, хотя персонал уже не мог открыть палаты.',
    records:['rot-bridge','rot-mother','rot-after'],choices:[
      {label:'Извлечь ядро с журналами',outcomes:[{notice:'Ядро извлечено. Автоматика отметила вскрытие и подняла тревогу.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:16}]}]},
      {label:'Скопировать открытую выписку',outcomes:[{notice:'Выписка отправлена в убежище.',rewards:[]}]}
    ]},
  'rot-failure': {title:'Неудачный эксперимент',sprite:'crate',prompt:'На ложе пометка «Несовместимо». Пациент сросся с креплениями и всё ещё держит «Костолом». На внешней полке лежит запечатанный реагент.',
    records:['rot-reject','rot-pods'],choices:[
      {label:'Забрать «Костолом»',outcomes:[{notice:'После схватки Костолом снят с крепления.',foes:['chimera','infectedDiver'],rewards:[{kind:'weapon',id:'bone'}]}]},
      {label:'Забрать реагент на продажу',outcomes:[{notice:'Реагент принят на обмен за 34 кредита.',rewards:[{kind:'credits',amount:34}]}]}
    ]}
} as const satisfies Record<string, EventDefinition>;
