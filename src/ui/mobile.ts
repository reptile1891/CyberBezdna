const GAME_HEIGHT = 450;
const DEFAULT_WIDTH = 800;

export class MobileDisplay {
  private readonly phone = matchMedia('(pointer: coarse)');
  private portraitGame = false;
  private gameWidth = DEFAULT_WIDTH;

  constructor(private readonly app: HTMLElement, resize: (width: number, height: number) => void, resetInput: () => void) {
    const fit = () => {
      const { clientWidth: width, clientHeight: height } = app;
      if (!width || !height) return;
      const portrait = this.phone.matches && height > width;
      if (portrait && !this.portraitGame) resetInput();
      this.portraitGame = portrait;
      app.classList.toggle('rotate-required', portrait);

      const gameWidth = this.phone.matches && !portrait
        ? Math.min(1280, Math.round(width * GAME_HEIGHT / height))
        : DEFAULT_WIDTH;
      if (gameWidth === this.gameWidth) return;
      this.gameWidth = gameWidth;
      resize(gameWidth, GAME_HEIGHT);
    };

    new ResizeObserver(fit).observe(app);
    this.phone.addEventListener('change', fit);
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
