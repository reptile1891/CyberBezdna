export const weapons = {
  shard: { name: 'Осколок', type: 'Пистолет', description: 'Точный полуавтомат. Уверенный старт на любой дистанции.', damage: 24, magazine: 10, reload: 0.9, interval: 0.25, pellets: 1, spread: 0.025, speed: 570, range: 290, pierce: 0, bounce: 0, tint: 0x7ef6ff },
  grave: { name: 'Могильщик', type: 'Дробовик', description: 'Семь дробин веером. Сближайся для полного урона.', damage: 12, magazine: 5, reload: 1.12, interval: 0.58, pellets: 7, spread: 0.61, speed: 435, range: 148, pierce: 0, bounce: 0, tint: 0xffb629 },
  nerve: { name: 'Нерв', type: 'Пистолет-пулемёт', description: 'Быстрые очереди и растущий разброс при непрерывной стрельбе.', damage: 12, magazine: 24, reload: 1.05, interval: 0.105, pellets: 1, spread: 0.15, speed: 600, range: 240, pierce: 0, bounce: 0, tint: 0x46ff91 },
  prism: { name: 'Призма', type: 'Лазер', description: 'Отражается от стен. Поражает врагов за углом.', damage: 30, magazine: 8, reload: 1.16, interval: 0.31, pellets: 1, spread: 0, speed: 910, range: 620, pierce: 0, bounce: 2, tint: 0xff36a4 },
  pulse: { name: 'Импульс', type: 'Винтовка', description: 'Пробивает строй противников одним выстрелом.', damage: 37, magazine: 6, reload: 1.12, interval: 0.44, pellets: 1, spread: 0, speed: 720, range: 420, pierce: 3, bounce: 0, tint: 0xb996ff },
  parasite: { name: 'Паразит', type: 'Заражающий карабин', description: 'Наносит урон с задержкой. При гибели заражённой цели заражение передаётся соседям.', damage: 15, magazine: 10, reload: 1.1, interval: 0.33, pellets: 1, spread: 0.035, speed: 510, range: 310, pierce: 0, bounce: 0, tint: 0x46ff91, payload: 'infection' },
  collapse: { name: 'Коллапс', type: 'Гравитационная пушка', description: 'В месте удара стягивает врагов и наносит урон при схлопывании.', damage: 22, magazine: 3, reload: 1.5, interval: 0.88, pellets: 1, spread: 0, speed: 244, range: 235, pierce: 0, bounce: 0, tint: 0xb495ff, payload: 'gravity' },
  thermite: { name: 'Термит', type: 'Плазменный карабин', description: 'Снаряд оставляет на месте удара горячую зону. Враги внутри получают урон, пока плазма не рассеется.', damage: 14, magazine: 6, reload: 1.35, interval: 0.43, pellets: 1, spread: 0.028, speed: 450, range: 255, pierce: 0, bounce: 0, tint: 0xff934b, payload: 'plasma' }
} as const;
export type WeaponId = keyof typeof weapons;
export const classicWeapons = ['shard', 'grave', 'nerve', 'prism', 'pulse'] as const satisfies readonly WeaponId[];
export type WeaponPayload = Extract<typeof weapons[WeaponId], { payload: string }>['payload'];

export const starterCosts = { prism: 4, pulse: 6, parasite: 5, collapse: 7, thermite: 6 } as const;
export type UnlockableStarter = keyof typeof starterCosts;
export type Starter = 'standard' | UnlockableStarter;

export function isUnlockableStarter(value: unknown): value is UnlockableStarter {
  return typeof value === 'string' && Object.hasOwn(starterCosts, value);
}

export const supplies = {
  heal: { title: 'Медицинская помощь', description: 'Восстанавливает до 38 HP.', cost: 26, amount: 38 },
  jam: { title: 'Сброс тревоги', description: 'Снижает угрозу на 40 пунктов.', cost: 16, amount: 40 }
} as const;
export type SupplyService = keyof typeof supplies;

