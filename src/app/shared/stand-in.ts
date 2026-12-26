import { DOCUMENT, Service, inject, signal } from '@angular/core';

/**
 * The picture of the parked jeepney. It stands in for the live one when the ride takes too long to
 * load, and for good where there is no ride. `sections/hero/parked-jeepney.ts` puts it on the page.
 */
@Service()
export class StandIn {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly wanted = signal(false);
  private readonly shown = signal(false);
  private hasArrived = false;

  /** Whether the picture should be fetched. */
  readonly isWanted = this.wanted.asReadonly();
  /** Whether it is on the screen. */
  readonly isShown = this.shown.asReadonly();

  /** Asks for the picture, unless the live jeepney is there. */
  show(): void {
    if (this.isRideOnScreen()) {
      return;
    }
    this.wanted.set(true);
    this.shown.set(this.hasArrived);
  }

  /** The picture has been fetched. */
  arrived(): void {
    this.hasArrived = true;
    this.shown.set(!this.isRideOnScreen());
  }

  private isRideOnScreen(): boolean {
    const { classList } = this.root;
    return classList.contains('ready') && !classList.contains('flat');
  }
}
