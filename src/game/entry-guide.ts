const hints = [
  ['WASD · Движение', 'Левый стик · Движение'],
  ['Мышь · Наведи прицел', 'Правый стик · Наведи прицел'],
  ['ЛКМ · Выстрели в стену', 'Отклони правый стик до выстрела'],
  ['Пробел · Рывок', '↯ · Рывок'],
  ['E у шлюза · Взаимодействие. Два реле отмечены на карте.',
    '↵ у шлюза · Взаимодействие. Два реле отмечены на карте.']
] as const;

export class EntryGuide {
  private step = 0;
  private since = 0;
  private lastHint = '';
  constructor(private readonly hint: (text: string) => void, private readonly done: () => void) {}

  update(dt: number, touch: boolean, inside: boolean, input: readonly boolean[]) {
    if (!inside) { this.finish(); return; }
    this.since += dt;
    if (input[this.step] || this.step === 4 && this.since >= 8) {
      this.step++;
      this.since = 0;
    }
    const next = hints[this.step]?.[touch ? 1 : 0];
    if (!next) { this.finish(); return; }
    if (this.lastHint === next) return;
    this.lastHint = next;
    this.hint(next);
  }

  private finish() {
    this.hint('');
    this.done();
  }
}
