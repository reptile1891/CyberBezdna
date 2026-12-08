import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const server = [
  {
    id: 'data-server-cold-aisles', name: 'Серверная ферма · Холодные ряды', size: [17,13],
    floor: [[-8,-6,5,13,'work'],[3,-4,6,7,'work'],[-3,-6,6,13,'grate'],
      [-8,-2,17,1,'edge'],[3,1,6,1,'edge'],[7,-6,2,13,'grate']],
    mass: [[-8,-6,5,3,'data-racks'],[3,-1,3,2,'data-racks'],[-8,4,5,3,'data-racks'],
      [5,4,4,3,'data-chiller'],[-6,1,2,1,'cover']],
    spawn: [[0,-3],[-3,-1],[3,-1],[0,2],[-2,3],[-3,1],[4,2]],
    loot: sites([6,-3],[-4,2],[-5,-2],[3,2],[4,4],[-3,3]),
    lights: [[-5,-3,0],[4,1,1],[-5,3,1],[5,3,0]], traces: [[4,-3,'station-conduit',58],[6,2,'station-grate',36]], sign: [-6,-5]
  },
  {
    id: 'data-server-islands', name: 'Резервная ферма · Острова стоек', size: [17,13],
    floor: [[-8,-5,17,3,'work'],[-8,3,17,3,'work'],[-8,-2,17,1,'grate'],[-8,2,17,1,'grate'],
      [-2,-6,5,13,'apron']],
    mass: [[-8,-6,5,2,'data-racks'],[5,-6,4,3,'data-racks'],[-8,2,3,5,'data-racks'],
      [4,5,5,2,'data-chiller'],[3,-1,2,1,'cover'],[-5,-1,2,2,'data-racks']],
    spawn: [[0,-3],[-4,-2],[3,-2],[0,2],[-2,3],[-3,1],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-3,0],[5,-3,1],[-5,3,1],[5,4,0]], traces: [[3,-2,'station-conduit',54]], sign: [6,-5]
  }
] satisfies Blueprint[];

export const archive = [
  {
    id: 'data-archive-vaults', name: 'Архив сознаний · Ячейки хранения', size: [17,13],
    floor: [[-8,-6,6,13,'apron'],[3,-6,6,13,'work'],[-2,-6,5,13,'grate'],[-8,1,17,1,'edge']],
    mass: [[-8,-6,5,4,'data-hologram'],[4,-6,5,3,'data-racks'],[-8,4,4,3,'data-racks'],
      [6,3,3,4,'data-mainframe'],[-5,1,2,1,'cover']],
    spawn: [[0,-3],[-3,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-2,0],[6,-3,1],[-5,3,1],[5,3,0]], traces: [[4,1,'data-dock',53,28]], sign: [-6,-4]
  },
  {
    id: 'data-archive-projections', name: 'Архив сознаний · Галерея проекций', size: [17,13],
    floor: [[-8,-6,17,4,'apron'],[-8,-2,17,1,'edge'],[3,2,6,5,'work'],
      [-8,2,7,5,'grate'],[-2,-6,5,13,'work']],
    mass: [[-8,-6,5,3,'data-racks'],[4,-6,5,4,'data-hologram'],[-8,3,4,4,'void'],
      [4,5,5,2,'data-hologram'],[-5,2,1,1,'cover']],
    spawn: [[0,-3],[-3,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-6,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-3,1],[5,-2,0],[4,4,0]], traces: [[0,0,'data-dock',65,40]], sign: [6,-4]
  }
] satisfies Blueprint[];

export const cooling = [
  {
    id: 'data-coolant-cascade', name: 'Охлаждение · Каскад теплообменников', size: [17,13],
    floor: [[-8,-5,6,11,'work'],[3,-4,6,9,'apron'],[-3,-6,6,13,'grate'],[-8,2,17,1,'edge']],
    mass: [[-8,-6,4,4,'data-chiller'],[4,-6,5,3,'data-chiller'],
      [-8,3,4,4,'station-power'],[5,3,4,4,'data-chiller'],[3,0,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-2],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-2,0],[5,-3,0],[5,3,1]], traces: [[-4,-1,'station-conduit',55,36]], sign: [-6,-4]
  },
  {
    id: 'data-coolant-return', name: 'Охлаждение · Обратная магистраль', size: [17,13],
    floor: [[-8,2,17,5,'work'],[-8,-5,17,4,'apron'],[-3,-6,7,13,'grate'],
      [-8,-2,17,1,'edge'],[-8,2,17,1,'edge']],
    mass: [[-8,-6,4,3,'data-mainframe'],[5,-6,4,3,'station-power'],[-8,3,5,4,'data-chiller'],
      [5,4,4,3,'data-chiller'],[-6,2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-2,4]),
    lights: [[-5,-3,1],[5,-3,0],[-5,3,0],[4,4,0]], traces: [[4,2,'station-conduit',73,27]], sign: [-6,5]
  }
] satisfies Blueprint[];

