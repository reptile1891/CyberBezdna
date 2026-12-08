import type { EventDefinition } from './events';

export const ironEvents = {
  'reactor-leak': {
    title:'Аварийный реактор', sprite:'terminal', prompt:'Контур кипит. Автоматика просит запитать клапан или вручную извлечь горячее ядро.',
    records:['iron-scram','iron-throttle','iron-supply'],
    choices:[
      {label:'Сбросить давление',outcomes:[{notice:'Давление упало. Получена глушилка.',rewards:[{kind:'consumable',id:'jammer'},{kind:'threat',amount:-22}]}]},
      {label:'Забрать горячее ядро',outcomes:[{notice:'Ядро извлечено. Термический ожог.',rewards:[{kind:'cores',amount:2},{kind:'damage',amount:16}]}]}
    ]
  },
  'illegal-line': {
    title:'Запрещённая линия', sprite:'crate', prompt:'Под знаком «медицинские фиксаторы» конвейер выпускает боевые импланты.',
    records:['iron-prosthetic','iron-defect','iron-orders'],
    choices:[
      {label:'Снять имплант с линии',outcomes:[{notice:'Извлечена «Самозаклёпка».',foes:['assembler','welder'],rewards:[{kind:'implant',id:'forgePlate'}]}]},
      {label:'Сдать партию в переплавку',outcomes:[{notice:'Утилизатор начислил 46 кр.',rewards:[{kind:'credits',amount:46}]}]}
    ]
  },
  'awake-machine': {
    title:'Смена первого лица', sprite:'robot', prompt:'Ремонтный дрон впервые говорит «я» и просит освободить его батарею из захвата.',
    records:['iron-first','iron-names','iron-timer'],
    choices:[
      {label:'Оплатить разрядку захвата',cost:{credits:22},outcomes:[{notice:'Дрон снял с панели «Ремонтную осу».',rewards:[{kind:'implant',id:'weldSwarm'}]}]},
      {label:'Отсоединить батарею',outcomes:[{notice:'Аварийное питание активировало охрану. Батарея содержит ядро.',foes:['replicator'],rewards:[{kind:'cores',amount:1}]}]}
    ]
  },
  'prototype-vault': {
    title:'Склад опытного оружия', sprite:'crate', prompt:'В двух шкафах сохранились Рельсотрон и Магнетар. После открытия первого второй запечатается.',
    records:['iron-rail','iron-magnet','iron-vault'],
    choices:[
      {label:'Выкупить Рельсотрон',cost:{credits:40},outcomes:[{notice:'Рельсотрон выдан по накладной.',rewards:[{kind:'weapon',id:'rail'}]}]},
      {label:'Вскрыть шкаф Магнетара',outcomes:[{notice:'Магнетар извлечён из захвата.',foes:['laserDeck','magnetGuard'],rewards:[{kind:'weapon',id:'magnetar'}]}]}
    ]
  },
  'dual-control': {
    title:'Два диспетчера', sprite:'beacon', prompt:'Система эвакуации просит остановить станки. Система выпуска считает людей продукцией.',
    records:['iron-dual','iron-exit'],
    choices:[
      {label:'Включить эвакуацию',cost:{item:'jammer'},outcomes:[{notice:'Тревога стихла. Аварийный сейф открыт.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:-35}]}]},
      {label:'Поддержать выпуск',outcomes:[{notice:'Диспетчер зачислил 85 кр. Линия отмечена охраной.',rewards:[{kind:'credits',amount:85},{kind:'threat',amount:22}]}]}
    ]
  },
  'architect-offer': {
    title:'Предложение Архитектора',sprite:'terminal',prompt:'АРХИТЕКТОР выдаёт пропуск в отдел модернизации. Оплата — передача сигнала о твоей сборке.',
    records:['iron-offer','iron-orders','iron-first'],
    choices:[
      {label:'Передать телеметрию',outcomes:[{notice:'Установлено «Кипящая камера». Сигнатура передана охране.',rewards:[{kind:'implant',id:'boilerHeart'},{kind:'threat',amount:16}]}]},
      {label:'Снять копию заказа и уйти',outcomes:[{notice:'Заказ записан в архив.',rewards:[]}]}
    ]
  }
} as const satisfies Record<string, EventDefinition>;
