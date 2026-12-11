import { movementKeys } from './input-settings';
import type { InputAction, KeyBindings, TouchOptions } from './input-settings';
import type { Point } from './world';

type Movement = 'up' | 'down' | 'left' | 'right';
export type Command = Exclude<InputAction, Movement>;

interface Stick extends Point {
  element: HTMLElement;
  zone: HTMLElement;
  handle: HTMLElement;
  pointer?: number;
  ox: number;
  oy: number;
  radius: number;
}

const touchPointer = (type: string) => type === 'touch' || type === 'pen';

export class Controls {
  readonly mouse = { x: 0, y: 0, moved: false };
  touch = matchMedia('(pointer: coarse)').matches;
  mouseDown = false;
  private running = false;
  private lastWheel = -Infinity;
  private readonly held = new Set<InputAction>();
  private readonly pending = new Set<Command>();
  private readonly contacts = new Map<number, HTMLButtonElement>();
  private mapped = new Map<string, InputAction>();
  readonly left: Stick;
  readonly right: Stick;

  constructor(private readonly root: HTMLElement, onCommand: (command: Command) => void,
    private readonly prefs: { keys: KeyBindings; touch: TouchOptions; vibration: boolean }) {
    const makeStick = (side: string): Stick => {
      const element = root.querySelector<HTMLElement>('[data-stick="' + side + '"]')!;
      return { x: 0, y: 0, ox: 0, oy: 0, radius: 1, element, zone: element.parentElement!, handle: element.firstElementChild as HTMLElement };
    };
    this.left = makeStick('left');
    this.right = makeStick('right');
    this.updateMode();
    this.applyBindings();

    window.addEventListener('keydown', event => {
      if (!this.running || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const action = this.mapped.get(event.code);
      if (!action) return;
      const panel = this.root.querySelector('.panel-open');
      if (panel && (event.code === 'Tab' || !['pause', 'inventory', 'map'].includes(action))) return;
      if (action !== 'pause' && event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return;
      if (panel && (event.code === 'Space' || event.code === 'Enter') && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (event.repeat) return;
      if (this.touch) { this.reset(); this.touch = false; this.updateMode(); }
      if (movementKeys.has(action)) this.held.add(action);
      else onCommand(action as Command);
    });
    window.addEventListener('keyup', event => {
      const key = this.mapped.get(event.code);
      if (key) this.held.delete(key);
    });
    window.addEventListener('blur', () => this.reset());
    root.addEventListener('wheel', event => {
      if (!this.gameplay || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      const gap = event.timeStamp - this.lastWheel;
      this.lastWheel = event.timeStamp;
      // Pixel-mode trackpads can send a stream of events for a single swipe.
      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && gap < 120) return;
      onCommand('swap');
    }, { passive: false });
    root.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
      this.mouse.moved = true;
      if (this.touch && matchMedia('(any-pointer: fine)').matches) {
        this.reset();
        this.touch = false;
        this.updateMode();
      }
    });
    root.addEventListener('pointerdown', event => {
      if (touchPointer(event.pointerType)) {
        this.touch = true;
        this.updateMode();
      } else if (this.gameplay && event.button === 0 && event.target instanceof HTMLCanvasElement && event.target.closest('#game')) {
        this.mouse.x = event.clientX;
        this.mouse.y = event.clientY;
        this.mouse.moved = true;
        if (this.touch) {
          this.reset();
          this.touch = false;
          this.updateMode();
        }
        this.mouseDown = true;
      }
    }, true);
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, event => {
        if (event.pointerType === 'mouse') this.mouseDown = false;
        this.contacts.delete(event.pointerId);
      });
    }

