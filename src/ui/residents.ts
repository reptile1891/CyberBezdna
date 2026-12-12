import { residentIds, residents, type ResidentId } from '../game/data/residents';
import type { Stats } from './storage';

export function residentCards(stats:Stats,first?:ResidentId) {
  const ids=residentIds.filter(id=>stats.residents[id]);
  if(!ids.length) return '<p>На карте экспедиции ищи сигнал SOS. Зачисти сектор и поговори с тем, кто звал на помощь. Кира подскажет дорогу наверх.</p>';
  if(first) ids.sort((a,b)=>Number(b===first)-Number(a===first));
  return ids.map(id=>{
    const row=stats.residents[id]!, who=residents[id];
    const invited=row.place==='home';
    const next=who.chapters[row.read];
    const wait=row.nextAt>stats.evacuations+stats.wins;
    const action=!invited ? 'Пригласить в убежище' : next && !wait ? 'Поговорить · '+next.title : '';
    return `<article class="resident-card" data-resident="${id}">
      <img src="${who.portrait}" alt="">
      <div><h3>${who.name} <small>· ${who.role}</small></h3>
        <p>${!invited?'В безопасности на станции' : 'Живёт в убежище · Беседы '+row.read+' из '+who.chapters.length}</p>
        ${action ? `<button class="btn" data-action="${invited?'resident':'invite'}/${id}">${action}</button>` :
          next ? '<small>Новый разговор после следующего успешного возвращения.</small>' : ''}
        ${row.read ? `<details><summary>Вспомнить разговоры</summary>${who.chapters.slice(0,row.read).map((scene,i)=>
          `<button class="btn quiet" data-action="resident/${id}/${i}">${scene.title}</button>`).join('')}</details>` : ''}
      </div>
    </article>`;
  }).join('');
}
