import { DOCUMENT, Service, inject, signal } from '@angular/core';
import { hasPainted, wait } from './waiting';

/**
 * How long it takes a passenger to get in, in milliseconds. On a later visit the whole ride is there
 * almost at once, and then it waits for them: five of these, and one more to see them stand in line.
 */
const GETTING_IN = 110;

/**
 * And how much longer the last one takes, until nothing moves in the jeepney any more, with a moment
 * to see that it is full.
 */
const SITTING_DOWN = 200;

/**
 * The time until the ride is there. `holdPage` begins it, before the app has even started. The ride
 * comes in five parts, and for each of them a passenger gets into the jeepney on the loading screen
 * (`layout/loading-screen`). When all are in, the page opens and the ride begins.
 */
@Service()
export class Loading {
  private readonly document = inject(DOCUMENT);
  private readonly page = this.document.documentElement;
  private readonly count = signal(0);
  private boarding?: Promise<void>;

  /** How many passengers are on board. */
  readonly onBoard = this.count.asReadonly();

  /** Whether the page is still behind the loading screen. */
  isGoingOn(): boolean {
    return this.page.classList.contains('loading');
  }

  /** One more part of the ride is there. The next passenger gets in, after the one before. */
  partArrived(): void {
    this.document.dispatchEvent(new Event('partarrived')); // `holdPage` goes on waiting.
    this.boarding ??= hasPainted().then(() => wait(GETTING_IN));
    this.boarding = this.boarding.then(() => {
      this.count.update((passengers) => passengers + 1);
      return wait(GETTING_IN);
    });
  }

  /** Resolves when those who were let in are seated, or at once if nobody is looking at them. */
  async everybodySeated(): Promise<void> {
    if (this.isGoingOn()) {
      await this.boarding;
      await wait(SITTING_DOWN);
    }
  }

  /** The ride is there, or it will not come. Either way the page opens. */
  end(): void {
    this.page.classList.remove('loading');
  }

  /** Resolves when the page is open. `holdPage` opens it too, if nothing comes any more. */
  whenOver(): Promise<void> {
    return new Promise((resolve) => {
      const look = () => {
        if (!this.isGoingOn()) {
          watching.disconnect();
          resolve();
        }
      };
      const watching = new MutationObserver(look);
      watching.observe(this.page, { attributeFilter: ['class'] });
      look();
    });
  }
}