    for (const stick of [this.left, this.right]) {
      stick.zone.addEventListener('pointerdown', event => {
        if (!touchPointer(event.pointerType) || !this.gameplay || stick.pointer !== undefined) return;
        const floating = this.prefs.touch.floating;
        if (!floating && !stick.element.contains(event.target as Node)) return;
        event.preventDefault();
        const rect = stick.element.getBoundingClientRect();
        stick.pointer = event.pointerId;
        stick.ox = floating ? event.clientX : rect.left + rect.width / 2;
        stick.oy = floating ? event.clientY : rect.top + rect.height / 2;
        stick.radius = Math.max(12, rect.width * .34);
        if (floating) stick.element.style.translate = `${stick.ox - (rect.left + rect.width / 2)}px ${stick.oy - (rect.top + rect.height / 2)}px`;
        stick.zone.setPointerCapture(event.pointerId);
        this.moveStick(stick, event);
      });
      stick.zone.addEventListener('pointermove', event => {
        if (stick.pointer === event.pointerId) this.moveStick(stick, event);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        stick.zone.addEventListener(type, event => {
          if (stick.pointer === (event as PointerEvent).pointerId) this.resetStick(stick);
        });
      }
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-touch-command], [data-command]')) {
      const command = (button.dataset.touchCommand ?? button.dataset.command) as Command;
      const hold = command === 'dash' || command === 'ability' || command === 'reload';
      button.addEventListener('pointerdown', event => {
        if (button.disabled || !this.gameplay || !touchPointer(event.pointerType)) return;
        event.preventDefault();
        this.contacts.set(event.pointerId, button);
        button.setPointerCapture(event.pointerId);
        if (hold) onCommand(command);
      });
      button.addEventListener('pointerup', event => {
        const started = this.contacts.get(event.pointerId) === button;
        this.contacts.delete(event.pointerId);
        if (!hold && started && this.gameplay && button.contains(document.elementFromPoint(event.clientX, event.clientY))) onCommand(command);
      });
      button.addEventListener('click', event => {
        if ('pointerType' in event && touchPointer(String(event.pointerType))) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (button.dataset.touchCommand && this.gameplay) onCommand(command);
      });
    }
  }

  private get gameplay() { return this.running && !this.root.querySelector('.panel-open') && !this.root.classList.contains('rotate-required'); }

  private moveStick(stick: Stick, event: PointerEvent) {
    const dx = event.clientX - stick.ox;
    const dy = event.clientY - stick.oy;
    const distance = Math.hypot(dx, dy);
    const raw = distance / stick.radius;
    const dead = this.prefs.touch.deadzone / 100;
    const power = Math.max(0, Math.min(1, (raw - dead) / (1 - dead) * this.prefs.touch.sensitivity / 100));
    stick.x = distance ? dx / distance * power : 0;
    stick.y = distance ? dy / distance * power : 0;
    const limit = Math.max(1, raw);
    stick.handle.style.transform = `translate(${dx / limit}px,${dy / limit}px)`;
  }

  private resetStick(stick: Stick) {
    const pointer = stick.pointer;
    stick.pointer = undefined;
    if (pointer !== undefined && stick.zone.hasPointerCapture(pointer)) stick.zone.releasePointerCapture(pointer);
    stick.x = 0;
    stick.y = 0;
    stick.handle.style.transform = '';
    stick.element.style.translate = '';
  }

  private updateMode() { this.root.classList.toggle('touch', this.touch); }

  applyBindings() {
    this.mapped = new Map(Object.entries(this.prefs.keys).flatMap(([action, keys]) =>
      keys.map(code => [code, action as InputAction] as const)));
    this.reset();
  }

  enable(active: boolean) { this.running = active; this.reset(); }

  reset() {
    this.held.clear();
    this.pending.clear();
    this.mouseDown = false;
    for (const [pointer, button] of this.contacts) {
      this.contacts.delete(pointer);
      if (button.hasPointerCapture(pointer)) button.releasePointerCapture(pointer);
    }
    this.resetStick(this.left);
    this.resetStick(this.right);
  }

  feedback(pulse: number) {
    if (this.touch && this.prefs.vibration) navigator.vibrate?.(pulse);
  }

  queue(command: Command) { this.pending.add(command); }
  take(command: Command) { return this.pending.delete(command); }

  get movement(): Point {
    if (this.touch) return this.left;
    return {
      x: Number(this.held.has('right')) - Number(this.held.has('left')),
      y: Number(this.held.has('down')) - Number(this.held.has('up'))
    };
  }
}
