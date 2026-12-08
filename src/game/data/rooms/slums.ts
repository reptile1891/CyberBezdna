import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const courtyard = [
  {
    id: 'slum-duplex', name: 'Жилой двор · Две лестницы', size: [17,13],
    floor: [[-8,-2,7,5,'wet'],[-1,-6,3,13,'grate'],[2,0,7,3,'wet'],
      [-6,3,4,4,'work'],[5,-2,4,6,'apron'],[-7,-1,15,1,'edge']],
    mass: [[-8,-6,6,4,'slum-tenement'],[3,-6,6,4,'slum-apartments'],[-8,2,2,5,'wall'],
      [4,3,5,4,'slum-tenement'],[-4,3,2,1,'cover']],
    spawn: [[0,-3],[-4,0],[4,-1],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-5,2],[-6,-1],[2,2],[3,4],[-3,5]),
    lights: [[-6,-2,0],[6,-2,1],[5,3,0]], traces: [[-5,0,'station-wet',68,28],[4,2,'station-wet',48,22]], sign: [6,-4]
  },
  {
    id: 'slum-backstreet', name: 'Жилой квартал · Задний переулок', size: [15,11],
    floor: [[-7,-3,15,3,'wet'],[-3,-5,4,11,'apron'],[-7,1,7,3,'work'],
      [2,0,6,4,'wet'],[-1,-2,9,1,'grate']],
    mass: [[-7,-5,5,3,'slum-tenement'],[3,-5,5,2,'slum-apartments'],[-7,3,4,3,'slum-apartments'],
      [4,2,4,4,'slum-tenement'],[-4,1,1,1,'cover']],
    spawn: [[0,-3],[-2,-1],[2,0],[0,2],[-2,3],[-5,1]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
    lights: [[-5,-2,1],[5,-3,0],[4,2,0]], traces: [[3,0,'station-wet',89,34]], sign: [-5,-4]
  }
] satisfies Blueprint[];

export const bazaar = [
  {
    id: 'slum-market-stalls', name: 'Крытый рынок · Два ряда', size: [17,13],
    floor: [[-8,-6,5,13,'work'],[4,-6,5,13,'work'],[-3,-5,7,11,'wet'],[-8,0,17,1,'edge']],
    mass: [[-8,-6,6,3,'slum-stall'],[4,-6,5,3,'slum-stall'],[-8,3,5,3,'slum-stall'],
      [5,3,4,4,'metro-pallet'],[3,-1,2,1,'cover'],[-3,-2,2,1,'slum-stall']],
    spawn: [[0,-3],[-4,-1],[0,0],[0,2],[-2,3],[3,3]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,2]),
    lights: [[-5,-3,0],[6,-3,1],[-5,3,1],[4,3,0]],
    traces: [[0,-3,'station-wet',80,22],[2,3,'station-queue',45]], sign: [-5,-5]
  },
  {
    id: 'slum-market-yard', name: 'Крытый рынок · Разгрузочный двор', size: [15,11],
    floor: [[-7,-5,4,11,'work'],[-2,-4,8,2,'work'],[3,2,5,4,'apron'],[-7,-1,15,3,'wet']],
    mass: [[-7,-5,5,3,'slum-stall'],[3,-5,5,2,'metro-pallet'],
      [-7,3,4,3,'slum-stall'],[4,3,4,3,'slum-stall'],[-5,2,2,1,'cover']],
    spawn: [[0,-3],[-2,-1],[3,-1],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-4,1],[-5,-2],[2,2],[3,3],[-3,2]),
    lights: [[-5,-2,0],[-5,2,1],[4,2,1]], traces: [[0,0,'station-wet',82,32]], sign: [-5,-4]
  }
] satisfies Blueprint[];

export const business = {
  ...bazaar[1], id: 'slum-market-office', name: 'Чёрный рынок · Расчётный двор',
  mass: [[-7,-5,5,4,'metro-counter'],[3,-5,5,3,'slum-stall'],[-7,3,4,3,'metro-pallet'],
    [4,3,4,3,'slum-stall']], traces: [[-5,0,'station-queue',44],[3,1,'station-wet',62,26]]
} satisfies Blueprint;

export const bar = [
  {
    id: 'slum-bar-dry-dock', name: 'Бар «Сухой док» · Зал банды', size: [17,13],
    floor: [[-8,-6,17,4,'work'],[-4,-2,9,6,'wet'],[4,1,5,6,'apron'],[-8,-1,17,1,'edge']],
    mass: [[-8,-6,6,4,'slum-bar-front'],[4,-6,5,3,'station-partition'],[-8,3,4,4,'wall'],
      [-4,0,2,1,'cover'],[4,2,2,1,'cover'],[6,3,3,4,'slum-stall']],
    spawn: [[0,-3],[-4,-2],[3,-1],[0,2],[-2,3],[2,3],[5,0]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[-6,-2,0],[4,-3,1],[5,3,1]], traces: [[-5,0,'station-wet',48,28]], sign: [-5,-5]
  },
  {
    id: 'slum-bar-backroom', name: 'Бар «Сухой док» · Подсобка', size: [15,11],
    floor: [[-7,-2,4,5,'wet'],[3,-5,5,7,'work'],[-3,2,11,4,'apron'],[-7,1,15,1,'edge']],
    mass: [[3,-5,5,3,'slum-bar-front'],[-7,-5,4,2,'metro-pallet'],[-7,3,4,3,'station-partition'],
      [4,3,4,3,'wall'],[-4,-2,1,2,'cover'],[3,1,2,1,'cover']],
    spawn: [[0,-3],[-2,-1],[2,-1],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,4]),
    lights: [[5,-2,0],[-5,1,1],[4,3,0]], sign: [5,-4]
  }
] satisfies Blueprint[];

