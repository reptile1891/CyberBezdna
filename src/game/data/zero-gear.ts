export const zeroWeapons = {
  omega: {name:'Омега',type:'Импульсная установка',description:'Каждый выстрел выпускает три пробивающих заряда по расходящимся линиям.',damage:36,magazine:5,reload:1.55,interval:.64,pellets:3,spread:.29,speed:684,range:335,pierce:1,bounce:0,tint:0xffe6ac},
  boundary: {name:'Предел',type:'Генератор разломов',description:'Пробив цель или встретив препятствие, заряд оставляет короткий разлом. Через мгновение он схлопывается и поражает ближайшие цели.',damage:26,magazine:7,reload:1.27,interval:.55,pellets:1,spread:.018,speed:465,range:310,pierce:0,bounce:0,tint:0xff82d7,payload:'fracture'},
  paradoxGun: {name:'Парадокс',type:'Временной карабин',description:'Через 0,28 с повторяет выстрел с позиции твоего предыдущего выстрела из этого карабина в текущем секторе.',damage:30,magazine:10,reload:1.23,interval:.38,pellets:1,spread:.013,speed:609,range:325,pierce:0,bounce:0,tint:0xe9ccff},
  chronos: {name:'Хронос',type:'Хронозарядник',description:'Замедляет поражённые цели и вражеские снаряды в точке удара.',damage:26,magazine:11,reload:1.20,interval:.265,pellets:1,spread:.026,speed:475,range:294,pierce:0,bounce:1,tint:0xabddff,payload:'chrono'},
  antimatter: {name:'Антиматерия',type:'Аннигилятор',description:'При попадании вызывает до трёх последовательных взрывов по соседним целям. Взрывы сами цепь не запускают.',damage:54,magazine:5,reload:1.53,interval:.64,pellets:1,spread:.021,speed:424,range:300,pierce:0,bounce:0,tint:0xff7aaf,payload:'annihilate'},
  absolute: {name:'Абсолют',type:'Концентрированный луч',description:'Мгновенный длинный луч. Повторное попадание лучом в ослабленную цель наносит усиленный урон.',damage:55,magazine:6,reload:1.37,interval:.56,pellets:1,spread:0,speed:900,range:410,pierce:3,bounce:0,tint:0xffebde},
  zeroPoint: {name:'Нулевая точка',type:'Кибернетический преобразователь',description:'С нагрузкой растут пробивание и нагрев. Критическая перегрузка превращает снаряд в заряд гравитационного сжатия.',damage:39,magazine:8,reload:1.32,interval:.42,pellets:1,spread:.022,speed:586,range:354,pierce:0,bounce:0,tint:0xdfa5ff}
} as const;

