export const rotWeapons = {
  symbiont: {name:'Симбионт',type:'Живой карабин',description:'Каждый имплант бионики питает оружие. С тремя имплантами выстрелы заражают цель.',damage:27,magazine:13,reload:1.04,interval:.30,pellets:1,spread:.039,speed:554,range:315,pierce:0,bounce:0,tint:0xacff83},
  spore: {name:'Спора',type:'Метатель колоний',description:'Живая метка переходит на соседних врагов и замедляет новое поколение.',damage:21,magazine:10,reload:1.13,interval:.34,pellets:1,spread:.04,speed:453,range:310,pierce:0,bounce:0,tint:0xbbff73,payload:'spore'},
  acid: {name:'Кислота',type:'Разъедающий распылитель',description:'Капля оставляет временную лужу и постепенно разъедает врагов в ней.',damage:22,magazine:7,reload:1.19,interval:.46,pellets:1,spread:.05,speed:360,range:228,pierce:0,bounce:0,tint:0x9dfa38,payload:'acid'},
  neuro: {name:'Нейротоксин',type:'Игломёт',description:'Цели на 2,8 с замедляются и наносят на четверть меньше урона.',damage:26,magazine:11,reload:1.05,interval:.35,pellets:1,spread:.013,speed:622,range:350,pierce:1,bounce:0,tint:0x76fcdd,payload:'neuro'},
  bone: {name:'Костолом',type:'Биомеханический молот',description:'Тяжёлый удар по дуге. Отбрасывает цели и ненадолго ослабляет их.',damage:92,magazine:4,reload:1.17,interval:.57,pellets:1,spread:0,speed:450,range:60,pierce:2,bounce:0,tint:0xff9fce},
  hydra: {name:'Гидра',type:'Разветвитель',description:'Попадание, стена или конец полёта расщепляет заряд на два боковых осколка.',damage:33,magazine:9,reload:1.20,interval:.38,pellets:1,spread:.02,speed:580,range:245,pierce:0,bounce:0,tint:0xa4a3ff,payload:'hydra'}
} as const;

export const rotImplants = {
  regenVein: {name:'Зелёный шов',family:'Бионика',load:17,color:'#80ff9f',text:'Возвращает примерно треть недавно потерянных HP, максимум 8 за передышку. Восстановление начинается через 5 с, пока здоровье ниже 60%.'},
  bloodMesh: {name:'Кровяное сито',family:'Бионика',load:15,color:'#80ff9f',text:'Гибель заражённой цели даёт до 4 HP. Вместе с другими убийствами до 8 HP за 1,5 с.'},
  mycoArmor: {name:'Мицелиевая броня',family:'Бионика',load:17,color:'#9cf0af',text:'Убийство кислотой или заражением даёт 5 брони.'},
  scarTissue: {name:'Быстрый рубец',family:'Бионика',load:14,color:'#ff9db7',text:'После получения урона от 16 единиц нарастает 5 брони. Перерыв между срабатываниями 4 с.'},
  symbioticChamber: {name:'Вторая утроба',family:'Бионика',load:19,color:'#b7f99a',text:'«Симбионт» выпускает дополнительную иглу каждым третьим выстрелом.'},
  toxicReservoir: {name:'Едкий мешок',family:'Бионика',load:17,color:'#acf66e',text:'Первая прямая жертва разъедающей лужи заражает одного соседа.'},
  greenCircuit: {name:'Зелёный контур',family:'Перегрузка',load:22,color:'#b0ff7d',text:'При перегрузке каждый четвёртый выстрел живым оружием оставляет кислоту в точке попадания.'},
  rootStep: {name:'Корневой след',family:'Бионика',load:16,color:'#76e6b0',text:'В начале рывка остаётся разъедающая лужа.'},
  feeder: {name:'Кормление',family:'Бионика',load:14,color:'#b6f4a5',text:'Прямое попадание живым оружием лечит на 2 HP раз в 1,4 с. Вместе с «Кровосбором» — до 3 HP.'},
  broodSkin: {name:'Кожа выводка',family:'Бионика',load:20,color:'#8ff3c3',text:'Гибель заражённой цели вызывает симбионта на два выстрела. Он делит места с дронами.'},
  sporeNet: {name:'Сеть спор',family:'Бионика',load:18,color:'#d4f78a',text:'Заражение достигает более дальних врагов и переходит ещё на одну цель.'},
  softShell: {name:'Мягкая оболочка',family:'Бионика',load:11,color:'#95f2cf',text:'Урон луж, спор и наростов снижается вдвое. Оболочка частично поглощает попадания вражеских биоснарядов.'},
  boneLatch: {name:'Костяной фиксатор',family:'Бионика',load:18,color:'#fdbbd2',text:'Убийство «Костоломом» восстанавливает 6 брони и часть заряда рывка.'},
  adrenalSac: {name:'Резервный пульс',family:'Перегрузка',load:23,color:'#fa9eaa',text:'При перегрузке ЭМИ оставляет кислоту под ногами. Если накрыл врага, восстанавливает до 11 HP.'},
  shedMembrane: {name:'Смена покрова',family:'Бионика',load:13,color:'#7affdc',text:'Перезарядка при нагреве от 24 единиц сбрасывает 20 тепла и оставляет лужу под дайвером.'}
} as const;

export const rotEnemies = {
  infectedDiver: {name:'Заражённый дайвер',hp:87,speed:100,range:47,windup:.40,recovery:.77,damage:16,radius:9,tint:0x99ec8d},
  sporebearer: {name:'Спороносец',hp:89,speed:53,range:143,windup:.77,recovery:1.62,damage:13,radius:10,tint:0xaff55c},
  stalker: {name:'Биомеханический хищник',hp:94,speed:109,range:99,windup:.55,recovery:.97,damage:20,radius:9,tint:0xd19bf6},
  takeover: {name:'Паразит',hp:63,speed:94,range:108,windup:.72,recovery:1.31,damage:12,radius:7,tint:0xe7a6cd},
  spitter: {name:'Плевун',hp:78,speed:44,range:181,windup:.69,recovery:1.4,damage:14,radius:10,tint:0xb8ff62},
  incubator: {name:'Инкубатор',hp:106,speed:30,range:162,windup:.88,recovery:2.08,damage:12,radius:12,tint:0xbc8df3},
  regenerator: {name:'Регенератор',hp:123,speed:65,range:54,windup:.66,recovery:1.26,damage:18,radius:11,tint:0x90f0a3},
  chimera: {name:'Химера',hp:168,speed:44,range:173,windup:.91,recovery:1.59,damage:19,radius:13,tint:0xd493e6},
  rotMite: {name:'Личинка',hp:29,speed:116,range:30,windup:.32,recovery:.81,damage:10,radius:6,tint:0xb3ef80},
  rotTurret: {name:'Живая турель',hp:43,speed:0,range:147,windup:.68,recovery:1.36,damage:12,radius:8,tint:0xd59af0},
  matriarch: {name:'МАТЕРЬ',hp:1160,speed:0,range:330,windup:.91,recovery:1.60,damage:25,radius:26,tint:0xb3ff84}
} as const;

export const livingArms = (id: string) => Object.hasOwn(rotWeapons, id);
