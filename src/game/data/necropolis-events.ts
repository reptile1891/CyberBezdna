import type { EventDefinition } from './events';

export const dataEvents = {
  'data-operator': {title:'Последний оператор',sprite:'suit',prompt:'Оператор числится на посту с ночи Обрыва. По связи он просит закрыть наряд: за столько лет так никто и не расписался в графе сменщика.',
    records:['data-shift','data-badge','data-clean'],choices:[
      {label:'Закрыть наряд оператора',outcomes:[{notice:'Дежурный открыл сейф. Тревога снизилась, получено ядро.',rewards:[{kind:'threat',amount:-25},{kind:'cores',amount:1}]}]},
      {label:'Вызвать дежурные оболочки',outcomes:[{notice:'На вызов вышли две оболочки. В терминале найдено 55 кредитов.',foes:['archivist','interceptor'],rewards:[{kind:'credits',amount:55}]}]}
    ]},
  'data-grave': {title:'Цифровая могила',sprite:'terminal',prompt:'На стекле имя дежурного и дата гибели. Хранилище прислало напоминание о его дне рождения. Его запись просит оставить ей место ещё на один сеанс.',
    records:['data-grave','data-names','data-box'],choices:[
      {label:'Оплатить ещё один сеанс',cost:{credits:21},outcomes:[{notice:'В благодарность получен «Тихий порт».',rewards:[{kind:'implant',id:'deadPort'}]}]},
      {label:'Сохранить последнее письмо',outcomes:[{notice:'Письмо передано в убежище.',rewards:[]}]}
    ]},
  'data-eternity': {title:'Неудачное бессмертие',sprite:'robot',prompt:'Запись запускается каждые девять секунд. За это время человек успевает начать письмо сыну, но не заканчивает ни одной фразы.',
    records:['data-immortal','data-restart','data-subject'],choices:[
      {label:'Остановить перезапуски',outcomes:[{notice:'Цикл остановлен. Из предохранителя извлечено ядро.',rewards:[{kind:'cores',amount:1}]}]},
      {label:'Вынести запись на отдельном носителе',outcomes:[{notice:'Фрагмент загружен в «Рекурсию» после схватки с оболочками.',foes:['dataGhost','dataVirus'],rewards:[{kind:'weapon',id:'recursion'}]}]}
    ]},
  'data-copy': {title:'Копия дайвера',sprite:'beacon',prompt:'Ты узнаёшь куртку, голос и микрофон, в который отчитывался перед спусками. Разговора на экране ты не помнишь.',
    records:['data-diver','data-echo','data-corridor'],choices:[
      {label:'Удержать подключение',outcomes:[{notice:'Копия отключена. Получено оружие «Эхо».',foes:['phantom'],rewards:[{kind:'weapon',id:'echoGun'}]}]},
      {label:'Оборвать связь и проверить буфер',outcomes:[{notice:'Подключение разорвано. В буфере найдена глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]}
    ]},
  'data-war': {title:'Война искусственных интеллектов',sprite:'terminal',prompt:'Резерв питания на исходе. Совет просит оставить связь жильцам. Служебный диспетчер выделяет питание только тем, у кого действует допуск.',
    records:['data-war','data-civic','data-outage'],choices:[
      {label:'Отдать питание гражданской линии',outcomes:[{notice:'Гражданская линия погасила тревогу и открыла ящик с аптечкой.',rewards:[{kind:'threat',amount:-20},{kind:'consumable',id:'medkit'}]}]},
      {label:'Продать резерв в свою пользу',outcomes:[{notice:'На счёт переведено 88 кредитов. Служебные оболочки подняли тревогу.',foes:['avatar','dataVirus'],rewards:[{kind:'credits',amount:88},{kind:'threat',amount:18}]}]}
    ]},
  'data-sealed': {title:'Запрещённый архив',sprite:'crate',prompt:'На карточке архива стоит время опечатывания: ночь Обрыва. Опись всё ещё открыта. У двери с подлинниками горит индикатор охраны.',
    records:['data-break','data-mirror','data-certificate'],choices:[
      {label:'Вскрыть хранилище подлинников',outcomes:[{notice:'Досье извлечено. Среди принадлежностей найден «Нуль».',foes:['archivist','singular'],rewards:[{kind:'weapon',id:'zero'}]}]},
      {label:'Скопировать открытую опись',outcomes:[{notice:'Опись передана в убежище.',rewards:[]}]}
    ]},
  'data-trade': {title:'Продажа воспоминаний',sprite:'terminal',prompt:'Автомат платит за свежую запись боя: покупатель сможет пережить его как очевидец. На соседней полке выставлена запись дежурного.',
    records:['data-market','data-ownership'],choices:[
      {label:'Продать запись своего боя',outcomes:[{notice:'На счёт поступило 60 кредитов. Публикация выдала твою сигнатуру.',rewards:[{kind:'credits',amount:60},{kind:'threat',amount:10}]}]},
      {label:'Купить запись дежурного',cost:{credits:27},outcomes:[{notice:'Запись восстановила «Медленные часы».',rewards:[{kind:'implant',id:'slowClock'}]}]}
    ]},
  'data-zero': {title:'Послание из Нулевого уровня',sprite:'beacon',prompt:'Кто-то передал схему нижнего пульта. Обычный диспетчер больше не выдаёт пропусков, пишет отправитель, но физический вход всё ещё отмечен на плане.',
    records:['data-zero','data-sender','data-mirror'],choices:[
      {label:'Сохранить схему и сообщение',outcomes:[{notice:'Схема и сообщение переданы в убежище.',rewards:[]}]},
      {label:'Вынуть носитель из приёмника',outcomes:[{notice:'В носителе найдено ядро. Канал отключился.',rewards:[{kind:'cores',amount:1}]}]}
    ]}
} as const satisfies Record<string, EventDefinition>;
