import { DOCUMENT, Service, inject, signal } from '@angular/core';

/**
 * The picture of the parked jeepney. It stands in for the live one while the ride takes long to
 * load, and for good where there is no ride. `sections/hero/parked-jeepney.ts` puts it on the page.
 */
@Service()
export class StandIn {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly wanted = signal(false);
  private readonly shown = signal(false);
  private hasArrived = false;
  private tellShown!: () => void;
  private readonly whenShown = new Promise<void>((resolve) => (this.tellShown = resolve));

  /** Whether the picture should be fetched. */
  readonly isWanted = this.wanted.asReadonly();
  /** Whether it is on the screen. */
  readonly isShown = this.shown.asReadonly();

  /** Asks for the picture, unless the live jeepney is there. Resolves when it is on the screen. */
  async show(): Promise<void> {
    if (this.isRideOnScreen()) {
      return;
    }
    this.wanted.set(true);
    if (this.hasArrived) {
      this.shown.set(true);
    }
    await this.whenShown;
  }

  /** The picture has been fetched, or could not be. Either way nobody has to wait any longer. */
  arrived(): void {
    this.hasArrived = true;
    this.shown.set(!this.isRideOnScreen());
    this.tellShown();
  }

  private isRideOnScreen(): boolean {
    const { classList } = this.root;
    return classList.contains('ready') && !classList.contains('flat');
  }
}