export const implants = {
  arc: { name: 'Дуга', family: 'Электроника', load: 14, color: '#00e5ff', text: 'Прямое попадание бьёт молнией по другой цели поблизости.' },
  echo: { name: 'Дуплекс', family: 'Кинетика', load: 12, color: '#ffb629', text: 'Каждый третий выстрел выпускает дополнительный снаряд.' },
  mirror: { name: 'Зеркало', family: 'Аномалия', load: 10, color: '#bf9cff', text: 'Все снаряды получают один дополнительный рикошет.' },
  needle: { name: 'Игла', family: 'Кинетика', load: 10, color: '#ffb629', text: 'Все снаряды пробивают ещё одну цель.' },
  rupture: { name: 'Разрыв', family: 'Нанотехнологии', load: 15, color: '#ff6ab4', text: 'Уничтоженные противники взрываются. Вторичные взрывы исключены.' },
  harvest: { name: 'Сборщик', family: 'Бионика', load: 16, color: '#46ff91', text: 'Каждое убийство восстанавливает 4 HP.' },
  loader: { name: 'Быстрый цикл', family: 'Электроника', load: 8, color: '#00e5ff', text: 'Перезарядка занимает на 30% меньше времени.' },
  surge: { name: 'Наддув', family: 'Бионика', load: 9, color: '#46ff91', text: 'Скорость движения увеличивается на 17%.' },
  ram: { name: 'Таран', family: 'Кинетика', load: 12, color: '#ffb629', text: 'Рывок наносит 36 урона тем, кого ты задеваешь.' },
  overdrive: { name: 'Сверхток', family: 'Электроника', load: 15, color: '#00e5ff', text: 'ЭМИ наносит 64 урона, покрывает большую площадь и быстрее заряжается.' },
  chamber: { name: 'Расширитель', family: 'Нанотехнологии', load: 8, color: '#ff6ab4', text: 'Магазины обоих стволов вмещают на 35% больше патронов.' },
  frost: { name: 'Криовпрыск', family: 'Аномалия', load: 11, color: '#bf9cff', text: 'Прямое попадание замедляет врага на 1,7 секунды.' },
  reactor: { name: 'Чёрный реактор', family: 'Эксперимент', load: 24, color: '#ff78ad', text: 'ЭМИ наносит 96 урона, покрывает большую площадь и заряжается за 4 секунды.' },
  cascade: { name: 'Стеклянный каскад', family: 'Эксперимент', load: 22, color: '#ff78ad', text: 'Прямой урон оружия увеличивается на 40%.' },
  phase: { name: 'Фазовый привод', family: 'Эксперимент', load: 20, color: '#ff78ad', text: 'Рывок восстанавливается за 0,7 секунды.' }
} as const;
export type ImplantId = keyof typeof implants;
export const clinicCosts = { reactor: 26, cascade: 24, phase: 22 } as const satisfies Partial<Record<ImplantId, number>>;
export type ClinicImplantId = keyof typeof clinicCosts;
export const implantIds = (Object.keys(implants) as ImplantId[]).filter(id => !Object.hasOwn(clinicCosts, id));

export const consumables = {
  medkit: { name: 'Аптечка', description: 'Восстанавливает до 35 HP при использовании.', amount: 35, price: 32, key: 'Z' },
  jammer: { name: 'Глушилка', description: 'Снижает угрозу на 25 пунктов при использовании.', amount: 25, price: 21, key: 'X' }
} as const;
export type ConsumableId = keyof typeof consumables;
export type Pouch = Record<ConsumableId, number>;

export const enemies = {
  cyborg: { name: 'Киборг', hp: 51, speed: 68, range: 26, windup: 0.34, recovery: 0.68, damage: 15, radius: 8, tint: 0xff634f },
  gunner: { name: 'Стрелок', hp: 46, speed: 52, range: 128, windup: 0.38, recovery: 0.94, damage: 12, radius: 8, tint: 0xffb629 },
  sniper: { name: 'Снайпер', hp: 51, speed: 48, range: 238, windup: 0.95, recovery: 1.62, damage: 26, radius: 8, tint: 0xff238c },
  drone: { name: 'Разведдрон', hp: 29, speed: 105, range: 83, windup: 0.34, recovery: 0.64, damage: 12, radius: 7, tint: 0x00e5ff },
  guard: { name: 'Щитоносец', hp: 95, speed: 44, range: 105, windup: 0.53, recovery: 1.18, damage: 12, radius: 9, tint: 0x9655ff },
  brute: { name: 'Тяжёлый робот', hp: 135, speed: 38, range: 129, windup: 0.72, recovery: 1.40, damage: 16, radius: 10, tint: 0xffb629 },
  warden: { name: 'WARDEN-09', hp: 780, speed: 41, range: 174, windup: 0.75, recovery: 1.35, damage: 17, radius: 15, tint: 0xff238c }
} as const;
export type EnemyId = keyof typeof enemies;
