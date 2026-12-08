import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const assembly = [
  {
    id: 'iron-assembly-lines', name: 'Сборочный цех · Двойной конвейер', size: [17,13],
    floor: [[-8,-4,17,3,'work'],[-8,2,17,3,'work'],[-8,-2,17,1,'edge'],[-8,4,17,1,'edge'],
      [-2,-6,5,13,'grate']],
    mass: [[-8,-6,5,3,'iron-arm'],[4,-6,5,3,'iron-arm'],[-8,3,5,4,'iron-press'],
      [5,3,4,4,'station-power'],[-5,1,2,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[2,3],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,3]),
    lights: [[-5,-3,0],[6,-3,1],[-4,3,0],[4,3,1]], traces: [[-5,-2,'station-conduit',50]], sign: [-6,-5]
  },
  {
    id: 'iron-assembly-gantry', name: 'Сборочный цех · Крановый пролёт', size: [17,13],
    floor: [[-8,-5,4,11,'apron'],[4,-5,5,11,'apron'],[-4,-2,9,5,'grate'],[-8,-3,17,1,'edge'],[-8,3,17,1,'edge']],
    mass: [[-8,-6,3,4,'iron-arm'],[5,-6,4,4,'iron-arm'],[3,5,6,2,'iron-press'],
      [-8,2,2,1,'cover'],[-8,5,5,2,'station-power']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[2,3],[4,2]],
    loot: sites([6,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,3]),
    lights: [[-5,-3,0],[5,-2,1],[-5,4,1],[5,4,0]], traces: [[5,1,'station-conduit',61]], sign: [6,-5]
  }
] satisfies Blueprint[];

export const forge = [
  {
    id: 'iron-foundry', name: 'Литейная · Линия разливки', size: [17,13],
    floor: [[-8,-5,17,4,'work'],[-8,-2,17,1,'edge'],[-8,2,17,1,'grate'],[3,2,6,5,'work'],
      [-1,-6,3,13,'grate']],
    mass: [[-8,-6,5,3,'foundry-turbine'],[4,-6,5,3,'iron-press'],[4,4,5,3,'iron-press'],
      [-8,4,4,3,'void'],[-6,2,2,1,'cover']],
    spawn: [[0,-2],[-4,-1],[4,0],[0,2],[-2,3],[-3,1],[4,2]],
    loot: sites([5,-2],[-4,3],[-5,-2],[2,2],[3,4],[-3,3]),
    lights: [[-6,-3,0],[6,-3,0],[-5,3,1],[5,4,0]], traces: [[-5,-2,'station-grate',60]], sign: [-6,-5]
  },
  {
    id: 'iron-reclamation', name: 'Литейная · Камера утилизации', size: [17,13],
    floor: [[-8,-6,5,13,'work'],[4,-6,5,13,'grate'],[-3,-4,7,9,'apron'],[-8,1,17,1,'edge']],
    mass: [[-8,-6,4,3,'iron-press'],[-8,3,5,4,'foundry-turbine'],[4,-6,5,2,'station-power'],
      [6,3,3,4,'void'],[5,-2,2,1,'cover']],
    spawn: [[0,-3],[-5,-1],[3,-1],[0,2],[-2,3],[2,3],[4,2]],
    loot: sites([5,-1],[-4,2],[-6,-2],[2,2],[4,4],[-2,4]),
    lights: [[-6,-3,0],[-6,3,0],[4,3,1]], traces: [[4,0,'station-conduit',64]], sign: [-6,5]
  }
] satisfies Blueprint[];

export const reactor = [
  {
    id: 'iron-reactor-cascade', name: 'Реактор · Боковой каскад охлаждения', size: [17,13],
    floor: [[-8,-5,5,11,'work'],[3,-4,6,9,'apron'],[-3,-6,6,13,'grate'],[-8,2,17,1,'edge']],
    mass: [[-8,-6,5,5,'iron-reactor'],[5,-6,4,4,'foundry-turbine'],[-8,3,4,4,'station-power'],
      [5,3,1,2,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,3],[5,1]],
    loot: sites([5,-2],[-4,2],[-4,-1],[2,2],[4,4],[-3,4]),
    lights: [[-5,-1,0],[5,-2,1],[-4,3,1],[5,4,0]], traces: [[-4,0,'station-conduit',49,24]], sign: [-6,-4]
  },
  {
    id: 'iron-reactor-shunts', name: 'Реактор · Разделённые теплообменники', size: [17,13],
    floor: [[2,-5,7,5,'work'],[-8,2,14,5,'work'],[-8,-2,17,4,'grate'],[-2,-6,5,13,'apron']],
    mass: [[4,-6,5,4,'iron-reactor'],[-8,-6,4,3,'station-power'],[-8,3,5,4,'foundry-turbine'],
      [5,4,4,3,'station-power'],[-6,2,2,1,'cover']],
    spawn: [[0,-3],[-4,-2],[4,-1],[0,2],[-2,3],[2,3],[5,1]],
    loot: sites([5,-2],[-4,2],[-4,-1],[2,2],[4,4],[-2,4]),
    lights: [[6,-2,0],[-6,-3,1],[-4,3,0],[4,3,1]], traces: [[4,0,'station-conduit',65]], sign: [6,-4]
  }
] satisfies Blueprint[];

