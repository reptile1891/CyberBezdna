export const dataWeapons = {
  phaser: {name:'Фазер',type:'Фазовая винтовка',description:'Снаряд проходит сквозь тонкое укрытие. Несущие стены и шлюзы останавливают заряд.',damage:38,magazine:8,reload:1.04,interval:.41,pellets:1,spread:.031,speed:654,range:365,pierce:1,bounce:0,tint:0xafb0ff,phase:28},
  zero: {name:'Нуль',type:'Подавитель',description:'На 2,3 с ограничивает особые атаки и фазовую защиту противника.',damage:27,magazine:12,reload:1.11,interval:.29,pellets:1,spread:.029,speed:609,range:296,pierce:0,bounce:0,tint:0xa2efff,payload:'silence'},
  recursion: {name:'Рекурсия',type:'Репликатор зарядов',description:'Попадание создаёт один заряд, который ищет другую цель. Повторный заряд дальше не делится.',damage:34,magazine:9,reload:1.17,interval:.37,pellets:1,spread:.026,speed:540,range:310,pierce:0,bounce:0,tint:0xc787ff,payload:'recursive'},
  glitchGun: {name:'Глитч',type:'Зигзаговый излучатель',description:'Заряд отклоняется влево, затем вправо через равные отрезки пути.',damage:35,magazine:10,reload:1.01,interval:.33,pellets:1,spread:0,speed:580,range:338,pierce:0,bounce:1,tint:0xa6c8ff,flight:'zigzag'},
  horizon: {name:'Горизонт',type:'Компрессор пространства',description:'В конце полёта образует короткое сильное поле сжатия, которое схлопывается и бьёт по скоплению.',damage:31,magazine:5,reload:1.35,interval:.63,pellets:1,spread:.021,speed:370,range:232,pierce:0,bounce:0,tint:0xd9a5ff,payload:'horizon'},
  echoGun: {name:'Эхо',type:'Двухтактный карабин',description:'Через 0,24 с после выстрела из той же точки вылетает второй заряд по линии прицела.',damage:24,magazine:12,reload:1.21,interval:.39,pellets:1,spread:0,speed:557,range:315,pierce:0,bounce:0,tint:0xd7faff},
  disintegrator: {name:'Дезинтегратор',type:'Луч распада',description:'Мгновенный луч проходит через несколько целей, помечает их и ослабляет ответные атаки.',damage:58,magazine:6,reload:1.38,interval:.55,pellets:1,spread:0,speed:900,range:312,pierce:2,bounce:0,tint:0xeacaff},
  protocol: {name:'Протокол',type:'Адаптивная винтовка',description:'Гравитационные импланты меняют заряд на магнитный, цепные — на подавляющий. При перегрузке включается фазовый заряд.',damage:34,magazine:11,reload:1.16,interval:.32,pellets:1,spread:.034,speed:587,range:327,pierce:0,bounce:0,tint:0x9fe5ff}
} as const;

