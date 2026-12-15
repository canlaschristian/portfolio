import { DOCUMENT, Service, inject } from '@angular/core';
import { REDUCED_MOTION } from './media';
import { Page, wheelMove } from './snap';

/** Turns of the wheel closer together than this, and the same way, are one roll of it. */
const ROLL_GAP = 200;
/**
 * The fewest pixels a notch of a mouse wheel scrolls. A roll that begins with less comes
 * from a trackpad or a free-spinning wheel, and is left to the browser.
 */
const NOTCH = 50;
/** Pixels to a line, for a browser that counts the wheel in lines: three lines are the usual notch. */
const LINE = 100 / 3;
/** Long enough for a smooth scroll to arrive; a Chromium browser takes about half a second per screen. */
const GLIDE = 1000;

/**
 * Answers the mouse wheel on the snapping page: one roll of the wheel glides to the next
 * section, and a section taller than the screen scrolls notch by notch until its end.
 *
 * The browser's own snapping covers everything else (keys, the scrollbar, a trackpad).
 * With a wheel it proved unreliable in Chromium: a quick roll of several notches could
 * leave the page between two sections, and a notch inside a tall section scrolled twice
 * as far as it should.
 */
@Service()
export class WheelGlide {
  /** The window. There is none while the page is prerendered, when none of this runs. */
  private readonly view = inject(DOCUMENT).defaultView!;
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly reducedMotion = inject(REDUCED_MOTION);

  private sections: readonly HTMLElement[] = [];

  /** When the wheel last turned, and which way. */
  private turnedAt = -Infinity;
  private turnedDown = false;
  /**
   * The roll of the wheel under way: one left to the browser, one that still scrolls the
   * page, or one that has brought the page to a stop, where the rest of it is swallowed.
   */
  private roll: 'browser' | 'scrolling' | 'stopped' = 'browser';

  /** Where the page was last sent, and until when it may still be gliding there. */
  private heading = 0;
  private glidesUntil = -Infinity;

  /** Starts answering the wheel. `sections` are the page's sections, from the top down. */
  enable(sections: readonly HTMLElement[]): void {
    this.sections = sections;
    // Not passive: a turn that is answered here must not scroll the page as well.
    this.view.addEventListener('wheel', this.turn, { passive: false });
  }

  /** Hands the wheel back to the browser. */
  disable(): void {
    this.view.removeEventListener('wheel', this.turn);
  }

  private readonly turn = (event: WheelEvent): void => {
    // Zooming (Ctrl, or a pinch), sideways scrolling, and a turn that cannot be stopped.
    const sideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (event.ctrlKey || sideways || !event.deltaY || !event.cancelable) {
      return;
    }

    // Read before `deltaY`: only then does Firefox report a wheel in lines.
    const unit = event.deltaMode;
    const pixels =
      unit === WheelEvent.DOM_DELTA_LINE
        ? LINE
        : unit === WheelEvent.DOM_DELTA_PAGE
          ? this.view.innerHeight
          : 1;
    const delta = event.deltaY * pixels;
    const down = delta > 0;
    const now = performance.now();
    const sameRoll = now - this.turnedAt < ROLL_GAP && down === this.turnedDown;
    this.turnedAt = now;
    this.turnedDown = down;

    if (!sameRoll) {
      const notch = unit !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(delta) >= NOTCH;
      this.roll = notch ? 'scrolling' : 'browser';
    }
    if (this.roll === 'browser') {
      return;
    }
    if (this.roll === 'stopped') {
      event.preventDefault();
      return;
    }

    // While the page glides, the next turn carries on from where it is heading.
    const gliding = now < this.glidesUntil;
    const move = wheelMove(this.page(), gliding ? this.heading : this.view.scrollY, delta);
    if (move) {
      this.roll = move.rests ? 'stopped' : 'scrolling';
      this.heading = move.to;
      this.glidesUntil = this.reducedMotion ? now : now + GLIDE;
      // The browser runs the glide: its smooth scroll keeps going while the page is busy.
      this.view.scrollTo({ top: move.to, behavior: this.reducedMotion ? 'instant' : 'smooth' });
    }
    // With nowhere to go the turn is the browser's, unless the page is still on its way.
    if (move || gliding) {
      event.preventDefault();
    }
  };

  private page(): Page {
    const viewportHeight = this.view.innerHeight;

    return {
      viewportHeight,
      sections: this.sections.map((section) => ({
        top: section.offsetTop,
        height: section.offsetHeight,
      })),
      end: this.root.scrollHeight - viewportHeight,
    };
  }
}