export const intercept = [
  {
    id: 'data-intercept-gates', name: 'Центр перехвата · Двойной фильтр', size: [17,13],
    floor: [[-8,-6,5,13,'apron'],[4,-6,5,13,'apron'],[-3,-6,7,13,'work'],
      [-8,-3,17,1,'edge'],[-8,3,17,1,'edge']],
    mass: [[-8,-6,4,4,'metro-gate'],[4,-6,5,3,'data-mainframe'],[-8,3,4,4,'data-racks'],
      [5,4,4,3,'metro-gate'],[6,1,1,1,'cover'],[-3,2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-2,1],[5,-3,0],[-5,3,0],[5,3,1]], traces: [[4,-1,'data-dock',65,31]], sign: [6,-5]
  },
  {
    id: 'data-intercept-stations', name: 'Центр связи · Посты контроля', size: [17,13],
    floor: [[-8,-5,17,4,'work'],[-8,-1,17,1,'edge'],[-3,-6,7,13,'grate'],[3,2,6,5,'apron']],
    mass: [[-8,-6,5,3,'data-mainframe'],[5,-6,4,3,'data-hologram'],[-8,4,4,3,'data-racks'],
      [5,4,4,3,'data-mainframe'],[-5,-1,1,2,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-3,1],[5,-3,0],[4,3,0]], traces: [[-4,2,'station-conduit',60]], sign: [-6,-5]
  }
] satisfies Blueprint[];

export const choir = {
  id: 'data-choir', name: 'Платформа ХОРА', size: [21,15],
  floor: [[-7,-6,15,12,'work'],[-10,-2,21,5,'grate'],[-10,-4,21,1,'edge'],
    [-10,4,21,1,'edge'],[-2,-7,5,15,'apron']],
  mass: [[-10,-7,7,3,'data-mainframe'],[3,-7,8,2,'data-hologram'],
    [-10,5,6,3,'data-chiller'],[5,5,6,3,'data-racks'],[-8,2,1,1,'cover'],[8,-3,1,1,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-4,0],[6,-4,1],[-5,4,1],[6,4,0]],
  traces: [[-6,4,'station-conduit',74],[6,-4,'station-conduit',74]], sign: [-7,-6]
} satisfies Blueprint;

export const port = {
  ...intercept[1], id: 'data-transit', name: 'Порт нижнего спуска · Коммутация',
  mass: [[-8,-6,5,4,'metro-gate'],[5,-6,4,3,'data-mainframe'],
    [-8,4,4,3,'data-racks'],[5,4,4,3,'station-power']]
} satisfies Blueprint;

export const crypt = {
  ...archive[0], id: 'data-crypt', name: 'Цифровой склеп · Изолированные личности',
  mass: [[-8,-6,5,4,'data-hologram'],[4,-6,5,3,'data-racks'],[-8,4,4,3,'data-racks'],
    [6,3,3,4,'data-hologram']]
} satisfies Blueprint;

export const clinic = {
  ...port, id: 'data-clinic', name: 'Клиника · Восстановление оболочек',
  mass: [[-8,-6,5,4,'data-mainframe'],[4,-6,5,4,'metro-surgery'],
    [-8,4,4,3,'data-racks'],[5,4,4,3,'station-partition']], sign: [6,-5]
} satisfies Blueprint;

export const merchant = {
  ...port, id: 'data-merchant', name: 'Торговый пост · Архив оборудования',
  mass: [[-8,-6,5,5,'metro-counter'],[5,-6,4,3,'data-racks'],
    [-8,4,4,3,'metro-pallet'],[5,4,4,3,'metro-pallet']]
} satisfies Blueprint;
