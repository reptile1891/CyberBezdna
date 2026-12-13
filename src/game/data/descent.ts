import type { BiomeId } from '../biomes';
import type { StoryLine } from './story';

// Distant light, secondary light, ambient occlusion and light falloff around the diver.
export const depthsArt = {
  metro: { light: '#52b9da', accent: '#e48e47', shade: .13, reach: 211 },
  slums: { light: '#cf4eab', accent: '#36bad2', shade: .16, reach: 201 },
  iron:  { light: '#ed6732', accent: '#ffc26b', shade: .21, reach: 186 },
  rot:   { light: '#72be83', accent: '#c4df78', shade: .25, reach: 173 },
  data:  { light: '#5877ff', accent: '#53e5e6', shade: .29, reach: 159 },
  zero:  { light: '#995bec', accent: '#ff91bf', shade: .35, reach: 143 }
} as const satisfies Record<BiomeId, {light:string; accent:string; shade:number; reach:number}>;

// Each fragment also makes sense on a single-floor sortie.
export const recorderName = 'Группа 17 · запись';
export const lostLine: Record<BiomeId, StoryLine> = {
  metro: [recorderName, 'Поставила две жёлтые полосы у реле. Лёшка, если отстанешь, ищи их. Я подожду внизу.'],
  slums: [recorderName, 'Продавец узнал тебя на снимке. Говорит, ты здесь каждое утро покупаешь два кофе.'],
  iron: [recorderName, 'Нашла твой фонарь. Он ещё тёплый. Зачем ты оставил его в темноте?'],
  rot: [recorderName, 'Лёшка, ты трижды звал меня из палаты. Я заглянула в окно. Там только динамик.'],
  data: [recorderName, 'Архив вернул мне твой голос. Я спросила, где ты. Он спросил меня то же самое.'],
  zero: [recorderName, 'Риф, это Лёша. Если встретишь сестру, скажи, что я всё ещё жду у первого реле.']
};
