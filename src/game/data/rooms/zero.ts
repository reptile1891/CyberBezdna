import { sites } from './blueprint';
import type { Blueprint } from './blueprint';

export const bridge = [
  {
    id: 'zero-bridge-cantilevers', name: 'Мост · Консоли над бездной', size: [19,13],
    floor: [[-9,-1,19,3,'grate'],[-4,-6,9,13,'work'],[-1,-6,3,13,'apron'],
      [-6,-2,13,1,'edge'],[-6,2,13,1,'edge']],
    mass: [[-9,-6,5,3,'void'],[5,-6,5,3,'void'],[-9,3,5,4,'void'],[6,3,4,4,'void'],
      [-4,-6,2,2,'zero-buttress'],[3,-6,2,2,'zero-pillars'],[-4,5,2,2,'zero-columns'],
      [4,5,2,2,'zero-buttress'],[5,-2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-3],[-3,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[-4,-3,0],[4,-3,1],[-3,4,1],[4,4,0]], traces: [[0,0,'zero-mandala',91,70]], sign: [-3,-5]
  },
  {
    id: 'zero-bridge-shoulders', name: 'Мост · Рубежи опор', size: [19,13],
    floor: [[-9,-2,19,5,'grate'],[-4,-3,9,7,'work'],[-1,-6,3,13,'apron'],
      [-6,-2,13,1,'edge'],[-6,2,13,1,'edge']],
    mass: [[-9,-6,6,3,'void'],[4,-6,6,3,'void'],[-9,3,5,4,'void'],[6,3,4,4,'void'],
      [-3,-6,2,2,'zero-pillars'],[3,4,3,3,'zero-buttress'],[-4,4,2,3,'zero-altar'],
      [5,-2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-3],[-3,1],[-5,-2],[2,2],[2,4],[-3,3]),
    lights: [[-3,-3,1],[5,-3,0],[-3,3,0],[3,3,1]], traces: [[0,0,'zero-mandala',72,58]], sign: [4,4]
  }
] satisfies Blueprint[];

export const rings = [
  {
    id: 'zero-rings-orbit', name: 'Кольцевой комплекс · Орбитальный обход', size: [19,13],
    floor: [[-7,-4,15,9,'work'],[-9,-1,19,3,'grate'],[-2,-6,5,13,'grate'],
      [-7,-2,15,1,'edge'],[-7,2,15,1,'edge']],
    mass: [[-9,-6,6,3,'zero-broken-ring'],[4,-6,6,3,'zero-columns'],[-9,3,4,4,'void'],
      [6,3,4,4,'void'],[4,4,2,3,'zero-pillars'],[-6,0,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[3,4],[-3,4]),
    lights: [[-6,-3,0],[6,-3,1],[-4,4,1],[4,3,0]],
    traces: [[-4,-2,'zero-mandala',77,59],[3,2,'zero-mandala',68,53]], sign: [-7,-5]
  },
  {
    id: 'zero-rings-bisected', name: 'Кольцевой комплекс · Расколотый контур', size: [19,13],
    floor: [[-7,-4,15,9,'work'],[-9,-1,19,3,'grate'],[-2,-6,5,13,'grate'],
      [-7,-2,15,1,'edge'],[-7,2,15,1,'edge']],
    mass: [[3,-6,7,3,'zero-broken-ring'],[-9,-6,5,3,'void'],[-9,4,5,3,'zero-columns'],
      [6,2,4,5,'void'],[4,4,2,3,'zero-pillars'],[-6,-1,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[3,4],[-3,4]),
    lights: [[6,-3,0],[-4,-3,1],[-5,4,0],[4,3,1]],
    traces: [[3,-2,'zero-mandala',96,69],[-3,2,'zero-mandala',61,51]], sign: [7,-5]
  }
] satisfies Blueprint[];

export const rift = [
  {
    id: 'zero-lab-fragments', name: 'Лаборатория разломов · Секции стенда', size: [17,13],
    floor: [[-8,-2,17,5,'grate'],[-2,-6,5,13,'work'],[-8,-2,17,1,'edge'],
      [-8,2,17,1,'edge'],[-8,-5,4,3,'apron'],[4,3,5,4,'apron']],
    mass: [[-8,-6,4,3,'zero-altar'],[5,-6,4,4,'void'],[-8,3,4,4,'void'],
      [5,4,4,3,'zero-columns'],[-6,-2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[-5,-3,0],[4,-3,1],[-4,3,1],[4,4,0]],
    traces: [[-3,-3,'zero-mandala',62,45],[3,3,'zero-mandala',73,54]], sign: [-6,-5]
  },
  {
    id: 'zero-lab-chambers', name: 'Лаборатория разломов · Камеры защиты', size: [17,13],
    floor: [[-8,-5,17,4,'work'],[-8,-1,17,3,'grate'],[-1,-6,3,13,'apron'],
      [-8,2,17,1,'edge'],[3,3,6,4,'work']],
    mass: [[-8,-6,4,4,'void'],[4,-6,5,3,'zero-columns'],[-8,4,4,3,'zero-altar'],
      [5,3,4,4,'void'],[3,-1,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[5,-3,0],[-4,-3,1],[-5,4,0],[4,3,1]],
    traces: [[3,-3,'zero-mandala',66,52],[-3,3,'zero-mandala',70,51]], sign: [6,-5]
  }
] satisfies Blueprint[];

export const sanctuary = [
  {
    id: 'zero-monolith-pilgrims', name: 'Святилище · Ступени монолитов', size: [19,13],
    floor: [[-9,-2,19,5,'grate'],[-4,-6,9,13,'work'],[4,-6,6,7,'apron'],
      [-9,-2,19,1,'edge'],[-9,2,19,1,'edge']],
    mass: [[-9,-6,6,4,'zero-altar'],[5,-6,5,3,'zero-pillars'],[-9,4,5,3,'void'],
      [6,3,4,4,'zero-buttress'],[-5,2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[4,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[-6,-2,1],[6,-3,0],[-4,4,0],[5,4,1]],
    traces: [[-3,-2,'zero-mandala',100,71],[0,3,'station-grate',50]], sign: [-7,-5]
  },
  {
    id: 'zero-monolith-alcove', name: 'Святилище · Отсек излучателей', size: [17,13],
    floor: [[-8,-5,17,4,'apron'],[3,2,6,5,'work'],[-8,-1,17,3,'grate'],[-2,-6,5,13,'work'],
      [-8,2,17,1,'edge']],
    mass: [[4,-6,5,4,'zero-altar'],[-8,-6,4,4,'void'],[-8,3,4,4,'zero-buttress'],
      [6,3,3,4,'zero-columns'],[-5,2,1,1,'cover']],
    spawn: [[0,-3],[-4,-1],[3,-1],[0,2],[-2,3],[-3,1],[3,2]],
    loot: sites([5,-2],[-3,1],[-5,-2],[2,2],[4,4],[-3,4]),
    lights: [[6,-2,0],[-4,-3,1],[-4,3,1],[5,3,0]],
    traces: [[3,-2,'zero-mandala',87,65],[-3,3,'station-grate',48]], sign: [6,-5]
  }
] satisfies Blueprint[];

export const core = {
  id: 'zero-true-core', name: 'Центральное ядро НУЛЯ', size: [21,15],
  floor: [[-6,-6,13,13,'work'],[-10,-2,21,5,'grate'],[-2,-7,5,15,'apron'],[-7,-4,15,1,'edge'],
    [-7,4,15,1,'edge']],
  mass: [[-10,-7,7,3,'zero-columns'],[3,-7,8,3,'zero-broken-ring'],
    [-10,4,5,4,'void'],[6,4,5,4,'void'],[-5,6,3,2,'zero-buttress'],[3,6,3,2,'zero-pillars'],
    [-8,2,1,1,'cover'],[8,-3,1,1,'cover']],
  spawn: [[0,-4],[-5,-2],[5,-2],[0,2],[-4,3],[4,3]],
  loot: sites([4,-2],[-4,2],[-5,-2],[2,2],[3,3],[-3,2]),
  lights: [[-6,-4,0],[6,-4,1],[-5,4,1],[6,3,0]], sign: [7,-6]
} satisfies Blueprint;

export const port = {
  ...sanctuary[1], id: 'zero-lower-port', name: 'Шлюз · Причал за пределом карты',
  mass: [[4,-6,5,4,'zero-columns'],[-8,-6,4,4,'void'],[-8,4,4,3,'zero-buttress'],
    [6,3,3,4,'void']], traces: [[0,0,'zero-mandala',91,68]]
} satisfies Blueprint;

export const cache = {
  ...sanctuary[1], id: 'zero-cache', name: 'Глухой архив · Камера артефактов',
  mass: [[4,-6,5,4,'zero-altar'],[-8,-6,4,4,'zero-pillars'],[-8,3,4,4,'void'],
    [6,3,3,4,'zero-columns']]
} satisfies Blueprint;

export const clinic = {
  ...port, id: 'zero-clinic', name: 'Клиника · Фазовая хирургия',
  mass: [[4,-6,5,4,'metro-surgery'],[-8,-6,4,4,'void'],[-8,4,4,3,'zero-columns'],
    [6,3,3,4,'zero-buttress']]
} satisfies Blueprint;

export const merchant = {
  ...port, id: 'zero-merchant', name: 'Торговый пост · Монолитный док',
  mass: [[4,-6,5,4,'zero-altar'],[-8,-6,5,5,'metro-counter'],[-8,4,4,3,'zero-columns'],
    [6,3,3,4,'void']], sign: [-6,-5]
} satisfies Blueprint;