export const zeroImplants = {
  slipAnchor: {name:'Якорь скольжения',family:'Аномалия',load:19,color:'#d6afff',text:'Рывок оставляет краткое гравитационное поле в точке старта.'},
  afterimage: {name:'Запретная петля',family:'Аномалия',load:27,color:'#ed9aff',text:'При рывке повторяет последний выстрел с его прежней позиции. Заряды повторов не запускают петлю.'},
  phaseLattice: {name:'Фазовая решётка',family:'Кинетика',load:21,color:'#c4afff',text:'Рывок пересекает тонкое укрытие. Совместно с «Пропуском кадра» оставляет в точке старта ложную цель.'},
  tempoBrake: {name:'Тормоз времени',family:'Аномалия',load:17,color:'#b9e8ff',text:'Перезарядка один раз замедляет ближайшие вражеские снаряды.'},
  refraction: {name:'Обратная призма',family:'Электроника',load:23,color:'#c6deff',text:'При получении урона перенаправляет ближайшие снаряды. Восстановление 3 секунды.'},
  gravityShear: {name:'Сдвиг массы',family:'Аномалия',load:18,color:'#d4a9ff',text:'Увеличивает и усиливает гравитационные поля. При перегрузке схлопывание наносит больше урона.'},
  blinkCapacitor: {name:'Фазовый накопитель',family:'Электроника',load:17,color:'#c2caff',text:'Первый выпущенный после рывка снаряд проходит через тонкие укрытия. Лучи и удары заряд не расходуют.'},
  conductor: {name:'Резонансный проводник',family:'Электроника',load:20,color:'#f4c2ff',text:'Попадания в недавно замедленные цели могут запускать цепную молнию. «Мороз» замедляет цель для следующего заряда.'},
  inertiaLoop: {name:'Инерционная петля',family:'Кинетика',load:19,color:'#ccaaff',text:'Убийство замедленной цели восстанавливает 4 брони.'},
  timeLoan: {name:'Заём времени',family:'Стабилизация',load:18,color:'#ead7ff',text:'Каждое пятое прямое попадание замедляет цель. С «Медленными часами» срабатывает на каждом третьем.'},
  limitBurn: {name:'Предельный контур',family:'Перегрузка',load:24,color:'#ffc5ab',text:'В критической перегрузке каждый четвёртый выстрел выпускает слабый заряд с разломом не чаще раза в 0,75 с.'},
  grounding: {name:'Заземление разлома',family:'Стабилизация',load:13,color:'#efd5ac',text:'Разломы и гравитационные участки Нулевого уровня наносят вдвое меньше урона. Безопасный предел нагрузки +10.'},
  repeal: {name:'Отмена импульса',family:'Электроника',load:20,color:'#b7eaff',text:'Импульс ЭМИ перенаправляет ближайшие вражеские снаряды и замедляет поражённых врагов.'},
  blackCore: {name:'Запрещённое ядро',family:'Перегрузка',load:32,color:'#ffa3c5',text:'При критической перегрузке ЭМИ выделяет значительно больше тепла, наносит усиленный урон и создаёт гравитационное поле.'},
  doubleExposure: {name:'Двойная экспозиция',family:'Аномалия',load:20,color:'#dec0ff',text:'Ложная цель, оставленная имплантом «Зеркальный силуэт» или парой фазовых модулей, держится на секунду дольше и замедляет снаряды при появлении.'}
} as const;

export const zeroEnemies = {
  zeroGuard: {name:'Нулевой страж',hp:177,speed:46,range:137,windup:.77,recovery:1.43,damage:24,radius:12,tint:0xe8c5ff},
  fragment: {name:'Фрагмент',hp:78,speed:94,range:127,windup:.54,recovery:1.23,damage:16,radius:8,tint:0xfab5f5},
  singularity: {name:'Сингулярность',hp:149,speed:54,range:179,windup:.84,recovery:1.6,damage:20,radius:10,tint:0xa696ff},
  reflection: {name:'Отражение',hp:119,speed:87,range:143,windup:.65,recovery:1.25,damage:20,radius:9,tint:0xc9f0ff},
  chronograph: {name:'Хронограф',hp:117,speed:53,range:167,windup:.74,recovery:1.66,damage:16,radius:10,tint:0xb8dbff},
  riftmaker: {name:'Разломщик',hp:135,speed:61,range:171,windup:.77,recovery:1.77,damage:22,radius:10,tint:0xff93ad},
  executor: {name:'Исполнитель',hp:106,speed:113,range:125,windup:.61,recovery:1.12,damage:24,radius:9,tint:0xffa284},
  seraph: {name:'Серафим',hp:184,speed:49,range:184,windup:1.05,recovery:1.46,damage:21,radius:13,tint:0xfff0ce},
  zeroSegment: {name:'Сегмент НУЛЯ',hp:112,speed:48,range:227,windup:.69,recovery:1.43,damage:18,radius:11,tint:0xd9b7ff},
  zeroCore: {name:'НУЛЬ',hp:1440,speed:0,range:360,windup:1.07,recovery:1.68,damage:31,radius:28,tint:0xffd8f6}
} as const;
