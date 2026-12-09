import type { EventDefinition } from './events';

export const ironEvents = {
  'reactor-leak': {
    title:'Аварийный реактор', sprite:'terminal', prompt:'За стеной гудит перегретый контур. На красной рукояти обуглилась перчатка наладчика. Можно сбросить давление или вытащить ядро до остановки.',
    records:['iron-scram','iron-throttle','iron-supply'],
    choices:[
      {label:'Сбросить давление через клапан',outcomes:[{notice:'Давление упало. Из щитка взята глушилка.',rewards:[{kind:'consumable',id:'jammer'},{kind:'threat',amount:-22}]}]},
      {label:'Снять горячее ядро',outcomes:[{notice:'Извлечены два ядра. Рука получила термический ожог.',rewards:[{kind:'cores',amount:2},{kind:'damage',amount:16}]}]}
    ]
  },
  'illegal-line': {
    title:'Запрещённая линия', sprite:'crate', prompt:'На крышках ящиков написано «медицинские фиксаторы». Внутри крепления для боевой брони. Последняя партия идёт по линии без подписи получателя.',
    records:['iron-prosthetic','iron-defect','iron-orders'],
    choices:[
      {label:'Забрать имплант с конвейера',outcomes:[{notice:'«Самозаклёпка» извлечена после отключения охраны.',foes:['assembler','welder'],rewards:[{kind:'implant',id:'forgePlate'}]}]},
      {label:'Сдать партию в переплавку',outcomes:[{notice:'Утилизатор зачислил 46 кредитов.',rewards:[{kind:'credits',amount:46}]}]}
    ]
  },
  'awake-machine': {
    title:'Смена первого лица', sprite:'robot', prompt:'Ремонтный дрон зажат у зарядной стойки. Он не хочет ждать сменщика, которого давно нет. Просит открыть захват и даёт номер своей ремонтной ячейки.',
    records:['iron-first','iron-names','iron-timer'],
    choices:[
      {label:'Оплатить сброс захвата за 22 кр.',cost:{credits:22},outcomes:[{notice:'Дрон освободил зажим и передал «Ремонтную осу».',rewards:[{kind:'implant',id:'weldSwarm'}]}]},
      {label:'Отсоединить батарею вручную',outcomes:[{notice:'Сработало аварийное питание. В батарее осталось ядро.',foes:['replicator'],rewards:[{kind:'cores',amount:1}]}]}
    ]
  },
  'prototype-vault': {
    title:'Склад опытного оружия', sprite:'crate', prompt:'На складе два запечатанных шкафа. По инструкции на смену выдаётся один опытный образец: после открытия одного шкафа второй автоматически запирается.',
    records:['iron-rail','iron-magnet','iron-vault'],
    choices:[
      {label:'Купить Рельсотрон за 40 кр.',cost:{credits:40},outcomes:[{notice:'Рельсотрон выдан по накладной.',rewards:[{kind:'weapon',id:'rail'}]}]},
      {label:'Вскрыть шкаф Магнетара',outcomes:[{notice:'После отключения охраны Магнетар освобождён из захвата.',foes:['laserDeck','magnetGuard'],rewards:[{kind:'weapon',id:'magnetar'}]}]}
    ]
  },
  'dual-control': {
    title:'Два диспетчера', sprite:'beacon', prompt:'Диспетчер эвакуации просит остановить станки, чтобы провести людей к лифту. Архитектор не разрешает открывать ворота, пока не выйдет последняя партия.',
    records:['iron-dual','iron-exit'],
    choices:[
      {label:'Подать сигнал эвакуации глушилкой',cost:{item:'jammer'},outcomes:[{notice:'Аварийный сейф открылся. Получено ядро, тревога снизилась.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:-35}]}]},
      {label:'Подтвердить выпуск партии',outcomes:[{notice:'За выпуск начислено 85 кредитов. Охрана повысила уровень угрозы.',rewards:[{kind:'credits',amount:85},{kind:'threat',amount:22}]}]}
    ]
  },
  'architect-offer': {
    title:'Предложение Архитектора',sprite:'terminal',prompt:'Архитектор не может проверить твою сборку из-за старого запрета на внешний доступ. Он предлагает свой имплант, если получит показания твоих датчиков.',
    records:['iron-offer','iron-orders','iron-first'],
    choices:[
      {label:'Передать данные о сборке',outcomes:[{notice:'Установлена «Кипящая камера». Охрана получила сигнатуру твоего снаряжения.',rewards:[{kind:'implant',id:'boilerHeart'},{kind:'threat',amount:16}]}]},
      {label:'Снять копию заказа и уйти',outcomes:[{notice:'Копия заказа передана в архив.',rewards:[]}]}
    ]
  }
} as const satisfies Record<string, EventDefinition>;
