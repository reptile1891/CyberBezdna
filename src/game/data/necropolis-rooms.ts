import type { SlumPlan } from './slum-rooms';

export type NodeKind = 'laser' | 'field' | 'barrier' | 'relay' | 'decoy';
type DataPlan = Omit<SlumPlan, 'style'> & {
  style: 'server' | 'archive' | 'coolant' | 'link';
  nodes: readonly [NodeKind, NodeKind];
};

export const dataPlans: readonly DataPlan[] = [
  {name:'Серверный лес',w:21,h:15,cut:[3,3,2,2],partitions:[[-8,-5,-5,-5],[-7,-3,-5,-3],[3,3,3,5],[6,3,6,5]],style:'server',nodes:['laser','barrier']},
  {name:'Архив сознаний «Мемориал»',w:19,h:15,cut:[2,4,0,3],partitions:[[-7,-4,-4,-4],[-7,3,-7,4],[4,-5,6,-3],[5,4,7,4]],style:'archive',nodes:['decoy','relay']},
  {name:'Центр обработки «Вертикаль»',w:21,h:13,cut:[1,3,4,2],partitions:[[-8,-4,-5,-3],[4,-4,8,-4],[-6,3,-4,4],[6,3,8,4]],style:'server',nodes:['relay','laser']},
  {name:'Криоконтур А',w:17,h:15,cut:[4,3,2,3],partitions:[[-6,-4,-4,-3],[4,3,6,4],[4,-5,5,-4],[-6,4,-3,4]],style:'coolant',nodes:['field','laser']},
  {name:'Узел связи с поверхностью',w:21,h:15,cut:[4,1,1,3],partitions:[[-8,-4,-4,-4],[4,-5,7,-4],[-7,4,-6,5],[4,4,8,4]],style:'link',nodes:['relay','field']},
  {name:'Зал операторов',w:19,h:13,cut:[1,2,3,4],partitions:[[-7,-3,-4,-3],[-7,3,-6,4],[5,-4,5,-3],[4,4,7,4]],style:'archive',nodes:['decoy','barrier']},
  {name:'Хранилище «Тысяча лиц»',w:21,h:15,cut:[3,3,3,2],partitions:[[-8,-5,-5,-4],[4,-6,4,-3],[-7,3,-4,3],[6,3,6,6]],style:'archive',nodes:['laser','decoy']},
  {name:'Лаборатория машинного слуха',w:19,h:15,cut:[1,4,3,1],partitions:[[-6,-5,-5,-3],[5,-4,7,-3],[-6,4,-3,4],[4,5,7,5]],style:'link',nodes:['field','decoy']},
  {name:'Зал проекций «Собеседник»',w:21,h:15,cut:[4,4,2,2],partitions:[[-7,-4,-4,-4],[4,-4,7,-4],[-8,4,-6,5],[6,4,8,5]],style:'archive',nodes:['decoy','decoy']},
  {name:'Коммутация «Нерв»',w:17,h:15,cut:[3,2,4,3],partitions:[[-5,-4,-4,-3],[4,-5,6,-4],[-5,4,-5,5],[3,4,6,4]],style:'link',nodes:['relay','barrier']},
  {name:'Резервная ферма Б',w:21,h:15,cut:[2,4,0,3],partitions:[[-8,-5,-7,-3],[-5,-5,-4,-3],[4,3,5,5],[7,3,8,5]],style:'server',nodes:['laser','relay']},
  {name:'Повреждённый массив «Голос»',w:19,h:13,cut:[4,2,1,4],partitions:[[-7,-4,-4,-4],[3,-4,6,-4],[-6,3,-4,3],[5,3,7,4]],style:'server',nodes:['barrier','field']},
  {name:'Святилище ожидания',w:21,h:15,cut:[4,3,3,4],partitions:[[-7,-5,-4,-5],[4,-5,7,-5],[-7,5,-4,5],[4,5,7,5]],style:'archive',nodes:['decoy','relay']},
  {name:'Изолятор экземпляров',w:19,h:15,cut:[1,1,4,4],partitions:[[-7,-4,-5,-3],[5,-4,7,-3],[-6,3,-4,5],[4,4,7,4]],style:'coolant',nodes:['barrier','laser']},
  {name:'Колодец теплообменников',w:21,h:15,cut:[1,3,4,1],partitions:[[-8,-4,-5,-3],[5,-4,7,-4],[-7,4,-4,5],[5,3,7,3]],style:'coolant',nodes:['field','relay']},
  {name:'Тихий резерв',w:19,h:15,cut:[3,4,1,3],partitions:[[-6,-4,-3,-4],[4,-5,6,-4],[-7,3,-6,5],[4,4,7,4]],style:'server',nodes:['barrier','decoy']},
  {name:'Кольцо магистралей',w:21,h:13,cut:[4,2,4,2],partitions:[[-7,-4,-5,-3],[4,-4,7,-4],[-7,3,-4,4],[7,3,8,4]],style:'link',nodes:['relay','laser']},
  {name:'Аварийный холодильник',w:21,h:15,cut:[1,4,3,3],partitions:[[-7,-5,-5,-3],[5,-5,8,-5],[-7,4,-5,4],[3,3,5,5]],style:'coolant',nodes:['field','field']},
  {name:'Мастерская оболочек',w:19,h:13,cut:[3,2,1,4],partitions:[[-7,-3,-4,-3],[5,-4,7,-3],[-6,4,-4,4],[4,3,6,3]],style:'archive',nodes:['decoy','barrier']},
  {name:'Погасшая диспетчерская',w:21,h:15,cut:[4,1,4,3],partitions:[[-7,-5,-5,-4],[3,-4,7,-4],[-8,3,-6,5],[5,4,7,5]],style:'link',nodes:['laser','field']}
];
