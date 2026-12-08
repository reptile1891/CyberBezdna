import type { SlumPlan } from './slum-rooms';

export type ColonyKind = 'pool' | 'spores' | 'growth' | 'pod' | 'turret' | 'nest';
interface LabPlan extends Omit<SlumPlan, 'style'> {
  style: 'lab' | 'quarantine' | 'nest' | 'flood';
  colony: readonly [ColonyKind, ColonyKind];
}

export const rotPlans: readonly LabPlan[] = [
  {name:'Цех мутаций «Кольцо»',w:21,h:15,cut:[4,1,3,2],partitions:[[-8,-5,-5,-3],[3,4,8,4],[5,4,5,6]],style:'lab',colony:['pod','growth']},
  {name:'Криокамеры № 4',w:21,h:15,cut:[1,4,2,0],partitions:[[-7,-4,-3,-4],[-5,3,-4,5],[4,-5,7,-4],[6,3,6,6]],style:'quarantine',colony:['pod','spores']},
  {name:'Ряд пустых инкубаторов',w:21,h:13,cut:[2,4,2,4],partitions:[[-7,-3,-5,-3],[5,3,8,4],[-7,3,-7,4],[4,-5,7,-4]],style:'lab',colony:['nest','pod']},
  {name:'Реконструктивная операционная',w:19,h:15,cut:[0,2,3,4],partitions:[[-7,-4,-6,-3],[3,-5,6,-5],[-5,4,-3,4],[4,3,7,3]],style:'lab',colony:['growth','pod']},
  {name:'Кассеты биообразцов',w:21,h:15,cut:[4,1,2,3],partitions:[[-8,-4,-6,-3],[4,-4,8,-3],[-8,4,-5,4],[7,4,8,5]],style:'quarantine',colony:['pod','turret']},
  {name:'Тоннель «Живой кабель»',w:17,h:15,cut:[4,3,4,2],partitions:[[-5,-4,-4,-3],[3,-5,5,-4],[-6,4,-4,5],[4,4,6,4]],style:'nest',colony:['growth','spores']},
  {name:'Центр нейросвязи',w:21,h:13,cut:[4,3,1,4],partitions:[[-7,-4,-5,-3],[5,-4,7,-4],[-7,4,-5,5],[4,3,7,3]],style:'lab',colony:['turret','pod']},
  {name:'Карантин «Красный путь»',w:19,h:15,cut:[2,4,4,2],partitions:[[-7,-5,-5,-4],[3,-4,6,-3],[-5,3,-3,4],[5,3,6,5]],style:'quarantine',colony:['turret','growth']},
  {name:'Разбитые капсулы',w:21,h:15,cut:[1,4,3,3],partitions:[[-8,-5,-7,-3],[3,4,7,5],[-7,5,-5,6],[5,-3,7,-3]],style:'lab',colony:['pod','pool']},
  {name:'Гнездо вдоль воздуховода',w:17,h:15,cut:[3,3,4,1],partitions:[[-6,-4,-5,-3],[3,-6,5,-5],[-5,4,-4,6],[3,4,6,4]],style:'nest',colony:['nest','growth']},
  {name:'Затопленный виварий',w:21,h:15,cut:[3,4,0,3],partitions:[[-8,-4,-6,-3],[-7,4,-5,4],[3,-4,6,-3],[4,5,8,5]],style:'flood',colony:['pool','turret']},
  {name:'Камера отбракованных',w:19,h:13,cut:[4,1,2,4],partitions:[[-6,-4,-4,-3],[3,-3,6,-3],[-6,3,-4,3],[4,4,7,4]],style:'quarantine',colony:['pod','spores']},
  {name:'Биореактор «Вена»',w:21,h:15,cut:[4,3,2,2],partitions:[[-7,-5,-6,-3],[5,-5,7,-4],[-6,3,-4,4],[4,4,7,4]],style:'nest',colony:['growth','pool']},
  {name:'Руины наблюдательной',w:19,h:15,cut:[2,4,3,1],partitions:[[-6,-3,-4,-3],[3,-5,6,-5],[-6,5,-4,5],[4,3,6,4]],style:'lab',colony:['spores','pod']},
  {name:'Оранжерея без света',w:21,h:15,cut:[4,4,3,3],partitions:[[-7,-4,-3,-4],[3,-5,6,-4],[-7,3,-5,3],[4,3,6,4]],style:'nest',colony:['nest','spores']},
  {name:'Бассейн охлаждения',w:19,h:15,cut:[1,3,3,4],partitions:[[-6,-4,-4,-3],[3,-4,6,-4],[-7,3,-5,4],[5,4,7,5]],style:'flood',colony:['pool','spores']},
  {name:'Контур ночного карантина',w:21,h:13,cut:[3,1,4,2],partitions:[[-7,-4,-6,-3],[5,-4,8,-3],[-7,4,-6,5],[3,4,7,4]],style:'quarantine',colony:['turret','nest']},
  {name:'Модуль протезной ткани',w:21,h:15,cut:[4,3,3,1],partitions:[[-8,-4,-4,-4],[5,-4,7,-3],[-6,4,-3,4],[4,5,7,5]],style:'lab',colony:['growth','turret']},
  {name:'Мокрая коллекция',w:19,h:13,cut:[2,4,1,3],partitions:[[-7,-4,-5,-4],[4,-3,7,-3],[-5,4,-3,4],[5,3,6,4]],style:'flood',colony:['pool','pod']},
  {name:'Разрез на глубину',w:21,h:15,cut:[4,2,4,3],partitions:[[-7,-4,-5,-3],[5,-4,7,-3],[-6,4,-4,5],[3,5,8,5]],style:'nest',colony:['nest','pool']}
];
