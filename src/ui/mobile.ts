import type { Point } from '../game/world';
const WORLD_HEIGHT = 248;
const query = new URLSearchParams(location.search);

export const metroPilotRequested = query.get('art') === 'metro';
export const worldArtRequested = query.get('art') === 'world';
export const classicArtRequested = query.get('art') === 'classic';

export class MobileDisplay {
  private readonly phone = matchMedia('(pointer: coarse)');
  private portraitGame = false;
  private pilot = false;
  private readonly fit: () => void;
  private bounds?: DOMRect;
  private canvas: HTMLCanvasElement;
  cameraZoom = 1;

  constructor(private readonly app: HTMLElement, canvas: HTMLCanvasElement,
    resize: (width: number, height: number) => void, resetInput: () => void) {
    this.canvas = canvas;
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = app;
      if (!width || !height) return;
      const portrait = this.phone.matches && height > width;
      if (portrait && !this.portraitGame) resetInput();
      this.portraitGame = portrait;
      app.classList.toggle('rotate-required', portrait);

      const dpr = devicePixelRatio || 1;
      if (this.pilot) {
        const worldHeight = query.get('view') === 'classic' ? WORLD_HEIGHT : this.phone.matches ? 286 : 296;
        const renderHeight = Math.min(worldHeight * 2, Math.round(height * dpr));
        const renderWidth = Math.max(1, Math.round(renderHeight * width / height));
        this.cameraZoom = renderHeight / worldHeight;
        if (canvas.width !== renderWidth || canvas.height !== renderHeight) resize(renderWidth, renderHeight);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        canvas.style.left = canvas.style.top = '0px';
        this.bounds = canvas.getBoundingClientRect();
        return;
      }

      this.cameraZoom = 1;
      const pixelScale = Math.max(1, Math.round(height * dpr / WORLD_HEIGHT));
      const gameWidth = Math.max(1, Math.floor(width * dpr / pixelScale));
      const gameHeight = Math.max(1, Math.floor(height * dpr / pixelScale));
      if (canvas.width !== gameWidth || canvas.height !== gameHeight) resize(gameWidth, gameHeight);
      const displayWidth = gameWidth * pixelScale;
      const displayHeight = gameHeight * pixelScale;
      canvas.style.width = displayWidth / dpr + 'px';
      canvas.style.height = displayHeight / dpr + 'px';
      canvas.style.left = Math.floor((width * dpr - displayWidth) / 2) / dpr + 'px';
      canvas.style.top = Math.floor((height * dpr - displayHeight) / 2) / dpr + 'px';
      this.bounds = canvas.getBoundingClientRect();
    };

    this.fit = fit;
    new ResizeObserver(fit).observe(app);
    document.addEventListener('fullscreenchange', () => { fit(); resetInput(); });
    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', () => { this.bounds = canvas.getBoundingClientRect(); });
    this.phone.addEventListener('change', fit);
    let density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    const refreshDensity = () => {
      density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
      density.addEventListener('change', refreshDensity, { once: true });
      fit();
    };
    density.addEventListener('change', refreshDensity, { once: true });
    fit();
  }

  toCanvas(point: Point): Point {
    const rect = this.bounds ?? this.canvas.getBoundingClientRect();
    return { x: (point.x - rect.left) * this.canvas.width / Math.max(1, rect.width),
      y: (point.y - rect.top) * this.canvas.height / Math.max(1, rect.height) };
  }

  async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await this.app.requestFullscreen({ navigationUI: 'hide' });
      else return false;
      return true;
    } catch { return false; }
  }

  get waitingForLandscape() { return this.portraitGame; }

  useMetroPilot(active: boolean) {
    if (this.pilot === active) return;
    this.pilot = active;
    this.fit();
  }

  async enter() {
    if (!this.phone.matches) return;
    if (!document.fullscreenElement && document.fullscreenEnabled && this.app.requestFullscreen) {
      try {
        await this.app.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        // The layout also works in a regular browser tab.
      }
    }

    // Browsers generally permit orientation lock only in fullscreen or an installed web app.
    const orientation = screen.orientation as (ScreenOrientation & {
      lock?: (orientation: 'landscape') => Promise<void>;
    }) | undefined;
    try {
      await orientation?.lock?.('landscape');
    } catch {
      // The rotate overlay handles browsers that require manual rotation.
    }
  }
}