export const workshop = [
  {
    id: 'slum-workshop-cage', name: 'Мастерская · Запчасти под замком', size: [15,11],
    floor: [[-7,-5,5,11,'work'],[2,-5,6,11,'apron'],[-2,-5,3,11,'grate'],[1,2,7,1,'edge']],
    mass: [[-7,-5,5,3,'iron-arm'],[4,-5,4,3,'slum-stall'],[-7,2,3,4,'metro-pallet'],
      [5,2,3,4,'station-partition'],[3,0,1,2,'cover']],
    spawn: [[0,-3],[-3,-1],[1,-1],[0,2],[-2,3],[3,3]],
    loot: sites([5,-2],[-4,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[-5,-2,0],[5,-2,1],[3,3,1]], traces: [[-2,-2,'station-conduit',47]], sign: [-5,-4]
  },
  {
    id: 'slum-workshop-hangar', name: 'Мастерская · Подъёмник', size: [15,11],
    floor: [[-7,-2,15,4,'work'],[-7,2,7,4,'grate'],[2,2,6,4,'apron'],[-7,-1,15,1,'edge']],
    mass: [[3,-5,5,3,'metro-lift'],[-7,-5,4,2,'station-power'],[-7,3,4,3,'iron-arm'],
      [5,3,3,3,'metro-pallet'],[-4,0,2,1,'cover']],
    spawn: [[0,-3],[-2,-1],[3,-1],[0,2],[-2,3],[3,3]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[4,-2,0],[-5,2,1],[4,3,0]], traces: [[3,0,'station-grate',64]], sign: [5,-4]
  }
] satisfies Blueprint[];

export const surgery = [
  {
    id: 'slum-surgery-street', name: 'Клиника «Шов» · Стеклянный бокс', size: [17,13],
    floor: [[2,-6,7,11,'work'],[-8,-5,6,7,'wet'],[-1,-6,3,13,'grate'],[2,2,7,1,'edge']],
    mass: [[3,-6,6,4,'metro-surgery'],[-8,-6,4,3,'slum-apartments'],
      [-8,3,5,4,'station-power'],[5,3,4,4,'station-partition']],
    spawn: [[0,-3],[-4,-1],[2,0],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,3]),
    lights: [[5,-2,1],[-5,-3,0],[5,3,0]], traces: [[5,0,'station-grate',48]], sign: [6,-5]
  },
  {
    id: 'slum-surgery-ward', name: 'Клиника «Шов» · Подготовительная', size: [15,11],
    floor: [[-7,-5,6,8,'work'],[2,-5,6,11,'apron'],[-1,-5,3,11,'grate'],[-7,1,6,1,'edge']],
    mass: [[-7,-5,5,3,'metro-surgery'],[4,-5,4,2,'station-power'],[-7,3,4,3,'slum-stall'],
      [5,2,3,4,'station-partition']],
    spawn: [[0,-3],[-4,-1],[2,-1],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,3]),
    lights: [[-5,-2,0],[5,-2,1],[4,2,0]], traces: [[-5,0,'station-grate',48]], sign: [-5,-4]
  }
] satisfies Blueprint[];

export const butcher = {
  id: 'slum-butcher', name: 'Операционная Мясника', size: [21,15],
  floor: [[-5,-7,11,15,'work'],[-10,-2,21,5,'wet'],[-10,-4,21,1,'grate'],
    [-7,2,15,2,'edge'],[-10,4,21,1,'grate']],
  mass: [[-10,-7,6,4,'metro-surgery'],[5,-7,6,3,'rot-incubators'],[-10,3,4,5,'station-partition'],
    [7,3,4,5,'slum-bar-front'],[-7,-1,1,2,'cover'],[6,1,1,2,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-3,1],[6,-3,0],[-5,3,0],[6,3,1]],
  traces: [[-5,-3,'station-conduit',56],[5,3,'station-wet',56,22]], sign: [-7,-6]
} satisfies Blueprint;

export const landing = {
  ...workshop[1], id: 'slum-drain-landing', name: 'Затопленный спуск · Сливной двор',
  floor: [[-7,-3,15,7,'wet'],[-7,2,7,4,'grate'],[2,2,6,4,'apron'],[-7,-1,15,1,'edge']],
  mass: [[3,-5,5,3,'slum-apartments'],[-7,-5,3,2,'station-power'],[-7,4,4,2,'wall'],
    [5,3,3,3,'metro-pallet']],
  traces: [[0,0,'station-wet',102,36],[4,2,'station-wet',61,26]], sign: [5,-4]
} satisfies Blueprint;

export const cache = {
  ...workshop[1], id: 'slum-hidden-cache', name: 'Запечатанный тайник · Подпольный склад',
  mass: [[3,-5,5,3,'metro-gate'],[-7,-5,4,3,'metro-pallet'],[-7,3,4,3,'station-partition'],
    [5,3,3,3,'metro-pallet']], lights: [[4,-2,1],[-5,-2,0],[4,3,1]], sign: [5,-4]
} satisfies Blueprint;
