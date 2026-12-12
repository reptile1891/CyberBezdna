import type { StoryLine } from '../game/data/story';

export class StoryRadio {
  private remaining = 0;
  private readonly queue: StoryLine[] = [];
  private readonly voice: HTMLElement;
  private readonly words: HTMLElement;

  constructor(private readonly ribbon: HTMLElement) {
    this.voice = ribbon.querySelector('b')!;
    this.words = ribbon.querySelector('span')!;
  }

  get busy() { return !!this.queue.length || !this.ribbon.hidden; }

  push(line: StoryLine) { this.queue.push(line); }

  tick(dt: number) {
    if (!this.queue.length && this.ribbon.hidden) return;
    this.remaining -= dt;
    if (this.remaining > 0) return;
    const line = this.queue.shift();
    this.ribbon.hidden = !line;
    if (line) {
      this.voice.textContent = line[0];
      this.words.textContent = line[1];
      this.remaining = Math.max(3.6, Math.min(7.5, 1 + line[1].length * .047));
    }
  }

  clear() {
    this.remaining = 0;
    this.queue.length = 0;
    this.ribbon.hidden = true;
  }
}
