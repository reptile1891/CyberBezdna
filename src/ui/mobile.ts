const WORLD_HEIGHT = 248;

export class MobileDisplay {
  private readonly phone = matchMedia('(pointer: coarse)');
  private portraitGame = false;

  constructor(private readonly app: HTMLElement, canvas: HTMLCanvasElement,
    resize: (width: number, height: number) => void, resetInput: () => void) {
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = app;
      if (!width || !height) return;
      const portrait = this.phone.matches && height > width;
      if (portrait && !this.portraitGame) resetInput();
      this.portraitGame = portrait;
      app.classList.toggle('rotate-required', portrait);

      const dpr = devicePixelRatio || 1;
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
    };

    new ResizeObserver(fit).observe(app);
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

  get waitingForLandscape() { return this.portraitGame; }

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
