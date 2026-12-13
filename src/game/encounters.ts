import { places } from './data/places';
import { weapons, enemies } from './catalog';
import { residents, type Destination } from './data/residents';
import { bond, remember, voices } from './data/contacts';
import type Phaser from 'phaser';
import type { Run } from './run';
import type { View } from '../ui/view';
import type { Audio } from './audio';
import type { Effects } from './fx';
import type { Enemy, EnemyForce } from './enemies';
import type { Projectiles } from './combat';
import type { Point, Room } from './world';
import { inRoom } from './world';
import { animate } from './animation';
import { facingOctant } from './enemy-art';
import { blocked, canSee, move } from './motion';
import { divers, enclaves, hunters, warrants } from './data/outcasts';
import { factions, FieldDeals, type Services } from './field-deals';
import { gap, type Guest, type Outing, type Site } from './outings';

interface Hooks extends Services {
  safeToTalk: () => boolean;
  view: View; audio: Audio; fx: Effects; force: EnemyForce; shots: Projectiles;
  seen: (p: Point) => boolean;
  hit: () => void;
  alarm: (n:number) => void;
  evacuate: () => void;
}

type Image = Phaser.GameObjects.Image;
const amber = 0xffc460;
const mint = 0x62ffcf;

export class Encounters {
  readonly deals: FieldDeals;
  private body?: Image;
  private legs?: Image;
  private gun?: Image;
  private mark: Phaser.GameObjects.Graphics;
  private decor: Phaser.GameObjects.Graphics;
  private tag?: Phaser.GameObjects.Text;
  private door?: { image:Image; tag:Phaser.GameObjects.Text; room:Room };
  private hunterGun:Image;
  private hunterTag: Phaser.GameObjects.Text;
  private props: { image: Image; site: Site; label: string; done: () => boolean; action: () => void }[] = [];
  private cautioned = false;
  private aim = 0;
  private stride = 0;
  private lastShot = -2;
  private hitUntil = 0;
  private room: Room;
  private beaconRoom?: Room;
  private survivor?: {room:Room; body:Image; tag:Phaser.GameObjects.Text};
  private nextWave = 0;
  private nextAlarm = 0;


  constructor(private r: Run, readonly state: Outing, private h: Hooks) {
    this.deals = new FieldDeals(r, h.view, state, h);
    this.room = r.metro.entry;
    this.mark = r.add.graphics().setDepth(14);
    this.decor = r.add.graphics().setDepth(5.8);
    const label = (name: string, color: string) => r.add.text(0,0,name, {
      fontFamily:'monospace', fontSize:'15px', fontStyle:'bold', color, stroke:'#090a19',strokeThickness:3
    }).setScale(.5).setOrigin(.5,1).setDepth(15).setVisible(false);
    const { guest, cache, post, rescue } = state;
    if (rescue && !rescue.destination && !h.view.stats.residents[rescue.id]) {
      const room=r.metro.rooms.find(r=>r.id===rescue.roomId);
      const who=residents[rescue.id];
      if(room) {
        room.rescue=who.name;
        const body=r.add.image(rescue.x,rescue.y+5,'home-residents',who.frame)
          .setOrigin(.5,1).setDisplaySize(22.5,30).setDepth(9).setVisible(false);
        this.survivor={room,body,tag:label(who.name,'#ffcb71').setPosition(rescue.x,rescue.y-26)};
      }
    }
    if (guest) {
      const who = divers[guest.index];
      this.body = r.add.image(0,0,'metro-pilot-diver','diver-body-0-idle/0').setScale(.5).setDepth(10).setVisible(false);
      this.legs = r.add.image(0,0,'metro-pilot-diver','diver-legs-0-idle/0').setScale(.5).setDepth(9).setTint(who.tint).setVisible(false);
      this.gun = r.add.image(0,0,'gear',who.gun).setScale(.42).setDepth(11).setVisible(false);
      this.tag = label(who.name, '#aaffdc');
      this.beaconRoom = r.metro.rooms.find(room=>room.id===guest.roomId);
      if (this.beaconRoom && guest.state === 'waiting' && !guest.met && (guest.call === 'marked' || guest.call === 'contact'))
        this.beaconRoom.beacon = who.name;
    }
    const hunter=hunters[state.hunter], gun=state.rival?.gun ?? hunter.weapon;
    this.hunterTag = label(hunter.name+(state.rival?' · '+weapons[gun].name:''), '#ffb58a');
    this.hunterGun = r.add.image(0,0,'gear',gun).setDepth(12).setScale(.36).setVisible(false);
    const link=state.landmark;
    if(link) {
      const room=r.metro.rooms.find(room=>room.id===link.roomId);
      if(room) {
        const place=places[link.id];
        const image=r.add.image(link.x,link.y-8,'passages',place.frame).setDisplaySize(48,27).setDepth(5).setOrigin(.5,1).setVisible(false);
        if(r.surveyed(link)) room.landmark=place.name;
        this.door={room,image,tag:label(place.name,'#ffe5b4').setPosition(link.x,link.y-35)};
      }
    }
    if (cache) {
      const place = enclaves[cache.index];
      r.metro.secret.name = place.name;
      this.prop(cache, place.art, place.name, () => cache.done, () => this.deals.cache());
    }
    if (post) this.prop(post, 'post', 'Перевалочный пост', () => false, () => this.deals.post());
    if (state.trophy) this.pack(state.trophy);
  }

