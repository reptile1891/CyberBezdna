import type { EventDefinition } from './events';

export const rotEvents = {
  'rot-scientist': {title:'Последний учёный',sprite:'suit',prompt:'Тело в халате уснуло у переговорного блока. Голос за стеклом просит передать аптечку.',
    records:['rot-shift','rot-voice'],choices:[
      {label:'Оставить аптечку',cost:{item:'medkit'},outcomes:[{notice:'За стеклом открылся личный сейф. +2 ядра.',rewards:[{kind:'cores',amount:2}]}]},
      {label:'Скопировать журнал',outcomes:[{notice:'Дежурный журнал добавлен в архив.',rewards:[]}]}
    ]},
  'rot-incubator': {title:'Разбитый инкубатор',sprite:'robot',prompt:'В раме осталось одно целое яйцо. Другая сторона стекла дышит.',
    records:['rot-pods','rot-echo'],choices:[
      {label:'Извлечь симбиотический покров',outcomes:[{notice:'«Кожа выводка» прижилась.',foes:['rotMite','incubator'],rewards:[{kind:'implant',id:'broodSkin'}]}]},
      {label:'Погасить подогрев',outcomes:[{notice:'Из резервного блока снята глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]}
    ]},
  'rot-symbiont': {title:'Экспериментальный симбионт',sprite:'crate',prompt:'На стойке растёт живой карабин. Предыдущий владелец прикрепил к нему больничный браслет.',
    records:['rot-latch','rot-repair'],choices:[
      {label:'Принять карабин',outcomes:[{notice:'«Симбионт» встал в оружейный слот.',rewards:[{kind:'weapon',id:'symbiont'},{kind:'damage',amount:9}]}]},
      {label:'Изъять накопитель стойки',outcomes:[{notice:'Снят образец данных. +42 кр.',rewards:[{kind:'credits',amount:42}]}]}
    ]},
  'rot-quarantine': {title:'Карантинный протокол',sprite:'terminal',prompt:'Красный экран предлагает пожертвовать запасом питания, чтобы закрыть выброс.',
    records:['rot-doors','rot-after'],choices:[
      {label:'Запитать гермодвери',cost:{credits:22},outcomes:[{notice:'Тревога стихла. Карантин выдал ядро.',rewards:[{kind:'threat',amount:-30},{kind:'cores',amount:1}]}]},
      {label:'Переопределить сигнал',outcomes:[{notice:'Пропуск принят. Охрана сорвалась с удержания.',foes:['stalker'],rewards:[{kind:'credits',amount:55}]}]}
    ]},
  'rot-thinker': {title:'Разумный организм',sprite:'beacon',prompt:'На стекле наросли цифры. Они продолжают незаконченный расчёт из журнала учёного.',
    records:['rot-signal','rot-work','rot-pull'],choices:[
      {label:'Передать ответ',outcomes:[{notice:'Организм отдал носитель данных.',rewards:[{kind:'cores',amount:1}]}]},
      {label:'Записать последовательность',outcomes:[{notice:'Последовательность добавлена в архив.',rewards:[]}]}
    ]},
  'rot-operation': {title:'Запрещённая операция',sprite:'terminal',prompt:'Манипулятор предлагает экстренную пересадку. Замки расстегнутся после оплаты.',
    records:['rot-trial','rot-repair'],choices:[
      {label:'Установить «Зелёный шов»',cost:{credits:38},outcomes:[{notice:'«Зелёный шов» реагирует на пульс.',rewards:[{kind:'implant',id:'regenVein'}]}]},
      {label:'Забрать стерильный комплект',outcomes:[{notice:'Изъята аптечка из запаса операционной.',rewards:[{kind:'consumable',id:'medkit'}]}]}
    ]},
  'rot-vault': {title:'Биологический архив',sprite:'terminal',prompt:'В холодильнике уцелели записи MATRIARCH-07. Служебная строка зациклилась на дате Обрыва.',
    records:['rot-bridge','rot-mother','rot-after'],choices:[
      {label:'Снять ядро журнала',outcomes:[{notice:'Извлечено ядро. Автоматика подняла тревогу.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:16}]}]},
      {label:'Скопировать часть архива',outcomes:[{notice:'Уцелевшая запись добавлена в убежище.',rewards:[]}]}
    ]},
  'rot-failure': {title:'Неудачный эксперимент',sprite:'crate',prompt:'На капсуле написано «Несовместимо». Внутри испытуемый всё ещё держит Костолом.',
    records:['rot-reject','rot-pods'],choices:[
      {label:'Извлечь оружие',outcomes:[{notice:'Костолом снят с крепления.',foes:['chimera','infectedDiver'],rewards:[{kind:'weapon',id:'bone'}]}]},
      {label:'Забрать запечатанный реагент',outcomes:[{notice:'Автомат обмена выплатил 34 кр.',rewards:[{kind:'credits',amount:34}]}]}
    ]}
} as const satisfies Record<string, EventDefinition>;
