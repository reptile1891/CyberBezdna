import { residentSpeaker } from '../game/data/residents';
import { diverPortrait } from './diver-portrait';
import { heroText, voiceFor } from '../game/identity';
import { heroImage } from './identity';
import type Phaser from 'phaser';
import type { StoryLine } from '../game/data/story';
import { crewForSpeaker, type CrewId } from '../game/data/shelter-story';
import { enemyPortrait } from '../game/enemy-art';
import type { EnemyId } from '../game/catalog';

const intercepts = new Map<string, EnemyId>([
  ['WARDEN-09', 'warden'], ['Мясник', 'butcher'], ['Архитектор', 'architect'],
  ['МАТЕРЬ', 'matriarch'], ['ХОР', 'chorus'], ['НУЛЬ', 'zeroCore']
]);

export class StoryRadio {
  private remaining = 0;
  private incidental = false;
  private resumable?: StoryLine;
  private readonly queue: StoryLine[] = [];

  constructor(private readonly ribbon: HTMLElement, private readonly portraits: Record<CrewId, string>,
    private readonly textures: () => Phaser.Textures.TextureManager | undefined,
    private readonly onAir: (speaker: string, enemy: boolean) => void,
    private readonly look: () => number) {}

  get busy() { return !!this.queue.length || !this.ribbon.hidden; }

  afterSilence(line: StoryLine) {
    if (this.incidental) this.clear();
    this.remaining = Math.max(this.remaining, 2.2);
    this.queue.push(line);
  }

  push(line: StoryLine) {
    if (this.incidental) this.remaining = 0;
    this.queue.push(line);
  }

  urgent(line: StoryLine) {
    // Keep dialogue in order. Intercepts and older alerts expire with the action.
    if (this.resumable) this.queue.unshift(this.resumable);
    this.play(line, false);
  }

  private play(line: StoryLine, resumable: boolean) {
    this.incidental = false;
    this.resumable = resumable ? line : undefined;
    this.ribbon.hidden = false;
    this.display(this.ribbon, line);
    this.remaining = Math.max(3.6, Math.min(7.5, 1 + line[1].length * .047));
  }

  broadcast(line: StoryLine, enemy?: EnemyId) {
    if (this.busy) return false;
    this.incidental = true;
    this.ribbon.hidden = false;
    this.display(this.ribbon, line, enemy);
    this.remaining = Math.max(2.5, 1 + line[1].length * .046);
    return true;
  }

  boss(line: StoryLine, title: string) {
    this.incidental = false;
    this.resumable = undefined;
    this.ribbon.hidden = false;
    this.display(this.ribbon, line);
    this.ribbon.classList.add('boss-call');
    this.ribbon.querySelector('small')!.textContent = title;
    this.remaining = 4.7;
  }

  // The airlock keeps the last transmission on screen until the player chooses a route.
  display(card: HTMLElement, [speaker, text]: StoryLine, unit?: EnemyId) {
    card.classList.remove('boss-call');
    const crew = crewForSpeaker(speaker);
    const enemy = unit ?? intercepts.get(speaker);
    if (card === this.ribbon) this.onAir(speaker, !!enemy);
    const reef = speaker === 'Риф';
    card.dataset.voice = crew ?? (enemy ? 'enemy' : reef ? 'reef' : 'unknown');
    card.innerHTML = `
      <div class="radio-avatar" aria-hidden="true"></div>
      <div class="radio-copy">
        <div class="radio-header"><b></b><small aria-hidden="true">${enemy ? 'Перехват' : reef ? 'Передача' : 'В эфире'}</small>
          <i aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i>
        </div>
        <span></span>
      </div>`;
    card.querySelector('b')!.textContent = speaker;
    card.dataset.speaker = voiceFor(speaker, this.look());
    card.querySelector('span')!.textContent = heroText(text,this.look());
    const avatar = card.querySelector('.radio-avatar')!;
    if (reef) {
      avatar.innerHTML = heroImage(this.look());
      return;
    }
    const resident=residentSpeaker(speaker);
    if (crew || resident) {
      const photo = new Image();
      photo.alt = '';
      photo.src = crew ? this.portraits[crew] : resident!.portrait;
      if(resident) photo.style.transform='none';
      avatar.append(photo);
      return;
    }
    const mask = diverPortrait(speaker);
    if (mask) {
      card.dataset.voice = 'diver';
      avatar.innerHTML = mask;
      return;
    }
    const textures = this.textures();
    const frame = textures && enemy ? enemyPortrait(textures, enemy) : undefined;
    if (!frame) {
      avatar.innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 16h6l3-7 4 14 4-18 3 14 2-3h6"/></svg>';
      return;
    }
    // Sample the trimmed front-facing frame once.
    const picture = document.createElement('canvas');
    const size = Math.min(frame.cutHeight, frame.cutWidth);
    const x = frame.cutX + Math.floor((frame.cutWidth - size) / 2);
    picture.width = picture.height = size;
    picture.getContext('2d')!.drawImage(frame.source.image as HTMLImageElement,
      x, frame.cutY, size, size, 0, 0, size, size);
    avatar.append(picture);
  }

  tick(dt: number, learning = false) {
    if (!this.queue.length && this.ribbon.hidden) return;
    // Keep normal messages in order while the entry guide owns the HUD.
    // Urgent alerts and boss calls play immediately and still expire.
    if (learning && (this.resumable || this.incidental)) {
      if (this.resumable) this.queue.unshift(this.resumable);
      this.resumable = undefined;
      this.incidental = false;
      this.ribbon.hidden = true;
      this.remaining = 0;
    }
    this.remaining -= dt;
    if (this.remaining > 0) return;
    if (learning) {
      this.ribbon.hidden = true;
      return;
    }
    const line = this.queue.shift();
    if (line) this.play(line, true);
    else this.clear();
  }

  clear() {
    this.remaining = 0;
    this.incidental = false;
    this.resumable = undefined;
    this.queue.length = 0;
    this.ribbon.hidden = true;
  }
}
