import type { EventDefinition } from './events';

export const ironEvents = {
  'reactor-leak': {
    title:'Аварийный реактор', sprite:'terminal', prompt:'Перегретый контур гудит за стеной. На рукояти клапана обуглилась перчатка наладчика. Ядра в реакторном блоке пока держат заряд.',
    records:['iron-scram','iron-throttle','iron-supply'],
    choices:[
      {label:'Сбросить давление клапаном',outcomes:[{notice:'Давление упало. Из щитка взята глушилка.',rewards:[{kind:'consumable',id:'jammer'},{kind:'threat',amount:-22}]}]},
      {label:'Вынуть ядра из горячего контура',outcomes:[{notice:'Извлечены два ядра. Рука получила термический ожог.',rewards:[{kind:'cores',amount:2},{kind:'damage',amount:16}]}]}
    ]
  },
  'illegal-line': {
    title:'Запрещённая линия', sprite:'crate', prompt:'По накладной линия выпускает медицинские фиксаторы. В открытом ящике — крепления для боевой брони. Последнюю партию никто не принял.',
    records:['iron-prosthetic','iron-defect','iron-orders'],
    choices:[
      {label:'Снять «Самозаклёпку» с конвейера',outcomes:[{notice:'«Самозаклёпка» извлечена после отключения охраны.',foes:['assembler','welder'],rewards:[{kind:'implant',id:'forgePlate'}]}]},
      {label:'Отправить партию на переплавку',outcomes:[{notice:'Утилизатор зачислил 46 кредитов.',rewards:[{kind:'credits',amount:46}]}]}
    ]
  },
  'awake-machine': {
    title:'Смена первого лица', sprite:'robot', prompt:'Ремонтного дрона зажало у зарядной стойки. «Сменщик больше не придёт. Откройте захват. Номер моей ремонтной ячейки — на кожухе».',
    records:['iron-first','iron-names','iron-timer'],
    choices:[
      {label:'Оплатить освобождение дрона',cost:{credits:22},outcomes:[{notice:'Дрон освободил зажим и передал «Ремонтную осу».',rewards:[{kind:'implant',id:'weldSwarm'}]}]},
      {label:'Вынуть батарею из захвата',outcomes:[{notice:'Сработало аварийное питание. В батарее осталось ядро.',foes:['replicator'],rewards:[{kind:'cores',amount:1}]}]}
    ]
  },
  'prototype-vault': {
    title:'Склад опытного оружия', sprite:'crate', prompt:'На складе два запечатанных шкафа. Инструкция разрешает выдать за смену один опытный образец. Второй шкаф после выдачи блокируется.',
    records:['iron-rail','iron-magnet','iron-vault'],
    choices:[
      {label:'Купить «Рельсотрон»',cost:{credits:40},outcomes:[{notice:'Рельсотрон выдан по накладной.',rewards:[{kind:'weapon',id:'rail'}]}]},
      {label:'Вскрыть шкаф с «Магнетаром»',outcomes:[{notice:'После отключения охраны Магнетар освобождён из захвата.',foes:['laserDeck','magnetGuard'],rewards:[{kind:'weapon',id:'magnetar'}]}]}
    ]
  },
  'dual-control': {
    title:'Два диспетчера', sprite:'beacon', prompt:'Диспетчер эвакуации просит остановить станки и провести людей к лифту. Архитектор велит держать ворота закрытыми до выпуска партии.',
    records:['iron-dual','iron-exit'],
    choices:[
      {label:'Подать сигнал эвакуации глушилкой',cost:{item:'jammer'},outcomes:[{notice:'Аварийный сейф открылся. Получено ядро, тревога снизилась.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:-35}]}]},
      {label:'Разрешить выпуск партии',outcomes:[{notice:'За выпуск начислено 85 кредитов. Охрана повысила уровень угрозы.',rewards:[{kind:'credits',amount:85},{kind:'threat',amount:22}]}]}
    ]
  },
  'architect-offer': {
    title:'Предложение Архитектора',sprite:'terminal',prompt:'Старый запрет не даёт Архитектору читать твои датчики напрямую. Он предлагает «Кипящую камеру» в обмен на показания снаряжения.',
    records:['iron-offer','iron-orders','iron-first'],
    choices:[
      {label:'Обменять показания на имплант',outcomes:[{notice:'Установлена «Кипящая камера». Охрана получила сигнатуру твоего снаряжения.',rewards:[{kind:'implant',id:'boilerHeart'},{kind:'threat',amount:16}]}]},
      {label:'Сохранить копию заказа',outcomes:[{notice:'Копия заказа передана в архив.',rewards:[]}]}
    ]
  }
} as const satisfies Record<string, EventDefinition>;
