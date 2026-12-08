import type { EventDefinition } from './events';

const record = (title: string, text: string) => ({ title, text, source: 'Нулевой уровень' });
export const zeroRecords = {
  'zero-clock': record('Часы без нуля', 'Дежурный вычеркнул отметку 00:00. На следующее утро трое сотрудников поставили её обратно. Никто не помнит, зачем.'),
  'zero-instruction': record('Инструкция без адресата', '«При расхождении отметок доверяйте шагам, а не указателям». Страница изъята из всех копий, кроме этой.'),
  'zero-glass': record('Обратная сторона стекла', 'В лабораторном стекле на полу видна станция метро. Дежурный спросил по рации, каким поездом туда можно добраться.'),
  'zero-memory': record('Чужая память', 'Лаборант описал детскую комнату у моря. Снимок подписан именем коллеги из сухопутного района. Обе подписи подлинные.'),
  'zero-tape': record('Вторая дорожка', 'Катушка записана дважды. Во второй версии лаборант отвечает на вопросы, которых нет в первой.'),
  'zero-wall': record('План перегородки', 'По чертежу здесь должна проходить стена. Прибор рисует её только на каждом втором снимке.'),
  'zero-index': record('Индекс без имени', 'В карточках напротив фамилий проставлены веса. На последней вместо веса — длина волны.'),
  'zero-log': record('Последний контроль', 'Итоги опыта подписали за три дня до начала. Подлинники протоколов оставили под стеклом.'),
  'zero-sensor': record('Наблюдательный пост', 'Датчик сообщает о движении в пустой галерее. Когда идут двое, он показывает одного.'),
  'zero-quiet': record('Тихий час', 'Дежурные оставляли питание на одном приборе. Казалось, когда тот гаснет, гул под полом делается громче.'),
  'zero-ban': record('Причина опечатывания', 'Комиссия запретила испытания до выяснения расхождения в журналах. В карточке доступа стоит новый, ещё не объявленный допуск.'),
  'zero-call': record('Пакет без подписи', 'Два блока совпадают с архивом Обрыва. Третий не похож ни на одну известную систему кодирования.'),
  'zero-answer': record('Открытая линия', 'Кто-то просит дежурного оставить канал свободным. Ответ в журнале начинается с вопросительного знака.')
} as const;

export const zeroEvents = {
  'zero-protocol': {title:'Забытый протокол',sprite:'terminal',prompt:'Консоль собирает смену по старому списку. В журнале никто не расписался.',records:['zero-clock','zero-instruction'],choices:[
    {label:'Закрыть смену',outcomes:[{notice:'Дежурный контур завершил смену. Угроза снижена.',rewards:[{kind:'threat',amount:-25}]}]},
    {label:'Вызвать смену',outcomes:[{notice:'Служебные машины принесли запечатанное ядро.',foes:['zeroGuard','fragment'],rewards:[{kind:'cores',amount:1}]}]}
  ]},
  'zero-past': {title:'Отражение прошлого',sprite:'suit',prompt:'Запись повторяет твои шаги по Мёртвому метро. В ней ты остановился там, где прошёл мимо.',records:['zero-glass','zero-memory'],choices:[
    {label:'Сохранить кадр',outcomes:[{notice:'Кадр добавлен в архив. В кассете осталась аптечка.',rewards:[{kind:'consumable',id:'medkit'}]}]},
    {label:'Досмотреть до конца',outcomes:[{notice:'Вторая запись осталась в «Парадоксе».',foes:['reflection'],rewards:[{kind:'weapon',id:'paradoxGun'}]}]}
  ]},
  'zero-unstable': {title:'Нестабильная реальность',sprite:'beacon',prompt:'Реле перемигивается с разбитым прибором по другую сторону галереи.',records:['zero-tape','zero-wall'],choices:[
    {label:'Уравнять питание',cost:{credits:24},outcomes:[{notice:'Питание выровнено. Найдено «Заземление разлома».',rewards:[{kind:'implant',id:'grounding'}]}]},
    {label:'Выдернуть кабель',outcomes:[{notice:'Из резервного буфера извлечено 64 кредита.',foes:['riftmaker'],rewards:[{kind:'credits',amount:64}]}]}
  ]},
  'zero-archive': {title:'Архив без имени',sprite:'crate',prompt:'Под прозрачной пломбой лежит стопка пустых карточек. На обороте одной виден отпечаток пальца.',records:['zero-index'],choices:[
    {label:'Считать индекс',outcomes:[{notice:'Индекс сохранён. Открытая ячейка выдала ядро.',rewards:[{kind:'cores',amount:1}]}]}
  ]},
  'zero-experiment': {title:'Последний эксперимент',sprite:'robot',prompt:'Перед пустым креслом горит лампа отсчёта. На кабеле висит ключ аварийной остановки.',records:['zero-log','zero-sensor'],choices:[
    {label:'Прервать отсчёт',outcomes:[{notice:'В отсеке осталась глушилка.',rewards:[{kind:'consumable',id:'jammer'}]}]},
    {label:'Дождаться импульса',outcomes:[{notice:'Пакет испытаний загружен. Получен «Хронос».',foes:['chronograph','singularity'],rewards:[{kind:'weapon',id:'chronos'}]}]}
  ]},
  'zero-observer': {title:'Неизвестный наблюдатель',sprite:'terminal',prompt:'Камера отворачивается, когда ты наводишь прицел. Из динамика просят ещё минуту тишины.',records:['zero-quiet'],choices:[
    {label:'Оставить камеру в покое',outcomes:[{notice:'Система сняла метку снаряжения и восстановила здоровье.',rewards:[{kind:'heal',amount:28},{kind:'threat',amount:-22}]}]},
    {label:'Отсоединить накопитель',outcomes:[{notice:'Камера сработала. Накопитель продан за 72 кредита.',foes:['executor'],rewards:[{kind:'credits',amount:72}]}]}
  ]},
  'zero-forbidden': {title:'Запрещённая технология',sprite:'crate',prompt:'На крышке два замка. Один открыли изнутри.',records:['zero-ban'],choices:[
    {label:'Снять технологию со стенда',cost:{credits:42},outcomes:[{notice:'Получено «Запрещённое ядро».',foes:['seraph'],rewards:[{kind:'implant',id:'blackCore'}]}]},
    {label:'Отключить питание',outcomes:[{notice:'Отсек закрылся. Извлечено ядро данных.',rewards:[{kind:'cores',amount:1}]}]}
  ]},
  'zero-source': {title:'Источник сигнала',sprite:'beacon',prompt:'Приёмник показывает сразу три направления. По одному из них уже проложен обратный канал.',records:['zero-call','zero-answer'],choices:[
    {label:'Сохранить оба пакета',outcomes:[{notice:'Копии переданы в убежище. Линия осталась открыта.',rewards:[]}]},
    {label:'Разорвать обратный канал',outcomes:[{notice:'В линии стих шум. Кеш приёмника выдал ядро.',rewards:[{kind:'cores',amount:1},{kind:'threat',amount:-15}]}]}
  ]}
} as const satisfies Record<string, EventDefinition>;
