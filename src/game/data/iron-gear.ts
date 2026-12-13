export const ironWeapons = {
  forge: { name:'Кузница', type:'Промышленный плазмомёт', description:'Три горящих заряда растекаются при попадании, перекрывая проход.',
    damage:16, magazine:6, reload:1.41, interval:.58, pellets:3, spread:.18, speed:392, range:218, pierce:0, bounce:0, tint:0xff9b54, payload:'plasma' },
  rail: { name:'Рельсотрон', type:'Электромагнитная винтовка', description:'Мгновенный прострел длинной линии. Электрическая дуга от первой поражённой цели.',
    damage:78, magazine:3, reload:1.48, interval:.87, pellets:1, spread:0, speed:940, range:480, pierce:4, bounce:0, tint:0x9deaff },
  cyclone: { name:'Циклон', type:'Роторная пушка', description:'Пока удерживаешь огонь, ротор разгоняется. После паузы он остывает.',
    damage:15, magazine:28, reload:1.48, interval:.205, pellets:1, spread:.095, speed:610, range:282, pierce:0, bounce:0, tint:0xffd871 },
  magnetar: { name:'Магнетар', type:'Магнитный ускоритель', description:'Удар оставляет импульсное поле, стягивающее цели к месту попадания.',
    damage:25, magazine:7, reload:1.28, interval:.46, pellets:1, spread:.019, speed:440, range:285, pierce:0, bounce:0, tint:0x9da2ff, payload:'magnetic' },
  cutter: { name:'Резак', type:'Непрерывный энергорез', description:'Удерживай спуск. Луч наносит урон несколько раз в секунду и нагревает импланты.',
    damage:10, magazine:24, reload:1.34, interval:.079, pellets:1, spread:0, speed:900, range:205, pierce:0, bounce:0, tint:0x92efff },
  overloader: { name:'Перегрузчик', type:'Реакторная винтовка', description:'Каждая ступень перегрузки даёт +4 урона. При критической нагрузке под углом вылетает второй заряд с 32% урона.',
    damage:32, magazine:10, reload:1.21, interval:.32, pellets:1, spread:.022, speed:588, range:315, pierce:0, bounce:0, tint:0xff7048 }
} as const;

export const ironImplants = {
  heatValve: {name:'Сброс пара',family:'Стабилизация',load:12,color:'#79dff2',text:'Рывок отводит до 18 тепла. Если было хотя бы 18, остаётся зона плазмы.'},
  slagLining: {name:'Футеровка',family:'Стабилизация',load:14,color:'#ffab68',text:'Промышленное оборудование наносит половину урона; при попадании выделяет тепло.'},
  induction: {name:'Индукционная муфта',family:'Электроника',load:17,color:'#7ae9ff',text:'Схлопывание магнитного поля замедляет врагов и пускает дугу между ними.'},
  magneticBoot: {name:'Магнитная подошва',family:'Кинетика',load:9,color:'#a2acff',text:'Игнорирует конвейеры и магнитное притяжение. Рывок создаёт поле, если рядом есть противник.'},
  lanceCoil: {name:'Медная коса',family:'Электроника',load:18,color:'#79dff2',text:'Луч Резака проходит через ещё две цели; Рельсотрон пускает удлинённую цепную молнию.'},
  slagFall: {name:'Шлаковый круг',family:'Нанотехнологии',load:16,color:'#ff9d58',text:'Убийство плазмой оставляет магнитное поле. Поле не порождает новые поля.'},
  boilerHeart: {name:'Кипящая камера',family:'Перегрузка',load:22,color:'#ff7856',text:'При 40 тепла и выше выстрел Перегрузчика пробивает цель и отводит 12 тепла.'},
  kilovolt: {name:'Плазменный возбудитель',family:'Электроника',load:20,color:'#8bdeff',text:'Перегрузка добавляет электромагнитный импульс каждому четвёртому выстрелу Кузницы, Рельсотрона и Перегрузчика.'},
  forgePlate: {name:'Самозаклёпка',family:'Кинетика',load:17,color:'#ffd073',text:'Убийство восстанавливает 4 брони, до 16. Броня поглощает следующий урон.'},
  bunker: {name:'Слоистый панцирь',family:'Кинетика',load:18,color:'#ffb370',text:'Перезарядка после недавнего прямого попадания даёт 3 брони. Потолок брони увеличен на 8. Между срабатываниями 2,5 с.'},
  weldSwarm: {name:'Ремонтная оса',family:'Дроны',load:17,color:'#74eedf',text:'При перегрузке перезарядка после недавнего прямого попадания выпускает дрона. Между срабатываниями 2,5 с.'},
  droneMagnet: {name:'Подвеска роя',family:'Дроны',load:16,color:'#94e3d3',text:'Попадания дронов стягивают соседних врагов магнитным импульсом.'},
  quench: {name:'Закалка',family:'Стабилизация',load:11,color:'#ffb174',text:'«Резак» отводит 4 тепла за выстрел, задевший хотя бы одну цель. Импланты остывают быстрее и без стрельбы.'},
  chainFuse: {name:'Каскадный предохранитель',family:'Перегрузка',load:23,color:'#ff795a',text:'Взрыв промышленного контейнера восстанавливает часть заряда ЭМИ. При перегрузке взрыв мощнее.'},
  anchorBus: {name:'Силовая ферма',family:'Стабилизация',load:12,color:'#91bbff',text:'Безопасный предел +14. При перегрузке поля растут и сильнее стягивают врагов.'}
} as const;

export const ironEnemies = {
  welder: {name:'Сварочный робот',hp:98,speed:57,range:105,windup:.64,recovery:1.3,damage:16,radius:9,tint:0xffae5f},
  breaker: {name:'Индустриальный разрушитель',hp:171,speed:53,range:65,windup:.76,recovery:1.36,damage:24,radius:12,tint:0xff7648},
  repair: {name:'Ремонтный дрон',hp:62,speed:83,range:119,windup:.62,recovery:1.85,damage:10,radius:8,tint:0x83eee2},
  assembler: {name:'Сборочный паук',hp:91,speed:72,range:135,windup:.73,recovery:1.53,damage:13,radius:9,tint:0xffc752},
  magnetGuard: {name:'Магнитный страж',hp:112,speed:46,range:145,windup:.79,recovery:1.6,damage:13,radius:10,tint:0xa99bff},
  laserDeck: {name:'Лазерная платформа',hp:84,speed:18,range:236,windup:1.04,recovery:1.74,damage:22,radius:10,tint:0x72ddff},
  disposer: {name:'Утилизатор',hp:123,speed:94,range:52,windup:.47,recovery:.94,damage:20,radius:11,tint:0xff654b},
  replicator: {name:'Репликатор',hp:127,speed:49,range:160,windup:.92,recovery:1.9,damage:15,radius:11,tint:0xffc473},
  ironSentry: {name:'Заклёпочная турель',hp:40,speed:0,range:135,windup:.51,recovery:1.4,damage:10,radius:7,tint:0xffcc79},
  ironMite: {name:'Резьбовой дрон',hp:31,speed:117,range:27,windup:.35,recovery:1.07,damage:11,radius:7,tint:0x83eaff},
  architect: {name:'АРХИТЕКТОР',hp:1090,speed:36,range:210,windup:1.02,recovery:1.65,damage:27,radius:23,tint:0xffa45b}
} as const;