  private prop(site: Site, art: string, label: string, done: () => boolean, action: () => void) {
    const image = this.r.add.image(site.x, site.y, 'gear', 'hide-' + art)
      .setScale(blocked(this.r.metro,site.x,site.y,16) ? .65 : .88).setDepth(6).setVisible(false);
    this.props.push({ image, site, label, done, action });
  }
  private pack(trophy: Site) {
    this.prop(trophy, 'pack', 'Трофей · ' + hunters[this.state.hunter].name, () => !!this.state.trophy?.done, () => this.deals.trophy());
  }

  get assignment() {
    const g = this.state.guest;
    if (!g || g.state !== 'ally' || !g.job) return '';
    const where = g.job === 'relay' ? 'Включи реле' : 'Открой шлюз спуска';
    return divers[g.index].name + ' · ' + (g.job === 'done' ? 'Задание выполнено. Получено ядро.' :
      voices[g.index].task + ' ' + where + ', пока напарник жив. Награда — ядро.');
  }

  get pending() {
    const g = this.state.guest;
    return g?.state === 'waiting' && !g.met && !g.robbed && g.call === 'pending';
  }

  hail() {
    const site=this.state.rescue;
    if(this.survivor && site && !site.called && !site.destination && !this.pending) {
      const who=residents[site.id];
      if(this.h.view.broadcast([who.name,who.call+' Ищи отметку SOS.'])) site.called=true;
      return;
    }
    const g = this.state.guest;
    if (g && g.state === 'waiting' && !g.call && !g.met && !g.robbed && !this.body?.visible &&
        this.h.view.broadcast(['Кира','Риф, ловлю слабый сигнал с аварийного маяка дайвера. Будешь проверять?'])) g.call = 'pending';
  }

  answer() {
    const g = this.state.guest;
    if (!g || !this.pending) return;
    const who = divers[g.index], room = this.beaconRoom;
    if (!room) return;
    const decide = (answer: Guest['call']) => {
      if (!this.pending) return;
      g.call = answer;
      const city = this.r.telemetry.city;
      if (answer === 'sold') {
        this.r.credits += 15;
        remember(city,g.index,-2);
        this.h.commit('Переданы координаты · +15 кр. · Дайвер знает твой позывной');
        return;
      }
      if (answer === 'declined') {
        this.h.commit('Вызов отклонён');
        return;
      }
      room.beacon = who.name;
      this.h.view.updateMap();
      if (answer === 'contact') {
        remember(city,g.index,0);
        this.h.view.transmit([who.name,voices[g.index].reply]);
      } else this.h.view.transmit(['Кира','Отметила источник на карте. Жив ли там кто-нибудь, сказать не могу.']);
      this.h.commit('Аварийный маяк · Ищи знак «!» на карте');
    };
    this.h.view.encounter('Слабый сигнал','ЭФИР · АВАРИЙНАЯ ЧАСТОТА',
      'Сигнал то появляется, то пропадает. Могу сразу дать тебе координаты или попробую вызвать дайвера по открытому каналу.', [
      {label:'Передай координаты',detail:'Тихо отметить сектор на карте.',action:()=>decide('marked')},
      {label:'Попробуй связаться',detail:'Метка и знакомство до встречи. Охрана услышит передачу · +8 угрозы.',
        action:()=>{ this.h.alarm(8); decide('contact'); }},
      {label:'Продать сигнал охотникам',detail:'+15 кр. Дайвер может выдать тебя патрулю.',action:()=>decide('sold')},
      {label:'Сейчас слишком опасно',detail:'Отклонить вызов. Встретиться по пути всё ещё можно.',action:()=>decide('declined')}
    ],'Кира');
  }

