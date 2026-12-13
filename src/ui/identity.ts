import roster from '../art/identity/divers.webp';
import station from '../art/title/platform.webp';
import depthArt from '../art/title/depths.webp';
import campArt from '../art/title/camp.webp';
import core from '../art/story/epilogues/core.webp';
import { biomes } from '../game/biomes';
import { depthOf, depths } from '../game/expedition';
import { female, lookNumber, looks, readLook } from '../game/identity';
import type { Stats } from './storage';
import './identity.css';

const lights = ['#7ed8e7','#ff67c2','#ffac53','#a7eb66','#70dbff','#c6abff'];

// Viewports in the approved 1774 × 887 character sheet. Keep the portrait
// and the full figure together so every screen uses exactly the same artwork.
const heads = [
  [5,43,222], [364,44,210], [716,44,214], [1081,43,210], [1434,43,210],
  [13,486,226], [367,487,212], [719,485,221], [1082,487,220], [1431,486,223]
];

export function heroImage(id: number) {
  const look = readLook(id);
  const [x,y,w] = heads[look-1];
  return `<svg class="reef-image" viewBox="${x} ${y} ${w} ${Math.round(w*1.28)}" role="img"
    aria-label="Риф · ${lookNumber(look)}" preserveAspectRatio="xMidYMid slice">
    <image href="${roster}" width="1774" height="887"/></svg>`;
}

// Clip only the standing figure, including the space between the boots.
const silhouettes = [
  '271,53 271,27 280,15 296,11 314,19 310,55 323,57 338,82 348,190 338,205 334,228 329,297 324,307 327,331 344,343 344,355 301,354 295,290 299,209 284,264 276,302 271,308 273,362 247,362 249,306 243,291 254,245 254,208 241,195 235,132 245,78 262,62',
  '631,56 624,30 633,17 651,13 666,24 661,62 679,78 696,191 685,204 679,230 676,296 670,305 674,330 692,341 692,353 648,353 644,286 649,212 632,298 627,306 631,359 606,359 608,303 602,292 612,224 614,207 600,196 592,128 599,80 615,68',
  '986,51 990,28 1003,17 1017,17 1027,33 1024,56 1048,74 1067,148 1067,198 1052,207 1048,297 1041,306 1045,330 1062,342 1062,355 1017,355 1009,293 1013,209 995,296 986,307 990,360 962,360 965,310 956,299 968,228 966,207 948,198 938,134 952,73',
  '1340,43 1341,22 1351,11 1365,10 1376,27 1372,48 1398,68 1415,193 1404,204 1399,248 1393,297 1388,307 1393,331 1411,342 1411,354 1367,352 1362,294 1368,212 1343,299 1338,311 1342,360 1314,360 1316,307 1308,291 1320,245 1324,211 1305,199 1296,128 1309,70',
  '1703,61 1696,31 1711,15 1732,14 1734,27 1728,63 1750,76 1766,197 1755,210 1748,293 1741,304 1748,334 1762,342 1762,354 1722,354 1717,292 1721,211 1702,293 1693,305 1694,359 1669,360 1673,306 1667,294 1684,209 1671,204 1663,146 1674,84',
  '282,506 272,513 263,492 268,466 287,451 299,459 313,461 322,474 315,507 334,523 349,631 339,642 337,709 333,745 334,771 351,784 351,794 312,794 305,727 310,651 288,739 281,751 284,802 259,802 263,746 256,733 267,682 271,642 259,632 256,574 266,521',
  '632,508 625,493 631,474 651,463 667,473 668,493 658,509 679,524 695,632 685,645 679,731 674,747 680,773 695,782 695,795 654,794 649,734 654,650 634,730 627,747 631,801 606,802 609,744 603,732 617,663 617,644 609,632 603,582 614,526',
  '987,505 983,480 998,463 1013,459 1026,471 1025,505 1045,522 1063,632 1052,642 1046,735 1039,749 1044,771 1059,783 1059,795 1017,793 1009,733 1014,651 999,730 988,747 992,801 966,802 969,748 960,735 973,660 970,644 958,632 951,580 968,518',
  '1346,500 1329,490 1324,468 1336,453 1353,448 1363,458 1376,462 1381,478 1376,504 1396,518 1416,627 1404,644 1394,738 1389,749 1394,771 1410,784 1410,794 1369,793 1364,736 1372,653 1347,736 1338,749 1342,801 1317,801 1320,745 1315,733 1329,663 1333,644 1320,631 1314,575 1325,519',
  '1705,505 1695,483 1703,468 1723,458 1743,471 1742,490 1732,505 1750,525 1767,631 1756,642 1746,735 1740,746 1746,773 1761,782 1761,794 1721,794 1716,732 1721,658 1702,737 1695,750 1699,801 1674,801 1678,744 1671,734 1689,644 1680,635 1675,580 1686,523'
];
const centers = [292,644,1003,1356,1715,302,650,1007,1366,1720];