export const cargo = [
  {
    id: 'iron-cargo-yard', name: 'Погрузка · Козловой склад', size: [17,13],
    floor: [[-8,-2,17,5,'work'],[-8,-2,17,1,'edge'],[-8,2,17,1,'edge'],[-1,-6,3,13,'grate'],
      [-8,3,5,4,'apron'],[4,-6,5,4,'apron']],
    mass: [[-8,-6,5,3,'iron-arm'],[4,-6,5,3,'metro-pallet'],[-8,3,5,4,'metro-pallet'],
      [5,3,4,4,'metro-pallet'],[5,0,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,3],[-5,0]],
    loot: sites([6,-2],[-4,2],[-5,-2],[2,2],[4,4],[-3,3]),
    lights: [[-6,-3,0],[5,-3,1],[-5,3,0],[5,3,1]], traces: [[0,0,'station-grate',69]], sign: [-6,-5]
  },
  {
    id: 'iron-cargo-shelves', name: 'Склад · Стеллажи и весовая', size: [17,13],
    floor: [[-8,-6,6,13,'apron'],[3,-6,6,13,'work'],[-2,-6,5,13,'grate'],[-8,1,17,1,'edge']],
    mass: [[-8,-6,4,4,'metro-pallet'],[6,-6,3,4,'station-power'],[-8,3,3,4,'station-partition'],
      [4,4,5,3,'iron-arm'],[-5,2,2,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[2,3],[4,2]],
    loot: sites([5,-2],[-4,3],[-5,-2],[2,2],[3,4],[-2,4]),
    lights: [[-5,-3,0],[6,-3,1],[4,3,0]], traces: [[4,-2,'station-queue',45]], sign: [-6,-5]
  }
] satisfies Blueprint[];

export const architect = {
  id: 'iron-architect', name: 'Ядро ARCHITECT-01', size: [21,15],
  floor: [[-4,-7,9,15,'work'],[-10,-2,21,5,'grate'],[-8,-5,17,11,'apron'],
    [-10,-2,21,1,'edge'],[-10,2,21,1,'edge'],[-6,4,13,1,'edge'],[-7,-4,15,1,'edge']],
  mass: [[-10,-7,7,2,'iron-arm'],[3,-7,8,2,'iron-reactor'],[-10,6,7,2,'foundry-turbine'],
    [5,5,6,3,'iron-arm'],[-8,2,1,1,'cover'],[8,-3,1,1,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-5,1],[6,-5,0],[-6,5,0],[6,4,1]], traces: [[0,-4,'station-conduit',65]], sign: [6,-6]
} satisfies Blueprint;

export const control = [
  {
    ...reactor[1], id: 'iron-control-tower', name: 'Диспетчерская · Башня управления',
    mass: [[4,-6,5,4,'data-mainframe'],[-8,-6,4,3,'station-power'],[-8,3,5,4,'metro-gate'],
      [5,4,4,3,'station-power'],[-6,2,2,1,'cover']],
    lights: [[-5,-3,1],[6,-2,1],[-4,3,0],[4,3,1]], traces: [[3,0,'station-conduit',68]]
  },
  {
    ...assembly[1], id: 'iron-control-relay', name: 'Диспетчерская · Релейные посты',
    mass: [[-8,-6,3,4,'data-mainframe'],[5,-6,4,4,'station-power'],[3,5,6,2,'station-power'],
      [-8,2,2,1,'cover'],[-8,5,5,2,'metro-gate']],
    lights: [[-5,-3,1],[5,-2,1],[-5,4,1],[5,4,0]]
  }
] satisfies Blueprint[];

export const landing = {
  ...cargo[1], id: 'iron-landing', name: 'Грузовой спуск · Разгрузочная площадка',
  mass: [[-8,-6,4,4,'metro-pallet'],[6,-6,3,4,'station-power'],
    [4,4,5,3,'iron-arm'],[-8,3,4,4,'metro-gate']], sign: [-6,4]
} satisfies Blueprint;

export const reserve = {
  ...cargo[1], id: 'iron-reserve', name: 'Запас реактора · Ремонтные ячейки',
  mass: [[-8,-6,5,4,'foundry-turbine'],[6,-6,3,4,'station-power'],
    [-8,3,4,4,'metro-pallet'],[5,3,4,4,'metro-pallet']],
  lights: [[-5,-2,0],[6,-2,1],[-5,3,0],[5,3,1]]
} satisfies Blueprint;

export const clinic = {
  ...landing, id: 'iron-clinic', name: 'Ремонтный блок · Клиника',
  mass: [[-8,-6,4,4,'station-power'],[4,-6,5,4,'metro-surgery'],
    [5,3,4,4,'station-partition'],[-8,3,4,4,'metro-pallet']], sign: [6,-4]
} satisfies Blueprint;

export const merchant = {
  ...landing, id: 'iron-merchant', name: 'Козловой склад · Торговый пост',
  mass: [[-8,-6,5,5,'metro-counter'],[6,-6,3,4,'metro-pallet'],
    [4,4,5,3,'metro-pallet'],[-8,3,4,4,'iron-arm']], sign: [-6,-4]
} satisfies Blueprint;