  complete(job: 'relay'|'exit') {
    const g = this.state.guest;
    if (!g || g.state !== 'ally' || g.job !== job) return false;
    g.job = 'done';
    remember(this.r.telemetry.city,g.index,1);
    this.r.cores++;
    this.h.view.transmit([divers[g.index].name,voices[g.index].done]);
    return true;
  }

  private rescue() {
    const site=this.state.rescue, actor=this.survivor;
    if(!site || !actor || site.destination) return;
    if(!actor.room.cleared || !this.h.safeToTalk()) {
      this.h.view.notice('Сначала устрани угрозу в секторе.');
      return;
    }
    const who=residents[site.id];
    const send=(destination:Destination)=>{
      if(site.destination) return;
      site.destination=destination;
      delete actor.room.rescue;
      actor.body.setVisible(false);
      actor.tag.setVisible(false);
      this.survivor=undefined;
      this.h.commit(who.name+' · '+(destination==='home' ? 'Ждёт тебя в убежище' : 'В безопасности на станции'));
      this.h.view.updateMap();
      this.h.view.transmit([who.name,who.arrival]);
    };
    this.h.view.encounter(who.name,'СИГНАЛ SOS · '+who.role,who.request,[
      {label:'Позвать в убежище',detail:'Кира выведет по служебному ходу. Встретитесь дома за столом дайверов.',action:()=>send('home')},
      {label:'Проводить на станцию',detail:'Проводник встретит у выхода. Пригласить к себе можно позже за столом дайверов.',action:()=>send('station')}
    ],who.name);
  }

  nearby() {
    const g = this.state.guest;
    const reachable = (p: Point) => gap(this.r.player, p) < 30 && canSee(this.r.metro, this.r.player, p);
    const site=this.state.rescue;
    if (site && this.survivor?.tag.visible && reachable(site)) {
      const ready=this.survivor.room.cleared && this.h.safeToTalk();
      return {distance:gap(site,this.r.player), label:'SOS · '+residents[site.id].name,ready,
        detail:ready ? 'Помочь выбраться' : 'Устрани угрозу в секторе',action:()=>this.rescue()};
    }
    const link=this.state.landmark;
    if(link && this.door?.image.visible && reachable(link)) {
      const ready=this.door.room.cleared && this.h.safeToTalk();
      return {distance:gap(link,this.r.player),label:places[link.id].name,ready,
        detail:ready ? (link.done ? 'Вернуться за шлюз' : 'Войти за шлюз') : 'Блокировка · зачисти подход',
        action:()=>{if(ready) this.r.enterPassage();}};
    }
    if (g && (g.state === 'waiting' || g.state === 'down') && this.body?.visible && reachable(g)) {
      return { distance: gap(g,this.r.player), label: g.robbed ? 'Вернуть ' + g.robbed + ' кр.' : divers[g.index].name, ready:true,
        detail: g.state === 'down' ? 'Проверить снаряжение' : 'Другой дайвер · поговорить', action: () => this.deals.guest(g) };
    }
    for (const prop of this.props) {
      if (prop.image.visible && !prop.done() && reachable(prop.site))
        return { distance:gap(prop.site,this.r.player), label:prop.label, ready:true, detail:'Осмотреть', action:prop.action };
    }
  }

  get target() {
    const g = this.state.guest;
    return g && g.hp > 0 && this.body?.visible && !this.room.safe && (g.state === 'ally' || g.state === 'waiting') ? g : undefined;
  }
  wound(amount: number) {
    const g = this.target;
    if (!g || this.hitUntil > this.r.elapsed) return;
    this.hitUntil = this.r.elapsed + .35;
    g.hp = Math.max(0, g.hp - amount);
    this.h.fx.burst(g, divers[g.index].tint, 4, 48);
    if (!g.hp) {
      const city=this.r.telemetry.city;
      if (g.state === 'ally') remember(city,g.index,-1);
      if (city?.contacts) city.contacts = city.contacts.filter(i=>i!==g.index);
      g.state = 'down';
      this.h.view.notice(divers[g.index].name + ' · Пульса нет. Проверь снаряжение.');
      this.h.audio.at('hit-flesh', g);
    }
  }

