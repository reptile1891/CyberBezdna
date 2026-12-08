import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const lab = [
  {
    id: 'rot-lab-capsule-rows', name: 'Лаборатория · Ряды капсул', size: [17,13],
    floor: [[-8,-6,5,13,'work'],[3,-4,6,7,'work'],[-3,-6,6,13,'grate'],
      [-8,-2,17,1,'edge'],[3,-3,6,1,'grate'],[3,2,6,1,'edge']],
    mass: [[-8,-6,5,3,'rot-vat-wall'],[3,-2,3,2,'rot-incubators'],[-8,3,5,4,'rot-incubators'],
      [5,3,4,4,'rot-bench'],[-5,1,2,1,'rot-bench']],
    spawn: [[0,-3],[-4,-2],[3,-1],[0,2],[-2,3],[-2,-1],[4,2]],
    loot: sites([6,-3],[-4,2],[-5,-2],[3,2],[4,4],[-3,3]),
    lights: [[-5,-3,0],[4,0,1],[-5,3,0],[4,3,1]],
    traces: [[-5,-2,'station-conduit',46],[5,2,'rot-roots',45,30]], sign: [-6,-5]
  },
  {
    id: 'rot-lab-preparation', name: 'Лаборатория · Подготовка образцов', size: [17,13],
    floor: [[-8,-5,17,3,'work'],[-8,-2,17,3,'grate'],[-8,2,5,5,'apron'],
      [4,2,5,5,'work'],[-2,-6,5,13,'edge']],
    mass: [[-8,-6,4,4,'rot-bench'],[4,-6,5,4,'rot-vat-wall'],[-8,4,4,3,'rot-nest'],
      [5,4,4,3,'rot-incubators'],[4,0,2,1,'cover']],
    spawn: [[0,-3],[-5,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-3,2],[-6,-2],[3,2],[4,4],[-3,4]),
    lights: [[6,-2,0],[-6,-2,1],[4,3,0]], traces: [[0,-2,'station-conduit',56]], sign: [6,-4]
  }
] satisfies Blueprint[];

