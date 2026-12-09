export const slumWeapons = {
  mono: { name: 'Мононить', type: 'Монохлыст', description: 'Широкий энергетический взмах вблизи. Задевает несколько целей.',
    damage: 51, magazine: 5, reload: 0.84, interval: 0.31, pellets: 1, spread: 0, speed: 500, range: 68, pierce: 2, bounce: 0, tint: 0xff63c4 },
  hornet: { name: 'Шершень', type: 'Умный ПП', description: 'Дротики довернут к ближайшей цели впереди после выстрела.',
    damage: 15, magazine: 21, reload: 1.15, interval: 0.13, pellets: 1, spread: .085, speed: 535, range: 340, pierce: 0, bounce: 0, tint: 0xffcf6e, flight: 'homing' },
  rift: { name: 'Разлом', type: 'Тяжёлая винтовка', description: 'Энергетический заряд пробивает цель, затем схлопывается и притягивает соседних врагов.',
    damage: 54, magazine: 4, reload: 1.45, interval: 0.68, pellets: 1, spread: 0.016, speed: 720, range: 340, pierce: 1, bounce: 0, tint: 0xe7a1ff, payload: 'gravity' },
  corrosion: { name: 'Коррозия', type: 'Разъедающий распылитель', description: 'Попадания накладывают стойкую кислоту. Прямые попадания складывают до трёх слоёв.',
    damage: 14, magazine: 11, reload: 1.07, interval: 0.23, pellets: 1, spread: 0.06, speed: 478, range: 245, pierce: 0, bounce: 0, tint: 0xb9ff61, payload: 'corrosion' },
  boomer: { name: 'Бумеранг', type: 'Дискомёт', description: 'Диск режет врагов на пути к цели и повторно при возвращении к дайверу.',
    damage: 29, magazine: 6, reload: 1.12, interval: 0.37, pellets: 1, spread: 0.018, speed: 378, range: 347, pierce: 2, bounce: 1, tint: 0x70e2ff, flight: 'return' },
} as const;

export const slumImplants = {
  wire: { name: 'Нанолезвие', family: 'Нанотехнологии', load: 16, color: '#fc79ba', text: 'Взмах мононити заражает нанитами всех задетых врагов.' },
  bloodRush: { name: 'Второе колено', family: 'Кинетика', load: 15, color: '#ffcb7a', text: 'Убийство рывком или мононитью возвращает 0,48 с восстановления рывка.' },
  furnace: { name: 'Печь под рёбрами', family: 'Перегрузка', load: 24, color: '#ff8b79', text: 'При перегрузке ЭМИ обжигает выживших кислотой. Нагрев за активацию +10.' },
  arcBoots: { name: 'Шаг по дуге', family: 'Электроника', load: 19, color: '#63e8ff', text: 'Рывок наносит урон и пускает дугу между задетой и соседней целью.' },
  sterile: { name: 'Едкий катализатор', family: 'Нанотехнологии', load: 12, color: '#c4fb76', text: 'При гибели разъеденной цели кислота перескакивает на ближайшего врага.' },
  hive: { name: 'Мёртвый улей', family: 'Дроны', load: 19, color: '#75f9e3', text: 'Гибель заражённой цели вызывает дрон на два выстрела, если есть свободное место.' },
  coilShot: { name: 'Наногнездо', family: 'Дроны', load: 14, color: '#78f6df', text: 'Снаряды дронов поддержки заражают нанитами.' },
  coolant: { name: 'Слив заряда', family: 'Электроника', load: 12, color: '#85e9ff', text: 'Дуги цепной молнии отводят 3 ед. нагрева за попадание.' },
  orbitStep: { name: 'Шпора массы', family: 'Аномалия', load: 21, color: '#c7a8ff', text: 'Рывок оставляет за дайвером гравитационное поле.' },
  ionFangs: { name: 'Ионные клыки', family: 'Электроника', load: 17, color: '#77e7ff', text: 'Попадание мононитью или «Костоломом» проводит молнию ещё на две цели.' },
  glitch: { name: 'Чёрный таймер', family: 'Перегрузка', load: 17, color: '#ff89c5', text: 'При перегрузке ЭМИ замедляет выживших врагов на три секунды.' },
  emergencyNano: { name: 'Аварийный рой', family: 'Нанотехнологии', load: 18, color: '#f794c3', text: 'Получив урон, дайвер заражает ближайших врагов нанитами.' }
} as const;

export const slumEnemies = {
  samurai: { name: 'Уличный киберсамурай', hp: 77, speed: 88, range: 80, windup: .49, recovery: .92, damage: 17, radius: 8, tint: 0xff57aa },
  bandit: { name: 'Бандит с дробовиком', hp: 72, speed: 58, range: 113, windup: .47, recovery: 1.13, damage: 8, radius: 9, tint: 0xffb565 },
  runner: { name: 'Боевой нетраннер', hp: 69, speed: 60, range: 180, windup: .90, recovery: 1.36, damage: 17, radius: 8, tint: 0xbc83ff },
  smuggler: { name: 'Контрабандист', hp: 84, speed: 57, range: 145, windup: .7, recovery: 1.3, damage: 11, radius: 8, tint: 0x73f0cf },
  psycho: { name: 'Киберпсихопат', hp: 101, speed: 109, range: 35, windup: .34, recovery: .67, damage: 19, radius: 9, tint: 0xff657e },
  merc: { name: 'Тяжёлый наёмник', hp: 152, speed: 40, range: 144, windup: .78, recovery: 1.52, damage: 20, radius: 11, tint: 0xffcd6e },
  turret: { name: 'Станковая турель', hp: 41, speed: 0, range: 154, windup: .5, recovery: 1.07, damage: 12, radius: 7, tint: 0x8ddbef },
  butcher: { name: 'МЯСНИК', hp: 830, speed: 54, range: 160, windup: .86, recovery: 1.52, damage: 23, radius: 18, tint: 0xff6598 }
} as const;

export const gangs = { samurai: 'thorns', bandit: 'frame', runner: 'thorns', smuggler: 'frame',
  psycho: 'thorns', merc: 'frame', turret: 'frame' } as const;
export type Gang = typeof gangs[keyof typeof gangs];