  private walk(g: Guest, dt: number) {
    const { player, metro } = this.r;
    const ally = g.state === 'ally';
    const fleeing = !!g.robbed && g.state === 'waiting';
    if (!ally && !fleeing) return;
    let goal: Point = player;
    if (ally) {
      if (canSee(metro, g, player)) {
        if (gap(player, g) < 36) return;
      } else {
        goal = this.h.force.followPlayer(g, player, this.r.elapsed) ?? player;
      }
    }
    let a = Math.atan2(goal.y - g.y, goal.x - g.x) + (fleeing ? Math.PI : 0);
    const before = { x:g.x, y:g.y };
    const step = Math.min(gap(goal,g), dt * (fleeing ? 70 : 124));
    move(metro, g, Math.cos(a)*step, Math.sin(a)*step, 6);
    if (gap(before,g) < .01 && ally) {
      const turn = this.h.force.followPlayer(g, player, this.r.elapsed);
      if (turn) {
        a = Math.atan2(turn.y - g.y, turn.x - g.x);
        move(metro, g, Math.cos(a)*step, Math.sin(a)*step, 6);
      }
    }
    if (gap(before,g) < .01) return;
    if (inRoom(this.room, g.x, g.y)) g.roomId = this.room.id;
    this.stride += gap(before,g) / 42;
    return a;
  }

  private diver(g: Guest, dt: number) {
    const { elapsed, player, metro } = this.r;
    const who = divers[g.index];
    const down = g.state === 'down';
    const moving = this.walk(g, dt);
    const seen = this.h.seen(g);
    this.body!.setVisible(seen);
    this.tag!.setVisible(seen && g.state !== 'gone');
    this.legs!.setVisible(seen && !down && g.state !== 'gone');
    this.gun!.setVisible(seen && g.state !== 'gone');
    if (g.state === 'gone') {
      this.body!.setVisible(seen && g.hp === 0);
      if (!g.hp) this.body!.setFrame('diver-down/6').setPosition(g.x,g.y).setDepth(5);
      return;
    }
    if (g.escape && elapsed > g.escape && !down) {
      g.state = 'gone';
      this.h.view.notice('Сыч скрылся с добычей');
      return;
    }
    if (!seen) return;
    this.body!.setPosition(g.x,g.y).setTint(this.hitUntil > elapsed ? 0xff7685 : who.tint);
    this.tag!.setPosition(g.x,g.y-18);
    if (down) {
      this.body!.setFrame('diver-down/6').setDepth(5);
      this.gun!.setPosition(g.x+7,g.y+5).setAngle(22);
      this.beacon(g, amber);
      return;
    }
    if (g.state === 'waiting' && !g.betrayed && (g.call === 'sold' || bond(this.r.telemetry.city,g.index) < 0)) {
      g.betrayed = true;
      this.h.alarm(25);
      this.h.view.transmit([who.name,voices[g.index].hostile],'urgent');
      this.h.commit('Патруль получил твою частоту · +25 угрозы');
    }
    const thief = g.index === 2 && g.call !== 'contact' && bond(this.r.telemetry.city,g.index) < 1;
    if (!this.cautioned && thief && !g.met && !g.robbed && gap(player,g) < 108) {
      this.cautioned = true;
      this.h.view.notice('Сыч тянется к кошельку. Заговори с ним с расстояния.');
    }
    if (thief && !g.met && !g.robbed && this.r.credits && gap(player,g) < 16 && canSee(metro,g,player)) {
      g.robbed = Math.min(15, this.r.credits);
      this.r.credits -= g.robbed;
      g.escape = elapsed + 6;
      this.h.view.notice('Сыч стащил ' + g.robbed + ' кр. · Догони и взаимодействуй!');
      this.h.audio.play('threat');
    }
    const target = !g.robbed && !this.room.safe && this.h.force.active.find(e =>
      e.hp > 0 && (e.room.kind === 'combat' || g.state === 'ally' && this.room.kind === 'boss') && gap(g,e) < 159 && canSee(metro,g,e));
    if (g.state==='waiting' && !g.met && !g.betrayed && !thief && !g.robbed) {
      if (target && !g.distress) {
        g.distress=true;
        this.h.view.transmit([who.name,'Риф, меня прижали! Я отвлеку их, попробуй зайти сбоку.']);
      } else if (g.distress && !g.aided && this.room.id===g.roomId && this.room.cleared && !this.h.shots.hasHostile) {
        g.aided=true;
        remember(this.r.telemetry.city,g.index,1);
        this.h.view.transmit([who.name,'Спасибо, что не прошёл мимо. Если ещё встретимся, прикрою.']);
        this.h.view.saveActive();
      }
    }
    const look = target || player;
    this.aim = Math.atan2(look.y - g.y, look.x - g.x);
    if (target && elapsed >= g.ready) {
      const period = [.96,1.15,.42,.8][g.index];
      g.ready = elapsed + period; this.lastShot = elapsed;
      for (const offset of g.index === 1 ? [-.16,0,.16] : [0]) this.h.shots.spawn(g, {
        angle:this.aim+offset, range:170, speed:340, damage:[17,8,7,12][g.index], tint:who.tint,
        pierce:Number(g.index === 0), bounce:Number(g.index === 3), secondary:'support'
      });
      this.h.audio.at(`gun-${who.gun}`, g, 1.12);
    }
    const legs = moving === undefined ? 'idle' : 'run';
    const firing = elapsed - this.lastShot < .13;
    animate(this.legs!.setPosition(g.x,g.y), 'diver-legs-' + facingOctant(moving ?? this.aim) + '-' + legs,
      moving === undefined ? elapsed : this.stride, true, true);
    animate(this.body!, 'diver-body-' + facingOctant(this.aim) + '-' + (firing ? 'shoot' : legs),
      firing ? (elapsed - this.lastShot)/.13 : elapsed, !firing, true);
    const reach = firing ? 8 : 10;
    this.gun!.setPosition(g.x+Math.cos(this.aim)*reach,g.y+Math.sin(this.aim)*reach)
      .setRotation(this.aim).setFlipY(Math.cos(this.aim)<0);
    this.mark.fillStyle(0x12112a).fillRect(g.x-9,g.y-17,18,2)
      .fillStyle(g.robbed ? amber : mint).fillRect(g.x-9,g.y-17,18*g.hp/72,2);
    const x = Math.round(g.x), y = Math.round(g.y) - 4;
    this.mark.fillStyle(who.tint);
    if (g.index === 0) this.mark.fillRect(x-2,y,5,1).fillRect(x,y-2,1,5);
    if (g.index === 1) this.mark.fillRect(x-5,y-2,3,2).fillRect(x+3,y-2,3,2);
    if (g.index === 2) this.mark.fillTriangle(x-3,y,x+3,y,x-1,y+5);
    if (g.index === 3) this.mark.fillRect(x-4,y-2,8,1).fillRect(x+3,y-5,1,4);
    if (g.state === 'waiting') this.beacon(g, g.robbed ? amber : mint, 32);
  }

