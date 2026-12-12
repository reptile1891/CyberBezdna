import { implants, weapons, type WeaponId, type ImplantId } from '../game/catalog';
import { cyberProfile } from '../game/cybernetics';
import { layouts, type Trial, type Results } from '../game/range';
import { gearIcon } from './gear-art';
import { weaponInfo, implantSynergies } from './gear-info';

const samples:Record<string,Trial>={
  'Разряд':{guns:['nerve','prism'],mods:['arc','relayCoil','loader'],layout:'pack'},
  'Заражение':{guns:['parasite','mono'],mods:['brood','nanospore','wire','hive'],layout:'pack'},
  'Пробой':{guns:['pulse','rail'],mods:['needle','echo','chamber'],layout:'line'},
  'Дроны и ЭМИ':{guns:['collapse','cutter'],mods:['relayDrone','swarm','droneLens','gravityWell','orbitChip','reactor'],layout:'heavy'},
  'Без имплантов':{guns:['shard','grave'],mods:[],layout:'moving'}
};
const options = (values:Record<string,string>,selected:string) => Object.entries(values)
  .map(([id,label])=>`<option value="${id}" ${selected===id?'selected':''}>${label}</option>`).join('');
const arsenal = Object.fromEntries(Object.entries(weapons).map(([id,w])=>[id,w.name+' · '+w.type]));
const families = new Map<string,ImplantId[]>();
for (const id of Object.keys(implants) as ImplantId[]) {
  const {family}=implants[id];
  if (!families.has(family)) families.set(family,[]);
  families.get(family)!.push(id);
}

// Drafts and previous scores live in the current tab only, outside the player's inventory.
export class Workshop {
  draft=structuredClone(samples['Разряд']);
  private sample='Разряд';
  private preview:ImplantId='arc';
  private previous?:string;
  private static readonly limit=12;

  change(key:string,value:string) {
    if (key!=='preview') this.sample='';
    if (key==='sample' && Object.hasOwn(samples,value)) {
      this.sample=value;
      this.draft=structuredClone(samples[value]);
      this.preview=this.draft.mods[0] ?? 'arc';
    }
    if (key==='layout' && Object.hasOwn(layouts,value)) this.draft.layout=value as Trial['layout'];
    if ((key==='0'||key==='1') && Object.hasOwn(weapons,value)) this.draft.guns[Number(key)]=value as WeaponId;
    if (key==='preview' && Object.hasOwn(implants,value)) this.preview=value as ImplantId;
    if (key==='clear') this.draft.mods=[];
    if (key==='toggle' && Object.hasOwn(implants,value)) {
      const mods=this.draft.mods, id=value as ImplantId;
      this.preview=id;
      if (mods.includes(id)) mods.splice(mods.indexOf(id),1);
      else if (mods.length<Workshop.limit) mods.push(id);
    }
  }

  summary(result:Results) {
    return `<div class="range-score">
      <span>Урон<b>${Math.round(result.total)}</b></span><span>Выстрелы<b>${result.shots}</b></span>
      <span>Сбито<b>${result.kills}</b></span><span>Пик за 5 с<b>${result.peak} ед/с</b></span>
    </div>`;
  }

  remember(result:Results,trial:Trial) {
    this.previous=`${trial.guns.map(id=>weapons[id].name).join(' / ')} · ${layouts[trial.layout]} · Пик ${result.peak} ед/с`;
  }

  markup() {
    const {guns,mods,layout}=this.draft;
    const profile=cyberProfile(mods), chosen=new Set(mods);
    const id=this.preview, item=implants[id], installed=chosen.has(id);
    const next=cyberProfile(installed ? mods.filter(other=>other!==id) : [...mods,id]);
    const picks=[...families].map(([family,items])=>`<optgroup label="${family}">${options(
      Object.fromEntries(items.map(key=>[key,(chosen.has(key)?'✓ ':'')+implants[key].name])),id)}</optgroup>`).join('');
    return `<div class="dialog-kicker">МАСТЕРСКАЯ МАРКА · ПРОБНЫЙ КОМПЛЕКТ</div>
      <h2>Стрельбище</h2>
      <p class="range-note">Бесплатно. Голограммы не стреляют в ответ. Тестовые вещи остаются в тире.</p>
      <div class="bench-row">
        <label>Сборка<select data-bench="sample"><option value="" disabled ${this.sample?'':'selected'}>Своя сборка</option>
          ${Object.keys(samples).map(key=>`<option ${this.sample===key?'selected':''}>${key}</option>`).join('')}</select></label>
        <label>Мишени<select data-bench="layout">${options(layouts,layout)}</select></label>
      </div>
      <div class="bench-row">${guns.map((key,i)=>`<article>
        <label class="gear-label">${gearIcon(key,true)}<select aria-label="Оружие ${i+1}" data-bench="${i}">${options(arsenal,key)}</select></label>
        <p>${weapons[key].description}</p>${weaponInfo(key,chosen)}
      </article>`).join('')}</div>
      <section class="bench-tech">
        <div class="bench-title"><strong>Импланты · ${mods.length}/${Workshop.limit}</strong>
          <b>Нагрузка ${profile.load}/${profile.capacity} · ${profile.title}</b></div>
        <div class="bench-chips">${mods.map(key=>`<button data-action="trial-toggle/${key}" aria-label="Снять ${implants[key].name}">${implants[key].name} ×</button>`).join('')}
          ${mods.length?'<button data-action="trial-clear">Снять все</button>':''}</div>
        <div class="bench-pick">${gearIcon('implant-'+id as `implant-${ImplantId}`)}
          <select data-bench="preview" aria-label="Имплант">${picks}</select>
          <button class="btn" data-action="trial-toggle/${id}" ${!installed && mods.length>=Workshop.limit?'disabled':''}>${installed?'Снять':'Установить'}</button>
        </div>
        <p>${item.text}</p>${implantSynergies(id,chosen)}
        <small>${installed?'После снятия':'После установки'} · ${next.load}/${next.capacity} · ${next.title}</small>
      </section>
      ${this.previous?`<p class="range-note">Прошлая серия · ${this.previous}</p>`:''}
      <div class="dialog-actions bench-actions">
        <button class="btn primary" data-action="trial-start">Начать тренировку</button>
        <button class="btn quiet" data-action="close">Назад</button>
      </div>`;
  }
}
