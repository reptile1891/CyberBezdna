import station from '../art/story/intro/station.webp';
import city from '../art/story/intro/city.webp';
import type { Stats } from './storage';
import { badges } from './career';

// Pixel silhouettes in three inks: anodized steel, cut metal, powered elements.
const relics = [
  ['warden', 'Линза Смотрителя', '#56f0ff',
    'M3 7h3V4h12v3h3v11h-4v3H7v-3H3z', 'M5 8h3V6h9v2H8v2H6v5H5zM8 18h8v2H8z',
    'M8 11h2V9h5v2h2v4h-2v2h-5v-2H8z'],
  ['butcher', 'Ротор Мясника', '#ff528c',
    'M4 5h5V2h7v4h5v6h-3v7h-5v3H7v-4H3v-6h3z', 'M6 6h4V4h4v3h-4v2H6zM17 7h3v4h-3zM4 14h3v3H4z',
    'M8 10h2V8h5v2h2v5h-2v2h-5v-2H8z'],
  ['architect', 'Захват Архитектора', '#ffae45',
    'M7 3h10v5h4v9h-3v4h-4v-7h2v-3H8v3h2v7H6v-4H3V8h4z', 'M4 9h3v6H4zM17 9h3v6h-3zM8 4h8v1H8z',
    'M9 6h6v3H9zM6 16h3v2H6zM15 16h3v2h-3z'],
  ['matriarch', 'Ампула из инкубатора МАТЕРИ', '#94ff75',
    'M8 2h8v4h-1v2h3v12H6V8h3V6H8z', 'M9 3h6v2H9zM7 9h3v9H7zM6 20h12v2H6z',
    'M9 13h3v-2h4v7H9zM10 7h2v2h-2z'],
  ['chorus', 'Кассета с записями ХОРА', '#9187ff',
    'M4 6h12V3h4v17H4z', 'M5 7h10v2H5zM6 10h2v8H6zM16 5h2v12h-2z',
    'M10 11h4v2h-4zM10 15h4v2h-4zM16 6h2v2h-2z'],
  ['core', 'Кольцо НУЛЯ', '#e7acff',
    'M2 9h3V5h4V2h6v3h4v4h3v6h-3v4h-4v3H9v-3H5v-4H2z', 'M4 10h2v5H4zM6 6h4v2H6zM18 10h2v4h-2z',
    'M7 9h2V7h6v2h2v6h-2v2H9v-2H7zM11 3h2v18h-2z']
] as const;

export const relicIcon = ([,name,light,base,edge,core]:typeof relics[number]) => `<svg viewBox="0 0 24 24" style="color:${light}">
        <title>${name}</title><path fill="#465676" d="${base}"/><path fill="#abbdd0" d="${edge}"/>
        <path fill="currentColor" d="${core}"/><path fill="#132037" d="M11 11h3v3h-3z"/>
        <path fill="currentColor" d="M4 23h16v1H4z"/></svg>`;
export const earnedRelics = (stats:Stats) => {
  const earned=badges(stats);
  return relics.filter(([id])=>earned.has(id));
};

export function shelterWall(stats: Stats) {
  const earned = badges(stats);
  const items = earnedRelics(stats);
  const captions: string[] = items.map(([,name]) => name);
  const pictures = [earned.has('return') && station, stats.records.length >= 6 && city].filter(Boolean);
  if (pictures.length) captions.push(pictures.length === 2 ? 'Снимки станции и верхнего города' : 'Фото с первой эвакуации');
  const equipment = stats.unlockedStarters.length || earned.has('contract');
  if (equipment) captions.push('Ремонтный набор Марка');
  if (stats.records.length) captions.push('Кассеты с найденными записями');
  if (!captions.length) return '';
  return `<details class="shelter-wall"><summary><span>Полка Рифа</span>
    <span class="relic-rack" aria-hidden="true">
      ${pictures.map(src => `<img alt="" src="${src}">`).join('')}
      ${items.map(relicIcon).join('')}
      ${stats.records.length ? '<i class="record-box"></i>' : ''}
      ${equipment ? '<i class="tool-box"></i>' : ''}
    </span></summary>
    <ul>${captions.map(label => `<li>${label}</li>`).join('')}</ul></details>`;
}