  private details(place: Site) {
    const { x, y } = place;
    const cache = this.state.cache;
    const art = cache === place ? enclaves[cache.index].art : 'post';
    const ink = this.decor;
    const light = art === 'flat' || art === 'bunk' ? amber : art === 'arcade' ? 0xff63aa : mint;
    const phase = this.r.elapsed * 3;
    ink.fillStyle(0x08091b,.77).fillEllipse(x,y+7,35,8,12)
      .fillStyle(light, .09 + .035*Math.sin(phase)).fillEllipse(x,y+6,42,19,12);
    if (art === 'flat') {
      // A faded rug under the family sofa.
      ink.fillStyle(0x632f47).fillRect(x-15,y,29,15).lineStyle(1,0xc17a5b).strokeRect(x-13,y+1,25,12);
      for (let i=0; i<6; i++) ink.fillStyle(0xe0b494).fillRect(x-10+i*4,y+14,2,2);
    } else if (art === 'radio' || art === 'arcade') {
      for (let i=0; i<7; i++) {
        const height = 3 + Math.round(2*Math.sin(phase*2+i));
        ink.fillStyle(i%2 ? light : 0x9b86ff,.72).fillRect(x-10+i*3,y+14-height,2,height);
      }
    } else if (art === 'platform') {
      for (let i=-3; i<=3; i++) ink.fillStyle(amber,.75).fillRect(x+5*i,y+11,3,2);
    } else if (art === 'morgue') {
      ink.lineStyle(1,mint).strokePoints([{x:x-12,y:y+12},{x:x-4,y:y+12},{x:x-1,y:y+10},
        {x:x+2,y:y+14},{x:x+4,y:y+12},{x:x+11,y:y+12}]);
    } else if (art === 'bunk') {
      ink.fillStyle(amber,.2).fillCircle(x+13,y+1,7+Math.sin(phase));
    }
  }

