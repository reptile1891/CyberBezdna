import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const concourse = [
  {
    id: 'metro-concourse', name: 'Переход между платформами', size: [15, 11],
    floor: [[-7,-3,15,1,'track'],[-7,-2,15,1,'edge'],[-5,-1,11,4,'work'],[-1,-5,3,4,'grate']],
    mass: [[-7,-5,4,2,'station-ticket'],[4,-5,4,1,'station-gates'],[-7,3,3,3,'void'],
      [4,2,1,2,'cover'],[5,4,3,2,'station-bench']],
    spawn: [[0,-3],[-4,-1],[4,0],[0,2],[-2,3],[2,3]],
    loot: sites([5,-2],[-4,2],[-5,0],[2,2],[5,1],[-3,4]),
    lights: [[-4,-3,0],[5,-3,1],[2,4,0]], sign: [-5,-4]
  },
  {
    id: 'metro-concourse-transfer', name: 'Межпутный вестибюль', size: [15, 11],
    floor: [[-7,3,15,1,'track'],[-7,2,15,1,'edge'],[-5,-5,10,3,'work'],[-7,-1,5,3,'grate'],
      [-1,2,3,4,'work']],
    mass: [[-7,-5,2,2,'void'],[3,-5,5,2,'station-gates'],[-5,-2,2,1,'cover'],
      [5,2,2,2,'station-ticket'],[-7,4,4,2,'station-bench']],
    spawn: [[0,-3],[-2,-1],[2,0],[0,2],[-4,1],[4,2]],
    loot: sites([3,-2],[-3,2],[-5,0],[2,2],[4,1],[-2,4]),
    lights: [[4,-3,0],[-5,1,1],[3,4,0]], sign: [4,-4]
  }
] satisfies Blueprint[];

export const depot = [
  {
    id: 'metro-depot-pit', name: 'Депо · Смотровая канава', size: [15, 11],
    floor: [[-7,-4,15,1,'track'],[-7,-3,15,1,'edge'],[-7,-1,6,3,'work'],[-5,3,11,2,'grate'],[-1,-5,3,4,'work']],
    mass: [[-7,-5,6,2,'depot-carriage'],[4,-5,4,2,'metro-lift'],[-7,3,3,3,'wall'],
      [4,3,4,3,'station-power'],[-5,0,2,1,'cover']],
    spawn: [[0,-3],[3,-2],[0,-1],[0,2],[-2,3],[2,3],[5,0]],
    loot: sites([5,-2],[-4,2],[-5,-2],[2,2],[3,4],[-3,3]),
    lights: [[-4,-3,0],[5,-3,1],[3,4,1]], traces: [[-4,2,'station-conduit',47]], sign: [5,-4]
  },
  {
    id: 'metro-depot-sidings', name: 'Депо · Отстойник', size: [15, 11],
    floor: [[-7,4,15,1,'track'],[-7,3,15,1,'edge'],[-7,-4,6,3,'work'],[2,-2,6,4,'grate'],
      [-1,2,3,4,'work']],
    mass: [[2,4,6,2,'depot-carriage'],[-7,4,4,2,'metro-lift'],[-7,-5,4,2,'station-power'],
      [4,-5,4,2,'wall'],[4,-1,1,2,'cover']],
    spawn: [[0,-3],[-3,-1],[2,-1],[0,2],[-3,2],[2,2]],
    loot: sites([3,-2],[-4,2],[-5,0],[2,2],[5,2],[-2,3]),
    lights: [[-4,-2,1],[-3,3,0],[4,3,0]], traces: [[3,0,'station-conduit',43]], sign: [-5,-4]
  }
] satisfies Blueprint[];

export const train = {
  ...depot[0], id: 'metro-depot-arrival', name: 'Депо · Приёмный путь',
  mass: [[-7,-5,4,1,'station-barrier'],[4,-5,4,1,'metro-lift'],[-7,3,3,3,'wall'],
    [4,3,4,3,'station-power'],[-5,0,2,1,'cover']],
  sign: [5,4]
} satisfies Blueprint;