export const dataImplants = {
  skipFrame: {name:'Пропуск кадра',family:'Аномалия',load:19,color:'#b9b5ff',text:'В начале рывка переносит на свободную точку впереди. Может пересечь одно тонкое укрытие.'},
  mirrorGhost: {name:'Зеркальный силуэт',family:'Аномалия',load:17,color:'#b7e5ff',text:'Рывок оставляет ложную цель на 1,5 с. В секторе может действовать одна такая копия.'},
  delayCartridge: {name:'Отложенный патрон',family:'Электроника',load:14,color:'#a7eaff',text:'Первый выстрел после перезарядки повторяется через четверть секунды.'},
  slowClock: {name:'Медленные часы',family:'Аномалия',load:15,color:'#b6c8ff',text:'Начало рывка замедляет вражеские снаряды поблизости.'},
  returnPacket: {name:'Обратный пакет',family:'Электроника',load:22,color:'#b7efff',text:'ЭМИ перенаправляет до четырёх ближайших вражеских снарядов от дайвера.'},
  gravSeed: {name:'Сердце тяготения',family:'Аномалия',load:20,color:'#c4b5ff',text:'Перезарядка после недавнего прямого попадания оставляет гравитационное поле. Между срабатываниями 2,5 с.'},
  deadPort: {name:'Тихий порт',family:'Электроника',load:14,color:'#96e5ff',text:'Каждое пятое прямое попадание подавляет цель. Оружейное подавление держится дольше.'},
  cacheArmor: {name:'Броня из кеша',family:'Кинетика',load:16,color:'#adcaf0',text:'Убийство подавленного противника восстанавливает 5 брони.'},
  phaseSights: {name:'Фазовый прицел',family:'Аномалия',load:18,color:'#d6acec',text:'Каждый третий выстрел может пройти через одно тонкое укрытие.'},
  tailcall: {name:'Хвостовой вызов',family:'Электроника',load:17,color:'#bcdafa',text:'Каждый третий выстрел лазером или лучом выпускает самонаводящийся осколок.'},
  paradox: {name:'Антипарадокс',family:'Перегрузка',load:20,color:'#ecb6ff',text:'При перегрузке убийство отводит 8 тепла; при критической также восстанавливает 0,35 с рывка.'},
  counterProcess: {name:'Фоновый ответ',family:'Электроника',load:17,color:'#aceaff',text:'Получение урона подавляет ближайших врагов на 1,7 с. Перерыв между импульсами 3 с.'},
  quietKernel: {name:'Изолированное ядро',family:'Стабилизация',load:13,color:'#b1e6fa',text:'Защищает от технологического подавления и прибавляет 10 к безопасному пределу нагрузки.'},
  watchdog: {name:'Сторожевой процесс',family:'Электроника',load:16,color:'#a2ccff',text:'Перехват узла восстанавливает 8 брони и часть заряда ЭМИ.'},
  lensCoil: {name:'Контур сжатия',family:'Аномалия',load:18,color:'#d7abff',text:'Схлопывание гравитационного поля замедляет врагов. При перегрузке увеличивается сила притяжения.'}
} as const;

export const dataEnemies = {
  dataGhost: {name:'Цифровой призрак',hp:97,speed:81,range:145,windup:.64,recovery:1.26,damage:14,radius:8,tint:0x9cdbff},
  phantom: {name:'Фантомный дайвер',hp:111,speed:88,range:136,windup:.56,recovery:1.07,damage:17,radius:8,tint:0xaff5ff},
  archivist: {name:'Страж архива',hp:149,speed:48,range:153,windup:.79,recovery:1.42,damage:17,radius:11,tint:0xb1b5ff},
  dataVirus: {name:'Вирус',hp:77,speed:75,range:143,windup:.73,recovery:1.47,damage:13,radius:8,tint:0xea71d9},
  projector: {name:'Проектор',hp:99,speed:39,range:157,windup:.79,recovery:1.82,damage:13,radius:10,tint:0xadf1ff},
  interceptor: {name:'Перехватчик',hp:108,speed:90,range:155,windup:.90,recovery:1.49,damage:15,radius:9,tint:0xbb8cff},
  singular: {name:'Сингуляр',hp:144,speed:51,range:159,windup:.82,recovery:1.53,damage:17,radius:11,tint:0xdc9cff},
  avatar: {name:'Аватар',hp:159,speed:57,range:172,windup:.76,recovery:1.37,damage:19,radius:12,tint:0xd9f4ff},
  dataClone: {name:'Ложная проекция',hp:16,speed:91,range:30,windup:.47,recovery:1.35,damage:7,radius:7,tint:0x8be4ff},
  chorusVoice: {name:'Голос ХОРА',hp:115,speed:55,range:180,windup:.79,recovery:1.5,damage:15,radius:10,tint:0xd39aff},
  chorus: {name:'ХОР',hp:1300,speed:0,range:334,windup:1.01,recovery:1.60,damage:28,radius:25,tint:0xc8beff}
} as const;
