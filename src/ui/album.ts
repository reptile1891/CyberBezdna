import kira from '../art/story/portraits/kira.webp';
import vera from '../art/story/portraits/vera.webp';
import mark from '../art/story/portraits/mark.webp';
import { lineIds, lines, isLine } from '../game/data/metro-lines';
import receiver from '../art/story/intro/receiver.webp';
import workshop from '../art/story/intro/workbench.webp';
import station from '../art/story/intro/station.webp';
import city from '../art/story/intro/city.webp';
import refuge from '../art/shelter/refuge.webp';
import { earnedRelics, relicIcon } from './shelter-wall';
import { badges } from './career';
import type { Stats } from './storage';

export function photos(stats:Stats) {
  const won=badges(stats);
  const pictures=[
    {id:'signal', src:receiver, title:'На частоте Лиды', note:'Я снял показания, чтобы утром проверить частоту. В ту ночь мне так и не удалось уснуть.'},
    {id:'work', src:workshop, title:'Перед выходом', note:'Марк каждый раз просит оставить на столе место для его кружки. Вот доказательство, что хоть раз я его послушался.'}
  ];
  if(won.has('return')) pictures.push({id:'station',src:station,title:'Обратный билет',note:'Первый раз выбрался живым. Руки дрожали так, что из двенадцати кадров получился один.'});
  if(stats.records.length>=6) pictures.push({id:'city',src:city,title:'Город наверху',note:'Нашёл в архиве чей-то снимок из окна. Мы с Лидой спорили, видно ли отсюда нашу крышу. Пожалуй, я проиграл.'});
  if(Object.values(stats.residents).some(row=>row?.place==='home'))
    pictures.push({id:'refuge',src:refuge,title:'Новая смена',note:'Пытался снять всех вместе. Пока выставлял таймер, на пульте загорелся вызов и все разбежались. Зато видно, сколько теперь у нас стульев.'});
  const portraits={kira,vera,mark};
  const notes={
    kira:'Снимал, пока Кира перематывала плёнку. Потом весь вечер слышал, как она стучит карандашом по пульту.',
    vera:'Мы ещё час сидели над расписанием. Утром Вера попросила меня распечатать для неё схему ветки.',
    mark:'Я сказал, что пора обновить цеховую фотографию. Марк даже вымыл руки. А комбинезон, конечно, оставил.'
  };
  for(const id of lineIds) if(stats.errands[id]==='read')
    pictures.push({id,src:portraits[id],title:lines[id].speaker+' · '+lines[id].title,note:notes[id]});
  return pictures;
}

export function pinned(stats:Stats) {
  const all=photos(stats);
  return all.find(p=>p.id===stats.pinnedPhoto) ?? all[0];
}

export function album(stats:Stats,id?:string) {
  const all=photos(stats), current=pinned(stats);
  const item=all.find(p=>p.id===id) ?? current;
  return `<h2>Снимки Рифа</h2><article class="room-photo">
    <img alt="${item.title}" src="${item.src}"><div><strong>${item.title}</strong><p>${item.note}</p>
    <button class="btn quiet" data-action="pin-photo/${item.id}" ${item.id===current.id?'disabled':''}>${item.id===current.id?'На стене':'Повесить на стену'}</button>
    ${isLine(item.id)?`<button class="btn quiet" data-action="replay-job/${item.id}">Вспомнить разговор</button>`:''}</div></article>
    <div class="film-strip">${all.map(p=>`<button data-action="photo/${p.id}" aria-pressed="${p.id===item.id}"><img src="${p.src}" alt="${p.title}"></button>`).join('')}</div>`;
}

const inscriptions={
  warden:'На стекле выцарапано «Смена до шести». Странно думать, что когда-то у поста сидел живой человек.',
  butcher:'Вера велела вынести эту штуку из операционной. Там до сих пор пахнет горелой изоляцией.',
  architect:'Когда Марк впервые подал на него питание, захват сложил из гаек ровный ряд. Пришлось выдернуть провод.',
  matriarch:'Пустая. Вера проверила дважды. Всё равно держу подальше от цветов.',
  chorus:'Прослушал только раз. В конце записи кто-то попросил меня не выключать свет.',
  core:'Даже здесь, за столько этажей оттуда, стрелка компаса медленно поворачивается к кольцу.'
};

export function trophyCase(stats:Stats) {
  const items=earnedRelics(stats);
  return `<h2>Трофеи Рифа · ${items.length} / 6</h2>`+(items.length ?
    items.map(item=>`<article class="room-relic">${relicIcon(item)}<div><strong>${item[1]}</strong><p>${inscriptions[item[0]]}</p></div></article>`).join('') :
    '<p>Марк прикрутил полки сразу к переборке. Сказал, что выдержат даже Смотрителя. После первой победы над боссом здесь появится трофей.</p>');
}
