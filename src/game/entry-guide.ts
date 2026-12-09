import { keyName } from './input-settings';
import type { KeyBindings } from './input-settings';

const touchHints = [
  'Левый стик · Движение',
  'Правый стик · Наведи прицел',
  'Отклони правый стик до выстрела',
  '↯ · Рывок',
  '↵ у шлюза · Взаимодействие. Два реле отмечены на карте.'
] as const;

const desktopHints = (keys: KeyBindings) => [
  [keys.up, keys.left, keys.down, keys.right].map(codes => keyName(codes[0])).join(' / ') + ' · Движение',
  'Мышь · Наведи прицел',
  'ЛКМ · Выстрели в стену',
  keyName(keys.dash[0]) + ' · Рывок',
  keyName(keys.interact[0]) + ' у шлюза · Взаимодействие. Два реле отмечены на карте.'
];

export class EntryGuide {
  private step = 0;
  private since = 0;
  private lastHint = '';
  private desktopHints: readonly string[];
  private bindings: KeyBindings;

  constructor(keys: KeyBindings, private readonly hint: (text: string) => void, private readonly done: () => void) {
    this.bindings = keys;
    this.desktopHints = desktopHints(keys);
  }

  update(dt: number, touch: boolean, inside: boolean, input: readonly boolean[], keys: KeyBindings) {
    if (keys !== this.bindings) {
      this.bindings = keys;
      this.desktopHints = desktopHints(keys);
    }
    if (!inside) { this.finish(); return; }
    this.since += dt;
    if (input[this.step] || this.step === 4 && this.since >= 8) {
      this.step++;
      this.since = 0;
    }
    const next = (touch ? touchHints : this.desktopHints)[this.step];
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
