import { divers, hunters } from '../game/data/outcasts';
import { recorderName } from '../game/data/descent';

// Close-up helmet plates. Same insignia and colours as the field sprites.
const insignia = [
  '<path fill="#fff5ed" d="M12 3h7v1h3v3h-3v2h-7V8H9V5h3z"/><path fill="#ea4260" d="M15 3h2v2h2v2h-2v2h-2V7h-2V5h2z"/>',
  '<path fill="#935030" d="M6 4h19v3h3v4H4V7h2z"/><path fill="#ffd675" d="M7 6h17v2H7zM3 9h26v2H3z"/><path fill="#724533" d="M11 3h2v5h-2zM18 3h2v5h-2z"/>',
  '<path fill="#4a305f" d="M2 14V8h3V5h4V2h6V0h5v2h4v2h2v6h3v12h-2V12h-3V8H10v2H6v5z"/><path fill="#aa74ed" d="M7 6h4V4h5V2h4v2h-4v2h-5v2H7zm0 12h6v2h8v-2h3v4h-3v2h-3v2h-4v-2h-3v-2H7z"/>',
  '<path fill="#829780" d="M5 8h20v3H5zM22 11h5v10h-5zM24 7h3V1h2v9h-5z"/><path fill="#ddffaf" d="M7 8h9v2H7zm19-7h3v2h-3z"/><path fill="#182838" d="M8 16h6v6H8zM17 16h6v6h-6z"/>'
];
const masks = [
  'M3 2h3v3h3v6H6V8H3zm26 0h-3v3h-3v6h3V8h3zM8 16h4v2h2v3h4v-3h2v-2h4v4h-3v3H11v-3H8z',
  'M3 12h26v2H3zm15-5h7v2h2v7h-2v2h-7v-2h-2V9h2zm1 3v5h5v-5zM7 20h2v4H7zm4 0h2v4h-2z',
  'M6 3h7v2H6zM4 5h4v6H4zm16-1h7v5h-3V7h-4zM2 14h10v2H2zm14-4h13v2H16zm-4 9h8v2h-8zm9-2h6v2h-6z',
  'M3 8h4v14H3zm22 0h4v14h-4zM7 18h3v-2h12v2h3v5H7zm4 1v2h10v-2zM9 4h14v2H9z'
];
export function diverPortrait(name: string) {
  if (name === recorderName) return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges">
    <path fill="#101627" d="M0 0h32v32H0z"/>
    <path fill="#667792" d="M6 6h20v2h2v19h-2v2H6v-2H4V8h2zM22 1h2v5h-2z"/>
    <path fill="#293249" d="M6 8h20v18H6z"/><path fill="#0a1120" d="M8 16h16v8H8z"/>
    <path fill="#ffc84e" d="M8 7h3v7H8zM13 7h3v7h-3zM20 10h4v2h-4z"/>
    <path fill="#d4b5ff" d="M9 19h2v2H9zM12 18h2v4h-2zM15 17h2v6h-2zM18 19h2v2h-2zM21 18h2v4h-2z"/>
  </svg>`;
  const i = divers.findIndex(d => d.name === name);
  const j = hunters.findIndex(d => d.name === name);
  if (i < 0 && j < 0) return '';
  const tint = '#' + (divers[i] ?? hunters[j]).tint.toString(16).padStart(6,'0');
  const badge=i>=0 ? insignia[i] : `<path fill="${tint}" fill-rule="evenodd" d="${masks[j]}"/>`;
  return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges">
    <path fill="#0c1525" d="M0 0h32v32H0z"/>
    <path fill="${tint}" opacity=".28" d="M0 4h32v7H0zm0 9h32v2H0zm0 5h32v1H0z"/>
    <path fill="#233048" d="M0 32v-5h4v-2h6v-3H6v-5H4V9h3V6h3V3h12v3h3v4h3v10h-3v3h-4v2h6v2h5v5z"/>
    <path fill="#526381" d="M9 6h3V4h10v2h2v3H9zM5 11h4v7H5zm17 1h5v8h-5zM2 28h6v2H2zm22 0h6v2h-6z"/>
    <path fill="#080d1a" d="M8 10h16v6h-4v2h-8v-2H8zm1 10h13v3h-3v2h-7v-2H9zm-1 6h15v3H8z"/>
    <path fill="${tint}" d="M10 11h12v3h-4v1h-6v-1h-2zm2 10h7v1h-7zm-8 4h5v2H4zm19 0h5v2h-5z"/>
    <path fill="#fff" d="M11 11h5v1h-5zm11-4h2v1h-2z"/>${badge}</svg>`;
}
