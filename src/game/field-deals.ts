import { bond, remember, voices } from './data/contacts';
import type { Run } from './run';
import type { View, FieldChoice } from '../ui/view';
import { weapons, type WeaponId } from './catalog';
import { curses, curseIds, divers, enclaves, hunters, legendIds, type Curse } from './data/outcasts';
import type { Gang } from './data/slum-gear';
import type { Guest, Outing } from './outings';

export const factions = { thorns: 'Шипы', frame: 'Первая рама' };
export interface Services {
  maxHp: () => number;
  heal: (n: number) => void;
  install: (id: Curse) => void;
  equip: (id: WeaponId, slot: number) => void;
  quiet: (n: number) => void;
  commit: (text: string) => void;
}

export class FieldDeals {
  constructor(private run: Run, private view: View, private s: Outing, private services: Services) {}

  private gun(id: WeaponId, take: () => void): FieldChoice {
    const item = weapons[id];
    if (this.run.gunIds.includes(id)) {
      return { label: item.name, detail: 'Уже в снаряжении · пополнить магазин', gun: id, action: () => {
        this.services.equip(id, this.run.selectedSlot);
        take();
        this.services.commit('Магазин пополнен · ' + item.name);
      } };
    }
    return { label: item.name, detail: item.description + ' Сравнить и выбрать слот.', gun: id, action: () => {
      this.view.compareWeapon(id, slot => {
        this.services.equip(id, slot);
        take();
        this.services.commit('Получено · ' + item.name);
      });
    } };
  }

  private tech(index: number, take: () => void): FieldChoice {
    const order = [...curseIds.slice(index), ...curseIds.slice(0, index)];
    const selected = order.find(id => !this.run.implants.has(id));
    if (!selected) return { label: 'Разобрать плату', detail: 'Все технологии уже установлены · +25 кр.', action: () => {
      take();
      this.run.credits += 25;
      this.services.commit('Детали проданы · +25 кр.');
    } };
    const locked = selected === 'secondHeart' && this.services.maxHp() < 58;
    return { label: curses[selected].name, implant: selected, disabled: locked,
      detail: curses[selected].text + (locked ? ' Для операции нужно не меньше 58 макс. HP.' : ''),
      action: () => {
        take();
        this.services.install(selected);
        this.services.commit('Установлено · ' + curses[selected].name);
      } };
  }

  trophy() {
    const s = this.s, hunter = hunters[s.hunter];
    if (!s.trophy || s.trophy.done) return;
    const take = () => { s.trophy!.done = true; };
    const choices=[this.gun(hunter.weapon, take),this.tech(s.hunter,take)];
    if(s.rival && s.rival.gun!==hunter.weapon) choices.unshift(this.gun(s.rival.gun,take));
    this.view.encounter(hunter.name, 'ТРОФЕЙ · ОХОТНИК',
      (s.rival?.escaped ? 'Нашёлся сменный комплект. ' : s.rival ? 'Вот и твой «'+weapons[s.rival.gun].name+'». ' : '')+'Заряда ключа хватит на один замок.',choices);
  }

  guest(g: Guest) {
    const who = divers[g.index], r = this.run;
    if (g.state === 'gone' || g.state === 'ally') return;
    if (g.robbed) {
      r.credits += g.robbed;
      g.robbed = 0;
      g.escape = undefined;
      this.services.commit('Кошелёк у тебя. Сыч больше не полезет в карман.');
    }
    const leave = () => { g.state = 'gone'; };
    if (g.state === 'down') {
      this.view.encounter(who.name, 'ПОГИБШИЙ ДАЙВЕР', 'На браслете погас индикатор пульса. Снаряжение ещё цело.', [
        this.gun(who.gun, leave), { label:'Забрать аптечку', detail:'Оружие останется здесь.', action: () => {
          leave(); r.supplies.medkit++; this.services.commit('Аптечка +1');
        } }
      ]);
      return;
    }
    const city = r.telemetry.city;
    if (!g.met && city) {
      g.familiar = g.call !== 'contact' && !!city.contacts?.includes(g.index);
      remember(city,g.index,0);
    }
    g.met = true;
    const ally = g.index === 0 || g.index === 3;
    const price = bond(city,g.index) < 0 ? 35 : g.call === 'contact' || g.familiar ? 15 : 25;
    const job = r.metro.relays.some(room => room.relay !== 'online') ? 'relay' : 'exit';
    const where = job === 'relay' ? 'у следующего реле' : 'у открытого шлюза спуска';
    const join: FieldChoice = {
      label: ally ? 'Перевязать рану и идти вместе' : 'Нанять для прикрытия',
      detail: (ally ? '−1 аптечка' : '−' + price + ' кр.') + ' · Прикрывает до следующей глубины. ' +
        voices[g.index].task + ' Если напарник выживет, получишь ядро ' + where + '.',
      disabled: ally ? !r.supplies.medkit : r.credits < price,
      action: () => {
        if (ally) r.supplies.medkit--; else r.credits -= price;
        g.state = 'ally'; g.hp = 72; g.job = job;
        remember(city,g.index,1);
        this.services.commit(who.name + ' прикрывает тебя до шлюза');
      }
    };
    const tradeId = ([who.gun, 'pulse', 'prism', 'grave'] as const).find(id => !r.gunIds.includes(id))!;
    const offer = this.gun(tradeId, () => { r.credits -= price; leave(); });
    offer.label += ' · ' + price + ' кр.';
    offer.disabled = r.credits < price;
    const trade: FieldChoice = g.index === 0 ? {
      label:'Купить аптечку · 12 кр.', detail:'Чайка продолжит путь одна.', disabled:r.credits < 12,
      action: () => { r.credits -= 12; r.supplies.medkit++; leave(); this.services.commit('Аптечка +1'); }
    } : g.index === 2 ? {
      label:'Купить запретную технологию · 35 кр.', detail:'Посмотреть цену установки. Списываем кредиты только за принятое предложение.',
      disabled:r.credits < 35, action: () => this.view.encounter('Груз Сыча', 'КОНТРАБАНДА · 35 КР.', 'Обмену не подлежит.',
        [this.tech((r.seed >>> 4) % 4, () => { r.credits -= 35; leave(); })])
    } : offer;
    this.view.encounter(who.name, 'ДАЙВЕР · ' + who.role + ' · ' + r.credits + ' кр.',
      (g.call === 'contact' ? 'Узнаю голос. Спасибо, что ответил на вызов.' : g.familiar ? who.again : who.line) + (ally ? ' Руку задело. Поможешь с перевязкой?' : ' Выбирай, потом ухожу.'), [join, trade],who.name);
  }