export const substation = [
  {
    id: 'metro-substation-bays', name: 'Подстанция · Силовые ячейки', size: [15, 11],
    floor: [[-7,-5,5,8,'work'],[3,-5,5,8,'work'],[-7,-2,15,1,'grate'],[-7,2,15,1,'grate'],[-1,-5,3,11,'apron']],
    mass: [[-7,-5,4,3,'metro-transformer'],[4,-5,4,3,'station-power'],
      [-7,3,4,3,'station-power'],[5,2,3,3,'metro-transformer'],[-4,2,1,1,'cover']],
    spawn: [[0,-3],[-2,-2],[2,0],[0,2],[-2,3],[2,3],[5,0]],
    loot: sites([5,-1],[-3,2],[-5,-1],[2,2],[3,3],[-3,4]),
    lights: [[-5,-2,0],[5,-2,1],[-4,3,1],[4,3,0]],
    traces: [[-5,-2,'station-conduit',55],[5,1,'station-grate',42]], sign: [-6,-4]
  },
  {
    id: 'metro-substation-bus', name: 'Подстанция · Кабельный коллектор', size: [15, 11],
    floor: [[-7,-4,15,3,'work'],[-7,-2,15,1,'grate'],[-7,2,15,1,'grate'],[2,2,6,4,'work']],
    mass: [[-7,-5,3,4,'station-power'],[4,-5,4,3,'metro-transformer'],
      [3,3,5,3,'metro-transformer'],[-7,4,3,2,'void'],[-4,2,2,1,'cover']],
    spawn: [[0,-3],[-2,-2],[2,0],[0,2],[-2,3],[4,0]],
    loot: sites([5,-2],[-4,3],[-5,0],[2,2],[5,2],[-2,4]),
    lights: [[-4,-2,1],[4,-3,0],[4,2,1]], traces: [[0,-2,'station-conduit',60]], sign: [5,-4]
  }
] satisfies Blueprint[];

export const clinic = {
  id: 'metro-clinic', name: 'Нелегальная клиника · Операционный отсек', size: [15,11],
  floor: [[2,-4,6,7,'work'],[-7,-5,5,4,'apron'],[-7,2,15,1,'edge'],[-1,-5,3,11,'grate']],
  mass: [[3,-5,5,4,'metro-surgery'],[4,2,4,1,'station-partition'],[-7,-5,4,3,'station-power'],
    [-7,3,4,3,'station-bench']],
  spawn: [[0,-2],[0,2],[-4,0],[4,0]], loot: sites([2,-2],[-2,2],[-2,-2],[2,2],[3,3],[-3,2]),
  lights: [[5,-1,0],[5,3,1],[-5,-2,0]], traces: [[5,0,'station-grate',48]], sign: [5,-4]
} satisfies Blueprint;

export const trade = {
  id: 'metro-trade', name: 'Торговый пост · Закрытый склад', size: [15,11],
  floor: [[-7,-4,6,8,'work'],[-7,1,7,1,'edge'],[3,-5,5,5,'apron'],[2,2,6,4,'grate']],
  mass: [[-7,-5,5,4,'metro-counter'],[-7,2,4,3,'metro-pallet'],[4,-5,4,3,'metro-gate'],
    [5,3,3,3,'station-power']],
  spawn: [[0,-2],[0,2],[-4,0],[4,0]], loot: sites([2,-2],[-2,2],[-2,-2],[2,2],[3,3],[-3,2]),
  lights: [[-4,-1,0],[-4,2,1],[5,2,0]], traces: [[-5,0,'station-queue',45]], sign: [-5,-4]
} satisfies Blueprint;

export const archive = {
  ...trade, id: 'metro-archive', name: 'Архив Смотрителя · Закрытые стеллажи',
  mass: [[-7,-5,5,3,'metro-pallet'],[4,-5,4,4,'station-power'],[-7,2,4,3,'metro-pallet'],[4,4,4,2,'station-partition']],
  lights: [[-4,-2,1],[5,-1,0],[5,3,1]], traces: [[0,-3,'station-grate',39]], sign: [5,-4]
} satisfies Blueprint;

export const supply = {
  id: 'metro-supply', name: 'Служебный шлюз · Приём грузов', size: [15,11],
  floor: [[-7,-4,15,1,'edge'],[-3,-3,7,7,'work'],[-7,-1,4,7,'apron'],[4,2,4,4,'grate']],
  mass: [[-7,-5,4,3,'metro-pallet'],[4,-5,4,4,'station-ticket'],[-7,4,3,2,'station-power'],
    [5,2,3,3,'metro-pallet']],
  spawn: [[0,-3],[-3,-1],[3,-1],[0,2],[-2,3],[2,3]],
  loot: sites([4,-1],[-4,0],[-4,-1],[2,2],[3,3],[-4,2]),
  lights: [[-4,-2,0],[5,-1,1],[3,4,1]], sign: [-5,-4]
} satisfies Blueprint;

export const warden = {
  id: 'metro-warden', name: 'Пост WARDEN-09', size: [21,15],
  floor: [[-5,-7,11,15,'work'],[-10,-2,21,5,'apron'],[-10,-4,21,1,'grate'],
    [-6,-5,1,11,'edge'],[6,-5,1,11,'edge'],[-10,4,21,1,'grate']],
  mass: [[-10,-7,6,3,'metro-gate'],[4,-7,7,3,'metro-transformer'],
    [-10,4,5,4,'station-power'],[6,4,5,4,'station-gates'],[-7,-1,1,2,'cover'],[7,1,1,2,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-4,0],[6,-4,1],[-5,4,1],[6,4,0]],
  traces: [[-4,-4,'station-conduit',42],[4,4,'station-conduit',42]], sign: [-7,-6]
} satisfies Blueprint;
