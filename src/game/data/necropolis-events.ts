import type { EventDefinition } from './events';

export const dataEvents = {
  'data-operator': {title:'Последний оператор',sprite:'suit',prompt:'В журнале пятьдесят лет отмечается одна и та же смена. Голос просит закончить её вручную.',
    records:['data-shift','data-badge','data-clean'],choices:[
      {label:'Завершить смену',outcomes:[{notice:'Тревога стихла. Оператор открыл сейф.',rewards:[{kind:'threat',amount:-25},{kind:'cores',amount:1}]}]},
      {label:'Восстановить связь',outcomes:[{notice:'На связь вышли две служебные оболочки. +55 кр.',foes:['archivist','interceptor'],rewards:[{kind:'credits',amount:55}]}]}
    ]},
  'data-grave': {title:'Цифровая могила',sprite:'terminal',prompt:'На стекле выгравированы имя и дата гибели. Изнутри приходит уведомление о дне рождения.',
    records:['data-grave','data-names','data-box'],choices:[
      {label:'Выделить память для копии',cost:{credits:21},outcomes:[{notice:'В благодарность копия оставила «Тихий порт».',rewards:[{kind:'implant',id:'deadPort'}]}]},
      {label:'Сохранить последнее письмо',outcomes:[{notice:'Письмо сохранено в убежище.',rewards:[]}]}
    ]},
  'data-eternity': {title:'Неудачное бессмертие',sprite:'robot',prompt:'Экземпляр перезапускается каждые девять секунд. При каждом запуске он просит сохранить разные фрагменты.',
    records:['data-immortal','data-restart','data-subject'],choices:[
      {label:'Остановить цикл',outcomes:[{notice:'Цикл прерван. Предохранитель выделил ядро.',rewards:[{kind:'cores',amount:1}]}]},
      {label:'Отделить фрагмент',outcomes:[{notice:'Фрагмент загружен в «Рекурсию».',foes:['dataGhost','dataVirus'],rewards:[{kind:'weapon',id:'recursion'}]}]}
    ]},
  'data-copy': {title:'Копия дайвера',sprite:'beacon',prompt:'На экране твоё лицо проговаривает первые слова из сообщения, полученного перед спуском.',
    records:['data-diver','data-echo','data-corridor'],choices:[
      {label:'Сразиться с копией',outcomes:[{notice:'Копия распалась. Получено оружие «Эхо».',foes:['phantom'],rewards:[{kind:'weapon',id:'echoGun'}]}]},
      {label:'Разорвать канал',outcomes:[{notice:'Копия потеряла связь. В буфере осталась глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]}
    ]},
  'data-war': {title:'Война искусственных интеллектов',sprite:'terminal',prompt:'Два диспетчера спорят о вычислительном времени. Один считает копии гражданами, другой — простоями.',
    records:['data-war','data-civic','data-outage'],choices:[
      {label:'Передать ресурсы гражданскому контуру',outcomes:[{notice:'Гражданский контур заморозил тревогу и выдал аптечку.',rewards:[{kind:'threat',amount:-20},{kind:'consumable',id:'medkit'}]}]},
      {label:'Вывести ресурсы на свой счёт',outcomes:[{notice:'Извлечено 88 кр. Служебные оболочки подняли тревогу.',foes:['avatar','dataVirus'],rewards:[{kind:'credits',amount:88},{kind:'threat',amount:18}]}]}
    ]},
  'data-sealed': {title:'Запрещённый архив',sprite:'crate',prompt:'Ключ от архива подписан именем районного диспетчера. Дата последнего допуска совпадает с Обрывом.',
    records:['data-break','data-mirror','data-certificate'],choices:[
      {label:'Вскрыть досье',outcomes:[{notice:'Досье извлечено. Получен «Нуль».',foes:['archivist','singular'],rewards:[{kind:'weapon',id:'zero'}]}]},
      {label:'Считать открытую опись',outcomes:[{notice:'Опись попала в убежище. Печать цела.',rewards:[]}]}
    ]},
  'data-trade': {title:'Продажа воспоминаний',sprite:'terminal',prompt:'Автомат выкупает самую свежую память. Можно отдать телеметрию боя или заплатить за архивную запись.',
    records:['data-market','data-ownership'],choices:[
      {label:'Продать запись боя',outcomes:[{notice:'Начислено 60 кр. Копии расходятся по сети.',rewards:[{kind:'credits',amount:60},{kind:'threat',amount:10}]}]},
      {label:'Купить запись оператора',cost:{credits:27},outcomes:[{notice:'Запись восстановила «Медленные часы».',rewards:[{kind:'implant',id:'slowClock'}]}]}
    ]},
  'data-zero': {title:'Послание из Нулевого уровня',sprite:'beacon',prompt:'«Ты уже видел, что они называют выходом. Найди место, которое отбрасывает тень на этот город».',
    records:['data-zero','data-sender','data-mirror'],choices:[
      {label:'Сохранить послание',outcomes:[{notice:'Фрагмент сигнала сохранён в убежище.',rewards:[]}]},
      {label:'Извлечь носитель',outcomes:[{notice:'В носителе найдено ядро. Канал разомкнулся.',rewards:[{kind:'cores',amount:1}]}]}
    ]}
} as const satisfies Record<string, EventDefinition>;