  private beacon(at: Point, color: number, height = 18) {
    const x = Math.round(at.x), y = Math.round(at.y - height + Math.sin(this.r.elapsed*3));
    this.mark.fillStyle(0x141229).fillCircle(x,y,5).lineStyle(1,color).strokeCircle(x,y,5)
      .fillStyle(color).fillRect(x-1,y-3,2,3).fillRect(x-1,y+1,2,2);
  }

  private call(text: string) {
    this.h.view.transmit(['Кира', text], 'urgent');
    this.h.audio.play('threat');
  }

  private pursuit(threat: number, dt=0) {
    const s = this.state, h = this.h, room = this.room;
    const { player, elapsed, metro } = this.r;
    const hunter = hunters[s.hunter];
    const contract=warrants[s.hunter];
    const threshold=s.rival ? 40 : 70;
    this.hunterGun.setVisible(false);
    this.hunterTag.setVisible(false);
    if (s.hunterId !== undefined && !s.trophy && !s.escaped) {
      // Only a new hunter can withdraw. The rematch always has a decisive outcome.
      if (s.withdrawAt!==undefined && elapsed>=s.withdrawAt) {
        const unit=h.force.withdraw(s.hunterId);
        delete s.withdrawAt;
        if (unit && this.r.telemetry.city) {
          s.escaped=true;
          this.r.telemetry.city.rival={index:s.hunter,biome:metro.biome,gun:contract.gun,escaped:true,meetings:1};
          if(h.seen(unit)) h.fx.burst(unit,hunter.tint,12,75);
          h.view.notice(hunter.name+' · Уход на тросе. Новая встреча при угрозе 40');
          h.view.saveActive();
        }
      }
      const e = h.force.active.find(unit => unit.id === s.hunterId && unit.hp > 0);
      if (e && e.sprite.visible && h.seen(e)) {
        if (!s.rival && !this.r.telemetry.city?.rival && this.r.telemetry.city && s.withdrawAt===undefined &&
            e.hp <= enemies[e.kind].hp*.53 && e.state!=='attack' && e.state!=='windup') {
          s.withdrawAt=elapsed+2.7;
          h.view.transmit([hunter.name,contract.flee],'urgent');
          h.audio.at('door',e,1.3);
        }
        if (s.withdrawAt!==undefined) {
          const left=s.withdrawAt-elapsed;
          // Reuse recovery, so a wounded hunter can be interrupted by a lethal hit.
          e.state='recover';
          e.until=s.withdrawAt;
          const away=Math.atan2(e.y-player.y,e.x-player.x);
          if(left>1) move(metro,e,Math.cos(away)*dt*33,Math.sin(away)*dt*33,e.radius);
          this.mark.lineStyle(1,hunter.tint,.92).strokeCircle(e.x,e.y,9+left*4)
            .lineBetween(e.x,e.y-5,e.x,e.y-9-Math.min(39,(2.7-left)*46));
          this.hunterTag.setText('Отход · '+Math.ceil(left)+' с');
        }
        this.hunterTag.setVisible(true).setPosition(e.x, e.y-e.radius-10);
        const x = Math.round(e.x), y = Math.round(e.y), w = e.radius + 3;
        this.mark.lineStyle(1,hunter.tint,.88).strokeCircle(x,y,w);
        // Distinct chevrons, independent of facing or hit flash.
        for (const sign of [-1,1]) {
          this.mark.fillStyle(hunter.tint).fillTriangle(x+sign*(w+4),y-6,x+sign*w,y-2,x+sign*(w+4),y+1);
          this.mark.fillStyle(0x261533).fillRect(x+sign*w-1,y-4,2,2);
        }
        const aim=Math.atan2(player.y-y,player.x-x);
        this.hunterGun.setVisible(true).setPosition(x+Math.cos(aim)*w*.67,y+Math.sin(aim)*w*.67)
          .setRotation(aim).setFlipY(player.x<x);
        // Keep stolen weapons on the slower, hostile projectile scale.
        const gun=s.rival && weapons[s.rival.gun];
        const pattern=gun ? (gun.pellets>1 ? [-.32,0,.32] : gun.interval<.17 ? [-.11,.11] : [0]) :
          [[-.32,.32],[0],[-.2,.2],[-.42,0,.42]][s.hunter];
        if (s.withdrawAt===undefined && room.kind === 'combat' && !room.safe && elapsed >= (s.hunterFire ?? 0) && gap(e,player) < 142 &&
            gap(e,player) > 46 && canSee(metro,e,player) && (e.silencedUntil ?? 0) <= elapsed) {
          s.hunterFire = elapsed + (gun ? 3.4+Math.min(gun.interval*3,2) : [3.8,4.6,4.5,5.3][s.hunter]);
          for(const side of pattern) h.shots.spawn(e,{ angle:aim+side, ownerId:e.id, shooter:e.kind,
            range:gun ? Math.min(205,gun.range) : 170, speed:pattern.length===1 ? 133 : 91,
            damage:pattern.length===1 ? 11 : 7, tint:0xff794d, hostile:true, gang:e.gang,
            bounce:gun ? Math.min(1,gun.bounce) : s.hunter===2 ? 1 : 0, large:pattern.length===1 });
          h.audio.at('electric',e);
        }
      }
    }
    if (room.kind !== 'combat' || room.safe || room.cleared || !inRoom(room, player.x, player.y) || !h.force.alive) {
      s.wave = undefined;
      return;
    }
    if (s.wave) {
      const wave = s.wave;
      if (wave.roomId !== room.id || (!wave.gang && threat < threshold)) { s.wave = undefined; return; }
      this.mark.lineStyle(1,amber,.8).strokeCircle(wave.x,wave.y,17);
      if (elapsed < wave.when) return;
      s.wave = undefined;
      this.nextWave = elapsed + 5;
      if (gap(wave, player) < 46 || h.force.alive >= 8) return;
      const kind = wave.gang ? wave.gang === 'frame' ? 'bandit' : 'samurai' : hunter.kind;
      const [id] = h.force.deploy([wave],[kind],!wave.gang);
      if (id === undefined) return;
      if (wave.gang) s.pursuit = wave.gang;
      else {
        s.hunterId = id;
        s.hunterFire = elapsed + 2.5;
        const rival=this.r.telemetry.city?.rival;
        if(s.rival && rival) rival.meetings=(rival.meetings ?? 1)+1;
        h.view.transmit([hunter.name, s.rival ? contract.again : contract.hail]);
      }
      h.audio.play('reinforce');
      return;
    }
    if (elapsed < this.nextWave || h.force.alive >= 7) return;
    const hunt = s.hunterId === undefined && threat >= threshold;
    const gang = !s.pursuit && metro.biome === 'slums' && !hunt ?
      (['frame','thorns'] as const).find(id => s.rep[id] < 0) : undefined;
    if (!hunt && !gang) return;
    const point = room.spawns.find(p => gap(p,player) > 72 && !blocked(metro,p.x,p.y,13) &&
      h.force.active.every(e => e.hp <= 0 || gap(e,p) > e.radius + 14));
    this.nextWave = elapsed + 2.5;
    if (!point) return;
    s.wave = { x:point.x, y:point.y, roomId:room.id, when:elapsed+2.35, gang };
    this.call(gang ? factions[gang] + ' выслали патруль по твою душу.' :
      s.rival?.escaped ? 'Опять '+hunter.name+'. Новое оружие — '+weapons[s.rival.gun].name+'. '+hunter.warning :
      s.rival ? 'Снова '+hunter.name+'. Узнаёшь свой «'+weapons[s.rival.gun].name+'»? '+hunter.warning :
      'За тебя назначили награду. На хвосте ' + hunter.name + '. ' + hunter.warning);
    h.fx.field(point, amber, 18, 2.35, true);
  }

