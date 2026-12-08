export type SlumPlan = {
  name: string; w: number; h: number;
  cut: readonly [number, number, number, number];
  partitions: readonly (readonly [number, number, number, number])[];
  style: 'street' | 'market' | 'housing' | 'industry';
};

// Cuts remove corners clockwise from northwest. Segments are inclusive tile offsets.
export const slumPlans: readonly SlumPlan[] = [
  { name:'Улица Мокрых ламп', w:15,h:15,cut:[3,3,2,2],partitions:[[-4,-4,-4,4],[4,-5,4,-2]],style:'street' },
  { name:'Рынок «Под кожей»', w:21,h:15,cut:[2,0,2,0],partitions:[[-6,-4,-3,-4],[3,4,7,4],[-7,3,-7,4]],style:'market' },
  { name:'Квартиры у шахты', w:19,h:15,cut:[0,3,2,0],partitions:[[-7,-4,-3,-4],[3,-4,6,-4],[-6,3,-6,5],[5,4,7,4]],style:'housing' },
  { name:'Клиника «Шов»', w:17,h:15,cut:[2,3,0,2],partitions:[[-6,4,-3,4],[3,-4,6,-4],[6,2,6,5]],style:'housing' },
  { name:'Бар «Сухой док»', w:19,h:13,cut:[4,0,3,2],partitions:[[-6,-3,-3,-3],[3,3,7,3]],style:'market' },
  { name:'Склад двойного дна', w:21,h:15,cut:[1,2,0,3],partitions:[[-7,-4,-3,-4],[4,-5,4,-2],[3,5,7,5],[-5,3,-5,6]],style:'industry' },
  { name:'Дренажный обход', w:15,h:15,cut:[4,3,4,2],partitions:[[-4,-3,-4,-1],[4,2,4,4]],style:'industry' },
  { name:'Убежище Шипов', w:19,h:15,cut:[2,4,2,0],partitions:[[-5,-4,-5,4],[4,4,6,4],[4,-3,6,-3]],style:'street' },
  { name:'Мастерская Первой рамы', w:21,h:13,cut:[3,2,0,2],partitions:[[-7,3,-3,3],[3,-3,8,-3],[6,2,6,4]],style:'industry' },
  { name:'Хранилище «Клетка»', w:19,h:15,cut:[0,0,4,3],partitions:[[-7,-5,-3,-5],[-7,-5,-7,-2],[4,3,4,6],[4,3,7,3]],style:'industry' },
  { name:'Крытый пассаж', w:21,h:13,cut:[2,4,2,4],partitions:[[-7,-3,-3,-3],[3,3,8,3]],style:'market' },
  { name:'Труба над рынком', w:17,h:15,cut:[3,0,4,3],partitions:[[-6,-4,-3,-4],[5,-4,5,1],[-5,4,-3,4]],style:'street' },
  { name:'Двор выселенных', w:21,h:15,cut:[4,4,1,1],partitions:[[-7,4,-3,4],[3,-4,7,-4],[6,2,6,5]],style:'housing' },
  { name:'Витрины «Ртуть»', w:19,h:13,cut:[0,2,4,1],partitions:[[-7,-3,-3,-3],[4,2,4,5],[4,-3,7,-3]],style:'market' },
  { name:'Каскадная лестница', w:17,h:15,cut:[4,2,2,4],partitions:[[-4,-4,-4,-2],[4,2,4,5],[-6,4,-3,4]],style:'street' },
  { name:'Водонапорный узел', w:19,h:15,cut:[3,1,3,1],partitions:[[-5,-4,-3,-4],[3,4,6,4],[-5,3,-5,6],[6,-4,6,-2]],style:'industry' }
];
