import type { Point } from './world';

const commands = {
  Space: 'dash', KeyR: 'reload', KeyQ: 'ability', KeyE: 'interact',
  Tab: 'map', KeyM: 'map', Escape: 'pause', KeyI: 'inventory',
  Digit1: 'slot1', Digit2: 'slot2', KeyF: 'swap', KeyZ: 'medkit', KeyX: 'jammer', F3: 'debug'
} as const;
export type Command = typeof commands[keyof typeof commands];

interface Stick extends Point {
  element: HTMLElement;
  handle: HTMLElement;
  pointer?: number;
  ox: number;
  oy: number;
}

export class Controls {
  readonly mouse = { x: 0, y: 0, moved: false };
  touch = matchMedia('(pointer: coarse)').matches;
  mouseDown = false;
  private running = false;
  private readonly held = new Set<string>();
  private readonly pending = new Set<Command>();
  readonly left: Stick;
  readonly right: Stick;

  constructor(private readonly root: HTMLElement, onCommand: (command: Command) => void) {
    const makeStick = (side: string): Stick => {
      const element = root.querySelector<HTMLElement>('[data-stick="' + side + '"]')!;
      return { x: 0, y: 0, ox: 0, oy: 0, element, handle: element.firstElementChild as HTMLElement };
    };
    this.left = makeStick('left');
    this.right = makeStick('right');
    this.updateMode();

    window.addEventListener('keydown', event => {
      if (!this.running || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code !== 'Escape' && (event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLSelectElement)) return;
      if (event.code === 'Tab' && root.querySelector('.panel-open')) return;
      const command = commands[event.code as keyof typeof commands];
      if (command || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
        if (this.touch) { this.touch = false; this.updateMode(); }
      }
      this.held.add(event.code);
      if (command && !event.repeat) onCommand(command);
    });

    window.addEventListener('keyup', event => this.held.delete(event.code));
    window.addEventListener('blur', () => this.reset());
    root.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
      this.mouse.moved = true;
      if (this.touch && matchMedia('(any-pointer: fine)').matches) {
        this.touch = false;
        this.updateMode();
      }
    });
    root.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        this.touch = true;
        this.updateMode();
      } else if (this.running && event.button === 0 && event.target instanceof HTMLCanvasElement) {
        this.mouse.x = event.clientX;
        this.mouse.y = event.clientY;
        this.mouse.moved = true;
        this.mouseDown = true;
      }
    });
    window.addEventListener('pointerup', event => {
      if (event.pointerType === 'mouse') this.mouseDown = false;
    });
    for (const stick of [this.left, this.right]) {
      stick.element.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' || !this.running || stick.pointer !== undefined) return;
        event.preventDefault();
        stick.pointer = event.pointerId;
        const bounds = stick.element.getBoundingClientRect();
        stick.ox = bounds.left + bounds.width / 2;
        stick.oy = bounds.top + bounds.height / 2;
        stick.element.setPointerCapture(event.pointerId);
        this.moveStick(stick, event);
      });
      stick.element.addEventListener('pointermove', event => {
        if (stick.pointer === event.pointerId) this.moveStick(stick, event);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        stick.element.addEventListener(type, event => {
          if (stick.pointer === (event as PointerEvent).pointerId) this.resetStick(stick);
        });
      }
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-touch-command]')) {
      const command = button.dataset.touchCommand as Command;
      // Interaction can place a dialog under the finger. Open it after the tap has finished.
      const activateOnPress = command !== 'interact';
      if (activateOnPress) button.addEventListener('pointerdown', event => {
        if (!this.running || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return;
        event.preventDefault();
        onCommand(command);
      });
      else button.addEventListener('pointerup', event => {
        // A second finger can interact while a stick is held, but does not produce a click.
        if (!this.running || event.isPrimary || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        if (button.contains(target)) onCommand(command);
      });
      button.addEventListener('click', event => {
        const touchClick = 'pointerType' in event && (event.pointerType === 'touch' || event.pointerType === 'pen');
        if (!this.running || (activateOnPress && touchClick)) return;
        onCommand(command);
      });
    }
  }

  private moveStick(stick: Stick, event: PointerEvent) {
    const dx = event.clientX - stick.ox;
    const dy = event.clientY - stick.oy;
    const radius = stick.element.clientWidth * 0.34;
    const divide = Math.max(radius, Math.hypot(dx, dy));
    stick.x = dx / divide;
    stick.y = dy / divide;
    stick.handle.style.transform = 'translate(' + stick.x * radius + 'px,' + stick.y * radius + 'px)';
  }

  private resetStick(stick: Stick) {
    const pointer = stick.pointer;
    stick.pointer = undefined;
    if (pointer !== undefined && stick.element.hasPointerCapture(pointer)) stick.element.releasePointerCapture(pointer);
    stick.x = 0;
    stick.y = 0;
    stick.handle.style.transform = '';
  }

  private updateMode() { this.root.classList.toggle('touch', this.touch); }

  enable(active: boolean) {
    this.running = active;
    this.reset();
  }

  reset() {
    this.held.clear();
    this.pending.clear();
    this.mouseDown = false;
    this.resetStick(this.left);
    this.resetStick(this.right);
  }

  queue(command: Command) { this.pending.add(command); }
  take(command: Command) { return this.pending.delete(command); }

  get movement(): Point {
    if (this.touch) return this.left;
    return {
      x: Number(this.held.has('KeyD') || this.held.has('ArrowRight')) - Number(this.held.has('KeyA') || this.held.has('ArrowLeft')),
      y: Number(this.held.has('KeyS') || this.held.has('ArrowDown')) - Number(this.held.has('KeyW') || this.held.has('ArrowUp'))
    };
  }
}