  side(gang?: Gang) {
    const rep = this.s.rep;
    for (const id of ['frame','thorns'] as const) {
      rep[id] = Math.max(-2, Math.min(2, rep[id] + (gang === id ? 1 : -1)));
    }
    if (this.run.telemetry.city) this.run.telemetry.city.rep = { ...rep };
    return this.relations();
  }
  private relations() {
    const level = (value: number) => value > 0 ? 'доверяют' : value < 0 ? 'объявили охоту' : 'нейтральны';
    return 'Шипы · ' + level(this.s.rep.thorns) + ' / Первая рама · ' + level(this.s.rep.frame);
  }
  post() {
    const p = this.s.post!, r = this.run;
    const list: FieldChoice[] = [];
    if (!p.sided) for (const id of ['frame','thorns'] as const) {
      list.push({ label:'Передать маршрут · ' + factions[id], detail:'Доверие +1, у соперника −1. При вражде жди засаду. Можно уйти, сохранив нейтралитет.',
        action: () => {
          p.sided = true;
          this.services.commit(this.side(id));
          this.post();
        } });
    }
    const friends = this.s.rep.frame > 0 || this.s.rep.thorns > 0;
    if (friends && !p.rested) list.push({ label:'Перевязка на посту', detail:'Один раз · лечение до 30 HP и −15 угрозы. Бесплатно.',
      action: () => { p.rested = true; this.services.heal(30); this.services.quiet(15); this.services.commit('Свои прикрыли отход'); } });
    if (friends && !p.bought) {
      const stock = this.s.rep.frame > 0 ? ['boomer','hornet','pulse'] as const : ['mono','prism','grave'] as const;
      const gun = this.gun(stock.find(id => !r.gunIds.includes(id))!, () => { p.bought = true; r.credits -= 18; });
      gun.label += ' · 18 кр.'; gun.disabled = r.credits < 18;
      list.push(gun);
    }
    this.view.encounter('Перевалочный пост', 'ТРУЩОБЫ · ' + r.credits + ' КР.', this.relations() +
      '. Доверие открывает перевязочную и оружейную лавку. За постом патрули стреляют без разбора.', list);
  }

  cache(step = 0) {
    const c = this.s.cache!;
    if (c.done) return;
    const place = enclaves[c.index], r = this.run;
    const take = () => { c.done = true; };
    let story = place.story;
    let list: FieldChoice[];
    if (place.art === 'platform') list = [this.gun(legendIds[c.prize], take)];
    else if (place.art === 'morgue') list = [this.tech(c.prize, take)];
    else if (place.art === 'arcade') {
      const code = ['◀ ▲ ▶','▶ ◀ ▲','▲ ▶ ▲','◀ ▶ ◀'][c.prize].split(' ');
      story = (step ? 'Совпало · ' + step + '/3' : story + ' ' + place.reward) + ' · ' + code.join(' ');
      list = ['◀','▲','▶'].map(key => ({ label:key, detail:'Нажать', action: () => {
        if (code[step] !== key) { this.services.commit('Неверно. Начни комбинацию сначала.'); return; }
        if (step < 2) { this.cache(step + 1); return; }
        take(); r.credits += 45; this.services.commit('Рекорд побит · +45 кр.');
      } }));
    } else list = [{ label:place.reward, detail:'Забрать', action: () => {
      take();
      if (place.art === 'flat') r.cores += 3;
      if (place.art === 'radio') { r.cores += 2; this.services.quiet(25); }
      if (place.art === 'bunk') { r.supplies.medkit++; r.supplies.jammer++; }
      this.services.commit(place.reward);
    } }];
    this.view.encounter(place.name, 'ЗА ТАЙНЫМ ПРОХОДОМ', story, list);
  }
}