  slain(e: Enemy) {
    if (e.id !== this.state.hunterId || this.state.trophy || this.state.escaped) return;
    delete this.state.withdrawAt;
    this.h.view.transmit([hunters[this.state.hunter].name,warrants[this.state.hunter].last]);
    const room = this.r.metro.rooms.find(room => inRoom(room,e.x,e.y)) ?? this.room;
    if (this.state.rival && this.r.telemetry.city) delete this.r.telemetry.city.rival;
    this.state.trophy = { x:e.x, y:e.y, roomId:room.id, done:false };
    this.pack(this.state.trophy);
    this.h.view.notice('Охотник повержен · Забери трофей');
  }

  startEvac(p: Point) {
    this.state.evacuation = { x:p.x, y:p.y, end:this.r.elapsed+12, next:this.r.elapsed+2 };
    this.call('Шлюз под обстрелом! Уходи с меток и возвращайся к двери.');
    this.h.view.saveActive();
  }

  get timer() {
    const ev = this.state.evacuation;
    if (!ev) return '';
    if (!inRoom(this.r.metro.entry, this.r.player.x, this.r.player.y)) return 'Вызов приостановлен · вернись ко входу';
    const left = Math.ceil(ev.end - this.r.elapsed);
    return left > 0 ? 'Тревога · шлюз через ' + left + ' с' : 'Транспорт ждёт у входа';
  }

