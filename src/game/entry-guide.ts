import { keyName } from './input-settings';
import type { InputAction, KeyBindings } from './input-settings';

const steps = ['move', 'aim', 'fire', 'reload', 'auto', 'swap', 'dash', 'emp', 'interact', 'map', 'goal'] as const;
export type LessonAction = typeof steps[number];
export const lessonLength = steps.length;

export class EntryGuide {
  private shown?: { step: LessonAction; touch: boolean; keys: KeyBindings; radius: number; service: boolean };

  constructor(private index: number, private readonly hint: (text: string, goal?: boolean) => void,
    private readonly progress: (index: number) => void) {}

  update(inside: boolean, touch: boolean, keys: KeyBindings, radius: number, service: boolean) {
    if (!inside) {
      if (this.shown) this.hint('');
      this.shown = undefined;
      return;
    }
    const step = this.step;
    if (!step || this.shown?.step === step && this.shown.touch === touch &&
        this.shown.keys === keys && this.shown.radius === radius && this.shown.service === service) return;
    this.shown = { step, touch, keys, radius, service };
    const key = (action: InputAction) => keys[action].map(keyName).join(' / ');
    const hints: Record<LessonAction, string> = {
      move: (touch ? 'Левый стик' : (['up','left','down','right'] as const).map(key).join(' / ')) +
        ' · Пройдись по сектору. В бою двигайся от укрытия к укрытию.',
      aim: touch ? 'Слегка отклони правый стик. Прицел поворачивается независимо от движения.' :
        'Поверни прицел мышью. Можно отступать и продолжать держать цель.',
      fire: (touch ? 'Отклони правый стик сильнее' : 'Нажми левую кнопку мыши') + ' и выстрели в стену.',
      reload: 'При полном магазине выстрели пару раз. ' + (touch ? 'Нажми ↻' : key('reload')) +
        ' для перезарядки неполного магазина. В бою лучше сделать это за укрытием.',
      auto: 'Израсходуй весь магазин. Пустое оружие перезарядится само. Боезапас в резерве бесконечен.',
      swap: (touch ? 'Нажми ⇄' : 'Колесо мыши или ' + key('swap')) +
        ' · Переключись на второе оружие. Это может быть быстрее перезарядки.',
      dash: (touch ? 'Нажми ↯' : key('dash')) +
        ' · Рывок выводит из опасной зоны и защищает от большинства попаданий. От некоторых ловушек защиты нет.',
      emp: (touch ? 'Нажми ◉' : key('ability')) +
        ' · ЭМИ бьёт вокруг тебя в радиусе ' + radius + ' ед. Применяй рядом с врагами. Индикатор ЭМИ показывает восстановление.',
      interact: (service ? 'Подойди к сервисному терминалу. ' : 'Подойди к входному шлюзу. ') +
        (touch ? 'Нажми ↵' : key('interact')) + (service ? ' открывает услуги. Посмотри цены и закрой окно.' :
          ' открывает меню эвакуации. Закрой окно, чтобы остаться на глубине.'),
      map: (touch ? 'Нажми ⌗' : key('map')) + ' · Открой карту. Значки помогают найти реле и обратный путь к шлюзу.',
      goal: 'Активируй оба реле и победи стража глубины, чтобы открыть выходной шлюз. Через входной шлюз можно эвакуироваться с ядрами раньше.'
    };
    this.hint((this.index + 1) + '/' + lessonLength + ' · ' + hints[step], step === 'goal');
  }

  get step(): LessonAction | undefined { return steps[this.index]; }

  record(action: LessonAction) {
    if (this.step === action) this.progress(++this.index);
  }
}