function figure(look: number) {
  const mask = 'diver-editor';
  return `<svg class="reef-figure" viewBox="${centers[look-1]-66} ${female(look)?445:4} 132 362" aria-hidden="true">
    <defs><clipPath id="${mask}"><polygon points="${silhouettes[look-1]}"/></clipPath></defs>
    <image href="${roster}" width="1774" height="887" clip-path="url(#${mask})"/></svg>`;
}

export function selectLook(panel: HTMLElement, id: number) {
  const look = readLook(id);
  for (const control of panel.querySelectorAll<HTMLElement>('[data-look]')) {
    control.setAttribute('aria-pressed',String(Number(control.dataset.look) === look));
  }
  panel.querySelector('.identity-model')!.innerHTML = figure(look)+'<i class="identity-scan"></i>';
  panel.querySelector('.identity-info')!.textContent =
    lookNumber(look) + '  /  ' + (female(look) ? 'Женщина' : 'Мужчина') + '  ·  ' + looks[look-1];
}

export function editor() {
  const options = looks.map((label,i) => {
    const n=i+1;
    return `<button type="button" class="identity-choice" data-action="pick-look" data-look="${n}"
      aria-label="${female(n)?'Женщина':'Мужчина'} ${lookNumber(n)}. ${label}" aria-pressed="${n===1}">
      ${heroImage(n)}<small>${lookNumber(n)}</small></button>`;
  }).join('');
  return `<div class="identity-kit">
    <div class="identity-model">${figure(1)}<i class="identity-scan"></i></div>
    <div class="identity-fields">
      <label class="slot-name">Имя персонажа <input name="player-name" maxlength="16" autocomplete="off" placeholder="Риф"></label>
      <div class="identity-grid" role="group" aria-label="Выбор внешности">${options}</div>
      <div class="identity-info" aria-live="polite">01  /  Мужчина  ·  ${looks[0]}</div>
    </div>
  </div>`;
}

