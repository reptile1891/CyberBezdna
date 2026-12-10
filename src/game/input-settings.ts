export const standardKeys = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  dash: ['Space'], reload: ['KeyR'], ability: ['KeyQ'], interact: ['KeyE'], map: ['Tab', 'KeyM'],
  pause: ['Escape'], inventory: ['KeyI'], slot1: ['Digit1'], slot2: ['Digit2'], swap: ['KeyF'],
  medkit: ['KeyZ'], jammer: ['KeyX'], debug: ['F3']
} as const;
export type InputAction = keyof typeof standardKeys;
export type KeyBindings = Record<InputAction, string[]>;
export const inputActions = Object.keys(standardKeys) as InputAction[];
export const movementKeys = new Set<InputAction>(['up', 'down', 'left', 'right']);
export const defaultKeys = () => Object.fromEntries(inputActions.map(action => [action, [...standardKeys[action]]])) as KeyBindings;

export const actionLabels: Record<InputAction, string> = {
  up: 'Движение вверх', down: 'Движение вниз', left: 'Движение влево', right: 'Движение вправо', dash: 'Рывок',
  reload: 'Перезарядка', ability: 'ЭМИ', interact: 'Взаимодействие', map: 'Карта', pause: 'Пауза', inventory: 'Инвентарь',
  slot1: 'Первое оружие', slot2: 'Второе оружие', swap: 'Смена оружия', medkit: 'Аптечка', jammer: 'Глушилка', debug: 'Диагностика'
};
export const keyName = (code: string) => ({
  Space: 'Пробел', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Backquote: '`', Minus: '−', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';',
  Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\'
}[code] ?? code.replace(/^(Key|Digit|Numpad)/, ''));

export const isBindable = (code: unknown): code is string => typeof code === 'string' &&
  /^(?:Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(?:Up|Down|Left|Right)|Space|Escape|Tab|F[2-9]|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash)$/.test(code);

export function readKeys(value: unknown): KeyBindings {
  if (!value || typeof value !== 'object') return defaultKeys();
  const data = value as Partial<KeyBindings>;
  const occupied = new Set<string>();
  const entries = inputActions.map(action => {
    const codes = Object.hasOwn(data, action) ? data[action] : [...standardKeys[action]];
    if (!Array.isArray(codes) || codes.length < 1 || codes.length > 2 || !codes.every(isBindable) ||
        new Set(codes).size !== codes.length || codes.some(code => occupied.has(code))) return null;
    codes.forEach(code => occupied.add(code));
    return [action, [...codes]] as const;
  });
  return entries.every(Boolean) ? Object.fromEntries(entries as [InputAction, string[]][]) as KeyBindings : defaultKeys();
}

export const padParts = ['left', 'right', 'dash', 'ability', 'interact', 'swap', 'reload'] as const;
export type PadPart = typeof padParts[number];
export type PadLayout = Record<PadPart, { x: number; y: number }>;
export interface TouchOptions {
  stick: number; button: number; opacity: number; sensitivity: number; deadzone: number;
  floating: boolean; assist: boolean; layout: PadLayout;
}
export const defaultLayout = (): PadLayout => ({
  left: { x: .093, y: .835 }, right: { x: .907, y: .835 }, dash: { x: .815, y: .66 },
  ability: { x: .754, y: .82 }, interact: { x: .692, y: .77 }, swap: { x: .829, y: .48 }, reload: { x: .245, y: .79 }
});
export const defaultTouch = (): TouchOptions => ({
  stick: 100, button: 100, opacity: 76, sensitivity: 100, deadzone: 17, floating: false, assist: true, layout: defaultLayout()
});
export const bounded = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
export const touchRanges = { stick: [65, 135], button: [75, 135], opacity: [30, 100], sensitivity: [60, 160], deadzone: [5, 38] } as const;

export function readTouch(input: unknown): TouchOptions {
  const defaults = defaultTouch();
  const value = input && typeof input === 'object' ? input as Partial<TouchOptions> : {};
  for (const key of Object.keys(touchRanges) as (keyof typeof touchRanges)[]) {
    const [min, max] = touchRanges[key];
    defaults[key] = bounded(value[key], min, max, defaults[key]);
  }
  for (const key of ['floating', 'assist'] as const) {
    if (typeof value[key] === 'boolean') defaults[key] = value[key];
  }
  for (const part of padParts) {
    const point = value.layout?.[part];
    if (point) defaults.layout[part] = {
      x: bounded(point.x, 0, 1, defaults.layout[part].x),
      y: bounded(point.y, 0, 1, defaults.layout[part].y)
    };
  }
  if (!value.layout?.reload) {
    // Older layouts may already use the default reload position for another button.
    const occupied = padParts.filter(part => part !== 'reload').map(part => defaults.layout[part]);
    const choices = [defaults.layout.reload, { x: .23, y: .55 }, { x: .39, y: .83 }, { x: .42, y: .54 }];
    const clearance = (point: PadLayout['reload']) =>
      Math.min(...occupied.map(other => Math.hypot((point.x-other.x)*1.8,point.y-other.y)));
    defaults.layout.reload = choices.find(point => clearance(point) >= .185) ??
      choices.reduce((best, point) => clearance(point) > clearance(best) ? point : best);
  }
  return defaults;
}
