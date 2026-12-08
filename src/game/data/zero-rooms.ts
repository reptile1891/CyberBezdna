import type { SlumPlan } from './slum-rooms';

export type AnomalyKind = 'rift' | 'barrier' | 'gravity' | 'phase' | 'platform' | 'slow' | 'turn';
type Zone = readonly [AnomalyKind, number, number];
type VoidCut = readonly [number, number, number, number];
type ZeroPlan = Omit<SlumPlan, 'style'> & {
  style: 'bridge' | 'rings' | 'lab' | 'monolith';
  voids: readonly VoidCut[];
  zones: readonly [Zone, Zone];
};

export const zeroPlans: readonly ZeroPlan[] = [
  {name:'Парящие платформы',w:21,h:15,cut:[4,3,3,5],partitions:[[-6,-4,-4,-4],[4,4,7,4]],style:'bridge',voids:[[-9,-5,-7,-2],[6,-4,9,-2],[-8,2,-6,5],[2,5,5,7]],zones:[['platform',-4,-2],['gravity',5,3]]},
  {name:'Обломки вычислительного святилища',w:21,h:15,cut:[2,5,5,3],partitions:[[-7,-4,-6,-3],[6,3,7,5]],style:'monolith',voids:[[-5,-6,-2,-4],[5,-5,9,-3],[-7,3,-4,4]],zones:[['rift',3,-3],['phase',-4,2]]},
  {name:'Мост над цифровой бездной',w:21,h:13,cut:[5,5,5,5],partitions:[[-5,-3,-5,-3],[5,3,5,3]],style:'bridge',voids:[[-8,-5,-4,-3],[4,-4,8,-2],[-8,2,-4,4],[4,3,8,5]],zones:[['turn',-4,1],['platform',4,1]]},
  {name:'Камера стабилизации пространства',w:19,h:15,cut:[3,3,4,2],partitions:[[-6,-4,-4,-3],[4,4,6,5]],style:'rings',voids:[[3,-6,6,-4],[-7,4,-3,6]],zones:[['barrier',4,2],['slow',-3,-2]]},
  {name:'Стенд экспериментальных технологий',w:21,h:15,cut:[5,2,2,4],partitions:[[-8,-3,-5,-3],[4,3,4,5]],style:'lab',voids:[[3,-6,6,-4],[-8,3,-5,4],[7,2,9,5]],zones:[['rift',2,-3],['turn',-4,2]]},
  {name:'Лаборатория фрагментов',w:19,h:15,cut:[1,5,4,4],partitions:[[-7,-5,-6,-3],[5,3,7,3]],style:'lab',voids:[[-5,-5,-3,-4],[6,-4,8,-2],[-6,3,-3,5]],zones:[['phase',4,2],['rift',-2,-3]]},
  {name:'Хранилище неизвестных артефактов',w:21,h:15,cut:[4,2,2,5],partitions:[[-6,-4,-4,-4],[6,-4,7,-3],[-6,4,-4,4]],style:'monolith',voids:[[2,5,5,7],[-9,-3,-7,-2]],zones:[['barrier',-4,2],['gravity',5,-2]]},
  {name:'Камера геометрического разрыва',w:19,h:13,cut:[3,2,5,3],partitions:[[-5,-4,-4,-3],[5,2,6,4]],style:'bridge',voids:[[-8,-4,-6,-2],[3,-5,5,-3],[-7,2,-4,4]],zones:[['rift',-2,3],['turn',4,1]]},
  {name:'Зал искусственного сознания',w:21,h:15,cut:[2,3,3,5],partitions:[[-8,-4,-5,-4],[5,-4,8,-4],[-5,4,-3,5]],style:'rings',voids:[[-8,3,-6,5],[7,2,9,5]],zones:[['slow',-3,-2],['phase',4,2]]},
  {name:'Машина размером с район',w:21,h:15,cut:[4,2,5,3],partitions:[[-7,-5,-5,-4],[4,4,7,5]],style:'monolith',voids:[[6,-5,9,-3],[-7,3,-4,5]],zones:[['gravity',-3,2],['barrier',4,-2]]},
  {name:'Кольцо наблюдения',w:19,h:15,cut:[5,4,3,2],partitions:[[-7,-4,-6,-3],[5,4,7,4]],style:'rings',voids:[[-5,-5,-2,-4],[3,4,4,6]],zones:[['turn',-4,2],['slow',4,-2]]},
  {name:'Наклонная галерея',w:21,h:13,cut:[1,5,5,2],partitions:[[-8,-4,-6,-4],[5,3,7,4]],style:'bridge',voids:[[-7,-3,-4,-2],[3,-5,6,-3],[-8,3,-5,4]],zones:[['platform',-4,2],['turn',4,-1]]},
  {name:'Эталонная лаборатория',w:17,h:15,cut:[2,4,3,3],partitions:[[-6,-4,-4,-3],[4,3,6,4]],style:'lab',voids:[[-5,3,-3,5],[5,-4,7,-2]],zones:[['slow',-3,-2],['rift',4,2]]},
  {name:'Отсек зеркальных траекторий',w:21,h:15,cut:[4,1,1,4],partitions:[[-8,3,-6,4],[6,-4,8,-3]],style:'lab',voids:[[-8,-4,-6,-2],[6,2,8,4]],zones:[['turn',-4,-2],['turn',4,2]]},
  {name:'Резерв линии горизонта',w:21,h:13,cut:[3,2,4,3],partitions:[[-7,3,-5,4],[5,-4,7,-3]],style:'bridge',voids:[[-8,-4,-4,-3],[4,3,8,4]],zones:[['gravity',-4,-2],['phase',4,2]]},
  {name:'Молчаливый обход',w:19,h:15,cut:[3,4,2,1],partitions:[[-7,3,-5,5],[5,-4,6,-3]],style:'bridge',voids:[[-7,-5,-5,-3],[4,4,7,5]],zones:[['phase',-4,-2],['barrier',4,2]]},
  {name:'Вне контрольной плоскости',w:21,h:15,cut:[4,3,1,5],partitions:[[-7,-4,-5,-3],[5,4,7,5]],style:'rings',voids:[[-7,3,-4,5],[4,-5,8,-3]],zones:[['gravity',-3,2],['platform',4,-2]]},
  {name:'Верхний контур ядра',w:19,h:13,cut:[2,5,3,4],partitions:[[-7,-4,-5,-3],[5,3,7,4]],style:'monolith',voids:[[3,-4,6,-3],[-7,3,-5,4]],zones:[['slow',-3,-2],['rift',3,2]]},
  {name:'Зал потерянных отсчётов',w:21,h:15,cut:[5,3,3,3],partitions:[[-6,4,-4,4],[5,-5,7,-4]],style:'lab',voids:[[-7,-4,-4,-3],[6,3,9,4]],zones:[['slow',-4,2],['platform',4,-2]]},
  {name:'Преддверие центрального ядра',w:21,h:15,cut:[4,3,3,4],partitions:[[-8,-4,-6,-3],[6,3,8,4]],style:'monolith',voids:[[-7,3,-5,5],[5,-5,7,-3]],zones:[['rift',-4,2],['barrier',4,-2]]}
];