// Sprite origins are registered to the lamp and the line where boots touch
// the platform. This keeps the light and its reflection in the same place.
const origins = [4,394,781,1170,1566,3,394,781,1170,1566];
function camp(look:number) {
  const x = origins[look-1], y = female(look) ? 401 : 8;
  const width = look%5===0 ? 400 : 389;
  // Both the platform and the puddle use the same pose and animation clock.
  return `<div class="camp">
    <div class="camp-spill title-motion"></div>
    <svg class="camp-sprite" viewBox="0 0 389 378" aria-hidden="true">
      <defs>
        <svg id="camp-art" width="389" height="378" viewBox="${x} ${y} ${width} 378" preserveAspectRatio="xMidYMax meet" overflow="hidden">
          <image href="${campArt}" width="1983" height="793"/>
        </svg>
        <clipPath id="camp-base"><path d="M0 200H241L272 170V0H389V378H0Z"/></clipPath>
        <clipPath id="camp-torso"><path d="M0 0H268V178L241 204H0Z"/></clipPath>
        <clipPath id="camp-pack"><path d="M0 0H117L128 91L183 170L389 174V378H0Z"/></clipPath>
        <clipPath id="camp-face"><path d="M97 0H300V178L175 174L121 95Z"/></clipPath>
        <filter id="camp-waves" filterUnits="userSpaceOnUse" x="-4" y="0" width="397" height="378" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".009 .25" numOctaves="1" seed="23" result="wave"/>
          <feDisplacementMap in="SourceGraphic" in2="wave" scale="8" xChannelSelector="R" yChannelSelector="G"/>
          <feColorMatrix values="1.25 0 0 0 0  0 1.25 0 0 0  0 0 1.25 0 0  0 0 0 1 0"/>
        </filter>
        <linearGradient id="camp-fade" x2="0" y2="1">
          <stop stop-color="white" stop-opacity=".94"/>
          <stop offset=".76" stop-color="white" stop-opacity=".84"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <mask id="camp-puddle" maskUnits="userSpaceOnUse" x="0" y="0" width="389" height="378">
          <rect width="389" height="378" fill="url(#camp-fade)"/>
          <path d="M195 0V378" stroke="black" stroke-width="390" stroke-opacity=".48" stroke-dasharray="3 14 2 21 5 17"/>
        </mask>
      </defs>
      <svg class="camp-water" y="371" width="389" height="158" viewBox="0 0 389 378" preserveAspectRatio="none">
        <g mask="url(#camp-puddle)">
          <use href="#camp-pose" transform="translate(0 378) scale(1 -1)" filter="url(#camp-waves)"/>
        </g>
      </svg>
      <g id="camp-pose">
        <use href="#camp-art" clip-path="url(#camp-base)"/>
        <g class="camp-upper title-motion" clip-path="url(#camp-torso)">
          <use href="#camp-art" clip-path="url(#camp-pack)"/>
          <use href="#camp-art" class="camp-head title-motion" clip-path="url(#camp-face)"/>
        </g>
      </g>
    </svg>
    <div class="camp-contact"></div>
    <i class="camp-lantern title-motion"></i><i class="camp-ripple title-motion"></i>
  </div>`;
}

export function refreshTitle(menu: HTMLElement, stats: Stats) {
  const stage = menu.querySelector<HTMLElement>('.title-world')!;
  const depth = Math.max(1,stats.career.deepest,stats.activeRun ? depthOf(stats.activeRun.biome ?? 'metro') : 0);
  const look = readLook(stats.look);
  const id = [depth,look].join('-');
  if (stage.dataset.stageKey === id) return;
  stage.dataset.stageKey = id;
  const place = biomes[depths[depth-1]];
  stage.dataset.biome = depths[depth-1];
  stage.style.setProperty('--glow',lights[depth-1]);
  const slot = depth-2;
  const background = depth===1 || depth===6
    ? `<img class="identity-backdrop" alt="" src="${depth===1?station:core}" fetchpriority="high">`
    : `<svg class="identity-backdrop" viewBox="${slot%2*836+1} ${slot<2?1:472} 834 468" preserveAspectRatio="none">
         <image href="${depthArt}" width="1672" height="941"/></svg>`;
  stage.innerHTML = `<div class="camp-frame">
    ${background}<div class="identity-atmosphere title-motion"></div>
    <div class="identity-ambient title-motion"></div>
    <div class="camp-mist title-motion"></div>${camp(look)}
    <div class="identity-dust">${Array.from({length:14},(_,i)=>
      `<i class="title-motion" style="left:${(i*41+4)%100}%;animation-delay:-${i*.83}s;animation-duration:${6+i%6}s"></i>`).join('')}</div>
    </div><div class="identity-place"><span>${place.depth}</span> ${place.name}</div>`;
}