export const quarantine = [
  {
    id: 'rot-quarantine-airlocks', name: 'Карантин · Шлюз и очистка', size: [17,13],
    floor: [[-8,-6,6,13,'work'],[3,-6,6,13,'apron'],[-8,-2,17,1,'edge'],
      [-8,2,17,1,'edge'],[-2,-6,5,13,'grate']],
    mass: [[-8,-6,4,4,'metro-gate'],[4,-6,5,4,'rot-bench'],[-8,3,4,4,'station-partition'],
      [5,4,4,3,'rot-incubators'],[4,-1,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[2,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-3,1],[5,-2,0],[-5,3,1],[4,3,0]],
    traces: [[-5,-2,'station-queue',50],[4,2,'station-grate',56,22]], sign: [-6,-4]
  },
  {
    id: 'rot-quarantine-filters', name: 'Карантин · Раздельные фильтры', size: [17,13],
    floor: [[-8,-6,17,3,'grate'],[-8,-3,17,5,'work'],[2,2,7,5,'work'],
      [-8,2,6,5,'apron'],[-8,1,17,1,'edge']],
    mass: [[-8,-6,5,3,'rot-vat-wall'],[4,-6,5,3,'metro-gate'],
      [-8,4,5,3,'rot-bench'],[5,3,4,4,'station-partition'],[-5,1,2,1,'cover']],
    spawn: [[0,-3],[-4,-2],[4,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-6,-2],[3,2],[4,4],[-2,4]),
    lights: [[-5,-3,0],[6,-3,1],[-6,3,0],[4,4,1]], traces: [[4,0,'station-conduit',54]], sign: [6,-5]
  }
] satisfies Blueprint[];

export const reactor = [
  {
    id: 'rot-bioreactor-feed', name: 'Биореактор · Питательный контур', size: [17,13],
    floor: [[-8,-6,6,13,'work'],[-3,-5,7,11,'grate'],[4,-6,5,13,'apron'],[-8,-2,17,1,'edge']],
    mass: [[-8,-6,5,5,'rot-nest'],[4,-6,5,3,'rot-vat-wall'],[-8,3,4,4,'rot-bench'],
      [5,3,4,4,'rot-nest'],[-4,1,1,2,'cover']],
    spawn: [[0,-3],[-2,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-5,2],[-5,-1],[3,2],[4,4],[-3,4]),
    lights: [[-5,-1,0],[5,-3,0],[5,3,1]], traces: [[-5,0,'rot-roots',62,47],[4,3,'rot-roots',55,40]], sign: [-6,-4]
  },
  {
    id: 'rot-bioreactor-overflow', name: 'Биореактор · Переливная камера', size: [17,13],
    floor: [[-8,2,17,5,'work'],[-8,-5,17,4,'apron'],[1,-6,3,13,'grate'],[-8,2,17,1,'edge']],
    mass: [[4,-6,5,4,'rot-nest'],[-8,-6,4,3,'rot-bench'],[-8,3,5,4,'rot-nest'],
      [5,4,4,3,'rot-bench'],[5,-1,1,2,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-2,4]),
    lights: [[6,-2,1],[-4,3,0],[4,4,0]], traces: [[4,-1,'rot-roots',74,50],[-4,3,'rot-roots',50,38]], sign: [6,-4]
  }
] satisfies Blueprint[];

export const vivarium = [
  {
    id: 'rot-vivarium-flood', name: 'Виварий · Затопленный загон', size: [17,13],
    floor: [[-8,-2,17,7,'wet'],[-8,2,17,1,'grate'],[-8,-5,17,2,'work'],[-1,-6,3,13,'apron']],
    mass: [[-8,-6,5,3,'rot-vat-wall'],[6,-6,3,4,'void'],[-8,3,4,4,'rot-nest'],
      [5,4,4,3,'rot-incubators'],[5,-2,2,1,'cover'],[-6,2,2,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-1],[-4,2],[-5,-2],[3,2],[4,4],[-3,4]),
    lights: [[-5,-3,0],[-5,3,1],[5,3,0]], traces: [[-3,1,'station-wet',78,36],[4,3,'rot-roots',69,36]], sign: [-6,-5]
  },
  {
    id: 'rot-vivarium-crawl', name: 'Виварий · Норы за перегородкой', size: [17,13],
    floor: [[-8,-5,5,11,'wet'],[4,-5,5,11,'work'],[-2,-6,5,13,'grate'],[-8,2,17,1,'edge']],
    mass: [[-8,-6,4,4,'rot-nest'],[4,-6,5,4,'rot-bench'],[-8,4,4,3,'void'],
      [5,3,4,4,'rot-nest'],[-5,2,1,1,'cover']],
    spawn: [[0,-3],[-3,-1],[3,-1],[0,2],[-2,3],[2,4],[4,2]],
    loot: sites([5,-2],[-4,2],[-5,-2],[3,2],[4,4],[-2,4]),
    lights: [[-5,-3,1],[5,-2,0],[4,3,1]], traces: [[-5,1,'rot-roots',76,44],[4,3,'station-wet',61,30]], sign: [6,-4]
  }
] satisfies Blueprint[];

export const mother = {
  id: 'rot-matriarch', name: 'Ложе MATRIARCH-07', size: [21,15],
  floor: [[-8,-5,17,11,'work'],[-10,-2,21,5,'apron'],[-10,3,21,2,'wet'],[-10,-4,21,1,'wet'],
    [-4,-7,9,15,'grate']],
  mass: [[-10,-7,7,2,'rot-nest'],[3,-7,8,2,'rot-vat-wall'],[-10,5,6,3,'rot-nest'],
    [5,5,6,3,'rot-nest'],[-8,2,1,1,'cover'],[8,-3,1,1,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-4,0],[6,-4,1],[-6,4,1],[6,4,0]],
  traces: [[-7,-3,'rot-roots',77,55],[7,4,'rot-roots',72,52]], sign: [-7,-6]
} satisfies Blueprint;

export const cold = {
  ...quarantine[0], id: 'rot-cold-store', name: 'Резерв · Холодные образцы',
  mass: [[-8,-6,5,4,'rot-vat-wall'],[4,-6,5,4,'rot-bench'],[-8,4,4,3,'station-partition'],
    [5,4,4,3,'rot-incubators']], lights: [[-5,-2,0],[6,-2,1],[-5,3,1],[4,3,0]]
} satisfies Blueprint;

export const surgery = {
  ...cold, id: 'rot-clinic-disinfection', name: 'Клиника · Санитарный шлюз',
  mass: [[-8,-6,4,4,'metro-gate'],[4,-6,5,4,'metro-surgery'],[-8,4,4,3,'rot-bench'],
    [5,3,4,4,'station-partition']], sign: [6,-4]
} satisfies Blueprint;

export const merchant = {
  ...cold, id: 'rot-merchant-clean-room', name: 'Торговый пост · Чистая камера',
  mass: [[-8,-6,5,5,'metro-counter'],[5,-6,4,4,'metro-pallet'],[-8,4,4,3,'metro-pallet'],
    [5,3,4,4,'rot-bench']], sign: [-6,-4]
} satisfies Blueprint;

export const landing = {
  ...cold, id: 'rot-lockdown-landing', name: 'Карантинный спуск · Средства защиты',
  mass: [[-8,-6,5,4,'metro-gate'],[4,-6,5,4,'rot-bench'],[-8,4,4,3,'station-partition'],
    [5,4,4,3,'station-power']], traces: [[0,-3,'station-queue',59],[0,2,'station-grate',52]]
} satisfies Blueprint;