  private evacuate(dt: number) {
    const ev = this.state.evacuation!;
    const { player, elapsed, metro } = this.r;
    if (!inRoom(metro.entry, player.x, player.y)) {
      ev.end += dt;
      ev.strike = undefined;
      return;
    }
    if (elapsed >= ev.end) {
      if (gap(player, ev) < 31 && canSee(metro,player,ev)) this.h.evacuate();
      return;
    }

    if (elapsed > this.nextAlarm) {
      this.h.audio.at('threat', ev, .86);
      this.nextAlarm = elapsed + 3.8;
    }
    const red = 0xff4b53;
    const pulse = .5 + .35 * Math.sin(elapsed*6);
    this.mark.fillStyle(0x0b0620,.16).fillCircle(ev.x,ev.y,72)
      .lineStyle(2,red,pulse).strokeCircle(ev.x,ev.y,22).fillStyle(red,pulse)
      .fillRect(ev.x-17,ev.y-13,6,3).fillRect(ev.x+11,ev.y-13,6,3);
    if (!ev.strike) {
      ev.strike = { x:player.x, y:player.y };
      ev.next = elapsed + 1.65;
    }
    const p = ev.strike;
    this.mark.lineStyle(1,red).strokeCircle(p.x,p.y,23).fillStyle(red,.14).fillCircle(p.x,p.y,23)
      .lineStyle(2,amber).strokeCircle(p.x,p.y,23*Math.max(0,ev.next-elapsed)/1.65);
    if (elapsed >= ev.next) {
      this.h.fx.burst(p,red,12,120);
      this.h.audio.at('electric',p,.78);
      ev.strike = undefined;
      if (gap(player,p) <= 23 && canSee(metro,p,player)) this.h.hit();
    }
  }

  update(room: Room, threat: number, dt: number) {
    this.room = room;
    this.mark.clear();
    this.decor.clear();
    const link=this.state.landmark;
    if(link && this.door) {
      const {room,image,tag}=this.door;
      const seen=room.discovered && this.h.seen(link);
      const power=this.r.telemetry.city?.places?.[link.id];
      if(seen && !room.landmark) {
        room.landmark=places[link.id].name;
        this.h.view.updateMap();
      }
      const open=seen && room.cleared && this.h.safeToTalk();
      image.setVisible(seen);
      if(seen) image.setTint(!open ? 0x484966 : power===1 ? 0x83788b : 0xffffff);
      tag.setVisible(seen && open && !link.done);
      if(seen) {
        const color=!open ? amber : power===1 ? 0xf78862 : power===0 ? mint : places[link.id].tint;
        const x=link.x-23, y=link.y-9;
        if(!open) {
          this.decor.fillStyle(0x0f1725,.96).fillRect(x,y-23,46,22);
          for(let i=0;i<4;i++) this.decor.fillStyle(0x30374c).fillRect(x,y-22+i*6,46,3);
          this.decor.fillStyle(amber).fillRect(link.x-5,y-13,10,2);
        }
        this.decor.fillStyle(color).fillRect(x,y,46,1);
        for(let i=0;i<4;i++) this.decor.fillStyle(color,.18-i*.04).fillRect(x+i*3,y+1+i*3,46-i*6,2);
        if(open && !link.done) this.beacon(link,color);
      }
    }
    const site=this.state.rescue;
    if (this.survivor && site) {
      const {room,body,tag}=this.survivor;
      const seen=room.discovered && this.h.seen(site);
      body.setVisible(seen && room.cleared);
      tag.setVisible(seen);
      if (seen) this.beacon(site,amber,room.cleared ? 42 : 13);
    }
    const guest = this.state.guest;
    if (guest) {
      this.diver(guest,dt);
      const site = this.beaconRoom;
      if (site?.beacon && (guest.met || guest.state !== 'waiting')) {
        delete site.beacon;
        this.h.view.updateMap();
      }
    }
    for (const prop of this.props) {
      const visible = this.h.seen(prop.site);
      const done = prop.done();
      prop.image.setVisible(visible).setAlpha(done ? .48 : 1);
      if (visible && !done) {
        this.beacon(prop.site, amber);
        if (!this.h.fx.light && prop.site !== this.state.trophy) this.details(prop.site);
      }
    }
    this.pursuit(threat,dt);
    if (this.state.evacuation) this.evacuate(dt);
  }
}
