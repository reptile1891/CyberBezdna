import type { SlumPlan } from './slum-rooms';

export type MachineKind = 'belt' | 'press' | 'laser' | 'steam' | 'grid' | 'cell';
interface IronPlan extends Omit<SlumPlan, 'style'> {
  style: 'assembly' | 'foundry' | 'control' | 'cargo';
  machines: readonly [MachineKind, MachineKind];
}

// Corners and partitions leave the three-tile access lanes clear on every side.
export const ironPlans: readonly IronPlan[] = [
  { name:'Сборочный цех № 7', w:21,h:15,cut:[3,2,2,3],partitions:[[-7,-5,-3,-5],[-7,-5,-7,-3],[3,4,7,5]],style:'assembly',machines:['belt','press'] },
  { name:'Литейная «Шлак»', w:21,h:15,cut:[0,4,0,4],partitions:[[3,-5,7,-4],[-7,4,-3,4],[-7,3,-7,5]],style:'foundry',machines:['steam','cell'] },
  { name:'Конвейер тяжёлых рам', w:21,h:13,cut:[3,3,3,3],partitions:[[-8,-4,-4,-4],[4,4,8,4]],style:'assembly',machines:['belt','belt'] },
  { name:'Роботизированная мастерская', w:19,h:15,cut:[2,0,4,1],partitions:[[-6,-4,-5,-3],[4,3,6,5],[-6,4,-3,4]],style:'assembly',machines:['laser','belt'] },
  { name:'Склад сервоприводов', w:21,h:15,cut:[0,2,3,1],partitions:[[-7,-5,-4,-4],[4,-5,6,-5],[4,3,7,4]],style:'cargo',machines:['cell','press'] },
  { name:'Реактор № 3', w:19,h:15,cut:[3,3,2,2],partitions:[[-6,-4,-4,-3],[4,3,6,4]],style:'foundry',machines:['grid','steam'] },
  { name:'Диспетчерская «Север»', w:21,h:13,cut:[2,4,0,2],partitions:[[-6,-4,-3,-4],[4,-5,6,-4],[-6,3,-6,5]],style:'control',machines:['laser','grid'] },
  { name:'Камера утилизации', w:19,h:15,cut:[1,3,4,0],partitions:[[-5,-5,-4,-3],[4,4,7,4],[7,3,7,5]],style:'foundry',machines:['press','steam'] },
  { name:'Грузовой терминал Б', w:21,h:15,cut:[4,0,4,0],partitions:[[-6,-4,-3,-3],[4,4,8,4],[-6,4,-4,4]],style:'cargo',machines:['belt','cell'] },
  { name:'Техническая шахта', w:17,h:15,cut:[4,2,3,4],partitions:[[-6,-4,-4,-3],[4,3,5,5]],style:'control',machines:['steam','laser'] },
  { name:'Ремонтная станция «Зуб»', w:21,h:15,cut:[2,3,0,3],partitions:[[-7,-5,-5,-4],[4,-4,7,-4],[6,3,7,5]],style:'assembly',machines:['belt','grid'] },
  { name:'Раздевалка ночной смены', w:19,h:13,cut:[0,1,3,3],partitions:[[-7,-3,-4,-3],[4,-3,7,-3],[4,3,6,4]],style:'control',machines:['cell','steam'] },
  { name:'Прессовая линия «Клин»', w:21,h:15,cut:[3,0,2,4],partitions:[[-7,-5,-3,-5],[4,3,7,4],[-6,3,-5,5]],style:'assembly',machines:['press','press'] },
  { name:'Охлаждающий каскад', w:19,h:15,cut:[4,4,0,0],partitions:[[-6,-4,-4,-4],[4,4,7,5]],style:'foundry',machines:['steam','grid'] },
  { name:'Стеллажи аварийного запаса', w:21,h:15,cut:[3,2,4,0],partitions:[[-7,-4,-6,-3],[4,-4,7,-3],[5,4,8,5]],style:'cargo',machines:['cell','cell'] },
  { name:'Оптическая сортировка', w:19,h:15,cut:[2,4,0,2],partitions:[[-6,-4,-4,-3],[4,3,6,4]],style:'control',machines:['belt','laser'] },
  { name:'Подстанция резервного тока', w:21,h:13,cut:[4,0,4,1],partitions:[[-7,-4,-4,-3],[4,3,8,3]],style:'control',machines:['grid','laser'] },
  { name:'Погрузка литейного ковша', w:21,h:15,cut:[1,4,3,2],partitions:[[-6,-4,-4,-3],[3,5,7,5],[6,3,7,5]],style:'cargo',machines:['press','belt'] }
];
